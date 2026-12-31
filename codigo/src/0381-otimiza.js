// ===== Otimização: o que não aparece na tela não vai para a placa de vídeo =====
// Frustum culling: só o que está dentro do campo de visão. Occlusion culling: só o que não está escondido atrás de morro, casa ou da biblioteca.
// LOD: menos detalhe longe. Batching: cópias iguais viram um desenho só. Sombra guardada: o que é parado só é redesenhado quando Pads anda.
const VIS = {
  N: 180, RD: [7, 12, 18, 26, 36, 50, 70, 96, 130, 175, 235, 310, 420], key: null, p: new V3(), n: 0, on: true, fora: 0, F: new THREE.Frustum(), dentro: false,
  // altura máxima e mínima do terreno e quanto há de grama, em quadros de 8 m
  prepara(world) {
    const B = this.B = GN / 2, X = this.hi = new Float32Array(B * B).fill(-1e9), I = this.lo = new Float32Array(B * B).fill(1e9), D = this.mato = new Float32Array(B * B); for (let j = 0; j <= GN; j++) for (let i = 0; i <= GN; i++) for (const a of [i >> 1, (i - 1) >> 1]) for (const b of [j >> 1, (j - 1) >> 1]) if (a >= 0 && b >= 0 && a < B && b < B) { const k = b * B + a, h = H[j * (GN + 1) + i]; X[k] = Math.max(X[k], h); I[k] = Math.min(I[k], h); }
    const m = world.maskT.image.data, S = world.maskT.image.width, f = THREE.DataUtils.fromHalfFloat, R = world.MR; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const g = f(m[(y * S + x) * 4 + 1]); if (g <= 0) continue; const wx = ((x + .5) / S * 2 - 1) * R, wz = ((y + .5) / S * 2 - 1) * R; for (const ox of [-1.4, 1.4]) for (const oz of [-1.4, 1.4]) { const k = Math.floor((wz + oz + HALF) / 8) * B + Math.floor((wx + ox + HALF) / 8); D[k] = Math.max(D[k], g); } }
    this.hz = new Float32Array(this.N * this.RD.length); this.sn = Float32Array.from({ length: this.N }, (_, i) => Math.sin(i / this.N * TAU)); this.cs = Float32Array.from({ length: this.N }, (_, i) => Math.cos(i / this.N * TAU)); this.c2 = new THREE.PerspectiveCamera(); this.m = new THREE.Matrix4();
  },
  quadro(x, z, s, o) { const B = this.B, i0 = clamp(Math.floor((x + HALF) / 8), 0, B - 1), i1 = clamp(Math.floor((x + s + HALF) / 8), 0, B - 1), j0 = clamp(Math.floor((z + HALF) / 8), 0, B - 1), j1 = clamp(Math.floor((z + s + HALF) / 8), 0, B - 1); o.hi = -1e9; o.lo = 1e9; o.g = 0; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * B + i; if (this.hi[k] > o.hi) o.hi = this.hi[k]; if (this.lo[k] < o.lo) o.lo = this.lo[k]; if (this.mato[k] > o.g) o.g = this.mato[k]; } return o; },
  // horizonte: para cada direção, até que inclinação o terreno e as construções tapam a vista, conforme a distância
  horizonte(p) {
    const { N, RD, hz, sn, cs } = this, NR = RD.length, cy = p.y + .5, X = p.x, Z = p.z; this.dentro = inLib(X, Z) && p.y < LIB.y + 9;
    for (let b = 0; b < N; b++) { const dx = cs[b], dz = sn[b]; let m = -1e9, k = 0; for (let s = 5; k < NR; s += Math.max(3, s * .055)) { while (k < NR && s > RD[k]) hz[b * NR + k++] = m; if (borda(X + dx * s, Z + dz * s) < 4) { while (k < NR) hz[b * NR + k++] = m; break; } const q = (terrainH(X + dx * s, Z + dz * s) - .4 - s * .012 - cy) / s; if (q > m) m = q; } }
    if (this.dentro) { // dentro da biblioteca só se vê o lado de fora pela porta
      const x0 = LIB.x - 9, x1 = LIB.x + 9, z0 = LIB.z - 12, z1 = LIB.z + 12; for (let b = 0; b < N; b++) { const dx = cs[b], dz = sn[b], tx = dx > 1e-6 ? (x1 - X) / dx : dx < -1e-6 ? (x0 - X) / dx : 1e9, tz = dz > 1e-6 ? (z1 - Z) / dz : dz < -1e-6 ? (z0 - Z) / dz : 1e9, t = Math.min(tx, tz); if (dz < 0 && Math.abs(X + dx * (Z - z0 + .5) / Math.max(-dz, 1e-6) - LIB.x) < 2.9) continue; for (let k = 0; k < NR; k++) if (RD[k] >= t + 1) hz[b * NR + k] = 1e3; } return; }
    for (const o of this.caixas) { const x0 = o.x0 + .8, x1 = o.x1 - .8, z0 = o.z0 + .8, z1 = o.z1 - .8; if (o.y1 <= cy || X > o.x0 - .5 && X < o.x1 + .5 && Z > o.z0 - .5 && Z < o.z1 + .5) continue; if (Math.hypot((x0 + x1) / 2 - X, (z0 + z1) / 2 - Z) > 130) continue;
      for (let b = 0; b < N; b++) { const dx = cs[b] || 1e-9, dz = sn[b] || 1e-9, a = (x0 - X) / dx, c = (x1 - X) / dx, e = (z0 - Z) / dz, f = (z1 - Z) / dz, t0 = Math.max(Math.min(a, c), Math.min(e, f)), t1 = Math.min(Math.max(a, c), Math.max(e, f)); if (t0 > t1 || t0 <= 0) continue; const q = (o.y1 - cy) / t0; for (let k = 0; k < NR; k++) if (RD[k] >= t0 && hz[b * NR + k] < q) hz[b * NR + k] = q; } }
  },
  // chamado a cada quadro; devolve true quando a vista mudou e as listas precisam ser refeitas
  olha(c, sujo) {
    const d = c.getWorldDirection(_a), K = this.key, p = c.position, andou = !K || (p.x - this.p.x) ** 2 + (p.y - this.p.y) ** 2 + (p.z - this.p.z) ** 2 > .56; if (!sujo && !andou && d.x * K.x + d.y * K.y + d.z * K.z > .9988 && Math.abs(c.fov - K.f) < 2) return false;
    if (andou) { this.p.copy(p); this.horizonte(p); } this.key = { x: d.x, y: d.y, z: d.z, f: c.fov }; const q = this.c2; q.position.copy(c.position); q.quaternion.copy(c.quaternion); q.fov = c.fov + 9; q.aspect = Math.tan(Math.atan(Math.tan(c.fov * PI / 360) * c.aspect) + .085) / Math.tan(q.fov * PI / 360); q.near = .05; q.far = 1500; q.updateProjectionMatrix(); q.updateMatrixWorld(); this.F.setFromProjectionMatrix(this.m.multiplyMatrices(q.projectionMatrix, q.matrixWorldInverse)); this.n++; return true;
  },
  campo(x, y, z, r) { const P = this.F.planes; for (let i = 0; i < 4; i++) { const n = P[i].normal; if (n.x * x + n.y * y + n.z * z + P[i].constant < -r) return false; } return true; },
  // a esfera (centro e raio) aparece? topo = altura máxima, se for menor que a da esfera
  ve(x, y, z, r, topo = y + r) {
    if (!this.on || !this.key) return true; r += .9; const p = this.p; if (!this.campo(x, y, z, r)) return false;
    const dx = x - p.x, dz = z - p.z, d = Math.sqrt(dx * dx + dz * dz), n = d - r, RD = this.RD, NR = RD.length, N = this.N; if (n < RD[0]) return true; let k = 0; while (k < NR - 1 && RD[k + 1] <= n) k++; const da = Math.asin(Math.min(1, r / d)), az = Math.atan2(dz, dx) + TAU, u = N / TAU, e0 = Math.floor((az - da) * u), e1 = Math.ceil((az + da) * u), h = topo + .3 - p.y, t = h > 0 ? h / n : h / (d + r), hz = this.hz; for (let e = e0; e <= e1; e++) if (hz[(e % N) * NR + k] <= t) return true; this.fora++; return false;
  },
  caixas: []
};
const _qd = { hi: 0, lo: 0, g: 0 }, _p3 = new V3();
// uma lista de cópias da mesma peça: cada nível de detalhe é um desenho só, com as cópias que aparecem, das mais próximas às mais distantes.
// niveis = [{ g: malha, d: até que distância }]; pick(e, d) escolhe o nível quando a distância sozinha não basta; so(e) diz se a cópia existe agora.
class Lote {
  constructor(world, niveis, mat, list, { shadow = true, pick = null, so = null, recebe = true, sombra = null } = {}) {
    this.list = list; this.nv = niveis; this.pick = pick; this.so = so; const o = new THREE.Object3D(), n = this.n = list.length; this.M = new Float32Array(n * 16); this.C = list[0]?.c ? new Float32Array(n * 3) : null; this.B = new Float32Array(n * 5); this.ord = []; this.D = new Float32Array(n); this.L = new Uint8Array(n);
    const g0 = niveis[0].g; g0.computeBoundingSphere(); g0.computeBoundingBox(); const bs = g0.boundingSphere, bb = g0.boundingBox;
    list.forEach((e, i) => { o.position.set(e.x, e.y, e.z); o.rotation.set(e.rx || 0, e.r || 0, e.rz || 0); o.scale.set(e.s * (e.mx || 1), e.sy || e.s, e.s); o.updateMatrix(); o.matrix.toArray(this.M, i * 16); if (this.C) e.c.toArray(this.C, i * 3); const k = Math.max(e.s, e.sy || 0), c = _p3.copy(bs.center).applyMatrix4(o.matrix), r = bs.radius * k; this.B.set([c.x, c.y, c.z, r, e.rx || e.rz ? c.y + r : e.y + bb.max.y * (e.sy || e.s)], i * 5); e.far ??= 60 + e.s * 180; });
    const mk = (g, m, cor) => { const q = new THREE.InstancedMesh(g, m, n); q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (cor) { q.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); q.instanceColor.setUsage(THREE.DynamicDrawUsage); } q.receiveShadow = recebe; q.frustumCulled = false; q.matrixAutoUpdate = false; q.count = 0; q.visible = false; return q; };
    this.m = niveis.map(v => { const q = mk(v.g, mat, this.C); world.scene.add(q); return q; }); this.k = niveis.map(() => 0);
    // cópias só para a sombra: não dependem de para onde a câmera olha
    if (shadow) { const gs = this.gs = sombra || [g0]; this.s = gs.map(g => { const q = mk(g, mat, false); if (mat.userData.depth) q.customDepthMaterial = mat.userData.depth; q.castShadow = true; q.frustumCulled = true; q.boundingSphere = new THREE.Sphere(new V3(), 90); SOMBRA.cena.children.push(q); return q; }); }
  }
  manda(q, n) { q.count = n; q.visible = n > 0; if (n) for (const [at, z] of [[q.instanceMatrix, 16], [q.instanceColor, 3]]) if (at) { at.clearUpdateRanges(); at.addUpdateRange(0, n * z); at.needsUpdate = true; } }
  update(p) {
    const { list, M, C, B, nv, k, ord, D, L } = this; let t = 0; for (let i = 0; i < list.length; i++) { const e = list[i], dx = e.x - p.x, dz = e.z - p.z, d = Math.sqrt(dx * dx + dz * dz); if (d > e.far || this.so && !this.so(e)) continue; let l; if (this.pick) l = this.pick(e, d); else { l = 0; while (l < nv.length && d > nv[l].d) l++; } if (l < 0 || l >= nv.length) continue; const b = i * 5; if (!VIS.ve(B[b], B[b + 1], B[b + 2], B[b + 3], B[b + 4])) continue; D[i] = d; L[i] = l; ord[t++] = i; }
    ord.length = t; ord.sort((a, b) => D[a] - D[b]); k.fill(0); for (const i of ord) { const m = this.m[L[i]], q = k[L[i]]++, A = m.instanceMatrix.array, o = i * 16, w = q * 16; for (let j = 0; j < 16; j++) A[w + j] = M[o + j]; if (C) { const c = m.instanceColor.array; c[q * 3] = C[i * 3]; c[q * 3 + 1] = C[i * 3 + 1]; c[q * 3 + 2] = C[i * 3 + 2]; } } this.m.forEach((m, i) => this.manda(m, k[i]));
  }
  sombra(alvo) { if (!this.s) return; const n = this.s.map(() => 0), { list, M, B } = this; for (let i = 0; i < list.length; i++) { const e = list[i], b = i * 5; if (this.so && !this.so(e) || !SOMBRA.pega(B[b], B[b + 1], B[b + 2], B[b + 3])) continue; let l = 0; if (this.s.length > 1) l = e.hero ? 0 : 1; const A = this.s[l].instanceMatrix.array, w = n[l]++ * 16, o = i * 16; for (let j = 0; j < 16; j++) A[w + j] = M[o + j]; } this.s.forEach((q, i) => { q.boundingSphere.center.copy(alvo); this.manda(q, n[i]); }); }
}
// ===== Sombra guardada =====
// A luz de Saturno não se mexe. A sombra do que é parado fica guardada em uma imagem e só é refeita quando Pads anda alguns metros;
// a cada quadro essa imagem é copiada e só Pads e as criaturas são desenhadas por cima.
const SOMBRA = {
  cena: new THREE.Scene(), viva: new THREE.Scene(), dir: new V3(-.35, .55, -.75).normalize(), ux: new V3(), uy: new V3(), alvo: new V3(1e9, 0, 0), sujo: true, mats: new Map(), n: 0, passo: 3,
  comeca(world, renderer) {
    this.w = world; this.r = renderer; const L = world.sun, z = this.dir; this.ux.set(0, 1, 0).cross(z).normalize(); this.uy.copy(z).cross(this.ux).normalize(); this.cena.children.push(L, L.target); this.cena.matrixWorldAutoUpdate = this.viva.matrixWorldAutoUpdate = false; renderer.shadowMap.autoUpdate = false; this.px = new THREE.WebGLRenderTarget(1, 1); this.olho = new THREE.PerspectiveCamera(1, 1, .1, 1); this.olho.position.set(0, 9e4, 0); this.olho.up.set(0, 0, 1); this.olho.lookAt(0, 1e5, 0);
    for (const o of world.scene.children) if (o.isMesh && !o.isInstancedMesh && o.castShadow && !o.isSkinnedMesh) this.cena.children.push(o);
  },
  pega(x, y, z, r) { const a = this.alvo, X = x - a.x, Y = y - a.y, Z = z - a.z, u = this.ux, v = this.uy; r += 38; return Math.abs(X * u.x + Y * u.y + Z * u.z) < r && Math.abs(X * v.x + Y * v.y + Z * v.z) < r; },
  // desenha a sombra do que é parado
  guarda(foco) {
    const L = this.w.sun, r = this.r, d = foco.distanceToSquared(this.alvo); if (!this.sujo && d < this.passo ** 2) return; this.sujo = false; this.n++; const t = 76 / L.shadow.mapSize.x, u = this.ux, v = this.uy, z = this.dir, a = Math.round(foco.dot(u) / t) * t, b = Math.round(foco.dot(v) / t) * t; this.alvo.set(0, 0, 0).addScaledVector(u, a).addScaledVector(v, b).addScaledVector(z, foco.dot(z)); const real = this.alvo.clone(); L.target.position.copy(real); L.position.copy(real).addScaledVector(z, 120); L.updateMatrixWorld(); L.target.updateMatrixWorld();
    for (const q of this.w.lotes) q.sombra(real); const antes = r.getRenderTarget(); r.setRenderTarget(this.px); r.shadowMap.needsUpdate = true; r.render(this.cena, this.olho); r.setRenderTarget(antes); this.alvo.copy(foco); const m = L.shadow.map; if (!this.rt) { this.rt = new THREE.WebGLRenderTarget(m.width, m.height, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); r.initRenderTarget(this.rt); L.shadow.camera.layers.set(1); } this.copia(m, this.rt);
  },
  copia(de, para) { const r = this.r, gl = r.getContext(), st = r.state; st.bindFramebuffer(gl.READ_FRAMEBUFFER, r.properties.get(de).__webglFramebuffer); st.bindFramebuffer(gl.DRAW_FRAMEBUFFER, r.properties.get(para).__webglFramebuffer); gl.disable(gl.SCISSOR_TEST); gl.blitFramebuffer(0, 0, de.width, de.height, 0, 0, de.width, de.height, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); st.bindFramebuffer(gl.READ_FRAMEBUFFER, null); r.setRenderTarget(null); },
  fundo(m) { let d = this.mats.get(m); if (!d) { d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: m.side == THREE.DoubleSide ? THREE.DoubleSide : THREE.BackSide, blending: THREE.NoBlending }); if (m.alphaTest) { d.alphaTest = m.alphaTest; d.map = m.map; } this.mats.set(m, d); } return d; },
  // peças que se mexem: guarda quais malhas fazem sombra (camada 1) e, se houver, uma malha mais simples para isso
  prende(raiz) { const l = raiz.userData.sm = []; raiz.traverse(o => { if (o.isMesh && o.castShadow) { o.layers.enable(1); l.push(o); } }); },
  quadro(raizes) {
    const L = this.w.sun, r = this.r, m = L.shadow.map, C = this.viva.children, tr = []; if (!m) return; C.length = 0; this.copia(this.rt, m); for (const o of raizes) { if (!o.visible || !this.pega(o.position.x, o.position.y + 1, o.position.z, 3)) continue; C.push(o); for (const q of o.userData.sm) { tr.push([q, q.material, q.geometry]); q.material = this.fundo(q.material); if (q.userData.leve) q.geometry = q.userData.leve; } }
    if (C.length) { const ac = r.autoClear; r.autoClear = false; r.setRenderTarget(m); r.render(this.viva, L.shadow.camera); r.autoClear = ac; r.setRenderTarget(null); } for (const [q, a, g] of tr) { q.material = a; q.geometry = g; }
  }
};
// ===== Grama, flores, pedrinhas e folhas do chão: divididas em quadros; só os que aparecem são enviados, com menos detalhe longe =====
class Canteiro {
  constructor(world, niveis, off, A, G, mat, { mato = false, alto = 1.2, sombra = true } = {}) {
    this.A = A; this.G = G; this.mato = mato; this.alto = alto; this.d = niveis.map(v => v.d); const n = off.length / 4, C = Array.from({ length: G * G }, () => []); for (let i = 0; i < n; i++) C[Math.min(G - 1, Math.floor(off[i * 4 + 1] * G)) * G + Math.min(G - 1, Math.floor(off[i * 4] * G))].push(i); this.off = new Float32Array(n * 4); this.ini = new Uint32Array(G * G + 1); let k = 0; C.forEach((l, c) => { for (const i of l) this.off.set(off.subarray(i * 4, i * 4 + 4), k++ * 4); this.ini[c + 1] = k; });
    this.o = new THREE.Group(); this.o.matrixAutoUpdate = false; this.m = niveis.map(v => { const g = new THREE.InstancedBufferGeometry(); for (const a in v.g.attributes) g.setAttribute(a, v.g.attributes[a]); g.setIndex(v.g.index); const at = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('off', at); g.instanceCount = 0; const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = sombra; m.matrixAutoUpdate = false; m.visible = false; this.o.add(m); return m; }); this.h = null; world.scene.add(this.o); (world.canteiros ??= []).push(this);
  }
  update(p, c) { // p = câmera, c = Pads (centro do quadrado)
    const { A, G, d } = this, s = A / G, V = this.V ??= new Int8Array(G * G); let h = 0; for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const w = (u, q) => { const a = u * s + s / 2 - q; return ((a % A) + A) % A - A / 2 + q; }, xc = w(i, c.x), zc = w(j, c.z); let lv = -1; for (const x of Math.abs(xc - c.x) > A / 2 - s / 2 - 1 ? [xc, xc + (xc > c.x ? -A : A)] : [xc]) for (const z of Math.abs(zc - c.z) > A / 2 - s / 2 - 1 ? [zc, zc + (zc > c.z ? -A : A)] : [zc]) {
        const ex = Math.max(0, Math.abs(x - c.x) - s / 2), ez = Math.max(0, Math.abs(z - c.z) - s / 2); if (ex * ex + ez * ez > (A / 2 + 1) ** 2) continue; const q = VIS.quadro(x - s / 2 - 1, z - s / 2 - 1, s + 2, _qd); if (this.mato && q.g <= 0) continue; const y0 = q.lo, y1 = q.hi + this.alto; if (!VIS.ve(x, (y0 + y1) / 2, z, Math.hypot(s * .708, (y1 - y0) / 2), y1)) continue; const dc = Math.hypot(Math.max(0, Math.abs(x - p.x) - s / 2), Math.max(0, Math.abs(z - p.z) - s / 2)); let l = 0; while (l < d.length - 1 && dc > d[l]) l++; lv = lv < 0 ? l : Math.min(lv, l); }
      V[j * G + i] = lv; h = (Math.imul(h, 31) + lv + 2) | 0; } if (h === this.h) return; this.h = h; const k = d.map(() => 0), I = this.ini; for (let q = 0; q < G * G; q++) { const l = V[q]; if (l < 0) continue; const a = I[q], b = I[q + 1]; this.m[l].geometry.attributes.off.array.set(this.off.subarray(a * 4, b * 4), k[l] * 4); k[l] += b - a; }
    this.m.forEach((m, i) => { const at = m.geometry.attributes.off; m.geometry.instanceCount = k[i]; m.visible = k[i] > 0; if (k[i]) { at.clearUpdateRanges(); at.addUpdateRange(0, k[i] * 4); at.needsUpdate = true; } });
  }
}
// ===== Object pooling: efeitos que nascem e somem são guardados e usados de novo, sem criar nem apagar nada durante a luta =====
const POOL = { m: new Map(), novos: 0, get(k, faz) { const l = this.m.get(k), o = l && l.length ? l.pop() : faz(); if (!l || !o.userData.pool) { if (!l) this.m.set(k, []); if (!o.userData.pool) { o.userData.pool = k; this.novos++; } } return o; }, put(o) { const k = o.userData.pool; if (k) this.m.get(k).push(o); } };
Object.assign(World.prototype, {
  inst(geo, mat, list, shadow = true, o = {}) { if (!list.length) return; const low = geo == this.rockG ? [this.rockLow, 34] : o.low; const l = new Lote(this, low ? [{ g: geo, d: low[1] }, { g: low[0], d: 1e9 }] : [{ g: geo, d: 1e9 }], mat, list, { shadow, ...o }); (this.lotes ??= []).push(l); return l; },
  // junta malhas paradas que usam o mesmo material em um desenho só
  junta(l) { const P = [], U = [], v = new V3(); for (const o of l) { o.updateMatrix(); const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, p = g.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrix); P.push(v.x, v.y, v.z); } U.push(...g.attributes.uv.array); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); const m = new THREE.Mesh(g, l[0].material); this.scene.add(m); return m; },
  // no fim da criação: registra o que é parado para ser testado contra a vista
  otimiza() {
    VIS.prepara(this); VIS.caixas = [{ x0: LIB.x - 9.8, x1: LIB.x + 9.8, z0: LIB.z - 12.8, z1: LIB.z + 12.8, y1: LIB.y + 9 }, ...(this.casas || [])]; this.fixos = [];
    for (const o of this.scene.children) { if (o === this.dome || o === this.lake || o === this.whaleO || o.isPoints || o.isLight || o.userData.solto || !o.isMesh || o.isInstancedMesh || !o.frustumCulled) continue; o.updateMatrixWorld(); o.matrixAutoUpdate = false; o.geometry.computeBoundingSphere(); const b = o.geometry.boundingSphere.clone().applyMatrix4(o.matrixWorld); o.geometry.computeBoundingBox(); const y = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).max.y; this.fixos.push({ o, x: b.center.x, y: b.center.y, z: b.center.z, r: b.radius, t: y }); }
  },
  // refaz as listas quando a câmera anda ou gira
  lod(c, foco, sujo) {
    this.herois(c.position); if (!VIS.olha(c, sujo || this.sujo)) return; this.sujo = false; const p = c.position; const lago = VIS.ve(LAKE.x, .3, LAKE.z, 92, .4); this.lake.visible = lago; if (this.mist) this.mist.visible = lago || VIS.ve(LAKE.x, 2, LAKE.z, 80, 6); VIS.fora = 0;
    for (const f of this.fixos) f.o.visible = VIS.dentro && f.o.userData.lib || VIS.ve(f.x, f.y, f.z, f.r, f.t); const porta = VIS.dentro || p.z < LIB.z - 10.5 && Math.hypot(p.x - LIB.x, p.z - LIB.z) < 95 && Math.abs(p.x - LIB.x) < 4 + (LIB.z - 10.5 - p.z) * 4 && VIS.ve(LIB.x, LIB.y + 3, LIB.z - 6, 9, LIB.y + 6); for (const o of this.interior) o.visible = porta; this.nuvens.visible = !VIS.dentro;
    for (const q of this.lotes) q.update(p); for (const q of this.canteiros) q.update(p, foco);
  },
  // as árvores mais próximas usam o modelo completo, folha por folha (só no Médio e no Alto)
  herois(p) {
    const Hr = this.hero; if (!Hr || Math.hypot(p.x - Hr.p.x, p.z - Hr.p.z) < 1.2) return; Hr.p.copy(p); const d = e => Math.hypot(e.x - p.x, e.z - p.z), now = this.ipes.filter(e => d(e) < (e.hero ? Hr.r * 1.12 : Hr.r)).sort((a, b) => d(a) - d(b)).slice(0, Hr.n); if (now.length == Hr.on.length && now.every(e => e.hero)) return; for (const e of Hr.on) e.hero = false; for (const e of now) e.hero = true; Hr.on = now; this.sujo = true; SOMBRA.sujo = true;
  }
});
