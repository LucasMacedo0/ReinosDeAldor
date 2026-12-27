"""Capa da temporada Maré Negra: galeão fantasma no lago, lua verde e Valdória ao fundo. uso: mare_capa.py <pasta client/public>"""
import sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from armas87 import cores, cn, el, bx, pc, an, ln, lam, q, Scene, pinta, nucleo, S

W, H = 960, 360
rg = np.random.default_rng(11)

def navio(sc):
    """casco com castelo de popa, três mastros, velas rasgadas e lampiões"""
    for i in range(20):
        u = 16 + i * 4.2
        e, d = -150 + max(0, 14 - i) * 5.2, 140 + i * 2.1 - max(0, 8 - i) * 9
        bx(sc, 'wc', (e + d) / 2, u, 0, ((d - e) / 2, 2.6, 30 - max(0, 10 - i) * 1.4), rr=2)
    for i, u in enumerate((34, 62, 90)):
        ln(sc, 'wm', [(-136 + i * -6, u), (0, u - 3, ), (150 + i * 9, u + 4)], 2.2, 2.2, 31, 60)
    bx(sc, 'wc', -116, 116, 0, (36, 20, 28), rr=4); bx(sc, 'wm', -116, 138, 0, (40, 3, 30), rr=1)
    bx(sc, 'wc', 128, 108, 0, (30, 9, 26), rr=3); bx(sc, 'wm', 128, 118, 0, (34, 2.6, 28), rr=1)
    for x in range(-140, -84, 18):
        bx(sc, 'g_w', x, 116, 30, (4.6, 7, 1), rr=1.6)
    for x in range(-90, 120, 32):
        bx(sc, 'wk', x, 74, 31, (6, 6, 1), rr=1); sc.sphere('g_w', q(x, 74, 33), 2.6)
    ln(sc, 'wc', [(150, 96), (196, 118), (236, 146)], 5, 2, 0, 30)          # gurupés
    for x, alto, n in ((-66, 290, 3), (24, 330, 3), (104, 262, 2)):
        cn(sc, 'wc', x, 90, x, alto, 5.4, 2.6, -4)
        for k in range(n):
            u1 = alto - 22 - k * 68; larg = 30 + k * 12; h = 54
            cn(sc, 'wc', x - larg, u1, x + larg, u1, 2.4, 2.4, 4)
            for i in range(int(larg / 3.2)):
                xx = x - larg + 4 + i * 6.4
                if xx > x + larg - 3: break
                falta = rg.uniform(0, 15) if rg.random() > .35 else 0
                bx(sc, 'wo', xx + 6 * math.sin(i * .2), u1 - (h - falta) / 2, 8 + 7 * math.sin(math.pi * (xx - x + larg) / (2 * larg)), (3.5, (h - falta) / 2, 1.4), rr=.8, k=2.2)
        sc.sphere('g_w', q(x, alto + 7, 0), 4.6)
    for a, b in (((-66, 290), (-150, 140)), ((24, 330), (-66, 290)), ((24, 330), (104, 262)), ((104, 262), (232, 146)), ((24, 330), (170, 118))):
        cn(sc, 'wk', a[0], a[1], b[0], b[1], .9, .9, 10)
    for i in range(16):
        bx(sc, 'wk', -74 - i * 1.0, 326 - i * 2.2 - 12, 2, (13, 1.4, 1), rr=.4) if False else None
    nucleo(sc, 'caveira', 176, 100, 12, 22, 1)

def fundo():
    y = np.linspace(0, 1, H)[:, None]
    def grad(c0, c1, t):
        return np.array(c0) * (1 - t[..., None]) + np.array(c1) * t[..., None]
    t = np.clip(y / .72, 0, 1) * np.ones((H, W))
    a = grad((8, 12, 30), (20, 78, 84), t)
    X, Y = np.meshgrid(np.arange(W), np.arange(H))
    lua = np.hypot(X - 700, Y - 96)
    a += np.clip(1 - lua / 230, 0, 1)[..., None] ** 2 * np.array((60, 170, 130))
    a[lua < 58] = (214, 255, 232)
    for cx, cy, r in ((680, 80, 13), (722, 112, 9), (705, 70, 5)):
        a[(np.hypot(X - cx, Y - cy) < r)] = (178, 232, 206)
    for _ in range(190):
        x, yy = rg.integers(W), rg.integers(int(H * .55))
        a[yy, x] = np.minimum(255, a[yy, x] + rg.integers(60, 200))
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGB').convert('RGBA')

def capa():
    b = fundo(); d = ImageDraw.Draw(b)
    hz = 262
    # montanhas e a cidade de Valdória na outra margem
    for cor, base, amp, seed in (((16, 48, 62), hz - 6, 56, 1), ((11, 32, 46), hz + 2, 30, 2)):
        r = np.random.default_rng(seed); P = [(0, H)]
        for i in range(25):
            P.append((i * W / 24, base - r.uniform(.15, 1) * amp))
        d.polygon(P + [(W, H)], fill=cor + (255,))
    casa = (7, 20, 30, 255)
    for x, w, h in ((30, 40, 34), (74, 30, 50), (108, 46, 30), (160, 22, 80), (186, 44, 40), (236, 30, 28), (800, 36, 30), (842, 26, 66), (872, 50, 38), (924, 30, 26)):
        d.rectangle([x, hz - h, x + w, hz + 6], fill=casa)
        d.polygon([(x - 4, hz - h), (x + w / 2, hz - h - w * .6), (x + w + 4, hz - h)], fill=casa)
        for k in range(2):
            if rg.random() < .8:
                xx = x + 7 + k * (w - 18); d.rectangle([xx, hz - h + 10, xx + 4, hz - h + 16], fill=(255, 196, 96, 255))
    ceu = b.crop((0, hz - 110, W, hz)).transpose(Image.FLIP_TOP_BOTTOM).resize((W, H - hz))
    agua = Image.blend(ceu.convert('RGBA'), Image.new('RGBA', ceu.size, (4, 16, 28, 255)), .45)
    b.paste(agua, (0, hz))
    # navio
    cores('#173c40', '#4a9a86', '#22343a', '#7dffc8', '#5a9484')
    sc = Scene(); navio(sc)
    n = Image.fromarray(np.asarray(pinta(sc, 440, 360, 4, ss=2, contorno=.8, brilho=1.25)).copy())
    n = n.resize((374, 306), Image.LANCZOS)
    nx, ny = 330, hz + 14 - 292
    halo = Image.new('RGBA', b.size, (0, 0, 0, 0))
    halo.paste(Image.new('RGBA', n.size, (90, 255, 190, 150)), (nx, ny), n.getchannel('A'))
    b.alpha_composite(halo.filter(ImageFilter.GaussianBlur(14)))
    ref = n.crop((0, 170, 374, 292)).transpose(Image.FLIP_TOP_BOTTOM)
    ref.putalpha(ref.getchannel('A').point(lambda v: v * 2 // 7))
    b.alpha_composite(ref.filter(ImageFilter.GaussianBlur(2)), (nx, hz + 14))
    b.alpha_composite(n, (nx, ny))
    # ondas e névoa
    o = Image.new('RGBA', b.size, (0, 0, 0, 0)); do = ImageDraw.Draw(o)
    for _ in range(340):
        yy = rg.uniform(hz + 4, H); x = rg.uniform(0, W); l = 8 + (yy - hz) * .55 * rg.uniform(.4, 1.3)
        do.line([x, yy, x + l, yy], fill=(150, 255, 214, int(rg.uniform(20, 90))), width=1 + (yy > hz + 50))
    b.alpha_composite(o)
    nv = Image.new('RGBA', b.size, (0, 0, 0, 0)); dn = ImageDraw.Draw(nv)
    for _ in range(70):
        x, yy, r = rg.uniform(0, W), hz + rg.uniform(-4, 26), rg.uniform(20, 70)
        dn.ellipse([x - r * 2, yy - r * .25, x + r * 2, yy + r * .25], fill=(150, 240, 210, 26))
    b.alpha_composite(nv.filter(ImageFilter.GaussianBlur(9)))
    return b.convert('RGB')

if __name__ == '__main__':
    capa().save(f'{sys.argv[1]}/assets/temporada/capa.webp', quality=88, method=6)
    capa().save('/tmp/mare/capa.png')
