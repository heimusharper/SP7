// SPDX-License-Identifier: AGPL-3.0-only
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {simulate,findCli}=require('./simulate.cjs');
const cli=findCli(path.dirname(process.execPath));
const code=['engine','logic','analog','deck','spice'].map(n=>fs.readFileSync(path.join(__dirname,'../src/'+n+'.js'),'utf8')).join('\n');
const {snap,preset,part,deck}=new Function('$',code+'\nreturn {snap:snapshotSpice,preset,part,deck:spiceDeck}')(()=>({}));
const board=(parts,analog=false)=>({parts,c:{out:1},cache:[],pressed:false,dead:false,analog,pot:50,pulse:0,uc:0});
const divider=board([part('R','V1','B8',1000),part('R','E8','Z1',1000)]);
const led=board(preset(2));led.parts[0].r=330;
const filter=board([...preset(7),part('C','I11','Z11',1)],true);
const rc=board([part('R','H6','H11',10000),part('C','I11','Z11',1)],true);
assert.throws(()=>snap(board([part('W','V1','Z1')]),'B8','Z1'));
assert.throws(()=>snap(board([part('R','B8','B9')]),'B8','Z1'));
assert.throws(()=>deck({parts:[['X',1,2,1]],ms:0}));
assert.equal(snap(divider,'A12','Z1').red,null);
const near=(x,v,tol=.001)=>assert(Math.abs(x-v)<tol,x+' != '+v);
async function test(){
 if(!cli)throw Error('Set POLUS_BSPICE to the absolute path of bspice');
 const run=async(m,p,n,ms=0)=>{
  const job=snap(m,p,n,ms);
  const r=await simulate(cli,job);
  assert(!r.error,r.error);return r
 };
 near((await run(divider,'A8','Z1')).volts,1.65);
 near((await run(divider,'Z1','D8')).volts,-1.65);
 const lit=await run(led,'C5','Z1');
 near(lit.port,3.704,.02);near(lit.volts,3.226);
 led.c.out=0;
 near((await run(led,'C5','Z1')).port,0);
 for(const m of [rc,filter])for(const ms of [2,100]){
  const r=await run(m,'J11','Z1',ms);
  const peak=Math.max(...r.points.map(p=>p[1]));
  near(peak,3.3*(1-Math.exp(-ms/10.02)),.003);
  console.log(r.backend,ms,peak)
 }
 console.log('PASS divider, polarity, OUT0, LED, RC')
}
test().catch(e=>{console.error(e);process.exitCode=1})
