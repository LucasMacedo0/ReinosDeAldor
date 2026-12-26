"""Trajes da Torre Infinita (v67), um por classe: armadura de noite com ouro, runas de luz e coroa de estrelas.
Uso: torre67.py prev → /tmp/pt/torre.png  |  build <pasta do jogo> → assets/trajes/p67_torre.webp + js/data/trajes67.js"""
import sys, os, json
import outfits36 as X
from outfits36 import *
K.O.clear()
C_T = lambda **k: A('#4a5494', '#2a3478', '#303a8c', **{**dict(m='#f4cf6a', g='#6af0ff', w='#ffffff', legs='#323a74', feet='#4a5494', acc='#4a58c0', hat='#20265a', ha='#46508a', d='#8a6a34', c2='#2c347a'), **k})
def coroa_inf(alto=1): return lambda s, J: (s.torus('h_m', P_(J)(0, 4.4, -.2), J['D']['hr'] + .7, 1.0, M=J['headM'] @ rot_x(R(-8))), [s.pcone('h_m' if i % 2 else 'g_1', P_(J)(S_(a) * 9.4, 5, C_(a) * 9.2 - .3), P_(J)(S_(a) * 10.8, 6 + (9 if i == 0 else 4.6 + (i % 2) * 2) * alto, C_(a) * 10.4 - .4), 1.6, .1) for i, a in enumerate(np.linspace(0, 6.283, 11)[:-1])], s.ell('g_1', P_(J)(0, 5.2, 10.6), (1.4, 1.9, .9), M=J['headM']))
def anel_inf(): return lambda s, J: (s.torus('h_m', P_(J)(0, 4.6, -7.2), 12.6, .7, M=J['headM'] @ rot_x(R(90))), s.torus('g_1', P_(J)(0, 4.6, -7.4), 10.6, .8, M=J['headM'] @ rot_x(R(90))), [s.pcone('g_1', P_(J)(S_(a) * 13, 4.6 + C_(a) * 13, -7), P_(J)(S_(a) * (15.4 + l), 4.6 + C_(a) * (15.4 + l), -7), 1.5, .1) for a, l in ((0, 3.4), (.8, 0), (-.8, 0), (1.571, 2), (-1.571, 2))])
CA = CS('g_1', runa='g_1', gola=True, w=1.25); OM = ombreira('chest_m', 5, 3, 'o_m', 'g_1', 2); EX = [estrelas('g_1', 14), orbes('g_1', 5, 12.5, 3), emblema('o_m', 2.2, .4, 'g_1')]
F = 0
def T(id_, nome, cls, corpo, cab, sem=0, **k): K.O['tor_' + id_] = (nome, cls, 1, C_T(**k), corpo, cab, sem)
T('gue', 'Conquistador do Infinito', 'guerreiro', pesada(OM, [*EX, tabardo('acc', 2.8, 9)], CA), [anel_inf(), elmo('h_a', 'aberto', asa='h_m'), coroa_inf(.8)])
T('gua', 'Muralha do Infinito', 'guardiao', pesada(ombreira('chest_m', 5.8, 3, 'o_m', 'g_1', 3), [*EX, tabardo('acc', 3.2, 9)], CA), [anel_inf(), elmo('h_a', 'fenda', rim='h_m', asa='h_w'), olhos('g_1', 1.1)], 1)
T('arq', 'Flecha do Infinito', 'arqueira', pesada(ombreira('chest_m', 4.2, 2, 'o_m', 'g_1', 2), [*EX, fenda('chest', 'o_m', 9, 2.3, .8)], CA), [anel_inf(), capuz('hat', 1.0), coroa_inf(.7)])
T('mag', 'Astrônomo do Infinito', 'mago', rob([ombro('acc', 2.2), *EX, CA, tabardo('acc', 2.4, 11), barra('g_1', 2.4, 8.9, .7)], 9.6), [anel_inf(), chapeu(1.4, 6.4, 1.3, 'h_m', 'g_1')])
T('sac', 'Voz do Infinito', 'sacerdotisa', rob([ombro('acc', 2.2), *EX, CA, tabardo('o_w', 2.2, 11), barra('g_1', 2.4, 8.9, .7)], 9.2), [anel_inf(), coroa_inf(1.1), veu('hat', 'g_1')], acc='#e8ecff', w='#ffffff')
T('nec', 'Coveiro do Infinito', 'necromante', rob([ombreira('chest_m', 4.8, 4, 'o_m', 'g_1', 2), *EX, CA, chamas('g_1', 'g_1', 5, 6)], 9.4), [anel_inf(), capuz('hat', 1.6), olhos('g_1', 1.5), coroa_inf(.8)], 1)
T('mon', 'Punho do Infinito', 'monge', mon([ombreira('chest_m', 3.8, 2, 'o_m', 'g_1'), contas('g_1', 1.2), *EX, CS('g_1', runa='g_1', w=1.1)]), [anel_inf(), tiara('h_m', 'g_1'), coroa_inf(.6)])
T('inv', 'Chamado do Infinito', 'invocador', rob([ombro('acc', 2), *EX, CA, penas('o_c', 5, 8, 'acc'), barra('g_1', 2.4, 8.9, .7)], 9.2), [anel_inf(), chifres('h_m', 1.2, 1.3), tiara('h_m', 'g_1')])
def lin(k):
    W = Image.new('RGBA', (320, 64), (70, 96, 58, 255)); cls = K.O[k][1]; bt = 'female' if cls in ('sacerdotisa', 'arqueira', 'invocador') else 'male'
    for x, (a, d, f) in enumerate((('walk', 'down', 0), ('walk', 'right', 3), ('walk', 'up', 0), ('slash', 'down', 3), ('spellcast', 'right', 4))):
        try:
            Q, H, br, J = K.quadro(k, bt, a, f, d); im = Image.new('RGBA', (64, 64)); p, q = pele(J, bt, d); im.alpha_composite(p); im.alpha_composite(Image.fromarray(Q, 'RGBA')); im.alpha_composite(q); im.alpha_composite(Image.fromarray(H, 'RGBA')); W.alpha_composite(im, (x * 64, 0))
        except Exception as e: print(k, a, repr(e))
    return W
if __name__ == '__main__':
    from multiprocessing import Pool
    if sys.argv[1] == 'prev': L = Pool(2).map(lin, list(K.O)); W = Image.new('RGBA', (640, 64 * 4)); [W.paste(l, (i % 2 * 320, i // 2 * 64)) for i, l in enumerate(L)]; W.resize((1920, 768), 0).save('/tmp/pt/torre.png')
    else:
        Pool(2).map(K.monta, list(K.O), chunksize=1); J_ = sys.argv[2]; b = b''; P = {}; L = []
        for k, o in K.O.items(): d = open(f'/tmp/of/{k}.webp', 'rb').read(); P['trajes/' + k] = ['p67_torre', len(b), len(d)]; b += d; L.append([k, o[0], o[1], o[6]])
        open(J_ + '/assets/trajes/p67_torre.webp', 'wb').write(b); open(J_ + '/js/data/trajes67.js', 'w').write('/* Trajes da Torre Infinita — gerado por ferramentas_arte/r3d/torre67.py */\n' + json.dumps(L, ensure_ascii=False) + ".forEach(([id, n, cls, semCab]) => { const t = { id, n, cls, p: null, lend: 1, semCab, c: '#3a4272', br: '#6af0ff', tipo: 'torre' }; TRAJES.push(t); TRAJE[id] = t });\nObject.assign(PACOTE, " + json.dumps(P) + ");\nARMAS_V.push({ id: 'infinito', n: 'Arma do Infinito', raide: 1, torre: 1, br: '#6af0ff' });\n"); print(len(b) // 1024, 'KB')
