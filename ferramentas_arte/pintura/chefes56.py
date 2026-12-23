"""Chefes gigantes das quests e do Pesadelo (arte original). 13 quadros de 320×312, 7 por linha: 0-3 parado, 4-5 ergue, 6-7 golpe, 8-9 conjura, 10-11 cura, 12 atordoado
uso: python3 chefes56.py <pasta> [nome] [prev]"""
import sys
from casas import *
W_, H_ = 320, 312
def nrm(a): a = np.asarray(a, float); return a / max(1e-9, np.linalg.norm(a))
def cor(tipo=None, **k):
    PAL.update(k)
    if tipo: TIPO.update({q: tipo for q in k})
def L_(a, b, t): return np.asarray(a, float) * (1 - t) + np.asarray(b, float) * t
def curva(sc, g, pts, r0, r1, n=26, k=1.2, alt=None):
    P = [np.asarray(p, float) for p in pts]; P = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]; Q = []
    for i in range(1, len(P) - 2):
        for t in np.linspace(0, 1, max(2, n // (len(P) - 3)), endpoint=False):
            a, b_, c, d = P[i - 1:i + 3]; Q.append(.5 * ((2 * b_) + (c - a) * t + (2 * a - 5 * b_ + 4 * c - d) * t * t + (3 * b_ - a - 3 * c + d) * t ** 3))
    Q.append(P[-2]); m = len(Q) - 1
    for i in range(m): sc.cone(alt if alt and i % 4 == 0 else g, Q[i], Q[i + 1], r0 + (r1 - r0) * i / m, r0 + (r1 - r0) * (i + 1) / m, k=k)
    return Q
def bloco(sc, g, c, r, rng, n=5):
    sc.ell(g, c, r, k=3)
    for _ in range(n): d = nrm(rng.normal(size=3)); sc.box(g, c + d * np.array(r) * .5, tuple(np.array(r) * rng.uniform(.42, .6)), rr=3, M=rot_y(rng.uniform(0, 3)) @ rot_x(rng.uniform(0, 3)), k=3)
def braco(sc, p, s, o, forca=1, abre=1):
    """cotovelo e mão conforme a pose. o = ombro"""
    d0, d1 = v(s * 14, -40, 12), v(s * 4, -40, 20); e1, h1 = v(s * 24, 32, 2), v(s * -6, 46, 14); e2, h2 = v(s * 6, -40, 40), v(s * -22, -50, 36); e3, h3 = v(s * 42, -4, 14), v(s * 24, 34, 20); e4, h4 = v(s * 20, -34, 26), v(s * -38, 12, 28)
    e, h = d0, d1
    for w, a, b in ((p['ergue'], e1, h1), (p['soco'], e2, h2), (p['abre'], e3, h3), (p['cura'], e4, h4)): e = L_(e, a, w); h = L_(h, b, w)
    E = np.asarray(o, float) + e * forca; return E, E + h * forca
def garras(sc, g, m, s, n=4, t=12, d=None):
    d = nrm(d if d is not None else v(0, -1, .5)); x = nrm(np.cross(d, v(0, .3, 1)))
    for i in range(n): b = m + x * (i - (n - 1) / 2) * t * .42; sc.pcone(g, b, b + d * t + v(0, 0, t * .3), t * .2, .3)
def olhos(sc, c, x, y, z, r=4, g='g_olho2', a=16): [sc.ell(g, c + v(s * x, y, z), (r * 1.4, r * .8, r * .7), M=rot_z(R(-s * a))) for s in (-1, 1)]
def asa_couro(sc, om, co, pu, dedos, g='asa', go='osso'):
    sc.cone(go, om, co, 6.4, 5, k=1); sc.cone(go, co, pu, 5, 3.6, k=1); sc.pcone(go, pu, np.asarray(pu, float) + v(0, 14, 4), 3, .3); D = [np.asarray(d, float) for d in dedos]
    for d in D: q = L_(pu, d, .5) + v(0, 5, 0); sc.cone(go, pu, q, 2.8, 2, k=1); sc.cone(go, q, d, 2, .6, k=1)
    for i in range(len(D) - 1):
        for t in np.linspace(0, 1, 22): f = L_(D[i], D[i + 1], t); f = L_(f, pu, .22 * math.sin(math.pi * t)); mid = L_(pu, f, .5) + v(0, 5 * (1 - .4 * math.sin(math.pi * t)), 0) - v(0, 0, 3 * math.sin(math.pi * t)); sc.cone(g, pu, mid, 1.6, 2.2, k=1.4); sc.cone(g, mid, f, 2.2, 1.6, k=1.4)
def asa_pena(sc, om, s, alt, env, g='pena', dz=-8):
    om = np.asarray(om, float); co = om + v(s * env * .34, alt * .55, dz); pu = om + v(s * env * .62, alt * .80, dz * 1.4); sc.cone(g + '0', om, co, 8, 6.4, k=1.5); sc.cone(g + '0', co, pu, 6.4, 4, k=1.5)
    for cam, (n, comp, larg) in enumerate(((11, 1., 6), (9, .66, 5.4), (7, .4, 5))):
        for i in range(n): t = i / (n - 1); base = L_(om, co, min(1, t * 2)) if t < .5 else L_(co, pu, (t - .5) * 2); a = R(-84 + 98 * t); d = nrm(v(s * math.cos(a) * .9, math.sin(a), -.12)); c = comp * (50 + 40 * math.sin(math.pi * min(1, t * .75 + .15))); sc.ell(f'{g}{(cam + i) % 2}', base + d * c * .5 + v(0, 0, 2 + cam * 4 + (i % 2)), (larg, c * .55, 1.8), M=look_axis(d), k=.4)

# ---------------------------------------------------------------- Pesadelo: Vorgath, o Devorador de Estrelas
def vorgath(sc, p):
    cor('pedra', vg='#3a2c5c', vg2='#2a2046'); cor('metal', vga='#8f7ad8'); cor('reboco', vgo='#cfc2ee'); cor(None, vgm='#5a2a86', vgm2='#7a3aa8', g_olho2='#ffe0ff', g_vg='#e06aff', g_vg2='#6ad8ff')
    y = p['resp']; t = p['tonto'] * 14; k = 5; g = 'vg'
    for s in (-1, 1):
        a = p['ergue'] * 26 + p['abre'] * 20 - t * 1.4 + y * 2; asa_couro(sc, v(s * 30, 116 + y, -26), v(s * 84, 170 + a, -40), v(s * 112, 214 + a, -34), [(s * 156, 190 + a * .8, -36), (s * 154, 134 + a * .4, -34), (s * 134, 88, -30), (s * 98, 62, -26), (s * 44, 74, -22)], 'vgm' if s < 0 else 'vgm2', 'vgo')
    curva(sc, g, [(0, 34, -40), (60, 20, -56), (112, 12, -30), (120, 9, 16), (88, 8, 44)], 20, 4, 34, k=4); sc.pcone('vgo', v(88, 8, 44), v(70, 16, 60), 8, .5)
    sc.ell(g, v(0, 50 + y, -20), (48, 46, 40), k=k); sc.ell(g, v(0, 92 + y - t * .5, -8), (44, 42, 34), k=k)
    for i in range(7): q = i / 6; sc.ell('vga', v(0, 34 + 84 * q + y - t * .4, 20 + 10 * math.sin(math.pi * q)), (24 - 10 * abs(q - .45), 7, 6), k=.5)
    sc.sphere('g_vg', v(0, 92 + y - t * .4, 30), 11 * p['peito']); sc.sphere('g_olho2', v(0, 92 + y - t * .4, 38), 6 * p['peito'])
    for s in (-1, 1):
        sc.ell(g, v(s * 46, 36, -8), (24, 34, 30), k=4); sc.ell('vg2', v(s * 52, 8, 24), (17, 9, 22), k=2); garras(sc, 'vgo', v(s * 52, 8, 42), s, 3, 16, v(0, -.3, 1))
        o = v(s * 46, 108 + y - t * .5, 6); E, H = braco(sc, p, s, o, .92); sc.sphere(g, o, 19, k=4); sc.cone(g, o, E, 15, 11, k=3); sc.cone('vg2', E, H, 12, 9, k=3); sc.ell('vg2', H, (12, 10, 12), k=2); garras(sc, 'vgo', H, s, 4, 20, H - E); sc.torus('g_vg2', L_(E, H, .3), 12, 2, M=look_axis(H - E))
        [sc.pcone('vgo', o + v(s * (6 + i * 5), 14 - i * 4, -4), o + v(s * (16 + i * 12), 40 - i * 10, -16), 6 - i, .5) for i in range(3)]
    # três cabeças
    for s, (hx, hy, hz), esc in ((-1, (-66, 176, 18), .72), (1, (66, 178, 18), .72), (0, (0, 206, 30), 1)):
        hx += math.sin(y + s) * 3; h = v(hx * (1 + .12 * p['abre']), hy + y * 2 - t * (3 if s == 0 else 2.2) + p['ergue'] * 6, hz + 26 * p['soco'] + t); hy2 = h[1] - 20
        curva(sc, g, [(s * 16, 116 + y - t * .4, -4), (s * 34 + hx * .3, 146 + y - t, -8), (h[0], hy2, h[2] - 14)], 20 * esc, 13 * esc, 14, k=4, alt='vga')
        e = esc; sc.ell(g, h, (19 * e, 16 * e, 20 * e), k=3); sc.cone(g, h + v(0, 0, 8 * e), h + v(0, -5 * e, 36 * e), 14 * e, 8 * e, k=3); b = 6 + p['boca'] * 12; sc.cone('vg2', h + v(0, -10 * e, 6 * e), h + v(0, (-10 - b) * e, 32 * e), 9 * e, 5 * e, k=2); sc.ell('g_vg', h + v(0, -11 * e, 22 * e), (7 * e, 2 + b * .3, 12 * e)); olhos(sc, h, 11 * e, 5 * e, 15 * e, 4.2 * e)
        for q in (-1, 1):
            curva(sc, 'vgo', [h + v(q * 9 * e, 10 * e, -4), h + v(q * 22 * e, 28 * e, -12), h + v(q * 20 * e, 50 * e, -14)], 6 * e, .6, 10, k=.6); sc.pcone('vgo', h + v(q * 16 * e, 0, -4), h + v(q * 34 * e, 6 * e, -14), 4.6 * e, .4); [sc.pcone('vgo', h + v(q * (6 - i) * e, -7 * e, (32 - i * 8) * e), h + v(q * (6 - i) * e, -14 * e, (33 - i * 8) * e), 1.8 * e, .2) for i in range(3)]
# ---------------------------------------------------------------- 1 Rei dos Espinhos
def espinhos(sc, p):
    cor('casca', ep='#5a4028', ep2='#44301e'); cor('folha', epf='#5a8a34', epf2='#3e6a2c'); cor('reboco', epo='#d8c48a'); cor(None, g_olho2='#eaff6a', g_ep='#ff4a6a', epr='#c8264a', epr2='#8a1636'); y = p['resp']; t = p['tonto'] * 16; rng = np.random.default_rng(2); g = 'ep'
    for i in range(11): a = i / 11 * 6.283; r = 74 + 16 * math.sin(i * 2.3); curva(sc, g if i % 2 else 'ep2', [(math.cos(a) * 14, 34, math.sin(a) * 12 - 6), (math.cos(a) * r * .6, 20 + 6 * math.sin(i), math.sin(a) * r * .42), (math.cos(a) * r, 3, math.sin(a) * r * .55), (math.cos(a) * (r + 18), -2, math.sin(a) * r * .6 + 6)], 15, 3, 12, k=4)
    curva(sc, g, [(0, 14, -8), (4, 60 + y, -8), (-3, 104 + y - t * .6, -4), (0, 146 + y - t, 2)], 40, 30, 14, k=5, alt='ep2'); sc.ell(g, v(0, 118 + y - t * .6, -4), (50, 28, 28), k=5)
    sc.ell('ep2', v(0, 92 + y - t * .5, 24), (18, 24, 8), k=2); sc.sphere('g_ep', v(0, 92 + y - t * .5, 26), 11 * p['peito']); [sc.ell('epr' if i % 2 else 'epr2', v(math.cos(i * 1.05) * 17, 92 + y - t * .5 + math.sin(i * 1.05) * 17, 30), (9, 5, 3), M=rot_z(i * 1.05)) for i in range(6)]
    for s in (-1, 1):
        o = v(s * 52, 124 + y - t * .6, 0); E, H = braco(sc, p, s, o, 1); curva(sc, g, [o, L_(o, E, .5) + v(s * 5, 4, 0), E], 19, 13, 8, k=4); curva(sc, 'ep2', [E, L_(E, H, .5) + v(s * 5, 0, 4), H], 13, 14, 8, k=4); garras(sc, 'epo', H, s, 5, 26, H - E)
        for i in range(5): q = L_(o, E, i / 4); d = nrm(v(s * .9, .5 + .3 * math.sin(i), .3)); sc.pcone('epo', q + d * 12, q + d * 32, 4.6, .4)
        for i in range(9): c = o + v(s * (4 + rng.uniform(-22, 22)), 16 + rng.uniform(-6, 18), rng.uniform(-20, 16)); sc.ell('epf' if i % 2 else 'epf2', c, (15, 11, 14), k=3)
        for i in range(3): c = o + v(s * (i * 13 - 8), 30 - i * 5, 12); sc.sphere('epr', c, 6.4, k=1); sc.sphere('epr2', c + v(0, 0, 4), 3.4)
    c = v(0, 158 + y * 1.4 - t * 1.6, 12 + p['soco'] * 12); sc.ell(g, c, (28, 30, 26), k=4); sc.ell('ep2', c + v(0, 10, 20), (25, 6, 9), k=2); olhos(sc, c, 11, 1, 23, 5.4); b = 4 + p['boca'] * 9; sc.ell('g_ep', c + v(0, -15, 21), (13, b * .6, 5)); [sc.pcone('epo', c + v(-11 + i * 4.4, -12, 25), c + v(-11 + i * 4.4, -20, 27), 2.4, .3) for i in range(6)]
    for i in range(9): a = R(-72 + i * 18); d = v(math.sin(a), math.cos(a), -.1); b0 = c + d * 22; curva(sc, 'epo' if i % 2 else 'ep2', [b0, b0 + d * 26 + v(math.sin(i) * 6, 0, 0), b0 + d * (48 + 14 * (i % 2)) + v(math.sin(i * 2) * 9, 6, -6)], 6, .8, 8, k=1); sc.ell('epf', b0 + d * 20, (8, 6, 8), k=2)
    for i in range(7): sc.ell('epf2' if i % 2 else 'epf', c + v(-18 + i * 6, -28 - abs(i - 3) * -2, 14), (6, 15, 6), k=2)
# ---------------------------------------------------------------- 2 Sáuria, a Rainha Escorpião
def escorpiao(sc, p):
    cor('metal', es='#a8522c', es2='#7a3420', esd='#e0a040'); cor('reboco', eso='#2c1c1a', esk='#d8a070'); cor(None, g_olho2='#7affc8', g_es='#5affb0'); y = p['resp']; t = p['tonto'] * 18; g = 'es'
    for i in range(7): q = i / 6; sc.ell(g if i % 2 else 'es2', v(0, 32 + 6 * math.sin(q * 3) + y - t * .4, 26 - 84 * q), (46 - 20 * abs(q - .3), 24 - 8 * q, 13), k=.8)
    for s in (-1, 1):
        for i in range(4): z = 18 - i * 22; q = math.sin(y * 1.5 + i) * 2; a = v(s * 34, 32 - t * .3, z); b = v(s * (78 + 6 * i), 56 + q - t, z - 4); c = v(s * (112 + 8 * i), 0, z + 12 - 8 * i); sc.cone(g, a, b, 9, 7, k=1.5); sc.cone('es2', b, c, 6.4, 2, k=1.5); sc.sphere('esd', b, 7.4)
        o = v(s * 40, 40 + y - t * .3, 34); e = v(s * (82 + 14 * p['abre']), 52 + 56 * p['ergue'] + 40 * p['abre'] - 16 * p['soco'] - t, 48 + 20 * p['soco']); h = v(s * (78 - 40 * p['soco'] - 34 * p['cura']), 74 + 78 * p['ergue'] + 60 * p['abre'] - 46 * p['soco'] - t, 74 + 14 * p['soco'])
        sc.cone(g, o, e, 11, 11, k=2); sc.cone('es2', e, h, 11, 14, k=2); sc.ell(g, h, (23, 21, 21), k=3); d = nrm(h - e + v(0, 10, 8)); x = v(-s, .2, .2)
        for q, w in ((1, 0), (-1, 1)): curva(sc, 'es2' if w else g, [h + x * q * 12, h + d * 26 + x * q * 21, h + d * 52 + x * q * (6 + 5 * p['boca'])], 12, 2, 9, k=2)
    al = 34 * p['ergue'] + 10 * p['abre'] - t * 2; cd = curva(sc, g, [(0, 40, -60), (0, 92, -92), (0, 162 + al, -84), (0, 206 + al, -40), (0, 200 + al - 60 * p['soco'], 10 + 30 * p['soco'])], 21, 12, 24, k=2, alt='esd'); q = cd[-1]; sc.ell('es2', q, (17, 17, 17), k=2); curva(sc, 'eso', [q + v(0, 2, 10), q + v(0, 2, 28), q + v(0, -22, 38)], 9, .6, 8, k=1); sc.sphere('g_es', q + v(0, -20, 37), 5 * p['peito'])
    # torso da rainha
    b = v(0, 46 + y - t * .4, 36); curva(sc, 'esk', [b, b + v(0, 28, 4), b + v(0, 58 - t * .4, 0)], 17, 15, 8, k=4); c = b + v(0, 64 - t * .5, 1); sc.ell('esd', c + v(0, -4, 8), (24, 15, 12), k=1); sc.sphere('g_es', c + v(0, -4, 20), 5.4 * p['peito']); [sc.ell('esd', b + v(0, 6 + i * 11, 15), (13 - i, 5, 5), k=.5) for i in range(4)]
    for s in (-1, 1): o = c + v(s * 23, 5, 0); E, H = braco(sc, p, s, o, .56); sc.ell('esd', o + v(s * 4, 4, 0), (12, 9, 12)); sc.pcone('eso', o + v(s * 10, 8, 0), o + v(s * 26, 24, -6), 5, .4); sc.cone('esk', o, E, 7.6, 6, k=2); sc.cone('esd', E, H, 7, 5.4, k=2); garras(sc, 'eso', H, s, 4, 13, H - E)
    h = c + v(0, 36 - t * .3, 5); sc.cone('esk', c + v(0, 8, 0), h, 7, 7, k=2); sc.ell('esk', h, (13.6, 16, 14), k=2); olhos(sc, h, 5.6, 1.6, 12.4, 2.7); sc.ell('eso', h + v(0, -8, 12.4), (4.6, 1.2 + 2 * p['boca'], 2)); sc.ell('eso', h + v(0, 7, -5), (17, 17, 14), k=2); [curva(sc, 'eso', [h + v(s * 13, 2, -6), h + v(s * 22, -24, -6), h + v(s * 19, -52, 2)], 7, 2, 9, k=2) for s in (-1, 1)]
    for i in range(7): a = R(-60 + i * 20); d = v(math.sin(a), math.cos(a), .1); sc.pcone('esd', h + d * 14, h + d * (34 + 12 * (i == 3)), 4, .4)
# ---------------------------------------------------------------- 3 Almirante Maré-Negra (kraken)
def kraken(sc, p):
    cor('barro', kr='#2f6a78', kr2='#1f4a5c', krv='#c87a8e'); cor('pano', krp='#3a2438'); cor(None, krl='#e8b0b8', g_olho2='#ffe25a', g_kr='#4affe0'); cor('metal', kro='#d8a83a'); y = p['resp']; t = p['tonto'] * 16; g = 'kr'
    for i in range(10):
        s = -1 if i % 2 else 1; q = i // 2; w = math.sin(y * 1.3 + i * 1.7) * 7; r = 58 + q * 17; up = [0, 14, 40, 74, 30][q] + 50 * p['ergue'] * (q in (2, 3)) + 40 * p['abre'] * (q in (3, 4)); z = [54, 38, 10, -18, -40][q] + 24 * p['soco'] * (q < 3)
        P = [(s * 14, 34, z * .3), (s * r * .7, 14 + up * .4, z), (s * (r + 18), 18 + up, z + w), (s * (r + 26 - 34 * p['cura']), 34 + up * 1.4 + w, z + 8), (s * (r + 4 - 30 * p['soco']), 48 + up * 1.5 - 40 * p['soco'] * (q < 3) + w, z + 16)]; C = curva(sc, g if q % 2 else 'kr2', P, 17, 3.4, 22, k=3)
        for j in range(3, len(C) - 2, 3): sc.sphere('krl', C[j] + v(-s * 3, 2, 11 - j * .36), 4.6 - j * .15)
    sc.ell(g, v(0, 84 + y - t * .5, -6), (48, 46, 40), k=5); sc.ell(g, v(0, 152 + y * 1.5 - t, -22), (52, 62, 46), k=9); [sc.ell('kr2', v(math.sin(i * 2.1) * 34, 150 + i * 8 - t + y, 6 - i * 3), (10, 8, 9), k=3) for i in range(7)]
    c = v(0, 92 + y - t * .6, 26); [sc.ell('kr2', c + v(s * 21, 13, 6), (17, 10, 11), M=rot_z(R(-s * 20)), k=3) for s in (-1, 1)]; olhos(sc, c, 21, 5, 14, 9.4, a=14); [sc.ell('krp', c + v(s * 21, 5, 21), (2.2, 6, 2)) for s in (-1, 1)]
    b = p['boca']; sc.ell('krp', c + v(0, -22, 10), (15, 7 + 6 * b, 9)); sc.pcone('krv', c + v(0, -14, 16), c + v(0, -29 - 4 * b, 27), 9, 1); sc.sphere('g_kr', c + v(0, -24, 13), 4 + 5 * b)
    for i in range(7): x = -30 + i * 10; curva(sc, 'krv', [c + v(x * .6, -26, 12), c + v(x, -46, 22), c + v(x * 1.2 + math.sin(y + i) * 5, -70 + abs(i - 3) * 6, 26)], 6, 1.6, 8, k=2)
    h = v(0, 206 + y * 1.6 - t * 1.4, -16); sc.ell('krp', h, (56, 9, 40), k=2); sc.ell('krp', h + v(0, 12, -4), (37, 21, 27), k=3); sc.torus('kro', h + v(0, 2, 0), 41, 4); sc.sphere('g_kr', h + v(0, 13, 24), 8 * p['peito']); sc.torus('kro', h + v(0, 13, 22), 10, 2.6, M=rot_x(R(85))); [sc.pcone('kro', h + v(s * 30, 14, 4), h + v(s * 50, 40, -4), 6, .5) for s in (-1, 1)]
# ---------------------------------------------------------------- 4 O Relojoeiro
def relojoeiro(sc, p):
    cor('metal', rl='#b8863a', rl2='#6a5a50', rl3='#8a8e98', rle='#4a4048'); cor('reboco', rlm='#f2ead2'); cor(None, g_olho2='#ff9a3a', g_rl='#ffb84a', g_rl2='#5ad8ff'); y = p['resp']; t = p['tonto'] * 14
    def eng(c, r, M, g='rl', n=10, e=4):
        sc.cyl(g, c, r, e, M=M); [sc.box(g, c + M @ v(math.cos(i * 6.283 / n) * (r + 2), 0, math.sin(i * 6.283 / n) * (r + 2)), (4, e, 4), rr=.6, M=M @ rot_y(-i * 6.283 / n)) for i in range(n)]; sc.cyl('rle', c, r * .4, e + 1.4, M=M)
    F = rot_x(R(90)); a = y * .5
    for s in (-1, 1): sc.box('rl2', v(s * 34, 40, -4), (15, 30, 16), rr=5); sc.box('rl', v(s * 38, 9, 10), (22, 10, 26), rr=4); eng(v(s * 37, 44, 14), 13, F @ rot_y(a * s)); sc.cyl('rl3', v(s * 20, 46, -20), 6, 26)
    sc.box('rl2', v(0, 74 + y - t * .4, -10), (46, 15, 28), rr=6); sc.cyl('rl', v(0, 118 + y - t * .5, -6), 52, 27, M=F, rr=6); sc.torus('rl3', v(0, 118 + y - t * .5, 20), 47, 6, M=F); sc.cyl('rlm', v(0, 118 + y - t * .5, 20), 41, 3, M=F, rr=1)
    c = v(0, 118 + y - t * .5, 24); [sc.box('rle', c + v(math.sin(i * .5236) * 34, math.cos(i * .5236) * 34, 0), (1.8, 5, 1.2), rr=.3, M=rot_z(-i * .5236)) for i in range(12)]; an = y * .7 + p['furia'] * 2 + p['ergue'] * 1.6; [sc.box('rle', c + v(math.sin(q) * l * .5, math.cos(q) * l * .5, 1.6), (2.4 - i * .6, l * .5, 1), rr=.3, M=rot_z(-q)) for i, (q, l) in enumerate(((an, 22), (an * 3.1 + 1, 31)))]; sc.sphere('g_rl', c + v(0, 0, 2), 8 * p['peito'])
    for s in (-1, 1):
        o = v(s * 62, 136 + y - t * .5, -6); eng(o, 23, rot_z(R(90)) @ rot_y(a * s * 1.4), 'rl', 12, 11); E, H = braco(sc, p, s, o + v(s * 8, 0, 0), 1); sc.cone('rl3', o, E, 9, 9); sc.sphere('rl', E, 14); [sc.cone('rl3', E + v(q * 6, 0, 0), H + v(q * 6, 0, 0), 5, 5) for q in (-1, 1)]; sc.cyl('rl2', L_(E, H, .6), 14, 12, M=look_axis(H - E), rr=3)
        if s < 0: sc.cyl('rl2', H + v(0, -6, 6), 23, 25, M=rot_z(R(90)), rr=5); [sc.torus('rl', H + v(q * 20, -6, 6), 22, 4, M=rot_z(R(90))) for q in (-1, 1)]
        else: sc.sphere('rl', H, 13); d = nrm(H - E); [curva(sc, 'rl3', [H, H + d * 18 + v(q * 14, 0, 4), H + d * 38 + v(q * 5, 0, 8)], 6, 2, 7, k=1) for q in (-1, 0, 1)]
    h = v(0, 186 + y * 1.4 - t * 1.5, 4 + p['soco'] * 10); sc.cyl('rle', h + v(0, -20, -4), 13, 11); sc.box('rl', h, (24, 20, 20), rr=6); sc.box('rl2', h + v(0, -13 - p['boca'] * 5, 11), (18, 6.4, 12), rr=2); [sc.box('rlm', h + v(-12 + i * 6, -9 - p['boca'] * 2, 22), (2, 3, 1.6), rr=.4) for i in range(5)]
    sc.cyl('rl3', h + v(-9, 4, 20), 9, 4, M=F); sc.sphere('g_olho2', h + v(-9, 4, 22), 6.6); sc.cyl('rl3', h + v(11, 4, 20), 6, 4, M=F); sc.sphere('g_rl2', h + v(11, 4, 22), 4.2); sc.cyl('rle', h + v(0, 20, 0), 34, 3); sc.cyl('rle', h + v(0, 40, 0), 22, 20, rr=3); sc.torus('rl', h + v(0, 26, 0), 22, 3); eng(h + v(16, 32, 18), 9, F @ rot_y(-a), 'rl', 8, 2); [sc.cyl('rl3', v(s * 26, 172 + y - t, -30), 6, 20, rr=2) for s in (-1, 1)]
# ---------------------------------------------------------------- 5 Nevrasca, a Fera do Gelo
def nevrasca(sc, p):
    cor('feno', nv='#dfe9f2', nv2='#b4c8dc', nv3='#8aa6c4'); cor('reboco', nvo='#e8f4ff', nvs='#5a6a86'); cor(None, nvc='#8fd4f4', g_olho2='#6af0ff', g_nv='#a8f4ff'); y = p['resp']; t = p['tonto'] * 16; rng = np.random.default_rng(6)
    def pelo(c, r, n=9, L=16):
        sc.ell('nv', c, r, k=4)
        for i in range(n): d = nrm(rng.normal(size=3) + v(0, -.3, .5)); q = c + d * np.array(r) * .88; sc.pcone(['nv', 'nv2', 'nv3'][i % 3], q, q + d * L * .4 + v(0, -L, 0), 8, .6, k=2)
    for s in (-1, 1): pelo(v(s * 38, 30, -6), (27, 32, 28), 8); sc.ell('nvs', v(s * 42, 7, 18), (21, 9, 24), k=2); garras(sc, 'nvc', v(s * 42, 7, 38), s, 4, 16, v(0, -.2, 1))
    pelo(v(0, 80 + y - t * .4, -14), (58, 42, 42), 16, 20); pelo(v(0, 126 + y - t * .6, -20), (72, 44, 44), 20, 22); sc.ell('nvs', v(0, 96 + y - t * .5, 20), (28, 28, 14), k=5); sc.sphere('g_nv', v(0, 98 + y - t * .5, 31), 9 * p['peito'])
    for i in range(7): x = -54 + i * 18; b = v(x, 152 + y - abs(x) * .22 - t * .8, -34); sc.pcone('nvc', b, b + v(x * .24, 46 - abs(x) * .3 + 12 * p['furia'], -18), 11, .6)
    for s in (-1, 1):
        o = v(s * 74, 128 + y - t * .6, -4); E, H = braco(sc, p, s, o, 1.12); pelo(o, (30, 30, 28), 9, 20); [pelo(L_(o, E, q), (21, 20, 20), 5) for q in (.45, .9)]; [pelo(L_(E, H, q), (22, 21, 21), 6) for q in (.4, .75)]; sc.ell('nvs', H, (22, 18, 21), k=3); garras(sc, 'nvc', H, s, 4, 24, H - E)
    h = v(0, 150 + y * 1.6 - t * 1.5, 26 + 10 * p['soco']); pelo(h, (31, 28, 27), 11, 20); sc.ell('nvs', h + v(0, -5, 18), (21, 17, 14), k=4); sc.ell('nv2', h + v(0, 9, 23), (22, 5, 7), k=2); olhos(sc, h, 10, 2, 28, 4.4); sc.ell('nv3', h + v(0, -6, 31), (6, 4, 4), k=2); b = 5 + p['boca'] * 10; sc.ell('nv3', h + v(0, -16 - b * .4, 26), (13, b * .8, 6))
    for s in (-1, 1): curva(sc, 'nvo', [h + v(s * 11, -16 - b * .5, 28), h + v(s * 17, -26, 42), h + v(s * 13, 2, 52)], 5, .5, 9, k=.6); curva(sc, 'nvc', [h + v(s * 24, 12, -4), h + v(s * 56, 18, -6), h + v(s * 70, 42, 8), h + v(s * 58, 60, 24)], 12, .8, 14, k=1)
# ---------------------------------------------------------------- 6 Ígnara, a Serpente do Vulcão
def ignara(sc, p):
    cor('pedra', ig='#4a2c2c', ig2='#341e22', ig3='#6a3a30'); cor(None, igb='#e0702a', g_olho2='#fff2a0', g_ig='#ff7a1f', g_ig2='#ffc04a'); cor('reboco', igo='#e8c89a'); y = p['resp']; t = p['tonto'] * 22; g = 'ig'
    sc.ell('g_ig', v(0, 0, 0), (104, 5, 58)); sc.ell('g_ig2', v(4, 2, 8), (66, 5, 34)); [sc.box('ig2', v(math.cos(i * .9) * (92 + 9 * (i % 2)), 5, math.sin(i * .9) * 52), (17, 9, 13), rr=3, M=rot_y(i) @ rot_x(.3)) for i in range(7)]
    al = 26 * p['ergue'] + 8 * p['abre'] - t * 1.6; fz = 54 * p['soco']; C = curva(sc, g, [(-88, 4, -20), (-96, 70, -30), (-46, 104 + y, -34), (20, 66, -26), (70, 34, 0), (52, 26, 40), (-14, 40, 36), (-40, 92 + y - t * .4, 16), (-10, 150 + y + al * .6 - t, 4), (0, 186 + y + al - t * 1.6, 18 + fz * .5)], 27, 23, 60, k=3, alt='ig3')
    for i in range(3, len(C) - 2, 2): d = nrm(C[i + 1] - C[i]); up = nrm(v(0, 1, -.5) - d * np.dot(v(0, 1, -.5), d)); r = 25; sc.pcone('igo' if i % 4 == 1 else 'ig2', C[i] + up * r * .8, C[i] + up * (r + 21), 8, .6); sc.ell('igb', C[i] - up * r * .5 + v(0, 0, 14), (13, 6, 10), M=look_axis(d), k=1)
    for i in range(6, len(C), 5): sc.torus('g_ig', C[i], 25.6 - i * .05, 1.6 + p['furia'], M=look_axis(C[min(i + 1, len(C) - 1)] - C[i - 1]))
    h = C[-1] + v(0, 10, 14 + fz * .3); sc.ell(g, h, (31, 24, 31), k=4); sc.cone(g, h + v(0, 2, 10), h + v(0, -5, 52), 23, 14, k=4); b = 6 + 20 * p['boca']; sc.cone('ig2', h + v(0, -14, 6), h + v(0, -14 - b, 46), 16, 9, k=3); sc.ell('g_ig2', h + v(0, -13 - b * .3, 30), (13, 3 + b * .4, 18)); olhos(sc, h, 17, 9, 24, 6, a=22); [sc.ell('ig3', h + v(s * 16, 16, 20), (12, 5, 15), k=2) for s in (-1, 1)]
    for s in (-1, 1):
        for i in range(4): sc.pcone('igo', h + v(s * (12 - i), -8, 48 - i * 9), h + v(s * (13 - i), -23 + i * 2, 50 - i * 9), 3.6, .3)
        curva(sc, 'igo', [h + v(s * 14, 18, -4), h + v(s * 32, 42, -20), h + v(s * 28, 74, -26)], 10, .8, 12, k=1); [sc.pcone('igo', h + v(s * 26, 4 - i * 9, -4), h + v(s * (54 - i * 8), 12 - i * 14, -20), 7 - i, .5) for i in range(3)]
        for i in range(5): q = R(20 + i * 26); d = v(s * math.sin(q), math.cos(q), -.2); f = 1 + .4 * p['abre'] + .2 * p['furia']; curva(sc, 'g_ig' if i % 2 else 'g_ig2', [h + d * 24 + v(0, 0, -14), h + d * 40 * f + v(0, 0, -20), h + d * 56 * f + v(0, 9, -22)], 9, .8, 7, k=1)
# ---------------------------------------------------------------- 7 A Tecelã
def tecela(sc, p):
    cor('reboco', tc='#3a2c40', tc2='#5a3c58', tcp='#d8c8d0', tcc='#1e1824'); cor(None, g_olho2='#ff3a5a', g_tc='#ff5a9a', tcs='#f0eaf4'); cor('metal', tco='#c8a05a'); y = p['resp']; t = p['tonto'] * 18; g = 'tc'
    sc.ell(g, v(0, 88 + y - t * .6, -52), (56, 52, 52), k=5); [sc.ell('tc2', v(math.sin(i) * 34, 104 + 26 * math.cos(i * 1.3) + y - t * .6, -14 - 6 * abs(math.sin(i))), (12, 10, 7), k=2) for i in range(7)]; sc.ell('g_tc', v(0, 94 + y - t * .6, -4), (10 * p['peito'], 16 * p['peito'], 5)); sc.ell(g, v(0, 54 + y - t * .4, 6), (32, 25, 32), k=5)
    for s in (-1, 1):
        for i in range(4):
            w = math.sin(y * 1.4 + i * 2 + s) * 4; up = (i == 0) * (76 * p['ergue'] + 50 * p['abre']) + (i == 1) * 40 * p['ergue']; f = (i == 0) * 26 * p['soco']; z = 26 - i * 20; a = v(s * 24, 52 + y * .5 - t * .4, z * .7); b = v(s * (72 + i * 13), 118 + w - i * 7 + up * .6 - t * 1.6, z + 10); c = v(s * (104 + i * 13 - 26 * p['soco'] * (i == 0)), 62 + w + up - t, z + 24 + f); d = v(s * (126 + i * 11 - 40 * p['soco'] * (i == 0)), 0 + up * .9, z + 34 - i * 14 + f)
            sc.cone(g, a, b, 9, 8, k=1.5); sc.cone('tc2', b, c, 7.4, 6, k=1.5); sc.pcone('tcc', c, d, 6, .8, k=1); sc.sphere('tco', b, 9); sc.torus('g_tc', L_(b, c, .5), 7.4, 1.3, M=look_axis(c - b))
            [sc.pcone('tcc', L_(a, b, q), L_(a, b, q) + v(s * 5, 14, 0), 2.6, .3) for q in (.4, .65, .88)]
    b = v(0, 66 + y - t * .4, 26); curva(sc, 'tcp', [b, b + v(0, 24, 7), b + v(0, 52 - t * .3, 4)], 17, 15, 8, k=4); c = b + v(0, 56 - t * .4, 4); sc.ell('tcc', c + v(0, -5, 6), (22, 16, 12), k=2); [curva(sc, 'tco', [c + v(s * 20, 5, 6), c + v(s * 8, -12, 18), c + v(0, -32, 17)], 3, 2, 8) for s in (-1, 1)]; sc.sphere('g_tc', c + v(0, -9, 18), 5.6 * p['peito'])
    for s in (-1, 1): o = c + v(s * 21, 5, 0); E, H = braco(sc, p, s, o, .6); sc.sphere('tcc', o, 10, k=2); sc.cone('tcp', o, E, 7, 5.6, k=2); sc.cone('tcp', E, H, 5.8, 4.6, k=2); garras(sc, 'tcc', H, s, 5, 17, H - E); [curva(sc, 'tcs', [H, H + v(s * 10 * q, -20, 6), H + v(s * 17 * q, -52, 2)], .9, .7, 6) for q in (.3, 1.2)]
    h = c + v(0, 34 - t * .4, 7); sc.cone('tcp', c + v(0, 8, 0), h, 7, 7, k=2); sc.ell('tcp', h, (15, 17, 15), k=2)
    for x, yy, r in ((5.6, 1, 2.9), (10, 5.4, 2.1), (4, 8.6, 2), (8.6, 11, 1.5)): [sc.sphere('g_olho2', h + v(s * x, yy, 13.4 - x * .34), r) for s in (-1, 1)]
    sc.ell('tcc', h + v(0, -9, 13), (4.6, 1.2 + 3 * p['boca'], 2.4)); [sc.pcone('tcc', h + v(s * 6, -9, 12), h + v(s * 3, -19, 16), 2.8, .3) for s in (-1, 1)]; sc.ell('tcs', h + v(0, 8, -6), (19, 18, 16), k=2); [curva(sc, 'tcs', [h + v(s * 14, 4, -7), h + v(s * 28, -26, -10), h + v(s * 25, -70, -4)], 8, 2.6, 10, k=2) for s in (-1, 1)]; [curva(sc, 'tco', [h + v(s * 9, 20, -2), h + v(s * 26, 38, -5), h + v(s * 19, 60, -2)], 4.6, .5, 9) for s in (-1, 1)]; sc.pcone('tco', h + v(0, 20, 2), h + v(0, 50, 0), 5, .5)
# ---------------------------------------------------------------- 8 Arauto da Tempestade
def humano(sc, p, g, arm, larg=1, forte=1, saia=None):
    """corpo heroico de armadura, flutuando"""
    y = p['resp']; t = p['tonto'] * 14; b = 26 + y * 1.6 - t; w, f = larg, forte
    for s in (-1, 1): q = v(s * 15 * w, 66 + b, 0); j = v(s * 19 * w, 38 + b, 8); q2 = v(s * 14 * w, 4 + b, -2); sc.cone(g, q, j, 15 * f, 11 * f, k=2); sc.cone(arm, j, q2, 11 * f, 8 * f, k=2); sc.ell(arm, j + v(0, 1, 6), (10 * f, 10, 7), k=1); sc.cone(arm, q2, q2 + v(0, -13, 9), 8 * f, 5 * f, k=2)
    sc.ell(g, v(0, 78 + b, 0), (24 * w, 17, 17), k=4); sc.ell(g, v(0, 100 + b, 0), (22 * w, 20, 16), k=4); sc.ell(arm, v(0, 126 + b, 2), (34 * w, 24, 21 * f), k=3); return b
def arauto(sc, p):
    cor('metal', ar='#5a6e9c', ar2='#c4d0e4', aro='#f0c850'); cor('pano', arc='#30447c'); cor(None, pena0='#e4ecfa', pena1='#a4b8dc', g_olho2='#aef6ff', g_ar='#5ad0ff', g_ar2='#f4ff8a'); t = p['tonto'] * 14
    for s in (-1, 1): asa_pena(sc, v(s * 20, 150 + p['resp'] * 1.6 - t, -20), s, 92 + 34 * p['ergue'] + 20 * p['abre'] - t * 3, 118 + 16 * p['abre'])
    b = humano(sc, p, 'ar', 'ar2', 1.05, 1.1); c = v(0, 126 + b, 0); [sc.cone('arc', v(-22 + i * 5.6, 84 + b, 12 - abs(i - 4) * 2), v((-22 + i * 5.6) * 1.7 + math.sin(p['resp'] + i) * 4, 30 + b * .6, 18 - abs(i - 4) * 3), 5, 6, k=2) for i in range(9)]; sc.torus('aro', v(0, 82 + b, 0), 25, 4, k=.5); sc.sphere('g_ar', c + v(0, 0, 21), 9 * p['peito']); sc.torus('aro', c + v(0, 0, 19), 13, 3, M=rot_x(R(84)))
    for s in (-1, 1):
        o = c + v(s * 40, 12, 0); E, H = braco(sc, p, s, o, .92); [sc.ell('ar2' if q % 2 else 'aro', o + v(s * (5 + q * 5), 8 - q * 8, 0), (20 - q * 2, 9, 19 - q * 2), M=rot_z(R(-s * 28)), k=.5) for q in range(3)]; sc.pcone('aro', o + v(s * 14, 12, 0), o + v(s * 36, 38, -8), 6, .5); sc.cone('ar', o, E, 11, 9, k=2); sc.cone('ar2', E, H, 11, 9, k=2); sc.sphere('ar', H, 9.6)
        if s < 0: d = nrm(v(.10, 1, .16) + v(.3, -.5, .7) * p['soco']); sc.cone('aro', H - d * 64, H + d * 66, 3.4, 3.4); q = H + d * 66; [curva(sc, 'g_ar', [q, q + v(z * 14, 10, 0), q + v(z * 8, 28, 0), q + v(z * 18, 46, 0)], 5, .6, 8) for z in (-1, 1)]; sc.pcone('g_ar2', q, q + d * 48, 7, .5)
        else: sc.sphere('g_ar2', H + v(0, 4, 10), 7 + 5 * p['abre']); [curva(sc, 'g_ar', [H + v(0, 0, 9), H + v(math.sin(i * 2.1) * 15, math.cos(i * 2.1) * 15, 13), H + v(math.sin(i * 2.1 + .5) * 28, math.cos(i * 2.1 + .5) * 28, 9)], 2.4, .5, 6) for i in range(3 + int(3 * p['abre']))]
    h = c + v(0, 45 - t * .3, 4 + 5 * p['soco']); sc.cone('ar', c + v(0, 16, 0), h, 10, 10, k=2); sc.ell('ar2', h, (17, 20, 18), k=2); sc.box('ar', h + v(0, -9, 9), (11, 9, 10), rr=4, k=1); sc.ell('ar', h + v(0, 1, 14), (13, 4, 6)); olhos(sc, h, 6.4, 1, 18, 3.6, a=12); sc.ell('aro', h + v(0, 11, 2), (2.6, 17, 18)); [curva(sc, 'pena1' if i % 2 else 'pena0', [h + v(s * 14, 5, -2), h + v(s * (26 + i * 3), 16 + i * 8, -6), h + v(s * (32 + i * 5), 34 + i * 11, -14)], 6 - i, .8, 8, k=1) for s in (-1, 1) for i in range(3)]
# ---------------------------------------------------------------- 9 O Espelho Vazio
def vazio(sc, p):
    cor('pano', vz='#26203c', vz2='#3a2f5c'); cor('metal', vzo='#a8b4d0', vzd='#5a5f80'); cor('reboco', vzb='#d8d0e8'); cor(None, vze='#0e0a1a', g_olho2='#ffffff', g_vz='#8a5aff', g_vz2='#d6c4ff', g_vz3='#46f0e0'); y = p['resp']; t = p['tonto'] * 14; b = 14 + y * 2 - t; rng = np.random.default_rng(8)
    for i in range(17): a = i / 17 * 6.283; r = 44 + 9 * math.sin(i * 2.6 + y); curva(sc, 'vz' if i % 2 else 'vz2', [(math.cos(a) * 24, 112 + b, math.sin(a) * 17 - 6), (math.cos(a) * r * .8, 60 + b, math.sin(a) * r * .5 - 6), (math.cos(a) * r * 1.3 + math.sin(y + i) * 6, 4 + b * .4 + 7 * math.sin(i * 1.9), math.sin(a) * r * .6 - 6)], 13, 5, 9, k=3)
    c = v(0, 128 + b, 0); sc.ell('vz', c, (40, 33, 26), k=4); [sc.cone('vzb', c + v(s * 5, 14 - i * 11, 24), c + v(s * (27 - i * 2), 8 - i * 11, 15), 3.4, 2.4) for s in (-1, 1) for i in range(4)]; sc.sphere('g_vz', c + v(0, -4, 22), 11 * p['peito']); sc.sphere('g_vz2', c + v(0, -4, 30), 5.4 * p['peito'])
    for s in (-1, 1):
        for q in range(2): o = c + v(s * (38 - q * 6), 13 - q * 24, -4 + q * 6); pp = dict(p) if q == 0 else {**p, 'abre': max(.35, p['abre'] * .7), 'soco': p['soco'] * .5, 'ergue': p['ergue'] * .5}; E, H = braco(sc, pp, s, o, 1.04 - q * .16); sc.cone('vz2', o, E, 13 - q * 2, 11 - q * 2, k=3); sc.cone('vz', E, L_(E, H, .7), 10, 15 - q * 3, k=3); sc.cone('vzb', E, H, 4, 3.4); garras(sc, 'vzb', H, s, 5, 22, H - E); sc.sphere('g_vz3', H + nrm(H - E) * 10, 3 + 5 * p['abre'])
        [sc.pcone('vzd', c + v(s * (30 + i * 8), 22 - i * 4, -4), c + v(s * (44 + i * 17), 52 - i * 12, -14), 8 - i, .6) for i in range(3)]
    # cabeça: um espelho oval com moldura
    h = c + v(0, 62 - t * .8, 6 + 8 * p['soco']); sc.cone('vzb', c + v(0, 18, 0), h + v(0, -24, 0), 7, 6); M = rot_x(R(86)); sc.ell('vze', h, (24, 32, 6)); [sc.ell('g_vz', h + v(math.sin(i * 1.7) * 10, math.cos(i * 1.7) * 14, 5), (6, 8, 1.4), k=2) for i in range(4)]; sc.ell('g_olho2', h + v(0, 2, 6.6), (12 + 3 * p['furia'], 4.4 + 5 * p['boca'], 2)); sc.ell('vze', h + v(0, 2, 8), (3, 4 + 4 * p['boca'], 1.6))
    for i in range(24): a = i / 24 * 6.283; q = h + v(math.sin(a) * 27, math.cos(a) * 35, 1); sc.sphere('vzo' if i % 2 else 'vzd', q, 5.6, k=1); d = v(math.sin(a), math.cos(a), 0); (i % 3 == 0) and sc.pcone('vzo', q + d * 3, q + d * (20 + 9 * (i % 6 == 0)), 4.4, .4)
    for i in range(9): a = i * .7 + y * .22; r = 98 + 14 * math.sin(i * 2) + 18 * p['abre']; q = v(math.cos(a) * r, 128 + b + math.sin(i * 1.7 + y * .5) * 60, math.sin(a) * 38); d = nrm(rng.normal(size=3) + v(0, 1, 0)); sc.pcone('vzo', q, q + d * 21, 7, .5); sc.pcone('g_vz3' if i % 3 == 0 else 'vzo', q, q - d * 15, 7, .5)
# ---------------------------------------------------------------- 10 Aurélion, o Primeiro Rei
def aurelion(sc, p):
    cor('metal', au='#f0be48', au2='#fbe6a4', aue='#a86a1e', aub='#e8e4f4'); cor('pano', auc='#8a1f3a', auc2='#b83450'); cor(None, pena0='#fff6dc', pena1='#f4cf80', g_olho2='#ffffff', g_au='#ffdc5a', g_au2='#fff6c8'); t = p['tonto'] * 14; y = p['resp']
    for s in (-1, 1): asa_pena(sc, v(s * 18, 156 + y * 1.6 - t, -24), s, 100 + 30 * p['ergue'] + 24 * p['abre'] - t * 3, 122 + 14 * p['abre']); asa_pena(sc, v(s * 16, 122 + y * 1.6 - t, -30), s, 34 + 20 * p['abre'] - t * 2, 108)
    b = humano(sc, p, 'aub', 'au', 1.12, 1.16); c = v(0, 126 + b, 0); [sc.cone('auc' if i % 2 else 'auc2', v(-30 + i * 5, 140 + b, -14), v((-30 + i * 5) * 1.9 + math.sin(y + i) * 5, 12 + b * .5, -26 + 4 * math.cos(i)), 6, 8, k=2) for i in range(13)]
    [sc.cone('auc2' if i % 2 else 'auc', v(-10 + i * 5, 84 + b, 17), v((-10 + i * 5) * 1.5, 24 + b * .6, 22), 5, 6, k=1.5) for i in range(5)]; sc.torus('aue', v(0, 82 + b, 0), 27, 5, k=.5); sc.sphere('au2', v(0, 82 + b, 26), 8); sc.ell('au2', c + v(0, 4, 8), (30, 20, 16), k=1)
    for i in range(8): a = i * .7854; sc.pcone('au2', c + v(math.cos(a) * 10, math.sin(a) * 10, 23), c + v(math.cos(a) * 25, math.sin(a) * 25, 21), 5, .4)
    sc.sphere('g_au', c + v(0, 0, 22), 11 * p['peito']); sc.sphere('g_au2', c + v(0, 0, 30), 5.4 * p['peito'])
    for s in (-1, 1):
        o = c + v(s * 43, 13, 0); E, H = braco(sc, p, s, o, .94); [sc.ell('au' if q % 2 else 'au2', o + v(s * (5 + q * 6), 11 - q * 9, 0), (23 - q * 2, 10, 21 - q * 2), M=rot_z(R(-s * 30)), k=.5) for q in range(3)]; [sc.pcone('au2', o + v(s * (6 + q * 10), 16 - q * 4, 0), o + v(s * (14 + q * 20), 46 - q * 9, -6), 5.4, .4) for q in range(3)]; sc.cone('aub', o, E, 12, 10, k=2); sc.cone('au', E, H, 12, 10, k=2); sc.sphere('au2', H, 10)
        if s > 0: d = nrm(v(.12, 1, .2) + v(-.5, -1.3, 1.1) * p['soco'] + v(.3, .3, 0) * p['ergue']); sc.cone('aue', H - d * 20, H + d * 12, 4, 4); x = nrm(np.cross(d, v(0, 0, 1))); sc.box('au', H + d * 14, (17, 4, 5), rr=1.6, M=look_axis(d)); sc.sphere('g_au', H + d * 14 + v(0, 0, 6), 5); q = H + d * 64; sc.box('g_au2', q, (6.4, 50, 2), rr=1.6, M=look_axis(d)); sc.box('g_au', q + v(0, 0, -.6), (9, 49, 1.4), rr=1.4, M=look_axis(d)); sc.pcone('g_au2', H + d * 112, H + d * 132, 7, .4)
        else: sc.torus('au', H + v(0, 26, 8), 13, 2.4, M=rot_x(R(80))); sc.sphere('g_au', H + v(0, 26, 8), 9 + 5 * p['abre'])
    h = c + v(0, 48 - t * .4, 4 + 5 * p['soco']); sc.cone('aub', c + v(0, 16, 0), h, 10, 10, k=2); sc.ell('aub', h, (17, 20, 18), k=2); sc.ell('aue', h + v(0, 1, 14), (13, 4.4, 6)); olhos(sc, h, 6.6, 1, 18, 4, a=8); sc.box('au', h + v(0, -11, 12), (3, 8, 7), rr=1.4); [sc.ell('au', h + v(s * 13, -7, 7), (6, 12, 10), k=1) for s in (-1, 1)]; sc.torus('au', h + v(0, 13, 0), 17, 4)
    for i in range(9): a = R(-100 + i * 25); q = h + v(math.sin(a) * 17, 14, math.cos(a) * 17); sc.pcone('au2' if i % 2 else 'au', q, q + v(math.sin(a) * 6, 32 - 3 * abs(i - 4) + 5 * (i % 2), math.cos(a) * 4), 5, .4)
    sc.torus('g_au', h + v(0, 12, -20), 37, 2.8, M=rot_x(R(90))); [sc.pcone('g_au2' if i % 2 else 'g_au', h + v(math.sin(i * .5236) * 39, 12 + math.cos(i * .5236) * 39, -20), h + v(math.sin(i * .5236) * (54 + 7 * (i % 2)), 12 + math.cos(i * .5236) * (54 + 7 * (i % 2)), -20), 4.4, .4) for i in range(12)]

B0 = dict(resp=0, ergue=0, soco=0, abre=0, cura=0, tonto=0, boca=0, furia=0, peito=1)
Q = [dict(B0, resp=r) for r in (0, 1.6, 2.6, 1.6)] + [dict(B0, ergue=.5, resp=2, boca=.4), dict(B0, ergue=1, resp=3, boca=1, furia=.5), dict(B0, soco=1, resp=-3, boca=.8, furia=.6), dict(B0, soco=.9, resp=-2, boca=.3), dict(B0, abre=.9, resp=2, boca=.6, furia=.8, peito=1.15), dict(B0, abre=1, resp=3.4, boca=1, furia=1.2, peito=1.4), dict(B0, cura=1, peito=1.3, furia=1), dict(B0, cura=.94, resp=1.6, peito=1.55, furia=1.3), dict(B0, soco=.35, tonto=1, resp=-3, peito=.6)]
CH_ = dict(vorgath=vorgath, espinhos=espinhos, escorpiao=escorpiao, kraken=kraken, relojoeiro=relojoeiro, nevrasca=nevrasca, ignara=ignara, tecela=tecela, arauto=arauto, vazio=vazio, aurelion=aurelion)
def um(nome, i):
    sc = Scene(); CH_[nome](sc, Q[i]); k = {'arauto': 1.2, 'aurelion': 1.22, 'vorgath': 1.04, 'kraken': 1.06, 'escorpiao': 1.06, 'tecela': 1.06}.get(nome, 1)
    if k == 1: return pinta(sc, W_, H_, 48, ss=3)
    f = pinta(sc, int(W_ * k), int(H_ * k), int(48 * k), ss=3); return f.convert('RGBa').resize((W_, H_), Image.LANCZOS).convert('RGBA')
if __name__ == '__main__':
    out = sys.argv[1]; nomes = [a for a in sys.argv[2:] if a in CH_] or list(CH_)
    for n in nomes:
        if 'prev' in sys.argv: F = [um(n, i) for i in (0, 5, 6, 9)]; A = Image.new('RGBA', (W_ * 4, H_), (70, 64, 76, 255)); [A.alpha_composite(f, (i * W_, 0)) for i, f in enumerate(F)]; A.save(f'{out}/{n}.png')
        else: F = [um(n, i) for i in range(13)]; B = Image.new('RGBA', (W_ * 7, H_ * 2)); [B.paste(f, ((i % 7) * W_, i // 7 * H_)) for i, f in enumerate(F)]; B.save(f'{out}/{n}.webp', 'WEBP', quality=86, alpha_quality=92, method=6); print(n, os.path.getsize(f'{out}/{n}.webp') // 1024, 'KB', flush=True)
