// Одна ёмкость. Эквивалент Тевенина для каждой комбинации источников.
// Зонд 1 мА позволяет получить наклон напряжения любого узла по току ветви.
const night='lui x5, 0x40000\nloop: lw x6, 8(x5)\nsltiu x7, x6, 256\nsw x7, 4(x5)\njal x0, loop';
const filterCode=night.replace('256','512').replace('sw x7','xori x7, x7, 1\nsw x7');
function resetNet(m){
 m.curves=new Map();m.wave=null;m.cap=m.parts.find(p=>p.t==='C');m.lamp=m.parts.find(p=>p.t==='L')
}
function curve(m,on){
 const key=m.c.out+2*(+m.pressed)+4*(+m.dead)+8*m.pulse+16*(+on);
 if(m.curves.has(key))return m.curves.get(key);
 const cap=m.cap;
 if(m.basis){
  const f=spiceCurve(m);
  m.curves.set(key,f);return f
 }
 const calc=inject=>solve(m.parts,m.c.out,m.pressed,m.dead,null,{cap,inject,conduct:on,pot:m.pot,pulse:m.pulse});
 const base=calc(false);
 if(base.short)return null;
 const u0=base.voltage;
 const attached=cap&&u0(cap.a)!==null&&u0(cap.b)!==null;
 const u1=attached?calc(true).voltage:u0;
 const dc=attached?u0(cap.a)-u0(cap.b):0;
 const drop=attached?u1(cap.a)-u1(cap.b)-dc:0;
 const alpha=drop>1e-10?Math.exp(-1/(drop*1000*cap.r)):0;
 const slope=new Map();
 function factor(k){
  if(!slope.has(k))slope.set(k,drop>1e-10?(u1(k)-u0(k))/drop:0);
  return slope.get(k)
 }
 const f=uc=>{
  const voltage=k=>u0(k)===null?null:u0(k)+(uc-dc)*factor(k);
  return {voltage,next:attached?dc+(uc-dc)*alpha:uc}
 };
 m.curves.set(key,f);return f
}
function analogState(m){
 if(!m.curves)resetNet(m);
 const key=m.c.out+2*(+m.pressed)+4*(+m.dead)+8*m.pulse;
 if(m.wave&&m.wave.key===key)return m.wave;
 const f=curve(m,false);
 if(!f)return {short:true,voltage:()=>null,i:0,input:0,adc:null,port:0,next:0};
 let s=f(m.uc),i=0;
 const led=m.lamp;
 if(led&&!m.dead&&s.voltage(led.a)-s.voltage(led.b)>2){
  s=curve(m,true)(m.uc);i=Math.max(0,1000*(s.voltage(led.a)-s.voltage(led.b)-2))
 }
 const adcV=s.voltage('J11');
 s.key=key;s.i=i;s.input=bit(s.voltage('J2'));s.adcV=adcV;
 s.adc=adcV===null?null:Math.round(Math.min(1,Math.max(0,adcV/3.3))*1023);
 s.port=Math.abs(3.3*m.c.out-s.voltage('A2'))*50;
 s.overload=Math.abs(3.3*m.pulse-s.voltage('J6'))>.16;
 return m.wave=s
}
function verifyAnalog(m,rom){
 const q={...m,c:cpu(rom),uc:0,pulse:0,pressed:false};
 resetNet(q);
 if(!q.lamp)return 'Установи светодиод.';
 if(m.id===6){
  for(const [pos,target] of [[0,0],[25,256],[49.9,510],[50,512],[50.1,513],[75,767],[100,1023],[10,102]]){
   q.pot=pos;resetNet(q);
   const v=state(q).adc;
   if(v===null||Math.abs(v-target)>1)return 'При '+pos+'% проверь провод от движка J3 до ADC0 на J11.';
   for(let j=0;j<80;j++){
    tick(q);let n=state(q);
    if(n.i>8||n.port>8||n.overload)return 'Перегрузка. Проверь выходы.';
    if(j>=16&&(target<512?n.i<2||n.i>6:n.i>=.1))return 'При коде '+v+' свет должен '+(target<512?'гореть.':'погаснуть.')+' Проверь порог SLTIU.'
   }
  }
 }else{
  if(!q.cap)return 'Поставь конденсатор между входом ADC0 и землёй.';
  for(let [len,high,expect] of [[5000,0,0],[2000,1,0],[35000,0,0],[100000,1,1],[50000,0,0]]){
   q.pulse=high;
   for(let j=0;j<len;j++){
    tick(q);const n=state(q);
    if(n.i>8||n.port>8||n.overload)return 'Перегрузка источника. Проверь резистор.';
    if(n.adc===null)return 'ADC0 не подключён.';
    if(high&&!expect&&(n.adc>=512||n.i>=.1))return 'Помеха 2 мс прошла. Увеличь постоянную времени RC.';
    if(expect&&j>=30000&&(n.i<2||n.i>6||n.adc<512))return 'Через 30 мс свет должен гореть. Проверь номиналы и программу.';
    if(!high&&(len===35000||j>=30000)&&n.i>=.1)return 'Свет не погас вовремя. Проверь разряд конденсатора.'
   }
  }
 }
 return q.c.adcReads&&q.c.writes?'':'Программа должна читать ADC0 и писать в OUT0.'
}
