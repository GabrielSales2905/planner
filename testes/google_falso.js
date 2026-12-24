// Google de mentira, só com o que a Ponte.gs usa, para rodar o código verdadeiro dela no Chrome.
var P={},PL=null,EV=[],GAT=[],AG=0,nE=0;
var PropertiesService={getScriptProperties:()=>({getProperty:k=>P[k]??null,setProperty:(k,v)=>{P[k]=v}})};
var ContentService={MimeType:{JSON:1},createTextOutput:t=>({setMimeType:()=>t})},LockService={getScriptLock:()=>({waitLock(){},releaseLock(){}})};
var Utilities={DigestAlgorithm:{SHA_256:1},computeDigest:(a,k)=>[...k].map(c=>c.charCodeAt(0)-128),formatDate:d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
var folha={getRange:(l,c,n,m)=>typeof l==='string'?{setNumberFormat(){}}:{getValues:()=>PL.slice(l-1,l-1+n).map(x=>[...x]),setValues:v=>v.forEach((x,i)=>PL[l-1+i]=[...x])},appendRow:v=>PL.push([...v]),setFrozenRows(){},getLastRow:()=>PL.length,deleteRow:n=>PL.splice(n-1,1)};
var SpreadsheetApp={getActiveSpreadsheet:()=>({getSheetByName:()=>PL&&folha,insertSheet:()=>{PL=[];return folha}})};
var vale=e=>{const s=e.start,f=e.end;if(!(s.date?s.date<f.date:s.dateTime<f.dateTime&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:00$/.test(f.dateTime)))throw Error('Invalid time range');return JSON.parse(JSON.stringify(e))},onde=i=>{const k=EV.findIndex(e=>e.id===i);if(k<0)throw Error('Not Found');return k};
var Calendar={Calendars:{insert:()=>{AG++;return{id:'ag'}}},Events:{insert:(e,a)=>{const x={...vale(e),id:'e'+(++nE)};EV.push(x);return x},update:(e,a,i)=>{EV[onde(i)]={...vale(e),id:i}},remove:(a,i)=>{EV.splice(onde(i),1)}}};
var ScriptApp={getProjectTriggers:()=>[...GAT],deleteTrigger:t=>GAT.splice(GAT.indexOf(t),1),newTrigger:f=>({timeBased:()=>({everyDays:()=>({atHour:()=>({create:()=>GAT.push({getHandlerFunction:()=>f})})})})})};
