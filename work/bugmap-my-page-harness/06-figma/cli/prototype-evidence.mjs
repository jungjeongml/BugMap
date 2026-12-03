import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const stage=dirname(dirname(fileURLToPath(import.meta.url)));
const runtime=resolve(process.argv[2]??'/private/tmp/bugmap-my-proto-native-retry');
const json=async p=>JSON.parse(await readFile(p));
const save=(name,data)=>writeFile(resolve(stage,name),JSON.stringify(data,null,2)+'\n');
const bytes=buffer=>createHash('sha256').update(buffer).digest('hex');
const plan=await json(resolve(runtime,'plan.json'));
const native=await json(resolve(stage,'native-readback.json'));
const old=await json(resolve(stage,'nodes.json'));
const patch=await json(resolve(runtime,'patch.json'));
const restored=await json(resolve(runtime,'restore.json'));
const phases=await Promise.all(['basic','overlay','retry'].map(name=>json(resolve(runtime,name+'.json'))));
assert.deepEqual(phases.map(phase=>phase.checks.length),[20,21,2]);
assert.ok(phases.every(phase=>phase.retained===23));
assert.equal(native.approval,plan.approval);
assert.equal(plan.migration.previousDigest,native.plan);
for(const item of restored.checks) assert.equal(item.sha256,patch.hashes[item.file].original);
assert.equal(restored.manifestSha256,patch.hashes['manifest.json'].original);
const stable=[];
const records=[];
const unchangedBindings=await json(resolve(stage,'node-map.json'));
const taken=phases.flatMap(phase=>phase.checks);
const expected=new Map(taken.map(check=>[check.id,check]));
function lookup(node,byId) {
 byId.set(node.id,node);
 for(const child of node.children??[]) lookup(child,byId);
}
const byId=new Map();
const sameReaction=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
for(const {key,nodeId,capture,sha256} of native.metrics) {
 const result=await json(resolve(runtime,key+'.json'));
 assert.equal(result.tree.id,nodeId);
 const png=Buffer.from(result.png,'base64');
 assert.equal(bytes(png),sha256,key+' PNG changed');
 assert.equal(bytes(await readFile(resolve(stage,capture))),sha256,key+' local PNG changed');
 stable.push({key,nodeId,capture,sha256});
 records.push(result);
 lookup(result.tree,byId);
}
assert.equal(records.length,17);
assert.deepEqual(records.flatMap(result=>result.images),unchangedBindings.images);
for(const [id,check] of expected){
 const actual=byId.get(id)?.reactions??[];
 assert.ok(check.reactions.length===0 ? actual.length===0 : check.reactions.every(r=>actual.some(a=>sameReaction(a,r))),check.key+' '+check.name);
}
await save('nodes.json',{...old,exportedAt:new Date().toISOString(),nodes:records.map(result=>result.tree)});
await save('native-prototype-readback.json',{approval:plan.approval,plan:plan.digest,phases:phases.map(({mode,checks,retained,created})=>({mode,checks,retained,created})),stable,restored});
console.log(JSON.stringify({roots:records.length,stableCaptureCount:stable.length,checkedReactions:expected.size,imageBindings:unchangedBindings.images.length}));
