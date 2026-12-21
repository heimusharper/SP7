// SPDX-License-Identifier: AGPL-3.0-only
// Static DC exercises. The file supplies data only, never scripts or markup.
const sheetKey=(i,level)=>'sheet-'+i+'-'+level;
const sheetName=(j,i)=>String(9+i).padStart(2,'0')+' · '+j.title;
function parseParts(list){
 const used=new Set();
 if(!Array.isArray(list)||list.length>32)throw Error('Нужен список из 0–32 деталей.');
 return list.map(line=>{
  if(typeof line!=='string')throw Error('Каждая деталь задаётся строкой.');
  const fields=line.trim().split(/\s+/),[t,a,b,r]=fields;
  if(!['W','R','L'].includes(t)||fields.length!==(t==='R'?4:3)||t==='R'&&![47,330,1000,10000].includes(+r))throw Error('Проверь деталь '+line);
  for(const p of [a,b]){
   if(!pins.has(p)||used.has(p))throw Error('Неверное или занятое гнездо '+p);
   used.add(p)
  }
  return part(t,a,b,r?+r:330)
 })
}
function signature(parts){
 return parts.map(({t,a,b,r})=>{
  const ends=[net(a),net(b)];
  if(t!=='L')ends.sort();
  return [t,...ends,t==='R'?r:0].join('/')
 }).sort().join('|')
}
function validateSheet(j){
 const text=x=>typeof x==='string'&&x.trim()&&x.length<=600;
 const range=a=>Array.isArray(a)&&a.length===2&&a.every(Number.isFinite)&&0<=a[0]&&a[0]<=a[1];
 const list=(a,n)=>Array.isArray(a)&&a.length>0&&a.length<=n;
 if(!j||![j.title,j.story,j.hint].every(text)||!list(j.variants,16))throw Error('Проверь title, story, hint и variants.');
 for(const v of j.variants){
  parseParts(v.start);
  if(!list(v.steps,12))throw Error('В варианте нужно 1–12 шагов.');
  if(v.leak!==undefined&&(!list(v.leak,2)||!pins.has(v.leak[0])||![1000,10000,100000].includes(v.leak[1])))throw Error('Проверь параметры утечки.');
  for(const s of v.steps){
   const parts=parseParts(s.layout),a=s.measure;
   if(!text(s.text)||!list(a,4)||a.length!==4||!pins.has(a[0])||!pins.has(a[1])||!Number.isFinite(a[2])||!Number.isFinite(a[3])||a[3]<=0)throw Error('Проверь текст шага и measure.');
   for(const k of ['current','independent'])if(s[k]!==undefined&&!range(s[k]))throw Error('Проверь диапазон '+k);
   if(s.choices!==undefined&&(!list(s.choices,12)||!s.choices.every(text)||!Number.isInteger(s.answer)||!s.choices[s.answer]))throw Error('Проверь варианты ответа.');
   const circuit=v.leak?[...parts,part('R',v.leak[0],'Z1',v.leak[1])]:parts;
   const result=solve(circuit,1,false);
   const u=result.voltage(a[0]),w=result.voltage(a[1]);
   if(u===null||w===null||Math.abs(u-w-a[2])>a[3]||sheetFault(s,parts,result,circuit))throw Error('Эталон не проходит проверку. '+s.text)
  }
 }
 return j
}
function sheetFault(s,parts,result,circuit){
 if(result.short||result.port>8)return 'Проверь питание и нагрузку выхода.';
 if(signature(parts)!==signature(parseParts(s.layout)))return 'Сверь соединения и номиналы с заданием. Лишние детали сними.';
 const ok=(i,r)=>i>=r[0]&&i<=r[1];
 if(s.current&&!ok(result.i,s.current))return 'Ток LED вне заданного диапазона.';
 if(s.independent){
  const lamps=parts.filter(p=>p.t==='L');
  if(lamps.length!==2||lamps.some(p=>!ok(solve(circuit.filter(other=>other!==p),1,false).i,s.independent)))return 'При снятии одной лампы вторая должна сохранять рабочий ток.'
 }
 return ''
}
function validWork(key,s){
 const w=s.work;
 if(!w||!Number.isInteger(w.index)||!Number.isInteger(w.variant)||key!==sheetKey(w.index,s.level)||s.id!==0||s.analog||s.kind)return false;
 const v=sheets[w.index]?.variants[w.variant];
 return !!v&&Array.isArray(w.records)&&w.records.length<=v.steps.length&&w.records.every(x=>typeof x==='string'&&x.length<100)&&typeof w.answer==='string'&&w.answer.length<5
}
function shiftMenu(){
 const ready=profile.done.slice(1).every(Boolean),done=(profile.shift||[]).filter(x=>x!==null).length;
 $('shiftCount').textContent=ready?done+' / 6 · '+(done===6?'Щитовая в работе. Все замеры в журнале.':'После оттепели в шкафах появилась вода. Нина ждёт замеры.'):'Откроется после восьми ремонтов первой смены';
 $('shiftJobs').hidden=!ready;
 $('shiftJobs').replaceChildren(...sheets.map((j,i)=>{
  const b=document.createElement('button'),score=profile.shift?.[i];
  b.disabled=!ready||i>0&&profile.shift?.[i-1]==null;
  b.textContent=sheetName(j,i)+(score!=null?' ✓ '+score+'%':b.disabled?' · закрыто':profile.slots[sheetKey(i,profile.tier)]?' · черновик':' →');
  if(!b.disabled&&score==null)b.className='active';
  b.onclick=()=>openSheet(i);return b
 }))
}
function options(target,items){
 $(target).replaceChildren(...items.map((text,i)=>{
  const el=document.createElement('option');el.textContent=text;el.value=String(i);return el
 }))
}
function setupSheetMenu(){
 options('demoPick',sheets.map(sheetName));
 $('shiftTeacher').onclick=()=>$('sheetTools').hidden=!$('sheetTools').hidden;
 $('demoOpen').onclick=()=>openSheet(-1,sheets[+$('demoPick').value]);
 $('template').onclick=()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(sheets[+$('demoPick').value],null,2)],{type:'application/json'}));
  a.download='polus-scenario.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 };
 $('readSheet').onclick=()=>$('sheetFile').click();
 $('sheetFile').onchange=async()=>{
  const f=$('sheetFile').files[0];if(!f)return;
  try{
   if(f.size>150000)throw Error('Предел 150 КБ.');
   const j=validateSheet(JSON.parse(await f.text()));
   $('sheetNote').textContent='Загружен опыт «'+j.title+'». Для повторения открой файл ещё раз.';
   if(!playing)openSheet(-1,j)
  }catch(e){$('sheetNote').textContent='Задание не открыто. '+e.message}
  finally{$('sheetFile').value=''}
 }
}
function openSheet(index,demo=null,fresh=false){
 if(!demo&&(!profile.done.slice(1).every(Boolean)||index>0&&profile.shift?.[index-1]==null))return;
 openLab(0,false,profile.tier,fresh,false,false,{index,demo})
}
function setupSheet({index,demo},fresh){
 const j=demo||sheets[index],draft=!demo&&!fresh&&profile.slots[sheetKey(index,activeLevel)];
 const variant=draft?draft.work.variant:Math.floor(Math.random()*j.variants.length);
 const v=j.variants[variant];
 Object.assign(m,{sheet:j,sheetIndex:index,demo:!!demo,variant,records:draft?[...draft.work.records]:[],
  leak:v.leak?part('R',v.leak[0],'Z1',v.leak[1]):null,parts:parseParts(v.start),cache:[]});
 document.body.dataset.sheet='1';if(demo)document.body.dataset.demo='1';
 $('campaignName').hidden=$('sheetNotes').hidden=false;
 $('campaignName').textContent=demo?'Практикум · '+j.title:sheetName(j,index);
 $('speaker').textContent='ЖУРНАЛ · ЩИТОВАЯ';$('brief').textContent=j.story;$('help').textContent=j.hint;
 $('src').readOnly=true;
 if(draft)restoreDraft(draft);
 $('src').value=lamp;build();advance(3);
 for(const id of ['mission','level','rack','instruments','labMode','analysisPanel','check','next'])$(id).hidden=true;
 $('generic').textContent='OUT0 на A2 включён. Замыкание шин −5 баллов. Выбор R задаёт номинал новой детали.';
 mode='probe';panel();showSheet(draft?draft.work.answer:'');
 say(demo?'Демонстрация • без записи в профиль.':'Работа в щитовой. Замеры сохраняются по шагам.')
}
function currentSteps(){return m.sheet.variants[m.variant].steps}
function showSheet(answer=''){
 const steps=currentSteps(),n=m.records.length,s=steps[n];
 $('sheetNumber').textContent='ЩИТОВАЯ • '+n+' / '+steps.length;
 $('observations').replaceChildren(...steps.slice(0,n+1).map((t,i)=>{
  const li=document.createElement('li');li.textContent=m.records[i]?'✓ '+m.records[i]:t.text;
  if(i===n)li.className='actual';return li
 }));
 $('task').textContent=s?s.text:'Все замеры записаны. Сдай ремонт по журналу.';
 $('answerBox').hidden=!s?.choices;
 options('answer',['Выбери ответ',...(s?.choices||[])]);$('answer').value=answer||'0';
 $('sheetStatus').textContent=s?'Выбери щупы и нажми «Записать замер».':'Можно сдавать.';
 $('submitSheet').hidden=false;$('continueSheet').hidden=true
}
function sheetEdited(){
 if(m.records.length===currentSteps().length)m.records.pop();
 showSheet($('answer').value)
}
function sheetMeasure(v){
 const s=currentSteps()[m.records.length];
 const report=t=>{say(t);$('sheetStatus').textContent=t};
 if(!s)return report('Все измерения уже в журнале.');
 const [red,minus,target,tol]=s.measure;
 if(net(probe)!==net(red)||net(black)!==net(minus))return report('Проверь точки измерения и полярность щупов.');
 const fault=sheetFault(s,m.parts,state(m),m.leak?[...m.parts,m.leak]:m.parts);
 if(fault)return report(fault);
 if(Math.abs(v-target)>tol)return report('Напряжение вне допуска. Проверь цепь.');
 if(s.choices&&+$('answer').value!==s.answer+1)return report('Проверь выбранный ответ по замерам.');
 m.records.push(entries.at(-1));showSheet();remember();say('Замер принят. '+$('task').textContent)
}
$('submitSheet').onclick=()=>{
 if(m.records.length!==currentSteps().length){$('sheetStatus').textContent='Сначала заверши замеры.';return}
 let message='Зачёт! ';
 if(!m.demo){
  const scores=profile.shift??=Array(6).fill(null),i=m.sheetIndex,old=scores[i]||0;
  scores[i]=Math.max(old,Math.round(m.score*100/activeLevel));remember();
  message+='Фонд +'+(scores[i]-old)
 }else message+='Демонстрация завершена.';
 $('submitSheet').hidden=true;$('continueSheet').hidden=false;
 $('continueSheet').textContent=m.demo||m.sheetIndex===5?'На карту →':'Следующая заявка →';
 $('sheetStatus').textContent=message;say('Журнал принят. '+(m.demo?'Можно вернуться на карту.':m.sheet.title+' ✓'))
};
$('continueSheet').onclick=()=>m.demo||m.sheetIndex===5?mapView():openSheet(m.sheetIndex+1);
