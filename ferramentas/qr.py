# Gera uma página local com o QR do link de acesso (byte, correção L, máscara 0). Uso: python qr.py saida.html
# A página contém a chave: apagar depois de usar.
import sys,pathlib
TAB={9:(30,[116]*2,[6,26,46]),10:(18,[68,68,69,69],[6,28,50]),11:(20,[81]*4,[6,30,54]),12:(24,[92,92,93,93],[6,32,58]),13:(26,[107]*4,[6,34,62])}
EXP=[1]*512;LOG=[0]*256
for i in range(1,512):
    x=EXP[i-1]<<1;EXP[i]=x^0x11d if x&256 else x
for i in range(255):LOG[EXP[i]]=i
mul=lambda a,b:EXP[LOG[a]+LOG[b]] if a and b else 0
def ecc(d,n):
    g=[1]
    for i in range(n):
        h=g+[0]
        for j,c in enumerate(g):h[j+1]^=mul(c,EXP[i])
        g=h
    r=list(d)+[0]*n
    for i in range(len(d)):
        f=r[i]
        for j in range(n+1):r[i+j]^=mul(g[j],f)
    return r[len(d):]
def bch(v,g,n):
    r=v<<n
    while r.bit_length()>n:r^=g<<(r.bit_length()-n-1)
    return v<<n|r
def matriz(b):
    for v,(ne,bl,al) in TAB.items():
        nc=8 if v<10 else 16
        if 4+nc+8*len(b)<=8*sum(bl):break
    else:raise ValueError("texto grande demais")
    s="0100"+format(len(b),f"0{nc}b")+"".join(format(c,"08b") for c in b);cap=8*sum(bl);s+="0"*min(4,cap-len(s));s+="0"*(-len(s)%8)
    d=[int(s[i:i+8],2) for i in range(0,len(s),8)];d+=[(236,17)[i%2] for i in range(cap//8-len(d))]
    bs=[];p=0
    for n in bl:bs.append(d[p:p+n]);p+=n
    es=[ecc(x,ne) for x in bs];cw=[x[i] for i in range(max(bl)) for x in bs if i<len(x)]+[x[i] for i in range(ne) for x in es]
    N=17+4*v;m=[[None]*N for _ in range(N)]
    for(r0,c0)in((0,0),(0,N-7),(N-7,0)):
        for r in range(-1,8):
            for c in range(-1,8):
                if 0<=r0+r<N and 0<=c0+c<N:m[r0+r][c0+c]=int(0<=r<7 and 0<=c<7 and max(abs(r-3),abs(c-3))!=2)
    for r in al:
        for c in al:
            if (r,c) in((6,6),(6,al[-1]),(al[-1],6)):continue
            for i in range(-2,3):
                for j in range(-2,3):m[r+i][c+j]=int(max(abs(i),abs(j))!=1)
    for i in range(8,N-8):m[6][i]=m[i][6]=int(i%2==0)
    f=bch(0b01000,0x537,10)^0x5412;bit=lambda i:f>>i&1
    for i in range(15):
        r=i if i<6 else i+1 if i<8 else N-15+i;m[r][8]=bit(i)
        c=N-1-i if i<8 else 7 if i==8 else 14-i;m[8][c]=bit(i)
    m[N-8][8]=1;w=bch(v,0x1f25,12)
    for i in range(18):m[i//3][N-11+i%3]=m[N-11+i%3][i//3]=w>>i&1
    bits=[c>>k&1 for c in cw for k in range(7,-1,-1)];k=0;c=N-1;sobe=True
    while c>0:
        if c==6:c-=1
        for r in(range(N-1,-1,-1) if sobe else range(N)):
            for q in(c,c-1):
                if m[r][q] is None:
                    m[r][q]=(bits[k] if k<len(bits) else 0)^((r+q)%2==0);k+=1
        sobe=not sobe;c-=2
    assert k-len(bits) in(0,3,4,7),k-len(bits)
    return v,f,w,m,[x+y for x,y in zip(bs,es)]
if __name__=="__main__":
    sys.path.insert(0,str(pathlib.Path(__file__).parent));import planner
    u=f"https://gabrielsales2905.github.io/planner/#u={planner.A['URL_PONTE']}&k={planner.A['CHAVE_APP']}"
    v,f,w,m,bl=matriz(u.encode());N=len(m)
    assert f==0b111011111000100 and all(not __import__('functools').reduce(lambda a,c:mul(a,EXP[i])^c,b,0) for b in bl for i in range(TAB[v][0]))
    if v==9:assert w==0x09A99
    d="".join(f"M{c+4} {r+4}h1v1h-1z" for r in range(N) for c in range(N) if m[r][c])
    pathlib.Path(sys.argv[1]).write_text(f'''<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Acesso ao Planner</title><style>body{{margin:0;height:100vh;background:#050706;color:#e8f2ec;font:18px Segoe UI,sans-serif;display:flex;align-items:center;justify-content:center;gap:48px}}svg{{height:min(92vh,560px);background:#fff;border-radius:12px}}h1{{color:#35c274;margin:0 0 12px}}p{{max-width:24ch;line-height:1.5;color:#a9bbb0}}</style><svg viewBox="0 0 {N+8} {N+8}" shape-rendering="crispEdges"><path d="{d}"/></svg><div><h1>Planner</h1><p>Aponte a câmera do Poco e abra no Chrome.</p><p>Este código é a chave do seu app. Não mostre nem mande para ninguém.</p></div></html>''',encoding="utf-8")
    print("QR versão",v,"tamanho",N,"texto",len(u))
