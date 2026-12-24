# Testa a senha do computador e a criptografia do que fica guardado: python testes/senha.py PASTA
import sys,pathlib,http.server,threading,functools,json
from playwright.sync_api import sync_playwright
P=pathlib.Path(sys.argv[1]);P.mkdir(exist_ok=True,parents=True);R=pathlib.Path(__file__).parent.parent;erros=0;rede=[True];ops=[]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(("localhost",0),functools.partial(Q,directory=str(R/"docs")));threading.Thread(target=sv.serve_forever,daemon=True).start();U=f"http://localhost:{sv.server_port}/"
def ok(t,c,x=""):
    global erros;print(("OK   " if c else "ERRO ")+t,"" if c else str(x)[:300]);erros+=not c
T={"id":"t1","titulo":"Segredo da base","status":"fazer","data":"2020-01-01"};PT="https://script.google.com/macros/s/falso/exec";K="chavefalsa"*5
def rota(r):
    if not rede[0]:return r.abort()
    q=json.loads(r.request.post_data);ops.extend(q["ops"]);assert q["chave"]==K,q["chave"]
    r.fulfill(json={"ok":True,"rev":"1","dados":{"tarefas":[T],"reunioes":[],"entregas":[],"dicionario":[],"memorial":[],"textos":[]}},headers={"Access-Control-Allow-Origin":"*"})
with sync_playwright() as pw:
    b=pw.chromium.launch(channel="chrome");c=b.new_context(viewport={"width":1280,"height":760},locale="pt-BR");c.set_default_timeout(6000);c.route(PT,rota)
    c.add_init_script("window.oculta=false;Object.defineProperty(document,'hidden',{get:()=>window.oculta});window.some=(o,ms)=>{if(ms){const d=Date.now;Date.now=()=>d()+ms}window.oculta=o;document.dispatchEvent(new Event('visibilitychange'))}")
    p=c.new_page();js=[];p.on("pageerror",lambda e:js.append(str(e)));w=lambda n=300:p.wait_for_timeout(n);preso=lambda:p.is_visible("#trava");erro=lambda:p.inner_text("#tre");disco=lambda:p.evaluate("JSON.stringify(localStorage)")
    def entra(s,s2=None):
        p.fill("#sn1",s)
        if s2 is not None:p.fill("#sn2",s2)
        p.click("#trb");p.wait_for_selector("#trb:text-is('Abrindo')",state="detached");w(250)
    p.goto(U);w();ok("sem ligar ao Google nao pede senha",not preso() and "Falta conectar" in p.inner_text("#dias"))
    p.goto(U+f"#u={PT}&k={K}");w(700);ok("ao conectar pede para criar a senha",preso() and "Crie uma senha" in p.inner_text("#trx") and not ops);p.screenshot(path=str(P/"cria.png"))
    entra("123","123");ok("recusa senha curta",preso() and "6 letras" in erro());entra("lavita26","lavita27");ok("recusa senhas diferentes",preso() and "diferentes" in erro())
    entra("lavita26","lavita26");w(500);ok("criou e entrou",not preso() and "Segredo da base" in p.inner_text("#dias"),erro());d=disco();ok("nada legivel no disco",all(x not in d for x in("Segredo","chavefalsa","script.google","lavita26")) and "pl_cofre" in d,d[:200]);p.screenshot(path=str(P/"aberto.png"))
    p.reload();w(500);ok("recarregar pede a senha e nao mostra nada",preso() and "Segredo" not in p.inner_html("body"));p.screenshot(path=str(P/"pede.png"));p.keyboard.press("Escape");p.keyboard.press("Escape");w(100);ok("Esc nao fecha",preso())
    entra("errada99");ok("senha errada nao abre",preso() and "Senha errada" in erro() and "Segredo" not in p.inner_html("body"),erro())
    rede[0]=False;p.fill("#sn1","lavita26");p.keyboard.press("Enter");p.wait_for_selector("#trava",state="hidden");w();ok("abre com Enter e sem internet","Segredo da base" in p.inner_text("#dias"))
    p.click("#novo");p.fill("#e-titulo","Feita sem internet");p.keyboard.press("Tab");p.click("[data-salva]");w(500);ok("mudanca sem internet nao fica legivel","sem internet" not in disco());p.click("#fecha");p.wait_for_selector("#trava");w(500);ok("botao Bloquear fecha",preso() and "Segredo" not in p.inner_html("body"))
    rede[0]=True;n=len(ops);entra("lavita26");w(600);ok("e a mudanca vai depois",any((o["m"] or {}).get("titulo")=="Feita sem internet" for o in ops[n:]),ops)
    p.evaluate("some(true)");p.evaluate("some(false)");w();ok("trocar de aba e voltar nao pede",not preso());p.evaluate("some(true)");p.evaluate("some(false,11*60000)");p.wait_for_selector("#trava");w(600);ok("11 minutos fora: fecha e limpa",preso() and "Segredo" not in p.inner_html("body"))
    entra("lavita26");p.click("#novo");p.fill("#e-titulo","Rascunho");p.evaluate("some(true)");p.evaluate("some(false,11*60000)");w(500);ok("com formulario aberto cobre",preso());entra("lavita26");ok("e o rascunho continua",not preso() and p.input_value("#e-titulo")=="Rascunho");p.keyboard.press("Escape");w(500)
    p.goto(U+"?x#u="+PT+"&k="+K);w(500);entra("lavita26");w(400);ok("link novo com senha entra no cofre","chavefalsa" not in disco() and not preso())
    p.reload();w(400);p.click("#trl");ok("esqueci a senha explica antes","Google" in erro() and "pl_cofre" in disco());p.click("#trl");w(600);ok("e apaga so deste computador",not preso() and "pl_cofre" not in disco())
    ok("sem erro de codigo",not js,js);b.close()
print("senha: terminou com",erros,"erro(s)")
