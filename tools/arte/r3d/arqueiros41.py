"""Trajes lendários do arqueiro, cada um com o seu arco (peças e desenho próprios de Reinos de Aldor).
Uso: arqueiros41.py prev → /tmp/pt/arq41.png   |  build → /tmp/of41/<id>.webp e a_arqueira_<arco>.webp"""
import sys, os
import outfits36 as X
from outfits36 import *
K.O.clear(); K.TR = {}
def T6(id_, nome, cores, corpo, cab, semcab, tipo): K.O[id_] = (nome, 'arqueira', 1, cores, corpo, cab, semcab); K.TR[id_] = tipo
# ---------------- peças
def placas(om, ex=[]): return [calca(.7), bota(8.4, .9, 'o_m'), tronco('chest_m', .9, 'long', .7), corpete('chest_m'), joelheira(), fenda('chest', 'o_m', 8.4, 2.3, .8), bracal('chest_m', 1.3, 'o_m'), cinto('o_d'), om, *ex]
def ombro_asa(g='chest_m', rim='o_m', L=5, n=3):   # ombreira em lâminas que sobem
    def f(s, J):
        M = J['headM']
        for k, q in (('R', -1), ('L', 1)):
            c = J['sh' + k] + v(0, 1.4, 0); c = c + M @ v(q * 1.1, .2, .4); s.ell(g, c, (4.7, 3.3, 4.4), M=M); s.torus(rim, c + v(q * .4, -1.7, 0), 4.1, .75, M=M @ rot_z(R(-q * 14)))
            for i in range(n): s.pcone(g if i % 2 == 0 else rim, c + M @ v(q * (1.2 + i * .5), .8 - i * .9, .6 - i * 1.1), c + M @ v(q * (4.8 + i * 1.3), L - i * 2.2, -1.0 - i * .8), 2.0 - i * .2, .2)
    return f
def ombro_cranio(g='o_w'):
    def f(s, J):
        M = J['headM']
        for k, q in (('R', -1), ('L', 1)):
            c = J['sh' + k] + M @ v(q * 2.4, 2.2, 1.6); s.ell('chest_m', c + v(0, -1.6, -.8), (4, 2.2, 3.8), M=M); s.ell(g, c + v(0, .8, 0), (3.8, 3.4, 3.8), M=M); s.box(g, c + M @ v(q * .5, -1.6, 1.8), (1.6, 1.1, 1.1), rr=.4, M=M, k=.3)
            [s.sphere('o_x', c + M @ v(q * .5 + e * 1.5, .6, 3.2), 1.15) for e in (-1, 1)]; [s.pcone(g, c + M @ v(q * (1.2 + e), 2.2, -.8 - e), c + M @ v(q * (3.6 + e * 1.4), 6.4 - e * 1.5, -1.6 - e), 1.1, .1) for e in (0, 1)]
    return f
def fivela_cranio(g='o_w'): return lambda s, J: (s.ell(g, J['waist'] + J['headM'] @ v(0, -.9, 5.6), (2.1, 1.9, 1.3), M=J['headM']), [s.sphere('o_x', J['waist'] + J['headM'] @ v(e * .8, -.7, 6.7), .6) for e in (-1, 1)])
def pano(g='acc', bd='o_m', w=2.1, L=9): return lambda s, J: (s.box(g, J['waist'] + J['headM'] @ v(0, -L * .5 - 1.2, 5.6), (w, L * .5, .5), rr=.4, M=J['headM'] @ rot_x(R(-9))), s.pcone(g, J['waist'] + J['headM'] @ v(0, -L - .6, 6.3), J['waist'] + J['headM'] @ v(0, -L - 3.4, 6.7), w * .9, .1), [s.box(bd, J['waist'] + J['headM'] @ v(e * w, -L * .5 - 1.2, 5.8), (.32, L * .5, .5), rr=.2, M=J['headM'] @ rot_x(R(-9))) for e in (-1, 1)])
def constela(g='g_1'):   # estrelas na capa
    def f(s, J):
        M = J['headM']; a = J['chest'] + M @ v(0, 2, -6.6); b = v(J['waist'][0], 4.4, J['waist'][2] - 9.6)
        for i, (x, t) in enumerate(((-3.4, .1), (2.6, .22), (-.6, .4), (4.4, .5), (-4.8, .58), (1.6, .72), (-2.6, .84), (5.6, .9))): s.sphere(g if i % 3 else 'o_w', a + (b - a) * t + v(x, 0, -.6), .62 if i % 2 else .85)
    return f
def halo(g='g_1', r=8.8): return lambda s, J: (s.torus(g, P_(J)(0, 4.2, -7.0), r, 1.15, M=J['headM'] @ rot_x(R(90))), [s.pcone(g, P_(J)(S_(a) * r, 4.2 + C_(a) * r, -7), P_(J)(S_(a) * (r + l), 4.2 + C_(a) * (r + l), -7), 1.7, .3) for a, l in ((0, 5.6), (1.571, 4), (-1.571, 4), (.785, 2.2), (-.785, 2.2), (2.3, 2.2), (-2.3, 2.2))])
def diadema(g='h_m', gem='g_1', L=5.4): return lambda s, J: (s.torus(g, P_(J)(0, 3.8, -.2), J['D']['hr'] + .6, .85, M=J['headM'] @ rot_x(R(-10))), [s.pcone(g, P_(J)(x, 4.4, J['D']['hr'] + .3 - abs(x) * .28), P_(J)(x * 1.15, 4.6 + l, J['D']['hr'] - .3 - abs(x) * .3), 1.1, .1) for x, l in ((0, L), (2.9, L * .62), (-2.9, L * .62))], s.ell(gem, P_(J)(0, 4.4, J['D']['hr'] + 1.3), (1.0, 1.4, .8), M=J['headM']))
def rosto_escuro(olho='g_1'): return lambda s, J: (s.ell('o_x', P_(J)(0, -.6, J['D']['hr'] * .42), (7.4, 7.8, 6.2), M=J['headM']), [s.ell(olho, P_(J)(q * 3.0, -.3, J['D']['hr'] + 1.6), (1.75, 1.0, .9), M=J['headM'] @ rot_z(R(q * 20))) for q in (-1, 1)])
def testeira(g='h_a', gem='g_1'): return lambda s, J: (s.pcone(g, P_(J)(0, 5.4, J['D']['hr'] + 1.4), P_(J)(0, 1.6, J['D']['hr'] + 2.4), 1.7, .2), [s.cone(g, P_(J)(0, 5.6, J['D']['hr'] + 1.4), P_(J)(q * 6.6, 6.4, J['D']['hr'] * .62), 1.1, .7) for q in (-1, 1)], s.sphere(gem, P_(J)(0, 5.8, J['D']['hr'] + 2.4), 1.05))
def capuz_c(g='hat', ponta=1.0): return lambda s, J: (s.ell(g, P_(J)(0, .6, -.8), (J['D']['hr'] + 1.6, J['D']['hr'] + 1.7, J['D']['hr'] + 1.8), M=J['headM'], k=1), s.pcone(g, P_(J)(0, 6, -4), P_(J)(0, 8.6, -J['D']['hr'] - 3.6 * ponta), 4.4, .4, k=1), s.cone(g, P_(J)(0, -6.4, -1.4), P_(J)(0, -8.6, -2), J['D']['hr'] - .4, J['D']['hr'] - .8, k=.8), s.ell(g, P_(J)(0, -1.4, J['D']['hr'] + 3), (J['D']['hr'] * .9, J['D']['hr'] * .96, 6.4), M=J['headM'], sub=1))
def chifrao(g='h_a', L=1.0, ab=1.0):   # chifres grandes virados para cima
    def f(s, J):
        P = P_(J); r = J['D']['hr']
        for q in (-1, 1):
            pt = [P(q * (r * .62 + S_(t) * 5.6 * L * ab), 5.0 + t * 5.6 * L, -.4 - S_(t) * 1.2) for t in np.linspace(0, 2.1, 8)]; [s.cone(g, pt[i], pt[i + 1], 1.95 - i * .24, 1.7 - i * .24) for i in range(7)]
    return f
def demonio(g='h_a', gl='g_1', d='h_w'):   # elmo com máscara
    def f(s, J):
        P = P_(J); M = J['headM']; r = J['D']['hr']; s.ell('chest_m', P(0, .9, -.6), (r + 1.4, r + 1.5, r + 1.3), M=M); s.ell(g, P(0, -1.4, r * .5), (7.2, 7.4, 6.2), M=M); s.box(g, P(0, 4.6, r + .3), (1.5, 5.2, 1.6), rr=.8, M=M @ rot_x(R(-18)))
        [s.ell('o_x', P(q * 3.3, -.4, r + 1.0), (2.7, 1.9, 1.3), M=M @ rot_z(R(q * 22))) for q in (-1, 1)]; [s.ell('g_2', P(q * 3.2, -.5, r + 2.1), (1.5, .85, .8), M=M @ rot_z(R(q * 22))) for q in (-1, 1)]
        s.box('o_x', P(0, -5.0, r + .7), (3.6, 1.2, 1.2), rr=.5, M=M); [s.pcone(d, P(x, -4.2, r + 1.7), P(x, -6.4, r + 1.7), .85, .2) for x in (-2.2, 2.2)]
    return f
def fogos(g='g_1', n=5, r=11.5, y=2):   # chamas soltas em volta
    def f(s, J):
        sw = J.get('sw', 0)
        for i in range(n): a = i / n * 6.283 + .5 + sw * .22; p = F_(J)(S_(a) * r, y + 3 * S_(a * 2 + sw), C_(a) * r * .55 - 2); s.sphere(g, p, 1.15); s.pcone(g, p, p + v(.5 * S_(sw + i), 3.4, 0), 1.05, .1)
    return f
def gola_alta(g='o_c', bd='o_m'): return lambda s, J: [(s.ell(g, F_(J)(q * 5.0, 6.8, -2.4), (2.7, 5.0, 1.1), M=J['headM'] @ rot_z(R(-q * 24)) @ rot_y(R(q * 36))), s.pcone(bd, F_(J)(q * 6.2, 9.4, -2.3), F_(J)(q * 8.0, 13.0, -3.0), 1.1, .1)) for q in (-1, 1)]
def rubis(g='g_1'): return lambda s, J: (s.ell(g, F_(J)(0, .6, 5.5), (1.35, 1.8, .9), M=J['headM']), [s.sphere(g, J['knee' + k] + v(0, .4, 3.0), .95) for k in 'RL'], [s.sphere(g, J['sh' + k] + J['headM'] @ v(q * 1.6, 1.2, 3.6), .95) for k, q in (('R', -1), ('L', 1))])
def B(**k):   # r = vermelho das placas, p = pétala, l = folha
    e = {n: k.pop(c) for c, n in (('r', 'o_r'), ('p', 'h_p'), ('l', 'h_l')) if c in k}; o = A(k.pop('metal'), k.pop('tec'), k.pop('cap'), **k); o['o_r'] = o['h_r']; o.update(e); 
    if 'o_r' in e: o['h_r'] = e['o_r']
    return o
T6('arq_senhor', 'Senhor Sombrio', B(metal='#54506a', tec='#2e2842', cap='#4a2a78', legs='#33304a', feet='#46425a', acc='#3a2460', hat='#322c48', m='#7c74a0', g='#b45cff', w='#8a84a8', d='#221c30', ha='#6a6484'), placas(ombro_asa('chest_m', 'o_m', 6.4, 3), [pano('acc', 'o_m'), capa(1, 1.5, 'o_c', rasg=True), chamas('g_1', 'g_1', 4, 5.4), rubis('g_1')]), [ombro_asa('chest_m', 'o_m', 6.4, 3), capuz_c(), rosto_escuro(), testeira('h_a', 'g_1'), chifrao('h_a', 1.0, .8)], 1, 'som')
T6('arq_ceifador', 'Ceifador Sombrio', B(metal='#46544f', tec='#24342f', cap='#2a4a42', legs='#2a3632', feet='#3a4642', acc='#1e2e2a', hat='#26403a', m='#74887c', g='#3affa8', w='#e6dcc0', d='#1a221e', ha='#3a4a44'), placas(ombro_cranio(), [pano('acc', 'o_m', 2.4, 9), fivela_cranio(), capa(1, 1.5, 'o_c', rasg=True), fogos('g_1', 5)]), [ombro_cranio(), capuz_c('hat', 1.7), rosto_escuro()], 1, 'som')
T6('arq_carrasco', 'Carrasco de Sangue', B(metal='#54484c', tec='#3a2226', cap='#c0262a', legs='#3a3034', feet='#4a4044', acc='#c8282c', m='#a8443a', g='#ff4a2e', w='#e8d0b0', d='#241a1c', ha='#d8302c'), placas(ombro_asa('chest_m', 'h_a', 6.6, 3), [rachas('g_1'), pano('acc', 'o_m', 2.3, 9), capa(1, 1.5, 'o_c', rasg=True), cachecol('acc', 6), rubis('g_1')]), [ombro_asa('chest_m', 'h_a', 6.6, 3), demonio(), chifrao('h_a', .95, 1.0)], 1, 'san')
# ---------------- arcos: claro (braços), escuro (punho), brilho, espinho, jeito
# ---------------- segunda leva
def elmo_f(g='chest_m', rim='o_m', gl='g_1', asa=None, bico=1):   # elmo fechado com fenda acesa
    def f(s, J):
        P = P_(J); M = J['headM']; r = J['D']['hr']; s.ell(g, P(0, .7, -.4), (r + 1.4, r + 1.6, r + 1.4), M=M); s.ell(g, P(0, -3.2, r * .46), (7.0, 6.0, 6.6), M=M, k=.6)
        s.box('o_x', P(0, -.6, r + 1.0), (5.8, 1.5, 1.6), rr=.5, M=M); s.box('o_x', P(0, -4.0, r + 1.2), (.8, 3.4, 1.2), rr=.3, M=M); [s.ell(gl, P(q * 2.9, -.6, r + 2.3), (1.7, .9, .8), M=M @ rot_z(R(q * 12))) for q in (-1, 1)]
        s.box(rim, P(0, 1.9, r + 1.2), (6.0, .75, 1.1), rr=.4, M=M); s.box(rim, P(0, 5.6, r - .4), (1.0, 4.2, 1.6), rr=.5, M=M @ rot_x(R(-24)))
        if asa: [[s.ell(asa, P(q * (r + 1.5), 2.6 + i * 2.1, -1.2 - i * 1.7), (1.5, 4.2 - i * .5, 1.9), M=M @ rot_x(R(-30 - i * 10)) @ rot_z(R(-q * 10))) for i in range(3)] for q in (-1, 1)]
    return f
def aureola_e(g='g_1'): return lambda s, J: (s.torus(g, P_(J)(0, 14.2, -1), 6.6, .95, M=J['headM'] @ rot_x(R(-10))), [s.pcone(g, P_(J)(0, 14.6, 5.2), P_(J)(0, 14.6, 5.2) + v(x, y, 0), 1.2, .1) for x, y in ((0, 5.4), (0, -2.8), (3, 0), (-3, 0))])
def crista_fogo(g='g_1', g2='h_m'): return lambda s, J: [s.pcone(g if i % 2 == 0 else g2, P_(J)(x, 6.6 - abs(x) * .42, 3.6 - abs(x) * .4), P_(J)(x * 1.55, 6.6 + l, 1.2 - abs(x) * .6), 2.0, .35) for i, (x, l) in enumerate(((0, 11), (3.2, 8.4), (-3.2, 8.4), (6.2, 6.6), (-6.2, 6.6), (8.4, 3.4), (-8.4, 3.4)))]
def ombro_fogo(): return lambda s, J: (ombro_asa('chest_m', 'o_m', 5.4, 3)(s, J), [s.pcone('g_1' if i % 2 else 'h_r', J['sh' + k] + J['headM'] @ v(q * (2.6 + i), 2.6, .8 - i * 1.4), J['sh' + k] + J['headM'] @ v(q * (4.2 + i * 1.9), 9.4 - i * 2.2, -.6 - i * 1.6), 1.5, .1) for k, q in (('R', -1), ('L', 1)) for i in range(3)])
def ombro_leao(): return lambda s, J: (ombro_asa('chest_m', 'o_m', 4.2, 1)(s, J), [(s.ell('o_m', J['sh' + k] + J['headM'] @ v(q * 2.4, 2.4, 2.0), (3.7, 2.7, 2.9), M=J['headM']), s.sphere('g_1', J['sh' + k] + J['headM'] @ v(q * 2.4, 1.2, 5.0), 1.15)) for k, q in (('R', -1), ('L', 1))])
def caveira_r(g='h_w', olho='g_1', mand=True):   # rosto de caveira
    def f(s, J):
        P = P_(J); M = J['headM']; r = J['D']['hr']; s.ell(g, P(0, .6, r * .45), (7.3, 7.0, 6.2), M=M); s.box(g, P(0, -5.4, r * .8), (3.9, 2.6, 2.4), rr=1.2, M=M, k=.6)
        [s.ell('o_x', P(q * 3.0, .2, r + 1.2), (2.5, 2.4, 1.6), M=M) for q in (-1, 1)]; [s.sphere(olho, P(q * 3.0, .1, r + 2.5), 1.15) for q in (-1, 1)]; s.pcone('o_x', P(0, -3.4, r + 2.0), P(0, -1.2, r + 2.0), 1.0, .2)
        s.box('o_x', P(0, -5.3, r + 1.0), (3.2, .55, 1.0), rr=.2, M=M); [s.box('o_x', P(x, -5.3, r + 1.1), (.3, 1.4, .9), rr=.1, M=M) for x in (-1.8, 0, 1.8)]
    return f
def costelas(g='o_w'): return lambda s, J: (s.box(g, F_(J)(0, -.6, 5.6), (.75, 4.2, .6), rr=.3, M=J['headM']), [s.cone(g, F_(J)(q * .6, 1.8 - i * 2.1, 5.9), F_(J)(q * (4.0 - i * .4), .9 - i * 2.1, 4.2), .7, .5) for q in (-1, 1) for i in range(3)])
def coroa_g(g='h_a', gem='g_1'): return lambda s, J: (s.torus(g, P_(J)(0, 5.0, -.4), J['D']['hr'] + .6, 1.1, M=J['headM'] @ rot_x(R(-6))), [(s.pcone(g, P_(J)(S_(a) * 9.2, 5.4, C_(a) * 9.2 - .4), P_(J)(S_(a) * 10.6, 5.4 + l, C_(a) * 10.4 - .4), 1.75, .1)) for a, l in ((0, 8.6), (.8, 6.4), (-.8, 6.4), (1.57, 6.8), (-1.57, 6.8), (2.4, 5), (-2.4, 5), (3.14, 5))], s.sphere(gem, P_(J)(0, 6.2, 10.6), 1.6))
T6('arq_celestial', 'Guardião Celestial', B(metal='#fbf8f0', tec='#e8dcc0', cap='#2a56b0', legs='#dcd6c8', feet='#f8f2e4', acc='#ffffff', m='#eab444', g='#fff0a0', w='#ffffff', d='#b8842e'), placas(ombro_leao(), [pano('acc', 'o_m', 2.3, 9.4), capa(1, 1.5, 'o_c', borda='o_m'), emblema('o_m', 2.2, .4, 'g_1')]), [ombro_leao(), elmo_f(asa='h_w'), aureola_e()], 1, 'div')
T6('arq_fenixsagrada', 'Fênix Sagrada', B(metal='#f4a63a', tec='#9a2a18', cap='#a8201c', legs='#8a3a1a', feet='#e8942e', acc='#ffc04a', m='#ffdf6a', g='#ffb02a', w='#fff0b0', d='#6a1e14'), placas(ombro_fogo(), [pano('acc', 'o_m', 2.2, 9.4), capa(1, 1.5, 'o_c', borda='g_1'), emblema('h_r', 1.9, .4, 'g_1'), fogos('g_1', 5, 12)]), [ombro_fogo(), elmo_f(), crista_fogo()], 1, 'div')
T6('arq_pesadelo', 'Arqueiro Pesadelo', B(metal='#48465c', tec='#2a2636', cap='#33284a', legs='#2c2a3a', feet='#3e3c50', acc='#3a3050', m='#686484', g='#b04cff', w='#9088ac', d='#1c1826', ha='#6c5a94'), placas(ombro_asa('chest_m', 'o_m', 7.4, 3), [pano('acc', 'o_m', 2.2, 9), capa(1, 1.5, 'o_c', rasg=True), cachecol('acc', 4), rubis('g_1'), rachas('g_1')]), [ombro_asa('chest_m', 'o_m', 7.4, 3), elmo_f(), chifrao('h_a', 1.0, 1.15)], 1, 'som')
T6('arq_cacador', 'Caçador de Sangue', B(metal='#7c2a34', tec='#2e2226', cap='#2a2024', legs='#30262a', feet='#5a2028', acc='#8a1e28', m='#a84448', g='#ff3a34', w='#d8403a', d='#1e1618', ha='#6a2028'), placas(ombro_asa('chest_m', 'o_m', 6.6, 3), [pano('acc', 'o_m', 2.2, 9), capa(1, 1.5, 'o_c', rasg=True), gola_alta('o_c', 'chest_m'), rubis('g_1')]), [ombro_asa('chest_m', 'o_m', 6.6, 3), lambda s, J: s.ell('h_a', P_(J)(0, 1, -.8), (J['D']['hr'] + 1.3, J['D']['hr'] + 1.4, J['D']['hr'] + 1.2), M=J['headM']), caveira_r('h_w', 'g_2'), chifrao('h_a', 1.1, 1.0)], 1, 'san')
T6('arq_carmim', 'Senhor do Carmim', B(metal='#8c8c9c', tec='#8a1a24', cap='#b81e2a', legs='#4a4652', feet='#74747f', acc='#a81c28', m='#dcb060', g='#ff3a44', w='#f0e8e0', d='#2a1c20', ha='#c8303a'), placas(ombro_asa('chest_m', 'h_a', 5.0, 2), [tabardo('acc', 3.2, 8), pano('acc', 'o_m', 2.8, 9), capa(1, 1.5, 'o_c', borda='o_m'), rubis('g_1')]), [ombro_asa('chest_m', 'h_a', 5.0, 2), elmo_f(), coroa_g()], 1, 'san')
# ---------------- v63: oito trajes novos no lugar de quatro
def capa_flor(g='h_p', n=9): return lambda s, J: [s.ell(g if i % 3 else 'o_w', J['chest'] + J['headM'] @ v(0, 2, -6.8) + (v(J['waist'][0], 4.4, J['waist'][2] - 9.8) - J['chest'] - J['headM'] @ v(0, 2, -6.8)) * t + v(x, 0, -.7), (1.25, 1.0, .6)) for i, (x, t) in enumerate(((-3.6, .1), (2.8, .2), (-.4, .34), (4.6, .46), (-5, .54), (1.4, .66), (-2.8, .78), (5.8, .86), (.6, .94))[:n])]
def kabuto():   # elmo de samurai com lua dourada e máscara
    def f(s, J):
        P = P_(J); M = J['headM']; r = J['D']['hr']; s.ell('chest_m', P(0, 1.6, -.5), (r + 1.5, r + 1.4, r + 1.5), M=M)
        for i, (y, w) in enumerate(((-1.0, 3.2), (-3.4, 4.6), (-5.6, 5.8))):   # saia de placas dos lados e atrás
            for a in np.linspace(.95, 5.33, 13): s.box('chest_m' if i % 2 == 0 else 'o_r', P(S_(a) * (r + w - 1), y, C_(a) * (r + w - 1.4) - .8), (2.4, 1.25, 1.0), rr=.5, M=M @ rot_y(a) @ rot_x(R(-24)))
        s.box('o_m', P(0, 2.6, r + 1.2), (7.4, .9, 1.4), rr=.5, M=M); [s.pcone('o_m', P(q * 7.6, 2.6, r - 2), P(q * 12.4, 6.6, r - 4), 2.0, .4) for q in (-1, 1)]
        pts = [(P(q * (1.2 + S_(t) * 9.6), 4.8 + t * 6.2, r + 1.4 - t * 1.0)) for q in (-1, 1) for t in np.linspace(0, 2.0, 8)]; [s.cone('h_m', pts[k * 8 + i], pts[k * 8 + i + 1], 1.55 - i * .15, 1.4 - i * .15) for k in (0, 1) for i in range(7)]; s.sphere('g_1', P(0, 5.0, r + 2.4), 1.6)
        s.ell('o_x', P(0, -.4, r * .5), (6.8, 3.6, 6.2), M=M); s.ell('o_r', P(0, -4.6, r * .52), (6.6, 4.4, 6.4), M=M, k=.6); [s.ell('g_1', P(q * 2.9, -.5, r + 1.4), (1.6, .85, .8), M=M @ rot_z(R(q * 14))) for q in (-1, 1)]; s.box('o_x', P(0, -5.0, r + 1.4), (3.0, .7, .8), rr=.3, M=M); [s.pcone('h_w', P(q * 2.2, -4.7, r + 2), P(q * 2.4, -2.9, r + 2.2), .6, .1) for q in (-1, 1)]
    return f
def ombro_placa(g='chest_m', g2='o_r', rim='o_m'):   # ombreiras de placas amarradas
    def f(s, J):
        M = J['headM']
        for k, q in (('R', -1), ('L', 1)):
            for i in range(4): c = J['sh' + k] + M @ v(q * (2.6 + i * .85), 2.2 - i * 2.3, .3); s.box(g if i % 2 == 0 else g2, c, (3.9, 1.35, 4.4), rr=.6, M=M @ rot_z(R(-q * (22 + i * 4))))
            s.box(rim, J['sh' + k] + M @ v(q * 2.0, 3.8, .3), (3.6, .6, 4.2), rr=.4, M=M @ rot_z(R(-q * 20)))
    return f
def elmo_dragao():   # crânio de dragão aberto: a boca do bicho emoldura o rosto aceso
    def f(s, J):
        P = P_(J); M = J['headM']; r = J['D']['hr']; s.ell('chest_m', P(0, 1.2, -1.0), (r + 1.5, r + 1.5, r + 1.5), M=M); s.ell('o_x', P(0, -2.8, r * .45), (7.2, 5.4, 6.2), M=M); [s.ell('g_1', P(q * 2.9, -2.4, r + 1.6), (1.7, .85, .8), M=M @ rot_z(R(q * 18))) for q in (-1, 1)]
        s.ell('chest_m', P(0, 4.4, r - 1.2), (6.2, 2.5, 4.6), M=M, k=1.2); s.ell('h_a', P(0, 3.2, r + .6), (5.6, 1.0, 3.4), M=M, k=.5); [s.pcone('o_w', P(x, 2.6, r + 3.2 - abs(x) * .45), P(x * 1.03, -.6 - (abs(x) > 4) * 1.4, r + 3.0 - abs(x) * .45), .95, .1) for x in (-4.8, -2.4, 0, 2.4, 4.8)]
        [s.ell('g_1', P(q * 4.2, 6.4, r + 1.4), (1.7, .95, .9), M=M @ rot_z(R(q * 26))) for q in (-1, 1)]; [s.pcone('chest_m', P(q * 3.0, 7.4, r + .4), P(q * 7.2, 10.2, r - 2.4), 1.4, .2) for q in (-1, 1)]
        for q in (-1, 1):
            pt = [P(q * (5.8 + t * 5.2), 6.0 + t * 4.6 + t * t * .9, -2.4 - t * 3.4) for t in np.linspace(0, 1.7, 7)]; [s.cone('h_a', pt[i], pt[i + 1], 2.7 - i * .4, 2.3 - i * .4) for i in range(6)]; [s.pcone('h_a', P(q * (r - .4), -.6 - i * 3.0, -1.2), P(q * (r + 5.4 - i), .8 - i * 3.6, -4.2), 1.7 - i * .2, .2) for i in range(3)]; s.ell('chest_m', P(q * (r - 1.6), -5.2, 3.4), (2.2, 4.2, 4.6), M=M, k=1)
        [s.pcone('o_m', P(0, 9.6 - i * 3.6, -4 - i * 2.4), P(0, 13.8 - i * 4.6, -7.6 - i * 3.2), 1.7, .2) for i in range(3)]
    return f
def escamas(g='o_m'): return lambda s, J: [s.ell(g if (i + j) % 2 else 'chest_m', F_(J)(x, 3.2 - i * 2.1, 5.4 - abs(x) * .28), (1.35, 1.25, .8), M=J['headM']) for i in range(4) for j, x in enumerate((-3.6, -1.2, 1.2, 3.6) if i % 2 else (-2.4, 0, 2.4))]
def cabeca_lobo(g='hat', g2='h_w'):   # pele de lobo na cabeça, com o rosto à mostra
    def f(s, J):
        P = P_(J); M = J['headM']; r = J['D']['hr']; s.ell(g, P(0, 1.8, -1.6), (r + 1.9, r + 1.8, r + 1.6), M=M, k=1); s.ell(g, P(0, 6.4, r * .55), (6.4, 3.4, 5.6), M=M, k=1.4); s.ell(g2, P(0, 5.2, r + 2.4), (3.5, 2.3, 4.2), M=M, k=1.2); s.sphere('o_x', P(0, 6.0, r + 6.2), 1.35)
        [s.ell('g_1', P(q * 3.6, 7.8, r + 1.4), (1.35, .95, .9), M=M @ rot_z(R(q * 20))) for q in (-1, 1)]; [s.pcone('o_w', P(q * 2.6, 3.8, r + 4.4), P(q * 2.6, 1.4, r + 4.4), .8, .1) for q in (-1, 1)]
        for q in (-1, 1): s.pcone(g, P(q * 6.2, 7.6, -1.6), P(q * 8.8, 16.2, -2.6), 3.5, .4); s.pcone(g2, P(q * 6.3, 8.2, -.2), P(q * 8.4, 14.2, -1.2), 2.0, .2); [s.pcone(g if i % 2 else g2, P(q * (r + .4), 1 - i * 3.0, -1 - i), P(q * (r + 4.0 - i * .4), -2.4 - i * 3.0, -1.4 - i), 2.3, .3) for i in range(3)]
        [s.pcone(g, P(x, -2.2, -r), P(x * 1.4, -9.4, -r - 1.4), 3.0, .4) for x in (-5, 0, 5)]
    return f
def pelo(g='o_w'): return lambda s, J: [s.pcone(g if i % 3 else 'hat', F_(J)(S_(a) * 5.8, 6.4, C_(a) * 4.8), F_(J)(S_(a) * 11.2, 3.2 + 1.8 * (i % 2), C_(a) * 8.2), 3.0, .3) for i, a in enumerate(np.linspace(0, 6.283, 17)[:-1])]
def coroa_folha(): return lambda s, J: (s.torus('h_m', P_(J)(0, 3.8, -.2), J['D']['hr'] + .6, .9, M=J['headM'] @ rot_x(R(-8))), [s.ell('h_l' if i % 2 else 'h_m', P_(J)(S_(a) * 9.8, 5.6 + (i % 2) * 1.4, C_(a) * 9.4 - .3), (1.3, 3.1, .8), M=J['headM'] @ rot_y(a) @ rot_z(R(24 if i % 2 else -24))) for i, a in enumerate(np.linspace(0, 6.283, 13)[:-1])], s.sphere('g_1', P_(J)(0, 5.0, 10.4), 1.6))
def asas_fada(): return lambda s, J: [(s.ell('g_1', F_(J)(q * 8.6, 5.6 - i * 7.4, -6.6), (6.2 - i * 1.6, 3.1 - i * .5, .5), M=J['headM'] @ rot_z(R(q * (34 - i * 62)))), s.ell('h_w', F_(J)(q * 8.4, 5.6 - i * 7.4, -7.0), (3.6 - i, 1.5, .5), M=J['headM'] @ rot_z(R(q * (34 - i * 62))))) for q in (-1, 1) for i in (0, 1)]
def raio_t(g='g_1'):   # raios em pé no alto do elmo e nos ombros
    def z(s, a, d, L, r): n = [a, a + d * L * .4 + v(1.5, 0, 0), a + d * L * .5 + v(-1.5, 0, 0), a + d * L]; s.cone(g, n[0], n[1], r, r * .8); s.cone(g, n[1], n[2], r * .8, r * .7); s.pcone(g, n[2], n[3], r * .8, .1)
    return lambda s, J: [z(s, P_(J)(q * 6.4, 6.2, -1), J['headM'] @ v(q * .55, 1, -.15), 12, 1.6) for q in (-1, 1)] + [z(s, P_(J)(0, 8.6, 3), J['headM'] @ v(0, 1, 0), 9, 1.7)]
def coroa_gelo(): return lambda s, J: (s.torus('h_m', P_(J)(0, 4.4, -.2), J['D']['hr'] + .7, 1.0, M=J['headM'] @ rot_x(R(-8))), [s.pcone('g_1' if i % 2 else 'h_w', P_(J)(S_(a) * 9.4, 4.8, C_(a) * 9.2 - .3), P_(J)(S_(a) * 11.4, 5.4 + (12.5 if i == 0 else 9.5 if i in (1, 12) else 5.6 + (i % 2) * 2.4), C_(a) * 11.0 - .5), 1.9, .1) for i, a in enumerate(np.linspace(0, 6.283, 14)[:-1])], s.ell('g_2', P_(J)(0, 5.0, 10.6), (1.3, 1.9, .9), M=J['headM']))
def ombro_gelo(): return lambda s, J: (ombro_asa('chest_m', 'o_m', 4, 1)(s, J), [s.pcone('g_1' if i % 2 else 'h_w', J['sh' + k] + J['headM'] @ v(q * (1.6 + i), 2.2 - i * .8, .8 - i * 1.3), J['sh' + k] + J['headM'] @ v(q * (4.4 + i * 2.2), 11 - i * 2.6, -.4 - i * 1.8), 1.8, .1) for k, q in (('R', -1), ('L', 1)) for i in range(4)])
def nemes():   # toucado listrado com serpente
    def f(s, J):
        P = P_(J); M = J['headM']; r = J['D']['hr']
        for i, a in enumerate(np.linspace(-1.5, 1.5, 11)): s.cone('h_m' if i % 2 else 'hat', P(S_(a) * 3.4, 9.6 - abs(a) * .8, 3), P(S_(a) * (r + 2.6), 1.6, -1.6 + C_(a) * 1.5), 2.3, 2.3); s.cone('h_m' if i % 2 else 'hat', P(S_(a) * (r + 2.6), 1.6, -2.0), P(S_(a) * (r + 1.8), -8.4, -3.4), 2.3, 2.0)
        s.ell('hat', P(0, 1.6, -1.8), (r + 1.4, r + 1.0, r + .8), M=M); [s.torus('h_m', P(0, 1.6 + y, -2.0 - 3.6 * (y < 3)), (r + 1.3) * (1 - (y / (r + 1.0)) ** 2) ** .5 - 1.4 * (y < 3), .9, M=M) for y in (-5.4, -1.8, 1.8, 5.2)]
        for q in (-1, 1): [s.box('h_m' if i % 2 else 'hat', P(q * (r - .2 - i * .16), -2.4 - i * 2.1, 3.4 + i * .5), (2.5, 1.12, 1.7), rr=.4, M=M) for i in range(6)]
        s.torus('h_m', P(0, 4.0, 0), r + .7, 1.1, M=M @ rot_x(R(-8))); s.cone('h_m', P(0, 4.4, r + 1), P(0, 8.0, r + 3), 1.3, 1.2); s.ell('g_1', P(0, 9.6, r + 3.2), (2.4, 2.7, 1.2), M=M); s.sphere('o_r', P(0, 10.0, r + 4.3), .9); s.pcone('h_m', P(0, -7.6, r - 1.4), P(0, -12.4, r - .4), 1.4, .8)
        [s.ell('o_x', P(q * 4.9, -.9, r - .1), (1.8, .5, .7), M=M @ rot_z(R(-q * 14))) for q in (-1, 1)]
    return f
def peitoral(): return lambda s, J: [s.box(('o_m', 'g_1', 'o_r')[i % 3] if j else 'o_m', F_(J)(S_(a) * (4.0 + j * 2.2), 5.2 - C_(a) * (1.4 + j * 1.7), 4.6 + j * .5 - abs(S_(a)) * 1.4), (1.0, 1.1, .7), rr=.3, M=J['headM'] @ rot_z(-a * .6)) for j in range(3) for i, a in enumerate(np.linspace(-1.35, 1.35, 7 + j * 2))]
def capuz_estrela(): return lambda s, J: (capuz_c('hat', 2.0)(s, J), s.torus('h_m', P_(J)(0, -1.0, J['D']['hr'] * .72), 8.6, .8, M=J['headM'] @ rot_x(R(82))), [s.sphere('o_w' if i % 2 else 'g_1', P_(J)(S_(a) * 10.4, 4.6 + 2.4 * C_(a * 2.3), C_(a) * 9.4 - 1.6), .75) for i, a in enumerate(np.linspace(1.2, 5.1, 9))])
def estrelas_h(): return lambda s, J: [[s.pcone('g_1', P_(J)(S_(a) * 14, 5 + C_(a) * 14, -6), P_(J)(S_(a) * 14 + S_(b) * l, 5 + C_(a) * 14 + C_(b) * l, -6), 1.0, .1) for b, l in ((0, 3.6), (1.571, 2.6), (3.142, 3.6), (-1.571, 2.6))] for a in (-1.35, -.68, 0, .68, 1.35)] + [s.cone('h_m', P_(J)(S_(a) * 14, 5 + C_(a) * 14, -6.4), P_(J)(S_(a + .67) * 14, 5 + C_(a + .67) * 14, -6.4), .5, .5) for a in (-1.35, -.68, 0, .68)]
T6('arq_cerejeira', 'Xogum da Cerejeira', B(metal='#2e2a38', tec='#8a1c2c', cap='#c02a3c', legs='#2a2430', feet='#322c3a', acc='#d8344a', m='#e8b84a', g='#ff9ac4', w='#fff0f6', d='#1c1620', r='#c8283c', p='#ffb0cc'), [calca(.7), bota(8.4, .9, 'o_m'), tronco('chest_m', .9, 'long', .7), corpete('chest_m'), joelheira(), fenda('chest', 'o_m', 8.4, 2.3, .8), bracal('chest_m', 1.3, 'o_r'), cinto('acc'), ombro_placa(), pano('acc', 'o_m', 2.3, 9.4), laco('acc'), capa(1, 1.5, 'o_c', borda='o_m'), capa_flor(), fogos('g_1', 6, 12, 1)], [ombro_placa(), kabuto()], 1, 'san')
T6('arq_draconico', 'Matador de Dragões', B(metal='#8a2a22', tec='#3a1a18', cap='#6a1c16', legs='#40201c', feet='#6c241c', acc='#d8621e', m='#f0a83a', g='#ffd23a', w='#ffeccc', d='#2a120c', ha='#ecd8b0'), placas(ombro_asa('chest_m', 'h_a', 7.2, 3), [escamas(), pano('acc', 'o_m', 2.3, 9), capa(1, 1.5, 'o_c', rasg=True), espinhos('h_a'), chamas('g_1', 'g_1', 4, 5)]), [ombro_asa('chest_m', 'h_a', 7.2, 3), elmo_dragao()], 1, 'san')
T6('arq_alfa', 'Lobo Alfa do Norte', B(metal='#7c8ca8', tec='#3c4a64', cap='#dfe6f2', legs='#46506a', feet='#5c6a86', acc='#3a5a8c', hat='#e8eef8', m='#c0ccde', g='#6ad4ff', w='#ffffff', d='#3a3240'), placas(ombro_asa('chest_m', 'o_m', 4.6, 2), [pano('acc', 'o_m', 2.3, 9), capa(1, 1.5, 'o_c', rasg=True), pelo(), rubis('g_1')]), [cabeca_lobo(), olhos('g_1', .7, -.6)], 1, 'div')
T6('arq_feerico', 'Rei Feérico', B(metal='#5ea84a', tec='#2c6a44', cap='#2a7a50', legs='#3c5a34', feet='#6a4a2a', acc='#a8dc5a', m='#f0cc5a', g='#c8ffb0', w='#fff8e0', d='#6a4a2a', l='#8ae05a', r='#ff8ac0'), placas(ombro_asa('chest_m', 'o_m', 5.6, 3), [pano('acc', 'o_m', 2.4, 9.4), capa(1, 1.5, 'o_c', borda='o_m'), asas_fada(), orbes('g_1', 5, 12), rubis('g_1')]), [ombro_asa('chest_m', 'o_m', 5.6, 3), galhada('h_w', 1.15), coroa_folha(), rosas('h_r', 'h_l', 6)], 0, 'div')
T6('arq_tempestade', 'Senhor da Tempestade', B(metal='#3c62b8', tec='#22325e', cap='#26408c', legs='#2a3a64', feet='#34549c', acc='#ffd84a', m='#f4d25a', g='#8af4ff', w='#ffffff', d='#1c2644'), placas(ombro_asa('chest_m', 'o_m', 7.0, 3), [pano('acc', 'o_m', 2.2, 9), capa(1, 1.5, 'o_c', borda='g_1'), rachas('g_1'), rubis('g_1'), fogos('g_1', 6, 12.5, 1)]), [ombro_asa('chest_m', 'o_m', 7.0, 3), elmo_f(asa='h_w'), raio_t()], 1, 'div')
T6('arq_estelar', 'Vigia das Estrelas', B(metal='#3a3f8c', tec='#20245a', cap='#23286c', legs='#2a2e60', feet='#3c4290', acc='#4a54b8', hat='#282e78', m='#f4cc6a', g='#fff0a8', w='#ffffff', d='#8a6a34'), placas(ombro_asa('chest_m', 'o_m', 5.4, 2), [pano('acc', 'o_m', 2.4, 9.4), capa(1, 1.5, 'o_c', borda='o_m'), constela(), emblema('g_1', 2.0, .4, 'o_w')]), [ombro_asa('chest_m', 'o_m', 5.4, 2), capuz_estrela(), rosto_escuro(), estrelas_h()], 1, 'div')
T6('arq_inverno', 'Soberano do Inverno', B(metal='#cfe8f8', tec='#5a9ccc', cap='#4a94d0', legs='#8ab8dc', feet='#d8eefa', acc='#eaf6ff', m='#eef8ff', g='#8ae4ff', w='#ffffff', d='#3a6a9a'), placas(ombro_gelo(), [pano('acc', 'o_m', 2.4, 9.4), capa(1, 1.5, 'o_c', borda='o_w'), pelo(), rubis('g_2'), fogos('o_w', 6, 12.5, 1)]), [ombro_gelo(), coroa_gelo(), olhos('g_1', .6, -.6)], 0, 'div')
T6('arq_faraonico', 'Faraó do Sol', B(metal='#f0b838', tec='#f6ecd4', cap='#1f7a94', legs='#f0e4c8', feet='#d89a2c', acc='#1f8aa4', hat='#1c5e9a', m='#ffd45a', g='#5af0e0', w='#fff8e4', d='#9a6a24', r='#e04a34'), placas(ombro_leao(), [peitoral(), pano('acc', 'o_m', 2.7, 10), capa(1, 1.5, 'o_c', borda='o_m')]), [ombro_leao(), sol('g_1', 'h_m', 10.5, 14), nemes()], 1, 'div')
for _k, _c in (('arq_inverno', '#3a9aff'),): K.O[_k][3]['g_2'] = _c
for _k in ('arq_carrasco', 'arq_cacador'): K.O[_k][3]['g_2'] = '#ffe45a'
# arcos de bonecos (NPC); o arco do jogador é desenhado pelo jogo (pintura/arcos63.py)
AR = {'senhor': ('#6a6288', '#2a2240', '#c070ff', '#54497a', 'raio'), 'ceifador': ('#f0e6c8', '#3a4a40', '#3affa8', '#d8ccaa', 'osso'), 'carrasco': ('#d8442e', '#4a1a18', '#ff5a3a', '#e8c8a0', 'garra'),
 'celestial': ('#fff4d8', '#b8842e', '#fff0a0', '#ffc84a', 'asa'), 'fenixsagrada': ('#ffb03a', '#8a2416', '#ffe06a', '#ff6a24', 'fogo'), 'pesadelo': ('#5c5478', '#241e34', '#b85cff', '#7a5cb0', 'raio'), 'cacador': ('#ecdcb8', '#5a1a20', '#ff3a34', '#d8c49a', 'cipo'), 'carmim': ('#d83844', '#5a4a54', '#ff5a60', '#ff8a8a', 'gema'),
 'cerejeira': ('#d8344a', '#2a1c22', '#ff9ac4', '#ffc0d8', 'cipo'), 'draconico': ('#d8621e', '#4a1c14', '#ffd23a', '#ecd8b0', 'garra'), 'alfa': ('#e8eef8', '#3c4a64', '#6ad4ff', '#c0ccde', 'garra'), 'feerico': ('#8a6a3a', '#4a3420', '#c8ffb0', '#8ae05a', 'cipo'), 'tempestade': ('#3c62b8', '#22325e', '#8af4ff', '#ffd84a', 'raio'), 'estelar': ('#4a54b8', '#20245a', '#fff0a8', '#f4cc6a', 'gema'), 'inverno': ('#cfe8f8', '#5a9ccc', '#8ae4ff', '#ffffff', 'gema'), 'faraonico': ('#f0b838', '#1f7a94', '#5af0e0', '#ffd45a', 'asa')}
def pele41(cls, pl):
    if pl not in AR: return X.pele36(cls, pl)
    cl, es, br, esp, jt = AR[pl]; m = {}
    for k in list(FIX) + ['w_rn', 'w_sk', 'w_br', 'w_lim']:
        if k.startswith('w_'): m[k] = (ramp(hx(br)), 1.7) if k in K.BRI or k in ('w_br', 'w_string') else (ramp(hx(esp)), .9) if k in ('w_sk', 'w_gold') else (ramp(hx(cl)), .9) if k in K.CLARO or k in ('w_lim', 'w_wood2', 'w_wood') else (ramp(hx(es)), .4)
    def f(s, J):
        n0 = len(s.prims); W2.add_weapon(s, J, cls); c = J['wrL'] + J['fdirL'] * 1.3; fw = J['headM'] @ v(0, 0, 1); hold = J['P'].get('hold'); t = J['P'].get('draw', 0); atira = hold == 'shoot' and t > .05
        flecha = s.prims[n0 + 21:len(s.prims) - 8] if atira and t <= 1 else []; s.prims[n0:] = flecha   # só a flecha do arco comum; o arco é novo e não tem aljava (a capa cobre as costas)
        def pt(a): k = abs(a) / 1.4; return c + v(0, 14.6 * S_(a), 0) + fw * (7.4 * (C_(a) - 1) + 1.4 + max(0, k - .74) * 13)
        pp = [pt(a) for a in np.linspace(-1.4, 1.4, 15)]; lim = list(zip(pp[:-1], pp[1:])); nk = J['wrR'] + J['fdirR'] * 1.3 if atira else (pp[2] + pp[-3]) / 2
        s.cone('w_string', pp[2], nk, .42, .42); s.cone('w_string', nk, pp[-3], .42, .42)
        for i, (a, b) in enumerate(lim):   # braços mais grossos, em lâmina
            u = abs(i - 6.5) / 6.5; d = norm(b - a); o = fw if u < .8 else norm(fw + d * (1 if i > 6 else -1)); q = 1 if i > 6 else -1
            s.cone('w_lim' if u > .2 else 'w_leather', a + fw * .3, b + fw * .3, 1.5 - u * .45, 1.5 - u * .45)
            if jt == 'asa' and i in (1, 3, 5, 8, 10, 12): s.pcone('w_sk' if i in (3, 10) else 'w_lim', (a + b) / 2, (a + b) / 2 + fw * (4.2 - u * 1.2) + v(0, q * 3.4, 0), 1.35, .1)
            if jt == 'raio' and i in (1, 3, 5, 8, 10, 12): s.pcone('w_sk', (a + b) / 2, (a + b) / 2 + fw * 4.4 + v(0, q * (2.4 if i % 2 else -1), 0), 1.4, .1)
            if jt == 'raio' and i in (2, 4, 9, 11): p = (a + b) / 2 + fw * 1.4; s.cone('w_br', p, p + fw * 2.2 + v(0, 1.4 * q, 0), .55, .45); s.cone('w_br', p + fw * 2.2 + v(0, 1.4 * q, 0), p + fw * 2.0 + v(0, 3.8 * q, 0), .45, .2)
            if jt == 'osso' and i in (1, 3, 5, 8, 10, 12): s.sphere('w_sk', a + fw * .5, 1.75)
            if jt == 'osso' and i in (2, 11): s.pcone('w_sk', a, a + fw * 4.6 + v(0, q * 1.2, 0), 1.2, .1)
            if jt == 'fogo' and i in (1, 3, 5, 8, 10, 12): s.pcone('w_br' if i in (3, 10) else 'w_sk', (a + b) / 2, (a + b) / 2 + fw * (4.6 - u) + v(0, q * 3.6, 0), 1.5, .1)
            if jt == 'gema' and i in (1, 3, 5, 8, 10, 12): p = (a + b) / 2 + fw * .8; s.pcone('w_br', p, p + fw * (3.8 + (1 - u) * 1.4) + v(0, q * 1.4, 0), 1.6, .1)
            if jt == 'cipo': p = (a + b) / 2; s.sphere('w_br', p + fw * (1.7 if i % 2 else -1.5), .85); (s.pcone('w_sk', p, p + fw * 3.8 + v(0, q * 2.4, 0), 1.2, .1) if i in (2, 5, 8, 11) else None)
            if jt == 'garra' and i in (1, 3, 5, 8, 10, 12): s.pcone('w_sk', (a + b) / 2, (a + b) / 2 + fw * (3.6 + u) + v(0, q * 2.8, 0), 1.25, .1)
        for q, P in ((-1, lim[0][0]), (1, lim[-1][1])):   # pontas
            s.pcone('w_sk', P - v(0, q * .6, 0), P + v(0, q * 4.6, 0) + fw * (1.0 if jt != 'garra' else 2.8), 1.5, .1); s.sphere('w_br', P + fw * .8, 1.05)
        s.sphere('w_br', c + fw * 2.2, 1.35)
        if jt in ('asa',): [s.pcone('w_br', c + fw * 5.2 + v(0, y, 0), c + fw * 5.2 + v(0, y + e, 0), .75, .1) for y in (-7.5, 7.5) for e in (1.9, -1.9)]
        if jt == 'osso': [s.pcone('w_br', c + fw * 5.4 + v(0, y, 0), c + fw * 5.4 + v(0, y + 3.2, 0), 1.1, .1) for y in (-6.5, 5.5)]
        parado = J['P'].get('hold') != 'shoot'; novo = s.prims[n0:]; velho = s.prims[:n0]; s.prims = novo; 
        if parado: s.transform(rot_y(R(70 if VIRA[0] in ('down', 'up') else 0)), (3.2 if VIRA[0] == 'down' else -3.2 if VIRA[0] == 'up' and 0 else 3.2 if VIRA[0] == 'up' else 0, 3.4, 0), c)
        s.prims = velho + s.prims
    return f, m
VIRA = ['down']; _qa = K.quadro_arma
def quadro_arma41(cls, pl, bt, anim, f, d, hurt=0): VIRA[0] = d; return _qa(cls, pl, bt, anim, f, d, hurt)
K.quadro_arma = quadro_arma41
K.arma_pele = pele41
PAR = [('arq_' + a, a) for a in AR]; CORPO = {'arq_inverno': 'female', 'arq_feerico': 'female'}
def compoe(k, pl, bt, a, f, d, cab=None):
    C, H, br, J = K.quadro(k, bt, a, f, d); im = Image.new('RGBA', (64, 64)); p, q = pele(J, bt, d); w, _ = K.quadro_arma('arqueira', pl, bt, a, f, d); wi = Image.fromarray(w, 'RGBA')
    if d == 'up': im.alpha_composite(wi)
    im.alpha_composite(p); im.alpha_composite(Image.fromarray(C, 'RGBA')); im.alpha_composite(q)
    if not K.O[k][6]: g, dep, n, nm = render_frame([add_body, add_head, lambda s, J: add_hair(s, J, 'long' if bt == 'female' else 'plain')], J, DIRS[d]); im.alpha_composite(Image.fromarray(paint(g, dep, n, nm, {'hair': (ramp(hx(cab)), .3)}, {'hair'}), 'RGBA'))
    im.alpha_composite(Image.fromarray(H, 'RGBA')); (d != 'up') and im.alpha_composite(wi); return im
def linha(q):
    k, pl = q; W = Image.new('RGBA', (64 * 6, 64), (70, 96, 58, 255)); bt = CORPO.get(k, 'male'); cab = {'arq_feerico': '#c8843a'}.get(k, '#e8f0fa')
    for x, (a, d, f) in enumerate((('walk', 'down', 0), ('walk', 'right', 3), ('walk', 'up', 0), ('shoot', 'right', 8), ('shoot', 'down', 8), ('shoot', 'left', 5))): W.alpha_composite(compoe(k, pl, bt, a, f, d if d in DIRS else 'right', cab), (x * 64, 0))
    return W
def faz(j):
    if j[0] == 't': K.monta(j[1])
    else: X.armas36(('arqueira', j[1]))
if __name__ == '__main__':
    from multiprocessing import Pool
    if sys.argv[1] == 'prev':
        L = Pool(2).map(linha, [q for q in PAR if q[1] in sys.argv[2:]] or PAR[8:] if sys.argv[2:] else PAR); W = Image.new('RGBA', (384, 64 * len(L))); [W.paste(l, (0, i * 64)) for i, l in enumerate(L)]; W.resize((W.width * 4, W.height * 4), 0).save('/tmp/pt/arq41.png')
    else: Pool(2).map(faz, [('t', k) for k, p in PAR if not sys.argv[2:] or p in sys.argv[2:]] + [('a', p) for p in AR if not sys.argv[2:] or p in sys.argv[2:]], chunksize=1)
