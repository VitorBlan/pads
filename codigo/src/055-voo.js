// ===== Voo no cajado: Pads solta o cajado, pula em cima dele e voa (animações de Vitu) =====
// V sobe no cajado e V de novo pousa (F também funciona). No ar: W A S D guia, Shift acelera, botão direito (ou Espaço) sobe, esquerdo (ou C) desce. A pose fica em voando(), no 025-pads-glb.js.
// v e corre: velocidade em m/s; luas: quanto muda com as 8 luas; alto e baixo: altura sobre o chão; sala: altura dentro da biblioteca; flutua: altura do cajado no clipe parado; ritmo e pe: velocidade do Voo_Descer e ponto dele em que Pads está de pé (a subida é o mesmo clipe ao contrário)
const VOO = { v: 10, corre: 15, luas: 1.35, alto: 12, baixo: .8, comeca: 1.3, sala: 1.5, vert: 5.5, flutua: .43, ritmo: 1.3, pe: 1.3 };
pads.root.rotation.order = 'YXZ';
// ---- luzes: fios em volta do cajado, rastro e anel no chão. São dois desenhos leves, iguais em todos os gráficos
const anelVG = (() => { const n = 96, R = [[.78, 0], [.95, .22], [.984, 1], [1, 1], [1.012, 0]], p = [], c = [], ix = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU, w = 1 + .035 * Math.sin(a * 5) + .022 * Math.sin(a * 8 + 1) + .014 * Math.sin(a * 13 + 2); for (const [r, b] of R) { p.push(Math.cos(a) * r * w, 0, Math.sin(a) * r * w); c.push(b, b, b); } if (i < n) for (let k = 0; k < 4; k++) { const q = i * 5 + k; ix.push(q, q + 1, q + 5, q + 1, q + 6, q + 5); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); return g; })();
const sup = (x, z) => Math.max(groundH(x, z), 0); // chão ou água
function anelVoo(p, r, d, cor = '#c558ff') { const x = p.x, z = p.z, y = sup(x, z) + .1; addFx(FXM('anelVoo', anelVG, cor, { vertexColors: true }), d, (k, m) => { m.position.set(x, y, z); m.rotation.y = k * .5; m.scale.set(.25 + r * (1 - (1 - k) ** 2), 1, .25 + r * (1 - (1 - k) ** 2)); m.material.opacity = (1 - k) ** 1.4; }); }
const fiosV = (() => { const G = []; for (let j = 0; j < 3; j++) { const pts = []; for (let i = 0; i <= 44; i++) { const k = i / 44, a = k * TAU * (3.2 + j * .8) + j * 2.1, r = (.075 + .045 * Math.sin(k * 23 + j * 2)) * Math.min(1, Math.min(k, 1 - k) * 9 + .25); pts.push(new V3(Math.cos(a) * r, Math.sin(a) * r, -1.08 + k * 1.52)); } G.push({ g: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 84, .0055, 4), m: mat4(0, 0), c: '#ffffff' }); } const m = new THREE.Mesh(mergeGeos(G), addMat({ color: new THREE.Color(.85, .17, 1.25), toneMapped: false })); m.frustumCulled = false; m.renderOrder = 4; pads.mod.add(m); return m; })();
const RV = { n: 18, tempo: .42, hist: [], u: { H: { value: Array.from({ length: 18 }, () => new V3()) }, t: { value: 0 }, k: { value: 0 }, r: { value: 1 }, lua: { value: 0 } } };
RV.m = (() => {
  const S = 34, F = 11, A = [], ix = []; for (let f = 0; f < F; f++) for (let i = 0; i <= S; i++) { const b = f * (S + 1) * 2 + i * 2; for (const l of [-1, 1]) A.push(i / S, l, f, f ? .008 + (f % 3) * .003 : .11); if (i < S) ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(A.length / 4 * 3), 3)); g.setAttribute('a', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: RV.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 a;uniform vec3 H[18];uniform float t,k,r,lua;varying float vA,vL;varying vec3 vC;
void main(){float x=a.x*17.;int i=int(min(floor(x),16.));vec3 p0=H[i],p1=H[i+1],p=mix(p0,p1,x-float(i)),d=p0-p1;float l=length(d);d=l>1e-4?d/l:vec3(0.,0.,1.);
vec3 u=cross(d,vec3(0.,1.,0.));l=length(u);u=l>1e-3?u/l:vec3(1.,0.,0.);vec3 n=cross(u,d);float f=a.z,g=a.x*(4.+mod(f,3.))+f*2.4-t*6.;
if(f>0.)p+=(u*cos(g)+n*sin(g))*(.02+.19*sin(3.1416*min(1.,a.x*1.08)))*(.35+.65*fract(f*.618))*r;
vec3 c=cross(d,cameraPosition-p);l=length(c);c=l>1e-4?c/l:u;p+=c*a.y*a.w*(f>0.?1.-.6*a.x:.35+sin(3.1416*min(1.,a.x*1.2)));
vL=a.y;vA=k*smoothstep(0.,.07,a.x)*pow(1.-a.x,1.4)*(f>0.?1.:.5);float o=lua*step(.5,mod(f,2.))*step(.5,f);vC=mix(mix(vec3(.80,.10,1.15),vec3(.34,.07,1.05),a.x),mix(vec3(1.15,.66,.16),vec3(.16,.42,1.15),a.x),o);
gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: 'varying float vA,vL;varying vec3 vC;void main(){float e=1.-vL*vL;gl_FragColor=vec4(vC*vA*e*1.25,vA*e);}' })); m.frustumCulled = false; m.renderOrder = 4; m.matrixAutoUpdate = false; scene.add(m); return m;
})();
const _t0 = new V3(), _t1 = new V3();
const pontaV = (v, y) => pads.mod.localToWorld(v.set(0, y, 0).applyQuaternion(pads.cv.q).add(pads.cv.p)); // ponto ao longo do cajado, no mundo
// o rastro guarda por onde a ponta do cajado passou e escorre um pouco para trás, para existir também com Pads parada no ar
function rastroVoo(dt, k) {
  const h = RV.hist, D = RV.tempo * (temLuas() ? 1.45 : 1); RV.m.visible = k > .01; if (!RV.m.visible) { h.length = 0; return; } const p = pontaV(_t0, -1.26); h.unshift({ x: p.x, y: p.y, z: p.z, t: T }); while (h.length > 2 && T - h[h.length - 2].t > D) h.pop();
  const s = Math.sin(P.yaw), c = Math.cos(P.yaw); let j = 0; RV.u.H.value.forEach((v, i) => { const id = i / (RV.n - 1) * D, q = T - id; while (j < h.length - 2 && h[j + 1].t > q) j++; const a = h[j], b = h[Math.min(j + 1, h.length - 1)], f = a.t > b.t ? clamp((a.t - q) / (a.t - b.t)) : 0; v.set(lerp(a.x, b.x, f) - s * id * 1.5, lerp(a.y, b.y, f) - id * .12, lerp(a.z, b.z, f) - c * id * 1.5); }); RV.u.r.value = clamp(RV.u.H.value[0].distanceTo(RV.u.H.value[RV.n - 1]) / 2.4, .22, 1); RV.u.t.value = T; RV.u.k.value = k; RV.u.lua.value = temLuas() ? 1 : 0;
}
// ---- regras
const naSala = (x, z) => Math.abs(x - LIB.x) < 9.6 && Math.abs(z - LIB.z) < 13 || Math.abs(x - LIB.x) < 5 && z > LIB.z - 21 && z <= LIB.z - 12;
const topoC = c => c.h ??= c.e ? 6.5 : Math.hypot(c.x - WEB.x, c.z - WEB.z) < 14 ? 14 : c.r < .85 ? 4.5 : c.r * 1.5 + .6;
// no ar Pads passa por cima do que é mais baixo que ela; devolve a altura do telhado que está embaixo, para voar sobre as casas
function colideVoo(p, r) {
  let teto = -1e3; for (const c of circles) { const dx = p.x - c.x, dz = p.z - c.z, R = c.r + r, d2 = dx * dx + dz * dz; if (d2 >= R * R || d2 < 1e-6 || p.y > terrainH(c.x, c.z) + topoC(c)) continue; const d = Math.sqrt(d2); p.x = c.x + dx / d * R; p.z = c.z + dz / d * R; }
  for (const b of boxes) { if (p.x <= b.x0 - r || p.x >= b.x1 + r || p.z <= b.z0 - r || p.z >= b.z1 + r) continue; const casa = b.y1 != null && !b.low && b.x1 - b.x0 > 3 && b.z1 - b.z0 > 3 && !naSala(b.x0, b.z0) && !naSala(b.x1, b.z1), t = casa ? b.y1 + 4.2 : b.low ? b.y1 : 1e3; if (p.y >= t - .3) { teto = Math.max(teto, t); continue; } const l = p.x - b.x0 + r, q = b.x1 + r - p.x, f = p.z - b.z0 + r, g = b.z1 + r - p.z, m = Math.min(l, q, f, g); if (m == l) p.x = b.x0 - r; else if (m == q) p.x = b.x1 + r; else if (m == f) p.z = b.z0 - r; else p.z = b.z1 + r; }
  return teto;
}
const noAlto = f => P.voo && P.pos.y - f.pos.y > f.d.h + 1.1; // fora do alcance do inimigo
const maosOcupadas = () => toast('Pads está voando', 'Aperte V para pousar e lutar.', 1);
function voar() {
  if (mode != 'play' || P.dead) return; const V = P.voo;
  if (V) { if (V.f != 'voa') return; if (V.pousa) { V.pousa = false; return; } V.pousa = true; V.avisa = 0; return; }
  if (P.dodge > 0 || (P.cd.voo || 0) > 0) return;
  if (P.q) { P.mp = Math.min(maxMp(), P.mp + SP[P.q.k].mp); P.cd[P.q.k] = 0; P.q = null; } pads.cast = null; if (pads.lz) pads.lz.sai = .1; if (pads.vr) pads.vr.sai = .1; P.vir = null; P.sh = false; P.vy = 0; pads.chao = null;
  P.voo = { f: 'sobe', t: 0, alt: 0, alvo: VOO.comeca, vk: 0, roll: 0, pit: 0, anel: 1.2, luz: 0, preE: keys.LMB, preD: keys.RMB /* botão que já vinha apertado só vale depois de solto */ }; Snd.play('vooSobe'); if (!P.voou) { P.voou = 1; toast('Voo no cajado', 'Botão direito sobe, esquerdo desce, Shift acelera. V pousa.'); }
}
function fimVoo(suave) { if (!P.voo && !pads.vo) return; P.voo = null; if (suave) pads.vo.fim = 1; /* a pose some aos poucos */ else pads.vo = null; pads.root.rotation.x = pads.root.rotation.z = 0; fiosV.visible = RV.m.visible = false; RV.hist.length = 0; P.cd.voo = .35; P.vy = 0; P.raioTrava = !!keys.LMB; P.shTrava = !!keys.RMB; /* o botão ainda apertado no pouso não vira raio nem escudo */ }
function voa(dt) { // no lugar de movePads enquanto Pads está no cajado
  const V = P.voo, p = P.pos, ox = p.x, oz = p.z, t0 = V.t; V.t += dt; const passou = s => t0 < s && V.t >= s, luz = temLuas() ? ['#cfa8ff', '#ffe2a0', '#9fd0ff'] : VIO;
  if (!keys.LMB) V.preE = 0; if (!keys.RMB) V.preD = 0;
  const G = V.t * VOO.ritmo, G0 = t0 * VOO.ritmo, chega = c => G0 < c && G >= c;
  if (V.f == 'sobe') { // Voo_Descer ao contrário: agacha, solta o cajado, pula e cai em pé nele
    P.vel.multiplyScalar(Math.exp(-14 * dt)); p.x += P.vel.x * dt; p.z += P.vel.z * dt; collide(p, .34); segura(p, 2); if (groundH(p.x, p.z) < -.4) { p.x = ox; p.z = oz; }
    if (chega(VOO.pe - .62)) { anelVoo(p, 1.5, .8); burst(_a.copy(p).setY(p.y + .3), 14, luz, 1.6, .09, .7, -1); }
    V.u = clamp(G / VOO.pe); V.alt = VOO.flutua * V.u; p.y = damp(p.y - (V.la || 0), sup(p.x, p.z), 18, dt); p.y = Math.max(p.y, sup(p.x, p.z) - .3) + V.alt; V.la = V.alt;
    if (chega(VOO.pe - .36)) { anelVoo(p, 1.7, .7); burst(_a.copy(p), 16, luz, 2, .09, .6, 2); shake = Math.max(shake, .08); } if (G >= VOO.pe) { V.f = 'voa'; V.t = 0; V.vy = 0; } return;
  }
  if (V.f == 'desce') {
    P.vel.multiplyScalar(Math.exp(-9 * dt)); V.u = 1 - clamp(G / .9); V.alt = (V.a0 ??= V.alt) * V.u; p.x += P.vel.x * dt; p.z += P.vel.z * dt; collide(p, .34); segura(p, 2); if (groundH(p.x, p.z) < -.4) { p.x = ox; p.z = oz; } p.y = sup(p.x, p.z) + V.alt;
    if (chega(.92)) { anelVoo(p, 1.6, .8); burst(_a.copy(p), 10, luz, 1.8, .08, .5, 2); } if (G >= (wv.lengthSq() > .01 ? 1.1 : VOO.pe + .15)) fimVoo(true); return;
  }
  // voando: segue o relevo, com inércia e inclinação nas curvas
  const m = temLuas() ? VOO.luas : 1, sala = naSala(p.x, p.z), sp = V.pousa ? 3 : (sala ? 5 : P.run ? VOO.corre : VOO.v) * m, anda = wv.lengthSq() > .01; P.vel.lerp(_c.copy(wv).multiplyScalar(sp), 1 - Math.exp(-(anda ? 2.6 : 1.9) * dt));
  const n = Math.ceil(Math.hypot(P.vel.x, P.vel.z) * dt / .3) || 1; let teto = -1e3; for (let i = 0; i < n; i++) { p.x += P.vel.x * dt / n; p.z += P.vel.z * dt / n; teto = colideVoo(p, .45); } segura(p, 3); const rx = (p.x - ox) / dt, rz = (p.z - oz) / dt; if (Math.hypot(rx, rz) < Math.hypot(P.vel.x, P.vel.z) * .8) P.vel.lerp(_c.set(rx, 0, rz), .4);
  const sobe = keys.Space || keys.RMB && !V.preD ? 1 : 0, cai = keys.KeyC || keys.LMB && !V.preE ? 1 : 0, g = sup(p.x, p.z), v = Math.hypot(P.vel.x, P.vel.z); if (sobe) V.pousa = false; V.alvo = clamp(V.alvo + (sobe - cai) * VOO.vert * dt, VOO.baixo, VOO.alto);
  // descer até o fim também pousa; na água e no telhado Pads continua no ar
  const da = groundH(p.x, p.z) > -.3 && teto < g; if (cai && V.alvo <= VOO.baixo && da) V.pousa = true; if (V.pousa && !da && !V.avisa) { V.avisa = 1; V.pousa = false; V.alvo = Math.max(V.alvo, VOO.comeca); toast(teto > g ? 'Telhado aqui embaixo' : 'Água aqui embaixo', 'Voe até o chão firme para pousar.', 1); Snd.play('nega'); }
  let fr = g; for (const s of [.18, .4]) fr = Math.max(fr, sup(p.x + P.vel.x * s, p.z + P.vel.z * s)); const alt = V.pousa ? VOO.flutua : sala ? Math.min(V.alvo, VOO.sala) : V.alvo, alvo = Math.max(fr + alt, teto + .9);
  V.vy = damp(V.vy, clamp((alvo - p.y) * 3.4, V.pousa ? -7 : -8, 11), 9, dt); p.y = Math.max(p.y + V.vy * dt, g + Math.min(.3, alt)); V.alt = p.y - g; if (V.pousa && V.alt < VOO.flutua + .08) { V.f = 'desce'; V.t = 0; Snd.play('vooDesce'); return; }
  const y0 = P.yaw; if (v > .8 && anda) P.yaw += angD(Math.atan2(P.vel.x, P.vel.z), P.yaw) * Math.min(1, dt * 5); const giro = angD(P.yaw, y0) / Math.max(dt, .001); V.roll = damp(V.roll, clamp(-giro * .16, -.42, .42), 5, dt); V.vk = damp(V.vk, clamp(v / VOO.corre), 5, dt); V.pit = damp(V.pit, clamp(-V.vy * .035, -.3, .3) + V.vk * .06, 6, dt);
  if ((V.anel -= dt) < 0) { V.anel = v < 3 ? 1.5 : 1e9; if (v < 3 && V.alt < 3.5) anelVoo(p, 1.5, 1.4); } else if (v < 3 && V.anel > 9) V.anel = .8;
  if (Math.random() < dt * (6 + V.vk * 16)) { const q = pontaV(_t1, -1.12 + Math.random() * .4); emit(q.x, q.y, q.z, P.vel.x * .3 + Math.random() - .5, Math.random() - .4, P.vel.z * .3 + Math.random() - .5, luz[Math.floor(Math.random() * 3)], .09, .7); }
}
// pose e luzes, a cada quadro, depois das regras
function vooPose(dt) {
  const V = P.voo; if (!V) return; if (pads.vo?.fim) pads.vo = null; const s = smooth, R = pads.root.rotation, o = pads.vo ??= { k: 0, v: 0, d: -1, dw: 0 }, H = VOO.flutua / PADS_S, G = V.t * VOO.ritmo;
  if (V.f == 'sobe') { o.d = VOO.pe - G; o.dw = 1; o.k = clamp(V.t / .16); o.h = H * V.u; } else if (V.f == 'desce') { o.d = G; o.dw = s(0, .16, V.t); o.k = 1; o.h = H * V.u; } else { o.k = 1; o.h = H; o.dw = 1 - s(0, .25, V.t); o.d = o.dw > 0 ? 0 : -1; }
  const no = o.d < 0 ? 1 : 1 - s(.36, .46, o.d); o.b = o.d < 0 ? 1 : 1 - s(.16, .5, o.d); V.luz = no; o.v = V.f == 'voa' ? V.vk : damp(o.v, 0, 5, dt); o.roll = V.f == 'voa' ? V.roll : damp(o.roll || 0, 0, 9, dt);
  // os clipes de curva já inclinam o corpo: o resto da inclinação é só um pouco a mais
  R.z = V.f == 'voa' ? V.roll * .35 : damp(R.z, 0, 9, dt); R.x = V.f == 'voa' ? V.pit * .7 : damp(R.x, 0, 9, dt);
}
const deitaV = new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), -Math.PI / 2), giraV = new THREE.Quaternion();
function vooLuz(dt) { // depois de pads.update, com o esqueleto já no lugar
  const V = P.voo; if (!V) { if (RV.m.visible || fiosV.visible) { fiosV.visible = false; RV.m.visible = false; } return; } const o = pads.vo; if (!o) return; fiosV.visible = V.luz > .02; if (fiosV.visible) { const cv = pads.cv; fiosV.position.set(0, -.12, 0).applyQuaternion(cv.q).add(cv.p); fiosV.quaternion.copy(cv.q).multiply(deitaV).multiply(giraV.setFromAxisAngle(_t0.set(0, 0, 1), T * 4.5)); const e = (.75 + .25 * V.luz) * (1 + .12 * Math.sin(T * 13)); fiosV.scale.set(e, e, 1); fiosV.material.opacity = V.luz * (.72 + .28 * Math.sin(T * 9) * Math.sin(T * 5.3)); fiosV.updateMatrixWorld(true); }
  rastroVoo(dt, V.luz); fxL.position.copy(P.pos).y -= .1; fxL.intensity = Math.max(fxL.intensity, V.luz * 7);
}
Object.assign(window.jogo, { SOLTA, voar, VOO, naSala, circles, boxes, RV });
