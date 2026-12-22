"""Ícones de itens em pixel art (32×32) a partir de modelos 3D. Arte original de Reinos de Aldor."""
import math, json, os, sys, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from core import Scene, rot_x, rot_y, rot_z, look_axis, reduce2, paint, ramp, I3
R = math.radians
def v(*a): return np.array(a, float)
E = R(30); PM = np.stack([v(1, 0, 0), v(0, math.cos(E), -math.sin(E)), v(0, math.sin(E), math.cos(E))], 1)
def nrm(a): a = np.asarray(a, float); return a / np.linalg.norm(a)

def glow_ramp(c):
    r = ramp(c); w = (255, 255, 255, 255)
    mix = lambda a, b, t: tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3)) + (255,)
    return [r[2], r[3], r[4], r[5], mix(r[5], w, .4), mix(r[5], w, .75)]

# ------------------------------------------------------------------ paletas (material do item)
def P(main, trim, grip, gem, cloth, wood, fancy=0, glow=False, mh=True, metal=.8):
    return dict(main=main, trim=trim, grip=grip, gem=gem, cloth=cloth, wood=wood, fancy=fancy, glow=glow, mh=mh, metal=metal)
PALS = {
  'ferro': P((150, 150, 158), (132, 108, 78), (112, 72, 46), (210, 80, 70), (128, 104, 80), (136, 90, 52), 0, mh=False),
  'aco': P((176, 194, 218), (96, 104, 120), (84, 54, 36), (90, 170, 255), (70, 96, 150), (112, 72, 44), 1, mh=False),
  'runico': P((98, 108, 132), (80, 220, 250), (58, 50, 62), (90, 235, 255), (52, 72, 96), (76, 64, 74), 2, glow=True, mh=False),
  'mitril': P((204, 238, 250), (126, 204, 242), (70, 92, 124), (160, 244, 255), (200, 226, 240), (196, 214, 226), 2),
  'celestial': P((244, 244, 252), (244, 198, 78), (230, 216, 186), (120, 212, 255), (250, 246, 236), (236, 220, 180), 3),
  'abissal': P((86, 60, 128), (224, 80, 255), (42, 32, 54), (246, 100, 255), (66, 44, 98), (60, 44, 70), 3, glow=True),
  'draconiano': P((190, 56, 42), (238, 182, 62), (62, 42, 32), (255, 168, 40), (150, 42, 32), (94, 50, 36), 3),
  'primordial': P((252, 214, 108), (255, 250, 236), (128, 64, 170), (255, 96, 210), (255, 242, 206), (230, 190, 110), 3, glow=True),
  'bastiao': P((194, 216, 242), (122, 172, 242), (60, 70, 100), (140, 200, 255), (80, 120, 200), (120, 140, 170), 2),
  'dragao': P((236, 104, 52), (244, 196, 80), (70, 40, 30), (255, 200, 60), (190, 60, 30), (110, 56, 36), 3),
  'arcano': P((152, 104, 214), (226, 176, 255), (70, 40, 100), (240, 140, 255), (110, 62, 172), (96, 70, 120), 3, glow=True),
  'ceifador': P((76, 96, 78), (160, 232, 128), (36, 44, 36), (170, 255, 140), (42, 60, 44), (70, 80, 62), 3, glow=True),
}
MAT_KEYS = ['ferro', 'aco', 'runico', 'mitril', 'celestial', 'abissal', 'draconiano', 'primordial']
def mats_for(p):
    m = {
      'main': (ramp(p['main'], hue_shift=p['mh']), p['metal']), 'trim': (ramp(p['trim']), .7), 'grip': (ramp(p['grip']), 0),
      'gem': (ramp(p['gem']), 1.3), 'cloth': (ramp(p['cloth']), 0), 'wood': (ramp(p['wood']), 0), 'dark': (ramp((40, 34, 44)), 0),
      'glow': (glow_ramp(p['trim']), 0) if p['glow'] else (ramp(p['trim']), .7), 'gglow': (glow_ramp(p['gem']), 0),
      'red': (ramp((220, 52, 52)), .2), 'white': (ramp((240, 238, 230)), 0), 'gold': (ramp((240, 186, 62)), .8), 'leather': (ramp((122, 78, 46)), 0),
      'bone': (ramp((228, 220, 198)), 0), 'chain': (ramp((176, 176, 186), hue_shift=False), .9),
    }
    return m

# ------------------------------------------------------------------ armas (diagonal ↗)
D45 = nrm((1, 1, 0)); N45 = nrm((-1, 1, 0)); Z = v(0, 0, 1)
def blade(sc, a, b, w, t, g='main'):
    d = b - a; L = np.linalg.norm(d); d = d / L; c = (a + b) / 2; side = nrm(np.cross(d, Z))
    for s in (-1, 1):
        A = look_axis(d) @ rot_y(R(s * 28)); sc.box(g, c + side * s * w * .45, (w * .55, L / 2, t), rr=.15, M=look_axis(d), k=.0)
def i_espada(sc, p):
    f = p['fancy']; a = v(-3.5, -3.5, 0); tip = v(11.2, 11.2, 0)
    L = np.linalg.norm(tip - a) - 2.6; c = a + D45 * L / 2; A = look_axis(D45)
    sc.box('main', c, (2.5, L / 2, .8), rr=.3, M=A @ rot_y(R(30)))
    sc.cone('main', a + D45 * L, tip, 2.2, .1)
    if p['glow']: sc.box('glow', c + Z * .55 + D45 * .5, (.42, L / 2 - 1.2, .3), rr=.1, M=A)
    gw = 5.0 + f * .6; sc.box('trim', a, (1.25, gw, 1.25), rr=.5, M=look_axis(N45))
    if f >= 3:
        for s in (-1, 1): sc.cone('trim', a + N45 * s * gw, a + N45 * s * (gw + 1.4) + D45 * 3.0, 1.1, .2)
    sc.sphere('gem', a + Z * 1.1, 1.2 + f * .15)
    sc.cone('grip', a - D45 * .8, a - D45 * 5.2, 1.3, 1.2)
    for i in range(3): sc.torus('dark', a - D45 * (1.6 + i * 1.3), 1.3, .3, M=look_axis(D45))
    sc.sphere('trim', a - D45 * 6.4, 1.9)
def i_cajado(sc, p):
    f = p['fancy']; a = v(-11, -11, 0); top = v(6.5, 6.5, 0)
    sc.cone('wood', a, top, 1.35, 1.55)
    for i in range(2): sc.torus('trim', a + D45 * (4 + i * 9), 1.5, .5, M=look_axis(D45))
    o = top + D45 * 3.4; sc.sphere('gglow', o, 3.2)
    for k in range(4):
        ang = k * math.pi / 2 + .5; d = nrm(N45 * math.cos(ang) + Z * math.sin(ang))
        sc.cone('trim', top - D45 * .4, o + d * 3.0 + D45 * 1.6, .75, .25)
    if f >= 2:
        for s in (-1, 1): sc.ell('trim', top - D45 * 1.6 + N45 * s * 2.2, (.8, 2.6, .6), M=look_axis(N45 * s + D45 * .3))
def i_arco(sc, p):
    f = p['fancy']; pts = []
    for t in np.linspace(-1.25, 1.25, 13): pts.append(N45 * 12.2 * math.sin(t) * -1 + D45 * (4.6 * math.cos(t) - 1.8))
    pts = [q + v(-1, -1, 0) for q in pts]
    for i in range(len(pts) - 1):
        mid = abs(i - 5.5) < 1.6; sc.cone('wood' if not mid else 'grip', pts[i], pts[i + 1], 1.4 if mid else 1.05, 1.4 if mid else 1.05)
    for q in (pts[0], pts[-1]): sc.sphere('trim', q, 1.25)
    if f >= 2:
        for q, s in ((pts[2], 1), (pts[-3], -1)): sc.ell('trim', q + D45 * .8, (.7, 2.2, .6), M=look_axis(D45 - N45 * s * .5))
    sc.cone('white', pts[0], pts[-1], .36, .36)
    a = v(-9.5, -9.5, 1.4); b = v(9.5, 9.5, 1.4)
    sc.cone('wood', a, b - D45 * 2, .45, .45); sc.cone('main', b - D45 * 2.6, b + D45 * .6, 1.2, .1)
    for s in (-1, 1): sc.ell('red', a + D45 * 1.4 + N45 * s * .9, (.5, 1.7, .9), M=look_axis(D45))
def i_maca(sc, p):
    f = p['fancy']; a = v(-10.5, -10.5, 0); hd = v(4.8, 4.8, 0)
    sc.cone('wood', a, hd, 1.35, 1.35); sc.sphere('trim', a - D45 * .4, 1.8)
    for i in range(3): sc.torus('grip', a + D45 * (2 + i * 1.4), 1.4, .38, M=look_axis(D45))
    sc.torus('trim', hd - D45 * 2.4, 1.6, .55, M=look_axis(D45))
    sc.sphere('main', hd + D45 * 1.8, 4.4)
    for k in range(6):
        ang = k * math.pi / 3; d = nrm(N45 * math.cos(ang) + Z * math.sin(ang)); sc.cone('main', hd + D45 * 1.6, hd + D45 * 1.6 + d * (5.8 + f * .4), 1.3, .15)
    sc.cone('main', hd + D45 * 1.6, hd + D45 * 7.6, 1.2, .1)
    if f >= 2: sc.sphere('gem', hd + D45 * 1.6 + Z * 3.6, 1.1)
def i_cetro(sc, p):
    f = p['fancy']; a = v(-11, -11, 0); top = v(5, 5, 0); g = 'trim'
    sc.cone(g, a, top, 1.3, 1.4); sc.sphere(g, a, 1.8)
    for i in range(2): sc.torus('main', a + D45 * (3.5 + i * 7), 1.3, .5, M=look_axis(D45))
    c = top + D45 * 4.2; Q = look_axis(Z)
    sc.torus(g, c, 4.0, .75, M=rot_x(R(90)))
    sc.sphere('gglow', c, 2.2)
    for k in range(8):
        ang = k * math.pi / 4; d = v(math.cos(ang), math.sin(ang), 0); sc.cone(g, c + d * 4.4, c + d * 6.6, .8, .1)
    sc.ell(g, top + D45 * .3, (1.8, 1.2, 1.2), M=look_axis(D45))
def i_foice(sc, p):
    f = p['fancy']; a = v(-8.5, -12, 0); top = v(5.5, 9.5, 0); d = nrm(top - a)
    sc.cone('wood', a, top, 1.35, 1.4); sc.sphere('trim', a - d * .3, 1.7)
    sc.torus('trim', top - d * 1.2, 1.5, .5, M=look_axis(d))
    side = nrm(np.cross(Z, d))
    pts = [top + side * (10.5 * math.sin(t)) - d * (10.5 * (1 - math.cos(t)) * .62) for t in np.linspace(0, 2.0, 12)]
    for i in range(len(pts) - 1): sc.cone('main', pts[i] + d * .4, pts[i + 1] + d * .4, max(.45, 2.7 - i * .23), max(.35, 2.5 - i * .23))
    if p['glow']:
        for i in range(2, len(pts) - 3): sc.sphere('glow', pts[i] + Z * 1.4 + d * .6, .5)
    sc.sphere('bone' if f >= 2 else 'trim', top + d * .3, 1.9)
    if f >= 2: sc.sphere('gem', top + d * .5 + Z * 1.6, .75)

# ------------------------------------------------------------------ armaduras
def i_capuz(sc, p):
    f = p['fancy']; sc.ell('cloth', v(0, 1, -1), (9.5, 10, 9), k=1.2); sc.cone('cloth', v(0, 6, -6), v(0, 2, -12), 3, .5)
    sc.cone('cloth', v(0, -6, -1), v(0, -11, -1), 9.6, 12)
    sc.ell('dark', v(0, -1.5, 7.2), (5.6, 6.6, 3.2)); sc.ell('cloth', v(0, -1.5, 9.6), (6.2, 7.4, 4), sub=1)
    sc.torus('trim', v(0, -1.4, 5.0), 6.3, .7, M=rot_x(R(80)))
    if f >= 2: sc.sphere('gem', v(0, 5.6, 6.4), 1.2)
    sc.box('cloth', v(0, -16, 0), (16, 3.4, 16), sub=1)
def i_elmo(sc, p):
    f = p['fancy']; c = v(0, 0, 0)
    sc.ell('main', c + v(0, 1, 0), (9, 9.4, 9.2), k=.5); sc.box('main', c + v(0, -11, 0), (12, 4, 12), sub=1)
    sc.cyl('main', c + v(0, -5.4, 0), 9.4, 1.4, rr=.6)
    sc.box('dark', c + v(0, -.8, 7.6), (6.4, .95, 1.6), rr=.3); sc.box('dark', c + v(0, -3.4, 7.8), (.85, 2.4, 1.6), rr=.3)
    sc.torus('trim', c + v(0, 2.4, 0), 9.1, .65); sc.box('trim', c + v(0, 6, 7.8), (.7, 3.6, .7), rr=.3, M=rot_x(R(-28)))
    for i in range(5): sc.ell('red' if f < 2 else 'gem', c + v(0, 10 + math.sin(i * .6) * 1.6, 3 - i * 2.2), (1.6, 2.4, 2), k=1.2)
    if f >= 3:
        for s in (-1, 1):
            for i in range(3): sc.ell('white' if p['main'][0] > 200 else 'trim', c + v(s * (9 + i * 1.2), 3 + i * 2.2, -1 - i), (1.2, 3 - i * .4, .7), M=rot_z(R(-s * (30 + i * 15))))
def i_coroa(sc, p):
    f = p['fancy']; g = 'main' if p['main'][0] > 180 or f >= 3 else 'gold'
    sc.cyl(g, v(0, -3, 0), 9.6, 2.6, rr=.6); sc.cyl(g, v(0, -3, 0), 8.4, 4, rr=.2, sub=1)
    for k in range(5):
        ang = -math.pi / 2 + (k - 2) * .62; d = v(math.sin(ang + math.pi / 2), 0, math.cos(ang + math.pi / 2))
        base = v(0, -.6, 0) + d * 9.0; sc.cone(g, base, base + v(0, 6.4 if k % 2 == 0 else 4.4, 0) - d * .6, 1.9, .5); sc.sphere(g, base + v(0, (6.8 if k % 2 == 0 else 4.8), 0) - d * .6, 1.0)
        sc.sphere('gem' if k % 2 == 0 else 'red', v(0, -3, 0) + d * 9.7, 1.15)
    sc.box(g, v(0, -12, 0), (14, 6.6, 14), sub=1)
def torso(sc, g, ex=0):
    sc.ell(g, v(0, 1.8, 0), (8.2 + ex, 6.8 + ex, 5.4 + ex), k=1.6); sc.ell(g, v(0, -5, 0), (6.6 + ex, 5.2 + ex, 4.6 + ex))
    sc.box(g, v(0, -12.8, 0), (14, 3, 14), sub=1); sc.ell(g, v(0, 9.4, 1.2), (4.2, 3.0, 4.6), sub=1)
def i_gibao(sc, p):
    torso(sc, 'cloth', .3)
    for s in (-1, 1): sc.cone('cloth', v(s * 7.4, 5.2, 0), v(s * 11.4, -1.5, .5), 3.0, 2.4)
    for i in range(3): sc.box('dark', v(0, 3.4 - i * 4, 5.9 - i * .3), (6.4 - i * .5, .25, .4), rr=.1)
    sc.box('dark', v(0, -.5, 6.0), (.3, 7.4, .4), rr=.1)
    sc.torus('leather', v(0, -6.2, 0), 6.9, .9); sc.box('trim', v(0, -6.2, 6.9), (1.3, 1.1, .5), rr=.3)
    sc.torus('trim', v(0, 8.0, .8), 4.4, .7, M=rot_x(R(-12)))
def i_couraca(sc, p):
    f = p['fancy']; torso(sc, 'main')
    sc.box('main', v(0, 1, 5.4), (.5, 7.6, .5), rr=.4); sc.torus('trim', v(0, 8.0, .9), 4.6, .75, M=rot_x(R(-12)))
    sc.torus('trim', v(0, -8.6, 0), 6.3, .8); sc.torus('leather', v(0, -4.8, 0), 6.9, .7)
    for s in (-1, 1): sc.sphere('trim', v(s * 4.6, 4.2, 5.2), .8)
    if f >= 2: sc.sphere('gem', v(0, 2.2, 6.0), 1.4)
def i_peitoral(sc, p):
    f = p['fancy']; torso(sc, 'main', -.3)
    for s in (-1, 1):
        sc.ell('main', v(s * 8.6, 5.2, .4), (4.6, 3.6, 4.8), M=rot_z(R(s * 22))); sc.torus('trim', v(s * 8.6, 4.6, .4), 4.2, .55, M=rot_z(R(s * 22)))
        if f >= 3: sc.cone('trim', v(s * 9.6, 7.6, 0), v(s * 12.6, 11.4, -.5), 1.0, .1)
    sc.box('trim', v(0, 1.4, 5.6), (.6, 4.6, .5), rr=.3); sc.box('trim', v(0, 2.6, 5.6), (3.0, .6, .5), rr=.3)
    sc.sphere('gem', v(0, 2.6, 6.2), 1.3); sc.torus('trim', v(0, -8.6, 0), 6.0, .8)
def legs(sc, g, ex=0, kn=None):
    sc.ell(g, v(0, 7, 0), (7.4 + ex, 3.4, 4.4 + ex), k=1)
    for s in (-1, 1): sc.cone(g, v(s * 3.6, 6.5, 0), v(s * 4.6, -11.5, .5), 3.6 + ex, 2.6 + ex, k=1)
    sc.box(g, v(0, -3, 0), (.35, 6, 6), sub=1)
def i_calcas(sc, p):
    legs(sc, 'cloth'); sc.torus('leather', v(0, 7.6, 0), 7.3, .9, M=rot_x(R(-4))); sc.box('trim', v(0, 7.6, 7.1), (1.2, 1.1, .5), rr=.3)
    for s in (-1, 1): sc.torus('trim', v(s * 4.55, -10.6, .5), 2.7, .55)
def i_grevas(sc, p):
    f = p['fancy']; legs(sc, 'main', .2); sc.torus('trim', v(0, 7.6, 0), 7.5, .8)
    for s in (-1, 1):
        sc.ell('trim', v(s * 4.2, -1.6, 3.4), (2.6, 2.2, 1.6)); sc.torus('trim', v(s * 4.6, -10.6, .5), 2.9, .6)
        if f >= 2: sc.sphere('gem', v(s * 4.2, -1.6, 5.0), .8)
def i_perneiras(sc, p):
    legs(sc, 'leather'); sc.torus('dark', v(0, 7.6, 0), 7.3, .8)
    for s in (-1, 1):
        sc.ell('main', v(s * 4.2, -1.6, 3.2), (2.6, 2.4, 1.5))
        for i in range(2): sc.torus('dark', v(s * 4.3, 2 - i * 7.6, .3), 3.4 - i * .4, .4)
def boot(sc, g, o, s=1):
    sc.cone(g, o + v(0, 10, 0), o + v(0, 0, 0), 3.6, 3.6, k=1); sc.ell(g, o + v(s * 3.6, -1.6, 0), (6.6, 3.0, 3.4), k=1)
    sc.box(g, o + v(0, -7.2, 0), (12, 2.6, 12), sub=1)
def i_sandalias(sc, p):
    for s_, dx in ((-1, -4.6), (1, 4.6)):
        o = v(dx, 0, 0); Q = rot_z(R(s_ * 10)) @ rot_x(R(-25))
        sc.ell('leather', o, (3.6, 8.6, 1.2), M=Q, k=.4); sc.ell('dark', o + Q @ v(0, 0, -1.0), (3.7, 8.8, .8), M=Q)
        for i, y in enumerate((5.2, 1.2, -3.0)): sc.box('trim', o + Q @ v(0, y, 1.2), (3.3, .75, .6), rr=.4, M=Q)
        sc.torus('trim', o + Q @ v(0, -6.6, 2.2), 2.4, .55, M=Q @ rot_x(R(90)))
        sc.sphere('gem', o + Q @ v(0, 1.2, 1.9), .7)
def i_botas(sc, p):
    boot(sc, 'leather', v(-1.5, -1, 0)); sc.cyl('trim', v(-1.5, 9.6, 0), 4.2, 1.2, rr=.5); sc.torus('dark', v(-1.5, 2, 0), 3.8, .5)
    sc.box('main', v(2.2, -2, 3.4), (1, .8, .5), rr=.3)
def i_escarpes(sc, p):
    f = p['fancy']; boot(sc, 'main', v(-1.5, -1, 0))
    for i in range(3): sc.torus('trim', v(-1.5, 7.6 - i * 3.6, 0), 3.85, .5)
    sc.ell('trim', v(-1.5, 3.4, 3.4), (1.9, 1.9, .9))
    if f >= 2: sc.sphere('gem', v(-1.5, 3.4, 4.2), .9)
    if f >= 3:
        for s in (-1, 1): sc.cone('trim', v(-1.5 + s * 3.4, 9.6, 0), v(-1.5 + s * 6.6, 13, -1), 1, .1)
def i_anel(sc, p):
    sc.torus('main', v(0, -2, 0), 7.2, 1.7, M=rot_x(R(70))); sc.cyl('trim', v(0, 5.0, .4), 3.0, 1.0, rr=.4)
    sc.sphere('gem', v(0, 6.6, .4), 2.7)
    for k in range(4): ang = k * math.pi / 2 + .78; sc.cone('trim', v(0, 5.4, .4), v(math.cos(ang) * 2.8, 8.2, math.sin(ang) * 2.8 + .4), .55, .3)
def i_aro(sc, p):
    Q = rot_x(R(62)); ax = Q @ v(0, 1, 0)
    sc.cyl('main', v(0, 0, 0), 8.8, 2.1, rr=.6, M=Q); sc.cyl('main', v(0, 0, 0), 6.6, 3.0, rr=.2, M=Q, sub=1)
    for s_ in (-1, 1): sc.torus('trim', ax * s_ * 2.0, 8.0, .55, M=Q)
    for k in range(5):
        ang = math.pi * (1.2 + k * .15); d = Q @ v(math.cos(ang), 0, math.sin(ang)); sc.sphere('gem', d * 8.9, .95)
def i_selo(sc, p):
    sc.torus('main', v(0, -3, 0), 6.6, 1.8, M=rot_x(R(70))); sc.cyl('main', v(0, 4, .3), 4.6, 1.6, rr=.6, M=rot_x(R(-20)))
    sc.cyl('trim', v(0, 5.6, -.3), 3.4, .5, rr=.2, M=rot_x(R(-20)))
    sc.box('dark', v(0, 6.2, -.5), (.6, .4, 2.2), rr=.1, M=rot_x(R(-20))); sc.box('dark', v(0, 6.2, -.5), (2.2, .4, .6), rr=.1, M=rot_x(R(-20)))
def chain(sc, top_y=12, w=8.0, bot=(0, 2.5)):
    pts = [v(-w + 2 * w * t, top_y - 9.5 * math.sin(math.pi * t), -2) for t in np.linspace(0, 1, 15)]
    for i, q in enumerate(pts): sc.torus('chain', q, .9, .35, M=rot_y(R(90 if i % 2 else 0)) @ rot_z(R(30)))
def i_pingente(sc, p):
    chain(sc); sc.torus('trim', v(0, 2.3, 0), 1.2, .45)
    sc.ell('gem', v(0, -4.2, 0), (3.6, 5.2, 2.4)); sc.cone('gem', v(0, -2, 0), v(0, 2, 0), 2.6, .5)
    sc.torus('trim', v(0, -1.6, 0), 2.6, .55)
def i_amuleto(sc, p):
    chain(sc); sc.torus('trim', v(0, 2.3, 0), 1.2, .45)
    c = v(0, -4.5, 0); Q = rot_x(R(90)); sc.cyl('main', c, 6.0, .9, rr=.5, M=Q); sc.torus('trim', c + v(0, 0, .4), 5.6, .6)
    sc.sphere('gem', c + v(0, 0, 1.0), 2.6)
    for k in range(6): ang = k * math.pi / 3; sc.sphere('trim', c + v(math.cos(ang) * 4.0, math.sin(ang) * 4.0, 1.0), .7)
def i_talisma(sc, p):
    chain(sc); sc.torus('trim', v(0, 2.3, 0), 1.2, .45)
    c = v(0, -5, 0)
    for k in range(6):
        ang = k * math.pi / 3 + math.pi / 2; d = v(math.cos(ang), math.sin(ang), 0); sc.ell('main', c + d * 3.8, (1.6, 3.6, 1.0), M=look_axis(d))
    sc.sphere('main', c, 3.0); sc.sphere('gem', c + v(0, 0, 1.6), 2.0)

WEAPONS = {'guerreiro': ('espada', i_espada), 'mago': ('cajado', i_cajado), 'arqueira': ('arco', i_arco), 'guardiao': ('maca', i_maca), 'sacerdotisa': ('cetro', i_cetro), 'necromante': ('foice', i_foice)}
ARMOR = {'elmo': [('Capuz', i_capuz), ('Elmo', i_elmo), ('Coroa', i_coroa)], 'peito': [('Gibão', i_gibao), ('Couraça', i_couraca), ('Peitoral', i_peitoral)],
         'calcas': [('Calças', i_calcas), ('Grevas', i_grevas), ('Perneiras', i_perneiras)], 'botas': [('Sandálias', i_sandalias), ('Botas', i_botas), ('Escarpes', i_escarpes)],
         'anel': [('Anel', i_anel), ('Aro', i_aro), ('Selo', i_selo)], 'amuleto': [('Pingente', i_pingente), ('Amuleto', i_amuleto), ('Talismã', i_talisma)]}

# ------------------------------------------------------------------ desenho
PRIO = ('glow', 'gem', 'gglow', 'white', 'chain', 'red', 'dark', 'gold', 'black')
ICON = 40
def render_icon(fn, mats, scale=1.0, size=None):
    size = size or ICON; sc = Scene(); fn(sc)
    sc.transform(PM)
    buf, names = sc.render(W=size * 2, H=size * 2, S=size / 16 / scale, OX=16 * scale, OY=16 * scale)
    prio = [i for i, n in enumerate(names) if n in PRIO or n.startswith('g_')]
    g, dep, n = reduce2(buf, prio)
    return paint(g, dep, n, names, mats, set(names))
def shadowed(im):
    """sombra suave embaixo e brilho no contorno para destacar no fundo escuro"""
    a = im[..., 3] > 0; out = im.copy()
    sh = np.zeros_like(a); sh[2:, 1:] = a[:-2, :-1]
    m = sh & ~a; out[m] = (0, 0, 0, 90)
    return out

class Atlas:
    def __init__(s, cols=16, size=None): s.cols = cols; s.size = size or ICON; s.items = []; s.idx = {}
    def add(s, name, im):
        if name in s.idx: s.items[s.idx[name]] = im; return
        s.idx[name] = len(s.items); s.items.append(im)
    def save(s, png, js, var='PIXI'):
        rows = (len(s.items) + s.cols - 1) // s.cols; A = Image.new('RGBA', (s.cols * s.size, rows * s.size))
        for i, im in enumerate(s.items): A.paste(Image.fromarray(im, 'RGBA'), ((i % s.cols) * s.size, (i // s.cols) * s.size))
        A.save(png)
        m = {k: i for k, i in s.idx.items()}
        open(js, 'w').write(f'/* Ícones em pixel art — arte original de Reinos de Aldor (gerado por arte/r3d/icons3d.py) */\nconst {var} = {{ cols: {s.cols}, rows: {rows}, size: {s.size}, map: {json.dumps(m, ensure_ascii=False, separators=(",", ":"))} }};\n')
        return A

def equipment(atlas):
    for cls, (nm, fn) in WEAPONS.items():
        for pk in MAT_KEYS:
            p = PALS[pk]; atlas.add(f'eq_arma_{cls}_{pk}', shadowed(render_icon(lambda sc: fn(sc, p), mats_for(p))))
    for slot, lst in ARMOR.items():
        for di, (nm, fn) in enumerate(lst):
            for pk in MAT_KEYS + (['bastiao', 'dragao', 'arcano', 'ceifador'] if slot in ('elmo', 'peito', 'calcas', 'botas') else []):
                p = PALS[pk]; atlas.add(f'eq_{slot}_{di}_{pk}', shadowed(render_icon(lambda sc: fn(sc, p), mats_for(p))))

if __name__ == '__main__':
    A = Atlas(); equipment(A)
    im = A.save('/tmp/eq_atlas.png', '/tmp/eq_atlas.js')
    im.resize((im.width * 2, im.height * 2), Image.NEAREST).save('/tmp/eq_atlas_2x.png')
    print(len(A.items))
