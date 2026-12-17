import test from 'node:test';
import { publish } from '../github.mjs';
import {generateKeyPairSync} from 'node:crypto';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const issue = { number: 42, title: '집계 오류', kind: 'bug', scope: 'logic',
  steps: '한 건 집계', actual: '0', expected: '1', evidence: 'fixture contract' };
const target = 'src/features/records/mine/nicknameEdit.ts';
const regression = 'src/features/records/mine/issue-42.test.mjs';
const source = 'export const count = () => 0;\n';
const spec = `import test from 'node:test';
import assert from 'node:assert/strict';
import { count } from './nicknameEdit.ts';
test('issue-42', () => assert.equal(count(), 1));`;

function fixture(t) {
  const cwd = mkdtempSync(join(realpathSync(tmpdir()), 'repair-demo-'));
  t.after(() => rmSync(cwd, {recursive:true,force:true}));
  const git = (...args) => execFileSync('git',['-c','user.name=fixture','-c','user.email=t@example.invalid',
    '-c','commit.gpgsign=false',...args],{cwd,encoding:'utf8'});
  cpSync(new URL('../../',import.meta.url),join(cwd,'tools'),{recursive:true});
  mkdirSync(join(cwd,'src/features/records/mine'),{recursive:true});
  const write = (path, text) => writeFileSync(join(cwd,path),text);
  write(target,source);
  git('init','-q','-b','factory/issue-42');
  git('add','src');
  git('commit','-qm','base');
  git('update-ref','refs/remotes/origin/main','HEAD');
  write(regression,spec);
  function invoke(command, extra = {}, code = 0) {
    const result = spawnSync(process.execPath,['tools/software-factory/cli.mjs',command],{
      cwd, encoding:'utf8', input:JSON.stringify({issue,target,test:regression,...extra}),
    });
    assert.equal(result.status,code,result.stderr+result.stdout);
    return code === 1 ? null : JSON.parse(result.stdout);
  }
  return {cwd,invoke,write,read:()=>readFileSync(join(cwd,target),'utf8'),git};
}
const edit = {before:'() => 0',after:'() => 1'};
test('reproduces an assertion and applies only a passing candidate', t => {
  const f = fixture(t);
  const red = f.invoke('repro');
  assert.equal(red.status,'reproduced');
  assert.equal(f.read(),source);
  const green = f.invoke('fix',{proof:red.proof,edit});
  assert.equal(green.status,'candidate');
  assert.equal(f.read(),source.replace('0','1'));
  assert.equal(f.git('diff','--name-only').trim(),target);
});
test('pass, skip, different test, missing imports and runtime errors cannot prove red', t => {
  const f = fixture(t);
  for (const text of [spec.replace('(), 1','(), 0'),spec.replace('test(', 'test.skip('),
    spec.replace('issue-42','other'),spec.replace('./nicknameEdit.ts','./missing.ts'),
    spec.replace('assert.equal(count(), 1)', 'missing()')]) {
    f.write(regression,text);
    assert.equal(f.invoke('repro',{},2).status,'blocked');
  }
});
test('failed patch, changed input or modified test never overwrites user work', t => {
  const f = fixture(t);
  const {proof} = f.invoke('repro');
  f.invoke('fix',{proof,edit:{...edit,after:'() => 2'}},2);
  f.invoke('fix',{proof,edit,issue:{...issue,title:'different'}},2);
  f.write(regression,spec+'\n');
  f.invoke('fix',{proof,edit},2);
  assert.equal(f.read(),source);
  f.write(target,'// user edit');
  f.invoke('fix',{proof,edit},2);
  assert.equal(f.read(),'// user edit');
});
test('blocked routes, unsafe files and arbitrary commands never execute', t => {
  const f = fixture(t);
  for (const scope of ['unknown','screen','protected']) f.invoke('repro',{issue:{...issue,scope}},2);
  for (const path of ['AGENTS.md']) {
    f.invoke('repro',{target:path},1);
  }
  for (const path of ['src/features/../guard.ts',regression,'src/features/records/mine/View.tsx']) {
    assert.equal(f.invoke('repro',{target:path},2).reason,'screen-approval-required');
  }
  f.invoke('repro',{command:'echo unsafe'},1);
  f.invoke('fix',{edit},1);
  assert.equal(f.read(),source);
});

test('server .mts candidate uses the server regression path and preserves the test', t => {
  const f = fixture(t);
  const server = 'server/src/community/count.mts';
  const testPath = 'server/test/issue-42.test.mjs';
  const cwd = f.git('rev-parse','--show-toplevel').trim();
  mkdirSync(join(cwd,'server/src/community'),{recursive:true});
  mkdirSync(join(cwd,'server/test'),{recursive:true});
  f.write(server,source);
  f.git('add',server,regression);
  f.git('commit','-qm','server fixture');
  f.git('update-ref','refs/remotes/origin/main','HEAD');
  const body = spec.replace('./nicknameEdit.ts','../src/community/count.mts');
  f.write(testPath,body);
  const input = {target:server,test:testPath};
  const {proof} = f.invoke('repro',input);
  assert.equal(f.invoke('fix',{...input,proof,edit}).status,'candidate');
  assert.equal(readFileSync(join(cwd,testPath),'utf8'),body);
  assert.equal(f.git('diff','--name-only').trim(),server);
});

test('main and ambiguous replacements are blocked without applying changes', t => {
  const f = fixture(t);
  const {proof} = f.invoke('repro');
  const result = f.invoke('fix',{proof,edit:{before:'o',after:'1'}},2);
  assert.equal(result.reason,'ambiguous-edit');
  f.git('branch','-m','main');
  assert.equal(f.invoke('repro',{},2).reason,'work-branch-required');
  assert.equal(f.read(),source);
});

test('full factory journey binds signed evidence and resumes a mock draft without duplicates', async t => {
  const f = fixture(t);
  const cli = (script,args,input) => JSON.parse(execFileSync(process.execPath,
    ['tools/software-factory/'+script+'.mjs',...args],{cwd:f.cwd,input:JSON.stringify(input),encoding:'utf8'}));
  const intake=cli('intake',[],{findings:[{title:issue.title,actual:issue.actual},{title:'별도 요청',actual:'정렬'}]});
  assert.deepEqual(intake.issues.map(i=>i.status),['draft','draft']);
  assert.equal(intake.issues[0].title,issue.title);
  assert.equal(cli('cli',['triage'],[issue]).issues[0].type,'fix');
  assert.equal(f.invoke('gate',{test:undefined}).status,'repro-only');
  f.write('package.json',JSON.stringify({scripts:{
    typecheck:'node --check tools/software-factory/cli.mjs',
    'test:implementation':'node --experimental-strip-types --test '+regression,
  }}));
  f.git('add','tools','package.json');
  f.git('commit','-qm','fixture tooling');
  f.git('update-ref','refs/remotes/origin/main','HEAD');
  const {proof} = f.invoke('repro');
  const candidate = f.invoke('fix',{proof,edit});
  f.git('add',target,regression);
  f.git('commit','-qm','candidate');
  const sha = f.git('rev-parse','HEAD').trim();
  const data = {issue,target,test:regression,candidate,sha};
  const keys={};
  for (const role of ['verification','review']) {
    const {publicKey,privateKey}=generateKeyPairSync('ed25519');
    f.git('config','--local','factory.'+role+'Key',publicKey.export({format:'der',type:'spki'}).toString('base64'));
    keys[role]=privateKey.export({format:'der',type:'pkcs8'}).toString('base64');
  }
  const runner=join(f.cwd,'.git','fixture-runner');
  writeFileSync(runner,`#!/bin/sh
echo '{"name":"'"$3"'","sha":"'"$1"'","issue":'"$2"',"status":"passed","passed":1,"failed":0,"skipped":0}'
`,{mode:0o700});
  for (const name of ['acceptance','security']) f.git('config','factory.'+name+'Runner',runner);
  function attest(role,fields={},code=0) {
    const result=spawnSync(process.execPath,['tools/software-factory/attest.mjs',role],{
      cwd:f.cwd,input:JSON.stringify({...data,model:'fixture-'+role,...fields}),encoding:'utf8',
      env:{PATH:process.env.PATH,BUGMAP_ATTEST_KEY:keys[role],HOME:f.cwd+'/.git'},
    });
    assert.equal(result.status,code,result.stderr);
    if (!code) return JSON.parse(result.stdout);
  }
  const verification=attest('verification');
  const review=attest('review',{verification,review:{verdict:'PASS',findings:[],summary:'집계 반환값을 확인했습니다.'}});
  const input = {candidate, verification, review};
  const legacy = verification.checks.map(({name})=>({name,status:'passed',evidence:'미실행'}));
  f.invoke('review',{...input,verification:{sha,model:'fixture',checks:legacy}},2);
  f.invoke('review',{...input,review:{...review,summary:'changed'}},2);
  f.invoke('review',{...input,verification:{...verification,signature:review.signature}},2);
  f.invoke('review',{...input,verification:{...verification,checks:verification.checks.map(c=>({...c,evidence:'미실행'}))}},2);
  writeFileSync(runner,'#!/bin/sh\necho 미실행\n');
  attest('verification',{},1);
  writeFileSync(runner,'#!/bin/sh\nexit 1\n');
  attest('verification',{},1);
  const out = f.invoke('review',input);
  assert.equal(out.status,'reviewed');
  assert.equal(out.dryRun,true);
  assert.equal(out.pull.draft,true);
  assert.equal(out.pull.base,'main');
  assert.match(out.pull.body,/Refs #42/);
  const plan=f.invoke('publish',input);
  assert.equal(plan.dryRun,true);
  const writes=[], prs=[], labels=[], comments=[];
  const api=async (path,data)=>{
    if(data) writes.push(path);
    if(path==='/issues/42') return {number:42,state:'open',labels};
    if(path.startsWith('/git/ref/heads/')) return {object:{sha:path.endsWith('/main')?candidate.head:sha}};
    if(path.startsWith('/pulls?')) return prs;
    if(path.startsWith('/labels?')) return labels;
    if(path.startsWith('/issues/42/comments?')) return comments;
    if(path==='/pulls') {
      prs.push({...data,number:70,state:'open',head:{sha,ref:data.head,repo:{full_name:'jungjeongml/BugMap'}},
        base:{ref:'main',sha:candidate.head}});
      return prs[0];
    }
    if(path==='/labels') return data;
    if(path==='/issues/42/labels') { labels.push({name:data.labels[0]}); return labels; }
    if(path==='/issues/42/comments') { comments.push({id:9,...data}); return comments[0]; }
    throw new Error(path);
  };
  assert.equal((await publish(plan,api)).status,'published');
  assert.deepEqual(writes,['/pulls','/labels','/issues/42/labels','/issues/42/comments']);
  writes.length=0;
  await publish(plan,api);
  assert.deepEqual(writes,[]);
  for (const change of [
    {review:{...review,sha:candidate.head}}, {review:{...review,findings:['결함']}},
    {review:{...review,verdict:'FAIL'}}, {verification:{...verification,checks:[]}},
    {verification:{...verification,checks:[...verification.checks,{name:'other',status:'skipped'}]}},
    {candidate:{...candidate,sha256:'0'.repeat(64)}}, {candidate:{...candidate,proof:'0'.repeat(64)}},
  ]) assert.equal(f.invoke('review',{...input,...change},2).status,'blocked');
  f.invoke('publish',{...input,apply:true},1);
  f.write(regression,spec+'\n');
  f.invoke('review',input,2);
  f.git('add',regression);
  f.git('commit','-qm','test changed');
  const next = f.git('rev-parse','HEAD').trim();
  f.invoke('review',{candidate,review:{...review,sha:next},verification:{...verification,sha:next}},2);
});

test('logic cannot silently edit screen styles or unknown feature files', t => {
  const f = fixture(t);
  for (const name of ['typography.ts','unknown.ts']) {
    const path='src/features/records/mine/'+name;
    f.write(path,source);
    f.git('add',path);
    f.git('commit','-qm','new feature file');
    assert.equal(f.invoke('repro',{target:path},2).reason,'screen-approval-required');
  }
});
test('equivalent reordered input preserves proof', t => {
  const f=fixture(t);
  const {proof}=f.invoke('repro');
  const reversed=Object.fromEntries(Object.entries(issue).reverse());
  assert.equal(f.invoke('fix',{issue:reversed,proof,edit}).status,'candidate');
});
test('factory tests run in both default and CI scripts', () => {
  const pkg=JSON.parse(readFileSync(new URL('../../../package.json',import.meta.url)));
  for (const name of ['test','test:implementation']) assert.match(pkg.scripts[name],/software-factory\/test/);
  assert.match(readFileSync(new URL('../../../.github/workflows/implementation.yml',import.meta.url),'utf8'),/npm run test:implementation/);
});
