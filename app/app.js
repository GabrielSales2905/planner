{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const ST=[['fazer','A fazer','var(--ink)'],['fazendo','Fazendo','var(--blue)'],['esperando','Esperando','var(--amber)'],['feito','Feito','var(--green)']],SN=Object.fromEntries(ST.map(s=>[s[0],s[1]]));
const TIT={linha:'Agenda',quadro:'Quadro',reunioes:'Reuniões',consulta:'Consulta'},COL=['tarefas','reunioes','dicionario','memorial','notas'];
const p2=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()),dia=(n,b=new Date())=>new Date(b.getFullYear(),b.getMonth(),b.getDate()+n),deIso=s=>{const[a,m,d]=String(s).split('-').map(Number);return new Date(a,m-1,d)};
const SEM=['domingo','segunda','terça','quarta','quinta','sexta','sábado'],curta=s=>{const d=deIso(s);return isNaN(d)?'':p2(d.getDate())+'/'+p2(d.getMonth()+1)};
const nome=s=>{const h=iso(new Date());return s===h?'Hoje':s===iso(dia(1))?'Amanhã':s===iso(dia(-1))?'Ontem':(x=>x[0].toUpperCase()+x.slice(1))(SEM[deIso(s).getDay()])};
const real=Object.fromEntries(COL.map(c=>[c,[]]));let D=real,carga='espera',form=null,fila=[],rev='',indo=false,rede='',aba='linha',aberta=null,ex=false,desf=null,tav=0;
const CK='<i><svg viewBox="0 0 14 14" fill="none" stroke="var(--bg)" stroke-width="3" aria-hidden="true"><path d="M2 7.5 5.5 11 12 3.5"/></svg></i>';

function exemplos(){const d=n=>iso(dia(n));return{
 tarefas:[{id:'a',titulo:'Mandar a lista de relatórios para a Ana',status:'fazer',data:d(-1),reuniao:'r0',detalhe:'Só os que a equipe abre toda semana.'},{id:'b',titulo:'Conferir o total de vendas com o sistema',status:'fazendo',data:d(0),detalhe:'O painel mostra menos que o relatório. Ver se é filtro de filial.',itens:[{t:'Baixar o relatório do sistema',ok:true},{t:'Comparar por filial',ok:false}]},{id:'c',titulo:'Acesso à base de estoque',status:'esperando',quem:'TI',data:d(2)},{id:'d',titulo:'Primeira versão do indicador de ruptura',status:'fazer',data:d(5),reuniao:'r1'},{id:'e',titulo:'Mapear quem é dono de cada planilha',status:'fazer'},{id:'f',titulo:'Pedir acesso ao Power BI',status:'feito',data:d(-2),feito_em:d(-2)}],
 reunioes:[{id:'r1',titulo:'Alinhamento de indicadores',data:d(0),hora:'14:00',fim:'15:00',com:'Gestora e comercial',pauta:['O que entra em ruptura','Prazo da primeira versão']},{id:'r0',titulo:'Conhecendo a área',data:d(-3),hora:'10:00',com:'Ana',resumo:'A equipe usa três relatórios e refaz as contas à mão.',decidido:['Começar pelo relatório de vendas'],pontos:['O fechamento sai no quinto dia útil'],confirmar:['Se a filial nova já entra no total']}],
 dicionario:[{id:'x',termo:'Ruptura',tipo:'Termo',significado:'Produto que deveria estar disponível e está sem estoque.',fonte:'Base de estoque',quem:'Ana'},{id:'y',termo:'SKU',tipo:'Sigla',significado:'Código que identifica cada produto.'}],
 memorial:[{id:'z',nome:'Taxa de ruptura',para:'Reunião mensal do comercial',fonte:'Base de estoque, posição do fim do dia',formula:'produtos sem estoque ÷ produtos ativos',entra:'Só produtos ativos. Lançamentos ficam de fora.',conferir:'O número de produtos ativos bate com o cadastro.',mudancas:[{data:d(-1),texto:'Passou a tirar os lançamentos.'}]}],notas:[]}}

const acha=(c,i)=>D[c].find(x=>x.id===i);
function avisa(t,f){clearTimeout(tav);desf=f||null;$('avt').textContent=t;$('avb').hidden=!f;$('av').hidden=false;tav=setTimeout(()=>$('av').hidden=true,6000)}
async function grava(c,id,m,apaga){
 if(ex){const l=D[c],k=l.findIndex(x=>x.id===id);if(apaga)l.splice(k,1);else if(k<0)l.push({id,...m});else l[k]={...l[k],...m};pinta();return true}
 aplica({c,id,m:apaga?null:m});fila.push({c,id,m:apaga?null:m});salva();pinta();manda();return true}
async function muda(id,m){const a=acha('tarefas',id);if(!a)return;if('status'in m)m.feito_em=m.status==='feito'?iso(new Date()):'';const v={};for(const k in m)v[k]=a[k]??'';
 if(await grava('tarefas',id,{...m,mudou_no_app:new Date().toISOString()}))avisa('status'in m?'Agora em: '+SN[m.status]:'Data mudada',()=>grava('tarefas',id,{...v,mudou_no_app:new Date().toISOString()}))}

const resto=t=>[t.quem&&(t.status==='esperando'?'Esperando '+t.quem:t.quem),t.itens?.length&&t.itens.filter(i=>i.ok).length+' de '+t.itens.length+' itens'].filter(Boolean).map(esc).join(', ');
function linhaT(t){return `<div class="it ${t.status==='feito'?'fe':''}"><button class="t" data-a="tarefas/${esc(t.id)}"><b>${t.hora?esc(t.hora)+' ':''}${esc(t.titulo)}</b><span class="m">${[t.status==='esperando'&&t.quem?'':SN[t.status]||'A fazer',resto(t)].filter(Boolean).join(', ')}</span></button><button class="ok" data-ok="${esc(t.id)}" aria-label="${t.status==='feito'?'Reabrir':'Marcar como feito'}">${CK}</button></div>`}
const linhaR=r=>`<div class="it r"><button class="t" data-a="reunioes/${esc(r.id)}"><b>${r.hora?esc(r.hora)+' ':''}${esc(r.titulo)}</b><span class="m">Reunião${r.com?' com '+esc(r.com):''}</span></button></div>`;
const vazio=(t,x)=>`<div class="va"><h2>${t}</h2><p>${x}</p>${ex?'':'<button class="bt" data-ex>Ver com exemplos</button>'}</div>`;
const espera=()=>carga==='ok'||ex?'':carga==='link'?vazio('Falta conectar','Abra uma vez pelo link de acesso que o Claude te passou. Depois é só usar o ícone.'):`<div class="va"><p>${carga==='erro'?'Não consegui falar com o seu Google. Confira a internet, eu tento de novo sozinho.':'Abrindo os seus dados'}</p></div>`;

function semana(){const el=$('sem'),W=el.clientWidth||360,x0=44,p=(W-x0-26)/6,y=26,h=iso(new Date());let s=`<svg aria-hidden="true"><path d="M28 92V${y+16}L44 ${y}H${W}" fill="none" stroke="var(--ink)" stroke-width="8" stroke-linejoin="round"/>`,b='';
 for(let i=0;i<7;i++){const d=dia(i),k=iso(d),x=x0+10+i*(p-1.6),n=D.tarefas.filter(t=>t.data===k&&t.status!=='feito').length+D.reunioes.filter(r=>r.data===k).length;
  s+=`<circle cx="${x}" cy="${y}" r="${n?13:7}" fill="${n?(k===h?'var(--red)':'var(--ink)'):'var(--bg)'}" stroke="${n?'var(--bg)':'var(--ink)'}" stroke-width="3"/>`+(n?`<text x="${x}" y="${y+5}" text-anchor="middle" font-size="14" font-weight="800" fill="var(--bg)">${n}</text>`:'');
  b+=`<button style="left:${x}px" class="${k===h?'h':''}" data-d="${k}" aria-label="${SEM[d.getDay()]}, dia ${d.getDate()}: ${n} ${n===1?'item':'itens'}"><b>${d.getDate()}</b>${SEM[d.getDay()].slice(0,3)}</button>`}
 el.innerHTML=s+'</svg>'+b}

function linha(){semana();const h=iso(new Date()),g={},poe=(k,o)=>(g[k]??=[]).push(o);
 for(const t of D.tarefas){if(t.status==='feito'){if(t.feito_em===h)poe(h,[t.hora||'99',linhaT(t)]);continue}poe(!t.data?'z':t.data<h?'0':t.data,[(t.data<h?t.data:'')+(t.hora||'98'),linhaT(t)])}
 for(const r of D.reunioes)if(r.data>=h)poe(r.data,[r.hora||'00',linhaR(r)]);
 const n=D.notas.filter(x=>x.estado!=='organizada').length,ks=Object.keys(g).sort();
 let o=n?`<div class="dia" style="--c:var(--amber)"><h2>Para organizar</h2><div class="it"><button class="t" data-notas><b>${n} ${n===1?'anotação':'anotações'}</b><span class="m">Fale para o Claude: organiza minhas anotações</span></button></div></div>`:'';
 if(!ks.includes(h)&&ks.length){ks.push(h);ks.sort();g[h]=[]}
 for(const k of ks){const c=k==='0'?'var(--red)':k===h?'var(--blue)':k==='z'?'var(--mut)':'var(--ink)';o+=`<div class="dia" id="d${k}" style="--c:${c}"><h2>${k==='0'?'Atrasado':k==='z'?'Sem data':nome(k)}${k.length>1?`<span>${curta(k)}</span>`:''}</h2>${g[k].sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0).map(x=>x[1]).join('')||'<p class="m">Nada marcado</p>'}</div>`}
 $('dias').innerHTML=espera()||o||vazio('Nenhuma tarefa ainda','Conte para o Claude o que você tem para fazer e as reuniões marcadas. Ele organiza aqui por data.')}

function quadro(){const w=espera();$('fil').innerHTML=w?'':ST.map(([k,n,c])=>`<button data-col="${k}" style="--c:${c}"><b>${D.tarefas.filter(t=>(t.status||'fazer')===k).length}</b>${n}</button>`).join('');
 const x=$('cols').scrollLeft;$('cols').innerHTML=w||ST.map(([k,n,c])=>{const l=D.tarefas.filter(t=>(t.status||'fazer')===k).sort((a,b)=>k==='feito'?((b.feito_em||'')<(a.feito_em||'')?-1:1):((a.data||'z')<(b.data||'z')?-1:1)),h=iso(new Date());
  return `<div id="c-${k}" style="--c:${c}"><h2>${n}</h2>${l.slice(0,60).map(t=>`<button class="ca" data-a="tarefas/${esc(t.id)}"><b>${esc(t.titulo)}</b><span class="m">${[t.data&&(k!=='feito'&&t.data<h?`<span class="al">Venceu ${curta(t.data)}</span>`:nome(t.data)+' '+curta(t.data)),resto(t)].filter(Boolean).join(', ')}</span></button>`).join('')||'<p class="m" style="margin-top:8px">Vazia</p>'}</div>`}).join('');$('cols').scrollLeft=x}

function reunioes(){const h=iso(new Date()),l=[...D.reunioes].sort((a,b)=>(a.data+(a.hora||''))<(b.data+(b.hora||''))?-1:1),f=(t,x)=>x.length?`<h3>${t}</h3>`+x.map(r=>`<button class="li" data-a="reunioes/${esc(r.id)}"><b>${esc(r.titulo)}</b><br><span class="m">${nome(r.data)} ${curta(r.data)}${r.hora?', '+esc(r.hora):''}${r.com?', com '+esc(r.com):''}</span></button>`).join(''):'';
 $('reus').innerHTML=espera()||f('Próximas',l.filter(r=>r.data>=h))+f('Já aconteceram',l.filter(r=>r.data<h).reverse())||vazio('Nenhuma reunião ainda','Durante a reunião, use Anotar. Depois o Claude monta a ata: o que foi decidido, as tarefas e o que falta confirmar.')}

const sem=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function consulta(){const q=sem($('busca').value).trim().split(/\s+/).filter(Boolean),tem=o=>{const s=sem(JSON.stringify(Object.values(o)));return q.every(p=>s.includes(p))};
 const b=(c,t,n,x)=>{const l=D[c].filter(tem).sort((a,b)=>sem(n(a))<sem(n(b))?-1:1);return l.length?`<h3>${t}</h3>`+l.slice(0,80).map(o=>`<button class="li" data-a="${c}/${esc(o.id)}"><b>${esc(n(o))}</b><br><span class="m">${esc(x(o))}</span></button>`).join(''):''};
 let o=b('dicionario','Dicionário',x=>x.termo,x=>x.significado)+b('memorial','Memorial de cálculo',x=>x.nome,x=>x.formula);
 if(q.length)o+=b('tarefas','Tarefas',x=>x.titulo,x=>SN[x.status]+(x.data?', '+curta(x.data):''))+b('reunioes','Reuniões',x=>x.titulo,x=>curta(x.data));
 $('res').innerHTML=espera()||o||(q.length?'<div class="va"><p>Nada encontrado com essas palavras.</p></div>':vazio('Dicionário e memorial vazios','Quando aprender uma sigla ou fechar uma conta, conte para o Claude. Fica aqui para consultar na hora.'))}

const bl=(t,v)=>v&&v.length?`<h3>${t}</h3>`+(Array.isArray(v)?`<ul>${v.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:`<p class="tx">${esc(v)}</p>`):'',fecha=c=>`<div class="ln">${TIPOS[c]?'<button class="bt" data-edita>Editar</button>':''}<button class="bt f" data-x>Fechar</button></div>`;
function ficha(){if(!aberta||form)return;const[c,id]=aberta.split('/'),o=c==='lista'?{}:acha(c,id);if(!o){$('fi').close();return}let s='';
 if(c==='tarefas'){const r=o.reuniao&&acha('reunioes',o.reuniao);s=`<h2>${esc(o.titulo)}</h2><p class="m">${resto(o)}</p>${bl('Detalhes',o.detalhe)}${o.itens?.length?`<h3>Itens</h3>`+o.itens.map((i,k)=>`<div class="it ${i.ok?'fe':''}" style="--c:transparent"><span class="t"><b>${esc(i.t)}</b></span><button class="ok" data-item="${k}" aria-label="Marcar item">${CK}</button></div>`).join(''):''}${r?`<h3>Veio da reunião</h3><button class="li" data-a="reunioes/${esc(r.id)}"><b>${esc(r.titulo)}</b></button>`:''}
  <div class="g2"><div><label for="fst">Situação</label><select id="fst">${ST.map(x=>`<option value="${x[0]}" ${x[0]===(o.status||'fazer')?'selected':''}>${x[1]}</option>`).join('')}</select></div><div><label for="fdt">Data</label><input id="fdt" type="date" value="${esc(o.data)}"></div></div>`}
 else if(c==='reunioes'){const t=D.tarefas.filter(x=>x.reuniao===id);s=`<h2>${esc(o.titulo)}</h2><p class="m">${nome(o.data)} ${curta(o.data)}${o.hora?', '+esc(o.hora)+(o.fim?' às '+esc(o.fim):''):''}${o.com?', com '+esc(o.com):''}${o.local?', '+esc(o.local):''}</p>${bl('Em uma frase',o.resumo)}${bl('Pauta',o.pauta)}${bl('Decidido',o.decidido)}${t.length?'<h3>Tarefas</h3>'+t.map(linhaT).join(''):''}${bl('Pontos e observações',o.pontos)}${bl('A confirmar',o.confirmar)}<div class="ln"><button class="bt" data-nr="${esc(o.titulo)}">Anotar nesta reunião</button></div>`}
 else if(c==='dicionario')s=`<h2>${esc(o.termo)}</h2><p class="m">${esc(o.tipo)}</p>${bl('O que é',o.significado)}${bl('De onde vem',o.fonte)}${bl('Quem explicou',o.quem)}`;
 else if(c==='memorial')s=`<h2>${esc(o.nome)}</h2>${bl('Fórmula',o.formula)}${bl('Para que serve',o.para)}${bl('Fonte',o.fonte)}${bl('Entra e não entra',o.entra)}${bl('Como conferir',o.conferir)}${bl('Mudanças',(o.mudancas||[]).map(m=>curta(m.data)+': '+m.texto))}`;
 else s='<h2>Para organizar</h2>'+(D.notas.filter(x=>x.estado!=='organizada').map(n=>`<h3>${esc(n.assunto||'Sem assunto')}</h3><p class="tx">${esc(n.texto)}</p><button class="bt" style="margin-top:8px" data-apaga="${esc(n.id)}">Apagar</button>`).join('')||'<p class="m">Tudo organizado.</p>');
 $('fic').innerHTML=s+fecha(c)}
const TIPOS={tarefas:'Tarefa',reunioes:'Reunião',dicionario:'Termo do dicionário',memorial:'Cálculo'};
const CAMPOS={tarefas:[['titulo','O que fazer'],['detalhe','Detalhes','area'],['itens','Itens, um por linha','itens'],['data','Data','date'],['hora','Hora','time'],['status','Situação','st'],['quem','Com quem, ou esperando quem']],
 reunioes:[['titulo','Assunto'],['data','Data','date'],['hora','Começa','time'],['fim','Termina','time'],['com','Com quem'],['local','Lugar ou link'],['pauta','Pauta, um por linha','lista'],['resumo','Em uma frase'],['decidido','Decidido, um por linha','lista'],['pontos','Pontos e observações, um por linha','lista'],['confirmar','A confirmar, um por linha','lista']],
 dicionario:[['termo','Termo ou sigla'],['tipo','Tipo: termo, sigla, sistema, relatório, pessoa'],['significado','O que é','area'],['fonte','De onde vem'],['quem','Quem explicou']],
 memorial:[['nome','Indicador'],['formula','Fórmula','area'],['para','Para que serve e quem pediu'],['fonte','Fonte','area'],['entra','Entra e não entra','area'],['conferir','Como conferir','area']]};
function edita(c,id,base){form={c,id};const o=id?acha(c,id):base||{},cp=([k,n,t])=>{const v=o[k],i=`id="e-${k}"`;return `<div class="${/date|time|st/.test(t)?'':'g'}"><label for="e-${k}">${n}</label>`+(t==='st'?`<select ${i}>${ST.map(x=>`<option value="${x[0]}" ${x[0]===(v||'fazer')?'selected':''}>${x[1]}</option>`).join('')}</select>`:/area|lista|itens/.test(t)?`<textarea ${i} rows="3">${esc(t==='area'?v:(v||[]).map(x=>x.t??x).join('\n'))}</textarea>`:`<input ${i} type="${t||'text'}" value="${esc(v)}" autocomplete="off">`)+'</div>'};
 $('fic').innerHTML=(id?`<h2>Editar</h2>`:`<h2>Novo</h2><label for="etp">O que é</label><select id="etp">${Object.entries(TIPOS).map(([k,n])=>`<option value="${k}" ${k===c?'selected':''}>${n}</option>`).join('')}</select>`)+`<div class="g2 fo">${CAMPOS[c].map(cp).join('')}</div><p class="al" id="eer" role="alert"></p><div class="ln">${id?'<button class="bt" data-tira>Apagar</button>':''}<button class="bt" data-volta>Cancelar</button><button class="bt f" data-salva>Guardar</button></div>`;
 if(!$('fi').open)$('fi').showModal();$('fi').scrollTop=0}
async function salvaForm(){const{c,id}=form,o=id?acha(c,id):{},m={},li=v=>v.split('\n').map(x=>x.trim()).filter(Boolean);
 for(const[k,,t]of CAMPOS[c]){const v=$('e-'+k).value.trim(),n=t==='lista'?li(v):t==='itens'?li(v).map(x=>({t:x,ok:!!(o.itens||[]).find(i=>i.t===x)?.ok})):v;if(JSON.stringify(n)!==JSON.stringify(o[k]??(Array.isArray(n)?[]:'')))m[k]=n}
 const p=CAMPOS[c][0];if(!$('e-'+p[0]).value.trim()){$('eer').textContent='Falta preencher: '+p[1];$('e-'+p[0]).focus();return}if(c==='reunioes'&&!$('e-data').value){$('eer').textContent='Falta a data da reunião';$('e-data').focus();return}
 if(c==='tarefas'&&'status'in m)m.feito_em=m.status==='feito'?iso(new Date()):'';if(c==='tarefas'&&!id&&!m.status)m.status='fazer';
 if(c==='memorial'&&id&&'formula'in m&&o.formula)m.mudancas=[...(o.mudancas||[]),{data:iso(new Date()),texto:'Fórmula mudou. Antes: '+o.formula}];
 const novo=id||c[0]+Date.now().toString(36);form=null;if(Object.keys(m).length){if(!id)m.criado=new Date().toISOString();m.mudou_no_app=new Date().toISOString();await grava(c,novo,m);avisa('Guardado')}abre(c+'/'+novo)}
async function tira(){const{c,id}=form,{id:_,...o}=acha(c,id);form=null;$('fi').close();await grava(c,id,0,true);avisa('Apagado',()=>grava(c,id,o))}
function abre(a){form=null;aberta=a;ficha();if(aberta&&!$('fi').open)$('fi').showModal();$('fi').scrollTop=0}
function pinta(){({linha,quadro,reunioes,consulta})[aba]();if($('fi').open&&!form&&!/^(SELECT|INPUT)$/.test(document.activeElement?.tagName))ficha()}
function vai(v){aba=TIT[v]?v:'linha';for(const k in TIT)$('v-'+k).hidden=k!==aba;for(const b of $('nav').children)b.dataset.v===aba?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');$('tit').textContent=TIT[aba];estado();$('tela').scrollTop=0;pinta()}
function exemplo(l){ex=l;D=l?exemplos():real;$('exm').hidden=!l;pinta()}
const rasc=()=>guarda('rascunho',[$('ass').value,$('txt').value]);
function anota(a){if(a&&!$('txt').value)$('ass').value=a;if($('fi').open)$('fi').close();$('no').showModal();$('txt').focus()}

document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.a)abre(d.a);else if('x'in d)$('fi').close();else if('edita'in d){const[c,i]=aberta.split('/');edita(c,i)}else if('salva'in d)salvaForm();else if('tira'in d)tira();else if('volta'in d){if(form.id)abre(form.c+'/'+form.id);else $('fi').close()}else if(d.ok){const t=acha('tarefas',d.ok);if(t)muda(d.ok,{status:t.status==='feito'?'fazer':'feito'})}
 else if(d.v){location.hash=d.v;vai(d.v)}else if(d.col)$('c-'+d.col).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',inline:'start',block:'nearest'});
 else if(d.d){const x=$('d'+d.d);x?x.scrollIntoView({block:'start'}):avisa('Nada marcado em '+curta(d.d))}
 else if('ex'in d)exemplo(true);else if('notas'in d)abre('lista/notas');else if('nr'in d)anota(d.nr);
 else if(d.item){const id=aberta.split('/')[1],t=acha('tarefas',id),it=t.itens.map((x,i)=>i==d.item?{...x,ok:!x.ok}:x);await grava('tarefas',id,{itens:it,mudou_no_app:new Date().toISOString()})}
 else if(d.apaga){const{id,...n}=acha('notas',d.apaga);if(await grava('notas',id,0,true))avisa('Anotação apagada',()=>grava('notas',id,n))}});
$('fic').addEventListener('change',e=>{if(e.target.id==='etp'){edita(e.target.value);return}const id=aberta?.split('/')[1];if(e.target.id==='fst'){e.target.blur();muda(id,{status:e.target.value})}});
$('fic').addEventListener('focusout',e=>{if(e.target.id==='fdt'&&aberta){const id=aberta.split('/')[1],t=acha('tarefas',id);if(t&&(t.data||'')!==e.target.value)muda(id,{data:e.target.value})}});
$('fi').addEventListener('close',()=>{aberta=null;form=null;$('fic').innerHTML=''});
for(const i of['fi','no'])$(i).addEventListener('click',e=>{if(e.target===$(i)&&!form)$(i).close()});
$('avb').onclick=()=>{$('av').hidden=true;const f=desf;desf=null;f?.()};$('sai').onclick=()=>exemplo(false);$('anota').onclick=()=>anota();$('novo').onclick=()=>edita({reunioes:'reunioes',consulta:'dicionario'}[aba]||'tarefas');$('nfe').onclick=()=>$('no').close();
$('busca').oninput=consulta;$('ass').oninput=$('txt').oninput=rasc;
$('ncp').onclick=async()=>{try{await navigator.clipboard.writeText([$('ass').value,$('txt').value].filter(Boolean).join('\n'));$('ncp').textContent='Copiado'}catch(e){$('txt').select();$('ncp').textContent='Selecionado'}setTimeout(()=>$('ncp').textContent='Copiar',2000)};
$('ngu').onclick=async()=>{const x=$('txt').value.trim();if(!x){$('txt').focus();return}$('ngu').disabled=true;const a=new Date();const ok=await grava('notas','n'+a.getTime().toString(36),{texto:x,assunto:$('ass').value.trim(),criado:a.toISOString(),estado:'nova'});$('ngu').disabled=false;if(ok){$('txt').value=$('ass').value='';rasc();$('no').close();avisa('Anotação guardada')}else{$('ngu').textContent='Tentar de novo';setTimeout(()=>$('ngu').textContent='Guardar',4000)}};
addEventListener('hashchange',()=>vai(location.hash.slice(1)));let lar=innerWidth;addEventListener('resize',()=>{if(innerWidth!==lar){lar=innerWidth;if(aba==='linha')semana()}});
let hoje=iso(new Date());setInterval(()=>{const h=iso(new Date());if(h!==hoje){hoje=h;vai(aba)}},60000);

const guarda=(k,v)=>{try{localStorage.setItem('pl_'+k,JSON.stringify(v))}catch(e){}},le=(k,p)=>{try{return JSON.parse(localStorage.getItem('pl_'+k))??p}catch(e){return p}};
const salva=()=>{guarda('dados',real);guarda('fila',fila)};
function aplica({c,id,m}){const l=real[c];if(!l)return;const k=l.findIndex(x=>x.id===id);if(!m){if(k>=0)l.splice(k,1)}else if(k<0)l.push({...m,id});else l[k]={...l[k],...m}}
const URLP=()=>le('u',''),CH=()=>le('k','');
async function chama(o){const c=new AbortController(),t=setTimeout(()=>c.abort(),30000);try{const r=await fetch(URLP(),{method:'POST',body:JSON.stringify({...o,chave:CH()}),signal:c.signal});return await r.json()}finally{clearTimeout(t)}}
/* Manda o que mudou aqui e traz o que mudou lá. Sem internet, fica na fila e vai depois. */
async function manda(){if(indo||!URLP())return;indo=true;const n=fila.length;
 try{const r=await chama({acao:'sincroniza',ops:fila.slice(0,n),rev});
  if(!r.ok){rede=r.erro==='sem_acesso'?'O acesso deste aparelho não vale mais. Peça um link novo.':'O Google respondeu com erro. Tento de novo sozinho.';if(carga!=='ok')carga='erro'}
  else{fila.splice(0,n);rede='';if(r.dados){for(const c of COL)real[c]=r.dados[c]||[];fila.forEach(aplica)}rev=r.rev;guarda('rev',rev);carga='ok';salva();pinta()}}
 catch(e){rede='Sem conexão';if(carga!=='ok')carga='erro'}
 indo=false;estado();if(!rede&&fila.length)manda()}
function estado(){const a=new Date(),d=SEM[a.getDay()]+', '+a.getDate()+' de '+a.toLocaleDateString('pt-BR',{month:'long'});$('sub').textContent=rede?rede+(fila.length?`. ${fila.length} ${fila.length===1?'mudança guardada':'mudanças guardadas'} aqui`:''):d}
function liga(){const d=le('dados');fila=le('fila',[]);if(d){for(const c of COL)real[c]=d[c]||[];rev=le('rev','');carga='ok'}if(!URLP())carga=d?'ok':'link';pinta();manda();setInterval(()=>{if(!document.hidden)manda()},20000);addEventListener('online',manda);document.addEventListener('visibilitychange',()=>{if(!document.hidden)manda()})
 if('serviceWorker'in navigator&&location.protocol==='https:'){let v=!!navigator.serviceWorker.controller;navigator.serviceWorker.register('sw.js');navigator.serviceWorker.addEventListener('controllerchange',()=>{if(v&&!$('no').open&&!form)location.reload();v=true})}}
/* O link de acesso traz o endereço e a chave depois do #. Ficam só neste aparelho e saem da barra. */
{const h=new URLSearchParams(location.hash.slice(1));if(/^https:\/\/script\.google\.com\//.test(h.get('u')||'')&&h.get('k')){guarda('u',h.get('u'));guarda('k',h.get('k'));guarda('rev','');history.replaceState(null,'',location.pathname)}}
{const r=le('rascunho',[]);$('ass').value=r[0]||'';$('txt').value=r[1]||''}
vai(location.hash.slice(1));liga();
}

