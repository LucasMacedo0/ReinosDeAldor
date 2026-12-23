"""240 ícones de habilidades (64×64) — modelo 3D + luz pintada + fundo na cor da especialização.
Arte original de Reinos de Aldor.  uso: python3 skicons.py [spec,spec…] prev | build"""
import sys, os, math, json, re, numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from concurrent.futures import ProcessPoolExecutor
from core import Scene, rot_x, rot_y, rot_z, look_axis
from icons3d import v, nrm, R, PM
import icons_ui as U
from icons_ui import star, spark, bolt, flames, orb, sword, kite, skull, heart, leaf, moon, sun, arrow, wing, swirl, drop, wolf_head, tree
pi = math.pi; C = math.cos; S = math.sin
def hx(s): return tuple(int(s[i:i + 2], 16) for i in (1, 3, 5))
PAL = {k: [hx(c) for c in x.split()] for k, x in {
 'furia': '#1c0408 #a8180f #ff6a28 #fff1c4', 'armas': '#0c1830 #3f74c8 #b4d8ff #ffffff', 'gladiador': '#301602 #c8780e #ffcf50 #fffbe2', 'fogo': '#6b1408 #e8491a #ffb03a #fff6c0', 'gelo': '#17406e #3f9be0 #a5e6ff #ffffff', 'arcano': '#33126b #8a3df0 #d79bff #ffffff',
 'precisao': '#5a4210 #d9a72e #ffe98c #ffffff', 'tempestade': '#123a66 #3a8ee8 #aee6ff #fffde0', 'selvagem': '#0e0818 #3a2068 #9a74f0 #efe4ff', 'bastiao': '#2f3a52 #6f86aa #c9d6e6 #ffffff', 'vinganca': '#4a0a12 #b3172b #ff5a5a #ffe0d0', 'juramento': '#7a4a10 #e59a2c #ffdf7a #ffffff',
 'luz': '#8a6420 #e8c04a #fff0a8 #ffffff', 'natureza': '#1d4d27 #3d9c48 #9be27a #fbffd6', 'lua': '#2a2f6e #6f7be0 #cdd4ff #ffffff', 'ossos': '#04181c #0d8a78 #5cf5cf #f6fffc', 'praga': '#12240a #5da30e #c4f53c #fbffd8', 'sangue': '#2a040a #b80c26 #ff3a50 #ffe2dc',
 'punho': '#6a2a08 #e07a1e #ffcf5a #fffbe0', 'vento': '#14524e #37b39f #a8f5e0 #ffffff', 'harmonia': '#6a2a5a #e07ab0 #ffd0e4 #fffbe8', 'elemental': '#123c5a #2f9ac0 #7fe0ff #fff6d0', 'draconico': '#4a1030 #c02a50 #ff8a4a #ffe9a0', 'espectral': '#163a48 #3f8f9f #9ff5e8 #f0ffff'}.items()}
FIXC = {'steel': (170, 182, 204), 'silver': (212, 222, 236), 'iron': (104, 110, 128), 'gold': (240, 186, 62), 'brass': (196, 140, 60), 'leather': (128, 80, 48), 'wood': (140, 92, 54), 'wood2': (100, 64, 40), 'bone': (236, 226, 200), 'dark': (34, 26, 40), 'black': (22, 18, 28), 'skin': (238, 190, 150),
 'white': (246, 246, 240), 'cream': (240, 226, 190), 'red': (214, 40, 48), 'blue': (60, 104, 206), 'green': (76, 156, 64), 'leaf': (70, 150, 60), 'leaf2': (124, 196, 84), 'stone': (140, 134, 140), 'stone2': (106, 100, 112), 'brown': (134, 86, 52), 'fur': (122, 112, 124), 'pink': (246, 140, 190), 'purple': (128, 70, 190), 'yellow': (250, 210, 70), 'orange': (240, 130, 50), 'ice': (150, 214, 250), 'cyan': (90, 190, 210), 'soil': (96, 66, 44)}
GLOW = {'g_orange': (255, 140, 40), 'g_yellow': (255, 224, 90), 'g_red': (255, 60, 50), 'g_white': (255, 255, 255), 'g_cyan': (110, 240, 255), 'g_ice': (170, 232, 255), 'g_purple': (190, 110, 255), 'g_green': (150, 255, 90), 'g_water': (70, 160, 255), 'g_pink': (255, 150, 210)}
METAL = {'steel': 1, 'silver': 1.1, 'iron': .7, 'gold': 1, 'brass': .8, 'ice': 1.1, 'p1': .35, 'p2': .5, 'red': .5}
SS = 3; N = 64
L1 = nrm((-.6, .75, .65)); L2 = nrm((.9, -.1, -.25)); VW = v(0, 0, 1)
def shade(col, n, metal, glow, pal):
    d = np.clip((n * L1).sum(-1), 0, 1); w = np.clip((n * L1).sum(-1) * .5 + .5, 0, 1); nv = np.clip(n[..., 2], 0, 1); c = np.array(col, float) / 255
    if glow: k = .5 + .5 * nv ** 1.4; o = c * k[..., None]; return np.clip(o + (np.clip(nv - .8, 0, 1) * 1.9)[..., None] * (1 - c) * .7, 0, 1.3)
    lit = .16 + .30 * w + .72 * d; o = c * lit[..., None]; o = o * np.array([1.03, 1, .97]) + (1 - np.clip(lit, 0, 1))[..., None] * c * np.array(pal[0]) / 255 * .8
    rim = np.clip(1 - nv, 0, 1) ** 2.2 * np.clip((n * L2).sum(-1) * .5 + .6, 0, 1); o += rim[..., None] * np.array(pal[2]) / 255 * .75
    h = nrm(L1 + VW); sp = np.clip((n * h).sum(-1), 0, 1) ** (26 if metal else 12) * (.25 + .75 * metal); return o + sp[..., None]
def bg(style, pal, seed):
    H = N * SS; y, x = np.mgrid[0:H, 0:H]; u = (x - H / 2) / (H / 2); w = (y - H / 2) / (H / 2); r = np.hypot(u, w); a = np.arctan2(w, u); rg = np.random.default_rng(seed)
    p = [np.array(c, float) / 255 for c in pal]; ns = sum(cv2.resize(rg.random((s, s)).astype(np.float32), (H, H), interpolation=cv2.INTER_CUBIC) * k for s, k in ((4, .5), (8, .3), (16, .2)))
    k = np.clip(1.25 - r * .85, 0, 1) ** 1.1 * (.65 + .7 * ns)
    if style == 'raios': k *= .7 + .55 * (np.sin(a * 11 + seed) > .1)
    if style == 'giro': k *= .7 + .6 * (np.sin(a * 3 + r * 9 + seed) * .5 + .5)
    if style == 'chao': k = np.where(w > .42 + (ns - .5) * .12, .22 + .25 * ns, k)
    if style == 'chuva': k *= .75 + .5 * (np.sin((u * .8 + w * .35) * 40 + ns * 3) > .5)
    if style == 'nuvem': k = np.clip(k * .5 + np.clip(ns - .42, 0, 1) * 1.5, 0, 1)
    base = p[0] * .42; o = base + (p[0] - base) * np.clip(k * 1.5, 0, 1)[..., None] + (p[1] - p[0]) * (np.clip(k - .3, 0, 1) * 1.15)[..., None]
    if style == 'noite':
        for _ in range(14): cv2.circle(o, (int(rg.integers(0, H)), int(rg.integers(0, H))), int(rg.integers(1, 3)), (.9, .9, 1.), -1, cv2.LINE_AA)
    return np.clip(o, 0, 1) * np.clip(1.25 - r * .45, .4, 1)[..., None]
def px(p): H = N * SS; return (H / 2 + p[0] * H / 33.0, H / 2 - p[1] * H / 33.0)
class FX2:   # desenhos 2D que brilham (somados)
    def __init__(s): s.back = np.zeros((N * SS, N * SS, 3), np.float32); s.front = np.zeros_like(s.back)
    def ln(s, pts, col, w0, w1=None, a=1., front=0, core=1):
        im = np.zeros_like(s.back); P = [px(p) for p in pts]; n = len(P) - 1; w1 = w0 if w1 is None else w1; c = np.array(col, float) / 255
        for i in range(n):
            w = (w0 + (w1 - w0) * i / max(1, n - 1)) * SS; cv2.line(im, tuple(int(round(q * 8)) for q in P[i]), tuple(int(round(q * 8)) for q in P[i + 1]), tuple(c * a), max(1, int(w)), cv2.LINE_AA, 3)
            if core and w > 3: cv2.line(im, tuple(int(round(q * 8)) for q in P[i]), tuple(int(round(q * 8)) for q in P[i + 1]), tuple((c * .3 + .7) * a), max(1, int(w * .4)), cv2.LINE_AA, 3)
        b = cv2.GaussianBlur(im, (0, 0), 2.2 * SS) * .9; L = s.front if front else s.back; np.maximum(L, im, out=L); L += b
    def arc(s, c, r, a0, a1, col, w=3, front=1, a=1., flat=1., tilt=0):   # corte em meia-lua
        n = 26; im = np.zeros_like(s.back); o = []; q = []; M = rot_z(tilt)
        for i in range(n + 1):
            t = i / n; g = a0 + (a1 - a0) * t; th = w * math.sin(t ** .8 * pi); d = (M @ v(C(g), S(g) * flat, 0)); o.append(px((c[0] + d[0] * r, c[1] + d[1] * r))); q.append(px((c[0] + d[0] * (r - th), c[1] + d[1] * (r - th))))
        cc = np.array(col, float) / 255; P = np.array(o + q[::-1]); cv2.fillPoly(im, [np.round(P * 8).astype(int)], tuple(cc * a), cv2.LINE_AA, 3)
        q2 = [((A[0] * .75 + B[0] * .25), (A[1] * .75 + B[1] * .25)) for A, B in zip(o, q)]; cv2.fillPoly(im, [np.round(np.array(o + q2[::-1]) * 8).astype(int)], tuple((cc * .2 + .8) * a), cv2.LINE_AA, 3)
        L = s.front if front else s.back; np.maximum(L, im, out=L); L += cv2.GaussianBlur(im, (0, 0), 2.4 * SS) * .8
    def ring(s, c, r, col, w=1.2, flat=1., front=0, a=1.): s.ln([(c[0] + C(t) * r, c[1] + S(t) * r * flat) for t in np.linspace(0, 2 * pi, 40)], col, w, a=a, front=front, core=w > 1)
    def dots(s, n, col, seed=1, rad=(8, 15), sz=(.5, 1.3), front=1):
        g = np.random.default_rng(seed)
        for _ in range(n): t = g.uniform(0, 2 * pi); r = g.uniform(*rad); w = g.uniform(*sz); p = (C(t) * r, S(t) * r); s.ln([p, (p[0] + .01, p[1])], col, w, front=front)
    def star4(s, p, r, col, front=1):
        for d in ((1, 0), (0, 1)):
            for q in (-1, 1): s.ln([p, (p[0] + d[0] * r * q * .5, p[1] + d[1] * r * q * .5), (p[0] + d[0] * r * q, p[1] + d[1] * r * q)], col, r * .22, .1, front=front)
    def zap(s, a, b, col, seed=1, w=1.2, jag=2.2, front=1):
        g = np.random.default_rng(int(abs(seed))); a = np.array(a, float); b = np.array(b, float); d = b - a; q = np.array([-d[1], d[0]]) / np.hypot(*d); n = 7; s.ln([a + d * i / n + q * (0 if i in (0, n) else g.uniform(-jag, jag)) for i in range(n + 1)], col, w, w * .6, front=front)
def render(id_, spec):
    pal = PAL[spec]; fn, style = SPEC[id_][:2]; sc = Scene(); fx = FX2(); fn(sc, fx, pal); H = N * SS; im = bg(style, pal, sum(map(ord, id_)) * 7 % 999); im = im + fx.back
    if sc.prims:
        sc.transform(PM); buf, names = sc.render(H, H, H / 33.0, 16.5, 16.5, 30.0); hit = buf[..., 0] >= 0; n = buf[..., 2:5] @ PM
        col = np.zeros((H, H, 3)); em = np.zeros((H, H, 3))
        for gi, nm in enumerate(names):
            m = buf[..., 0] == gi
            if not m.any(): continue
            key = nm.split('.')[0]; glow = key[0] == 'g' and key not in ('gold', 'green')
            base = GLOW.get(key) or FIXC.get(key) or (pal[int(key[-1])] if key[-1].isdigit() else pal[1])
            o = shade(base, n[m], METAL.get(key, .15), glow, pal); col[m] = o
            if glow: em[m] = o * .8
        dep = np.where(hit, buf[..., 1], 400.); dn = cv2.erode(dep.astype(np.float32), np.ones((SS * 2 + 1, SS * 2 + 1))); ao = np.clip((dep - dn - 1.2) / 6, 0, 1) * hit; col *= (1 - .55 * ao)[..., None]   # linha escura entre peças
        a = hit.astype(np.float32); sh = cv2.GaussianBlur(np.roll(np.roll(a, 3 * SS, 0), 2 * SS, 1), (0, 0), 2.4 * SS); im = im * (1 - .7 * sh)[..., None]
        ol = cv2.dilate(a, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * SS + 1, 2 * SS + 1))); im = im * (1 - ol)[..., None] + np.array(pal[0]) / 255 * .22 * ol[..., None]
        im = im * (1 - a)[..., None] + col * a[..., None]; bl = cv2.GaussianBlur(em.astype(np.float32), (0, 0), 3.2 * SS) * .85; im = im + bl * (1 - .72 * a)[..., None]
    im = im * (1 - np.clip(fx.front.max(-1, keepdims=True), 0, 1) * .75) + fx.front; im = np.clip(im, 0, 3); im = np.where(im > .8, .8 + (1 - np.exp(-(im - .8) * 2.2)) * .2, im)
    im = cv2.resize(im.astype(np.float32), (N, N), interpolation=cv2.INTER_AREA); b = cv2.GaussianBlur(im, (0, 0), .8); im = np.clip(im + (im - b) * .7, 0, 1); im = np.round(im * 22) / 22
    return (np.clip(im, 0, 1) * 255).astype(np.uint8)
# ------------------------------------------------------------------ peças novas
def rnd_dirs(n, seed=1): g = np.random.default_rng(seed); return [nrm(g.normal(size=3)) for _ in range(n)]
def rock(sc, c, r, g='stone', seed=1):
    G = np.random.default_rng(seed); sc.box(g, c, (r, r * .85, r * .9), rr=r * .35, M=rot_z(G.uniform(0, 3)) @ rot_x(G.uniform(0, 3)), k=.3); sc.box(g, c + v(*G.uniform(-.3, .3, 3)) * r, (r * .8, r * .9, r * .8), rr=r * .3, M=rot_y(G.uniform(0, 3)) @ rot_z(G.uniform(0, 3)), k=.3)
def crystal(sc, a, b, r, g='ice'): a = np.array(a, float); b = np.array(b, float); d = b - a; m = a + d * .62; A = look_axis(d); sc.box(g, a + d * .31, (r, np.linalg.norm(d) * .33, r), rr=.1, M=A @ rot_y(.6)); sc.pcone(g, m, b, r * 1.32, .05)
def fist(sc, c, s=1., g='skin', face=1):
    c = v(*c); sc.box(g, c, (7.6 * s, 6.4 * s, 5.6 * s), rr=2.6 * s, k=.4); sc.cone(g, c + v(0, -5 * s, -1), c + v(0, -14 * s, -2), 4.8 * s, 5 * s, k=1)
    for i in range(4): sc.box(g + '.f', c + v((-5.6 + i * 3.75) * s, 3.2 * s, 4.4 * s), (1.75 * s, 3.4 * s, 2.2 * s), rr=1.5 * s)
    sc.cone(g + '.t', c + v(-7.6 * s, -2.6 * s, 3 * s), c + v(-.6 * s, -2.8 * s, 6.4 * s), 2.1 * s, 1.9 * s)
def palm(sc, c, s=1., g='skin'):
    c = v(*c); sc.box(g, c, (5.6 * s, 5.8 * s, 2 * s), rr=1.8 * s, k=1)
    for i, (x, h, a) in enumerate(((-4.4, 7.4, 14), (-1.5, 9.6, 4), (1.5, 9.2, -5), (4.3, 7.2, -15))): b = c + v(x * s, 4.4 * s, 0); d = rot_z(R(a)) @ v(0, 1, 0); sc.cone(g, b, b + d * h * s, 1.6 * s, 1.25 * s, k=.35)
    sc.cone(g, c + v(4.6 * s, -2 * s, .4), c + v(10.4 * s, 3.4 * s, 1.4), 1.9 * s, 1.4 * s, k=.8); sc.cone(g, c + v(0, -4 * s, 0), c + v(0, -12 * s, 0), 3.4 * s, 3.8 * s, k=1)
def hammer(sc, c, s=1., head='steel', rim='gold', ang=-35, shaft='wood'):
    A = rot_z(R(ang)); c = v(*c); u = A @ v(0, 1, 0); w = A @ v(1, 0, 0); sc.cone(shaft, c - u * 16 * s, c, 1.3 * s, 1.3 * s); sc.box(head, c, (9 * s, 5 * s, 4.6 * s), rr=1.1 * s, M=A)
    for q in (-1, 1): sc.box(rim, c + w * q * 7.6 * s, (1.3 * s, 5.8 * s, 5.4 * s), rr=.6 * s, M=A)
    sc.box(rim, c, (1.9 * s, 5.6 * s, 5.2 * s), rr=.6 * s, M=A); sc.sphere('g3', c + v(0, 0, 5.2 * s), 1.5 * s); sc.sphere(rim, c - u * 16 * s, 1.9 * s)
def dagger(sc, a, tip, g='steel', guard='gold', s=1.):
    a = v(*a); tip = v(*tip); d = nrm(tip - a); A = look_axis(d); Ln = np.linalg.norm(tip - a); sc.pcone(g, a, tip, 1.9 * s, .05); sc.box(guard, a, (3.6 * s, .8 * s, 1.1 * s), rr=.4, M=A); sc.cone('leather', a, a - d * 4 * s, 1 * s, 1 * s); sc.sphere(guard, a - d * 4.8 * s, 1.3 * s)
def spear(sc, a, b, head='silver', shaft='wood', s=1.):
    a = v(*a); b = v(*b); d = nrm(b - a); sc.cone(shaft, a, b - d * 6 * s, .95 * s, .95 * s); A = look_axis(d); sc.box(head, b - d * 6 * s, (2.8 * s, 1.6 * s, .9 * s), rr=.3, M=A @ rot_z(R(45))); sc.pcone(head, b - d * 6.4 * s, b, 2.7 * s, .05); sc.torus('gold', b - d * 7.6 * s, 1.3 * s, .6 * s, M=A)
def chain(sc, a, b, n=5, g='iron', s=1.):
    a = v(*a); b = v(*b); d = nrm(b - a); A = look_axis(d)
    for i in range(n): sc.torus(g, a + (b - a) * (i + .5) / n, 2.2 * s, .75 * s, M=A @ (rot_x(R(90)) if i % 2 else rot_z(R(90))))
def dragon(sc, c, s=1., g='p1', eye='g_yellow', horn='bone', open_=1):   # cabeça de perfil, virada para a direita
    c = v(*c); P = lambda x, y, z=0: c + v(x, y, z) * s
    sc.ell(g, P(-3, 1), (6.4 * s, 5.6 * s, 4.8 * s), k=2); sc.cone(g, P(0, 2), P(9.6, 0), 4.2 * s, 2.5 * s, k=1.5); sc.sphere(g, P(10, 1.4), 2.1 * s, k=1); sc.cone(g + '.j', P(-1, -3), P(8, -5.4 if open_ else -3), 3 * s, 1.6 * s)
    sc.cone(g, P(-5, -2), P(-11, -12), 5 * s, 6 * s, k=2.5)
    for z in (-1, 1): sc.cone(horn, P(-5, 5, z * 2.6), P(-11.5, 10, z * 4), 1.9 * s, .3 * s); sc.cone(horn, P(-7, 1.6, z * 3.6), P(-13, 3.4, z * 5), 1.3 * s, .2 * s); sc.ell(g, P(1.4, 4.4, z * 3), (3.2 * s, 1.3 * s, 1.4 * s), M=rot_z(R(-14)), k=.6)
    sc.sphere(eye, P(2.2, 2.9, 3.7), 1.15 * s); sc.box('black', P(2.3, 2.9, 4.7), (.28 * s, .8 * s, .3 * s), rr=.1)
    for i in range(4): sc.pcone('white', P(3.4 + i * 1.9, -.9 - i * .2, 2.5 - i * .3), P(3.7 + i * 1.9, -3.2 - i * .1, 2.5 - i * .3), .75 * s, .05)
    if open_:
        for i in range(3): sc.pcone('white', P(3.4 + i * 1.8, -3.4 - i * .4, 2 - i * .3), P(3.7 + i * 1.8, -1.6 - i * .4, 2 - i * .3), .6 * s, .05)
    for i in range(5): sc.pcone('p2', P(-5 - i * 1.8, 5 - i * 3.2, 0), P(-8 - i * 2.2, 7.6 - i * 3, 0), 1.5 * s, .1)
def bird(sc, c, s=1., g='g1', g2='g2', beak='gold', up=1):
    c = v(*c); sc.ell(g, c + v(0, -2 * s, 0), (3 * s, 5.6 * s, 2.8 * s), k=1); sc.cone(g, c + v(0, 2 * s, .6), c + v(1.2 * s, 6.4 * s, 1.6), 2.3 * s, 1.9 * s, k=1); sc.pcone(beak, c + v(2.4 * s, 6.6 * s, 2), c + v(6 * s, 5.4 * s, 3), 1.1 * s, .05); sc.sphere('black', c + v(1.9 * s, 7.4 * s, 3.2), .6 * s)
    for q in (-1, 1):
        for i in range(6): a = R(-6 + i * 17); d = v(q * C(a), S(a) * up, -.1); Ln = (14.5 - i * 1.5) * s; sc.ell(g if i % 2 else g2, c + v(q * 1.6 * s, 0, -.6) + d * Ln * .5, (Ln * .52, 1.7 * s, .9), M=rot_z(math.atan2(d[1], d[0])))
    for i in range(-2, 3): d = v(i * .32, -1, 0); sc.ell(g2 if i % 2 else g, c + v(0, -6 * s, -.4) + d * 4 * s, (4.6 * s, 1.1 * s, .8), M=rot_z(math.atan2(d[1], d[0])))
def snake(sc, s=1., g='green', eye='g_red'):
    pts = [v(C(t) * (9 - t * .7), -9 + t * 1.1 + S(t) * 2.4, S(t) * 4) * s for t in np.linspace(0, 9, 26)]
    for i in range(25): sc.cone(g if (i // 2) % 2 else g + '.b', pts[i], pts[i + 1], 2.5 * s, 2.5 * s)
    a = pts[-1]; h = v(2.5, 7, 6) * s; sc.cone(g, a, h, 2.4 * s, 2.2 * s); sc.ell(g, h + v(1.6, .6, 1) * s, (4.4 * s, 2.6 * s, 3.4 * s), k=.5)
    for q in (-1, 1): sc.sphere(eye, h + v(2.6, 1.8, 1 + q * 2.2) * s, .9 * s); sc.pcone('white', h + v(4.6, -1, 1 + q * 1.4) * s, h + v(5, -4.4, 1 + q * 1.4) * s, .7 * s, .05)
def lotus(sc, c, s=1., g='p2', g2='p1', core='g_yellow'):
    c = v(*c)
    for ring, (n, L, e, m) in enumerate(((8, 11, 14, g2), (7, 9.6, 38, g), (5, 8, 62, 'g3' if ring_glow else g))):
        for i in range(n): a = i * 2 * pi / n + ring * .4; d = v(C(a) * C(R(e)), S(R(e)), S(a) * C(R(e))); A = look_axis(d); sc.ell(m, c + d * L * .55 * s, (3 * s, L * .55 * s, 1.1 * s), M=A @ rot_y(-a + pi / 2 if False else 0), k=.2)
    sc.sphere(core, c + v(0, 5.4 * s, 0), 2.4 * s)
ring_glow = 0
def flower(sc, c, s=1., g='p2', core='g_yellow', n=5, rot=0):
    c = v(*c)
    for i in range(n): a = rot + pi / 2 + i * 2 * pi / n; d = v(C(a), S(a), 0); sc.ell(g, c + d * 5.2 * s, (4.4 * s, 3 * s, 1.2 * s), M=rot_z(a))
    sc.sphere(core, c + v(0, 0, 1 * s), 2.3 * s)
def petal(sc, c, ang, s=1., g='p2'): sc.ell(g, v(*c), (4.6 * s, 2.2 * s, .9), M=rot_z(R(ang)) @ rot_x(.5)); sc.cone('p1', v(*c) - rot_z(R(ang)) @ v(4 * s, 0, -.6), v(*c) + rot_z(R(ang)) @ v(2 * s, 0, .8), .4 * s, .3 * s)
def ghost(sc, c, s=1., g='g2', eye='dark'):
    c = v(*c); sc.ell(g, c + v(0, 2.4, 0) * s, (6.6 * s, 6.8 * s, 5 * s), k=1); sc.cone(g, c + v(0, 0, 0), c + v(0, -6, 0) * s, 6 * s, 6.4 * s, k=1)
    for i in range(3): sc.pcone(g, c + v(-4.4 + i * 4.4, -8, 0) * s, c + v(-5.4 + i * 4.8, -14, 0) * s, 2.8 * s, .3, k=1)
    for x in (-1, 1): sc.ell(eye, c + v(x * 2.6, 3.4, 4.6) * s, (1.3 * s, 2 * s, .8 * s)); sc.cone(g, c + v(x * 5.6, 0, 1) * s, c + v(x * 9.6, -1.6, 3) * s, 2 * s, 1.2 * s, k=1)
    sc.ell(eye, c + v(0, -1.4, 5.2) * s, (1.4 * s, 1.9 * s, .8 * s))
def bone(sc, a, b, r=1.3, g='bone'):
    a = v(*a); b = v(*b); sc.cone(g, a, b, r, r); d = nrm(b - a); q = nrm(np.cross(d, v(0, 0, 1)))
    for e in (a, b):
        for k in (-1, 1): sc.sphere(g, e + q * k * r * 1.05, r * 1.45, k=.3)
def tomb(sc, c, s=1., g='stone'): c = v(*c); sc.box(g, c + v(0, -1, 0) * s, (5.4 * s, 6 * s, 1.8 * s), rr=.6); sc.cyl(g, c + v(0, 5, 0) * s, 5.4 * s, 1.8 * s, rr=.5, M=rot_x(R(90))); sc.box('dark', c + v(0, 4, 2) * s, (.7 * s, 3.4 * s, .5), rr=.1); sc.box('dark', c + v(0, 5, 2) * s, (2.2 * s, .7 * s, .5), rr=.1)
def eye(sc, c, s=1., iris='g2', lid='p1', slit=0):
    c = v(*c); sc.ell('white', c, (9.6 * s, 6 * s, 4 * s)); sc.sphere(iris, c + v(0, 0, 1.8 * s), 4 * s); sc.ell('black', c + v(0, 0, 5.4 * s), ((.9 if slit else 1.9) * s, (3.4 if slit else 1.9) * s, .9 * s)); sc.sphere('g_white', c + v(-1.8, 1.8, 5.8) * s, .8 * s)
    for q in (-1, 1):
        P = [c + v(C(t) * 11 * s, q * S(t) * 6.8 * s, 1.6 * s) for t in np.linspace(0, pi, 9)]
        for i in range(8): sc.cone(lid, P[i], P[i + 1], 1.7 * s, 1.7 * s)
def boot(sc, c, s=1., g='leather', trim='gold'): c = v(*c); sc.cone(g, c + v(-1, 9, 0) * s, c + v(-1, -2, 0) * s, 4 * s, 3.3 * s, k=1); sc.ell(g, c + v(3, -5, 0) * s, (7.4 * s, 3 * s, 3.4 * s), k=1.4); sc.box('dark', c + v(2.6, -8, 0) * s, (7.6 * s, 1 * s, 3.4 * s), rr=.6); sc.torus(trim, c + v(-1, 9.4, 0) * s, 4 * s, 1 * s); sc.torus(trim, c + v(-1, 1, 0) * s, 3.7 * s, .7 * s)
def wall(sc, c, w=4, h=4, s=1., g='stone'):
    for y in range(h):
        for x in range(w + y % 2): sc.box(g if (x + y) % 3 else g + '2', v(*c) + v((x - (w - 1 + y % 2) / 2) * 6.2, (y - (h - 1) / 2) * 4.4, 0) * s, (2.9 * s, 2 * s, 2.4 * s), rr=.5 * s)
def mushroom(sc, c, s=1., g='red'): c = v(*c); sc.cone('cream', c + v(0, -7, 0) * s, c, 2.4 * s, 2 * s); sc.ell(g, c + v(0, 1.6, 0) * s, (7.4 * s, 5 * s, 7 * s), k=.2); sc.box(g, c + v(0, -4.4, 0) * s, (9 * s, 4 * s, 9 * s), sub=1); [sc.sphere('white', c + v(x, y, z) * s, 1.2 * s) for x, y, z in ((-3.4, 4, 4), (1.4, 5.4, 3), (3.8, 2.8, 5.4), (-.6, 2, 6.4))]
def fly(sc, c, s=1., g='dark'):
    c = v(*c); sc.ell(g, c, (2.6 * s, 3.6 * s, 2.4 * s)); sc.sphere(g, c + v(0, 4, .4) * s, 2 * s); [sc.sphere('g_red', c + v(x, 4.6, 1.6) * s, 1 * s) for x in (-1.2, 1.2)]; [sc.ell('g3', c + v(x * 4, 1.4, 1) * s, (4 * s, 1.7 * s, .5), M=rot_z(R(x * 24))) for x in (-1, 1)]; [sc.box('p1', c + v(0, y, 2) * s, (2 * s, .5 * s, .8), rr=.2) for y in (-.4, -2)]
def vine(sc, pts, r=1.5, g='green', th='leaf2'):
    P = [v(*p) for p in pts]; n = len(P) - 1
    for i in range(n): sc.cone(g, P[i], P[i + 1], r * (1 - i / n * .6), r * (1 - (i + 1) / n * .6), k=.4)
    for i in range(1, n): d = nrm(P[i + 1] - P[i - 1]); q = nrm(np.cross(d, v(0, 0, 1))) * (1 if i % 2 else -1); sc.pcone(th, P[i], P[i] + q * r * 2.4 + v(0, 0, .6), r * .6, .05)
def curve(f, n=12, a=0, b=1): return [f(t) for t in np.linspace(a, b, n)]
def golem(sc, c, s=1., g='stone'): c = v(*c); sc.box(g, c + v(0, 1, 0) * s, (7.6 * s, 7 * s, 6 * s), rr=1.6 * s); sc.box(g + '2', c + v(0, 5.4, 3) * s, (8.2 * s, 2 * s, 4.6 * s), rr=.9 * s); sc.box(g, c + v(0, -7, 1) * s, (6 * s, 3 * s, 5.4 * s), rr=1.2 * s); [sc.sphere('g_yellow', c + v(x * 3.2, 1.6, 5.8) * s, 1.5 * s) for x in (-1, 1)]; sc.box('dark', c + v(0, -3.9, 5.4) * s, (4.6 * s, .8 * s, 1 * s), rr=.2); [sc.box(g + '2', c + v(x * 12, -6, -2) * s, (4 * s, 5 * s, 4 * s), rr=1.2 * s) for x in (-1, 1)]
def star(sc, g, c, Ro=11, ri=4.6, n=5, rot=0.0, depth=2.0):
    for k in range(n): a = rot + pi / 2 + k * 2 * pi / n; _pc(sc, g, c, c + v(C(a), S(a), 0) * Ro, ri, .2)
    sc.sphere(g, c, ri * .95)
U.star = star
def moon(sc, g, c, r=10, cut=(5.6, 3.0)): sc.sphere(g, c, r); sc.sphere(g, c + v(cut[0], cut[1], r * .55), r * 1.0, sub=1); sc.box(g, c + v(cut[0] * 1.6, cut[1] * 1.6, 0), (r * .62, r * .62, r * 1.2), rr=r * .6, sub=1)
U.moon = moon
def lotus(sc, c, s=1., g='p2', *a):
    c = v(*c)
    for z, angs, L, w, m in ((-3, (-78, -52, -26, 0, 26, 52, 78), 13, 2.9, 'p1'), (0, (-62, -36, -12, 12, 36, 62), 11.4, 2.9, g), (3, (-74, -42, 0, 42, 74), 8.6, 2.7, 'g3')):
        for q in angs: d = rot_z(-R(q)) @ v(0, 1, 0); sc.ell(m + '.%d' % (int(q) % 5), c + v(0, 0, z) * s + d * L * .5 * s, (w * s, L * .52 * s, 1.5 * s), M=rot_z(-R(q)) @ rot_x(R(14)))
def shard_ring(sc, n, r, g, L=5, w=1.6): [sc.pcone(g, v(C(a) * r, S(a) * r, 0), v(C(a) * (r + L), S(a) * (r + L), 0), w, .05) for a in np.linspace(0, 2 * pi, n + 1)[:-1]]
def bubble(fx, c, r, col): fx.ring(c, r, col, 1.1, front=1); fx.ln([(c[0] + C(a) * r * .72, c[1] + S(a) * r * .72) for a in np.linspace(1.9, 2.8, 8)], (255, 255, 255), 1.6, .5, front=1)
def kite(sc, c, s=1.0, g='steel', rim='gold', emb=None):   # escudo de brasão, com barriga e ponta
    c = v(*c); out = []
    for y in np.linspace(9.4, -12.4, 13): t = (9.4 - y) / 21.8; out.append((y, 9.6 * (1 - .05 * t) if t < .3 else 9.45 * math.sqrt(max(0, 1 - ((t - .3) / .7) ** 2.0)) ** .95))
    for (y, w), (y2, w2) in zip(out, out[1:]): m = (w + w2) / 2; sc.box(g, c + v(0, (y + y2) / 2, 0) * s, (max(.5, m) * s, 1.4 * s, 1.1), rr=.1, k=.1)
    sc.ell(g, c + v(0, .4, .4) * s, (8.4 * s, 9.6 * s, 2.3 * s), k=.6); sc.box(g, c + v(0, 5, .5) * s, (8.4 * s, 4 * s, 1.5 * s), rr=1.2 * s, k=.6)
    for q in (-1, 1):
        P = [c + v(q * w, y, .9) * s for y, w in out]
        for a, b in zip(P, P[1:]): sc.cone(rim, a, b, 1.15 * s, 1.15 * s)
    sc.cone(rim, c + v(-9.6, 9.4, .9) * s, c + v(0, 10.6, 1.4) * s, 1.15 * s, 1.15 * s); sc.cone(rim, c + v(9.6, 9.4, .9) * s, c + v(0, 10.6, 1.4) * s, 1.15 * s, 1.15 * s)
    if emb: sc.box(emb, c + v(0, 0, 2.9) * s, (1.3 * s, 6.6 * s, .7), rr=.4); sc.box(emb, c + v(0, 3, 2.9) * s, (4.6 * s, 1.3 * s, .7), rr=.4)
U.kite = kite
_pc = Scene.pcone
def flame(sc, g, a, b, r):   # língua de fogo curva
    a = np.array(a, float); b = np.array(b, float); d = b - a; Ln = np.linalg.norm(d); d = d / Ln; q = np.cross(d, v(0, 0, 1)); q = q / max(1e-6, np.linalg.norm(q)); sg = 1 if (round(a[0] * 7 + b[0] * 3 + Ln)) % 2 else -1
    T = np.linspace(0, 1, 9); P = [a + d * Ln * t + q * sg * r * .7 * S(t * 4.8) * t ** .7 for t in T]; W = [r * (.72 + .5 * S(min(1, t / .42) * pi / 2) if t < .42 else 1.22 * (1 - ((t - .42) / .58) ** 1.25)) * .66 + .06 for t in T]
    for i in range(8): sc.cone(g, P[i], P[i + 1], W[i], W[i + 1], k=.8)
def pc2(sc, g, a, b, ra, rb, **k):
    if g in ('g_orange', 'g_red', 'g_yellow', 'g1', 'g2', 'g3') and ra >= 1.9 and rb <= .35 and np.linalg.norm(np.array(b) - np.array(a)) > ra * 1.9 and not getattr(sc, 'reto', 0): return flame(sc, g, a, b, ra)
    return _pc(sc, g, a, b, ra, rb, **k)
Scene.pcone = pc2
def star(sc, g, c, Ro=11, ri=4.6, n=5, rot=0.0, depth=2.0):
    for k in range(n): a = rot + pi / 2 + k * 2 * pi / n; _pc(sc, g, c, c + v(C(a), S(a), 0) * Ro, ri, .2)
    sc.sphere(g, c, ri * .95)
U.star = star
def moon(sc, g, c, r=10, cut=(5.6, 3.0)): sc.sphere(g, c, r); sc.sphere(g, c + v(cut[0], cut[1], r * .55), r * 1.0, sub=1); sc.box(g, c + v(cut[0] * 1.6, cut[1] * 1.6, 0), (r * .62, r * .62, r * 1.2), rr=r * .6, sub=1)
U.moon = moon
def lotus(sc, c, s=1., g='p2', *a):
    c = v(*c)
    for z, angs, L, w, m in ((-3, (-78, -52, -26, 0, 26, 52, 78), 13, 2.9, 'p1'), (0, (-62, -36, -12, 12, 36, 62), 11.4, 2.9, g), (3, (-74, -42, 0, 42, 74), 8.6, 2.7, 'g3')):
        for q in angs: d = rot_z(-R(q)) @ v(0, 1, 0); sc.ell(m + '.%d' % (int(q) % 5), c + v(0, 0, z) * s + d * L * .5 * s, (w * s, L * .52 * s, 1.5 * s), M=rot_z(-R(q)) @ rot_x(R(14)))
def shard_ring(sc, n, r, g, L=5, w=1.6): [_pc(sc, g, v(C(a) * r, S(a) * r, 0), v(C(a) * (r + L), S(a) * (r + L), 0), w, .05) for a in np.linspace(0, 2 * pi, n + 1)[:-1]]
SPEC = {}
def I(id_, style='luz'):
    def d(fn): SPEC[id_] = (fn, style); return fn
    return d
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'skicons_lista.py'), encoding='utf8').read())
ORDER = {'furia': 'gf', 'armas': 'gm', 'gladiador': 'gg', 'fogo': 'mf', 'gelo': 'mg', 'arcano': 'ma', 'precisao': 'ap', 'tempestade': 'at', 'selvagem': 'as', 'bastiao': 'tb', 'vinganca': 'tv', 'juramento': 'tj', 'luz': 'sl', 'natureza': 'sn', 'lua': 'su', 'ossos': 'no', 'praga': 'np', 'sangue': 'ns', 'punho': 'hp', 'vento': 'hv', 'harmonia': 'hh', 'elemental': 'ie', 'draconico': 'id', 'espectral': 'is'}
def job(a):
    try: return render(*a)
    except Exception as e: print('ERRO', a, repr(e)); return np.zeros((N, N, 3), np.uint8)
if __name__ == '__main__':
    from PIL import Image
    sp = sys.argv[1].split(',') if len(sys.argv) > 2 else list(ORDER); mode = sys.argv[-1]; jobs = [(f'{ORDER[s]}{i}', s) for s in sp for i in range(1, 11)]; jobs = [j for j in jobs if j[0] in SPEC] if mode == 'prev' else jobs
    with ProcessPoolExecutor(2) as ex: im = list(ex.map(job, jobs, chunksize=4))
    if mode == 'prev':
        W = Image.new('RGB', (10 * 134, (len(im) + 9) // 10 * 134), (12, 12, 14)); [W.paste(Image.fromarray(q).resize((128, 128), 0), (i % 10 * 134 + 3, i // 10 * 134 + 3)) for i, q in enumerate(im)]; W.save('/tmp/ski.png')
    else:
        W = Image.new('RGB', (16 * N, 15 * N)); [W.paste(Image.fromarray(q), (i % 16 * N, i // 16 * N)) for i, q in enumerate(im)]; W.save('/tmp/habilidades.png'); json.dump({j[0]: i for i, j in enumerate(jobs)}, open('/tmp/habilidades.json', 'w'))
