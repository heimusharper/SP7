// SPDX-License-Identifier: AGPL-3.0-only
// Полюс-7 • учебное подмножество RV32I
const lamp='lui x5, 0x40000\naddi x6, x0, 1\nsw x6, 4(x5)\nhold: jal x0, hold';
const gate='lui x5, 0x40000\nloop: lw x6, 0(x5)\nandi x6, x6, 0\nsw x6, 4(x5)\njal x0, loop';
function assemble(text){
 const labels=new Map(), lines=[];
 function bad(n,s){throw Error('Строка '+(n+1)+' • '+s)}
 text.split('\n').forEach((raw,n)=>{
 let s=raw.split('#')[0].trim().toLowerCase();
 if(!s||s==='.text'||s==='.globl _start')return;
 let l=s.match(/^(\w+):/);
 if(l){if(labels.has(l[1]))bad(n,'Метка повторяется');labels.set(l[1],lines.length*4);s=s.slice(l[0].length).trim()}
 if(s)lines.push({s,n})
 });
 if(!lines.length||lines.length>256)throw Error('Допустимо от 1 до 256 команд');
 return lines.map(({s,n},i)=>{
 const reg=t=>{if(!/^x([12]?\d|3[01])$/.test(t))bad(n,'Нужен регистр x0…x31');return +t.slice(1)};
 const val=(t,min=-2048,max=2047)=>{if(!/^(?:-?\d+|0x[0-9a-f]+)$/.test(t)||+t<min||+t>max)bad(n,'Ожидается число от '+min+' до '+max);return +t};
 const [op,...a]=s.replace(/,/g,' ').split(/\s+/);
 const size=k=>{if(a.length!==k)bad(n,'Нужно операндов — '+k)};
 let w;
 if(op==='lui'){size(2);w=val(a[1],0,1048575)<<12|reg(a[0])<<7|55}
 else if(['andi','addi','sltiu','xori'].includes(op)){size(3);w=val(a[2])<<20|reg(a[1])<<15|({andi:7,addi:0,sltiu:3,xori:4}[op])<<12|reg(a[0])<<7|19}
 else if(op==='lw'||op==='sw'){
 size(2);let p=a[1].match(/^([^()]+)\((x\d+)\)$/);if(!p)bad(n,'Пример адреса — 4(x5)');
 let off=val(p[1]),r=reg(a[0]);w=reg(p[2])<<15|2<<12;
 w|=op==='lw'?off<<20|r<<7|3:(off>>5)<<25|r<<20|(off&31)<<7|35
 }else if(op==='sub'){
 size(3);w=0x40000033|reg(a[2])<<20|reg(a[1])<<15|reg(a[0])<<7
 }else if(['bltu','beq','bne'].includes(op)){
 size(3);if(!labels.has(a[2]))bad(n,'Неизвестная метка '+a[2]);
 let j=labels.get(a[2])-4*i;
 w=(j>>>12&1)<<31|(j>>>5&63)<<25|reg(a[1])<<20|reg(a[0])<<15|({bltu:6,beq:0,bne:1}[op])<<12|(j>>>1&15)<<8|(j>>>11&1)<<7|99
 }else if(op==='jal'){
 size(2);if(!labels.has(a[1]))bad(n,'Неизвестная метка '+a[1]);
 let j=labels.get(a[1])-4*i;w=(j>>>20&1)<<31|(j&2046)<<20|(j>>>11&1)<<20|(j&0xff000)|reg(a[0])<<7|111
 }else bad(n,'Доступны LUI, ADDI, ANDI, SLTIU, XORI, LW, SW, SUB, BEQ, BNE, BLTU, JAL');
 return {w:w>>>0,n}
 })
}
function cpu(rom){return {rom,r:new Uint32Array(32),pc:0,t:0,out:0,out1:0,timers:0,hot:0,reads:0,writes:0,adcReads:0,pwmWrites:0,duty:null}}
function execute(c,input,adc=null){
 const ins=c.rom[c.pc/4];if(!ins)throw Error('Конец программы. Добавь цикл JAL.');
 const w=ins.w,a=c.r[w>>>15&31], b=c.r[w>>>20&31], d=w>>>7&31;
 let next=c.pc+4;
 switch(w&127){
 case 55:c.r[d]=w&0xfffff000;break;
 case 3:{
  const addr=(a+(w>>20))>>>0;
  if(addr===0x4000000c){c.r[d]=Math.floor(c.t/1000);c.timers++}
  else if(addr===0x40000008){
   if(adc===null)throw Error('ADC0 не подключён. Проверь J11.');
   c.r[d]=adc;c.adcReads++
  }else if(addr===0x40000000){
   if(input===null)throw Error('На IN0 неопределённый уровень.');
   c.r[d]=input;c.reads++
  }else throw Error('Для чтения IN0 используй 0(x5), для ADC0 — 8(x5).');
  break
 }
 case 19:{
  let op=w>>12&7,imm=w>>20;
  c.r[d]=op===7?a&imm:op===3?+(a<(imm>>>0)):op===4?a^imm:a+imm;break
 }
 case 35:{
  const addr=(a+((w>>25)<<5|d))>>>0;
  if(addr===0x40000004){c.out=b&1;c.out1=(b>>>1)&1;c.duty=null}
  else if(addr===0x40000010){c.duty=Math.min(b,1023);c.pwmWrites++}
  else throw Error('Запись OUT0 — 4(x5), ШИМ — 16(x5).');
  c.writes++;break
 }
 case 51:c.r[d]=a-b;break;
 case 99:if((w>>12&7)===6?a<b:(w>>12&7)===1?a!==b:a===b)next=c.pc+((w>>31<<12)|(w>>>7&1)<<11|(w>>>25&63)<<5|d&30);break;
 case 111:c.r[d]=next;next=c.pc+((w>>31<<20)|(w&0xff000)|(w>>>20&1)<<11|(w>>>21&2046)<<1);break;
 default:throw Error('Неизвестная команда')
 }
 c.r[0]=0;c.pc=next;c.t++;if(c.duty!==null)c.out=+(c.duty===1023||(c.t%1024)<c.duty)
}
// Узлы макетной платы. Питание и порты подведены под платой.
function net(p){return 'VZ'.includes(p[0])?p[0]:(p[0]<='E'?'u':'d')+p.slice(1)}
function part(t,a,b,r=330){return {t,a,b,r}}
function preset(id){
 if(id>=8)return [part('W','H3','H11'),part('W','B2','H5')];
 const list=[part('R','C5','C10',id===2?1000:330),part('L','D10','D13'),part('W','E13','Z13')];
 if(id!==1)list.push(part('W','B2','B5'));
 if(id===3)list.push(part('K','H6','H10'),part('W','V6','F6'));
 if(id===4||id===5)list.push(part('W','H4','H5'),part('W','H8','H7'));
 if(id===5)list.push(part('W','H12','H2'));
 if(id===7)list.push(part('R','H6','H11',10000));
 return id?list:[]
}
// Постоянный ток. Идеальные проводники объединяются до составления матрицы.
// Единственный LED имеет порог 2 В и дифференциальное сопротивление 1 Ом.
function switchState(m){return m.closedKeys||m.pressed}
function network(parts,out,pressed,dead=false,drives=null,lab=null){
 const links=new Map();
 function root(k){while(links.has(k))k=links.get(k);return k}
 const node=p=>root(net(p));
 for(const p of parts)if(p.t==='W'||(p.t==='K'&&(pressed instanceof Set?pressed.has(p):pressed))){
  const {a,b}=p;
  let i=node(a),j=node(b);if(i!==j)links.set(i,j)
 }
 const v=node('V1'),g=node('Z1'),o=node('A2'),input=node('J2');
 if(v===g)return {short:true,voltage:()=>null,i:0,input:0,port:0};
 const fixed=new Map([[v,3.3],[g,0],['src',3.3*out]]);
 const edges=[[o,'src',20],[input,g,10000]];
 const outputs=[];
 if(lab?.power){
  edges.push([node('J5'),g,100000],[node('J9'),v,1e6],[node('J14'),v,1e6]);
  if(lab.base)edges.push([node('J5'),g,10,.7]);
  if(lab.on)edges.push([node('J9'),g,lab.base?1.5:.25]);
  if(lab.contact)edges.push([node('J12'),node('J13'),.1])
 }
 if(lab){
  const pos=lab.pot/100;
  edges.push([node('J3'),v,Math.max(.001,(1-pos)*10000)],[node('J3'),g,Math.max(.001,pos*10000)]);
  fixed.set('pulse',lab.pulse*3.3);edges.push([node('J6'),'pulse',20]);
  outputs.push(['J6','pulse'])
 }
 if(drives?.dual){
  fixed.set('src1',3.3*drives.out1);
  edges.push([node('A15'),'src1',20],[node('J15'),g,10000]);
  outputs.push(['A15','src1'])
 }else if(drives?.pair){
  fixed.set('remote',drives.rx*3.3);
  edges.push([node('J15'),g,10000],[node('J16'),'remote',20]);
  outputs.push(['J16','remote'])
 }else if(drives){
  for(const [pin,k] of [['J4','A'],['J8','B'],['J15','R'],['J12','Y']]){
   if(drives[k]===null)continue;
   fixed.set(k,drives[k]*3.3);edges.push([node(pin),k,20]);outputs.push([pin,k])
  }
  for(const p of ['J5','J7','J9'])edges.push([node(p),g,10000])
 }
 for(const p of parts)if(p.t==='R')edges.push([node(p.a),node(p.b),p.r]);
 return {node,v,g,o,input,fixed,edges,outputs,led:parts.find(p=>p.t==='L')}
}
function solve(parts,out,pressed,dead=false,drives=null,lab=null){
 const circuit=network(parts,out,pressed,dead,drives,lab);
 if(circuit.short)return circuit;
 const {node,g,o,input,fixed,edges,outputs,led}=circuit;
 const lamps=led&&!lab&&!dead?parts.filter(p=>p.t==='L'):[];
 const multi=lamps.length>1;
 const start=edges.length;
 if(multi)for(const p of lamps)edges.push([node(p.a),node(p.b),1e9]);
 else if(led&&!dead)edges.push(lab?.conduct?[node(led.a),node(led.b),1,2]:[node(led.a),node(led.b),1e9]);
 function linear(){
  const live=new Set(fixed.keys());
  for(let i=0;i<edges.length;i++)for(const [a,b] of edges){if(live.has(a))live.add(b);if(live.has(b))live.add(a)}
  let keys=[...live].filter(k=>!fixed.has(k)),n=keys.length;
  const M=keys.map(()=>new Float64Array(n+1));
  function stamp(a,b,r,e){
   let i=keys.indexOf(a),j=keys.indexOf(b);if(i<0)return;
   M[i][i]+=1/r;M[i][n]+=e/r;
   if(j<0)M[i][n]+=fixed.get(b)/r;else M[i][j]-=1/r
  }
  for(const [a,b,r,e=0] of edges)if(a!==b){stamp(a,b,r,e);stamp(b,a,r,-e)}
  if(lab?.inject){
   const ia=keys.indexOf(node(lab.cap.a)),ib=keys.indexOf(node(lab.cap.b));
   if(ia>=0)M[ia][n]+=.001;
   if(ib>=0)M[ib][n]-=.001
  }
  for(let i=0;i<n;i++){
   let d=M[i][i];if(!(d>0))throw Error('Неустойчивый расчёт сети');
   for(let j=n;j>=i;j--)M[i][j]/=d;
   for(let k=0;k<n;k++)if(k!==i){let f=M[k][i];for(let j=i;j<=n;j++)M[k][j]-=f*M[i][j]}
  }
  const ans=new Map(fixed);keys.forEach((k,i)=>ans.set(k,M[i][n]));return ans
 }
 let ans=linear(),i=0;
 const voltage=p=>ans.get(node(p))??null;
 let currents;
 if(multi){
  // Re-evaluate the conducting branches after each linear solve.
  for(let pass=0;pass<=2*lamps.length+2;pass++){
   let changed=false;
   for(const [index,p] of lamps.entries()){
    const branch=edges[start+index];
    const on=voltage(p.a)-voltage(p.b)>2;
    if(on===(branch[2]===1))continue;
    branch[2]=on?1:1e9;branch[3]=on?2:0;changed=true
   }
   if(!changed)break;
   ans=linear()
  }
  currents=new Map(lamps.map(p=>[p,Math.max(0,1000*(voltage(p.a)-voltage(p.b)-2))]));
  i=[...currents.values()].reduce((a,b)=>a+b,0)
 }else if(!lab&&led&&!dead&&voltage(led.a)-voltage(led.b)>2){
  edges.pop();edges.push([node(led.a),node(led.b),1,2]);ans=linear();
  i=Math.max(0,1000*(voltage(led.a)-voltage(led.b)-2))
 }
 const u=ans.get(input);
 return {voltage,i,currents,joined:(a,b)=>node(a)===node(b),overload:outputs.some(([p,k])=>Math.abs(voltage(p)-fixed.get(k))>.16),port:Math.abs(3.3*out-ans.get(o))*50,input:u<.9900001?0:u>=2.31?1:null}
}
function state(m){
 if(m.gallery===20){
  const k=m.c.out+2*m.c.out1;
  if(!m.cache[k]){
   const s=solve(m.parts,m.c.out,switchState(m),false,{dual:true,out1:m.c.out1});
   const high=bit(s.voltage('J15'));
   s.input=s.input===null||high===null?null:s.input+2*high;
   m.cache[k]=s
  }
  return m.cache[k]
 }
 if(m.pair){
  const k=m.c.out+2*Number(m.pressed)+4*Number(m.dead)+8*m.rx;
  return m.cache[k]??=solve(m.parts,m.c.out,m.pressed,m.dead,{pair:true,rx:m.rx})
 }
 if(m.power)return powerState(m);
 if(m.analog)return analogState(m);
 const k=m.c.out+2*Number(m.pressed)+4*Number(m.dead);
 if(m.kind){
  if(m.last!==k){m.result=moduleState(m);m.last=k}
  return m.result
 }
 return m.cache[k]??=solve(m.leak?[...m.parts,m.leak]:m.parts,m.c.out,switchState(m),m.dead)
}
function amps(m){return state(m).i}
function input(m){return state(m).input}
function tick(m){
 if(m.power)return powerTick(m);
 if(state(m).short)throw Error('Короткое замыкание шин. Удали перемычку.');

 execute(m.c,input(m),state(m).adc);
 if(m.analog){const s=state(m);m.uc=s.next;m.wave=null}
 m.c.hot=m.id&&amps(m)>15?m.c.hot+1:0;
 if(m.c.hot>=20000){m.dead=true;if(m.id)m.score=Math.max(0,m.score-10);return true}
 return false
}
function verify(m,rom){
 if(m.power)return verifyPower(m,rom);
 if(m.dead)return 'Замени сгоревший светодиод.';
 if(m.id>=6)return verifyAnalog(m,rom);
 if(m.id>=4)return verifyLogic(m,rom);
 if(m.id===1&&!(m.before&&m.after))return 'Запиши напряжение на C5 до ремонта и после него.';
 if(!m.parts.some(p=>p.t==="L"))return "Установи LED.";
 for(const pressed of [false,true]){
  const off=solve(m.parts,0,pressed);
  if(off.short)return 'Шины замкнуты. Проверь кнопку и провода.';
  if(off.i>=.1)return 'При выключенном OUT0 светодиод получает питание. Проверь обход выхода.';
  if(m.id===3&&off.input!==+pressed)return 'IN0 не повторяет состояние кнопки. Проверь J2 и контакты кнопки.';
 }
 const patterns=m.id===3?[[[0,100000],[1,50000],[0,80000],[1,400000],[0,120000]],[[1,200000],[0,100000]],[[0,300000]]]:[[[0,50000]]];
 for(const pattern of patterns){
 const q={...m,c:cpu(rom)};
 for(let [closed,duration] of pattern){
 q.pressed=closed;
 for(let i=0;i<duration;i++){
 const prev=state(q);
 if(prev.input===null&&((q.c.rom[q.c.pc/4]?.w&127)===3))return 'Неопределённый уровень IN0.';
 execute(q.c,prev.input);const circuit=state(q);let a=circuit.i;
 if(circuit.port>8||a>8||q.dead)return 'Перегрузка. Подбери большее сопротивление.';
 if(i>=10000&&((m.id===3&&!closed)?a>=.1:a<2||a>6))
 return !q.c.out&&closed?'На IN0 единица, а OUT0 выключен. Проверь маску ANDI.':a>0&&a<2?'Ток ниже 2 мА. Уменьши сопротивление.':'Проверь запись в OUT0 и ток светодиода.';
 }
 }
 if(!q.c.writes||(m.id===3&&!q.c.reads))return 'Проверь команды доступа к портам.'
 }
 return ''
}
