// ===== Sons: tudo feito por código, sem nenhum arquivo de áudio =====
// Cada som é "gravado" uma vez, na abertura, por um OfflineAudioContext (fora da linha principal do jogo), já com eco e tudo.
// Durante o jogo só toca a gravação pronta: um som custa um leitor e um volume, em vez de dezenas de osciladores ao vivo.
// Para mudar um som, mexa na receita dele em SONS. Para mudar só a altura, mexa no volume da receita (todas saem com a mesma força antes do volume).
class Estudio { // ferramentas para desenhar um som dentro de uma gravação
  constructor(c, out, R) { this.c = c; this.out = out; this.r = R; }
  j(x, k = .06) { return x * (1 + (this.r() * 2 - 1) * k); } // varia um número, para as versões não ficarem iguais
  curva(p, f, t, d) { if (!Array.isArray(f)) { p.value = f; return; } p.setValueAtTime(f[0], t); for (let i = 1; i < f.length; i++) p.exponentialRampToValueAtTime(f[i], t + d * i / (f.length - 1)); }
  vol(t, d, v, a = .005, s = 0, out = this.out) { const g = this.c.createGain(), p = g.gain; a = Math.min(a, d * .9); p.setValueAtTime(0, 0); p.setValueAtTime(0, t); p.linearRampToValueAtTime(v, t + a); if (s) p.setValueAtTime(v, t + a + (d - a) * s); p.exponentialRampToValueAtTime(v * .0012, t + d); p.linearRampToValueAtTime(0, t + d + .006); g.connect(out); return g; }
  filtro(tp, f, q, t, d, out) { const b = this.c.createBiquadFilter(); b.type = tp; b.Q.value = q; this.curva(b.frequency, f, t, d); b.connect(out); return b; }
  // nota: f é uma frequência ou uma lista por onde ela desliza
  o(f, t, d, v, { tp = 'sine', a, s, lp, vib, am, out } = {}) { let g = this.vol(t, d, v, a, s, out); if (am) { const m = this.c.createGain(); m.gain.value = 1 - am[1] / 2; this.lfo(am[0], am[1] / 2, m.gain, t, d); m.connect(g); g = m; } if (lp) g = this.filtro('lowpass', lp, .7, t, d, g); const o = this.c.createOscillator(); o.type = tp; this.curva(o.frequency, f, t, d); if (vib) this.lfo(vib[0], vib[1], o.detune, t, d); o.connect(g); o.start(t); o.stop(t + d + .01); return o; }
  lfo(f, v, p, t, d) { const o = this.c.createOscillator(), g = this.c.createGain(); o.frequency.value = f; g.gain.value = v; o.connect(g); g.connect(p); o.start(t); o.stop(t + d + .01); }
  chia() { const c = this.c; if (!this.nb) { const b = this.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = this.r() * 2 - 1; } const s = c.createBufferSource(); s.buffer = this.nb; s.loop = true; return s; }
  // chiado filtrado
  n(t, d, v, f, { tp = 'bandpass', q = 1, a, s, am, out } = {}) { let g = this.vol(t, d, v, a, s, out); if (am) { const m = this.c.createGain(); m.gain.value = 1 - am[1] / 2; this.lfo(am[0], am[1] / 2, m.gain, t, d); m.connect(g); g = m; } const x = this.chia(); x.connect(this.filtro(tp, f, q, t, d, g)); x.start(t, this.r() * 1.9); x.stop(t + d + .01); }
  sino(f, t, d, v) { for (const [k, w, e] of [[1, 1, 1], [2.003, .35, .6], [2.76, .18, .4], [5.4, .07, .18]]) if (f * k < 11000) this.o(f * k, t, d * e, v * w, { a: .003 }); }
  corda(f, t, d, v) { this.o([f * 1.012, f], t, d, v, { tp: 'triangle', a: .002 }); this.o(f * 2, t, d * .5, v * .3, { a: .002 }); this.n(t, .025, v * .5, f * 5, { q: 2, a: .001 }); }
  // garganta: fio de voz áspero passando por ressonâncias (rosnado, uivo, rugido)
  voz(t, d, f, form, { v = .5, a = .05, s = .4, tp = 'sawtooth', grit = 0, am, sopro = .2, forca = 0, vib } = {}) {
    const c = this.c, env = this.vol(t, d, v, a, s), e = c.createGain(); let ent = e; for (const [ff, q, g] of form) { const k = c.createGain(); k.gain.value = g; k.connect(env); e.connect(this.filtro('bandpass', ff, q, t, d, k)); }
    if (am) { const m = c.createGain(); m.gain.value = 1 - am[1] / 2; this.lfo(am[0], am[1] / 2, m.gain, t, d); this.lfo(am[0] * 1.37, am[1] / 5, m.gain, t, d); m.connect(ent); ent = m; }
    if (forca) { const w = c.createWaveShaper(), n = 257, k = new Float32Array(n); for (let i = 0; i < n; i++) k[i] = Math.tanh((i / 128 - 1) * forca); w.curve = k; w.connect(ent); ent = w; }
    for (const [m, g] of [[1, 1], [1.007, .6]]) { const o = c.createOscillator(), h = c.createGain(); o.type = tp; h.gain.value = g; this.curva(o.frequency, Array.isArray(f) ? f.map(x => x * m) : f * m, t, d); if (vib) this.lfo(vib[0], vib[1], o.detune, t, d); if (grit) { const x = this.chia(), l = this.filtro('lowpass', 45, .7, t, d, (() => { const q = c.createGain(); q.gain.value = grit * 14; q.connect(o.detune); return q; })()); x.connect(l); x.start(t, this.r()); x.stop(t + d); } o.connect(h); h.connect(ent); o.start(t); o.stop(t + d + .01); }
    if (sopro) { const x = this.chia(), h = c.createGain(); h.gain.value = sopro; x.connect(h); h.connect(ent); x.start(t, this.r()); x.stop(t + d + .01); }
  }
}
// notas da música do jogo (ré menor), para as magias combinarem com ela
const NT = [293.7, 349.2, 392, 440, 523.3, 587.3, 698.5, 784, 880, 1046.5, 1174.7, 1396.9, 1568, 1760, 2093];
// receita: [segundos, versões, volume, função(k, i), extras]. rev: [segundos de eco, quanto]; st: estéreo; sr: qualidade; min: espera entre dois iguais; laco: repete sem emenda; r: variação do tom
const SONS = {
  // ---- botões e telas
  passa: [.08, 1, .05, k => { k.o([1500, 1750], 0, .05, .5, { a: .004 }); }, { min: .05 }],
  clica: [.3, 1, .15, k => { k.corda(NT[5], 0, .22, .5); k.corda(NT[8], .045, .24, .35); }, {}],
  liga: [.16, 1, .10, k => { k.o([700, 950], 0, .1, .5, { tp: 'triangle' }); k.n(0, .02, .3, 3000, { a: .001 }); }, {}],
  mapaAbre: [.55, 1, .13, k => { k.n(0, .2, .5, [900, 2600], { q: .8, a: .06 }); k.n(.13, .3, .4, [2800, 1100], { q: .9, a: .05, am: [31, .7] }); k.o([140, 90], .3, .14, .4); }, {}],
  mapaFecha: [.4, 1, .11, k => { k.n(0, .22, .5, [2600, 800], { q: .9, a: .04, am: [27, .6] }); k.o([150, 80], .18, .14, .5); }, {}],
  marca: [.4, 1, .14, k => { k.sino(NT[8], 0, .35, .4); k.o([200, 120], 0, .08, .3); }, {}],
  comeca: [3.2, 1, .30, k => { [0, 3, 5, 7, 10].forEach((n, i) => k.sino(NT[n], i * .11, 2 - i * .1, .3)); k.o([73.4, 73.4], 0, 2.4, .5, { a: .3 }); k.n(0, 1.8, .14, [500, 4500], { q: 1.2, a: .9 }); }, { rev: [2, .5], st: 1 }],
  nega: [.3, 1, .13, k => { k.o([170, 150], 0, .1, .5, { tp: 'triangle' }); k.o([140, 118], .1, .16, .5, { tp: 'triangle' }); }, { min: .35 }],
  falaPads: [.32, 3, .07, (k, i) => { const f = [[262, 294], [294, 262], [247, 277]][i]; f.forEach((x, n) => k.voz(n * .1, .13, [x, x * 1.05], [[520, 3, 1], [1500, 5, .4]], { tp: 'triangle', a: .02, sopro: .04 })); }, { min: .1 }],
  falaNyx: [.36, 3, .07, (k, i) => { for (let n = 0; n < 4; n++) k.corda(NT[[9, 7, 8, 10, 8, 9][(n + i) % 6]] * k.j(1, .01), n * .055, .13, .4); k.n(0, .25, .08, 5200, { am: [23, 1] }); }, { min: .1 }],
  // ---- passos de Pads
  grama: [.2, 5, .055, k => { k.n(0, k.j(.10, .3), .5, [k.j(1500, .2), 700], { q: .7, a: .012 }); k.n(k.j(.045, .3), .09, .3, k.j(3400, .2), { q: .8, a: .015 }); k.o([95, 60], 0, .06, .35); }, { min: .12 }],
  terra: [.18, 4, .06, k => { k.o([k.j(120), 55], 0, .08, .7); k.n(0, .07, .4, [900, 350], { q: .7, a: .003 }); for (let i = 0; i < 4; i++) k.n(.02 + k.r() * .08, .012, .22, k.j(3200, .4), { a: .001 }); }, { min: .12 }],
  pedra: [.18, 4, .06, k => { k.n(0, .018, .7, k.j(2400, .2), { q: 1.4, a: .001 }); k.o([k.j(210), 95], 0, .06, .6); k.n(.03, .06, .18, k.j(4200, .2), { q: .8, a: .01 }); }, { min: .12 }],
  madeira: [.24, 4, .08, k => { const f = k.j(150, .12); k.o([f * 1.15, f], 0, .13, .7, { a: .002 }); k.o(f * 2.42, 0, .07, .3, { a: .002 }); k.n(0, .02, .4, 1100, { a: .001 }); k.n(.05, .04, .1, 2200, { a: .01 }); }, { min: .12 }],
  agua: [.42, 4, .09, k => { k.n(0, .2, .5, [k.j(1700, .2), 600], { q: .7, a: .012 }); for (let i = 0; i < 5; i++) { const f = 450 + k.r() * 900; k.o([f, f * 1.7], .04 + k.r() * .24, .05, .16, { a: .004 }); } }, { min: .12 }],
  salao: [.8, 4, .065, k => { k.n(0, .016, .7, k.j(1900, .2), { q: 1.2, a: .001 }); k.o([k.j(185), 85], 0, .07, .7); }, { min: .12, rev: [.75, .28] }],
  // ---- magias de Pads: baixas e com várias versões, para não cansar
  conjura: [.36, 3, .05, (k, i) => { k.n(0, .3, .4, [k.j(700), 3200], { q: 2.5, a: .2 }); k.o([NT[i], NT[i] * 2], 0, .3, .25, { a: .18 }); }, {}],
  raio: [.6, 5, .115, (k, i) => { k.o([k.j(820), 230], 0, .17, .4, { tp: 'triangle', a: .003 }); k.o([k.j(190), 65], 0, .13, .5); k.n(0, .16, .28, [k.j(5200, .15), 1100], { q: 1.1, a: .004 }); k.sino(NT[[8, 10, 9, 11, 7][i]], .015, .4, .10); }, { rev: [.5, .22] }],
  raioBate: [.6, 4, .11, (k, i) => { k.n(0, .12, .5, [2600, 320], { tp: 'lowpass', a: .002 }); k.o([k.j(300), 80], 0, .13, .5); for (let n = 0; n < 5; n++) k.n(.02 + k.r() * .16, .014, .3, 2800 + k.r() * 4000, { q: 3, a: .001 }); k.sino(NT[[12, 10, 13, 11][i]], .02, .3, .10); }, { rev: [.5, .2], min: .06 }],
  teia: [.8, 3, .13, (k, i) => { k.n(0, .32, .4, [650, k.j(3600)], { q: 1.5, a: .07 }); [[3, 5, 8], [2, 4, 7], [3, 6, 8]][i].forEach((n, q) => k.corda(NT[n], .02 + q * .05, .4, .24)); }, { rev: [.7, .25] }],
  teiaPega: [.9, 3, .14, (k, i) => { k.n(0, .16, .5, [1800, 260], { tp: 'lowpass', a: .003 }); k.o([150, k.j(330)], .04, .3, .2, { tp: 'sawtooth', lp: 900, am: [34, .9], a: .05 }); for (let n = 0; n < 5; n++) k.corda(NT[9 - n + i % 2], .05 + n * .045, .35, .13); }, { rev: [.7, .25] }],
  aranha: [1, 3, .13, (k, i) => { k.o([110, k.j(230)], 0, .45, .5, { a: .1, tp: 'triangle' }); k.n(0, .35, .2, [500, 2400], { q: 2, a: .2 }); for (let n = 0; n < 10; n++) k.n(.12 + n * .035 + k.r() * .015, .014, .35, 2400 + k.r() * 2600, { q: 5, a: .001 }); k.sino(NT[5 + i], .3, .5, .16); }, { rev: [.6, .25] }],
  aranhaAnda: [.42, 4, .05, k => { for (let n = 0; n < 9; n++) k.n(n * .042 + k.r() * .02, .013, .4 + k.r() * .4, 2300 + k.r() * 2800, { q: 6, a: .001 }); }, {}],
  estouro: [1.2, 3, .20, (k, i) => { k.o([k.j(170), 42], 0, .5, .8, { a: .003 }); k.n(0, .45, .5, [k.j(2600), 160], { tp: 'lowpass', a: .003 }); for (let n = 0; n < 5; n++) k.sino(NT[6 + (n * 3 + i) % 8], .03 + n * .04, .4, .07); }, { rev: [.9, .3], min: .1 }],
  novaCarga: [.42, 2, .10, k => { k.o([k.j(75), 230], 0, .33, .6, { a: .25, tp: 'triangle' }); k.n(0, .34, .35, [350, 3000], { q: 2, a: .28 }); }, {}],
  nova: [2.4, 3, .27, (k, i) => { k.n(0, .03, .5, 1300, { a: .001 }); k.o([k.j(130), 31], 0, 1, 1, { a: .003 }); k.n(0, .9, .5, [k.j(2300), 110], { tp: 'lowpass', a: .004 }); [[0, 3, 5], [0, 4, 6], [1, 3, 7]][i].forEach(n => k.o([NT[n], NT[n] * .985], .02, 1.3, .1, { tp: 'sawtooth', lp: [2200, 350], a: .05 })); for (let n = 0; n < 7; n++) k.sino(NT[14 - n * 2 + i], .05 + n * .055, .5, .05); }, { rev: [1.6, .35], st: 1 }],
  escudoSobe: [.8, 3, .11, (k, i) => { k.n(0, .3, .3, [500, 2500], { q: 1.6, a: .12 }); [0, 2, 3, 5].forEach((n, q) => k.corda(NT[n + i], q * .035, .5, .2)); k.o([NT[i] / 2, NT[i]], 0, .5, .3, { a: .12 }); }, { rev: [.6, .25] }],
  escudoDesce: [.5, 2, .06, (k, i) => { [5, 3, 1].forEach((n, q) => k.corda(NT[n + i], q * .045, .3, .2)); k.n(0, .25, .2, [2200, 500], { q: 1.5, a: .02 }); }, { rev: [.4, .2] }],
  bloqueia: [.9, 4, .17, (k, i) => { k.o([k.j(240), 95], 0, .18, .7, { a: .002 }); k.n(0, .07, .5, [2600, 700], { a: .002 }); [0, 1.5, 2.67].forEach(m => k.o(k.j(330 + i * 22, .02) * m || 210, 0, .5, .14, { a: .002, vib: [9, 25] })); }, { rev: [.7, .25], min: .08 }],
  perfeito: [1.3, 1, .20, k => { [5, 8, 10, 12].forEach((n, i) => k.sino(NT[n], i * .04, .9, .3)); k.o([90, 45], 0, .3, .5); }, { rev: [1, .3], min: .2 }],
  quebra: [1.4, 1, .24, k => { k.o([220, 45], 0, .4, .7); k.n(0, .3, .5, [4200, 500], { a: .002 }); for (let n = 0; n < 14; n++) k.sino(1500 + k.r() * 3500, .02 + k.r() * .45, .2 + k.r() * .2, .10); [7, 5, 3, 1].forEach((n, q) => k.corda(NT[n], .05 + q * .06, .4, .2)); }, { rev: [.8, .25] }],
  escudoVolta: [.9, 1, .08, k => { [3, 5, 8].forEach((n, i) => k.sino(NT[n], i * .07, .6, .3)); }, { rev: [.7, .3] }],
  esquiva: [.6, 4, .11, (k, i) => { k.n(0, .3, .6, [k.j(450), k.j(2300, .15), 700], { q: 1, a: .07 }); k.n(.03, .22, .2, 1500, { am: [k.j(26, .2), 1], a: .04 }); k.sino(NT[8 + i], .06, .35, .06); }, { rev: [.4, .2] }],
  // voo: o cajado se solta e acorda (sobe), assenta de volta na mão (desce); vento e canto do cajado são contínuos, mais fortes com a velocidade
  vooSobe: [2.2, 2, .15, (k, i) => { k.n(0, .3, .35, [900, 2600], { q: 1.4, a: .12 }); [0, 3, 5, 7, 10].forEach((n, q) => k.sino(NT[n + i], .26 + q * .06, .9, .2)); k.o([k.j(95), 190, 380], .3, .85, .45, { a: .3, tp: 'triangle' }); k.n(.45, .9, .5, [350, k.j(2600), 900], { q: 1.1, a: .35 }); k.o([140, 60], .88, .22, .5, { a: .004 }); }, { rev: [1.2, .35], st: 1 }],
  vooDesce: [1.8, 2, .12, (k, i) => { k.n(0, .55, .45, [1800, 380], { q: 1.1, a: .08 }); k.o([330, 110], 0, .6, .3, { a: .06, tp: 'triangle' }); [8, 5, 3].forEach((n, q) => k.sino(NT[n + i], .1 + q * .08, .8, .18)); k.o([150, 62], .54, .16, .6, { a: .004 }); k.corda(NT[3 + i], .62, .5, .25); }, { rev: [1, .3], st: 1 }],
  // ---- vida de Pads
  acerta: [.26, 4, .12, k => { k.n(0, .09, .6, [k.j(1300, .2), 300], { q: .8, a: .002 }); k.o([k.j(170), 65], 0, .11, .7); }, { min: .05 }],
  dor: [.4, 3, .22, k => { k.o([k.j(190), 60], 0, .2, .8, { a: .002 }); k.n(0, .12, .5, [900, 200], { q: .8, a: .002 }); k.n(.05, .2, .18, [2400, 900], { q: 1.2, a: .04 }); }, { min: .15 }],
  morre: [3.2, 1, .26, k => { [7, 5, 4, 3, 0].forEach((n, i) => k.corda(NT[n], i * .2, 1, .32)); k.o([110, 36], 0, 2.2, .6, { a: .02 }); k.n(.1, 1.6, .16, [1800, 200], { q: 1, a: .1 }); }, { rev: [2, .45], st: 1 }],
  volta: [2.2, 1, .18, k => { [0, 3, 5, 8].forEach((n, i) => k.sino(NT[n], i * .1, 1.2, .3)); k.n(0, .9, .16, [500, 3200], { q: 1.5, a: .6 }); }, { rev: [1.5, .4], st: 1 }],
  coracao: [.55, 1, .15, k => { k.o([72, 42], 0, .16, .9, { a: .012 }); k.o([62, 38], .2, .18, .6, { a: .012 }); }, { sr: 22050, r: 0 }],
  pocaoVida: [1.1, 1, .17, k => { k.n(0, .03, .4, 1800, { q: 3, a: .001 }); for (let i = 0; i < 4; i++) k.o([240 + i * 40, 420 + i * 60], .06 + i * .11, .09, .5, { a: .015 }); [4, 6, 8].forEach((n, i) => k.sino(NT[n], .42 + i * .06, .5, .16)); }, { rev: [.5, .2] }],
  pocaoMana: [1.1, 1, .17, k => { k.n(0, .03, .4, 2300, { q: 3, a: .001 }); for (let i = 0; i < 4; i++) k.o([330 + i * 50, 620 + i * 70], .06 + i * .1, .08, .45, { a: .015 }); [7, 10, 12].forEach((n, i) => k.sino(NT[n], .4 + i * .07, .5, .13)); }, { rev: [.5, .25] }],
  // ---- achados e missão
  pocao: [.6, 1, .13, k => { k.sino(1900, 0, .25, .3); k.sino(2350, .07, .3, .25); k.o([300, 520], .04, .09, .2); }, { rev: [.4, .2] }],
  flor: [.8, 3, .13, (k, i) => { k.n(0, .12, .4, [3200, 1500], { q: .8, a: .02, am: [40, .8] }); k.sino(NT[8 + i], .08, .5, .24); k.sino(NT[10 + i], .15, .45, .16); }, { rev: [.5, .25] }],
  lua: [2.4, 1, .20, k => { [5, 7, 8, 10, 12].forEach((n, i) => k.sino(NT[n], i * .085, 1.5, .3)); k.o(NT[0], 0, 1.6, .22, { a: .35 }); }, { rev: [1.8, .5], st: 1 }],
  pagina: [2.4, 1, .20, k => { k.n(0, .16, .3, [1200, 3600], { q: .8, a: .03, am: [37, .7] }); [3, 5, 7, 8].forEach((n, i) => k.corda(NT[n], .12 + i * .12, 1.2, .32)); k.sino(NT[12], .62, 1.2, .16); }, { rev: [1.5, .4], st: 1 }],
  missao: [2.4, 1, .19, k => { [[0, 0], [3, .16], [5, .32], [7, .32], [8, .5]].forEach(([n, t]) => { k.o(NT[n], t, 1.4, .24, { tp: 'triangle', a: .02 }); k.sino(NT[n] * 2, t, .9, .08); }); }, { rev: [1.4, .35], st: 1, min: .5 }],
  nivel: [2.4, 1, .20, k => { [0, 3, 5, 8, 10].forEach((n, i) => { k.o(NT[n], i * .075, 1.4 - i * .1, .2, { tp: 'sawtooth', lp: [1800, 500], a: .02 }); k.sino(NT[n], i * .075, 1.2, .2); }); k.n(.2, 1, .12, [2500, 7000], { q: 1, a: .3 }); }, { rev: [1.4, .35], st: 1, min: .5 }],
  santuario: [2.8, 1, .20, k => { [0, 4, 5, 8].forEach((n, i) => k.sino(NT[n], i * .16, 2, .3)); k.o([146.8, 146.8], 0, 2.2, .35, { a: .6 }); k.n(.1, 1.6, .10, [900, 3800], { q: 2, a: .9 }); }, { rev: [2, .5], st: 1 }],
  portal: [1.7, 1, .20, k => { k.n(0, 1.1, .5, [250, 2800, 500], { q: 1.8, a: .3, am: [13, .5] }); k.o([90, 420, 120], 0, 1.1, .35, { a: .25, tp: 'triangle' }); [3, 7, 10].forEach((n, i) => k.sino(NT[n], .3 + i * .06, .8, .10)); }, { rev: [1.2, .4], st: 1 }],
  viaja: [1.7, 1, .18, k => { k.n(0, .9, .4, [300, 3600], { q: 1.6, a: .55 }); k.o([110, 440], 0, .8, .35, { a: .5, tp: 'triangle' }); [5, 8, 10, 12].forEach((n, i) => k.sino(NT[n], .1 + i * .08, .8, .14)); }, { rev: [1.2, .45], st: 1 }],
  chega: [1.8, 1, .16, k => { k.n(0, .5, .35, [3000, 500], { q: 1.4, a: .03 }); [8, 5, 3].forEach((n, i) => k.sino(NT[n], .05 + i * .08, 1.1, .25)); }, { rev: [1.2, .4], st: 1 }],
  vence: [4.4, 1, .30, k => { [[0, 0], [3, 0], [5, 0], [1, .55], [4, .55], [6, .55], [3, 1.1], [5, 1.1], [8, 1.1], [10, 1.1]].forEach(([n, t]) => { const d = t > 1 ? 2.4 : 1; k.o(NT[n], t, d, .16, { tp: 'sawtooth', lp: [1500, 500], a: .05, s: .3 }); k.sino(NT[n] * 2, t, d * .7, .07); }); [0, .55, 1.1].forEach(t => k.o([80, 40], t, .5, .6)); }, { rev: [2, .4], st: 1 }],
  // ---- final do jogo, em ré maior como a música dele
  teiaCeu: [9.5, 1, .15, k => { const M = [293.7, 370, 440, 587.3, 740, 880, 1174.7, 1480, 1760]; for (let n = 0; n < 26; n++) k.corda(M[Math.min(8, Math.floor(n / 3.6) + n % 3)] * k.j(1, .002), n * .27 * (1 - n * .004), 1.6, .2); for (let n = 0; n < 5; n++) k.sino(M[4 + n], .1 + n * .28, 1.8, .18); k.n(0, 7.4, .07, [600, 5200], { q: 1.4, a: 5 }); }, { rev: [2.2, .5], st: 1 }],
  carinho: [6, 1, .11, k => { [146.8, 220, 293.7, 370].forEach((f, i) => k.o(f, i * .12, 4.6, .3, { tp: 'triangle', a: .9, s: .2 })); [587.3, 740, 880].forEach((f, i) => k.sino(f, .5 + i * .3, 2, .12)); }, { rev: [2.4, .5], st: 1 }],
  frase: [2.6, 3, .06, (k, i) => { k.sino([587.3, 740, 880][i], 0, 1.8, .35); k.sino([880, 1174.7, 1480][i], .16, 1.5, .14); }, { rev: [2, .5], st: 1, r: 0 }],
  // ---- lobos
  loboRosna: [.95, 3, .13, k => k.voz(0, k.j(.8, .1), [k.j(92), k.j(112), 80], [[330, 3, 1], [860, 4, .7], [2100, 5, .3]], { a: .12, am: [k.j(27, .15), .8], grit: 12, sopro: .35, forca: 3 }), { min: .45 }],
  loboUiva: [3.4, 2, .15, (k, i) => k.voz(0, 2.6, i ? [270, 430, 455, 440, 300] : [300, 500, 520, 480, 330], [[480, 2.5, 1], [980, 5, .4]], { tp: 'triangle', a: .35, s: .5, sopro: .05, vib: [5, 14], grit: 1.5 }), { rev: [2.4, .55], min: 9, r: .04 }],
  loboSalta: [.45, 3, .15, k => { k.voz(0, .3, [k.j(150), 210, 120], [[480, 3, 1], [1250, 4, .7]], { a: .02, am: [38, .7], grit: 14, sopro: .4, forca: 4 }); k.n(.04, .28, .25, [500, 1700, 600], { a: .1 }); }, { min: .2 }],
  loboMorde: [.3, 4, .13, k => { k.voz(0, .16, [k.j(170), 110], [[600, 3, 1], [1600, 4, .6]], { a: .01, am: [45, .6], grit: 12, sopro: .4, forca: 4 }); k.n(.11, .02, .7, k.j(2200, .2), { q: 2, a: .001 }); k.o([420, 180], .11, .04, .4); }, { min: .15 }],
  loboDor: [.32, 4, .10, k => k.voz(0, k.j(.22, .2), [k.j(620), k.j(900), 420], [[900, 2.5, 1], [1900, 4, .5]], { tp: 'triangle', a: .012, sopro: .1, grit: 5 }), { min: .5 }],
  loboMorre: [1.2, 2, .13, k => { k.voz(0, .75, [k.j(560), 620, 340, 210], [[700, 2.5, 1], [1500, 4, .4]], { tp: 'triangle', a: .03, sopro: .15, grit: 4 }); k.o([95, 45], .72, .16, .5); k.n(.72, .12, .2, 500, {}); }, { rev: [.6, .2], min: .2 }],
  patas: [.14, 4, .035, k => { k.o([k.j(130), 65], 0, .05, .6); k.n(0, .05, .4, [1100, 500], { a: .004 }); k.n(.055, .04, .25, 900, { a: .004 }); }, { min: .09 }],
  // ---- espectros
  espAlerta: [1.8, 2, .13, (k, i) => { k.voz(0, 1.2, i ? [240, 420, 300] : [300, 250, 470], [[700, 6, 1], [1350, 9, .7], [2800, 9, .4]], { tp: 'triangle', a: .3, sopro: .8, vib: [6, 40] }); k.o([NT[2], NT[2] * .94], .1, 1.1, .08, { a: .3 }); }, { rev: [1.3, .5], min: .5 }],
  espSome: [.9, 2, .12, k => { k.n(0, .42, .5, [600, 4200], { q: 3, a: .3 }); k.o([k.j(420), 1100], 0, .42, .22, { a: .25, vib: [11, 60] }); }, { rev: [.7, .4] }],
  espVolta: [.9, 2, .14, k => { k.n(0, .35, .5, [3800, 400], { q: 2.4, a: .01 }); k.o([k.j(900), 200], 0, .32, .3, { a: .01, vib: [11, 60] }); }, { rev: [.7, .4] }],
  espGolpe: [.7, 3, .13, k => { k.n(0, .26, .6, [k.j(900), 2900, 600], { q: 1.8, a: .07 }); k.o([k.j(520), 260], 0, .28, .2, { a: .05, vib: [17, 90] }); }, { rev: [.5, .35], min: .15 }],
  espDor: [.7, 3, .09, k => k.voz(0, .34, [k.j(760), 520, 380], [[1000, 5, 1], [2400, 7, .6]], { tp: 'triangle', a: .02, sopro: .5, vib: [13, 80] }), { rev: [.6, .4], min: .5 }],
  espMorre: [2.4, 1, .15, k => { k.voz(0, 1.5, [620, 480, 260, 130], [[800, 4, 1], [1700, 6, .6]], { tp: 'triangle', a: .05, sopro: .7, vib: [7, 90] }); for (let n = 0; n < 6; n++) k.sino(NT[12 - n * 2], .2 + n * .13, .6, .06); }, { rev: [1.4, .5], min: .2 }],
  espGeme: [3, 3, .06, k => k.voz(0, 2.1, [k.j(200, .15), k.j(260, .15), 180], [[520, 6, 1], [1150, 9, .6]], { tp: 'triangle', a: .8, sopro: .6, vib: [4.5, 45] }), { rev: [1.8, .6], min: 3 }],
  // ---- urso
  ursoRuge: [2.6, 2, .30, k => { k.voz(0, 1.8, [k.j(70), 118, 104, 58], [[260, 2, 1], [620, 3, .9], [1500, 4, .35]], { a: .14, s: .45, am: [k.j(24), .7], grit: 16, sopro: .5, forca: 6 }); k.o([58, 38], .05, 1.6, .35, { a: .2 }); }, { rev: [1.5, .25], min: .6 }],
  ursoRosna: [1.2, 3, .17, k => k.voz(0, 1, [k.j(58), 74, 52], [[210, 2.5, 1], [540, 4, .7], [1200, 5, .25]], { a: .2, am: [k.j(20, .15), .85], grit: 14, sopro: .4, forca: 4 }), { min: .4 }],
  ursoPatada: [.55, 3, .19, k => { k.n(0, .28, .6, [350, k.j(1300), 300], { q: .9, a: .1 }); k.voz(0, .32, [k.j(80), 110, 70], [[300, 2, 1], [800, 3, .6]], { a: .03, am: [30, .6], grit: 14, sopro: .4, forca: 5, v: .4 }); }, {}],
  ursoPasso: [.4, 4, .15, k => { k.o([k.j(78), 34], 0, .2, 1, { a: .005 }); k.n(0, .1, .3, [420, 140], { tp: 'lowpass', a: .005 }); k.n(.03, .1, .06, 1800, { a: .02 }); }, { min: .14, sr: 22050 }],
  ursoDor: [.7, 3, .15, k => k.voz(0, .45, [k.j(120), 135, 76], [[320, 2.2, 1], [760, 3.5, .7]], { a: .03, am: [28, .6], grit: 12, sopro: .35, forca: 4 }), { min: 1.6 }],
  ursoMorre: [4, 1, .30, k => { k.voz(0, 2.6, [120, 105, 78, 42], [[260, 2, 1], [600, 3, .7]], { a: .08, s: .3, am: [19, .7], grit: 14, sopro: .5, forca: 5 }); k.o([62, 26], 2.45, .7, 1); k.n(2.45, .4, .4, [400, 90], { tp: 'lowpass' }); }, { rev: [1.4, .25] }],
  ursoDorme: [3.6, 2, .10, k => { k.voz(0, 1.5, [k.j(48), 58], [[180, 2.5, 1], [430, 4, .5]], { a: .7, am: [k.j(17), .9], sopro: .7, grit: 6 }); k.n(1.9, 1.4, .25, [500, 260], { q: 1.2, a: .4 }); }, { sr: 22050 }],
  pisao: [1.6, 1, .34, k => { k.o([95, 26], 0, .8, 1, { a: .003 }); k.n(0, .6, .7, [900, 70], { tp: 'lowpass', a: .003 }); for (let n = 0; n < 9; n++) k.n(.1 + k.r() * .5, .04, .16, 500 + k.r() * 1500, { q: 2, a: .002 }); }, { rev: [.9, .2] }],
  // ---- vale: sons soltos, de vez em quando
  baleia: [7, 3, .13, (k, i) => { const F = [[95, 210, 175, 300, 140], [230, 150, 320, 260, 110], [120, 128, 270, 210, 90]][i]; k.o(F, 0, 4.2, .5, { a: .9, s: .4, vib: [4.2, 18] }); k.o(F.map(x => x * 2.01), .05, 4, .16, { a: 1.1, s: .3, vib: [4.2, 20] }); k.o(F.map(x => x * 3.02), .1, 3.4, .05, { a: 1.3, s: .3 }); k.o([F[0] / 2, F[4] / 2], .3, 3.8, .35, { a: 1.2 }); }, { rev: [3.4, .7], st: 1, sr: 22050, r: .08 }],
  coruja: [2, 2, .05, (k, i) => (i ? [0, .42, .6] : [0, .55]).forEach((t, n) => k.o([k.j(400, .02), 430, 385], t, n == (i ? 2 : 1) ? .5 : .24, .5, { a: .05, s: .4, lp: 900, vib: [8, 12] })), { rev: [1.4, .5], sr: 22050 }],
  cristal: [2.4, 5, .045, (k, i) => { k.sino(NT[7 + i], 0, 1.4, .3); k.sino(NT[(9 + i * 2) % 15], .13 + k.r() * .1, 1.2, .2); if (i % 2) k.sino(NT[12], .4, 1, .14); }, { rev: [1.6, .55] }],
  folhas: [2.2, 3, .05, k => { k.n(0, 2, .5, [k.j(2400), 4600, 2200], { q: .7, a: .8, am: [k.j(9, .3), .6] }); }, {}],
  range: [1.4, 3, .06, k => { const f = k.j(210, .25); k.o([f, f * 1.35, f * 1.1], 0, .8, .3, { tp: 'sawtooth', lp: 1300, a: .2, am: [k.j(37, .3), 1] }); k.n(.1, .6, .12, 900, { q: 6, a: .2, am: [31, 1] }); }, { rev: [.9, .4] }],
  // ---- vale: sons contínuos
  vooVento: [7, 1, .12, k => { k.n(0, 9, .5, [420, 900, 520, 1150, 640, 420], { q: .8, a: .01, s: .99, am: [.43, .35] }); k.n(0, 9, .16, [1700, 2600, 1900, 3100, 1700], { q: 1.2, a: .01, s: .99, am: [.71, .6] }); }, { laco: 1, st: 1, sr: 22050 }],
  vooCanto: [4, 1, .03, k => { [[0, .4, .5], [3, .25, .75], [5, .2, 1.25]].forEach(([n, v, w]) => k.o(NT[n] / 2, 0, 5, v, { a: .01, s: .98, am: [w, .6], tp: 'triangle' })); k.o(NT[8], 0, 5, .05, { a: .01, s: .98, am: [3.5, 1] }); k.n(0, 5, .10, 1500, { q: 5, a: .01, s: .98, am: [6, .8] }); }, { laco: 1, sr: 22050 }],
  escudoL: [2, 1, .035, k => { k.o(NT[0] / 2, 0, 3, .4, { a: .01, s: .98 }); k.o(NT[3], 0, 3, .12, { a: .01, s: .98, am: [2, .8] }); k.o(NT[0] * 1.004, 0, 3, .15, { a: .01, s: .98, am: [3, .8] }); }, { laco: 1, sr: 22050 }],
  vento: [9, 1, .085, k => { for (let i = 0; i < 2; i++) { k.n(0, 11, .5, [260, 420, 230, 520, 300, 260], { tp: 'lowpass', a: .01, s: .99 }); k.n(0, 11, .09, [700, 1100, 600, 1300, 800, 700], { q: 2.5, a: .01, s: .99, am: [.11 + i * .09, .9] }); } }, { laco: 1, st: 1, sr: 22050 }],
  beira: [8, 1, .11, k => { k.n(0, 10, .6, [420, 760, 380, 900, 420], { q: 1.4, a: .01, s: .99, am: [.25, .6] }); k.n(0, 10, .12, [900, 1500, 820, 1700, 900], { q: 9, a: .01, s: .99, am: [.375, .8] }); k.n(0, 10, .4, 180, { tp: 'lowpass', a: .01, s: .99 }); }, { laco: 1, sr: 22050 }],
  grilos: [8, 1, .022, k => { for (let q = 0; q < 5; q++) { const f = 3700 + q * 330 + k.r() * 150, per = .62 + q * .17, v = .5 - q * .07; for (let t = k.r() * .5; t < 9.6; t += per * k.j(1, .06)) for (let n = 0; n < 3 + q % 2; n++) k.o(f, t + n * .034, .024, v, { a: .006 }); } }, { laco: 1, r: 0 }],
  lago: [8, 1, .085, k => { for (let t = 0; t < 9.6; t += .9 + k.r() * .7) k.n(t, 1.5, .3 + k.r() * .3, [380, k.j(820, .2), 340], { q: .8, a: .5 }); for (let i = 0; i < 22; i++) { const f = 380 + k.r() * 700; k.o([f, f * 1.5], k.r() * 9.6, .06, .1 + k.r() * .1, { a: .008 }); } k.n(0, 10, .12, 300, { tp: 'lowpass', a: .01, s: .99 }); }, { laco: 1, sr: 22050 }],
  sala: [9, 1, .035, k => { k.n(0, 11, .5, 190, { tp: 'lowpass', a: .01, s: .99 }); for (let i = 0; i < 26; i++) k.n(k.r() * 10.6, .01 + k.r() * .012, .3 + k.r() * .5, 1200 + k.r() * 3000, { q: 2, a: .001 }); }, { laco: 1, sr: 22050 }],
  portalL: [4, 1, .075, k => { k.o(NT[0] / 4, 0, 5, .5, { a: .01, s: .98, am: [.5, .5] }); k.o(NT[0] / 2, 0, 5, .3, { a: .01, s: .98, am: [.75, .8] }); k.n(0, 5, .35, [600, 1300, 700, 1400, 600], { q: 4, a: .01, s: .98, am: [3, .5] }); k.o(NT[3], 0, 5, .1, { a: .01, s: .98, am: [1.25, 1] }); }, { laco: 1, sr: 22050 }],
  santL: [4, 1, .04, k => { [0, 3, 5].forEach((n, i) => k.o(NT[n], 0, 5, .3, { a: .01, s: .98, am: [.5 + i * .25, .9] })); k.o(NT[8], 0, 5, .07, { a: .01, s: .98, am: [1.5, 1] }); }, { laco: 1, sr: 22050 }],
  chuvaL: [5, 1, .11, k => { k.n(0, 7, .4, 2600, { q: .4, a: .01, s: .99 }); k.n(0, 7, .2, 5200, { tp: 'highpass', a: .01, s: .99 }); for (let i = 0; i < 90; i++) k.n(k.r() * 6.6, .012, .35 * k.r(), 1500 + k.r() * 3500, { q: 4, a: .001 }); }, { laco: 1, st: 1 }]
};
const Snd = {
  AMB: 1.4,
  c: null, som: {}, eco: {}, ult: {}, quando: {}, vozes: 0, lacos: {}, tick: 0, T: 0, ev: 6, bal: 14, seed: 1,
  // grava todos os sons em segundo plano, um de cada vez, ainda na capa
  async prepara() {
    const O = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!O || this.pronto) return this.pronto; let ok; this.pronto = new Promise(r => ok = r);
    for (const n in SONS) { const [, vs] = SONS[n]; for (let i = 0; i < vs; i++) try { const b = await this.grava(O, n, i); (this.som[n] ??= []).push(b); } catch (e) { console.warn('som', n, e); } } this.eco = {}; this.fim = true; ok(); return this.pronto;
  },
  async grava(O, n, i) {
    const [dur, , , fn, x] = SONS[n], sr = x.sr || 24000, ch = x.st ? 2 : 1, cola = x.laco ? .8 : 0, len = Math.ceil((dur + cola) * sr); let h = 7 + i * 131; for (const l of n) h = h * 31 + l.charCodeAt(0) | 0; const R = rng(h), c = new O(ch, len, sr), m = c.createGain(); m.connect(c.destination);
    if (x.rev) { const v = c.createConvolver(), w = c.createGain(), [t, q] = x.rev, k = [t, ch, sr].join(); let b = this.eco[k]; if (!b) { b = this.eco[k] = c.createBuffer(ch, Math.ceil(t * sr), sr); for (let e = 0; e < ch; e++) { const d = b.getChannelData(e); let y = 0; for (let j = 0; j < d.length; j++) { const p = j / d.length; y += (R() * 2 - 1 - y) * (.75 - .55 * p); d[j] = y * (1 - p) ** 2 * Math.exp(-3 * p) * Math.min(1, j / (sr * .012)); } } } v.buffer = b; w.gain.value = q * 2.4; m.connect(v); v.connect(w); w.connect(c.destination); }
    if (x.st && x.laco) { const j = c.createChannelMerger(2); j.connect(m); for (let e = 0; e < 2; e++) { const g = c.createGain(); g.connect(j, 0, e); fn(new Estudio(c, g, R), i); } } else fn(new Estudio(c, m, R), i);
    let b = await c.startRendering();
    // sem emenda: o fim se mistura com o começo
    if (cola) { const L = Math.round(dur * sr), X = len - L, z = c.createBuffer(ch, L, sr); for (let e = 0; e < ch; e++) { const a = b.getChannelData(e), d = z.getChannelData(e); d.set(a.subarray(0, L)); for (let j = 0; j < X; j++) { const k = j / X * PI / 2; d[j] = a[j] * Math.sin(k) + a[L + j] * Math.cos(k); } } b = z; }
    else { let e = b.length - 1; const l = [...Array(ch)].map((_, q) => b.getChannelData(q)); while (e > 900 && l.every(d => Math.abs(d[e]) < .0015)) e--; const z = c.createBuffer(ch, e + 1, sr); l.forEach((d, q) => z.getChannelData(q).set(d.subarray(0, e + 1))); b = z; } // corta o silêncio do fim
    // mesma força para todos: o trecho mais alto de 50 ms fica em .25, contando menos o grave, como o ouvido, sem passar do limite
    let pico = 1e-6, mx = 1e-9; const W = Math.round(sr * .05); for (let e = 0; e < ch; e++) { const d = b.getChannelData(e); let s = 0, q = 0, y = 0; const A = 1 - Math.exp(-2 * PI * 150 / sr); for (let j = 0; j < d.length; j++) { const v = Math.abs(d[j]); if (v > pico) pico = v; y += (d[j] - y) * A; s += (d[j] - y) ** 2; if (++q == W) { if (s > mx) mx = s; s = q = 0; } } if (s > mx) mx = s; }
    const g = Math.min(.25 / Math.sqrt(mx / W), .98 / pico); for (let e = 0; e < ch; e++) { const d = b.getChannelData(e), f = cola ? 0 : Math.min(d.length, Math.round(sr * .02)); for (let j = 0; j < d.length; j++) d[j] *= g; for (let j = 0; j < f; j++) d[d.length - 1 - j] *= j / f; } return b;
  },
  init() {
    if (this.c) return this.c.state == 'suspended' && !document.hidden ? this.c.resume() : undefined; const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = this.c = new A({ latencyHint: 'interactive' }), g = v => { const x = c.createGain(); x.gain.value = v; return x; };
    // tudo passa por m, que é o volume de Opções
    this.m = g(opts.vol); const cp = c.createDynamicsCompressor(); cp.threshold.value = -16; cp.ratio.value = 5; this.m.connect(cp); cp.connect(c.destination); this.efe = g(1.7); this.amb = g(this.AMB); this.mus = g(.8); // efeitos, vale e música: a mistura do jogo se acerta aqui
    for (const b of [this.efe, this.amb, this.mus]) b.connect(this.m);
    const b = this.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.next = c.currentTime + 1; this.beat = 0; this.prepara();
  },
  // toca um som: p = lugar no vale (fica mais baixo, abafado e de lado conforme a distância); v = força; r = tom; at = espera
  play(n, { p, v = 1, r = 1, at = 0, longe = 1 } = {}) {
    const c = this.c, l = this.som[n]; if (!c || !l || c.state != 'running') return; const [, , vol, , x] = SONS[n], t = c.currentTime + at; if (t < (this.quando[n] || 0)) return; let g = vol * v * (.88 + Math.random() * .24), pan = 0, d = 0;
    if (p) { const dx = p.x - P.pos.x, dz = p.z - P.pos.z; d = Math.hypot(dx, dz) / longe; g *= d < 5 ? 1 : 5 / (5 + (d - 5) * 1.1); pan = (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / Math.max(3, d * longe) * .75; }
    if (g < .0015 || this.vozes > 30) return; this.quando[n] = t + (x.min || .03); let i = Math.floor(Math.random() * l.length); if (l.length > 1 && i == this.ult[n]) i = (i + 1) % l.length; this.ult[n] = i;
    const s = c.createBufferSource(), a = c.createGain(); s.buffer = l[i]; s.playbackRate.value = r * (1 + (Math.random() * 2 - 1) * (x.r ?? .05)); a.gain.value = g; let o = s; if (d > 14) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 9000 * Math.exp(-(d - 14) / 22) + 500; o.connect(f); o = f; } o.connect(a); o = a; if (pan) { const q = c.createStereoPanner(); q.pan.value = clamp(pan, -.8, .8); o.connect(q); o = q; }
    o.connect(this.efe); this.vozes++; s.onended = () => { this.vozes--; o.disconnect(); }; s.start(t); return s;
  },
  // som contínuo: só existe enquanto se ouve
  laco(n, v, pan = 0, lp = 0) {
    let L = this.lacos[n]; const c = this.c, t = c.currentTime; if (!L) { if (v < .02 || !this.som[n]) return; const s = c.createBufferSource(), g = c.createGain(), q = c.createStereoPanner(); s.buffer = this.som[n][0]; s.loop = true; g.gain.value = 0; s.connect(g); if (lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; g.connect(f); f.connect(q); L = { f }; } else { g.connect(q); L = {}; } q.connect(this.amb); s.start(0, Math.random() * s.buffer.duration); Object.assign(L, { s, g, q, z: 0 }); this.lacos[n] = L; }
    L.g.gain.setTargetAtTime(v * SONS[n][2], t, .35); L.q.pan.setTargetAtTime(clamp(pan, -.7, .7), t, .2); if (L.f && lp) L.f.frequency.setTargetAtTime(lp, t, .4); L.z = v < .02 ? L.z + 1 : 0; if (L.z > 16) { L.s.stop(); L.q.disconnect(); delete this.lacos[n]; }
  },
  // nota e chiado ao vivo (a música usa)
  tone(f0, f1, d, v = .2, type = 'sine', at = 0, out = this.efe) { if (!this.c) return; const c = this.c, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0005, t + d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .05); },
  noise(d, f0, f1, v = .3, q = 1, type = 'bandpass') { if (!this.c) return; const c = this.c, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + d); s.connect(f); f.connect(g); g.connect(this.efe); s.start(t, Math.random()); s.stop(t + d); },
  music(fight, night) { if (!this.c || this.c.state != 'running') return; const c = this.c, M = this.mus; if (this.next < c.currentTime - 1) this.next = c.currentTime + .1; while (this.next < c.currentTime + .3) { const s = this.beat++, at = Math.max(0, this.next - c.currentTime), root = [146.8, 130.8, 116.5, 110][Math.floor(s / 16) % 4], sc = [1, 1.2, 1.5, 1.782, 2, 2.4, 3]; if (s % 16 == 0) { this.pad(root, at); this.pad(root * 1.5, at); } if (fight) { if (s % 2 == 0) this.tone(root / 2, root / 2 * .7, .22, .22, 'triangle', at, M); if (s % 4 == 2) this.tone(root * 2, root * 2, .2, .05, 'sawtooth', at, M); } else if (Math.random() < (night ? .2 : .3)) { const f = root * sc[Math.floor(Math.random() * 7)] * 2; this.tone(f, f, 1.3, .045, 'triangle', at, M); } this.next += fight ? .19 : .36; } },
  pad(f, at) { const c = this.c, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(), l = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = f; l.type = 'lowpass'; l.frequency.value = 420; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.045, t + 2); g.gain.linearRampToValueAtTime(0, t + 6.5); o.connect(l); l.connect(g); g.connect(this.mus); o.start(t); o.stop(t + 6.6); },
  final() { const c = this.c, M = this.mus; if (!c || c.state != 'running') return; if (this.next < c.currentTime - 1) this.next = c.currentTime + .1; while (this.next < c.currentTime + .3) { const s = this.beat++, at = Math.max(0, this.next - c.currentTime), q = Math.floor(s / 16) % 4, root = [146.8, 110, 123.5, 98][q], me = q == 2; if (s % 16 == 0) { this.pad(root, at); this.pad(root * 1.5, at); this.pad(root * (me ? 1.2 : 1.25) * 2, at); } const f = root * [2, 3, 4, me ? 4.8 : 5, 6, 4, 3, 4][s % 8]; this.tone(f, f, 1.5, .04, 'triangle', at, M); if (s % 16 == 6 || s % 32 == 27) this.tone(f * 2, f * 2, 2, .03, 'sine', at, M); this.next += .33; } }, // música da cena final, em tom maior
  canto(v = 1) { this.play('baleia', { v: v * 1.7 }); },
  // ---- nomes usados pelo jogo
  conjura(k) { if (k != 'bolt') this.play(k == 'nova' ? 'novaCarga' : 'conjura'); }, bolt() { this.play('raio'); }, web() { this.play('teia'); }, spider() { this.play('aranha'); }, nova() { this.play('nova'); }, impacto(p) { this.play('raioBate', { p }); }, teiaPega(p) { this.play('teiaPega', { p }); }, estouro(p) { this.play('estouro', { p }); },
  hit(f, big) { if (!f) return this.play('acerta'); this.play('acerta', { p: f.pos, v: big ? 1.3 : 1 }); if (f.hp > 0 && Math.random() < .6) this.play({ wolf: 'loboDor', wraith: 'espDor', bear: 'ursoDor' }[f.t], { p: f.pos, at: .04 }); }, bloqueia(bom) { this.play(bom ? 'perfeito' : 'bloqueia'); }, hurt(bloq) { if (!bloq) this.play('dor'); },
  pick() { this.play('flor'); }, drink(k) { this.play(k == 'mp' ? 'pocaoMana' : 'pocaoVida'); }, quest() { this.play('missao'); }, roar(v = 1) { this.play('ursoRuge', { v }); }, growl() { this.play('ursoRosna'); }, slam(p) { this.play('pisao', { p, longe: 2 }); }, vence() { this.play('ursoMorre'); this.play('vence', { at: 1.6 }); }, fala(q) { this.play(q == 'Pads' ? 'falaPads' : 'falaNyx'); },
  // passo no instante em que o pé encosta no chão (ponto do ciclo da caminhada e da corrida de Vitu)
  anda(v) {
    const c = pads.ct, a = this.ct ?? c; this.ct = c; if (v < .6 || P.dodge > 0 || Math.abs(c - a) > .5 && c > .2 && c < .8) return; const corre = pads.rk > .5, L = corre ? [.06, .54] : [.36, .87], cruza = x => a < c ? a < x && c >= x : a - c > .5 ? x > a || x <= c : c <= x && a > x; if (!L.some(cruza)) return;
    const { x, z } = P.pos, g = groundH(x, z), n = inLib(x, z) ? 'salao' : x > BRIDGE.x0 && x < BRIDGE.x1 && z > BRIDGE.z0 && z < BRIDGE.z1 && g > terrainH(x, z) + .05 ? 'madeira' : pisoH(x, z) > -900 || borda(x, z) < 4 ? 'pedra' : g < .12 ? 'agua' : pathDist(x, z) < 2.6 || g < 1 ? 'terra' : 'grama'; this.play(n, { v: corre ? 1.35 : P.sh ? .5 : .8 });
  },
  // olha o que mudou desde o último quadro e toca o que combina; é o que mantém as regras do jogo sem chamadas de som espalhadas
  quadro(dt, luta) {
    this.T += dt; const m0 = this.modo; this.modo = mode; if (!this.c) return; fim ? this.final() : this.music(luta, true); if (this.c.state != 'running') return; const p = P.pos, jogando = mode == 'play';
    if (m0 != mode) { if (mode == 'map') this.play('mapaAbre'); if (m0 == 'map') this.play('mapaFecha'); const t = this.c.currentTime; this.amb.gain.setTargetAtTime(this.AMB * (mode == 'pause' || mode == 'end' ? .4 : mode == 'fim' ? .6 : 1), t, .3); } if (mode == 'menu') return; if (this.ini && this.som.comeca) { this.ini = 0; this.play('comeca'); }
    // Pads
    const S = this.S ??= { sh: false, dead: 0, esc: 0, hp: 1, bat: 0, tb: 0 }, esc = P.cd.escudo || 0; if (P.sh != S.sh) { if (P.sh) this.play('escudoSobe'); else if (!(esc > 0)) this.play('escudoDesce'); S.sh = P.sh; } if (esc > 0 && !(S.esc > 0)) this.play('quebra'); else if (S.esc > 0 && !(esc > 0) && !P.dead) this.play('escudoVolta'); S.esc = esc;
    if (!!P.dead != !!S.dead) { this.play(P.dead ? 'morre' : 'volta'); S.dead = P.dead; } const vida = P.hp / maxHp(); if (vida > .35) S.bat = 0; else if (vida < .25 && jogando && !P.dead && S.bat < 8 && (S.tb -= dt) <= 0) { S.tb = .95; S.bat++; this.play('coracao', { v: 1 - S.bat * .08 }); }
    for (const s of shots) if (s.k == 'spider' && (s.som = (s.som || 0) - dt) <= 0) { s.som = .5; this.play('aranhaAnda', { p: s.p }); }
    // inimigos
    for (const f of foes) {
      const e = f.sn ??= { st: f.st, a: 0, t: 3 + Math.random() * 9, m: f.hp <= 0 }, st = f.st, morto = f.hp <= 0, L = Math.hypot(f.pos.x - p.x, f.pos.z - p.z), q = { p: f.pos }; if (L > 70 || !jogando) { e.st = st; e.m = morto; continue; }
      if (morto != e.m) { e.m = morto; if (morto && f.t != 'bear') this.play(f.t == 'wolf' ? 'loboMorre' : 'espMorre', q); } if (morto) continue;
      if (st != e.st) { const a = e.st; e.st = st; const T = f.t;
        if (T == 'wolf') { if (a == 'idle' && st == 'chase') { if (L > 9) this.play('loboUiva', { p: f.pos, longe: 2, at: .1 }); this.play('loboRosna', { p: f.pos, at: Math.random() * .3 }); } else if (st == 'windup' && f.mv == 'leap') this.play('loboRosna', { p: f.pos, r: 1.15 }); else if (st == 'leap') this.play('loboSalta', q); else if (st == 'bite') this.play('loboMorde', q); }
        else if (T == 'wraith') { if (a == 'idle' && st == 'chase') this.play('espAlerta', q); else if (st == 'some') this.play('espSome', q); else if (a == 'some') this.play('espVolta', q); else if (st == 'bite') this.play('espGolpe', q); }
        else { q.longe = 2.5; if (st == 'roar') this.play('ursoRuge', q); else if (st == 'charge') this.play('ursoRuge', { ...q, v: .6, r: 1.1 }); else if (st == 'windup' && f.mv != 'bite') this.play('ursoRosna', q); else if (st == 'bite') this.play('ursoPatada', q); } }
      else if (f.t == 'bear' && st == 'windup' && f.dois && !e.d) this.play('ursoRosna', q); e.d = f.dois;
      if (f.t == 'wolf' ? L < 14 : f.t == 'bear' && L < 45) { e.a += f.spd * dt; if (e.a > (f.t == 'bear' ? 2.1 : 1.3) && f.spd > .8) { e.a = 0; this.play(f.t == 'bear' ? 'ursoPasso' : 'patas', { p: f.pos, longe: f.t == 'bear' ? 2 : 1, v: st == 'charge' ? 1.3 : 1 }); } }
      if (st == 'sleep' || f.t == 'wraith' && st == 'idle') { e.t -= dt; if (e.t < 0 && L < (st == 'sleep' ? 50 : 32)) { e.t = st == 'sleep' ? 4.4 : 8 + Math.random() * 9; this.play(st == 'sleep' ? 'ursoDorme' : 'espGeme', { p: f.pos, longe: st == 'sleep' ? 3 : 1.6 }); } }
    }
    if ((this.tick -= dt) > 0) return; const td = .15 - this.tick; this.tick = .15;
    // ambiente
    const lib = inLib(p.x, p.z), ch = CHUVA.on, cs = Math.cos(yaw), sn = Math.sin(yaw), lado = o => { const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz) || 1; return (dx * cs - dz * sn) / Math.max(4, d) * .7; }, perto = (l, r) => { let b = null, bd = r; for (const o of l) { const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < bd) { bd = d; b = o; } } return [b, b ? (1 - bd / r) ** 1.5 : 0]; };
    const dl = Math.max(0, Math.hypot(p.x - LAKE.x, p.z - LAKE.z) - LAKE.r * .8), ag = lib ? 0 : clamp(1 - dl / 38) ** 1.5, bo = lib ? 0 : clamp(1 - borda(p.x, p.z) / 38) ** 1.5, [po, pv] = perto(PORTAIS, 24), [sa, sv] = perto(SHRINES, 15);
    this.laco('vento', lib ? .3 : 1); this.laco('sala', lib ? 1 : 0); this.laco('beira', bo); this.laco('lago', ag, lado(LAKE) * clamp(dl / 12)); this.laco('grilos', lib ? .15 : (1 - ag * .6) * (1 - bo * .7) * (ch ? .3 : 1) * (luta ? .5 : 1)); this.laco('portalL', pv, po ? lado(po) : 0); this.laco('santL', sv, sa ? lado(sa) : 0); this.laco('escudoL', P.sh && jogando ? 1 : 0); { const V = P.voo, k = V ? V.vk : 0, no = V && V.f == 'voa' && jogando; this.laco('vooVento', no ? .16 + .84 * k * k : 0, clamp(-(V?.roll || 0)) * .6, 600 + 5200 * k); this.laco('vooCanto', no ? 1 : 0); } this.laco('chuvaL', ch ? lib ? .5 : 1 : 0, 0, lib ? 1100 : 9000);
    // sons soltos do vale: raros e nunca no meio da luta
    if (!jogando || luta) return; this.ev -= td; this.bal -= td; const em = d => { const a = Math.random() * TAU; return { x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d }; };
    if (this.ev < 0) { this.ev = 9 + Math.random() * 14; if (!lib) { const vila = Math.hypot(p.x - VILA.x, p.z - VILA.z) < 38, l = vila ? ['range', 'range', 'folhas'] : ['coruja', 'cristal', 'cristal', 'folhas']; this.play(l[Math.floor(Math.random() * l.length)], { p: em(8 + Math.random() * 10), longe: 2 }); } }
    if (this.bal < 0 && world.whaleO) { this.bal = 45 + Math.random() * 40; const w = world.whaleO.position; this.play('baleia', { p: { x: p.x + (w.x - p.x) * .02, z: p.z + (w.z - p.z) * .02 }, v: lib ? .35 : 1 }); }
  }
};
// botões: um som ao passar e outro ao apertar, para todos de uma vez. O navegador só libera o som depois do primeiro toque
{
  const bt = e => e.target.closest?.('button,select,input'), acorda = () => { Snd.init(); }; addEventListener('pointerdown', acorda, true); addEventListener('keydown', acorda, true);
  let sob = null; addEventListener('pointerover', e => { const b = bt(e); if (b && b != sob) Snd.play('passa'); sob = b; }); addEventListener('focusin', e => { if (e.target.matches?.('button:focus-visible')) Snd.play('passa'); });
  addEventListener('click', e => { if (e.target.closest?.('button')) Snd.play('clica'); }); addEventListener('change', e => { if (e.target.matches?.('input,select')) Snd.play(e.target.id == 'o-vol' ? 'raio' : 'liga'); });
  // aba escondida: o áudio para por completo
  document.addEventListener('visibilitychange', () => { if (Snd.c) document.hidden ? Snd.c.suspend() : Snd.c.resume(); });
}
