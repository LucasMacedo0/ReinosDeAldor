"""Visuais de pet novos da loja de Eventos (v152): Balão Viajante e Cogumelo Lanterneiro.
uso: skins152.py prev <saida.png> | <pasta assets/mon>"""
import sys, math
import skins130 as S
from skins130 import pet_skin, voa, v, R, nrm, olhos, rot_x, rot_y, rot_z, look_axis

@pet_skin('pet_balao', {'a': '#e84a4a', 'b': '#fff2d8', 'c': '#ffc23a', 'cesto': '#a8703a', 'cesto2': '#7a4c22', 'corda': '#e8d8b0', 'saco': '#d8b880', 'iris': '#2a1a14', 'boch': '#ff9a9a', 'g_f': '#ffb040', 'g_f2': '#fff0a0', 'orelha': '#c8b8a8', 'pelo': '#ece0d0'}, fly=10, ext=(34, 44))
def _(sc, J):
    t, c, k = voa(J, 8); sw = math.sin(t * .9) * 1.4; top = c + v(sw * .8, 15 + k * 1.5, 0)
    for i in range(12):
        g = i * .5236; d = v(math.sin(g), 0, math.cos(g)); m = ('a', 'b', 'c', 'b')[i % 4]
        sc.ell(m, top + d * 3.6 + v(0, .6, 0), (6.3, 8.8, 6.3), k=.25)
        sc.pcone(m, top + d * 5.4 + v(0, -4.4, 0), top + d * 2.2 + v(0, -11.2, 0), 2.6, 1.1, k=.5)
    sc.sphere('c', top + v(0, 9.8, 0), 1.7); sc.torus('c', top + v(0, -11.4, 0), 2.7, .7)
    olhos(sc, top + v(0, -.2, 2.2), 3.4, .4, 7.6, 2.2); sc.ell('iris', top + v(0, -3.2, 9.4), (1.5, .5 + .7 * k, .4))
    for s in (-1, 1): sc.ell('boch', top + v(s * 5.4, -2.2, 7.8), (1.3, .8, .6))
    h = 2.0 + abs(math.sin(t * 5)) * 1.4; sc.pcone('g_f', top + v(0, -13.8, 0), top + v(0, -13.6 + h * 2, 0), 1.7, .2); sc.pcone('g_f2', top + v(0, -13.6, .6), top + v(0, -13 + h, .6), .9, .1)
    b = c + v(0, -4.2, 0)
    for x in (-1, 1):
        for z in (-1, 1): sc.cone('corda', b + v(x * 3.6, 2.6, z * 3.2), top + v(x * 2.0, -11.2, z * 1.8), .36, .36)
    sc.box('cesto', b, (4.4, 3.0, 4.0), rr=1.0); [sc.box('cesto2', b + v(0, y, 0), (4.6, .42, 4.2), rr=.3) for y in (-1.8, 0, 1.8)]; sc.torus('corda', b + v(0, 3.0, 0), 4.2, .75)
    for s in (-1, 1): sc.ell('saco', b + v(s * 5.2, .2, 1.6), (1.4, 1.9, 1.4))
    r = b + v(math.sin(t) * .7, 5.0, 1.6); sc.ell('pelo', r, (2.2, 2.0, 2.0))
    for s in (-1, 1): sc.sphere('orelha', r + v(s * 1.8, 1.8, -.2), 1.15); sc.sphere('iris', r + v(s * .8, .3, 1.8), .42)

@pet_skin('pet_cogumelo', {'cap': '#c8385a', 'cap2': '#e86a80', 'pinta': '#fff4e0', 'pe': '#f4e6cc', 'pe2': '#dcc8a4', 'iris': '#2a1a14', 'boch': '#ff9a9a', 'folha': '#6ab03a', 'pau': '#8a5a30', 'g_l': '#ffe07a', 'g_l2': '#fffbd0', 'ouro': '#e0a83a', 'mini': '#6a8ae0'}, fly=3, ext=(36, 40))
def _(sc, J):
    t, c, k = voa(J, 7); pulo = abs(math.sin(t * 1.4)) * 1.8; c = c + v(0, pulo, 0); w = math.sin(t * 1.4) * .08; M = rot_z(w)
    sc.ell('pe', c, (5.4, 6.0, 5.0)); sc.ell('pe2', c + v(0, -4.2, 0), (5.8, 2.4, 5.2), k=1.6)
    for s in (-1, 1): sc.ell('pe2', c + v(s * 3.0, -6.6 - pulo * .6, 1.4 + s * math.sin(t * 2.8)), (2.4, 1.3, 3.0))
    a = c + v(0, 8.2, 0); sc.ell('cap', a + v(0, 2.2, 0), (11.4, 6.8, 10.6), M=M); sc.ell('cap2', a + v(-1.4, 5.0, 1.4), (7.2, 4.0, 6.6), M=M, k=1.8); sc.ell('pe2', a + v(0, -1.4, 0), (9.6, 1.4, 9.0), M=M, k=.4)
    for x, y, z, r in ((-5.6, 5.6, 5.6, 1.9), (2.6, 6.6, 6.4, 2.2), (7.8, 3.2, 4.4, 1.5), (-9, 2.2, 3, 1.3), (5, 7.6, -3, 2), (-3, 8.6, -2, 1.8), (0, 1.6, 10, 1.5)): sc.ell('pinta', a + v(x, y, z), (r, r * .8, r), k=.2)
    olhos(sc, c + v(0, 1.4, -.6), 2.4, .4, 5.2, 2.0); sc.ell('iris', c + v(0, -1.4, 4.7), (1.2, .4 + .6 * k, .4))
    for s in (-1, 1): sc.ell('boch', c + v(s * 3.8, -.6, 3.4), (1.1, .7, .6))
    m = c + v(7.4, .6 + math.sin(t * 1.4) * .6 + 2 * k, 3.0); sc.cone('pe', c + v(4.6, -.4, 1.6), m, 1.2, 1.0); sc.cone('pau', m + v(0, -6, 0), m + v(0, 7.4, 0), .55, .5); sc.cone('pau', m + v(0, 7.2, 0), m + v(3.4, 7.8, .4), .5, .4)
    l = m + v(3.6, 4.6 + math.sin(t * 2) * .3, .4); sc.ell('g_l', l, (1.9, 2.3, 1.9)); sc.sphere('g_l2', l, 1.2); sc.cyl('ouro', l + v(0, 2.3, 0), 1.7, .5); sc.cyl('ouro', l + v(0, -2.3, 0), 1.7, .5)
    sc.cone('pe', c + v(-4.6, -.4, 1.6), c + v(-7.0, -2.0 + 3 * k, 2.6), 1.2, 1.0)
    f = a + v(5.0, 8.4, -1.0); sc.cone('pe2', f + v(0, -1.6, 0), f + v(.4, 1.8, 0), .7, .6); sc.ell('mini', f + v(.5, 2.6, 0), (2.3, 1.5, 2.2))
    for i in range(4):
        g = t * .8 + i * 1.571; sc.sphere('g_l', c + v(math.cos(g) * 13, 6 + math.sin(g * 2) * 4, math.sin(g) * 8), .6)

S.NOMES[:] = ['pet_balao', 'pet_cogumelo']
if __name__ == '__main__':
    import runpy
    sys.modules['__main__'].__dict__.update(S.__dict__)
    src = open(S.__file__).read().split("if __name__ == '__main__':")[1]
    exec('if 1:' + src, S.__dict__)
