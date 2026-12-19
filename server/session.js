hard=expert;
player={s:0}; // reference distance for the AI pace
cars=grid.map(({id,name,bot},slot)=>{
  const c={slot,id,name,control:bot?null:{},o:group(),shade:{},jets:{},bubble:{}};
  reset(c,slot);
  return c
});
stages();
let deadline=300,finished=false;
const fields='s x speed vx h up spin scale ammo reload payload rounds freeze magnet cannon frags big shield boost ram cool stun charge nitro power finish'.split(' ');
function input(slot,{mask,act,point}){
  const c=cars[slot];
  if(!c.control||c.finish||!Number.isInteger(mask)||mask<0||mask>15)return;
  c.control={go:mask&1,brake:mask&2,left:mask&4,right:mask&8};
  if(act==='q')special(c);
  if(act==='e')use(c);
  if(act==='fire'&&c.ammo&&!c.cannon&&!c.stun&&Array.isArray(point)&&point.length===3&&
     point.every(x=>Number.isFinite(x)&&abs(x)<1000)){
    const aim=new V(...point);
    if(aim.distanceTo(frame(c.s).at(c.x,c.h+1.06*c.scale))>.01){
      shoot(c,aim);events.push(['shot',slot])
    }
  }
}
function tick(){
  const humans=cars.filter(c=>c.control);
  player.s=max(...humans.map(c=>c.s));
  clock=elapsed+1/90;
  for(const c of cars)c.o.position.copy(frame(c.s).at(c.x,c.h));
  step(1/90);
  if(humans.some(c=>c.finish))deadline=min(deadline,elapsed+25);
  finished=elapsed>=deadline||humans.every(c=>c.finish);
  return finished
}
const inactive=list=>list.flatMap((p,i)=>p.wait?[i]:[]);
let nextId=0;
const uid=a=>a.uid??=++nextId;
function snapshot(countdown){
  return {t:'frame',elapsed,count:countdown,deadline,
    cars:cars.map(c=>Object.fromEntries(fields.map(k=>[k,c[k]]))),
    picks:inactive(picks),objects:inactive(objects),warning:threat?.target.slot,
    shots:missiles.map(m=>[uid(m),m.type,m.g.position.toArray(),m.ray.direction.toArray()]),
    items:[...blobs,...rockets].map(a=>[uid(a),!!a.target,a.s,a.x]),
    events:events.splice(0)}
}
return {input,tick,snapshot,drop(slot,name){cars[slot].control=null;cars[slot].name=name}};
