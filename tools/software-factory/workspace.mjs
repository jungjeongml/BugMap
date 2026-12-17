import {execFileSync} from 'node:child_process';
import {lstatSync, mkdirSync, realpathSync} from 'node:fs';
import {homedir} from 'node:os';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gate} from './gate.mjs';
import {checkPaths} from './repair.mjs';

const root = realpathSync(fileURLToPath(new URL('../../', import.meta.url)));
const git = (cwd, ...args) => execFileSync('git', args, {
  cwd, encoding:'utf8', stdio:['ignore','pipe','pipe'],
}).trimEnd();
const blocked = reason => ({status:'blocked', reason});

function destination(number) {
  let dir = realpathSync(homedir());
  for (const part of ['.codex','worktrees','bugmap-issue-'+number]) {
    dir = join(dir, part);
    if (!lstatSync(dir,{throwIfNoEntry:false})) mkdirSync(dir,{mode:0o700});
    if (!lstatSync(dir).isDirectory()) return null;
  }
  return join(dir,'BugMap');
}

export function start(input, classification) {
  const access = gate(input,classification);
  if (access.status === 'blocked') return access;
  const {issue,target} = input;
  const number = issue.number;
  if (!Number.isSafeInteger(number) || number < 1 || typeof target !== 'string')
    throw Error('이슈 번호와 대상 파일을 확인하세요.');
  const test = join(target.startsWith('server/') ? 'server/test' : dirname(target),'issue-'+number+'.test.mjs');
  checkPaths({...input,test});
  const branch = 'factory/issue-'+number;
  const base = git(root,'rev-parse','--verify','refs/remotes/origin/main^{commit}');
  if (!git(root,'ls-tree',base,'--',target).startsWith('100644 blob ')) return blocked('untracked-target');

  const path = destination(number);
  if (!path) return blocked('workspace-path-conflict');
  const entries = git(root,'worktree','list','--porcelain','-z').split('\0\0').map(row=>row.split('\0'));
  const existing = entries.find(row=>row[0]==='worktree '+path);
  if (existing) {
    if (!existing.includes('branch refs/heads/'+branch) ||
        existing.some(field=>/^(locked|prunable)( |$)/.test(field))) return blocked('workspace-conflict');
  } else {
    if (lstatSync(path,{throwIfNoEntry:false})) return blocked('workspace-path-conflict');
    if (git(root,'branch','--list',branch) || git(root,'branch','--remotes','--list','origin/'+branch))
      return blocked('workspace-branch-conflict');
    // Never attach another checkout, force a branch or reset existing work.
    git(root,'worktree','add','--no-track','-b',branch,path,base);
  }
  if (!lstatSync(path,{throwIfNoEntry:false})?.isDirectory() ||
      git(path,'rev-parse','--show-toplevel')!==path ||
      git(path,'rev-parse','--path-format=absolute','--git-common-dir')!==
        git(root,'rev-parse','--path-format=absolute','--git-common-dir') ||
      git(path,'branch','--show-current')!==branch) return blocked('workspace-conflict');
  if (git(path,'rev-parse','HEAD')!==base || git(root,'rev-parse','refs/remotes/origin/main')!==base)
    return blocked('workspace-stale');
  const changes = git(path,'status','--porcelain=v1','--untracked-files=all','-z');
  if (changes && changes!=='?? '+test+'\0') return blocked('workspace-dirty');
  return {status:'ready',branch,path,base,test,reused:Boolean(existing)};
}
