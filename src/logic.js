// Модуль логики подключён к нижним контактам через выходы по 20 Ом.
function bit(u){return u===null?null:u<=.99?0:u>=2.31?1:null}
function logic(t,a,b){
 if(t==='NOT')return a===null?null:1-a;
 if(t==='AND'&&(a===0||b===0))return 0;
 if(t==='OR'&&(a===1||b===1))return 1;
 if(a===null||b===null)return null;
 return t==='AND'?a&b:t==='OR'?a|b:a^b
}
function moduleState(m){
 let y=m.kind==='D'?m.q:0;
 const calc=value=>solve(m.parts,m.c.out,switchState(m),m.dead,{...m.sig,Y:value});
 for(let i=0;i<5;i++){
  const n=calc(y);
  if(n.short)return n;
  let [a,b,r]=['J5','J7','J9'].map(k=>bit(n.voltage(k)));
  let next;
  if(m.kind==='D'){
   if(r===1)m.q=0;
   else if(r===null)m.q=null;
   else if(m.prev===0&&b===1)m.q=a;
   m.prev=b;next=m.q
  }else next=logic(m.kind,a,b);
  if(next===y)return {...n,a,b,r,y};
  y=next
 }
 return {...calc(null),input:null,y:null,loop:true}
}
function verifyLogic(m,rom){
 if(!m.kind)return 'Установи модуль логики в гнездо U1.';
 if(m.id===5&&m.kind!=='D')return 'Для запоминания потребуется D-триггер.';
 const q={...m,c:cpu(rom),sig:{A:0,B:0,R:0},q:0,prev:0,cache:[]};
 // Стимулы меняются по одному. В проверку входят удержание при высоком CLK и асинхронный сброс.
 const tests=m.id===4?['0000','1000','1101','0100','0000','0100','1101','1000']:
 ['0000','1000','1101','0101','0001','0010','0000','1000','1101','1001','0001','0100','1100','1110','1100','1000','1101','1110'];
 for(const row of tests){
  const [A,B,R,want]=[...row].map(Number);q.sig={A,B,R};q.last=-1;q.cache=[];
  const off=solve(m.parts,0,false,false,{A,B,R,Y:want});
  if(off.i>=.1)return 'LED запитан в обход контроллера. Подключи его к OUT0 через резистор.';
  const phase=m.id===4?'A='+A+', B='+B:'D='+A+', CLK='+B+', R='+R;
  for(let i=0;i<64;i++){
   const n=state(q);
   if(n.short||n.port>8||n.overload)return 'Перегрузка или замыкание. Проверь выходы при '+phase;
   if(n.loop||n.y===null)return 'Неопределённый выход U1 при '+phase;
   if(n.y!==want)return 'При '+phase+' ожидается выход '+want+'. Проверь тип U1 и входы.';
   if(n.input!==want)return 'На U1 есть '+want+', но IN0 читает другое значение. Проверь контакт J12.';
   tick(q);
   if(i>=16&&(want?amps(q)<2||amps(q)>6:amps(q)>=.1))return 'При '+phase+' проверь программу и цепь индикатора.';
   if(q.c.out&&amps(q)>8)return 'Ток индикатора выше 8 мА.';
  }
 }
 if(!q.c.reads||!q.c.writes)return 'Нужны чтение IN0 и запись OUT0.';
 return ''
}
