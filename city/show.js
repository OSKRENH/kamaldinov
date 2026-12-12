const spots = [
  ['Шагал',67,1984,992,12,8,-.16],
  ['135',11,896,2304,5,10,.21],
  ['Омега',53,1024,768,9,7,-.19],
  ['Дом Биом',21,1248,416,19,10,.12],
  ['Воксхолл',18,770,562,7,5.7,-.15],
];
const file = (id, ext) => new URL('./ad'+id+'.'+ext, import.meta.url).href;

export function mount(root, focus) {
  const events = new AbortController();
  const on = (el,key,fn) => el.addEventListener(key,fn,{signal:events.signal});
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  root.innerHTML = `<canvas aria-hidden="true"></canvas>
    <div class="city-flat"></div>
    <h1 class="project-title" tabindex="-1">Эталон</h1>
    <div class="top-action"><button data-back>Назад</button></div>
    <div class="city-bottom">
      <span aria-live="polite"></span>
      <div role="group" aria-label="Размер экрана в пикселях">${spots.map(([label,,w,h],i)=>
        `<button data-index="${i}" aria-label="${label}, ${w} на ${h}">${w}×${h}</button>`).join('')}</div>
      <button class="city-play"></button>
    </div>`;
  if (focus) root.querySelector('h1').focus({preventScroll:true});
  const flat = root.querySelector('.city-flat');
  const buttons = [...root.querySelectorAll('[data-index]')];
  const play = root.querySelector('.city-play');
  const videos = spots.map(([,id,w,h])=>{
    const v=document.createElement('video');
    v.muted=true; v.defaultMuted=true; v.playsInline=true; v.loop=true;
    v.preload='none'; v.poster=file(id,'jpg');
    v.src=file(id,v.canPlayType('video/mp4; codecs="avc1.640028"')?'mp4':'webm');
    v.style.setProperty('--ratio',w/h);
    flat.append(v);
    return v;
  });
  let index=0, stopped=reduced.matches, world, touch;
  function sync() {
    videos.forEach((v,i)=>{
      v.hidden=i!==index;
      if (i!==index || stopped || document.hidden) v.pause();
      else v.play().catch(err=>{
        if (err.name!=='AbortError' && i===index && !events.signal.aborted) {
          stopped=true; sync();
        }
      });
    });
    play.textContent=stopped?'Смотреть':'Пауза';
    world?.pause(stopped || document.hidden);
  }
  function select(n) {
    index=(n+spots.length)%spots.length;
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
    root.querySelector('.city-bottom span').textContent=spots[index][0];
    sync();
    world?.travel(index,reduced.matches);
  }
  buttons.forEach((b,i)=>on(b,'click',()=>select(i)));
  on(play,'click',()=>{stopped=!stopped;sync()});
  on(document,'visibilitychange',sync);
  on(document,'keydown',e=>{
    if (e.altKey||e.ctrlKey||e.metaKey) return;
    if (e.key==='ArrowRight'||e.key==='ArrowLeft') {
      e.preventDefault(); select(index+(e.key==='ArrowRight'?1:-1));
      if(buttons.includes(document.activeElement)) buttons[index].focus();
    }
  });
  on(root,'touchstart',e=>{touch=e.touches.length===1 && e.touches[0]});
  on(root,'touchend',e=>{
    if (!touch) return;
    const dx=e.changedTouches[0].clientX-touch.clientX;
    if (Math.abs(dx)>Math.max(45,Math.abs(e.changedTouches[0].clientY-touch.clientY)*1.5)) select(index-Math.sign(dx));
    touch=null;
  });
  select(0);
  import('./avenue.js?v=1').then(({build})=>{
    if(events.signal.aborted) return;
    world=build(root.querySelector('canvas'),spots,videos,index);
    root.classList.add('in-city');
    sync();
    on(window,'resize',world.resize);
    on(root.querySelector('canvas'),'webglcontextlost',()=>root.classList.remove('in-city'));
  }).catch(e=>console.warn('Город недоступен',e));
  return ()=>{
    events.abort(); world?.dispose();
    videos.forEach(v=>{v.pause(); v.removeAttribute('src'); v.load()});
    root.classList.remove('in-city');
    root.replaceChildren();
  };
}
