// ===== Superfícies: ruído procedural, normal map e roughness =====
// transforma uma imagem de alturas (tons de cinza, repetível) em normal map
function normalFrom(tex, k = 3, opt = {}) {
  const s = tex.image, w = s.width, h = s.height, d = s.getContext('2d').getImageData(0, 0, w, h).data, at = (x, y) => d[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  return canvasTex(w, h, c => { const im = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const nx = (at(x - 1, y) - at(x + 1, y)) * k, ny = (at(x, y + 1) - at(x, y - 1)) * k, l = 1 / Math.hypot(nx, ny, 1), i = (y * w + x) * 4; im.data[i] = (nx * l * .5 + .5) * 255; im.data[i + 1] = (ny * l * .5 + .5) * 255; im.data[i + 2] = (l * .5 + .5) * 255; im.data[i + 3] = 255; } c.putImageData(im, 0, 0); }, { linear: true, repeat: opt.repeat || [1, 1] });
}
const noiseN = normalFrom(noiseTex, 5);
// trama do tecido e grão do couro
const weaveH = canvasTex(128, 128, (c, w, h) => { const im = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const over = (Math.floor(x / 8) + Math.floor(y / 8)) % 2, a = Math.abs(Math.sin((over ? x : y) / 8 * PI)), i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 70 + a * 120 + hash2(x, y) * 40; im.data[i + 3] = 255; } c.putImageData(im, 0, 0); }, { linear: true });
const leatherH = canvasTex(256, 256, (c, w, h) => { const R = rng(41), P = []; for (let i = 0; i < 420; i++) P.push([R() * w, R() * h]); const G = {}; P.forEach(p => { const k = (p[0] >> 4) + '_' + (p[1] >> 4); (G[k] ??= []).push(p); }); const im = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let a = 1e9, b = 1e9; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) for (const p of G[(((x >> 4) + i + 16) % 16) + '_' + (((y >> 4) + j + 16) % 16)] || []) { let dx = Math.abs(p[0] - x), dy = Math.abs(p[1] - y); dx = Math.min(dx, w - dx); dy = Math.min(dy, h - dy); const d = dx * dx + dy * dy; if (d < a) { b = a; a = d; } else if (d < b) b = d; } const v = clamp((Math.sqrt(b) - Math.sqrt(a)) / 5), k = (y * w + x) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = 60 + smooth(0, .8, v) * 170; im.data[k + 3] = 255; } c.putImageData(im, 0, 0); }, { linear: true });
const weaveN = r => normalFrom(weaveH, 1.6, { repeat: r }), leatherN = r => normalFrom(leatherH, 1.5, { repeat: r });
// roughness (verde) e metal (azul) tirados do bordado: fio de ouro liso e metálico, pano fosco
function goldMaps(tex) {
  const s = tex.image, w = s.width >> 1, h = s.height >> 1; return canvasTex(w, h, c => { c.drawImage(s, 0, 0, w, h); const im = c.getImageData(0, 0, w, h), d = im.data; for (let i = 0; i < d.length; i += 4) { const g = clamp((d[i] - d[i + 2] - 20) / 70) * clamp((d[i + 1] - 90) / 50), n = hash2(i, i >> 9); d[i] = 0; d[i + 1] = lerp(215, 105 + n * 50, g); d[i + 2] = g * 120; } c.putImageData(im, 0, 0); }, { linear: true });
}
// ruído fbm calculado na placa de vídeo (sem imagem, não se repete)
const LITE = { on: false }; // o modo Leve usa menos camadas de ruído
const GLSL_NOISE = `
float pHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float pNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(pHash(i),pHash(i+vec2(1,0)),f.x),mix(pHash(i+vec2(0,1)),pHash(i+vec2(1,1)),f.x),f.y);}
float pFbm(vec2 p){float a=.5,s=0.;for(int i=0;i<FB;i++){s+=a*pNoise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
vec3 surfN=vec3(0.);float surfR=1.,bmpH=0.;
`;
// bump mapping: a altura (em metros) calculada no próprio desenho inclina a luz, sem precisar de imagem nem de mais polígonos
const GLSL_BUMP = `
vec3 bumpH(vec3 N,vec3 P,float h){vec3 sx=dFdx(P),sy=dFdy(P);float k=1./max(length(sx)+length(sy),1e-6);sx*=k;sy*=k;vec2 dh=clamp(vec2(dFdx(h),dFdy(h))*k,-.9,.9);vec3 r1=cross(sy,N),r2=cross(N,sx);float det=dot(sx,r1);vec3 v=abs(det)*N-sign(det)*(dh.x*r1+dh.y*r2);float l=dot(v,v);return l>1e-9?v/sqrt(l):N;}
float tri(sampler2D m,vec3 p,vec3 n){vec3 w=n*n;w/=max(w.x+w.y+w.z,1e-4);return texture2D(m,p.zy).r*w.x+texture2D(m,p.xz).r*w.y+texture2D(m,p.xy).r*w.z;}
`;
// aplica surfN (inclinação no mundo) e surfR (rugosidade) dentro do material padrão
const surfHook = f => f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*surfR,.06,1.);').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal+mat3(viewMatrix)*surfN);' + (LITE.on ? '' : '\nnormal=bumpH(normal,-vViewPosition,bmpH);'));
