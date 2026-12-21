// SPDX-License-Identifier: AGPL-3.0-only
// Timer register 12(x5) counts simulated milliseconds. A CPU tick is one µs.
const debounceCode=`lui x5, 0x40000
addi x9, x0, 1   # выдержка, мс
loop: lw x6, 0(x5)
beq x6, x7, stable
addi x7, x6, 0   # новый уровень
lw x8, 12(x5)    # время изменения
stable: lw x10, 12(x5)
sub x10, x10, x8
bltu x10, x9, loop
sw x7, 4(x5)
jal x0, loop`;
const holdCode=`lui x5, 0x40000
addi x9, x0, 500  # порог, мс
idle: lw x6, 0(x5)
beq x6, x0, idle
lw x7, 12(x5)
count: lw x6, 0(x5)
lw x8, 12(x5)
sub x8, x8, x7
bltu x8, x9, poll
addi x11, x0, 1
sw x11, 4(x5)     # сброс журнала
lw x7, 12(x5)
pulse: lw x8, 12(x5)
sub x8, x8, x7
sltiu x8, x8, 5
bne x8, x0, pulse
sw x0, 4(x5)
release: lw x6, 0(x5)
bne x6, x0, count  # куда ждать отпускания?
jal x0, idle
poll: bne x6, x0, count
jal x0, idle`;
const trafficCode=`lui x5, 0x40000
addi x7, x0, 1   # первый пост
addi x12, x0, 500 # пауза, мс
loop: lw x6, 0(x5)
beq x6, x0, loop
sltiu x8, x6, 3
bne x8, x0, grant
addi x6, x7, 0   # оба запросили
xori x7, x7, 0   # смена очереди
grant: sw x6, 4(x5)
lw x9, 12(x5)
green: lw x10, 12(x5)
sub x10, x10, x9
sltiu x11, x10, 500
bne x11, x0, green
sw x0, 4(x5)
lw x9, 12(x5)
pause: lw x10, 12(x5)
sub x10, x10, x9
bltu x10, x12, pause
jal x0, loop`;
const passCode=gate.replace('x6, x6, 0','x6, x6, 1');
const galleryJobs=[
 ['Два концевика','Мирон • Створка закрыта, а датчики спорят. Лампа должна показывать только расхождение.',
 'Выбери модуль U1 и подключи Y к IN0. Сними обе таблицы на анализаторе. При 00 и 11 тревоги нет.',
 'Исключающее ИЛИ даёт единицу при разных входах. Выход J12 нужно соединить с J2, например H12–H2.',passCode],
 ['Нормально замкнуто','Нина • Запасной датчик замыкает контакт в норме. При обрыве зажги красную лампу.',
 'Проводка исправна. Инвертируй бит в x6. Запиши на анализаторе размыкание и восстановление линии.',
 'XORI с единицей меняет 0 на 1 и 1 на 0. Кнопка имитирует замкнутый контакт.',gate.replace('andi','xori')],
 ['Старая квитанция','Лада • Пульт помнит вчерашний пропуск. Новое значение надо записать тем же тактом, без сброса.',
 'Установи D-триггер. Верни связь CLK с J7. Проверь запись 1 и 0, а также удержание при высоком CLK.',
 'Соедини H8 и H7. Анализатор меняет D и CLK. Q копирует D только на фронте 0 → 1. R остаётся нулём.',passCode],
 ['Один щелчок','Мирон • Счётчик принял одну посылку трижды. В первые 4 мс контакты дребезжат.',
 'Исправь выдержку x9. Меняй OUT0 после 5–10 мс устойчивого сигнала. Каждое включение считается посылкой.',
 'При изменении входа x8 запоминает время. SUB даёт длительность. Поставь 5 мс или чуть больше. Проверь и отпускание.',debounceCode],
 ['Длинное нажатие','Лада • Короткое касание стирает журнал. Оставь просмотр без сброса, пока не пройдёт секунда.',
 'Задай порог в x9. При удержании от 1 с выдай один импульс длиной 5 мс. Затем жди отпускания в цикле release.',
 '1000 мс составляют секунду. После выключения OUT0 команда BNE должна возвращаться к release, пока кнопка нажата.',holdCode],
 ['Встречное движение','Лада • Из двух тамбуров одновременно запросили проход. В галерее помещается одна тележка.',
 'Соедини H14 с H15 для IN1. При двух запросах чередуй 1 и 2. Дай каждому 500 мс прохода. Оба выхода должны гаснуть на 2 секунды.',
 'В портах два бита. Значение 3 на входе означает два запроса. XORI с 3 меняет 01 на 10 и обратно. Пауза x12 равна 2000 мс.',trafficCode]
];
const galleryKey=(id,level)=>'gallery-'+id+'-'+level;
function validGallery(key,s){
 const id=Number(key.split('-')[1]);
 return Number.isInteger(id)&&id>=15&&id<=20&&key===galleryKey(id,s.level)&&s.id===0&&!s.analog&&(!s.kind||id===15||id===17)
}
function galleryReady(){return profile.done.slice(1).every(Boolean)&&profile.shift?.every(x=>x!==null)}
function galleryMenu(){
 const ready=!!galleryReady(),done=(profile.gallery||[]).filter(x=>x!==null).length;
 $('galleryCount').textContent=ready?done+' / 6 · '+(done===6?'Проход разрешён':'Дежурный ждёт проверки блокировок'):'Откроется после ремонта щитовой';
 $('galleryJobs').hidden=!ready;
 $('galleryJobs').replaceChildren(...galleryJobs.map(([name],i)=>{
  const b=document.createElement('button'),score=profile.gallery?.[i];
  b.disabled=!ready||i>0&&profile.gallery?.[i-1]==null;
  b.textContent=(15+i)+' · '+name+(score!=null?' ✓ '+score+'%':b.disabled?' · закрыто':profile.slots[galleryKey(i+15,profile.tier)]?' · черновик':' →');
  if(!b.disabled&&score==null)b.className='active';
  b.onclick=()=>openGallery(15+i);return b
 }))
}
function setupGalleryMenu(){
 options('galleryPick',galleryJobs.map(([name],i)=>(i+15)+' · '+name));
 $('galleryTeacher').onclick=()=>$('galleryTools').hidden=!$('galleryTools').hidden;
 $('galleryOpen').onclick=()=>openGallery(15+Number($('galleryPick').value),true)
}
function closeGalleryPanel(){
 delete document.body.dataset.gallery;$('galleryPanel').hidden=true
}
function openGallery(id,demo=false,fresh=false){
 if(!demo&&(!galleryReady()||id>15&&profile.gallery?.[id-16]==null))return;
 openLab(0,false,profile.tier,fresh,false,false,{gallery:id,demo})
}
function galleryParts(id){
 if(id===15)return preset(4);
 if(id===17)return preset(5).filter(p=>p.a!=='H8');
 const parts=[...preset(3),part('W','J10','J2')];
 if(id===20)parts.push(part('W','V12','F12'),part('K','J12','J14'),part('R','A15','A11'),part('L','B11','B8'),part('W','A8','Z8'));
 return parts
}
function setupGallery({gallery:id,demo},fresh){
 const [title,brief,task,hint,code]=galleryJobs[id-15];
 Object.assign(m,{gallery:id,demo,parts:galleryParts(id),cache:[],kind:id===15?'OR':id===17?'AND':'',captures:[]});
 document.body.dataset.gallery=id;if(demo)document.body.dataset.demo='1';
 $('src').value=code;$('kind').value=m.kind;
 const draft=!demo&&!fresh&&profile.slots[galleryKey(id,activeLevel)];
 if(draft)restoreDraft(draft);else build();
 $('campaignName').hidden=$('galleryPanel').hidden=false;
 $('campaignName').textContent=id+' · '+title;
 $('brief').textContent=brief;$('task').textContent=task;$('help').textContent=hint;$('speaker').textContent='ГАЛЕРЕЯ · ПОСТ '+id;
 for(const k of ['mission','level','labMode','instruments','analysisPanel','next'])$(k).hidden=true;
 $('rack').hidden=id!==15&&id!==17;
 $('generic').textContent=id===20?'IN0 на J2, IN1 на J15. OUT0 на A2, OUT1 на A15. КН1 и КН2 запрашивают проход.':'Пуск и Шаг управляют стендом. Испытания ниже запускают копию программы с нулевого такта.';
 $('check').disabled=false;$('next').textContent=demo||id===20?'На карту →':'Следующая заявка →';
 $('galleryGuide').textContent='Каждая кнопка подаёт сигналы на копию твоей схемы. Сними все записи, затем нажми «Проверить».';
 clearGallery();draw();if(!dirty)say('Сравни сигналы на анализаторе под платой.')
}
function galleryCases(id){
 // Input changes are given as [time in µs, switch mask].
 const seq=(title,values)=>({title,events:values.map((v,i)=>[i*48,v]),end:48*values.length});
 const press=(title,d)=>({title,events:[[0,0],[10000,1],[10000+d,0]],end:d+40000});
 if(id===15)return [seq('Прямой обход',[0,1,3,2,0]),seq('Обратный обход',[0,2,3,1,0])];
 if(id===16)return [seq('Обрыв',[1,0,1]),seq('Восстановление',[0,1,0])];
 if(id===17)return [seq('Записать 1 → 0',[0,1,3,2,0,2]),seq('Удержать 0',[0,2,3,1,3,2])];
 if(id===18)return [
  {title:'Дребезг 4 мс',events:[[0,0],[3000,1],[4500,0],[5300,1],[6700,0],[7000,1],[27000,0],[28500,1],[30000,0]],end:45000},
  press('Удержание',200000),
  {title:'Два нажатия',events:[[0,0],[10000,1],[30000,0],[80000,1],[100000,0]],end:120000}];
 if(id===19)return [press('0,9 с',900000),press('1,0 с',1000000),press('3,0 с',3000000)];
 return [{title:'Запад',events:[[0,0],[10000,1],[510000,0]],end:650000},
 {title:'Восток',events:[[0,0],[10000,2],[510000,0]],end:650000},
 {title:'Оба поста',events:[[0,0],[10000,3]],end:5700000}]
}
function validateOutputs(q,out){
 const s=state(q);
 if(s.short||s.overload||s.port>8||s.loop)throw Error('Проверь замыкания и нагрузку выходов.');
 if(q.gallery===20){
  const lamps=q.parts.filter(p=>p.t==='L').sort((a,b)=>parseInt(a.a.slice(1))-parseInt(b.a.slice(1)));
  if(lamps.length!==2||!s.currents)throw Error('Восстанови два индикатора.');
  for(let i=0;i<2;i++){
   const current=s.currents.get(lamps[i]);
   if(out&(1<<i)?current<2||current>6:current>.1)throw Error('Проверь цепь индикатора OUT'+i+'.')
  }
 }else if(out?s.i<2||s.i>6:s.i>.1)throw Error('Проверь LED и резистор на OUT0.')
}
function runGallery(model,rom,test){
 const id=model.gallery,dual=id===20,logicJob=id===15||id===17;
 const q={...model,c:cpu(rom),sig:{A:0,B:0,R:0},q:0,prev:0,last:-1,cache:[],closedKeys:null};
 const buttons=q.parts.filter(p=>p.t==='K').sort((a,b)=>Number(a.a.slice(1))-Number(b.a.slice(1)));
 if(logicJob&&q.kind!==(id===15?'XOR':'D'))throw Error('Проверь выбор U1.');
 if(!logicJob&&buttons.length!==(dual?2:1))throw Error('Проверь число кнопок на плате.');
 const c=q.c,edges=[],points=[],events=test.events;
 let out=0,expectedQ=0,clk=0,error='';
 const fail=reason=>{if(!error)error=reason};
 for(let i=0;i<events.length;i++){
  const [time,mask]=events[i],until=events[i+1]?.[0]??test.end;
  const a=mask&1,b=mask>>1;
  q.sig={A:a,B:b,R:0};q.last=-1;q.cache=[];
  q.closedKeys=new Set(buttons.filter((_,k)=>mask&(1<<k)));
  if(!clk&&b)expectedQ=a;
  clk=b;
  const wanted=id===15?a^b:id===17?expectedQ:mask;
  const checkPins=()=>{
   validateOutputs(q,out);
   const s=state(q);
   if(logicJob&&(s.a!==a||s.b!==b||s.y!==wanted||id===17&&s.r!==0))throw Error('Проверь входы U1 и провод CLK/B на J7.');
   if(s.input!==wanted)throw Error(logicJob?'Сигнал U1 не дошёл до IN0. Проверь J12–J2.':dual?'Запросы не дошли до J2 и J15. Проверь проводку.':'Проверь связь кнопки с J2.')
  };
  checkPins();
  const pin=state(q).input;
  points.push([time,mask,pin,out]);
  const want=id===16?1-pin:pin;
  while(c.t<until){
   execute(c,pin);
   const now=c.out+(dual?2*c.out1:0);
   if(now!==out){
    if(edges.length>=80)throw Error('Слишком много переключений. Проверь цикл ожидания.');
    out=now;edges.push([c.t,out]);points.push([c.t,mask,pin,out]);
    if(out===3)throw Error('Оба разрешения включены на '+c.t+' мкс.');
    checkPins()
   }
   if(id<=17&&c.t-time>=16&&out!==want)fail('На '+c.t+' мкс ожидался OUT0 = '+want+'. Проверь программу.')
  }
 }
 if(!c.reads||(!c.writes&&id!==19))fail('Программа должна читать вход и писать в выход.');
 if(id>=18&&!c.timers)fail('Читай время командой LW с адреса 12(x5).');
 const rises=edges.filter(e=>e[1]).length;
 let note='';
 if(id===18){
  const stable=[];
  for(let i=1;i<events.length;i++){
   const [t,value]=events[i];
   if((events[i+1]?.[0]??test.end)-t>=5000&&value!==(stable.at(-1)?.[1]??0))stable.push(events[i])
  }
  if(stable.length!==edges.length||stable.some(([t,value],i)=>edges[i][1]!==value||edges[i][0]-t<5000||edges[i][0]-t>10100))fail('Уровень должен оставаться стабильным 5–10 мс перед переключением.');
  note='Счётчик посылок • '+rises
 }
 if(id===19){
  const long=events[2][0]-events[1][0]>=1000000;
  if(long?(edges.length!==2||Math.abs(edges[0][0]-events[1][0]-1000000)>100||Math.abs(edges[1][0]-edges[0][0]-5000)>100):edges.length!==0)fail(long?'Нужен один импульс длиной 5 мс через секунду. Проверь порог и ожидание отпускания.':'Короткое нажатие не должно сбрасывать журнал.');
  note='Журнал • '+(rises?'сброшен, импульсов '+rises:'записи сохранены')
 }
 if(dual){
  const both=events[1][1]===3;
  const expected=both?[1,0,2,0,1,0]:[events[1][1],0];
  if(edges.length!==expected.length||edges.some(([t,value],i)=>value!==expected[i]||Math.abs(t-(i?edges[i-1][0]:events[1][0])-(i?i%2?500000:2000000:0))>100))fail('Нужны разрешения по 500 мс и паузы по 2000 мс. При двух запросах начинай с запада и меняй очередь.');

  note='Разрешения • '+(edges.filter(e=>e[1]).map(e=>e[1]===1?'запад':'восток').join(' → ')||'нет')
 }
 return {id,test,points,edges,error,note}
}
function plotGallery({id,test,points,edges,error,note}){
 const lanes=id===20?['IN0','IN1','OUT0','OUT1']:id===15||id===17?[id===15?'A':'D',id===15?'B':'CLK',id===15?'Y / IN0':'Q / IN0','OUT0']:['IN0','OUT0'];
 const unit=id<18?1:1000,format=t=>Number((t/unit).toFixed(3));
 const X=t=>95+t*830/test.end;
 let svg='';
 for(let i=0;i<=5;i++){
  const t=i*test.end/5,x=X(t);
  svg+='<path stroke="#36584b" d="M'+x+' 5V130"/><text x="'+x+'" y="148" text-anchor="middle" fill="#dfceac">'+format(t)+'</text>'
 }
 lanes.forEach((name,i)=>{
  const y=30+i*(lanes.length===2?60:32),color=['#88eda7','#facb74','#abd7ff','#f2a4ad'][i];
  let path='';
  for(const [t,mask,input,out] of points){
   const value=(id===20?[input&1,input>>1,out&1,out>>1]:lanes.length===2?[input,out]:[mask&1,mask>>1,input,out])[i];
   path+=(path?'H'+X(t)+'V':'M95 ')+(y-value*18)
  }
  svg+='<text x="5" y="'+y+'" fill="'+color+'">'+name+'</text><path fill="none" stroke="'+color+'" stroke-width="2" d="'+path+'H925"/>'
 });
 $('galleryGraph').innerHTML=svg;
 $('galleryReport').textContent=(error?'✗ '+error:'✓ '+test.title)+'  '+note+'\nВремя, '+(unit===1?'мкс':'мс')+' · Выходы '+(edges.slice(0,12).map(([t,v])=>format(t)+' → '+v).join('   /   ')||'без изменений')
}
function clearGallery(){
 m.captures=[];$('galleryGraph').innerHTML='';
 $('galleryReport').textContent='Выбери испытание для записи.';galleryButtons()
}
function galleryButtons(){
 const tests=galleryCases(m.gallery);
 $('galleryProgress').textContent=m.captures.filter(Boolean).length+' / '+tests.length;
 $('galleryCases').replaceChildren(...tests.map((test,i)=>{
  const b=document.createElement('button');b.textContent=(m.captures[i]?'✓ ':'')+test.title;
  b.onclick=()=>{
   run=false;
   if(dirty&&!build()){$('galleryReport').textContent=$('msg').textContent;return}
   try{
    m.captures[i]=false;
    const r=runGallery(m,m.c.rom,test);
    m.captures[i]=!r.error;plotGallery(r);say(r.error||'Запись готова. Сравни входы и выходы.')
   }catch(e){$('galleryGraph').innerHTML='';$('galleryReport').textContent=e.message;say(e.message)}
   galleryButtons();draw()
  };
  return b
 }))
}
function submitGallery(){
 run=false;
 if(m.captures.filter(Boolean).length!==galleryCases(m.gallery).length)return say('Сними все записи на анализаторе. Каждый опыт должен получить отметку ✓.');
 // Change timing and input order for the acceptance run.
 const extra={
  15:{events:[[0,2],[60,0],[120,1],[180,3]],end:240},
  16:{events:[[0,0],[80,1],[120,0],[190,1]],end:250},
  17:{events:[[0,1],[50,3],[140,2],[190,0],[260,2]],end:330},
  18:{events:[[0,0],[12000,1],[16000,0],[31000,1],[72000,0]],end:96000},
  19:{events:[[0,0],[18000,1],[1017000,0]],end:1040000},
  20:{events:[[0,0],[73000,3]],end:5710000}
 };
 try{
  const result=runGallery(m,m.c.rom,{title:'Контрольный прогон',...extra[m.gallery]});
  if(result.error){plotGallery(result);return say('Контрольный прогон. '+result.error)}
 }catch(e){return say(e.message)}
 let message='Зачёт! ';
 if(!m.demo){
  const scores=profile.gallery??=Array(6).fill(null),i=m.gallery-15,old=scores[i]||0;
  scores[i]=Math.max(old,Math.round(m.score*100/activeLevel));remember();
  message+='Фонд +'+(scores[i]-old)
 }else message+='Показ без начисления баллов.';
 say(message);$('next').hidden=false
}
