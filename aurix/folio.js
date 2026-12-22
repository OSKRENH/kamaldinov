// The first chapter uses the same transport as the films, with a ten-second
// timeline in seconds. A page is one double-sided mesh pinned at the gutter.
window.aurixFolio = function (plane, refresh, ready, fail) {
  'use strict';
  const canvas = document.createElement('canvas');
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label','Сити-виллы ЛДМ. Обложка, знак AURIX, интервью с архитектором, столовая и планы вилл.');
  plane.append(canvas);
  const keys=['studio/ldm','books/ldm-04','books/ldm-10','books/ldm-13','books/ldm-12'];
  const turns=[
    // onset, duration, twist, flex, corner anticipation
    [.38,1.74,0,0,0],
    [2.67,1.27,.39,.80,0],
    [4.57,1.01,-.19,.56,0],
    [6.43,1.57,-.47,.90,.32]
  ];
  const clamp=x=>Math.min(1,Math.max(0,x));
  const smooth=x=>clamp(x)**2*(3-2*clamp(x));
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,depth:true});
  let paint,disposed=false,playing=false,t=0,last=0,raf=0,images=[],cleanup;
  let previous=-1;
  function draw(force=false){
    if(!paint||disposed)return;
    const i=turns.findIndex(([start,d])=>t<start+d);
    const n=i<0?3:i;
    const [start,d,twist,flex,hold]=turns[n];
    const dt=t-start;
    const q=clamp((dt-hold)/(d-hold));
    const corner=hold?smooth(dt/.21)*(1-smooth(q*2)):0;
    const progress=q*q/(q*q+(1-q)*(1-q));
    const state=n+progress+corner*.01;
    if(!force && state===previous)return;
    previous=state;
    paint(n,progress,twist,flex,corner);
  }
  function tick(now){
    if(!playing||disposed||!paint)return;
    t=Math.min(10,t+Math.max(0,now-last)/1000);
    last=now;
    if(t>=10)playing=false;
    draw();
    refresh();
    if(playing)raf=requestAnimationFrame(tick);
  }
  function resume(){
    if(!paint||!playing||disposed)return;
    cancelAnimationFrame(raf);
    last=performance.now();
    raf=requestAnimationFrame(tick);
  }
  const resize=new ResizeObserver(()=>draw(true));
  resize.observe(plane);
  const player={
    duration:10,muted:true,
    get currentTime(){return t},
    set currentTime(value){
      t=clamp(value/10)*10;
      if(t>=10)this.pause();
      last=performance.now();draw();refresh();
    },
    get paused(){return !playing},
    get ended(){return t>=10},
    play(){playing=true;resume();refresh();return Promise.resolve()},
    pause(){playing=false;cancelAnimationFrame(raf);refresh()},
    dispose(){disposed=true;playing=false;cancelAnimationFrame(raf);resize.disconnect();cleanup?.();images=[]}
  };
  function load(src){
    return new Promise((resolve,reject)=>{
      const pic=new Image();
      pic.onload=()=>resolve(pic);pic.onerror=reject;
      pic.src='media/'+src+'.webp';
    });
  }
  // Software path for devices without WebGL2. Integrate the same tangents
  // along each edge and texture the resulting ruled surface in strips.
  function software(){
    const ctx=canvas.getContext('2d',{alpha:false});
    const board=document.createElement('canvas');
    board.width=board.height=900;
    const c=board.getContext('2d');
    const det=374*321+69*56,k=900/det;
    c.setTransform(321*k,-56*k,69*k,374*k,-k*(321*420+69*141),k*(56*420-374*141));
    c.drawImage(images[0],0,0,1152,648);
    function ramp(x,y,X,Y,stops){
      const gr=ctx.createLinearGradient(x,y,X,Y);
      for(const [at,col] of stops)gr.addColorStop(at,col);
      return gr;
    }
    function polygon(points){
      ctx.beginPath();ctx.moveTo(...points[0]);
      for(let j=1;j<points.length;j++)ctx.lineTo(...points[j]);
      ctx.closePath();
    }
    function shadow(blur,x,y,color){
      ctx.shadowBlur=blur;ctx.shadowOffsetX=x;ctx.shadowOffsetY=y;ctx.shadowColor=color;
    }
    return (n,p,twist,flex,corner)=>{
      size();
      const w=canvas.width,h=canvas.height;
      const s=Math.min(w*(w<h?.454:.422),h*(w>h*1.95?.59:.635));
      const H=s*.967,Y=-H*.5;
      const f=(n+p)/4,L=.018+.044*f,R=.079-.044*f;
      ctx.setTransform(1,0,0,1,w*.5,h*.5);
      ctx.fillStyle=ramp(-w*.5,-h*.5,w*.5,h*.5,[[0,'#ddd8d1'],[1,'#bdb6af']]);
      ctx.fillRect(-w,-h,w*2,h*2);
      function pile(side,index,thick){
        ctx.save();
        ctx.scale(side,1);
        ctx.fillStyle='#827a74';
        for(const [blur,dx,dy,col] of [[.084,.033,.053,'#2d1f1766'],[.018,.006,.011,'#1c1120ac']]){
          shadow(s*blur,s*dx,s*dy,col);
          ctx.fillRect(0,Y-.006*s,s*1.021,H+.015*s);
        }
        ctx.shadowColor='transparent';
        const layers=Math.max(5,Math.round(thick*190));
        for(let i=0;i<layers;i++){
          const depth=i/layers;
          const im=images[1+((index+i)%4)];
          const dx=s*((1-depth)*.016+.001*(1+Math.sin(i*7.7)));
          const dy=-depth*thick*s*.254;
          const sx=side>0?im.width*.94:0;
          ctx.save();
          ctx.translate(s+dx,dy);
          if(side<0)ctx.scale(-1,1);
          ctx.drawImage(im,sx,0,im.width*.06,im.height,side>0?-s*.12:0,Y-dx*.29,s*.12,H+dx*.6);
          ctx.restore();
          ctx.fillStyle=i%2?'#433d4355':'#e5e0d9b8';
          ctx.fillRect(0,Y+dy-dx*.29,s+dx,H+dx*.6);
          ctx.fillStyle=['#a8a29e','#ede6de','#887886','#d0c8bf','#e8e2d9'][i%5];
          ctx.fillRect(0,Y+dy+H+dx*.22,s+dx,Math.max(1,s*.0017));
        }
        ctx.restore();
        face(side,index,thick);
      }
      function face(side,index,thick){
        const pic=images[index],yy=Y-s*thick*.254;
        const x=side<0?-s:0;
        ctx.drawImage(pic,side<0?0:pic.width/2,0,pic.width/2,pic.height,x,yy,s,H);
        ctx.fillStyle=ramp(0,0,side*s,0,[[0,'#100d17a0'],[.009,'#130d1c58'],[.036,'#211d3022'],[.098,'#fff7f30a'],[.36,'#3a271b04'],[1,'#3a271b0a']]);
        ctx.fillRect(x,yy,s,H);
      }
      pile(1,n+1,R);
      if(n)pile(-1,n,L);
      if(p===1){if(!n)pile(-1,1,L);else face(-1,n+1,L);return}
      if(n&&p===0&&!corner){face(1,n,R);return}
      const angle=Math.PI*p,energy=flex*Math.sin(angle);
      const m=n?56:1;
      const length=s*(n?1:1+.019*(1-smooth((p-.55)/.45)));
      const base=(R*(1-p)+L*p+(n?0:.044*(1-p)))*s;
      function rail(v){
        const bias=twist*(v-.5),pts=[];
        let x=0,z=0;
        for(let i=0;i<=m;i++){
          const u=i/m;
          if(i){
            const r=(i-.5)/m;
            const a=angle+energy*(1-2*r+2*bias*r)+corner*.46*(1-v)*r*r;
            x+=Math.cos(a)*length/m;
            z+=Math.sin(a)*length/m;
          }
          const high=Math.max(0,z);
          const y=(v-.5)*H+bias*energy*u*u*.055*s;
          pts.push([x,y-.254*(base+high),high]);
        }
        return pts;
      }
      const top=rail(0),bottom=rail(1);
      const projected=a=>[a[0]+a[2]*.32,a[1]+a[2]*.43];
      ctx.save();
      const lift=Math.sin(angle);
      const outer=[top[0],top[m],bottom[m],bottom[0]].map(projected);
      // Cast only the penumbra onto the desk, keeping the opaque
      // silhouette outside the viewport.
      ctx.translate(-w*2,0);
      shadow(s*(.016+lift*.23),w*2+s*.004,s*.009,'rgba(28,16,30,'+(.4-.17*lift)+')');
      polygon(outer);ctx.fillStyle='#1f1821';ctx.fill();
      ctx.restore();
      const strips=[];
      for(let i=0;i<m;i++){
        const a=top[i],b=top[i+1],d=bottom[i],e=bottom[i+1];
        const dx=(b[0]+e[0]-a[0]-d[0])*.5;
        if(Math.abs(dx)<.001)continue;
        strips.push({a,b,d,e,i,dx,depth:a[2]+b[2]+d[2]+e[2]});
      }
      strips.sort((a,b)=>a.depth-b.depth);
      for(const {a,b,d,e,i,dx} of strips){
        const front=dx>0;
        const pic=front?(n?images[n]:board):images[n+1];
        const span=front&&!n?pic.width:pic.width/2;
        const du=span/m;
        const sx=front?pic.width-span+du*i:span-du*(i+1);
        const tx=(d[0]-a[0]+e[0]-b[0])*.5;
        const ty=(d[1]-a[1]+e[1]-b[1])*.5;
        const dy=(b[1]+e[1]-a[1]-d[1])*.5;
        const cx=(a[0]+b[0]+d[0]+e[0])*.25;
        const cy=(a[1]+b[1]+d[1]+e[1])*.25;
        const dir=front?1:-1;
        const overlap=.85/Math.max(1,Math.abs(dx));
        ctx.save();
        ctx.setTransform(Math.abs(dx)*(1+overlap),dy*dir*(1+overlap),tx,ty,w/2+cx,h/2+cy);
        ctx.drawImage(pic,sx,0,du,pic.height,-.5,-.5,1,1);
        const slope=(b[2]+e[2]-a[2]-d[2])*.5;
        const light=(Math.abs(dx)+.57*dir*slope)/Math.max(.001,Math.hypot(dx,slope));
        const shade=clamp(.42*(1-light)+.30*Math.exp(-i*27/m)*(n||!front?1:0));
        ctx.fillStyle='rgba(18,10,26,'+shade+')';
        ctx.fillRect(-.5,-.5,1,1);
        ctx.restore();
      }
    };
  }
  function size(){
    const w=plane.clientWidth||1,h=plane.clientHeight||1;
    const r=Math.min(devicePixelRatio||1,2.5,Math.sqrt(3900000/(w*h)));
    const width=Math.round(w*r),height=Math.round(h*r);
    if(canvas.width!==width||canvas.height!==height){
      canvas.width=width;canvas.height=height;
    }
  }
  function setup(){
    if(disposed)return;
    try{
      paint=gl?renderer():software();draw(true);ready();resume();
    }catch(error){console.warn(error);fail()}
  }
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();paint=null;cancelAnimationFrame(raf)});
  canvas.addEventListener('webglcontextrestored',()=>{if(images.length)setup()});
  Promise.all(keys.map(load)).then(pics=>{if(!disposed){images=pics;setup()}},()=>{if(!disposed)fail()});
  return player;

  function renderer(){
    const program=gl.createProgram();
    function shader(type,source){
      const s=gl.createShader(type);
      gl.shaderSource(s,'#version 300 es\nprecision highp float;\n'+source);
      gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(program,s);gl.deleteShader(s);
    }
    shader(gl.VERTEX_SHADER,`
      layout(location=0) in vec2 st;
      uniform vec2 scale;
      uniform vec4 shape; // resting angle, stack height, overhang, texture type
      uniform vec4 motion; // phase, diagonal twist, curvature, lifted corner
      uniform float moving;
      out vec2 uv;
      out vec3 pos;
      const float PI=3.14159265;
      void main(){
        uv=st;
        if(shape.w<0.){
          pos=vec3((st*2.-1.)/scale,0.);
          gl_Position=vec4(2.*st.x-1.,1.-2.*st.y,.95,1.);
          return;
        }
        float u=st.x,v=st.y,p=motion.x;
        float angle=shape.x;
        float extent=1.+shape.z;
        if(moving>.5 && shape.w==2.)extent-=shape.z*smoothstep(.55,1.,p);
        float h=shape.y;
        float cover=float(shape.w>1.5);
        float x=u*extent*cos(angle);
        float z=u*extent*sin(angle);
        float y=(v-.5)*(1.+(extent-1.)*.62);
        if(moving>.5){
          float envelope=sin(PI*p);
          float bias=motion.y*(v-.5);
          float bend=motion.z*envelope;
          float lift=motion.w*pow(1.-v,2.);
          // Integrate unit tangents along the page instead of stretching
          // a flat plane. The free corner leads the bend across the sheet.
          vec2 arc=vec2(0.);
          for(int k=0;k<12;k++){
            float s=u*(float(k)+.5)/12.;
            float a=p*PI+bend*(1.-2.*s+2.*bias*s)
                      +lift*.46*s*s;
            arc+=vec2(cos(a),sin(a));
          }
          x=arc.x*u*extent/12.;
          z=arc.y*u*extent/12.;
          y+=bias*bend*u*u*.055;
          z=max(z,0.);
        }
        float valley=(1.-exp(-u*16.))*exp(-u*4.);
        float hump=.062*valley-.016*exp(-u*40.);
        float isPaper=1.-cover;
        float camber=hump*isPaper;
        if(moving>.5 && shape.w==3.)camber=hump*smoothstep(.6,1.,p);
        if(moving>.5 && shape.w==2.)camber=mix(camber,hump,smoothstep(.62,1.,p));
        // Equal binding height keeps the two halves registered at the spine.
        float binding=.042 + (h-.042)*.08;
        if(shape.w==1.)binding-=.014;
        if(moving>.5 && shape.w==3.)binding-=.023;
        if(moving>.5 && shape.w!=3.)binding+=.0015;
        float level=mix(binding,h,smoothstep(0.,.29,u));
        if(shape.w==3. && moving<.5)level=h;
        if(shape.w==3. && moving>.5)level-=.012*smoothstep(.72,1.,p);
        if(moving>.5 && cover>.5)level=mix(h,level,smoothstep(.68,1.,p));
        z+=level+camber;
        pos=vec3(x,y,z);
        vec2 screen=vec2(x-.042*z,y*.967-.254*z);
        gl_Position=vec4(screen*scale*vec2(1.,-1.),.45-z*.96-y*.12,1.);
      }`);
    shader(gl.FRAGMENT_SHADER,`
      in vec2 uv;
      in vec3 pos;
      uniform sampler2D face;
      uniform sampler2D reverseFace;
      uniform vec4 shape;
      uniform vec4 motion;
      uniform float moving;
      uniform float openBook;
      uniform vec2 piles;
      out vec4 color;
      float grain(vec2 xy){
        vec3 a=fract(vec3(xy.xyx)*vec3(.1031,.1030,.0973));
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z)-.5;
      }
      float box(vec2 p,vec2 halfSize){
        vec2 q=abs(p)-halfSize;
        return length(max(q,0.))+min(max(q.x,q.y),0.);
      }
      float leafShadow(vec2 q){
        float p=motion.x;
        float a=3.14159265*p;
        float height=sin(a);
        float tip=cos(a)+height*(.42+.4*motion.y*q.y)-.07*motion.z*height;
        float width=abs(tip);
        float blur=.012+height*.20;
        float dist=box(q-vec2(tip*.5,.13*height),vec2(width*.50,.49));
        return (1.-smoothstep(-blur,blur,dist))*(.32-.12*height)*smoothstep(0.,.21,width);
      }
      void main(){
        float noise=grain(gl_FragCoord.xy);
        if(shape.w<0.){
          vec2 q=pos.xy;
          vec3 bg=mix(vec3(.853,.835,.810),vec3(.726,.702,.678),
            smoothstep(-1.6,1.8,q.x*.64+q.y*.81));
          float d=box(q-vec2(.51,.002),vec2(.511,.493));
          float dl=box(q+vec2(.51,-.002),vec2(.511,.493));
          float shade=0.;
          for(int i=0;i<2;i++){
            float side=float(i);
            float h=i==0?piles.y:piles.x;
            vec2 off=vec2(.49,.65)*h;
            float b=box(q-vec2(mix(.51,-.51,side),.002)-off,vec2(.51,.495));
            float contact=exp(-max(0.,i==0?d:dl)*88.)*.38;
            float ambient=.23*exp(-max(0.,b)*14.)+.17*exp(-max(0.,b)*37.);
            shade=max(shade,(contact+ambient)*mix(1.,openBook,side));
          }
          shade+=leafShadow(q)*.39;
          color=vec4(bg*(1.-shade)+noise*.014,1.);
          return;
        }
        bool front=gl_FrontFacing;
        vec2 coords=vec2(.5+(front?.5:-.5)*uv.x,uv.y);
        vec3 base=front?texture(face,coords).rgb:texture(reverseFace,coords).rgb;
        bool cover=shape.w>1.5 && front;
        if(cover){
          // Project the unwrapped cloth area of the original studio photo.
          vec2 a=mix(vec2(420.,141.),vec2(794.,197.),uv.x);
          vec2 b=mix(vec2(351.,462.),vec2(724.,515.),uv.x);
          base=texture(face,mix(a,b,uv.y)/vec2(1152.,648.)).rgb;
          float cloth=sin(uv.x*2400.)*sin(uv.y*2380.);
          base+=.014*cloth*(1.-smoothstep(.001,.003,fwidth(uv.x)))+noise*.038;
          base*=1.-.185*exp(-abs(uv.x-.025)*370.)+.06*exp(-abs(uv.x-.029)*370.);
        }
        if(shape.w==1.)base=mix(base,vec3(.89,.865,.825),.44)*.89;
        if(shape.w==3.)base=vec3(.515,.488,.467);
        vec3 N=normalize(cross(dFdx(pos),dFdy(pos)));
        if(N.z<0.)N=-N;
        vec3 light=normalize(vec3(-.57,-.42,1.));
        float diffuse=.57+.49*max(0.,dot(N,light));
        float gutter=exp(-uv.x*27.);
        float occlusion=cover?1.:1.-.24*gutter-.05*exp(-uv.x*7.);
        float shadow=0.;
        if(moving<.5)shadow=leafShadow(pos.xy)*smoothstep(0.,.054,sin(3.14159265*motion.x)+.05*motion.w);
        float glint=pow(max(0.,dot(N,normalize(light+vec3(0.,.25,1.)))),18.);
        float shine=.032*glint+.011*exp(-uv.x*8.);
        vec3 rgb=base*diffuse*occlusion*(1.-shadow)+shine+noise*.009;
        color=vec4(rgb,1.);
      }`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LESS);
    gl.frontFace(gl.CW);
    const U=name=>gl.getUniformLocation(program,name);
    const shape=U('shape'),moving=U('moving'),motion=U('motion'),scale=U('scale');
    const open=U('openBook'),piles=U('piles');
    gl.uniform1i(U('face'),0);
    gl.uniform1i(U('reverseFace'),1);
    const limit=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),innerWidth<700?1536:3072);
    const textures=images.map(pic=>{
      const tex=gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D,tex);
      let source=pic;
      if(pic.width>limit){
        source=document.createElement('canvas');
        source.width=limit;source.height=Math.round(limit*pic.height/pic.width);
        const ctx=source.getContext('2d');
        ctx.imageSmoothingQuality='high';ctx.drawImage(pic,0,0,source.width,source.height);
      }
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
      for(const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
      return tex;
    });
    function grid(cols,rows){
      const xy=[],idx=[];
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
        xy.push(i/cols,j/rows);
        const k=j*(cols+1)+i;
        if(j<rows&&i<cols)idx.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1);
      }
      const vao=gl.createVertexArray();gl.bindVertexArray(vao);
      const points=gl.createBuffer(),indices=gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER,points);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(xy),gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(idx),gl.STATIC_DRAW);
      return {vao,points,indices,count:idx.length};
    }
    const flat=grid(160,1),curl=grid(160,28),table=grid(1,1);
    cleanup=()=>{
      textures.forEach(tex=>gl.deleteTexture(tex));
      for(const g of [flat,curl,table]){
        gl.deleteBuffer(g.points);gl.deleteBuffer(g.indices);gl.deleteVertexArray(g.vao);
      }
      gl.deleteProgram(program);
    };
    function sheet(angle,h,extra,material,front,back=front,turn=false){
      const g=turn?curl:material<0?table:flat;
      gl.bindVertexArray(g.vao);
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,textures[front]);
      gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,textures[back]);
      gl.uniform4f(shape,angle,h,extra,material);
      gl.uniform1f(moving,Number(turn));
      gl.drawElements(gl.TRIANGLES,g.count,gl.UNSIGNED_SHORT,0);
    }
    return (n,p,twist,flex,corner)=>{
      size();
      const w=canvas.width,h=canvas.height;
      gl.viewport(0,0,w,h);gl.clear(gl.DEPTH_BUFFER_BIT);
      const unit=Math.min(w*(w<h?.454:.422),h*(w>h*1.95?.59:.635));
      gl.uniform2f(scale,2*unit/w,2*unit/h);
      gl.uniform4f(motion,p,twist,flex,corner);
      const opened=n?1:smooth((p-.64)/.36);
      const share=(n+p)/4;
      const left=.018+.044*share,right=.079-.044*share;
      gl.uniform2f(piles,left,right);gl.uniform1f(open,opened);

      function stack(angle,height,idx){
        const count=Math.max(4,Math.round(height*175));
        sheet(angle,height,0,0,idx);
        // Fanned printed edges at different depths, with a cloth board below.
        for(let i=count-1;i>=0;i--){
          const f=i/count;
          const margin=.016*(1-f)+.0015*(1+Math.sin(7.7*i));
          sheet(angle,.010+(height-.010)*f,margin,1,1+((idx+i)%4));
        }
        sheet(angle,.003,.021,3,0);
      }

      const height=right*(1-p)+left*p;
      if(n===0){
        // Multiple parallel skins give the rigid front board a visible edge.
        const top=height+.049*(1-smooth(p))+.0004;
        sheet(0,top,.019,2,0,1,true);
        for(let i=1;i<=5;i++)sheet(0,top-.002*i,.019,3,0,0,true);
      }else sheet(0,height+.00035,0,0,n,n+1,true);
      stack(0,right,n+1);
      if(n>0)stack(Math.PI,left,n);
      else if(p>.972)stack(Math.PI,left-.002,1);
      sheet(0,0,0,-1,0);
    };
  }
};
