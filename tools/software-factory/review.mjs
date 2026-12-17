import { execFileSync } from 'node:child_process';
import { digest, requiredChecks, verified, reviewed } from './evidence.mjs';
import { fileURLToPath } from 'node:url';
import { gate } from './gate.mjs';
import { checkPaths, sourceProof } from './repair.mjs';

const cwd = fileURLToPath(new URL('../../', import.meta.url));
const git = (...args) => execFileSync('git',args,{cwd,encoding:'utf8',maxBuffer:16*1024*1024});
const blocked = reason => ({status:'blocked',reason});
export function reviewCandidate(input, classification) {
  const {issue, target, test, candidate, review} = input;
  const access = gate(input,classification);
  if (access.status === 'blocked') return access;
  checkPaths(input);
  const sha = git('rev-parse','HEAD').trim();
  const base = git('rev-parse','origin/main').trim();
  const branch = git('branch','--show-current').trim();
  if (branch !== 'factory/issue-'+issue.number) return blocked('issue-branch-mismatch');
  if (git('status','--porcelain','--untracked-files=all','--','src','server/src','server/test').trim() ||
      git('diff','--cached','--name-only').trim()) return blocked('uncommitted-candidate');
  if (candidate?.status !== 'candidate' || candidate.head !== base || candidate.number !== issue.number ||
      candidate.target !== target || candidate.test !== test || git('merge-base',base,sha).trim() !== base) {
    return blocked('candidate-mismatch');
  }
  const diff = git('diff','--no-renames','--name-status','-z',base,sha,'--').split('\0');
  const changes = new Map();
  for (let i=0; i<diff.length-1; i+=2) changes.set(diff[i+1],diff[i]);
  if (changes.size !== 2 || changes.get(target) !== 'M' || changes.get(test) !== 'A' ||
      [target,test].some(path => !git('ls-tree',sha,'--',path).startsWith('100644 blob '))) {
    return blocked('unexpected-diff');
  }
  const proof = sourceProof(input,branch,base,git('show',base+':'+target),git('show',sha+':'+test));
  if (candidate.proof !== proof || candidate.sha256 !== digest(git('show',sha+':'+target))) {
    return blocked('candidate-changed');
  }
  const required = requiredChecks(input);
  if (!verified(input,sha)) return blocked('verification-incomplete');
  if (!reviewed(input,sha)) return blocked('review-required');

  // Public content never includes raw issue text, local approval records or test logs.
  const summary = review.summary.trim();
  if (summary.length > 300 || /[\r\n@#<>]|https?:|\b(?:fix(?:es|ed)?|clos(?:e[sd]?)|resolv(?:e[sd]?))\b/i.test(summary)) {
    return blocked('public-summary-required');
  }
  const body = [
    'Refs #'+issue.number, '## 변경 범위', summary, '- `'+target+'`', '- 회귀 테스트 `'+test+'`',
    '## 검증', '기준 커밋 `'+base+'`', '검토한 커밋 `'+sha+'`',
    ...required.map(name=>'- '+name+' 통과'), '## 리뷰',
    '독립 리뷰 결과에 미해결 지적 사항이 없습니다. CI 결과와 사람의 최종 승인을 기다립니다.',
  ].join('\n');
  return {status:'reviewed',dryRun:true,sha,base,number:issue.number,
    pull:{head:branch,base:'main',draft:true,title:`[BugMap] #${issue.number} 오류 수정 및 회귀 테스트 (${target.split('/').at(-1)})`,body}};
}
