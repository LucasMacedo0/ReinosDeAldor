"""Gera texturas contínuas (seamless) de cada tema de dungeon + atlas de decorações + sprites Stendhal."""
import numpy as np, json, os, random, math, shutil
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, label, find_objects
OUT = '/home/claude/aldor3/assets'
TM = '/home/claude/assets/tmwa-client-data/graphics/tiles/'
ST = '/home/claude/assets/stendhal/data/'
PR = '/home/claude/build/props/'
os.makedirs(OUT + '/dungeon', exist_ok=True); os.makedirs(OUT + '/st', exist_ok=True)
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

castle = Image.open(TM + 'castle1.png').convert('RGB')
brick = np.array(castle.crop((0, 128, 160, 192))).astype(np.float32)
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
def P(n): return Image.open(PR + n + '.png').convert('RGBA')
for n in ['bcry0', 'bcry1', 'gcry0', 'gcry1', 'grcry0', 'pcry0', 'pcry1', 'rcry0', 'rcry1', 'boulder0', 'mboulder0', 'rcluster0', 'barrels10', 'barrels11', 'crates0', 'chest20', 'chest21', 'xtree0', 'wreath0']:
    SPR[n] = P(n)
def column(c=(70, 66, 78)):
    im = Image.new('RGBA', (30, 82)); d = ImageDraw.Draw(im); c2 = tuple(max(0, v - 20) for v in c); c3 = tuple(min(255, v + 26) for v in c)
    d.rectangle([4, 68, 26, 81], fill=c2 + (255,)); d.rectangle([7, 12, 23, 70], fill=c + (255,)); d.rectangle([7, 12, 10, 70], fill=c3 + (255,)); d.rectangle([20, 12, 23, 70], fill=c2 + (255,))
    d.rectangle([2, 4, 28, 13], fill=c2 + (255,)); d.rectangle([0, 0, 30, 6], fill=c3 + (255,)); return im
def brazier(c=(60, 56, 66)):
    im = Image.new('RGBA', (30, 58)); d = ImageDraw.Draw(im); c2 = tuple(max(0, v - 18) for v in c); c3 = tuple(min(255, v + 30) for v in c)
    d.rectangle([4, 44, 26, 57], fill=c2 + (255,)); d.rectangle([7, 14, 23, 46], fill=c + (255,)); d.rectangle([7, 14, 10, 46], fill=c3 + (255,))
    d.rectangle([2, 6, 28, 15], fill=c2 + (255,)); d.ellipse([1, 0, 29, 12], fill=(30, 22, 18, 255)); d.ellipse([4, 2, 26, 9], fill=(200, 100, 40, 255)); return im
def sconce():
    im = Image.new('RGBA', (16, 26)); d = ImageDraw.Draw(im); d.rectangle([6, 8, 9, 25], fill=(60, 44, 30, 255)); d.polygon([(2, 4), (14, 4), (11, 10), (5, 10)], fill=(70, 64, 60, 255)); return im
def bones():
    im = Image.new('RGBA', (40, 22)); d = ImageDraw.Draw(im); r = random.Random(3)
    for _ in range(6):
        x, y = r.randint(2, 30), r.randint(4, 16); a = r.uniform(0, math.pi); L = r.randint(8, 14)
        x2, y2 = x + math.cos(a) * L, y + math.sin(a) * L * .5; d.line([(x, y), (x2, y2)], fill=(214, 206, 188, 255), width=2)
        for (px, py) in ((x, y), (x2, y2)): d.ellipse([px - 2, py - 2, px + 2, py + 2], fill=(226, 220, 204, 255))
    d.ellipse([22, 2, 34, 13], fill=(230, 224, 208, 255)); d.rectangle([25, 11, 31, 15], fill=(220, 214, 198, 255)); d.ellipse([24, 6, 27, 9], fill=(30, 20, 20, 255)); d.ellipse([29, 6, 32, 9], fill=(30, 20, 20, 255))
    return im
def mushroom(c):
    im = Image.new('RGBA', (30, 26)); d = ImageDraw.Draw(im)
    for (x, s) in ((4, 8), (14, 11), (22, 7)):
        d.rectangle([x + s // 2 - 1, 26 - s, x + s // 2 + 1, 25], fill=(220, 214, 190, 255)); d.pieslice([x - 1, 26 - s - s // 2 - 2, x + s + 1, 26 - s + s // 2], 180, 360, fill=c + (255,))
        d.point((x + s // 3, 26 - s - 2), fill=(255, 255, 255, 255))
    return im
def spikes(c):
    im = Image.new('RGBA', (40, 40)); d = ImageDraw.Draw(im); r = random.Random(5)
    for _ in range(5):
        x = r.randint(4, 32); h = r.randint(14, 36); w = r.randint(4, 8); d.polygon([(x - w, 39), (x + w, 39), (x, 39 - h)], fill=c + (255,)); d.line([(x, 39 - h), (x - w // 2, 39)], fill=(255, 255, 255, 140))
    return im
def web():
    im = Image.new('RGBA', (40, 40)); d = ImageDraw.Draw(im)
    for k in range(6):
        a = k * math.pi / 10; d.line([(0, 0), (math.cos(a) * 40, math.sin(a) * 40)], fill=(230, 230, 240, 120))
    for r_ in (10, 20, 30): d.arc([-r_, -r_, r_, r_], 0, 90, fill=(230, 230, 240, 110))
    return im
def banner(c):
    im = Image.new('RGBA', (24, 50)); d = ImageDraw.Draw(im); d.rectangle([0, 0, 23, 3], fill=(90, 70, 40, 255)); d.polygon([(2, 3), (22, 3), (22, 44), (17, 38), (12, 46), (7, 38), (2, 44)], fill=c + (255,)); d.ellipse([7, 14, 17, 24], outline=(220, 190, 90, 255), width=2); return im
SPR['column'] = column(); SPR['columnI'] = column((150, 180, 210)); SPR['columnR'] = column((70, 44, 38))
SPR['brazier'] = brazier(); SPR['brazierI'] = brazier((140, 170, 200)); SPR['sconce'] = sconce(); SPR['bones'] = bones()
SPR['mushG'] = mushroom((120, 220, 90)); SPR['mushP'] = mushroom((190, 100, 230)); SPR['mushR'] = mushroom((220, 60, 60))
SPR['spikeI'] = spikes((170, 220, 250)); SPR['spikeR'] = spikes((90, 40, 30)); SPR['web'] = web()
SPR['bannerR'] = banner((140, 30, 40)); SPR['bannerP'] = banner((90, 40, 140)); SPR['bannerG'] = banner((40, 100, 50))
names = sorted(SPR, key=lambda k: -SPR[k].height); AW = 1024; x = y = 0; rowh = 0; rects = {}
for k in names:
    s = SPR[k]
    if x + s.width > AW: x = 0; y += rowh + 2; rowh = 0
    rects[k] = [x, y, s.width, s.height]; x += s.width + 2; rowh = max(rowh, s.height)
A = Image.new('RGBA', (AW, y + rowh + 2))
for k, r_ in rects.items(): A.alpha_composite(SPR[k], (r_[0], r_[1]))
A.save(OUT + '/dungeon/decor.png')
json.dump({'themes': info, 'rects': rects}, open(OUT + '/dungeon/themes.json', 'w'), separators=(',', ':'), ensure_ascii=False)

# ---------------------------------------------------------------- sprites Stendhal (monstros grandes e pets)
STM = {'bat': 'monsters/animal/bat', 'giantrat': 'monsters/rodent/giantrat', 'archrat': 'monsters/ratfolk/archrat', 'wolf': 'monsters/animal/wolf', 'kobold': 'monsters/kobold/kobold',
       'giant_kobold': 'monsters/kobold/giant_kobold', 'mummy': 'monsters/mummy/mummy', 'royal_mummy': 'monsters/mummy/royal_mummy', 'frogman': 'monsters/frogman/frogman',
       'poison_shroom': 'monsters/mutant/poison_shroom', 'lamia': 'monsters/mutant/lamia', 'naga': 'monsters/mutant/naga', 'stone_golem': 'monsters/golem/stone_golem',
       'ice_elemental': 'monsters/elemental/ice_elemental', 'ice_golem': 'monsters/golem/ice_golem', 'ice_giant': 'monsters/giant_human/ice_giant', 'killer_snowflake': 'monsters/elemental/killer_snowflake',
       'fire_elemental': 'monsters/elemental/fire_elemental', 'imp': 'monsters/demon/imp', 'fire_demon': 'monsters/demon/fire_demon', 'balrog': 'monsters/mythical_animal/balrog',
       'beholder': 'monsters/beholder/beholder', 'elder_beholder': 'monsters/beholder/elder_beholder', 'gargoyle': 'monsters/gargoyle/gargoyle', 'dark_gargoyle': 'monsters/gargoyle/dark_gargoyle',
       'dark_angel': 'monsters/angel/dark_angel', 'chaos_warrior': 'monsters/chaos/chaos_warrior', 'red_dragon': 'monsters/dragon/red_dragon', 'bone_dragon': 'monsters/dragon/bone_dragon',
       'green_dragon': 'monsters/dragon/green_dragon', 'twin_head_dragon': 'monsters/dragon/twin_head_dragon', 'polar_bear': 'monsters/animal/polar_bear', 'old_ent': 'monsters/ent/old_ent',
       'pet_cat': 'cat', 'pet_dragon': 'baby_dragon', 'pet_fox': 'monsters/animal/fox', 'pet_bear': 'monsters/animal/babybear', 'pet_pegasus': 'monsters/mythical_being/pegasus_baby',
       'pet_fairy': 'monsters/fairy/littlefairy', 'pet_reindeer': 'monsters/animal/reindeer', 'pet_penguin': 'monsters/fowl/penguin'}
sizes = {}
for k, p in STM.items():
    src = ST + 'sprites/' + p + '.png'
    im = Image.open(src).convert('RGBA')
    if k == 'balrog': im = im.resize((im.width // 2, im.height // 2), Image.LANCZOS)
    im.save(f'{OUT}/st/{k}.png'); sizes[k] = [im.width // 3, im.height // 4]
json.dump(sizes, open(OUT + '/st/sizes.json', 'w'))
print('temas', len(THEMES), 'decor', A.size, 'st', len(sizes))
