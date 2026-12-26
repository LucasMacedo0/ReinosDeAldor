"""Gera a cidade grande de Aldor: chão pré-renderizado, atlas de objetos e city.json."""
import numpy as np, json, random, math, os
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter, distance_transform_edt, label, find_objects

OUT = '/home/claude/aldor3/assets'
os.makedirs(OUT, exist_ok=True)
ST = '/home/claude/assets/stendhal/data/maps/tileset/'
TM = '/home/claude/assets/tmwa-client-data/graphics/tiles/'
PR = '/home/claude/build/props/'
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
cob = np.array(Image.open(ST + 'ground/cobblestones.png').convert('RGB')).astype(np.float32)
cobt = np.tile(cob, (IH // 64 + 1, IW // 64 + 1, 1))[:IH, :IW] * .78 * np.array([1, .98, .94])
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
def clean(im):
    a = np.array(im.convert('RGBA')); bad = (a[..., 0] > 190) & (a[..., 1] < 90) & (a[..., 2] > 140); a[bad] = 0; return Image.fromarray(a)
def bbox(im):
    b = im.getbbox(); return im.crop(b) if b else im
def main_comp(im):
    a = np.array(im); lab_, n_ = label(a[..., 3] > 0, structure=np.ones((3, 3)))
    if n_ > 1:
        sizes = np.bincount(lab_.ravel()); sizes[0] = 0; a[lab_ != sizes.argmax()] = 0
    return Image.fromarray(a)
def add(name, im): SPR[name] = bbox(main_comp(clean(im)))
def prop(name, file=None): SPR[name] = Image.open(PR + (file or name) + '.png').convert('RGBA')
tg = Image.open(ST + 'plant/tree/tree_green.png'); td = Image.open(ST + 'plant/tree/tree_darkgreen.png')
add('big1', tg.crop((96, 0, 256, 176))); add('big2', td.crop((96, 0, 256, 176)))
add('big3', tg.crop((96, 176, 256, 352))); add('big4', td.crop((96, 176, 256, 352)))
add('oak', Image.open(ST + 'plant/tree/oak_tree.png'))
ev = Image.open(ST + 'plant/tree/evergreen.png')
for i in range(3): add(f'pine{i}', ev.crop((14, i * 128, 96, i * 128 + 128)))
tl = Image.open(ST + 'plant/tree/taller_trees.png')
for i in range(4): add(f'tall{i}', tl.crop((i * 64, 0, i * 64 + 64, 128)))
bu = Image.open(ST + 'plant/bush/bushes.png')
for i in range(10): add(f'bush{i}', bu.crop(((i % 5) * 32, (i // 5) * 32, (i % 5) * 32 + 32, (i // 5) * 32 + 32)))
tgr = Image.open(ST + 'ground/tall_grass.png'); add('tgrass0', tgr.crop((0, 0, 80, 96))); add('tgrass1', tgr.crop((80, 0, 160, 96)))
li = Image.open(ST + 'item/statue/lion_statues.png'); add('lionL', li.crop((0, 0, 64, 64))); add('lionR', li.crop((0, 64, 64, 128)))
fl = Image.open(ST + 'ground/fire/flame_large.png').convert('RGBA')
for i in range(4): SPR[f'flame{i}'] = fl.crop((i * 32, 0, i * 32 + 32, 64))
for n in ['lamp0', 'apple0', 'cherry0', 'maple0', 'xtree0', 'wreath0', 'wreath1', 'holly0', 'sword0', 'goddess0', 'sdragon0', 'urn0', 'potted0', 'potted1', 'well0', 'hay0', 'carts0', 'carts1', 'tent0',
          'beds0', 'beds1', 'beds2', 'beds3', 'fbed0', 'sfbed0', 'sfbed20', 'bcry1', 'gcry1', 'grcry1', 'pcry1', 'rcry1', 'bcry0', 'gcry0', 'pcry0', 'rcry0', 'boulder0', 'mboulder0', 'rcluster0',
          'crates0', 'chest20', 'chest21', 'rowboat0', 'rowboat1', 'planted1', 'planted0', 'planted3'] + [f'barrels1{i}' for i in range(4)] + [f'barrels2{i}' for i in range(7)] + [f'flowering{i}' for i in range(0, 24)] + [f'mixed{i}' for i in range(1, 13)]:
    if os.path.exists(PR + n + '.png'): prop(n)
castle = Image.open(TM + 'castle1.png').convert('RGBA')

def shingles(w, h, base, seed, dark=1.0):
    r = random.Random(seed); im = Image.new('RGBA', (w, h)); d = ImageDraw.Draw(im); rows = h // 7 + 1
    for j in range(rows):
        y = j * 7; off = (j % 2) * 6; t = j / max(1, rows - 1)
        for x in range(-12 + off, w + 12, 12):
            k = r.uniform(-14, 14); c = [int(np.clip((v + k) * (0.72 + .38 * t) * dark, 0, 255)) for v in base]
            d.rounded_rectangle([x, y, x + 11, y + 9], 4, fill=tuple(c) + (255,))
            d.line([(x + 2, y + 1), (x + 9, y + 1)], fill=tuple(min(255, v + 40) for v in c) + (160,))
            d.line([(x, y + 8), (x + 11, y + 8)], fill=(0, 0, 0, 90))
    return im
def plaster(w, h, seed, c1=(168, 150, 118), c2=(204, 188, 154)):
    n = fbm(h, w, 6, 3, seed); a = np.zeros((h, w, 4), np.uint8); a[..., :3] = np.clip(lerp(c1, c2, n), 0, 255); a[..., 3] = 255; return Image.fromarray(a)
def door(w=34, h=56):
    im = Image.new('RGBA', (w, h)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, w - 1, h + 20], 16, fill=(60, 46, 36, 255)); d.rounded_rectangle([3, 3, w - 4, h + 20], 13, fill=(104, 70, 40, 255))
    for x in range(5, w - 4, 6): d.line([(x, 6), (x, h)], fill=(78, 50, 28, 255), width=1)
    for y in (16, 40): d.rectangle([3, y, w - 4, y + 3], fill=(48, 44, 44, 255))
    d.ellipse([w - 11, h // 2, w - 7, h // 2 + 4], fill=(200, 170, 90, 255)); return im
def lit(wi):
    a = np.array(wi).astype(np.float32); glass = (a[..., 2] > a[..., 0] + 20) & (a[..., 3] > 0)
    a[glass, 0] = 255; a[glass, 1] = 196 + a[glass, 1] * .1; a[glass, 2] = 96; return Image.fromarray(a.clip(0, 255).astype(np.uint8))
winl = lit(castle.crop((352, 96, 384, 128)))
stone = castle.crop((0, 128, 160, 160))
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
def house(tx, ty, tw, th, roof, seed, sign=None, wall=((168, 150, 118), (204, 188, 154)), xmas=True, chim=True):
    global HOUSES
    HOUSES += 1; nm = f'house{HOUSES}'
    w = tw * T; h = th * T; im = Image.new('RGBA', (w, h + 6)); wall_h = 84; roof_h = h - wall_h + 10; base_y = h - wall_h
    im.alpha_composite(plaster(w - 12, wall_h, seed, *wall), (6, base_y)); d = ImageDraw.Draw(im)
    for x in [6] + list(range(w // 2 - 3, w // 2 - 2)) + [w - 12]: d.rectangle([x, base_y, x + 5, h], fill=(70, 46, 30, 255))
    for x in range(6 + 64, w - 40, 64): d.rectangle([x, base_y, x + 5, h], fill=(70, 46, 30, 255))
    d.rectangle([6, base_y + 34, w - 7, base_y + 39], fill=(70, 46, 30, 255))
    for x in range(6, w - 6, 160): im.alpha_composite(stone.crop((0, 0, min(160, w - 6 - x), 26)), (x, h - 26))
    dw = door(); dx = (w - dw.width) // 2; im.alpha_composite(dw, (dx, h - dw.height))
    wins = [w // 4 - 16, 3 * w // 4 - 16] if tw <= 7 else [w // 6 - 16, w // 3 - 8, 2 * w // 3 - 24, 5 * w // 6 - 16]
    for wx in wins:
        if abs(wx + 16 - w // 2) < 30: continue
        im.alpha_composite(winl, (wx, base_y + 4)); LIGHTS.append({'x': tx * T + wx + 16, 'y': ty * T + base_y + 20, 'r': 70, 'c': [255, 180, 90], 'f': 0, 'n': 1})
    sh = shingles(w, roof_h, roof, seed)
    m = Image.new('L', (w, roof_h), 0); ImageDraw.Draw(m).polygon([(14, 0), (w - 14, 0), (w, roof_h), (0, roof_h)], fill=255)
    rr = Image.new('RGBA', (w, roof_h)); rr.paste(sh, (0, 0), m); im.alpha_composite(rr, (0, 0)); d = ImageDraw.Draw(im)
    d.line([(14, 1), (w - 14, 1)], fill=(60, 30, 22, 255), width=4)
    d.line([(14, 0), (0, roof_h)], fill=(52, 34, 24, 255), width=4); d.line([(w - 14, 0), (w, roof_h)], fill=(52, 34, 24, 255), width=4)
    d.rectangle([0, roof_h - 3, w, roof_h], fill=(40, 26, 18, 255))
    if chim:
        cx = w * 3 // 4; d.rectangle([cx, 0, cx + 16, 22], fill=(96, 88, 84, 255)); d.rectangle([cx - 2, 0, cx + 18, 5], fill=(70, 64, 62, 255))
        SMOKES.append({'x': tx * T + cx + 8, 'y': ty * T - 2})
    if xmas and 'wreath0' in SPR:
        wr = SPR['wreath0']; im.alpha_composite(wr, (w // 2 - wr.width // 2, h - 70))
    if xmas and 'holly0' in SPR:
        hg = SPR['holly0']
        for x in range(10, w - hg.width, hg.width + 10): im.alpha_composite(hg, (x, roof_h - 6))
    if sign:
        sg = Image.new('RGBA', (40, 30)); s2 = ImageDraw.Draw(sg)
        s2.rectangle([18, 0, 21, 6], fill=(50, 40, 30, 255)); s2.rounded_rectangle([0, 6, 39, 29], 4, fill=(96, 64, 36, 255), outline=(40, 28, 18, 255), width=2)
        si = Image.open(sign[0]).convert('RGBA').resize((20, 20)) if os.path.exists(sign[0]) else None
        if si: sg.alpha_composite(si, (10, 8))
        im.alpha_composite(sg, (dx - 44, h - 70))
    SPR[nm] = im; OBJS.append({'s': nm, 'x': tx * T, 'y': ty * T, 'by': (ty + th) * T, 'occ': 1})
    block[ty:ty + th, tx:tx + tw] = True
    return (tx + tw // 2, ty + th)  # porta

def temple(tx, ty, tw, th):
    w, h = tw * T, th * T; im = Image.new('RGBA', (w, h)); wall_h = 170
    bt = castle.crop((0, 96, 160, 192))
    for y in range(h - wall_h, h, 96):
        for x in range(0, w, 160): im.alpha_composite(bt.crop((0, 0, min(160, w - x), min(96, h - y))), (x, y))
    gate = castle.crop((224, 256, 384, 416)); im.alpha_composite(gate.crop((0, 10, 160, 160)), ((w - 160) // 2, h - 150))
    tall = lit(bbox(castle.crop((352, 128, 384, 256))))
    for wx in (36, 96, 156, w - 188, w - 128, w - 68):
        im.alpha_composite(tall, (wx, h - wall_h + 20)); LIGHTS.append({'x': tx * T + wx + 16, 'y': ty * T + h - wall_h + 54, 'r': 80, 'c': [255, 190, 110], 'f': 0, 'n': 1})
    roof_h = h - wall_h + 8; sh = shingles(w, roof_h, (78, 92, 112), 9)
    m = Image.new('L', (w, roof_h), 0); ImageDraw.Draw(m).polygon([(30, 0), (w - 30, 0), (w, roof_h), (0, roof_h)], fill=255)
    rr = Image.new('RGBA', (w, roof_h)); rr.paste(sh, (0, 0), m); im.alpha_composite(rr, (0, 0)); d = ImageDraw.Draw(im)
    d.line([(30, 1), (w - 30, 1)], fill=(40, 44, 54, 255), width=5); d.rectangle([0, roof_h - 4, w, roof_h], fill=(36, 34, 40, 255))
    d.line([(30, 0), (0, roof_h)], fill=(40, 44, 54, 255), width=5); d.line([(w - 30, 0), (w, roof_h)], fill=(40, 44, 54, 255), width=5)
    # torre do sino
    bx = w // 2 - 26; d.rectangle([bx, -0, bx + 52, 40], fill=(120, 116, 106, 255)); d.rectangle([bx + 14, 8, bx + 38, 34], fill=(30, 26, 24, 255)); d.ellipse([bx + 18, 14, bx + 34, 30], fill=(200, 168, 80, 255))
    SPR['temple'] = im; OBJS.append({'s': 'temple', 'x': tx * T, 'y': ty * T, 'by': (ty + th) * T, 'occ': 1}); block[ty:ty + th, tx:tx + tw] = True

def fountain():
    w = 160; im = Image.new('RGBA', (w, 170)); d = ImageDraw.Draw(im)
    d.ellipse([2, 50, 158, 166], fill=(60, 60, 66, 255)); d.ellipse([4, 44, 156, 156], fill=(158, 152, 140, 255))
    d.ellipse([16, 56, 144, 144], fill=(100, 98, 92, 255)); d.ellipse([20, 60, 140, 138], fill=(32, 84, 108, 255)); d.ellipse([34, 72, 126, 128], fill=(44, 104, 130, 255))
    for k in range(12):
        a = k * math.pi / 6; d.ellipse([80 + math.cos(a) * 70 - 5, 100 + math.sin(a) * 50 - 4, 80 + math.cos(a) * 70 + 5, 100 + math.sin(a) * 50 + 4], fill=(184, 178, 164, 255))
    d.rectangle([72, 30, 88, 100], fill=(164, 160, 150, 255)); d.rectangle([72, 30, 76, 100], fill=(196, 192, 180, 255))
    d.ellipse([50, 22, 110, 46], fill=(150, 146, 136, 255)); d.ellipse([56, 26, 104, 40], fill=(44, 104, 128, 255))
    d.rectangle([76, 2, 84, 28], fill=(170, 166, 156, 255)); d.ellipse([70, 0, 90, 12], fill=(200, 170, 80, 255))
    return im
SPR['fountain'] = fountain(); OBJS.append({'s': 'fountain', 'x': 48 * T - 16 + 3, 'y': 34 * T - 40, 'by': 39 * T - 6}); block[34:39, 48:53] = True

def pillar(h=46):
    im = Image.new('RGBA', (30, h + 12)); d = ImageDraw.Draw(im); c1, c2, c3 = (150, 144, 134), (112, 108, 102), (190, 184, 172)
    d.rectangle([4, h - 2, 26, h + 10], fill=c2 + (255,)); d.rectangle([7, 14, 23, h], fill=c1 + (255,)); d.rectangle([7, 14, 10, h], fill=c3 + (255,))
    d.rectangle([20, 14, 23, h], fill=c2 + (255,)); d.rectangle([2, 6, 28, 15], fill=c2 + (255,)); d.ellipse([1, 0, 29, 12], fill=(40, 30, 24, 255)); d.ellipse([4, 2, 26, 9], fill=(230, 120, 40, 255))
    return im
SPR['pillar'] = pillar()
def brazier(tx, ty, col=(255, 170, 80)):
    s = SPR['pillar']; x = tx * T + 1; y = (ty + 1) * T - s.height
    OBJS.append({'s': 'pillar', 'x': x, 'y': y, 'by': (ty + 1) * T}); block[ty, tx] = True
    FLAMES.append({'x': tx * T + 16, 'y': y + 6, 'k': 'fire'}); LIGHTS.append({'x': tx * T + 16, 'y': y + 4, 'r': 190, 'c': list(col), 'f': 1})
def lamp(tx, ty):
    s = SPR['lamp0']; place_base('lamp0', tx, ty); LIGHTS.append({'x': tx * T + 16, 'y': (ty + 1) * T - s.height + 8, 'r': 150, 'c': [255, 210, 140], 'f': 0, 'n': 1})
def stall(name, colors, goods):
    w, h = 96, 100; im = Image.new('RGBA', (w, h)); d = ImageDraw.Draw(im)
    for x in (6, w - 12): d.rectangle([x, 26, x + 6, h - 4], fill=(86, 58, 34, 255))
    d.rectangle([2, 62, w - 3, h - 2], fill=(110, 76, 44, 255)); d.rectangle([2, 62, w - 3, 67], fill=(140, 100, 60, 255))
    for x in range(4, w - 4, 10): d.line([(x, 68), (x, h - 3)], fill=(84, 56, 32, 255))
    for i, x in enumerate(range(0, w, 12)):
        d.polygon([(x, 6), (x + 12, 6), (x + 12, 30), (x + 6, 36), (x, 30)], fill=colors[i % 2] + (255,))
    d.rectangle([0, 0, w, 8], fill=tuple(max(0, c - 40) for c in colors[0]) + (255,))
    r = random.Random(hash(name) & 0xffff)
    for i in range(9):
        gx = 8 + i * 9 + r.randint(-1, 1); gc = goods[i % len(goods)]
        d.rounded_rectangle([gx, 48, gx + 6, 61], 2, fill=gc + (255,)); d.rectangle([gx + 2, 44, gx + 4, 48], fill=(200, 190, 170, 255)); d.point((gx + 1, 51), fill=(255, 255, 255, 255))
    SPR[name] = im
def bench():
    im = Image.new('RGBA', (60, 30)); d = ImageDraw.Draw(im)
    for x in (4, 50): d.rectangle([x, 16, x + 6, 29], fill=(60, 56, 54, 255))
    d.rectangle([0, 12, 59, 19], fill=(124, 86, 50, 255)); d.rectangle([0, 2, 59, 8], fill=(112, 78, 46, 255)); d.rectangle([0, 12, 59, 13], fill=(150, 110, 70, 255))
    return im
SPR['bench'] = bench()
def anvil():
    im = Image.new('RGBA', (40, 30)); d = ImageDraw.Draw(im)
    d.rectangle([12, 16, 28, 29], fill=(70, 50, 32, 255)); d.polygon([(2, 4), (34, 4), (38, 8), (30, 14), (8, 14)], fill=(70, 72, 80, 255)); d.line([(4, 5), (34, 5)], fill=(140, 144, 156, 255))
    return im
SPR['anvil'] = anvil()
def cauldron():
    im = Image.new('RGBA', (48, 40)); d = ImageDraw.Draw(im)
    d.ellipse([4, 8, 44, 40], fill=(30, 30, 34, 255)); d.ellipse([6, 6, 42, 18], fill=(50, 50, 56, 255)); d.ellipse([9, 8, 39, 16], fill=(90, 220, 120, 255))
    for x in (8, 38): d.rectangle([x, 34, x + 3, 39], fill=(30, 30, 34, 255))
    return im
SPR['cauldron'] = cauldron()
def stove():
    im = Image.new('RGBA', (64, 56)); d = ImageDraw.Draw(im)
    d.rectangle([2, 14, 61, 55], fill=(110, 100, 92, 255)); d.rectangle([2, 14, 61, 20], fill=(140, 130, 120, 255)); d.rounded_rectangle([16, 30, 48, 52], 10, fill=(30, 20, 16, 255))
    d.ellipse([20, 2, 44, 18], fill=(40, 40, 44, 255))
    return im
SPR['stove'] = stove()
def portal():
    im = Image.new('RGBA', (128, 176)); d = ImageDraw.Draw(im)
    for x in (0, 96):
        d.rectangle([x + 4, 40, x + 28, 172], fill=(90, 84, 98, 255)); d.rectangle([x + 4, 40, x + 9, 172], fill=(130, 124, 140, 255)); d.rectangle([x, 160, x + 32, 176], fill=(70, 66, 76, 255))
        for y in range(52, 160, 24): d.line([(x + 4, y), (x + 28, y)], fill=(60, 56, 66, 255))
    d.pieslice([4, 0, 124, 100], 180, 360, fill=(90, 84, 98, 255)); d.pieslice([28, 24, 100, 90], 180, 360, fill=(0, 0, 0, 0))
    d.rectangle([28, 56, 100, 172], fill=(20, 8, 40, 255)); d.pieslice([28, 24, 100, 90], 180, 360, fill=(20, 8, 40, 255))
    for k in range(9):
        a = math.pi + k * math.pi / 8; d.ellipse([64 + math.cos(a) * 54 - 4, 50 + math.sin(a) * 46 - 4, 64 + math.cos(a) * 54 + 4, 50 + math.sin(a) * 46 + 4], fill=(190, 140, 255, 255))
    return im
SPR['portal'] = portal()
def fence_h():
    im = Image.new('RGBA', (32, 30)); d = ImageDraw.Draw(im); d.rectangle([0, 8, 31, 12], fill=(120, 84, 48, 255)); d.rectangle([0, 18, 31, 22], fill=(108, 74, 42, 255))
    d.rectangle([2, 2, 6, 29], fill=(96, 64, 36, 255)); d.rectangle([2, 2, 6, 4], fill=(140, 100, 60, 255)); return im
def fence_v():
    im = Image.new('RGBA', (10, 44)); d = ImageDraw.Draw(im); d.rectangle([2, 0, 7, 43], fill=(96, 64, 36, 255)); d.rectangle([2, 0, 7, 2], fill=(140, 100, 60, 255)); return im
SPR['fenceH'] = fence_h(); SPR['fenceV'] = fence_v()
stall('stall_p', [(170, 40, 40), (236, 226, 210)], [(220, 60, 60), (60, 110, 230), (240, 200, 70)])
stall('stall_g', [(60, 60, 160), (236, 226, 210)], [(200, 40, 60), (40, 120, 220), (40, 180, 90), (230, 190, 40), (160, 70, 200)])
stall('stall_f', [(40, 120, 60), (236, 226, 210)], [(230, 120, 40), (200, 40, 40), (240, 220, 80)])
stall('stall_t', [(140, 70, 150), (236, 226, 210)], [(120, 60, 160), (60, 140, 200), (200, 80, 120)])
stall('stall_c', [(200, 120, 30), (236, 226, 210)], [(180, 110, 60), (140, 90, 40), (230, 200, 140)])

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
fd = house(24, 26, 8, 7, (90, 80, 76), 51, sign=(PR + 'anvil.png',), wall=((140, 120, 110), (176, 156, 140)))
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
td_ = house(54, 59, 7, 7, (150, 80, 40), 60, sign=(PR + 'barrels10.png',)); place_base('stove', 53, 66); place_base('bench', 57, 67, blk=False); place_base('barrels20', 61, 66)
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
deco = [f'flowering{i}' for i in range(24)] + [f'mixed{i}' for i in range(1, 13)] + [f'bush{i}' for i in range(10)] + ['sfbed0', 'sfbed20', 'fbed0', 'planted1', 'potted0', 'potted1']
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
