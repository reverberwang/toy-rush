const SERVER=false,$=id=>document.getElementById(id);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(57,innerWidth/innerHeight,.09,520);
scene.background=new T.Color(0xffedd2);scene.fog=new T.FogExp2(0xfff2df,.00465);
const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
$('stage').append(renderer.domElement);
function resize(){
  renderer.setPixelRatio(min(devicePixelRatio,1.5,2000/innerWidth));
  renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();
  document.body.style.setProperty('--u',min(innerWidth/1440,innerHeight/810)+'px');
}
addEventListener('resize',resize);resize();
const sun=new T.DirectionalLight(0xffedd3,2.05);sun.position.set(-95,182,-67);
sun.castShadow=true; Object.assign(sun.shadow.camera,{left:-190,right:190,top:192,bottom:-192,near:2,far:448});
sun.shadow.mapSize.set(4096,4096);sun.shadow.bias=-.00026;sun.shadow.normalBias=.044;
scene.add(sun,new T.HemisphereLight(0xfff9ea,0xf5c9b8,1.88));
const fill=new T.DirectionalLight(0xd6eaff,1.04);fill.position.set(58,47,50);scene.add(fill);
let world;
const shapes=new Map(), colors=new Map();
function geometry(id,fn){if(!shapes.has(id))shapes.set(id,fn());return shapes.get(id)}
function mat(c){
  if(typeof c!='number')return c;
  if(!colors.has(c))colors.set(c,new T.MeshStandardMaterial({color:c,roughness:.54,metalness:.045}));
  return colors.get(c)
}
function mesh(p,g,c,x=0,y=0,z=0){
  const o=new T.Mesh(g,mat(c));o.position.set(x,y,z);o.castShadow=p===world;o.receiveShadow=true;p.add(o);return o
}
function group(p,x=0,y=0,z=0){let o=new T.Group();p.add(o);o.position.set(x,y,z);return o}
function rounded(w,h,d,r){
  const g=new T.BoxGeometry(w,h,d,5,5,5), a=g.attributes.position,n=g.attributes.normal;
  const inner=[w/2-r,h/2-r,d/2-r], v=new V(),q=new V();
  for(let i=0;i<a.count;i++){
    v.fromBufferAttribute(a,i);
    for(let j=0;j<3;j++){
      const s=v.getComponent(j),e=inner[j];
      v.setComponent(j,sign(s)*(e+r*max(0,(abs(s)/(e+r)-.21)/.79)));
      q.setComponent(j,sign(s)*e);
    }
    v.sub(q).normalize();n.setXYZ(i,v.x,v.y,v.z);v.multiplyScalar(r).add(q);a.setXYZ(i,v.x,v.y,v.z)
  }
  return g
}
function box(p,x,y,z,w,h,d,c,r=0){
  let g=r?geometry([w,h,d,r].join(),()=>rounded(w,h,d,min(r,w*.49,h*.49,d*.49))):geometry('box',()=>new T.BoxGeometry());
  let o=mesh(p,g,c,x,y,z);if(!r)o.scale.set(w,h,d);return o
}
function sphere(p,x,y,z,w,h,d,c){
  let o=mesh(p,geometry('ball',()=>new T.SphereGeometry(1,24,14)),c,x,y,z);o.scale.set(w,h,d);return o
}
function tube(p,x,y,z,r,h,c,n=20){
  let o=mesh(p,geometry('rod'+n,()=>new T.CylinderGeometry(1,1,1,n)),c,x,y,z);o.scale.set(r,h,r);return o
}
function ring(p,x,y,z,r,width,c){
  return mesh(p,geometry('ring'+[r,width],()=>new T.TorusGeometry(r,width,9,44)),c,x,y,z)
}
function canvasMat(w,h,paint,light=false){
  let el=document.createElement('canvas');el.width=w;el.height=h;paint(el.getContext('2d'),w,h);
  let map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return new (light?T.MeshBasicMaterial:T.MeshLambertMaterial)({map,side:T.DoubleSide,transparent:true,alphaTest:.05})
}
function label(p,text,x,y,z,w,h,fg='#ffffff',bg='',scale=.7){
  const m=canvasMat(1024,256,(ctx,W,H)=>{
    if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,W,H)}
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=fg;ctx.font='italic 1000 '+(H*scale)+'px Arial,Microsoft YaHei';
    ctx.fillText(text,W/2,H*.54,W*.95)
  });
  return mesh(p,new T.PlaneGeometry(w,h),m,x,y,z)
}
function fixed(s,x=0,y=0){return place(group(world),s,x,y)}
const soft=canvasMat(128,128,(ctx,w,h)=>{
  let g=ctx.createRadialGradient(64,64,15,64,64,63);g.addColorStop(0,'#35172f9e');g.addColorStop(1,'#35172f00');ctx.fillStyle=g;ctx.fillRect(0,0,w,h)
},true);soft.depthWrite=false;
function shadow(p,w,d){
  let o=mesh(p,geometry('shadow',()=>new T.PlaneGeometry()),soft);
  o.rotation.x=-PI/2;o.scale.set(w,d,1);o.renderOrder=1;return o
}
let roadSurface;
function ribbon(){
  const path=Array.from({length:1881},(_,i)=>frame(i*L/1880));
  function lane(x,y,X,Y,c){
    const g=laneGeometry(path,x,y,X,Y);
    mat(c).side=T.DoubleSide;let strip=mesh(world,g,c);if(!roadSurface)roadSurface=strip
  }
  lane(-half,0,half,0,maps[course].road);lane(-half,-.57,half,-.57,maps[course].rail);
  for(let side of [-1,1]){
    lane(side*half,-.57,side*half,.42,maps[course].rail);
    lane(side*(half-.22),.42,side*half,.42,yellow);
    lane(side*(half-.22),.42,side*(half-.22),0,maps[course].rail);
    lane(side*4.9,.017,side*5.06,.017,ivory);
  }
  for(let i=0;i<round(L/1.65);i++){
    let s=i*L/round(L/1.65),o=fixed(s);
    for(let a of [-1,1]){
      if(i%2===0)box(o,a*5.48,.275,0,.28,.37,1.55,ivory);
      if(i%2===0)box(o,a*1.68,.021,0,.102,.018,1.24,[0xffbe64,0xffe5ee,0x73f5ff][course]);
      if(i%13===0)for(let t=0;t<3;t++)box(o,a*4.48,.028,t*.53,.46,.03,.24,ivory).rotation.y=a*.54;
      if(i%7===0)box(o,a*5.61,.03,0,.44,.97,.29,blue,.07);
    }
    if(i%7===0){
      let m=frame(s);box(o,0,-.37,0,11.54,.56,.33,maps[course].rail);
      if(abs(m.p.x)<11 && abs(m.p.z-(course===2?4:9))<23 && m.p.y>9)continue;
      for(let a of [-1,1]){
        let v=m.at(a*4.03,-.45);
        for(let j=0;j<v.y;j+=1.8)box(world,v.x,j+min(.895,(v.y-j)/2),v.z,1.62,min(1.79,v.y-j),1.62,swatches[(floor(j/1.8)+i)%7],.085)
      }
    }
  }
  for(let i=0;i<2;i++)for(let j=0;j<20;j++)box(fixed(.5*i),-4.75+j*.5,.035,0,.51,.018,.515,(j+i)%2?ink:ivory);
  // Tall split-colour gates add parallax and mark the fast sections.
  for(let m of maps[course].gates){
    let entry=fixed(m),shade=course===1?(m%2?pink:0x20c2b2):course===2?(m%2?0x8d53f2:0x1672e1):m%2?teal:blue;
    for(let side of [-1,1]){
      box(entry,side*5.83,2.72,0,.68,5.91,.84,shade,.14);
      for(let h=0;h<5;h++)box(entry,side*5.83,h+.98,0,.7,.4,.865,ivory);
      box(entry,side*5.13,5.43,0,2.72,.71,.8,shade,.11).rotation.z=side*-.77
    }
    box(entry,0,6.16,0,8.93,.68,.8,shade,.1);
    for(let a of [-1,1])for(let j=0;j<3;j++)box(entry,a*(1.34+j*.95),6.16,.43,.47,.63,.09,yellow).rotation.z=a*-.4
  }
  let gate=fixed(0);
  for(let a of [-1,1]){
    tube(gate,a*5.28,3,0,.24,6,blue);
    for(let i=0;i<5;i++)tube(gate,a*5.28,.54+i*1.14,0,.255,.52,ivory);
    sphere(gate,a*5.28,6,0,.39,.4,.4,yellow);
  }
  box(gate,0,5.63,0,10.59,1.7,.53,ink,.2);
  label(gate,'TOY  RUSH',0,5.66,.275,6.4,1.7,'#ffea60');
  for(let a of [-1,1])for(let j=0;j<4;j++)for(let k=0;k<3;k++)if((j+k)%2===0)box(gate,a*(3.6+.4*j),5.63+(k-1)*.4,.286,.4,.4,.018,ivory);
  for(let i=0;i<80;i++){
    const s=i*L/80,k=frame(s).bend;
    if(abs(k)<.025)continue;
    let o=fixed(s,-Math.sign(k)*5.4,.42);o.rotation.y-=sign(k)*.82;
    box(o,0,.86,0,3.04,1.56,.21,ink,.1);
    for(let j=-1;j<=1;j++)for(let h of [-1,1])box(o,j*.79,.86+h*.23,.135,.72,.19,.09,yellow).rotation.z=-h*sign(k)*.72
  }
}