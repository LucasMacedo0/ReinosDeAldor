"""Catálogo v35 do editor: casas, muros, móveis de rua, luzes, enfeites de chão e peças de dungeon (arte original).
Uso: python3 novos35.py <assets do jogo> [filtro]   → extra2.webp + extra2.json"""
import sys, json, re
from casas import *; import props3d as P3
from montar_util import novo, atlas
PAL.update({k: (c[0] if isinstance(c[0], str) else '#%02x%02x%02x' % tuple(int(x) for x in c[0])) for k, c in P3.COL.items() if k not in PAL})
PAL['persiana'] = '#4a5f78'; TIPO['persiana'] = 'madeira'; B = P3.box_planks; F = {}; LZ = {}; GR = {}
FOGO = [255, 168, 80]; QT = [255, 206, 130]; FRIO = [120, 220, 255]; ROXO = [190, 120, 255]; VERDE = [120, 255, 150]
def m(nome, grupo, W, H, luz=(), pal=None, somb=True, foot=10, **k):
    def d(fn): F[nome] = (fn, W, H, pal, somb, foot, k); GR[nome] = grupo; LZ[nome] = [list(q) for q in luz]; return fn
    return d
rx90 = rot_x(R(90)); rz90 = rot_z(R(90)); cs = math.cos; sn = math.sin
def telhado(sc, W, Dp, Hw, Hr, ov=8, tel='telha', pontas=True):
    agua(sc, tel, v(0, Hw - 4, ov), v(0, Hw + Hr, -Dp / 2), W / 2 + ov); agua(sc, tel, v(0, Hw - 4, -Dp - ov), v(0, Hw + Hr, -Dp / 2), W / 2 + ov); sc.cyl('timber' if tel != 'palha' else 'hay', v(0, Hw + Hr + 1.2, -Dp / 2), 2.8, W / 2 + ov + 1, rr=.8, M=rz90)
def cone_t(sc, x, z, y, r, h, g='telha', n=None):
    """telhado de torre: anéis de telha"""
    n = n or max(6, int(h / 7))
    for i in range(n): a = i / n; b = (i + 1) / n; sc.pcone(g, v(x, y + h * a, z), v(x, y + h * b + 1.5, z), r * (1 - a) + 1.2, max(.4, r * (1 - b) + .2))
    sc.sphere('gold', v(x, y + h + 2, z), 2.2)
def ameias(sc, x0, x1, y, z, g='stone', w=5, h=5, d=5, passo=16):
    x = x0 + w
    while x <= x1 - w + .1: sc.box(g, v(x, y + h, z), (w, h, d), rr=1); x += passo
def vela(sc, x, z, h=8, r=1.8, y=0): sc.cyl('bone', v(x, y + h / 2, z), r, h / 2, rr=.6); sc.ell('g_fire2', v(x, y + h + 2.6, z), (1.2, 2.8, 1.2))
def cx_corda(sc, a, b, n=8, queda=8, g='rope', r=.7):
    q = [v(*a) + (v(*b) - v(*a)) * i / n - v(0, queda * 4 * (i / n) * (1 - i / n), 0) for i in range(n + 1)]; [sc.cone(g, q[i], q[i + 1], r, r) for i in range(n)]; return q
def fogo(sc, x, y, z, s=1.):
    for dx, h, r in ((0, 15, 4.6), (-4, 9, 3), (4, 10, 3)): sc.pcone('g_fire', v(x + dx * s, y, z), v(x + dx * s * .6, y + h * s, z), r * s, .3); sc.pcone('g_fire2', v(x + dx * s, y, z + 1.4 * s), v(x + dx * s * .6, y + h * .6 * s, z + 1.4 * s), r * s * .55, .2)
# ================================================================= CASAS
CAS = {}
def cs_(nome, *a, **k): CAS[nome] = (a, k); GR[nome] = 'casas'
cs_('casa_palha', 6, 5, (184, 146, 78), ('', (222, 200, 160)), 4, palha=True); cs_('casa_palha_peq', 5, 4, (190, 150, 82), ('', (206, 182, 140)), 7, palha=True)
cs_('casa_azul', 7, 5, (62, 92, 150), ('', (232, 226, 214)), 8); cs_('casa_verde', 6, 5, (70, 124, 78), ('', (226, 214, 180)), 9); cs_('casa_vinho', 8, 6, (128, 42, 54), ('', (226, 206, 176)), 5); cs_('casa_roxa', 6, 5, (108, 74, 150), ('', (224, 212, 220)), 10); cs_('casa_dourada', 7, 6, (206, 158, 62), ('', (236, 224, 196)), 3); cs_('casa_grande', 10, 7, (92, 104, 124), ('', (230, 214, 184)), 6)
@m('sobrado', 'casas', 250, 330)
def _(sc):
    W, D, H1, H2 = 150, 84, 58, 56; rng = np.random.default_rng(2); sc.box('muro', v(0, H1 / 2, -D / 2), (W / 2, H1 / 2, D / 2), rr=1.5); sc.box('reboco', v(0, H1 + H2 / 2, -D / 2 + 3), (W / 2 + 5, H2 / 2, D / 2 + 3), rr=1)
    for i in range(6): madeira_v(sc, -W / 2 - 2 + i * (W + 4) / 5, H1, H1 + H2, 6.6)
    madeira_h(sc, -W / 2 - 6, W / 2 + 6, H1 + 1, 7, 3); madeira_h(sc, -W / 2 - 6, W / 2 + 6, H1 + H2 - 2, 7, 2.4)
    for i in range(8): sc.box('timber', v(-W / 2 + i * W / 7, H1 - 3, 2), (2, 2.4, 5), rr=.4)
    telhado(sc, W + 8, D, H1 + H2, 54); porta(sc, 0, .8, 11, 36, 2); [janela(sc, x, 32, .8, 15, 17, True, True, rng) for x in (-48, 48)]; [janela(sc, x, H1 + 29, 7, 14, 17, x != 0, True, rng) for x in (-50, 0, 50)]; chamine(sc, 46, -56, H1 + H2 + 14, H1 + H2 + 74); lampiao(sc, 20, 36, 1)
LZ['sobrado'] = [[-48, 32, 62, QT, 1], [48, 32, 62, QT, 1], [-50, 84, 62, QT, 1], [0, 84, 62, QT, 1], [50, 84, 62, QT, 1], [20, 36, 95, QT, 1]]
@m('casa_pedra', 'casas', 230, 250, [[0, 30, 60, QT, 1], [44, 34, 62, QT, 1], [-44, 34, 62, QT, 1]])
def _(sc):
    rng = np.random.default_rng(4); W, D, H = 144, 86, 60; sc.box('muro', v(0, H / 2, -D / 2), (W / 2, H / 2, D / 2), rr=2); [sc.box('stonel', v(s * (W / 2 - 3), 8 + i * 12, -2), (6, 5.4, 4), rr=1.4) for s in (-1, 1) for i in range(5)]
    telhado(sc, W, D, H, 58, 8); porta(sc, 0, .8, 11, 34, 2); [janela(sc, x, 34, .8, 14, 16, True, True, rng) for x in (-44, 44)]; chamine(sc, -46, -48, H + 14, H + 78, 10); [sc.box('stone', v(0, 2 + k * 3, 12 - k * 5), (18 - k * 2, 2.6, 6), rr=1.2) for k in range(2)]
@m('cabana_troncos', 'casas', 220, 220, [[40, 32, 62, QT, 1], [-22, 40, 90, QT, 1]])
def _(sc):
    rng = np.random.default_rng(5); W, D = 130, 80
    for i in range(7):
        y = 6 + i * 8.4; sc.cyl('wood2' if i % 2 else 'wood', v(0, y, -2), 4.6, W / 2 + 6, rr=1.4, M=rz90); sc.cyl('wood', v(0, y, -D), 4.6, W / 2 + 6, rr=1.4, M=rz90)
        for s in (-1, 1): sc.cyl('wood2', v(s * W / 2, y + 4, -D / 2), 4.4, D / 2 + 4, rr=1.4, M=rx90)
    sc.box('wood2', v(0, 30, -D / 2), (W / 2 - 3, 29, D / 2 - 5), rr=1); telhado(sc, W, D, 64, 50, 10, 'telha'); porta(sc, -40, 3, 10, 34, 2, False); janela(sc, 40, 34, 3.4, 18, 16, True, False, rng); lampiao(sc, -22, 36, 3); chamine(sc, 36, -44, 76, 134, 9)
    [sc.cyl('woodl' if j % 2 else 'wood', v(4 + (j % 4) * 8, 4 + (j // 4) * 7, 9), 3.8, 7, rr=.6, M=rx90) for j in range(8)]
@m('casa_nevada', 'casas', 230, 240, [[0, 44, 60, QT, 1], [44, 34, 62, QT, 1], [-44, 34, 62, QT, 1]], pal={'snow': '#b9c4d8'})
def _(sc):
    rng = np.random.default_rng(6); W, D, H = 144, 86, 60; sc.box('muro', v(0, 8, -D / 2), (W / 2 + 2, 8, D / 2 + 2), rr=2); sc.box('reboco', v(0, H / 2, -D / 2), (W / 2, H / 2, D / 2), rr=1); [madeira_v(sc, -W / 2 + 2 + i * (W - 4) / 5, 14, H, 0) for i in range(6)]; madeira_h(sc, -W / 2, W / 2, 16, .4); telhado(sc, W, D, H, 58, 9)
    agua(sc, 'snow', v(0, H + 1, 12), v(0, H + 62, -D / 2), W / 2 + 9, 3.6); sc.cyl('snow', v(0, H + 62, -D / 2), 5, W / 2 + 10, rr=2, M=rz90)
    for i in range(17): x = -W / 2 - 6 + i * (W + 12) / 16; sc.pcone('g_cyan', v(x, H - 4, 12), v(x, H - 9 - rng.uniform(2, 9), 12), 1.5, .2); sc.ell('snow', v(x, H - 2, 12), (6, 3, 4))
    porta(sc, 0, .8, 11, 34, 2); [janela(sc, x, 34, .8, 14, 16, True, False, rng) for x in (-44, 44)]; chamine(sc, 46, -48, H + 14, H + 74, 9); sc.ell('snow', v(46, H + 80, -48), (11, 4, 11)); [sc.ell('snow', v(x, 2, 6), (rng.uniform(8, 16), rng.uniform(3, 6), 6)) for x in (-62, -40, 26, 50, 66)]
@m('casa_cogumelo', 'casas', 200, 220, [[0, 26, 80, QT, 1], [30, 46, 60, QT, 1]])
def _(sc):
    rng = np.random.default_rng(7); sc.pcone('plaster', v(0, 0, -44), v(0, 74, -44), 44, 32); sc.ell('red', v(0, 78, -44), (84, 52, 66)); sc.box('red', v(0, 38, -44), (120, 40, 120), sub=1); sc.cyl('cloth_w', v(0, 77, -44), 60, 2, rr=1)
    for a, y, r in ((.2, 104, 9), (1.1, 94, 12), (2.2, 98, 10), (-.6, 90, 8), (1.6, 116, 9), (2.8, 88, 7), (.75, 116, 6)): sc.sphere('white', v(cs(a) * 84 * math.sqrt(max(0, 1 - ((y - 78) / 52) ** 2)), y, -44 + sn(a) * 66 * math.sqrt(max(0, 1 - ((y - 78) / 52) ** 2))), r * .72)
    porta(sc, 0, 1.6, 10, 26, 2); janela(sc, 28, 46, -10, 11, 12, False, False, rng); janela(sc, -28, 46, -10, 11, 12, False, False, rng); chamine(sc, -34, -60, 100, 142, 6)
@m('torre_vigia', 'casas', 150, 330, [[0, 118, 80, QT, 1], [0, 60, 60, QT, 1]])
def _(sc):
    sc.cyl('muro', v(0, 84, -40), 36, 84, rr=2); sc.cyl('stone2', v(0, 6, -40), 41, 6, rr=2); sc.cyl('stonel', v(0, 146, -40), 43, 4, rr=1.4); sc.cyl('muro', v(0, 156, -40), 42, 8, rr=1)
    for i in range(12): a = i * math.pi / 6; sc.box('stonel', v(cs(a) * 40, 170, -40 + sn(a) * 40), (6, 7, 4), rr=1, M=rot_y(-a + math.pi / 2))
    for i in range(8): a = i * math.pi / 4 + .39; sc.cone('timber', v(cs(a) * 32, 160, -40 + sn(a) * 32), v(cs(a) * 32, 196, -40 + sn(a) * 32), 2.2)
    cone_t(sc, 0, -40, 194, 46, 58); porta(sc, 0, -3, 10, 32, 2); janela(sc, 0, 78, -3, 10, 14, False, False, None); janela(sc, 0, 122, -3, 10, 14, False, False, None)
@m('torre_mago', 'casas', 160, 350, [[0, 150, 110, ROXO, 1], [0, 70, 60, QT, 1], [0, 268, 130, ROXO, 0]], pal={'telha': '#5a4a9a'})
def _(sc):
    sc.pcone('muro', v(0, 0, -40), v(0, 130, -40), 40, 30); sc.cyl('stonel', v(0, 132, -40), 42, 4, rr=1.4); sc.cyl('muro', v(0, 154, -40), 40, 20, rr=1.4); sc.cyl('stonel', v(0, 176, -40), 43, 3, rr=1); cone_t(sc, 0, -40, 178, 48, 84); porta(sc, 0, 1, 10, 30, 2)
    for x in (-24, 0, 24): sc.box('winf', v(x, 153, -2 - abs(x) * .32), (6.5, 11, 2), rr=2); sc.box('g_purple', v(x, 153, -.6 - abs(x) * .32), (4.6, 9, 1.6), rr=1.6)
    janela(sc, 0, 74, -2, 9, 13, False, False, None); sc.sphere('g_purple', v(0, 268, -40), 6); sc.torus('gold', v(0, 268, -40), 10, 1, M=rot_x(.5)); [sc.box('cloth_p', v(s * 27, 104, -8), (5, 18, 1), rr=.6) for s in (-1, 1)]; [sc.sphere('gold', v(s * 27, 104, -6.6), 2.6) for s in (-1, 1)]
@m('moinho', 'casas', 240, 330, [[0, 74, 60, QT, 1]])
def _(sc):
    sc.pcone('reboco', v(0, 0, -44), v(0, 128, -44), 48, 32); sc.cyl('muro', v(0, 9, -44), 50, 9, rr=2); [sc.torus('timber', v(0, y, -44), 48 - y * .125 + .8, 2.2) for y in (54, 104)]; cone_t(sc, 0, -44, 126, 41, 40); porta(sc, 0, 4.6, 11, 32, 2); janela(sc, 0, 76, -4, 11, 14, True, False, None); sc.cone('timber', v(0, 134, -30), v(0, 134, 6), 4, 3); sc.sphere('iron', v(0, 134, 7), 5)
    for i in range(4):
        a = i * math.pi / 2 + .42; d = v(cs(a), sn(a), 0); M = look_axis(d); p = v(-sn(a), cs(a), 0); sc.box('timber', v(0, 134, 6) + d * 46, (1.8, 46, 1.4), rr=.4, M=M); sc.box('canvas', v(0, 134, 5) + d * 54 + p * 9, (8, 34, .7), rr=.4, M=M); [sc.box('timber', v(0, 134, 6.4) + d * (24 + k * 15) + p * 9, (9, .9, .8), rr=.2, M=M) for k in range(5)]; sc.box('timber', v(0, 134, 6) + d * 54 + p * 17.4, (.9, 34, .9), rr=.2, M=M)
@m('celeiro', 'casas', 250, 250, [[0, 74, 60, QT, 1]], pal={'telha': '#6b5a52', 'plank': '#a83c2e'})
def _(sc):
    W, D, H = 140, 90, 62; n = 20; sc.box('wood2', v(0, H / 2, -D / 2), (W / 2 - 2, H / 2, D / 2 - 2), rr=1)
    for i in range(n): x = -W / 2 + (i + .5) * W / n; hh = H + 44 * (1 - abs(x) / (W / 2)); sc.box('plank', v(x, hh / 2, -1), (W / n / 2 - .25, hh / 2, 2), rr=.4)
    for s in (-1, 1): a = v(s * (W / 2 + 10), H - 8, -D / 2 + 4); b = v(0, H + 50, -D / 2 + 4); agua(sc, 'telha', a, b, D / 2 + 10); d = b - a; sc.box('cloth_w', (a + b) / 2 + v(0, -2, D / 2 + 10), (2.4, np.linalg.norm(d) / 2, 1.4), rr=.5, M=look_axis(d))
    for s in (-1, 1): sc.box('wood2', v(s * 17, 25, 1.6), (15.6, 25, 1.2), rr=.4); sc.cone('cloth_w', v(s * 17 - 13, 4, 3.4), v(s * 17 + 13, 46, 3.4), 1.5); sc.cone('cloth_w', v(s * 17 + 13, 4, 3.4), v(s * 17 - 13, 46, 3.4), 1.5); [sc.box('cloth_w', v(s * 17, y, 3), (15.6, 1.6, .8), rr=.3) for y in (3, 25, 48)]
    sc.box('dark', v(0, 76, 1), (10, 9, 1), rr=1); sc.box('hay', v(0, 70, 2.4), (9.6, 4, 2), rr=1.4); sc.cyl('hay', v(56, 11, 12), 11, 8, rr=2, M=rx90)
@m('capela', 'casas', 200, 330, [[0, 70, 80, [255, 220, 150], 1], [0, 168, 70, QT, 1]], pal={'telha': '#4d6384'})
def _(sc):
    W, D, H = 104, 110, 66; sc.box('muro', v(0, H / 2, -D / 2), (W / 2, H / 2, D / 2), rr=1.5); telhado_l = [agua(sc, 'telha', v(s * (W / 2 + 7), H - 4, -D / 2), v(0, H + 54, -D / 2), D / 2 + 4) for s in (-1, 1)]
    sc.box('muro', v(0, 74, 8), (25, 74, 12), rr=1.4); [sc.box('stonel', v(s * 25, 74, 18), (4, 74, 3), rr=1) for s in (-1, 1)]; sc.box('stonel', v(0, 148, 8), (29, 3, 16), rr=1); sc.box('muro', v(0, 168, 8), (20, 18, 11), rr=1); sc.box('dark', v(0, 166, 19), (10, 12, 1.4), rr=3); sc.sphere('gold', v(0, 166, 20), 6); sc.pcone('gold', v(0, 164, 20), v(0, 158, 20), 5, 8)
    [sc.pcone('telha', v(0, 186 + i * 9, 8), v(0, 196 + i * 9, 8), 27 - i * 4, 22.6 - i * 4) for i in range(6)]; sc.sphere('gold', v(0, 244, 8), 3.4); porta(sc, 0, 20.6, 11, 34, 2)
    sc.cyl('gold', v(0, 78, 20), 14, 1.4, rr=.4, M=rx90); sc.cyl('g_win', v(0, 78, 21.4), 11.6, 1, rr=.4, M=rx90); [sc.box('winf', v(0, 78, 23), (.8, 12, .5), rr=.2, M=rot_z(i * math.pi / 4)) for i in range(4)]; [(sc.box('winf', v(s * 40, 34, .6), (6.4, 15, 1), rr=3), sc.box('g_win', v(s * 40, 34, 1.6), (4.6, 13, 1), rr=2)) for s in (-1, 1)]
@m('ferraria', 'casas', 240, 220, [[-34, 30, 130, FOGO, 0]])
def _(sc):
    W, D = 140, 80; sc.box('muro', v(0, 32, -D), (W / 2, 32, 4), rr=1.4); sc.box('muro', v(-W / 2, 32, -D / 2 - 14), (4, 32, D / 2 - 14), rr=1.4); [sc.box('timber', v(x, 34, -2), (3.4, 34, 3.4), rr=.6) for x in (-W / 2, 0, W / 2)]; madeira_h(sc, -W / 2 - 4, W / 2 + 4, 66, -2, 3, 3); telhado(sc, W, D, 74, 40, 8)
    sc.box('stone2', v(-36, 14, -52), (24, 14, 16), rr=2); sc.box('dark', v(-36, 16, -35), (15, 9, 2), rr=2); sc.box('g_fire', v(-36, 13, -34), (13, 5, 2), rr=2); sc.box('stone', v(-36, 60, -56), (15, 34, 12), rr=2); chamine(sc, -36, -56, 90, 142, 11)
    sc.cyl('wood2', v(22, 7, -22), 9, 7, rr=1); sc.box('iron', v(22, 18, -22), (14, 3.4, 5), rr=1); sc.pcone('iron', v(34, 18, -22), v(43, 19.4, -22), 3.4, .5); [(sc.box('steel', v(44 + i * 8, 46, -75), (1.4, 14, .8), rr=.4), sc.box('gold', v(44 + i * 8, 33, -75), (4, 1, 1), rr=.3)) for i in range(3)]; P3.barrel(sc, v(56, 0, -18), 9, 10)
@m('banca_flores', 'casas', 130, 130)
def _(sc):
    P3.stall(['cloth_w', 'cloth_g'], ['pink', 'yellow', 'purple'], 3)(sc); rng = np.random.default_rng(3); [(sc.cyl('clay', v(x, 5, 12), 5, 5, rr=1), [sc.sphere(['pink', 'yellow', 'red', 'purple', 'white'][int(rng.integers(5))], v(x + rng.uniform(-4, 4), 13 + rng.uniform(0, 6), 12 + rng.uniform(-3, 3)), 2.4) for _ in range(9)]) for x in (-36, -18, 0, 18, 36)]
for nm, c1, c2, gd in (('banca_peixe', 'cloth_b', 'cloth_w', ['steel', 'blue', 'stonel']), ('banca_frutas', 'cloth_o', 'cloth_w', ['apple', 'orange', 'yellow', 'leafl']), ('banca_pocoes', 'cloth_p', 'yellow', ['g_red', 'g_cyan', 'g_green', 'g_purple'])):
    m(nm, 'mercado', 130, 130)(P3.stall([c1, c2], gd, 5))
@m('tenda_listrada', 'casas', 160, 170, [[0, 30, 80, QT, 1]])
def _(sc):
    for i in range(16): a0 = i * math.pi / 8; a = a0 + math.pi / 16; g = 'cloth_r' if i % 2 else 'cloth_w'; sc.box(g, v(cs(a) * 47, 24, -48 + sn(a) * 47), (9.6, 24, 1.2), rr=.4, M=rot_y(-a + math.pi / 2)); sc.pcone(g, v(cs(a) * 45, 47, -48 + sn(a) * 45), v(cs(a) * 2, 104, -48 + sn(a) * 2), 11, 1.2)
    sc.box('dark', v(0, 20, 0), (11, 20, 3), rr=3); [sc.cone('cloth_r', v(s * 12, 44, 2), v(s * 17, 2, 4), 2.4, 3.6) for s in (-1, 1)]; sc.cone('gold', v(0, 104, -48), v(0, 120, -48), 1.4); sc.box('cloth_o', v(8, 115, -48), (8, 4, .6), rr=.4)
@m('iurta', 'casas', 160, 130, [[0, 20, 80, QT, 1]])
def _(sc):
    sc.cyl('canvas', v(0, 20, -48), 50, 20, rr=3); sc.pcone('cloth_w', v(0, 38, -48), v(0, 66, -48), 53, 10); sc.cyl('wood2', v(0, 68, -48), 10, 3, rr=1); [sc.torus(g, v(0, y, -48), 50.6, 1.6) for g, y in (('cloth_r', 34), ('cloth_b', 10))]; [sc.cone('rope', v(cs(a) * 12, 66, -48 + sn(a) * 12), v(cs(a) * 53, 38, -48 + sn(a) * 53), .8) for a in np.arange(0, 6.2, .52)]; porta(sc, 0, 2.4, 9, 28, 1, False)
@m('barraca_militar', 'casas', 160, 130)
def _(sc):
    for s in (-1, 1): agua(sc, 'canvas', v(s * 52, 2, -46), v(0, 72, -46), 46, 1.4)
    [sc.box('cloth_g', v(x, 34 - abs(x) * .62 + 1, -1), (3.4, max(2, 34 - abs(x) * .62), .8), rr=.3) for x in range(-46, 47, 7) if abs(x) > 9]; sc.cone('timber', v(0, 74, 2), v(0, 74, -94), 2); [sc.cone('rope', v(0, 72, 0), v(s * 40, 1, 18), .6) for s in (-1, 1)]; sc.box('cloth_r', v(0, 86, 0), (9, 6, .6), rr=.3); sc.cone('timber', v(0, 74, 0), v(0, 94, 0), 1.2)
# ================================================================= MUROS E CERCAS
@m('muro_pedra', 'muros', 110, 80)
def _(sc): sc.box('muro', v(0, 24, -8), (48, 24, 8), rr=1.6); sc.box('stonel', v(0, 49, -8), (49, 2.4, 9.4), rr=1); ameias(sc, -48, 48, 50, -8, 'stone', 6, 5, 7, 21)
@m('muro_pedra_v', 'muros', 40, 130)
def _(sc): sc.box('muro', v(0, 24, -48), (8, 24, 48), rr=1.6); sc.box('stonel', v(0, 49, -48), (9.4, 2.4, 49), rr=1); [sc.box('stone', v(0, 55, -8 - i * 20), (7, 5, 6), rr=1) for i in range(5)]
@m('torre_muro', 'muros', 90, 140, [[0, 74, 100, FOGO, 1]])
def _(sc): sc.cyl('muro', v(0, 40, -22), 24, 40, rr=2); sc.cyl('stonel', v(0, 80, -22), 28, 4, rr=1); [sc.box('stone', v(cs(a) * 25, 90, -22 + sn(a) * 25), (5, 6, 4), rr=1, M=rot_y(-a + math.pi / 2)) for a in np.arange(0, 6.2, .785)]; sc.box('dark', v(0, 46, 2), (2.6, 9, 1), rr=1); sc.cone('iron', v(0, 60, 2), v(0, 66, 8), 1.4); fogo(sc, 0, 68, 9, .7)
@m('portao_pedra', 'muros', 190, 190, [[-52, 58, 100, FOGO, 1], [52, 58, 100, FOGO, 1]])
def _(sc):
    for s in (-1, 1): sc.box('muro', v(s * 56, 60, -16), (20, 60, 18), rr=2); sc.box('stonel', v(s * 56, 121, -16), (23, 3, 21), rr=1); [sc.box('stone', v(s * 56 + dx, 130, -16 + dz), (6, 6, 5), rr=1) for dx in (-15, 0, 15) for dz in (-14, 14)]; sc.cone('iron', v(s * 52, 50, 2), v(s * 52, 56, 7), 1.4); fogo(sc, s * 52, 57, 8, .7)
    sc.box('muro', v(0, 104, -16), (38, 14, 12), rr=1.4); sc.cyl('muro', v(0, 86, -16), 30, 14, rr=1, M=rx90, sub=1); sc.box('muro', v(0, 60, -16), (36, 30, 30), sub=1); [sc.cone('iron', v(x, 74, -16), v(x, 100, -16), 1.6) for x in range(-24, 25, 8)]; [sc.pcone('iron', v(x, 74, -16), v(x, 68, -16), 1.6, .2) for x in range(-24, 25, 8)]; sc.box('cloth_r', v(0, 104, -2), (9, 14, .8), rr=.4); sc.sphere('gold', v(0, 106, -1), 4)
@m('cerca_viva', 'muros', 110, 60, somb=True)
def _(sc): rng = np.random.default_rng(1); sc.box('leafd', v(0, 14, -9), (46, 13, 8), rr=5); [sc.sphere(['leaf', 'leaf2', 'leafl'][int(rng.integers(3))], v(rng.uniform(-45, 45), rng.uniform(5, 28), -9 + rng.uniform(4, 9)), rng.uniform(3.4, 5.6)) for _ in range(90)]
@m('cerca_viva_v', 'muros', 44, 110)
def _(sc): rng = np.random.default_rng(2); sc.box('leafd', v(0, 14, -46), (8, 13, 46), rr=5); [sc.sphere(['leaf', 'leaf2', 'leafl'][int(rng.integers(3))], v(rng.uniform(-9, 9), rng.uniform(16, 28) if i % 3 else rng.uniform(4, 26), -46 + rng.uniform(-45, 46)), rng.uniform(3.4, 5.4)) for i in range(110)]
@m('cerca_ferro', 'muros', 100, 60)
def _(sc): [sc.cone('iron', v(x, 0, -3), v(x, 34, -3), 1.1) for x in range(-40, 41, 10)]; [sc.pcone('gold', v(x, 34, -3), v(x, 40, -3), 2.2, .2) for x in range(-40, 41, 10)]; [sc.box('iron', v(0, y, -3), (44, 1.1, 1.1), rr=.3) for y in (7, 29)]
@m('cerca_ferro_v', 'muros', 30, 100)
def _(sc): [sc.cone('iron', v(0, 0, -z), v(0, 34, -z), 1.1) for z in range(3, 84, 10)]; [sc.pcone('gold', v(0, 34, -z), v(0, 40, -z), 2.2, .2) for z in range(3, 84, 10)]; [sc.box('iron', v(0, y, -43), (1.1, 1.1, 41), rr=.3) for y in (7, 29)]
@m('cerca_branca', 'muros', 100, 50)
def _(sc): [(sc.box('white', v(x, 11, -3), (3, 11, 1.2), rr=.4), sc.pcone('white', v(x, 21, -3), v(x, 26, -3), 3, .3)) for x in range(-40, 41, 10)]; [sc.box('cloth_w', v(0, y, -4.6), (45, 1.6, .9), rr=.3) for y in (7, 16)]
@m('palicada', 'muros', 110, 80)
def _(sc): rng = np.random.default_rng(4); [(lambda h: (sc.cyl('bark' if i % 2 else 'wood2', v(-45 + i * 9, h / 2, -6), 4.6, h / 2, rr=1), sc.pcone('woodl', v(-45 + i * 9, h, -6), v(-45 + i * 9, h + 9, -6), 4.5, .4)))(rng.uniform(42, 50)) for i in range(11)]; [sc.box('rope', v(0, y, -1), (48, 1.4, 1), rr=.4) for y in (14, 34)]
@m('ponte_madeira', 'muros', 150, 90, somb=False)
def _(sc): [sc.box('wood' if i % 2 else 'woodl', v(-60 + i * 8, 6 + 5 * sn(i / 15 * math.pi), -26), (3.8, 1.6, 26), rr=.5) for i in range(16)]; [[sc.cone('wood2', v(x, 4, z), v(x, 26 + 5 * sn((x + 60) / 120 * math.pi), z), 2) for x in (-58, -20, 20, 58)] for z in (0, -52)]; [cx_corda(sc, (-58, 25, z), (58, 25, z), 10, -5, 'wood2', 1.6) for z in (0, -52)]
@m('ponte_pedra', 'muros', 170, 110, somb=False)
def _(sc): [sc.box('stone' if i % 2 else 'stonel', v(-70 + i * 10, 4 + 9 * sn(i / 14 * math.pi), -30), (4.8, 4, 28), rr=1) for i in range(15)]; [[sc.box('stonel', v(-70 + i * 10, 15 + 9 * sn(i / 14 * math.pi), z), (5, 6, 4), rr=1) for i in range(15)] for z in (0, -60)]; [sc.box('stone2', v(x, 16, z), (6, 16, 6), rr=1.4) for x in (-74, 74) for z in (0, -60)]
@m('arco_flores', 'muros', 110, 110)
def _(sc):
    rng = np.random.default_rng(6); [sc.box('white', v(s * 34, 30, -5), (2.4, 30, 2.4), rr=.5) for s in (-1, 1)]; q = [v(cs(a) * 34, 60 + sn(a) * 26, -5) for a in np.linspace(0, math.pi, 12)]; [sc.cone('white', q[i], q[i + 1], 2.2) for i in range(11)]
    for p in q + [v(s * 34, y, -5) for s in (-1, 1) for y in range(8, 60, 8)]: [sc.sphere(['leaf', 'leaf2', 'leafl'][k % 3], p + v(*rng.uniform(-5, 5, 3)), rng.uniform(2.6, 4.4)) for k in range(4)]; sc.sphere(['pink', 'white', 'red'][int(rng.integers(3))], p + v(*rng.uniform(-4, 4, 2), 5), 2.4)
# ================================================================= LUZES
@m('poste_duplo', 'luzes', 70, 110, [[-15, 66, 150, QT, 1], [15, 66, 150, QT, 1]])
def _(sc):
    sc.cyl('iron', v(0, 3, 0), 6, 3, rr=1); sc.cone('iron', v(0, 2, 0), v(0, 82, 0), 2.2, 1.5); sc.sphere('gold', v(0, 84, 0), 2.6); sc.box('iron', v(0, 77, 0), (16, 1.1, 1.1), rr=.4)
    for s in (-1, 1): sc.cone('iron', v(s * 15, 77, 0), v(s * 15, 73, 0), .7); sc.pcone('iron', v(s * 15, 70, 0), v(s * 15, 74, 0), 5.4, .5); sc.box('g_win', v(s * 15, 65, 0), (3.6, 4.6, 3.6), rr=.8); sc.box('iron', v(s * 15, 60, 0), (4.6, .8, 4.6), rr=.2); [sc.cone('iron', v(s * 15 + a * 3.8, 60, b * 3.8), v(s * 15 + a * 3.8, 70, b * 3.8), .5) for a in (-1, 1) for b in (-1, 1)]
@m('poste_madeira', 'luzes', 60, 90, [[13, 46, 150, QT, 1]])
def _(sc): sc.cone('bark', v(0, 0, 0), v(1, 66, 0), 3.4, 2.6); sc.cone('bark', v(-3, 60, 0), v(17, 62, 0), 1.8); sc.cone('bark', v(1, 48, 0), v(9, 60, 0), 1.2); sc.cone('iron', v(13, 61, 0), v(13, 54, 0), .5); sc.pcone('iron', v(13, 51, 0), v(13, 55, 0), 5, .5); sc.cyl('g_win', v(13, 46, 0), 3.8, 4.6, rr=1); sc.cyl('iron', v(13, 41, 0), 4.6, .9, rr=.3)
@m('lampiao_chao', 'luzes', 36, 40, [[0, 12, 130, QT, 1]])
def _(sc): sc.cyl('iron', v(0, 1.4, 0), 6.4, 1.4, rr=.5); sc.cyl('g_win', v(0, 9, 0), 4.6, 6, rr=1.4); [sc.cone('iron', v(cs(a) * 5.4, 2, sn(a) * 5.4), v(cs(a) * 5.4, 16, sn(a) * 5.4), .6) for a in (.78, 2.36, 3.93, 5.5)]; sc.pcone('iron', v(0, 16, 0), v(0, 21, 0), 6.8, .8); sc.torus('iron', v(0, 23, 0), 3, .6, M=rx90)
@m('tocha_chao', 'luzes', 40, 90, [[0, 50, 170, FOGO, 0, 1]])
def _(sc): [sc.cone('wood2', v(cs(a) * 8, 0, sn(a) * 6), v(0, 30, 0), 1.4) for a in (.5, 2.6, 4.7)]; sc.cone('bark', v(0, 14, 0), v(0, 44, 0), 2, 2.4); sc.pcone('iron', v(0, 40, 0), v(0, 48, 0), 3, 5.4); sc.torus('iron', v(0, 48, 0), 5.2, .9)
@m('fogueira', 'luzes', 70, 60, [[0, 14, 230, FOGO, 0, 1.5]])
def _(sc): [sc.ell('stone' if i % 2 else 'stone2', v(cs(a) * 20, 3.4, -8 + sn(a) * 15), (5.2, 4.4, 4.6)) for i, a in enumerate(np.arange(0, 6.2, .57))]; [sc.cone('bark', v(cs(a) * 14, 3, -8 + sn(a) * 10), v(-cs(a) * 4, 14, -8 - sn(a) * 3), 3, 2.4) for a in (.3, 1.7, 3.3, 4.8)]; sc.ell('g_fire', v(0, 5, -8), (9, 4, 7)); sc.cyl('soil2', v(0, .6, -8), 18, .6, rr=.2)
@m('braseiro_alto', 'luzes', 56, 90, [[0, 44, 200, FOGO, 0, 1.2]])
def _(sc): [sc.cone('iron', v(cs(a) * 14, 0, -6 + sn(a) * 10), v(cs(a) * 7, 32, -6 + sn(a) * 5), 1.5) for a in (.5, 2.6, 4.7)]; sc.pcone('iron', v(0, 28, -6), v(0, 40, -6), 6, 14); sc.torus('brass', v(0, 40, -6), 14, 1.6); sc.cyl('g_fire', v(0, 40, -6), 12, 1.2, rr=.5); sc.torus('iron', v(0, 14, -6), 10, .9)
@m('velas', 'luzes', 50, 40, [[0, 12, 110, QT, 0]])
def _(sc): sc.cyl('stone2', v(0, 1, -4), 14, 1, rr=.4); [vela(sc, x, z, h, r) for x, z, h, r in ((0, -7, 15, 2.6), (-7, -3, 9, 2.2), (6, -2, 11, 2.2), (1, 2, 6, 2), (-3, 4, 4, 1.8), (10, -7, 7, 1.8))]
@m('candelabro', 'luzes', 60, 90, [[0, 58, 150, QT, 0]])
def _(sc): sc.pcone('gold', v(0, 0, 0), v(0, 5, 0), 9, 3); sc.cone('gold', v(0, 4, 0), v(0, 52, 0), 1.7); [sc.sphere('gold', v(0, y, 0), 2.8) for y in (16, 34)]; [cx_corda(sc, (0, 38, 0), (s * 18, 50, 0), 6, 5, 'gold', 1.2) for s in (-1, 1)]; [(sc.cyl('gold', v(x, y, 0), 3.4, 1, rr=.3), vela(sc, x, 0, 8, 1.8, y)) for x, y in ((0, 54), (-18, 51), (18, 51))]
@m('varal_luzes', 'luzes', 150, 90, [[-34, 50, 100, [255, 200, 120], 1], [0, 44, 100, [255, 150, 150], 1], [34, 50, 100, [150, 230, 255], 1]])
def _(sc): [sc.cone('wood2', v(s * 62, 0, 0), v(s * 62, 66, 0), 2.6, 2) for s in (-1, 1)]; q = cx_corda(sc, (-62, 64, 0), (62, 64, 0), 14, 16, 'dark', .7); [sc.sphere(['g_gold', 'g_red', 'g_cyan', 'g_green', 'g_purple'][i % 5], p - v(0, 4, 0), 3) for i, p in enumerate(q[1:-1])]
for nm, g, c in (('lanterna_vermelha', 'g_red', [255, 110, 90]), ('lanterna_dourada', 'g_gold', QT), ('lanterna_azul', 'g_cyan', FRIO)):
    @m(nm, 'luzes', 50, 90, [[10, 44, 140, c, 1]])
    def _(sc, g=g): sc.cone('wood2', v(-8, 0, 0), v(-8, 70, 0), 2.2, 1.8); sc.cone('wood2', v(-10, 66, 0), v(14, 66, 0), 1.4); sc.cone('rope', v(10, 66, 0), v(10, 56, 0), .5); sc.ell(g, v(10, 45, 0), (9, 10, 9)); [sc.torus('gold', v(10, y, 0), r, .7) for y, r in ((55, 4), (35, 4), (45, 9.2))]; sc.cone('red', v(10, 34, 0), v(10, 26, 0), 1)
@m('cogumelo_luz', 'luzes', 60, 70, [[0, 26, 130, FRIO, 0]])
def _(sc):
    for x, z, h, r in ((0, -8, 34, 15), (-14, -2, 18, 9), (13, 2, 13, 7)): sc.cone('bone', v(x, 0, z), v(x + 1, h, z), r * .28, r * .22); sc.ell('g_cyan', v(x + 1, h, z), (r, r * .62, r)); sc.box('g_cyan', v(x, h - r * .7, z), (r * 1.2, r * .6, r * 1.2), sub=1); [sc.sphere('white', v(x + 1 + cs(a) * r * .6, h + r * .42, z + sn(a) * r * .6), r * .13) for a in (.5, 1.6, 2.6, 4.4)]
for nm, g, c in (('cristal_azul', 'g_cyan', FRIO), ('cristal_roxo', 'g_purple', ROXO), ('cristal_verde', 'g_green', VERDE), ('cristal_dourado', 'g_gold', QT)):
    @m(nm, 'luzes', 70, 90, [[0, 30, 150, c, 0]], cristal=True)
    def _(sc, g=g): [P3.crystal(sc, g, v(x, 0, z), v(dx, 1, .1), L, r) for x, z, dx, L, r in ((0, -8, .05, 56, 7), (-10, -4, -.4, 34, 5), (11, -5, .42, 38, 5), (4, 1, .2, 22, 4), (-5, 3, -.2, 18, 3.6))]
@m('pedra_runica', 'luzes', 60, 90, [[0, 36, 130, FRIO, 0]])
def _(sc): sc.box('stone2', v(0, 30, -8), (14, 32, 7), rr=5, M=rot_z(.05)); [sc.box('g_cyan', v(-1 + dx, y, -.6), (w, h, .8), rr=.3, M=rot_z(a)) for dx, y, w, h, a in ((0, 50, 1, 6, 0), (3, 52, 1, 4, .8), (0, 34, 1, 6, .5), (0, 34, 1, 6, -.5), (0, 18, 5, 1, 0), (0, 14, 1, 5, 0))]
@m('vagalumes', 'luzes', 30, 40, [[0, 10, 100, [200, 255, 120], 0]])
def _(sc): sc.cyl('g_water', v(0, 8, 0), 7, 8, rr=2.4); sc.cyl('wood', v(0, 17.4, 0), 5.4, 1.8, rr=.6); [sc.sphere('g_gold', v(x, y, 6), 1.5) for x, y in ((-3, 5), (2, 9), (-1, 13), (4, 4), (4, 13))]
# ================================================================= ENFEITES DA CIDADE
@m('placa', 'enfeites', 60, 70)
def _(sc): sc.cone('bark', v(0, 0, 0), v(0, 54, 0), 2.6, 2.2); [(sc.box('wood', v(s * 7, y, 2.4), (15, 4.2, 1.2), rr=.6, M=rot_z(s * .06)), sc.pcone('wood', v(s * 21, y + s * .06 * 21 * s, 2.4), v(s * 27, y + 1.4, 2.4), 4.2, .4)) for s, y in ((1, 46), (-1, 35), (1, 24))]
@m('quadro_avisos', 'enfeites', 90, 90)
def _(sc): [sc.box('timber', v(s * 32, 30, -3), (2.8, 30, 2.8), rr=.6) for s in (-1, 1)]; B(sc, v(0, 34, -3), (30, 16, 1.4), 'wood', 'wood2', 1, 4); agua(sc, 'telha', v(0, 56, 8), v(0, 66, -3), 38, 1.6); agua(sc, 'telha', v(0, 56, -14), v(0, 66, -3), 38, 1.6); [(sc.box(g, v(x, y, -1), (w, h, .4), rr=.2, M=rot_z(a)), sc.sphere('red', v(x, y + h - 1.4, 0), .9)) for x, y, w, h, a, g in ((-18, 38, 6, 7, .06, 'white'), (-3, 34, 6.4, 8, -.05, 'cloth_w'), (13, 39, 5, 6, .1, 'white'), (22, 28, 5, 6, -.08, 'cloth_w'), (-19, 24, 6, 4, 0, 'yellow'))]
@m('fonte_pequena', 'enfeites', 110, 100)
def _(sc): sc.cyl('stone2', v(0, 5, -28), 36, 5, rr=1.6); sc.cyl('stonel', v(0, 10, -28), 34, 3, rr=1); sc.cyl('stone2', v(0, 11, -28), 29, 4, rr=1, sub=1); sc.cyl('g_water', v(0, 9.4, -28), 29, .6, rr=.2); sc.pcone('marble', v(0, 8, -28), v(0, 34, -28), 7, 4); sc.pcone('marble2', v(0, 32, -28), v(0, 38, -28), 4, 17); sc.cyl('g_water', v(0, 38.4, -28), 14.6, .6, rr=.2); [sc.cone('g_water', v(cs(a) * 15, 38, -28 + sn(a) * 15), v(cs(a) * 20, 12, -28 + sn(a) * 20), 1.1, .8) for a in np.arange(0, 6.2, .785)]; sc.ell('marble', v(0, 48, -28), (5, 7, 5)); sc.sphere('g_water', v(0, 56, -28), 3)
@m('estatua_cavaleiro', 'enfeites', 90, 150)
def _(sc):
    g = 'stonel'; sc.box('stone2', v(0, 5, -16), (24, 5, 16), rr=1.4); sc.box('stone', v(0, 18, -16), (19, 9, 12), rr=1); sc.box('gold', v(0, 18, -3.6), (10, 4, .6), rr=.4); [sc.cone(g, v(s * 6, 27, -16), v(s * 4.6, 50, -16), 4.4, 4.8) for s in (-1, 1)]; sc.ell(g, v(0, 64, -16), (11, 15, 8)); [sc.sphere(g, v(s * 13, 73, -16), 6.4) for s in (-1, 1)]; sc.cone(g, v(13, 72, -15), v(12, 56, -6), 3.6, 3); sc.cone(g, v(-13, 72, -15), v(-9, 56, -6), 3.6, 3); sc.sphere(g, v(0, 87, -16), 7.6); sc.box(g, v(0, 86, -9), (5, 1.2, 2), rr=.4); sc.cone('stone2', v(0, 94, -18), v(0, 98, -26), 3, 1.6)
    sc.box('steel', v(0, 42, -4), (2.4, 24, 1), rr=.8); sc.box('gold', v(0, 58, -4), (9, 1.6, 1.8), rr=.5); sc.cone('stone2', v(0, 58, -4), v(0, 68, -5), 1.6); sc.box(g, v(0, 58, -25), (14, 28, 1.6), rr=1.4)
@m('estatua_dragao', 'enfeites', 130, 150)
def _(sc):
    g = 'stone'; sc.box('stone2', v(0, 6, -20), (36, 6, 20), rr=1.4); sc.ell(g, v(0, 32, -22), (19, 21, 17)); q = [(0, 48, -18), (8, 62, -14), (4, 78, -10), (-6, 86, -4), (-14, 84, 4)]; [sc.cone(g, v(*q[i]), v(*q[i + 1]), 11 - i * 1.8, 9.2 - i * 1.8) for i in range(4)]; sc.ell(g, v(-20, 82, 8), (10, 6, 6), M=rot_z(.2)); [sc.pcone('stonel', v(-12, 88, 4 + s * 4), v(0, 98, 2 + s * 6), 2.4, .4) for s in (-1, 1)]; [sc.sphere('g_red', v(-21, 85, 8 + s * 5), 1.4) for s in (1,)]
    for s in (-1, 1):
        r = v(s * 14, 50, -26); [(sc.cone(g, r, v(s * 38, 88, -30), 3, 1.8), sc.cone('stone2', v(s * 38, 88, -30), v(s * (46 + k * 2 - k * 9), 60 - k * 9, -30), 1.6, .8)) for k in range(4)]; sc.ell('stone2', v(s * 32, 62, -31), (17, 21, 1.4), M=rot_z(-s * .35)); sc.ell(g, v(s * 15, 18, -8), (7, 9, 9)); [sc.pcone('stonel', v(s * 15 + k * 4, 13, 0), v(s * 15 + k * 4, 11, 6), 2, .3) for k in (-1, 0, 1)]
    q = [(14, 18, -30), (32, 14, -20), (40, 14, -4), (30, 13, 2)]; [sc.cone(g, v(*q[i]), v(*q[i + 1]), 6 - i * 1.6, 4.4 - i * 1.6) for i in range(3)]
@m('obelisco', 'enfeites', 70, 160)
def _(sc): sc.box('stone2', v(0, 5, -14), (22, 5, 14), rr=1.4); sc.box('stone', v(0, 14, -14), (16, 5, 11), rr=1); [sc.box('marble', v(0, 26 + i * 14, -14), (11 - i * .8, 7.4, 8 - i * .5), rr=.6) for i in range(7)]; sc.pcone('gold', v(0, 116, -14), v(0, 130, -14), 7.4, .4); [sc.box('gold', v(0, 30 + i * 17, -5.4 - i * .7), (4, .9, .5), rr=.2) for i in range(5)]
@m('relogio_sol', 'enfeites', 60, 62)
def _(sc): sc.cyl('stone2', v(0, 3, -12), 18, 3, rr=1); sc.cyl('stone', v(0, 14, -12), 7, 10, rr=1); sc.cyl('marble', v(0, 26, -12), 15, 2.4, rr=.8); sc.box('gold', v(0, 32, -12), (.8, 6, 6), rr=.3, M=rot_x(.7)); [sc.sphere('gold', v(cs(a) * 12, 29, -12 + sn(a) * 12), 1) for a in np.arange(0, 6.2, .785)]
@m('poco_coberto', 'enfeites', 90, 110)
def _(sc): sc.cyl('muro', v(0, 12, -20), 25, 12, rr=2); sc.cyl('stonel', v(0, 24, -20), 26.6, 2, rr=1); sc.cyl('muro', v(0, 20, -20), 20, 12, rr=1, sub=1); sc.cyl('stonel', v(0, 24, -20), 20, 4, sub=1); sc.cyl('g_water', v(0, 16, -20), 20, .6, rr=.2); [sc.box('timber', v(s * 22, 44, -20), (2.6, 22, 2.6), rr=.6) for s in (-1, 1)]; [agua(sc, 'telha', v(0, 62, -20 + s * 24), v(0, 82, -20), 32, 1.8) for s in (-1, 1)]; sc.cyl('wood', v(0, 56, -20), 3, 20, rr=.6, M=rz90); sc.cone('rope', v(0, 54, -20), v(0, 36, -20), .8); sc.pcone('wood', v(0, 28, -20), v(0, 36, -20), 4, 5)
@m('carroca_feno', 'mercado', 130, 90)
def _(sc): B(sc, v(0, 20, -18), (38, 5, 17), 'wood', 'wood2', 0, 5); [sc.box('wood', v(0, 28, z), (38, 4, 1.4), rr=.4) for z in (-1, -35)]; rng = np.random.default_rng(3); [sc.ell('hay', v(rng.uniform(-28, 28), 32 + rng.uniform(0, 12), -18 + rng.uniform(-10, 10)), (13, 9, 10)) for _ in range(12)]; [(sc.torus('wood2', v(x, 12, 2), 11, 2, M=rx90), sc.cyl('iron', v(x, 12, 2), 3, 1.6, rr=.6, M=rx90), [sc.cone('wood2', v(x, 12, 2), v(x + cs(a) * 11, 12 + sn(a) * 11, 2), 1) for a in np.arange(0, 6.2, .785)]) for x in (-24, 24)]; [sc.cone('wood2', v(36, 18, -18 + z), v(58, 8, -18 + z), 1.8) for z in (-8, 8)]
@m('carruagem', 'mercado', 150, 130)
def _(sc): sc.box('cloth_p', v(0, 42, -22), (30, 22, 18), rr=5); sc.box('gold', v(0, 22, -22), (31, 1.6, 19), rr=.6); sc.box('gold', v(0, 63, -22), (32, 1.8, 20), rr=.6); sc.ell('cloth_p', v(0, 64, -22), (28, 9, 16)); sc.box('winf', v(0, 46, -3.6), (9, 9, 1), rr=1.4); sc.box('g_win', v(0, 46, -2.8), (7, 7, .8), rr=1); [sc.box('gold', v(s * 18, 42, -3.6), (1, 18, .8), rr=.3) for s in (-1, 1)]; [(sc.torus('wood2', v(x, r, 2), r - 1, 2, M=rx90), sc.sphere('gold', v(x, r, 3), 3), [sc.cone('gold', v(x, r, 2), v(x + cs(a) * (r - 1), r + sn(a) * (r - 1), 2), .9) for a in np.arange(0, 6.2, .785)]) for x, r in ((-24, 16), (26, 12))]; sc.box('wood', v(42, 26, -22), (10, 2, 14), rr=.6); [sc.cone('wood2', v(44, 16, -22 + z), v(66, 14, -22 + z), 1.4) for z in (-7, 7)]
@m('espantalho', 'enfeites', 80, 100)
def _(sc): sc.cone('bark', v(0, 0, 0), v(0, 62, 0), 2.2); sc.cone('bark', v(-26, 48, 0), v(26, 50, 0), 1.8); sc.ell('cloth_b', v(0, 42, 1), (10, 14, 6)); [sc.cone('cloth_b', v(s * 7, 49, 1), v(s * 21, 49.4, 1), 5, 4.4) for s in (-1, 1)]; [[sc.cone('hay', v(s * 24, 49, 1), v(s * 32, 49 + d, 1 + d / 2), 1, .5) for d in (-6, -3, 0, 3, 5)] for s in (-1, 1)]; sc.sphere('canvas', v(0, 65, 1), 8); [sc.sphere('dark', v(s * 3, 66, 8), 1.2) for s in (-1, 1)]; sc.box('dark', v(0, 61, 8.4), (3, .5, .4), rr=.1); sc.cyl('hay', v(0, 71, 0), 14, 1, rr=.5); sc.pcone('hay', v(0, 71, 0), v(2, 84, -1), 8, 2); sc.box('red', v(0, 28, 6), (4, 3.4, .6), rr=.3)
@m('colmeia', 'enfeites', 50, 60)
def _(sc): sc.box('wood', v(0, 7, -8), (15, 1.4, 11), rr=.5); [sc.cone('wood2', v(sx * 12, 0, -8 + sz * 8), v(sx * 12, 7, -8 + sz * 8), 1.6) for sx in (-1, 1) for sz in (-1, 1)]; [sc.torus('hay', v(0, 11 + i * 5, -8), [11, 12, 11, 9, 6, 2.6][i], 3.4) for i in range(6)]; sc.ell('hay', v(0, 20, -8), (11, 14, 11)); sc.cyl('dark', v(0, 13, 6), 2.6, 1.4, rr=.4, M=rx90); [sc.sphere('yellow', v(x, y, 9), 1.2) for x, y in ((9, 24), (-10, 30), (6, 36))]
@m('varal', 'enfeites', 130, 80)
def _(sc): [sc.cone('wood2', v(s * 54, 0, 0), v(s * 54, 52, 0), 2.4) for s in (-1, 1)]; cx_corda(sc, (-54, 50, 0), (54, 50, 0), 10, 4); [sc.box(g, v(x, 34, 1), (w, 13, .7), rr=.8, M=rot_x(.06)) for x, w, g in ((-34, 9, 'cloth_w'), (-11, 7, 'cloth_r'), (9, 9, 'cloth_b'), (32, 8, 'cloth_g'))]
@m('balanco', 'enfeites', 100, 90)
def _(sc): [[sc.cone('timber', v(s * 40, 0, z), v(s * 34, 64, -10), 2.4) for z in (4, -24)] for s in (-1, 1)]; sc.cone('timber', v(-38, 64, -10), v(38, 64, -10), 2.6); [[sc.cone('rope', v(x + d, 63, -10), v(x + d, 17, -8), .7) for d in (-7, 7)] for x in (-15, 15)]; [sc.box('wood', v(x, 16, -8), (9, 1.4, 4), rr=.5) for x in (-15, 15)]
@m('lenha', 'enfeites', 90, 64)
def _(sc): [[(sc.cyl('bark' if (i + j) % 3 else 'bark2', v(-30 + i * 10 + j * 5, 5 + j * 8.6, -10), 5, 12, rr=.8, M=rx90), sc.cyl('woodl', v(-30 + i * 10 + j * 5, 5 + j * 8.6, 2.2), 4, .5, rr=.2, M=rx90)) for i in range(7 - j)] for j in range(4)]
@m('toco_machado', 'enfeites', 60, 60)
def _(sc): sc.cyl('bark', v(0, 9, -8), 14, 9, rr=2); sc.cyl('woodl', v(0, 18, -8), 12.6, .6, rr=.3); sc.torus('wood', v(0, 18.6, -8), 7, .5); sc.cone('wood', v(4, 22, -7), v(24, 40, -4), 1.6); sc.box('steel', v(1, 21, -7), (6, 5, 1.4), rr=.6, M=rot_z(.7)); [sc.cone('bark', v(cs(a) * 11, 4, -8 + sn(a) * 11), v(cs(a) * 20, 0, -8 + sn(a) * 17), 3.4, 1) for a in (.4, 1.4, 2.6, 3.9, 5.3)]
@m('tronco_caido', 'enfeites', 120, 50)
def _(sc): sc.cyl('bark', v(0, 11, -10), 11, 44, rr=2, M=rz90); sc.cyl('woodl', v(44.4, 11, -10), 9, .6, rr=.3, M=rz90); sc.cone('bark', v(-16, 18, -8), v(-24, 34, -4), 4, 2); [sc.ell('moss', v(x, 19, -8), (9, 3.4, 7)) for x in (-30, 4, 24)]; [(sc.cone('bone', v(x, 16, 0), v(x, 22, 2), 1.2), sc.ell('red', v(x, 23, 2), (3.6, 2.4, 3.6))) for x in (-4, 2, 8)]
@m('mesa_bancos', 'enfeites', 110, 60)
def _(sc): B(sc, v(0, 20, -20), (38, 2, 11), 'wood', 'woodl', 2, 4); [sc.box('wood2', v(s * 28, 10, -20), (2, 10, 8), rr=.5) for s in (-1, 1)]; [(sc.box('wood', v(0, 11, z), (36, 1.6, 4), rr=.5), [sc.box('wood2', v(s * 26, 5, z), (2, 5, 3), rr=.4) for s in (-1, 1)]) for z in (0, -40)]; [(sc.cyl('wood', v(x, 26, -20), 3, 4, rr=.6), sc.cyl('cloth_w', v(x, 30, -20), 2.8, .8, rr=.3)) for x in (-20, 14)]; sc.cyl('stonel', v(-2, 23, -18), 6, .8, rr=.4); sc.sphere('apple', v(-2, 26, -18), 3)
@m('guarda_sol', 'enfeites', 110, 110)
def _(sc): sc.cone('wood', v(0, 0, -22), v(0, 78, -22), 1.8); [sc.pcone('cloth_r' if i % 2 else 'cloth_w', v(cs(a) * 32, 60, -22 + sn(a) * 32), v(cs(a) * 2, 80, -22 + sn(a) * 2), 11, 1.4) for i, a in enumerate(np.arange(0, 6.2, .5236))]; sc.sphere('gold', v(0, 83, -22), 2.4); sc.cyl('woodl', v(0, 20, -22), 19, 1.4, rr=.6); [(sc.cyl('wood', v(s * 30, 10, -16), 7, 1.4, rr=.5), sc.cone('wood2', v(s * 30, 0, -16), v(s * 30, 9, -16), 2.4)) for s in (-1, 1)]; sc.cyl('blue', v(6, 24, -14), 2, 3, rr=.6)
@m('banco_pedra', 'enfeites', 80, 40)
def _(sc): sc.box('stonel', v(0, 13, -8), (29, 2.6, 8), rr=1.2); [sc.box('stone', v(s * 19, 5.4, -8), (4.6, 5.4, 6.4), rr=1) for s in (-1, 1)]
@m('canhao', 'enfeites', 90, 60)
def _(sc): sc.cone('iron', v(-14, 19, -12), v(28, 27, -12), 8, 6); sc.torus('iron', v(28, 27, -12), 6, 1.8, M=look_axis(v(42, 8, 0))); sc.sphere('iron', v(-20, 18, -12), 5); [sc.torus('brass', v(x, 20 + x * .19, -12), 7.6, 1.2, M=look_axis(v(42, 8, 0))) for x in (-6, 10)]; sc.box('wood2', v(-6, 11, -12), (18, 4, 9), rr=1); [(sc.torus('wood', v(-2, 11, z), 9.4, 2.2, M=rx90), [sc.cone('wood', v(-2, 11, z), v(-2 + cs(a) * 9, 11 + sn(a) * 9, z), 1) for a in np.arange(0, 6.2, 1.05)]) for z in (0, -24)]; [sc.sphere('black', v(30 + dx, 4 + dy, 2 + dz), 4) for dx, dy, dz in ((0, 0, 0), (8, 0, 0), (4, 6.4, -1))]
@m('suporte_armas', 'enfeites', 90, 80)
def _(sc): [sc.cone('timber', v(s * 32, 0, 0), v(s * 32, 40, -8), 2.4) for s in (-1, 1)]; [sc.box('timber', v(0, y, -6), (36, 1.8, 2), rr=.5) for y in (14, 36)]; [(sc.box('steel', v(x, 36, -2), (1.8, 18, .7), rr=.6), sc.box('gold', v(x, 18, -2), (5, 1.1, 1.2), rr=.4), sc.cone('wood2', v(x, 18, -2), v(x, 9, -2), 1.2)) for x in (-22, -9)]; sc.cone('wood', v(6, 4, 0), v(6, 60, -4), 1.3); sc.pcone('steel', v(6, 58, -4), v(6, 70, -4), 3, .3); sc.cone('wood', v(20, 4, 0), v(20, 52, -4), 1.4); [sc.box('steel', v(20 + s * 5, 48, -3.4), (5, 7, .9), rr=2) for s in (-1, 1)]
@m('alvo_flecha', 'enfeites', 60, 70)
def _(sc): [sc.cone('wood2', v(s * 16, 0, 2), v(s * 5, 54, -10), 1.8) for s in (-1, 1)]; sc.cone('wood2', v(0, 0, -22), v(0, 50, -10), 1.8); M = rot_x(R(74)); [sc.cyl(g, v(0, 32, -2 + i * .8), r, 2.6 if not i else .8, rr=.4, M=M) for i, (g, r) in enumerate((('hay', 19), ('cloth_w', 17), ('cloth_r', 13), ('cloth_w', 9), ('cloth_r', 5)))]; [(sc.cone('wood', v(x, y, 2), v(x + 4, y + 5, 16), .7), sc.box('white', v(x + 4, y + 5, 16), (1.8, .5, 2.4), rr=.2)) for x, y in ((2, 34), (-6, 27))]
for nm, g, g2 in (('bandeira_azul', 'cloth_b', 'gold'), ('bandeira_dourada', 'yellow', 'cloth_r'), ('bandeira_branca', 'cloth_w', 'cloth_b'), ('bandeira_negra', 'black', 'bone')):
    @m(nm, 'enfeites', 50, 100)
    def _(sc, g=g, g2=g2): sc.cyl('stone', v(0, 2.4, 0), 6, 2.4, rr=1); sc.cone('timber', v(0, 2, 0), v(0, 84, 0), 1.8, 1.4); sc.sphere('gold', v(0, 86, 0), 2.6); sc.cone('timber', v(-13, 78, 2), v(13, 78, 2), 1.4); sc.box(g, v(0, 56, 2.4), (11, 21, .8), rr=.6); [sc.pcone(g, v(s * 6, 36, 2.4), v(s * 6, 26, 2.4), 5, .4) for s in (-1, 1)]; [sc.box(g2, v(s * 9.4, 56, 3.4), (.8, 20, .4), rr=.2) for s in (-1, 1)]; sc.sphere(g2, v(0, 58, 3), 4.6); sc.box(g2, v(0, 58, 3.6), (1, 9, .5), rr=.3); sc.box(g2, v(0, 58, 3.6), (7, 1, .5), rr=.3)
for nm, plantas in (('vaso_rosas', ('red', 'pink')), ('vaso_lavanda', ('purple', 'g_purple')), ('vaso_girassol', ('yellow', 'orange'))):
    @m(nm, 'enfeites', 50, 70)
    def _(sc, pl=plantas): rng = np.random.default_rng(len(pl[0])); sc.pcone('clay', v(0, 0, 0), v(0, 17, 0), 8, 11.6); sc.torus('clay', v(0, 17.4, 0), 11.6, 1.8); sc.cyl('soil', v(0, 17, 0), 10, 1, rr=.3); [(lambda x, z, h: (sc.cone('leaf', v(x * .5, 17, z * .5), v(x, h, z), .8), sc.sphere(pl[i % 2], v(x, h + 1, z), 3), sc.sphere('leaf' if i % 2 else 'leaf2', v(x * .8, h - 7, z), 3.4)))(rng.uniform(-10, 10), rng.uniform(-6, 7), rng.uniform(26, 42)) for i in range(18)]
@m('jardineira', 'enfeites', 90, 50)
def _(sc): rng = np.random.default_rng(9); sc.box('stone', v(0, 7, -9), (34, 7, 9), rr=1.6); sc.box('soil', v(0, 14, -9), (31, 1, 6.4), rr=.4); [sc.sphere(['leaf', 'leaf2', 'leafl'][i % 3], v(rng.uniform(-30, 30), 17 + rng.uniform(0, 6), -9 + rng.uniform(-5, 6)), rng.uniform(3, 4.6)) for i in range(34)]; [sc.sphere(['red', 'yellow', 'pink', 'white', 'purple'][i % 5], v(rng.uniform(-30, 30), 24 + rng.uniform(0, 5), -7 + rng.uniform(-3, 7)), 2.2) for i in range(26)]
@m('ancora', 'enfeites', 60, 70)
def _(sc): sc.cone('iron', v(0, 8, -4), v(6, 50, -8), 2.8); q = [v(cs(a) * 20, 12 + sn(a) * 13, -3) for a in np.linspace(math.pi * 1.05, math.pi * 1.95, 9)]; [sc.cone('iron', q[i], q[i + 1], 2.4) for i in range(8)]; [sc.pcone('iron', q[i], q[i] + v(s * 2, 9, 0), 4.4, .4) for i, s in ((0, 1), (8, -1))]; sc.torus('iron', v(6.6, 55, -8), 5, 1.4, M=rx90); sc.cone('wood', v(-10, 45, -6), v(20, 41, -8), 2); cx_corda(sc, (6, 56, -8), (24, 3, 4), 8, 9, 'rope', 1.4)
@m('rede_pesca', 'enfeites', 90, 70)
def _(sc): [sc.cone('wood2', v(s * 34, 0, 0), v(s * 34, 46, -4), 2.2) for s in (-1, 1)]; sc.cone('wood2', v(-36, 45, -4), v(36, 45, -4), 1.8); [sc.cone('rope', v(-32 + i * 8, 45, -4), v(-32 + i * 8 + 6, 8 + 5 * sn(i), 0), .5) for i in range(9)]; [sc.cone('rope', v(-32 + i * 8, 45, -4), v(-32 + i * 8 - 6, 8 + 5 * sn(i), 0), .5) for i in range(1, 9)]; [sc.sphere('red' if i % 2 else 'white', v(-28 + i * 11, 8, 1), 2.6) for i in range(6)]
@m('sino', 'enfeites', 70, 100)
def _(sc): [sc.box('timber', v(s * 22, 36, -4), (3, 36, 3), rr=.6) for s in (-1, 1)]; sc.box('timber', v(0, 70, -4), (28, 3, 3.4), rr=.6); [agua(sc, 'telha', v(0, 74, -4 + s * 12), v(0, 86, -4), 30, 1.4) for s in (-1, 1)]; sc.pcone('brass', v(0, 34, -4), v(0, 56, -4), 14, 7); sc.sphere('brass', v(0, 57, -4), 7); sc.torus('gold', v(0, 34, -4), 14, 1.6); sc.sphere('iron', v(0, 32, -4), 4); sc.cone('rope', v(0, 30, -4), v(3, 12, -2), .8)
@m('caixas_frutas', 'mercado', 100, 50)
def _(sc): rng = np.random.default_rng(2); [(B(sc, v(x, 6, -10), (13, 6, 10), 'wood', 'wood2', 0, 2), [sc.sphere(g, v(x + rng.uniform(-9, 9), 13 + rng.uniform(0, 3.4), -10 + rng.uniform(-6, 7)), 3.4) for _ in range(16)]) for x, g in ((-29, 'apple'), (0, 'orange'), (29, 'leafl'))]
@m('sacos', 'mercado', 80, 60)
def _(sc): [(sc.ell('canvas', v(x, 12 * k, z), (11 * k, 13 * k, 9 * k)), sc.pcone('canvas', v(x, 22 * k, z), v(x, 28 * k, z), 4 * k, 6 * k), sc.torus('rope', v(x, 23 * k, z), 4 * k, 1.2)) for x, z, k in ((-16, -8, 1), (9, -12, 1.12), (24, 0, .82), (-2, 3, .8))]
@m('barris_pilha', 'mercado', 100, 80)
def _(sc): [P3.barrel(sc, v(x, 0, z), 11, 12) for x, z in ((-24, -10), (0, -12), (24, -10))]; [P3.barrel(sc, v(x, 24.6, -11), 10.4, 11.4, g='wood2') for x in (-12, 12)]
@m('peixes_varal', 'mercado', 90, 70)
def _(sc): [sc.cone('wood2', v(s * 32, 0, 0), v(s * 32, 48, 0), 2.2) for s in (-1, 1)]; sc.cone('wood2', v(-34, 46, 0), v(34, 46, 0), 1.6); [(sc.cone('rope', v(x, 46, 0), v(x, 40, 0), .5), sc.ell(g, v(x, 30, 0), (4, 10, 2.4)), sc.pcone(g, v(x, 22, 0), v(x, 14, 0), .8, 4), sc.sphere('dark', v(x + 1.4, 36, 2), .9)) for x, g in ((-22, 'steel'), (-8, 'blue'), (6, 'steel'), (20, 'orange'))]
@m('bigorna_agua', 'mercado', 80, 50)
def _(sc): sc.box('wood', v(-4, 8, -10), (26, 8, 9), rr=1); sc.box('g_water', v(-4, 15, -10), (23, 1.4, 6.6), rr=.4); [sc.box('iron', v(x, 8, -10), (1.2, 8.4, 9.6), rr=.3) for x in (-22, 14)]; sc.cone('iron', v(28, 0, -4), v(28, 24, -6), 1.2); sc.box('iron', v(28, 26, -6), (4, 3, 3), rr=.6)
@m('ovelha_feno', 'mercado', 70, 50)
def _(sc): sc.box('wood', v(0, 9, -10), (24, 2, 8), rr=.5); [sc.cone('wood2', v(sx * 20, 0, -10 + sz * 6), v(sx * 20, 10, -10 + sz * 6), 1.8) for sx in (-1, 1) for sz in (-1, 1)]; rng = np.random.default_rng(1); [sc.ell('hay', v(rng.uniform(-18, 18), 14 + rng.uniform(0, 4), -10 + rng.uniform(-4, 5)), (7, 4, 5)) for _ in range(10)]; sc.box('wood', v(0, 13, -2), (24, 3, 1), rr=.4)
# ================================================================= CEMITÉRIO E DUNGEON
@m('lapide', 'dungeon', 40, 50)
def _(sc): sc.box('stone', v(0, 14, -3), (10, 14, 3.4), rr=1.4); sc.cyl('stone', v(0, 27, -3), 10, 3.4, rr=1.4, M=rx90); [sc.box('stone2', v(0, y, .8), (w, .8, .3), rr=.1) for y, w in ((25, 5), (20, 6), (16, 4))]; sc.box('soil', v(0, 1, 5), (12, 1.4, 6), rr=1)
@m('lapide_quebrada', 'dungeon', 64, 50)
def _(sc): sc.box('stone', v(0, 10, -3), (10, 10, 3.4), rr=1, M=rot_z(.12)); sc.box('stone', v(3, 22, -3), (6, 6, 3), rr=1, M=rot_z(.7)); sc.box('stone', v(16, 3, 4), (7, 3, 5), rr=1, M=rot_y(.5)); sc.ell('moss', v(-7, 4, 1), (6, 4, 3))
@m('sarcofago', 'dungeon', 110, 70)
def _(sc): sc.box('stone2', v(0, 4, -16), (42, 4, 18), rr=1); sc.box('stone', v(0, 16, -16), (38, 10, 14), rr=1); sc.box('stonel', v(5, 28, -14), (40, 3, 15), rr=1, M=rot_y(.1)); [sc.box('stone2', v(-27 + i * 18, 16, -1.6), (6, 6, .8), rr=.6) for i in range(4)]; sc.ell('stonel', v(5, 32, -14), (26, 4, 6)); sc.sphere('stonel', v(-26, 33, -11), 5)
@m('altar_sombrio', 'dungeon', 110, 90, [[0, 40, 160, ROXO, 0]])
def _(sc): [sc.box('stone2', v(0, 3 + i * 5, -18), (44 - i * 6, 3, 20 - i * 3), rr=1) for i in range(2)]; sc.box('stone', v(0, 21, -18), (28, 10, 11), rr=1.4); sc.box('stone2', v(0, 33, -18), (32, 2.6, 13), rr=1); sc.box('cloth_p', v(0, 28, -5), (12, 9, .8), rr=.4); sc.torus('g_purple', v(0, 28, -4), 5, .8, M=rx90); [vela(sc, x, -16, 8, 2, 35.4) for x in (-25, 25)]; sc.sphere('g_purple', v(0, 42, -18), 6)
@m('gargula', 'dungeon', 80, 110)
def _(sc): sc.box('stone2', v(0, 12, -12), (15, 12, 12), rr=1.2); sc.box('stone', v(0, 26, -12), (18, 2.6, 14), rr=.8); g = 'stone2'; sc.ell(g, v(0, 42, -12), (11, 13, 10)); [sc.ell(g, v(s * 9, 34, -4), (5, 6, 8)) for s in (-1, 1)]; [sc.cone(g, v(s * 9, 50, -10), v(s * 10, 31, 0), 3.4, 2.6) for s in (-1, 1)]; sc.ell(g, v(0, 60, -6), (7.4, 7, 8)); [sc.pcone(g, v(s * 5, 65, -8), v(s * 11, 76, -12), 2.4, .3) for s in (-1, 1)]; [sc.sphere('g_red', v(s * 3, 61, 1), 1.4) for s in (-1, 1)]; [[sc.pcone(g, v(s * 7, 52, -18), v(s * (20 + k * 5), 78 - k * 14, -20), 3.4, .6) for k in range(3)] for s in (-1, 1)]; [sc.ell('stone', v(s * 18, 60, -20), (10, 13, 1.2), M=rot_z(-s * .6)) for s in (-1, 1)]
@m('jaula', 'dungeon', 80, 90)
def _(sc): sc.box('wood2', v(0, 3, -16), (25, 3, 17), rr=.8); sc.box('wood2', v(0, 56, -16), (25, 3, 17), rr=.8); [sc.cone('iron', v(x, 4, 0), v(x, 55, 0), 1.3) for x in range(-22, 23, 9)]; [sc.cone('iron', v(x, 4, -31), v(x, 55, -31), 1.3) for x in range(-22, 23, 9)]; [[sc.cone('iron', v(s * 23, 4, -z), v(s * 23, 55, -z), 1.2) for z in (8, 16, 24)] for s in (-1, 1)]; sc.box('iron', v(0, 28, .6), (24, 1.2, 1), rr=.3); sc.box('brass', v(4, 27, 2.4), (3, 4, 1.4), rr=.6); sc.torus('iron', v(0, 62, -16), 4, 1.2, M=rx90)
@m('tesouro', 'dungeon', 100, 60, [[0, 14, 110, [255, 214, 110], 0]])
def _(sc): rng = np.random.default_rng(5); sc.ell('gold', v(0, 2, -12), (36, 15, 16)); [sc.cyl('gold', v(rng.uniform(-34, 34), 0, 0) + v(0, 3 + 13 * max(0, 1 - abs(k) / 40), rng.uniform(-14, 6)), 2.8, .8, rr=.3, M=rot_x(rng.uniform(-1, 1)) @ rot_z(rng.uniform(-1, 1))) for k in np.linspace(-34, 34, 60)]; [sc.sphere(g, v(x, y, 2), 2.6) for g, x, y in (('g_red', -14, 11), ('g_cyan', 9, 14), ('g_green', 22, 7), ('g_purple', -26, 6))]; sc.pcone('gold', v(-4, 15, -10), v(-4, 26, -10), 2, 6); sc.box('steel', v(16, 22, -12), (1.6, 17, .7), rr=.5, M=rot_z(-.4)); sc.box('gold', v(12, 14, -11), (5, 1.2, 1.2), rr=.3, M=rot_z(-.4))
@m('bau_aberto', 'dungeon', 70, 70, [[0, 20, 100, [255, 214, 110], 0]])
def _(sc): sc.box('wood', v(0, 9, -12), (23, 9, 12), rr=1.4); sc.box('dark', v(0, 17, -12), (20, 2, 9.4), rr=.4); sc.ell('gold', v(0, 17, -11), (19, 6, 9)); [sc.cyl('gold', v(x, 21 + (i % 3), -8 + i % 5), 2.6, .7, rr=.3, M=rot_x(.6 * (i % 3 - 1))) for i, x in enumerate(range(-15, 16, 4))]; sc.cyl('wood', v(0, 28, -26), 11, 23, rr=1.4, M=rz90); sc.box('wood', v(0, 26, -13), (26, 13, 9), sub=1); [sc.box('gold', v(x, 10, -11.6), (1.5, 9.4, 12.8), rr=.3) for x in (-15, 15)]; sc.sphere('g_red', v(-7, 23, -5), 2.4); sc.sphere('g_cyan', v(6, 23, -4), 2.2)
@m('livros', 'dungeon', 50, 54)
def _(sc): [sc.box(g, v(dx, 3 + i * 5, -6), (12 - i * .6, 2.2, 8), rr=.6, M=rot_y(a)) for i, (g, dx, a) in enumerate((('cloth_r', 0, .1), ('cloth_b', 1, -.2), ('cloth_g', -1, .3), ('cloth_p', 0, -.05)))]; [sc.box('cloth_w', v(1, 3 + i * 5, -5), (11 - i * .6, 1.4, 8), rr=.2, M=rot_y(a)) for i, a in enumerate((.1, -.2, .3, -.05))]; vela(sc, 0, -6, 7, 2, 20.4)
@m('coluna_quebrada', 'dungeon', 100, 80)
def _(sc): sc.box('stone2', v(-12, 4, -12), (15, 4, 13), rr=1); [sc.cyl('stone', v(-12 + i * .6, 14 + i * 12, -12), 10, 6, rr=1.2) for i in range(3)]; sc.pcone('stone', v(-10, 43, -12), v(-7, 52, -13), 10, 5); sc.cyl('stone', v(20, 9, 0), 9.4, 13, rr=1.2, M=rot_z(R(90)) @ rot_x(.5)); [sc.ell('stone2', v(x, 2, z), (4, 3, 4)) for x, z in ((8, 7), (36, 5), (-26, 6))]
@m('portao_ferro', 'dungeon', 110, 100)
def _(sc): [sc.box('stone', v(s * 38, 36, -8), (8, 36, 9), rr=1.4) for s in (-1, 1)]; [sc.box('stonel', v(s * 38, 74, -8), (10, 3, 11), rr=1) for s in (-1, 1)]; [sc.sphere('stone2', v(s * 38, 83, -8), 6.4) for s in (-1, 1)]; [(sc.cone('iron', v(x, 1, -6), v(x, 54 + 9 * cs(x / 30 * 1.5), -6), 1.4), sc.pcone('iron', v(x, 53 + 9 * cs(x / 30 * 1.5), -6), v(x, 62 + 9 * cs(x / 30 * 1.5), -6), 2.4, .2)) for x in range(-27, 28, 6)]; [sc.box('iron', v(0, y, -6), (30, 1.4, 1.2), rr=.3) for y in (8, 30, 50)]
@m('ovos_aranha', 'dungeon', 90, 50)
def _(sc): rng = np.random.default_rng(8); [sc.ell('bone' if i % 2 else 'web', v(rng.uniform(-22, 22), 6 + rng.uniform(0, 5), -8 + rng.uniform(-8, 8)), (6, 8, 6)) for i in range(12)]; [sc.cone('web', v(x, 14, -8), v(x * 1.5, 0, 6), .6, .4) for x in range(-22, 23, 6)]
@m('estalagmites', 'dungeon', 80, 80)
def _(sc): [sc.pcone('stone' if i % 2 else 'stone2', v(x, 0, z), v(x + 1, h, z), r, .6) for i, (x, z, h, r) in enumerate(((0, -12, 58, 10), (-18, -8, 36, 8), (17, -7, 42, 8), (-8, 2, 20, 6), (9, 3, 24, 6), (27, 0, 16, 5), (-27, 1, 15, 5)))]
@m('esqueleto_sentado', 'dungeon', 60, 60)
def _(sc): b = 'bone'; sc.sphere(b, v(0, 34, -8), 7.4); sc.box(b, v(0, 28, -3), (4, 2.4, 3), rr=1); [sc.sphere('dark', v(s * 2.8, 34, -1.4), 2) for s in (-1, 1)]; sc.cone(b, v(0, 27, -9), v(0, 8, -8), 1.6); [sc.torus(b, v(0, 23 - i * 4, -8), 7 - i * .5, 1, M=rot_x(.2)) for i in range(4)]; [(sc.cone(b, v(s * 5, 6, -6), v(s * 13, 13, 5), 1.8), sc.cone(b, v(s * 13, 13, 5), v(s * 12, 1, 12), 1.6), sc.cone(b, v(s * 8, 24, -8), v(s * 14, 12, -2), 1.5), sc.cone(b, v(s * 14, 12, -2), v(s * 8, 4, 5), 1.3)) for s in (-1, 1)]; sc.box('steel', v(20, 14, 2), (1.6, 15, .7), rr=.5, M=rot_z(.3))
@m('barril_explosivo', 'dungeon', 50, 60, pal={'wood': '#a83426'})
def _(sc): P3.barrel(sc, v(0, 0, -10), 12, 13); sc.cyl('bone', v(0, 14, 2), 5.6, .8, rr=.3, M=rx90); [sc.sphere('dark', v(s * 2, 15, 3), 1.2) for s in (-1, 1)]; sc.box('dark', v(0, 11, 3), (2, .7, .4), rr=.2); cx_corda(sc, (0, 26, -10), (8, 34, -8), 5, 2, 'rope', .8); sc.sphere('g_fire2', v(8, 35, -8), 1.8)
@m('trono', 'dungeon', 80, 120)
def _(sc): sc.box('stone2', v(0, 4, -16), (28, 4, 18), rr=1); sc.box('cloth_r', v(0, 20, -14), (15, 3, 11), rr=1.4); sc.box('gold', v(0, 14, -14), (18, 5, 13), rr=1); sc.box('gold', v(0, 50, -25), (18, 34, 3), rr=1.4); sc.box('cloth_r', v(0, 48, -21.6), (13, 26, 1.4), rr=1.4); [sc.box('gold', v(s * 17, 28, -14), (3, 3, 12), rr=1) for s in (-1, 1)]; [sc.sphere('gold', v(s * 17, 30, -2), 4) for s in (-1, 1)]; [sc.pcone('gold', v(x, 83, -25), v(x, 83 + h, -25), 3.6, .4) for x, h in ((-14, 9), (0, 16), (14, 9))]; sc.sphere('g_red', v(0, 76, -21), 3.4)
@m('espelho_magico', 'dungeon', 60, 110, [[0, 48, 130, FRIO, 0]])
def _(sc): sc.box('wood2', v(0, 3, -8), (17, 3, 9), rr=1); sc.ell('gold', v(0, 50, -8), (21, 36, 3.4)); sc.ell('g_cyan', v(0, 50, -6), (16.6, 31, 3)); [sc.cone('gold', v(s * 14, 5, -8), v(s * 19, 40, -8), 2) for s in (-1, 1)]; sc.sphere('g_purple', v(0, 88, -7), 4); [sc.pcone('gold', v(s * 6, 85, -8), v(s * 14, 93, -8), 2.4, .4) for s in (-1, 1)]
@m('alavanca', 'dungeon', 40, 52)
def _(sc): sc.box('stone2', v(0, 4, -6), (11, 4, 7), rr=1); sc.box('iron', v(0, 9, -6), (6, 1.4, 4), rr=.4); sc.cone('iron', v(0, 8, -6), v(12, 27, -4), 1.6); sc.sphere('red', v(12.4, 28, -4), 3.4)
@m('cogumelo_gigante', 'dungeon', 100, 120)
def _(sc): sc.cone('bone', v(0, 0, -20), v(3, 62, -20), 9, 6); sc.torus('bone', v(2, 42, -20), 8, 1.8); sc.ell('purple', v(3, 64, -20), (38, 26, 32)); sc.box('purple', v(3, 44, -20), (60, 20, 60), sub=1); sc.cyl('pink', v(3, 63.6, -20), 30, 1.4, rr=.6); [sc.sphere('g_cyan', v(3 + cs(a) * r * 38, 64 + 26 * math.sqrt(1 - r * r), -20 + sn(a) * r * 32), 3.4) for a, r in ((.6, .6), (1.6, .4), (2.4, .75), (1.2, .85), (3., .5))]
@m('caldeirao_verde', 'dungeon', 70, 60, [[0, 26, 130, VERDE, 0]])
def _(sc): P3.cauldron(sc)
@m('ossada_grande', 'dungeon', 130, 80)
def _(sc): b = 'bone'; [(lambda q: [sc.cone(b, q[k], q[k + 1], 3 - k * .2, 2.8 - k * .2) for k in range(6)])([v(-36 + i * 15, 3, -34) + v(0, sn(a) * (38 - i * 3), 17 - cs(a) * 17) for a in np.linspace(0, math.pi * .86, 7)]) for i in range(5)]; sc.cone(b, v(-44, 7, -30), v(44, 6, -30), 4.4, 2.4); sc.ell(b, v(-46, 12, -14), (13, 11, 12)); [sc.sphere('dark', v(-49 + d, 14, -3), 2.8) for d in (0, 9)]; [sc.pcone(b, v(-52 + i * 4, 4, -3), v(-52 + i * 4, -1, -2), 1.4, .3) for i in range(4)]
# ================================================================= ENFEITES DE CHÃO (planos)
CH = {}
def chao(nome, w, h):
    def d(fn): CH[nome] = (fn, w, h); GR[nome] = 'chao'; return fn
    return d
def grade(w, h, S=2): y, x = np.mgrid[0:h * S, 0:w * S].astype(float) / S; return x - w / 2, y - h / 2
def rgba(c, a): return np.dstack([np.clip(c, 0, 255), np.clip(a, 0, 1) * 255])
def pedra2(x, y, s=1): f = fbm(x * .06, y * .08, 0, s, 4); g = ruido(x * .7, y * .7, 0, s + 5); return .72 + .42 * f + .14 * (g - .5)
def rosa(x, y, r1, r2, cores, n=16, base=None):
    r = np.hypot(x, y / .9); an = np.arctan2(y / .9, x); e = np.abs(((an / math.pi * (n / 2) + .5) % 1) - .5) * 2; k = pedra2(x, y, 3); c = np.zeros(x.shape + (3,)) + hexc(cores[0]); c = c * k[..., None]
    ra = np.clip((1 - e) - (r - r1) / (r2 - r1), 0, 1); st = sm(ra, 0, .08) * (r > r1); c = c * (1 - st[..., None]) + (hexc(cores[1]) * (k * np.where(((an / math.pi * (n / 2) + .5) % 1) > .5, 1.12, .82))[..., None]) * st[..., None]
    for a, b in ((r1 - 6, r1), (r2, r2 + 9)): m_ = sm(r, a - 1, a + .5) * (1 - sm(r, b - .5, b + 1)); j = np.abs((an * 14 / math.pi) % 1 - .5) * 2; c = c * (1 - m_[..., None]) + hexc(cores[2]) * (k * (.6 + .4 * sm(j, .04, .14)))[..., None] * m_[..., None]
    return c, r, an, k
@chao('ch_rosa', 520, 470)
def _(x, y): c, r, an, k = rosa(x, y, 154, 236, ('#c4b592', '#a5683a', '#5f5a62')); a = (1 - sm(r, 245, 249)) * sm(r, 146, 150); return rgba(c, a)
@chao('ch_praca_redonda', 300, 270)
def _(x, y):
    c, r, an, k = rosa(x, y, 40, 104, ('#b9ab8c', '#8c6b4a', '#6a645e'), 12); fi = np.floor(r / 17); q = (an * (fi * 3 + 3) / math.pi + fi * .37) % 1; j = np.minimum(np.minimum(q, 1 - q) * (r * math.pi / (fi * 3 + 3)), np.minimum(r % 17, 17 - r % 17)); p = hexc('#a89c84') * (k * (.8 + .35 * hsh(np.floor(an * (fi * 3 + 3) / math.pi + fi * .37), fi, fi * 0)))[..., None]; m_ = (r > 113)[..., None]; c = np.where(m_, p * (.45 + .55 * sm(j, .3, 1.6))[..., None], c); w = 138 + 5 * (ruido(an * 6, an * 0, 0, 2) - .5); return rgba(c * (1 - .3 * sm(r, w - 5, w))[..., None], 1 - sm(r, w - 1, w + 1))
@chao('ch_circulo_magico', 220, 198)
def _(x, y):
    r = np.hypot(x, y / .9); an = np.arctan2(y / .9, x); g = lambda a, b: np.exp(-((r - a) / b) ** 2); L = g(100, 1.4) + g(92, 1) + g(58, 1.2) + g(30, 1)
    for i in range(6): a = i * math.pi / 3 + math.pi / 6; b = a + math.pi * 2 / 3; p, q = np.array([cs(a), sn(a)]) * 92, np.array([cs(b), sn(b)]) * 92; X, Y = x, y / .9; d = q - p; t = np.clip(((X - p[0]) * d[0] + (Y - p[1]) * d[1]) / (d @ d), 0, 1); L = L + np.exp(-(np.hypot(X - p[0] - d[0] * t, Y - p[1] - d[1] * t) / 1.2) ** 2)
    rn = (np.abs(((an * 12 / math.pi) % 1) - .5) < .16) * (r > 64) * (r < 84) * (hsh(np.floor(an * 12 / math.pi), np.floor(r / 5), r * 0) > .42); L = np.clip(L + rn * .9, 0, 1); gl = cv2.GaussianBlur(L.astype(np.float32), (0, 0), 7); return rgba(hexc('#b48cff') * .7 + np.clip(L, 0, 1)[..., None] * 90, np.clip(L * .95 + gl * .9, 0, 1) * (r < 107))
def tapete(x, y, w, h, c1, c2, c3, red=False):
    k = .86 + .2 * ruido(x * 1.4, y * .5, 0, 4) + .1 * (ruido(x * .1, y * .1, 0, 5) - .5); d = (min(w, h) - np.hypot(x * min(w, h) / w, y * min(w, h) / h)) if red else np.minimum(w - np.abs(x), h - np.abs(y)); c = np.zeros(x.shape + (3,)) + hexc(c1); lo = np.abs(((x / 13) % 1) - .5) + np.abs(((y / 11) % 1) - .5); c = np.where((lo < .2)[..., None], hexc(c3), c)
    for a, b, q in ((0, 3, c3), (3, 9, c2), (9, 11, c3)): c = np.where(((d >= a) & (d < b))[..., None], hexc(q), c)
    fr = (~red) & (np.abs(x) > w) & (np.abs(x) < w + 5) & (np.abs(y) < h) & ((y % 3) < 1.7) if not red else np.zeros(x.shape, bool); c = np.where(fr[..., None], hexc('#e8d6a8'), c); return rgba(c * k[..., None], (d > 0) | fr)
@chao('ch_tapete_vermelho', 80, 200)
def _(x, y): return np.rot90(tapete(*[q for q in grade(200, 80)], 92, 34, '#a02a30', '#6a1420', '#e0b050')).copy()
@chao('ch_tapete_azul', 130, 80)
def _(x, y): return tapete(x, y, 58, 34, '#33538f', '#1c2f5c', '#d8c07a')
@chao('ch_tapete_verde', 130, 80)
def _(x, y): return tapete(x, y, 58, 34, '#3f7a4c', '#1f4a30', '#e0c878')
@chao('ch_tapete_redondo', 120, 90)
def _(x, y): return tapete(x, y, 56, 42, '#8a4a9a', '#4a1f5c', '#f0cc78', True)
def espalha(w, h, n, s, fn, S=8):
    im = np.zeros((h * S, w * S, 4), np.float32); rng = np.random.default_rng(s)
    for i in range(n): fn(im, rng, S)
    a = cv2.resize(im, (w * 2, h * 2), interpolation=cv2.INTER_AREA); al = a[..., 3:4]; return np.dstack([a[..., :3] / np.maximum(al, 1e-3), np.clip(al, 0, 1) * 255])
def ponto(rng, w, h): a = rng.uniform(0, 6.28); r = math.sqrt(rng.uniform(0, 1)); return w / 2 + cs(a) * r * (w / 2 - 7), h / 2 + sn(a) * r * (h / 2 - 7)
def elip(im, S, x, y, a, b, ang, c, al=1): cv2.ellipse(im, (int((x + .8) * S), int((y + 1.4) * S)), (int(a * S), int(b * S)), ang, 0, 360, (8 * .5, 6 * .5, 2 * .5, .5), -1, cv2.LINE_AA) if al == 1 else 0; cv2.ellipse(im, (int(x * S), int(y * S)), (int(a * S), int(b * S)), ang, 0, 360, (*[float(q) * al for q in c], al), -1, cv2.LINE_AA)
def folha(cores):
    def f(im, r, S): h, w = im.shape[0] // S, im.shape[1] // S; x, y = ponto(r, w, h); c = hexc(cores[r.integers(len(cores))]) * r.uniform(.75, 1.12); a = r.uniform(0, 180); L = r.uniform(3, 4.8); elip(im, S, x, y, L, L * .46, a, c); q = np.array([cs(R(a)), sn(R(a))]) * L; cv2.line(im, (int((x - q[0]) * S), int((y - q[1]) * S)), (int((x + q[0]) * S), int((y + q[1]) * S)), (*[float(k * .6) for k in c], 1.), max(1, S // 4), cv2.LINE_AA)
    return f
chao('ch_folhas', 110, 80)(lambda x, y: espalha(110, 80, 70, 1, folha(['#c8602a', '#d98a34', '#b8402a', '#e0b04a', '#8a5a2a']))); chao('ch_folhas_verdes', 110, 80)(lambda x, y: espalha(110, 80, 60, 2, folha(['#6f9240', '#88a848', '#557f34', '#a8b04c']))); chao('ch_petalas', 110, 80)(lambda x, y: espalha(110, 80, 80, 3, lambda im, r, S: (lambda p: elip(im, S, *p, 2.6, 1.7, r.uniform(0, 180), hexc(['#f2a6bf', '#ffd6e2', '#ee8cae'][r.integers(3)])))(ponto(r, 110, 80))))
def flores(cores):
    def f(im, r, S):
        h, w = im.shape[0] // S, im.shape[1] // S; x, y = ponto(r, w, h); c = hexc(cores[r.integers(len(cores))]); [elip(im, S, x + q, y + 1.5, 2.2, 1, 90 + q * 14, hexc('#4f7a33')) for q in (-2, 2)]; [elip(im, S, x + cs(a) * 1.7, y + sn(a) * 1.5, 1.4, 1.2, 0, c * r.uniform(.86, 1.06), 1) for a in np.arange(0, 6.2, 1.256)]; elip(im, S, x, y, .9, .8, 0, hexc('#f0c23c'), .99)
    return f
chao('ch_flores_brancas', 110, 80)(lambda x, y: espalha(110, 80, 44, 4, flores(['#f6f2ea', '#ffffff']))); chao('ch_flores_roxas', 110, 80)(lambda x, y: espalha(110, 80, 44, 5, flores(['#a878d8', '#c8a4ee']))); chao('ch_flores_vermelhas', 110, 80)(lambda x, y: espalha(110, 80, 44, 6, flores(['#d83c34', '#f06a50'])))
chao('ch_pedrinhas', 90, 64)(lambda x, y: espalha(90, 64, 34, 7, lambda im, r, S: (lambda p, q, c: (elip(im, S, *p, q, q * .7, r.uniform(-20, 20), c * .72), elip(im, S, p[0] - .4, p[1] - .5, q * .74, q * .48, 0, c * 1.1, .99)))(ponto(r, 90, 64), r.uniform(1.6, 4.6), hexc(['#a09582', '#8f8676', '#b0a48c'][r.integers(3)])))); chao('ch_ossos', 90, 64)(lambda x, y: espalha(90, 64, 16, 8, lambda im, r, S: (lambda p, a, L: (cv2.line(im, (int((p[0] - cs(a) * L) * S), int((p[1] - sn(a) * L) * S)), (int((p[0] + cs(a) * L) * S), int((p[1] + sn(a) * L) * S)), (206., 192., 158., 1.), int(1.7 * S), cv2.LINE_AA), [elip(im, S, p[0] + s * cs(a) * L, p[1] + s * sn(a) * L, 1.8, 1.6, 0, hexc('#ded2b0')) for s in (-1, 1)]))(ponto(r, 90, 64), r.uniform(0, 3.1), r.uniform(4, 8))))
@chao('ch_poca', 100, 64)
def _(x, y): r = np.hypot(x / 44, y / 26) + (fbm(x * .07, y * .09, 0, 3) - .5) * .7; c = mix2(hexc('#2f4a5a'), hexc('#7fa8b8'), sm(fbm(x * .05 + y * .03, y * .1, 0, 5), .4, .7)); e = np.exp(-((r - .82) / .05) ** 2); return rgba(c + e[..., None] * 60, (1 - sm(r, .82, .92)) * .72)
def mix2(a, b, t): return a + (b - a) * t[..., None]
@chao('ch_rachadura', 130, 60)
def _(x, y): f = np.abs(y - (fbm(x * .05 + 3, x * 0, 0, 6, 4) - .5) * 60 - (ruido(x * .35, x * 0, 0, 8) - .5) * 7); w = 2.8 * (1 - (np.abs(x) / 62) ** 2).clip(0); g2 = np.abs(y - 10 - x * .5 - (ruido(x * .3, x * 0, 0, 9) - .5) * 10); m2 = (x > 2) & (x < 34); a = np.maximum(sm(w - f, -1, .6), sm(1.4 * (1 - x / 36).clip(0) - g2, -1, .4) * m2); return rgba(np.zeros(x.shape + (3,)) + v(24, 18, 14), a * .85)
@chao('ch_bueiro', 44, 40)
def _(x, y): r = np.hypot(x, y / .9); k = pedra2(x * 3, y * 3, 6); c = hexc('#6a6c74') * k[..., None]; c = np.where(((np.abs(x % 7 - 3.5) < 1.6) & (r < 14))[..., None], v(18, 18, 22), c); c = c * (1 - .4 * (np.abs(r - 16) < 1))[..., None]; return rgba(c, 1 - sm(r, 19, 20))
def trilho(x, y): d = np.abs(np.abs(x) - 11); t = np.abs(((y + 100) % 16) - 8); k = pedra2(x * 2, y * 4, 7); c = hexc('#6b4527') * (k * (.8 + .3 * ruido(x * .3, y * 2, 0, 3)))[..., None]; a = (t < 3) & (np.abs(x) < 17); c = np.where((d < 1.9)[..., None], hexc('#8d8f98') * np.where(np.abs(np.abs(x) - 10.4) < .7, 1.5, .85)[..., None], c); return rgba(c, a | (d < 1.9))
chao('ch_trilho_v', 40, 96)(trilho)
@chao('ch_trilho_h', 96, 40)
def _(x, y): return trilho(y, x)
@chao('ch_teia', 90, 80)
def _(x, y): r = np.hypot(x, y); an = np.arctan2(y, x); q = an * 9 / (2 * math.pi) % 1; f = np.abs(q - .5) * 2; L = np.exp(-((1 - f) * r * .35 / .8) ** 2) + sum(np.exp(-((r - (8 + i * 7) * (1 - .16 * (1 - (1 - f) ** 2)) ) / .7) ** 2) for i in range(5)); return rgba(np.zeros(x.shape + (3,)) + v(226, 226, 236), np.clip(L, 0, 1) * .75 * (1 - sm(r, 36, 40)))
if __name__ == '__main__':
    OUT = sys.argv[1]; fil = re.compile(sys.argv[2]) if len(sys.argv) > 2 else None; S = {}; META = {}
    import time
    for k, (a, kw) in CAS.items():
        if fil and not fil.search(k): continue
        tw, th = a[0], a[1]; im, P, f = casa(*a, **kw); bb = im.getbbox(); lw = tw * 32 - 14; W0, H0 = im.size; lh = H0 - f + 1 - bb[1]; im, p = novo(im, f, lw, lh, alt=1.4); S[k] = (im, lw, lh, p); LZ[k] = [[round(q[1] - W0 / 2), round(H0 - f - q[2]), 95 if q[0] == 'l' else 62, QT, 1] for q in P if q[0] != 'chim']; META[k] = [[round(q[1] - W0 / 2), round(H0 - f - q[2])] for q in P if q[0] == 'chim']; print(k, im.size, flush=True)
    for k, (fn, W, H, pal, somb, foot, kw) in F.items():
        if fil and not fil.search(k): continue
        t = time.time()
        try: sc = Scene(); fn(sc); im = pinta(sc, W, H, foot, pal, **kw); bb = im.getbbox()
        except Exception as e: print('  ERRO', k, repr(e), flush=True); continue
        if bb[0] < 2 or bb[1] < 2 or bb[2] > W - 2: print('  CORTADO', k, bb, W, H)
        cx = W / 2; lw = int(2 * max(cx - bb[0], bb[2] - cx)); lh = H - foot + 1 - bb[1]; im, p = novo(im, foot, lw, lh, somb); S[k] = (im, lw, lh, p); print(k, im.size, round(time.time() - t, 1), flush=True)
    for k, (fn, w, h) in CH.items():
        if fil and not fil.search(k): continue
        try: a = np.asarray(fn(*grade(w, h)), np.float32)
        except Exception as e: print('  ERRO', k, repr(e), flush=True); continue
        q = a[..., 3:4] / 255; o = cv2.resize(np.dstack([a[..., :3] * q, q]), (w, h), interpolation=cv2.INTER_AREA); al = o[..., 3:4]; S[k] = (Image.fromarray(np.dstack([np.clip(o[..., :3] / np.maximum(al, 1e-3), 0, 255), al * 255]).astype(np.uint8), 'RGBA'), w, h, [0] * 4)
    if fil:
        r = atlas(S, 1400, '/tmp/pt/n.webp'); Q = Image.open('/tmp/pt/n.webp').convert('RGBA'); b = Image.new('RGBA', Q.size, (98, 122, 60, 255)); b.alpha_composite(Q); b.save('/tmp/pt/n.png')
    else:
        r = atlas(S, 2048, OUT + '/extra2.webp'); json.dump({'rects': r, 'grupo': {k: GR[k] for k in r}, 'luz': {k: LZ[k] for k in r if LZ.get(k)}, 'fumaca': {k: q for k, q in META.items() if q}}, open(OUT + '/extra2.json', 'w'), separators=(',', ':')); Q = Image.open(OUT + '/extra2.webp').convert('RGBA'); b = Image.new('RGBA', Q.size, (98, 122, 60, 255)); b.alpha_composite(Q); b.save('/tmp/pt/n.png')
