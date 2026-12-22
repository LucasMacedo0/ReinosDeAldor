"""Gera a cidade grande de Aldor: chão pré-renderizado, atlas de objetos e city.json."""
import numpy as np, json, random, math, os
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter, distance_transform_edt, label, find_objects

OUT = '/home/claude/arte/city_out'
import sys; sys.path.insert(0, '/home/claude/arte/r3d'); import props3d as P3
os.makedirs(OUT, exist_ok=True)
random.seed(11)
R = np.random.default_rng(11)
W, H, T = 100, 78, 32
IW, IH = W * T, H * T
G, F, D, S, C, WA, SA, CB, DK = range(9)   # grama, floresta, terra, laje, (livre), água, areia, calçamento, deque


def fbm(h, w, scale, octv=4, seed=0):
    r = np.random.default_rng(seed); out = np.zeros((h, w), np.float32); amp = 1.0; tot = 0; s = scale
    for _ in range(octv):
        gh, gw = int(math.ceil(h / s)) + 2, int(math.ceil(w / s)) + 2
        g = r.random((gh, gw)).astype(np.float32)
        u = np.array(Image.fromarray(g, 'F').resize((int(gw * s), int(gh * s)), Image.BICUBIC))[:h, :w]
        out += u * amp; tot += amp; amp *= .5; s /= 2
        if s < 1.5: break
    return out / tot


grid = np.full((H, W), G, np.uint8)
block = np.zeros((H, W), bool)
yy, xx = np.mgrid[0:H, 0:W]
def rect(a, x0, y0, x1, y1, v): a[y0:y1 + 1, x0:x1 + 1] = v

# ---------------------------------------------------------------- traçado
bd = np.minimum(np.minimum(xx, W - 1 - xx), np.minimum(yy, H - 1 - yy))
grid[bd < 5] = F
lake = ((xx - 19) / 10.5) ** 2 + ((yy - 64) / 6.2) ** 2 + (fbm(H, W, 4, 2, 3) - .5) * .5
grid[lake < 1.35] = SA; grid[lake < 1] = WA
# ruas
rect(grid, 36, 22, 64, 47, S)            # praça central
rect(grid, 5, 35, 36, 37, S); rect(grid, 64, 35, 95, 37, S)   # avenida leste-oeste
rect(grid, 49, 47, 51, 74, S)            # avenida sul
rect(grid, 22, 8, 23, 56, CB); rect(grid, 77, 8, 78, 56, CB)
rect(grid, 6, 56, 93, 57, CB); rect(grid, 8, 14, 40, 15, CB); rect(grid, 60, 14, 92, 15, CB)
rect(grid, 30, 47, 31, 55, CB)
# pedreira
q = ((xx - 84) / 9) ** 2 + ((yy - 66) / 6) ** 2 + (fbm(H, W, 3, 2, 8) - .5) * .4
grid[(q < 1) & (grid == G)] = D
# caminhos de terra no parque
def road(pts, rad=1.0):
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = int(max(abs(x1 - x0), abs(y1 - y0)) * 3) + 1
        for i in range(n + 1):
            t = i / n; x = x0 + (x1 - x0) * t; y = y0 + (y1 - y0) * t
            m = ((xx - x) ** 2 + (yy - y) ** 2 <= rad * rad) & np.isin(grid, [G, F])
            grid[m] = D
road([(30, 56), (27, 60), (24, 59)])
road([(50, 66), (40, 68), (33, 64)])
# deque
rect(grid, 23, 60, 24, 64, DK)
block[grid == WA] = True
block[bd < 2] = True

# ---------------------------------------------------------------- texturas
def up(m, sig=0.0):
    a = np.kron(m.astype(np.float32), np.ones((T, T), np.float32))
    return gaussian_filter(a, sig) if sig > 0 else a
def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def lerp(c1, c2, t):
    c1 = np.array(c1, np.float32); c2 = np.array(c2, np.float32); return c1 + (c2 - c1) * t[..., None]

big = fbm(IH, IW, 200, 4, 11); mid = fbm(IH, IW, 44, 4, 12); fine = fbm(IH, IW, 6, 2, 13)
rnd = R.random((IH, IW)).astype(np.float32)
img = lerp((34, 64, 32), (66, 104, 44), smooth(big * .5 + mid * .5, .3, .72))
img += ((fine - .5) * 24)[..., None] + ((rnd - .5) * 14)[..., None] * np.array([.6, 1, .5])
forest = lerp((24, 38, 24), (48, 58, 32), smooth(mid, .25, .75)) + ((fine - .5) * 20)[..., None]
dirt = lerp((96, 74, 50), (138, 108, 72), smooth(mid * .6 + fine * .4, .2, .8)) + ((rnd - .5) * 16)[..., None]
sand = lerp((150, 132, 94), (190, 170, 124), smooth(mid, .2, .8)) + ((rnd - .5) * 12)[..., None]
water = lerp((16, 46, 66), (30, 82, 104), smooth(big * .5 + mid * .5, .25, .75)) + ((fine - .5) * 10)[..., None]
edge_noise = fbm(IH, IW, 10, 3, 21)

def comp(tex, m):
    global img; img = img * (1 - m[..., None]) + tex * m[..., None]
def overlay(rgba):
    global img; a = np.array(rgba).astype(np.float32); al = a[..., 3:4] / 255; img = img * (1 - al) + a[..., :3] * al

comp(forest, smooth(up(grid == F, 16) + (big - .5) * .5, .35, .6))
L = Image.new('RGBA', (IW, IH)); dr = ImageDraw.Draw(L)
for _ in range(IW * IH // 26):
    x = random.random() * IW; y = random.random() * IH; l = random.uniform(2, 5); a = random.uniform(-.5, .5)
    c = random.choice([(92, 140, 58, 150), (24, 46, 22, 170), (72, 114, 48, 140), (112, 152, 70, 110)])
    dr.line([(x, y), (x + math.sin(a) * l, y - math.cos(a) * l)], fill=c, width=1)
overlay(L)
for _ in range(3200):
    tx, ty = random.randrange(W), random.randrange(H)
    if grid[ty, tx] != G: continue
    x = tx * T + random.randrange(T); y = ty * T + random.randrange(T)
    c = random.choice([(232, 210, 120), (222, 120, 150), (236, 236, 240), (160, 150, 232), (240, 160, 90)])
    for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
        if 0 <= y + dy < IH and 0 <= x + dx < IW: img[y + dy, x + dx] = c
    img[y, x] = (250, 222, 120)
img *= (1 - smooth(up(grid == WA, 10), .05, .5) * .35)[..., None]
comp(sand, smooth(up(grid == SA, 4) + (edge_noise - .5) * .5, .4, .6))
m = smooth(up(grid == D, 3.5) + (edge_noise - .5) * .7, .42, .58)
img *= (1 - smooth(up(grid == D, 6), .2, .5) * .12)[..., None]
comp(dirt, m)
PL = Image.new('RGBA', (IW, IH)); pd = ImageDraw.Draw(PL)
ys, xs = np.nonzero(grid == D)
for _ in range(len(ys) * 5):
    i = random.randrange(len(ys)); x = xs[i] * T + random.random() * T; y = ys[i] * T + random.random() * T
    r = random.uniform(1, 3.2); g = random.randint(100, 150)
    pd.ellipse([x - r, y - r * .7, x + r, y + r * .7], fill=(g - 10, g - 20, g - 34, 230))
    pd.ellipse([x - r * .6, y - r * .6, x + r * .1, y], fill=(g + 30, g + 20, g + 6, 200))
overlay(PL)
m = smooth(up(grid == WA, 3) + (edge_noise - .5) * .4, .45, .55)
foam = np.clip(1 - np.abs(m - .5) * 6, 0, 1) * (m > 0.01)
comp(water, m); img += (foam * 60)[..., None]

def slabs(size, base, var, seed, gold=0.0):
    r = random.Random(seed)
    tex = np.zeros((IH, IW, 3), np.float32); grain = fbm(IH, IW, 3, 2, seed) - .5
    Lx = Image.new('RGBA', (IW, IH)); dd = ImageDraw.Draw(Lx)
    for y0 in range(0, IH, size):
        for x0 in range(0, IW, size):
            k = r.uniform(-var, var); tex[y0:y0 + size, x0:x0 + size] = np.array(base, np.float32) + k + np.array([r.uniform(-6, 6), 0, r.uniform(-6, 8)])
            dd.rectangle([x0, y0, x0 + size - 1, y0 + 1], fill=(255, 255, 255, 40)); dd.rectangle([x0, y0, x0 + 1, y0 + size - 1], fill=(255, 255, 255, 30))
            dd.rectangle([x0, y0 + size - 3, x0 + size - 1, y0 + size - 1], fill=(0, 0, 0, 90)); dd.rectangle([x0 + size - 3, y0, x0 + size - 1, y0 + size - 1], fill=(0, 0, 0, 80))
            dd.rectangle([x0, y0 + size - 1, x0 + size - 1, y0 + size - 1], fill=(10, 10, 12, 220)); dd.rectangle([x0 + size - 1, y0, x0 + size - 1, y0 + size - 1], fill=(10, 10, 12, 220))
            if r.random() < gold:
                i = 7
                dd.rectangle([x0 + i, y0 + i, x0 + size - 1 - i, y0 + size - 1 - i], outline=(176, 146, 72, 200), width=2)
                dd.rectangle([x0 + i + 2, y0 + i + 2, x0 + size - 3 - i, y0 + size - 3 - i], outline=(60, 48, 24, 120), width=1)
            if r.random() < .3:
                px, py = x0 + r.randrange(size), y0 + r.randrange(size); pts = [(px, py)]
                for _ in range(r.randint(2, 5)): px += r.randint(-9, 9); py += r.randint(-9, 9); pts.append((px, py))
                dd.line(pts, fill=(20, 20, 22, 150), width=1)
    tex += (grain * 26)[..., None]
    la = np.array(Lx).astype(np.float32); al = la[..., 3:4] / 255
    return tex * (1 - al) + la[..., :3] * al
img *= (1 - smooth(up(np.isin(grid, [S, CB]), 4), .05, .5) * .25)[..., None]
slab = slabs(64, (104, 104, 100), 14, 5, gold=.2)
ms = up(grid == S, 0); comp(slab, ms)
# mosaico dourado circular na praça
MO = Image.new('RGBA', (IW, IH)); md = ImageDraw.Draw(MO)
cx, cy = 50.5 * T, 36.5 * T
for r_, w_ in ((250, 6), (232, 2), (150, 4)):
    md.ellipse([cx - r_, cy - r_ * .9, cx + r_, cy + r_ * .9], outline=(180, 150, 76, 170), width=w_)
for k in range(16):
    a = k * math.pi / 8; md.line([(cx + math.cos(a) * 150, cy + math.sin(a) * 135), (cx + math.cos(a) * 232, cy + math.sin(a) * 209)], fill=(160, 132, 66, 120), width=2)
overlay(MO)
def cobble_tex(seed=4):
    """calçamento de pedras arredondadas (procedural, 64×64 contínuo)"""
    r = random.Random(seed); N = 64; im = Image.new('RGB', (N, N), (58, 54, 50)); d = ImageDraw.Draw(im)
    pts = [(r.uniform(0, N), r.uniform(0, N)) for _ in range(30)]
    yy_, xx_ = np.mgrid[0:N, 0:N]; best = np.full((N, N), 1e9); sec = np.full((N, N), 1e9); idx = np.zeros((N, N), int)
    for i, (px, py) in enumerate(pts):
        for ox in (-N, 0, N):
            for oy in (-N, 0, N):
                dd = np.hypot(xx_ - px - ox, yy_ - py - oy); m = dd < best
                sec = np.where(m, best, np.minimum(sec, dd)); idx = np.where(m, i, idx); best = np.minimum(best, dd)
    edge = sec - best; base = np.array([r.uniform(110, 150) for _ in pts])[idx]
    shade = np.clip((edge - 1.2) / 5, 0, 1); hl = np.clip(1 - np.hypot(xx_ % N, yy_) * 0, 0, 1)
    col = base[..., None] * np.array([1.0, .97, .92]) * (.55 + .45 * shade[..., None])
    col = np.where((edge < 1.3)[..., None], np.array([44, 40, 38]), col)
    return col.astype(np.float32)
cob = cobble_tex()
cobt = np.tile(cob, (IH // 64 + 1, IW // 64 + 1, 1))[:IH, :IW] * .95
cobt += ((mid - .5) * 30)[..., None]
comp(cobt, up(grid == CB, 0))
moss = smooth(fbm(IH, IW, 8, 3, 33), .62, .76) * up(np.isin(grid, [S, CB]), 0) * (1 - smooth(up(np.isin(grid, [S, CB]), 9), .7, .95))
img = img * (1 - moss[..., None] * .7) + np.array([40, 70, 32], np.float32) * moss[..., None] * .7
# deque de madeira
DKI = Image.new('RGBA', (IW, IH)); dk = ImageDraw.Draw(DKI)
for y, x in zip(*np.nonzero(grid == DK)):
    for j in range(5):
        c = random.choice([(124, 88, 52), (112, 78, 46), (132, 96, 58)])
        dk.rectangle([x * T, y * T + j * 6 + 1, x * T + 31, y * T + j * 6 + 5], fill=c + (255,))
        dk.line([(x * T, y * T + j * 6 + 6), (x * T + 31, y * T + j * 6 + 6)], fill=(50, 34, 20, 255))
    dk.rectangle([x * T, y * T, x * T + 2, y * T + 31], fill=(70, 48, 28, 255))
overlay(DKI)

# ---------------------------------------------------------------- sprites
SPR = {}; OBJS = []; LIGHTS = []; FLAMES = []; NODES = []; SMOKES = []
# objetos: arte própria em 3D (arte/r3d/props3d.py)
SPR.update(P3.build())
for i, fim in enumerate(P3.flame_frames()): SPR[f'flame{i}'] = fim
def place(name, x, y, by=None, blk=None):
    s = SPR[name]; OBJS.append({'s': name, 'x': int(x), 'y': int(y), 'by': int(by if by is not None else y + s.height)})
    if blk:
        for (bx, byy) in blk: block[byy, bx] = True
def place_base(name, tx, ty, blk=True, dx=0, dy=0):
    """coloca sprite com a base no fundo do tile (tx,ty), centrado."""
    s = SPR[name]; by = (ty + 1) * T - 2 + dy; x = tx * T + 16 - s.width // 2 + dx
    OBJS.append({'s': name, 'x': x, 'y': by - s.height, 'by': by})
    if blk: block[ty, tx] = True
HOUSES = 0
SIGNS = {'anvil.png': 'iron', 'barrels10.png': 'wood2'}
def house(tx, ty, tw, th, roof, seed, sign=None, wall=((168, 150, 118), (204, 188, 154)), xmas=True, chim=True):
    global HOUSES
    HOUSES += 1; nm = f'house{HOUSES}'
    sg = SIGNS.get(os.path.basename(sign[0])) if sign else None
    im, wins, chimney, fy = P3.render_house(tw, th, roof, wall, seed, sign=sg, chim=chim, xmas=xmas)
    by = (ty + th) * T; y0 = by + 4 - fy; x0 = tx * T + (tw * T - im.width) // 2
    for wx, wy in wins: LIGHTS.append({'x': int(x0 + wx), 'y': int(y0 + wy), 'r': 70, 'c': [255, 180, 90], 'f': 0, 'n': 1})
    if chimney: SMOKES.append({'x': int(x0 + chimney[0]), 'y': int(y0 + chimney[1])})
    SPR[nm] = im; OBJS.append({'s': nm, 'x': int(x0), 'y': int(y0), 'by': by, 'occ': 1})
    block[ty:ty + th, tx:tx + tw] = True
    return (tx + tw // 2, ty + th)  # porta
def temple(tx, ty, tw, th):
    im, wins, fy = P3.render_temple(); by = (ty + th) * T; y0 = by + 4 - fy; x0 = tx * T + (tw * T - im.width) // 2
    for wx, wy in wins: LIGHTS.append({'x': int(x0 + wx), 'y': int(y0 + wy), 'r': 80, 'c': [255, 190, 110], 'f': 0, 'n': 1})
    SPR['temple'] = im; OBJS.append({'s': 'temple', 'x': int(x0), 'y': int(y0), 'by': by, 'occ': 1}); block[ty:ty + th, tx:tx + tw] = True
fo = SPR['fountain']; by_ = 39 * T - 6; OBJS.append({'s': 'fountain', 'x': 48 * T - 13 + 80 - fo.width // 2, 'y': by_ - fo.height + 8, 'by': by_}); block[34:39, 48:53] = True

def brazier(tx, ty, col=(255, 170, 80)):
    s = SPR['pillar']; x = tx * T + 16 - s.width // 2; y = (ty + 1) * T - s.height
    OBJS.append({'s': 'pillar', 'x': x, 'y': y, 'by': (ty + 1) * T}); block[ty, tx] = True
    FLAMES.append({'x': tx * T + 16, 'y': y + 8, 'k': 'fire'}); LIGHTS.append({'x': tx * T + 16, 'y': y + 6, 'r': 190, 'c': list(col), 'f': 1})
def lamp(tx, ty):
    s = SPR['lamp0']; place_base('lamp0', tx, ty); LIGHTS.append({'x': tx * T + 16, 'y': (ty + 1) * T - s.height + 14, 'r': 150, 'c': [255, 210, 140], 'f': 0, 'n': 1})

# ---------------------------------------------------------------- construções
temple(42, 12, 17, 10)
place_base('lionL', 46, 22); place_base('lionR', 54, 22)
for p in [(38, 23), (62, 23), (38, 46), (62, 46), (36, 34), (64, 34), (36, 38), (64, 38)]: brazier(*p)
for p in [(48, 47), (52, 47)]: brazier(*p)
# casas residenciais
roofs = [(170, 70, 52), (150, 62, 50), (176, 84, 56), (140, 70, 60), (120, 90, 60), (96, 110, 70), (80, 90, 120), (160, 100, 60)]
walls2 = [((168, 150, 118), (204, 188, 154)), ((150, 150, 160), (196, 196, 206)), ((176, 140, 110), (214, 180, 150))]
k = 0
for x in (8, 16, 26):
    house(x, 4, 7, 6, roofs[k % 8], 20 + k, wall=walls2[k % 3]); k += 1
for x in (62, 70, 84):
    house(x, 4, 7, 6, roofs[k % 8], 20 + k, wall=walls2[k % 3]); k += 1
for x in (8, 26):
    house(x, 17, 7, 6, roofs[k % 8], 20 + k, wall=walls2[k % 3]); k += 1
for x in (62, 84):
    house(x, 17, 7, 6, roofs[k % 8], 20 + k, wall=walls2[k % 3]); k += 1
for x in (36, 56):
    house(x, 49, 7, 6, roofs[k % 8], 20 + k, wall=walls2[k % 3]); k += 1
house(62, 59, 7, 6, roofs[k % 8], 40); k += 1
# distrito dos artesãos (oeste)
fd = house(24, 26, 8, 7, (90, 80, 76), 51, sign=('anvil.png',), wall=((140, 120, 110), (176, 156, 140)))
place_base('anvil', 27, 33, dx=0); place_base('barrels10', 25, 33); place_base('crates0', 31, 33, blk=True)
brazier(32, 32, (255, 140, 60))
ad = house(24, 39, 8, 7, (70, 120, 70), 52, wall=((150, 166, 130), (190, 204, 168)))
place_base('cauldron', 32, 46)
for i, x in enumerate(range(24, 31, 2)):
    nm = f'beds{i % 4}'; place_base(nm, x, 48); NODES.append({'k': 'erva', 'x': x, 'y': 48, 't': i % 2})
for i, x in enumerate(range(24, 31, 2)):
    nm = f'beds{(i + 1) % 4}'; place_base(nm, x, 51); NODES.append({'k': 'erva', 'x': x, 'y': 51, 't': (i + 1) % 2})
jd = house(8, 26, 7, 7, (110, 60, 140), 53, wall=((160, 150, 170), (200, 190, 210)))
place_base('well0', 14, 41)
# mercado (leste)
STALLS = [('stall_p', 67, 31), ('stall_g', 72, 31), ('stall_f', 77, 31), ('stall_t', 67, 41), ('stall_c', 72, 41), ('stall_f', 82, 41)]
for nm, x, y in STALLS:
    s = SPR[nm]; OBJS.append({'s': nm, 'x': x * T, 'y': (y + 1) * T - s.height, 'by': (y + 1) * T}); block[y - 1:y + 1, x:x + 3] = True
for p in [(66, 33), (70, 33), (75, 33), (66, 39), (71, 39), (76, 39), (81, 39)]:
    nm = random.choice([f'barrels1{i}' for i in range(4)] + [f'barrels2{i}' for i in range(7)] + ['crates0'])
    if nm in SPR: place_base(nm, *p)
# cercado dos pets
for x in range(82, 92): OBJS.append({'s': 'fenceH', 'x': x * T, 'y': 23 * T + 4, 'by': 24 * T}); block[23, x] = True
for x in list(range(82, 85)) + list(range(88, 92)): OBJS.append({'s': 'fenceH', 'x': x * T, 'y': 31 * T + 4, 'by': 32 * T}); block[31, x] = True
for y in range(23, 32): OBJS.append({'s': 'fenceV', 'x': 82 * T, 'y': y * T - 12, 'by': (y + 1) * T}); OBJS.append({'s': 'fenceV', 'x': 92 * T - 4, 'y': y * T - 12, 'by': (y + 1) * T}); block[y, 81] = True; block[y, 92] = True
place_base('hay0', 90, 25)
# portal das dungeons
s = SPR['portal']; OBJS.append({'s': 'portal', 'x': 89 * T, 'y': 35 * T - s.height + 16, 'by': 35 * T + 16}); block[32:35, 89:93] = True
PORTAL = {'x': 91 * T, 'y': 35 * T - 70, 'tx': 90, 'ty': 35}
LIGHTS.append({'x': 91 * T, 'y': 34 * T - 30, 'r': 240, 'c': [180, 110, 255], 'f': 1})
# taverna
td_ = house(54, 59, 7, 7, (150, 80, 40), 60, sign=('barrels10.png',)); place_base('stove', 53, 66); place_base('bench', 57, 67, blk=False); place_base('barrels20', 61, 66)
# pedreira
for i, (x, y) in enumerate([(78, 62), (81, 60), (85, 61), (88, 63), (80, 66), (84, 68), (88, 67), (76, 66)]):
    nm = ['boulder0', 'gcry1', 'mboulder0', 'bcry1', 'rcluster0', 'pcry1', 'boulder0', 'rcry1'][i]
    if nm in SPR: place_base(nm, x, y); NODES.append({'k': 'min', 'x': x, 'y': y, 't': i % 3})
place_base('carts0', 90, 59); place_base('carts1', 82, 71); place_base('tent0', 75, 71)
# lago
place('rowboat0', 13 * T, 61 * T, 62 * T); place('rowboat1', 17 * T, 67 * T, 68 * T)
for (x, y) in [(23, 65), (24, 65), (22, 64), (25, 64)]:
    if grid[y, x] == WA: NODES.append({'k': 'pesca', 'x': x, 'y': y, 't': 0})
# árvores de Natal e enfeites da praça
place_base('xtree0', 50, 28); LIGHTS.append({'x': 50 * T + 16, 'y': 27 * T, 'r': 150, 'c': [255, 120, 120], 'f': 1, 'x2': 1})
for p in [(40, 25), (60, 25), (40, 44), (60, 44)]: place_base('sword0' if p[1] < 30 else 'goddess0', *p)
for p in [(44, 25), (56, 25), (44, 44), (56, 44)]: place_base('urn0', *p)
for p in [(43, 31), (57, 31), (43, 41), (57, 41)]: place_base('bench', *p, blk=False)
for x in range(37, 64, 4):
    for y in (21,):
        if grid[y, x] == S: pass
# postes de luz nas avenidas
for x in list(range(8, 34, 6)) + list(range(66, 94, 6)):
    lamp(x, 34); lamp(x + 3, 38)
for y in range(50, 74, 6): lamp(48, y); lamp(52, y + 3)

# ---------------------------------------------------------------- vegetação
nonG = ~np.isin(grid, [G, F]); dist = distance_transform_edt(~nonG)
taken = block.copy()
TREES = ['big1', 'big2', 'big3', 'big4', 'oak', 'pine0', 'pine1', 'pine2', 'tall0', 'tall1', 'tall2', 'tall3', 'maple0']
CITYT = ['oak', 'apple0', 'cherry0', 'tall3', 'big1', 'tall0', 'maple0', 'apple0', 'cherry0']
treebase = np.zeros((H, W), bool); shadows = []
cells = [(y, x) for y in range(H) for x in range(W)]; random.shuffle(cells)
for (y, x) in cells:
    if grid[y, x] not in (G, F) or taken[y, x] or dist[y, x] < 1.6: continue
    forest_ = grid[y, x] == F
    p = .55 if forest_ else .045
    if random.random() > p: continue
    if treebase[max(0, y - 2):y + 3, max(0, x - 1):x + 2].any(): continue
    if taken[max(0, y - 1):y + 2, max(0, x - 1):x + 2].any() and not forest_: continue
    nm = random.choice(TREES if forest_ else CITYT)
    if nm not in SPR: continue
    s = SPR[nm]; by = (y + 1) * T - 4
    OBJS.append({'s': nm, 'x': x * T + 16 - s.width // 2, 'y': by - s.height, 'by': by, 'occ': 1})
    block[y, x] = True; treebase[y, x] = True; shadows.append((x * T + 22, by - 4, s.width * .36, 11))
deco = [f'flowering{i}' for i in range(24)] + [f'mixed{i}' for i in range(1, 13)] + [f'bush{i}' for i in range(10)] + ['planted1', 'potted0', 'potted1']
deco = [d for d in deco if d in SPR]
for _ in range(1500):
    y, x = random.randrange(2, H - 2), random.randrange(2, W - 2)
    if grid[y, x] not in (G, F) or block[y, x] or dist[y, x] < 1: continue
    nm = random.choice(deco) if random.random() < .8 else random.choice(['tgrass0', 'tgrass1'])
    if nm.startswith('tgrass') and dist[y, x] < 2.5: continue
    s = SPR[nm]; px = x * T + random.randrange(-6, 6) + 16 - s.width // 2; by = (y + 1) * T - random.randrange(0, 8)
    OBJS.append({'s': nm, 'x': px, 'y': by - s.height, 'by': by - (12 if 'grass' in nm or 'bed' in nm else 0)})
    if s.width > 60 and s.height > 40: block[y, x] = True

# sombras
SH = Image.new('L', (IW, IH), 0); sd = ImageDraw.Draw(SH)
for x, y, rx, ry in shadows: sd.ellipse([x - rx, y - ry, x + rx, y + ry], fill=120)
for o in OBJS:
    s = SPR[o['s']]
    if o['s'].startswith('house') or o['s'] == 'temple': sd.rectangle([o['x'] + 8, o['by'] - 4, o['x'] + s.width + 10, o['by'] + 14], fill=110)
    elif o['s'] in ('pillar', 'lionL', 'lionR', 'fountain', 'portal', 'xtree0', 'sword0', 'goddess0', 'well0') or o['s'].startswith('stall'):
        sd.ellipse([o['x'] - 2, o['by'] - 12, o['x'] + s.width + 8, o['by'] + 6], fill=110)
SH = SH.filter(ImageFilter.GaussianBlur(5)); img *= (1 - np.array(SH).astype(np.float32) / 255 * .6)[..., None]
Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(OUT + '/city.jpg', quality=85)
Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).resize((W * 4, H * 4), Image.LANCZOS).save(OUT + '/city_mini.jpg', quality=85)

# ---------------------------------------------------------------- atlas
names = sorted(SPR, key=lambda k: -SPR[k].height); AW = 2048; x = y = 0; rowh = 0; rects = {}
for k in names:
    s = SPR[k]
    if x + s.width > AW: x = 0; y += rowh + 2; rowh = 0
    rects[k] = [x, y, s.width, s.height]; x += s.width + 2; rowh = max(rowh, s.height)
A = Image.new('RGBA', (AW, y + rowh + 2))
for k, r in rects.items(): A.alpha_composite(SPR[k], (r[0], r[1]))
A.save(OUT + '/city_atlas.png')

NPCS = [
    {'id': 'mirela', 'n': 'Anciã Mirela', 'r': 'Missões diárias', 'x': 50, 'y': 23, 'dir': 0},
    {'id': 'noel', 'n': 'Noel', 'r': 'Evento de Natal', 'x': 52, 'y': 29, 'dir': 0},
    {'id': 'tobias', 'n': 'Tobias', 'r': 'Poções e suprimentos', 'x': 68, 'y': 29, 'dir': 0},
    {'id': 'safira', 'n': 'Safira', 'r': 'Joalheira · gemas', 'x': 73, 'y': 29, 'dir': 0},
    {'id': 'marta', 'n': 'Marta', 'r': 'Frutas e quitutes', 'x': 78, 'y': 29, 'dir': 0},
    {'id': 'brasa', 'n': 'Mestre Brasa', 'r': 'Ferreiro · forja', 'x': 29, 'y': 34, 'dir': 0},
    {'id': 'lira', 'n': 'Lira', 'r': 'Alquimista', 'x': 31, 'y': 47, 'dir': 2},
    {'id': 'hiro', 'n': 'Mestre Hiro', 'r': 'Taverna · culinária', 'x': 56, 'y': 67, 'dir': 0},
    {'id': 'tome', 'n': 'Velho Tomé', 'r': 'Pescador', 'x': 24, 'y': 62, 'dir': 2},
    {'id': 'durga', 'n': 'Durga', 'r': 'Mineira', 'x': 82, 'y': 64, 'dir': 0},
    {'id': 'kaia', 'n': 'Kaia', 'r': 'Mestra das Feras', 'x': 86, 'y': 32, 'dir': 0},
    {'id': 'valeria', 'n': 'Valéria', 'r': 'Guardiã das Dungeons', 'x': 88, 'y': 36, 'dir': 0},
    {'id': 'bruno', 'n': 'Guarda Bruno', 'r': 'Sentinela', 'x': 12, 'y': 34, 'dir': 0},
    {'id': 'safira2', 'n': 'Elandra', 'r': 'Aparência e estilo', 'x': 11, 'y': 33, 'dir': 0},
]
NPCS = [n for n in NPCS if n['id'] != 'safira2'] + [{'id': 'elandra', 'n': 'Elandra', 'r': 'Aparência e estilo', 'x': 15, 'y': 34, 'dir': 0}]
for n in NPCS: block[n['y'], n['x']] = False
ROAM = [[38, 26, 62, 46], [8, 35, 34, 37], [66, 35, 92, 37], [49, 48, 51, 72]]
J = {'W': W, 'H': H, 'T': T, 'block': [''.join('1' if b else '0' for b in row) for row in block],
     'grid': [''.join(str(v) for v in row) for row in grid], 'rects': rects, 'objs': OBJS, 'lights': LIGHTS, 'flames': FLAMES,
     'smokes': SMOKES, 'water': [[int(x), int(y)] for y, x in zip(*np.nonzero(grid == WA))], 'npcs': NPCS, 'nodes': NODES,
     'portal': PORTAL, 'start': [50, 42], 'roam': ROAM}
json.dump(J, open(OUT + '/city.json', 'w'), separators=(',', ':'), ensure_ascii=False, default=int)
print('objs', len(OBJS), 'atlas', A.size, 'nodes', len(NODES), 'lights', len(LIGHTS))
