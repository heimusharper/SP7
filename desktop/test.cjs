// SPDX-License-Identifier: AGPL-3.0-only
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const assert=require('node:assert/strict');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'polus-test-'));
try{
 const store=require('./store.cjs')(root);
 const one=store.create(' Иней '),two=store.create('Ветер');
 assert.throws(()=>store.create('иней'),/duplicate/);
 assert.throws(()=>store.open('../'));
 assert.equal(store.list().length,2);
 const a=store.open(one),b=store.open(two);
 const raw='{"v":7,"selected":1}',next='{"v":7,"selected":2}';
 a.mark();a.save(raw);
 const stale=store.open(one);
 a.save(next);
 assert.equal(fs.readFileSync(path.join(root,one,'progress.json.bak'),'utf8'),raw);
 assert.throws(()=>stale.save(raw));
 assert.throws(()=>a.save('bad'));
 assert.deepEqual(store.open(one).data,{raw:next,seen:true});
 assert.deepEqual(b.data,{raw:null,seen:false});
 assert.deepEqual(store.open(two).data,b.data);
 console.log('PASS profile isolation, cold read, previous version, write conflict')
}finally{fs.rmSync(root,{recursive:true,force:true})}
