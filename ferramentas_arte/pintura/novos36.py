"""Catálogo v36: castelos, muralhas, salão do trono, ruínas arcanas, porto e neve (arte original).
Uso: python3 novos36.py <assets do jogo> [filtro]   → extra3.webp + extra3.json"""
import novos35 as N
from novos35 import *
F, LZ, GR = N.F, N.LZ, N.GR
for q in (F, LZ, GR, N.CAS, N.CH): q.clear()
PAL.update({'arc': '#4a4560', 'arc2': '#383349', 'arcl': '#655d80', 'madn': '#3a2e33', 'osso': '#cfc4a4', 'madr': '#6d4326', 'couro': '#7a2a2c', 'g_vio': '#b46cff', 'g_vio2': '#e0b8ff', 'carne': '#a8562f', 'pao': '#c98f48', 'gelo': '#9fd0ea', 'gelo2': '#d4ecf6', 'coral': '#d8675a', 'teal': '#2f8a8c', 'fita': '#a8242e', 'ouro2': '#e0b04a', 'agua_': '#4a90a8'})
TIPO.update({'arc': 'pedra', 'arc2': 'pedra', 'arcl': 'pedra', 'madn': 'madeira', 'madr': 'madeira', 'ouro2': 'metal'})
GOLD = [255, 214, 120]
# ================================================================= CASTELOS
EST = {'aurora': dict(muro='#b3aa98', stonel='#cfc5ae', stone='#a79e8c', stone2='#857c6c', telha='#3f5f9c', band='cloth_b'),
       'porto': dict(muro='#d6b88a', stonel='#ecdab4', stone='#cdb088', stone2='#a4855c', telha='#c4553f', band='teal'),
       'nevalia': dict(muro='#7f8fa6', stonel='#a9b8cc', stone='#7888a0', stone2='#5a677c', telha='#35506e', band='fita')}
def pal_(e): return {k: c for k, c in EST[e].items() if k != 'band'}
def bandeira(sc, x, y, z, g, h=22, s=1):
    sc.cone('timber', v(x, y, z), v(x, y + h, z), 1.1); sc.sphere('gold', v(x, y + h + 1, z), 1.8); [sc.box(g, v(x + s * (4 + i * 5), y + h - 5 - i * .9, z + sn(i * 1.4) * 1.2), (2.9, 5.4 - i * .8, .6), rr=.3) for i in range(4)]
def topo(sc, e, x, z, y, r, h):
    """cobertura de torre: cone na Aurora, cúpula em Porto Coral, agulha com neve em Nevália"""
    if e == 'porto':
        sc.cyl('stonel', v(x, y + 3, z), r - 2, 5, rr=1); sc.ell('teal', v(x, y + 6, z), (r - 1, h * .55, r - 1)); [sc.torus('gold', v(x, y + 7 + h * .55 * sn(a), z), (r - 1) * cs(a) + .4, .8) for a in (.1, .6, 1.05)]; sc.cone('gold', v(x, y + h * .58, z), v(x, y + h * .58 + 20, z), 1.6, .4); sc.sphere('gold', v(x, y + h * .58 + 9, z), 3.2)
    elif e == 'nevalia':
        hh = h * 1.3; cone_t(sc, x, z, y, r + 1, hh); [sc.pcone('snow', v(x, y + hh * a, z), v(x, y + hh * (a + .22), z), (r + 3) * (1 - a), (r + 3) * (1 - a - .22) * .8) for a in (.62,)]; [sc.ell('snow', v(x + cs(a) * r, y + 1, z + sn(a) * r), (7, 3.4, 5)) for a in np.arange(.2, 3, .6)]
        [sc.pcone('gelo2', v(x + cs(a) * (r + 1), y, z + sn(a) * (r + 1)), v(x + cs(a) * (r + 1), y - 8 - 6 * (k % 2), z + sn(a) * (r + 1)), 1.7, .2) for k, a in enumerate(np.arange(.1, 3.1, .32))]
    else: cone_t(sc, x, z, y, r + 1, h)
def torre(sc, e, x, z, r, h, ht, jan=(.45, .75), band=True):
    sc.cyl('muro', v(x, h / 2, z), r, h / 2, rr=2); sc.cyl('stone2', v(x, 6, z), r + 4, 6, rr=2); sc.cyl('stonel', v(x, h * .58, z), r + 1.6, 1.8, rr=.8); sc.cyl('stonel', v(x, h - 2, z), r + 5, 4, rr=1.4); sc.cyl('muro', v(x, h + 8, z), r + 4, 8, rr=1)
    n = max(8, int(r * .42))
    for i in range(n): a = i * 2 * math.pi / n; sc.box('stonel', v(x + cs(a) * (r + 3), h + 20, z + sn(a) * (r + 3)), (r * .17, 5, 3.4), rr=1, M=rot_y(-a + math.pi / 2))
    sc.cyl('muro', v(x, h + 22, z), r - 4, 12, rr=1); topo(sc, e, x, z, h + 33, r - 1, ht)
    for k in jan: sc.box('stonel', v(x, h * k, z + r - 1), (7, 12, 2), rr=3); sc.box('g_win', v(x, h * k, z + r + .6), (4, 9, 1.2), rr=2); sc.box('winf', v(x, h * k, z + r + 1.6), (.7, 9, .6), rr=.2)
def nome_band(e): return EST[e]['band']
def castelo(e):
    def f(sc):
        g = nome_band(e); Z = -70
        # torres altas de trás
        torre(sc, e, -92, -170, 30, 268, 92, (.9,)); torre(sc, e, 92, -170, 30, 268, 92, (.9,)); torre(sc, e, 0, -196, 40, 318, 118, (.92,))
        # alas laterais
        for s in (-1, 1):
            sc.box('muro', v(s * 190, 66, Z - 26), (100, 66, 62), rr=2); sc.box('stone2', v(s * 190, 7, Z - 26), (103, 7, 65), rr=2); sc.box('stonel', v(s * 190, 134, Z - 26), (104, 3.4, 66), rr=1); ameias(sc, s * 190 - 100, s * 190 + 100, 137, Z + 34, 'stonel', 6, 6, 5, 20)
            sc.box('stonel', v(s * 190, 74, Z + 36), (100, 2, 2), rr=.6)
            for x in (s * 190 - 58, s * 190, s * 190 + 58):
                if abs(x) < 118 or abs(x) > 262: continue
                sc.box('stonel', v(x, 104, Z + 36.4), (10, 17, 1.6), rr=4); sc.box('g_win', v(x, 104, Z + 38), (6.6, 13.6, 1), rr=3); sc.box('winf', v(x, 104, Z + 39.2), (.8, 13, .5), rr=.2); sc.box('winf', v(x, 104, Z + 39.2), (6, .8, .5), rr=.2); sc.box('dark', v(x, 40, Z + 36.6), (2.4, 11, 1), rr=1)
            for x in (s * 190 - 29, s * 190 + 29): sc.box('stone', v(x, 50, Z + 40), (6, 50, 7), rr=1.6); sc.pcone('stonel', v(x, 100, Z + 40), v(x, 112, Z + 38), 8, 2)
            torre(sc, e, s * 292, Z + 4, 40, 172, 84); bandeira(sc, s * 292, 172 + (150 if e == 'nevalia' else 100 if e == 'aurora' else 96), Z + 4, g, 24, s)
        # corpo central
        sc.box('muro', v(0, 104, Z - 20), (112, 104, 74), rr=2); sc.box('stonel', v(0, 210, Z - 20), (117, 4, 79), rr=1); ameias(sc, -112, 112, 214, Z + 54, 'stonel', 7, 7, 5, 22.4)
        # torres do portão
        for s in (-1, 1): torre(sc, e, s * 82, Z + 62, 35, 196, 88, (.5, .8))
        # portal
        sc.box('muro', v(0, 88, Z + 62), (50, 88, 20), rr=2); sc.box('stonel', v(0, 178, Z + 62), (54, 4, 25), rr=1); ameias(sc, -50, 50, 182, Z + 82, 'stonel', 6, 6, 5, 20)
        sc.box('stonel', v(0, 34, Z + 83), (31, 34, 2.4), rr=1.4); sc.cyl('stonel', v(0, 68, Z + 83), 31, 2.4, rr=1, M=rx90); sc.box('dark', v(0, 32, Z + 85), (24, 32, 1.4), rr=.8); sc.cyl('dark', v(0, 66, Z + 85), 24, 1.4, rr=.6, M=rx90)
        for s in (-1, 1):   # folhas da porta abertas
            sc.box('plank', v(s * 21, 34, Z + 92), (2.2, 34, 9), rr=.6); [sc.box('iron', v(s * 21, y, Z + 92), (2.8, 1.6, 9.4), rr=.4) for y in (14, 52)]
        [sc.cone('iron', v(x, 62, Z + 87), v(x, 88 - abs(x) * .28, Z + 87), 1.2) for x in range(-18, 19, 6)]; [sc.pcone('iron', v(x, 62, Z + 87), v(x, 55, Z + 87), 1.5, .2) for x in range(-18, 19, 6)]; sc.box('iron', v(0, 72, Z + 87), (21, 1, 1), rr=.3)
        sc.box('g_win', v(0, 10, Z + 86.4), (17, 9, .6), rr=.8)
        # vitral redondo e brasão
        sc.cyl('gold', v(0, 134, Z + 83), 23, 2.4, rr=.6, M=rx90); sc.cyl('g_win', v(0, 134, Z + 85), 19.4, 1.4, rr=.4, M=rx90); [sc.box('winf', v(0, 134, Z + 87), (.9, 19.4, .6), rr=.2, M=rot_z(i * math.pi / 5)) for i in range(5)]; sc.cyl('gold', v(0, 134, Z + 87.4), 5.4, 1, rr=.4, M=rx90)
        for s in (-1, 1):   # estandartes compridos e tochas
            sc.box(g, v(s * 41, 122, Z + 84.6), (7.6, 34, .9), rr=.4); sc.pcone(g, v(s * 41, 89, Z + 84.6), v(s * 41, 78, Z + 84.6), 7.4, .4); sc.sphere('gold', v(s * 41, 130, Z + 86), 4); sc.box('gold', v(s * 41, 157, Z + 85), (9.4, 1.6, 1.6), rr=.5); sc.cone('iron', v(s * 38, 42, Z + 83), v(s * 38, 48, Z + 90), 1.6); fogo(sc, s * 38, 49, Z + 91, .9)
        [sc.box('stonel', v(0, 2 + k * 3, Z + 116 - k * 8), (44 - k * 4, 3, 8), rr=1) for k in range(4)]
        for s in (-1, 1): sc.box('stone', v(s * 47, 8, Z + 104), (5, 8, 18), rr=1.4); sc.sphere('stonel', v(s * 47, 21, Z + 114), 6)
        bandeira(sc, 0, 351 + (176 if e == 'nevalia' else 120 if e == 'aurora' else 86), -196, g, 28)
        if e == 'nevalia': [sc.ell('snow', v(x, 140, Z + 30 + rnd_), (15, 4, 9)) for x, rnd_ in ((-250, 2), (-200, 4), (-150, 0), (150, 3), (205, 1), (248, 4))]; [sc.ell('snow', v(x, 217, Z + 40), (17, 4, 12)) for x in (-60, -20, 24, 62)]; [sc.ell('snow', v(x, 3, Z + 48), (22, 6, 12)) for x in (-250, -205, -150, 150, 210, 255)]
        if e == 'aurora': rng = np.random.default_rng(3); [[sc.sphere(['leaf', 'leaf2', 'leafl'][int(rng.integers(3))], v(x + rng.uniform(-13, 13) * (1 - k / 34), 4 + k * 2.2, Z + 38 + rng.uniform(-1, 3)), rng.uniform(3, 5)) for k in range(30)] for x in (-236, 160, 246)]
        if e == 'porto': [(sc.torus('gold', v(s * 190, 104, Z + 45), 12, 1.8, M=rx90), sc.cone('gold', v(s * 190, 124, Z + 45), v(s * 190, 82, Z + 45), 1.8), sc.box('gold', v(s * 190, 117, Z + 45), (8, 1.4, 1.4), rr=.4)) for s in (-1, 1)]
    return f
JC = [[x, 72, 90, QT, 1] for x in (-190, -248, -132, 132, 190, 248)] + [[0, 118, 150, GOLD, 1], [0, 36, 150, QT, 0], [-38, 60, 130, FOGO, 1], [38, 60, 130, FOGO, 1]]
for e in EST: m('castelo_' + e, 'castelo', 780, 760, JC, pal=pal_(e), foot=14)(castelo(e))
# ================================================================= MURALHAS (uma cor por cidade)
TOM = {'aurora': '', 'porto': '_areia', 'nevalia': '_gelo'}
for e, t in TOM.items():
    P = pal_(e); g = nome_band(e); neve = e == 'nevalia'
    @m('muralha' + t, 'castelo', 110, 130, pal=P)
    def _(sc, neve=neve):
        sc.box('muro', v(0, 34, -14), (48, 34, 14), rr=1.6); sc.box('stone2', v(0, 5, -14), (48.5, 5, 16.5), rr=1.4); sc.box('stonel', v(0, 69, -14), (48.5, 3, 17), rr=1); ameias(sc, -48, 48, 72, 0, 'stonel', 6, 6, 4, 19.2); sc.box('dark', v(0, 40, .4), (2.2, 9, .8), rr=.8)
        if neve: sc.ell('snow', v(-22, 73, -14), (20, 3.4, 9)); sc.ell('snow', v(20, 73, -12), (14, 3, 8))
    @m('muralha_v' + t, 'castelo', 50, 160, pal=P)
    def _(sc): sc.box('muro', v(0, 34, -48), (14, 34, 48), rr=1.6); sc.box('stonel', v(0, 69, -48), (16.5, 3, 48.5), rr=1); [sc.box('stonel', v(s * 13, 78, -6 - i * 19.2), (4, 6, 6), rr=1) for i in range(5) for s in (-1, 1)]
    @m('torre_muralha' + t, 'castelo', 120, 260, [[0, 92, 90, QT, 1]], pal=P)
    def _(sc, e=e): torre(sc, e, 0, -34, 30, 112, 56, (.82,))
    @m('portao_castelo' + t, 'castelo', 270, 270, [[-48, 58, 120, FOGO, 1], [48, 58, 120, FOGO, 1]], pal=P)
    def _(sc, e=e, g=g):
        for s in (-1, 1): torre(sc, e, s * 82, -30, 30, 122, 58, (.72,)); sc.cone('iron', v(s * 47, 50, 2), v(s * 47, 56, 8), 1.5); fogo(sc, s * 47, 57, 9, .8)
        sc.box('muro', v(0, 108, -26), (54, 16, 16), rr=1.4); sc.cyl('muro', v(0, 92, -26), 44, 17, rr=1, M=rx90, sub=1); sc.box('muro', v(0, 60, -26), (44, 34, 40), sub=1); [sc.box('muro', v(s * 48, 46, -26), (6, 48, 15), rr=1) for s in (-1, 1)]; sc.box('stonel', v(0, 125, -26), (55, 3, 19), rr=1); ameias(sc, -50, 50, 128, -10, 'stonel', 6, 6, 5, 20)
        [sc.cone('iron', v(x, 78, -26), v(x, 104, -26), 1.6) for x in range(-36, 37, 9)]; [sc.pcone('iron', v(x, 78, -26), v(x, 71, -26), 1.7, .2) for x in range(-36, 37, 9)]; sc.box('iron', v(0, 84, -26), (40, 1.2, 1.2), rr=.4); sc.box(g, v(0, 106, -8.6), (11, 16, .9), rr=.4); sc.sphere('gold', v(0, 108, -7.4), 5)
    @m('estandarte' + t, 'castelo', 60, 150, pal=P)
    def _(sc, g=g):
        sc.cyl('stone2', v(0, 4, 0), 9, 4, rr=1.4); sc.cone('timber', v(0, 4, 0), v(0, 116, 0), 2.2, 1.6); sc.sphere('gold', v(0, 119, 0), 3.4); sc.cone('gold', v(-16, 108, 1), v(16, 108, 1), 1.5)
        [sc.box(g, v(x, 74, 2 + sn(x * .3) * .8), (2.2, 32, .8), rr=.4) for x in range(-13, 14, 4)]; [sc.pcone(g, v(s * 7, 43, 2), v(s * 7, 32, 2), 7, .4) for s in (-1, 1)]; sc.cyl('gold', v(0, 80, 3.4), 8, .8, rr=.3, M=rx90); sc.cyl(g, v(0, 80, 4.2), 5.6, .7, rr=.3, M=rx90); sc.box('gold', v(0, 80, 5), (1.2, 7, .5), rr=.2); sc.box('gold', v(0, 82, 5), (5, 1.2, .5), rr=.2)
@m('guarita', 'castelo', 90, 150, [[0, 44, 80, QT, 1]])
def _(sc): sc.box('wood2', v(0, 30, -20), (20, 30, 18), rr=1); sc.box('dark', v(0, 28, -2), (12, 26, 2), rr=2); [sc.box('timber', v(s * 20, 34, -2), (2.6, 34, 2.6), rr=.5) for s in (-1, 1)]; [sc.pcone('cloth_b' if k % 2 else 'cloth_w', v(0, 66 + k * 7, -20), v(0, 74 + k * 7, -20), 32 - k * 6, 26 - k * 6) for k in range(5)]; sc.sphere('gold', v(0, 104, -20), 3); lampiao(sc, 0, 50, -2)
@m('estatua_rei', 'castelo', 110, 170)
def _(sc):
    sc.box('stone2', v(0, 6, -18), (28, 6, 20), rr=2); sc.box('stonel', v(0, 24, -18), (22, 14, 15), rr=1.6); sc.box('gold', v(0, 24, -2), (12, 5, .8), rr=.4); b = 'brass'; y = 38
    [sc.cone(b, v(s * 5, y, -18), v(s * 5, y + 24, -18), 4.4, 5) for s in (-1, 1)]; sc.pcone(b, v(0, y + 6, -19), v(0, y + 50, -19), 14, 8); sc.ell(b, v(0, y + 46, -18), (12, 11, 8)); sc.sphere(b, v(0, y + 66, -17), 7.4); sc.ell(b, v(0, y + 59, -12), (5, 6, 4)); sc.cyl('gold', v(0, y + 72, -17), 7.4, 2, rr=.6); [sc.pcone('gold', v(cs(a) * 6.6, y + 73, -17 + sn(a) * 6.6), v(cs(a) * 7.4, y + 81, -17 + sn(a) * 7.4), 1.8, .2) for a in np.arange(0, 6.2, 1.05)]
    sc.cone(b, v(-11, y + 50, -17), v(-20, y + 34, -8), 4, 3.2); sc.cone(b, v(11, y + 50, -17), v(18, y + 66, -10), 4, 3.2); sc.box('steel', v(-20, y + 10, -4), (2, 26, .9), rr=.4); sc.box('gold', v(-20, y + 34, -4), (7, 1.4, 1.4), rr=.4); sc.cone('gold', v(18, y + 60, -8), v(18, y + 92, -8), 1.6); sc.sphere('gold', v(18, y + 94, -8), 4)
# ================================================================= SALÃO DO TRONO E SALAS DO CASTELO
def prato(sc, x, z, y, rng):
    sc.cyl('steel', v(x, y + .8, z), 5, .7, rr=.3); k = int(rng.integers(5))
    if k == 0: sc.ell('carne', v(x, y + 3.4, z), (4.4, 2.8, 3)); sc.cone('bone', v(x + 3, y + 3.4, z), v(x + 7, y + 4.4, z), 1)
    elif k == 1: [sc.sphere(c, v(x + dx, y + 3, z + dz), 2) for c, dx, dz in (('red', -2, 0), ('leafl', 2, 0), ('yellow', 0, 2))]
    elif k == 2: [sc.ell('pao', v(x + dx, y + 2.8, z), (3, 2, 2)) for dx in (-2.4, 2.4)]
    elif k == 3: sc.ell('yellow', v(x, y + 2.8, z), (4, 2.2, 3.4)); sc.box('yellow', v(x + 2, y + 4, z + 1), (1, 1, 1), sub=0)
    else: sc.ell('leafl', v(x, y + 2, z), (3.6, 1.8, 3)); sc.sphere('red', v(x, y + 3.6, z + .6), 1.5)
def caneca(sc, x, z, y): sc.cyl('gold', v(x, y + 3, z), 2.1, 3, rr=.6); sc.cyl('couro', v(x, y + 6, z), 1.6, .4, rr=.2)
@m('mesa_banquete', 'salao', 190, 110, [[-40, 46, 110, FOGO, 0], [40, 46, 110, FOGO, 0]])
def _(sc):
    rng = np.random.default_rng(5); [sc.box('madr', v(x, 10, z), (4, 10, 4), rr=1) for x in (-68, 0, 68) for z in (-8, -40)]; [sc.box('madr', v(0, 22, -8 - i * 8), (80, 2, 3.7), rr=.6) for i in range(5)]; sc.box('fita', v(0, 23.4, -24), (80.4, 1, 10), rr=.3); [sc.box('gold', v(0, 24, -24 + s * 9), (80.4, .6, .7), rr=.2) for s in (-1, 1)]; [sc.box('fita', v(s * 80, 17, -24), (.9, 7, 10), rr=.3) for s in (-1, 1)]
    [prato(sc, x, z, 24, rng) for x in range(-64, 65, 26) for z in (-10, -39)]; [caneca(sc, x + 10, z, 24) for x in range(-64, 60, 26) for z in (-11, -38)]
    for x in (-40, 40): sc.cyl('gold', v(x, 26, -24), 4, 1.4, rr=.5); sc.cone('gold', v(x, 26, -24), v(x, 38, -24), 1.2); sc.box('gold', v(x, 37, -24), (8, .9, .9), rr=.3); [vela(sc, x + d, -24, 5, 1.5, 38) for d in (-7, 0, 7)]
    sc.ell('steel', v(0, 25.4, -24), (15, 1.6, 9)); sc.ell('carne', v(0, 31, -24), (11, 6, 6)); sc.sphere('carne', v(10, 33, -24), 4.4); sc.sphere('red', v(14.4, 32, -23), 1.8); [sc.sphere('leafl', v(cs(a) * 13, 27, -24 + sn(a) * 7.4), 1.9) for a in np.arange(0, 6.2, .62)]
@m('banco_longo', 'salao', 180, 50)
def _(sc): [sc.box('madr', v(x, 6, -6), (3, 6, 6), rr=.8) for x in (-60, 0, 60)]; sc.box('couro', v(0, 13.4, -6), (76, 1.8, 7), rr=1.4); sc.box('madr', v(0, 11.4, -6), (77, 1.4, 7.6), rr=.5)
def trono_(nome, corpo, est, fn=None, luz=()):
    @m(nome, 'salao', 170, 200, luz)
    def _(sc):
        [sc.box('stonel', v(0, 3 + k * 5, -30 - k * 5), (72 - k * 12, 3, 34 - k * 7), rr=1) for k in range(3)]; [sc.box(est, v(0, 6.4 + k * 5, -29 - k * 5 + 1), (16, .7, 34 - k * 7), rr=.3) for k in range(3)]; y = 16; z = -38
        sc.box(corpo, v(0, y + 10, z), (24, 10, 16), rr=1.6); sc.box(est, v(0, y + 21, z + 2), (18, 3, 15), rr=2); sc.box(corpo, v(0, y + 48, z - 14), (24, 48, 4), rr=2); sc.box(est, v(0, y + 46, z - 9.4), (17, 30, 1.6), rr=2.4)
        for s in (-1, 1): sc.box(corpo, v(s * 23, y + 30, z), (4.4, 4, 17), rr=2); sc.sphere('gold', v(s * 23, y + 32, z + 17), 5.4); sc.cone(corpo, v(s * 24, y, z - 14), v(s * 24, y + 98, z - 14), 4.4, 3.6); sc.sphere('gold', v(s * 24, y + 104, z - 14), 5.4); sc.box(corpo, v(s * 23, y + 14, z + 13), (4, 14, 4), rr=1)
        (fn or (lambda sc, y, z: (sc.cyl('gold', v(0, y + 96, z - 14), 17, 4, rr=1), [(sc.pcone('gold', v(x, y + 98, z - 14), v(x * 1.25, y + 118 - abs(x) * .3, z - 14), 4.4, 1), sc.sphere('g_red' if x % 14 else 'g_cyan', v(x * 1.25, y + 119 - abs(x) * .3, z - 14), 2.6)) for x in (-14, -7, 0, 7, 14)], sc.sphere('g_red', v(0, y + 96, z + 3), 4))))(sc, y, z)
trono_('trono_aurora', 'ouro2', 'fita'); trono_('trono_porto', 'marble', 'teal', lambda sc, y, z: ([sc.pcone('coral' if i % 2 else 'cloth_w', v(0, y + 88, z - 14), v(cs(a) * 30, y + 92 + sn(a) * 32, z - 14), 3, 5.4) for i, a in enumerate(np.linspace(.15, 2.99, 9))], sc.sphere('g_cyan', v(0, y + 92, z - 7), 6)), [[0, 110, 90, FRIO, 0]])
trono_('trono_nevalia', 'gelo', 'cloth_b', lambda sc, y, z: [sc.pcone('gelo2' if i % 2 else 'gelo', v(x, y + 70, z - 14), v(x * 1.35, y + 116 - abs(x) * .7 + (i % 2) * 10, z - 16), 6, .6) for i, x in enumerate(range(-28, 29, 7))], [[0, 90, 120, FRIO, 0]])
@m('armadura', 'salao', 60, 120)
def _(sc):
    sc.box('stone2', v(0, 4, -10), (14, 4, 11), rr=1.4); s_ = 'steel'; [sc.cone(s_, v(s * 5, 8, -10), v(s * 5, 32, -10), 3.6, 4.2) for s in (-1, 1)]; sc.ell(s_, v(0, 48, -10), (11, 14, 8)); sc.box('gold', v(0, 48, -2.4), (1.2, 10, .8), rr=.3); [sc.sphere(s_, v(s * 12, 58, -10), 5.4) for s in (-1, 1)]; [sc.cone(s_, v(s * 14, 56, -10), v(s * 14, 38, -4), 3, 2.6) for s in (-1, 1)]; sc.sphere(s_, v(0, 70, -9), 7.4); sc.box('dark', v(0, 70, -2.4), (5, 1.3, 1), rr=.3); sc.pcone('fita', v(0, 76, -10), v(0, 90, -15), 3, 5)
    sc.cone('timber', v(14, 8, 2), v(14, 84, 2), 1.4); sc.pcone('steel', v(14, 84, 2), v(14, 98, 2), 3.6, .2); sc.box('steel', v(14, 82, 2), (6, 1.4, .8), rr=.3)
@m('lareira_real', 'salao', 150, 150, [[0, 26, 260, FOGO, 0]])
def _(sc):
    sc.box('stone', v(0, 40, -12), (56, 40, 12), rr=2); sc.box('dark', v(0, 26, 0), (34, 26, 6), rr=6); [sc.box('stonel', v(s * 46, 38, 2), (8, 38, 6), rr=1.6) for s in (-1, 1)]; sc.box('stonel', v(0, 80, -6), (62, 5, 18), rr=1.4); sc.pcone('stone', v(0, 84, -14), v(0, 124, -16), 40, 26); sc.cyl('gold', v(0, 66, 3), 8, 1.6, rr=.5, M=rx90); [sc.cone('bark', v(-18, 5 + k * 3, 6 - k * 4), v(18, 7 + k * 3, 4 - k * 4), 3.4) for k in range(2)]; [fogo(sc, x, 8, 7, 1.25) for x in (-13, 0, 13)]; [vela(sc, x, 2, 7, 2, 85) for x in (-44, -34, 38, 48)]; caneca(sc, 0, 2, 85)
@m('estante_real', 'salao', 100, 130)
def _(sc):
    rng = np.random.default_rng(8); sc.box('madn', v(0, 46, -10), (38, 46, 9), rr=1); [sc.box('dark', v(0, 13 + k * 21, -.8), (34, 8.6, 1), rr=.3) for k in range(4)]; sc.box('madr', v(0, 94, -8), (42, 3, 12), rr=1); sc.box('madr', v(0, 3, -8), (41, 3, 12), rr=1)
    for k in range(4):
        x = -32.
        while x < 31:
            w = rng.uniform(1.4, 2.8); h = rng.uniform(5.4, 8)
            if rng.random() > .12: sc.box(['fita', 'blue', 'leafd', 'purple', 'couro', 'gold', 'teal'][int(rng.integers(7))], v(x + w, 5 + k * 21 + h, 0), (w, h, 3), rr=.5)
            x += w * 2 + .3
    [vela(sc, x, -4, 6, 2, 97) for x in (-28, 24)]; sc.sphere('g_cyan', v(0, 104, -6), 5); sc.cyl('gold', v(0, 98, -6), 4, 1.4, rr=.5)
@m('coluna_salao', 'salao', 60, 170)
def _(sc): sc.box('stone2', v(0, 5, -13), (15, 5, 14), rr=1.4); sc.cyl('stonel', v(0, 14, -13), 13, 4, rr=1.6); sc.cyl('stonel', v(0, 66, -13), 9.6, 52, rr=1); [sc.cone('stone', v(cs(a) * 9.4, 18, -13 + sn(a) * 9.4), v(cs(a) * 9.4, 114, -13 + sn(a) * 9.4), 1.4) for a in np.arange(.2, 3.1, .5)]; sc.cyl('gold', v(0, 116, -13), 11, 2, rr=.8); sc.cyl('stonel', v(0, 122, -13), 14, 5, rr=1.6); sc.box('stonel', v(0, 130, -13), (16, 4, 15), rr=1.2); sc.box('fita', v(0, 82, -2.6), (6, 24, .8), rr=.3); sc.pcone('fita', v(0, 58, -2.6), v(0, 50, -2.6), 6, .3); sc.sphere('gold', v(0, 88, -1.6), 3)
@m('cama_real', 'salao', 130, 170)
def _(sc):
    [sc.cone('madn', v(sx * 40, 0, z), v(sx * 40, 92, z), 3) for sx in (-1, 1) for z in (0, -76)]; [sc.sphere('gold', v(sx * 40, 95, z), 4) for sx in (-1, 1) for z in (0, -76)]; sc.box('madn', v(0, 12, -38), (39, 8, 38), rr=1); sc.box('cloth_w', v(0, 23, -38), (36, 5, 36), rr=3); sc.box('fita', v(0, 26, -28), (37, 4.6, 27), rr=3); sc.box('gold', v(0, 30, -52), (37, 1, 2), rr=.5); [sc.ell('cloth_w', v(s * 16, 31, -62), (13, 5, 8)) for s in (-1, 1)]; sc.box('madn', v(0, 44, -76), (39, 26, 3), rr=2); sc.box('fita', v(0, 90, -76), (41, 5, 3), rr=1); [sc.box('fita', v(sx * 41, 88, -38), (2, 6, 39), rr=1) for sx in (-1, 1)]; [sc.box('fita', v(sx * 38, 58, -72), (4, 32, 3), rr=2) for sx in (-1, 1)]
@m('fogao_real', 'salao', 140, 130, [[-20, 18, 150, FOGO, 0]])
def _(sc):
    sc.box('muro', v(0, 18, -18), (50, 18, 16), rr=1.6); sc.box('iron', v(0, 37, -18), (51, 2, 17), rr=.8); [(sc.box('dark', v(x, 16, -2), (12, 11, 2), rr=4), sc.box('g_fire', v(x, 10, -1), (10, 5, 1.4), rr=2)) for x in (-24, 24)]; sc.cyl('iron', v(-24, 46, -18), 12, 8, rr=2); sc.cyl('carne', v(-24, 54, -18), 10, 1, rr=.4); sc.cyl('brass', v(6, 44, -18), 8, 6, rr=1.6); sc.cyl('iron', v(32, 41, -18), 11, 2, rr=.8); [sc.ell('yellow', v(32 + d, 43.6, -18), (3, 1.4, 3)) for d in (-4, 4)]; sc.cone('iron', v(40, 41, -12), v(52, 43, -2), 1.4); sc.pcone('stone', v(0, 74, -26), v(0, 108, -28), 34, 14)
@m('balcao_cozinha', 'salao', 130, 90)
def _(sc):
    sc.box('madr', v(0, 13, -14), (46, 13, 12), rr=1); sc.box('woodl', v(0, 27.4, -14), (49, 2.2, 14), rr=.8); [sc.box('madn', v(x, 14, -1.6), (13, 9, .8), rr=.4) for x in (-30, 0, 30)]; [sc.ell('pao', v(-34 + i * 9, 32, -14), (5, 3.4, 4)) for i in range(3)]; sc.cyl('clay', v(4, 34, -16), 5, 5, rr=1.6); [sc.sphere(c, v(x, 32, z), 3.2) for c, x, z in (('apple', 16, -10), ('leafl', 23, -11), ('orange', 19, -17))]; sc.box('steel', v(36, 30.4, -10), (7, .5, 2), rr=.2); sc.cone('wood2', v(42, 30.4, -10), v(48, 30.4, -10), 1.2); sc.ell('carne', v(36, 32, -19), (7, 3, 4))
@m('mesa_mapa', 'salao', 130, 90, [[36, 40, 90, FOGO, 0]])
def _(sc):
    [sc.box('madn', v(x, 11, z), (3.6, 11, 3.6), rr=.8) for x in (-40, 40) for z in (-4, -36)]; sc.box('madr', v(0, 23, -20), (50, 2, 22), rr=.8); sc.box('canvas', v(-4, 25.4, -20), (38, .6, 16), rr=.3); [sc.ell(c, v(x, 26, z), (r, .4, r * .7)) for c, x, z, r in (('leafl', -20, -22, 11), ('teal', 8, -14, 9), ('stonel', 18, -28, 8))]; [(sc.cyl(c, v(x, 28, z), 1.8, 2, rr=.4), sc.sphere(c, v(x, 31.4, z), 1.8)) for c, x, z in (('red', -22, -20), ('blue', 6, -17), ('red', -8, -30), ('blue', 20, -26))]; vela(sc, 38, -30, 8, 2, 25); sc.box('couro', v(38, 27.6, -12), (7, 2.4, 5), rr=.6)
@m('grade_cela', 'salao', 110, 100)
def _(sc): [sc.cone('iron', v(x, 0, -4), v(x, 62, -4), 1.7) for x in range(-44, 45, 8)]; [sc.box('iron', v(0, y, -4), (48, 1.8, 2), rr=.4) for y in (3, 30, 62)]; sc.box('iron', v(16, 32, -1.6), (4, 5, 1.6), rr=.8); sc.sphere('dark', v(16, 32, .4), 1.2)
@m('tonel', 'salao', 90, 90)
def _(sc): sc.cyl('madr', v(0, 25, -16), 24, 15, rr=3, M=rx90); [sc.torus('iron', v(0, 25, z), 24, 1.4, M=rx90) for z in (-4, -28)]; sc.cyl('woodl', v(0, 25, -.6), 20, .8, rr=.3, M=rx90); sc.cone('brass', v(0, 14, 0), v(0, 14, 6), 1.6); [sc.box('madn', v(s * 17, 4, -16), (5, 5, 16), rr=1) for s in (-1, 1)]
@m('harpa', 'salao', 70, 110)
def _(sc): sc.box('madn', v(0, 3, -6), (16, 3, 8), rr=1); sc.cone('gold', v(-14, 4, -6), v(16, 74, -6), 3, 3); sc.cone('gold', v(17, 74, -6), v(18, 6, -6), 2.4); [sc.cone('gold', v(-14 + 30 * a - 6 * sn(a * 3.1), 4 + 70 * a, -6), v(-14 + 30 * (a + .1) - 6 * sn((a + .1) * 3.1), 4 + 70 * (a + .1), -6), 2.6) for a in np.arange(0, .95, .1)]; [sc.cone('bone', v(-10 + i * 3.8, 6 + 0 * i, -6), v(-10 + i * 3.8, 12 + i * 8.2, -6), .4) for i in range(7)]
@m('quadro_rei', 'salao', 70, 90, somb=False)
def _(sc): sc.box('gold', v(0, 36, 0), (24, 31, 2.4), rr=1); sc.box('madn', v(0, 36, 1.6), (19, 26, 1.4), rr=.4); sc.pcone('fita', v(0, 12, 2.4), v(0, 34, 2.4), 13, 7); sc.ell('plaster', v(0, 42, 3), (6.4, 8, 1.6)); sc.ell('cloth_w', v(0, 35.4, 3.8), (5, 6, 1.4)); sc.box('gold', v(0, 52, 3.4), (7, 2.4, 1), rr=.4); [sc.pcone('gold', v(x, 53, 3.4), v(x, 59, 3.4), 1.8, .2) for x in (-5, 0, 5)]
@m('vitral', 'salao', 70, 120, [[0, 50, 130, [200, 190, 255], 0]], somb=False)
def _(sc):
    sc.box('stonel', v(0, 42, 0), (23, 42, 2), rr=1.4); sc.cyl('stonel', v(0, 82, 0), 23, 2, rr=1, M=rx90); C = ['g_red', 'g_cyan', 'g_gold', 'g_purple', 'g_green']; k = 0
    for j in range(8):
        for i in range(4): x = -13.5 + i * 9; y = 9 + j * 10; (sc.box(C[(i * 2 + j * 3) % 5], v(x, y, 1.8), (4, 4.5, .8), rr=.3) if abs(x) < 12 or j < 7 else None)
    sc.cyl('g_gold', v(0, 88, 1.8), 8, .8, rr=.3, M=rx90); [sc.cone('dark', v(cs(a) * 8, 88 + sn(a) * 8, 2.4), v(cs(a) * 18, 88 + sn(a) * 14, 2.4), .7) for a in (.2, 1.1, 2., 2.9)]
@m('escada_porao', 'salao', 110, 90, somb=False, foot=16)
def _(sc): sc.box('stone2', v(0, 3, -28), (42, 3, 28), rr=1); sc.box('dark', v(0, 5.6, -28), (34, 1, 22), rr=.4); [sc.box('stonel', v(0, 6.6 - k * .1, -10 - k * 7), (33 - k * 1.6, .9, 2.8 - k * .2), rr=.3) for k in range(5)]; [sc.box('iron', v(s * 40, 14, -28), (1.2, 1.2, 27), rr=.3) for s in (-1, 1)]; [sc.cone('iron', v(s * 40, 4, z), v(s * 40, 16, z), 1.4) for s in (-1, 1) for z in (-2, -28, -54)]
# ================================================================= RUÍNAS ARCANAS
RX = [190, 120, 255]
def runas(sc, x, y, z, n, rng, g='g_vio', dy=9):
    for i in range(n): yy = y + i * dy; k = int(rng.integers(4)); sc.box(g, v(x, yy, z), (.8, 3, .5), rr=.2); (sc.box(g, v(x + 1.8, yy + 1.4, z), (2, .7, .5), rr=.2, M=rot_z(.5 * (k - 1.5))), sc.box(g, v(x - 1.4 * (k % 2), yy - 1.6, z), (2, .7, .5), rr=.2, M=rot_z(-.6)))
def cristais(sc, x, z, s, rng, n=5, y=0):
    for i in range(n): a = rng.uniform(-.55, .55); h = s * rng.uniform(.5, 1.); sc.pcone('g_vio' if i % 3 else 'g_vio2', v(x + (i - n / 2) * s * .16, y, z + rng.uniform(-3, 3)), v(x + (i - n / 2) * s * .16 + sn(a) * h, y + cs(a) * h, z), s * .13, .4)
@m('portal_rachado', 'ruinas', 230, 250, [[0, 78, 300, RX, 0]])
def _(sc):
    rng = np.random.default_rng(3); [sc.box('arc2', v(0, 3 + k * 5, -26), (86 - k * 10, 3.4, 34 - k * 6), rr=1.4) for k in range(3)]; n = 13
    for i in range(n):
        a = math.pi * i / (n - 1); p = v(cs(a) * 58, 74 + sn(a) * 66, -26) if True else 0
        if i in (3, 4): p = p + v(8, 10, 4)
        sc.box('arc' if i % 2 else 'arcl', p, (11, 10.5, 11), rr=2, M=rot_z(a + rng.uniform(-.12, .12)))
    for s in (-1, 1): [sc.box('arc' if k % 2 else 'arcl', v(s * 58 + rng.uniform(-2, 2), 24 + k * 19, -26), (13, 9.4, 12), rr=2, M=rot_y(rng.uniform(-.1, .1))) for k in range(3)]; runas(sc, s * 58, 22, -13, 6, rng, dy=10)
    sc.cyl('g_vio', v(0, 74, -28), 46, 1.4, rr=.5, M=rx90); sc.box('g_vio', v(0, 45, -28), (46, 30, 1.4), rr=.5); [sc.torus('g_vio2', v(0, 72, -26), 38 - i * 10, 1.5, M=rx90 @ rot_z(.2)) for i in range(4)]; sc.sphere('g_vio2', v(0, 72, -25), 6)
    cristais(sc, -84, -4, 34, rng); cristais(sc, 84, -8, 26, rng, 4); [sc.box('arc', v(x, 7, z), (8, 6, 7), rr=2, M=rot_y(x) @ rot_z(.4)) for x, z in ((40, 6), (-46, 8), (66, 10))]
@m('arco_ruina', 'ruinas', 180, 170)
def _(sc):
    rng = np.random.default_rng(6); [sc.box('arc' if k % 2 else 'arcl', v(-52 + rng.uniform(-1.6, 1.6), 9 + k * 17, -16), (13, 8.4, 13), rr=2) for k in range(6)]; [sc.box('arc' if k % 2 else 'arcl', v(52 + rng.uniform(-1.6, 1.6), 9 + k * 17, -16), (13, 8.4, 13), rr=2) for k in range(4)]
    for i in range(7): a = math.pi - .2 - i * .28; sc.box('arcl' if i % 2 else 'arc', v(cs(a) * 50, 100 + sn(a) * 34, -16), (9, 9, 12), rr=2, M=rot_z(a))
    [sc.box('arc', v(x, 6, z), (9, 6, 7), rr=2, M=rot_y(x * .1)) for x, z in ((20, 2), (34, 8), (4, 9))]; [sc.sphere('moss', v(-52 + rng.uniform(-13, 13), rng.uniform(60, 108), -4), rng.uniform(2, 4)) for _ in range(14)]; runas(sc, -52, 16, -2.4, 5, rng)
@m('muro_ruina', 'ruinas', 150, 110)
def _(sc):
    rng = np.random.default_rng(4); hs = [4, 4, 3, 2, 3, 1, 2]
    for i, h in enumerate(hs): [sc.box('arc' if (i + k) % 2 else 'arcl', v(-54 + i * 18 + (k % 2) * 5 + rng.uniform(-1, 1), 8 + k * 14.4, -12), (9.4, 7, 10), rr=1.8) for k in range(h)]
    [sc.box('arc2', v(x, 4, 6), (6, 4, 5), rr=1.6, M=rot_y(x)) for x in (30, 48, -10)]; runas(sc, -46, 18, -1.4, 3, rng); [sc.sphere('moss', v(rng.uniform(-56, 20), rng.uniform(4, 40), -1), rng.uniform(1.8, 3.6)) for _ in range(12)]
@m('torre_ruina', 'ruinas', 170, 260, [[0, 96, 150, RX, 0]])
def _(sc):
    rng = np.random.default_rng(9); sc.cyl('arc', v(0, 66, -44), 46, 66, rr=3); sc.cyl('arc2', v(0, 7, -44), 52, 7, rr=2); sc.cyl('arcl', v(0, 78, -44), 48, 2.4, rr=1); n = 14
    for i in range(n):
        a = i * 2 * math.pi / n; h = max(0, 3.4 + 2.6 * cs(a - 2.4)); [sc.box('arcl' if (i + k) % 2 else 'arc', v(cs(a) * 41, 139 + k * 14, -44 + sn(a) * 41), (9.6, 7.2, 7), rr=2, M=rot_y(-a + math.pi / 2)) for k in range(int(h))]
    sc.box('arcl', v(0, 24, 0), (19, 26, 5), rr=6); sc.box('dark', v(0, 22, 3), (13, 22, 3), rr=5); sc.box('g_vio', v(0, 96, 1.4), (6, 13, 2), rr=3); sc.box('arc2', v(0, 96, 3), (1, 13, 1), rr=.3); cristais(sc, 0, -44, 60, rng, 6, 128); runas(sc, -28, 30, -7, 5, rng); runas(sc, 28, 30, -7, 5, rng); [sc.box('arc', v(x, 6, z), (9, 6, 8), rr=2, M=rot_y(x)) for x, z in ((52, 4), (-56, 0), (40, 12))]
@m('coluna_arcana', 'ruinas', 60, 160, [[0, 70, 110, RX, 0]])
def _(sc): rng = np.random.default_rng(2); sc.box('arc2', v(0, 5, -14), (17, 5, 15), rr=1.6); [sc.cyl('arcl' if k % 2 else 'arc', v(rng.uniform(-1, 1), 19 + k * 18, -14), 11.4, 9, rr=1.6) for k in range(5)]; sc.box('arcl', v(0, 105, -14), (16, 5, 15), rr=1.6); sc.sphere('g_vio2', v(0, 122, -14), 7); [sc.pcone('arcl', v(cs(a) * 11, 108, -14 + sn(a) * 11), v(cs(a) * 12, 126, -14 + sn(a) * 12), 3, .6) for a in (.5, 2.6, 3.7, 5.7)]; runas(sc, 0, 18, -2.2, 8, rng, dy=10.4)
@m('coluna_arcana_q', 'ruinas', 90, 110)
def _(sc): rng = np.random.default_rng(7); sc.box('arc2', v(-14, 5, -14), (17, 5, 15), rr=1.6); [sc.cyl('arcl' if k % 2 else 'arc', v(-14, 19 + k * 17, -14), 11.4, 8.6, rr=2, M=rot_z(.05 * k)) for k in range(3)]; sc.pcone('arc', v(-14, 60, -14), v(-19, 74, -14), 11, 5); sc.cyl('arc', v(24, 11, 0), 11, 15, rr=2, M=rot_z(1.4)); runas(sc, -14, 18, -2.2, 4, rng, dy=10); sc.box('arcl', v(34, 5, -18), (8, 5, 7), rr=2)
@m('cristal_gigante', 'ruinas', 130, 190, [[0, 70, 240, RX, 0]])
def _(sc): rng = np.random.default_rng(5); [sc.ell('arc2', v(x, 4, z), (r, 9, r * .7)) for x, z, r in ((0, -20, 40), (-28, -8, 18), (28, -10, 20))]; [(sc.cone('g_vio' if i % 2 else 'g_vio2', v(x, 0, z), v(x + dx * .8, h * .75, z), r), sc.pcone('g_vio' if i % 2 else 'g_vio2', v(x + dx * .8, h * .75, z), v(x + dx, h, z), r, .4)) for i, (x, z, dx, h, r) in enumerate(((-4, -22, -4, 138, 14), (-22, -16, -22, 84, 9), (20, -18, 18, 96, 10), (8, -6, 8, 56, 7), (-34, -8, -14, 44, 6), (34, -8, 16, 50, 6)))]
@m('estatua_sombria', 'ruinas', 130, 230, [[0, 128, 90, RX, 0], [0, 74, 110, RX, 0]])
def _(sc):
    rng = np.random.default_rng(1); sc.box('arc2', v(0, 8, -26), (40, 8, 28), rr=2); sc.box('arcl', v(0, 19, -26), (34, 4, 23), rr=1.4); runas(sc, -20, 8, 2.6, 1, rng); runas(sc, 0, 8, 2.6, 1, rng); runas(sc, 20, 8, 2.6, 1, rng)
    sc.pcone('arc', v(0, 22, -28), v(0, 104, -28), 31, 19); [sc.cone('arc2', v(x, 24, -28 + 27), v(x * .5, 96, -28 + 15), 2) for x in (-20, -10, 0, 10, 20)]; sc.ell('arc', v(0, 104, -28), (28, 17, 19)); sc.ell('arc', v(0, 130, -27), (17, 21, 17)); sc.ell('dark', v(0, 127, -14), (10.4, 13, 7)); [sc.sphere('g_vio2', v(s * 4, 129, -7), 1.8) for s in (-1, 1)]; [sc.cone('arc', v(s * 24, 102, -26), v(s * 13, 76, -4), 9, 6) for s in (-1, 1)]; sc.sphere('g_vio', v(0, 78, 2), 9); [sc.ell('arcl', v(s * 9, 73, 0), (5, 6, 5)) for s in (-1, 1)]
@m('pedestal_livro', 'ruinas', 80, 120, [[0, 62, 150, RX, 0]])
def _(sc): rng = np.random.default_rng(1); sc.box('arc2', v(0, 4, -12), (18, 4, 14), rr=1.4); sc.pcone('arcl', v(0, 7, -12), v(0, 34, -12), 11, 7); sc.box('arc', v(0, 38, -11), (18, 3.6, 12), rr=1.2, M=rot_x(.3)); [sc.box('couro' if 0 else 'arc2', v(s * 8.4, 60, -10), (8.4, 1.1, 10), rr=.4, M=rot_z(s * .22) @ rot_x(.6)) for s in (-1, 1)]; [sc.box('bone', v(s * 8, 62, -9.4), (7.6, 1.2, 9), rr=.6, M=rot_z(s * .22) @ rot_x(.6)) for s in (-1, 1)]; [sc.box('g_vio', v(s * 8, 63.4 + k * 3 * .5, -4 - k * 3.4), (5, .4, .7), rr=.1, M=rot_z(s * .22)) for s in (-1, 1) for k in range(4)]; [sc.sphere('g_vio2', v(cs(a) * 24, 58 + sn(a * 2) * 12, -12 + sn(a) * 14), 1.7) for a in np.arange(0, 6.2, .8)]
@m('arvore_morta', 'ruinas', 170, 190)
def _(sc):
    rng = np.random.default_rng(12)
    def galho(p, d, L, r, k):
        q = p + d * L; sc.cone('madn', p, q, r, r * .66)
        if k: [galho(q, norm_(d + v(rng.uniform(-.8, .8), rng.uniform(-.1, .5), rng.uniform(-.4, .4))), L * rng.uniform(.62, .8), r * .62, k - 1) for _ in range(2 if k > 1 else 3)]
    norm_ = lambda a: a / np.linalg.norm(a); [sc.cone('madn', v(0, 8, -14), v(cs(a) * 26, -1, -14 + sn(a) * 16), 6, 2) for a in np.arange(.2, 6.2, 1.1)]; galho(v(0, 0, -14), norm_(v(.08, 1, 0)), 48, 10, 4)
@m('altar_arcano', 'ruinas', 170, 110, [[0, 40, 200, RX, 0]])
def _(sc): rng = np.random.default_rng(8); sc.box('arc2', v(0, 4, -24), (68, 4, 28), rr=1.6); sc.box('arc', v(0, 18, -24), (52, 11, 19), rr=2); sc.box('arcl', v(0, 31, -24), (60, 4, 24), rr=1.4); [runas(sc, x, 18, -4.6, 1, rng) for x in (-38, -19, 0, 19, 38)]; [vela(sc, x, -30, 9, 2.4, 35) for x in (-50, -42, 42, 50)]; sc.sphere('g_vio2', v(0, 50, -24), 9); sc.torus('gold', v(0, 50, -24), 15, 1.2, M=rot_x(.5) @ rot_z(.3)); sc.torus('gold', v(0, 50, -24), 19, 1, M=rot_x(-.4) @ rot_z(-.5)); sc.ell('osso', v(-26, 39, -18), (6, 5.4, 6)); [sc.sphere('dark', v(-26 + s * 2.4, 39, -12.6), 1.5) for s in (-1, 1)]
@m('braseiro_roxo', 'ruinas', 60, 100, [[0, 52, 170, RX, 0]])
def _(sc): [sc.cone('iron', v(cs(a) * 13, 0, -10 + sn(a) * 11), v(cs(a) * 7, 36, -10 + sn(a) * 6), 1.7) for a in (.5, 2.6, 4.7)]; sc.pcone('iron', v(0, 32, -10), v(0, 44, -10), 7, 15); sc.torus('arcl', v(0, 44, -10), 15, 1.8); [sc.pcone('g_vio' if i else 'g_vio2', v(x, 42, -10 + (0 if i else 5)), v(x * .6, 42 + h, -10), r, .4) for i, (x, h, r) in enumerate(((0, 17, 5), (0, 30, 9), (-8, 20, 6), (8, 21, 6)))]
@m('tumulo_arcano', 'ruinas', 130, 90)
def _(sc): rng = np.random.default_rng(3); sc.box('arc2', v(0, 5, -22), (44, 5, 24), rr=1.4); sc.box('arc', v(0, 17, -22), (37, 10, 18), rr=1.6); sc.box('arcl', v(6, 30, -20), (40, 4, 20), rr=1.6, M=rot_y(.12)); sc.box('dark', v(-30, 26.6, -22), (6, 1, 14), rr=.4); [runas(sc, x, 17, -3.6, 1, rng) for x in (-22, 0, 22)]
@m('corvo', 'ruinas', 50, 60)
def _(sc): sc.cone('madn', v(0, 0, 0), v(1, 20, 0), 3.4, 2.6); sc.ell('black', v(0, 27, 0), (5, 6.6, 7), M=rot_x(.5)); sc.sphere('black', v(2, 34, 5), 4); sc.pcone('iron', v(4, 34, 8), v(8, 33, 13), 1.7, .2); sc.pcone('black', v(-1, 24, -5), v(-3, 17, -15), 3.6, 1.4); sc.sphere('g_red', v(4.6, 35.4, 7.4), .9)
@m('gaiola_alma', 'ruinas', 70, 130, [[0, 62, 120, FRIO, 0]])
def _(sc): sc.cone('iron', v(-22, 0, -8), v(-22, 104, -8), 2.4); sc.cone('iron', v(-22, 104, -8), v(4, 108, -8), 2); sc.cone('iron', v(2, 108, -8), v(2, 84, -8), .8); sc.cyl('iron', v(2, 46, -8), 14, 1.6, rr=.5); [sc.cone('iron', v(2 + cs(a) * 13, 46, -8 + sn(a) * 13), v(2 + cs(a) * 13, 74, -8 + sn(a) * 13), 1) for a in np.arange(0, 6.2, .7)]; sc.pcone('iron', v(2, 74, -8), v(2, 86, -8), 14.6, 2); sc.ell('g_cyan', v(2, 60, -8), (6, 9, 6)); sc.pcone('g_cyan', v(2, 54, -8), v(6, 48, -8), 4, .5)
@m('pedra_viagem', 'ruinas', 90, 130, [[0, 60, 170, FRIO, 0]])
def _(sc): rng = np.random.default_rng(4); [sc.box('stonel', v(0, 3 + k * 4, -18), (34 - k * 8, 3, 22 - k * 5), rr=1.4) for k in range(2)]; sc.box('stone', v(0, 44, -18), (13, 36, 7), rr=4); sc.pcone('stone', v(0, 76, -18), v(0, 92, -18), 12, 4); runas(sc, 0, 26, -10.6, 5, rng, 'g_cyan', 10); [sc.torus('g_cyan', v(0, y, -18), 22, .9) for y in (22, 66)]; [sc.sphere('g_cyan', v(cs(a) * 22, 44 + sn(a * 3) * 14, -18 + sn(a) * 18), 1.8) for a in np.arange(.4, 6.2, 1.2)]
# ================================================================= PORTO E NEVE
@m('farol', 'porto', 170, 400, [[0, 252, 420, [255, 236, 170], 1], [0, 90, 60, QT, 1]])
def _(sc):
    sc.cyl('stone2', v(0, 8, -46), 52, 8, rr=2); n = 8
    for i in range(n): r0 = 40 - i * 2; sc.pcone('cloth_r' if i % 2 else 'cloth_w', v(0, 14 + i * 25, -46), v(0, 39.6 + i * 25, -46), r0, r0 - 2)
    sc.cyl('stonel', v(0, 217, -46), 34, 4, rr=1.4); [sc.cone('iron', v(cs(a) * 31, 220, -46 + sn(a) * 31), v(cs(a) * 31, 234, -46 + sn(a) * 31), 1) for a in np.arange(0, 6.2, .52)]; sc.torus('iron', v(0, 234, -46), 31, 1.2); sc.cyl('g_gold', v(0, 242, -46), 16, 20, rr=2); [sc.cone('iron', v(cs(a) * 17, 222, -46 + sn(a) * 17), v(cs(a) * 17, 264, -46 + sn(a) * 17), 1.4) for a in np.arange(.2, 6.2, .78)]; cone_t(sc, 0, -46, 262, 24, 34, 'cloth_r'); porta(sc, 0, -6, 11, 32, 2); [janela(sc, 0, y, -9 + (90 - y) * .07, 10, 14, False, False, None) for y in (92, 152)]
@m('veleiro', 'porto', 300, 330, somb=False, foot=20)
def _(sc):
    for i in range(6): y = 6 + i * 7; k = (i + 3) / 8; sc.ell('madr' if i % 2 else 'wood', v(0, y, -34), (92 + i * 8, 7, 20 + i * 2.6)); 
    sc.box('madr', v(0, 40, -34), (150, 60, 60), sub=1) if False else None; sc.box('woodl', v(0, 46, -34), (110, 2, 26), rr=1); [sc.torus('gold', v(0, 47, -34), 1, .5)]
    sc.box('madr', v(96, 58, -34), (26, 13, 24), rr=2); sc.box('wood', v(96, 72, -34), (28, 2, 26), rr=1); [sc.box('g_win', v(x, 57, -9.4), (5, 5, 1), rr=.6) for x in (84, 100)]; sc.cone('madr', v(-120, 48, -34), v(-146, 70, -34), 5, 2); [sc.cone('timber', v(x, 44, -34), v(x, h, -34), 3.4, 2) for x, h in ((-44, 236), (38, 262))]
    for x, y, w, h in ((-44, 92, 40, 30), (-44, 160, 34, 28), (-44, 214, 24, 18), (38, 98, 46, 34), (38, 174, 38, 32), (38, 236, 26, 20)):
        [sc.box('cloth_w' if (k // 2) % 2 else 'canvas', v(x - w + w / 5 * (k + .5) , y, -26 + 7 * sn((k + .5) / 10 * math.pi)), (w / 9, h, 1.1), rr=.6) for k in range(10)]; sc.cone('timber', v(x - w, y + h, -30), v(x + w, y + h, -30), 2)
    [sc.box('cloth_r', v(38 + 6 + i * 5, 260 - i, -34), (2.8, 5 - i * .8, .6), rr=.3) for i in range(4)]; [cx_corda(sc, (-140, 66, -34), (-44, 232, -34), 8, 0), cx_corda(sc, (120, 74, -34), (38, 256, -34), 8, 0)]; [sc.sphere('gold', v(-110 + i * 26, 38, -5 - abs(i - 4) * 1.2), 2.6) for i in range(8)]
@m('coreto', 'porto', 180, 190, [[0, 66, 160, QT, 1]])
def _(sc):
    sc.cyl('stonel', v(0, 5, -52), 58, 5, rr=1.6); sc.cyl('woodl', v(0, 11, -52), 54, 1.6, rr=.6); q = [(cs(a), sn(a)) for a in np.arange(math.pi / 8, 6.4, math.pi / 4)][:8]; [sc.cone('white', v(c * 49, 12, -52 + s * 49), v(c * 49, 78, -52 + s * 49), 2.4) for c, s in q]; [sc.cone('white', v(c * 49, 26, -52 + s * 49), v(q[(i + 1) % 8][0] * 49, 26, -52 + q[(i + 1) % 8][1] * 49), 1.4) for i, (c, s) in enumerate(q) if i not in (1,)]; cone_t(sc, 0, -52, 78, 60, 44, 'teal'); [sc.sphere('g_win', v(c * 49, 72, -52 + s * 49), 2.6) for c, s in q]
@m('iglu', 'neve', 130, 100, [[0, 18, 90, QT, 1]])
def _(sc): sc.ell('gelo2', v(0, 2, -44), (46, 44, 42)); [sc.torus('gelo', v(0, y, -44), 46 * math.sqrt(max(0, 1 - (y / 46) ** 2)) + .1, .6) for y in (10, 21, 32)]; sc.cyl('gelo2', v(0, 8, -6), 18, 12, rr=2, M=rx90); sc.cyl('dark', v(0, 6, 5), 12, 2, rr=1, M=rx90); sc.sphere('g_win', v(0, 6, 5), 4); sc.box('snow', v(0, -30, -44), (70, 30, 60), sub=1); sc.ell('snow', v(0, 1, -40), (54, 4, 44))
@m('boneco_neve', 'neve', 60, 90)
def _(sc): sc.sphere('snow', v(0, 13, -10), 15); sc.sphere('snow', v(0, 33, -10), 11); sc.sphere('snow', v(0, 49, -10), 8); sc.pcone('orange', v(0, 49, -3), v(3, 48, 6), 1.8, .3); [sc.sphere('black', v(s * 3, 52, -3), 1.2) for s in (-1, 1)]; [sc.sphere('black', v(0, y, 1 - abs(y - 32) * .2), 1.3) for y in (28, 35)]; sc.torus('cloth_r', v(0, 42, -10), 7.6, 2.2); sc.cyl('black', v(0, 57, -10), 9, 1, rr=.4); sc.cyl('black', v(0, 63, -10), 6, 6, rr=.6); [sc.cone('bark', v(s * 9, 34, -10), v(s * 23, 42, -8), 1.2, .8) for s in (-1, 1)]
@m('estatua_urso', 'neve', 120, 170)
def _(sc): sc.box('stone2', v(0, 7, -24), (36, 7, 26), rr=2); g = 'gelo2'; y = 14; [sc.cone(g, v(s * 13, y, -24), v(s * 11, y + 26, -24), 9, 10) for s in (-1, 1)]; sc.ell(g, v(0, y + 48, -26), (24, 32, 19)); sc.ell(g, v(0, y + 88, -20), (15, 14, 14)); sc.ell(g, v(0, y + 84, -7), (7, 6, 8)); sc.sphere('black', v(0, y + 87, 0), 2.2); [sc.sphere(g, v(s * 11, y + 100, -22), 5) for s in (-1, 1)]; [sc.sphere('g_cyan', v(s * 6, y + 92, -8), 1.7) for s in (-1, 1)]; [sc.cone(g, v(s * 20, y + 64, -22), v(s * 28, y + 82, -4), 9, 7) for s in (-1, 1)]; [sc.pcone('white', v(s * 28 + d, y + 86, 0), v(s * 28 + d * 1.6, y + 92, 5), 1.5, .2) for s in (-1, 1) for d in (-4, 0, 4)]
@m('trigo', 'campo', 110, 80, somb=False)
def _(sc): rng = np.random.default_rng(5); [(lambda x, z, h: (sc.cone('hay', v(x, 0, z), v(x + rng.uniform(-2, 2), h, z), .7), sc.ell('ouro2' if i % 3 else 'hay', v(x + 1, h + 3, z), (1.6, 4.4, 1.6))))(-46 + (i % 16) * 6.1 + rng.uniform(-1.6, 1.6), -2 - (i // 16) * 7.4, rng.uniform(17, 24)) for i in range(96)]
@m('aboboras', 'campo', 110, 60)
def _(sc): rng = np.random.default_rng(2); [(sc.ell('orange', v(x, r * .8, z), (r, r * .82, r * .9)), [sc.ell('orange', v(x + cs(a) * r * .4, r * .8, z + sn(a) * r * .4), (r * .55, r * .84, r * .55)) for a in np.arange(0, 6.2, 1.05)], sc.cone('leafd', v(x, r * 1.5, z), v(x + 2, r * 1.5 + 5, z), 1.2)) for x, z, r in ((-32, -8, 11), (-6, -4, 9), (20, -10, 12), (38, -2, 8))]; [sc.ell('leaf', v(rng.uniform(-44, 44), 3, rng.uniform(-16, 2)), (6, 2, 5)) for _ in range(12)]
@chao('ch_circulo_arcano', 330, 300)
def _(x, y):
    y = y / .9; r = np.hypot(x, y); an = np.arctan2(y, x); L = lambda d, w: np.exp(-(d / w) ** 2); a = L(r - 150, 1.6) + L(r - 138, 1.) + L(r - 96, 1.4) + L(r - 40, 1.2) + L(r - 34, .8)
    for k in range(2):
        for i in range(3): q = an - k * math.pi / 3 - i * 2 * math.pi / 3; d = r * np.cos(q) - 48; a = a + L(d, 1.1) * (r < 97)
    s = np.floor((an + math.pi) / (2 * math.pi) * 24); u = ((an + math.pi) / (2 * math.pi) * 24) % 1 - .5; h1 = (s * 7 % 5) / 5; a = a + ((r > 108) & (r < 128) & (np.abs(u - .12 * np.sin(r * .5 + s)) < .035 + .03 * h1)) * .8 + ((np.abs(r - 112 - h1 * 12) < 1.1) & (np.abs(u) < .2)) * .8
    b = np.exp(-((r - 96) / 46) ** 2) * .20; q = (.72 + .4 * fbm(x * .04, y * .04, 0, 4)); al = np.clip(a * q, 0, 1); return rgba(mix2(hexc('#8a4ae0'), hexc('#e6ccff'), al), np.clip(al * .92 + b, 0, 1) * (1 - sm(r, 152, 158)))
@chao('ch_tapete_trono', 100, 330)
def _(x, y): return tapete(x, y, 44, 160, '#a8242e', '#6a1018', '#f0cc78')
@chao('ch_cascalho_roxo', 130, 90)
def _(x, y): r = np.hypot(x / 58, y / 38) + (fbm(x * .06, y * .08, 0, 3) - .5) * .8; return rgba(mix2(hexc('#2a2238'), hexc('#5a4680'), sm(fbm(x * .09, y * .09, 0, 7), .4, .75)), (1 - sm(r, .5, 1.)) * .75)
if __name__ == '__main__':
    src = open(N.__file__).read().split("if __name__ == '__main__':")[1].replace('extra2', 'extra3'); src = '\n'.join(l[4:] if l.startswith('    ') else l for l in src.split('\n')); CAS, CH, META = N.CAS, N.CH, {}; exec(src)
