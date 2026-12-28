"""Trajes novos da loja de Eventos (v152): Floresta Viva e Luar, um por classe em cada tema.
Uso: festa152.py prev → /tmp/f152/prev.png | build (grava assets/trajes/p152_<tema>.webp e /tmp/f152/corpo.json)"""
import sys, os, json
os.environ.setdefault('PYTHONHASHSEED', '0')
import core
core.BIN = '/tmp/mare/sdf'
import outfits36 as X
from outfits36 import *
K.O.clear()
RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
SAIDA = os.path.join(RAIZ, 'client', 'public', 'assets', 'trajes')
os.makedirs('/tmp/f152', exist_ok=True)

def coroa_folhas(r=11, y=5):
    """galho em roda nas costas, com folhas e flores"""
    def f(s, J):
        M = J['headM']; s.torus('h_m', P_(J)(0, y, -7), r, 1.2, M=M @ rot_x(R(90)))
        for i, a in enumerate(np.linspace(0, 6.283, 15)[:-1]):
            b = r + (4.6 if i % 2 else 2.8)
            s.ell('h_l' if i % 3 else 'g_1', P_(J)(S_(a) * b, y + C_(a) * b, -7), (1.9, 3.9, .9), M=M @ rot_z(-a - .5))
        for a in (.5, 1.9, 3.6, 5.2):
            s.sphere('h_r', P_(J)(S_(a) * r, y + C_(a) * r, -5.6), 2.0); s.sphere('g_1', P_(J)(S_(a) * r, y + C_(a) * r, -4.2), .9)
    return f

def lua_costas(r=12, y=6):
    """crescente de prata nas costas com três estrelas"""
    def f(s, J):
        M = J['headM']
        for i, a in enumerate(np.linspace(.35, 5.0, 22)):
            g = np.sin((a - .35) / 4.65 * 3.1416); s.ell('h_w', P_(J)(S_(a) * r, y + C_(a) * r, -7), (.7 + 2.5 * g, 1.9, 1.0), M=M @ rot_z(-a + 1.57))
        for a, d, t in ((5.75, 9, 1.9), (6.2, 15, 1.4), (5.3, 15.5, 1.3)):
            q = (S_(a) * d, y + C_(a) * d)
            for k in range(4): b = k * 1.571; s.pcone('g_1', P_(J)(*q, -7), P_(J)(q[0] + S_(b) * t * 2.2, q[1] + C_(b) * t * 2.2, -7), t * .6, .1)
    return f

TEMA = {
 'flo': (('#4c7a34', '#5a4022', '#3a5c28'), dict(m='#c89a4a', g='#c8ff7a', w='#f0e8cc', legs='#4a3a24', feet='#5a3c20', acc='#d86a8a', hat='#5a7a34', ha='#8a6236', d='#6a4a26', c2='#2e4a20'), 'da Floresta'),
 'lua': (('#24306a', '#8a96c8', '#32427e'), dict(m='#dfe6f4', g='#bfe0ff', w='#ffffff', legs='#1e2650', feet='#4a5688', acc='#5a4aa8', hat='#1e2858', ha='#c8d2ea', d='#8a94b8', c2='#141b40'), 'do Luar')}
NCL = dict(gue=('guerreiro', 'Guerreiro'), gua=('guardiao', 'Guardião'), arq=('arqueira', 'Arqueira'), mag=('mago', 'Mago'), sac=('sacerdotisa', 'Sacerdotisa'), nec=('necromante', 'Necromante'), mon=('monge', 'Monge'), inv=('invocador', 'Invocador'))
for tm, (cc, kk, cur) in TEMA.items():
    flo = tm == 'flo'
    C = lambda **k: A(*cc, **{**kk, **k}); CA = CS('g_1', gola=True, w=1.2, **({} if flo else {'runa': 'g_1'}))
    EX = [emblema('o_m', 2.4, .5, 'g_1'), orbes('g_1', 3, 12.5, 2, .8)] if flo else [estrelas('g_1', 12), emblema('o_m', 2.4, .5, 'g_1')]
    FB = coroa_folhas() if flo else lua_costas()
    HD = [tiara('h_m', 'g_1'), rosas('h_r', 'h_l', 5)] if flo else [tiara('h_m', 'g_1')]
    OM = lambda a=4.6, n=2: ombreira('chest_m', a, n, 'o_m', 'g_1', 2)
    P = dict(gue=(pesada(OM(5), [*EX, tabardo('acc', 2.8, 9)], CA), [FB, chifres('h_m', 1.0, 1.1) if flo else elmo('h_a', 'aberto', asa='h_w')], 0),
      gua=(pesada(OM(5.8, 3), [*EX, tabardo('acc', 3.2, 9)], CA), [FB, elmo('h_a', 'fenda', rim='h_m', asa=None if flo else 'h_w'), olhos('g_1', 1.1)], 1),
      arq=(pesada(OM(4), [*EX, fenda('chest', 'o_m', 9, 2.3, .8)], CA), [FB, capuz('hat', 1.0)], 0),
      mag=(rob([ombro('acc', 2.2), *EX, CA, tabardo('acc', 2.4, 11), barra('o_m', 2.4, 8.9, .7)], 9.6), [FB, chapeu(1.4, 6.4, 1.3, 'h_m', 'g_1')], 0),
      sac=(rob([ombro('o_w', 2.2), *EX, CA, tabardo('o_w', 2.2, 11), barra('o_m', 2.4, 8.9, .7)], 9.2), [FB, *HD, *([] if flo else [veu('hat', 'g_1')])], 0),
      nec=(rob([OM(4.6, 3), *EX, CA, fenda('chest', 'o_m', 9, 2.3, .8)], 9.4), [FB, capuz('hat', 1.6), olhos('g_1', 1.5)], 1),
      mon=(mon([OM(3.6), contas('g_1', 1.2), *EX, CS('g_1', w=1.1)]), [FB, *HD], 0),
      inv=(rob([ombro('acc', 2), *EX, CA, penas('o_c', 5, 8, 'acc'), barra('o_m', 2.4, 8.9, .7)], 9.2), [FB, *HD, *([chifres('h_m', 1.0, 1.2)] if flo else [])], 0))
    for c, (corpo, cab, sem) in P.items():
        K.O[f'{tm}_{c}'] = (f'{NCL[c][1]} {cur}', NCL[c][0], 1, C(), corpo, cab, sem)

def lin(k):
    W = Image.new('RGBA', (320, 64), (70, 96, 58, 255)); cls = K.O[k][1]; bt = 'female' if cls in ('sacerdotisa', 'arqueira', 'invocador') else 'male'
    for x, (a, d, f) in enumerate((('walk', 'down', 0), ('walk', 'right', 3), ('walk', 'up', 0), ('slash', 'down', 3), ('spellcast', 'right', 4))):
        Q, H, br, J = K.quadro(k, bt, a, f, d); im = Image.new('RGBA', (64, 64)); p, q = pele(J, bt, d)
        for z in (p, Image.fromarray(Q, 'RGBA'), q, Image.fromarray(H, 'RGBA')): im.alpha_composite(z)
        W.alpha_composite(im, (x * 64, 0))
    return W

if __name__ == '__main__':
    from multiprocessing import Pool
    if sys.argv[1] == 'prev':
        L = Pool(2).map(lin, list(K.O)); W = Image.new('RGBA', (640, 512)); [W.paste(l, (i // 8 * 320, i % 8 * 64)) for i, l in enumerate(L)]; W.resize((1920, 1536), 0).convert('RGB').save('/tmp/f152/prev.png')
    else:
        Pool(2).map(K.monta, list(K.O), chunksize=1); b = {t: b'' for t in TEMA}; P = {}
        for k in K.O:
            t = k[:3]; d = open(f'/tmp/of/{k}.webp', 'rb').read(); P['trajes/' + k] = ['p152_' + t, len(b[t]), len(d)]; b[t] += d
        for t in b: open(os.path.join(SAIDA, f'p152_{t}.webp'), 'wb').write(b[t]); print(t, len(b[t]) // 1024, 'KB')
        json.dump(dict(P=P, N=[[k, o[0], o[1], o[6]] for k, o in K.O.items()]), open('/tmp/f152/corpo.json', 'w'), ensure_ascii=False)
