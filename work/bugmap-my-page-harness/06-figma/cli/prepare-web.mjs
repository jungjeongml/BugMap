import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile,mkdir,cp} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const stage=dirname(dirname(fileURLToPath(import.meta.url)));
const system=resolve(stage,'../05-design-system');
const web=resolve(stage,'web');
const report=JSON.parse(await readFile(resolve(system,'render-report.json'),'utf8'));
const states=JSON.parse(await readFile(resolve(stage,'../04-wireframes/wireframes.json'),'utf8')).screens;
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const files=[];
await mkdir(resolve(web,'screens'),{recursive:true});
await cp(resolve(system,'assets'),resolve(web,'assets'),{recursive:true});
for(const state of states){
 const name=state.id+'--'+state.state;
 const match=report.states.find(s=>s.state===name);
 assert.ok(match,name);
 const art=await readFile(resolve(system,match.preview));
 assert.equal(hash(art),match.previewSha256,name);
 const html='<!doctype html>\n<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>BugMap</title><link rel="stylesheet" href="../evidence.css"></head><body><main aria-label="마이페이지 상태 미리보기">'+art.toString('utf8')+'</main></body></html>\n';
 await writeFile(resolve(web,'screens',name+'.html'),html);
 files.push(name);
}
await writeFile(resolve(web,'evidence.css'),'html,body{margin:0;background:#101C16}main{width:100%;max-width:390px}main>svg{display:block;max-width:100%;height:auto}\n');
await writeFile(resolve(web,'README.md'),[
 '# 마이페이지 검증용 HTML','','승인된 05 디자인 시스템 벡터 장면, Pretendard와 등록 사진으로 17개 화면 상태를 재현한다.',
 'HTML은 시각 상태 비교용이다. 스크롤, 화면 이동, 닉네임 입력과 저장의 실제 동작은 앱과 Figma에서 별도로 검증한다.','',
 ...files.map(name=>'- ['+name+'](screens/'+name+'.html)'),'',
].join('\n'));
console.log(files.length+' approved-state HTML previews generated');
