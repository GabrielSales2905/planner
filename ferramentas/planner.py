# Lê e grava no Planner pela ponte do Google.
#   python -X utf8 ferramentas/planner.py ver [colecao]      mostra o que está guardado
#   python -X utf8 ferramentas/planner.py grava ops.json     [{"c":"tarefas","id":"t1","m":{...}}]; m null apaga
#   python -X utf8 ferramentas/planner.py texto REUNIAO arquivo.txt   guarda a transcrição inteira, em partes
#   python -X utf8 ferramentas/planner.py diario             refaz o resumo do dia na agenda
import json,sys,urllib.request,pathlib
A=dict(l.strip().split("=",1) for l in open(pathlib.Path(__file__).parent.parent/".acesso") if "=" in l)
def chama(**o):
    r=urllib.request.Request(A["URL_PONTE"],json.dumps({**o,"chave":A["CHAVE_CLAUDE"]}).encode(),{"Content-Type":"text/plain"})
    return json.load(urllib.request.urlopen(r,timeout=60))
if __name__=="__main__":
    a=sys.argv[1:]
    if a[0]=="ver":
        r=chama(acao="sincroniza",ops=[],rev="nada")
        if not r["ok"]:sys.exit(r)
        for c,l in r["dados"].items():
            if len(a)<2 or a[1]==c:print("==",c,len(l));[print(json.dumps(x,ensure_ascii=False)) for x in l]
    elif a[0]=="texto":
        t=open(a[2],encoding="utf-8").read().replace("\r","");n=20000;p=[t[i:i+n] for i in range(0,len(t),n)]
        velhas=[x["id"] for x in chama(acao="sincroniza",ops=[],rev="nada")["dados"]["textos"] if x["reuniao"]==a[1]];novas=[f"{a[1]}-{i+1}" for i in range(len(p))]
        r=chama(acao="sincroniza",rev="",ops=[{"c":"textos","id":i,"m":None} for i in velhas if i not in novas]+[{"c":"textos","id":i,"m":{"reuniao":a[1],"parte":k+1,"texto":x}} for k,(i,x) in enumerate(zip(novas,p))]);print(len(p),"parte(s)",{k:v for k,v in r.items() if k!="dados"})
    else:
        r=chama(acao="diario") if a[0]=="diario" else chama(acao="sincroniza",ops=json.load(open(a[1],encoding="utf-8")),rev="");print({k:v for k,v in r.items() if k!="dados"})
