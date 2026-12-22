"""12 trajes lendários da sacerdotisa, cada um com o seu cajado (peças e desenho próprios de Reinos de Aldor).
Uso: sacerdotisas43.py prev → /tmp/pt/m1.png e m2.png   |  build [nomes] → /tmp/of/<id>.webp e a_sacerdotisa_<cajado>.webp"""
import sys, os
import magos42 as M42
from magos42 import *
K.O.clear(); K.TR.clear(); CLS = 'sacerdotisa'
def T8(id_, nome, tipo, semcab, cores, corpo, cab): K.O['sac_' + id_] = (nome, CLS, 1, cores, corpo, cab, semcab); K.TR['sac_' + id_] = tipo
# ---------------- peças
def veu_c(g='hat', bd='h_m'): return lambda s, J: (s.ell(g, P_(J)(0, 1.4, -1.0), (J['D']['hr'] + 1.7, J['D']['hr'] + 1.4, J['D']['hr'] + 1.6), M=J['headM'], k=1), s.ell(g, P_(J)(0, -8, -5.4), (9.0, 11, 4.4), M=J['headM'], k=1.4), [s.cone(g, P_(J)(q * 8.6, 1, 1.4), P_(J)(q * 8.0, -12, 1.6), 2.4, 2.8, k=.8) for q in (-1, 1)], s.box(g, P_(J)(0, -5.0, J['D']['hr'] * .55 + 4), (J['D']['hr'] * .80, 8.4, 6.8), rr=2.4, M=J['headM'], sub=1), s.torus(bd, P_(J)(0, 3.4, -.2), J['D']['hr'] + 1.6, .7, M=J['headM'] @ rot_x(R(-12))))
def flores(g='o_w', n=6, r=12.6): return lambda s, J: [([s.ell(g, p + v(S_(b) * 1.5, C_(b) * 1.5, 0), (1.1, 1.1, .7)) for b in np.arange(0, 6.2, 1.257)], s.sphere('o_m', p + v(0, 0, .8), .9)) for i in range(n) for a in [i / n * 6.283 + .7] for p in [F_(J)(S_(a) * r, 4 - (i % 3) * 5 + S_(J.get('sw', 0) + i), C_(a) * r * .5)]]
def gotas(g='g_1', n=6, r=12.4): return lambda s, J: [(s.sphere(g, p, 1.45), s.pcone(g, p + v(0, .4, 0), p + v(0, 4.0, 0), 1.35, .1)) for i in range(n) for a in [i / n * 6.283 + .5] for p in [F_(J)(S_(a) * r, 5 - (i % 3) * 5 + S_(J.get('sw', 0) + i * 2), C_(a) * r * .5)]]
def anel_runas(g='g_1', r=12.6, y=-4): return lambda s, J: (s.torus(g, F_(J)(0, y, 0), r, .5, M=rot_z(R(12)) @ rot_x(R(8))), [s.box(g, F_(J)(S_(a) * r, y + S_(a) * r * .21 + 1.3, C_(a) * r), (.5, 1.1, .5), rr=.2, M=rot_y(a)) for i in range(14) for a in [i / 14 * 6.283 + J.get('sw', 0) * .11]])
def corais(g='h_r'): return lambda s, J: [(s.cone(g, P_(J)(x, 5.4 - abs(x) * .2, 5 - abs(x) * .5), P_(J)(x * 1.35, 5.4 + l, 4 - abs(x) * .6), 1.15, .8), s.cone(g, P_(J)(x * 1.2, 5.4 + l * .55, 4.4 - abs(x) * .55), P_(J)(x * 1.2 + 2.2, 5.4 + l * .95, 4.2 - abs(x) * .55), .8, .5), s.cone(g, P_(J)(x * 1.2, 5.4 + l * .45, 4.4 - abs(x) * .55), P_(J)(x * 1.2 - 2.1, 5.4 + l * .8, 4.2 - abs(x) * .55), .8, .5)) for x, l in ((0, 8.4), (4.4, 6.8), (-4.4, 6.8), (7.8, 4.6), (-7.8, 4.6))]
def concha(g='h_r'): return lambda s, J: [s.pcone('o_2', J['waist'] + v(0, -2.6, 5.4), J['waist'] + v(S_(a) * 3.4, -2.6 + C_(a) * 3.4, 6.2), .5, 1.0) for a in (-1.1, -.55, 0, .55, 1.1)]
def luas(g='o_w'): return lambda s, J: [s.cone(g, F_(J)(0, .2, 5.8) + v(S_(t) * 2.1, C_(t) * 2.1, 0), F_(J)(0, .2, 5.8) + v(S_(t + .5) * 2.1, C_(t + .5) * 2.1, 0), .75, .7) for t in (1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5)] + [s.sphere(g, J['waist'] + v(0, -4 - i * 3.4, 7.2 + i * .85), 1.05) for i in range(3)]
def lua_testa(g='h_w'): return lambda s, J: [s.cone(g, P_(J)(S_(t) * 4.6, 10.4 - C_(t) * 4.6, 5.6), P_(J)(S_(t + .3) * 4.6, 10.4 - C_(t + .3) * 4.6, 5.6), 1.35 - abs(t) * .42, 1.35 - abs(t + .3) * .42) for t in np.arange(-2.2, 2.1, .3)]
def sombra_olhos(g='o_x'): return lambda s, J: s.box(g, P_(J)(0, .6, J['D']['hr'] * .7), (7.0, 2.2, 4.6), rr=1.4, M=J['headM'])
def almas(g='g_1'): return lambda s, J: [(s.sphere(g, p, 1.9), s.pcone(g, p, p + v(-q * 2.2, -4.6, -1), 1.7, .1), [s.sphere('o_x', p + v(e * .75, .2, 1.6), .55) for e in (-1, 1)]) for q, y in ((-1, -5), (1, 5), (1, -6)) for p in [F_(J)(q * 12.4, y + 1.2 * S_(J.get('sw', 0) + y), 1)]]
def ossinhos(): return lambda s, J: [(s.cone('o_w', J['waist'] + v(x, -2.4, 6.4), J['waist'] + v(x * 1.1, -6.4, 7.4), .7, .7), s.sphere('o_w', J['waist'] + v(x * 1.1, -6.6, 7.5), 1.05)) for x in (-4.4, -1.6, 1.6, 4.4)]
OP = ombro_pano
T8('luz', 'Curadora da Luz', 'div', 0, D(metal='#fff6e0', tec='#fdf6e6', cap='#f4e6c4', legs='#efe2c4', feet='#e0a83a', acc='#fffdf4', hat='#fffaf0', m='#f0b83c', g='#ffe884', w='#ffffff', d='#e0a83a'), manto_m([CP(), emblema('o_m', 2.3, .4, 'g_1'), anel_runas()]), [OP(), veu_c(), halo('g_1', 9.4), diadema('h_m', 'g_1', 4.6)])
T8('vida', 'Sacerdotisa da Vida', 'div', 0, D(metal='#d8f0dc', tec='#3f9c74', cap='#2f8c68', legs='#e6f4e4', feet='#e0b04a', acc='#e4f6e6', m='#ecc050', g='#a8ffb0', w='#f8fff0', d='#c89a3a'), manto_m([CP(), flores('o_w', 6)]), [OP('chest_m', 'o_m', 'g_1'), halo('g_1', 8.8), folhas('h_l', 'h_m'), tiara('h_m', 'g_1')])
T8('penumbra', 'Sacerdotisa da Penumbra', 'som', 0, D(metal='#565068', tec='#3a3258', cap='#46366e', legs='#2c2640', feet='#3c3650', acc='#4a3a78', hat='#423662', m='#8078a0', g='#b86aff', w='#a89cc4', d='#241e34', ha='#7c7498'), casaco([CR(), fogos('g_1', 4, 12)]), [ombro_asa('chest_m', 'o_m', 4.8, 2), veu_c('hat', 'h_m'), chifrao('h_a', .95, .95), testeira('h_a', 'g_1')])
T8('ceifavida', 'Ceifadora da Vida', 'som', 1, D(metal='#4c5c5a', tec='#254440', cap='#25504a', legs='#22322e', feet='#3a4440', acc='#2a4c48', hat='#2a4a48', m='#8a9a84', g='#46ffc4', w='#e8dfc4', d='#4a3a2c'), manto_m([costelas(), fivela_cranio(), CR(), fogos('g_1', 5, 12)], None, 9, True, pn=None), [ombro_cranio(), capuz_c('hat', 1.2), rosto_escuro('g_1')])
T8('sangue', 'Sacerdotisa do Sangue', 'san', 0, D(metal='#5c5058', tec='#4a2226', cap='#a81a28', legs='#3a2024', feet='#40282c', acc='#a81c28', hat='#9a1a26', m='#d8a44a', g='#ff3a44', w='#f0dcc8', d='#2a1a1c'), manto_m([CP(), gotas('g_1', 5), rubis('g_1')], None, 9.2), [ombro_asa('chest_m', 'o_m', 4.4, 2), veu_c(), diadema('h_m', 'g_1', 3.4)])
T8('alqsangue', 'Alquimista de Sangue', 'san', 0, D(metal='#54444a', tec='#a02028', cap='#b8222a', legs='#30242a', feet='#443840', acc='#7a1a22', m='#a86a4a', g='#ff4a3a', w='#e8ccb4', d='#2a1c1e', ha='#8a2028'), casaco([CR(), frascos(), fogos('g_1', 3, 12)]), [ombro_asa('chest_m', 'h_a', 6.4, 3), chifrao('h_a', 1.0, 1.0), testeira('h_a', 'g_1')])
T8('alvorada', 'Sacerdotisa da Aurora', 'div', 0, D(metal='#fff0e8', tec='#fbeee6', cap='#eed4c4', legs='#f0e0d4', feet='#dca040', acc='#ffe0e4', hat='#fff4ec', m='#e8b048', g='#ffd0e8', w='#fff6e4', d='#c8923a'), manto_m([CP(), pergaminhos(), emblema('o_m', 1.8, .4, 'g_1')]), [OP(), veu_c(), coroa_g('h_m', 'g_1')])
T8('aguas', 'Sábia das Águas Sagradas', 'div', 0, D(metal='#d4f0f4', tec='#5ab4c4', cap='#3a9ab8', legs='#d8f4f4', feet='#58b0c0', acc='#c8f2f4', m='#e8b868', g='#7aeaff', w='#ffffff', c2='#ff9a84', d='#3a8aa0'), manto_m([CP(), gotas('g_1', 6), concha()]), [OP('chest_m', 'o_m', 'g_1'), tiara('h_m', 'g_1'), lambda s, J: corais('h_o')(s, J)])
T8('eclipse', 'Sacerdotisa do Eclipse', 'som', 0, D(metal='#3c3660', tec='#2a2450', cap='#241e4a', legs='#2a2450', feet='#302a56', acc='#342c64', hat='#2c2654', m='#c4c0e4', g='#b07aff', w='#e8e4fa', d='#1e1a38', ha='#d4d0ec'), manto_m([CP(), luas('o_w'), estrelas('g_1', 12, 3, 17, .7)]), [OP('chest_m', 'o_m', 'g_1'), veu_c(), sombra_olhos(), lua_testa('h_a'), chifrao('h_a', .9, 1.0)])
T8('ceifalma', 'Ceifadora da Alma', 'som', 1, D(metal='#3e4e48', tec='#26463e', cap='#1e3e38', legs='#1e2e2a', feet='#36423c', acc='#234038', hat='#20403a', m='#a08a5c', g='#4affa8', w='#ece2c6', d='#5a4430'), manto_m([ossinhos(), CR(), almas('g_1'), cachecol('acc', 6)], None, 9, True, pn=None), [OP('hat', 'o_m', 'o_w'), capuz_c('hat', 1.6), rosto_escuro('g_1')])
T8('santificada', 'Santificada do Sangue', 'san', 0, D(metal='#74707c', tec='#5a1a24', cap='#a01826', legs='#4c4854', feet='#6a6672', acc='#b01c2a', m='#dcaa50', g='#ff3a48', w='#f0e0d4', d='#2c1c20', ha='#d8a84c'), casaco([CP(), gola_alta('o_c', 'o_m'), gotas('g_1', 5), rubis('g_1')]), [ombro_asa('chest_m', 'o_m', 5.4, 3), coroa_g('h_a', 'g_1')])
T8('vital', 'Alquimista Vital', 'san', 0, D(metal='#8a8894', tec='#8c1e28', cap='#a81e28', legs='#33292f', feet='#64626e', acc='#b0242e', m='#c0907a', g='#ff4a4a', w='#f0e0d4', d='#5a3428', ha='#a82a34'), placas(ombro_asa('chest_m', 'h_a', 4.6, 2), [pano('acc', 'o_m', 2.4, 9), CR(), frascos(), fogos('g_1', 3, 12)]), [ombro_asa('chest_m', 'h_a', 4.6, 2), tiara('h_a', 'g_1')])
# ---------------- cajados
CJ3 = {'luz': ('#fff2d4', '#f0b030', '#fff0a0', '#ffd34a'), 'vida': ('#e8f4e0', '#f0c050', '#a8ffb0', '#fff0a8'), 'penumbra': ('#4a4058', '#6a6484', '#c070ff', '#8a4ae0'), 'ceifavida': ('#6a5a48', '#4a5c58', '#4affc4', '#2ac89a'), 'sangue': ('#ecdcbc', '#e0ac48', '#ff3a48', '#c81e30'), 'alqsangue': ('#8a2028', '#5a4a52', '#ff4a4a', '#ff8a3a'),
       'alvorada': ('#fff0e4', '#e8b048', '#ffe0a8', '#ffb8d8'), 'aguas': ('#d8b070', '#8adcf0', '#a8f0ff', '#5ac0e8'), 'eclipse': ('#443c68', '#5a5088', '#c08aff', '#8a5ae0'), 'ceifalma': ('#7a6448', '#8a7a58', '#4affa8', '#2ac880'), 'santificada': ('#e0cca0', '#dca848', '#ff3a48', '#c81e30'), 'vital': ('#5a4a50', '#7a6a74', '#ff4a54', '#ff9a8a')}
_ant3 = K.arma_pele
def pele43(cls, pl):
    if cls != CLS or pl not in CJ3: return _ant3(cls, pl)
    ha, de, br, br2 = CJ3[pl]; m = {'w_ha': (ramp(hx(ha)), .5), 'w_de': (ramp(hx(de)), .9), 'w_br': (ramp(hx(br)), 1.7), 'w_b2': (ramp(hx(br2)), 1.3), 'w_xx': (ramp(hx('#120c1c')), 0)}
    def f(s, J):
        up, out, fw = W2.staff_dir(J, J['P'], J['headM']); R_ = J['wrR'] + J['fdirR'] * 1.3; low = R_ - up * 10; top = R_ + up * 15; sd = fw if VIRA[0] in ('right', 'left') else norm(np.cross(up, fw)); dp = norm(np.cross(sd, up)); c = top + up * 5.4
        X_ = lambda x, y, z=0: c + sd * x + up * y + dp * z; MR = np.stack([sd, dp, up], 1); torto = pl in ('penumbra', 'ceifavida', 'eclipse', 'ceifalma')
        for i in range(10): a, b = low + (top - low) * i / 10, low + (top - low) * (i + 1) / 10; k = .95 if torto else 0; s.cone('w_ha', a + sd * k * S_(i * 1.25), b + sd * k * S_((i + 1) * 1.25), 1.3, 1.3)
        if not torto: [s.torus('w_de', R_ + up * k, 1.45, .5, M=look_axis(up)) for k in (-7, 4, 11)]
        s.pcone('w_de', low, low - up * 3.0, 1.4, .1)
        anel = lambda r=4.6, t=.85, g='w_de': s.torus(g, c, r, t, M=MR); ponta = lambda a, r0, r1, g='w_de', w=1.1: s.pcone(g, X_(S_(a) * r0, C_(a) * r0), X_(S_(a) * r1, C_(a) * r1), w, .15)
        fogo = lambda y=0, e=1.: [s.pcone('w_b2' if i % 2 else 'w_br', X_(x * e, y), X_(x * 1.3 * e, y + l * e), w * e, .1) for i, (x, l, w) in enumerate(((0, 8, 2.1), (1.9, 5, 1.6), (-1.9, 5.6, 1.6)))]
        def lanterna(x=0, y=0, e=1.): s.sphere('w_br', X_(x, y), 3.3 * e); [s.cone('w_de', X_(x + q * 2.9 * e, y - 3 * e), X_(x + q * 2.9 * e, y + 2.6 * e), .65, .65) for q in (-1, 1)]; s.box('w_de', X_(x, y - 3.5 * e), (3.5 * e, .8, 2.8 * e), rr=.4); s.pcone('w_de', X_(x, y + 2.4 * e), X_(x, y + 5.8 * e), 3.3 * e, .7)
        coracao = lambda e=1.: ([s.sphere('w_br', X_(q * 1.5 * e, 1.0 * e), 2.15 * e) for q in (-1, 1)], s.pcone('w_br', X_(0, .4 * e), X_(0, -4.2 * e), 3.0 * e, .2))
        def galho(r=5.6, a0=-3.3, a1=.5): [s.cone('w_ha', X_(S_(t) * r, C_(t) * r), X_(S_(t + .35) * r, C_(t + .35) * r), 1.3 - max(0, t + 1.4) * .4, 1.3 - max(0, t + 1.05) * .4) for t in np.arange(a0, a1, .35)]
        def calice(): s.pcone('w_de', X_(0, -5), X_(0, -2.4), 2.4, 1.0); s.sphere('w_de', X_(0, -.2), 3.5); s.cyl('w_de', X_(0, 1.4), 3.9, 1.5, rr=.4, M=look_axis(up)); s.cyl('w_br', X_(0, 2.7), 3.2, .8, rr=.4, M=look_axis(up)); s.sphere('w_br', X_(0, -.2, 3.2), 1.2)
        gota = lambda x, y, e=1.: (s.sphere('w_br', X_(x, y), 1.2 * e), s.pcone('w_br', X_(x, y), X_(x, y + 3 * e), 1.1 * e, .1))
        if pl == 'luz': s.sphere('w_br', c, 2.7); anel(4.2, 1.0); [ponta(i * .785, 4.6, 10 if i % 2 == 0 else 7, 'w_de' if i % 2 == 0 else 'w_b2', 1.6 if i % 2 == 0 else 1.2) for i in range(8)]
        elif pl == 'vida': s.pcone('w_br', X_(0, -2), X_(0, 5), 2.6, .4); [s.pcone('w_de' if abs(x) > 3 else 'w_b2', X_(x * .3, -4), X_(x * 1.25, 3.6 - abs(x) * .42), 1.9, .2) for x in (-6, -3, 3, 6)]; s.sphere('w_de', X_(0, -4), 2.0); s.pcone('w_br', X_(0, 7.4), X_(0, 10.4), 1.2, .1); s.pcone('w_br', X_(0, 7.4), X_(0, 5.4), 1.2, .1)
        elif pl == 'penumbra': lanterna(0, .4, 1.05); [(s.cone('w_ha', X_(q * .8, -5.4), X_(q * 5.0, -3.4), 1.2, 1.0), s.pcone('w_ha', X_(q * 5.0, -3.4), X_(q * 5.4, 2), 1.0, .1)) for q in (-1, 1)]; fogo(6, .6)
        elif pl == 'ceifavida': galho(6.4, -3.2, 1.0); lanterna(.4, -.6, .85); s.pcone('w_ha', X_(-5.8, 2.4), X_(-9, 5.4), 1.1, .1); s.pcone('w_ha', X_(-6.2, -1), X_(-9.6, -1.2), 1.0, .1); fogo(6.4, .5)
        elif pl == 'sangue': calice(); [s.cone('w_de', X_(q * (3.6 + 1.9 * S_(t)), 2 - t * 1.5), X_(q * (3.6 + 1.9 * S_(t + .6)), 2 - (t + .6) * 1.5), .7, .7) for q in (-1, 1) for t in (0, .6, 1.2, 1.8, 2.4)]; gota(0, 5.4, 1.2); gota(3, 4.4, .7)
        elif pl == 'alqsangue': coracao(1.0); anel(5.8, 1.0); [ponta(a, 6, 9.4, 'w_de', 1.4) for a in (1.0, -1.0, 1.75, -1.75, 2.5, -2.5)]; fogo(4.2, .8)
        elif pl == 'alvorada': s.sphere('w_br', c, 2.2); anel(5.4, .8); anel(3.0, .5); [s.cone('w_de', X_(0, 0), X_(S_(a) * 8, C_(a) * 8), 1.1, 1.0) or s.pcone('w_de', X_(S_(a) * 7, C_(a) * 7), X_(S_(a) * 10.4, C_(a) * 10.4), 2.0, .1) for a in (0, 1.571, 3.1416, -1.571)]; [ponta(i * 1.571 + .785, 5.4, 7.6, 'w_b2', 1.0) for i in range(4)]
        elif pl == 'aguas': s.sphere('w_br', X_(0, -.4), 2.7); s.pcone('w_de', X_(0, 1.4), X_(0, 11), 1.6, .1); [(s.cone('w_de', X_(q * .8, -4.6), X_(q * 5.0, -2.2), 1.3, 1.2), s.cone('w_de', X_(q * 5.0, -2.2), X_(q * 4.6, 3.4), 1.2, 1.0), s.pcone('w_de', X_(q * 4.6, 3.2), X_(q * 5.8, 8.4), 1.7, .1)) for q in (-1, 1)]; s.sphere('w_ha', X_(0, -4.6), 1.8)
        elif pl == 'eclipse': s.cyl('w_xx', c, 4.0, .8, rr=.4, M=np.stack([sd, dp, up], 1)); anel(4.5, 1.05, 'w_br'); galho(7.0, -3.2, .2); [s.pcone('w_ha', X_(S_(a) * 7, C_(a) * 7), X_(S_(a - .25) * 10.4, C_(a - .25) * 10.4), 1.1, .1) for a in (-2.3, -1.5, -.6)]
        elif pl == 'ceifalma': q = -1 if VIRA[0] in ('down',) else 1; [s.cone('w_ha', X_(q * 4.4 + S_(t) * q * 4.4, -1 + C_(t) * 6.6), X_(q * 4.4 + S_(t + .35) * q * 4.4, -1 + C_(t + .35) * 6.6), 1.3, 1.2) for t in np.arange(-1.6, .9, .35)]; s.cone('w_ha', top, X_(0, -1), 1.3, 1.3); lanterna(q * 7.6, -2.6, .72); s.pcone('w_ha', X_(q * 1, 3.6), X_(-q * 2.4, 6.6), 1.1, .1)
        elif pl == 'santificada': calice(); [(s.cone('w_de', X_(q * 3.6, 1.2), X_(q * 6.2, 4), 1.2, 1.0), s.pcone('w_de', X_(q * 6.2, 4), X_(q * 4.4, 9.6), 1.0, .1)) for q in (-1, 1)]; gota(0, 5.6, 1.35); s.pcone('w_br', X_(-3, -.6, 1), X_(-3, -5, 1), .8, .1)
        elif pl == 'vital': coracao(1.05); anel(5.7, .8); [ponta(i * .785 + .39, 5.8, 9, 'w_de', 1.25) for i in range(8)]; s.pcone('w_b2', X_(0, 7.4), X_(0, 11.6), 1.5, .1); s.pcone('w_b2', X_(0, 7.4), X_(0, 5.6), 1.5, .1)
    return f, m
K.arma_pele = pele43
PAR = [(k, k[4:]) for k in K.O]
CAB = {'sac_luz': '#f0cc70', 'sac_vida': '#f4d884', 'sac_penumbra': '#342848', 'sac_sangue': '#2a1e22', 'sac_alqsangue': '#3a1c20', 'sac_alvorada': '#f4e0a8', 'sac_aguas': '#4ab0d0', 'sac_eclipse': '#8a80b8', 'sac_santificada': '#241c22', 'sac_vital': '#8a4a30'}
def compoe(k, pl, bt, a, f, d):
    C, H, br, J = K.quadro(k, bt, a, f, d); im = Image.new('RGBA', (64, 64)); p, q = pele(J, bt, d); w, _ = K.quadro_arma(CLS, pl, bt, a, f, d); im.alpha_composite(p); im.alpha_composite(Image.fromarray(C, 'RGBA')); im.alpha_composite(q)
    if not K.O[k][6]: g, dep, n, nm = render_frame([add_body, add_head, lambda s, J: add_hair(s, J, 'xlong' if bt == 'female' else 'plain')], J, DIRS[d]); im.alpha_composite(Image.fromarray(paint(g, dep, n, nm, {'hair': (ramp(hx(CAB.get(k, '#c89a5a'))), .3)}, {'hair'}), 'RGBA'))
    im.alpha_composite(Image.fromarray(H, 'RGBA')); im.alpha_composite(Image.fromarray(w, 'RGBA')); return im
def linha(q):
    W = Image.new('RGBA', (64 * 4, 64), (70, 96, 58, 255))
    for x, (a, d, f) in enumerate((('walk', 'down', 0), ('walk', 'right', 3), ('walk', 'up', 0), ('cast', 'down', 4))): W.alpha_composite(compoe(q[0], q[1], 'female', a, f, d), (x * 64, 0))
    return W
def faz(j): K.monta(j[1]) if j[0] == 't' else X.armas36((CLS, j[1]))
if __name__ == '__main__':
    from multiprocessing import Pool
    if sys.argv[1] == 'prev':
        L = Pool(2).map(linha, PAR); W = Image.new('RGBA', (256 * 3, 64 * 4)); [W.paste(l, (i % 3 * 256, i // 3 * 64)) for i, l in enumerate(L)]; W.resize((2304, 768), 0).save('/tmp/pt/m3.png')
    else: Pool(2).map(faz, [('t', k) for k, p in PAR if not sys.argv[2:] or p in sys.argv[2:]] + [('a', p) for p in CJ3 if not sys.argv[2:] or p in sys.argv[2:]], chunksize=1)
