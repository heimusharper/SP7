// Карта, экономика и сохранения. Баланс выводится из рекордов и приобретений.
const jobNames=['','Маяк погас','Запасной маяк','Сигнал у ворот','Блокировка шлюза','Память тревоги','Сумеречный свет','Помеха на линии','Вентиляция станции'];
const sectors=['Маяки','Шлюз','Радиорубка','Машинный зал'];
const radioLog=['',
 '«Вега» ждёт у входа в бухту. Измерь напряжение до ремонта и после, чтобы следующая смена нашла обрыв быстрее.',
 'Пока «Вега» идёт к причалу, займёмся запасным огнём. Выбери на складе резистор, с которым диод переживёт полярную ночь.',
 'Трактор с грузом у ворот. Водитель должен видеть огонь, пока дежурный держит кнопку. Сверь вход и выход на анализаторе.',
 'Вчера створка пошла вверх без разрешения дежурного. Проверь каждую комбинацию двух разрешений, включая случай, когда оба сняты.',
 'Ночью сработала тревога. К приходу смены лампа уже погасла. Сохрани сигнал по такту, пока оператор не нажмёт сброс.',
 'Лампы горят даже в полдень. Отрегулируй порог включения. Вместо датчика к стенду подключён потенциометр.',
 'При запуске генератора линия ловит короткую помеху. Сравни два импульса на осциллографе и подбери ёмкость фильтра.',
 'После запуска передатчика в машинном зале жарко. Подключи вентилятор и проверь защиту при выключении. Это последняя заявка смены.'
];
const people=['','Лада · диспетчер','Нина · склад','Лада · диспетчер','Мирон · техник','Лада · диспетчер','Нина · склад','Мирон · техник','Лада · диспетчер'];
const gearLog=['','Мультиметр и монтаж','LED и резисторы','Логический анализатор','Логические элементы U1','D-триггер','АЦП и потенциометр','Конденсаторы и генератор','ШИМ и силовой модуль'];
const saveKey='polus7-v7';
let profile={v:7,done:best.map(x=>x>0),best:[...best],slots:{},owned:[false,false],enabled:[false,false],selected:best.slice(1).findIndex(x=>!x)+1||8,tier:100};
let playing=false,story=false,activeLevel=100,storageOK=true,previousSave='',selected=1;
function unlocked(id){return id>=1&&id<=8&&profile.done.slice(1,id).every(Boolean)}
function shiftFunds(p){return [...p.shift||[],...p.gallery||[]].reduce((a,b)=>a+(b||0),0)}
function funds(){return shiftFunds(profile)+best.slice(1).reduce((a,b)=>a+b,0)-50*profile.owned[0]-100*profile.owned[1]}
function slotKey(id,level,feedback=false){return (feedback?'rc':id)+'-'+level}
function save(){
 profile.best=[...best];
 const json=JSON.stringify(profile);
 if(json===previousSave&&storageOK)return;
 try{
  if(window.polusDesktop){decode(json);window.polusDesktop.save(json)}
  else localStorage.setItem(saveKey,json);
  previousSave=json;storageOK=true}
 catch{storageOK=false}
 $('saveNote').textContent=storageOK?'Черновик сохранён':'В памяти • скачай прогресс на карте'
}
function remember(){
 if(!playing||m.demo)return;
 const s={id:m.id,level:activeLevel,src:$('src').value,parts:m.parts.map(p=>({...p})),entries:entries.slice(-12),probe,black};
 for(const k of ['score','analog','R','kind','driver','load','pot','before','after','dead','tripped'])s[k]=m[k]??false;
 if(needsTrace())s.proof=m.proof||0;
 if(m.sheet)s.work={index:m.sheetIndex,variant:m.variant,records:m.records,answer:$('answer').value||''};
 profile.slots[m.gallery?galleryKey(m.gallery,activeLevel):m.sheet?sheetKey(m.sheetIndex,activeLevel):m.lesson?'training':m.pair?'pair':slotKey(m.id,activeLevel,m.feedback)]=s;save()
}
function restoreDraft(s){
 if(!s)return;
 m.parts=s.parts.map(p=>({...p}));
 for(const k of ['score','analog','R','kind','driver','load','pot','before','after','dead','tripped'])m[k]=s[k];
 if(needsTrace()){
  m.proof=s.proof||0;
  if(m.id===5&&m.proof){
   const n=[1,3,7,15].indexOf(m.proof);
   m.sig={A:+(n<2),B:+(n>=1),R:+(n===3)};m.prev=m.sig.B;m.q=+(n===1||n===2)
  }
 }
 m.cache=[];m.last=-1;m.wave=null;m.curves=null;
 probe=s.probe;black=s.black;entries=[...s.entries];lastBoard='';
 $('res').value=m.R;$('kind').value=m.kind;$('driver').value=m.driver;$('load').value=m.load;
 $('rack').hidden=m.analog||![0,4,5].includes(m.id);
 setupScope();if(m.id!==1)$('src').value=s.src;
 const ok=build();
 if(ok&&m.id===1)advance(4);
 if(ok){say('Черновик восстановлен. Процессор перезапущен, стенд на паузе.');
 $('next').hidden=!(profile.done[m.id]&&m.id<8&&(!story||unlocked(m.id+1)))}
 draw()
}
function applyStyle(){
 document.body.dataset.meter=profile.enabled[0]?'yes':'no';
 document.body.dataset.room=profile.enabled[1]?'yes':'no'
}
function award(){
 const id=m.id,old=best[id];
 best[id]=Math.max(old,Math.round(m.score*100/activeLevel));profile.done[id]=true;
 profile.selected=profile.done.slice(1).findIndex(x=>!x)+1||8;
 remember();save();return best[id]-old
}
function shop(i){
 if(!profile.owned[i]){
  if(funds()<(i?100:50))return;
  profile.owned[i]=true
 }
 profile.enabled[i]=!profile.enabled[i];applyStyle();save();menu()
}
function menu(){
 lessonMenu();shiftMenu();galleryMenu();
 $('pairLab').textContent=(profile.pairDone===true?'✓ ':'')+'Два поста · Задание по сети';
 const n=profile.done.slice(1).filter(Boolean).length;
 $('bank').textContent='ФОНД • '+funds();
 $('count').textContent=n+' / 8';
 $('tier').value=profile.tier;
 for(let i=1;i<=8;i++){
  const b=$('job'+i);
  b.disabled=!unlocked(i);b.className=i===selected?'active':'';
  b.innerHTML='<small>'+String(i).padStart(2,'0')+'  '+(profile.done[i]?'✓ '+best[i]+'%':b.disabled?'ЗАКРЫТО':profile.slots[slotKey(i,profile.tier)]?'ЧЕРНОВИК':'ОТКРЫТО')+'</small>'+jobNames[i];
 }
 sectors.forEach((s,i)=>{
  const b=$('zone'+i),start=2*i+1;
  b.className=(profile.done[start]&&profile.done[start+1]?'lit ':'')+(Math.ceil(selected/2)===i+1?'selected':'');
  b.disabled=!unlocked(start);b.innerHTML='<i></i>'+s;
 });
 $('sender').textContent=people[selected].toUpperCase();
 $('jobTitle').textContent=jobNames[selected];$('dispatch').textContent=radioLog[selected];
 $('gear').textContent='На столе • '+gearLog[selected]+(selected===1&&profile.tier===150?' · анализатор и осциллограф':'');
 const draft=profile.slots[slotKey(selected,profile.tier)];
 $('launch').textContent=draft?'Продолжить работу →':'Принять заявку →';
 $('slotNote').textContent=draft?'Схема и код сохранены. Для старта с нуля выбери «Новая попытка» на стенде.':'За успешный ремонт — до 100 баллов в фонд станции.';
 const achievements=[['Первый свет',profile.done[1]],['Допуск к шлюзу',profile.done[3]&&profile.done[4]],['Чистый сигнал',profile.done[7]],['Точный расчёт',best.slice(1).includes(100)],['Полярная смена',n===8]];
 $('badges').innerHTML=achievements.map(([name,won])=>(won?'◆ ':'◇ ')+name).join('<br>');
 $('medalTitle').textContent='Знаки отличия • '+achievements.filter(x=>x[1]).length+' / 5';
 ['skin','room'].forEach((id,i)=>{
  const b=$(id),price=i?100:50;
  b.disabled=!profile.owned[i]&&funds()<price;
  b.textContent=(i?'Медная обшивка':'Бирюзовый прибор')+' · '+(profile.owned[i]?(profile.enabled[i]?'снять':'включить'):price)
 });
 $('homeNote').textContent=!storageOK?'Не удалось сохранить. Скачай прогресс перед закрытием.':n===8?'Все четыре участка работают. Смена завершена.':'Черновики сохраняются отдельно для каждой сложности. Для переноса скачай прогресс.'
}
function mapView(){
 delete document.body.dataset.lesson;
 closeGalleryPanel();delete document.body.dataset.demo;delete document.body.dataset.sheet;$('sheetNotes').hidden=true;
 run=false;remember();leavePair();playing=false;story=false;
 selected=unlocked(profile.selected)?profile.selected:1;
 $('home').hidden=false;$('lab').hidden=true;applyStyle();menu();window.scrollTo(0,0)
}
function choose(id){
 if(!unlocked(id))return;
 selected=id;profile.selected=id;save();menu()
}
function openLab(id,campaign,level=profile.tier,fresh=false,feedback=false,pair=false,work=null){
 closeGalleryPanel();delete document.body.dataset.demo;delete document.body.dataset.sheet;$('sheetNotes').hidden=true;
 $('wire').hidden=false;
 if(campaign&&!unlocked(id))return;
 remember();leavePair();run=false;playing=true;story=campaign;activeLevel=level;
 $('speaker').textContent='ДИСПЕТЧЕР ЛАДА';$('mentor').hidden=true;$('next').textContent='Дальше →';
 $('level').hidden=false;$('check').hidden=false;$('check').textContent='Проверить';
 $('mission').value=id;$('level').value=level;$('home').hidden=true;$('lab').hidden=false;
 $('mission').hidden=story;$('campaignName').hidden=!story;$('campaignName').textContent=jobNames[id]||'';
 $('level').disabled=story;
 $('analysisPanel').hidden=story&&id<3&&level!==150;
 $('again').textContent='Новая попытка';
 $('brief').textContent=story?people[id]+' • '+radioLog[id]:'Свободный выбор задания';
 $('resistor').hidden=story&&id<2;$('button').hidden=story&&id<3;$('diode').hidden=story&&id===1;
 $('mission').disabled=story;
 if(campaign)profile.selected=id;
 if(work){start();if(work.gallery)setupGallery(work,fresh);else setupSheet(work,fresh);remember();window.scrollTo(0,0);return}
 const draft=fresh?null:profile.slots[pair?'pair':slotKey(id,level,feedback)];
 start();if(feedback)setupFeedback();restoreDraft(draft);
 if(pair)setupPair(!!draft);
 if(!id&&!feedback&&!pair)setupFree();
 remember();window.scrollTo(0,0)
}
function decode(raw){
 const check=x=>{if(!x)throw Error('Файл не прошёл проверку формата 0.7.')};
 check(typeof raw==='string'&&raw.length<=2500000);
 const d=JSON.parse(raw);
 const arr=(x,n,fn)=>Array.isArray(x)&&x.length===n&&x.every(fn),bool=x=>typeof x==='boolean';
 check(d&&d.v===7&&arr(d.done,9,bool)&&arr(d.best,9,x=>Number.isInteger(x)&&x>=0&&x<=100));
 check(d.lesson===undefined||Number.isInteger(d.lesson)&&d.lesson>=1&&d.lesson<=5);
 check(d.trained===undefined||bool(d.trained));
 check(d.pairDone===undefined||bool(d.pairDone));
 check(!d.done[0]&&d.best[0]===0&&d.best.every((v,i)=>!v||d.done[i]));
 check(arr(d.owned,2,bool)&&arr(d.enabled,2,bool)&&d.enabled.every((v,i)=>!v||d.owned[i]));
 check(d.gallery===undefined||arr(d.gallery,6,x=>x===null||Number.isInteger(x)&&x>=0&&x<=100));
 check(d.shift===undefined||arr(d.shift,6,x=>x===null||Number.isInteger(x)&&x>=0&&x<=100));
 check(shiftFunds(d)+d.best.reduce((a,b)=>a+b)>=50*d.owned[0]+100*d.owned[1]);
 check([60,100,150].includes(d.tier)&&Number.isInteger(d.selected)&&d.selected>=1&&d.selected<=8);
 check(d.slots&&typeof d.slots==='object'&&!Array.isArray(d.slots)&&Object.keys(d.slots).length<=71);
 for(const [key,s] of Object.entries(d.slots)){
  check(s&&Number.isInteger(s.id)&&s.id>=0&&s.id<=9&&[60,100,150].includes(s.level)&&(key.startsWith('gallery-')?validGallery(key,s):key.startsWith('sheet-')?validWork(key,s):key==='training'&&d.lesson&&s.id===0&&!s.analog&&!s.kind||key==='pair'&&s.id===0&&!s.analog&&!s.kind||key===slotKey(s.id,s.level)||s.id===0&&s.analog===true&&key===slotKey(0,s.level,true)));
  check(s.proof===undefined||s.id===4&&Number.isInteger(s.proof)&&s.proof>=0&&s.proof<=15||s.id===5&&[0,1,3,7,15].includes(s.proof));
  check(typeof s.src==='string'&&s.src.length<=40000&&Number.isInteger(s.score)&&s.score>=0&&s.score<=s.level);
  check(pins.has(s.probe)&&pins.has(s.black)&&Array.isArray(s.entries)&&s.entries.length<=12&&s.entries.every(x=>typeof x==='string'&&x.length<100));
  check(['analog','dead','tripped','before','after'].every(k=>bool(s[k]))&&(s.id===0||s.analog===(s.id>=6)));
  check(['','D','NOT','AND','OR','XOR'].includes(s.kind)&&(!s.kind||(!s.analog&&[0,4,5].includes(s.id))));
  check(['MOS','NPN'].includes(s.driver)&&['M','K'].includes(s.load)&&Number.isFinite(s.pot)&&s.pot>=0&&s.pot<=100);
  const values=[47,330,1000,10000],seen=new Set(),types=new Set();
  check(values.includes(s.R)&&Array.isArray(s.parts)&&s.parts.length<=(s.id?50:96));
  for(const p of s.parts){
   check(p&&Object.values(modes).includes(p.t)&&(p.t==='C'?[.1,1,10]:values).includes(p.r));
   check((p.t!=='C'||s.analog&&s.id<8)&&(p.t!=='F'||s.id>=8));
   for(const k of [p.a,p.b]){check(pins.has(k)&&!seen.has(k));seen.add(k)}
   if(!['W','R'].includes(p.t)&&(s.id||s.analog||key==='pair'||!['K','L'].includes(p.t)))check(!types.has(p.t));
   types.add(p.t)
  }
 }
 return d
}
function downloadProfile(){
 remember();profile.best=[...best];
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([JSON.stringify(profile)],{type:'application/json'}));
 a.download='polus-7-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function initMenu(){
 setupSheetMenu();setupGalleryMenu();
 if(!window.polusDesktop)try{const raw=localStorage.getItem(saveKey);if(raw){profile=decode(raw);best=[...profile.best]}}
 catch{storageOK=false}
 for(let i=1;i<=8;i++)$('job'+i).onclick=()=>choose(i);
 for(let i=0;i<4;i++)$('zone'+i).onclick=()=>choose(2*i+1+(profile.done[2*i+1]?1:0));
 $('tier').onchange=()=>{profile.tier=+$('tier').value;save();menu()};
 $('skin').onclick=()=>shop(0);$('room').onclick=()=>shop(1);
 $('launch').onclick=()=>openLab(selected,true);
 $('teacher').onclick=()=>openLab(selected,false);
 $('feedbackLab').onclick=()=>openLab(0,false,profile.tier,false,true);
 $('pairLab').onclick=()=>openLab(0,false,100,false,false,true);
 $('bench').onclick=()=>openLab(0,false);
 $('powerBench').onclick=()=>openLab(9,false);
 $('map').onclick=mapView;
 $('saveNow').onclick=()=>{remember();say(storageOK?'Черновик сохранён.':'Сохранено в памяти. Скачай прогресс на карте.')};
 $('backup').onclick=downloadProfile;
 $('restore').onclick=()=>$('upload').click();
 $('upload').onchange=async()=>{
  const f=$('upload').files[0];if(!f)return;
  try{
   if(f.size>5000000)throw Error('Слишком большой файл.');
   const incoming=decode(await f.text());
   if(playing)return;
   if(!window.confirm('Заменить текущий прогресс и черновики загруженным файлом?'))return;
   profile=incoming;best=[...profile.best];save();mapView();
   $('homeNote').textContent=storageOK?'Прогресс восстановлен.':'Прогресс доступен в памяти до закрытия страницы.'
  }catch{$('homeNote').textContent='Не удалось прочитать сохранение 0.7. Текущий прогресс не изменён.'}
  finally{$('upload').value=''}
 };
 window.addEventListener('pagehide',remember);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)remember()});
 setInterval(remember,1500);mapView()
}
