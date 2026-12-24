// Google de mentira, só com o que a Ponte.gs usa, para rodar o código verdadeiro dela no Chrome.
var P={CHAVE_APP:'a'.repeat(40),CHAVE_CLAUDE:'c'.repeat(40)},PL=[],EV=[],GAT=[],nE=0;
var PropertiesService={getScriptProperties:()=>({getProperty:k=>P[k]??null,setProperty:(k,v)=>{P[k]=v}})};
var ContentService={MimeType:{JSON:1},createTextOutput:t=>({setMimeType:()=>t})},LockService={getScriptLock:()=>({waitLock(){},releaseLock(){}})};
var Utilities={formatDate:d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
var folha={getRange:(l,c,n,m)=>typeof l==='string'?{setNumberFormat(){}}:{getValues:()=>PL.slice(l-1,l-1+n).map(x=>[...x]),setValues:v=>v.forEach((x,i)=>PL[l-1+i]=[...x])},appendRow:v=>PL.push([...v]),setFrozenRows(){},getLastRow:()=>PL.length,deleteRow:n=>PL.splice(n-1,1)};
var SpreadsheetApp={create:()=>({getSheets:()=>[folha],getId:()=>'pl'}),openById:()=>({getSheets:()=>[folha]})};
var mk=(t,i,f,o,dia)=>{const e={t,i,f,o,dia,id:'e'+(++nE),av:[],tag:{},getId(){return this.id},deleteEvent(){const k=EV.indexOf(e);if(k<0)throw Error('ja apagado');EV.splice(k,1)},removeAllReminders(){this.av=[]},addPopupReminder(m){if(m<5)throw Error('minimo 5');this.av.push(m)},getTag(k){return this.tag[k]??null},setTag(k,v){this.tag[k]=v}};EV.push(e);return e};
var ag={getId:()=>'ag',getEventById:i=>EV.find(e=>e.id===i)||null,createEvent:(t,i,f,o)=>{if(f<=i)throw Error('fim antes');return mk(t,i,f,o)},createAllDayEvent:(t,d,o)=>mk(t,d,null,o,true),getEventsForDay:d=>EV.filter(e=>e.i.toDateString()===d.toDateString())};
var CalendarApp={getCalendarById:i=>i==='ag'?ag:null,createCalendar:()=>ag},ScriptApp={getProjectTriggers:()=>GAT,deleteTrigger:t=>GAT.splice(GAT.indexOf(t),1),newTrigger:f=>({timeBased:()=>({everyDays:()=>({atHour:()=>({create:()=>GAT.push({getHandlerFunction:()=>f})})})})})};
