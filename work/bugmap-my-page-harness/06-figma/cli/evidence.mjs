import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const stage=dirname(dirname(fileURLToPath(import.meta.url)));
const runtime=resolve(process.argv[2]??'/private/tmp/bugmap-my-native-r6');
const source=resolve(process.argv[3]??'/private/tmp/bugmap-my-native-r4');
const previous=process.argv[4]?resolve(process.argv[4]):runtime;
const json=async path=>JSON.parse(await readFile(path));
const write=async (path,value)=>writeFile(resolve(stage,path),JSON.stringify(value,null,2)+'\n');
const plan=await json(resolve(runtime,'plan.json'));
const build=await json(resolve(source,'.json'));
assert.deepEqual(build.before,build.after);
assert.equal(build.preserved,23);
const polish=await json(resolve(previous,'polish.json'));
const layout=plan.migration?await json(resolve(runtime,'layout.json')):null;
if(layout) {
 assert.equal(layout.retained,23);
 assert.equal(layout.audit.length,11);
 assert.equal(layout.preservedMyRoots.length,17);
 assert.equal(new Set(layout.audit.map(entry=>entry.listTop)).size,1);
}
assert.equal(polish.mapTap.id,'41:482');
assert.ok(polish.mapTap.after.some(r=>r.actions.some(a=>a.destinationId===polish.mapTap.destination)));
const actualRestore=await json(resolve(runtime,'restore.json'));
const patch=await json(resolve(runtime,'patch.json'));
for(const item of actualRestore.checks) assert.equal(item.sha256,patch.hashes[item.file].original);
assert.equal(actualRestore.manifestSha256,patch.hashes['manifest.json'].original);
const makeHash=buffer=>createHash('sha256').update(buffer).digest('hex');
const record={version:1,fileKey:plan.target.fileKey,pageId:plan.target.pageId,exportedAt:new Date().toISOString(),nodes:[]};
const mapping={nodes:[],images:[]};
const metrics=[];
await mkdir(resolve(stage,'captures'),{recursive:true});
for(const {screen,state} of plan.screens){
 const key=screen+'--'+state;
 const result=await json(resolve(runtime,key+'.json'));
 assert.equal(result.digest,plan.digest);
 const {tree,images}=result;
 assert.equal(tree.id,build.roots.find(r=>r.state===key).id);
 const bytes=Buffer.from(result.png,'base64');
 assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[390,844]);
 const capture='captures/'+key+'.png';
 await writeFile(resolve(stage,capture),bytes);
 record.nodes.push(tree);
 mapping.nodes.push({screen,state,nodeId:tree.id,url:plan.target.fileUrl.split('?')[0]+'?node-id='+tree.id.replace(':','-'),width:390,height:844,capture});
 mapping.images.push(...images);
 const list=tree.children.find(n=>n.name==='목록 · 세로 스크롤');
 if(layout) {
   assert.ok(!tree.children.some(node=>node.name==='listing-heading'));
   if(list) {
     assert.equal(list.y,plan.migration.listTop);
     assert.equal(list.y+list.height,plan.migration.listBottom);
     const first=list.children.find(n=>n.name==='row-0');
     if(first) assert.equal(list.y+first.y,plan.migration.listTop);
   }
 }
 const fifth=list?.children.find(n=>n.name==='다섯 번째 항목');
 const sixth=list?.children.find(n=>n.name==='여섯 번째 항목');
 if(state.startsWith('many-')){
   assert.equal(list.overflowDirection,'VERTICAL');
   assert.equal(list.clipsContent,true);
   assert.equal(list.height-fifth.y,28);
   assert.ok(sixth.y>list.height);
 }
 metrics.push({key,nodeId:tree.id,capture,sha256:makeHash(bytes),imageCount:images.length,
   scroll:list&&{id:list.id,width:list.width,height:list.height,clipped:list.clipsContent,overflow:list.overflowDirection,
    fifthVisible:fifth?list.height-fifth.y:null,sixthBelowFold:sixth?sixth.y>list.height:null},
   nativeFonts:[...new Set(tree.children.filter(n=>n.type==='TEXT').map(n=>n.fontName.family))]});
}
await write('nodes.json',record);
await write('node-map.json',mapping);
await write('native-readback.json',{approval:plan.approval,plan:plan.digest,metrics,installedFonts:build.meta.fonts,
  preservedBeforeAdditiveMapTap:build.preserved,unchangedRootFingerprints:build.before,
  route:polish.mapTap,nativeBridgeFileKey:build.meta.fileKey,
  ...(layout?{layoutRevision:layout.audit,stableRootIds:layout.preservedMyRoots}:{})});
await write('cursor-source-restore.json',actualRestore);
console.log(JSON.stringify({frames:record.nodes.length,mappedImages:mapping.images.length,captures:metrics.length,restored:actualRestore.checks}));
