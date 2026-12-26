"""Chão da Vila Aurora (mesmo traçado, pintura nova)."""
from chao import *; from folhas import capim, flor, folhagem, tela, borda; import json, sys
def grande0(h, w, esc, k=4, s=0):
    r = np.random.default_rng(s); o = np.zeros((h, w), np.float32); a = 1.; t = 0
    for _ in range(k):
        g = r.random((int(h / esc) + 3, int(w / esc) + 3)).astype(np.float32); u = cv2.resize(g, None, fx=esc, fy=esc, interpolation=cv2.INTER_CUBIC); o += u[:h, :w] * a; t += a; a *= .5; esc = max(2, esc / 2)
    return np.clip(o / t, 0, 1)
def mistura(a, b, m):
    """a·(1−m) + b·m por faixas, sem estourar a memória"""
    b = np.broadcast_to(b, a.shape)
    for y in range(0, a.shape[0], 256): q = m[y:y + 256][..., None].astype(np.float32); a[y:y + 256] = a[y:y + 256] * (1 - q) + b[y:y + 256] * q
    return a
def chao_cidade(grid, TX, faixa=None):
    """faixa=(y0, y1): pinta só essas linhas (a cidade em HD não cabe inteira na memória)"""
    H, W = grid.shape; IH, IW = H * 32 * K, W * 32 * K; ya, yb = (max(0, faixa[0] - 200), min(IH, faixa[1] + 200)) if faixa else (0, IH); FH = yb - ya; corta = lambda z: z[ya:yb].copy() if faixa else z; grande = lambda h, w, e, k=4, s=0: corta(grande0(h, w, e * K, k, s)); G, F, Dd, S, C, WA, SA, CB, DK = range(9); f32 = np.float32
    tl = lambda k: np.tile(np.roll(TX[k], -(ya % NN), 0), (FH // NN + 1, IW // NN + 1, 1))[:FH, :IW].astype(f32); up = lambda m, s=0: corta(cv2.GaussianBlur(cv2.resize(m.astype(f32), (IW, IH), interpolation=cv2.INTER_NEAREST), (0, 0), s * K) if s else cv2.resize(m.astype(f32), (IW, IH), interpolation=cv2.INTER_NEAREST)); M3 = mistura
    n1 = grande(IH, IW, 260, 4, 1); n2 = grande(IH, IW, 90, 4, 2); n3 = grande(IH, IW, 18, 3, 3); n4 = grande(IH, IW, 34, 3, 5); sm3 = lambda x, a, b: sm(x, a, b).astype(f32)
    img = tl('grama'); q = sm3(n1 * .6 + n2 * .4, .36, .66); img *= (.84 + .30 * q)[..., None] * (1 + (n2 - .5)[..., None] * np.array([.30, .04, -.22], f32))
    seca = sm3(n2 * .6 + n1 * .4, .58, .72) * .55; img = M3(img, tl('grama_seca'), seca * sm3(n3, .30, .62))      # manchas secas
    bar = sm3(n4 * .55 + n2 * .45, .60, .69) * up(grid == G, 14); img = M3(img, tl('terra') * .98, bar * sm3(n3, .25, .6) * .85)      # terra aparecendo
    img = M3(img, tl('floresta') * 1.05, sm3(up(grid == F, 34) + (n2 - .5) * 1.1 + (n4 - .5) * .4, .34, .62))
    dur = np.isin(grid, [S, CB])
    # terra ao lado das ruas (grama pisada)
    img = M3(img, tl('terra'), sm3(up(dur, 11) + (n4 - .5) * .75, .22, .50) * .9 * (1 - up(grid == WA, 4)))
    img = M3(img, tl('areia'), sm3(up(np.isin(grid, [SA, WA]), 14) + (n4 - .5) * .6, .30, .46)); m = sm3(up(grid == Dd, 12) + (n4 - .5) * .85 + (n3 - .5) * .25, .36, .54); sul = sm3(np.sin((n2 * 9 + n4 * 2) * 3), .6, 1) * .15; img = M3(img, tl('terra') * (1.02 - sul)[..., None], m)
    # água: margem úmida, espuma, raso → fundo
    wa = up(grid == WA, 13) + (n4 - .5) * .5 + (n3 - .5) * .14; img *= (1 - .42 * sm3(wa, .26, .47))[..., None]; mw = sm3(wa, .475, .51); fund = sm3(up(grid == WA, 26), .55, .95)
    ag = M3(tl('agua') * 1.10 + 6, tl('agua_funda') * 1.05, fund); ag = M3(ag, np.array([150, 142, 98], f32) * np.ones_like(ag), (1 - sm3(wa, .5, .66)) * .45); img = M3(img, ag, mw)
    for a, b, k in ((.50, .010, .75), (.575, .012, .38), (.66, .012, .2)): img += (np.exp(-((wa + (n3 - .5) * .10 - a) / b) ** 2) * k * sm3(n3, .25, .5) * 90)[..., None] * np.array([1, 1.02, .95], f32)
    # ruas: cada pedra existe inteira ou não existe (borda gasta natural)
    def rua(nm, sel, a, soma=0):
        nonlocal img
        e, i, cx, cy = a; T_ = lambda z: np.tile(np.roll(z, -(ya % NN), 0), (FH // NN + 1, IW // NN + 1))[:FH, :IW]; ox = (np.arange(IW) // NN * NN)[None, :]; oy = (np.arange(ya, yb) // NN * NN - ya)[:, None]; X = np.clip(T_((cx * K).astype(f32)) + ox, 0, IW - 1).astype(np.int32); Y = np.clip(T_((cy * K).astype(f32)) + oy, 0, FH - 1).astype(np.int32)
        mk = up(sel, 8) + (n4 - .5) * .62 + (n3 - .5) * .2; m = (mk[Y, X] > .43).astype(f32); m = m * sm3(T_(e.astype(f32)), .05, .10) + sm3(mk, .50, .62) * (1 - sm3(T_(e.astype(f32)), .05, .10)); sh = cv2.GaussianBlur(np.roll(m, (2 * K, K), (0, 1)), (0, 0), 1.4 * K); img *= (1 - .34 * sh)[..., None]; img = M3(img, tl(nm) * (.90 + .22 * n2)[..., None], np.clip(m, 0, 1))
    P = pedras(15, 17, 111, '#a1957f', '#5e523a', .40, 20, .66, .10, 3.8, '#74883e')[1:]; rua('calcamento', dur, P)
    # praça central: lajes grandes, com meio-fio de pedra
    praca = np.zeros_like(grid, bool); ys, xs = np.nonzero(grid == S); praca[22:48, 36:65] = grid[22:48, 36:65] == S; av = (grid == S) & ~praca
    tem_praca = praca.any(); mp = up(praca); mp = (cv2.GaussianBlur(mp, (0, 0), 3 * K) + (n3 - .5) * .10 > .5).astype(f32); mp = cv2.GaussianBlur(mp, (0, 0), .7 * K); sh = cv2.GaussianBlur(np.roll(mp, (4 * K, 3 * K), (0, 1)), (0, 0), 3 * K); img *= (1 - .45 * sh * (1 - mp))[..., None]; pl = M3(tl('laje'), tl('laje_m'), sm3(n2 * .6 + n4 * .4, .50, .62)) * (.88 + .26 * n2)[..., None]; img = M3(img, pl, mp)
    d = cv2.distanceTransform((mp > .5).astype(np.uint8), cv2.DIST_L2, 5) / f32(K); mf = ((d > .5) & (d < 13)).astype(f32); yy = (np.arange(ya, yb, dtype=f32) / K)[:, None]; xx = (np.arange(IW, dtype=f32) / K)[None, :]; g = np.minimum((xx + 0) % 34, (yy + 0) % 34) < 1.6; bev = sm3(d, .5, 3) * sm3(13 - d, 0, 2.5); c = np.array([186, 172, 142], f32) * (.72 + .34 * bev + .16 * (n3 - .5))[..., None] * np.where(g & (d < 13), .62, 1)[..., None]; img = M3(img, c, mf)
    # rosa dos ventos incrustada na praça (só quando a praça existe)
    if tem_praca:
        cx, cy = 50.5 * 32, 36.5 * 32; r = np.hypot(xx - cx, (yy - cy) / .9); an = np.arctan2((yy - cy) / .9, xx - cx); est = np.abs(((an / math.pi * 8 + .5) % 1) - .5) * 2; anel = lambda a, b: sm3(r, a - 1, a + 1) * sm3(b + 1 - r, 0, 2)
        ge = tl('laje_clara'); esc = tl('laje_escura'); img = M3(img, ge * 1.0, anel(150, 250) * .92); img = M3(img, esc * 1.05, np.clip(anel(238, 250) + anel(150, 160), 0, 1)); raio = sm3(1 - est - (r - 160) / 78, .0, .06) * anel(161, 237); lu = ge.mean(-1, keepdims=True) / 190; img = M3(img, np.array([184, 122, 66], f32) * lu ** 1.3 * (.8 + .4 * n3)[..., None], raio * .80); img = M3(img, np.array([92, 60, 36], f32), (sm3(1 - est - (r - 160) / 78, -.08, 0) * (1 - sm3(1 - est - (r - 160) / 78, .0, .05))) * anel(161, 237) * .8)
    dk = up(grid == DK); img = M3(img, tl('deque'), dk); s = cv2.GaussianBlur(np.roll(dk, (5 * K, 4 * K), (0, 1)), (0, 0), 2 * K) * (1 - dk); img *= (1 - .45 * s)[..., None]
    # tufos de capim na beira das ruas, da praça e da mata; flores, folhas e pedras soltas
    rng = np.random.default_rng(9); big = {}; dn = cv2.distanceTransform((up(np.isin(grid, [G, F, Dd])) > .5).astype(np.uint8), cv2.DIST_L2, 5) / f32(K); wm = mw > .3; pat = []
    for i in range(26): pat.append(np.array(capim(i, 28, 24, 8, 8 + i % 7, 14, ['#62883a', '#527632', '#7c9444'][i % 3], foot=3, flores=(None if i % 7 else (['white', 'yellow'], ['pink', 'white'], ['purple', 'white'])[i % 3]), ss=SS // K), dtype=f32))
    def cola(a, x, y):
        h, w = a.shape[:2]; x0 = x - w // 2; y0 = y - h + 3 * K
        if x0 < 0 or y0 < 0 or x0 + w > IW or y0 + h > FH: return
        al = a[..., 3:4] / 255; R_ = img[y0:y0 + h, x0:x0 + w]; sh_ = np.roll(al, (K, 2 * K), (0, 1)) * .22; R_ *= 1 - sh_; R_[:] = R_ * (1 - al) + a[..., :3] * al
    pts = rng.integers(0, [IW, IH], (52000, 2)) if K == 1 else rng.integers(0, [IW // K, IH // K], (52000, 2)) * K; pts = pts[np.argsort(pts[:, 1])]
    sorte = rng.random(len(pts)) if faixa else None; qual = rng.integers(0, 26, len(pts)) if faixa else None
    for n_, (x, y) in enumerate(pts):
        y -= ya
        if y < 0 or y >= FH: continue
        if wm[y, x] or mp[y, x] > .2 or dk[y, x] > 0: continue
        de = dn[y, x]; pr_ = .75 if 0 < de < 11 else (.13 if de >= 11 else .025); pr_ *= .3 + 1.2 * float(n4[y, x])
        if m[y, x] > .5: pr_ *= .25
        if (sorte[n_] if faixa else rng.random()) < pr_: cola(pat[qual[n_] if faixa else rng.integers(26)], int(x), int(y))
    if faixa: img = img[faixa[0] - ya:faixa[1] - ya]
    return np.clip(img, 0, 255).astype(np.uint8)
def sem_ruas(grid):
    """v35: o fundo não tem mais ruas; elas são uma camada do jogo (js/engine/estradas.js) que o ADM edita"""
    g = grid.copy(); g[np.isin(g, [2, 3, 7])] = 0; return g
if __name__ == '__main__':
    J = json.load(open('/home/claude/aldor4/assets/city.json')); T = tudo(); im = chao_cidade(np.array([[int(c) for c in r] for r in J['grid']]), T); Image.fromarray(im).save('/tmp/pt/city.png'); Image.fromarray(im[22 * 32 - 200:22 * 32 + 1000, 14 * 32:14 * 32 + 1500]).save('/tmp/pt/c1.png'); Image.fromarray(im).resize((1600, 1248), Image.LANCZOS).save('/tmp/pt/c0.jpg')
    
