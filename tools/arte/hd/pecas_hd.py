"""Refaz em HD (2×) as peças da cidade a partir dos mesmos modelos 3D do desenho normal.
Uso: python3 pecas_hd.py <assets> <fonte: 35|36|99|cid|dec> [filtro]  → /tmp/hd/<fonte>.pkl
Cada peça é recortada exatamente na caixa da peça atual e conferida contra ela (reduzida a 1×)."""
import sys, os, json, re, pickle, time
import numpy as np, cv2
from PIL import Image
from multiprocessing import Pool

K = 2
ASSETS, FONTE = sys.argv[1], sys.argv[2]
FIL = re.compile(sys.argv[3]) if len(sys.argv) > 3 else None
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'pintura')
sys.path.insert(0, P)
import pintura

_reduz = pintura.reduz
pintura.reduz = lambda img, ss=pintura.SS, nit=.55: _reduz(img, ss // K, nit)

def sombra_chao(im, foot, forca=.34, comp=.42, alt=1.0, borra=2.4, base=True):
    """a mesma sombra do chão, com todas as medidas no dobro"""
    a = np.array(im); H, W = a.shape[:2]; foot *= K; pr = int(H * comp) + 8 * K; pb = 8 * K; al = a[..., 3].astype(np.float32) / 255; fy = H - foot
    M = np.float32([[1, -comp, comp * fy], [0, .16 * alt, fy * (1 - .16 * alt)]])
    s = cv2.warpAffine(al, M, (W + pr, H + pb), flags=cv2.INTER_LINEAR); s = cv2.GaussianBlur(s, (0, 0), borra * K) * forca
    if base:
        col = np.nonzero(al[max(0, fy - 7 * K):fy + 1].max(0) > .5)[0]
        if len(col):
            c0, c1 = col[0], col[-1]; yy, xx = np.mgrid[0:H + pb, 0:W + pr]
            r = np.hypot((xx - (c0 + c1) / 2) / ((c1 - c0) / 2 + 5 * K), (yy - fy + 1) / (5.5 * K)); s = np.maximum(s, np.clip(1.15 - r, 0, 1) * .5)
    out = np.zeros((H + pb, W + pr, 4), np.float32); out[..., 3] = s; A = np.zeros_like(out); A[:H, :W] = a / 255.
    ta = A[..., 3:4]; oa = ta + out[..., 3:4] * (1 - ta); rgb = (A[..., :3] * ta + np.array([.05, .05, .09]) * out[..., 3:4] * (1 - ta)) / np.maximum(oa, 1e-4)
    return Image.fromarray((np.dstack([rgb, oa]) * 255).astype(np.uint8), 'RGBA')

def novo(im, foot, lw, lh, somb=True, **k):
    """devolve a imagem em 2× e o canto (em 1×) da caixa lógica"""
    W, H = im.width // K, im.height // K
    return (sombra_chao(im, foot, **k) if somb else im), ((W - lw) // 2, H - foot + 1 - lh)

pintura.sombra_chao = sombra_chao
for nome in ('folhas', 'casas'):
    m = __import__(nome); m.sombra_chao = sombra_chao
import montar_util
montar_util.sombra_chao = sombra_chao
montar_util.novo = novo
montar_util.pads = lambda im, bx, by, lw, lh: (im, (bx, by))

def atlas_de(nome):
    j = json.load(open(f'{ASSETS}/{nome}.json'))
    return j['rects']

def cortar(k, r, im, canto):
    """recorta a imagem 2× na caixa da peça atual"""
    bx, by = canto; lw, lh = r[2], r[3]
    l, t, rr, b = r[4:8] if len(r) >= 8 else (0, 0, 0, 0)
    return im.crop((K * (bx - l), K * (by - t), K * (bx + lw + rr), K * (by + lh + b)))

JOBS = {}  # nome → função que devolve (imagem 2× recortada)

def reg_catalogo(F, CAS, casa, rects):
    from casas import Scene, pinta
    for k, (a, kw) in CAS.items():
        def f(k=k, a=a, kw=kw):
            im, Pj, foot = casa(*a, **kw)
            tw = a[0]; lw = tw * 32 - 14; H0 = im.height // K; bb = im.getbbox()
            lh = H0 - foot + 1 - bb[1] // K
            im2, canto = novo(im, foot, lw, lh, alt=1.4)
            r = rects[k]
            return cortar(k, r, im2, ((im.width // K - r[2]) // 2, H0 - foot + 1 - r[3]))
        if k in rects: JOBS[k] = f
    for k, (fn, W, H, pal, somb, foot, kw) in F.items():
        def f(k=k, fn=fn, W=W, H=H, pal=pal, somb=somb, foot=foot, kw=kw):
            sc = Scene(); fn(sc); im = pinta(sc, W, H, foot, pal, **kw); r = rects[k]
            im2, canto = novo(im, foot, r[2], r[3], somb)
            return cortar(k, r, im2, canto)
        if k in rects: JOBS[k] = f

if FONTE in ('35', '36', '99'):
    if FONTE == '35':
        import novos35 as N; rects = atlas_de('extra2'); F, CAS = N.F, N.CAS
    elif FONTE == '36':
        import novos36 as M; rects = atlas_de('extra3'); F, CAS = M.F, M.CAS
    else:
        import novos99b, novos35 as N; rects = atlas_de('extra5'); F, CAS = N.F, N.CAS
    import casas
    reg_catalogo(F, CAS, casas.casa, rects)
    if FONTE == '99':
        for k, (fn, foot) in novos99b.ARV.items():
            def f(k=k, fn=fn, foot=foot):
                im = fn(); r = rects[k]; W, H = im.width // K, im.height // K
                if W < r[2] - 2: raise ValueError('sem versão 2×')
                i2, canto = novo(im, foot, r[2], r[3]); return cortar(k, r, i2, canto)
            if k in rects: JOBS[k] = f
elif FONTE in ('cid', 'dec'):
    # peças de pedra, madeira e pano da praça (árvores e plantas pintadas ficam com cidade_hd.py)
    import casas
    from casas import *
    import props3d as P3
    OLD = json.load(open(ASSETS + ('/city.json' if FONTE == 'cid' else '/dungeon/themes.json')))['rects']
    def do_modelo(fn, W, H, extra=None, m=10, somb=True, pal=None, base=None, **kw):
        o = P3.render_prop(base or fn, W, H, extra, crop=False).getbbox(); sc = Scene(); fn(sc); im = casas.pinta(sc, W + 2 * m, H + 2 * m, 4 + m, pal, **kw)
        if somb: im = sombra_chao(im, 4 + m)
        return im, (o[0] + m, o[1] + m)
    ESPECIAL = {'holly0', 'sconce', 'wreath0', 'wreath1', 'web', 'bannerR', 'bannerG', 'bannerP'}
    _pa = P3.CATALOG['portal'][0]
    def fonte(sc): P3.fountain3d(sc); sc.cyl('water', v(0, 17.4, -60), 66, .8, rr=.2); sc.cyl('water', v(0, 61, -60), 25, .8, rr=.2)
    def portal_novo(sc): _pa(sc); g = sc.gid['dark']; sc.prims = [p for p in sc.prims if p[1] != g]
    for k, (fn, W, H, ex) in P3.CATALOG.items():
        if k == 'portal': fn = portal_novo
        if k == 'fountain': fn = fonte
        if k in OLD:
            JOBS[k] = (lambda k=k, fn=fn, W=W, H=H, ex=ex: cortar(k, OLD[k], *do_modelo(fn, W, H, ex, base=_pa if k == 'portal' else None, somb=k not in ESPECIAL, pal={'plaster': '#d9c193'}, cristal='cry' in k, vortice=(0, 82) if k == 'portal' else None)))

def faz(k):
    t = time.time()
    try:
        im = JOBS[k]()
        return k, np.array(im), round(time.time() - t, 1)
    except Exception as e:
        return k, None, repr(e)

if __name__ == '__main__':
    os.makedirs('/tmp/hd', exist_ok=True)
    L = [k for k in JOBS if not FIL or FIL.search(k)]
    t = time.time()
    with Pool(2) as p: R = p.map(faz, L, chunksize=1)
    out = {k: a for k, a, _ in R if a is not None}
    for k, a, e in R:
        if a is None: print('ERRO', k, e)
    pickle.dump(out, open(f'/tmp/hd/{FONTE}.pkl', 'wb'))
    print(FONTE, len(out), 'de', len(L), 'peças em', round(time.time() - t), 's')
