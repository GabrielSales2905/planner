# Testa o jeito de mexer, com toque de verdade: python testes/navega.py PASTA
import sys,pathlib,http.server,threading,functools
from playwright.sync_api import sync_playwright
P=pathlib.Path(sys.argv[1]);P.mkdir(exist_ok=True,parents=True);R=pathlib.Path(__file__).parent.parent;erros=0
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Q,directory=str(R/"docs")));threading.Thread(target=sv.serve_forever,daemon=True).start();U=f"http://127.0.0.1:{sv.server_port}/"
def ok(t,c,x=""):
    global erros;print(("OK   " if c else "ERRO ")+t,"" if c else str(x)[:300]);erros+=not c
with sync_playwright() as pw:
    b=pw.chromium.launch(channel="chrome");c=b.new_context(user_agent="Mozilla/5.0 (Linux; Android 14; POCO F3) AppleWebKit/537.36 Chrome/143.0 Mobile Safari/537.36",viewport={"width":393,"height":851},device_scale_factor=2,locale="pt-BR",has_touch=True,is_mobile=True);c.set_default_timeout(5000);c.add_init_script("if(window.PublicKeyCredential)PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable=async()=>false")
    p=c.new_page();js=[];p.on("pageerror",lambda e:js.append(str(e)));cd=c.new_cdp_session(p);w=lambda n=400:p.wait_for_timeout(n);E=p.evaluate;aberto=lambda:E("document.getElementById('fi').open");T=lambda s:p.locator(s).inner_text()
    dedo=lambda t,*xy:cd.send("Input.dispatchTouchEvent",{"type":t,"touchPoints":[{"x":xy[0],"y":xy[1]}] if xy else []})
    def puxa(x0,y0,x1,y1,seg=0,n=12,passo=12):
        dedo("touchStart",x0,y0);w(seg) if seg else None
        for i in range(1,n+1):dedo("touchMove",x0+(x1-x0)*i/n,y0+(y1-y0)*i/n);w(passo)
        dedo("touchEnd");w()
    p.goto(U);p.tap("[data-ex]");w();abre=lambda:(p.tap("#dias [data-a='tarefas/b']"),w())
    abre();ok("abre a tarefa",aberto() and T("#fih")=="Tarefa");p.tap("[data-x]");w();ok("fecha no X",not aberto())
    abre();p.touchscreen.tap(200,40);w();ok("fecha tocando fora",not aberto());abre();p.touchscreen.tap(200,115);w();ok("tocar dentro nao fecha",aberto());p.keyboard.press("Escape");w();ok("fecha com Esc (mesmo caminho do voltar)",not aberto())
    abre();y=E("document.getElementById('fi').getBoundingClientRect().top");puxa(200,y+14,200,y+380);ok("fecha puxando para baixo",not aberto());abre();puxa(200,y+14,200,y+60,n=6,passo=40);ok("puxar pouco volta ao lugar",aberto() and abs(E("document.getElementById('fi').getBoundingClientRect().top")-y)<2);p.tap("[data-x]");w()
    p.tap("[data-v=relatorios]");ok("relatorio conta as tarefas","0 de 2 tarefas" in T("#rels"),T("#rels"));p.tap("#rels >> text=Indicador de ruptura");w();ok("relatorio mostra as tarefas dele",p.locator("#fic [data-a='tarefas/c']").count()==1 and p.locator("#fic [data-a='tarefas/b']").count()==0);p.tap("#fic [data-a='tarefas/c']");w();ok("e a tarefa diz de qual relatorio e","Indicador de ruptura" in T("#v-relatorio"));p.select_option("#e-relatorio","");p.tap("[data-volta]");w();ok("da para soltar a tarefa do relatorio",T("#fih")=="Relatório" and p.locator("#fic [data-a='tarefas/c']").count()==0);p.tap("[data-x]");w();p.tap("[data-v=reunioes]");p.tap("#reus >> text=Alinhamento de indicadores");w();p.screenshot(path=str(P/"reuniao.png"));p.tap("#fic >> text=Primeira versão do indicador");w();ok("vai da reuniao para a tarefa",T("#fih")=="Tarefa" and p.is_visible("[data-volta]"));p.tap("[data-volta]");w();ok("seta volta para a reuniao",T("#fih")=="Reunião");p.tap("#fic >> text=Primeira versão do indicador");w();p.keyboard.press("Escape");w();ok("voltar do aparelho volta um nivel",aberto() and T("#fih")=="Reunião");p.keyboard.press("Escape");w();ok("e depois fecha",not aberto())
    p.tap("[data-v=consulta]");p.go_back();w();ok("voltar leva para a Agenda",T("#tit")=="Agenda",T("#tit"))
    p.tap("#novo");w();p.fill("#e-titulo","Meia tarefa");p.touchscreen.tap(200,40);w();ok("fechar o novo guarda rascunho",not aberto() and "Rascunho" in T("#av"));p.tap("#novo");w();ok("rascunho continua",p.input_value("#e-titulo")=="Meia tarefa");p.tap("[data-salva]");w();ok("cria no dia escolhido","Meia tarefa" in T("#dias"))
    p.tap("#dias >> text=Meia tarefa");w();p.fill("#e-titulo","Tarefa inteira");p.tap("[data-x]");w();ok("titulo muda no lugar","Tarefa inteira" in T("#dias"));p.tap("#dias >> text=Tarefa inteira");w();p.fill("#passo","Um");p.press("#passo","Enter");p.fill("#passo","Dois");p.press("#passo","Enter");w(100);p.tap("[data-item='0']");w(100);p.tap("#fic [data-st=esperando]");w(100);p.fill("#e-quem","TI");p.keyboard.press("Escape");w();ok("passos, situacao e pessoa","1 de 2" in T("#dias") and "Esperando TI" in T("#dias"),T("#dias"))
    p.tap("#dias >> text=Tarefa inteira");w();p.tap("[data-tira]");w();ok("apaga com desfazer","Tarefa inteira" not in T("#dias"));p.tap("#avb");w();ok("desfez","Tarefa inteira" in T("#dias"))
    p.tap("[data-traz]");w();ok("traz as atrasadas",p.locator("[data-dia='0']").count()==0 and "Mandar a lista" in T("#dias"));p.tap("#avb");w();ok("e desfaz",p.locator("[data-dia='0']").count()==1)
    d=E("[...document.querySelectorAll('#sem button')].map(x=>x.dataset.d).find(k=>document.getElementById('d'+k)&&k>[...document.querySelectorAll('.h')][0].dataset.d)");E("d=>document.querySelector(`[data-d='${d}']`).scrollIntoView({inline:'center'})",d);p.tap(f"[data-d='{d}']");w(800);ok("toca no dia e marca",E("document.querySelector('.se').dataset.d")==d)
    p.tap("[data-v=tarefas]");w();col=lambda:E("[...document.querySelectorAll('#abas button')].findIndex(x=>x.getAttribute('aria-pressed')==='true')");p.tap("[data-col=esperando]");w(700);ok("aba leva para a coluna",col()==2,col());p.tap("[data-col=fazer]");w(700)
    q="document.querySelector('#c-fazer .ca').getBoundingClientRect()";k=E("document.querySelector('#c-fazer .ca').dataset.id");x,y=E(f"[{q}.left+90,{q}.top+25]");dedo("touchStart",x,y);w(450);ok("segurar levanta o card",p.locator(".voa").count()==1)
    for i in range(10):dedo("touchMove",x+(375-x)*i/9,y+30);w(15)
    p.screenshot(path=str(P/"arrasta.png"))
    for i in range(40):
        w(20)
        if E("document.querySelector('.alvo')?.dataset.st1")=="fazendo":break
    dedo("touchEnd");w(700);ok("soltar muda a coluna",p.locator(f"#c-fazendo [data-id='{k}']").count()==1 and p.locator(".voa").count()==0 and not aberto());ok("e avisa com desfazer","Em andamento" in T("#av"))
    p.tap("[data-col=fazer]");w(700);puxa(300,400,60,400);w(500);ok("deslizar troca de coluna sem arrastar card",col()==1 and p.locator(".voa").count()==0,col())
    p.tap("#modo");w();ok("lista",p.is_visible("#lis") and "Atrasadas" in T("#lis"));p.tap("#lis [data-ok] >> nth=0");p.tap("#lis [data-ok] >> nth=1");w();p.tap("[data-feitas]");w();ok("mostra concluidas",p.locator("#lis .fe").count()>=2);p.screenshot(path=str(P/"lista.png"))
    p.set_viewport_size({"width":1280,"height":760});p.tap("#modo");w();a=p.locator("#c-fazer .ca >> nth=0").bounding_box();z=p.locator("#c-esperando").bounding_box();k=p.locator("#c-fazer .ca >> nth=0").get_attribute("data-id");p.mouse.move(a["x"]+30,a["y"]+20);p.mouse.down();p.mouse.move(a["x"]+60,a["y"]+40,steps=4);p.mouse.move(z["x"]+80,z["y"]+200,steps=8);w(60);p.mouse.up();w();ok("no computador arrasta com o mouse",p.locator(f"#c-esperando [data-id='{k}']").count()==1 and not aberto())
    ok("sem erro de codigo",not js,js);b.close()
print("navega: terminou com",erros,"erro(s)")
