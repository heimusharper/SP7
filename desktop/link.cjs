// SPDX-License-Identifier: AGPL-3.0-only
// One peer, one digital line in each direction. No addresses from the peer.
const net=require('node:net'),os=require('node:os'),{randomInt}=require('node:crypto');
const PORT=47371;
function local(ip){
 if(typeof ip!=='string'||!net.isIPv4(ip))return false;
 const [a,b]=ip.split('.').map(Number);
 return a===10||a===127||a===192&&b===168||a===172&&b>=16&&b<=31||a===169&&b===254
}
function addresses(){
 return [...new Set(Object.values(os.networkInterfaces()).flat().filter(a=>!a.internal&&local(a.address)).map(a=>a.address).concat('127.0.0.1'))]
}
function valid(s){return typeof s==='string'&&/^[01][01][0-3]$/.test(s)}
function createLink(report){
 let current;
 function stop(message=''){
  const c=current;current=null;
  if(c){
   clearInterval(c.heartbeat);
   c.server?.close();
   for(const socket of c.sockets)socket.destroy()
  }
  if(message)report({status:'closed',message})
 }
 function setSignal(bits){
  if(!valid(bits)||!current||bits===current.value)return;
  current.value=bits;
  current.peer?.write(bits+'\n')
 }
 function start(role,ip,code){
  if(!local(ip)||!['host','join'].includes(role))throw Error('IP');
  const host=role==='host';
  if(host&&!addresses().includes(ip))throw Error('Interface');
  if(!host&&(typeof code!=='string'||!/^\d{8}$/.test(code)))throw Error('Code');
  stop();
  const c=current={value:'000',sockets:new Set(),fails:0};
  if(host)code=String(randomInt(10000000,100000000));
  function attach(socket){
   if(current!==c||c.peer||c.sockets.size>=4||(host&&!local(socket.remoteAddress))){socket.destroy();return}
   c.sockets.add(socket);
   socket.setNoDelay(true);socket.setTimeout(6000);
   socket.on('timeout',()=>socket.destroy());
   socket.on('error',()=>socket.destroy());
   socket.on('close',()=>{
    c.sockets.delete(socket);
    if(current===c&&(socket===c.peer||!host))stop(c.peer?'Связь потеряна. Вход сброшен.':'Нет соединения. Проверь адрес и код.')
   });
   if(!host)socket.once('connect',()=>socket.write('SP7-1 '+code+'\n'));
   let buffer='',count=0,startTime=Date.now();
   socket.on('data',data=>{
    if(current!==c||data.length>1024)return socket.destroy();
    buffer+=data.toString('utf8');
    while(buffer.includes('\n')){
     const pos=buffer.indexOf('\n'),line=buffer.slice(0,pos);
     buffer=buffer.slice(pos+1);
     if(Date.now()-startTime>1000){count=0;startTime=Date.now()}
     if(++count>150)return socket.destroy();
     if(!c.peer){
      if(line!==(host?'SP7-1 '+code:'SP7-OK')){
       if(host&&++c.fails>=5)stop('Слишком много неверных кодов. Создай новую пару.');
       return socket.destroy()
      }
      c.peer=socket;
      for(const other of c.sockets)if(other!==socket)other.destroy();
      c.server?.close();c.server=null;
      if(host)socket.write('SP7-OK\n');
      socket.write(c.value+'\n');
      c.heartbeat=setInterval(()=>{if(!socket.destroyed)socket.write(c.value+'\n')},1000);
      report({status:'online',ip:socket.remoteAddress});
     }else{
      if(socket!==c.peer||!valid(line))return socket.destroy();
      if(c.last!==line){c.last=line;report({status:'signal',bits:line})}
     }
    }
    if(buffer.length>32)socket.destroy()
   })
  }
  if(host){
   c.server=net.createServer(attach);
   c.server.on('error',()=>{if(current===c)stop('Не удалось открыть TCP 47371. Проверь выбранный адрес.')});
   c.server.listen(PORT,ip,()=>{if(current===c)report({status:'waiting',ip,code})})
  }else{
   report({status:'connecting'});
   attach(net.createConnection({host:ip,port:PORT,family:4}))
  }
 }
 return {start,stop,setSignal}
}
module.exports={addresses,createLink,local};
