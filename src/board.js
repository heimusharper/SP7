const $=s=>document.getElementById(s);
const pins=new Map(),rows='VABCDEFGHIJZ';
for(let i=0;i<12;i++)for(let n=1;n<=16;n++)pins.set(rows[i]+n,[39+27*(n-1),23+24*i+(i>0?21:0)+(i>5?21:0)+(i>10?11:0)]);
let edits=[],black='Z1',drag=null,mode='wire',highlight='',lastBoard='';
const modes={fly:'F',wire:'W',capacitor:'C',resistor:'R',diode:'L',button:'K'};
const names={F:'Защитный диод',C:'Конденсатор',W:'Провод',R:'Резистор',K:'Кнопка',L:'Светодиод'};
const busy=k=>m.parts.find(p=>p.a===k||p.b===k);
const meterFmt=x=>m.id===6?x.toFixed(3):fmt(x);
const fmt=x=>Math.abs(x)<.005?'0.00':x.toFixed(2);
function reading(){
 let x=state(m).voltage(probe),y=state(m).voltage(black);
 return x===null||y===null?null:x-y
}
function edit(parts){
 edits.push(m.parts);if(edits.length>60)edits.shift();m.parts=parts;
 changed()
}
function changed(){
 if(m.sheet)sheetEdited();
 forgetTrace();
 if(m.pair)m.approved=false;
 if(m.closedKeys){m.closedKeys=null;m.pressed=false}
 invalidateBasis();
 pick=null;run=false;if(!m.parts.some(p=>p.t==='K'))m.pressed=false;m.cache=[];m.last=-1;m.c.hot=0;
 if(m.power){powerReset(m);m.c=cpu(m.c.rom);h=[]}if(m.analog){m.uc=0;resetNet(m);clearScope()}
 say(m.power?'Стенд сброшен после изменения монтажа. Нажми «Пуск».':'Монтаж изменён. Проверь цепь и продолжи выполнение.');draw()
}
function guard(){
 if(state(m).short){
  run=false;if(!m.tripped){m.tripped=true;if((m.gallery||m.sheet||m.id&&m.id!==9))m.score=Math.max(0,m.score-5)}
  say('Короткое замыкание! Защита отключила шины.'+((m.gallery||m.sheet||m.id&&m.id!==9)?' −5 баллов.':'')+' Разомкни цепь.')
 }else m.tripped=false
}
function connect(a,b,move){
 let t=modes[mode],r=+$('res').value;
 if(t==='C')r=+$('capval').value;
 if(move){t=move.t;r=move.r}
 if(a===b||[a,b].some(k=>busy(k)&&busy(k)!==move)){say('Выбери два разных свободных отверстия.');return}
 if(!move&&['K','L','C','F'].includes(t)&&(m.id||m.pair||m.analog||t==='C'||t==='F')&&m.parts.some(p=>p.t===t)){say('В этой версии на плате по одной кнопке, ёмкости и LED.');return}
 if(!move&&m.id&&m.parts.length>=50){say('Лимит стенда — 50 деталей.');return}
 edit([...m.parts.filter(p=>p!==move),part(t,a,b,r)])
}
function select(k){
 if(m.lesson>=2&&m.lesson!==3&&modes[mode])return;
 if(mode==='probe')probe=k;
 else if(mode==='black')black=k;
 else if(mode==='remove'){if(busy(k))edit(m.parts.filter(p=>p!==busy(k)))}
 else if(busy(k)){say('Гнездо занято. Потяни за ножку для переноса или выбери соседнее отверстие.')}
 else if(!pick)pick=k;
 else{let a=pick;pick=null;if(k!==a)connect(a,k)}
 panel()
}
function nearest(e){
 const b=$('bread').getBoundingClientRect(),x=(e.clientX-b.left)*484/b.width,y=(e.clientY-b.top)*366/b.height;
 for(const [k,[u,v]] of pins)if(Math.abs(x-u)<13&&Math.abs(y-v)<12)return k;
}
const board=$('bread');
board.onpointerdown=e=>{
 if(e.button!==0)return;
 const k=nearest(e);if(!k)return;
 e.preventDefault();board.setPointerCapture(e.pointerId);drag=k;
};
board.onpointermove=e=>{
 const k=nearest(e)||'';
 if(k!==highlight){highlight=k;panel()}
};
board.onpointerleave=()=>{highlight='';panel()};
board.onpointercancel=()=>{drag=null};
board.onpointerup=e=>{
 const a=drag,b=nearest(e);drag=null;if(!a||!b)return;
 if(a===b||!modes[mode])return select(b);
 const p=busy(a);pick=null;
 if(m.lesson>=2&&m.lesson!==3)return;
 if(p)connect(p.a===a?b:p.a,p.b===a?b:p.b,p);
 else connect(a,b);
 panel()
};
for(let id of [...Object.keys(modes),'probe','black','remove']){
 $(id).onclick=()=>{mode=id;pick=null;panel()}
}
$('undo').onclick=()=>{if(edits.length){m.parts=edits.pop();changed()}};
$('swap').onclick=()=>{[probe,black]=[black,probe];panel()};
$('res').onchange=()=>{m.R=+$('res').value;panel()};
$('apply').onclick=()=>{
 const r=m.parts.find(p=>p.t==='R');
 if(r)edit(m.parts.map(p=>p===r?{...p,r:m.R}:p));else say('Сначала поставь резистор.')
};
function panel(){
 for(const id of [...Object.keys(modes),'probe','black','remove'])$(id).className=mode===id?'active':'';
 let value=reading();
 $('meter').textContent=value===null?'—':meterFmt(value)+' В';
 $('points').textContent='⁺ '+probe+'   /   ⁻ '+black;
 $('log').textContent=entries.slice(-3).join(' · ');
 $('hint').textContent=(highlight||'')+'  '+(pick?'Начало '+pick+' • выбери второй контакт':modes[mode]?names[modes[mode]]+' • два щелчка или перетаскивание.'+(mode==='fly'?' Анод первым, полоса у катода.':mode==='diode'?' Начни с анода (+).':''):mode==='remove'?'Коснись ножки детали для удаления.':'Укажи точку измерения на плате.');
 const sig=JSON.stringify([m.pair,m.analog,m.kind,m.parts,m.dead,m.pressed,m.keysVersion,amps(m)>.1,state(m).currents?[...state(m).currents.values()]:null,probe,black,pick,highlight]);
 if(sig===lastBoard)return;lastBoard=sig;
 let svg='<defs><linearGradient id="bak" x2="0" y2="100%"><stop stop-color="#faf2df"/><stop offset=".5" stop-color="#d5c7ae"/><stop offset="1" stop-color="#f8efdc"/></linearGradient><linearGradient id="bodyR" x2="0" y2="100%"><stop stop-color="#b07d4b"/><stop offset=".35" stop-color="#ffe4ae"/><stop offset="1" stop-color="#99542b"/></linearGradient><radialGradient id="light" cx="30%" cy="30%"><stop stop-color="#fffddd"/><stop offset=".4" stop-color="#ff753e"/><stop offset="1" stop-color="#d42106"/></radialGradient></defs><rect width="484" height="366" rx="12" fill="url(#bak)"/><path d="M4 35H480" stroke="#c04627" stroke-width="3"/><path d="M4 329H480" stroke="#297493" stroke-width="3"/><rect x="3" y="179" width="478" height="14" fill="#a69d89" rx="5"/>';
 function txt(x,y,s,c='#433e33',z=13){return '<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+c+'" font-size="'+z+'" font-weight="bold">'+s+'</text>'}
 for(let i=1;i<=16;i++)svg+=txt(pins.get('A'+i)[0],52,i);
 for(const row of rows)svg+=txt(13,pins.get(row+'1')[1]+5,row,row==='V'?'#b32e19':row==='Z'?'#216187':'#4c493f',16);
 for(const [k,[x,y]] of pins){
 let on=net(k)===net(pick||highlight||'Q0');
 svg+='<rect x="'+(x-8)+'" y="'+(y-8)+'" width="16" height="16" rx="3" fill="'+(on?'#ffc341':'#bcb39e')+'"/><rect x="'+(x-5)+'" y="'+(y-5)+'" width="10" height="10" rx="2" fill="#38352e"/>'
 }
 svg+=txt(66,190,'OUT ▲  ▼ IN');if(m.gallery===20)svg+=txt(403,190,'OUT1 ▲ ▼ IN1');
 for(let p of m.parts){
 let [x,y]=pins.get(p.a),[u,v]=pins.get(p.b),a=(u+x)/2,b=(v+y)/2;
 let color=p.t==='W'?('Z'.includes(p.b[0])||p.a[0]==='Z'?'#165c92':p.a[0]==='V'||p.b[0]==='V'?'#b33219':'#14685c'):'#726854';
 let path='M'+x+' '+y+(p.t==='W'?' Q'+(a+(x===u?23:0))+' '+(b-(x!==u?18:0)):' L')+' '+u+' '+v;
 svg+='<path d="'+path+'" stroke="#51433166" stroke-width="9" fill="none" transform="translate(1 2)"/><path d="'+path+'" stroke="'+color+'" stroke-width="6" fill="none" stroke-linecap="round"/>';
 if(p.t==='R'){
 const bands={47:['#ffd432','#7c38a1','#231e19'],330:['#ff641c','#ff641c','#713618'],1000:['#66321b','#191918','#b61c14'],10000:['#66321b','#191918','#ff6217']}[p.r];
 svg+='<g transform="translate('+a+' '+b+') rotate('+Math.atan2(v-y,u-x)*180/Math.PI+')"><rect x="-24" y="-8" width="48" height="16" rx="6" fill="url(#bodyR)" stroke="#825323"/>'+[...bands,'#bd9634'].map((col,i)=>'<rect x="'+[-16,-9,-2,12][i]+'" y="-8" width="4" height="16" fill="'+col+'"/>').join('')+'</g>'+txt(a,b-12,p.r+'Ω','#463023',12)
 }
 if(p.t==='F')svg+='<g transform="translate('+a+' '+b+') rotate('+Math.atan2(v-y,u-x)*180/Math.PI+')"><rect x="-19" y="-8" width="38" height="16" fill="#22292b" stroke="#151b17" rx="4"/><rect x="10" y="-8" width="5" height="16" fill="#ece7d9"/></g>';
 if(p.t==='C')svg+='<rect x="'+(a-21)+'" y="'+(b-12)+'" rx="5" width="42" height="24" fill="#2f6091" stroke="#142f4b" stroke-width="2"/>'+txt(a,b+4,p.r+'µF','#fff6cb',11);
 if(p.t==='L')svg+='<ellipse cx="'+a+'" cy="'+(b+5)+'" rx="16" ry="12" fill="#631108"/><circle cx="'+a+'" cy="'+b+'" r="13" fill="'+(m.dead?'#342b29':(state(m).currents?.get(p)??amps(m))>.1?'url(#light)':'#882316')+'" stroke="#65110b" stroke-width="2"/><ellipse cx="'+(a-4)+'" cy="'+(b-5)+'" rx="5" ry="3" fill="#fff7"/>'+txt(x,y-8,'+','#9b200f',16);
 if(p.t==='K')svg+='<rect x="'+(a-19)+'" y="'+(b-17)+'" width="38" height="34" fill="#877c69" stroke="#26231d" stroke-width="3" rx="4"/><circle cx="'+a+'" cy="'+b+'" r="12" fill="'+((m.closedKeys?m.closedKeys.has(p):m.pressed)?'#efac30':'#191a1c')+'" stroke="#524e43" stroke-width="3"/>'
 }
 if(m.pair){
  for(const [col,label] of [[15,'TX'],[16,'RX']]){
   const x=pins.get('J'+col)[0];
   svg+='<rect x="'+(x-12)+'" y="317" width="24" height="16" rx="3" fill="#19465b"/>'+txt(x,330,label,'#fff4bf',12)
  }
 }
 if(m.analog){
 for(const [col,name] of (m.power?[[3,'POT'],[5,'IN'],[9,'Q1'],[11,'ADC'],[14,'L']]:[[3,'POT'],[6,'GEN'],[11,'ADC']])){const x=pins.get('J'+col)[0];svg+='<rect x="'+(x-18)+'" y="316" width="36" height="17" rx="3" fill="#164959"/>'+txt(x,329,name,'#ffe7bb',12)}
 }
 if(m.kind){
  const ff=m.kind==='D';
  svg+='<rect x="139" y="175" width="183" height="22" rx="4" fill="#212321" stroke="#12120f"/>'+txt(230,191,'U1   •   '+m.kind,'#e5ddc2',14);
  for(let [col,name] of [[4,ff?'D':'A'],[5,ff?'D↓':'A↓'],[7,ff?'C↓':'B↓'],[8,ff?'C':'B'],[9,'R↓'],[12,ff?'Q':'Y'],[15,'R']]){
   const x=pins.get('J'+col)[0];
   svg+='<rect x="'+(x-12)+'" y="317" width="24" height="16" rx="3" fill="'+(name.includes('↓')?'#374d3c':'#793918')+'"/>'+txt(x,330,name,'#fff3d4',12)
  }
 }
 for(let [k,c,r] of [[black,'#101722',12],[probe,'#d42d16',9],[pick,'#ffb800',10]])if(k){
 let [x,y]=pins.get(k);svg+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="none" stroke="'+c+'" stroke-width="4"/>'}
 board.innerHTML=svg+trainingPins()
}
