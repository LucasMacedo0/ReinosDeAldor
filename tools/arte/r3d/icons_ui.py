"""Ícones de habilidades e da interface (arte original de Reinos de Aldor)."""
import math, numpy as np
from core import rot_x, rot_y, rot_z, look_axis
from icons3d import v, nrm, R
D = {}
def reg(name, extra=None):
    def deco(fn): D[name] = (fn, extra); return fn
    return deco
Z = v(0, 0, 1)

# ------------------------------------------------------------------ peças
def star(sc, g, c, Ro=11, ri=4.6, n=5, rot=0.0, depth=2.0):
    for k in range(n):
        a = rot + math.pi / 2 + k * 2 * math.pi / n; d = v(math.cos(a), math.sin(a), 0)
        sc.pcone(g, c, c + d * Ro, ri, .2)
    sc.sphere(g, c, ri * .95)
def spark(sc, g, c, s=4.0):
    for d in (v(1, 0, 0), v(0, 1, 0)):
        sc.pcone(g, c, c + d * s, s * .3, .05); sc.pcone(g, c, c - d * s, s * .3, .05)
def bolt(sc, g, pts, r=1.6):
    for i in range(len(pts) - 1): sc.cone(g, v(*pts[i]), v(*pts[i + 1]), r * (1 - i * .08), r * (1 - (i + 1) * .08))
def flames(sc, c, s=1.0, g1='g_orange', g2='g_yellow', n=3):
    for i in range(n):
        x = (i - (n - 1) / 2) * 4.4 * s; h = (14 - abs(i - (n - 1) / 2) * 4) * s
        sc.pcone(g1, c + v(x, 0, 0), c + v(x * 1.2, h, 0), 4.0 * s, .2)
    sc.pcone(g2, c + v(0, 0, 1.6), c + v(0, 9 * s, 1.6), 3.0 * s, .2)
def orb(sc, g, c, r=6.0, hl=True):
    sc.sphere(g, c, r)
    if hl: sc.sphere('g_white', c + v(-r * .35, r * .35, r * .75), r * .22)
def sword(sc, a, tip, g='steel', guard='gold', grip='leather', w=1.9):
    d = nrm(tip - a); A = look_axis(d); L = np.linalg.norm(tip - a) - 3
    sc.box(g, a + d * L / 2, (w, L / 2, .7), rr=.3, M=A @ rot_y(R(30))); sc.cone(g, a + d * L, tip, w * .95, .1)
    side = nrm(np.cross(d, Z)); sc.box(guard, a, (1.0, 4.4, 1.0), rr=.4, M=look_axis(side)); sc.cone(grip, a - d * .6, a - d * 4.6, 1.1, 1.0); sc.sphere(guard, a - d * 5.6, 1.5)
def shield(sc, c, r=10, g='steel', rim='gold', boss='gold', h=1.25):
    Q = rot_x(R(90)); sc.ell(g, c, (r, r * h, 1.6), M=Q if False else np.eye(3)); sc.torus(rim, c + v(0, 0, .6), r * .96, .9, M=rot_x(R(90)) @ np.diag([1, 1, 1]) if False else rot_x(R(90)))
    if boss: sc.sphere(boss, c + v(0, 0, 1.4), r * .28)
def kite(sc, c, s=1.0, g='steel', rim='gold', emb=None):
    sc.box(g, c + v(0, 4 * s, 0), (9.6 * s, 4.6 * s, 1.4), rr=1.6 * s); sc.pcone(g, c + v(0, 1 * s, 0), c + v(0, -12 * s, 0), 9.6 * s, .4)
    sc.box(rim, c + v(0, 8.8 * s, .8), (9.8 * s, .9 * s, .8), rr=.4)
    if emb: sc.box(emb, c + v(0, 1 * s, 1.6), (1.2 * s, 7 * s, .5), rr=.3); sc.box(emb, c + v(0, 3.4 * s, 1.6), (4.6 * s, 1.2 * s, .5), rr=.3)
def skull(sc, c, s=1.0, g='bone', eye='dark'):
    sc.ell(g, c + v(0, 1.6 * s, 0), (8 * s, 7.6 * s, 7 * s), k=1); sc.ell(g, c + v(0, -4.4 * s, 1.4 * s), (5 * s, 3.6 * s, 4.4 * s))
    for x in (-3.2, 3.2): sc.ell(eye, c + v(x * s, 1 * s, 5.8 * s), (2.1 * s, 2.3 * s, 1.2 * s))
    sc.ell(eye, c + v(0, -1.6 * s, 6.4 * s), (.9 * s, 1.2 * s, .8 * s))
    for i in range(4): sc.box(eye, c + v((-2.1 + i * 1.4) * s, -5.2 * s, 5.4 * s), (.25 * s, .9 * s, .4), rr=.05)
def heart(sc, g, c, s=1.0):
    for x in (-1, 1): sc.sphere(g, c + v(x * 4.2 * s, 2.6 * s, 0), 5.4 * s)
    sc.pcone(g, c + v(0, 1.2 * s, 0), c + v(0, -10 * s, 0), 8.2 * s, .3)
def leaf(sc, g, c, d, L=12, w=4.4, vein='leaf2'):
    d = nrm(d); A = look_axis(d); sc.ell(g, c + d * L / 2, (w, L / 2, 1.0), M=A, k=.3)
    sc.cone(vein, c, c + d * L * .95, .45, .2)
def moon(sc, g, c, r=10, cut=(5.6, 3.0)):
    sc.sphere(g, c, r); sc.sphere(g, c + v(cut[0], cut[1], .5), r * .88, sub=1)
def sun(sc, c, r=6, n=10, g='g_yellow', ray='g_orange', L=6):
    sc.sphere(g, c, r)
    for k in range(n): a = k * 2 * math.pi / n; d = v(math.cos(a), math.sin(a), 0); sc.pcone(ray, c + d * (r - .5), c + d * (r + L), 1.8, .1)
def arrow(sc, a, b, head='steel', fl='red', shaft='wood', r=.7):
    d = nrm(b - a); sc.cone(shaft, a, b - d * 3, r, r); sc.pcone(head, b - d * 4, b + d * .6, r * 2.6, .05)
    side = nrm(np.cross(d, Z))
    for s_ in (-1, 1): sc.ell(fl, a + d * 2 + side * s_ * 1.2, (.5, 2.4, 1.6), M=look_axis(d))
def wing(sc, g, c, side, s=1.0, g2=None, n=5):
    for i in range(n):
        a = R(5 + i * 20); d = v(side * math.cos(a), math.sin(a) * .9 + .25, 0); L = (14 - i * 1.6) * s
        sc.ell(g if i % 2 == 0 else (g2 or g), c + d * L * .5, (L * .5, 1.7 * s, 1.0), M=look_axis(d))
def swirl(sc, g, c, R0=10, turns=1.6, n=20, r0=2.6):
    for i in range(n):
        t = i / (n - 1); a = t * turns * 2 * math.pi; rr = R0 * (1 - t * .85)
        sc.sphere(g, c + v(math.cos(a) * rr, math.sin(a) * rr, 0), r0 * (1 - t * .55))
def drop(sc, g, c, s=1.0):
    sc.sphere(g, c, 6 * s); sc.pcone(g, c + v(0, 2 * s, 0), c + v(0, 12 * s, 0), 5.2 * s, .2); sc.sphere('g_white', c + v(-2 * s, 1.6 * s, 4.6 * s), 1.4 * s)
def coins(sc, c, n=4, g='gold'):
    for i in range(n): sc.cyl(g, c + v((i % 2) * .6, i * 2.6, 0), 7.4, 1.0, rr=.4, M=rot_x(R(-20)))
    sc.cyl(g, c + v(7, 1, 3), 6.6, 1.0, rr=.4, M=rot_x(R(80)) @ rot_z(R(20))); sc.box('dark', c + v(7, 1, 4.2), (2.6, .6, .5), rr=.1, M=rot_z(R(20)))
def wolf_head(sc, c, g='fur', s=1.0, eye='g_yellow'):
    sc.ell(g, c, (7.4 * s, 7 * s, 6.4 * s), k=1); sc.cone(g, c + v(0, -2 * s, 3 * s), c + v(0, -4 * s, 9 * s), 4 * s, 2.2 * s); sc.sphere('black', c + v(0, -3.6 * s, 10.4 * s), 1.4 * s)
    for x in (-1, 1): sc.pcone(g, c + v(x * 4 * s, 4 * s, -1 * s), c + v(x * 6 * s, 12 * s, -2 * s), 2.6 * s, .2); sc.ell(eye, c + v(x * 3 * s, 1.4 * s, 5.2 * s), (1.2 * s, .8 * s, .6))
def tree(sc, c, g='leaf', s=1.0):
    sc.cone('wood', c + v(0, -12 * s, 0), c + v(0, 0, 0), 2.4 * s, 1.8 * s)
    for i, (x, y, r) in enumerate(((0, 4, 7), (-5, 1, 5), (5, 1, 5), (-3, 8, 4.6), (3.6, 7.4, 4.4))): sc.sphere(g if i % 2 == 0 else 'leaf2', c + v(x * s, y * s, 0), r * s)
def pick(sc, c):
    sc.cone('wood', c + v(-8, -10, 0), c + v(6, 8, 0), 1.1, 1.1)
    pts = [c + v(-6 + i * 2, 10.5 - (i - 4) ** 2 * .45, 0) + v(2, -1, 0) for i in range(9)]
    for i in range(8): sc.cone('steel', pts[i], pts[i + 1], 1.4 - abs(i - 4) * .2 + .2, 1.4 - abs(i - 3) * .2 + .2)
def bottle_simple(sc, c, liq):
    sc.sphere(liq, c, 7); sc.cone('glass', c + v(0, 5, 0), c + v(0, 11, 0), 2.6, 2.2); sc.cyl('cork', c + v(0, 12, 0), 2.4, 1.4, rr=.5)

# ------------------------------------------------------------------ guerreiro
@reg('enrage')
def _(sc):
    sc.ell('red', v(0, -1, 0), (9, 9, 6), k=1)
    for x in (-1, 1): sc.pcone('dark', v(x * 3.4, 2.4, 5), v(x * 6.6, 4.6, 5), 1.0, .2); sc.ell('g_yellow', v(x * 3.6, .8, 5.4), (1.6, .8, .5), M=rot_z(R(-x * 20)))
    sc.box('dark', v(0, -5, 5.4), (4, 1.2, .6), rr=.3)
    flames(sc, v(0, 6, -2), .9, 'g_orange', 'g_red', 4)
@reg('crossed-sabres')
def _(sc): sword(sc, v(-7, -7, 0), v(11, 11, 0)); sword(sc, v(7, -7, 1.5), v(-11, 11, 1.5), 'silver')
@reg('crossed-swords')
def _(sc): sword(sc, v(-7, -7, 0), v(11, 11, 0), 'silver'); sword(sc, v(7, -7, 1.5), v(-11, 11, 1.5))
@reg('sword-spin')
def _(sc):
    sword(sc, v(-4, -4, 1), v(10, 10, 1)); swirl(sc, 'g_cyan', v(0, 0, -1), 13, .9, 22, 1.3)
@reg('charging-bull')
def _(sc):
    sc.ell('brown', v(0, 0, 0), (9, 7.4, 7), k=1); sc.ell('cream', v(0, -4, 4.6), (5, 3.4, 3))
    for x in (-1, 1): sc.cone('cream', v(x * 6, 4, 0), v(x * 12, 9, -1), 2.2, .5); sc.sphere('g_red', v(x * 3.4, 1.4, 5.6), 1.2); sc.sphere('black', v(x * 1.6, -4.4, 7.4), .9)
    for i in range(3): sc.box('g_white', v(-14 + i * 2, -6 + i * 5, -2), (3, .5, .5), rr=.2)
@reg('bloody-sword')
def _(sc):
    sword(sc, v(-8, -8, 0), v(11, 11, 0))
    for i, (x, y) in enumerate(((2, 2), (5, 5), (7.6, 8))): sc.sphere('red', v(x + .6, y - .6, 1.2), 1.2 - i * .2)
    drop(sc, 'red', v(6, -7, 1), .45); drop(sc, 'red', v(10, -2, 1), .35)
@reg('shouting')
def _(sc):
    c = v(-4, 0, 0); sc.sphere('skin', c, 7.4); sc.ell('steel', c + v(0, 3, -.5), (7.8, 5.4, 7.8)); sc.box('steel', c + v(0, -4, 0), (9, 3, 9), sub=1)
    sc.torus('gold', c + v(0, 2.6, 0), 7.6, .7); sc.ell('dark', c + v(2.6, -2.6, 5.4), (2.6, 3.0, 1.4)); sc.ell('g_red', c + v(2.4, 1.2, 6.2), (1.2, .7, .5))
    for i in range(3):
        rr = 7 + i * 3.6; pts = [c + v(2, -1, 0) + v(math.cos(a) * rr, math.sin(a) * rr, 1) for a in np.linspace(-.8, .8, 6)]
        for j in range(5): sc.cone('g_yellow', pts[j], pts[j + 1], .9, .9)
@reg('decapitation')
def _(sc):
    c = v(0, 0, 0); sc.cone('wood', v(-10, -11, 0), v(8, 10, 0), 1.1, 1.1)
    sc.ell('steel', v(4, 10, 0), (7, 5, 1.0), M=rot_z(R(-40)), k=.5); sc.ell('steel', v(6, 6, 0), (5, 3, 1.0), M=rot_z(R(30)), sub=1)
    drop(sc, 'red', v(-6, 4, 2), .5)
@reg('earth-crack')
def _(sc):
    for s_ in (-1, 1): sc.box('stone' if s_ < 0 else 'stone2', v(s_ * 7, -6, 0), (7, 4, 6), rr=1.6, M=rot_z(R(s_ * -16)))
    bolt(sc, 'g_orange', [(0, 2, 3), (1.6, -3, 3.4), (-1.2, -6, 3.6), (1, -11, 3)], 1.3); sc.pcone('g_orange', v(0, -4, 0), v(0, 8, 0), 3.4, .2)
    for i, (x, y, r) in enumerate(((-8, 7, 2.4), (-3, 11, 1.8), (5, 9, 2.2), (9, 4, 1.6), (1, 14, 1.4))): sc.box('stone' if i % 2 else 'stone2', v(x, y, 2), (r, r * .8, r), rr=r * .4, M=rot_z(i))
@reg('bleeding-heart')
def _(sc): heart(sc, 'red', v(0, 2, 0)); drop(sc, 'red', v(0, -12, 2), .4); sc.sphere('g_white', v(-4, 5, 4.6), 1.4)
@reg('muscle-up')
def _(sc):
    for k in range(10): a = k * 2 * math.pi / 10; sc.pcone('g_orange' if k % 2 else 'g_yellow', v(0, 0, -3), v(math.cos(a) * 15, math.sin(a) * 15, -3), 2.2, .1)
    sc.box('gold', v(0, 2, 0), (7.4, 6.4, 5.6), rr=2.8); sc.cone('gold', v(0, -3, 0), v(0, -12, 0), 4.6, 4.2)
    for i in range(4): sc.box('gold', v(-5.2 + i * 3.45, 6.8, 3.4), (1.5, 2.1, 1.9), rr=1)
    sc.ell('gold', v(-7.6, 0, 2), (2.2, 3.8, 2.2), M=rot_z(R(30))); [sc.torus('brass', v(0, -6 - i * 2.4, 0), 4.8, .5) for i in range(2)]
@reg('fist')
def _(sc):
    sc.box('skin', v(0, 2, 0), (8, 7, 6), rr=3); sc.cone('skin', v(0, -4, 0), v(0, -13, 0), 5, 4.4)
    for i in range(4): sc.box('skin2' if False else 'skin', v(-5.6 + i * 3.7, 7, 3.4), (1.6, 2.2, 2), rr=1)
    sc.ell('skin', v(-8, 0, 2), (2.4, 4, 2.4), M=rot_z(R(30)))
@reg('mailed-fist')
def _(sc):
    sc.box('steel', v(0, 2, 0), (8, 7, 6), rr=3); sc.cone('iron', v(0, -4, 0), v(0, -13, 0), 5.4, 4.8)
    for i in range(4): sc.box('silver', v(-5.6 + i * 3.7, 7, 3.4), (1.6, 2.2, 2), rr=1)
    for i in range(3): sc.torus('gold', v(0, -6 - i * 2.4, 0), 5.2, .5)
@reg('strong')
def _(sc): D['muscle-up'][0](sc); sc.box('gold', v(9, -8, 2), (4, 1, 1), rr=.4)
@reg('broadsword')
def _(sc): sword(sc, v(-6, -6, 0), v(12, 12, 0), w=2.4)
@reg('energy-sword')
def _(sc): sword(sc, v(-6, -6, 0), v(12, 12, 0), g='g_cyan', w=2.2); [spark(sc, 'g_white', v(x, y, 2), 3) for x, y in ((-8, 8), (9, -5))]
@reg('winged-sword')
def _(sc): sword(sc, v(0, -9, 1), v(0, 13, 1), w=2); wing(sc, 'white', v(-2, -5, 0), -1, .8, 'cream'); wing(sc, 'white', v(2, -5, 0), 1, .8, 'cream')
@reg('sword-wound')
def _(sc):
    sc.ell('skin', v(0, 0, -1), (12, 10, 4)); sc.box('red', v(0, 0, 3), (11, 1.2, .8), rr=.4, M=rot_z(R(30)))
    for i in range(3): drop(sc, 'red', v(-4 + i * 4, -5 - i, 3.4), .3)
@reg('swords-emblem')
def _(sc): shield(sc, v(0, 0, -2), 11, 'blue', 'gold', None); sword(sc, v(-6, -6, 1), v(9, 9, 1)); sword(sc, v(6, -6, 2.4), v(-9, 9, 2.4), 'silver')

# ------------------------------------------------------------------ mago
@reg('fire-wave')
def _(sc):
    for i in range(4): flames(sc, v(-9 + i * 6, -10 + i * 1.6, -i), .55 + i * .12, 'g_orange', 'g_yellow', 2)
    sc.ell('g_red', v(0, -11, -2), (14, 2, 3))
@reg('fire')
def _(sc): flames(sc, v(0, -11, 0), 1.25, 'g_orange', 'g_yellow', 3); sc.ell('g_red', v(0, -11, 0), (8, 2, 4))
@reg('flame')
def _(sc): sc.pcone('g_orange', v(0, -10, 0), v(1, 13, 0), 8, .2); sc.pcone('g_yellow', v(0, -9, 2), v(0, 4, 2), 5, .2); sc.sphere('g_white', v(0, -6, 3), 2.4)
@reg('fireball')
def _(sc):
    for i in range(5): sc.pcone('g_orange' if i % 2 else 'g_red', v(3, 3, 0), v(-11 + i * 1.5, -6 - i * 1.4 + 3, -1), 5 - i * .5, .2)
    orb(sc, 'g_orange', v(4, 4, 1), 7); sc.sphere('g_yellow', v(4.6, 4.6, 4), 3.6)
@reg('ice-bolt')
def _(sc):
    d = nrm(v(1, 1, 0)); sc.pcone('g_ice', v(-3, -3, 0), v(11, 11, 0), 4, .1); sc.pcone('g_ice', v(-3, -3, 0), v(-12, -12, 0), 4, .3)
    for i in range(4): sc.ell('g_white', v(-10 + i * 2.4, -4 - i * 2.4, 1), (1, 1, 1))
@reg('snowflake-1')
def _(sc):
    for k in range(6):
        a = k * math.pi / 3; d = v(math.cos(a), math.sin(a), 0); sc.cone('g_ice', v(0, 0, 0), d * 13, 1.3, .8)
        for s_ in (-1, 1): sc.cone('g_ice', d * 7, d * 7 + rot_z(s_ * .8) @ d * 4.4, .8, .4)
    sc.sphere('g_white', v(0, 0, 1), 2.6)
@reg('snowflake-2')
def _(sc): D['snowflake-1'][0](sc); sc.sphere('g_ice', v(0, 0, 0), 4.4)
@reg('frozen-orb')
def _(sc):
    orb(sc, 'g_ice', v(0, 0, 0), 8)
    for k in range(8): a = k * math.pi / 4; sc.pcone('ice', v(math.cos(a) * 6, math.sin(a) * 6, 0), v(math.cos(a) * 14, math.sin(a) * 14, 0), 2.2, .1)
@reg('frozen-block')
def _(sc): sc.box('ice', v(0, -1, 0), (10, 10, 8), rr=1.6, M=rot_y(R(30)) @ rot_x(R(15))); sc.box('g_white', v(-4, 4, 7), (1.4, 4, .6), rr=.3, M=rot_z(R(20)))
@reg('orb-wand')
def _(sc):
    sc.cone('wood', v(-10, -12, 0), v(4, 4, 0), 1.2, 1.4); orb(sc, 'g_purple', v(7, 7, 0), 5)
    for k in range(3): a = k * 2.1 + .5; sc.cone('gold', v(4, 4, 0), v(7, 7, 0) + v(math.cos(a) * 5, math.sin(a) * 5, 2), .7, .3)
@reg('magic-swirl')
def _(sc): swirl(sc, 'g_purple', v(0, 0, 0), 13, 1.8, 26, 2.8); sc.sphere('g_white', v(0, 0, 2), 2)
@reg('meteor-impact')
def _(sc):
    for i in range(5): sc.pcone('g_orange' if i % 2 else 'g_yellow', v(2, 0, 0), v(12 - i, 14 - i * .4, -1), 4.6 - i * .5, .3)
    sc.sphere('brown', v(0, -2, 1), 6); sc.sphere('g_red', v(-1.4, -3.4, 4), 3)
    sc.ell('g_orange', v(-2, -12, 0), (12, 2.4, 4))
@reg('lightning-arc')
def _(sc): bolt(sc, 'g_yellow', [(-4, 14, 0), (3, 4, 0), (-3, 2, 0), (5, -8, 0), (-1, -6, 0), (4, -14, 0)], 2.0); bolt(sc, 'g_white', [(-4, 14, 1), (3, 4, 1), (-3, 2, 1), (5, -8, 1)], .7)
@reg('lightning-storm')
def _(sc):
    for i, x in enumerate((-8, 0, 8)): sc.ell('stone2', v(x, 9, -2), (7, 5, 4))
    bolt(sc, 'g_yellow', [(-4, 6, 2), (0, 0, 2), (-3, -2, 2), (2, -12, 2)], 1.4); bolt(sc, 'g_yellow', [(6, 6, 2), (9, 0, 2), (6, -2, 2), (9, -9, 2)], 1.0)
@reg('laser-burst')
def _(sc):
    for k in range(10): a = k * 2 * math.pi / 10; sc.pcone('g_purple' if k % 2 else 'g_cyan', v(0, 0, 0), v(math.cos(a) * 14, math.sin(a) * 14, 0), 2.4, .1)
    orb(sc, 'g_white', v(0, 0, 1), 4.4, hl=False)
@reg('comet-spark')
def _(sc):
    for i in range(6): sc.pcone('g_cyan' if i % 2 else 'g_purple', v(5, 5, 0), v(-12 + i * 1.2, -12 + i * 2, -1), 5 - i * .5, .2)
    orb(sc, 'g_white', v(6, 6, 1), 5); [spark(sc, 'g_white', v(x, y, 2), 2.4) for x, y in ((-6, 9), (10, -6))]
@reg('magic-portal')
def _(sc):
    sc.torus('g_purple', v(0, 0, 0), 10, 2.2, M=rot_x(R(90))); sc.cyl('dark', v(0, 0, -.5), 8.6, .5, rr=.2, M=rot_x(R(90))); swirl(sc, 'g_cyan', v(0, 0, 1), 7, 1.5, 16, 1.4)
@reg('crystal-ball')
def _(sc):
    sc.cyl('gold', v(0, -10, 0), 7, 2.2, rr=.8); sc.cone('gold', v(0, -8, 0), v(0, -5, 0), 4, 3); orb(sc, 'g_cyan', v(0, 2, 0), 9)
    swirl(sc, 'g_purple', v(0, 2, 3), 5, 1.2, 10, 1.2)
@reg('spell-book')
def _(sc):
    sc.box('purple', v(0, 0, 0), (9, 11, 2.6), rr=1, M=rot_y(R(-20))); sc.box('paper', v(1.4, 0, -.2), (8.4, 10.4, 2.3), rr=.6, M=rot_y(R(-20)))
    sc.box('purple', v(0, 0, 0), (9, 11, 2.6), rr=1, M=rot_y(R(-20)), sub=1) if False else None
    sc.box('gold', v(-.4, 0, 2.6), (6, 8, .4), rr=.4, M=rot_y(R(-20))); star(sc, 'g_yellow', v(-.6, 0, 3.6), 4.4, 1.8, 5, 0)
@reg('overmind')
def _(sc):
    sc.ell('pink', v(0, 2, 0), (10, 8.4, 7), k=1)
    for i in range(4): sc.torus('purple', v(0, 2, 0), 9 - i * 1.4, .45, M=rot_y(R(i * 45)) @ rot_x(R(70)))
    sc.ell('g_purple', v(0, 0, 0), (14, 12, 1))
@reg('tornado')
def _(sc):
    for i in range(7): y = -12 + i * 4; sc.torus('g_ice' if i % 2 else 'white', v(math.sin(i) * 1.6, y, 0), 2 + i * 1.5, .9, M=rot_x(R(-10)))
@reg('lava')
def _(sc):
    sc.ell('dark', v(0, -3, 0), (13, 6, 8)); sc.ell('g_orange', v(0, -1.6, 2), (10, 3, 5))
    for i in range(3): sc.sphere('g_yellow', v(-5 + i * 5, 2 + (i % 2) * 3, 2), 1.6 - i * .2)
    sc.pcone('g_red', v(0, 0, 0), v(0, 12, 0), 3, .2)

# ------------------------------------------------------------------ arqueira
@reg('arrow-scope')
def _(sc):
    sc.torus('red', v(0, 0, 0), 10, 1.2, M=rot_x(R(90))); sc.torus('white', v(0, 0, 0), 6.4, 1.2, M=rot_x(R(90))); sc.sphere('red', v(0, 0, 0), 3)
    arrow(sc, v(-13, 13, 6), v(0, 0, 3))
@reg('crosshair')
def _(sc):
    sc.torus('red', v(0, 0, 0), 10, 1.0, M=rot_x(R(90)))
    for d in (v(1, 0, 0), v(0, 1, 0)): sc.cone('red', d * 4, d * 14, .9, .9); sc.cone('red', -d * 4, -d * 14, .9, .9)
    sc.sphere('red', v(0, 0, 0), 1.4)
@reg('striking-arrows')
def _(sc):
    for i in range(3): arrow(sc, v(-12 + i * 3, -6 + i * 6, i), v(11 + i * 1, -6 + i * 6, i), fl=['red', 'g_cyan', 'yellow'][i])
@reg('arrow-cluster')
def _(sc):
    for i in range(5): a = R(60 + i * 15); arrow(sc, v(-math.cos(a) * 12, -math.sin(a) * 12, i * .4), v(math.cos(a) * 10, math.sin(a) * 10, i * .4))
@reg('broadhead-arrow')
def _(sc): arrow(sc, v(-12, -12, 0), v(9, 9, 0), r=.9); sc.pcone('steel', v(6, 6, 0), v(13, 13, 0), 4.4, .05)
@reg('heavy-arrow')
def _(sc): arrow(sc, v(-12, -12, 0), v(11, 11, 0), 'iron', 'dark', 'wood2', 1.3)
@reg('flaming-arrow')
def _(sc): arrow(sc, v(-12, -12, 0), v(10, 10, 0)); [sc.pcone('g_orange', v(6 - i * 2.6, 6 - i * 2.6, 0), v(2 - i * 2.6, 11 - i * 2.6, 0), 2.6, .2) for i in range(3)]
@reg('wolf-howl')
def _(sc):
    moon(sc, 'g_yellow', v(5, 6, -3), 8)
    sc.ell('fur', v(-4, -6, 0), (5.4, 6, 4)); sc.cone('fur', v(-3, -2, 1), v(1, 7, 2), 3.2, 2.2); sc.cone('fur', v(1, 7, 2), v(5, 9.6, 2), 2.2, 1.0)
    sc.pcone('fur', v(-1, 7, 1), v(-2, 11, 0), 1.4, .2)
@reg('wolf-head')
def _(sc): wolf_head(sc, v(0, -1, 0), 'fur')
@reg('fox-head')
def _(sc): wolf_head(sc, v(0, -1, 0), 'orange', 1.0, 'g_green'); sc.ell('white', v(0, -4, 6), (3.4, 2, 2))
@reg('beast-eye')
def _(sc): sc.ell('g_yellow', v(0, 0, 0), (12, 7, 3), k=.6); sc.ell('black', v(0, 0, 2.4), (1.8, 6, 1.2)); sc.ell('fur', v(0, 6, 1), (13, 2.4, 2), M=rot_z(R(-8)))
@reg('paw')
def _(sc):
    sc.ell('brown', v(0, -3, 0), (6.4, 5.4, 2.6))
    for i, (x, y) in enumerate(((-6.6, 3.4), (-2.4, 7.4), (2.4, 7.4), (6.6, 3.4))): sc.ell('brown', v(x, y, 0), (2.4, 3, 2))
@reg('flaming-claw')
def _(sc):
    for i in range(3): sc.pcone('steel', v(-7 + i * 5, -10, 0), v(-4 + i * 6, 12, 0), 2.2, .1)
    flames(sc, v(0, -12, -2), 1.0, 'g_orange', 'g_red', 3)
@reg('eagle-emblem')
def _(sc):
    sc.ell('brown', v(0, -2, 0), (4, 7, 3)); sc.sphere('white', v(0, 6, 0), 3.6); sc.pcone('yellow', v(0, 5, 2.4), v(1.4, 3, 5.4), 1.4, .1)
    wing(sc, 'brown', v(-2, 0, -1), -1, 1.0, 'wood2'); wing(sc, 'brown', v(2, 0, -1), 1, 1.0, 'wood2'); sc.sphere('black', v(1.2, 6.6, 3), .7)
@reg('sprint')
def _(sc):
    sc.cone('leather', v(0, 8, 0), v(0, -4, 0), 4, 4); sc.ell('leather', v(4, -6, 0), (7, 3, 3.4)); sc.box('leather', v(0, -12, 0), (12, 3, 10), sub=1)
    for i in range(3): sc.box('g_white', v(-10, 4 - i * 4.6, -1), (3.6 - i * .6, .7, .5), rr=.3)
    wing(sc, 'white', v(-3, 6, -1), -1, .55)
@reg('falling-star')
def _(sc):
    for i in range(5): sc.pcone('g_yellow' if i % 2 else 'g_orange', v(4, 4, 0), v(-12 + i, -12 + i * 1.6, -1), 3.4 - i * .4, .2)
    star(sc, 'g_yellow', v(5, 5, 1), 8, 3.4)

# ------------------------------------------------------------------ guardião / sacerdotisa / natureza
@reg('checked-shield')
def _(sc): kite(sc, v(0, 1, 0), 1.0, 'steel', 'gold', 'blue')
@reg('round-shield')
def _(sc): shield(sc, v(0, 0, 0), 11, 'wood', 'iron', 'iron')
@reg('shield')
def _(sc): kite(sc, v(0, 1, 0), 1.0, 'blue', 'gold', 'gold')
@reg('shield-reflect')
def _(sc): kite(sc, v(-2, 0, 0), .9, 'silver', 'gold'); [sc.pcone('g_cyan', v(4, 4, 2), v(4 + math.cos(a) * 11, 4 + math.sin(a) * 11, 2), 1.4, .1) for a in (R(10), R(40), R(70))]
@reg('shield-bash')
def _(sc): kite(sc, v(-2, 0, 0), .9, 'steel', 'gold'); [sc.box('g_white', v(9 + i, 6 - i * 5, 1), (3, .6, .5), rr=.3) for i in range(3)]
@reg('winged-shield')
def _(sc): wing(sc, 'white', v(-3, 2, -2), -1, .9, 'cream'); wing(sc, 'white', v(3, 2, -2), 1, .9, 'cream'); kite(sc, v(0, 0, 1), .7, 'gold', 'white')
@reg('cracked-shield')
def _(sc): kite(sc, v(0, 1, 0), 1.0, 'steel', 'iron'); bolt(sc, 'dark', [(-2, 10, 2), (1, 4, 2.2), (-2, -1, 2.2), (2, -7, 2)], .7)
@reg('skull-shield')
def _(sc): kite(sc, v(0, 1, -1), 1.0, 'dark', 'purple'); skull(sc, v(0, 2, 2), .55)
@reg('sun-radiations')
def _(sc): sun(sc, v(0, 0, 0), 6.4, 12, L=7)
@reg('sun')
def _(sc): sun(sc, v(0, 0, 0), 7.4, 8, L=5.4)
@reg('sunbeams')
def _(sc):
    sun(sc, v(0, 8, -2), 5, 8, L=3)
    for x in (-7, 0, 7): sc.pcone('g_yellow', v(x * .3, 4, 0), v(x, -13, 0), 1.2, 3.4)
@reg('sunrise')
def _(sc): sun(sc, v(0, -4, 0), 7, 9, L=5); sc.box('dark', v(0, -12, 2), (16, 6, 6), rr=1)
@reg('holy-symbol')
def _(sc):
    sc.box('gold', v(0, 0, 0), (2.2, 12, 1.4), rr=.6); sc.box('gold', v(0, 4, 0), (8, 2.2, 1.4), rr=.6); sc.torus('g_yellow', v(0, 4, -1), 6.4, .8, M=rot_x(R(90)))
@reg('ankh')
def _(sc): sc.torus('gold', v(0, 6, 0), 4.6, 1.6, M=rot_x(R(90))); sc.box('gold', v(0, -5, 0), (2, 8, 1.4), rr=.6); sc.box('gold', v(0, 0, 0), (8, 1.8, 1.4), rr=.6)
@reg('thorn-helix')
def _(sc):
    pts = [v(math.cos(t * 4) * 5, -12 + t * 24 / (2 * math.pi) * 1, math.sin(t * 4) * 3) for t in np.linspace(0, 2 * math.pi, 16)]
    for i in range(15): sc.cone('leaf2', pts[i], pts[i + 1], 1.3, 1.3)
    for i in range(0, 15, 2): sc.pcone('green', pts[i], pts[i] + nrm(v(math.cos(i), .3, 1)) * 3.6, 1.0, .1)
@reg('winged-shield-2')
def _(sc): pass
@reg('healing')
def _(sc): sc.box('g_green', v(0, 0, 0), (3, 10, 2), rr=1); sc.box('g_green', v(0, 0, 0), (10, 3, 2), rr=1); [spark(sc, 'g_white', v(x, y, 2), 2.6) for x, y in ((-9, 9), (9, -8), (10, 9))]
@reg('heart-plus')
def _(sc): heart(sc, 'red', v(0, 1, 0)); sc.box('white', v(0, 1, 6), (1.4, 4.4, .8), rr=.3); sc.box('white', v(0, 1, 6), (4.4, 1.4, .8), rr=.3)
@reg('angel-wings')
def _(sc): wing(sc, 'white', v(-1.5, -2, 0), -1, 1.0, 'cream'); wing(sc, 'white', v(1.5, -2, 0), 1, 1.0, 'cream')
@reg('angel-outfit')
def _(sc):
    wing(sc, 'white', v(-2, 0, -2), -1, .8, 'cream'); wing(sc, 'white', v(2, 0, -2), 1, .8, 'cream')
    sc.cone('white', v(0, 4, 0), v(0, -12, 0), 3, 7); sc.sphere('skin', v(0, 7, 0), 3.4); sc.torus('g_yellow', v(0, 12, 0), 3, .6, M=rot_x(R(-20)))
@reg('moon')
def _(sc): moon(sc, 'g_white', v(0, 0, 0), 11); spark(sc, 'g_white', v(8, 9, 2), 2.6)
@reg('moon-orbit')
def _(sc): moon(sc, 'g_ice', v(0, 0, 0), 8); sc.torus('g_purple', v(0, 0, 0), 12.6, .7, M=rot_x(R(70)))
@reg('eclipse')
def _(sc): sc.sphere('dark', v(0, 0, 2), 9); [sc.pcone('g_orange', v(math.cos(a) * 8, math.sin(a) * 8, 0), v(math.cos(a) * 14, math.sin(a) * 14, 0), 2, .1) for a in np.linspace(0, 6, 12)]; sc.torus('g_yellow', v(0, 0, 0), 9.4, .8, M=rot_x(R(90)))
@reg('vine-leaf')
def _(sc): leaf(sc, 'green', v(-8, -10, 0), v(.7, 1, 0), 22, 6.4)
@reg('oak-leaf')
def _(sc):
    leaf(sc, 'leaf', v(-6, -12, 0), v(.4, 1, 0), 24, 6)
    for i in range(3): sc.sphere('leaf', v(-6 + .4 * (6 + i * 5) * 1.1 + 4.4, -12 + (6 + i * 5), 0), 2.6); sc.sphere('leaf', v(-6 + .4 * (6 + i * 5) * 1.1 - 4, -12 + (6 + i * 5) + 1, 0), 2.6)
@reg('leaf-swirl')
def _(sc):
    for i in range(5): a = i * 1.256; leaf(sc, 'leaf' if i % 2 else 'green', v(math.cos(a) * 3, math.sin(a) * 3, 0), v(math.cos(a + .9), math.sin(a + .9), 0), 10, 3.4)
@reg('star-swirl')
def _(sc): swirl(sc, 'g_yellow', v(0, 0, 0), 12, 1.4, 18, 2); star(sc, 'g_white', v(0, 0, 2), 6, 2.4)
@reg('sparkles')
def _(sc): [spark(sc, 'g_yellow' if i % 2 else 'g_white', v(x, y, 0), s) for i, (x, y, s) in enumerate(((0, 0, 9), (-9, 8, 4.4), (9, -7, 5), (8, 9, 3)))]
@reg('plants-and-animals')
def _(sc): tree(sc, v(0, 0, 0), 'leaf', 1.0); sc.ell('brown', v(8, -10, 4), (3, 2.4, 2))
@reg('rose')
def _(sc):
    sc.cone('leaf2', v(0, -13, 0), v(0, 0, 0), .9, .9); leaf(sc, 'leaf', v(0, -7, 0), v(1, .6, 0), 7, 2.6)
    for i in range(6): a = i * 1.05; sc.ell('red', v(math.cos(a) * 3, 4 + math.sin(a) * 2.4, 0), (3.4, 3.8, 3), M=rot_z(a))
    sc.sphere('red', v(0, 5, 1.6), 3)
@reg('triple-yin')
def _(sc):
    for k in range(3): a = k * 2.094; sc.sphere(['g_green', 'g_yellow', 'g_cyan'][k], v(math.cos(a) * 5, math.sin(a) * 5, 0), 5)
    sc.sphere('g_white', v(0, 0, 3), 2.4)
@reg('olive')
def _(sc): sc.cone('wood', v(-10, -10, 0), v(10, 10, 0), .7, .5); [leaf(sc, 'leaf2', v(-8 + i * 4, -8 + i * 4, 0), v((-1) ** i, 1, 0), 6, 2) for i in range(5)]; [sc.ell('purple', v(-4 + i * 6, -2 + i * 6, 2), (1.8, 2.4, 1.8)) for i in range(2)]

# ------------------------------------------------------------------ necromante
@reg('skeleton')
def _(sc): skull(sc, v(0, 3, 0), .85); [sc.torus('bone', v(0, -8 - i * 2.2, 0), 5 - i * .4, .7) for i in range(3)]
@reg('death-skull')
def _(sc): skull(sc, v(0, 1, 0), 1.15, eye='g_red')
@reg('skull-crack')
def _(sc): skull(sc, v(0, 1, 0), 1.1); bolt(sc, 'dark', [(2, 10, 6), (4, 6, 7.4), (2, 3, 8)], .5)
@reg('skull-crossed-bones')
def _(sc):
    for s_ in (-1, 1): sc.cone('bone', v(-11 * s_, -11, -2), v(11 * s_, 9, -2), 1.4, 1.4); sc.sphere('bone', v(-11 * s_, -11, -2), 2); sc.sphere('bone', v(11 * s_, 9, -2), 2)
    skull(sc, v(0, 1, 2), .8)
@reg('biohazard')
def _(sc):
    for k in range(3): a = k * 2.094 + math.pi / 2; sc.torus('g_green', v(math.cos(a) * 5.4, math.sin(a) * 5.4, 0), 5, 1.4, M=rot_x(R(90)))
    sc.torus('g_green', v(0, 0, 1), 3, 1.0, M=rot_x(R(90)))
@reg('poison-gas')
def _(sc): [sc.sphere('g_green' if i % 2 else 'green', v(x, y, z), r) for i, (x, y, z, r) in enumerate(((-5, -3, 0, 6), (4, -4, 1, 6.4), (0, 4, -1, 6.6), (-7, 6, 2, 3.6), (8, 5, 2, 3.4)))]; skull(sc, v(0, -1, 6), .4)
@reg('heart-drop')
def _(sc): heart(sc, 'red', v(-1, 3, 0), .9); drop(sc, 'g_red', v(7, -9, 3), .45)
@reg('blood')
def _(sc): drop(sc, 'red', v(0, -4, 0), 1.25)
@reg('bone-knife')
def _(sc): sc.pcone('bone', v(-2, -2, 0), v(12, 12, 0), 3, .1); sc.cone('dark', v(-2, -2, 0), v(-10, -10, 0), 1.4, 1.4); sc.sphere('bone', v(-11, -11, 0), 2.2); sc.box('bone', v(-2, -2, 0), (1.2, 4, 1.2), rr=.4, M=look_axis(v(-1, 1, 0)))
@reg('raise-skeleton')
def _(sc):
    sc.ell('soil', v(0, -10, 0), (14, 3.4, 6)); skull(sc, v(0, 1, 0), .62)
    for s_ in (-1, 1): sc.cone('bone', v(s_ * 5, -7, 1), v(s_ * 9, 4, 2), 1.0, .8); [sc.cone('bone', v(s_ * 9, 4, 2), v(s_ * 9 + s_ * i, 7.4, 2), .5, .4) for i in (-1.2, 0, 1.2)]
@reg('explosion-rays')
def _(sc):
    for k in range(12): a = k * 2 * math.pi / 12; sc.pcone('g_orange' if k % 2 else 'g_red', v(0, 0, 0), v(math.cos(a) * (14 if k % 2 else 10), math.sin(a) * (14 if k % 2 else 10), 0), 3, .1)
    orb(sc, 'g_yellow', v(0, 0, 1), 5, hl=False)
@reg('vampire-dracula')
def _(sc):
    sc.ell('skin', v(0, 0, 0), (7, 8.4, 6.4), k=1); sc.ell('black', v(0, 5, -1), (7.6, 4.4, 6.6))
    sc.pcone('black', v(0, 6, 5.4), v(0, 2, 6.4), 2, .1)
    for s_ in (-1, 1): sc.ell('g_red', v(s_ * 2.6, -.4, 5.6), (1.2, .7, .5)); sc.pcone('white', v(s_ * .9, -4.4, 5.6), v(s_ * .9, -6.4, 5.4), .6, .05); sc.pcone('red', v(s_ * 6, -3, -2), v(s_ * 12, 8, -3), 4, .5)
@reg('ghost')
def _(sc): sc.ell('g_white', v(0, 2, 0), (8, 10, 6)); [sc.ell('dark', v(x, 4, 5.4), (1.6, 2.4, .8)) for x in (-3, 3)]

# ------------------------------------------------------------------ interface / lugares
@reg('goblin')
def _(sc):
    sc.ell('green', v(0, -1, 0), (8, 7.4, 7), k=1)
    for s_ in (-1, 1): sc.pcone('green', v(s_ * 6, 1, 0), v(s_ * 15, 4, -2), 3, .2); sc.sphere('g_yellow', v(s_ * 3, 1, 6), 1.4)
    sc.pcone('green', v(0, 0, 5.6), v(0, -2.4, 10), 1.6, .3); sc.box('dark', v(0, -5, 5.6), (3.4, .7, .5), rr=.2)
@reg('troll')
def _(sc):
    sc.ell('cyan', v(0, -1, 0), (9, 8.4, 7.4), k=1); sc.ell('cyan', v(0, -4, 4), (6.4, 4, 4))
    for s_ in (-1, 1): sc.pcone('white', v(s_ * 3, -6, 6.4), v(s_ * 3.6, -1.6, 7.4), 1.2, .2); sc.sphere('g_yellow', v(s_ * 3, 2, 6), 1.2)
    sc.ell('dark', v(0, 8, -1), (6, 2.4, 5))
@reg('crown')
def _(sc):
    sc.cyl('gold', v(0, -6, 0), 10, 2.4, rr=.6)
    for k in range(5): x = -8 + k * 4; sc.pcone('gold', v(x, -4, 0), v(x, 6 if k % 2 == 0 else 2, 0), 2.6, .3); sc.sphere('gold' if k % 2 else 'g_red', v(x, 7 if k % 2 == 0 else 3, 0), 1.3)
    for k in range(3): sc.sphere(['g_red', 'g_cyan', 'g_green'][k], v(-6 + k * 6, -6, 2.4), 1.4)
@reg('drop')
def _(sc): drop(sc, 'g_water', v(0, -4, 0), 1.25)
@reg('water-drop')
def _(sc): drop(sc, 'g_water', v(0, -4, 0), 1.25)
@reg('oak')
def _(sc): tree(sc, v(0, 2, 0), 'leaf', 1.15)
@reg('portal')
def _(sc):
    for x in (-8, 8): sc.box('stone', v(x, -3, 0), (2.6, 10, 2.6), rr=.6)
    sc.torus('stone', v(0, 6, 0), 8, 2.6, M=rot_x(R(90))); sc.box('stone', v(0, -2, 0), (12, 6, 3), sub=1) if False else None
    sc.box('g_purple', v(0, -3, -.5), (5.6, 9, .8), rr=.4); sc.cyl('g_purple', v(0, 6, -.5), 5.6, .8, rr=.3, M=rot_x(R(90)))
@reg('dungeon-gate')
def _(sc):
    sc.box('stone2', v(0, 0, -1), (13, 12, 2.6), rr=1); sc.box('dark', v(0, -2, 1.6), (7, 9, 1), rr=.4); sc.cyl('dark', v(0, 7, 1.6), 7, 1, rr=.3, M=rot_x(R(90)))
    for x in (-4.4, -1.4, 1.4, 4.4): sc.cone('iron', v(x, -11, 2.4), v(x, 11, 2.4), .6, .6)
    for y in (-4, 3): sc.box('iron', v(0, y, 2.6), (6.4, .6, .5), rr=.2)
    skull(sc, v(0, 10, 3), .32)
@reg('castle')
def _(sc):
    sc.box('stone', v(0, -4, 0), (11, 8, 5), rr=.8)
    for x in (-10, 10): sc.cyl('stone2', v(x, -2, 0), 3.6, 10, rr=.6); sc.pcone('red', v(x, 8, 0), v(x, 15, 0), 4.4, .2)
    sc.cyl('stonel', v(0, 4, -2), 4.6, 8, rr=.6); sc.pcone('blue', v(0, 12, -2), v(0, 16, -2), 5.4, .2)
    sc.box('dark', v(0, -8, 5), (2.6, 4, .6), rr=.6)
    for x in (-6, 6): sc.box('g_yellow', v(x, -1, 5), (1.2, 1.8, .5), rr=.3)
@reg('house')
def _(sc):
    sc.box('cream', v(0, -5, 0), (10, 7, 6), rr=.8); sc.box('dark', v(0, -8, 6), (2.4, 4, .6), rr=.4); sc.box('g_yellow', v(-6, -4, 6), (1.8, 1.8, .5), rr=.3); sc.box('g_yellow', v(6, -4, 6), (1.8, 1.8, .5), rr=.3)
    for s_ in (-1, 1): sc.box('red', v(s_ * 6, 6, 0), (8.4, 1.4, 7.2), rr=.6, M=rot_z(R(-s_ * 38)))
    sc.box('stone', v(6, 9, -2), (1.8, 4, 1.8), rr=.4)
@reg('shop')
def _(sc):
    sc.box('wood', v(0, -6, 0), (11, 5, 4), rr=.6)
    for i in range(6): sc.box('red' if i % 2 else 'white', v(-10 + i * 4, 6, 0), (2, 1.6, 6), rr=.5, M=rot_x(R(-20)))
    for x in (-10, 10): sc.cone('wood2', v(x, -10, 2), v(x, 6, 2), .7, .7)
    coins(sc, v(-3, -1, 3), 2)
@reg('coins')
def _(sc): coins(sc, v(-3, -8, 0), 5)
@reg('two-coins')
def _(sc): sc.cyl('gold', v(-3, 1, 0), 7.4, 1.2, rr=.5, M=rot_x(R(80))); sc.cyl('gold', v(4, -3, 2), 7.4, 1.2, rr=.5, M=rot_x(R(80)) @ rot_z(R(15))); sc.box('dark', v(-3, 1, 1.4), (.8, 3, .5), rr=.2)
@reg('star-medal')
def _(sc):
    for s_ in (-1, 1): sc.box('red' if s_ < 0 else 'blue', v(s_ * 3, 7, -1), (3, 6, .6), rr=.4, M=rot_z(R(s_ * 20)))
    sc.cyl('gold', v(0, -3, 0), 8, 1.2, rr=.5, M=rot_x(R(90))); star(sc, 'g_yellow', v(0, -3, 1.6), 5.6, 2.2)
@reg('trophy-cup')
def _(sc):
    sc.cyl('gold', v(0, -12, 0), 6, 1.2, rr=.4); sc.cone('gold', v(0, -11, 0), v(0, -5, 0), 1.6, 1.4); sc.pcone('gold', v(0, -5, 0), v(0, 9, 0), 3, 9)
    sc.cyl('gold', v(0, 9, 0), 7.6, 3.4, rr=.6, sub=1) if False else None
    for s_ in (-1, 1): sc.torus('gold', v(s_ * 8.6, 4, 0), 3.4, .9, M=rot_x(R(90)))
    sc.cyl('dark', v(0, 9, 0), 7.6, .5, rr=.2); star(sc, 'g_red', v(0, 3, 6), 3, 1.2)
@reg('sands-of-time')
def _(sc):
    for y in (-11, 11): sc.cyl('wood', v(0, y, 0), 8, 1.4, rr=.5)
    for s_ in (-1, 1): sc.cone('wood2', v(s_ * 6.4, -10, 0), v(s_ * 6.4, 10, 0), .7, .7)
    sc.pcone('glass', v(0, -10, 0), v(0, 0, 0), 5.4, .6); sc.pcone('glass', v(0, 10, 0), v(0, 0, 0), 5.4, .6); sc.pcone('yellow', v(0, -9.6, 1), v(0, -4, 1), 4, 1)
@reg('hourglass')
def _(sc): D['sands-of-time'][0](sc)
@reg('dice-six-faces-six')
def _(sc):
    Q = rot_x(R(25)) @ rot_y(R(35)); sc.box('white', v(0, 0, 0), (8, 8, 8), rr=1.6, M=Q)
    for (x, y) in ((-3.4, 3.4), (-3.4, 0), (-3.4, -3.4), (3.4, 3.4), (3.4, 0), (3.4, -3.4)): sc.sphere('red', Q @ v(x, y, 8), 1.2)
@reg('backpack')
def _(sc):
    sc.box('leather', v(0, -2, 0), (9, 10, 5), rr=3); sc.box('brown', v(0, -6, 4.6), (6, 4.4, 1.6), rr=1.4); sc.box('leather', v(0, 4, 4.4), (9.4, 3.6, 1.4), rr=1)
    sc.box('gold', v(0, 2, 5.8), (1.4, 1.4, .6), rr=.4); sc.torus('brown', v(0, 9.6, 0), 3.4, .9)
@reg('scroll-unfurled')
def _(sc):
    sc.box('paper', v(0, 0, 0), (9, 10, .8), rr=.4)
    for y in (-10.5, 10.5): sc.cyl('paper', v(0, y, 1), 1.8, 10.4, rr=.6, M=rot_z(R(90))); sc.sphere('wood', v(-11, y, 1), 1.6); sc.sphere('wood', v(11, y, 1), 1.6)
    for i in range(4): sc.box('brown', v(-1, 5 - i * 3.4, 1), (6 - (i % 2) * 2, .5, .3), rr=.1)
@reg('treasure-map')
def _(sc):
    sc.box('paper', v(0, 0, 0), (12, 9, .8), rr=.6, M=rot_z(R(-8)))
    for i in range(5): sc.sphere('brown', v(-8 + i * 3, -4 + math.sin(i) * 3, 1), .7)
    sc.box('red', v(6, 3, 1.2), (2.2, .6, .4), rr=.2, M=rot_z(R(45))); sc.box('red', v(6, 3, 1.2), (2.2, .6, .4), rr=.2, M=rot_z(R(-45)))
@reg('fountain')
def _(sc):
    sc.cyl('stone', v(0, -9, 0), 12, 2.6, rr=.8); sc.cyl('g_water', v(0, -6.8, 0), 10.4, .5, rr=.2); sc.cone('stonel', v(0, -6, 0), v(0, 4, 0), 1.8, 1.6)
    sc.cyl('stonel', v(0, 4, 0), 6, 1.2, rr=.5)
    for a in np.linspace(0, 6, 6): sc.cone('g_water', v(0, 6, 0), v(math.cos(a) * 9, -4, math.sin(a) * 6), .6, .5)
@reg('campfire')
def _(sc):
    for a in (R(30), R(-30), R(90)): sc.cone('wood', v(-math.cos(a) * 10, -10, -math.sin(a) * 4), v(math.cos(a) * 10, -8, math.sin(a) * 4), 1.6, 1.6)
    flames(sc, v(0, -9, 0), 1.0, 'g_orange', 'g_yellow', 3)
@reg('anvil')
def _(sc):
    sc.box('iron', v(0, 2, 0), (11, 2.8, 4), rr=.8); sc.pcone('iron', v(10, 2, 0), v(16, 3, 0), 3, .4); sc.box('iron', v(0, -4, 0), (4.4, 4, 3), rr=.6); sc.box('iron', v(0, -9, 0), (8, 2, 4.4), rr=.6)
    sc.box('steel', v(0, 4.8, 0), (10.6, .4, 3.6), rr=.2); [spark(sc, 'g_yellow', v(x, y, 2), 2.4) for x, y in ((-6, 10), (4, 12))]
@reg('anvil-impact')
def _(sc): D['anvil'][0](sc)
@reg('mining')
def _(sc): pick(sc, v(0, 0, 0)); sc.ell('stone', v(6, -10, -2), (6, 3.6, 4))
@reg('fishing-pole-2')
def _(sc): pass
@reg('cauldron')
def _(sc):
    sc.sphere('black', v(0, -2, 0), 10); sc.box('black', v(0, 12, 0), (14, 6, 14), sub=1); sc.torus('iron', v(0, 5.6, 0), 9, 1.4); sc.cyl('g_green', v(0, 5.4, 0), 8, .5, rr=.2)
    for i in range(3): sc.sphere('g_green', v(-4 + i * 4, 9 + (i % 2) * 3, i), 1.8 - i * .3)
@reg('beard')
def _(sc):
    sc.ell('brown', v(0, -2, 0), (9, 9, 4), k=1); sc.pcone('brown', v(0, -6, 0), v(0, -14, 0), 7, .5)
    sc.box('brown', v(0, 6, 3), (12, 4, 4), sub=1) if False else None
    sc.ell('skin', v(0, 3, 2), (6, 4, 2.2)); sc.ell('brown', v(-3, -1, 3), (3.6, 1.4, 1), M=rot_z(R(15))); sc.ell('brown', v(3, -1, 3), (3.6, 1.4, 1), M=rot_z(R(-15)))
@reg('male')
def _(sc): sc.torus('blue', v(-2, -2, 0), 6.6, 1.6, M=rot_x(R(90))); sc.cone('blue', v(3, 3, 0), v(10, 10, 0), 1.6, 1.6); sc.pcone('blue', v(8, 8, 0), v(12, 12, 0), 3.6, .1)
@reg('female')
def _(sc): sc.torus('pink', v(0, 4, 0), 6.6, 1.6, M=rot_x(R(90))); sc.cone('pink', v(0, -3, 0), v(0, -13, 0), 1.6, 1.6); sc.cone('pink', v(-4, -8.6, 0), v(4, -8.6, 0), 1.6, 1.6)
@reg('farmer')
def _(sc): sc.cyl('hay', v(0, -2, 0), 13, .8, rr=.4, M=rot_x(R(-15))); sc.ell('hay', v(0, 2, -1), (7, 6, 6)); sc.torus('red', v(0, 0, -1), 6.6, .9, M=rot_x(R(-15)))
@reg('snowflake')
def _(sc): D['snowflake-1'][0](sc)
@reg('gem-pendant')
def _(sc): pass
D.pop('winged-shield-2'); D.pop('fishing-pole-2'); D.pop('gem-pendant')
