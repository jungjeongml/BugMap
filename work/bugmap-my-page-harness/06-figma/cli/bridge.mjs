import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const [mode,state,runtimePath,repoPath]=process.argv.slice(2);
assert.ok(['status','build','polish','layout','wire','export','collect'].includes(mode));
const runtime=resolve(runtimePath??'/private/tmp/bugmap-my-native');
const repo=resolve(repoPath??'/Users/mac/Documents/BugMap');
const base=resolve(repo,'work/bugmap-my-page-harness');
const patch=JSON.parse(await readFile(resolve(runtime,'patch.json')));
const plan=JSON.parse(await readFile(resolve(runtime,'plan.json')));
const {digest,...input}=plan;
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
assert.equal(sha(JSON.stringify(input)),digest);
assert.equal(patch.digest,digest);
assert.equal(patch.channel,'b918d4ef');
const {check}=await import(pathToFileURL(resolve(repo,'tools/design-harness/harness.mjs')));
const r=check(base);
assert.ok(r.stages.slice(0,5).every(s=>s.status==='passed'));
assert.equal(r.stages[4].upstreamApprovals['design-system'],plan.approval);
for(const [path,h] of Object.entries(plan.sourceDigests))assert.equal(sha(await readFile(resolve(base,path))),h,path);
const ws=new WebSocket('ws://localhost:3055');
function request(type,command=null,timeoutMs=10000,targetState=state) {
  return new Promise((resolve,reject)=>{
    const id=randomUUID();
    const timer=setTimeout(()=>done(Error('No Cursor response: '+(command??type))),timeoutMs);
    function done(error,value) {
      clearTimeout(timer);
      ws.removeEventListener('message',receive);
      error?reject(error):resolve(value);
    }
    function receive(event) {
      const a=JSON.parse(String(event.data));
      if(a.channel!==patch.channel||a.message?.id!==id)return;
      done(a.message?.error?Error(a.message.error):null,a.message?.result);
    }
    ws.addEventListener('message',receive);
    ws.send(JSON.stringify({id,type,channel:patch.channel,...(command?{message:{id,command,params:{fileKey:plan.target.fileKey,digest,state:targetState}}}:{})}));
  });
}
try{
  await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('Cursor socket connect timeout')),5000);
    ws.addEventListener('open',()=>{clearTimeout(timer);resolve()},{once:true});
    ws.addEventListener('error',()=>{clearTimeout(timer);reject(Error('Cursor socket connect failed'))},{once:true});
  });
  await request('join');
  const task=mode==='collect'?'export':mode;
  for(const targetState of mode==='collect'?plan.screens.map(s=>s.screen+'--'+s.state):[state]){
  const result=await request('message','bugmap_my_page_'+task,mode==='status'?15000:130000,targetState);
  if(result.failed) throw Error(result.failed);
  if(task==='export'){
    assert.equal(result.state,targetState);
    assert.equal(result.pageId,plan.target.pageId);
    assert.equal(result.digest,digest);
    assert.ok(result.fileKey===null||result.fileKey===plan.target.fileKey);
    assert.equal(result.tree.type,'FRAME');
    assert.deepEqual([result.tree.width,result.tree.height],[390,844]);
  } else {
    const context=['build','polish','layout','wire'].includes(mode)?result.meta:result;
    assert.deepEqual([context.documentName,context.pageId,context.pageName,context.digest],
      [plan.target.documentName,plan.target.pageId,plan.target.pageName,digest]);
    assert.ok(context.fileKey===null||context.fileKey===plan.target.fileKey);
    assert.equal(context.map.id,'41:81');
    if(mode==='build')assert.equal(result.roots.length,17);
  }
  await writeFile(resolve(runtime,(targetState||mode)+'.json'),JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify({mode,state:targetState,roots:result.roots?.length,authored:result.authored?.length,
    node:result.tree?.id,images:result.images?.length,preserved:result.preserved??result.retained,audit:result.audit?.length,unclipped:result.unclipped,mapTap:result.mapTap,reactionChecks:result.checks?.length,fonts:result.fonts??result.meta?.fonts}));
  }
}finally{ws.close()}
