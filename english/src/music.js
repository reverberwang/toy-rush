// Track order matches media/music/tracks.json. Only decode the current cue.
const soundtrack=/*MUSIC*/;
let musicBus,voice,pending=-1,requested=-1,musicRevision=0,musicFailed=false;
const volumeControl=$('musicLevel');
try{
  const saved=localStorage.getItem('toy-rush-music');
  if(saved!==null)volumeControl.value=saved
}catch{}

function refreshSound(){
  const locked=audio?.state!=='running';
  $('sound').classList.toggle('locked',locked&&!muted);
  $('sound').textContent=muted?'♫  Muted':locked?'♫  Enable Sound':'♫  Sound';
  $('muteAll').textContent=muted?'Unmute all  (M)':'Mute all  (M)';
  $('level').textContent=volumeControl.value+'%';
  $('songStatus').textContent=musicFailed?'Music unavailable':locked?'Click to enable sound':
    muted||!volumeControl.valueAsNumber?'Music muted':pending>=0?'Loading':'Now playing';
  if(requested>=0)$('songTitle').textContent=soundtrack[requested].title
}
function mixMusic(){
  if(!musicBus)return;
  const dim=state==='pause'?.28:state==='finish'?.58:1;
  const level=muted||document.hidden?0:dim*volumeControl.valueAsNumber/60;
  musicBus.gain.setTargetAtTime(level,audio.currentTime,.035);
  refreshSound()
}
function openMixer(open){
  $('mixer').hidden=!open;
  $('sound').setAttribute('aria-expanded',String(open));
  if(!open&&$('mixer').contains(document.activeElement))document.activeElement.blur()
}
function toggleMute(){
  muted=!muted;mixMusic();sound(540)
}
function fadeOut(old,seconds){
  const now=audio.currentTime;
  old.gain.gain.cancelAndHoldAtTime(now);
  old.gain.gain.linearRampToValueAtTime(0,now+seconds);
  old.source.stop(now+seconds+.02)
}
async function playMusic(id,restart=false){
  requested=id;
  if(!musicBus||audio.state!=='running'){refreshSound();return}
  if(!restart&&(pending===id||pending<0&&voice?.id===id)){mixMusic();return}
  const revision=++musicRevision;
  pending=id;musicFailed=false;mixMusic();
  try{
    const track=soundtrack[id];
    let buffer=voice?.id===id?voice.source.buffer:null;
    if(!buffer){
      const raw=Uint8Array.fromBase64?Uint8Array.fromBase64(track.data):Uint8Array.from(atob(track.data),c=>c.charCodeAt(0));
      buffer=await audio.decodeAudioData(raw.buffer)
    }
    if(revision!==musicRevision)return;
    const source=audio.createBufferSource(),gain=audio.createGain();
    source.buffer=buffer;source.loop=true;
    // Soften the two brighter racing cues only. Effects and the other tracks bypass EQ.
    let shelf;
    if(track.shelf){
      shelf=audio.createBiquadFilter();
      shelf.type='highshelf';shelf.frequency.value=1850;shelf.gain.value=track.shelf;
      source.connect(shelf).connect(gain)
    }else source.connect(gain);
    gain.connect(musicBus);
    source.onended=()=>{source.disconnect();shelf?.disconnect();gain.disconnect()};
    const now=audio.currentTime;
    gain.gain.setValueAtTime(0,now);
    gain.gain.linearRampToValueAtTime(10**(track.db/20),now+(voice?.62:.18));
    if(voice)fadeOut(voice,.56);
    source.start(now,track.offset||0);
    voice={id,source,gain,shelf}
  }catch(error){
    if(revision!==musicRevision)return;
    musicFailed=true;
    console.error('Audio playback failed',soundtrack[id].file,error)
  }finally{
    if(revision===musicRevision){pending=-1;refreshSound()}
  }
}
function musicFor(page){
  openMixer(false);
  const id=page==='home'?0:page==='play'?course+2:1;
  playMusic(id,page==='play')
}
function setupMusic(){
  musicBus=audio.createGain();musicBus.gain.value=0;musicBus.connect(audio.destination);
  audio.onstatechange=()=>{
    if(audio.state==='running'&&requested>=0)playMusic(requested);
    else refreshSound()
  };
  // Browsers may require a trusted gesture before any sound is allowed.
  function unlock(){
    if(audio.state==='suspended')audio.resume().catch(()=>refreshSound())
  }
  addEventListener('pointerdown',unlock,true);
  addEventListener('keydown',unlock,true);
  addEventListener('click',unlock,true);
  document.addEventListener('visibilitychange',mixMusic);
  refreshSound()
}
$('credits').innerHTML=soundtrack.map(t=>'<li>'+t.where+'<span>'+t.title+'</span></li>').join('');
$('sound').onclick=()=>openMixer($('mixer').hidden);
$('closeMixer').onclick=()=>openMixer(false);
$('muteAll').onclick=toggleMute;
volumeControl.oninput=()=>{
  mixMusic();
  try{localStorage.setItem('toy-rush-music',volumeControl.value)}catch{}
};
addEventListener('pointerdown',e=>{
  if(!$('mixer').contains(e.target)&&!$('sound').contains(e.target))openMixer(false)
},true);