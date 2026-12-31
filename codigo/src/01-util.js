// ===== Utilidades =====
// Proteção contra pixel inválido: em algumas placas de vídeo uma conta impossível (0/0, raiz de negativo) vira NaN, e o brilho (bloom) espalha
// esse único pixel em blocos pretos pela tela. O teste olha os bits do número, porque o compilador da placa pode apagar um teste comum.
const GLSL_RUIM = 'bool ruim(vec3 v){uvec3 b=floatBitsToUint(v)&uvec3(0x7f800000u);return b.x==0x7f800000u||b.y==0x7f800000u||b.z==0x7f800000u;}\n', LUZ_MAX = '64.';
{
  const C = THREE.ShaderChunk, fim = `{highp vec4 qc=gl_FragColor;uvec4 qb=floatBitsToUint(qc)&uvec4(0x7f800000u);if(qb.x==0x7f800000u||qb.y==0x7f800000u||qb.z==0x7f800000u||qb.w==0x7f800000u)qc=vec4(0.,0.,0.,1.);gl_FragColor=vec4(clamp(qc.rgb,0.,${LUZ_MAX}),clamp(qc.a,0.,1.));}\n`;
  C.common += '\n' + GLSL_RUIM; C.tonemapping_fragment = fim + C.tonemapping_fragment; C.normal_fragment_begin += '\nif(ruim(normal)){normal=vec3(0.,0.,1.);nonPerturbedNormal=normal;}\n';
}
const V3 = THREE.Vector3, PI = Math.PI, TAU = PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const gauss = (x, y, cx, cy, sx, sy) => Math.exp(-(((x - cx) / sx) ** 2) - (((y - cy) / sy) ** 2));
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hash2 = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(hash2(xi, yi), hash2(xi + 1, yi), u), lerp(hash2(xi, yi + 1), hash2(xi + 1, yi + 1), u), v) * 2 - 1;
}
function fbm(x, y, o = 4) { let a = .5, s = 0; for (let i = 0; i < o; i++) { s += a * noise2(x, y); x = x * 2.03 + 17.1; y = y * 2.03 - 9.7; a *= .5; } return s; }
function canvasTex(w, h, draw, opt = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = opt.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 8;
  if (opt.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...opt.repeat); }
  return t;
}
function catmull(p0, p1, p2, p3, t) { const t2 = t * t, t3 = t2 * t; return .5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3); }
// amostra uma lista de linhas de números com interpolação suave
function sampleRows(rows, t, out = []) {
  const n = rows.length - 1, f = clamp(t) * n, i = Math.min(n - 1, Math.floor(f)), k = f - i;
  const a = rows[Math.max(0, i - 1)], b = rows[i], c = rows[i + 1], d = rows[Math.min(n, i + 2)];
  for (let j = 0; j < b.length; j++) out[j] = catmull(a[j], b[j], c[j], d[j], k);
  return out;
}
function gridGeo(nu, nv, fn) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array((nu + 1) * (nv + 1) * 3), uv = new Float32Array((nu + 1) * (nv + 1) * 2), idx = [], p = new V3();
  for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, k++) {
    fn(i / nu, j / nv, p); pos[k * 3] = p.x; pos[k * 3 + 1] = p.y; pos[k * 3 + 2] = p.z; uv[k * 2] = i / nu; uv[k * 2 + 1] = 1 - j / nv;
    if (i < nu && j < nv) { const a = k, b = k + 1, c = k + nu + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// costura as normais de um tubo fechado em u
function weldU(g, nu, nv) {
  const n = g.attributes.normal;
  for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu; const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
}
// loft: anéis [y, cx, cz, rx, rz]; u=0 atrás, u=.5 na frente (+z)
function loft(rows, nu = 24, nv = 24, mod) {
  const r = [];
  const g = gridGeo(nu, nv, (u, v, p) => { sampleRows(rows, v, r); const a = u * TAU; p.set(r[1] - Math.sin(a) * r[3], r[0], r[2] - Math.cos(a) * r[4]); if (mod) mod(p, u, v); });
  // orientação: linhas de cima para baixo => faces para fora
  weldU(g, nu, nv); return g;
}
class DynGrid {
  constructor(nu, nv, mat, closed) {
    this.nu = nu; this.nv = nv; this.closed = closed;
    this.geo = gridGeo(nu, nv, (u, v, p) => p.set(u, v, 0)); this.mesh = new THREE.Mesh(this.geo, mat); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.p = new V3();
  }
  update(fn) {
    const a = this.geo.attributes.position, { nu, nv, p } = this;
    for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, k++) { fn(i / nu, j / nv, p); a.array[k * 3] = p.x; a.array[k * 3 + 1] = p.y; a.array[k * 3 + 2] = p.z; }
    a.needsUpdate = true; this.geo.computeVertexNormals(); if (this.closed) weldU(this.geo, nu, nv);
  }
}
function mergeGeos(list) { // junta geometrias simples (com cor opcional)
  let n = 0; list = list.map(e => { const g = e.g.index ? e.g.toNonIndexed() : e.g.clone(); if (e.m) g.applyMatrix4(e.m); n += g.attributes.position.count; return { g, c: new THREE.Color(e.c ?? 0xffffff), w: e.w || 0 }; });
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), W = new Float32Array(n); let o = 0;
  for (const { g, c, w } of list) { const k = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); for (let i = 0; i < k; i++) { C[(o + i) * 3] = c.r; C[(o + i) * 3 + 1] = c.g; C[(o + i) * 3 + 2] = c.b; W[o + i] = w; } o += k; }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); r.setAttribute('color', new THREE.BufferAttribute(C, 3)); return r;
}
const mat4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V3(sx, sy, sz));
const rimU = { value: 1 };
// material com luz de contorno e avesso escurecido, usado no Pads e nas criaturas
function rimMat(params, { rim = 0x5a4cff, power = 3, amount = .5, back = null } = {}) {
  const m = new THREE.MeshStandardMaterial(params);
  m.onBeforeCompile = s => {
    s.uniforms.rimC = { value: new THREE.Color(rim) }; s.uniforms.rimK = { value: amount }; s.uniforms.rimG = rimU; s.uniforms.flash = m.userData.flash = m.userData.flash || { value: 0 };
    if (back != null) s.uniforms.backC = { value: new THREE.Color(back) };
    s.fragmentShader = 'uniform vec3 rimC;uniform float rimK,rimG,flash;' + (back != null ? 'uniform vec3 backC;' : '') + '\n' + s.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + (back != null ? 'if(!gl_FrontFacing) diffuseColor.rgb=backC;' : ''))
      .replace('#include <opaque_fragment>', `float rf=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),${power.toFixed(1)});outgoingLight+=rimC*rf*rimK*rimG+vec3(1.,.75,1.)*flash;\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'rim' + power + (back != null);
  return m;
}
const noiseTex = canvasTex(256, 256, (c, w, h) => { const im = c.createImageData(w, h); const tn = (x, y, f) => { const X = x / w * f, Y = y / h * f, xi = Math.floor(X), yi = Math.floor(Y), u = smooth(0, 1, X - xi), v = smooth(0, 1, Y - yi), g = (a, b) => hash2((a % f) + f * 7, (b % f) + f * 13); return lerp(lerp(g(xi, yi), g(xi + 1, yi), u), lerp(g(xi, yi + 1), g(xi + 1, yi + 1), u), v); }; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = tn(x, y, 8) * .35 + tn(x, y, 20) * .3 + tn(x, y, 52) * .2 + tn(x, y, 128) * .15, k = (y * w + x) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = n * 255; im.data[k + 3] = 255; } c.putImageData(im, 0, 0); }, { linear: true, repeat: [1, 1] });
// normais suaves em uma malha sem índices: junta as normais dos vértices que estão no mesmo lugar
function solda(g, e = 1e3) { const p = g.attributes.position, N = g.attributes.normal, M = new Map(), v = new V3(), K = []; for (let i = 0; i < p.count; i++) { const k = Math.round(p.getX(i) * e) + '_' + Math.round(p.getY(i) * e) + '_' + Math.round(p.getZ(i) * e); K.push(k); const a = M.get(k) || M.set(k, [0, 0, 0]).get(k); a[0] += N.getX(i); a[1] += N.getY(i); a[2] += N.getZ(i); } K.forEach((k, i) => { v.fromArray(M.get(k)).normalize(); N.setXYZ(i, v.x, v.y, v.z); }); return g; }
