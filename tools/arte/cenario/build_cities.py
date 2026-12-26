"""Gera as cidades novas (dados) em js/data/cities/*.js — Porto Coral, Nevália e Sua Casa."""
import json, math, random
import numpy as np
from scipy.ndimage import gaussian_filter
OUT = '/home/claude/aldor4/js/data/cities/'
J = json.load(open('/home/claude/aldor4/assets/city.json')); R = J['rects']
D = json.load(open('/home/claude/aldor4/assets/dungeon/themes.json'))['rects']
F = json.load(open('/tmp/floors_meta.json')); CH = {k: chr(97 + v['i']) for k, v in F.items()}
T = 32

def noise(W, H, sig, seed):
    r = np.random.default_rng(seed).random((H, W)); n = gaussian_filter(r, sig); n -= n.min(); return n / max(1e-6, n.max())

class City:
    def __init__(s, W, H, base='grama', seed=1):
        s.W, s.H = W, H; s.fl = [[CH[base]] * W for _ in range(H)]; s.bl = [[0] * W for _ in range(H)]
        s.objs = []; s.lights = []; s.flames = []; s.smokes = []; s.nodes = []; s.npcs = []; s.rnd = random.Random(seed)
    def floor(s, x, y, f):
        if 0 <= x < s.W and 0 <= y < s.H: s.fl[y][x] = CH[f]
    def rect(s, x0, y0, x1, y1, f):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1): s.floor(x, y, f)
    def mask(s, m, f):
        for y in range(s.H):
            for x in range(s.W):
                if m[y, x]: s.floor(x, y, f)
    def get(s, x, y): return s.fl[y][x]
    def block(s, x, y, v=1):
        if 0 <= x < s.W and 0 <= y < s.H: s.bl[y][x] = v
    def blocked(s, x, y): return s.bl[y][x] or s.fl[y][x] in (CH['agua'], CH['agua_funda'], CH['lava'])
    def size(s, n):
        if n.startswith('d:'): r = D[n[2:]]
        else: r = R[n]
        return r[2], r[3]
    def put(s, n, tx, ty, blk=None, dx=0, dy=0, **kw):
        """coloca o sprite com a base no quadro (tx,ty), centralizado"""
        w, h = s.size(n); foot = (ty + 1) * T - 2 + dy; o = {'s': n, 'x': tx * T + 16 - w // 2 + dx, 'y': foot - h, 'by': foot}; o.update({k: v for k, v in kw.items() if v})
        s.objs.append(o)
        sc = kw.get('sc', 1) or 1; W_ = w * sc; H_ = h * sc
        if blk is None:
            nm = n.replace('d:', '')
            if any(nm.startswith(p) for p in ('house', 'temple', 'tent', 'fbed')): blk = (max(1, int(W_ // T) - 1), max(1, round(H_ / T) - 1))
            elif any(nm.startswith(p) for p in ('stall', 'crates', 'carts', 'fountain', 'boulder', 'rcluster', 'mboulder', 'big', 'maple')): blk = (max(1, round(W_ / T) - 1), max(1, round(H_ / T / 2.4)))
            elif any(nm.startswith(p) for p in ('flower', 'bush', 'tgrass', 'mixed', 'planted', 'holly', 'wreath', 'hay', 'bones', 'web', 'mush')): blk = (0, 0)
            elif any(nm.startswith(p) for p in ('rowboat', 'bench', 'well', 'portal', 'beds')): blk = (max(1, round(W_ / T) - 1), 1)
            else: blk = (1, 1)
        fw, fh = blk
        if fw:
            cx = tx * T + 16 + dx; ftx = math.floor((cx - fw * T / 2 + T / 2) / T); fty = math.floor((foot - 4) / T)
            for yy in range(fh):
                for xx in range(fw): s.block(ftx + xx, fty - yy)
        return o
    def free(s, x, y, r=0):
        for yy in range(y - r, y + r + 1):
            for xx in range(x - r, x + r + 1):
                if not (0 <= xx < s.W and 0 <= yy < s.H) or s.blocked(xx, yy): return False
        return True
    def light(s, x, y, r=150, c=(255, 190, 110), night=1, f=0):
        s.lights.append({'x': x, 'y': y, 'r': r, 'c': list(c), 'f': f, **({'n': 1} if night else {})})
    def lamp(s, tx, ty):
        s.put('lamp0', tx, ty); s.light(tx * T + 16, ty * T - 40, 150)
    def brazier(s, tx, ty, ice=False):
        s.put('d:brazierI' if ice else 'd:brazier', tx, ty); s.flames.append({'x': tx * T + 16, 'y': ty * T - 22, 'k': 'fire'}); s.light(tx * T + 16, ty * T - 22, 200, (255, 170, 90), 0, 1)
    def border_trees(s, kinds, depth=3, seed=3, tint=None, tm=None):
        r = random.Random(seed)
        for y in range(s.H):
            for x in range(s.W):
                bd = min(x, y, s.W - 1 - x, s.H - 1 - y)
                if bd < 2: s.block(x, y)
                if bd < depth and r.random() < .22 and (x + y) % 2 == 0:
                    s.put(r.choice(kinds), x, y, blk=(0, 0), tint=tint, ta=.55 if tint else None, tm=tm)
    def scatter(s, kinds, n, area, seed, check=None, **kw):
        r = random.Random(seed); x0, y0, x1, y1 = area; placed = 0; t = 0
        while placed < n and t < n * 40:
            t += 1; x, y = r.randint(x0, x1), r.randint(y0, y1)
            if not s.free(x, y, 1) or (check and not check(x, y)): continue
            s.put(r.choice(kinds), x, y, **kw); placed += 1
    def out(s, meta):
        piso = [''.join(r).rstrip() for r in s.fl]; bl = [''.join(str(v) for v in r) for r in s.bl]
        d = {**meta, 'W': s.W, 'H': s.H, 'base': None, 'ox': 0, 'oy': 0, 'piso': piso, 'bloqueio': bl, 'objs': s.objs, 'luzes': s.lights, 'chamas': s.flames, 'fumacas': s.smokes, 'coleta': s.nodes, 'npcs': s.npcs}
        js = f"/* {meta['nome']} — gerado por build/build_cities.py e editável no modo ADM (Editor da cidade → Gerar código). */\nregisterCity({json.dumps(d, ensure_ascii=False, separators=(',', ':'))});\n"
        open(OUT + meta['id'] + '.js', 'w').write(js); print(meta['id'], len(js), 'bytes', len(s.objs), 'objs')

import os; os.makedirs(OUT, exist_ok=True)

# =============================================================== PORTO CORAL
W, H = 72, 56; c = City(W, H, 'grama', 7)
yy, xx = np.mgrid[0:H, 0:W]
n1 = noise(W, H, 3, 1)
coast = 35 + np.sin(xx / 7.0) * 1.6 + (n1 - .5) * 3
c.mask((n1 > .55) & (yy < coast - 4), 'flores')
c.mask(yy >= coast - 2.5, 'areia'); c.mask(yy >= coast + 2.2, 'agua'); c.mask(yy >= coast + 8, 'agua_funda')
c.mask(np.minimum(np.minimum(xx, W - 1 - xx), yy) < 3, 'floresta')
c.rect(24, 13, 47, 24, 'laje_clara')                    # praça do porto
c.rect(5, 18, 66, 19, 'calcamento'); c.rect(34, 6, 36, 13, 'calcamento'); c.rect(34, 24, 36, 33, 'calcamento')
c.rect(13, 10, 14, 18, 'calcamento'); c.rect(57, 10, 58, 18, 'calcamento')
for px, L in ((18, 13), (35, 15), (52, 12)):            # píeres de madeira
    top = int(coast[0, px] - 2); c.rect(px, top, px + 1, top + L, 'deque'); c.rect(px - 2, top + L - 1, px + 3, top + L, 'deque')
c.border_trees(['oak', 'tall0', 'tall2', 'cherry0', 'apple0'], 3, 5)
c.put('fountain', 35, 20, dx=16)
c.light(35 * T + 32, 20 * T - 40, 170, (160, 210, 255), 1, 0)
houses = [('house3', 7, 15, None), ('house5', 19, 15, None), ('house8', 46, 15, '#ff9a6b'), ('house11', 60, 15, '#5ad1c4'), ('house14', 7, 30, '#ffb3a1'), ('house2', 62, 30, '#7ab8ff')]
for i, (h, tx, ty, tint) in enumerate(houses): c.put(h, tx, ty, fl=1 if i % 2 else None, tint=tint, ta=.35 if tint else None)
for i, (st, tx) in enumerate((('stall_f', 27), ('stall_c', 31), ('stall_g', 41), ('stall_p', 45))): c.put(st, tx, 23)
for tx in (24, 30, 40, 46): c.lamp(tx, 14)
for tx in (10, 22, 50, 62): c.lamp(tx, 20)
c.lamp(33, 30); c.lamp(38, 30)
for px, L in ((18, 13), (35, 15), (52, 12)):
    top = int(coast[0, px] - 2); end = top + L
    c.put('rowboat0' if px != 35 else 'rowboat1', px + 4, end - 3, blk=(0, 0)); c.put('barrels20', px - 1, top + 1); c.put('crates0', px + 3, top - 1, dx=8)
    c.nodes.append({'k': 'pesca', 'x': px - 1, 'y': end + 1}); c.nodes.append({'k': 'pesca', 'x': px + 2, 'y': end + 1})
    c.light(px * T + 32, end * T, 120, (255, 200, 140), 1)
c.put('tent0', 9, 34); c.put('tent0', 26, 33, fl=1, tint='#ff6b6b', ta=.4); c.put('tent0', 45, 33, tint='#4dd6ff', ta=.4); c.put('tent0', 61, 34, fl=1)
c.put('carts0', 23, 32); c.put('hay0', 29, 33); c.put('barrels10', 40, 32); c.put('barrels24', 56, 32); c.put('crates0', 64, 31)
c.put('goddess0', 24, 13); c.put('goddess0', 47, 13, fl=1)
c.put('bench', 29, 13); c.put('bench', 41, 13)
c.scatter(['flowering%d' % i for i in range(24)] + ['bush1', 'bush4', 'bush7', 'tgrass0', 'mixed1', 'mixed4'], 70, (4, 4, 67, 30), 9, check=lambda x, y: c.get(x, y) in (CH['grama'], CH['flores']))
c.scatter(['oak', 'cherry0', 'apple0', 'tall1', 'tall3'], 14, (5, 4, 66, 28), 10, check=lambda x, y: c.get(x, y) in (CH['grama'], CH['flores']) and c.free(x, y, 2))
c.scatter(['mixed8', 'mixed9', 'bush3'], 18, (4, 30, 67, 38), 11, check=lambda x, y: c.get(x, y) == CH['areia'])
c.npcs = [
    {'id': 'marina', 'n': 'Capitã Marina', 'r': 'Histórias do mar', 'x': 33, 'y': 25, 'dir': 0, 'fn': 'historia', 'look': {'cls': 'arqueira', 'tone': 'bronze', 'hair': 'ponytail', 'hairC': '#1d1a1a', 'chestC': '#2f6fd6', 'legsC': '#e8e2d0', 'feetC': '#2a2a2e', 'accC': '#c0392b', 'hat': False}},
    {'id': 'lucio', 'n': 'Pescador Lúcio', 'r': 'Mercado de peixes', 'x': 28, 'y': 24, 'dir': 0, 'fn': 'peixes', 'look': {'cls': 'guerreiro', 'tone': 'amber', 'hair': 'messy1', 'hairC': '#8a5a2b', 'chestC': '#3f7a3a', 'legsC': '#6b4a2b', 'feetC': '#2a2a2e', 'accC': '#c9a227', 'beard': True, 'hat': False}},
    {'id': 'perola', 'n': 'Pérola', 'r': 'Iscas e varas', 'x': 42, 'y': 24, 'dir': 0, 'fn': 'iscas', 'look': {'cls': 'sacerdotisa', 'tone': 'light', 'hair': 'bunches', 'hairC': '#ff6bb0', 'chestC': '#5bc0eb', 'legsC': '#e8e2d0', 'feetC': '#8a6a3a', 'accC': '#ff8a3d', 'hat': False}},
    {'id': 'nina', 'n': 'Cozinheira Nina', 'r': 'Peixe frito e culinária', 'x': 49, 'y': 24, 'dir': 0, 'fn': 'culinaria', 'look': {'cls': 'sacerdotisa', 'tone': 'brown', 'hair': 'bob', 'hairC': '#1d1a1a', 'chestC': '#e8e2d0', 'legsC': '#c0392b', 'feetC': '#2a2a2e', 'accC': '#e5484d', 'hat': False}},
    {'id': 'faroleiro', 'n': 'Velho Faroleiro', 'r': 'Conversa', 'x': 21, 'y': 21, 'dir': 0, 'fn': 'fala', 'fala': ['Dizem que um peixe dourado nada perto do píer do meio nas noites sem lua.', 'Os peixes lendários só aparecem para quem tem a vara certa e muita paciência.', 'Já pescou de noite? Os peixes são outros quando o sol se põe.'], 'look': {'cls': 'mago', 'tone': 'olive', 'hair': 'plain', 'hairC': '#e8e8e8', 'chestC': '#2440a0', 'legsC': '#2a2a2e', 'feetC': '#2a2a2e', 'accC': '#c9a227', 'beard': True, 'hat': False}},
]
for n in c.npcs: c.block(n['x'], n['y'], 0)
c.out({'id': 'porto', 'nome': 'Porto Coral', 'sub': 'A cidade dos pescadores', 'nivel': 5, 'icone': 'fishing-pole', 'musica': 'porto_coral', 'clima': 'auto', 'amb': [24, 20, 44],
       'desc': 'Praia, píeres e o melhor mercado de peixes de Aldor. Aqui vivem os peixes lendários.',
       'portais': [{'x': 12, 'y': 22, 'n': 'Portal das Cidades'}], 'inicio': [14, 24], 'passeio': [[24, 13, 47, 24], [6, 26, 66, 33]], 'cidadaos': 5,
       'zonas': [{'n': 'Cais do Porto', 's': 'pesca e barcos', 'i': 'fishing-pole', 'r': [0, 30, 71, 55]}, {'n': 'Praça do Farol', 's': 'mercado de peixes', 'i': 'shop', 'r': [22, 11, 49, 26]}, {'n': 'Vila dos Pescadores', 's': 'zona segura', 'i': 'castle', 'r': [0, 0, 71, 55]}]})

# =============================================================== NEVÁLIA
W, H = 64, 52; c = City(W, H, 'neve', 21)
yy, xx = np.mgrid[0:H, 0:W]; n2 = noise(W, H, 3.5, 4)
lake = ((xx - 17) / 9.5) ** 2 + ((yy - 33) / 6.5) ** 2 + (n2 - .5) * .6
c.mask(lake < 1.05, 'gelo'); c.mask(lake < .14, 'agua_funda')
c.mask(np.minimum(np.minimum(xx, W - 1 - xx), np.minimum(yy, H - 1 - yy)) < 3, 'floresta')
quarry = ((xx - 52) / 7) ** 2 + ((yy - 37) / 5.5) ** 2 + (n2 - .5) * .5
c.mask(quarry < 1, 'cascalho')
c.rect(26, 12, 41, 23, 'laje_escura'); c.rect(4, 17, 26, 18, 'pedras'); c.rect(41, 17, 59, 18, 'pedras'); c.rect(32, 23, 34, 44, 'pedras'); c.rect(32, 5, 34, 12, 'pedras')
c.border_trees(['pine0', 'pine1', 'pine2'], 3, 6, tint='#e8f4ff', tm='screen')
c.put('xtree0', 33, 18, dx=16); c.light(33 * T + 32, 18 * T - 60, 200, (255, 220, 160), 0, 1)
houses = [('house1', 8, 14), ('house6', 19, 14), ('house9', 46, 14), ('house12', 56, 14), ('house16', 44, 29), ('house15', 9, 47)]
for i, (h, tx, ty) in enumerate(houses):
    if ty >= H - 3: continue
    c.put(h, tx, ty, fl=1 if i % 2 else None, tint='#bcd8ff', ta=.38, tm='color')
for (tx, ty) in ((26, 12), (41, 12), (26, 23), (41, 23)): c.brazier(tx, ty)
for (tx, ty) in ((29, 12), (38, 12)): c.put('d:columnI', tx, ty)
c.put('anvil', 47, 21); c.put('stove', 50, 20); c.light(50 * T, 20 * T - 30, 150, (255, 150, 80), 0, 1); c.smokes.append({'x': 50 * T + 10, 'y': 20 * T - 60})
for (tx, ty) in ((49, 34), (53, 33), (56, 37), (51, 40), (55, 41)):
    c.put('d:' + random.Random(tx).choice(['bcry1', 'bcry0', 'pcry0']), tx, ty)
    c.nodes.append({'k': 'min', 'x': tx, 'y': ty + 1})
c.light(52 * T, 37 * T, 220, (120, 190, 255), 0, 1)
for (tx, ty) in ((14, 33), (19, 34), (17, 31)): c.nodes.append({'k': 'pesca', 'x': tx, 'y': ty})
c.put('d:spikeI', 22, 27); c.put('d:spikeI', 10, 38); c.put('d:bcry0', 25, 36); c.put('d:spikeI', 27, 31)
c.scatter(['pine0', 'pine1', 'pine2'], 16, (4, 4, 59, 46), 22, check=lambda x, y: c.get(x, y) == CH['neve'] and c.free(x, y, 2), tint='#e8f4ff', ta=.55, tm='screen')
c.scatter(['boulder0', 'mboulder0', 'rcluster0'], 6, (4, 24, 59, 46), 23, check=lambda x, y: c.get(x, y) in (CH['neve'], CH['cascalho']) and c.free(x, y, 3), tint='#dfefff', ta=.5, tm='screen')
c.scatter(['bush2', 'bush5', 'mixed2'], 22, (4, 4, 59, 46), 24, check=lambda x, y: c.get(x, y) == CH['neve'], tint='#ffffff', ta=.6, tm='screen')
c.put('portal', 33, 46, blk=(3, 1), tint='#9fd0ff', ta=.5); c.light(33 * T + 16, 46 * T - 60, 200, (150, 200, 255), 0, 1)
for tx in (30, 37): c.lamp(tx, 24)
c.npcs = [
    {'id': 'bjorn', 'n': 'Ancião Bjorn', 'r': 'Lendas do gelo', 'x': 33, 'y': 21, 'dir': 0, 'fn': 'historia', 'look': {'cls': 'mago', 'tone': 'light', 'hair': 'long', 'hairC': '#e8e8e8', 'chestC': '#5bc0eb', 'legsC': '#2440a0', 'feetC': '#2a2a2e', 'accC': '#e8e2d0', 'beard': True, 'hat': True}},
    {'id': 'frida', 'n': 'Domadora Frida', 'r': 'Evolução de pets', 'x': 28, 'y': 15, 'dir': 0, 'fn': 'evolucao', 'look': {'cls': 'arqueira', 'tone': 'light', 'hair': 'xlong', 'hairC': '#f1e3b4', 'chestC': '#e8e2d0', 'legsC': '#6b4a2b', 'feetC': '#6b4a2b', 'accC': '#5bc0eb', 'hat': False}},
    {'id': 'helga', 'n': 'Ferreira Helga', 'r': 'Forja do gelo', 'x': 48, 'y': 22, 'dir': 0, 'fn': 'forja', 'look': {'cls': 'guardiao', 'tone': 'amber', 'hair': 'ponytail', 'hairC': '#b4462a', 'chestC': '#6b6f7a', 'legsC': '#2a2a2e', 'feetC': '#2a2a2e', 'accC': '#5bc0eb', 'hat': False}},
    {'id': 'sven', 'n': 'Sven', 'r': 'Pescador do gelo', 'x': 22, 'y': 30, 'dir': 0, 'fn': 'fala', 'fala': ['Faça um buraco no gelo e espere. O Salmão da Aurora só aparece aqui.', 'Lá na pedreira leste tem cristais que valem uma fortuna.', 'O portal ao sul leva às dungeons geladas.'], 'look': {'cls': 'guerreiro', 'tone': 'olive', 'hair': 'buzzcut', 'hairC': '#4a2f1d', 'chestC': '#8b2323', 'legsC': '#2a2a2e', 'feetC': '#6b4a2b', 'accC': '#e8e2d0', 'beard': True, 'hat': False}},
]
for n in c.npcs: c.block(n['x'], n['y'], 0)
c.out({'id': 'nevalia', 'nome': 'Nevália', 'sub': 'O reino nos picos de gelo', 'nivel': 50, 'icone': 'snowflake-1', 'musica': 'gelo_eterno', 'clima': 'neve', 'amb': [20, 32, 64], 'escuro': .04,
       'desc': 'Uma vila escondida nas montanhas. Pesca no gelo, cristais raros e a domadora que faz os pets evoluírem.',
       'portais': [{'x': 6, 'y': 21, 'n': 'Portal das Cidades'}], 'dportal': {'tx': 33, 'ty': 46}, 'inicio': [8, 23], 'passeio': [[26, 12, 41, 23], [5, 19, 58, 24]], 'cidadaos': 3,
       'zonas': [{'n': 'Lago Congelado', 's': 'pesca no gelo', 'i': 'fishing-pole', 'r': [6, 26, 28, 41]}, {'n': 'Pedreira de Cristal', 's': 'mineração', 'i': 'mining', 'r': [44, 30, 60, 45]}, {'n': 'Praça da Fogueira', 's': 'zona segura', 'i': 'campfire', 'r': [24, 10, 43, 25]}, {'n': 'Nevália', 's': 'picos de gelo', 'i': 'snowflake-1', 'r': [0, 0, 63, 51]}]})

# =============================================================== SUA CASA
W, H = 40, 30; c = City(W, H, 'grama', 31)
yy, xx = np.mgrid[0:H, 0:W]; n3 = noise(W, H, 2.5, 7)
c.mask(n3 > .6, 'flores'); c.mask(np.minimum(np.minimum(xx, W - 1 - xx), np.minimum(yy, H - 1 - yy)) < 3, 'floresta')
pond = ((xx - 31) / 4.5) ** 2 + ((yy - 21) / 3.2) ** 2 + (n3 - .5) * .5
c.mask(pond < 1.35, 'areia'); c.mask(pond < 1, 'agua')
c.rect(9, 15, 22, 24, 'terra')                       # horta
c.rect(15, 11, 16, 14, 'cascalho'); c.rect(4, 13, 30, 13, 'cascalho')
c.border_trees(['oak', 'tall0', 'cherry0', 'apple0', 'maple0'], 3, 33)
c.put('house4', 16, 10, tint='#ffd59e', ta=.25)
c.light(16 * T + 16, 10 * T - 20, 160, (255, 200, 120), 1)
for x in range(9, 23): c.put('fenceH', x, 14, blk=(1, 1)) if x not in (15, 16) else None
for x in range(9, 23): c.put('fenceH', x, 25, blk=(1, 1))
for y in range(15, 25): c.put('fenceV', 8, y, blk=(1, 1)); c.put('fenceV', 23, y, blk=(1, 1))
plots = []
for j, py in enumerate((17, 21)):
    for i, px in enumerate((11, 14, 17, 20)):
        c.nodes.append({'k': 'horta', 'x': px, 'y': py, 'i': j * 4 + i}); plots.append((px, py))
c.put('well0', 26, 15); c.put('hay0', 6, 18); c.put('hay0', 6, 20); c.put('carts1', 5, 23); c.put('bench', 25, 11); c.put('barrels20', 21, 11)
c.put('tgrass0', 34, 17); c.put('tgrass1', 27, 24)
c.nodes.append({'k': 'pesca', 'x': 29, 'y': 21}); c.nodes.append({'k': 'pesca', 'x': 33, 'y': 23})
c.lamp(13, 13); c.lamp(19, 13)
c.scatter(['flowering%d' % i for i in range(24)] + ['bush0', 'bush6', 'mixed3', 'mixed7'], 34, (4, 4, 35, 26), 34, check=lambda x, y: c.get(x, y) in (CH['grama'], CH['flores']))
c.npcs = [{'id': 'zeca', 'n': 'Tio Zeca', 'r': 'Sementes e fazenda', 'x': 25, 'y': 18, 'dir': 0, 'fn': 'fazenda', 'look': {'cls': 'guerreiro', 'tone': 'bronze', 'hair': 'plain', 'hairC': '#7d7d86', 'chestC': '#c9a227', 'legsC': '#2f5a2a', 'feetC': '#6b4a2b', 'accC': '#8a6a3a', 'beard': True, 'hat': False}}]
for n in c.npcs: c.block(n['x'], n['y'], 0)
c.out({'id': 'casa', 'nome': 'Sua Casa', 'sub': 'Seu cantinho em Aldor', 'nivel': 1, 'icone': 'house', 'musica': 'lar_doce_lar', 'clima': 'auto', 'amb': [18, 20, 42],
       'desc': 'Sua casa com horta: plante sementes que crescem em tempo real, até com o jogo fechado.',
       'portais': [{'x': 5, 'y': 9, 'n': 'Portal das Cidades'}], 'inicio': [7, 11], 'passeio': [[4, 11, 30, 13]], 'cidadaos': 0,
       'zonas': [{'n': 'Horta', 's': 'fazenda', 'i': 'farmer', 'r': [8, 14, 23, 25]}, {'n': 'Laguinho', 's': 'pesca', 'i': 'fishing-pole', 'r': [26, 17, 36, 25]}, {'n': 'Sua Casa', 's': 'seu cantinho', 'i': 'house', 'r': [0, 0, 39, 29]}]})
