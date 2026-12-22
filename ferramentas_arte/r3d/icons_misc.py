"""Ícones de materiais, peixes, gemas, poções e comidas. Arte original de Reinos de Aldor."""
import math, numpy as np
from core import rot_x, rot_y, rot_z, look_axis, ramp
from icons3d import v, nrm, glow_ramp, R

def hexc(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
BASE = {
  'steel': ((168, 176, 190), .9, 0), 'iron': ((128, 128, 136), .6, 0), 'dark': ((44, 38, 50), 0, 0), 'stone': ((128, 122, 116), 0, 0), 'stone2': ((96, 92, 90), 0, 0),
  'wood': ((140, 92, 54), 0, 0), 'wood2': ((104, 68, 40), 0, 0), 'leather': ((124, 80, 48), 0, 0), 'gold': ((240, 186, 62), .8, 0), 'silver': ((200, 206, 220), .9, 0),
  'red': ((222, 54, 54), .2, 0), 'blue': ((60, 120, 230), .2, 0), 'green': ((70, 170, 70), 0, 0), 'leaf': ((84, 160, 60), 0, 0), 'leaf2': ((56, 120, 50), 0, 0),
  'white': ((240, 238, 230), 0, 0), 'paper': ((236, 222, 186), 0, 0), 'bone': ((228, 220, 198), 0, 0), 'skin': ((238, 196, 164), 0, 0),
  'glass': ((200, 226, 240), 1.2, 0), 'cork': ((176, 132, 84), 0, 0), 'orange': ((246, 132, 40), .1, 0), 'yellow': ((250, 214, 70), .1, 0), 'pink': ((246, 120, 170), .1, 0),
  'purple': ((150, 80, 210), .2, 0), 'cyan': ((80, 210, 240), .2, 0), 'brown': ((120, 78, 48), 0, 0), 'cream': ((244, 226, 180), 0, 0), 'crust': ((206, 140, 66), 0, 0),
  'ice': ((190, 230, 250), 1.0, 0), 'black': ((30, 26, 34), .3, 0), 'meat': ((176, 82, 60), .1, 0), 'pot': ((70, 66, 76), .6, 0), 'soup': ((222, 120, 50), .3, 0),
  'ribbon': ((240, 210, 80), .4, 0), 'boxr': ((214, 52, 60), .1, 0),
  'fur': ((128, 116, 104), 0, 0), 'brass': ((200, 150, 60), .7, 0), 'water': ((60, 140, 220), .4, 0), 'soil': ((96, 66, 40), 0, 0), 'stonel': ((176, 170, 160), 0, 0), 'hay': ((226, 192, 90), 0, 0),
}
def mats_from(extra=None):
    m = {}
    for k, (c, met, _) in BASE.items(): m[k] = (ramp(c), met)
    for k in list(BASE):
        m['g_' + k] = (glow_ramp(BASE[k][0]), 0)
    if extra:
        for k, c in extra.items():
            c = hexc(c) if isinstance(c, str) else c
            m[k] = (ramp(c), .3); m['g_' + k] = (glow_ramp(c), 0)
            if k == 'gc': m['cry'] = (ramp(tuple(int(x * .78) for x in c)), .3)
    return m
GLOWS = lambda names: [i for i, n in enumerate(names) if n.startswith('g_') or n in ('white', 'gold', 'dark')]

Z = v(0, 0, 1)
# ------------------------------------------------------------------ peças
def rock(sc, g, c, r, seed=0):
    rnd = np.random.default_rng(seed)
    sc.ell(g, c, (r, r * .8, r * .85), M=rot_z(rnd.uniform(-.4, .4)), k=1.5)
    for i in range(4):
        d = nrm(rnd.normal(size=3) * v(1, .7, 1)); sc.ell(g, c + d * r * .55, (r * .6, r * .5, r * .55), M=rot_y(rnd.uniform(0, 3)) @ rot_z(rnd.uniform(-1, 1)), k=1.5)
    sc.box(g, c + v(0, -r * 1.35, 0), (r * 2, r * .6, r * 2), sub=1)
def crystal(sc, g, base, d, L, r):
    g = g if g.startswith(('g_', 'gc')) else g
    d = nrm(d); A = look_axis(d); top = base + d * L
    sc.cyl(g, base + d * (L * .4), r, L * .42, rr=.1, M=A); sc.pcone(g, base + d * (L * .8), top + d * 1.2, r, .05)
def bottle(sc, body, liquid, shape='round', h=1.0):
    if shape == 'round':
        sc.sphere(liquid, v(0, -3.5, 0), 8.4 * h); sc.box(liquid, v(0, 5.6, 0), (10, 4.6, 10), sub=1)
        sc.sphere('glass', v(0, -3.5, 0), 8.4 * h); sc.box('glass', v(0, -8.4, 0), (10, 7.4, 10), sub=1)
        sc.torus('glass', v(0, 1.0, 0), 6.6, .55)
        sc.cone('glass', v(0, 3, 0), v(0, 9.8, 0), 3.0, 2.6)
    elif shape == 'tall':
        sc.cone(liquid, v(0, -11, 0), v(0, 0, 0), 6.2, 5.6); sc.cone('glass', v(0, 0, 0), v(0, 3, 0), 5.6, 5.4)
        sc.cone('glass', v(0, 3, 0), v(0, 9.8, 0), 4.6, 2.5)
    elif shape == 'flask':
        sc.cone(liquid, v(0, -11, 0), v(0, -2, 0), 8.0, 4.0); sc.cone('glass', v(0, -2, 0), v(0, 2, 0), 4.0, 2.8); sc.cyl('glass', v(0, 5, 0), 2.8, 3.4, rr=.6)
    sc.cyl('cork', v(0, 10.6, 0), 2.6, 1.9, rr=.6); sc.torus('gold' if body == 'gold' else 'leather', v(0, 8.0, 0), 2.9, .6)
    sc.ell('g_white', v(-3.6, -2.4, 6.2), (1.1, 2.4, .6), M=rot_z(R(25))); sc.sphere('g_white', v(-4.4, 1.2, 5.6), .7)
def fish(sc, col, L=11, H=4.6, kind='', fins=None):
    fins = fins or col; ang = R(-18); Q = rot_z(ang)
    P = lambda x, y, z=0: Q @ v(x, y, z)
    sc.ell(col, P(0, 0), (L, H, H * .62), M=Q, k=1.4)
    sc.cone(fins, P(L * .86, 0), P(L + 3.8, 2.6), 1.0, 1.6); sc.cone(fins, P(L * .86, 0), P(L + 3.8, -2.6), 1.0, 1.6)
    sc.ell(fins, P(L + 3.2, 0), (1.4, 3.8, .7), M=Q)
    sc.ell(fins, P(1, H * .85), (3.6, 1.6, .6), M=Q @ rot_z(R(-12))); sc.ell(fins, P(-1.4, -H * .78), (2.2, 1.2, .6), M=Q @ rot_z(R(18)))
    sc.sphere('white', P(-L * .62, H * .22, H * .5), 1.5); sc.sphere('black', P(-L * .66, H * .24, H * .6 + .6), .85)
    sc.ell('dark', P(-L * .4, 0, H * .52), (.4, H * .7, .5), M=Q)
    return P

# ------------------------------------------------------------------ desenhos
D = {}
def reg(name, extra=None):
    def deco(fn): D[name] = (fn, extra); return fn
    return deco

@reg('m_ferro')
def _(sc):
    rock(sc, 'stone', v(0, -2, 0), 8.5, 3)
    for i, (x, y) in enumerate(((-3, 1), (2.5, -1.5), (4, 3), (-1, -4.5))): sc.ell('steel', v(x, y, 6.2), (1.8, 1.2, .9), M=rot_z(i))
@reg('m_mitril', {'gc': '#7fd0ff'})
def _(sc):
    rock(sc, 'stone2', v(0, -5, 0), 8.0, 5)
    for i, (x, a, L) in enumerate(((-3.5, 22, 11), (1.5, -6, 15), (5.5, -28, 10))): crystal(sc, 'gc', v(x, -5, 2), v(math.sin(R(a)), 1, 0), L, 2.6)
@reg('m_cristal', {'gc': '#c58cff'})
def _(sc):
    for i, (x, a, L, r) in enumerate(((-5.5, 30, 12, 3.4), (0, 0, 19, 4.2), (5.5, -28, 13, 3.4), (-2.5, 14, 8, 2.4), (3, -12, 8, 2.4))): crystal(sc, 'gc' if i % 2 == 0 else 'cry', v(x, -11, (i % 2) * 3), v(math.sin(R(a)), 1, .1), L, r)
    sc.ell('stone2', v(0, -11, 0), (9, 2.4, 5))
@reg('m_erva')
def _(sc):
    for i in range(5):
        a = R(-30 + i * 15); d = v(math.sin(a), math.cos(a), 0); sc.cone('leaf2', v(0, -11, 0), v(0, -11, 0) + d * 16, .7, .5)
        sc.ell('red', v(0, -11, 0) + d * 16.5, (2.2, 2.6, 2), M=look_axis(d)); sc.ell('leaf', v(0, -11, 0) + d * 10 + v(1.5 * (1 if i % 2 else -1), 0, 0), (2.6, 1.0, .8), M=rot_z(a + (1 if i % 2 else -1)))
    sc.torus('paper', v(0, -6, 0), 2.6, 1.0)
@reg('m_flor')
def _(sc):
    sc.cone('leaf2', v(0, -14, 0), v(0, 0, 0), .9, .8); sc.ell('leaf', v(-3.5, -7, 0), (4, 1.6, .7), M=rot_z(R(30))); sc.ell('leaf', v(3.5, -9, 0), (4, 1.6, .7), M=rot_z(R(-30)))
    for k in range(6):
        a = k * math.pi / 3; d = v(math.cos(a), math.sin(a), 0); sc.ell('g_blue', v(0, 3, 0) + d * 4.6, (4.0, 2.4, 1.0), M=look_axis(d) @ rot_z(R(90)) @ rot_x(R(20)), k=.6)
    sc.sphere('yellow', v(0, 3, 1.2), 2.4)
@reg('m_raiz')
def _(sc):
    pts = [v(-9 + i * 2, 6 - (i * .8) ** 1.3 * 1.6 + math.sin(i) * 2, 0) for i in range(9)]
    for i in range(len(pts) - 1): sc.cone('gold', pts[i], pts[i + 1], max(.6, 3.2 - i * .33), max(.5, 3.0 - i * .33))
    for j, (k, s) in enumerate(((2, 1), (4, -1), (6, 1))): sc.cone('gold', pts[k], pts[k] + v(1.5, -5 * s, 0), 1.0, .3)
    for i in range(3): sc.ell('leaf', pts[0] + v(-1 + i * 1.6, 3.5, 0), (1.2, 3.6, .7), M=rot_z(R(-30 + i * 30)))
@reg('m_presente')
def _(sc):
    sc.box('boxr', v(0, -4, 0), (8.5, 7, 7), rr=.8); sc.box('ribbon', v(0, -4, 0), (1.6, 7.2, 7.2), rr=.4); sc.box('ribbon', v(0, -4, 0), (8.7, 7.2, 1.6), rr=.4)
    sc.box('boxr', v(0, 4.0, 0), (9.4, 2.2, 7.8), rr=.8); sc.box('ribbon', v(0, 4.0, 0), (1.6, 2.4, 8.0), rr=.4)
    for s in (-1, 1): sc.ell('ribbon', v(s * 3.4, 8.6, 0), (3.8, 2.4, 1.6), M=rot_z(R(-s * 25)))
    sc.sphere('ribbon', v(0, 7.6, .5), 1.8)
@reg('m_fragmento')
def _(sc):
    for i, (c, d, L) in enumerate(((v(-2, -6, 0), v(-.3, 1, .2), 15), (v(4, -7, -1), v(.5, 1, 0), 9), (v(-6, -8, 1), v(-.6, 1, 0), 7))):
        d = nrm(d); A = look_axis(d) @ rot_y(R(45)); sc.box('g_purple', c + d * L / 2, (2.6 - i * .5, L / 2, 1.6 - i * .3), rr=.2, M=A); sc.cone('g_purple', c + d * L, c + d * (L + 3), 2.0 - i * .4, .1)
    for i in range(5): a = i * 1.3; sc.sphere('g_white', v(math.cos(a) * 9, math.sin(a) * 9 + 2, 2), .7)
@reg('m_trigo')
def _(sc):
    for i in range(5):
        a = R(-24 + i * 12); d = v(math.sin(a), math.cos(a), 0); b = v(0, -12, 0); sc.cone('crust', b, b + d * 16, .5, .4)
        for j in range(5): sc.ell('yellow', b + d * (11 + j * 1.6) + nrm(np.cross(d, Z)) * (1 if j % 2 else -1) * .9, (1.0, 1.8, .9), M=look_axis(d))
    sc.torus('leather', v(0, -5, 0), 2.4, .9)
@reg('m_cenoura')
def _(sc):
    d = nrm(v(.6, -1, 0)); sc.cone('orange', v(-3, 5, 0), v(-3, 5, 0) + d * 18, 4.0, .5)
    for i in range(4): sc.torus('dark', v(-3, 5, 0) + d * (3 + i * 3.4), 3.6 - i * .75, .3, M=look_axis(d))
    for i in range(3): sc.ell('leaf', v(-4 + i * 1.6, 9.6, 0), (1.2, 4.0, .7), M=rot_z(R(30 - i * 26)))
@reg('m_morango')
def _(sc):
    sc.ell('red', v(0, -2, 0), (8.0, 9.0, 7.5), k=1); sc.cone('red', v(0, -4, 0), v(0, -12, 0), 6, .8)
    rnd = np.random.default_rng(2)
    for i in range(14): a = rnd.uniform(-1.2, 1.2); y = rnd.uniform(-9, 3); sc.sphere('yellow', v(math.sin(a) * (7.4 + y * .3), y, math.cos(a) * 6.4), .55)
    for k in range(5): a = k * 1.256; sc.ell('leaf', v(math.cos(a) * 3, 6.4, math.sin(a) * 2.4), (3.4, .9, 1.6), M=rot_y(-a))
    sc.cone('leaf2', v(0, 6, 0), v(1, 10, 0), .8, .6)
@reg('m_abobora')
def _(sc):
    for k in range(6): a = k * math.pi / 6 - math.pi / 4; sc.ell('orange', v(math.sin(a) * 4.6, -3, math.cos(a) * 2.6), (5.2, 8.2, 5), M=rot_y(a), k=.8)
    sc.cone('wood2', v(0, 4, 0), v(1.6, 9.6, 0), 1.5, 1.0); sc.ell('leaf', v(-3.6, 5.6, 1), (4, 1.6, 2.6), M=rot_z(R(20)))
@reg('m_estrela')
def _(sc):
    for k in range(5):
        a = k * 2 * math.pi / 5 + math.pi / 2; d = v(math.cos(a), math.sin(a), 0); sc.cone('g_yellow', v(0, -1, 0), v(0, -1, 0) + d * 11.5, 4.2, .6)
    sc.sphere('g_yellow', v(0, -1, .5), 4.4)
    for i in range(4): a = .4 + i * 1.6; sc.sphere('g_white', v(math.cos(a) * 12, math.sin(a) * 12 - 1, 3), .7)
@reg('bota_velha')
def _(sc):
    sc.cone('leather', v(-1, 9, 0), v(-1, -1, 0), 3.6, 3.6); sc.ell('leather', v(2.6, -2.6, 0), (6.6, 3.0, 3.4)); sc.box('leather', v(0, -8, 0), (12, 2.6, 12), sub=1)
    sc.ell('dark', v(5.5, -3.6, 2.6), (1.6, 1.2, 1.0)); sc.cyl('wood2', v(-1, 9.4, 0), 4.0, 1.0, rr=.4)
    for i in range(3): sc.sphere('cyan', v(-6 + i * 2, 11 - i * 2.4, 2), .9 - i * .15)
@reg('bau')
def _(sc):
    sc.box('wood', v(0, -5, 0), (10.5, 5.5, 6.5), rr=.6); sc.cyl('wood', v(0, 1.2, 0), 6.6, 10.4, rr=.6, M=rot_z(R(90)))
    for x in (-7, 7): sc.box('gold', v(x, -2, 0), (1.0, 9.4, 6.9), rr=.3)
    sc.box('gold', v(0, -.2, 6.6), (1.8, 2.2, .8), rr=.4); sc.box('dark', v(0, -.6, 7.3), (.5, .9, .3), rr=.1)
    sc.torus('gold', v(0, 1.2, 0), 6.8, .55, M=rot_z(R(90)) @ rot_x(R(0)))
@reg('m_peixe_generico')
def _(sc): fish(sc, 'cyan')

FISH_SHAPES = {'lambari': (8, 3.2), 'tilapia': (10, 5.4), 'truta': (11.5, 4.2), 'carpa': (10.5, 5.8), 'salmao': (12, 4.8), 'koi': (11, 5), 'sardinha': (11, 2.9),
               'robalo': (12, 4.6), 'pargo': (10.5, 5.6), 'dourado': (11, 5.2), 'bacalhau': (12, 4.6), 'glacial': (11.5, 4.2), 'aurora_s': (12, 4.8)}
def make_fish(fid, col):
    ex = {'fc': col}
    if fid == 'polvo':
        def fn(sc):
            sc.ell('fc', v(0, 4, -1), (7, 7.6, 6.4), k=1)
            for k in range(6):
                a = R(-150 + k * 24); pts = [v(math.cos(a) * (3 + t * 9), -2 - t * 6 + math.sin(t * 5 + k) * 1.4, math.sin(a) * 2) for t in np.linspace(0, 1, 6)]
                for i in range(5): sc.cone('fc', pts[i], pts[i + 1], 2.0 - i * .32, 1.7 - i * .32)
            for s in (-1, 1): sc.sphere('white', v(s * 2.6, 2.5, 5), 1.7); sc.sphere('black', v(s * 2.6, 2.4, 6.2), .9)
        return fn, ex
    if fid == 'girino':
        def fn(sc):
            sc.sphere('fc', v(-4, 0, 0), 6.4)
            for i in range(6): sc.cone('fc', v(-1 + i * 2.4, math.sin(i) * 1.6, 0), v(1.4 + i * 2.4, math.sin(i + 1) * 1.6, 0), 3.2 - i * .45, 2.8 - i * .45)
            for s in (-1, 1): sc.sphere('white', v(-6 + s * 2.2, 3, 4.4), 1.6); sc.sphere('black', v(-6 + s * 2.2, 3, 5.6), .9)
            sc.torus('dark', v(-6.4, -1.5, 5.6), 1.6, .35, M=rot_x(R(90)))
        return fn, ex
    if fid == 'enguia':
        def fn(sc):
            pts = [v(-12 + i * 3, math.sin(i * .9) * 4, 0) for i in range(9)]
            for i in range(8): sc.cone('fc', pts[i], pts[i + 1], max(.8, 3.0 - i * .25), max(.6, 2.8 - i * .25))
            sc.sphere('white', pts[0] + v(-.6, 1.4, 2.4), 1.2); sc.sphere('black', pts[0] + v(-1, 1.4, 3.2), .7)
            for i in range(1, 7): sc.sphere('g_white', pts[i] + v(0, 0, 2.6), .6)
        return fn, ex
    if fid == 'espada':
        def fn(sc):
            P = fish(sc, 'fc', 9.5, 3.8); sc.cone('fc', P(-9, .6), P(-17.5, 1.6), 1.4, .2)
        return fn, ex
    L, H = FISH_SHAPES.get(fid, (11, 4.6))
    def fn(sc):
        P = fish(sc, 'fc', L, H, fins='fc')
        if fid in ('truta', 'koi', 'glacial'):
            rnd = np.random.default_rng(len(fid))
            for i in range(7): sc.sphere('orange' if fid == 'koi' else 'dark' if fid == 'truta' else 'g_white', P(rnd.uniform(-L * .3, L * .6), rnd.uniform(-H * .5, H * .6), H * .55), 1.1 if fid == 'koi' else .6)
        if fid == 'dourado':
            for i in range(4): a = i * 1.6; sc.sphere('g_white', P(math.cos(a) * 13, math.sin(a) * 9, 3), .8)
    return fn, ex

GEM_COL = {'rubi': '#ff4d5e', 'safira': '#4d8bff', 'esmeralda': '#3ddc84', 'topazio': '#ffd23d', 'ametista': '#b36bff'}
def make_gem(gid, tier=2):
    col = GEM_COL[gid]; s = .78 + tier * .08
    def fn(sc):
        g = 'gc'
        if gid in ('rubi', 'topazio'):
            sc.pcone(g, v(0, 2.2 * s, 0), v(0, -9 * s, 0), 10.5 * s, .1); sc.cyl(g, v(0, 3.0 * s, 0), 10.6 * s, .9 * s, rr=.2); sc.pcone(g, v(0, 3.8 * s, 0), v(0, 7.6 * s, 0), 10.6 * s, 6.4 * s)
        elif gid == 'esmeralda':
            sc.box(g, v(0, 0, 0), (6.8 * s, 9.6 * s, 4 * s), rr=.4)
            for sx in (-1, 1):
                for sy in (-1, 1): sc.box(g, v(sx * 6.8 * s, sy * 9.6 * s, 0), (2.4 * s, 2.4 * s, 6 * s), rr=.1, M=rot_z(R(45)), sub=1)
            sc.box('g_gc', v(0, 0, 3.8 * s), (4.4 * s, 7 * s, .6), rr=.2)
        elif gid == 'safira':
            sc.box(g, v(0, 0, 0), (7.4 * s, 7.4 * s, 4.0 * s), rr=1.0, M=rot_z(R(45)) @ rot_x(R(0)))
            sc.box('g_gc', v(0, 0, 4.6 * s), (3.4 * s, 3.4 * s, .6), rr=.3, M=rot_z(R(45)))
        else:
            for i, (x, a, L, r) in enumerate(((-4.4, 24, 12, 3.4), (0, 0, 17, 4.4), (4.6, -24, 12, 3.4))): crystal(sc, g if i != 1 else 'cry', v(x * s, -10 * s, (i % 2) * 3), v(math.sin(R(a)), 1, 0), L * s, r * s)
        sc.ell('g_white', v(-2.6 * s, 3.4 * s, 6 * s), (1.2, 1.8, .4), M=rot_z(R(30)))
    return fn, {'gc': col}

@reg('pocao_vida')
def _(sc): bottle(sc, 'glass', 'g_red', 'round')
@reg('pocao_mana')
def _(sc): bottle(sc, 'glass', 'g_blue', 'round')
@reg('elixir_furia')
def _(sc): bottle(sc, 'glass', 'g_orange', 'tall')
@reg('elixir_sorte')
def _(sc): bottle(sc, 'gold', 'g_yellow', 'flask')
@reg('elixir_glacial')
def _(sc): bottle(sc, 'glass', 'g_cyan', 'flask')
@reg('veneno')
def _(sc):
    bottle(sc, 'glass', 'g_green', 'tall')
    for i in range(3): sc.sphere('g_green', v(-2 + i * 2.6, 13 + i * 1.6, 0), 1.2 - i * .2)
@reg('peixe_assado')
def _(sc):
    sc.cyl('white', v(0, -9, -4), 13, .8, rr=.6, M=rot_x(R(-62)))
    P = fish(sc, 'crust', 10, 4.4, fins='crust'); sc.transform(np.eye(3), t=v(0, 0, 0))
    for i in range(4): sc.box('wood2', P(-5 + i * 3.2, 0, 2.8), (.4, 4, .4), rr=.2, M=rot_z(R(-18 + 25)))
    sc.ell('leaf', v(-8, -5, 3), (2.4, 1.0, .8), M=rot_z(R(20)))
@reg('ensopado')
def _(sc):
    sc.ell('pot', v(0, -3, 0), (10.5, 7.6, 8)); sc.box('pot', v(0, 8, 0), (14, 6, 14), sub=1)
    sc.cyl('soup', v(0, 1.4, 0), 8.6, .6, rr=.3)
    sc.torus('pot', v(0, 1.8, 0), 9.6, 1.2)
    for s in (-1, 1): sc.torus('pot', v(s * 11, -1, 0), 2.0, .7, M=rot_z(R(90)))
    for i, (x, z, c) in enumerate(((-3, 2, 'orange'), (2.6, -1, 'leaf'), (.6, 3.4, 'meat'), (4.6, 2.6, 'orange'))): sc.sphere(c, v(x, 2.2, z), 1.5)
    for i in range(3): sc.ell('g_white', v(-4 + i * 4, 7 + (i % 2) * 2, 0), (1.4, 2.4, .8), M=rot_z(R(20 - i * 20)))
@reg('banquete')
def _(sc):
    sc.cyl('silver', v(0, -7.4, 0), 12.5, .8, rr=.6, M=rot_x(R(-58)))
    sc.ell('meat', v(0, -2, 0), (8.6, 6.4, 6.4), k=1); sc.ell('crust', v(-1, -.6, 1.5), (7.6, 5.2, 5.6))
    for s in (-1, 1): sc.cone('bone', v(s * 7, 0, 0), v(s * 11.5, 3.5, 0), 1.2, 1.0); sc.sphere('bone', v(s * 11.8, 3.8, 0), 1.6)
    for i in range(3): sc.sphere('red', v(-6 + i * 6, -6, 5), 1.6)
    sc.ell('leaf', v(4, -5.4, 5.6), (2.4, 1.2, .8))
@reg('pao')
def _(sc):
    sc.ell('crust', v(0, -1, 0), (11.6, 6.8, 6.4), M=rot_z(R(12)), k=1)
    for i in range(3): sc.box('cream', v(-4.6 + i * 4.6, .6 + i * .9, 5.2), (.7, 3.4, .8), rr=.3, M=rot_z(R(42)))
    sc.box('crust', v(0, -9, 0), (14, 2.4, 10), sub=1)
@reg('sopa')
def _(sc):
    sc.ell('white', v(0, -4, 0), (11, 6.4, 8.6)); sc.box('white', v(0, 4, 0), (14, 5.4, 14), sub=1)
    sc.cyl('soup', v(0, -.8, 0), 9.6, .6, rr=.3); sc.torus('white', v(0, -.4, 0), 10.4, .9)
    for i, (x, z) in enumerate(((-3, 3), (3, 1), (0, -2))): sc.sphere('orange', v(x, -.2, z), 1.5)
    sc.cone('silver', v(4, 0, 2), v(11, 9, -1), .8, .8); sc.ell('silver', v(3.6, -.2, 2.2), (2.2, .8, 1.6))
@reg('torta')
def _(sc):
    Q = rot_x(R(-40)); sc.cyl('crust', v(0, -4, 0), 11.5, 3.4, rr=1.4, M=Q)
    sc.cyl('red', Q @ v(0, 2.4, 0) + v(0, -4, 0), 9.8, 1.2, rr=.6, M=Q)
    for i in range(5): sc.sphere('red', Q @ v(-6 + i * 3, 3.6, (i % 2) * 3 - 1.5) + v(0, -4, 0), 1.7)
    for i in range(4): sc.box('crust', Q @ v(-5.4 + i * 3.6, 3.4, 0) + v(0, -4, 0), (.9, .6, 9.4 - abs(i - 1.5) * 1.6), rr=.3, M=Q @ rot_y(R(20)))
    sc.sphere('cream', Q @ v(0, 4.8, 0) + v(0, -4, 0), 2.4)
@reg('moqueca')
def _(sc):
    sc.ell('wood2', v(0, -4, 0), (11.5, 6.6, 8.6)); sc.box('wood2', v(0, 4, 0), (14, 5.6, 14), sub=1)
    sc.cyl('soup', v(0, -.6, 0), 10, .6, rr=.3); sc.torus('wood2', v(0, -.3, 0), 10.6, 1.1)
    P = fish(sc, 'red', 5, 2.4);
    for i, (x, z, c) in enumerate(((-5, 3, 'leaf'), (5, 1, 'yellow'), (-1, -3, 'leaf'))): sc.sphere(c, v(x, .2, z), 1.4)
@reg('abobora_recheada')
def _(sc):
    D['m_abobora'][0](sc)
    sc.box('orange', v(0, 2.5, 0), (12, 3, 12), sub=1); sc.cyl('cream', v(0, 1.2, 0), 7.4, .8, rr=.4)
    for i in range(3): sc.sphere('meat', v(-3 + i * 3, 2.0, (i - 1) * 2), 1.5)
@reg('festim')
def _(sc):
    sc.cyl('gold', v(0, -8, 0), 12.5, .9, rr=.6, M=rot_x(R(-58)))
    for k in range(5):
        a = k * 2 * math.pi / 5 + math.pi / 2; d = v(math.cos(a), math.sin(a), 0); sc.cone('g_yellow', v(0, 0, 0), d * 8, 3.2, .5)
    sc.sphere('g_yellow', v(0, 0, .5), 3.4)
    for i in range(3): sc.sphere('red', v(-8 + i * 8, -6, 4), 1.6)
    for i in range(4): a = .4 + i * 1.6; sc.sphere('g_white', v(math.cos(a) * 11, math.sin(a) * 9 + 3, 3), .7)

ROD_COL = [((150, 168, 80), 'bamboo'), ((134, 88, 50), 'oak'), ((190, 226, 244), 'mithril'), ((255, 120, 110), 'coral'), ((80, 220, 230), 'tide')]
def make_rod(i):
    c, kind = ROD_COL[i]
    def fn(sc):
        a = v(-11, -11, 0); b = v(10, 10, 0); d = nrm(b - a)
        sc.cone('rc', a, b, 1.4, .5)
        if kind == 'bamboo':
            for j in range(5): sc.torus('rc', a + d * (3 + j * 4.4), 1.25 - j * .14, .35, M=look_axis(d))
        for j in range(2): sc.torus('gold' if i >= 2 else 'leather', a + d * (2 + j * 8), 1.4 - j * .3, .45, M=look_axis(d))
        sc.cyl('dark', a + d * 3.8 + v(1.6, -1.6, 0), 1.8, .8, rr=.3, M=look_axis(nrm(np.cross(d, Z))))
        pts = [b + v(.2, -t * 9, 0) + v(math.sin(t * 2) * 1.4, 0, 0) for t in np.linspace(0, 1, 6)]
        for j in range(5): sc.cone('white', pts[j], pts[j + 1], .3, .3)
        sc.sphere('red', pts[-1], 1.4); sc.sphere('white', pts[-1] + v(0, 1.2, 0), 1.0)
        if i >= 3:
            for j in range(3): sc.sphere('g_rc', b - d * (4 + j * 5) + v(-1.6, 1.6, 1.2), .8)
    return fn, {'rc': c}
def make_bait(bid):
    def fn(sc):
        if bid == 'minhoca':
            pts = [v(-9 + i * 2.4, math.sin(i * 1.1) * 4, 0) for i in range(8)]
            for i in range(7): sc.cone('pink', pts[i], pts[i + 1], 2.4, 2.4)
            for i in range(1, 7): sc.torus('dark', pts[i], 2.2, .3, M=look_axis(pts[i + 1] - pts[i - 1]))
            sc.sphere('white', pts[-1] + v(.6, 1.0, 1.8), .8)
        elif bid == 'brilho':
            sc.ell('g_cyan', v(0, 0, 0), (4.6, 7.6, 3.2)); sc.cone('silver', v(0, -6.4, 0), v(0, -10.5, 0), .6, .6)
            sc.torus('silver', v(0, -11.6, 0), 1.6, .45, M=rot_x(R(90)))
            for k in range(5): a = k * 1.25; sc.sphere('g_white', v(math.cos(a) * 8, math.sin(a) * 9, 2), .7)
            sc.torus('silver', v(0, 8.5, 0), 1.4, .45, M=rot_x(R(90)))
        else:
            sc.sphere('g_purple', v(0, 1, 0), 6)
            sc.sphere('g_white', v(-2, 3, 4.4), 1.2)
            sc.cone('silver', v(0, -5, 0), v(0, -10, 0), .6, .6); sc.torus('silver', v(0, -11, 0), 1.6, .45, M=rot_x(R(90)))
            for k in range(6): a = k * 1.05; sc.sphere('g_white', v(math.cos(a) * 9.5, math.sin(a) * 9.5 + 1, 2), .6)
    return fn, None
def make_seed(sid, cor, folha):
    def fn(sc):
        sc.ell('paper', v(0, -3, 0), (8.6, 9.6, 5.4), k=1); sc.box('paper', v(0, 8, 0), (12, 3.4, 8), sub=1)
        sc.cyl('paper', v(0, 4.4, 0), 5.0, 1.6, rr=.6); sc.torus('leather', v(0, 4.6, 0), 5.0, .7)
        sc.ell('sc', v(0, -3, 5.0), (3.6, 3.6, 1.2)); sc.ell('sf', v(-2.6, 1.6, 4.4), (2.2, 1.0, .7), M=rot_z(R(30))); sc.ell('sf', v(2.4, 1.6, 4.4), (2.2, 1.0, .7), M=rot_z(R(-30)))
        for k in range(3): sc.ell('crust', v(-3 + k * 3, 8.6, 0), (.9, 1.3, .9))
    return fn, {'sc': cor, 'sf': folha}

# minérios das minas (v9)
def _ore(name, rockg, ore, glow=False):
    def fn(sc):
        rock(sc, rockg, v(0, -2, 0), 8.5, 3)
        if glow:
            for i, (x, a, L) in enumerate(((-3.5, 22, 9), (1.5, -6, 12), (5, -28, 8))): crystal(sc, 'gc', v(x, -2, 3), v(math.sin(R(a)), 1, .3), L, 2.2)
        else:
            for i, (x, y) in enumerate(((-3, 1), (2.5, -1.5), (4, 3), (-1, -4.5), (-4.5, -2.5))): sc.ell('ore', v(x, y, 6.2), (2.0, 1.4, 1.0), M=rot_z(i))
    return fn
for _n, _rg, _c, _g in (('carvao', 'stone2', '#2a2630', False), ('cobre', 'stone', '#d0783a', False), ('prata', 'stone2', '#e4e8f0', False), ('ouro', 'stone', '#f0c040', False), ('adamantita', 'stone2', '#c070ff', True)):
    D['m_' + _n] = (_ore(_n, _rg, 'ore', _g), {'ore': _c, 'gc': _c})
@reg('ficha')
def _(sc):
    for i, (c, z) in enumerate((('red', 0), ('ore', 2.2), ('gc', 4.4))): sc.cyl(c, v(-2 + i * 2, -6 + z * 1.2, 0), 8, 1.1, rr=.4, M=rot_x(R(70)))
    sc.cyl('white', v(2, -6 + 4.4 * 1.2 + .2, .3), 4, 1.2, rr=.3, M=rot_x(R(70)))
D['ficha'] = (D['ficha'][0], {'ore': '#3a6ad0', 'gc': '#f0c040'})
