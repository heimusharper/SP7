// SPDX-License-Identifier: AGPL-3.0-only
const prologuePages=[
 {image:'arrival',place:'БЕРЕГОВОЙ МЫС  /  16:40',title:'Первая смена за двадцать лет',
  caption:'Слева направо — Лада, Мирон и Нина',
  text:'Вездеход останавливается у ворот «Полюса-7». Пока Мирон и Нина сгружают аппаратуру, Лада ловит по рации голос с борта «Веги».',
  line:'— Мы у входа в бухту. Берег в тумане. Когда ждать огня?'},
 {image:'archive',place:'ИЗ ЖУРНАЛА ЗИМОВКИ  /  1972',title:'Парень с двумя лампами',
  caption:'«Полюс-7»  /  Первая зимовка',
  text:'Из журнала выпадает фотография. Лада смотрит на парня с двумя лампами, потом на седого техника. Мирон кивает.',
  line:'— Я. Без бороды не узнала? У нас тогда единственная лампа перегорела, когда судно в бухту входило. С тех пор ставим по две.'},
 {image:'repair',place:'МАСТЕРСКАЯ  /  16:55',title:'Пятнадцать минут до темноты',
  caption:'Береговой маяк  /  Проверка цепи',
  text:'Нина подаёт питание. Обе лампы тёмные. Лада просит «Вегу» подождать на рейде. Мирон протягивает тебе щупы мультиметра.',
  line:'— Начнём с основной лампы. На выходе напряжение есть. А до резистора доходит?'}
];
let pageIndex=0;
function showIntro(i){
 pageIndex=i;
 const p=prologuePages[i];
 $('home').hidden=true;$('prologue').hidden=false;
 $('prologue').className=i===1?'archival':'';
 for(const item of prologuePages)$(item.image).hidden=item!==p;
 $('where').textContent=p.place;$('caption').textContent=p.caption;
 $('storyTitle').textContent=p.title;$('narration').textContent=p.text;$('reply').textContent=p.line;
 $('storyProgress').textContent='0'+(i+1)+' / 03';$('storyBack').disabled=i===0;
 $('storyNext').textContent=i===2?'К заявкам →':'Дальше →';
 window.scrollTo(0,0)
}
function endIntro(){
 $('prologue').hidden=true;
 try{if(window.polusDesktop)window.polusDesktop.mark();else localStorage.setItem('polus7-intro-1','seen')}catch{}
 mapView();
 ($('trainingBar').hidden?$('launch'):$('training')).focus()
}
function setupIntro(seen=false){
 $('storySkip').onclick=endIntro;
 $('storyBack').onclick=()=>{if(pageIndex>0)showIntro(pageIndex-1)};
 $('storyNext').onclick=()=>pageIndex===2?endIntro():showIntro(pageIndex+1);
 $('replay').onclick=()=>{showIntro(0);$('storyNext').focus()};
 document.addEventListener('keydown',e=>{
  if($('prologue').hidden||e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;
  const action={ArrowLeft:'storyBack',ArrowRight:'storyNext',Escape:'storySkip'}[e.key];
  if(action){e.preventDefault();$(action).click()}
 });
 try{if(window.polusDesktop?seen:localStorage.getItem('polus7-intro-1')==='seen')return}catch{}
 showIntro(0)
}
