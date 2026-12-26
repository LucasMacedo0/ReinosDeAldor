"""Animais da fazenda e ícones dos produtos, no mesmo estilo das montarias.
Folha de cada animal: 1 linha x 4 quadros de 60x48 (andar A, andar B, comendo, deitado). Olhando para a direita.
Uso: python3 animais.py <pasta_animais> <pasta_icones> [preview.png]"""
import sys, os, numpy as np
from PIL import Image, ImageDraw
import montarias as MT
from montarias import hx, sh
class P2(MT.Pen):
    def __init__(s, W, H, CX, GY, U=2): s.W, s.H, s.CX, s.GY, s.U = W, H, CX, GY, U; s.im = Image.new('RGBA', (W * 4, H * 4)); s.d = ImageDraw.Draw(s.im)
    def T(s, x, y): return ((s.CX + x * s.U) * 4, (s.GY + y * s.U) * 4)
    def line(s, a, b, w, c):
        s.d.line([s.T(*a), s.T(*b)], fill=c, width=max(1, int(w * s.U * 4)))
        for p in (a, b): s.ell(p[0], p[1], w / 2, w / 2, c)
    def done(s, out):
        a = np.array(s.im.resize((s.W, s.H), Image.NEAREST)); m = a[..., 3] > 0
        o = np.zeros_like(m); o[1:] |= m[:-1]; o[:-1] |= m[1:]; o[:, 1:] |= m[:, :-1]; o[:, :-1] |= m[:, 1:]; o &= ~m; a[o] = out; return a
W, H, CX, GY = 60, 48, 30, 45
def chicken(p, f):
    b = hx('#f4f0e6'); b2 = sh(b, .82); r = hx('#d8283e'); y = hx('#f0b030'); lift = 2 if f == 1 else 0; eat = f == 2; sit = f == 3
    if not sit:
        for dx, ph in ((-1, f == 0), (1, f == 1)): p.line((dx, -5), (dx + (1 if ph else -1), 0), .8, y)
    by = -8 + (3 if sit else 0)
    p.ell(-1, by, 5, 4, b); p.ell(-1, by + 1.4, 4, 2.4, b2); p.poly([(-5, by - 2), (-8, by - 6), (-6.5, by + 1)], b2)
    hx_, hy = (4, by + 2) if eat else (3.6, by - 4.4)
    p.ell(hx_, hy, 2.4, 2.4, b); p.poly([(hx_ + 2, hy - .4), (hx_ + 4, hy + .4), (hx_ + 2, hy + 1)], y); p.ell(hx_ + .8, hy - .6, .5, .5, hx('#1a1010'))
    p.poly([(hx_ - 1, hy - 2), (hx_, hy - 3.6), (hx_ + 1.4, hy - 2)], r); p.ell(hx_ + 2, hy + 1.6, .7, 1, r)
    p.poly([(-2, by - 1), (2, by), (-1, by + 2)], sh(b, .7))
def cow(p, f):
    b = hx('#f4f0ea'); spot = hx('#2a2420'); b2 = sh(b, .8); pink = hx('#f0a8b0'); hf = hx('#3a2a24'); sit = f == 3; eat = f == 2
    s1 = {0: 1, 1: -1, 2: 0, 3: 0}[f]
    if not sit:
        for x0, ph in ((5, s1), (-6, -s1)):
            p.line((x0 - 1, -8), (x0 - 1 - ph, 0), 2, sh(b, .6)); p.line((x0, -8), (x0 + ph, 0), 2.2, b)
            p.ell(x0 + ph, -.3, 1.2, .7, hf)
    by = -11 + (5 if sit else 0)
    p.ell(0, by, 10, 5, b); p.ell(0, by + 2.4, 9, 2.6, b2)
    for (x, y, rx) in ((-5, -1, 2.4), (2, -2, 2), (6, 1, 1.6), (-2, 2, 1.4)): p.ell(x, by + y, rx, rx * .8, spot)
    if not sit: p.ell(-1, by + 4.6, 2, 1.2, pink)
    p.line((-10, by - 1), (-12, by + 5), .7, b2); p.ell(-12, by + 5.6, .8, 1, spot)
    hx_, hy = (11, by + 5) if eat else (11, by - 2)
    p.ell(hx_, hy, 3.4, 3, b); p.ell(hx_ + 2.6, hy + 1.2, 1.8, 1.6, pink); p.ell(hx_ + 3, hy + 1, .35, .35, hf)
    p.ell(hx_ - .2, hy - 1, .6, .6, hx('#1a1010')); p.poly([(hx_ - 2, hy - 2.4), (hx_ - 3.6, hy - 4.6), (hx_ - 1, hy - 2.8)], hx('#e8e0c8'))
    p.ell(hx_ - 3, hy - .6, 1.4, .8, spot)
def sheep(p, f):
    w = hx('#f2f0ea'); w2 = sh(w, .84); face = hx('#3a3238'); sit = f == 3; eat = f == 2; s1 = {0: 1, 1: -1, 2: 0, 3: 0}[f]
    if not sit:
        for x0, ph in ((4, s1), (-4, -s1)): p.line((x0, -5), (x0 + ph, 0), 1.4, face)
    by = -8 + (3 if sit else 0)
    for (x, y, r) in ((-4, 0, 3.6), (0, -1.6, 4), (4, 0, 3.6), (-2, 2, 3), (2, 2, 3), (0, 0, 4)): p.ell(x, by + y, r, r * .85, w)
    for (x, y) in ((-3, 2.4), (2, 2.6), (0, 1)): p.ell(x, by + y, 1.4, 1, w2)
    hx_, hy = (7.4, by + 3) if eat else (7.4, by - 2)
    p.ell(hx_, hy, 2.4, 2.6, face); p.ell(hx_ - 1.6, hy - 2, 1.6, 1.4, w); p.ell(hx_ + .6, hy - .6, .5, .5, hx('#ffffff')); p.ell(hx_ - 2.4, hy, 1.2, .6, face)
def pig(p, f):
    b = hx('#f0a8b4'); b2 = sh(b, .82); hf = hx('#8a4a54'); sit = f == 3; eat = f == 2; s1 = {0: 1, 1: -1, 2: 0, 3: 0}[f]
    if not sit:
        for x0, ph in ((4, s1), (-4, -s1)): p.line((x0, -4), (x0 + ph, 0), 1.6, b2); p.ell(x0 + ph, -.2, .9, .5, hf)
    by = -7 + (2.4 if sit else 0)
    p.ell(0, by, 7, 4.4, b); p.ell(0, by + 2, 6, 2, b2)
    p.line((-7, by - 1), (-8.4, by - 2.4), .6, b2); p.ell(-8.6, by - 3, .7, .7, b2)
    hx_, hy = (7, by + 2.4) if eat else (6.6, by - .6)
    p.ell(hx_, hy, 3, 2.8, b); p.ell(hx_ + 2.6, hy + .4, 1.4, 1.4, b2); p.ell(hx_ + 2.6, hy + .2, .3, .3, hf); p.ell(hx_ + 3.2, hy + .6, .3, .3, hf)
    p.ell(hx_ + .4, hy - 1, .5, .5, hx('#1a1010')); p.poly([(hx_ - 1.6, hy - 2), (hx_ - .4, hy - 4.2), (hx_ + .6, hy - 2.2)], b2)
ANIM = {'galinha': (chicken, '#5a4a3a'), 'vaca': (cow, '#2a2420'), 'ovelha': (sheep, '#4a4446'), 'porco': (pig, '#6a3a42')}
def icon(fn):
    p = P2(32, 32, 16, 16, 1); fn(p); return p.done(hx('#1a1410'))
def ico_ovo(p): p.ell(0, 1, 6.4, 8.4, hx('#f6efe0')); p.ell(-2, -2, 2, 3, hx('#ffffff')); p.ell(1.5, 5, 4, 2.4, hx('#e4d8c0'))
def ico_leite(p):
    p.poly([(-6, -6), (6, -6), (7, 11), (-7, 11)], hx('#e8eef4')); p.poly([(-6, -1), (6, -1), (7, 11), (-7, 11)], hx('#ffffff')); p.poly([(-4, -12), (4, -12), (6, -6), (-6, -6)], hx('#c8d4e0'))
    p.poly([(-7, 2), (7, 2), (7, 5), (-7, 5)], hx('#4a8ad8'))
def ico_la(p):
    for (x, y, r) in ((-4, 2, 5), (4, 2, 5), (0, -3, 6), (0, 4, 5)): p.ell(x, y, r, r * .9, hx('#f4f0ea'))
    p.ell(-2, 0, 2, 1.6, hx('#d8d2c8')); p.ell(3, 4, 2, 1.6, hx('#d8d2c8')); p.line((-8, 9), (8, -9), 1, hx('#c8a060'))
def ico_trufa(p): p.ell(0, 2, 8, 6.4, hx('#4a3428')); p.ell(-3, 0, 2.6, 2, hx('#6a4a38')); p.ell(3, 4, 2, 1.4, hx('#2a1c14')); p.ell(2, -3, 1.4, 1, hx('#8a6a50'))
ICONS = {'ovo': ico_ovo, 'leite': ico_leite, 'la': ico_la, 'trufa': ico_trufa}
if __name__ == '__main__':
    oa, oi = sys.argv[1], sys.argv[2]; os.makedirs(oa, exist_ok=True); os.makedirs(oi, exist_ok=True); rows = []
    for n, (fn, out) in ANIM.items():
        S = np.zeros((H, W * 4, 4), np.uint8)
        for f in range(4): p = P2(W, H, CX, GY); fn(p, f); S[:, f * W:(f + 1) * W] = p.done(hx(out))
        Image.fromarray(S).save(os.path.join(oa, 'an_' + n + '.png')); rows.append(S)
    ic = []
    for n, fn in ICONS.items(): a = icon(fn); Image.fromarray(a).save(os.path.join(oi, n + '.png')); ic.append(a)
    if len(sys.argv) > 3:
        P = np.concatenate(rows, 0); im = Image.fromarray(P).resize((W * 4 * 3, H * len(rows) * 3), Image.NEAREST); bg = Image.new('RGBA', im.size, (90, 130, 70, 255)); bg.alpha_composite(im)
        icn = Image.fromarray(np.concatenate(ic, 1)).resize((32 * 4 * 3, 96), Image.NEAREST); bg2 = Image.new('RGBA', (bg.width, bg.height + 100), (60, 66, 78, 255)); bg2.paste(bg, (0, 0)); bg2.alpha_composite(icn, (0, bg.height + 2)); bg2.save(sys.argv[3])
