// A separate turntable scene uses the same six mesh objects as the race.
const showroom=new T.Scene(),turntable=group(showroom);
const spot=new T.DirectionalLight(0xfff5ec,2.8),rim=new T.DirectionalLight(0xb4faff,2.2);
spot.position.set(4,7,-4);rim.position.set(-3,2,4);
showroom.add(spot,rim,new T.HemisphereLight(0xffffff,0xd3c2fb,1.95));
const pad=group(showroom);
tube(pad,0,-.29,0,3.18,.38,ink,100);
tube(pad,0,-.16,0,3.197,.084,yellow,100);
tube(pad,0,-.06,0,3.19,.115,ivory,100);
const markings=canvasMat(1024,1024,(ctx,w,h)=>{
  ctx.translate(w/2,h/2);ctx.strokeStyle='#192c52';ctx.lineWidth=11;
  for(let r of [492,430]){ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.stroke()}
  for(let i=0;i<80;i++){
    ctx.fillStyle=i%2?'#14284a':'#fff7da';ctx.fillRect(-19,435,38,25);
    ctx.fillStyle=i%2?'#fff7da':'#14284a';ctx.fillRect(-19,460,38,25);
    ctx.rotate(TAU/80)
  }
  ctx.fillStyle='#ffd339';ctx.beginPath();ctx.arc(0,0,423,0,TAU);ctx.fill();
  ctx.strokeStyle='#fff1a1';ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,0,384,0,TAU);ctx.stroke()
},true);
mesh(pad,new T.PlaneGeometry(6.42,6.42),markings,0,.005,0).rotation.x=-PI/2;
const contact=shadow(turntable,3.58,5.6);contact.position.y=.023;contact.renderOrder=3;
const accent=shadow(turntable,2.59,5.04);accent.position.y=.026;accent.renderOrder=4;
let yaw=-.843,dragX=null,idle=0;
$('drag').onpointerdown=e=>{dragX=e.clientX;$('drag').setPointerCapture(e.pointerId)};
$('drag').onpointermove=e=>{
  if(dragX===null)return;
  yaw-=(e.clientX-dragX)*.012;dragX=e.clientX;idle=5
};
$('drag').onlostpointercapture=()=>dragX=null;
function garage(dt){
  menuClock+=dt;idle-=dt;
  if(dragX===null&&idle<0)yaw=mix(yaw,-.83+sin(menuClock*.5)*.24,1-exp(-dt*2));
  turntable.rotation.y=yaw;
  cam.position.set(0,3.73,-8.35);cam.lookAt(0,-.295,0);
  cam.fov=2*Math.atan(3.83/9.13*max(1,1.77778/cam.aspect))*180/PI;
  shiftLens(188,-31);renderer.render(showroom,cam)
}
function readout(i){
  const [make,model,skill,hint,paint,speed,handling,cool]=specs[i];
  $('series').textContent=make+'   /   0'+(i+1);
  $('model').textContent=model;
  $('skillname').textContent=skill;$('skilldesc').textContent=hint;

  $('stats').innerHTML=[['Speed',round(speed*5.2),.55+(speed-37)*.09],['Handling',handling.toFixed(1),handling/12],['Cooldown',cool+' s',6/cool]]
    .map(([name,value,pct])=>'<div><b>'+name+'</b><div><i style="width:'+round(pct*100)+'%"></i></div><strong>'+value+'</strong></div>').join('')
}
function setCourse(i){
  course=(i+maps.length)%maps.length;
  document.querySelectorAll('.route').forEach((el,k)=>el.setAttribute('aria-pressed',k===course));
  document.body.dataset.track=course;
  if(state==='tracks')preparePreview();
  sound(540,.08,750)
}
function routeCard(m,i){
  const path=m.path.getSpacedPoints(160);
  const outline=path.map(p=>round(p.x)+','+round(p.z)).join(' ');
  const card=document.createElement('button');card.className='route';
  card.innerHTML='<svg viewBox="-177 -140 354 280" aria-hidden="true"><polyline points="'+outline+'" stroke="#142442" stroke-width="31" fill="none"/><polyline points="'+outline+'" stroke="#fff" stroke-width="13" fill="none"/><circle cx="'+path[0].x+'" cy="'+path[0].z+'" r="19" fill="#ffdc20" stroke="#142442" stroke-width="7"/></svg>'+
    '<div><small>'+m.title+'</small><b>'+m.name+'</b><span>'+round(m.path.getLength())+' m / lap</span></div>';
  card.onclick=()=>setCourse(i);$('routes').append(card)
}
// Offsets in the same 1440 x 810 design frame as the HTML controls.
function shiftLens(x,y){
  const unit=min(innerWidth/1440,innerHeight/810);
  cam.updateProjectionMatrix();
  cam.projectionMatrix.elements[8]-=2*x*unit/innerWidth;
  cam.projectionMatrix.elements[9]+=2*y*unit/innerHeight;
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
}
function preparePreview(){
  loadCourse();
  menuClock=0;
  fleet.forEach(c=>{
    scene.add(c.o);c.o.visible=c.shade.visible=c.jets.visible=c.bubble.visible=false
  });
  for(const a of objects){
    a.g.visible=state==='tracks'&&a.s>37;
    if(a.sign)a.sign.visible=a.g.visible
  }
  for(const p of picks)p.g.visible=false;
  $('lineup').textContent=specs[chosen][1]+'  /  3 laps  /  1 vs 3 AI'
}
function pose(c,s,x,size,angle=0){
  c.o.visible=c.shade.visible=true;
  place(c.o,s,x,.046);c.o.scale.setScalar(size);c.o.rotateY(angle);
  place(c.shade,s,x,.034);c.shade.scale.set(3.61*size,6.1*size,1);
  c.shade.rotateY(angle);c.shade.rotateX(-PI/2)
}
function preview(dt){
  menuClock+=dt;
  const t=menuClock,ratio=max(1,1.77778/cam.aspect);
  if(state==='home'){
    const s=104+sin(t*.37)*2,q=frame(s);
    pose(fleet[0],s,.52,.90,PI-.08);
    pose(fleet[2],s+4.7+sin(t*.71)*.5,-3.55,.80,PI+.08);
    pose(fleet[3],s+5.3+sin(t*.87)*.46,.62,.76,PI-.08);
    cam.position.copy(q.at(3.15+sin(t*.45)*.135,2.08+.08*sin(t*.6))).addScaledVector(q.f,-4.55);
    cam.lookAt(q.at(.52,.64));cam.rotateZ(-.075);
    cam.fov=2*Math.atan(.403*ratio)*180/PI;
    shiftLens(291,60)
  }else{
    const s=21+sin(t*.36)*3,q=frame(s);
    pose(player,s,0,chosen===4?.70:.77);
    cam.position.copy(q.at(2.61+sin(t*.43)*.54,2.26)).addScaledVector(q.f,-5.15);
    cam.lookAt(frame(s+5.8).at(-.44,1.14));
    cam.fov=2*Math.atan(.46*ratio)*180/PI;
    shiftLens(222,-35)
  }
  renderer.render(scene,cam)
}