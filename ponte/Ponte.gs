/**
 * Planner: guarda as tarefas, reuniões, dicionário, memorial e anotações numa planilha do Drive do Gabriel
 * e leva as datas para uma agenda própria chamada "Planner" no Google Agenda dele. Não mexe em nenhuma outra agenda.
 * As chaves ficam nas Propriedades do script, nunca no código público.
 */
var COL = ['tarefas', 'reunioes', 'dicionario', 'memorial', 'notas'];
var NOME = 'Planner';
function props_() { return PropertiesService.getScriptProperties(); }
function saida_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function doGet() { return saida_({ ok: true, ponte: NOME }); }

function doPost(e) {
  try {
    var p = JSON.parse(e.postData.contents), k = p.chave;
    if (typeof k !== 'string' || k.length < 32 || (k !== props_().getProperty('CHAVE_APP') && k !== props_().getProperty('CHAVE_CLAUDE'))) return saida_({ ok: false, erro: 'sem_acesso' });
    if (p.acao === 'sincroniza') return saida_(sincroniza_(p.ops || [], String(p.rev || '')));
    if (p.acao === 'agenda') return saida_(diario());
    return saida_({ ok: false, erro: 'acao_invalida' });
  } catch (err) { return saida_({ ok: false, erro: String(err) }); }
}

/** Rodar uma vez no editor: cria a planilha, a agenda e o horário de todo dia. Pode repetir sem medo. */
function preparar() {
  aba_(); agenda_();
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'diario') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('diario').timeBased().everyDays(1).atHour(6).create();
  diario();
}

function aba_() {
  var id = props_().getProperty('PLANILHA'), ss;
  if (id) return SpreadsheetApp.openById(id).getSheets()[0];
  ss = SpreadsheetApp.create(NOME + ' (dados)'); var s = ss.getSheets()[0];
  s.getRange('A:D').setNumberFormat('@'); s.appendRow(['colecao', 'id', 'atualizado', 'dados']); s.setFrozenRows(1);
  props_().setProperty('PLANILHA', ss.getId()); return s;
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

// ---------- agenda ----------
function agenda_() {
  var id = props_().getProperty('AGENDA'), a = id && CalendarApp.getCalendarById(id);
  if (!a) { a = CalendarApp.createCalendar(NOME, { timeZone: 'America/Sao_Paulo', summary: 'Tarefas e reuniões do app Planner.' }); props_().setProperty('AGENDA', a.getId()); }
  return a;
}
function quando_(data, hora) { var d = data.split('-').map(Number), h = (hora || '00:00').split(':').map(Number); return new Date(d[0], d[1] - 1, d[2], h[0], h[1]); }
/** Cria, muda ou tira o evento de uma tarefa ou reunião. Guarda o número do evento no próprio item. */
function marca_(c, d, fora) {
  if (c !== 'tarefas' && c !== 'reunioes') return;
  var a = agenda_(), ev = d.agenda ? a.getEventById(d.agenda) : null, vale = !fora && /^\d{4}-\d\d-\d\d$/.test(d.data || '') && d.status !== 'feito';
  if (ev) { try { ev.deleteEvent(); } catch (e) { /* já tinha sido apagado na agenda */ } }
  delete d.agenda; if (!vale) return;
  var t = String(d.titulo || 'Sem título'), op = { description: [d.detalhe, d.com && 'Com: ' + d.com, d.quem && 'Quem: ' + d.quem, d.pauta && d.pauta.length && 'Pauta:\n' + d.pauta.join('\n')].filter(String).filter(Boolean).join('\n\n'), location: d.local || '' };
  if (d.hora) {
    var i = quando_(d.data, d.hora), f = d.fim ? quando_(d.data, d.fim) : null; if (!f || f <= i) f = new Date(i.getTime() + (c === 'reunioes' ? 60 : 30) * 60000);
    ev = a.createEvent(t, i, f, op); ev.removeAllReminders(); ev.addPopupReminder(c === 'reunioes' ? 30 : 15); if (c === 'reunioes') ev.addPopupReminder(5);
  } else { ev = a.createAllDayEvent(t, quando_(d.data), op); ev.removeAllReminders(); }
  d.agenda = ev.getId();
}
/** Todo dia às 6h: um evento às 8h com o que vence hoje e o que atrasou, para tocar um alerta só. */
function diario() {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var h = Utilities.formatDate(new Date(), 'America/Sao_Paulo', 'yyyy-MM-dd'), a = agenda_(), ls = linhas_(aba_());
    var t = ls.filter(function (l) { return l.c === 'tarefas' && l.d.status !== 'feito' && l.d.data; }), hoje = t.filter(function (l) { return l.d.data === h; }), atr = t.filter(function (l) { return l.d.data < h; }), reu = ls.filter(function (l) { return l.c === 'reunioes' && l.d.data === h; });
    a.getEventsForDay(quando_(h)).forEach(function (e) { if (e.getTag('resumo') === '1') e.deleteEvent(); });
    if (!hoje.length && !atr.length && !reu.length) return { ok: true, resumo: false };
    var n = function (q, um, mais) { return q ? q + ' ' + (q === 1 ? um : mais) : ''; }, nomes = function (tit, l) { return l.length ? tit + '\n' + l.map(function (x) { return '- ' + (x.d.hora ? x.d.hora + ' ' : '') + x.d.titulo; }).join('\n') : ''; };
    var e = a.createEvent('Seu dia: ' + [n(reu.length, 'reunião', 'reuniões'), n(hoje.length, 'tarefa', 'tarefas'), n(atr.length, 'atrasada', 'atrasadas')].filter(String).join(', '), quando_(h, '08:00'), quando_(h, '08:15'), { description: [nomes('Reuniões', reu), nomes('Para hoje', hoje), nomes('Atrasadas', atr)].filter(String).join('\n\n') });
    e.setTag('resumo', '1'); e.removeAllReminders(); e.addPopupReminder(5);
    return { ok: true, resumo: true };
  } finally { lock.releaseLock(); }
}
