# Desenha os cachos de flores do ipê-rosa e põe na imagem das árvores (colunas 0 e 1).
# uso: python3 ipe.py <arvores.webp base> <saida.webp>
import sys,numpy as np
from PIL import Image,ImageDraw,ImageFilter
R=np.random.default_rng(7);S=1024
def flower(d,x,y,r,ax,sq,l,hue):
    # flor de 5 pétalas onduladas, achatada conforme o lado da bola
    c0=np.array([[205,42,158],[222,74,184],[188,34,142],[234,112,200]][hue],float)
    def pt(a,q):
        u,v=np.cos(a)*q*sq,np.sin(a)*q;return (x+u*np.cos(ax)-v*np.sin(ax),y+u*np.sin(ax)+v*np.cos(ax))
    col=lambda k:tuple(int(v) for v in np.clip(c0*l*k+(np.array([255,170,245])*max(0,l*k-1)*.55),0,255))+(255,)
    a0=R.random()*6.28
    d.polygon([pt(a,r*.92) for a in np.linspace(0,6.28,20)],fill=col(.50))
    for i in range(5):
        a=a0+i*1.2566;pts=[pt(a-.2,r*.12)]
        for t in np.linspace(-.60,.60,9):pts.append(pt(a+t,r*(.98-.30*abs(t/.6)**2.2+.06*np.sin(t*22+i))))
        pts.append(pt(a+.2,r*.12));d.polygon(pts,fill=col(1.0+R.normal()*.09))
        d.line([pt(a,r*.2),pt(a,r*.8)],fill=col(.80),width=2)
    d.polygon([pt(a,r*.24) for a in np.linspace(0,6.28,12)],fill=col(.42));d.polygon([pt(a,r*.11) for a in np.linspace(0,6.28,8)],fill=(214,170,96,255))
def ball(im,cx,cy,rad,n,bright=1):
    d=ImageDraw.Draw(im);P=[]
    for i in range(n):
        z=1-(i+.5)/n*1.12;a=i*2.39996;q=np.sqrt(max(0,1-z*z));P.append((z,q*np.cos(a),q*np.sin(a)))
    for z,x,y in sorted(P):
        l=(.62+.34*max(0,z)+.30*max(-.6,-y))*bright;rr=rad*(.33 if n>30 else .40);k=rad*(.80+R.random()*.20)
        flower(d,cx+x*k,cy+y*k,rr*(.78+R.random()*.42),np.arctan2(y,x),max(.42,.35+.65*max(0,z)),l,R.integers(4))
one=Image.new('RGBA',(S,S),(0,0,0,0));ball(one,S/2,S/2,372,46)
many=Image.new('RGBA',(S,S),(0,0,0,0));L=[]
for i in range(34):
    a=i*2.39996;q=np.sqrt((i+.5)/34)*385;L.append((R.random()*.45+q/900,S/2+np.cos(a)*q,S/2+np.sin(a)*q))
for k,x,y in sorted(L,key=lambda v:-v[0]):ball(many,x,y,92+R.random()*20,16,.74+.42*(1-k))
A=np.asarray(Image.open(sys.argv[1]).convert('RGBA')).copy()
for i,t in enumerate((one,many)):
    t=t.resize((512,512),Image.LANCZOS);a=np.asarray(t).astype(float);al=a[...,3:]/255;bg=np.array([150,28,116.]);c=a[...,:3]*al+bg*(1-al);A[0:512,i*512:i*512+512]=np.concatenate([c,al*255],-1)
A[:512,1024:1536]=0;A[512:,1024:1536,:3]=np.clip(A[512:,1024:1536,:3]*np.array([1.75,1.55,1.40]),0,255);A[512:,:1024]=[90,70,55,255]
Image.fromarray(A,'RGBA').save(sys.argv[2],quality=82,alpha_quality=88,exact=True)
Image.alpha_composite(Image.new('RGBA',(2048,1024),(120,160,220,255)),Image.fromarray(A,'RGBA')).convert('RGB').resize((1400,700)).save('/tmp/ipe.png')
