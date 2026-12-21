$('download').href=location.href;
const titles=['Собери делитель из двух одинаковых резисторов. Проверь напряжение в середине и поменяй щупы местами.','Маяк не горит. Запиши напряжение C5 относительно Z. Восстанови связь OUT0 с резистором и повтори замер.','Зажги запасной маяк. Измени число в ADDI, собери программу и подбери резистор для тока 2–6 мА.','Подключи кнопку к IN0. Исправь ANDI. Светодиод должен гореть только при нажатии.'];
const tips=['Поставь резисторы V8–C8 и D8–Z8. Красный щуп на A8, чёрный на Z1. Ожидается 1,65 В.','Соедини B2 с B5. Оба щупа можно оставить на месте.','В ADDI замени 0 на 1. Выбери 330 Ом и нажми «Изменить R1», затем «Пуск».','Соедини J10 с J2. В ANDI замени маску 0 на 1. Запусти программу и нажми КН.'];
titles.push('Открой шлюз только при двух разрешениях. Выбери модуль U1 и подай его выход на вход контроллера. Запиши на анализаторе четыре комбинации A и B.','Запомни тревогу D по нарастающему фронту CLK. Подключи сброс R. Запиши на анализаторе установку D, фронт CLK, удержание и сброс.');
tips.push('Выбери И. Соедини H12 с H2. На анализаторе нажимай «Снять 16 тактов» для каждой пары входов. Только при 11 все три дорожки Y, IN0 и OUT0 должны выйти на единицу.','Установи D-триггер. Соедини H15 с H9. На анализаторе включи D, затем CLK, выключи D и включи R. После каждого действия нажимай «Снять 16 тактов». Следи за Q.');
titles.push('Подключи движок потенциометра к ADC0. Свет должен гореть при коде ниже 512 и гаснуть начиная с 512. Исправь порог в программе.','Помеха длится 2 мс. Поставь конденсатор после резистора 10 кОм. Короткий импульс не должен включать LED, длинный должен включить его за 30 мс.');
tips.push('Провод H3–H11. В команде SLTIU замени 256 на 512. Запусти программу и сравни 49,9% с 50%.','Выбери 1 мкФ, поставь конденсатор между I11 и Z11. Сравни импульсы 2 и 100 мс. Порог на графике отмечен пунктиром на уровне 1,65 В.');
titles.push('Подключи вентилятор через ключ. При коде ADC0 ниже 512 выключай двигатель, иначе передавай код в ШИМ. Добавь защиту обмотки.','Сравни MOSFET и NPN. Запусти двигатель, затем исследуй включение и отпускание реле. Здесь нет штрафов.');
tips.push('Провод H9–H14. Диод от I14 к V14 полосой к V. В ADDI измени 768 на 512. Нажми «Пуск» и поменяй температуру.','Для NPN замени провод B2–H5 резистором 1 кОм. Установи диод I14–V14 и провод H9–H14. Подай 100%. Контакт реле соединит J12 и J13 через 5 мс.');
let m,run,h,pick,probe,entries,dirty,best=[0,0,0,0,0,0,0,0,0];
if(!window.polusDesktop)try{const a=JSON.parse(localStorage.getItem('pole7-best'));if(Array.isArray(a)&&[4,6,8,9].includes(a.length)&&a.every(x=>Number.isInteger(x)&&x>=0&&x<=100))best.splice(0,a.length,...a)}catch{}

function say(s){$('next').hidden=true;$('msg').textContent=s}
const taskSafety=$('generic').textContent;
function start(){
 let id=+$('mission').value;
 $('generic').textContent=id?taskSafety:'Выбор R задаёт номинал новой детали. «Изменить R1» меняет первый резистор. Перегрузка отмечается без списания деталей и баллов.';
 m={id,power:id>=8,load:'M',driver:'MOS',analog:id>=6,uc:0,pulse:0,pot:id>=8?25:50,kind:id===4?'OR':id===5?'D':'',sig:{A:0,B:0,R:0},q:0,prev:0,last:-1,R:id===2?1000:330,pressed:false,parts:preset(id),cache:[],score:+$('level').value,dead:false};
 if(m.power)powerReset(m);
 $('power').hidden=!m.power;$('driver').value='MOS';$('load').value='M';
 for(const k of ['diode','button','capacitor','capval','fix','key','led','amps','pulses','generic','portNotes'])$(k).hidden=m.power;
 $('fly').hidden=!m.power;
 setupScope();$('rack').hidden=id!==0&&id!==4&&id!==5;$('kind').value=m.kind;$('task').textContent=titles[id];$('help').textContent=tips[id];$('src').value=id===8?ventilation.replace('512','768'):id===9?ventilation:id===6?night:id===7?filterCode:id>=4?gate.replace("x6, x6, 0","x6, x6, 1"):id===3?gate:id<=1?lamp:lamp.replace('x0, 1','x0, 0');
 $('src').readOnly=id===1;$('res').value=m.R;$('check').disabled=!id||id===9;$('apply').disabled=false;
 entries=[];probe=id>=6?"J11":id>=4?"J12":id===1?'C5':'A2';black='Z1';mode=id===1?'probe':'wire';pick=null;edits=[];highlight='';
 build();if(id===1)advance(4);say(!id||id===9?'Свободный режим. Штрафы отключены.':id===1?'Щуп на C5. Запиши первый замер.':'Проверка запускает отдельную копию программы.');draw()
}
function build(){
 if(m.pair)m.approved=false;
 run=false;dirty=true;
 try{clearScope();m.c=cpu(assemble($('src').value));if(m.power)powerReset(m);dirty=false;h=[];say('Сборка готова. Нажми «Пуск» или «Шаг».');draw();return true}
 catch(e){say(e.message);draw();return false}
}
function advance(n){
 try{while(n--){if(!$('instruments').hidden&&(!m.analog||m.c.t%50===0))sample();const prev=m.c.out;let broken=tick(m);if(!m.id&&m.analog&&prev!==m.c.out)noteEdge();if(n<100)h.push([input(m),m.c.out,state(m).a,state(m).b,state(m).r,state(m).y]);if(broken){run=false;say('Светодиод сгорел. '+(m.id?'−10 баллов. ':'')+'Проверь R и замени деталь.');break}}}
 catch(e){run=false;say(e.message)}
 h=h.slice(-100);draw()
}
function resetLogic(){
 m.q=0;m.prev=0;m.last=-1;m.cache=[];h=[];
}
$('kind').onchange=()=>{
 forgetTrace();run=false;m.kind=$('kind').value;m.sig={A:0,B:0,R:0};resetLogic();
 say('Модуль заменён. Сигналы сброшены. Для исполнения программы нажми «Пуск».');draw()
};
for(let k of ['A','B','R'])$('sw'+k).onclick=()=>{
 m.sig[k]^=1;m.last=-1;draw()
};
function draw(){
 refreshKeys();refreshPair();refreshFeedback();refreshSpice();guard();panel();renderScope();if(m.power)showPower();
 const n=state(m),d=m.kind==='D';
 for(let k of ['A','B','R']){
  const el=$('sw'+k);el.disabled=!m.kind||(k==='R'&&!d)||(k==='B'&&m.kind==='NOT');
  el.textContent=(d?({A:'D',B:'CLK',R:'R'})[k]:k)+' • '+m.sig[k];el.className=m.sig[k]?'active':''
 }
 tracePanel();
 $('result').textContent=!m.kind?'U1 пуст':n.short?'Питание отключено':n.overload?'Перегрузка U1':n.loop?'Петля обратной связи':(d?'Q':'Y')+' = '+(n.y??'X')+'   IN0 = '+(n.input??'X');
 $('ports').textContent=d?'Источники D / CLK / R на J4 / J8 / J15. Входы U1 на J5 / J7 / J9. Выход Q на J12.':'Источники A и B на J4 и J8. Входы U1 на J5 и J7. Выход Y на J12. НЕ использует только A.';
 $('run').textContent=run?'Ⅱ Пауза':'▶ Пуск';$('key').setAttribute('aria-pressed',!!m.pressed);$('key').textContent=m.pressed?'КН • нажата':'КН • отпущена';
 $('score').textContent=m.lesson?'ОПЫТ '+m.lesson+' / 5':m.demo?'ДЕМО':m.gallery||m.sheet||m.id&&m.id!==9?m.score+' БАЛЛОВ':!m.id&&!m.pair&&!m.feedback?'∞ ДЕТАЛЕЙ':'СТЕНД';$('led').className=m.dead?'dead':amps(m)?'on':'';
 $('fix').disabled=!m.dead;$('amps').textContent=m.dead?'Обрыв LED':amps(m).toFixed(2)+' мА';
 if(state(m).currents)$('amps').textContent='Σ '+amps(m).toFixed(2)+' мА';
 if(!m.id&&!m.dead&&(state(m).currents?Math.max(...state(m).currents.values()):amps(m))>15)$('amps').textContent+=' • перегрузка LED';
 $('key').disabled=!m.parts.some(p=>p.t==='K');let c=m.c,ins=c.rom[c.pc/4];
 $('reg').innerText=dirty?'Требуется сборка':'x5  0x'+c.r[5].toString(16).padStart(8,'0')+'   x6  '+c.r[6]+(m.analog?'   x7  '+c.r[7]:'')+'\n'+(ins?'Строка '+(ins.n+1)+'  ·  0x'+ins.w.toString(16).padStart(8,'0'):'Конец программы');
 $('time').textContent=c.t+' мкс   /   10 мкс на деление';
 if(state(m).port>8&&!state(m).short)$('amps').textContent+=' • перегрузка OUT0';
 $('status').textContent=m.gallery?'Галерея шлюзов • '+(m.demo?'Демонстрация без сохранения':'Монтаж и код сохраняются') :m.sheet?'Щитовая • '+(m.demo?'Демонстрация без сохранения':'Замеры сохраняются в черновике'):'Лучшие результаты   '+best.slice(1).map((x,i)=>'0'+(i+1)+' • '+x+'%').join('   /   ');
 if(m.gallery){
  $('reg').innerText+='\nТаймер '+Math.floor(m.c.t/1000)+' мс · x7 '+c.r[7]+' · x8 '+c.r[8]+(m.gallery===20?' · OUT1 '+c.out1:'');
  return
 }
 const height=m.kind?264:104;
 $('trace').setAttribute('viewBox','0 0 960 '+height);
 $('trace').setAttribute('class',m.kind?'expanded':'');
 let svg='';for(let i=0;i<=10;i++)svg+='<path stroke="#28493a" d="M'+(140+80*i)+' 0v'+height+'"/>';
 const channels=m.kind?(d?[2,3,4,5,0,1]:[2,3,5,0,1]):[0,1];
 for(let row=0;row<channels.length;row++){
 let ch=channels[row];
 let c=['#8bff9a','#ffdb68','#8bdbff','#ffbf80','#f39cba','#b5fca9'][ch],y=38+row*(m.kind?43:52);
 svg+='<text x="0" y="'+(y-8)+'" fill="'+c+'">'+(['IN0','OUT0',d?'D':'A',d?'CLK':'B','R',d?'Q':'Y'][ch])+'</text>';
 let line='';h.forEach((v,i)=>{let x=140+8*i;line+=(i?'V':'M'+x+' ')+(y-28*(v[ch]??.5))+'h8'});
 if(line)svg+='<path stroke="'+c+'" stroke-width="3" fill="none" d="'+line+'"/>'
 }$('trace').innerHTML=svg
}
$('record').onclick=()=>{
 const v=reading();if(v===null){if(m.sheet)$('sheetStatus').textContent=state(m).short?'Короткое замыкание. Проверь шины.':'Контакт плавает. Проверь подключение.';say('Контакт плавает. Выбери другую точку.');return}
 if(m.id===1&&net(probe)==='u5'&&net(black)==='Z'){if(Math.abs(v)<.05&&m.c.out)m.before=true;if(m.before&&amps(m)>2&&v>2)m.after=true}
 entries.push(probe+'−'+black+' '+meterFmt(v)+' В');panel();if(m.lesson)return lessonMeasure(v);if(m.sheet)return sheetMeasure(v);say('Замер записан.')
};
$('src').oninput=()=>{forgetTrace();if(m.pair)m.approved=false;run=false;dirty=true;say('Код изменён. При запуске он будет собран заново.');draw()};
$('build').onclick=$('reset').onclick=build;
$('run').onclick=()=>{if(dirty&&!build())return;run=!run;draw()};
$('step').onclick=()=>{
 if(dirty&&!build())return;
 run=false;
 if(m.lesson===4&&m.c.t>=2)return finishLessonStep();
 advance(1);
 if(m.lesson===4&&m.c.t===1)say('x5 хранит адрес портов. Нажми «Шаг» ещё раз, чтобы выполнить ADDI.');
 if(m.lesson===4&&m.c.t===2&&m.c.r[6]===1)finishLessonStep();
 if(m.lesson===5&&m.c.writes)say(m.c.out?'OUT0 включён. Нажми «Записать замер».':'OUT0 равен нулю. Проверь число в ADDI.')
};
$('key').onclick=()=>{m.pressed=!m.pressed;invalidateBasis();draw()};
$('mission').onchange=()=>openLab(+$('mission').value,false,activeLevel);
$('level').onchange=()=>openLab(m.id,false,+$('level').value,false,m.feedback);
$('again').onclick=()=>{if(m.lesson)return openLesson(m.lesson);if(m.gallery){if(window.confirm('Восстановить начальную схему и программу?'))openGallery(m.gallery,m.demo,true);return}if(m.sheet){if(window.confirm('Начать этот опыт заново? Записи текущей попытки будут сброшены.'))openSheet(m.sheetIndex,m.demo?m.sheet:null,true);return}if(window.confirm('Начать заново? Схема и код этой попытки будут заменены. Лучший результат сохранится.'))openLab(m.id,story,activeLevel,true,m.feedback,m.pair)};
$('fix').onclick=()=>{m.dead=false;m.c.hot=0;say('Установлен новый светодиод.');draw()};
$('next').onclick=()=>m.gallery?m.demo||m.gallery===20?mapView():openGallery(m.gallery+1):m.lesson?lessonNext():openLab(m.id+1,story,activeLevel);
$('check').onclick=()=>{
 if(m.gallery)return submitGallery();
 if(m.pair)return checkPair();
 run=false;if(dirty&&!build())return;
 try{let err=verify(m,m.c.rom);if(err)say(err);
 else if(needsTrace()&&m.proof!==15){
  say('Нужны замеры на анализаторе. '+traceInstruction());
  $('analysisPanel').scrollIntoView?.({block:'center'})
 }
 else{const delta=award();
 say('Зачёт! '+['','С «Веги» передают «Видим огонь!»','Мирон записал в журнал «Оба огня исправны».','Сигнал у ворот исправен.','Блокировка шлюза работает.','Тревога сохраняется и сбрасывается.','Сумеречный свет настроен.','Фильтр подавляет помеху.','Вентиляция работает. Машинный зал в строю!'][m.id]+' Фонд +'+delta+(profile.done.slice(1).every(Boolean)?' • Смена завершена!':''));$('next').hidden=m.id===8}}
 catch(e){say(e.message)}draw()
};
for(let key of ['driver','load'])$(key).onchange=()=>{
 run=false;m[key]=$(key).value;powerReset(m);clearScope();m.c=cpu(m.c.rom);h=[];say('Стенд переключён. Проверь монтаж перед пуском.');draw()
};
function showPower(){
 const n=state(m);
 const motor=m.load==='M',duty=m.c.duty;
 $('pwm').textContent='ШИМ '+(duty===null?'выкл.':duty+' / '+(100*(duty===1023?1:duty/1024)).toFixed(1)+'%')+'  •  '+(1000*m.loadI).toFixed(1)+' мА';
 const blades=[0,72,144,216,288].map(a=>'<path transform="rotate('+a+' 55 55)" d="M51 53 Q23 35 46 14 Q63 8 68 19 Q51 28 59 51Z" fill="#94b7a5" stroke="#bfd3be"/>').join('');
 $('motorArt').innerHTML=motor?'<circle cx="55" cy="55" r="51" fill="#0c1618" stroke="#a98861" stroke-width="4"/><g transform="rotate('+m.angle+' 55 55)">'+blades+'</g><circle cx="55" cy="55" r="11" fill="#d6984a" stroke="#f3ce88" stroke-width="3"/>':'<g stroke="#efc787" stroke-width="5" fill="none"><path d="M5 31H24L86 '+(m.contact?31:9)+' M86 31H105"/><path d="M6 80H20Q30 39 40 80Q50 39 60 80Q70 39 80 80H105"/></g><circle cx="86" cy="31" r="6" fill="'+(m.contact?'#83ff94':'#eb9d45')+'"/>';
 $('coil').textContent='J14 • '+(n.short?'—':fmt(n.voltage('J14'))+' В');
 $('speed').value=motor?m.speed:+m.contact;
 $('motor').textContent=motor?'Скорость • '+Math.round(3000*m.speed)+' об/мин':'Контакт J12–J13 • '+(m.contact?'замкнут':'разомкнут');
 $('powerInfo').textContent=m.fault||n.fault||(n.short?'Питание отключено':!n.connected?'Подключи J9 к J14.':!n.protected?'Нет защиты обмотки.':n.clamped?'Ток идёт через диод.':'Защитный диод установлен.');
 $('pinout').textContent='J5 — '+(m.driver==='MOS'?'затвор':'база, нужен резистор 1 кОм')+', J9 — '+(m.driver==='MOS'?'сток':'коллектор')+'. Второй вывод обмотки J14. Первый соединён с V. Исток или эмиттер на Z.'
}
