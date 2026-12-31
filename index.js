import {catalog} from './catalog.js?v=6';
const scenes=await catalog().catch(()=>{
  document.querySelector('main').innerHTML='<a href="projects.html">Открыть каталог проектов</a>';
  throw Error('Не удалось загрузить каталог');
});
const $ = id => document.getElementById(id);
const last = scenes.length - 1;
const portrait = matchMedia('(orientation: portrait)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const pad = n => String(n).padStart(2,'0');
const frames = new Map();

const groups=new Map();
const expandGroups=()=>scenes.length<=2||innerWidth>=810;
const links=scenes.map(({id,title,section},i)=>{
  if(!groups.has(section)){
    const group=document.createElement('details');
    group.addEventListener('toggle',()=>{if(group.open&&!expandGroups())for(const other of groups.values())if(other!==group)other.open=false});
    const summary=document.createElement('summary');
    summary.textContent=section;
    group.append(summary);
    groups.set(section,group);
    $('links').append(group);
  }
  const a=document.createElement('a');
  a.href='#'+id;
  const number=document.createElement('small');
  number.textContent=pad(i+1);
  a.append(number,title);
  groups.get(section).append(a);
  return a;
});
let current=-1, position=0, raf=0, paused=reduced.matches, menu=false;
function layer(i){
  if(frames.has(i))return frames.get(i);
  const {id,cover,tint}=scenes[i];
  const movie=id==='aurix';
  const src=movie?'aurix/media/motion/aurix-focus'+(portrait.matches?'-v':''):'';
  const el=document.createElement('div');
  el.className='frame '+id+(movie?' hero':id==='finance'?'':' artwork')+(i%2?' reverse':'');
  el.style.zIndex=i;
  if(id!=='aurix')el.style.backgroundColor=tint;
  if(id==='finance'){
    const canvas=document.createElement('canvas');
    const entry={el,canvas,running:false};
    frames.set(i,entry);
    el.append(canvas);
    $('stage').append(el);
    import('./covers/secrets.js?v=1').then(({mount})=>{
      if(!el.isConnected)return;
      entry.motion=mount(canvas,reduced.matches);
      entry.motion.play(entry.running);
    }).catch(()=>{
      if(!el.isConnected)return;
      const fallback=new Image();
      fallback.alt='';
      fallback.src=cover;
      canvas.replaceWith(fallback);
    });
    return entry;
  }
  const img=new Image();
  img.alt='';
  img.src=movie?src+'.webp'+(portrait.matches?'?v=11':''):cover;
  if(!movie){
    const wash=img.cloneNode();
    wash.className='wash';
    img.className='piece';
    el.append(wash);
  }
  el.append(img);
  const entry={el,src,movie,poster:img.src};
  frames.set(i,entry);
  $('stage').append(el);
  return entry;
}
function playback(entry,active){
  const run=active && !paused && !menu && !document.hidden;
  entry.el.classList.toggle('moving',run);
  if(entry.canvas){
    if(entry.running!==run)entry.motion?.play(run);
    entry.running=run;
    return;
  }
  if(!entry.movie)return;
  if(run && !entry.video){
    const v=document.createElement('video');
    v.muted=true;v.playsInline=true;v.loop=true;
    v.poster=entry.poster;
    v.src=entry.src+'.mp4?v='+(entry.src.endsWith('-v')?'11':'10');
    v.onerror=()=>v.hidden=true;
    entry.el.append(v);
    entry.video=v;
  }
  if(run && !entry.running)entry.video.play().catch(()=>{entry.running=false});
  else if(!run && entry.running)entry.video.pause();
  entry.running=run;
}
function caption(i){
  if(current===i)return;
  if(current>=0)links[current].removeAttribute('aria-current');
  if(current>=0 && location.hash!=='#'+encodeURIComponent(scenes[i].id)){
    history.replaceState(null,'','#'+encodeURIComponent(scenes[i].id));
  }
  current=i;
  links[i].setAttribute('aria-current','true');
  const {title,client,section,detail,href,full}=scenes[i];
  $('open').href=href;
  $('open').setAttribute('aria-label','Открыть проект '+full);
  const old=$('labels').lastElementChild;
  if(old){
    old.classList.remove('active');
    old.setAttribute('aria-hidden','true');
    setTimeout(()=>old.remove(),370);
  }
  const label=document.createElement('div');
  label.className='label '+scenes[i].id;
  const meta=document.createElement('div');
  meta.className='meta';
  const labelName=client===title?detail:client;
  for(const text of [pad(i+1),labelName,section,client===title?client:detail]){
    const span=document.createElement('span');
    span.textContent=text;
    meta.append(span);
  }
  const heading=document.createElement('h1');
  heading.textContent=title;
  label.append(meta,heading);
  $('labels').append(label);
  label.getBoundingClientRect();
  label.classList.add('active');
}
function paint(){
  const x=reduced.matches?Math.round(position):position;
  const i=Math.floor(x), fraction=x-i;
  for(const [n,entry] of frames){
    if(n<i-1||n>i+1){
      entry.motion?.destroy();
      entry.video?.pause();
      entry.el.remove();
      frames.delete(n);
    }
  }
  for(let n=Math.max(0,i-1);n<=Math.min(last,i+1);n++){
    const entry=layer(n);
    entry.el.style.clipPath=n>i?'inset(0 '+(100-fraction*100)+'% 0 0)':'none';
    playback(entry,n===i || (n===i+1 && fraction>=.30));
  }
  caption(fraction>=.15?i+1:i);
}
// Keep one scroll interval stable while the phone browser collapses its toolbar.
let stepHeight=innerHeight;
const actual=()=>Math.max(0,Math.min(last,scrollY/stepHeight));
let stamp=0;
function tick(t){
  const target=actual(), dt=Math.max(1,Math.min(100,t-stamp));
  stamp=t;
  const smooth=innerWidth>=1200&&!reduced.matches;
  position=smooth?target+(position-target)*Math.exp(-dt/390):target;
  if(Math.abs(target-position)<.0003)position=target;
  paint();
  raf=position===target?0:requestAnimationFrame(tick);
}
function go(i){
  i=Math.max(0,Math.min(last,i));
  cancelAnimationFrame(raf);raf=0;
  scrollTo(0,i*stepHeight);
  position=i;
  paint();
}
let viewportWidth=innerWidth;
function resize(){
  if(menu)for(const group of groups.values())group.open=expandGroups();
  if(viewportWidth===innerWidth && matchMedia('(pointer:coarse)').matches){
    document.body.style.height=(last*stepHeight+innerHeight)+'px';
    return;
  }
  viewportWidth=innerWidth;
  stepHeight=innerHeight;
  document.body.style.height=scenes.length*stepHeight+'px';
  for(const [n,entry] of frames){
    if(entry.canvas)continue; // Its own observer keeps the same animation time across rotations.
    entry.video?.pause();entry.el.remove();frames.delete(n);
  }
  go(current<0?0:current);
}
function showMenu(state){
  menu=state;
  if(menu){
    $('menu').scrollTop=0;
    for(const group of groups.values())group.open=expandGroups();
  }
  $('menu').inert=!menu;
  $('open').inert=menu;
  document.documentElement.classList.toggle('show',menu);
  document.documentElement.style.overflow=menu?'hidden':'';
  $('toggle').setAttribute('aria-expanded',String(menu));
  $('toggle').textContent=menu?'Закрыть':'Меню';
  paint();
}
function setPaused(value){
  paused=value;
  $('play').textContent=paused?'Воспроизвести':'Пауза';
  document.documentElement.classList.toggle('paused',paused);
  paint();
}
$('play').onclick=()=>{setPaused(!paused);showMenu(false)};
$('toggle').onclick=()=>showMenu(!menu);
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]');
  if(a){
    e.preventDefault();
    showMenu(false);
    history.replaceState(null,'',a.hash);
    go(scenes.findIndex(s=>s.id===decodeURIComponent(a.hash.slice(1))));
  } else if(menu&&!e.target.closest('header')){
    e.preventDefault();showMenu(false);
  }
});
window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&menu){showMenu(false);$('toggle').focus();return}
  if(menu||e.ctrlKey||e.altKey||e.metaKey)return;
  const next={ArrowRight:1,ArrowDown:1,PageDown:1,ArrowLeft:-1,ArrowUp:-1,PageUp:-1}[e.key];
  if(next){
    e.preventDefault();
    scrollTo(0,Math.max(0,Math.min(last,Math.round(actual())+next))*stepHeight);
  }else if(e.key===' '&&e.target===document.body){e.preventDefault();setPaused(!paused)}
});
window.addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(tick)},{passive:true});
window.addEventListener('resize',resize);
document.addEventListener('visibilitychange',paint);
reduced.addEventListener('change',()=>setPaused(reduced.matches));
function route(){
  const hash=decodeURI(location.hash.slice(1));
  if(hash.startsWith('/')&&!hash.endsWith('/aurix')){location.replace('projects.html'+location.hash);return}
  if(['journal','ldm','mar','omega','ldm-city','mar-city','omega-city','digital','pens','cards','gifts','package','umbrella','flags','end'].includes(hash)){location.replace('aurix/index.html#'+hash);return}
  if(hash.endsWith('/aurix')){location.replace('aurix/index.html');return}
  const index=scenes.findIndex(s=>s.id===hash);
  if(hash&&index<0)history.replaceState(null,'',location.pathname+location.search);
  go(index);
}
window.addEventListener('hashchange',route);
history.scrollRestoration='manual';
document.body.style.height=scenes.length*stepHeight+'px';
route();
setPaused(paused);
