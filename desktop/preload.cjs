// SPDX-License-Identifier: AGPL-3.0-only
const {contextBridge,ipcRenderer}=require('electron');
const call=(action,arg)=>{
  const reply=ipcRenderer.sendSync('station',action,arg);
  if(reply.error)throw Error(reply.error);
  return reply.result
};
contextBridge.exposeInMainWorld('polusDesktop',{
  pair:(action,ip,code)=>ipcRenderer.invoke('pair-control',action,ip,code),
  signal:bits=>ipcRenderer.send('pair-signal',bits),
  receive:fn=>{ipcRenderer.on('pair-event',(_,data)=>fn(data))},
  simulate:job=>ipcRenderer.invoke('simulate',job),
  list:()=>call('list'),create:name=>call('create',name),open:id=>call('open',id),
  mark:()=>call('mark'),save:raw=>call('save',raw)
});
