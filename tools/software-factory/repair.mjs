import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { within } from '../design-harness/io.mjs';
import { canonical } from './canonical.mjs';
import { gate } from './gate.mjs';

const root = realpathSync(fileURLToPath(new URL('../../', import.meta.url)));
const git = (...args) => execFileSync('git', args, {cwd:root, encoding:'utf8', maxBuffer:16*1024*1024}).trimEnd();
const blocked = reason => ({status:'blocked', reason});
const hash = value => createHash('sha256').update(value).digest('hex');

export function checkPaths({issue,target,test}) {
  const screen = issue.scope === 'screen';
  if (typeof target !== 'string' || typeof test !== 'string' ||
      !/^(src\/features|server\/src)\/(?:[\w-]+\/)+[\w.-]+\.(?:ts|mts|tsx)$/.test(target) ||
      /\.(?:test|spec|d)\.|\/(?:tests?|__tests__|generated)\//.test(target) ||
      (!screen && /\.tsx$/.test(target)) ||
      !/^(src\/features\/(?:[\w-]+\/)+|server\/test\/)issue-\d+\.test\.mjs$/.test(test) ||
      !test.endsWith('/issue-' + issue.number + '.test.mjs') ||
      target.startsWith('server/') !== test.startsWith('server/')) {
    throw new Error('대상 제품 파일과 이슈 전용 테스트 경로를 확인하세요.');
  }
}

export function sourceProof(input, branch, head, source, regression) {
  return hash(canonical([branch,head,input.issue,input.approval,input.target,input.test,source,regression]));
}

function snapshot(input) {
  const {target,test} = input;
  const branch = git('branch','--show-current');
  if (!branch || ['main','master'].includes(branch)) return blocked('work-branch-required');
  if (branch !== 'factory/issue-'+input.issue.number) return blocked('issue-branch-mismatch');
  if (git('rev-parse','HEAD') !== git('rev-parse','refs/remotes/origin/main')) return blocked('workspace-stale');
  const status = git('status','--porcelain=v1','--untracked-files=all','--','src','server/src','server/test');
  if (status !== '?? ' + test) return blocked('clean-source-and-new-test-required');
  const paths = git('ls-files','-z','--','src','server/src','server/test').split('\0').filter(Boolean);
  if (!paths.includes(target)) return blocked('untracked-target');
  const source = readFileSync(within(root,target),'utf8');
  const regression = readFileSync(within(root,test),'utf8');
  const head = git('rev-parse','HEAD');
  const proof = sourceProof(input,branch,head,source,regression);
  return {paths, source, regression, head, proof};
}

function runTest(dir, test, number) {
  const reporter = join(dir,'reporter.mjs');
  const result = spawnSync(process.execPath, [
    '--permission','--allow-fs-read='+dir,'--experimental-strip-types','--test',
    '--experimental-test-isolation=none','--test-reporter='+pathToFileURL(reporter).href,test,
  ], {cwd:dir,encoding:'utf8',timeout:20000,killSignal:'SIGKILL',env:{},maxBuffer:1024*1024});
  if (result.error || result.signal || !result.stdout.trim()) return 'test-error';
  let event;
  try { event = JSON.parse(result.stdout); } catch { return 'invalid-test-output'; }
  if (event.name !== 'issue-'+number || event.skipped) return 'invalid-test';
  if (result.status === 0 && event.type === 'test:pass') return 'green';
  if (result.status === 1 && event.type === 'test:fail' && event.code === 'ERR_ASSERTION' && event.operator) return 'red';
  return 'test-error';
}

export function repair(command, input, classification) {
  const {issue, target, test, edit, proof} = input;
  const fixing = command === 'fix';
  if (fixing && (typeof proof !== 'string' || !/^[a-f0-9]{64}$/.test(proof) ||
      !edit || typeof edit.before !== 'string' || !edit.before.trim() ||
      typeof edit.after !== 'string' || edit.before === edit.after || Object.keys(edit).length !== 2)) {
    throw new Error('수정에는 재현 증거와 정확한 before, after 문자열이 필요합니다.');
  }
  const access = gate(input, classification);
  if (access.status === 'blocked') return access;
  checkPaths(input);
  const start = snapshot(input);
  if (start.status === 'blocked') return start;
  if (fixing && proof !== start.proof) return blocked('stale-proof');
  const dir = mkdtempSync(join(realpathSync(tmpdir()),'bugmap-repro-'));
  try {
    for (const path of start.paths) {
      if (!/\.(?:[cm]?[jt]sx?|json)$/.test(path)) continue;
      mkdirSync(dirname(join(dir,path)),{recursive:true});
      copyFileSync(within(root,path),join(dir,path));
    }
    mkdirSync(dirname(join(dir,test)),{recursive:true});
    writeFileSync(join(dir,test),start.regression);
    copyFileSync(new URL('./reporter.mjs',import.meta.url),join(dir,'reporter.mjs'));
    const run = () => runTest(dir,test,issue.number);
    const red = run();
    if (red !== 'red') return blocked(red === 'green' ? 'not-reproduced' : red);
    if (!fixing) return {status:'reproduced', head:start.head, test, proof:start.proof};
    const parts = start.source.split(edit.before);
    if (parts.length !== 2) return blocked('ambiguous-edit');
    const candidate = parts.join(edit.after);
    writeFileSync(join(dir,target),candidate);
    const green = run();
    if (green !== 'green') return blocked(green === 'red' ? 'still-failing' : green);
    const finalGate = gate(input,classification);
    if (finalGate.status === 'blocked') return finalGate;
    if (snapshot(input).proof !== proof) return blocked('workspace-changed');
    writeFileSync(within(root,target),candidate);
    return {status:'candidate', head:start.head, target, test, proof, sha256:hash(candidate), next:'independent-verification'};
  } finally {
    rmSync(dir,{recursive:true,force:true});
  }
}
