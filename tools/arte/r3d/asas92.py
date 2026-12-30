"""Asas em alta definição (v92, arte original). Uma asa só (a da direita), em 9 posições da batida: de baixo (0) para cima (8). O jogo espelha, gira e apaga a de longe.
Quadro 208×299 = 64×92 unidades em 3,25×; a raiz da asa fica em (8, 58) unidades do canto de cima.
uso: python3 asas92.py <pasta assets/cos> [nome,…] | prev nome,… saida.png"""
from base89 import *
PX, UW, UH, RX, RY, NF = 3.25, 64, 92, 8, 58, 9
c_, s_ = math.cos, math.sin
class A:
    """cena de uma asa: o = raiz, p = batida (-1..1); q(x, y, z) leva o plano da asa para o mundo, com o cotovelo dobrando depois do ombro"""
    def __init__(s, p, am=20, co=13, base=0): s.sc = Scene(); s.p = p; s.a = R(base + am * p); s.b = R(co * p); s.co = 17.
    def q(s, x, y, z=0.):
        r = math.hypot(x, y); d = s.b * min(1, max(0, (r - 8) / 26)); a = s.a + d; return v(x * c_(a) - y * s_(a), x * s_(a) + y * c_(a), z + abs(s.p) * 0)
    def pt(s, *P): return [s.q(*(p if len(p) > 2 else (*p, 0))) for p in P]
    def cv(s, g, P, r0, r1, n=14, k=.8, meio=None): return curva(s.sc, g, s.pt(*P), r0, r1, n, k, meio)
    def pena(s, g, x, y, ang, L, w, z=0, curv=0, esp=.55):
        a = R(ang); m1 = (x + c_(a) * L * .5, y + s_(a) * L * .5); P0, P1 = s.q(x, y, z), s.q(x + c_(a) * L, y + s_(a) * L, z - .3); d = nrm(P1 - P0); X = nrm(np.cross(d, v(0, 0, 1))); s.sc.ell(g, (P0 + P1) / 2, (w, np.linalg.norm(P1 - P0) * .52, esp), M=np.stack([X, d, np.cross(X, d)], 1))
    def ponta(s, g, x, y, ang, L, r, z=0): a = R(ang); s.sc.pcone(g, s.q(x, y, z), s.q(x + c_(a) * L, y + s_(a) * L, z), r, .08)
    def bola(s, g, x, y, r, z=0): s.sc.sphere(g, s.q(x, y, z), r)
    def disco(s, g, x, y, rx, ry, z=0, a=0, esp=.4): s.sc.ell(g, s.q(x, y, z), (rx, ry, esp), M=rot_z(s.a + R(a)))
def cresce(t, a, b): return a + (b - a) * t
BR = [(0, 0), (9, 11), (17, 17.5), (27, 21)]   # osso: raiz, cotovelo, punho
def no_osso(t):
    P = BR; k = min(2.999, t * 3); i = int(k); f = k - i; return P[i][0] * (1 - f) + P[i + 1][0] * f, P[i][1] * (1 - f) + P[i + 1][1] * f
def ave(w, g, g2, g3=None, esc=1., larg=1., n=(10, 10, 9, 8), jog=0., osso=None, bri=None, topo=66, LP=30.):
    """asa de penas: primárias em leque no punho, secundárias no braço e três fileiras de cobertura por cima"""
    g3 = g3 or g; rg = np.random.default_rng(3)
    for i in range(n[0]):   # primárias
        t = i / (n[0] - 1); x, y = no_osso(.62 + .38 * (1 - t)); a = topo - t * 118 + 8 * w.p * (1 - t); L = LP * (1.06 - .1 * abs(t - .3) - .26 * t) * esc * (1 + jog * rg.uniform(-.2, .1)); w.pena(g if i % 2 == 0 else g + '~2', x, y, a, L, 2.5 * larg, -1.2 - t * .5 + (i % 2) * .35); bri and i % 2 == 0 and w.pena(bri, x + c_(R(a)) * L * .82, y + s_(R(a)) * L * .82, a, L * .22, .8, -.2)
    for i in range(n[1]):   # secundárias
        t = i / (n[1] - 1); x, y = no_osso(.62 * (1 - t) + .02); a = -52 - t * 44 + 5 * w.p; L = (23 - 9 * t) * esc * (1 + jog * rg.uniform(-.2, .1)); w.pena(g if i % 2 else g + '~2', x, y, a, L, 2.5 * larg, -.9 + (i % 2) * .35)
    for cam, (m, L0, zz, gg) in enumerate(((n[2], 15, .2, g2), (n[3], 9.4, 1.1, g3), (n[3], 5.6, 1.9, g2))):
        for i in range(m): t = i / (m - 1); x, y = no_osso(1 - t * .97); a = 52 - t * 138 + 6 * w.p * (1 - t); w.pena(gg if i % 2 else gg + '~2', x, y, a, L0 * (1.15 - .4 * t) * esc, (2.2 - cam * .25) * larg, zz + (i % 2) * .3)
    w.cv(osso or g2, [(*p, 2.) for p in BR] + [(31, 22, 1.5)], 2.6, .9, 14, .8, 2.1)
def couro(w, g, mem, esc=1., garra='garra', dedos=((41, 34), (47, 15), (41, -6), (28, -19), (13, -22)), punho=(20, 26), rasgo=0., esp=0, vb=None, n=15, og=None, seg=0):
    """asa de couro: braço, dedos curvos e pele com a barra recortada"""
    sc = w.sc; px, py = punho; sc.group(mem, .5); D = [(x * esc, y * esc) for x, y in dedos]; ra = np.random.default_rng(5); C0 = (3, -9)
    for i in range(len(D)):
        a = D[i]; b = D[i + 1] if i + 1 < len(D) else C0
        for t in np.linspace(0, 1, n):
            f = (a[0] * (1 - t) + b[0] * t, a[1] * (1 - t) + b[1] * t); o = (px, py) if i + 1 < len(D) else (px * (1 - t) * .9 + 1, py * (1 - t) * .9 + 1); q = .24 * s_(math.pi * t) + (rasgo * ra.uniform(0, .5) if 0 < t < 1 else 0); f = (f[0] + (o[0] - f[0]) * q, f[1] + (o[1] - f[1]) * q); m = (o[0] * .5 + f[0] * .5, o[1] * .5 + f[1] * .5); z = -1.4 * s_(math.pi * t); sc.group(mem + '~i', .5); sc.cone(mem + '~i', w.q(*o, -.6), w.q(*m, z - .4), .5, .85 * esc, k=.5); sc.cone(mem, w.q(*m, z - .4), w.q(*f, -.2), .85 * esc, 1.25 * esc, k=.5)
    for i, d in enumerate(D): cx, cy = (px + d[0]) / 2, (py + d[1]) / 2; nx, ny = -(d[1] - py), d[0] - px; L = math.hypot(nx, ny); b = 3.2 * esc; w.cv(g + '~d', [(px, py, .5), (cx + nx / L * b, cy + ny / L * b, 1.), (d[0], d[1], .3)], 1.25, .35, 10, .4); garra and w.ponta(garra, d[0], d[1], math.degrees(math.atan2(d[1] - cy, d[0] - cx)), 3.4 * esc, .7, .3); vb and w.cv(vb, [(cx + nx / L * b, cy + ny / L * b, 1.7), (d[0] * .94 + px * .06, d[1] * .94 + py * .06, 1.)], .42, .2, 6, .1)
    w.cv(g, [(0, 0, .6), (6, 13, 1.2), (px, py, 1.)], 2.7, 1.7, 12, .8, 2.); w.bola(g, px, py, 2.1, 1.); garra and (w.ponta(garra, px, py, 78, 9 * esc, 1.5, 1.2), w.ponta(garra, px - 1, py, 118, 5 * esc, 1.1, 1.2))
    for i in range(esp): t = (i + 1) / (esp + 1); x, y = 6 * 2 * t * (1 - t) + px * t * t, 13 * 2 * t * (1 - t) + py * t * t; w.ponta(og or garra, x, y, 128 - t * 24, 5.4 * esc, 1.2, .8)
def lamina(w, g, borda, cam=3, brilho=None, nn=(9, 8, 6), L=34., off=0.):
    """asa de lâminas (cristal, metal): fileiras soltas, como penas duras"""
    for c in range(cam):
        n = nn[c]; LL = L * (1, .68, .42)[c]
        for i in range(n): t = i / (n - 1); a = 70 - t * 136 + 7 * w.p * (1 - t); x, y = no_osso(1 - t * .92); x += c_(R(a)) * off; y += s_(R(a)) * off; l = LL * (1 - .34 * abs(t - .22)); z = c * 1.3 + (i % 2) * .4; P0, P1 = w.q(x, y, z), w.q(x + c_(R(a)) * l, y + s_(R(a)) * l, z); m = P0 * .62 + P1 * .38; gg = g if (i + c) % 2 else borda; w.sc.pcone(gg, m, P1, 2.1 - c * .3, .1); w.sc.pcone(gg, m, P0, 2.1 - c * .3, .5); brilho and c == 0 and i % 2 == 0 and w.sc.cone(brilho, m + v(0, 0, 1.6), P0 * .2 + P1 * .8 + v(0, 0, .9), .42, .2)
def petala(w, g, bo, pts, raio=(0, 0), nerv=None, z=0, n=34, dentro=.86):
    """membrana de borboleta: contorno fechado preenchido a partir da raiz, com barra de outra cor e nervuras"""
    Q = [np.array(p, float) for p in pts]; P = [2 * Q[0] - Q[1]] + Q + [2 * Q[-1] - Q[-2]]; C = []
    for i in range(1, len(P) - 2):
        for t in np.linspace(0, 1, max(2, n // (len(P) - 3)), endpoint=False): a, b, c, d = P[i - 1:i + 3]; C.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    C.append(Q[-1]); w.sc.group(g + '~i', .6); w.sc.group(g, .6); w.sc.group(bo, .6); o = np.array(raio, float)
    for i, p in enumerate(C): m = o + (p - o) * dentro; w.sc.cone(g + '~i', w.q(*o, z), w.q(*(o * .5 + m * .5), z), .4, .9, k=.6); w.sc.cone(g, w.q(*(o * .5 + m * .5), z), w.q(*m, z), .9, 1.35, k=.6); w.sc.cone(bo, w.q(*m, z + .25), w.q(*p, z), 1.35, 1.1, k=.6)
    if nerv: [w.sc.cone(nerv, w.q(*o, z + .9), w.q(*(o + (C[i] - o) * .9), z + 1.25), .5, .22) for i in range(2, len(C) - 2, max(3, len(C) // 8))]
    return C
F = {}; SEMGIRO = ('asa_morcego', 'asa_demonio', 'asa_diabo', 'asa_dragao', 'asa_ossos', 'asa_lanterna', 'asa_borboleta', 'asa_seda')
def asa(nome, mats, **kw):
    def d(f): F[nome] = (f, {**MAT, **mats}, {'base': -13 if nome not in SEMGIRO else 0, **kw}); return f
    return d
pn = lambda a, b, s=1.: mt('pena', a, b, 0, s)
@asa('asa_anjo', dict(a=pn('#ffffff', '#d4e2f8'), b=pn('#ffffff', '#eef4ff')))
def _(w): ave(w, 'a', 'b')
@asa('asa_celeste', dict(a=pn('#f4f8ff', '#6fa4ee'), b=pn('#ffffff', '#b8d4fa'), c=pn('#e4eefc', '#8ab8f4'), arm=mt('metal', '#e8eefa', '#8a9cc4', 1)))
def _(w): ave(w, 'a', 'b', 'c', 1.06, topo=70, osso='arm', bri='g_g'); w.cv('ouro', [(0, 0, 3.6), (9, 11, 3.8), (17, 17.5, 3.8), (29, 21.6, 3.2)], .7, .4, 12, .3); w.bola('ouro', 17, 17.5, 2.8, 2.4); w.bola('g_g', 17, 17.5, 1.8, 4.2)
@asa('asa_dourada', dict(a=mt('metal', '#ffd05a', '#a86414', 1), b=mt('metal', '#ffe9a0', '#c8882a', 1), c=mt('metal', '#f0b030', '#8a4c10', 1), rubi=mt('luz', '#ff4a3a')))
def _(w): ave(w, 'a', 'b', 'c', 1.04, .95, topo=70); w.cv('b', [(0, 0, 3), (9, 11, 3.2), (17, 17.5, 3.2), (28, 21, 2.8)], .8, .5, 12, .3); w.bola('b', 17, 17.5, 3., 2.4); w.bola('rubi', 17, 17.5, 1.9, 4.4); w.ponta('a', 29, 22, 62, 9, 1.6, 1.4)
@asa('asa_corvo', dict(a=pn('#2c2c3a', '#10101a'), b=pn('#40425a', '#1c1c2a'), c=pn('#34344a', '#3a4a8a')))
def _(w): ave(w, 'a', 'b', 'c', 1.05, 1.05, jog=1.); [w.ponta('garra', *no_osso(t), 110 - t * 30, 5, 1., 2) for t in (.55, .8, 1.)]
@asa('asa_fenix', dict(a=pn('#e8481c', '#ffc83a'), b=pn('#ff7a24', '#ffd85a'), c=pn('#c42a18', '#ff8a2a')), glow=.8)
def _(w):
    ave(w, 'a', 'b', 'c', 1.06, topo=74, bri='g_a'); t = w.p
    for i in range(5): x, y = no_osso(.98 - i * .1); a = R(66 - i * 24); l = 27; b = (x + c_(a) * l, y + s_(a) * l); w.cv('g_f', [(*b, -.8), (b[0] + c_(a) * 5 + 1.4, b[1] + s_(a) * 5, -.8), (b[0] + c_(a) * 9, b[1] + s_(a) * 9 + 3 + t, -.8)], 1.5, .15, 6, .3)
@asa('asa_fogo', dict(br=mt('pedra', '#4a2018', '#ff6a1a', 0, 1.6), g_a=mt('luz', '#ffb030'), g_f=mt('luz', '#ff5a10')), glow=.55)
def _(w):
    t = w.p * 2
    for c, (n, L, g, z, r) in enumerate(((11, 33, 'g_f', -1, 2.3), (9, 21, 'g_a', .8, 1.7))):
        for i in range(n): u = i / (n - 1); x, y = no_osso(1 - u * .96); a = R(72 - u * 150 + 6 * w.p); l = L * (1 - .3 * abs(u - .2) - .2 * u) * (1.1 if i % 2 else .86); d = (c_(a), s_(a)); nx = (-d[1], d[0]); k = 2.2 * s_(i * 2.1 + t); w.cv(g, [(x, y, z), (x + d[0] * l * .4 + nx[0] * k, y + d[1] * l * .4 + nx[1] * k, z), (x + d[0] * l * .75 - nx[0] * k, y + d[1] * l * .75 - nx[1] * k, z), (x + d[0] * l + nx[0] * k * .6, y + d[1] * l + 2.4, z)], r, .12, 11, .5, r * 1.25)
    w.cv('br', [(*p, 2.6) for p in BR], 2.5, 1.1, 12, .6)
@asa('asa_raio', dict(a=mt('gelo', '#3a8aff', '#e0f4ff'), b=mt('metal', '#33406e', '#161c38', 1), g_y=mt('luz', '#fff27a'), g_b=mt('luz', '#5ab8ff')), glow=.8)
def _(w):
    lamina(w, 'a', 'a~2', 2, 'g_b', (9, 7, 5), 31, 2.); w.cv('b', [(*p, 3.4) for p in BR], 2.4, 1.2, 12, .5); rg = np.random.default_rng(int(w.p * 8 + 20)); [w.bola('g_y', *no_osso(q), 1.3, 5.4) for q in (.33, .66, 1.)]
    for i in range(6):
        x, y = no_osso(1 - i * .17); a = R(68 - i * 27); l = 37 - abs(i - 1) * 2.4; P = [(x, y)]
        for j in range(1, 6): u = j / 5; k = (2.6 if j % 2 else -2.6) * (1 - .3 * u) + rg.uniform(-.8, .8); P.append((x + c_(a) * l * u - s_(a) * k * (j < 5), y + s_(a) * l * u + c_(a) * k * (j < 5)))
        [w.sc.cone('g_y', w.q(*P[j], 4.4), w.q(*P[j + 1], 4.4), 1. - j * .16, .9 - j * .16) for j in range(5)]
@asa('asa_gelo', dict(a=mt('gelo', '#7accfa', '#ffffff'), b=mt('gelo', '#3f9ae4', '#d8f6ff')))
def _(w): lamina(w, 'a', 'b', 3, None, (10, 8, 6), 35); [w.ponta('a', *no_osso(t), 118 - t * 34, 9 + 3 * (i % 2), 1.7, 3) for i, t in enumerate((.2, .38, .55, .72, .9))]; w.cv('b', [(*p, 3.4) for p in BR], 2.4, 1.2, 12, .5); w.bola('g_g', 17, 17.5, 1.9, 5.6)
@asa('asa_morcego', dict(g=mt('pelo', '#4a3850', '#1c1422', 0, 1.3), m=mt('couro', '#4a2c5a', '#a8486e')))
def _(w): couro(w, 'g', 'm', .98)
@asa('asa_demonio', dict(g=mt('pele', '#4a1a3a', '#1e0a1c'), m=mt('couro', '#8a1430', '#f0503c'), garra=mt('osso', '#e8d0b0', '#8a5a44')))
def _(w): couro(w, 'g', 'm', 1.06, rasgo=.12, esp=4)
@asa('asa_diabo', dict(g=mt('pedra', '#3a1a1c', '#160a0c', 0, 1.6), m=mt('couro', '#2c0c12', '#e8401a'), garra=mt('osso', '#2a1c20', '#0e080c')), glow=.7)
def _(w): couro(w, 'g', 'm', 1.08, rasgo=.55, esp=5, vb='g_f'); w.bola('g_f', 20, 26, 1.4, 3.4)
@asa('asa_dragao', dict(g=mt('escama', '#2f8a4a', '#12402a', 0, 1.2), m=mt('couro', '#1c6446', '#c8b444', 0, .9), garra=mt('osso', '#f0dcae', '#a07a3c')))
def _(w): couro(w, 'g', 'm', 1.1, esp=5, dedos=((44, 33), (48, 17), (45, 0), (35, -14), (22, -21), (10, -20)))
@asa('asa_ossos', dict(m=mt('couro', '#3a4a2c', '#86b848', 0, 1.3), osso=mt('osso', '#f0e6cc', '#a08c60')), glow=.7)
def _(w):
    D = ((42, 32), (47, 13), (40, -7), (27, -19)); couro(w, 'osso', 'm', 1., 'osso~g', D, rasgo=1.1)
    for x, y in D: [w.bola('osso~n', 20 + (x - 20) * t + 1.2 * s_(t * 3.1), 26 + (y - 26) * t + 2.6 * s_(t * 3.1), 1.7 - t * .5, 1.1) for t in (.3, .58, .82)]
    [w.bola('osso~n', *no_osso(t), 2.3, 1.6) for t in (0., .3, .6)]; c = w.q(20, 27, 3.4); w.sc.ell('osso~k', c, (3.6, 3.5, 3.2)); w.sc.ell('osso~k', c + v(0, -3, .8), (2.3, 1.6, 2.)); [w.sc.sphere('preto', c + v(s * 1.4, .2, 2.6), 1.05) for s in S2]; [w.sc.sphere('g_e', c + v(s * 1.4, .2, 3.3), .5) for s in S2]
@asa('asa_borboleta', dict(a=mt('couro', '#ff3f9e', '#ffd0ee', 0, 1.2), b=mt('liso', '#2a1030', '#14061a'), c=mt('couro', '#ff8ad0', '#ffffff', 0, 1.2), d=mt('luz', '#ffe8f8')))
def _(w):
    petala(w, 'a', 'b', [(3, 3), (12, 24), (28, 36), (43, 34), (46, 22), (37, 8), (20, 1), (4, -1)], nerv='b', dentro=.84); petala(w, 'c', 'b', [(3, -1), (17, -1), (31, -6), (33, -18), (24, -29), (15, -24), (6, -11)], nerv='b', z=-.8, dentro=.84)
    [w.disco('d', x, y, r, r, 1.4) for x, y, r in ((40, 31, 1.3), (43.5, 26, 1.1), (42.5, 20, .9), (30, -20, 1.1), (31.5, -14, .9), (25, -25.5, .9))]; w.disco('b', 30, 24, 4.4, 5.2, 1.5, -20); w.disco('c', 30.4, 24.4, 3., 3.7, 2., -20); w.disco('d', 31, 25, 1.3, 1.6, 2.5); w.disco('b', 21, -13, 3., 3.4, .8); w.disco('d', 21, -13, 1.3, 1.5, 1.4)
@asa('asa_fada', dict(a=mt('couro', '#5ac8e0', '#c8fff4', 0, .7), b=mt('luz', '#e8ffff'), bo=mt('gelo', '#d8f4ff', '#ffffff'), c=mt('couro', '#8a7af0', '#f4d8ff', 0, .7)), glow=.3)
def _(w): petala(w, 'a', 'bo', [(2, 2), (13, 22), (30, 38), (44, 40), (43, 26), (30, 12), (14, 3), (3, 0)], nerv='b', dentro=.96); petala(w, 'c', 'bo', [(3, 0), (18, 0), (33, -3), (38, -13), (28, -20), (14, -14), (4, -4)], nerv='b', z=-.8, dentro=.95); petala(w, 'a', 'bo', [(2, -2), (12, -10), (20, -22), (18, -31), (11, -26), (4, -10)], nerv='b', z=-1.4, dentro=.94)
@asa('asa_folhas', dict(a=pn('#58b83a', '#c8e45a', .8), b=pn('#2f8a34', '#8ad04a', .8), c=pn('#7ad050', '#e8f08a', .8), cp=mt('pau', '#7a5230', '#432a16'), f1=mt('liso', '#ff9ac8', '#e0508a'), f2=mt('liso', '#ffe680')))
def _(w):
    for c, (n, L, g, z, wd) in enumerate(((10, 27, 'a', -1, 4.4), (9, 18, 'b', .4, 3.8), (7, 11, 'c', 1.7, 3.))):
        for i in range(n): t = i / (n - 1); x, y = no_osso(1 - t * .96); w.pena(g if i % 2 else g + '~2', x, y, 68 - t * 146 + 6 * w.p, L * (1.05 - .4 * t), wd, z + (i % 2) * .5, esp=.6)
    w.cv('cp', [(*p, 3) for p in BR] + [(34, 25, 2.4), (36, 30, 2)], 2.2, .5, 16, .6, 1.8); [w.cv('cp', [(*no_osso(t), 3.4), (no_osso(t)[0] + 3, no_osso(t)[1] + 5, 3.6), (no_osso(t)[0] + 1, no_osso(t)[1] + 8, 3.4)], .7, .2, 7, .3) for t in (.3, .62)]
    for x, y, r in ((17, 18.5, 2.), (8, 9, 1.5), (29, 22.5, 1.6)): [w.disco('f1', x + c_(j * 1.257) * r, y + s_(j * 1.257) * r, r * .8, r * .8, 5.) for j in range(5)]; w.bola('f2', x, y, r * .6, 5.4)
@asa('asa_mare', dict(a=mt('gelo', '#1f9ac8', '#a8f4ff', 0, .8), b=mt('liso', '#eafcff', '#8ad8ee'), c=mt('gelo', '#1a5fa8', '#5ad8f0', 0, .8), con=mt('osso', '#ffd8c0', '#e08a7a')))
def _(w):
    for c, (n, L, g, z, r) in enumerate(((8, 33, 'c', -1.4, 2.7), (7, 23, 'a', .6, 2.4), (5, 13, 'a~2', 2., 1.9))):
        for i in range(n):
            t = i / (n - 1); x, y = no_osso(1 - t * .95); a = R(74 - t * 148); l = L * (1 - .3 * t); d = (c_(a), s_(a)); e = (d[1], -d[0]); P = [(x, y, z), (x + d[0] * l * .5 - e[0] * 1.6, y + d[1] * l * .5 - e[1] * 1.6, z), (x + d[0] * l * .9, y + d[1] * l * .9, z), (x + d[0] * l + e[0] * 3.4, y + d[1] * l + e[1] * 3.4, z), (x + d[0] * l * .86 + e[0] * 4.4, y + d[1] * l * .86 + e[1] * 4.4, z)]; w.cv(g, P, r, .7, 15, 1., r * 1.15); c < 2 and [w.bola('b', P[j][0] + o, P[j][1] + o * .6, q, z + 1.6) for j, o, q in ((3, 0, 1.2), (4, .6, .9), (2, -1.4, .8))]
    w.cv('c~o', [(*p, 3.2) for p in BR], 2.6, 1.3, 12, .6); [w.disco('con', 17 + c_(R(a)) * 2.4, 16.6 + s_(R(a)) * 2.4, 1.1, 3.4, 5., a - 90) for a in range(20, 170, 25)]; w.bola('b', 17, 16.4, 1.5, 6)
@asa('asa_seda', dict(a=mt('couro', '#ff7ab4', '#ffe4f2', 0, .9), b=mt('pena', '#c83a80', '#ffc0dc'), c=mt('couro', '#ffb0d4', '#ffffff', 0, .9), d=mt('luz', '#ffe0f0'), e=mt('liso', '#5a1840', '#2c0a22'), fx=mt('pano', '#ff9ac8', '#c84a88')))
def _(w):
    petala(w, 'a', 'b', [(2, 2), (8, 20), (22, 33), (42, 38), (47, 27), (38, 14), (22, 4), (4, -1)], nerv='d', dentro=.87); petala(w, 'c', 'b', [(3, -1), (18, -2), (33, -8), (34, -19), (22, -24), (10, -13)], nerv='d', z=-.8, dentro=.86)
    for x, y, r in ((30, 24, 4.6), (22, -13, 3.6)): w.disco('e', x, y, r, r * 1.1, 1.4); w.disco('b', x, y, r * .74, r * .82, 1.8); w.disco('d', x + .5, y + .5, r * .36, r * .4, 2.3)
    [w.cv('fx', [(x, y, -1.), (x + 4 + 1.4 * w.p, y - 7, -1.2), (x + 1, y - 13, -1.4), (x + 4 - 1.6 * w.p, y - 19 + abs(w.p), -1.6)], 1.2, .3, 14, .6) for x, y in ((30, -18), (20, -22), (11, -12))]
@asa('asa_vazio', dict(a=mt('gelo', '#4a2a96', '#b48aff', 0, .9), b=mt('gelo', '#241848', '#7a5ae0', 0, .9), g_c=mt('luz', '#46f0e0'), pe=mt('liso', '#0c0618')), glow=.9)
def _(w):
    lamina(w, 'a', 'b', 3, 'g_c', (9, 8, 5), 33, 5.); w.cv('b~o', [(*p, 3) for p in BR], 2., .9, 12, .4); w.disco('g_r', 17, 17.5, 4.4, 3.2, 5, 38, .8); w.disco('pe', 17, 17.5, 1.2, 2.7, 5.8, 38, .7)
    [w.ponta('a', 40 + i * 3 - 5 * (i % 2), 30 - i * 15 + 2 * w.p * (1 - 2 * (i % 2)), 30 - i * 26, 5, 1.4, -1) for i in range(4)]
@asa('asa_rei', dict(a=pn('#fffaf0', '#f0b83a'), b=pn('#fff4d0', '#e8a024'), c=pn('#ffffff', '#ffd878'), arm=mt('metal', '#ffcf4a', '#a8640c', 1)))
def _(w):
    for i in range(8): t = i / 7; w.pena('b~3', 3 + 5 * (1 - t), -2 - t * 3, -18 - t * 58 + 9 * w.p, 27 - 5 * t, 2.7, -3 + (i % 2) * .4)
    ave(w, 'a', 'b', 'c', 1.12, 1.05, topo=78, bri='g_a', LP=31); w.cv('arm', [(0, 0, 3.4), (9, 11, 3.6), (17, 17.5, 3.6), (28, 21, 3.2)], 1.9, .8, 12, .3); [w.pena('arm', *no_osso(t), 108 - t * 44, 9.6 - abs(t - .6) * 6, 1.5, 3.6) for t in (.2, .4, .6, .8, 1.)]; [(w.bola('arm', *no_osso(t), 2.4, 4), w.bola('g_a', *no_osso(t), 1.5, 5.8)) for t in (.33, .66)]
@asa('asa_infinito', dict(a=mt('gelo', '#7ad8ff', '#ffffff', 0, .8), b=mt('gelo', '#4aa0f0', '#d8f4ff', 0, .8), arm=mt('metal', '#cfe4ff', '#5a78b0', 1)), glow=1.)
def _(w):
    lamina(w, 'a', 'b', 3, 'g_g', (11, 9, 6), 36, 1.); w.cv('arm', [(*p, 3.6) for p in BR] + [(33, 25, 3)], 2.1, .8, 14, .3); T = np.linspace(0, 6.283, 22); w.cv('g_g', [(17 + 6.4 * c_(t) / (1 + s_(t) ** 2), 17 + 7. * s_(t) * c_(t) / (1 + s_(t) ** 2) * 1.2, 6.2) for t in T], .75, .75, 44, .2)
ARCO = ['#ff4a5a', '#ff9a3a', '#ffe04a', '#5ad86a', '#3ac8f0', '#5a7aff', '#b45aff', '#ff6ad0']
@asa('asa_festa', {**{f'p{i}': pn(c, esc(c, 1.7)) for i, c in enumerate(ARCO)}, 'br': pn('#ffffff', '#ffe0f4')})
def _(w):
    n = 15
    for c, (L, z, wd) in enumerate(((33, -1, 2.8), (21, .6, 2.5), (12, 1.8, 2.1))):
        m = n - c * 3
        for i in range(m): t = i / (m - 1); x, y = no_osso(1 - t * .97); w.pena(f'p{int(t * 7.99 + c) % 8}', x, y, 72 - t * 152 + 6 * w.p * (1 - t), L * (1.04 - .42 * t), wd, z + (i % 2) * .4)
    w.cv('br', [(*p, 3) for p in BR] + [(31, 22, 2.4)], 2.4, .9, 14, .8); w.bola('g_a', 17, 17.5, 1.8, 5)
@asa('asa_relogio', dict(a=mt('metal', '#e0a24a', '#7a4a1c', 1), b=mt('metal', '#b87a34', '#5a3214', 1), c=mt('metal', '#f4cf80', '#9a6a2a', 1), esc=mt('metal', '#4a3626', '#221610', .8), g_t=mt('luz', '#7affe0')), glow=.8)
def _(w):
    for i in range(9): t = i / 8; x, y = no_osso(1 - t * .8); a = 72 - t * 138 + 6 * w.p; L = 32 - 8 * abs(t - .2) - 4 * t; w.pena('a' if i % 2 else 'b', x, y, a, L, 2.5, -1 + (i % 2) * .5, esp=.5); w.pena('g_t', x + c_(R(a)) * 9, y + s_(R(a)) * 9, a, L * .42, .42, .2, esp=.4); [w.bola('c', x + c_(R(a)) * L * q, y + s_(R(a)) * L * q, .7, .2) for q in (.3, .84)]
    for x, y, r, n, s in ((17, 13, 6.6, 12, 1), (27, 19, 4.4, 9, -1), (8, 7, 4., 9, -1)):
        g = s * w.p * 1.1; O = lambda a, q, z: (x + c_(a) * q, y + s_(a) * q, z); w.cv('c', [O(a, r, 3) for a in np.linspace(0, 6.283, 13)], .95, .95, 26, .2); [w.sc.cone('c', w.q(*O(i / n * 6.283 + g, r, 3)), w.q(*O(i / n * 6.283 + g, r + 2, 3)), 1., .8) for i in range(n)]; [w.sc.cone('a', w.q(x, y, 3), w.q(*O(i * 1.257 + g, r, 3)), .6, .6) for i in range(5)]; w.bola('esc', x, y, r * .36, 3.4); w.bola('g_t', x, y, r * .22, 5.)
    w.cv('esc', [(*p, 1.6) for p in BR], 2.2, 1.3, 12, .4)
@asa('asa_constela', dict(a=mt('gelo', '#1c2a7a', '#4a5ad0', 0, .6), b=mt('gelo', '#2a2a8a', '#6a5ae8', 0, .6), g_l=mt('luz', '#8ac0ff'), g_w=mt('luz', '#ffffff')), glow=1.)
def _(w):
    Q = [(6, 9), (15, 25), (31, 37), (46, 35), (39, 20), (47, 6), (32, 3), (36, -14), (22, -10), (19, -27), (8, -13)]; C0 = (1, 0)
    for i in range(len(Q) - 1):
        for t in np.linspace(0, 1, 9): f = (Q[i][0] * (1 - t) + Q[i + 1][0] * t, Q[i][1] * (1 - t) + Q[i + 1][1] * t); w.sc.cone('a' if i % 2 else 'b', w.q(*C0, -1), w.q(*f, -1), .5, 1.5, k=.5)
    E = [(i, i + 1) for i in range(10)] + [(1, 4), (4, 6), (6, 8), (8, 10), (2, 4), (0, 6)]; [w.sc.cone('g_l', w.q(*Q[a], .8), w.q(*Q[b], .8), .42, .42) for a, b in E]; w.sc.cone('g_l', w.q(*C0, .8), w.q(*Q[0], .8), .42, .42)
    for i, (x, y) in enumerate(Q): g = 'g_a' if i % 3 == 0 else 'g_w'; r = 1.5 if i % 2 else 1.1; w.bola(g, x, y, r, 1); [w.ponta(g, x, y, a, r * 3.2, .6, 1) for a in (0, 90, 180, 270)]
    [w.bola('g_w', x, y, .45, .8) for x, y in ((12, 14), (22, 22), (30, 28), (38, 28), (26, 12), (34, 10), (18, 4), (26, -4), (14, -8), (30, -8), (10, 4), (16, -17))]
@asa('asa_pavao', dict(a=pn('#1fa070', '#0f6a6a'), b=pn('#36c088', '#1a8a7a'), c=mt('metal', '#ffd24a', '#a8742a', .6), d=mt('metal', '#2a5ae0', '#122a8a', .7), e=mt('liso', '#0c1448'), osso=pn('#2a7ae0', '#1a3a9a')))
def _(w):
    for c, (n, L, z) in enumerate(((10, 37, -1.6), (9, 28, 0), (7, 18, 1.6))):
        for i in range(n):
            t = (i + .5 * (c % 2)) / (n - 1 + .5 * (c % 2)); x, y = no_osso(.8 - t * .74); a = 82 - t * 156 + 8 * w.p * (1 - t); l = L * (1 - .22 * t); d = (c_(R(a)), s_(R(a))); w.pena('a' if (i + c) % 2 else 'b', x, y, a, l, 2.3, z); X, Y = x + d[0] * l * .9, y + d[1] * l * .9
            for g, r1, r2, o, zz in (('b', 3.6, 4.6, 0, .3), ('c', 2.5, 3.2, -.2, .8), ('d', 1.8, 2.3, -.4, 1.2), ('e', .95, 1.2, -.7, 1.6)): w.disco(g, X + d[0] * o, Y + d[1] * o, r2, r1, z + zz, a, .45)
            w.bola('g_g', X, Y + .5, .42, z + 2.2)
    w.cv('osso', [(0, 0, 3), (8, 10, 3.4), (18, 15, 3.)], 2.7, 1.2, 12, .6)
@asa('asa_lanterna', dict(v=mt('pano', '#e83a2c', '#8a1414'), l=mt('pano', '#ff7a34', '#b83a14'), ma=mt('pau', '#6a3a1c', '#341a0c'), g_l=mt('luz', '#ffd86a'), fl=mt('liso', '#ffb0c8', '#e8668a')), glow=1.1)
def _(w):
    for P in ([(2, 2), (12, 20), (30, 34), (44, 33)], [(8, 13), (24, 17), (38, 14), (47, 6)], [(5, 6), (18, 4), (30, -4), (34, -13)]): w.cv('ma', P, 1.9, .5, 16, .6); [w.disco('fl', P[2][0] + c_(j * 1.257) * 1.4 - 4, P[2][1] + s_(j * 1.257) * 1.4 + 1.6, 1.1, 1.1, 2.4) for j in range(5)]
    for i, (x, y, r) in enumerate(((43, 33, 5.2), (28, 33, 4.6), (46, 7, 5.), (34, 15, 4.4), (33, -12, 4.8), (20, 5, 4.2), (17, 24, 4.))):
        bal = 1.4 * s_(w.p * 2 + i); c = w.q(x, y, 1.6) + v(bal, -r - 3, 0); w.sc.cone('ouro', w.q(x, y, 1.6), c + v(0, r, 0), .3, .3); w.sc.sphere('g_l', c, r * .84); [w.sc.ell('v' if j % 2 else 'l', c + v(s_(j * .56) * r * .9, 0, c_(j * .56) * r * .72), (.62, r * .82 * (1 - abs(j) * .1), .5)) for j in range(-3, 4)]
        for h in (r * .82, -r * .82): w.sc.ell('ouro', c + v(0, h, .5), (r * .52, .8, r * .5))
        [w.sc.cone('ouro', c + v(j * .7, -r, .8), c + v(j * .9 - bal * .4, -r - 4.2, .8), .32, .2) for j in (-1, 0, 1)]
@asa('asa_lua', dict(a=mt('liso', '#e4e9ff', '#8a94c4'), b=mt('liso', '#b8c2ea', '#5a649c'), c=mt('liso', '#59639a', '#2a3064'), osso=mt('metal', '#eef1ff', '#9aa4d0', .4), g_l=mt('luz', '#ffffff')), glow=1.0)
def _(w):
    # cinco luas crescentes, da maior para a menor, e os cacos que se soltaram
    w.cv('osso', [(0, 0, 0), (8, 10, .4), (22, 17, .6), (36, 24, .4)], 2.2, .9, 16, .6)
    for i, (x, y, r, g) in enumerate(((35, 25, 11.5, 40), (36, 5, 9.2, 8), (25, -9, 7.8, -26), (13, -16, 6.2, -58))):
        n = 64
        for j in range(n): a = R(g - 118 + j * 236 / (n - 1)); e = r * .36 * math.sin(math.pi * (j + .7) / (n + .4)) ** 1.3 + .16; w.disco('a', x + c_(a) * (r - e), y + s_(a) * (r - e) * .96, e, e, 1 + i * .4, 0, .9)
        for j in range(7): a = R(g - 60 + j * 20); w.pena('b' if j % 2 else 'a', x + c_(a) * r * .96, y + s_(a) * r * .94, math.degrees(a), r * .62, r * .13, .2 - i * .2)
        w.bola('g_l', x - c_(R(g)) * r * .15, y - s_(R(g)) * r * .15, r * .15, 2)
    for i in range(5): t = i / 4; w.pena('b', 8 + 24 * t, 10 + 14 * t, -62 + 46 * t, 17 + 5 * math.sin(3.1 * t), 2.1, -.6)
@asa('asa_mapa', dict(a=mt('pano', '#f2e0b2', '#b08a50'), b=mt('pano', '#e2c88e', '#96703a'), r=mt('liso', '#c04a30', '#7a2414'), t=mt('liso', '#5a3818', '#2a1808'), osso=mt('metal', '#f0c060', '#8a5a1e', .6), g_l=mt('luz', '#fff0c0')))
def _(w):
    # folhas de pergaminho presas em varetas, com a rota em vermelho
    J = (17, 21); P = [(50, 36), (54, 18), (51, 1), (41, -14), (27, -23), (12, -19)]
    w.cv('osso', [(0, 0, 1), (7, 13, 1.4), (J[0], J[1], 1.6)], 2.4, 1.6, 12, .8)
    for i in range(5):
        for k in range(17):
            t = k / 16; x, y = P[i][0] * (1 - t) + P[i + 1][0] * t, P[i][1] * (1 - t) + P[i + 1][1] * t; f = 1 - .12 * math.sin(math.pi * t); x, y = J[0] + (x - J[0]) * f, J[1] + (y - J[1]) * f; w.cv('a' if (i + k // 6) % 2 else 'b', [(J[0], J[1], .2), ((J[0] + x) / 2, (J[1] + y) / 2, .5 + .5 * math.sin(t * 6)), (x, y, .3 + .7 * math.sin(t * 6))], .35, 1.25, 7, .6)
    for p in P: w.cv('osso', [(J[0], J[1], 1.2), ((J[0] + p[0]) / 2, (J[1] + p[1]) / 2, 1.5), (p[0], p[1], 1.2)], 1.05, .5, 9, .6); w.bola('osso', p[0], p[1], 1.5, 1.4)
    for j in range(13): t = j / 12; a = R(52 - 118 * t); q = 16 + 3 * math.sin(t * 9); (j % 2 == 0) and w.disco('r', J[0] + c_(a) * q * 1.02, J[1] + s_(a) * q * 1.08, 1.5, .6, 2.4, math.degrees(a) + 90, .4)
    for x, y, r in ((40, 15, 3.4), (33, -5, 3)): [w.disco('t', x + c_(R(j * 45)) * r, y + s_(R(j * 45)) * r, .8, .5, 2.2, j * 45, .4) for j in range(8)]
    [w.disco('r', 41, -5, 3., .75, 2.8, z, .5) for z in (45, -45)]; w.bola('g_l', J[0], J[1], 2.2, 2.4)
def quadros(nome, ps):
    f, m, kw = F[nome]; W, H = int(UW * PX), int(UH * PX); S = 2 * PX; p = subprocess.Popen([BIN], stdin=subprocess.PIPE, stdout=subprocess.PIPE); out = []; k = Mon(nome, 'asa', None, m, glow=kw.get('glow', .7))
    for q in ps: w = A(q, base=kw.get('base', 0)); f(w); t = k.texto(w.sc, W, S, RX, RY).split('\n', 1); p.stdin.write((f'{W} {H} {S} {RX} {RY} 8 {k.glow}\n' + t[1]).encode()); p.stdin.flush(); out.append(np.frombuffer(p.stdout.read(W * H * 4), np.uint8).reshape(H, W, 4))
    p.stdin.close(); p.wait(); return out
GAMA = dict(asa_anjo=.62, asa_celeste=.74, asa_rei=.74, asa_corvo=.76, asa_vazio=.74)
def claro(n): return np.clip(((np.arange(256) / 255) ** GAMA.get(n, .86)) * 256, 0, 255).astype(np.uint8)
if __name__ == '__main__':
    from PIL import Image
    import time
    if sys.argv[1] == 'prev':
        N = list(F) if sys.argv[2] == 'todos' else sys.argv[2].split(','); W, H = int(UW * PX), int(UH * PX); C = int(sys.argv[4]) if len(sys.argv) > 4 else 4; o = Image.new('RGB', (C * (W * 2 - 40), ((len(N) - 1) // C + 1) * H), (92, 100, 88))
        for i, n in enumerate(N): q = claro(n)[quadros(n, (.25,))[0][..., :3]]; a = quadros(n, (.25,))[0].copy(); a[..., :3] = q; im = Image.fromarray(a, 'RGBA'); x, y = i % C * (W * 2 - 40), i // C * H; e = im.transpose(0); o.paste(e, (x - 18, y), e); o.paste(im, (x + W - 18 - int(RX * PX) * 2 + 8, y), im)
        o.save(sys.argv[3]); sys.exit()
    for n in (sys.argv[2].split(',') if len(sys.argv) > 2 else F):
        t = time.time(); Q = quadros(n, np.linspace(-1, 1, NF)); o = np.concatenate(Q, 1).copy(); o[..., :3] = claro(n)[o[..., :3]]; a = f'{sys.argv[1]}/{n}.webp'; Image.fromarray(o, 'RGBA').save(a, quality=88, method=5, alpha_quality=92); print(n, os.path.getsize(a) // 1024, 'KB', round(time.time() - t, 1), flush=True)
