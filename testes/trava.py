# Testa a digital com um leitor falso do Chrome, e a troca de versão: python testes/trava.py PASTA
import sys,pathlib,http.server,threading,functools
from playwright.sync_api import sync_playwright
P=pathlib.Path(sys.argv[1]);P.mkdir(exist_ok=True,parents=True);R=pathlib.Path(__file__).parent.parent;erros=0;v=["7"]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(("localhost",0),functools.partial(Q,directory=str(R/"docs")));threading.Thread(target=sv.serve_forever,daemon=True).start();U=f"http://localhost:{sv.server_port}/"
def ok(t,c,x=""):
    global erros;print(("OK   " if c else "ERRO ")+t,"" if c else str(x)[:300]);erros+=not c
with sync_playwright() as pw:
    b=pw.chromium.launch(channel="chrome");c=b.new_context(user_agent="Mozilla/5.0 (Linux; Android 14; POCO F3) AppleWebKit/537.36 Chrome/143.0 Mobile Safari/537.36",viewport={"width":393,"height":851},device_scale_factor=2,locale="pt-BR");c.set_default_timeout(6000);c.route("**/versao.txt*",lambda r:r.fulfill(body=v[0]))
    c.add_init_script("window.oculta=false;Object.defineProperty(document,'hidden',{get:()=>window.oculta});window.some=(o,ms)=>{if(ms){const d=Date.now;Date.now=()=>d()+ms}window.oculta=o;document.dispatchEvent(new Event('visibilitychange'))}")
    p=c.new_page();js=[];p.on("pageerror",lambda e:js.append(str(e)));cd=c.new_cdp_session(p);cd.send("WebAuthn.enable");A=cd.send("WebAuthn.addVirtualAuthenticator",{"options":{"protocol":"ctap2","transport":"internal","hasResidentKey":True,"hasUserVerification":True,"isUserVerified":True,"automaticPresenceSimulation":True}})["authenticatorId"]
    dedo=lambda s:cd.send("WebAuthn.setUserVerified",{"authenticatorId":A,"isUserVerified":s});preso=lambda:p.is_visible("#trava");w=lambda n=400:p.wait_for_timeout(n)
    p.goto(U);w();ok("primeira vez pede para ativar",preso() and "Ativar" in p.inner_text("#trb"));p.screenshot(path=str(P/"trava.png"));p.click("#trb");w();ok("ativou e entrou",not preso(),p.inner_text("#tre"))
    p.reload();w();ok("recarregar logo nao pede de novo",not preso());p.evaluate("some(true)");ok("cobre a tela ao sair",preso());p.evaluate("some(false)");w();ok("voltou rapido, entra direto",not preso())
    dedo(False);p.evaluate("some(true)");p.evaluate("some(false,11*60000)");w(900);ok("11 minutos fora e dedo errado: continua fechado",preso() and "Não confirmou" in p.inner_text("#tre"),p.inner_text("#trava"));p.keyboard.press("Escape");p.keyboard.press("Escape");w(100);ok("voltar nao fecha a trava",preso());ok("conteudo coberto",p.evaluate("!!document.elementFromPoint(196,820).closest('#trava')"))
    dedo(True);p.click("#trb");w();ok("dedo certo abre",not preso())
    p.click("#novo");p.fill("#e-titulo","Rascunho");dedo(False);p.evaluate("some(true)");p.evaluate("some(false,11*60000)");w(900);ok("cobre ate um formulario aberto",preso() and p.evaluate("[150,400,700].every(y=>document.elementFromPoint(196,y).closest('#trava'))"));dedo(True);p.click("#trb");w();ok("e o que estava escrito continua",p.input_value("#e-titulo")=="Rascunho");p.click("[data-x]")
    p.evaluate("sessionStorage.clear()");dedo(False);p.reload();w(900);ok("abrir o app de novo pede a digital",preso());p.click("#trl");ok("explica antes de apagar",p.evaluate("!!localStorage.pl_trava") and "Google" in p.inner_text("#tre"));dedo(True);p.click("#trb");w();ok("ainda entra",not preso())
    p.evaluate("window.sinalT=1");v[0]="8";p.evaluate("some(true)");p.evaluate("some(false)");w(900);ok("versao nova recarrega sozinha",p.evaluate("window.sinalT")is None);p.evaluate("window.sinalT=1");p.evaluate("some(true)");p.evaluate("some(false)");w(600);ok("e nao fica recarregando",p.evaluate("window.sinalT")==1)
    p.evaluate("location.hash='u='+encodeURIComponent('https://script.google.com/macros/s/x/exec')+'&k='+'a'.repeat(48)");w(900);ok("link com o app aberto guarda a chave",p.evaluate("(localStorage.pl_k||'').includes('aaaa')") and "aaaa" not in p.url,p.url)
    ok("sem erro de codigo",not js,js);b.close()
print("trava: terminou com",erros,"erro(s)")
