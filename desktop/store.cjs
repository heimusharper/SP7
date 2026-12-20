// SPDX-License-Identifier: AGPL-3.0-only
const fs=require('node:fs'), path=require('node:path');
const {randomUUID}=require('node:crypto');
const validId=/^[a-f0-9-]{36}$/;

function write(file,data){
  const tmp=file+'.'+randomUUID()+'.tmp';
  try {
    fs.writeFileSync(tmp,data,{flag:'wx',mode:0o600,flush:true});
    fs.renameSync(tmp,file);
  } finally { fs.rmSync(tmp,{force:true}) }
}
function read(file){
  const stat=fs.lstatSync(file);
  if(!stat.isFile()||stat.size>10000000)throw Error('Invalid save');
  return fs.readFileSync(file,'utf8')
}
function createStore(root){
  function prepare(){
    fs.mkdirSync(root,{recursive:true,mode:0o700});
    if(!fs.lstatSync(root).isDirectory())throw Error('Bad directory');
  }
  function dir(id){
    if(typeof id!=='string'||!validId.test(id))throw Error('Invalid id');
    const folder=path.join(root,id);
    if(!fs.lstatSync(folder).isDirectory())throw Error('Invalid folder');
    return folder
  }
  function list(){
    prepare();
    const rows=[];
    for(const id of fs.readdirSync(root).filter(id=>validId.test(id))){
      try{
        const name=read(path.join(dir(id),'name.txt'));
        if(!name||name.length>40)throw Error();
        rows.push({id,name})
      }catch{rows.push({id,name:'Недоступная запись · '+id.slice(0,8),broken:true})}
    }
    return rows.sort((a,b)=>a.name.localeCompare(b.name,'ru'))
  }
  function create(value){
    const name=value.normalize('NFC').trim().replace(/ +/g,' ');
    if(!name||name.length>40||/[\x00-\x1f\x7f]/.test(name))throw Error('name');
    if(list().some(row=>row.name.toLowerCase()===name.toLowerCase()))throw Error('duplicate');
    const id=randomUUID(),folder=path.join(root,id);
    fs.mkdirSync(folder,{mode:0o700});
    write(path.join(folder,'name.txt'),name);
    return id
  }
  function open(id){
    const folder=dir(id),file=path.join(folder,'progress.json'),seen=path.join(folder,'intro.seen');
    let last;
    try{last=read(file)}catch(err){if(err.code!=='ENOENT')throw err;last=null}
    if(last===null&&fs.existsSync(file+'.bak'))throw Error('Missing save');
    return {
      data:{raw:last,seen:fs.existsSync(seen)},
      mark(){write(seen,'1')},
      save(raw){
        if(typeof raw!=='string'||raw.length>2500000||JSON.parse(raw).v!==7)throw Error('Bad data');
        if(last!==null){
          if(read(file)!==last)throw Error('Changed on disk');
          write(file+'.bak',last)
        }else if(fs.existsSync(file))throw Error('Changed on disk');
        write(file,raw);
        last=raw
      }
    }
  }
  return {list,create,open}
}
module.exports=createStore;
