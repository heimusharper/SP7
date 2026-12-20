// SPDX-License-Identifier: AGPL-3.0-only
function showRoster(){
 const station=window.polusDesktop, hint=$('rosterHint');
 $('roster').hidden=false;
 const unavailable='Не удалось открыть папку saves. Распакуйте игру в папку с правом записи.';
 function enter(row){
  try{
   const data=station.open(row.id);
   if(data.raw!==null){
    profile=decode(data.raw);
    previousSave=data.raw;best=[...profile.best]
   }
   $('roster').hidden=true;
   $('switchUser').hidden=false;
   $('switchUser').textContent=row.name+' · Сменить профиль';
   $('switchUser').onclick=()=>{
    save();
    if(storageOK||window.confirm('Запись не удалась. Несохранённые изменения пропадут. Сменить профиль?'))location.reload()
   };
   initMenu();setupIntro(data.seen)
  }catch{
   hint.textContent='Не удалось прочитать профиль '+row.id.slice(0,8)+'. Файл не изменён. Можно загрузить progress.json.bak в новый профиль.'
  }
 }
 function populate(){
  const rows=station.list();
  $('rosterList').replaceChildren();
  for(const row of rows){
   const b=document.createElement('button');
   b.textContent=row.name;b.disabled=!!row.broken;b.onclick=()=>enter(row);
   $('rosterList').append(b)
  }
  $('rosterTitle').textContent=rows.length?'Кто заступает на смену?':'Первая смена';
  return rows
 }
 $('join').onsubmit=e=>{
  e.preventDefault();
  const name=$('callsign').value.trim();
  if(!name){hint.textContent='Введите позывной.';return}
  try{
   const id=station.create(name);
   enter(populate().find(r=>r.id===id))
  }catch(err){hint.textContent=err.message.includes('duplicate')?'Такой позывной уже есть. Выберите его в списке или укажите другой.':unavailable}
 };
 try{if(!populate().length)$('callsign').focus()}catch{hint.textContent=unavailable}
}
