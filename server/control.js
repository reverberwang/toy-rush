'use strict';
const {spawn}=require('node:child_process');
const {join}=require('node:path');
const {setTimeout:wait}=require('node:timers/promises');
const base='http://127.0.0.1:8790';
async function status(){
  try{
    const r=await fetch(base+'/status',{signal:AbortSignal.timeout(900),redirect:'error'});
    const msg=await r.text();
    if(r.ok&&msg.startsWith('TOY RUSH http://'))return msg
  }catch{}
}
async function main(){
  let msg=await status();
  if(process.argv[2]==='stop'){
    if(!msg)return console.log('TOY RUSH is offline.');
    const res=await fetch(base+'/stop',{method:'POST',headers:{'X-Toy-Rush':'stop'},redirect:'error'});
    if(!res.ok)throw Error('Unable to stop server.');
    return console.log(await res.text())
  }
  if(!msg){
    const child=spawn(process.execPath,[join(__dirname,'server.js')],{
      cwd:join(__dirname,'..'),windowsHide:true,detached:true,stdio:'ignore'
    });
    child.unref();
    for(let i=0;i<18&&!msg;i++){await wait(200);msg=await status()}
  }
  if(!msg)throw Error('Server unavailable.');
  console.log(msg)
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
