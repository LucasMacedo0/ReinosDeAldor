"""12 trajes lendários do mago, cada um com o seu cajado (peças e desenho próprios de Reinos de Aldor).
Uso: magos42.py prev → /tmp/pt/mag42.png   |  build [nomes] → /tmp/of/<id>.webp e a_mago_<cajado>.webp"""
import sys, os
import arqueiros41 as Q
from arqueiros41 import *
K.O.clear(); K.TR.clear()
def T7(id_, nome, tipo, semcab, cores, corpo, cab): K.O['mag_' + id_] = (nome, 'mago', 1, cores, corpo, cab, semcab); K.TR['mag_' + id_] = tipo
# ---------------- peças
def manto_m(ex=[], om=None, fl=8.8, rasg=False, bd='o_m', pn='acc'): return [calca(.3), bota(2.4, .5), tronco('chest', .9, 'long', .9, 2.2), manto(1.0, fl, rasg), *([] if rasg else [barra(bd, 2.2, fl - .2, .75)]), punhos(bd, 3.0), cinto('o_d', .3, .98), *([frente(pn, bd)] if pn else []), *([om] if om else []), *ex]
def casaco(ex=[], om=None, pn='acc'): return [calca(.7), bota(7.6, .9, 'o_m'), joelheira(), tronco('chest', .9, 'long', .8, 1.6), fenda('chest', 'o_m', 13, 2.6, .62), punhos('o_m', 2.6), cinto('o_d'), *([pano(pn, 'o_m', 2.3, 11)] if pn else []), *([om] if om else []), *ex]
def frente(g='acc', bd='o_m', w=2.5):   # faixa bordada que desce pela frente do manto
    return lambda s, J: (s.box(g, J['waist'] + v(0, -7.4, 7.0), (w, 7.4, .7), rr=.4, M=rot_x(R(-13))), [s.box(bd, J['waist'] + v(e * w, -7.4, 7.1), (.38, 7.4, .75), rr=.2, M=rot_x(R(-13))) for e in (-1, 1)], s.box(bd, F_(J)(0, -1, 5.0), (.7, 4.2, .6), rr=.3, M=J['headM']), s.ell('g_1', J['waist'] + v(0, -.4, 6.0), (1.5, 1.6, .9)))
def ombro_pano(g='chest_m', rim='o_m', gem='g_1'):   # sobreombro largo de tecido com joia
    def f(s, J):
        M = J['headM']; s.ell(g, F_(J)(0, 4.2, -.4), (8.6, 2.4, 5.2), M=M)
        for k, q in (('R', -1), ('L', 1)): c = J['sh' + k] + M @ v(q * 1.5, .9, .3); s.ell(g, c, (4.6, 3.0, 4.4), M=M); s.torus(rim, c + v(q * .5, -1.5, 0), 4.0, .75, M=M @ rot_z(R(-q * 20))); s.sphere(gem, F_(J)(q * 4.4, 3.6, 5.2), 1.15)
    return f
def planetas(): return lambda s, J: [(s.sphere(c, p, r), s.torus('o_m', p, r + 1.5, .5, M=rot_x(R(20)) @ rot_z(R(18))) if anel else None) for i, (c, r, anel, a0, y) in enumerate((('o_2', 2.5, 1, 1.2, 11), ('h_r', 1.8, 0, 2.1, 3), ('g_1', 1.7, 0, -2.2, 14), ('o_w', 1.4, 0, 1.5, -5))) for a in [a0 + J.get('sw', 0) * .2] for p in [F_(J)(S_(a) * 14, y + 1.4 * S_(J.get('sw', 0) + i), C_(a) * 6)]]
def pergaminhos(): return lambda s, J: [(s.box('o_w', p, (2.3, 2.9, .5), rr=.3, M=M), s.cyl('o_m', p + M @ v(0, 3.0, 0), .8, 2.7, rr=.3, M=M @ rot_z(R(90))), s.cyl('o_m', p + M @ v(0, -3.0, 0), .8, 2.7, rr=.3, M=M @ rot_z(R(90))), [s.box('o_d', p + M @ v(0, y, .7), (1.5, .28, .3), rr=.1, M=M) for y in (1.2, 0, -1.2)]) for q, y in ((-1, -4), (1, 3)) for p in [F_(J)(q * 12.6, y + 1.2 * S_(J.get('sw', 0) + q), 2)] for M in [rot_z(R(q * 14)) @ rot_y(R(-q * 20))]]
def balanca(g='h_m'): return lambda s, J: (s.cone(g, P_(J)(0, 8.6, -3), P_(J)(0, 16.4, -3), 1.4, 1.2), s.cone(g, P_(J)(-9.6, 14.8, -3), P_(J)(9.6, 14.8, -3), 1.25, 1.25), s.sphere('g_1', P_(J)(0, 16.8, -3), 1.3), [(s.cone(g, P_(J)(q * 9.2, 14.6, -3), P_(J)(q * 9.2, 9.6, -3), .8, .8), s.ell(g, P_(J)(q * 9.6, 8.6, -3), (3.6, 1.7, 2.8))) for q in (-1, 1)])
def raios_m(g='g_1', n=6, r=12): return lambda s, J: [(s.cone(g, p, p + v(1.6 * q, -2.4, 0), .7, .6), s.cone(g, p + v(1.6 * q, -2.4, 0), p + v(-.4 * q, -3.4, 0), .6, .6), s.cone(g, p + v(-.4 * q, -3.4, 0), p + v(1.0 * q, -6.4, 0), .6, .15)) for i in range(n) for a in [i / n * 6.283 + .6 + J.get('sw', 0) * .25] for q in [1 if i % 2 else -1] for p in [F_(J)(S_(a) * r, 4 - (i % 3) * 3.4, C_(a) * r * .5)]]
def cristais_v(g='g_1', n=5, r=12): return lambda s, J: [(s.pcone(g, p, p + v(0, 2.8, 0), 1.35, .1), s.pcone(g, p, p + v(0, -2.8, 0), 1.35, .1)) for i in range(n) for a in [i / n * 6.283 + .7] for p in [F_(J)(S_(a) * r, 3 + 2 * S_(a * 2 + J.get('sw', 0)), C_(a) * r * .5)]]
def frascos(): return lambda s, J: [(s.sphere('g_1', J['waist'] + v(x, -3.4, 5.8), 1.6), s.cone('o_w', J['waist'] + v(x, -2.2, 5.8), J['waist'] + v(x, -.8, 5.6), .7, .6)) for x in (3.2, 6.0)] + [s.box('o_d', J['waist'] + v(-4.6, -2.6, 5.2), (1.8, 1.7, 1.2), rr=.5)]
def bico_corvo(g='h_w'): return lambda s, J: (s.ell('o_x', P_(J)(0, -.2, J['D']['hr'] * .4), (7.4, 7.6, 6.0), M=J['headM']), s.ell(g, P_(J)(0, -1.8, J['D']['hr'] * .66), (5.6, 5.4, 4.8), M=J['headM']), s.pcone(g, P_(J)(0, -1.6, J['D']['hr'] + .6), P_(J)(0, -7.0, J['D']['hr'] + 6.4), 2.7, .5), [(s.torus('h_m', P_(J)(q * 3.3, .9, J['D']['hr'] + .7), 1.9, .6, M=J['headM'] @ rot_x(R(90))), s.sphere('g_1', P_(J)(q * 3.3, .9, J['D']['hr'] + 1.0), 1.5)) for q in (-1, 1)])
def ombro_osso(): return lambda s, J: (ombro_cranio()(s, J), s.torus('o_w', F_(J)(0, 3.8, 0), 6.0, .9, M=J['headM'] @ rot_x(R(14))))
def maos_v(g='o_c'): return lambda s, J: [(s.sphere(g, p, 1.7), [s.cone(g, p, p + v(q * d, 3.4 - abs(d) * .6, 0), .7, .35) for d in (-1.8, -.4, 1.2)], s.cone(g, p, p + v(-q * 1.4, -4.4, 0), 1.2, .5)) for q, y in ((-1, -3), (-1, 4), (1, -5)) for p in [F_(J)(q * (12 + y * .1), y + S_(J.get('sw', 0) + y), 1)]]
def capuz_f(p=1.0): return capuz_c('hat', p)
D = lambda **k: B(**{'d': '#6a4a2a', **k})
CP = lambda bd='o_m', **k: capa(1, 1.5, 'o_c', borda=bd, **k)
CR = lambda **k: capa(1, 1.5, 'o_c', rasg=True, **k)
T7('solar', 'Arconte Solar', 'div', 0, D(metal='#fff4d6', tec='#fbf4e4', cap='#f6ead0', legs='#e8dcc4', feet='#e0a83a', acc='#fffdf4', m='#f0b83c', g='#ffe884', w='#ffffff', d='#d09a34'), manto_m([CP(), orbes('g_1', 5, 12, 2, 1.0)]), [ombro_pano(), halo('g_1', 8.8), diadema('h_m', 'g_1', 6.4)])
T7('cosmico', 'Sábio Cósmico', 'div', 0, D(metal='#2c3c94', tec='#26307c', cap='#1e2468', legs='#26307c', feet='#28388c', acc='#344cb0', m='#f0c456', g='#9adcff', w='#f4f8ff', c2='#e0a868', d='#b88a34'), manto_m([CP(gola=True), constela('g_1'), estrelas('o_w', 12, 3, 17, .75), planetas()]), [ombro_pano('chest_m', 'o_m', 'g_1'), diadema('h_m', 'g_1', 6.4)])
T7('vazio', 'Feiticeiro do Vazio', 'som', 1, D(metal='#4c4666', tec='#2c2640', cap='#4e2c7e', legs='#2c2640', feet='#3c3654', acc='#3c2466', hat='#302846', m='#6c6094', g='#b85cff', w='#9a90bc', d='#201a30', ha='#6c6094'), manto_m([CR(), cristais_v('g_1', 5)], None, 9, True), [ombro_asa('chest_m', 'o_m', 7, 3), capuz_f(), rosto_escuro(), coroa_g('h_a', 'g_1'), chifrao('h_a', .95, 1.0)])
T7('abissal', 'Necromante Abissal', 'som', 1, D(metal='#48564e', tec='#22322e', cap='#25443c', legs='#22322e', feet='#36423c', acc='#1c2826', hat='#243c36', m='#7a8a76', g='#46ffa4', w='#ece2c6', d='#4a3826'), manto_m([costelas(), fivela_cranio(), CR(), fogos('g_1', 5, 12)], None, 9, True, pn=None), [ombro_osso(), capuz_f(1.3), caveira_r()])
T7('alquimista', 'Alquimista de Sangue', 'san', 0, D(metal='#6c6672', tec='#38282c', cap='#a81c28', legs='#2e2428', feet='#4a3028', acc='#a81c28', m='#d8a24c', g='#ff3a44', w='#f0dcc4', d='#6a4028'), casaco([CP(), gola_alta('o_c', 'o_m'), frascos(), fogos('g_1', 4, 12)]), [ombro_asa('chest_m', 'o_m', 4.4, 2), olhos('g_1', .75, .5)])
T7('carmesim', 'Feiticeiro Carmesim', 'san', 1, D(metal='#524448', tec='#3a2024', cap='#c2301e', legs='#2e2224', feet='#443638', acc='#a81e24', hat='#7e1c22', m='#b8463a', g='#ff5a2a', w='#e8c8a8', d='#241a1c', ha='#6a2a2c'), casaco([rachas('g_1'), CR(), fogos('g_1', 5, 12)]), [ombro_asa('chest_m', 'h_a', 7, 3), capuz_f(), rosto_escuro('g_1'), testeira('h_a', 'g_1'), chifrao('h_a', 1.0, 1.0)])
T7('julgamento', 'Sábio do Julgamento', 'div', 1, D(metal='#fff2d2', tec='#f4ead2', cap='#efe0bc', legs='#e8dcc4', feet='#c8902e', acc='#fffaf0', m='#e6ac36', g='#ffe884', w='#fff6de', d='#c08a2e'), manto_m([CP(), pergaminhos()]), [ombro_pano(), elmo_f('h_m', 'h_w'), balanca()])
T7('trovao', 'Chamador do Trovão', 'div', 1, D(metal='#f2f4fc', tec='#eaeefa', cap='#5a9ee0', legs='#d4dcf0', feet='#e8ecf8', acc='#4a90dc', hat='#c4d4f2', m='#f0c040', g='#8af0ff', w='#ffffff', d='#b88a34', ha='#f0c040'), casaco([CP(), emblema('o_m', 2.1, .6, 'g_1'), raios_m('g_1', 6)]), [ombro_asa('chest_m', 'o_m', 4.8, 2), capuz_c('hat', .7), diadema('h_m', 'g_1', 7), asa_tiara('h_w', 'h_m', 5)])
T7('pesadelo', 'Invocador do Pesadelo', 'som', 1, D(metal='#5a5064', tec='#30283c', cap='#6a30a4', legs='#30283c', feet='#3e364a', acc='#5a2a8c', hat='#2e2440', m='#8a7a90', g='#c060ff', w='#c0ac94', d='#241c2c', ha='#a8967e'), manto_m([CR(), maos_v('g_1'), fivela_cranio('o_m')], None, 9, True), [ombro_asa('o_w', 'o_m', 7.4, 3), capuz_f(), rosto_escuro(), chifrao('h_a', 1.0, 1.1)])
T7('peste', 'Alquimista da Peste', 'som', 1, D(metal='#4a5a4c', tec='#2c4238', cap='#28384a', legs='#2a3430', feet='#4a3a2c', acc='#33543e', hat='#2a3a42', m='#8a7a50', g='#7aff3a', w='#d8ccac', d='#6a4a2e', ha='#5a5248'), casaco([CR(), frascos(), cachecol('o_d', 5), fogos('g_1', 4, 12)]), [ombro_pano('hat', 'o_m', 'g_1'), capuz_f(1.2), bico_corvo(), chifrao('h_a', .75, .9)])
T7('ceifador', 'Ceifador Carmesim', 'san', 1, D(metal='#5a565e', tec='#34282c', cap='#b4262c', legs='#34303a', feet='#4a464e', acc='#a81e26', m='#8a868e', g='#ff3a34', w='#e8d4b4', d='#241c1e', ha='#4e4a54'), placas(ombro_asa('chest_m', 'o_m', 5.6, 2), [pano('acc', 'o_m', 2.4, 9.4), CR(), cachecol('acc', 7), rubis('g_1')]), [ombro_asa('chest_m', 'o_m', 5.6, 2), elmo_f(), chifrao('h_a', .95, .95)])
T7('vampiro', 'Rei Vampiro', 'san', 0, D(metal='#54484e', tec='#3a1e26', cap='#b81c2a', legs='#2e2428', feet='#40343a', acc='#b01c2a', m='#e0ac4a', g='#ff3a48', w='#f0e0d8', d='#2a1a1e', ha='#e0ac4a'), casaco([CP(), gola_alta('o_c', 'o_m'), chamas('g_1', 'g_1', 4, 5), rubis('g_1')]), [ombro_asa('chest_m', 'o_m', 5.4, 3), olhos('g_1', .75, .5), coroa_g('h_a', 'g_1')])
# ---------------- cajados: haste, detalhe, brilho, segunda cor
CJ = {'solar': ('#f4ead0', '#f0b030', '#fff0a0', '#ffd34a'), 'cosmico': ('#c8d8f4', '#e8b84a', '#a8e0ff', '#7a8af0'), 'vazio': ('#4a4058', '#6c5a90', '#c870ff', '#8a4ad0'), 'abissal': ('#e0d4b0', '#c8b88c', '#46ffa4', '#2ac880'), 'alquimista': ('#e8d2b0', '#b8463a', '#ff4a50', '#c8202e'), 'carmesim': ('#7a2428', '#5a5058', '#ff7a3a', '#ff3a2a'),
      'julgamento': ('#f4ead0', '#e6ac36', '#fff2b0', '#ffb43a'), 'trovao': ('#e8c050', '#f0c040', '#fff2a0', '#8af0ff'), 'pesadelo': ('#5a4a60', '#7a6a80', '#c870ff', '#8a4ad0'), 'peste': ('#6a5a40', '#8a7a50', '#8aff4a', '#4ad02a'), 'ceifador': ('#e0ceb0', '#d8c4a0', '#ff4a44', '#c8202e'), 'vampiro': ('#7a1c28', '#e0ac4a', '#ff4a58', '#d81e34')}
_ant = K.arma_pele
def pele42(cls, pl):
    if cls != 'mago' or pl not in CJ: return _ant(cls, pl)
    ha, de, br, br2 = CJ[pl]; m = {'w_ha': (ramp(hx(ha)), .5), 'w_de': (ramp(hx(de)), .9), 'w_br': (ramp(hx(br)), 1.7), 'w_b2': (ramp(hx(br2)), 1.3), 'w_xx': (ramp(hx('#1a1420')), 0), 'w_wh': (ramp(hx('#f0e6cc')), .5)}
    def f(s, J):
        up, out, fw = W2.staff_dir(J, J['P'], J['headM']); R_ = J['wrR'] + J['fdirR'] * 1.3; low = R_ - up * 11; top = R_ + up * (19.5 if pl == 'ceifador' else 15.5); lado = VIRA[0] in ('right', 'left'); sd = fw if lado else norm(np.cross(up, fw)); dp = norm(np.cross(sd, up)); c = top + up * 5.6
        X_ = lambda x, y, z=0: c + sd * x + up * y + dp * z; MR = np.stack([sd, dp, up], 1)   # disco virado para quem olha
        torto = pl in ('vazio', 'pesadelo', 'peste'); N = 10; s1 = sd
        for i in range(N): a, b = low + (top - low) * i / N, low + (top - low) * (i + 1) / N; k = .95 if torto else 0; s.cone('w_ha', a + s1 * k * S_(i * 1.25), b + s1 * k * S_((i + 1) * 1.25), 1.3, 1.3)
        if not torto: [s.torus('w_de', R_ + up * k, 1.45, .5, M=look_axis(up)) for k in (-7, 4, 11)]
        s.pcone('w_de', low, low - up * 3.0, 1.4, .1)
        anel = lambda r=4.6, t=.85, g='w_de': s.torus(g, c, r, t, M=MR)
        ponta = lambda a, r0, r1, g='w_de', w=1.1: s.pcone(g, X_(S_(a) * r0, C_(a) * r0), X_(S_(a) * r1, C_(a) * r1), w, .15)
        fogo = lambda y=0, e=1., g='w_br', g2='w_b2': [s.pcone(g2 if i % 2 else g, X_(x * e, y), X_(x * 1.3 * e, y + l * e), w * e, .1) for i, (x, l, w) in enumerate(((0, 9, 2.2), (2.0, 6, 1.7), (-2.0, 6.6, 1.7), (3.2, 3.6, 1.2), (-3.2, 3.4, 1.2)))]
        raio = lambda a, r0, r1, g='w_br': (s.cone(g, X_(S_(a) * r0, C_(a) * r0), X_(S_(a + .35) * (r0 + r1) * .5, C_(a + .35) * (r0 + r1) * .5), .85, .75), s.cone(g, X_(S_(a + .35) * (r0 + r1) * .5, C_(a + .35) * (r0 + r1) * .5), X_(S_(a) * r1, C_(a) * r1), .75, .15))
        cristal = lambda r=2.2, h=4.4, g='w_br': (s.pcone(g, c, X_(0, h), r, .1), s.pcone(g, c, X_(0, -h * .8), r, .1))
        if pl == 'solar': s.sphere('w_br', c, 3.5); anel(4.6, 1.0); [ponta(i * .785, 5, 9.6 if i % 2 == 0 else 7.8, 'w_de' if i % 2 == 0 else 'w_b2', 1.5) for i in range(8)]
        elif pl == 'cosmico': anel(5.2, .95); s.sphere('w_br', c, 1.6); [s.cone('w_b2' if q > 0 else 'w_br', X_(q * S_(t) * (1.4 + t), q * C_(t) * (1.4 + t) * .8), X_(q * S_(t + .5) * (1.9 + t), q * C_(t + .5) * (1.9 + t) * .8), .8, .6) for q in (-1, 1) for t in (0, .5, 1, 1.5)]; [ponta(a, 5.6, r, 'w_br' if a == 0 else 'w_ha', 1.4) for a, r in ((0, 11), (1.2, 8.4), (-1.2, 8.4), (2.3, 8), (-2.3, 8))]
        elif pl == 'vazio': s.ell('w_br', c, (3.6, 3.6, 3.6)); s.box('w_xx', X_(0, 0, 3.4), (.55, 2.5, .8), rr=.4, M=np.stack([sd, up, dp], 1)); [s.cone('w_ha', X_(q * 1, -5), X_(q * 5, -1), 1.3, 1.1) or s.pcone('w_ha', X_(q * 5, -1), X_(q * 3.2, 6.6), 1.1, .1) for q in (-1, 1)]; [raio(a, 5, 10) for a in (.5, -.7, 1.7, -1.9)]
        elif pl == 'abissal': s.ell('w_wh', X_(0, .4), (3.9, 3.8, 3.7)); s.box('w_wh', X_(0, -3.4), (2.2, 1.6, 2.0), rr=.7); [s.sphere('w_xx', X_(q * 1.6, .2, 3.2), 1.25) for q in (-1, 1)]; [s.sphere('w_br', X_(q * 1.6, .2, 4.0), .7) for q in (-1, 1)]; [(s.cone('w_de', X_(q * 3, 2), X_(q * 6.4, 3.2), 1.3, 1.0), s.pcone('w_de', X_(q * 6.4, 3.2), X_(q * 6.6, 8), 1.0, .1)) for q in (-1, 1)]; fogo(3.6, .8)
        elif pl == 'alquimista': s.sphere('w_br', X_(.6, .6), 3.2); [s.cone('w_ha', X_(S_(t) * 5.6, C_(t) * 5.6), X_(S_(t + .4) * 5.6, C_(t + .4) * 5.6), 1.35 - abs(t + 1.6) * .3, 1.3 - abs(t + 1.2) * .3) for t in np.arange(-3.4, .3, .4)]; [ponta(a, 5.6, 9, 'w_ha', 1.2) for a in (-.7, -1.6, -2.5)]; s.pcone('w_br', X_(2.4, -3), X_(2.6, -7), .8, .1)
        elif pl == 'carmesim': cristal(2.4, 4.6, 'w_b2'); [(s.cone('w_de', X_(q * 1.2, -5.4), X_(q * 5.0, -1.6), 1.2, 1.0), s.pcone('w_de', X_(q * 5.0, -1.6), X_(q * 3.9, 4.6), 1.0, .1), s.pcone('w_de', X_(q * 4.6, -2), X_(q * 8, .4), 1.0, .1)) for q in (-1, 1)]; fogo(2.6, .95)
        elif pl == 'julgamento': s.sphere('w_br', c, 2.9); anel(4.4, .95); [ponta(i * 1.571, 5, 8.6, 'w_de', 1.7) for i in (1, 2, 3)]; [ponta(i * 1.571 + .785, 5, 7.2, 'w_b2', 1.1) for i in range(4)]; fogo(4.4, .8)
        elif pl == 'trovao': anel(4.7, 1.0); s.sphere('w_br', c, 2.3); [raio(i * .785, 5.2, 10.4 if i % 2 == 0 else 8.4, 'w_br' if i % 2 == 0 else 'w_b2') for i in range(8)]
        elif pl == 'pesadelo': cristal(2.6, 5.0); [(s.cone('w_ha', X_(q * .8, -5.4), X_(q * 5.0, -2.4), 1.3, 1.1), s.cone('w_ha', X_(q * 5.0, -2.4), X_(q * 5.0, 2.6), 1.1, .9), s.pcone('w_ha', X_(q * 5.0, 2.6), X_(q * 2.4, 6.4), .9, .1)) for q in (-1, 1)]; [s.pcone('w_b2', X_(x, 5), X_(x * 1.4, 5 + l), 1.4, .1) for x, l in ((-2.4, 4), (0, 6.4), (2.4, 4))]
        elif pl == 'peste': s.sphere('w_br', X_(0, -.4), 2.9); [s.cone('w_de', X_(x, -3.6), X_(x, 3), .7, .7) for x in (-3.2, 3.2)]; s.box('w_de', X_(0, -4), (3.9, .9, 3), rr=.4); s.pcone('w_de', X_(0, 2.8), X_(0, 6.6), 4.4, 1.0); [s.pcone('w_br', X_(x, 6), X_(x * 1.5, 6 + l), 1.2, .1) for x, l in ((-1.4, 3.6), (.2, 5.4), (1.6, 3.2))]
        elif pl == 'ceifador':
            s.cone('w_ha', top - up, c, 1.3, 1.3)
            q = 1 if lado else -1; P = [X_(q * (-1.4 - 13.6 * t), 1.4 + 5.0 * S_(t * 2.2) - 9.0 * t * t) for t in np.linspace(0, 1, 9)]; [s.cone('w_ha', P[i], P[i + 1], 2.3 - i * .25, 2.05 - i * .25) for i in range(8)]; [s.cone('w_br', P[i] - up * (1.9 - i * .2), P[i + 1] - up * (1.7 - i * .2), .7, .6) for i in range(7)]; s.ell('w_b2', X_(0, 1.6), (2.3, 3.2, 2.3), M=look_axis(up)); s.pcone('w_br', X_(0, 3.6), X_(0, 9), 1.7, .1); s.pcone('w_ha', X_(-q * 1.6, 1.6), X_(-q * 6, 3.6), 1.6, .1)
        elif pl == 'vampiro': anel(5.4, .9); [s.sphere('w_br', X_(e * 1.35, .9), 1.95) for e in (-1, 1)]; s.pcone('w_br', X_(0, .4), X_(0, -3.8), 2.7, .2); [ponta(a, 5.8, r, g, 1.3) for a, r, g in ((0, 11, 'w_b2'), (1.571, 9, 'w_de'), (-1.571, 9, 'w_de'), (.8, 8, 'w_de'), (-.8, 8, 'w_de'))]
    return f, m
K.arma_pele = pele42
PAR = [(k, k[4:]) for k in K.O]; FEM = {'mag_solar'}
def compoe(k, pl, bt, a, f, d):
    C, H, br, J = K.quadro(k, bt, a, f, d); im = Image.new('RGBA', (64, 64)); p, q = pele(J, bt, d); w, _ = K.quadro_arma('mago', pl, bt, a, f, d); wi = Image.fromarray(w, 'RGBA'); cab = {'mag_alquimista': '#241c20', 'mag_vampiro': '#e8e4e8', 'mag_cosmico': '#cfe0f8'}.get(k, '#f4ead8')
    im.alpha_composite(p); im.alpha_composite(Image.fromarray(C, 'RGBA')); im.alpha_composite(q)
    if not K.O[k][6]: g, dep, n, nm = render_frame([add_body, add_head, lambda s, J: add_hair(s, J, 'xlong' if bt == 'female' else 'plain')], J, DIRS[d]); im.alpha_composite(Image.fromarray(paint(g, dep, n, nm, {'hair': (ramp(hx(cab)), .3)}, {'hair'}), 'RGBA'))
    im.alpha_composite(Image.fromarray(H, 'RGBA')); im.alpha_composite(wi); return im
def linha(q):
    W = Image.new('RGBA', (64 * 4, 64), (70, 96, 58, 255))
    for x, (a, d, f) in enumerate((('walk', 'down', 0), ('walk', 'right', 3), ('walk', 'up', 0), ('cast', 'down', 4))): W.alpha_composite(compoe(q[0], q[1], 'female' if q[0] in FEM else 'male', a, f, d), (x * 64, 0))
    return W
def faz(j): K.monta(j[1]) if j[0] == 't' else X.armas36(('mago', j[1]))
if __name__ == '__main__':
    from multiprocessing import Pool
    if sys.argv[1] == 'prev':
        L = Pool(2).map(linha, PAR); W = Image.new('RGBA', (256 * 3, 64 * 4)); [W.paste(l, (i % 3 * 256, i // 3 * 64)) for i, l in enumerate(L)]; W.resize((W.width * 2, W.height * 2), 0).save('/tmp/pt/mag42.png'); W.crop((0, 0, 768, 128)).resize((2304, 384), 0).save('/tmp/pt/m1.png'); W.crop((0, 128, 768, 256)).resize((2304, 384), 0).save('/tmp/pt/m2.png')
    else: Pool(2).map(faz, [('t', k) for k, p in PAR if not sys.argv[2:] or p in sys.argv[2:]] + [('a', p) for p in CJ if not sys.argv[2:] or p in sys.argv[2:]], chunksize=1)
