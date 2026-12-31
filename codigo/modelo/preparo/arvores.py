# Junta galhos e cascas em uma imagem só (atlas). Origem: @dgreenheck/ez-tree 1.1.0 (MIT); cascas de texturecan e Poly Haven (CC0).
# uso: python3 arvores.py <pasta ez-tree/src/lib/assets> <saida.webp>
import sys,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
src,out=sys.argv[1:3];A=np.zeros((1024,2048,4),'f4')
def leaf(f,x,sat,gain,box=None):
    im=Image.open(f'{src}/leaves/{f}').convert('RGBA')
    if box:im=im.crop(box)
    im=im.resize((512,512),Image.LANCZOS);a=np.asarray(im).astype('f4')/255;al=a[...,3:];c=a[...,:3]*al
    # espalha a cor para fora do recorte, para não aparecer borda clara
    acc=c.copy();w=al.copy()
    for r in(2,5,12,30,80):
        k=lambda m:gaussian_filter(m,(r,r,0))
        g=1/(4**np.log2(r));acc+=k(c)*g;w+=k(al)*g
    c=acc/np.maximum(w,1e-6);l=(c@[.3,.59,.11])[...,None];c=np.clip((l+(c-l)*sat)*np.array(gain),0,1);al=al.copy();al[:4]=0;al[:,:4]=0;al[:,-4:]=0
    A[0:512,x*512:x*512+512]=np.concatenate([c,al],-1)
leaf('pine_color.png',0,.62,(.52,.62,.57),(90,0,930,1024));leaf('aspen_color.png',1,.92,(.80,.62,.52),(220,0,820,900));leaf('oak_color.png',2,.62,(.60,.60,.50),(130,0,900,960));leaf('ash_color.png',3,.60,(.52,.56,.48),(150,0,900,1024))
for i,(f,g,s) in enumerate((('pine',(.72,.74,.78),.62),('birch',(.92,.90,.86),.8),('oak',(.80,.78,.74),.8))):
    c=np.asarray(Image.open(f'{src}/bark/{f}_color_1k.jpg').convert('RGB').resize((512,512),Image.LANCZOS)).astype('f4')/255;l=(c@[.3,.59,.11])[...,None];c=(l+(c-l)*s)*np.array(g);A[512:,i*512:i*512+512]=np.concatenate([np.clip(c,0,1),np.ones((512,512,1))],-1)
A[512:,1536:]=[.2,.2,.12,1];Image.fromarray((A*255+.5).astype('u1'),'RGBA').save(out,quality=78,alpha_quality=85,exact=True)
