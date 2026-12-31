# Compactação sem perda dos modelos: cada lista de números é trocada pela diferença entre vizinhos, com os bytes separados, e só então
# comprimida (gzip). O jogo desfaz isso ao abrir (função abreBin em src/016-compacto.js).
import gzip, json, numpy as np
TIPOS = {'b': 'i1', 'B': 'u1', 'h': '<i2', 'H': '<u2'}
def segs(nome, J): # [posição em bytes, quantos números, tipo, passo]; 'x' = índices de triângulos
    S = []
    if nome == 'pads':
        nb = len(J['ossos'])
        for g in J['grupos'].values():
            n = g['n']
            for k, t, s in (('pos', 'H', 3), ('nor', 'b', 3), ('uv', 'H', 2), ('si', 'B', 4), ('sw', 'B', 4), ('cor', 'B', 3)):
                if g.get(k) is not None: S.append([g[k], n * s, t, s])
            S += [[g['ix'], g['i'], 'x', 1], [g['ix2'], g['i2'], 'x', 1]]
        for c in J['clipes'].values():
            S += [[c['q'], c['quadros'] * nb * 4, 'h', 4], [c['t'], c['quadros'] * nb * 3, 'h', 3]]
    elif nome in ('azul', 'lanterna'):
        for L in J['lod']: S += [[*L[k], t, s] for k, t, s in (('p', 'h', 3), ('t', 'h', 2), ('n', 'b', 3), ('c', 'B', 3), ('f', 'B', 3), ('i', 'x', 1))]
    elif nome == 'magicas':
        for M in J.values():
            if not isinstance(M, dict) or 'cen' not in M: continue
            S += [[*M[k], t, s] for k, t, s in (('cen', 'h', 3), ('u', 'h', 3), ('v', 'h', 3), ('cor', 'B', 3))]
            for L in M['lod']: S += [[*L[k], t, s] for k, t, s in (('p', 'h', 3), ('i', 'H', 1), ('c', 'B', 3), ('e', 'B', 1)) if k in L]
    elif nome == 'baleia': S = [[*J['p'], 'h', 3], [*J['uv'], 'H', 2], [*J['ix'], 'x', 1], [*J['n'], 'b', 3]]
    elif nome == 'animais':
        for k in ('lobo', 'urso'):
            m = J[k]; S += [[*m[a], t, s] for a, t, s in (('n', 'b', 3), ('j', 'B', 4), ('w', 'B', 4), ('c', 'B', 4), ('uv', 'H', 2), ('i', 'H', 1)) if a in m]
        nb = len(J['bones']); 
    return sorted(S)
def zig(d, bits): return ((d << 1) ^ (d >> (bits - 1)))
def fecha(b, S):
    o = bytearray(b); usado = []
    for p, n, t, s in S:
        if t == 'x': # quanto falta para o maior vértice já visto; depois da reordenação quase tudo é número pequeno
            a = np.frombuffer(b, '<u2', n, p).astype(np.int64); hw = np.maximum.accumulate(np.r_[-1, a])[:-1] + 1; u = zig(hw - a, 32).astype(np.int64)
            if u.max() > 65535: u = a; t = 'r'
            r = np.r_[(u & 255).astype('u1'), (u >> 8).astype('u1')]
        else:
            T = np.dtype(TIPOS[t]); w = T.itemsize; a = np.frombuffer(b, T, n, p).astype(np.int64); m = a.reshape(-1, s); d = np.diff(m, axis=0, prepend=np.zeros((1, s), np.int64)); bits = 8 * w; d = ((d + (1 << (bits - 1))) % (1 << bits)) - (1 << (bits - 1)); u = zig(d, bits).T.ravel() # uma coluna por vez
            r = u.astype('u1') if w == 1 else np.r_[(u & 255).astype('u1'), (u >> 8).astype('u1')]
        if t == 'r' or len(gzip.compress(r.tobytes(), 6)) >= len(gzip.compress(b[p:p + len(r)], 6)): continue
        o[p:p + len(r)] = r.tobytes(); usado.append([p, n, t, s])
    return bytes(o), usado
def abre(b, S): # o mesmo que abreBin faz no jogo, para conferir
    o = bytearray(b)
    for p, n, t, s in S:
        w = 2 if t in 'xhH' else 1; r = np.frombuffer(b, 'u1', n * w, p).astype(np.int64); u = r if w == 1 else r[:n] | r[n:] << 8; d = (u >> 1) ^ -(u & 1)
        if t == 'x':
            a = np.empty(n, np.int64); h = -1
            for i in range(n): a[i] = h + 1 - d[i]; h = max(h, a[i])
        else: a = np.cumsum(d.reshape(s, -1).T, axis=0).ravel() % (1 << 8 * w)
        o[p:p + n * w] = a.astype('<u2' if w == 2 else 'u1').tobytes()
    return bytes(o)
def pacote(nome, arq): # devolve (bytes comprimidos, lista de segmentos)
    b = open(arq + '.bin', 'rb').read(); J = json.load(open(arq + '.json')); c, S = fecha(b, segs(nome, J)); assert abre(c, S) == b, nome; z = gzip.compress(c, 9, mtime=0); print(f'{nome}: {len(b) / 1e6:.2f} MB, só gzip {len(gzip.compress(b, 9)) / 1e6:.2f}, compactado {len(z) / 1e6:.2f}'); return z, S
if __name__ == '__main__':
    for n, a in (('pads', 'maga/pads'), ('azul', 'arvores/azul'), ('lanterna', 'arvores/lanterna'), ('magicas', 'arvores/magicas'), ('baleia', 'baleia/baleia'), ('animais', 'animais/animais')): pacote(n, 'modelo/' + a)
