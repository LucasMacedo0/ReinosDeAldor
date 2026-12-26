"""Definições dos monstros (arte original de Reinos de Aldor)."""
import math, numpy as np
from mon3d import *

MONS = {}
def mon(name, kind, mats, **kw):
    def deco(fn): MONS[name] = Mon(name, kind, fn, mats, **kw); return fn
    return deco

# ---------------------------------------------------------------- peças comuns
def snout_head(sc, J, g, L=6.5, r=6.4, ear=None, earg=None, nose='nose', teeth=None, wide=1.0, jaw=0.0):
    P = P_(J); M = J['M']
    sc.ell(g, P(0, 0, 0), (r * wide, r * .92, r), M=M, k=1.4)
    sc.cone(g, P(0, -1.6, r * .5), P(0, -2.6 - jaw, r * .5 + L), r * .62, r * .34)
    sc.sphere(nose, P(0, -2.2 - jaw, r * .5 + L + r * .3), r * .26)
    if teeth:
        for s in (-1, 1): sc.cone(teeth, P(s * r * .32, -3.4 - jaw, r * .5 + L * .75), P(s * r * .36, -5.6 - jaw, r * .5 + L * .7), .6, .1)
    if ear:
        for s in (-1, 1):
            b = P(s * r * .62, r * .55, -r * .1); t = P(s * r * (.62 + ear[1]), r * .55 + ear[0], -r * .2)
            sc.cone(earg or g, b, t, ear[2], .3)
def horns(sc, J, g, base_x=4.5, curve=1, L=7, r=1.5, up=1.0):
    P = P_(J)
    for s in (-1, 1):
        pts = [P(s * (base_x + t * L * .5 * curve), 4 + t * L * up - (t ** 2) * L * .35 * (curve < 0), -1 - t * 2) for t in np.linspace(0, 1, 5)]
        for i in range(4): sc.cone(g, pts[i], pts[i + 1], r * (1 - i * .2), r * (1 - (i + 1) * .2) + .1)
def tail(sc, J, g, root, d0=v(0, -.4, -1), L=12, r=1.8, sw=0.0, curl=.3, n=6):
    d = nrm(d0); pts = [root]
    for i in range(n):
        d = nrm(rot_y(sw * .4) @ rot_x(-curl * .3) @ d); pts.append(pts[-1] + d * L / n)
    for i in range(n): sc.cone(g, pts[i], pts[i + 1], r * (1 - i / n * .75), r * (1 - (i + 1) / n * .75))
    return pts
def wing(sc, J, g, base, side, span=14, up=6, flap=0.0, mem=None, bone=None):
    """asa de morcego: dedos em leque com membrana"""
    out = v(side, 0, 0); upv = v(0, 1, 0); back = v(0, 0, -1)
    rot = rot_z(R(side * (-35 * flap)))
    tips = [base + rot @ (out * span * c + upv * up * u + back * 3 * b) for c, u, b in ((1, 1, .2), (.9, .4, .6), (.7, -.2, .9), (.45, -.5, 1))]
    bone = bone or g
    for t in tips: sc.cone(bone, base, t, .8, .3)
    for i in range(len(tips) - 1):
        a, b = tips[i], tips[i + 1]; c = (base + a + b) / 3; n = nrm(np.cross(a - base, b - base))
        sc.ell(mem or g, c, (np.linalg.norm(a - b) * .5 + 1.6, np.linalg.norm(c - base) * .9 + 1, .45), M=look_axis(n) @ rot_x(R(90)), k=.6)
    return tips
def feather_wing(sc, J, g, base, side, span=13, flap=0.0, g2=None):
    rot = rot_z(R(side * (-40 * flap)))
    for i in range(6):
        a = R(10 + i * 18); d = rot @ v(side * math.cos(a), math.sin(a) * .9 + .3, -.35)
        L = span * (1 - i * .09); sc.ell(g if i % 2 == 0 else (g2 or g), base + d * L * .5, (L * .5, 1.5, 1.0), M=look_axis(d), k=.8)
def blade(sc, g, hilt, d, L=10, w=1.0, t=.45, guard='gold', grip='leather'):
    d = nrm(d); A = look_axis(d)
    sc.box(g, hilt + d * (L / 2 + 1.2), (w, L / 2, t), rr=.25, M=A); sc.cone(g, hilt + d * (L + 1.2), hilt + d * (L + 3.2), w * .9, .1)
    sc.box(guard, hilt + d * .9, (2.8, .6, .8), rr=.3, M=A); sc.cone(grip, hilt - d * .8, hilt + d * .8, .8, .8)
def axe(sc, hilt, d, L=12, g='steel', hg='wood', big=1.0):
    d = nrm(d); sc.cone(hg, hilt - d * 2, hilt + d * L, .9, .9); side = nrm(np.cross(d, v(0, 0, 1))) if abs(d[2]) < .9 else v(1, 0, 0)
    c = hilt + d * (L - 2.5); sc.ell(g, c + side * 2.8 * big, (3.2 * big, 3.8 * big, .6), M=look_axis(side) @ rot_z(R(90)), k=.3)
def club(sc, hilt, d, L=12, g='wood', spikes=None):
    d = nrm(d); sc.cone(g, hilt - d * 1.5, hilt + d * L, 1.0, 2.6)
    if spikes:
        for i in range(6): a = i * 1.05; q = hilt + d * (L - 2 - (i % 2) * 3); o = look_axis(d) @ v(math.cos(a), 0, math.sin(a)); sc.cone(spikes, q + o * 2, q + o * 3.6, .6, .1)
def cape(sc, J, g, length=1.0, wide=1.0, tat=False):
    M = J['M']; D = J['D']; a = J['chest'] + M @ v(0, D['torso'][1] * .7, -D['torso'][2] - .6); b = v(J['waist'][0], 2 + (1 - length) * 12, J['waist'][2]) + M @ v(0, 0, -D['torso'][2] - 3.2)
    sc.box(g, (a + b) / 2, (D['torso'][0] * .95 * wide, np.linalg.norm(a - b) / 2 + 1, .7), rr=.6, M=look_axis(a - b), k=.5)
    sc.ell(g, J['chest'] + M @ v(0, D['torso'][1] * .75, -.8), (D['torso'][0] + 1.2, 1.8, D['torso'][2] + 1.0), M=M)
    if tat:
        for i in range(5): sc.box(g, b + M @ v(-6 + i * 3, -1, 0), (.8, 1.6, 2), rr=.2, sub=1)
def weapon_dir(J, idle=(0, .75, .25)):
    """direção da arma: em repouso aponta pra cima/fora, no ataque segue o antebraço"""
    if J['P']['anim'] == 'atk': return nrm(J['fdirR'])
    return nrm(v(0, 1, 0) * idle[1] + J['out'] * .55 + J['fwd'] * idle[2])
def ribs(sc, J, g, n=4):
    M = J['M']; c = J['chest']
    for i in range(n): sc.torus(g, c + M @ v(0, 2.2 - i * 1.6, 0), 4.6 - i * .35, .55, M=M)
    sc.cone(g, J['neck'], J['pelvis'], .9, .9)

# ---------------------------------------------------------------- esgotos
RATM = {'thin_w': '#5a5048', 'skin': '#8a7a6e', 'fur2': '#b8a898', 'nose': '#e88a9a', 'cloth': '#6a5a3a', 'leather': '#5a3a22', 'steel': ('#a8b0c0', .9), 'feet': '#e8a0a8', 'teeth': '#f4f0e0', 'eye': '#ff3a3a', 'pupil': '#200808'}
def rat_man(sc, J, crown=False):
    D = J['D']; M = J['M']; P = P_(J)
    hbody(sc, J, 'skin', thick=.9, feet='feet', handg='feet')
    sc.ell('fur2', J['chest'] + M @ v(0, -1, 3.2), (3.6, 3.6, 1.2), M=M)
    snout_head(sc, J, 'skin', L=6, r=6.2, ear=(4.2, .25, 2.8), earg='nose', teeth='teeth')
    eyes(sc, J, 2.4, 1.2, 5.2, .9)
    for s in (-1, 1):
        for i in range(2): sc.cone('thin_w', P(s * 2.4, -2.4 - i * .8, 10.4), P(s * 5.6, -2.2 - i * 1.4, 10), .22, .12)
    tail(sc, J, 'nose', J['pelvis'] + J['M'] @ v(0, -.5, -3), v(0, -.6, -1), 14, 1.1, sw=math.sin(J['P']['t'] * 2) * .5)
    sc.ell('cloth', J['waist'] + M @ v(0, -2.2, 0), (5.4, 3.0, 4.2), M=M); sc.torus('leather', J['waist'] + M @ v(0, -.6, 0), 4.6, .7, M=M)
    if crown:
        sc.cyl('gold', P(0, 6.2, -.5), 4.4, 1.4, rr=.3, M=M)
        for k in range(5): a = k * 1.256; sc.cone('gold', P(math.cos(a) * 4.2, 7.4, math.sin(a) * 4.2 - .5), P(math.cos(a) * 4.2, 10, math.sin(a) * 4.2 - .5), .8, .2)
        cape(sc, J, 'cape', 1.0)
        sc.cone('wood', J['handR'] - v(0, 12, 0), J['handR'] + v(0, 12, 0), .8, .8); sc.sphere('g_gem', J['handR'] + v(0, 13.5, 0), 2.2)
    else:
        blade(sc, 'steel', J['handR'], weapon_dir(J), L=5.5, w=.8, guard='leather', grip='leather')
@mon('rato', 'hum', RATM, dims=hdims(hr=6.6, head_y=33, sh_y=24, chest=21, waist=17.6, hip=13, thigh=6, shin=5.6, shw=5.2, uarm=5.2, farm=5, torso=(5.6, 4.2, 3.6)))
def _(sc, J): rat_man(sc, J)
@mon('arquirato', 'hum', {**RATM, 'skin': '#6e5a6e', 'cape': '#6a2a9a', 'gold': ('#f0c040', .8), 'wood': '#5a3a22', 'g_gem': '#c58cff'}, ns=1.8, style='cast',
     dims=hdims(hr=6.6, head_y=33, sh_y=24, chest=21, waist=17.6, hip=13, thigh=6, shin=5.6, shw=5.2, uarm=5.2, farm=5, torso=(5.6, 4.2, 3.6)))
def _(sc, J): rat_man(sc, J, crown=True)

# ---------------------------------------------------------------- floresta / goblins
@mon('javali', 'hum', {'skin': '#6a4a3a', 'fur2': '#4a3226', 'nose': '#c88a7a', 'teeth': '#f4ecd0', 'leather': '#7a5030', 'steel': ('#9aa2b0', .9), 'wood': '#6a4428', 'eye': '#ffd04a', 'pupil': '#301808', 'feet': '#3a2a20'},
     dims=hdims(hr=7.6, head_y=35, sh_y=26, chest=22.6, waist=18.6, hip=13.8, shw=6.6, torso=(7.6, 5.2, 4.6), limb=1.15, neck=.6))
def _(sc, J):
    M = J['M']; P = P_(J); hbody(sc, J, 'skin', thick=1.15, feet='feet', handg='fur2')
    snout_head(sc, J, 'skin', L=4.5, r=7.2, ear=(3.4, .3, 2.2), earg='fur2', nose='nose', wide=1.1)
    for s_ in (-1, 1): sc.cone('teeth', P(s_ * 2.6, -4, 9.6), P(s_ * 3.6, -0.6, 10.4), .9, .2)
    for i in range(5): sc.ell('fur2', P(0, 5.4 - i * 1.4, -4.4 - i * 1.0), (1.4, 2.4, 1.4), M=M)
    eyes(sc, J, 2.8, 1.6, 6.0, .8)
    sc.ell('leather', J['chest'] + M @ v(0, 0, .4), (7.6, 4.8, 4.8), M=M); sc.cone('leather', J['chest'] + M @ v(-5, 4, 3), J['waist'] + M @ v(5, -1, 4), .9, .9)
    sc.torus('leather', J['waist'], 5.6, 1.0, M=M); sc.ell('fur2', J['pelvis'] + v(0, -2, 0), (6, 3, 4.4))
    axe(sc, J['handR'], weapon_dir(J), L=12, big=1.0)
GOBM = {'skin': '#6aa040', 'skin2': '#8ac058', 'cloth': '#7a5a3a', 'leather': '#4a3020', 'steel': ('#a0a8b4', .9), 'eye': '#ffe04a', 'pupil': '#301000', 'nose': '#5a8a34', 'feet': '#4a3020', 'teeth': '#f0e8c8', 'gold': ('#f0c040', .8)}
def goblin_head(sc, J, g='skin', ear=6.0):
    P = P_(J); M = J['M']; r = J['D']['hr']
    sc.ell(g, P(0, 0, 0), (r, r * .86, r * .9), M=M, k=1.2); sc.ell(g, P(0, -2.8, 1.4), (r * .8, r * .55, r * .75), M=M)
    sc.cone('nose', P(0, -.6, r * .8), P(0, -2.6, r * .8 + 4.2), 1.6, .4)
    for s in (-1, 1): sc.cone(g, P(s * r * .8, .6, -.4), P(s * (r * .8 + ear), 2.6, -2), 2.2, .3)
    for s in (-1, 1): sc.cone('teeth', P(s * 1.6, -4.4, r * .66), P(s * 1.8, -2.8, r * .7), .55, .1)
    eyes(sc, J, 2.9, .6, r * .78, 1.25)
@mon('goblin', 'hum', GOBM, dims=hdims(hr=7.6, head_y=30, sh_y=21, chest=18.2, waist=15.0, hip=11.0, thigh=5.4, shin=5.0, shw=5.0, uarm=4.8, farm=4.6, torso=(5.6, 4.0, 3.6), limb=.85))
def _(sc, J):
    M = J['M']; hbody(sc, J, 'skin', thick=.85, feet='feet'); goblin_head(sc, J)
    sc.ell('cloth', J['waist'] + M @ v(0, -2.4, 0), (5.2, 3.2, 4.0), M=M); sc.torus('leather', J['waist'] + M @ v(0, -.6, 0), 4.6, .7, M=M)
    sc.cone('leather', J['chest'] + M @ v(-4, 3, 3), J['waist'] + M @ v(4, -1, 3.6), .7, .7); sc.ell('cloth', J['chest'] + M @ v(2.6, 1, -4.4), (3.0, 3.6, 2.0), M=M)
    blade(sc, 'steel', J['handR'], weapon_dir(J), L=6, w=.9, guard='leather')
@mon('kobold', 'hum', {'skin': '#d0702a', 'skin2': '#f0b070', 'cloth': '#5a4a8a', 'leather': '#4a3020', 'steel': ('#a0a8b4', .9), 'wood': '#6a4428', 'eye': '#ffe04a', 'pupil': '#301000', 'feet': '#a05020', 'nose': '#3a1a10', 'gold': ('#f0c040', .8), 'sack': '#b89a6a'},
     dims=hdims(hr=6.8, head_y=29, sh_y=20.6, chest=17.8, waist=14.8, hip=10.8, thigh=5.2, shin=5.0, shw=4.8, uarm=4.6, farm=4.4, torso=(5.2, 4.0, 3.6), limb=.85))
def _(sc, J):
    M = J['M']; P = P_(J); hbody(sc, J, 'skin', thick=.85, feet='feet')
    snout_head(sc, J, 'skin', L=5.4, r=6.4, ear=None, nose='nose', teeth='teeth')
    horns(sc, J, 'horn', 3.4, 1, 4.6, 1.0, .7); eyes(sc, J, 2.6, 1.0, 5.0, 1.0)
    sc.ell('skin2', J['chest'] + M @ v(0, -1, 3.0), (3.4, 4, 1.2), M=M)
    tail(sc, J, 'skin', J['pelvis'] + M @ v(0, 0, -3), v(0, -.7, -1), 11, 1.8, sw=math.sin(J['P']['t']) * .6)
    sc.ell('cloth', J['waist'] + M @ v(0, -2.0, 0), (4.8, 2.8, 3.8), M=M)
    sc.ell('sack', J['chest'] + M @ v(0, 0, -5.4), (4.2, 4.6, 3.0), M=M); sc.sphere('gold', J['chest'] + M @ v(1, 4.4, -5), 1.0)
    d = weapon_dir(J, (0, .9, .1)); sc.cone('wood', J['handR'] - d * 6, J['handR'] + d * 10, .7, .7); sc.cone('steel', J['handR'] + d * 10, J['handR'] + d * 13.4, 1.1, .1)
ORCM = {'skin': '#5a8a3a', 'skin2': '#7aaa4a', 'leather': '#5a3a22', 'iron': ('#70747e', .7), 'steel': ('#a8b0bc', .9), 'wood': '#5a3a20', 'eye': '#ff4a2a', 'pupil': '#200000', 'teeth': '#f4ecd0', 'feet': '#3a2a1e', 'nose': '#3a5a22', 'red': '#9a2a20', 'hair': '#1e1a16', 'horn': '#e8dcc0'}
def orc_head(sc, J, helm=False):
    P = P_(J); M = J['M']; r = J['D']['hr']
    sc.ell('skin', P(0, 0, 0), (r, r * .86, r * .9), M=M, k=1.2); sc.ell('skin', P(0, -3.2, 1.6), (r * .9, r * .6, r * .78), M=M)
    sc.ell('nose', P(0, -.8, r * .86), (1.8, 1.4, 1.4), M=M)
    for s in (-1, 1): sc.cone('teeth', P(s * 2.6, -4.6, r * .8), P(s * 3.0, -1.6, r * .86), 1.0, .2); sc.cone('skin', P(s * r * .86, .4, -.4), P(s * (r * .86 + 3.4), 1.6, -1.6), 1.8, .3)
    sc.box('nose', P(0, 2.0, r * .82), (r * .7, .55, .8), rr=.3, M=M)
    eyes(sc, J, 2.9, .9, r * .8, 1.0, g='g_red', pupil=None)
    if helm:
        sc.ell('iron', P(0, 2.6, -.4), (r + .9, r * .7, r + .9), M=M); sc.box('iron', P(0, -3, 0), (r + 3, 3.4, r + 3), M=M, sub=1)
        horns(sc, J, 'horn', r * .8, 1, 8, 1.8, .9)
    else:
        for i in range(5): sc.ell('hair', P(0, r * .8 - i * .6, -1 - i * 1.6), (1.6, 1.8, 1.4), M=M)
@mon('orc', 'hum', ORCM, dims=hdims(hr=7.4, head_y=39, sh_y=29, chest=25, waist=20.4, hip=15.2, thigh=7.2, shin=6.8, shw=7.6, uarm=6.6, farm=6.2, torso=(8.6, 5.6, 4.6), limb=1.3, neck=.6), ext=(30, 52))
def _(sc, J):
    M = J['M']; hbody(sc, J, 'skin', thick=1.3, feet='feet', torsog='skin'); orc_head(sc, J)
    sc.ell('leather', J['chest'] + M @ v(0, -1, .5), (8.6, 4.8, 5.0), M=M)
    for s_ in 'RL': sc.ell('iron', J['sh' + s_] + v(0, 1.2, 0), (3.6, 2.6, 3.6), M=M)
    sc.torus('leather', J['waist'], 6.6, 1.2, M=M); sc.ell('leather', J['pelvis'] + v(0, -2.6, 0), (6.6, 3.2, 4.8)); sc.box('red', J['waist'] + M @ v(0, -4.4, 4.6), (2.4, 3.4, .5), rr=.3, M=M)
    d = weapon_dir(J); sc.cone('wood', J['handR'] - d * 2, J['handR'] + d * 6, 1.0, 1.0); sc.box('steel', J['handR'] + d * 10.5, (3.6, 5, .6), rr=.5, M=look_axis(d))
@mon('orc_chefe', 'hum', {**ORCM, 'skin': '#4a7a32', 'gold': ('#f0c040', .8), 'fur': '#8a6a4a'}, ns=1.6, style='smash',
     dims=hdims(hr=7.4, head_y=39, sh_y=29, chest=25, waist=20.4, hip=15.2, thigh=7.2, shin=6.8, shw=7.6, uarm=6.6, farm=6.2, torso=(8.6, 5.6, 4.6), limb=1.3, neck=.6), ext=(32, 60))
def _(sc, J):
    M = J['M']; hbody(sc, J, 'skin', thick=1.3, feet='feet'); orc_head(sc, J, helm=True)
    sc.ell('iron', J['chest'] + M @ v(0, -.5, .6), (8.8, 5.2, 5.2), M=M); sc.box('gold', J['chest'] + M @ v(0, 0, 5.6), (2, 2.4, .5), rr=.5, M=M)
    for s_ in 'RL': sc.ell('fur', J['sh' + s_] + v(0, 1.4, 0), (4.4, 3, 4.4), M=M)
    sc.torus('gold', J['waist'], 6.6, 1.0, M=M); sc.ell('leather', J['pelvis'] + v(0, -2.6, 0), (6.6, 3.2, 4.8))
    d = weapon_dir(J) if J['P']['anim'] != 'atk' else nrm(J['fdirR'] + J['fdirL']); h = (J['handR'] + J['handL']) / 2 if J['P']['anim'] == 'atk' else J['handR']
    sc.cone('wood', h - d * 3, h + d * 12, 1.1, 1.1)
    side = nrm(np.cross(d, v(0, 0, 1))) if abs(d[2]) < .9 else v(1, 0, 0)
    for s_ in (-1, 1): sc.ell('steel', h + d * 10 + side * s_ * 3.4, (3.6, 4.6, .7), M=look_axis(side) @ rot_z(R(90)))

# ---------------------------------------------------------------- cripta
def skeleton_body(sc, J, g='bone', thick=.62):
    D = J['D']; M = J['M']; t = thick
    for s in 'RL':
        sc.cone(g, J['hip' + s], J['knee' + s], 1.2, 1.0); sc.sphere(g, J['knee' + s], 1.4); sc.cone(g, J['knee' + s], J['ank' + s], 1.0, .9)
        sc.ell(g, J['ank' + s] + v(0, -.7, 1.1), (1.5, .9, 2.4))
        sc.cone(g, J['sh' + s], J['el' + s], 1.1, .9); sc.sphere(g, J['el' + s], 1.2); sc.cone(g, J['el' + s], J['wr' + s], .9, .8); sc.sphere(g, J['hand' + s], 1.4)
        sc.sphere(g, J['sh' + s], 1.8)
    sc.ell(g, J['pelvis'], (4.2, 2.0, 2.4)); ribs(sc, J, g); sc.ell(g, J['chest'] + M @ v(0, 3, 0), (5.6, 1.4, 2.6), M=M)
def skull(sc, J, g='bone', eyeg='g_red', r=None):
    P = P_(J); M = J['M']; r = r or J['D']['hr']
    sc.ell(g, P(0, .6, 0), (r * .9, r * .86, r * .92), M=M, k=1); sc.ell(g, P(0, -3.6, 1.6), (r * .6, r * .42, r * .6), M=M)
    for s in (-1, 1): sc.ell('dark', P(s * 2.7, -.2, r * .76), (1.9, 2.0, 1.5), M=M); sc.sphere(eyeg, P(s * 2.7, -.3, r * .8), .8)
    sc.ell('dark', P(0, -2.4, r * .86), (.8, 1.0, .8), M=M)
    for i in range(4): sc.box('dark', P(-1.8 + i * 1.2, -4.6, r * .74), (.18, .7, .4), rr=.05, M=M)
SKM = {'bone': '#e4dcc4', 'dark': '#2a2026', 'steel': ('#9aa2b0', .9), 'wood': '#6a4428', 'leather': '#4a3020', 'g_red': '#ff3a3a', 'shield': '#7a3a2a', 'iron': ('#6a6e78', .7)}
@mon('esqueleto', 'hum', SKM, dims=hdims(hr=7.6))
def _(sc, J):
    M = J['M']; skeleton_body(sc, J); skull(sc, J)
    blade(sc, 'steel', J['handR'], weapon_dir(J), L=10, w=.9, guard='iron', grip='leather')
    n = J['M'] @ v(.42, 0, 1); n = n / np.linalg.norm(n); c = J['elL'] * .45 + J['wrL'] * .55 + n * 1.6
    sc.cyl('shield', c, 4.6, .5, rr=.4, M=look_axis(n)); sc.torus('iron', c + n * .2, 4.4, .55, M=look_axis(n)); sc.sphere('iron', c + n * .7, 1.0)
@mon('esqueleto_gelo', 'hum', {**SKM, 'bone': '#c8e4f4', 'g_red': '#8fe8ff', 'g_ice': '#9fe8ff', 'steel': ('#bfe4ff', 1.0)}, dims=hdims(hr=7.6))
def _(sc, J):
    M = J['M']; P = P_(J); skeleton_body(sc, J); skull(sc, J)
    for i, (x, a) in enumerate(((-3, 30), (0, 0), (3, -30))): d = nrm(v(math.sin(R(a)), 1, -.3)); b = P(x, 5, -1); sc.pcone('g_ice', b, b + d * 6, 1.2, .1)
    for s_ in 'RL': sc.pcone('g_ice', J['sh' + s_], J['sh' + s_] + v(0, 4, -1), 1.4, .1)
    blade(sc, 'g_ice', J['handR'], weapon_dir(J), L=11, w=1.1, guard='steel', grip='steel')
@mon('esqueleto_fogo', 'hum', {**SKM, 'bone': '#3a2a24', 'dark': '#1a0e0a', 'g_red': '#ffb040', 'g_fire': '#ff7a1a', 'steel': ('#7a5a4a', .7)}, dims=hdims(hr=7.6))
def _(sc, J):
    M = J['M']; P = P_(J); skeleton_body(sc, J); skull(sc, J)
    t = J['P']['f'] * .9
    for i in range(6):
        a = i * 1.05 + t; sc.pcone('g_fire', P(math.cos(a) * 4, 4, math.sin(a) * 4 - .5), P(math.cos(a) * 2, 10 + (i % 2) * 2.5, math.sin(a) * 2 - 1), 1.6, .1)
    sc.sphere('g_fire', J['chest'], 2.2)
    d = weapon_dir(J); h = J['handR']; sc.cone('steel', h - d * 2, h + d * 6, .9, .9); sc.ell('g_fire', h + d * 9, (2.4, 3.4, 2.4), M=look_axis(d))
@mon('rei', 'hum', {**SKM, 'gold': ('#f0c040', .8), 'cape': '#4a1a6a', 'g_red': '#c084fc', 'steel': ('#b0b8c8', .9)}, ns=1.5, style='slash', dims=hdims(hr=7.8), ext=(30, 62))
def _(sc, J):
    M = J['M']; P = P_(J); skeleton_body(sc, J); skull(sc, J)
    sc.cyl('gold', P(0, 6, -.4), 6.2, 1.5, rr=.3, M=M)
    for k in range(6): a = k * 1.047; sc.pcone('gold', P(math.cos(a) * 6, 7.2, math.sin(a) * 6 - .4), P(math.cos(a) * 6, 11, math.sin(a) * 6 - .4), 1.2, .1); sc.sphere('g_red', P(math.cos(a) * 6.4, 6, math.sin(a) * 6.4 - .4), .7)
    cape(sc, J, 'cape', 1.0, 1.2, tat=True)
    for s_ in 'RL': sc.ell('gold', J['sh' + s_] + v(0, 1.2, 0), (3, 2, 3), M=M)
    blade(sc, 'steel', J['handR'], weapon_dir(J), L=14, w=1.4, guard='gold', grip='dark')
@mon('zumbi', 'hum', {'skin': '#7a9a6a', 'skin2': '#5a7a4e', 'cloth': '#5a5a6a', 'cloth2': '#6a4a3a', 'dark': '#2a1e1e', 'eye': '#e8e0a0', 'pupil': '#402010', 'feet': '#3a3030', 'blood': '#6a1a1a'}, style='claw')
def _(sc, J):
    M = J['M']; P = P_(J)
    if J['P']['anim'] == 'walk': pass
    hbody(sc, J, 'skin', feet='feet', thick=.95)
    r = J['D']['hr']; sc.ell('skin', P(0, 0, 0), (r * .92, r * .9, r * .9), M=M, k=1); sc.ell('skin2', P(0, -3.4, 1.2), (r * .7, r * .5, r * .7), M=M)
    for s_ in (-1, 1): sc.ell('dark', P(s_ * 2.8, -.4, r * .8), (1.6, 1.4, 1), M=M); sc.sphere('eye', P(s_ * 2.8, -.5, r * .86), .9)
    sc.ell('dark', P(.5, -4, r * .8), (2.2, .9, .8), M=M)
    for i in range(4): sc.ell('dark', P(-3 + i * 2, r * .8, -1 - i), (1.2, 1.6, 1.2), M=M)
    sc.ell('cloth', J['chest'] + M @ v(0, -.5, 0), (7.2, 5.0, 4.4), M=M); sc.box('cloth', J['chest'] + M @ v(3, -3, 4.6), (2, 2, 2), rr=.3, M=M, sub=1)
    sc.ell('cloth2', J['pelvis'] + v(0, -1.6, 0), (5.8, 3.6, 4.2)); sc.ell('blood', J['chest'] + M @ v(-2, 1, 4.4), (1.6, 1.2, .6), M=M)
@mon('mumia', 'hum', {'wrap': '#d8ccaa', 'wrap2': '#b0a280', 'dark': '#2a2018', 'g_eye': '#7affc8', 'gold': ('#e0b040', .8)}, style='claw')
def _(sc, J):
    M = J['M']; P = P_(J); hbody(sc, J, 'wrap', feet='wrap2', thick=.98)
    r = J['D']['hr']; sc.ell('wrap', P(0, 0, 0), (r * .9, r * .92, r * .9), M=M, k=1)
    for i in range(6): sc.torus('wrap2', P(0, 4 - i * 1.9, 0), r * .9 - abs(i - 2.5) * .5, .45, M=M @ rot_z(R((-1) ** i * 12)))
    for i in range(7): sc.torus('wrap2', J['chest'] + M @ v(0, 3.5 - i * 2.2, 0), 6.0 - abs(i - 3) * .5, .45, M=M @ rot_z(R((-1) ** i * 14)))
    for s_ in 'RL':
        for i in range(3): sc.torus('wrap2', J['knee' + s_] * (1 - i * .3) + J['hip' + s_] * i * .3, 2.4, .35, M=look_axis(J['hip' + s_] - J['knee' + s_]))
    sc.box('dark', P(0, -.4, r * .8), (r * .7, .9, 1.2), rr=.3, M=M)
    for s_ in (-1, 1): sc.sphere('g_eye', P(s_ * 2.6, -.4, r * .9), .8)
    sc.ell('gold', J['chest'] + M @ v(0, 3, 3.2), (3.2, 1.2, 1.2), M=M)

# ---------------------------------------------------------------- pântano
LZM = {'skin': '#4a8a4a', 'skin2': '#c8d890', 'scale': '#2a6a3a', 'leather': '#5a3a22', 'steel': ('#a8b0bc', .9), 'wood': '#6a4428', 'eye': '#ffd84a', 'pupil': '#101000', 'feet': '#3a6a3a', 'nose': '#1a2a1a', 'shield': '#8a5a2a', 'iron': ('#6a6e78', .7)}
@mon('lagarto', 'hum', LZM, dims=hdims(hr=6.6, head_y=35, neck=1.4))
def _(sc, J):
    M = J['M']; P = P_(J); hbody(sc, J, 'skin', feet='feet', handg='skin')
    snout_head(sc, J, 'skin', L=7, r=6.0, ear=None, nose='nose', teeth='teeth')
    for i in range(5): sc.pcone('scale', P(0, 4.6 - i * 1.6, -2 - i * 1.6), P(0, 7.4 - i * 1.6, -3 - i * 1.6), 1.0, .1)
    eyes(sc, J, 3.2, 1.8, 4.0, 1.0)
    sc.ell('skin2', J['chest'] + M @ v(0, -1.6, 2.8), (4.4, 5.4, 1.4), M=M)
    tail(sc, J, 'skin', J['pelvis'] + M @ v(0, 0, -3), v(0, -.5, -1), 16, 2.6, sw=math.sin(J['P']['t']) * .5, curl=-.2)
    sc.torus('leather', J['waist'], 5.4, .8, M=M); sc.ell('leather', J['pelvis'] + v(0, -2, 0), (5.4, 2.8, 4.0))
    d = weapon_dir(J, (0, .9, .2)); sc.cone('wood', J['handR'] - d * 7, J['handR'] + d * 11, .8, .8); sc.pcone('steel', J['handR'] + d * 11, J['handR'] + d * 15, 1.5, .1)
    n = J['M'] @ v(.42, 0, 1); n = n / np.linalg.norm(n); c = J['elL'] * .45 + J['wrL'] * .55 + n * 1.6
    sc.ell('shield', c, (4, 5.4, .7), M=look_axis(n) @ rot_x(R(90))); sc.sphere('iron', c + n * .8, 1.0)
@mon('draconiano', 'hum', {**LZM, 'skin': '#a83a2a', 'skin2': '#e8b070', 'scale': '#6a1a1a', 'steel': ('#c0c8d4', .9), 'gold': ('#f0c040', .8), 'mem': '#6a2420', 'iron': ('#5a5a66', .8)}, dims=hdims(hr=6.8, head_y=37, neck=1.4, torso=(7.0, 4.8, 4.0), limb=1.1), ext=(30, 54))
def _(sc, J):
    M = J['M']; P = P_(J); hbody(sc, J, 'skin', feet='feet', handg='skin', thick=1.1)
    snout_head(sc, J, 'skin', L=7, r=6.2, ear=None, nose='nose', teeth='teeth'); horns(sc, J, 'horn', 3.4, 1, 7, 1.4, .8)
    eyes(sc, J, 3.2, 1.8, 4.2, 1.0, g='g_eye', pupil='pupil')
    sc.ell('iron', J['chest'] + M @ v(0, 0, .6), (7.4, 5, 4.6), M=M); sc.box('gold', J['chest'] + M @ v(0, 0, 5), (1.4, 3, .5), rr=.3, M=M)
    f = math.sin(J['P']['f'] * 1.1) * .3
    for s_ in (-1, 1): wing(sc, J, 'skin', J['chest'] + M @ v(s_ * 3, 3, -4), s_, 12, 6, f, mem='mem')
    tail(sc, J, 'skin', J['pelvis'] + M @ v(0, 0, -3), v(0, -.5, -1), 15, 2.4, sw=math.sin(J['P']['t']) * .5, curl=-.2)
    blade(sc, 'steel', J['handR'], weapon_dir(J), L=12, w=1.2, guard='gold', grip='dark')
@mon('sapo', 'hum', {'skin': '#5aa04a', 'skin2': '#e0e8a0', 'spot': '#2a6a2a', 'cloth': '#7a4a8a', 'wood': '#8a6a3a', 'eye': '#ffe04a', 'pupil': '#101000', 'feet': '#4a8a3a', 'g_green': '#9aff6a'}, style='cast',
     dims=hdims(hr=7.8, head_y=28, sh_y=21.4, chest=18.6, waist=15.4, hip=11.4, thigh=5.6, shin=5.6, shw=5.8, torso=(6.8, 5.4, 5.0), neck=.3))
def _(sc, J):
    M = J['M']; P = P_(J); hbody(sc, J, 'skin', feet='feet', thick=.95)
    r = J['D']['hr']; sc.ell('skin', P(0, -1, .6), (r * 1.1, r * .72, r * .95), M=M, k=1); sc.ell('skin2', P(0, -3.4, 2.4), (r * .9, r * .4, r * .7), M=M)
    for s_ in (-1, 1): sc.sphere('skin', P(s_ * 3.8, 3.4, 2.6), 2.8); sc.sphere('eye', P(s_ * 3.8, 3.8, 4.6), 1.6); sc.sphere('pupil', P(s_ * 3.8, 3.8, 5.8), .8)
    sc.torus('dark', P(0, -2.6, 3.2), r * .76, .3, M=M @ rot_x(R(80)))
    for i, (x, y) in enumerate(((-3, 2), (2, 3), (4, -1), (-4, -2))): sc.sphere('spot', P(x, y, r * .7), .9)
    sc.ell('skin2', J['chest'] + M @ v(0, -1, 3.4), (4.6, 4.4, 1.4), M=M); sc.ell('cloth', J['pelvis'] + v(0, -1.6, 0), (5.6, 3.0, 4.4))
    d = weapon_dir(J, (0, .95, .1)); sc.cone('wood', J['handR'] - d * 6, J['handR'] + d * 12, .7, .8); sc.sphere('g_green', J['handR'] + d * 13.2, 1.6)
@mon('lamia', 'hum', {'skin': '#e8c0a0', 'snake': '#5a9a4a', 'snake2': '#d8e090', 'hair': '#2a5a3a', 'gold': ('#f0c040', .8), 'eye': '#ffe04a', 'pupil': '#101000', 'g_green': '#9aff6a', 'cloth': '#3a6a5a'}, ns=1.1, style='cast',
     dims=hdims(hr=8.0, head_y=41, sh_y=31, chest=27.6, waist=23, hip=19, shw=5.2, torso=(5.8, 4.2, 3.4)), ext=(30, 56))
def _(sc, J):
    M = J['M']; P = P_(J); D = J['D']; t = J['P']['t']
    for s_ in 'RL':
        sc.cone('skin', J['sh' + s_], J['el' + s_], 1.7, 1.4); sc.cone('skin', J['el' + s_], J['wr' + s_], 1.4, 1.1); sc.sphere('skin', J['hand' + s_], 1.5)
    sc.ell('skin', J['chest'], (5.4, 4.2, 3.4), M=M); sc.ell('skin', J['waist'], (4.4, 3.4, 3.0), M=M); sc.cone('skin', J['neck'] - v(0, 2.4, 0), J['neck'] + v(0, 1, 0), 1.6, 1.4)
    sc.ell('cloth', J['chest'] + M @ v(0, .6, .8), (5.6, 2.2, 3.6), M=M); sc.torus('gold', J['chest'] + M @ v(0, .6, 0), 5.0, .5, M=M)
    pts = [J['waist'] + v(0, -1, 0)]
    for i in range(1, 11): pts.append(v(math.sin(i * .8 + t * 6.28) * 3.2, max(4.0, 19 - i * 3.4), 1.6 - i * 2.1))
    for i in range(10): sc.cone('snake', pts[i], pts[i + 1], 4.8 - i * .34, 4.5 - i * .34)
    for i in range(5): sc.ell('snake2', pts[i] + v(0, 0, 3.4 - i * .3), (2.6 - i * .2, 2.2, 1.4), M=I3)
    r = D['hr']; sc.ell('skin', P(0, 0, 0), (r * .86, r * .92, r * .88), M=M, k=1)
    sc.ell('hair', P(0, 1.2, -.8), (r + .8, r + .6, r + .8), M=M); sc.box('hair', P(0, -4.6, r * .55 + 3.5), (r * .8, 7.4, 6), rr=2.5, M=M, sub=1)
    for i in range(6): a = -1.2 + i * .48; sc.cone('snake', P(math.sin(a) * (r + 1), 3, math.cos(a) * (r + 1) - 2), P(math.sin(a) * (r + 5), -2 - (i % 2) * 2, math.cos(a) * (r + 3) - 4), 1.4, .6)
    eyes(sc, J, 2.8, -.4, r * .82, 1.0)
    if J['P']['anim'] == 'atk': sc.sphere('g_green', (J['handR'] + J['handL']) / 2 + J['fwd'] * 2, 2.4)

# ---------------------------------------------------------------- minas / gigantes
def bull_head(sc, J, g='skin', ring=True):
    P = P_(J); M = J['M']; r = J['D']['hr']
    sc.ell(g, P(0, 0, 0), (r * 1.0, r * .9, r * .95), M=M, k=1.4); sc.ell('muzzle', P(0, -3, r * .75), (r * .6, r * .48, r * .5), M=M)
    for s_ in (-1, 1): sc.sphere('dark', P(s_ * 1.6, -3.2, r * 1.18), .7)
    if ring: sc.torus('gold', P(0, -4.6, r * 1.15), 1.4, .4, M=M @ rot_x(R(90)))
    horns(sc, J, 'horn', r * .8, 1.3, 10, 1.9, .75)
    for s_ in (-1, 1): sc.ell(g, P(s_ * (r + 1.2), 1, -.6), (2.4, 1.0, 1.4), M=M @ rot_z(R(s_ * -20)))
    eyes(sc, J, 3.4, 1.2, r * .78, .9, g='g_red', pupil=None)
MINM = {'skin': '#7a4a2e', 'muzzle': '#c89a7a', 'horn': '#e8dcc0', 'dark': '#2a1a10', 'gold': ('#f0c040', .8), 'leather': '#4a3020', 'iron': ('#6a6e78', .7), 'steel': ('#a8b0bc', .9), 'wood': '#5a3a20', 'feet': '#2a1e16', 'fur': '#5a3420', 'g_red': '#ff4a2a'}
MIND = hdims(hr=7.4, head_y=40, sh_y=30, chest=25.6, waist=20.8, hip=15.6, thigh=7.4, shin=7.0, shw=7.8, uarm=6.8, farm=6.4, torso=(9.0, 6.0, 4.8), limb=1.35, neck=.5)
@mon('minotauro', 'hum', MINM, dims=MIND, ext=(32, 56), style='smash')
def _(sc, J):
    M = J['M']; hbody(sc, J, 'skin', thick=1.35, feet='dark'); bull_head(sc, J)
    sc.ell('fur', J['chest'] + M @ v(0, 3, -.5), (8.6, 3.4, 5.0), M=M)
    sc.torus('leather', J['waist'], 6.8, 1.2, M=M); sc.ell('leather', J['pelvis'] + v(0, -2.6, 0), (7, 3.4, 5)); sc.box('iron', J['waist'] + M @ v(0, -.8, 6.6), (1.8, 1.6, .5), rr=.4, M=M)
    a = J['P']['anim'] == 'atk'; d = nrm(J['fdirR'] + J['fdirL']) if a else weapon_dir(J); h = (J['handR'] + J['handL']) / 2 if a else J['handR']
    sc.cone('wood', h - d * 3, h + d * 13, 1.1, 1.1); side = nrm(np.cross(d, v(0, 0, 1))) if abs(d[2]) < .9 else v(1, 0, 0)
    for s_ in (-1, 1): sc.ell('steel', h + d * 11 + side * s_ * 3.6, (3.8, 5, .7), M=look_axis(side) @ rot_z(R(90)))
@mon('minotauro_rei', 'hum', {**MINM, 'skin': '#5a2e1e', 'iron': ('#d0a040', .8), 'cape': '#8a1a1a'}, ns=1.7, dims=MIND, ext=(34, 62), style='smash')
def _(sc, J):
    M = J['M']; P = P_(J); hbody(sc, J, 'skin', thick=1.35, feet='dark'); bull_head(sc, J)
    sc.cyl('gold', P(0, 6.6, -.6), 5.4, 1.2, rr=.3, M=M)
    for k in range(5): a = k * 1.256; sc.pcone('gold', P(math.cos(a) * 5.2, 7.6, math.sin(a) * 5.2 - .6), P(math.cos(a) * 5.2, 10.4, math.sin(a) * 5.2 - .6), 1.0, .1)
    sc.ell('iron', J['chest'] + M @ v(0, -.4, .6), (9.2, 5.6, 5.2), M=M)
    for s_ in 'RL': sc.ell('iron', J['sh' + s_] + v(0, 1.4, 0), (4.4, 3, 4.4), M=M)
    cape(sc, J, 'cape', .95, 1.1)
    sc.torus('iron', J['waist'], 6.8, 1.2, M=M); sc.ell('leather', J['pelvis'] + v(0, -2.6, 0), (7, 3.4, 5))
    a = J['P']['anim'] == 'atk'; d = nrm(J['fdirR'] + J['fdirL']) if a else weapon_dir(J); h = (J['handR'] + J['handL']) / 2 if a else J['handR']
    sc.cone('wood', h - d * 3, h + d * 14, 1.2, 1.2); side = nrm(np.cross(d, v(0, 0, 1))) if abs(d[2]) < .9 else v(1, 0, 0)
    for s_ in (-1, 1): sc.ell('iron', h + d * 12 + side * s_ * 4, (4.2, 5.6, .8), M=look_axis(side) @ rot_z(R(90)))
@mon('troll', 'hum', {'skin': '#6a8a9a', 'skin2': '#8aa8b4', 'hair': '#3a4a3a', 'leather': '#5a4030', 'wood': '#6a4a2a', 'stone': '#8a8a84', 'eye': '#ffe04a', 'pupil': '#201000', 'nose': '#4a6070', 'teeth': '#e8e0c0', 'feet': '#4a5a64'},
     dims=hdims(hr=7.0, head_y=37, sh_y=29.6, chest=25, waist=20, hip=14.6, thigh=6.8, shin=6.6, shw=8.0, uarm=8.0, farm=7.6, torso=(9.4, 6.4, 5.4), limb=1.4, neck=.3), ext=(32, 52), style='smash')
def _(sc, J):
    M = J['M']; P = P_(J); hbody(sc, J, 'skin', thick=1.4, feet='feet'); r = J['D']['hr']
    sc.ell('skin', J['chest'] + M @ v(0, 2, -3), (8, 5, 4), M=M)
    sc.ell('skin', P(0, 0, 1), (r, r * .85, r * .9), M=M, k=1.2); sc.ell('skin', P(0, -3.6, 2.6), (r * .9, r * .55, r * .7), M=M)
    sc.cone('nose', P(0, 0, r * .9), P(0, -2.6, r + 3), 2.0, 1.2)
    for s_ in (-1, 1): sc.cone('teeth', P(s_ * 3, -5.6, r * .9 + 1), P(s_ * 3.2, -2.8, r + .8), 1.0, .2)
    for s_ in (-1, 1): sc.cone('skin', P(s_ * r * .9, .4, 0), P(s_ * (r + 3.6), 2.4, -1.8), 1.6, .3)
    eyes(sc, J, 2.8, 1.6, r * .84, .9)
    for i in range(4): sc.ell('hair', P(-1.5 + i, r * .82, -1 - i * .6), (1.4, 2.2, 1.6), M=M)
    sc.ell('leather', J['pelvis'] + v(0, -2, 0), (7.4, 3.6, 5.4)); sc.torus('leather', J['waist'] + M @ v(0, -1, 0), 6.4, 1, M=M)
    a = J['P']['anim'] == 'atk'; d = nrm(J['fdirR'] + J['fdirL']) if a else weapon_dir(J, (0, .4, .3)); h = (J['handR'] + J['handL']) / 2 if a else J['handR']
    club(sc, h, d, 13, 'wood', spikes='stone')
GIM = {'skin': '#6a88a8', 'skin2': '#c8e8f4', 'ice': ('#d8f2ff', 1.0), 'g_ice': '#9fe8ff', 'beard': '#e8f4ff', 'fur': '#e8e4dc', 'leather': '#4a5a70', 'feet': '#6a8aa0', 'g_eye': '#6af0ff'}
@mon('gigante_gelo', 'hum', GIM, ns=1.1, dims=hdims(hr=8.0, head_y=60, sh_y=48, chest=41, waist=33, hip=24, thigh=11, shin=10.4, shw=11.4, uarm=10.4, farm=9.6, torso=(13, 9, 7.4), limb=2.0, neck=.4), ext=(42, 78), style='smash')
def _(sc, J):
    M = J['M']; P = P_(J); hbody(sc, J, 'skin', thick=2.0, feet='feet'); r = J['D']['hr']
    sc.ell('skin', P(0, 0, 0), (r * 1.1, r, r), M=M, k=1.2)
    sc.ell('beard', P(0, -5, r * .5), (r * .9, r * .7, r * .6), M=M, k=1); sc.cone('beard', P(0, -8, r * .4), P(0, -16, r * .2), 5, 1.5)
    sc.ell('g_eye', P(-3, 0, r * .9), (1.3, .8, .6), M=M); sc.ell('g_eye', P(3, 0, r * .9), (1.3, .8, .6), M=M)
    for i in range(5): a = -1 + i * .5; b = P(math.sin(a) * r * .8, r * .6, math.cos(a) * r * .6 - 2); sc.pcone('g_ice', b, b + nrm(v(math.sin(a), 1.4, -.2)) * 7, 1.6, .1)
    sc.ell('fur', J['chest'] + M @ v(0, 5.4, -.5), (13.6, 4, 8), M=M)
    for s_ in 'RL':
        sc.ell('ice', J['sh' + s_] + v(0, 2, 0), (5.6, 4, 5.6), M=M)
        for i in range(3): sc.pcone('g_ice', J['sh' + s_] + v(0, 3, 0), J['sh' + s_] + v((-1 if s_ == 'R' else 1) * (2 + i * 2), 8 + i, -i * 1.5), 1.6, .1)
    sc.torus('leather', J['waist'], 9.4, 1.6, M=M); sc.ell('leather', J['pelvis'] + v(0, -3, 0), (10, 5, 7.4))
    a = J['P']['anim'] == 'atk'; d = nrm(J['fdirR'] + J['fdirL']) if a else weapon_dir(J, (0, .5, .3)); h = (J['handR'] + J['handL']) / 2 if a else J['handR']
    sc.cone('ice', h - d * 3, h + d * 18, 1.8, 3.4); sc.pcone('g_ice', h + d * 17, h + d * 25, 3.4, .2)
@mon('golem', 'hum', {'stone': '#8a8478', 'stone2': '#6a6458', 'moss': '#5a7a3a', 'g_eye': '#ffb040', 'g_rune': '#ffb040'}, ns=1.2,
     dims=hdims(hr=6.0, head_y=36, sh_y=30, chest=25, waist=19.4, hip=14.4, thigh=6.4, shin=6.4, shw=9.0, uarm=7.6, farm=7.6, torso=(10, 7, 6), limb=1.6, neck=.2), ext=(34, 50), style='smash')
def _(sc, J):
    M = J['M']; P = P_(J); D = J['D']
    rnd = np.random.default_rng(4)
    def rock(g, c, r, Mx=I3): sc.box(g, c, (r, r * .9, r * .95), rr=r * .35, M=Mx @ rot_y(rnd.uniform(-.4, .4)) @ rot_z(rnd.uniform(-.3, .3)))
    rock('stone', J['chest'], 9.4, M); rock('stone2', J['pelvis'], 6.4, M); rock('stone', J['waist'], 6.6, M)
    for s_ in 'RL':
        rock('stone', J['sh' + s_] + v(0, 1, 0), 4.6, M); rock('stone2', (J['sh' + s_] + J['el' + s_]) / 2, 3.2); rock('stone', (J['el' + s_] + J['wr' + s_]) / 2, 3.4); rock('stone2', J['hand' + s_], 3.8)
        rock('stone2', (J['hip' + s_] + J['knee' + s_]) / 2, 3.4); rock('stone', (J['knee' + s_] + J['ank' + s_]) / 2, 3.2); rock('stone2', J['ank' + s_] + v(0, .4, 1), 3.0)
    rock('stone', J['head'] + M @ v(0, -2, 2), 5.0, M)
    for s_ in (-1, 1): sc.sphere('g_eye', J['head'] + M @ v(s_ * 2.2, -1.6, 7.0), .9)
    sc.box('g_rune', J['chest'] + M @ v(0, 0, 9.0), (.6, 3.2, .5), rr=.2, M=M); sc.box('g_rune', J['chest'] + M @ v(0, 1.2, 9.0), (2.2, .6, .5), rr=.2, M=M)
    for i in range(4): sc.ell('moss', J['chest'] + M @ v(-5 + i * 3, 8, -1 + i), (2.4, 1.2, 2.4), M=M)
@mon('golem_gelo', 'hum', {'stone': ('#a8d8f0', 1.0), 'stone2': ('#7ab8e0', 1.0), 'moss': '#e8f8ff', 'g_eye': '#6af0ff', 'g_rune': '#9fe8ff'}, ns=1.2,
     dims=hdims(hr=6.0, head_y=36, sh_y=30, chest=25, waist=19.4, hip=14.4, thigh=6.4, shin=6.4, shw=9.0, uarm=7.6, farm=7.6, torso=(10, 7, 6), limb=1.6, neck=.2), ext=(34, 50), style='smash')
def _(sc, J): MONS['golem'].build(sc, J)

# ---------------------------------------------------------------- lava / abismo / dragão
DEMM = {'skin': '#b82a24', 'skin2': '#e86a3a', 'horn': '#2a1a18', 'mem': '#6a1410', 'dark': '#1a0a0a', 'g_eye': '#ffe04a', 'g_fire': '#ff8a2a', 'iron': ('#3a3036', .7), 'steel': ('#8a8a96', .9), 'claw': '#f0e0c0'}
def demon_head(sc, J, g='skin', hr=None):
    P = P_(J); M = J['M']; r = hr or J['D']['hr']
    sc.ell(g, P(0, 0, 0), (r * .92, r * .9, r * .9), M=M, k=1.2); sc.ell(g, P(0, -3.4, 1.8), (r * .62, r * .5, r * .64), M=M)
    horns(sc, J, 'horn', r * .55, 1.2, 8, 1.6, 1.0)
    for s_ in (-1, 1): sc.cone(g, P(s_ * r * .88, .6, -.4), P(s_ * (r * .88 + 2.6), 2.4, -1.6), 1.4, .2)
    sc.box('dark', P(0, -4.2, r * .7), (2.4, .5, .6), rr=.2, M=M)
    for s_ in (-1, 1): sc.ell('g_eye', P(s_ * 2.8, -.2, r * .82), (1.3, .8, .7), M=M @ rot_z(R(s_ * -15)))
@mon('demonio', 'hum', DEMM, dims=hdims(hr=7.0, head_y=34, sh_y=25.6, chest=22, waist=18, hip=13.4, thigh=6.2, shin=6, shw=6.0, torso=(6.4, 4.6, 3.8)), ext=(30, 50))
def _(sc, J):
    M = J['M']; hbody(sc, J, 'skin', feet='dark'); demon_head(sc, J)
    sc.ell('skin2', J['chest'] + M @ v(0, -1.4, 2.6), (4, 4.6, 1.4), M=M)
    f = math.sin(J['P']['f'] * 1.3) * .4
    for s_ in (-1, 1): wing(sc, J, 'skin', J['chest'] + M @ v(s_ * 2.6, 3, -3.6), s_, 11, 5, f, mem='mem', bone='horn')
    pts = tail(sc, J, 'skin', J['pelvis'] + M @ v(0, 0, -3), v(0, -.4, -1), 13, 1.0, sw=math.sin(J['P']['f']) * .6, curl=-.4)
    sc.pcone('dark', pts[-1], pts[-1] + nrm(pts[-1] - pts[-2]) * 2.6, 1.4, .1)
    sc.ell('iron', J['pelvis'] + v(0, -1.6, 0), (5.4, 2.8, 4.0))
    d = weapon_dir(J, (0, .95, .1)); h = J['handR']; sc.cone('iron', h - d * 8, h + d * 10, .8, .8)
    for s_ in (-1, 0, 1): side = nrm(np.cross(d, v(0, 0, 1))) if abs(d[2]) < .9 else v(1, 0, 0); sc.pcone('steel', h + d * 10 + side * s_ * 1.8, h + d * 14 + side * s_ * 2.2, .8, .1)
@mon('balrog', 'hum', {**DEMM, 'skin': '#4a1a14', 'skin2': '#ff5a1a', 'mem': '#3a0e0a', 'g_fire': '#ff7a1a', 'g_eye': '#ffd04a'}, ns=1.25,
     dims=hdims(hr=12.5, head_y=72, sh_y=56, chest=48, waist=39, hip=29, thigh=13, shin=12.4, shw=13, uarm=12, farm=11, torso=(14, 9.4, 7.6), limb=2.0, neck=.5), ext=(64, 100), style='smash')
def _(sc, J):
    M = J['M']; P = P_(J); hbody(sc, J, 'skin', thick=2.0, feet='dark'); demon_head(sc, J, hr=12.5)
    for i in range(6): a = i * 1.1; sc.box('g_fire', J['chest'] + M @ v(math.cos(a) * 9, -4 + i * 2.4, 7.2), (.5, 2.6, .5), rr=.2, M=M @ rot_z(a))
    for i in range(7):
        a = i * .9 + J['P']['f'] * .8; c = J['chest'] + M @ v(math.cos(a) * 10, 6 + (i % 3) * 3, math.sin(a) * 6 - 2); sc.pcone('g_fire', c, c + v(0, 7 + (i % 2) * 4, 0), 2.6, .1)
    for i in range(5): a = -1.2 + i * .6; b = P(math.sin(a) * 7, 6, math.cos(a) * 4 - 3); sc.pcone('g_fire', b, b + v(math.sin(a) * 2, 9, -1), 2.2, .1)
    sc.ell('g_fire', J['chest'] + M @ v(0, -2, 7.4), (5, 6, 1.2), M=M)
    f = math.sin(J['P']['f'] * 1.2) * .35
    for s_ in (-1, 1): wing(sc, J, 'skin', J['chest'] + M @ v(s_ * 6, 8, -7), s_, 30, 14, f, mem='mem', bone='horn')
    a = J['P']['anim'] == 'atk'; h = J['handR']; d = nrm(J['fdirR']) if a else weapon_dir(J, (0, .3, .5))
    pts = [h + d * i * 3 + v(0, -abs(math.sin(i * .6)) * 3, 0) for i in range(8)]
    for i in range(7): sc.cone('g_fire', pts[i], pts[i + 1], 1.4 - i * .12, 1.3 - i * .12)
    sc.cone('iron', J['handL'] - v(0, 6, 0), J['handL'] + v(0, 10, 0), 1.6, 1.6); sc.ell('steel', J['handL'] + v(0, 13, 0), (5, 6, 1), M=I3)
@mon('vampiro', 'hum', {'skin': '#e8dcd8', 'hair': '#1a141e', 'cloth': '#2a1a2a', 'cloth2': '#6a0a1a', 'gold': ('#f0c040', .8), 'g_red': '#ff2a3a', 'white': '#f4f0ec', 'feet': '#1a1418'}, style='claw')
def _(sc, J):
    M = J['M']; P = P_(J); r = J['D']['hr']; hbody(sc, J, 'cloth', limbg='cloth', handg='skin', feet='feet')
    sc.ell('skin', P(0, 0, 0), (r * .86, r * .94, r * .88), M=M, k=1); sc.ell('skin', P(0, -3.6, 1.2), (r * .55, r * .5, r * .6), M=M)
    sc.ell('hair', P(0, 1.6, -.8), (r + .6, r * .8, r + .6), M=M); sc.box('hair', P(0, -5, r * .5 + 3.5), (r * .8, 7.8, 6), rr=2.5, M=M, sub=1)
    sc.pcone('hair', P(0, 3.4, r * .78), P(0, .6, r * .96), 1.6, .1)
    for s_ in (-1, 1): sc.cone('skin', P(s_ * r * .86, 0, 0), P(s_ * (r + 2), 2.4, -1.2), 1.0, .2); sc.ell('g_red', P(s_ * 2.8, -.8, r * .82), (1.1, .8, .6), M=M)
    for s_ in (-1, 1): sc.pcone('white', P(s_ * 1.0, -4.0, r * .68), P(s_ * 1.0, -5.4, r * .66), .5, .05)
    sc.ell('white', J['chest'] + M @ v(0, 1.4, 3.0), (2.4, 3, 1.2), M=M); sc.sphere('g_red', J['chest'] + M @ v(0, 3.4, 3.8), .8)
    cape(sc, J, 'cloth2', 1.0, 1.3)
    for s_ in (-1, 1): sc.pcone('cloth2', J['chest'] + M @ v(s_ * 5, 4, -2), J['chest'] + M @ v(s_ * 6.6, 10, -2), 3, .4)
    sc.ell('cloth', J['pelvis'] + v(0, -2.4, 0), (5.4, 4, 4.2))
@mon('serafim', 'hum', {'skin': '#b8a8c8', 'hair': '#e8e4f0', 'cloth': '#2a1e3a', 'cloth2': '#5a3a8a', 'feather': '#3a2a4a', 'feather2': '#6a4a8a', 'gold': ('#c8a0ff', .8), 'g_gem': '#c58cff', 'g_eye': '#e8b0ff', 'feet': '#2a1e3a', 'steel': ('#a8a0c0', .9)}, ns=1.15, style='cast', fly=4,
     dims=hdims(hr=8.2), ext=(34, 64))
def _(sc, J):
    M = J['M']; P = P_(J); r = J['D']['hr']; hbody(sc, J, 'skin', feet='feet')
    sc.ell('skin', P(0, 0, 0), (r * .86, r * .94, r * .88), M=M, k=1)
    sc.ell('hair', P(0, 1.2, -.9), (r + .8, r + .5, r + .9), M=M); sc.box('hair', P(0, -5, r * .5 + 3.5), (r * .8, 7.6, 6), rr=2.5, M=M, sub=1)
    sc.ell('hair', P(0, -6, -3.6), (r * .9, 7, 4), M=M); sc.torus('gold', P(0, 9.4, -1), 5, .6, M=M @ rot_x(R(-15)))
    for s_ in (-1, 1): sc.ell('g_eye', P(s_ * 2.8, -.6, r * .84), (1.1, .7, .6), M=M)
    robe = J['waist']; sc.ell('cloth', J['chest'], (6.6, 4.6, 4.0), M=M); sc.cone('cloth', robe, v(robe[0], 3, robe[2]), 5.6, 8.6); sc.torus('gold', v(robe[0], 3.4, robe[2]), 8.4, .6)
    sc.ell('cloth2', J['chest'] + M @ v(0, 2.8, 0), (7.4, 2.2, 4.4), M=M)
    f = math.sin(J['P']['f'] * 1.0) * .4
    for s_ in (-1, 1): feather_wing(sc, J, 'feather', J['chest'] + M @ v(s_ * 3, 3, -4.4), s_, 18, f, g2='feather2')
    if J['P']['anim'] == 'atk': sc.sphere('g_gem', (J['handR'] + J['handL']) / 2 + J['fwd'] * 2, 2.6)
    else: d = weapon_dir(J, (0, .95, .05)); sc.cone('steel', J['handR'] - d * 8, J['handR'] + d * 12, .7, .7); sc.pcone('g_gem', J['handR'] + d * 12, J['handR'] + d * 16, 1.6, .1)
@mon('cavaleiro_caos', 'hum', {'iron': ('#3a3644', .8), 'iron2': ('#56505e', .8), 'g_red': '#ff2a2a', 'g_fire': '#ff4a2a', 'cloth': '#5a0a14', 'steel': ('#9aa0ac', .9), 'feet': '#2a2630', 'skin': '#3a3644'},
     dims=hdims(hr=7.6, torso=(7.4, 5.0, 4.4), limb=1.15), ext=(32, 58))
def _(sc, J):
    M = J['M']; P = P_(J); r = J['D']['hr']; hbody(sc, J, 'iron', thick=1.15, feet='iron2')
    sc.ell('iron2', J['chest'] + M @ v(0, 0, .6), (7.8, 5.4, 5.0), M=M)
    for s_ in 'RL':
        sc.ell('iron2', J['sh' + s_] + v(0, 1.4, 0), (4.4, 3.2, 4.4), M=M)
        for i in range(3): sc.pcone('iron', J['sh' + s_] + v(0, 2, 0), J['sh' + s_] + v((-1 if s_ == 'R' else 1) * (1.5 + i * 1.6), 6.6 - i, -1 + i), 1.2, .1)
    sc.cyl('iron', P(0, -.4, 0), r + .6, r + .2, rr=3.6, M=M); sc.box('dark', P(0, -.2, r + 1.4), (r * .7, .8, 2.4), rr=.2, M=M)
    for s_ in (-1, 1): sc.sphere('g_red', P(s_ * 2.6, -.2, r + .6), .8)
    horns(sc, J, 'iron2', r * .7, 1, 8, 1.6, .9)
    cape(sc, J, 'cloth', 1.0, 1.1, tat=True); sc.torus('iron2', J['waist'], 6, 1.0, M=M); sc.ell('iron2', J['pelvis'] + v(0, -2, 0), (6, 3.6, 4.6))
    blade(sc, 'steel', J['handR'], weapon_dir(J), L=15, w=1.5, guard='iron2', grip='dark')
    d = weapon_dir(J); sc.box('g_red', J['handR'] + d * 9, (.35, 6.4, .7), rr=.1, M=look_axis(d))
@mon('krampus', 'hum', {'fur': '#4a3428', 'fur2': '#6a4a36', 'skin': '#7a2a24', 'horn': '#2a2220', 'g_eye': '#ffd04a', 'chain': ('#8a8e98', .9), 'sack': '#8a6a4a', 'red': '#c82a2a', 'tongue': '#e84a5a', 'feet': '#2a1e18', 'white': '#f0ece4'}, ns=1.6, style='claw',
     dims=hdims(hr=7.2, head_y=38, sh_y=29, chest=25, waist=20.2, hip=15, thigh=7, shin=6.8, shw=7.4, uarm=6.8, farm=6.4, torso=(8.6, 5.8, 5.0), limb=1.25, neck=.6), ext=(32, 58))
def _(sc, J):
    M = J['M']; P = P_(J); r = J['D']['hr']; hbody(sc, J, 'fur', thick=1.25, feet='feet', handg='skin')
    sc.ell('fur2', J['chest'] + M @ v(0, 2, .5), (9.4, 5, 6), M=M)
    snout_head(sc, J, 'skin', L=4.4, r=r * .92, ear=(2.6, .35, 1.8), earg='fur', nose='horn', teeth='white')
    horns(sc, J, 'horn', r * .6, 1.6, 12, 2.0, .9)
    sc.cone('tongue', P(0, -4.4, r + 3.8), P(.6, -10, r + 4.8), .9, .6)
    for s_ in (-1, 1): sc.ell('g_eye', P(s_ * 2.8, 1.0, r * .8), (1.1, .8, .6), M=M)
    for s_ in (-1, 1): sc.ell('fur2', P(0, -4.4, r * .5), (r * .7, 3, 3), M=M)
    for i in range(8): a = i / 8 * 6.28; sc.torus('chain', J['waist'] + M @ v(math.cos(a) * 6.6, -1 + math.sin(a * 2) * .6, math.sin(a) * 5.6), .9, .35, M=rot_y(a))
    sc.ell('sack', J['chest'] + M @ v(0, 1, -7.6), (6.4, 7, 4.4), M=M); sc.torus('red', J['chest'] + M @ v(0, 7, -7), 2, .7, M=M)
    for s_ in 'RL':
        for i in range(3): sc.pcone('claw', J['hand' + s_], J['hand' + s_] + J['fdir' + s_] * 3.4 + J['M'] @ v((i - 1) * 1.2, 0, 0), .5, .05)
GARM = {'stone': '#7a7a80', 'stone2': '#5a5a62', 'mem': '#5a5a62', 'g_eye': '#ff6a2a', 'claw': '#d8d4cc', 'horn': '#4a4a52'}
def gargoyle(sc, J):
    M = J['M']; P = P_(J); r = J['D']['hr']; hbody(sc, J, 'stone', feet='stone2', thick=1.05)
    sc.ell('stone', P(0, 0, 0), (r * .9, r * .86, r * .9), M=M, k=1.2); sc.cone('stone', P(0, -1.6, r * .6), P(0, -2.6, r * .6 + 3.6), r * .5, r * .32)
    horns(sc, J, 'horn', r * .55, -1, 6, 1.4, .6)
    for s_ in (-1, 1): sc.ell('g_eye', P(s_ * 2.6, .2, r * .84), (1.0, .7, .6), M=M); sc.cone('stone', P(s_ * r * .8, 1, -.5), P(s_ * (r + 2.4), 3.6, -1.6), 1.2, .2)
    for s_ in (-1, 1): sc.pcone('claw', P(s_ * 1.6, -4.8, r * .9 + 2), P(s_ * 1.6, -6.4, r * .9 + 2), .5, .05)
    f = math.sin(J['P']['f'] * 1.5) * .6
    for s_ in (-1, 1): wing(sc, J, 'stone', J['chest'] + M @ v(s_ * 3, 3, -3.8), s_, 14, 7, f, mem='mem', bone='stone2')
    tail(sc, J, 'stone', J['pelvis'] + M @ v(0, 0, -3), v(0, -.6, -1), 12, 1.4, sw=math.sin(J['P']['f']) * .5)
@mon('gargula', 'hum', GARM, fly=6, style='claw')
def _(sc, J): gargoyle(sc, J)
@mon('gargula_negra', 'hum', {**GARM, 'stone': '#3a3440', 'stone2': '#241e2a', 'mem': '#4a1a2a', 'g_eye': '#ff2a4a', 'horn': '#6a1a2a'}, fly=6, style='claw', dims=hdims(limb=1.1, torso=(7, 4.8, 4)))
def _(sc, J): gargoyle(sc, J)
WOLFM = {'fur': '#7a6a5a', 'fur2': '#c8bca8', 'nose': '#1a1414', 'teeth': '#f4f0e0', 'claw': '#e8e0d0', 'eye': '#ffd04a', 'pupil': '#201000', 'cloth': '#5a3a22', 'leather': '#4a3020', 'g_red': '#ff3a2a'}
def werewolf(sc, J, alpha=False):
    M = J['M']; P = P_(J); r = J['D']['hr']; hbody(sc, J, 'fur', feet='fur', thick=1.15, handg='fur')
    sc.ell('fur2', J['chest'] + M @ v(0, -1, 3.0), (4.6, 4.8, 1.4), M=M); sc.ell('fur', J['chest'] + M @ v(0, 3.4, -1.4), (8, 4, 5.4), M=M)
    snout_head(sc, J, 'fur', L=6, r=r * .9, ear=(4.4, .2, 2.0), nose='nose', teeth='teeth')
    for i in range(4): sc.ell('fur', P(0, r * .7 - i * 1.6, -3 - i * 1.2), (2.2, 2.4, 1.8), M=M)
    if alpha:
        for s_ in (-1, 1): sc.ell('g_red', P(s_ * 2.6, 1.2, r * .74), (1.0, .7, .6), M=M)
        for i in range(5): sc.pcone('fur2', J['chest'] + M @ v(-4 + i * 2, 4, -3), J['chest'] + M @ v(-4 + i * 2, 8, -5), 1.4, .1)
    else: eyes(sc, J, 2.6, 1.2, r * .74, .9)
    tail(sc, J, 'fur', J['pelvis'] + M @ v(0, .6, -3), v(0, -.2, -1), 11, 2.4, sw=math.sin(J['P']['f']) * .6, curl=.6)
    sc.ell('cloth', J['pelvis'] + v(0, -1.6, 0), (5.8, 3, 4.4))
    for s_ in 'RL':
        for i in range(3): sc.pcone('claw', J['hand' + s_], J['hand' + s_] + J['fdir' + s_] * 3 + J['M'] @ v((i - 1) * 1.0, 0, .4), .5, .05)
@mon('lobo', 'hum', WOLFM, style='claw', dims=hdims(hr=7.6, head_y=36, limb=1.1, torso=(7.0, 4.8, 4.2), neck=.7))
def _(sc, J): werewolf(sc, J)
@mon('lobo_alfa', 'hum', {**WOLFM, 'fur': '#4a4450', 'fur2': '#9a90a0'}, ns=1.6, style='claw', dims=hdims(hr=7.8, head_y=37, limb=1.25, torso=(8.0, 5.4, 4.8), neck=.7), ext=(30, 58))
def _(sc, J): werewolf(sc, J, alpha=True)

# ---------------------------------------------------------------- quadrúpedes
def quad_head(sc, J, g, r=4.6, L=5.2, ear=(3, .25, 1.4), nose='nose', teeth=None, eye=('eye', 'pupil'), earg=None, jaw=0.0):
    Q = J['Q']; c = J['headc']; f = v(0, 0, 1)
    sc.ell(g, c, (r, r * .9, r), k=1.2); sc.cone(g, c + v(0, -.8, r * .5), c + v(0, -1.6 - jaw, r * .5 + L), r * .62, r * .36)
    sc.sphere(nose, c + v(0, -1.2 - jaw, r * .5 + L + r * .3), r * .26)
    if teeth:
        for s_ in (-1, 1): sc.pcone(teeth, c + v(s_ * r * .3, -2.6 - jaw, r * .5 + L * .8), c + v(s_ * r * .32, -4.0 - jaw, r * .5 + L * .78), .5, .05)
    if ear:
        for s_ in (-1, 1): sc.cone(earg or g, c + v(s_ * r * .55, r * .5, -r * .2), c + v(s_ * r * (.55 + ear[1]), r * .5 + ear[0], -r * .5), ear[2], .3)
    for s_ in (-1, 1):
        sc.sphere(eye[0], c + v(s_ * r * .52, r * .2, r * .72), r * .2)
        if eye[1]: sc.sphere(eye[1], c + v(s_ * r * .54, r * .18, r * .86), r * .11)
def neck(sc, J, g, r=3.2):
    sc.cone(g, J['shoulder'] + v(0, 0, -1), J['headc'] + v(0, -1, -1.5), r * 1.3, r)
QWOLF = dict(L=12, w=3.2, hs=12, leg=10.5, bw=3.0, bh=5.0, lr=1.55, neck_up=7.4, neck_fw=7.0)
@mon('lobo_cinza', 'quad', {'fur': '#8a8a92', 'fur2': '#d0ccc4', 'nose': '#1a1416', 'eye': '#ffd84a', 'pupil': '#201000', 'teeth': '#f4f0e0'}, quad=QWOLF, ext=(30, 34))
def _(sc, J):
    qbody(sc, J, 'fur', belly='fur2'); neck(sc, J, 'fur', 3.4); quad_head(sc, J, 'fur', 5.0, 5.0, (4.4, .22, 1.9), teeth='teeth' if J['P']['anim'] == 'atk' else None)
    sc.ell('fur', J['shoulder'] + v(0, 2.6, 1.2), (5.4, 4.2, 4.4), k=1); sc.ell('fur2', J['headc'] + v(0, -3.4, 2.6), (3.6, 2.4, 2.6))
    tail(sc, J, 'fur', J['tailb'], v(0, .3, -1), 10, 2.0, sw=J['tail_sw'], curl=.5)
@mon('ratazana', 'quad', {'fur': '#6a5a52', 'fur2': '#a8988a', 'nose': '#e88a9a', 'tailc': '#d88a90', 'eye': '#ff3a3a', 'pupil': '#200808', 'teeth': '#f4f0e0'}, quad=dict(L=11, w=2.6, hs=8, leg=7, bw=3.0, bh=4.6, lr=1.1, neck_up=2.6, neck_fw=7.6, footr=1.1), ext=(30, 26))
def _(sc, J):
    qbody(sc, J, 'fur', belly='fur2'); quad_head(sc, J, 'fur', 4.0, 5.6, (2.2, .35, 2.0), nose='nose', teeth='teeth', earg='tailc')
    for s_ in (-1, 1):
        for i in range(2): sc.cone('thin_w', J['headc'] + v(s_ * 1.6, -1.4 - i * .6, 9), J['headc'] + v(s_ * 5, -1 - i, 8.4), .2, .1)
    tail(sc, J, 'tailc', J['tailb'], v(0, -.2, -1), 16, 1.2, sw=J['tail_sw'] * 2, curl=-.2, n=8)
@mon('urso_polar', 'quad', {'fur': '#e8eaec', 'fur2': '#c8ccd4', 'nose': '#1a1416', 'eye': '#2a2020', 'claw': '#2a2626', 'teeth': '#fffaf0'}, ns=1.0,
     quad=dict(L=18, w=4.4, hs=15, leg=12, bw=4.6, bh=7.6, lr=2.6, neck_up=3.8, neck_fw=10.4, footr=1.8), ext=(34, 40))
def _(sc, J):
    qbody(sc, J, 'fur', belly='fur2'); neck(sc, J, 'fur', 4.6)
    quad_head(sc, J, 'fur', 5.4, 4.2, (1.6, .1, 1.6), teeth='teeth' if J['P']['anim'] == 'atk' else None, eye=('eye', None))
    sc.ell('fur', J['shoulder'] + v(0, 3, 0), (6, 4, 5), k=1)

# ---------------------------------------------------------------- voadores e flutuantes
@mon('morcego', 'float', {'fur': '#4a3a4a', 'mem': '#6a4a5a', 'bone': '#3a2a3a', 'g_red': '#ff3a3a', 'teeth': '#f4f0e0', 'ear': '#8a5a6a'}, fly=18, ext=(30, 40))
def _(sc, J):
    P = J['P']; flap = math.sin(P['f'] * 2.2 if P['anim'] == 'walk' else P['f'] * 3) ; c = v(0, 8, 0)
    sc.ell('fur', c, (3.6, 4.0, 3.4), k=1.2); sc.sphere('fur', c + v(0, 4.4, .6), 3.0)
    for s_ in (-1, 1):
        sc.pcone('ear', c + v(s_ * 1.6, 6.4, 0), c + v(s_ * 2.6, 10, -.4), 1.2, .1); sc.sphere('g_red', c + v(s_ * 1.1, 4.8, 3.0), .6)
        sc.pcone('teeth', c + v(s_ * .6, 2.8, 2.8), c + v(s_ * .6, 1.8, 2.8), .4, .05)
        wing(sc, J, 'fur', c + v(s_ * 2.6, 1.6, -.6), s_, 12, 4, flap * .9, mem='mem', bone='bone')
    if P['anim'] == 'atk': sc.transform(rot_x(R(-20 * math.sin(P['t'] * 3.14))), t=v(0, 0, 4 * math.sin(P['t'] * 3.14)))
@mon('cogumelo', 'float', {'cap': '#c82a3a', 'spot': '#f4eee4', 'stem': '#e8dcc0', 'dark': '#2a1a14', 'g_green': '#a8ff6a', 'gill': '#c8a890'}, ns=1.3, ext=(24, 32))
def _(sc, J):
    P = J['P']; hop = abs(math.sin(P['f'] / WALK * 2 * math.pi)) * 3 if P['anim'] == 'walk' and P['f'] > 0 else 0
    sq = 1 - (.15 * math.sin(P['t'] * 3.14) if P['anim'] == 'atk' else 0); b = v(0, hop, 0)
    sc.cone('stem', b + v(0, 1.5, 0), b + v(0, 9, 0), 4.4, 3.6); sc.ell('gill', b + v(0, 9.6, 0), (8.6, 1.4, 8.6))
    sc.ell('cap', b + v(0, 11.4 * sq, 0), (9.6, 6 * sq, 9.6), k=1); sc.box('cap', b + v(0, 5.4, 0), (12, 4.8, 12), sub=1)
    for i, (x, z, y) in enumerate(((0, 4, 15), (-5, 2, 13.4), (5, 1, 13.4), (-2, -5, 14.6), (4, -4, 14), (-6.6, -2, 12))): sc.sphere('spot', b + v(x, y * sq, z), 1.5)
    for s_ in (-1, 1): sc.ell('dark', b + v(s_ * 1.6, 6, 3.6), (.6, 1.1, .5)); sc.ell('dark', b + v(0, 4, 3.8), (1.2, .5, .5))
    if P['anim'] == 'atk':
        for i in range(6): a = i * 1.05; sc.sphere('g_green', b + v(math.cos(a) * (6 + P['t'] * 6), 12 + P['t'] * 4, math.sin(a) * (6 + P['t'] * 6)), 1.4)
def elemental(sc, J, core, shard, n=7, r=4.6):
    P = J['P']; t = P['f'] * .5; c = v(0, 14, 0)
    sc.sphere(core, c, r)
    for i in range(n):
        a = i / n * 6.28 + t; y = math.sin(i * 1.7) * 5; d = nrm(v(math.cos(a), .3 + y * .1, math.sin(a)))
        sc.pcone(shard, c + d * (r * .6), c + d * (r + 6 + (i % 3) * 2) + v(0, 2, 0), 2.0, .1)
    for i in range(3): a = i * 2.1 + t * 2; sc.sphere(shard, c + v(math.cos(a) * (r + 7), -3 + i * 3, math.sin(a) * (r + 7)), 1.2)
    for s_ in (-1, 1): sc.sphere('eye', c + v(s_ * 1.6, .8, r * .9), .9)
    if P['anim'] == 'atk': sc.transform(I3, t=v(0, 0, 3 * math.sin(P['t'] * 3.14)))
@mon('elemental_gelo', 'float', {'g_ice': '#8fe0ff', 'ice': ('#c8f0ff', 1.0), 'eye': '#ffffff'}, fly=4, ext=(28, 40))
def _(sc, J): elemental(sc, J, 'g_ice', 'ice')
@mon('elemental_fogo', 'float', {'g_fire': '#ff9a2a', 'g_red': '#ff4a1a', 'eye': '#fff4a0'}, fly=4, ext=(28, 40))
def _(sc, J):
    P = J['P']; t = P['f'] * .7; c = v(0, 12, 0)
    sc.ell('g_red', c, (5.4, 6, 5.4), k=1.4); sc.pcone('g_fire', c + v(0, 2, 0), c + v(math.sin(t) * 2, 18, 0), 5.2, .2)
    for i in range(6): a = i * 1.05 + t; sc.pcone('g_fire', c + v(math.cos(a) * 3, 1, math.sin(a) * 3), c + v(math.cos(a) * 6, 10 + (i % 2) * 4, math.sin(a) * 6), 2.4, .1)
    for s_ in (-1, 1): sc.cone('g_red', c + v(s_ * 4, 2, 0), c + v(s_ * 9, -1 + math.sin(t + s_) * 2, 2), 1.8, .8)
    for s_ in (-1, 1): sc.sphere('eye', c + v(s_ * 1.8, 1.4, 4.6), .9)
    if P['anim'] == 'atk': sc.transform(I3, t=v(0, 0, 3 * math.sin(P['t'] * 3.14)))
@mon('observador', 'float', {'skin': '#7a4a8a', 'skin2': '#a87ab8', 'eye': '#f4f0e8', 'iris': '#e83a3a', 'pupil': '#100008', 'teeth': '#f4f0e0', 'mouth': '#3a0a1a'}, fly=10, ext=(30, 42))
def _(sc, J):
    P = J['P']; t = P['f'] * .6; c = v(0, 14, 0)
    sc.sphere('skin', c, 8.6); sc.sphere('eye', c + v(0, 1.4, 6.0), 4.2); sc.sphere('iris', c + v(0, 1.4, 8.6), 2.4); sc.sphere('pupil', c + v(0, 1.4, 10.2), 1.2)
    sc.ell('mouth', c + v(0, -4.6, 6.6), (4.4, 1.4, 1.4))
    for i in range(5): sc.pcone('teeth', c + v(-3.2 + i * 1.6, -3.8, 7.2), c + v(-3.2 + i * 1.6, -5.2, 7.4), .5, .05)
    for i in range(6):
        a = -2.2 + i * .88; base = c + v(math.cos(a) * 6, 6.6, math.sin(a) * 5 - 1)
        mid = base + v(math.cos(a) * 3, 4 + math.sin(t + i) * 1.6, math.sin(a) * 2); tip = mid + v(math.cos(a) * 1.4, 3, 0)
        sc.cone('skin2', base, mid, 1.0, .8); sc.cone('skin2', mid, tip, .8, .7); sc.sphere('eye', tip, 1.4); sc.sphere('iris', tip + v(0, 0, 1.0), .7)
    if P['anim'] == 'atk': sc.sphere('g_red', c + v(0, 1.4, 13 + P['t'] * 3), 1.6 + P['t'] * 1.6)
@mon('floco', 'float', {'g_ice': '#bfeeff', 'ice': ('#e8f8ff', 1.0), 'eye': '#20304a', 'mouth': '#20304a'}, ns=1.3, fly=10, ext=(24, 34))
def _(sc, J):
    P = J['P']; t = P['f'] * .5 + (P['t'] * 3 if P['anim'] == 'atk' else 0); c = v(0, 12, 0); Rz = rot_z(t)
    for k in range(6):
        d = Rz @ v(math.cos(k * 1.047), math.sin(k * 1.047), 0); sc.cone('ice', c, c + d * 10, 1.2, .8)
        for s_ in (-1, 1): sc.cone('ice', c + d * 6, c + d * 6 + Rz @ (rot_z(s_ * .8) @ (d * 3.6)), .7, .4)
        sc.sphere('g_ice', c + d * 10.4, 1.2)
    sc.sphere('g_ice', c, 4.0)
    for s_ in (-1, 1): sc.sphere('eye', c + v(s_ * 1.5, .8, 3.6), .7)
    sc.ell('mouth', c + v(0, -1.4, 3.7), (1.2, .5, .4))
@mon('dragao', 'quad', {'skin': '#a8261e', 'skin2': '#f0a050', 'horn': '#2a1e1a', 'mem': '#6a1410', 'eye': '#ffe04a', 'pupil': '#200800', 'teeth': '#fff4e0', 'nose': '#3a0e0a', 'claw': '#2a1e1a', 'g_fire': '#ffa030', 'spike': '#3a1410'},
     quad=dict(L=30, w=6, hs=22, leg=16, bw=7, bh=11, lr=3.6, neck_up=16, neck_fw=17, footr=2.6, pawg='skin'), ext=(64, 80), ns=1.4)
def _(sc, J):
    P = J['P']; qbody(sc, J, 'skin', belly='skin2', k=2)
    pts = [J['shoulder'] + v(0, 2, 2)]
    for i in range(4): pts.append(J['shoulder'] + (J['headc'] - J['shoulder']) * (i + 1) / 4 + v(0, -math.sin((i + 1) / 4 * 3.14) * 2, 0))
    for i in range(4): sc.cone('skin', pts[i], pts[i + 1], 5.0 - i * .6, 4.4 - i * .6)
    for i in range(4): sc.pcone('spike', pts[i] + v(0, 4, 0), pts[i] + v(0, 7.4, -1.4), 1.6, .1)
    quad_head(sc, J, 'skin', 6.6, 8.6, None, nose='nose', teeth='teeth', jaw=P['head'] * 1.6)
    hc = J['headc']
    for s_ in (-1, 1): sc.cone('horn', hc + v(s_ * 3, 4.6, -2), hc + v(s_ * 6.6, 11, -8), 1.6, .3)
    flap = math.sin(P['f'] * 1.1) * .45 if P['anim'] == 'walk' else -.4 * P['t']
    for s_ in (-1, 1): wing(sc, J, 'skin', J['shoulder'] + v(s_ * 7, 6, -3), s_, 34, 14, flap, mem='mem', bone='horn')
    for i in range(6): sc.pcone('spike', J['hipc'] + v(0, 9 - i * .4, 6 - i * 3.4), J['hipc'] + v(0, 13 - i * .6, 5 - i * 3.4), 1.8, .1)
    tail(sc, J, 'skin', J['tailb'], v(0, -.3, -1), 30, 4.0, sw=J['tail_sw'] * 1.5, curl=-.15, n=8)
    if P['anim'] == 'atk' and P['t'] > .2:
        for i in range(5): sc.sphere('g_fire', hc + v(0, -2, 10 + i * 4.6), 2.2 + i * .9)

# ---------------------------------------------------------------- pets
QCAT = dict(L=9, w=2.4, hs=8, leg=7, bw=2.4, bh=3.8, lr=1.1, neck_up=5.6, neck_fw=4.6, footr=1.0)
@mon('pet_gato', 'quad', {'fur': '#4a4458', 'fur2': '#8a84a0', 'nose': '#e88aa0', 'eye': '#a8ff6a', 'pupil': '#101010', 'ear': '#e8a0b0'}, quad=QCAT, ext=(22, 26))
def _(sc, J):
    qbody(sc, J, 'fur', belly='fur2'); quad_head(sc, J, 'fur', 4.6, 1.6, (3.6, .2, 1.8), nose='nose')
    for s_ in (-1, 1): sc.sphere('ear', J['headc'] + v(s_ * 2.6, 4.4, -.6), .9)
    tail(sc, J, 'fur', J['tailb'], v(0, 1, -.6), 11, 1.2, sw=J['tail_sw'] * 1.5, curl=-.6)
@mon('pet_raposa', 'quad', {'fur': '#e8762a', 'fur2': '#f8f0e4', 'nose': '#1a1416', 'eye': '#ffd04a', 'pupil': '#201000', 'dark': '#3a2420'}, quad=dict(QCAT, L=10, neck_fw=5), ext=(24, 26))
def _(sc, J):
    qbody(sc, J, 'fur', belly='fur2', legg='dark'); quad_head(sc, J, 'fur', 4.2, 4.4, (4.6, .25, 2.0), nose='nose')
    sc.ell('fur2', J['headc'] + v(0, -2.4, 2.6), (3.2, 1.8, 2.4))
    pts = tail(sc, J, 'fur', J['tailb'], v(0, .4, -1), 11, 2.8, sw=J['tail_sw'], curl=.3); sc.sphere('fur2', pts[-1], 2.0)
@mon('pet_urso', 'quad', {'fur': '#a8784a', 'fur2': '#e0c098', 'nose': '#2a1a14', 'eye': '#1a1010'}, quad=dict(L=9, w=3.2, hs=8, leg=6.4, bw=3.4, bh=5.2, lr=1.8, neck_up=4.8, neck_fw=5.8, footr=1.4), ext=(24, 26))
def _(sc, J):
    qbody(sc, J, 'fur', belly='fur2'); quad_head(sc, J, 'fur', 5.0, 2.6, (1.4, .1, 1.6), eye=('eye', None))
    for s_ in (-1, 1): sc.sphere('fur2', J['headc'] + v(s_ * 2.8, 4.2, 0), .9)
    sc.ell('fur2', J['headc'] + v(0, -1.6, 4.0), (2.6, 2.0, 2.0))
@mon('pet_fada', 'float', {'skin': '#f8dcc8', 'hair': '#9fe8ff', 'dress': '#ff9ad0', 'g_wing': '#c8f4ff', 'g_spark': '#fff4a0', 'eye': '#3a2a5a'}, fly=14, ext=(22, 30))
def _(sc, J):
    P = J['P']; t = P['f'] * 1.4; c = v(0, 6, 0)
    sc.cone('dress', c + v(0, 4, 0), c + v(0, -2, 0), 1.8, 3.4); sc.sphere('skin', c + v(0, 8, .4), 3.2)
    sc.ell('hair', c + v(0, 9.2, -.6), (3.6, 3.2, 3.4)); sc.box('hair', c + v(0, 6.6, 3.6), (3, 2.6, 2), rr=1, sub=1)
    for s_ in (-1, 1):
        sc.sphere('eye', c + v(s_ * 1.2, 7.8, 3.2), .45)
        for k, (ang, L) in enumerate(((30, 7), (-25, 5.4))):
            d = nrm(rot_y(R(s_ * 30 * math.sin(t))) @ v(s_ * math.cos(R(ang)), math.sin(R(ang)), -.6)); sc.ell('g_wing', c + v(0, 5, -1) + d * L * .5, (L * .5, 1.8, .4), M=look_axis(d) @ rot_z(R(90)))
    for i in range(4): a = i * 1.57 + t; sc.sphere('g_spark', c + v(math.cos(a) * 6, 2 + math.sin(a * 2) * 2, math.sin(a) * 6), .6)
@mon('pet_pegaso', 'quad', {'fur': '#f0f0f8', 'fur2': '#d0d8f0', 'mane': '#8ac8ff', 'nose': '#8a8aa0', 'eye': '#2a2a4a', 'hoof': '#c0a060', 'feather': '#ffffff'}, quad=dict(L=12, w=2.6, hs=11, leg=10, bw=2.6, bh=4.4, lr=1.2, neck_up=8.6, neck_fw=6.4, footr=1.0, pawg='hoof'), ext=(28, 34))
def _(sc, J):
    qbody(sc, J, 'fur', belly='fur2'); neck(sc, J, 'fur', 2.6); quad_head(sc, J, 'fur', 3.6, 5.2, (2.4, .1, 1.0), nose='nose', eye=('eye', None))
    for i in range(5): sc.ell('mane', J['shoulder'] + (J['headc'] - J['shoulder']) * (i / 5) + v(0, 3.4, -1.4), (1.2, 2.2, 1.8))
    tail(sc, J, 'mane', J['tailb'], v(0, -.6, -1), 9, 1.8, sw=J['tail_sw'])
    f = math.sin(J['P']['f'] * 1.2) * .5
    for s_ in (-1, 1): feather_wing(sc, J, 'feather', J['shoulder'] + v(s_ * 3, 3.6, -2.4), s_, 10, f, g2='fur2')
@mon('pet_dragao', 'quad', {'skin': '#ff7a2f', 'skin2': '#ffd080', 'horn': '#f0e4c0', 'mem': '#e8502a', 'eye': '#2a1010', 'nose': '#7a2a10'}, quad=dict(L=10, w=2.6, hs=7.6, leg=6.4, bw=3.0, bh=4.4, lr=1.5, neck_up=6.4, neck_fw=5.4, footr=1.2), ext=(26, 28))
def _(sc, J):
    qbody(sc, J, 'skin', belly='skin2'); quad_head(sc, J, 'skin', 4.6, 3.2, None, nose='nose', eye=('eye', None))
    for s_ in (-1, 1): sc.cone('horn', J['headc'] + v(s_ * 2, 3.6, -1), J['headc'] + v(s_ * 3, 6.4, -3), .9, .2)
    f = math.sin(J['P']['f'] * 1.3) * .5
    for s_ in (-1, 1): wing(sc, J, 'skin', J['shoulder'] + v(s_ * 2.4, 3, -1.6), s_, 9, 4, f, mem='mem', bone='horn')
    tail(sc, J, 'skin', J['tailb'], v(0, -.2, -1), 10, 1.8, sw=J['tail_sw'], curl=.2)
@mon('pet_rena', 'quad', {'fur': '#a8724a', 'fur2': '#f0e4d4', 'nose': '#e83a3a', 'eye': '#1a1010', 'antler': '#e8d8b0', 'hoof': '#3a2a20'}, quad=dict(L=11, w=2.4, hs=10, leg=9.4, bw=2.6, bh=4.2, lr=1.15, neck_up=7.4, neck_fw=5.8, footr=1.0, pawg='hoof'), ext=(26, 34))
def _(sc, J):
    qbody(sc, J, 'fur', belly='fur2'); neck(sc, J, 'fur', 2.4); quad_head(sc, J, 'fur', 3.6, 3.4, (1.8, .3, 1.0), nose='nose', eye=('eye', None))
    hc = J['headc']
    for s_ in (-1, 1):
        a = hc + v(s_ * 1.6, 3.4, -1); b = a + v(s_ * 2, 5, -1.6); sc.cone('antler', a, b, .6, .4); sc.cone('antler', b, b + v(s_ * 2.6, 2.4, -1), .45, .3); sc.cone('antler', (a + b) / 2, (a + b) / 2 + v(0, 2.6, 1.4), .4, .25)
    tail(sc, J, 'fur2', J['tailb'], v(0, .6, -1), 3, 1.4)
