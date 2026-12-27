"""Armas da temporada Maré Negra (v128): sabre de abordagem, cajado-lampião, âncora de guerra, farol, foice-arpão,
gancho, cajado do kraken, escudo de timão e arco-âncora. uso: mare_armas.py prev | <pasta client/public>
Grava assets/armas/mare.webp: 9 células de 196×300 (ordem da lista L) e, embaixo, a 50%, o que brilha."""
import sys, math
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
import armas87 as W
from armas87 import cores, cn, el, bx, pc, an, ln, lam, q, nucleo, haste, runas, S, Scene, pinta, PAL

COR = ('#1f6a66', '#e6b84a', '#4a3020', '#6dffc0', '#f4ecd4')
c_, s_ = math.cos, math.sin

def arco_de(sc, g, cx, cu, r, a0, a1, e0, e1=None, z=0, n=26):
    ln(sc, g, [(cx + c_(a) * r, cu + s_(a) * r, z) for a in np.linspace(a0, a1, 12)], e0, e1 or e0, 0, n)

def ancora(sc, cu, t=1.0, z=0, g='wm', g2='wm2'):
    """âncora de boca para baixo do cabo: argola em cima, braços abertos embaixo"""
    cn(sc, g, 0, cu - 34 * t, 0, cu + 30 * t, 7 * t, 6 * t, z)
    an(sc, g2, 0, cu + 38 * t, 9 * t, 3.4 * t, z)
    cn(sc, g2, -20 * t, cu + 20 * t, 20 * t, cu + 20 * t, 4.4 * t, 4.4 * t, z + 2)
    for s in S:
        sc.sphere(g2, q(s * 22 * t, cu + 20 * t, z + 2), 5.4 * t)
        ln(sc, g, [(0, cu - 34 * t), (s * 18 * t, cu - 32 * t), (s * 32 * t, cu - 18 * t), (s * 36 * t, cu - 2 * t)], 8 * t, 5 * t, z, 22)
        pc(sc, g2, s * 35 * t, cu - 6 * t, s * 46 * t, cu + 12 * t, 10 * t, .5, z)

def coral(sc, x, u, s, L, z=-2):
    ln(sc, 'wn', [(x, u), (x + s * L * .5, u + L * .35), (x + s * L * .55, u + L)], 3.4, .7, z, 14)
    ln(sc, 'wn', [(x + s * L * .5, u + L * .35), (x + s * L, u + L * .55)], 2.2, .5, z, 8)

def sabre(sc):
    cn(sc, 'wc', 0, 2, 0, 34, 4.4, 4.2); [an(sc, 'wm2', 0, 7 + i * 6, 4.6, 1.2) for i in range(5)]
    sc.sphere('g_w', q(0, -4, 3), 6); an(sc, 'wm2', 0, -4, 7.4, 2)
    curva_ = lambda t: 34 * t * t - 12 * t
    lam(sc, 'wm', 44, 196, lambda t: (15 + 8 * s_(t * 2.3)) * (1 if t < .72 else max(0, (1 - t) / .28) ** .7), curva_, 2.6, 0, 70)
    lam(sc, 'wm2', 46, 160, lambda t: 4.6 * (1 - t * .5), lambda t: curva_(t * .76) - 6, 1.4, 2.8, 50)
    ln(sc, 'wn', [(curva_(t) + (15 + 8 * s_(t * 2.3)) * .9, 44 + 152 * t, 2) for t in np.linspace(.03, .72, 24)], 1.3, 1, 0, 50)
    ln(sc, 'g_w', [(curva_(t) + 2 + 3 * s_(t * 22), 44 + 152 * t, 4.4) for t in np.linspace(.04, .8, 40)], 1.9, .7, 0, 60)
    for s in S:   # guarda de âncora
        ln(sc, 'wm2', [(0, 40), (s * 18, 36), (s * 30, 48), (s * 31, 60)], 6, 3, 2, 20); pc(sc, 'wm2', s * 31, 56, s * 36, 72, 7, .5, 2)
    ln(sc, 'wm2', [(24, 38), (30, 18), (14, -2), (4, -4)], 3, 2.4, 5, 18)
    nucleo(sc, 'caveira', 0, 40, 9.4, 7, 1)

def lampiao(sc):
    haste(sc, -8, 134, 4.6, 4, torto=1.6)
    for s in S:
        ln(sc, 'wm2', [(0, 132), (s * 30, 144), (s * 34, 178), (s * 22, 204)], 5, 2.2, -2, 24); coral(sc, s * 30, 150, s, 22)
    bx(sc, 'wm2', 0, 148, 0, (19, 4.4, 14), rr=2); bx(sc, 'wm2', 0, 198, 0, (21, 4.4, 15), rr=2)
    pc(sc, 'wm', 0, 201, 0, 224, 22, 2); an(sc, 'wm2', 0, 231, 7, 2.4)
    el(sc, 'g_w', 0, 173, 0, (13, 20, 11), k=1)
    for x, z in ((-16, 4), (0, 14), (16, 4)):
        cn(sc, 'wm2', x, 148, x, 198, 2.2, 2.2, z)
    an(sc, 'wm', 0, 173, 17, 2.2, 10)
    for a in (.5, 2.6, 3.9, 5.6):
        sc.sphere('g_j', q(c_(a) * 44, 176 + s_(a) * 34, 3), 3)

def ancora_guerra(sc):
    haste(sc, -2, 122, 5.4, 4)
    ancora(sc, 164, 1.55, 2)
    ln(sc, 'wm2', [(9 * s_(i * 1.7), 66 + i * 9, 7 * c_(i * 1.7)) for i in range(11)], 2.6, 2.6, 0, 60)
    nucleo(sc, 'caveira', 0, 166, 11, 13, 1)
    for s in S:
        coral(sc, s * 34, 176, s, 24, -4); sc.sphere('g_w', q(s * 46, 196, 6), 4)

def farol(sc):
    haste(sc, -8, 132, 4.1, 4)
    for i, (u, w) in enumerate(((140, 15), (152, 13.6), (164, 12.2), (176, 10.8))):
        cn(sc, 'wo' if i % 2 == 0 else 'wm', 0, u - 6, 0, u + 6, w, w - .9, 0, k=.4)
    bx(sc, 'wm2', 0, 185, 0, (17, 3, 14), rr=1.4); el(sc, 'g_w', 0, 196, 0, (9.4, 9, 9.4))
    for x in (-11, 0, 11):
        cn(sc, 'wm2', x, 187, x, 205, 1.7, 1.7, 10 if x == 0 else 4)
    pc(sc, 'wm2', 0, 205, 0, 224, 16, .8); sc.sphere('g_j', q(0, 227, 2), 3.6)
    for s in S:
        for j, du in enumerate((8, 0, -8)):
            ln(sc, 'g_w', [(s * 18, 196 + du * .4), (s * (36 - j % 2 * 6), 196 + du * 2.2)], 2.4, .5, -3, 10)
        ln(sc, 'wm', [(s * 4, 118), (s * 26, 134), (s * 33, 158), (s * 26, 174)], 4.4, 1, -2, 20)
        for j, (x, u) in enumerate(((25, 135), (33, 150), (32, 164))):
            el(sc, 'wn', s * x, u, -1, (8 - j, 3.4, 3), a=s * (20 + j * 24), k=.5)
    nucleo(sc, 'sol', 0, 132, 7, 8, 0)

def foice_arpao(sc):
    haste(sc, -8, 178, 4.6, 4, torto=2.4)
    P = lambda t: (74 * s_(t * 1.75) * (1 - .1 * t), 188 + 26 * s_(t * 2.6) - 74 * t ** 2.2)
    N = 60
    for i in range(N):
        a, b = P(i / N), P((i + 1) / N); w = 13 * (1 - i / N) ** .65 + .5
        bx(sc, 'wm', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0, (math.hypot(b[0] - a[0], b[1] - a[1]) * .9, w, 2.4), math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])), rr=.2)
    ln(sc, 'g_w', [(*P(i / 40), 3.6) for i in range(3, 34)], 2.2, .7, 0, 50)
    for t in (.18, .42, .64):
        x, u = P(t); pc(sc, 'wn', x - 2, u - 9, x - 12, u - 28 + t * 8, 7, .4, -2)
    pc(sc, 'wm2', -2, 186, -46, 200, 9, .4); pc(sc, 'wm2', -26, 193, -30, 174, 6, .4)
    for x, u in ((-14, 172), (-10, 160)):
        an(sc, 'wm2', x, u, 5, 1.8, 3)
    el(sc, 'g_w', -10, 146, 3, (6, 8, 6)); an(sc, 'wm2', -10, 146, 8, 1.6, 6)
    nucleo(sc, 'caveira', 0, 186, 12.4, 8, 1)

def gancho(sc):
    cn(sc, 'wc', 0, 10, 0, 40, 11.4, 13, k=2)
    for u in (12, 24, 36):
        an(sc, 'wm2', 0, u, 13.4, 2)
    bx(sc, 'wm', 0, 58, 0, (19, 16, 13), rr=8, k=2); an(sc, 'wm2', 0, 76, 14, 3, 2)
    cn(sc, 'wm2', 0, 72, 0, 92, 7.4, 6, 4)
    ln(sc, 'wm', [(0, 90), (-4, 116), (8, 138), (30, 138), (40, 118), (33, 100)], 9, .8, 4, 40)
    ln(sc, 'g_w', [(-1, 100, 12), (-1, 120, 12), (10, 133, 12), (27, 132, 12), (34, 120, 11)], 1.9, 1, 0, 30)
    pc(sc, 'wn', 32, 106, 18, 112, 6, .4, 4)
    for s in S:
        coral(sc, s * 16, 66, s, 26, -4)
    nucleo(sc, 'caveira', 0, 58, 9.6, 14, 1)

def kraken(sc):
    haste(sc, -8, 128, 4.8, 4, torto=2.2)
    el(sc, 'wm', 0, 158, 0, (19, 24, 16), k=3); el(sc, 'wm', 0, 172, -2, (16, 19, 13), k=3)
    for s in S:
        el(sc, 'g_w', s * 9, 152, 14, (6, 4.6, 3), a=s * 18); el(sc, 'wk', s * 9, 152, 17, (1.6, 3.6, 1.4))
        for j, P in enumerate((
                [(s * 8, 140), (s * 30, 132), (s * 44, 150), (s * 36, 166), (s * 28, 158)],
                [(s * 12, 146), (s * 32, 176), (s * 30, 204), (s * 44, 214), (s * 48, 202)],
                [(s * 5, 138), (s * 16, 118), (s * 34, 112), (s * 38, 124)])):
            ln(sc, 'wm', P, 7 - j, .9, 3 - j * 3, 30)
            for x, u in P[1:3]:
                sc.sphere('wn', q(x, u, 9 - j * 3), 2)
    for x in (-4, 4):
        ln(sc, 'wm', [(x, 144), (x * 2.4, 124), (x, 112)], 3.6, .8, 9, 16)
    sc.sphere('g_j', q(0, 172, 13), 4.6)

def timao(sc):
    c = 74
    lam(sc, 'wc', c - 46, c + 46, lambda t: math.sqrt(max(0, 46 ** 2 - (92 * t - 46) ** 2)), th=3, z=0, n=60)
    an(sc, 'wm2', 0, c, 46, 5.4, 4); an(sc, 'wm', 0, c, 30, 3.6, 5); an(sc, 'g_w', 0, c, 38, 1.3, 7)
    for i in range(8):
        a = i * math.pi / 4 + math.pi / 2
        cn(sc, 'wm', c_(a) * 10, c + s_(a) * 10, c_(a) * 46, c + s_(a) * 46, 4, 3.4, 7)
        cn(sc, 'wc', c_(a) * 47, c + s_(a) * 47, c_(a) * 62, c + s_(a) * 62, 4.6, 3.4, 3)
        sc.sphere('wm2', q(c_(a) * 63, c + s_(a) * 63, 3), 5.4)
    el(sc, 'wm2', 0, c, 9, (15, 15, 5), k=1)
    nucleo(sc, 'caveira', 0, c, 11, 14, 1)

def arco_ancora(sc):
    """arco: a âncora deitada, com os braços indo até as pontas; a corda o jogo desenha em x=+50"""
    c = 124
    for s in (-1, 1):
        ln(sc, 'wm', [(-10, c), (-20, c + s * 30), (-8, c + s * 66), (18, c + s * 94), (48, c + s * 110)], 7.6, 2.6, 0, 40)
        ln(sc, 'g_w', [(-10, c + s * 14, 7), (-19, c + s * 34, 7), (-8, c + s * 64, 7), (15, c + s * 90, 6)], 1.7, 1, 0, 30)
        pc(sc, 'wm2', 46, c + s * 108, 36, c + s * 128, 8, .5); pc(sc, 'wm2', -12, c + s * 56, -38, c + s * 72, 8, .5)
        coral(sc, -18, c + s * 30, -1, s * 24 if s > 0 else -24, -3)
        sc.torus('wm2', q(14, c + s * 90, 0), 6.4, 2) if hasattr(sc, 'torus') else None
        sc.sphere('g_j', q(50, c + s * 110, 3), 3.8)
    cn(sc, 'wm2', -16, c, -48, c, 4.4, 4.4, 3); an(sc, 'wm2', -56, c, 8, 3, 3)
    bx(sc, 'wc', -12, c, 4, (8, 19, 6), rr=3)
    for du in (-12, 0, 12):
        cn(sc, 'wm2', -21, c + du - 3, -3, c + du + 3, 2, 2, 11)
    nucleo(sc, 'caveira', -13, c, 9, 13, 1)

L = [('guerreiro', sabre), ('mago', lampiao), ('guardiao', ancora_guerra), ('sacerdotisa', farol), ('necromante', foice_arpao),
     ('monge', gancho), ('invocador', kraken), ('escudo', timao), ('arqueira', arco_ancora)]
AW, AH, AF = 196, 300, 22

def um(i):
    cores(*COR); sc = Scene(); L[i][1](sc)
    A = np.asarray(pinta(sc, AW, AH, AF, ss=3, contorno=.85, brilho=1.16)).copy(); g0 = {k: PAL[k] for k in PAL}
    for k in ('wm', 'wm2', 'wc', 'wo', 'wn', 'wk'):
        PAL[k] = '#000000'
    for k in ('g_w', 'g_j'):
        PAL[k] = '#ffffff'
    G = np.asarray(pinta(sc, AW, AH, AF, ss=2, contorno=0, brilho=0)).astype(float); PAL.update(g0)
    m = np.clip((G[..., 0] - 60) / 150, 0, 1) * G[..., 3] / 255
    M = Image.fromarray(np.dstack([A[..., :3], (m * 255).astype(np.uint8)])).resize((AW // 2, AH // 2), 1)
    return Image.fromarray(A), M

if __name__ == '__main__':
    with ProcessPoolExecutor(2) as ex:
        F = list(ex.map(um, range(len(L))))
    if sys.argv[1] == 'prev':
        b = Image.new('RGBA', (AW * 5, AH * 2), (78, 90, 82, 255))
        [b.alpha_composite(a, (i % 5 * AW, i // 5 * AH)) for i, (a, _) in enumerate(F)]
        b.convert('RGB').save('/tmp/mare/armas.png')
    else:
        S_ = Image.new('RGBA', (AW * len(L), AH + AH // 2))
        for i, (a, m) in enumerate(F):
            S_.paste(a, (i * AW, 0)); S_.paste(m, (i * AW // 2, AH))
        S_.save(f'{sys.argv[1]}/assets/armas/mare.webp', 'WEBP', quality=88, alpha_quality=92, method=6)
