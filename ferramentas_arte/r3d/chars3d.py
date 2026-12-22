"""Personagens 3D → folhas de sprite (formato do jogo). Código e arte originais de Reinos de Aldor."""
import math, json, os, sys, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from core import Scene, rot_x, rot_y, rot_z, look_axis, reduce2, paint, ramp, GRAYR, I3, VIEW
R = math.radians
OUT = '/home/claude/arte/chars3d/'
os.makedirs(OUT + 'layers', exist_ok=True)

DIMS = {
  'male': dict(hip=14.6, hipw=2.9, thigh=6.9, shin=6.4, sh_y=27.4, shw=6.0, uarm=6.0, farm=5.6, head_y=37.6, hr=8.6, waist=19.4, chest=23.8),
  'female': dict(hip=14.2, hipw=3.0, thigh=6.8, shin=6.2, sh_y=26.8, shw=5.1, uarm=5.8, farm=5.4, head_y=37.0, hr=8.5, waist=19.0, chest=23.2),
}
TONES = {'light': (238, 196, 164), 'amber': (228, 170, 116), 'olive': (200, 160, 112), 'bronze': (176, 120, 78), 'brown': (132, 86, 56), 'black': (92, 60, 44)}
SKIN = {t: ramp(c) for t, c in TONES.items()}
HAIRS = {'male': ['plain', 'spiked', 'long', 'messy1', 'buzzcut', 'ponytail'], 'female': ['ponytail', 'long', 'bob', 'pixie', 'bunches', 'xlong']}
CLASS_BT = {'guerreiro': 'male', 'mago': 'male', 'arqueira': 'female', 'guardiao': 'male', 'sacerdotisa': 'female', 'necromante': 'male'}
FIX = {  # materiais de cor fixa
  'w_steel': (ramp((158, 168, 186), hue_shift=False), .9), 'w_gold': (ramp((226, 176, 64)), .7), 'w_wood': (ramp((128, 84, 48)), 0), 'w_leather': (ramp((112, 70, 44)), 0),
  'w_dark': (ramp((72, 66, 84)), .5), 'w_ash': (ramp((120, 100, 92)), 0), 'w_string': (ramp((230, 226, 210)), 0), 'w_bone': (ramp((226, 218, 196)), 0), 'w_red': (ramp((196, 44, 44)), .2),
  'w_gem_b': (ramp((70, 150, 255)), 1.2), 'w_gem_g': (ramp((90, 240, 140)), 1.2), 'w_gem_y': (ramp((255, 214, 90)), 1.2), 'w_gem_r': (ramp((255, 70, 80)), 1.2),
  'h_steel': (ramp((158, 168, 186), hue_shift=False), .9), 'h_gold': (ramp((226, 176, 64)), .7), 'h_red': (ramp((200, 44, 44)), .2), 'h_white': (ramp((240, 236, 226)), 0),
  'h_green': (ramp((70, 130, 60)), 0), 'h_gem': (ramp((90, 190, 255)), 1.2), 'h_leaf': (ramp((96, 160, 70)), 0),
  'd_gold': (ramp((226, 176, 64)), .7), 'd_silver': (ramp((176, 186, 204), hue_shift=False), .8), 'd_bone': (ramp((226, 218, 196)), 0),
  'd_leather': (ramp((120, 76, 46)), 0), 'd_gem_p': (ramp((190, 90, 255)), 1.2), 'd_gem_r': (ramp((255, 70, 80)), 1.2), 'd_white': (ramp((236, 232, 222)), 0),
  'd_wood': (ramp((128, 84, 48)), 0), 'd_steel': (ramp((158, 168, 186), hue_shift=False), .9),
}
TINT = {k: (GRAYR, m) for k, m in [('hair', .35), ('beard', 0), ('legs', 0), ('feet', .2), ('chest', 0), ('chest_m', .6), ('acc', .1), ('hat', 0)]}

# ------------------------------------------------------------------ esqueleto
def v(*a): return np.array(a, float)
def arm_dir(s, roll, pitch, yaw=0): return rot_y(R(yaw)) @ rot_x(-R(pitch)) @ rot_z(R(s * roll)) @ v(0, -1, 0)
def leg_dir(pitch): return rot_x(-R(pitch)) @ v(0, -1, 0)
VARIANT = {'guerreiro': 'hold', 'mago': 'hold', 'necromante': 'hold', 'sacerdotisa': 'hold', 'arqueira': 'std', 'guardiao': 'shield'}
DEFV = {'male': 'hold', 'female': 'std'}
BT_VARS = {'male': ['hold', 'shield'], 'female': ['std', 'hold']}
def pose(anim, f, bt, var='std'):
    """ângulos das articulações em cada quadro"""
    P = dict(armR=(8, 2, 12), armL=(8, 2, 12), legR=(0, 0), legL=(0, 0), bob=0, twist=0, lean=0, hold='idle', draw=0, glow=0)
    if anim == 'walk' and f > 0:
        ph = (f - 1) / 8 * 2 * math.pi; s = math.sin(ph); c = math.cos(ph)
        P['legL'] = (26 * s, 34 * max(0, -c) + 6); P['legR'] = (-26 * s, 34 * max(0, c) + 6)
        P['armL'] = (8, -22 * s, 18); P['armR'] = (8, 22 * s, 18); P['bob'] = .9 * abs(c) - .4
    if var in ('hold', 'shield') and anim == 'walk':
        sw = 0 if f == 0 else 6 * math.sin((f - 1) / 8 * 2 * math.pi)
        P['armR'] = (16, 24 + sw, 62); P['hold'] = 'rest'
        if var == 'shield': P['armL'] = (12, 30 - sw * .5, 70)
    if anim == 'cast':
        t = [0, .35, .7, 1, 1, .7, .3][f]
        P['armR'] = (14 + 14 * t, 20 + 115 * t, 30 * (1 - t) + 8); P['armL'] = (14 + 14 * t, 20 + 115 * t, 30 * (1 - t) + 8); P['lean'] = -4 * t; P['glow'] = t; P['hold'] = 'cast'
    if anim == 'slash':
        P['armR'] = (10, [30, 140, 168, 95, 25, 15][f], [40, 70, 25, 0, 5, 20][f]); P['armL'] = (12, [10, -10, -18, 22, 30, 10][f], 20)
        P['twist'] = [0, -18, -26, 12, 26, 6][f]; P['lean'] = [0, -2, -3, 3, 4, 1][f]; P['hold'] = 'slash'; P['legL'] = (12, 6); P['legR'] = (-10, 8)
    if anim == 'shoot':
        t = [0, 0, 0, .15, .35, .55, .75, .95, 1, 1, 1, .3, 0][f]
        P['armL'] = (0, 88, 0); P['armR'] = (-6 * t, 88, 150 * t); P['draw'] = t; P['hold'] = 'shoot'; P['twist'] = -10; P['legL'] = (10, 4); P['legR'] = (-8, 4)
    return P
def skeleton(P, bt):
    D = DIMS[bt]; J = {}
    for s, k in ((-1, 'R'), (1, 'L')):
        hp, kn = P['leg' + k]; Hh = v(s * D['hipw'], D['hip'], 0); K = Hh + D['thigh'] * leg_dir(hp); A = K + D['shin'] * leg_dir(hp - kn)
        J['hip' + k], J['knee' + k], J['ank' + k] = Hh, K, A
    low = min(J['ankR'][1], J['ankL'][1]); dy = 1.7 - low + P['bob'] * .3
    for k in list(J): J[k] = J[k] + v(0, dy, 0)
    up = v(0, dy, 0); tw = rot_y(R(P['twist'])) @ rot_x(R(P['lean']))
    piv = v(0, D['waist'] + dy, 0); T = lambda p: tw @ (p - piv) + piv
    J['pelvis'] = v(0, D['hip'] + .8, 0) + up; J['waist'] = v(0, D['waist'], 0) + up; J['chest'] = T(v(0, D['chest'], .2) + up)
    J['neck'] = T(v(0, D['sh_y'] + 2.6, 0) + up); J['head'] = T(v(0, D['head_y'], .4) + up); J['headM'] = tw
    for s, k in ((-1, 'R'), (1, 'L')):
        roll, pitch, elb = P['arm' + k]; S = T(v(s * D['shw'], D['sh_y'], 0) + up)
        u = tw @ arm_dir(s, roll, pitch); E = S + D['uarm'] * u; f = tw @ arm_dir(s, roll * .6, pitch + elb); W = E + D['farm'] * f
        J['sh' + k], J['el' + k], J['wr' + k], J['fdir' + k] = S, E, W, f
    J['fem'] = bt == 'female'; J['D'] = D; J['P'] = P
    return J

# ------------------------------------------------------------------ corpo
def add_body(sc, J):
    D = J['D']; fem = J['fem']; g = 'body'; k = 1.2
    sc.ell(g, J['pelvis'], (D['hipw'] + 2.4 + (.5 if fem else 0), 2.6, 3.3), k=k)
    sc.ell(g, J['waist'], (4.4 if fem else 5.0, 3.4, 3.2), M=J['headM'], k=k)
    sc.ell(g, J['chest'], (5.6 if fem else 6.6, 4.4, 3.6), M=J['headM'], k=k)
    sc.cone(g, J['neck'] - v(0, 2.2, 0), J['neck'] + v(0, 1.2, 0), 1.9, 1.7, k=k)
    for s in 'RL':
        sc.cone(g, J['hip' + s], J['knee' + s], 2.6, 2.1, k=k); sc.cone(g, J['knee' + s], J['ank' + s], 2.1, 1.6, k=k)
        sc.ell(g, J['ank' + s] + v(0, -.7, 1.1), (1.7, 1.2, 2.6), k=k)
        sc.cone(g, J['sh' + s], J['el' + s], 2.0 if not fem else 1.8, 1.65, k=k); sc.cone(g, J['el' + s], J['wr' + s], 1.65, 1.35, k=k)
def add_head(sc, J):
    D = J['D']; Hc = J['head']; M = J['headM']; r = D['hr']; g = 'head'
    sc.ell(g, Hc, (r, r * .96, r * .94), M=M, k=.8)
    sc.ell(g, Hc + M @ v(0, -3.2, 2.0), (r * .74, r * .55, r * .70), M=M, k=1.6)   # bochechas/queixo
    for s in (-1, 1): sc.ell(g, Hc + M @ v(s * (r - .3), -.8, -.2), (1.1, 1.8, 1.2), M=M, k=.4)
    sc.sphere(g, Hc + M @ v(0, -1.6, r * .93), .85, k=.6)
    for s in 'RL': sc.sphere('hands', J['wr' + s] + J['fdir' + s] * 1.3, 1.85, k=.5)
def face_markers(J):
    Hc = J['head']; M = J['headM']; r = J['D']['hr']
    return {'eyeR': Hc + M @ v(3.0, -.9, r * .9), 'eyeL': Hc + M @ v(-3.0, -.9, r * .9), 'mouth': Hc + M @ v(0, -4.2, r * .86), 'fwd': M @ v(0, 0, 1)}

# ------------------------------------------------------------------ cabelo
def add_hair(sc, J, style):
    Hc = J['head']; M = J['headM']; r = J['D']['hr']; g = 'hair'; k = .9
    P = lambda x, y, z: Hc + M @ v(x, y, z)
    thin = style == 'buzzcut'
    sc.ell(g, P(0, .7 if not thin else .3, -.5), (r + (1.0 if not thin else .45), r + (.8 if not thin else .4), r + (1.0 if not thin else .45)), M=M, k=k)
    face_top = 2.6 if style not in ('buzzcut', 'pixie') else 3.4
    sc.box(g, P(0, face_top - 7.5, r * .55 + 3.5), (r * .78, 7.5, 6), rr=2.5, M=M, sub=1)   # abre o rosto
    neck_cut = {'long': -14, 'xlong': -26, 'bob': -7.4, 'bunches': -4.5}.get(style, -3.6)
    if style in ('long', 'xlong', 'bob'):
        L = {'long': 12, 'xlong': 22, 'bob': 6}[style]
        sc.ell(g, P(0, -L / 2 + 1.5, -3.4), (r * .98, L / 2 + 3, 4.8 if style != 'bob' else 5.8), M=M @ rot_x(R(6)), k=1.5)
        if style != 'bob':
            for s in (-1, 1): sc.cone(g, P(s * (r * .82), -1, 2.2), P(s * (r * .9 + 1), -L + 3, 0), 2.4, 1.6, k=1.2)
        else:
            for s in (-1, 1): sc.ell(g, P(s * (r * .88), -3, 1.8), (2.2, 4, 3), M=M, k=1.2)
        sc.box(g, P(0, face_top - 7.5, r * .55 + 3.5), (r * .78, 7.5, 6), rr=2.5, M=M, sub=1)
    if style not in ('buzzcut',):   # franja
        for i, x in enumerate((-4.5, -1.5, 1.5, 4.5)):
            sc.ell(g, P(x, face_top + 1.4 + (i % 2) * .5, r * .78), (2.4, 2.2, 1.8), M=M, k=.9)
    if style == 'pixie': sc.ell(g, P(2.2, face_top + .6, r * .8), (5, 2.2, 2), M=rot_z(R(-18)) @ M, k=1)
    if style == 'plain':
        for s in (-1, 1): sc.ell(g, P(s * (r * .9), -1.6, 2.2), (1.4, 2.6, 1.6), M=M, k=.8)
    if style == 'spiked':
        for (x, y, z) in ((0, 1, .2), (-.6, .8, .1), (.6, .8, .1), (0, .6, -.8), (-.7, .4, -.6), (.7, .4, -.6), (0, .9, .6)):
            d = M @ v(x, y, z); d = d / np.linalg.norm(d); base = Hc + d * (r * .85); sc.cone(g, base, base + d * 5.5, 2.4, .35, k=.8)
    if style == 'messy1':
        rnd = np.random.default_rng(3)
        for i in range(10):
            d = M @ v(rnd.uniform(-.9, .9), rnd.uniform(.2, 1), rnd.uniform(-.9, .5)); d = d / np.linalg.norm(d); sc.sphere(g, Hc + d * (r + .6), 2.4, k=1)
    if style == 'ponytail':
        if J['fem']: a, b = P(0, r * .55, -r * .72), P(0, -9, -r - 3.5); sc.sphere(g, a, 2.4, k=.8); sc.cone(g, a, b, 3.0, 1.2, k=1)
        else: a, b = P(0, 1, -r - .3), P(0, -9, -r - 1.8); sc.cone(g, a, b, 2.4, 1.0, k=1)
    if style == 'bunches':
        for s in (-1, 1): sc.sphere(g, P(s * (r + 1.2), 1.5, -1.5), 3.2, k=.8); sc.cone(g, P(s * (r + 1.8), 0, -1.5), P(s * (r + 3.2), -9, -1), 2.2, 1, k=1)
    sc.box(g, P(0, neck_cut - 6, -2), (r + 6, 6, r + 6), rr=1, M=M, sub=1)
def add_beard(sc, J):
    Hc = J['head']; M = J['headM']; r = J['D']['hr']; P = lambda x, y, z: Hc + M @ v(x, y, z); g = 'beard'
    sc.ell(g, P(0, -5.2, r * .62), (5.2, 4.6, 3.2), M=M, k=1); sc.ell(g, P(0, -8.4, r * .55), (3, 3, 2.4), M=M, k=1.5)
    for s in (-1, 1): sc.ell(g, P(s * 1.8, -3.0, r * .86), (2.2, 1.0, 1.2), M=rot_z(R(s * 14)) @ M, k=.6)
    for s in (-1, 1): sc.ell(g, P(s * (r * .84), -2.2, 2.4), (1.4, 3.4, 2), M=M, k=1)

# ------------------------------------------------------------------ roupas
def limb_shell(sc, g, J, s, part, extra, k=.8):
    if part == 'thigh': sc.cone(g, J['hip' + s], J['knee' + s], 2.6 + extra, 2.1 + extra, k=k)
    if part == 'shin': sc.cone(g, J['knee' + s], J['ank' + s], 2.1 + extra, 1.6 + extra, k=k)
    if part == 'uarm': sc.cone(g, J['sh' + s], J['el' + s], 2.0 + extra, 1.65 + extra, k=k)
    if part == 'farm': sc.cone(g, J['el' + s], J['wr' + s], 1.65 + extra, 1.35 + extra, k=k)
def torso_shell(sc, g, J, ex=.8, k=1.0, waist=True):
    D = J['D']; fem = J['fem']
    sc.ell(g, J['chest'], (5.6 + ex if fem else 6.6 + ex, 4.4 + ex, 3.6 + ex), M=J['headM'], k=k)
    if waist: sc.ell(g, J['waist'], (4.4 + ex if fem else 5.0 + ex, 3.6 + ex * .6, 3.2 + ex), M=J['headM'], k=k)
def pants(sc, J, ex=.55):
    D = J['D']; sc.ell('legs', J['pelvis'], (D['hipw'] + 2.4 + ex + (.5 if J['fem'] else 0), 2.7 + ex, 3.3 + ex), k=1)
    for s in 'RL': limb_shell(sc, 'legs', J, s, 'thigh', ex); limb_shell(sc, 'legs', J, s, 'shin', ex * .8)
def boots(sc, J, tall=3.8, ex=.7):
    for s in 'RL':
        A = J['ank' + s]; K = J['knee' + s]; d = (K - A) / np.linalg.norm(K - A)
        sc.cone('feet', A, A + d * tall, 1.6 + ex, 2.0 + ex, k=.8); sc.ell('feet', A + v(0, -.6, 1.2), (1.7 + ex, 1.3 + ex * .6, 2.7 + ex), k=.8)
        sc.torus('feet', A + d * tall, 2.0 + ex, .7, M=look_axis(d), k=.6)
def robe(sc, J, bot=1.4, flare=9.5, g='chest', tatter=False):
    W = J['waist']; sc.cone(g, W + v(0, .5, 0), v(W[0], bot + 2, W[2]), 5.6, flare, k=1.4)
    sc.cyl(g, v(W[0], bot + 1.2, W[2] - .3), flare + .2, 1.4, rr=1.2, k=1.2)
    if tatter:
        for i in range(10):
            a = i / 10 * 2 * math.pi; sc.box(g, v(W[0] + math.cos(a) * (flare + .6), bot + .2, W[2] + math.sin(a) * (flare + .6)), (1.2, 1.8, 1.2), rr=.3, sub=1)
def sleeves(sc, J, g, length='long', ex=.65, flare=0.0):
    for s in 'RL':
        limb_shell(sc, g, J, s, 'uarm', ex)
        if length == 'long': sc.cone(g, J['el' + s], J['wr' + s] - J['fdir' + s] * .3, 1.65 + ex, 1.35 + ex + flare, k=.8)
def belt(sc, J, g='acc', y=0, w=1.0):
    W = J['waist'] + v(0, y - .8, 0); sc.torus(g, W, (5.4 if not J['fem'] else 4.9) * w, .95, M=J['headM'], k=.4)
    sc.box(g, W + J['headM'] @ v(0, 0, 3.4 * w + .6), (1.4, 1.2, .5), rr=.3, M=J['headM'])
def cape(sc, J, g='acc', length=1.0, wide=1.0):
    M = J['headM']; a = J['chest'] + M @ v(0, 3.2, -3.8); b = v(J['waist'][0], 4 + (1 - length) * 10, J['waist'][2] - 6.2)
    sc.box(g, (a + b) / 2, (6.4 * wide, np.linalg.norm(a - b) / 2 + 1, .7), rr=.6, M=look_axis(a - b) @ rot_y(0), k=.5)
    sc.ell(g, J['chest'] + M @ v(0, 3.6, -1.2), (7 * wide, 2, 4.4), M=M, k=1)
def mantle(sc, J, g, ex=1.6):
    M = J['headM']; sc.ell(g, J['chest'] + M @ v(0, 3.0, -.3), (7.6 + ex * .4, 2.6, 4.6 + ex * .3), M=M, k=1)

def hem(sc, J, g, y, rad, th=.55):
    sc.torus(g, v(J['waist'][0], y, J['waist'][2]), rad, th, k=.2)
def cuffs(sc, J, g, ex):
    for s_ in 'RL':
        d = J['fdir' + s_]; sc.torus(g, J['wr' + s_] - d * .6, 1.35 + ex + .25, .5, M=look_axis(d))
def add_clothes(sc, J, cls):
    fem = J['fem']; M = J['headM']; F = lambda x, y, z: J['chest'] + M @ v(x, y, z)
    if cls == 'guerreiro':
        pants(sc, J); boots(sc, J, 4.2)
        torso_shell(sc, 'chest_m', J, .8); sleeves(sc, J, 'chest_m', 'short', .7)
        for s_ in 'RL':
            sc.ell('chest_m', J['sh' + s_] + v(0, 1.0, 0), (3.4, 2.2, 3.2), M=M)
            sc.torus('d_gold', J['sh' + s_] + v(0, .2, 0), 3.0, .45, k=.1)
            sc.cone('d_leather', J['el' + s_] + J['fdir' + s_] * .8, J['wr' + s_] - J['fdir' + s_] * .2, 2.15, 1.95)
        sc.box('acc', F(0, -6.2, 4.0), (3.0, 6.6, .55), rr=.5, M=M @ rot_x(R(6)))   # tabardo
        sc.box('acc', F(0, -4, -4.0), (3.0, 4.6, .55), rr=.5, M=M @ rot_x(R(-6)))
        belt(sc, J, 'acc'); sc.box('d_gold', J['waist'] + M @ v(0, -.8, 5.4), (1.3, 1.1, .5), rr=.35, M=M)
        sc.ell('d_gold', F(0, -1.2, 4.6), (1.4, 1.4, .5), M=M)
    elif cls == 'guardiao':
        pants(sc, J, .9); boots(sc, J, 5.0, 1.0)
        torso_shell(sc, 'chest_m', J, 1.4); sleeves(sc, J, 'chest_m', 'long', 1.0)
        for s_ in 'RL':
            sc.ell('chest_m', J['sh' + s_] + v(0, 1.2, 0), (4.6, 3.0, 4.4), M=M)
            sc.torus('d_gold', J['sh' + s_] + v(0, .0, 0), 4.2, .5, k=.1)
            sc.cone('chest_m', J['el' + s_], J['wr' + s_], 2.7, 2.5)
            sc.ell('chest_m', J['knee' + s_] + v(0, 0, 1.0), (2.6, 2.4, 2.2))
        belt(sc, J, 'acc', 0, 1.15); cape(sc, J, 'acc', 1.0, 1.1)
        sc.box('d_gold', F(0, .2, 5.0), (.7, 2.6, .5), rr=.3, M=M); sc.box('d_gold', F(0, .9, 5.0), (2.0, .7, .5), rr=.3, M=M)
        sc.box('d_gold', J['waist'] + M @ v(0, -.8, 6.2), (1.5, 1.2, .5), rr=.35, M=M)
    elif cls == 'mago':
        pants(sc, J, .3); boots(sc, J, 2.2, .5)
        torso_shell(sc, 'chest', J, .9); sleeves(sc, J, 'chest', 'long', .8, flare=1.6); robe(sc, J, 1.0, 8.6)
        mantle(sc, J, 'acc', 1.4); belt(sc, J, 'acc', .3, .95)
        sc.box('acc', J['waist'] + M @ v(0, -6, 5.6), (1.3, 6.5, .5), rr=.4, M=M @ rot_x(R(-22)))
        hem(sc, J, 'd_gold', 2.0, 8.3, .6); cuffs(sc, J, 'd_gold', 2.4)
        sc.ell('d_gold', F(0, 2.2, 4.8), (1.1, 1.1, .6), M=M); sc.sphere('d_gem_r', F(0, 2.2, 5.3), .65)
    elif cls == 'arqueira':
        pants(sc, J, .5); boots(sc, J, 6.2, .8)
        torso_shell(sc, 'chest', J, .8); sleeves(sc, J, 'chest', 'short', .6)
        sc.ell('chest', J['pelvis'] + v(0, -.4, 0), (DIMS['female']['hipw'] + 3.6, 3.6, 4.2))
        for s_ in 'RL': sc.cone('d_leather', J['el' + s_] + J['fdir' + s_] * .6, J['wr' + s_] - J['fdir' + s_] * .2, 2.0, 1.8)
        belt(sc, J, 'acc', -1.4); sc.cone('acc', F(-3.4, 3.4, 3.6), J['waist'] + M @ v(3.8, -1.4, 3.9), .8, .8)
        q = F(2.0, 0.5, -5.2); qd = M @ rot_z(R(-24)) @ v(0, 1, 0)
        sc.cyl('acc', q, 1.9, 5.2, rr=.6, M=M @ rot_z(R(-24)))
        for i, dx in enumerate((-.8, .5, 1.2)):
            t0 = q + qd * 5.2 + M @ v(dx, 0, .3 * i); sc.cone('d_wood', t0, t0 + qd * 2.6, .35, .35); sc.ell('d_white', t0 + qd * 2.8, (.5, 1.3, .9), M=M @ rot_z(R(-24)))
        sc.sphere('d_gold', J['waist'] + M @ v(0, -2.2, 5.0), .8)
    elif cls == 'sacerdotisa':
        pants(sc, J, .2); boots(sc, J, 2.0, .4)
        torso_shell(sc, 'chest', J, .8); sleeves(sc, J, 'chest', 'long', .7, flare=1.1); robe(sc, J, 1.0, 9.6)
        sc.ell('acc', F(0, 2.8, -.2), (7.2, 2.3, 4.4), M=M); belt(sc, J, 'acc', .4, .95)
        sc.box('acc', J['waist'] + M @ v(0, -6, 6.2), (2.0, 6.5, .5), rr=.4, M=M @ rot_x(R(-24)))
        hem(sc, J, 'd_gold', 2.1, 9.3, .6); cuffs(sc, J, 'd_gold', 1.8)
        sc.torus('d_gold', F(0, 2.6, -.2), 6.2, .45, M=M); sc.ell('d_gold', F(0, -.6, 4.7), (1.6, 1.6, .6), M=M); sc.sphere('d_gem_r', F(0, -.6, 5.2), .7)
    elif cls == 'necromante':
        pants(sc, J, .3); boots(sc, J, 2.0, .4)
        torso_shell(sc, 'chest', J, 1.0); sleeves(sc, J, 'chest', 'long', .9, flare=2.0); robe(sc, J, .6, 9.2, tatter=True)
        belt(sc, J, 'acc', .3)
        for s_ in (-1, 1): sc.ell('acc', F(s_ * 6.4, 3.0, 0), (3.4, 2.2, 3.4), M=M)
        for s_ in (-1, 1):
            c = F(s_ * 6.8, 3.6, 0); sc.sphere('d_bone', c, 2.0); sc.ell('d_bone', c + M @ v(0, -1.4, .9), (1.3, .8, 1.0), M=M)
        sc.sphere('d_bone', J['waist'] + M @ v(0, -.6, 5.6), 1.3); sc.sphere('d_gem_p', F(0, 2.4, 4.9), .7)
        cuffs(sc, J, 'd_silver', 2.6)

def add_hat(sc, J, cls):
    Hc = J['head']; M = J['headM']; r = J['D']['hr']; P = lambda x, y, z: Hc + M @ v(x, y, z)
    if cls == 'guerreiro':   # testeira com asas (cabelo aparece)
        sc.torus('h_steel', P(0, 2.6, -.4), r + .55, .85, M=M @ rot_x(R(-8)))
        sc.box('h_steel', P(0, 3.0, r + .5), (2.0, 1.4, .7), rr=.5, M=M); sc.sphere('h_gem', P(0, 3.0, r + 1.1), .8)
        for s_ in (-1, 1):
            base = P(s_ * (r + .6), 3.2, -.6)
            for i in range(3): sc.ell('h_white', base + M @ v(s_ * (1.0 + i * .5), 1.2 + i * .9, -1.6 - i * 1.3), (1.4 - i * .2, 3.0 - i * .5, .7), M=M @ rot_y(R(-s_ * 35)) @ rot_x(R(-30 - i * 14)))
    elif cls == 'guardiao':
        sc.cyl('h_steel', P(0, -.6, .1), r + 1.0, r - .3, rr=4.4, M=M)
        sc.box('h_steel', P(0, -.2, r + 1.4), (r * .8, 1.05, 2.4), rr=.3, M=M, sub=1)
        sc.box('h_steel', P(0, -2.6, r + 1.4), (.8, 2.8, 2.4), rr=.3, M=M, sub=1)
        sc.torus('h_gold', P(0, 1.4, .1), r + .95, .6, M=M)
        sc.box('h_gold', P(0, 4.2, r + 1.3), (.6, 3.4, .5), rr=.2, M=M @ rot_x(R(-20)))
        for i in range(6): sc.ell('h_red', P(0, r + 1.8 + math.sin(i * .5) * 1.4, 3.0 - i * 1.7), (1.5, 2.2 - i * .1, 1.9), M=M)
    elif cls == 'mago':
        sc.cyl('hat', P(0, 4.6, -.3), r + 5.2, .5, rr=.45, M=M @ rot_x(R(-6)), k=.4)
        a = P(0, 5, -.5); b = P(0, 13, -1.5); c = P(0, 19, -4.4)
        sc.cone('hat', a, b, r * .82, 4.0); sc.cone('hat', b, c, 4.0, .7)
        sc.torus('h_gold', P(0, 5.6, -.4), r * .82, .7, M=M); sc.sphere('h_gem', P(0, 5.8, r * .82), .9)
    elif cls == 'necromante':
        sc.ell('hat', P(0, .6, -.8), (r + 1.6, r + 1.5, r + 1.8), M=M, k=1.2); sc.cone('hat', P(0, 4, -r + 1), P(0, 2, -r - 4.5), 3, .4)
        sc.cone('hat', P(0, -6.5, -1.6), P(0, -9.5, -3.2), r + 1.4, r + 2.8)
        sc.ell('hat', P(0, -1.6, r + 3.0), (r * .88, r * .96, 6.6), M=M, sub=1)
        sc.box('hat', P(0, -13.5, 0), (r + 7, 3.2, r + 7), rr=.5, M=M, sub=1)
    elif cls == 'sacerdotisa':
        sc.torus('h_gold', P(0, 3.6, -.2), r + .6, .65, M=M @ rot_x(R(-10))); sc.ell('h_gem', P(0, 3.9, r + 1.0), (1.3, 1.6, .9), M=M)
        for s_ in (-1, 1): sc.ell('h_gold', P(s_ * 2.4, 4.4, r + .6), (1.5, .75, .6), M=M @ rot_z(R(s_ * 28)))
    elif cls == 'arqueira':
        sc.torus('h_leaf', P(0, 3.4, -.3), r + .8, .75, M=M @ rot_x(R(-12)))
        for i in range(7):
            ang = -1.2 + i * .4; sc.ell('h_leaf', P(math.sin(ang) * (r + 1.1), 3.6, math.cos(ang) * (r + 1.1) - .3), (.9, .5, 1.4), M=M @ rot_y(ang))
        a = P(r * .7, 4.2, -2.5); b = P(r * .7 + 3.5, 12.5, -6)
        sc.cone('h_white', a, b, 1.2, .3); sc.ell('h_red', (a + b) / 2 + M @ v(.3, 0, 0), (.6, 3.6, 1.4), M=look_axis(b - a))

def add_weapon(sc, J, cls):
    P_ = J['P']; hold = P_['hold']; R_ = J['wrR'] + J['fdirR'] * 1.3; L_ = J['wrL'] + J['fdirL'] * 1.3; f = J['fdirR']; M = J['headM']
    if cls == 'guerreiro':
        out = M @ v(-1, 0, 0); fw = M @ v(0, 0, 1)
        bd = f if hold == 'slash' else (v(0, 1, 0) * .75 + out * .55 + fw * .25); bd = bd / np.linalg.norm(bd); A = look_axis(bd)
        sc.box('w_steel', R_ + bd * 10.6, (1.1, 8.4, .6), rr=.3, M=A); sc.cone('w_steel', R_ + bd * 18.8, R_ + bd * 21.0, .9, .1)
        sc.box('w_gold', R_ + bd * 1.8, (3.4, .7, .9), rr=.35, M=A); sc.sphere('w_gem_r', R_ + bd * 1.8 + A @ v(0, 0, .7), .6)
        sc.cone('w_leather', R_ - bd * .6, R_ + bd * 1.2, .9, .9); sc.sphere('w_gold', R_ - bd * 1.3, 1.1)
    elif cls == 'guardiao':
        out = M @ v(-1, 0, 0); fw = M @ v(0, 0, 1)
        bd = f if hold == 'slash' else (v(0, 1, 0) * .8 + out * .4 + fw * .3); bd = bd / np.linalg.norm(bd)
        sc.cone('w_wood', R_ - bd * 1.5, R_ + bd * 9, .9, .9); hd = R_ + bd * 10.6; sc.sphere('w_steel', hd, 2.6)
        for d in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, 0, 1), (0, 0, -1)):
            dd = look_axis(bd) @ v(*d); sc.cone('w_steel', hd, hd + dd * 3.8, 1.0, .15)
        sc.torus('w_gold', R_ + bd * 8.0, 1.1, .45, M=look_axis(bd))
        n = M @ v(.42, 0, 1); n = n / np.linalg.norm(n); c = J['elL'] * .45 + J['wrL'] * .55 + n * 2.0 + v(0, 1.2, 0)
        Q = look_axis(n) @ rot_x(R(90))
        sc.ell('w_steel', c, (5.4, 6.8, .7), M=Q); sc.ell('w_red', c + n * .45, (4.4, 5.8, .5), M=Q)
        sc.torus('w_gold', c + n * .1, 5.0, .55, M=look_axis(n) @ rot_z(0)); sc.box('w_gold', c + n * .8, (.7, 4.2, .4), rr=.3, M=Q); sc.box('w_gold', c + n * .8 + v(0, 1.2, 0), (3.0, .7, .4), rr=.3, M=Q)
    elif cls in ('mago', 'sacerdotisa', 'necromante'):
        out = M @ v(-1, 0, 0); fw = M @ v(0, 0, 1)
        up = v(0, 1, 0) + out * .16 + fw * .06; up /= np.linalg.norm(up)
        if hold == 'cast': up = (J['fdirR'] * -.2 + v(0, 1, 0)); up /= np.linalg.norm(up)
        if hold == 'slash': up = J['fdirR'] / np.linalg.norm(J['fdirR'])
        low = R_ - up * 9; top = R_ + up * 16
        wood = 'w_ash' if cls == 'necromante' else 'w_wood' if cls == 'mago' else 'w_gold'
        sc.cone(wood, low, top, .9, .95)
        if cls == 'mago':
            sc.sphere('w_gem_b', top + up * 2.4, 2.4)
            for a in range(4):
                ang = a * math.pi / 2 + .4; d = v(math.cos(ang), 0, math.sin(ang)); sc.cone('w_gold', top - up * .6, top + up * 2.8 + d * 2.3, .6, .3)
            sc.torus('w_gold', top - up * .6, 1.2, .45, M=look_axis(up))
        elif cls == 'sacerdotisa':
            Q = look_axis(up) @ rot_x(R(90))
            sc.torus('w_gold', top + up * 3, 3.2, .65, M=Q); sc.sphere('w_gem_y', top + up * 3, 1.7)
            for i in range(8):
                ang = i * math.pi / 4; d = Q @ v(math.cos(ang), 0, math.sin(ang)); sc.cone('w_gold', top + up * 3 + d * 3.6, top + up * 3 + d * 5.0, .55, .1)
        else:
            Q = look_axis(up); side = out * .8 + fw * .6; side = side - up * (side @ up); side /= np.linalg.norm(side)
            pts = [top + side * (math.sin(t) * 10) + up * (-math.cos(t) * 3.4 + 3.4) for t in np.linspace(0, 1.7, 9)]
            for i in range(len(pts) - 1): sc.cone('w_steel', pts[i], pts[i + 1], max(.6, 1.7 - i * .14), max(.5, 1.55 - i * .14))
            sc.sphere('w_bone', top + up * .4, 1.8); sc.sphere('w_gem_g', top + up * .6 + Q @ v(0, 0, 1.4), .7)
            sc.torus('w_steel', top - up * 1.4, 1.2, .45, M=Q)
    elif cls == 'arqueira':
        t = P_['draw']; fwd = M @ v(0, 0, 1); c = L_ + fwd * .5
        pts = [c + v(0, 11 * math.sin(a), 0) + fwd * (3.4 * math.cos(a) - 2.2) for a in np.linspace(-1.35, 1.35, 11)]
        for i in range(len(pts) - 1):
            mid = abs(i - 4.5) < 1.6; sc.cone('w_wood', pts[i], pts[i + 1], 1.15 if mid else .9, 1.15 if mid else .9)
        sc.sphere('w_gold', pts[0], 1.0); sc.sphere('w_gold', pts[-1], 1.0)
        sc.cyl('w_leather', c, 1.3, 1.6, rr=.3)
        nock = R_ if hold == 'shoot' and t > .05 else (pts[0] + pts[-1]) / 2
        sc.cone('w_string', pts[0], nock, .35, .35); sc.cone('w_string', nock, pts[-1], .35, .35)
        if hold == 'shoot' and .05 < t <= 1:
            sc.cone('w_wood', nock, c + fwd * 3.5, .45, .45); sc.cone('w_steel', c + fwd * 3.5, c + fwd * 6.0, 1.0, .05); sc.ell('w_red', nock + fwd * .9, (.35, 1.1, 1.6), M=look_axis(fwd))

# ------------------------------------------------------------------ montagem
DIRS = {'up': 180, 'down': 0, 'right': 90}
def place(sc, yaw, hurt=0):
    sc.transform(rot_y(R(yaw)))
    if hurt:
        ang = [0, 8, 26, 52, 80, 90][hurt]; th = R(ang)
        sc.transform(rot_z(-th), t=v(-21 * math.sin(th), 0, 0), pivot=v(2, 0, 0))
def render_frame(builders, J, yaw, hurt=0):
    sc = Scene()
    for b in builders: b(sc, J)
    place(sc, yaw, hurt); buf, names = sc.render()
    prio = [i for i, n in enumerate(names) if n[:2] in ('w_', 'h_', 'd_')]
    g, dep, n = reduce2(buf, prio); return g, dep, n, names
def project(p, yaw, hurt=0):
    p = rot_y(R(yaw)) @ p
    if hurt:
        ang = [0, 8, 26, 52, 80, 90][hurt]; th = R(ang); p = rot_z(-th) @ (p - v(2, 0, 0)) + v(2, 0, 0) + v(-21 * math.sin(th), 0, 0)
    e = R(30); x = p[0] + 32; y = 60 - (p[1] * math.cos(e) - p[2] * math.sin(e)); t = (p[1] * math.sin(e) + p[2] * math.cos(e)) * -1 + 150
    return x, y, t
def eyes_img(J, yaw, hurt, dep, fem):
    im = np.zeros((64, 64, 4), np.uint8); m = face_markers(J)
    fwd = rot_y(R(yaw)) @ m['fwd']
    if (fwd * VIEW).sum() < .15: return im
    iris, hi, lid = (44, 30, 54, 255), (255, 255, 255, 255), (36, 24, 30, 255)
    for k in ('eyeR', 'eyeL'):
        x, y, t = project(m[k], yaw, hurt); xi, yi = int(round(x - .5)), int(round(y - 1.5))
        if not (1 <= xi < 62 and 1 <= yi < 61): continue
        if dep[min(63, yi + 1), xi] < t - 1.4: continue   # escondido
        side = abs(fwd[0]) > .6; w = 1 if side else 2
        for dx in range(w):
            im[yi, xi + dx] = lid; im[yi + 1, xi + dx] = iris; im[yi + 2, xi + dx] = iris
        im[yi + 1, xi] = hi
        if fem: im[yi, xi + (w if fwd[0] * (1 if k == 'eyeR' else -1) >= 0 else -1)] = lid
    x, y, t = project(m['mouth'], yaw, hurt); xi, yi = int(round(x - .5)), int(round(y - .5))
    if 0 <= xi < 63 and 0 <= yi < 64 and dep[yi, xi] >= t - 1.2 and abs(fwd[0]) < .6: im[yi, xi] = (150, 70, 70, 255); im[yi, xi + 1] = (150, 70, 70, 255)
    return im

ROWS = {'walk': (0, 9), 'cast': (4, 7), 'slash': (8, 6), 'shoot': (12, 13)}
ORDER = ['up', 'left', 'down', 'right']
def all_frames():
    for anim, (r0, n) in ROWS.items():
        for d in ('up', 'down', 'right'):
            for f in range(n): yield anim, d, f, r0 + ORDER.index(d), f, 0
    for f in range(6): yield 'walk', 'down', 0, 16, f, f

class Sheets:
    def __init__(s): s.sh = {}
    def put(s, name, im, row, col, also_left=False):
        if name not in s.sh: s.sh[name] = Image.new('RGBA', (832, 1088))
        p = Image.fromarray(im, 'RGBA'); s.sh[name].paste(p, (col * 64, row * 64))
        if also_left: s.sh[name].paste(p.transpose(Image.FLIP_LEFT_RIGHT), (col * 64, (row - 2) * 64))
    def save(s):
        for n, im in s.sh.items():
            if im.getbbox(): im.save(OUT + 'layers/' + n + '.png')
    def has(s, n): return n in s.sh and s.sh[n].getbbox() is not None

CLASS_META = {'guerreiro': dict(hideHair=False, hatTint=None), 'guardiao': dict(hideHair=True, hatTint=None), 'mago': dict(hideHair=False, hatTint='acc'),
              'arqueira': dict(hideHair=False, hatTint=None), 'sacerdotisa': dict(hideHair=False, hatTint=None), 'necromante': dict(hideHair=False, hatTint='acc')}
def build_all(classes=None, quick=False):
    sheets = Sheets()
    frames = list(all_frames())
    if quick: frames = [fr for fr in frames if (fr[0] == 'walk' and fr[4] in (0, 3)) or fr[3] in (7, 11, 15) or (fr[3] == 16 and fr[4] == 5)]
    mats = {**TINT, **FIX}
    for (anim, d, f, row, col, hurt) in frames:
        yaw = DIRS[d]; L = d == 'right'
        for bt in ('male', 'female'):
            for var in BT_VARS[bt]:
                Jv = skeleton(pose(anim, f, bt, var), bt); suf = '' if var == DEFV[bt] else '_' + var
                g, dep, n, names = render_frame([add_body, add_head], Jv, yaw, hurt)
                for t in TONES:
                    sm = {'body': (SKIN[t], 0), 'head': (SKIN[t], 0), 'hands': (SKIN[t], 0)}
                    sheets.put(f'{bt}_body_{t}{suf}', paint(g, dep, n, names, sm, {'body'}), row, col, L)
                    sheets.put(f'{bt}_head_{t}{suf}', paint(g, dep, n, names, sm, {'head', 'hands'}), row, col, L)
            P = pose(anim, f, bt); J = skeleton(P, bt)
            g, dep, n, names = render_frame([add_body, add_head], J, yaw, hurt)
            sheets.put(f'{bt}_eyes', eyes_img(J, yaw, hurt, dep, bt == 'female'), row, col, L)
            for h in HAIRS[bt]:
                g2, dep2, n2, nm2 = render_frame([add_body, add_head, lambda sc, J, h=h: add_hair(sc, J, h)], J, yaw, hurt)
                sheets.put(f'{bt}_hair_{h}', paint(g2, dep2, n2, nm2, TINT, {'hair'}), row, col, L)
            if bt == 'male':
                g2, dep2, n2, nm2 = render_frame([add_body, add_head, add_beard], J, yaw, hurt)
                sheets.put('male_beard', paint(g2, dep2, n2, nm2, TINT, {'beard'}), row, col, L)
        for cls, bt in CLASS_BT.items():
            if classes and cls not in classes: continue
            P = pose(anim, f, bt, VARIANT[cls]); J = skeleton(P, bt)
            cl = lambda sc, J, c=cls: add_clothes(sc, J, c)
            g, dep, n, names = render_frame([add_body, add_head, cl], J, yaw, hurt)
            for lay, grp in (('legs', {'legs'}), ('feet', {'feet'}), ('chest', {'chest', 'chest_m'}), ('acc', {'acc'}), ('det', {x for x in names if x.startswith('d_')})):
                sheets.put(f'{cls}_{lay}', paint(g, dep, n, names, mats, grp), row, col, L)
            g, dep, n, names = render_frame([add_body, add_head, cl, lambda sc, J, c=cls: add_hat(sc, J, c), lambda sc, J, c=cls: add_weapon(sc, J, c)], J, yaw, hurt)
            sheets.put(f'{cls}_hat', paint(g, dep, n, names, mats, {'hat'}), row, col, L)
            sheets.put(f'{cls}_hatfix', paint(g, dep, n, names, mats, {x for x in names if x.startswith('h_')}), row, col, L)
            sheets.put(f'{cls}_arma', paint(g, dep, n, names, mats, {x for x in names if x.startswith('w_')}), row, col, L)
    sheets.save()
    meta = {'std': {'walk': 0, 'cast': 4, 'slash': 8, 'shoot': 12, 'hurt': 16}, 'tint': 'abs', 'tones': list(TONES), 'hair': HAIRS, 'classes': {}, 'base': {}}
    for bt in ('male', 'female'):
        b = {'body': {t: [{'f': f'{bt}_body_{t}.png', 'z': 10}] for t in TONES}, 'head': {t: [{'f': f'{bt}_head_{t}.png', 'z': 100}] for t in TONES},
             'hair': {h: [{'f': f'{bt}_hair_{h}.png', 'z': 120}] for h in HAIRS[bt]}, 'eyes': [{'f': f'{bt}_eyes.png', 'z': 105}]}
        if bt == 'male': b['beard'] = [{'f': 'male_beard.png', 'z': 110}]
        meta['base'][bt] = b
    for cls, bt in CLASS_BT.items():
        lays = [('legs', 20, 'legs'), ('feet', 25, 'feet'), ('chest', 40, 'chest'), ('det', 45, 'fix'), ('acc', 85, 'acc'), ('hat', 130, 'hat'), ('hatfix', 131, 'hatfix'), ('arma', 140, 'fix')]
        var = VARIANT[cls]; extra = {}
        if var != DEFV[bt]:
            extra = {'body': {t: [{'f': f'{bt}_body_{t}_{var}.png', 'z': 10}] for t in TONES}, 'head': {t: [{'f': f'{bt}_head_{t}_{var}.png', 'z': 100}] for t in TONES}}
        meta['classes'][cls] = {'bt': bt, **CLASS_META[cls], **extra, 'layers': [{'f': f'{cls}_{n}.png', 'z': z, 'g': g} for n, z, g in lays if sheets.has(f'{cls}_{n}')]}
    json.dump(meta, open(OUT + 'meta.json', 'w'))
if __name__ == '__main__':
    import shutil; shutil.rmtree(OUT + 'layers', ignore_errors=True); os.makedirs(OUT + 'layers')
    build_all(quick='quick' in sys.argv)
