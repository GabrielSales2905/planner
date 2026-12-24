# Testa o app no Chrome falando com o código verdadeiro da ponte sobre um Google falso: python testes/testar.py PASTA
import sys,json,pathlib,http.server,threading,functools
from playwright.sync_api import sync_playwright
P=pathlib.Path(sys.argv[1]);P.mkdir(exist_ok=True,parents=True);[f.unlink() for f in P.glob("*.png")];R=pathlib.Path(__file__).parent.parent;erros=0
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Q,directory=str(R/"docs")));threading.Thread(target=sv.serve_forever,daemon=True).start();U=f"http://127.0.0.1:{sv.server_port}/"
K="a"*40;PT="https://script.google.com/macros/s/teste/exec"
def ok(t,c,x=""):
    global erros;print(("OK   " if c else "ERRO ")+t,"" if c else str(x)[:400]);erros+=not c
with sync_playwright() as pw:
    b=pw.chromium.launch(channel="chrome");g=b.new_page();g.set_default_timeout(5000);g.add_script_tag(content=(R/"testes/google_falso.js").read_text("utf-8"));g.add_script_tag(content=(R/"ponte/Ponte.gs").read_text("utf-8"));g.evaluate("CHAVES=['a','c'].map(x=>resumo_(x.repeat(40)))");g.evaluate("preparar()");g.evaluate("preparar()");ok("preparar duas vezes: um horario e uma agenda",g.evaluate("[GAT.length,AG]")==[1,1])
    ponte=lambda o:json.loads(g.evaluate("t=>doPost({postData:{contents:t}})",json.dumps(o)));claude=lambda *ops:ponte({"chave":"c"*40,"acao":"sincroniza","ops":[{"c":c,"id":i,"m":m} for c,i,m in ops]});caiu=[False]
    def rota(r):
        if caiu[0]:r.abort()
        else:r.fulfill(status=200,content_type="application/json",headers={"access-control-allow-origin":"*"},body=json.dumps(ponte(json.loads(r.request.post_data))))
    c=b.new_context(viewport={"width":393,"height":851},device_scale_factor=2,locale="pt-BR",permissions=["clipboard-read","clipboard-write"]);c.set_default_timeout(5000);c.route(PT,rota);SEM_TRAVA='if(window.PublicKeyCredential)PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable=async()=>false';c.add_init_script(SEM_TRAVA);p=c.new_page();js=[];p.on("pageerror",lambda e:js.append(str(e)));p.on("console",lambda m:js.append(m.text) if m.type=="error" and "ERR_FAILED" not in m.text else None)
    foto=lambda n:(p.wait_for_timeout(380),p.screenshot(path=str(P/f"{n}.png")));T=lambda s:p.locator(s).inner_text();E=p.evaluate;w=lambda n=250:p.wait_for_timeout(n);larg=lambda:E("document.documentElement.scrollWidth<=innerWidth&&document.getElementById('tela').scrollWidth<=innerWidth");puxa=lambda:(E("dispatchEvent(new Event('online'))"),w())
    lin=lambda col:[json.loads(x[3]) for x in g.evaluate("PL") if x[0]==col]
    p.goto(U);w();ok("sem link pede o acesso","Falta conectar" in T("#dias"),js)
    p.goto("about:blank");p.goto(f"{U}#u={PT}&k={K}");w(500);ok("link conecta e some da barra","Tudo livre" in T("#dias") and "k=" not in p.url,[T("#dias"),p.url,js])
    p.click("[data-ex]");foto("1_agenda");ok("exemplos nao gravam",len(g.evaluate("PL"))==1);ok("agenda cabe",larg());p.click("[data-a='tarefas/b'] >> nth=-1");foto("2_tarefa");p.click("[data-x]")
    p.click("[data-v=tarefas]");foto("3_quadro");p.click("#modo");foto("4_lista");p.click("#modo");p.click("[data-v=relatorios]");foto("5_relatorios");ok("relatorios cabe",larg());p.click("[data-a='semana/x']");foto("5_semana");p.click("[data-copia]");w(100);ok("copia o resumo","Pedir acesso ao Power BI" in E("navigator.clipboard.readText()"));p.click("[data-x]")
    p.click("[data-v=reunioes]");ok("reuniao so consulta",not p.is_visible("#novo"));p.click("text=Conhecendo a área");foto("6_reuniao");ok("sem editar na reuniao",p.locator("#fic input,#fic textarea").count()==0);p.click("[data-x]")
    p.click("[data-v=consulta]");w(350);ok("consulta so consulta",not p.is_visible("#novo") and larg());foto("7_consulta");p.click("text=Taxa de ruptura");ok("sem editar no memorial",p.locator("#fic input,#fic textarea").count()==0);foto("8_calculo");p.click("[data-x]");p.click("#sai");p.click("[data-v=agenda]")
    H=E("(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')})()")
    p.click("#novo");p.click("[data-salva]");ok("cobra o titulo","Escreva" in T("#eer"));p.fill("#e-titulo","<img src=x onerror=window.xss=1> Relatório");p.fill("#e-hora","15:00");p.select_option("#e-duracao","60");foto("9_novo");p.click("[data-salva]");w()
    t=lin("tarefas");ok("tarefa criada no Google",len(t)==1 and t[0]["data"]==H and t[0]["duracao"]=="60",t);ok("texto nao vira codigo",E("!window.xss"));e=g.evaluate("EV.map(e=>[e.start.dateTime.slice(11),e.end.dateTime.slice(11),e.reminders.overrides[0].minutes])");ok("vai para a agenda com alerta",e==[["15:00:00","16:00:00",15]],e)
    p.click("#dias [data-a]");p.fill("#e-hora","16:30");p.click("[data-x]");w();ok("mudar a hora muda o mesmo evento",g.evaluate("EV.map(e=>e.start.dateTime.slice(11))")==["16:30:00"])
    p.click("#dias [data-a]");p.click("[data-foco]");w();ok("foco do dia",lin("tarefas")[0]["foco"]==H);p.click("[data-st=esperando]");w();ok("muda a situacao no toque",lin("tarefas")[0]["status"]=="esperando" and lin("tarefas")[0]["desde"]==H);p.click("[data-x]")
    p.click("#dias [data-ok]");w();ok("feito sai da agenda",lin("tarefas")[0]["status"]=="feito" and g.evaluate("EV.length")==0);ok("conta no topo","1 de 1" in T("#dia") and "Tudo feito" in T("#dia"),T("#dia"));p.click("#avb");w();ok("desfazer volta tudo",lin("tarefas")[0]["status"]=="esperando" and g.evaluate("EV.length")==1)
    p.click("#novo");p.click("[data-tp=reunioes]");p.fill("#e-titulo","Dentista");p.fill("#e-hora","23:50");p.click("[data-salva]");w();ok("evento criado por ele",lin("reunioes")[0].get("evento") is True and g.evaluate("EV.length")==2);p.click("[data-v=reunioes]");ok("evento nao vira reuniao","Dentista" not in T("#reus"));p.click("[data-v=agenda]")
    r=claude(("reunioes","r1",{"titulo":"Indicadores","data":H,"hora":"09:00","com":"Ana","pauta":["um"]}),("tarefas","v1",{"titulo":"Velha","status":"fazer","data":"2020-01-02"}),("entregas","n1",{"nome":"Vendas","etapa":2,"memorial":"m1"}),("dicionario","d1",{"termo":"Ruptura","significado":"Sem estoque na gôndola"}),("memorial","m1",{"nome":"Taxa","formula":"a ÷ b"}),("hack","x",{"a":1}));ok("Claude grava pela ponte",r["ok"] and "aviso" not in r and len(r["dados"]["entregas"])==1 and not lin("hack"),r);puxa();ok("aparece no app sozinho","Indicadores" in T("#dias") and "Atrasadas" in T("#dias"),T("#dias"));ok("data sem hora vira dia inteiro",g.evaluate("EV.find(e=>e.summary==='Velha').end.date")=="2020-01-03")
    g.evaluate("diario()");g.evaluate("diario()");e=g.evaluate("EV.filter(e=>e.summary.startsWith('Seu dia')).map(e=>[e.summary,e.start.dateTime.slice(11)])");ok("um resumo por dia as 8h",e==[["Seu dia: 2 compromissos, 1 tarefa, 1 atrasada","08:00:00"]],e)
    g.evaluate("EV=EV.filter(e=>e.summary!=='Velha')");r=claude(("tarefas","v1",{"titulo":"Velha 2"}));ok("evento apagado na agenda nao trava","aviso" not in r and g.evaluate("EV.some(e=>e.summary==='Velha 2')"),r)
    ok("chave errada nao entra",ponte({"chave":"z"*40,"acao":"sincroniza"})["erro"]=="sem_acesso" and ponte({"acao":"sincroniza"})["erro"]=="sem_acesso")
    p.click("[data-v=consulta]");p.fill("#busca","gondola");ok("busca sem acento","Ruptura" in T("#res"));p.fill("#busca","");p.click("[data-v=relatorios]");p.click("#rels >> text=Vendas");ok("relatorio leva ao calculo",p.locator("#fic [data-a='memorial/m1']").count()==1);p.click("[data-x]");p.click("[data-v=agenda]")
    caiu[0]=True;p.click("#novo");p.fill("#e-titulo","Sem rede");p.click("[data-salva]");w();ok("sem internet guarda no celular","Sem conexão. 1 mudança" in T("#sub"),T("#sub"));p.reload();w(400);ok("sobrevive a fechar sem internet","Sem rede" in T("#dias") and "Indicadores" in T("#dias"));caiu[0]=False;puxa();ok("vai quando a internet volta",any(x["titulo"]=="Sem rede" for x in lin("tarefas")) and "Sem conexão" not in T("#sub"))
    p.click("#dias >> text=Dentista");p.click("[data-tira]");w();ok("apagar evento tira da agenda",len(lin("reunioes"))==1 and not g.evaluate("EV.some(e=>e.summary==='Dentista')"));p.click("#avb");w();ok("e desfazer devolve",len(lin("reunioes"))==2 and g.evaluate("EV.filter(e=>e.summary==='Dentista').length")==1)
    c2=b.new_context(viewport={"width":1200,"height":800},locale="pt-BR");c2.route(PT,rota);c2.add_init_script(SEM_TRAVA);p=c2.new_page();p.goto(f"{U}#u={PT}&k={K}");w(500);ok("computador ve os mesmos dados","Indicadores" in p.locator("#dias").inner_text());p.click("[data-v=tarefas]");p.click(".ca >> nth=0");p.wait_for_timeout(500);p.screenshot(path=str(P/"computador.png"));p.click("[data-x]");w(400);p.set_viewport_size({"width":360,"height":760});p.click("[data-v=agenda]");w(120);ok("cabe em 360",p.evaluate("document.documentElement.scrollWidth<=innerWidth"))
    ok("sem erro de codigo",not js,js);b.close()
print("terminou com",erros,"erro(s)")
from PIL import Image
f=[Image.open(x).convert("RGB") for x in sorted(P.glob("[1-9]_*.png"))];h=900;f=[i.resize((i.width*h//i.height,h)) for i in f]
for n,l in(("a",f[:5]),("b",f[5:])):
    m=Image.new("RGB",(sum(i.width+14 for i in l),h),"#888");x=0
    for i in l:m.paste(i,(x,0));x+=i.width+14
    m.save(P/f"tudo_{n}.png")
