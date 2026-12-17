import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';

const target='src/features/records/mine/nicknameEdit.ts';
const issue={number:42,title:'../not-a-path',kind:'bug',scope:'logic',steps:'count()',actual:'0',expected:'1',evidence:'contract'};
const input={issue,target};
function fixture(t) {
  const home=mkdtempSync(join(realpathSync(tmpdir()),'factory home '));
  t.after(()=>rmSync(home,{recursive:true,force:true}));
  const cwd=join(home,'original');
  const env={...process.env,HOME:home,GIT_CONFIG_NOSYSTEM:'1'};
  const git=(...args)=>execFileSync('git',args,{cwd,env,encoding:'utf8'}).trim();
  cpSync(new URL('../../',import.meta.url),join(cwd,'tools'),{recursive:true});
  mkdirSync(dirname(join(cwd,target)),{recursive:true});
  writeFileSync(join(cwd,target),'export const count = () => 0;\n');
  git('init','-qb','main');
  git('add','.');
  git('-c','user.name=test','-c','user.email=test@example.invalid','commit','-qm','base');
  git('update-ref','refs/remotes/origin/main','HEAD');
  function invoke(data=input,code=0,command='start',root=cwd) {
    const r=spawnSync(process.execPath,['tools/software-factory/cli.mjs',command],{
      cwd:root,env,encoding:'utf8',input:JSON.stringify(data)});
    assert.equal(r.status,code,r.stderr+r.stdout);
    return code===1 ? null : JSON.parse(r.stdout);
  }
  return {cwd,git,invoke,path:join(home,'.codex/worktrees/bugmap-issue-42/BugMap')};
}

test('start isolates issues from dirty source and resumes without overwriting the regression',t=>{
  const {cwd,git,invoke,path}=fixture(t);
  writeFileSync(join(cwd,target),'local work');
  const first=invoke();
  assert.equal(first.status,'ready');
  assert.equal(first.branch,'factory/issue-42');
  assert.equal(first.path,path);
  assert.equal(first.base,git('rev-parse','origin/main'));
  assert.equal(first.reused,false);
  assert.equal(git('branch','--show-current'),'main');
  assert.equal(readFileSync(join(cwd,target),'utf8'),'local work');
  assert.equal(git('-C',path,'branch','--show-current'),first.branch);
  const regression=join(dirname(target),'issue-42.test.mjs');
  const spec="import test from 'node:test';import assert from 'node:assert/strict';import {count} from './nicknameEdit.ts';test('issue-42',()=>assert.equal(count(),1));";
  writeFileSync(join(path,regression),spec);
  assert.deepEqual(invoke(),{...first,reused:true});
  assert.equal(readFileSync(join(path,regression),'utf8'),spec);
  const red=invoke({...input,test:regression},0,'repro',path);
  assert.equal(red.status,'reproduced');
  const other=invoke({issue:{...issue,number:43},target});
  assert.notEqual(other.path,path);
  assert.equal(invoke({...input,test:regression},2,'repro',other.path).reason,'issue-branch-mismatch');
  const fixed=invoke({...input,test:regression,proof:red.proof,edit:{before:'() => 0',after:'() => 1'}},0,'fix',path);
  assert.equal(fixed.status,'candidate');
  assert.equal(readFileSync(join(cwd,target),'utf8'),'local work');
  assert.equal(invoke(input,2).reason,'workspace-dirty');
});

test('triage, gate, invalid and unapproved requests create nothing',t=>{
  const {invoke,git,path}=fixture(t);
  invoke([issue],0,'triage');
  invoke(input,0,'gate');
  invoke({...input,path:'/tmp/elsewhere'},1);
  invoke({issue:{...issue,number:'../42'},target},1);
  for(const change of [{scope:'screen'},{scope:'protected'},{kind:'feature'},{steps:''}])
    invoke({issue:{...issue,...change},target},2);
  invoke({...input,target:'server/src/missing/file.ts'},2);
  git('update-ref','-d','refs/remotes/origin/main');
  invoke(input,2);
  assert.equal(existsSync(path),false);
  assert.equal(git('branch','--list','factory/*'),'');
});

test('refuses unrelated branches, occupied paths and symlink parents',t=>{
  const {invoke,git,path,cwd}=fixture(t);
  mkdirSync(dirname(dirname(path)),{recursive:true});
  symlinkSync(cwd,dirname(path));
  invoke(input,2);
  assert.equal(existsSync(join(cwd,'BugMap')),false);
  rmSync(dirname(path));
  mkdirSync(path,{recursive:true});
  invoke(input,2);
  assert.equal(git('branch','--list','factory/*'),'');
  git('branch','factory/issue-43');
  invoke({issue:{...issue,number:43},target},2);
  assert.equal(git('worktree','list','--porcelain').split('worktree ').length,2);
});

test('moved base never resets an existing checkout',t=>{
  const {invoke,git,path}=fixture(t);
  const first=invoke();
  git('-c','user.name=test','-c','user.email=test@example.invalid','commit','--allow-empty','-qm','next');
  git('update-ref','refs/remotes/origin/main','HEAD');
  assert.equal(invoke(input,2).reason,'workspace-stale');
  assert.equal(invoke({...input,test:first.test},2,'repro',path).reason,'workspace-stale');
  assert.equal(git('-C',path,'rev-parse','HEAD'),first.base);
});

test('a second start from inside the linked checkout reuses it and respects Git locks',t=>{
  const {invoke,git,path}=fixture(t);
  const first=invoke();
  assert.equal(invoke(input,0,'start',path).reused,true);
  git('worktree','lock',path);
  assert.equal(invoke(input,2).reason,'workspace-conflict');
  git('worktree','unlock',path);
  git('-C',path,'switch','-qc','other');
  assert.equal(invoke(input,2).reason,'workspace-conflict');
  assert.equal(git('-C',path,'branch','--show-current'),'other');
  assert.equal(git('rev-parse',first.branch),first.base);
});
