# Testa o app no Chrome falando com o código verdadeiro da ponte sobre um Google falso: python testes/testar.py PASTA
import sys,json,pathlib,http.server,threading,functools
from playwright.sync_api import sync_playwright
P=pathlib.Path(sys.argv[1]);P.mkdir(exist_ok=True,parents=True);R=pathlib.Path(__file__).parent.parent;erros=0
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Q,directory=str(R/"app")));threading.Thread(target=sv.serve_forever,daemon=True).start();U=f"http://127.0.0.1:{sv.server_port}/"
K="a"*40;PT="https://script.google.com/macros/s/teste/exec"
def ok(t,c,x=""):
    global erros;print(("OK   " if c else "ERRO ")+t,"" if c else str(x)[:400]);erros+=not c
with sync_playwright() as pw:
    b=pw.chromium.launch(channel="chrome");g=b.new_page();g.set_default_timeout(5000);g.add_script_tag(content=(R/"testes/google_falso.js").read_text("utf-8"));g.add_script_tag(content=(R/"ponte/Ponte.gs").read_text("utf-8"));g.evaluate("preparar()");g.evaluate("preparar()");ok("preparar duas vezes deixa um horario so",g.evaluate("GAT.length")==1)
    ponte=lambda o:json.loads(g.evaluate("t=>doPost({postData:{contents:t}})",json.dumps(o)));caiu=[False]
    def rota(r):
        if caiu[0]:r.abort()
        else:r.fulfill(status=200,content_type="application/json",headers={"access-control-allow-origin":"*"},body=json.dumps(ponte(json.loads(r.request.post_data))))
    c=b.new_context(viewport={"width":393,"height":851},device_scale_factor=2,locale="pt-BR",color_scheme="light");c.set_default_timeout(5000);c.route(PT,rota);p=c.new_page();js=[];p.on("pageerror",lambda e:js.append(str(e)));p.on("console",lambda m:js.append(m.text) if m.type=="error" and "ERR_FAILED" not in m.text else None)
    foto=lambda n:p.screenshot(path=str(P/f"{n}.png"));T=lambda s:p.locator(s).inner_text();E=p.evaluate;w=lambda n=250:p.wait_for_timeout(n);larg=lambda:E("document.documentElement.scrollWidth<=innerWidth&&document.getElementById('tela').scrollWidth<=innerWidth")
    lin=lambda col:[json.loads(x[3]) for x in g.evaluate("PL") if x[0]==col]
    p.goto(U);w();ok("sem link pede o acesso","Falta conectar" in T("#dias"),js)
    p.goto("about:blank");p.goto(f"{U}#u={PT}&k={K}");w(500);ok("link conecta e some da barra","Nenhuma tarefa ainda" in T("#dias") and "k=" not in p.url,[T("#dias"),p.url,js]);foto("1_vazio")
    p.click("[data-ex]");foto("2_agenda");ok("exemplos nao gravam",len(g.evaluate("PL"))==1)
    for v in("quadro","reunioes","consulta"):p.click(f"[data-v={v}]");w(120);foto("3_"+v);ok("cabe na tela: "+v,larg())
    p.click("[data-v=reunioes]");p.click("text=Conhecendo a área");foto("4_reuniao");p.click("[data-x]");p.click("#sai");p.click("[data-v=linha]")
    H=E("(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')})()")
    p.click("#novo");p.click("[data-salva]");ok("cobra o titulo","Falta" in T("#eer"));p.fill("#e-titulo","<img src=x onerror=window.xss=1> Relatório");p.fill("#e-itens","Baixar\nConferir");p.fill("#e-data",H);p.fill("#e-hora","15:00");foto("5_novo");p.click("[data-salva]");w();foto("6_tarefa");p.click("[data-x]")
    t=lin("tarefas");ok("tarefa criada no Google",len(t)==1 and t[0]["status"]=="fazer" and len(t[0]["itens"])==2,t);ok("texto nao vira codigo",E("!window.xss"));e=g.evaluate("EV.map(e=>[e.t,e.i.getHours(),e.av])");ok("foi para a agenda com alerta",len(e)==1 and e[0][1]==15 and e[0][2]==[15],e)
    p.click("#dias [data-a]");p.click("[data-edita]");p.fill("#e-hora","16:30");p.click("[data-salva]");w();e=g.evaluate("EV.map(e=>[e.i.getHours(),e.i.getMinutes()])");ok("mudar a hora muda o evento, sem repetir",e==[[16,30]],e);p.click("[data-x]")
    p.click("[data-ok]");w();ok("feito sai da agenda",lin("tarefas")[0]["status"]=="feito" and g.evaluate("EV.length")==0);p.click("#avb");w();ok("desfazer volta tudo",lin("tarefas")[0]["status"]=="fazer" and g.evaluate("EV.length")==1)
    r=ponte({"chave":"c"*40,"acao":"sincroniza","ops":[{"c":"reunioes","id":"r1","m":{"titulo":"Indicadores","data":H,"hora":"09:00","com":"Ana"}},{"c":"tarefas","id":"v1","m":{"titulo":"Velha","status":"fazer","data":"2020-01-02"}},{"c":"dicionario","id":"d1","m":{"termo":"Ruptura","significado":"Sem estoque na gôndola"}},{"c":"memorial","id":"m1","m":{"nome":"Taxa","formula":"a ÷ b"}},{"c":"hack","id":"x","m":{"a":1}}]});ok("Claude grava pela ponte",r["ok"] and len(r["dados"]["reunioes"])==1 and not lin("hack"));p.evaluate("dispatchEvent(new Event('online'))");w();ok("aparece no app sozinho","Indicadores" in T("#dias") and "Atrasado" in T("#dias"),T("#dias"))
    g.evaluate("diario()");g.evaluate("diario()");e=g.evaluate("EV.filter(e=>e.tag.resumo).map(e=>[e.t,e.i.getHours()])");ok("um resumo por dia as 8h",e==[["Seu dia: 1 reunião, 1 tarefa, 1 atrasada",8]],e)
    ok("chave errada nao entra",ponte({"chave":"z"*40,"acao":"sincroniza"})["erro"]=="sem_acesso" and ponte({"acao":"sincroniza"})["erro"]=="sem_acesso")
    p.click("[data-v=consulta]");p.fill("#busca","gondola");ok("busca sem acento","Ruptura" in T("#res"));p.fill("#busca","");p.click("text=Taxa");p.click("[data-edita]");p.fill("#e-formula","a ÷ (b - c)");p.click("[data-salva]");w();ok("formula guarda a antiga","a ÷ b" in lin("memorial")[0]["mudancas"][0]["texto"]);p.click("[data-x]")
    caiu[0]=True;p.click("#anota");p.fill("#ass","Vendas");p.fill("#txt","relatorio, Ana, sexta");foto("7_anotar");p.click("#ngu");w();ok("sem internet guarda no celular","Sem conexão. 1 mudança" in T("#sub"),T("#sub"));p.reload();w(400);p.click("[data-v=linha]");ok("sobrevive a fechar sem internet","1 anotação" in T("#dias") and "Indicadores" in T("#dias"));caiu[0]=False;p.evaluate("dispatchEvent(new Event('online'))");w();ok("vai quando a internet volta",len(lin("notas"))==1 and "Sem conexão" not in T("#sub"))
    p.click("[data-notas]");p.click("[data-apaga]");w();p.click("[data-x]");ok("apaga a anotacao",not lin("notas"));p.click("#dias [data-a^='reunioes']");p.click("[data-edita]");p.click("[data-tira]");w();ok("apagar reuniao tira da agenda",not lin("reunioes") and not g.evaluate("EV.filter(e=>e.t==='Indicadores').length"));p.click("#avb");w();ok("e desfazer devolve",len(lin("reunioes"))==1 and g.evaluate("EV.filter(e=>e.t==='Indicadores').length")==1)
    c2=b.new_context(viewport={"width":1200,"height":800},color_scheme="dark",locale="pt-BR");c2.route(PT,rota);p=c2.new_page();p.goto(f"{U}#u={PT}&k={K}");w(500);ok("computador ve os mesmos dados","Indicadores" in p.locator("#dias").inner_text());p.click("[data-v=quadro]");w(150);foto("9_computador");p.set_viewport_size({"width":360,"height":760});p.click("[data-v=linha]");w(120);ok("cabe em 360",p.evaluate("document.documentElement.scrollWidth<=innerWidth"));foto("8_escuro")
    ok("sem erro de codigo",not js,js);b.close()
print("terminou com",erros,"erro(s)")
from PIL import Image
f=[Image.open(x).convert("RGB") for x in sorted(P.glob("[1-8]*.png"))];h=850;f=[i.resize((i.width*h//i.height,h)) for i in f];m=Image.new("RGB",(sum(i.width+14 for i in f),h),"#888");x=0
for i in f:m.paste(i,(x,0));x+=i.width+14
m.save(P/"tudo.png")
