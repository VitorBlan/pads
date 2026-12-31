# Texturas da Pads nova: corpo (2048) e um segundo atlas com rosto, ombro, capa, olhos, bolsa e as cores lisas.
# uso: python3 -I maga_tex.py maga_correndo.glb pasta-de-saida
import json,struct,io,sys
import numpy as np
from PIL import Image
b=open(sys.argv[1],'rb').read();O=sys.argv[2];n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);off=28+n
LUGAR={1:(1024,0,1024,1024),2:(0,1024,256,1024),3:(0,0,1024,1024),4:(256,1536,512,256),35:(256,1024,512,512)}
def img(t):
    v=j['bufferViews'][j['images'][j['textures'][t['index']]['source']]['bufferView']];o=off+v.get('byteOffset',0);return Image.open(io.BytesIO(b[o:o+v['byteLength']]))
def red(i,s): return i.resize(s,Image.LANCZOS)
srgb=lambda c:tuple(int(round(255*(12.92*x if x<=.0031308 else 1.055*x**(1/2.4)-.055))) for x in np.clip(c,0,1))
M=j['materials'];P=lambda m:m['pbrMetallicRoughness']
c=M[0];sv=lambda i,f,q:i.convert('RGB').save(O+'/'+f,'WEBP',quality=q,method=6)
sv(red(img(P(c)['baseColorTexture']),(2048,2048)),'corpo-cor.webp',82);sv(red(img(P(c)['metallicRoughnessTexture']),(1024,1024)),'corpo-orm.webp',80);sv(red(img(c['normalTexture']),(2048,2048)),'corpo-normal.webp',80);sv(red(img(c['emissiveTexture']),(512,512)),'corpo-luz.webp',80)
A={k:Image.new('RGB',(2048,2048),v) for k,v in dict(cor=(20,18,20),orm=(255,200,0),normal=(128,128,255),luz=(0,0,0)).items()}
for m,(x,y,w,h) in LUGAR.items():
    t=M[m];p=P(t);A['cor'].paste(red(img(p['baseColorTexture']).convert('RGB'),(w,h)),(x,y))
    if 'metallicRoughnessTexture' in p:
        o=np.array(red(img(p['metallicRoughnessTexture']).convert('RGB'),(w,h))).astype(float);o[...,1]*=p.get('roughnessFactor',1);o[...,2]*=p.get('metallicFactor',1)
        if 'occlusionTexture' not in t:o[...,0]=255
        A['orm'].paste(Image.fromarray(o.astype('u1')),(x,y))
    else:A['orm'].paste((255,int(255*p.get('roughnessFactor',1)*(.35 if m==4 else 1)),int(255*p.get('metallicFactor',1))),(x,y,x+w,y+h))
    if 'normalTexture' in t:A['normal'].paste(red(img(t['normalTexture']).convert('RGB'),(w,h)),(x,y))
    if 'emissiveTexture' in t:A['luz'].paste(red(img(t['emissiveTexture']).convert('RGB'),(w,h)),(x,y))
for i,m in enumerate(M):
    if 'baseColorTexture' in P(m):continue
    x,y=768+(i%16)*64,1024+(i>>4)*64;r=(x,y,x+64,y+64);p=P(m);A['cor'].paste(srgb(p['baseColorFactor'][:3]),r);A['orm'].paste((255,int(255*p.get('roughnessFactor',1)),int(255*p.get('metallicFactor',1))),r)
    if m.get('emissiveFactor'):A['luz'].paste(srgb(m['emissiveFactor']),r)
sv(A['cor'],'det-cor.webp',86);sv(red(A['orm'],(1024,1024)),'det-orm.webp',86);sv(A['normal'],'det-normal.webp',80);sv(red(A['luz'],(1024,1024)),'det-luz.webp',84)
h=img(P(M[8])['baseColorTexture']).convert('RGBA');h=np.array(h.resize((1024,1024),Image.LANCZOS));Image.fromarray(h).save(O+'/cabelo.webp','WEBP',quality=80,alpha_quality=90,method=6,exact=True)
sv(red(img(M[8]['normalTexture']),(512,512)),'cabelo-normal.webp',78)
print(M[8].get('alphaCutoff'),P(M[4]),P(M[35]),P(M[3]),M[0]['normalTexture'],[x.get('normalTexture',{}).get('scale') for x in M])
