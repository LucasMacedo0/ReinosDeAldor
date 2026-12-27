"""Peças sombrias das dungeons (v134): colunas, barris, caveiras, ossos, velas, correntes. Arte original.
uso: sombrio.py prev | <pasta client/public>  →  assets/dungeon/sombrio.webp (e imprime os retângulos)"""
import sys, math, json
import numpy as np
from PIL import Image
from armas87 import cor, cores, cn, el, bx, pc, an, ln, q, S, Scene, pinta

PEDRA, OSSO = '#8e8a84', '#d8ccb0'
c_, s_ = math.cos, math.sin

def pedra(): cor('reboco', wo=PEDRA)
def osso(): cor('reboco', wo=OSSO)

def cranio(sc, x, u, r, z=0, aceso=0):
    el(sc, 'wo', x, u + r * .15, z, (r, r * .95, r * .85), k=.6)
    el(sc, 'wo', x, u - r * .62, z + r * .2, (r * .6, r * .42, r * .55), k=.6)
    for s in S:
        sc.sphere('wk', q(x + s * r * .4, u + r * .05, z + r * .74), r * .29)
        if aceso: sc.sphere('g_w', q(x + s * r * .4, u + r * .05, z + r * .95), r * .14)
    pc(sc, 'wk', x, u - r * .4, x, u - r * .12, r * .14, .2, z + r * .84)

def femur(sc, x0, u0, x1, u1, r=2, z=0):
    cn(sc, 'wo', x0, u0, x1, u1, r, r, z, k=.4)
    dx, du = x1 - x0, u1 - u0; n = math.hypot(dx, du); nx, nu = -du / n * r, dx / n * r
    for x, u in ((x0, u0), (x1, u1)):
        for s in S: sc.sphere('wo', q(x + nx * s * .9, u + nu * s * .9, z), r * 1.15)

def pilastra(sc):
    pedra()
    bx(sc, 'wo', 0, 4, 0, (17, 4, 9), rr=1); bx(sc, 'wo', 0, 10, 0, (14, 2.4, 8), rr=1)
    cn(sc, 'wo', 0, 10, 0, 60, 10.5, 9.5, 0, k=.2)
    for x in (-5, 0, 5): cn(sc, 'wk', x, 14, x, 56, .7, .7, 10)
    bx(sc, 'wo', 0, 62, 0, (13, 2.6, 8), rr=1); bx(sc, 'wo', 0, 68, 0, (18, 3.4, 10), rr=1)
    cranio(sc, 0, 61, 5.4, 10)

def quebrada(sc):
    pedra()
    bx(sc, 'wo', 0, 4, 0, (18, 4, 14), rr=1.2); cn(sc, 'wo', 0, 6, 0, 28, 12, 11.4, 0, k=.2)
    el(sc, 'wo', -4, 30, 0, (8, 4, 9), a=24); pc(sc, 'wo', 3, 27, 7, 39, 5.4, .8, 2)
    for x in (-6, 0, 6): cn(sc, 'wk', x, 9, x, 27, .7, .7, 11.6)
    el(sc, 'wo', 17, 5, 10, (6, 4.6, 6), a=18); el(sc, 'wo', -16, 4, 11, (4.6, 3.4, 4))
    cn(sc, 'wk', -2, 28, 4, 17, .8, .5, 12.6); cn(sc, 'wk', 4, 17, 1, 10, .6, .4, 12.6)

def barril(sc, x=0, u=0, e=1.0, z=0):
    el(sc, 'wc', x, u + 16 * e, z, (12.5 * e, 16 * e, 10 * e), k=.3); bx(sc, 'wc', x, u + 16 * e, z, (10 * e, 16 * e, 8 * e), rr=3 * e)
    for h in (6, 26): bx(sc, 'wm2', x, u + h * e, z + 2, (12 * e, 1.5 * e, 9 * e), rr=1.2)
    el(sc, 'wm2', x, u + 32 * e, z, (9.4 * e, 1.6 * e, 7.4 * e)); el(sc, 'wc', x, u + 32.8 * e, z, (7.8 * e, 1.6 * e, 6.2 * e))
    for s in S: cn(sc, 'wk', x + s * 5 * e, u + 9 * e, x + s * 5 * e, u + 23 * e, .5, .5, z + 10.2 * e)

def um_barril(sc):
    cor('madeira', wc='#5c4028'); barril(sc)

def barris(sc):
    cor('madeira', wc='#5c4028'); barril(sc, -11, 0, 1.0, -4); barril(sc, 13, 0, .82, 6)
    osso(); cranio(sc, -10, 37, 4.6, 0); femur(sc, 0, 2, 9, 5, 1.3, 18)

def caveiras(sc):
    osso()
    femur(sc, -20, 3, -6, 8, 1.8, 6); femur(sc, 20, 2, 4, 6, 1.8, 10)
    cranio(sc, -10, 9, 6.6, 0); cranio(sc, 9, 8, 6, 2); cranio(sc, -1, 17, 6.4, -3); cranio(sc, -1, 6, 5.6, 11); cranio(sc, 16, 5, 4.4, 7)

def esqueleto(sc):
    osso()
    cranio(sc, -20, 9, 6.4, 0)
    cn(sc, 'wo', -13, 7, 8, 6, 1.6, 1.4)
    for i in range(5):
        x = -10 + i * 4
        ln(sc, 'wo', [(x, 7), (x + 1, 13 - i * .5), (x + 4, 12 - i * .4)], 1.1, .8, 2, 10)
        ln(sc, 'wo', [(x, 7), (x + 1, 2 + i * .2), (x + 4, 2)], 1.1, .8, 4, 10)
    el(sc, 'wo', 11, 6, 0, (4, 4.4, 3))
    femur(sc, 13, 7, 26, 13, 1.5, 0); femur(sc, 13, 4, 27, 3, 1.5, 6)
    femur(sc, -10, 12, 1, 18, 1.2, -2)

def estaca(sc):
    cor('madeira', wc='#4a3422'); osso()
    cn(sc, 'wc', -1, 0, 1, 40, 2.4, 1.6); bx(sc, 'wc', 0, 24, 1, (9, 1.3, 1.6), 8, rr=.6)
    cranio(sc, 1, 44, 7, 1, 1)
    ln(sc, 'wm2', [(-8, 23), (-9, 16), (-7, 10)], .7, .7, 3, 12); sc.sphere('wo', q(-7, 8, 3), 2)
    el(sc, 'wk', 0, 2, 0, (10, 2.4, 8))

def velas(sc):
    cor('reboco', wo='#cfc3a4')
    for x, h, r, z in ((-9, 13, 2.8, 2), (-2, 20, 3.2, -3), (6, 10, 2.6, 4), (11, 15, 2.4, -1), (1, 7, 3, 8)):
        cn(sc, 'wo', x, 2, x, h, r, r * .9, z, k=.3); el(sc, 'wo', x, 2.6, z, (r * 1.7, 1.6, r * 1.5), k=1)
        cn(sc, 'wk', x, h, x, h + 2.6, .6, .4, z)
        sc.sphere('g_w', q(x, h + 4.6, z + 1), 2.1); pc(sc, 'g_w', x, h + 5, x + .6, h + 10, 1.5, .1, z + 1)

def correntes(sc):
    cor('metal', wm='#6c6a70', wm2='#6c6a70')
    for x0, u1, u0 in ((-8, 56, 14), (8, 56, 26)):
        n = int((u1 - u0) / 5)
        for i in range(n):
            u = u1 - i * 5
            if i % 2: cn(sc, 'wm2', x0, u - 3.4, x0, u + 3.4, 1.1, 1.1, 1.5)
            else: an(sc, 'wm2', x0, u, 2.6, 1.0, 0)
        an(sc, 'wm2', x0, u1 - n * 5 - 2, 4.6, 1.6, 0)
    bx(sc, 'wm2', 0, 58, 0, (12, 2, 3), rr=1)

def gaiola(sc):
    cor('metal', wm='#57545a', wm2='#6c6a70'); osso()
    cn(sc, 'wm2', 0, 58, 0, 74, 1.1, 1.1)
    el(sc, 'wm2', 0, 57, 0, (14, 3, 12)); bx(sc, 'wm2', 0, 12, 0, (15, 2.6, 13), rr=1.2)
    cranio(sc, -1, 34, 6.2, -2, 1); cn(sc, 'wo', -1, 30, 1, 18, 1.4, 1.4, -2)
    for i in range(3): ln(sc, 'wo', [(-7, 25 - i * 4), (0, 28 - i * 4), (8, 25 - i * 4)], .9, .9, -1, 12)
    femur(sc, -6, 17, 8, 16, 1.2, 2)
    for x in (-13, -6.5, 0, 6.5, 13):
        ln(sc, 'wm2', [(x, 13), (x, 46), (x * .5, 56), (0, 59)], 1.1, 1.1, 11 - abs(x) * .35, 24)

def tumulo(sc):
    pedra()
    bx(sc, 'wo', 0, 16, 0, (13, 16, 5), rr=1.2); el(sc, 'wo', 0, 32, 0, (13, 11, 5), k=.4)
    bx(sc, 'wk', 0, 28, 5.6, (1.5, 8, .6), rr=.2); bx(sc, 'wk', 0, 31, 5.6, (5.6, 1.4, .6), rr=.2)
    cn(sc, 'wk', 6, 40, 2, 32, .7, .4, 5.4); el(sc, 'wk', 0, 1.6, 4, (17, 2.6, 10))
    for x in (-10, -5, 8): pc(sc, 'wk', x, 1, x + 2, 8, 1.4, .1, 9)

def sarcofago(sc):
    pedra()
    bx(sc, 'wo', 0, 12, 0, (28, 12, 13), rr=1.4); bx(sc, 'wo', -3, 27, -1, (31, 3, 15), -5, rr=1.4)
    for x in (-18, 0, 18): bx(sc, 'wk', x, 12, 13.4, (6, 7, .4), rr=1)
    osso(); 
    for x in (-18, 0, 18): cranio(sc, x, 12, 4.2, 13, 1 if x == 0 else 0)
    cn(sc, 'wo', 22, 24, 30, 15, 1.5, 1.2, 13); [sc.sphere('wo', q(31 + i * 1.2, 13 - i, 13), 1) for i in range(3)]

def caldeirao(sc):
    cor('metal', wm='#34323a', wm2='#55525c')
    el(sc, 'wm', 0, 17, 0, (19, 15, 16), k=.4); el(sc, 'wm2', 0, 29, 0, (18, 3.4, 14)); el(sc, 'g_w', 0, 31, 1, (14.6, 2.6, 11.4))
    for x in (-12, 12): cn(sc, 'wm2', x, 0, x * .7, 9, 2, 2.6, 6)
    for x, u, r in ((-6, 36, 2.6), (3, 40, 1.8), (8, 34, 2.2), (-1, 46, 1.2)): sc.sphere('g_w', q(x, u, 6), r)
    osso(); cranio(sc, 6, 32, 4, 8); femur(sc, -14, 34, -6, 44, 1.2, 4)

# nome: (desenho, largura, altura)
L = [('pilastra', pilastra, 44, 78), ('quebrada', quebrada, 52, 46), ('barril', um_barril, 32, 40), ('barris', barris, 58, 48),
     ('caveiras', caveiras, 50, 32), ('esqueleto', esqueleto, 62, 28), ('estaca', estaca, 28, 56), ('velas', velas, 34, 36),
     ('correntes', correntes, 30, 64), ('gaiola', gaiola, 38, 78), ('tumulo', tumulo, 40, 46), ('sarcofago', sarcofago, 72, 36),
     ('caldeirao', caldeirao, 46, 52)]

def um(f, w, h):
    cores('#6a5a50', '#6c6a70', '#5c4028', '#ffb040', PEDRA)
    sc = Scene(); f(sc)
    return Image.fromarray(np.asarray(pinta(sc, w, h, 2, ss=3, contorno=.9, brilho=1.0)).copy())

if __name__ == '__main__':
    F = [um(f, w, h) for _, f, w, h in L]
    W = sum(w for _, _, w, _ in L); H = max(h for *_, h in L)
    A = Image.new('RGBA', (W, H)); R, x = {}, 0
    for (n, _, w, h), im in zip(L, F):
        A.paste(im, (x, 0)); R[n] = [x, 0, w, h]; x += w
    if sys.argv[1] == 'prev':
        b = Image.new('RGBA', A.size, (58, 56, 48, 255)); b.alpha_composite(A); b.convert('RGB').resize((W * 2, H * 2), 0).save('/tmp/p133/sombrio.png')
    else:
        A.save(f'{sys.argv[1]}/assets/dungeon/sombrio.webp', 'WEBP', quality=92, alpha_quality=95, method=6)
    print(json.dumps(R))
