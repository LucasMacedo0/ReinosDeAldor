"""Peças em alta da temporada Maré Negra (v128): tricórnio de capitão afogado e as cores de cada classe.
uso: mare_hd.py prev | <pasta client/public>  (grava assets/trajes/hd_mare.webp e /tmp/mare/hd.json)"""
import sys, json
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
import trajes88 as T
from trajes88 import el, ln, an, cn, pc, q, orn, nucleo, lados, HU, HR, S

# classe: (cor, metal, enfeite, joia, chapéu, força)
M = dict(gue=('#2a7a74', 'o', 'espinho', 'caveira', 'tricornio', 5), gua=('#35678a', 'w', 'espinho', 'caveira', 'viking', 5),
         arq=('#8a2a44', 'o', 'pena', 'olho', 'tricornio', 4), mag=('#3a50a8', 'o', 'cristal', 'olho', 'tricornio', 5),
         sac=('#e4f6ee', 'o', 'pena', 'sol', 'halo', 4), nec=('#3e3866', 'w', 'espinho', 'caveira', 'capuz', 5),
         mon=('#2e8a72', 'w', 'dente', 'gema', 'faixa', 4), inv=('#6a3884', 'w', 'espinho', 'olho', 'tricornio', 5))
for k, (c, m, kd, nu, h, f) in M.items():
    T.D['mare_' + k] = (c, m, kd, nu, h, f)
GLOW = '#6dffc0'

_cabeca = T.cabeca
def cabeca(sc, h, th, v_):
    if h != 'tricornio':
        return _cabeca(sc, h, th, v_)
    fx = 0 if v_ == 0 else 7
    c = HU + 15                                                   # altura da aba
    el(sc, 'wm', 0, c + 11, -2, (25, 17, 23), k=2)                  # copa
    if v_ != 2:
        # três pontas: duas levantadas dos lados e uma atrás (de costas, a da frente fica escondida)
        for s in S:
            ln(sc, 'wm', [(s * 6, c, 20), (s * 30, c + 6, 10), (s * 43, c + 19, -4)], 8.5, 3.2, 0, 18, 1.5)
            ln(sc, 'wm2', [(s * 6, c + 5, 24), (s * 30, c + 13, 14), (s * 44, c + 23, -1)], 2.0, 1.4, 0, 18)
        el(sc, 'wm', 0, c, 4, (30, 7.5, 28), k=1)
        ln(sc, 'wm2', [(-26, c + 3, 20), (0, c - 2 if v_ == 0 else c + 9, 30), (26, c + 3, 20)], 2.2, 2.2, 0, 20)
        if v_ == 0:                                               # caveira e ossos cruzados
            sc.sphere('wo', q(0, c + 13, 23), 6.6)
            el(sc, 'wo', 0, c + 7.5, 24, (4, 3, 3), k=1)
            for s in S:
                sc.sphere('wk', q(s * 2.6, c + 13.5, 29), 1.9)
                cn(sc, 'wo', s * 11, c + 4, -s * 11, c + 13, 1.5, 1.5, 24, k=.3)
    else:
        el(sc, 'wm', 1, c, 0, (32, 7, 24), k=1)
        ln(sc, 'wm', [(14, c, 6), (36, c + 4, 4), (48, c + 13, 0)], 7, 2.6, 0, 18, 1.5)
        ln(sc, 'wm', [(-12, c, 6), (-32, c + 8, 4), (-40, c + 21, 0)], 8, 3, 0, 18, 1.5)
        ln(sc, 'wm2', [(-40, c + 25, 6), (-10, c + 4, 26), (22, c + 2, 24), (49, c + 16, 6)], 1.8, 1.4, 0, 30)
        sc.sphere('wo', q(10, c + 13, 21), 5); sc.sphere('wk', q(12.4, c + 13.6, 25.5), 1.5)
    # pluma fantasma
    s_ = -1 if v_ != 1 else 1
    for i, (dx, du) in enumerate(((0, 0), (5, 7), (8, 15))):
        ln(sc, 'g_w', [(s_ * (16 + dx * .3), c + 9 + du * .4, 6), (s_ * (27 + dx), c + 24 + du, 0), (s_ * (41 + dx), c + 27 + du * 1.3, -6)], 3.6 - i * .7, .4, 0, 16, 1)

def arruma():
    T.cabeca = cabeca

def um(a):
    arruma()
    return T.um(a)

if __name__ == '__main__':
    L = [('mare_' + k, v[0], GLOW, T.CL3[k]) for k, v in M.items()]
    with ProcessPoolExecutor(2) as ex:
        F = list(ex.map(um, L))
    if sys.argv[1] == 'prev':
        G = T.G
        b = Image.new('RGBA', (G * 6, G * len(F)), (78, 96, 72, 255))
        [b.alpha_composite(w.crop((0, 0, G * 6, G)), (0, i * G)) for i, (_, _, w, _) in enumerate(F)]
        b.convert('RGB').resize((G * 3, G * len(F) // 2)).save('/tmp/mare/hd.png')
    else:
        P, X, b = {}, {}, b''
        for id_, d, _, th in F:
            P[id_] = ['mare', len(b), len(d)]
            b += d
            X[id_] = [th[0][0], th[0][1], th[0][3], th[1], th[3], th[4], th[0][2]]
        open(f'{sys.argv[1]}/assets/trajes/hd_mare.webp', 'wb').write(b)
        json.dump(dict(P=P, X=X), open('/tmp/mare/hd.json', 'w'), separators=(',', ':'))
        print(len(b) // 1024, 'KB')
