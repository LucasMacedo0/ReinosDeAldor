"""Objetos extras (v9): fantoche de treino, móveis de interior, mesas do cassino, mina e o castelo da tela de entrada.
Arte original de Reinos de Aldor. Saída: assets/extra.png + assets/extra.json (rects {nome: [x, y, w, h]})."""
import math, json, sys, os, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from props3d import render_prop, box_planks, barrel, chest, flame, boulder, crystal, pot, v, nrm, R
from core import rot_x, rot_y, rot_z

EX = {'cobre': ('#c8743a', .7, 0), 'prata': ('#dfe4ec', .9, 0), 'mitril': ('#6ad8f0', .8, 0), 'adam': ('#b45ae0', .8, 0), 'carvao': ('#26222a', .2, .1),
      'felt': ('#2a7a4a', 0, .06), 'felt2': ('#1f5e38', 0, .06), 'ivory': ('#f4ecd8', 0, 0), 'rug': ('#9a2e2e', 0, .1), 'rug2': ('#d8a848', 0, .08), 'rug3': ('#3a3a7a', 0, .1),
      'book1': ('#8a2a2a', 0, .05), 'book2': ('#2a4a8a', 0, .05), 'book3': ('#2a6a3a', 0, .05), 'book4': ('#8a6a2a', 0, .05), 'sack': ('#c8a878', 0, .14),
      'slate': ('#4a4e62', 0, .1), 'slate2': ('#3a3e52', 0, .1), 'castw': ('#7a7890', 0, .1), 'castw2': ('#5e5c74', 0, .1), 'castr': ('#3a4a7a', 0, .06), 'castr2': ('#2e3c66', 0, .06),
      'red2': ('#a82020', .2, 0), 'blk': ('#202024', .2, 0)}
CAT = {}
def C(name, fn, W, H): CAT[name] = (fn, W, H)

# ---------------------------------------------------------------- fantoche de treino
def fantoche(sc):
    sc.box('wood2', v(0, 2, -6), (12, 2, 10), rr=1)
    sc.cone('wood2', v(0, 2, -6), v(0, 66, -6), 2.6, 2.2)
    sc.ell('hay', v(0, 34, -6), (11, 15, 9), k=2)
    sc.cone('wood2', v(-22, 42, -6), v(22, 42, -6), 1.8, 1.8)
    for s_ in (-1, 1): sc.ell('hay', v(s_ * 17, 42, -6), (6, 3.4, 3.4))
    sc.sphere('sack', v(0, 58, -6), 8.4)
    sc.ell('dark', v(-3, 59, 1.6), (1.2, 1.4, .6)); sc.ell('dark', v(3, 59, 1.6), (1.2, 1.4, .6)); sc.box('dark', v(0, 54, 1.4), (3, .5, .5), rr=.2)
    for y in (22, 44): sc.torus('rope', v(0, y, -6), 10 if y == 22 else 9, 1.0)
    sc.torus('rope', v(0, 51, -6), 4, 1.0)
    sc.cyl('red2', v(0, 34, 2.6), 6, .5, rr=.2, M=rot_x(R(90))); sc.cyl('ivory', v(0, 34, 2.9), 4, .5, rr=.2, M=rot_x(R(90))); sc.cyl('red2', v(0, 34, 3.2), 2, .5, rr=.2, M=rot_x(R(90)))
C('fantoche', fantoche, 52, 82)

# ---------------------------------------------------------------- interior
def cama(sc):
    for x in (-34, 34):
        for z in (-30, -4): sc.box('wood2', v(x, 8, z), (2.4, 8, 2.4), rr=.6)
    sc.box('wood2', v(-35, 24, -17), (2.2, 16, 14), rr=1); sc.box('wood2', v(35, 17, -17), (2.2, 9, 14), rr=1)
    sc.box('wood', v(0, 13, -17), (34, 3, 14), rr=1)
    sc.box('cloth_w', v(0, 18, -17), (33, 3, 13.4), rr=2.4)
    sc.box('cloth_b', v(8, 20.4, -17), (25, 2.8, 14), rr=2.4); sc.box('cloth_w', v(-16.6, 23.2, -17), (1.4, .8, 14.2), rr=.6)
    for z in (-24, -10): sc.ell('cloth_w', v(-26, 23.6, z), (6, 3.4, 6))
def mesa(sc):
    for x in (-20, 20):
        for z in (-26, -6): sc.box('wood2', v(x, 9, z), (2, 9, 2), rr=.5)
    box_planks(sc, v(0, 19.5, -16), (24, 1.6, 13), 'wood', 'woodl', 0, 4)
    sc.cyl('brass', v(-8, 22, -14), 3, 1.4, rr=.4); sc.cyl('cloth_w', v(-8, 25, -14), 1.2, 3, rr=.4); flame(sc, v(-8, 28, -14), .3)
    sc.cyl('clay', v(8, 23, -18), 5, 2, rr=.8); sc.sphere('apple', v(7, 26, -18), 2.2); sc.sphere('yellow', v(10, 26, -17), 2)
def cadeira(sc):
    for x in (-7, 7):
        for z in (-14, -2): sc.box('wood2', v(x, 6, z), (1.4, 6, 1.4), rr=.4)
    sc.box('wood', v(0, 12.5, -8), (8.4, 1.2, 7.4), rr=.6)
    for x in (-7, 7): sc.box('wood2', v(x, 21, -14.6), (1.4, 9, 1.2), rr=.4)
    sc.box('wood', v(0, 25, -14.6), (8, 3, 1), rr=.5); sc.box('wood', v(0, 18, -14.6), (8, 1.4, 1), rr=.5)
def estante(sc):
    sc.box('wood2', v(0, 34, -8), (22, 34, 7), rr=1); sc.box('wood2', v(0, 36, -2), (19, 30, 6), sub=1)
    rnd = np.random.default_rng(3)
    for row, y in enumerate((8, 26, 44, 62)):
        sc.box('wood', v(0, y - 1, -6), (20, 1, 6), rr=.3)
        x = -18
        while x < 16:
            w = rnd.uniform(1.6, 3.2); h = rnd.uniform(6, 8.4)
            if rnd.random() < .85: sc.box(f'book{rnd.integers(1, 5)}', v(x + w, y + h, -6), (w * .9, h, 5), rr=.4)
            x += w * 2 + .3
def lareira(sc):
    sc.box('stone', v(0, 26, -10), (30, 26, 10), rr=2)
    for i in range(14): sc.box('stone2' if i % 2 else 'stonel', v(-26 + (i % 7) * 8.6, 8 + (i // 7) * 34, 0.4), (4, 3, .8), rr=.8)
    sc.box('stone', v(0, 18, 2), (18, 16, 12), sub=1)
    sc.box('dark', v(0, 17, -6), (17, 15, 3), rr=1)
    sc.box('stone2', v(0, 52, -6), (34, 3, 9), rr=1.2); sc.box('stone', v(0, 82, -12), (16, 28, 7), rr=1.4)
    for x in (-6, 0, 6): sc.cone('wood2', v(x - 4, 4, -2), v(x + 4, 6, 4), 2, 2)
    sc.cyl('brass', v(-20, 58, -6), 2.6, 3, rr=.6); sc.cyl('clay', v(18, 58, -6), 3.6, 3.6, rr=.6); sc.box('gold', v(0, 60, -8), (5, 5, 1), rr=.6)
def tapete(sc):
    sc.ell('rug', v(0, .6, -22), (42, .7, 30)); sc.ell('rug2', v(0, 1.1, -22), (36, .6, 25)); sc.ell('rug3', v(0, 1.5, -22), (28, .6, 19))
    sc.ell('rug2', v(0, 1.9, -22), (12, .5, 8))
    for i in range(16): a = i / 16 * 2 * math.pi; sc.sphere('rug2', v(math.cos(a) * 20, 1.8, -22 + math.sin(a) * 13.6), 1.6)
def armario(sc):
    sc.box('wood', v(0, 36, -8), (18, 36, 8), rr=1.2); sc.box('wood2', v(0, 73, -8), (20, 2, 9), rr=1)
    sc.box('wood2', v(0, 36, 0.2), (.6, 32, .6), rr=.2)
    for x in (-3, 3): sc.sphere('brass', v(x, 38, 1), 1.2)
    for x in (-10, 10):
        for y in (20, 52): sc.box('wood2', v(x, y, 0.3), (6, 12, .5), rr=.6)
def bau_aberto(sc):
    chest(sc)
def vaso(sc):
    pot(sc, v(0, 0, -6), 9, 14)
    rnd = np.random.default_rng(5)
    for i in range(9): d = nrm(rnd.normal(size=3) + v(0, 1.2, 0)); sc.ell('leaf' if i % 2 else 'leaf2', v(0, 18, -6) + d * 10, (6, 3, 4), M=rot_z(math.atan2(d[1], d[0])))
def caldeirao_casa(sc):
    for a in (0, 2.1, 4.2): sc.cone('iron', v(math.cos(a) * 9, 0, math.sin(a) * 8 - 8), v(math.cos(a) * 8, 7, math.sin(a) * 7 - 8), 1.2, 1)
    sc.sphere('black', v(0, 13, -8), 11); sc.box('black', v(0, 26, -8), (14, 8, 14), sub=1); sc.cyl('soil', v(0, 17, -8), 8.4, .6)
C('cama', cama, 52, 70); C('mesa', mesa, 60, 52); C('cadeira', cadeira, 22, 40); C('estante', estante, 52, 86); C('lareira', lareira, 70, 120)
C('tapete', tapete, 92, 60); C('armario', armario, 46, 92); C('vaso', vaso, 34, 46)
C('barril', lambda sc: barrel(sc, v(0, 0, -8), 10, 12), 26, 34)

# ---------------------------------------------------------------- cassino
def felt_table(sc, round_=False):
    if round_:
        sc.cyl('wood2', v(0, 8, -22), 4, 8, rr=1); sc.cyl('wood2', v(0, 2, -22), 12, 2, rr=1)
        sc.cyl('wood', v(0, 17, -22), 30, 2.4, rr=1.4); sc.cyl('felt', v(0, 19.2, -22), 27, .6, rr=.3)
    else:
        for x in (-30, 30):
            for z in (-34, -8): sc.box('wood2', v(x, 8, z), (2.4, 8, 2.4), rr=.6)
        sc.box('wood', v(0, 17, -21), (36, 2.6, 16), rr=1.6); sc.box('felt', v(0, 19.4, -21), (33, .6, 13.4), rr=.4)
def mesa_dados(sc):
    felt_table(sc)
    for i, (x, z, a) in enumerate(((-6, -18, .3), (5, -22, -.5))):
        sc.box('ivory', v(x, 22.6, z), (2.6, 2.6, 2.6), rr=.7, M=rot_y(a))
    sc.cyl('red2', v(18, 21, -24), 3, 1.6, rr=.3); sc.cyl('blue', v(-18, 21, -16), 3, 1.6, rr=.3); sc.cyl('gold', v(-16, 22.4, -26), 3, 2.6, rr=.3)
def mesa_cartas(sc):
    felt_table(sc)
    for i in range(5): sc.box('ivory', v(-14 + i * 7, 20.4, -18), (2.6, .3, 3.6), rr=.2, M=rot_y((i - 2) * .12))
    sc.box('red2', v(16, 21.4, -26), (2.8, 1.6, 3.8), rr=.3)
    for i in range(3): sc.cyl(['gold', 'red2', 'blue'][i], v(-20 + i * 2, 20.6 + i * 1.4, -27), 2.6, .7, rr=.2)
def roleta(sc):
    felt_table(sc, True)
    sc.cyl('wood2', v(0, 21, -22), 16, 1.6, rr=.6); sc.cyl('blk', v(0, 22.6, -22), 13.4, .5, rr=.2)
    for i in range(18):
        a = i / 18 * 2 * math.pi; sc.box('red2' if i % 2 else 'blk', v(math.cos(a) * 10.4, 23.2, -22 + math.sin(a) * 10.4), (1.6, .3, 2.4), rr=.2, M=rot_y(-a))
    sc.cyl('gold', v(0, 23.6, -22), 4, 1, rr=.4); sc.cone('gold', v(0, 24, -22), v(0, 28, -22), .8, .6); sc.sphere('ivory', v(7, 24, -18), 1.2)
C('mesa_dados', mesa_dados, 86, 58); C('mesa_cartas', mesa_cartas, 86, 58); C('roleta', roleta, 72, 58)

# ---------------------------------------------------------------- mina
ORES = {'carvao': 'carvao', 'cobre': 'cobre', 'ferro': 'iron', 'prata': 'prata', 'ouro': 'gold', 'mitril': 'g_cyan', 'adamantita': 'g_purple'}
def veio(seed, ore):
    def fn(sc):
        boulder(seed, 52, 40, 'slate', 'slate2')(sc); rnd = np.random.default_rng(seed + 7)
        for i in range(11):
            d = nrm(rnd.normal(size=3) * v(1, .55, .5) + v(0, .35, 1)); c = v(0, 17, -16) + d * v(29, 25, 27)
            if ore.startswith('g_'): crystal(sc, ore, c, nrm(d + v(0, .8, 0)), rnd.uniform(6, 11), rnd.uniform(1.6, 2.6))
            else: sc.ell(ore, c, (rnd.uniform(4, 5.6), rnd.uniform(3, 4), 3.4), M=rot_z(rnd.uniform(0, 3)) @ rot_y(rnd.uniform(0, 3)))
    return fn
for i, (k, mat) in enumerate(ORES.items()):
    C('veio_' + k, veio(30 + i, mat), 70, 60)
def carrinho(sc):
    sc.box('iron', v(0, 16, -14), (18, 9, 11), rr=1.4); sc.box('iron', v(0, 19, -14), (16, 8, 9.4), sub=1)
    for i in range(6): sc.ell(['slate', 'cobre', 'slate2', 'gold'][i % 4], v(-10 + i * 4, 24, -14 + (i % 2) * 3), (4, 3, 4))
    for s_ in (-1, 1): sc.cyl('blk', v(s_ * 11, 6, -2.4), 5, 1.4, rr=.6, M=rot_x(R(90)))
def escora(sc):
    for x in (-24, 24): sc.box('wood2', v(x, 34, -6), (3, 34, 3), rr=.8)
    sc.box('wood', v(0, 70, -6), (30, 3.4, 4), rr=.8)
    for s_ in (-1, 1): sc.cone('wood2', v(s_ * 24, 52, -6), v(s_ * 12, 68, -6), 1.6, 1.6)
    sc.cone('rope', v(10, 66, -4), v(10, 56, -4), .4, .4); sc.cyl('iron', v(10, 54, -4), 2.6, 2.6, rr=.5); flame(sc, v(10, 56, -4), .35)
def escada(sc):
    for x in (-8, 8): sc.box('wood2', v(x, 30, -2), (1.6, 30, 1.6), rr=.5)
    for y in range(6, 60, 9): sc.box('wood', v(0, y, -2), (8, 1.2, 1.2), rr=.4)
C('carrinho', carrinho, 52, 44); C('escora', escora, 66, 80); C('escada', escada, 24, 66)

# ---------------------------------------------------------------- castelo (tela de entrada)
def tower(sc, x, z, r, h, roof_h, wmat='castw', rmat='castr'):
    sc.cyl(wmat, v(x, h / 2, z), r, h / 2, rr=1.4)
    for i in range(8):
        a = i / 8 * 2 * math.pi
        if math.sin(a) > -.3: sc.box(wmat, v(x + math.cos(a) * r, h + 3, z + math.sin(a) * r), (2.4, 3, 2.4), rr=.6)
    sc.cyl('castw2', v(x, h + .4, z), r + 1.4, 1.4, rr=.6)
    sc.pcone(rmat, v(x, h + 1, z), v(x, h + roof_h, z), r + 3, .5)
    sc.cone('iron', v(x, h + roof_h, z), v(x, h + roof_h + 10, z), .5, .4); sc.box('cloth_r', v(x + 4, h + roof_h + 8, z), (4, 2, .4), rr=.2)
    for k in range(int(h // 34)):
        y = 24 + k * 32
        if y < h - 10: sc.box('g_win', v(x, y, z + r - .2), (1.6, 3.4, .8), rr=.6)
def castelo(sc):
    sc.ell('slate', v(0, -20, -60), (210, 46, 90), k=8)
    for i in range(9):
        sc.ell('slate2' if i % 2 else 'slate', v(-180 + i * 45, -2, -20 + (i % 3) * 10), (34, 18, 26), k=4)
    sc.box('castw', v(0, 40, -70), (90, 40, 6), rr=1.6)
    for i in range(19): sc.box('castw', v(-86 + i * 9.55, 84, -70), (2.4, 4, 3), rr=.6)
    sc.box('castw', v(0, 70, -100), (60, 70, 26), rr=1.6)
    for i in range(13): sc.box('castw', v(-56 + i * 9.4, 144, -76), (2.4, 4, 2.4), rr=.6)
    for x in (-36, -18, 0, 18, 36):
        for y in (86, 116): sc.box('g_win', v(x, y, -74), (2.2, 4.4, .8), rr=.8)
    sc.pcone('castr', v(0, 140, -100), v(0, 170, -100), 30, 2, M=np.diag([2.1, 1, .9]))
    tower(sc, -94, -66, 16, 120, 52); tower(sc, 94, -66, 16, 120, 52)
    tower(sc, -44, -122, 13, 170, 46); tower(sc, 44, -122, 13, 170, 46)
    tower(sc, 0, -132, 18, 210, 70)
    sc.box('castw2', v(0, 24, -64), (16, 24, 2), rr=1.4); sc.ell('castw2', v(0, 48, -64), (16, 10, 2))
    sc.box('dark', v(0, 20, -62), (11, 20, 1), rr=1); sc.ell('dark', v(0, 40, -62), (11, 8, 1))
    for i in range(5): sc.box('iron', v(-8 + i * 4, 24, -61), (.5, 22, .5), rr=.2)
    sc.box('wood2', v(0, 1, -30), (14, 1.4, 32), rr=.6)
    sc.box('g_gold', v(-60, 54, -63.5), (1.6, 3, .6), rr=.6); sc.box('g_gold', v(60, 54, -63.5), (1.6, 3, .6), rr=.6)
    for x in (-40, -24, 24, 40): sc.box('g_win', v(x, 50, -63.6), (1.8, 4, .6), rr=.7)
    for x in (-70, -40, 40, 70): sc.box('cloth_r', v(x, 70, -63.4), (4.4, 10, .5), rr=.4); sc.box('gold', v(x, 72, -62.8), (1.6, 1.6, .4), rr=.3)
C('castelo', castelo, 470, 400)

def build(out_png, out_json, names=None):
    imgs = {}
    for k, (fn, W, H) in CAT.items():
        if names and k not in names: continue
        imgs[k] = render_prop(fn, W, H, EX); print(k, imgs[k].size, flush=True)
    if names and os.path.exists(out_json):
        old = json.load(open(out_json)); atlas_old = Image.open(out_png)
        for k, r in old.items():
            if k not in imgs: imgs[k] = atlas_old.crop((r[0], r[1], r[0] + r[2], r[1] + r[3]))
    castle = imgs.pop('castelo', None)
    if castle: castle.save(os.path.join(os.path.dirname(out_png), 'castelo.png'))
    items = sorted(imgs.items(), key=lambda kv: -kv[1].size[1]); W = 512; x = y = rowh = 0; rects = {}
    for k, im in items:
        w, h = im.size
        if x + w > W: x = 0; y += rowh + 2; rowh = 0
        rects[k] = [x, y, w, h]; x += w + 2; rowh = max(rowh, h)
    A = Image.new('RGBA', (W, y + rowh))
    for k, im in imgs.items(): A.paste(im, tuple(rects[k][:2]))
    A.save(out_png); json.dump(rects, open(out_json, 'w'))

if __name__ == '__main__':
    build(sys.argv[1], sys.argv[2], sys.argv[3:] or None)
