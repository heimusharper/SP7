// SPDX-License-Identifier: AGPL-3.0-only
const lessons=[
 {title:'Дорожки платы',pins:['V5','C5','E5'],
  task:'Выбери «Провод». Нажми V5 и C5. Теперь выбери «＋ Щуп», коснись E5 и нажми «Записать замер».',
  why:'Буква слева задаёт ряд, число сверху — столбец. В пятом столбце отверстия A5–E5 соединены внутри платы. Нижняя группа F5–J5 отделена от них.',
  hint:'Шина V даёт 3,3 В. Шина Z — общий провод, с ним соединён чёрный щуп. Красный щуп измеряет напряжение относительно чёрного.',
  done:'3,3 В на E5. Провод входит в C5, а напряжение есть на всей группе A5–E5.'},
 {title:'Почему появился минус?',pins:['E5','Z1'],
  task:'Сначала предскажи знак показания. Нажми ⇄, чтобы поменять щупы местами. Запиши новый замер.',
  why:'Мультиметр вычитает напряжение чёрного щупа из напряжения красного. Раньше это было 3,3 − 0. Теперь красный окажется на земле.',
  hint:'Провод оставь на месте. После обмена щупами красное кольцо должно оказаться на Z1, чёрное — на E5.',
  done:'−3,3 В. Изменилась полярность измерения. Питание осталось прежним.'},
 {title:'Делитель напряжения',pins:['V8','C8','D8','Z8','A8'],
  task:'Выбери «Резистор». Поставь один между V8 и C8, второй между D8 и Z8. Нажми «＋ Щуп», затем A8. Запиши замер.',
  why:'Резистор ограничивает ток. Сопротивление измеряют в омах. Через два последовательных резистора течёт один и тот же ток. На равных сопротивлениях напряжение делится поровну.',
  hint:'Оба резистора по 330 Ом. C8 и D8 соединены внутри платы. Коснись красным щупом A8, чтобы измерить напряжение в середине цепи.',
  done:'1,65 В — ровно половина питания. По закону Ома ток равен 3,3 В / 660 Ом = 5 мА.'},
 {title:'Два регистра',pins:['A2'],
  task:'Нажми «Шаг» два раза. Под кодом следи за x5 и x6. Регистр — ячейка для числа внутри процессора.',
  why:'LUI помещает в x5 адрес блока портов. ADDI прибавляет число к регистру. В x0 всегда ноль, поэтому ADDI x6, x0, 1 запишет единицу в x6.',
  hint:'После первого шага x5 хранит 0x40000000. После второго x6 равен 1. Светодиод пока не горит, потому что процессор ещё не выполнил SW.',
  done:'В x6 уже 1, но на A2 ещё 0 В. Число попадёт на выход только после SW.'},
 {title:'Первый свет',pins:['A2','B2','B5','D10','D13'],
  task:'Во второй строке замени последнее число 0 на 1. Нажми «Собрать», затем трижды «Шаг». Запиши напряжение на A2.',
  why:'SW переносит значение x6 по адресу x5 + 4. Здесь это выход OUT0 на A2. Резистор ограничивает ток светодиода. Последняя команда JAL повторяет саму себя.',
  hint:'Вторая строка должна выглядеть так — addi x6, x0, 1. Третий шаг включает выход. Красный щуп на A2, чёрный на Z1.',
  done:'Лампа горит. Под нагрузкой на выходе около 3,23 В. Теперь можно искать обрыв на маяке.'}
];
function lessonMenu(){
 const finished=profile.trained===true;
 $('training').textContent=profile.lesson?'Продолжить · '+profile.lesson+' / 5':finished?'Повторить главу':'Начать обучение →';
 $('trainingNote').textContent=profile.lesson?lessons[profile.lesson-1].title:finished?'✓ Вводная глава пройдена':'Впервые на станции? Пять опытов от платы до первой программы.';
 $('trainingBar').hidden=!!(finished&&!profile.lesson);
 $('trainingReplay').hidden=!$('trainingBar').hidden
}
function openLesson(index,restore=false){
 const draft=restore?profile.slots.training:null;
 run=false;playing=true;story=false;activeLevel=100;
 $('home').hidden=true;$('lab').hidden=false;
 $('mission').value=0;$('level').value=100;
 $('mission').hidden=$('level').hidden=$('analysisPanel').hidden=$('check').hidden=true;
 $('campaignName').hidden=false;$('next').textContent=index===5?'На карту →':'Дальше →';
 $('again').textContent='Повторить опыт';
 start();
 profile.lesson=index;m.lesson=index;
 const l=lessons[index-1];
 document.body.dataset.lesson=String(index);
 $('speaker').textContent='МИРОН · ТЕХНИК';
 $('campaignName').textContent='00 / '+l.title;
 $('brief').textContent='Мирон · '+l.why;
 $('task').textContent=l.task;$('help').textContent=l.hint;
 $('lessonTips').textContent=l.hint;
 $('lessonFormula').textContent=['A5 — B5 — C5 — D5 — E5','U = U₊ − U₋','V → 330 Ω → A8 → 330 Ω → Z','',''][index-1];
 $('rack').hidden=$('instruments').hidden=$('labMode').hidden=true;
 $('resistor').hidden=index!==3;$('button').hidden=$('diode').hidden=true;
 $('wire').hidden=index!==1;
 $('src').readOnly=index!==5;
 $('src').value=index===5?lamp.replace('x0, 1','x0, 0'):lamp;
 $('lessonStep').textContent='ОПЫТ '+index+' / 5';
 $('mentor').hidden=index>=4;
 m.parts=index===2?[part('W','V5','C5')]:index>=4?preset(2).map(p=>p.t==='R'?{...p,r:330}:p):[];
 m.cache=[];lastBoard='';probe=index===2?'E5':index<=3?'A1':'A2';black='Z1';
 mode=index===1?'wire':index===3?'resistor':'probe';
 if(draft)restoreDraft(draft);else build();
 $('rack').hidden=$('instruments').hidden=$('labMode').hidden=true;
 if(!dirty)say(index===4?'Нажми «Шаг». Следующая команда показана под редактором.':'Следуй заданию Мирона. Подсвеченные гнёзда помогут найти контакты.');
 remember();window.scrollTo(0,0)
}
function finishLessonStep(){
 run=false;m.learned=true;say(lessons[m.lesson-1].done);$('next').hidden=false
}
function lessonMeasure(v){
 const k=m.lesson;
 const between=(p,a,b)=>(p.a===a&&p.b===b)||(p.a===b&&p.b===a);
 if(k===1){
  if(!m.parts.some(p=>p.t==='W'&&between(p,'V5','C5')))return say('Нужен провод между V5 и C5. Лишнее соединение можно отменить.');
  if(probe!=='E5'||black!=='Z1'||Math.abs(v-3.3)>.01)return say('Проверь красный щуп на E5 и чёрный на Z1.')
 }else if(k===2){
  if(probe!=='Z1'||black!=='E5'||Math.abs(v+3.3)>.01)return say('Поменяй щупы кнопкой ⇄ и запиши отрицательное напряжение.')
 }else if(k===3){
  const rs=m.parts.filter(p=>p.t==='R'&&p.r===330);
  if(!rs.some(p=>between(p,'V8','C8'))||!rs.some(p=>between(p,'D8','Z8'))||m.parts.length!==2)return say('Оставь два резистора по 330 Ом между V8 и C8, D8 и Z8.');
  if(probe!=='A8'||black!=='Z1'||Math.abs(v-1.65)>.01)return say('Измерь A8 относительно Z1 и запиши показание.')
 }else if(k===4)return say('В этом опыте нужны два нажатия «Шаг».');
 else{
  if(dirty||!m.c.writes||m.c.r[6]!==1||!m.c.out||amps(m)<2)return say('Проверь последнюю цифру ADDI. Собери программу и выполни первые три команды.');
  if(probe!=='A2'||black!=='Z1'||v<3.2)return say('Измерь выход A2 относительно Z1.')
 }
 finishLessonStep()
}
function lessonNext(){
 if(!m.learned)return;
 if(m.lesson<5)return openLesson(m.lesson+1);
 profile.trained=true;delete profile.lesson;delete profile.slots.training;
 playing=false;save();mapView()
}
function trainingPins(){
 if(!m.lesson)return '';
 return lessons[m.lesson-1].pins.map(k=>{
  const [x,y]=pins.get(k);
  return '<circle cx="'+x+'" cy="'+y+'" r="11" fill="none" stroke="#027866" stroke-width="2.5" stroke-dasharray="4 2"/>'
 }).join('')
}
$('training').onclick=$('trainingReplay').onclick=()=>openLesson(profile.lesson||1,true);
