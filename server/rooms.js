'use strict';
const createRace=require('./engine');
const rooms=new Map();
const valid=(x,n)=>Number.isInteger(x)&&x>=0&&x<n;
const encode=data=>JSON.stringify(data,(_,v)=>typeof v==='number'?Math.round(v*1000)/1000:v);
function send(p,msg){if(p.ws.readyState===1)p.ws.send(JSON.stringify(msg))}
function broadcast(r,msg){
  const data=encode(msg);
  for(const {ws} of r.members)if(ws.readyState===1&&(msg.t!=='frame'||ws.bufferedAmount<120000))ws.send(data)
}
function lobby(r){
  const free=[0,1,2,3,4,5].filter(id=>!r.members.some(p=>p.id===id));
  r.grid=Array.from({length:4},(_,slot)=>{
    const p=r.members.find(p=>p.slot===slot);
    return p?{id:p.id,name:p.name,bot:false}:{id:free.shift(),name:'AI '+(slot+1),bot:true}
  });
  broadcast(r,{t:'lobby',code:r.code,host:r.members[0].slot,grid:r.grid,route:r.route,hard:r.hard})
}
function join(p,m){
  const fail=message=>send(p,{t:'error',message});
  const code=m.code;
  if(typeof code!=='string'||!/^\d{4,8}$/.test(code))return fail('请输入 4 至 8 位数字房间号');
  let r=rooms.get(code);
  if(!r){
    if(rooms.size>=12)return fail('房间已达上限，请稍后再试');
    r={code,members:[],route:0,hard:false};rooms.set(code,r)
  }
  if(r.race)return fail('比赛进行中，请在本局结束后加入');
  if(r.members.length===4)return fail('房间已满，请换一个房间号');
  p.slot=[0,1,2,3].find(i=>!r.members.some(q=>q.slot===i));
  p.name=String(typeof m.name==='string'?m.name:'').replace(/[^\p{L}\p{N}_-]/gu,'').slice(0,8)||'车手'+(p.slot+1);
  const base=p.name.slice(0,7);
  for(let suffix=2;r.members.some(q=>p.name===q.name);suffix++)p.name=base+suffix;
  const available=id=>valid(id,6)&&!r.members.some(q=>q.id===id);
  p.id=available(m.id)?m.id:[0,1,2,3,4,5].find(available);
  p.room=r;r.members.push(p);send(p,{t:'seat',slot:p.slot});lobby(r)
}
function leave(p){
  const r=p.room;if(!r)return;
  p.room=null;r.members.splice(r.members.indexOf(p),1);
  if(!r.members.length){rooms.delete(r.code);return}
  if(!r.race)return lobby(r);
  const seat=r.grid[p.slot];
  seat.bot=true;seat.name='AI '+(p.slot+1);
  r.race.drop(p.slot,seat.name);
  broadcast(r,{t:'drop',slot:p.slot,name:seat.name})
}
function handle(p,m){
  const r=p.room;
  if(!r){if(m.t==='join')join(p,m);return}
  if(r.race){
    if(m.t==='loaded')p.loaded=true;
    if(m.t==='input'&&r.start&&performance.now()>=r.start){
      p.lastInput=performance.now();r.race.input(p.slot,m)
    }
    return
  }
  if(m.t==='car'&&valid(m.id,6)){
    if(!r.members.some(q=>q.id===m.id))p.id=m.id;
    lobby(r)
  }
  if(r.members[0]!==p)return;
  if(m.t==='map'&&valid(m.route,3)&&typeof m.hard==='boolean'){
    r.route=m.route;r.hard=m.hard;lobby(r)
  }
  if(m.t==='start'){
    r.race=createRace(r.grid,r.route,r.hard);
    r.start=0;r.wait=performance.now()+15000;
    for(const q of r.members){q.loaded=false;q.lastInput=0}
    broadcast(r,{t:'start',grid:r.grid,route:r.route,hard:r.hard})
  }
}
function connect(ws,url){
  const p={ws},now=performance.now();
  send(p,{t:'hello',url});
  let budget=100,last=now;
  ws.on('message',(raw,binary)=>{
    const stamp=performance.now();
    budget=Math.min(100,budget+(stamp-last)*.075)-1;last=stamp;
    if(binary||budget<0)return ws.close(1008);
    let m;try{m=JSON.parse(raw.toString())}catch{return ws.close(1007)}
    if(m&&typeof m.t==='string')handle(p,m)
  });
  ws.on('error',()=>ws.terminate());
  ws.once('close',()=>leave(p))
}
function advance(r,now){
  if(!r.start){
    if(now<r.wait&&!r.members.every(p=>p.loaded))return;
    r.start=r.prev=now+3000;r.next=now;r.accum=0
  }
  for(const p of r.members)if(p.lastInput&&now-p.lastInput>900){
    r.race.input(p.slot,{mask:0});p.lastInput=0
  }
  let done=false;
  if(now>=r.start){
    r.accum+=Math.min(250,now-r.prev);r.prev=now;
    while(r.accum>=1000/90&&!done){done=r.race.tick();r.accum-=1000/90}
  }
  if(done||now>=r.next){
    r.next=Math.max(now,r.next+1000/30);
    const frame=r.race.snapshot(Math.max(0,(r.start-now)/1000));
    if(done)frame.t='finish';
    broadcast(r,frame);
    if(done){r.race=null;lobby(r)}
  }
}
setInterval(()=>{
  const now=performance.now();
  for(const r of rooms.values())if(r.race)advance(r,now)
},8);
module.exports=connect;
