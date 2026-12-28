"""Asas novas da loja de Eventos (v152): galhos do labirinto e pipas.
uso: asas152.py prev <saida.png> | <pasta client/public/assets/cos>"""
import sys, math
import asas137 as A
from asas92 import F, asa, mt, R, c_, s_, v
from asas137 import tri, linha, pap, sobe

# ---------- galhos: madeira torta, folhas e frutinhas acesas ----------
@asa('asa_galhos', dict(pau_=mt('pau', '#7a5232', '#3a2414'), f1=mt('pano', '#6fb03c', '#2f5c1c', 0, .5), f2=mt('pano', '#a8d858', '#54842a', 0, .5), f3=mt('pano', '#3f7a34', '#1c4018', 0, .5), fl=mt('liso', '#ff9ac0', '#c84a7a'), g_w=mt('luz', '#f4ffb0')), glow=.7)
def _(w):
    bal = w.p * 2
    G = [((6, 8), (18, 26), (36, 38), 2.6), ((8, 8), (26, 22), (49, 24), 2.4), ((8, 5), (26, 10), (47, 5), 2.2), ((7, 2), (22, -5), (38, -15), 2.0), ((4, 0), (13, -14), (22, -29), 1.8)]
    for i, (a, b, c, r) in enumerate(G):
        c = (c[0], c[1] + bal * (1 - i * .15)); w.cv('pau_', [(0, 0, 0), (*a, 0), (*b, .4), (*c, 0)], r, .5, 18, .5)
        for j in range(9):
            t = .28 + j * .085; k = t * 2 - 1 if t > .5 else 0
            x = (b[0] + (c[0] - b[0]) * k) if t > .5 else a[0] + (b[0] - a[0]) * t * 2; y = (b[1] + (c[1] - b[1]) * k) if t > .5 else a[1] + (b[1] - a[1]) * t * 2
            an = math.atan2(c[1] - a[1], c[0] - a[0]) + (1 if j % 2 else -1) * (.95 + .15 * s_(j + i)); L = 6.6 - j * .22
            p = (x + c_(an) * L, y + s_(an) * L); n = (-s_(an) * 2.1, c_(an) * 2.1); m = (x + c_(an) * L * .5, y + s_(an) * L * .5)
            g = ('f1', 'f2', 'f3')[(i + j) % 3]; z = 1.0 + (j % 3) * .5
            tri(w, g, (x, y), (m[0] + n[0], m[1] + n[1]), p, z, .7, 5); tri(w, g, (x, y), (m[0] - n[0], m[1] - n[1]), p, z, .7, 5)
        if i % 2 == 0:
            for q in range(5): w.bola('fl', b[0] + c_(q * 1.257) * 1.9, b[1] + s_(q * 1.257) * 1.9, 1.35, 3)
            w.bola('g_w', *b, 1.1, 4.4)
        else: w.bola('g_w', c[0], c[1], 1.4, 2.4); w.bola('g_w', b[0] + 2, b[1] - 4, 1.1, 2.4)

# ---------- pipas: papel de seda, varetas e rabiola ----------
@asa('asa_pipas', dict(a=pap('#ff5a4a', '#a8281c'), b=pap('#ffd23a', '#c08a14'), c=pap('#3ab4ff', '#1a62b0'), d=pap('#4ad07a', '#1c7a3e'), e=pap('#fff6e0', '#d0c0a0'), pau_=mt('pau', '#c89858', '#7a5428'), li=mt('pau', '#efe6cc', '#a89a78')), glow=.3)
def _(w):
    bal = w.p * 2.2; o = (2, 2)
    for i, (x, y, r, ang, c1, c2) in enumerate(((17, 26, 11.5, 20, 'a', 'b'), (37, 27, 11.5, 52, 'c', 'e'), (39, 4, 10.5, 82, 'b', 'a'), (25, -10, 9.6, 118, 'd', 'e'), (14, 8, 8.2, 60, 'e', 'c'))):
        y += bal * (1 - i * .2); a0 = R(90 - ang * .55); z = i * .8
        q = lambda k, f=1: (x + c_(a0 + k * 1.5708) * r * f, y + s_(a0 + k * 1.5708) * r * f)
        w.cv('li', [(*o, -1.4), ((o[0] + x) / 2, (o[1] + y) / 2 - 1.5, -1.4), (x, y, -1.2)], .6, .5, 10, .2)
        P = [q(0, 1.1), q(1), q(2, 1.25), q(3)]
        for k in range(4): tri(w, c1 if k % 2 else c2, (x, y), P[k], P[(k + 1) % 4], z, 1.0, 10)
        linha(w, 'pau_', [P[0], P[2]], .55, z + 1.4); linha(w, 'pau_', [P[1], P[3]], .55, z + 1.4)
        px, py = P[2]
        for j in range(5):
            nx, ny = px + c_(a0 + 3.1416 + s_(j * 1.4 + bal) * .7) * 3.6, py + s_(a0 + 3.1416 + s_(j * 1.4 + bal) * .7) * 3.6 - .6
            linha(w, 'li', [(px, py), (nx, ny)], .42, z)
            for s in (-1, 1): tri(w, 'abcd'[(i + j) % 4], (nx, ny), (nx + s * 2.6, ny + 1.5), (nx + s * 2.6, ny - 1.5), z + .4, .5, 4)
            px, py = nx, ny
NOMES = ['asa_galhos', 'asa_pipas']
A.NOMES[:] = NOMES
sobe('asa_galhos', 2, .95); sobe('asa_pipas', 4, .93)
if __name__ == '__main__':
    exec('if 1:' + open(A.__file__).read().split("if __name__ == '__main__':")[1], A.__dict__)
