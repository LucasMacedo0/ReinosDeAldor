"""Trajes das lojas da Torre e dos Eventos (v72): 4 temas × 8 classes, cada tema com peças próprias.
Uso: trajes72.py prev → /tmp/pt/t72.png  |  build <pasta do jogo> → assets/trajes/p72_<tema>.webp + js/data/trajes72.js"""
import sys, os, json
import outfits36 as X
from outfits36 import *
K.O.clear()
TEMA = {  # cores: (corpo, detalhe, segunda) + peças
 'tem': (('#6a4a2c', '#2a5a5a', '#8a6236'), dict(m='#e0a24a', g='#7affe0', w='#f4e6c8', legs='#3a3226', feet='#5a3c22', acc='#1f7a72', hat='#5a3a20', ha='#c08a3c', d='#7a4a20', c2='#4a3420'), 'Relojoeiro', 'Tempo'),
 'ecl': (('#1a1620', '#0e0c14', '#2c2230'), dict(m='#ffc24a', g='#ff7a2a', w='#fff0c0', legs='#16121c', feet='#241c2c', acc='#7a1a1a', hat='#120e18', ha='#2a2230', d='#5a3a1a', c2='#1c1622'), 'Eclipse', 'Eclipse'),
 'bai': (('#eef6ff', '#4a78c0', '#c8dcf4'), dict(m='#dfe8f4', g='#9ff0ff', w='#ffffff', legs='#5a84c4', feet='#dfe8f8', acc='#2f5aa8', hat='#4a78c0', ha='#eaf2ff', d='#9ab0cc', c2='#a8c4ea'), 'Baile de Inverno', 'Baile'),
 'car': (('#6a2aa0', '#1c9a4a', '#a03ad0'), dict(m='#ffd23a', g='#ffef7a', w='#ffffff', legs='#1f8a48', feet='#6a2aa0', acc='#22b85a', hat='#7a2ab8', ha='#ffd23a', d='#a06a1a', c2='#4a1c78'), 'Carnaval', 'Carnaval')}
def engrenagem(r=11, y=5, z=-7): return lambda s, J: (s.torus('h_m', P_(J)(0, y, z), r, 1.3, M=J['headM'] @ rot_x(R(90))), s.torus('h_m', P_(J)(0, y, z), r * .45, 1, M=J['headM'] @ rot_x(R(90))), [s.box('h_m', P_(J)(S_(a) * (r + 2), y + C_(a) * (r + 2), z), (1.5, 1.9, 1), M=J['headM'] @ rot_z(-a)) for a in np.linspace(0, 6.283, 11)[:-1]], s.cone('g_1', P_(J)(0, y, z + .6), P_(J)(0, y + r * .85, z + .6), 1.1, .5), s.cone('g_1', P_(J)(0, y, z + .6), P_(J)(r * .6, y + r * .2, z + .6), 1.1, .5))
def disco_ecl(r=11, y=5): return lambda s, J: (s.ell('hat', P_(J)(0, y, -7), (r, r, 1), M=J['headM']), s.torus('g_1', P_(J)(0, y, -7), r + .6, 1.1, M=J['headM'] @ rot_x(R(90))), [s.pcone('h_m' if i % 2 else 'g_1', P_(J)(S_(a) * (r + 1), y + C_(a) * (r + 1), -7), P_(J)(S_(a) * (r + (6.5 if i % 2 == 0 else 3.6)), y + C_(a) * (r + (6.5 if i % 2 == 0 else 3.6)), -7), 1.7, .1) for i, a in enumerate(np.linspace(0, 6.283, 13)[:-1])])
def floco(r=11, y=5): return lambda s, J: [(s.cone('g_1', P_(J)(0, y, -7), P_(J)(S_(a) * (r + 5), y + C_(a) * (r + 5), -7), 1, .5), [s.cone('h_w', P_(J)(S_(a) * r * w, y + C_(a) * r * w, -7), P_(J)(S_(a) * r * w + S_(a + q) * 4, y + C_(a) * r * w + C_(a + q) * 4, -7), .8, .3) for w in (.6, .95) for q in (-.8, .8)]) for a in np.linspace(0, 6.283, 7)[:-1]]
def leque(n=9, L=13): return lambda s, J: [(s.cone(['h_m', 'g_1', 'h_w'][i % 3], P_(J)(S_(a) * 6, 5 + C_(a) * 5, -5), P_(J)(S_(a) * (L + 3), 5 + C_(a) * (L + 3), -7), 1.0, 1.7), s.sphere(['acc', 'o_m', 'acc'][i % 3], P_(J)(S_(a) * (L + 4), 5 + C_(a) * (L + 4), -7), 2.1)) for i, a in enumerate(np.linspace(-1.5, 1.5, n))]
FUNDO = dict(tem=engrenagem(), ecl=disco_ecl(), bai=floco(), car=leque())
CABS = dict(tem=lambda: [tiara('h_m', 'g_1'), olhos('g_1', 1.4, 1.4)], ecl=lambda: [chifres('h_m', 1.1, 1.2), tiara('h_m', 'g_1')], bai=lambda: [tiara('h_m', 'g_1'), pluma('h_w', 1, 8), pluma('h_w', -1, 8)], car=lambda: [tiara('h_m', 'g_1'), rosas('h_r', 'h_l', 5)])
NCL = dict(gue=('guerreiro', 'Guerreiro'), gua=('guardiao', 'Guardião'), arq=('arqueira', 'Arqueira'), mag=('mago', 'Mago'), sac=('sacerdotisa', 'Sacerdotisa'), nec=('necromante', 'Necromante'), mon=('monge', 'Monge'), inv=('invocador', 'Invocador'))
for tm, (cc, kk, nome, cur) in TEMA.items():
    C = lambda **k: A(*cc, **{**kk, **k}); CA = CS('g_1', gola=tm != 'ecl', w=1.2, **({'runa': 'g_1'} if tm in ('tem', 'ecl') else {}))
    EX = dict(tem=[orbes('g_1', 3, 12, 3), emblema('o_m', 2.6, .5, 'g_1')], ecl=[chamas('g_1', 'h_m', 6, 6.5), emblema('o_m', 2.4, .4, 'g_1')], bai=[estrelas('g_1', 12), laco('o_w')], car=[laco('o_m'), estrelas('g_1', 8), orbes('o_m', 4, 12, 3)])[tm]
    FB, HD = FUNDO[tm], CABS[tm]
    OM = lambda a=4.6, n=2: ombreira('chest_m', a, n + (tm == 'ecl'), 'o_m', 'g_1', 2)
    P = dict(gue=(pesada(OM(5), [*EX, tabardo('acc', 2.8, 9)], CA), [FB, elmo('h_a', 'aberto', asa='h_m')], 0), gua=(pesada(OM(5.8, 3), [*EX, tabardo('acc', 3.2, 9)], CA), [FB, elmo('h_a', 'fenda', rim='h_m', asa='h_w'), olhos('g_1', 1.1)], 1),
      arq=(pesada(OM(4), [*EX, fenda('chest', 'o_m', 9, 2.3, .8)], CA), [FB, *([capuz('hat', 1.0)] if tm in ('ecl', 'tem') else HD())], 0), mag=(rob([ombro('acc', 2.2), *EX, CA, tabardo('acc', 2.4, 11), barra('o_m', 2.4, 8.9, .7)], 9.6), [FB, chapeu(1.4, 6.4, 1.3, 'h_m', 'g_1')], 0),
      sac=(rob([ombro('acc', 2.2), *EX, CA, tabardo('o_w', 2.2, 11), barra('o_m', 2.4, 8.9, .7)], 9.2), [FB, *HD(), *([veu('hat', 'g_1')] if tm in ('ecl', 'bai') else [])], 0), nec=(rob([OM(4.6, 3), *EX, CA, fenda('chest', 'o_m', 9, 2.3, .8)], 9.4), [FB, *([capuz('hat', 1.6), olhos('g_1', 1.5)] if tm != 'car' else [mascara_t('h_w', 'g_1', 1), pluma('h_m', 1, 9)])], 1),
      mon=(mon([OM(3.6), contas('g_1', 1.2), *EX, CS('g_1', w=1.1)]), [FB, *HD()], 0), inv=(rob([ombro('acc', 2), *EX, CA, penas('o_c', 5, 8, 'acc'), barra('o_m', 2.4, 8.9, .7)], 9.2), [FB, *HD()], 0))
    for c, (corpo, cab, sem) in P.items(): K.O[f'{tm}_{c}'] = (f'{NCL[c][1]} do {cur}', NCL[c][0], 1, C(), corpo, cab, sem)
def lin(k):
    W = Image.new('RGBA', (320, 64), (70, 96, 58, 255)); cls = K.O[k][1]; bt = 'female' if cls in ('sacerdotisa', 'arqueira', 'invocador') else 'male'
    for x, (a, d, f) in enumerate((('walk', 'down', 0), ('walk', 'right', 3), ('walk', 'up', 0), ('slash', 'down', 3), ('spellcast', 'right', 4))):
        try:
            Q, H, br, J = K.quadro(k, bt, a, f, d); im = Image.new('RGBA', (64, 64)); p, q = pele(J, bt, d); im.alpha_composite(p); im.alpha_composite(Image.fromarray(Q, 'RGBA')); im.alpha_composite(q); im.alpha_composite(Image.fromarray(H, 'RGBA')); W.alpha_composite(im, (x * 64, 0))
        except Exception as e: print(k, a, repr(e))
    return W
if __name__ == '__main__':
    from multiprocessing import Pool
    if sys.argv[1] == 'prev': L = Pool(2).map(lin, list(K.O)); W = Image.new('RGBA', (1280, 64 * 8)); [W.paste(l, (i // 8 * 320, i % 8 * 64)) for i, l in enumerate(L)]; os.makedirs('/tmp/pt', exist_ok=True); W.resize((1920, 768), 0).save('/tmp/pt/t72.png')
    else:
        Pool(2).map(K.monta, list(K.O), chunksize=1); J_ = sys.argv[2]; PC = {}; L = []; b = {t: b'' for t in TEMA}
        for k, o in K.O.items(): t = k[:3]; d = open(f'/tmp/of/{k}.webp', 'rb').read(); PC['trajes/' + k] = ['p72_' + t, len(b[t]), len(d)]; b[t] += d; L.append([k, o[0], o[1], o[6]])
        for t in b: open(f'{J_}/assets/trajes/p72_{t}.webp', 'wb').write(b[t]); print(t, len(b[t]) // 1024)
        open(J_ + '/js/data/trajes72.js', 'w').write('/* Trajes das lojas da Torre e dos Eventos — gerado por ferramentas_arte/r3d/trajes72.py */\n' + json.dumps(L, ensure_ascii=False) + ".forEach(([id, n, cls, semCab]) => { const f = /^(bai|car)/.test(id), t = { id, n, cls, p: null, lend: 1, semCab, c: { tem: '#8a6236', ecl: '#2c2230', bai: '#c8dcf4', car: '#6a2aa0' }[id.slice(0, 3)], br: { tem: '#7affe0', ecl: '#ff9a3a', bai: '#9ff0ff', car: '#ffd23a' }[id.slice(0, 3)], tipo: f ? 'festa' : 'torre' }; TRAJES.push(t); TRAJE[id] = t });\nObject.assign(PACOTE, " + json.dumps(PC) + ");\n")
