"""Arcos da arqueira (v63): cada aparência tem um desenho próprio. O arco olha para a esquerda, corda à direita, mão em (0, C).
uso: python3 arcos63.py <pasta> [prev]  →  arcos67.webp + arcos67.json"""
import sys, json, math
from concurrent.futures import ProcessPoolExecutor
from armas57 import *
AW, AH, C0, AF = 176, 292, 128, 18   # quadro, altura da mão, margem de baixo
S = (-1, 1)
CORDA = ['']
def cores(a, b, c, g, w='#fff6e8', j=None, tipo='metal'):   # principal, detalhe, cabo, brilho, claro, joia
    CORDA[0] = g
    cor('metal', wm=a, wm2=b); cor('madeira', wc=c); cor(None, g_w=g, wn=w, wj=j or g, wk='#16121c', wo=w)
    if tipo != 'metal': cor(tipo, wm=a)
GEO = [None]   # onde a corda prende: distância da mão, altura e cor (a corda é desenhada pelo jogo)
class Arc:
    """perfil do membro: pontos (x, altura a partir da mão) da empunhadura à ponta"""
    def __init__(s, sc, P, r0=8, r1=3, g='wm', corda=0):
        s.sc = sc; GEO[0] = GEO[0] or [round(max(p[0] for p in P), 1), round(max(P, key=lambda p: p[0])[1], 1)]; s.P = [np.array(p, float) for p in P]; s.r0 = r0; s.r1 = r1; Q = [2 * s.P[0] - s.P[1]] + s.P + [2 * s.P[-1] - s.P[-2]]; s.Q = Q; s.n = len(P) - 1
        for k in S: curva(sc, g, [q(p[0], C0 + k * p[1]) for p in P], r0, r1, 34, 1.6)
        t = max(range(len(P)), key=lambda i: P[i][0]); s.cx, s.ch = P[t][0], P[t][1]
        if corda: cn(sc, 'g_w', s.cx, C0 + s.ch, s.cx, C0 - s.ch, .9, .9)
    def at(s, t):
        t = min(.9999, max(0, t)) * s.n; i = int(t); f = t - i; a, b, c, d = s.Q[i:i + 4]; p = .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3); e = .5 * ((c - a) + 2 * (2 * a - 5 * b + 4 * c - d) * f + 3 * (3 * b - a - 3 * c + d) * f * f); e /= max(1e-6, np.linalg.norm(e)); return p, e, np.array([-e[1], e[0]])
    def cada(s, T, fn):
        for k in S:
            for i, t in enumerate(T): p, e, n = s.at(t); fn(k, i, t, p, e, n)
def P2(k, p): return (p[0], C0 + k * p[1])
def ponta(sc, g, k, p, d, L, r, z=0): a = P2(k, p); b = P2(k, p + d / np.linalg.norm(d) * L); pc(sc, g, a[0], a[1], b[0], b[1], r, .3, z, k=.8)
def pena(sc, g, k, p, d, L, w, z=0):   # folha chata: pena, pétala, lâmina
    d = d / np.linalg.norm(d); m = P2(k, p + d * L * .5); el(sc, g, m[0], m[1], z, (w, L * .55, 2.0), a=-math.degrees(math.atan2(d[0], k * d[1])), k=.4)
def fio(sc, A, g, r=1.6, z=6, t0=.06, t1=.94, n=14):   # veio de luz no meio do membro
    for k in S: curva(sc, g, [q(*P2(k, A.at(t)[0]), z) for t in np.linspace(t0, t1, n)], r, r * .6, 40, .3)
def aneis(sc, A, T, r=8, e=1.8, g='wm2'): A.cada(T, lambda k, i, t, p, d, n: sc.torus(g, q(*P2(k, p)), r - t * (r * .45), e, M=look_axis(q(d[0], k * d[1]))))
def punho(sc, x=0, L=17, g='wc', r=7): cn(sc, g, x, C0 - L, x, C0 + L, r, r, k=1.5); [sc.torus('wm2', q(x, C0 + s * L), r + .6, 2.2, M=M0) for s in S]
def joia(sc, x, u=0, r=8, g='g_w', aro='wm2', z=8): an_ = sc.torus(aro, q(x, C0 + u, z - 2), r + 1.6, 2.2, M=M0 @ rot_x(R(90))); sc.sphere(g, q(x, C0 + u, z), r); sc.sphere('wn', q(x - r * .3, C0 + u + r * .35, z + r * .75), r * .28)
def asa(sc, A, t0, n, L, g=('wm', 'wm2'), ab=(8, 62), w=5.4, z=3, cam=2):   # asa de penas em camadas saindo do membro
    for k in S:
        for c in range(cam):
            for i in range(n):
                f = i / max(1, n - 1); p, e, m = A.at(t0 + (.62 - .12 * c) * f * (1 - t0)); a = R(ab[0] + (ab[1] - ab[0]) * f); d = -np.array([math.sin(a + 1.0), -math.cos(a + 1.0)]); d = np.array([-abs(math.cos(R(90) - a)) - .25, .55 + .7 * f]); pena(sc, g[(i + c) % 2], k, p, d, L * (.62 + .5 * math.sin(math.pi * (.25 + f * .6))) * (1 - .3 * c), w * (1 - .1 * c), z + c * 3)
def flor(sc, x, u, r, g='wj', g2='wm2', z=8):
    for m, (n, R_) in enumerate(((6, r), (5, r * .62))): [el(sc, g if (i + m) % 2 else g2, x + math.cos(i * 6.283 / n + m) * R_ * .62, C0 + u + math.sin(i * 6.283 / n + m) * R_ * .62, z + m * 2.5, (R_ * .56, R_ * .44, 2.4), a=math.degrees(i * 6.283 / n + m)) for i in range(n)]
    sc.sphere('g_w', q(x, C0 + u, z + 5), r * .3)
def cranio(sc, x, u, r, g='wo', z=8):
    el(sc, g, x, C0 + u, z, (r, r * .95, r * .8)); el(sc, g, x, C0 + u - r * .85, z + r * .2, (r * .6, r * .45, r * .55)); [sc.sphere('g_w', q(x + s * r * .4, C0 + u - r * .05, z + r * .72), r * .27) for s in S]; [bx(sc, 'wk', x + i * r * .28, C0 + u - r * 1.05, z + r * .7, (r * .06, r * .22, r * .1)) for i in (-1, 0, 1)]
def dragao(sc, k, p, d, e=1, g='wm', g2='wm2', z=2):   # cabeça de dragão na ponta, olhando na direção d
    d = d / np.linalg.norm(d); n = np.array([-d[1], d[0]]); pt = lambda a, b: P2(k, p + d * a * e + n * b * e); h = pt(6, 0); el(sc, g, h[0], h[1], z, (9 * e, 9 * e, 8 * e), k=2); a, b = pt(6, 0), pt(25, 3); cn(sc, g, *a, *b, 7 * e, 3.6 * e, z, k=2); a, b = pt(6, -4), pt(20, -8); cn(sc, g2, *a, *b, 4.4 * e, 2 * e, z, k=1); c = pt(9, 4); sc.sphere('g_w', q(c[0], c[1], z + 7 * e), 2.7 * e)
    for j, (a0, b0, a1, b1) in enumerate(((2, 5, -16, 17), (4, 6, -8, 22), (0, -3, -17, -11))): a, b = pt(a0, b0), pt(a1, b1); pc(sc, g2 if j else 'wo', *a, *b, 3.8 * e, .4, z)
    for j in range(3): a, b = pt(23 - j * 5, 0), pt(22 - j * 5, -5); pc(sc, 'wn', *a, *b, 1.5 * e, .2, z + 3)
def chama(sc, g, k, p, d, L, r, z=2, g2='wn'):   # língua de fogo em S
    d = d / np.linalg.norm(d); n = np.array([-d[1], d[0]]); T = [p, p + d * L * .35 + n * L * .16, p + d * L * .7 - n * L * .08, p + d * L + n * L * .1]; curva(sc, g, [q(*P2(k, x), z) for x in T], r, .4, 12, 1); curva(sc, g2, [q(*P2(k, p + (x - p) * .6), z + r * .8) for x in T], r * .42, .2, 10, .3)
def shard(sc, g, k, p, d, L, r, z=2):   # cristal lapidado
    d = d / np.linalg.norm(d); a, m, b = P2(k, p - d * 3), P2(k, p + d * L * .62), P2(k, p + d * L); cn(sc, g, *a, *m, r * .75, r, z, k=.2); pc(sc, g, *m, *b, r, .3, z, k=.2)
V = lambda x, y: np.array([x, y], float)
# perfis
REC = [(0, 0), (-3, 20), (4, 48), (24, 76), (44, 96), (50, 106), (42, 116)]
GUL = [(0, 0), (-10, 16), (-24, 40), (-16, 68), (14, 90), (42, 102), (50, 110)]
CRE = [(0, 0), (-2, 26), (8, 58), (30, 88), (52, 108)]
ANG = [(0, 0), (-14, 24), (-20, 46), (6, 74), (30, 94), (50, 112)]
D_ = {}
def D(id_): return lambda f: D_.__setitem__(id_, f)
# ------------------------------------------------ raridades
@D('t0')
def _(sc): cores('#8a6236', '#c79a5a', '#4a2e1c', '#fff0c8', tipo='madeira'); A = Arc(sc, REC, 8, 3.4); punho(sc, 0, 16); aneis(sc, A, (.34, .4, .72, .78), 8.6, 1.6); A.cada((.3,), lambda k, i, t, p, e, n: [pena(sc, 'wo' if j else 'wm2', k, p + e * j * 4, V(-.7, -.5 - j * .35), 24 - j * 3, 3.4, 4 + j) for j in range(3)]); A.cada((.98,), lambda k, i, t, p, e, n: ponta(sc, 'wo', k, p, e, 13, 3.6))
@D('t1')
def _(sc): cores('#5c7fc0', '#d6e2f4', '#2c3352', '#8ed0ff'); A = Arc(sc, GUL, 8.4, 3.4); fio(sc, A, 'g_w'); A.cada((.28, .4, .52), lambda k, i, t, p, e, n: pena(sc, 'wm2', k, p, V(-1, .9 + i * .3), 34 - i * 4, 5.6, 2 + i * 2)); A.cada((.99,), lambda k, i, t, p, e, n: pena(sc, 'wm2', k, p - e * 6, e + V(-.5, .2), 30, 4.6, 3)); punho(sc, 0, 13); joia(sc, -4, 0, 8.4)
@D('t2')
def _(sc): cores('#f4bf45', '#fff2c8', '#6a2a1c', '#ffd868', j='#ff5a3a'); A = Arc(sc, GUL, 9, 3.6); fio(sc, A, 'wj', 1.7); asa(sc, A, .16, 7, 50, ('wm2', 'wm'), w=5.8); A.cada((.99,), lambda k, i, t, p, e, n: ponta(sc, 'wm2', k, p, e, 18, 4.6)); aneis(sc, A, (.7, .8), 8.6, 2); punho(sc, 0, 13); joia(sc, -5, 0, 10, 'wj'); [pc(sc, 'wm2', -12, C0 + s * 9, -30, C0 + s * 5, 4.4, .3, 6) for s in S]
@D('t3')
def _(sc):
    cores('#c01f38', '#34202c', '#1c1218', '#ff5a72', w='#ffd6cc', j='#ffb03a'); A = Arc(sc, ANG, 11, 4.4)
    for k in S:   # asa de lâminas por trás e chifre na ponta
        [pena(sc, 'wm2' if i % 2 else 'wm', k, A.at(.12 + i * .085)[0], V(-1, .15 + i * .2), 58 - abs(i - 3) * 5, 7, -4 + i % 2 * 2) for i in range(8)]
        curva(sc, 'wm2', [q(*P2(k, V(44, 106)), 2), q(*P2(k, V(58, 124)), 2), q(*P2(k, V(40, 138)), 2), q(*P2(k, V(14, 132)), 2)], 6.4, .5, 16, 1); curva(sc, 'wm2', [q(-10, C0 + k * 10, 6), q(-36, C0 + k * 12, 8), q(-52, C0 + k * 26, 4), q(-54, C0 + k * 44, 0)], 6, .5, 14, 1)
    fio(sc, A, 'g_w', 2.4, 8); A.cada((.22, .36, .5, .64, .78), lambda k, i, t, p, e, n: (shard(sc, 'g_w', k, p + V(-3, 1), V(-1, .7 + i * .25), 27 - i * 2, 4.6, 7), el(sc, 'wm2', p[0], C0 + k * p[1], 7, (6, 6, 5), a=45, k=.2)))
    A.cada((.99,), lambda k, i, t, p, e, n: ponta(sc, 'wm', k, p, V(.7, .8), 20, 5)); punho(sc, 0, 13); el(sc, 'wm2', -7, C0, 5, (14, 18, 9), k=2); joia(sc, -8, 0, 11)
# ------------------------------------------------ aparências compradas
@D('chamas')
def _(sc): cores('#5a2418', '#ff9a2a', '#2a1410', '#ffd84a', w='#fff4b0', j='#ff5a1a'); A = Arc(sc, REC, 9.4, 4); fio(sc, A, 'g_w', 2.4, 7); A.cada((.12, .24, .36, .48, .6, .72, .84), lambda k, i, t, p, e, n: chama(sc, 'wj' if i % 2 else 'g_w', k, p, V(-1, .6 + .22 * i), 44 - abs(i - 2) * 5, 6.4, 3 + i % 2)); A.cada((.99,), lambda k, i, t, p, e, n: [chama(sc, g, k, p, d, L, 6, 3) for g, d, L in (('wj', V(-.4, 1), 36), ('g_w', V(.5, 1), 24))]); punho(sc, 0, 13); joia(sc, -4, 0, 10, 'g_w', 'wm2')
@D('geada')
def _(sc): cores('#a8dcf4', '#e8f8ff', '#3a6a94', '#bff4ff', j='#5ac0ff'); A = Arc(sc, GUL, 8.4, 3.6); A.cada((.14, .26, .38, .5, .62, .76), lambda k, i, t, p, e, n: (shard(sc, 'wm2' if i % 2 else 'wm', k, p, V(-1, .35 + .3 * i), 42 - abs(i - 2) * 6, 5.6, 1), shard(sc, 'g_w', k, p + V(-2, 0), V(-1, .8 + .3 * i), 22 - i, 3.2, 6))); A.cada((.99,), lambda k, i, t, p, e, n: [shard(sc, g, k, p, d, L, 4.6, 2) for g, d, L in (('g_w', V(-.2, 1), 32), ('wm2', V(.7, 1), 19), ('wm', V(-1, .5), 20))]); punho(sc, 0, 12); [bx(sc, 'g_w', -7, C0, 11, (2, 13, 1.6), a, rr=.6) for a in (0, 60, 120)]; el(sc, 'wj', -7, C0, 6, (10, 10, 6))
@D('sombras')
def _(sc): cores('#3a2a58', '#7a4ac0', '#1a1228', '#d07aff', w='#f0dcff'); A = Arc(sc, ANG, 10, 3.6); fio(sc, A, 'g_w', 1.8, 8); A.cada((.2, .34, .48, .62, .76), lambda k, i, t, p, e, n: chama(sc, 'wm2' if i % 2 else 'wm', k, p, V(-1, -.25 + .3 * i), 50 - i * 5, 7, 1, 'g_w')); [curva(sc, 'wm2', [q(50, C0 + k * 108, 0), q(62, C0 + k * 122, 0), q(44, C0 + k * 134, 0), q(26, C0 + k * 122, 0)], 5, .6, 14, 1) for k in S]; punho(sc, 0, 12); el(sc, 'wm', -8, C0, 4, (17, 13, 8), k=2); el(sc, 'wn', -8, C0, 10, (12, 7.4, 4)); sc.sphere('g_w', q(-8, C0, 13), 5.4); el(sc, 'wk', -8, C0, 17.6, (1.6, 5, 1.6))
@D('colosso')
def _(sc):
    cores('#8c8272', '#ffd05a', '#4a3a2a', '#ffe08a', tipo='pedra'); rng = np.random.default_rng(3); A = Arc(sc, GUL, 7, 4, 'wm2'); A.cada((.1, .24, .38, .52, .66, .8, .93), lambda k, i, t, p, e, n: bloco(sc, 'wm', q(*P2(k, p)), (16 - i * 1.2, 11.6 - i * .5, 11), rng, 4)); A.cada((.17, .31, .45, .59, .73, .87), lambda k, i, t, p, e, n: sc.sphere('g_w', q(*P2(k, p), 6), 5.2 - i * .4)); A.cada((.26, .45), lambda k, i, t, p, e, n: ponta(sc, 'wm', k, p, V(-1, .6 + i * .5), 42 - i * 6, 11)); A.cada((.97,), lambda k, i, t, p, e, n: ponta(sc, 'wm2', k, p, V(-.5, 1), 30, 7)); punho(sc, 0, 11); joia(sc, -9, 0, 13)
@D('relogio')
def _(sc):
    cores('#c8923a', '#ffe4a0', '#4a2e1c', '#7af0ff', w='#fff8e0'); A = Arc(sc, REC, 7.4, 3.4)
    def eng(x, u, r, z=2, g='wm'): sc.torus(g, q(x, C0 + u, z), r, 3, M=M0 @ rot_x(R(90))); [bx(sc, g, x + math.cos(a) * (r + 3.6), C0 + u + math.sin(a) * (r + 3.6), z, (2.6, 2.6, 3), math.degrees(a), rr=.6) for a in np.linspace(0, 6.283, max(8, int(r * .75)) + 1)[:-1]]
    A.cada((.36, .6), lambda k, i, t, p, e, n: (eng(p[0] - 8, k * p[1], 13 - i * 3, 2, 'wm2' if i else 'wm'), sc.sphere('g_w', q(p[0] - 8, C0 + k * p[1], 5), 4))); eng(-9, 0, 25, 1); el(sc, 'wn', -9, C0, 3, (22, 22, 3)); [bx(sc, 'wk', -9 + math.cos(a) * 18, C0 + math.sin(a) * 18, 6.4, (2.6, .9, .6), math.degrees(a), rr=.2) for a in np.linspace(0, 6.283, 13)[:-1]]; bx(sc, 'wm', -9, C0 + 7, 8, (1.4, 9, .8), rr=.3); bx(sc, 'g_w', -4, C0 - 3, 8, (1.4, 7, .8), 58, rr=.3); sc.sphere('wm', q(-9, C0, 8), 3); A.cada((.98,), lambda k, i, t, p, e, n: (ponta(sc, 'wm2', k, p, V(-.3, 1), 25, 4.4), pena(sc, 'wm', k, p + V(-6, 0), V(-1, .8), 16, 3.4, 2))); punho(sc, 8, 9, r=5)
@D('vazio')
def _(sc): cores('#241c40', '#6a4ad0', '#120e20', '#a070ff', w='#e8dcff', j='#5affff'); A = Arc(sc, ANG, 6, 3); A.cada((.12, .26, .4, .54, .68, .82), lambda k, i, t, p, e, n: (shard(sc, 'wm', k, p - e * 9, e, 25, 9 - i * .6, 1), shard(sc, 'g_w', k, p + V(-9 - (i % 2) * 6, 3), V(-1, .5 + .3 * i), 21, 4, 4))); A.cada((.99,), lambda k, i, t, p, e, n: (shard(sc, 'wm2', k, p, V(-.4, 1), 34, 6), shard(sc, 'wj', k, p + V(10, 2), V(.5, 1), 15, 3.2))); punho(sc, 0, 11); sc.torus('wm2', q(-9, C0, 4), 17, 3, M=M0 @ rot_x(R(90))); sc.sphere('wk', q(-9, C0, 5), 13); sc.torus('g_w', q(-9, C0, 9), 12, 1.8, M=M0 @ rot_x(R(76)) @ rot_z(R(20))); sc.sphere('wj', q(-9, C0, 15), 4.4)
@D('aurora')
def _(sc): cores('#2ab8a0', '#ff9ad8', '#1c4a5a', '#7affd8', w='#f0fff8', j='#c88aff'); A = Arc(sc, CRE, 8, 3.4); [curva(sc, g, [q(*P2(k, A.at(t)[0] + V(-6 - 9 * j + 7 * math.sin(t * 7 + j * 1.6), 0)), 2 + j) for t in np.linspace(.04, 1, 13)], 5.4 - j, 1, 40, 1) for k in S for j, g in enumerate(('wm2', 'g_w', 'wj'))]; A.cada((.99,), lambda k, i, t, p, e, n: [chama(sc, g, k, p, d, L, 5, 3) for g, d, L in (('g_w', V(-.5, 1), 34), ('wm2', V(.3, 1), 26), ('wj', V(-1, .6), 25))]); punho(sc, 0, 12); star = [pc(sc, 'wn', -6, C0, -6 + math.cos(a) * L, C0 + math.sin(a) * L, 4, .2, 9) for i, a in enumerate(np.linspace(0, 6.283, 9)[:-1]) for L in ((21,) if i % 2 == 0 else (12,))]; sc.sphere('g_w', q(-6, C0, 11), 6)
@D('rosas')
def _(sc): cores('#3f7a3a', '#ff6a9a', '#2a4a24', '#ffb0cc', w='#fff0f4', j='#e02a5a', tipo='folha'); A = Arc(sc, REC, 7, 3); [curva(sc, 'wc', [q(*P2(k, A.at(t)[0] + V(6.4 * math.sin(t * 17), 0)), 6.4 * math.cos(t * 17)) for t in np.linspace(.03, .97, 26)], 3.2, 1.6, 60, .6) for k in S]; A.cada((.1, .2, .3, .5, .62, .82), lambda k, i, t, p, e, n: ponta(sc, 'wo', k, p + V(-5, 0), V(-1, .3 if i % 2 else .9), 13, 2.8)); A.cada((.24, .44, .7, .9), lambda k, i, t, p, e, n: [pena(sc, 'wm', k, p + V(-4, 0), d, 20, 5.4, 4) for d in (V(-1, 1.1), V(-1, -.4))]); A.cada((.36, .62, .97), lambda k, i, t, p, e, n: flor(sc, p[0] - 9 + i * 3, k * p[1], 12.5 - i * 1.4)); flor(sc, -7, 0, 19); punho(sc, 7, 10, r=5)
@D('trovao')
def _(sc):
    cores('#2a4a9a', '#ffe04a', '#1a2448', '#8af0ff', w='#ffffff'); Z = [(0, 0), (-18, 24), (2, 34), (-14, 62), (16, 70), (14, 92), (50, 112)]; Arc.liso = 0
    A = Arc(sc, REC, 7, 3); Zs = lambda k, dx, r, g, z: [cn(sc, g, Z[i][0] + dx, C0 + k * Z[i][1], Z[i + 1][0] + dx, C0 + k * Z[i + 1][1], r - i * .6, r - .6 - i * .6, z, k=.4) for i in range(len(Z) - 1)]
    for k in S: Zs(k, -7, 8.6, 'wm2', 2); Zs(k, -7, 3.6, 'g_w', 8); [pc(sc, 'wm2', x - 7, C0 + k * u, x - 32, C0 + k * (u + 9), 5.4, .3, 1) for x, u in ((-18, 24), (-14, 62))]; pc(sc, 'g_w', 50, C0 + k * 110, 34, C0 + k * 138, 5.4, .3); pc(sc, 'wm2', 48, C0 + k * 108, 66, C0 + k * 126, 4.6, .3)
    punho(sc, 0, 12); joia(sc, -8, 0, 10.5)
@D('oceano')
def _(sc):
    cores('#1f7ab0', '#8ae8f4', '#174a6a', '#7af4ff', w='#fff4e8', j='#ff8a7a'); A = Arc(sc, GUL, 9, 3.6); fio(sc, A, 'wm2', 2.2, 7)
    def onda(k, x, u, r, g): curva(sc, g, [q(x + 8, C0 + k * (u - r), 1), q(x - r * .9, C0 + k * (u - r * .3), 2), q(x - r * 1.5, C0 + k * (u + r * .7), 3), q(x - r * .8, C0 + k * (u + r * 1.25), 4), q(x - r * .35, C0 + k * (u + r * .75), 5), q(x - r * .75, C0 + k * (u + r * .5), 6)], r * .42, 1, 26, 1)
    for k in S: onda(k, -12, 26, 17, 'wm'); onda(k, -14, 54, 15, 'wm2'); onda(k, 8, 82, 12, 'wm'); onda(k, 40, 104, 9, 'wm2'); [sc.sphere('g_w', q(x, C0 + k * u, 6), r) for x, u, r in ((-42, 44, 3), (-37, 58, 2.2), (-20, 88, 2.6), (12, 108, 2))]
    punho(sc, 0, 11); [el(sc, 'wo' if i % 2 else 'wj', -8 - 11 * math.cos(R(a)), C0 + 15 * math.sin(R(a)), 5, (12, 4.4, 4), a=-a) for i, a in enumerate((-60, -36, -12, 12, 36, 60))]; sc.sphere('wn', q(-2, C0, 11), 7.4)
@D('floresta')
def _(sc):
    cores('#6a4a2a', '#7ac04a', '#4a3420', '#c8ff7a', w='#fff8c8', j='#ffb03a', tipo='casca'); A = Arc(sc, REC, 10, 4); [curva(sc, 'wc', [q(*P2(k, A.at(t)[0] + V(7 * math.sin(t * 13 + 1), 0)), 7 * math.cos(t * 13 + 1)) for t in np.linspace(.03, .9, 22)], 3.6, 1.6, 50, 1) for k in S]
    for k in S:
        p = A.at(.55)[0]; curva(sc, 'wm', [q(p[0], C0 + k * p[1]), q(p[0] - 24, C0 + k * (p[1] + 8)), q(p[0] - 34, C0 + k * (p[1] + 30))], 5, 1, 12, 1); p = A.at(.95)[0]; curva(sc, 'wm', [q(p[0], C0 + k * p[1]), q(p[0] - 20, C0 + k * (p[1] + 8)), q(p[0] - 22, C0 + k * (p[1] + 27))], 4, .8, 10, 1)
    A.cada((.14, .24, .34, .46, .58, .7, .82, .94), lambda k, i, t, p, e, n: [pena(sc, 'wm2' if (i + j) % 3 else 'g_w', k, p + V(-3, j * 3), V(-1, -.5 + j * .8 + .1 * i), 22 - i * .8, 6, 5 + j) for j in range(2 + i % 2)]); A.cada((.4, .75), lambda k, i, t, p, e, n: sc.sphere('wj', q(p[0] - 10, C0 + k * p[1], 11), 4)); punho(sc, 0, 12); joia(sc, -6, 0, 9.4)
@D('ouro')
def _(sc): cores('#ffc83a', '#fff4d0', '#7a1c34', '#fff0b0', j='#e02a4a'); A = Arc(sc, REC, 9.4, 4); aneis(sc, A, (.2, .32, .44, .56, .68, .8), 11, 2.4); A.cada((.26, .5, .74), lambda k, i, t, p, e, n: (pena(sc, 'wm', k, p, V(-1, .5), 34 - i * 6, 7, 1), pena(sc, 'wm2', k, p, V(-1, .5), 24 - i * 5, 4.4, 4), sc.sphere('wj', q(*P2(k, p), 9), 5 - i * .7))); A.cada((.99,), lambda k, i, t, p, e, n: ([ponta(sc, 'wm', k, p + V(-10 + j * 8, 0), V(-.35 + j * .35, 1), 26 - abs(j - 1) * 6, 4) for j in range(3)], [sc.sphere('wj' if j == 1 else 'wm2', q(p[0] - 19 + j * 17, C0 + k * (p[1] + 24 + (4 if j == 1 else 0)), 1), 3.4) for j in range(3)])); punho(sc, 0, 13); el(sc, 'wm', -8, C0, 4, (17, 20, 7), k=2); joia(sc, -9, 0, 11, 'wj'); [sc.sphere('wn', q(-9 + 17 * math.cos(a), C0 + 17 * math.sin(a), 8), 2.6) for a in np.linspace(0, 6.283, 9)[:-1]]
@D('sangue')
def _(sc): cores('#7a1424', '#2a1218', '#1a0c10', '#ff3a4a', w='#ffd8d0', tipo='metal'); A = Arc(sc, ANG, 10, 4); fio(sc, A, 'g_w', 3, 7); A.cada((.16, .3, .44, .58, .72), lambda k, i, t, p, e, n: (pena(sc, 'wm2', k, p, V(-1, 1.5 - .1 * i), 45 - i * 4, 7, 1), pena(sc, 'wm', k, p + V(-2, 2), V(-1, 1.5 - .1 * i), 32 - i * 3, 4, 5))); A.cada((.23, .5, .8), lambda k, i, t, p, e, n: (sc.sphere('g_w', q(p[0] - 8, C0 + k * p[1] - 9, 7), 4), pc(sc, 'g_w', p[0] - 8, C0 + k * p[1] - 7, p[0] - 8, C0 + k * p[1] + 3, 3.4, .3, 7))); A.cada((.99,), lambda k, i, t, p, e, n: (ponta(sc, 'wm', k, p, V(-.7, 1), 36, 6.4), ponta(sc, 'wm2', k, p, V(.6, 1), 21, 5))); punho(sc, 0, 11); cranio(sc, -10, 3, 14); [pc(sc, 'wm', -10 + s * 9, C0 + 12, -10 + s * 23, C0 + 29, 4.6, .3, 6) for s in S]
@D('lunar')
def _(sc):
    cores('#8a96c8', '#eef2ff', '#3a4070', '#cfdcff', w='#ffffff', j='#9ab4ff'); A = Arc(sc, CRE, 7.4, 3.2)
    for k in S: curva(sc, 'wm2', [q(-8, C0, 2), q(-22, C0 + k * 34, 2), q(-16, C0 + k * 70, 2), q(14, C0 + k * 104, 2), q(44, C0 + k * 126, 2)], 15, 1, 34, 1); curva(sc, 'g_w', [q(-13, C0, 14), q(-25, C0 + k * 34, 12), q(-18, C0 + k * 70, 9), q(12, C0 + k * 104, 6)], 2.4, .6, 30, .3); [pc(sc, 'wn', x, C0 + k * u, x + math.cos(a) * L, C0 + k * u + math.sin(a) * L, L * .24, .1, 6) for x, u, L in ((-44, 62, 12), (-26, 98, 8), (-50, 26, 7)) for a in (0, 1.571, 3.1416, 4.712)]
    punho(sc, 4, 12, r=6); joia(sc, -9, 0, 11, 'g_w', 'wm', 15)
@D('dragao')
def _(sc):
    cores('#c8441e', '#ffb04a', '#4a1a12', '#ffe04a', w='#fff0d0'); A = Arc(sc, REC, 11, 6); A.cada(np.linspace(.08, .9, 11), lambda k, i, t, p, e, n: (pena(sc, 'wm2' if i % 2 else 'wm', k, p + V(4, 0), e, 17, 8 - i * .4, 6), ponta(sc, 'wo', k, p + V(-6, 0), V(-1, .55 + t), 24 - i * 1.2, 4.6)))
    A.cada((.97,), lambda k, i, t, p, e, n: dragao(sc, k, p, V(-.75, .8), 1.25)); punho(sc, 0, 12); el(sc, 'wm2', -8, C0, 5, (13, 15, 8), k=1); el(sc, 'g_w', -9, C0, 11, (9, 9, 5)); el(sc, 'wk', -9, C0, 15.6, (1.8, 7, 1.6))
@D('veneno')
def _(sc): cores('#3a5a2a', '#8a4ac0', '#22301c', '#a8ff4a', w='#f0ffd0'); A = Arc(sc, GUL, 11, 5, 'wm'); A.cada(np.linspace(.1, .9, 12), lambda k, i, t, p, e, n: el(sc, 'wm2' if i % 2 else 'wm', p[0], C0 + k * p[1], 5, (9 - i * .3, 5.4, 6), k=.4)); fio(sc, A, 'g_w', 1.8, 10); A.cada((.99,), lambda k, i, t, p, e, n: (dragao(sc, k, p, V(-1, .55), 1.1, 'wm', 'wm2'), [ponta(sc, 'wn', k, p + V(-20, 6 + j * 5), V(-.5, -1), 13, 2.2, 4) for j in S])); A.cada((.3, .5), lambda k, i, t, p, e, n: (ponta(sc, 'wo', k, p, V(-1, .2 + i * .4), 34, 5), sc.sphere('g_w', q(p[0] - 32, C0 + k * (p[1] + 6 + i * 12) - 7, 2), 3.8))); punho(sc, 0, 11); joia(sc, -7, 0, 11)
@D('divina')
def _(sc): cores('#fff4d8', '#ffc84a', '#a8782a', '#fff0a0', w='#ffffff', j='#7ae0ff'); A = Arc(sc, GUL, 8.4, 3.6, 'wm2'); asa(sc, A, .1, 9, 66, ('wm', 'wn'), w=6.4, cam=3); fio(sc, A, 'g_w', 2, 13); A.cada((.99,), lambda k, i, t, p, e, n: (ponta(sc, 'wm2', k, p, V(-.4, 1), 27, 5), ponta(sc, 'wm', k, p, V(.5, 1), 17, 4))); punho(sc, 0, 13, 'wm2'); sc.torus('g_w', q(-8, C0, 4), 24, 2.4, M=M0 @ rot_x(R(90))); [pc(sc, 'wm2', -8 + math.cos(a) * 25, C0 + math.sin(a) * 25, -8 + math.cos(a) * 37, C0 + math.sin(a) * 37, 3.6, .2, 4) for a in np.linspace(1.57, 4.71, 7)]; joia(sc, -8, 0, 11, 'wj')
@D('sombria')
def _(sc):
    cores('#2e2442', '#8a5ae0', '#140e1e', '#b85cff', w='#e8dcc8'); A = Arc(sc, ANG, 9, 4, 'wo'); A.cada(np.linspace(.12, .88, 9), lambda k, i, t, p, e, n: (sc.sphere('wo', q(*P2(k, p), 2), 9.4 - i * .5), curva(sc, 'wo', [q(*P2(k, p + V(-3, 0)), 2), q(*P2(k, p + V(-23, 3 + i)), 6), q(*P2(k, p + V(-31 + i, 17 + i)), 2)], 4.2, .5, 9, .6))); fio(sc, A, 'g_w', 2.6, 11); A.cada((.99,), lambda k, i, t, p, e, n: (chama(sc, 'wm2', k, p, V(-.5, 1), 38, 7, 2, 'g_w'), ponta(sc, 'wo', k, p, V(.6, 1), 21, 4.4))); punho(sc, 0, 11); cranio(sc, -12, 2, 18); [curva(sc, 'wm2', [q(-12 + s * 13, C0 + 14, 6), q(-12 + s * 28, C0 + 21, 2), q(-12 + s * 26, C0 + 41, 0)], 5.4, .6, 10, .8) for s in S]
# ------------------------------------------------ arcos dos trajes lendários
@D('l_celestial')
def _(sc): D_['divina'](sc); [sc.sphere('g_w', q(-44 - i * 3, C0 + s * (26 + i * 17), 3), 3.4 - i * .5) for s in S for i in range(3)]
@D('l_fenixsagrada')
def _(sc): cores('#ff8a1e', '#ffd84a', '#8a2a14', '#fff0a0', w='#fff8d8', j='#ff4a1a'); A = Arc(sc, GUL, 9, 4); asa(sc, A, .1, 9, 66, ('wm', 'wj'), w=6, cam=2); [chama(sc, 'g_w', k, A.at(t)[0], V(-1, .7 + t), 36, 5.4, 10) for k in S for t in (.2, .36, .52, .68)]; A.cada((.99,), lambda k, i, t, p, e, n: [chama(sc, g, k, p, d, L, 6, 3) for g, d, L in (('wj', V(-.6, 1), 38), ('wm2', V(.2, 1), 31), ('wm', V(.8, .8), 20))]); punho(sc, 0, 12); el(sc, 'wm2', -13, C0, 9, (13, 10, 9), k=2); pc(sc, 'wo', -21, C0, -39, C0 - 3, 6, .4, 9); sc.sphere('wk', q(-16, C0 + 3, 17), 2.4); [chama(sc, 'g_w', 1, V(-6, 8), V(-.2 + i * .5, 1), 21, 3.4, 10) for i in range(3)]
@D('l_senhor')
def _(sc):
    cores('#4a4466', '#8a5ad8', '#1c1630', '#c070ff', w='#f0e0ff'); A = Arc(sc, ANG, 10, 4)
    for k in S: asa_couro(sc, q(-12, C0 + k * 16, -6), q(-46, C0 + k * 34, -8), q(-40, C0 + k * 62, -6), [q(x, C0 + k * u, -7) for x, u in ((-70, 74), (-72, 46), (-60, 20), (-34, 10))], 'wm2', 'wm'); curva(sc, 'wm', [q(48, C0 + k * 108), q(62, C0 + k * 126), q(40, C0 + k * 138), q(16, C0 + k * 128)], 6, .5, 14, 1)
    fio(sc, A, 'g_w', 2.2, 8); A.cada((.55, .68, .82), lambda k, i, t, p, e, n: ponta(sc, 'wm', k, p, V(-1, .9), 26 - i * 4, 5)); A.cada((.3, .5, .7), lambda k, i, t, p, e, n: shard(sc, 'g_w', k, p + V(-2, 0), V(-1, 1), 17, 4, 8)); punho(sc, 0, 12); el(sc, 'wm', -8, C0, 5, (14, 17, 8), k=2); joia(sc, -9, 0, 11)
@D('l_ceifador')
def _(sc): cores('#3a4a44', '#9ab0a0', '#18201c', '#3affa8', w='#e8e0c8'); A = Arc(sc, REC, 7.4, 4, 'wc'); [(curva(sc, 'wm', [q(*P2(k, V(6, 58)), 2), q(*P2(k, V(-30, 62)), 2), q(*P2(k, V(-54, 40)), 2), q(*P2(k, V(-58, 14)), 2)], 9, .6, 22, 1), curva(sc, 'g_w', [q(*P2(k, V(2, 54)), 7), q(*P2(k, V(-28, 57)), 7), q(*P2(k, V(-49, 38)), 6), q(*P2(k, V(-54, 20)), 4)], 2.2, .6, 20, .3), curva(sc, 'wm', [q(*P2(k, V(40, 98)), 2), q(*P2(k, V(16, 116)), 2), q(*P2(k, V(-12, 108)), 2), q(*P2(k, V(-26, 90)), 2)], 7, .5, 18, 1)) for k in S]; aneis(sc, A, (.3, .5, .7), 9, 2); punho(sc, 0, 13); cranio(sc, -9, 2, 15)
@D('l_pesadelo')
def _(sc): D_['vazio'](sc); [curva(sc, 'wm2', [q(-20, C0 + s * 12, 2), q(-46, C0 + s * 16, 0), q(-56, C0 + s * 36, -2)], 6, .5, 12, 1) for s in S]
@D('l_carrasco')
def _(sc): cores('#5a5058', '#c02a2a', '#2a1a1c', '#ff4a2e', w='#e8d8c8'); A = Arc(sc, GUL, 9, 4.4); A.cada((.36,), lambda k, i, t, p, e, n: (el(sc, 'wm', p[0] - 17, C0 + k * p[1], 1, (19, 25, 3.4), k=1), el(sc, 'wm2', p[0] - 14, C0 + k * p[1], 4, (11, 16, 3), k=1), sc.sphere('g_w', q(p[0] - 11, C0 + k * p[1], 8), 5))); A.cada((.6, .74, .88), lambda k, i, t, p, e, n: ponta(sc, 'wm', k, p, V(-1, 1), 30 - i * 5, 6)); [sc.torus('wm2', q(*P2(k, A.at(t)[0]), 0), 6, 1.8, M=M0 @ rot_x(R(90)) @ rot_y(R(40))) for k in S for t in (.5, .56, .62, .68, .8)]; A.cada((.99,), lambda k, i, t, p, e, n: ponta(sc, 'wm2', k, p, V(-.5, 1), 29, 6)); punho(sc, 0, 11); cranio(sc, -8, 2, 13, 'wm')
@D('l_cacador')
def _(sc):
    cores('#e4d4b0', '#8a1e28', '#3a1216', '#ff3a34', w='#fff0d8', tipo='reboco'); A = Arc(sc, REC, 9, 5, 'wm')
    for k in S:   # galhada de caça
        for a, L in ((.22, 1.0), (.5, .85), (.78, .65)): p = A.at(a)[0]; curva(sc, 'wm', [q(p[0], C0 + k * p[1]), q(p[0] - 26 * L, C0 + k * (p[1] + 4)), q(p[0] - 42 * L, C0 + k * (p[1] + 22 * L)), q(p[0] - 46 * L, C0 + k * (p[1] + 44 * L))], 5.6 * L, .6, 16, 1); pc(sc, 'wm', p[0] - 29 * L, C0 + k * (p[1] + 8), p[0] - 52 * L, C0 + k * (p[1] + 2), 3.4 * L, .4); pc(sc, 'wm', p[0] - 40 * L, C0 + k * (p[1] + 20 * L), p[0] - 30 * L, C0 + k * (p[1] + 38 * L), 3 * L, .4)
        curva(sc, 'wm2', [q(*P2(k, A.at(t)[0] + V(7.6 * math.sin(t * 24), 0)), 7.6 * math.cos(t * 24)) for t in np.linspace(.1, .46, 20)], 2.8, 2.8, 44, .5)
    fio(sc, A, 'g_w', 2, 8); A.cada((.99,), lambda k, i, t, p, e, n: ponta(sc, 'wm2', k, p, V(-.2, 1), 26, 5.4)); punho(sc, 0, 12); cranio(sc, -9, 2, 16, 'wo'); [pena(sc, 'wm2', -1, V(-2 - i * 5, 20), V(-.3 - i * .3, 1), 28 - i * 4, 4.4, 9) for i in range(3)]
@D('l_carmim')
def _(sc): cores('#c8ccd8', '#c81e34', '#3a1a24', '#ff4a5a', w='#ffffff'); A = Arc(sc, REC, 8.6, 3.6, 'wm2'); A.cada((.14, .28, .42, .56, .7, .84), lambda k, i, t, p, e, n: pena(sc, 'wm', k, p, V(-1, 1.15), 48 - abs(i - 2) * 6, 6.4, 1 + i % 2 * 2)); fio(sc, A, 'g_w', 2, 9); A.cada((.99,), lambda k, i, t, p, e, n: pena(sc, 'wm', k, p - e * 8, V(-.3, 1), 40, 5.4, 2)); punho(sc, 0, 13); joia(sc, -7, 0, 11)
# trajes novos
@D('l_cerejeira')
def _(sc): cores('#2a1c22', '#d8283c', '#1a1014', '#ffc0d8', w='#fff4f8', j='#ff8ab4'); A = Arc(sc, REC, 7.4, 3.6); aneis(sc, A, np.linspace(.12, .56, 7), 9, 2, 'wm2'); [curva(sc, 'wc', [q(*P2(k, A.at(a)[0]), 3), q(*P2(k, A.at(a)[0] + V(-24, 6)), 4), q(*P2(k, A.at(a)[0] + V(-40, 26)), 3)], 4, .8, 12, .8) for k in S for a in (.3, .66)]; [flor(sc, A.at(a)[0][0] + x, k * (A.at(a)[0][1] + y), r, 'wj', 'wn', 7) for k in S for a, x, y, r in ((.3, -23, 7, 11), (.3, -39, 25, 8.4), (.66, -21, 8, 10), (.66, -38, 26, 7.4), (.95, -3, 6, 9))]; punho(sc, 0, 15, 'wm2'); flor(sc, -7, 0, 14, 'wn', 'wj'); curva(sc, 'wm2', [q(8, C0 - 14, 3), q(22, C0 - 26, 3), q(15, C0 - 48, 3), q(24, C0 - 63, 3)], 3.4, 2, 14, .6)
@D('l_draconico')
def _(sc): D_['dragao'](sc); A = Arc(sc, REC, 2, 1, 'wm', 0); [asa_couro(sc, q(-4, C0 + k * 22, -4), q(-34, C0 + k * 36, -8), q(-46, C0 + k * 54, -6), [q(*z, -6) for z in ((-66, C0 + k * 66), (-60, C0 + k * 38), (-50, C0 + k * 14), (-26, C0 + k * 8))], 'wm', 'wo') for k in S]
@D('l_alfa')
def _(sc):
    cores('#dfe6f2', '#5a6a8a', '#3a3a4a', '#8ad4ff', w='#ffffff'); A = Arc(sc, GUL, 9, 4, 'wm2'); [[pena(sc, 'wm' if (i + j) % 3 else 'wn', k, A.at(t)[0] + V(-2, 0), V(-1, -.3 + .5 * j + t), 27 - j * 3 - i, 5, 4 + j) for j in range(3)] for k in S for i, t in enumerate(np.linspace(.12, .66, 6))]; A.cada((.8, .9), lambda k, i, t, p, e, n: ponta(sc, 'wo', k, p, V(-1, 1), 22, 4.4)); A.cada((.99,), lambda k, i, t, p, e, n: curva(sc, 'wo', [q(*P2(k, p)), q(*P2(k, p + V(-8, 18))), q(*P2(k, p + V(-28, 24)))], 6, .5, 12, 1)); punho(sc, 0, 11)
    el(sc, 'wm', -10, C0, 7, (16, 14, 11), k=3); cn(sc, 'wm', -16, C0 - 2, -36, C0 - 5, 9, 5, 9, k=3); sc.sphere('wk', q(-39, C0 - 3, 11), 4); [pc(sc, 'wm', -5 + s * 4, C0 + 9, 3 + s * 5, C0 + 28, 5.4, .4, 5 + s * 5) for s in S]; sc.sphere('g_w', q(-17, C0 + 4, 17), 3.4); [pc(sc, 'wn', -24 - i * 5, C0 - 9, -25 - i * 5, C0 - 16, 2, .2, 13) for i in range(3)]
@D('l_feerico')
def _(sc):
    D_['floresta'](sc); cor(None, wj='#ffd8ff'); [(el(sc, 'g_w', -22, C0 + k * (24 + i * 13), 12 + i, (17 - i * 3, 9 - i, 1.6), a=k * (20 + i * 26)), el(sc, 'wj', -21, C0 + k * (24 + i * 13), 14 + i, (10 - i * 2, 4, 1), a=k * (20 + i * 26))) for k in S for i in range(2)]
@D('l_tempestade')
def _(sc): D_['trovao'](sc); [[pena(sc, 'wn' if i % 2 else 'wm', k, V(-6 + i * 6, 40 + i * 13), V(-1, .8 + .15 * i), 40 - i * 4, 5.6, -5) for i in range(5)] for k in S]
@D('l_estelar')
def _(sc):
    cores('#28306e', '#f0c25a', '#141838', '#fff0b0', w='#ffffff', j='#7ac8ff'); A = Arc(sc, CRE, 9, 4); E = [(-20, 14), (-38, 34), (-24, 54), (-34, 78), (-6, 92), (10, 116), (36, 124)]
    for k in S: [cn(sc, 'wm2', *P2(k, V(*E[i])), *P2(k, V(*E[i + 1])), 1.7, 1.7, 3) for i in range(6)]; [[pc(sc, 'g_w' if i % 2 else 'wn', *P2(k, V(*e)), e[0] + math.cos(a) * L, C0 + k * e[1] + math.sin(a) * L, L * .27, .1, 5) for a, L in ((0, 10), (1.571, 13), (3.1416, 10), (4.712, 13))] for i, e in enumerate(E)]
    fio(sc, A, 'wj', 2, 8); aneis(sc, A, (.3, .55, .8), 10, 2.2); punho(sc, 0, 13); sc.torus('wm2', q(-7, C0, 7), 20, 2, M=M0 @ rot_x(R(70)) @ rot_z(R(25))); sc.sphere('wj', q(-7, C0, 7), 12); sc.torus('g_w', q(-7, C0, 8), 16, 1.6, M=M0 @ rot_x(R(20)) @ rot_z(R(-30))); A.cada((.99,), lambda k, i, t, p, e, n: ponta(sc, 'wm2', k, p, V(.1, 1), 20, 5))
@D('l_inverno')
def _(sc): D_['geada'](sc); cor(None, wj='#9ad8ff'); A = Arc(sc, GUL, 2, 1, 'wm', 0); asa(sc, A, .12, 7, 58, ('wn', 'wm'), w=5, z=-6, cam=1)
@D('l_faraonico')
def _(sc):
    cores('#f0b838', '#1f8a9a', '#3a2a5a', '#7af4e8', w='#fff4d0', j='#e0403a'); A = Arc(sc, REC, 9, 4); aneis(sc, A, np.linspace(.14, .9, 9), 10.4, 2.6, 'wm2'); [[(pena(sc, g, k, V(-4, 6 + i * 6), V(-1, .25 + i * .3), L, 5.6, z)) for g, L, z in (('wm', 52 - i * 3, 0), ('wm2', 38 - i * 3, 4), ('wj', 23 - i * 2, 7))] for k in S for i in range(6)]
    A.cada((.99,), lambda k, i, t, p, e, n: (curva(sc, 'wm', [q(*P2(k, p)), q(*P2(k, p + V(0, 19))), q(*P2(k, p + V(-19, 25)))], 6, 4, 12, 1), el(sc, 'wm2', p[0] - 9, C0 + k * (p[1] + 13), 0, (11, 13, 3), k=1), sc.sphere('g_w', q(p[0] - 20, C0 + k * (p[1] + 25), 4), 3))); punho(sc, 2, 13); el(sc, 'wm2', -8, C0, 9, (11, 15, 7), k=1); cn(sc, 'wm', -8, C0 - 14, -8, C0 + 14, 1.4, 1.4, 16); el(sc, 'wm2', -8, C0 + 17, 9, (7, 5, 5)); sc.sphere('g_w', q(-8, C0 + 27, 8), 7)
@D('infinito')   # Torre Infinita
def _(sc):
    cores('#3a4590', '#f4cf6a', '#20265a', '#6af0ff', w='#ffffff', j='#a070ff'); A = Arc(sc, GUL, 9.4, 4); fio(sc, A, 'g_w', 2.2, 8); aneis(sc, A, (.3, .5, .7, .88), 10.4, 2.4)
    for k in S: curva(sc, 'wm2', [q(-20, C0 + k * 22, 2), q(-50, C0 + k * 40, 2), q(-56, C0 + k * 78, 2), q(-24, C0 + k * 108, 2), q(20, C0 + k * 120, 2)], 4.4, 1, 26, 1); curva(sc, 'g_w', [q(-20, C0 + k * 24, 6), q(-44, C0 + k * 42, 6), q(-49, C0 + k * 76, 6), q(-22, C0 + k * 102, 6)], 1.6, .6, 24, .3); [[pc(sc, 'wn', x, C0 + k * u, x + math.cos(a) * L, C0 + k * u + math.sin(a) * L, L * .25, .1, 7) for a, L in ((0, z), (1.571, z * 1.4), (3.1416, z), (4.712, z * 1.4))] for x, u, z in ((-56, 64, 10), (-30, 102, 8), (-40, 34, 7))]
    A.cada((.99,), lambda k, i, t, p, e, n: (ponta(sc, 'wm2', k, p, V(-.3, 1), 24, 5), shard(sc, 'g_w', k, p + V(6, 2), V(.5, 1), 15, 3.4))); punho(sc, 0, 12); [sc.torus('wm2' if j else 'g_w', q(-10 + (j * 2 - 1) * 0, C0 + (j * 2 - 1) * 9, 8 + j), 10, 2.4, M=M0 @ rot_x(R(90))) for j in (0, 1)]; sc.sphere('wj', q(-10, C0, 12), 6)
LISTA = list(D_)
def um63(n):
    GEO[0] = None; sc = Scene(); D_[n](sc); im = pinta(sc, AW, AH, AF, ss=3, contorno=.8, brilho=1.12); return n, (np.asarray(im), GEO[0] + [CORDA[0]])
def folha():
    with ProcessPoolExecutor(2) as ex: return dict(ex.map(um63, LISTA))
if __name__ == '__main__':
    F = folha(); col = 10; ln = (len(LISTA) + col - 1) // col; W = Image.new('RGBA', (AW * col, AH * ln)); [W.paste(Image.fromarray(F[n][0]), (i % col * AW, i // col * AH)) for i, n in enumerate(LISTA)]
    W.save(sys.argv[1] + '/arcos67.webp', 'WEBP', quality=90, alpha_quality=95, method=6); json.dump(dict(w=AW, h=AH, col=col, mao=AF + C0, L=LISTA, geo={n: F[n][1] for n in LISTA}), open(sys.argv[1] + '/arcos67.json', 'w')); b = Image.new('RGBA', W.size, (70, 76, 70, 255)); b.alpha_composite(W); b.convert('RGB').save('/tmp/arc/prev.png'); print(len(LISTA), W.size, os.path.getsize(sys.argv[1] + '/arcos67.webp') // 1024, 'KB')
