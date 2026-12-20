// SPDX-License-Identifier: AGPL-3.0-only
// This serializer is shared by the standalone page and the desktop process.
// Only numbers and known component types cross the renderer boundary.
function spiceDeck(job){
 const {parts,ms}=job;
 const pin=n=>n===0?'0':'n'+n;
 if(![0,2,100].includes(ms)||!Array.isArray(parts)||parts.length>100)throw Error('Invalid circuit');
 const lines=['Polus 7 breadboard'];
 for(const [index,[type,a,b,value]] of parts.entries()){
  if(!['R','V','C','D','P','I'].includes(type)||![a,b].every(n=>Number.isInteger(n)&&n>=0&&n<=192)||
     a===b||!Number.isFinite(value)||value<0||value>1e9)throw Error('Invalid component');
  const spec=type==='D'?'DRED':type==='C'?value+'u':type==='P'?'PULSE(0 3.3 10m 1u 1u '+ms+'m 250m)':value;
  lines.push((type==='P'?'V':type)+(index+1)+' '+pin(a)+' '+pin(b)+' '+spec)
 }
 if(parts.some(([t])=>t==='D'))lines.push('.model DRED D(Is=6e-20 N=2 Rs=1)');
 lines.push(ms?'.tran 50u 200m':'.op','.end','');
 return lines.join('\n')
}
if(typeof module!=='undefined')module.exports=spiceDeck;
