// Free aim. Only the existing homing glove follows a car after launch.
const pointer=new T.Vector2(0,.10), missiles=[], cast=new T.Raycaster(), reticle=SERVER?null:$('aim');
let zoom=false, muzzle=0, confirmHit=0, warning=0, nextVolley=6, threat=null;
const missileTint={0:0xff9c23,5:0xff422f,6:0x35e4ff,7:0xfa39cf};
const tint=k=>'#'+missileTint[k].toString(16).padStart(6,'0');
const live=()=>state==='play' && count<=0;
const carCentre=c=>frame(c.s).at(c.x,c.h+.61*c.scale);
function pointMouse(e){
  pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);
  reticle.style.left=e.clientX+'px';reticle.style.top=e.clientY+'px'
}
if(!SERVER){
addEventListener('pointermove',pointMouse);
renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());
renderer.domElement.addEventListener('mousedown',e=>{
  if(!live())return;
  pointMouse(e);
  if(e.button===2)zoom=true;
  if(e.button===0){
    let c=player;
    if(c.stun||c.cannon)return;
    if(!c.ammo){sound(92,.14,63,'square',.03);say('装填中 · '+c.reload.toFixed(1)+' 秒');return}
    let aim=aimPoint();
    if(lan.racing)lan.input('fire',aim.point.toArray());else shoot(c,aim.point)
  }
});
addEventListener('mouseup',e=>{if(e.button===2)zoom=false});
addEventListener('blur',()=>zoom=false);
}
function clearWeapons(){
  missiles.forEach(m=>scene.remove(m.g));missiles.length=0;
  warning=muzzle=confirmHit=0;threat=null;nextVolley=6;zoom=false
}
function targetBox(o,isCar){
  let {at,r,u,f}=frame(o.s),s=isCar?o.scale:1,high=o.kind==='wall'?1.62:.77;
  const h=isCar?.64*s:high,w=isCar?.82*s:.88,d=isCar?1.5*s:.83;
  const mid=at(o.x,h+(o.h||0)),half=new V(w,h,d);
  let inv=new T.Matrix4().makeBasis(r,u,f.negate()).setPosition(mid).invert();
  return {mid,inv,box:new T.Box3(half.clone().negate(),half)}
}
function boxDistance(ray,obj){
  const local=ray.clone().applyMatrix4(obj.inv);
  const p=local.intersectBox(obj.box,new V());
  return p?p.distanceTo(local.origin):Infinity
}
const shootable=a=>!a.wait&&(a.kind==='wall'||a.kind==='block');
function roadDistance(ray,limit){
  cast.ray.copy(ray);cast.near=.03;cast.far=limit;
  const result=cast.intersectObject(roadSurface,false);
  return result[0]?.distance??limit
}
function aimPoint(){
  const ray=new T.Ray(cam.position.clone(),new V(pointer.x,pointer.y,.5).unproject(cam).sub(cam.position).normalize());
  let length=roadDistance(ray,156),target=null;
  function consider(o,car){
    const ds=inView(o.s);if(ds<.1||ds>156)return;
    const d=boxDistance(ray,targetBox(o,car));
    if(d<length){length=d;target=o}
  }
  for(let c of cars)if(!c.finish&&c!==player)consider(c,true);
  for(let a of objects)if(shootable(a))consider(a,false);
  // Use the actual cursor ray. Converge at the selected depth to account for the chase camera.
  let pt=ray.at(length,new V());
  if(!target&&length<10)pt=ray.at(10,new V());
  if(target&&target.id!==undefined)pt.y=max(pt.y,carCentre(target).y);
  return {point:pt,target}
}
const firePaint=Object.fromEntries(Object.keys(missileTint).map(k=>[k,glow(missileTint[k])]));
const hotPaint=glow(0xfff3c2);
function missileModel(origin,direction,type){
  const g=group(scene),paint=firePaint[type];
  g.position.copy(origin);g.quaternion.setFromUnitVectors(new V(0,1,0),direction);
  tube(g,0,0,0,.148,.83,ink,9);
  tube(g,0,.18,0,.155,.19,ivory,9);
  mesh(g,geometry('tip',()=>new T.ConeGeometry(.172,.46,10)),paint,0,.64,0);
  for(let i of [0,PI/2])box(g,0,-.3,0,.63,.21,.071,paint).rotation.y=i;
  let tail=mesh(g,geometry('trail',()=>new T.ConeGeometry(.23,4.3,8)),paint,0,-2.53,0);
  ring(g,0,-.48,0,.19,.036,hotPaint).rotation.x=PI/2;
  tail.rotation.z=PI;
  tube(g,0,-2,0,.086,3.26,hotPaint,8);
  return g
}
function fireOne(c,origin,direction,type){
  const g=missileModel(origin,direction,type);
  const ray=new T.Ray(origin.clone(),direction);
  missiles.push({g,ray,type,owner:c,s:c.s,remaining:roadDistance(ray,153),speed:150+c.speed*.66})
}
function shoot(c,point){
  const origin=frame(c.s).at(c.x,c.h+1.06*c.scale);
  const dir=point.clone().sub(origin).normalize();
  if(c.ammo===3)c.reload=4.5;
  c.ammo--;c.cannon=.38;
  const type=c.rounds>0?c.payload:0;
  for(let angle of type===5?[-.082,0,.082]:[0]){
    fireOne(c,origin,dir.clone().applyAxisAngle(new V(0,1,0),angle),type)
  }
  if(c.rounds>0){c.rounds--;if(!c.rounds)c.payload=0}
  if(c===player){
    muzzle=.16;sound(670,.21,67,'sawtooth',.071);sound(185,.31,34,'triangle',.16);updateHUD()
  }else sound(280,.16,65,'triangle',.054)
}
function detonate(m,object){
  const p=m.g.position,range=m.type===7?5.4:m.type===6?2.35:1.72;
  let connected=false;
  for(let c of cars){
    if(c===m.owner||c.finish||c!==object&&carCentre(c).distanceTo(p)>range+.38)continue;
    if(c.immune>0||c.shield||c.ram||large(c)&&!large(m.owner)){
      note(m.owner,'对手挡住了！');
      continue
    }
    hit(c,m.owner,m.type===6?4.5:8.5);
    if(m.type===6){c.freeze=2;note(c,'冰冻减速！')}
    m.owner.frags++;connected=true;
    note(m.owner,(m.type===6?'冰冻命中 · ':'命中！')+c.name)
  }
  for(let a of objects){
    if(shootable(a)&&(a===object||a.g.position.distanceTo(p)<range)){
      smash(a,m.owner);connected=true
    }
  }
  if(m.owner===player&&connected)confirmHit=.33;
  if(SERVER)events.push(['burst',p.toArray(),m.type,range,connected?m.owner.slot:-1]);
  else burst(p,m.type,range);
  scene.remove(m.g)
}
function burst(p,type,range){
  if(p.distanceTo(player.o.position)<70){
    boom(p,type===7?36:17,missileTint[type]);
    const ball=mesh(scene,geometry('burst',()=>new T.IcosahedronGeometry(1,1)),
      new T.MeshBasicMaterial({color:missileTint[type],transparent:true,opacity:.55,depthWrite:false,wireframe:true}));
    ball.position.copy(p);effects.push({o:ball,r:range,t:0});
    sound(141,.24,29,'square',.048)
  }
}
function updateArsenal(dt){
  confirmHit=max(0,confirmHit-dt);muzzle=max(0,muzzle-dt);
  // Telegraph the selected lane before AI fire. There is time to dodge or jump.
  nextVolley-=dt;
  if(nextVolley<=0&&!threat){
    const target=SERVER?cars.filter(b=>b.control&&!b.finish).sort((a,b)=>b.s-a.s)[0]:player;
    let c=target&&cars.find(b=>b!==player&&!b.control&&!b.finish&&b.ammo&&!b.stun&&delta(target.s,b.s)>8&&delta(target.s,b.s)<40&&abs(frame(b.s).bend)<.019);
    if(c){
      threat={owner:c,target,x:target.x};warning=hard?.56:.89;
      sound(840,.14,1070,'sine',.065)
    }
  }
  if(threat&&(warning-=dt)<=0){
    let {owner:c,target}=threat,d=delta(target.s,c.s);
    if(c.ammo>0&&!c.cannon&&!c.finish&&!c.stun&&d>3&&d<56)shoot(c,frame(target.s+d*target.speed/140).at(threat.x,.72));
    nextVolley=hard?4.6:8.4;threat=null
  }
  if(!missiles.length)return;
  const boxes=[];
  for(let c of cars)if(!c.finish)boxes.push([c,targetBox(c,true)]);
  for(let a of objects)if(shootable(a)&&missiles.some(m=>a.g.position.distanceToSquared(m.g.position)<32))boxes.push([a,targetBox(a,false)]);
  for(let i=missiles.length-1;i>=0;i--){
    let m=missiles[i],advance=min(m.remaining,m.speed*dt),contact=null;
    for(let [o,box] of boxes){
      if(o===m.owner||o.wait||box.mid.distanceToSquared(m.g.position)>55)continue;
      const distance=boxDistance(m.ray,box);
      if(distance<advance){contact=o;advance=distance}
    }
    m.g.position.addScaledVector(m.ray.direction,advance);m.ray.origin.copy(m.g.position);m.remaining-=advance;
    if(contact||m.remaining<.001){
      detonate(m,contact);missiles.splice(i,1)
    }
  }
}
let ammoState='';
function drawAim(){
  const visible=live();
  document.body.classList.toggle('armed',visible);
  $('aim').hidden=!visible;
  if(!visible)return;
  const c=player;
  reticle.className=(zoom?'zoom ':'')+(confirmHit?'hit ':aimPoint().target?'target ':'')+(c.ammo?'':'empty');
  $('alert').textContent=threat?'导弹来袭！ 换线躲避':'';
  const key=[c.payload,c.rounds,c.ammo,c.reload.toFixed(1)].join('/');
  if(key===ammoState)return;
  ammoState=key;
  $('ammo').style.setProperty('--tip',tint(c.payload));
  $('ammo').innerHTML='<strong>'+(c.rounds?balls[c.payload][0]+' × '+c.rounds:'直射导弹')+'</strong><div>'+
    [0,1,2].map(i=>'<i class="'+(i<c.ammo?'full':'')+'"></i>').join('')+'</div><small>'+
    (c.ammo===3?'左键发射　右键精瞄':c.reload.toFixed(1)+' s 补弹')+'</small>'
}