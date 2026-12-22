"""Pintor de cenário de Reinos de Aldor (código e arte originais).
Modelos 3D próprios → luz de sol, sombra, oclusão e textura de material em 4× → redução para pixel art suave."""
import math, subprocess, sys, os, numpy as np, cv2
from PIL import Image
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'r3d'))
from core import Scene, rot_x, rot_y, rot_z, look_axis
BIN = '/home/claude/arte/sdf2'; SS = 4
EL = math.radians(30); U = np.array([0, math.cos(EL), -math.sin(EL)]); D = np.array([0, -math.sin(EL), -math.cos(EL)]); VIEW = -D
SOL = np.array([-.58, .74, .50]); SOL /= np.linalg.norm(SOL); HALF = SOL + VIEW; HALF /= np.linalg.norm(HALF)
QUENTE = np.array([1.16, 1.02, .80]); CEU = np.array([.40, .47, .60]); REBATE = np.array([.20, .16, .09])
def v(*a): return np.array(a, float)
def hexc(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float)
def sm(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def hsh(*k):
    h = np.zeros_like(np.asarray(k[0]), dtype=np.int64)
    for i, a in enumerate(k): h = (h * 1664525 + np.asarray(a).astype(np.int64) * [73856093, 19349663, 83492791, 2654435][i % 4] + 1013904223) & 0xffffffff
    h = (h ^ (h >> 15)) * 2246822519 & 0xffffffff; h = (h ^ (h >> 13)) * 3266489917 & 0xffffffff; return ((h ^ (h >> 16)) & 0xffffff) / 0xffffff
def ruido(x, y, z=0., s=0):
    x, y = np.asarray(x, float), np.asarray(y, float); z = np.broadcast_to(np.asarray(z, float), x.shape)
    i, j, k = np.floor(x), np.floor(y), np.floor(z); f, g, h = x - i, y - j, z - k; f, g, h = (t * t * (3 - 2 * t) for t in (f, g, h)); o = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): o = o + hsh(i + a, j + b, k + c, np.full_like(i, s)) * (f if a else 1 - f) * (g if b else 1 - g) * (h if c else 1 - h)
    return o
def fbm(x, y, z=0., s=0, n=3): return sum(ruido(np.asarray(x) * 2 ** i, np.asarray(y) * 2 ** i, np.asarray(z) * 2 ** i, s + i) * .5 ** i for i in range(n)) / sum(.5 ** i for i in range(n))
def celula(x, y, s=0, jit=.8):
    """voronoi: distância à borda e número da pedra"""
    i, j = np.floor(x), np.floor(y); b1 = np.full(x.shape, 9.); b2 = b1.copy(); idn = np.zeros(x.shape)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            ci, cj = i + a, j + b; px = ci + .5 + (hsh(ci, cj, np.full_like(ci, s)) - .5) * jit; py = cj + .5 + (hsh(ci, cj, np.full_like(ci, s + 7)) - .5) * jit
            d = np.hypot(x - px, y - py); m = d < b1; b2 = np.where(m, b1, np.minimum(b2, d)); b1 = np.where(m, d, b1); idn = np.where(m, hsh(ci, cj, np.full_like(ci, s + 13)), idn)
    return b2 - b1, idn

PAL = { 'leaf': '#648f38', 'leaf2': '#4f7a33', 'leafd': '#3f6a34', 'leafd2': '#33572e', 'leafl': '#86a344', 'leafy': '#a0b444', 'pine': '#3f7a48', 'pine2': '#2f6540', 'bark': '#7a5638', 'bark2': '#5a3f2a', 'grass': '#6fa03a', 'grass2': '#94b84c',
  'stone': '#948b7c', 'stone2': '#7a7268', 'stonel': '#b8ad98', 'marble': '#ddd4c2', 'marble2': '#c0b6a4', 'wood': '#96643a', 'wood2': '#744a2a', 'woodl': '#b58450', 'plank': '#a8743f', 'dark': '#2c2320', 'black': '#231e22',
  'iron': '#5e5c60', 'steel': '#a9abb0', 'gold': '#e0a83a', 'brass': '#c08a3a', 'rope': '#c8a468', 'cloth_r': '#b5392c', 'cloth_w': '#ead9b8', 'cloth_b': '#40589c', 'cloth_g': '#47803e', 'cloth_p': '#7c4688', 'cloth_o': '#cf7f28',
  'canvas': '#dcc79c', 'hay': '#d2a544', 'soil': '#6a4628', 'soil2': '#573820', 'water': '#4a8a9c', 'g_water': '#7ec4cc', 'plaster': '#d9c193', 'plaster2': '#c8ac7c', 'timber': '#6b4527', 'g_win': '#ffc65c', 'winf': '#573821', 'clay': '#b8643a', 'potc': '#b96c3e',
  'bone': '#e2d6b4', 'web': '#d8d8e0', 'snow': '#eef2f6', 'g_fire': '#ffa030', 'g_fire2': '#ffe070', 'g_red': '#ff5a45', 'g_purple': '#b878ff', 'g_cyan': '#6adcf4', 'g_green': '#7cee74', 'g_gold': '#ffd860', 'red': '#cc3a30', 'blue': '#4a6cc4', 'yellow': '#f0c23c', 'pink': '#ee8cae',
  'white': '#f6efdf', 'purple': '#9a62c8', 'orange': '#ee8a34', 'cherry': '#f2a6bf', 'cherry2': '#df86a6', 'apple': '#d8402c', 'moss': '#6a8a34', 'telha': '#8a6a48', 'palha': '#b8924e', 'reboco': '#d9c193', 'muro': '#8f8676', 'gradeira': '#6b4527' }
TIPO = {}
for ks, t in (('leaf leaf2 leafd leafd2 leafl leafy pine pine2 grass grass2 cherry cherry2 moss', 'folha'), ('bark bark2', 'casca'), ('wood wood2 woodl plank timber winf gradeira', 'madeira'), ('stone stone2 stonel marble marble2', 'pedra'), ('muro', 'muro'), ('telha', 'telha'), ('palha', 'palha'), ('hay rope', 'feno'),
              ('cloth_r cloth_w cloth_b cloth_g cloth_p cloth_o canvas', 'pano'), ('iron steel gold brass', 'metal'), ('soil soil2', 'terra'), ('plaster plaster2 reboco', 'reboco'), ('clay potc', 'barro'), ('snow', 'neve')):
    for k in ks.split(): TIPO[k] = t

def material(tipo, q, L, n, pid, ps, sz):
    """devolve (variação de cor N×3, altura do relevo). q = posição no mundo, L = posição na peça, sz = meia-medida da peça"""
    rp = hsh(pid, np.full_like(pid, 3)); one = np.ones(len(q)); h = 0 * one; c = one.copy(); tin = np.zeros((len(q), 3))
    x, y, z = q.T
    if tipo == 'madeira':
        ax = np.argmax(sz, 1); al = np.take_along_axis(L, ax[:, None], 1)[:, 0]; o1 = np.take_along_axis(L, ((ax + 1) % 3)[:, None], 1)[:, 0]; o2 = np.take_along_axis(L, ((ax + 2) % 3)[:, None], 1)[:, 0]
        wob = ruido(al * .11, o1 * .3, pid * 3.1, 2) * 2.2; g = ruido(al * .09, (o1 + wob) * 1.15, o2 * 1.15 + pid * 5, 4); f = ruido(al * .3, o1 * 2.6, o2 * 2.6 + pid * 9, 5)
        c = .74 + .30 * g + .20 * f; h = g * .9 + f * .5; no = sm(ruido(al * .16, o1 * .35, pid * 2., 8), .80, .9); c *= 1 - .3 * no; c *= .86 + .28 * rp; tin[:, 0] += (rp - .5) * 10; tin[:, 2] -= (rp - .5) * 8
    elif tipo == 'casca':
        g = ruido(np.arctan2(L[:, 0], L[:, 2]) * 3.2 + ruido(x * .1, y * .12, z * .1, 1) * 3, y * .13, 0, 6); f = fbm(x * .5, y * .22, z * .5, 7); r = 1 - np.abs(g - .5) * 2
        c = .62 + .5 * f + .16 * (1 - r); h = -r ** 3 * 2.2 + f * 1.4; m = sm(fbm(x * .1, y * .08, z * .1, 9), .55, .7) * .5; tin += m[:, None] * v(-14, 16, -14)
    elif tipo == 'pedra':
        f = fbm(x * .11, y * .13, z * .11, 11, 4); g = ruido(x * .9, y * .9, z * .9, 12); cr = np.abs(fbm(x * .07 + 9, y * .08, z * .07, 13, 3) - .5); cr = 1 - sm(cr, 0, .018)
        c = (.70 + .52 * f + .10 * (g - .5)) * (.88 + .26 * rp) * (1 - .35 * cr); h = f * 4.2 + g * .35 - cr * 1.0; tin += ((rp - .5)[:, None]) * v(14, 4, -10); m = sm(fbm(x * .05, y * .06, z * .05, 14), .58, .72) * np.clip(n[:, 1] * 1.4 + .2, 0, 1); c *= 1 - .1 * m; tin += m[:, None] * v(-26, 6, -34)
    elif tipo == 'muro':
        u = np.where(np.abs(n[:, 0]) > .7, z, x); vv = np.where(np.abs(n[:, 1]) > .7, z, y); w = (ruido(u * .09, vv * .09, 0, 21) - .5) * 1.0
        e, i = celula(u / 11 + w * .4, vv / 7.4 + w * .4, 22, .62); f = fbm(u * .2, vv * .2, 0, 23); b = sm(e, .03, .30); c = np.where(e < .07, .42, (.62 + .34 * b) * (.80 + .42 * i) * (.8 + .4 * f)); h = b * 3.0 + f * 1.5
        tin += (i - .5)[:, None] * v(18, 4, -16); m = sm(fbm(u * .05, vv * .06, 0, 24) + .18 * sm(12 - y, 0, 12), .56, .7); tin += m[:, None] * v(-28, 4, -34)
    elif tipo == 'telha':
        u, w = L[:, 0], L[:, 1]; P = 8.6; r = np.floor(w / P); fr = w / P - r; off = hsh(r, r * 0 + 31) * 9 + (r % 2) * 5; wd = 9.5; cu = (u + off) / wd + (ruido(u * .05, r, pid, 32) - .5) * .5; ci = np.floor(cu); fu = cu - ci; i = hsh(ci, r, pid)
        cut = .10 + .10 * hsh(ci, r, pid + 5); beira = sm(fr, cut - .06, cut + .02); gap = sm(np.minimum(fu, 1 - fu), .02, .11)
        g = ruido(u * 1.1, w * .16, pid + i * 9, 33); c = (.70 + .50 * i) * (.82 + .3 * g) * (.55 + .45 * gap) * np.where(fr < cut, .42, 1.12 - .30 * fr); h = (1 - fr) * 3.2 * beira + gap * 1.2 + g * .5
        tin += (i - .5)[:, None] * v(22, 6, -14); m = sm(fbm(u * .045, w * .05, pid, 34) + .10 * i, .58, .72); c = c * (1 + .08 * m); c = c * (1 - .22 * m); tin += m[:, None] * v(-24, 8, -20)
    elif tipo == 'palha':
        u, w = L[:, 0], L[:, 1]; P = 15.; fr = (w + ruido(u * .22, 0 * u, pid, 41) * 5) / P; r = np.floor(fr); fr -= r; g = ruido(u * 1.5 + ruido(u * .1, w * .1, 0, 44) * 4, w * .10, r, 42); f = ruido(u * 3., w * .22, r, 43)
        c = (.62 + .46 * g + .22 * f) * (1.12 - .34 * fr) * np.where(fr < .1, .55, 1); h = (1 - fr) * 3.4 + g * 1.8 + f * .8
    elif tipo == 'feno':
        g = ruido(L[:, 0] * .4 + ruido(x * .2, y * .2, z * .2, 1) * 5, L[:, 1] * 1.6, L[:, 2] * 1.1, 45); f = ruido(x * 1.8, y * .5, z * .5, 46); c = .62 + .48 * g + .28 * f; h = g * 2 + f
    elif tipo == 'pano':
        f = ruido(x * .16, y * .05, z * .1, 51); g = ruido(x * 1.6, y * 1.6, z * 1.6, 52); c = .82 + .26 * f + .10 * (g - .5); h = f * 2.4 + g * .15
    elif tipo == 'terra':
        f = fbm(x * .22, y * .22, z * .22, 53); g = ruido(x * .7, y * .7, z * .7, 54); c = .55 + .5 * f + .35 * g; h = f * 3 + g * 1.4
    elif tipo == 'reboco':
        f = fbm(x * .05, y * .06, z * .05, 55, 4); g = fbm(x * .5, y * .5, z * .5, 56, 2); c = .80 + .26 * f + .12 * (g - .5); s = sm(26 + 14 * ruido(x * .08, x * 0, z * .08, 57) - y, 0, 22); c *= 1 - .22 * s; tin += s[:, None] * v(4, 0, -6); h = g * .9 + f
    elif tipo == 'metal':
        f = fbm(x * .3, y * .3, z * .3, 58); c = .78 + .36 * f; h = f * .8
    elif tipo == 'barro':
        f = fbm(x * .12, y * .4, z * .12, 59); c = .80 + .34 * f; h = f * 1.2
    elif tipo == 'folha':
        e, i = celula(x * .24 + z * .1, y * .24 - z * .12, 61, .9); c = (.62 + .46 * sm(e, 0, .5)) * (.8 + .4 * i); h = sm(e, 0, .6) * 2.4; tin += (i - .5)[:, None] * v(26, 12, -8)
    elif tipo == 'neve':
        f = fbm(x * .1, y * .1, z * .1, 62); c = .94 + .1 * f; h = f * 3
    else:
        f = ruido(x * .3, y * .3, z * .3, 63); c = .9 + .18 * f; h = f * .5
    return c, h, tin

FORCA = {'folha': .8, 'madeira': .75, 'metal': .3, 'pano': .8, 'telha': 1.0, 'muro': 1.1, 'pedra': .9}
def pinta(sc, W, H, foot=4, pal=None, ss=SS, contorno=.62, brilho=1.0, cru=False, cristal=False, vortice=None):
    """desenha a cena e devolve RGBA em tamanho 1× (premultiplicado certinho)"""
    txt = [f'{W * ss} {H * ss} {ss} {W / 2} {H - foot} 30', str(len(sc.groups))] + [f'{k}' for _, k in sc.groups] + [str(len(sc.prims))]
    for (tp, g, sb, a, b, r, rr, m) in sc.prims: txt.append(' '.join(str(q) for q in (tp, g, sb, *[f'{w:.4f}' for w in (*a, *b, *r, rr, *m)])))
    o = subprocess.run([BIN], input='\n'.join(txt).encode(), capture_output=True).stdout; hh, ww = H * ss, W * ss
    B = np.frombuffer(o, np.float32).reshape(hh, ww, 8); gid = B[..., 0].astype(int); hit = gid >= 0; dep = np.where(hit, B[..., 1], 1e4).astype(np.float32)
    sh, ao = (cv2.resize(cv2.resize(B[::2, ::2, k], (ww, hh), interpolation=cv2.INTER_LINEAR), None, fx=1, fy=1) for k in (5, 6))
    ph = cv2.GaussianBlur(hit.astype(np.float32), (0, 0), 1.6) + 1e-4; sh = cv2.GaussianBlur(np.where(hit, sh, 0).astype(np.float32), (0, 0), 1.6) / ph; ao = cv2.GaussianBlur(np.where(hit, ao, 0).astype(np.float32), (0, 0), 1.6) / ph
    jj, ii = np.nonzero(hit); u = (ii + .5) / ss - W / 2; w = (H - foot) - (jj + .5) / ss
    pos = u[:, None] * v(1, 0, 0) + w[:, None] * U + (B[jj, ii, 1] - 420)[:, None] * D; n = B[jj, ii, 2:5].astype(float); g = gid[jj, ii]; pid = B[jj, ii, 7].astype(int)
    PA = np.array([p[3] for p in sc.prims]); PM = np.array([np.array(p[7]).reshape(3, 3) for p in sc.prims]); PS = np.array([(p[5] if p[0] not in (2, 6) else (p[5][0], np.linalg.norm(np.array(p[4]) - p[3]) / 2, p[5][0])) for p in sc.prims], float)
    for i, p in enumerate(sc.prims):
        if p[0] in (2, 6): PM[i] = look_axis(np.array(p[4]) - p[3])
        if p[0] == 5: PS[i] = (p[5][0], p[5][1], p[5][0])
        if p[0] == 0: PS[i] = (p[5][0],) * 3
    Lc = np.einsum('nji,nj->ni', PM[pid], pos - PA[pid]); alb = np.zeros((len(g), 3)); alt = np.zeros((hh, ww), np.float32); glow = np.zeros(len(g)); met = np.zeros(len(g)); fo = np.ones(len(g)); hv = np.zeros(len(g)); P2 = {**PAL, **(pal or {})}
    for gi, (nm, _) in enumerate(sc.groups):
        m = g == gi
        if not m.any(): continue
        nm0 = nm.split(':')[0]; base = hexc(P2[nm] if nm in P2 else P2[nm0]); t = TIPO.get(nm0, 'liso')
        c, h, tin = material(t, pos[m], Lc[m], n[m], pid[m].astype(float), None, PS[pid[m]]); alb[m] = np.clip(base * c[:, None] + tin, 4, 255); hv[m] = h; fo[m] = FORCA.get(t, 1)
        if nm.startswith('g_'): glow[m] = 1; alb[m] = base
        if t == 'metal': met[m] = .7
    alt[jj, ii] = hv; alt = cv2.GaussianBlur(alt, (0, 0), .7); gx = cv2.Sobel(alt, cv2.CV_32F, 1, 0, ksize=3)[jj, ii] / 8 * ss; gy = -cv2.Sobel(alt, cv2.CV_32F, 0, 1, ksize=3)[jj, ii] / 8 * ss
    er = cv2.erode(hit.astype(np.uint8), np.ones((3, 3), np.uint8))[jj, ii]; dd = cv2.morphologyEx(dep, cv2.MORPH_GRADIENT, np.ones((3, 3)))[jj, ii]; gm = cv2.morphologyEx(gid.astype(np.float32), cv2.MORPH_GRADIENT, np.ones((3, 3)))[jj, ii]; ok = (er > 0) & (dd < 2.5) & (gm == 0); k = np.where(ok, .55 * fo, 0)
    n = n - (np.clip(gx, -1.6, 1.6) * k)[:, None] * v(1, 0, 0) - (np.clip(gy, -1.6, 1.6) * k)[:, None] * U; n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-6)
    s = sh[jj, ii]; a = ao[jj, ii]; dif = np.clip(n @ SOL, 0, 1) * s; ceu = (.55 + .45 * n[:, 1]) * a; reb = np.clip(.5 - .5 * n[:, 1], 0, 1) * a
    # cavidade: compara a profundidade com a média ao redor (pincelada clara nas quinas, escura nos cantos)
    db = cv2.GaussianBlur(np.where(hit, dep, 0).astype(np.float32), (0, 0), 5) / (cv2.GaussianBlur(hit.astype(np.float32), (0, 0), 5) + 1e-4); cav = np.clip((db[jj, ii] - dep[jj, ii]) * .09, -.32, .22)
    luz = dif[:, None] * QUENTE * 1.02 + ceu[:, None] * CEU * .95 + reb[:, None] * REBATE; col = alb * luz * (1 + cav)[:, None] * brilho
    sp = np.clip(n @ HALF, 0, 1) ** 24 * met * s; col += sp[:, None] * 190
    if cristal:   # cristal: facetas, borda clara e miolo profundo
        ph_ = np.arctan2(n[:, 0], n[:, 2]); ph_ = np.round(ph_ / (math.pi / 3)) * (math.pi / 3) + .25; nf = np.stack([np.sin(ph_) * .92, n[:, 1] * .8 + .1, np.cos(ph_) * .92], 1); nf /= np.linalg.norm(nf, axis=1, keepdims=True); l = np.clip(nf @ SOL, -.3, 1); q = pos[:, 1]; st = ruido(pos[:, 0] * .25 + pos[:, 1] * .16, pos[:, 1] * .05, 0, 77)
        cc = alb * (.34 + .72 * np.clip(l, 0, 1) + .20 * st + .10 * sm(q, 0, 60))[:, None] + (sm(l, .72, .95) * 90 + sm(st, .72, .85) * 34)[:, None]; col = np.where(glow[:, None] > 0, np.clip(cc, 0, 255), col); glow = glow * 0
    if vortice:
        ox, oy = vortice; X = pos[:, 0] - ox; Y = (pos[:, 1] - oy) * .82; r_ = np.hypot(X, Y); an = np.arctan2(Y, X); w = .5 + .5 * np.sin(an * 3 + r_ * .16 + ruido(X * .06, Y * .06, 0, 5) * 3); w2 = .5 + .5 * np.sin(an * 5 - r_ * .22 + 2); k_ = np.clip(w * .6 + w2 * .25 + .5 * np.exp(-(r_ / 16) ** 2), 0, 1.2); m_ = (glow > 0) & (pos[:, 2] < -9) & (np.abs(X) < 44); vc = np.stack([40 + 190 * k_ ** 2, 20 + 150 * k_ ** 2.6, 90 + 165 * k_ ** 1.1], 1); alb = np.where(m_[:, None], np.clip(vc, 0, 255), alb)
    vv = np.clip(n @ VIEW, 0, 1); col = np.where(glow[:, None] > 0, np.clip(alb * (.72 + .5 * vv[:, None]) + 80 * vv[:, None] ** 6, 0, 255), col)
    # contorno escuro só na borda externa e linhas entre peças
    img = np.zeros((hh, ww, 4), np.float32); img[jj, ii, :3] = col; img[jj, ii, 3] = 255
    ds = cv2.distanceTransform(hit.astype(np.uint8), cv2.DIST_L2, 5)[jj, ii]; e = (1 - sm(ds, ss * .55, ss * 1.15)) * contorno * (1 - glow * .6); mi = cv2.erode(dep, np.ones((ss + 1, ss + 1)))[jj, ii]; lin = sm(dep[jj, ii] - mi, 1.8, 5) * .42 * (1 - glow)
    img[jj, ii, :3] = np.clip(img[jj, ii, :3], 0, 255) * (1 - np.maximum(e, lin))[:, None] + (np.maximum(e, lin))[:, None] * np.clip(alb * .20 + v(10, 4, 4), 0, 255)
    if cru: return img, dict(pos=pos, jj=jj, ii=ii, hit=hit)
    return reduz(img, ss)
def reduz(img, ss=SS, nit=.55):
    """4× → 1×: média com alfa premultiplicado, borda firme e nitidez"""
    H, W = img.shape[:2]; a = img[..., 3:4] / 255; pm = np.concatenate([img[..., :3] * a, a], -1).astype(np.float32); o = cv2.resize(pm, (W // ss, H // ss), interpolation=cv2.INTER_AREA); al = o[..., 3]; rgb = o[..., :3] / np.maximum(al, 1e-4)[..., None]
    b = cv2.GaussianBlur(o, (0, 0), .8); br = b[..., :3] / np.maximum(b[..., 3:4], 1e-4); rgb = np.where(al[..., None] > .1, rgb + (rgb - br) * nit, rgb); al = sm(al, .18, .72)
    return Image.fromarray(np.dstack([np.clip(rgb, 0, 255), al * 255]).astype(np.uint8), 'RGBA')
def sombra_chao(im, foot, forca=.34, comp=.42, alt=1.0, borra=2.4, base=True):
    """junta a sombra no chão (sol vindo da esquerda). devolve (imagem maior, sobras: esquerda, cima, direita, baixo)"""
    a = np.array(im); H, W = a.shape[:2]; pr = int(H * comp) + 8; pb = 8; al = a[..., 3].astype(np.float32) / 255; fy = H - foot
    M = np.float32([[1, -comp, comp * fy + 0], [0, -.16 * alt, fy * (1 + .16 * alt) - 2]]); M[1] = [0, .16 * alt, fy * (1 - .16 * alt) + 0]
    s = cv2.warpAffine(al, M, (W + pr, H + pb), flags=cv2.INTER_LINEAR); s = cv2.GaussianBlur(s, (0, 0), borra) * forca
    if base:
        col = np.nonzero(al[max(0, fy - 7):fy + 1].max(0) > .5)[0]
        if len(col): c0, c1 = col[0], col[-1]; yy, xx = np.mgrid[0:H + pb, 0:W + pr]; r = np.hypot((xx - (c0 + c1) / 2) / ((c1 - c0) / 2 + 5), (yy - fy + 1) / 5.5); s = np.maximum(s, np.clip(1.15 - r, 0, 1) * .5)
    out = np.zeros((H + pb, W + pr, 4), np.float32); out[..., 3] = s; A = np.zeros_like(out); A[:H, :W] = a / 255.; ta = A[..., 3:4]; oa = ta + out[..., 3:4] * (1 - ta); rgb = (A[..., :3] * ta + np.array([.05, .05, .09]) * out[..., 3:4] * (1 - ta)) / np.maximum(oa, 1e-4)
    return Image.fromarray((np.dstack([rgb, oa]) * 255).astype(np.uint8), 'RGBA')
