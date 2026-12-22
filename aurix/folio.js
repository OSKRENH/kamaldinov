// AURIX / ЛДМ. All poses are functions of absolute film time so scrubbing,
// resizing and resuming don't depend on a previous render or a GPU context.
window.aurixFolio = function(plane, refresh, ready, fail) {
  'use strict';
  const duration=12, canvas=document.createElement('canvas');
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label','Буклет ЛДМ в кальке со знаком AURIX. Страницы раскрываются веером. Сквозь букву А видны фасад и интерьеры сити-вилл.');
  plane.append(canvas);
  const c=canvas.getContext('2d',{alpha:false});
  let t=0,last=0,raf=0,playing=false,disposed=false,loaded=false;
  let W,H,S,D,cloth,wrap,seal,stack,shade,grain;
  const images={},leaves=[],clamp=x=>Math.max(0,Math.min(1,x));
  const mix=(a,b,k)=>a+(b-a)*k;
  // CSS timing curves, evaluated once per frame per animated track.
  function curve(x1,y1,x2,y2){
    const cubic=(a,b,s)=>s*(3*a*(1-s)*(1-s)+s*(3*b*(1-s)+s));
    return (a,b)=>{
      if(t<=a)return 0;
      if(t>=b)return 1;
      const x=(t-a)/(b-a);
      let lo=0,hi=1;
      for(let i=0;i<15;i++){
        const s=(lo+hi)*.5;
        if(cubic(x1,x2,s)<x)lo=s;else hi=s;
      }
      return cubic(y1,y2,(lo+hi)*.5);
    };
  }
  const move=curve(.77,0,.175,1),flow=curve(.42,0,.58,1);
  function texture(w,h,paint){
    const a=document.createElement('canvas');a.width=w;a.height=h;
    paint(a.getContext('2d'),w,h);return a;
  }
  function grad(g,x,y,u,v,stops){
    const f=g.createLinearGradient(x,y,u,v);
    for(const [offset,color] of stops)f.addColorStop(offset,color);
    return f;
  }
  function rect(g,x,y,w,h,fill){
    g.fillStyle=fill;g.fillRect(x,y,w,h);
  }
  const mark=new Path2D('M657.9 741.2c-8.2-8-18.8-21.5-27.6-43.5L480.7 323.4h-67.8c8.2 8 18.6 21.5 27.2 43.5l129.6 330.8c8.6 22 8.8 35.5 6.9 43.5Z M273.7 741.2h73.4c39.9-176.2 155.4-236.2 265.4-247v-3.9c-91.8 6.8-260.2 46.3-338.8 250.9Z');
  function stamp(g,x,y,size,color){
    g.save();g.translate(x,y);g.scale(size/418,size/418);g.translate(-465.8,-532.3);
    g.fillStyle=color;g.fill(mark);g.restore();
  }
  function bind(){
    // Fine linen and milled paper, held in object space to avoid temporal noise.
    let seed=135;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    grain=texture(256,256,(g,w,h)=>{
      const map=g.createImageData(w,h),p=map.data;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const i=(y*w+x)*4,v=(random()-.5)*60+5*Math.cos(x*1.57)+4*Math.cos(y*1.57)*Math.sin(x*.785);
        p[i]=p[i+1]=p[i+2]=v>0?255:0;p[i+3]=Math.abs(v);
      }
      g.putImageData(map,0,0);
    });
    function tooth(g,w,h,opacity){
      g.save();g.globalAlpha=opacity;
      rect(g,0,0,w,h,g.createPattern(grain,'repeat'));g.restore();
    }
    // Register the original white-foil lockup from the studio master.
    const foil=texture(290,62,(g,w,h)=>{
      const k=900/(374*321+69*56);
      g.setTransform(321*k,-56*k,69*k,374*k,-k*(321*420+69*141)-305,k*(56*420-374*141)-419);
      g.drawImage(images.cover,0,0,1152,648);
      const map=g.getImageData(0,0,w,h),p=map.data;
      for(let i=0;i<p.length;i+=4){
        p[i+3]=255*clamp((p[i+1]-169)/72);
        p[i]=p[i+1]=p[i+2]=255;
      }
      g.resetTransform();g.clearRect(0,0,w,h);
      g.putImageData(map,0,0);
    });
    cloth=texture(1024,1024,(g,w,h)=>{
      rect(g,0,0,w,h,grad(g,0,0,w,h,[[0,'#b3aca5'],[.46,'#a59e98'],[1,'#938c88']]));
      tooth(g,w,h,.33);
      rect(g,0,0,60,h,grad(g,0,0,60,0,[[0,'#493f3888'],[.075,'#ffffff60'],[.26,'#ffffff10'],[.41,'#28201d11'],[.49,'#42362c66'],[.52,'#42362ca0'],[.6,'#ffffff4d'],[1,'#ffffff00']]));
      g.drawImage(foil,347,477,330,70);
      rect(g,0,0,w,2,'#ffffff66');rect(g,w-2,0,2,h,'#39302d66');
      rect(g,0,h-2,w,2,'#39302d66');
    });
    wrap=texture(512,1024,(g,w,h)=>{
      rect(g,0,0,w,h,grad(g,0,0,w,h,[[0,'#d7d4d7'],[.48,'#ccc9cb'],[1,'#bbb7bb']]));
      tooth(g,w,h,.25);
      for(let j=0;j<10;j++)for(let i=0;i<4;i++)
        stamp(g,42+168*i+(j%2)*84,38+106*j,34,'#ffffffaa');
      rect(g,0,0,w,h,grad(g,0,0,w,0,[[0,'#ffffffaa'],[.02,'#ffffff33'],[.22,'#ffffff03'],[.93,'#423f4505'],[1,'#423f4522']]));
    });
    seal=texture(256,256,(g,w,h)=>{
      g.beginPath();g.arc(128,128,125,0,Math.PI*2);g.clip();
      rect(g,0,0,w,h,grad(g,0,12,240,175,[[0,'#c5bfb9'],[.25,'#edeae4'],[.55,'#c6c1bc'],[.86,'#aaa5a2'],[1,'#d9d3ca']]));
      tooth(g,w,h,.29);
      stamp(g,128,125,120,'#787271');stamp(g,128,127,120,'white');
      g.strokeStyle='#fff9';g.lineWidth=3;g.stroke();
    });
    shade=texture(512,512,g=>{
      const buf=g.createImageData(512,512),e=[];
      for(let x=0;x<512;x++)e[x]=1/(1+Math.exp((Math.abs(x-255.5)-187)/11));
      for(let y=0;y<512;y++)for(let x=0;x<512;x++){
        const i=(y*512+x)*4;
        buf.data[i]=28;buf.data[i+1]=20;buf.data[i+2]=25;buf.data[i+3]=255*e[x]*e[y];
      }
      g.putImageData(buf,0,0);
    });
    stack=texture(1024,50,(g,w,h)=>{
      rect(g,0,0,w,h,'#c2bbb3');
      for(let i=0;i<38;i++)rect(g,3,i,w-6,1,'rgba(255,255,255,'+random()*.68+')');
      rect(g,0,0,30,h,'#938c86');rect(g,0,38,w,12,'#8a847f');
    });
    const pages=[4,12,8,10,20,31,16,13,21,28,12,4];
    for(const n of pages)for(let j=0;j<2;j++)leaves.push(texture(384,384,g=>{
      const a=images[n];g.drawImage(a,j*a.height,0,a.height,a.height,0,0,384,384);
    }));
  }
  function shadow(x,y,w,h,strength,drop){
    c.save();c.globalAlpha*=strength;
    c.drawImage(shade,x-w/6+drop*.27,y-h/6+drop,w*4/3,h*4/3);
    c.restore();
  }
  function backing(x,y,w,h,d){
    shadow(x,y,w,h,.17,d+.035*h);
    shadow(x,y,w,h,.19,d);
    c.drawImage(stack,x,y+h-d*.15,w,d*1.15);
  }
  // Release the two flaps independently. The unrolled area follows the edge
  // of the board and the translucent curl throws a moving contact shadow.
  function jacket(amount){
    if(amount>=1)return;
    for(const side of [-1,1]){
      const p=clamp(amount*1.1-(side>0?.1:0)),b=.16*Math.sin(Math.PI*p);
      if(p===1)continue;
      c.save();c.scale(side,1);
      const end=.5+b,span=.5;
      const edge=p*.5;
      c.globalAlpha=1-flowMask(p,.83,1);
      rect(c,edge-.065,-.5,.066,1,grad(c,edge-.065,0,edge,0,[[0,'#1d152100'],[1,'#1d15214d']]));
      c.globalAlpha*=.97;
      if(side<0){c.save();c.translate(edge+end,0);c.scale(-1,1)}
      c.drawImage(wrap,0,0,512*(end-edge)/span,1024,edge,-.5,end-edge,1);
      if(side<0)c.restore();
      const f=grad(c,edge,0,end,0,[[0,'#ffffff88'],[.12,'#ffffff22'],[.41,'#38334200'],[.69,'#38334218'],[.9,'#5146504d'],[1,'#403b4266']]);
      rect(c,edge,-.5,end-edge,1,f);
      if(side>0){
        c.translate(edge,0);c.rotate(-.16*p);
        c.save();c.beginPath();c.arc(.003,.005,.076,0,Math.PI*2);
        c.fillStyle='#241f2844';c.fill();c.restore();
        c.drawImage(seal,-.078,-.078,.156,.156);
      }
      c.restore();
    }
  }
  function flowMask(x,a,b){return clamp((x-a)/(b-a))}
  function fan(p,wrapping=move(.28,1.76)){
    // Pivot around the binding corner. Each successive leaf catches up
    // slightly later, then the whole rosette contracts into one square.
    const s=mix(S,Math.min(W*.301,H*.275),p)-Math.sin(p*Math.PI)*S*.075;
    c.save();c.translate(0,H*.006*p);
    c.scale(s,s);c.rotate(-p*.53);
    const x=-.40*p,y=.40*p;
    c.translate(-x,-y);
    if(p>.001){
      for(let i=leaves.length-1;i>=0;i--){
        const q=(i+1)/leaves.length;
        c.save();c.translate(x,y);
        c.rotate(-5.05*q*(p+.58*p*(1-p)*(q-.5)));
        c.translate(-x,-y);
        if(p>.15)shadow(-.5,-.5,1,1,.115*clamp((p-.15)*1.5),.01);
        c.drawImage(leaves[i],-.5,-.5,1,1);
        rect(c,-.5,-.5,1,.0025,'#fff8');c.restore();
      }
    }
    backing(-.5,-.5,1,1,.017);
    c.drawImage(cloth,-.5,-.5,1,1);
    jacket(wrapping);
    c.restore();
  }
  // Page coordinates for the two strokes of the mark in the printed spread.
  const aperture=new Path2D('M692.5 0H772L944 431Q962 481 980 500H888Q890 482 876 446L720 53Q706 16 692.5 0Z M515.7 500C585 311 765 210 931.4 197.8V202.6C746 226 642 345 605 500Z');
  function spread(n,open){
    const s=mix(S,D,open),left=-.5*(1-open)*s,top=-s/2;
    const angle=Math.PI*open,cos=Math.cos(angle),lift=Math.sin(angle);
    const im=images[n],u=im.height;
    c.save();c.translate(left,top);c.scale(s,s);
    const l=Math.min(0,cos);
    backing(l,0,1-l,1,.017-.006*open);
    c.drawImage(im,u,0,u,u,0,0,1,1);
    if(cos<-.001)c.drawImage(im,0,0,u,u,cos,0,-cos,1);
    if(open<1){
      c.save();c.globalAlpha=lift;
      const end=Math.min(1,Math.max(0,cos)+.35);
      rect(c,0,0,end,1,grad(c,0,0,end,0,[[0,'#1c1027aa'],[1,'#130b2100']]));
      c.restore();
    }
    if(cos>.001){
      c.save();c.scale(cos,1);c.drawImage(cloth,0,0,1,1);
      c.globalAlpha=lift;rect(c,0,0,1,1,'#3428244d');c.restore();
    }
    if(open>0.5){
      const a=flow(5.08,5.63),b=move(5.55,6.64);
      if(n===4 && a>0){
        c.save();c.translate(-1,0);c.beginPath();c.rect(0,0,2,1);c.clip();
        if(b<1){
          const scale=1+b*24;
          c.translate(1.65,.438);c.scale(scale/500,scale/500);c.translate(-825,-219);
          c.clip(aperture);
          c.translate(825,219);c.scale(500/scale,500/scale);c.translate(-1.65,-.438);
        }
        c.globalAlpha=a;c.drawImage(images[8],0,0,2,1);c.restore();
      }
      gutter(1,0,0,1,-l);
    }
    c.restore();
  }
  function gutter(s,x,y,alpha=1,width=1){
    c.save();c.globalAlpha*=alpha;
    c.translate(x,y);c.scale(s,s);
    const light=grad(c,-.11,0,.11,0,[[0,'#ffffff00'],[.25,'#ffffff0d'],[.44,'#1f14250f'],[.498,'#1105194d'],[.51,'#19111c33'],[.59,'#30232409'],[.76,'#ffffff12'],[1,'#ffffff00']]);
    rect(c,-Math.min(width,.11),0,.11+Math.min(width,.11),1,light);
    c.restore();
  }
  // The facade becomes seven parallel, independently advancing film strips.
  // The images settle back in register as the dining room on pages 24–25.
  function strips(){
    const spreadOut=flow(6.88,7.86)-flow(9.02,10.05);
    const wide=W>H;
    const count=wide?7:5;
    const half=(count-1)/2;
    const step=mix(D*2/count,Math.min(W*.97,H*1.98)/count,spreadOut);
    const gap=step*.092*spreadOut;
    const w=step-gap;
    const sources=wide?[31,16,28,20,21,13,31]:[16,28,20,13,31];
    const focus=wide?[.21,.44,.28,.658,.79,.53,.79]:[.44,.27,.65,.53,.72];
    if(spreadOut<.98){
      c.save();c.globalAlpha=1-clamp(spreadOut*2);
      backing(-D,-D/2,2*D,D,.011*D);c.restore();
    }
    for(let i=0;i<count;i++){
      const n=i-half,q=Math.abs(n)/half,up=i%2===0?1:-1;
      const x=n*step-w/2;
      const h=mix(D,Math.min(H*(.68-.24*q),W*(wide?.54:1.14-.35*q)),spreadOut);
      const y=-h/2;
      const delay=.34*i/(count-1);
      const p=move(6.94+delay,7.99+delay),r=move(8.82+delay,9.86+delay);
      const im=images[sources[i]],imgWidth=h*2;
      c.save();
      const pad=(1-spreadOut)*.65;
      c.beginPath();c.rect(x-pad,y,w+2*pad,h);c.clip();
      const print=(pic,off)=>{
        const height=Math.max(h,w*count*.5);
        c.save();c.beginPath();c.rect(x-pad,y+off,w+2*pad,h);c.clip();
        c.drawImage(pic,x+w*.5-height*(i+.5)*2/count,off-height/2,2*height,height);
        c.restore();
      };
      if(p<1)print(images[8],-up*p*h);
      if(p>0&&r<1){
        const pan=(flow(7.25,9.5)-.5)*.045*up;
        const dx=clamp(focus[i]+pan)*(imgWidth-w);
        const top=y+up*(1-p-r)*h;
        if(sources[i]===21||sources[i]===31&&i===0){
          const lamp=i===0;
          c.drawImage(im,im.width*(lamp?.067:.55),im.height*(lamp?.21:.128),
            im.height*(lamp?.6:.75)*w/h,im.height*(lamp?.6:.75),x,top,w,h);
        }else c.drawImage(im,x-dx,top,imgWidth,h);
      }
      if(r>0)print(images[13],up*(1-r)*h);
      c.restore();
    }
    gutter(D,0,-D/2,1-spreadOut);
  }
  function draw(){
    if(!loaded||disposed)return;
    const w=canvas.width,h=canvas.height;
    c.setTransform(1,0,0,1,0,0);
    c.imageSmoothingQuality='medium';
    rect(c,0,0,w,h,'#faf9f7');
    c.translate(w*.5,h*(w>h?.492:.485));
    if(t<3.51){
      const p=flow(1.59,2.58)-flow(2.78,3.51);
      fan(p);
    }else if(t<6.88){
      spread(4,flow(3.51,4.58));
    }else if(t<10.05)strips();
    else{
      if(t<11.22)spread(13,1-flow(10.24,11.22));
      else fan(0,1-flow(11.22,11.94));
    }
  }
  function resize(){
    if(disposed)return;
    const w=plane.clientWidth,h=plane.clientHeight;
    if(!w||!h)return;
    const k=Math.min(window.devicePixelRatio||1,2560/Math.max(w,h),Math.sqrt(3700000/(w*h)));
    W=canvas.width=Math.round(w*k);H=canvas.height=Math.round(h*k);
    S=Math.min(.612*H,.72*W);
    D=Math.min(.628*H,W*(W>H?.413:.463));
    draw();
  }
  function tick(now){
    if(!playing||disposed)return;
    t=Math.min(duration,t+Math.max(0,now-last)/1000);
    last=now;
    if(t===duration)playing=false;
    draw();refresh();
    if(playing)raf=requestAnimationFrame(tick);
  }
  function resume(){
    if(!playing||disposed||!loaded)return;
    cancelAnimationFrame(raf);last=performance.now();raf=requestAnimationFrame(tick);
  }
  const observer=new ResizeObserver(resize);observer.observe(plane);
  async function load(id){
    const im=new Image();
    im.src=id==='cover'?'media/studio/ldm.webp':'media/film/'+String(id).padStart(2,'0')+'.webp';
    await im.decode();
    if(!disposed)images[id]=im;
  }
  Promise.all(['cover',4,8,10,12,13,16,20,21,28,31].map(load)).then(()=>{
    if(disposed)return;
    bind();loaded=true;resize();ready();resume();
  }).catch(err=>{if(!disposed){console.error(err);fail()}});
  return {
    duration,muted:true,
    get currentTime(){return t},
    set currentTime(value){
      t=clamp(value/duration)*duration;
      if(t>=duration)this.pause();
      last=performance.now();draw();refresh();
    },
    get paused(){return !playing},get ended(){return t>=duration},
    play(){playing=true;resume();refresh();return Promise.resolve()},
    pause(){playing=false;cancelAnimationFrame(raf);refresh()},
    dispose(){disposed=true;playing=false;cancelAnimationFrame(raf);observer.disconnect()}
  };
};
