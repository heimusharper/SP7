let samples=[],cursor=0,marks=[];
function clearScope(){samples=[];cursor=0;marks=[]}
function sample(){
 const s=state(m);
 if(s.short)return;
 samples.push([m.c.t,s.voltage($('ch1').value),s.voltage($('ch2').value),m.c.out]);
 if(samples.length>4200)samples=samples.slice(-4001)
}
function renderScope(){
 if($('instruments').hidden)return;
 const s=state(m);
 $('adc').textContent='ADC0 • '+(s.adc==null?'—':s.adcV.toFixed(3)+' В  /  '+s.adc+(m.id===6?(s.adc<512?' < 512':' ≥ 512'):''))+(s.adcV<0||s.adcV>3.30001?'  Вне шкалы':'');
 $('percent').textContent=m.pot+' %';
 const span=+$('span').value*1000;
 const start=Math.max(0,(samples.at(-1)?.[0]||0)-span);
 const points=samples.filter(p=>p[0]>=start);
 const X=t=>65+(t-start)*860/span;
 const Y=v=>153-v*(m.power?32:40);
 let body='';
 for(let i=0;i<=10;i++){
  const x=65+i*86;
  body+='<path stroke="#37594b" d="M'+x+' 12V158"/><text x="'+x+'" y="179" fill="#b9c9b8" text-anchor="middle">'+((start+i*span/10)/1000).toFixed(span<1000?2:1)+'</text>'
 }
 for(const v of (m.power?[0,1,2,3,4]:[0,1,1.65,2.5,3.3]))body+='<path stroke="'+(v===1.65?'#ba8150':'#37594b')+'" stroke-dasharray="4 4" d="M65 '+Y(v)+'H925"/><text x="55" y="'+(Y(v)+4)+'" fill="#b9c9b8" text-anchor="end">'+v+'</text>';
 for(let ch of [1,2]){
  let path='',pen=false;
  for(let j=0;j<points.length;j++){let p=points[j];
   if(j>0&&j+1<points.length&&points[j-1][ch]===p[ch]&&points[j+1][ch]===p[ch])continue;
   if(p[ch]===null){pen=false;continue}
   path+=(pen?'L':'M')+X(p[0]).toFixed(2)+' '+Y(p[ch]).toFixed(2);pen=true}
  if(path)body+='<path fill="none" stroke="'+(ch===1?'#ffc157':'#76efa9')+'" stroke-width="2.6" d="'+path+'"/>'
 }
 let lastLabel=-Infinity;
 for(let [t,on] of marks){
  if(t<start||t>start+span)continue;
  const x=X(t);
  if(x-lastLabel<68||x>900)continue;
  lastLabel=x;
  body+='<path stroke="#ded4ff" stroke-dasharray="3 3" d="M'+x+' 8V158"/><text x="'+(x+5)+'" y="12" font-size="12" fill="#ded4ff">OUT0 '+(on?'↑':'↓')+'</text>'
 }
 let p=points[Math.min(points.length-1,Math.round(cursor*(points.length-1)))];
 if(p)body+='<path stroke="#f8eaca" d="M'+X(p[0])+' 10V158"/>';
 $('readout').textContent=p?[(p[0]/1000).toFixed(2)+' мс',...p.slice(1,3).map((v,i)=>'CH'+(i+1)+' '+(v===null?'—':meterFmt(v)+' В')),'OUT0 '+p[3]].join('   ·   '):'Запусти запись или выбери импульс.';
 $('scope').innerHTML=body;
}
function setupScope(){
 $('analog').hidden=!m.analog;
 $('instruments').hidden=!m.analog&&story&&activeLevel!==150&&(m.id<5||activeLevel===60);
 $('pulseNote').hidden=!m.analog;
 $('stepNote').textContent=m.analog?'Шаг выборки 50 мкс.':'Шаг выборки 1 мкс.';
 $('capacitor').hidden=$('capval').hidden=!m.analog||m.power;
 $('labMode').hidden=m.id!==0||!!m.feedback||!!m.pair;
 $('labMode').textContent=m.analog?'К цифровой лаборатории':'К аналоговой лаборатории';
 $('fine').hidden=m.analog;
 $('pot').value=m.pot;$('capval').value=1;$('span').value=!m.analog ? 0.1 : m.power ? 5 : 200;
 for(const id of ['ch1','ch2']){
  $(id).innerHTML=[...pins.keys()].map(k=>'<option>'+k+'</option>').join('');
  $(id).value=!m.analog?(id==='ch2'?'A2':'J2'):m.power?(id==='ch2'?'J14':'A2'):id==='ch2'?'J11':m.id===6?'J3':'J6'
 }
 if(m.feedback){$('ch1').value='A2';$('ch2').value='J11';$('span').value=50}
 clearScope()
}
function burst(len){
 if(dirty&&!build())return;
 run=false;m.uc=0;m.pulse=0;m.c=cpu(m.c.rom);resetNet(m);clearScope();h=[];
 $('span').value=200;
 try{
  for(const [t,pulse] of [[10000,0],[len,1],[190000-len,0]]){
   m.pulse=pulse;
   for(let j=0;j<t;j++){
    if(m.c.t%50===0)sample();
    const before=m.c.out;
    if(tick(m))throw Error('Светодиод сгорел. Проверь сопротивление.');
    if(before!==m.c.out&&marks.length<12)marks.push([m.c.t,m.c.out]);
    if(m.c.t>199900)h.push([input(m),m.c.out])
   }
  }
  sample();cursor=(10000+len)/200000;
  const first=marks.find(([t,on])=>on&&t>=10000);
  say('Импульс '+len/1000+' мс с отметки 10 мс. '+(first?'OUT0 включился через '+((first[0]-10000)/1000).toFixed(3)+' мс.':'Фронт OUT0 после начала импульса не обнаружен.'))
 }catch(e){say(e.message)}
 m.pulse=0;draw()
}
$('scope').onpointerdown=e=>{
 const b=$('scope').getBoundingClientRect();
 const frac=Math.max(0,Math.min(1,((e.clientX-b.left)*960/b.width-65)/860));
 const span=+$('span').value*1000,end=samples.at(-1)?.[0]||0;
 cursor=Math.min(1,frac*span/Math.max(1,Math.min(span,end)));renderScope()
};
$('pot').oninput=()=>{invalidateBasis();m.pot=+$('pot').value;if(m.power){m.drivers.clear();m.powerFrame=null}resetNet(m);draw()};
$('shortPulse').onclick=()=>burst(2000);
$('longPulse').onclick=()=>burst(100000);
$('span').onchange=renderScope;
$('ch1').onchange=$('ch2').onchange=()=>{clearScope();renderScope()};
$('clearC').onclick=()=>{run=false;m.uc=0;m.pulse=0;resetNet(m);clearScope();say('Конденсатор разряжен.');draw()};
$('labMode').onclick=()=>{
 if(m.id||m.feedback||m.pair)return;
 if(!m.analog&&['K','L'].some(t=>m.parts.filter(p=>p.t===t).length>1)){
  say('В аналоговом режиме доступно по одной кнопке и LED. Сними лишние детали.');return
 }
 invalidateBasis();
 if(m.analog&&m.parts.some(p=>p.t==='C')){say('Перед переключением сними конденсатор.');return}
 m.analog=!m.analog;m.kind='';$('kind').value='';$('rack').hidden=m.analog;
 mode='wire';pick=null;edits=[];m.uc=0;resetNet(m);resetLogic();setupScope();run=false;lastBoard='';draw()
}
