"""Mais asas em pixel art (arte original de Reinos de Aldor).
Cada folha: 2 linhas (0 = vista de frente, 1 = de costas) x 4 quadros (bater de asas). Quadro 120x96.
Uso: python3 asas2.py <pasta_saida> [preview.png]"""
import math, sys, os, numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(__file__)); import asas as A1
SS = 4; W, H = 120, 96; HW = W // 2; SX, SY = 3, 44
rng0 = np.random.default_rng
def hx(c): c = c.lstrip('#'); return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))
def rot_pt(flap):
    r = math.radians(-8 + flap * 8); c, s = math.cos(r), math.sin(r)
    return lambda x, y: ((SX + x * c - y * s) * SS, (SY + x * s + y * c) * SS)
def finish(half_rgba, outline, mirror=True, extra=None):
    """recebe a meia asa em supersample (RGBA), reduz, espelha e contorna"""
    im = half_rgba.resize((HW, H), Image.NEAREST); a = np.array(im)
    full = np.concatenate([a[:, ::-1], a], 1) if mirror else a
    m = full[..., 3] > 0; o = np.zeros_like(m); o[1:] |= m[:-1]; o[:-1] |= m[1:]; o[:, 1:] |= m[:, :-1]; o[:, :-1] |= m[:, 1:]; o &= ~m
    if outline: full[o] = (*hx(outline), 255)
    if extra: extra(full)
    return full
def sheet(fn, name, out, flaps=(0, 1, 2, 1)):
    S = np.zeros((H * 2, W * 4, 4), np.uint8)
    for v in (0, 1):
        for i, f in enumerate(flaps): S[v * H:(v + 1) * H, i * W:(i + 1) * W] = fn(v, f, i)
    Image.fromarray(S).save(os.path.join(out, name + '.png')); return S
# ------------------------------------------------------------ morcego / demônio / ossos
def bat(v, flap, i, P):
    im = Image.new('RGBA', (HW * SS, H * SS)); d = ImageDraw.Draw(im); T0 = rot_pt(flap); T = lambda x, y: T0(x, y + 7); rng = rng0(P.get('seed', 3))
    Sh, E, Wr = (1, 2), (12, -18), (24, -28)
    tips = [(56, -14), (58, 6), (50, 24), (36, 34), (18, 30)]
    mem = [T(*Sh), T(*E), T(*Wr)]
    for a, b in zip(tips, tips[1:] + [(4, 14)]):
        mem.append(T(*a)); mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2; mem.append(T(mx + (Wr[0] - mx) * .28, my + (Wr[1] - my) * .28))
    mc = hx(P['mem'][v]); mc2 = hx(P['mem2'][v]); d.polygon(mem, fill=(*mc, 255))
    # dobras da membrana (faixas escuras entre os dedos)
    for t in tips[:-1]:
        p0 = T(*Wr); p1 = T(*t); q = T(t[0] - 6, t[1] + 8)
        d.polygon([p0, p1, q], fill=(*mc2, 255))
    if P.get('moss'):
        for k in range(14):
            x, y = rng.uniform(8, 40), rng.uniform(-24, 10); r = rng.uniform(1.5, 4)
            px, py = T(x, y); d.ellipse([px - r * SS, py - r * SS * .7, px + r * SS, py + r * SS * .7], fill=(*hx(P['moss'][v]), 255))
    if P.get('holes'):
        for k in range(P['holes']):
            x, y = rng.uniform(20, 46), rng.uniform(0, 26); px, py = T(x, y); r = rng.uniform(.8, 1.8) * SS; d.ellipse([px - r, py - r, px + r, py + r], fill=(0, 0, 0, 0))
    bc, bc2 = hx(P['bone'][v]), hx(P['bone2'][v]); bw = int(2.6 * SS)
    def bone(a, b, w=bw):
        d.line([T(*a), T(*b)], fill=(*bc2, 255), width=w + SS); d.line([T(*a), T(*b)], fill=(*bc, 255), width=w)
        mx, my = T((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); d.ellipse([mx - w * .6, my - w * .6, mx + w * .6, my + w * .6], fill=(*bc2, 255))
    bone(Sh, E, bw + SS); bone(E, Wr, bw + SS)
    for t in tips[:-1]: bone(Wr, t, bw - SS // 2)
    cl = hx(P['claw'])
    for t in tips[:-1]:
        p = T(*t); q = T(t[0] + 1, t[1] + 5); d.polygon([(p[0] - SS, p[1]), (p[0] + SS, p[1]), q], fill=(*cl, 255))
    p, q, r = T(Wr[0] - 2, Wr[1]), T(Wr[0] + 2, Wr[1]), T(Wr[0] - 3, Wr[1] - 10); d.polygon([p, q, r], fill=(*cl, 255))
    p, q, r = T(E[0] - 2, E[1]), T(E[0] + 2, E[1]), T(E[0] + 1, E[1] - 5); d.polygon([p, q, r], fill=(*cl, 255))
    d.ellipse([T(*Wr)[0] - bw, T(*Wr)[1] - bw, T(*Wr)[0] + bw, T(*Wr)[1] + bw], fill=(*bc, 255))
    def spine(full):
        if v == 1 and P.get('spine'):
            c = W // 2
            for k in range(5): y = SY + 1 + k * 4; full[y:y + 3, c - 3 + k // 3:c + 3 - k // 3] = (*bc, 255); full[y + 2, c - 3:c + 3] = (*bc2, 255)
    return finish(im, P['out'], extra=spine)
# ------------------------------------------------------------ penas (corvo, dourada)
def feathers(v, flap, i, P):
    A1.PAL = {0: [hx(c) for c in P['pal'][0]], 1: [hx(c) for c in P['pal'][1]]}; A1.OUT = {0: hx(P['out']), 1: hx(P['out'])}
    fr = A1.frame(v, flap)
    if P.get('trim'):   # borda dourada grossa no arco
        m = fr[..., 3] > 0; top = np.zeros_like(m); top[2:] = m[2:] & ~m[:-2]
        for k in range(1, 3): top[k:] |= top[:-k] & m[k:]
        fr[top & m] = (*hx(P['trim'][v]), 255)
    return fr
# ------------------------------------------------------------ borboleta / fada de gelo
def butterfly(v, flap, i, P):
    im = Image.new('RGBA', (HW * SS, H * SS)); d = ImageDraw.Draw(im); T = rot_pt(flap * 1.4)
    up = [(2, -2), (10, -22), (28, -36), (50, -40), (57, -32), (54, -16), (40, -4), (14, 2)]
    lo = [(3, 2), (24, 6), (40, 18), (40, 30) if not P.get('pointy') else (34, 44), (26, 40), (12, 30), (5, 14)]
    for poly, ci in ((up, 0), (lo, 1)):
        d.polygon([T(*p) for p in poly], fill=(*hx(P['fill'][v][ci]), 255))
        # células
        cx = sum(p[0] for p in poly) / len(poly); cy = sum(p[1] for p in poly) / len(poly)
        inner = [(cx + (p[0] - cx) * .62, cy + (p[1] - cy) * .62) for p in poly]; d.polygon([T(*p) for p in inner], fill=(*hx(P['cell'][v]), 255))
        for p in poly[1:-1]: d.line([T(3, 0), T(*p)], fill=(*hx(P['vein'][v]), 255), width=SS)
        for p in inner[1:-1]: d.line([T(cx, cy), T(*p)], fill=(*hx(P['vein'][v]), 255), width=SS)
        if P.get('band'):
            pts = [T(*p) for p in poly] + [T(*poly[0])]; d.line(pts, fill=(*hx(P['band']), 255), width=3 * SS)
            for a, b in zip(poly, poly[1:] + poly[:1]):
                for t in (.3, .7): x, y = T(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); d.rectangle([x - SS // 2, y - SS // 2, x + SS // 2, y + SS // 2], fill=(255, 255, 255, 255))
    def body(full):
        c = W // 2
        if P.get('gem'): full[SY - 6:SY + 6, c - 3:c + 3] = (*hx(P['gem']), 255); full[SY - 6:SY + 6, c - 1:c + 1] = (255, 255, 255, 255)
    return finish(im, P['out'], extra=body)
# ------------------------------------------------------------ fogo e raio (silhueta de penas animada)
def mask_feather(v, flap):
    m = np.array(A1.wing(v, flap).resize((HW, H), Image.NEAREST)) < 255; return np.concatenate([m[:, ::-1], m], 1)
def noise(h, w, seed, s=6):
    r = rng0(seed).random((s, s * 2)).astype(np.float32); return np.array(Image.fromarray((r * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)) / 255.
def fire(v, flap, i, P):
    m = mask_feather(v, flap); n = noise(H, W, 10 + i, 10) * .6 + noise(H, W, 30 + i, 22) * .4
    yy = np.linspace(0, 1, H)[:, None]; heat = n * .7 + (1 - yy) * .35
    # bordas de chama: cresce para cima com o ruído
    up = m.copy()
    for k in range(1, 7): up[:-k] |= m[k:] & (n[:-k] > .45 + k * .06)
    out = np.zeros((H, W, 4), np.uint8); pal = [hx(c) for c in P['pal']]
    lv = np.clip((heat * len(pal)).astype(int), 0, len(pal) - 1); edge = up & ~m
    for k, c in enumerate(pal): out[(lv == k) & m] = (*c, 255)
    out[edge] = (*pal[1], 255)
    rng = rng0(50 + i)
    for k in range(14):
        x, y = int(rng.uniform(4, W - 4)), int(rng.uniform(2, H * .7))
        if not up[y, x]: out[y:y + 2, x:x + 1] = (*pal[-2], 255)
    o = np.zeros_like(up); mm = out[..., 3] > 0; o[1:] |= mm[:-1]; o[:-1] |= mm[1:]; o[:, 1:] |= mm[:, :-1]; o[:, :-1] |= mm[:, 1:]; o &= ~mm; out[o] = (*hx(P['out']), 255)
    return out
def bolt(img, x0, y0, x1, y1, rng, col, w=1):
    pts = [(x0, y0)]; n = 6
    for k in range(1, n): t = k / n; pts.append((x0 + (x1 - x0) * t + rng.normal() * 2.2, y0 + (y1 - y0) * t + rng.normal() * 2.2))
    pts.append((x1, y1)); ImageDraw.Draw(img).line(pts, fill=col, width=w)
def lightning(v, flap, i, P):
    m = mask_feather(v, flap); n = noise(H, W, 70 + i, 12); out = np.zeros((H, W, 4), np.uint8); pal = [hx(c) for c in P['pal']]
    lv = np.clip((n * len(pal)).astype(int), 0, len(pal) - 1)
    for k, c in enumerate(pal): out[(lv == k) & m] = (*c, 255)
    img = Image.fromarray(out); rng = rng0(90 + i); c = W // 2
    for k in range(9):
        a = math.radians(rng.uniform(-150, -20)) if k < 6 else math.radians(rng.uniform(20, 90)); L = rng.uniform(26, 50); side = 1 if k % 2 else -1
        bolt(img, c + side * 4, SY - 2, c + side * (abs(math.cos(a)) * L + 6), SY + math.sin(a) * L * .8, rng, (*hx(P['bolt']), 255))
    for k in range(6):   # faíscas para fora
        side = 1 if k % 2 else -1; x0 = c + side * rng.uniform(30, 56); y0 = rng.uniform(8, 60); bolt(img, x0, y0, x0 + side * rng.uniform(4, 9), y0 + rng.uniform(-6, 6), rng, (*hx(P['bolt2']), 255))
    out = np.array(img); mm = out[..., 3] > 0; o = np.zeros_like(mm); o[1:] |= mm[:-1]; o[:-1] |= mm[1:]; o[:, 1:] |= mm[:, :-1]; o[:, :-1] |= mm[:, 1:]; o &= ~mm & m.astype(bool) | (o & ~mm & np.roll(m, 1, 0))
    out[o & ~mm] = (*hx(P['out']), 255); return out
# ------------------------------------------------------------ folhas e cipós (quatro asas)
def leaves(v, flap, i, P):
    im = Image.new('RGBA', (HW * SS, H * SS)); d = ImageDraw.Draw(im); T = rot_pt(flap); rng = rng0(4)
    g1, g2, g3, rib = [hx(c) for c in P['g']]
    def leaf(x, y, ang, L, w):
        a = math.radians(ang); dx, dy = math.cos(a), math.sin(a); px, py = -dy, dx
        pts = [(x, y), (x + dx * L * .5 + px * w, y + dy * L * .5 + py * w), (x + dx * L, y + dy * L), (x + dx * L * .5 - px * w, y + dy * L * .5 - py * w)]
        d.polygon([T(*p) for p in pts], fill=(*g2, 255), outline=(*g3, 255), width=SS)
        d.polygon([T(*p) for p in pts[:3]] + [T(x + dx * L * .5, y + dy * L * .5)], fill=(*g1, 255))
        d.line([T(x, y), T(x + dx * L * .85, y + dy * L * .85)], fill=(*rib, 255), width=SS)
    for k in range(9):   # asa de cima: leque para cima e para fora
        t = k / 8; leaf(3 + t * 12, -2 - t * 8, -155 + 130 * t, 44 - 12 * abs(t - .4), 7.2)
    for k in range(9):
        t = k / 8; leaf(4 + t * 10, 2 - t * 3, -130 + 105 * t, 30 - 6 * abs(t - .5), 6.2)
    for k in range(7):   # asa de baixo
        t = k / 6; leaf(4 + t * 8, 6 + t * 4, 5 + 75 * t, 34 - 8 * abs(t - .5), 6.6)
    br = hx(P['branch'][v]); br2 = hx(P['branch2'][v])
    if v == 1:
        for a, L in ((-140, 36), (-110, 30), (-80, 24), (-40, 26), (20, 22), (55, 26)):
            r = math.radians(a); pts = [T(2, 0)]; x, y = 2, 0
            for s in range(5): r += rng.normal() * .15; x += math.cos(r) * L / 5; y += math.sin(r) * L / 5; pts.append(T(x, y))
            d.line(pts, fill=(*br, 255), width=int(2.4 * SS)); d.line(pts, fill=(*br2, 255), width=SS)
    else:
        for a in (-120, -70, 40):   # cipós enrolados
            r = math.radians(a); pts = []; x, y = 3, 0
            for s in range(26): r += .08 + .1 * math.sin(s * .5); x += math.cos(r) * 1.6; y += math.sin(r) * 1.6; pts.append(T(x, y))
            d.line(pts, fill=(*hx('#5fa83a'), 255), width=int(1.4 * SS))
    def trunk(full):
        c = W // 2; full[SY - 8:SY + 10, c - 3:c + 3] = (*br, 255); full[SY - 8:SY + 10, c - 1:c + 1] = (*br2, 255)
    return finish(im, P['out'], extra=trunk)

WINGS = {
  'asa_demonio': (bat, dict(mem=['#c8343c', '#9a2a36'], mem2=['#a2283a', '#7a2030'], bone=['#7a5a9a', '#6a4a88'], bone2=['#4a3466', '#3a2856'], claw='#d8b8c8', out='#2a1a30', spine=1, holes=3)),
  'asa_diabo': (bat, dict(mem=['#d23030', '#a82828'], mem2=['#a82424', '#801c1c'], bone=['#b82a2a', '#3a3a40'], bone2=['#7a1a1a', '#1c1c22'], claw='#c8a88a', out='#2a0c0c', holes=2)),
  'asa_ossos': (bat, dict(mem=['#9a968a', '#aaa696'], mem2=['#7e7a70', '#8a867a'], bone=['#e4dccb', '#e0d8c6'], bone2=['#a49c88', '#9c947e'], claw='#efe8d8', out='#3a3630', moss=['#6a7a2a', '#5a8a2a'], spine=1, seed=8)),
  'asa_dourada': (feathers, dict(pal=[['#c89a3a', '#e8c070', '#f2dcaa', '#faf0d8', '#fffdf2'], ['#c89a3a', '#e8c070', '#f6e2b0', '#fcf2dc', '#fffef6']], out='#7a4a10', trim=['#e8b840', '#f0c450'])),
  'asa_corvo': (feathers, dict(pal=[['#16161c', '#2a2a32', '#3a3a44', '#4c4c58', '#62626e'], ['#1a1a20', '#2e2e36', '#40404a', '#54545e', '#6a6a76']], out='#0a0a0e')),
  'asa_borboleta': (butterfly, dict(fill=[['#e0207a', '#e8308a'], ['#d01870', '#d82880']], cell=['#ff4aa0', '#f040a0'], vein=['#2a0a1a', '#2a0a1a'], band='#1a0812', out='#14060e')),
  'asa_gelo': (butterfly, dict(fill=[['#8fd0f0', '#a0dcf6'], ['#9ad6f2', '#acdff8']], cell=['#c8ecff', '#d4f0ff'], vein=['#ffffff', '#e8f8ff'], out='#2a4a6a', pointy=1, gem='#9fe3ff')),
  'asa_fogo': (fire, dict(pal=['#8a1a08', '#d23a10', '#f26a18', '#ffa82a', '#ffd84a', '#fff2a0'], out='#5a0c04')),
  'asa_raio': (lightning, dict(pal=['#1a3a9a', '#2a5ad0', '#3a8af0', '#5ac0ff', '#9ae8ff'], bolt='#f6ff7a', bolt2='#bfffff', out='#10205a')),
  'asa_folhas': (leaves, dict(g=['#7ad04a', '#4aa83a', '#1f5a24', '#a8e070'], branch=['#6a4a2a', '#7a5432'], branch2=['#9a7044', '#a87a4a'], out='#143a18')),
}
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); sheets = []
    for name, (fn, P) in WINGS.items(): sheets.append((name, sheet(lambda v, f, i: fn(v, f, i, P), name, out)))
    if len(sys.argv) > 2:
        prev = Image.new('RGBA', (W * 2 * 5 + 40, H * 2 + 20), (120, 120, 124, 255))
        for k, (n, S) in enumerate(sheets):
            im = Image.fromarray(S); fr0 = im.crop((0, 0, W, H)); fr1 = im.crop((0, H, W, 2 * H))
            x, y = (k % 5) * (W * 2 + 8), (k // 5) * (H + 10); prev.alpha_composite(fr0, (x, y)); prev.alpha_composite(fr1, (x + W, y))
        prev.resize((prev.width * 2, prev.height * 2), Image.NEAREST).save(sys.argv[2])
