"""Árvores, arbustos, capim e pedras da cidade em HD (2×).
Parte do desenho atual de cada peça (mesma silhueta, cor, sombra e tamanho) e pinta por cima
folha por folha, agulha por agulha e veio por veio. Uso: python3 cidade_hd.py <pasta assets>"""
import json, sys, zlib
import numpy as np, cv2
from PIL import Image

K, S = 2, 4  # escala final e escala de pintura
AA = cv2.LINE_AA

def tipo(n):
    if n.startswith(('pine', 'xtree')): return 'pinho'
    if n.startswith(('oak', 'big', 'tall', 'maple', 'cherry', 'apple')): return 'arvore'
    if n.startswith('bush'): return 'arbusto'
    if n.startswith(('mixed', 'tgrass')): return 'capim'
    if n.startswith(('rcluster', 'boulder', 'mboulder')): return 'pedra'
    return None

def ruido(h, w, passo, rng):
    a = rng.random((h // passo + 2, w // passo + 2)).astype(np.float32)
    return cv2.resize(a, (w + passo, h + passo), interpolation=cv2.INTER_CUBIC)[:h, :w]

def folha(img, x, y, ang, comp, larg, cor, sombra=True):
    """folha em ponta, com metade clara, nervura e a sombrinha embaixo"""
    d = np.array([np.cos(ang), np.sin(ang)]); n = np.array([-d[1], d[0]]); p = np.array([x, y])
    def forma(desl=0):
        pts = [p - d * comp * .5, p - d * comp * .15 + n * larg * .5, p + d * comp * .2 + n * larg * .38,
               p + d * comp * .55, p + d * comp * .2 - n * larg * .38, p - d * comp * .15 - n * larg * .5]
        return np.round((np.array(pts) + desl) * 8).astype(np.int32)
    cor = np.clip(cor, 0, 255)
    if sombra: cv2.fillConvexPoly(img, forma((S * .5, S * .8)), [float(v) * .45 for v in cor], AA, 3)
    cv2.fillConvexPoly(img, forma(), [float(v) for v in cor], AA, 3)
    lado = n if (n[0] + n[1]) < 0 else -n  # a luz vem de cima, da esquerda
    m = np.round(np.array([p - d * comp * .4, p + lado * larg * .42, p + d * comp * .5]) * 8).astype(np.int32)
    cv2.fillConvexPoly(img, m, [min(255, float(v) * 1.17 + 6) for v in cor], AA, 3)
    a, b = np.round((p - d * comp * .4) * 8).astype(int), np.round((p + d * comp * .45) * 8).astype(int)
    cv2.line(img, tuple(a), tuple(b), [float(v) * .72 for v in cor], max(1, S // 3), AA, 3)

def pintar(orig, nome):
    """orig: RGBA do desenho atual; devolve RGBA em K vezes o tamanho"""
    rng = np.random.default_rng(zlib.crc32(nome.encode()))
    t = tipo(nome); h0, w0 = orig.shape[:2]; h, w = h0 * S, w0 * S
    o = orig.astype(np.float32); al = o[..., 3] / 255
    corpo0 = (al > .82).astype(np.float32)
    # corpo (opaco) e sombra no chão (transparente) são ampliados separados
    somb = cv2.resize(o[..., 3] * (1 - corpo0), (w, h), interpolation=cv2.INTER_CUBIC).clip(0, 200)
    corpo = cv2.GaussianBlur(cv2.resize(corpo0, (w, h), interpolation=cv2.INTER_CUBIC), (0, 0), S * .35)
    corpo = np.clip((corpo - .5) * 3 + .5, 0, 1)
    rgb0 = o[..., :3] * corpo0[..., None]
    def borrado(sig):  # cor local do desenho atual, sem puxar o preto de fora
        a = cv2.GaussianBlur(rgb0, (0, 0), sig); b = cv2.GaussianBlur(corpo0, (0, 0), sig)
        return cv2.resize(a / np.maximum(b, 1e-3)[..., None], (w, h), interpolation=cv2.INTER_CUBIC)
    local = borrado(.9); largo = borrado(2.2)
    base = np.clip(borrado(.45), 0, 255).astype(np.uint8)
    R, G, B = o[..., 0], o[..., 1], o[..., 2]
    verde0 = (G >= R * .97) & (G > B * .92) & (corpo0 > 0)
    if nome.startswith('cherry'): verde0 = (R > G + 14) & (B > G - 4) & (corpo0 > 0)
    verde = cv2.resize(verde0.astype(np.uint8), (w, h), interpolation=cv2.INTER_NEAREST) > 0
    img = base.copy()
    ys, xs = np.nonzero(corpo > .5)
    if not len(ys): return None
    cx, cy = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2
    masc = corpo.copy()

    if t in ('arvore', 'arbusto', 'pinho'):
        vr = verde & (corpo > .5)
        img[vr] = (img[vr] * .76).astype(np.uint8)  # fundo escuro entre as folhas
        passo = {'arvore': 2.6, 'arbusto': 2.2, 'pinho': 1.9}[t] * S
        P = []
        for gy in np.arange(ys.min(), ys.max() + 1, passo):
            for gx in np.arange(xs.min(), xs.max() + 1, passo):
                x, y = gx + rng.uniform(-.5, .5) * passo, gy + rng.uniform(-.5, .5) * passo
                xi, yi = int(np.clip(x, 0, w - 1)), int(np.clip(y, 0, h - 1))
                if vr[yi, xi]: P.append((x, y, xi, yi))
        rng.shuffle(P)
        P.sort(key=lambda p: (p[1] // (9 * S) if t == 'pinho' else local[p[3], p[2]].sum() // 70))
        for x, y, xi, yi in P:
            cor = local[yi, xi] * rng.uniform(.96, 1.3)
            cor = cor + np.array((8, 6, -6)) * rng.uniform(-1, 1)
            if t == 'pinho':
                lado = np.clip((x - cx) / (w * .3), -1, 1)
                ang = np.pi / 2 - lado * .85 + rng.uniform(-.3, .3)
                folha(img, x, y, ang, rng.uniform(5.5, 8) * S, rng.uniform(1.2, 1.7) * S, cor)
            else:
                ang = np.arctan2(y - cy, x - cx) * .55 + np.pi / 2 * .45 + rng.uniform(-.8, .8)
                tam = rng.uniform(.85, 1.25)
                folha(img, x, y, ang, 4.6 * S * tam, 2.7 * S * tam, cor)
        # folhinhas que escapam da silhueta, para a borda não ficar lisa
        cont, _ = cv2.findContours((corpo > .5).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
        alfa = (masc * 255).astype(np.uint8)
        for c in cont:
            for i in range(0, len(c), int(2.4 * S)):
                x, y = c[i][0]
                if not verde[y, x]: continue
                ang = np.arctan2(y - cy, x - cx) + rng.uniform(-.7, .7)
                if t == 'pinho': ang = np.pi / 2 - np.clip((x - cx) / (w * .3), -1, 1) * 1.1 + rng.uniform(-.2, .2)
                q = (x + np.cos(ang) * .7 * S, y + np.sin(ang) * .7 * S)
                comp, lg = (6 * S, 1.3 * S) if t == 'pinho' else (3.8 * S, 2.3 * S)
                folha(img, *q, ang, comp, lg, local[y, x] * rng.uniform(.8, 1.15), False)
                folha(alfa, *q, ang, comp, lg, np.array((255, 255, 255)), False)
        masc = np.maximum(masc, (alfa > 120).astype(np.float32) * np.maximum(masc, alfa / 255))
        # frutas, flores e enfeites: ficam por cima, redondos e com brilho
        if nome.startswith(('apple', 'xtree')):
            viv = ((o[..., :3].max(-1) - o[..., :3].min(-1) > 80) & (R + G > 230) | (R > G * 1.5) & (R > 120)
                   | (B > G + 30) & (B > 130)) & (corpo0 > 0) & ~((G > R * 1.1) & (G > B * 1.1))
            n_, lab, st, cen = cv2.connectedComponentsWithStats(viv.astype(np.uint8))
            for i in range(1, n_):
                if st[i, 4] < 2: continue
                cor = np.median(o[..., :3][lab == i], 0); r = max(1.3, np.sqrt(st[i, 4] / np.pi)) * S
                x, y = (cen[i] + .5) * S
                if st[i, 4] > 22 and nome.startswith('xtree') and cen[i][1] < np.nonzero(corpo0)[0].min() + 14:  # a estrela do topo
                    a = -np.pi / 2 + np.arange(10) * np.pi / 5; rr = np.where(np.arange(10) % 2, r * .55, r * 1.35)
                    pts = np.round(np.stack([x + np.cos(a) * rr, y + np.sin(a) * rr], 1)).astype(np.int32)
                    cv2.fillPoly(img, [pts], [float(v) for v in cor], AA); cv2.polylines(img, [pts], True, (150, 100, 20), 2, AA)
                    a2 = np.zeros((h, w), np.uint8); cv2.fillPoly(a2, [pts], 255, AA); masc = np.maximum(masc, a2 / 255)
                    continue
                for dx, rr, k in ((0, 1.0, .55), (-.1, .86, 1.0), (-.28, .5, 1.3)):
                    cv2.circle(img, (int(x + dx * r), int(y + dx * r)), int(r * rr), [min(255, float(v) * k) for v in cor], -1, AA)
                cv2.circle(img, (int(x - r * .35), int(y - r * .35)), max(2, int(r * .22)), (255, 255, 250), -1, AA)
        # casca do tronco
        tronco = (~verde) & (corpo > .5) & (largo[..., 0] > largo[..., 2] + 12) & (np.indices((h, w))[0] > cy)
        ty, tx = np.nonzero(tronco)
        if len(ty) > 40 and t == 'arvore':
            tela = img.copy()
            for i in rng.choice(len(ty), min(len(ty) // (S * S * 2), 500)):
                x, y = int(tx[i]), int(ty[i]); c = local[y, x] * (rng.uniform(.5, .75) if rng.random() < .6 else rng.uniform(1.2, 1.4))
                cv2.line(tela, (x, y), (int(x + rng.uniform(-1, 1) * S), int(y + rng.uniform(2, 6) * S)), [float(v) for v in np.clip(c, 0, 255)], max(1, S // 2), AA)
            img[tronco] = tela[tronco]

    elif t == 'capim':
        img = (base * .7).astype(np.uint8); alfa = np.zeros((h, w), np.uint8)
        flor = (~verde) & (corpo > .5)
        base_y = ys.max()
        for x in np.arange(xs.min(), xs.max(), 1.15 * S):
            col = np.nonzero(corpo[:, int(x)] > .5)[0]
            if not len(col): continue
            topo = col.min(); xb = x + rng.uniform(-1, 1) * S
            alt = max(3 * S, (base_y - topo) * rng.uniform(.6, 1.05)); curva = (x - cx) * .35 + rng.uniform(-3, 3) * S
            u = np.linspace(0, 1, 9)
            pts = np.stack([xb + curva * u ** 2, col.max() - alt * u], 1)
            lg = (1 - u) * 1.0 * S + .3
            poli = np.round(np.concatenate([pts - np.c_[lg, lg * 0], (pts + np.c_[lg, lg * 0])[::-1]])).astype(np.int32)
            yi = int(np.clip(col.max() - alt * .5, 0, h - 1))
            cor = [float(v) for v in np.clip(local[yi, int(x)] * rng.uniform(.8, 1.3), 0, 255)]
            cv2.fillPoly(img, [poli], cor, AA); cv2.fillPoly(alfa, [poli], 255, AA)
            cv2.polylines(img, [np.round(pts).astype(np.int32)], False, [min(255, v * 1.25) for v in cor], max(1, S // 3), AA)
        n_, lab, st, cen = cv2.connectedComponentsWithStats(flor.astype(np.uint8))
        for i in range(1, n_):
            if st[i, 4] < S * S: continue
            x, y = cen[i]; cor = np.median(base[lab == i], 0)
            if not (cor.max() - cor.min() > 50 or cor.min() > 150): continue
            for a in np.arange(5) * 2 * np.pi / 5:
                p = (int(x + np.cos(a) * 1.3 * S), int(y + np.sin(a) * 1.3 * S))
                cv2.circle(img, p, int(1.1 * S), [float(v) for v in np.clip(cor * 1.1, 0, 255)], -1, AA); cv2.circle(alfa, p, int(1.1 * S), 255, -1, AA)
            cv2.circle(img, (int(x), int(y)), int(.8 * S), (250, 205, 70), -1, AA)
        masc = alfa / 255.0

    elif t == 'pedra':
        nitido = np.clip(cv2.resize(o[..., :3] * corpo0[..., None] + largo_orig(o, corpo0) * (1 - corpo0[..., None]), (w, h), interpolation=cv2.INTER_LANCZOS4), 0, 255)
        graos = (ruido(h, w, S, rng) - .5) * 34 + (ruido(h, w, S * 3, rng) - .5) * 30 + (ruido(h, w, S * 9, rng) - .5) * 22
        v = cv2.GaussianBlur(nitido, (0, 0), 2.5)
        img = np.clip(nitido + (nitido - v) * .9 + graos[..., None], 0, 255).astype(np.uint8)
        area = corpo.sum() / S / S
        for _ in range(int(area / 900) + 1):  # rachaduras finas com a beirada clara
            i = rng.integers(len(ys)); p = np.array([xs[i], ys[i]], float); a = rng.uniform(.3, 2.8); L = [p.copy()]
            for _k in range(rng.integers(4, 9)):
                a += rng.uniform(-.7, .7); p += np.array([np.cos(a), np.sin(a)]) * 2.6 * S; L.append(p.copy())
            L = np.round(np.array(L)).astype(np.int32)
            cor = local[int(np.clip(L[0][1], 0, h - 1)), int(np.clip(L[0][0], 0, w - 1))]
            cv2.polylines(img, [L + (S // 2, S // 2)], False, [float(v) for v in np.clip(cor * 1.1, 0, 255)], S // 2, AA)
            cv2.polylines(img, [L], False, [float(v) for v in cor * .62], max(1, int(S * .45)), AA)
        my, mx = np.nonzero(verde & (corpo > .5))
        if len(my):
            for i in rng.choice(len(my), min(len(my) // (S * S * 3), 900)):
                x, y = mx[i], my[i]
                folha(img, x, y, rng.uniform(0, 6.28), 2.6 * S, 1.6 * S, local[y, x] * rng.uniform(.85, 1.25))

    # contorno escuro e fino, como o resto do desenho
    masc = np.clip(masc, 0, 1).astype(np.float32)
    dentro = cv2.erode(masc, np.ones((S + 1, S + 1), np.uint8))
    borda = np.clip(masc - dentro, 0, 1)[..., None]
    img = (img * (1 - borda * .5)).astype(np.float32)
    # junta a sombra do chão por baixo
    sa = somb / 255 * (1 - masc); fa = masc + sa
    pm = img * masc[..., None] + np.array((18, 16, 26), np.float32) * sa[..., None]
    pm = cv2.resize(pm, (w0 * K, h0 * K), interpolation=cv2.INTER_AREA); fa = cv2.resize(fa, (w0 * K, h0 * K), interpolation=cv2.INTER_AREA)
    out = np.dstack([pm / np.maximum(fa, 1e-3)[..., None], fa * 255])
    out[fa < .012] = 0
    return np.clip(out, 0, 255).astype(np.uint8)

def largo_orig(o, corpo0):
    a = cv2.GaussianBlur(o[..., :3] * corpo0[..., None], (0, 0), 2); b = cv2.GaussianBlur(corpo0, (0, 0), 2)
    return a / np.maximum(b, 1e-3)[..., None]

if __name__ == '__main__':
    pasta = sys.argv[1]
    R = json.load(open(pasta + '/city.json'))['rects']
    atlas = np.array(Image.open(pasta + '/city_atlas.webp').convert('RGBA'))
    feitos = {}
    for n, r in R.items():
        if not tipo(n): continue
        f = [r[0] - r[4], r[1] - r[5], r[2] + r[4] + r[6], r[3] + r[5] + r[7]] if len(r) > 4 else r
        x, y, w, h = f
        p = pintar(atlas[y:y + h, x:x + w], n)
        if p is not None: feitos[n] = p
    W = 2048; x = y = linha = 0; pos = {}
    for n in sorted(feitos, key=lambda n: -feitos[n].shape[0]):
        h, w = feitos[n].shape[:2]
        if x + w > W: x, y, linha = 0, y + linha + 2, 0
        pos[n] = [x, y, w, h]; x += w + 2; linha = max(linha, h)
    out = np.zeros((y + linha, W, 4), np.uint8)
    for n, (x, y, w, h) in pos.items(): out[y:y + h, x:x + w] = feitos[n]
    Image.fromarray(out).save(pasta + '/hd/cidade.webp', quality=88, method=6, alpha_quality=92)
    json.dump({'k': K, 'rects': pos}, open(pasta + '/hd/cidade.json', 'w'), separators=(',', ':'))
    print(len(pos), 'peças', out.shape[1], 'x', out.shape[0])
