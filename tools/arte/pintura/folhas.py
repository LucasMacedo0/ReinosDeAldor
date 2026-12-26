"""Árvores, arbustos e capim: cada folha é pintada uma a uma (arte original)."""
import math, numpy as np, cv2
from pintura import *
def poly(img, pts, col): cv2.fillConvexPoly(img, np.round(np.asarray(pts) * 8).astype(np.int32), tuple(float(c) for c in col), cv2.LINE_AA, 3)
FORMA = {'folha': [(0, -1), (.42, -.45), (.5, .1), (.3, .6), (0, 1), (-.3, .6), (-.5, .1), (-.42, -.45)], 'fina': [(0, -1), (.2, -.2), (.14, .7), (0, 1), (-.14, .7), (-.2, -.2)], 'petala': [(0, -1), (.6, -.5), (.62, .3), (0, .9), (-.62, .3), (-.6, -.5)]}
def folhagem(img, blobs, OX, OY, cor, rng, tam=3.4, dens=1.0, forma='folha', centro=None, raio=None, sombra=.5, quente='#d6d060', cai=.35, ss=SS):
    """blobs = [(x, y, z, r)] em unidades do jogo; img = BGRA? não: RGBA float 4×"""
    LV = []; base = hexc(cor); qh = hexc(quente); C = np.mean([b[:3] for b in blobs], 0) if centro is None else np.array(centro, float); R = raio or max(np.linalg.norm(np.array(b[:3]) - C) + b[3] for b in blobs)
    for bi, (x, y, z, r) in enumerate(blobs):
        n = int(dens * 11 * r * r / (tam * tam)) + 8; d = rng.normal(size=(n, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); d = d[(d @ VIEW) > -.25]; bt = rng.uniform(-.17, .15)
        for q in d:
            rr = r * rng.uniform(.80, 1.06); p = np.array([x, y, z]) + q * rr; N = p - C; N /= np.linalg.norm(N) + 1e-6; nn = q * .62 + N * .38; l = float(np.clip(nn @ SOL, -1, 1)); fund = (p - C) @ VIEW / R
            LV.append((p @ VIEW + rng.uniform(-1, 1), p, q, l + bt, fund, rng.random()))
    LV.sort(key=lambda t: t[0]); tot = len(LV)
    # miolo escuro
    for (x, y, z, r) in blobs:
        cxy = (OX + x) * ss, (OY - (y * U[1] + z * U[2])) * ss; cv2.ellipse(img, (int(cxy[0]), int(cxy[1])), (int(r * .92 * ss), int(r * .92 * ss)), 0, 0, 360, (*np.clip(base * .30 + v(2, 4, 10), 0, 255), 255.), -1, cv2.LINE_AA)
    F = np.array(FORMA[forma])
    for (_, p, q, l, fund, h) in LV:
        sx = (OX + p[0]) * ss; sy = (OY - (p[1] * U[1] + p[2] * U[2])) * ss; lum = .40 + .74 * max(0, l) ** 1.0 * (.78 + .22 * fund) + .16 * max(0, q[1]) + .10 * fund; lum *= rng.uniform(.84, 1.14)
        c = base * lum; k = np.clip((lum - .82) * 1.0, 0, .55); c = c * (1 - k) + qh * lum * k * .95; f = max(0, .62 - lum); c = c * (1 - f * .5) + np.array([26, 52, 62]) * f * .8; c = c + v(1, .3, -.5) * (h - .5) * 26
        an = math.atan2(q[0] * 1.0, -(q[1] * U[1] + q[2] * U[2]) + cai) + rng.uniform(-.7, .7); s = tam * ss * rng.uniform(.75, 1.2); ca, sa = math.cos(an), math.sin(an); fl = 1 - .35 * abs(rng.normal()) * .6
        P = np.stack([F[:, 0] * s * fl, F[:, 1] * s], 1); P = np.stack([P[:, 0] * ca - P[:, 1] * -sa * -1, P[:, 0] * sa + P[:, 1] * ca], 1)
        poly(img, P * 1.10 + (sx + ss * .25, sy + ss * .45), (*np.clip(c * .50, 0, 255), 255)); poly(img, P * .95 + (sx, sy), (*np.clip(c, 0, 255), 255))
        if lum > .95 and h > .5: poly(img, P * .45 + (sx - ss * .2, sy - ss * .3), (*np.clip(c * 1.16 + 8, 0, 255), 255))
def tela(W, H, ss=SS): return np.zeros((H * ss, W * ss, 4), np.float32)
def sobre(a, b):
    """b por cima de a (4×)"""
    al = b[..., 3:4] / 255; o = a.copy(); ta = a[..., 3:4] / 255; oa = al + ta * (1 - al); o[..., :3] = (b[..., :3] * al + a[..., :3] * ta * (1 - al)) / np.maximum(oa, 1e-4); o[..., 3:4] = oa * 255; return o
def borda(img, k=.55, ss=SS):
    h = img[..., 3] > 127; d = cv2.distanceTransform(h.astype(np.uint8), cv2.DIST_L2, 5); e = (1 - sm(d, ss * .4, ss * 1.1)) * k * h; img[..., :3] *= (1 - e)[..., None]; return img
def tronco(W, H, foot, h, r0, r1, galhos=(), seed=1, cor='#7a5638', torto=6):
    rng = np.random.default_rng(seed); sc = Scene(); g = sc.group('bark', 3.0); K = dict(k=3.0); p = v(0, -2, 0); n = 5; pts = [p]
    for i in range(1, n + 1): pts.append(v(rng.uniform(-1, 1) * torto * i / n, h * i / n, rng.uniform(-1, 1) * 2))
    for i in range(n): a = r0 + (r1 - r0) * i / n; b = r0 + (r1 - r0) * (i + 1) / n; sc.cone('bark', pts[i], pts[i + 1], a, b, **K)
    for a in np.linspace(.2, 2 * math.pi, 6)[:-1] + rng.uniform(-.3, .3, 5): L = r0 * rng.uniform(1.9, 2.8); sc.cone('bark', v(0, r0 * .9, 0), v(math.cos(a) * L, -1, math.sin(a) * L * .8), r0 * .55, r0 * .16, **K)
    for (y, dx, dy, dz, r) in galhos: q = pts[min(n, int(y * n))]; sc.cone('bark', q, q + v(dx, dy, dz), r, r * .45, **K)
    im, _ = pinta(sc, W, H, foot, {'bark': cor}, cru=True); return im, pts[-1]
def arvore(seed, W, H, copa, rx, ry, cor='#6a9c38', quente='#d8d45a', r0=6, tam=3.6, nb=11, fruta=None, forma='folha', casca='#7a5638', foot=8, dens=1., vao=.0):
    """árvore redonda: copa em vários tufos com luz, sombra e galhos aparecendo"""
    rng = np.random.default_rng(seed); G = [(.55, -rx * .45, copa * .28, 2, r0 * .5), (.6, rx * .5, copa * .25, -2, r0 * .5), (.8, -rx * .2, copa * .3, 4, r0 * .4)]
    T, top = tronco(W, H, foot, copa * .95, r0, r0 * .55, G, seed, casca, r0 * .7); img = tela(W, H); B = []; cy = copa + ry * .55
    for i in range(nb):
        a = i / nb * 2 * math.pi + rng.uniform(-.25, .25); rr = rng.uniform(.52, .74); r = min(rx, ry) * rng.uniform(.36, .50); B.append((math.cos(a) * rx * rr, cy + math.sin(a) * ry * rr * 1.0, rng.uniform(-.3, .45) * rx * .6, r))
    for i in range(max(3, nb // 3)): B.append((rng.uniform(-.35, .35) * rx, cy + rng.uniform(-.25, .5) * ry, rx * rng.uniform(.35, .6), min(rx, ry) * rng.uniform(.38, .5)))
    fund = tela(W, H); OY = H - foot; folhagem(fund, [(b[0] * 1.0, b[1] - 3, b[2] - rx * .4, b[3] * 1.02) for b in B[:nb]], W / 2, OY, '#%02x%02x%02x' % tuple(int(c * .80) for c in hexc(cor)), rng, tam, dens * .5, forma, (0, cy, 0), rx * 1.2, quente=cor)
    folhagem(img, B, W / 2, OY, cor, rng, tam, dens, forma, (0, cy, 0), rx * 1.25, quente=quente)
    if fruta:
        for i in range(fruta[1]):
            b = B[rng.integers(len(B))]; q = rng.normal(size=3); q /= np.linalg.norm(q); q[2] = abs(q[2]); p = np.array(b[:3]) + q * b[3] * .9; sx, sy = (W / 2 + p[0]) * SS, (OY - p[1] * U[1] - p[2] * U[2]) * SS; r = fruta[2] * SS; c = hexc(fruta[0])
            cv2.circle(img, (int(sx + 1), int(sy + 2)), int(r * 1.15), (*(c * .35), 255.), -1, cv2.LINE_AA); cv2.circle(img, (int(sx), int(sy)), int(r), (*(c * .95), 255.), -1, cv2.LINE_AA); cv2.circle(img, (int(sx - r * .3), int(sy - r * .35)), max(1, int(r * .4)), (*np.clip(c * 1.2 + 50, 0, 255), 255.), -1, cv2.LINE_AA)
    # sombra da copa no tronco
    m = cv2.GaussianBlur(np.roll(img[..., 3], int(9 * SS), 0), (0, 0), 10) / 255; T[..., :3] *= (1 - .55 * m)[..., None]
    return reduz(borda(sobre(sobre(fund, T), img)))
def pinheiro(seed, W, H, alt, rb, cor='#3f7a48', quente='#a8c060', foot=7, neve=False, casca='#6a4a30'):
    rng = np.random.default_rng(seed); T, _ = tronco(W, H, foot, alt * .5, 4.6, 3, (), seed, casca, 1); img = tela(W, H); OY = H - foot; n = 9; base = hexc(cor); qh = hexc(quente)
    for i in range(n):
        f = i / (n - 1); y = alt * (.17 + .80 * f); r = rb * (1 - f) ** .82 + 3.2; m = int(26 + r * 3.0)
        A = sorted(rng.uniform(0, 2 * math.pi, m), key=lambda a: math.sin(a))
        for camada in (1.0, .72, .45):
            for a in A:
                z = math.sin(a); x = math.cos(a); L = r * camada * rng.uniform(.82, 1.1); p0 = v(x * L * .35, y + 7 * (1.1 - camada), z * L * .35); p1 = v(x * L, y - 5 - r * .16 + 6 * (1 - camada) + rng.uniform(-2, 2), z * L)
                a0 = np.array([W / 2 + p0[0], OY - p0 @ U]) * SS; a1 = np.array([W / 2 + p1[0], OY - p1 @ U]) * SS; nrm = np.array([x * .8, .55, z * .8]); l = max(0, nrm @ SOL / np.linalg.norm(nrm)); lum = (.42 + .78 * l + .16 * z + .10 * (1 - camada)) * rng.uniform(.82, 1.15) * (.86 + .2 * f)
                c = base * lum; k = np.clip(lum - .85, 0, .5); c = c * (1 - k) + qh * lum * k + (rng.uniform(-8, 8), 0, 0); d = a1 - a0; pn = np.array([-d[1], d[0]]) / (np.linalg.norm(d) + 1e-4) * SS * 1.9
                if neve and lum > .72 and z > -.5: c = np.array([222, 232, 242]) * min(1.05, .55 + lum * .5)
                pg = [a0 - pn * .6, a0 + pn * .6, (a0 + a1) / 2 + pn, a1, (a0 + a1) / 2 - pn]; poly(img, np.array(pg) + (SS * .2, SS * .8), (*np.clip(c * .46, 0, 255), 255)); poly(img, pg, (*np.clip(c, 0, 255), 255))
    m = cv2.GaussianBlur(np.roll(img[..., 3], int(7 * SS), 0), (0, 0), 8) / 255; T[..., :3] *= (1 - .5 * m)[..., None]; return reduz(borda(sobre(T, img)))
def arbusto(seed, W, H, w, h, cor, quente='#d0d058', flores=None, nf=9, tam=2.7, fr=1.7, foot=4):
    rng = np.random.default_rng(seed); img = tela(W, H); B = []; OY = H - foot; nb = 4 + int(w / 7)
    for i in range(nb): x = (i / (nb - 1) - .5) * 2 * w * .66; B.append((x, h * .42 + (1 - (x / w) ** 2) * h * .42 * rng.uniform(.8, 1.15), rng.uniform(-3, 4), h * rng.uniform(.38, .5)))
    folhagem(img, B, W / 2, OY, cor, rng, tam, 1.1, centro=(0, h * .35, -2), raio=w, quente=quente)
    if flores:
        for i in range(nf):
            b = B[rng.integers(len(B))]; q = rng.normal(size=3); q /= np.linalg.norm(q); q[2] = abs(q[2]); q[1] = abs(q[1]) * .8; p = np.array(b[:3]) + q * b[3]; flor(img, (W / 2 + p[0]) * SS, (OY - p @ U) * SS, fr * SS * rng.uniform(.85, 1.15), hexc(PAL.get(flores[i % len(flores)], flores[i % len(flores)])), rng)
    return reduz(borda(img, .45))
def flor(img, x, y, r, c, rng, np_=5):
    a0 = rng.uniform(0, 6)
    for k in range(np_): a = a0 + k * 2 * math.pi / np_; q = (int(x + math.cos(a) * r * .75 + 1), int(y + math.sin(a) * r * .65 + 2)); cv2.circle(img, q, int(r * .62), (*(c * .42), 255.), -1, cv2.LINE_AA)
    for k in range(np_): a = a0 + k * 2 * math.pi / np_; q = (int(x + math.cos(a) * r * .75), int(y + math.sin(a) * r * .65)); cv2.circle(img, q, int(r * .55), (*np.clip(c * (1.06 - .25 * math.sin(a)), 0, 255), 255.), -1, cv2.LINE_AA)
    cv2.circle(img, (int(x), int(y)), max(1, int(r * .36)), (238., 196., 70., 255.), -1, cv2.LINE_AA)
def capim(seed, W, H, w, h, n, cor='#6fa03a', quente='#c8cc62', foot=4, larg=1.5, flores=None, img=None, x0=0, curva=.5, ss=SS):
    rng = np.random.default_rng(seed); novo = img is None; img = tela(W, H) if novo else img; OY = H - foot; base = hexc(cor); qh = hexc(quente)
    for i in range(n):
        x = np.clip(rng.normal(0, .45), -1, 1) * w + x0; dz = i / n * 5 - 3; L = h * rng.uniform(.5, 1) * (1 - .35 * abs((x - x0) / w)); bend = ((x - x0) / w * .5 + rng.normal(0, .3)) * L * curva; P0 = np.array([W / 2 + x, OY + dz * .5]); lum = rng.uniform(.62, 1.12) * (.72 + .28 * i / n); c0 = base * .42; pr = P0; lw = larg * rng.uniform(.8, 1.2)
        for s in range(1, 7):
            t = s / 6; q = P0 + np.array([bend * t * t, -L * (t - .18 * t * t * abs(bend) / max(L, 1))]); c = c0 * (1 - t) + (base * (1 - t * .45) + qh * t * .45) * lum * t + base * .25 * lum; a = lw * (1 - (s - 1) / 6.2); b = lw * (1 - s / 6.2)
            pg = np.array([pr + (-a, 0), pr + (a, 0), q + (b, 0), q + (-b, 0)]) * SS; poly(img, pg + (SS * .5, SS * .3), (*np.clip(c * .5, 0, 255), 255)) if s < 6 else 0; poly(img, pg, (*np.clip(c, 0, 255), 255)); pr = q
        if flores and i % 3 == 0: flor(img, pr[0] * SS, pr[1] * SS, 1.7 * SS, hexc(PAL.get(flores[i // 3 % len(flores)])), rng)
    return reduz(borda(img, .4), ss) if novo else img
