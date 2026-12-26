"""Montarias em pixel art (arte original de Reinos de Aldor), no mesmo estilo e densidade das asas.
Folha: 6 linhas x 4 quadros (passos). Quadro 150x120 (desenhado no jogo a 0,56).
  linha 0/1 = de frente (atrás do cavaleiro / na frente)   2/3 = de costas   4/5 = de lado (direita)
Uso: python3 montarias.py <pasta_saida> [preview.png]"""
import math, sys, os, numpy as np
from PIL import Image, ImageDraw
SS = 4; W, H = 150, 120; U = 3; CX, GY = 75, 114
def hx(c): c = c.lstrip('#'); return (int(c[0:2], 16), int(c[2:4], 16), int(c[4:6], 16), 255)
def sh(c, k): return tuple(max(0, min(255, int(v * k))) for v in c[:3]) + (255,)
class Pen:
    def __init__(s): s.im = Image.new('RGBA', (W * SS, H * SS)); s.d = ImageDraw.Draw(s.im)
    def T(s, x, y): return ((CX + x * U) * SS, (GY + y * U) * SS)
    def ell(s, x, y, rx, ry, c): a, b = s.T(x - rx, y - ry), s.T(x + rx, y + ry); s.d.ellipse([a, b], fill=c)
    def poly(s, pts, c): s.d.polygon([s.T(*p) for p in pts], fill=c)
    def line(s, a, b, w, c):
        s.d.line([s.T(*a), s.T(*b)], fill=c, width=max(1, int(w * U * SS)))
        for p in (a, b): s.ell(p[0], p[1], w / 2, w / 2, c)
    def done(s, out):
        a = np.array(s.im.resize((W, H), Image.NEAREST)); m = a[..., 3] > 0
        o = np.zeros_like(m); o[1:] |= m[:-1]; o[:-1] |= m[1:]; o[:, 1:] |= m[:, :-1]; o[:, :-1] |= m[:, 1:]; o &= ~m; a[o] = out; return a
# ---------------------------------------------------------------- partes
def leg(p, hip, L, ang, knee, w, c, hoof, paw=False):
    a = math.radians(ang); k = (hip[0] + math.sin(a) * L * .5, hip[1] + math.cos(a) * L * .5)
    b2 = math.radians(ang - knee); f = (k[0] + math.sin(b2) * L * .5, min(0, k[1] + math.cos(b2) * L * .5))
    p.line(hip, k, w, c); p.line(k, f, w * .8, c)
    if paw: p.ell(f[0] + .6, f[1] - .4, w * .6, w * .4, hoof)
    else: p.poly([(f[0] - w * .45, f[1] - 1.2), (f[0] + w * .5, f[1] - 1.2), (f[0] + w * .55, f[1] + .2), (f[0] - w * .5, f[1] + .2)], hoof)
def tail(p, base, pts, w, c, c2=None):
    prev = base
    for i, q in enumerate(pts): p.line(prev, q, max(.8, w * (1 - i / (len(pts) + 1))), c); prev = q
    if c2: p.ell(pts[-1][0], pts[-1][1], w * .5, w * .5, c2)
# ---------------------------------------------------------------- tipos de corpo
def side(p, M, fr, front):
    """vista de lado (olhando para a direita)"""
    if front: return
    ph = fr / 4 * math.pi * 2; s1 = math.sin(ph); bob = abs(math.cos(ph)) * .5
    b, b2, b3, b1 = M['b'], sh(M['b'], .78), sh(M['b'], .58), sh(M['b'], 1.18); mn, hf = M['m'], M['h']; k = M['kind']
    L = {'horse': 15, 'wolf': 11, 'dragon': 10, 'boar': 9, 'griffin': 12}[k]; by = -L - 5 - bob
    # pernas do lado de longe (escuras)
    sx, hx_ = 8, -9
    leg(p, (sx - 1, by + 2), L + 3, -22 * s1, 18, 3.0, b3, sh(hf, .7), k != 'horse'); leg(p, (hx_ - 1, by + 2), L + 3, 22 * s1, -14, 3.6, b3, sh(hf, .7), k != 'horse')
    # cauda
    if k == 'horse': tail(p, (-14, by - 1), [(-18, by + 2), (-20, by + 7), (-19, by + 11 + s1)], 2.6, mn)
    elif k == 'wolf': tail(p, (-13, by), [(-18, by - 1), (-21, by + 2 + s1)], 3.6, b2, M.get('tip'))
    elif k == 'dragon':
        pts = [(-16, by + 1), (-22, by + 3), (-27, by + 2 + s1), (-31, by - 1)]; tail(p, (-12, by), pts, 3.4, b)
        p.poly([(-31, by - 1), (-35, by - 4), (-32, by + 2)], M['x'])
        for q in pts[:-1]: p.poly([(q[0] - 1, q[1] - 1.4), (q[0], q[1] - 3.2), (q[0] + 1, q[1] - 1.4)], M['x'])
    elif k == 'boar': tail(p, (-11, by - 1), [(-13, by - 2), (-14, by)], 1, b2)
    elif k == 'griffin': tail(p, (-13, by), [(-18, by + 3), (-20, by + 8 + s1)], 1.6, b2, mn)
    # corpo
    rx, ry = {'horse': (13, 6.5), 'wolf': (12, 5.5), 'dragon': (14, 7.5), 'boar': (11, 7), 'griffin': (12.5, 6)}[k]
    p.ell(0, by, rx, ry, b); p.ell(0, by + ry * .45, rx * .9, ry * .55, b2); p.ell(-1, by - ry * .45, rx * .7, ry * .35, b1)
    if k == 'dragon': p.ell(1, by + ry * .55, rx * .75, ry * .4, M['belly'])
    if M.get('stripes'):
        for i in range(-3, 4): x = i * 3.4; p.poly([(x - .6, by - ry + .6), (x + .8, by - ry + .4), (x + .2, by + 1.5)], M['stripes'])
    if M.get('ribs'):
        for i in range(-3, 4): p.line((i * 2.8, by - ry * .6), (i * 2.8 + .8, by + ry * .5), .7, M['ribs'])
    if M.get('spots'):
        for (x, y) in ((-6, -1), (-2, 1.5), (3, -1.5), (-8, 2), (5, 1)): p.ell(x, by + y, 1.2, .9, M['spots'])
    # pescoço e cabeça
    if k == 'horse':
        p.poly([(5, by - 3), (10.5, by - 13), (15.5, by - 14), (13.5, by - 2), (9, by + 4)], b); p.poly([(6.4, by - 4), (10.8, by - 12.6), (12.6, by - 13), (9, by - 3)], b1)
        p.poly([(11.5, by - 16.4), (20, by - 12.8), (22.4, by - 8.6), (18.6, by - 6.8), (11.5, by - 8.8)], b); p.ell(21.4, by - 8.6, 1.9, 1.7, b2); p.ell(22, by - 8.8, .45, .45, b3)
        p.poly([(12.4, by - 16), (13.2, by - 20.4), (15.2, by - 16)], b2)
        for i in range(5): p.poly([(5 + i * 1.7, by - 4 - i * 2.1), (8 + i * 1.6, by - 6 - i * 2.2), (7 + i * 1.6, by - 1 - i * 2.2)], mn)
        p.ell(16.2, by - 13, .9, .9, M['e'])
        if M.get('horn'): p.poly([(14.5, by - 16), (17.5, by - 22.5), (16, by - 15.5)], M['horn'])
        if M.get('armor'): p.poly([(12, by - 15.5), (18, by - 12.6), (17.5, by - 11.4), (12, by - 13)], M['armor']); p.ell(0, by - 3, 9, 3, M['armor'])
    elif k in ('wolf', 'boar'):
        hy = by - (3 if k == 'wolf' else 1)
        p.ell(12, hy, 5, 4.2, b); p.poly([(14, hy - 1.8), (20, hy - .2), (20, hy + 1.6), (14, hy + 2.4)], b2 if k == 'boar' else b)
        p.ell(20, hy + .6, 1, 1, (30, 26, 30, 255))
        if k == 'wolf':
            p.poly([(10, hy - 3), (11, hy - 8), (13.5, hy - 3.6)], b); p.poly([(11, hy - 3.4), (11.4, hy - 6.4), (12.8, hy - 3.6)], b3)
            p.poly([(7, hy - 2), (11, hy + 4), (6, hy + 5)], M.get('ruff', b1))
        else:
            p.poly([(17, hy + 1.6), (18.5, hy - 1.6), (19, hy + 2)], M['x']); p.poly([(10, hy - 3), (11.5, hy - 6), (13, hy - 3.4)], b2)
            for i in range(6): p.poly([(-6 + i * 3, by - 6.6), (-5 + i * 3, by - 9.4), (-4 + i * 3, by - 6.4)], mn)
        if M.get('round_ears'): p.ell(11, hy - 4, 1.6, 1.6, b)
        p.ell(14.5, hy - 1.2, .8, .7, M['e'])
    elif k == 'dragon':
        nk = [(8, by - 2), (12, by - 7), (15, by - 12)]; tail(p, (5, by), nk, 4.2, b)
        p.ell(18, by - 13.5, 4.2, 3.2, b); p.poly([(19, by - 15), (24, by - 13), (24, by - 11.2), (19, by - 11)], b); p.ell(18.5, by - 11.6, 3.4, 1.4, b2)
        p.poly([(15.5, by - 15.6), (13, by - 20.5), (17.5, by - 16)], M['x']); p.poly([(17.5, by - 16), (17, by - 20), (19.5, by - 16)], M['x'])
        p.ell(19.6, by - 14.4, .9, .7, M['e'])
        for q in nk: p.poly([(q[0] - 1.2, q[1] - 2.2), (q[0] - 1, q[1] - 4.6), (q[0] + .8, q[1] - 2.6)], M['x'])
    elif k == 'griffin':
        p.ell(10, by - 4, 5, 5.5, mn); p.ell(13, by - 9, 4.2, 3.8, mn)
        p.poly([(16, by - 10.5), (20.5, by - 9), (17, by - 6.6)], M['beak']); p.poly([(18.6, by - 9.4), (20.5, by - 9), (19, by - 7.6)], sh(M['beak'], .7))
        p.ell(14.4, by - 10, .8, .8, M['e']); p.poly([(10.5, by - 11), (8.5, by - 14.5), (12.5, by - 11.5)], mn)
        for i in range(4): p.poly([(6 + i * 1.6, by + 1 - i), (7.5 + i * 1.6, by + 4 - i * .5), (9 + i * 1.6, by + 1 - i)], sh(mn, .8))
    # sela
    sc_ = M.get('saddle', (140, 40, 40, 255)); p.ell(-1, by - ry + .4, 5, 1.8, sh(sc_, .7)); p.poly([(-5, by - ry), (3, by - ry), (2.6, by - ry + 5), (-4.4, by - ry + 5)], sc_)
    p.poly([(-4.6, by - ry + 4.4), (2.4, by - ry + 4.4), (2.4, by - ry + 5.4), (-4.6, by - ry + 5.4)], (226, 176, 64, 255))
    # pernas do lado de perto
    gl = (k == 'griffin')
    leg(p, (sx, by + 2), L + 3, 22 * s1, 18, 3.3, M['bl'] if gl else b, hf, k != 'horse'); leg(p, (hx_, by + 2), L + 3, -22 * s1, -14, 4.0, b, hf, k != 'horse')
def front(p, M, fr, front_layer):
    """de frente: atrás do cavaleiro fica a garupa; na frente, peito, pernas da frente e cabeça"""
    ph = fr / 4 * math.pi * 2; s1 = math.sin(ph); bob = abs(math.cos(ph)) * .5
    b, b2, b3, b1 = M['b'], sh(M['b'], .78), sh(M['b'], .58), sh(M['b'], 1.18); mn, hf = M['m'], M['h']; k = M['kind']
    L = {'horse': 15, 'wolf': 11, 'dragon': 10, 'boar': 9, 'griffin': 12}[k]; by = -L - 5 - bob
    if not front_layer:
        p.ell(0, by - 1, 9, 5, b2)   # garupa atrás
        for s in (-1, 1): p.line((s * 5, by), (s * 5, -1 + (1.6 if (s > 0) == (s1 > 0) else 0)), 3.2, b3); p.ell(s * 5, -.6, 1.6, .8, sh(hf, .7))
        if k == 'dragon':
            p.line((0, by - 2), (s1 * 3, by - 9), 2.4, b2); p.poly([(s1 * 3 - 1.5, by - 9), (s1 * 3, by - 13), (s1 * 3 + 1.5, by - 9)], M['x'])
        sc_ = M.get('saddle', (140, 40, 40, 255)); p.ell(0, by - 4.6, 6.2, 2.2, sc_)
        return
    # pernas da frente (sobem e descem)
    for s in (-1, 1):
        up = 1.8 if (s > 0) == (s1 > 0) else 0
        p.line((s * 3.9, by + 2), (s * 3.9, -1 - up), 3.8, M['bl'] if k == 'griffin' else b); p.ell(s * 3.9, -.5 - up, 2.2, 1.2, hf)
    p.ell(0, by + 1, 8.6, 6.4, b); p.ell(0, by + 3, 7, 3.6, b2); p.ell(0, by - 1, 5.6, 2.4, b1)
    if M.get('armor'): p.ell(0, by + .2, 7.8, 2.6, M['armor'])
    if k == 'dragon': p.ell(0, by + 2, 4, 3.2, M['belly'])
    if k == 'griffin':
        p.ell(0, by + .4, 6.6, 4.8, mn)
        for i in range(-2, 3): p.poly([(i * 2.2 - 1, by + 2), (i * 2.2, by + 5.4), (i * 2.2 + 1, by + 2)], sh(mn, .82))
    hy = by - 3.4
    if k == 'horse':
        p.poly([(-3.2, hy - 3.4), (3.2, hy - 3.4), (2.2, hy + 6), (-2.2, hy + 6)], b); p.ell(0, hy + 5.6, 2.6, 2, b2)
        p.ell(-1.1, hy + 6, .55, .55, b3); p.ell(1.1, hy + 6, .55, .55, b3)
        for s in (-1, 1): p.poly([(s * 1.6, hy - 3), (s * 3.2, hy - 7), (s * 3.6, hy - 2.8)], b); p.ell(s * 2, hy - .2, .75, .75, M['e'])
        p.poly([(-1.4, hy - 3.6), (1.4, hy - 3.6), (.6, hy - 1), (-.6, hy - 1)], mn)
        if M.get('horn'): p.poly([(-.7, hy - 3.4), (0, hy - 9.6), (.7, hy - 3.4)], M['horn'])
        if M.get('armor'): p.poly([(-2, hy - 3), (2, hy - 3), (1.4, hy + 1), (-1.4, hy + 1)], M['armor'])
    elif k in ('wolf', 'boar'):
        p.ell(0, hy + 1, 4.4, 3.8, b); p.ell(0, hy + 3.2, 2.2, 1.8, b2 if k == 'boar' else b1); p.ell(0, hy + 3.4, .9, .7, (30, 26, 30, 255))
        for s in (-1, 1):
            if M.get('round_ears'): p.ell(s * 3.2, hy - 2.2, 1.5, 1.5, b)
            elif k == 'wolf': p.poly([(s * 1.6, hy - 1.6), (s * 3.6, hy - 6.4), (s * 4.2, hy - .6)], b); p.poly([(s * 2.2, hy - 1.6), (s * 3.4, hy - 4.8), (s * 3.6, hy - 1.2)], b3)
            else: p.poly([(s * 2.2, hy - 1.6), (s * 4, hy - 4.4), (s * 4.4, hy - .6)], b2)
            p.ell(s * 1.7, hy + .2, .7, .7, M['e'])
            if k == 'boar': p.poly([(s * 1.4, hy + 3.4), (s * 3, hy + 2.6), (s * 2, hy + 4.4)], M['x'])
        if M.get('ruff'): p.poly([(-4.6, hy + 2.2), (4.6, hy + 2.2), (0, hy + 7)], M['ruff'])
        if M.get('stripes'):
            for s in (-1, 1): p.line((s * 1.2, hy - 2.2), (s * 1.8, hy - .6), .7, M['stripes'])
    elif k == 'dragon':
        p.line((0, by), (0, hy - 2), 4, b); p.ell(0, hy - 2.6, 3.6, 3.2, b); p.ell(0, hy - .4, 2.6, 1.8, b2)
        for s in (-1, 1): p.poly([(s * 1.4, hy - 4.6), (s * 4.4, hy - 9.4), (s * 2.6, hy - 4)], M['x']); p.ell(s * 1.4, hy - 2.8, .7, .7, M['e'])
    elif k == 'griffin':
        p.ell(0, hy - 1, 3.8, 3.6, mn); p.poly([(-1.3, hy + .4), (1.3, hy + .4), (0, hy + 3.6)], M['beak'])
        for s in (-1, 1): p.ell(s * 1.5, hy - 1.4, .7, .7, M['e']); p.poly([(s * 1.8, hy - 3.4), (s * 3.4, hy - 6.4), (s * 3.2, hy - 2.6)], mn)
def back(p, M, fr, front_layer):
    """de costas: a cabeça aparece atrás do cavaleiro; na frente fica a garupa e a cauda"""
    ph = fr / 4 * math.pi * 2; s1 = math.sin(ph); bob = abs(math.cos(ph)) * .5
    b, b2, b3, b1 = M['b'], sh(M['b'], .78), sh(M['b'], .58), sh(M['b'], 1.18); mn, hf = M['m'], M['h']; k = M['kind']
    L = {'horse': 15, 'wolf': 11, 'dragon': 10, 'boar': 9, 'griffin': 12}[k]; by = -L - 5 - bob
    if not front_layer:
        hy = by - 6
        if k == 'horse':
            p.poly([(-2.2, hy - 2), (2.2, hy - 2), (1.6, by), (-1.6, by)], b2); p.poly([(-1, hy - 2.6), (1, hy - 2.6), (.6, by - 1), (-.6, by - 1)], mn)
            for s in (-1, 1): p.poly([(s * 1, hy - 1.6), (s * 2.4, hy - 5), (s * 2.6, hy - 1.4)], b2)
        elif k == 'dragon':
            p.ell(0, hy - 2, 3.2, 2.8, b2)
            for s in (-1, 1): p.poly([(s * 1.2, hy - 3.6), (s * 4, hy - 8.4), (s * 2.4, hy - 3)], M['x'])
        else:
            p.ell(0, hy + 1, 3.8, 3.2, mn if k == 'griffin' else b2)
            for s in (-1, 1):
                if M.get('round_ears'): p.ell(s * 2.8, hy - 1.6, 1.3, 1.3, b2)
                else: p.poly([(s * 1.4, hy - 1), (s * 3.2, hy - 5.4), (s * 3.6, hy)], mn if k == 'griffin' else b2)
        for s in (-1, 1): p.line((s * 3.8, by + 2), (s * 3.8, -1 - (1.8 if (s > 0) != (s1 > 0) else 0)), 3.0, b3)
        return
    for s in (-1, 1):
        up = 1.8 if (s > 0) == (s1 > 0) else 0; p.line((s * 4.6, by + 1), (s * 4.6, -1 - up), 4.0, b); p.ell(s * 4.6, -.5 - up, 1.8, 1, hf)
    p.ell(0, by + .6, 8.8, 6.4, b); p.ell(0, by + 2.8, 7.6, 3.4, b2); p.ell(0, by - 1.6, 6, 2.2, b1)
    if M.get('stripes'):
        for i in (-4, -1.4, 1.4, 4): p.line((i, by - 4), (i * 1.1, by + 1), .8, M['stripes'])
    sc_ = M.get('saddle', (140, 40, 40, 255)); p.ell(0, by - 4.6, 5.6, 1.6, sc_)
    if k == 'horse': tail(p, (0, by - 1), [(s1 * .6, by + 4), (s1 * 1.2, by + 9)], 3, mn)
    elif k == 'wolf': tail(p, (0, by - 1), [(s1 * 2, by + 2), (s1 * 3, by + 6)], 3.6, b2, M.get('tip'))
    elif k == 'dragon': tail(p, (0, by), [(s1 * 2, by + 4), (s1 * 4, by + 8), (s1 * 5, by + 11)], 3.2, b); p.poly([(s1 * 5 - 1.6, by + 11), (s1 * 5, by + 14.5), (s1 * 5 + 1.6, by + 11)], M['x'])
    elif k == 'griffin': tail(p, (0, by), [(s1 * 1.5, by + 5), (s1 * 2.5, by + 9)], 1.4, b2, mn)
    else: tail(p, (0, by - 1), [(.8, by + 1.6)], 1, b2)
VIEWS = [front, back, side]
# ---------------------------------------------------------------- catálogo (cores)
C = hx
MOUNTS = {
  'm_cavalo':    dict(kind='horse', b=C('#9a6034'), m=C('#3a2418'), h=C('#2a201c'), e=C('#1a1010'), saddle=C('#8a2a2a'), out=C('#2a1a10')),
  'm_guerra':    dict(kind='horse', b=C('#3a3640'), m=C('#16141a'), h=C('#55565e'), e=C('#ff4040'), saddle=C('#2a3a8a'), armor=C('#a8b0c0'), out=C('#121014')),
  'm_unicornio': dict(kind='horse', b=C('#f2eef6'), m=C('#ff9ad8'), h=C('#d8c070'), e=C('#5a3a8a'), saddle=C('#8a5ad8'), horn=C('#ffe08a'), out=C('#6a5a7a')),
  'm_lobo':      dict(kind='wolf', b=C('#8a8a94'), m=C('#5a5a64'), h=C('#3a3a42'), e=C('#ffd84a'), ruff=C('#c8c8d0'), tip=C('#e8e8ee'), saddle=C('#6a3a1a'), out=C('#22222a')),
  'm_sombras':   dict(kind='wolf', b=C('#2e2838'), m=C('#16121e'), h=C('#120e18'), e=C('#c070ff'), ruff=C('#5a3a8a'), tip=C('#9a5aff'), saddle=C('#3a1a5a'), out=C('#08060c')),
  'm_tigre':     dict(kind='wolf', b=C('#e8ecf2'), m=C('#c8d0dc'), h=C('#8a92a0'), e=C('#4ab8ff'), stripes=C('#3a4254'), round_ears=1, tip=C('#3a4254'), saddle=C('#2a6a9a'), out=C('#2a3040')),
  'm_javali':    dict(kind='boar', b=C('#6a4a34'), m=C('#3a281c'), h=C('#2a1c14'), e=C('#ff5a3a'), x=C('#f2ead8'), saddle=C('#5a6a2a'), out=C('#1e140c')),
  'm_pegaso':    dict(kind='horse', b=C('#f4f2fa'), m=C('#c8d8ff'), h=C('#c8a050'), e=C('#3a4a8a'), saddle=C('#3a7ad8'), out=C('#5a5a7a'), wings='asa_celeste', fly=1),
  'm_grifo':     dict(kind='griffin', b=C('#c89a5a'), m=C('#f4f0e4'), h=C('#e0b040'), bl=C('#e8c060'), beak=C('#f0c040'), e=C('#1a1010'), saddle=C('#8a2a2a'), out=C('#3a2614'), wings='asa_dourada', fly=1),
  'm_dragao':    dict(kind='dragon', b=C('#b8303a'), m=C('#7a1a22'), h=C('#3a1a14'), e=C('#ffe04a'), x=C('#f0d8a0'), belly=C('#f0b060'), saddle=C('#2a2a2a'), out=C('#2a0a0e'), wings='asa_diabo', fly=1),
  'm_dragao_gelo': dict(kind='dragon', b=C('#6ab8e8'), m=C('#3a7ab0'), h=C('#2a4a6a'), e=C('#ffffff'), x=C('#e8f8ff'), belly=C('#c8ecff'), saddle=C('#3a3a8a'), out=C('#14304a'), wings='asa_gelo', fly=1),
  'm_dragao_ossos': dict(kind='dragon', ribs=C('#6a6250'), b=C('#d8d0bc'), m=C('#8a8270'), h=C('#4a4436'), e=C('#7aff7a'), x=C('#5a5244'), belly=C('#a89e86'), saddle=C('#3a4a2a'), out=C('#2a261c'), wings='asa_ossos', fly=1),
  'm_corcel_fogo': dict(kind='horse', b=C('#2a1a1a'), m=C('#ff8a2a'), h=C('#ff5a1a'), e=C('#ffe04a'), saddle=C('#5a1a0a'), out=C('#120808'), wings='asa_fogo', fly=1),
}
def build(name, M, out):
    S = np.zeros((H * 6, W * 4, 4), np.uint8)
    for v, fn in enumerate(VIEWS):
        for lay in (0, 1):
            for f in range(4):
                p = Pen(); fn(p, M, f, lay); S[(v * 2 + lay) * H:(v * 2 + lay + 1) * H, f * W:(f + 1) * W] = p.done(M['out'])
    Image.fromarray(S).save(os.path.join(out, name + '.png')); return S
if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '/tmp/mounts'; os.makedirs(out, exist_ok=True); prev = []
    for n, M in MOUNTS.items():
        S = build(n, M, out)
        # prévia: de frente (atrás+frente), de costas, de lado
        fr = lambda r: S[r * H:(r + 1) * H, 0:W]
        a = fr(0).copy(); m = fr(1)[..., 3] > 0; a[m] = fr(1)[m]; b_ = fr(2).copy(); m = fr(3)[..., 3] > 0; b_[m] = fr(3)[m]
        prev.append(np.concatenate([a, b_, fr(4), S[4 * H:5 * H, W:2 * W]], 1))
    if len(sys.argv) > 2:
        P = np.concatenate(prev, 0); im = Image.fromarray(P); bg = Image.new('RGBA', im.size, (60, 66, 78, 255)); bg.alpha_composite(im); bg.save(sys.argv[2])
