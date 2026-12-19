let fleet=[],menuClock=0,engine,engineVol;
const fmt=t=>floor(round(t*100)/6000)+':'+(round(t*100)%6000/100).toFixed(2).padStart(5,'0');
function initAudio(){
  if(audio)return;
  audio=new AudioContext();setupMusic();initWind();engine=audio.createOscillator();engineVol=audio.createGain();
  engine.type='triangle';engineVol.gain.value=0;engine.connect(engineVol).connect(audio.destination);engine.start()
}
function thumbnail(c){
  const layer=new T.Scene(),lens=new T.PerspectiveCamera(c.id===4?29:26,1.62,.05,22);
  lens.position.set(4.78,2.75,-5.35);lens.lookAt(0,c.id===4?.97:.63,0);
  let light=new T.DirectionalLight(0xfff6ef,2.1);light.position.set(1,5,-3);
  layer.add(c.o,light,new T.HemisphereLight(0xffffff,0xd4c5bc,2.36));
  c.bubble.visible=c.jets.visible=false;renderer.setSize(360,222,false);
  renderer.render(layer,lens);scene.add(c.o);return renderer.domElement.toDataURL()
}
function select(i){
  chosen=(i+fleet.length)%fleet.length;player=fleet[chosen];yaw=-.83;idle=0;
  fleet.forEach(c=>{
    c.shade.visible=false;c.o.visible=c===player;
    if(c===player){
      turntable.add(c.o);c.o.position.set(0,.036,0);c.o.rotation.set(0,0,0);
      c.o.scale.setScalar(chosen===4?.903:1.045)
    }else scene.add(c.o);
    c.jets.visible=c.bubble.visible=false;
    c.body.rotation.set(0,0,0)
  });
  document.querySelectorAll('.card').forEach((b,k)=>{
    b.classList.toggle('selected',k===chosen);b.setAttribute('aria-pressed',k===chosen)
  });
  readout(chosen);
  sound(490,.11,734)
}
const screens=['home','garage','tracks'];
function clearRace(){
  clearWeapons();document.body.classList.remove('armed');reticle.hidden=true;
  menuClock=accum=0;
  for(const list of [effects,blobs,rockets]){
    for(const a of list)scene.remove(a.o);
    list.length=0
  }
  for(const a of bits){a.o.visible=false;a.ttl=0}
  for(const a of objects){a.g.visible=true;if(a.sign)a.sign.visible=true;a.wait=0}
  for(const a of picks)a.wait=0;
  for(const k in keys)keys[k]=false
}
function switchScreen(page){
  state=page;musicFor(page);
  for(const id of screens)$(id).hidden=page!==id;
  $('hud').hidden=page!=='play';$('modal').hidden=true;
  if(document.activeElement instanceof HTMLButtonElement)document.activeElement.blur()
}
function showMenu(page){
  clearRace();switchScreen(page);
  if(page==='garage')select(chosen);
  else preparePreview()
}
function start(){
  initAudio();clearRace();loadCourse();switchScreen('play');
  fleet.forEach(c=>{scene.add(c.o);c.o.visible=c.shade.visible=false});
  elapsed=0;count=3;lastTick=4;notice=0;
  $('alert').textContent='';$('notice').textContent='';
  const rivals=fleet.filter(c=>c!==player);
  for(let j=rivals.length-1;j>0;j--){
    const k=floor(Math.random()*(j+1));[rivals[j],rivals[k]]=[rivals[k],rivals[j]]
  }
  cars=[player,...rivals.slice(0,3)];
  cam.fov=54;
  cars.forEach((c,k)=>{c.name=ranks[k];reset(c,k)});
  updateHUD()
}
function dialog(title,html,resume,action,home=true){
  keys.rear=false;$('rearLabel').hidden=true;
  zoom=false;reticle.hidden=true;document.body.classList.remove('armed');state='pause';openMixer(false);mixMusic();$('modal').hidden=false;
  $('title').textContent=title;$('desc').innerHTML=html;
  $('resume').textContent=resume;$('back').hidden=!home;
  $('resume').onclick=()=>{$('modal').hidden=true;action();mixMusic()}
}
function help(){
  let old=state;
  dialog('How to Play',
    '<p><b>W Accelerate · S Brake · A / D Steer · Hold SPACE to look back</b><br>Finish three laps first. Press Q for your car’s skill, V to switch cameras and Esc to pause. Smash yellow walls and dodge swinging hammers.</p>'+
    '<p><b>Mouse to aim · Left click to fire · Hold right click to zoom</b><br>Red crosshairs mark cars and blocks. Lead moving targets or shoot behind you in rear view. Carry three missiles and reload one every 4.5 seconds.</p>'+
    '<p><b>Collect a pickup and press E. Left click to fire special ammo.</b></p><section class="guide">'+
    balls.map(([n,g,c,d])=>'<div><b><span style="color:#'+c.toString(16).padStart(6,'0')+'">'+g+'</span> '+n+'</b><small>'+d+'</small></div>').join('')+'</section>',
    'Got it',()=>state=old,old==='play')
}
function pause(){
  if(state==='play')dialog('Paused','<p>Press Esc to resume. Use W to accelerate, S to brake and A / D to steer. Q activates your skill and E uses a pickup. Hold Space to look back.</p>','Resume',()=>state='play')
}
function standings(){return [...cars].sort((a,b)=>a.finish&&b.finish?a.finish-b.finish:a.finish?-1:b.finish?1:b.s-a.s)}
function finishRace(){
  updateHUD();
  const order=standings(),r=order.indexOf(player)+1;
  let best=elapsed;
  try{let key='toy-rush-'+course+'-'+chosen+hard;best=min(Number(localStorage.getItem(key))||elapsed,elapsed);localStorage.setItem(key,best)}catch{}
  sound(784,.48,1320);
  dialog(r===1?'You Win!':['','','2nd Place!','3rd Place!','4th Place'][r],
    '<p>'+maps[course].name+' · 3 laps in <b>'+fmt(elapsed)+'</b> &nbsp; Best '+fmt(best)+' &nbsp; Missile hits '+player.frags+'</p>'+
    order.map((c,i)=>'<div><b>'+(i+1)+' &nbsp; '+c.name+' · '+specs[c.id][1]+'</b>'+(c.finish?fmt(c.finish):round(3*L-c.s)+' m behind')+'</div>').join(''),
    'Race Again',start);state='finish';mixMusic()
}
const bindings={KeyW:'go',ArrowUp:'go',KeyS:'brake',ArrowDown:'brake',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right'};
addEventListener('keydown',e=>{
  if(state==='load')return;
  let k=e.code;
  if(!$('mixer').hidden){
    if(k==='Escape'){openMixer(false);return}
    if(k!=='KeyM'&&e.target.closest?.('#mixer'))return
  }
  if(k==='Space'&&state==='play'){
    e.preventDefault();
    if(!e.repeat)setRear(true);
    return
  }
  if(k==='Enter'||k==='Space')e.preventDefault();if(bindings[k]){keys[bindings[k]]=true;e.preventDefault()}
  if(e.repeat)return;
  if(k==='KeyM')toggleMute();
  const confirm=k==='Enter'||k==='Space';
  if(state==='home'){
    if(confirm)$('enterGarage').click()
  }else if(state==='garage'){
    if(k==='Escape')showMenu('home');
    if(/^Digit[1-6]$/.test(k))select(+k[5]-1);
    if(k==='ArrowRight'||k==='KeyD')select(chosen+1);
    if(k==='ArrowLeft'||k==='KeyA')select(chosen-1);
    if(confirm)showMenu('tracks')
  }else if(state==='tracks'){
    if(k==='Escape')showMenu('garage');
    if(k==='KeyW'||k==='ArrowUp')setCourse(course-1);
    if(k==='KeyS'||k==='ArrowDown')setCourse(course+1);
    if(confirm)start()
  }else if(state==='play'){
    if(k==='Escape')pause();
    if(k==='KeyV')wide=!wide;
    if(count<=0){
      if(k==='KeyQ')special(player);
      if(k==='KeyE')use(player)
    }
  }else if(k==='Escape'&&state==='finish')showMenu('garage');
  else if(k==='Escape'||k==='Enter')$('resume').click()
});
addEventListener('keyup',e=>{
  if(e.code==='Space')setRear(false);
  if(bindings[e.code]){keys[bindings[e.code]]=false}
});
addEventListener('blur',()=>{for(let k in keys)keys[k]=false;pause()});
$('help').onclick=help;$('start').onclick=start;$('back').onclick=()=>showMenu('garage');
$('enterGarage').onclick=()=>{initAudio();showMenu('garage')};
$('next').onclick=()=>showMenu('tracks');
$('toGarage').onclick=()=>showMenu('garage');
$('toHome').onclick=()=>showMenu('home');
$('difficulty').onclick=()=>{hard=!hard;$('difficulty').textContent=hard?'Expert  ⇄':'Casual  ⇄';sound(410,.19,640)};

$('fs').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
function updateHUD(){
  const c=player,order=standings(),s=specs[c.id];
  for(let j=0;j<4;j++){
    const icon=$('pin'+j);icon.style.left=clamp(cars[j].s/(3*L)*100,0,100)+'%';
    icon.style.background='#'+specs[cars[j].id][4].toString(16).padStart(6,'0')
  }
  $('pos').textContent=order.indexOf(c)+1;$('lap').textContent='Lap  '+min(3,max(1,1+floor(c.s/L)))+' / 3';
  $('timer').textContent=fmt(elapsed);
  $('rank').innerHTML=order.map((a,j)=>'<div style="color:'+(a===player?'#ffdf22':'white')+'">'+(j+1)+'<i style="background:#'+specs[a.id][4].toString(16).padStart(6,'0')+'"></i>'+a.name+' · '+specs[a.id][1]+'</div>').join('');
  $('notice').textContent=notice>0?$('notice').textContent:'';
  $('count').textContent=count>0?Math.ceil(count):elapsed<.61?'GO!':'';
  $('speed').textContent=round(c.speed*5.2);
  $('fill').style.width=clamp(c.speed/58,0,1)*100+'%';
  $('ult').innerHTML='<span>Q</span><div><b>'+s[2]+'</b><small>'+(c.cool?c.cool.toFixed(1)+'s remaining':'Skill ready')+'</small></div>';
  const b=balls[c.power];
  $('item').innerHTML='<span>E</span><div><b>'+(b?b[1]+' '+b[0]:'No pickup')+'</b><small>'+(b?c.power===0?c.charge.toFixed(1)+'s · '+(c.nitro?'E to stop':'E to start'):'Press E to use':'Grab a glowing orb')+'</small></div>';
  $('item').style.borderColor=b?'#'+b[2].toString(16).padStart(6,'0'):'white';
  $('buff').textContent=[c.freeze?'Frozen '+c.freeze.toFixed(1)+'s':'',c.magnet?'Magnet '+c.magnet.toFixed(1)+'s':'',c.big?'Giant '+c.big.toFixed(1)+'s':'',c.shield?'Shield '+c.shield.toFixed(1)+'s':'',c.boost?'Boost!':''].filter(Boolean).join('   ')
}
function drawCar(c,dt){
  const q=place(c.o,c.s,c.x,c.h+.049);
  q.scale.setScalar(c.scale*.673);
  q.rotateY(-c.vx*.034+c.spin);
  q.rotateX(clamp(c.up*.022,-.34,.34));q.rotateZ(-c.vx*.016);
  place(c.shade,c.s,c.x,.055);c.shade.scale.set(2.61*c.scale,4.57*c.scale,1);
  c.shade.rotateX(-PI/2);
  c.bubble.visible=c.shield>0||c.freeze>0;
  c.jets.visible=c.boost>0||c.ram>0||c.nitro;
  c.jets.scale.z=rand(1,1.21);
  for(let w of c.spinners)w.rotation.x-=dt*c.speed*4.5
}
// Positive distances are on the visible side of the car, including across the finish line.
function inView(s){return (keys.rear?-1:1)*delta(s,player.s)}
function setRear(held){
  if(!!keys.rear===held)return;
  keys.rear=held;
  // A mouse press can occur between a key event and the next animation frame.
  if(state==='play')drive(0)
}
function drive(dt){
  const direction=keys.rear?-1:1;
  const hint=$('rearLabel');
  hint.hidden=false;
  if(hint.classList.contains('looking')!==!!keys.rear){
    hint.classList.toggle('looking',!!keys.rear);
    hint.innerHTML=keys.rear?'Release <kbd>SPACE</kbd> · Front':'Hold <kbd>SPACE</kbd> · Rear View'
  }
  for(let c of cars){
    if(c.finish&&c!==player){c.o.visible=c.shade.visible=false;continue}
    drawCar(c,dt);
    if(c!==player)c.shade.visible=c.o.visible=!(inView(c.s)<-2.05&&inView(c.s)>-9.3&&abs(c.x-player.x)<1.63*c.scale)
  }
  let p=player,q=frame(p.s),speed=clamp(p.speed/55,0,1),focus=zoom&&live();
  const distance=(wide?8.65:6.1)+1.96*(p.scale-1)+speed*.28;
  let f=frame(p.s-direction*distance);
  let target=frame(p.s+direction*(5+2*speed)).at(p.x*.78,1.12+p.h*.62);
  cam.position.copy(f.at(p.x*.79,(wide?4.41:3.05)-speed*.51+p.h*.76+1.09*(p.scale-1)));
  let lens=53+speed*20+(p.nitro||p.boost>0||p.ram>0?4:0)-(focus?13:0);
  cam.fov=mix(cam.fov,lens,1-exp(-dt*8));cam.updateProjectionMatrix();
  cam.position.y+=.013*speed*sin(clock*62)+muzzle*.59;cam.lookAt(target);
  cam.rotateZ(direction*(q.bend*.8+p.vx*.004));
  cam.updateMatrixWorld();
  const shown=[];
  for(let i of [1,2,3].sort((a,b)=>inView(cars[a].s)-inView(cars[b].s))){
    let c=cars[i],tip=$('tag'+i),v=c.o.position.clone();v.y+=1.63*c.scale;
    v.project(cam);const gap=inView(c.s);
    tip.hidden=c.finish||gap<1||gap>58||v.z>1||abs(v.x)>.89||abs(v.y)>.65;
    if(!tip.hidden){
      if((zoom&&gap>34)||shown.some(pt=>abs(pt.x-v.x)<.18&&abs(pt.y-v.y)<.11)){tip.hidden=true;continue}
      shown.push(v);tip.textContent=c.name+' · '+round(gap)+'m';tip.style.left=(v.x*.5+.5)*100+'%';tip.style.top=(.5-v.y*.5)*100+'%'}
  }
}
function animate(dt){
  const occludes=(a,margin)=>{let d=inView(a.s);return state==='play'&&d<-.24&&d>-(wide?9.5:7.5)&&abs(a.x-player.x)<margin};
  for(let a of objects){
    if(a.sign)a.sign.visible=!a.wait&&!occludes(a,6);
    a.g.visible=!a.wait&&!occludes(a,a.kind==='tunnel'?3.9:2.4);
  }
  for(let a of picks){
    a.g.visible=abs(delta(a.s,player.s))<122&&a.wait<=0&&!occludes(a,1.87);if(!a.g.visible)continue;
    a.g.position.copy(frame(a.s).at(a.x,1.08+.16*sin(clock*3+a.x)));
    a.disc.quaternion.copy(a.g.quaternion).invert().multiply(cam.quaternion);
    a.disc.position.set(0,0,.675).applyQuaternion(a.disc.quaternion);
    a.halo.rotation.y=clock*2.55
  }
  for(let d of bits)if(d.ttl>0){
    d.ttl-=dt;d.v.y-=24*dt;d.o.position.addScaledVector(d.v,dt);
    d.o.rotation.x+=dt*7;d.o.rotation.z+=dt*13;d.o.visible=d.ttl>0
  }
  for(let i=effects.length-1;i>=0;i--){
    let a=effects[i];a.t+=dt*2.38;a.o.scale.setScalar(a.r*a.t);a.o.material.opacity=max(0,1-a.t);
    if(a.t>=1){scene.remove(a.o);a.o.material.dispose();effects.splice(i,1)}
  }
}
let last=performance.now(),accum=0,hudTime=0;
function loop(now){
  const dt=min(.09,(now-last)/1000);last=now;
  if(screens.includes(state)||state==='play'){
    clock+=dt;
    if(state==='garage')garage(dt);
    else if(state==='home'||state==='tracks')preview(dt);
    else{
      if(count>0){
        count-=dt;let n=Math.ceil(count);
        if(n!==lastTick){sound(n?528:960,.2);lastTick=n}
      }else{
        accum+=dt;while(accum>=1/90&&state==='play'){step(1/90);accum-=1/90}
      }
      drive(dt);motion(dt);drawAim();animate(dt);renderer.render(scene,cam);
      if(now-hudTime>46){updateHUD();hudTime=now}
    }
  }
  engineTone();
  requestAnimationFrame(loop)
}
async function boot(){
  maps.forEach(routeCard);setCourse(0);
  fleet=await Promise.all(specs.map(async (_,id)=>({...await carModel(id),id,speed:0})));
  fleet.forEach((c,i)=>{
    const card=document.createElement('button');card.className='card';
    card.innerHTML='<small>0'+(i+1)+'</small><img alt="" src="'+thumbnail(c)+'"><b>'+specs[i][1]+'</b>';
    card.onclick=()=>select(i);$('cards').append(card)
  });
  resize();player=fleet[chosen];initAudio();showMenu('home');$('splash').hidden=true;$('toolbar').hidden=false;renderer.shadowMap.needsUpdate=true;requestAnimationFrame(loop);
}
boot().catch(e=>{$('splash').innerHTML='<em>Could not load. Try the latest Chrome or Edge with WebGL enabled.</em>';console.error(e)})