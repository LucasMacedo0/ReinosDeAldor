"""v137: seis asas novas no lugar das que repetiam o desenho de outra. Arte original; o código de cada uma no jogo não muda.
uso: asas137.py prev <saida.png> | <pasta client/public/assets/cos>
Precisa do sdf.c e do mon89.c compilados em /tmp/mare."""
import os, sys, math
os.environ['MON89'] = '/tmp/mare/mon89'
import core
core.BIN = '/tmp/mare/sdf'
import numpy as np
from PIL import Image
from asas92 import F, asa, mt, R, c_, s_, PX, NF, quadros, claro, no_osso, BR, rot_z, v

def tri(w, g, a, b, c, z=0., r=1.15, n=14):
    """triângulo cheio: leque de cones do vértice a até o lado b-c"""
    w.sc.group(g, .7)
    for t in np.linspace(0, 1, n):
        f = (b[0] + (c[0] - b[0]) * t, b[1] + (c[1] - b[1]) * t)
        w.sc.cone(g, w.q(*a, z), w.q(*f, z), .35, r, k=.7)

def linha(w, g, P, r=.45, z=1.):
    for a, b in zip(P, P[1:]):
        w.sc.cone(g, w.q(*a, z), w.q(*b, z), r, r)

pap = lambda a, b: mt('pano', a, b, 0, .5)
# ---------- origami: papel dobrado, claro e escuro a cada dobra, selo vermelho ----------
@asa('asa_anjo', dict(p1=pap('#fffaf0', '#d8ccb0'), p2=pap('#d9cdb4', '#a8987a'), p3=pap('#fff4dc', '#cbb894'), ve=mt('liso', '#c8302c', '#801818')))
def _(w):
    o = (1, 0)
    pts = [(14, 25), (48, 39), (30, 18), (47, 14), (26, 5), (38, -12), (16, -6), (20, -27), (6, -12)]
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]
        tri(w, ('p1', 'p2', 'p3', 'p2')[i % 4], o, a, b, -1.2 + i * .28)
    for p in pts[1::2]:
        linha(w, 'p2', [o, p], .4, 2.)
    tri(w, 'p1', (0, 2), (17, 19), (25, 9), 2.2)
    tri(w, 'p3', (17, 19), (25, 9), (38, 27), 2.0)
    w.disco('ve', 11, 9, 2.6, 2.6, 4.2, 45, .5)

# ---------- correntes: braço de ferro, correntes soltas e ganchos em brasa ----------
@asa('asa_diabo', dict(fe=mt('metal', '#a8a4b4', '#5a5466', 1), el=mt('metal', '#8a8698', '#4a4456', 1), esc_=mt('metal', '#4a3a48', '#241c28', .9), br=mt('luz', '#ff5a1a'), br2=mt('luz', '#ffc040')), glow=.8)
def _(w):
    w.cv('esc_', [(0, 0, 1.5), (8, 14, 1.8), (20, 25, 1.8), (34, 30, 1.4), (47, 27, 1)], 3.2, .9, 22)
    for x, y in ((8, 16), (20, 28), (34, 33)):
        w.ponta('fe', x, y, 100 - x, 8, 1.7, 1.6)
    bal = w.p
    for i, (x, y, n, ang) in enumerate(((46, 27, 5, -62), (37, 29, 7, -74), (27, 27, 7, -88), (17, 22, 6, -100), (8, 14, 5, -108))):
        px, py = x, y
        a = R(ang + bal * (9 - i))
        for j in range(n):
            px, py = px + c_(a) * 4.3, py + s_(a) * 4.3
            if j % 2 == 0:
                w.sc.torus('fe', w.q(px - c_(a) * 2, py - s_(a) * 2, 2.2), 2.5, .72, M=rot_z(w.a + a))
            else:
                w.sc.cone('el', w.q(px - c_(a) * 4, py - s_(a) * 4, 2.2), w.q(px, py, 2.2), .85, .85)
        h = (px + c_(a) * 1, py + s_(a) * 1)
        w.cv('br', [(*h, 3), (h[0] + c_(a) * 5, h[1] + s_(a) * 5, 3), (h[0] + c_(a) * 6 + 3, h[1] + s_(a) * 6 + 1, 3), (h[0] + c_(a) * 3 + 5, h[1] + s_(a) * 3 + 3, 3)], 1.7, .25, 10, .4)
        w.bola('br2', *h, 1.3, 4)

# ---------- anéis: argolas flutuando em leque, cada uma com uma conta acesa (mudam de cor na Torre) ----------
@asa('asa_infinito', dict(a=mt('gelo', '#6ae8ff', '#e8fcff'), b=mt('gelo', '#8a70f0', '#d8c8ff'), g_w=mt('luz', '#ffffff'), g_c=mt('luz', '#60e0ff'), osso=mt('metal', '#d8f4ff', '#6a88b8', 1)), glow=1.)
def _(w):
    bal = w.p
    w.cv('osso', [(0, 0, 0), (9, 12, 0), (19, 19, 0), (30, 22, 0)], 2.2, .5, 16)
    for i, (x, y, r) in enumerate(((13, 22, 6.2), (27, 31, 8.4), (43, 34, 5.6), (33, 14, 6.6), (46, 16, 3.8), (21, 4, 7.4), (38, -2, 4.6), (24, -17, 5.8), (9, -13, 4.4), (41, 24, 2.6))):
        y += s_(i * 1.7 + bal * 2.6) * 1.2
        w.sc.torus('a' if i % 2 == 0 else 'b', w.q(x, y, 1 + (i % 3)), r, .95 + r * .05, M=rot_z(w.a))
        g = i * 2.2 + bal * 3
        w.bola('g_w' if i % 2 else 'g_c', x + c_(g) * r, y + s_(g) * r, 1.25, 2.4 + (i % 3))
        if r > 5:
            w.bola('g_c', x, y, 1.1, 1 + (i % 3))
    for x, y in ((22, 36), (48, 28), (44, 6), (32, -12), (15, -24), (3, 28)):
        w.bola('g_w', x, y + bal, .55, 2)

# ---------- vitral: folhas pontudas de vidro colorido presas em chumbo dourado ----------
vid = lambda a, b: mt('gelo', a, b, 0, .35)
@asa('asa_rei', dict(r=vid('#d8243c', '#ff8a7a'), az=vid('#2458d8', '#7ab0ff'), am=vid('#f0a818', '#ffe27a'), vd=vid('#14946a', '#6ae0b0'), ou=mt('metal', '#f6c648', '#9a641a', 1), g_w=mt('luz', '#fff6c8')), glow=.6)
def _(w):
    bal = w.p * 2
    for i, (bx, by, ang, L, W, c) in enumerate(((27, 21, 66, 24, 6.4, 'az'), (27, 21, 32, 26, 7, 'r'), (24, 20, -2, 27, 7.4, 'am'), (20, 17, -38, 29, 7.4, 'az'), (14, 13, -68, 33, 7, 'r'), (8, 8, -92, 30, 6, 'vd'))):
        a = R(ang + bal * (1 + i * .3))
        d = (c_(a), s_(a))
        n = (-d[1], d[0])
        q = lambda u, s: (bx + d[0] * L * u + n[0] * W * s, by + d[1] * L * u + n[1] * W * s)
        P = [q(0, 0), q(.22, .72), q(.52, 1), q(.8, .62), q(1, 0), q(.8, -.62), q(.52, -1), q(.22, -.72), q(0, 0)]
        z = i * .55
        mid = q(.5, 0)
        for k, (a1, b1) in enumerate(zip(P, P[1:])):
            tri(w, c if k % 4 < 2 else ('am' if c != 'am' else 'r'), mid, a1, b1, z, 1.0, 7)
        linha(w, 'ou', P, .8, z + 1.1)
        linha(w, 'ou', [q(0, 0), q(1, 0)], .5, z + 1.2)
        for u in (.35, .68):
            linha(w, 'ou', [q(u - .14, .9 if u < .5 else .78), q(u, 0), q(u - .14, -.9 if u < .5 else -.78)], .42, z + 1.2)
        w.bola('g_w', *mid, 1.1, z + 2)
    w.cv('ou', [(0, 0, 4), (9, 11, 4.2), (17, 17.5, 4.2), (29, 22, 3.8)], 2.8, 1.3, 16, .6)
    for x, y in ((9, 11), (17, 17.5), (28, 22)):
        w.bola('ou', x, y, 3, 4.4)
        w.bola('g_w', x, y, 1.5, 6.6)

# ---------- tempestade: nuvem carregada, raios pendurados e pingos ----------
@asa('asa_trovoada', dict(n1=mt('pelo', '#5a5c88', '#2a2a48', 0, .7), n2=mt('pelo', '#8286b4', '#44466e', 0, .7), n3=mt('pelo', '#383a5c', '#1a1a30', 0, .7), g_y=mt('luz', '#fff060'), g_g=mt('luz', '#80d0ff')), glow=.9)
def _(w):
    rg = np.random.default_rng(9)
    for i, (x, y, r, g) in enumerate(((4, 5, 5, 'n3'), (10, 13, 6.6, 'n1'), (19, 20, 8, 'n2'), (30, 24, 8.6, 'n1'), (40, 27, 7, 'n2'), (47, 30, 4.6, 'n1'), (16, 9, 6, 'n3'), (27, 14, 6.8, 'n3'), (38, 18, 5.6, 'n3'), (14, 24, 4.6, 'n2'), (26, 32, 5.4, 'n2'), (37, 34, 4.4, 'n1'))):
        x += s_(w.p * 2 + i) * .6
        w.sc.group(g, 2.2)
        w.bola(g, x, y, r, i % 3 * .8)
        for _j in range(3):
            w.bola(g, x + rg.uniform(-.8, .8) * r, y + rg.uniform(-.2, .9) * r, r * rg.uniform(.45, .65), i % 3 * .8 + 1)
    for i, (x, y, L) in enumerate(((41, 21, 24), (30, 13, 34), (18, 7, 30), (8, 2, 20))):
        dx = w.p * (2 - i * .4)
        P = [(x, y), (x + 3.4 + dx * .3, y - L * .3), (x - 1.8 + dx * .5, y - L * .42), (x + 3.4 + dx, y - L * .74), (x + .4 + dx, y - L * .72), (x + 2 + dx * 1.3, y - L)]
        rr = (2.0, 1.6, 1.5, 1.2, .9, .2)
        for j in range(5):
            w.sc.cone('g_y', w.q(*P[j], 4.6), w.q(*P[j + 1], 4.6), rr[j], rr[j + 1])
    for i, (x, y) in enumerate(((47, 14), (36, -4), (24, -10), (13, -16), (46, -2), (33, -20), (4, -10), (41, 6))):
        y -= (w.p + 1) * 2.4 + (i % 3)
        w.sc.cone('g_g', w.q(x, y, 3), w.q(x + .9, y + 3.4, 3), .95, .15)

# ---------- velas: mastros em leque e pano remendado, de quem vive na estrada ----------
@asa('asa_horizonte', dict(v1=mt('pano', '#f4a04a', '#b0521c', 0, .7), v2=mt('pano', '#ffe0a8', '#c8975a', 0, .7), v3=mt('pano', '#7a54c8', '#40287a', 0, .7), pau_=mt('pau', '#8a5a30', '#4a2c14'), co=mt('pau', '#e0c890', '#8a7448'), ou=mt('metal', '#f6c648', '#9a641a', 1), g_w=mt('luz', '#fff2c0')), glow=.6)
def _(w):
    o = (2, 1)
    M = [(24, 37), (47, 30), (48, 8), (36, -13), (16, -24)]
    bojo = w.p * 1.5
    for i, (a, b) in enumerate(zip(M, M[1:])):
        meio = ((a[0] + b[0]) / 2 * .84 + o[0] * .16 - bojo, (a[1] + b[1]) / 2 * .84 + o[1] * .16)
        g = 'v1' if i % 2 == 0 else 'v2'
        tri(w, g, o, a, meio, -1.4, 1.3, 16)
        tri(w, g, o, meio, b, -1.4, 1.3, 16)
        linha(w, 'co', [a, meio, b], .55, 0)
    tri(w, 'v3', (18, 17), (28, 21), (24, 10), 1.)
    tri(w, 'v3', (28, 21), (31, 12), (24, 10), 1.)
    for p in ((18, 17), (28, 21), (31, 12), (24, 10)):
        w.bola('co', *p, .8, 2.2)
    tri(w, 'v2', (25, -4), (33, 0), (29, -10), 1.)
    for p in M:
        w.cv('pau_', [(*o, 1.8), ((o[0] + p[0]) / 2 + 1, (o[1] + p[1]) / 2 + 2, 1.8), (*p, 1.6)], 2.1, .9, 16, .6)
        w.bola('ou', *p, 1.9, 2.4)
    w.bola('ou', 4, 3, 4.2, 3)
    w.bola('g_w', 4, 3, 2.2, 6)
    for i, p in enumerate((M[0], M[1])):
        x, y = p
        linha(w, 'v3', [(x, y), (x + 5, y - 2 + bojo), (x + 3, y - 8), (x + 7, y - 12 + bojo)], .9 - i * .1, 2.6)

NOMES = ['asa_anjo', 'asa_diabo', 'asa_infinito', 'asa_rei', 'asa_trovoada', 'asa_horizonte']
GAMA = dict(asa_anjo=.82)

# sobe o desenho (em unidades) para a batida para baixo não cortar na beirada do quadro
def sobe(n, dy, k=1.):
    f, m, kw = F[n]
    def g(w):
        q = w.q
        w.q = lambda x, y, z=0: q(x * k, y * k + dy, z)
        f(w)
    F[n] = (g, m, kw)

for n_, dy_, k_ in (('asa_anjo', 3, .93), ('asa_diabo', 1, 1.), ('asa_trovoada', 5, .92), ('asa_horizonte', 7, 1.), ('asa_infinito', 1, .94)):
    sobe(n_, dy_, k_)

def faz(n, passos):
    Q = quadros(n, passos)
    lut = np.clip(((np.arange(256) / 255) ** GAMA.get(n, .86)) * 256, 0, 255).astype(np.uint8)
    o = np.concatenate(Q, 1).copy()
    o[..., :3] = lut[o[..., :3]]
    return Image.fromarray(o, 'RGBA')

if __name__ == '__main__':
    if sys.argv[1] == 'prev':
        W = Image.new('RGBA', (3 * 380, 2 * 310), (84, 92, 80, 255))
        for i, n in enumerate(NOMES):
            im = faz(n, (.25,))
            x, y = i % 3 * 380, i // 3 * 310
            W.alpha_composite(im.transpose(0), (x, y + 5))
            W.alpha_composite(im, (x + 165, y + 5))
        W.convert('RGB').save(sys.argv[2])
    else:
        for n in NOMES:
            faz(n, np.linspace(-1, 1, NF)).save(f'{sys.argv[1]}/{n}.webp', quality=88, method=5, alpha_quality=92)
            print(n)
