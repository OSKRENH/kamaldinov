(() => {
'use strict';
const $=id=>document.getElementById(id);
const pad=n=>String(n).padStart(2,'0');
const node=(tag,cls)=>Object.assign(document.createElement(tag),{className:cls||''});
const svg=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const scene=Object.fromEntries(window.AURIX.map(s=>[s.id,s]));
const get=(id,i,style='')=>({...scene[id].pictures[i],style});
const art=(id,n,style='inset print')=>({
  file:'books/'+id+'-'+pad(n),note:scene[id].notes[scene[id].pages.indexOf(n)],style,spread:n
});
const poster={kind:'mark',note:'Знак AURIX',style:'plum'};
const row=(id,title,category,layout,images,extra=[])=>({id,title,category,layout,images,extra});
const rows=[
 row('film','Фирменный знак','Знак','two',[poster,get('journal',0)]),
 row('journal','Ежедневники','Предметы','tri',[get('journal',3),get('journal',1),get('journal',2)]),
 row('ldm','Сити-виллы ЛДМ','Издания','tri flip',[get('ldm',2),get('ldm',0),art('ldm',8,'facade')], [get('ldm',1),{file:'motion/ldm-air',movie:true,note:'Обложка и развороты'}]),
 row('mar','Мариинка Deluxe','Издания','tri',[get('mar',3),get('mar',0),get('mar',2)],[get('mar',1)]),
 row('omega','Резиденция Омега','Издания','tri flip',[get('omega',2),get('omega',0),art('omega',5)],[get('omega',1)]),
 ...['ldm','mar','omega'].map((id,i)=>{
   const key=id+'-city';
   return row(key,['Билборд ЛДМ','Ситиформат «Мариинка»','Медиафасад «Омега»'][i],'Реклама','one',[get(key,0)],[get(key,1),get(key,2)]);
 }),
 row('digital','Баннеры ЛДМ','Реклама','six',scene.digital.pictures),
 row('pens','Ручки','Предметы','tri',[get('pens',3),get('pens',1),get('pens',0)],[get('pens',2),get('pens',4),get('pens',5)]),
 row('cards','Кардхолдер','Предметы','two',[get('cards',1),get('cards',0)]),
 row('gifts','Стекло','Предметы','tri flip',[get('gifts',2),get('gifts',0),get('gifts',1)]),
 row('package','Подарочная серия','Предметы','two',[get('gifts',3),get('gifts',4)]),
 row('umbrella','Зонт-трость','Предметы','tri',[get('umbrella',0),get('umbrella',1),get('umbrella',2)]),
 row('flags','Флаги','Предметы','flags',[get('flags',1),get('flags',2),get('flags',3)],[get('flags',0)]),
 row('end','Discover Stars','Знак','one',[get('end',0)])
];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const portrait=matchMedia('(max-aspect-ratio:1/1)');
const deck=$('deck'),viewer=$('viewer'),stage=$('stage'),overview=$('overview'),about=$('about');
const embedded=parent!==window && new URLSearchParams(location.search).has('embed');
let current=-1,stopped=reduced.matches,frame=0,elapsed=0,last=0;
let listing=[],index=0,book=false;
const sheets=[],canvases=new Set();
const opened=()=>[about,overview,viewer].find(d=>d.open);
const media=(p,ext)=>'media/'+p.file+'.'+(ext||p.format||'webp');
const sheetIndex=()=>Math.max(0,rows.findIndex(s=>s.id===location.hash.slice(1).split('/')[0]));
const activeVideo=()=>sheets[current]?.querySelectorAll('video')||[];
// The two strokes of the original A are the plates for a lenticular print.
// The pointer changes the angle of the highlights. Both strokes converge
// to the exact master shape once per cycle.
const master=new Path2D('M657.9 741.2c-8.2-8-18.8-21.5-27.6-43.5L480.7 323.4h-67.8c8.2 8 18.6 21.5 27.2 43.5l129.6 330.8c8.6 22 8.8 35.5 6.9 43.5h81.3Z M273.7 741.2h73.4c39.9-176.2 155.4-236.2 265.4-247v-3.9c-91.8 6.8-260.2 46.3-338.8 250.9Z');
let angle=0,target=0;
function draw(canvas,time){
 const w=canvas.width,h=canvas.height,ctx=canvas.getContext('2d');
 if(!w||!h)return;
 const phase=time*.001*2*Math.PI/8.4;
 const amount=Math.pow(.5+.5*Math.cos(phase-.9),1.6);
 const tilt=.12*Math.sin(phase+.42)+angle*.24;
 ctx.setTransform(1,0,0,1,0,0);
 ctx.fillStyle='#271449';ctx.fillRect(0,0,w,h);
 ctx.translate(w*.5,h*.5);
 const scale=Math.min(w*.79/410,h*.76/418)/(1+.21*amount);
 ctx.scale(scale,scale);
 const layers=26;
 for(let k=layers;k>=0;k--){
   let q=k/layers,theta=(q-.5)*amount*(.54+tilt);
   ctx.save();ctx.translate((q-.5)*amount*162,(q-.5)*amount*18);
   ctx.rotate(theta);ctx.translate(-465.8,-532.3);
   const v=(.5+.5*Math.cos(q*4.8-phase*2.0))**2;
   ctx.fillStyle=k===0?'#d1c7ed':'rgb('+Math.round(99+137*v)+','+Math.round(78+150*v)+','+Math.round(152+98*v)+')';
   ctx.fill(master);
   if(k){ctx.strokeStyle='#281549';ctx.lineWidth=1.28*amount;ctx.stroke(master)}
   ctx.restore();
 }
}
const sizeArt=new ResizeObserver(entries=>{
 for(const {target:c,contentRect:r} of entries){
   if(!r.width||!r.height)continue;
   const d=Math.min(devicePixelRatio||1,2,1720/Math.max(r.width,r.height));
   c.width=Math.round(r.width*d);c.height=Math.round(r.height*d);draw(c,elapsed);
 }
});
function createArt(animate=true){
 const c=node('canvas');c.setAttribute('aria-label','Знак AURIX');sizeArt.observe(c);
 if(animate)canvases.add(c);
 return c;
}
function tick(time){
 if(last)elapsed+=Math.min(70,time-last);
 last=time;angle+=(target-angle)*.095;
 for(const can of canvases)if((viewer.open?stage:sheets[current])?.contains(can))draw(can,elapsed);
 frame=requestAnimationFrame(tick);
}
function syncMotion(){
 cancelAnimationFrame(frame);last=0;
 const play=!stopped&&!opened()&&!document.hidden;
 for(const [i,s] of sheets.entries())for(const v of s.querySelectorAll('video')){
   if(play&&current===i){
     if(!v.hasAttribute('src'))v.src=v.dataset.src;
     v.play().catch(()=>{});
   }else if(!v.paused)v.pause();
 }
 const artOpen=viewer.open&&!!stage.querySelector('canvas');
 if((play&&current===0)||(artOpen&&!stopped&&!document.hidden))frame=requestAnimationFrame(tick);
 $('toggle').hidden=current!==0&&!activeVideo().length;
 $('toggle').innerHTML=svg(stopped?'play':'pause');
 $('toggle').setAttribute('aria-label',stopped?'Воспроизвести':'Пауза');
}
function source(p){
 if(p.kind==='street'&&portrait.matches)return {...p,file:p.vertical};
 return p;
}
function picture(p,expanded=false,still=false){
 if(p.kind==='mark')return createArt(!still);
 const item=expanded?p:source(p);
 const el=node(p.movie&&!still?'video':'img',p.style||'');
 if(el.tagName==='VIDEO'){
   el.muted=true;el.playsInline=true;el.loop=true;el.controls=expanded;
   el.preload='none';el.poster=media(item,'webp');el.dataset.src=media(item,'mp4');
   if(expanded){
     el.src=el.dataset.src;
     if(!reduced.matches)el.play().catch(()=>{});
   }
   el.onerror=()=>{
     if(!el.isConnected)return;
     if(!expanded&&item.file!==p.file&&el.dataset.src!==media(p,'mp4')){
       el.dataset.src=media(p,'mp4');el.src=el.dataset.src;
       if(el.parentElement?.parentElement===sheets[current]&&!stopped)el.play().catch(()=>{});
     }else el.replaceWith(picture(p,expanded,true));
   };
 }else{
   el.alt=p.note||p.label;el.draggable=false;
   el.decoding='async';el.loading=expanded||p.file==='studio/desk'?'eager':'lazy';
   el.onerror=()=>{
     if(item.file!==p.file&&!el.dataset.retry){el.dataset.retry=1;el.src=media(p);return}
     if(expanded){const issue=node('span','failed');issue.textContent='Не удалось загрузить изображение';el.replaceWith(issue)}
   };
   el.src=media(item);
 }
 return el;
}
function tile(p,i,j){
 const b=node('button','tile '+(p.style?.includes('inset')?'paper':'')+(p.kind==='mark'?' plum':''));
 b.setAttribute('aria-label','Открыть. '+(p.kind==='ad'?p.label:p.note));
 const cur=node('span','captionHover');cur.innerHTML=svg('plus');
 const element=picture(p);
 if(p.vertical && !p.movie && (p.file==='studio/desk'||rows[i].id==='flags'||(j>0&&['journal','gifts','umbrella'].includes(rows[i].id)))){
   const vertical=p.file==='studio/desk'?'(min-aspect-ratio:1001/1000) and (max-aspect-ratio: 143/100)':rows[i].id==='flags'?'(min-aspect-ratio:0/1)':'(max-aspect-ratio:1/1)';
   const set=node('picture'),alt=node('source');alt.media=vertical;alt.srcset='media/'+p.vertical+'.webp';
   set.append(alt,element);b.append(set,cur);
 }else b.append(element,cur);
 b.onpointermove=e=>{
   const r=b.getBoundingClientRect();
   cur.style.left=(e.clientX-r.left)+'px';cur.style.top=(e.clientY-r.top)+'px';
   if(!stopped&&i===0)target=(e.clientX-r.left)/r.width-.5;
 };
 b.onpointerleave=()=>{target=0};
 b.onclick=()=>openWork(i,j);
 return b;
}
function goto(i,instant=false){
 instant=instant||Math.abs(i-current)>1||i<0||i>=rows.length;
 const dest=sheets[(i+sheets.length)%sheets.length];
 deck.scrollTo({top:dest.offsetTop-sheets[0].offsetTop,behavior:instant||reduced.matches?'instant':'smooth'});
 if(instant)update();
}
function update(){
 const step=sheets[1].offsetTop-sheets[0].offsetTop;
 const i=Math.max(0,Math.min(rows.length-1,Math.round(deck.scrollTop/step)));
 if(i===current)return;
 current=i;
 const r=rows[i];
 if(!embedded) document.getElementById("back").href="../index.html#"+r.id;
 $('title').textContent=r.title;
 $('number').textContent=pad(i+1)+' / '+pad(rows.length);
 const pages=scene[r.id]?.pages;
 const outdoor=r.id.endsWith('-city');
 $('read').hidden=!(pages||outdoor);
 if(pages||outdoor)$('read').innerHTML=(outdoor?'Макеты':'Листать')+' '+svg('arr');
 if(!embedded&&location.hash!=='#'+r.id)history.replaceState(null,'','#'+r.id);
 for(const a of sheets.slice(Math.max(0,i-1),i+2))for(const im of a.querySelectorAll('img'))im.loading='eager';
 syncMotion();
}
function build(){
 rows.forEach((row,i)=>{
   const section=node('section','sheet '+row.layout);section.dataset.series=row.id;section.setAttribute('aria-label',row.title);
   row.images.forEach((p,j)=>section.append(tile(p,i,j)));
   if(row.id==='flags')section.append(tile(row.extra[0],i,3));
   sheets.push(section);deck.append(section);
   const line=node('button');line.innerHTML='<small>'+pad(i+1)+'</small>'+row.title+svg('arr');
   line.onclick=()=>{about.close();goto(i,true)};
   $('contents').append(line);
   const entry=node('button','entry'),preview=node('span','preview');
   const p=row.id==='journal'?row.images[1]:row.id==='digital'?row.images[2]:row.id==='flags'?row.extra[0]:row.images[0];
   preview.append(picture(p,false,true));
   entry.dataset.section=row.category;
   entry.innerHTML='<span class="no">'+pad(i+1)+'</span>'+row.title;
   entry.prepend(preview);
   entry.onclick=()=>{overview.close();goto(i,true)};
   $('grid').append(entry);
 });
 for(const key of ['Все','Знак','Издания','Предметы','Реклама']){
   const b=node('button');b.textContent=key;
   b.setAttribute('aria-pressed',key==='Все');
   b.onclick=()=>{
     for(const a of $('filters').children)a.setAttribute('aria-pressed',a===b);
     for(const a of $('grid').children)a.hidden=key!=='Все'&&a.dataset.section!==key;
     overview.scrollTop=0;
   };
   $('filters').append(b);
 }
}
function modal(d){
 d.showModal();d.scrollTop=0;syncMotion();
}
function clearWork(){
 const v=stage.querySelector('video');if(v){v.onerror=null;v.pause();v.removeAttribute('src');v.load()}
 const c=stage.querySelector('canvas');if(c){canvases.delete(c);sizeArt.unobserve(c)}
 stage.replaceChildren();
}
const atPage={};
let currentRow;
function openWork(i,j,read=false){
 currentRow=rows[i];const data=scene[currentRow.id];
 book=read;
 listing=book?data.pages.map(n=>art(data.id,n,'page')):[...currentRow.images,...currentRow.extra];
 index=book?(atPage[data.id]??data.pages.indexOf(data.opener)):j;
 $('subject').textContent=currentRow.title;
 modal(viewer);showWork();
}
let tx=0,ty=0,z=1,gesture,pointers=new Map();
function zoom(scale,dx=tx,dy=ty){
 const img=stage.querySelector('img');if(!img)return;
 z=Math.max(1,Math.min(5,scale));
 const w=stage.clientWidth,h=stage.clientHeight;
 const m=Math.min(img.clientWidth/img.naturalWidth,img.clientHeight/img.naturalHeight);
 const x=Math.max(0,(img.naturalWidth*m*z-w)/2)||0;
 const y=Math.max(0,(img.naturalHeight*m*z-h)/2)||0;
 tx=Math.max(-x,Math.min(x,dx));ty=Math.max(-y,Math.min(y,dy));
 img.style.transform='translate('+tx+'px,'+ty+'px) scale('+z+')';
 stage.classList.toggle('big',z>1);
 $('zoom').setAttribute('aria-pressed',z>1);$('zoom').setAttribute('aria-label',z>1?'Уменьшить':'Увеличить');
}
function showWork(){
 clearWork();pointers.clear();gesture=null;
 const p=listing[index];
 stage.className=p.kind==='mark'?'plum':'';
 stage.append(picture(p,true));
 z=1;tx=ty=0;
 $('zoom').hidden=!stage.querySelector('img');
 if(!$('zoom').hidden)zoom(1);
 $('position').textContent=pad(index+1)+' / '+pad(listing.length);
 $('detail').textContent=book?p.note+' · с. '+(p.spread*2-2)+'–'+(p.spread*2-1):p.kind==='ad'?p.label:p.note;
 if(book)atPage[currentRow.id]=index;
 $('earlier').disabled=index===0;$('later').disabled=index===listing.length-1;
 $('earlier').hidden=$('later').hidden=listing.length<2;
 syncMotion();
}
function step(n){if(index+n>=0&&index+n<listing.length){index+=n;showWork()}}
function magnify(){zoom(z>1?1:(portrait.matches?3:2.25))}
$('zoom').onclick=magnify;
$('earlier').onclick=()=>step(-1);$('later').onclick=()=>step(1);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
stage.onpointerdown=e=>{
 if(e.target.tagName==='VIDEO')return;
 stage.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e);
 gesture={x:e.x,y:e.y,tx,ty,z,span:pointers.size===2?dist(...pointers.values()):0};
};
stage.onpointermove=e=>{
 if(!pointers.has(e.pointerId)||!gesture)return;
 pointers.set(e.pointerId,e);
 if(pointers.size===2&&gesture.span)zoom(gesture.z*dist(...pointers.values())/gesture.span);
 else if(z>1)zoom(z,gesture.tx+e.x-gesture.x,gesture.ty+e.y-gesture.y);
};
stage.onpointerup=e=>{
 if(!pointers.delete(e.pointerId)||!gesture)return;
 const dx=e.x-gesture.x,dy=e.y-gesture.y;
 if(!gesture.span&&gesture.z===1&&Math.abs(dx)>48&&Math.abs(dx)>1.3*Math.abs(dy))step(dx<0?1:-1);
 else if(!gesture.span&&Math.hypot(dx,dy)<6)magnify();
 gesture=null;
};
stage.onpointercancel=()=>{gesture=null;pointers.clear()};
stage.onwheel=e=>{if(stage.querySelector('img')){e.preventDefault();zoom(z*Math.exp(-e.deltaY*.002))}};
for(const dlg of [viewer,overview,about]){
 dlg.querySelector('.close').onclick=()=>dlg.close();
 dlg.onclose=()=>{if(dlg===viewer)clearWork();syncMotion()};
}
$('info').onclick=()=>modal(about);$('all').onclick=()=>modal(overview);
$('read').onclick=()=>openWork(current,1,!!scene[rows[current].id]?.pages);
$('next').onclick=()=>goto(current+1);$('prev').onclick=()=>goto(current-1);
$('toggle').onclick=()=>{stopped=!stopped;syncMotion()};
$('home').onclick=e=>{e.preventDefault();goto(0)};
if(embedded)$('back').onclick=e=>{e.preventDefault();parent.postMessage('aurix:back',location.origin)};
document.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey||e.target.tagName==='VIDEO')return;
 if(opened()){
   if(!viewer.open)return;
   if(e.key==='ArrowRight')step(1);
   if(e.key==='ArrowLeft')step(-1);
   if(e.key==='+'||e.key==='=')zoom(z+.5);
   if(e.key==='-')zoom(z-.5);
   return;
 }
 if(e.key==='ArrowRight'||e.key==='ArrowDown'||e.key==='PageDown')goto(current+1);
 else if(e.key==='ArrowLeft'||e.key==='ArrowUp'||e.key==='PageUp')goto(current-1);
 else if(e.key==='Home')goto(0);
 else if(e.key==='End')goto(rows.length-1);
 else if(e.key==='Escape')$('back').click();
 else if(e.key===' '&&!e.target.closest('button,a'))$('toggle').click();
 else return;
 e.preventDefault();
});
let touch;
let wheelTotal=0,wheelLast=0,wheelLock=0;
deck.addEventListener('wheel',e=>{
 if(e.ctrlKey||e.metaKey||opened())return;
 const delta=Math.abs(e.deltaY)>Math.abs(e.deltaX)?e.deltaY:e.deltaX;
 if(!delta)return;
 e.preventDefault();
 const now=performance.now(),gap=now-wheelLast;wheelLast=now;
 if(gap>145||delta*wheelTotal<0)wheelTotal=0;
 if(now<wheelLock)return;
 wheelTotal+=delta*(e.deltaMode===1?18:e.deltaMode===2?deck.clientHeight:1);
 if(Math.abs(wheelTotal)<34)return;
 wheelLock=now+570;
 const i=current+Math.sign(wheelTotal);wheelTotal=0;
 if(i>=0&&i<rows.length)goto(i);
},{passive:false});
deck.addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true});
deck.addEventListener('touchend',e=>{
 if(!touch)return;
 const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;
 if(Math.abs(dx)>52&&Math.abs(dx)>1.6*Math.abs(dy))goto(current+(dx<0?1:-1));
 touch=null;
},{passive:true});
deck.addEventListener('scroll',update,{passive:true});
document.addEventListener('visibilitychange',syncMotion);
reduced.addEventListener('change',()=>{stopped=reduced.matches;syncMotion()});
window.addEventListener('hashchange',()=>goto(sheetIndex(),true));
window.addEventListener('resize',()=>{if(current>=0)goto(current,true);if(viewer.open)zoom(1)});
portrait.addEventListener('change',()=>{
 rows.forEach((r,i)=>{
   if(r.images[0].kind!=='street')return;
   sheets[i].querySelector('video')?.pause();
   sheets[i].replaceChildren(tile(r.images[0],i,0));
 });
 syncMotion();
});
const start=sheetIndex();
build();goto(start,true);
if(new URLSearchParams(location.search).has('about'))modal(about);

})();
