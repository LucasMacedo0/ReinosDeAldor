"""Folhas de efeito quadro a quadro (tons de cinza; o jogo pinta com a cor de cada especialização).
Simulações 2D (fogo, fumaça, água, energia) e modelos 3D (dragão, fênix, punho, caveira…). Arte original.
uso: python3 fxsheets.py  → /tmp/fx/<nome>.png, assets/fx/efeitos.webp e js/data/fxatlas.js"""
import sys, os, math, json, numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
import skicons as K
from skicons import Scene, v, nrm, R, PM, rot_x, rot_y, rot_z, look_axis, C, S, pi, _pc, flame, crystal, rock, kite, fist, skull, dragon, wolf_head, ghost, lotus, sword, hammer, bone, tree, L1, L2
RG = np.random.default_rng(5); NT = [RG.random((64, 64)).astype(np.float32) for _ in range(12)]
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def noise(x, y, z, o=3):   # ruído suave em 3 eixos (z = tempo)
    r = 0; amp = .55; tot = 0
    for i in range(o):
        zi = z * (1 + i * .6); a = int(math.floor(zi)) % 12; f = zi - math.floor(zi); f = f * f * (3 - 2 * f)
        mx = ((x * 2 ** i + i * 7.3) % 64).astype(np.float32); my = ((y * 2 ** i + i * 3.1) % 64).astype(np.float32)
        q = [cv2.remap(NT[k % 12], mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP) for k in (a, a + 1)]; r = r + (q[0] * (1 - f) + q[1] * f) * amp; tot += amp; amp *= .5
    return r / tot
def grid(w, h, s=2): y, x = np.mgrid[0:h * s, 0:w * s].astype(np.float32); return (x + .5) / s - w / 2, (y + .5) / s
def fin(val, al, s=2, lev=11):   # junta, reduz e deixa em tons chapados
    val = np.clip(val, 0, 1) * (al > .5); a = cv2.resize((al > .5).astype(np.float32), None, fx=1 / s, fy=1 / s, interpolation=cv2.INTER_AREA); q = cv2.resize(val.astype(np.float32), None, fx=1 / s, fy=1 / s, interpolation=cv2.INTER_AREA) / np.maximum(a, .01)
    o = np.zeros((*a.shape, 2), np.uint8); m = a >= .5; o[..., 0] = np.round(np.clip(q, 0, 1) * (lev - 1)) / (lev - 1) * 255 * m; o[..., 1] = 255 * m
    e = m & ~(np.pad(m, 1)[:-2, 1:-1] & np.pad(m, 1)[2:, 1:-1] & np.pad(m, 1)[1:-1, :-2] & np.pad(m, 1)[1:-1, 2:]); o[..., 0][e] = np.minimum(o[..., 0][e], 60 + o[..., 0][e] // 4); return o
# ---------------------------------------------------------------- 2D
def explosao(f, n, w=104, h=96):
    x, y = grid(w, h); t = .1 + .9 * f / (n - 1); cy = h * .62 - t * 10; r = np.hypot(x, (y - cy) * 1.06); a = np.arctan2(y - cy, x); Rr = 8 + 40 * (1 - (1 - t) ** 2.6)
    nz = noise(x / 13 + 20, y / 13 + 20 - t * 2, t * 3, 4); nd = noise(C(0) * np.cos(a) * 3.2 + 9, np.sin(a) * 3.2 + 9, t * 2, 3); d = Rr * (.66 + .62 * nd) - r; hole = sm(.35, 1, t) * 1.35
    dens = d / 14 + (nz - .5) * 1.7 - hole * sm(0, 1, 1 - r / Rr) * 1.1 - hole * (nz < .55) * .5; heat = np.clip(d / Rr * 1.35 + (nz - .5) * 1.1 + .55 - t * .95, 0, 1); return fin(.06 + heat, dens)
def chama(f, n, w=48, h=72):   # chama em laço
    x, y = grid(w, h); t = f / n; u = 1 - y / h; ph = t * 2 * pi; nzs = sum(noise(x / 9 + k * 11, y / 11 + (t + k) * 64 / 11 * 0 + 30 + ((t + k) % 1) * 9, 3 + k, 3) * wt for k, wt in ((0, 1),)); nz2 = noise(x / 9 + 11, y / 11 + 30 + ((t + .5) % 1) * 9, 4, 3); m = abs(t * 2 - 1); nz = nzs * (1 - m) + nz2 * m
    sway = np.sin(u * 4 - ph) * 5 * u + (nz - .5) * 16 * u; wd = 17 * np.clip(1 - u * 1.02, 0, 1) ** .62 * (.4 + 1.1 * np.clip(u * 3.4, 0, .56)) * np.clip(u * 16, 0, 1) ** .5; d = 1 - np.abs(x + sway) / np.maximum(wd, .1); d = d + (nz - .5) * 1.1 * u; heat = np.clip(d * 1.0 + .15 - u * .55 + .15, 0, 1); return fin(.1 + heat, (d > .04) & (u > .02))
def impacto(f, n, w=88, h=88):
    x, y = grid(w, h); y = y - h / 2; t = f / (n - 1) * .8; r = np.hypot(x, y); a = np.arctan2(y, x); sp = np.zeros_like(r); g = np.random.default_rng(3)
    for i in range(15): q = i / 15 * 2 * pi + g.uniform(-.14, .14); Ln = g.uniform(.6, 1.05) * 42; da = np.abs((a - q + pi) % (2 * pi) - pi); r0 = Ln * sm(.12, 1, t) * .95; r1 = Ln * (1 - (1 - min(1, t * 2.4 + .3)) ** 2); wd = 5.6 * (1 - t * .75) * (1 - np.clip((r - r0) / max(1, r1 - r0), 0, 1)) ** .7; k = (r * da < wd) & (da < 1) & (r > r0) & (r < r1); sp = np.maximum(sp, k * (1 - r * da / np.maximum(wd, .1)) * .75 + k * .35)
    core = np.clip(1 - r / max(.5, 19 * (1 - t) ** .8), 0, 1); rr = 40 * (1 - (1 - t) ** 3); ring = np.clip(1 - np.abs(r - rr) / (4.4 * (1 - t) + .3), 0, 1) * 0; g2 = np.random.default_rng(7); va = np.maximum(sp, core * 1.6)
    for i in range(16): q = g2.uniform(0, 2 * pi); d = g2.uniform(.4, 1) * 42 * (1 - (1 - t) ** 2.2); va = np.maximum(va, (np.hypot(x - C(q) * d, y - S(q) * d) < g2.uniform(1, 2.6) * (1 - t * .7)) * .8); return fin(.12 + va, va > .06)
def fumaca(f, n, w=80, h=72):
    x, y = grid(w, h); t = f / (n - 1); d = -9e9 * np.ones_like(x); g = np.random.default_rng(8); lit = np.zeros_like(x)
    for i in range(11):
        a = g.uniform(0, 2 * pi); q = g.uniform(4, 25) * (.35 + .75 * t); px = C(a) * q; py = h * .72 + S(a) * q * .42 - t * g.uniform(8, 30); rr = g.uniform(7, 13) * (.6 + .8 * min(1, t * 3)) * (1 - max(0, t - .35) / .65 * 1.02); e = rr - np.hypot(x - px, y - py) + (noise(x / 6 + i, y / 6, t * 2 + i, 2) - .5) * 9; l = np.clip(.5 + ((px - x) * .5 + (py - y) * .8) / max(1, rr) * .42, 0, 1); lit = np.where(e > d, l, lit); d = np.maximum(d, e)
    return fin(.12 + lit * .75, d > 0)
def agua(f, n, w=104, h=88):
    x, y = grid(w, h); t = f / (n - 1); g = np.random.default_rng(12); va = np.zeros_like(x); al = np.zeros_like(x); by = h * .82
    for i in range(34):
        a = g.uniform(0, 2 * pi); vv = g.uniform(.4, 1); vx = C(a) * 40 * vv; up = g.uniform(50, 128) * (.7 + .3 * vv); r0 = g.uniform(3, 8.4)
        for k in range(5): T = max(0, t - k * .035); px = vx * T; py = by + S(a) * 14 * vv * T - up * T + 118 * T * T; rr = r0 * (1 - k * .16) * (1 - t * .62) ; e = np.clip(1 - np.hypot(x - px, (y - py)) / max(.1, rr), 0, 1); al = np.maximum(al, e > 0); va = np.maximum(va, (e ** .6) * .7 + (e > 0) * .25 + (e > .55) * .3)
    rr = 44 * (1 - (1 - t) ** 2.4); q = np.hypot(x, (y - by) * 2.4); ring = np.clip(1 - np.abs(q - rr) / (7 * (1 - t) + .2), 0, 1); al = np.maximum(al, ring > .1); va = np.maximum(va, ring); return fin(.08 + va, al)
def vortice(f, n, w=112, h=136):   # tornado em laço
    x, y = grid(w, h); t = f / n; u = np.clip(1 - y / (h - 6), 0, 1); ph = t * 2 * pi; cx = np.sin(u * 5 + ph) * 5 * u + np.sin(u * 2.4 - ph) * 3; hw = 8 + 40 * u ** 1.35; q = (x - cx) / hw; z = np.sqrt(np.clip(1 - q * q, 0, 1)); th = np.arctan2(q, z)
    band = np.sin(th * 2 + u * 34 - ph * 2) * .5 + .5; nz = noise((th * 3 - t * 0) + 30, u * 14 + 10, 2, 3); al = (np.abs(q) < 1 - (nz - .5) * .3) & (u > .01) & (u < .97) & ((band > .22) | (np.abs(q) < .72)); va = .16 + band * .55 * (.5 + z * .5) + z * .12 + (band > .88) * .3
    deb = np.zeros_like(x); g = np.random.default_rng(2)
    for i in range(14): uu = g.uniform(.05, .95); a = g.uniform(0, 2 * pi) + ph; r = 8 + 40 * uu ** 1.35 + 5; px = C(a) * r; py = (1 - uu) * (h - 6) + S(a) * r * .22; deb = np.maximum(deb, np.hypot(x - px, y - py) < g.uniform(1.4, 3))
    return fin(np.where(deb > 0, .75, va), al | (deb > 0))
def corte(f, n, w=120, h=120):   # arco de energia, varre da esquerda para a direita
    x, y = grid(w, h); y = y - h / 2; t = f / (n - 1); r = np.hypot(x, y); a = (np.arctan2(y, x) + pi) / (2 * pi); a = (a - .0) % 1; head = min(1, .12 + t * 1.7) * .72; tail = max(0, (t - .32) / .68) ** .9 * .72; u = np.clip((a - .02 - tail) / max(.01, head - tail), 0, 1); on = (a > .02 + tail) & (a < .02 + head); th = 27 * np.sin(u ** 1.3 * pi) ** .8 * (1 - t * .55); nz = noise(a * 60, r / 5, t * 2, 3); d = (54 - r) / np.maximum(th, .1); al = on & (d > 0) & (d < 1 - (nz - .35) * .55); va = np.clip(1.15 - d * 1.1 + (nz - .5) * .7, 0, 1); return fin(.1 + va, al)
def aura(f, n, w=72, h=96):   # energia subindo em volta do corpo (laço)
    x, y = grid(w, h); t = f / n; va = np.zeros_like(x); g = np.random.default_rng(6)
    for i in range(24):
        o = g.uniform(0, 1); p = (t + o) % 1; px = g.uniform(-29, 29); hh = g.uniform(26, 58) * S(p * pi) ; py = h - 8 - p * (h - 34) + (px / 29) ** 2 * -4; wd = g.uniform(2.6, 6.4); k = np.clip((py + hh * .3 - y) / max(1, hh), 0, 1); on = (y < py + hh * .3) & (y > py - hh * .7); e = np.clip(1 - np.abs(x - px - np.sin(y / 8 + o * 9) * 1.6) / (wd * S(p * pi) * np.clip(np.sin(np.clip(k, 0, 1) * pi), 0, 1) ** .7 + .01), 0, 1) * on; va = np.maximum(va, e)
    return fin(.3 + va * .9, va > .05)
def raio(f, n, w=80, h=176):
    x, y = grid(w, h); t = f / (n - 1); g = np.random.default_rng(30 + f); im = np.zeros(x.shape, np.float32); s = 2; ey = h - 14
    def zz(x0, y0, x1, y1, wd, dep):
        m = max(4, int(abs(y1 - y0) / 11)); P = [(x0 + (x1 - x0) * i / m + (0 if i in (0, m) else g.uniform(-8, 8)), y0 + (y1 - y0) * i / m) for i in range(m + 1)]
        for a, b in zip(P, P[1:]): cv2.line(im, (int((a[0] + w / 2) * s), int(a[1] * s)), (int((b[0] + w / 2) * s), int(b[1] * s)), 1., max(1, int(wd * s)), cv2.LINE_AA)
        if dep:
            for i in range(2, m - 1):
                if g.random() < .38: q = P[i]; zz(q[0], q[1], q[0] + g.uniform(-26, 26), q[1] + g.uniform(16, 44), wd * .5, 0)
    k = 1 - max(0, t - .35) / .65; zz(g.uniform(-14, 14), 0, 0, ey, 4.6 * k + .6, 1); d = cv2.distanceTransform((im > .4).astype(np.uint8), cv2.DIST_L2, 3) / s; out = cv2.distanceTransform((im <= .4).astype(np.uint8), cv2.DIST_L2, 3) / s
    va = np.where(im > .4, .55 + np.clip(d / 1.4, 0, 1) * .5, np.clip(1 - out / 3, 0, 1) * .42); al = out < 2.6 * k; r = np.hypot(x, (y - ey) * 2.2); b = np.clip(1 - r / (30 * (1 - (1 - t) ** 2) + 6), 0, 1); rg = np.clip(1 - np.abs(r - 34 * t) / 5, 0, 1) * (1 - t); return fin(np.maximum(va, np.maximum(b * 1.4 * (1 - t), rg)), al | (b * (1 - t) > .12) | (rg > .2))
def gosma(f, n, w=112, h=88):
    x, y = grid(w, h); t = f / (n - 1); g = np.random.default_rng(17); fld = np.zeros_like(x); by = h * .8; lit = np.zeros_like(x)
    for i in range(18):
        a = g.uniform(0, 2 * pi); vv = g.uniform(.2, 1); up = g.uniform(20, 92); T = t; px = C(a) * 44 * vv * (1 - (1 - T) ** 2); py = by + S(a) * 12 * vv - max(0, up * T - 100 * T * T); rr = g.uniform(6, 13) * (1 - .75 * t ** 1.6) * (.34 + .66 * min(1, t * 2.6)); d2 = ((x - px) ** 2 + ((y - py) * (1 + .5 * t)) ** 2) / (rr * rr); fld += 1 / (d2 + .05); lit += np.clip((px - x) * .5 + (py - y) * .8, -9, 9) / (d2 + .3)
    al = fld > 1.25 + 2.2 * max(0, .5 - t); va = .34 + np.clip(lit / 26, -.25, .6) + np.clip(fld - 5, 0, 5) * .02; return fin(va, al)
def sangue(f, n, w=112, h=96):
    x, y = grid(w, h); y0 = h * .5; t = f / (n - 1); g = np.random.default_rng(23); al = np.zeros_like(x); va = np.zeros_like(x)
    for i in range(46):
        a = g.uniform(0, 2 * pi); vv = g.uniform(.25, 1); r0 = g.uniform(2, 7); D = 52 * vv * (1 - (1 - t) ** 2.4)
        for k in range(5): q = max(0, D - k * 4 * (1 - t)); px = C(a) * q; py = y0 + S(a) * q * .8 + 34 * t * t; rr = r0 * (1 - k * .15) * (1 - t * .7); e = np.clip(1 - np.hypot(x - px, y - py) / max(.1, rr), 0, 1); al = np.maximum(al, e > 0); va = np.maximum(va, (e > 0) * .22 + e * .42 + (np.hypot(x - px + rr * .35, y - py + rr * .35) < rr * .3) * .5)
    return fin(va, al)
def coluna(f, n, w=72, h=192):   # pilar de luz/fogo
    x, y = grid(w, h); t = f / (n - 1); u = 1 - y / h; k = min(1, t * 5) * (1 - max(0, t - .5) / .5) ** .8; nz = noise(x / 7 + 9, y / 16 + t * 22 + 9, t * 4, 3); wd = (17 + 6 * np.sin(u * 9 + t * 30) * .5) * k + (nz - .5) * 12 * k; d = 1 - np.abs(x) / np.maximum(wd, .1); b = np.clip(1 - np.hypot(x, (y - h + 10) * 2.3) / (34 * k + .1), 0, 1); va = np.maximum(d * 1.15 + (nz - .5) * .7, b * 1.3); return fin(.14 + va, ((d > .02) & (y < h - 8)) | (b > .05))
def orbe(f, n, w=48, h=48):
    x, y = grid(w, h); y = y - h / 2; t = f / n; r = np.hypot(x, y); a = np.arctan2(y, x); z = np.sqrt(np.clip(1 - (r / 14) ** 2, 0, 1)); sw = np.sin(a * 3 + r * .55 - t * 2 * pi * 1) * .5 + .5; body = r < 14; rays = 14 + 6 * (np.sin(a * 6 + t * 2 * pi) * .5 + .5) * (.5 + .5 * np.sin(a * 2 - t * 2 * pi)); va = np.where(body, .3 + sw * .35 + z ** 2 * .5, np.clip(1 - (r - 14) / 6, 0, 1) * .5); return fin(va, r < rays)
def meteoro(f, n, w=88, h=48):   # bola de fogo com cauda (voa para a direita)
    x, y = grid(w, h); y = y - h / 2; t = f / n; u = (x + w / 2) / w; hx = 24; nz = [noise(x / 9 + ((t + k) % 1) * 9 + 12, y / 6 + 9, 2 + k, 3) for k in (0, .5)]; m = abs(t * 2 - 1); q = nz[0] * (1 - m) + nz[1] * m; r = np.hypot(x - hx, y); tw = 13 * np.clip((x + 44) / 68, 0, 1) ** .75; d = 1 - np.abs(y + (q - .5) * 13 * np.clip((hx - x) / 40, 0, 1)) / np.maximum(tw, .1); al = ((x < hx) & (d > .06 + (q - .5) * .8 * np.clip((hx - x) / 50, 0, 1)) & (x > -43)) | (r < 13); va = np.where(r < 13, .55 + .55 * np.clip(1 - r / 11, 0, 1), np.clip(d * .8 * (.25 + u * .8) + (q - .4) * .5, .1, .95)); return fin(va, al)
def lanca(f, n, w=88, h=32):   # projétil de energia fino
    x, y = grid(w, h); y = y - h / 2; t = f / n; q = noise(x / 8 + t * 0 + 5, y / 4 + 5 + f * 3, f, 2); u = (x + 44) / 88; wd = 9 * np.clip(u, 0, 1) ** 1.2 * np.clip((1 - u) * 5.5, 0, 1) ** .8; d = 1 - np.abs(y + (q - .5) * 5 * (1 - u)) / np.maximum(wd, .1); return fin(.12 + d * 1.1 + (q - .5) * .3, d > .05)
def portal(f, n, w=112, h=80):   # círculo de invocação girando no chão
    x, y = grid(w, h); y = (y - h / 2) * 1.9; t = f / n; r = np.hypot(x, y); a = np.arctan2(y, x); ph = t * 2 * pi; arms = np.sin(a * 5 + r * .22 - ph * 1) * .5 + .5; k = np.clip(1 - r / 52, 0, 1); al = (r < 52) & (arms > .28 + k * .3 - (r > 45) * .5); va = np.clip(arms * .7 * (1 - r / 80) + (np.abs(r - 47) < 2.6) * .7 + np.clip(1 - r / 15, 0, 1), 0, 1); return fin(.12 + va, al | (np.abs(r - 47) < 4) | (r < 12))
def cupula(f, n, w=80, h=88):   # escudo: bolha com placas hexagonais
    x, y = grid(w, h); y = y - h / 2; t = f / n; r = np.hypot(x, y * .93); Rr = 37; z = np.sqrt(np.clip(1 - (r / Rr) ** 2, 0, 1)); th = np.arctan2(x / Rr, z + 1e-3) * 3.4; la = np.arcsin(np.clip(y * .93 / Rr, -1, 1)) * 3.4
    qx = th; qy = la; s3 = math.sqrt(3); gx = qx; gy = qy; a1x = (gx % 1) - .5; a1y = (gy % s3) - s3 / 2; b1x = ((gx - .5) % 1) - .5; b1y = ((gy - s3 / 2) % s3) - s3 / 2; usea = a1x ** 2 + a1y ** 2 < b1x ** 2 + b1y ** 2; hx_ = np.abs(np.where(usea, a1x, b1x)); hy = np.abs(np.where(usea, a1y, b1y)); e = np.maximum(hx_, hx_ * .5 + hy * s3 / 2); edge = e > .44; sw = np.clip(1 - np.abs(((x + y) / 60 - t * 2 + 1.0) % 2 - 1) * 5, 0, 1); rim = r > Rr - 2.6; hl = (np.hypot(x + 14, y + 17) < 7) & (np.hypot(x + 11, y + 13) > 6); al = (r < Rr) & (rim | edge | hl); return fin(np.where(rim, .72, .42) + sw * .45 + hl * .6, al)
# ---------------------------------------------------------------- 3D
def r3(build, w, h, s=1.0, el=30, oy=None, spin=None, lev=10):
    sc = Scene(); sc.reto = 1; build(sc); sc.transform(PM); k = s * 3; oy = h * .5 if oy is None else oy; buf, names = sc.render(w * 3, h * 3, k, w / 2 / s, oy / s, 30.0); hit = buf[..., 0] >= 0; n = buf[..., 2:5] @ PM; d = np.clip((n * L1).sum(-1), 0, 1); nv = np.clip(n[..., 2], 0, 1); rim = (1 - nv) ** 2.4 * np.clip((n * L2).sum(-1) + .7, 0, 1); val = .12 + .5 * d + .16 * np.clip((n * L1).sum(-1) * .5 + .5, 0, 1) + rim * .4 + np.clip((n * nrm(L1 + v(0, 0, 1))).sum(-1), 0, 1) ** 22 * .45
    for gi, nm in enumerate(names):
        m = buf[..., 0] == gi; key = nm.split('.')[0]
        if key[0] == 'g': val = np.where(m, .82 + .25 * nv, val)
        elif key in ('dark', 'black'): val = np.where(m, val * .22, val)
        elif key in ('bone', 'white', 'silver'): val = np.where(m, val * .8 + .24, val)
        elif key == 'p2': val = np.where(m, val * .9 + .14, val)
        elif key == 'p0': val = np.where(m, val * .7, val)
    dep = np.where(hit, buf[..., 1], 400.).astype(np.float32); dn = cv2.erode(dep, np.ones((7, 7))); val = val * (1 - .55 * np.clip((dep - dn - 1.2) / 5, 0, 1) * hit); return fin(val, hit.astype(np.float32), 3, lev)
def dragao(f, n):   # voa para a direita, batendo asas e soltando fogo
    ph = f / n * 2 * pi; b = S(ph) * 2.2
    def B(sc):
        g = 'p1'; o = v(-4, b, 0); P = [v(-52 + i * 5.4, 6 * S(i * .55 - ph) * (1 - i / 11) + (i > 7) * (i - 7) * 1.2, 0) + o for i in range(10)]
        for i in range(9): sc.cone(g, P[i], P[i + 1], 1.0 + i * .95, 1.0 + (i + 1) * .95, k=1.5); _pc(sc, 'p2', P[i] + v(0, 1 + i * .8, 0), P[i] + v(-3, 5.4 + i * .9, 0), 1.5, .1)
        sc.ell(g, o + v(3, 2, 0), (14, 8.6, 8), M=rot_z(R(8)), k=3); sc.ell('p2.b', o + v(4, -2.6, 1), (11, 5.4, 6), M=rot_z(R(8)), k=1)
        N = [o + v(13, 5, 0), o + v(20, 10, 0), o + v(26, 12.6, 0)]; [sc.cone(g, N[i], N[i + 1], 6.4 - i * 1.2, 5.4 - i * .8, k=2) for i in range(2)]; dragon(sc, tuple(o + v(33, 13.6, 0)), .98, g, 'g_yellow')
        for z in (-1, 1):
            up = S(ph + .0) * 38 + 14; A = o + v(5, 7, z * 5); e1 = A + v(-3, S(R(up)) * 20 + 3, z * (C(R(up)) * 17)); T = [e1 + v(-18 - k * 5 + 12, S(R(up * .8 - k * 16 + 8)) * (30 - k * 4), z * (6 + 10 * C(R(up)))) for k in range(4)]; sc.cone(g, A, e1, 2.8, 1.9, k=.5); _pc(sc, 'bone', e1, e1 + v(3, 5, 0), 1.2, .1)
            for q in T: sc.cone(g, e1, q, 1.5, .45, k=.4)
            pts = [A + v(-9, -1, 0)] + T[::-1]
            for a, c in zip([*T, A + v(-10, -1, 0)], [*T[1:], A + v(-10, -1, 0)]):
                for m in np.linspace(.12, 1, 11):
                    p1 = e1 + (a - e1) * m; p2 = e1 + (c - e1) * m; mid = (p1 + p2) / 2 + (e1 - (p1 + p2) / 2) * .1 * m; sc.cone('p2.m', p1, mid, .95, .95); sc.cone('p2.m', mid, p2, .95, .95)
        for z in (-1, 1): sc.cone(g, o + v(9, -4, z * 5), o + v(13, -11, z * 5.4), 2.6, 1.8, k=1); sc.cone(g, o + v(-6, -4, z * 5), o + v(-10, -11, z * 5.4), 3, 1.8, k=1); [_pc(sc, 'bone', o + v(x, -11, z * 5.4), o + v(x + q, -14.4, z * 5.4), .9, .05) for x in (13, -10) for q in (-1.6, .6, 2.6)]
    return r3(B, 160, 144, 1.36, oy=84)
def fenix(f, n):
    ph = f / n * 2 * pi; b = S(ph) * 2.4
    def B(sc):
        o = v(2, b, 0); sc.ell('p1', o, (10, 6.4, 6), M=rot_z(R(12)), k=2); sc.cone('p1', o + v(7, 3, 0), o + v(15, 9, 0), 4.6, 3.2, k=2); sc.sphere('p1', o + v(17, 10, 0), 4.2, k=1); _pc(sc, 'bone', o + v(20, 10, 0), o + v(27, 8, 0), 2.2, .1); [sc.sphere('g_white', o + v(18.4, 11.4, z * 3.4), 1) for z in (-1, 1)]; [flame(sc, 'g2', o + v(15 - i * 2, 13, 0), o + v(8 - i * 5, 22 + S(ph + i) * 2, 0), 1.8) for i in range(3)]
        for i in range(5): a = R(192 + (i - 2) * 13 + S(ph + i) * 5); d = v(C(a), S(a), (i - 2) * .12); [sc.cone('g2' if i % 2 else 'p2', o + v(-7, 0, 0) + d * (j * 6), o + v(-7, 0, 0) + d * (j * 6 + 6) + v(0, S(ph * 1 + j * .9 + i) * 1.8, 0), 2.6 - j * .34, 2.3 - j * .34, k=.5) for j in range(6)]
        for z in (-1, 1):
            up = S(ph) * 42 + 12; A = o + v(2, 4, z * 4)
            for i in range(8): a = up - 10 + i * 7; Ln = 36 - abs(i - 2) * 2.6; d = nrm(v(-.18 - i * .13, S(R(a - i * 7)), z * C(R(a - i * 7)) * .62)); sc.cone('p1' if i % 2 else 'p2', A, A + d * Ln * .6, 2.4, 2.2, k=.4); flame(sc, 'g2', A + d * Ln * .5, A + d * Ln, 2.3)
    return r3(B, 136, 136, 1.55, oy=74)
def punho(f, n):   # cai de cima e esmaga
    q = [0, 0, 0, 1, 2, 1.2][min(f, 5)]
    def B(sc):
        c = v(0, 0, 0); g = 'p1'; sc.box(g, c, (17 + q, 13 - q, 13), rr=5.4, k=1); sc.cone(g, c + v(0, 10, -1), c + v(0, 48, -3), 10.6, 11.6, k=2)
        for i in range(4): sc.box(g + '.f', c + v(-12.6 + i * 8.4, -5 + q, 8), (4 + q * .15, 7.4, 5.6), rr=3.4); sc.sphere('p2', c + v(-12.6 + i * 8.4, -9.4 + q, 12), 1.8)
        sc.cone(g + '.t', c + v(-16, 5, 5), c + v(0, 4, 14.6), 4.6, 4); [sc.torus('g2', c + v(0, 18 + i * 9, -1.6), 11.6, 1.5) for i in range(3)]
    return r3(B, 72, 104, 1.0, oy=78)
def caveira(f, n):   # abre a boca e grita
    k = [0, .3, .7, 1, 1, .8, .9, 1][f % 8]
    def B(sc):
        g = 'bone'; sc.ell(g, v(0, 6, 0), (18, 17, 16), k=3); sc.ell(g, v(0, -5, 4), (12, 7, 9.6), k=3); [sc.ell(g, v(x * 12, -1, 7), (5, 3.4, 5), k=1.5) for x in (-1, 1)]
        for x in (-1, 1): sc.ell('black', v(x * 7.2, 3.4, 13), (5.2, 5.4, 4)); sc.sphere('g3', v(x * 7.2, 3.2, 16.2), 1.8 + k * .9); sc.cone('p2', v(x * 3, 9.6, 14.6), v(x * 13, 12.6, 9), 1.9, 1.4)
        sc.ell('black', v(0, -3.4, 14.4), (2.2, 3.2, 2)); J = -10 - k * 9; sc.ell(g + '.j', v(0, J - 5, 4), (10.4, 5, 8.6), k=1); [sc.cone(g + '.j', v(x * 10.6, -4, 0), v(x * 9.6, J - 4, 2), 2.6, 2.6, k=1) for x in (-1, 1)]; sc.ell('black', v(0, (J - 10) / 2 - 1, 3), (8.4, abs(J + 10) / 2 + 3, 5))
        for i in range(6): x = -7 + i * 2.8; sc.box('white', v(x, -11, 11.6 - abs(x) * .32), (1.15, 1.9, 1), rr=.4); sc.box('white', v(x * .9, J - 1.4, 10.8 - abs(x) * .32), (1.05, 1.8, 1), rr=.4)
        [flame(sc, 'g2', v(x, 14, -8), v(x * 1.35, 30 + S(f * .8 + x) * 4, -10), 5) for x in (-13, -5, 4, 12)]
    return r3(B, 80, 96, 1.0, oy=50)
def martelo(f, n):
    def B(sc): hammer(sc, (0, 0, 0), 1.9, 'p1', 'p2', 0, 'dark'); sc.transform(rot_y(R(f * 360 / n / 2)) @ rot_z(pi)); [flame(sc, 'g2', v(x, 8, 0), v(x * 1.1, 26 + S(f + x) * 3, 0), 5) for x in (-11, 0, 11)]
    return r3(B, 96, 112, 1.6, oy=80)
def espada(f, n):   # espada gigante apontando para baixo, girando no eixo
    def B(sc):
        sc.box('silver', v(0, -18, 0), (6.4, 24, 1.5), rr=.8, M=rot_y(R(20))); _pc(sc, 'silver', v(0, -41, 0), v(0, -54, 0), 5.8, .1); sc.box('g3', v(0, -18, 1.5), (1.3, 22, .8), rr=.4, M=rot_y(R(20))); sc.box('p1', v(0, 8, 0), (17, 2.8, 3), rr=1.4); [_pc(sc, 'p2', v(x * 15, 8, 0), v(x * 21, 1, 0), 3, .2) for x in (-1, 1)]; sc.cone('dark', v(0, 10, 0), v(0, 24, 0), 2.4, 2.2); sc.sphere('g2', v(0, 27, 0), 4); sc.sphere('g2', v(0, 8, 3), 2.8); sc.transform(rot_y(R(f * 180 / n - 40)))
    return r3(B, 56, 112, 1.0, oy=44)
def lobo(f, n):   # lobo de energia correndo para a direita
    ph = f / n * 2 * pi
    def B(sc):
        o = v(0, abs(S(ph)) * 3, 0); g = 'p1'; sc.ell(g, o + v(-3, 2, 0), (15, 6.4, 5.6), k=3); sc.ell(g, o + v(9, 4, 0), (8, 7.4, 6.4), k=3); sc.cone(g, o + v(12, 7, 0), o + v(19, 12, 0), 5, 4.4, k=2); sc.ell(g, o + v(21, 12.6, 0), (6, 5, 4.8), k=1.5); sc.cone(g, o + v(24, 11.6, 0), o + v(31, 9.4, 0), 3.2, 1.9, k=1); sc.sphere('black', o + v(32.4, 10, 0), 1.3); sc.cone(g, o + v(23, 8.4, 0), o + v(29, 5.6 - abs(C(ph)) * 1.5, 0), 2, 1.2, k=.6)
        for z in (-1, 1): _pc(sc, g, o + v(18, 16, z * 2.6), o + v(15.6, 23, z * 3.4), 2.2, .1); sc.ell('g3', o + v(24, 14, z * 3.6), (1.5, .8, .7)); [_pc(sc, 'white', o + v(26 + i * 2, 8.6, z * 1.5), o + v(26.4 + i * 2, 6.2, z * 1.5), .7, .05) for i in range(2)]
        for x, s_, z in ((10, 0, 3), (10, .9, -3), (-12, pi, 3.4), (-12, pi + .9, -3.4)): a = S(ph + s_) * 46; k1 = o + v(x, -1, z) + v(S(R(a)) * 9, -C(R(a)) * 8, 0); sc.cone(g, o + v(x, 0, z), k1, 3.4, 2.2, k=1); b = a + (-34 if x < 0 else 24) * (1 - S(ph + s_)); sc.cone(g, k1, k1 + v(S(R(b)) * 8, -C(R(b)) * 8, 0), 2, 1.4, k=.6)
        [flame(sc, 'g2', o + v(-15 + i * 6.4, 5 + i * .7, 0), o + v(-26 + i * 6, 13 + i * 1.4 + S(ph + i) * 3, 0), 3.2) for i in range(6)]; [flame(sc, 'g2', o + v(-16, 3, 0), o + v(-34, 6 + q * 5 + S(ph) * 3, 0), 3.4) for q in (-1, 0, 1)]
    return r3(B, 112, 80, 1.25, oy=48)
def lotus_(f, n):
    k = min(1, (f + 1) / (n - 2))
    def B(sc):
        for z, m, L, w, tilt, g in ((0, 11, 34, 7, 74, 'p1'), (0, 9, 30, 7, 50, 'p2'), (0, 7, 24, 6.4, 28, 'g2')):
            for i in range(m): a = i * 2 * pi / m + tilt; t2 = R(8 + (tilt - 8) * k); d = v(C(a) * S(t2), C(t2), S(a) * S(t2)); up = nrm(np.cross(np.cross(d, v(0, 1, 0)), d)) if abs(d[1]) < .99 else v(1, 0, 0); X = np.cross(d, up); M = np.stack([nrm(X), d, up], 1); sc.ell(g + '.%d' % (i % 2), v(0, -12, 0) + d * L * .52, (w, L * .5, 1.7), M=M)
        sc.sphere('g3', v(0, -4, 0), 4 + 3 * k)
    return r3(B, 120, 88, 1.4, oy=52)
def mao(f, n):   # mão de ossos que brota do chão e fecha
    k = min(1, (f + 1) / 4); c = 0 if f < 5 else (f - 4) / (n - 5)
    def B(sc):
        dy = -46 * (1 - k); g = 'bone'; sc.cone(g, v(-3, -34 + dy, 0), v(-3, -16 + dy, 0), 3, 2.8); sc.cone(g, v(3, -34 + dy, 0), v(3, -16 + dy, 0), 2.6, 2.6); sc.box(g, v(0, -8 + dy, 0), (12.6, 9, 4), rr=3, k=2)
        for i in range(4):
            x = -10 + i * 6.7; b = v(x, 0 + dy, 0); L = 12 - abs(i - 1.4) * 1.4; a = 8 + c * 62; d1 = rot_z(R(-x * 1.1)) @ v(0, C(R(a * .5)), S(R(a * .5))); m = b + d1 * L; d2 = rot_z(R(-x * .7)) @ v(0, C(R(a * 1.3 + 12)), S(R(a * 1.3 + 12))); e = m + d2 * L * .85; sc.cone(g, b, m, 2.4, 2); sc.sphere(g, m, 2.9); sc.cone(g, m, e, 2, 1.6); _pc(sc, 'p2', e, e + d2 * 7, 1.7, .1)
        b = v(12, -12 + dy, 1); m = b + v(9, 6, 3); e = m + v(-1 - c * 6, 8, 6 + c * 3); sc.cone(g, b, m, 2.5, 2.1); sc.sphere(g, m, 2.8); sc.cone(g, m, e, 2, 1.5); sc.sphere('g3', v(0, -8 + dy, 4.4), 3.6); sc.box('p0', v(0, -60, 0), (60, 22, 60), sub=1) if 0 else None
    return r3(B, 80, 104, 1.0, oy=60)
def arvore(f, n):
    k = 1 - (1 - min(1, (f + 1) / (n - 2))) ** 2
    def B(sc):
        T_ = 34 * k; sc.cone('p0', v(0, -40, 0), v(0, -40 + T_, 0), 8 * k + 1, 5 * k + .6, k=1.5)
        for i in range(6): a = i * 1.05; sc.cone('p0', v(0, -36, 0), v(C(a) * 21 * k, -41, S(a) * 17 * k), 4 * k + .4, 1.2, k=2)
        if k > .35:
            q = (k - .35) / .65; g = np.random.default_rng(4)
            for i, (x, y, z, r) in enumerate(((0, 14, 0, 16), (-16, 4, 2, 12), (16, 4, 2, 12), (-9, 22, -3, 11), (10, 23, -3, 11), (0, 4, 10, 12))): sc.sphere('p1' if i % 2 else 'p2', v(x * q, -40 + T_ + y * q, z * q), r * q, k=1); [sc.sphere('p1' if i % 2 else 'p2', v(x, y, z) * q + v(0, -40 + T_, 0) + nrm(g.normal(size=3)) * r * q * .85, r * q * .34, k=1) for _ in range(7)]
            [sc.ell('g3', v(x * 3.4, -26, 6.6), (1.8, 2.6, 1)) for x in (-1, 1)]; sc.ell('g3', v(0, -32, 7), (2.4, 1.4, 1))
    return r3(B, 112, 120, 1.0, oy=66)
def esfera(f, n):   # lua / cometa girando
    def B(sc):
        sc.sphere('p1', v(0, 0, 0), 20); g = np.random.default_rng(9)
        for i in range(16): d = nrm(g.normal(size=3)); d = rot_y(f / n * 2 * pi) @ d; r = g.uniform(2, 6); sc.torus('p2', d * 19.4, r, 1.1, M=look_axis(d), k=.5); sc.ell('p0', d * 19.6, (r * .8, .9, r * .8), M=look_axis(d))
    return r3(B, 48, 48, 1.0, oy=24)
def gelo(f, n):
    k = 1 - (1 - min(1, (f + 1) / 4)) ** 2; br = max(0, f - 6) / (n - 7)
    def B(sc):
        g = np.random.default_rng(3)
        for i in range(15): a = i * 2.4; d = math.sqrt((i + .5) / 15); hh = (46 - d * 26) * g.uniform(.8, 1.15) * k; b = v(C(a) * d * 32, -22, S(a) * d * 26); tip = b + v(C(a) * d * 14, hh, S(a) * d * 9); of = v(C(a), .5, S(a)) * br * 20 * d + v(0, br * br * -14, 0); s_ = (1 - br * .7); crystal(sc, b + of, b + of + (tip - b) * s_, (3.4 + (1 - d) * 3) * (.4 + .6 * k) * s_, 'ice' if i % 3 else 'p2')
    return r3(B, 112, 96, 1.0, oy=60)
def pedra(f, n):
    t = f / (n - 1); k = 1 - (1 - min(1, (f + 1) / 3)) ** 2; dn = max(0, t - .55) / .45
    def B(sc):
        g = np.random.default_rng(6)
        for i in range(9): a = i * 2.4 + .4; d = math.sqrt((i + .4) / 9); hh = (36 - d * 16) * k * (1 - dn); b = v(C(a) * d * 32, -24, S(a) * d * 26); sc.box('p1' if i % 2 else 'p0', b + v(C(a) * d * hh * .18, hh * .42, S(a) * d * hh * .18), (6 - d, hh * .55 + .1, 5.4 - d), rr=1.3, M=rot_z(R(-C(a) * d * 26)) @ rot_y(a))
        for i in range(12): a = g.uniform(0, 6.3); vv = g.uniform(.4, 1); p = v(C(a) * 46 * vv * t, -22 + g.uniform(60, 120) * t - 110 * t * t, S(a) * 30 * vv * t); rock(sc, p, g.uniform(2, 4.4) * (1 - t * .5), 'p1', i)
    return r3(B, 112, 96, 1.0, oy=60)
def garra(f, n, w=112, h=112):   # quatro rasgos de garra
    x, y = grid(w, h); y = y - h / 2; t = f / (n - 1); va = np.zeros_like(x)
    for i in range(4):
        o = (i - 1.5) * 19; u = (y + 46 - abs(i - 1.5) * 4) / 92; hd = min(1.05, t * 2.6 - i * .1 + .15); tl = max(0, (t - .45) / .55); cx = o - 12 * np.sin(u * 2.4) + 10 + u * 10; wd = 6.4 * np.clip(np.sin(np.clip((u - tl) / max(.01, hd - tl), 0, 1) * pi), 0, 1) ** .7 * (1 - t * .4); e = np.clip(1 - np.abs(x - cx) / np.maximum(wd, .05), 0, 1) * (u > tl) * (u < hd); va = np.maximum(va, e)
    return fin(.18 + va * 1.15, va > .04)
def fantasma(f, n):
    ph = f / n * 2 * pi
    def B(sc): ghost(sc, (0, 4 + S(ph) * 1.5, 0), 1.35, 'p2', 'black'); [flame(sc, 'p2', v(x, -6, 0), v(x + S(ph + x) * 3, -21, 0), 4) for x in (-6, 0, 6)]; [sc.sphere('g3', v(x * 3.5, 9 + S(ph) * 1.5, 7), .9) for x in (-1, 1)]
    return r3(B, 48, 56, 1.0, oy=28)
def leao(f, n):   # cabeça de fera rugindo
    k = [0, .5, 1, 1, .9, 1, .8, .4][f % 8]
    def B(sc):
        [flame(sc, 'g2', v(C(a) * 13, S(a) * 13 + 2, -5), v(C(a) * (30 + S(f + a * 3) * 3), S(a) * (28 + C(f + a * 2) * 3) + 3, -9), 6) for a in np.linspace(-.5, pi + .5, 13)]; sc.ell('p1', v(0, 3, 0), (15, 14, 12), k=2); sc.ell('p1', v(0, -2, 8), (9, 7, 8), k=2); [sc.sphere('p1', v(x * 12, 14, -2), 5) for x in (-1, 1)]; sc.ell('black', v(0, 1.4, 16), (3, 2, 1.8)); [sc.ell('g3', v(x * 6.6, 6, 10.6), (2.8, 1.7, 1.2), M=rot_z(R(x * 16))) for x in (-1, 1)]; [sc.cone('p2', v(x * 2.6, 8, 12), v(x * 11, 12, 8), 1.8, 1.3) for x in (-1, 1)]
        J = -7 - 10 * k; sc.ell('p1.j', v(0, J - 3, 6), (8.6, 4, 7.4), k=1); [sc.cone('p1.j', v(x * 9.4, -3, 2), v(x * 8, J - 2, 4), 3, 3, k=1) for x in (-1, 1)]; sc.ell('black', v(0, (J - 7) / 2, 6.4), (7, abs(J + 7) / 2 + 2, 6)); [_pc(sc, 'white', v(x, -6, 13.4), v(x, -12, 14), 1.5, .1) for x in (-4.6, 4.6)]; [_pc(sc, 'white', v(x, J - .6, 11.4), v(x, J + 4.4, 12), 1.3, .1) for x in (-4, 4)]
    return r3(B, 88, 88, 1.0, oy=46)
def escudo(f, n):
    def B(sc): kite(sc, (0, 0, 0), 2.1, 'p1', 'p2', 'g3'); sc.transform(rot_y(S(f / n * 2 * pi) * .55))
    return r3(B, 56, 64, 1.0, oy=30)
def sol(f, n):
    def B(sc): [_pc(sc, 'g2' if i % 2 else 'p2', v(C(a) * 15, S(a) * 15, 0), v(C(a) * (32 if i % 2 else 26), S(a) * (32 if i % 2 else 26), 0), 4.4, .1) for i, a in enumerate(np.linspace(0, 2 * pi, 17)[:-1] + f / n * pi / 4)]; sc.sphere('p2', v(0, 0, 0), 17); sc.sphere('g3', v(0, 0, 8), 11)
    return r3(B, 72, 72, 1.0, oy=36)
LISTA = {'explosao': (explosao, 14), 'chama': (chama, 10), 'impacto': (impacto, 9), 'fumaca': (fumaca, 12), 'agua': (agua, 12), 'vortice': (vortice, 10), 'corte': (corte, 9), 'aura': (aura, 12), 'raio': (raio, 7), 'gosma': (gosma, 12), 'sangue': (sangue, 11), 'coluna': (coluna, 12), 'orbe': (orbe, 8), 'meteoro': (meteoro, 8), 'lanca': (lanca, 6), 'portal': (portal, 10), 'cupula': (cupula, 12), 'garra': (garra, 9),
 'dragao': (dragao, 8), 'fenix': (fenix, 8), 'punho': (punho, 6), 'caveira': (caveira, 8), 'martelo': (martelo, 6), 'espada': (espada, 6), 'lobo': (lobo, 8), 'lotus': (lotus_, 10), 'mao': (mao, 10), 'arvore': (arvore, 10), 'esfera': (esfera, 8), 'gelo': (gelo, 11), 'pedra': (pedra, 11), 'fantasma': (fantasma, 8), 'fera': (leao, 8), 'escudo': (escudo, 8), 'sol': (sol, 6)}
def job(a):
    nm, f = a; fn, n = LISTA[nm]
    try: return fn(f, n)
    except Exception as e: print('ERRO', nm, f, repr(e)); raise
if __name__ == '__main__':
    os.makedirs('/tmp/fx', exist_ok=True); names = sys.argv[1].split(',') if len(sys.argv) > 1 and sys.argv[1] != 'build' else list(LISTA); jobs = [(k, f) for k in names for f in range(LISTA[k][1])]
    with ProcessPoolExecutor(2) as ex: out = list(ex.map(job, jobs, chunksize=2))
    fr = {}
    for (k, f), im in zip(jobs, out): fr.setdefault(k, []).append(im)
    for k, L in fr.items(): Image.fromarray(np.concatenate(L, 1), 'LA').save(f'/tmp/fx/{k}.png')
    # atlas: prateleiras de 2048 px
    base = '/home/claude/aldor4/'; allp = {k: Image.open(f'/tmp/fx/{k}.png') for k in LISTA}; W = 2048; x = y = sh = 0; M = {}; rows = []
    for k in sorted(LISTA, key=lambda k: -allp[k].height):
        im = allp[k]; n = LISTA[k][1]; fw = im.width // n
        if im.width > W: raise SystemExit('largo demais: ' + k)
        if x + im.width > W: x = 0; y += sh + 1; sh = 0
        M[k] = [x, y, fw, im.height, n]; rows.append((im, x, y)); x += im.width + 1; sh = max(sh, im.height)
    A = Image.new('LA', (W, y + sh)); [A.paste(im, (a, b)) for im, a, b in rows]; A.convert('RGBA').save(base + 'assets/fx/efeitos.webp', lossless=True, quality=100, method=6)
    open(base + 'js/data/fxatlas.js', 'w').write('/* quadros dos efeitos em assets/fx/efeitos.webp: nome: [x, y, largura, altura, quadros] — gerado por ferramentas_arte/r3d/fxsheets.py */\nconst FXA = ' + json.dumps(M, separators=(',', ':')) + ';\n'); print(A.size, os.path.getsize(base + 'assets/fx/efeitos.webp') // 1024, 'KB')
