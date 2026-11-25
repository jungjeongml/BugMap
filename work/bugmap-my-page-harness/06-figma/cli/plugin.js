const myPageCommand = (() => {
  const plan = MY_PAGE_PLAN;
  const tag = 'bugmap.my-page.';
  const copy = value => JSON.parse(JSON.stringify(value));
  const snapshot = node => ({id:node.id,type:node.type,name:node.name,x:node.x,y:node.y,width:node.width,height:node.height});
  const readTag = (node, name) => node.getPluginData(tag + name);
  const putTag = (node, name, value) => node.setPluginData(tag + name, value);
  const imagePaths = new Map();
  const explain = error => [String(error),error?.message,error?.stack].filter(Boolean).join(" \n ");
  const rgb = hex => {
    if (!/^#[0-9a-f]{6}$/i.test(hex)) throw Error('Invalid paint ' + hex);
    const [r,g,b] = hex.slice(1).match(/../g).map(n => parseInt(n,16)/255);
    return {r,g,b};
  };
  const colorKey = ({r,g,b}) => '#'+[r,g,b].map(n=>Math.round(n*255).toString(16).padStart(2,'0')).join('').toUpperCase();
  const png = async node => figma.base64Encode(await node.exportAsync({format:'PNG',constraint:{type:'SCALE',value:1}}));
  const mark = (node,label) => putTag(node,'semantic',label);
  const interactive = node => putTag(node,'interactive','true');
  const attach = (parent,node,x,y) => {
    parent.appendChild(node);
    if (parent.layoutMode && parent.layoutMode !== 'NONE') node.layoutPositioning = 'ABSOLUTE';
    node.x = x; node.y = y;
    return node;
  };
  const auto = node => {
    const children = 'children' in node ? node.children.map(child=>({child,x:child.x,y:child.y})) : [];
    node.layoutMode='VERTICAL';
    node.primaryAxisSizingMode='FIXED';
    node.counterAxisSizingMode='FIXED';
    for (const {child,x,y} of children) {child.layoutPositioning='ABSOLUTE'; child.x=x; child.y=y;}
    return node;
  };
  function description(node) {
    const out = {...snapshot(node),fills:Array.isArray(node.fills)?copy(node.fills):[]};
    for (const prop of ['opacity','rotation','visible','layoutMode','layoutPositioning','clipsContent','overflowDirection','scrollBehavior','cornerRadius','strokeWeight','strokeAlign','textAutoResize','textAlignHorizontal']) {
      if (['number','boolean','string'].includes(typeof node[prop])) out[prop]=node[prop];
    }
    for (const prop of ['strokes','effects','reactions']) if(Array.isArray(node[prop])) out[prop]=copy(node[prop]);
    if (node.boundVariables && Object.keys(node.boundVariables).length) out.boundVariables=copy(node.boundVariables);
    if (node.type==='TEXT') {
      out.characters=node.characters;
      out.fontSize=node.fontSize;
      out.fontName=copy(node.fontName);
    }
    if (readTag(node,'semantic')) out.semanticId=readTag(node,'semantic');
    if (readTag(node,'interactive')) out.interactive=true;
    if (readTag(node,'component')) out.componentName=readTag(node,'component');
    if ('children' in node) out.children=node.children.map(description);
    return out;
  }
  function hashString(str) {
    let a=0x811c9dc5,b=0x9e3779b1;
    for (let i=0;i<str.length;i++) {const n=str.charCodeAt(i); a=Math.imul(a^n,0x01000193); b=Math.imul(b^n,0x85ebca6b);}
    return [str.length,(a>>>0).toString(16),(b>>>0).toString(16)].join(':');
  }
  const owned = (page) => page.children.filter(n=>[plan.digest,plan.migration?.previousDigest].includes(readTag(n,'digest')));
  const stateKey = state => state.screen+'--'+state.state;
  const frameName = state => '11 · 마이 / '+state.title+' · '+state.state;
  async function context(params) {
    const target=plan.target;
    const page=figma.currentPage, fileKey=figma.fileKey??null;
    if (params?.fileKey!==target.fileKey || params?.digest!==plan.digest || (fileKey && fileKey!==target.fileKey) ||
        figma.root.name!==target.documentName || page.id!==target.pageId || page.name!==target.pageName) throw Error('승인된 대상이나 계획과 불일치');
    await page.loadAsync();
    const map=await figma.getNodeByIdAsync('41:81');
    if (map?.name!=='07 · 메인 / 발견 지도' || map.type!=='FRAME' || map.parent?.id!==page.id || map.width!==390 || map.height!==844) throw Error('발견 지도 기준 프레임 불일치');
    return {page,map,fileKey};
  }
  async function fonts() {
    const installed=(await figma.listAvailableFontsAsync()).map(x=>x.fontName);
    for (const family of ['Pretendard','Noto Sans KR','Apple SD Gothic Neo']) {
      const medium=installed.find(n=>n.family===family&&n.style==='Medium');
      const bold=installed.find(n=>n.family===family&&n.style==='Bold');
      if (medium&&bold) {
        try {await Promise.all([figma.loadFontAsync(medium),figma.loadFontAsync(bold)]);return {500:medium,700:bold};}
        catch (_) { /* Continue to the existing document font. */ }
      }
    }
    throw Error('사용 가능한 한국어 Medium/Bold 서체가 없음');
  }
  async function analyze(ctx) {
    return {documentName:figma.root.name,fileKey:ctx.fileKey,pageId:ctx.page.id,pageName:ctx.page.name,
      digest:plan.digest,fonts:await fonts(),map:snapshot(ctx.map),roots:ctx.page.children.map(snapshot),
      authored:owned(ctx.page).map(snapshot)};
  }
  function preservation(ctx) {
    const roots=ctx.page.children.filter(n=>!owned(ctx.page).includes(n));
    return roots.map(n=>({node:snapshot(n),tree:hashString(JSON.stringify(description(n)))}));
  }
  const route = destinationId => ({trigger:{type:'ON_CLICK'},actions:[{
    type:'NODE',destinationId,navigation:'NAVIGATE',transition:null
  }]});
  async function build(ctx) {
    if (owned(ctx.page).length || ctx.page.children.some(n=>n.name==='11 · 마이 / 구성 요소' || plan.screens.some(state=>frameName(state)===n.name))) throw Error('기존 마이페이지 프레임 충돌');
    let phase="기존 노드 지문";
    const before=preservation(ctx);
    const loaded=await fonts();
    const created=[];
    let collection;
    try {
      phase="색 변수";
      const variablesByHex=new Map();
      const all=await figma.variables.getLocalVariablesAsync('COLOR');
      for (const variable of all) {
        const value=Object.values(variable.valuesByMode)[0];
        if (value && typeof value.r==='number') variablesByHex.set(colorKey(value),variable);
      }
      for (const [name, hex] of Object.entries(plan.colors)) {
        if (variablesByHex.has(hex)) continue;
        collection??=figma.variables.createVariableCollection('BugMap · 마이페이지');
        const variable=figma.variables.createVariable(name,collection,'COLOR');
        variable.setValueForMode(collection.defaultModeId,rgb(hex));
        variablesByHex.set(hex,variable);
      }
      const paint = hex => {
        const color=rgb(hex), resolved={type:'SOLID',color};
        const variable=variablesByHex.get(hex.toUpperCase());
        return variable ? figma.variables.setBoundVariableForPaint(resolved,'color',variable) : resolved;
      };
      function surface(name,w,h,fill) {
        const n=auto(figma.createFrame());
        n.name=name; n.resize(w,h); n.fills=fill?[paint(fill)]:[]; n.clipsContent=false;
        return n;
      }
      function layer(parent,item,dx=0,dy=0) {
        const p=item.props??{}, x=Number(p.x??item.x??0)-dx, y=Number(p.y??item.y??0)-dy;
        let n;
        if (item.kind==='text') {
          n=figma.createText();
          n.fontName=loaded[p['font-weight']]??loaded[500];
          n.fontSize=Number(p['font-size']);
          n.characters=item.text;
          n.lineHeight={unit:'PIXELS',value:Math.ceil(n.fontSize*1.2)};
          n.fills=[paint(p.fill)];
          n.textAutoResize='WIDTH_AND_HEIGHT';
          const xpos=p['text-anchor']==='middle'?x-n.width/2:x;
          attach(parent,n,xpos,y-n.fontSize);
        } else if (item.kind==='svg') {
          n=figma.createNodeFromSvg(item.data);
          if(n.type==='FRAME') auto(n);
          if ('fills' in n) n.fills=[];
          attach(parent,n,x,y);
        } else {
          n=figma.createRectangle();
          n.resize(Number(p.width),Number(p.height));
          n.cornerRadius=Number(p.rx??0);
          if (item.kind==='image') {
            const path=p.href.replace('../','');
            const asset=plan.assets[path];
            if (!asset) throw Error('승인되지 않은 사진: '+path);
            let imageHash=imagePaths.get(path);
            if(!imageHash) {
              imageHash=figma.createImage(figma.base64Decode(asset)).hash;
              imagePaths.set(path,imageHash);
            }
            n.fills=[{type:'IMAGE',imageHash,scaleMode:'FIT'}];
            putTag(n,'asset',path);
            n.cornerRadius=12;
          } else {
            n.fills=p.fill&&!['none','transparent','#fff'].includes(p.fill)?[paint(p.fill)]:[];
            if(p.stroke && p.stroke!=='none'){
              n.strokes=[paint(p.stroke)];
              n.strokeWeight=Number(p['stroke-width']??1);
              n.strokeAlign='INSIDE';
            }
          }
          attach(parent,n,x,y);
        }
        n.name=item.name || ({text:item.text,rect:'도형',image:'대표 사진',svg:'Lucide'}[item.kind]);
        if(item.name) mark(n,item.name);
        return n;
      }
      const mapX=ctx.map.x, mapY=ctx.map.y;
      const right=Math.max(...ctx.page.children.map(n=>n.x+n.width));
      const originX=Math.max(right+180,mapX+650);
      const originY=mapY;
      phase="구성 요소 섹션";
      const staging=figma.createSection(); created.push(staging);
      staging.name='11 · 마이 / 구성 요소'; staging.resizeWithoutConstraints(1720,700);
      staging.x=originX; staging.y=originY-820;
      putTag(staging,'digest',plan.digest);
      const masters=new Map(), roots=new Map(), interactions=new Map();
      const component = (key,items,width,height,anchorX,anchorY,semantic) => {
        if(masters.has(key)) return masters.get(key);
        const master=auto(figma.createComponent()); master.name='BugMap · '+key;
        master.resize(width,height); master.fills=[]; master.clipsContent=false;
        for (const item of items) layer(master,item,anchorX,anchorY);
        putTag(master,'component',semantic);
        const index=masters.size;
        staging.appendChild(master); master.x=20+(index%4)*420;master.y=25+Math.floor(index/4)*116;
        masters.set(key,master);
        return master;
      };
      const place = (root,master,x,y,name,hit)=> {
        const n=attach(root,master.createInstance(),x,y);
        n.name=name;
        putTag(n,'component',readTag(master,'component'));
        if(hit)interactive(n);
        return n;
      };
      const plainText=(name,text,x,y,size,hex)=>({kind:'text',name,text,props:{x,y,fill:hex,'font-size':size,'font-weight':size===16?700:500}});
      for (const [index,state] of plan.screens.entries()) {
        const key=stateKey(state);
        phase="화면 "+key;
        const frame=surface(frameName(state),390,844,state.background);
        created.push(frame);
        frame.x=originX+(index%6)*460;
        frame.y=originY+Math.floor(index/6)*940;
        frame.clipsContent=true;
        putTag(frame,'digest',plan.digest); putTag(frame,'state',key);
        roots.set(key,frame);
        const taps={};
        const layers=state.layers;
        const headingIndex=layers.findIndex(item=>item.name==='listing-heading');
        const navIndex=layers.findIndex(item=>item.name==='nav-label-0')-4;
        const part=(items)=>items.map(item=>layer(frame,item));
        if (headingIndex!==-1) {
          part(layers.slice(0,headingIndex));
          const modelY=state.state.startsWith('many-')?340:360;
          const viewport=surface('목록 · 세로 스크롤',390,744-modelY);
          viewport.clipsContent=true;
          viewport.overflowDirection='VERTICAL';
          attach(frame,viewport,0,modelY);
          const listLayers=layers.slice(headingIndex+1,navIndex);
          const heading=layers[headingIndex];
          layer(frame,heading);
          for(let i=0;i<listLayers.length;i++){
            const item=listLayers[i];
            if (!/^row-\d+$/.test(item.name)) {
              if (item.name==='fifth-row') {
                const posts=state.screen==='my-posts', y=Number(item.props.y);
                const first={...item,name:'row-4'};
                const details=[];
                let pointer=i+1;
                while(pointer<listLayers.length && ['image','text'].includes(listLayers[pointer].kind)) details.push(listLayers[pointer++]);
                const title=details.find(x=>x.name==='fifth-title');
                const rowspec=posts?'postRow':'recordRow';
                const rest=posts
                  ? [plainText('kind-4','자유게시판 · 11월 17일 게시',32,y+47,13,plan.colors.secondary)]
                  : [plainText('kind-4','관찰',110,y+48,13,plan.colors.secondary),plainText('meta-4','11월 17일 12:10 발견',110,y+69,13,plan.colors.secondary)];
                place(viewport,component(state.screen+' fifth',[first,...details,...rest],350,88,20,y,rowspec),20,y-modelY,'다섯 번째 항목',true);
                const extraY=y+94, extraRow={...first,props:{...first.props,y:extraY}};
                const sixth=posts?'탐방 기록을 올렸어요':'칠성무당벌레';
                const seventh=[extraRow,plainText('name-5',sixth,posts?32:110,extraY+26,16,plan.colors.text)];
                if(posts) seventh.push(plainText('kind-5','자유게시판 · 11월 16일 게시',32,extraY+47,13,plan.colors.secondary));
                else {
                  seventh.push({...details.find(x=>x.kind==='image'),name:'photo-5',props:{...details.find(x=>x.kind==='image').props,y:extraY+10,href:'../assets/photos/ladybird.png'}});
                  seventh.push(plainText('kind-5','관찰',110,extraY+48,13,plan.colors.secondary),plainText('meta-5','11월 16일 10:40 발견',110,extraY+69,13,plan.colors.secondary));
                }
                place(viewport,component(state.screen+' sixth',seventh,350,88,20,extraY,rowspec),20,extraY-modelY,'여섯 번째 항목',true);
                attach(viewport,surface('목록 끝 여백',350,12),20,extraY+88-modelY);
                i=pointer-1;
              } else layer(viewport,item,0,modelY);
              continue;
            }
            const y=Number(item.props.y), row=[item];
            let pointer=i+1;
            while(pointer<listLayers.length && !/^row-\d+$|^fifth-row$/.test(listLayers[pointer].name)) row.push(listLayers[pointer++]);
            // Native logo/image source coordinates vary by state only by row offset.
            const rowKey=state.screen+' '+item.name;
            place(viewport,component(rowKey,row,350,88,20,y,state.screen==='my-posts'?'postRow':'recordRow'),20,y-modelY,item.name,true);
            i=pointer-1;
          }
          part(layers.slice(navIndex));
          const name=layers.find(item=>item.name==='nickname-control');
          const target=(label,x,y,w,h)=>{
            const hit=surface(label,w,h);
            interactive(hit); attach(frame,hit,x,y);
            return hit;
          };
          taps.records=target('내 기록 탭',20,264,175,48);
          taps.posts=target('내 커뮤니티 글 탭',195,264,175,48);
          taps.edit=target('닉네임 수정',Number(name.props.x),170,Number(name.props.width),44);
          taps.map=target('지도 탭',16,752,85,50);
        } else {
          part(layers);
          const target=(label,x)=>{const hit=surface(label,164,48);interactive(hit);attach(frame,hit,x,275);return hit;};
          taps.cancel=target('취소',20);
          if(['editing','request-error'].includes(state.state)) taps.save=target(state.state==='request-error'?'다시 시도':'저장',196);
        }
        interactions.set(key,taps);
      }
      for(const [key,tap] of interactions){
        phase="프로토타입 "+key;
        const destination=(node,to)=>node&&to!==key&&roots.has(to)?node.setReactionsAsync([route(roots.get(to).id)]):null;
        if(tap.records){
          await destination(tap.records,key==='my-posts--many-posts'?'my-records--many-records':'my-records--default');
          await destination(tap.posts,key==='my-records--many-records'?'my-posts--many-posts':'my-posts--default');
          await destination(tap.edit,'my-nickname-edit--initial');
          await tap.map.setReactionsAsync([route(ctx.map.id)]);
        }
        if(tap.cancel && key!=='my-nickname-edit--saving') await destination(tap.cancel,'my-records--default');
        if(tap.save) await destination(tap.save,'my-nickname-edit--saved');
      }
      phase="기존 노드 비교";
      const after=preservation(ctx);
      if (JSON.stringify(before)!==JSON.stringify(after)) throw Error('기존 노드 변경 감지');
      return {meta:await analyze(ctx),roots:[...roots].map(([state,node])=>({state,...snapshot(node)})),masters:[...masters.values()].map(snapshot),preserved:after.length, before,after};
    } catch(error) {
      for (const node of created.reverse()) if(!node.removed) node.remove();
      if(collection) collection.remove();
      return {failed:phase+": "+explain(error),meta:await analyze(ctx)};
    }
  }
  async function polish(ctx) {
    const sections=owned(ctx.page);
    const state=sections.find(n=>readTag(n,'state')==='my-records--default');
    if (!state || sections.length!==18) throw Error('수정할 검증된 마이페이지 그룹 없음');
    let unclipped=0;
    for(const root of sections) {
      const artwork=root.findAll(n=>n.type==='FRAME' && ['Lucide','edit-pencil','무선 통신 표시'].includes(n.name));
      for(const frame of artwork){
        let parent=frame.parent;
        while(parent && parent!==root && parent.type!=='INSTANCE') parent=parent.parent;
        if(parent?.type==='INSTANCE') continue;
        if(frame.clipsContent){frame.clipsContent=false;unclipped++;}
      }
    }
    const mapTab=await figma.getNodeByIdAsync('41:482');
    let ancestor=mapTab?.parent;
    while(ancestor && ancestor.id!==ctx.map.id) ancestor=ancestor.parent;
    if(mapTab?.type!=='FRAME' || mapTab.name!=='마이' || mapTab.parent?.id!=='41:462' || !ancestor) throw Error('메인 지도의 마이 탭 대상 불일치');
    const current=copy(mapTab.reactions);
    const linked=current.some(reaction=>reaction.trigger?.type==='ON_CLICK' && reaction.actions?.some(action=>action.destinationId===state.id));
    if(!linked) {
      if(current.some(reaction=>reaction.trigger?.type==='ON_CLICK')) throw Error('기존 마이 탭 클릭 연결이 있어 보존해야 함');
      await mapTab.setReactionsAsync([...current,route(state.id)]);
    }
    return {meta:await analyze(ctx),unclipped,mapTap:{id:mapTab.id,before:current,after:copy(mapTab.reactions),destination:state.id}};
  }
  async function reviseListLayout(ctx) {
    const migration=plan.migration;
    const actualRoots=new Map(owned(ctx.page).filter(n=>n.type==='FRAME').map(n=>[readTag(n,'state'),n]));
    if(actualRoots.size!==17 || migration.roots.some(({key,nodeId})=>actualRoots.get(key)?.id!==nodeId)) {
      throw Error('기존 편집 프레임 17개의 실제 ID가 승인된 마이페이지와 다릅니다.');
    }
    const beforeExternal=preservation(ctx);
    const changes=[];
    const identity = root => {
      const list = root.findAll(node=>Array.isArray(node.reactions) && node.reactions.length);
      return { reactions: [root,...list].map(n=>[n.id,copy(n.reactions)]),images:images(root),
        contentNames:root.children.filter(n=>['records-tab','posts-tab','observations','collections'].includes(n.name))
          .map(n=>[n.id,n.characters,n.x,n.y]) };
    };
    const beforeIdentity=Object.fromEntries([...actualRoots].map(([name,root])=>[name,identity(root)]));
    const audit=[];
    for(const [key,root] of actualRoots){
      const viewport=root.children.find(n=>n.name==='목록 · 세로 스크롤');
      const heading=root.children.find(n=>n.name==='listing-heading');
      if(!viewport) {
        if(heading || !key.startsWith('my-nickname-edit--') || key.endsWith('--saved')) throw Error('목록 프레임 누락: '+key);
        continue;
      }
      if(viewport.type!=='FRAME'||viewport.overflowDirection!=='VERTICAL'||!viewport.clipsContent ||
         viewport.y+viewport.height!==migration.listBottom || (heading && (heading.type!=='TEXT'||heading.reactions.length))) {
        throw Error('목록 또는 제목 속성 불일치: '+key);
      }
      changes.push({key,root,viewport,heading,x:viewport.x,y:viewport.y,width:viewport.width,height:viewport.height,
        items:viewport.children.map(node=>({node,x:node.x,y:node.y}))});
    }
    if(changes.length!==11) throw Error('마이페이지 목록 상태 개수 불일치');
    try {
      for(const entry of changes){
        const {viewport}=entry;
        viewport.y=migration.listTop;
        viewport.resizeWithoutConstraints(entry.width,migration.listBottom-migration.listTop);
        for(const {node,x,y} of entry.items) {node.x=x;node.y=y;}
        const first=viewport.children.find(n=>n.name==='row-0');
        const fifth=viewport.children.find(n=>n.name==='다섯 번째 항목');
        const footer=entry.root.children.find(n=>n.name==='지도 탭');
        if(viewport.y!==migration.listTop || viewport.y+viewport.height!==migration.listBottom ||
          (first && viewport.y+first.y!==migration.listTop) ||
          (fifth && viewport.height-fifth.y!==migration.peek) ||
          !footer || footer.y<migration.listBottom) throw Error('Figma 목록 위치 확인 실패: '+entry.key);
        audit.push({key:entry.key,rootId:entry.root.id,viewportId:viewport.id,
          listTop:viewport.y,listBottom:viewport.y+viewport.height,firstRow:first?viewport.y+first.y:null,
          peek:fifth?viewport.height-fifth.y:null,removedHeadingId:entry.heading?.id??null});
      }
      const afterIdentity=Object.fromEntries([...actualRoots].map(([key,root])=>[key,identity(root)]));
      if (JSON.stringify(afterIdentity)!==JSON.stringify(beforeIdentity) ||
          JSON.stringify(preservation(ctx))!==JSON.stringify(beforeExternal)) throw Error('보존해야 할 탭·사진·기존 프레임 변경 감지');
    } catch(error) {
      for(const {viewport,x,y,width,height,items} of changes) {
        viewport.resizeWithoutConstraints(width,height); viewport.x=x; viewport.y=y;
        for(const item of items) {item.node.x=item.x;item.node.y=item.y;}
      }
      throw error;
    }
    for(const entry of changes) if(entry.heading) entry.heading.remove();
    for(const root of owned(ctx.page)) putTag(root,'digest',plan.digest);
    return {meta:await analyze(ctx),audit,retained:beforeExternal.length,preservedMyRoots:[...actualRoots].map(([key,root])=>({key,id:root.id}))};
  }
  async function wirePrototype(ctx, mode) {
    if (!['basic','overlay','retry'].includes(mode)) throw Error('지원되지 않는 연결 범위');
    const roots=new Map(owned(ctx.page).filter(n=>n.type==='FRAME').map(n=>[readTag(n,'state'),n]));
    if(roots.size!==17 || plan.migration.roots.some(({key,nodeId})=>roots.get(key)?.id!==nodeId)) throw Error('검증된 마이페이지 상태와 불일치');
    const before=preservation(ctx);
    const mutations=[], created=[], checks=[];
    function one(parent,name) {
      const node=parent.children.find(n=>n.name===name);
      if(!node) throw Error('조작 대상 없음: '+parent.name+' / '+name);
      return node;
    }
    function hit(frame,name,x,y,width,height) {
      const present=frame.children.find(n=>n.name===name);
      if(present) return present;
      const node=auto(figma.createFrame());
      created.push(node);
      node.name=name; node.resize(width,height); node.fills=[]; node.clipsContent=false;
      interactive(node);
      return attach(frame,node,x,y);
    }
    const go=(key,navigation='NAVIGATE')=>({type:'NODE',destinationId:roots.get(key).id,navigation,transition:null});
    const click=action=>({trigger:{type:'ON_CLICK'},actions:[action]});
    const reduced = reactions=>reactions.map(r=>({
      trigger:r.trigger.type==='AFTER_TIMEOUT'
        ? {type:r.trigger.type,timeout:Math.round(r.trigger.timeout*1000)/1000} : r.trigger,
      actions:r.actions.map(a=>a.type==='NODE'?{type:a.type,destinationId:a.destinationId,navigation:a.navigation}:a)
    }));
    async function replace(key,node,trigger,reaction) {
      const existing=copy(node.reactions);
      const watchedbefore=existing.filter(r=>r.trigger?.type===trigger);
      const wanted=reaction?[reaction]:[];
      if(JSON.stringify(reduced(watchedbefore))!==JSON.stringify(reduced(wanted))) {
        await node.setReactionsAsync([...existing.filter(r=>r.trigger?.type!==trigger),...wanted]);
        mutations.push({node,existing});
      }
      const actual=copy(node.reactions).filter(r=>r.trigger?.type===trigger);
      if(JSON.stringify(reduced(actual))!==JSON.stringify(reduced(wanted))) throw Error('연결 읽기 불일치: '+key+' / '+node.name);
      checks.push({key,id:node.id,name:node.name,reactions:actual});
    }
    let phase='';
    try {
      for(const [key,frame] of roots) {
        phase=key;
        const isPosts=key.startsWith('my-posts--');
        const list=isPosts||key.startsWith('my-records--')||key==='my-nickname-edit--saved';
        if(mode==='retry') {
          if(list&&key.endsWith('--loading')) {
            await replace(key,frame,'AFTER_TIMEOUT',{trigger:{type:'AFTER_TIMEOUT',timeout:0.7},
              actions:[go(isPosts?'my-posts--default':'my-records--default')]});
          }
          continue;
        }
        if(list) {
          if(mode==='overlay') {
            await replace(key,one(frame,'닉네임 수정'),'ON_CLICK',click(go('my-nickname-edit--initial','OVERLAY')));
            continue;
          }
          const active=one(frame,isPosts?'내 커뮤니티 글 탭':'내 기록 탭');
          await replace(key,active,'ON_CLICK',null);
          if(key.endsWith('--error')){
            const viewport=one(frame,'목록 · 세로 스크롤'), caption=one(viewport,'retry');
            await replace(key,hit(frame,'목록 다시 시도',20,viewport.y+caption.y-15,125,48),
              'ON_CLICK',click(go(isPosts?'my-posts--loading':'my-records--loading')));
          }
          continue;
        }
        if(['my-nickname-edit--initial','my-nickname-edit--invalid','my-nickname-edit--duplicate'].includes(key)){
          const field=one(frame,'field');
          await replace(key,hit(frame,'닉네임 입력 예시',field.x,field.y,field.width,field.height),'ON_CLICK',
            click(go('my-nickname-edit--editing',mode==='overlay'?'SWAP':'NAVIGATE')));
        }
        if(key==='my-nickname-edit--editing'||key==='my-nickname-edit--request-error'){
          await replace(key,one(frame,key.endsWith('--editing')?'저장':'다시 시도'),'ON_CLICK',
            click(go('my-nickname-edit--saving',mode==='overlay'?'SWAP':'NAVIGATE')));
        }
        if(mode==='overlay'&&key!=='my-nickname-edit--saving'){
          await replace(key,one(frame,'취소'),'ON_CLICK',click({type:'CLOSE'}));
        } else if(mode==='basic'&&key==='my-nickname-edit--initial'){
          await replace(key,one(frame,'취소'),'ON_CLICK',click({type:'BACK'}));
        }
        if(mode==='basic'&&key==='my-nickname-edit--saving'){
          await replace(key,frame,'AFTER_TIMEOUT',
            {trigger:{type:'AFTER_TIMEOUT',timeout:0.7},actions:[go('my-nickname-edit--saved')]});
        }
      }
      if(JSON.stringify(preservation(ctx))!==JSON.stringify(before)) throw Error('대상 밖 프레임 변경 감지');
      return {meta:await analyze(ctx),mode,checks,retained:before.length,created:created.map(snapshot)};
    } catch(error) {
      const rollback=[];
      for(const {node,existing} of mutations.reverse()){
        try {await node.setReactionsAsync(existing);}
        catch(restoreError){rollback.push(node.id+': '+explain(restoreError))}
      }
      for(const node of created.reverse()) if(!node.removed) node.remove();
      return {failed:phase+': '+explain(error)+(rollback.length?' / 복원 오류: '+rollback.join('; '):''),meta:await analyze(ctx)};
    }
  }
  function images(root) {
    const rows=[];
    for (const node of [root,...root.findAll(n=>n.type==='RECTANGLE')]) {
      const asset=readTag(node,'asset');
      if(asset) rows.push({nodeId:node.id,asset,fillIndex:0,imageHash:node.fills[0].imageHash});
    }
    return rows;
  }
  return async (mode,params) => {
    const ctx=await context(params);
    if(mode==='status') return analyze(ctx);
    if(mode==='build') {try{return await build(ctx)}catch(error){return {failed:explain(error),meta:await analyze(ctx)}}}
    if(mode==='polish') {try{return await polish(ctx)}catch(error){return {failed:explain(error),meta:await analyze(ctx)}}}
    if(mode==='layout') {try{return await reviseListLayout(ctx)}catch(error){return {failed:explain(error),meta:await analyze(ctx)}}}
    if(mode==='wire') {try{return await wirePrototype(ctx,String(params.state))}catch(error){return {failed:explain(error),meta:await analyze(ctx)}}}
    if(mode==='export') {
      const state=String(params.state);
      const node=owned(ctx.page).find(n=>readTag(n,'state')===state);
      if(!node||node.type!=='FRAME') throw Error('상태 프레임을 찾을 수 없음: '+state);
      return {fileKey:ctx.fileKey,pageId:ctx.page.id,digest:plan.digest,state,tree:description(node),png:await png(node),images:images(node)};
    }
    throw Error('지원되지 않는 작업');
  };
})();
