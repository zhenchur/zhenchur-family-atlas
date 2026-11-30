(()=>{
 const root=document.getElementById('one-geo'),host=document.getElementById('one-family'),source=document.getElementById('one-map-data');
 if(!root||!host||!source)return;
 const data=JSON.parse(source.textContent),geo={"xy":{"panasivka-skalat":[616.248,93.983],"dustobod":[743.532,125.762],"kryvyi":[637.382,99.541],"lviv":[611.058,92.695],"kryv-record":[637.382,99.541],"dost-record":[743.532,125.762],"kyiv":[628.781,90.545],"moscow":[646.005,72.811],"sankt":[625.873,59.833],"tver":[641.095,69.286],"voronezh":[651.958,86.363],"mykolaiv":[633.71,102.889],"vaslui":[621.793,104.134],"aktobe":[701.901,91.154],"uzhur":[783.079,74.213],"eniseysk":[783.711,64.331],"iskitim":[766.985,76.41],"berestyn":[642.61,94.312],"arkhangelsk":[649.178,46.778],"starzyska":[609.77,92.199],"tsetulia":[609.509,92.24],"novoiavorivsk":[609.815,92.373],"yavoriv":[609.293,92.347],"zvezdny":[823.737,69.631],"tulun":[812.806,77.805],"osinniki":[779.265,79.838],"krasnoyarsk":[789.943,71.895],"poltava":[640.083,93.568],"ivfrank":[613.048,95.917],"bolshie-polyanki":[679.42,75.077],"kalach":[657.489,90.648],"broadview":[302.589,124.007],"surgut":[732.239,55.956],"puksozero":[650.323,52.151],"russia":[710.109,52.687],"turkmen":[718.262,132.961],"uzbekistan":[727.823,121.386],"kazakhstan":[732.133,97.063],"altai":[769.101,83.784],"irkutsk":[822.248,69.39],"amur":[890.206,82.11],"tatarstan":[680.541,74.03],"yugra":[726.971,55.453],"smolobl":[634.495,76.312],"mosobl":[646.022,72.921],"ohio":[297.37,127.909],"usa-source":[252.498,130.862],"zaluzhzhia-yavoriv":[609.4,92.244],"usageneric":[252.498,130.862],"shklo":[609.732,92.28],"vereshchytsia":[609.97,92.171]},"regional":["altai","irkutsk","amur","tatarstan","yugra","smolobl","mosobl","ohio","russia","turkmen","uzbekistan","kazakhstan","tulun","usageneric","usa-source"],"short":{"dustobod":"Дустобод","kryvyi":"Кривой Рог","dost-record":"Дустобод","kryv-record":"Кривой Рог","starzyska":"Старичи","ohio":"Огайо","broadview":"Бродвью-Хайтс","uzhur":"Ужур","amur":"Амурская область","moscow":"Москва","zvezdny":"Звёздный","tsetulia":"Цетуля","novoiavorivsk":"Новояворовск","turkmen":"Туркменистан","yugra":"Югра","russia":"Россия","usa-source":"США","altai":"Алтайский край","lviv":"Львов","kyiv":"Киев","zaluzhzhia-yavoriv":"Залужье","usageneric":"США","shklo":"Шкло","vereshchytsia":"Верещица"},"ref":[1200,600],"focus":[[250.888,72.015],[956.349,144.819],[602.07,16.727],[753.094,194.566]]};
 const xy=geo.xy,region=new Set(geo.regional),places=new Map(data.places.map(p=>[p.id,p])),people=new Map(data.people.map(p=>[p.id,p])),records=[];
 for(const p of people.values()){
  const ids=(p.places||[]).map(q=>typeof q==='string'?q:q.id);
  const key=ids.find(k=>Object.hasOwn(xy,k));
  records.push({person:p,pid:p.id,key:key||ids[0]||'unknown',q:key?xy[key]:null,isRegion:region.has(key),family:p.status==='family'});
 }
 const map=root.querySelector('.og-map'),shape=root.querySelector('.og-shape'),stems=root.querySelector('.og-stems'),labels=root.querySelector('.og-labels'),strip=root.querySelector('.og-strip'),lines=root.querySelector('.og-lines'),points=root.querySelector('.og-points'),clipRect=root.querySelector('clipPath rect');
 const value=root.querySelector('.og-zoom-value'),selection=root.querySelector('.og-selection'),tip=root.querySelector('.og-readout');
 const ns='http://www.w3.org/2000/svg';
 const elements=new Map(),recordById=new Map(records.map(r=>[r.pid,r]));
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');ctx.font='500 12px system-ui,sans-serif';
 const create=(tag,attrs={},txt)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(txt!==undefined)e.textContent=txt;return e;};
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 let selected=null,neighbours=new Map(),matches=null,camera={z:1,cx:600,cy:300},w=0,h=0,gh=0,unit=1,pending=false,lastLayout=new Map();
 const known=records.filter(r=>r.q),unknown=records.filter(r=>!r.q);
 function markerLabel(r){
  const place=places.get(r.key)?.name||'Место неизвестно';
  return [r.person.name,place,r.person.disambiguator].filter(Boolean).join(' · ');
 }
 function makeMarker(r){
  const a=create('a',{href:'#one-geo',class:'og-person','aria-label':markerLabel(r)});
  a.dataset.person=r.pid;a.dataset.place=r.key;a.dataset.tooltip=markerLabel(r);
  a.append(create('circle',{r:7.5,fill:'transparent',class:'og-hit'}),create('circle',{r:6.2,class:'og-halo'}),create('circle',{r:3.7,class:'og-disc'}));
  points.append(a);elements.set(r.pid,a);
 }
 records.forEach(makeMarker);
 function dimensions(){
  w=map.clientWidth;h=map.clientHeight;
  const compact=w<490,cols=Math.max(1,Math.floor((w-26)/(compact?17:20)));
  gh=h-(unknown.length?39+Math.ceil(unknown.length/cols)*(compact?18:21):4);
  unit=Math.min(w/1200,gh/600);
  map.setAttribute('viewBox','0 0 '+w+' '+h);clipRect.setAttribute('width',w);clipRect.setAttribute('height',gh);
 }
 function worldToScreen(q){const sc=unit*camera.z;return [(q[0]-camera.cx)*sc+w/2,(q[1]-camera.cy)*sc+gh/2];}
 function setCamera(z,cx,cy){
  camera.z=clamp(z,1,20);
  const hw=w/(2*unit*camera.z),hh=gh/(2*unit*camera.z);
  camera.cx=hw>=600?600:clamp(cx,hw-16,1200-hw+16);
  camera.cy=hh>=300?300:clamp(cy,hh-12,600-hh+12);
 }
 function zoomAt(factor,anchorX=w/2,anchorY=gh/2){
  const old=unit*camera.z,wx=camera.cx+(anchorX-w/2)/old,wy=camera.cy+(anchorY-gh/2)/old,z=clamp(camera.z*factor,1,20),sc=unit*z;
  setCamera(z,wx-(anchorX-w/2)/sc,wy-(anchorY-gh/2)/sc);requestDraw();
 }
 function requestDraw(){if(!pending){pending=true;requestAnimationFrame(()=>{pending=false;draw();});}}
 function layout(){
  const out=new Map(),sc=unit*camera.z;
  const distance=Math.min(43,(w<445?8.8:11.4)*(1+.5*Math.sqrt(camera.z-1))),padding=w<445?2.8:4;
  const clusters=new Map();
  for(const r of known){const key=r.q.join(',');if(!clusters.has(key))clusters.set(key,[]);clusters.get(key).push(r);}
  const groups=[...clusters.values()].sort((a,b)=>b.length-a.length||a[0].key.localeCompare(b[0].key));
  const placed=[];
  for(const group of groups){
   const [ax,ay]=worldToScreen(group[0].q);
   // Hexagonal positions keep individuals together and equally selectable within each place.
   const cells=[];
   for(let row=-4;row<=4;row++)for(let col=-4;col<=4;col++){
    const xx=(col+row*.5)*distance,yy=row*distance*.8660254;
    cells.push([xx,yy,Math.hypot(xx,yy),Math.atan2(yy,xx)]);
   }
   cells.sort((a,b)=>a[2]-b[2]||a[3]-b[3]);const dots=cells.slice(0,group.length);
   const midX=dots.reduce((a,c)=>a+c[0],0)/dots.length,midY=dots.reduce((a,c)=>a+c[1],0)/dots.length;
   const offsets=dots.map(c=>[c[0]-midX,c[1]-midY]);
   const radius=Math.max(...offsets.map(c=>Math.hypot(...c)))+distance/2;
   let cx=ax,cy=ay;
   if(ax>=-60&&ax<=w+60&&ay>=-60&&ay<=gh+60){
    // Dense regions may need room beyond the nearest cluster of markers.
    const searchSteps = 3600;
    for(let i=0;i<searchSteps;i++){
     const radiusOffset=i===0?0:2.9*Math.sqrt(i),ang=i*2.39996323+group[0].key.length;
     const x=ax+radiusOffset*Math.cos(ang),y=ay+radiusOffset*Math.sin(ang);
     if(camera.z<1.01&&(x<radius+2||x>w-radius-2||y<radius+2||y>gh-radius-2))continue;
     if(placed.some(p=>Math.hypot(p.x-x,p.y-y)<p.r+radius+padding))continue;
     cx=x;cy=y;break;
    }
   }
   placed.push({x:cx,y:cy,r:radius});
   group.forEach((r,i)=>{const x=cx+offsets[i][0],y=cy+offsets[i][1];out.set(r.pid,{x,y,ax,ay,cx,cy,r,visible:x>3&&x<w-3&&y>3&&y<gh-3});});
  }
  if(unknown.length){
   const cols=Math.max(1,Math.floor((w-26)/(w<490?17:20))),spacing=w<490?17:20;
   unknown.forEach((r,i)=>{const x=15+(i%cols)*spacing,y=gh+30+Math.floor(i/cols)*spacing;out.set(r.pid,{x,y,ax:x,ay:y,r,visible:true});});
  }
  return out;
 }
 function markerState(r,rec){
  const a=elements.get(r.pid),active=r.pid===selected,related=neighbours.has(r.pid),hit=matches?.has(r.pid);
  const cls=['og-person',r.family?'family':'archive',!r.q?'unlocated':r.isRegion?'broad':'',active?'selected':'',related?'related':'',hit?'found':'',matches&&!hit&&!active?'muted':''];
  a.setAttribute('class',cls.join(' '));a.setAttribute('transform','translate('+rec.x.toFixed(1)+' '+rec.y.toFixed(1)+')');a.setAttribute('visibility',rec.visible?'visible':'hidden');
  const radius=(active?5.2:related||hit?4.3:w<445?3.65:4.35)+(r.q?Math.min(2.2,.38*Math.sqrt(camera.z-1)):0);
  a.firstElementChild.setAttribute('r',r.q?Math.min(21,(w<445?4.4:5.7)*(1+.5*Math.sqrt(camera.z-1))):8.5);
  a.children[1].setAttribute('r',radius+2);a.lastElementChild.setAttribute('r',radius);
 }
 function lineFor(q,n,kind){
  lines.append(create('line',{x1:q.x,y1:q.y,x2:n.x,y2:n.y,class:'og-edge '+kind,'data-link-kind':kind}));
 }
 function drawLabels(L){
  const at=new Map();
  for(const [id,k] of L){if(!k.r.q||!k.visible)continue;const key=k.r.key.replace('kryv-record','kryvyi').replace('dost-record','dustobod');if(!at.has(key))at.set(key,[]);at.get(key).push(k);}
  const priority=['dustobod','kryvyi','ohio','starzyska','uzhur','yugra','amur','moscow','lviv','broadview','tver','altai','sankt','kyiv','iskitim','zvezdny','krasnoyarsk','aktobe'];
  const ordering=[...at.keys()].sort((a,b)=>{const rank=k=>priority.includes(k)?priority.indexOf(k):100;return rank(a)-rank(b)||at.get(b).length-at.get(a).length;});
  const max=camera.z<1.6?(w<430?4:7):(w<430?8:16);
  const blocked=[...L.values()].filter(p=>p.r.q&&p.visible).map(p=>({x:p.x-4,y:p.y-4,w:8,h:8}));
  const conflicts=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
  let count=0;
  for(const key of ordering){
   if(count>=max)break;
   const group=at.get(key),ax=group[0].ax,ay=group[0].ay;
   const title=geo.short[key]||places.get(key)?.name?.split(/\s·\s|, /)[0]||key;
   const tw=ctx.measureText(title).width+4;if(tw>w*.68)continue;
   const coords=group.map(t=>[t.x,t.y]);
   const minX=Math.min(...coords.map(t=>t[0])),maxX=Math.max(...coords.map(t=>t[0])),minY=Math.min(...coords.map(t=>t[1])),maxY=Math.max(...coords.map(t=>t[1]));
   const centerX=(minX+maxX)/2,centerY=(minY+maxY)/2;
   const options=[[centerX-tw/2,minY-20],[centerX-tw/2,maxY+5],[maxX+7,centerY-9],[minX-tw-7,centerY-9]];
   for(const dist of [30,46,65])for(const mul of [1,-1])options.push([centerX+mul*dist-tw/2,minY-dist*.7],[centerX+mul*dist-tw/2,maxY+dist*.7]);
   const b=options.map(([x,y])=>({x,y,w:tw,h:14})).find(b=>b.x>=2&&b.x+b.w<=w-2&&b.y>=3&&b.y+b.h<gh-2&&!blocked.some(k=>conflicts(k,b)));
   if(!b)continue;
   if(Math.hypot(b.x+b.w/2-ax,b.y+7-ay)>20)labels.append(create('line',{x1:ax,y1:ay,x2:clamp(ax,b.x,b.x+b.w),y2:clamp(ay,b.y,b.y+b.h),class:'og-spoke'}));
   labels.append(create('text',{x:b.x+2,y:b.y+11,class:'og-label'},title));blocked.push(b);count++;
  }
 }
 function draw(){
  dimensions();if(!(w>0&&h>0&&unit>0))return;setCamera(camera.z,camera.cx,camera.cy);
  const sc=unit*camera.z;
  shape.setAttribute('transform','translate('+(w/2-camera.cx*sc)+' '+(gh/2-camera.cy*sc)+') scale('+sc+')');
  stems.replaceChildren();labels.replaceChildren();strip.replaceChildren();lines.replaceChildren();
  const L=layout();lastLayout=L;
  if(unknown.length){
   strip.append(create('rect',{x:0,y:gh,width:w,height:h-gh,class:'og-dock'}),create('line',{x1:0,y1:gh,x2:w,y2:gh,class:'og-divider'}),create('text',{x:8,y:gh+15,class:'og-dock-label'},'Без точной геопривязки · '+unknown.length));
  }
  const anchored=new Set();
  for(const [id,k] of L){
   if(k.r.q&&k.visible&&Math.hypot(k.cx-k.ax,k.cy-k.ay)>5){
    const placeKey=k.ax.toFixed(1)+','+k.ay.toFixed(1);
    if(!anchored.has(placeKey)){stems.append(create('line',{x1:k.ax,y1:k.ay,x2:k.cx,y2:k.cy,class:'og-spoke'+(k.r.isRegion?' region':'')}),create('circle',{cx:k.ax,cy:k.ay,r:1.7,class:'og-anchor'}));anchored.add(placeKey);}
   }
   markerState(k.r,k);
  }
  drawLabels(L);
  const q=L.get(selected);
  if(q)for(const [id,kind] of neighbours){const n=L.get(id);if(n&&q.visible&&n.visible)lineFor(q,n,kind);}
  if(q&&q.visible)points.append(elements.get(selected));
  value.textContent=Math.round(camera.z*100)+'%';
  root.querySelector('[data-zoom="out"]').disabled=camera.z<=1;root.querySelector('[data-zoom="in"]').disabled=camera.z>=20;
 }
 function recenter(id){
  const positions=[id,...neighbours.keys()].map(k=>recordById.get(k)?.q).filter(Boolean);
  if(!positions.length)return;
  const xs=positions.map(p=>p[0]),ys=positions.map(p=>p[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
  const maxZoom=Math.max(3.3,Math.min(8,camera.z)),margin=w<445?38:52;
  const z=Math.min(maxZoom,(w-margin*2)/(unit*Math.max(1,maxX-minX)),(gh-margin*2)/(unit*Math.max(1,maxY-minY)));
  setCamera(z,(minX+maxX)/2,(minY+maxY)/2);
 }
 function highlight(v){
  if(Object.hasOwn(v,'id'))selected=people.has(v.id)?v.id:null;
  if(Object.hasOwn(v,'neighbours'))neighbours=new Map((v.neighbours||[]).filter(n=>n&&people.has(n.id)&&n.id!==selected).map(n=>[n.id,['family','fact','hyp','record','excluded'].includes(n.kind)?n.kind:'record']));
  if(Object.hasOwn(v,'matches'))matches=Array.isArray(v.matches)?new Set(v.matches):null;
  selection.textContent=selected?people.get(selected).name:'';
  if(v.recenter&&selected&&unit>0)recenter(selected);
  requestDraw();
 }
 host.addEventListener('one-highlight',e=>highlight(e.detail||{}));
 function choose(id){const r=recordById.get(id);if(!r)return;selected=id;selection.textContent=r.person.name;host.dispatchEvent(new CustomEvent('one-person',{detail:{id,placeId:r.key}}));requestDraw();}
 map.addEventListener('click',e=>{const a=e.target.closest('[data-person]');if(a){e.preventDefault();if(!suppressClick)choose(a.dataset.person);}});
 function read(id){const r=recordById.get(id);if(!r)return;tip.textContent=markerLabel(r);tip.hidden=false;}
 function clearTip(){tip.hidden=true;}
 map.addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;const a=e.target.closest('[data-person]');if(a&&!pointers.size)read(a.dataset.person);});
 map.addEventListener('pointerout',e=>{if(e.target.closest('[data-person]')!==e.relatedTarget?.closest?.('[data-person]'))clearTip();});
 map.addEventListener('focusin',e=>{const a=e.target.closest('[data-person]');if(a)read(a.dataset.person);});
 map.addEventListener('focusout',clearTip);
 root.querySelector('.og-toolbar').addEventListener('click',e=>{
  const b=e.target.closest('[data-zoom]');if(!b)return;
  if(b.dataset.zoom==='all'){camera={z:1,cx:600,cy:300};requestDraw();return;}
  const q=lastLayout.get(selected);zoomAt(b.dataset.zoom==='in'?1.65:1/1.65,q?.visible&&q.r.q?q.x:w/2,q?.visible&&q.r.q?q.y:gh/2);
 });
 const pointers=new Map();let suppressClick=false,initial=null,dragged=false;
 function pt(e){const b=map.getBoundingClientRect();return {x:e.clientX-b.left,y:e.clientY-b.top};}
 function gesture(){
  const list=[...pointers.values()];
  if(list.length===1)return {x:list[0].x,y:list[0].y,dist:0};
  if(list.length>1){const a=list[0],b=list[1];return{x:(a.x+b.x)/2,y:(a.y+b.y)/2,dist:Math.hypot(a.x-b.x,a.y-b.y)};}
  return null;
 }
 function begin(){const g=gesture();if(g)initial={g,cx:camera.cx,cy:camera.cy,z:camera.z};}
 map.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  const p=pt(e);if(p.y>=gh)return;
  pointers.set(e.pointerId,p);if(pointers.size===1){suppressClick=false;dragged=false;}begin();
 });
 map.addEventListener('pointermove',e=>{
  if(!pointers.has(e.pointerId)||!initial)return;
  pointers.set(e.pointerId,pt(e));const g=gesture(),base=initial.g;
  const delta=Math.hypot(g.x-base.x,g.y-base.y);
  if(!dragged&&delta<4&&Math.abs(g.dist-base.dist)<4)return;
  dragged=true;clearTip();
  if(map.setPointerCapture&&!map.hasPointerCapture(e.pointerId))try{map.setPointerCapture(e.pointerId)}catch(_){}
  const old=unit*initial.z,wx=initial.cx+(base.x-w/2)/old,wy=initial.cy+(base.y-gh/2)/old;
  const z=clamp(base.dist&&g.dist?initial.z*g.dist/base.dist:initial.z,1,20),sc=unit*z;
  setCamera(z,wx-(g.x-w/2)/sc,wy-(g.y-gh/2)/sc);requestDraw();e.preventDefault();
 });
 function finish(e){
  if(!pointers.has(e.pointerId))return;pointers.delete(e.pointerId);
  if(pointers.size){begin();return;}
  initial=null;if(dragged){suppressClick=true;setTimeout(()=>{suppressClick=false;},100);}
 }
 window.addEventListener('pointerup',finish);window.addEventListener('pointercancel',finish);
 map.addEventListener('wheel',e=>{const p=pt(e);if(p.y>=gh)return;e.preventDefault();clearTip();zoomAt(Math.exp(-clamp(e.deltaY,-120,120)*.0045),p.x,p.y);},{passive:false});
 if(typeof ResizeObserver==='function')new ResizeObserver(requestDraw).observe(map);else window.addEventListener('resize',requestDraw);
 draw();
})();
