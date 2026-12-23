"""Armas grandes (v57): 8 classes × 4 formas (comum, rara, lendária, mítica). Cada arma sai em pé, com o ponto da mão marcado.
uso: python3 armas57.py <pasta> [prev]  →  armas57.webp + armas57.json"""
import sys, json
from chefes56 import *
CW, CHH = 144, 262
X_ = v(1, 0, 0); V_ = -D; M0 = np.stack([X_, U, V_], 1)
def q(x, u, d=0): return x * X_ + u * U + d * V_
def bx(sc, g, x, u, d, r, a=0, rr=1.2, k=.4): sc.box(g, q(x, u, d), r, rr=rr, k=k, M=M0 @ rot_z(R(a)))
def el(sc, g, x, u, d, r, a=0, k=.6): sc.ell(g, q(x, u, d), r, k=k, M=M0 @ rot_z(R(a)))
def cn(sc, g, x0, u0, x1, u1, r0, r1, d=0, k=.6, d1=None): sc.cone(g, q(x0, u0, d), q(x1, u1, d if d1 is None else d1), r0, r1, k=k)
def pc(sc, g, x0, u0, x1, u1, r0, r1=.3, d=0, k=.4): sc.pcone(g, q(x0, u0, d), q(x1, u1, d), r0, r1, k=k)
def cv(sc, g, P, r0, r1, n=22, k=1, d=0): return curva(sc, g, [q(*p, d) if len(p) == 2 else q(*p) for p in P], r0, r1, n, k)
def an(sc, g, x, u, r, e, d=0): sc.torus(g, q(x, u, d), r, e, M=M0 @ rot_x(R(90)))
# metais por raridade: 0 ferro, 1 aço azulado, 2 ouro, 3 mítico (vermelho escuro com cristal)
COR = [dict(m='#9aa0aa', m2='#6c7078', c='#7a5638', j='#c8a46a', g='#dfe6f0'), dict(m='#b8c6de', m2='#5a78b0', c='#3a3450', j='#6a9cff', g='#8ec4ff'), dict(m='#ffe2a0', m2='#d89a2a', c='#6a2a1c', j='#ffb02a', g='#ffd868'), dict(m='#4a3440', m2='#c02238', c='#1c1218', j='#ff3a5a', g='#ff7a8a')]
def pal(t): c = COR[t]; cor('metal', wm=c['m'], wm2=c['m2']); cor('madeira', wc=c['c']); cor(None, wj=c['j'], g_w=c['g'], wn='#fff6e8'); cor('reboco', wo='#e8dcc0')
def cabo(sc, u0, u1, r=3.6): cn(sc, 'wc', 0, u0, 0, u1, r, r); [an(sc, 'wm2', 0, u0 + (u1 - u0) * i / 5, r + .3, 1) for i in range(1, 5)]
def lamina(sc, u0, u1, w, t, pont=16, miolo='wm2'):
    bx(sc, 'wm', 0, (u0 + u1) / 2, 0, (w, (u1 - u0) / 2, 2.2), rr=1.6); pc(sc, 'wm', 0, u1 - 2, 0, u1 + pont, w * .98, .4, k=1); bx(sc, miolo, 0, (u0 + u1) / 2 - 2, 1.6, (w * .26, (u1 - u0) / 2 - 3, 1.6), rr=.6)
def espada(sc, t):
    cabo(sc, 2, 32, 4); el(sc, 'wm2', 0, -2, 0, (6.6, 6.6, 6)); sc.sphere('wj', q(0, -2, 5), 3)
    if t == 0: bx(sc, 'wm2', 0, 36, 0, (21, 4, 4), rr=2); lamina(sc, 40, 150, 9.5, 0)
    if t == 1: [cv(sc, 'wm2', [(0, 36), (s * 14, 37), (s * 25, 46)], 5, 2.4) for s in (-1, 1)]; sc.sphere('wj', q(0, 37, 5), 5); lamina(sc, 42, 156, 11.5, 0); [pc(sc, 'wm', s * 10, 52, s * 21, 66, 4, .5) for s in (-1, 1)]; bx(sc, 'g_w', 0, 98, 3, (1.5, 42, 1), rr=.4)
    if t == 2:
        for s in (-1, 1): cv(sc, 'wm2', [(0, 36), (s * 18, 32), (s * 32, 48), (s * 26, 62)], 6.4, 1); pc(sc, 'wm2', s * 13, 38, s * 25, 26, 4, .4); pc(sc, 'wm', s * 12, 60, s * 26, 80, 6, .5); pc(sc, 'wm', s * 12, 126, s * 22, 144, 5, .5)
        sc.sphere('g_w', q(0, 39, 6), 7); lamina(sc, 44, 160, 14, 0, 26); bx(sc, 'g_w', 0, 102, 3.2, (2.6, 48, 1.2), rr=.6); [bx(sc, 'wm2', 0, 70 + i * 22, 3.4, (6, 1.6, 1), 45 if i % 2 else -45, rr=.3) for i in range(4)]
    if t == 3:   # lâmina serrilhada de cristal vivo, partida no meio
        for s in (-1, 1): cv(sc, 'wm', [(0, 36), (s * 20, 40), (s * 36, 30), (s * 44, 50)], 7, .8); [pc(sc, 'wm', s * (10 + i * 9), 38 - i * 1.5, s * (12 + i * 11), 56 - i * 3, 4, .4) for i in range(3)]; cv(sc, 'wm', [(s * 7, 46), (s * 15, 84), (s * 12, 124), (s * 6, 172), (0, 196)], 8, 1, 26); [pc(sc, 'wm2', s * (14 - i * .8), 62 + i * 24, s * (28 - i * 2), 78 + i * 24, 6, .4) for i in range(5)]
        cv(sc, 'g_w', [(0, 42), (0, 90), (0, 150), (0, 186)], 6, 1.4, 20); sc.sphere('g_w', q(0, 38, 7), 8); sc.sphere('wn', q(0, 38, 13), 3.4)
def cajado(sc, t, necro=0):
    cv(sc, 'wc', [(1, -6), (-1, 50), (1, 110), (0, 150)], 4.4, 4.2, 24); [an(sc, 'wm2', 0, u, 4.6, 1.5) for u in (30, 38, 100, 140)]; pc(sc, 'wm2', 0, -4, 0, -16, 4.4, .6)
    if t == 0: [cv(sc, 'wc', [(0, 148), (s * 15, 158), (s * 13, 178), (s * 3, 186)], 4, 1.6) for s in (-1, 1)]; sc.sphere('wj', q(0, 168), 8)
    if t == 1: [cv(sc, 'wm2', [(0, 146), (s * 20, 156), (s * 20, 180), (s * 7, 194)], 5, 1.2) for s in (-1, 1)]; sc.sphere('g_w', q(0, 170), 11); [pc(sc, 'wm', s * 16, 160, s * 30, 152, 4, .4) for s in (-1, 1)]
    if t == 2:
        an(sc, 'wm2', 0, 174, 25, 4); sc.sphere('g_w', q(0, 174), 12); [pc(sc, 'wm' if i % 2 else 'wm2', math.cos(i * .7854) * 26, 174 + math.sin(i * .7854) * 26, math.cos(i * .7854) * (42 - 6 * (i % 2)), 174 + math.sin(i * .7854) * (42 - 6 * (i % 2)), 5, .4) for i in range(8)]; [bx(sc, 'wm2', math.cos(i * 1.5708 + .785) * 18, 174 + math.sin(i * 1.5708 + .785) * 18, 0, (7, 1.6, 1.6), 45 + i * 90, rr=.4) for i in range(4)]
    if t == 3:
        for s in (-1, 1): cv(sc, 'wm', [(0, 142), (s * 30, 148), (s * 40, 178), (s * 20, 208)], 7, .7, 24); cv(sc, 'wm2', [(0, 150), (s * 17, 160), (s * 20, 182), (s * 8, 200)], 4, .7); [pc(sc, 'wm', s * (30 + i * 3), 156 + i * 13, s * (46 - i * 3), 162 + i * 15, 4, .4) for i in range(3)]
        el(sc, 'g_w', 0, 180, 0, (13, 20, 13)); el(sc, 'wn', 0, 181, 9, (4, 10, 4)); [pc(sc, 'g_w', x, u, x, u + 11, 3.6, .3) for x, u in ((-26, 204), (26, 206), (0, 210))]
def arco(sc, t):   # v61: recurvo liso. Empunhadura em x = -W (à frente), corda em x = W * .3
    H = [82, 88, 94, 98][t]; c = 104; W = ARCO_W[t]; g = 'wc' if t < 2 else 'wm2'
    P = lambda s: [(-W, c), (-W * .97, c + s * H * .16), (-W * .74, c + s * H * .42), (-W * .26, c + s * H * .68), (W * .2, c + s * H * .88), (W * .3, c + s * H * .96), (W * .16, c + s * H * 1.04)]
    for s in (-1, 1): cv(sc, g, P(s), [6.4, 6.8, 7.2, 7.4][t], 2.2, 30, k=1.4)
    cn(sc, 'wo', W * .3, c + H * .95, W * .3, c - H * .95, .8, .8); el(sc, 'wo' if t == 0 else 'wm', -W, c, 0, (7, 15, 7), k=1.5); [an(sc, 'wm2', -W, c + d, 7, 1.5) for d in (-17, 17)]
    if t == 0: [an(sc, 'wo', -W * .74, c + s * H * .42, 5.6, 1.4) for s in (-1, 1)]
    if t >= 1:
        for s in (-1, 1): cv(sc, 'wm', [(W * .06, c + s * H * .82), (W * .24, c + s * H * .92), (W * .3, c + s * H * .97), (W * .1, c + s * H * 1.07)], 4.6, .8, 14); an(sc, 'wm2', -W * .74, c + s * H * .42, 6, 1.6)
        sc.sphere('wj' if t < 2 else 'g_w', q(-W - 1, c, 6), 5 + t * .7)
    if t >= 2:
        for s in (-1, 1): cv(sc, 'g_w', [(-W * .95, c + s * H * .2, 6), (-W * .72, c + s * H * .44, 6), (-W * .26, c + s * H * .68, 5), (W * .12, c + s * H * .85, 4)], 1.9, .8, 18); pc(sc, 'wm', -W * .8, c + s * H * .36, -W * 1.1, c + s * H * .6, 5.4, .5, k=1.4)
    if t == 3:
        for s in (-1, 1): pc(sc, 'wm2', -W * .46, c + s * H * .6, -W * .72, c + s * H * .84, 4.6, .5, k=1.4); pc(sc, 'wm2', -W * .98, c + s * H * .2, -W * 1.24, c + s * H * .38, 4.6, .5, k=1.4)
ARCO_W = [34, 37, 40, 42]
def martelo(sc, t):   # guardião: martelo de guerra
    cv(sc, 'wc', [(0, -2), (0, 60), (0, 128)], 4.8, 4.8, 14); [an(sc, 'wm2', 0, u, 5, 1.6) for u in (6, 20, 34, 116)]; el(sc, 'wm2', 0, -5, 0, (7, 6, 7)); c = 146
    if t == 0: bx(sc, 'wm', 0, c, 0, (27, 16, 14), rr=3); [bx(sc, 'wm2', s * 25, c, 0, (5, 19, 17), rr=2) for s in (-1, 1)]
    if t == 1: bx(sc, 'wm2', 0, c, 0, (24, 18, 15), rr=3); [bx(sc, 'wm', s * 28, c, 0, (9, 23, 18), rr=3) for s in (-1, 1)]; sc.sphere('g_w', q(0, c, 14), 8); pc(sc, 'wm', 0, c + 14, 0, c + 36, 8, .5)
    if t == 2:
        bx(sc, 'wm2', 0, c, 0, (27, 20, 16), rr=4); [(bx(sc, 'wm', s * 33, c, 0, (9, 27, 21), rr=4), [pc(sc, 'wm2', s * 38, c + i * 17, s * 52, c + i * 19, 6, .5) for i in (-1, 0, 1)]) for s in (-1, 1)]; an(sc, 'wm', 0, c, 14, 3, 14); sc.sphere('g_w', q(0, c, 15), 10); pc(sc, 'wm', 0, c + 16, 0, c + 46, 10, .5); [bx(sc, 'g_w', s * 33, c, 20, (3, 17, 2), rr=.6) for s in (-1, 1)]
    if t == 3:
        el(sc, 'g_w', 0, c + 2, 0, (26, 21, 17)); [(cv(sc, 'wm', [(s * 4, c - 20), (s * 30, c - 26), (s * 48, c - 4), (s * 38, c + 30)], 11, 2, 18), cv(sc, 'wm', [(s * 4, c + 20), (s * 24, c + 27), (s * 42, c + 16)], 9, 2), [pc(sc, 'wm2', s * (40 + 3 * i), c - 18 + i * 15, s * (58 + 2 * i), c - 24 + i * 22, 6, .4) for i in range(3)]) for s in (-1, 1)]; [pc(sc, 'wm', x, c + 18, x * 1.7, c + 52 - abs(x) * .6, 7, .4) for x in (-13, 0, 13)]; sc.sphere('wn', q(0, c + 2, 16), 6)
def cruz(sc, t):   # sacerdotisa: cetro sagrado
    cv(sc, 'wo' if t < 3 else 'wc', [(0, -6), (0, 70), (0, 142)], 4, 4, 16); [an(sc, 'wm2', 0, u, 4.4, 1.5) for u in (24, 32, 128, 136)]; pc(sc, 'wm2', 0, -5, 0, -15, 4, .5); c = 170
    if t == 0: bx(sc, 'wm2', 0, c, 0, (4, 26, 3.6), rr=1.6); bx(sc, 'wm2', 0, c + 4, 0, (17, 4, 3.6), rr=1.6); sc.sphere('wj', q(0, c + 4, 3), 5)
    if t >= 1:
        an(sc, 'wm2', 0, c, 22 + t * 2.4, 3.4); bx(sc, 'wm', 0, c + 2, 0, (4.4, 32 + t * 3, 3.6), rr=1.6); bx(sc, 'wm', 0, c, 0, (30 + t * 3, 4.2, 3.6), rr=1.6); sc.sphere('g_w', q(0, c, 5), 7 + t)
    if t >= 2: [cv(sc, 'wm', [(s * 10, 146), (s * (34 + 5 * t), 148 + i * 9), (s * (44 + 5 * t - i * 7), 168 + i * 13)], 5 - i, .6) for s in (-1, 1) for i in range(3)]; [pc(sc, 'g_w', math.cos(a) * 28, c + math.sin(a) * 28, math.cos(a) * 42, c + math.sin(a) * 42, 4, .3) for a in (.785, 2.356)]
    if t == 3: [cv(sc, 'wm2', [(s * 6, c + 36), (s * 26, c + 34), (s * 30, c + 52)], 5, .5) for s in (-1, 1)]; el(sc, 'wn', 0, c, 10, (4.6, 7, 4)); [sc.sphere('g_w', q(s * 34, c, 5), 5) for s in (-1, 1)]
def foice(sc, t):   # necromante
    cv(sc, 'wc', [(3, -8), (-3, 50), (3, 110), (-2, 172)], 4.4, 4.4, 24); [an(sc, 'wm2', 0, u, 4.8, 1.5) for u in (40, 48, 150)]; c = 170; L = [46, 54, 62, 70][t]
    cv(sc, 'wm', [(-4, c), (L * .4, c + 16), (L * .8, c + 4), (L * 1.02, c - 30)], 9 + t * 1.6, .8, 26); cv(sc, 'g_w' if t else 'wm2', [(4, c + 1, 3), (L * .42, c + 8, 5), (L * .76, c - 3, 5), (L * .95, c - 24, 3)], 2.6, .8, 20)
    el(sc, 'wo', -4, c, 3, (10, 11, 9)); [sc.sphere('g_w' if t else 'black', q(-4 + s * 4, c + 1, 11), 2.6) for s in (-1, 1)]; el(sc, 'wo', -4, c - 9, 5, (6, 4, 5))
    if t >= 1: pc(sc, 'wm', -10, c + 4, -34, c + 16, 6, .4); pc(sc, 'wm2', -4, c + 8, -4, c + 34, 6, .4)
    if t >= 2: [pc(sc, 'wm', L * (.24 + i * .2), c + 14 - i * i * 1.5, L * (.24 + i * .23), c + 36 - i * 7, 5, .4) for i in range(4)]; [cv(sc, 'wo', [(-4, 150 - i * 12), (9, 154 - i * 12), (8, 144 - i * 12)], 2.6, .6) for i in range(3)]
    if t == 3: cv(sc, 'wm', [(-4, c - 4), (-L * .4, c - 2), (-L * .62, c - 30)], 9, .7); cv(sc, 'g_w', [(-6, c - 6, 4), (-L * .4, c - 8, 5), (-L * .56, c - 26, 3)], 2.4, .7); [pc(sc, 'wm2', s * 8 - 4, c + 9, s * 18 - 4, c + 34, 4.6, .4) for s in (-1, 1)]
def garra(sc, t):   # monge: manopla com garras (uma em cada mão)
    c = 60; el(sc, 'wc', 0, 24, 0, (13, 24, 12), k=1); [an(sc, 'wm2', 0, 8 + i * 13, 13, 2.4) for i in range(3)]; el(sc, 'wm', 0, c - 4, 0, (19 + t, 17, 15), k=2); [el(sc, 'wm2', (i - 1.5) * 9.4, c + 11, 7, (5, 6, 6)) for i in range(4)]
    n = 3 if t < 3 else 4; Lg = [32, 46, 58, 74][t]
    if t == 0: [pc(sc, 'wm', (i - 1) * 11, c + 12, (i - 1) * 13, c + 12 + Lg, 4.4, .4) for i in range(3)]
    else: [cv(sc, 'wm' if t < 3 else 'wm2', [((i - (n - 1) / 2) * 11, c + 10), ((i - (n - 1) / 2) * 15 + 4, c + 10 + Lg * .5), ((i - (n - 1) / 2) * 12 - 4, c + 14 + Lg)], 5.4 + t * .4, .5) for i in range(n)]
    sc.sphere('g_w' if t else 'wj', q(0, c - 4, 14), 6 + t)
    if t >= 2: [pc(sc, 'wm2', s * 16, c, s * 36, c + 20, 7, .4) for s in (-1, 1)]; [bx(sc, 'g_w', s * 9, 24, 11, (1.8, 13, 1), rr=.3) for s in (-1, 1)]
    if t == 3: [pc(sc, 'wm', s * 13, 20 + i * 14, s * (30 - i * 3), 34 + i * 14, 6, .4) for s in (-1, 1) for i in range(2)]
def orbe(sc, t):   # invocador: totem com a cabeça da criatura
    cv(sc, 'wc', [(1, -6), (-2, 60), (2, 136)], 5, 5.4, 20); [an(sc, 'wm2', 0, u, 5.4, 1.6) for u in (30, 40, 112, 124)]; pc(sc, 'wm2', 0, -4, 0, -15, 5, .5); c = 158
    el(sc, 'wm2', 0, c, 0, (17 + t * 2, 18, 15), k=2); cn(sc, 'wm2', 0, c - 6, 0, c - 13, 10, 8, d=9, k=2, d1=20); [sc.sphere('g_w', q(s * 8, c + 3, 13), 3.4 + t * .4) for s in (-1, 1)]; [pc(sc, 'wo', s * 5, c - 14, s * 5, c - 23, 2.4, .3, d=17) for s in (-1, 1)]
    for s in (-1, 1): cv(sc, 'wo' if t < 3 else 'wm', [(s * 12, c + 10), (s * (27 + t * 4), c + 18), (s * (25 + t * 6), c + 40 + t * 6)], 6 + t * .6, .6)
    if t >= 1: [cv(sc, 'wj' if i % 2 else 'wc', [(s * 9, 138), (s * (20 + i * 5), 128 - i * 7), (s * (17 + i * 6), 108 - i * 12)], 3.4, .8) for s in (-1, 1) for i in range(2)]
    if t >= 2: sc.sphere('g_w', q(0, c + 38 + t * 3), 9 + t); [cv(sc, 'wm', [(s * 9, c + 16), (s * 17, c + 32), (s * 7, c + 52 + t * 2)], 4, .5) for s in (-1, 1)]
    if t == 3: [pc(sc, 'wm2', s * (18 + i * 2), c + 2 - i * 9, s * (42 - i * 6), c + 6 - i * 14, 5, .4) for s in (-1, 1) for i in range(3)]; el(sc, 'wn', 0, c + 47, 8, (4, 6, 3))
def escudo(sc, t):   # guardião: escudo na outra mão
    c = 70; W = [34, 38, 42, 46][t]; el(sc, 'wm2', 0, c + 8, 0, (W, 36 + t * 2, 6), k=2); cv(sc, 'wm2', [(0, c - 10), (0, c - 34), (0, c - 52 - t * 4)], W * .72, 3, 14, k=3); el(sc, 'wm', 0, c + 6, 4, (W * .8, 29 + t * 2, 5), k=2); el(sc, 'wm', 0, c - 22, 3, (W * .5, 24, 5), k=2)
    sc.sphere('wj' if t < 1 else 'g_w', q(0, c + 4, 8), 9 + t * 1.5); an(sc, 'wm2', 0, c + 4, 15 + t, 3, 8)
    if t >= 1: bx(sc, 'wm2', 0, c, 9, (2.6, 42, 1.6), rr=.6); bx(sc, 'wm2', 0, c + 4, 9, (W * .8, 2.6, 1.6), rr=.6)
    if t >= 2: [pc(sc, 'wm', s * W * .8, c + 24, s * W * 1.25, c + 52, 8, .5) for s in (-1, 1)]; pc(sc, 'wm', 0, c + 38, 0, c + 66, 9, .5)
    if t == 3: [pc(sc, 'wm2', s * W * (.95 - i * .16), c + 4 - i * 20, s * W * (1.3 - i * .16), c - 2 - i * 24, 7, .4) for s in (-1, 1) for i in range(3)]
# ponto da mão (altura a partir da base da arma) e comprimento na tela em pixels do herói
A_ = dict(guerreiro=(espada, 17, 62), mago=(cajado, 56, 74), arqueira=(arco, 104, 50), guardiao=(martelo, 40, 62), sacerdotisa=(cruz, 54, 72), necromante=(foice, 60, 74), monge=(garra, 34, 26), invocador=(orbe, 52, 70), escudo=(escudo, 66, 40))
FO = 20
def um(n, t): pal(t); sc = Scene(); A_[n][0](sc, t); return pinta(sc, CW, CHH, FO, ss=3, contorno=.75, brilho=1.12)
if __name__ == '__main__':
    L = list(A_); S = Image.new('RGBA', (CW * 4, CHH * len(L)))
    for i, n in enumerate(L):
        for t in range(4): S.paste(um(n, t), (t * CW, i * CHH))
    if 'prev' in sys.argv: b = Image.new('RGBA', (CW * 12, CHH * 3), (74, 80, 74, 255)); [b.alpha_composite(S.crop((0, i * CHH, CW * 4, (i + 1) * CHH)), ((i % 3) * CW * 4, i // 3 * CHH)) for i in range(len(L))]; b.save(sys.argv[1] + '/armas.png')
    S.save(sys.argv[1] + '/armas57.webp', 'WEBP', quality=90, alpha_quality=95, method=6); json.dump(dict(w=CW, h=CHH, foot=FO, L=L, mao={n: A_[n][1] for n in L}, alt={n: A_[n][2] for n in L}), open(sys.argv[1] + '/armas57.json', 'w')); print(os.path.getsize(sys.argv[1] + '/armas57.webp') // 1024, 'KB')
