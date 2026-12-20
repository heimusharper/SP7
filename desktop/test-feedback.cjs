// SPDX-License-Identifier: AGPL-3.0-only
// Generate a voltage source from actual CPU writes and replay in a separate transient solver.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const {simulate,findCli}=require('./simulate.cjs');
const cli=findCli(path.dirname(process.execPath));
const code=['engine','logic','analog','deck','spice','feedback'].map(n=>fs.readFileSync(path.join(__dirname,'../src/'+n+'.js'),'utf8')).join('\n');
const api=new Function('$',code+'\nreturn {part,snapshotSpice,cpu,assemble,oscillator,tick,state,resetNet}')(()=>({}));
function verifyTrace(trace,edges,r){
 const cwd=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'polus-check-'));
 try{
  const pwl=edges.map(([t,b])=>[t+'u',3.3*(1-b),(t+.001)+'u',3.3*b].join(' ')).join(' ');
  fs.writeFileSync(path.join(cwd,'osc.cir'),[
   'RV32I output replay','V1 src 0 PWL(0 0 '+pwl+')','R1 src out 20',
   'R2 out adc '+r,'C1 adc 0 1u','.tran 5u 50m','.end',''
  ].join('\n'));
  const call=args=>execFileSync(cli,args,{cwd,encoding:'utf8',timeout:15000,maxBuffer:16000000,stdio:['ignore','pipe','pipe']});
  call(['import','osc.cir','--out','osc.bsc']);
  const {t,series}=JSON.parse(call(['tran','osc.bsc','--stop','50m','--max-step','5u','--out','json']));
  const volts=series.find(s=>s.name.toLowerCase()==='v(adc)').values;
  assert(t.at(-1)>=.049999);
  let max=0,i=1;
  for(const [us,v] of trace){
   const x=us/1e6;
   while(i<t.length-1&&t[i]<x)i++;
   const ref=volts[i-1]+(volts[i]-volts[i-1])*(x-t[i-1])/(t[i]-t[i-1]);
   max=Math.max(max,Math.abs(ref-v))
  }
  console.log('R',r,'samples',trace.length,'max deviation (V)',max);
  assert(max<0.0001)
 }finally{fs.rmSync(cwd,{recursive:true,force:true})}
}
async function test(r){
 const {part,snapshotSpice,cpu,assemble,oscillator,tick,state,resetNet}=api;
 const m={parts:[part('R','B2','H11',r),part('C','I11','Z15',1)],c:cpu(assemble(oscillator)),analog:true,pulse:0,pot:50,uc:0,pressed:false,dead:false};
 const {job,pin}=snapshotSpice(m,'J11','Z1',0,true);
 const result=await simulate(cli,job);
 assert(Math.abs(result.resistance-r-20)<.00001);
 m.basis={...result,pin};resetNet(m);
 const edges=[],trace=[];
 for(let i=0;i<50000;i++){
  if(i%50===0)trace.push([i,state(m).adcV]);
  const prev=m.c.out;tick(m);
  if(prev!==m.c.out)edges.push([i,m.c.out])
 }
 trace.push([50000,state(m).adcV]);
 assert(m.c.adcReads>24000&&edges.length>=7);
 verifyTrace(trace,edges,r)
}
(async()=>{
 if(!cli)throw Error('Set POLUS_BSPICE');
 await test(10000);await test(1000)
})().catch(err=>{console.error(err);process.exitCode=1})
