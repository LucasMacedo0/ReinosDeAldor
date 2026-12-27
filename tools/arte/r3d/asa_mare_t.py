"""Asas do Navio Fantasma (temporada Maré Negra, v128): mastro torto com velas rasgadas e lampejo verde.
uso: asa_mare_t.py prev | <pasta assets/cos>"""
import os, sys
os.environ['MON89'] = '/tmp/mare/mon89'
import numpy as np
from PIL import Image
import asas92 as A_
from asas92 import asa, mt, R, c_, s_, PX, UW, UH, NF, quadros, claro, curva

@asa('asa_fantasma', dict(pau=mt('pau', '#6a4a30', '#2a1c14'), vela=mt('couro', '#c8e8d4', '#3f7a6a', 0, .8), vela2=mt('couro', '#8fc4b0', '#24503f', 0, .8), corda=mt('liso', '#e6b84a', '#8a6420'), g_a=mt('luz', '#6dffc0'), g_b=mt('luz', '#d8fff0'), osso=mt('osso', '#f0e8d0', '#a09070')), glow=.75)
def _(w):
    pontas = ((30, 40), (45, 24), (47, 3), (38, -17), (22, -27))
    ombro = (15, 17)
    # mastro e vergas
    w.cv('pau', [(0, 0, 1.6), (7, 10, 1.6), (ombro[0], ombro[1], 1.6)], 3.4, 2.2)
    for i, (x, y) in enumerate(pontas):
        w.cv('pau', [(*ombro, 1.2), ((ombro[0] + x) / 2, (ombro[1] + y) / 2 + 3.5, 1.2), (x, y, 1.2)], 1.9, .7, 16)
        w.bola('g_a', x, y, 1.5, 2)
        w.ponta('osso', x, y, np.degrees(np.arctan2(y - ombro[1], x - ombro[0])), 5, 1.1, 1.2)
    # velas: faixas de pano entre as vergas, com a barra rasgada
    rg = np.random.default_rng(5)
    bordas = list(zip(pontas, pontas[1:])) + [(pontas[-1], (4, -8))]
    for i, (a, b) in enumerate(bordas):
        n = 16
        for k in range(n):
            u = (k + .5) / n
            fx, fy = a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u
            curto = 1 - .17 * np.sin(np.pi * u) - (rg.uniform(.04, .24) if k % 3 else 0)
            x0, y0 = (ombro if i < len(bordas) - 1 else (7, 6))
            x1, y1 = x0 + (fx - x0) * curto, y0 + (fy - y0) * curto
            w.cv('vela' if i % 2 == 0 else 'vela2', [(x0, y0, -.4 - i * .12), ((x0 + x1) / 2, (y0 + y1) / 2, -.4 - i * .12), (x1, y1, -.4 - i * .12)], 1.1, 2.0 if k % 4 else 1.2, 12, .9)
        # furo com brilho
        mx, my = (ombro[0] + a[0] + b[0]) / 3 + 2, (ombro[1] + a[1] + b[1]) / 3
        w.disco('g_a', mx, my, 1.8 + i % 2, 1.1, .9, 30 * i, .5)
    # cordas, caveira e fogos-fátuos
    w.cv('corda', [(*p, 2.0) for p in ((3, 4), (14, 26), (30, 40))], .7, .5, 16)
    w.cv('corda', [(*p, 2.0) for p in ((8, 9), (26, 22), (45, 24))], .6, .4, 16)
    w.bola('osso', 15, 17, 4.6, 2.4)
    for dx in (-1.6, 1.8):
        w.bola('g_a', 15 + dx, 17.4, 1.2, 6.4)
    for x, y, r in ((44, 36, 1.9), (50, 13, 1.5), (43, -8, 1.7), (31, -26, 1.3)):
        w.bola('g_b', x, y, r, 1); w.pena('g_a', x, y, 90, 6, .9, .4)

if __name__ == '__main__':
    Q = quadros('asa_fantasma', np.linspace(-1, 1, NF))
    o = np.concatenate(Q, 1).copy()
    o[..., :3] = claro('asa_fantasma')[o[..., :3]]
    im = Image.fromarray(o, 'RGBA')
    if sys.argv[1] == 'prev':
        W = int(UW * PX)
        b = Image.new('RGBA', (W * 3, im.height), (92, 100, 88, 255))
        for i, f in enumerate((0, 4, 8)):
            b.alpha_composite(im.crop((f * W, 0, (f + 1) * W, im.height)), (i * W, 0))
        b.convert('RGB').resize((W * 6, im.height * 2)).save('/tmp/mare/asa.png')
    else:
        im.save(f'{sys.argv[1]}/asa_fantasma.webp', quality=88, method=5, alpha_quality=92)
