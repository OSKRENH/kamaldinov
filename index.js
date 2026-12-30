'use strict';
const scenes = [
  ['film','AURIX','Айдентика','Графический дизайн','Тиснение','motion/foil'],
  ['journal','Ежедневники','AURIX','Фирменные предметы','Серия','studio/desk'],
  ['ldm','Сити-виллы ЛДМ','AURIX','Печатные издания','Буклет','motion/turn'],
  ['mar','Мариинка Deluxe','AURIX','Печатные издания','Переплёт','studio/cloth-mar'],
  ['omega','Резиденция Омега','AURIX','Печатные издания','Альбом','studio/omega'],
  ['ldm-city','Билборд ЛДМ','AURIX','Наружная реклама','Визуализация','city/ldm'],
  ['mar-city','Ситиформат «Мариинка»','AURIX','Наружная реклама','Визуализация','city/mar'],
  ['omega-city','Медиафасад «Омега»','AURIX','Наружная реклама','Визуализация','city/omega'],
  ['digital','Баннеры ЛДМ','AURIX','Цифровая реклама','Адаптации','city/ldm-art'],
  ['pens','Ручки','AURIX','Фирменные предметы','Гравировка','motion/chrome'],
  ['cards','Кардхолдер','AURIX','Фирменные предметы','Кожа','motion/case'],
  ['gifts','Стекло','AURIX','Фирменные предметы','Гравировка','studio/heel'],
  ['package','Подарочная серия','AURIX','Упаковка','Пакет','studio/package'],
  ['umbrella','Зонт-трость','AURIX','Фирменные предметы','Купол','studio/rain'],
  ['flags','Флаги','AURIX','Айдентика','Серия','studio/flags'],
  ['end','Discover Stars','AURIX','Айдентика','Ткань','motion/silk']
];
const $ = id => document.getElementById(id);
const last = scenes.length - 1;
const portrait = matchMedia('(orientation: portrait)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const pad = n => String(n).padStart(2,'0');
const frames = new Map();
const links = scenes.map(([id,title],i)=>{
  const a=document.createElement('a');
  a.href='#'+id;
  a.innerHTML='<small>'+pad(i+1)+'</small>'+title;
  $('links').append(a);
  return a;
});
let current=-1, position=0, raf=0, paused=reduced.matches, menu=false;
function layer(i){
  if(frames.has(i))return frames.get(i);
  const file=scenes[i][5], city=file.startsWith('city/');
  const suffix=portrait.matches && i!==8 ? (city?'v':'-v') : '';
  const src='aurix/media/'+file+suffix;
  const el=document.createElement('div');
  el.className='frame'+(file.startsWith('studio/')||[2,9].includes(i)?' light':'');
  if(i===0)el.classList.add('hero');
  el.style.zIndex=i;
  const img=new Image();
  img.alt='';img.src=src+'.webp';
  el.append(img);
  const entry={el,src,movie:!file.startsWith('studio/')};
  frames.set(i,entry);
  $('stage').append(el);
  return entry;
}
function playback(entry,active){
  if(!entry.movie)return;
  const run=active && !paused && !menu && !document.hidden;
  if(run && !entry.video){
    const v=document.createElement('video');
    v.muted=true;v.playsInline=true;v.loop=true;
    v.poster=entry.src+'.webp';
    v.src=entry.src+'.mp4';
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
  if(current>=0 && location.hash!=='#'+scenes[i][0]){
    history.replaceState(null,'','#'+scenes[i][0]);
  }
  current=i;
  links[i].setAttribute('aria-current','true');
  const [id,title,brand,category,detail]=scenes[i];
  $('open').href='aurix/index.html#'+id;
  $('open').setAttribute('aria-label','Открыть кейс AURIX. '+title);
  const old=$('labels').lastElementChild;
  if(old){
    old.classList.remove('active');
    old.setAttribute('aria-hidden','true');
    setTimeout(()=>old.remove(),370);
  }
  const label=document.createElement('div');
  label.className='label';
  label.innerHTML='<div class="meta">'+[pad(i+1),brand,category,detail].map(t=>'<span>'+t+'</span>').join('')+'</div><h1>'+title+'</h1>';
  $('labels').append(label);
  label.getBoundingClientRect();
  label.classList.add('active');
}
function paint(){
  const x=reduced.matches?Math.round(position):position;
  const i=Math.floor(x), fraction=x-i;
  for(const [n,entry] of frames){
    if(n<i-1||n>i+1){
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
const actual=()=>Math.max(0,Math.min(last,scrollY/innerHeight));
let stamp=0;
function tick(t){
  const target=actual(), dt=Math.max(1,Math.min(55,t-stamp));
  stamp=t;
  const smooth=innerWidth>=1200&&!reduced.matches;
  position=smooth?target+(position-target)*Math.exp(-dt/260):target;
  if(Math.abs(target-position)<.0003)position=target;
  paint();
  raf=position===target?0:requestAnimationFrame(tick);
}
function go(i){
  i=Math.max(0,Math.min(last,i));
  cancelAnimationFrame(raf);raf=0;
  scrollTo(0,i*innerHeight);
  position=i;
  paint();
}
let viewportWidth=innerWidth;
function resize(){
  if(viewportWidth===innerWidth && matchMedia('(pointer:coarse)').matches){
    document.body.style.height=scenes.length*innerHeight+'px';
    scrollTo(0,position*innerHeight);
    return;
  }
  viewportWidth=innerWidth;
  document.body.style.height=scenes.length*innerHeight+'px';
  for(const entry of frames.values()){entry.video?.pause();entry.el.remove()}
  frames.clear();
  go(current<0?0:current);
}
function showMenu(state){
  menu=state;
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
    go(scenes.findIndex(s=>'#'+s[0]===a.hash));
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
    scrollTo(0,Math.max(0,Math.min(last,Math.round(actual())+next))*innerHeight);
  }else if(e.key===' '&&e.target===document.body){e.preventDefault();setPaused(!paused)}
});
window.addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(tick)},{passive:true});
window.addEventListener('resize',resize);
document.addEventListener('visibilitychange',paint);
reduced.addEventListener('change',()=>setPaused(reduced.matches));
function route(){
  const hash=decodeURI(location.hash.slice(1));
  if(hash.endsWith('/aurix')){location.replace('aurix/index.html');return}
  go(scenes.findIndex(s=>s[0]===hash));
}
window.addEventListener('hashchange',route);
history.scrollRestoration='manual';
document.body.style.height=scenes.length*innerHeight+'px';
route();
setPaused(paused);
