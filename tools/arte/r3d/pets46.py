"""Pets da v46: modelos novos com o dobro de detalhe (ns = 2) e equipamento que aparece no corpo.
uso: python3 pets46.py <pasta de saída> [nomes]
Sai <nome>.png (o pet), <nome>_ar.png (armadura) e <nome>_wp.png (arma), em cinza para o jogo tingir com a cor da raridade."""
import sys, os, json, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mon3d import *
from mons import tail, wing, feather_wing, blade
import core
NS = 2.0
GOLD = ('#f0c040', .8)
def curva(sc, g, pts, r0, r1, n=18, k=.8):
    P = [np.asarray(p, float) for p in pts]; P = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]; Q = []
    for i in range(1, len(P) - 2):
        for t in np.linspace(0, 1, max(2, n // (len(P) - 3)), endpoint=False):
            a, b, c, d = P[i - 1:i + 3]; Q.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    Q.append(P[-2]); m = len(Q) - 1; f = lambda i: r0 + (r1 - r0) * i / m
    for i in range(m): sc.cone(g, Q[i], Q[i + 1], f(i), f(i + 1), k=k)
    return Q
def olhos(sc, c, x, y, z, r, iris='iris'):
    """olho grande e vivo: branco, íris, pupila e brilho"""
    for s in (-1, 1):
        o = c + v(s * x, y, z); sc.ell('olho', o, (r * .92, r * 1.12, r * .6)); sc.ell(iris, o + v(-s * r * .08, -.1 * r, r * .42), (r * .66, r * .84, r * .34)); sc.ell('pupila', o + v(-s * r * .10, -.12 * r, r * .66), (r * .34, r * .56, r * .22)); sc.sphere('brilho', o + v(-r * .26, r * .40, r * .82), r * .26)
def cabeca(sc, J, g, r, foc=(2.4, 1.7, 2.0), focg=None, nariz='nariz', ore=None, oreg=None, oreint=None, olho=(.50, .10, .80, .30), boch=None, y=0):
    c = J['headc'] + v(0, y, 0); sc.ell(g, c, (r * 1.08, r * .98, r), k=1.2)
    sc.ell(focg or g, c + v(0, -r * .34, r * .78), foc, k=.8); sc.ell(nariz, c + v(0, -r * .16, r * .78 + foc[2] * .92), (r * .17, r * .12, r * .12))
    if boch:
        for s in (-1, 1): sc.ell(boch, c + v(s * r * .62, -r * .34, r * .52), (r * .42, r * .36, r * .36), k=.6)
    if ore:
        h, w, a, tr = ore
        for s in (-1, 1):
            b = c + v(s * r * .60, r * .58, -r * .12); t = b + v(s * h * a, h, -h * tr); sc.cone(oreg or g, b, t, w, .35, k=.8)
            if oreint: sc.cone(oreint, L_(b, t, .15) + v(0, 0, w * .62), L_(b, t, .72) + v(0, 0, w * .22), w * .5, .2)
    olhos(sc, c, r * olho[0], r * olho[1], r * olho[2], r * olho[3]); return c
def L_(a, b, t): return np.asarray(a, float) * (1 - t) + np.asarray(b, float) * t
# ------------------------------------------------------------------ equipamento (grupos ar_ = armadura, wp_ = arma)
def veste(sc, J, r=None, elmo=True):
    """peitoral com placas nas costas, ombreiras, caneleiras e testeira"""
    Q = J['Q']; w, bw, bh = Q['w'], Q['bw'], Q['bh']; m = (J['shoulder'] + J['hipc']) / 2; ax = J['shoulder'] - J['hipc']
    for i, t in enumerate((.10, .34, .58, .82)):
        p = J['hipc'] + ax * t; sc.ell('ar_placa', p + v(0, bh * .42, 0), (w + bw * 1.02, bh * .80, Q['L'] * .19), k=.2); sc.ell('ar_friso', p + v(0, bh * .46, -Q['L'] * .13), (w + bw * 1.05, bh * .80, .8), k=.1); sc.sphere('ar_gema', p + v(0, bh * 1.24, 0), .8)
    s0 = J['shoulder']; sc.ell('ar_placa', s0 + v(0, -.4, bw * .8), (w + bw * .9, bh * .84, bw * .9), k=.4); sc.sphere('ar_gema', s0 + v(0, -.2, bw * 1.75), 1.5); sc.torus('ar_friso', s0 + v(0, .2, bw * .7), w + bw * .52, .8, M=rot_x(R(70)))
    for s in (-1, 1):
        sc.ell('ar_placa', s0 + v(s * (w + bw * .72), 1.2, .4), (2.4, 3.0, 3.4), k=.3); sc.ell('ar_friso', s0 + v(s * (w + bw * .72), -1.2, .4), (2.6, .8, 3.6)); sc.pcone('ar_friso', s0 + v(s * (w + bw * .8), 3, .2), s0 + v(s * (w + bw * 1.25), 6.6, -.8), 1.1, .1)
    for k in ('FR', 'FL', 'BR', 'BL'): sc.cone('ar_placa', L_(J['knee' + k], J['foot' + k], .12), L_(J['knee' + k], J['foot' + k], .72), Q['lr'] * 1.42, Q['lr'] * 1.3); sc.cone('ar_friso', L_(J['knee' + k], J['foot' + k], .04), L_(J['knee' + k], J['foot' + k], .16), Q['lr'] * 1.6, Q['lr'] * 1.6)
    if elmo and r:
        c = J['headc'] + v(0, elmo if elmo is not True else 0, 0); sc.ell('ar_placa', c + v(0, r * .62, -r * .10), (r * .80, r * .52, r * .92), k=.2); sc.ell('ar_friso', c + v(0, r * .56, r * .52), (r * .64, r * .16, r * .34)); sc.sphere('ar_gema', c + v(0, r * .72, r * .74), r * .17); sc.pcone('ar_friso', c + v(0, r * 1.0, r * .1), c + v(0, r * 1.7, -r * .4), .9, .1)
def arma(sc, J):
    """espadas cruzadas nas costas e garras de aço"""
    Q = J['Q']; m = J['hipc'] + (J['shoulder'] - J['hipc']) * .42; top = m + v(0, Q['bh'] * 1.06, 0)
    for s in (-1, 1):
        a = top + v(s * (Q['w'] + 2.4), .4, 3.4); d = nrm(v(-s * .62, .62, -.72)); A = look_axis(d); sc.box('wp_lam', a + d * 9.6, (1.25, 7.4, .42), rr=.2, M=A); sc.pcone('wp_lam', a + d * 16.6, a + d * 20.6, 1.2, .1); sc.box('wp_cabo', a + d * 1.8, (2.9, .6, .8), rr=.3, M=A); sc.cone('wp_cabo', a - d * 2.4, a + d * 1.6, .85, .85); sc.sphere('wp_gema', a - d * 3.0, 1.2)
    for k in ('FR', 'FL'):
        f = J['foot' + k]
        for i in (-1, 0, 1): sc.pcone('wp_lam', f + v(i * 1.1, .4, 1.6), f + v(i * 1.6, .2, 5.4), .62, .08)
PETS = {}
def pet(nome, mats, quad=None, ext=(28, 34), kind='quad', fly=0, eq=None):
    def d(fn): PETS[nome] = (Mon(nome, kind, fn, {**BASE, **mats}, ns=NS, ext=ext, quad=quad, fly=fly), eq or {}); return fn
    return d
BASE = {'olho': '#ffffff', 'pupila': '#14101c', 'g_br': '#ffffff', 'brilho': '#ffffff', 'nariz': '#2a1c20', 'iris': '#6ad04a', 'gold': GOLD, 'garra': '#f0e8d8',
        'ar_placa': ((150, 150, 156), .9), 'ar_friso': ((214, 214, 218), .9), 'ar_gema': ((236, 236, 240), .9), 'wp_lam': ((206, 206, 212), 1.0), 'wp_cabo': ((120, 120, 126), .6), 'wp_gema': ((236, 236, 240), .9)}
QP = dict(footr=1.1, lr=1.5)
# ------------------------------------------------------------------ os sete
@pet('pet_gato', {'pelo': '#4a3f63', 'pelo2': '#a99bc8', 'lista': '#2c2440', 'rosa': '#f09ab4', 'iris': '#8dff5a', 'fita': '#c83a5a'}, quad=dict(QP, L=10, w=2.6, hs=8.4, leg=7, bw=2.8, bh=4.3, lr=1.35, neck_up=6.4, neck_fw=4.6), ext=(27, 33), eq=dict(r=5.6))
def _(sc, J):
    qbody(sc, J, 'pelo', belly='pelo2'); m = (J['shoulder'] + J['hipc']) / 2
    for i in (-1, 0, 1): sc.ell('lista', m + v(0, 2.8, i * 3.2 - 1), (4.0, 2.4, .7), k=.2)
    for k in ('FR', 'FL', 'BR', 'BL'): sc.ell('pelo2', J['foot' + k] + v(0, -.2, .8), (1.7, 1.1, 2.1))
    c = cabeca(sc, J, 'pelo', 5.6, (2.5, 1.5, 1.7), 'pelo2', 'rosa', (5.4, 2.4, .20, .2), None, 'rosa', (.50, .10, .78, .34), 'pelo2')
    for i in (-1, 0, 1): sc.ell('lista', c + v(i * 1.5, 4.6, 2.4), (.45, 1.5, 1.2))
    sc.torus('fita', J['headc'] + v(0, -4.4, -.8), 3.4, .9, M=rot_x(R(20))); sc.sphere('gold', J['headc'] + v(0, -5.8, 3.0), 1.35)
    pts = tail(sc, J, 'pelo', J['tailb'], v(0, 1, -.7), 14, 1.6, sw=J['tail_sw'] * 1.5, curl=-.7, n=9)
    for i in (3, 5, 7): sc.sphere('lista', pts[i], 1.55 - i * .06)
    sc.sphere('pelo2', pts[-1], 1.25)
@pet('pet_raposa', {'pelo': '#ee7a28', 'pelo2': '#fff4e2', 'meia': '#42241e', 'iris': '#ffc23a', 'folha': '#6ab84a'}, quad=dict(QP, L=11, w=2.6, hs=8.8, leg=7.6, bw=2.7, bh=4.2, lr=1.3, neck_up=6.4, neck_fw=5.2), ext=(29, 34), eq=dict(r=5.0))
def _(sc, J):
    qbody(sc, J, 'pelo', belly='pelo2')
    for k in ('FR', 'FL', 'BR', 'BL'): sc.cone('meia', L_(J['knee' + k], J['foot' + k], .1), J['foot' + k], 1.45, 1.3); sc.ell('meia', J['foot' + k] + v(0, -.2, .8), (1.6, 1.1, 2.0))
    c = cabeca(sc, J, 'pelo', 5.0, (2.0, 1.4, 3.2), 'pelo2', 'nariz', (6.2, 2.5, .28, .1), 'pelo', 'pelo2', (.50, .14, .80, .30), 'pelo2')
    for s in (-1, 1): sc.sphere('meia', c + v(s * 4.7, 8.6, -1.4), 1.05)
    for i in range(7): a = (i - 3) * .42; sc.pcone('pelo2', J['shoulder'] + v(math.sin(a) * 3.0, 2.8, 3.6), J['shoulder'] + v(math.sin(a) * 3.6, -2.8, 6.0), 1.5, .2, k=.5)
    for s, sw in ((-1, -.55), (1, .55)):   # duas caudas cheias
        p = curva(sc, 'pelo', [J['tailb'], J['tailb'] + v(s * 1.6, 3.4, -4.4), J['tailb'] + v(s * 5 + J['tail_sw'] * 4, 10, -6.4), J['tailb'] + v(s * 7 + J['tail_sw'] * 7, 16, -3.6)], 1.7, 3.0, 12); sc.pcone('pelo2', p[-1], p[-1] + v(s * 1.6, 5.4, 2.0), 3.0, .3, k=.6)
@pet('pet_urso', {'pelo': '#a56e40', 'pelo2': '#ecd0a4', 'iris': '#6a3c18', 'pano': '#c23a34', 'pano2': '#f4d060'}, quad=dict(QP, L=10, w=3.6, hs=9, leg=6.6, bw=4.0, bh=6.0, lr=2.2, neck_up=6.0, neck_fw=5.8, footr=1.6), ext=(28, 34), eq=dict(r=6.0))
def _(sc, J):
    qbody(sc, J, 'pelo', belly='pelo2')
    for k in ('FR', 'FL', 'BR', 'BL'):
        for i in (-1, 0, 1): sc.sphere('garra', J['foot' + k] + v(i * 1.1, -.4, 2.8), .5)
    c = cabeca(sc, J, 'pelo', 6.0, (2.9, 2.2, 2.0), 'pelo2', 'nariz', None, None, None, (.46, .16, .84, .22), None)
    for s in (-1, 1): sc.sphere('pelo', c + v(s * 4.6, 5.0, -.6), 2.3, k=.5); sc.sphere('pelo2', c + v(s * 4.6, 5.0, .9), 1.4); sc.ell('pelo2', c + v(s * 2.4, 3.6, 4.6), (1.2, .6, .6))
    sc.torus('pano', J['headc'] + v(0, -5.0, -1.4), 4.8, 1.5, M=rot_x(R(20))); sc.cone('pano', J['headc'] + v(3, -6, 3), J['headc'] + v(4.4, -12, 4.6), 1.5, 2.0); sc.cone('pano2', J['headc'] + v(4.1, -10.6, 4.3), J['headc'] + v(4.3, -11.4, 4.5), 2.05, 2.1)
    sc.sphere('pelo', J['tailb'] + v(0, 1, -1.4), 2.2)
@pet('pet_fada', {'pele': '#fbdcc6', 'cab': '#7fd8ff', 'cab2': '#c4f0ff', 'vest': '#ff86c4', 'vest2': '#ffd0ec', 'g_asa': '#c9f1ff', 'g_asa2': '#f4d8ff', 'g_po': '#fff2a0', 'iris': '#3a7ae0', 'bota': '#a04a90'}, kind='float', fly=13, ext=(28, 40), eq=dict(fada=1))
def _(sc, J):
    P = J['P']; t = P['f'] * 1.25; c = v(0, 7, 0); atk = P['anim'] == 'atk'; k = math.sin(P['t'] * 3.14) if atk else 0
    for i in range(10): a = i / 10 * 6.283; sc.cone('vest' if i % 2 else 'vest2', c + v(math.sin(a) * 1.4, 4, math.cos(a) * 1.2), c + v(math.sin(a) * 5.4, -1.8 + (i % 2) * .8, math.cos(a) * 4.6), 1.2, 1.8, k=.7)
    sc.ell('vest', c + v(0, 5.4, 0), (2.5, 2.8, 2.0), k=.6); sc.torus('gold', c + v(0, 3.7, 0), 2.1, .5)
    for s in (-1, 1): sc.cone('pele', c + v(s * 1.3, -1, 0), c + v(s * 1.6, -5.4, -.6 + math.sin(t + s) * .8), 1.0, .8); sc.ell('bota', c + v(s * 1.6, -6.2, 0 + math.sin(t + s) * .8), (1.0, 1.4, 1.5)); sc.cone('pele', c + v(s * 2.2, 6.6, .2), c + v(s * (4.8 + k), 4.6 + 4 * k, 2.2 + k * 2), .85, .7); sc.sphere('pele', c + v(s * (4.8 + k), 4.6 + 4 * k, 2.2 + k * 2), .95)
    h = c + v(0, 12.2, .4); sc.ell('pele', h, (4.7, 4.5, 4.4), k=.6); olhos(sc, h, 2.1, -.5, 3.7, 1.35); sc.ell('vest', h + v(0, -2.5, 4.2), (.7, .35, .3))
    sc.ell('cab', h + v(0, 1.3, -1.0), (5.3, 4.8, 4.8), k=.6); sc.box('cab', h + v(0, -2.4, 5.4), (3.7, 3.4, 3.4), rr=1.4, sub=1)
    for i in range(5): x = (i - 2) * 1.5; sc.pcone('cab2' if i == 2 else 'cab', h + v(x * .5, 4.6, 2.6), h + v(x * 1.5, 1.2 + abs(i - 2) * -.7, 4.8), 1.5, .3, k=.5)
    for s in (-1, 1): curva(sc, 'cab', [h + v(s * 4.4, 1, -1), h + v(s * 7.4, 0, -2), h + v(s * 7.0, -6, -2.4), h + v(s * 8.4, -10 + math.sin(t) * 1, -2)], 2.0, .5, 9)
    for i in range(5): a = R(-50 + i * 25); sc.pcone('gold', h + v(math.sin(a) * 4.2, 4.6, math.cos(a) * 3.4 - .6), h + v(math.sin(a) * 4.8, 7.6 - abs(i - 2) * .6, math.cos(a) * 3.6 - .6), .8, .1)
    f = math.sin(t * 2) * .42
    for s in (-1, 1):
        for q, (ang, L, w) in enumerate(((46, 15, 4.6), (4, 12.5, 4.0), (-34, 9.5, 3.0))):
            d = nrm(rot_y(R(s * 34 * f)) @ v(s * math.cos(R(ang)), math.sin(R(ang)), -.42)); b = c + v(s * 1.2, 6, -2); A = look_axis(d); sc.ell('g_asa' if q != 1 else 'g_asa2', b + d * L * .55, (w, L * .52, .5), M=A); sc.cone('g_asa2' if q != 1 else 'g_asa', b, b + d * L * .9, .4, .2)
    for i in range(6): a = i * 1.05 + t; sc.sphere('g_po', c + v(math.cos(a) * 9, 3 + math.sin(a * 2 + t) * 6, math.sin(a) * 5), .62)
    if J.get('ar'):
        sc.ell('ar_placa', c + v(0, 5.8, .3), (2.9, 2.7, 2.4), k=.3); sc.sphere('ar_gema', c + v(0, 6.2, 2.7), .9); sc.torus('ar_friso', c + v(0, 3.6, 0), 2.5, .7)
        for s in (-1, 1): sc.ell('ar_placa', c + v(s * 3.0, 7.4, .2), (1.7, 1.5, 1.7)); sc.pcone('ar_friso', c + v(s * 3.4, 8.2, 0), c + v(s * 5.0, 10.6, -.6), .7, .1); sc.ell('ar_placa', c + v(s * 1.6, -5.2, .2), (1.35, 1.8, 1.6)); sc.pcone('ar_friso', h + v(s * 4.9, 1.6, 0), h + v(s * 7.4, 6.4, -2), 1.1, .1)
        sc.torus('ar_friso', h + v(0, 2.4, -.4), 5.0, .7, M=rot_x(R(-14))); sc.sphere('ar_gema', h + v(0, 1.6, 4.8), .95)
    if J.get('wp'):
        m = c + v(-(4.8 + k), 4.6 + 4 * k, 2.2 + k * 2); d = nrm(v(-.25, 1, .25 + k * .6)); sc.cone('wp_cabo', m - d * 7, m + d * 9, .62, .55); sc.torus('wp_cabo', m + d * 11.4, 2.2, .55, M=look_axis(v(0, 0, 1))); sc.sphere('wp_gema', m + d * 11.4, 1.5)
        for i in range(5): a = i * 1.2566 + 1.57; sc.pcone('wp_lam', m + d * 11.4 + v(math.cos(a) * 2.2, math.sin(a) * 2.2, 0), m + d * 11.4 + v(math.cos(a) * 5.0, math.sin(a) * 5.0, 0), .85, .05)
@pet('pet_pegaso', {'pelo': '#f4f4fc', 'pelo2': '#cdd6f2', 'crina': '#5fa8ff', 'crina2': '#b18cff', 'nariz': '#b89ab0', 'iris': '#4a6ae0', 'casco': GOLD, 'pena': '#ffffff', 'pena2': '#d4e2ff', 'g_chi': '#ffe27a'}, quad=dict(QP, L=13, w=2.8, hs=12, leg=10.6, bw=2.9, bh=4.8, lr=1.35, neck_up=10.4, neck_fw=6.6, pawg='casco'), ext=(33, 44), eq=dict(r=4.4))
def _(sc, J):
    qbody(sc, J, 'pelo', belly='pelo2'); sc.cone('pelo', J['shoulder'] + v(0, 1, 0), J['headc'] + v(0, -1.4, -1), 3.9, 2.8, k=1); c = cabeca(sc, J, 'pelo', 4.4, (2.2, 2.0, 3.4), 'pelo2', 'nariz', (3.2, 1.3, .15, .1), None, 'nariz', (.56, .16, .70, .30))
    curva(sc, 'g_chi', [c + v(0, 4, 2.4), c + v(0, 8, 4.4), c + v(0, 12.6, 6.4)], 1.1, .15, 8)
    f = math.sin(J['P']['f'] * 1.2); base = J['shoulder']
    for i in range(8): t = i / 7; p = L_(c + v(0, 4.4, -1.4), base + v(0, 4.6, -3.0), t); s = 1 if i % 2 else -1; sc.pcone('crina' if i % 3 else 'crina2', p, p + v(s * 3.4, -4.6 + f * .5, -3.4), 2.3, .3, k=.8)
    sc.pcone('crina', c + v(0, 4.6, 1.6), c + v(-1.6, .8, 4.8), 1.5, .2)
    for i in range(5): a = (i - 2) * .30; curva(sc, 'crina' if i % 2 else 'crina2', [J['tailb'], J['tailb'] + v(a * 3, 2, -4), J['tailb'] + v(a * 7 + J['tail_sw'] * 3, -4, -7), J['tailb'] + v(a * 9 + J['tail_sw'] * 5, -10, -6)], 1.6, .4, 10)
    for s in (-1, 1):
        b = base + v(s * 3.4, 3.8, -2.4); rot = rot_z(R(s * (-26 * f)))
        for q, (n, L, z) in enumerate(((7, 17, 0), (6, 11, 1.0), (4, 6.5, 1.8))):
            for i in range(n): a = R(64 - i * (92 / n)); d = rot @ nrm(v(s * math.cos(a), math.sin(a), -.42)); l = L * (1 - .05 * i); sc.ell(('pena', 'pena2', 'pena')[q] if i % 2 else ('pena2', 'pena', 'pena2')[q], b + d * l * .5 + v(0, 0, z), (1.5, l * .5, .7), M=look_axis(d), k=.2)
@pet('pet_dragao', {'pele': '#e8502a', 'pele2': '#ffd489', 'chi': '#fff0cc', 'mem': '#ffa03a', 'esp': '#8a1f2c', 'iris': '#ffd23a', 'nariz': '#6a1a14', 'g_fogo': '#ffb03a'}, quad=dict(QP, L=11, w=3.0, hs=8.8, leg=6.8, bw=3.5, bh=5.2, lr=1.9, neck_up=8.0, neck_fw=5.8, footr=1.4), ext=(33, 39), eq=dict(r=5.6))
def _(sc, J):
    qbody(sc, J, 'pele', belly='pele2'); sc.cone('pele', J['shoulder'], J['headc'], 3.9, 3.2, k=1); m = J['shoulder']
    for i in range(4): sc.ell('pele2', m + v(0, 3.4 - i * 2.1, 4.8 + i * .2), (2.7, 1.15, 1.1), k=.2)
    c = cabeca(sc, J, 'pele', 5.6, (3.1, 2.2, 3.0), 'pele', 'nariz', None, None, None, (.52, .18, .80, .33)); sc.ell('pele2', c + v(0, -3.4, 5.2), (2.5, 1.0, 2.4))
    for s in (-1, 1):
        curva(sc, 'chi', [c + v(s * 2.8, 4.4, -1.4), c + v(s * 5, 8, -4), c + v(s * 4.6, 11.8, -5.6)], 1.5, .2, 8); sc.pcone('esp', c + v(s * 5.0, .4, -1.6), c + v(s * 9.6, 2.6, -3.8), 1.8, .1); sc.pcone('esp', c + v(s * 4.6, -2, -1.6), c + v(s * 8, -2.6, -3.6), 1.3, .1); sc.pcone('garra', c + v(s * 1.5, -2.6, 7.2), c + v(s * 1.6, -4.4, 7.3), .55, .06)
    for i in range(3): sc.pcone('esp', c + v(0, 5 - i * 1.6, -1 - i * 2.2), c + v(0, 8 - i * 1.8, -3 - i * 2.4), 1.2, .1)
    for i in range(4): sc.pcone('esp', J['hipc'] + v(0, 4.6, 6.4 - i * 3.4), J['hipc'] + v(0, 8.4, 5 - i * 3.6), 1.5, .1)
    f = math.sin(J['P']['f'] * 1.3)
    for s in (-1, 1):
        o = J['shoulder'] + v(s * 3.4, 3.8, -2.6); rot = rot_z(R(s * (-24 * f))); pu = o + rot @ v(s * 8, 10, -3); sc.cone('pele', o, pu, 1.4, 1.0); sc.pcone('chi', pu, pu + rot @ v(0, 3.4, 0), .8, .1); D = [o + rot @ v(*d) for d in ((s * 21, 9, -5), (s * 19, .5, -5), (s * 13, -5, -4.4), (s * 4, -3.4, -3.4))]
        for d in D: sc.cone('pele', pu, d, .8, .35)
        for i in range(3):
            for t in np.linspace(0, 1, 9): q = L_(L_(D[i], D[i + 1], t), pu, .24 * math.sin(math.pi * t)); sc.cone('mem', pu, q, .5, .6, k=.5)
    p = tail(sc, J, 'pele', J['tailb'], v(0, -.2, -1), 14, 2.7, sw=J['tail_sw'], curl=.35, n=9); sc.pcone('esp', p[-1], p[-1] + nrm(p[-1] - p[-3]) * 4.4, 2.2, .1)
    if J['P']['anim'] == 'atk' and J['P']['t'] > .2:
        for i in range(4): sc.sphere('g_fogo', c + v(0, -1.6, 9 + i * 3), 1.3 + i * .6)
@pet('pet_rena', {'pelo': '#a86c40', 'pelo2': '#f6e6cf', 'iris': '#5a3416', 'galho': '#efdcae', 'casco': '#3c2a22', 'pano': '#c8202e', 'pano2': '#f6f2ea', 'verde': '#2e8a46', 'g_nariz': '#ff3b30', 'nariz': '#3a2220'}, quad=dict(QP, L=12, w=2.7, hs=11, leg=10, bw=2.9, bh=4.7, lr=1.35, neck_up=9.4, neck_fw=6.0, pawg='casco'), ext=(30, 46), eq=dict(r=4.6))
def _(sc, J):
    qbody(sc, J, 'pelo', belly='pelo2'); sc.cone('pelo', J['shoulder'] + v(0, .6, 0), J['headc'] + v(0, -1.2, -1), 3.7, 2.7, k=1); c = cabeca(sc, J, 'pelo', 4.6, (2.3, 1.9, 2.9), 'pelo2', 'nariz', None, None, None, (.54, .14, .74, .31)); sc.sphere('g_nariz', c + v(0, -.5, 6.6), 1.5)
    for s in (-1, 1):
        sc.cone('pelo', c + v(s * 3.6, 2, -.8), c + v(s * 8, 3, -1.6), 1.4, .5); a = curva(sc, 'galho', [c + v(s * 1.8, 4, -1), c + v(s * 4.4, 8, -2.6), c + v(s * 7.4, 12, -2), c + v(s * 7.4, 17, -.6)], 1.0, .4, 12)
        for q, d in ((4, (s * -2.0, 5.0, 2.4)), (7, (s * 4.4, 2.6, 1)), (9, (s * -2.4, 3.6, 1.4))): sc.cone('galho', a[q], a[q] + v(*d), .7, .3)
    for i, p in enumerate(((3.4, 3, -3), (-3.2, 3.4, 0), (2.6, 4.2, 3), (-2.4, 4, -5))): sc.sphere('pelo2', (J['shoulder'] + J['hipc']) / 2 + v(*p), 1.0)
    n = L_(J['shoulder'], J['headc'], .38); sc.torus('pano', n + v(0, 0, 0), 3.7, 1.5, M=rot_x(R(28))); sc.torus('pano2', n + v(0, 1.2, .3), 3.6, .7, M=rot_x(R(28))); sc.sphere('gold', n + v(0, -2.6, 4.4), 1.6); sc.pcone('verde', n + v(-1.4, -1.4, 4.2), n + v(-4.2, -.6, 4.4), 1.1, .1); sc.pcone('verde', n + v(1.4, -1.4, 4.2), n + v(4.2, -.6, 4.4), 1.1, .1)
    tail(sc, J, 'pelo2', J['tailb'], v(0, .8, -1), 4, 1.7)
# ------------------------------------------------------------------ folhas
def quadro(m, eq, anim, f, d, que):
    """desenha tudo junto (o pet tapa o equipamento onde deve) e devolve só a parte pedida"""
    J = m.joints(anim, f); sc = Scene(); J['ar'] = que == 'ar'; J['wp'] = que == 'wp'; m.build(sc, J)
    if que and not eq.get('fada'): veste(sc, J, eq.get('r')) if que == 'ar' else arma(sc, J)
    if anim == 'die': die_tf(sc, f / (DIE - 1), m.kind, m.ext[1])
    sc.transform(rot_y(R(DIRS[d])));
    if m.fly: sc.transform(I3, t=v(0, m.fly * (1 - f / (DIE - 1) if anim == 'die' else 1), 0))
    fw = m.frame_size(); ns = m.ns; buf, nm = sc.render(W=fw * 2, H=fw * 2, S=2 * ns, OX=fw / (2 * ns), OY=(fw - 4 * ns) / ns)
    pr = [i for i, n in enumerate(nm) if n.startswith(('g_', 'olho', 'iris', 'pupila', 'brilho', 'wp_', 'nariz', 'ar_gema', 'ar_friso', 'gold'))]; g, dep, n = core.reduce2(buf, pr)
    want = {x for x in nm if x.startswith(que + '_')} if que else set(nm); return core.paint(g, dep, n, nm, m.mats, want)
def folha(nome, que=''):
    m, eq = PETS[nome]; fw = m.frame_size(); im = Image.new('RGBA', (7 * fw, 9 * fw)); L = []
    for d, row, mr in (('up', 0, None), ('down', 2, None), ('right', 3, 1)):
        L += [('walk', f, d, row, f, mr) for f in range(WALK + 1)] + [('atk', f, d, 4 + row, f, None if mr is None else 4 + mr) for f in range(ATK)]
    L += [('die', f, 'down', 8, f, None) for f in range(DIE)]
    for a, f, d, row, col, mr in L:
        p = Image.fromarray(quadro(m, eq, a, f, d, que), 'RGBA'); im.paste(p, (col * fw, row * fw))
        if mr is not None: im.paste(p.transpose(Image.FLIP_LEFT_RIGHT), (col * fw, mr * fw))
    bb = im.crop((0, 2 * fw, fw, 3 * fw)).getbbox() or (0, 0, fw, fw); return im, {'fw': fw, 'ns': m.ns, 'foot': round(4 * m.ns), 'h': fw - bb[1] - round(4 * m.ns), 'walk': WALK, 'atk': ATK, 'die': DIE, 'fly': 1 if m.fly else 0}
def previa(out):
    ims = []
    for n in PETS:
        m, eq = PETS[n]; a = [Image.fromarray(quadro(m, eq, 'walk', 0, d, ''), 'RGBA') for d in ('down', 'right')]; b = a[0].copy()
        for q in ('ar', 'wp'): b.alpha_composite(Image.fromarray(quadro(m, eq, 'walk', 0, 'down', q), 'RGBA'))
        c = a[1].copy()
        for q in ('ar', 'wp'): c.alpha_composite(Image.fromarray(quadro(m, eq, 'walk', 0, 'right', q), 'RGBA'))
        ims.append((a[0], a[1], b, c))
    W = Image.new('RGB', (7 * 190, 4 * 190), (92, 122, 78))
    for x, L in enumerate(ims):
        for y, i in enumerate(L): i = i.resize((i.width * 2, i.height * 2), 0); W.paste(i, (x * 190 + (190 - i.width) // 2, y * 190 + 186 - i.height), i)
    W.save(out)
if __name__ == '__main__':
    if sys.argv[1] == 'previa': previa(sys.argv[2]); sys.exit()
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); from multiprocessing import Pool
    ns = sys.argv[2].split(',') if len(sys.argv) > 2 else list(PETS); J = [(n, q) for n in ns for q in ('', 'ar', 'wp')]
    def um(a): im, m = folha(*a); im.save(f'{out}/{a[0]}{"_" + a[1] if a[1] else ""}.png'); return a, m
    with Pool(2) as p: M = {a[0]: m for a, m in p.imap(um, J) if not a[1]}
    json.dump(M, open(out + '/meta46.json', 'w')); print(M)
