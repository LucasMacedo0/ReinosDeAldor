import numpy as np, json, random, math, os
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter, distance_transform_edt, label, find_objects

OUT = '/home/claude/aldor2'
os.makedirs(OUT, exist_ok=True)
ST = '/home/claude/assets/stendhal/data/maps/tileset/'
TM = '/home/claude/assets/tmwa-client-data/graphics/tiles/'
random.seed(7)
R = np.random.default_rng(7)
W, H, T = 72, 50, 32
IW, IH = W * T, H * T
G, F, D, S, C, WA, SA, RK = range(8)

def fbm(h, w, scale, octv=4, seed=0):
    r = np.random.default_rng(seed); out = np.zeros((h, w), np.float32); amp = 1.0; tot = 0; s = scale
    for _ in range(octv):
        gh, gw = int(math.ceil(h / s)) + 2, int(math.ceil(w / s)) + 2
        g = r.random((gh, gw)).astype(np.float32)
        up = np.array(Image.fromarray(g, 'F').resize((int(gw * s), int(gh * s)), Image.BICUBIC))[:h, :w]
        out += up * amp; tot += amp; amp *= .5; s /= 2
        if s < 1.5: break
    return out / tot

# ------------------------------------------------------------------ layout
grid = np.full((H, W), G, np.uint8)
block = np.zeros((H, W), bool)
town = np.zeros((H, W), bool)
yy, xx = np.mgrid[0:H, 0:W]
def rect(a, x0, y0, x1, y1, v): a[y0:y1 + 1, x0:x1 + 1] = v

nf = fbm(H, W, 7, 3, 1)
grid[nf > .55] = F
lake = ((xx - 10) / 7.5) ** 2 + ((yy - 40) / 5.5) ** 2 + (fbm(H, W, 4, 2, 3) - .5) * .7
grid[lake < 1.4] = SA; grid[lake < 1] = WA
pond = ((xx - 53) / 3.4) ** 2 + ((yy - 5) / 2.3) ** 2
grid[pond < 1.5] = SA; grid[pond < 1] = WA

def road(pts, rad=1.25):
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = int(max(abs(x1 - x0), abs(y1 - y0)) * 3) + 1
        for i in range(n + 1):
            t = i / n; x = x0 + (x1 - x0) * t; y = y0 + (y1 - y0) * t
            m = (xx - x) ** 2 + (yy - y) ** 2 <= rad * rad
            m &= (grid != S) & (grid != WA)
            grid[m] = D
road([(17, 21), (9, 20), (1, 22)])
road([(9, 20), (8, 11), (9, 2)])
road([(32, 34), (30, 41), (33, 49)])
road([(47, 21), (55, 22)])
road([(50, 21), (47, 12), (48, 1)])
road([(51, 22), (55, 33), (52, 49)])
road([(33, 41), (44, 43), (51, 40)])

# town
town[4:35, 15:50] = True
grid[(town) & (grid == F)] = G
rect(grid, 24, 15, 40, 27, S)
rect(grid, 16, 20, 23, 22, S); rect(grid, 41, 20, 48, 22, S); rect(grid, 31, 28, 33, 34, S)
rect(grid, 19, 15, 20, 19, S); rect(grid, 43, 15, 44, 19, S)
rect(grid, 19, 31, 20, 32, D); rect(grid, 43, 31, 44, 32, D)

# crypt
cm = ((xx - 63) / 9.5) ** 2 + ((yy - 24) / 14.5) ** 2 + (fbm(H, W, 3, 2, 44) - .5) * .9
grid[(cm < 1) & (xx >= 54)] = RK
rect(grid, 57, 12, 71, 36, RK)
rect(grid, 55, 21, 58, 23, C); rect(grid, 58, 14, 65, 30, C); rect(grid, 66, 21, 67, 23, C); rect(grid, 68, 17, 70, 27, C)
block[grid == RK] = True
block[grid == WA] = True
block[0, :] = block[-1, :] = True; block[:, 0] = block[:, -1] = True

SPAWNS = [('rato', 32, 41, 5, 6), ('rato', 9, 26, 4, 5), ('lobo', 44, 5, 5, 5), ('lobo', 9, 7, 4, 5),
          ('goblin', 61, 5, 5, 5), ('goblin', 56, 43, 5, 6), ('esqueleto', 61, 18, 3, 4), ('esqueleto', 62, 26, 3, 4),
          ('rei', 69, 22, 0, 1)]
NPCS = [{'id': 'mirela', 'n': 'Anciã Mirela', 'r': 'Missões', 'x': 30, 'y': 16, 'dir': 0},
        {'id': 'tobias', 'n': 'Tobias', 'r': 'Mercador', 'x': 39, 'y': 17, 'dir': 2},
        {'id': 'bruno', 'n': 'Guarda Bruno', 'r': 'Sentinela', 'x': 47, 'y': 19, 'dir': 0}]
START = (32, 24)

# ------------------------------------------------------------------ textures
def up(m, sig=0.0):
    a = np.kron(m.astype(np.float32), np.ones((T, T), np.float32))
    return gaussian_filter(a, sig) if sig > 0 else a
def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def lerp(c1, c2, t):
    c1 = np.array(c1, np.float32); c2 = np.array(c2, np.float32); return c1 + (c2 - c1) * t[..., None]

big = fbm(IH, IW, 180, 4, 11); mid = fbm(IH, IW, 40, 4, 12); fine = fbm(IH, IW, 6, 2, 13)
rnd = R.random((IH, IW)).astype(np.float32)

grass = lerp((30, 58, 30), (60, 96, 42), smooth(big * .55 + mid * .45, .3, .7))
grass += ((fine - .5) * 26)[..., None] + ((rnd - .5) * 14)[..., None] * np.array([.6, 1, .5])
forest = lerp((26, 40, 26), (52, 62, 34), smooth(mid, .25, .75))
forest += ((fine - .5) * 22)[..., None] + ((rnd - .5) * 12)[..., None]
dirt = lerp((92, 70, 48), (134, 104, 70), smooth(mid * .6 + fine * .4, .2, .8)) + ((rnd - .5) * 16)[..., None]
sand = lerp((150, 132, 94), (186, 166, 120), smooth(mid, .2, .8)) + ((rnd - .5) * 12)[..., None]
water = lerp((18, 44, 62), (30, 76, 96), smooth(big * .5 + mid * .5, .25, .75)) + ((fine - .5) * 10)[..., None]

img = grass.copy()
def comp(tex, m):
    global img; img = img * (1 - m[..., None]) + tex * m[..., None]

edge_noise = fbm(IH, IW, 10, 3, 21)
m = smooth(up(grid == F, 14) + (big - .5) * .5, .35, .6); comp(forest, m)
# grass blades
L = Image.new('RGBA', (IW, IH)); dr = ImageDraw.Draw(L)
for _ in range(IW * IH // 28):
    x = random.random() * IW; y = random.random() * IH; l = random.uniform(2, 5); a = random.uniform(-.5, .5)
    c = random.choice([(92, 138, 58, 150), (24, 46, 22, 170), (72, 112, 48, 140), (110, 150, 70, 110)])
    dr.line([(x, y), (x + math.sin(a) * l, y - math.cos(a) * l)], fill=c, width=1)
la = np.array(L).astype(np.float32); al = la[..., 3:4] / 255
img = img * (1 - al) + la[..., :3] * al
# flowers
for _ in range(1600):
    tx, ty = random.randrange(W), random.randrange(H)
    if grid[ty, tx] != G or town[ty, tx]: continue
    x = tx * T + random.randrange(T); y = ty * T + random.randrange(T)
    c = random.choice([(230, 210, 120), (220, 120, 150), (235, 235, 240), (160, 150, 230)])
    for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
        if 0 <= y + dy < IH and 0 <= x + dx < IW: img[y + dy, x + dx] = c
    img[y, x] = (250, 220, 120)
# wet ground near water
wm = up(grid == WA, 10); img *= (1 - smooth(wm, .05, .5) * .35)[..., None]
m = smooth(up(grid == SA, 4) + (edge_noise - .5) * .5, .4, .6); comp(sand, m)
m = smooth(up(grid == D, 3.5) + (edge_noise - .5) * .7, .42, .58)
img *= (1 - smooth(up(grid == D, 6), .2, .5) * .12)[..., None]
comp(dirt, m)
# pebbles on dirt
PL = Image.new('RGBA', (IW, IH)); pd = ImageDraw.Draw(PL)
ys, xs = np.nonzero(grid == D)
for _ in range(len(ys) * 5):
    i = random.randrange(len(ys)); x = xs[i] * T + random.random() * T; y = ys[i] * T + random.random() * T
    r = random.uniform(1, 3.2); g = random.randint(100, 150)
    pd.ellipse([x - r, y - r * .7, x + r, y + r * .7], fill=(g - 10, g - 20, g - 34, 230))
    pd.ellipse([x - r * .6, y - r * .6, x + r * .1, y], fill=(g + 30, g + 20, g + 6, 200))
pa = np.array(PL).astype(np.float32); al = pa[..., 3:4] / 255; img = img * (1 - al) + pa[..., :3] * al
m = smooth(up(grid == WA, 3) + (edge_noise - .5) * .4, .45, .55)
foam = np.clip(1 - np.abs(m - .5) * 6, 0, 1) * (m > 0.01)
comp(water, m)
img += (foam * 60)[..., None]

# slabs (town)
def slabs(mask, size, base, var, seed, gold=0.0, dark=1.0):
    r = random.Random(seed)
    tex = np.zeros((IH, IW, 3), np.float32); grain = fbm(IH, IW, 3, 2, seed) - .5
    Lx = Image.new('RGBA', (IW, IH)); dd = ImageDraw.Draw(Lx)
    for y0 in range(0, IH, size):
        for x0 in range(0, IW, size):
            k = r.uniform(-var, var); tint = np.array(base, np.float32) + k + np.array([r.uniform(-6, 6), 0, r.uniform(-6, 8)])
            tex[y0:y0 + size, x0:x0 + size] = tint
            dd.rectangle([x0, y0, x0 + size - 1, y0 + 1], fill=(255, 255, 255, 40)); dd.rectangle([x0, y0, x0 + 1, y0 + size - 1], fill=(255, 255, 255, 30))
            dd.rectangle([x0, y0 + size - 3, x0 + size - 1, y0 + size - 1], fill=(0, 0, 0, 90)); dd.rectangle([x0 + size - 3, y0, x0 + size - 1, y0 + size - 1], fill=(0, 0, 0, 80))
            dd.rectangle([x0, y0 + size - 1, x0 + size - 1, y0 + size - 1], fill=(10, 10, 12, 220)); dd.rectangle([x0 + size - 1, y0, x0 + size - 1, y0 + size - 1], fill=(10, 10, 12, 220))
            if r.random() < gold:
                i = 7 if size >= 64 else 4
                dd.rectangle([x0 + i, y0 + i, x0 + size - 1 - i, y0 + size - 1 - i], outline=(176, 146, 72, 200), width=2)
                dd.rectangle([x0 + i + 2, y0 + i + 2, x0 + size - 3 - i, y0 + size - 3 - i], outline=(60, 48, 24, 120), width=1)
            if r.random() < .3:
                px, py = x0 + r.randrange(size), y0 + r.randrange(size); pts = [(px, py)]
                for _ in range(r.randint(2, 5)): px += r.randint(-9, 9); py += r.randint(-9, 9); pts.append((px, py))
                dd.line(pts, fill=(20, 20, 22, 150), width=1)
    tex += (grain * 26)[..., None]
    la = np.array(Lx).astype(np.float32); al = la[..., 3:4] / 255; tex = tex * (1 - al) + la[..., :3] * al
    return tex * dark
slab = slabs(grid == S, 64, (104, 104, 100), 14, 5, gold=.22)
m = up(grid == S, 0)
img *= (1 - smooth(up(grid == S, 4), .05, .5) * .25)[..., None]
comp(slab, m)
moss = smooth(fbm(IH, IW, 8, 3, 33), .62, .75) * m * (1 - smooth(up(grid == S, 9), .7, .95))
img = img * (1 - moss[..., None] * .7) + np.array([40, 70, 32], np.float32) * moss[..., None] * .7

crypt = slabs(grid == C, 32, (66, 62, 74), 10, 9, gold=.0, dark=.9)
comp(crypt, up(grid == C, 0))
# rock / crypt walls
rock = lerp((22, 20, 26), (48, 44, 52), smooth(mid * .6 + fine * .4, .2, .8)) + ((rnd - .5) * 10)[..., None]
comp(rock, smooth(up(grid == RK, 2.5) + (edge_noise - .5) * .5, .45, .55))
rh = smooth(fbm(IH, IW, 14, 3, 55), .55, .8) * up(grid == RK, 0)
img += (rh * 22)[..., None]
castle = Image.open(TM + 'castle1.png').convert('RGBA')
brick = np.array(castle.crop((0, 128, 160, 192)).convert('RGB')).astype(np.float32)
for ty in range(H - 1):
    for tx in range(W):
        if grid[ty, tx] == RK and grid[ty + 1, tx] != RK:
            for k in range(2):
                yy0 = (ty - k) * T
                if ty - k < 0 or grid[ty - k, tx] != RK: continue
                sub = brick[(k * 32) % 64:(k * 32) % 64 + 32, (tx * 32) % 160:(tx * 32) % 160 + 32]
                shade = .55 if k == 0 else .38
                img[yy0:yy0 + 32, tx * T:tx * T + 32] = sub * shade * np.array([.9, .88, 1.05])
            img[(ty + 1) * T:(ty + 1) * T + 8, tx * T:tx * T + 32] *= np.linspace(.45, 1, 8)[:, None, None]
        if grid[ty, tx] == RK and ty > 0 and grid[ty - 1, tx] == C:
            img[ty * T:ty * T + 4, tx * T:tx * T + 32] = (70, 66, 78)

# ------------------------------------------------------------------ sprites
def clean(im):
    a = np.array(im.convert('RGBA'))
    bad = (a[..., 0] > 190) & (a[..., 1] < 90) & (a[..., 2] > 140); a[bad] = 0
    return Image.fromarray(a)
def bbox(im):
    b = im.getbbox(); return im.crop(b) if b else im
SPR = {}
def main_comp(im):
    a = np.array(im); lab_, n_ = label(a[..., 3] > 0, structure=np.ones((3, 3)))
    if n_ > 1:
        sizes = np.bincount(lab_.ravel()); sizes[0] = 0; a[lab_ != sizes.argmax()] = 0
    return Image.fromarray(a)
def add(name, im): SPR[name] = bbox(main_comp(clean(im)))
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
tgr = Image.open(ST + 'ground/tall_grass.png')
add('tgrass0', tgr.crop((0, 0, 80, 96))); add('tgrass1', tgr.crop((80, 0, 160, 96)))
od = clean(Image.open(ST + 'terrain/outdoor.png').crop((0, 288, 256, 416)))
lab, n = label(np.array(od)[..., 3] > 0)
rk = 0
for sl in find_objects(lab):
    h, w = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
    if w * h < 120: continue
    SPR[f'rock{rk}'] = od.crop((sl[1].start, sl[0].start, sl[1].stop, sl[0].stop)); rk += 1
li = Image.open(ST + 'item/statue/lion_statues.png'); add('lionL', li.crop((0, 0, 64, 64))); add('lionR', li.crop((0, 64, 64, 128)))
fl = Image.open(ST + 'ground/fire/flame_large.png').convert('RGBA')
for i in range(4): SPR[f'flame{i}'] = fl.crop((i * 32, 0, i * 32 + 32, 64))
add('tower', castle.crop((384, 0, 512, 320)))

def shingles(w, h, base, seed, dark=1.0):
    r = random.Random(seed); im = Image.new('RGBA', (w, h)); d = ImageDraw.Draw(im)
    rows = h // 7 + 1
    for j in range(rows):
        y = j * 7; off = (j % 2) * 6; t = j / max(1, rows - 1)
        for x in range(-12 + off, w + 12, 12):
            k = r.uniform(-14, 14); c = [int(np.clip((v + k) * (0.72 + .38 * t) * dark, 0, 255)) for v in base]
            d.rounded_rectangle([x, y, x + 11, y + 9], 4, fill=tuple(c) + (255,))
            d.line([(x + 2, y + 1), (x + 9, y + 1)], fill=tuple(min(255, v + 40) for v in c) + (160,))
            d.line([(x, y + 8), (x + 11, y + 8)], fill=(0, 0, 0, 90))
    return im
def plaster(w, h, seed):
    n = fbm(h, w, 6, 3, seed); a = np.zeros((h, w, 4), np.uint8)
    col = lerp((168, 150, 118), (204, 188, 154), n); a[..., :3] = np.clip(col, 0, 255); a[..., 3] = 255
    return Image.fromarray(a)
def door(w=34, h=56):
    im = Image.new('RGBA', (w, h)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, w - 1, h + 20], 16, fill=(60, 46, 36, 255))
    d.rounded_rectangle([3, 3, w - 4, h + 20], 13, fill=(104, 70, 40, 255))
    for x in range(5, w - 4, 6): d.line([(x, 6), (x, h)], fill=(78, 50, 28, 255), width=1)
    for y in (16, 40): d.rectangle([3, y, w - 4, y + 3], fill=(48, 44, 44, 255))
    d.ellipse([w - 11, h // 2, w - 7, h // 2 + 4], fill=(200, 170, 90, 255))
    return im
win = castle.crop((352, 96, 384, 128)).convert('RGBA')
def lit(wi):
    a = np.array(wi).astype(np.float32); glass = (a[..., 2] > a[..., 0] + 20) & (a[..., 3] > 0)
    a[glass, 0] = 255; a[glass, 1] = 196 + a[glass, 1] * .1; a[glass, 2] = 96; return Image.fromarray(a.clip(0, 255).astype(np.uint8))
winl = lit(win)
LIGHTS = []; OBJS = []; FLAMES = []
def house(tx, ty, tw, th, roof, seed, name):
    w = tw * T; h = th * T; im = Image.new('RGBA', (w, h + 6)); wall_h = 84; roof_h = h - wall_h + 10
    base_y = h - wall_h
    im.alpha_composite(plaster(w - 12, wall_h, seed), (6, base_y))
    d = ImageDraw.Draw(im)
    for x in [6, w // 2 - 3, w - 12]: d.rectangle([x, base_y, x + 5, h], fill=(70, 46, 30, 255))
    d.rectangle([6, base_y + 34, w - 7, base_y + 39], fill=(70, 46, 30, 255))
    stone = castle.crop((0, 128, 160, 160)).convert('RGBA')
    for x in range(6, w - 6, 160): im.alpha_composite(stone.crop((0, 0, min(160, w - 6 - x), 26)), (x, h - 26))
    dw = door(); dx = (w - dw.width) // 2; im.alpha_composite(dw, (dx, h - dw.height))
    for wx in (w // 4 - 16, 3 * w // 4 - 16):
        im.alpha_composite(winl, (wx, base_y + 4)); LIGHTS.append({'x': tx * T + wx + 16, 'y': ty * T + base_y + 20, 'r': 70, 'c': [255, 180, 90], 'f': 0})
    sh = shingles(w, roof_h, roof, seed)
    m = Image.new('L', (w, roof_h), 0); ImageDraw.Draw(m).polygon([(14, 0), (w - 14, 0), (w, roof_h), (0, roof_h)], fill=255)
    rr = Image.new('RGBA', (w, roof_h)); rr.paste(sh, (0, 0), m); im.alpha_composite(rr, (0, 0))
    d = ImageDraw.Draw(im)
    d.line([(14, 1), (w - 14, 1)], fill=(60, 30, 22, 255), width=4)
    d.line([(14, 0), (0, roof_h)], fill=(52, 34, 24, 255), width=4); d.line([(w - 14, 0), (w, roof_h)], fill=(52, 34, 24, 255), width=4)
    d.rectangle([0, roof_h - 3, w, roof_h], fill=(40, 26, 18, 255))
    cx = w * 3 // 4; d.rectangle([cx, -0, cx + 16, 22], fill=(96, 88, 84, 255)); d.rectangle([cx - 2, 0, cx + 18, 5], fill=(70, 64, 62, 255))
    sp = 'house_' + name; SPR[sp] = im
    OBJS.append({'s': sp, 'x': tx * T, 'y': ty * T, 'by': (ty + th) * T})
    block[ty:ty + th, tx:tx + tw] = True
house(17, 9, 6, 6, (170, 70, 52), 1, 'a'); house(41, 9, 6, 6, (150, 62, 50), 2, 'b')
house(17, 25, 6, 6, (176, 84, 56), 3, 'c'); house(41, 25, 6, 6, (140, 70, 60), 4, 'd')
# temple
def temple(tx, ty, tw, th):
    w, h = tw * T, th * T; im = Image.new('RGBA', (w, h)); wall_h = 150
    bt = castle.crop((0, 96, 160, 192)).convert('RGBA')
    for y in range(h - wall_h, h, 96):
        for x in range(0, w, 160): im.alpha_composite(bt.crop((0, 0, min(160, w - x), min(96, h - y))), (x, y))
    gate = castle.crop((224, 256, 384, 416)).convert('RGBA'); im.alpha_composite(gate.crop((0, 10, 160, 160)), ((w - 160) // 2, h - 150))
    tall = castle.crop((352, 128, 384, 256)).convert('RGBA'); tall = lit(bbox(tall))
    for wx in (40, 100, w - 132, w - 72):
        im.alpha_composite(tall, (wx, h - wall_h + 16)); LIGHTS.append({'x': tx * T + wx + 16, 'y': ty * T + h - wall_h + 50, 'r': 80, 'c': [255, 190, 110], 'f': 0})
    roof_h = h - wall_h + 8; sh = shingles(w, roof_h, (78, 92, 112), 9)
    m = Image.new('L', (w, roof_h), 0); ImageDraw.Draw(m).polygon([(24, 0), (w - 24, 0), (w, roof_h), (0, roof_h)], fill=255)
    rr = Image.new('RGBA', (w, roof_h)); rr.paste(sh, (0, 0), m); im.alpha_composite(rr, (0, 0))
    d = ImageDraw.Draw(im); d.line([(24, 1), (w - 24, 1)], fill=(40, 44, 54, 255), width=5); d.rectangle([0, roof_h - 4, w, roof_h], fill=(36, 34, 40, 255))
    d.line([(24, 0), (0, roof_h)], fill=(40, 44, 54, 255), width=5); d.line([(w - 24, 0), (w, roof_h)], fill=(40, 44, 54, 255), width=5)
    SPR['temple'] = im; OBJS.append({'s': 'temple', 'x': tx * T, 'y': ty * T, 'by': (ty + th) * T}); block[ty:ty + th, tx:tx + tw] = True
temple(27, 7, 11, 8)

# fountain
def fountain():
    w = 96; im = Image.new('RGBA', (w, 104)); d = ImageDraw.Draw(im)
    d.ellipse([2, 30, 94, 100], fill=(70, 70, 76, 255)); d.ellipse([4, 26, 92, 92], fill=(150, 146, 136, 255))
    d.ellipse([12, 34, 84, 84], fill=(96, 94, 90, 255)); d.ellipse([15, 37, 81, 80], fill=(34, 86, 108, 255))
    d.ellipse([22, 42, 74, 74], fill=(44, 104, 128, 255))
    d.rectangle([42, 10, 54, 58], fill=(160, 156, 146, 255)); d.rectangle([42, 10, 45, 58], fill=(190, 186, 176, 255))
    d.ellipse([30, 4, 66, 20], fill=(150, 146, 136, 255)); d.ellipse([34, 6, 62, 16], fill=(44, 104, 128, 255))
    return im
SPR['fountain'] = fountain(); OBJS.append({'s': 'fountain', 'x': 31 * T, 'y': 20 * T - 10, 'by': 23 * T - 6, 'fx': 'fountain'}); block[20:23, 31:34] = True
# lions
for nm, x in (('lionL', 29), ('lionR', 35)):
    s = SPR[nm]; OBJS.append({'s': nm, 'x': x * T + 16 - s.width // 2, 'y': 16 * T - s.height, 'by': 16 * T}); block[15, x] = True
# braziers
def pillar(h=46, dark=False):
    im = Image.new('RGBA', (30, h + 12)); d = ImageDraw.Draw(im)
    c1, c2, c3 = ((150, 144, 134), (112, 108, 102), (190, 184, 172)) if not dark else ((70, 66, 78), (50, 48, 58), (96, 92, 106))
    d.rectangle([4, h - 2, 26, h + 10], fill=c2 + (255,)); d.rectangle([7, 14, 23, h], fill=c1 + (255,)); d.rectangle([7, 14, 10, h], fill=c3 + (255,))
    d.rectangle([20, 14, 23, h], fill=c2 + (255,)); d.rectangle([2, 6, 28, 15], fill=c2 + (255,)); d.ellipse([1, 0, 29, 12], fill=(40, 30, 24, 255)); d.ellipse([4, 2, 26, 9], fill=(230, 120, 40, 255))
    return im
SPR['pillar'] = pillar(); SPR['pillarD'] = pillar(dark=True)
col = pillar(70, True); d_ = ImageDraw.Draw(col); d_.rectangle([0, 0, 30, 15], fill=(0, 0, 0, 0)); d_.rectangle([2, 6, 28, 15], fill=(60, 58, 70, 255)); d_.rectangle([0, 2, 30, 8], fill=(84, 80, 96, 255)); SPR['column'] = col
def brazier(tx, ty, col=(255, 170, 80), kind='fire', dark=False):
    s = SPR['pillarD' if dark else 'pillar']; x = tx * T + 16 - 15; y = (ty + 1) * T - s.height
    OBJS.append({'s': 'pillarD' if dark else 'pillar', 'x': x, 'y': y, 'by': (ty + 1) * T}); block[ty, tx] = True
    FLAMES.append({'x': tx * T + 16, 'y': y + 6, 'k': kind}); LIGHTS.append({'x': tx * T + 16, 'y': y + 4, 'r': 190 if kind == 'fire' else 150, 'c': list(col), 'f': 1})
for p in [(25, 16), (39, 16), (25, 26), (39, 26), (16, 19), (16, 23), (48, 19), (48, 23), (30, 34), (34, 34)]: brazier(*p)
for p in [(55, 20), (55, 24), (59, 15), (64, 15), (59, 29), (64, 29)]: brazier(*p, col=(110, 255, 150), kind='green', dark=True)
for p in [(68, 18), (68, 26), (70, 18), (70, 26)]: brazier(*p, col=(200, 120, 255), kind='purple', dark=True)
for p in [(60, 19), (63, 19), (60, 25), (63, 25)]:
    s = SPR['column']; OBJS.append({'s': 'column', 'x': p[0] * T + 1, 'y': (p[1] + 1) * T - s.height, 'by': (p[1] + 1) * T}); block[p[1], p[0]] = True

# ------------------------------------------------------------------ vegetation
nonG = ~np.isin(grid, [G, F]); dist = distance_transform_edt(~nonG)
occ = np.zeros((H, W), bool)
for (t, sx, sy, r, n) in SPAWNS: occ[max(0, sy - r):sy + r + 1, max(0, sx - r):sx + r + 1] |= (R.random((min(H, sy + r + 1) - max(0, sy - r), min(W, sx + r + 1) - max(0, sx - r))) < .85)
occ |= block; occ[START[1] - 2:START[1] + 3, START[0] - 2:START[0] + 3] = True
dens = np.clip(.04 + (nf - .45) * 1.2, 0, .6)
bd = np.minimum(np.minimum(xx, W - 1 - xx), np.minimum(yy, H - 1 - yy)); dens[bd < 3] = .9
dens[town] *= .1
TREES = ['big1', 'big2', 'big3', 'big4', 'oak', 'pine0', 'pine1', 'pine2', 'tall0', 'tall1', 'tall2', 'tall3']
cells = [(y, x) for y in range(H) for x in range(W)]; random.shuffle(cells)
treebase = np.zeros((H, W), bool); shadows = []
for (y, x) in cells:
    if dist[y, x] < 1.6 or occ[y, x] or grid[y, x] not in (G, F): continue
    if random.random() > dens[y, x]: continue
    if treebase[max(0, y - 2):y + 3, max(0, x - 1):x + 2].any(): continue
    nm = random.choice(TREES if not town[y, x] else ['oak', 'tall3', 'big1', 'tall0'])
    s = SPR[nm]; by = (y + 1) * T - 4
    OBJS.append({'s': nm, 'x': x * T + 16 - s.width // 2, 'y': by - s.height, 'by': by})
    block[y, x] = True; treebase[y, x] = True; shadows.append((x * T + 22, by - 4, s.width * .36, 11))
for _ in range(900):
    y, x = random.randrange(1, H - 1), random.randrange(1, W - 1)
    if grid[y, x] not in (G, F) or block[y, x] or dist[y, x] < 1: continue
    k = random.random()
    if town[y, x] and k > .3: continue
    if k < .45: nm = f'bush{random.randrange(10)}'
    elif k < .7 and dist[y, x] >= 2.5 and not town[y, x]: nm = f'tgrass{random.randrange(2)}'
    elif k < .85 and not town[y, x]: nm = f'rock{random.randrange(rk)}'
    else: continue
    s = SPR[nm]; px = x * T + random.randrange(-6, 6) + 16 - s.width // 2; by = (y + 1) * T - random.randrange(0, 8)
    OBJS.append({'s': nm, 'x': px, 'y': by - s.height, 'by': by - (12 if 'grass' in nm else 0)})
    if 'rock' in nm and s.width > 40: block[y, x] = True
for _ in range(22):
    ys_, xs_ = np.nonzero(grid == C); i = random.randrange(len(ys_)); y, x = ys_[i], xs_[i]
    if block[y, x] or (x, y) in [(s[1], s[2]) for s in SPAWNS]: continue
    nm = f'rock{random.randrange(rk)}'; s = SPR[nm]
    if s.width > 36: continue
    OBJS.append({'s': nm, 'x': x * T + 16 - s.width // 2, 'y': (y + 1) * T - 6 - s.height, 'by': (y + 1) * T - 20})

# bake shadows
SH = Image.new('L', (IW, IH), 0); sd = ImageDraw.Draw(SH)
for x, y, rx, ry in shadows: sd.ellipse([x - rx, y - ry, x + rx, y + ry], fill=120)
for o in OBJS:
    if o['s'].startswith('house') or o['s'] == 'temple':
        s = SPR[o['s']]; sd.rectangle([o['x'] + 8, o['by'] - 4, o['x'] + s.width + 10, o['by'] + 14], fill=110)
    if o['s'] in ('pillar', 'pillarD', 'lionL', 'lionR', 'fountain'):
        s = SPR[o['s']]; sd.ellipse([o['x'] - 2, o['by'] - 10, o['x'] + s.width + 8, o['by'] + 6], fill=110)
SH = SH.filter(ImageFilter.GaussianBlur(5)); sa = np.array(SH).astype(np.float32) / 255
img *= (1 - sa * .6)[..., None]
Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(OUT + '/ground.jpg', quality=86)

# ------------------------------------------------------------------ atlas
names = sorted(SPR, key=lambda k: -SPR[k].height); AW = 2048; x = y = 0; rowh = 0; rects = {}
for k in names:
    s = SPR[k]
    if x + s.width > AW: x = 0; y += rowh + 2; rowh = 0
    rects[k] = [x, y, s.width, s.height]; x += s.width + 2; rowh = max(rowh, s.height)
A = Image.new('RGBA', (AW, y + rowh + 2))
for k, r in rects.items(): A.alpha_composite(SPR[k], (r[0], r[1]))
A.save(OUT + '/atlas.png')
water_tiles = [[int(x), int(y)] for y, x in zip(*np.nonzero(grid == WA))]
J = {'W': W, 'H': H, 'T': T, 'block': [''.join('1' if b else '0' for b in row) for row in block],
     'town': [''.join('1' if b else '0' for b in row) for row in town],
     'grid': [''.join(str(v) for v in row) for row in grid],
     'rects': rects, 'objs': OBJS, 'lights': LIGHTS, 'flames': FLAMES, 'spawns': SPAWNS, 'npcs': NPCS, 'start': START, 'water': water_tiles}
json.dump(J, open(OUT + '/world.json', 'w'), separators=(',', ':'), ensure_ascii=False, default=int)
print('objs', len(OBJS), 'atlas', A.size, 'rocks', rk)
