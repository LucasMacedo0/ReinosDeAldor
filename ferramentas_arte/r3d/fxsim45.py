"""Folhas de efeito da v45: fogo, explosão, fumaça, jato, aura e meteoro saem de uma simulação de fluido; cristais, pedras, respingos,
raio, corte, cúpula, orbe, vento e anel são desenhados quadro a quadro. Tudo em tons (o jogo pinta com a cor da especialização).
Cada quadro guarda: tom (R) e transparência (A), com contorno firme e um halo de luz já pronto.
uso: python3 fxsim45.py [nomes]  → /tmp/fx45/<nome>.npz        python3 fxsim45.py junta <pasta do jogo>  → assets/fx/efeitos45.webp e js/data/fxatlas45.js"""
import sys, os, math, json, numpy as np, cv2
from concurrent.futures import ProcessPoolExecutor
F = np.float32; pi = math.pi; TAU = 2 * pi; OUT = '/tmp/fx45/'
def sm(a, b, x): t = np.clip((x - a) / (b - a + 1e-9), 0, 1); return t * t * (3 - 2 * t)
RG = np.random.default_rng(11); NT = [cv2.GaussianBlur(np.pad(RG.random((128, 128)).astype(F), 6, mode='wrap'), (0, 0), .6)[6:-6, 6:-6] for _ in range(8)]; NT = [(n - n.min()) / (n.max() - n.min()) for n in NT]
def noise(x, y, z=0, o=4):
    r = 0; tot = 0; amp = 1
    for i in range(o):
        zi = z * (1 + .5 * i) + i * 1.7; a = int(math.floor(zi)); f = zi - a; f = f * f * (3 - 2 * f); mx = ((x * 2 ** i + i * 17.3) % 128).astype(F); my = ((y * 2 ** i + i * 9.1) % 128).astype(F)
        r = r + amp * (cv2.remap(NT[a % 8], mx, my, 1, borderMode=cv2.BORDER_WRAP) * (1 - f) + cv2.remap(NT[(a + 1) % 8], mx, my, 1, borderMode=cv2.BORDER_WRAP) * f); tot += amp; amp *= .52
    return np.clip((r / tot - .5) * 1.7 + .5, 0, 1)
def grid(w, h, s=2): y, x = np.mgrid[0:h * s, 0:w * s].astype(F); return (x + .5) / s, (y + .5) / s
LEV = 15
def fin(v, a, s=2, halo=.42, hr=9, cont=True, quente=.35):
    """v = tom 0..1, a = cobertura 0..1 (em alta resolução) → uint8 (h, w, 2) com contorno, faixas de tom e halo"""
    a = np.clip(a, 0, 1).astype(F); v = np.clip(v, 0, 1).astype(F); S = lambda q: cv2.resize(q, None, fx=1 / s, fy=1 / s, interpolation=cv2.INTER_AREA); A = S(a); V = S(v * a) / np.maximum(A, .02); m = A > .5
    V = np.round(V * LEV) / LEV; e = m & (cv2.erode(m.astype(np.uint8), np.ones((3, 3), np.uint8)) == 0)
    if cont: V[e] = V[e] * .62
    al = np.clip((A - .30) / .4, 0, 1); luz = cv2.GaussianBlur(np.where(m, np.maximum(0, V - quente) / (1 - quente), 0).astype(F), (0, 0), hr); hh, ww = A.shape; bx = np.minimum(np.arange(ww) + .5, ww - np.arange(ww) - .5) / 9; by = np.minimum(np.arange(hh) + .5, hh - np.arange(hh) - .5) / 9; H = np.clip(luz * halo * 2.6, 0, halo) * np.clip(bx, 0, 1)[None, :] * np.clip(by, 0, 1)[:, None]; tot = al + H * (1 - al); val = (V * al + .60 * H * (1 - al)) / np.maximum(tot, .003)
    o = np.zeros((*A.shape, 2), np.uint8); o[..., 0] = np.clip(val, 0, 1) * 255; o[..., 1] = np.clip(tot, 0, 1) * 255; return o
# ---------------------------------------------------------------- fluido
class Flu:
    def __init__(s, w, h): s.w, s.h = w, h; s.u = np.zeros((h, w), F); s.v = np.zeros((h, w), F); s.d = np.zeros((h, w), F); s.t = np.zeros((h, w), F); s.p = np.zeros((h, w), F); y, x = np.mgrid[0:h, 0:w].astype(F); s.x, s.y = x, y
    def adv(s, q, dt, dis=1.0): return cv2.remap(q, s.x - s.u * dt, s.y - s.v * dt, 1, borderMode=cv2.BORDER_CONSTANT, borderValue=0) * dis
    def passo(s, dt=1., buo=.12, vort=.35, esf=.975, dd=.99, vd=.992, it=22):
        s.u, s.v = s.adv(s.u, dt, vd), s.adv(s.v, dt, vd); s.d = s.adv(s.d, dt, dd); s.t = s.adv(s.t, dt, esf); s.v -= buo * s.t * dt
        gx = lambda q: np.pad(q[:, 2:] - q[:, :-2], ((0, 0), (1, 1))) * .5; gy = lambda q: np.pad(q[2:] - q[:-2], ((1, 1), (0, 0))) * .5
        w = gx(s.v) - gy(s.u); aw = np.abs(w); nx, ny = gx(aw), gy(aw); L = np.sqrt(nx * nx + ny * ny) + 1e-4; s.u += vort * (ny / L) * w * dt; s.v -= vort * (nx / L) * w * dt
        div = gx(s.u) + gy(s.v); p = s.p
        for _ in range(it): q = np.pad(p, 1); p = (q[1:-1, 2:] + q[1:-1, :-2] + q[2:, 1:-1] + q[:-2, 1:-1] - div) * .25
        s.p = p; s.u -= gx(p); s.v -= gy(p)
def up(q, s=2): return cv2.resize(q, None, fx=s, fy=s, interpolation=cv2.INTER_CUBIC)
def chama():
    w, h, n = 96, 128, 16; O = []; X, Y = grid(w, h); u = (h - 10 - Y) / (h - 12); x = (X - w / 2) / 36
    def campo(c):   # c = tempo 0..1 (o ruído sobe com ele)
        a = noise(X / 11 + 20, Y / 17 + 30 + c * 21, c * 2.4, 4); b = noise(X / 5.2 + 60, Y / 9 + 10 + c * 34, 3 + c * 3, 3); return a, b
    for i in range(n):
        t = i / n; m = abs(t * 2 - 1); (a1, b1), (a2, b2) = campo(t), campo((t + .5) % 1); a, b = a1 * (1 - m) + a2 * m, b1 * (1 - m) + b2 * m; k = 1 / math.sqrt((1 - m) ** 2 + m ** 2); a, b = (a - .5) * k + .5, (b - .5) * k + .5
        sw = np.sin(u * 4.2 - t * TAU) * .16 * u; larg = 1.0 * np.clip(1 - np.clip(u, 0, 1) ** 1.25, 0, 1) ** .62 * np.clip(.62 + u * 3.2, 0, 1); d = larg - np.abs(x + sw) + (a - .5) * (.45 + 1.5 * np.clip(u, 0, 1)) - .12 * np.clip(u, 0, 1); base = sm(-.035, .02, u) ; al = sm(.02, .10, d) * base; v = np.clip(.20 + d * 1.02 - u * .30 + (b - .5) * .42 + .22 * np.exp(-((u - .13) / .16) ** 2 - (x / .5) ** 2), .08, 1); O.append(fin(v, al, halo=.5, hr=10))
    return O
def tufos(w, h, n, L, fogo):   # bolas de fogo/fumaça que nascem, incham e esfriam; L: (dx, dy, raio, nascer, vida)
    O = []; X, Y = grid(w, h); cx, cy = w / 2, h * (.60 if fogo else .74)
    for i in range(n):
        t = i / (n - 1); V = np.zeros_like(X); A = np.zeros_like(X); Z = np.full_like(X, -9)
        for q, (dx, dy, R, t0, vi, prof) in enumerate(L):
            k = (t - t0) / vi
            if not 0 <= k < 1: continue
            e = 1 - (1 - k) ** 2.6; px, py = cx + dx * e, cy + dy * e - (18 if fogo else 26) * k * k; rr = R * (.42 + .75 * e) * (1 - sm(.62, 1, k) * .25); ux, uy = (X - px) / rr, (Y - py) / rr; r = np.hypot(ux, uy)
            if rr < 1: continue
            nz = noise(ux * 7 + q * 11 + 40, uy * 7 + q * 7 + 40 + k * 3, k * 2.2 + q, 4); d = 1 - r + (nz - .5) * .62 - sm(.5, 1, k) * (.15 + nz * 1.0); on = d > .02; z = np.sqrt(np.clip(1 - r * r * .9, 0, 1)) + prof
            lz = np.clip(.52 - (ux * .38 + uy * .62) * .55, 0, 1)
            if fogo: calor = np.clip(1.28 - k * 1.55, 0, 1.2); v = np.clip(calor * (.42 + .75 * np.clip(d * 1.5, 0, 1)) + (nz - .5) * .55 + (lz - .5) * .34 * min(1, k * 2.4), .07, 1)
            else: v = np.clip(.14 + lz * .62 + (nz - .5) * .30, .06, .86)
            m = on & (z > Z); V = np.where(m, v, V); A = np.maximum(A, on); Z = np.where(m, z, Z)
        O.append(fin(V, A, halo=.55 * max(0, 1 - t * 1.5) if fogo else 0, hr=14))
    return O
def explosao():
    g = np.random.default_rng(14); L = [(0, 0, 44, 0, .62, .5)]
    for i in range(12): q = i / 12 * TAU + g.uniform(-.2, .2); d = g.uniform(34, 58); L.append((math.cos(q) * d, math.sin(q) * d * .82, g.uniform(20, 33), g.uniform(0, .10), g.uniform(.55, .9), g.uniform(-.3, .3)))
    for i in range(12): q = g.uniform(0, TAU); d = g.uniform(12, 36); L.append((math.cos(q) * d, math.sin(q) * d * .8 - 8, g.uniform(16, 27), g.uniform(.05, .26), g.uniform(.5, .74), g.uniform(0, .5)))
    return tufos(208, 192, 18, L, True)
def fumaca():
    g = np.random.default_rng(15); L = []
    for i in range(17): q = i / 17 * TAU + g.uniform(-.2, .2); d = g.uniform(16, 56); L.append((math.cos(q) * d, math.sin(q) * d * .40 - g.uniform(0, 16), g.uniform(14, 25), g.uniform(0, .12), g.uniform(.6, .88), g.uniform(-.3, .3)))
    return tufos(176, 144, 16, L, False)
def coluna():
    w, h, n = 128, 256, 18; O = []; X, Y = grid(w, h); g = np.random.default_rng(3); P = [(g.uniform(-1, 1), g.uniform(0, 1), g.uniform(3, 8), g.uniform(.7, 1.3)) for _ in range(34)]
    for i in range(n):
        t = i / (n - 1); sobe = min(1, .25 + t * 4.5); W = 34 * min(1, .45 + t * 4) * (1 - sm(.55, 1, t)) ** .8 + .1; u = (h - 12 - Y) / (h - 12); a = noise(X / 7 + 20, Y / 15 + t * 62, t * 3, 4); b = noise(X / 3.4 + 50, Y / 26 + t * 95, 1 + t, 3)
        pe = 1 + .95 * np.exp(-np.clip(u, 0, 1) * 13) + .22 * u; d = 1 - np.abs(X - w / 2 + (noise(Y / 20 + t * 30, Y * 0 + 3, 0, 2) - .5) * 14) / (W * pe) + (a - .5) * .85; al = sm(.03, .12, d) * (u > -.03) * sm(sobe + .02, sobe - .05, u) * sm(1.02, .80, u + (a - .5) * .25); v = np.clip(.26 + d * .78 + (b - .5) * .55, .1, 1); V, A = (v * (al > 0)).astype(F), al.astype(F)
        for x0, y0, z, vl in P:
            q = (y0 + t * 1.5 * vl) % 1; px, py = w + x0 * 90, (h - 14) * 2 - q * (h - 30) * 2; zz = z * math.sin(q * pi) * min(1, t * 5) * (1 - sm(.7, 1, t)); (poly(V, A, [(px, py - zz * 2.2), (px + zz * .7, py), (px, py + zz * 2.2), (px - zz * .7, py)], .96) if zz > .8 else None)
        O.append(fin(V, A, halo=.55, hr=11))
    return O
def meteoro():
    w, h, n = 176, 80, 12; f = Flu(w, h); x, y = f.x, f.y; R = []; hx, hy = w - 32, h / 2; hd = np.hypot(x - hx, y - hy)
    for i in range(50 + n * 4):
        k = i * .2; f.t = np.maximum(f.t, np.where(hd < 17, 1.3 - hd * .02, 0) * (.7 + .5 * noise(x / 6 + k * 3, y / 6, k, 3))).astype(F); f.u = np.where(hd < 20, -5.4, f.u * .99 - .12 * (f.t > .05)).astype(F); f.v += ((noise(x / 10 + k * 5, y / 10, k, 2) - .5) * 1.3 * (f.t > .05)).astype(F); f.passo(1., 0, .55, .935, .98, .98, 12)
        if i >= 50 and (i - 50) % 2 == 0: R.append(f.t.copy())
    O = []
    for i in range(n): c = i / n; q = up(R[i + n] * (1 - c) + R[i] * c); X, Y = grid(w, h); r = np.hypot(X - hx, Y - hy); q = np.maximum(q, np.clip(1.25 - r / 15, 0, 1)); O.append(fin(np.clip(q * 1.1, 0, 1) ** .72, sm(.13, .24, q), halo=.5, hr=11))
    return O
def aura():
    w, h, n = 136, 168, 16; f = Flu(w, h); x, y = f.x, f.y; R = []
    for i in range(60 + n * 6):
        k = i * .15; src = sum(np.exp(-((x - w / 2 - q) / 7) ** 2 - ((y - h + 16 + abs(q) * .12) / 6) ** 2) * (.6 + .6 * math.sin(k * 1.4 + q) ** 2) for q in (-46, -35, -25, 25, 35, 46)); nz = .25 + 1.3 * sm(.4, .8, noise(x / 6 + 5, y / 8 + k * 3, k * .8, 2)); f.t = np.maximum(f.t, src * nz).astype(F); f.v -= (src * 1.7).astype(F); f.u += ((x - w / 2) * .0012 * (f.t > .04)).astype(F); f.passo(1., .12, .6, .957, .98, .99, 12)
        if i >= 60 and (i - 60) % 3 == 0: R.append(f.t.copy())
    X, Y = grid(w, h); furo = 1 - .93 * np.clip(1.5 - ((X - w / 2) / 21) ** 4 - ((Y - (h - 48)) / 52) ** 4, 0, 1)
    def vaza(o): o[..., 1] = (o[..., 1] * cv2.resize(furo.astype(F), (w, h), interpolation=cv2.INTER_AREA)).astype(np.uint8); return o
    return [vaza(fin(.25 + np.clip(q * 1.1, 0, 1) * .8, sm(.16, .27, q) * .92, halo=.4, hr=9, cont=False)) for i in range(n) for c in [i / n] for q in [up(R[i + n] * (1 - c) + R[i] * c)]]
# ---------------------------------------------------------------- desenho
def poly(v, a, P, tom): cv2.fillPoly(v, [np.round(np.array(P) * 16).astype(np.int32)], float(tom), cv2.LINE_AA, 4); cv2.fillPoly(a, [np.round(np.array(P) * 16).astype(np.int32)], 1.0, cv2.LINE_AA, 4)
def tela(w, h, s=2): return np.zeros((h * s, w * s), F), np.zeros((h * s, w * s), F)
def impacto():
    w = h = 184; n = 13; O = []
    for i in range(n):
        t = i / (n - 1); v, a = tela(w, h); g = np.random.default_rng(4); c = w; e = 1 - (1 - t) ** 3
        for j in range(26):
            q = j / 26 * TAU + g.uniform(-.1, .1); L = g.uniform(.45, 1) * w * .94 * (1 if j % 3 else 1.12); r0 = L * sm(.05, .95, t) * .96; r1 = L * min(1, .35 + e * 1.1); wd = g.uniform(9, 21) * (1 - t) ** .8 + .6
            if r1 - r0 > 4: d, p = (math.cos(q), math.sin(q)), (-math.sin(q), math.cos(q)); m = r0 + (r1 - r0) * .3; P = [(c + d[0] * r0, c + d[1] * r0), (c + d[0] * m + p[0] * wd * .5, c + d[1] * m + p[1] * wd * .5), (c + d[0] * r1, c + d[1] * r1), (c + d[0] * m - p[0] * wd * .5, c + d[1] * m - p[1] * wd * .5)]; poly(v, a, P, .62 + .25 * (1 - t)); P2 = [(c + (X - c) * .93 + d[0] * 2, c + (Y - c) * .93 + d[1] * 2) for X, Y in P]; k = .45; P2 = [P2[0], tuple(np.array(P2[1]) * k + np.array([(P2[1][0] + P2[3][0]) / 2, (P2[1][1] + P2[3][1]) / 2]) * (1 - k)), P2[2], tuple(np.array(P2[3]) * k + np.array([(P2[1][0] + P2[3][0]) / 2, (P2[1][1] + P2[3][1]) / 2]) * (1 - k))]; poly(v, a, P2, 1.0 - t * .2)
        X, Y = grid(w, h); r = np.hypot(X - w / 2, Y - h / 2); an = np.arctan2(Y - h / 2, X - w / 2); R = 27 * (1 - t) ** .7 * (.8 + .5 * noise(np.cos(an) * 6 + 9, np.sin(an) * 6 + 9, 2 + t * 2, 3)); co = np.clip(1 - r / np.maximum(R, .1), 0, 1); a = np.maximum(a, sm(0, .06, co)); v = np.maximum(v, np.where(co > 0, .6 + co * 1.1, 0))
        for j in range(24): q = g.uniform(0, TAU); d = g.uniform(.35, 1) * w * .92 * e; z = g.uniform(2, 6.5) * (1 - t * .8); px, py = c + math.cos(q) * d, c + math.sin(q) * d + t * t * 26; poly(v, a, [(px, py - z * 1.5), (px + z, py), (px, py + z * 1.5), (px - z, py)], .95 - t * .35)
        O.append(fin(v, a, halo=.6 * (1 - t), hr=14))
    return O
def corte():
    w = h = 208; n = 13; O = []; X, Y = grid(w, h); X -= w / 2; Y -= h / 2; r = np.hypot(X, Y); a0 = (np.arctan2(Y, X) + pi) / TAU
    for i in range(n):
        t = i / (n - 1); head = min(.76, .16 + t * 1.75); tail = .76 * sm(.22, 1.0, t); u = np.clip((a0 - .01 - tail) / max(.02, head - tail), 0, 1); on = (a0 > .01 + tail) & (a0 < .01 + head); th = 46 * np.sin(np.clip(u, 0, 1) ** 1.5 * pi) ** .75 * (1 - t * .5); nz = noise(a0 * 230, r / 3.4, t, 3); fi = noise(a0 * 60, r / 1.6 + 30, 3, 2); d = (96 - r) / np.maximum(th, .1); al = on * sm(1.02, .88, d + (nz - .5) * .75) * sm(-.02, .02, d); v = np.clip(1.18 - d * 1.25 + (fi - .5) * .55, .16, 1); v = np.where(d < .16, 1, v)
        V, A = v.astype(F) * (al > 0), al.astype(F); g = np.random.default_rng(6)
        for j in range(20):   # lascas que se soltam da ponta
            q = g.uniform(.05, .74); b = (t - q * .55) * 2.2
            if 0 < b < 1: th_ = q * TAU - pi; R = 92 + b * g.uniform(4, 22); px, py = w + math.cos(th_) * R * 2, h + math.sin(th_) * R * 2; z = g.uniform(3, 8) * (1 - b); d_ = (-math.sin(th_), math.cos(th_)); poly(V, A, [(px + d_[0] * z * 2.4, py + d_[1] * z * 2.4), (px - d_[1] * z * .5, py + d_[0] * z * .5), (px - d_[0] * z * 2, py - d_[1] * z * 2), (px + d_[1] * z * .5, py - d_[0] * z * .5)], .95)
        O.append(fin(V, A, halo=.55 * (1 - t * .7), hr=10))
    return O
def raio_pts(g, x0, y0, x1, y1, am, n=6):
    P = [(x0, y0), (x1, y1)]
    for _ in range(n): Q = [P[0]]; [Q.extend([((a[0] + b[0]) / 2 + g.normal(0, am), (a[1] + b[1]) / 2 + g.normal(0, am * .35)), b]) for a, b in zip(P[:-1], P[1:])]; P = Q; am *= .56
    return P
def linha(v, a, P, w0, w1, tom):
    n = len(P)
    for i in range(n - 1): z = w0 + (w1 - w0) * i / n; cv2.line(v, tuple(int(q * 8) for q in P[i]), tuple(int(q * 8) for q in P[i + 1]), float(tom), max(1, int(round(z))), cv2.LINE_AA, 3); cv2.line(a, tuple(int(q * 8) for q in P[i]), tuple(int(q * 8) for q in P[i + 1]), 1.0, max(1, int(round(z))), cv2.LINE_AA, 3)
def raio():
    w, h, n = 144, 232, 11; O = []
    for i in range(n):
        t = i / (n - 1); v, a = tela(w, h); g = np.random.default_rng(20 + i // 2 * (1 if i < 7 else 0) + (i // 3)); by = h * 2 - 26; f = 1 - t * .82; P = raio_pts(g, w + g.uniform(-50, 50), -10, w, by, 34); L = []
        for _ in range(6): k = g.integers(8, len(P) - 14); s = P[k]; L.append(raio_pts(g, s[0], s[1], s[0] + g.choice([-1, 1]) * g.uniform(40, 100), s[1] + g.uniform(50, 130), 18, 5))
        for z, tom in ((13, .42), (8, .7), (3.4, 1)): [linha(v, a, q, z * .55 * f, 1, tom) for q in L]; linha(v, a, P, z * 1.5 * f, z * 1.15 * f, tom)
        X, Y = grid(w, h); r = np.hypot((X - w / 2) * .8, (Y - by / 2) * 1.7); an = np.arctan2(Y - by / 2, X - w / 2); R = 36 * f * (.6 + .8 * noise(np.cos(an) * 7 + 5, np.sin(an) * 7 + 5, i * .7, 3)); c = np.clip(1 - r / R, 0, 1); a = np.maximum(a, sm(0, .06, c)); v = np.maximum(v, np.where(c > 0, .5 + c * 1.1, 0)); g2 = np.random.default_rng(9)
        for _ in range(16): q = g2.uniform(-2.8, -.3); d = g2.uniform(30, 120) * t ** .6; z = g2.uniform(2, 5) * f; px, py = w + math.cos(q) * d, by + math.sin(q) * d + t * t * 60; poly(v, a, [(px - z, py), (px, py - z), (px + z, py), (px, py + z)], .95)
        O.append(fin(v, a, halo=.62 * f, hr=12))
    return O
def lasca(v, a, x, y, L, w, ang, tons, m=1.0):   # cristal com três faces
    d = np.array([math.cos(ang), math.sin(ang)]); p = np.array([-d[1], d[0]]); o = np.array([x, y]); T_ = o + d * L; s = o + d * L * .72; l, r = s + p * w * .5, s - p * w * .5; bl, br = o + p * w * .36, o - p * w * .36; mid = o + d * L * .60 + p * w * .08; poly(v, a, [bl, l, T_, mid], tons[0]); poly(v, a, [br, r, T_, mid], tons[1]); poly(v, a, [bl, mid, br], tons[2]); poly(v, a, [l * .8 + o * .2 - p * w * .1, l * .97 + T_ * .03 - p * w * .08, T_ * .7 + l * .3 - p * w * .1], tons[3])
def gelo():
    w, h, n = 184, 160, 17; O = []; g = np.random.default_rng(12); C_ = []
    for i in range(21): q = -pi / 2 + (i - 10) * .135 + g.uniform(-.06, .06); dst = (i - 10) * 6.6 + g.uniform(-4, 4); C_.append((dst, abs(i - 10), q, g.uniform(.75, 1.1) * (118 - abs(i - 10) * 5.6) * (1.28 if i == 10 else 1), g.uniform(15, 24), g.uniform(-6, 10)))
    C_.sort(key=lambda c: c[5])
    for i in range(n):
        t = i / (n - 1); v, a = tela(w, h); by = h * 2 - 34
        for dst, k, q, L, wd, dy in C_:
            gr = sm(0, 1, np.clip((t - k * .012) / .16, 0, 1)); gr = gr * (1 + .12 * math.sin(min(1, t / .25) * pi)); s = float(sm(.52 + k * .012, .98, t))
            if s <= 0: lasca(v, a, w + dst * 1.5, by + dy, L * gr * 1.55, wd * 1.55 * (.5 + .5 * gr), q, (.86, .52, .36, 1.0))
            else:
                for j in range(4): z = L * .42 * (1 - s) * (1 - j * .12); u = j / 4 * L * 1.5; px = w + dst * 1.5 + math.cos(q) * u + math.cos(q + (j - 1.5) * .5) * s * 90; py = by + dy + math.sin(q) * u + s * s * 120 - s * 50; (lasca(v, a, px, py, z, wd * .75 * (1 - s * .6), q + s * 4 * (1 if j % 2 else -1), (.9, .56, .4, 1.0)) if z > 3 else None)
        O.append(fin(v, a, halo=.38 * (1 - t * .6), hr=9))
    return O
def pedra():
    w, h, n = 184, 160, 16; O = []; g = np.random.default_rng(21); L = []
    for i in range(24): m = g.integers(5, 8); L.append((g.uniform(-1, 1), g.uniform(.45, 1), g.uniform(11, 29), g.uniform(0, 6), g.uniform(-6, 6), [(b / m * TAU + g.uniform(-.2, .2), g.uniform(.75, 1.1)) for b in range(m)]))
    for i in range(n):
        t = i / (n - 1); v, a = tela(w, h); by = h * 2 - 40; T_ = t * 1.12
        for vx, vy, z, r0, vr, F_ in L:
            px = w + vx * 170 * T_ ** .85; py = by - vy * 520 * T_ + 560 * T_ * T_; 
            if py > by + 12: py = by + 12 - abs(vx) * 4
            z2 = z * 1.35 * (1 - float(sm(.72, 1, t))); an = r0 + vr * min(T_, .8)
            if z2 < 2: continue
            P = [(px + math.cos(b + an) * z2 * q, py + math.sin(b + an) * z2 * q * .92) for b, q in F_]; c = (px - z2 * .15, py - z2 * .2)
            for j in range(len(P)): b = P[j]; e = P[(j + 1) % len(P)]; nx, ny = (b[0] + e[0]) / 2 - px, (b[1] + e[1]) / 2 - py; poly(v, a, [c, b, e], np.clip(.5 - (nx * .45 + ny * .85) / z2 * .42, .14, .95))
        O.append(fin(v, a, halo=0))
    return O
def respingo(seed, nn, gz, brilho, tam, bolha=0):
    w, h, n = 184, 152, 16; O = []; g = np.random.default_rng(seed); X, Y = grid(w, h, 2); L = [(g.uniform(0, TAU), g.uniform(.25, 1), g.uniform(.5, 1), g.uniform(.6, 1.15)) for _ in range(nn)]; by = h * .80
    for i in range(n):
        t = i / (n - 1) * .95; H = np.zeros_like(X)
        for q, vv, up_, r in L:
            for k in range(4):
                T_ = max(0, t - k * .032); px = w / 2 + math.cos(q) * 82 * vv * T_ ** .8; z = up_ * 190 * T_ - gz * T_ * T_; py = by + math.sin(q) * 22 * vv * T_ - max(0, z); rr = tam * r * (1 - k * .17) * (1 - t * .55) * (1.25 if z <= 0 else 1); e = 1 - ((X - px) ** 2 + ((Y - py) * (2.0 if z <= 0 else 1)) ** 2) / (rr * 1.9) ** 2; H += np.clip(e, 0, 1) ** 2 * 1.15
        rr = 78 * (1 - (1 - t) ** 2.6); q = np.hypot(X - w / 2, (Y - by) * 2.5); wv = np.clip(1 - np.abs(q - rr) / (13 * (1 - t) + .5), 0, 1); H += wv ** 1.2 * .8 * (1 - t); al = sm(.30, .42, H); S_ = cv2.GaussianBlur(np.minimum(H, 1.4), (0, 0), 1.6); gx, gy = cv2.Sobel(S_, cv2.CV_32F, 1, 0, ksize=5), cv2.Sobel(S_, cv2.CV_32F, 0, 1, ksize=5); l = np.clip(.5 + (gx * .55 + gy * .8) * .085, .12, .82); sp = sm(.55, .8, (gx * .5 + gy * .85) * .05); O.append(fin(np.maximum(l, sp * brilho), al, halo=.30, hr=8))
    return O
def agua(): return respingo(31, 40, 215, 1.0, 8.4)
def sangue(): return respingo(32, 44, 205, .98, 7.4)
def gosma(): return respingo(33, 26, 200, 1.0, 11.5)
def orbe():
    w = h = 88; n = 12; O = []; X, Y = grid(w, h); X -= w / 2; Y -= h / 2; r = np.hypot(X, Y) / 27; z = np.sqrt(np.clip(1 - r * r, 0, 1)); la = np.arcsin(np.clip(Y / 27, -1, 1)); lo = np.arctan2(X, z * 27 + .01); an = np.arctan2(Y, X)
    for i in range(n):
        t = i / n; k = lo / TAU + t; f = noise(((k * 32 + la * 5) % 32) * 1.0, la * 7 + 20, 2, 4); f2 = noise((((k + .5) * 32 + la * 5) % 32) * 1.0, la * 7 + 20, 2, 4); c = np.abs((k % 1) * 2 - 1); f = f * (1 - c) + f2 * c; v = .30 + .55 * sm(.35, .75, f) + z ** 3 * .45 + (r > .86) * (r < 1.02) * .3; fl = 1.0 + .22 * noise(np.cos(an) * 5 + 9, np.sin(an) * 5 + 9 + t * 0, 0, 2) * (1 + .4 * np.sin(an * 3 - t * TAU)); al = sm(1.03 * fl, .97 * fl, r); v = np.where(r > 1, .62, v)
        O.append(fin(v, al, halo=.5, hr=6, cont=False, quente=.3))
    return O
def cupula():
    w, h, n = 152, 160, 12; O = []; X, Y = grid(w, h); X = (X - w / 2) / 66; Y = (Y - h / 2) / 71; r = np.hypot(X, Y); z = np.sqrt(np.clip(1 - r * r, 0, 1)); lx, ly = np.arcsin(np.clip(X, -1, 1)) * 4.6, np.arcsin(np.clip(Y, -1, 1)) * 5.2
    q = lx * 2 / math.sqrt(3); y = ly; a = np.floor(q); 
    def hexd(px, py):   # distância até a borda do favo
        s = np.array([1, 1.7320508]); hx, hy = s * .5; ax, ay = (px % s[0]) - hx, (py % s[1]) - hy; bx, by = ((px - hx) % s[0]) - hx, ((py - hy) % s[1]) - hy; m = ax * ax + ay * ay < bx * bx + by * by; gx, gy = np.where(m, ax, bx), np.where(m, ay, by); return .5 - np.maximum(np.abs(gx) * .5 + np.abs(gy) * .8660254, np.abs(gx)), px - gx, py - gy
    d, ix, iy = hexd(lx, ly)
    for i in range(n):
        t = i / n; br = .5 + .5 * np.sin(ix * 2.1 + iy * 1.7 - t * TAU); on = sm(1.0, .985, r); bor = sm(.09, .03, d); fr = sm(.70, 1.0, r); al = on * np.clip(.10 + .62 * bor * (.35 + .65 * fr) + .30 * br ** 6 + .85 * sm(.90, .97, r), 0, .95); v = np.clip(.45 + .35 * bor + .5 * br ** 6 + .5 * sm(.93, .985, r) + .35 * sm(.5, .2, np.hypot(X + .38, Y + .42)), 0, 1)
        A = cv2.resize(al.astype(F), (w, h), interpolation=cv2.INTER_AREA); V = cv2.resize(v.astype(F), (w, h), interpolation=cv2.INTER_AREA); o = np.zeros((h, w, 2), np.uint8); o[..., 0] = V * 255; o[..., 1] = A * 255; O.append(o)
    return O
def vortice():
    w, h, n = 160, 192, 14; O = []; g = np.random.default_rng(8); L = [(g.uniform(0, 1), g.uniform(0, TAU), g.uniform(.72, 1.06), g.uniform(3, 9), g.integers(1, 3), g.uniform(.35, 1)) for _ in range(150)]
    for i in range(n):
        t = i / n; B = [tela(w, h), tela(w, h)]
        for u0, q, rr, wd, vl, tom in L:
            u = u0; pts = []
            for k in range(15): th = q + (t * vl + k * .034) * TAU; R = (11 + 62 * u ** 1.4) * rr; X = w / 2 + math.sin(u * 5 + t * TAU) * 5 * u + math.cos(th) * R; Y = h - 14 - u * (h - 34) + math.sin(th) * R * .26 - k * .35; pts.append((X * 2, Y * 2, math.sin(th)))
            for k in range(14): fr = pts[k][2] > 0; v, a = B[1 if fr else 0]; z = max(1, int(round(wd * math.sin((k + .5) / 14 * pi) * (.6 + u * .7)))); p0, p1 = [tuple(int(c * 8) for c in p[:2]) for p in (pts[k], pts[k + 1])]; cv2.line(v, p0, p1, float(np.clip((.45 if fr else .22) + tom * .5 * (k / 14), 0, 1)), z, cv2.LINE_AA, 3); cv2.line(a, p0, p1, 1.0 if fr else .8, z, cv2.LINE_AA, 3)
        v = np.where(B[1][1] > .3, B[1][0], B[0][0]); a = np.maximum(B[0][1], B[1][1]); O.append(fin(v, a, halo=.22, hr=8))
    return O
def anel():   # onda de choque no chão (vista de cima, o jogo achata)
    w = h = 224; n = 14; O = []; X, Y = grid(w, h, 2); X -= w / 2; Y -= h / 2; r = np.hypot(X, Y); an = np.arctan2(Y, X)
    for i in range(n):
        t = i / (n - 1); R = 104 * (1 - (1 - t) ** 2.4) + 4; nz = noise(np.cos(an) * 16 + 30, np.sin(an) * 16 + 30, t * 1.4, 4); st = noise(an * 26, r / 26 - t * 3, 3, 3); W = (34 * (1 - t) ** .8 + 3) * (.55 + .9 * nz); d = (R - r) / W; al = sm(-.02, .03, d) * sm(1.0, .8, d + (st - .5) * .9 + t * .35); v = np.clip(1.12 - d * 1.15 + (st - .5) * .5, .15, 1); O.append(fin(v, al, halo=.5 * (1 - t), hr=9))
    return O
ALL = {k: globals()[k] for k in 'chama explosao fumaca coluna meteoro aura impacto corte raio gelo pedra agua sangue gosma orbe cupula vortice anel'.split()}
def faz(k): Q = ALL[k](); np.savez_compressed(OUT + k + '.npz', q=np.stack(Q)); print(k, len(Q), Q[0].shape, flush=True)
PALS = {'fogo': ['#6b1408', '#e8491a', '#ffb03a', '#fff6c0'], 'gelo': ['#17406e', '#3f9be0', '#a5e6ff', '#ffffff'], 'sangue': ['#3d0410', '#a30c28', '#f0405a', '#ffd0d4'], 'praga': ['#23400f', '#6a9a1e', '#c3e84a', '#f6ffb8'], 'arcano': ['#33126b', '#8a3df0', '#d79bff', '#ffffff']}
def lut(p):
    h = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float); p = [h(c) for c in p]; S = [p[0] * .30 + np.array([6, 2, 18]), p[0], (p[0] + p[1]) / 2, p[1], (p[1] + p[2]) / 2, p[2], (p[2] + p[3]) / 2, p[3], p[3] * .4 + 255 * .6]; X = [0, .13, .26, .40, .54, .68, .80, .90, 1]; return np.stack([np.interp(np.arange(256) / 255, X, [s[k] for s in S]) for k in range(3)], 1).astype(np.uint8)
def prev():
    from PIL import Image
    L = []; pal = {'gelo': 'gelo', 'agua': 'gelo', 'raio': 'gelo', 'cupula': 'gelo', 'sangue': 'sangue', 'gosma': 'praga', 'vortice': 'praga', 'orbe': 'arcano', 'aura': 'arcano', 'corte': 'arcano', 'anel': 'arcano'}
    for k in ALL:
        if not os.path.exists(OUT + k + '.npz'): continue
        q = np.load(OUT + k + '.npz')['q']; T_ = lut(PALS[pal.get(k, 'fogo')]); ix = np.linspace(0, len(q) - 1, 7).astype(int); L.append([Image.fromarray(np.dstack([T_[q[i][..., 0]], q[i][..., 1:]]), 'RGBA') for i in ix])
    H = sum(max(140, 0) for _ in L); W = Image.new('RGB', (2 * 7 * 150, (len(L) + 1) // 2 * 170), (62, 84, 48))
    for j, l in enumerate(L):
        for i, im in enumerate(l): s = min(148 / im.width, 166 / im.height); im = im.resize((int(im.width * s), int(im.height * s)), 3); W.paste(im, ((j % 2) * 1050 + i * 150, j // 2 * 170), im)
    W.save('/tmp/pt/fx45.png')
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    if sys.argv[1:2] == ['junta']: import fxsim45_junta
    elif sys.argv[1:2] == ['prev']: prev()
    else:
        with ProcessPoolExecutor(2) as ex: list(ex.map(faz, sys.argv[1:] or list(ALL)))
        prev()
