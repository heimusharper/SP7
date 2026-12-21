// SPDX-License-Identifier: AGPL-3.0-only
function snapshotSpice(m,red,black,ms=0,basis=false){
 if(m.power)throw Error('Двигатель и реле пока доступны только на встроенном стенде.');
 if(ms&&!m.analog)throw Error('Для импульса включи аналоговый режим.');
 const s=state(m);
 if(s.short)throw Error('Сначала устрани замыкание шин.');
 if(m.kind&&(s.loop||s.y==null))throw Error('Выход логики не определён.');
 const drives=m.kind?{...m.sig,Y:s.y}:null;
 const {node,g,fixed,edges,led}=network(m.parts,m.c.out,switchState(m),m.dead,drives,m.analog?m:null);
 const ids=new Map([[g,0]]),parts=[];
 function id(k){if(!ids.has(k))ids.set(k,ids.size);return ids.get(k)}
 function add(t,a,b,v){if(a!==b)parts.push([t,id(a),id(b),v])}
 for(const [k,v] of fixed)add(k==='pulse'&&ms?'P':'V',k,g,v);
 for(const [a,b,r] of edges)add('R',a,b,r);
 if(!m.dead)for(const p of m.parts)if(p.t==='L')add('D',node(p.a),node(p.b),0);
 for(const c of m.parts)if(c.t==='C')add('C',node(c.a),node(c.b),c.r);
 const live=new Set([0]);
 for(let pass=0;pass<parts.length;pass++)for(const [t,a,b] of parts){
  if(t==='C')continue;
  if(live.has(a))live.add(b);
  if(live.has(b))live.add(a)
 }
 if(parts.some(([,a,b])=>!live.has(a)||!live.has(b)))throw Error('Есть висящая ветвь. Проверь подключение деталей к схеме.');
 const pin=p=>ids.get(node(p))??null;
 if(basis)return {job:{basis:true,parts,src:ids.get('src'),gen:ids.get('pulse')},pin};
 return {parts,ms,red:pin(red),black:pin(black),out:pin('A2'),adc:pin('J11'),bit:m.c.out}
}
let spiceStamp='',spiceTicket=0;
function spiceSignature(){
 return JSON.stringify([m.id,m.parts,m.c.out,m.pressed,m.keysVersion,m.dead,m.kind,m.sig,m.q,m.analog,m.pot,probe,black,$('spiceMode').value])
}
function refreshSpice(){
 $('spice').hidden=m.power||!!m.pair||!!m.sheet||!!m.gallery;
 if(m.sheet||m.gallery)return;
 $('spiceRC').hidden=m.id!==0||!!m.feedback||!!m.parts.length||!!m.kind;
 if(m.power||m.pair||m.lesson)return;
 if(!m.id&&!m.feedback){
  $('task').textContent=m.analog?'Сравни импульсы 2 и 100 мс на входе J11. Превысит ли напряжение порог 1,65 В?':freeTask;
  $('help').textContent=m.analog?'Подключи 10 кОм между H6 и H11, затем 1 мкФ между I11 и Z15. Установи щупы на J11 и Z1.':freeHelp
 }
 $('spiceGo').hidden=!window.polusDesktop;
 $('spiceMode').hidden=!m.analog;
 $('spiceNote').textContent=window.polusDesktop?'BetterSPICE · расчёт между щупами на паузе.':'Скачай схему и открой её в BetterSPICE. Прямой расчёт доступен в приложении.';
 if(!spiceStamp)return;
 const signature=spiceSignature();
 if(signature!==spiceStamp){
  spiceStamp='';spiceTicket++;$('spiceResult').textContent='Схема или щупы изменились. Повтори расчёт.';
  $('spicePlot').hidden=true
 }
}
function plotSpice(points){
 const plot=$('spicePlot');
 let min=0,max=3.3,peak=-Infinity;
 for(const [,v] of points){min=Math.min(min,v);max=Math.max(max,v);peak=Math.max(peak,v)}
 const y=v=>8+96*(max-v)/(max-min);
 const line=points.map(([t,v])=>(37+1.27*t).toFixed(2)+','+y(v).toFixed(2)).join(' ');
 plot.innerHTML='<g font-size="10" fill="#c6dfd4">'+[min,(min+max)/2,max].map(v=>
  '<path stroke="#37594b" d="M37 '+y(v)+'h254"/><text x="2" y="'+(y(v)+4)+'">'+v.toFixed(2)+'</text>').join('')+
  '<text x="37" y="120">0</text><text x="150" y="120">100</text><text x="252" y="120">200 мс</text></g>'+
  '<polyline fill="none" stroke="#f8be68" stroke-width="1.6" points="'+line+'"/>';
 plot.hidden=false;
 return peak
}
async function checkSpice(exportOnly){
 run=false;draw();
 const ticket=++spiceTicket;
 spiceStamp=spiceSignature();
 const output=$('spiceResult');
 $('spicePlot').hidden=true;
 try{
  const job=snapshotSpice(m,probe,black,m.analog?+$('spiceMode').value:0);
  const label=probe+' − '+black+' · OUT0 = '+job.bit;
  if(exportOnly){
   const a=document.createElement('a');
   a.href=URL.createObjectURL(new Blob([spiceDeck(job)],{type:'text/plain'}));
   a.download='polus-7-'+m.id+'.cir';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
   const name=n=>n===null?'—':n?'n'+n:'0';
   output.textContent=label+'\nУзлы файла: '+name(job.red)+' − '+name(job.black);
   return
  }
  if(job.red===null||job.black===null)throw Error('Один из щупов не подключён.');
  output.textContent='Идёт расчёт…';$('spiceGo').disabled=true;
  const r=await window.polusDesktop.simulate(job);
  if(ticket!==spiceTicket)return;
  if(r.error)throw Error(r.error);
  const result=r.points?'Импульс '+job.ms+' мс · пик '+plotSpice(r.points).toFixed(3)+' В':
    'Напряжение '+r.volts.toFixed(3)+' В\nТок из OUT0 '+r.port.toFixed(3)+' мА';
  output.textContent=r.backend+'\n'+label+'\n'+result;
  if(r.points){
   const crossing=r.points.find(([t,v])=>t>=10&&v>=1.65);
   output.textContent+='\n'+(crossing?'Порог 1,65 В через '+(crossing[0]-10).toFixed(2)+' мс':'Порог 1,65 В не достигнут');
   $('spice').scrollIntoView({block:'center'})
  }
 }catch(e){if(ticket===spiceTicket)output.textContent=e.message}
 finally{if(!exportOnly)$('spiceGo').disabled=false}
}
$('spiceMode').onchange=refreshSpice;
$('spiceGo').onclick=()=>checkSpice(false);
$('spiceExport').onclick=()=>checkSpice(true);
$('spiceRC').onclick=()=>{
 if(m.id||m.parts.length||m.kind)return;
 if(!m.analog)$('labMode').onclick();
 probe='J11';black='Z1';$('spiceMode').value=2;
 edit([part('R','H6','H11',10000),part('C','I11','Z15',1)]);
 say('Фильтр 10 кОм и 1 мкФ. Сравни импульсы 2 и 100 мс. Когда напряжение на J11 превысит 1,65 В?')
};
