# Prepara os animais do jogo.
#  lobo: malha, esqueleto e movimentos do "Fur Loop" (CC0, github.com/offbyone1/fur-loop, base de Quaternius)
#  urso: corpo novo, esculpido aqui com formas suaves sobre o mesmo esqueleto e movimentos
# uso: python3 animais.py <pasta fur-loop> <pasta de saída>
import sys,os,io;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from glb import *
from PIL import Image
from skimage.measure import marching_cubes
import fast_simplification as fs
src,out=sys.argv[1:3];d=src+'/animals/wolf/';g=G(d+'wolf.glb');N=g.j['nodes'];sk=g.j['skins'][0];J=sk['joints'];W,par=world(g);names=[N[j]['name'] for j in J];ix={n:i for i,n in enumerate(names)};B={n:W[j][:3,3] for n,j in zip(names,J)}
blob=bytearray();info={}
def put(a):
    while len(blob)%4: blob.append(0)
    o=len(blob);b=np.ascontiguousarray(a).tobytes();blob.extend(b);return [o,a.size]
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# ---- esqueleto e movimentos ----
order=[];
def visit(i):
    if i in J: order.append(J.index(i))
    for c in N[i].get('children',[]):visit(c)
root=[i for i in range(len(N)) if i not in par][0];visit(root)
bones=[]
for k in range(len(J)):
    n=N[J[k]];p=par.get(J[k]);pi=J.index(p) if p in J else -1
    m=W[J[k]] if pi<0 else np.linalg.inv(W[p])@W[J[k]]
    bones.append([names[k],pi])
    bones[-1]+=[[round(float(x),5) for x in m[:3,3]]]
    # quaternion
    R=m[:3,:3];R=R/np.linalg.norm(R,axis=0);t=np.trace(R)
    q=np.zeros(4);
    K=np.array([[R[0,0]-R[1,1]-R[2,2],0,0,0],[R[0,1]+R[1,0],R[1,1]-R[0,0]-R[2,2],0,0],[R[0,2]+R[2,0],R[1,2]+R[2,1],R[2,2]-R[0,0]-R[1,1],0],[R[2,1]-R[1,2],R[0,2]-R[2,0],R[1,0]-R[0,1],t]])/3
    w,v=np.linalg.eigh(K);q=v[:,3];bones[-1]+=[[round(float(x),6) for x in q]]
info['bones']=bones;clips={}
def pose(a,t):
    P={}
    for c in a['channels']:
        s=a['samplers'][c['sampler']];T=g.acc(s['input']).ravel();V=g.acc(s['output']);k=np.clip(np.searchsorted(T,t)-1,0,len(T)-1);k2=min(k+1,len(T)-1);f=0 if k2==k else np.clip((t-T[k])/(T[k2]-T[k]),0,1)
        if s['interpolation']=='STEP': v=V[k2 if f>.999 else k]
        else:
            x,y=V[k],V[k2]
            if c['target']['path']=='rotation' and x@y<0:y=-y
            v=x*(1-f)+y*f
            if c['target']['path']=='rotation':v=v/np.linalg.norm(v)
        P.setdefault(c['target']['node'],{})[c['target']['path']]=v
    return P
def quat(R):
    R=R/np.linalg.norm(R,axis=0);t=np.trace(R);K=np.array([[R[0,0]-R[1,1]-R[2,2],0,0,0],[R[0,1]+R[1,0],R[1,1]-R[0,0]-R[2,2],0,0],[R[0,2]+R[2,0],R[1,2]+R[2,1],R[2,2]-R[0,0]-R[1,1],0],[R[2,1]-R[1,2],R[0,2]-R[2,0],R[1,0]-R[0,1],t]])/3
    return np.linalg.eigh(K)[1][:,3]
for a in g.j['animations']:
    if a['name'] not in('Idle','Walk','Gallop','Eating'):continue
    end=max(float(g.acc(s['input'])[-1,0]) for s in a['samplers']);fps=24 if end<2 else 12;n=round(end*fps)+1;Q=np.zeros((n,len(J),4));T=np.zeros((n,len(J),3))
    for f in range(n):
        Wp,_=world(g,pose(a,end*f/(n-1)))
        for k,j in enumerate(J):
            p=par.get(j);m=Wp[j] if p not in J else np.linalg.inv(Wp[p])@Wp[j];Q[f,k]=quat(m[:3,:3]);T[f,k]=m[:3,3]
            if f and Q[f,k]@Q[f-1,k]<0:Q[f,k]*=-1
    mov=[k for k in range(len(J)) if np.ptp(T[:,k],axis=0).max()>1e-3 or np.abs(T[:,k]-bones[k][2]).max()>2e-3]
    clips[a['name']]={'n':n,'d':round(end,4),'q':put((Q*32767).round().astype('<i2')),'mov':mov,'t':put(T[:,mov].astype('<f4'))}
    print(a['name'],n,len(mov))
info['clips']=clips
def mesh(P,Nr,I,JI,WI,C,uv=None):
    o={'p':put(P.astype('<f4')),'n':put((Nr*127).round().astype('i1')),'i':put(I.astype('<u2')),'j':put(JI.astype('u1')),'w':put(WI.astype('u1')),'c':put((np.clip(C,0,1)*255).round().astype('u1'))}
    if uv is not None:o['uv']=put((np.clip(uv,0,1)*65535).round().astype('<u2'))
    return o
def norm8(Wt):
    r=np.floor(Wt*255);r[np.arange(len(r)),Wt.argmax(1)]+=255-r.sum(1);return r
EX=[]
# ---- lobo ---- (cor: rgb = tom; a = comprimento do pelo)
pr=g.j['meshes'][0]['primitives'][0]['attributes'];P=g.acc(pr['POSITION']).astype(float);Nr=g.acc(pr['NORMAL']);uv=g.acc(pr['TEXCOORD_0']);JI=g.acc(pr['JOINTS_0']);Wt=g.acc(pr['WEIGHTS_0']).astype(float);Wt/=Wt.sum(1,keepdims=True);I=g.acc(g.j['meshes'][0]['primitives'][0]['indices']).ravel()
x,y,z=P.T;L=.55+.45*sm(.30,.62,y);L*=1-.9*sm(.72,.84,z);L=np.where(y<.33,.30*sm(.03,.3,y)+.06,L);L=np.where((z<-.42)&(y>.3),.95*sm(-1.0,-.9,z)+.05,L);L=np.where((z>.35)&(z<.62)&(y>.4),L*.95,L);ear=(y>.86);L=np.where(ear,.12,L)
tri=P[I.reshape(-1,3)]
def ray(o,d):
    o=np.array(o,float);d=np.array(d,float);d/=np.linalg.norm(d);a,b,c=tri[:,0],tri[:,1],tri[:,2];e1,e2=b-a,c-a;h=np.cross(d,e2);det=(e1*h).sum(1);det=np.where(np.abs(det)<1e-12,1e-12,det);q=o-a;u=(q*h).sum(1)/det;r=np.cross(q,e1);v=(r@d)/det;t=(e2*r).sum(1)/det;ok=(u>=0)&(v>=0)&(u+v<=1)&(t>1e-5);return o+d*t[ok].min()
E0=[]
for s in(-1,1):
    e=ray((s*.16,.822,.86),(-s*.13,-.018,-.10));print('olho lobo',e);E0.append(e);o_=np.array([s*.6,.12,.55]);o_/=np.linalg.norm(o_);L=L*(sm(.010,.040,np.linalg.norm(P-e,axis=1))*.97+.03)
    for rr_,of,col in((.0125,-.0055,(.02,.02,.02)),(.0090,-.0005,(1,0,1))):
        V=[];F_=[];n1,n2=10,7
        for a_ in np.linspace(0,np.pi,n2):
            for b_ in np.linspace(0,2*np.pi,n1,endpoint=False):V.append([np.sin(a_)*np.cos(b_),np.cos(a_),np.sin(a_)*np.sin(b_)])
        for i_ in range(n2-1):
            for k_ in range(n1):p_,q_=i_*n1+k_,i_*n1+(k_+1)%n1;F_+=[p_,q_,p_+n1,q_,q_+n1,p_+n1]
        V=np.array(V);EX.append((V*rr_+e+o_*of,V,np.array(F_),col))
C=np.c_[np.ones((len(P),3)),np.clip(L,0,1)]
for v_,n_,f_,c_ in EX:
    I=np.r_[I,f_+len(P)];P=np.r_[P,v_];Nr=np.r_[Nr,n_];uv=np.r_[uv,np.full((len(v_),2),.02)];JI=np.r_[JI,np.tile([ix['Head'],0,0,0],(len(v_),1))];Wt=np.r_[Wt,np.tile([1.,0,0,0],(len(v_),1))];C=np.r_[C,np.tile(list(c_)+[0],(len(v_),1))]
info['lobo']=mesh(P,Nr,I,JI,norm8(Wt),C,uv);print('lobo',len(P),len(I)//3)
for f,nm in(('wolf-black.png','lobo-cor.webp'),('wolf-normal.png','lobo-normal.webp')):Image.open(d+f).convert('RGB').resize((1024 if 'cor' in nm else 768,)*2,Image.LANCZOS).save(f'{out}/{nm}',quality=80)
# ---- urso ----
prims=[] # (osso(s) , função distância)
def cap(b,a,c,ra,rc,s=(1,1,1),mir=False):
    a,c=np.array(a,float),np.array(c,float);s=np.array(s,float)
    def f(p):
        q=(p-a)/s;e=(c-a)/s;t=np.clip((q@e)/max(e@e,1e-9),0,1);return (np.linalg.norm(q-t[...,None]*e,axis=-1)-(ra+(rc-ra)*t))*s.min()
    prims.append((b,f))
    if mir:
        m=np.array([-1,1,1]);b2=b.replace('.L','.R') if isinstance(b,str) else b;prims.append((b2,lambda p,f=f:f(p*m)))
S='spine'
HK=1.24;H0=np.array([0,.70,.60]) # cabeça maior que a do lobo
def hp(x,y,z):v=np.array([x,y,z],float);return tuple(H0+(v-H0)*HK)
def hcap(a,c,ra,rc,s=(1,1,1),mir=False):cap('Head',hp(*a),hp(*c),ra*HK,rc*HK,s,mir)
cap(S,(0,.545,-.19),(0,.555,-.08),.205,.215,(1.04,1.0,1));cap(S,(0,.49,-.05),(0,.485,.14),.232,.235,(1.02,1,1));cap(S,(0,.52,.16),(0,.54,.30),.220,.200,(1.02,1.08,1))
cap(S,(0,.72,.12),(0,.725,.27),.095,.115,(1.3,1,1));cap(S,(0,.61,.30),(0,.69,.56),.195,.160,(1.04,1.02,1));cap(S,(0,.56,.38),(0,.63,.56),.125,.105)
hcap((0,.735,.635),(0,.737,.685),.112,.098,(1.14,1,1));hcap((.066,.690,.635),(.048,.692,.715),.070,.052,mir=True)
hcap((0,.722,.74),(0,.708,.865),.060,.042,(1.12,1,1));hcap((.036,.780,.715),(.032,.768,.742),.028,.022,mir=True)
hcap((.100,.828,.610),(.106,.846,.606),.036,.036,(1,1,.55),mir=True)
cap('FrontUpperLeg.L',(.125,.55,.29),(.150,.40,.285),.142,.112,(.85,1,1.12),mir=True);cap('FrontLowerLeg.L',(.150,.39,.29),(.142,.11,.355),.100,.072,mir=True)
cap('FF.L',(.142,.050,.36),(.142,.038,.425),.064,.050,(1.18,.80,1),mir=True)
for t,zz in((-.050,.445),(-.017,.462),(.018,.462),(.051,.446)):cap('FF.L',(.142+t,.028,zz),(.142+t,.026,zz+.012),.025,.022,mir=True)
cap('BackLeg.L',(.110,.53,-.20),(.150,.40,-.15),.175,.145,(.86,1,1.05),mir=True);cap('BackUpperLeg.L',(.150,.40,-.15),(.145,.235,-.33),.130,.082,mir=True);cap('BackLowerLeg.L',(.145,.24,-.345),(.142,.09,-.36),.080,.066,mir=True)
cap('FFB.L',(.142,.048,-.375),(.142,.036,-.285),.060,.050,(1.18,.80,1),mir=True)
for t,zz in((-.047,-.27),(-.016,-.255),(.017,-.255),(.048,-.27)):cap('FFB.L',(.142+t,.028,zz),(.142+t,.026,zz+.012),.024,.021,mir=True)
cap('Tail1',(0,.60,-.37),(0,.55,-.42),.05,.035)
def D(p):return np.stack([f(p) for _,f in prims],0)
def sd(p,k=.030):
    q=D(p);m=q.min(0);return m-k*np.log(np.exp(-(q-m)/k).sum(0))+k*.0
def grad(f,P,e=.003):
    g_=np.stack([f(P+np.eye(3)[i]*e)-f(P-np.eye(3)[i]*e) for i in range(3)],1);return g_/np.linalg.norm(g_,axis=1,keepdims=True)
def build(f,lo,hi,h,tris):
    ax=[np.arange(l,u,h) for l,u in zip(lo,hi)];X=np.stack(np.meshgrid(*ax,indexing='ij'),-1);V=np.concatenate([f(s) for s in X]).reshape(X.shape[:3]) if 0 else np.stack([f(s) for s in X])
    P,F,_,_=marching_cubes(V,0,spacing=(h,)*3);P=P+np.array(lo);P,F=fs.simplify(P.astype('f4'),F.astype('i4'),target_count=tris);P=P.astype(float)
    for _ in range(3):P-=grad(f,P)*f(P)[:,None]
    n=grad(f,P);a,b,c=P[F[:,0]],P[F[:,1]],P[F[:,2]]
    if (np.einsum('ij,ij->i',np.cross(b-a,c-a),n[F[:,0]])>0).mean()<.5:F=F[:,::-1]
    return P,n,F
sdf=lambda p:sd(p)+.0
P,n,F=build(sdf,(-.40,-.09,-.54),(.40,1.02,1.06),.0125,7600);sol=P[:,1]<.004;P[sol,1]=.002;n[sol]=[0,-1,0];print('urso',len(P),len(F))
# pesos
q=D(P);m=q.min(0);w=np.exp(-(q-m)/.028);WB=np.zeros((len(P),len(J)));sp=[('Back',-.227),('Torso',-.045),('Torso2',.15),('Torso3',.301),('Neck1',.404),('Neck2',.48),('Neck3',.56)]
z=P[:,2];sw=np.zeros((len(P),len(sp)));zz=np.array([s[1] for s in sp]);t=np.clip(np.interp(z,zz,np.arange(len(sp))),0,len(sp)-1);k0=np.floor(t).astype(int);f=t-k0;sw[np.arange(len(P)),k0]=1-f;sw[np.arange(len(P)),np.minimum(k0+1,len(sp)-1)]+=f
for (b,_),wi in zip(prims,w):
    if b==S:
        for c,(nm,_) in enumerate(sp):WB[:,ix[nm]]+=wi*sw[:,c]
    else:WB[:,ix[b]]+=wi
# suaviza os pesos pela malha
E=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);E=np.concatenate([E,E[:,::-1]]);deg=np.bincount(E[:,0],minlength=len(P))[:,None]
WB/=WB.sum(1,keepdims=True)
for _ in range(5):
    s=np.zeros_like(WB);np.add.at(s,E[:,0],WB[E[:,1]]);WB=.4*WB+.6*s/deg
# tom e comprimento do pelo
x,y,z=P.T;hh=sm(.52,.60,z);zo=z*(1-hh)+(H0[2]+(z-H0[2])/HK)*hh;yo=y*(1-hh)+(H0[1]+(y-H0[1])/HK)*hh;xo=x*(1-hh)+x/HK*hh;L=np.ones(len(P))*.85;x,y,z=xo,yo,zo;L=np.where(y>.6,.95,L);L*=1-.85*sm(.60,.74,z);leg=1-sm(.12,.42,y);L*=1-.6*leg;L=np.where((y<.06),np.minimum(L,.15),L);L=np.where((z>.35)&(z<.60)&(y>.45),1.0,L);nose=sm(.885,.897,z)*sm(.698,.710,y);L*=1-sm(.80,.86,z)*.8;ear=np.abs(x)>.085;L=np.where(ear&(y>.8),.3,L)
base=np.ones((len(P),3))*[1,1,1.];mz=sm(.735,.80,z)[:,None];base=base*(1-mz)+np.array([1.15,1.25,1.25])*.8*mz;dk=(1-sm(.10,.34,y))[:,None]*(z<.6)[:,None];base=base*(1-dk*.62);base*=(1+.35*sm(.66,.78,y)*(z<.45))[:,None]
L=np.where(nose>.2,.05,L);base=base*(1-.8*nose[:,None]);eyeD=np.linalg.norm(np.c_[np.abs(xo)-.052,yo-.765,zo-.755],axis=1);L*=sm(.012,.045,eyeD)*.97+.03;base=base*(1-.55*(1-sm(.014,.030,eyeD)))[:,None];und=((n[:,1]<-.75)&(y<.05));L=np.where(und,0,L);base=np.where((n[:,1]<-.55)[:,None]&(y<.06)[:,None],np.array([.13,.085,.07]),base)
parts=[[P,n,F,WB,np.c_[base*.7,L]]]
def rigid(P,F,bone,col,n=None):
    P=np.array(P,float);F=np.array(F)
    if n is None:
        n=np.zeros_like(P);a,b,c=P[F[:,0]],P[F[:,1]],P[F[:,2]];fn=np.cross(b-a,c-a)
        for i in range(3):np.add.at(n,F[:,i],fn)
        n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
    w=np.zeros((len(P),len(J)+1));w[:,bone]=1;parts.append([P,n,F,w,np.tile(list(col)+[0],(len(P),1)).astype(float)])
def horn(a,b,r,bone,col,bend=(0,0,0),ns=6,nr=5):
    a,b,bend=map(lambda v:np.array(v,float),(a,b,bend));dr=(b-a)/np.linalg.norm(b-a);u=np.cross(dr,[1,0.01,0]);u/=np.linalg.norm(u);v=np.cross(dr,u);V=[];F=[]
    for i in range(nr+1):
        t=i/nr;c=a+(b-a)*t+bend*np.sin(t*np.pi)*1.;rr=r*(1-t)**.75+1e-4
        for k in range(ns):A=k/ns*2*np.pi;V.append(c+(u*np.cos(A)+v*np.sin(A))*rr)
    for i in range(nr):
        for k in range(ns):p,q=i*ns+k,i*ns+(k+1)%ns;F+=[[p,q,p+ns],[q,q+ns,p+ns]]
    F=np.array(F);V=np.array(V);fn=np.cross(V[F[0,1]]-V[F[0,0]],V[F[0,2]]-V[F[0,0]])
    if fn@(V[F[0,0]]-a)<0:F=F[:,::-1]
    rigid(V,F,bone,col)
JAW=len(J);hd=ix['Head'];ivory=(.80,.72,.55);claw=(.42,.35,.27)
# mandíbula com osso próprio
jw=[];sv=prims;prims=jw;cap('x',hp(0,.668,.665),hp(0,.655,.825),.052*HK,.032*HK,(1.12,.8,1));cap('x',hp(0,.650,.70),hp(0,.648,.80),.040*HK,.028*HK,(1.2,.8,1))
jf=lambda p:np.maximum(sd(p,.012),p[...,1]-(.690-.05*(p[...,2]-.66)));jp,jn,jF=build(lambda p:sd(p,.012),(-.12,.54,.56),(.12,.76,.95),.009,620);prims=sv
# achata em cima: vira a parte de dentro da boca
top=H0[1]+(.680-.09*((H0[2]+(jp[:,2]-H0[2])/HK)-.66)-H0[1])*HK;ins=jp[:,1]>top-.004;jp[:,1]=np.minimum(jp[:,1],top);jn[ins]=[0,1,0];w=np.zeros((len(jp),len(J)+1));w[:,JAW]=1;c=np.tile([.62,.62,.62,.16],(len(jp),1));c[ins]=[.32,.05,.05,0];parts.append([jp,jn,jF,w,c])
def hhorn(a,b,r,*k,**q):horn(hp(*a),hp(*b),r*HK,*k,**q)
for s in(-1,1):
    hhorn((s*.026,.690,.862),(s*.027,.640,.868),.0085,hd,ivory);hhorn((s*.024,.668,.835),(s*.025,.712,.842),.0075,JAW,ivory)
    for i in range(4):hhorn((s*(.036+.004*i),.690,.835-.022*i),(s*(.036+.004*i),.672,.835-.022*i),.006,hd,ivory,nr=2,ns=5);hhorn((s*(.027+.003*i),.664,.812-.022*i),(s*(.028+.003*i),.684,.812-.022*i),.005,JAW,ivory,nr=2,ns=5)
    for i in(0,1):hhorn((s*(.007+.012*i),.690,.880-.004*i),(s*(.007+.012*i),.676,.882-.004*i),.005,hd,ivory,nr=2,ns=5)
    for bn,zs,xs,l in(('FF',(.470,.488,.488,.472),(-.045,-.015,.017,.047),.062),('FFB',(-.245,-.229,-.229,-.245),(-.042,-.014,.016,.044),.036)):
        for zz_,t in zip(zs,xs):horn((s*(.142+t),.036,zz_-.012),(s*(.142+t),.006,zz_+l*.8),.0095,ix[bn+('.L' if s>0 else '.R')],claw,(0,.012,0))
# olhos: tom 1,0,1 = brilha
def ball(c,r,bone,col,n1=10,n2=7):
    V=[[np.sin(a)*np.cos(b),np.cos(a),np.sin(a)*np.sin(b)] for a in np.linspace(0,np.pi,n2) for b in np.linspace(0,2*np.pi,n1,endpoint=False)];V=np.array(V);F=[]
    for i in range(n2-1):
        for k in range(n1):p,q=i*n1+k,i*n1+(k+1)%n1;F+=[[p,q,p+n1],[q,q+n1,p+n1]]
    rigid(V*r+c,np.array(F),bone,col,V)
def surf(o,d,f=sdf):
    o=np.array(o,float);d=np.array(d,float);d/=np.linalg.norm(d)
    for _ in range(200):
        q=f(o[None])[0]
        if q<1e-4:break
        o=o+d*q
    return o
for s in(-1,1):
    e=surf(hp(s*.20,.790,.86),(-s*.148,-.025,-.105));print('olho',e);k=e-H0;out_=np.array([s*.6,.1,.6]);out_/=np.linalg.norm(out_)
    ball(e-out_*.007,.0165,hd,(.02,.02,.02));ball(e-out_*.0005,.0118,hd,(1,0,1))
ball(hp(0,.712,.893),.030,hd,(.05,.045,.045),14,9);parts[-1][0][:]=(parts[-1][0]-hp(0,.712,.893))*[1.25,.85,.8]+hp(0,.712,.893)
for s in(-1,1):ball(hp(s*.012,.707,.911),.0075,hd,(.005,.005,.005),8,5)
off=0;AP=[];AN=[];AF=[];AW=[];AC=[]
for p,nn,f,w,c in parts:
    if w.shape[1]==len(J):w=np.c_[w,np.zeros(len(w))]
    AP.append(p);AN.append(nn);AF.append(f+off);AW.append(w);AC.append(c);off+=len(p)
P,n,F,WB,C=map(np.concatenate,(AP,AN,AF,AW,AC));o=np.argsort(-WB,1)[:,:4];ww=np.take_along_axis(WB,o,1);ww/=ww.sum(1,keepdims=True);assert len(P)<65536
info['urso']=mesh(P,n,F.ravel(),np.where(ww>0,o,0),norm8(ww),C);info['mandibula']=list(hp(0,.695,.655));info['cabeca']=[float(v) for v in B['Head']]
json.dump(info,open(out+'/animais.json','w'),separators=(',',':'));open(out+'/animais.bin','wb').write(blob);print(len(P),len(F),len(blob))
