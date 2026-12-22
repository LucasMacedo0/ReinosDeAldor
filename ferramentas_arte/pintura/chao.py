"""Texturas de chão sem emenda pintadas com relevo e luz — arte original.
Cada textura cobre 256×256 unidades do jogo; HD=2 no ambiente pinta com o dobro de pontos (512×512)."""
from pintura import *
N = 256; K = int(os.environ.get('HD', '1')); NN = N * K; YY, XX = np.mgrid[0:NN, 0:NN].astype(float) / K
def pr(n, s=0, m=None, wx=0, wy=0, sz=N):
    """ruído sem emenda com n×m células"""
    m = m or n; yy, xx = np.mgrid[0:sz * K, 0:sz * K].astype(float) / K; x = (xx + wx) * n / sz; y = (yy + wy) * m / sz; i, j = np.floor(x), np.floor(y); f, g = x - i, y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); o = 0
    for a in (0, 1):
        for b in (0, 1): o = o + hsh((i + a) % n, (j + b) % m, np.full_like(i, s)) * (f if a else 1 - f) * (g if b else 1 - g)
    return o
def pf(n, s=0, k=4, m=None): return sum(pr(n * 2 ** i, s + i * 17, (m or n) * 2 ** i) * .5 ** i for i in range(k)) / sum(.5 ** i for i in range(k))
def pcel(nx, ny, s=0, jit=.75, warp=0, wn=8):
    x = XX * nx / N + (pr(wn, s + 70) - .5) * warp; y = YY * ny / N + (pr(wn, s + 71) - .5) * warp; i, j = np.floor(x), np.floor(y); b1 = np.full(x.shape, 9.); b2 = b1.copy(); idn = np.zeros(x.shape); cx = idn.copy(); cy = idn.copy()
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            ci, cj = i + a, j + b; wi, wj = ci % nx, cj % ny; px = ci + .5 + (hsh(wi, wj, np.full_like(ci, s)) - .5) * jit; py = cj + .5 + (hsh(wi, wj, np.full_like(ci, s + 7)) - .5) * jit
            d = np.hypot(x - px, y - py); m = d < b1; b2 = np.where(m, b1, np.minimum(b2, d)); b1 = np.where(m, d, b1); idn = np.where(m, hsh(wi, wj, np.full_like(ci, s + 13)), idn); cx = np.where(m, px * N / nx, cx); cy = np.where(m, py * N / ny, cy)
    return b2 - b1, idn, cx, cy
def relevo(alb, h, f=1.0, luz=1.0, borda=.35):
    """ilumina a textura pela altura (sol de cima à esquerda)"""
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2 * f * K; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2 * f * K; n = np.stack([-gx, -gy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); L = v(-.45, -.55, .70); L /= np.linalg.norm(L); d = np.clip(n @ L, 0, 1)
    big = cv2.GaussianBlur(np.tile(h, (3, 3)).astype(np.float32), (0, 0), 3 * K)[NN:2 * NN, NN:2 * NN] if h.shape[0] == NN else cv2.GaussianBlur(h.astype(np.float32), (0, 0), 3 * K); ao = np.clip(1 + (h - big) * .10 * borda * 3, .55, 1.15)
    return alb * (d[..., None] * QUENTE * .98 + CEU * .52) * ao[..., None] * luz
def mix(a, b, t): a = np.asarray(a, float); b = np.asarray(b, float); return a + (b - a) * np.asarray(t)[..., None]
def tracos(img, n, seed, fn, S=4):
    """pinceladas com repetição nas bordas: fn(rng) → (x, y, [(dx, dy, larg)…], cor, alfa)"""
    rng = np.random.default_rng(seed); big = np.repeat(np.repeat(np.dstack([img, np.zeros((NN, NN))]), S // K, 0), S // K, 1).astype(np.float32); big = cv2.GaussianBlur(big, (0, 0), 1.2); 
    for _ in range(n):
        r = fn(rng)
        if r is None: continue
        x, y, P, c = r; P = np.array(P, float); ext = np.abs(P[:, :2]).max() + 2
        for ox in ([0] + ([N] if x < ext else []) + ([-N] if x > N - ext else [])):
            for oy in ([0] + ([N] if y < ext else []) + ([-N] if y > N - ext else [])):
                q = (P[:, :2] + (x + ox, y + oy)) * S
                for k in range(len(q) - 1):
                    d = q[k + 1] - q[k]; pn = np.array([-d[1], d[0]]) / (np.linalg.norm(d) + 1e-5) * S / 2; cv2.fillConvexPoly(big, np.round(np.array([q[k] - pn * P[k, 2], q[k] + pn * P[k, 2], q[k + 1] + pn * P[k + 1, 2], q[k + 1] - pn * P[k + 1, 2]]) * 8).astype(np.int32), (*[float(z) for z in c], 0.), cv2.LINE_AA, 3)
    return cv2.resize(big, (NN, NN), interpolation=cv2.INTER_AREA)[..., :3].astype(float)
def gramado(seed, esc, cla, amar, dens=1.0, comp=(3.5, 7.5), terra=.0, base=None):
    m = pf(4, seed); f = pf(10, seed + 5, 3); g = mix(hexc(esc), hexc(cla), sm(m * .22 + f * .5 + .14, .28, .70)) * .80; g += ((pr(128, seed + 9) - .5) * 16)[..., None]; A = hexc(cla); B = hexc(esc); C = hexc(amar)
    def fn(r):
        x, y = r.uniform(0, N, 2); i, j = int(y * K) % NN, int(x * K) % NN; k = m[i, j] * .22 + f[i, j] * .5 + .14; L = r.uniform(*comp) * (.7 + .6 * k); b = r.normal(0, .35) * L; t = r.random(); lum = .66 + .62 * sm(k, .3, .7) * r.uniform(.7, 1.1) + r.uniform(-.12, .12); c = (B * .75 if t < .26 else A * (1 - .42 * (t > .72)) + C * .42 * (t > .72)) * lum
        return x, y, [(0, 0, 1.0), (b * .35, -L * .55, .9), (b, -L, .25)], np.clip(c, 0, 255)
    return tracos(g, int(6200 * dens), seed + 1, fn)
def tufos(img, n, seed, esc, cla, alt=(6, 11), flores=None):
    rng = np.random.default_rng(seed); L = []; F = []
    for _ in range(n):
        x, y = rng.uniform(0, N, 2); h = rng.uniform(*alt); k = rng.integers(7, 12); lum = rng.uniform(.85, 1.15)
        for i in range(k): dx = rng.normal(0, h * .26); b = dx * .9 + rng.normal(0, 1.4); l = h * rng.uniform(.6, 1); L.append((x + dx * .5, y + rng.uniform(-1, 1.5), [(0, 0, 1.3), (b * .3, -l * .5, 1.1), (b, -l, .25)], np.clip(mix(hexc(esc), hexc(cla), i / k) * lum, 0, 255)))
    it = iter(L); return tracos(img, len(L), 1, lambda r: next(it))
def florzinhas(img, n, seed, cores):
    rng = np.random.default_rng(seed); o = img.copy()
    for _ in range(n):
        x, y = rng.integers(0, N, 2); c = hexc(cores[rng.integers(len(cores))])
        if K > 1:
            for dx, dy, k, rr in ((.5, 1.3, .35, 1.0), (-.95, .1, .92, .75), (.95, .1, .82, .75), (0, -.95, 1.05, .75), (0, .95, .9, .75), (0, 0, 0, .6)):
                px, py = (x + .5 + dx) * K, (y + .5 + dy) * K; q = int(2 * K); jj, ii = np.mgrid[int(py) - q:int(py) + q + 1, int(px) - q:int(px) + q + 1]; al = np.clip(rr * K - np.hypot(ii - px, jj - py) + .5, 0, 1)[..., None]; o[jj % NN, ii % NN] = o[jj % NN, ii % NN] * (1 - al) + (np.clip(c * k, 0, 255) if k else np.array([240., 200, 90])) * al
            continue
        for dx, dy, k in ((0, 1, .35), (1, 1, .4), (-1, 0, .92), (1, 0, .82), (0, -1, 1.05), (0, 0, 0)): o[(y + dy) % N, (x + dx) % N] = np.clip(c * k, 0, 255) if k else (240, 200, 90)
    return o
def pedrinhas(alb, h, nx, seed, frac, cor=(150, 138, 118), alt=2.2):
    e, i, _, _ = pcel(nx, nx, seed, .8); m = sm(e, .12, .4) * (hsh(np.round(i * 1e6), np.full_like(i, 5)) < frac); return mix(alb, np.array(cor) * (.72 + .55 * i[..., None]), m), h + m * alt
def terra(seed, esc, cla, frac=.10):
    a = mix(hexc(esc), hexc(cla), sm(pf(5, seed), .28, .72)); f = pf(24, seed + 3, 3); a = a * (.86 + .28 * f)[..., None]; h = pf(9, seed + 4, 4) * 5 + f * 1.4; a, h = pedrinhas(a, h, 46, seed + 5, frac); a, h = pedrinhas(a, h, 22, seed + 6, frac * .35, (158, 146, 126), 3.2); return relevo(a, h, .95)
def pedras(nx, ny, seed, cor, junta, var=.42, tint=16, jit=.62, gap=.09, alt=3.4, musgo=None, warp=.5, muni=.0):
    e, i, cx, cy = pcel(nx, ny, seed, jit, warp); g = sm(e, gap * .7, gap * 1.6); b = sm(e, gap, .42); f = pf(16, seed + 3, 4); fr = pr(120, seed + 4); a = hexc(cor) * ((.74 + var * i) * (.80 + .36 * f) + .07 * (fr - .5))[..., None] + (hsh(np.round(i * 1e6), np.full_like(i, 3)) - .5)[..., None] * v(tint, tint * .3, -tint)
    a = mix(hexc(junta) * (.8 + .4 * pr(90, seed + 6))[..., None], a, g); h = b ** .7 * alt + f * 1.5 * g + (i - .5) * .8 * g
    if musgo: m = sm(pf(6, seed + 9) + (1 - b) * .20, .54, .70); a = mix(a, hexc(musgo) * (.7 + .5 * f)[..., None], m * .62); h = h + m * fr * 1.1
    return relevo(a, h, 1.0), e, i, cx, cy
def lajes(seed, cor, junta, linhas=(30, 38, 26, 34, 40, 28, 32, 28), larg=(26, 62), var=.22, musgo=None, trinca=.35, alt=1.5, tint=12, raio=3.5):
    rng = np.random.default_rng(seed); d = np.zeros((NN, NN)); idn = np.zeros((NN, NN)); y0 = 0; T = []; linhas = np.round(np.array(linhas) * N / sum(linhas)).astype(int); linhas[-1] += N - linhas.sum()
    for lh in linhas:
        ws = [];
        while sum(ws) < N: ws.append(int(rng.integers(*larg)))
        ws = np.round(np.array(ws) * N / sum(ws)).astype(int); ws[-1] += N - ws.sum(); x0 = int(rng.integers(0, 40))
        for w_ in ws: T.append((x0 % N, y0, w_, lh)); x0 += w_
        y0 += lh
    T = [(a * K, b * K, c * K, d_ * K) for a, b, c, d_ in T]
    for k, (x0, y0, w_, lh) in enumerate(T):
        xs = np.arange(x0, x0 + w_); yy, xx = np.mgrid[0:lh, 0:w_].astype(float); qx = (np.abs(xx + .5 - w_ / 2) - w_ / 2) / K + raio; qy = (np.abs(yy + .5 - lh / 2) - lh / 2) / K + raio; s = -(np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - raio); d[y0:y0 + lh, :][:, xs % NN] = s; idn[np.ix_(np.arange(y0, y0 + lh), xs % NN)] = rng.random()
    # (indexação com repetição na horizontal)
    for k, (x0, y0, w_, lh) in enumerate(T):
        yy, xx = np.mgrid[0:lh, 0:w_].astype(float); qx = (np.abs(xx + .5 - w_ / 2) - w_ / 2) / K + raio; qy = (np.abs(yy + .5 - lh / 2) - lh / 2) / K + raio; d[np.ix_(np.arange(y0, y0 + lh), np.arange(x0, x0 + w_) % NN)] = -(np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - raio)
    d = d + (pr(40, seed + 1) - .5) * 1.8; g = sm(d, .2, 1.1); b = sm(d, .5, 3.6); f = pf(8, seed + 3, 5); fr = pr(128, seed + 4); a = hexc(cor) * ((1 - var / 2 + var * idn) * (.76 + .44 * f) + .08 * (fr - .5))[..., None] + (hsh(np.round(idn * 1e6), np.full_like(idn, 3)) - .5)[..., None] * v(tint, tint * .25, -tint); h = b * alt + f * 1.8
    if trinca: c = np.abs(pf(5, seed + 8, 4) - .5); cr = (1 - sm(c, 0, .010)) * (hsh(np.round(idn * 1e6), np.full_like(idn, 8)) < trinca * .6) * sm(d, 0, 3); a = a * (1 - .45 * cr)[..., None]; h = h - cr * 1.6
    a = mix(hexc(junta) * (.7 + .6 * pr(80, seed + 6))[..., None], a, g); h = h * g
    if musgo: m = sm(pf(5, seed + 9) + (1 - b) * .22, .56, .72); a = mix(a, hexc(musgo) * (.65 + .6 * pr(100, seed + 12))[..., None], m * .7); h = h + m * fr * 1.4
    return relevo(a, h, 1.0), d, idn
def tabuas(seed, cor, larg=16, vert=True, var=.26, gap=.9):
    rng = np.random.default_rng(seed); x = XX if vert else YY; y = YY if vert else XX; c = np.floor(x / larg); off = rng.integers(0, 128, N // larg)[c.astype(int) % (N // larg)]; L = 128.; w = (y + off) / L; r = np.floor(w) % 2; i = hsh(c, r, np.full_like(c, seed)); fx = x % larg; fy = (w % 1) * L
    e = np.minimum(np.minimum(fx, larg - fx), np.minimum(fy, L - fy)); g = sm(e, gap * .3, gap); gr = pr(8, seed + 2, 96) if not vert else pr(96, seed + 2, 8); g2 = pr(16, seed + 3, 200) if not vert else pr(200, seed + 3, 16); wv = gr * .6 + g2 * .4
    no = sm(pr(14, seed + 4, 9), .86, .95); a = hexc(cor) * ((1 - var / 2 + var * i) * (.74 + .5 * wv) * (1 - .35 * no))[..., None] + (i - .5)[..., None] * v(14, 2, -10); pg = (np.hypot(fx - larg / 2, np.minimum(fy, L - fy) - 4) < 1.1); a = np.where(pg[..., None], v(52, 44, 40), a); h = sm(e, .3, 2.4) * 1.8 + wv * 1.5; return relevo(mix(v(38, 25, 16), a, g), h, .9)
def agua(seed, esc, cla, brilho=(170, 220, 220), n=6):
    a = mix(hexc(esc), hexc(cla), sm(pf(4, seed), .3, .7)); wx = pr(n, seed + 3); e, i, _, _ = pcel(n, int(n * 1.7), seed + 5, .85, 1.3, 6); c = (1 - sm(e, .0, .11)) * sm(pf(5, seed + 7, 2), .42, .66); h = pf(8, seed + 8, 3, 14) * 5; a = relevo(a, h, .55, 1.04); return a + c[..., None] * np.array(brilho) * .20
def neve(seed):
    f = pf(6, seed, 4); h = f * 11 + pr(64, seed + 5) * .8; a = mix(v(206, 218, 236), v(246, 248, 252), sm(f, .3, .65)); return np.clip(relevo(a, h, .62, 1.0) * .98, 0, 252)
def lava(seed, c1=(66, 30, 24), c2=(255, 120, 24), c3=(255, 226, 110), n=9):
    e, i, _, _ = pcel(n, n, seed, .85, .9); f = pf(14, seed + 3, 3); k = sm(e, .06, .26); a = relevo(np.array(c1) * (.6 + .7 * f + .3 * i)[..., None], k * 4 + f * 2.4, 1.0); q = mix(c2, c3, sm(.12 - e, 0, .1)) * (.75 + .4 * f)[..., None]; gl = (1 - sm(e, .06, .5))[..., None] * np.array(c2) * .30; return mix(q, a + gl, k)
def tudo():
    T = {}; G = gramado(1, '#50722f', '#7c9845', '#c2bc62'); T['grama'] = tufos(G, 26, 2, '#3c6426', '#a4c058'); T['flores'] = florzinhas(T['grama'], 100, 3, ['#f0e2b0', '#f08aa8', '#f6f2ea', '#b49ae8', '#f0a850'])
    T['floresta'] = tufos(gramado(11, '#2c4a26', '#476a32', '#8a8a44', .9), 40, 12, '#24401f', '#6d8c40', (5, 10)); T['grama_seca'] = tufos(gramado(21, '#8a7438', '#b89c50', '#e2cc80'), 26, 22, '#7a6430', '#dcc678')
    T['terra'] = terra(31, '#80603c', '#a88458'); T['areia'] = relevo(mix(v(196, 166, 112), v(226, 200, 146), sm(pf(4, 41), .3, .7)) * (.95 + .1 * pr(128, 42))[..., None], pf(5, 43, 3) * 6 + np.sin((YY + pf(3, 44, 2) * 90) * 2 * math.pi * 20 / N) * .5, .75)
    T['cascalho'] = pedras(30, 34, 51, '#a09582', '#6b5a42', .5, 22, .8, .10, 2.4)[0]; T['neve'] = neve(61); ic = pf(4, 71); cr = 1 - sm(np.abs(pf(4, 72, 5) - .5), 0, .012); T['gelo'] = relevo(mix(v(120, 172, 204), v(196, 228, 242), sm(ic, .3, .7)), pf(5, 73, 3) * 5 - cr * 1.5, .5, 1.02) + cr[..., None] * 40
    T['agua'] = agua(81, '#1f5a68', '#347f88'); T['agua_funda'] = agua(82, '#123a52', '#1f5a70', (120, 180, 200)); T['lava'] = lava(91)
    T['laje'] = lajes(101, '#a59b88', '#5a5440', trinca=0)[0]; T['laje_m'] = lajes(101, '#9c927c', '#525038', trinca=0, musgo='#70823f')[0]; T['laje_clara'] = lajes(102, '#cdbf9f', '#857758', trinca=0, linhas=(28, 34, 30, 36, 28, 34, 30, 36), larg=(28, 50))[0]; T['laje_escura'] = lajes(103, '#6a6670', '#34323a', trinca=0)[0]
    T['calcamento'] = pedras(15, 17, 111, '#a1957f', '#5e523a', .40, 20, .66, .10, 3.8, '#74883e')[0]; T['pedras'] = pedras(10, 14, 121, '#a89b84', '#54492f' , .34, 18, .5, .07, 4.2)[0]; T['pedra_musgo'] = pedras(11, 13, 122, '#908c74', '#46552a', .34, 16, .6, .10, 3.8, '#5f8a34')[0]
    mv = pf(4, 131, 5); ve = 1 - sm(np.abs(np.sin(mv * 16 + pr(6, 132) * 5)), 0, .16); L_, d, i = lajes(133, '#e6dfd0', '#a89c84', (64,) * 4, (63, 65), .06, None, 0, 1.4, 4, 2); T['marmore'] = L_ - (ve * (d > 1.2) * 34)[..., None] * v(1, 1, .8)
    ck = ((XX // 32 + YY // 32) % 2)[..., None]; e = np.minimum(np.minimum(XX % 32, 31 - XX % 32), np.minimum(YY % 32, 31 - YY % 32)); f = pf(10, 141, 4); T['xadrez'] = relevo(np.where(ck > 0, v(84, 72, 72), v(214, 200, 172)) * (.8 + .36 * f)[..., None] * (.5 + .5 * sm(e, -.2, 1))[..., None], sm(e, 0, 2.5) * 1.6 + f, .9)
    T['madeira'] = tabuas(151, '#b0793f'); T['madeira_escura'] = tabuas(152, '#75492a'); tp = mix(v(142, 30, 34), v(170, 42, 40), pr(6, 161)) * (.9 + .2 * pr(128, 162, 64))[..., None]; dd = np.abs((XX % 32) - 15.5) + np.abs((YY % 32) - 15.5); T['tapete_real'] = np.where(((dd > 9) & (dd < 11) | (dd < 2.2))[..., None], v(224, 178, 84), np.where((dd >= 11)[..., None] & (dd < 12.4)[..., None], tp * .72, tp)); T['deque'] = tabuas(171, '#a27242', 8, False)
    if K > 1: T = {k: fino(a, i) for i, (k, a) in enumerate(T.items())}
    return {k: np.clip(a, 0, 255).astype(np.uint8) for k, a in T.items()}
def fino(a, i=0):
    """acabamento HD: granulado bem miúdo e um pouco de nitidez"""
    a = a.astype(np.float32); g = (pr(256, 900 + i) - .5) * .05 + (pr(160, 940 + i) - .5) * .05; a = a * (1 + g[..., None]); w = cv2.GaussianBlur(np.pad(a, ((8, 8), (8, 8), (0, 0)), 'wrap'), (0, 0), 1.3)[8:-8, 8:-8]; return a + (a - w) * .5
ORDEM = ['grama', 'flores', 'floresta', 'grama_seca', 'terra', 'areia', 'cascalho', 'neve', 'gelo', 'agua', 'agua_funda', 'lava', 'laje', 'laje_clara', 'laje_escura', 'calcamento', 'pedras', 'pedra_musgo', 'marmore', 'xadrez', 'madeira', 'madeira_escura', 'tapete_real', 'deque']
if __name__ == '__main__':
    T = tudo(); A = Image.new('RGB', (8 * NN, 3 * NN)); [A.paste(Image.fromarray(T[k]), ((i % 8) * NN, (i // 8) * NN)) for i, k in enumerate(ORDEM)]; A.save('/tmp/pt/floors.png')
