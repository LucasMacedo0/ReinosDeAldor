"""Trajes da temporada Maré Negra (v128), um por classe: casacos de capitão afogado, tricórnio, dragonas de osso,
luz verde de fantasma. Gera as camadas do corpo (assets/trajes/p128_mare.webp) e as peças em alta (hd_mare.webp).
Uso: mare.py prev → /tmp/mare/prev.png | build"""
import sys, os, json, io
os.environ.setdefault('PYTHONHASHSEED', '0')
import core
core.BIN = '/tmp/mare/sdf'
import outfits36 as X
from outfits36 import *
K.O.clear()
RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
SAIDA = os.path.join(RAIZ, 'client', 'public', 'assets', 'trajes')

COR = dict(gue=('#2a7a74', '#1a4a4a', '#22605c'), gua=('#35678a', '#1e3a52', '#28506e'), arq=('#8a2a44', '#521828', '#6e2036'), mag=('#3a50a8', '#222e66', '#2e4088'), sac=('#cfeade', '#8ab8ac', '#aed4c8'), nec=('#3e3866', '#24203e', '#322c52'), mon=('#2e8a72', '#1a5244', '#247060'), inv=('#6a3884', '#40204e', '#54306a'))
C_M = lambda cl, **k: A(*COR[cl], **{**dict(m='#d9c58a', g='#5dffb0', w='#e8e2cc', legs='#182a30', feet='#2a2018', acc='#7a1f2c', hat='#141c22', ha='#24333a', d='#7a6436', c2='#0f2a2c'), **k})

def tricornio(alto=1.0):
    """chapéu de três pontas com caveira e pluma fantasma"""
    def f(s, J):
        M = J['headM']; r = J['D']['hr']
        s.ell('hat', P_(J)(0, 6.2, -.4), (r * .82, 3.4 * alto, r * .8), M=M)
        for i, a in enumerate((0, 2.094, 4.189)):
            q = P_(J)(S_(a + 3.1416) * (r + 2.2), 5.0 + (1.4 if i else .4), C_(a + 3.1416) * (r + 2.2))
            s.ell('hat', q, (5.2, 1.5, 3.2), M=M @ rot_y(a) @ rot_x(R(-22)))
        s.torus('h_m', P_(J)(0, 4.6, -.3), r * .86, .7, M=M)
        s.sphere('h_w', P_(J)(0, 6.4, r * .8), 1.5)
        for i in range(5):
            s.ell('g_1', P_(J)(-r * .7 - i * 1.1, 8 + i * 2.1, -1 - i * .9), (1.7 - i * .2, 2.5 - i * .2, 1.0), M=M @ rot_x(R(-8)))
    return f

def dragonas():
    return ombreira('chest_m', 4.6, 3, 'o_m', 'g_1', 2)

CA = CS('g_1', runa='g_1', gola=True, w=1.2)
EX = [emblema('o_m', 2.3, .5, 'g_1'), orbes('g_1', 3, 12.5, 2, .8)]

def T(id_, nome, cls, corpo, cab, sem=0, **k):
    K.O['mare_' + id_] = (nome, cls, 1, C_M(id_, **k), corpo, cab, sem)

T('gue', 'Capitão da Maré Negra', 'guerreiro', pesada(dragonas(), [*EX, tabardo('acc', 2.8, 9)], CA), [tricornio(1.0), olhos('g_1', .9)])
T('gua', 'Couraça do Naufrágio', 'guardiao', pesada(ombreira('chest_m', 5.6, 3, 'o_m', 'g_1', 3), [*EX, tabardo('acc', 3.2, 9)], CA), [elmo('h_a', 'fenda', rim='h_m', asa='h_w'), olhos('g_1', 1.2)], 1)
T('arq', 'Corsária das Sombras', 'arqueira', pesada(ombreira('chest_m', 4.0, 2, 'o_m', 'g_1', 1), [*EX, fenda('chest', 'o_m', 10, 2.3, .8)], CA), [tricornio(.85)])
T('mag', 'Oráculo Afogado', 'mago', rob([ombro('acc', 2.2), *EX, CA, tabardo('acc', 2.4, 11), barra('g_1', 2.4, 8.9, .7)], 9.6), [tricornio(1.5), olhos('g_1', .9)])
T('sac', 'Dama do Farol', 'sacerdotisa', rob([ombro('o_w', 2.2), *EX, CA, tabardo('o_w', 2.2, 11), barra('g_1', 2.4, 8.9, .7)], 9.2), [veu('hat', 'g_1'), tiara('h_m', 'g_1')], acc='#e8fff4', hat='#cfe8dc')
T('nec', 'Barqueiro dos Afogados', 'necromante', rob([ombreira('chest_m', 4.8, 4, 'o_m', 'g_1', 2), *EX, CA, chamas('g_1', 'g_1', 5, 5.5)], 9.4), [capuz('hat', 1.6), olhos('g_1', 1.6)], 1)
T('mon', 'Lobo do Mar', 'monge', mon([ombreira('chest_m', 3.6, 2, 'o_m', 'g_1'), contas('g_1', 1.2), *EX, CS('g_1', runa='g_1', w=1.1)]), [tiara('h_m', 'g_1'), olhos('g_1', .8)], acc='#a02a34')
T('inv', 'Senhor das Profundezas', 'invocador', rob([ombro('acc', 2), *EX, CA, penas('o_c', 5, 8, 'acc'), barra('g_1', 2.4, 8.9, .7)], 9.2), [chifres('h_m', 1.0, 1.2), tiara('h_m', 'g_1'), olhos('g_1', 1.0)])

def lin(k):
    W = Image.new('RGBA', (320, 64), (70, 96, 58, 255)); cls = K.O[k][1]; bt = 'female' if cls in ('sacerdotisa', 'arqueira', 'invocador') else 'male'
    for x, (a, d, f) in enumerate((('walk', 'down', 0), ('walk', 'right', 3), ('walk', 'up', 0), ('slash', 'down', 3), ('spellcast', 'right', 4))):
        Q, H, br, J = K.quadro(k, bt, a, f, d); im = Image.new('RGBA', (64, 64)); p, q = pele(J, bt, d); im.alpha_composite(p); im.alpha_composite(Image.fromarray(Q, 'RGBA')); im.alpha_composite(q); im.alpha_composite(Image.fromarray(H, 'RGBA')); W.alpha_composite(im, (x * 64, 0))
    return W

if __name__ == '__main__':
    from multiprocessing import Pool
    if sys.argv[1] == 'prev':
        L = Pool(2).map(lin, list(K.O)); W = Image.new('RGBA', (640, 64 * 4)); [W.paste(l, (i % 2 * 320, i // 2 * 64)) for i, l in enumerate(L)]; W.resize((1920, 768), 0).save('/tmp/mare/prev.png')
    else:
        Pool(2).map(K.monta, list(K.O), chunksize=1); b = b''; P = {}
        for k in K.O:
            d = open(f'/tmp/of/{k}.webp', 'rb').read(); P['trajes/' + k] = ['p128_mare', len(b), len(d)]; b += d
        open(os.path.join(SAIDA, 'p128_mare.webp'), 'wb').write(b)
        json.dump(dict(P=P, N=[[k, o[0], o[1], o[6]] for k, o in K.O.items()]), open('/tmp/mare/corpo.json', 'w'), ensure_ascii=False)
        print(len(b) // 1024, 'KB')
