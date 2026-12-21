// SPDX-License-Identifier: AGPL-3.0-only
// node test.cjs
const assert=require('node:assert/strict'),fs=require('fs');
const html=fs.readFileSync(__dirname+'/polus-7.html','utf8');
const script=html.split('<script>')[1].split('</script>')[0];
const elements=Object.fromEntries([...html.matchAll(/ id="(\w+)"/g)].map(x=>[x[1],{id:x[1],setAttribute(){},replaceChildren(...kids){this.kids=kids},focus(){},click(){if(!this.disabled)this.onclick()}}]));
const storage=new Map(),localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
const window={addEventListener(){},scrollTo(){},confirm:()=>true};
const document={createElement:()=>({setAttribute(){}}),body:{dataset:{}},addEventListener(){},getElementById:id=>elements[id]},location={href:'local'};
elements.mission.value=1;elements.level.value=100;
let timer;const setInterval=f=>timer=f;
const asm=fs.readFileSync(__dirname+'/gate.s','utf8');
eval(script+`
assert($('home').hidden&&!$('prologue').hidden&&!$('arrival').hidden);
assert($('storyBack').disabled);
$('storyNext').click();assert(!$('archive').hidden&&$('arrival').hidden);
$('storyBack').click();assert(!$('arrival').hidden);
$('storyNext').click();$('storyNext').click();assert(!$('repair').hidden);
$('storyNext').click();assert($('prologue').hidden);
assert.equal(localStorage.getItem('polus7-intro-1'),'seen');
assert(!$('home').hidden&&$('lab').hidden);assert($('job2').disabled);
$('training').click();
$('record').click();assert(!m.learned);
select('V5');select('C5');$('probe').click();select('E5');$('record').click();$('next').click();
assert.equal(m.lesson,2);$('swap').click();$('record').click();$('next').click();
select('V8');select('C8');mapView();profile=decode(storage.get(saveKey));$('training').click();
assert.equal(m.lesson,3);assert.equal(m.parts.length,1);
$('resistor').click();select('D8');select('Z8');$('probe').click();select('A8');$('record').click();$('next').click();
assert.equal(m.lesson,4);$('step').click();$('step').click();$('next').click();
assert.equal(m.lesson,5);$('src').value=lamp;$('src').oninput();build();advance(3);$('record').click();$('next').click();
assert(profile.trained&&!profile.slots.training);
$('launch').onclick();assert(story&&m.id===1);assert(!$('wire').hidden);
assert($('analysisPanel').hidden);
assert.deepEqual(assemble(asm).map(x=>x.w),[0x400002b7,0x0002a303,0x00137313,0x0062a223,0xff5ff06f]);
assert.deepEqual(assemble(filterCode).map(x=>x.w),[0x400002b7,0x0082a303,0x20033393,0x0013c393,0x0072a223,0xff1ff06f]);
assert.throws(()=>assemble('addi x32,x0,1'));
assert.throws(()=>assemble('jal x0,missing'));
assert.throws(()=>assemble('addi x6,x0,2048'));
assert.equal(pins.size,192);
assert.equal(net('A4'),net('E4'));assert.notEqual(net('E4'),net('F4'));
assert.notEqual(net('E4'),net('E5'));
assert.equal(reading(),0);assert(Math.abs(state(m).voltage('A2')-3.3)<1e-8);
assert.equal(state(m).voltage('A12'),null);
$('record').onclick();$('wire').onclick();select('B2');select('B5');assert(Math.abs(amps(m)-3.704)<.01);
$('record').onclick();$('check').onclick();assert.equal(best[1],100,$('msg').textContent);
assert.equal(funds(),100);$('check').onclick();assert.equal(funds(),100);
mapView();$('replay').click();assert(!$('arrival').hidden&&$('home').hidden);
$('storySkip').click();assert($('prologue').hidden&&best[1]===100);
assert(!$('job2').disabled);shop(0);assert.equal(funds(),50);shop(0);assert.equal(funds(),50);shop(0);
assert.equal(document.body.dataset.meter,'yes');
choose(1);$('launch').onclick();assert(m.before&&m.after);assert(amps(m)>3.7);
$('check').onclick();
$('next').onclick();$('check').onclick();assert.equal(best[2],0);
$('src').value=lamp;$('src').oninput();$('res').value=47;$('res').onchange();$('apply').onclick();$('run').onclick();
for(let i=0;i<48;i++)timer();assert(m.dead);assert.equal(m.score,90);
$('reset').onclick();assert(m.dead);$('res').value=330;$('res').onchange();$('apply').onclick();$('fix').onclick();$('check').onclick();assert.equal(best[2],90);const balance=funds();
m.score=100;$('check').onclick();assert.equal(funds(),balance+10);
$('check').onclick();assert.equal(funds(),balance+10);
$('next').onclick();$('check').onclick();assert.equal(best[3],0);
select('J10');select('J2');$('check').onclick();assert.equal(best[3],0);
$('src').value=asm;$('src').oninput();$('key').onclick();for(let i=0;i<4;i++)$('step').onclick();
assert.equal(m.c.out,1);$('check').onclick();assert.equal(best[3],100);
for(let s of [60,100,150]){$('level').value=s;$('level').onchange();assert.equal(m.score,s)}
connect('V1','Z1');assert(state(m).short);assert.equal(m.score,145);draw();assert.equal(m.score,145);
$('undo').onclick();assert(!state(m).short);
$('mission').value=0;start();$('resistor').onclick();select('V8');select('C8');select('D8');select('Z8');
$('probe').onclick();select('A8');assert(Math.abs(reading()-1.65)<1e-8);
$('swap').onclick();assert(Math.abs(reading()+1.65)<1e-8);
$('wire').onclick();select('V3');select('Z3');assert(state(m).short);assert.equal(m.score,150);
$('undo').onclick();assert(!state(m).short);
board.getBoundingClientRect=()=>({left:0,top:0,width:484,height:366});board.setPointerCapture=()=>{};
function dragPart(a,b){let event=k=>({clientX:pins.get(k)[0],clientY:pins.get(k)[1],button:0,preventDefault(){}});board.onpointerdown(event(a));board.onpointerup(event(b))}
dragPart('D8','D9');assert(Math.abs(reading()+3.3)<1e-8);
$('undo').onclick();assert(Math.abs(reading()+1.65)<1e-8);
$('mission').value=4;start();
assert(verify(m,m.c.rom));connect('H12','H2');assert(verify(m,m.c.rom));
function install(k){$('kind').value=k;$('kind').onchange()}
for(const [type,truth] of Object.entries({AND:'0001',OR:'0111',NOT:'1100',XOR:'0110'})){
 install(type);
 for(let i=0;i<4;i++){
  m.sig.A=i>>1;m.sig.B=i&1;m.last=-1;
  assert.equal(input(m),+truth[i],type+i)
 }
}
install('AND');$('check').onclick();assert.equal(best[4],0);
$('sampleLogic').click();assert.equal(m.proof,1);
$('src').oninput();assert.equal(m.proof,0);$('sampleLogic').click();
for(const k of ['A','B','A']){$('trace'+k).click();$('sampleLogic').click()}
$('traceB').click();$('check').onclick();assert.equal(best[4],100,$('msg').textContent);
$('swA').onclick();$('swB').onclick();advance(8);assert(amps(m)>2);
$('next').onclick();assert.equal(m.id,5);assert(verify(m,m.c.rom));connect('H15','H9');
$('swA').onclick();assert.equal(input(m),0);$('swB').onclick();assert.equal(input(m),1);
$('swA').onclick();assert.equal(input(m),1);$('swR').onclick();assert.equal(input(m),0);
$('check').onclick();assert.equal(best[5],0);$('clearLogic').click();
for(const k of ['A','B','A','R']){
 $('trace'+k).click();$('sampleLogic').click();
 if(k==='B'){assert.equal(m.proof,3);mapView();openLab(5,false,activeLevel)}
}
assert.equal(m.proof,15);$('check').onclick();assert.equal(best[5],100,$('msg').textContent);
$('next').onclick();assert.equal(m.id,6);
assert.equal(state(m).adc,null);assert(verify(m,m.c.rom));
connect('H3','H11');assert.equal(state(m).adc,512);assert(verify(m,m.c.rom));
$('src').value=night.replace('256','512');$('src').oninput();$('check').onclick();
assert.equal(best[6],100,$('msg').textContent);
$('pot').value=49.9;$('pot').oninput();advance(12);assert.equal(m.c.out,1);assert.equal(m.c.r[6],510);assert.equal($('meter').textContent,'1.647 В');
$('pot').value=50;$('pot').oninput();advance(12);assert.equal($('meter').textContent,'1.650 В');assert.equal(m.c.out,0);
$('next').onclick();assert.equal(m.id,7);assert(verify(m,m.c.rom));
$('capacitor').onclick();select('I11');select('Z11');assert.equal(m.cap.r,1);
$('shortPulse').onclick();assert.equal(samples.length,4001);
const peak=Math.max(...samples.map(s=>s[2]));assert(Math.abs(peak-0.597)<.002,peak);assert(!samples.some(s=>s[3]));
$('longPulse').onclick();const at10=samples.find(s=>s[0]===20000)[2];assert(Math.abs(at10-2.084)<.003,at10);
const rise=samples.find(s=>s[3])[0]-10000;
assert(marks.length===2);assert(Math.abs(marks[0][0]-16945)<8);console.log('Edges',marks);
assert(rise>=6900&&rise<=7000,rise);assert(samples.at(-1)[2]<.001);
$('check').onclick();assert.equal(best[7],100,$('msg').textContent);
for(let val of [.1,10]){m.cap.r=val;resetNet(m);assert(verify(m,m.c.rom))}
$('mission').value=0;start();$('labMode').onclick();assert(m.analog);
$('capacitor').onclick();connect('C8','Z8');$('resistor').onclick();$('res').value=10000;connect('V8','D8');
advance(10000);assert(Math.abs(state(m).voltage('C8')-3.3*(1-Math.exp(-1)))<1e-6);
const ref=fs.readFileSync(__dirname+'/fan.s','utf8');
assert.deepEqual(assemble(ref).map(x=>x.w),[0x400002b7,0x20000393,0x0082a303,0x00736663,0x0062a823,0xff5ff06f,0x0002a823,0xfedff06f]);
assert.deepEqual(assemble(ventilation).map(x=>x.w),assemble(ref).map(x=>x.w));
$('mission').value=8;start();assert(verify(m,m.c.rom));
connect('H9','H14');assert(verify(m,m.c.rom));
$('fly').onclick();connect('I14','V14');assert(verify(m,m.c.rom));
$('src').value=ref;$('src').oninput();$('check').onclick();assert.equal(best[8],100,$('msg').textContent);
function temp(x){$('pot').value=x;$('pot').oninput()}
function setPart(id,x){$(id).value=x;$(id).onchange()}
temp(75);advance(8000);assert(m.speed>.05);assert.equal(m.c.duty,767);
assert(samples.some(p=>Math.abs(p[2]-3.95)<.01));
const warm=m.speed;temp(0);advance(20000);assert(m.speed<warm);assert(m.loadI<.001);
$('undo').onclick();temp(75);advance(2000);assert(m.fault.includes('Выброс'),m.fault);
assert.equal(m.score,140);advance(20);assert.equal(m.score,140);
connect('V14','I14');assert(verify(m,m.c.rom).includes('перевёрнут'));
$('undo').onclick();connect('I14','V14');setPart('driver','NPN');
assert(verify(m,m.c.rom).includes('8 мА'));
$('remove').onclick();select('B2');$('resistor').onclick();$('res').value=1000;connect('B2','H5');
assert.equal(verify(m,m.c.rom),'');
setPart('load','K');$('wire').onclick();connect('V12','H12');assert.equal(state(m).voltage('H13'),null);temp(100);advance(10000);assert(m.contact);assert(Math.abs(state(m).voltage('H13')-3.3)<1e-6);
temp(0);advance(6000);assert(!m.contact);assert.equal(state(m).voltage('H13'),null);
$('mission').value=9;start();assert($('check').disabled);assert(m.power);
assert(profile.done.slice(1).every(Boolean));mapView();assert.equal(funds(),750);
openLab(3,false,100);$('src').value='addi x6, x0, 3';$('src').oninput();mapView();
const exported=storage.get(saveKey);assert.equal(decode(exported).slots['3-100'].src,'addi x6, x0, 3');
openLab(3,false,150,true);assert.notEqual($('src').value,'addi x6, x0, 3');
openLab(3,false,100);assert.equal($('src').value,'addi x6, x0, 3');assert(!run);
mapView();let damaged=JSON.parse(exported);damaged.slots['3-100'].parts[0].a='bad';assert.throws(()=>decode(JSON.stringify(damaged)));
assert.throws(()=>decode('{}'));assert.throws(()=>decode('not json'));
const copy=JSON.stringify(profile);
openLab(0,false,60);$('labMode').onclick();$('capacitor').onclick();connect('A10','Z10');mapView();
const transported=decode(storage.get(saveKey));profile=transported;best=[...profile.best];openLab(0,false,60);
assert(m.analog);assert(m.parts.some(p=>p.t==='C'));mapView();
profile=decode(copy);best=[...profile.best];openLab(1,true,150);assert(!$('instruments').hidden);
openLab(1,true,60);assert($('instruments').hidden);mapView();
const normal=localStorage.setItem;localStorage.setItem=()=>{throw Error('offline')};
openLab(2,true,60);$('src').value='incomplete';remember();assert(!storageOK);mapView();
assert.equal(decode(JSON.stringify(profile)).slots['2-60'].src,'incomplete');
localStorage.setItem=normal;save();assert(storageOK);
mapView();openLab(0,false,100,true);
$('src').value='addi x6,x0,42';mapView();
openLab(0,false,100,false,true);
assert(m.feedback&&m.analog&&m.parts.length===2);
$('captureRC').click();
assert.equal(m.c.t,50000);assert.equal(samples.length,1001);assert.equal(m.c.adcReads,24993);
assert(cycleText().includes('72.18'));assert.equal(marks[0][0],4);
const code=$('src').value.replace('682','800');
$('src').value=code;$('captureRC').click();
assert(!cycleText().includes('72.18'));
mapView();profile=decode(storage.get(saveKey));
openLab(0,false,100);assert.equal($('src').value,'addi x6,x0,42');
openLab(0,false,100,false,true);assert.equal($('src').value,code);
assert(m.feedback&&m.analog&&!m.basis&&!run);
$('again').click();assert.equal($('src').value,oscillator);
assert.equal(profile.slots['0-100'].src,'addi x6,x0,42');
console.log('PASS feedback timing, editable thresholds and separate drafts');
mapView();openLab(0,false,100,true);
const wallet=funds();
assert($('check').hidden&&!$('analysisPanel').hidden&&!$('instruments').hidden);
const holes=[...pins.keys()];
for(let i=0;i<51;i++){mode='resistor';connect(holes[2*i],holes[2*i+1])}
assert.equal(m.parts.length,51);mapView();profile=decode(storage.get(saveKey));openLab(0,false,100);
assert.equal(m.parts.length,51);assert.equal(wallet,funds());
$('again').click();
for(const [tool,a,b] of [['button','V3','A3'],['button','V9','A9'],['resistor','B3','C6'],['resistor','B9','C12'],['diode','E6','Z6'],['diode','E12','Z12']]){
 mode=tool;connect(a,b)
}
assert.equal(m.parts.length,6);
$('keys').kids[0].onclick();assert(Math.abs(amps(m)-3.927)<.01);
$('keys').kids[1].onclick();assert(Math.abs(amps(m)-7.855)<.01);
$('keys').kids[0].onclick();assert(Math.abs(amps(m)-3.927)<.01);
assert.equal(snapshotSpice(m,'A3','Z1').parts.filter(p=>p[0]==='D').length,2);
mapView();$('pairLab').click();assert(m.pair&&!m.parts.length);
const panelParts=[part('K','V2','H2'),part('W','B2','H15'),part('R','H16','H10'),part('L','I10','Z10')];
edit(panelParts);checkPair();assert(!m.approved);
$('src').value=asm;checkPair();assert(m.approved,$('msg').textContent);
assert.throws(()=>verifyPost([panelParts[0],part('W','I2','H15'),...panelParts.slice(2)],assemble(asm)));
const frames=[];window.polusDesktop={save:raw=>localStorage.setItem(saveKey,decode(raw)&&raw),signal:bits=>frames.push(bits)};
pairEvent({status:'online',ip:'127.0.0.1'});pairEvent({status:'signal',bits:'010'});
assert.equal(m.stage,1);$('key').click();advance(32);assert(frames.at(-1).startsWith('11'));
pairEvent({status:'signal',bits:'112'});assert(amps(m)>3&&m.stage===2);
$('key').click();advance(32);pairEvent({status:'signal',bits:'013'});
assert(profile.pairDone&&m.credited&&amps(m)<.1);
pairEvent({status:'closed'});assert(!m.online&&m.rx===0&&m.stage===0);
mapView();profile=decode(storage.get(saveKey));assert.equal(profile.slots.pair.parts.length,4);
assert.equal(profile.slots['0-100'].parts.length,6);assert.equal(wallet,funds());
$('pairLab').click();assert.equal(m.parts.length,4);assert(!m.online);
mapView();
assert(profile.done.slice(1).every(Boolean));
const base=funds();
for(const j of sheets){
 validateSheet(j);
 for(const variant of j.variants){
  openSheet(-1,{...j,variants:[variant]});
  for(const s of variant.steps){
   const n=m.records.length;
   edit(parseParts(s.layout));[probe,black]=s.measure;
   if(s.choices)$('answer').value=String(s.answer+1);
   $('record').click();assert.equal(m.records.length,n+1,j.title+' '+$('msg').textContent)
  }
  $('submitSheet').click();assert(!$('continueSheet').hidden);$('continueSheet').click()
 }
}
assert.equal(base,funds());assert(!profile.shift);
assert.throws(()=>validateSheet({...sheets[0],variants:[]}));
assert.throws(()=>parseParts(['W B2 A5','L B2 C8']));
assert.throws(()=>parseParts(['L X9 C8']));
assert.throws(()=>parseParts(['R V5 A5 123']));
openSheet(0);
for(let index=0;index<6;index++){
 assert.equal(m.sheetIndex,index);
 $('submitSheet').click();assert($('continueSheet').hidden);
 const original=m.variant;
 for(const [k,s] of currentSteps().entries()){
  if(k===1){
   mapView();profile=decode(storage.get(saveKey));openSheet(index);
   assert.equal(original,m.variant);assert.equal(m.records.length,1);
  }
  edit(parseParts(s.layout));
  [black,probe]=s.measure;$('record').click();assert.equal(m.records.length,k);
  $('swap').click();
  if(s.choices){
   $('record').click();assert.equal(m.records.length,k);$('answer').value=String(s.answer+1);
   $('undo').click();edit(parseParts(s.layout));assert.equal($('answer').value,String(s.answer+1))
  }
  $('record').click();assert.equal(m.records.length,k+1,$('msg').textContent)
 }
 $('submitSheet').click();assert.equal(funds(),base+100*(index+1));
 $('submitSheet').click();assert.equal(funds(),base+100*(index+1));$('continueSheet').click()
}
assert(!playing);profile=decode(storage.get(saveKey));
assert.equal(profile.slots['0-100'].parts.length,6);
assert.equal(profile.shift.length,6);
console.log('PASS 6 sheet jobs, all variants, draft continuation, scoring and teacher mode')
mapView();
const baseGallery=funds();
assert.equal(assemble('sub x10,x10,x8')[0].w,0x40850533);
assert.equal(assemble('here: beq x6,x0,here')[0].w,0x00030063);
assert.equal(assemble('here: bne x6,x0,here')[0].w,0x00031063);
const clockCPU=cpu(assemble('lw x6, 12(x5)'));clockCPU.r[5]=0x40000000;clockCPU.t=23456;execute(clockCPU,0);
assert.equal(clockCPU.r[6],23);
openGallery(15);
for(let id=15;id<=20;id++){
 assert.equal(m.gallery,id);
 $('check').click();assert($('next').hidden);
 const original=$('src').value;
 if(id===15){$('kind').value='XOR';$('kind').onchange();connect('H12','H2')}
 if(id===17){$('kind').value='D';$('kind').onchange();connect('H8','H7')}
 if(id===20){
  connect('H14','H15');
  const unsafe=assemble('lui x5, 0x40000\\naddi x6, x0, 3\\nsw x6, 4(x5)');
  assert.throws(()=>runGallery(m,unsafe,galleryCases(20)[2]),/Оба разрешения/);
 }
 if(![15,17].includes(id)){
  for(const b of $('galleryCases').kids)b.onclick();
  $('check').click();assert($('next').hidden,'bad starter '+id)
 }
 const fixed=original.replace('xori x6, x6, 0','xori x6, x6, 1').replace('x9, x0, 1   #','x9, x0, 6   #').replace('x9, x0, 500','x9, x0, 1000').replace('x0, count  #','x0, release  #').replace('x12, x0, 500','x12, x0, 2000').replace('xori x7, x7, 0','xori x7, x7, 3');
 $('src').value=fixed;$('src').oninput();
 mapView();profile=decode(storage.get(saveKey));openGallery(id);assert.equal($('src').value,fixed);
 for(const b of $('galleryCases').kids){
  b.onclick();assert($('galleryReport').textContent.startsWith('✓'),id+' '+$('galleryReport').textContent)
 }
 $('check').click();assert.equal(funds(),baseGallery+100*(id-14),$('msg').textContent);
 $('check').click();assert.equal(funds(),baseGallery+100*(id-14));$('next').click()
}
assert(!playing);
openGallery(15,true);assert.equal(m.kind,'OR');mapView();
assert.equal(profile.gallery.length,6);
console.log('PASS gallery 15–20, timer, two ports, draft restoration and repeated credit');
console.log('PASS free parts, independent buttons and lamps, network task and separate saves');
console.log('PASS 8 missions, progression, fund, cosmetics, draft restoration and invalid files')
`);
