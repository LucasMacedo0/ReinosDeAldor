"""Gera texturas de piso sem emenda (256x256) para pintar cidades no editor ADM."""
import numpy as np, random, json, math
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter
S = 256
def noise(sig, seed):
    r = np.random.default_rng(seed).random((S, S)).astype(np.float32)
    n = gaussian_filter(r, sig, mode='wrap'); n -= n.min(); n /= max(1e-6, n.max()); return n
def fbm(seed, sigs=(28, 12, 5, 2), w=(.5, .28, .15, .07)):
    return sum(noise(s, seed + i) * k for i, (s, k) in enumerate(zip(sigs, w)))
def sm(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def lerp(c1, c2, t): c1 = np.array(c1, np.float32); c2 = np.array(c2, np.float32); return c1 + (c2 - c1) * t[..., None]
def wrapdraw(img, fn):
    """desenha com repetição nas bordas (para manter sem emenda)"""
    L = Image.new('RGBA', (S * 3, S * 3)); d = ImageDraw.Draw(L); fn(d)
    a = np.array(L).astype(np.float32); acc = np.zeros((S, S, 4), np.float32)
    for oy in range(3):
        for ox in range(3): acc = np.maximum(acc, a[oy * S:(oy + 1) * S, ox * S:(ox + 1) * S]) if False else acc + a[oy * S:(oy + 1) * S, ox * S:(ox + 1) * S] * (acc[..., 3:4] < 1)
    al = np.clip(acc[..., 3:4] / 255, 0, 1); return img * (1 - al) + acc[..., :3] * al
def blades(img, cols, dens, seed, lmin=2, lmax=5):
    r = random.Random(seed)
    def f(d):
        for _ in range(int(S * S * dens)):
            x = S + r.random() * S; y = S + r.random() * S; l = r.uniform(lmin, lmax); a = r.uniform(-.5, .5)
            d.line([(x, y), (x + math.sin(a) * l, y - math.cos(a) * l)], fill=r.choice(cols), width=1)
    return wrapdraw(img, f)
def dots(img, cols, n, seed, rmin=1, rmax=3, flat=.7):
    r = random.Random(seed)
    def f(d):
        for _ in range(n):
            x = S + r.random() * S; y = S + r.random() * S; rr = r.uniform(rmin, rmax); c = r.choice(cols)
            d.ellipse([x - rr, y - rr * flat, x + rr, y + rr * flat], fill=c)
            d.ellipse([x - rr * .6, y - rr * .6, x + rr * .1, y], fill=tuple(min(255, v + 30) for v in c[:3]) + (c[3] if len(c) > 3 else 255,))
    return wrapdraw(img, f)
rnd = lambda seed: np.random.default_rng(seed).random((S, S)).astype(np.float32)
T = {}
# grama (igual à cidade)
b, m, f = fbm(1), fbm(2, (10, 5, 2)), noise(1.2, 3)
g = lerp((34, 64, 32), (66, 104, 44), sm(b * .5 + m * .5, .3, .72)) + ((f - .5) * 24)[..., None] + ((rnd(4) - .5) * 14)[..., None] * np.array([.6, 1, .5])
g = blades(g, [(92, 140, 58, 150), (24, 46, 22, 170), (72, 114, 48, 140), (112, 152, 70, 110)], 1 / 26, 5)
T['grama'] = g
fl = dots(g.copy(), [(232, 210, 120, 255), (222, 120, 150, 255), (236, 236, 240, 255), (160, 150, 232, 255), (240, 160, 90, 255)], 110, 6, 1.2, 2.2, 1)
T['flores'] = fl
fo = lerp((24, 38, 24), (48, 58, 32), sm(fbm(7), .25, .75)) + ((noise(1.2, 8) - .5) * 20)[..., None]
T['floresta'] = blades(fo, [(40, 70, 34, 150), (16, 28, 16, 170), (60, 88, 40, 120)], 1 / 30, 9)
dg = lerp((120, 110, 52), (150, 134, 70), sm(fbm(10), .3, .7)) + ((rnd(11) - .5) * 16)[..., None]
T['grama_seca'] = blades(dg, [(168, 150, 80, 160), (100, 88, 40, 170), (140, 126, 62, 140)], 1 / 22, 12)
d = lerp((96, 74, 50), (138, 108, 72), sm(fbm(13) * .6 + noise(1.5, 14) * .4, .2, .8)) + ((rnd(15) - .5) * 16)[..., None]
T['terra'] = dots(d, [(g_ - 10, g_ - 20, g_ - 34, 230) for g_ in range(100, 150, 10)], 300, 16)
sa = lerp((168, 148, 104), (206, 186, 138), sm(fbm(17), .2, .8)) + ((rnd(18) - .5) * 12)[..., None]
sa = sa * (1 - (np.sin((np.arange(S)[None, :] * .05 + fbm(19) * 9)) * .5 + .5)[..., None] * .05)
T['areia'] = dots(sa, [(150, 132, 96, 200), (220, 206, 170, 200), (190, 160, 120, 210)], 120, 20, .7, 1.6)
w = lerp((16, 46, 66), (30, 82, 104), sm(fbm(21), .25, .75)) + ((noise(1.5, 22) - .5) * 10)[..., None]
T['agua'] = w
T['agua_funda'] = lerp((8, 24, 44), (16, 46, 72), sm(fbm(23), .25, .75)) + ((noise(1.5, 24) - .5) * 8)[..., None]
sn = lerp((222, 230, 240), (242, 246, 251), sm(fbm(25, (14, 6, 3, 1.5)), .2, .8)) + ((rnd(26) - .5) * 8)[..., None]
sn = sn - (sm(fbm(27, (4, 2)), .6, .85) * 18)[..., None] * np.array([1, .9, .6])
T['neve'] = dots(sn, [(255, 255, 255, 210), (214, 224, 240, 200)], 140, 28, .6, 1.4)
ice = lerp((120, 170, 200), (190, 224, 240), sm(fbm(29), .2, .8))
cr = np.zeros((S, S, 3), np.float32)
def cracks(d):
    r = random.Random(30)
    for _ in range(26):
        x, y = S + r.random() * S, S + r.random() * S; pts = [(x, y)]
        for _ in range(r.randint(3, 7)): x += r.uniform(-22, 22); y += r.uniform(-22, 22); pts.append((x, y))
        d.line(pts, fill=(240, 252, 255, 150), width=1)
T['gelo'] = wrapdraw(ice + ((noise(2, 31) - .5) * 16)[..., None], cracks)
lv = fbm(32, (16, 7, 3)); lava = lerp((90, 14, 4), (255, 120, 20), sm(lv, .35, .8)); lava += (sm(lv, .7, .9) * 120)[..., None] * np.array([1, .9, .3])
T['lava'] = lava
# lajes (praça)
def slabs(size, base, var, seed, gold=0.0):
    r = random.Random(seed); tex = np.zeros((S, S, 3), np.float32); grain = noise(1.2, seed) - .5
    Lx = Image.new('RGBA', (S, S)); dd = ImageDraw.Draw(Lx)
    for y0 in range(0, S, size):
        for x0 in range(0, S, size):
            k = r.uniform(-var, var); tex[y0:y0 + size, x0:x0 + size] = np.array(base, np.float32) + k + np.array([r.uniform(-6, 6), 0, r.uniform(-6, 8)])
            dd.rectangle([x0, y0, x0 + size - 1, y0 + 1], fill=(255, 255, 255, 40)); dd.rectangle([x0, y0, x0 + 1, y0 + size - 1], fill=(255, 255, 255, 30))
            dd.rectangle([x0, y0 + size - 3, x0 + size - 1, y0 + size - 1], fill=(0, 0, 0, 90)); dd.rectangle([x0 + size - 3, y0, x0 + size - 1, y0 + size - 1], fill=(0, 0, 0, 80))
            dd.rectangle([x0, y0 + size - 1, x0 + size - 1, y0 + size - 1], fill=(10, 10, 12, 220)); dd.rectangle([x0 + size - 1, y0, x0 + size - 1, y0 + size - 1], fill=(10, 10, 12, 220))
            if r.random() < gold:
                i = 7; dd.rectangle([x0 + i, y0 + i, x0 + size - 1 - i, y0 + size - 1 - i], outline=(176, 146, 72, 200), width=2)
            if r.random() < .3:
                px, py = x0 + r.randrange(size), y0 + r.randrange(size); pts = [(px, py)]
                for _ in range(r.randint(2, 5)): px = min(x0 + size - 2, max(x0 + 1, px + r.randint(-9, 9))); py = min(y0 + size - 2, max(y0 + 1, py + r.randint(-9, 9))); pts.append((px, py))
                dd.line(pts, fill=(20, 20, 22, 150), width=1)
    tex += (grain * 26)[..., None]; la = np.array(Lx).astype(np.float32); al = la[..., 3:4] / 255
    return tex * (1 - al) + la[..., :3] * al
T['laje'] = slabs(64, (104, 104, 100), 14, 33, .2)
T['laje_clara'] = slabs(32, (168, 160, 146), 12, 34)
T['laje_escura'] = slabs(64, (60, 58, 66), 10, 35)
def voronoi_stones(n, seed, base=(130, 126, 120), var=22, gap=1.4, tint=(1, .98, .94)):
    """pedras arredondadas sem emenda (diagrama de Voronoi com repetição)"""
    r = random.Random(seed); pts = [(r.uniform(0, S), r.uniform(0, S)) for _ in range(n)]
    yy_, xx_ = np.mgrid[0:S, 0:S].astype(np.float32); best = np.full((S, S), 1e9, np.float32); sec = best.copy(); idx = np.zeros((S, S), np.int32)
    for i, (px, py) in enumerate(pts):
        for ox in (-S, 0, S):
            for oy in (-S, 0, S):
                if abs(px + ox - S / 2) > S * .9 or abs(py + oy - S / 2) > S * .9: continue
                dd = np.hypot(xx_ - px - ox, yy_ - py - oy); m = dd < best
                sec = np.where(m, best, np.minimum(sec, dd)); idx = np.where(m, i, idx); best = np.minimum(best, dd)
    edge = sec - best; k = np.array([r.uniform(-var, var) for _ in pts], np.float32)[idx]
    cell = (np.array(base, np.float32) + k[..., None]) * np.array(tint, np.float32)
    bev = np.clip(edge / 7, 0, 1); dome = .62 + .38 * bev
    gx = np.gradient(best, axis=1); gy = np.gradient(best, axis=0); lightk = 1 + (-gx * .5 - gy * .7) * (1 - bev) * .35
    col = cell * dome[..., None] * lightk[..., None] + ((noise(1, seed + 5) - .5) * 14)[..., None]
    return np.where((edge < gap)[..., None], np.array([46, 42, 40], np.float32), col)
def flagstones(size, base, var, seed, moss=None):
    r = random.Random(seed); img = np.zeros((S, S, 3), np.float32)
    for y0 in range(0, S, size):
        off = (size // 2) if (y0 // size) % 2 else 0
        for x0 in range(-size, S, size):
            k = r.uniform(-var, var); c = np.array(base, np.float32) + k
            xa, xb = max(0, x0 + off), min(S, x0 + off + size)
            if xa >= xb: continue
            img[y0:y0 + size, xa:xb] = c
            img[y0:y0 + size, xa:xb] *= np.linspace(1.08, .9, size)[:, None, None][:min(size, S - y0)]
    lines = np.zeros((S, S), bool)
    for y0 in range(0, S, size):
        lines[y0, :] = True; off = (size // 2) if (y0 // size) % 2 else 0
        for x0 in range(0, S + size, size): lines[y0:y0 + size, (x0 + off) % S] = True
    img = img + ((fbm(seed + 3, (6, 3, 1.4)) - .5) * 26)[..., None]
    img[lines] = (40, 38, 38)
    hl = np.roll(lines, 1, 0) | np.roll(lines, 1, 1); img[hl & ~lines] += 22
    if moss is not None:
        m = sm(fbm(seed + 9) + (lines * .25), .55, .72); img = img * (1 - m[..., None] * .75) + np.array(moss, np.float32) * m[..., None] * .75
    return img
T['calcamento'] = voronoi_stones(150, 36)
T['cascalho'] = voronoi_stones(900, 37, (128, 118, 102), 26, .9, (1, .97, .9)) * .92
T['pedras'] = flagstones(32, (118, 112, 104), 14, 38)
T['pedra_musgo'] = flagstones(32, (108, 110, 96), 12, 39, moss=(56, 86, 40))
mv = fbm(40, (20, 9, 4)); vein = 1 - np.abs(np.sin(mv * 18 + noise(6, 41) * 6)); vein = sm(vein, .86, 1)
mar = lerp((206, 202, 196), (236, 234, 230), noise(8, 42)) - (vein * 70)[..., None] * np.array([1, 1, .95])
T['marmore'] = slabs(64, (0, 0, 0), 0, 43) * 0 + mar
_Lx = Image.new('RGBA', (S, S)); _d = ImageDraw.Draw(_Lx)
for y0 in range(0, S, 64):
    for x0 in range(0, S, 64): _d.rectangle([x0, y0, x0 + 63, y0 + 63], outline=(120, 116, 110, 200), width=1)
_a = np.array(_Lx).astype(np.float32); T['marmore'] = T['marmore'] * (1 - _a[..., 3:4] / 255) + _a[..., :3] * (_a[..., 3:4] / 255)
_x = np.zeros((S, S, 3), np.float32)
for y0 in range(0, S, 32):
    for x0 in range(0, S, 32):
        c = (200, 194, 182) if ((x0 + y0) // 32) % 2 == 0 else (70, 66, 70); _x[y0:y0 + 32, x0:x0 + 32] = c
        _x[y0:y0 + 2, x0:x0 + 32] += 26; _x[y0:y0 + 32, x0:x0 + 2] += 18; _x[y0 + 30:y0 + 32, x0:x0 + 32] -= 34; _x[y0:y0 + 32, x0 + 30:x0 + 32] -= 28
T['xadrez'] = _x + ((fbm(48, (8, 3, 1.2)) - .5) * 22)[..., None]
def planks(cols, seed, line):
    r = random.Random(seed); D = Image.new('RGB', (S, S)); dd = ImageDraw.Draw(D)
    for x in range(0, S, 16):
        off = r.randrange(0, 128)
        for y0 in range(-128, S, 128):
            c = r.choice(cols); dd.rectangle([x + 1, y0 + off, x + 15, y0 + off + 127], fill=c); dd.line([(x + 1, y0 + off), (x + 15, y0 + off)], fill=line)
            for k in range(3): yy = y0 + off + r.randrange(8, 120); dd.line([(x + 3 + r.randrange(10), yy), (x + 3 + r.randrange(10), yy + r.randrange(4, 14))], fill=tuple(max(0, v - 14) for v in c))
        dd.line([(x, 0), (x, S)], fill=line)
    return np.array(D).astype(np.float32) + ((noise(1, seed + 1) - .5) * 12)[..., None]
T['madeira'] = planks([(156, 112, 66), (146, 104, 60), (166, 122, 74), (150, 108, 62)], 44, (78, 52, 30))
T['madeira_escura'] = planks([(86, 58, 38), (78, 52, 34), (94, 64, 42)], 45, (40, 26, 16))
car = lerp((110, 20, 26), (140, 30, 34), noise(3, 46)) + ((rnd(47) - .5) * 10)[..., None]
_C = Image.new('RGBA', (S, S)); _d = ImageDraw.Draw(_C)
for y0 in range(0, S, 32):
    for x0 in range(0, S, 32):
        cx, cy = x0 + 16, y0 + 16; _d.polygon([(cx, cy - 9), (cx + 9, cy), (cx, cy + 9), (cx - 9, cy)], outline=(214, 170, 80, 200)); _d.point([(cx, cy)], fill=(240, 200, 100, 255))
_a = np.array(_C).astype(np.float32); T['tapete_real'] = car * (1 - _a[..., 3:4] / 255) + _a[..., :3] * (_a[..., 3:4] / 255)
# deque
dk = np.zeros((S, S, 3), np.float32); r = random.Random(38)
D = Image.new('RGB', (S, S)); dd = ImageDraw.Draw(D)
for y in range(0, S, 6):
    off = r.randrange(0, 64)
    for x0 in range(-64, S, 64):
        c = r.choice([(124, 88, 52), (112, 78, 46), (132, 96, 58), (118, 84, 50)])
        dd.rectangle([x0 + off, y + 1, x0 + off + 63, y + 5], fill=c); dd.line([(x0 + off, y + 1), (x0 + off, y + 5)], fill=(60, 40, 24))
    dd.line([(0, y), (S, y)], fill=(50, 34, 20))
T['deque'] = np.array(D).astype(np.float32) + ((noise(1, 39) - .5) * 14)[..., None]
order = ['grama', 'flores', 'floresta', 'grama_seca', 'terra', 'areia', 'cascalho', 'neve', 'gelo', 'agua', 'agua_funda', 'lava', 'laje', 'laje_clara', 'laje_escura', 'calcamento', 'pedras', 'pedra_musgo', 'marmore', 'xadrez', 'madeira', 'madeira_escura', 'tapete_real', 'deque']
atlas = Image.new('RGB', (S * 8, S * 3))
meta = {}
for i, k in enumerate(order):
    a = np.clip(T[k], 0, 255).astype(np.uint8); atlas.paste(Image.fromarray(a), ((i % 8) * S, (i // 8) * S))
    meta[k] = {'i': i, 'c': '#%02x%02x%02x' % tuple(int(v) for v in a.reshape(-1, 3).mean(0))}
atlas.save('/home/claude/arte/city_out/floors.jpg', quality=90)
json.dump(meta, open('/tmp/floors_meta.json', 'w'))
print(meta)
