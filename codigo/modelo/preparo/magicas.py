# Transforma as duas árvores mágicas de Vitu (GLB) em dados leves para o jogo.
# Cada folha do modelo (5 pontas na roxa, um losango na rosa) vira um cartão com o desenho da folha; o tronco é simplificado em 3 níveis.
# uso: python3 magicas.py <roxa.glb> <rosa.glb> <arvores.webp antigo> <pasta de saida>   (precisa de numpy, scipy, pillow, node + meshoptimizer)
import sys,json,subprocess,os,numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
from glb import G
roxa,rosa,atlas,out=sys.argv[1:5];here=os.path.dirname(os.path.abspath(__file__));R=np.random.default_rng(5)
srgb=lambda c:np.where(c<.0031308,c*12.92,1.055*np.maximum(c,1e-9)**(1/2.4)-.055)
def mesh(g,name):
    n=next(n for n in g.j['nodes'] if n['name']==name);p=g.j['meshes'][n['mesh']]['primitives'][0];I=g.acc(p['indices']).reshape(-1,3).astype(int);return g.acc(p['attributes']['POSITION'])[I],g.acc(p['attributes']['COLOR_0'])[I][:,0,:3]
def comps(T):
    U,w=np.unique(np.round(T.reshape(-1,3),4),axis=0,return_inverse=True);I=w.reshape(-1,3);n=len(U)
    k,l=connected_components(coo_matrix((np.ones(len(I)*2),(np.r_[I[:,0],I[:,1]],np.r_[I[:,1],I[:,2]])),(n,n)));return U,I,l[I[:,0]]
def leaves(T,C,k):
    _,_,l=comps(T);order=np.argsort(l,kind='stable');cnt=np.bincount(l);q=[]
    first=np.full(len(cnt),1<<30);np.minimum.at(first,l,np.arange(len(l)))
    by=np.split(order,np.cumsum(cnt)[:-1]);q=[by[c] for c in np.argsort(first) if cnt[c]==2]
    # losango: a = base, c = ponta, b e d = lados
    L=[(T[t[0]][0],T[t[0]][1],T[t[0]][2],T[t[1]][2],np.maximum(C[t[0]],C[t[1]])) for t in q]
    O=[];loc=[]
    # na roxa há folhas de 5, 4 e 3 pontas em sequência: uma folha nova começa quando a base pula de lugar
    B=np.array([p[0] for p in L]);jump=np.r_[np.linalg.norm(np.diff(B,axis=0),axis=1)>.13,True];i=0;run=k;cuts=[]
    while i<len(L):
        j=np.where(jump[i:i+k])[0];m=(j[0]+1) if len(j) else run;run=m if m>2 else run;cuts.append((i,i+m));i+=m
    for i,e in cuts:
        if e-i<min(k,3):continue
        g=L[i:e];P=np.array([[p[0],p[1],p[2],p[3]] for p in g]);base=P[:,0].mean(0);tips=P[:,2]-base
        X=P.reshape(-1,3);cen=X.mean(0);u,s,v=np.linalg.svd(X-cen);nn=v[2]
        d=tips.sum(0);d-=nn*(d@nn);d/=np.linalg.norm(d)+1e-9;sd=np.cross(d,nn);S=max(np.linalg.norm(tips,axis=1))
        ang=np.arctan2(tips@sd,tips@d)
        if (ang[-1]<ang[0]) if k>1 else ((P[0,1]-P[0,0])@sd>0):sd,nn=-sd,-nn # todas as folhas viradas para o mesmo lado
        if len(g)==k:loc.append(np.stack([(P-base)@sd,(P-base)@d],-1)/S)
        O.append((base,sd*S,d*S,nn,np.mean([p[4] for p in g],0),s[2]/s[0]))
    print('folhas',len(O),'maior',max(np.linalg.norm(o[2]) for o in O).round(2),'achatamento',np.median([o[5] for o in O]),'espalhamento da base',np.median(np.std(np.array(loc)[:,:,0],axis=1)))
    return O,np.median(np.array(loc),0)
def simp(T,C,targets):
    U,I,_=comps(T);cen=cKDTree(T.mean(1));res=[]
    inp=json.dumps({'P':U.ravel().tolist(),'I':I.ravel().tolist(),'t':targets});r=json.loads(subprocess.run(['node',here+'/simplifica.mjs'],input=inp,capture_output=True,text=True,check=True).stdout)
    for J in r:
        J=np.array(J).reshape(-1,3);u,w=np.unique(J,return_inverse=True);V=U[u];J=w.reshape(-1,3);_,k=cen.query(V[J].mean(1),k=4);res.append((V,J,C[k].mean(1)));print(' madeira',len(T),'->',len(J))
    return res
# ---- desenhos: folha inteira e cacho de folhas
def draw(loc,S,scale,org,rot=0,l=1.,im=None):
    im=im or Image.new('LA',(S,S),(235,0));d=ImageDraw.Draw(im);c,s=np.cos(rot),np.sin(rot)
    f=lambda p:(org[0]+(p[0]*c-p[1]*s)*scale,org[1]-(p[0]*s+p[1]*c)*scale)
    for i in np.argsort(-np.abs(np.arange(len(loc))-(len(loc)-1)/2)):
        a,b,t,e=loc[i]; ln=np.linalg.norm(t-a)
        d.polygon([f(a),f(b),f(t)],fill=(int(255*l),255));d.polygon([f(a),f(t),f(e)],fill=(int(212*l),255));d.line([f(a),f(t)],fill=(int(178*l),255),width=max(2,int(scale*.018)))
    return im
def cluster(loc,n):
    S=1024;im=Image.new('LA',(S,S),(150,0))
    for i in range(n):
        t=1-(i+.5)/n;q=np.sqrt(t)*S*.33;a=i*2.39996+R.random()*.5;q-=S*.085;x,y=S/2+np.cos(a)*q,S/2+np.sin(a)*q;draw(loc,S,S*(.185 if n>30 else .20),(x,y),-a-np.pi/2+R.normal()*.35,(.62+.38*(1-t))*(.86+.14*R.random()),im)
    return im
A=np.asarray(Image.open(atlas).convert('RGBA')).copy();keep=A[:512,1536:].copy();A[:]=255;A[:512,1536:]=keep
info={};blob=b''
def put(a,t):
    global blob
    a=np.ascontiguousarray(a.astype(t));blob+=b'\0'*(-len(blob)%4);o=len(blob);blob+=a.tobytes();return [o,int(a.size)]
for name,f,K,wood,emis,tile,esc,(tw,ncl) in [('rosa',rosa,1,['Madeira'],[('Seiva',.55),('Petalas',1.0)],(1,4),1.9,((4200,1100,190),70)),('roxa',roxa,5,['Tronco'],[('PoeiraMagica',1.5),('Orbes',2.3)],(0,2),1.7,((5200,1300,200),36))]:
    g=G(f);T,C=mesh(g,'Copa');O,loc=leaves(T,C,K);info[name]=I={'esc':esc}
    lo=loc.reshape(-1,2).min(0)-.03;hi=loc.reshape(-1,2).max(0)+.03;sc=1000/max(hi-lo);im=draw(loc,1024,sc,(512-(lo[0]+hi[0])/2*sc,512+(lo[1]+hi[1])/2*sc));hf=(hi-lo)/2*1.02;b=[512-hf[0]*sc,512-hf[1]*sc,512+hf[0]*sc,512+hf[1]*sc];im=im.crop([round(q) for q in b]).resize((512,512),Image.LANCZOS) # recorte justo
    mid=(lo+hi)/2;I['folha']=tile[0];I['cacho']=tile[1]
    for t,m in ((tile[0],im),(tile[1],cluster(loc,ncl).resize((512,512),Image.LANCZOS))):
        m=np.asarray(m);y,x=divmod(t,4);A[y*512:y*512+512,x*512:x*512+512]=np.stack([m[...,0]]*3+[m[...,1]],-1);A[y*512:y*512+4,x*512:x*512+512,3]=0;A[y*512+508:y*512+512,x*512:x*512+512,3]=0;A[y*512:y*512+512,x*512:x*512+4,3]=0;A[y*512:y*512+512,x*512+508:x*512+512,3]=0
    # cartão = centro, eixo u, eixo v, normal (tudo já na escala do jogo)
    cen=np.array([o[0]+o[1]*mid[0]+o[2]*mid[1] for o in O])*esc;u=np.array([o[1]*hf[0] for o in O])*esc;v=np.array([o[2]*hf[1] for o in O])*esc;col=np.array([o[4] for o in O])
    p=R.permutation(len(O));I['n']=len(O);I['cen']=put(cen[p]*2000,'<i2');I['u']=put(u[p]*8000,'<i2');I['v']=put(v[p]*8000,'<i2');I['cor']=put(srgb(col[p])*255+.5,'u1');I['caixa']=[cen.min(0).round(2).tolist(),cen.max(0).round(2).tolist()]
    # miolo da copa: a rosa tem almofadas por baixo das folhas, a roxa tem uma casca interna escura
    _,_,l=comps(T);cnt=np.bincount(l);parts=[(T[cnt[l]>2],C[cnt[l]>2])] if name=='rosa' else [mesh(g,'CopaInterna')]
    core=simp(*parts[0],[2400,900,300] if name=='rosa' else [460,300,120]);W=mesh(g,wood[0]);wd=simp(*W,tw);I['lod']=[]
    for k in range(3):
        V=[];J=[];c=[];e=[]
        def add(m,em):
            J.append(m[1]+sum(map(len,V)));V.append(m[0]);c.append(m[2]);e.append(np.full(len(m[1]),em*50))
        add(wd[k],0);add(core[k],5) # 0,1 = miolo, balança junto com as folhas
        if k<2:
            for nm,em in emis:
                if k and nm=='PoeiraMagica':continue
                t,cc=mesh(g,nm);add(simp(t,cc,[len(t)//(3 if nm!='Petalas' else 1)>>k])[0],em)
        V=np.concatenate(V)*esc;J=np.concatenate(J);I['lod'].append({'p':put(V*2000,'<i2'),'i':put(J,'<u2'),'c':put(srgb(np.concatenate(c))*255+.5,'u1'),'e':put(np.concatenate(e),'u1')});print(name,'nivel',k,len(J))
    # brilho em volta das luzes
    if name=='roxa':
        L=[]
        for nm,s,cc in (('Orbes',3.6,(1,.12,.05)),('PoeiraMagica',3.4,(.75,.06,.85))):
            t,_=mesh(g,nm);_,_,l=comps(t)
            for q in range(l.max()+1):
                x=t[l==q].reshape(-1,3);L.append([*(x.mean(0)*esc),np.ptp(x[:,0])/2*esc*s,*cc])
        I['luz']=np.round(L,3).tolist()
    else:
        t,_=mesh(g,'Petalas');_,_,l=comps(t);I['luz']=[[*np.round(t[l==q].reshape(-1,3).mean(0)*esc,3).tolist(),.22,1,.12,.28] for q in range(l.max()+1)]
Image.fromarray(A,'RGBA').save(out+'/arvores.webp',quality=82,alpha_quality=90,exact=True);open(out+'/magicas.bin','wb').write(blob);json.dump(info,open(out+'/magicas.json','w'),separators=(',',':'));print('bytes',len(blob),os.path.getsize(out+'/arvores.webp'))
Image.alpha_composite(Image.new('RGBA',(2048,1024),(90,120,160,255)),Image.fromarray(A,'RGBA')).convert('RGB').resize((1400,700)).save('/tmp/atlas.png')
