{
'use strict';
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const ST=[['fazer','A fazer','var(--mut)'],['fazendo','Fazendo','var(--blue)'],['esperando','Esperando','var(--amb)'],['feito','Feito','var(--v)']],SN=Object.fromEntries(ST.map(s=>[s[0],s[1]]));
const ETA=['Pedido','Base','Cálculo','Validação','No ar'],TIT={agenda:'Agenda',quadro:'Quadro',reunioes:'Reuniões',consulta:'Consulta'},COL=['tarefas','reunioes','entregas','dicionario','memorial'],DIA_MIN=480;
const p2=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()),dia=(n,b=new Date())=>new Date(b.getFullYear(),b.getMonth(),b.getDate()+n),deIso=s=>{const[a,m,d]=String(s).split('-').map(Number);return new Date(a,m-1,d)};
const SEM=['domingo','segunda','terça','quarta','quinta','sexta','sábado'],hojeS=()=>iso(new Date()),curta=s=>{const d=deIso(s);return isNaN(d)?'':p2(d.getDate())+'/'+p2(d.getMonth()+1)};
const nome=s=>s===hojeS()?'Hoje':s===iso(dia(1))?'Amanhã':s===iso(dia(-1))?'Ontem':(x=>x[0].toUpperCase()+x.slice(1))(SEM[deIso(s).getDay()]||' ');
const min=h=>{const[a,b]=String(h||'').split(':').map(Number);return a*60+b},tempo=m=>m<60?m+' min':Math.floor(m/60)+'h'+(m%60?p2(m%60):''),dias=s=>Math.round((deIso(hojeS())-deIso(s))/864e5);
const real=Object.fromEntries(COL.map(c=>[c,[]]));let D=real,carga='espera',aba='agenda',sub='tarefas',aberta=null,ex=false,desf=null,tav=0,form=null,fila=[],rev='',indo=false,rede='';
const CK='<i><svg viewBox="0 0 14 14" fill="none" stroke="#04140b" stroke-width="2.6" aria-hidden="true"><path d="M2 7.5 5.5 11 12 3.5"/></svg></i>';

function exemplos(){const d=n=>iso(dia(n)),h=hojeS();return{
 tarefas:[{id:'a',titulo:'Mandar a lista de relatórios para a Ana',status:'fazer',data:d(-1),reuniao:'r0'},{id:'b',titulo:'Conferir o total de vendas com o sistema',status:'fazendo',data:h,foco:h,duracao:90,detalhe:'O painel mostra menos que o relatório. Ver se é filtro de filial.',itens:[{t:'Baixar o relatório do sistema',ok:true},{t:'Comparar por filial',ok:false}]},{id:'c',titulo:'Acesso à base de estoque',status:'esperando',quem:'TI',data:d(2),desde:d(-4)},{id:'d',titulo:'Primeira versão do indicador de ruptura',status:'fazer',data:d(4),duracao:180,reuniao:'r1'},{id:'e',titulo:'Mapear quem é dono de cada planilha',status:'fazer'},{id:'f',titulo:'Pedir acesso ao Power BI',status:'feito',data:h,feito_em:h}],
 reunioes:[{id:'r1',titulo:'Alinhamento de indicadores',data:h,hora:'16:00',fim:'17:00',com:'gestora e comercial',pauta:['O que entra em ruptura','Prazo da primeira versão']},{id:'r0',titulo:'Conhecendo a área',data:d(-3),hora:'10:00',com:'Ana',resumo:'A equipe usa três relatórios e refaz as contas à mão.',decidido:['Começar pelo relatório de vendas'],pontos:['O fechamento sai no quinto dia útil'],confirmar:['Se a filial nova já entra no total']}],
 entregas:[{id:'g',nome:'Relatório de vendas por filial',etapa:3,prazo:d(1),para:'Comercial',proximo:'Bater o total com o sistema'},{id:'h',nome:'Indicador de ruptura',etapa:1,prazo:d(4),para:'Gestora',proximo:'Receber o acesso à base de estoque'}],
 dicionario:[{id:'x',termo:'Ruptura',tipo:'Termo',significado:'Produto que deveria estar disponível e está sem estoque.',fonte:'Base de estoque',quem:'Ana'},{id:'y',termo:'SKU',tipo:'Sigla',significado:'Código que identifica cada produto.'}],
 memorial:[{id:'z',nome:'Taxa de ruptura',para:'Reunião mensal do comercial',fonte:'Base de estoque, posição do fim do dia',formula:'produtos sem estoque ÷ produtos ativos',entra:'Só produtos ativos. Lançamentos ficam de fora.',conferir:'O número de produtos ativos bate com o cadastro.',mudancas:[{data:d(-1),texto:'Passou a tirar os lançamentos.'}]}]}}

/* ---------- dados: cópia no aparelho e fila de envio ---------- */
const guarda=(k,v)=>{try{localStorage.setItem('pl_'+k,JSON.stringify(v))}catch(e){}},le=(k,p)=>{try{return JSON.parse(localStorage.getItem('pl_'+k))??p}catch(e){return p}},salva=()=>{guarda('dados',real);guarda('fila',fila)};
const acha=(c,i)=>D[c]?.find(x=>x.id===i);
function aplica({c,id,m},B=real){const l=B[c];if(!l)return;const k=l.findIndex(x=>x.id===id);if(!m){if(k>=0)l.splice(k,1)}else if(k<0)l.push({...m,id});else l[k]={...l[k],...m}}
function grava(c,id,m){const o={c,id,m};if(ex)aplica(o,D);else{aplica(o);fila.push(o);salva();manda()}pinta()}
async function chama(o){const c=new AbortController(),t=setTimeout(()=>c.abort(),30000);try{const r=await fetch(le('u',''),{method:'POST',body:JSON.stringify({...o,chave:le('k','')}),signal:c.signal});return await r.json()}finally{clearTimeout(t)}}
/* Manda o que mudou aqui e traz o que mudou lá. Sem internet, fica na fila e vai depois. */
async function manda(){if(indo||!le('u',''))return;indo=true;const n=Math.min(fila.length,200);
 try{const r=await chama({acao:'sincroniza',ops:fila.slice(0,n),rev});
  if(!r.ok){rede=r.erro==='sem_acesso'?'Este acesso não vale mais. Peça um link novo':'O Google deu erro. Tento de novo sozinho';if(carga!=='ok')carga='erro'}
  else{fila.splice(0,n);rede='';if(r.dados){for(const c of COL)real[c]=r.dados[c]||[];fila.forEach(o=>aplica(o))}rev=r.rev;guarda('rev',rev);carga='ok';salva();if(r.dados)pinta()}}
 catch(e){rede='Sem conexão';if(carga!=='ok')carga='erro'}
 indo=false;estado();if(!rede&&fila.length)manda()}
function estado(){const a=new Date();$('sub').textContent=rede?rede+(fila.length?`. ${fila.length} ${fila.length===1?'mudança guardada':'mudanças guardadas'} aqui`:''):SEM[a.getDay()]+', '+a.getDate()+' de '+a.toLocaleDateString('pt-BR',{month:'long'})}
function avisa(t,f){clearTimeout(tav);desf=f||null;$('avt').textContent=t;$('avb').hidden=!f;$('av').hidden=false;tav=setTimeout(()=>$('av').hidden=true,6000)}
const agora=()=>new Date().toISOString();
function muda(id,m){const a=acha('tarefas',id);if(!a)return;if('status'in m){m.feito_em=m.status==='feito'?hojeS():'';m.desde=hojeS()}const v={};for(const k in m)v[k]=a[k]??'';grava('tarefas',id,{...m,mudou_no_app:agora()});avisa('status'in m?SN[m.status]:m.foco?'No foco de hoje':'Fora do foco',()=>grava('tarefas',id,{...v,mudou_no_app:agora()}))}

/* ---------- telas ---------- */
const est=t=>t.status||'fazer',ativa=t=>est(t)!=='feito',resto=t=>[est(t)==='esperando'&&'Esperando '+(t.quem||'resposta')+(t.desde&&dias(t.desde)>0?' há '+dias(t.desde)+(dias(t.desde)===1?' dia':' dias'):''),est(t)==='fazendo'&&'Fazendo',est(t)!=='esperando'&&t.quem&&'com '+t.quem,t.itens?.length&&t.itens.filter(i=>i.ok).length+' de '+t.itens.length,t.duracao&&tempo(+t.duracao)].filter(Boolean).map(esc).join(' · ');
const linhaT=t=>`<div class="it ${ativa(t)?'':'fe'}">${t.hora?`<span class="hr">${esc(t.hora)}</span>`:''}<button class="t" data-a="tarefas/${esc(t.id)}"><b>${esc(t.titulo)}</b>${resto(t)?`<span class="m">${resto(t)}</span>`:''}</button><button class="ok" data-ok="${esc(t.id)}" aria-label="${ativa(t)?'Marcar como feito':'Reabrir'}">${CK}</button></div>`;
const linhaR=r=>`<div class="it">${r.hora?`<span class="hr">${esc(r.hora)}</span>`:''}<button class="t" data-a="reunioes/${esc(r.id)}"><b>${esc(r.titulo)}</b><span class="m">${r.evento?'Evento':'Reunião'}${r.com?' com '+esc(r.com):''}${r.local?' · '+esc(r.local):''}</span></button></div>`;
const vazio=(t,x)=>`<div class="va"><h2>${t}</h2><p>${x}</p>${ex?'':'<button class="bt" data-ex>Ver com exemplos</button>'}</div>`;
const espera=()=>carga==='ok'||ex?'':carga==='link'?vazio('Falta conectar','Abra uma vez pelo link de acesso que o Claude te passou.'):`<div class="va"><p>${carga==='erro'?'Não consegui falar com o seu Google. Confira a internet, eu tento de novo sozinho.':'Abrindo'}</p></div>`;
const durR=r=>r.hora?(r.fim&&min(r.fim)>min(r.hora)?min(r.fim)-min(r.hora):60):0;

function topo(){const h=hojeS(),t=new Date(),m=t.getHours()*60+t.getMinutes(),R=D.reunioes.filter(r=>r.data===h),T=D.tarefas.filter(x=>x.data===h||x.foco===h||(ativa(x)&&x.data&&x.data<h)),F=D.tarefas.filter(x=>x.foco===h&&ativa(x));
 $('dia').hidden=!!espera()||!(R.length+T.length);if($('dia').hidden)return;
 const px=[...R.map(r=>({r,c:'reunioes'})),...D.tarefas.filter(x=>ativa(x)&&x.data===h&&x.hora).map(r=>({r,c:'tarefas'}))].filter(x=>x.r.hora&&min(x.r.hora)+(x.c==='reunioes'?durR(x.r):0)>=m).sort((a,b)=>min(a.r.hora)-min(b.r.hora))[0],f=F[0]||T.filter(ativa).sort((a,b)=>(a.data||'z')<(b.data||'z')?-1:1)[0],falta=px&&min(px.r.hora)-m;
 const car=R.reduce((s,r)=>s+durR(r),0)+T.filter(ativa).reduce((s,x)=>s+(+x.duracao||0),0),fe=T.filter(x=>!ativa(x)).length,sd=T.filter(x=>ativa(x)&&!x.duracao).length;
 const um=(q,x,c)=>`<p class="m">${q}</p><button class="pr" data-a="${c}/${esc(x.id)}">${esc(x.titulo)}</button>`;
 $('dia').innerHTML=(px&&(falta<=60||!f)?um(falta<=0?'Agora':falta<=60?'Em '+falta+' min':'Às '+esc(px.r.hora),px.r,px.c):f?um(F.length?'Foco de hoje':'Comece por aqui',f,'tarefas'):'<p class="pr">Tudo feito por hoje</p>')
  +`<div class="lr m"><span>${fe} de ${T.length} ${T.length===1?'feita':'feitas'}</span><span class="${car>DIA_MIN?'al':''}">${car?tempo(car)+' de '+tempo(DIA_MIN)+(car>DIA_MIN?', não cabe':''):sd?'Sem tempo estimado':''}</span></div><div class="ba"><i style="width:${T.length?Math.round(fe/T.length*100):0}%"></i></div>`}
function agenda(){const h=hojeS(),g={},poe=(k,o,x)=>(g[k]??=[]).push([o,x]);topo();
 $('sem').innerHTML=Array.from({length:7},(_,i)=>{const d=dia(i),k=iso(d),n=D.tarefas.filter(t=>t.data===k&&ativa(t)).length+D.reunioes.filter(r=>r.data===k).length;return `<button class="${k===h?'h':''} ${n?'n':''}" data-d="${k}" aria-label="${SEM[d.getDay()]}, dia ${d.getDate()}: ${n} ${n===1?'item':'itens'}">${SEM[d.getDay()].slice(0,3)}<b>${d.getDate()}</b><i></i></button>`}).join('');
 for(const t of D.tarefas){if(!ativa(t)){if(t.feito_em===h)poe(h,'99',linhaT(t));continue}const k=t.foco===h?h:!t.data?'z':t.data<h?'0':t.data;poe(k,(t.data<h?t.data:'')+(t.hora||(t.foco===h?'97':'98')),linhaT(t))}
 for(const r of D.reunioes)if(r.data>=h)poe(r.data,r.hora||'00',linhaR(r));
 $('dias').innerHTML=espera()||Object.keys(g).sort().map(k=>`<div class="d" id="d${k}" style="--c:${k==='0'?'var(--red)':k===h?'var(--v)':'var(--ink)'}"><h2>${k==='0'?'Atrasado':k==='z'?'Sem data':nome(k)}${k.length>1?`<span>${curta(k)}</span>`:''}</h2>${g[k].sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0).map(x=>x[1]).join('')}</div>`).join('')||vazio('Tudo livre por aqui','Conte para o Claude o que você tem para fazer e as reuniões marcadas. Ele organiza por data.')}

const segunda=()=>dia(-((new Date().getDay()+6)%7));
function dadosSemana(){const a=iso(segunda()),b=iso(dia(6,segunda())),c=iso(dia(13,segunda()));return{a,b,feito:D.tarefas.filter(t=>!ativa(t)&&t.feito_em>=a&&t.feito_em<=b),trava:D.tarefas.filter(t=>est(t)==='esperando'),vem:D.tarefas.filter(t=>ativa(t)&&est(t)!=='esperando'&&t.data&&t.data<=c).sort((x,y)=>x.data<y.data?-1:1),dec:D.reunioes.filter(r=>r.data>=a&&r.data<=b).flatMap(r=>r.decidido||[]),ent:D.entregas.filter(e=>+e.etapa<4)}}
function quadro(){for(const b of $('sgq').children)b.setAttribute('aria-pressed',b.dataset.q===sub);const w=espera(),h=hojeS();$('fil').hidden=$('cols').hidden=sub!=='tarefas';$('fil').style.display=$('cols').style.display=sub==='tarefas'?'':'none';$('ent').hidden=sub==='tarefas';
 if(sub==='tarefas'){$('fil').innerHTML=w?'':ST.map(([k,n,c])=>`<button data-col="${k}" style="--c:${c}"><b>${D.tarefas.filter(t=>est(t)===k).length}</b>${n}</button>`).join('');
  const x=$('cols').scrollLeft;$('cols').innerHTML=w||ST.map(([k,n,c])=>{const l=D.tarefas.filter(t=>est(t)===k).sort((a,b)=>k==='feito'?((b.feito_em||'')<(a.feito_em||'')?-1:1):((a.data||'z')<(b.data||'z')?-1:1));
   return `<div id="c-${k}" style="--c:${c}"><h2>${n}</h2>${l.slice(0,60).map(t=>`<button class="ca" data-a="tarefas/${esc(t.id)}"><b>${esc(t.titulo)}</b><span class="m">${[t.data&&(k!=='feito'&&t.data<h?`<span class="al">Venceu ${curta(t.data)}</span>`:nome(t.data)+' '+curta(t.data)),resto(t).replace(/^Fazendo( · )?/,'')].filter(Boolean).join(' · ')}</span></button>`).join('')||'<p class="m" style="padding:10px 0">Vazio</p>'}</div>`}).join('');$('cols').scrollLeft=x;return}
 if(sub==='entregas'){$('ent').innerHTML=w||[...D.entregas].sort((a,b)=>(+a.etapa===4)-(+b.etapa===4)||((a.prazo||'z')<(b.prazo||'z')?-1:1)).map(e=>`<button class="ca" data-a="entregas/${esc(e.id)}"><b>${esc(e.nome)}</b>${barra(e)}<span class="m lr"><span class="es">${ETA[+e.etapa||0]}</span><span class="${+e.etapa<4&&e.prazo<h?'al':''}">${e.prazo?'até '+curta(e.prazo):''}</span></span></button>`).join('')||vazio('Nenhum relatório ainda','Cada relatório ou indicador aparece aqui com a etapa em que está: pedido, base, cálculo, validação e no ar.');return}
 const s=dadosSemana(),b=(t,l)=>l.length?`<h3>${t}</h3><ul>${l.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'';
 $('ent').innerHTML=w||`<p class="m">${curta(s.a)} a ${curta(s.b)}</p>`+(b('Feito',s.feito.map(t=>t.titulo))+b('Decidido',s.dec)+b('Relatórios em andamento',s.ent.map(e=>e.nome+': '+ETA[+e.etapa||0]))+b('Esperando',s.trava.map(t=>t.titulo+(t.quem?' ('+t.quem+')':'')))+b('Vem aí',s.vem.map(t=>curta(t.data)+' '+t.titulo))||'<div class="va"><p>Nada registrado nesta semana.</p></div>')+'<div class="ln"><button class="bt f" data-copia>Copiar resumo</button></div>'}
const barra=e=>`<span class="et" role="img" aria-label="Etapa ${(+e.etapa||0)+1} de 5">${ETA.map((_,i)=>`<i class="${i<=(+e.etapa||0)?'s':''}"></i>`).join('')}</span>`;
function reunioes(){const h=hojeS(),l=D.reunioes.filter(r=>!r.evento).sort((a,b)=>(a.data+(a.hora||''))<(b.data+(b.hora||''))?-1:1),f=(t,x)=>x.length?`<h3>${t}</h3>`+x.map(r=>`<button class="li" data-a="reunioes/${esc(r.id)}"><b>${esc(r.titulo)}</b><span class="m">${nome(r.data)} ${curta(r.data)}${r.hora?' · '+esc(r.hora):''}${r.com?' · '+esc(r.com):''}</span></button>`).join(''):'';
 $('reus').innerHTML=espera()||f('Próximas',l.filter(r=>r.data>=h))+f('Já aconteceram',l.filter(r=>r.data<h).reverse())||vazio('Nenhuma reunião ainda','Depois de cada reunião, conte para o Claude como foi. A pauta, as decisões e as tarefas ficam aqui para consultar.')}
const lim=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function consulta(){const q=lim($('busca').value).trim().split(/\s+/).filter(Boolean),tem=o=>{const s=lim(JSON.stringify(Object.values(o)));return q.every(p=>s.includes(p))};
 const b=(c,t,n,x)=>{const l=D[c].filter(tem).sort((a,b)=>lim(n(a))<lim(n(b))?-1:1);return l.length?`<h3>${t}</h3>`+l.slice(0,80).map(o=>`<button class="li" data-a="${c}/${esc(o.id)}"><b>${esc(n(o))}</b><span class="m">${esc(x(o))}</span></button>`).join(''):''};
 let o=b('dicionario','Dicionário',x=>x.termo,x=>x.significado)+b('memorial','Memorial de cálculo',x=>x.nome,x=>x.formula);
 if(q.length)o+=b('entregas','Relatórios',x=>x.nome,x=>ETA[+x.etapa||0])+b('tarefas','Tarefas',x=>x.titulo,x=>SN[est(x)]+(x.data?' · '+curta(x.data):''))+b('reunioes','Reuniões',x=>x.titulo,x=>curta(x.data));
 $('res').innerHTML=espera()||o||(q.length?'<div class="va"><p>Nada encontrado.</p></div>':vazio('Ainda sem termos nem cálculos','Quando aprender uma sigla ou fechar uma conta, conte para o Claude. Fica aqui para consultar na hora.'))}

/* ---------- detalhe ---------- */
const bl=(t,v)=>v&&v.length?`<h3>${t}</h3>`+(Array.isArray(v)?`<ul>${v.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:`<p class="tx">${esc(v)}</p>`):'',vai1=(c,o,n)=>o?`<button class="li" data-a="${c}/${esc(o.id)}"><b>${esc(n)}</b></button>`:'';
function ficha(){if(!aberta||form)return;const[c,id]=aberta.split('/'),o=acha(c,id);if(!o){$('fi').close();return}let s='',ed=false;const h=hojeS();
 if(c==='tarefas'){const r=o.reuniao&&acha('reunioes',o.reuniao),q=o.foco===h;ed=true;s=`<h2>${esc(o.titulo)}</h2><p class="m">${[o.data&&nome(o.data)+' '+curta(o.data)+(o.hora?' às '+esc(o.hora):''),resto(o)].filter(Boolean).join(' · ')}</p><div class="sg" style="margin-top:16px">${ST.map(x=>`<button data-st="${x[0]}" aria-pressed="${x[0]===est(o)}">${x[1]}</button>`).join('')}</div>${bl('Detalhes',o.detalhe)}${o.itens?.length?`<h3>Itens</h3>`+o.itens.map((i,k)=>`<div class="it ${i.ok?'fe':''}"><span class="t"><b>${esc(i.t)}</b></span><button class="ok" data-item="${k}" aria-label="Marcar item">${CK}</button></div>`).join(''):''}${r?'<h3>Veio da reunião</h3>'+vai1('reunioes',r,r.titulo):''}<div class="ln">${ativa(o)?`<button class="bt" data-foco>${q?'Tirar do foco':'Pôr no foco de hoje'}</button>`:''}</div>`}
 else if(c==='reunioes'){const t=D.tarefas.filter(x=>x.reuniao===id);ed=!!o.evento;s=`<h2>${esc(o.titulo)}</h2><p class="m">${[nome(o.data)+' '+curta(o.data)+(o.hora?' às '+esc(o.hora)+(o.fim?' até '+esc(o.fim):''):''),o.com&&'com '+esc(o.com),o.local&&esc(o.local)].filter(Boolean).join(' · ')}</p>${bl('Em uma frase',o.resumo)}${bl('Pauta',o.pauta)}${bl('Decidido',o.decidido)}${t.length?'<h3>Tarefas</h3>'+t.map(linhaT).join(''):''}${bl('Anotações',o.pontos)}${bl('A confirmar',o.confirmar)}`}
 else if(c==='entregas')s=`<h2>${esc(o.nome)}</h2>${barra(o)}<p class="lr m"><span class="es">${ETA[+o.etapa||0]}</span><span>${o.prazo?'até '+curta(o.prazo):''}</span></p>${bl('Próximo passo',o.proximo)}${bl('Para quem',o.para)}${bl('Detalhes',o.detalhe)}${o.memorial&&acha('memorial',o.memorial)?'<h3>Como é calculado</h3>'+vai1('memorial',acha('memorial',o.memorial),acha('memorial',o.memorial).nome):''}`;
 else if(c==='dicionario')s=`<h2>${esc(o.termo)}</h2><p class="m">${esc(o.tipo)}</p>${bl('O que é',o.significado)}${bl('De onde vem',o.fonte)}${bl('Quem explicou',o.quem)}`;
 else s=`<h2>${esc(o.nome)}</h2>${o.formula?`<p class="fm">${esc(o.formula)}</p>`:''}${bl('Para que serve',o.para)}${bl('Fonte',o.fonte)}${bl('Entra e não entra',o.entra)}${bl('Como conferir',o.conferir)}${bl('Mudanças',(o.mudancas||[]).map(m=>curta(m.data)+': '+m.texto))}`;
 $('fic').innerHTML=s+`<div class="ln">${ed?'<button class="bt" data-edita>Editar</button>':''}<button class="bt f" data-x>Fechar</button></div>`}
function abre(a){form=null;aberta=a;ficha();if(aberta&&!$('fi').open)$('fi').showModal();$('fi').scrollTop=0}

/* ---------- criar e editar: só tarefa e evento ---------- */
const CAMPOS={tarefas:[['titulo','O que fazer'],['data','Data','date'],['hora','Hora','time'],['duracao','Quanto tempo leva','dur'],['status','Situação','st'],['quem','Com quem, ou esperando quem'],['detalhe','Detalhes','area']],reunioes:[['titulo','O que é'],['data','Data','date'],['local','Lugar'],['hora','Começa','time'],['fim','Termina','time']]},DUR=[['','Não sei'],[15,'15 min'],[30,'30 min'],[60,'1 hora'],[120,'2 horas'],[180,'3 horas'],[240,'4 horas'],[480,'O dia todo']];
function edita(c,id){form={c,id};const o=id?acha(c,id):{data:aba==='agenda'?hojeS():''},op=(l,v)=>l.map(x=>`<option value="${x[0]}" ${String(x[0])===String(v??'')?'selected':''}>${x[1]}</option>`).join('');
 $('fic').innerHTML=(id?'<h2>Editar</h2>':`<h2>Novo</h2><div class="sg" style="margin-top:12px"><button data-tp="tarefas" aria-pressed="${c==='tarefas'}">Tarefa</button><button data-tp="reunioes" aria-pressed="${c==='reunioes'}">Evento</button></div>`)+`<div class="g2">${CAMPOS[c].map(([k,n,t])=>{const v=o[k],i=`id="e-${k}"`;return `<div class="${/date|time|st|dur/.test(t)||k==='local'?'':'g'}"><label for="e-${k}">${n}</label>`+(t==='st'?`<select ${i}>${op(ST,v||'fazer')}</select>`:t==='dur'?`<select ${i}>${op(v&&!DUR.some(d=>d[0]==v)?[...DUR,[v,tempo(+v)]]:DUR,v)}</select>`:t==='area'?`<textarea ${i}>${esc(v)}</textarea>`:`<input ${i} type="${t||'text'}" value="${esc(v)}" autocomplete="off">`)+'</div>'}).join('')}</div><p class="al" id="eer" role="alert"></p><div class="ln">${id?'<button class="bt al" data-tira>Apagar</button>':''}<button class="bt" data-volta>Cancelar</button><button class="bt f" data-salva>Guardar</button></div>`;if(!$('fi').open)$('fi').showModal();$('fi').scrollTop=0}
function salvaForm(){const{c,id}=form,o=id?acha(c,id):{},m={};for(const[k]of CAMPOS[c]){const v=$('e-'+k).value.trim();if(v!==String(o[k]??''))m[k]=v}
 if(!$('e-titulo').value.trim()){$('eer').textContent='Falta dizer o que é';$('e-titulo').focus();return}if(c==='reunioes'&&!$('e-data').value){$('eer').textContent='Falta a data';$('e-data').focus();return}
 if('status'in m){m.feito_em=m.status==='feito'?hojeS():'';m.desde=hojeS()}if(!id&&c==='reunioes')m.evento=true;const n=id||c[0]+Date.now().toString(36);form=null;$('fi').close();if(Object.keys(m).length){if(!id)m.criado=agora();m.mudou_no_app=agora();grava(c,n,m);avisa('Guardado')}}
function tira(){const{c,id}=form,{id:_,...o}=acha(c,id);form=null;$('fi').close();grava(c,id,null);avisa('Apagado',()=>grava(c,id,o))}

function pinta(){({agenda,quadro,reunioes,consulta})[aba]();if($('fi').open&&!form)ficha()}
function vai(v){aba=TIT[v]?v:'agenda';for(const k in TIT)$('v-'+k).hidden=k!==aba;for(const b of $('nav').children)b.dataset.v===aba?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');$('tit').textContent=TIT[aba];$('novo').hidden=!/agenda|quadro/.test(aba);estado();$('tela').scrollTop=0;pinta()}
function exemplo(l){ex=l;D=l?exemplos():real;$('exm').hidden=!l;pinta()}
async function copia(b){const s=dadosSemana(),x=(t,l)=>l.length?t+'\n'+l.map(i=>'- '+i).join('\n'):'',t=['Resumo da semana, '+curta(s.a)+' a '+curta(s.b),x('Feito',s.feito.map(t=>t.titulo)),x('Decidido',s.dec),x('Relatórios em andamento',s.ent.map(e=>e.nome+': '+ETA[+e.etapa||0])),x('Esperando',s.trava.map(t=>t.titulo+(t.quem?' ('+t.quem+')':''))),x('Próximos',s.vem.map(t=>curta(t.data)+' '+t.titulo))].filter(Boolean).join('\n\n');try{await navigator.clipboard.writeText(t);b.textContent='Copiado'}catch(e){b.textContent='Não consegui copiar'}setTimeout(()=>b.textContent='Copiar resumo',2000)}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset,T=aberta?.split('/')[1];
 if(d.a)abre(d.a);else if('x'in d)$('fi').close();else if(d.ok){const t=acha('tarefas',d.ok);if(t)muda(d.ok,{status:ativa(t)?'feito':'fazer'})}
 else if(d.v){location.hash=d.v;vai(d.v)}else if(d.q){sub=d.q;quadro()}else if(d.col)$('c-'+d.col).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',inline:'start',block:'nearest'});
 else if(d.d){const x=$('d'+d.d);x?x.scrollIntoView({block:'start'}):avisa('Nada marcado em '+curta(d.d))}
 else if('ex'in d)exemplo(true);else if(d.st)muda(T,{status:d.st});else if('foco'in d)muda(T,{foco:acha('tarefas',T).foco===hojeS()?'':hojeS()});
 else if(d.item)grava('tarefas',T,{itens:acha('tarefas',T).itens.map((x,i)=>i==d.item?{...x,ok:!x.ok}:x),mudou_no_app:agora()});
 else if('edita'in d)edita(...aberta.split('/'));else if(d.tp)edita(d.tp);else if('salva'in d)salvaForm();else if('tira'in d)tira();else if('volta'in d){if(form.id)abre(form.c+'/'+form.id);else $('fi').close()}else if('copia'in d)copia(b)});
$('fi').addEventListener('close',()=>{aberta=null;form=null;$('fic').innerHTML=''});$('fi').addEventListener('click',e=>{if(e.target===$('fi')&&!form)$('fi').close()});
$('avb').onclick=()=>{$('av').hidden=true;const f=desf;desf=null;f?.()};$('sai').onclick=()=>exemplo(false);$('novo').onclick=()=>edita('tarefas');$('busca').oninput=consulta;
addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(new URLSearchParams(h).get('k'))location.reload();else vai(h)});setInterval(()=>{if(!document.hidden&&aba==='agenda'&&!$('fi').open)pinta();estado()},60000);

/* O link de acesso traz o endereço e a chave depois do #. Ficam só neste aparelho e saem da barra. */
{const h=new URLSearchParams(location.hash.slice(1));if(/^https:\/\/script\.google\.com\//.test(h.get('u')||'')&&h.get('k')){guarda('u',h.get('u'));guarda('k',h.get('k'));guarda('rev','');history.replaceState(null,'',location.pathname)}}
{const d=le('dados');fila=le('fila',[]);if(d){for(const c of COL)real[c]=d[c]||[];rev=le('rev','');carga='ok'}if(!le('u',''))carga='link'}
vai(location.hash.slice(1));manda();setInterval(()=>{if(!document.hidden)manda()},20000);addEventListener('online',manda);

/* ---------- trava: quem confere a digital é o Android; o app só recebe "confirmado" ou não ---------- */
const FORA=10*60000,sorte=n=>crypto.getRandomValues(new Uint8Array(n)),b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))),de64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
let presa=true,pedindo=false;const ses=(k,v)=>{try{if(v===undefined)return sessionStorage.getItem('pl_'+k);sessionStorage.setItem('pl_'+k,v)}catch(e){return null}};
/* Diálogo modal: fica acima de tudo, inclusive de um formulário aberto, e trava o que está atrás. */
const cobre=v=>{const t=$('trava');if(v&&!t.open)t.showModal();if(!v&&t.open)t.close()};$('trava').addEventListener('cancel',e=>e.preventDefault());$('trava').addEventListener('close',()=>{if(presa)cobre(true)});
function solta(){presa=false;ses('visto',Date.now());cobre(false);$('tre').textContent=''}
function tela(cria){$('trx').textContent=cria?'Proteja o app com a digital ou o PIN deste aparelho.':'Confirme com a digital ou o PIN.';$('trb').textContent=cria?'Ativar a digital':'Entrar';$('trl').hidden=cria;cobre(true)}
async function pede(){if(pedindo)return;pedindo=true;$('tre').textContent='';const t=le('trava');
 try{if(t){const c=await navigator.credentials.get({publicKey:{challenge:sorte(32),userVerification:'required',timeout:60000,allowCredentials:[{type:'public-key',id:de64(t),transports:['internal']}]}});if(!(new Uint8Array(c.response.authenticatorData)[32]&4))throw 0}
  else{const c=await navigator.credentials.create({publicKey:{challenge:sorte(32),rp:{name:'Planner'},user:{id:sorte(16),name:'Planner',displayName:'Planner'},pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],timeout:60000,authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'discouraged'}}});guarda('trava',b64(c.rawId))}
  solta()}catch(e){$('tre').textContent=t?'Não confirmou. Toque em Entrar para tentar de novo.':'A digital não foi ativada. Tente de novo.'}pedindo=false}
async function tranca(){const t=le('trava'),v=+ses('visto')||0;if(t&&Date.now()-v<FORA){solta();return}presa=true;
 if(t){tela(false);if(!document.hidden)pede();return}
 const tem=window.PublicKeyCredential&&await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().catch(()=>false);tem?tela(true):solta()}
$('trb').onclick=pede;let certeza=false;
$('trl').onclick=()=>{if(!certeza){certeza=true;$('tre').textContent='Isso apaga o acesso só deste aparelho. Os seus dados continuam no Google, e você vai precisar do link de novo.';$('trl').textContent='Apagar o acesso daqui';return}for(const k of Object.keys(localStorage))if(k.startsWith('pl_'))localStorage.removeItem(k);location.reload()};
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(!presa){ses('visto',Date.now());if(le('trava'))cobre(true)}return}
 if(!pedindo&&(presa||le('trava')))presa?(le('trava')&&pede()):tranca();pinta();manda();versao()});
setInterval(()=>{if(!document.hidden&&!presa)ses('visto',Date.now())},30000);tranca();

/* ---------- versão nova entra sozinha ---------- */
const VERSAO=3;
async function versao(){try{const n=+(await(await fetch('versao.txt?t='+Date.now(),{cache:'no-store'})).text());if(n>VERSAO&&+ses('tentou')!==n&&!form&&!$('fi').open){ses('tentou',n);location.reload()}}catch(e){}}
setInterval(versao,5*60000);
if('serviceWorker'in navigator&&location.protocol==='https:'){let v=!!navigator.serviceWorker.controller;navigator.serviceWorker.register('sw.js');navigator.serviceWorker.addEventListener('controllerchange',()=>{if(v&&!form)location.reload();v=true})}
}
