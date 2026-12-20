// SPDX-License-Identifier: AGPL-3.0-only
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const exec=require('node:util').promisify(require('node:child_process').execFile);
const deck=require(fs.existsSync(path.join(__dirname,'deck.js'))?'./deck.js':'../src/deck.js');
function findCli(root){
 const env=process.env,win=process.platform==='win32';
 const bin=win?'bspice.exe':'bspice';
 const candidates=[env.POLUS_BSPICE,path.join(root,'tools',bin),path.join(root,'tools','BetterSPICE','usr','bin',bin),
   ...(win?[env.ProgramFiles,env.LOCALAPPDATA].filter(Boolean).map(d=>path.join(d,'BetterSPICE',bin)):
   ['/usr/bin/bspice','/usr/local/bin/bspice'])];
 return candidates.find(p=>p&&path.isAbsolute(p)&&fs.existsSync(p)&&fs.statSync(p).isFile())
}
function parse(job,r){
 const backend=r.engine==='ngspice'?'BetterSPICE / ngspice':'BetterSPICE';
 const check=v=>{if(!Number.isFinite(v))throw Error('Missing voltage');return v};
 if(r.diags?.some(d=>d.severity==='error'))throw Error('Solver error');
 if(!job.ms){
  const node=n=>n===0?0:check(r.node_v[r.net_names.findIndex(k=>k.toLowerCase()==='n'+n)]);
  if(job.nodes)return Array.from({length:job.nodes},(_,i)=>node(i));
  return {backend,volts:node(job.red)-node(job.black),port:(3.3*job.bit-node(job.out))*50}
 }
 const t=r.t;
 if(!t?.length||t.at(-1)<.199999||t.length>100000)throw Error('Incomplete transient');
 const series=n=>n===0?null:r.series.find(s=>s.name.toLowerCase()==='v(n'+n+')').values;
 const a=series(job.red),b=series(job.black);
 const points=t.map((v,i)=>[1000*check(v),check(a?a[i]:0)-check(b?b[i]:0)]);
 return {backend,points}
}
async function simulate(cli,job,nodes=0){
 if(!cli)return {error:'Утилита bspice не найдена. Укажи её путь в POLUS_BSPICE или скачай .cir для отдельного расчёта.'};
 if(job.basis)return basis(cli,job);
 const source=deck(job);
 const cwd=fs.mkdtempSync(path.join(os.tmpdir(),'polus-'));
 try{
  fs.writeFileSync(path.join(cwd,'board.cir'),source);
  const call=async args=>(await exec(cli,args,{cwd,timeout:15000,maxBuffer:16000000,windowsHide:true})).stdout;
  await call(['import','board.cir','--out','board.bsc']);
  const info=JSON.parse(fs.readFileSync(path.join(cwd,'board.bsc'),'utf8'));
  if(!/\b0 as boxes, 0 skipped\b/.test(info.import?.summary))throw Error('Incomplete import');
  const args=job.ms?['tran','board.bsc','--stop','200m','--max-step','50u','--out','json']:['op','board.bsc'];
  return parse({...job,nodes},JSON.parse(await call(args)))
 }finally{fs.rmSync(cwd,{recursive:true,force:true})}
}
// Four DC operating points determine the affine response of a linear RC network.
async function basis(cli,{parts,src,gen}){
 deck({parts,ms:0});
 const caps=parts.filter(p=>p[0]==='C');
 if(caps.length!==1||parts.some(p=>!['C','V','R'].includes(p[0])))throw Error('Linear RC only');
 const [,a,b]=caps[0];
 const nodes=1+Math.max(...parts.flatMap(p=>p.slice(1,3)));
 async function point(out,pulse,inject){
  const copy=parts.map(([t,i,j,v])=>[t,i,j,t==='V'&&i===src?3.3*out:t==='V'&&i===gen?3.3*pulse:v]);
  if(inject)copy.push(['I',b,a,0.0001]);
  return simulate(cli,{parts:copy,ms:0},nodes)
 }
 const zero=await point(0,0,false),high=await point(1,0,false);
 const pulse=await point(0,1,false),test=await point(0,0,true);
 const shift=test.map((v,i)=>v-zero[i]);
 const resistance=(shift[a]-shift[b])/0.0001;
 if(!(resistance>1e-6&&Number.isFinite(resistance)))throw Error('Invalid RC');
 return {zero,high,pulse,shift,resistance}
}
module.exports={simulate,findCli};
