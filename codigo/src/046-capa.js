// ===== Capa: poeira de magia sobre a arte =====
{
  const cp = document.getElementById('capa'), cv = document.getElementById('po'), c = cv.getContext('2d'), img = cp.querySelector('img'); document.getElementById('cfundo').style.backgroundImage = `url(${img.src})`;
  const quiet = matchMedia('(prefers-reduced-motion:reduce)').matches, N = quiet ? 20 : 60, R = Math.random, P = Array.from({ length: N }, (_, i) => ({ k: i % 2, x: R(), y: R(), s: R(), v: .4 + R(), a: R() * 6 })), COR = ['150,190,255', '196,150,255'];
  const dot = COR.map(k => { const d = document.createElement('canvas'); d.width = d.height = 32; const q = d.getContext('2d'), g = q.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, `rgba(${k},1)`); g.addColorStop(.25, `rgba(${k},.5)`); g.addColorStop(1, `rgba(${k},0)`); q.fillStyle = g; q.fillRect(0, 0, 32, 32); return d; });
  let last = 0; const draw = now => { if (cp.classList.contains('off')) return; if (!quiet) requestAnimationFrame(draw); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; const w = innerWidth, h = innerHeight; if (cv.width != w || cv.height != h) { cv.width = w; cv.height = h; } c.clearRect(0, 0, w, h); const t = now / 1000;
    for (const p of P) { p.y -= dt * .022 * p.v; p.x += Math.sin(t * .6 + p.a) * dt * .010; if (p.y < -.03) { p.y = 1.03; p.x = R(); } const r = (p.k ? 7 : 5) * (.5 + p.s), al = (.35 + .65 * Math.sin(t * (1 + p.v) + p.a) ** 2) * .8; c.globalAlpha = al; c.globalCompositeOperation = 'lighter'; c.drawImage(dot[p.k], p.x * w - r, p.y * h - r, r * 2, r * 2); } };
  requestAnimationFrame(draw); addEventListener('resize', () => quiet && requestAnimationFrame(draw));
}
