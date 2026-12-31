// ===== Pads: modelo e animações feitos pelo Vitu (maga_animada_2.glb, reduzido em modelo/maga/) =====
// Os dados chegam em PADS_DATA, montado pelo build.py. A caminhada, a corrida, as quatro esquivas, o escudo e o lançamento de magia, com os efeitos roxos,
// são as animações do arquivo; parado, a explosão e a queda são calculados aqui sobre o mesmo esqueleto.
/*PADS_DATA*/
// força do impulso ao longo do clipe da esquiva (a mesma curva do animacoes_maga.js) e quanto do caminho já foi andado
const IMPULSO = [0, 0, 0, .39, .97, 1, 1, 1, 1, .96, .77, .53, .34, .17, .04, 0, 0, 0, 0, 0, 0, 0];
const ESQ = { ritmo: 1.3, dur: .84, fim: .71, frac: null }; { const c = [0]; for (let i = 1; i < IMPULSO.length; i++) c.push(c[i - 1] + (IMPULSO[i] + IMPULSO[i - 1]) / 2); ESQ.frac = k => { const p = clamp(k) * (IMPULSO.length - 1), i = Math.min(Math.floor(p), IMPULSO.length - 2), f = p - i, a = IMPULSO[i]; return (c[i] + a * f + (IMPULSO[i + 1] - a) * f * f / 2) / c[c.length - 1]; }; }
// andar: velocidade no jogo (m/s), quanto o clipe anda sem os pés deslizarem (1,08 do arquivo na escala do jogo), ritmo máximo e abertura da passada
// virar de costas (Virar_Costas): o giro do clipe vai de t0 a t1; ritmo parada e correndo, e ritmo do fim, quando Pads só assenta os pés
const VIRA = { t0: .1, t1: .8, ritmo: 1.9, corre: 2.5, fim: 1.5 };
const ANDA = { v: 3.2, solo: 1.08 * 1.76 / 1.9, ritmo: 1.9, passada: 1.25 };
const PADS_H = 1.76, PADS_S = PADS_H / 1.9, PADS_Y = .953; // altura em metros, escala do modelo e altura da sola no arquivo
const SOLTA = { x: .05, y: -.32, z: -.03, mao: [.5, 0, 0], dura: .7 }; // mão da esfera solta: quanto ela desce a partir da pose do modelo, giro do punho, e segundos que a esfera fica depois da magia
class PadsGLB {
  constructor() {
    const D = PADS_DATA, J = D.info, raw = abreBin(D.bin), L = LITE.on;
    const tex = (k, srgb) => { const t = new THREE.Texture(); t.flipY = false; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; createImageBitmap(new Blob([Uint8Array.from(atob(D.tex[k]), c => c.charCodeAt(0))], { type: 'image/webp' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }).then(b => { t.image = b; t.needsUpdate = true; }); return t; };
    const flash = this.flash = { value: 0 }, mk = (p, o) => { const m = rimMat(p, o); m.userData.flash = flash; return m; }, white = new THREE.Color(1, 1, 1);
    const pano = (n, rim) => { const orm = tex(n + '-orm'); return mk({ map: tex(n + '-cor', true), roughnessMap: orm, metalnessMap: orm, aoMap: orm, roughness: 1, metalness: 1, normalMap: tex(n + '-normal'), emissiveMap: tex(n + '-luz', true), emissive: white, side: THREE.DoubleSide }, { amount: rim }); };
    const M = {
      corpo: pano('corpo', .09), det: pano('det', .05),
      cabelo: mk({ map: tex('cabelo', true), normalMap: tex('cabelo-normal'), vertexColors: true, alphaTest: .42, roughness: .5, metalness: 0, side: THREE.DoubleSide }, { amount: .05 }),
      vidro: new THREE.MeshStandardMaterial({ color: '#cfe0f0', transparent: true, opacity: .13, roughness: .06, metalness: 0, depthWrite: false }),
      orbe: new THREE.MeshStandardMaterial({ color: '#3a14a0', emissive: '#6a2cff', emissiveIntensity: .75, transparent: true, opacity: .42, roughness: .1, depthWrite: false }),
      teia: new THREE.MeshStandardMaterial({ color: '#2a1480', emissive: '#7a45ff', emissiveIntensity: 1.7, roughness: .5 })
    }; this.mat = M.corpo;
    const root = this.root = new THREE.Group(), body = this.body = new THREE.Group(), mod = this.mod = new THREE.Group(); root.add(body); body.add(mod); mod.scale.setScalar(PADS_S); mod.position.y = PADS_Y * PADS_S;
    // esqueleto: em repouso nenhum osso tem giro, só posição
    const B = this.B = {}, list = this.list = [], W = [], inv = []; this.par = J.ossos.map(o => o[1]); this.rest = J.ossos.map(o => new V3(o[2], o[3], o[4]));
    J.ossos.forEach(([n, p], i) => { const b = new THREE.Bone(); b.name = n; b.position.copy(this.rest[i]); B[n] = b; b.userData.i = i; list.push(b); W.push(this.rest[i].clone()); if (p >= 0) { list[p].add(b); W[i].add(W[p]); } else mod.add(b); inv.push(new THREE.Matrix4().makeTranslation(-W[i].x, -W[i].y, -W[i].z)); }); this.W = W;
    const skel = new THREE.Skeleton(list, inv), at = (T, o, k) => new T(raw, o, k);
    for (const [k, g] of Object.entries(J.grupos)) {
      const n = g.n, q = at(Uint16Array, g.pos, n * 3), pos = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) pos[i] = g.min[i % 3] + q[i] / 65535 * (g.max[i % 3] - g.min[i % 3]);
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(at(Int8Array, g.nor, n * 3), 3, true)); G.setIndex(new THREE.BufferAttribute(L ? at(Uint16Array, g.ix2, g.i2) : at(Uint16Array, g.ix, g.i), 1));
      if (g.uv != null) { G.setAttribute('uv', new THREE.BufferAttribute(at(Uint16Array, g.uv, n * 2), 2, true)); G.setAttribute('skinIndex', new THREE.BufferAttribute(at(Uint8Array, g.si, n * 4), 4)); G.setAttribute('skinWeight', new THREE.BufferAttribute(at(Uint8Array, g.sw, n * 4), 4, true)); } if (g.cor != null) G.setAttribute('color', new THREE.BufferAttribute(at(Uint8Array, g.cor, n * 3), 3, true));
      if (g.uv == null) { const m = new THREE.Mesh(G, M[k]); m.frustumCulled = false; B.Magia.add(m); continue; }
      const m = new THREE.SkinnedMesh(G, M[k]); m.castShadow = m.receiveShadow = k != 'vidro'; m.frustumCulled = false; mod.add(m); m.bind(skel, new THREE.Matrix4());
      // malha simples (um terço dos triângulos, mesmos vértices) para a sombra e a câmera afastada
      if (!L) { const S = m.userData.leve = new THREE.BufferGeometry(); for (const a in G.attributes) S.setAttribute(a, G.attributes[a]); S.setIndex(new THREE.BufferAttribute(at(Uint16Array, g.ix2, g.i2), 1)); m.userData.cheia = G; }
    }
    // mão da esfera: o modelo não tem ossos nos dedos, então a mão fechada vem pronta (modelo/preparo/mao.py) e só esses vértices mudam
    { const m = J.mao, G = mod.children.find(o => o.isSkinnedMesh && o.geometry.attributes.position.count == J.grupos.corpo.n).geometry.attributes, ix = at(Uint16Array, m.ix, m.n), p = G.position, q = G.normal, A = new Float32Array(m.n * 3), C = new Int8Array(m.n * 3); for (let i = 0; i < m.n * 3; i++) { const v = ix[i / 3 | 0] * 3 + i % 3; A[i] = p.array[v]; C[i] = q.array[v]; }
      let a = 1e9, b = 0; for (const v of ix) { a = Math.min(a, v); b = Math.max(b, v); } p.setUsage(THREE.DynamicDrawUsage); q.setUsage(THREE.DynamicDrawUsage); this.mg = { ix, p, q, A, C, M: at(Int16Array, m.meio, m.n * 3), F: at(Int16Array, m.fecha, m.n * 3), N: at(Int8Array, m.nor, m.n * 3), a: a * 3, n: (b - a + 1) * 3, k: 0 }; this.fecho = 1; this.dedos(1); }
    const nb = list.length; this.clips = {}; for (const [k, c] of Object.entries(J.clipes)) { const o = this.clips[k] = { n: c.quadros, dur: c.dur, q: at(Int16Array, c.q, c.quadros * nb * 4), t: at(Int16Array, c.t, c.quadros * nb * 3), mag: J.mag[k] || null, fx: null, giro: c.giro, caj: c.caj }; if (c.fx) { o.fx = {}; for (const [m, f] of Object.entries(c.fx)) o.fx[m] = { passo: f.passo, d: at(Int16Array, f.d, c.quadros * 11) }; } } this.run = this.clips.Correr; this.walk = this.clips.Andar; this.dz = null; this.es = null; this.lz = null; this.vr = null; this.ok = 0; this.incl = new THREE.Quaternion();
    // no escudo as pernas voltam a andar quando Pads se move: 1 = perna, 2 = pano preso ao quadril
    this.zona = J.ossos.map(([n, p]) => /^(Quadril|Coxa|Perna|Pe_)/.test(n) ? 1 : n.startsWith('Capa') && /^(Quadril|Coxa|Perna)/.test(J.ossos[p][0]) ? 2 : 0);
    // efeitos da esquiva: malhas do arquivo, com brilho próprio (o bloom do jogo completa)
    const geo = {}, fx = this.fx = new THREE.Group(); fx.position.fromArray(J.fxEm); fx.visible = false; mod.add(fx); this.fxm = {};
    for (const [k, g] of Object.entries(J.fxGeo)) { const G = geo[k] = new THREE.BufferGeometry(), v = a => Float32Array.from(a, x => x / 32767 * g.e); G.setAttribute('position', new THREE.BufferAttribute(v(at(Int16Array, g.pos, g.n * 3)), 3)); G.setIndex(new THREE.BufferAttribute(at(Uint16Array, g.ix, g.i), 1)); if (g.cor != null) G.setAttribute('color', new THREE.BufferAttribute(at(Uint8Array, g.cor, g.n * 4), 4, true)); if (g.mo != null) { G.morphAttributes.position = [new THREE.BufferAttribute(v(at(Int16Array, g.mo, g.n * 3)), 3)]; G.morphTargetsRelative = true; } }
    this.moldes = {}; for (const [k, f] of Object.entries(J.fx)) { const fan = k.startsWith('Fan'), m = new THREE.Mesh(geo[f.g], new THREE.MeshBasicMaterial({ color: new THREE.Color(...f.cor), transparent: true, opacity: f.alfa, vertexColors: J.fxGeo[f.g].cor != null, depthWrite: false, side: f.dupla ? THREE.DoubleSide : THREE.FrontSide })); m.frustumCulled = false; m.visible = false; m.renderOrder = fan ? 3 : 4; if (/^(Proj|Imp)_/.test(k)) { m.visible = true; this.moldes[k] = m; continue; } fx.add(m); this.fxm[k] = m; }
    this.fxm.Ancora_Escudo = new THREE.Group(); this.fxm.Ancora_Magia = new THREE.Object3D(); fx.add(this.fxm.Ancora_Escudo, this.fxm.Ancora_Magia);
    this.orb = B.Magia; this.palm = new THREE.Object3D(); this.palm.position.set(-.02, .10, .04); B.Mao_D.add(this.palm);
    // pano: ossos presos ao quadril balançam pela altura; os presos aos braços ficam pendurados
    const H = W[0].y; this.pano = []; this.manga = { Braco_D: [], Antebraco_D: [], Mao_D: [], Braco_E: [], Antebraco_E: [], Mao_E: [] };
    J.ossos.forEach(([n, p], i) => { if (!n.startsWith('Capa')) return; const pn = J.ossos[p][0]; if (this.manga[pn]) this.manga[pn].push(i); else this.pano.push([i, clamp((H + .12 - W[i].y) / 1.05) ** 1.5, W[i].x * 5 + W[i].z * 4, W[i].y * 4]); });
    this.vo = null; this.cv = { p: new V3(), q: new THREE.Quaternion() }; this.t = 0; this.ct = 0; this.w = 0; this.rk = 0; this.speed = 0; this.cast = null; this.hurt = this.dead = this.deadK = 0; this.orbK = 1; this.usa = 0; this.solta = 1; this.cena = 0; this.pose = 'idle'; this.sway = new V3(); this.swayV = new V3(); this.at = {}; this.tq = Array.from({ length: 12 }, () => new THREE.Quaternion()); this.tv = Array.from({ length: 12 }, () => new V3()); this.eu = new THREE.Euler();
  }
  // número que segue o alvo com suavização
  s(k, v, sp, dt) { const a = this.at[k] ?? 0; return this.at[k] = a + (v - a) * (1 - Math.exp(-sp * dt)); }
  // soma um giro (nos eixos do corpo) ao que a animação já deu
  add(k, x, y, z) { const q = this.tq[0].setFromEuler(this.eu.set(x, y, z)); this.B[k].quaternion.premultiply(q); }
  // posição e giro de todos os ossos no ponto f do ciclo (0 a 1): repouso, caminhada e corrida (r = quanto de corrida), na força w
  sample(f, w, r, passada) {
    const L = [], Q = this.tq[9], V = this.tv[8]; if (r < 1) L.push([this.walk, 1]); if (r > 0) L.push([this.run, r]);
    for (let i = 0; i < this.list.length; i++) { const o = this.list[i], e = this.rest[i]; o.quaternion.identity(); o.position.copy(e); if (w <= 0) continue;
      L.forEach(([c, u], m) => { const x = f * c.n, a = Math.floor(x) % c.n, b = (a + 1) % c.n, k = x - Math.floor(x), A = i * c.n + a, C = i * c.n + b, h = (d, j, z) => d[A * j + z] * (1 - k) + d[C * j + z] * k;
        Q.set(h(c.q, 4, 0), h(c.q, 4, 1), h(c.q, 4, 2), h(c.q, 4, 3)).normalize(); V.set(e.x + h(c.t, 3, 0) / 32767, e.y + h(c.t, 3, 1) / 32767, e.z + h(c.t, 3, 2) / 32767); if (m) { o.quaternion.slerp(Q, u); o.position.lerp(V, u); } else { o.quaternion.copy(Q); o.position.copy(V); } });
      if (w < 1) { o.quaternion.slerp(Q.identity(), 1 - w); o.position.lerp(e, 1 - w); } }
    // passada um pouco mais aberta quando Pads anda depressa
    if (passada > 1) for (const k of ['Coxa_D', 'Coxa_E']) { const q = this.B[k].quaternion; q.x *= passada; q.normalize(); }
  }
  // fecha (1) ou abre (0) os dedos da mão da esfera; só mexe na malha quando muda
  dedos(k) {
    const m = this.mg; if (Math.abs(k - m.k) < .004 && k > 0 && k < 1 || k == m.k) return; m.k = k; const a = (1 - k) * (1 - 2 * k), b = 4 * k * (1 - k) / 32767, c = k * (2 * k - 1) / 32767, P = m.p.array, Q = m.q.array;
    for (let i = 0, j = 0; i < m.ix.length; i++) { let v = m.ix[i] * 3; for (let e = 0; e < 3; e++, j++, v++) { P[v] = m.A[j] * a + m.M[j] * b + m.F[j] * c; Q[v] = m.C[j] * (1 - k) + m.N[j] * k; } }
    for (const t of [m.p, m.q]) { t.clearUpdateRanges(); t.addUpdateRange(m.a, m.n); t.needsUpdate = true; }
  }
  // começa uma esquiva: 'Frente', 'Tras', 'Direita' ou 'Esquerda' (lados da própria Pads)
  dodge(nome) { this.dz = { c: this.clips['Esquivar_' + nome], t: 0, w: 0, yaw: this.root.rotation.y }; this.cast = null; if (this.es) this.es.sai = .06; if (this.lz) this.lz.sai = .05; this.semFx(); }
  // gesto de lançar: a magia sai da mão em .40 s do clipe e a partir de .64 s Pads está livre; ritmo acelera o gesto
  lancar(ritmo) { const a = this.lz; this.lz = { c: this.clips.Magia_Lancar, t: 0, r: ritmo, w: a ? a.w : 0, m: a ? 0 : 1, ant: a && { t: a.t }, sai: 0 }; if (this.es) this.es.sai = .1; this.semFx(); return .40 / ritmo; }
  get ocupada() { return !!(this.cast && this.cast.t < this.cast.d * .45 || this.lz && !this.lz.sai && this.lz.t < .64); }
  get lancando() { return !!(this.cast || this.lz && !this.lz.sai && this.lz.t < .64); }
  // começa a virada de costas; quem gira a raiz é o jogo, com giro(), para o corpo e o caminho ficarem juntos
  virar(corre) { const a = this.vr; this.vr = { c: this.clips.Virar_Costas, t: VIRA.t0, r: corre ? VIRA.corre : VIRA.ritmo, w: a ? a.w : 0, m: a ? 0 : 1, ant: a && a.t, sai: 0 }; }
  // quanto do giro já foi feito (0 a 1)
  giro() { const c = this.vr.c, f = clamp(this.vr.t / c.dur) * (c.n - 1), i = Math.min(Math.floor(f), c.n - 2); return c.giro[i] + (c.giro[i + 1] - c.giro[i]) * (f - i); }
  // cópias soltas do projétil e do impacto, para voar no mundo
  peca(nome) { const g = new THREE.Group(); for (const k in this.moldes) if (k.startsWith(nome)) { const m = this.moldes[k].clone(); if (m.morphTargetInfluences) m.morphTargetInfluences = [0]; g.add(g[k] = m); } return g; }
  semFx() { for (const k in this.fxm) this.fxm[k].visible = false; }
  // encaixa a malha do escudo (disco de raio 0,9 voltado para +z); a animação cuida da posição e da abertura
  prenderEscudo(m) { this.fxm.Ancora_Escudo.add(m); }
  // ergue ou baixa o escudo, com as fases Erguer, Manter, Impacto e Baixar do arquivo
  escudo(on) {
    const e = this.es, ativo = e && !e.sai && e.f != 'Baixar'; if (on == !!ativo || on && this.dz) return;
    if (on) { this.es = { f: null, t: 0, w: e ? e.w : 0, m: 1, ant: null, sai: 0 }; this.fase('Erguer'); } else if (e.f == 'Erguer' && e.t < .2) e.sai = .1; else this.fase('Baixar');
  }
  fase(f) { const e = this.es; if (e.f && e.f != f) { e.ant = { c: e.c, t: e.t }; e.m = 0; } e.f = f; e.c = this.clips['Escudo_' + f]; e.t = 0; if (!this.dz) this.semFx(); }
  impacto() { const e = this.es; if (e && !e.sai && (e.f == 'Manter' || e.f == 'Impacto')) this.fase('Impacto'); }
  // inclina os anéis conforme o chão: nx, nz são a subida do terreno por metro
  slope(nx, nz) { const y = this.dz ? this.dz.yaw : this.root.rotation.y, c = Math.cos(y), s = Math.sin(y); this.incl.setFromUnitVectors(this.tv[9].set(0, 1, 0), this.tv[8].set(-(nx * c - nz * s), 1, -(nx * s + nz * c)).normalize()); }
  // mistura por cima a pose de um clipe, na força w (wp nas pernas, wc no pano do quadril)
  blend(c, t, w, wp = w, wc = w) {
    const f = clamp(t / c.dur) * (c.n - 1), a = Math.min(Math.floor(f), c.n - 2), k = f - a, n = c.n, q = c.q, p = c.t, Q = this.tq[9], V = this.tv[8];
    for (let i = 0; i < this.list.length; i++) { const A = i * n + a, h = (e, j, m) => e[A * j + m] * (1 - k) + e[(A + 1) * j + m] * k, o = this.list[i], r = this.rest[i]; Q.set(h(q, 4, 0), h(q, 4, 1), h(q, 4, 2), h(q, 4, 3)).normalize(); const u = this.zona[i] == 1 ? wp : this.zona[i] == 2 ? wc : w; if (c.caj && o == this.B.Cajado) { const s = this.cv; s.q.slerp(Q, u); s.p.lerp(V.set(h(p, 3, 0), h(p, 3, 1), h(p, 3, 2)).divideScalar(32767), u); continue; } o.quaternion.slerp(Q, u); o.position.lerp(V.set(r.x + h(p, 3, 0) / 32767, r.y + h(p, 3, 1) / 32767, r.z + h(p, 3, 2) / 32767), u); }
    return c.mag[a] * (1 - k) + c.mag[a + 1] * k;
  }
  // efeitos do clipe da esquiva no tempo t
  effects(c, t) {
    const f = clamp(t / c.dur) * (c.n - 1), a = Math.min(Math.floor(f), c.n - 2), k0 = f - a, Q = this.tq[9];
    for (const n in c.fx) { const { passo, d } = c.fx[n], m = this.fxm[n], k = passo ? 0 : k0, h = e => (d[a * 11 + e] * (1 - k) + d[(a + 1) * 11 + e] * k) / 8192, x = h(7); if (!(m.visible = x > .01)) continue; m.position.set(h(0), h(1), h(2)); m.quaternion.set(h(3), h(4), h(5), h(6)).normalize(); m.scale.set(x, Math.max(.01, h(8)), Math.max(.01, h(9))); if (m.morphTargetInfluences) { m.morphTargetInfluences[0] = h(10); { const q = this.incl, V = this.tv[8]; V.set(m.position.x, 0, m.position.z).applyQuaternion(q); m.position.set(V.x, m.position.y + V.y, V.z); m.quaternion.copy(q); } } }
  }
  // leva a mão até um ponto deslocado (no espaço do peito) dobrando ombro e cotovelo; a mão guarda a direção que tinha
  reach(s, ox, oy, oz, hx, hy, hz) {
    const B = this.B, U = B['Braco_' + s], F = B['Antebraco_' + s], M = B['Mao_' + s], [, qF0, qH0, r, uI, keep] = this.tq, [E, H, T, d, e, v] = this.tv;
    const qU0 = this.tq[6].copy(U.quaternion); E.copy(F.position).applyQuaternion(U.quaternion); qF0.copy(U.quaternion).multiply(F.quaternion); H.copy(M.position).applyQuaternion(qF0).add(E); qH0.copy(qF0).multiply(M.quaternion);
    const l1 = E.length(), l2 = M.position.length(); T.copy(H); T.x += ox; T.y += oy; T.z += oz; const D = clamp(T.length(), .12, (l1 + l2) * .995); T.setLength(D); d.copy(T).divideScalar(D); const c = clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1); e.copy(E).addScaledVector(d, -E.dot(d)).normalize();
    v.copy(d).multiplyScalar(c * l1).addScaledVector(e, Math.sqrt(1 - c * c) * l1); r.setFromUnitVectors(E.normalize(), H.copy(v).normalize()); U.quaternion.premultiply(r);
    const w = this.tv[6].copy(M.position).applyQuaternion(this.tq[7].copy(U.quaternion).multiply(F.quaternion)); T.sub(v); r.setFromUnitVectors(w.normalize(), T.normalize()); const qF1 = this.tq[8].copy(r).multiply(this.tq[7]); F.quaternion.copy(uI.copy(U.quaternion).invert()).multiply(qF1).normalize();
    M.quaternion.copy(uI.copy(qF1).invert()).multiply(r.setFromEuler(this.eu.set(hx, hy, hz))).multiply(qH0).normalize();
    // as mangas não giram junto com o osso: continuam caindo
    const hang = (l, q1, q0) => { keep.copy(q1).invert().multiply(q0); const k = uI.identity().slerp(keep, .7); for (const i of this.manga[l + s]) { const b = this.list[i]; b.position.applyQuaternion(k); b.quaternion.premultiply(k); } };
    hang('Braco_', U.quaternion, qU0); hang('Antebraco_', qF1, qF0);
  }
  // em pé no cajado, como na prévia do Vitu: corpo um pouco de lado, pé direito na frente, joelhos dobrados, esfera na frente e braço esquerdo solto.
  // o = { k: quanto da pose, s: cajado da mão (0) para os pés (1), sz e sy: distância do cajado até os pés, c: agachar, m: mão esquerda soltando o cajado, ar: pernas encolhidas no pulo, v: velocidade de 0 a 1 }
  // voo: clipes de Vitu (Voo_Parar, Voo_Voar, Voo_Esquerda, Voo_Direita e Voo_Descer, que ao contrário vira a subida). Neles o cajado (cv) tem lugar próprio, fora da mão.
  // o: k = força, h = quanto o corpo baixa (o voo do clipe já vem acima do chão), d = ponto do Voo_Descer ou -1, v = velocidade, roll = curva, b = braço esquerdo solto
  voando(o, dt) {
    if (o.fim && (o.k -= dt / .25) <= 0) { this.vo = null; return; } const B = this.B, C = this.clips, cv = this.cv, k = smooth(0, 1, o.k), L = this.vl ??= [B.Quadril, B.Coluna, B.Peito, B.Braco_E, B.Antebraco_E, B.Mao_E], [qc, qi] = this.vq ??= [new THREE.Quaternion(), new THREE.Quaternion()], [u, v] = this.vv ??= [new V3(), new V3()];
    const mao = () => { qc.identity(); u.set(0, 0, 0); for (const b of L) { u.add(v.copy(b.position).applyQuaternion(qc)); qc.multiply(b.quaternion); } };
    mao(); cv.p.copy(B.Cajado.position).applyQuaternion(qc).add(u); cv.q.copy(qc).multiply(B.Cajado.quaternion);
    // o braço que segurava o cajado fica baixo e solto (pedido do Vitu; nos clipes ele vai erguido): guarda a pose dele antes dos clipes
    const A = this.vb ??= [...L.slice(3), ...[...this.manga.Braco_E, ...this.manga.Antebraco_E].map(i => this.list[i])].map(b => ({ b, q: new THREE.Quaternion(), p: new V3() }));
    if (o.b > 0) { this.reach('E', .02 + o.v * .03, -.235 + Math.sin(this.t * 1.7) * .008 + o.v * .02, -.13 - o.v * .06, 0, 0, 0); B.Mao_E.quaternion.slerp(qi.identity(), .85); for (const a of A) { a.q.copy(a.b.quaternion); a.p.copy(a.b.position); } }
    const tP = o.tP = ((o.tP || 0) + dt) % C.Voo_Parar.dur, tV = o.tV = ((o.tV || 0) + dt * (1 + o.v * .25)) % C.Voo_Voar.dur, vai = smooth(.08, .45, o.v), cur = smooth(.05, .32, Math.abs(o.roll)), ds = o.d < 0 ? 0 : o.dw;
    if (ds < 1) { this.blend(C.Voo_Parar, tP, k); if (vai > 0) this.blend(C.Voo_Voar, tV, vai * k); if (cur > 0) this.blend(o.roll < 0 ? C.Voo_Esquerda : C.Voo_Direita, tV, cur * k); }
    if (ds > 0) this.blend(C.Voo_Descer, o.d, ds * k);
    B.Quadril.position.y -= o.h; cv.p.y -= o.h * k; if (o.b > 0) for (const a of A) { a.b.quaternion.slerp(a.q, o.b); a.b.position.lerp(a.p, o.b); }
    mao(); qc.invert(); B.Cajado.position.copy(cv.p).sub(u).applyQuaternion(qc); B.Cajado.quaternion.copy(qc).multiply(cv.q);
  }
  // altura da sola mais baixa, para o pé encostar no chão ao andar
  sole() { let low = 9; const B = this.B, q = this.tq[1], v = this.tv[0], p = this.tv[1]; for (const s of 'DE') { q.copy(B.Quadril.quaternion); p.copy(B.Quadril.position); for (const k of ['Coxa_', 'Perna_', 'Pe_']) { const b = B[k + s]; p.add(v.copy(b.position).applyQuaternion(q)); q.multiply(b.quaternion); } const y = -PADS_Y - this.W[B['Pe_' + s].userData.i].y; for (const z of [-.06, .15]) low = Math.min(low, v.set(0, y, z).applyQuaternion(q).y + p.y); } return low; }
  // pés no degrau: cada pé sobe até o piso que está embaixo dele e o joelho dobra; parado, o quadril desce para o pé mais baixo alcançar o chão
  pisar(dt, parado) {
    const B = this.B, H = B.Quadril, R = this.root, c = Math.cos(R.rotation.y), s = Math.sin(R.rotation.y), p = this.pv ??= Array.from({ length: 7 }, () => new V3()), q = this.pq ??= Array.from({ length: 5 }, () => new THREE.Quaternion()), [f, v, E, d, e, T, up] = p, [qa, qi, r, qF, qM] = q, L = this.pl ??= { D: 0, E: 0, q: 0 }, on = this.chao && !this.dead;
    if (!on && L.D < .002 && L.E < .002 && L.q < .002) { L.D = L.E = L.q = 0; return; }
    const pe = k => { qa.copy(H.quaternion); f.copy(H.position); for (const b of ['Coxa_', 'Perna_', 'Pe_']) { f.add(v.copy(B[b + k].position).applyQuaternion(qa)); qa.multiply(B[b + k].quaternion); } const y = -PADS_Y - this.W[B['Pe_' + k].userData.i].y; let sola = 9; for (const z of [-.06, .15]) sola = Math.min(sola, v.set(0, y, z).applyQuaternion(qa).y + f.y); let g = -1e3; if (on) for (const z of parado > .9 ? [-.05, .15] : [-.05, .15, .28]) { v.set(0, 0, z).applyQuaternion(qa).add(f).multiplyScalar(PADS_S); g = Math.max(g, this.chao(R.position.x + v.x * c + v.z * s, R.position.z - v.x * s + v.z * c)); } return (g - R.position.y) / PADS_S - (sola + PADS_Y); };
    const a = { D: pe('D'), E: pe('E') }, k = 1 - Math.exp(-24 * dt); L.q += ((on ? clamp(-Math.min(a.D, a.E), 0, .34) * parado : 0) - L.q) * k; H.position.y -= L.q; qi.copy(H.quaternion).invert();
    for (const n of ['D', 'E']) {
      L[n] += ((on ? clamp(a[n] + L.q, 0, .62) : 0) - L[n]) * (a[n] + L.q > L[n] ? 1 - Math.exp(-45 * dt) : k); if (L[n] < .003) continue; const U = B['Coxa_' + n], F = B['Perna_' + n], M = B['Pe_' + n];
      E.copy(F.position).applyQuaternion(U.quaternion); qF.copy(U.quaternion).multiply(F.quaternion); qM.copy(qF).multiply(M.quaternion); T.copy(M.position).applyQuaternion(qF).add(E).add(up.set(0, L[n], 0).applyQuaternion(qi));
      const l1 = E.length(), l2 = M.position.length(), D = clamp(T.length(), .2, (l1 + l2) * .998); d.copy(T).normalize(); T.copy(d).multiplyScalar(D); e.copy(E).addScaledVector(up.set(0, 0, 1).applyQuaternion(qi), .12); e.addScaledVector(d, -e.dot(d)).normalize(); const w = clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1); v.copy(d).multiplyScalar(w * l1).addScaledVector(e, Math.sqrt(1 - w * w) * l1);
      r.setFromUnitVectors(E.normalize(), up.copy(v).normalize()); U.quaternion.premultiply(r); qF.copy(U.quaternion).multiply(F.quaternion); f.copy(M.position).applyQuaternion(qF).normalize(); r.setFromUnitVectors(f, T.sub(v).normalize()); qF.premultiply(r); F.quaternion.copy(U.quaternion).invert().multiply(qF).normalize(); M.quaternion.copy(qF).invert().multiply(qM).normalize();
    }
  }
  update(dt, vel) {
    dt = Math.min(dt, .05); const t = this.t += dt, B = this.B, sp = this.speed; this.hurt = Math.max(0, this.hurt - dt * 3); const br = Math.sin(t * 1.6);
    // esquiva: o clipe entra rápido e, se Pads já estiver andando, sai logo depois do impulso
    const z = this.dz; let dw = 0; if (z) { z.t += dt * ESQ.ritmo; const k = z.t / ESQ.dur; z.w = k < ESQ.fim ? Math.min(1, z.w + dt / .05) : sp > 1 || this.cast ? Math.max(0, z.w - dt / .14) : z.w; dw = smooth(0, 1, z.w) * (1 - smooth(.9, 1, k)); if (k >= 1 || this.dead) { this.dz = null; dw = 0; } }
    // caminhada e corrida do Vitu dividem o mesmo ponto do ciclo (ct, de 0 a 1), para os pés não se cruzarem na troca
    const v0 = z && z.t / ESQ.dur < ESQ.fim ? Math.min(sp, ANDA.v) : sp, run = this.rk = damp(this.rk, smooth(ANDA.v + .4, 6.6, v0), 12, dt), mv = smooth(0, 1.2, v0), abre = lerp(1, ANDA.passada, smooth(1, ANDA.v, v0) * (1 - run)); this.w = damp(this.w, mv, 11, dt);
    const tras = vel && vel.z < -.3 && !z && run < .1 ? -1 : 1; if (sp > .1) this.ct = (this.ct + 1 + tras * dt * lerp(clamp(v0 / (ANDA.solo * abre), .5, ANDA.ritmo) / this.walk.dur, 1.38 * clamp(v0 / 7.4, .7, 1) / this.run.dur, run)) % 1; else if (this.w < .02) this.ct = 0;
    const w = this.w, still = (1 - clamp(w * 1.6)) * (1 - dw) * (this.es ? 1 - this.es.w : 1) * (this.lz ? 1 - this.lz.w : 1) * (this.vr ? 1 - this.vr.w : 1); this.sample(this.ct, w, run, abre);
    // na caminhada sempre há um pé no chão
    if (w > .01 && run < .99) B.Quadril.position.y += (-PADS_Y - this.sole()) * (1 - run);
    let mag = 1; const e = this.es; let ew = 0;
    const g = this.vr; if (g) { // virada de costas: os passos do clipe mandam nas pernas até o giro acabar; depois a caminhada volta
      const virou = g.t >= VIRA.t1; g.t += dt * (virou ? VIRA.fim : g.r); g.m = Math.min(1, g.m + dt / .07); if (g.m >= 1) g.ant = null; const vai = g.sai || (virou && sp > .5 ? .13 : 0); if (vai) g.w -= dt / vai; else g.w = Math.min(1, g.w + dt / .07);
      if (g.w <= 0 || g.t >= g.c.dur || this.dead) this.vr = null; else { const u = smooth(0, 1, g.w); if (g.ant) this.blend(g.c, g.ant, u); mag = 1 + (this.blend(g.c, g.t, g.ant ? u * g.m : u) - 1) * u; ew = u; }
    }
    if (e) { // escudo
      const vel = e.f == 'Erguer' ? 1.35 : 1; e.t += dt * vel; e.m = Math.min(1, e.m + dt / .08); if (e.ant) { if (e.m >= 1) e.ant = null; else e.ant.t += dt; }
      const fim = e.t >= e.c.dur; if (fim && e.f == 'Manter') e.t %= e.c.dur; else if (fim && e.f != 'Baixar') this.fase('Manter');
      const vai = e.sai || (e.f == 'Baixar' ? fim ? .08 : sp > 2.5 && e.t > .2 ? .16 : 0 : 0); if (vai) e.w -= dt / vai; else e.w = Math.min(1, e.w + dt / .08);
      if (e.w <= 0 || this.dead) { this.es = null; if (!z) this.semFx(); } else { const ew0 = ew; ew = smooth(0, 1, e.w); const wp = ew * (1 - mv), wc = ew * (1 - .6 * mv); if (e.ant) this.blend(e.ant.c, e.ant.t, ew, wp, wc); const k = ew * e.m; mag = 1 + (this.blend(e.c, e.t, e.ant ? k : ew, e.ant ? wp * e.m : wp, e.ant ? wc * e.m : wc) - 1) * ew; ew = Math.max(ew, ew0); }
    }
    const l = this.lz; if (l) { // lançamento de magia
      l.t += dt * l.r; l.m = Math.min(1, l.m + dt / .07); if (l.ant) { l.ant.t += dt; if (l.m >= 1) l.ant = null; } const k = l.t / l.c.dur, vai = l.sai || (l.t > .64 && sp > 1 ? .18 : 0); if (vai) l.w -= dt / vai; else l.w = Math.min(1, l.w + dt / .05);
      if (l.w <= 0 || k >= 1 || this.dead) { this.lz = null; if (!this.dz && !this.es) this.semFx(); }
      else { const u = smooth(0, 1, l.w) * (1 - smooth(.9, 1, k)), wp = u * (1 - mv), wc = u * (1 - .6 * mv); if (l.ant) this.blend(l.c, l.ant.t, u, wp, wc); const m = l.ant ? l.m : 1; mag += (this.blend(l.c, l.t, u * m, wp * m, wc * m) - mag) * u; ew = Math.max(ew, u); }
    }
    if (dw > 0) mag += (this.blend(z.c, z.t, dw) - mag) * dw;
    if (this.dz) { this.effects(z.c, z.t); this.fx.rotation.y = z.yaw - this.root.rotation.y; } else if (this.lz) { this.effects(this.lz.c, this.lz.t); this.fx.rotation.y = 0; } else if (this.es) { this.effects(this.es.c, this.es.t); this.fx.rotation.y = 0; if (this.es.sai) this.fxm.Ancora_Escudo.scale.multiplyScalar(ew); } this.fx.visible = !!(this.dz || this.es || this.lz);
    B.Quadril.position.y += br * .0025 * still; B.Quadril.position.x += Math.sin(t * .55) * .006 * still;
    if (still > .01) { const e = Math.sin(t * .55) * .006 * still; this.add('Coxa_D', 0, 0, -e / .86); this.add('Coxa_E', 0, 0, -e / .86); }
    let wind = 0, out = 0, both = 0; if (this.cast) { const c = this.cast; c.t += dt; const k = c.t / c.d; wind = smooth(0, .28, k) * (1 - smooth(.28, .42, k)); out = smooth(.26, .42, k) * (1 - smooth(.7, 1, k)); both = c.both ? 1 : 0; if (k >= 1) this.cast = null; }
    const f = this.cast ? 28 : 12, W_ = this.s('w', wind, f, dt), O = this.s('o', out, f, dt), BW = this.s('bw', wind * both, f, dt), BO = this.s('bo', out * both, f, dt), hu = this.s('h', this.hurt, 16, dt), dd = this.s('d', this.dead ? 1 : 0, 5, dt);
    this.add('Coluna', -hu * .16 + dd * .1, -W_ * .10 + O * .16, 0); this.add('Peito', -hu * .14 + br * .012 * still + O * .07 - W_ * .06 - BW * .08 + BO * .14, -W_ * .14 + O * .26, 0);
    this.add('Pescoco', hu * .1, -O * .18, 0); this.add('Cabeca', br * .008 * still + hu * .18 - dd * .25, -O * .2 + Math.sin(t * .5) * .07 * still, Math.sin(t * .37) * .02 * still);
    // mão direita lança a magia; a esquerda segura o cajado, que sobe e bate no chão nas magias fortes
    this.reach('D', W_ * -.02 + O * .17, br * .004 * still + W_ * .10 + O * .07 - dd * .30, -W_ * .15 + O * .24 - dd * .12, O * .55, O * .2, 0);
    this.reach('E', -BW * .04 + dd * .05, BW * .20 - BO * .02 + dd * -.12, BW * .06 + BO * .05, BW * -.18 + BO * .10, 0, 0);
    // parada: a mão da esfera desce e fica solta ao lado do corpo (pedido do Vitu). A esfera só existe enquanto Pads usa magia e mais um instante (usa); na cena final (cena) fica tudo como era
    const usa = this.usa = this.lz || this.cast || this.es || this.cena ? SOLTA.dura : Math.max(0, this.usa - dt), so = this.solta = damp(this.solta, usa > 0 || this.dead || this.dz || this.vr || this.vo && !this.vo.fim ? 0 : 1, usa > 0 ? 16 : 5, dt), kb = smooth(0, 1, so) * (1 - clamp(w * 1.6));
    if (kb > .001) { this.reach('D', SOLTA.x * kb, (SOLTA.y + br * .004) * kb, SOLTA.z * kb, 0, 0, 0); B.Mao_D.quaternion.slerp(this.tq[10].setFromEuler(this.eu.set(...SOLTA.mao)), kb); }
    const fe = this.fecho = damp(this.fecho, usa > 0 && !this.dead ? 0 : 1, usa > 0 ? 24 : 7, dt); this.dedos(fe < .01 ? 0 : fe > .99 ? 1 : fe); // sem esfera, a mão fica fechada (pedido do Vitu)
    if (this.vo) this.voando(this.vo, dt);
    // pano: mola que segue a velocidade, mais o vento
    const tg = _d.set(0, 0, 0); if (vel) { tg.copy(vel).multiplyScalar(-.030); tg.z *= 1 - .85 * clamp(w * 1.3); tg.multiplyScalar((1 - dw) * (1 - ew)); } tg.clampLength(0, .22); if (this.vo) tg.set(-this.vo.roll * .12, 0, -this.vo.k * (.03 + this.vo.v * .12)); this.swayV.addScaledVector(_a.copy(tg).sub(this.sway), dt * 70); this.swayV.multiplyScalar(Math.exp(-9 * dt)); this.sway.addScaledVector(this.swayV, dt);
    const S = this.sway, up = S.lengthSq() * 1.2, wv = .010 * still + .004, qi = this.tq[2].copy(B.Quadril.quaternion).invert(), v = this.tv[7];
    for (const [i, h, a, b] of this.pano) { if (h < .001) continue; v.set((S.x + Math.sin(t * 1.25 + a) * wv) * h, (up + Math.sin(t * 1.7 + b) * .002) * h, (S.z + Math.sin(t * 1.05 + a + b) * wv) * h); this.list[i].position.add(v.applyQuaternion(qi)); }
    this.add('Bolsa', S.z * .8 + Math.sin(t * 1.3) * .012 * still, 0, -S.x * .8);
    this.pisar(dt, 1 - mv);
    if (this.dead) { this.deadK = Math.min(1, this.deadK + dt * 1.1); const k = smooth(0, 1, this.deadK); this.body.rotation.x = -k * 1.42; this.body.position.y = k * .30; } else { this.deadK = 0; this.body.rotation.x = 0; this.body.position.y = 0; } 
    const k = this.ok = damp(this.ok, usa > 0 ? this.orbK : 0, usa > 0 ? 26 : 7, dt); this.orb.scale.setScalar(Math.max(.001, k * mag)); this.orb.visible = k > .03; this.orb.position.y += Math.sin(t * 2.1) * .006 * still; this.root.updateMatrixWorld(true);
  }
  handWorld(o) { return (this.lz ? this.fxm.Ancora_Magia : this.palm).getWorldPosition(o); }
}
