"""Monstros, chefes e pets: modelos 3D → folhas de pixel art (formato 'm3' do jogo).
Arte original de Reinos de Aldor.

Folha m3: quadros fw×fw.  linhas 0-3 andar (cima, esquerda, baixo, direita): col 0 parado, 1-6 passos
          linhas 4-7 ataque (5 quadros)      linha 8 morte (5 quadros, virado para baixo)"""
import math, json, os, sys, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from core import Scene, rot_x, rot_y, rot_z, look_axis, reduce2, paint, ramp, I3
from icons3d import glow_ramp
R = math.radians
def v(*a): return np.array(a, float)
def nrm(a): a = np.asarray(a, float); n = np.linalg.norm(a); return a / n if n > 1e-9 else a
def hexc(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
WALK, ATK, DIE = 6, 5, 5

# ------------------------------------------------------------------ rig humanoide
HUM = dict(hip=14.6, hipw=2.9, thigh=6.9, shin=6.4, sh_y=27.4, shw=6.0, uarm=6.0, farm=5.6, head_y=37.6, hr=8.6, waist=19.4, chest=23.8, limb=1.0, torso=(6.6, 4.4, 3.6), neck=1.0)
def hdims(**kw):
    d = dict(HUM); d.update(kw); return d
def arm_dir(s, roll, pitch): return rot_x(-R(pitch)) @ rot_z(R(s * roll)) @ v(0, -1, 0)
def leg_dir(pitch): return rot_x(-R(pitch)) @ v(0, -1, 0)
def hpose(anim, f, style='slash'):
    P = dict(armR=(8, 4, 14), armL=(8, 4, 14), legR=(0, 0), legL=(0, 0), bob=0, twist=0, lean=0, t=0.0, anim=anim, f=f)
    if anim == 'walk' and f > 0:
        ph = (f - 1) / WALK * 2 * math.pi; s = math.sin(ph); c = math.cos(ph)
        P['legL'] = (26 * s, 34 * max(0, -c) + 6); P['legR'] = (-26 * s, 34 * max(0, c) + 6)
        P['armL'] = (8, -24 * s, 20); P['armR'] = (8, 24 * s, 20); P['bob'] = .9 * abs(c) - .4; P['t'] = ph
    if anim == 'atk':
        if style == 'slash':
            P['armR'] = (10, [40, 150, 170, 80, 25][f], [40, 60, 20, 0, 10][f]); P['armL'] = (14, [10, -10, -20, 25, 20][f], 30)
            P['twist'] = [0, -20, -24, 18, 8][f]; P['lean'] = [0, -3, -2, 5, 2][f]; P['legL'] = (14, 6); P['legR'] = (-10, 8)
        elif style == 'claw':
            k = [0, .5, 1, .4, .1][f]; P['armR'] = (20, 30 + 100 * k, 40 - 30 * k); P['armL'] = (20, 30 + 100 * k, 40 - 30 * k); P['lean'] = 10 * k - 4
        elif style == 'cast':
            k = [0, .5, 1, 1, .4][f]; P['armR'] = (16 + 12 * k, 20 + 115 * k, 30 * (1 - k) + 8); P['armL'] = (16 + 12 * k, 20 + 115 * k, 30 * (1 - k) + 8); P['lean'] = -4 * k
        elif style == 'smash':
            k = [0, .7, 1, .3, 0][f]; P['armR'] = (6, 40 + 140 * k if f < 3 else 60 - 40 * f / 4, 20); P['armL'] = (6, 40 + 140 * k if f < 3 else 60 - 40 * f / 4, 20)
            P['lean'] = [0, -6, -8, 12, 6][f]
        P['t'] = f / (ATK - 1)
    if anim == 'die': P['t'] = f / (DIE - 1)
    return P
def hskel(P, D):
    J = {}
    for s, k in ((-1, 'R'), (1, 'L')):
        hp, kn = P['leg' + k]; Hh = v(s * D['hipw'], D['hip'], 0); K = Hh + D['thigh'] * leg_dir(hp); A = K + D['shin'] * leg_dir(hp - kn)
        J['hip' + k], J['knee' + k], J['ank' + k] = Hh, K, A
    low = min(J['ankR'][1], J['ankL'][1]); dy = 1.7 * D['limb'] - low + P['bob'] * .3
    for k in list(J): J[k] = J[k] + v(0, dy, 0)
    up = v(0, dy, 0); tw = rot_y(R(P['twist'])) @ rot_x(R(P['lean']))
    piv = v(0, D['waist'] + dy, 0); T = lambda p: tw @ (p - piv) + piv
    J['pelvis'] = v(0, D['hip'] + .8, 0) + up; J['waist'] = v(0, D['waist'], 0) + up; J['chest'] = T(v(0, D['chest'], .2) + up)
    J['neck'] = T(v(0, D['sh_y'] + 2.6 * D['neck'], 0) + up); J['head'] = T(v(0, D['head_y'], .4) + up); J['M'] = tw
    for s, k in ((-1, 'R'), (1, 'L')):
        roll, pitch, elb = P['arm' + k]; S = T(v(s * D['shw'], D['sh_y'], 0) + up)
        u = tw @ arm_dir(s, roll, pitch); E = S + D['uarm'] * u; f = tw @ arm_dir(s, roll * .6, pitch + elb); W = E + D['farm'] * f
        J['sh' + k], J['el' + k], J['wr' + k], J['fdir' + k] = S, E, W, f; J['hand' + k] = W + f * 1.3 * D['limb']
    J['D'] = D; J['P'] = P; J['fwd'] = tw @ v(0, 0, 1); J['out'] = tw @ v(-1, 0, 0)
    return J
def hbody(sc, J, g='skin', limbg=None, torsog=None, thick=1.0, hands=True, feet='feet', handg=None):
    D = J['D']; t = thick * D['limb']; L = limbg or g; Tg = torsog or g; M = J['M']; tw, th, td = D['torso']
    sc.ell(Tg, J['pelvis'], (D['hipw'] + 2.4 * t, 2.6 * t, 3.3 * t), k=1.2)
    sc.ell(Tg, J['waist'], (tw * .78, 3.4 * t, td * .92), M=M)
    sc.ell(Tg, J['chest'], (tw, th, td), M=M)
    sc.cone(Tg, J['neck'] - v(0, 2.4, 0), J['neck'] + v(0, 1.2, 0), 1.9 * t * D['neck'], 1.7 * t * D['neck'])
    for s in 'RL':
        sc.cone(L, J['hip' + s], J['knee' + s], 2.6 * t, 2.1 * t); sc.cone(L, J['knee' + s], J['ank' + s], 2.1 * t, 1.6 * t)
        if feet: sc.ell(feet if feet != True else L, J['ank' + s] + v(0, -.7, 1.1), (1.7 * t, 1.2 * t, 2.6 * t))
        sc.cone(L, J['sh' + s], J['el' + s], 2.0 * t, 1.65 * t); sc.cone(L, J['el' + s], J['wr' + s], 1.65 * t, 1.35 * t)
        if hands: sc.sphere(handg or L, J['hand' + s], 1.85 * t)
def P_(J):
    Hc = J['head']; M = J['M']; return lambda x, y, z: Hc + M @ v(x, y, z)
def eyes(sc, J, x=3.0, y=-.6, z=None, r=1.1, g='eye', pupil='pupil'):
    P = P_(J); z = J['D']['hr'] * .86 if z is None else z
    for s in (-1, 1):
        sc.sphere(g, P(s * x, y, z), r)
        if pupil: sc.sphere(pupil, P(s * x * 1.02, y - .1, z + r * .7), r * .55)

# ------------------------------------------------------------------ rig quadrúpede
def qpose(anim, f):
    P = dict(anim=anim, f=f, ph=0.0, lunge=0.0, head=0.0, tail=0.0, t=0.0, bob=0.0, rear=0.0)
    if anim == 'walk' and f > 0: P['ph'] = (f - 1) / WALK * 2 * math.pi; P['tail'] = math.sin(P['ph']) * .4; P['bob'] = abs(math.cos(P['ph'])) * .6
    if anim == 'atk': k = [0, .5, 1, .6, .2][f]; P['lunge'] = k; P['head'] = k; P['rear'] = [0, .6, .2, 0, 0][f]; P['t'] = f / 4
    if anim == 'die': P['t'] = f / (DIE - 1)
    return P
def qskel(P, Q):
    """Q: L comprimento, w meia-largura, hs altura do ombro, leg comprimento da perna"""
    J = {'P': P, 'Q': Q}; L, w, hs, leg = Q['L'], Q['w'], Q['hs'], Q['leg']
    rear = P['rear'] * 6; lz = P['lunge'] * 3
    J['shoulder'] = v(0, hs + rear + P['bob'], L / 2 + lz); J['hipc'] = v(0, hs * .96 + P['bob'] * .5, -L / 2 + lz * .4)
    for i, (k, s, z0, ph0) in enumerate((('FR', -1, 1, 0), ('FL', 1, 1, math.pi), ('BR', -1, -1, math.pi), ('BL', 1, -1, 0))):
        top = (J['shoulder'] if z0 > 0 else J['hipc']) + v(s * w, -1.5, 0)
        ph = P['ph'] + ph0; sw = math.sin(ph) * 28 if P['anim'] == 'walk' and P['f'] > 0 else 0; lift = max(0, math.cos(ph)) * 30 if P['anim'] == 'walk' and P['f'] > 0 else 0
        if z0 > 0 and P['rear'] > 0: sw = -40 * P['rear']; lift = 50 * P['rear']
        kdir = rot_x(-R(sw)) @ v(0, -1, 0); knee = top + kdir * leg * .5
        fdir = rot_x(-R(sw - lift * (1 if z0 > 0 else -1))) @ v(0, -1, 0); foot = knee + fdir * leg * .5
        J['top' + k], J['knee' + k], J['foot' + k] = top, knee, foot
    low = min(J['foot' + k][1] for k in ('FR', 'FL', 'BR', 'BL'))
    if P['rear'] > 0: low = min(J['footBR'][1], J['footBL'][1])
    dy = Q.get('footr', 1.4) - low
    for k in list(J):
        if isinstance(J[k], np.ndarray): J[k] = J[k] + v(0, dy, 0)
    hd = P['head']; J['neckb'] = J['shoulder'] + v(0, 2, 1); J['headc'] = J['shoulder'] + v(0, Q['neck_up'] - hd * 4, Q['neck_fw'] + hd * 3)
    J['tailb'] = J['hipc'] + v(0, 1, -1.5); J['tail_sw'] = P['tail']
    return J
def qbody(sc, J, g='fur', legg=None, belly=None, k=1.6):
    Q = J['Q']; lg = legg or g
    sc.ell(g, J['shoulder'] + v(0, -.5, -1), (Q['w'] + Q['bw'], Q['bh'] * 1.05, Q['bw'] + 3.6), k=k)
    sc.ell(g, (J['shoulder'] + J['hipc']) / 2 + v(0, -.6, 0), (Q['w'] + Q['bw'] * .8, Q['bh'] * .92, Q['L'] / 2 + 1.5))
    sc.ell(g, J['hipc'], (Q['w'] + Q['bw'] * .9, Q['bh'], Q['bw'] + 3.2))
    if belly: sc.ell(belly, (J['shoulder'] + J['hipc']) / 2 + v(0, -Q['bh'] * .55, 0), (Q['w'] + Q['bw'] * .5, Q['bh'] * .45, Q['L'] / 2), k=1)
    for k2 in ('FR', 'FL', 'BR', 'BL'):
        r = Q['lr']; sc.cone(lg, J['top' + k2], J['knee' + k2], r * 1.25, r); sc.cone(lg, J['knee' + k2], J['foot' + k2], r, r * .8)
        sc.ell(Q.get('pawg', lg), J['foot' + k2] + v(0, -.3, .6), (r * 1.05, r * .7, r * 1.3))

# ------------------------------------------------------------------ montagem e pintura
DIRS = {'up': 180, 'down': 0, 'right': 90}
DEFMATS = {'thin_w': '#e8e4dc', 'gold': ('#f0c040', .8), 'steel': ('#a8b0c0', .9), 'iron': ('#7a7e88', .6), 'wood': '#7a5030', 'leather': '#5a3a22', 'bone': '#e4dcc4',
           'cloth': '#6a5a3a', 'teeth': '#f4f0e0', 'horn': '#d8c8a0', 'claw': '#e8e0d0', 'nose': '#3a2a2a', 'dark': '#2a2430', 'red': '#c82a2a', 'white': '#f0eee6',
           'g_fire': '#ff8a2a', 'g_ice': '#8fd8ff', 'g_gem': '#c58cff', 'g_red': '#ff3a3a', 'g_green': '#7aff6a', 'g_eye': '#ffe04a', 'thin_s': ('#b8c0d0', .8)}
def die_tf(sc, t, kind, H=40):
    if kind == 'quad': th = R(90 * min(1, t * 1.3)); sc.transform(rot_z(-th), t=v(-H * .3 * math.sin(th), 0, 0), pivot=v(6, 0, 0))
    elif kind == 'float': sc.scale(max(.15, 1 - t * .8), pivot=v(0, 0, 0)); sc.transform(rot_z(-R(70 * t)), t=v(0, 0, 0), pivot=v(0, 0, 0))
    else:
        ang = [0, 12, 40, 72, 90][min(4, int(round(t * 4)))]; th = R(ang); sc.transform(rot_z(-th), t=v(-H * .48 * math.sin(th), 0, 0), pivot=v(2, 0, 0))
class Mon:
    def __init__(s, name, kind, build, mats, ns=1.0, ext=(28, 58), style='slash', dims=None, quad=None, fly=0):
        s.name, s.kind, s.build, s.ns, s.ext, s.style, s.dims, s.quad, s.fly = name, kind, build, ns, ext, style, dims or (dict(HUM) if kind == 'hum' else None), quad, fly
        s.mats = {}
        for k, c in {**DEFMATS, **mats}.items():
            if isinstance(c, tuple) and len(c) == 2 and isinstance(c[1], (int, float)) and not isinstance(c[0], int): col, met = c
            else: col, met = c, 0
            col = hexc(col) if isinstance(col, str) else col
            s.mats[k] = (glow_ramp(col), 0) if k.startswith('g_') or k in ('eye_g',) else (ramp(col), met)
        s.mats.setdefault('eye', (ramp((250, 246, 230)), 0)); s.mats.setdefault('pupil', (ramp((30, 20, 24)), .5))
    def frame_size(s):
        E, H = s.ext; fw = int(math.ceil(max(2 * E, H + 6) * s.ns / 2) * 2); return fw
    def joints(s, anim, f):
        if s.kind == 'hum': return hskel(hpose(anim, f, s.style), s.dims)
        if s.kind == 'quad': return qskel(qpose(anim, f), s.quad)
        P = dict(anim=anim, f=f, t=(f / WALK if anim == 'walk' else f / (ATK - 1)), ph=(f / WALK * 2 * math.pi if anim == 'walk' else 0)); return {'P': P}
    def render(s, anim, f, d):
        J = s.joints(anim, f); sc = Scene(); s.build(sc, J)
        if anim == 'die': die_tf(sc, f / (DIE - 1), s.kind, s.ext[1])
        sc.transform(rot_y(R(DIRS[d])))
        if s.fly: sc.transform(I3, t=v(0, s.fly * (1 - f / (DIE - 1) if anim == 'die' else 1), 0))
        fw = s.frame_size(); ns = s.ns
        buf, names = sc.render(W=fw * 2, H=fw * 2, S=2 * ns, OX=fw / (2 * ns), OY=(fw - 4 * ns) / ns)
        prio = [i for i, n in enumerate(names) if n.startswith(('g_', 'eye', 'pupil', 'w_', 'thin'))]
        g, dep, n = reduce2(buf, prio)
        return paint(g, dep, n, names, s.mats, set(names))
    def sheet(s, quick=False):
        fw = s.frame_size(); im = Image.new('RGBA', (7 * fw, 9 * fw))
        def put(a, row, col, mirror_row=None):
            p = Image.fromarray(a, 'RGBA'); im.paste(p, (col * fw, row * fw))
            if mirror_row is not None: im.paste(p.transpose(Image.FLIP_LEFT_RIGHT), (col * fw, mirror_row * fw))
        dirs = (('up', 0, None), ('down', 2, None), ('right', 3, 1))
        for d, row, mr in dirs:
            for f in range(WALK + 1):
                if quick and f not in (0, 2) and d != 'down': continue
                put(s.render('walk', f, d), row, f, mr)
            for f in range(ATK):
                if quick and d != 'right': continue
                put(s.render('atk', f, d), 4 + row, f, None if mr is None else 4 + mr)
        for f in range(DIE):
            if quick and f not in (0, 4): continue
            put(s.render('die', f, 'down'), 8, f)
        bb = im.crop((0, 2 * fw, fw, 3 * fw)).getbbox() or (0, 0, fw, fw)
        meta = {'fw': fw, 'ns': s.ns, 'foot': round(4 * s.ns), 'h': fw - bb[1] - round(4 * s.ns), 'walk': WALK, 'atk': ATK, 'die': DIE, 'fly': 1 if s.fly else 0}
        return im, meta
