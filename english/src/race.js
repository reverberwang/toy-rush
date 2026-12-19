let hard=false;
const balls=[
  ['Nitro','ϟ',0x00dcff,'Toggle with E. Four seconds of fuel.'],
  ['Giant','↑',0xff4e84,'Flatten rivals for 6 seconds.'],
  ['Shield','⬡',0x12d59d,'Block incoming hits for 6 seconds.'],
  ['Homing Fist','✦',0xff6422,'Chase a rival and punch them skyward.'],
  ['Gum Trap','●',0x9b5cff,'Drop sticky gum behind you.'],
  ['Triple Shot','≋',0xfc3543,'Load two spreads of three missiles.'],
  ['Frost Shot','❄',0x2875ff,'Two shots. Each hit slows a rival for 2s.'],
  ['Blast Shot','◎',0xe037bb,'Load two explosive rounds.'],
  ['Magnet','✚',0x639b0e,'Grab pickups across lanes for 6 seconds.']
];
let state='load',chosen=0,player,cars=[],picks=[],objects=[],blobs=[],rockets=[],effects=[],elapsed=0,clock=0,count=0,notice=0,lastTick=0,muted=false,wide=false;
const ranks=['You','Pudding','Tiger','Ace'],keys={}, glow=c=>new T.MeshBasicMaterial({color:c});
let audio;
function sound(f,t=.15,end=f,type='sine',vol=.11){
  if(muted||!audio)return;
  let osc=audio.createOscillator(),g=audio.createGain(),now=audio.currentTime;
  osc.frequency.setValueAtTime(f,now);osc.frequency.exponentialRampToValueAtTime(end,now+t);osc.type=type;
  g.gain.setValueAtTime(vol,now);g.gain.exponentialRampToValueAtTime(.0001,now+t);
  osc.connect(g).connect(audio.destination);osc.start();osc.stop(now+t+.01)
}
function say(text){$('notice').textContent=text;notice=1.3}
function note(c,t){if(SERVER&&c.control)events.push(["note",c.slot,t]);if(c===player)say(t)}
function icon(i){
  return canvasMat(128,128,(ctx,w,h)=>{
    ctx.fillStyle='#'+balls[i][2].toString(16).padStart(6,'0');ctx.strokeStyle='white';ctx.lineWidth=7;ctx.beginPath();ctx.arc(64,64,58,0,TAU);ctx.fill();ctx.stroke();
    ctx.font='1000 78px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='white';ctx.fillText(balls[i][1],64,64)
  },true)
}
const icons=balls.map((b,i)=>icon(i));
function stages(){
  const rows=[21,26,23][course];
  for(let j=0;j<rows;j++)for(let lane=-1;lane<=1;lane++){
    let s=13+j*L/rows,kind=j===0?[5,0,6][lane+1]:(j*4+lane+9+course*2)%9;
    let g=place(group(root),s,lane*3.25,1.16);
    sphere(g,0,0,0,.62,.62,.62,new T.MeshStandardMaterial({color:balls[kind][2],emissive:balls[kind][2],emissiveIntensity:.4,roughness:.17}));
    let disc=mesh(g,geometry('plane',()=>new T.PlaneGeometry()),icons[kind]);disc.scale.setScalar(1.23);
    let halo=ring(g,0,0,0,.78,.024,glow(0xffffff));
    picks.push({s,x:lane*3.25,kind,g,disc,halo,wait:0})
  }
  function hazard(kind,f,x,c){
    const s=f*L,g=place(group(root),s,x,.035);
    if(kind==='block'||kind==='wall'){
      let h=kind==='wall'?2.86:1.28;
      box(g,0,h/2,0,1.51,h,1.41,c,.12);
      for(let j of [-1,1])tube(g,j*.37,h,0,.23,.31,c);
      box(g,0,h*.53,.72,1.12,.45,.044,ivory,.05);
      for(let j of [-1,1])box(g,j*.23,h*.53,.76,.38,.13,.046,red).rotation.z=j*.67;
    }else if(kind==='swing'){
      box(g,0,4,0,.23,7.89,.23,ink);sphere(g,0,.81,0,1.11,1.11,1.11,purple);
      tube(g,0,.81,0,1.12,.38,yellow)
    }else if(kind==='pad'){
      box(g,0,.035,0,2.7,.072,4.4,teal,.07);
      for(let j=-1;j<=1;j++)for(let side of [-1,1])box(g,side*.48,.11,1.16*j,1.23,.04,.3,ivory).rotation.y=-side*.58
    }else if(kind==='tunnel'){
      for(let a of [-1,1])box(g,a*1.61,1.02,0,.19,2.04,5.1,wood);
      box(g,0,2.17,0,3.54,.39,5.13,wood);
      box(g,0,2.54,0,3.54,.78,.19,ink);
      label(g,'MINI',0,2.56,.14,2.8,.91,'#ffed73')
    }
    objects.push({kind,s,x,g,c,wait:0});
  }
  const walls=[[.098,.35,.58,.88],[.134,.31,.475,.669,.832],[.076,.277,.464,.728,.904]][course];
  const tunnels=[[.21,.48,.71],[.212,.531,.758],[.139,.368,.809]][course];
  const swings=[[.154,.331,.562,.645,.785,.956],[.065,.183,.366,.427,.618,.713,.868,.945],[.115,.229,.332,.437,.695,.785,.957]][course];
  const ramps=[[[.084,-2.68],[.26,2.68],[.534,2.68],[.737,-2.68],[.922,2.68]],
    [[.091,2.7],[.253,-2.7],[.395,2.7],[.56,-2.7],[.792,2.7],[.91,-2.7]],
    [[.042,-2.7],[.181,2.7],[.314,-2.7],[.411,2.7],[.508,0],[.572,-2.7],[.636,2.7],[.752,0],[.855,-2.7]]][course];
  const pads=[[[.027,2.7],[.062,-2.7],[.18,-2.82],[.294,2.75],[.391,2.7],[.423,-2.8],[.502,1.8],[.602,2.82],[.759,-2.7],[.814,-2.5]],
    [[.029,2.7],[.11,-2.7],[.164,2.7],[.237,-2.7],[.29,2.7],[.349,0],[.452,-2.7],[.591,2.7],[.645,0],[.74,2.7],[.812,-2.7],[.895,-2.7]],
    [[.024,-2.7],[.097,2.7],[.167,2.7],[.205,-2.7],[.26,2.7],[.302,-2.7],[.395,2.7],[.492,0],[.557,-2.7],[.62,2.7],[.669,0],[.741,0],[.836,-2.7],[.933,2.7]]][course];
  const reserved=[...walls,...tunnels,...swings,...ramps.map(r=>r[0]),...pads.map(r=>r[0])];
  for(let i=0;i<46;i++){
    let f=.041+i*.0204+course*.004;
    if(reserved.some(a=>abs(a-f)<.009))continue;
    for(let j=0;j<(i%3===0?3:2);j++)hazard('block',f,(i%2?1:-1)*(4.14-1.54*j),swatches[(i+j)%7])
  }
  for(let f of walls){
    for(let x of [-.78,.78])hazard('wall',f,x,yellow);
    hazard('pad',f+.0042,0,teal);
    const o=place(group(root),f*L,0,3.95);objects[objects.length-2].sign=o;box(o,0,0,0,4.65,.97,.28,ink,.12);
    label(o,'BREAK !',0,.01,.16,4.18,1,'#ffeb41')
  }
  for(let f of tunnels){hazard('tunnel',f,-2.76,wood);hazard('pad',f+.0013,-2.76,teal)}
  for(let [f,x] of ramps){
    let s=f*L,g=place(group(root),s,x,.045);
    let deck=box(g,0,.46,0,3.69,.16,3.87,yellow,.08);deck.rotation.x=.237;
    for(let j of [-1,0,1])for(let h of [-1,1]){
      const tri=box(g,.53*h,.587-j*.243,j,1.38,.069,.31,red);
      tri.rotation.order='XYZ';tri.rotation.x=.237;tri.rotation.y=-h*.59
    }
    box(g,0,.5,-1.81,3.69,.96,.16,red);
    objects.push({kind:'ramp',g,s,x,wait:0})
  }
  for(let f of swings)hazard('swing',f,0,purple);
  for(let [f,x] of pads)hazard('pad',f,x,teal)
}
const bits=Array.from({length:110},(_,j)=>{
  let o=mesh(scene,geometry('chip',()=>new T.BoxGeometry()),swatches[j%7]);o.visible=false;return {o,v:new V(),ttl:0}
});
let cursor=0;
function boom(p,n,color=0){
  if(SERVER)return events.push(["boom",p.toArray(),n,color]);
  for(let j=0;j<n;j++){
    let d=bits[cursor++%bits.length];d.o.position.copy(p);d.o.visible=true;
    d.o.material=mat(color&&j%3?color:swatches[j%7]);d.o.scale.set(rand(.14,.54),rand(.13,.49),rand(.14,.55));
    d.v.set(rand(-6,6),rand(3,11),rand(-6,6));d.ttl=rand(.39,.96)
  }
}
function wave(c,r,color){
  if(SERVER)return events.push(["wave",c.slot,r,color]);
  const o=place(mesh(scene,geometry('pulse',()=>new T.RingGeometry(.92,1,64)),new T.MeshBasicMaterial({color,transparent:true,side:T.DoubleSide,depthWrite:false})),c.s,c.x,.27);
  o.rotateX(-PI/2);effects.push({o,r,t:0});
}
function smash(a,c){
  a.g.visible=false;a.wait=a.kind==='wall'?Infinity:8;
  if(a.kind==='wall'){
    for(let part of objects)if(part.kind==='wall'&&part.s===a.s){
      part.g.visible=false;part.wait=Infinity;if(part.sign)part.sign.visible=false
    }
  }
  boom(a.g.position,14,a.c);if(c===player){c.hits++;sound(185,.18,31,'sawtooth',.06)}
}
const large=c=>c.big>0, powered=c=>c.ram>0||large(c);
function hit(c,source,force){
  if(c.immune>0||c.shield>0||c.ram>0||c.finish||large(c)&&!large(source))return;
  c.vx=sign(c.x-source.x||rand(-1,1))*force*1.14;
  c.up=force;c.stun=.57;c.immune=1.18;c.speed*=.61;
  if(SERVER){note(c,'Knocked airborne!');note(source,'Launched '+c.name)}
  if(c===player){say('Knocked airborne!');sound(470,.41,67,'triangle')}
  else if(source===player){say('Launched '+c.name);source.hits++;sound(260,.29,892)}
  boom(c.o.position,11)
}
function pulse(c,r){
  wave(c,r,0x4cffff);
  for(let b of cars)if(b!==c&&Math.hypot(delta(c.s,b.s),c.x-b.x)<r)hit(b,c,8.5);
  for(let a of objects)if((a.kind==='block'||a.kind==='wall')&&!a.wait&&Math.hypot(delta(a.s,c.s),c.x-a.x)<r)smash(a,c)
}
function special(c){
  if(c.cool>0||c.stun>0||c.finish)return;
  let s=specs[c.id];c.cool=s[7];note(c,s[2]);
  if(c===player)sound(220,.36,920,'triangle');
  if(c.id===0){c.up=12;c.jump=true;c.boost=.79}
  if(c.id===1){c.ram=1.78;c.speed=max(c.speed,49);wave(c,3,0xff6726)}
  if(c.id===2)pulse(c,11.5);
  if(c.id===3){c.ammo=3;c.reload=0;c.payload=5;c.rounds=3;wave(c,3,0xff3640)}
  if(c.id===4){c.big=max(c.big,3);c.shield=max(c.shield,3);wave(c,4,0x1affa4)}
  if(c.id===5){c.freeze=0;c.boost=max(c.boost,2.4);c.speed=max(c.speed,51);wave(c,4,0xab6dff)}
}
function gloveModel(){let o=group(scene);sphere(o,0,0,0,.56,.49,.56,red);tube(o,0,-.2,.3,.4,.54,ivory).rotation.x=PI/2;return o}
function glueModel(){
    let o=group(scene);
    sphere(o,0,0,0,1.45,.19,1.26,purple);
    for(let j=0;j<5;j++)sphere(o,cos(j),.125,sin(j),.35,.26,.36,pink);
    return o
}
function use(c){
  if(c.power<0||c.finish||c.stun>0)return;
  if(c===player)sound(370,.21,1230);
  let power=c.power;note(c,balls[power][0]+'!');
  if(power===0){c.nitro=!c.nitro;note(c,c.nitro?'Nitro on!':'Nitro saved');return}
  if(power===1){c.big=6;wave(c,3,0xff578f)}
  if(power===2)c.shield=6;
  if(power===3){
    const target=cars.filter(b=>b!==c&&!b.finish).sort((a,b)=>wrap(a.s-c.s)-wrap(b.s-c.s))[0];
    if(target){
      let o=gloveModel();
      let reverse=wrap(target.s-c.s)>L/2;
      rockets.push({o,target,owner:c,s:c.s,x:c.x,dir:reverse?-1:1,t:3})
    }
  }
  if(power>=5&&power<=7){
    c.ammo=3;c.reload=0;c.payload=power;c.rounds=2;
    note(c,balls[power][0]+' loaded · Click to fire')
  }
  if(power===8)c.magnet=6;
  if(power===4){
    let s=c.s-2.47,o=place(glueModel(),s,c.x,.09);
    blobs.push({o,s,x:c.x,owner:c,t:12})
  }
  c.power=-1
}
function reset(c,k){
  Object.assign(c,{ammo:3,reload:0,payload:0,rounds:0,freeze:0,magnet:0,cannon:0,frags:0,s:-5-(k>>1)*3.68,x:k%2?1.61:-1.61,speed:0,vx:0,h:0,up:0,jump:false,stun:0,immune:0,
    big:0,shield:0,boost:0,ram:0,cool:0,charge:0,nitro:false,power:-1,hits:0,finish:0,
    think:rand(.07,.27),goal:0,gas:false,delay:0,scale:1,spin:0,lane:0,air:0,locked:0});
  c.o.visible=c.shade.visible=true;c.jets.visible=c.bubble.visible=false;
}
function pilot(c,dt){
  c.think-=dt;
  if(c.think<=0){
    c.think=rand(.14,.36);
    let targets=picks.filter(p=>!p.wait&&wrap(p.s-c.s)<36&&wrap(p.s-c.s)>2);
    let near=cars.some(b=>!b.finish&&b!==c&&abs(delta(b.s,c.s))<7);
    if(!c.locked)c.goal=rand(-3.2,3.2);
    if(targets.length&&c.power<0)c.goal=targets.sort((a,b)=>abs(a.x-c.x)-abs(b.x-c.x))[0].x;
    let bad=objects.find(a=>!a.wait&&delta(a.s,c.s)>0&&delta(a.s,c.s)<18&&['swing','wall','block'].includes(a.kind)&&abs(a.x-c.goal)<1.6);
    if(bad&&!powered(c))c.goal=bad.x>=0?-3.15:3.15;
    if(c.power>=0&&!c.nitro&&c.delay<=0)use(c);
    if(c.id===3&&c.rounds&&c.ammo>0&&!c.cannon&&threat?.owner!==c){
      const target=cars.find(b=>b!==c&&b!==player&&!b.control&&!b.finish&&delta(b.s,c.s)>5&&delta(b.s,c.s)<29);
      if(target)shoot(c,carCentre(target))
    }
    if((near||bad||Math.random()<.053)&&c.s>7&&!c.cool)special(c);
    c.locked=.94
  }
  return clamp((c.goal-c.x)*.76-c.vx*.12,-1,1)
}
function updateCar(c,dt){
  if(c.finish)return;
  const control=SERVER?c.control:(c===player?keys:null);
  let me=!!control, v=specs[c.id], turn=me?+(!!control.right)-+(!!control.left):pilot(c,dt);
  for(let k of ['big','boost','ram','shield','cool','immune','stun','delay','locked','magnet','freeze','cannon'])c[k]=max(0,c[k]-dt);
  c.scale=mix(c.scale,large(c)?1.85:1,1-exp(-dt*10));
  if(c.nitro){c.charge-=dt;if(c.charge<=0){c.power=-1;c.nitro=false}}
  if(c.ammo<3 && (c.reload-=dt)<=0){c.ammo++;c.reload=4.5}
  let {bend}=frame(c.s);
  let turbo=c.nitro||c.boost>0||c.ram>0;
  let limit=v[5]+(turbo?17:0)+(large(c)?2.5:0);
  if(!me){
    let gap=player.s-c.s;
    limit*=hard?clamp(.939+gap*.00185,.833,1.12):clamp(.804+gap*.0032,.62,1.03);
    if(!hard && gap< -24)limit=min(limit,33);
  }
  if(c.freeze)limit*=.55;
  c.gas=me?(control.go||turbo):true;
  if(me&&control.brake)c.speed=max(0,c.speed-42*dt);
  else if(!c.stun)c.speed=c.gas?mix(c.speed,limit,1-exp(-dt*(turbo?3.3:1.18*v[6]/10.5))):max(0,c.speed-14*dt);
  let goal=(c.stun?0:turn)*11.6*v[6]/10.5*clamp(c.speed/7,0,1)-bend*c.speed*c.speed*(hard?.128:.107);
  c.vx=mix(c.vx,goal,1-exp(-dt*(c.stun?1.6:8.8)));
  c.x+=c.vx*dt;
  let edge=5.02-.66*c.scale;
  if(abs(c.x)>edge){
    c.x=sign(c.x)*edge;c.vx*=-.46;
    if(abs(c.vx)>1.1&&c.speed>6){c.speed*=.838;boom(c.o.position,4,yellow)}
    else c.speed*=exp(-dt*.57)
  }
  if(me&&control.brake&&!control.go&&c.speed<1)c.vx=0;
  c.s+=c.speed*dt*clamp(1+c.x*bend*.65,.85,1.17);
  c.up-=24*dt;c.h+=c.up*dt;
  if(c.h<=0){
    if(c.jump){pulse(c,6.8);c.jump=false}
    c.up=c.h=0
  }
  if(c.stun>0)c.spin+=dt*10.8;else c.spin=0;
  if(c.power<0)for(let a of picks){
    if(a.wait||c.h>2||abs(delta(a.s,c.s))>1.16||abs(c.x-a.x)>(c.magnet?6:1.19*c.scale))continue;
    a.wait=3.3;c.power=a.kind;c.delay=rand(.45,1.8);c.charge=4;
    if(me){sound(730,.16,1450);note(c,'Picked up '+balls[a.kind][0]+'  ·  Press E')}
    break
  }
  for(let a of objects){
    if(a.wait||abs(delta(a.s,c.s))>1.29)continue;
    let dx=abs(c.x-a.x);
    if(a.kind==='block'||a.kind==='wall'){
      if(dx>.72+.66*c.scale||c.h>(a.kind==='wall'?2.95:1.34))continue;
      if(a.kind==='wall'&&!powered(c)&&!c.shield){
        c.x=sign(c.x||1)*2.59;c.speed*=.43;c.vx=0;note(c,'Use a skill to smash the wall!');continue
      }
      smash(a,c);if(!powered(c)&&!c.shield)c.speed*=.77
    }
    if(a.kind==='pad'&&dx<1.32&&c.h<.4)c.boost=1.13;
    if(a.kind==='ramp'&&dx<1.77&&c.h<.08&&c.speed>6){c.up=11.1;c.boost=.8;note(c,'Jump boost!');if(me)sound(365,.28,1110)}
    if(a.kind==='swing'&&dx<1.71&&c.h<1.9&&!powered(c))hit(c,a,7);
    if(a.kind==='tunnel'&&!large(c)&&dx>1.02&&dx<2.13&&c.h<2.2){
      c.x=a.x+(dx>1.61?2.31:1)*sign(c.x-a.x);c.vx=0
    }
    if(a.kind==='tunnel'&&dx<2.25&&large(c)&&c.h<2.2){
      c.x=.75;c.speed*=.54;c.vx=1;note(c,'Too big! Change lanes.')
    }
  }
  if(c.s>=3*L){c.finish=elapsed;if(me&&!SERVER)finishRace();else c.o.visible=c.shade.visible=false}
}
function step(dt){
  elapsed+=dt;notice-=dt;updateArsenal(dt);
  for(let a of objects){
    if(a.wait){a.wait=max(0,a.wait-dt);a.g.visible=!a.wait}
    if(a.kind==='swing'){a.x=sin(clock*2.42+a.s)*3.75;place(a.g,a.s,a.x,.08)}
  }
  for(let p of picks)p.wait=max(0,p.wait-dt);
  for(let c of cars)updateCar(c,dt);
  for(let i=0;i<4;i++)for(let j=0;j<i;j++){
    let c=cars[i],b=cars[j],dz=delta(c.s,b.s),dx=c.x-b.x;
    if(c.finish||b.finish||abs(dz)>1.34*(c.scale+b.scale)||abs(dx)>.661*(c.scale+b.scale)||abs(c.h-b.h)>1.04)continue;
    if(powered(c))hit(b,c,10);
    else if(powered(b))hit(c,b,10);
    else if(!c.immune&&!b.immune){
      let push=sign(dx||.1)*6.8;
      c.vx=push;b.vx=-push;
      let lead=dz>0?c:b,tail=lead===c?b:c;
      lead.speed+=2.2;tail.speed*=.89;c.immune=b.immune=.25;
      if(c===player||b===player)sound(150,.14,64,'triangle')
    }
  }
  for(let list of [blobs,rockets])for(let i=list.length-1;i>=0;i--){
    let a=list[i];a.t-=dt;
    if(a.target){
      a.s+=dt*a.dir*77;a.x=mix(a.x,a.target.x,1-exp(-8*dt));place(a.o,a.s,a.x,.91);
      if(abs(delta(a.s,a.target.s))<1.22){hit(a.target,a.owner,9);a.t=0}
    }else for(let c of cars)if(c!==a.owner&&abs(delta(c.s,a.s))<1.6&&abs(c.x-a.x)<1.75&&c.h<1){
      hit(c,a.owner,5);a.t=0;break
    }
    if(a.t<=0){scene.remove(a.o);list.splice(i,1)}
  }
}