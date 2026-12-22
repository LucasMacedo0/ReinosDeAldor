"""Efeitos de magia em 2D (arte original de Reinos de Aldor).
Gera assets/fx/fx_l.png (intensidade em tons de cinza, colorida no jogo por paletas),
assets/fx/fx_c.png (efeitos coloridos e sólidos: gelo, osso) e assets/fx/fx.json.
Uso: python3 fxgen.py <pasta_saida> [preview.png]"""
import sys, os, json, math, numpy as np, cv2
RNG = np.random.default_rng(7)
def ease_out(t): return 1 - (1 - t) ** 3
def ease_in(t): return t ** 2
def grid(w, h):
    y, x = np.mgrid[0:h, 0:w].astype(np.float32); return (x - w / 2 + .5) / (w / 2), (y - h / 2 + .5) / (h / 2)
_NC = {}
def noise(w, h, seed, scale=4, oct=4, ox=0., oy=0.):
    """fbm com deslocamento (ox, oy) em unidades da imagem; ruído periódico em 2x"""
    key = (seed, scale, oct)
    if key not in _NC:
        r = np.random.default_rng(seed); _NC[key] = [r.random((scale * 2 ** o, scale * 2 ** o)).astype(np.float32) for o in range(oct)]
    out = np.zeros((h, w), np.float32); amp = 1; tot = 0
    for o, base in enumerate(_NC[key]):
        n = base.shape[0]; big = cv2.resize(np.tile(base, (2, 2)), (2 * w, 2 * h), interpolation=cv2.INTER_CUBIC)
        sx = int((ox % 1) * w); sy = int((oy % 1) * h); out += amp * big[sy:sy + h, sx:sx + w]; tot += amp; amp *= .5
    return out / tot
def blur(a, s): k = int(s * 3) | 1; return cv2.GaussianBlur(a, (k, k), s) if s > 0 else a
def post(a, lv=14): a = np.clip(a, 0, 1); return np.round(a * lv) / lv
SHEETS_L, SHEETS_C = {}, {}
def edge(h, w, m=10):
    y = np.minimum(np.arange(h), np.arange(h)[::-1]); x = np.minimum(np.arange(w), np.arange(w)[::-1])
    return np.clip(np.minimum.outer(y, x).astype(np.float32) / m, 0, 1)
def L(name, frames): SHEETS_L[name] = [post(f * edge(*f.shape)) for f in frames]
def Cc(name, frames): SHEETS_C[name] = frames

# ---------------------------------------------------------------- explosão
def explosao(n=14, s=168, seed=1):
    X, Y = grid(s, s); fr = []; rng = np.random.default_rng(seed)
    sp = [(rng.uniform(0, 6.28), rng.uniform(.5, 1.1), rng.uniform(.6, 1.4)) for _ in range(26)]
    for i in range(n):
        t = i / (n - 1); R = .2 + .72 * ease_out(t)
        w1 = noise(s, s, seed, 3, 3, t * .2, t * .1) - .5; w2 = noise(s, s, seed + 5, 3, 3, -t * .15, t * .2) - .5
        xw, yw = X + w1 * .45, Y + w2 * .45 + t * .12
        r = np.sqrt(xw * xw + yw * yw); d = r / R
        bil = noise(s, s, seed + 9, 6, 4, t * .3, t * .5)
        body = np.clip(1 - d, 0, 1) ** .45 * (.45 + .9 * bil)
        body *= np.clip((bil - t * .75) * 3 + .6, 0, 1)
        core = np.exp(-(np.sqrt(X * X + Y * Y) / (.32 * R + .02)) ** 2) * (1 - t) ** 1.5 * 1.6
        heat = (1 - t) ** 1.1 * 1.25 + .15
        img = np.zeros((s, s), np.float32)
        for (a, v, sz) in sp:
            rr = .15 + v * ease_out(t) * .95
            if rr < 1: cv2.circle(img, (int(s / 2 + math.cos(a) * rr * s / 2), int(s / 2 + math.sin(a) * rr * s / 2)), max(1, int(sz * 2 * (1 - t))), 1, -1, cv2.LINE_AA)
        a = body * heat + core + img * (1 - t) * 1.2
        fr.append(a + blur(a, 5) * .3)
    return fr
# ---------------------------------------------------------------- corte em meia-lua
def corte(n=10, s=176, rr=.66, wid=.13, seed=2):
    X, Y = grid(s, s); r = np.sqrt(X * X + Y * Y); th = np.arctan2(Y, X); fr = []
    nz = noise(s, s, seed, 6, 3)
    for i in range(n):
        t = i / (n - 1); head = -1.9 + 3.8 * ease_out(min(1, t * 1.6)); tail = head - 2.2 * (1 - t * .6)
        u = np.clip((th - tail) / (head - tail + 1e-6), 0, 1) * (th <= head) * (th >= tail)
        w = wid * (u ** .6) * (1 - t * .4)
        q = (r - (rr - w)) / (2 * w + 1e-4)   # 0 dentro, 1 na borda de fora
        band = np.clip(q, 0, 1) ** 2.2 * (q <= 1) * (u > 0) + np.exp(-((q - 1) / .06) ** 2) * (u > .15) * .9
        a = band * (.45 + .8 * u) * (1 - ease_in(t)) * (.8 + .4 * nz)
        a = a + blur(a, 3) * .6
        fr.append(a)
    return fr
# ---------------------------------------------------------------- faísca / estrela de impacto
def faisca(n=8, s=104, spikes=8, seed=3):
    X, Y = grid(s, s); r = np.sqrt(X * X + Y * Y); th = np.arctan2(Y, X); fr = []; rot = RNG.random() * 6
    for i in range(n):
        t = i / (n - 1); k = .25 + .75 * ease_out(t)
        sp = np.abs(np.cos(th * spikes / 2 + rot + t * .4)) ** 30; sp2 = np.abs(np.cos(th * spikes / 2 + rot + math.pi / spikes)) ** 30 * .5
        star = np.clip(1 - r / k, 0, 1) ** 2.2 * (sp + sp2) * 1.6
        core = np.exp(-(r / (.18 * (1 - t) + .02)) ** 2) * 1.3
        ring = np.exp(-((r - k * .8) / .05) ** 2) * .6 * (t > .2)
        fr.append((star + core + ring) * (1 - t ** 2))
    return fr
# ---------------------------------------------------------------- raio caindo do céu
def bolt_path(x0, y0, x1, y1, disp, depth, rng):
    pts = [(x0, y0), (x1, y1)]
    for _ in range(depth):
        np_ = [pts[0]]
        for (a, b) in zip(pts[:-1], pts[1:]):
            mx, my = (a[0] + b[0]) / 2 + rng.normal() * disp, (a[1] + b[1]) / 2; np_ += [(mx, my), b]
        pts = np_; disp *= .55
    return pts
def raio(n=8, w=112, h=336, seed=4):
    rng = np.random.default_rng(seed); fr = []
    for i in range(n):
        t = i / (n - 1); img = np.zeros((h, w), np.float32)
        if i % 3 == 0 or i == 1: pts = bolt_path(w / 2 + rng.normal() * 10, 0, w / 2, h - 18, 26, 6, rng); branches = []
        for k in range(3):
            j = rng.integers(len(pts) // 5, len(pts) * 3 // 4); a = pts[j]; branches.append(bolt_path(a[0], a[1], a[0] + rng.normal() * 40, a[1] + rng.uniform(30, 80), 12, 4, rng))
        def draw(P, th, v):
            for p, q in zip(P[:-1], P[1:]): cv2.line(img, (int(p[0]), int(p[1])), (int(q[0]), int(q[1])), v, th, cv2.LINE_AA)
        draw(pts, 3, 1.0); [draw(b, 1, .7) for b in branches]
        glow = blur(img, 5) * 1.4 + blur(img, 14) * .8
        Y, X = np.mgrid[0:h, 0:w]; ground = np.exp(-(((X - w / 2) / 40) ** 2 + ((Y - (h - 18)) / 12) ** 2)) * 1.2
        k = 1 if t < .45 else (1 - (t - .45) / .55) ** 1.5; flick = .75 + .25 * rng.random()
        fr.append((img + glow + ground) * k * flick)
    return fr
# ---------------------------------------------------------------- onda (nova) achatada
def nova(n=12, w=232, h=132, seed=5, thick=.06):
    X, Y = grid(w, h); r = np.sqrt(X * X + Y * Y); fr = []
    for i in range(n):
        t = i / (n - 1); R = .12 + .86 * ease_out(t); nz = noise(w, h, seed, 5, 3, t * .5, 0)
        ring = np.exp(-((r - R) / (thick + .05 * t)) ** 2) * (.7 + .6 * nz)
        fill = np.clip(1 - r / R, 0, 1) ** 1.5 * .35 * (1 - t)
        a = (ring + fill) * (1 - t ** 2.2); fr.append(a + blur(a, 3) * .4)
    return fr
# ---------------------------------------------------------------- pilar de luz
def pilar(n=12, w=104, h=300, seed=6):
    Y, X = np.mgrid[0:h, 0:w].astype(np.float32); cx = w / 2; fr = []
    for i in range(n):
        t = i / (n - 1); wid = (6 + 30 * math.sin(min(1, t * 1.4) * math.pi / 2)) * (1 - max(0, t - .6) * 1.6)
        nz = noise(w, h, seed, 3, 4, 0, -t * 1.2); streak = noise(w, h, seed + 1, 8, 2, 0, -t * 2.5)
        beam = np.exp(-((X - cx) / max(2, wid * .5)) ** 2) * (.7 + .5 * streak) * np.clip(Y / (h * .15), 0, 1)
        core = np.exp(-((X - cx) / max(1, wid * .16)) ** 2) * 1.2
        ground = np.exp(-(((X - cx) / (wid * 1.3 + 4)) ** 2 + ((Y - (h - 16)) / 9) ** 2)) * 1.4
        sparks = np.zeros((h, w), np.float32); rng = np.random.default_rng(seed)
        for k in range(40):
            sx = cx + rng.normal() * (wid * .6 + 4); sy = (rng.uniform(.2, 1.1) * h - t * h * rng.uniform(.6, 1.2)) % h
            if sy < h - 8: cv2.circle(sparks, (int(sx), int(sy)), 1 + int(rng.random() * 1.6), 1, -1, cv2.LINE_AA)
        k = (1 - max(0, t - .55) / .45) ** 1.3
        fr.append((beam + core * (1 - t * .5) + ground + sparks) * k)
    return fr
# ---------------------------------------------------------------- círculo mágico (estático, gira no jogo)
def runa(s=208, kind=0, seed=8):
    img = np.zeros((s, s), np.float32); c = s // 2; rng = np.random.default_rng(seed + kind)
    for rr, th in ((.96, 2), (.88, 1), (.62, 2), (.55, 1), (.2, 1)): cv2.circle(img, (c, c), int(rr * c), 1, th, cv2.LINE_AA)
    nstar = [5, 6, 7, 8][kind % 4]; pts = [(c + math.cos(a) * .62 * c, c + math.sin(a) * .62 * c) for a in np.linspace(-math.pi / 2, 3 * math.pi / 2, nstar, endpoint=False)]
    step = 2 if nstar in (5, 7) else 1
    for i in range(nstar): p, q = pts[i], pts[(i + step + (1 if nstar in (6, 8) else 0)) % nstar]; cv2.line(img, (int(p[0]), int(p[1])), (int(q[0]), int(q[1])), .9, 1, cv2.LINE_AA)
    for i in range(36):
        a = i / 36 * 2 * math.pi; r0, r1 = .88 * c, .96 * c
        if i % 3 == 0: cv2.line(img, (int(c + math.cos(a) * r0), int(c + math.sin(a) * r0)), (int(c + math.cos(a) * r1), int(c + math.sin(a) * r1)), 1, 1, cv2.LINE_AA)
        else:   # runas pequenas
            x, y = c + math.cos(a) * .76 * c, c + math.sin(a) * .76 * c
            for k in range(2):
                dx, dy = rng.normal(size=2) * 4; cv2.line(img, (int(x), int(y)), (int(x + dx), int(y + dy)), .85, 1, cv2.LINE_AA)
    for a in np.linspace(0, 2 * math.pi, nstar, endpoint=False): cv2.circle(img, (int(c + math.cos(a) * .62 * c), int(c + math.sin(a) * .62 * c)), 6, 1, 1, cv2.LINE_AA)
    return [np.clip(img + blur(img, 3) * .9 + blur(img, 9) * .5, 0, 1.2)]
# ---------------------------------------------------------------- vórtice sombrio
def vortice(n=12, s=168, seed=9):
    X, Y = grid(s, s); r = np.sqrt(X * X + Y * Y); th = np.arctan2(Y, X); fr = []
    for i in range(n):
        t = i / (n - 1); arms = (np.sin(4 * th + 9 * r - t * 14) * .5 + .5) ** 3
        env = np.clip(1 - r / (.35 + .6 * ease_out(t)), 0, 1) ** .8 * (1 - t ** 2)
        core = np.exp(-(r / .12) ** 2) * (1 - t)
        nz = noise(s, s, seed, 5, 3, t * .4, t * .2)
        fr.append((arms * env * (.6 + .6 * nz) + core) * 1.2)
    return fr
# ---------------------------------------------------------------- névoa (veneno)
def nevoa(n=12, w=176, h=120, seed=10):
    X, Y = grid(w, h); r = np.sqrt(X * X + Y * Y); fr = []
    for i in range(n):
        t = i / (n - 1); nz = noise(w, h, seed, 3, 4, t * .25, -t * .3); k = math.sin(t * math.pi) ** .6
        a = np.clip((nz - .3) * 2.6, 0, 1) * np.clip(1 - r * (1.05 - .2 * t), 0, 1) ** .7 * k
        fr.append(a * 1.5)
    return fr
# ---------------------------------------------------------------- redemoinho de lâminas
def redemoinho(n=10, w=200, h=136, seed=11):
    X, Y = grid(w, h); r = np.sqrt(X * X + Y * Y); th = np.arctan2(Y, X); fr = []
    for i in range(n):
        t = i / (n - 1); a = np.zeros_like(r)
        for k, (R, sp) in enumerate(((.42, 1), (.66, 1.3), (.9, 1.6))):
            u = ((th + t * 7 * sp + k) % (2 * math.pi)) / (2 * math.pi)
            band = np.exp(-((r - R * (.8 + .3 * t)) / .05) ** 2) * u ** 3
            a += band
        a *= (1 - t ** 2) * 1.4; fr.append(a + blur(a, 3) * .5)
    return fr
# ---------------------------------------------------------------- aura de chamas subindo (laço)
def aura(n=12, w=104, h=136, seed=12):
    Y, X = np.mgrid[0:h, 0:w].astype(np.float32); fr = []
    for i in range(n):
        t = i / n; nz = noise(w, h, seed, 4, 4, 0, t)
        dx = np.abs(X - w / 2) / (w * .42); fy = Y / h
        shell = np.exp(-((dx - .62) / .2) ** 2) * (fy ** 1.3) + np.exp(-(((X - w / 2) / (w * .3)) ** 2 + ((Y - h * .88) / (h * .06)) ** 2)) * .6
        flame = np.clip((nz - (1 - fy) * .55) * 2.2, 0, 1)
        fr.append(shell * flame * 1.5)
    return fr
# ---------------------------------------------------------------- escudo / redoma
def escudo(n=10, s=136, seed=13):
    X, Y = grid(s, s); r = np.sqrt(X * X + Y * Y); fr = []
    hexg = np.zeros((s, s), np.float32)
    for yy in range(-10, 11):
        for xx in range(-10, 11):
            cx = s / 2 + xx * 14 + (yy % 2) * 7; cy = s / 2 + yy * 12
            pts = np.array([(cx + 7 * math.cos(a), cy + 7 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 7)[:-1] + math.pi / 6], np.int32)
            cv2.polylines(hexg, [pts], True, 1, 1, cv2.LINE_AA)
    for i in range(n):
        t = i / n; rim = np.exp(-((r - .9) / .08) ** 2); inside = (r < .92) * (.15 + .5 * r ** 3)
        wave = np.exp(-((Y + 1 - 2 * t) / .2) ** 2) * (r < .92)
        a = rim + inside * (hexg * .9 + .2) + wave * .5 * hexg + wave * .2
        fr.append(a)
    return fr
# ---------------------------------------------------------------- rachadura no chão
def rachadura(n=10, w=224, h=112, seed=14):
    rng = np.random.default_rng(seed); cracks = []
    for k in range(9):
        a = k / 9 * 2 * math.pi + rng.normal() * .2; x, y = w / 2, h / 2; P = [(x, y)]
        for s in range(9): a += rng.normal() * .35; x += math.cos(a) * 12; y += math.sin(a) * 6; P.append((x, y))
        cracks.append(P)
    fr = []
    for i in range(n):
        t = i / (n - 1); img = np.zeros((h, w), np.float32); m = int(2 + 8 * ease_out(min(1, t * 1.8)))
        for P in cracks:
            for p, q in zip(P[:m], P[1:m + 1]): cv2.line(img, (int(p[0]), int(p[1])), (int(q[0]), int(q[1])), 1, 2, cv2.LINE_AA)
        k = 1 - max(0, t - .5) * 2; X, Y = grid(w, h); dust = np.exp(-(X * X + Y * Y) / .12) * .6 * (1 - t)
        fr.append((img + blur(img, 4) * 1.2 + dust) * k)
    return fr
# ---------------------------------------------------------------- projéteis (laço de 4 quadros, apontando para +x)
def p_cometa(w=104, h=48, seed=15, tail=.85):
    X, Y = grid(w, h); fr = []; hx = .55
    for i in range(4):
        nz = noise(w, h, seed, 4, 3, i * .25, 0); dx = X - hx
        head = np.exp(-((dx / .24) ** 2 + (Y / .55) ** 2)) * 1.5
        tl = np.clip(1 - (hx - X) / (1.5 * tail), 0, 1) * (X < hx) * np.exp(-(Y / (.6 * np.clip((hx - X + .25) * .8, .25, 1))) ** 2) * (.4 + 1.1 * nz) * 1.2
        core = np.exp(-((dx / .09) ** 2 + (Y / .2) ** 2)) * 1.6
        fr.append(head + tl + core)
    return fr
def p_orbe(s=56, seed=16, arms=3):
    X, Y = grid(s, s); r = np.sqrt(X * X + Y * Y); th = np.arctan2(Y, X); fr = []
    for i in range(4):
        sw = (np.sin(arms * th + 8 * r - i * math.pi / 2) * .5 + .5) ** 2 * np.clip(1 - r, 0, 1)
        fr.append(np.exp(-(r / .35) ** 2) * 1.4 + sw * .8 + np.exp(-(r / .7) ** 2) * .3)
    return fr
def p_flecha(w=112, h=24):
    X, Y = grid(w, h); fr = []
    for i in range(4):
        trail = np.clip((X + 1) / 1.7, 0, 1) ** 2 * np.exp(-(Y / .18) ** 2) * (X < .7) * (.9 + .1 * math.sin(i * 1.6))
        tip = np.exp(-(((X - .74) / .12) ** 2 + (Y / .3) ** 2)) * 1.6
        shaft = (np.abs(Y) < .09) * (X > .2) * (X < .78) * 1.2
        fr.append(trail * .9 + tip + shaft + blur(tip, 2) * .5)
    return fr
# ---------------------------------------------------------------- sólidos coloridos
def shade_poly(img, pts, col, light):
    pts = np.array(pts, np.int32); c = np.array(col, np.float32) * light
    cv2.fillPoly(img, [pts], (int(c[0]), int(c[1]), int(c[2]), 255), cv2.LINE_AA)
def gelo_espinhos(n=12, w=200, h=168, seed=17):
    rng = np.random.default_rng(seed); sp = []
    for k in range(9):
        x = w / 2 + rng.normal() * 42; base = h - 26 + rng.normal() * 8; H = rng.uniform(50, 110) * (1.15 - abs(x - w / 2) / w); W = rng.uniform(9, 16); lean = rng.normal() * 14
        sp.append((x, base, H, W, lean, rng.uniform(0, .25)))
    sp.sort(key=lambda s: s[1]); fr = []
    for i in range(n):
        t = i / (n - 1); img = np.zeros((h, w, 4), np.uint8)
        cv2.ellipse(img, (w // 2, h - 24), (int(70 * min(1, t * 3)), 14), 0, 0, 360, (190, 235, 255, 150), -1, cv2.LINE_AA)
        for (x, b, H, W, lean, dl) in sp:
            g = np.clip((t - dl) / .3, 0, 1); g = ease_out(g) * (1 if t < .78 else max(0, 1 - (t - .78) / .22)); 
            if g <= 0: continue
            tip = (x + lean * g, b - H * g); L_ = (x - W, b); R_ = (x + W, b); M = (x + lean * g * .2, b + 3)
            shade_poly(img, [L_, tip, M], (150, 215, 255), 1.0); shade_poly(img, [M, tip, R_], (90, 160, 230), 1.0)
            cv2.line(img, (int(L_[0]), int(L_[1])), (int(tip[0]), int(tip[1])), (235, 250, 255, 255), 1, cv2.LINE_AA)
            cv2.line(img, (int(M[0]), int(M[1])), (int(tip[0]), int(tip[1])), (255, 255, 255, 255), 1, cv2.LINE_AA)
        if t > .78:   # estilhaça
            for k in range(30):
                rx, ry = rng.uniform(30, w - 30), rng.uniform(h * .3, h - 20); s_ = (t - .78) / .22
                cv2.circle(img, (int(rx), int(ry - s_ * 30)), 2, (220, 245, 255, int(255 * (1 - s_))), -1)
        fr.append(img)
    return fr
def p_osso(w=96, h=28):
    fr = []
    for i in range(4):
        img = np.zeros((h, w, 4), np.uint8); cy = h // 2
        shade_poly(img, [(8, cy - 4), (70, cy - 3), (92, cy), (70, cy + 3), (8, cy + 4)], (232, 224, 204), 1)
        shade_poly(img, [(8, cy), (70, cy), (92, cy), (70, cy + 3), (8, cy + 4)], (190, 178, 152), 1)
        for x in (14, 30, 46): cv2.line(img, (x, cy - 4), (x + 2, cy + 4), (150, 138, 116, 255), 1)
        cv2.circle(img, (8, cy - 4), 4, (240, 234, 216, 255), -1, cv2.LINE_AA); cv2.circle(img, (8, cy + 4), 4, (210, 200, 178, 255), -1, cv2.LINE_AA)
        gl = blur(img[..., 3].astype(np.float32) / 255, 3); halo = np.zeros_like(img); halo[..., 0] = 160; halo[..., 1] = 120; halo[..., 2] = 255; halo[..., 3] = (np.clip(gl * .6, 0, 1) * 255 * (.8 + .2 * math.sin(i * 1.6))).astype(np.uint8)
        out = halo.copy(); m = img[..., 3] > 0; out[m] = img[m]; fr.append(out)
    return fr
def p_gelo(w=88, h=32):
    fr = []
    for i in range(4):
        img = np.zeros((h, w, 4), np.uint8); cy = h // 2
        shade_poly(img, [(20, cy - 7), (84, cy), (20, cy + 7), (30, cy)], (170, 225, 255), 1); shade_poly(img, [(30, cy), (84, cy), (20, cy + 7)], (100, 170, 235), 1)
        cv2.line(img, (20, cy - 7), (84, cy), (255, 255, 255, 255), 1, cv2.LINE_AA)
        for k in range(5): x = 4 + k * 5 + i; cv2.circle(img, (x, cy + int(math.sin(k + i) * 5)), 1 + (k % 2), (220, 245, 255, 200 - k * 30), -1)
        gl = blur(img[..., 3].astype(np.float32) / 255, 4); halo = np.zeros_like(img); halo[..., :3] = (150, 220, 255); halo[..., 3] = (np.clip(gl * .7, 0, 1) * 255).astype(np.uint8)
        out = halo.copy(); m = img[..., 3] > 0; out[m] = img[m]; fr.append(out)
    return fr

def build():
    L('explosao', explosao()); L('corte', corte(wid=.2)); L('corte_largo', corte(s=208, rr=.7, wid=.2, seed=21)); L('faisca', faisca()); L('estrela', faisca(spikes=4, seed=22))
    L('raio', raio()); L('nova', nova()); L('pilar', pilar()); L('vortice', vortice()); L('nevoa', nevoa()); L('redemoinho', redemoinho())
    L('aura', aura()); L('escudo', escudo()); L('rachadura', rachadura())
    for k in range(4): L(f'runa{k}', runa(kind=k))
    L('p_cometa', p_cometa()); L('p_orbe', p_orbe()); L('p_flecha', p_flecha()); L('p_meteoro', p_cometa(w=144, h=72, seed=23, tail=1.1))
    Cc('gelo_espinhos', gelo_espinhos()); Cc('p_osso', p_osso()); Cc('p_gelo', p_gelo())
def pack(sheets, W=2048, mode='L'):
    rects = {}; x = y = rowh = 0; items = sorted(sheets.items(), key=lambda kv: -kv[1][0].shape[0])
    for k, fr in items:
        fh, fw = fr[0].shape[:2]; n = len(fr); tw = fw * n
        if tw > W:   # quebra em várias linhas
            per = W // fw; rows = math.ceil(n / per)
        else: per, rows = n, 1
        bw = fw * per
        if x + bw > W: x = 0; y += rowh; rowh = 0
        rects[k] = {'x': x, 'y': y, 'fw': fw, 'fh': fh, 'n': n, 'per': per}; x += bw; rowh = max(rowh, fh * rows)
    H = y + rowh; A = np.zeros((H, W) if mode == 'L' else (H, W, 4), np.uint8)
    for k, fr in sheets.items():
        r = rects[k]
        for i, f in enumerate(fr):
            cx = r['x'] + (i % r['per']) * r['fw']; cy = r['y'] + (i // r['per']) * r['fh']
            A[cy:cy + r['fh'], cx:cx + r['fw']] = (np.clip(f, 0, 1) * 255).astype(np.uint8) if mode == 'L' else f
    return A, rects
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); build()
    AL, RL = pack(SHEETS_L); AC, RC = pack(SHEETS_C, W=1024, mode='C')
    cv2.imwrite(os.path.join(out, 'fx_l.png'), AL); cv2.imwrite(os.path.join(out, 'fx_c.png'), cv2.cvtColor(AC, cv2.COLOR_RGBA2BGRA))
    json.dump({'l': RL, 'c': RC}, open(os.path.join(out, 'fx.json'), 'w'))
    print(AL.shape, AC.shape)
