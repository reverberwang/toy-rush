// The server owns race state. Clients send controls and interpolate the most recent snapshot.
const lan=(()=>{
  let ws,url,slot,room,grid,racing=false,packet,received,lastMask=-1,sent=0,connected=false;
  const panel=$('network'),sprites=new Map();
  const send=msg=>{if(ws?.readyState===1)ws.send(JSON.stringify(msg))};
  function show(id){
    panel.hidden=false;
    for(const name of ['joinPanel','lobby','results'])$(name).hidden=name!==id
  }
  function tip(message,error=false){
    $('netTip').textContent=message;
    $('netTip').classList.toggle('error',error)
  }
  function clean(){
    for(const o of sprites.values())scene.remove(o);
    sprites.clear();packet=null;racing=false;
    $('count').hidden=false;$('netStatus').hidden=true;$('back').textContent='返回车库';
    $('difficulty').textContent=hard?'挑战模式  ⇄':'欢乐模式  ⇄';
    showMenu('home')
  }
  function leave(){
    const old=ws;ws=null;old?.close();
    room=null;connected=false;panel.hidden=true;clean()
  }
  function connect(){
    openMixer(false);show('joinPanel');
    const local=location.protocol==='file:';
    $('localGuide').hidden=!local;$('joinRoom').hidden=local;
    if(local)return;
    $('joinLan').disabled=true;tip('连接局域网主机…');
    const sock=ws=new WebSocket('ws://'+location.host+'/room');
    let timeout;
    function watchdog(ms){
      clearTimeout(timeout);
      timeout=setTimeout(()=>{if(ws===sock)sock.close()},ms)
    }
    watchdog(5500);
    sock.onmessage=e=>{
      if(sock!==ws)return;
      const m=JSON.parse(e.data);
      switch(m.t){
        case 'hello':
          clearTimeout(timeout);connected=true;url=m.url;$('joinLan').disabled=false;
          tip('朋友打开 '+url+' 后输入相同房间号。首位进入的车手是房主。');
          $('code').focus();break;
        case 'error':tip(m.message,true);$('joinLan').disabled=false;break;
        case 'seat':slot=m.slot;break;
        case 'lobby':
          room=m;drawRoom();
          if($('results').hidden)show('lobby');
          break;
        case 'start':watchdog(24000);begin(m);break;
        case 'drop':
          const c=fleet[grid[m.slot].id];say(c.name+' 已离开 · AI 接管');c.name=m.name;break;
        case 'frame':watchdog(10000);sync(m);break;
        case 'finish':clearTimeout(timeout);sync(m);break
      }
    };
    sock.onclose=()=>{
      clearTimeout(timeout);
      if(sock!==ws)return;
      leave();show('joinPanel');
      tip('连接已断开，请确认主机已启动 StartLAN.cmd，并连接同一局域网。',true);
      $('joinLan').disabled=false;$('joinLan').textContent='重新连接'
    };
    $('joinLan').textContent='创建 / 加入房间 »'
  }
  $('enterLan').onclick=connect;
  $('randomCode').onclick=()=>{$('code').value=String(100000+Math.floor(Math.random()*900000))};
  $('joinRoom').onsubmit=e=>{
    e.preventDefault();
    if(!connected)return connect();
    const code=$('code').value.trim();
    if(!/^\d{4,8}$/.test(code))return tip('请输入 4 至 8 位数字房间号',true);
    $('joinLan').disabled=true;
    send({t:'join',name:$('driver').value.trim(),code,id:chosen})
  };
  $('closeLan').onclick=$('leaveLan').onclick=leave;
  $('returnLan').onclick=()=>show('lobby');
  $('invite').onclick=async()=>{
    const text='TOY RUSH  '+url+'#lan  房间号 '+room.code;
    let copied=false;
    try{await navigator.clipboard.writeText(text);copied=true}catch{
      const temp=document.createElement('textarea');temp.value=text;panel.append(temp);temp.select();
      try{copied=document.execCommand('copy')}catch{}temp.remove()
    }
    $('invite').textContent=copied?'已复制 ✓':'请手动复制';
    setTimeout(()=>$('invite').textContent='复制邀请',1900)
  };
  $('lanStart').onclick=()=>{if(room.host===slot){$('lanStart').disabled=true;send({t:'start'})}};
  $('lanMode').onclick=()=>send({t:'map',route:room.route,hard:!room.hard});
  function drawRoom(){
    const {grid,host,route,hard,code}=room;
    const owner=host===slot,people=grid.filter(c=>!c.bot).length;
    $('roomCode').textContent='房间 '+code;
    $('address').textContent=url;
    $('seatCount').innerHTML='发车阵容 <span>'+people+' 位车手　'+(4-people)+' 辆 AI</span>';
    $('seats').replaceChildren();
    const image=id=>$('cards').children[id].querySelector('img').cloneNode();
    grid.forEach(({id,name,bot},i)=>{
      const row=document.createElement('div');
      row.className='seat'+(bot?' bot':i===slot?' self':'');
      row.innerHTML='<div><b></b><small>'+specs[id][1]+(i===slot?' · 你':'')+'</small></div><em>'+(bot?'补位':i===host?'房主':'车手')+'</em>';
      row.querySelector('b').textContent=name;
      row.prepend(image(id));$('seats').append(row)
    });
    const selected=grid[slot].id;
    $('ability').textContent=specs[selected][2]+' · '+specs[selected][3];
    $('lanCars').replaceChildren();
    specs.forEach((s,id)=>{
      const b=document.createElement('button');
      b.disabled=grid.some((p,i)=>p.id===id&&!p.bot&&i!==slot);
      b.innerHTML='<b>'+(b.disabled?'已选 · ':'')+s[1]+'</b>';b.prepend(image(id));
      b.title=s[2]+' · '+s[3];b.setAttribute('aria-pressed',selected===id);
      b.onclick=()=>send({t:'car',id});$('lanCars').append(b)
    });
    $('lanMaps').replaceChildren();
    maps.forEach((map,i)=>{
      const b=document.createElement('button');b.textContent=map.name;
      b.disabled=!owner;b.setAttribute('aria-pressed',i===route);
      b.onclick=()=>send({t:'map',route:i,hard});$('lanMaps').append(b)
    });
    $('lanMode').textContent=(hard?'挑战模式':'欢乐模式')+(owner?'　⇄':'');
    $('lanMode').disabled=$('lanStart').disabled=!owner;
    $('roomInfo').textContent=owner?'共 3 圈 · 空位由 AI 自动补齐':'共 3 圈 · 房主选定赛道后即可开赛';
    $('lanStart').textContent=owner?'开始比赛 »':'等待房主开赛'
  }
  function begin(m){
    grid=m.grid;racing=true;panel.hidden=true;
    initAudio();clearRace();setCourse(m.route);hard=m.hard;loadCourse();switchScreen('play');
    fleet.forEach(c=>{scene.add(c.o);c.o.visible=c.shade.visible=false});
    grid.forEach(({id,name},i)=>{const c=fleet[id];c.name=name;reset(c,i)});
    chosen=grid[slot].id;player=fleet[chosen];
    cars=[player,...grid.filter((_,i)=>i!==slot).map(p=>fleet[p.id])];
    elapsed=notice=0;count=3;lastTick=4;cam.fov=54;packet=null;lastMask=-1;
    $('alert').textContent=$('notice').textContent='';
    $('back').textContent='退出房间';$('netStatus').hidden=false;
    $('netStatus').textContent='等待车手载入赛道…';$('count').hidden=true;
    drive(0);updateHUD();
    renderer.render(scene,cam);send({t:'loaded'})
  }
  function input(act,point){
    if(!racing||count>0)return;
    const mask=state==='play'?Number(!!keys.go) | (!!keys.brake<<1) | (!!keys.left<<2) | (!!keys.right<<3):0;
    const now=performance.now();
    if(!act&&mask===lastMask&&now-sent<250)return;
    sent=now;lastMask=mask;send({t:'input',mask,act,point})
  }
  function sync(m){
    if(!racing)return;
    $('count').hidden=false;packet=m;received=performance.now();count=m.count;elapsed=m.elapsed;
    const n=Math.ceil(count);
    if(n!==lastTick){sound(n?528:960,.2);lastTick=n}
    if(m.warning===slot&&!threat)sound(840,.14,1070);
    threat=m.warning===slot;
    for(const [list,off] of [[picks,m.picks],[objects,m.objects]]){
      for(const p of list)p.wait=0;
      for(const i of off)list[i].wait=1
    }
    const alive=new Set();
    for(const [id,type,pos,dir] of m.shots){
      alive.add(id);
      if(!sprites.has(id))sprites.set(id,missileModel(new V(...pos),new V(...dir),type));
      sprites.get(id).position.fromArray(pos)
    }
    for(const [id,rocket,s,x] of m.items){
      alive.add(id);
      if(!sprites.has(id))sprites.set(id,rocket?gloveModel():glueModel());
      place(sprites.get(id),s,x,rocket?.91:.09)
    }
    for(const [id,o] of sprites)if(!alive.has(id)){scene.remove(o);sprites.delete(id)}
    for(const [kind,a,b,c,d] of m.events){
      if(kind==='note'&&a===slot){say(b);sound(510,.12,960)}
      if(kind==='shot'&&a===slot){muzzle=.16;sound(670,.21,67,'sawtooth',.071)}
      if(kind==='boom')boom(new V(...a),b,c);
      if(kind==='wave')wave(fleet[grid[a].id],b,c);
      if(kind==='burst'){if(d===slot)confirmHit=.33;burst(new V(...a),b,c)}
    }
    const left=Math.ceil(m.deadline-elapsed),status=$('netStatus');
    status.hidden=!m.cars[slot].finish&&left>25;
    status.textContent=(m.cars[slot].finish?'已冲线！等待其他车手 · ':'距离结算 ')+left+' 秒';
    if(m.t==='finish')results(m);
    else input()
  }
  function render(dt){
    if(!packet)return;
    input();notice-=dt;confirmHit=max(0,confirmHit-dt);muzzle=max(0,muzzle-dt);
    const ahead=clamp((performance.now()-received)/1000,0,.065);
    const k=1-exp(-dt*39);
    grid.forEach(({id},i)=>{
      const c=fleet[id],info=packet.cars[i],{s,x,h}=c;
      Object.assign(c,info);
      if(c.finish){c.speed=0;c.o.visible=c.shade.visible=c===player;return}
      c.s=mix(s,info.s+info.speed*ahead,k);
      c.x=mix(x,info.x+info.vx*ahead,k);
      c.h=mix(h,info.h,k)
    });
    clock=elapsed+ahead;
    for(const a of objects)if(a.kind==='swing'){
      a.x=sin(clock*2.42+a.s)*3.75;place(a.g,a.s,a.x,.08)
    }
  }
  function results(m){
    const order=m.cars.map((c,i)=>({...c,i})).sort((a,b)=>a.finish&&b.finish?a.finish-b.finish:a.finish?-1:b.finish?1:b.s-a.s);
    $('verdict').textContent='第 '+(order.findIndex(c=>c.i===slot)+1)+' 名 · '+maps[course].name;
    $('scores').replaceChildren();
    order.forEach((c,j)=>{
      const row=document.createElement('div');row.className='score';
      const car=fleet[grid[c.i].id];
      row.textContent=(j+1)+'　'+car.name+' · '+specs[car.id][1]+(c.i===slot?' (你)':'');
      const t=document.createElement('b');t.textContent=c.finish?fmt(c.finish):'未完赛';
      row.append(t);$('scores').append(row)
    });
    clean();show('results');sound(784,.48,1320)
  }
  function escape(){
    if(!$('results').hidden)show('lobby');else leave()
  }
  function exitDialog(){
    for(const k in keys)keys[k]=false;
    dialog('联机比赛中','<p>比赛会继续进行。退出房间后，AI 将接管你的赛车。</p>','继续比赛',()=>state='play');
    input()
  }
  addEventListener('pagehide',()=>ws?.close());
  return {get racing(){return racing},get visible(){return !panel.hidden},connect,escape,input,exitDialog,leave,render}
})();
