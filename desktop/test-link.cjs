// SPDX-License-Identifier: AGPL-3.0-only
const assert=require('node:assert/strict');
const {createLink,local}=require('./link.cjs');
const {once,EventEmitter}=require('node:events');
const events=new EventEmitter();
function wait(name){return once(events,name,{signal:AbortSignal.timeout(3000)}).then(([v])=>v)}
const side=name=>createLink(e=>events.emit(name+':'+e.status+(e.bits||''),e));
const a=side('a'),b=side('b'),ip='127.0.0.1';
async function test(){
 assert(!local('8.8.8.8')&&!local('example.com')&&local('192.168.10.3'));
 assert.throws(()=>a.start('join','8.8.8.8','12345678'));
 const waiting=wait('a:waiting');a.start('host',ip);
 const {code}=await waiting;
 const fail=wait('b:closed');b.start('join',ip,code==='11111111'?'22222222':'11111111');await fail;
 const connected=Promise.all([wait('a:online'),wait('b:online')]);
 b.start('join',ip,code);await connected;
 for(const bits of ['010','111','012','113']){
  const ok=Promise.all([wait('a:signal'+bits),wait('b:signal'+bits)]);
  a.setSignal(bits);b.setSignal(bits);await ok
 }
 const lost=wait('b:closed');a.stop();await lost;
 console.log('PASS TCP pairing, wrong code, signals both directions, disconnect')
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{a.stop();b.stop()})
