"""12 trajes lendários do guardião, cada um com a sua arma e o seu escudo (peças e desenho próprios de Reinos de Aldor).
Uso: guardioes44.py prev → /tmp/pt/m3.png   |  build [nomes] → /tmp/of/<id>.webp e a_guardiao_<arma>.webp"""
import sys, os
import sacerdotisas43 as M43
from sacerdotisas43 import *
K.O.clear(); K.TR.clear(); CLS = 'guardiao'
def T9(id_, nome, tipo, semcab, cores, corpo, cab): K.O['gua_' + id_] = (nome, CLS, 1, cores, corpo, cab, semcab); K.TR['gua_' + id_] = tipo
# ---------------- peças
def couraca(ex=[], pn='acc'): return [calca(1.0), bota(8.8, 1.3, 'o_m'), tronco('chest_m', 1.5, 'long', 1.2), lambda s, J: s.ell('chest_m', F_(J)(0, 1.4, 1.6), (6.4, 4.6, 4.8), M=J['headM'], k=.6), joelheira(), saiote('chest_m', 8, 6), bracal('chest_m', 1.8, 'o_m'), cinto('o_d', 0, 1.06), *([pano(pn, 'o_m', 2.4, 10)] if pn else []), *ex]
def ombro_g(g='chest_m', rim='o_m', gem='g_1'):   # ombreira grande em camadas
    def f(s, J):
        M = J['headM']
        for k, q in (('R', -1), ('L', 1)):
            c = J['sh' + k] + M @ v(q * 1.4, 1.6, .2)
            for i in range(3): s.ell(g, c + M @ v(q * i * 1.1, -i * 1.9, 0), (5.2 - i * .4, 3.0, 4.8 - i * .3), M=M); s.torus(rim, c + M @ v(q * (i * 1.1 + .5), -i * 1.9 - 1.2, 0), 4.5 - i * .3, .6, M=M @ rot_z(R(-q * 16)))
            s.sphere(gem, c + M @ v(q * .6, .4, 4.8), 1.35)
    return f
def ombro_e(g='chest_m', rim='o_m', e='o_w', L=6.4, n=3):   # com espinhos grandes
    return lambda s, J: (ombro_g(g, rim)(s, J), [s.pcone(e, J['sh' + k] + J['headM'] @ v(q * (1.6 + i * 1.6), 3.6 - i * 1.1, -.8), J['sh' + k] + J['headM'] @ v(q * (3.8 + i * 3.0), 3.6 + L - i * 2.4, -2.0), 1.9 - i * .2, .15) for k, q in (('R', -1), ('L', 1)) for i in range(n)])
def ombro_l(): return lambda s, J: (ombro_g()(s, J), [(s.ell('o_w', J['sh' + k] + J['headM'] @ v(q * 2.4, 3.6, 1.4), (4.4, 3.4, 3.8), M=J['headM']), s.ell('o_w', J['sh' + k] + J['headM'] @ v(q * 2.6, 2.4, 5.0), (2.2, 1.8, 1.8), M=J['headM']), [s.sphere('o_x', J['sh' + k] + J['headM'] @ v(q * 2.5 + e * 1.4, 4.2, 4.6), .65) for e in (-1, 1)], [s.pcone('o_m', J['sh' + k] + J['headM'] @ v(q * 2.4 + e * 2.6, 5.4, .4), J['sh' + k] + J['headM'] @ v(q * 2.4 + e * 3.8, 8.0, -.6), 1.3, .2) for e in (-1, 1)]) for k, q in (('R', -1), ('L', 1))])
def ombro_c(): return lambda s, J: (ombro_g('chest_m', 'o_m', 'g_1')(s, J), ombro_cranio()(s, J))
def asas_morcego(g='o_c', o='o_m'):   # asas de morcego abertas nas costas
    def f(s, J):
        M = J['headM']; sw = J.get('sw', 0)
        for q in (-1, 1):
            b = F_(J)(q * 2.4, 2, -5); t = F_(J)(q * 14.5, 15 + .6 * S_(sw), -6.4); P = [F_(J)(q * 21, 7, -6), F_(J)(q * 18.4, -2.5, -6), F_(J)(q * 12, -8, -6)]; s.cone(o, b, t, 1.3, 1.0); s.pcone(o, t, t + v(q * .6, 3.4, 0), 1.0, .1)
            for p in P: s.cone(o, t, p, .75, .3); s.ell(g, (b * .3 + t * .35 + p * .35), (3.9, np.linalg.norm(t - p) * .48, .6), M=look_axis(t - p))
            s.ell(g, (b + t) / 2 + v(q * .6, -2.6, 0), (5.0, 7.6, .6), M=look_axis(t - b))
    return f
def runas_v(g='g_1'): return lambda s, J: [s.cone(g, F_(J)(a, b, 6.4), F_(J)(c, d, 6.4), .55, .45) for a, b, c, d in ((-3.6, 3.4, -1.4, 1.2), (3.6, 3.4, 1.4, 1.2), (-1.4, 1.2, -3, -1.6), (1.4, 1.2, 3, -1.6))] + [s.cone(g, J['knee' + k] + v(-1, 1.4, 3), J['knee' + k] + v(1, -1.2, 3.2), .5, .4) for k in 'RL']
def coroa_p(g='h_a'): return lambda s, J: [s.pcone(g, P_(J)(S_(a) * 8.6, 6.4, C_(a) * 8.4 - .6), P_(J)(S_(a) * 9.2, 6.4 + l, C_(a) * 8.6 - 1), 1.7, .1) for a, l in ((0, 7.4), (.7, 5.4), (-.7, 5.4), (1.5, 6), (-1.5, 6), (2.4, 4), (-2.4, 4))]
E = lambda **k: B(**{'d': '#3a2c26', **k})
T9('fortaleza', 'Fortaleza Celestial', 'div', 1, E(metal='#f8f2e2', tec='#e6dac0', cap='#f6eedc', legs='#d4cab4', feet='#f4ead4', acc='#fffaf0', m='#eab23a', g='#ffe884', w='#fffdf6', d='#b8842e'), couraca([CP(), emblema('o_m', 2.2, .8, 'g_1')]), [ombro_l(), elmo_f('chest_m', 'o_m', 'g_1', asa='h_w'), halo('g_1', 9.6)])
T9('astral', 'Protetor Astral', 'div', 1, E(metal='#c4d2ec', tec='#2c3c86', cap='#26307a', legs='#7a8cb8', feet='#b4c4e4', acc='#2c44a0', m='#ecc052', g='#96dcff', w='#ffffff', d='#8a6a34', c2='#e0a868'), couraca([CP(), constela('g_1'), emblema('o_m', 2.2, .8, 'g_1'), estrelas('g_1', 8, 3, 15, .7)]), [ombro_g(), elmo_f('chest_m', 'o_m', 'g_1', asa='h_w'), halo('g_1', 9.4)])
T9('vazio', 'Guarda do Vazio', 'som', 1, E(metal='#5a5468', tec='#2c2838', cap='#3e2c5a', legs='#322e3e', feet='#4a4658', acc='#4a3070', m='#7c7490', g='#b85cff', w='#8c84a0', d='#201c28', ha='#6a5e84'), couraca([CR(), rubis('g_1')]), [ombro_e('chest_m', 'o_m', 'o_w', 6.4), elmo_f(), chifrao('h_a', 1.0, 1.15)])
T9('baluarte', 'Baluarte Abissal', 'som', 1, E(metal='#40605c', tec='#24383a', cap='#25443f', legs='#2a3c3c', feet='#36504c', acc='#26403c', hat='#243c3a', m='#8a9a80', g='#46ffa8', w='#ece0c0', d='#2c2622', ha='#c8b890'), couraca([CR(), fivela_cranio(), fogos('g_1', 5, 13)]), [ombro_c(), capuz_c('hat', .8), caveira_r('h_w', 'g_1'), chifrao('h_a', 1.0, 1.1)])
T9('santificado', 'Santificado do Sangue', 'san', 1, E(metal='#5e5660', tec='#3a2228', cap='#a81c28', legs='#3a343c', feet='#4e4852', acc='#b01e2a', m='#d8a548', g='#ff3a44', w='#c8a870', d='#241a1c', ha='#6c6470'), couraca([CP(), gola_alta('o_c', 'o_m'), rubis('g_1')]), [ombro_g('chest_m', 'o_m', 'g_1'), elmo_f(), coroa_p('h_a')])
T9('carmesim', 'Baluarte Carmesim', 'san', 1, E(metal='#6e4a4a', tec='#38262a', cap='#8e1e26', legs='#3a3034', feet='#54444a', acc='#a8202a', m='#b04a44', g='#ff4030', w='#8a7a7a', d='#221a1c', ha='#74605e'), couraca([CR(), runas_v('g_1')]), [ombro_e('chest_m', 'o_m', 'chest_m', 5.6), elmo_f(), chifrao('h_a', 1.0, 1.1)])
T9('sol', 'Paladino do Sol', 'div', 1, E(metal='#fff6e0', tec='#efe0ba', cap='#f0dfb4', legs='#e0d0a8', feet='#f6e6c0', acc='#fff6e0', m='#f2b830', g='#ffe070', w='#ffffff', d='#c08a2c', ha='#f2b830'), couraca([CP(), emblema('o_m', 2.8, .8, 'g_1'), orbes('g_1', 5, 13, 1, 1.0)]), [ombro_g('o_m', 'chest_m', 'g_1'), elmo_f('chest_m', 'o_m', 'g_1', asa='h_m'), halo('g_1', 9.6)])
T9('aurora', 'Sentinela da Aurora', 'div', 1, E(metal='#f8ecec', tec='#e8c8cc', cap='#f0c4c8', legs='#dcc8c8', feet='#f4e0dc', acc='#ffdce0', m='#e8ac64', g='#ffc0e0', w='#ffffff', d='#b07a4a'), couraca([CP(), emblema('o_m', 2.2, .8, 'g_1'), estrelas('g_1', 8, 3, 15, .7)]), [ombro_g('chest_m', 'o_m', 'g_1'), elmo_f('chest_m', 'o_m', 'g_1', asa='h_w'), halo('g_1', 9.4)])
T9('pesadelo', 'Fortaleza do Pesadelo', 'som', 1, E(metal='#443e54', tec='#282432', cap='#5a2c90', legs='#2c2836', feet='#3a3548', acc='#5a2c90', m='#625a78', g='#c060ff', w='#5c5470', d='#1c1824', ha='#7a50b0'), couraca([CR(), chamas('g_1', 'g_1', 6, 6), rachas('g_1')]), [ombro_e('chest_m', 'o_m', 'o_w', 7.4), elmo_f(), chifrao('h_a', 1.1, 1.2), crista_fogo('h_a', 'h_a') if 0 else testeira('h_a', 'g_1')])
T9('abismo', 'Baluarte do Abismo', 'som', 1, E(metal='#3e5660', tec='#223440', cap='#264a50', legs='#283a44', feet='#34484e', acc='#24444c', hat='#22363e', m='#a08458', g='#4affc0', w='#dccca4', d='#4a3a2a', ha='#c4b084'), couraca([CR(), fivela_cranio(), almas('g_1')]), [ombro_e('chest_m', 'o_m', 'o_w', 6.0, 3), capuz_c('hat', .9), rosto_escuro('g_1'), chifrao('h_a', 1.1, 1.1)])
T9('cavaleiro', 'Cavaleiro de Sangue', 'san', 1, E(metal='#5a565e', tec='#34282c', cap='#8a1822', legs='#38343c', feet='#4a464e', acc='#a81c26', m='#8c8892', g='#ff3a40', w='#a8a4ac', d='#241c1e', ha='#5c5862'), couraca([asas_morcego('o_c', 'chest_m'), gola_alta('o_c', 'o_m'), rubis('g_1')]), [ombro_g('chest_m', 'o_m', 'g_1'), elmo_f(), chifrao('h_a', .95, 1.0)])
T9('monarca', 'Monarca do Carmim', 'san', 1, E(metal='#8c2a30', tec='#3a2024', cap='#b01e28', legs='#4a2a2e', feet='#6a2a30', acc='#c02430', m='#c89a5c', g='#ff4a3a', w='#e4cca0', d='#2a1a1c', ha='#e0c890'), couraca([CR(), gola_alta('o_c', 'o_m'), runas_v('g_1')]), [ombro_e('chest_m', 'o_m', 'o_w', 6.4), elmo_f(), coroa_p('h_m'), chifrao('h_a', 1.05, 1.2)])
# ---------------- arma + escudo: metal, borda, brilho, face do escudo, tipo de arma, brasão
AE = {'fortaleza': ('#f0c860', '#e8b03a', '#fff0a0', '#fbf4e0', 'martelo', 'sol'), 'astral': ('#8ab0ec', '#e8b84a', '#a8e8ff', '#2a3a92', 'martelo', 'astro'), 'vazio': ('#5c5670', '#6e6684', '#c468ff', '#3a3448', 'mangual', 'olho'), 'baluarte': ('#6a7a76', '#e4d6b0', '#46ffa8', '#3a4c46', 'martelo', 'cranio'),
      'santificado': ('#8c8894', '#dca848', '#ff3a48', '#4a1a24', 'flange', 'morcego'), 'carmesim': ('#7a5a5a', '#8a7a7a', '#ff4a38', '#5a4448', 'estrela', 'gema'), 'sol': ('#ffc040', '#f0b030', '#fff2a8', '#fff2cc', 'flange', 'sol'), 'aurora': ('#e8b070', '#e8ac64', '#ffd0ea', '#f8dce0', 'flange', 'astro'),
      'pesadelo': ('#4a4460', '#5c5474', '#c868ff', '#2e2a3a', 'estrela', 'olho'), 'abismo': ('#50666c', '#a88a5c', '#4affc0', '#2a424a', 'mangual', 'cranio'), 'cavaleiro': ('#6e6a74', '#8c8892', '#ff3a44', '#3c363e', 'martelo', 'gema'), 'monarca': ('#7a3a3e', '#d8b888', '#ff4a40', '#5a1a22', 'estrela', 'gema')}
_ant4 = K.arma_pele
def pele44(cls, pl):
    if cls != CLS or pl not in AE: return _ant4(cls, pl)
    me, bo, br, fa, arma, bras = AE[pl]; m = {'w_me': (ramp(hx(me)), .9), 'w_bo': (ramp(hx(bo)), .8), 'w_br': (ramp(hx(br)), 1.7), 'w_fa': (ramp(hx(fa)), .4), 'w_ca': (ramp(hx('#5a3c2c')), .1), 'w_xx': (ramp(hx('#120c1c')), 0), 'w_os': (ramp(hx('#ece0c0')), .4)}
    def f(s, J):
        M = J['headM']; R_ = J['wrR'] + J['fdirR'] * 1.3; out = M @ v(-1, 0, 0); fw = M @ v(0, 0, 1); bd = norm(J['fdirR'] if J['P']['hold'] == 'slash' else v(0, 1, 0) * .8 + out * .45 + fw * .3); A = look_axis(bd); hd = R_ + bd * 11.4; L_ = lambda x, y, z: hd + A @ v(x, y, z)
        s.cone('w_ca', R_ - bd * 2.4, R_ + bd * 9.4, 1.25, 1.25); s.sphere('w_bo', R_ - bd * 2.8, 1.3); s.torus('w_bo', R_ + bd * 7.6, 1.4, .5, M=A)
        if arma == 'martelo':
            s.box('w_me', hd, (4.6, 2.5, 2.7), rr=.5, M=A); [s.box('w_bo', L_(q * 4.3, 0, 0), (.9, 3.0, 3.2), rr=.4, M=A) for q in (-1, 1)]; s.sphere('w_br', L_(0, 0, 2.7), 1.5); s.pcone('w_bo', L_(0, 2, 0), L_(0, 6, 0), 1.5, .1)
        elif arma == 'flange': s.cone('w_me', L_(0, -2.6, 0), L_(0, 3, 0), 1.8, 1.6); [(s.pcone('w_me', L_(S_(a) * 1.6, -2.4, C_(a) * 1.6), L_(S_(a) * 5.4, 1.0, C_(a) * 5.4), 1.3, .5), s.pcone('w_me', L_(S_(a) * 5.2, .8, C_(a) * 5.2), L_(S_(a) * 1.4, 4.2, C_(a) * 1.4), 1.2, .5)) for a in np.arange(.4, 6.3, 1.0472)]; s.pcone('w_br', L_(0, 2.6, 0), L_(0, 7, 0), 1.6, .1)
        else:
            c = hd
            if arma == 'mangual': c = R_ + bd * 9 + out * 5.6 + v(0, -6.6, 0) + fw; P = [R_ + bd * 9.6, R_ + bd * 10 + out * 2.8, R_ + bd * 9.4 + out * 4.8 + v(0, -2.2, 0), c + v(0, 2.4, 0)]; [s.sphere('w_bo', P[i] * (1 - t) + P[i + 1] * t, .85) for i in range(3) for t in (0, .5)]
            s.sphere('w_me', c, 3.3); [s.pcone('w_me' if arma == 'mangual' else 'w_bo', c + norm(v(*d)) * 2.4, c + norm(v(*d)) * 6.0, 1.35, .1) for d in ((1, 0, .2), (-1, 0, .2), (0, 1, .2), (0, -1, .2), (0, 0, 1), (.7, .7, .3), (-.7, .7, .3), (.7, -.7, .3), (-.7, -.7, .3))]; s.sphere('w_br', c + fw * 2.8, 1.1)
        # escudo alto, com brasão
        n = norm(M @ v(.10, .16, 1)); c = J['elL'] * .45 + J['wrL'] * .55 + n * 2.6 + v(0, .6, 0) + M @ v(3.0, 0, 0); U = norm(v(0, 1, 0) - n * n[1]); S1 = norm(np.cross(U, n)); Q = np.stack([S1, U, n], 1); X_ = lambda x, y, z=0: c + S1 * x * 1.15 + U * y * 1.15 + n * z; D45 = Q @ rot_z(R(45))
        for g, e, z in (('w_bo', 1.0, 0), ('w_fa', 0, .75)): s.box(g, X_(0, .6, z), (5.3 + e, 5.2 + e * .6, .6), rr=.3, M=Q); s.box(g, X_(0, -3.8, z), (3.75 + e * .75, 3.75 + e * .75, .6), rr=.3, M=D45); s.box(g, X_(0, 4.6, z), (2.8 + e * .75, 2.8 + e * .75, .6), rr=.3, M=D45)
        [s.pcone('w_bo', X_(q * 5.0, 5), X_(q * 6.8, 7.6), 1.2, .1) for q in (-1, 1)]
        ray = lambda a, r0, r1, g='w_bo', w=1.15: s.pcone(g, X_(S_(a) * r0, .4 + C_(a) * r0, 1.5), X_(S_(a) * r1, .4 + C_(a) * r1, 1.3), w, .15)
        if bras == 'sol': [ray(i * .785, 1.6, 6.4 if i % 4 == 0 else 4.6) for i in range(8)]; s.sphere('w_br', X_(0, .4, 1.4), 2.3)
        elif bras == 'astro': [ray(i * .785, 1.0, 6.2 if i % 4 == 0 else 4.0 if i % 2 == 0 else 2.8, 'w_bo' if i % 2 == 0 else 'w_br') for i in range(8)]; s.sphere('w_br', X_(0, .4, 1.6), 1.5); [s.sphere('w_br', X_(x, y, 1.5), .55) for x, y in ((-3.2, 4), (3.2, 3.4), (-2.8, -3.2), (2.4, -4.2), (0, -6))]
        elif bras == 'olho': s.ell('w_br', X_(0, .4, 1.2), (3.0, 2.3, 1.1), M=Q); s.box('w_xx', X_(0, .4, 2.3), (.55, 1.9, .4), rr=.3, M=Q); [(s.cone('w_br', X_(x, y, 1.5), X_(x * 1.4, y * 1.5, 1.5), .5, .4), s.cone('w_br', X_(x * 1.4, y * 1.5, 1.5), X_(x * 1.3 + .8, y * 2.1, 1.5), .4, .2)) for x, y in ((2, 2.4), (-2, 2.6), (1.8, -2.6), (-1.8, -2.4))]
        elif bras == 'cranio': s.ell('w_os', X_(0, 1.2, 1.2), (3.6, 3.3, 1.9), M=Q); s.box('w_os', X_(0, -2.2, 1.3), (2.2, 1.5, 1.2), rr=.6, M=Q); [s.sphere('w_xx', X_(q * 1.5, 1.0, 2.6), 1.15) for q in (-1, 1)]; [s.sphere('w_br', X_(q * 1.5, 1.0, 3.4), .65) for q in (-1, 1)]; [s.pcone('w_br', X_(x, 4.2, 1.2), X_(x * 1.3, 4.2 + l, 1.0), 1.1, .1) for x, l in ((-1.8, 3), (0, 5), (1.8, 3.4))]; s.pcone('w_br', X_(0, -4, 1.3), X_(0, -7.4, 1.2), .8, .1)
        elif bras == 'morcego': s.ell('w_xx', X_(0, 1.4, 1.4), (1.3, 2.4, .9), M=Q); [(s.ell('w_xx', X_(q * 2.7, 2.2, 1.3), (2.4, 1.3, .6), M=Q @ rot_z(R(q * 24))), s.pcone('w_xx', X_(q * 3.6, 2.6, 1.3), X_(q * 4, -1, 1.3), .9, .1)) for q in (-1, 1)]; [s.sphere('w_br', X_(q * .5, 2.8, 2.2), .45) for q in (-1, 1)]; s.pcone('w_br', X_(0, -2, 1.4), X_(0, -6.6, 1.2), 1.5, .1); s.pcone('w_br', X_(0, 5, 1.2), X_(0, 7.6, 1.2), .9, .1)
        elif bras == 'gema': [ray(a, 1.5, r, 'w_bo', 1.0) for a, r in ((0, 6.4), (1.571, 4.6), (-1.571, 4.6), (3.1416, 7))]; s.ell('w_br', X_(0, .4, 1.4), (2.0, 2.5, 1.4), M=Q); [s.cone('w_br', X_(x, y, 1.4), X_(x2, y2, 1.4), .45, .25) for x, y, x2, y2 in ((1.4, 2, 3.4, 4.4), (-1.4, 2, -3, 4), (1.3, -1.6, 2.8, -4), (-1.3, -1.6, -2.6, -4.4))]
    return f, m
K.arma_pele = pele44
PAR = [(k, k[4:]) for k in K.O]
def compoe(k, pl, bt, a, f, d):
    C, H, br, J = K.quadro(k, bt, a, f, d); im = Image.new('RGBA', (64, 64)); p, q = pele(J, bt, d); w, _ = K.quadro_arma(CLS, pl, bt, a, f, d); im.alpha_composite(p); im.alpha_composite(Image.fromarray(C, 'RGBA')); im.alpha_composite(q); im.alpha_composite(Image.fromarray(H, 'RGBA')); im.alpha_composite(Image.fromarray(w, 'RGBA')); return im
def linha(q):
    W = Image.new('RGBA', (64 * 4, 64), (70, 96, 58, 255))
    for x, (a, d, f) in enumerate((('walk', 'down', 0), ('walk', 'right', 3), ('walk', 'up', 0), ('slash', 'down', 3))): W.alpha_composite(compoe(q[0], q[1], 'male', a, f, d), (x * 64, 0))
    return W
def faz(j): K.monta(j[1]) if j[0] == 't' else X.armas36((CLS, j[1]))
if __name__ == '__main__':
    from multiprocessing import Pool
    if sys.argv[1] == 'prev':
        L = Pool(2).map(linha, PAR); W = Image.new('RGBA', (256 * 3, 64 * 4)); [W.paste(l, (i % 3 * 256, i // 3 * 64)) for i, l in enumerate(L)]; W.resize((2304, 768), 0).save('/tmp/pt/m3.png')
    else: Pool(2).map(faz, [('t', k) for k, p in PAR if not sys.argv[2:] or p in sys.argv[2:]] + [('a', p) for p in AE if not sys.argv[2:] or p in sys.argv[2:]], chunksize=1)
