"""Estradas naturais (v35): cada estilo tem uma base (terra, areia, rejunte…) e pedras SOLTAS recortadas uma a uma.
O jogo põe ou não põe cada pedra inteira, então a beirada nunca fica quadrada. Uso: HD=2 python3 estradas.py <pasta do jogo>"""
import sys, json, os
from chao import *
def solta(rgb, alfa, rot):
    """recorta cada pedra (rot = número da pedra, sem emenda) → lista (cx, cy, imagem RGBA)"""
    L = []; ids = np.unique(np.round(rot * 1e6).astype(np.int64)); q = np.round(rot * 1e6).astype(np.int64); yy, xx = np.mgrid[0:NN, 0:NN]
    for i in ids:
        m = (q == i); al = alfa * m
        if (al > .5).sum() < 14 * K * K: continue
        w = al + 1e-6; ang = lambda t: (math.atan2((np.sin(t / NN * 2 * math.pi) * w).sum(), (np.cos(t / NN * 2 * math.pi) * w).sum()) / (2 * math.pi) * NN) % NN
        cx, cy = ang(xx), ang(yy); sx, sy = NN // 2 - int(cx), NN // 2 - int(cy); a = np.roll(al, (sy, sx), (0, 1)); c = np.roll(rgb, (sy, sx), (0, 1)); ys, xs = np.nonzero(a > .02)
        x0, x1, y0, y1 = max(0, xs.min() - 1), min(NN, xs.max() + 2), max(0, ys.min() - 1), min(NN, ys.max() + 2)
        if x1 - x0 > NN * .8 or y1 - y0 > NN * .8: continue
        L.append((cx, cy, 0, np.dstack([c[y0:y1, x0:x1], a[y0:y1, x0:x1] * 255]).astype(np.float32), x0 - NN // 2, y0 - NN // 2))
    return L
def monta(base, L):
    """base 512×512 em cima, pedras empacotadas embaixo"""
    W = NN * 2; L = sorted(L, key=lambda s: -s[3].shape[0]); x = NN + 2; y = 0; lh = 0; P = []; faixa = 0; pos = []
    # primeiro ocupa o lado direito da base, depois as linhas de baixo
    y = 0; x = NN + 2; topo = True; lh = 0
    for s in L:
        h, w = s[3].shape[:2]
        if x + w + 2 > W:
            y += lh + 2; lh = 0; x = NN + 2 if topo and y + h <= NN else 0
            if topo and y + h > NN: topo = False; y = max(y, NN + 2); x = 0
        if topo and y + h > NN: topo = False; y = NN + 2; x = 0; lh = 0
        pos.append((x, y)); x += w + 2; lh = max(lh, h)
    H = max(NN, y + lh + 2); H += H % 2; im = np.zeros((H, W, 4), np.float32); im[:NN, :NN, :3] = base; im[:NN, :NN, 3] = 255
    for s, (x, y) in zip(L, pos): h, w = s[3].shape[:2]; im[y:y + h, x:x + w] = s[3]; P.append([round(s[0] / K, 1), round(s[1] / K, 1), x, y, w, h, round(s[4] / K, 1), round(s[5] / K, 1)])
    return Image.fromarray(np.clip(im, 0, 255).astype(np.uint8), 'RGBA'), P
def ped(nx, ny, seed, cor, junta, **k):
    a, e, i, cx, cy = pedras(nx, ny, seed, cor, junta, **k); g = k.get('gap', .09); cid = np.round((cx % N), 2) * 1000 + np.round((cy % N), 2); u = np.unique(np.round(cid, 2), return_inverse=True)[1].reshape(cid.shape); al = sm(e, g * .55, g * 1.5); return a, solta(a, al, u / 1000 + .001)
def laj(seed, cor, junta, **k): a, d, i = lajes(seed, cor, junta, **k); return a, solta(a, sm(d, .1, 1.2), i)
def tijolo(seed, cor, junta, lw=22, lh=11, var=.42, tint=22):
    """tijolos em fiada, com a beirada gasta"""
    r = np.floor(YY / lh); x = XX + (r % 2) * lw / 2; nxx = N / lw; lw2 = N / round(nxx); lh2 = N / round(N / lh); r = np.floor(YY / lh2); x = XX + (r % 2) * lw2 / 2 + (hsh(r, r * 0 + seed) - .5) * 5; c = np.floor(x / lw2) % round(nxx); fx = x % lw2; fy = YY % lh2
    w = (pr(48, seed + 1) - .5) * 1.6; qx = np.abs(fx - lw2 / 2) - lw2 / 2 + 2.2; qy = np.abs(fy - lh2 / 2) - lh2 / 2 + 2.2; d = -(np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - 2.2) + w; i = hsh(c, r, np.full_like(c, seed + 3)); f = pf(16, seed + 5, 4)
    a = hexc(cor) * ((1 - var / 2 + var * i) * (.74 + .46 * f))[..., None] + (hsh(np.round(i * 1e6), np.full_like(i, 3)) - .5)[..., None] * v(tint, tint * .2, -tint * .6); g = sm(d, .5, 1.3); a = mix(hexc(junta) * (.8 + .4 * pr(90, seed + 6))[..., None], a, g); h = sm(d, .3, 2.6) * 1.9 + f * 1.2; a = relevo(a, h, 1.0)
    return a, solta(a, sm(d, .4, 1.3), (c + r * 64 + 1) / 1000)
def tabua(seed, cor, larg=15, comp=64):
    """tábuas atravessadas, pontas irregulares"""
    c = np.floor(YY / (N / round(N / larg))); lg = N / round(N / larg); off = hsh(c, c * 0 + seed) * 60; x = XX + off; r = np.floor(x / comp) % (N // comp); fx = x % comp; fy = YY % lg; i = hsh(c, r, np.full_like(c, seed)); e = np.minimum(np.minimum(fx, comp - fx), np.minimum(fy, lg - fy)) + (pr(64, seed + 8) - .5) * .9
    gr = pr(8, seed + 2, 110) * .6 + pr(16, seed + 3, 220) * .4; a = hexc(cor) * ((.82 + .36 * i) * (.70 + .56 * gr))[..., None] + (i - .5)[..., None] * v(16, 2, -12); pg = np.hypot(np.minimum(fx, comp - fx) - 4, fy - lg / 2) < 1.1; a = np.where(pg[..., None], v(56, 46, 40), a); h = sm(e, .3, 2.2) * 1.8 + gr * 1.4; a = relevo(mix(v(42, 28, 18), a, sm(e, .4, 1.1)), h, .95)
    return a, solta(a, sm(e, .4, 1.1), (c + r * 64 + 1) / 1000)
def escolhe(L, frac, seed):
    r = np.random.default_rng(seed); return [s for s in L if r.random() < frac]
def folhas_caidas(img, n, seed, cores):
    def fn(r): x, y = r.uniform(0, N, 2); a = r.uniform(0, 6.28); L = r.uniform(2.5, 4.6); c = hexc(cores[r.integers(len(cores))]) * r.uniform(.75, 1.15); return x, y, [(0, 0, .6), (math.cos(a) * L * .5, math.sin(a) * L * .5, 2.6), (math.cos(a) * L, math.sin(a) * L, .3)], np.clip(c, 0, 255)
    return tracos(img, n, seed, fn)
def sulcos(img, s, prof=.16):
    """marcas de roda e de pés na terra"""
    w = np.sin((XX + pf(3, s, 2) * 60) / N * 2 * math.pi * 6) * .5 + .5; m = sm(w, .72, .95) * sm(pf(6, s + 3), .35, .6); return img * (1 - prof * m)[..., None]
def musgoso(img, s, cor, t=.55): m = sm(pf(6, s, 4), t, t + .12); return mix(img, hexc(cor) * (.65 + .6 * pr(110, s + 2))[..., None], m * .75)
E_ = {}   # id: (nome, base, pedras, limiar das pedras, terra em volta, capim na beirada, cor no mapa)
def ad(id, nome, base, L=(), lim=.43, halo='terra', capim=1, cor='#8a7a5c', junta=.9): E_[id] = (nome, base, list(L), lim, halo, capim, cor, junta)
def tudo2():
    chaoT = terra(31, '#80603c', '#a88458'); clara = terra(33, '#97784e', '#bd9c6c', .14); esc = terra(35, '#4c3a28', '#6e5640', .12)
    a, L = ped(15, 17, 111, '#a1957f', '#5e523a', var=.40, tint=20, jit=.66, gap=.10, alt=3.8, musgo='#74883e'); ad('antiga', 'Pedra antiga', mix(a * .55, chaoT * .8, .55), L, cor='#8f836a')
    a, L = laj(101, '#a59b88', '#5a5440', trinca=.3, linhas=(34, 42, 30, 38, 44, 34, 34), larg=(32, 64)); ad('praca', 'Laje da praça', mix(a * .5, chaoT * .75, .6), L, cor='#9d927d')
    a, L = ped(13, 14, 211, '#8f949c', '#3c3f45', var=.38, tint=10, jit=.6, gap=.09, alt=3.6); ad('cinza', 'Pedra cinza', mix(a * .5, esc, .5), L, cor='#7e838b')
    a, L = ped(24, 27, 221, '#7d7f86', '#33353a', var=.46, tint=14, jit=.42, gap=.11, alt=3.0, warp=.25); ad('paralelo', 'Paralelepípedo', mix(a * .45, esc * .9, .5), L, cor='#6b6d74')
    a, L = ped(9, 11, 231, '#5e7088', '#29323e', var=.36, tint=14, jit=.72, gap=.07, alt=3.2); ad('ardosia', 'Ardósia azul', mix(a * .45, esc * .85, .5), L, cor='#56677d')
    a, L = tijolo(241, '#ad5c42', '#5c4434'); ad('tijolo', 'Tijolo vermelho', mix(a * .5, chaoT * .8, .5), L, cor='#9a5641')
    a, L = tijolo(243, '#c2a06c', '#6a5638', 26, 13, .30, 14); ad('tijolo_claro', 'Tijolo claro', mix(a * .5, clara * .8, .5), L, cor='#b1935f')
    a, L = laj(251, '#cdbf9f', '#857758', trinca=.2, linhas=(30, 36, 30, 32, 36, 30, 32, 30), larg=(28, 52)); ad('nobre', 'Laje clara', mix(a * .55, clara * .85, .55), L, cor='#c0b18d')
    a, L = laj(261, '#e6dfd0', '#a89c84', trinca=0, linhas=(43, 42, 43, 43, 42, 43), larg=(40, 46), var=.10, tint=4); r = np.random.default_rng(5)
    for s in L:
        if r.random() < .16: s[3][..., :3] *= np.array([1.04, .84, .46])
    ad('marmore', 'Mármore com ouro', mix(a * .6, clara, .4), L, cor='#dcd3c0', capim=.4)
    a, L = ped(12, 13, 271, '#908c74', '#46552a', var=.34, tint=16, jit=.62, gap=.10, alt=3.8, musgo='#5f8a34'); ad('musgo', 'Pedra com musgo', musgoso(mix(a * .5, chaoT * .7, .5), 9, '#5b7d33', .42), L, capim=1.5, cor='#737856')
    a, L = ped(7, 8, 281, '#aaa08a', '#5e523a', var=.32, tint=16, jit=.55, gap=.20, alt=4.4, musgo='#74883e'); ad('pisantes', 'Pedras no gramado', None, L, .40, None, 1.2, '#7f8a5a', 0)
    a, L = ped(7, 8, 283, '#a89d86', '#5e523a', var=.32, tint=16, jit=.62, gap=.24, alt=4.2); ad('terra_pedra', 'Terra com pedras', chaoT, escolhe(L, .55, 3), .52, 'terra', 1, '#93744a', 1)
    ad('terra', 'Terra batida', chaoT, cor='#94734a'); ad('trilha', 'Trilha de carroça', sulcos(clara, 7, .22), cor='#a88a5c')
    ad('barro', 'Barro molhado', relevo(mix(hexc('#4a3423'), hexc('#70513a'), sm(pf(5, 291), .3, .7)), pf(9, 292, 4) * 9, .9) + (sm(pf(7, 293, 2), .60, .72) * 26)[..., None] * v(.8, .95, 1.1), cor='#5d4330', halo='terra')
    ad('areia', 'Caminho de areia', relevo(mix(v(196, 166, 112), v(226, 200, 146), sm(pf(4, 41), .3, .7)) * (.95 + .1 * pr(128, 42))[..., None], pf(5, 43, 3) * 6 + np.sin((YY + pf(3, 44, 2) * 90) * 2 * math.pi * 20 / N) * .5, .75), halo='areia', cor='#d2b27c')
    ad('cascalho', 'Cascalho', pedras(30, 34, 51, '#a09582', '#6b5a42', .5, 22, .8, .10, 2.4)[0], cor='#8a7d67')
    ad('cascalho_branco', 'Cascalho branco', pedras(34, 38, 53, '#d6d0c2', '#8f866f', .36, 8, .8, .10, 2.2)[0], cor='#c4bda9')
    ad('folhas', 'Folhas de outono', folhas_caidas(terra(37, '#6a4c2e', '#8c6a42'), 900, 5, ['#c8602a', '#d98a34', '#b8402a', '#e0b04a', '#8a5a2a', '#a8782e']), cor='#a8652f')
    ad('mata', 'Trilha da mata', folhas_caidas(musgoso(esc, 13, '#4c6a2c', .46), 260, 6, ['#5a7a30', '#7a8a3a', '#6a5a2a']), capim=1.6, cor='#4f4a2c')
    a, L = tabua(301, '#a87546'); ad('tabuas', 'Passarela de madeira', mix(a * .4, esc * .7, .6), L, .42, None, .8, '#96683d', .85)
    a, L = tabua(303, '#75503a', 17, 85); ad('tabuas_escuras', 'Madeira escura', mix(a * .4, esc * .6, .6), L, .42, None, .8, '#67462f', .85)
    a, L = ped(13, 15, 311, '#aeb6c4', '#8a97ac', var=.30, tint=6, jit=.62, gap=.12, alt=3.4); nv = neve(61); mk = sm(pf(7, 313, 3), .50, .62)
    for s in L: q = s[3]; q[..., :3] = q[..., :3] * .9 + 22
    ad('neve_pedra', 'Pedra com neve', nv * .93, escolhe(L, .82, 4), .43, 'neve', 0, '#c4ccda', 1); ad('neve_trilha', 'Trilha na neve', sulcos(neve(63) * np.array([.86, .90, .97]), 9, .14), halo='neve', capim=0, cor='#b9c6da')
    a, L = ped(11, 12, 321, '#4a4048', '#7a2c14', var=.40, tint=10, jit=.66, gap=.12, alt=4.0); lv = lava(91, n=12); ad('vulcanica', 'Pedra vulcânica', mix(esc * .6, lv, .55), L, .43, None, 0, '#5a3a34')
    a, L = ped(10, 11, 331, '#6a5a96', '#241a44', var=.40, tint=16, jit=.62, gap=.10, alt=3.6); r = np.random.default_rng(8)
    for s in L:   # algumas pedras têm uma runa acesa
        if r.random() < .34 and min(s[3].shape[:2]) > 26:
            h, w = s[3].shape[:2]; g = np.zeros((h, w), np.uint8); c = (w // 2, h // 2); R = int(min(h, w) * .22); k = r.integers(4)
            if k == 0: cv2.circle(g, c, R, 255, 2, cv2.LINE_AA); cv2.line(g, (c[0], c[1] - R - 3), (c[0], c[1] + R + 3), 255, 2, cv2.LINE_AA)
            if k == 1: cv2.polylines(g, [np.array([[c[0], c[1] - R], [c[0] + R, c[1] + R], [c[0] - R, c[1] + R]])], True, 255, 2, cv2.LINE_AA)
            if k == 2: cv2.line(g, (c[0] - R, c[1] - R), (c[0] + R, c[1] + R), 255, 2, cv2.LINE_AA); cv2.line(g, (c[0] + R, c[1] - R), (c[0] - R, c[1] + R), 255, 2, cv2.LINE_AA)
            if k == 3: cv2.ellipse(g, c, (R, R), 0, 30, 300, 255, 2, cv2.LINE_AA); cv2.circle(g, c, 2, 255, -1)
            gl = cv2.GaussianBlur(g, (0, 0), 3).astype(np.float32) / 255; s[3][..., :3] += gl[..., None] * v(90, 60, 200) * 1.3; m = (g / 255.)[..., None]; s[3][..., :3] = s[3][..., :3] * (1 - m) + v(206, 178, 255) * m
    ad('arcana', 'Pedra arcana com runas', mix(a * .4, v(34, 24, 62), .6), L, capim=.3, cor='#5f5088')
    a, L = laj(341, '#6a6670', '#26242c', trinca=.5, linhas=(34, 42, 30, 38, 44, 34, 34), larg=(32, 64)); ad('sombria', 'Laje sombria', mix(a * .45, esc * .55, .5), L, capim=.3, cor='#55515c')
    a, L = ped(16, 18, 351, '#b99a78', '#6a5438', var=.55, tint=60, jit=.6, gap=.10, alt=3.0); ad('mosaico', 'Mosaico colorido', mix(a * .5, clara * .85, .5), L, cor='#a98f74')
    return E_
if __name__ == '__main__':
    J = sys.argv[1]; so = sys.argv[2:]; os.makedirs(J + '/assets/estrada', exist_ok=True); tudo2(); M = {}
    for i, (k, (nome, base, L, lim, halo, cap, cor, jn)) in enumerate(E_.items()):
        im, P = monta(np.zeros((NN, NN, 3)) if base is None else fino(np.clip(base, 0, 255), i), L); im.save(f'{J}/assets/estrada/{k}.webp', quality=84, method=5, alpha_quality=90); M[k] = dict(i=i, n=nome, c=cor, lim=lim, halo=halo, capim=cap, junta=0 if base is None else jn, p=P)
        print(k, im.size, len(P), os.path.getsize(f'{J}/assets/estrada/{k}.webp') // 1024, 'KB')
    ch = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
    with open(J + '/js/data/estradas.js', 'w') as f:
        f.write('/* =====================================================================\n   ESTRADAS NATURAIS — gerado por ferramentas_arte/pintura/estradas.py\n   n = nome · c = cor no minimapa · lim = quanto a pedra resiste na beirada\n   halo = terra em volta · capim = quanto mato nasce na beirada\n   p = pedras soltas: [centro x, centro y, x, y, larg, alt na imagem, canto x, canto y]\n   ===================================================================== */\nconst ESTRADAS = {\n')
        for k, m in M.items(): f.write(f"  {k}: " + json.dumps({'ch': ch[m['i']], **m}, ensure_ascii=False, separators=(',', ':')) + ',\n')
        f.write("};\nconst ESTRADA_LIST = Object.values(ESTRADAS), ESTRADA_CH = {}; for (const k in ESTRADAS) { ESTRADAS[k].id = k; ESTRADA_CH[ESTRADAS[k].ch] = ESTRADAS[k] }\n")
