// ===== Desenhos de tecido bordado e variáveis de apoio usados por vários arquivos =====
const GOLD = '#c49a55', GOLD2 = '#e2c283', BLUE = '#1c225f';
function flower(c, x, y, r, n = 6, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot);
  for (let i = 0; i < n; i++) { c.rotate(TAU / n); c.fillStyle = GOLD; c.beginPath(); c.ellipse(0, -r * .62, r * .24, r * .42, 0, 0, TAU); c.fill(); c.strokeStyle = '#5c3f2c'; c.lineWidth = Math.max(1, r * .05); c.beginPath(); c.moveTo(0, -r * .35); c.lineTo(0, -r * .85); c.stroke(); }
  c.fillStyle = '#7a2f3a'; c.beginPath(); c.arc(0, 0, r * .24, 0, TAU); c.fill(); c.fillStyle = GOLD2; c.beginPath(); c.arc(0, 0, r * .13, 0, TAU); c.fill(); c.restore();
}
function leaf(c, x, y, r, rot) { c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = GOLD; c.beginPath(); c.moveTo(0, -r); c.quadraticCurveTo(r * .6, 0, 0, r); c.quadraticCurveTo(-r * .6, 0, 0, -r); c.fill(); c.restore(); }
function paisley(c, x, y, s, flip = 1, rot = 0) { // gota curva: união de círculos ao longo de um arco
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s * flip, s);
  const comma = (k, col) => { c.fillStyle = col; for (let i = 0; i <= 60; i++) { const t = i / 60, a = t * 2.5, r = .6 * (1 - t) ** .85 + .05; c.beginPath(); c.arc(-.12 + Math.sin(a) * .42 * t ** .6 - t * t * .42, .38 - t * 1.42 + (t > .85 ? (t - .85) * 1.1 : 0), Math.max(.012, r - k), 0, TAU); c.fill(); } };
  comma(-.075, GOLD); c.fillStyle = '#171b52'; for (let i = 0; i < 22; i++) { const a = -.5 + i / 21 * 4.2; c.beginPath(); c.arc(-.12 + Math.cos(a) * .665, .38 + Math.sin(a) * .665, .03, 0, TAU); c.fill(); }
  comma(.03, '#171b52'); comma(.09, GOLD2); comma(.15, '#20276a'); c.fillStyle = '#7a2f3a'; c.beginPath(); c.arc(-.12, .4, .3, 0, TAU); c.fill(); flower(c, -.12, .4, .36, 8); flower(c, .05, -.12, .17, 5); c.restore();
}
function goldBand(c, x, y, w, h) { // faixa bordada com losangos
  c.fillStyle = GOLD; c.fillRect(x, y, w, h); const vert = h > w, n = Math.round((vert ? h : w) / (Math.min(w, h) * 1.9)), t = Math.min(w, h);
  for (let i = 0; i < n; i++) { const p = (i + .5) / n; const cx = vert ? x + w / 2 : x + w * p, cy = vert ? y + h * p : y + h / 2; c.fillStyle = i % 2 ? '#6b2f35' : '#23247c'; c.beginPath(); c.ellipse(cx, cy, vert ? t * .2 : t * .42, vert ? t * .42 : t * .2, 0, 0, TAU); c.fill(); }
  c.fillStyle = GOLD2; if (vert) { c.fillRect(x, y, w * .1, h); c.fillRect(x + w * .9, y, w * .1, h); } else { c.fillRect(x, y, w, h * .1); c.fillRect(x, y + h * .9, w, h * .1); }
}
function clothBase(c, w, h, R) {
  c.fillStyle = BLUE; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 420; i++) { c.fillStyle = `rgba(${R() < .5 ? '8,8,60' : '64,60,220'},${.05 + R() * .07})`; c.fillRect(R() * w, 0, 1 + R() * 14, h); }
  for (let i = 0; i < 22; i++) { const x = R() * w, q = 30 + R() * 70, g = c.createLinearGradient(x - q, 0, x + q, 0), k = i % 3 ? '6,5,44' : '70,72,235'; g.addColorStop(0, `rgba(${k},0)`); g.addColorStop(.5, `rgba(${k},${i % 3 ? .62 : .22})`); g.addColorStop(1, `rgba(${k},0)`); c.fillStyle = g; c.fillRect(x - q, 0, q * 2, h); }
}
function filler(c, R, x0, y0, x1, y1, step, r) { for (let y = y0; y < y1; y += step) for (let x = x0; x < x1; x += step) { const a = x + (R() - .5) * step * .7, b = y + (R() - .5) * step * .7; R() < .35 ? flower(c, a, b, r * (.7 + R() * .5), 5, R() * 3) : leaf(c, a, b, r * (.5 + R() * .4), R() * 6); } }
function crescentGeo(r, depth = .004) { const s = new THREE.Shape(); s.absarc(0, 0, r, .75, TAU - .75 + .0, false); const e = Math.sin(.75) * r, x = Math.cos(.75) * r; const r2 = r * .82, d = Math.sqrt(r2 * r2 - e * e); s.absarc(x - d + 2 * d * 0 + (d - Math.sqrt(r2 * r2 - e * e)), 0, r2, -Math.asin(e / r2), Math.asin(e / r2), true); return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: r * .05, bevelThickness: r * .05, bevelSegments: 2, curveSegments: 20 }); }
const _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
