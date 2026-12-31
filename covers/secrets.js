// The 5 Secrets. Each leaf has a printed base and a sheet of changed tiles.
// 36 poses per chapter, 24 camera samples per second.
const paper=['#eff6ec','#fdf0f0','#ebf4fa','#fef5e8','#f1f0f9'];
const url=file=>new URL('./secrets/'+file,import.meta.url);
const cache=new Map();
function data(file){
  if(!cache.has(file)){
    const request=fetch(url(file)).then(r=>{
      if(!r.ok)throw Error(file);
      return file.endsWith('.json')?r.json():r.blob();
    }).catch(e=>{setTimeout(()=>cache.delete(file),2500);throw e});
    cache.set(file,request);
  }
  return cache.get(file);
}
async function leaf(id,still){
  const files=[data(id+'.webp')];
  if(!still)files.push(data(id+'-motion.webp'),data(id+'.json'));
  const [base,sheet,steps]=await Promise.all(files);
  const [print,tiles]=await Promise.all([createImageBitmap(base),sheet&&createImageBitmap(sheet)]);
  const page=document.createElement('canvas');
  page.width=928;page.height=1200;
  const ctx=page.getContext('2d',{alpha:false});
  let frame=-1,offset=0;
  return {
    at(index){
      if(frame<0||index<frame){
        ctx.drawImage(print,0,0);
        frame=offset=0;
      }
      while(steps&&frame<index){
        for(const cell of steps[frame++]){
          ctx.drawImage(tiles,36*(offset%80)+2,28*Math.floor(offset/80)+2,32,24,
            32*(cell%29),24*Math.floor(cell/29),32,24);
          offset++;
        }
      }
      return page;
    },
    close(){print.close();tiles?.close();page.width=page.height=1}
  };
}
export function mount(canvas){
  const ctx=canvas.getContext('2d',{alpha:false});
  const loaded=new Map();
  let tall,playing=false,time=0,then=0,last=-1,raf,disposed=false;
  function release(key,entry){
    loaded.delete(key);
    entry.pages?.forEach(p=>p.close());
  }
  function get(i,still=false){
    const key=i+(tall?'v':'h')+(still?'s':'');
    if(!loaded.has(key)){
      const entry={i,still};
      loaded.set(key,entry);
      const sides=tall?[i===4?'l':'r']:['l','r'];
      Promise.all(sides.map(side=>leaf(i+side,still))).then(pages=>{
        if(loaded.get(key)!==entry)return pages.forEach(p=>p.close());
        entry.pages=pages;
        last=-1;
        if(!playing)draw();
      }).catch(e=>{
        setTimeout(()=>{if(loaded.get(key)===entry){loaded.delete(key);if(!playing&&!disposed)draw()}},2700);
        console.warn('FSW',e);
      });
    }
    return loaded.get(key).pages;
  }
  function draw(){
    const f=Math.floor(time*.024),i=Math.floor(f/72),n=f%72;
    const next=(i+1)%5;
    for(const [key,entry] of loaded){
      if(entry.i!==i&&entry.i!==next)release(key,entry);
    }
    const full=loaded.get(i+(tall?'v':'h'))?.pages;
    const pages=full||(playing&&get(i))||get(i,true);
    if(!pages)return false;
    if(last===f)return !!full;
    last=f;
    if(full){
      const key=i+(tall?'v':'h')+'s';
      if(loaded.has(key))release(key,loaded.get(key));
      if(playing)get(next);
    }
    const W=canvas.width,H=canvas.height,t=(n+.5)/24;
    const z=.966+.039*t/3-.112*Math.exp(-t/.136)+.118*Math.exp((t-3)/.143);
    const scale=H/canvas.clientHeight;
    const top=48*scale;
    const caption=(canvas.clientHeight<=500?72:canvas.clientWidth>=1200?120:90)*scale;
    const room=Math.max(.45*H,H-top-caption);
    const pw=Math.round(Math.min(W*(tall ? .856 : .432),H*.55,room*.69)*z);
    const ph=Math.round(pw*792/612),w=pw*pages.length;
    const x=Math.round((W-w)/2),y=Math.round(Math.min((H-ph)/2-H*.005,top+(room-ph)/2));
    ctx.fillStyle=paper[i];ctx.fillRect(0,0,W,H);
    ctx.save();
    ctx.shadowColor='#21253047';
    ctx.shadowOffsetX=pw*.008;ctx.shadowOffsetY=pw*.016;
    ctx.shadowBlur=pw*.039;
    ctx.fillStyle='#d7d1c7';ctx.fillRect(x,y,w,ph+Math.ceil(pw*.006));
    ctx.restore();
    ctx.imageSmoothingQuality='high';
    pages.forEach((page,j)=>ctx.drawImage(page.at(n>>1),x+j*pw,y,pw,ph));
    const seam=x+(tall&&i<4?0:pw);
    const grad=ctx.createLinearGradient(seam-pw*.052,0,seam+pw*.052,0);
    grad.addColorStop(0,'#0000');grad.addColorStop(.5,'#0000001a');grad.addColorStop(1,'#0000');
    ctx.fillStyle=grad;ctx.fillRect(x,y,w,ph);
    return !!full;
  }
  function tick(now){
    if(!playing)return;
    if(draw()&&then)time=(time+Math.min(500,now-then))%15000;
    then=now;
    raf=requestAnimationFrame(tick);
  }
  function fit(){
    if(disposed)return;
    const {width,height}=canvas.getBoundingClientRect();
    if(!width||!height)return;
    const d=Math.min(devicePixelRatio,2300/height,2560/width);
    canvas.width=Math.round(width*d);canvas.height=Math.round(height*d);
    tall=height>width;
    for(const [key,entry] of loaded)if(!key.includes(tall?'v':'h'))release(key,entry);
    last=-1;
    ctx.fillStyle=paper[Math.floor(time/3000)];ctx.fillRect(0,0,canvas.width,canvas.height);
    draw();
  }
  function play(on){
    if(playing===on)return;
    playing=on;then=0;
    if(on)raf=requestAnimationFrame(tick);
    else cancelAnimationFrame(raf);
  }
  const observer=new ResizeObserver(fit);
  observer.observe(canvas);
  fit();
  return {play,destroy(){
    disposed=true;play(false);observer.disconnect();
    for(const [key,entry] of loaded)release(key,entry);
  }};
}
