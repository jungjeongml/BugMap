import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { withBrowser } from '../../../tools/design-harness/browser.mjs';

const folder = dirname(fileURLToPath(import.meta.url));
const repo = join(folder, '../../..');
const assetFolder = join(folder, '../../bugmap-my-page-harness/05-design-system/assets');
const token = JSON.parse(readFileSync(join(folder, 'tokens.json')));
const copy = JSON.parse(readFileSync(join(folder, 'copy.json'))).strings;
const css = readFileSync(join(folder, 'preview.css'), 'utf8');
const icons = new Map();
const esc = (text) => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
function icon(name, size = 20) {
  if (!icons.has(name)) {
    const source = readFileSync(join(repo, 'node_modules/lucide-react-native/dist/cjs/icons', name + '.js'), 'utf8');
    const data = source.match(/const __iconData = (\{[\s\S]*?\n\});/)[1];
    const elements = runInNewContext('(' + data + ')', {}, {timeout: 100}).node;
    icons.set(name, elements.map(([tag, attributes]) => {
      const values = Object.entries(attributes).filter(([key]) => key !== 'key');
      return '<' + tag + values.map(([key, value]) => ' ' + key + '="' + esc(value) + '"').join('') + '/>';
    }).join(''));
  }
  return '<svg aria-hidden="true" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + icons.get(name) + '</svg>';
}
function button(label, variant = 'secondary', leading = '', disabled = false) {
  return '<button class="action ' + variant + '"' + (disabled ? ' disabled' : '') + '>' + (leading ? icon(leading, 17) : '') + label + '</button>';
}
function iconButton(name, label) {
  return '<button class="icon-button" aria-label="' + label + '">' + icon(name) + '</button>';
}
const status = () => '<div class="statusbar"><span>9:41</span><div class="signal">' + icon('signal', 15) + icon('wifi', 15) + icon('battery-full', 23) + '</div></div>';
const home = '<div class="home-bar" aria-hidden="true"></div>';
function nav() {
  const items = [['map',copy.map], ['users-round',copy.community], ['message-circle',copy.chatTab], ['user-round',copy.myPage]];
  return '<nav class="nav" aria-label="주 메뉴">' + items.map(([name,label],index) => '<button' + (index===1 ? ' aria-current="page"' : '') + '>' + icon(name, 21) + '<span>' + (index===3 ? '마이<wbr>페이지' : label) + '</span></button>').join('') + '</nav>';
}
function segments(adoption) {
  return '<div class="segment" aria-label="게시판">' + [copy.freeBoard,copy.adoptionBoard].map((label,index) => {
    const selected = index===Number(adoption);
    return '<button aria-pressed="' + selected + '">' + (selected ? icon('check', 15) : '') + label + '</button>';
  }).join('') + '</div>';
}
const freePosts = [
  ['장수풍뎅이 유충 먹이 질문', '지난주에 유충을 데려왔어요.', '숲산책', '오늘 10:20', 4],
  ['밤 산책 중 발견한 나방', '날개 무늬가 낯설어 올립니다.', '밤길', '어제 21:05', 2],
  ['사슴벌레 사육통 바꾸기', '통을 옮길 때 주의할 점이 있나요?', '나뭇잎', '어제 18:20', 7],
  ['첫 우화 기록을 남겨요', '관찰 과정에서 알게 된 점이에요.', '흙길', '어제 12:40', 1],
];
const offers = [
  ['칠성무당벌레 분양','칠성무당벌레','서울 마포구',copy.free,'available','ladybird'],
  ['넓적사슴벌레 분양','넓적사슴벌레','경기 고양시','15,000원','reserved','stag-beetle'],
  ['왕잠자리 분양','왕잠자리','인천 연수구',copy.free,'completed','dragonfly'],
];
function photo(id, alt, cls = 'thumb') {
  return '<img class="' + cls + '" src="/photo/' + id + '.png" alt="' + alt + '">';
}
function tag(state) {
  return '<span class="badge ' + (state==='completed' ? 'complete' : state) + '">' + copy[state] + '</span>';
}
function freeCards() {
  return freePosts.map(([title,summary,author,time,count]) => '<button class="card"><div class="card-main"><h3>' + title + '</h3><p class="snippet">' + summary + '</p><p class="row-meta"><span>' + author + '</span><span>·</span><span class="time">' + time + '</span><span class="comment">' + icon('message-circle',14) + '<span aria-label="댓글 ' + count + '개">' + count + '</span></span></p></div></button>').join('');
}
function adoptionCards() {
  return offers.map(([title,species,area,price,state,id]) => '<button class="card offer">' + photo(id,species) + '<div class="card-main"><h3>' + title + '</h3><p class="row-meta">' + species + ' · ' + area + '</p><div class="offer-meta"><span class="price">' + price + '</span>' + tag(state) + '</div></div></button>').join('');
}
function list(adoption) {
  const scope = adoption ? copy.searchAdoption : copy.searchFree;
  return status() + '<main class="board-content"><h1 class="heading">' + copy.community + '</h1>' + segments(adoption) + '<div class="search-line"><label class="search">' + icon('search',18) + scope + '</label>' + (adoption ? button(copy.filter,'secondary','sliders-horizontal') : '') + '</div><div class="list-head"><span class="sort">' + copy.latest + '</span>' + button(copy.write,'primary','square-pen') + '</div><div class="rows">' + (adoption ? adoptionCards() : freeCards()) + '</div></main>' + nav() + home;
}
function chips(options, disabled = false) {
  return '<div class="chips">' + options.map(([label,selected]) => '<button aria-pressed="' + selected + '"' + (disabled ? ' disabled' : '') + '>' + (selected ? icon('check',15) : '') + label + '</button>').join('') + '</div>';
}
function filter() {
  return list(true) + '<div class="scrim"></div><section class="sheet" role="dialog" aria-label="분양 필터"><div class="sheet-title"><h2>' + copy.filterTitle + '</h2>' + iconButton('x',copy.close) + '</div><div class="group"><p>' + copy.priceType + '</p>' + chips([[copy.free,true],[copy.paid,false]]) + '</div><div class="group"><p>' + copy.progress + '</p>' + chips([[copy.available,false],[copy.reserved,true],[copy.completed,false]]) + '</div><div class="group"><label>' + copy.region + '</label><div class="field">' + icon('map-pin',18) + '서울 마포구</div></div><div class="actions">' + button(copy.reset) + button(copy.apply,'primary') + '</div></section>' + home;
}
function header(title, more = false) {
  return status() + '<div class="detail-header">' + iconButton('arrow-left',copy.back) + '<h1>' + title + '</h1>' + (more ? iconButton('ellipsis',copy.more) : '') + '</div>';
}
function bottom(label, leading, disabled = false, keyboard = false) {
  return '<div class="bottom-action' + (keyboard ? ' keyboard-footer' : '') + '">' + button(label,'primary',leading,disabled) + '</div>';
}
function detail() {
  return header('분양글',true) + '<main class="detail-body"><div class="hero">' + photo('stag-beetle','넓적사슴벌레','') + '<span class="badge">1 / 1</span></div><h2>넓적사슴벌레 분양</h2><div class="location">' + icon('map-pin',16) + '넓적사슴벌레 · 경기 고양시</div><div class="detail-price"><strong>15,000원</strong>' + tag('reserved') + '</div><p class="detail-copy">사육 중인 개체를 분양합니다.</p><p class="detail-author"><span class="avatar">' + icon('user-round',15) + '</span>숲산책 · 오늘 10:20</p></main>' + bottom(copy.chat,'message-circle') + home;
}
function freeDetail() {
  const replies = [
    ['나뭇잎 · 오늘 11:08','바닥재 상태부터 확인해 보세요.'],
    ['밤길 · 오늘 11:35','통풍도 함께 확인하면 좋아요.'],
  ].map(([author,body]) => '<div class="reply-row"><div><p class="row-meta">'+author+'</p><p>'+body+'</p></div>'+iconButton('ellipsis','댓글 메뉴')+'</div>').join('');
  return header('자유글',true)+'<main class="detail-body"><h2>장수풍뎅이 유충 먹이 질문</h2><p class="detail-author"><span class="avatar">'+icon('user-round',15)+'</span>숲산책 · 오늘 10:20</p><p class="discussion-copy">지난주에 유충을 데려왔어요.<br>먹이를 얼마나 자주 바꿔야 할까요?</p><section class="replies"><h3>댓글 4</h3>'+replies+'</section></main><div class="reply-action"><div class="search">'+copy.replyPlaceholder+'</div>'+button('등록','primary','',true)+'</div>'+home;
}
function chatFailure() {
  return header('분양 문의') + '<main class="detail-body"><div class="context-card">' + photo('stag-beetle','넓적사슴벌레') + '<div><h3>넓적사슴벌레 분양</h3><p class="row-meta">숲산책 · 경기 고양시</p></div></div><div class="notice"><div class="notice-title">' + icon('circle-exclamation-point',20) + copy.chatError + '</div><p>연결 상태를 확인한 뒤 다시 시도해 주세요.</p>' + button(copy.retry,'secondary') + '</div></main>' + home;
}
function group(label,value,variant = '',trailing = '') {
  return '<div class="group"><label>' + label + '</label><div class="field ' + variant + '">' + value + '</div>' + trailing + '</div>';
}
function keyboard() {
  const rows = ['ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔ','ㅁㄴㅇㄹㅎㅗㅓㅏㅣ','ㅋㅌㅊㅍㅠㅜㅡ'];
  return '<div class="keyboard-keys" aria-hidden="true">' + rows.map(row => '<div class="key-row">' + [...row].map(key => '<span class="key">' + key + '</span>').join('') + '</div>').join('') + '</div>';
}
function editorPhotos(maximum, saving) {
  const count = maximum ? 5 : 1;
  const removers = Array.from({length:count}, (_,index) => {
    const label = '사진 '+(index+1);
    const visual = maximum ? '<span role="img" aria-label="'+label+'" class="thumb slot-thumb">'+icon('image',18)+'</span>' : photo('stag-beetle','넓적사슴벌레');
    return '<div class="photo-slot">'+visual+'<button class="action secondary" aria-label="'+label+' 제거"'+(saving?' disabled':'')+'>'+copy.removePhoto+'</button></div>';
  }).join('');
  const add = button(copy.addPhoto,'secondary','plus',maximum||saving);
  return '<div class="group photo-group"><p>사진 '+count+' / 5 · 1장 이상</p><div class="attachments'+(maximum?' maximum':'')+'">'+removers+(maximum?'':add)+'</div>'+(maximum?'<div class="limit-action">'+add+'</div><p class="limit-message">'+copy.photoLimit+'</p>':'')+'</div>';
}
function editor(mode) {
  const isKeyboard = mode==='keyboard';
  const saving = mode==='saving';
  const priceError = mode==='price-error';
  const maximum = mode==='maximum';
  return header('분양글 작성') + '<main class="editor'+(maximum?' maximum-editor':'')+'">' +
    (!isKeyboard ? group(copy.title,'넓적사슴벌레 분양') + editorPhotos(maximum,saving) : '') +
    group(copy.species,'넓적사슴벌레') + group(copy.region,'경기 고양시') +
    '<div class="group"><p>' + copy.priceType + '</p>' + chips([[copy.free,false],[copy.paid,true]],saving) + '</div>' +
    group(copy.price,priceError ? '0원' : '15,000원',priceError ? 'error' : '',priceError ? '<p class="error-message">' + icon('circle-exclamation-point',15) + copy.priceError + '</p>' : '') +
    group(copy.description,'사육 중인 두 개체입니다.' + (isKeyboard ? '│' : ''),'textarea' + (isKeyboard ? ' focus' : '')) +
    (isKeyboard ? '<div class="through" aria-hidden="true"></div>' : '') + '</main>' +
    bottom(saving ? copy.saving : copy.save,'',saving,isKeyboard) + (isKeyboard ? keyboard() : home);
}
function authExpired() {
  return header(copy.signIn)+'<main class="detail-body"><section class="notice"><h2>'+copy.expired+'</h2><p>'+copy.reloginPrompt+'</p><div class="actions">'+button(copy.back)+button(copy.login,'primary')+'</div></section></main>'+home;
}

const variants = [
  ['free-list',390,844,() => list(false)], ['free-list',360,800,() => list(false)],
  ['adoption-list',390,844,() => list(true)], ['adoption-list',360,800,() => list(true)],
  ['adoption-filter',360,800,filter], ['free-detail',390,844,freeDetail], ['reserved-detail',390,844,detail],
  ['chat-error',360,800,chatFailure], ['editor-price-error',390,844,() => editor('price-error')],
  ['editor-keyboard',360,800,() => editor('keyboard')], ['editor-saving',390,844,() => editor('saving')],
  ['editor-maximum',390,844,() => editor('maximum')], ['editor-default',390,844,() => editor('default')], ['auth-expired',360,800,authExpired],
];
function html(body) {
  const vars = Object.entries(token.colors).map(([k,v]) => '--'+k+':'+v).concat(Object.entries(token.fontSizes).map(([k,v]) => '--'+k+':'+v+'px')).join(';');
  return '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>:root{'+vars+'}'+css+'</style></head><body><div class="canvas">'+body+'</div></body></html>';
}
const assets = new Map([
  ['/asset/Pretendard-Medium.woff2',['Pretendard-Medium.woff2','font/woff2']],
  ['/asset/Pretendard-Bold.woff2',['Pretendard-Bold.woff2','font/woff2']],
  ...['stag-beetle','ladybird','dragonfly'].map(id => ['/photo/'+id+'.png',['photos/'+id+'.png','image/png']]),
]);
const files = new Map(variants.map(([id,w,h,body]) => ['/'+w+'x'+h+'-'+id,html(body())]));
const server = createServer((request,response) => {
  const route = new URL(request.url,'http://127.0.0.1').pathname;
  if (files.has(route)) response.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(files.get(route));
  else if (assets.has(route)) {
    const [path,type] = assets.get(route);
    response.writeHead(200,{'Content-Type':type}).end(readFileSync(join(assetFolder,path)));
  } else response.writeHead(404).end();
});
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const report = {view:'static component and screen references',captures:[]};
server.listen(0,'127.0.0.1');
await once(server,'listening');
try {
  await withBrowser({browser:process.argv[2]},async page => {
    for (const [id,width,height] of variants) {
      const name = width+'x'+height+'-'+id;
      await page.goto('http://127.0.0.1:'+server.address().port+'/'+name,{width,height});
      const inspection = await page.evaluate(`(() => {
        function visible(el){const r=el.getBoundingClientRect();return r.width>0&&r.height>0;}
        const tooSmall=Array.from(document.querySelectorAll('button')).filter(visible).filter(btn=>{const r=btn.getBoundingClientRect();return r.width<44||r.height<44;}).map(btn=>btn.textContent||btn.getAttribute('aria-label'));
        const overflow=Array.from(document.querySelectorAll('.action, .chips button, .nav button')).filter(el=>el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1).map(el=>el.textContent);
        return {tooSmall,overflow,font:document.fonts.check('700 16px Pretendard'),images:Array.from(document.images).every(img=>img.complete&&img.naturalWidth>0)};
      })()`);
      if (inspection.tooSmall.length || inspection.overflow.length || !inspection.font || !inspection.images)
        throw new Error(name+' '+JSON.stringify(inspection));
      const bytes = await page.screenshot();
      const capture = 'captures/'+name+'.png';
      writeFileSync(join(folder,capture),bytes);
      report.captures.push({id,width,height,capture,sha256:sha(bytes),inspection});
    }
    await page.goto('http://127.0.0.1:'+server.address().port+'/360x800-adoption-list',{width:360,height:800});
    const typeScale = 2;
    const fault = await page.evaluate(`(() => {
      const root = document.documentElement;
      const sizes = ${JSON.stringify(token.fontSizes)};
      for (const [key,size] of Object.entries(sizes)) root.style.setProperty('--'+key,(size*${typeScale})+'px');
      const oversized = [];
      document.querySelectorAll('.card').forEach(el => {
        const child = el.querySelector('.card-main');
        const bounds = el.getBoundingClientRect(), text = child.getBoundingClientRect();
        if (text.bottom>bounds.bottom+1 || text.right>bounds.right+1) oversized.push(child.firstChild.textContent);
      });
      document.querySelectorAll('.nav button').forEach(el => {
        const label = el.querySelector('span'), range = document.createRange();
        range.selectNodeContents(label);
        const bounds = el.getBoundingClientRect(), text = range.getBoundingClientRect();
        if (text.left<bounds.left-1 || text.right>bounds.right+1 || text.bottom>bounds.bottom+1 || bounds.height<44 || bounds.width<44)
          oversized.push(label.textContent);
      });
      return oversized;
    })()`);
    if (fault.length) throw new Error('200% static text scale overflow: '+JSON.stringify(fault));
    const stressBytes = await page.screenshot();
    const stressCapture = 'captures/360x800-adoption-list-large-text.png';
    writeFileSync(join(folder,stressCapture),stressBytes);
    report.textScaleStress = {id:'adoption-list',width:360,height:800,scale:typeScale,oversized:[],capture:stressCapture,sha256:sha(stressBytes)};
  });
  report.inputs = Object.fromEntries(['tokens.json','components.json','copy.json','preview.css','render.mjs','icons.csv','preview.svg'].map(file=>[file,sha(readFileSync(join(folder,file)))]));
  report.assets = Object.fromEntries(Array.from(assets.values(),([file])=>[file,sha(readFileSync(join(assetFolder,file)))]));
  writeFileSync(join(folder,'render-report.json'),JSON.stringify(report,null,2)+'\n');
} finally {
  server.close();
}
