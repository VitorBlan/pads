/*! Casca e arbustos: @dgreenheck/ez-tree
MIT License

Copyright (c) 2024 Daniel Greenheck

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
// ===== Árvores mágicas de Vitu (rosa, noturna roxa, das lanternas e azul encantada) e arbustos, com vento =====
// Tudo usa uma imagem só (modelo/arvores/arvores.webp): folha roxa, folha rosa, cacho roxo, arbusto; embaixo cacho rosa e branco.
// Os dados saem dos dois GLB por modelo/preparo/magicas.py. Tipo k: 0 rosa, 1 roxa, 2 lanternas, 3 azul (as duas com imagem própria, preparo/texturizadas.py).
/*ARVORES_DATA*/
// vértices compactados na placa de vídeo: posição em 16 bits, cor em 16 e normal em 8 (de 36 para 20 bytes)
const por4 = (T, a, f, w = 0) => { const n = a.length / 3, o = new T(n * 4); for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) o[i * 4 + j] = f(a[i * 3 + j]); o[i * 4 + 3] = w; } return o; };
const meia3 = (a, w) => new THREE.Float16BufferAttribute(por4(Uint16Array, a, THREE.DataUtils.toHalfFloat, w), 4), cor3 = a => meia3(a, 15360 /* 1 em 16 bits */), oito3 = a => new THREE.BufferAttribute(por4(Int8Array, a, v => Math.round(clamp(v, -1, 1) * 127)), 4, true);
class TreeGeo { // junta troncos e galhos em uma malha; tile = coluna da imagem
  constructor() { this.P = []; this.N = []; this.U = []; this.C = []; this.W = []; this.I = []; }
  v(p, n, u, v, c, w) { this.P.push(p.x, p.y, p.z); this.N.push(n.x, n.y, n.z); this.U.push(u, v); this.C.push(c, c, c); this.W.push(w); return this.W.length - 1; }
  // galho do arbusto: folha dobrada no meio, presa em p, crescendo na direção d
  card(p, d, up, L, Wd, tile, fold, droop, soft, seg = 1, c0 = .5, c1 = 1) { const s = d.clone().cross(up).normalize(), rows = []; for (let i = 0; i <= seg; i++) { const t = i / seg, q = p.clone().addScaledVector(d, L * t); q.y -= droop * L * t * t; const row = []; for (const k of fold ? [-1, 0, 1] : [-1, 1]) { const w = q.clone().addScaledVector(s, k * Wd / 2); w.y -= Math.abs(k) * fold * Wd; const n = soft(w); row.push(this.v(w, n, (tile + .5 + k * .49) / 4, (1 - t) * .495 + .002, lerp(c0, c1, t), t)); } rows.push(row); } for (let i = 0; i < seg; i++) for (let k = 0; k < rows[0].length - 1; k++) { const [a, b, c, e] = [rows[i][k], rows[i][k + 1], rows[i + 1][k], rows[i + 1][k + 1]]; this.I.push(a, b, c, b, e, c); } }
  done() { const g = new THREE.BufferGeometry(), A = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); g.setAttribute('position', meia3(this.P)); g.setAttribute('normal', oito3(this.N)); A('uv', this.U, 2); g.setAttribute('color', cor3(this.C)); A('sw', this.W, 1); A('em', this.W.map(() => 0), 1); g.setIndex(this.I); return g; }
}
function bushGeo(seed) { const G = new TreeGeo(), R = rng(seed); for (let i = 0; i < 9; i++) { const a = i * 2.4 + R(), el = .5 + R() * .8, l = .75 + R() * .5; G.card(new V3(Math.cos(a) * .1, -.08, Math.sin(a) * .1), new V3(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)), new V3(0, 1, 0), l, l * .8, 3, 0, .25, w => new V3(w.x * .7, 1, w.z * .7).normalize(), 1, .45, 1.05); } return G.done(); }
const MAGICAS = { nome: ['rosa', 'roxa', 'lanterna', 'azul'], raio: [3.3, 4.4, 3.2, 4.6], petala: [4.4, 5.4, 4.2, 0], tronco: [.80, .72, 1.5, 1.4] };
// cartões por nível: 0 bem perto (folha por folha), 1 perto, 2 longe, 3 e 4 perto e longe no modo Leve; [quantas folhas, tamanho, nível do tronco]
const MAG_Q = [[[5600, 1.25, 0], [620, .40, 1], [105, .80, 2], [330, .50, 1], [50, 1.10, 2]], [[5284, 1, 0], [760, .60, 1], [120, 1.25, 2], [260, 1.00, 1], [55, 1.80, 2]]];
// a das lanternas e a azul já vêm prontas em 4 níveis: bem perto, perto, longe e perto no Leve
function texGeo(k, q) {
  const m = MAGICAS.nome[k], T = ARVORES_DATA.tex[m], M = ARVORES_DATA.info[m], B = T.buf ??= abreBin(T.bin), L = M.lod[q == 4 ? 2 : q], n = L.p[1] / 3, lin = c => { c /= 255; return c < .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }, f = new Uint8Array(B, ...L.f), g = new THREE.BufferGeometry(), A = (m, v, z) => g.setAttribute(m, new THREE.BufferAttribute(v, z));
  g.setAttribute('position', meia3(Float32Array.from(new Int16Array(B, ...L.p), v => v / 2000))); g.setAttribute('normal', oito3(Float32Array.from(new Int8Array(B, ...L.n), v => v / 100))); A('uv', Float32Array.from(new Int16Array(B, ...L.t), (v, i) => v / 8000 + (i % 2 ? 0 : f[(i >> 1) * 3 + 2] * 100)), 2); g.setAttribute('color', cor3(Float32Array.from(new Uint8Array(B, ...L.c), lin))); A('sw', new Float32Array(n).map((_, i) => f[i * 3] / 100), 1); A('em', new Float32Array(n).map((_, i) => f[i * 3 + 1] / 100), 1); g.setIndex(new THREE.BufferAttribute(new Uint16Array(B, ...L.i), 1)); return g;
}
function magicGeo(k, q) {
  if (k > 1) return texGeo(k, q);
  const M = ARVORES_DATA.info[MAGICAS.nome[k]], B = ARVORES_DATA.buf ??= abreBin(ARVORES_DATA.bin), i16 = ([o, n]) => new Int16Array(B, o, n), u16 = ([o, n]) => new Uint16Array(B, o, n), u8 = ([o, n]) => new Uint8Array(B, o, n), lin = c => { c /= 255; return c < .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; };
  const [n, size, lv] = MAG_Q[k][q], W = M.lod[lv], wi = u16(W.i), nt = wi.length / 3, nv = nt * 3 + n * 4, P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), U = new Float32Array(nv * 2), S = new Float32Array(nv), E = new Float32Array(nv), I = new Uint32Array(nt * 3 + n * 6), a = new V3(), b = new V3(), c = new V3(), d = new V3(), [lo, hi] = M.caixa, mid = new V3((lo[0] + hi[0]) / 2, lerp(lo[1], hi[1], .3), (lo[2] + hi[2]) / 2);
  const wp = i16(W.p), wc = u8(W.c), we = u8(W.e); for (let t = 0; t < nt; t++) { const [p, r, s] = [a, b, c].map((v, j) => v.fromArray(wp, wi[t * 3 + j] * 3).divideScalar(2000)), leafy = we[t] == 250; d.crossVectors(r.clone().sub(p), s.clone().sub(p)); if (d.lengthSq() < 1e-14) d.set(0, 1, 0); d.normalize(); [p, r, s].forEach((v, j) => { const i = t * 3 + j; v.toArray(P, i * 3); d.toArray(N, i * 3); for (let h = 0; h < 3; h++) C[i * 3 + h] = lin(wc[t * 3 + h]) * (k && !we[t] ? 2 : 1); U.set([.375, .75], i * 2); S[i] = leafy ? .4 : 0; E[i] = leafy ? 0 : we[t] / 50; I[i] = i; }); }
  // folhas: de longe, menos cartões e maiores, cada um com o desenho de um cacho
  const cen = i16(M.cen), eu = i16(M.u), ev = i16(M.v), cor = u8(M.cor), tile = q ? M.cacho : M.folha, tx = tile % 4, ty = tile >> 2; for (let j = 0; j < n; j++) { const o = nt * 3 + j * 4; a.fromArray(cen, j * 3).divideScalar(2000); b.fromArray(eu, j * 3).divideScalar(8000); c.fromArray(ev, j * 3).divideScalar(8000); if (q) { b.setLength(size); c.setLength(size); } else { b.multiplyScalar(size); c.multiplyScalar(size); } const soft = a.clone().sub(mid).normalize(); d.crossVectors(b, c).normalize(); if (d.dot(soft) < 0) d.negate(); soft.y += .25; d.multiplyScalar(q ? .35 : .7).add(soft).normalize();
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([x, y], h) => { const i = o + h; P[i * 3] = a.x + b.x * x + c.x * y; P[i * 3 + 1] = a.y + b.y * x + c.y * y; P[i * 3 + 2] = a.z + b.z * x + c.z * y; d.toArray(N, i * 3); for (let g = 0; g < 3; g++) C[i * 3 + g] = lin(cor[j * 3 + g]) * (q ? 1.12 : 1); U.set([(tx + .5 + x * .495) / 4, (ty + .5 - y * .495) / 2], i * 2); S[i] = y > 0 ? 1 : .5; }); I.set([o + 2, o + 1, o, o + 2, o + 3, o + 1], nt * 3 + j * 6); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', meia3(P)); g.setAttribute('normal', oito3(N)); g.setAttribute('color', cor3(C)); for (const [m, v, z] of [['uv', U, 2], ['sw', S, 1], ['em', E, 1]]) g.setAttribute(m, new THREE.BufferAttribute(v, z)); g.setIndex(new THREE.BufferAttribute(nv < 65536 ? new Uint16Array(I) : I, 1)); return g;
}
// halo das luzes que o modelo tem nos galhos; sempre olha para a câmera
function magicGlow(k) {
  const L = ARVORES_DATA.info[MAGICAS.nome[k]].luz, P = [], Q = [], C = [], I = []; L.forEach(([x, y, z, r, ...c], i) => { for (const [u, v] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { P.push(x, y, z); Q.push(u, v, r); C.push(...c); } const o = i * 4; I.push(o + 2, o + 1, o, o + 2, o + 3, o + 1); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('gc', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
}
const magicGlowMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: windU, k: magK }, vertexShader: 'attribute vec3 q,gc;uniform float t,k;varying vec2 u;varying vec3 c;void main(){u=q.xy;vec4 w=instanceMatrix*vec4(position,1.),v=modelViewMatrix*w;float f=.8+.2*sin(t*1.7+w.x*3.+w.y*5.);c=gc*f*(.30+.45*k)*smoothstep(80.,35.,-v.z);v.xy+=q.xy*q.z*length(instanceMatrix[0].xyz);gl_Position=projectionMatrix*v;}', fragmentShader: 'varying vec2 u;varying vec3 c;void main(){float a=max(0.,1.-length(u));gl_FragColor=vec4(c*a*a*(1.+2.*a*a),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
// casca (u + 100) e pedra (u + 200) se repetem dentro da imagem das árvores com textura
const REPETE = `vec4 sampledDiffuseColor;{vec2 u=vMapUv,gx=dFdx(u),gy=dFdy(u);if(u.x>50.){bool st=u.x>150.;vec2 o=st?vec2(.7578125,.015625):vec2(.0078125,.015625),z=st?vec2(.234375,.46875):vec2(.234375,.96875);sampledDiffuseColor=textureGrad(map,o+fract(u)*z,gx*z,gy*z);}else sampledDiffuseColor=textureGrad(map,u,gx,gy);diffuseColor*=sampledDiffuseColor;}`;
function treeMat(world, nome) {
  const rep = !!nome;
  const t = new THREE.Texture(); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = LITE.on ? 1 : 4; createImageBitmap(new Blob([Uint8Array.from(atob(rep ? ARVORES_DATA.tex[nome].img : ARVORES_DATA.img), c => c.charCodeAt(0))], { type: 'image/webp' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }).then(b => { t.image = b; t.needsUpdate = true; });
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: .88, vertexColors: true, side: THREE.DoubleSide, alphaTest: .4 }); m.alphaToCoverage = !LITE.on; const wind = s => { s.uniforms.wt = windU; s.vertexShader = 'uniform float wt;attribute float sw,em;varying float vSw,vEm;varying vec3 vTp,vTn;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n/*bb*/').replace('#include <begin_vertex>', `#include <begin_vertex>\nvSw=sw;vEm=em;vTp=position;vTn=normal;\n#ifdef USE_INSTANCING\nfloat ph=instanceMatrix[3].x*.1+instanceMatrix[3].z*.13,gust=.6+.4*sin(wt*.37+ph*.5);float bw=max(position.y-1.,0.)*.011*gust;transformed.x+=sin(wt*1.1+ph)*bw;transformed.z+=cos(wt*.9+ph)*bw*.6;transformed+=vec3(sin(wt*2.3+position.y*2.1+ph),sin(wt*2.9+position.x*2.+position.z*1.7+ph)*1.3,cos(wt*2.1+position.y*1.7))*sw*.038*gust;\n#endif`); };
  m.onBeforeCompile = s => { wind(s); s.uniforms.amb = world.wU.amb; s.uniforms.magK = magK; s.uniforms.nT = { value: noiseTex };  s.fragmentShader = 'varying float vSw,vEm;varying vec3 vTp,vTn;uniform float amb,magK;uniform sampler2D nT;\n' + GLSL_BUMP + s.fragmentShader.replace('#include <map_fragment>', (rep ? REPETE : '#include <map_fragment>') + '\n{vec2 q=vMapUv*vec2(2048.,1024.);vec2 a=dFdx(q),b=dFdy(q);float l=max(0.,.5*log2(max(dot(a,a),dot(b,b))));diffuseColor.a*=1.+l*.50;}'.replace('vec2 q=vMapUv', rep ? 'vec2 q=min(vMapUv,2.)' : 'vec2 q=vMapUv')).replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;', 'float faceDirection=1.;').replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')).replace('#include <normal_fragment_maps>', LITE.on ? '' : `// casca em relevo (bump) e com partes lisas e ásperas; folhas um pouco enceradas
{float cf=1.-smoothstep(14.,34.,length(vViewPosition));if(vSw<.01&&vEm<.02){vec3 tn=normalize(vTn+vec3(0.,1e-4,0.)),tp=vTp*vec3(1.,.28,1.);float b1=tri(nT,tp*.55,tn),b2=tri(nT,tp*1.3,tn),lu=dot(diffuseColor.rgb,vec3(.3,.5,.2)),su=smoothstep(.12,.0,abs(b1-.5));normal=bumpH(normal,-vViewPosition,(b1*.075+b2*.022-su*.020+min(lu,.5)*.05)*cf);diffuseColor.rgb*=1.-(su*.30+(.5-b2)*.5)*cf;roughnessFactor=mix(.88,clamp(.98-b2*.5+su*.15,.4,1.),cf);}else if(vSw>.01)roughnessFactor=.62;}`).replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor*=.2;material.specularF90=.08;').replace('#include <opaque_fragment>', `{outgoingLight+=diffuseColor.rgb*(step(.01,vSw)*step(diffuseColor.g*1.02,max(diffuseColor.r,diffuseColor.b))*vec3(.70,.62,.80)*amb+vEm*(.55+.65*magK));}\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'arv' + rep; const d = m.userData.depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: .4, side: THREE.DoubleSide }); return m;
}
