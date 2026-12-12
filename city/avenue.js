import * as T from './three.module.min.js';

const vertex = `
varying vec3 p;
varying vec2 coord;
void main(){
  coord=uv;
  vec4 v=modelMatrix*vec4(position,1.);
  p=v.xyz;
  gl_Position=projectionMatrix*viewMatrix*v;
}`;
const noise = `
float hash(vec2 p){return fract(sin(dot(mod(p,1000.),vec2(41.45,289.13)))*4398.34);}
float noise(vec2 p){
 vec2 a=floor(p),b=fract(p); b=b*b*(3.-2.*b);
 return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
}
`;
const sky = `
vec3 dir=normalize(p-cameraPosition);
float h=max(0.,dir.y);
vec2 cloud=dir.xy*vec2(3.,16.)+vec2(time*.013,0.);
float a=noise(cloud)+noise(cloud*2.7)*.34+noise(cloud*6.)*.14;
float west=.5+.5*cos(cameraPosition.x*.04+dir.x*3.);
vec3 c=mix(vec3(.82,.52,.52),vec3(1.,.73,.46),west);
c=mix(c,vec3(.29,.32,.55),smoothstep(.02,.43,h+a*.056));
c=mix(c,vec3(.045,.075,.19),smoothstep(.21,.69,h));
c+=vec3(.11,.06,.045)*(a-.6)+.02*hash(gl_FragCoord.xy);
gl_FragColor=vec4(c,1.);`;
const towers = `
float id=seed.x;
vec2 cell=facade;
vec2 f=fract(cell);
float r=hash(floor(cell)+id*50.);
float level=hash(vec2(floor(cell.y),id));
float reflection=noise(vec2(p.x*.22+p.z*.12,p.y*.03));
vec3 base=mix(vec3(.038,.062,.123),vec3(.165,.173,.264),id);
base+=reflection*vec3(.085,.075,.09)*side;
float pane=step(.13,f.x)*step(.25,f.y)*step(f.y,.91);
vec3 c=base*(.55+.45*pane)*(.6+side*.4);
float warm=hash(vec2(floor(cell.x/4.),id));
float lit=step(.93-level*.26-.05*sin(time*.8+r*18.),r);
vec3 light=mix(vec3(.51,.68,.99),vec3(1.,.61,.28),step(.27,warm));
c+=pane*light*lit*(.35+.84*hash(floor(cell)*2.+id));
c+=vec3(.29,.20,.15)*step(.975,f.y)*side*step(.5,id);
c+=vec3(.78,.32,.14)*step(.962,f.x)*step(.87,id);
c=mix(c,vec3(.53,.43,.53),smoothstep(20.,245.,distance(cameraPosition,p))*.87);
gl_FragColor=vec4(c,1.);`;
const asphalt = `
float x=p.x,z=p.z;
float grain=hash(floor(p.xz*48.));
float v=noise(vec2(x*1.6+grain*.36,z*.051));
vec3 c=vec3(.044,.053,.104)+vec3(.19,.132,.135)*pow(v,3.);
c+=vec3(.12,.115,.10)*step(.964,fract(z/3.5))*step(.54,fract(x*.17));
c+=vec3(.33,.145,.05)*pow(max(0.,cos(x*.393+grain*.25)),20.)*(.25+.75*v);
gl_FragColor=vec4(c,1.);`;
const street = `
float x=p.x;
float z=p.z;
float group=floor(z/3.5);
float d=sign(group+2.5);
float shift=x+d*time*(12.+hash(vec2(group,2.))*14.);
float u=fract(shift/22.+group*.79);
float power=hash(vec2(floor(shift/22.),group));
float y=exp(-abs(coord.y-.61)*5.);
float tail=pow(u,4.+power*13.)*smoothstep(0.,.025,1.-u);
vec3 col=d>0.?vec3(1.,.075,.012):vec3(.66,.83,1.);
float shine=pow(y,4.)*tail+pow(y,5.)*pow(u,2.);
gl_FragColor=vec4(col*(shine*2.3+pow(y,.63)*tail*.7),.84);`;

export function build(canvas,spots,videos,initial) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
  renderer.autoClear=false;
  const town=new T.Scene(), boards=new T.Scene(), composite=new T.Scene();
  const camera=new T.PerspectiveCamera(44,1,.15,470);
  const target=new T.WebGLRenderTarget(1,1);
  const screenCam=new T.OrthographicCamera(-1,1,1,-1,0,2);
  const time={value:0}, pixel={value:new T.Vector2()};
  const resources=new Set();
  function use(o){resources.add(o);return o}
  function add(parent,geo,mat,x=0,y=0,z=0){
    const m=new T.Mesh(use(geo),use(mat));parent.add(m);m.position.set(x,y,z);return m;
  }
  function shader(code,params={}){
    return new T.ShaderMaterial({uniforms:{time},vertexShader:vertex,fragmentShader:
      'uniform float time; varying vec3 p; varying vec2 coord;\n'+noise+'\nvoid main(){'+code+'}',...params});
  }
  const dome=add(town,new T.SphereGeometry(350,32,24),shader(sky,{side:T.BackSide,depthWrite:false}));
  dome.renderOrder=-2;
  const road=add(town,new T.PlaneGeometry(800,230),shader(asphalt),150,0,-66);
  road.rotation.x=-Math.PI/2;
  let seed=90;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const cube=use(new T.BoxGeometry());
  const transform=new T.Object3D();
  const blocks=[], trim=[];
  function box(x,y,z,w,h,d,color){trim.push([x,y,z,w,h,d,color])}
  for(let row=0;row<5;row++){
    for(let x=-210;x<540;){
      const w=7+rand()*15, z=-33-row*34-rand()*12;
      const district=.5+.5*Math.cos((x-78)*.042);
      const h=7+rand()**2*(10+district*26)+row*4;
      blocks.push([x,h/2,z,w,h,7+rand()*10,rand()]);
      box(x,h+.5,z,w*.55,1,6,0x353448);
      if(rand()<.38){
        box(x,h+2,z,.17,4,.17,0x35344b);
        box(x,h+4,z,.33,.32,.33,0xff4630);
      }
      x+=w+2+rand()*8;
    }
  }
  function batch(items,mat,facades=false){
    const geo=use(cube.clone());
    const mesh=use(new T.InstancedMesh(geo,use(mat),items.length));
    const sizes=[];
    items.forEach(([x,y,z,w,h,d,color],i)=>{
      transform.position.set(x,y,z);transform.scale.set(w,h,d);transform.updateMatrix();
      mesh.setMatrixAt(i,transform.matrix);
      if(facades) sizes.push(w,h,d,color);
      else mesh.setColorAt(i,new T.Color(color));
    });
    if(facades) geo.setAttribute('size',new T.InstancedBufferAttribute(new Float32Array(sizes),4));
    town.add(mesh);
  }
  const vary='varying vec3 p; varying vec2 facade,seed; varying float side;';
  // Terraced glass towers above the narrow screen.
  for(const [x,h,w] of [[53,36,9],[61,27,6],[89,30,8],[94,43,5],[275,24,7],[306,31,9]]){
    blocks.push([x,h/2,-30,w,h,7,.91]);
    for(let i=0;i<3;i++) box(x,h+i*.55,-30,w-i*1.1,.55,6-i,0x353c59);
    box(x,h+1.6,-30,w-2,.12,4,0xffcb96);
    box(x,h+3,-30,.12,4,.12,0x373c4b);
    box(x,h+5,-30,.25,.25,.25,0xff4b2b);
  }
  batch(blocks,new T.ShaderMaterial({
    uniforms:{time}, vertexShader:vary+`
    attribute vec4 size;
    void main(){
      p=(instanceMatrix*vec4(position,1.)).xyz;
      side=abs(normal.z);
      facade=uv*vec2(floor(mix(size.z,size.x,side)/1.32),floor(size.y/2.75));
      seed=vec2(size.w,0.);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,fragmentShader:vary+'uniform float time;'+noise+'void main(){'+towers+'}'
  }),true);
  // Raised road with light trails at two elevations.
  function lanes(y,z,count) {
    for(let j=0;j<count;j++){
      const m=add(town,new T.PlaneGeometry(680,1.15),shader(street,{
        blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide
      }),140,y+.55,z+j*3.5);
      m.rotation.x=-.95;
    }
  }
  lanes(0,-18,6);
  for(let x=-90;x<450;x+=16){
    for(const z of [-19,1]){
      const y=z===1?4.6:6.7;
      box(x,y/2,z,.105,y,.105,0x1b1b2a);
      box(x+.4,y,z,.95,.1,.16,0x201e2e);
      box(x+.7,y-.07,z,.64,.08,.15,0xffeac3);
    }
    box(x,.34,2,16,.22,.21,0x464354);
    box(x,.8,2,16,.065,.09,0xaaa0a0);
    for(let n=0;n<16;n+=2)box(x+n,.42,2,.07,.84,.09,0x343546);
  }
  box(145,2.72,-21,640,.66,5,0x282639);
  box(145,3.10,-18.5,640,.06,.1,0x877774);
  for(let x=-150;x<490;x+=18)box(x,1.3,-21,1.2,2.6,2,0x292739);
  lanes(3.1,-21,1);
  // Arch over the viaduct and two illuminated cable fans.
  const spans=[]; const metal=0x282237;
  const neon=0xff9f64;
  function line(a,b,r,material){
    const from=new T.Vector3(...a),to=new T.Vector3(...b);
    const m=new T.Object3D();
    m.position.lerpVectors(from,to,.5);m.lookAt(to);
    m.scale.set(r,r,from.distanceTo(to)+.02); m.updateMatrix(); spans.push([m.matrix,material]);
  }
  for(const x of [126,162]){
    box(x,10,-18, .66,20,.75,0x292335);
    box(x,10,-17.6,.1,20,.1,0xff934b);
    for(let n=1;n<=7;n++)for(const d of [-1,1]){
      line([x,14+n*.78,-18],[x+d*n*2.52,3,-18],.08,n===7?neon:metal);
    }
  }
  const arch=t=>[216+36*Math.sin(t),3+20*Math.cos(t),-17];
  for(let n=-18;n<18;n++){
    const a=arch(n*Math.PI/36),b=arch((n+1)*Math.PI/36);
    line(a,b,.62,metal);
    line([a[0],a[1],-16.6],[b[0],b[1],-16.6],.15,neon);
    if(n%2===0) line(a,[a[0],3,-17],.09,metal);
  }
  const bridge=use(new T.InstancedMesh(cube,use(new T.MeshBasicMaterial()),spans.length));
  spans.forEach(([m,color],i)=>{bridge.setMatrixAt(i,m);bridge.setColorAt(i,new T.Color(color))});
  town.add(bridge);
  batch(trim,new T.MeshBasicMaterial());
  // Luminous halo around each street light.
  const halos=[];
  for(let x=-90;x<450;x+=16)for(const z of [-19,1]) halos.push(x+.7,z===1?4.5:6.6,z);
  const points=use(new T.BufferGeometry());
  points.setAttribute('position',new T.Float32BufferAttribute(halos,3));
  const height={value:500};
  town.add(new T.Points(points,use(new T.ShaderMaterial({
    uniforms:{height},blending:T.AdditiveBlending,transparent:true,depthWrite:false,
    vertexShader:`uniform float height;void main(){vec4 v=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*v;gl_PointSize=clamp(height*5./(-v.z),2.,260.);}`,
    fragmentShader:`void main(){float r=length(gl_PointCoord-.5);
      gl_FragColor=vec4(vec3(1.,.56,.23)*(exp(-r*12.)*.7+exp(-r*56.)*1.7),1.);}`
  }))));
  // Render the moving city at lower resolution, then focus on the LED surfaces.
  add(composite,new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{t:{value:target.texture},pixel},vertexShader:vertex,
    fragmentShader:`varying vec2 coord; uniform sampler2D t;uniform vec2 pixel;
    void main(){
      vec3 c=texture2D(t,coord).rgb*.2;
      for(int i=0;i<8;i++){
        float a=float(i)*.785398;
        c+=texture2D(t,coord+pixel*vec2(cos(a),sin(a))).rgb*.1;
      }
      gl_FragColor=vec4(c*(1.07-.52*dot(coord-.5,coord-.5)),1.);
    }`
  }),0,0,-1);
  boards.add(new T.HemisphereLight(0xffe6da,0x444564,1.8));
  const edge=new T.DirectionalLight(0xffd69a,2.1);
  edge.position.set(-20,25,-5);boards.add(edge);
  const steel=use(new T.MeshStandardMaterial({color:0x414557,metalness:.45,roughness:.48}));
  const dark=use(new T.MeshStandardMaterial({color:0x151524}));
  const silver=use(new T.MeshStandardMaterial({color:0x767589}));
  const loader=new T.TextureLoader();
  const spacing=72;
  let dirty=true;
  const displays=spots.map(([,id,pw,ph,w,y,angle],i)=>{
    const h=w*ph/pw;
    const g=new T.Group();
    g.position.set(i*spacing,y,0);g.rotation.y=angle;boards.add(g);
    function beam(x,y,z,a,b,c,mat=steel){
      const o=add(g,cube,mat,x,y,z);o.scale.set(a,b,c);return o;
    }
    const base=y-h/2;
    const posts=i===3?[-w*.31,w*.31]:[0];
    for(const x of posts){
      const r=i===1?.36:w*.038;
      add(g,new T.CylinderGeometry(r,r*1.1,base-.18,32),steel,x,-y+base/2-.09,-.18);
      for(const dy of [.2,.5,base-.35])add(g,new T.CylinderGeometry(r*1.2,r*1.2,.12,32),dark,x,-y+dy,-.18);
      beam(x,-h/2-.16,-.18,r*4,.24,r*2.7,dark);
    }
    beam(0,0,-.27,w+.26,h+.26,.48,steel);
    beam(0,0,-.035,w+.20,h+.20,.12,dark);
    beam(0,h/2+.134,-.18,w+.32,.035,.67,silver);
    beam(0,-h/2-.17,-.12,w+.24,.08,.54);
    for(let n=-w/2+.23;n<w/2;n+=.52){
      beam(n,-h/2-.24,-.18,.065,.09,.65);
      beam(n,-h/2-.055,.028,.025,.025,.012,silver);
    }
    const tex=use(new T.VideoTexture(videos[i]));tex.colorSpace=T.SRGBColorSpace;
    const poster=use(loader.load(videos[i].poster,()=>{dirty=true}));poster.colorSpace=T.SRGBColorSpace;
    const face=add(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:poster,toneMapped:false}),0,0,.033);
    return {g,face,tex,w,h,y};
  });
  let index=initial,frame=0,last=0,stopped=false,flight=null;
  const aim=new T.Vector3(),eye=new T.Vector3();
  function destination(i){
    const {w,h,y}=displays[i];
    const tan=Math.tan(camera.fov*Math.PI/360);
    const dist=Math.max(w/(2*tan*camera.aspect*(camera.aspect<1?.88:.69)),h/(2*tan*.61));
    const x=i*spacing;
    return {eye:new T.Vector3(x, y-Math.min(dist*.10,2.1),dist),
      aim:new T.Vector3(x,y-(camera.aspect<1?.035:.025)*dist,0)};
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const scale=Math.min(devicePixelRatio,1.75,2100/Math.max(w,h));
    renderer.setPixelRatio(scale);renderer.setSize(w,h,false);
    camera.aspect=w/h;camera.fov=w<h?62:44;camera.updateProjectionMatrix();
    target.setSize(Math.ceil(w*scale*.63),Math.ceil(h*scale*.63));
    height.value=target.height;pixel.value.set(1.45/target.width,1.45/target.height);
    travel(index,true);
  }
  function travel(i,instant){
    index=i; const next=destination(i);
    if(instant){
      flight=null;eye.copy(next.eye);aim.copy(next.aim);
    }else{
      flight={start:performance.now(),from:eye.clone(),look:aim.clone(),...next,
        duration:1450+Math.abs(next.eye.x-eye.x)*2.6};
    }
    dirty=true;
  }
  function draw(now){
    frame=requestAnimationFrame(draw);
    if(!dirty&&!flight&&(stopped||now-last<1000/45))return;
    if(!stopped)time.value+=Math.min(.08,(now-last)/1000);
    last=now;dirty=false;
    if(flight){
      const f=flight, t=Math.max(0,Math.min(1,(now-f.start)/f.duration));
      const u=t*t*t*(10+t*(-15+6*t)),arc=Math.sin(Math.PI*u);
      eye.lerpVectors(f.from,f.eye,u);aim.lerpVectors(f.look,f.aim,u);
      eye.z+=arc*24;eye.y+=arc*9;aim.y+=arc*2;
      if(t>=1)flight=null;
    }
    camera.position.copy(eye);
    camera.lookAt(aim);
    dome.position.copy(eye);
    displays.forEach(({face,tex,g},i)=>{
      g.visible=Math.abs(eye.x-g.position.x)<eye.z*camera.aspect+30;
      face.material.map=videos[i].readyState>=2?tex:face.material.map;
    });
    renderer.setRenderTarget(target);renderer.clear();renderer.render(town,camera);
    renderer.setRenderTarget(null);renderer.clear();renderer.render(composite,screenCam);
    renderer.clearDepth();renderer.render(boards,camera);
  }
  resize();draw(performance.now());
  return {travel,resize,pause(value){stopped=value;dirty=true},dispose(){
    cancelAnimationFrame(frame);target.dispose();
    resources.forEach(o=>o.dispose());renderer.dispose();
  }};
}
