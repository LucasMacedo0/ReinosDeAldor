"""Móveis e enfeites da temporada Maré Negra (v128) + ícones de aura e rastro.
uso: mare_moveis.py prev | <pasta client/public>  →  assets/temporada/moveis.webp (e imprime os retângulos)"""
import sys, math, json
import numpy as np
from PIL import Image
from armas87 import cores, cn, el, bx, pc, an, ln, lam, q, nucleo, S, Scene, pinta

c_, s_ = math.cos, math.sin
COR = ('#2a7a72', '#e6b84a', '#6a4428', '#6dffc0', '#f4ecd4')

def leme(sc):
    for s in S:
        cn(sc, 'wc', s * 16, 0, s * 4, 26, 3.6, 3.2)
    bx(sc, 'wc', 0, 2, 0, (22, 3, 8), rr=2); cn(sc, 'wc', 0, 4, 0, 34, 5, 4)
    c = 40
    an(sc, 'wc', 0, c, 20, 4, 6); an(sc, 'wm2', 0, c, 16, 1.4, 9); an(sc, 'wc', 0, c, 9, 2, 8)
    for i in range(8):
        a = i * math.pi / 4 + math.pi / 2
        cn(sc, 'wc', 0, c, c_(a) * 26, c + s_(a) * 26, 2, 2, 7); sc.sphere('wm2', q(c_(a) * 27, c + s_(a) * 27, 7), 2.8)
    nucleo(sc, 'caveira', 0, c, 5.4, 12, 1)

def canhao(sc):
    bx(sc, 'wc', -4, 12, 0, (26, 7, 10), rr=2)
    for x in (-20, 12):
        sc.torus('wm2', q(x, 9, 12), 7, 2.2); sc.sphere('wc', q(x, 9, 12), 5); sc.sphere('wm2', q(x, 9, 16), 2)
    cn(sc, 'wk', -24, 24, 26, 34, 11, 8, 4, k=2); sc.sphere('wk', q(-26, 23, 4), 10)
    for x, u in ((-12, 26.4), (6, 30), (23, 33.4)):
        cn(sc, 'wm2', x - .5, u - .1, x + .5, u + .1, 11.2 - (x + 26) * .06, 11.1 - (x + 26) * .06, 4)
    sc.sphere('g_w', q(28, 34.4, 4), 3.6)
    for x, u in ((26, 4), (34, 4), (30, 10)):
        sc.sphere('wk', q(x, u, 14), 4.4)

def bau(sc):
    bx(sc, 'wc', 0, 14, 0, (27, 14, 13), rr=2)
    el(sc, 'wc', 0, 34, -8, (27, 13, 9), k=.3); bx(sc, 'wm2', 0, 45, -8, (28, 2, 9), rr=1)
    for x in (-21, 0, 21):
        bx(sc, 'wm2', x, 14, 13.5, (2.6, 14, 1.4), rr=.6); bx(sc, 'wm2', x, 36, 0, (2.6, 9, 1.4), rr=.6)
    bx(sc, 'wm2', 0, 28.6, 2, (28, 2, 12), rr=1)
    rg = np.random.default_rng(7)
    for _ in range(46):
        x, u = rg.uniform(-22, 22), rg.uniform(29, 34)
        el(sc, 'wm2', x, u + (1 - abs(x) / 24) * 4, rg.uniform(0, 12), (3.4, 2.2, 3.4), a=rg.uniform(-40, 40))
    for x, u, r in ((-12, 37, 3.6), (8, 39, 4.2), (17, 34, 2.8)):
        sc.sphere('g_w', q(x, u, 10), r)
    sc.sphere('wo', q(-2, 38, 8), 5.6)
    for s in S:
        sc.sphere('wk', q(-2 + s * 2.2, 38.4, 13), 1.6)
    bx(sc, 'wm2', 0, 22, 14.5, (5, 6, 1), rr=1); sc.sphere('wk', q(0, 22, 16), 1.8)

def lanterna(sc):
    el(sc, 'wc', 0, 3, 0, (10, 3, 8)); cn(sc, 'wc', 0, 4, 0, 34, 2.6, 2.2)
    ln(sc, 'wm2', [(0, 32), (2, 46), (10, 50), (13, 44)], 1.8, 1.4, 0, 20)
    bx(sc, 'wm2', 13, 42, 0, (8, 1.6, 7), rr=.8); el(sc, 'g_w', 13, 33, 0, (6, 8.4, 6), k=.4)
    for x in (7, 19):
        cn(sc, 'wm2', x, 24, x, 42, 1.1, 1.1, 4)
    bx(sc, 'wm2', 13, 23, 0, (7.4, 1.8, 7), rr=.8); pc(sc, 'wm', 13, 43, 13, 49, 7, 1)

def bandeira(sc):
    el(sc, 'wm2', -15, 3, 0, (7, 3, 7)); cn(sc, 'wc', -15, 2, -15, 76, 2.2, 2); sc.sphere('wm2', q(-15, 79, 0), 3.4)
    for i in range(34):
        u = 72 - i * 1.0
        x1 = 22 + 3 * s_(i * .42) - (i > 22) * ((i * 7) % 9)
        bx(sc, 'wk', (-13 + x1) / 2, u, 0, ((x1 + 13) / 2, 1.0, 1.2 + 1.6 * s_(i * .3)), rr=.2)
    sc.sphere('wo', q(3, 58, 4), 6); el(sc, 'wo', 3, 52, 4, (3.8, 2.6, 2.6))
    for s in S:
        sc.sphere('g_w', q(3 + s * 2.3, 58, 9), 1.5); cn(sc, 'wo', 3 - s * 10, 47, 3 + s * 10, 54, 1.4, 1.4, 4)

def ancora(sc):
    el(sc, 'wn', 0, 3, 0, (22, 4, 11))
    for i, x in enumerate((-16, -7, 9, 18)):
        sc.sphere('wn', q(x, 6 + i % 2, 5), 3.6)
    cn(sc, 'wm', 0, 8, 6, 46, 3.6, 3); an(sc, 'wm2', 7, 52, 5.4, 2, 0)
    cn(sc, 'wm2', -7, 42, 17, 38, 2.6, 2.6, 3)
    ln(sc, 'wm', [(0, 8), (-11, 8), (-19, 16), (-20, 26)], 4.2, 2.6, 0, 24); ln(sc, 'wm', [(0, 8), (12, 6), (21, 12), (23, 22)], 4.2, 2.6, 0, 24)
    pc(sc, 'wm2', -20, 24, -22, 34, 6, .4); pc(sc, 'wm2', 23, 20, 27, 30, 6, .4)
    ln(sc, 'wo', [(8, 50), (-6, 40), (8, 30), (-4, 20), (10, 10), (24, 6)], 1.5, 1.5, 0, 50)
    sc.sphere('g_w', q(-13, 9, 10), 2.4)

def garrafa(sc):
    for s in S:
        cn(sc, 'wc', s * 14, 0, s * 11, 9, 3, 2.4)
    bx(sc, 'wc', 0, 1.6, 0, (19, 2, 7), rr=1)
    ln(sc, 'g_j', [(-20, 9), (20, 9), (24, 16), (20, 24), (-20, 24), (-24, 16), (-20, 9)], .9, .9, -6, 60)
    cn(sc, 'g_j', 22, 16, 31, 16, 3.2, 3.2, -6); cn(sc, 'wc', 30, 16, 36, 16, 3.6, 3.4, -4)
    el(sc, 'wc', -1, 13, 2, (13, 3.4, 5), k=.5); cn(sc, 'wc', -4, 14, -4, 29, .9, .7, 2); cn(sc, 'wc', 6, 14, 6, 25, .9, .7, 2)
    for x, u, w, h in ((-4, 23, 7.4, 6.4), (6, 21, 5.4, 4.6)):
        el(sc, 'wo', x + 1, u, 3, (w, h, 1.2), k=.3)
    pc(sc, 'wm2', 12, 14, 20, 17, 2.4, .2, 2)
    ln(sc, 'wm', [(-18, 10), (-9, 12.6), (0, 10), (9, 12.6), (18, 10)], 2.2, 2.2, 4, 40)

def jaula(sc):
    bx(sc, 'wc', 0, 4, 0, (24, 4, 14), rr=1.4); bx(sc, 'wc', 0, 56, 0, (24, 3, 14), rr=1.4); an(sc, 'wm2', 0, 64, 6, 2)
    for x in (-21, -10.5, 0, 10.5, 21):
        cn(sc, 'wk', x, 6, x, 54, 1.7, 1.7, 13)
        cn(sc, 'wm', x, 6, x, 54, 1.2, 1.2, -13)
    el(sc, 'wn', 0, 36, 0, (7, 7, 6)); bx(sc, 'wm', 0, 19, 0, (8, 10, 5), rr=4); bx(sc, 'wk', 0, 43, 1, (7.4, 2.4, 6), rr=1)
    for x in (-2.4, 2.4):
        sc.sphere('wk', q(x, 36, 6.4), 1.2)
    bx(sc, 'wm2', 14, 30, 16, (4, 5, 1), rr=1)

def xis(sc):
    el(sc, 'wc', 0, 4, 0, (24, 6, 12), k=1)
    for a, b in (((-15, 4), (15, 18)), ((-15, 18), (15, 4))):
        cn(sc, 'g_j', a[0], a[1], b[0], b[1], 3.6, 3.6, 12)
    cn(sc, 'wm', 18, 4, 27, 30, 1.8, 1.8, 2); bx(sc, 'wm2', 28, 33, 2, (5, 5, 1.4), rr=2)

def carroca(sc):
    bx(sc, 'wc', 0, 24, 0, (30, 9, 13), rr=2); bx(sc, 'wm2', 0, 33, 0, (31, 1.8, 14), rr=1)
    el(sc, 'wo', -4, 36, -2, (25, 19, 11), k=1)
    for x in (-18, -4, 10):
        ln(sc, 'wm2', [(x, 34), (x - 3, 52), (x + 4, 56), (x + 10, 34)], 1.2, 1.2, 10, 20)
    for x in (-21, 19):
        sc.torus('wm', q(x, 14, 15), 11, 2.6); sc.sphere('wm2', q(x, 14, 17), 3.4)
        for i in range(6):
            a = i * math.pi / 3
            cn(sc, 'wc', x, 14, x + c_(a) * 10, 14 + s_(a) * 10, 1.3, 1.3, 15)
    cn(sc, 'wc', 28, 22, 44, 14, 2, 2); sc.sphere('g_w', q(31, 38, 10), 3)

def posto(sc):
    cn(sc, 'wc', -16, 2, -16, 58, 2.6, 2.4); bx(sc, 'wm2', -6, 52, 0, (15, 8, 2.4), rr=1.4)
    bx(sc, 'wc', -6, 52, 2.6, (12, 5.6, 1), rr=1); sc.sphere('g_w', q(-6, 52, 6), 3.2)
    bx(sc, 'wc', 4, 11, 4, (12, 11, 10), rr=1.4); bx(sc, 'wm2', 4, 11, 14.6, (12.4, 1.6, 1), rr=.6); bx(sc, 'wm2', 4, 11, 14.8, (1.6, 11, 1), rr=.6)
    bx(sc, 'wm', 17, 6, 8, (7, 6, 6), rr=1.4)

# ---------- trilha (v133) ----------
def barril(sc):
    el(sc, 'wc', 0, 22, 0, (19, 22, 15), k=.4); bx(sc, 'wc', 0, 22, 0, (15, 22, 12), rr=4)
    for u in (8, 36):
        an(sc, 'wm2', 0, u, 1, 1, 0); bx(sc, 'wm2', 0, u, 3, (18.4, 2, 13.4), rr=1.6)
    el(sc, 'wm2', 0, 44, 0, (14, 2, 11)); el(sc, 'wc', 0, 45, 0, (12, 2, 9.4))
    sc.sphere('wk', q(0, 22, 15.4), 3); cn(sc, 'wm2', 0, 22, 9, 17, 2, 1.6, 16)
    sc.sphere('g_w', q(9, 17, 15), 1.6)

def sino(sc):
    for x in (-18, 18):
        cn(sc, 'wc', x, 2, x, 52, 2.8, 2.4); el(sc, 'wc', x, 3, 0, (7, 3, 7))
    bx(sc, 'wc', 0, 53, 0, (23, 3, 4), rr=1.4)
    el(sc, 'wm2', 0, 38, 0, (10, 12, 10), k=.8); cn(sc, 'wm2', 0, 22, 0, 36, 14, 8, 0, k=2)
    sc.torus('wm2', q(0, 22, 0), 14, 1.8); cn(sc, 'wk', 0, 16, 0, 24, 1.4, 1.4, 4); sc.sphere('wk', q(0, 15, 4), 3)
    cn(sc, 'wm2', 0, 46, 0, 51, 2.4, 2.4); sc.sphere('g_w', q(-4, 36, 10), 1.6)

def moedas(sc):
    el(sc, 'wm2', 0, 6, 0, (27, 10, 15), k=2)
    rg = np.random.default_rng(3)
    for _ in range(64):
        x = rg.uniform(-25, 25); u = 6 + (1 - abs(x) / 27) * 13 * rg.uniform(.5, 1)
        el(sc, 'wm2', x, u, rg.uniform(4, 15), (3.6, 2, 3.4), a=rg.uniform(-40, 40))
    sc.sphere('wo', q(-3, 24, 8), 7)
    for s in S:
        sc.sphere('g_w', q(-3 + s * 2.8, 24.4, 14.6), 1.9)
    pc(sc, 'wm', 12, 10, 24, 36, 2.6, .5, 8); cn(sc, 'wm2', 7, 18, 19, 14, 1.8, 1.8, 10)
    for x, u in ((-18, 12), (16, 9), (4, 7)):
        sc.sphere('g_j', q(x, u, 16), 3)

def mapa(sc):
    for x in (-27, 27):
        cn(sc, 'wc', x, 2, x, 24, 3, 3.4, 8); cn(sc, 'wc', x, 2, x, 24, 3, 3.4, -10)
    bx(sc, 'wc', 0, 27, 0, (33, 3.4, 16), rr=1.4)
    bx(sc, 'wo', -2, 31, 1, (23, .9, 11), rr=.4)
    ln(sc, 'wk', [(-20, 32.4), (-10, 32.6), (-2, 32.4), (6, 32.6), (14, 32.4)], .7, .7, 9, 30)
    for x in (-25, 21):
        cn(sc, 'wo', x, 32, x + .1, 32, 2.6, 2.6, -9); el(sc, 'wo', x, 32.4, 1, (2.6, 2.6, 11))
    cn(sc, 'wm2', 24, 31, 24, 44, 1.6, 1.2); sc.sphere('g_w', q(24, 48, 0), 3.2)
    sc.torus('wm2', q(-24, 33, 7), 4.6, 1.4); pc(sc, 'wk', 8, 33, 14, 40, 1.6, .2, 8)

def caveira(sc):
    bx(sc, 'wc', 0, 3, 0, (15, 3, 11), rr=1.4)
    el(sc, 'wo', 0, 18, 0, (12, 11, 11), k=1); bx(sc, 'wo', 0, 9, 4, (7, 4, 6), rr=2)
    for s in S:
        sc.sphere('wk', q(s * 4.6, 17, 10), 3.4); sc.sphere('g_w', q(s * 4.6, 17, 12.4), 1.4)
    pc(sc, 'wk', 0, 13, 0, 10, 1.6, .3, 11.6)
    for x in (-4, 0, 4):
        bx(sc, 'wk', x, 7, 10.4, (.5, 3, .4), rr=.2)
    cn(sc, 'wo', 3, 28, 3, 39, 3, 2.6); sc.sphere('g_w', q(3, 44, 0), 2.8); pc(sc, 'wm2', 3, 45, 4, 51, 2, .1)
    el(sc, 'wo', 1, 29, 3, (6, 2, 5), k=.6); cn(sc, 'wo', 6, 29, 7, 23, 1.2, 1.6, 8)

def sereia(sc):
    el(sc, 'wn', 0, 8, 0, (24, 9, 15), k=2); el(sc, 'wn', -10, 15, 0, (10, 7, 8), k=2)
    ln(sc, 'g_j', [(2, 40), (6, 28), (-2, 19), (8, 15), (18, 18), (22, 27)], 7, 2, 6, 40)
    pc(sc, 'g_j', 22, 26, 14, 38, 3.4, .3, 6); pc(sc, 'g_j', 22, 26, 31, 37, 3.4, .3, 6)
    cn(sc, 'wm', 1, 40, -1, 56, 5.4, 6, 4, k=1.4)
    sc.sphere('wm', q(-1, 65, 4), 7)
    el(sc, 'wm2', -3, 66, 1, (8.4, 8, 7.6), k=1); ln(sc, 'wm2', [(-7, 66), (-12, 56), (-10, 46), (-14, 38)], 4, 1.4, 1, 30)
    for s in S:
        sc.sphere('wk', q(-1 + s * 2.4, 65.6, 10.6), 1.1)
    ln(sc, 'wm', [(-4, 53), (-11, 48), (-4, 45)], 2.2, 1.6, 10, 24); ln(sc, 'wm', [(4, 53), (12, 52), (13, 62)], 2.2, 1.6, 9, 24)
    sc.sphere('g_w', q(13, 66, 9), 4)

def tentaculo(sc):
    bx(sc, 'wc', 0, 9, 0, (20, 9, 14), rr=2)
    for u in (3, 15):
        bx(sc, 'wm2', 0, u, 1, (20.6, 1.6, 14.4), rr=.8)
    el(sc, 'wk', 0, 18, 2, (15, 2.4, 10))
    pts = [(0, 17), (-4, 32), (3, 46), (14, 54), (20, 66), (12, 74), (4, 68), (8, 61)]
    ln(sc, 'g_j', pts, 9, 1.4, 3, 70)
    for x, u, r in ((2, 24, 2.6), (1, 34, 2.4), (5, 43, 2.2), (13, 50, 2), (19, 59, 1.7), (18, 69, 1.4)):
        sc.sphere('wo', q(x, u, 11 - (u - 24) * .08), r)
    ln(sc, 'g_j', [(6, 17), (16, 24), (22, 20), (21, 14)], 3.6, 1, 8, 30)
    sc.sphere('g_w', q(-12, 22, 10), 2.2)

# id: (desenho, largura, altura)
L = [('mv_leme', leme, 64, 72), ('mv_canhao', canhao, 84, 52), ('mv_bau', bau, 66, 52), ('en_lanterna', lanterna, 44, 56),
     ('en_bandeira', bandeira, 56, 86), ('en_ancora', ancora, 60, 62), ('en_garrafa', garrafa, 76, 40),
     ('jaula', jaula, 56, 74), ('xis', xis, 68, 44), ('carroca', carroca, 96, 68), ('posto', posto, 56, 66),
     ('en_barril', barril, 48, 52), ('en_sino', sino, 52, 62), ('en_moedas', moedas, 62, 46), ('mv_mapa', mapa, 80, 58),
     ('en_caveira', caveira, 40, 56), ('mv_sereia', sereia, 60, 80), ('en_tentaculo', tentaculo, 58, 84)]

def um(f, w, h):
    cores(*COR); sc = Scene(); f(sc)
    return Image.fromarray(np.asarray(pinta(sc, w, h, 2, ss=3, contorno=.9, brilho=1.12)).copy())

if __name__ == '__main__':
    F = [um(f, w, h) for _, f, w, h in L]
    W = sum(w for _, _, w, _ in L); H = max(h for *_, h in L)
    A = Image.new('RGBA', (W, H)); R, x = {}, 0
    for (n, _, w, h), im in zip(L, F):
        A.paste(im, (x, 0)); R[n] = [x, 0, w, h]; x += w
    if sys.argv[1] == 'prev':
        b = Image.new('RGBA', A.size, (110, 92, 70, 255)); b.alpha_composite(A); b.convert('RGB').resize((W * 3, H * 3), 0).save('/tmp/mare/moveis.png')
    else:
        A.save(f'{sys.argv[1]}/assets/temporada/moveis.webp', 'WEBP', quality=92, alpha_quality=95, method=6)
    print(json.dumps(R))
