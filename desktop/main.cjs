// SPDX-License-Identifier: AGPL-3.0-only
const {app,BrowserWindow,ipcMain,session}=require('electron');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const root=path.dirname(process.execPath);
const store=require('./store.cjs')(path.join(root,'saves'));
const file=path.join(__dirname,'polus-7.html');
let win,active,busy=false;
const {simulate,findCli}=require('./simulate.cjs');
function trusted(event){
  return event.sender===win.webContents&&event.senderFrame===win.webContents.mainFrame&&
    event.senderFrame.url===pathToFileURL(file).href
}
const {addresses,createLink}=require('./link.cjs');
const link=createLink(data=>{
 if(win&&!win.isDestroyed())win.webContents.send('pair-event',data)
});
ipcMain.handle('pair-control',(event,action,ip,code)=>{
 if(!trusted(event))throw Error('Unknown sender');
 if(action==='addresses')return addresses();
 if(action==='stop')return link.stop();
 link.start(action,ip,code)
});
ipcMain.on('pair-signal',(event,data)=>{if(trusted(event))link.setSignal(data)});
app.on('before-quit',()=>link.stop());
ipcMain.handle('simulate',async(event,job)=>{
  if(!trusted(event)||busy)return {error:'Расчёт недоступен.'};
  busy=true;
  try{return await simulate(findCli(root),job)}
  catch{return {error:'Расчёт не завершён. Проверь монтаж, версию bspice и наличие библиотеки ngspice для LED.'}}
  finally{busy=false}
});
ipcMain.on('station',(event,action,arg)=>{
  try{
    if(!trusted(event))throw Error();
    let result=null;
    switch(action){
      case 'list': result=store.list();break;
      case 'create': result=store.create(arg);break;
      case 'open': active=store.open(arg);result=active.data;break;
      case 'mark': active.mark();break;
      case 'save': active.save(arg);break;
      default: throw Error();
    }
    event.returnValue={result}
  }catch(err){event.returnValue={error:err.message==='duplicate'?'duplicate':'unavailable'}}
});
if(!app.requestSingleInstanceLock())app.quit();
else{
  app.on('second-instance',()=>{if(win){win.restore();win.focus()}});
  app.on('window-all-closed',()=>app.quit());
  app.whenReady().then(()=>{
    const partition='station';
    session.fromPartition(partition).setPermissionRequestHandler((wc,p,cb)=>cb(false));
    win=new BrowserWindow({width:1360,height:900,minWidth:760,minHeight:560,
      backgroundColor:'#111b1b',title:'Полюс-7',show:false,
      webPreferences:{partition,preload:path.join(__dirname,'preload.cjs'),
        sandbox:true,contextIsolation:true,nodeIntegration:false}});
    win.removeMenu();
    win.webContents.on('did-start-navigation',()=>link.stop());
    win.webContents.on('render-process-gone',()=>link.stop());
    win.on('closed',()=>link.stop());
    win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
    win.webContents.on('will-navigate',(e,url)=>{if((e.url||url)!==pathToFileURL(file).href)e.preventDefault()});
    win.once('ready-to-show',()=>win.show());
    win.loadFile(file)
  })
}
