// Run separately in the testing / reviewing environment. No private key belongs in a report.
import { execFileSync, spawnSync } from 'node:child_process';
import { createPrivateKey, sign } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { canonical } from './canonical.mjs';
import { binding, digest, requiredChecks, signedBytes, text, verified, reviewed } from './evidence.mjs';
import { checkPaths } from './repair.mjs';

const cwd = fileURLToPath(new URL('../../', import.meta.url));
const git = (...args) => execFileSync('git',args,{cwd,encoding:'utf8'}).trim();
function clean(sha) {
  if (git('rev-parse','HEAD') !== sha || git('status','--porcelain','--untracked-files=all')) {
    throw new Error('검증 후보 SHA 또는 작업 트리 변경');
  }
}

function execute(name,input,sha) {
  const fixed = {
    typecheck:['npm','run','typecheck'],
    implementation:['npm','run','test:implementation'],
    regression:[process.execPath,'--experimental-strip-types','--test',input.test],
    server:['npm','--prefix','server','test'],
    api:['npm','run','api:check'],
  };
  const command = fixed[name] ?? [git('config','--local','--get','factory.'+name+'Runner'),sha,String(input.issue.number),name];
  if (!fixed[name] && !isAbsolute(command[0])) throw new Error(name+' 전용 검증 실행기 경로 필요');
  const result = spawnSync(command[0],command.slice(1),{cwd,encoding:'utf8',timeout:600000,maxBuffer:32*1024*1024});
  const output = result.stdout || '';
  if (!fixed[name]) {
    // A successful process with no executed checks is not acceptance evidence.
    let report;
    try { report = JSON.parse(output); } catch { throw new Error(name+' 검사 결과 형식 오류'); }
    if (report?.sha !== sha || report.issue !== input.issue.number || report.name !== name ||
        report.status !== 'passed' || !Number.isSafeInteger(report.passed) || report.passed < 1 ||
        report.failed !== 0 || report.skipped !== 0) throw new Error(name+' 검사 실패 또는 미실행');
  }
  if (result.status !== 0 || result.error ||
      (['implementation','server'].includes(name) && !/^# pass [1-9]/m.test(output)) ||
      /^(?:not ok |# (?:skipped|fail|cancelled|todo) [1-9])/m.test(output) ||
      (name === 'regression' && (!output.includes('ok 1 - issue-'+input.issue.number+'\n') ||
          !/^# pass 1$/m.test(output)))) throw new Error(name+' 검사 실패 또는 미실행');
  return {name,command:command.join(' '),status:'passed',exitCode:0,outputHash:digest(canonical([output,result.stderr]))};
}

try {
  const role = process.argv[2];
  if (!['verification','review'].includes(role) || process.argv.length !== 3) throw new Error('attest.mjs verification|review');
  const secret = process.env.BUGMAP_ATTEST_KEY;
  delete process.env.BUGMAP_ATTEST_KEY;
  delete process.env.BUGMAP_GITHUB_TOKEN;
  const key = createPrivateKey({key:Buffer.from(secret || '','base64'),format:'der',type:'pkcs8'});
  const input = JSON.parse(readFileSync(0,'utf8'));
  checkPaths(input);
  const {sha,model} = input;
  if (!text(model) || !Number.isSafeInteger(input.issue.number) || input.issue.number < 1) throw new Error('모델과 이슈 번호 필요');
  clean(sha);
  let record;
  if (role === 'verification') {
    record = {sha,model,binding:binding(input),checks:requiredChecks(input).map(name=>execute(name,input,sha))};
  } else {
    if (!verified(input,sha)) throw new Error('검증 서명 불일치');
    const {summary,verdict,findings} = input.review;
    record = {sha,model,summary,verdict,findings,verificationHash:digest(canonical(input.verification))};
  }
  clean(sha);
  record.signature = sign(null,signedBytes(role,record),key).toString('base64');
  if (!(role === 'verification' ? verified : reviewed)({...input,[role]:record},sha)) throw new Error('서명 키 또는 검증 결과 확인 필요');
  console.log(JSON.stringify(record,null,2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
