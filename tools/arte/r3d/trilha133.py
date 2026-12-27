"""Prêmios da trilha da temporada Maré Negra (v133): asa de arraia e dois pets. Arte original.
uso: trilha133.py prev <saida.png> | <pasta client/public/assets>
Precisa do sdf.c e do mon89.c compilados em /tmp/mare."""
import os, sys, json, math
os.environ['MON89'] = '/tmp/mare/mon89'
import core
core.BIN = '/tmp/mare/sdf'
import numpy as np
from PIL import Image
import asas92 as A_
from asas92 import asa, mt, R, c_, s_, PX, UW, UH, NF, RX, quadros, claro
import pets59 as P
from pets59 import v, olhos, rot_x, rot_y, rot_z
from skins130 import pet_skin, voa, quase_de_frente, salva

# ---------- asa: uma nadadeira de arraia, larga, com nervuras de luz ----------
@asa('asa_arraia', dict(pele=mt('couro', '#2a7a9a', '#0c2438', 0, .8), borda=mt('couro', '#4ab0c8', '#1a5a78', 0, .8), osso=mt('osso', '#cfe8e0', '#6a90a0'), g_l=mt('luz', '#40d0e0'), g_w=mt('luz', '#e8fcff')), glow=.8)
def _(w):
    bate = w.p
    topo = [(2, 8), (12, 24), (24, 33), (37, 36), (48, 30 + 4 * bate)]
    baixo = [(48, 30 + 4 * bate), (38, 20), (33, 6), (26, -2), (20, -16), (12, -18), (8, -30), (3, -10)]
    borda = topo + baixo[1:]
    centro = (6, 2)
    for a, b in zip(borda, borda[1:]):
        for u in np.linspace(0, 1, 8):
            f = (a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u)
            w.sc.cone('pele', w.q(*centro, -1.2), w.q(f[0], f[1], -1.2), 1.4, 2.1, k=1.6)
    w.cv('borda', [(x, y, .2) for x, y in borda[:6]], 1.6, .8, 26)
    w.cv('osso', [(0, 0, 2), (12, 22, 1.8), (26, 33, 1.4), (46, 31 + 4 * bate, 1)], 2.8, .6, 24)
    for x, y in ((38, 22), (32, 8), (20, -14), (9, -27)):
        w.cv('g_l', [(5, 4, 1.4), ((x + 5) / 2 + 2, (y + 4) / 2 + 4, 1.4), (x, y, 1.2)], .55, .25, 20)
        w.bola('g_w', x, y, 1.0, 1.6)
    for i, (x, y) in enumerate(((16, 14), (25, 20), (33, 26), (22, 4), (14, -4), (29, 16))):
        w.bola('g_l' if i % 2 else 'g_w', x, y, .9 if i % 2 else .6, 1.4)

# ---------- pets ----------
@pet_skin('pet_aguaviva', {'cupula': '#7ad8e8', 'cupula2': '#c8f8ff', 'dentro': '#3a8ac8', 'g_luz': '#ffe98a', 'g_fio': '#8affea', 'fio': '#5ab8d0', 'iris': '#10283a', 'boch': '#ff9ac0'}, fly=13)
def _(sc, J):
    t, c, k = voa(J, 9)
    puls = math.sin(t * 2)
    h = c + v(0, 4.6 + puls * .9, 0)
    sc.ell('cupula', h, (8.6 + puls * .5, 6.8 - puls * .4, 7.6))
    sc.ell('cupula2', h + v(0, 3.0, 2.0), (5.2, 2.8, 4.0), k=1.4)
    for i in range(10):
        g = i * .628
        sc.sphere('dentro', h + v(math.sin(g) * 7.6, -4.2, math.cos(g) * 6.6), 1.7, k=.8)
    olhos(sc, h, 2.8, -1.0, 6.8, 2.0)
    for s in (-1, 1):
        sc.ell('boch', h + v(s * 4.8, -2.8, 5.8), (1.2, .7, .5))
    sc.sphere('g_luz', h + v(0, 2.2, 6.6), 1.3)
    for i in range(6):
        g = i * 1.047 + .5
        d = v(math.sin(g) * 4.8, 0, math.cos(g) * 4.0)
        p0 = h + d + v(0, -5, 0)
        for j in range(3):
            o = math.sin(t * 2 + i + j * 1.3) * (1.1 + j * .5 + k)
            p1 = p0 + v(o, -3.4, o * .4)
            sc.pcone('g_fio' if i % 2 else 'fio', p0, p1, .95 - j * .2, .7 - j * .2, k=.4)
            p0 = p1
        sc.sphere('g_luz' if i % 2 else 'g_fio', p0, .7)

@pet_skin('pet_tubarao', {'pele': '#5a8a9a', 'pele2': '#3a6478', 'barriga': '#e8f8f4', 'dente': '#ffffff', 'boca': '#3a1020', 'iris': '#06201a', 'g_al': '#6dffc0', 'g_al2': '#d8fff0', 'corrente': '#8a7a50'}, fly=13)
def _(sc, J):
    t, c, k = voa(J, 9)
    c = c + v(0, math.sin(t * 2) * .8, 0)
    bal = math.sin(t * 2.4) * 2.4
    sc.ell('pele', c, (7.0, 6.0, 9.4))
    sc.ell('barriga', c + v(0, -2.6, 1.6), (5.6, 3.8, 8.0))
    sc.pcone('pele', c + v(0, 0, -6), c + v(bal, .6, -15), 4.4, 1.2, k=1.6)
    r = c + v(bal, .6, -15)
    sc.pcone('pele2', r, r + v(bal * .4, 6.4, -3.6), 1.9, .3, k=.5)
    sc.pcone('pele2', r, r + v(bal * .4, -4.0, -2.4), 1.5, .3, k=.5)
    sc.pcone('pele2', c + v(0, 4.6, -1), c + v(0, 12.4, -5), 2.8, .3, k=.6)
    for s in (-1, 1):
        sc.pcone('pele2', c + v(s * 5.6, -1.6, 0), c + v(s * 12.4, -4.6 + math.sin(t * 2.4) * 1.6, -4), 2.2, .3, k=.6)
    olhos(sc, c, 3.6, 1.2, 8.2, 1.9)
    sc.ell('boca', c + v(0, -2.6, 8.4), (3.6, 1.2 + 1.4 * k, 1.4))
    for i in range(5):
        x = (i - 2) * 1.45
        sc.pcone('dente', c + v(x, -1.3, 9.5), c + v(x, -2.9, 9.6), .65, .08)
    sc.torus('corrente', c + v(0, 0, -2.6), 7.4, .65, M=rot_x(R(90)))
    for i in range(6):
        g = t * .8 + i * 1.047
        sc.sphere('g_al' if i % 2 else 'g_al2', c + v(math.cos(g) * 11.6, math.sin(g * 2) * 3 - 3, math.sin(g) * 9), .75)

NOMES = ['pet_aguaviva', 'pet_tubarao']

def asa_quadros(passos):
    return quadros('asa_arraia', passos)

if __name__ == '__main__':
    if sys.argv[1] == 'prev':
        a = asa_quadros((.25,))[0].copy(); a[..., :3] = claro('asa_arraia')[a[..., :3]]
        im = Image.fromarray(a, 'RGBA')
        W = Image.new('RGBA', (900, 400), (92, 122, 78, 255))
        e = im.transpose(0); W.alpha_composite(e, (20, 50)); W.alpha_composite(im, (20 + im.width - 20, 50))
        for x, n in enumerate(NOMES):
            m, eq = P.PETS[n]
            quase_de_frente(n)
            for y, (an, fr, d) in enumerate((('walk', 0, 'down'), ('walk', 2, 'right'))):
                i = Image.fromarray(P.quadro(m, eq, an, fr, d, ''), 'RGBA'); i = i.resize((int(i.width * 1.3), int(i.height * 1.3)), Image.LANCZOS)
                W.alpha_composite(i, (480 + x * 210, y * 200 + 196 - i.height))
        W.convert('RGB').save(sys.argv[2])
    else:
        pasta = sys.argv[1]
        Q = asa_quadros(np.linspace(-1, 1, NF)); o = np.concatenate(Q, 1).copy(); o[..., :3] = claro('asa_arraia')[o[..., :3]]
        Image.fromarray(o, 'RGBA').save(f'{pasta}/cos/asa_arraia.webp', quality=88, method=5, alpha_quality=92)
        M = dict(salva((n, f'{pasta}/mon')) for n in NOMES)
        meta = json.load(open(f'{pasta}/mon/meta.json')); meta.update(M)
        json.dump(meta, open(f'{pasta}/mon/meta.json', 'w'), separators=(',', ':'))
        print(M)
