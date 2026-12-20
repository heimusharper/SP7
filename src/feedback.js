// SPDX-License-Identifier: AGPL-3.0-only
const oscillator=`lui x5, 0x40000
addi x8, x0, 341   # нижний порог
addi x9, x0, 682   # верхний порог
addi x7, x0, 1
high: sw x7, 4(x5)
charge: lw x6, 8(x5)
bltu x6, x9, charge
sw x0, 4(x5)
drain: lw x6, 8(x5)
bltu x8, x6, drain
jal x0, high`;

function setupFeedback(){
 m.feedback=true;m.analog=true;m.R=10000;
 m.parts=[part('R','B2','H11',10000),part('C','I11','Z15',1)];
 probe='J11';black='Z1';$('res').value=m.R;
 $('mission').hidden=true;$('campaignName').hidden=false;
 $('campaignName').textContent='Автогенератор RV32I';
 $('rack').hidden=true;$('src').value=oscillator;
 $('brief').textContent='OUT0 → резистор → конденсатор → ADC0 → программа. Запиши 50 мс и сравни каналы осциллографа.';
 $('task').textContent='Заряди конденсатор до кода 682 и разряди до 341. Уменьши R1 в десять раз. Как изменится частота?';
 $('help').textContent='На A2 виден выход, на J11 — напряжение конденсатора. LW читает код АЦП. SW меняет направление тока. Время первой зарядки больше последующих.';
 setupScope();build()
}

// Superposition of two independently switched sources and a test current.
// The capacitor voltage is the only dynamic state in this linear network.
function spiceCurve(model){
 const {zero,high,pulse,shift,resistance,pin}=model.basis;
 const cap=model.cap;
 const dc=zero.map((v,i)=>v+model.c.out*(high[i]-v)+model.pulse*(pulse[i]-v));
 const target=dc[pin(cap.a)]-dc[pin(cap.b)];
 const scale=1/(resistance*0.0001);
 const fraction=-Math.expm1(-1/(resistance*cap.r));
 return uc=>({
  voltage:p=>{
   const i=pin(p);
   return i===null?null:dc[i]+shift[i]*scale*(uc-target)
  },
  next:uc+(target-uc)*fraction
 })
}
function invalidateBasis(){
 if(!m.basis&&!m.pendingBasis&&!m.basisError)return;
 m.basis=null;m.pendingBasis=null;m.basisError='';
 m.curves=null;m.wave=null;run=false;clearScope()
}
async function connectBasis(){
 if(m.basis){invalidateBasis();draw();return}
 run=false;
 const owner=m,token={};
 m.pendingBasis=token;m.basisError='';draw();
 try{
  if(m.parts.filter(p=>p.t==='C').length!==1||m.parts.some(p=>!['C','R','W','K'].includes(p.t)))
   throw Error('Для этой модели нужны один C и линейные компоненты без LED.');
  const {job,pin}=snapshotSpice(m,'J11','Z1',0,true);
  if(!job.parts.some(p=>p[0]==='C'))throw Error('Выводы конденсатора замкнуты.');
  if(pin('J11')===null)throw Error('Подключи ADC0 на J11.');
  const result=await window.polusDesktop.simulate(job);
  if(m!==owner||m.pendingBasis!==token||!playing)return;
  if(result.error)throw Error(result.error);
  if(!(result.resistance>0))throw Error('Не удалось определить сопротивление.');
  m.basis={...result,pin};run=false;resetNet(m);clearScope()
 }catch(err){if(owner.pendingBasis===token)owner.basisError=err.message}
 finally{
  if(owner.pendingBasis===token)owner.pendingBasis=null;
  if(m===owner&&playing)draw()
 }
}
function noteEdge(){
 marks.push([m.c.t-1,m.c.out]);
 if(marks.length>256)marks.shift()
}
function cycleText(){
 const rising=marks.filter(e=>e[1]===1);
 // The initial charge starts at zero, outside the two switching thresholds.
 if(rising.length<3)return 'Для измерения периода запиши три нарастающих фронта OUT0.';
 const period=rising.at(-1)[0]-rising.at(-2)[0];
 return 'Период '+(period/1000).toFixed(3)+' мс   ·   Частота '+(1e6/period).toFixed(2)+' Гц'
}
function refreshFeedback(){
 const visible=!m.id&&m.analog;
 $('feedbackPanel').hidden=!visible;
 if(!visible)return;
 $('basisBtn').hidden=!window.polusDesktop;
 $('basisBtn').disabled=!!m.pendingBasis;
 $('captureRC').disabled=!!m.pendingBasis;
 $('basisBtn').textContent=m.basis?'На встроенную модель':'Подключить BetterSPICE';
 $('basisStatus').textContent=m.pendingBasis?'Расчёт модели…':m.basis?
  'BetterSPICE · τ = '+(m.basis.resistance*m.cap.r/1000).toFixed(3)+' мс':
  'Встроенная модель · '+(m.basisError||'шаг 1 мкс');
 $('cycleStats').textContent=cycleText()+'   ·   Чтений ADC0: '+m.c.adcReads
}
$('basisBtn').onclick=connectBasis;
$('captureRC').onclick=()=>{
 if(!build())return;
 m.uc=0;m.pulse=0;resetNet(m);
 $('span').value=50;$('ch1').value='A2';$('ch2').value='J11';
 advance(50000);sample();cursor=1;draw();
 if(m.c.t===50000)say('Записано 50 мс. CH1 — выход A2, CH2 — вход J11. Нажми на график для измерения.');
 $('feedbackPanel').scrollIntoView?.({block:'start'})
};
