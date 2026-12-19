// The outer frame carries the motion cues so the centre stays clear for aiming.
const fx=$('wind'), brush=fx.getContext('2d');
const streaks=Array.from({length:74},(_,i)=>({a:i*2.399,phase:Math.random(),rate:rand(.85,1.4),len:rand(.044,.155)}));
let hiss,windGain;
function initWind(){
  let data=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate);
  const a=data.getChannelData(0);
  for(let i=0;i<a.length;i++)a[i]=rand(-1,1);
  const stream=audio.createBufferSource();stream.buffer=data;stream.loop=true;
  hiss=audio.createBiquadFilter();hiss.type='lowpass';windGain=audio.createGain();windGain.gain.value=0;
  stream.connect(hiss).connect(windGain).connect(audio.destination);stream.start()
}
function motion(dt){
  let w=innerWidth,h=innerHeight;
  if(fx.width!==w||fx.height!==h){fx.width=w;fx.height=h}
  const p=player,velocity=clamp((p.speed-17)/43,0,1),rush=p.nitro||p.boost>0||p.ram>0;
  brush.clearRect(0,0,w,h);
  if(velocity<=0||!live())return;
  brush.save();brush.translate(w*(.5-(keys.rear?-1:1)*p.vx*.003),h*.39);
  for(let line of streaks){
    line.phase=(line.phase+dt*line.rate*(.85+velocity*1.56))%1;
    const t=keys.rear?1-line.phase:line.phase,r=.336+t*.39;
    const dx=w*cos(line.a),dy=h*sin(line.a);
    brush.strokeStyle=rush&&line.a%2<1?'#8bfaff':'white';
    brush.globalAlpha=sin(t*PI)*velocity*(rush?.77:.52)*(zoom?.24:1);
    const end=r+line.len*velocity,thickness=(.69+t*1.45)*velocity;
    brush.fillStyle=brush.strokeStyle;brush.beginPath();brush.moveTo(dx*r,dy*r);
    brush.lineTo(dx*end+thickness*sin(line.a),dy*end-thickness*cos(line.a));
    brush.lineTo(dx*end-thickness*sin(line.a),dy*end+thickness*cos(line.a));brush.fill()
  }
  brush.restore()
}
function engineTone(){
  if(!engine)return;
  const v=clamp(player.speed/58,0,1),on=!muted&&live();
  engine.frequency.value=56+v*248-34*floor(v*3);
  engineVol.gain.value=on?.052:0;
  hiss.frequency.value=290+v*1670;windGain.gain.value=on?v*v*.15:0
}