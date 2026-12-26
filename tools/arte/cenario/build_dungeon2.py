"""Gera texturas contínuas (seamless) de cada tema de dungeon + atlas de decorações + sprites Stendhal."""
import numpy as np, json, os, random, math, shutil
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, label, find_objects
OUT = '/home/claude/arte/city_out'
import sys; sys.path.insert(0, '/home/claude/arte/r3d'); import props3d as P3
os.makedirs(OUT + '/dungeon', exist_ok=True)
N = 256

def pnoise(seed, sig, n=N, w=None):
    r = np.random.default_rng(seed); a = r.random((n, w or n)).astype(np.float32)
    a = gaussian_filter(a, sig, mode='wrap'); a -= a.min(); a /= a.max() + 1e-6; return a
def fbm(seed, sigs=(24, 10, 4, 1.5)):
    out = 0; amp = 1; tot = 0
    for i, s in enumerate(sigs): out = out + pnoise(seed + i, s) * amp; tot += amp; amp *= .55
    return out / tot
def ramp(n, c1, c2): return np.array(c1, np.float32) + (np.array(c2, np.float32) - np.array(c1, np.float32)) * n[..., None]

def floor_tex(t, seed):
    r = random.Random(seed); base = ramp(fbm(seed), t['f1'], t['f2'])
    base += ((pnoise(seed + 9, .7) - .5) * 18)[..., None]
    im = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im, 'RGBA')
    st = t['floor']
    if st in ('slab', 'slab64'):
        s = 64 if st == 'slab64' else 32
        for y0 in range(0, N, s):
            for x0 in range(0, N, s):
                k = r.uniform(-14, 14); d.rectangle([x0, y0, x0 + s - 1, y0 + s - 1], fill=(int(128 + k), int(128 + k), int(128 + k), 26))
                d.line([(x0, y0), (x0 + s - 1, y0)], fill=(255, 255, 255, 34)); d.line([(x0, y0), (x0, y0 + s - 1)], fill=(255, 255, 255, 26))
                d.rectangle([x0, y0 + s - 2, x0 + s - 1, y0 + s - 1], fill=(0, 0, 0, 110)); d.rectangle([x0 + s - 2, y0, x0 + s - 1, y0 + s - 1], fill=(0, 0, 0, 100))
                if r.random() < .3:
                    px, py = x0 + r.randrange(s), y0 + r.randrange(s); pts = [(px, py)]
                    for _ in range(r.randint(2, 4)): px = min(x0 + s - 2, max(x0 + 1, px + r.randint(-7, 7))); py = min(y0 + s - 2, max(y0 + 1, py + r.randint(-7, 7))); pts.append((px, py))
                    d.line(pts, fill=(0, 0, 0, 120))
                if t.get('rune') and r.random() < .12:
                    cx, cy = x0 + s // 2, y0 + s // 2; d.ellipse([cx - 8, cy - 8, cx + 8, cy + 8], outline=t['rune'] + (150,), width=1); d.line([(cx - 5, cy), (cx + 5, cy)], fill=t['rune'] + (150,)); d.line([(cx, cy - 5), (cx, cy + 5)], fill=t['rune'] + (150,))
    elif st == 'brick':
        for j, y0 in enumerate(range(0, N, 16)):
            off = 16 if j % 2 else 0
            for x0 in range(-off, N, 32):
                k = r.uniform(-16, 16); d.rectangle([x0 + 1, y0 + 1, x0 + 30, y0 + 14], fill=(int(128 + k),) * 3 + (30,))
                d.line([(x0, y0 + 15), (x0 + 31, y0 + 15)], fill=(0, 0, 0, 120)); d.line([(x0 + 31, y0), (x0 + 31, y0 + 15)], fill=(0, 0, 0, 110))
                d.line([(x0 + 1, y0 + 1), (x0 + 30, y0 + 1)], fill=(255, 255, 255, 30))
    elif st == 'cave':
        for _ in range(420):
            x, y = r.uniform(0, N), r.uniform(0, N); rr = r.uniform(1, 3.4); g = r.randint(-30, 30)
            for ox in (-N, 0, N):
                for oy in (-N, 0, N):
                    d.ellipse([x + ox - rr, y + oy - rr * .7, x + ox + rr, y + oy + rr * .7], fill=(0, 0, 0, 70)); d.ellipse([x + ox - rr * .7, y + oy - rr * .7, x + ox + rr * .2, y + oy], fill=(255, 255, 255, 40))
    elif st == 'snow':
        for _ in range(900):
            x, y = r.uniform(0, N), r.uniform(0, N); d.point((x, y), fill=(255, 255, 255, 140))
    a = np.array(im.convert('RGBA')).astype(np.float32)
    if t.get('cracks'):
        m = pnoise(seed + 50, 2.2); veins = np.clip(1 - np.abs(m - .5) * 30, 0, 1)
        a[..., :3] = a[..., :3] * (1 - veins[..., None]) + np.array(t['cracks'], np.float32) * veins[..., None]
    if t.get('moss'):
        m = np.clip((fbm(seed + 70) - .58) * 6, 0, 1); a[..., :3] = a[..., :3] * (1 - m[..., None] * .7) + np.array(t['moss'], np.float32) * m[..., None] * .7
    if t.get('frost'):
        m = np.clip((fbm(seed + 80) - .5) * 4, 0, 1); a[..., :3] = a[..., :3] * (1 - m[..., None] * .5) + 235 * m[..., None] * .5
    return Image.fromarray(np.clip(a[..., :3], 0, 255).astype(np.uint8))

def brick_tex(seed=3):
    """tijolos de pedra (procedural, 64 de altura, contínuo na horizontal)"""
    r = random.Random(seed); a = np.zeros((64, 160, 3), np.float32) + 52
    for j in range(4):
        off = 20 if j % 2 else 0
        for x0 in range(-off, 160, 40):
            k = r.uniform(.82, 1.12); xa, xb = max(0, x0 + 1), min(160, x0 + 39)
            if xa >= xb: continue
            blk = np.full((15, xb - xa, 3), 128 * k, np.float32); blk[:2] *= 1.25; blk[-3:] *= .72; blk[:, :2] *= 1.12; blk[:, -2:] *= .8
            a[j * 16 + 1:j * 16 + 16, xa:xb] = blk
    a += (np.random.default_rng(seed).random((64, 160)) - .5)[..., None] * 22
    return a
brick = brick_tex()
def face_tex(t, seed):
    if t['wall'] == 'brick':
        b = np.tile(brick, (1, 2, 1))[:, :N]
        g = b.mean(axis=2, keepdims=True) / 128
        col = g * np.array(t['w1'], np.float32)
    else:
        n = fbm(seed + 3, (10, 4, 1.5))
        col = ramp(n[:64], t['w1'], t['w2'])
        strata = (np.sin(np.arange(64)[:, None] / 64 * math.pi * 5 + n[:64, :] * 4) * 14)[..., None]; col = col + strata
    col = col * np.linspace(1.05, .6, 64)[:, None, None]
    return Image.fromarray(np.clip(col, 0, 255).astype(np.uint8))
def top_tex(t, seed):
    n = fbm(seed + 5, (20, 8, 3)); col = ramp(n, t['t1'], t['t2'])
    hi = np.clip((pnoise(seed + 6, 1.2) - .7) * 4, 0, 1); col += (hi * 30)[..., None]
    return Image.fromarray(np.clip(col, 0, 255).astype(np.uint8))
def liquid_tex(t, seed, f):
    n = fbm(seed + 7 + f, (18, 8, 3)); col = ramp(n, t['l1'], t['l2'])
    w = np.clip(1 - np.abs(pnoise(seed + 30 + f, 3) - .5) * 14, 0, 1); col += (w * 60)[..., None] * np.array(t.get('lh', (1, 1, 1)))
    return Image.fromarray(np.clip(col, 0, 255).astype(np.uint8))

THEMES = {
    'esgoto':  dict(n='Esgoto', floor='brick', f1=(52, 58, 50), f2=(78, 86, 72), moss=(54, 80, 40), wall='brick', w1=(96, 108, 92), t1=(22, 26, 22), t2=(44, 50, 40), l1=(40, 70, 30), l2=(80, 120, 40), lh=(.6, 1, .4), amb=[6, 10, 8, .8], torch=[180, 255, 140], fog=[60, 100, 60]),
    'floresta': dict(n='Ruínas da Floresta', floor='slab', f1=(60, 66, 56), f2=(96, 104, 86), moss=(46, 86, 36), wall='brick', w1=(110, 118, 96), t1=(24, 40, 22), t2=(46, 70, 36), l1=(18, 50, 64), l2=(34, 86, 104), amb=[8, 14, 10, .72], torch=[255, 190, 110], fog=[70, 110, 80]),
    'caverna': dict(n='Caverna', floor='cave', f1=(70, 56, 42), f2=(112, 92, 68), wall='rock', w1=(84, 66, 50), w2=(128, 104, 80), t1=(26, 20, 16), t2=(50, 40, 32), l1=(16, 36, 50), l2=(30, 70, 90), amb=[8, 6, 4, .8], torch=[255, 170, 90], fog=[90, 70, 50]),
    'cripta':  dict(n='Cripta', floor='slab', f1=(54, 50, 62), f2=(80, 76, 90), wall='brick', w1=(104, 98, 120), t1=(18, 16, 24), t2=(40, 36, 50), l1=(12, 14, 30), l2=(30, 34, 70), amb=[4, 3, 14, .85], torch=[140, 255, 170], fog=[80, 60, 120], rune=(140, 120, 200)),
    'pantano': dict(n='Pântano', floor='cave', f1=(54, 60, 34), f2=(88, 92, 50), moss=(60, 100, 30), wall='rock', w1=(60, 72, 40), w2=(96, 110, 60), t1=(18, 26, 14), t2=(38, 50, 26), l1=(60, 120, 20), l2=(140, 220, 40), lh=(.7, 1, .3), amb=[6, 12, 4, .78], torch=[190, 255, 90], fog=[100, 140, 60]),
    'mina':    dict(n='Mina Profunda', floor='cave', f1=(76, 70, 64), f2=(116, 108, 98), wall='rock', w1=(90, 86, 82), w2=(138, 130, 120), t1=(24, 22, 20), t2=(50, 46, 42), l1=(20, 34, 44), l2=(40, 70, 86), amb=[8, 7, 6, .8], torch=[255, 200, 120], fog=[90, 90, 90]),
    'gelo':    dict(n='Caverna de Gelo', floor='slab64', f1=(120, 150, 176), f2=(176, 206, 228), frost=1, wall='brick', w1=(150, 186, 220), t1=(40, 60, 86), t2=(90, 120, 150), l1=(40, 90, 140), l2=(110, 180, 230), amb=[4, 10, 24, .7], torch=[140, 210, 255], fog=[180, 220, 255]),
    'lava':    dict(n='Forja Infernal', floor='cave', f1=(34, 26, 24), f2=(64, 48, 42), cracks=(255, 110, 30), wall='rock', w1=(60, 34, 28), w2=(110, 60, 40), t1=(16, 10, 8), t2=(40, 22, 16), l1=(200, 60, 10), l2=(255, 190, 60), lh=(1, .8, .3), amb=[14, 4, 2, .76], torch=[255, 120, 40], fog=[160, 60, 30], glow=1),
    'abismo':  dict(n='Abismo', floor='slab', f1=(26, 20, 34), f2=(48, 38, 62), rune=(170, 90, 255), wall='brick', w1=(70, 56, 96), t1=(8, 6, 14), t2=(26, 20, 40), l1=(20, 6, 40), l2=(80, 30, 140), lh=(.8, .4, 1), amb=[6, 2, 14, .86], torch=[200, 120, 255], fog=[110, 60, 170]),
    'cristal': dict(n='Ninho Cristalino', floor='slab64', f1=(40, 62, 70), f2=(70, 104, 112), rune=(90, 230, 255), wall='rock', w1=(50, 80, 96), w2=(90, 140, 160), t1=(12, 24, 32), t2=(30, 54, 66), l1=(20, 120, 150), l2=(90, 240, 255), lh=(.5, 1, 1), amb=[4, 10, 14, .78], torch=[120, 240, 255], fog=[80, 180, 200]),
    'natal':   dict(n='Oficina Gelada', floor='snow', f1=(176, 186, 200), f2=(224, 232, 244), frost=1, wall='brick', w1=(170, 120, 110), t1=(60, 70, 90), t2=(120, 130, 150), l1=(60, 110, 160), l2=(140, 200, 240), amb=[6, 10, 26, .6], torch=[255, 160, 120], fog=[220, 230, 255]),
}
info = {}
for i, (k, t) in enumerate(THEMES.items()):
    s = 100 + i * 17
    fl = floor_tex(t, s); tp = top_tex(t, s); fc = face_tex(t, s); l0 = liquid_tex(t, s, 0); l1 = liquid_tex(t, s, 1)
    img = Image.new('RGB', (N, N * 4 + 64)); img.paste(fl, (0, 0)); img.paste(tp, (0, N)); img.paste(fc, (0, N * 2)); img.paste(l0, (0, N * 2 + 64)); img.paste(l1, (0, N * 3 + 64))
    img.save(f'{OUT}/dungeon/{k}.jpg', quality=88)
    info[k] = {'n': t['n'], 'amb': t['amb'], 'torch': t['torch'], 'fog': t['fog'], 'glow': t.get('glow', 0)}

# ---------------------------------------------------------------- decorações de dungeon
SPR = {}
DEC = ['bcry0', 'bcry1', 'gcry0', 'gcry1', 'grcry0', 'pcry0', 'pcry1', 'rcry0', 'rcry1', 'boulder0', 'mboulder0', 'rcluster0', 'barrels10', 'barrels11', 'crates0', 'chest20', 'chest21', 'xtree0', 'wreath0',
       'column', 'columnI', 'columnR', 'brazier', 'brazierI', 'sconce', 'bones', 'mushG', 'mushP', 'mushR', 'spikeI', 'spikeR', 'web', 'bannerR', 'bannerP', 'bannerG']
SPR.update(P3.build(DEC))
names = sorted(SPR, key=lambda k: -SPR[k].height); AW = 1024; x = y = 0; rowh = 0; rects = {}
for k in names:
    s = SPR[k]
    if x + s.width > AW: x = 0; y += rowh + 2; rowh = 0
    rects[k] = [x, y, s.width, s.height]; x += s.width + 2; rowh = max(rowh, s.height)
A = Image.new('RGBA', (AW, y + rowh + 2))
for k, r_ in rects.items(): A.alpha_composite(SPR[k], (r_[0], r_[1]))
A.save(OUT + '/dungeon/decor.png')
json.dump({'themes': info, 'rects': rects}, open(OUT + '/dungeon/themes.json', 'w'), separators=(',', ':'), ensure_ascii=False)

print('temas', len(THEMES), 'decor', A.size)
