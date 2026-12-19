'use strict';
const http=require('node:http');
const os=require('node:os');
const fs=require('node:fs');
const path=require('node:path');
const {WebSocketServer}=require('./ws');
const connect=require('./rooms');
const port=Number(process.argv[2]||8790);
const ips=Object.entries(os.networkInterfaces()).flatMap(([name,addresses])=>
  /vmware|docker|vethernet|virtualbox|tailscale|zerotier/i.test(name)?[]:addresses.filter(a=>
    a.family==='IPv4'&&!a.internal&&/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address)));
if(port===8790&&!ips.length)console.warn('No private LAN adapter found.');
const page=fs.readFileSync(path.join(__dirname,'../ToyRush.html'));
const wss=new WebSocketServer({noServer:true,maxPayload:640,perMessageDeflate:false});
const ipNumber=ip=>ip.split('.').reduce((n,v)=>n*256+Number(v),0);
const link=ip=>'http://'+ip+':'+port+'/';
function listen({address,netmask,internal}){
  const host=address+':'+port,url=link(internal&&ips.length?ips[0].address:address);
  const allowed=req=>req.headers.host===host&&
    ((ipNumber(req.socket.remoteAddress)^ipNumber(address))&ipNumber(netmask))===0;
  const server=http.createServer((req,res)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Frame-Options','DENY');
    if(!allowed(req))return res.writeHead(403).end();
    if(internal&&req.url==='/stop'&&req.method==='POST'&&req.headers['x-toy-rush']==='stop'&&!req.headers.origin){
      res.end('Stopping TOY RUSH');setTimeout(()=>process.exit(0),100);return
    }
    if(req.method!=='GET')return res.writeHead(405).end();
    if(req.url==='/favicon.ico')return res.writeHead(204).end();
    if(req.url==='/status')return res.end('TOY RUSH '+url);
    if(req.url!=='/'&&req.url!=='/ToyRush.html')return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':page.length});res.end(page)
  });
  server.on('upgrade',(req,socket,head)=>{
    if(!allowed(req)||req.url!=='/room'||req.headers.origin!=='http://'+host||wss.clients.size>=64)return socket.destroy();
    wss.handleUpgrade(req,socket,head,ws=>{
      ws.alive=true;ws.on('pong',()=>ws.alive=true);connect(ws,url)
    })
  });
  server.on('error',e=>{console.error(host,e.message);process.exit(1)});
  server.listen(port,address,()=>console.log('TOY RUSH  '+link(address)))
}
listen({address:'127.0.0.1',netmask:'255.255.255.255',internal:true});
if(port===8790)ips.forEach(listen);
setInterval(()=>{
  for(const ws of wss.clients){
    if(!ws.alive)ws.terminate();
    else{ws.alive=false;ws.ping()}
  }
},3000);
