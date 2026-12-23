"""Pets da v59: 7 novos + o exclusivo da quest, e a evolução Sombria e Divina de todos.
uso: python3 pets59.py previa <saida.png> [nomes]   |   python3 pets59.py <pasta> [nomes]
Saída: <nome>.png/_ar/_wp (novos) e <nome>_som.png / <nome>_div.png (evolução)"""
import pets46 as B
from pets46 import *
def flor(sc, g, c, r): [sc.sphere(g, c + v(math.cos(i * 1.257) * r, math.sin(i * 1.257) * r, 0), r * .7) for i in range(5)]; sc.sphere('gold', c + v(0, 0, r * .5), r * .5)
def cristal(sc, g, b, d, L, r): d = nrm(d); sc.cone(g, b, b + d * L * .62, r, r * .86, k=.1); sc.pcone(g, b + d * L * .6, b + d * L, r * .88, .1, k=.1)
@pet('pet_lobo', {'pelo': '#3a3036', 'pelo2': '#54444a', 'g_lava': '#ff7a1f', 'g_lava2': '#ffc04a', 'iris': '#ffb02a', 'nariz': '#1a1214', 'garra': '#ffcf8a'}, quad=dict(QP, L=12.5, w=2.9, hs=10.4, leg=8.8, bw=3.2, bh=4.9, lr=1.5, neck_up=6.8, neck_fw=6.4, footr=1.3), ext=(32, 38), eq=dict(r=5.2))
def _(sc, J):
    qbody(sc, J, 'pelo', belly='pelo2'); m = (J['shoulder'] + J['hipc']) / 2; f = J['P']['f']
    for i in range(5): sc.ell('g_lava', m + v((-1) ** i * 2.8, 1.6 - (i % 3) * 1.8, 5.4 - i * 2.8), (1.5, .55, 1.6), M=rot_z(R(40 * (-1) ** i)))
    for k in ('FR', 'FL', 'BR', 'BL'): sc.ell('g_lava', J['foot' + k] + v(0, -.2, .8), (1.8, 1.0, 2.2)); sc.cone('g_lava2', L_(J['knee' + k], J['foot' + k], .5), L_(J['knee' + k], J['foot' + k], .9), .9, 1.3)
    c = cabeca(sc, J, 'pelo', 5.1, (2.2, 1.7, 3.5), 'pelo2', 'nariz', (5.6, 2.2, .16, .1), 'pelo', 'g_lava', (.50, .16, .78, .27))
    for s in (-1, 1): sc.pcone('garra', c + v(s * 1.4, -2.6, 7.2), c + v(s * 1.4, -5.2, 7.4), .55, .06); sc.ell('g_lava2', c + v(s * 3.4, 2.9, 3.4), (1.5, .4, .6), M=rot_z(R(-s * 22)))
    for i in range(11): a = (i - 5) * .36; h = 5.6 + 1.6 * math.sin(f * 1.6 + i * 2); b = J['headc'] + v(math.sin(a) * 4.0, math.cos(a) * 3.4 - .4, -2.8); sc.pcone('g_lava' if i % 2 else 'g_lava2', b, b + v(math.sin(a) * 2.6, h, -4.2), 1.7, .1, k=.5)
    for i in range(5): b = J['shoulder'] + (J['hipc'] - J['shoulder']) * i / 4 + v(0, 4.4, 0); sc.pcone('g_lava' if i % 2 else 'g_lava2', b, b + v(0, 4.2 + 1.2 * math.sin(f * 1.7 + i), -2.4), 1.4, .1, k=.4)
    p = tail(sc, J, 'pelo', J['tailb'], v(0, .5, -1), 10, 1.9, sw=J['tail_sw'] * 1.2, curl=-.4, n=7); [sc.pcone('g_lava' if i % 2 else 'g_lava2', p[-1], p[-1] + v((i - 1) * 1.8, 5 + math.sin(f * 1.8 + i), -2.2), 1.8, .1) for i in range(3)]
@pet('pet_tartaruga', {'pelo': '#4aa08a', 'pelo2': '#d8e8a8', 'casco1': '#6a5a3a', 'casco2': '#8a7a4a', 'areia': '#ecd49a', 'grama': '#6cc04a', 'tronco': '#8a5a34', 'folha': '#3a9a4a', 'g_agua': '#6ad8ff', 'iris': '#2a7ac0', 'nariz': '#2a5a4a'}, quad=dict(QP, L=11, w=4.0, hs=6.4, leg=4.8, bw=3.6, bh=4.4, lr=2.0, neck_up=3.4, neck_fw=7.4, footr=1.7), ext=(33, 44), eq=dict(r=4.6))
def _(sc, J):
    qbody(sc, J, 'pelo', belly='pelo2'); sc.cone('pelo', J['shoulder'], J['headc'] + v(0, -.6, -1), 3.2, 2.8, k=1); m = (J['shoulder'] + J['hipc']) / 2 + v(0, 3.0, 0); f = J['P']['f']
    sc.ell('casco1', m, (9.4, 5.2, 10.6), k=.6); sc.ell('casco2', m + v(0, 1.4, 0), (8.4, 5.0, 9.4))
    for i in range(10): a = i * .628; sc.ell('casco1', m + v(math.cos(a) * 7.4, 1.8, math.sin(a) * 8.6), (2.2, 1.8, 2.2), k=.2)
    sc.ell('g_agua', m + v(0, 5.0, 0), (6.6, 1.5, 7.4)); sc.ell('areia', m + v(.4, 6.0, -.4), (4.9, 1.5, 5.4), k=.4); sc.ell('grama', m + v(.4, 7.0, -.8), (3.6, 1.3, 4.0), k=.4)
    t = curva(sc, 'tronco', [m + v(.6, 7, -1), m + v(1.8, 11, -1.4), m + v(1.0, 16, -1)], 1.1, .7, 8); w = math.sin(f * .9) * .5
    for i in range(6): a = i * 1.047 + .3; d = v(math.cos(a), 0, math.sin(a)); curva(sc, 'folha', [t[-1], t[-1] + d * 3.4 + v(0, 1.8 + w, 0), t[-1] + d * 6.6 + v(0, -1.4 + w, 0)], 1.2, .3, 7)
    for s in (-1, 1): sc.sphere('tronco', t[-1] + v(s * .9, -.8, .8), .8)
    sc.box('casco2', m + v(-2.6, 8.4, 1.4), (1.1, 1.1, 1.1), rr=.2); sc.pcone('nariz', m + v(-2.6, 9.4, 1.4), m + v(-2.6, 11.4, 1.4), 1.7, .1)
    cabeca(sc, J, 'pelo', 4.7, (2.4, 1.8, 1.8), 'pelo', 'nariz', None, None, None, (.56, .24, .74, .34), 'pelo2'); tail(sc, J, 'pelo', J['tailb'], v(0, -.1, -1), 4, 1.3)
@pet('pet_coruja', {'pena': '#5a6aa8', 'pena2': '#8a9ad8', 'pena3': '#e6ecff', 'bico': '#f0b03a', 'iris': '#fff04a', 'nuvem': '#c8d0e8', 'g_raio': '#8ae4ff', 'g_raio2': '#fff6a0'}, kind='float', fly=12, ext=(34, 42), eq=dict(fada=1, h=v(0, 15, .4), c=v(0, 7, 0)))
def _(sc, J):
    P = J['P']; t = P['f'] * 1.25; c = v(0, 8, 0); atk = P['anim'] == 'atk'; f = math.sin(t * 2) * .5 + (.4 if atk else 0)
    sc.ell('pena', c, (6.4, 7.4, 5.6)); sc.ell('pena3', c + v(0, -.6, 2.2), (4.8, 6.0, 3.8)); [sc.ell('pena2', c + v((i % 3 - 1) * 2.6 + (i // 3 % 2) * 1.2 - .6, 2.4 - i // 3 * 2.4, 5.2), (1.2, 1.1, .5)) for i in range(9)]
    h = c + v(0, 8.6, .8); sc.ell('pena', h, (6.6, 5.4, 5.4), k=1.4); [sc.ell('pena3', h + v(s * 2.7, .3, 3.4), (2.9, 3.0, 2.2), k=.3) for s in (-1, 1)]; olhos(sc, h, 2.7, .3, 4.8, 2.1); sc.pcone('bico', h + v(0, -.8, 5.4), h + v(0, -3.4, 6.6), 1.2, .1)
    for s in (-1, 1): sc.pcone('pena', h + v(s * 3.6, 3.6, .4), h + v(s * 6.6, 9.4, -.8), 2.0, .1); sc.pcone('g_raio', h + v(s * 3.9, 4.2, 1.2), h + v(s * 6.2, 8.4, 0), .7, .05)
    for s in (-1, 1):
        b = c + v(s * 5.0, 3.6, -.6); rot = rot_z(R(s * 34 * f))
        for i in range(7): a = R(26 - i * 19); d = rot @ nrm(v(s * math.cos(a), math.sin(a), -.25)); L = 14 - i * .9; sc.ell('pena2' if i % 2 else 'pena', b + d * L * .5 + v(0, 0, i * .12), (1.9, L * .5, .7), M=look_axis(d), k=.3); sc.pcone('g_raio', b + d * L * .8, b + d * L * 1.12, .8, .05)
        sc.cone('bico', c + v(s * 2, -6.6, 1), c + v(s * 2.2, -8.8, 1.8), .7, .6)
    for i in range(7): a = i * .898 + t * .3; sc.sphere('nuvem', c + v(math.cos(a) * 7.4, -8.6 + math.sin(a * 2) * .6, math.sin(a) * 4.6), 2.6 + (i % 2) * .7, k=1.2)
    for i in range(3): x = (i - 1) * 4.6 + math.sin(t + i) * 1; p0 = c + v(x, -10, 2.6); [sc.cone('g_raio2', a, b2, .55, .4) for a, b2 in ((p0, p0 + v(1.4, -2.2, 0)), (p0 + v(1.4, -2.2, 0), p0 + v(-.6, -3.0, 0)), (p0 + v(-.6, -3.0, 0), p0 + v(.8, -5.6, 0)))]
@pet('pet_golem', {'pelo': '#7a7488', 'pelo2': '#948ca8', 'g_gem': '#ff6ac8', 'g_gem2': '#6ae8ff', 'g_gem3': '#a8ff7a', 'iris': '#6ae8ff', 'nariz': '#4a4456'}, quad=dict(QP, L=10, w=4.2, hs=8.6, leg=6.4, bw=4.2, bh=5.8, lr=2.6, neck_up=4.8, neck_fw=6.6, footr=2.0), ext=(32, 40), eq=dict(r=5.4))
def _(sc, J):
    qbody(sc, J, 'pelo', belly='pelo2'); m = (J['shoulder'] + J['hipc']) / 2; rng = np.random.default_rng(3)
    for i in range(12): a = i * .52; sc.box('pelo2' if i % 2 else 'pelo', m + v(math.cos(a) * 6.6, 1.4 + (i % 3), math.sin(a) * 6.4), (2.4, 2.2, 2.2), rr=.5, M=rot_y(a * 2) @ rot_x(i), k=.4)
    for i, (x, z, L, r, s) in enumerate(((0, 1, 12, 2.4, 0), (-4, 3, 8.4, 1.8, -.5), (4, 2, 9, 1.9, .5), (-3.4, -4, 7.4, 1.7, -.4), (3, -4.6, 8.4, 1.8, .4), (0, -7, 6, 1.5, 0))): cristal(sc, ('g_gem', 'g_gem2', 'g_gem3')[i % 3], m + v(x, 4.4, z), v(s, 1, -.12), L, r)
    for k in ('FR', 'FL', 'BR', 'BL'): sc.box('pelo2', J['foot' + k] + v(0, .4, .8), (2.9, 1.9, 3.0), rr=.6); cristal(sc, 'g_gem2' if k[1] == 'R' else 'g_gem', J['knee' + k] + v(0, .4, 1.6), v(0, .5, 1), 3.4, .9)
    c = J['headc']; sc.box('pelo', c, (5.4, 4.6, 4.8), rr=1.4, k=.6); sc.box('pelo2', c + v(0, 2.2, 4.4), (4.8, 1.0, 1.2), rr=.4); sc.box('pelo2', c + v(0, -3.6, 3.4), (3.8, 1.3, 2.4), rr=.5); olhos(sc, c, 2.5, -.2, 4.4, 1.7); cristal(sc, 'g_gem3', c + v(0, 4.2, 1.6), v(0, 1, .3), 5.4, 1.4); [cristal(sc, 'g_gem', c + v(s * 4.6, 2.6, -.4), v(s, .9, -.2), 5, 1.3) for s in (-1, 1)]
    cristal(sc, 'g_gem2', J['tailb'], v(0, .7, -1), 6, 1.6)
@pet('pet_corvo', {'pena': '#2c2a3e', 'pena2': '#46436a', 'bico': '#8a8698', 'iris': '#c08aff', 'g_tempo': '#b48aff', 'g_areia': '#ffe08a', 'vidro': '#cfe8ff', 'pano': '#5a3a8a'}, kind='float', fly=13, ext=(34, 40), eq=dict(fada=1, h=v(0, 14, 1.4), c=v(0, 7, 0)))
def _(sc, J):
    P = J['P']; t = P['f'] * 1.25; c = v(0, 8, 0); f = math.sin(t * 2) * .6 + (.4 if P['anim'] == 'atk' else 0)
    sc.ell('pena', c, (4.8, 5.4, 6.4)); h = c + v(0, 6.4, 3.4); sc.ell('pena', h, (4.7, 4.5, 4.8), k=1.4); olhos(sc, h, 2.4, .5, 3.7, 1.5); sc.pcone('bico', h + v(0, -.9, 3.8), h + v(0, -2.4, 10.4), 2.0, .1); [sc.pcone('pena2', h + v((i - 1) * 1.2, 3.8, -.6), h + v((i - 1) * 2.6, 8.2, -4.2), 1.2, .1) for i in range(3)]
    for i in range(5): a = (i - 2) * .3; sc.ell('pena2' if i % 2 else 'pena', c + v(math.sin(a) * 5, -1.6, -9), (1.3, .6, 5.2), M=rot_y(a), k=.2)
    for s in (-1, 1):
        b = c + v(s * 3.8, 3, 0); rot = rot_z(R(s * 38 * f))
        for i in range(8): a = R(38 - i * 17); d = rot @ nrm(v(s * math.cos(a), math.sin(a), -.35)); L = 15.4 - i * .9; sc.ell('pena2' if i % 2 else 'pena', b + d * L * .5 + v(0, 0, i * .12), (1.7, L * .5, .6), M=look_axis(d), k=.3)
    o = c + v(0, -2.4, 6.2); sc.torus('gold', c + v(0, 2.6, 4.2), 3.0, .5, M=rot_x(R(60))); [sc.cone('vidro', o, o + v(0, q * 2.8, 0), .4, 1.7) for q in (-1, 1)]; [sc.cyl('gold', o + v(0, q * 3.2, 0), 2.1, .4) for q in (-1, 1)]; sc.sphere('g_areia', o + v(0, -1.9, .5), 1.2); sc.sphere('g_areia', o + v(0, 1.6, .5), .8)
    A = rot_x(R(74)); sc.torus('g_tempo', c + v(0, 1, -5), 13, .45, M=A); [sc.box('g_tempo', c + v(math.sin(i * .5236) * 13, 1 + math.cos(i * .5236) * 13 * .96, -5 - math.cos(i * .5236) * 3.6), (.5, 1.2, .4), rr=.1, M=rot_z(-i * .5236)) for i in range(12)]; [sc.cone('g_areia', c + v(0, 1, -5), c + v(math.sin(q) * l, 1 + math.cos(q) * l, -5 - math.cos(q) * 1.6), .5, .25) for q, l in ((t * .5, 7), (t * 1.6, 10))]
@pet('pet_espirito', {'tronco': '#8a6a44', 'tronco2': '#6a4e30', 'mus': '#6ab84a', 'mus2': '#4a9a3a', 'folha': '#a8e06a', 'g_luz': '#d8ff8a', 'iris': '#eaff9a', 'flor': '#ff9ac8', 'olho': '#1c2a14'}, kind='float', fly=10, ext=(28, 44), eq=dict(fada=1, h=v(0, 17, .4), c=v(0, 7, 0)))
def _(sc, J):
    P = J['P']; t = P['f'] * 1.25; c = v(0, 6.4, 0); k = math.sin(P['t'] * 3.14) if P['anim'] == 'atk' else 0
    for i in range(12): a = i / 12 * 6.283; sc.ell('mus' if i % 2 else 'folha', c + v(math.sin(a) * 4.0, -1.6 - (i % 2) * 1.2, math.cos(a) * 3.4), (2.0, 4.0, 1.0), M=rot_y(a) @ rot_x(R(-18 + 5 * math.sin(t + i))), k=.5)
    sc.ell('mus2', c + v(0, 2.2, 0), (4.2, 3.6, 3.8), k=1); h = c + v(0, 10.4, .4); sc.ell('tronco', h, (6.4, 6.0, 5.4), k=.6); sc.ell('tronco2', h + v(0, -1, 3.6), (4.8, 4.4, 2.2), k=.4)
    for s in (-1, 1): sc.ell('olho', h + v(s * 2.3, -.4, 5.4), (1.5, 2.0, .7)); sc.sphere('g_luz', h + v(s * 2.3, -.4, 6.0), .95); sc.ell('flor', h + v(s * 4.0, -2.6, 4.2), (1.0, .7, .5)); sc.cone('tronco', c + v(s * 3.4, 3, .4), c + v(s * (6.6 + k), 1.4 + 6 * k, 2.4 + 2 * k), 1.0, .8); sc.sphere('g_luz', c + v(s * (6.8 + k), 1.4 + 6 * k, 2.6 + 2 * k), 1.0 + k * .8)
    sc.ell('olho', h + v(0, -3.4, 5.2), (.9, .6 + k, .5)); sc.ell('mus', h + v(0, 4.0, -.6), (6.2, 3.0, 5.4), k=1); [sc.ell('mus2', h + v(x, 2.2 - abs(x) * .2, 4.0), (1.2, 1.8, .9), k=.5) for x in (-4.4, -1.6, 1.8, 4.6)]
    for s in (-1, 1):
        a = curva(sc, 'tronco', [h + v(s * 2.8, 5.4, -.4), h + v(s * 6.4, 9, -1.6), h + v(s * 6.8, 14, -1), h + v(s * 10, 17.4, -.4)], 1.1, .35, 12); [sc.cone('tronco', a[q], a[q] + v(*d), .7, .25) for q, d in ((4, (s * 3.8, 1.4, 1)), (7, (s * -2.8, 3.6, 1)))]; [sc.ell('folha', a[q] + v(s * .6, .8, .4), (1.6, 1.0, .8)) for q in (5, 8, 11)]; flor(sc, 'flor', a[4] + v(s * 3.6, 1.8, 1.4), .9)
    curva(sc, 'mus2', [h + v(0, 6.4, 0), h + v(.6, 9, 0), h + v(-.6, 11.4, .4)], .6, .4, 6); sc.ell('folha', h + v(-1.8, 12, .6), (2.0, .9, 1.1), M=rot_z(R(24))); sc.ell('folha', h + v(1.0, 12.2, .4), (2.0, .9, 1.1), M=rot_z(R(-24)))
    for i in range(7): a = i * .9 + t; sc.sphere('g_luz', c + v(math.cos(a) * 9.4, 3 + math.sin(a * 2 + t) * 7, math.sin(a) * 6), .6)
@pet('pet_tigre', {'pelo': '#2a2f66', 'pelo2': '#5a62b8', 'g_est': '#fff6c8', 'g_est2': '#8ad8ff', 'lista': '#151838', 'iris': '#8af0ff', 'nariz': '#c88ad8', 'garra': '#e8f0ff'}, quad=dict(QP, L=13, w=3.1, hs=10, leg=8.2, bw=3.4, bh=5.1, lr=1.7, neck_up=6.4, neck_fw=6.2, footr=1.5), ext=(33, 38), eq=dict(r=5.6))
def _(sc, J):
    qbody(sc, J, 'pelo', belly='pelo2'); m = (J['shoulder'] + J['hipc']) / 2; f = J['P']['f']
    for i in range(5): [sc.ell('lista', m + v(s * 3.6, 2.4, 5.4 - i * 2.8), (2.4, 2.6, .6), M=rot_x(R(14)), k=.2) for s in (-1, 1)]
    E = [m + v(*p) for p in ((5.6, 2.0, 5), (6.4, -.6, 1.6), (6.0, 2.6, -1.6), (5.4, .4, -5.4), (-5.6, 2.2, 4), (-6.4, .2, .6), (-6.0, 2.8, -3), (-5.2, -.2, -6), (0, 5.2, 3), (1.4, 5.4, -1), (-.8, 5.0, -5))]
    for i, p in enumerate(E): sc.sphere('g_est' if i % 2 else 'g_est2', p, .95 + .25 * math.sin(f * 1.5 + i))
    for a, b in ((0, 1), (1, 2), (2, 3), (4, 5), (5, 6), (6, 7), (8, 9), (9, 10)): sc.cone('g_est2', E[a], E[b], .22, .22)
    for k in ('FR', 'FL', 'BR', 'BL'): sc.ell('pelo2', J['foot' + k] + v(0, -.2, .8), (2.0, 1.2, 2.4)); [sc.sphere('garra', J['foot' + k] + v(i * 1.1, -.4, 2.9), .5) for i in (-1, 0, 1)]
    c = cabeca(sc, J, 'pelo', 5.7, (2.8, 1.9, 2.1), 'pelo2', 'nariz', (3.6, 2.4, .30, .1), 'pelo', 'pelo2', (.48, .14, .78, .30), 'pelo2')
    for s in (-1, 1): [sc.ell('lista', c + v(s * 4.6, 1.8 - i * 2, 2.6), (1.4, .5, 1.4), M=rot_z(R(s * 14))) for i in range(3)]; sc.pcone('garra', c + v(s * 1.5, -2.6, 6.4), c + v(s * 1.5, -5.4, 6.6), .6, .06)
    for i in range(4): a = i * 1.5708; sc.pcone('g_est', c + v(0, 3.4, 4.7), c + v(math.cos(a) * 2.2, 3.4 + math.sin(a) * 2.2, 4.9), .7, .05)
    p = tail(sc, J, 'pelo', J['tailb'], v(0, .7, -.8), 13, 1.7, sw=J['tail_sw'] * 1.4, curl=-.6, n=9); [sc.sphere('lista', p[i], 1.5 - i * .06) for i in (2, 4, 6)]; [sc.pcone('g_est', p[-1], p[-1] + v(math.cos(i * 1.257) * 2.6, math.sin(i * 1.257) * 2.6, 0), .8, .05) for i in range(5)]
@pet('pet_nevasca', {'pelo': '#eaf2fa', 'pelo2': '#bcd2e8', 'pelo3': '#93b0d0', 'pele': '#6a86ac', 'g_gelo': '#9aeeff', 'iris': '#4ae0ff', 'nariz': '#4a6284', 'garra': '#c8f4ff'}, quad=dict(QP, L=9.6, w=3.9, hs=9, leg=6.4, bw=4.2, bh=6.2, lr=2.4, neck_up=5.8, neck_fw=5.8, footr=1.8), ext=(31, 40), eq=dict(r=6.0))
def _(sc, J):
    qbody(sc, J, 'pelo', belly='pelo2'); m = (J['shoulder'] + J['hipc']) / 2; rng = np.random.default_rng(5)
    for i in range(26): d = nrm(rng.normal(size=3) + v(0, .1, 0)); b = m + d * v(7.2, 5.4, 8.2); sc.pcone(('pelo', 'pelo2', 'pelo3')[i % 3], b, b + d * 1.4 + v(0, -3.4, 0), 1.9, .2, k=.7)
    for i in range(4): b = J['shoulder'] + (J['hipc'] - J['shoulder']) * i / 3 + v(0, 5.4, 0); cristal(sc, 'g_gelo', b, v(0, 1, -.35), 6 - i * .8, 1.3)
    for k in ('FR', 'FL', 'BR', 'BL'): [sc.sphere('garra', J['foot' + k] + v(i * 1.3, -.4, 3.0), .6) for i in (-1, 0, 1)]
    c = cabeca(sc, J, 'pelo', 6.2, (3.2, 2.4, 1.8), 'pele', 'nariz', None, None, None, (.46, .12, .84, .30), 'pelo2'); [sc.pcone('pelo' if i % 2 else 'pelo2', c + v((i - 2) * 1.8, 5.2, 1), c + v((i - 2) * 2.8, 8.0 - abs(i - 2), 2.4), 1.8, .2, k=.6) for i in range(5)]
    for s in (-1, 1): curva(sc, 'g_gelo', [c + v(s * 4.4, 3.4, -.6), c + v(s * 9, 5.0, -.6), c + v(s * 10.4, 10.4, 1.4)], 1.7, .2, 9); sc.pcone('garra', c + v(s * 1.7, -4.2, 5.6), c + v(s * 1.8, -1.4, 7.0), .7, .08)
    sc.sphere('pelo', J['tailb'] + v(0, 1, -1.4), 2.6)
# v67: o pet da Torre Infinita — uma estrela viva com máscara, asas de vidro e dois anéis que nunca param
@pet('pet_astro', {'noite': '#2a3478', 'noite2': '#4a5ab8', 'ouro': '#f4cf6a', 'g_luz': '#6af0ff', 'g_luz2': '#fff6c8', 'g_roxo': '#a070ff', 'iris': '#fff6c8', 'marfim': '#f6f2ff'}, kind='float', fly=12, ext=(36, 42), eq=dict(fada=1, h=v(0, 15, .4), c=v(0, 7, 0)))
def _(sc, J):
    P = J['P']; t = P['f'] * 1.25; c = v(0, 9, 0); atk = P['anim'] == 'atk'; f = math.sin(t * 2) * .5 + (.4 if atk else 0)
    sc.ell('noite', c, (5.6, 7.0, 5.0)); sc.ell('noite2', c + v(0, -.8, 2.0), (4.0, 5.2, 3.4)); sc.pcone('noite', c + v(0, -4.6, 0), c + v(math.sin(t) * 1.6, -15, -2), 4.4, .2, k=1); sc.pcone('g_luz', c + v(0, -8, 1.6), c + v(math.sin(t) * 1.6, -14.4, -1), 1.2, .1); [sc.sphere('g_luz2', c + v(x, y, 4.9), .55) for x, y in ((-2, 1.6), (1.4, -.4), (-.6, -2.8), (2.2, 2.6))]
    h = c + v(0, 9.4, .8); sc.ell('noite', h, (6.4, 5.8, 5.4), k=1.2); sc.ell('marfim', h + v(0, -.4, 3.0), (4.8, 4.4, 2.8), k=.4); olhos(sc, h + v(0, -.4, .6), 2.2, .2, 4.8, 1.9); sc.sphere('g_luz', h + v(0, 3.6, 5.0), 1.2)
    for a, L in ((0, 7.6), (.62, 5.4), (-.62, 5.4), (1.24, 5.8), (-1.24, 5.8)): d = v(math.sin(a), math.cos(a), -.1); sc.pcone('ouro', h + d * 4.8, h + d * (5.2 + L), 1.6, .1)
    for s in (-1, 1):
        b = c + v(s * 4.6, 3.6, -1.4); rot = rot_z(R(s * 30 * f))
        for i in range(5): a = R(48 - i * 27); d = rot @ nrm(v(s * math.cos(a), math.sin(a), -.25)); L = 14 - abs(i - 1) * 2.0; sc.ell('g_luz' if i % 2 else 'g_roxo', b + d * L * .55 + v(0, 0, i * .12), (2.0, L * .5, .5), M=look_axis(d), k=.2); sc.cone('ouro', b, b + d * L * .96, .7, .25)
    for j, (r, g, w) in enumerate(((10.6, 'ouro', .75), (12.6, 'g_luz2', .5))): sc.torus(g, c + v(0, 1, 0), r, w, M=rot_x(R(72 + j * 14)) @ rot_z(R(18 - j * 40) + math.sin(t + j) * .12))
    for i in range(3): a = t + i * 2.094; sc.sphere('g_luz2', c + v(math.cos(a) * 11.6, 1 + math.sin(a) * 2.6, math.sin(a) * 10), 1.1)
NOVOS = ['pet_astro', 'pet_lobo', 'pet_tartaruga', 'pet_coruja', 'pet_golem', 'pet_corvo', 'pet_espirito', 'pet_tigre', 'pet_nevasca']
# ------------------------------------------------------------------ evolução
def mist(a, b, t): a, b = (np.array(hexc(x) if isinstance(x, str) else x, float) for x in (a, b)); return tuple((a * (1 - t) + b * t).tolist())
def cor_de(c): return c[0] if isinstance(c, tuple) and len(c) == 2 and isinstance(c[1], (int, float)) and not isinstance(c[0], int) else c
def evolui(nome, lado):
    """refaz o pet com outras cores e partes novas: chifres, labareda e espinhos (Sombrio) ou asas, auréola e ouro (Divino)"""
    m, eq = PETS[nome]; som = lado == 'som'; F = B._mats0[nome]; M = {}
    for k, c in {**BASE, **F}.items():
        if k.startswith(('ar_', 'wp_')): continue
        c = cor_de(c); lum = float(np.dot(hexc(c) if isinstance(c, str) else c, (.3, .59, .11))) / 255
        if k in ('olho', 'pupila', 'brilho', 'g_br'): M[k] = {'olho': '#2a0a3a' if som else '#ffffff', 'pupila': '#ffd0ff' if som else '#5a3a00'}.get(k, '#ffffff'); continue
        if k == 'iris': M[k] = '#ff3a6a' if som else '#ffc83a'; continue
        if k == 'gold': M[k] = ('#8a4ad0', .8) if som else GOLD; continue
        M[k] = mist(c, '#b44aff' if k.startswith('g_') else mist('#120a22', '#6a4a9a', lum), .72 if k.startswith('g_') else .74) if som else mist(c, '#fff2b0' if k.startswith('g_') else mist('#c89a3a', '#fffdf4', min(1, lum * 1.5)), .5)
    M.update({'e_osso': '#2a1838', 'e_ponta': '#7a4ab0', 'g_som': '#c05aff', 'g_som2': '#ff5ad0', 'e_pena': '#ffffff', 'e_pena2': '#ffe6a8', 'e_ouro': GOLD, 'g_div': '#fff0a0', 'g_div2': '#ffffff'}); fl = m.kind == 'float'; E, H = m.ext
    def build(sc, J):
        m.build(sc, J); t = J['P']['f'] * 1.25
        if fl: c = eq.get('h', v(0, 19, .4)); r = 5.2; ba = eq.get('c', v(0, 7, 0)) + v(0, 3, -2.6); dorso = [ba + v(0, 2 - i * 2.4, -1.6) for i in range(4)]; tz = 0
        else: c = J['headc']; r = eq.get('r', 5.4); ba = J['shoulder'] + v(0, 2.6, -2.4); Q = J['Q']; dorso = [J['shoulder'] + (J['hipc'] - J['shoulder']) * i / 4 + v(0, Q['bh'] * .9, 0) for i in range(5)]
        if som:
            for s in (-1, 1):
                curva(sc, 'e_osso', [c + v(s * r * .55, r * .62, -.8), c + v(s * r * 1.5, r * 1.2, -2.6), c + v(s * r * 1.75, r * 2.1, -.6), c + v(s * r * 1.2, r * 2.6, 2.2)], 1.9, .2, 12); sc.pcone('g_som', c + v(s * r * 1.3, r * 2.45, 1.4), c + v(s * r * 1.05, r * 2.75, 3), .9, .05); sc.pcone('e_ponta', c + v(s * r * .9, -.4, -1.4), c + v(s * r * 1.9, 1.4, -4.4), 1.5, .1)
            for i, b in enumerate(dorso): sc.pcone('e_osso', b, b + v(0, 6.4 - i * .4, -3.4), 1.7, .1, k=.4); [sc.pcone('g_som' if (i + q) % 2 else 'g_som2', b + v(q * 2.4, -.4, 0), b + v(q * 3.8, 5.2 + 1.8 * math.sin(t * 1.9 + i * 2 + q), -2.8), 1.5, .05, k=.4) for q in (-1, 1)]
            for s in (-1, 1):   # asas rasgadas de fumaça
                f = math.sin(t * 1.3) * .3; rot = rot_z(R(s * -26 * f)); D = [ba + rot @ v(*q) for q in ((s * 15, 11, -4), (s * 16, 4, -4.4), (s * 12, -2.4, -4.2), (s * 5, -3, -3))]; pu = ba + rot @ v(s * 6.4, 8.4, -2.4); sc.cone('e_osso', ba, pu, 1.1, .8)
                for d in D: sc.cone('e_osso', pu, d, .7, .15)
                for i in range(3):
                    for q in np.linspace(.08, .92, 6): z = L_(L_(D[i], D[i + 1], q), pu, .34 * math.sin(math.pi * q)); sc.cone('g_som', pu, z, .3, .5, k=.4)
        else:
            f = math.sin(t * 1.2) * .4
            for s in (-1, 1):
                rot = rot_z(R(s * (-26 * f)))
                for q, (n, L, z) in enumerate(((7, 19, 0), (6, 12.6, 1.0), (4, 7.4, 1.8))):
                    for i in range(n): a = R(70 - i * (96 / n)); d = rot @ nrm(v(s * math.cos(a), math.sin(a), -.42)); l = L * (1 - .05 * i); sc.ell('e_pena' if (i + q) % 2 else 'e_pena2', ba + v(s * 2, 0, 0) + d * l * .5 + v(0, 0, z), (1.6, l * .5, .7), M=look_axis(d), k=.2)
                    if q == 0: [sc.pcone('g_div', ba + v(s * 2, 0, 0) + (rot @ nrm(v(s * math.cos(R(70 - i * 13.7)), math.sin(R(70 - i * 13.7)), -.42))) * L * (.86 - .05 * i), ba + v(s * 2, 0, 0) + (rot @ nrm(v(s * math.cos(R(70 - i * 13.7)), math.sin(R(70 - i * 13.7)), -.42))) * L * (1.08 - .05 * i), .8, .05) for i in range(7)]
            hl = c + v(0, r * 1.75 + (8 if nome in ('pet_espirito', 'pet_rena') else 0), -.6); sc.torus('g_div', hl, r * .95, .75, M=rot_x(R(16))); [sc.pcone('g_div2', hl + v(math.sin(i * .785) * r * .95, 0, math.cos(i * .785) * r * .95), hl + v(math.sin(i * .785) * r * 1.4, 1.2, math.cos(i * .785) * r * 1.4), .5, .05) for i in range(8)]
            sc.sphere('g_div', c + v(0, r * .62, r * .78), r * .2); sc.torus('e_ouro', c + v(0, r * .74, -r * .1), r * .82, .5, M=rot_x(R(-14))); [sc.pcone('e_ouro', c + v((i - 1) * r * .5, r * .72, r * .7), c + v((i - 1) * r * .62, r * 1.24 - abs(i - 1) * 1.0, r * .72), .8, .08) for i in range(3)]
            if not fl: s0 = J['shoulder']; sc.torus('e_ouro', s0 + v(0, .2, Q['bw'] * .7), Q['w'] + Q['bw'] * .6, .9, M=rot_x(R(70))); sc.sphere('g_div', s0 + v(0, -.4, Q['bw'] * 1.8), 1.7)
    return Mon(nome + '_' + lado, m.kind, build, M, ns=NS, ext=(E + (4 if som else 5), H + (8 if som else 10)), quad=m.quad, fly=m.fly), eq
B._mats0 = {}
E_ = {}
def prepara():
    import re, inspect
    for n in PETS: B._mats0[n] = MATS0[n]
# guarda as cores originais de cada pet (o Mon já as transforma em rampas)
MATS0 = {}
_src = inspect_src = None
import ast, inspect
for mod in (B, sys.modules[__name__]):
    for no in ast.walk(ast.parse(open(mod.__file__).read())):
        if isinstance(no, ast.FunctionDef):
            for d in no.decorator_list:
                if isinstance(d, ast.Call) and getattr(d.func, 'id', '') == 'pet': MATS0[ast.literal_eval(d.args[0])] = eval(compile(ast.Expression(d.args[1]), 'm', 'eval'), {'GOLD': GOLD})
prepara()
BASE_P = list(PETS)
for n in BASE_P:
    for l in ('som', 'div'): PETS[n + '_' + l] = evolui(n, l)
if __name__ == '__main__':
    if sys.argv[1] == 'previa':
        L = sys.argv[3].split(',') if len(sys.argv) > 3 else BASE_P; W = Image.new('RGB', (len(L) * 190, 4 * 200), (92, 122, 78))
        for x, n in enumerate(L):
            for y, (q, d) in enumerate((('', 'down'), ('', 'right'), ('_som', 'down'), ('_div', 'down'))): m, eq = PETS[n + q]; i = Image.fromarray(quadro(m, eq, 'walk', 0, d, ''), 'RGBA'); i = i.resize((int(i.width * 1.3), int(i.height * 1.3)), Image.LANCZOS); W.paste(i, (x * 190 + (190 - i.width) // 2, y * 200 + 196 - i.height), i)
        W.save(sys.argv[2]); sys.exit()
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); from multiprocessing import Pool
    L = sys.argv[2].split(',') if len(sys.argv) > 2 else BASE_P
    def um(n):
        M = {}
        if n in NOVOS: S = [folha(n, q) for q in ('', 'ar', 'wp')]; w, h = S[0][0].size; A = Image.new('RGBA', (w, h * 3)); [A.paste(s[0], (0, i * h)) for i, s in enumerate(S)]; A.save(f'{out}/{n}.webp', 'WEBP', quality=90, alpha_quality=95, method=6); M[n] = S[0][1]
        S = [folha(n + q) for q in ('_som', '_div')]; w = max(s[0].width for s in S); h = max(s[0].height for s in S); A = Image.new('RGBA', (w, h * 2)); [A.paste(s[0], (0, i * h)) for i, s in enumerate(S)]; A.save(f'{out}/{n}_evo.webp', 'WEBP', quality=88, alpha_quality=92, method=6); M[n + '_som'], M[n + '_div'] = S[0][1], S[1][1]; print(n, flush=True); return M
    with Pool(2) as p: R_ = {}; [R_.update(m) for m in p.imap(um, L)]
    json.dump(R_, open(out + '/meta59.json', 'w'))
