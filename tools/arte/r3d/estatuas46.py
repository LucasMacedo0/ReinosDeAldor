"""Estátuas grandes das cidades (v46): os modelos 3D dos monstros viram escultura de pedra num pedestal.
uso: python3 estatuas46.py <pasta de saída>   → <nome>_<n|a|p>.png  (n = Nevália com neve, a = Aurora com musgo, p = Porto em arenito)"""
import sys, os, math, numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mons import MONS
from mon3d import *
import core; core.BIN = '/home/claude/arte/r3d/sdf_longe'   # gcc -O3 -march=native -ffast-math -DLONGE=600.f -o sdf_longe sdf_rapido.c -lm
from core import Scene, rot_x, rot_y, rot_z, LIGHT, VIEW, HALF
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/est'
os.makedirs(OUT, exist_ok=True)
# ------------------------------------------------------------------ escultura (1 unidade = 1 pixel do jogo)
def L_(a, b, t): return np.asarray(a, float) * (1 - t) + np.asarray(b, float) * t
def curva(sc, g, pts, r0, r1, n=26, k=1.2):
    """tubo suave que passa pelos pontos (pescoço, cauda, chifre)"""
    P = [np.asarray(p, float) for p in pts]; P = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]; Q = []
    for i in range(1, len(P) - 2):
        for t in np.linspace(0, 1, n // (len(P) - 3), endpoint=False):
            a, b_, c, d = P[i - 1:i + 3]; Q.append(.5 * ((2 * b_) + (c - a) * t + (2 * a - 5 * b_ + 4 * c - d) * t * t + (3 * b_ - a - 3 * c + d) * t ** 3))
    Q.append(P[-2]); m = len(Q) - 1; R_ = lambda i: r0 + (r1 - r0) * i / m
    for i in range(m): sc.cone(g, Q[i], Q[i + 1], R_(i), R_(i + 1), k=k)
    return Q
def asa_couro(sc, om, co, pu, dedos, g='asa', go='osso'):
    """asa de dragão: braço, dedos e membrana recortada entre eles"""
    sc.cone(go, om, co, 4.6, 3.6, k=1); sc.cone(go, co, pu, 3.6, 2.6, k=1); sc.pcone(go, pu, np.asarray(pu, float) + v(0, 9, 3), 2.2, .3)
    D = [np.asarray(d, float) for d in dedos]
    for d in D: q = L_(pu, d, .5) + v(0, 4, 0); sc.cone(go, pu, q, 2.0, 1.5, k=1); sc.cone(go, q, d, 1.5, .5, k=1)
    for i in range(len(D) - 1):
        for t in np.linspace(0, 1, 26):
            f = L_(D[i], D[i + 1], t); f = L_(f, pu, .22 * math.sin(math.pi * t)); mid = L_(pu, f, .5) + v(0, 4 * (1 - .4 * math.sin(math.pi * t)), 0) - v(0, 0, 2.5 * math.sin(math.pi * t))
            sc.cone(g, pu, mid, 1.2, 1.5, k=1.2); sc.cone(g, mid, f, 1.5, 1.2, k=1.2)
def asa_pena(sc, om, s, alt=62, env=54, g='pena', dz=-6):
    """asa de penas em três camadas, aberta para cima"""
    om = np.asarray(om, float); co = om + v(s * env * .34, alt * .55, dz); pu = om + v(s * env * .62, alt * .80, dz * 1.4); sc.cone(g, om, co, 5.4, 4.6, k=1.5); sc.cone(g, co, pu, 4.6, 3.2, k=1.5)
    for cam, (n, comp, larg) in enumerate(((11, 1.0, 3.7), (9, .66, 3.4), (7, .40, 3.1))):
        for i in range(n):
            t = i / (n - 1); base = L_(om, co, min(1, t * 2)) if t < .5 else L_(co, pu, (t - .5) * 2); a = R(-84 + 98 * t); d = nrm(v(s * math.cos(a) * .9, math.sin(a), -.12)); c = comp * (34 + 26 * math.sin(math.pi * min(1, t * .75 + .15)))
            sc.ell(f'{g}{cam}{i % 2}', base + d * c * .5 + v(0, 0, 1.5 + cam * 2.6 + (i % 2) * .7), (larg, c * .55, 1.1), M=look_axis(d), k=.3)
def corpo(sc, g='corpo', larg=1.0, forte=1.0, mD=None, mE=None, cD=None, cE=None, pD=(14, 5, 5), pE=(-14, 5, -2), saia=False):
    """figura heroica de 130 px. D = braço à esquerda da tela. m = mão, c = cotovelo, p = pé"""
    k = 3.2; w = larg; f = forte; S = {}
    sc.ell(g, v(0, 64, 0), (13 * w, 9, 9.5), k=k); sc.ell(g, v(0, 78, .5), (11.5 * w, 12, 8.4), k=k); sc.ell(g, v(0, 97, 0), (17.5 * w, 14, 11.5 * f), k=k); sc.ell(g, v(0, 107, -2.5), (15 * w, 7, 7.5), k=k)
    for s in (-1, 1): sc.ell(g, v(s * 7.6 * w, 99, 7.8 * f), (8.4 * w, 6.8, 4.8), k=1.6)
    for y in (88, 82, 76):
        for s in (-1, 1): sc.ell(g, v(s * 3.6 * w, y, 8.2), (3.5, 2.8, 2.0), k=.9)
    sc.cone(g, v(0, 106, -1), v(0, 118, 1), 7 * f, 6 * f, k=k)
    for s, m, c in ((-1, mD, cD), (1, mE, cE)):
        o = v(s * 20 * w, 104, 0); c = np.asarray(c if c is not None else (s * 28 * w, 82, 2), float); m = np.asarray(m if m is not None else (s * 29 * w, 62, 8), float); S[s] = m
        sc.sphere(g, o, 8.6 * f, k=k); sc.cone(g, o, c, 6.8 * f, 5.2 * f, k=2); sc.ell(g, L_(o, c, .5) + v(0, 0, 2), (6.2 * f, 8, 6.2 * f), k=2); sc.cone(g, c, m, 5.6 * f, 3.8 * f, k=2); sc.ell(g, L_(c, m, .3), (6.2 * f, 7, 6.0 * f), k=2); sc.sphere(g + 'm', m, 4.8 * f, k=1)
    for s, p in ((-1, pE), (1, pD)):
        p = np.asarray(p, float); q = v(s * 7.4 * w, 62, 0); j = L_(q, p, .5) + v(s * 1.5, 3, 5); sc.cone(g, q, j, 9.2 * f, 6.6 * f, k=2.4); sc.cone(g, j, p, 6.4 * f, 4.2 * f, k=2); sc.ell(g, L_(j, p, .3) + v(0, 0, -2.6), (6.2 * f, 9, 6 * f), k=2); sc.ell(g + 'p', p + v(0, -2, 4), (5 * f, 3.6, 8.6 * f), k=1)
    return S
def mdir(d): return look_axis(nrm(np.asarray(d, float)))
def machado(sc, a, b, t=1.0, g='arma'):
    a, b = np.asarray(a, float), np.asarray(b, float); d = nrm(b - a); sc.cone(g, a, b, 1.9, 1.9); sc.sphere(g, a, 3); s = nrm(np.cross(d, v(0, 0, 1))); c = b - d * 9
    for q in (-1, 1):
        for i in np.linspace(-1, 1, 21): p = c + s * q * (15 * t - 3.4 * i * i) + d * i * 15 * t; sc.cone(g + 'l', c + s * q * 2 + d * i * 4, p, 2.4, 1.0, k=1)
    sc.pcone(g, b, b + d * 10, 2.4, .2)
def capa(sc, y0=106, y1=8, l0=15, l1=25, z0=-10, z1=-20, g='capa'):
    for i in np.linspace(-1, 1, 13): sc.cone(g, v(i * l0, y0, z0 + 3 * abs(i)), v(i * l1, y1, z1 + 2.4 * math.cos(i * 11)), 3.2, 3.0 + .8 * math.cos(i * 11), k=1.6)
# --------- figuras
def dragao():
    sc = Scene(); g = 'corpo'; k = 4
    sc.ell(g, v(0, 34, -14), (25, 24, 27), k=k); sc.ell(g, v(0, 54, 0), (21, 24, 20), k=k); sc.ell(g, v(0, 74, 6), (17, 19, 15), k=k)   # sentado, peito erguido
    for s in (-1, 1):
        sc.ell(g, v(s * 25, 26, -10), (13, 21, 20), k=3); sc.cone(g, v(s * 28, 18, 0), v(s * 29, 6, 16), 9, 6, k=2); sc.ell(g, v(s * 29, 4, 23), (8, 4.6, 11), k=2)
        for i in (-1, 0, 1): sc.pcone('garra', v(s * 29 + i * 5, 4, 31), v(s * 29 + i * 6, 1.5, 39), 2.4, .3)
        sc.cone(g, v(s * 15, 72, 8), v(s * 21, 46, 19), 9, 7, k=3); sc.cone(g, v(s * 21, 46, 19), v(s * 15, 12, 24), 6.6, 5, k=2); sc.ell(g, v(s * 15, 6, 29), (6.6, 4.4, 8.6), k=2)
        for i in (-1, 0, 1): sc.pcone('garra', v(s * 15 + i * 4, 5, 35), v(s * 15 + i * 4.6, 2, 42), 2, .3)
    for i in range(9): t = i / 8; sc.ell('placa_', v(0, 26 + 64 * t, 14 + 11 * math.sin(math.pi * (t * .8 + .1)) - 1.5 * t), (11.5 - 3.6 * abs(t - .3) * 2, 4.6, 4.4), k=.4)
    pes = curva(sc, g, [(0, 84, 6), (4, 108, 14), (3, 130, 6), (-4, 148, 8), (-10, 152, 24)], 14, 7.6, 30, k=3)
    h = v(-14, 151, 31); sc.ell(g, h, (10, 9, 11.5), M=rot_y(R(-22)), k=3); D = rot_y(R(-22))
    J = lambda x, y, z: h + D @ v(x, y, z)
    sc.cone(g, J(0, 0, 6), J(0, -2.6, 25), 8, 5, k=2.6); sc.cone('mandib', J(0, -8, 4), J(0, -13, 21), 5.4, 3.2, k=1.4); sc.ell('boca', J(0, -7.4, 15), (4.6, 2.6, 9), M=D)
    for s in (-1, 1):
        sc.ell(g, J(s * 5.6, 5.4, 6), (3.4, 2.6, 5.4), M=D, k=1); sc.sphere('olho', J(s * 6.6, 2.8, 8.6), 2.1); sc.sphere(g, J(s * 2.8, 1.4, 26), 2.2, k=1)
        curva(sc, 'chifre', [J(s * 5, 6, -4), J(s * 11, 14, -13), J(s * 13, 26, -20), J(s * 9, 38, -22)], 4, .5, 12, k=.6); sc.pcone('chifre', J(s * 9, 0, -4), J(s * 18, 3, -12), 3, .3); sc.pcone('chifre', J(s * 7, -7, -2), J(s * 13, -11, -9), 2.4, .3)
        for q in range(4): sc.pcone('dente', J(s * (3.8 - q * .3), -4.4, 22 - q * 4.4), J(s * (3.9 - q * .3), -8.4, 22 - q * 4.4), 1.2, .1); sc.pcone('dente', J(s * 3, -11, 18 - q * 4), J(s * 3.2, -7.4, 18 - q * 4), 1, .1)
    for i in range(2, len(pes) - 3, 3): sc.pcone('espinho', pes[i] + v(0, 3, -7), pes[i] + v(0, 12, -17), 3.4, .3)
    for i in range(4): sc.pcone('espinho', v(0, 78 - i * 14, -10 - i * 8), v(0, 88 - i * 14, -24 - i * 9), 4, .3)
    c = curva(sc, g, [(0, 22, -34), (30, 14, -46), (60, 8, -26), (58, 5, 12), (40, 5, 40), (12, 5, 50)], 12, 2.4, 34, k=3); sc.pcone('espinho', c[-1], c[-1] + v(-13, 4, 3), 5, .3)
    for s in (-1, 1): asa_couro(sc, v(s * 14, 84, -8), v(s * 40, 122, -20), v(s * 62, 152, -18), [(s * 116, 140, -22), (s * 112, 98, -20), (s * 90, 62, -18), (s * 58, 48, -16), (s * 20, 60, -14)])
    return sc
def orc():
    sc = Scene(); S = corpo(sc, larg=1.28, forte=1.24, mD=(-15, 78, 26), cD=(-35, 84, 9), mE=(15, 90, 26), cE=(37, 88, 10), pD=(19, 5, 5), pE=(-19, 5, 0)); h = v(0, 121, 10); g = 'corpo'
    sc.ell(g, h, (11, 11.4, 11.4), k=2); sc.ell(g, h + v(0, -6, 4.6), (10.6, 7, 8.4), k=2); sc.ell(g, h + v(0, 4, 8.4), (9.4, 2.8, 3.4), k=1); sc.ell(g, h + v(0, -.6, 11.4), (3.4, 2.8, 3), k=1)
    for s in (-1, 1):
        sc.sphere('olho', h + v(s * 4.4, 1.4, 10), 1.7); curva(sc, 'dente', [h + v(s * 5, -7, 11), h + v(s * 6.6, -1.6, 13.6), h + v(s * 5.8, 4, 13)], 2.2, .4, 6, k=.5); sc.pcone(g, h + v(s * 9.4, 1, 0), h + v(s * 24, 8, -5), 4, .4, k=1)
        sc.ell('armad', v(s * 27, 108, 0), (13, 9, 13), M=rot_z(R(-s * 20)), k=.6)
        for q in (-6, 1, 8): sc.pcone('espinho', v(s * 29 + q * s * .4, 115, q), v(s * 36 + q * s * .5, 127, q * 1.3), 3, .3)
        sc.cyl('armad', S[s] * .86 + v(s * 4, 8, 0), 7.4, 5, M=mdir(S[s] - v(s * 36, 86, 9)), rr=1)
    curva(sc, 'cabelo', [h + v(0, 8, -3), h + v(0, 13, -13), h + v(5, 4, -20), h + v(8, -10, -19)], 5, 1.8, 12, k=1)
    sc.torus('armad', v(0, 68, 0), 16.6, 3, k=.6); sc.sphere('armad', v(0, 68, 14), 6.4); sc.box('tanga', v(0, 50, 11), (8.6, 17, 1.8), rr=1, k=.6); sc.cone('armad', v(-21, 112, 7), v(17, 76, 13), 2.6, 2.6)
    for s in (-1, 1): sc.box('tanga', v(s * 16, 55, 3), (6.6, 11, 9), rr=2, k=.6); sc.cyl('armad', v(s * 18.6, 16, 3), 8.4, 9, rr=2)
    machado(sc, (-28, 48, 30), (33, 134, 24), 1.45); return sc
def minotauro():
    sc = Scene(); corpo(sc, larg=1.24, forte=1.2, mD=(-6, 62, 30), cD=(-34, 80, 12), mE=(6, 70, 30), cE=(34, 82, 12), pD=(19, 5, 3), pE=(-19, 5, 3)); h = v(0, 124, 8); g = 'corpo'
    sc.ell(g, h, (11, 11, 11.5), k=2); sc.cone(g, h + v(0, -2, 7), h + v(0, -8, 20), 8.4, 6.6, k=2.4); sc.ell(g, v(0, 113, -8), (17, 12, 10), k=4); sc.torus('metal', h + v(0, -12.6, 23.4), 3.8, 1.1, M=rot_x(R(80)))
    for s in (-1, 1):
        curva(sc, 'chifre', [h + v(s * 8, 5, 0), h + v(s * 22, 8, 0), h + v(s * 33, 17, 5), h + v(s * 33, 32, 10)], 5, .6, 14, k=.6); sc.pcone(g, h + v(s * 9, 0, -2), h + v(s * 22, -5, -4), 4, .5, k=1); sc.sphere('olho', h + v(s * 6.4, 1.6, 9), 1.9); sc.sphere('boca', h + v(s * 3, -8, 25.6), 1.6)
        sc.ell('armad', v(s * 26, 109, 0), (12, 8, 12), M=rot_z(R(-s * 18)), k=.6); sc.cyl('armad', v(s * 21, 73, 21), 6.6, 5, M=mdir((s * 28, 14, -20)), rr=1)
        for i in range(5): a = i * 1.2; sc.ell('pelo', v(s * 18 + math.sin(a) * 4, 14 - i, 3 + math.cos(a) * 5), (5, 9, 5), k=1.4)
    sc.torus('armad', v(0, 67, 0), 16.4, 3, k=.6); sc.box('tanga', v(0, 48, 11), (8.6, 18, 1.8), rr=1, k=.6)
    for s in (-1, 1): sc.box('tanga', v(s * 15, 54, 4), (6.8, 12, 9), rr=2, k=.6)
    sc.cone('arma', v(0, 12, 33), v(0, 84, 31), 2.6, 2.6); sc.box('armal', v(0, 14, 33), (19, 11, 10), rr=2); sc.sphere('arma', v(0, 87, 31), 4)
    for s in (-1, 1): sc.box('arma', v(s * 16, 14, 33), (2, 12.4, 11.4), rr=.6)
    return sc
def cavaleiro():
    sc = Scene(); corpo(sc, g='armad', larg=1.04, forte=1.08, mD=(-4, 78, 24), cD=(-27, 86, 8), mE=(4, 82, 24), cE=(27, 88, 8), pD=(14, 5, 5), pE=(-14, 5, 2)); h = v(0, 124, 3)
    sc.ell('elmo', h, (9.6, 12, 10.6), k=1); sc.box('elmo', h + v(0, -5, 1.6), (8, 6, 8), rr=3, k=1); sc.box('boca', h + v(0, .6, 10.4), (7, 1.1, 1.6), rr=.3); sc.box('elmo', h + v(0, -5, 10.6), (1, 6, 1.4), rr=.4); sc.ell('elmo', h + v(0, 6, 2), (1.6, 9.4, 11), k=.6)
    [curva(sc, 'pluma', [h + v(0, 12, 4 - i * 3), h + v(i * .8, 26 - i * 2, 1 - i * 5), h + v(4 + i, 24 - i * 5, -12 - i * 4), h + v(9 + i, 6 - i * 3, -18 - i * 2)], 3.6, 1.6, 12, k=1) for i in range(3)]
    for s in (-1, 1):
        for q in range(3): sc.ell('placa_', v(s * (21 + q * 2.4), 109 - q * 5.4, 0), (11.6 - q, 5.2, 11.8 - q), M=rot_z(R(-s * 24)), k=.4)
        sc.ell('placa_', v(s * 11.4, 36, 9), (6.6, 6.8, 5), k=.5); sc.sphere('placa_', v(s * 27, 87, 7), 6)
        for q in range(3): sc.box('placa_', v(s * (10 + q * 1.6), 58 - q * 6, 4 + q), (8.6, 4, 10), rr=2, k=.4)
    sc.ell('placa_', v(0, 98, 4), (17.6, 13, 10.4), k=.5); sc.torus('metal', v(0, 68, 0), 13.6, 2.4, k=.5); sc.box('tanga', v(0, 46, 11), (6.6, 19, 1.4), rr=.8, k=.5); capa(sc)
    sc.box('armal', v(0, 40, 27), (4.4, 37, 1.3), rr=.5); sc.box('metal', v(0, 40, 28.3), (1, 33, .8), rr=.3); sc.box('metal', v(0, 74.5, 26), (15, 2.4, 2.8), rr=1); sc.sphere('metal', v(0, 92, 24), 4); sc.cone('arma', v(0, 74, 25), v(0, 92, 24), 2, 2); return sc
def anjo():
    sc = Scene(); corpo(sc, larg=.84, forte=.80, mD=(-33, 96, 13), cD=(-27, 86, 6), mE=(20, 72, 17), cE=(23, 86, 3), pD=(7, 5, 3), pE=(-7, 5, 1)); h = v(0, 125, 3); g = 'corpo'
    sc.ell(g, h, (8, 9.8, 9), k=1.5); sc.ell(g, h + v(0, -.8, 9), (1.4, 2, 1.8), k=.6)
    for s in (-1, 1): sc.ell('olho', h + v(s * 3.2, 1, 8), (1.6, .8, .8))
    for i in range(12): a = R(78 + i * 18.5); d = v(math.sin(a), 0, math.cos(a)); curva(sc, 'cabelo', [h + v(0, 9, -1), h + d * 9 + v(0, 3, 0), h + d * 11 + v(0, -12, -1), h + d * 12 + v(math.sin(i) * 3, -26, -4)], 3.2, 1.6, 9, k=1)
    for i in range(7): a = R(-54 + i * 18); sc.pcone('metal', h + v(math.sin(a) * 9, 7, math.cos(a) * 9), h + v(math.sin(a) * 11, 15 - abs(i - 3), math.cos(a) * 10), 1.8, .2)
    for i in range(20): a = i / 20 * 2 * math.pi; r = 14 + 2.2 * math.cos(i * 3.1); sc.cone('veste', v(math.sin(a) * 9.6, 72, math.cos(a) * 8), v(math.sin(a) * r * 1.35, 3, math.cos(a) * r * 1.15), 3.4, 4.4, k=1.6)
    sc.ell('placa_', v(0, 96, 2), (14.6, 12, 9.6), k=.6); sc.torus('metal', v(0, 74, 0), 10.6, 2, k=.4); sc.sphere('metal', v(0, 74, 10), 3)
    for s in (-1, 1): sc.ell('placa_', v(s * 16.4, 106, 0), (8, 5.4, 8), M=rot_z(R(-s * 22)), k=.5); asa_pena(sc, v(s * 9, 100, -10), s, 58, 58)
    sc.cone('arma', v(-37, 4, 14), v(-33, 158, 13), 1.7, 1.7); sc.pcone('armal', v(-33, 156, 13), v(-32.6, 178, 13), 5, .2); sc.box('metal', v(-33, 156, 13), (8, 1.6, 1.8), rr=.5)
    sc.cyl('armal', v(23, 70, 23), 16, 2, M=rot_x(R(82)) @ rot_z(R(-8)), rr=1); sc.cyl('metal', v(23.4, 70, 25), 5, 2.4, M=rot_x(R(82)), rr=1); sc.torus('metal', v(23, 70, 24.4), 15, 1.4, M=rot_x(R(-8))); return sc
def lobo():
    sc = Scene(); g = 'corpo'; k = 4   # sentado, uivando
    sc.ell(g, v(0, 24, -20), (19, 22, 22), k=k); sc.ell(g, v(0, 46, -5), (16.5, 24, 17), M=rot_x(R(-24)), k=k); sc.ell(g, v(0, 66, 6), (17, 18, 15), k=k)
    for s in (-1, 1):
        sc.ell(g, v(s * 17, 19, -16), (9, 17, 17), k=3); sc.ell(g, v(s * 18, 4.4, 2), (6, 4.4, 12), k=2); sc.cone(g, v(s * 11, 60, 9), v(s * 11, 32, 15), 8, 5.6, k=3); sc.cone(g, v(s * 11, 32, 15), v(s * 11, 6, 15), 5.2, 4.2, k=2); sc.ell(g, v(s * 11, 4, 19), (5.4, 4, 7.6), k=2)
    e = v(0, 88, 10); curva(sc, g, [(0, 66, 4), (0, 82, 7), (0, 98, 9)], 14, 9.6, 8, k=3); h = v(0, 103, 12); up = nrm(v(.18, .86, .52)); A = mdir(up)
    sc.ell(g, h, (9.4, 9, 9.4), k=2); sc.cone(g, h + up * 5, h + up * 23, 6.4, 3.4, k=2); sc.cone('mandib', h + up * 3 + v(0, -5, 6), h + up * 17 + v(0, -7, 8), 4.2, 2.2, k=1); sc.sphere('boca', h + up * 25, 2.4); sc.ell('boca', h + up * 12 + v(0, -2.4, 4), (3, 6, 2.4), M=A)
    for s in (-1, 1): sc.pcone(g, h + v(s * 5.6, 3, -5), h + v(s * 11, 9, -19), 4.6, .5, k=1); sc.sphere('olho', h + v(s * 6, 5, 5.6), 1.6)
    rn = np.random.default_rng(3)
    for i in range(52): a = rn.uniform(-1.9, 1.9); y = rn.uniform(48, 94); r = 15.5 - abs(y - 66) * .16; p = v(math.sin(a) * r, y, 5 + math.cos(a) * r * .86); sc.pcone('pelo', p, p + v(math.sin(a) * 6, -9.4, math.cos(a) * 5), 4, .4, k=.8)
    c = curva(sc, 'pelo', [(4, 12, -38), (24, 8, -40), (36, 7, -20), (33, 6, 3)], 6, 3, 14, k=2); sc.pcone('pelo', c[-1], c[-1] + v(-4, 0, 13), 5, .4); return sc
def grifo():
    sc = Scene(); g = 'corpo'; k = 4
    sc.ell(g, v(0, 26, -20), (19, 23, 24), k=k); sc.ell(g, v(0, 50, -3), (17, 25, 17), M=rot_x(R(-22)), k=k); sc.ell(g, v(0, 72, 7), (17.5, 19, 15), k=k); curva(sc, g, [(0, 78, 6), (0, 96, 10), (0, 110, 12)], 14, 9, 8, k=3)
    for s in (-1, 1):
        sc.ell(g, v(s * 18, 20, -16), (9.6, 18, 18), k=3); sc.ell(g, v(s * 19, 4.6, 3), (6.6, 4.6, 12), k=2); sc.cone(g, v(s * 12, 64, 10), v(s * 12, 34, 17), 8.4, 5.4, k=3); sc.cone('garra', v(s * 12, 34, 17), v(s * 12, 7, 17), 4.6, 3.8, k=2)
        for i in (-1, 0, 1): sc.cone('garra', v(s * 12, 5, 18), v(s * 12 + i * 5, 3, 27), 3, 2.2, k=1); sc.pcone('chifre', v(s * 12 + i * 5, 3.4, 27), v(s * 12 + i * 6, .8, 33), 2, .2)
        asa_pena(sc, v(s * 12, 78, -10), s, 66, 66)
    h = v(0, 115, 15); sc.ell(g, h, (10, 10, 11), k=2); curva(sc, 'bico', [h + v(0, 1, 8), h + v(0, .4, 17), h + v(0, -7, 22)], 6, 1, 8, k=1)
    for s in (-1, 1): sc.sphere('olho', h + v(s * 6.6, 2.4, 7), 2); sc.ell(g, h + v(s * 6, 5.6, 6), (4, 1.8, 4.6), k=.8); sc.pcone(g, h + v(s * 5, 7, -4), h + v(s * 9, 22, -11), 4, .4, k=1)
    rn = np.random.default_rng(5)
    for i in range(60): a = rn.uniform(-2, 2); y = rn.uniform(56, 108); r = 16 - max(0, y - 76) * .20; p = v(math.sin(a) * r, y, 7 + math.cos(a) * r * .82); sc.ell('pelo', p + v(0, -3, 0), (3.2, 6, 1.8), M=rot_y(a), k=.4)
    c = curva(sc, g, [(0, 14, -40), (26, 10, -42), (40, 9, -18), (34, 16, 4)], 4.6, 2.6, 16, k=2); sc.ell('pelo', c[-1] + v(-1, 4, 3), (5, 8, 5), k=1); return sc
def mago():
    sc = Scene(); corpo(sc, larg=.92, forte=.9, mD=(-28, 90, 18), cD=(-28, 82, 4), mE=(27, 98, 22), cE=(28, 84, 5), pD=(8, 5, 3), pE=(-8, 5, 1)); h = v(0, 122, 4); g = 'corpo'
    sc.ell(g, h, (8.6, 10, 9.4), k=1.5); sc.ell(g, h + v(0, -1, 9.6), (1.8, 2.4, 2.4), k=.6)
    for s in (-1, 1): sc.sphere('olho', h + v(s * 3.6, 1.4, 8.2), 1.3); sc.ell('barba', h + v(s * 3.8, 3.8, 8.6), (3.4, 1.2, 1.6), k=.5)
    for i in range(9): x = (i - 4) * 1.9; curva(sc, 'barba', [h + v(x, -5, 7), h + v(x * 1.1, -20, 11), h + v(x * .5, -42 + abs(x) * 2, 12)], 2.6, .9, 8, k=1)
    sc.cyl('chapeu', h + v(0, 8, 0), 19, 1.2, M=rot_x(R(7)), rr=1, k=2); curva(sc, 'chapeu', [h + v(0, 8, 0), h + v(0, 22, -2), h + v(2, 36, -7), h + v(12, 46, -13)], 11.4, 1.2, 16, k=2); sc.torus('metal', h + v(0, 11, 0), 11, 1.6)
    for i in range(24): a = i / 24 * 2 * math.pi; r = 15 + 2.4 * math.cos(i * 2.6); sc.cone('veste', v(math.sin(a) * 11.6, 82, math.cos(a) * 9), v(math.sin(a) * r * 1.45, 3, math.cos(a) * r * 1.2), 3.8, 4.6, k=1.8)
    sc.ell('veste', v(0, 99, 0), (18, 15, 12.4), k=2); sc.torus('metal', v(0, 78, 0), 12.4, 1.8, k=.4)
    for s, c, m in ((-1, (-28, 82, 4), (-28, 90, 18)), (1, (28, 84, 5), (27, 98, 22))): sc.cone('veste', v(s * 19, 104, 0), c, 8, 8.4, k=2); sc.cone('veste', c, L_(c, m, .7), 8, 10, k=2)
    sc.cone('arma', v(-30, 3, 21), v(-27, 142, 17), 2.3, 1.9, k=.6); curva(sc, 'arma', [(-27, 140, 17), (-35, 152, 17), (-28, 164, 17), (-19, 155, 17)], 2.4, 1.2, 12, k=.6); sc.sphere('cristal', v(-27, 153, 18), 5.4)
    for i in range(6): a = i * 1.05; sc.pcone('cristal', v(27, 112, 23), v(27 + math.cos(a) * 9, 116 + math.sin(a) * 9, 23), 2.4, .2)
    sc.sphere('cristal', v(27, 113, 23), 5); capa(sc, 104, 6, 13, 22, -9, -17); return sc
def pedestal(sc, rx, rz, h, red=False):
    """base de três degraus com placa e cantoneiras"""
    B = sc.cyl if red else sc.box
    def d(y, a, b, hh, g='ped'):
        if red: sc.cyl(g, v(0, y, 0), a, hh, rr=.8)
        else: sc.box(g, v(0, y, 0), (a, hh, b), rr=.8)
    d(3, rx + 7, rz + 7, 3); d(7.5, rx + 3.6, rz + 3.6, 2); d(h / 2 + 7, rx, rz, h / 2, 'ped2'); d(h + 7, rx + 3, rz + 3, 2.2); d(h + 10, rx + 1, rz + 1, 1.4)
    z = rz if not red else rx
    sc.box('placa', v(0, h / 2 + 7, z + .5), (rx * .5, h * .28, .8), rr=.4)
    for i in range(3): sc.box('letra', v(0, h / 2 + 7 + (1 - i) * h * .13, z + 1.4), (rx * (.38 - i * .06), .55, .3), rr=.1)
    if not red:
        for s in (-1, 1): sc.cone('ped', v(s * (rx + .4), 10, rz + .4), v(s * (rx + .4), h + 5, rz + .4), 1.5, 1.5)
    return h + 11
def junta(corpo, rx, rz, h, red=False):
    base = Scene(); y = pedestal(base, rx, rz, h, red); g = {i: base.group('c_' + n, k) for i, (n, k) in enumerate(corpo.groups)}
    lo = min(min(p[3][1], p[4][1] if p[0] in (2, 6) else 1e9) - (p[5][1] if p[0] in (1, 3, 5) else p[5][0]) for p in corpo.prims)
    for (t, gi, sb, a, b, r, rr, m) in corpo.prims:
        a2 = (a[0], a[1] - lo + y - .8, a[2]); b2 = (b[0], b[1] - lo + y - .8, b[2]) if t in (2, 6) else b; base.prims.append((t, g[gi], sb, a2, b2, r, rr, m))
    return base
RNG = np.random.default_rng(46)
def ruido(h, w, e):
    a = RNG.random((max(2, int(h / e) + 2), max(2, int(w / e) + 2))).astype(np.float32); return cv2.resize(a, (w, h), interpolation=cv2.INTER_CUBIC)
PED = {'n': ((112, 124, 146), (150, 164, 190)), 'a': ((136, 128, 112), (176, 166, 146)), 'p': ((158, 126, 92), (208, 176, 132))}
def pinta(buf, nomes, tipo, S):
    H, W, _ = buf.shape; hit = buf[..., 0] >= 0; g = buf[..., 0].astype(int); dep = np.where(hit, buf[..., 1], 1e4).astype(np.float32); n = buf[..., 2:5]
    d = np.clip((n * LIGHT).sum(-1), -1, 1); sp = np.clip((n * HALF).sum(-1), 0, 1) ** 18; v_ = .12 + .92 * np.clip(d * .86 + .14, 0, 1) + .12 * np.clip(n[..., 1], 0, 1) + sp * .10
    # oclusão: pontos mais fundos que a vizinhança escurecem
    z = np.where(hit, buf[..., 1], np.nan); zf = np.where(hit, buf[..., 1], np.nanmax(z)).astype(np.float32)
    for r, k in ((S * 1.6, .085), (S * 6, .040)): v_ -= np.clip(zf - cv2.GaussianBlur(zf, (0, 0), r), 0, 5) * k; v_ += np.clip(cv2.GaussianBlur(zf, (0, 0), r) - zf, 0, 3) * k * .35
    gr = ruido(H, W, 3 * S / 2) * .10 + ruido(H, W, 9 * S) * .13 + ruido(H, W, 30 * S) * .14 + RNG.random((H, W)) * .06 - .21; v_ += gr
    veio = np.abs(ruido(H, W, 16 * S) - .5 + (ruido(H, W, 5 * S) - .5) * .35); v_ -= (veio < .012) * .16
    esc, cla = [np.array(c, float) for c in PED[tipo]]; t = np.clip(v_, 0, 1.25)[..., None]
    cor = np.where(t < .55, esc * .38 + (esc - esc * .38) * (t / .55), esc + (cla * 1.13 - esc) * ((t - .55) / .6))
    for i, nm in enumerate(nomes):
        m = g == i
        if nm == 'placa': cor[m] = np.array([128, 92, 44]) * (.45 + v_[m][:, None] * .9)
        elif nm == 'letra': cor[m] = np.array([70, 46, 20]) * (.6 + v_[m][:, None] * .5)
        elif nm in ('c_olho', 'c_boca'): cor[m] = cor[m] * .5
        elif nm.startswith('c_') and any(q in nm for q in ('metal', 'chifre', 'dente', 'espinho', 'armal')): cor[m] = cor[m] * 1.10
        elif nm == 'ped2': cor[m] = cor[m] * .9
    up = n[..., 1] + (ruido(H, W, 5 * S) - .5) * .5
    if tipo == 'n': m = hit & (up > .84); cor[m] = np.array([226, 236, 250]) * np.clip(.62 + v_[m][:, None] * .42, 0, 1.05)
    if tipo == 'a': m = hit & (up > .80) & (ruido(H, W, 13 * S) > .52); cor[m] = np.array([104, 116, 74]) * (.5 + v_[m][:, None] * .7)
    if tipo == 'p': m = hit & (up < -.05) & (ruido(H, W, 12 * S) > .55); cor[m] *= .86
    # contorno escuro
    e = hit & (cv2.erode(hit.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=max(1, int(S / 2))) == 0); cor[e] *= .42
    zb = cv2.dilate(-dep, np.ones((3, 3), np.uint8)); q = hit & (-zb < dep - 5); cor[q & ~e] *= .66
    im = np.dstack([np.clip(cor, 0, 255) * hit[..., None], hit * 255.]).astype(np.float32); return im
def faz(nome, sc, W, H, S=3):
    for tipo in 'nap':
        buf, nm = sc.render(W=W * S, H=H * S, S=S, OX=W / 2, OY=H - 52); im = pinta(buf, nm, tipo, S)
        p = cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA); a = p[..., 3:4]; rgb = np.where(a > 0, p[..., :3] / np.maximum(a / 255, 1e-3), 0)
        a = np.clip((a - 30) * 1.25, 0, 255); o = np.dstack([np.clip(rgb, 0, 255)[..., ::-1], a]).astype(np.uint8)
        ys, xs = np.where(o[..., 3] > 8); o = o[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; cv2.imwrite(f'{OUT}/{nome}_{tipo}.png', o); print(nome, tipo, o.shape, flush=True)
if __name__ == '__main__':
    so = sys.argv[2].split(',') if len(sys.argv) > 2 and sys.argv[2] != 'todos' else None
    gira = lambda sc, a, k=1.0: (sc.transform(rot_y(R(a))), sc.scale(k), sc)[2]; Z = 1.32   # tamanho final no jogo
    P = {
      'dragao': lambda: (junta(gira(dragao(), 14), 46, 40, 20), 300, 300),
      'orc': lambda: (junta(gira(orc(), 10), 28, 23, 24), 200, 250),
      'minotauro': lambda: (junta(gira(minotauro(), -12), 28, 24, 24), 200, 250),
      'cavaleiro': lambda: (junta(gira(cavaleiro(), -12), 24, 22, 26), 180, 250),
      'anjo': lambda: (junta(gira(anjo(), 8), 24, 24, 24, True), 230, 280),
      'lobo': lambda: (junta(gira(lobo(), 34, 1.15), 27, 30, 22), 180, 230),
      'grifo': lambda: (junta(gira(grifo(), 16, 1.05), 28, 32, 22), 240, 270),
      'mago': lambda: (junta(gira(mago(), 10), 23, 23, 24, True), 190, 260),
    }
    for k, f in P.items():
        if not so or k in so: sc, W, H = f(); sc.scale(Z); faz(k, sc, int(W * Z), int(H * Z) + 46)
    # atlas do jogo: python3 estatuas46.py <pasta> todos <pasta do jogo>
    if len(sys.argv) > 3:
        import json; from PIL import Image
        R_ = {}; W = 2048; x = y = lin = 0; at = Image.new('RGBA', (W, 2048))
        for t in 'nap':
            for k in P:
                i = Image.open(f'{OUT}/{k}_{t}.png')
                if x + i.width > W: x = 0; y += lin + 2; lin = 0
                at.paste(i, (x, y)); R_[f'estatua_{k}_{t}'] = [x, y, i.width, i.height]; x += i.width + 2; lin = max(lin, i.height)
        at.crop((0, 0, W, y + lin)).save(sys.argv[3] + '/assets/extra4.webp', quality=88, alpha_quality=90, method=6); json.dump({'rects': R_, 'grupo': {k: 'estatuas' for k in R_}}, open(sys.argv[3] + '/assets/extra4.json', 'w'), separators=(',', ':')); print(at.size, y + lin)
