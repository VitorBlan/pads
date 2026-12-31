# Transforma as árvores de Vitu que têm texturas (das lanternas e azul encantada) em 4 níveis de detalhe e uma imagem só.
# uso: python3 texturizadas.py lanterna|azul <arvore.glb> <pasta de saida>   (numpy, scipy, pillow, node + meshoptimizer)
import sys,io,json,os,subprocess,numpy as np
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from glb import G
nome,src,out=sys.argv[1:4];here=os.path.dirname(os.path.abspath(__file__));R=np.random.default_rng(3);ESC=1.6;SUAVE=('Folhagem','FolhagemLuz','Flores','Plantas','PlantasLuz','Vagalumes','Correntes');g=G(src)
srgb=lambda c:np.where(c<.0031308,c*12.92,1.055*np.maximum(c,1e-9)**(1/2.4)-.055)
def part(n):
    p=g.j['meshes'][next(x for x in g.j['nodes'] if x['name']==n)['mesh']]['primitives'][0];a=p['attributes']
    V,N=g.acc(a['POSITION']).astype(float),g.acc(a['NORMAL']).astype(float)
    if n in SUAVE: # normal média em cada ponto: junta vértices repetidos e o arquivo encolhe
        _,w=np.unique(np.round(V,4),axis=0,return_inverse=True);w=w.ravel();S=np.zeros((w.max()+1,3));np.add.at(S,w,N);S=S[w];l=np.linalg.norm(S,axis=1,keepdims=True);N=np.where(l>.3,S/np.maximum(l,1e-9),N)
    return [V,N,g.acc(a['TEXCOORD_0']).astype(float) if 'TEXCOORD_0' in a else np.zeros((len(V),2)),g.acc(a['COLOR_0'])[:,:3].astype(float),g.acc(p['indices']).reshape(-1,3).astype(int)]
def comps(m):
    _,w=np.unique(np.round(m[0],4),axis=0,return_inverse=True);T=w.ravel()[m[4]];n=T.max()+1
    return connected_components(coo_matrix((np.ones(len(T)*2),(np.r_[T[:,0],T[:,1]],np.r_[T[:,1],T[:,2]])),(n,n)))[1][T[:,0]]
def simp(m,ts):
    r=json.loads(subprocess.run(['node',here+'/simplifica.mjs'],input=json.dumps({'P':m[0].ravel().tolist(),'I':m[4].ravel().tolist(),'t':ts,'A':np.c_[m[1],m[2]].ravel().tolist()}),capture_output=True,text=True,check=True).stdout)
    return [[*m[:4],np.array(j,int).reshape(-1,3)] for j in r]
def pick(m,frac,scale):
    # guarda uma parte das peças soltas (ramos, flores, folhas) e aumenta cada uma em volta do próprio centro
    l=comps(m);ids=np.unique(l);keep=R.permutation(ids)[:max(1,round(len(ids)*frac))];V=[[],[],[],[],[]];n=0
    for c in keep:
        J=m[4][l==c];u,w=np.unique(J,return_inverse=True);p=m[0][u];q=p.mean(0);V[0].append(q+(p-q)*scale)
        for i in(1,2,3):V[i].append(m[i][u])
        V[4].append(w.reshape(-1,3)+n);n+=len(u)
    return [np.concatenate(v) for v in V]
# ---- imagem: casca (512x1024) | ramos (1024x1024) | pedra (512) sobre vidro (256) ou asas (480x256) e branco
IM={im['name'].rstrip('4'):Image.open(io.BytesIO(g.img(i))).convert('RGBA') for i,im in enumerate(g.j['images'])};A=np.full((1024,2048,4),255,'u1')
def wrap(im,w,h): # borda repetida de 16 pixels, para a emenda não aparecer
    a=np.asarray(im.resize((w-32,h-32),Image.LANCZOS).convert('RGBA'));return np.pad(a,((16,16),(16,16),(0,0)),'wrap')
def bleed(im): # cor também na parte transparente, para não aparecer borda clara
    f=np.asarray(im).astype(float);al=f[...,3:]/255;base=(f[...,:3]*al).sum((0,1))/al.sum();return np.concatenate([f[...,:3]*al+base*(1-al),f[...,3:]],-1).round().astype('u1')
A[:,:512]=wrap(IM['casca'],512,1024);A[:512,1536:]=wrap(IM['pedra'],512,512);A[...,3][:,:512]=255;A[:,512:1536]=bleed(IM['folhas'])
ex=IM['vidro'].resize((256,256)) if nome=='lanterna' else Image.fromarray(bleed(IM['asas'].resize((480,256),Image.LANCZOS)),'RGBA');A[512:768,1536:1536+ex.width]=np.asarray(ex)
WH=(1920/2048,900/1024)
def uv(n,m):
    u=m[2]
    if n in('Tronco','Pedras'):return u
    if n.startswith('Folhagem'):return np.c_[.25+u[:,0]*.5,u[:,1]]
    if n=='Vidros':return np.c_[(1540+u[:,0]*248)/2048,(516+u[:,1]*248)/1024]
    if n=='Borboletas':return np.c_[(1538+u[:,0]*476)/2048,(514+u[:,1]*252)/1024]
    return np.tile(WH,(len(u),1))
if nome=='lanterna':
    P={n:part(n) for n in('Correntes','Flores','Folhagem','Lanternas','Pedras','Plantas','Tronco','Vidros')};FL=dict(Folhagem=1.,Flores=.8,Plantas=.5);EM=dict(Vidros=1.3)
else:
    P={n:part(n) for n in('Borboletas','Cristal','Folhagem','FolhagemLuz','Pedras','Plantas','PlantasLuz','Tronco','Vagalumes')};FL=dict(Folhagem=1.,FolhagemLuz=1.,Plantas=.4,Borboletas=2.5,Vagalumes=2.5);EM=dict(Borboletas=.85,Cristal=.8,Folhagem=.18,FolhagemLuz=.65,Pedras=.06,Plantas=.2,PlantasLuz=.8,Tronco=.08,Vagalumes=2.5)
for n,m in P.items():
    m[2]=uv(n,m)
    if nome=='azul' and n not in('Borboletas','Vagalumes'):m[3]=np.minimum(m[3]*[1.25,1.08,.70],1) # a cor do jogo puxa para o azul; isto devolve o verde-azulado do modelo
T,S,F,L=(P[n] for n in('Tronco','Pedras','Folhagem','Plantas'))
if nome=='lanterna':
    P['Vidros'][3][:]=1;F[3]=np.minimum(F[3],1);vi=P['Vidros'];tr=simp(T,[7000,1000,170,700]);st=simp(S,[1100,160,30,110]);co=simp(P['Correntes'],[1300,150]);la=simp(P['Lanternas'],[1500,240,40,160])
    lod=[[('Tronco',tr[0]),('Pedras',st[0]),('Correntes',co[0]),('Lanternas',la[0]),('Vidros',vi),('Folhagem',F),('Flores',P['Flores']),('Plantas',L)],
     [('Tronco',tr[1]),('Pedras',st[1]),('Correntes',co[1]),('Lanternas',la[1]),('Vidros',vi),('Folhagem',pick(F,.17,2.1)),('Flores',pick(P['Flores'],.16,1.9)),('Plantas',pick(L,.12,1.9))],
     [('Tronco',tr[2]),('Pedras',st[2]),('Vidros',vi),('Folhagem',pick(F,.028,4.6)),('Flores',pick(P['Flores'],.03,3.6))],
     [('Tronco',tr[3]),('Pedras',st[3]),('Lanternas',la[3]),('Vidros',vi),('Folhagem',pick(F,.085,2.9)),('Flores',pick(P['Flores'],.08,2.5)),('Plantas',pick(L,.05,2.4))]]
else:
    tr=simp(T,[5500,900,160,650]);st=simp(S,[1500,200,40,130]);lu=simp(P['PlantasLuz'],[2600,420,150]);FZ,B,V,Cr=(P[n] for n in('FolhagemLuz','Borboletas','Vagalumes','Cristal'))
    lod=[[('Tronco',tr[0]),('Pedras',st[0]),('PlantasLuz',lu[0]),('Cristal',Cr),('Folhagem',pick(F,.52,1.3)),('FolhagemLuz',pick(FZ,.6,1.25)),('Plantas',pick(L,.2,1.3)),('Borboletas',B),('Vagalumes',pick(V,.12,1.5))],
     [('Tronco',tr[1]),('Pedras',st[1]),('PlantasLuz',lu[1]),('Cristal',Cr),('Folhagem',pick(F,.052,3.1)),('FolhagemLuz',pick(FZ,.09,2.6)),('Plantas',pick(L,.02,2.4)),('Borboletas',pick(B,.6,1.3)),('Vagalumes',pick(V,.03,2.2))],
     [('Tronco',tr[2]),('Pedras',st[2]),('Folhagem',pick(F,.0105,6)),('FolhagemLuz',pick(FZ,.014,5)),('Borboletas',pick(B,.2,2.2))],
     [('Tronco',tr[3]),('Pedras',st[3]),('PlantasLuz',lu[2]),('Cristal',Cr),('Folhagem',pick(F,.05,3.1)),('FolhagemLuz',pick(FZ,.06,2.8)),('Borboletas',pick(B,.4,1.5))]]
blob=b''
def put(a,t):
    global blob
    a=np.ascontiguousarray(a.astype(t));blob+=b'\0'*(-len(blob)%4);o=len(blob);blob+=a.tobytes();return [o,int(a.size)]
F=P['Folhagem'][0];lo,hi=F.min(0),F.max(0);mid=(lo+hi)/2;mid[1]=lo[1]+(hi[1]-lo[1])*.3;info={'esc':ESC,'lod':[]}
for k,L in enumerate(lod):
    V=[];K=[];n=0;sz={}
    for nm,m in L:
        u,w=np.unique(m[4],return_inverse=True);p,nn,t,c=(m[i][u] for i in range(4));sz[nm]=len(m[4])
        if nm in('Folhagem','FolhagemLuz','Flores'): # normal da copa inteira, para o ramo não ficar manchado de luz
            s=(p-mid);s/=np.linalg.norm(s,axis=1,keepdims=True)+1e-9;s[:,1]+=.25;nn=np.where((nn*s).sum(1,keepdims=True)<0,-nn,nn)*(.8 if nm=='Flores' else .45)+s
        nn=nn/(np.linalg.norm(nn,axis=1,keepdims=True)+1e-9)
        # f = quanto balança, quanto brilha, textura que se repete (1 casca, 2 pedra; ver REPETE em 034-arvores.js)
        fl=np.tile([FL.get(nm,0)*100,EM.get(nm,0)*100,{'Tronco':1,'Pedras':2}.get(nm,0)],(len(u),1))
        V.append(np.round(np.c_[p*ESC*2000,nn*100,t*8000,srgb(np.clip(c,0,1))*255,fl]).astype(int));K.append(w.reshape(-1,3)+n);n+=len(u)
    V,w=np.unique(np.concatenate(V),axis=0,return_inverse=True);J=w.ravel()[np.concatenate(K)];assert len(V)<65536 and abs(V[:,:3]).max()<32768 and abs(V[:,6:8]).max()<32768
    info['lod'].append({'p':put(V[:,:3],'<i2'),'t':put(V[:,6:8],'<i2'),'n':put(V[:,3:6],'i1'),'c':put(V[:,8:11],'u1'),'f':put(V[:,11:],'u1'),'i':put(J,'<u2')});print('nivel',k,len(J),'triangulos',n,'->',len(V),'vertices',sz)
def cen(m):l=comps(m);return np.array([m[0][m[4][l==c]].reshape(-1,3).mean(0) for c in np.unique(l)])*ESC
if nome=='lanterna':info['luz']=[[*c.round(3).tolist(),.95,.8,.33,.055] for c in cen(vi)]
else:info['luz']=[[*c.round(3).tolist(),r,*q] for m,r,q in((np.array([[1.09,.30,.55]])*ESC,1.7,(.02,.42,.55)),(cen(part('HalosBorboletas')),.42,(.34,.32,.08)),(cen(pick(P['Vagalumes'],.03,1)),.17,(.14,.62,.70))) for c in m]
Image.fromarray(A,'RGBA').save(out+'/'+nome+'.webp',quality=82,alpha_quality=88,exact=True);open(out+'/'+nome+'.bin','wb').write(blob);json.dump(info,open(out+'/'+nome+'.json','w'),separators=(',',':'));print('bytes',len(blob),os.path.getsize(out+'/'+nome+'.webp'))
