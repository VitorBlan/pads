// lê {P,I,t} e devolve os triângulos simplificados para cada alvo de quantidade; com A (normal e uv) respeita a textura
import { MeshoptSimplifier as M } from 'meshoptimizer'; import fs from 'fs';
await M.ready; const { P, I, t, A } = JSON.parse(fs.readFileSync(0)); const p = new Float32Array(P), i = new Uint32Array(I), a = A && new Float32Array(A);
console.log(JSON.stringify(t.map(n => { if (n * 3 >= i.length) return [...i]; let r = a ? M.simplifyWithAttributes(i, p, 3, a, 5, [.25, .25, .25, .3, .3], null, n * 3, 1, [])[0] : M.simplify(i, p, 3, n * 3, 1, [])[0]; if (a && r.length > n * 3.9) r = M.simplify(i, p, 3, n * 3, 1, ['Permissive'])[0]; if (r.length > n * 3.9) r = M.simplifySloppy(i, p, 3, null, n * 3, 1)[0]; return [...r]; })));
