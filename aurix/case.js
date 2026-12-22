(() => {
  'use strict';
  const scenes = window.AURIX;
  const $ = id => document.getElementById(id);
  const root = document.documentElement;
  const stage = $('stage'), surface = $('surface'), viewer = $('viewer'), contents = $('index');
  const paper = $('paper'), photo = new Image(), zone = $('focus-zone');
  photo.id='image';photo.draggable=false;photo.alt='';
  paper.append(photo);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const portrait = matchMedia('(max-aspect-ratio: 1/1)');
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const cyclic = (i,n) => (i+n)%n;
  const pad = n => String(n).padStart(2,'0');
  const choices = scenes.map(scene=>scene.id==='digital' && portrait.matches ? 1 : 0);
  const pages = new Map();
  const path = (key,ext='webp') => 'media/'+key+'.'+ext;
  const isOpen = () => viewer.open || contents.open;
  const focus = el => el.focus({preventScroll:true});
  const embedded = window.parent !== window && new URLSearchParams(location.search).has('embed');
  let active = -1, movie = null, frame = null, info, folder, index, stop, token=0;
  let useFilm = new URLSearchParams(location.search).get('cut')==='air' || typeof window.aurixFolio!=='function';
  let autoResume = false, backFocus=null, lastPortrait = portrait.matches;
  let currentPic, pictureIndex=0, book=null;
  let touchStart=null, swipeLock=0, consumed=0;
  let wheelSince=0, wheelX=0, wheelY=0, wheelLock=0;
  const point = e => ({x:e.clientX,y:e.clientY});
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  const blocked = () => isOpen() || document.hidden;
  function icon(id,key,txt){
    const button=$(id);
    button.querySelector('use').setAttribute('href','#'+key);
    button.title=txt;
    button.setAttribute('aria-label',txt);
  }
  function time(t){
    const s=Math.floor(t||0);
    return Math.floor(s/60)+':'+pad(s%60);
  }
  function edge(t){
    // A second reflection reaches the top-right corner of the cover.
    const clear=info.file==='motion/foil' && t>=1.92 && t<4.6;
    if(root.hasAttribute('data-silver')!==clear)root.toggleAttribute('data-silver',clear);
  }
  function position(t){
    edge(t);
    const max = movie?.duration || (useFilm?10:12);
    $('clock').textContent=time(t);
    $('seek').value=String(t);
    $('seek').style.setProperty('--past',Math.min(100,t/max*100)+'%');
    $('seek').setAttribute('aria-valuetext',time(t)+' из '+time(max));
  }
  function playback(){
    if(!movie)return;
    const running=!movie.paused && !movie.ended;
    const title=running?'Пауза':movie.ended?'Смотреть снова':'Воспроизвести';
    icon(active===0?'run':'item-play',running?'pause':'play',title);
    surface.setAttribute('aria-label',title);
  }
  function playNow(v){
    if(!v || v!==movie || blocked())return;
    if(v.ended)v.currentTime=0;
    v.play()?.catch(() => {
      if(movie!==v)return;
      // Browsers may block audible autoplay after orientation or history changes.
      if(!v.muted && !v.error){
        v.muted=true;
        v.play()?.catch(playback);
      }
      playback();
    });
  }
  function toggle(){
    if(!movie)return;
    if(movie.paused)playNow(movie);
    else movie.pause();
  }
  function hold(){
    if(!movie)return;
    if(!movie.paused){ autoResume=true;movie.pause() }
  }
  function restore(){
    if(blocked())return;
    if(autoResume && movie)playNow(movie);
    autoResume=false;
  }
  function bad(id){
    if(id!==token)return;
    $('issue').hidden=false;
    stage.replaceChildren();
    root.dataset.tone='paper';root.dataset.stage='art';
    movie?.pause();
    movie=null;
  }
  function reveal(plane,id){
    if(id!==token || plane.classList.contains('show'))return;
    $('issue').hidden=true;
    const others=[...stage.children].filter(el=>el!==plane);
    plane.classList.add('show');
    others.forEach(el=>{
      const v=el.querySelector('video');
      if(v)v.pause();
      const remove=()=>{
        el.remove();
        if(v){v.removeAttribute('src');v.load()}
      };
      if(reduced.matches)remove();
      else setTimeout(remove,580);
    });
  }
  function setMovie(plane,src,id,snapshot){
    const v=document.createElement('video');
    movie=v;
    v.preload='auto';
    v.defaultMuted=true;v.muted=true;
    v.playsInline=true;v.loop=!!info.loop;
    v.disablePictureInPicture=true;
    v.setAttribute('aria-label',stop.title+'. '+info.note);
    v.setAttribute('playsinline','');
    v.setAttribute('poster',path(src));
    const poster=new Image();
    poster.alt=stop.title+'. '+info.note;
    poster.onload=()=>reveal(plane,id);
    poster.src=path(src);
    const refresh=()=>{
      if(movie!==v)return;
      if(info.file==='motion/foil')edge(v.currentTime);
      playback();
    };
    for(const ev of ['pause','play','ended','volumechange','seeked']){
      v.addEventListener(ev,refresh);
    }
    v.addEventListener('error',()=>{
      if(v!==movie || id!==token)return;
      const fallback=()=>{
        if(v!==movie || id!==token)return;
        movie=null;
        plane.replaceChildren(poster);
        reveal(plane,id);
        $('issue').hidden=false;
        surface.setAttribute('aria-label','Загрузить снова');
      };
      if(poster.naturalWidth)fallback();
      else if(poster.complete)bad(id);
      else {
        poster.onload=fallback;
        poster.onerror=()=>bad(id);
      }
    });
    v.addEventListener('loadedmetadata',()=>{
      if(movie!==v)return;
      if(snapshot?.at)v.currentTime=clamp(snapshot.at,0,Math.max(0,v.duration-.04));
      refresh();
    });
    v.addEventListener('loadeddata',()=>reveal(plane,id));
    if(info.file==='motion/foil'){
      if('requestVideoFrameCallback' in v){
        const update=(now,meta)=>{
          if(movie!==v)return;
          edge(meta.mediaTime);
          v.requestVideoFrameCallback(update);
        };
        v.requestVideoFrameCallback(update);
      }else v.addEventListener('timeupdate',refresh);
    }
    plane.append(v);
    if(info.kind==='folio'){
      const syncFilm=()=>{
        if(v!==movie || id!==token)return;
        position(v.currentTime);
      };
      for(const event of ['timeupdate','seeked','ended','loadedmetadata'])v.addEventListener(event,syncFilm);
      if('requestVideoFrameCallback' in v){
        const follow=()=>{
          if(v!==movie || id!==token)return;
          syncFilm();
          v.requestVideoFrameCallback(follow);
        };
        v.requestVideoFrameCallback(follow);
      }
    }
    v.src=path(src,'mp4');
    const shouldPlay=snapshot ? snapshot.playing : !reduced.matches;
    if(shouldPlay){
      if(blocked())autoResume=true;
      else playNow(v);
    }
    refresh();
  }
  // A solid studio sweep can extend past the edge of a landscape photograph.
  // Keep the object undistorted at every aspect ratio, including very tall phones.
  function fitPicture(){
    if(!currentPic?.naturalWidth || !frame?.isConnected || info.kind!=='object')return;
    const w=frame.clientWidth,h=frame.clientHeight;
    const factor={
      'studio/desk':.53,'studio/diary':.38,'studio/lilac':.39,'studio/ldm':.62,
      'studio/mar':.48,'studio/omega':.62,'studio/leather':.57,'studio/cards':.65,
      'studio/power':.40,'studio/package':.47,'studio/rain':.4,'studio/flags':.52,
      'studio/flag':.165,'studio/flag-mar':.165,'studio/flag-discover':.165,
      'studio/spread-mar':.66,'studio/spread-omega':.786
    }[folder] || .78;
    const ratio=currentPic.naturalWidth/currentPic.naturalHeight;
    const tall=portrait.matches;
    const native=tall&&info.vertical;
    const reserve=tall?0:Math.min(h*.2,Math.max(0,86-h*.152));
    let width=Math.min(w*.92/factor,(h-reserve)*ratio);
    let bounds;
    if(native){
      // These fractions include the tips and cap of the diagonal still lifes.
      // Keep them between the real header and caption on short screens.
      const diagonal=['studio/pen','studio/ballpoint','studio/umbrella'].includes(info.file);
      const [start,end]=diagonal?[.13,.725]:[.19,.695];
      const margin=Math.max(15,h*.03);
      const top=document.querySelector('#case .masthead').getBoundingClientRect().bottom+margin;
      const bottom=$('subject').getBoundingClientRect().top-margin;
      const free=Math.max(.31*h,bottom-top);
      width=Math.min(Math.max(h*ratio,w),h*.715,free*ratio/(end-start));
      bounds={start,end,top,bottom};
    }
    const targetW=Math.round(width);
    const targetH=Math.round(targetW/ratio);
    const center=(h-targetH)*.5-reserve*.43;
    const x=Math.round((w-targetW)*.5);
    const y=Math.round(bounds?clamp(center,bounds.top-targetH*bounds.start,bounds.bottom-targetH*bounds.end):center);
    Object.assign(currentPic.style,{width:targetW+'px',height:targetH+'px',inset:'auto',left:x+'px',top:y+'px'});
    const bg=frame.querySelector('canvas');
    bg.hidden=targetW>=w && targetH>=h;
    if(bg.hidden)return;
    bg.width=w;bg.height=h;
    const c=bg.getContext('2d',{alpha:false});
    if(!c)return;
    const iw=currentPic.naturalWidth,ih=currentPic.naturalHeight;
    // Fill outside the picture from its seamless backdrop, using only edge strips.
    const draw=(u,v,a,b,X,Y,A,B)=>{if(A>0&&B>0)c.drawImage(currentPic,u,v,a,b,X,Y,A,B)};
    draw(0,0,iw,3,x,0,targetW,y+1);
    draw(0,ih-3,iw,3,x,y+targetH-1,targetW,h-y-targetH+1);
    draw(0,0,3,ih,0,y,x+1,targetH);
    draw(iw-3,0,3,ih,x+targetW-1,y,w-x-targetW+1,targetH);
    for(const left of [true,false]){
      for(const top of [true,false]){
        draw(left?0:iw-3,top?0:ih-3,3,3,left?0:x+targetW-1,top?0:y+targetH-1,
          left?x+1:w-x-targetW+1,top?y+1:h-y-targetH+1);
      }
    }
  }
  function mount(snapshot){
    const id=++token;
    movie?.pause();movie?.dispose?.();movie=null;currentPic=null;autoResume=false;
    folder=portrait.matches && info.vertical ? info.vertical : info.file;
    root.dataset.stage=info.kind;
    root.dataset.tone=info.tone||'paper';
    if(active===0)position(snapshot?.at||0);
    else edge(snapshot?.at||0);
    const plane=document.createElement('div');
    plane.className='plane '+info.kind;
    plane.dataset.file=folder;
    frame=plane;
    stage.append(plane);
    $('issue').hidden=true;
    surface.dataset.mode=info.movie?'play':'zoom';
    surface.setAttribute('aria-label',info.movie?'Пауза':'Увеличить изображение');
    if(info.kind==='folio'){
      $('seek').max=useFilm?'10':'12';
      $('film-controls').querySelector('.total').textContent=useFilm?' / 0:10':' / 0:12';
    }
    if(info.kind==='folio' && !useFilm){
      const player=window.aurixFolio(plane,()=>{
        if(id===token && movie===player){position(player.currentTime);playback()}
      },()=>reveal(plane,id),()=>{
        if(id!==token)return;
        useFilm=true;
        mount({at:0,playing:!player.paused});
      });
      movie=player;
      if(snapshot?.at)player.currentTime=snapshot.at;
      if(snapshot?snapshot.playing:!reduced.matches){
        if(blocked())autoResume=true;
        else playNow(player);
      }
      playback();
    }else if(info.movie)setMovie(plane,folder,id,snapshot);
    else {
      const im=new Image();
      im.alt=stop.title+'. '+info.label+'. '+info.note;
      im.draggable=false;
      currentPic=im;
      if(info.kind==='object'){
        const canvas=document.createElement('canvas');
        canvas.className='matte';
        canvas.setAttribute('aria-hidden','true');
        plane.append(canvas);
      }
      im.onload=()=>{
        if(id!==token)return;
        fitPicture();
        reveal(plane,id);
      };
      im.onerror=()=>bad(id);
      plane.append(im);
      im.src=path(folder,info.format);
    }
  }
  const route=()=>{
    const [key,number]=location.hash.slice(1).split('/');
    const i=Math.max(0,scenes.findIndex(item=>item.id===key));
    const j=number==null ? choices[i] : clamp(Math.trunc(Number(number)||1)-1,0,scenes[i].pictures.length-1);
    return [i,j];
  };
  // Reserve the widest caption and the widest step label in this chapter.
  // This keeps the same controls under a finger as the object changes.
  function setCaption(node,key){
    const labels=stop.pictures.map((item,k)=>{
      const span=document.createElement('span');
      span.textContent=item[key];
      if(k!==index){
        span.className='measure';
        span.setAttribute('aria-hidden','true');
      }
      return span;
    });
    node.replaceChildren(...labels);
  }
  function change(i,j,opts={}){
    i=clamp(i,0,scenes.length-1);
    j=j==null?choices[i]:clamp(j,0,scenes[i].pictures.length-1);
    if(i===active && j===index && !opts.force)return;
    const first=active<0;
    const same=i===active;
    const oldFocus=document.activeElement;
    active=i;index=j;choices[i]=j;
    stop=scenes[i];info=stop.pictures[j];
    root.dataset.chapter=stop.id;
    root.dataset.variant=String(j+1);
    const hero=i===0,end=i===scenes.length-1;
    $('film-controls').hidden=!hero;
    $('details').hidden=hero;
    $('details').querySelector('.subject').hidden=end;
    $('subject').textContent=stop.title;
    setCaption($('detail-note'),'note');
    $('read').hidden=!stop.pages;
    $('replay').hidden=!end;
    $('enlarge').hidden=!!info.movie;
    $('item-play').hidden=!info.movie;
    $('next').hidden=end;
    setCaption($('selected'),'label');
    $('read').setAttribute('aria-label','Листать. '+stop.title);
    $('variants').replaceChildren();
    $('variants').hidden=$('stepper').hidden=stop.pictures.length<2;
    if(stop.pictures.length>1){
      stop.pictures.forEach(({label},k)=>{
        const b=document.createElement('button');
        b.textContent=label;
        if(k===j)b.setAttribute('aria-current','true');
        b.addEventListener('click',()=>change(i,k,{pick:true}));
        $('variants').append(b);
      });
    }
    $('announcement').textContent=stop.title+'. '+info.label+'. '+info.note;
    mount(opts.snapshot);
    layout();
    if(!first&&!opts.noRoute&&!embedded){
      const hash='#'+stop.id+(j || stop.id==='digital'?'/'+(j+1):'');
      try{history.replaceState(null,'',hash)}catch{location.hash=hash}
    }
    if(opts.pick && same)focus($('variants').children[j]);
    else if(!first && oldFocus && oldFocus.matches(':focus-visible') && (!oldFocus.isConnected||!oldFocus.getClientRects().length)){
      focus(hero?$('run'):end?$('replay'):$('next'));
    }
  }
  function layout(){
    if(active<=0)return;
    const ctr=$('details'), opts=ctr.querySelector('.options');
    ctr.classList.remove('compact');
    const mobile=portrait.matches;
    const subject=ctr.querySelector('.subject').getBoundingClientRect();
    const nav=ctr.querySelector('.navigation').getBoundingClientRect();
    const bounds=opts.getBoundingClientRect();
    const compact=mobile ? opts.scrollWidth>ctr.clientWidth-2 : bounds.left<subject.right+19||bounds.right>nav.left-19;
    ctr.classList.toggle('compact',compact);
  }
  function traverse(n){change(active+n)}
  function vary(n){
    if(stop.pictures.length>1)change(active,cyclic(index+n,stop.pictures.length));
  }
  function inspect(){
    if(!$('issue').hidden)$('reload').click();
    else if(movie)toggle();
    else if(currentPic?.naturalWidth)openViewer(false);
  }
  $('explore').onclick=()=>change(1,0);
  $('replay').onclick=()=>change(0,0);
  $('prev').onclick=()=>traverse(-1);
  $('next').onclick=()=>traverse(1);
  $('left').onclick=()=>vary(-1);
  $('right').onclick=()=>vary(1);
  $('run').onclick=$('item-play').onclick=toggle;
  $('enlarge').onclick=()=>openViewer(false);
  $('reload').onclick=()=>change(active,index,{force:true});
  $('read').onclick=()=>openViewer(true);
  $('seek').oninput=e=>{
    if(movie){
      const time=Number(e.target.value);
      movie.currentTime=time;position(time);
    }
  };
  $('full').hidden=!document.fullscreenEnabled;
  $('full').onclick=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    }catch{ $('full').hidden=true }
  };
  document.addEventListener('fullscreenchange',()=>icon('full',document.fullscreenElement?'shrink':'expand',document.fullscreenElement?'Выйти из полноэкранного режима':'Во весь экран'));
  if(embedded){
    $('back').onclick=e=>{
      e.preventDefault();
      parent.postMessage('aurix:back',location.origin);
    };
  }
  // Native modal focus containment. The preview is never requested on a phone.
  function openPanel(dialog){
    if(isOpen())return;
    backFocus=document.activeElement;
    hold();
    dialog.showModal();
  }
  let pendingSample=null;
  function selectSample(i){
    if(portrait.matches)return;
    const x=scenes[i].pictures[choices[i]];
    const src=path(x.file,x.format);
    if(pendingSample?.getAttribute('src')===src)return;
    const im=new Image();
    im.alt='';
    pendingSample=im;
    im.onload=()=>{
      if(im===pendingSample)$('sample').replaceChildren(im);
    };
    im.onerror=()=>{if(im===pendingSample){pendingSample=null;$('sample').replaceChildren()}};
    im.src=src;
  }
  function openIndex(){
    $('chapters').replaceChildren();
    scenes.forEach(({title,id},i)=>{
      const row=document.createElement('button');
      row.className='chapter';
      const number=document.createElement('span');
      number.className='number';
      number.textContent=pad(i+1);
      const label=document.createElement('span');
      label.className='chapter-title';
      label.textContent=id==='end'?'Финал':title;
      row.append(number,label);
      row.onfocus=row.onmouseenter=()=>selectSample(i);
      if(i===active)row.setAttribute('aria-current','true');
      row.onclick=()=>{contents.close();change(i)};
      $('chapters').append(row);
    });
    selectSample(active);
    openPanel(contents);
    const here=$('chapters').children[active];
    focus(here);here.scrollIntoView({block:'nearest'});
  }
  $('contents').onclick=openIndex;
  for(const d of [contents,viewer]){
    d.querySelector('.dismiss').onclick=()=>d.close();
    d.addEventListener('close',()=>{
      if(backFocus?.isConnected && backFocus.getClientRects().length)focus(backFocus);
      backFocus=null;
      restore();
      if(d===viewer){
        pointers.clear();photo.removeAttribute('src');photo.alt='';book=null;gesture=null;
      }else{
        pendingSample=null;$('sample').replaceChildren();
      }
    });
  }

  // Full-resolution reader. Motion moves the whole sheet and never distorts print.
  let zx=0,zy=0,z=1,pw=0,ph=0,gesture=null,lastTap=0;
  const pointers=new Map();
  function setBounds(){
    if(!viewer.open||!photo.naturalWidth)return;
    // Account for long project names, two-line captions and safe-area insets.
    const bottom=viewer.clientHeight-viewer.querySelector('.viewer-foot').offsetTop+12;
    const top=viewer.querySelector('.viewer-head').getBoundingClientRect().bottom+12;
    zone.style.top='max(var(--pad-y),'+top+'px)';
    zone.style.bottom='max(var(--pad-y),'+bottom+'px)';
    const a=photo.naturalWidth/photo.naturalHeight;
    pw=Math.min(zone.clientWidth*(portrait.matches ? .968 : .92),zone.clientHeight*.965*a);
    if(!book && info.kind==='ad')pw=Math.min(pw,photo.naturalWidth*1.6);
    ph=pw/a;
    paper.style.width=pw+'px';paper.style.height=ph+'px';
    drawZoom(false);
  }
  function drawZoom(animated=true){
    const limitX=Math.max(0,(pw*z-zone.clientWidth)/2+8);
    const limitY=Math.max(0,(ph*z-zone.clientHeight)/2+8);
    zx=clamp(zx,-limitX,limitX);zy=clamp(zy,-limitY,limitY);
    if(z<=1.002){z=1;zx=zy=0}
    paper.classList.toggle('animated',animated);
    paper.style.transform='translate3d('+zx+'px,'+zy+'px,0) scale('+z+')';
    viewer.classList.toggle('zoomed',z>1);
    const txt=z>1?'Уместить':'Увеличить';
    $('zoom').firstElementChild.textContent=txt;
    icon('zoom',z>1?'minus':'plus',txt);
  }
  function zoomTo(scale,where,animated=true){
    const rect=zone.getBoundingClientRect();
    const hx=where?where.x-rect.left-rect.width*.5:0;
    const hy=where?where.y-rect.top-rect.height*.5:0;
    const next=clamp(scale,1,6);
    zx=hx-(hx-zx)*next/z;
    zy=hy-(hy-zy)*next/z;
    z=next;drawZoom(animated);
  }
  function flip(shift){
    if(!book || pictureIndex+shift<0 || pictureIndex+shift>=book.pages.length)return;
    pictureIndex+=shift;showPhoto(shift);
  }
  function showPhoto(direction=0){
    z=1;zx=zy=0;drawZoom(false);
    const p=book?.pages[pictureIndex];
    const title=book?book.notes[pictureIndex]:info.label;
    const url=book?path('books/'+book.id+'-'+pad(p)):path(folder,info.format);
    $('locator').textContent=book?title+' · '+(pictureIndex+1)+' из '+book.pages.length:title;
    $('folio').textContent=book?'с. '+(2*p-2)+'–'+(2*p-1):'';
    $('earlier').disabled=!book||pictureIndex===0;
    $('later').disabled=!book||pictureIndex===book.pages.length-1;
    photo.alt=stop.title+'. '+title;
    if(book){
      pages.set(book.id,pictureIndex);
      for(const other of [book.pages[pictureIndex+1],book.pages[pictureIndex-1]]){
        if(other)(new Image()).src=path('books/'+book.id+'-'+pad(other));
      }
    }
    photo.onload=()=>{
      if(!viewer.open)return;
      setBounds();
      if(direction && !reduced.matches)photo.animate(
        [{opacity:.4,translate:direction*12+'px 0'},{opacity:1,translate:'0px 0'}],
        {duration:320,easing:'cubic-bezier(.22,1,.36,1)'});
    };
    photo.onerror=()=>{if(viewer.open)$('locator').textContent='Не удалось открыть изображение'};
    photo.src=url;
  }
  function openViewer(read){
    if(!read&&!currentPic?.naturalWidth)return;
    book=read?stop:null;
    const selected=book?.pages.indexOf(info.spread);
    pictureIndex=book?(selected>=0 ? selected : pages.get(book.id)??book.pages.indexOf(book.opener)):0;
    $('view-title').textContent=stop.title;
    viewer.classList.toggle('reading',read);
    openPanel(viewer);showPhoto();
  }
  $('earlier').onclick=()=>flip(-1);
  $('later').onclick=()=>flip(1);
  $('zoom').onclick=()=>{
    if(z>1){ zoomTo(1);return }
    if(book && portrait.matches){
      // Start reading from the outside edge of the left page. Direct touch
      // gestures continue to magnify the point selected by the reader.
      z=3;
      zx=Math.max(0,(pw*z-zone.clientWidth)/2+8);
      zy=Math.max(0,(ph*z-zone.clientHeight)/2+8);
      drawZoom();
    }else zoomTo(portrait.matches?3:2);
  };
  zone.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    zone.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,point(e));
    const [a,b]=pointers.values();
    gesture={start:a,dx:zx,dy:zy,orig:z,dist:b?distance(a,b):0,pinch:!!b};
  });
  zone.addEventListener('pointermove',e=>{
    if(!pointers.has(e.pointerId)||!gesture)return;
    pointers.set(e.pointerId,point(e));
    const [a,b]=pointers.values();
    if(b && gesture.dist>0){
      const mid={x:(a.x+b.x)*.5,y:(a.y+b.y)*.5};
      zoomTo(gesture.orig*distance(a,b)/gesture.dist,mid,false);
    }else if(z>1 && !gesture.pinch){
      zx=gesture.dx+a.x-gesture.start.x;zy=gesture.dy+a.y-gesture.start.y;
      drawZoom(false);
    }
  });
  zone.addEventListener('pointerup',e=>{
    pointers.delete(e.pointerId);
    if(!gesture || pointers.size || gesture.pinch)return;
    const p=point(e),dx=p.x-gesture.start.x,dy=p.y-gesture.start.y;
    if(Math.hypot(dx,dy)<6){
      const now=performance.now();
      if(e.pointerType==='mouse' || now-lastTap<360)zoomTo(z>1?1:(portrait.matches?3:2.2),p);
      lastTap=now;
    }else if(book&&z===1&&Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.3)flip(dx<0?1:-1);
    gesture=null;
  });
  zone.addEventListener('pointercancel',()=>{gesture=null;pointers.clear()});
  zone.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey)return;
    e.preventDefault();
    zoomTo(z*Math.exp(-clamp(e.deltaY,-135,135)*.0035),point(e),false);
  },{passive:false});

  // One decision per wheel gesture. Momentum is consumed until a pause, so a
  // long trackpad flick cannot skip the scenes following the first one.
  window.addEventListener('wheel',e=>{
    if(isOpen()||e.ctrlKey||e.metaKey||!e.cancelable)return;
    e.preventDefault();
    const now=performance.now();
    const unit=e.deltaMode===1?17:e.deltaMode===2?innerHeight:1;
    const x=e.deltaX*unit,y=e.deltaY*unit;
    const notch=e.deltaMode!==0 || (Math.abs(y)>=80 && Math.abs(x)<1 && Number.isInteger(y));
    if(now-wheelSince>145)wheelX=wheelY=consumed=0;
    wheelSince=now;
    if(now<wheelLock || (consumed && !notch))return;
    wheelX+=x;wheelY+=y;
    if(Math.max(Math.abs(wheelX),Math.abs(wheelY))<33)return;
    if(Math.abs(wheelX)>Math.abs(wheelY)*1.25)vary(Math.sign(wheelX));
    else if(wheelY)traverse(Math.sign(wheelY));
    consumed=1;wheelLock=now+(reduced.matches?210:580);wheelX=wheelY=0;
  },{passive:false});
  surface.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||isOpen()){touchStart=null;return}
    surface.setPointerCapture(e.pointerId);
    touchStart=point(e);
  });
  surface.addEventListener('pointerup',e=>{
    if(!touchStart||!e.isPrimary)return;
    const dx=e.clientX-touchStart.x,dy=e.clientY-touchStart.y;touchStart=null;
    if(Math.max(Math.abs(dx),Math.abs(dy))<34)return;
    swipeLock=performance.now()+360;
    if(Math.abs(dx)>Math.abs(dy)*1.2)vary(dx<0?1:-1);
    else if(Math.abs(dy)>Math.abs(dx))traverse(dy<0?1:-1);
  });
  surface.onpointercancel=()=>{touchStart=null};
  surface.onclick=()=>{if(performance.now()>swipeLock)inspect()};
  window.addEventListener('keydown',e=>{
    if(e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey)return;
    if(viewer.open){
      if(z>1 && e.key.startsWith('Arrow')){
        const step=e.shiftKey ? .75 : .22;
        if(e.key==='ArrowRight')zx-=zone.clientWidth*step;
        if(e.key==='ArrowLeft')zx+=zone.clientWidth*step;
        if(e.key==='ArrowDown')zy-=zone.clientHeight*step;
        if(e.key==='ArrowUp')zy+=zone.clientHeight*step;
        drawZoom(!e.repeat);
      }
      else if(e.key==='ArrowRight'||e.key==='PageDown')flip(1);
      else if(e.key==='ArrowLeft'||e.key==='PageUp')flip(-1);
      else if(['=','+'].includes(e.key))zoomTo(z+.6);
      else if(e.key==='-')zoomTo(z-.6);
      else if(e.key==='0')zoomTo(1);
      else if(e.key==='Enter'&&e.target===zone)$('zoom').click();
      else return;
      e.preventDefault();return;
    }
    if(contents.open){
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        const items=[...$('chapters').children],here=items.indexOf(document.activeElement);
        items[cyclic(here+(e.key==='ArrowDown'?1:-1),items.length)].focus();
        e.preventDefault();
      }
      return;
    }
    if(e.target===$('seek')&&e.key.startsWith('Arrow'))return;
    if((e.key===' '||e.key==='Enter') && e.target.closest('button,a,input'))return;
    switch(e.key){
      case 'PageDown': case 'ArrowDown': traverse(1);break;
      case 'PageUp': case 'ArrowUp': traverse(-1);break;
      case 'Home': change(0,0);break;
      case 'End': change(scenes.length-1,0);break;
      case 'ArrowRight': if(active===0&&movie)movie.currentTime=Math.min(movie.duration||10,movie.currentTime+2);else vary(1);break;
      case 'ArrowLeft': if(active===0&&movie)movie.currentTime=Math.max(0,movie.currentTime-2);else vary(-1);break;
      case ' ': if(movie)toggle();else traverse(1);break;
      case 'Enter': inspect();break;
      case 'Escape': if(document.fullscreenElement)return; if(active)change(0,0);else $('back').click();break;
      case 'c': case 'с': openIndex();break;
      default:return;
    }
    e.preventDefault();
  });
  let sizeFrame;
  window.addEventListener('resize',()=>{
    cancelAnimationFrame(sizeFrame);
    sizeFrame=requestAnimationFrame(()=>{
      if(lastPortrait!==portrait.matches){
        lastPortrait=portrait.matches;
        if(contents.open&&!lastPortrait){
          const selected=[...$('chapters').children].indexOf(document.activeElement);
          selectSample(selected>=0?selected:active);
        }
        if(info.vertical && (info.kind!=='folio'||useFilm)){
          const snapshot={at:movie?.currentTime,playing:autoResume||!movie?.paused};
          mount(snapshot);
        }
      }
      layout();fitPicture();setBounds();
    });
  });
  window.addEventListener('hashchange',()=>{if(!embedded){const [i,j]=route();change(i,j,{noRoute:true})}});
  document.addEventListener('visibilitychange',()=>document.hidden?hold():restore());
  window.addEventListener('pagehide',hold);
  window.addEventListener('pageshow',restore);
  reduced.addEventListener('change',()=>{if(reduced.matches)movie?.pause()});
  change(...route());
  document.fonts.ready.then(()=>{layout();fitPicture();setBounds()});
})();
