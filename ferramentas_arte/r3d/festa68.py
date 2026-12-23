"""Trajes do Festival (v68), um por classe: roupa de festa vermelha e verde-água, ouro, laços e plumas.
Uso: festa68.py prev → /tmp/pt/festa.png  |  build <pasta do jogo> → assets/trajes/p68_festa.webp + js/data/trajes68.js"""
import sys, os, json
import outfits36 as X
from outfits36 import *
K.O.clear()
C_T = lambda **k: A('#fff0d4', '#c42c54', '#1c9c8e', **{**dict(m='#ffd45a', g='#ffef9a', w='#fff8e8', legs='#2a7a86', feet='#7a3a5a', acc='#ffc44a', hat='#c02a54', ha='#fff0d4', d='#a0602a', c2='#167a70'), **k})
CA = CS('g_1', gola=True, w=1.2); OM = lambda a=4, n=2: ombreira('chest_m', a, n, 'o_m', 'g_1', 2); EX = [laco('o_m'), orbes('g_1', 4, 12, 3), emblema('o_m', 2.0, .4, 'g_1'), estrelas('g_1', 8)]
def T(id_, nome, cls, corpo, cab, sem=0, **k): K.O['fes_' + id_] = (nome, cls, 1, C_T(**k), corpo, cab, sem)
T('gue', 'Campeão do Festival', 'guerreiro', pesada(OM(4.6), [*EX, tabardo('acc', 2.8, 9)], CA), [elmo('h_a', 'aberto', asa='h_m'), pluma('h_w', 1, 9), pluma('h_1' if 0 else 'h_m', -1, 8)])
T('gua', 'Porteiro do Festival', 'guardiao', pesada(OM(5.6, 3), [*EX, tabardo('acc', 3.2, 9)], CA), [elmo('h_a', 'fenda', rim='h_m', asa='h_w'), olhos('g_1', 1.1), pluma('h_m', 1, 10)], 1)
T('arq', 'Dançarina das Flechas', 'arqueira', pesada(OM(3.8), [*EX, fenda('chest', 'o_m', 9, 2.3, .8)], CA), [rosas('h_r', 'h_l', 7), pluma('h_w', 1, 8)])
T('mag', 'Mago dos Fogos', 'mago', rob([ombro('acc', 2.2), *EX, CA, tabardo('acc', 2.4, 11), barra('o_m', 2.4, 8.9, .7)], 9.6), [chapeu(1.4, 6.4, 1.3, 'h_m', 'g_1'), pluma('h_w', 1, 8)])
T('sac', 'Madrinha da Festa', 'sacerdotisa', rob([ombro('acc', 2.2), *EX, CA, tabardo('o_w', 2.2, 11), barra('o_m', 2.4, 8.9, .7)], 9.2), [tiara('h_m', 'g_1'), rosas('h_r', 'h_l', 5)], acc='#fff0f4')
T('nec', 'Mestre de Cerimônias', 'necromante', rob([OM(4.4, 3), *EX, CA, fenda('chest', 'o_m', 9, 2.3, .8)], 9.4), [mascara_t('h_w', 'g_1', 1), pluma('h_m', 1, 10), pluma('h_w', -1, 10)], 1, acc='#7a3ac0')
T('mon', 'Acrobata do Festival', 'monge', mon([OM(3.4), contas('g_1', 1.2), *EX, CS('g_1', w=1.1)]), [tiara('h_m', 'g_1'), pluma('h_w', 1, 9)])
T('inv', 'Domador da Festa', 'invocador', rob([ombro('acc', 2), *EX, CA, penas('o_c', 5, 8, 'acc'), barra('o_m', 2.4, 8.9, .7)], 9.2), [tiara('h_m', 'g_1'), pluma('h_w', 1, 9), pluma('h_m', -1, 9)])
def lin(k):
    W = Image.new('RGBA', (320, 64), (70, 96, 58, 255)); cls = K.O[k][1]; bt = 'female' if cls in ('sacerdotisa', 'arqueira', 'invocador') else 'male'
    for x, (a, d, f) in enumerate((('walk', 'down', 0), ('walk', 'right', 3), ('walk', 'up', 0), ('slash', 'down', 3), ('spellcast', 'right', 4))):
        try:
            Q, H, br, J = K.quadro(k, bt, a, f, d); im = Image.new('RGBA', (64, 64)); p, q = pele(J, bt, d); im.alpha_composite(p); im.alpha_composite(Image.fromarray(Q, 'RGBA')); im.alpha_composite(q); im.alpha_composite(Image.fromarray(H, 'RGBA')); W.alpha_composite(im, (x * 64, 0))
        except Exception as e: print(k, a, repr(e))
    return W
if __name__ == '__main__':
    from multiprocessing import Pool
    if sys.argv[1] == 'prev': L = Pool(2).map(lin, list(K.O)); W = Image.new('RGBA', (640, 64 * 4)); [W.paste(l, (i % 2 * 320, i // 2 * 64)) for i, l in enumerate(L)]; W.resize((1920, 768), 0).save('/tmp/pt/festa.png')
    else:
        Pool(2).map(K.monta, list(K.O), chunksize=1); J_ = sys.argv[2]; b = b''; P = {}; L = []
        for k, o in K.O.items(): d = open(f'/tmp/of/{k}.webp', 'rb').read(); P['trajes/' + k] = ['p68_festa', len(b), len(d)]; b += d; L.append([k, o[0], o[1], o[6]])
        open(J_ + '/assets/trajes/p68_festa.webp', 'wb').write(b); open(J_ + '/js/data/trajes68.js', 'w').write('/* Trajes do Festival — gerado por ferramentas_arte/r3d/festa68.py */\n' + json.dumps(L, ensure_ascii=False) + ".forEach(([id, n, cls, semCab]) => { const t = { id, n, cls, p: null, lend: 1, semCab, c: '#d03a5e', br: '#ffef9a', tipo: 'festa' }; TRAJES.push(t); TRAJE[id] = t });\nObject.assign(PACOTE, " + json.dumps(P) + ");\n")
