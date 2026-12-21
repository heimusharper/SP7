// SPDX-License-Identifier: AGPL-3.0-only
// Only samples produced by the visible controller count. verifyLogic uses a separate CPU.
const captureSteps=['D=1, CLK=0, R=0','D=1, CLK=1, R=0','D=0, CLK=1, R=0','D=0, CLK=1, R=1'];
const combinations=['00','10','11','01'];
function needsTrace(){return m.id===4||m.id===5}
function traceInstruction(){
 const mask=m.proof||0;
 if(mask===15)return 'Измерения готовы. Нажми «Проверить».';
 if(m.id===4)return 'Сними ещё A/B: '+combinations.filter((_,i)=>!(mask&(1<<i))).join(', ')+'.';
 return 'Следующий замер: '+captureSteps[[0,1,3,7].indexOf(mask)]+'.'
}
function tracePanel(){
 $('toTrace').hidden=$('measureControls').hidden=!needsTrace();
 $('traceLog').hidden=!needsTrace();
 if(!needsTrace())return;
 for(const k of ['A','B','R']){
  $('trace'+k).textContent=$('sw'+k).textContent;
  $('trace'+k).disabled=$('sw'+k).disabled;
  $('trace'+k).hidden=k==='R'&&m.id===4
 }
 const mask=m.proof||0;
 $('measureGoal').textContent=traceInstruction();
 $('traceLog').textContent=(m.id===4?combinations:captureSteps).map((text,i)=>
  (mask&(1<<i)?'✓ ':'○ ')+text+(mask&(1<<i)?(m.id===4?' → Y '+Number(i===2):' → Q '+Number(i===1||i===2)):'')).join('   ·   ')
}
function forgetTrace(){
 if(m?.gallery)clearGallery();
 if(!m||!needsTrace())return;
 m.proof=0;h=[]
}
function takeTrace(){
 if(!needsTrace())return;
 run=false;
 if(dirty&&!build())return;
 if(m.id===5&&m.kind!=='D')return say('Сначала поставь D-триггер.');
 if(m.id===4&&m.kind!=='AND')return say('Для двух разрешений нужен модуль И.');
 const before=m.c.t;
 advance(16);
 if(m.c.t!==before+16||m.dead||state(m).short)return;
 const [input,out,a,b,r,y]=h.at(-1),mask=m.proof||0;
 const index=m.id===4?combinations.indexOf(''+a+b):[0,1,3,7].indexOf(mask);
 if(mask===15)return say(traceInstruction());
 if(a!==m.sig.A||b!==m.sig.B||m.id===5&&r!==m.sig.R)return say('Проверь провода между переключателями и входами модуля.');
 if(m.id===5&&('D='+a+', CLK='+b+', R='+r)!==captureSteps[index])return say(traceInstruction());
 const expected=Number(m.id===4?index===2:index===1||index===2);
 if(y!==expected)return say(m.id===5?'Проверь CLK и сброс. Чтобы начать заново, нажми «Сброс измерений».':'Проверь логический модуль.');
 if(input!==y||out!==y)return say('Сравни дорожки выхода U1, IN0 и OUT0. Проверь связь J12 с J2 и программу.');
 m.proof=mask|(1<<index);
 tracePanel();remember();
 say('Записано 16 тактов. '+traceInstruction());
 $('analysisPanel').scrollIntoView?.({block:'center'})
}
$('toTrace').onclick=()=>$('analysisPanel').scrollIntoView({block:'center'});
for(const k of ['A','B','R'])$('trace'+k).onclick=()=>$('sw'+k).click();
$('sampleLogic').onclick=takeTrace;
$('clearLogic').onclick=()=>{
 run=false;forgetTrace();m.sig={A:0,B:0,R:0};resetLogic();build();
 if(!dirty)say('Входы и запись сброшены. '+traceInstruction())
}
