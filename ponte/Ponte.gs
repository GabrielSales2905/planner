/**
 * textos são as transcrições das reuniões, em partes, porque uma célula tem limite de tamanho.
 * Planner: guarda tarefas, reuniões, relatórios, dicionário e memorial na planilha em que este script mora
 * e leva as datas para uma agenda própria, "Planner", no Google Agenda. Pede ao Google só o mínimo:
 * esta planilha e as agendas criadas por este script. Não enxerga as outras agendas nem o resto do Drive.
 * Aqui fica só o resumo SHA-256 das duas chaves (app e Claude); as chaves mesmo nunca passam por este arquivo.
 */
var COL = ['tarefas', 'reunioes', 'entregas', 'dicionario', 'memorial', 'textos'];
var CHAVES = ['RESUMO_APP', 'RESUMO_CLAUDE'];
var NOME = 'Planner', FUSO = 'America/Sao_Paulo';
function props_() { return PropertiesService.getScriptProperties(); }
function resumo_(k) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, k).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
function saida_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function doGet() { return saida_({ ok: true, ponte: NOME }); }

function doPost(e) {
  try {
    var p = JSON.parse(e.postData.contents), k = p.chave;
    if (typeof k !== 'string' || k.length < 32 || CHAVES.indexOf(resumo_(k)) < 0) return saida_({ ok: false, erro: 'sem_acesso' });
    if (p.acao === 'sincroniza') return saida_(sincroniza_(p.ops || [], String(p.rev || '')));
    if (p.acao === 'diario') return saida_(diario());
    return saida_({ ok: false, erro: 'acao_invalida' });
  } catch (err) { return saida_({ ok: false, erro: String(err) }); }
}

/** Rodar uma vez no editor: arruma a planilha, cria a agenda e o horário de todo dia. Pode repetir sem medo. */
function preparar() {
  aba_(); agenda_();
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'diario') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('diario').timeBased().everyDays(1).atHour(6).create();
  return diario();
}

function aba_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), s = ss.getSheetByName('dados');
  if (!s) { s = ss.insertSheet('dados'); s.getRange('A:D').setNumberFormat('@'); s.appendRow(['colecao', 'id', 'atualizado', 'dados']); s.setFrozenRows(1); }
  return s;
}
function linhas_(s) {
  var n = s.getLastRow(); if (n < 2) return [];
  return s.getRange(2, 1, n - 1, 4).getValues().map(function (v, i) { return { n: i + 2, c: String(v[0]), id: String(v[1]), d: v[0] ? JSON.parse(v[3]) : null }; }).filter(function (x) { return x.c; });
}

function sincroniza_(ops, rev) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var atual = props_().getProperty('REV') || '0', aviso = '';
    if (ops.length) {
      var s = aba_(), ls = linhas_(s), por = {}, tocou = {}, sai = [];
      ls.forEach(function (l) { por[l.c + '/' + l.id] = l; });
      ops.slice(0, 500).forEach(function (o) {
        if (COL.indexOf(o.c) < 0 || !/^[\w-]{1,60}$/.test(o.id)) return;
        var k = o.c + '/' + o.id, l = por[k];
        if (!o.m) { if (l) { l.fora = true; tocou[k] = l; } return; }
        if (!l || l.fora) l = por[k] = { n: l ? l.n : 0, c: o.c, id: o.id, d: l && l.d.agenda ? { agenda: l.d.agenda } : {} };
        Object.keys(o.m).forEach(function (f) { if (f !== 'id' && f !== 'agenda') l.d[f] = o.m[f]; }); tocou[k] = l;
      });
      Object.keys(tocou).forEach(function (k) {
        var l = tocou[k];
        try { marca_(l.c, l.d, l.fora); } catch (err) { aviso = 'agenda: ' + err; }
        if (l.fora) { if (l.n) sai.push(l.n); return; }
        var v = [l.c, l.id, new Date().toISOString(), JSON.stringify(l.d)];
        if (v[3].length > 45000) throw new Error('item grande demais');
        if (l.n) s.getRange(l.n, 1, 1, 4).setValues([v]); else { s.appendRow(v); l.n = s.getLastRow(); }
      });
      sai.sort(function (a, b) { return b - a; }).forEach(function (n) { s.deleteRow(n); });
      atual = String(Date.now()); props_().setProperty('REV', atual);
    }
    var r = { ok: true, rev: atual }; if (aviso) r.aviso = aviso;
    if (atual !== rev) { r.dados = {}; COL.forEach(function (c) { r.dados[c] = []; }); linhas_(aba_()).forEach(function (l) { if (r.dados[l.c]) { l.d.id = l.id; r.dados[l.c].push(l.d); } }); }
    return r;
  } finally { lock.releaseLock(); }
}

// ---------- agenda (serviço avançado Calendar v3) ----------
function agenda_() {
  var id = props_().getProperty('AGENDA'); if (id) return id;
  id = Calendar.Calendars.insert({ summary: NOME, timeZone: FUSO, description: 'Tarefas e reuniões do app Planner.' }).id;
  props_().setProperty('AGENDA', id); return id;
}
function some_(id) { try { Calendar.Events.remove(agenda_(), id); } catch (e) { if (!/not ?found|deleted|404|410/i.test(String(e))) throw e; } }
function maisUm_(data) { var d = data.split('-').map(Number), x = new Date(Date.UTC(d[0], d[1] - 1, d[2] + 1)); return x.toISOString().slice(0, 10); }
function somaMin_(hora, m) { var h = hora.split(':').map(Number), t = Math.min(h[0] * 60 + h[1] + m, 1439); return ('0' + Math.floor(t / 60)).slice(-2) + ':' + ('0' + t % 60).slice(-2); }
function evento_(t, data, hora, fim, desc, local, avisos) {
  var e = { summary: t, description: desc || '', location: local || '', reminders: { useDefault: false, overrides: avisos.map(function (m) { return { method: 'popup', minutes: m }; }) } };
  if (hora) { e.start = { dateTime: data + 'T' + hora + ':00', timeZone: FUSO }; e.end = { dateTime: data + 'T' + fim + ':00', timeZone: FUSO }; }
  else { e.start = { date: data }; e.end = { date: maisUm_(data) }; }
  return e;
}
/** Cria, muda ou tira o evento de uma tarefa ou reunião. O número do evento fica no próprio item. */
function marca_(c, d, fora) {
  if (c !== 'tarefas' && c !== 'reunioes') return;
  var vale = !fora && /^\d{4}-\d\d-\d\d$/.test(d.data || '') && d.status !== 'feito';
  if (!vale) { if (d.agenda) some_(d.agenda); delete d.agenda; return; }
  var reu = c === 'reunioes', hora = /^\d\d:\d\d$/.test(d.hora || '') ? d.hora : '', fim = '';
  if (hora) { fim = reu && /^\d\d:\d\d$/.test(d.fim || '') && d.fim > hora ? d.fim : somaMin_(hora, Number(d.duracao) || (reu ? 60 : 30)); }
  var desc = [d.detalhe, d.com && 'Com: ' + d.com, d.quem && 'Quem: ' + d.quem, d.pauta && d.pauta.length && 'Pauta:\n- ' + d.pauta.join('\n- ')].filter(Boolean).join('\n\n');
  var e = evento_(String(d.titulo || 'Sem título'), d.data, hora, fim, desc, d.local, hora ? [5] : []);
  if (d.agenda) { try { Calendar.Events.update(e, agenda_(), d.agenda); return; } catch (err) { if (!/not ?found|deleted|404|410/i.test(String(err))) throw err; } }
  d.agenda = Calendar.Events.insert(e, agenda_()).id;
}
/** Todo dia às 6h: um evento às 8h com o que vence hoje e o que atrasou, para tocar um alerta só. */
function diario() {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var h = Utilities.formatDate(new Date(), FUSO, 'yyyy-MM-dd'), ls = linhas_(aba_()), velho = props_().getProperty('RESUMO');
    var t = ls.filter(function (l) { return l.c === 'tarefas' && l.d.status !== 'feito' && l.d.data; }), hoje = t.filter(function (l) { return l.d.data === h; }), atr = t.filter(function (l) { return l.d.data < h; }), reu = ls.filter(function (l) { return l.c === 'reunioes' && l.d.data === h; });
    if (velho && velho.split('|')[0] === h) some_(velho.split('|')[1]);
    props_().setProperty('RESUMO', '');
    if (!hoje.length && !atr.length && !reu.length) return { ok: true, resumo: false };
    var n = function (q, um, mais) { return q ? q + ' ' + (q === 1 ? um : mais) : ''; }, nomes = function (tit, l) { return l.length ? tit + '\n' + l.map(function (x) { return '- ' + (x.d.hora ? x.d.hora + ' ' : '') + x.d.titulo; }).join('\n') : ''; };
    var e = evento_('Seu dia: ' + [n(reu.length, 'compromisso', 'compromissos'), n(hoje.length, 'tarefa', 'tarefas'), n(atr.length, 'atrasada', 'atrasadas')].filter(String).join(', '), h, '08:00', '08:15', [nomes('Compromissos', reu), nomes('Para hoje', hoje), nomes('Atrasadas', atr)].filter(String).join('\n\n'), '', [5]);
    props_().setProperty('RESUMO', h + '|' + Calendar.Events.insert(e, agenda_()).id);
    return { ok: true, resumo: true };
  } finally { lock.releaseLock(); }
}
