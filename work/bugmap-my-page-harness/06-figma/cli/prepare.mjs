import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const here=dirname(fileURLToPath(import.meta.url));
const base=resolve(here,'../..');
const repo=resolve(base,'../..');
const runtime=resolve(process.argv[2]??'/private/tmp/bugmap-my-native');
const previousPath=process.argv[3] ? resolve(process.argv[3]) : null;
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const read=path=>readFile(resolve(base,path));
const json=async path=>JSON.parse(await read(path));
const {check}=await import(pathToFileURL(resolve(repo,'tools/design-harness/harness.mjs')));
const result=check(base);
assert.ok(result.stages.slice(0,5).every(s=>s.status==='passed'));
const approval=result.stages[4].upstreamApprovals['design-system'];
const target=await json('control/figma.json');
assert.deepEqual([target.fileKey,target.documentName,target.pageId,target.pageName],['Dan8qlRM20XPkk7Mtd5riw','BugMapHarness','0:1','Page 1']);
const {colors,layout,spacing}=await json('05-design-system/tokens.json');
const report=await json('05-design-system/render-report.json');
const sourceDigests={};
for(const {preview,previewSha256,capture,sha256} of report.states){
 for (const [path,digest] of [[preview,previewSha256],[capture,sha256]]) {
  assert.equal(sha(await read('05-design-system/'+path)),digest,path);
  sourceDigests['05-design-system/'+path]=digest;
 }
}
for(const path of ['control/figma.json','04-wireframes/wireframes.json','05-design-system/render-report.json','05-design-system/tokens.json','05-design-system/assets-manifest.json'])
 sourceDigests[path]=sha(await read(path));
assert.equal(report.source,sourceDigests['04-wireframes/wireframes.json']);
const assets={};
for(const entry of (await json('05-design-system/assets-manifest.json')).files){
 const path='05-design-system/'+entry.path, buffer=await read(path);
 assert.equal(sha(buffer),entry.sha256,entry.path);
 assert.equal(buffer.length,entry.bytes,entry.path);
 assert.deepEqual([buffer.readUInt32BE(16),buffer.readUInt32BE(20)],[entry.dimensions.width,entry.dimensions.height]);
 sourceDigests[path]=entry.sha256;
 assets[entry.path]=buffer.toString('base64');
}
const screens=JSON.parse(execFileSync('python3',[resolve(here,'plan.py')],{encoding:'utf8'}));
assert.equal(screens.length,17);
const prior=await json('06-figma/native-readback.json');
assert.match(prior.plan,/^[0-9a-f]{64}$/);
assert.equal(prior.metrics.length,17);
const priorRoots=prior.metrics.map(({key,nodeId})=>({key,nodeId}));
const firstRowY=312+spacing.listTopGap;
for (const screen of screens) {
 const row=screen.layers.find(node=>node.name==='row-0');
 if(row) assert.equal(Number(row.props.y),firstRowY);
 assert.ok(!screen.layers.some(node=>node.name==='listing-heading'));
}
const migration={previousDigest:prior.plan,roots:priorRoots,listTop:firstRowY,listBottom:layout.navTop,peek:layout.fifthRowPeek};
const core={target,approval,sourceDigests,colors,screens,migration};
const digest=sha(JSON.stringify(core));
const plan={...core,digest,assets};
const original='/Users/mac/Documents/cursor-talk-to-figma-mcp/src/cursor_mcp_plugin';
const backups={}, prepared={}, hashes={};
const channel='b918d4ef';
const previous=previousPath ? JSON.parse(await readFile(resolve(previousPath,'patch.json'))) : null;
for(const name of ['code.js','ui.html','manifest.json']) {
 const bytes=await readFile(resolve(original,name));
 if(previous) assert.equal(sha(bytes),previous.hashes[name].prepared??previous.hashes[name].original,name);
 backups[name]=previous ? await readFile(resolve(previousPath,'original',name)) : bytes;
 if(previous) assert.equal(sha(backups[name]),previous.hashes[name].original,name);
}
const manifest=JSON.parse(backups['manifest.json']);
assert.deepEqual([manifest.name,manifest.id,manifest.main,manifest.ui],['Cursor MCP Plugin','1485687494525374295','code.js','ui.html']);
const code=backups['code.js'].toString('utf8'),ui=backups['ui.html'].toString('utf8');
assert.ok(!code.includes('bugmap_my_page_'),'Existing My Page adapter detected');
const anchor='async function handleCommand(command, params) {\n  switch (command) {';
const uiAnchor='const channelName = generateChannelName();';
assert.equal(code.split(anchor).length,2);
assert.equal(ui.split(uiAnchor).length,2);
const routes=['status','build','polish','layout','wire','export'].map(mode=>
 "    case 'bugmap_my_page_"+mode+"': return await myPageCommand('"+mode+"',params);").join('\n');
const builder=await readFile(resolve(here,'plugin.js'),'utf8');
prepared['code.js']=code.replace(anchor,anchor+'\n'+routes)+'\nconst MY_PAGE_PLAN = '+JSON.stringify(plan)+';\n'+builder;
const showUI = 'figma.showUI(__html__, { width: 350, height: 600 });';
const guardedUI = `const myPageUiReady = Promise.resolve().then(async () => {
 try {
  const {target, digest} = MY_PAGE_PLAN;
  await myPageCommand("status", {fileKey: target.fileKey, digest});
  figma.showUI(__html__, {width:350,height:600});
  return true;
 } catch (error) {
  console.warn("My Page target verification failed", error);
  figma.closePlugin("마이페이지 작업 채널은 확인된 BugMapHarness Page 1에서만 열립니다.");
  return false;
 }
});`;
const startAnalytics='// Initialize anonymous analytics client_id (persisted via clientStorage)\n(async () => {';
const runListener='figma.on("run", ({ command }) => {\n  figma.ui.postMessage({ type: "auto-connect" });\n});';
for(const needle of [showUI,startAnalytics,runListener]) assert.equal(prepared['code.js'].split(needle).length,2);
prepared['code.js']=prepared['code.js']
 .replace(showUI,guardedUI)
 .replace(startAnalytics,startAnalytics+'\n  if (!(await myPageUiReady)) return;')
 .replace(runListener,`figma.on("run", async () => {
  if (await myPageUiReady) figma.ui.postMessage({ type: "auto-connect" });
 });`);
prepared['ui.html']=ui.replace(uiAnchor,'const channelName = "'+channel+'";');
for(const folder of ['original','prepared']) await mkdir(resolve(runtime,folder),{recursive:true});
for(const [name,bytes] of Object.entries(backups)){
 await writeFile(resolve(runtime,'original',name),bytes,{flag:'wx'});
 hashes[name]={original:sha(bytes)};
}
for(const [name,bytes] of Object.entries(prepared)){
 await writeFile(resolve(runtime,'prepared',name),bytes,{flag:'wx'});
 hashes[name].prepared=sha(bytes);
 if(previous) hashes[name].diagnosticPrevious=previous.hashes[name].prepared;
}
await writeFile(resolve(runtime,'patch.json'),JSON.stringify({digest,channel,original,hashes},null,2)+'\n',{flag:'wx'});
await writeFile(resolve(runtime,'plan.json'),JSON.stringify({...core,digest},null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({approval,digest,channel,runtime}));
