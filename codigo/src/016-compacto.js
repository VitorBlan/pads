// ===== Modelos compactados: desfaz o que compacta.py fez (diferenças entre vizinhos, bytes separados e gzip), sem perda =====
function abreBin({ z, s }) {
  const b = gunzipSync(Uint8Array.from(atob(z), c => c.charCodeAt(0))).slice();
  for (const [p, n, t, q] of s) {
    const w = t == 'x' || t == 'h' || t == 'H' ? 2 : 1, r = b.slice(p, p + n * w), o = w == 2 ? new Uint16Array(b.buffer, p, n) : new Uint8Array(b.buffer, p, n), g = w == 2 ? i => r[i] | r[n + i] << 8 : i => r[i];
    if (t == 'x') { let h = 0; for (let i = 0; i < n; i++) { const u = g(i), v = h - ((u >> 1) ^ -(u & 1)); o[i] = v; if (v >= h) h = v + 1; } }
    else { const m = n / q; for (let j = 0, i = 0; j < q; j++) { let v = 0; for (let k = 0; k < m; k++, i++) { const u = g(i); v += (u >> 1) ^ -(u & 1); o[k * q + j] = v; } } }
  }
  return b.buffer;
}
