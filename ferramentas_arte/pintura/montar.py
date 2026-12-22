"""Monta todos os arquivos de cenário do jogo. Uso: python3 montar.py <pasta assets do jogo>"""
import sys, json, pickle, inspect
from casas import *; from cidade import chao_cidade; from chao import tudo, ORDEM; import dungeons; import props3d as P3, extras3d as X3
OUT = sys.argv[1]; SO = set(sys.argv[2].split(',')) if len(sys.argv) > 2 else None; J = json.load(open('/tmp/city_old/city.json')); OLD = J['rects']
def telh(sc, W, Dp, Hw, Hr, ov=10, rows=9):
    agua(sc, 'telha', v(0, Hw - 2, ov), v(0, Hw + Hr, -Dp / 2), W / 2 + ov); agua(sc, 'telha', v(0, Hw - 2, -Dp - ov), v(0, Hw + Hr, -Dp / 2), W / 2 + ov); sc.box('timber', v(0, Hw + Hr + 1, -Dp / 2), (W / 2 + ov + 1, 2.6, 3.2), rr=1)
P3.gable_roof = telh; COLX = {**{k: c[0] if isinstance(c[0], str) else '#%02x%02x%02x' % tuple(int(x) for x in c[0]) for k, c in P3.COL.items() if k not in PAL}, **{k: (c[0] if isinstance(c[0], str) else '#%02x%02x%02x' % tuple(int(x) for x in c[0])) for k, c in X3.EX.items() if k not in PAL and k not in P3.COL}}; PAL.update(COLX)
for k in COLX:
    if k.startswith('cast') and k != 'castr': TIPO[k] = 'muro'
    if k == 'castr': TIPO[k] = 'telha'
    if k.startswith('slate'): TIPO[k] = 'pedra'
def pads(im, bx, by, lw, lh):
    """im com caixa lógica em (bx,by,lw,lh) → recorta o que sobra e devolve (im, [e,c,d,b])"""
    a, b, c, d = im.getbbox(); a = min(a, bx); b = min(b, by); c = max(c, bx + lw); d = max(d, by + lh); return im.crop((a, b, c, d)), [int(round(q)) for q in (bx - a, by - b, c - bx - lw, d - by - lh)]
def do_modelo(fn, W, H, extra=None, m=10, somb=True, pal=None, base=None, **kw):
    """mesmo modelo de antes: a caixa lógica é exatamente o recorte antigo"""
    o = P3.render_prop(base or fn, W, H, extra, crop=False).getbbox(); sc = Scene(); fn(sc); W2, H2 = W + 2 * m, H + 2 * m; im = pinta(sc, W2, H2, 4 + m, pal, **kw)
    if somb: im = sombra_chao(im, 4 + m)
    return (*pads(im, o[0] + m, o[1] + m, o[2] - o[0], o[3] - o[1]),)
def novo(im, foot, lw, lh, somb=True, **k):
    """modelo novo: pé no centro embaixo da caixa lógica"""
    W, H = im.size; i2 = sombra_chao(im, foot, **k) if somb else im; return pads(i2, (W - lw) // 2, H - foot + 1 - lh, lw, lh)
S = {}; L = lambda k: OLD[k][2:4]; quer = lambda k: not SO or any(k.startswith(q) for q in SO)
def ad(k, f):
    if quer(k): im, p = f(); r = L(k); S[k] = (im, r[0], r[1], p)
A_ = lambda *a, foot=8, **k: (lambda: None)
def arv(nm, *a, **k): ad(nm, lambda: novo(arvore(*a, **k), 8, *L(nm)))
arv('big1', 1, 168, 196, 62, 62, 52, nb=13); arv('big2', 2, 168, 196, 60, 62, 52, '#4c7c38', '#a8b850', nb=13); arv('big3', 3, 180, 180, 54, 68, 46, '#719844', '#dcd060', nb=14, r0=7); arv('big4', 4, 180, 180, 54, 68, 46, '#46743a', '#9cb04a', nb=14, r0=7)
arv('oak', 5, 160, 180, 54, 58, 48, '#587f34', '#c2b850', nb=12, r0=8, casca='#6b4c32'); arv('maple0', 6, 280, 330, 100, 108, 90, '#6a9040', '#d8d060', nb=20, r0=15, tam=4.2); arv('apple0', 7, 104, 116, 38, 36, 30, '#5c8a36', '#c8cc58', r0=4, tam=3, fruta=('#d8402c', 16, 2.4)); arv('cherry0', 8, 112, 122, 40, 39, 32, '#e79ab4', '#ffe4e4', r0=4.4, tam=2.9, forma='petala', casca='#5e4238')
for i, (c, q) in enumerate((('#44784a', '#a8bc5c'), ('#4a7038', '#b0b050'), ('#336650', '#84b078'))): ad(f'pine{i}', lambda: novo(pinheiro(i + 1, 96, 132, [112, 104, 116][i], 36, c, q), 7, *L(f'pine{i}')))
for i, (c, q, h) in enumerate((('#588834', '#c0c850', 1), ('#447038', '#a4b84c', .92), ('#84a03c', '#dcd464', 1), ('#4c7832', '#b0bc4c', .82))): ad(f'tall{i}', lambda: novo(arvore(30 + i, 90, 150, 34 * h, 25, 54 * h, c, q, nb=13, r0=4.4, tam=3.1), 8, *L(f'tall{i}')))
LF = ['#648f38', '#46703a', '#557f34', '#86a344']; 
for i in range(10): ad(f'bush{i}', lambda: novo(arbusto(10 + i, 52, 44, 15 + i % 3, 14 + i % 4, LF[i % 4], ['#cccc58', '#a0b450', '#c0c050', '#e0d870'][i % 4]), 4, *L(f'bush{i}')))
for i in range(24): ad(f'flowering{i}', lambda: novo(arbusto(40 + i, 56, 48, 18, 16, LF[i % 3], flores=P3.FLOW[i % 12], nf=11, fr=1.9), 4, *L(f'flowering{i}')))
for i in range(1, 13):
    if i in (2, 3): ad(f'mixed{i}', lambda: novo(capim(60 + i, 44, 64, 9, 44 if i == 2 else 38, 26, larg=1.5), 4, *L(f'mixed{i}')))
    elif i % 3 == 0: ad(f'mixed{i}', lambda: novo(capim(70 + i, 40, 34, 11, 17, 30, LF[i % 4], flores=P3.FLOW[(i * 5) % 12]), 4, *L(f'mixed{i}')))
    else: ad(f'mixed{i}', lambda: novo(arbusto(70 + i, 40, 34, 11, 10, LF[(i + 1) % 4], flores=P3.FLOW[(i * 5) % 12], nf=6, fr=1.6), 4, *L(f'mixed{i}')))
ad('tgrass0', lambda: novo(capim(1, 84, 90, 25, 60, 64, '#6f9240', '#d0c86a'), 4, *L('tgrass0'))); ad('tgrass1', lambda: novo(capim(2, 74, 74, 21, 50, 48, '#648a3c', '#c4c464'), 4, *L('tgrass1')))
def canteiro(seed, W, D, fl, lw, lh):
    rng = np.random.default_rng(seed); sc = Scene(); sc.box('soil', v(0, 4, -D / 2), (W / 2 - 3, 4, D / 2 - 3), rr=1)
    for z in (0, -D):
        x = -W / 2
        while x < W / 2: w = rng.uniform(9, 15); sc.box('stone' if rng.random() < .5 else 'stonel', v(x + w / 2, 5, z), (w / 2 - .3, 5 + rng.uniform(-1, .6), 4), rr=2); x += w
    for x in (-W / 2, W / 2):
        z = 0
        while z > -D: w = rng.uniform(9, 14); sc.box('stone2' if rng.random() < .5 else 'stone', v(x, 5, z - w / 2), (4, 5 + rng.uniform(-1, .6), w / 2 - .3), rr=2); z -= w
    IW = int(W + 40); IH = int(D * .5 + 70); im, _ = pinta(sc, IW, IH, 14, cru=True); OY = IH - 14; it = sorted([(rng.uniform(-D + 6, -5), rng.uniform(-W / 2 + 8, W / 2 - 8)) for _ in range(int(W * D / 62))])
    for z, x in it:
        f = 14 - z * U[2] * -1; yb = 8 * U[1] + z * U[2] * 1; capim(int(rng.integers(1e6)), IW, IH, 4.5, rng.uniform(9, 15), 7, LF[int(rng.integers(3))], foot=14 + 8 * U[1] + (-z) * .5, img=im, x0=x)
        c = hexc(PAL[fl[int((x / W + .5) * len(fl) * 2) % len(fl)]]); 
        for _ in range(2): flor(im, (IW / 2 + x + rng.uniform(-3, 3)) * SS, (OY - 8 * U[1] + z * .5 - rng.uniform(8, 14)) * SS, rng.uniform(1.9, 2.6) * SS, c, rng, 6)
    return novo(reduz(im), 14, lw, lh, alt=.6)
ad('sfbed0', lambda: canteiro(3, 80, 66, ('red', 'pink', 'white'), *L('sfbed0'))); ad('sfbed20', lambda: canteiro(4, 80, 66, ('purple', 'white', 'pink'), *L('sfbed20'))); ad('fbed0', lambda: canteiro(5, 194, 92, ('red', 'yellow', 'white', 'pink', 'purple'), *L('fbed0')))
ESPECIAL = {'holly0', 'sconce', 'wreath0', 'wreath1', 'web', 'bannerR', 'bannerG', 'bannerP'}
_pa = P3.CATALOG['portal'][0]
def fonte(sc): P3.fountain3d(sc); sc.cyl('water', v(0, 17.4, -60), 66, .8, rr=.2); sc.cyl('water', v(0, 61, -60), 25, .8, rr=.2)
def portal_novo(sc): _pa(sc); g = sc.gid['dark']; sc.prims = [p for p in sc.prims if p[1] != g]
for k, (fn, W, H, ex) in P3.CATALOG.items():
    if k == 'portal': fn = portal_novo
    if k == 'fountain': fn = fonte
    if k in S or k not in OLD or not quer(k): continue
    im, p = do_modelo(fn, W, H, ex, base=_pa if k == 'portal' else None, somb=k not in ESPECIAL, pal={'plaster': '#d9c193'}, cristal='cry' in k, vortice=(0, 82) if k == 'portal' else None); r = L(k); S[k] = (im, r[0], r[1], p)
FL = {f'flame{i}': (f, 32, 64, [0] * 4) for i, f in enumerate(P3.flame_frames())}
JAN = {}
for i, (a, kw) in enumerate(pickle.load(open('/tmp/houses.pkl', 'rb'))):
    k = f'house{i + 1}'
    if not quer(k): continue
    tw, th, r, wl, sd = a; im, P, f = casa(tw, th, r, wl, sd, kw['sign'], palha=i in (4, 9, 12)); lw, lh = L(k); W0, H0 = im.size; JAN[k] = [(q[0], q[1] - (W0 - lw) / 2, q[2] - (H0 - f + 1 - lh)) for q in P]; im, p = novo(im, f, lw, lh, alt=1.4); S[k] = (im, lw, lh, p)
if quer('temple'):
    fn, WIN, w, Dp, Hw, Hr = P3.temple_model(); Hc = int(Hw * .87 + Dp * .5 + Hr * .87 + 200); o = (0, Hc - L('temple')[1]); sc = Scene(); fn(sc); TIPO['stonel'] = 'muro'
    im, _ = pinta(sc, w + 40, Hc + 20, 24, {'telha': '#5f6b7c', 'roof': '#5f6b7c', 'stonel': '#b5a98e'}, cru=True); TIPO['stonel'] = 'pedra'; rng = np.random.default_rng(3)
    for s in (-1, 1): folhagem(im, [(s * (246 - t * 2 - rng.uniform(0, 12)), 14 + t * 4.4, 6, rng.uniform(5, 8)) for t in range(18)], (w + 40) / 2, Hc + 20 - 24, '#54803a', rng, 3, 1., quente='#b8c458')
    for x in np.linspace(-250, 250, 40):
        if abs(x) > 110: capim(int(rng.integers(1e6)), w + 40, Hc + 20, 8, rng.uniform(8, 16), 10, foot=22, img=im, x0=x)
    im = sombra_chao(reduz(im), 24, alt=1.2); im, p = pads(im, 20, o[1], w, Hc - o[1]); lw, lh = L('temple'); S['temple'] = (im, w, Hc - o[1], p); print('templo', lw, lh, w, Hc - o[1])
def atlas(S, AW, png, webp=None):
    R = {}; x = y = rh = 0; it = sorted(S.items(), key=lambda q: -q[1][0].height); pos = {}
    for k, (im, lw, lh, p) in it:
        if x + im.width > AW: x = 0; y += rh + 2; rh = 0
        pos[k] = (x, y); R[k] = [x + p[0], y + p[1], int(lw), int(lh)] + (list(p) if any(p) else []); x += im.width + 2; rh = max(rh, im.height)
    A = Image.new('RGBA', (AW, y + rh)); [A.paste(S[k][0], pos[k]) for k in S]; A.save(png, 'WEBP', quality=90, alpha_quality=96, method=6); print(png, A.size, os.path.getsize(png) // 1024, 'KB'); return R
if SO and 'previa' not in SO:
    R = atlas(S, 1200, '/tmp/pt/parc.webp'); Q = Image.open('/tmp/pt/parc.webp').convert('RGBA'); b = Image.new('RGBA', Q.size, (98, 122, 60, 255)); b.alpha_composite(Q); b.save('/tmp/pt/parc.png'); sys.exit()
S.update(FL); J['rects'] = atlas(S, 2048, OUT + '/city_atlas.webp')
# luzes das janelas e fumaça nos lugares novos
kw = lambda l: l['r'] in (70, 80) and l.get('n') and l['f'] == 0
J['lights'] = [l for l in J['lights'] if not (kw(l) and l['r'] == 70)]; J['smokes'] = []
for o in J['objs']:
    for q in JAN.get(o['s'], []):
        if q[0] == 'chim': J['smokes'].append({'x': int(o['x'] + q[1]), 'y': int(o['y'] + q[2])})
        else: J['lights'].append({'x': int(o['x'] + q[1]), 'y': int(o['y'] + q[2]), 'r': 95 if q[0] == 'l' else 62, 'c': [255, 184, 96], 'f': 0, 'n': 1})
json.dump(J, open(OUT + '/city.json', 'w'), separators=(',', ':'))
T = tudo(); A = Image.new('RGB', (2048, 768)); [A.paste(Image.fromarray(T[k]), ((i % 8) * 256, (i // 8) * 256)) for i, k in enumerate(ORDEM)]; A.save(OUT + '/floors/floors.webp', quality=86, method=6); json.dump({k: '#%02x%02x%02x' % tuple(int(q) for q in T[k].reshape(-1, 3).mean(0)) for k in ORDEM}, open('/tmp/pt/cores.json', 'w'))
im = Image.fromarray(chao_cidade(np.array([[int(c) for c in r] for r in J['grid']]), T)); im.save(OUT + '/city.webp', quality=82, method=6); print('chao', os.path.getsize(OUT + '/city.webp') // 1024, 'KB')
full = im.convert('RGBA'); 
for o in sorted(J['objs'], key=lambda q: q['by']):
    q = S.get(o['s'])
    if q: full.alpha_composite(q[0].crop((max(0, -(o['x'] - q[3][0])), max(0, -(o['y'] - q[3][1])), q[0].width, q[0].height)), (max(0, o['x'] - q[3][0]), max(0, o['y'] - q[3][1]))) if o['x'] - q[3][0] < im.width and o['y'] - q[3][1] < im.height else 0
full.convert('RGB').save('/tmp/pt/full.png'); full.convert('RGB').resize((400, 312), Image.LANCZOS).save(OUT + '/city_mini.jpg', quality=88)
D = json.load(open('/tmp/city_old/dungeon_themes.json')); D['rects'] = atlas({k: S[k] for k in D['rects']}, 1024, OUT + '/dungeon/decor.webp'); json.dump(D, open(OUT + '/dungeon/themes.json', 'w'), separators=(',', ':'), ensure_ascii=False)
for i, k in enumerate(dungeons.TOM): dungeons.tema(k, 200 + i * 60).save(f'{OUT}/dungeon/{k}.webp', quality=84, method=6)
XS = {}; OX = json.load(open('/tmp/city_old/extra.json'))
for k, (fn, W, H) in X3.CAT.items():
    if k == 'castelo': sc = Scene(); fn(sc); c = pinta(sc, W, H, 4); o = P3.render_prop(fn, W, H, X3.EX, crop=False).getbbox(); c.crop(o).save(OUT + '/castelo.webp', quality=90); continue
    if k not in OX: continue
    im, p = do_modelo(fn, W, H, X3.EX, somb=k not in ('tapete', 'escada', 'escora')); XS[k] = (im, OX[k][2], OX[k][3], p)
json.dump(atlas(XS, 512, OUT + '/extra.webp'), open(OUT + '/extra.json', 'w'))
