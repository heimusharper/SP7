// SPDX-License-Identifier: AGPL-3.0-only
const freeTask='Для цифровых схем выбери модуль U1. Для работы с АЦП и конденсатором переключись в аналоговый режим.';
const freeHelp='OUT0 выведен на A2, IN0 на J2. Пример программы переключает выход в единицу. Все детали бесплатны.';
function setupFree(){
 $('campaignName').hidden=false;$('campaignName').textContent='Свободный режим';
 $('mission').hidden=true;$('level').hidden=true;
 $('brief').textContent='Запас деталей не ограничен. Все приборы доступны. Собирай схему, пиши код и запускай его по шагам или непрерывно.';
 $('check').hidden=true;
 $('again').textContent='Очистить стенд';
 if(!m.analog)$('task').textContent=freeTask;
 if(!m.analog)$('help').textContent=freeHelp;
 $('score').textContent='∞ ДЕТАЛЕЙ';
 say('Свободное проектирование. Схема и программа сохраняются автоматически.')
}
function leavePair(){
 if(!m?.pair)return;
 m.online=false;m.pair=false;
 window.polusDesktop?.pair?.('stop').catch(()=>{})
}
function setupPair(restored){
 Object.assign(m,{pair:true,rx:0,online:false,peerReady:false,remote:0,stage:0,cache:[],approved:false});
 $('mission').hidden=true;$('level').hidden=true;
 $('campaignName').hidden=false;$('campaignName').textContent='Два поста';
 $('rack').hidden=true;$('labMode').hidden=true;
 $('brief').textContent='Мирон · У маяка и в диспетчерской поставили одинаковые пульты. Соберите по одному. Ваша кнопка зажигает лампу напарника, его кнопка — вашу.';
 $('task').textContent='Подай кнопку на IN0 (J2). Программа должна повторять её состояние на OUT0 (A2). Подключи OUT0 к TX (J15). От RX (J16) запитай LED через резистор. После проверки по очереди нажмите и отпустите КН.';
 $('help').textContent='Кнопка между V2 и H2. Провод B2–H15. Резистор 330 Ом между H16 и H10. LED от I10 к Z10, анод первым. В программе проверь маску ANDI для младшего бита.';
 $('check').textContent='Проверить пост';$('check').disabled=false;
 $('pairConnect').hidden=!window.polusDesktop?.pair;
 $('pairGuide').hidden=$('pairConnect').hidden;
 $('lineState').textContent=window.polusDesktop?.pair?'Нет связи':'В HTML доступна проверка схемы. Сеть работает в приложении.';
 $('leaveLine').hidden=true;$('lanCode').value='';
 if(!restored){$('src').value=gate;build()}
 const owner=m;
 window.polusDesktop?.pair?.('addresses').then(list=>{
  if(m===owner&&m.pair)$('lanLocal').replaceChildren(...list.map(ip=>new Option(ip,ip)))
 }).catch(()=>{if(m===owner)$('lineState').textContent='Проверь сетевой адаптер.'});
 say('Оба поста должны пройти проверку. Для зачёта обменяйтесь сигналами.');draw()
}
function verifyPost(parts,rom){
 if(!['K','W','R','L'].every(t=>parts.some(p=>p.t===t)))throw Error('Нужны кнопка, провод, резистор и светодиод.');
 for(const rx of [0,1]){
  const c=cpu(rom);
  for(const pressed of [false,true,false]){
   const states=[0,1].map(out=>solve(parts,out,pressed,false,{pair:true,rx}));
   for(const [out,s] of states.entries()){
    if(s.short||s.overload||s.port>8||s.i>8)throw Error('Замыкание или перегрузка. Проверь резистор и выводы.');
    if(s.input!==+pressed)throw Error('Кнопка должна менять уровень IN0 на J2.');
    if(bit(s.voltage('J15'))!==out)throw Error('Соедини OUT0 с TX. Уровень должен зависеть от программы.');
    if(rx?s.i<2||s.i>6:s.i>.1)throw Error('Лампа должна получать 2–6 мА только при RX = 1.')
   }
   for(let i=0;i<256;i++){
    execute(c,states[c.out].input);
    if(i>=128&&c.out!==+pressed)throw Error('OUT0 не повторяет кнопку. Проверь чтение, маску ANDI и запись.')
   }
  }
  if(!c.reads||!c.writes)throw Error('Используй LW для IN0 и SW для OUT0.')
 }
}
function checkPair(){
 if(!m.pair)return;
 run=false;m.approved=false;m.stage=0;
 try{
  if(m.dead)throw Error('Замени сгоревший LED.');
  const rom=assemble($('src').value);
  verifyPost(m.parts,rom);
  if(!build())return;
  m.approved=true;run=true;
  say('Пост исправен. Программа запущена. После подключения и проверки обоих постов обменяйтесь сигналами.')
 }catch(err){say(err.message)}
 draw()
}
function refreshPair(){
 $('pairPanel').hidden=!m.pair;
 if(!m.pair)return;
 const s=state(m),tx=s.short?null:bit(s.voltage('J15'));
 const ok=!!(run&&!dirty&&m.approved&&!m.dead&&!s.short&&tx!==null&&!s.overload);
 if(!m.online||!ok||!m.peerReady)m.stage=0;
 else if(m.stage===0&&!m.rx&&s.i<.1)m.stage=1;
 else if(m.stage===1&&m.rx&&s.i>=2&&s.i<=6)m.stage=2;
 else if(m.stage===2&&!m.rx&&s.i<.1)m.stage=3;
 const bits=''+(tx??0)+(+ok)+m.stage;
 if(m.online&&bits!==m.sent){m.sent=bits;window.polusDesktop.signal(bits)}
 const done=m.stage===3&&m.remote===3;
 if(done&&!m.credited){
  m.credited=true;profile.pairDone=true;remember();
  $('pairLab').textContent='✓ Два поста · Задание по сети';
  say('Зачёт! Маяк и диспетчерская обменялись сигналами.')
 }
 $('lineBits').textContent='TX '+(tx??'X')+' →   ← RX '+(m.online?m.rx:'—')+'  ·  LED '+s.i.toFixed(2)+' мА';
 $('lineProgress').textContent=!ok?'Проверь свой пост и запусти код':!m.online?'Пост готов · подключись':!m.peerReady?'Ожидаем проверку напарника':done?'✓ Обмен завершён':
  'Приём: '+['жду 0','жду 1','жду 0','✓'][m.stage]+'  ·  Напарник: '+['ждёт 0','ждёт 1','ждёт 0','✓'][m.remote]
}
function pairEvent(event){
 if(!m?.pair)return;
 const line=$('lineState');
 if(event.status==='signal'){
  if(!m.online)return;
  m.rx=+event.bits[0];m.peerReady=event.bits[1]==='1';m.remote=+event.bits[2]
 }else{
  m.sent='';m.online=event.status==='online';m.rx=m.stage=m.remote=0;m.peerReady=false;
  $('pairConnect').hidden=event.status!=='closed';$('leaveLine').hidden=!$('pairConnect').hidden;
  line.textContent=event.status==='waiting'?'IP '+event.ip+'  ·  Код '+event.code:
   m.online?'В сети · '+event.ip:event.status==='connecting'?'Подключение…':event.message||'Нет связи'
 }
 draw()
}
async function pairControl(action){
 const owner=m;
 if(!owner?.pair)return;
 try{
  const ip=(action==='host'?$('lanLocal'):$('lanIP')).value.trim();
  const code=$('lanCode').value.trim();
  if(action==='join'&&!/^\d{8}$/.test(code))throw Error();
  await window.polusDesktop.pair(action,ip,code);
  if(action==='stop'&&owner===m)pairEvent({status:'closed'})
 }catch{if(owner===m)pairEvent({status:'closed',message:'Проверь локальный IPv4 и восемь цифр кода.'})}
}
window.polusDesktop?.receive?.(pairEvent);
$('hostLine').onclick=()=>pairControl('host');
$('joinLine').onclick=()=>pairControl('join');
$('leaveLine').onclick=()=>pairControl('stop');
$('testLine').onclick=checkPair;
function refreshKeys(){
 const keys=m.parts.filter(p=>p.t==='K');
 const multi=!m.id&&!m.pair&&!m.analog&&keys.length>1;
 $('key').hidden=m.power||multi;$('keys').hidden=!multi;
 if(!multi)return;
 if(!m.closedKeys){
  m.closedKeys=new Set();m.pressed=false;m.cache=[];m.last=-1;
  $('keys').replaceChildren(...keys.map((p,i)=>{
   const b=document.createElement('button');
   b.textContent='КН'+(i+1)+' · '+p.a+'–'+p.b;
   b.onclick=()=>{
    if(m.closedKeys.has(p))m.closedKeys.delete(p);else m.closedKeys.add(p);
    b.className=m.closedKeys.has(p)?'active':'';
    b.setAttribute('aria-pressed',m.closedKeys.has(p));
    m.keysVersion=(m.keysVersion||0)+1;m.cache=[];m.last=-1;draw()
   };
   return b
  }))
 }
}
