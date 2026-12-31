// Prepara a Pads nova: lê maga_animada_2.glb, reduz as malhas, junta por material e grava pads.bin + pads.json
// uso: node maga.mjs maga_animada_2.glb pasta-de-saida   (antes: npm install meshoptimizer)
import fs from 'fs';import {MeshoptSimplifier as S} from 'meshoptimizer';await S.ready;S.useExperimentalFeatures=true;
const [,,F,OUT]=process.argv;const b=fs.readFileSync(F),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),off=28+n;
const TT={5126:Float32Array,5123:Uint16Array,5125:Uint32Array,5121:Uint8Array},NC={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
const acc=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],T=TT[a.componentType],k=NC[a.type],sz=T.BYTES_PER_ELEMENT,st=v.byteStride||sz*k,o=off+(v.byteOffset||0)+(a.byteOffset||0),r=new T(a.count*k),d=new DataView(b.buffer,b.byteOffset);for(let q=0;q<a.count;q++)for(let c=0;c<k;c++){const p=o+q*st+c*sz;r[q*k+c]=T==Float32Array?d.getFloat32(p,1):sz==4?d.getUint32(p,1):sz==2?d.getUint16(p,1):d.getUint8(p)}return r};
// alvo de triângulos de cada malha (o resto fica com 45%)
const ALVO={Manto:24000,Corpo:9500,Cajado:5000,Botas:4200,Bolsa_Couro:2600,Manto_Painel:3200,Rosto:15000,Olhos:1400,Sobrancelhas:1500,Cilios:2200,Cabelo_Base:2200,Calca:5200,Cordao_Couro:2000,Couro_Detalhes:5200,Raizes_Cajado:1300,Costuras:2400,Fivelas:1500,Latao:2600,Renda_Prata:2600,Xale_Preto:2200,Cabelo_Cachos:+(process.env.CC||17000),Cabelo_Volume:+(process.env.CV||24000),Solado:2832,Brincos_Lua:900,Cristal_Cajado:192,Magia_Orbe:900,Magia_Teia:5000,Magia_Aranha:1500};
// lugar de cada textura no segundo atlas (2048): [x, y, largura, altura]
export const LUGAR={1:[1024,0,1024,1024],2:[0,1024,256,1024],3:[0,0,1024,1024],4:[256,1536,512,256],35:[256,1024,512,512]};
const pal=m=>[768+32+(m%16)*64,1024+32+(m>>4)*64];
const N=j.nodes,J=j.skins[0].joints,par={};N.forEach((x,i)=>(x.children||[]).forEach(c=>par[c]=i));
const wr=i=>{let p=[0,0,0];for(;i!=null;i=par[i])(N[i].translation||[0,0,0]).forEach((v,k)=>p[k]+=v);return p};
const grupos={corpo:[],det:[],cabelo:[],vidro:[],orbe:[],teia:[]};const qual=(m)=>m==0?'corpo':m==8||m==9?'cabelo':m==12||m==33?'vidro':m==38?'orbe':m==39||m==40?'teia':'det';
for(const m of j.meshes)for(const p of m.primitives){if(p.attributes.JOINTS_0==null)continue;const A=p.attributes,P=acc(A.POSITION),Nn=acc(A.NORMAL),U=A.TEXCOORD_0!=null?acc(A.TEXCOORD_0):null,C=A.COLOR_0!=null?acc(A.COLOR_0):null,ji=acc(A.JOINTS_0),jw=acc(A.WEIGHTS_0),c=P.length/3,mt=p.material,ix=Uint32Array.from(acc(p.indices));
  const k=5,at=new Float32Array(c*k);for(let i=0;i<c;i++){at.set(Nn.subarray(i*3,i*3+3),i*k);if(U){at[i*k+3]=U[i*2];at[i*k+4]=U[i*2+1]}}
  const cab=mt==8||mt==9,w=cab?[.15,.15,.15,.6,.6]:[.5,.5,.5,U?1.2:0,U?1.2:0];const t0=ix.length/3,al=Math.min(t0,ALVO[m.name]||Math.max(60,t0*.45|0));
  let r=ix,e=0;if(al<t0){[r,e]=S.simplifyWithAttributes(ix,P,3,at,k,w,null,al*3,1,cab?['Permissive']:[]);if(r.length>al*3*1.25)[r,e]=S.simplifyWithAttributes(ix,P,3,at,k,w,null,al*3,1,['Permissive'])}
  const al2=Math.max(40,al*.36|0);let r2=r;if(r.length/3>120)[r2]=S.simplifyWithAttributes(r,P,3,at,k,w,null,al2*3,1,['Permissive']);
  console.log(m.name,t0,'->',r.length/3,r2.length/3,'erro',e.toFixed(4));
  if(LUGAR[mt]&&U){const [x,y,ww,h]=LUGAR[mt];for(let i=0;i<c;i++){U[i*2]=(x+U[i*2]*ww)/2048;U[i*2+1]=(y+U[i*2+1]*h)/2048}}
  let UU=U;if(!U){const [x,y]=pal(mt);UU=new Float32Array(c*2);for(let i=0;i<c;i++){UU[i*2]=x/2048;UU[i*2+1]=y/2048}}
  grupos[qual(mt)].push({P,Nn,U:UU,C,ji,jw,r,r2})}
const partes=[],info={H:0,grupos:{}};let o=0;const put=a=>{const u=Buffer.from(a.buffer,a.byteOffset,a.byteLength);while(o%4){partes.push(Buffer.alloc(1));o++}const at=o;partes.push(u);o+=u.length;return at};
const mag=wr(J[J.findIndex(i=>N[i].name=='Magia')]);
for(const [g,L] of Object.entries(grupos)){const solto=g=='orbe'||g=='teia',P=[],Nn=[],U=[],C=[],I=[],W=[],X=[],X2=[];for(const m of L){const mp=new Map(),v=i=>{let q=mp.get(i);if(q==null){q=P.length/3;mp.set(i,q);for(let k=0;k<3;k++){P.push(m.P[i*3+k]-(solto?mag[k]:0));Nn.push(Math.round(m.Nn[i*3+k]*127));C.push(m.C?Math.round(Math.min(1,m.C[i*3+k])*255):255)}U.push(Math.round(m.U[i*2]*65535),Math.round(m.U[i*2+1]*65535));const w=[...m.jw.subarray(i*4,i*4+4)],s=w.reduce((a,b)=>a+b),q8=w.map(x=>Math.round(x/s*255));q8[w.indexOf(Math.max(...w))]+=255-q8.reduce((a,b)=>a+b);W.push(...q8);I.push(...m.ji.subarray(i*4,i*4+4))}return q};for(const i of m.r)X.push(v(i));for(const i of m.r2)X2.push(v(i))}
  const c=P.length/3,min=[1e9,1e9,1e9],max=[-1e9,-1e9,-1e9];P.forEach((v,i)=>{min[i%3]=Math.min(min[i%3],v);max[i%3]=Math.max(max[i%3],v)});if(c>65535)throw g;
  const G=info.grupos[g]={n:c,min,max,i:X.length,i2:X2.length,pos:put(Uint16Array.from(P,(v,i)=>Math.round((v-min[i%3])/(max[i%3]-min[i%3])*65535))),nor:put(Int8Array.from(Nn)),ix:put(Uint16Array.from(X)),ix2:put(Uint16Array.from(X2))};if(!solto){G.uv=put(Uint16Array.from(U));G.si=put(Uint8Array.from(I));G.sw=put(Uint8Array.from(W))}if(g=='cabelo')G.cor=put(Uint8Array.from(C));
  console.log(g,c,X.length/3,X2.length/3)}
// ossos e a corrida
info.ossos=J.map(i=>[N[i].name,J.indexOf(par[i]),...(par[i]==j.skins[0].skeleton||J.indexOf(par[i])<0?wr(i):N[i].translation||[0,0,0]).map(v=>+v.toFixed(5))]);
info.clipes={};
for(const a of j.animations){const ent=j.accessors[a.samplers[0].input],laco=a.name=='Correr'||a.name=='Andar',PQ=a.name=='Escudo_Manter'?2:1,F_=Math.floor((ent.count-1)/PQ)+(laco?0:1),q=new Int16Array(F_*J.length*4),t=new Int16Array(F_*J.length*3),fx={};for(let k=0;k<J.length*F_;k++)q[k*4+3]=32767;
  for(const c of a.channels){const s=a.samplers[c.sampler],k=J.indexOf(c.target.node),v=acc(s.output),p=c.target.path;
    if(k<0){const o=fx[N[c.target.node].name]??={passo:s.interpolation=='STEP'?1:0,d:Array.from({length:F_},()=>[0,0,0,0,0,0,1,1,1,1,0])};const at={translation:0,rotation:3,scale:7,weights:10}[p],n=v.length/ent.count;for(let f=0;f<F_;f++)for(let e=0;e<n;e++)o.d[f][at+e]=v[f*PQ*n+e];continue}
    const r=N[c.target.node].translation||[0,0,0];for(let f=0;f<F_;f++)if(p=='rotation')for(let e=0;e<4;e++)q[(k*F_+f)*4+e]=Math.round(v[f*PQ*4+e]*32767);else if(p=='translation')for(let e=0;e<3;e++){const d=v[f*PQ*3+e]-r[e];if(Math.abs(d)>1)throw 'desloc';t[(k*F_+f)*3+e]=Math.round(d*32767)}else if(N[c.target.node].name=='Magia')(info.mag??={})[a.name]=Array.from({length:F_},(_,f)=>+v[f*PQ*3].toFixed(3))}
  // o mesmo osso pode trocar o sinal do quaternion entre quadros: alinhar para a mistura
  for(let k=0;k<J.length;k++)for(let f=0;f<F_;f++){const o=(k*F_+f)*4;if(q[o+3]<0)for(let e=0;e<4;e++)q[o+e]*=-1}
  const C=info.clipes[a.name]={quadros:F_,dur:ent.max[0],q:put(q),t:put(t)};if(Object.keys(fx).length){C.fx={};for(const [n,o] of Object.entries(fx))C.fx[n]={passo:o.passo,d:put(Int16Array.from(o.d.flat(),v=>Math.round(v*8192)))}}}
// efeitos da esquiva: rastros, hélices, raios, faíscas, anéis e silhuetas
info.fx={};info.fxEm=N[N.findIndex(x=>x.name=='Efeitos')].translation;const feito={};
for(const x of N){if(x.mesh==null||!/^(Fx|Fantasma|Proj|Imp)_/.test(x.name))continue;const m=j.meshes[x.mesh],p=m.primitives[0],base=m.name.replace(/^(Fantasma_\w+)_\d$/,'$1');
  feito[base]??=(()=>{const P=acc(p.attributes.POSITION),r=4,g={n:P.length/3,e:r,pos:put(Int16Array.from(P,v=>Math.round(v/r*32767)))},X=acc(p.indices);g.i=X.length;g.ix=put(Uint16Array.from(X));if(p.attributes.COLOR_0!=null){const C=acc(p.attributes.COLOR_0);g.cor=put(Uint8Array.from(C,v=>Math.round(Math.max(0,Math.min(1,v))*255)))}if(p.targets)g.mo=put(Int16Array.from(acc(p.targets[0].POSITION),v=>Math.round(v/r*32767)));return g})();
  const mt=j.materials[p.material],k=mt.extensions?.KHR_materials_emissive_strength?.emissiveStrength||1;info.fx[x.name]={g:base,cor:mt.emissiveFactor.map(v=>+(v*k).toFixed(4)),alfa:mt.pbrMetallicRoughness.baseColorFactor[3],dupla:mt.doubleSided?1:0}}
info.fxGeo=feito;
fs.writeFileSync(OUT+'/pads.bin',Buffer.concat(partes));fs.writeFileSync(OUT+'/pads.json',JSON.stringify(info));console.log('bytes',o);
