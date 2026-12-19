// Установочные места силового стенда. Напряжения в В, ток в А, время шага 1 мкс.
const ventilation=`lui x5, 0x40000
addi x7, x0, 512
loop: lw x6, 8(x5)
bltu x6, x7, stop
sw x6, 16(x5)
jal x0, loop
stop: sw x0, 16(x5)
jal x0, loop`;
function powerReset(m){
 m.loadI=0;m.speed=0;m.contact=false;m.delay=0;m.drivers=new Map();m.fault='';m.high=0;m.powerFrame=null;m.angle=0
}
function powerModel(m){
 const key=8*m.pot+m.c.out+2*Number(m.contact)+4*Number(m.pressed);
 if(m.drivers.has(key))return m.drivers.get(key);
 let opts={pot:m.pot,pulse:0,power:true,contact:m.contact,on:false,base:false};
 const calc=inject=>solve(m.parts,m.c.out,m.pressed,false,null,{...opts,inject,cap:{a:'J14',b:'V1'}});
 let empty=calc(false);
 if(empty.short)return ()=>empty;
 if(m.driver==='NPN'&&empty.voltage('J5')>.7){
  opts.base=true;empty=calc(false);
  opts.on=(empty.voltage('J5')-.7)/10>=.001
 }else opts.on=m.driver==='MOS'&&empty.voltage('J5')>=2;
 if(opts.on)empty=calc(false);
 const test=calc(true),v0=empty.voltage('J14'),slope=Math.max(0,(test.voltage('J14')-v0)*1000);
 const diode=m.parts.find(p=>p.t==='F');
 const forwards=diode&&empty.joined(diode.a,'J14')&&empty.joined(diode.b,'V1');
 const reversed=diode&&empty.joined(diode.b,'J14')&&empty.joined(diode.a,'V1');
 const tied=empty.joined('J14','Z1')||empty.joined('J14','V1');
 const connected=empty.joined('J14','J9');
 const direct=empty.joined('J14','A2');
 const wireFault=tied?'Неверное подключение нагрузки к шинам.':direct?'Обмотка напрямую на GPIO. Подключи её через ключ.':reversed?'Диод перевёрнут. Полоса должна быть со стороны V.':opts.on&&empty.joined('J9','V1')?'Ключ замыкает питание.':'';
 const motor=m.load==='M',R=motor?33:82,L=motor?.008:.03;
 function frame(){
  const raw=v0+slope*m.loadI;
  const clamped=raw>3.95&&forwards;
  const inj=clamped?(3.95-v0)/slope:m.loadI;
  const voltage=k=>{let u=empty.voltage(k);return u===null?null:u+(test.voltage(k)-u)*1000*inj};
  const u=voltage('J11');
  const port=Math.abs(m.c.out*3.3-voltage('A2'))*50;
  let fault=wireFault;
  if(!fault&&port>8)fault='Ток OUT0 больше 8 мА. Проверь резистор базы.';
  if(!fault&&raw>4.5&&!forwards&&m.loadI>.0001)fault='Выброс при отключении! Установи защитный диод параллельно обмотке.';
  const emf=motor?1.5*m.speed:0;
  const r=R+(clamped?0:slope);
  const target=(3.3-(clamped?3.95:v0)-emf)/r;
  const nextI=Math.max(0,target+(m.loadI-target)*Math.exp(-r*1e-6/L));
  return {voltage,i:0,input:bit(voltage('J2')),port,adcV:u,adc:u===null?null:Math.round(Math.max(0,Math.min(1,u/3.3))*1023),fault,protected:!!forwards,connected,on:opts.on,clamped,nextI}
 }
 m.drivers.set(key,frame);return frame
}
function powerState(m){
 return m.powerFrame??=powerModel(m)()
}
function powerTick(m){
 let s=state(m);
 if(s.short)throw Error('Разомкни шины питания.');
 if(m.fault)throw Error(m.fault);
 execute(m.c,s.input,s.adc);
 m.powerFrame=null;s=state(m);
 if(s.fault){
  m.fault=s.fault;
  if(m.id===8)m.score=Math.max(0,m.score-10);
  m.loadI=0;m.c.out=0;m.c.duty=0;m.speed=0;m.contact=false;m.powerFrame=null;
  throw Error(m.fault+(m.id===8?' −10 баллов.':''))
 }
 if(s.on)m.high++;
 m.loadI=s.nextI;
 if(m.load==='M'){
  m.angle=(m.angle+.018*m.speed)%360;
  m.speed=Math.max(0,Math.min(1,m.speed+(m.loadI/.054-m.speed)/35000))
 }else{
  const changing=m.contact?m.loadI<.008:m.loadI>.025;
  m.delay=changing?m.delay+1:0;
  if(m.delay>=(m.contact?3000:5000)){m.contact=!m.contact;m.delay=0}
 }
 m.powerFrame=null;return false
}
function verifyPower(m,rom){
 if(m.load!=='M')return 'Для вентиляции выбери двигатель.';
 const q={...m,id:9,c:cpu(rom)};powerReset(q);
 const init=state(q);
 if(init.short||init.fault)return init.fault||'Короткое замыкание.';
 if(!init.connected)return 'Соедини вывод двигателя J14 со стоком или коллектором J9.';
 if(!init.protected)return 'Нужен диод от J14 к V. Начни с анода.';
 if(init.on||init.nextI>.00001)return 'При сбросе ключ должен быть закрыт.';
 for(const [pos,target] of [[0,0],[49.9,0],[50,512],[75,767],[100,1023],[25,0]]){
  q.pot=pos;q.powerFrame=null;q.high=0;
  let measured=0;
  for(let i=0;i<6144;i++){
   try{powerTick(q)}catch(e){return e.message}
   if(i>=5120)measured+=q.c.out;
   if(i>=32&&q.c.duty!==target)return 'При '+pos+'% нужен код ШИМ '+target+'. Проверь порог и запись 16(x5).';
   if(i>=32&&state(q).on!==!!q.c.out)return 'Уровень на J5 не повторяет OUT0. Проверь управление ключом.'
  }
  if(measured!==(target===1023?1024:target))return 'Неверная ширина импульсов.';
  if(target&&q.loadI<.00001&&q.speed<.005)return 'Двигатель не раскручивается.';
  if(!target&&q.loadI>.001)return 'Обмотка остаётся под током.'
 }
 return q.c.adcReads&&q.c.pwmWrites?'':'Нужны ADC0 и запись в регистр ШИМ.'
}
