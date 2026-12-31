"""Fecha a mão da esfera (Mao_D). O modelo não tem ossos nos dedos: aqui cada dedo é achado pela distância sobre a malha até a ponta e dobrado em três juntas.
Grava em pads.bin a mão meio fechada e a fechada (J['mao']); o jogo passa de uma para a outra em mao(), no 025-pads-glb.js.
Uso, na pasta codigo/ (precisa de numpy; de novo só se maga.mjs refizer o modelo): python3 modelo/preparo/mao.py"""
import heapq, json, os, sys
import numpy as np
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'maga', 'pads'); J = json.load(open(D + '.json')); B = open(D + '.bin', 'rb').read(); g = J['grupos']['corpo']; n = g['n']
at = lambda t, o, k: np.frombuffer(B, t, k, o)
osso = next(i for i, o in enumerate(J['ossos']) if o[0] == 'Mao_D'); O = np.zeros(3); i = osso
while i >= 0: O = O + J['ossos'][i][2:5]; i = J['ossos'][i][1]
mn, mx = np.array(g['min']), np.array(g['max']); P = mn + at('<u2', g['pos'], n * 3).reshape(-1, 3) / 65535 * (mx - mn) - O; NO = at('i1', g['nor'], n * 3).reshape(-1, 3) / 127
SI = at('u1', g['si'], n * 4).reshape(-1, 4); SW = at('u1', g['sw'], n * 4).reshape(-1, 4) / 255; w = (SW * (SI == osso)).sum(1); T = at('<u2', g['ix'], g['i']).reshape(-1, 3)
ids = np.where(w > .05)[0]; ix = np.full(n, -1); ix[ids] = range(len(ids)); F = ix[T]; F = F[(F >= 0).all(1)]; V = P[ids]; NV = NO[ids]; w = w[ids]
# junta os vértices repetidos nas emendas da textura
ch = {}; W = np.array([ch.setdefault(tuple(np.round(v, 5)), len(ch)) for v in V]); m = len(ch); U = np.zeros((m, 3)); U[W] = V; ww = np.zeros(m); ww[W] = w; G = [{} for _ in range(m)]
for f in W[F]:
    for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])):
        if a != b: G[a][b] = G[b][a] = np.linalg.norm(U[a] - U[b])
def geo(s):
    d = np.full(m, 9.); d[s] = 0; h = [(0., s)]
    while h:
        x, a = heapq.heappop(h)
        if x > d[a]: continue
        for b, l in G[a].items():
            if x + l < d[b]: d[b] = x + l; heapq.heappush(h, (x + l, b))
    return d
# ponta, comprimento e quanto dobra cada junta (base, meio, ponta), em graus
DEDOS = [([-.085, .117, .085], .074, (62, 75, 40)), ([-.033, .124, .099], .072, (66, 75, 40)), ([-.008, .116, .091], .062, (68, 72, 40)), ([.017, .085, .09], .048, (66, 70, 38)), ([-.078, .101, .003], .05, None)]
tip = [int(np.argmin(np.linalg.norm(U - np.array(p), axis=1))) for p, _, _ in DEDOS]; S = [geo(t) for t in tip]; dono = np.stack(S).argmin(0)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); cen = lambda d, s: U[np.abs(d - s) < .007].mean(0); un = lambda v: v / np.linalg.norm(v)
pal = (np.stack([s - d[1] for s, d in zip(S, DEDOS)]).min(0) > .004) & (ww > .95); c0 = U[pal].mean(0); N = np.linalg.svd(U[pal] - c0)[2][2]; N = N if N @ (np.array([-.015, .12, .025]) - c0) > 0 else -N
def gira(P, c, ax, a): d = P - c; a = a[:, None]; return c + d * np.cos(a) + np.cross(ax, d) * np.sin(a) + ax * (d @ ax)[:, None] * (1 - np.cos(a))
def pose(k):
    X, Y = U[W].copy(), NV.copy()
    def dobra(j, s, b, c, ax, ang, s2=None): # gira tudo que está depois da junta s, com passagem suave
        nonlocal X, Y
        a = np.where(dono == j, 1 - sm(s - b, s + b if s2 is None else s2, S[j]), 0)[W] * ang * k; X = gira(X, c, ax, a); Y = gira(Y, np.zeros(3), ax, a)
    for j in range(4):
        L, A = DEDOS[j][1:]; ax = un(np.cross(cen(S[j], L * .65) - cen(S[j], L), N))
        for f, a, b in ((.33, A[2], .006), (.62, A[1], .008), (1.03, A[0], .013)): dobra(j, L * f, b, cen(S[j], L * f), ax, np.radians(a))
    # o polegar atravessa a palma e descansa sobre os dedos dobrados
    L = DEDOS[4][1]; b0 = cen(S[4], L); c = cen(S[4], L * .45); al = c0 + N * ALVO[0] + np.array(ALVO[1:]); dobra(4, L * .45, .008, c, un(np.cross(cen(S[4], .005) - c, al - b0)), np.radians(25))
    p = U[tip[4]] - b0; p = gira((U[tip[4]])[None], c, un(np.cross(cen(S[4], .005) - c, al - b0)), np.array([np.radians(25)]))[0] - b0; ax = np.cross(p, al - b0); dobra(4, L, L * .2, b0, un(ax), np.arctan2(np.linalg.norm(ax), p @ (al - b0)), L * 1.35)
    return X, Y
ALVO = (.030, -.012, 0, .024) # onde a ponta do polegar para: altura sobre a palma e deslocamento
if __name__ == '__main__':
    (H, _), (X, Y) = pose(.5), pose(1); mexe = np.where(np.linalg.norm(X - V, axis=1) > 1e-4)[0]; Bn = B
    if 'mao' in J: Bn = Bn[:J['mao']['ix']] if J['mao'].get('fim') == len(B) else Bn
    def put(a):
        global Bn
        Bn += b'\0' * (-len(Bn) % 4); o = len(Bn); Bn += a.tobytes(); return o
    Q = lambda p: np.round((p[mexe] + O) * 32767).astype('<i2'); J['mao'] = dict(n=len(mexe), ix=put(ids[mexe].astype('<u2')), meio=put(Q(H)), fecha=put(Q(X)), nor=put(np.round(np.clip(Y[mexe], -1, 1) * 127).astype('i1'))); J['mao']['fim'] = len(Bn)
    open(D + '.bin', 'wb').write(Bn); json.dump(J, open(D + '.json', 'w'), separators=(',', ':'), ensure_ascii=False); print('mão:', len(mexe), 'vértices', len(Bn) - len(B), 'bytes')
