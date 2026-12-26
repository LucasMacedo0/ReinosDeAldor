"""Objetos de cenário (cidades e dungeons): modelos 3D → pixel art. Arte original de Reinos de Aldor.
Unidade = 1 pixel do jogo; chão em y=0; frente do objeto voltada para a câmera (z+)."""
import math, numpy as np, sys, os
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from core import Scene, rot_x, rot_y, rot_z, look_axis, reduce2, paint, ramp, I3
from icons3d import glow_ramp
R = math.radians
def v(*a): return np.array(a, float)
def nrm(a): a = np.asarray(a, float); n = np.linalg.norm(a); return a / n if n > 1e-9 else a
def hexc(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

COL = {
  'leaf': ('#4a8a34', 0, .10), 'leaf2': ('#3a7028', 0, .10), 'leafd': ('#2e5a2a', 0, .10), 'leafd2': ('#244a22', 0, .10), 'leafl': ('#6aa840', 0, .1), 'leafy': ('#8ab040', 0, .1),
  'pine': ('#2e6a4a', 0, .1), 'pine2': ('#245a3e', 0, .1), 'bark': ('#6a4a30', 0, .12), 'bark2': ('#4a3424', 0, .12), 'grass': ('#5a9a38', 0, .1), 'grass2': ('#7ab84a', 0, .1),
  'stone': ('#8a8680', 0, .12), 'stone2': ('#6e6a66', 0, .12), 'stonel': ('#b0aca2', 0, .1), 'marble': ('#d8d4cc', .2, .06), 'marble2': ('#b8b4aa', .2, .06),
  'wood': ('#8a5a34', 0, .1), 'wood2': ('#6a4426', 0, .1), 'woodl': ('#a8784a', 0, .1), 'plank': ('#9a6a40', 0, .08), 'dark': ('#2a2228', 0, 0), 'black': ('#18141a', .3, 0),
  'iron': ('#5a5e68', .7, 0), 'steel': ('#a8b0bc', .9, 0), 'gold': ('#e8b440', .8, 0), 'brass': ('#c8963a', .7, 0), 'rope': ('#c8a870', 0, .05),
  'cloth_r': ('#b8302a', 0, .05), 'cloth_w': ('#ece4d4', 0, .05), 'cloth_b': ('#3a4aa0', 0, .05), 'cloth_g': ('#2e7a3e', 0, .05), 'cloth_p': ('#7a3a90', 0, .05), 'cloth_o': ('#d0801e', 0, .05),
  'canvas': ('#e0d4b8', 0, .06), 'hay': ('#d8b850', 0, .12), 'soil': ('#5a3e28', 0, .14), 'soil2': ('#4a3220', 0, .14), 'water': ('#3a7ab0', .6, 0), 'g_water': ('#4aa0d0', 0, 0),
  'plaster': ('#d8c8a4', 0, .06), 'plaster2': ('#c8b48c', 0, .06), 'timber': ('#5a3a24', 0, .06), 'g_win': ('#ffcc66', 0, 0), 'winf': ('#4a3424', 0, 0),
  'clay': ('#b8643a', 0, .06), 'potc': ('#b06a40', 0, .06), 'bone': ('#e4dcc4', 0, .05), 'web': ('#d8d8e0', 0, 0), 'snow': ('#f0f4f8', 0, .04),
  'g_fire': ('#ffa030', 0, 0), 'g_fire2': ('#ffe070', 0, 0), 'g_red': ('#ff4a3a', 0, 0), 'g_purple': ('#c070ff', 0, 0), 'g_cyan': ('#6ae8ff', 0, 0), 'g_green': ('#7aff6a', 0, 0), 'g_gold': ('#ffd860', 0, 0),
  'red': ('#d03a3a', .2, 0), 'blue': ('#3a6ad0', .2, 0), 'yellow': ('#f0c840', .1, 0), 'pink': ('#f08ab8', 0, 0), 'white': ('#f4f0ea', 0, 0), 'purple': ('#9a5ad0', .1, 0), 'orange': ('#f08a30', .1, 0),
  'cherry': ('#f4a8c8', 0, .1), 'cherry2': ('#e080a8', 0, .1), 'apple': ('#d83a2a', .3, 0),
}
def mats_of(extra=None):
    out = {}
    for k, (c, met, gr) in {**COL, **(extra or {})}.items():
        c = hexc(c) if isinstance(c, str) else c
        out[k] = (glow_ramp(c), 0) if k.startswith('g_') else (ramp(c), met, gr)
    return out
MATS = mats_of()

def render_prop(fn, W, H, extra=None, foot=4, ss=2, crop=True):
    sc = Scene(); fn(sc)
    buf, names = sc.render(W=W * ss, H=H * ss, S=ss, OX=W / 2, OY=H - foot)
    mats = MATS if not extra else mats_of(extra)
    prio = [i for i, n in enumerate(names) if n.startswith(('g_', 'dark', 'black', 'winf', 'rope', 'web', 'gold', 'iron'))]
    if ss == 2: g, dep, n = reduce2(buf, prio)
    else: raise ValueError
    im = paint(g, dep, n, names, mats, set(names))
    out = Image.fromarray(im, 'RGBA')
    if crop: b = out.getbbox(); out = out.crop(b) if b else out
    return out

# ------------------------------------------------------------------ peças
def canopy(sc, c, rx, ry, rz, g1='leaf', g2='leaf2', n=14, seed=0, r0=None):
    rnd = np.random.default_rng(seed); r0 = r0 or min(rx, ry, rz) * .55
    sc.ell(g1, c, (rx * .82, ry * .82, rz * .82), k=r0 * .5)
    for i in range(n):
        d = nrm(rnd.normal(size=3) * v(1, .8, 1) + v(0, .25, .35)); r = r0 * rnd.uniform(.7, 1.05)
        sc.sphere(g1 if i % 3 else g2, c + d * v(rx, ry, rz) * .78, r)
def trunk(sc, b, t, r0, r1, g='bark', roots=True):
    sc.cone(g, b, t, r0, r1)
    if roots:
        for a in (.3, 2.2, 4.1): sc.cone(g, b + v(0, 1.5, 0), b + v(math.cos(a) * r0 * 2, 0, math.sin(a) * r0 * 1.6), r0 * .55, r0 * .3)
def flame(sc, c, s=1.0, g='g_fire', g2='g_fire2', ph=0):
    sc.pcone(g, c, c + v(math.sin(ph) * 1.5 * s, 14 * s, 0), 5 * s, .3)
    sc.pcone(g2, c + v(0, 1, 2 * s), c + v(math.sin(ph + 1) * 1 * s, 8 * s, 2 * s), 2.6 * s, .2)
def crystal(sc, g, base, d, L, r):
    d = nrm(d); A = look_axis(d)
    sc.cyl(g, base + d * (L * .38), r, L * .4, rr=.1, M=A @ rot_y(R(30))); sc.pcone(g, base + d * (L * .76), base + d * (L + r * 1.2), r * 1.02, .05)
def box_planks(sc, c, half, g='wood', g2='wood2', axis=0, n=4):
    sc.box(g, c, half, rr=.8)
    for i in range(1, n):
        o = -half[axis] + 2 * half[axis] * i / n
        off = v(0, 0, 0); off[axis] = o; hh = list(half); hh[axis] = .35; hh = [x + .3 if j != axis else x for j, x in enumerate(hh)]
        sc.box(g2, c + off, tuple(hh), rr=.1)

# ------------------------------------------------------------------ árvores
def tree_round(seed, rx=58, ry=48, h=70, g1='leaf', g2='leaf2', fruit=None, tr=9):
    def fn(sc):
        trunk(sc, v(0, 0, 0), v(0, h * .7, 0), tr, tr * .7)
        for s_ in (-1, 1): sc.cone('bark', v(0, h * .5, 0), v(s_ * rx * .4, h * .85, -6), tr * .5, tr * .3)
        canopy(sc, v(0, h + ry * .5, -4), rx, ry, rx * .8, g1, g2, n=18, seed=seed)
        if fruit:
            rnd = np.random.default_rng(seed + 9)
            for i in range(14):
                d = nrm(rnd.normal(size=3) + v(0, 0, .9)); sc.sphere(fruit, v(0, h + ry * .5, -4) + d * v(rx, ry, rx * .8) * .95, 3.2)
    return fn
def tree_pine(seed, g1='pine', g2='pine2', H=92, Rb=34, snow=False):
    def fn(sc):
        trunk(sc, v(0, 0, 0), v(0, 22, 0), 5, 4, roots=False)
        for i in range(5):
            y = 14 + i * 15; r = Rb * (1 - i * .17)
            sc.pcone(g1 if i % 2 == 0 else g2, v(0, y, 0), v(0, y + 26, 0), r, .5)
            if snow: sc.pcone('snow', v(0, y + 9, 0), v(0, y + 26, 0), r * .55, .3)
    return fn
def tree_tall(seed, g1='leaf', g2='leaf2', H=110, w=26):
    def fn(sc):
        trunk(sc, v(0, 0, 0), v(0, 30, 0), 5, 4, roots=False)
        canopy(sc, v(0, H * .58, 0), w, H * .42, w * .9, g1, g2, n=16, seed=seed, r0=w * .5)
    return fn
def tree_xmas(sc):
    tree_pine(3, H=120, Rb=40)(sc)
    rnd = np.random.default_rng(5); cols = ['g_red', 'g_gold', 'g_cyan', 'g_purple']
    for i in range(20):
        y = rnd.uniform(18, 92); r = 40 * (1 - (y - 14) / 100) * .95; a = rnd.uniform(-1.3, 1.3)
        sc.sphere(cols[i % 4], v(math.sin(a) * r, y, math.cos(a) * r * .9), 3.0)
    for k in range(5):
        a = k * 2 * math.pi / 5 + math.pi / 2; sc.pcone('g_gold', v(0, 106, 0), v(math.cos(a) * 8, 106 + math.sin(a) * 8, 0), 3, .2)
    sc.cyl('cloth_r', v(-16, 6, 14), 6, 5, rr=1); sc.cyl('cloth_b', v(14, 5, 16), 5, 4, rr=1); sc.box('gold', v(-16, 6, 14), (1.2, 5.2, 6.2), rr=.3)

# ------------------------------------------------------------------ plantas pequenas
def bush(seed, w=14, h=11, g1='leaf', g2='leaf2', flowers=None, fl_n=8, fr=2.0):
    def fn(sc):
        canopy(sc, v(0, h * .8, 0), w, h, w * .8, g1, g2, n=8, seed=seed, r0=min(w, h) * .55)
        sc.box(g1, v(0, -6, 0), (w * 2, 6, w * 2), sub=1)
        if flowers:
            rnd = np.random.default_rng(seed + 3)
            for i in range(fl_n):
                d = nrm(rnd.normal(size=3) * v(1, .7, 1) + v(0, .5, .7)); c = v(0, h * .8, 0) + d * v(w, h, w * .8) * .95
                sc.sphere(flowers[i % len(flowers)], c, fr); sc.sphere('yellow', c + v(0, .3, fr * .7), fr * .35)
    return fn
def tall_grass(seed, w=30, h=60, n=26, g1='grass', g2='grass2'):
    def fn(sc):
        rnd = np.random.default_rng(seed)
        for i in range(n):
            x = rnd.uniform(-w, w) * .8; z = rnd.uniform(-8, 8); L = h * rnd.uniform(.6, 1.0); a = rnd.uniform(-.35, .35)
            sc.pcone(g1 if i % 2 else g2, v(x, 0, z), v(x + math.sin(a) * L * .5, L, z + rnd.uniform(-2, 2)), 2.0, .1)
    return fn
def pot(sc, c, r=8, h=12, g='potc'):
    sc.pcone(g, c, c + v(0, h, 0), r * .7, r); sc.torus(g, c + v(0, h, 0), r, 1.4); sc.cyl('soil', c + v(0, h - .5, 0), r - .8, .6, rr=.2)
def flower_bed(seed, W=90, D=50, flowers=('red', 'pink', 'yellow', 'white', 'purple'), border='stone'):
    def fn(sc):
        sc.box(border, v(0, 4, -D / 2), (W / 2, 4, D / 2), rr=1.5); sc.box('soil', v(0, 6, -D / 2), (W / 2 - 3, 3, D / 2 - 3), rr=1)
        rnd = np.random.default_rng(seed)
        for i in range(int(W * D / 70)):
            x = rnd.uniform(-W / 2 + 6, W / 2 - 6); z = -rnd.uniform(6, D - 6)
            sc.sphere('leaf' if i % 2 else 'leaf2', v(x, 11, z), 4.4)
            sc.sphere(flowers[i % len(flowers)], v(x + 1, 14, z + 2), 2.2)
    return fn
def crop_bed(seed, plant='leaf', fruit=None):
    def fn(sc):
        sc.box('wood', v(0, 3, -34), (20, 3, 34), rr=1); sc.box('soil', v(0, 5, -34), (17.5, 2.6, 31.5), rr=1)
        for r_ in range(5):
            z = -6 - r_ * 13
            for c_ in (-9, 0, 9):
                sc.pcone(plant, v(c_, 7, z), v(c_ - 2, 15, z), 3, .3); sc.pcone(plant, v(c_, 7, z), v(c_ + 2, 14, z + 1), 3, .3)
                if fruit: sc.sphere(fruit, v(c_, 10, z + 2), 2)
    return fn

# ------------------------------------------------------------------ pedras e cristais
def boulder(seed, w=70, h=50, g1='stone', g2='stone2', ore=None):
    def fn(sc):
        rnd = np.random.default_rng(seed)
        sc.ell(g1, v(0, h * .42, -w * .3), (w * .5, h * .55, w * .42), k=6)
        for i in range(6):
            d = nrm(rnd.normal(size=3) * v(1, .5, .7) + v(0, .4, .2)); r = w * rnd.uniform(.22, .32)
            sc.box(g1 if i % 2 else g2, v(0, h * .42, -w * .3) + d * v(w * .4, h * .4, w * .3), (r, r * .8, r * .9), rr=r * .45, M=rot_y(rnd.uniform(0, 3)) @ rot_z(rnd.uniform(-.5, .5)))
        sc.box(g1, v(0, -10, 0), (w, 10, w), sub=1)
        if ore:
            for i in range(7):
                d = nrm(rnd.normal(size=3) * v(1, .6, .6) + v(0, .3, 1)); sc.ell(ore, v(0, h * .42, -w * .3) + d * v(w * .48, h * .5, w * .42), (3, 2.2, 1.6), M=rot_z(i))
    return fn
def crystals(seed, g='g_cyan', g2=None, H=56, n=5, w=1.0):
    def fn(sc):
        rnd = np.random.default_rng(seed); g2_ = g2 or g
        sc.ell('stone2', v(0, 3, -6), (14 * w, 6, 10 * w), k=2)
        for i in range(n):
            a = (i - (n - 1) / 2) / max(1, n - 1); L = H * (1 - abs(a) * .55) * rnd.uniform(.85, 1)
            crystal(sc, g if i % 2 == 0 else g2_, v(a * 18 * w, 2, -6 + rnd.uniform(-3, 3)), v(a * .7, 1, rnd.uniform(-.2, .3)), L, (H / 9) * (1 - abs(a) * .3) * w)
    return fn

# ------------------------------------------------------------------ cidade
def lamp_post(sc):
    sc.cyl('iron', v(0, 2, 0), 5, 2, rr=.8); sc.cone('iron', v(0, 2, 0), v(0, 54, 0), 2.0, 1.4)
    sc.box('iron', v(0, 56, 0), (6, 1.2, 6), rr=.5); sc.box('g_gold', v(0, 62, 0), (4.4, 5.2, 4.4), rr=.6)
    for sx in (-1, 1):
        for sz in (-1, 1): sc.cone('iron', v(sx * 4.8, 57, sz * 4.8), v(sx * 4.8, 67, sz * 4.8), .6, .6)
    sc.pcone('iron', v(0, 67, 0), v(0, 74, 0), 7, .5)
def fence_h(sc):
    for x in (-12, 4): sc.box('wood2', v(x, 14, -2), (2.4, 14, 2.4), rr=.6); sc.pcone('wood2', v(x, 28, -2), v(x, 31, -2), 2.4, .3)
    for y in (10, 20): box_planks(sc, v(0, y, -2), (16, 2.0, 1.2), 'wood', 'wood2', 0, 3)
def fence_v(sc):
    sc.box('wood2', v(0, 14, -2), (2.4, 14, 2.4), rr=.6)
    for y in (10, 20): sc.box('wood', v(0, y, -14), (1.4, 2.0, 14), rr=.6)
def bench(sc):
    for x in (-22, 22): sc.box('iron', v(x, 6, -6), (2, 6, 6), rr=.6)
    box_planks(sc, v(0, 12, -6), (28, 1.6, 7), 'wood', 'wood2', 2, 3); box_planks(sc, v(0, 20, -12), (28, 5, 1.2), 'wood', 'wood2', 1, 2)
def pillar_brazier(sc):
    sc.box('stone2', v(0, 4, -8), (12, 4, 12), rr=1); sc.cyl('stonel', v(0, 24, -8), 7, 18, rr=1); sc.box('stone2', v(0, 43, -8), (11, 2.5, 11), rr=1)
    sc.cyl('iron', v(0, 48, -8), 11, 3.4, rr=1.2); sc.cyl('dark', v(0, 50, -8), 9, 1.4, rr=.3)
def urn(sc):
    sc.cyl('marble2', v(0, 3, 0), 9, 3, rr=1); sc.ell('marble', v(0, 20, 0), (10, 13, 10)); sc.cyl('marble', v(0, 34, 0), 7, 3, rr=1); sc.torus('marble2', v(0, 37, 0), 8, 1.4)
    for i in range(6): a = i * 1.05; sc.sphere('leaf' if i % 2 else 'leaf2', v(math.cos(a) * 5, 41, math.sin(a) * 5), 4.4)
    sc.sphere('red', v(0, 45, 3), 2.4)
def well(sc):
    sc.cyl('stone', v(0, 9, -16), 22, 9, rr=2); sc.cyl('stone', v(0, 11, -16), 18, 10, rr=1, sub=1); sc.cyl('g_water', v(0, 6, -16), 18, .5, rr=.2)
    for x in (-19, 19): sc.box('wood2', v(x, 30, -16), (2.2, 22, 2.2), rr=.5)
    sc.box('wood', v(0, 46, -16), (24, 2, 3), rr=.6)
    for s_ in (-1, 1): sc.box('clay', v(0, 52, -16 + s_ * 7), (25, 1.4, 8.4), rr=.6, M=rot_x(R(s_ * 40)))
    sc.cone('rope', v(0, 46, -16), v(0, 26, -16), .6, .6); sc.cyl('wood', v(0, 24, -16), 3.6, 3, rr=.6)
def anvil(sc):
    sc.box('wood2', v(0, 6, -6), (7, 6, 6), rr=1); sc.box('iron', v(0, 15, -6), (16, 3.4, 5), rr=1)
    sc.pcone('iron', v(14, 15, -6), v(22, 16, -6), 3.6, .5); sc.box('steel', v(0, 18.4, -6), (15, .4, 4.6), rr=.2)
def cauldron(sc):
    for a in (0, 2.1, 4.2): sc.cone('iron', v(math.cos(a) * 14, 0, math.sin(a) * 12 - 12), v(math.cos(a) * 12, 10, math.sin(a) * 10 - 12), 1.6, 1.4)
    sc.sphere('black', v(0, 18, -12), 18); sc.box('black', v(0, 40, -12), (24, 12, 24), sub=1); sc.torus('iron', v(0, 28, -12), 15, 2)
    sc.cyl('g_green', v(0, 27, -12), 14, .8, rr=.3)
    for i in range(3): sc.sphere('g_green', v(-5 + i * 5, 31 + (i % 2) * 2, -12 + i * 2), 2.4)
def stove(sc):
    sc.box('stone', v(0, 18, -14), (30, 18, 14), rr=2); sc.box('stone2', v(0, 37, -14), (31, 2, 15), rr=1)
    sc.box('dark', v(0, 14, 0.5), (12, 10, 1), rr=4); flame(sc, v(0, 6, 1), .7)
    sc.cyl('iron', v(12, 46, -14), 6, 8, rr=1); sc.cyl('iron', v(-12, 41, -12), 7, 3, rr=1)
def portal_arch(sc):
    for x in (-50, 50):
        sc.box('stone2', v(x, 6, -12), (15, 6, 14), rr=2); sc.box('stone', v(x, 64, -12), (12, 60, 11), rr=2)
        for y in range(20, 120, 22): sc.box('stone2', v(x, y, -12), (12.6, 1.4, 11.6), rr=.4)
    pts = [v(math.cos(a) * 50, 124 + math.sin(a) * 40, -12) for a in np.linspace(0, math.pi, 13)]
    for i in range(12): sc.cone('stone', pts[i], pts[i + 1], 11, 11)
    sc.box('g_purple', v(0, 66, -14), (38, 60, 1.6), rr=1); sc.ell('g_purple', v(0, 124, -14), (38, 32, 1.6))
    sc.ell('dark', v(0, 80, -13), (24, 50, 1.4))
    for a in np.linspace(.15, math.pi - .15, 9): sc.sphere('g_purple', v(math.cos(a) * 50, 124 + math.sin(a) * 40, -1), 3.4)
def fountain3d(sc):
    sc.cyl('stone2', v(0, 6, -60), 76, 6, rr=2); sc.cyl('stonel', v(0, 13, -60), 74, 4, rr=2); sc.cyl('stone2', v(0, 14, -60), 66, 5, rr=1, sub=1)
    sc.cyl('g_water', v(0, 11, -60), 66, .6, rr=.2)
    sc.cyl('marble', v(0, 34, -60), 8, 22, rr=2); sc.cyl('marble2', v(0, 58, -60), 30, 3, rr=2); sc.cyl('g_water', v(0, 60, -60), 26, .6, rr=.2)
    sc.cyl('marble', v(0, 72, -60), 5, 12, rr=1.5); sc.sphere('gold', v(0, 88, -60), 6)
    for i in range(10): a = i * .628; sc.cone('g_water', v(math.cos(a) * 26, 60, math.sin(a) * 26 - 60), v(math.cos(a) * 34, 26, math.sin(a) * 34 - 60), 1.4, 1.0)
    for i in range(16): a = i * .393; sc.box('stone', v(math.cos(a) * 72, 17, math.sin(a) * 72 - 60), (5, 2, 3), rr=1, M=rot_y(-a))
def stall(cols, goods, seed):
    def fn(sc):
        for x in (-42, 42):
            for z in (-6, -40): sc.box('wood2', v(x, 34, z), (2.4, 34, 2.4), rr=.6)
        box_planks(sc, v(0, 22, -12), (46, 10, 10), 'wood', 'wood2', 0, 5); sc.box('woodl', v(0, 33, -12), (47, 1.4, 11), rr=.6)
        for i in range(10):
            x = -40 + i * 9; sc.box(cols[i % 2], v(x, 70, -22), (4.6, 1.2, 22), rr=.6, M=rot_x(R(-14)))
            sc.box(cols[i % 2], v(x, 62, 2.5), (4.6, 6, .8), rr=.4)
        rnd = np.random.default_rng(seed)
        for i in range(10):
            x = -38 + i * 8.4; g = goods[i % len(goods)]
            if i % 3 == 0: sc.sphere(g, v(x, 38, -8), 4)
            elif i % 3 == 1: sc.cyl(g, v(x, 39, -10), 3, 5, rr=1); sc.cyl('cloth_w', v(x, 45, -10), 1.4, 1, rr=.4)
            else: sc.box(g, v(x, 37.5, -9), (3.6, 3.6, 3.6), rr=1)
    return fn
def barrel(sc, c, r=11, h=13, g='wood', band='iron', lid=True):
    sc.cyl(g, c + v(0, h, 0), r, h, rr=2.2)
    for y in (3, h, 2 * h - 3): sc.torus(band, c + v(0, y, 0), r + .2, .9)
    if lid: sc.cyl('woodl', c + v(0, 2 * h - .2, 0), r - 1.6, .6, rr=.3)
def barrels_stack(seed):
    def fn(sc):
        barrel(sc, v(0, 0, -10), 12, 13); barrel(sc, v(0, 26, -10), 11, 12)
    return fn
def barrel_single(seed, kind=0):
    def fn(sc):
        if kind == 0: barrel(sc, v(0, 0, -10), 12, 11)
        elif kind == 1: box_planks(sc, v(0, 11, -10), (12, 11, 11), 'wood', 'wood2', 0, 3)
        elif kind == 2: sc.cyl('wood', v(0, 12, -14), 11, 12, rr=2, M=rot_z(R(90))); [sc.torus('iron', v(x, 12, -14), 12, .9, M=rot_z(R(90))) for x in (-8, 8)]
        else: barrel(sc, v(0, 0, -10), 12, 11, g='wood2', band='brass'); sc.sphere('apple' if kind == 3 else 'yellow', v(0, 23, -10), 5)
    return fn
def crates(sc):
    box_planks(sc, v(-22, 14, -16), (14, 14, 14), 'wood', 'wood2', 0, 3); box_planks(sc, v(8, 14, -16), (14, 14, 14), 'woodl', 'wood2', 1, 3)
    box_planks(sc, v(-8, 42, -18), (12, 12, 12), 'wood', 'wood2', 0, 3); barrel(sc, v(34, 0, -14), 11, 12)
def chest(sc, tall=False):
    if tall:
        sc.box('wood', v(0, 26, -8), (11, 26, 8), rr=1.5)
        for y in (10, 26, 42): sc.box('iron', v(0, y, -8), (11.4, 1.2, 8.4), rr=.3)
        sc.box('gold', v(0, 30, 0.4), (2.4, 3, .6), rr=.4)
    else:
        sc.box('wood', v(0, 10, -12), (24, 10, 12), rr=1.5); sc.cyl('wood', v(0, 20, -12), 12, 24, rr=1.4, M=rot_z(R(90)))
        for x in (-16, 16): sc.box('gold', v(x, 14, -12), (1.6, 14, 12.8), rr=.4)
        sc.box('gold', v(0, 18, 0.6), (3, 3.6, .8), rr=.5); sc.box('dark', v(0, 17, 1.4), (.8, 1.4, .4), rr=.1)
def cart(sc, full=0):
    box_planks(sc, v(0, 18, -14), (24, 8, 13), 'wood', 'wood2', 0, 4)
    for s_ in (-1, 1): sc.cyl('wood2', v(s_ * 16, 10, -1), 9, 1.8, rr=.8, M=rot_x(R(90))); sc.torus('iron', v(s_ * 16, 10, .4), 8.4, .9, M=rot_x(R(90)))
    sc.cone('wood2', v(24, 16, -14), v(38, 6, -14), 1.6, 1.6)
    if full == 0:
        for i in range(5): sc.ell('stone' if i % 2 else 'stone2', v(-14 + i * 7, 28, -14 + (i % 2) * 3), (5, 4, 5))
    else:
        for i in range(4): sc.ell('hay', v(-12 + i * 8, 28, -14), (6, 5, 9))
def tent(sc):
    c = v(0, 0, -44); sc.pcone('canvas', c, c + v(0, 104, 0), 54, .8); sc.pcone('cloth_r', c + v(0, 70, 0), c + v(0, 104, 0), 20, .6)
    for k in range(8): a = k * math.pi / 4; sc.cone('canvas', c + v(math.cos(a) * 51, 4, math.sin(a) * 51), c + v(0, 100, 0), .9, .6) if math.sin(a) > -.2 else None
    sc.ell('dark', c + v(0, 22, 46), (12, 24, 6)); sc.box('canvas', c + v(-9, 24, 47), (5, 22, 3), rr=1, M=rot_z(R(10)))
    sc.cone('wood2', c + v(0, 100, 0), c + v(0, 116, 0), 1.6, 1.2); sc.box('cloth_r', c + v(6, 112, 0), (6, 3, .5), rr=.2)
    for s_ in (-1, 1): sc.cone('rope', c + v(s_ * 40, 30, 30), c + v(s_ * 62, 0, 44), .5, .5)
def rowboat(sc, k=0):
    pts = [v(-44 + i * 11, 10 - abs(i - 4) ** 1.6 * .3, -14) for i in range(9)]
    sc.ell('wood', v(0, 10, -14), (44, 9, 15), k=2); sc.ell('wood', v(0, 15, -14), (40, 6, 12.5), sub=1); sc.ell('wood2', v(0, 9.5, -14), (38, 1.2, 11))
    sc.box('wood', v(0, -6, -14), (60, 6, 30), sub=1)
    for x in (-14, 14): sc.box('woodl', v(x, 12, -14), (3, 1.2, 12), rr=.4)
    sc.cone('woodl', v(-6, 16, -20), v(36, 12, -4), .9, .9); sc.box('woodl', v(38, 12, -3), (4, 1, 2), rr=.4)
def lion(sc, side):
    s_ = side; sc.box('marble2', v(0, 6, -16), (24, 6, 14), rr=1.6)
    sc.ell('marble', v(-s_ * 6, 20, -16), (14, 8, 9)); sc.sphere('marble', v(s_ * 8, 30, -14), 9)
    sc.ell('marble2', v(s_ * 8, 30, -12), (10, 10, 7)); sc.ell('marble', v(s_ * 13, 27, -10), (4, 4, 4))
    for z in (-10, -22): sc.cone('marble', v(s_ * 10, 12, z + 2), v(s_ * 12, 26, z + 2), 3, 3)
    sc.cone('marble', v(-s_ * 18, 18, -16), v(-s_ * 24, 30, -18), 1.6, 1.4)
def sword_statue(sc):
    sc.box('stone2', v(0, 6, -26), (54, 6, 26), rr=2); sc.box('stone', v(0, 16, -26), (40, 5, 20), rr=2)
    boulder(8, 60, 40, 'stone', 'stone2')(sc)
    sc.box('steel', v(0, 70, -20), (3.4, 34, 1.2), rr=.4); sc.box('gold', v(0, 100, -20), (14, 2.4, 3), rr=.8); sc.cone('wood2', v(0, 103, -20), v(0, 116, -20), 2, 2); sc.sphere('gold', v(0, 118, -20), 3.4)
def goddess(sc):
    sc.box('stone2', v(0, 5, -10), (16, 5, 12), rr=1.2); sc.cyl('marble', v(0, 14, -10), 8, 5, rr=1)
    sc.cone('marble', v(0, 18, -10), v(0, 40, -10), 8, 4.4); sc.sphere('marble', v(0, 46, -10), 5)
    for s_ in (-1, 1): sc.cone('marble2', v(s_ * 4, 38, -10), v(s_ * 9, 52, -8), 1.6, 1.3)
    sc.ell('marble2', v(0, 47, -12), (6, 6, 4)); sc.torus('gold', v(0, 52, -10), 4, .8)
def dragon_statue(sc):
    sc.box('stone2', v(0, 5, -16), (24, 5, 16), rr=1.4)
    sc.ell('stone', v(0, 18, -16), (14, 9, 10)); sc.cone('stone', v(6, 22, -12), v(14, 40, -8), 6, 4); sc.ell('stone', v(16, 42, -6), (7, 5, 9))
    for s_ in (-1, 1): sc.ell('stone2', v(-4, 28, -16 + s_ * 8), (12, 3, 6), M=rot_x(R(s_ * 30)) @ rot_z(R(30)))
    sc.cone('stone', v(-12, 16, -16), v(-24, 10, -20), 4, 1.4)
def hay(sc): sc.cyl('hay', v(0, 11, -10), 13, 11, rr=4, M=rot_z(R(90))); [sc.torus('rope', v(x, 11, -10), 11.6, .7, M=rot_z(R(90))) for x in (-5, 5)]
def holly(sc):
    for i in range(9): x = -42 + i * 10.5; sc.ell('leafd' if i % 2 else 'leaf2', v(x, 14 + math.sin(i) * 2, 0), (7, 5, 3)); sc.sphere('g_red', v(x + 3, 12, 3), 2)
def wreath(sc): sc.torus('leafd', v(0, 15, 0), 10, 4.4, M=rot_x(R(90))); [sc.sphere('g_red', v(math.cos(a) * 10, 15 + math.sin(a) * 10, 4), 1.8) for a in np.linspace(0, 6, 7)]; sc.ell('cloth_r', v(0, 5, 4), (5, 3, 1.4))
def planter(w=40, h=14, g='wood', plants=('leaf', 'leaf2'), fl=('red', 'yellow')):
    def fn(sc):
        box_planks(sc, v(0, h / 2, -10), (w / 2, h / 2, 9), g, 'wood2', 0, 3)
        for i in range(int(w / 7)):
            x = -w / 2 + 5 + i * 7; sc.sphere(plants[i % 2], v(x, h + 4, -10), 5); sc.sphere(fl[i % len(fl)], v(x + 1, h + 8, -7), 2.4)
    return fn
def potted(kind=0):
    def fn(sc):
        pot(sc, v(0, 0, -6), 9, 14)
        if kind == 0:
            sc.cone('bark', v(0, 12, -6), v(0, 38, -6), 1.6, 1.2); canopy(sc, v(0, 46, -6), 11, 12, 10, 'leaf', 'leaf2', 8, 2, 6)
        else:
            for i in range(7): a = i * .9; sc.pcone('leaf' if i % 2 else 'leafl', v(0, 13, -6), v(math.cos(a) * 9, 30 + (i % 3) * 5, math.sin(a) * 7 - 6), 3, .2)
            sc.sphere('pink', v(3, 33, -2), 3)
    return fn

# ------------------------------------------------------------------ dungeon
def column(g='stone', g2='stone2', glow=None):
    def fn(sc):
        sc.box(g2, v(0, 5, -8), (13, 5, 12), rr=1.2); sc.cyl(g, v(0, 40, -8), 9, 32, rr=1.6)
        for i in range(6): a = i * 1.047; sc.box(g2, v(math.cos(a) * 9, 40, math.sin(a) * 9 - 8), (.8, 30, .8), rr=.3)
        sc.box(g2, v(0, 74, -8), (13, 4, 12), rr=1.2); sc.box(g, v(0, 79, -8), (14.5, 2.4, 13), rr=1)
        if glow: sc.box(glow, v(0, 40, 1.4), (1.6, 18, .6), rr=.4)
    return fn
def brazier(ice=False):
    def fn(sc):
        g = 'stonel' if not ice else 'snow'
        sc.box('stone2', v(0, 4, -8), (12, 4, 11), rr=1); sc.cyl('iron', v(0, 24, -8), 5, 18, rr=1)
        sc.cyl('iron', v(0, 44, -8), 12, 4, rr=1.4); sc.cyl('dark', v(0, 47, -8), 10, 1.4, rr=.3)
        flame(sc, v(0, 46, -6), .9, 'g_cyan' if ice else 'g_fire', 'g_fire2' if not ice else 'white')
    return fn
def banner(col):
    def fn(sc):
        sc.cone('iron', v(-15, 72, -2), v(15, 72, -2), 1.2, 1.2)
        sc.box(col, v(0, 44, -2), (12, 27, .8), rr=.4); sc.pcone(col, v(-12, 17, -2), v(0, 9, -2), 1.0, .5); sc.pcone(col, v(12, 17, -2), v(0, 9, -2), 1.0, .5)
        sc.box(col, v(0, 14, -2), (12, 3, .8), rr=.3, sub=1)
        sc.torus('gold', v(0, 50, -1), 6, 1.2, M=rot_x(R(90))); sc.sphere('gold', v(0, 50, -.6), 2.0); sc.box('gold', v(0, 70, -1.6), (13, 1.2, .8), rr=.3)
    return fn
def spikes(g='steel'):
    def fn(sc):
        sc.box('stone2', v(0, 2, -14), (15, 2, 14), rr=1)
        for i in range(3):
            for j in range(3): sc.pcone(g, v(-9 + i * 9, 3, -5 - j * 9), v(-9 + i * 9, 18 + (i + j) % 2 * 4, -5 - j * 9), 2.6, .1)
    return fn
def web(sc):
    c = v(0, 30, 0)
    for k in range(8): a = k * math.pi / 4; sc.cone('web', c, c + v(math.cos(a) * 28, math.sin(a) * 28, 0), .9, .7)
    for r in (8, 15, 22):
        pts = [c + v(math.cos(k * math.pi / 4) * r, math.sin(k * math.pi / 4) * r, 0) for k in range(9)]
        for i in range(8): sc.cone('web', pts[i], pts[i + 1], .75, .75)
def sconce(sc):
    sc.box('iron', v(0, 30, -4), (3, 6, 1.6), rr=.6); sc.cone('iron', v(0, 30, -3), v(0, 36, 4), 1, 1); sc.cyl('iron', v(0, 37, 4), 3.4, 1.4, rr=.5); flame(sc, v(0, 38, 4), .55)
def mushrooms(cap, spot='white'):
    def fn(sc):
        for i, (x, z, s) in enumerate(((-6, -6, 1), (6, -10, .7), (0, -16, .55))):
            sc.cone('cloth_w', v(x, 0, z), v(x, 12 * s, z), 2.6 * s, 2.2 * s); sc.ell(cap, v(x, 13 * s, z), (8 * s, 5 * s, 8 * s)); sc.box(cap, v(x, 9 * s, z), (9 * s, 3 * s, 9 * s), sub=1)
            for k in range(3): sc.sphere(spot, v(x + (k - 1) * 3 * s, 16.5 * s, z + 2 * s), 1.2 * s)
    return fn
def bones(sc):
    sc.ell('bone', v(0, 5, -8), (6, 5.4, 6)); [sc.ell('dark', v(s_ * 2.2, 5.4, -3), (1.4, 1.4, .6)) for s_ in (-1, 1)]
    for a, x in ((.4, -12), (-.6, 10), (1.4, 2)): sc.cone('bone', v(x - math.cos(a) * 7, 2, -10 - math.sin(a) * 4), v(x + math.cos(a) * 7, 2, -10 + math.sin(a) * 4), 1.4, 1.4)
    for i in range(3): sc.torus('bone', v(14, 3, -16 + i * 2), 4 - i * .6, .7, M=rot_z(R(70)))

# ------------------------------------------------------------------ catálogo (nome → (função, tamanho aproximado do quadro))
FLOW = [('red',), ('pink',), ('yellow',), ('white',), ('purple',), ('orange',), ('red', 'white'), ('pink', 'white'), ('yellow', 'orange'), ('purple', 'pink'), ('blue',), ('blue', 'white')]
CATALOG = {}
def C(name, fn, W, H, extra=None): CATALOG[name] = (fn, W, H, extra)
C('big1', tree_round(1, 56, 46, 64), 150, 170); C('big2', tree_round(2, 56, 46, 64, 'leafd', 'leafd2'), 150, 170)
C('big3', tree_round(3, 66, 40, 56), 170, 150); C('big4', tree_round(4, 66, 40, 56, 'leafd', 'leafd2'), 170, 150)
C('oak', tree_round(5, 50, 42, 56, 'leaf2', 'leafd', tr=10), 140, 150); C('maple0', tree_round(6, 100, 82, 110, 'leaf', 'leafl', tr=16), 260, 300)
C('apple0', tree_round(7, 32, 28, 34, 'leaf', 'leaf2', fruit='apple', tr=5), 90, 100); C('cherry0', tree_round(8, 34, 28, 36, 'cherry', 'cherry2', tr=5), 95, 104)
for i, (g1, g2) in enumerate((('pine', 'pine2'), ('leafd', 'pine2'), ('pine2', 'leafd2'))): C(f'pine{i}', tree_pine(i, g1, g2), 84, 110)
for i, (g1, g2, H_, w_) in enumerate((('leaf', 'leaf2', 120, 22), ('leafd', 'leaf2', 106, 22), ('leafy', 'leaf', 120, 24), ('leaf2', 'leafd', 92, 22))): C(f'tall{i}', tree_tall(i, g1, g2, H_, w_), 70, 132)
C('xtree0', tree_xmas, 100, 150)
for i in range(10): C(f'bush{i}', bush(10 + i, 12 + i % 3, 9 + i % 4, ['leaf', 'leafd', 'leaf2', 'leafl'][i % 4], ['leaf2', 'leafd2', 'leafd', 'leaf'][i % 4]), 36, 34)
for i in range(24): C(f'flowering{i}', bush(40 + i, 16, 11, ['leaf', 'leaf2', 'leafd'][i % 3], ['leaf2', 'leafd', 'leaf'][i % 3], FLOW[i % 12], 9, 2.3), 44, 36)
for i in range(1, 13):
    if i in (2, 3): C(f'mixed{i}', tall_grass(60 + i, 10, 44 if i == 2 else 38, 12, 'leaf', 'leafl'), 32, 60)
    else: C(f'mixed{i}', bush(70 + i, 10, 8, ['leafl', 'leaf', 'leafy'][i % 3], 'leaf2', FLOW[(i * 5) % 12], 5, 1.8), 30, 30)
C('tgrass0', tall_grass(1, 30, 70, 30), 80, 92); C('tgrass1', tall_grass(2, 24, 52, 22), 68, 70)
C('sfbed0', flower_bed(3, 84, 86), 100, 115); C('sfbed20', flower_bed(4, 84, 86, ('purple', 'white', 'pink')), 100, 115); C('fbed0', flower_bed(5, 200, 120), 215, 155)
C('planted0', potted(0), 44, 62); C('planted1', planter(48, 12), 58, 36); C('planted3', potted(1), 36, 46)
C('potted0', potted(0), 34, 66); C('potted1', potted(1), 32, 56)
for i in range(4): C(f'beds{i}', crop_bed(i, ['leaf', 'leafl', 'leaf2', 'leafy'][i], [None, 'red', None, 'orange'][i]), 52, 92)
C('hay0', hay, 36, 30); C('holly0', holly, 100, 36); C('wreath0', wreath, 34, 34); C('wreath1', wreath, 32, 32)
C('boulder0', boulder(1, 140, 90), 165, 112); C('mboulder0', boulder(2, 82, 58, ore='steel'), 96, 76); C('rcluster0', boulder(3, 80, 40, 'stone2', 'stone', ore='gold'), 94, 58)
for c, g in (('b', 'g_cyan'), ('g', 'g_green'), ('p', 'g_purple'), ('r', 'g_red')):
    C(f'{c}cry0', crystals(ord(c), g, H=44, n=3, w=1.3), 40, 64); C(f'{c}cry1', crystals(ord(c) + 1, g, H=96, n=5, w=1.15), 68, 124)
C('grcry1', crystals(9, 'g_green', 'g_cyan', H=70, n=3, w=.7), 42, 90); C('grcry0', crystals(10, 'g_green', H=58, n=2, w=.8), 32, 92)
C('lamp0', lamp_post, 26, 78); C('fenceH', fence_h, 34, 34); C('fenceV', fence_v, 12, 48); C('bench', bench, 64, 34); C('pillar', pillar_brazier, 32, 62)
C('urn0', urn, 30, 58); C('well0', well, 66, 70); C('anvil', anvil, 44, 32); C('cauldron', cauldron, 50, 44); C('stove', stove, 68, 60); C('portal', portal_arch, 132, 180)
C('fountain', fountain3d, 164, 150)
for nm, cols, goods in (('stall_p', ('cloth_r', 'cloth_w'), ('red', 'blue', 'yellow')), ('stall_g', ('cloth_b', 'cloth_w'), ('red', 'blue', 'g_green', 'yellow', 'purple')), ('stall_f', ('cloth_g', 'cloth_w'), ('orange', 'apple', 'yellow')),
                        ('stall_t', ('cloth_p', 'cloth_w'), ('purple', 'blue', 'pink')), ('stall_c', ('cloth_o', 'cloth_w'), ('wood', 'woodl', 'canvas'))):
    C(nm, stall(cols, goods, len(nm)), 100, 104)
for i in range(4): C(f'barrels1{i}', barrels_stack(i), 30, 66)
for i in range(7): C(f'barrels2{i}', barrel_single(i, [0, 1, 2, 3, 0, 1, 3][i]), 30, 30)
C('crates0', crates, 98, 68); C('chest20', lambda sc: chest(sc, True), 30, 60); C('chest21', chest, 62, 34)
C('carts0', lambda sc: cart(sc, 0), 80, 50); C('carts1', lambda sc: cart(sc, 1), 80, 50); C('tent0', tent, 128, 160)
C('rowboat0', rowboat, 96, 50); C('rowboat1', lambda sc: rowboat(sc, 1), 96, 50)
C('lionL', lambda sc: lion(sc, 1), 66, 64); C('lionR', lambda sc: lion(sc, -1), 66, 64); C('sword0', sword_statue, 130, 124); C('goddess0', goddess, 42, 60); C('sdragon0', dragon_statue, 56, 54)
# dungeon
C('column', column(), 32, 86); C('columnI', column('snow', 'stonel', 'g_cyan'), 32, 86); C('columnR', column('stone2', 'dark', 'g_red'), 32, 86)
C('brazier', brazier(), 32, 70); C('brazierI', brazier(True), 32, 70)
C('bannerR', banner('cloth_r'), 32, 80); C('bannerP', banner('cloth_p'), 32, 80); C('bannerG', banner('cloth_g'), 32, 80)
C('spikeI', spikes('snow'), 34, 28); C('spikeR', spikes('iron'), 34, 28); C('web', web, 60, 64); C('sconce', sconce, 16, 50)
C('mushG', mushrooms('g_green'), 30, 26); C('mushP', mushrooms('g_purple'), 30, 26); C('mushR', mushrooms('red'), 30, 26); C('bones', bones, 40, 22)

def flame_frames(n=4, W=32, H=64):
    """chamas desenhadas em 2D: línguas onduladas com contorno vermelho, laranja, amarelo e núcleo branco"""
    out = []; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    cols = [(120, 24, 10), (214, 64, 18), (250, 140, 30), (255, 206, 70), (255, 246, 196)]
    for f in range(n):
        ph = f / n * 2 * math.pi; t = (H - 4 - yy) / (H - 10)          # 0 na base, 1 no topo
        sway = np.sin(t * 5 + ph) * 3.2 * t + np.sin(t * 11 - ph * 2) * 1.0 * t
        cx = W / 2 + sway; width = np.clip(1 - t, 0, None) ** .55 * 11 * (1 + .12 * math.sin(ph * 2)) * np.clip(t * 6, 0, 1) ** .5
        d = np.abs(xx - cx) / np.maximum(width, .01)
        tongue = np.zeros_like(d)
        for k, (off, hh) in enumerate(((-5, .62), (5, .7))):
            t2 = (H - 4 - yy) / (H * hh); cx2 = W / 2 + off * (1 - t2) + np.sin(t2 * 7 + ph + k * 2) * 2 * t2; w2 = np.clip(1 - t2, 0, None) ** .6 * 5 * np.clip(t2 * 6, 0, 1) ** .5
            tongue = np.maximum(tongue, np.where((t2 >= 0) & (t2 <= 1), 1 - np.abs(xx - cx2) / np.maximum(w2, .01), 0))
        v_ = np.where((t >= 0) & (t <= 1), 1 - d, 0); v_ = np.maximum(v_, tongue * .8); v_ = np.clip(v_, 0, 1)
        lvl = np.zeros((H, W), int) - 1
        for i, th in enumerate((.02, .22, .45, .68, .86)): lvl = np.where(v_ * (1.15 - t * .5) > th, i, lvl)
        im = np.zeros((H, W, 4), np.uint8)
        for i, c in enumerate(cols): im[lvl == i] = c + (255,)
        out.append(Image.fromarray(im, 'RGBA'))
    return out

def build(names=None):
    out = {}
    for k, (fn, W, H, ex) in CATALOG.items():
        if names and k not in names: continue
        out[k] = render_prop(fn, W, H, ex)
    return out


# ------------------------------------------------------------------ casas e templo (modelos 3D completos)
EL = R(30)
def proj(p, OX, OY): return OX + p[0], OY - (p[1] * math.cos(EL) - p[2] * math.sin(EL))
ROOFS = {}
def roof_mats(roof):
    r = tuple(int(x) for x in roof); r2 = tuple(int(x * .82) for x in roof); r3 = tuple(min(255, int(x * 1.12)) for x in roof)
    return {'roof': (r, 0, .08), 'roof2': (r2, 0, .08), 'roof3': (r3, 0, .08)}
def gable_roof(sc, W, Dp, Hw, Hr, ov=10, rows=9):
    """telhado de duas águas com fileiras de telhas"""
    for side in (1, -1):
        z0 = ov if side == 1 else -Dp - ov; z1 = -Dp / 2
        a = v(0, Hw - 2, z0); b = v(0, Hw + Hr, z1); d = nrm(b - a); L = np.linalg.norm(b - a)
        A = look_axis(d)
        if side == 1:
            for i in range(rows):
                t0 = i / rows; c = a + (b - a) * (t0 + .5 / rows)
                sc.box('roof' if i % 2 else 'roof2', c + A @ v(0, 0, 1.4 + i * .05), (W / 2 + ov, L / rows / 2 + 1.6, 2.2), rr=1.2, M=A)
                for j in range(int((W + 2 * ov) / 26)):
                    x = -W / 2 - ov + 13 + j * 26 + (i % 2) * 13
                    if abs(x) < W / 2 + ov - 4: sc.box('roof3', c + A @ v(0, 0, 3.4) + v(x, 0, 0), (.9, L / rows / 2, .8), rr=.3, M=A)
        else:
            sc.box('roof2', (a + b) / 2, (W / 2 + ov, L / 2, 2.4), rr=1.2, M=A)
    sc.box('timber', v(0, Hw + Hr + 1, -Dp / 2), (W / 2 + ov + 1, 2.6, 3.2), rr=1)
def window(sc, c, w=13, h=16, lit=True):
    sc.box('winf', c, (w / 2 + 2, h / 2 + 2, 1.2), rr=.6); sc.box('winf', c + v(0, 0, .8), (w / 2, h / 2, .6), rr=.3, sub=1); sc.box('g_win' if lit else 'dark', c + v(0, 0, .2), (w / 2, h / 2, .6), rr=.3)
    sc.box('winf', c + v(0, 0, 1.0), (.8, h / 2, .5), rr=.2); sc.box('winf', c + v(0, 0, 1.0), (w / 2, .8, .5), rr=.2)
    sc.box('winf', c + v(0, -h / 2 - 2.6, 2), (w / 2 + 3, 1.2, 2.6), rr=.4)
    for i in range(3): sc.sphere(['red', 'pink', 'yellow'][i % 3], c + v(-w / 2 + 2 + i * (w / 2 - 1), -h / 2 - .6, 3.6), 1.8)
def house_model(tw, th, roof, wall, seed, sign=None, chim=True, xmas=True):
    w = tw * 32; W = w - 22; Dp = 72 + th * 6; Hw = 70; Hr = 46 + th * 3
    WIN = []
    def fn(sc):
        # alicerce de pedra
        for i in range(int(W / 18) + 1):
            x = -W / 2 + 6 + i * 18
            if x < W / 2 - 4: sc.box('stone' if i % 2 else 'stone2', v(x + 4, 7, 1), (8.4, 7, 3), rr=2)
        sc.box('stone2', v(0, 7, -Dp / 2), (W / 2, 7, Dp / 2), rr=2)
        sc.box('plaster', v(0, Hw / 2 + 7, -Dp / 2), (W / 2 - 1, Hw / 2 - 7, Dp / 2 - 1), rr=1)
        # enxaimel
        for x in [-W / 2 + 2, W / 2 - 2] + [-W / 2 + 2 + i * W / 4 for i in range(1, 4)]:
            sc.box('timber', v(x, Hw / 2 + 7, 0), (2.4, Hw / 2 - 7, 1.2), rr=.4)
        sc.box('timber', v(0, 15, .2), (W / 2, 2, 1.2), rr=.4); sc.box('timber', v(0, Hw - 1, .2), (W / 2, 2.2, 1.2), rr=.4); sc.box('timber', v(0, 44, .2), (W / 2, 1.6, 1.0), rr=.4)
        for i in range(4):
            x0 = -W / 2 + 2 + i * W / 4; x1 = x0 + W / 4
            if abs((x0 + x1) / 2) > 20: sc.cone('timber', v(x0 + 2, 46, .3), v(x1 - 2, Hw - 3, .3), 1.2, 1.2)
        # porta
        sc.box('winf', v(0, 30, .6), (15, 23, 1.4), rr=3); sc.cyl('winf', v(0, 52, .6), 15, 1.4, rr=.5, M=rot_x(R(90)))
        for i in range(5): sc.box('plank', v(-10 + i * 5, 32, 1.8), (2.2, 22, .6), rr=.3)
        sc.cyl('plank', v(0, 52, 1.8), 12.5, .6, rr=.3, M=rot_x(R(90))); sc.sphere('gold', v(8, 32, 2.8), 1.4)
        sc.box('stone', v(0, 4, 6), (18, 4, 6), rr=1.5)
        if xmas: sc.torus('leafd', v(0, 46, 3.4), 5.6, 2.2, M=rot_x(R(90))); [sc.sphere('g_red', v(math.cos(a) * 5.6, 46 + math.sin(a) * 5.6, 5.4), 1.2) for a in np.linspace(0, 6, 6)]
        # janelas
        xs = [-W / 4 - 4, W / 4 + 4] if tw <= 7 else [-W * 3 / 8, -W / 6, W / 6, W * 3 / 8]
        for x in xs: window(sc, v(x, 40, .8)); WIN.append(v(x, 40, 1))
        # telhado
        gable_roof(sc, W, Dp, Hw, Hr)
        if xmas:
            for i in range(int(W / 14)): x = -W / 2 + 7 + i * 14; sc.sphere(['g_red', 'g_gold', 'g_green', 'g_cyan'][i % 4], v(x, Hw - 5, 12), 1.6)
        if chim:
            cx = W / 4; sc.box('stone', v(cx, Hw + Hr * .7, -Dp * .62), (8, Hr * .55, 8), rr=1.5); sc.box('stone2', v(cx, Hw + Hr * 1.22, -Dp * .62), (9.6, 2.4, 9.6), rr=1)
            WIN.append(('chim', v(cx, Hw + Hr * 1.3, -Dp * .62)))
        if sign:
            sc.cone('iron', v(-26, 62, 1), v(-26, 62, 12), .8, .8); sc.box('wood', v(-26, 52, 12), (9, 7, 1.2), rr=1.2); sc.box(sign, v(-26, 52, 13.6), (4.4, 3.6, .8), rr=1)
    return fn, WIN, w, Dp, Hw, Hr
def render_house(tw, th, roof, wall, seed, sign=None, chim=True, xmas=True):
    fn, WIN, w, Dp, Hw, Hr = house_model(tw, th, roof, wall, seed, sign, chim, xmas)
    Hc = int(Hw * .87 + Dp * .5 + Hr * .87 + 80); OX = w / 2; OY = Hc - 4
    extra = {**roof_mats(roof), 'plaster': (wall[1], 0, .06), 'plaster2': (wall[0], 0, .06)}
    im = render_prop(fn, w, Hc, extra, crop=False)
    top = (im.getbbox() or (0, 0, w, Hc))[1]; im = im.crop((0, top, w, Hc))
    wins = []; chim_ = None
    for it in WIN:
        if isinstance(it, tuple): x, y = proj(it[1], OX, OY); chim_ = (x, y - top)
        else: x, y = proj(it, OX, OY); wins.append((x, y - top))
    return im, wins, chim_, OY - top
def temple_model():
    W = 520; Dp = 150; Hw = 120; Hr = 70; WIN = []
    def fn(sc):
        for i in range(4): sc.box('stone2' if i % 2 else 'stone', v(0, 3 + i * 5, 16 - i * 5), (W / 2 * .5 - i * 6 + 60, 2.6, 6), rr=1.2)
        sc.box('stone2', v(0, 10, -Dp / 2), (W / 2, 10, Dp / 2), rr=2)
        sc.box('stonel', v(0, Hw / 2 + 10, -Dp / 2), (W / 2 - 2, Hw / 2 - 2, Dp / 2 - 2), rr=2)
        for j in range(int(Hw / 14)):
            y = 18 + j * 14
            for i in range(int(W / 34) + 1):
                x = -W / 2 + 14 + i * 34 + (j % 2) * 17
                if abs(x) < W / 2 - 8 and not (abs(x) < 52 and y < 112): sc.box('stone' if (i + j) % 3 else 'stone2', v(x, y, .6), (16, 6.4, 1.4), rr=1.6)
        for x in (-W / 2 + 8, W / 2 - 8, -64, 64): sc.box('stone2', v(x, Hw / 2 + 10, 3), (8, Hw / 2, 4), rr=1.6)
        # portão
        sc.box('stone2', v(0, 52, 2), (52, 44, 3), rr=2); sc.cyl('stone2', v(0, 96, 2), 52, 3, rr=1, M=rot_x(R(90)))
        sc.box('winf', v(0, 48, 4), (40, 40, 1.6), rr=2); sc.cyl('winf', v(0, 88, 4), 40, 1.6, rr=.5, M=rot_x(R(90)))
        for i in range(8): sc.box('plank', v(-35 + i * 10, 50, 5.6), (4.4, 38, .8), rr=.5)
        sc.cyl('plank', v(0, 88, 5.6), 37, .8, rr=.3, M=rot_x(R(90)))
        for y in (30, 70): sc.box('iron', v(0, y, 6.8), (40, 2, .6), rr=.3)
        for s_ in (-1, 1): sc.torus('brass', v(s_ * 8, 54, 7), 3, .7, M=rot_x(R(90)))
        # janelas altas
        for x in (-210, -160, -110, 110, 160, 210):
            sc.box('winf', v(x, 70, 1.6), (11, 26, 1.6), rr=1); sc.cyl('winf', v(x, 96, 1.6), 11, 1.6, rr=.4, M=rot_x(R(90)))
            sc.box('g_win', v(x, 70, 2.8), (8, 24, .6), rr=.4); sc.cyl('g_win', v(x, 96, 2.8), 8, .6, rr=.2, M=rot_x(R(90))); sc.box('winf', v(x, 76, 3.6), (8, .8, .4), rr=.2); sc.box('winf', v(x, 76, 3.6), (.8, 24, .4), rr=.2)
            WIN.append(v(x, 80, 2))
        gable_roof(sc, W, Dp, Hw + 6, Hr, ov=14, rows=12)
        # torre do sino
        bx = v(0, 0, -Dp * .5)
        sc.box('stonel', bx + v(0, Hw + Hr + 26, 0), (26, 40, 26), rr=2); sc.box('dark', bx + v(0, Hw + Hr + 44, 26), (14, 16, 1.4), rr=1)
        sc.sphere('gold', bx + v(0, Hw + Hr + 40, 22), 9); sc.box('stone2', bx + v(0, Hw + Hr + 68, 0), (30, 3, 30), rr=1)
        sc.pcone('roof', bx + v(0, Hw + Hr + 70, 0), bx + v(0, Hw + Hr + 120, 0), 34, .8); sc.sphere('gold', bx + v(0, Hw + Hr + 122, 0), 4)
        for x in (-W / 2 + 20, W / 2 - 20): sc.sphere('gold', v(x, Hw + 18, 16), 3)
    return fn, WIN, W + 24, Dp, Hw, Hr
def render_temple():
    fn, WIN, w, Dp, Hw, Hr = temple_model()
    Hc = int(Hw * .87 + Dp * .5 + Hr * .87 + 200); OX = w / 2; OY = Hc - 4
    im = render_prop(fn, w, Hc, roof_mats((78, 92, 118)), crop=False)
    top = (im.getbbox() or (0, 0, w, Hc))[1]; im = im.crop((0, top, w, Hc))
    return im, [(proj(p, OX, OY)[0], proj(p, OX, OY)[1] - top) for p in WIN], OY - top
