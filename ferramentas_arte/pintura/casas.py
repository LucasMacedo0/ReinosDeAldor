"""Casas, templo e castelo: modelos novos (arte original)."""
from folhas import *
R = math.radians
def agua(sc, g, a, b, larg, esp=2.2, M0=None, nome=None):
    """painel de telhado: vai da beira (a) até a cumeeira (b); larg = meia largura ao longo da casa"""
    d = b - a; L = np.linalg.norm(d); y = d / L; t = v(1, 0, 0) if abs(d[0]) < 1e-6 else v(0, 0, 1); z = np.cross(t, y)
    if z[1] < 0: t = -t; z = np.cross(t, y)
    M = np.stack([t, y, z], 1); sc.box(g, (a + b) / 2, (larg, L / 2, esp), rr=.6, M=M); return M
def madeira_h(sc, x0, x1, y, z, e=2.2, p=1.6, g='timber'): sc.box(g, v((x0 + x1) / 2, y, z), (abs(x1 - x0) / 2, e, p), rr=.5)
def madeira_v(sc, x, y0, y1, z, e=2.2, p=1.6, g='timber'): sc.box(g, v(x, (y0 + y1) / 2, z), (e, abs(y1 - y0) / 2, p), rr=.5)
def janela(sc, x, y, z, w=12, h=15, folhas=True, flores=True, rng=None):
    sc.box('winf', v(x, y, z), (w / 2 + 2.2, h / 2 + 2.2, 1.5), rr=.4); sc.box('g_win', v(x, y, z + 1.1), (w / 2, h / 2, .7), rr=.2)
    sc.box('winf', v(x, y, z + 1.9), (.7, h / 2, .5), rr=.1); [sc.box('winf', v(x, y + k * h / 3 - h / 6, z + 1.9), (w / 2, .6, .5), rr=.1) for k in (0, 1)]
    if folhas:
        for s in (-1, 1): sc.box('persiana', v(x + s * (w / 2 + 6), y, z + .8), (3.6, h / 2 + 1.6, 1.1), rr=.4); sc.box('winf', v(x + s * (w / 2 + 6), y + h * .22, z + 2), (3.6, .8, .4), rr=.1); sc.box('winf', v(x + s * (w / 2 + 6), y - h * .22, z + 2), (3.6, .8, .4), rr=.1)
    if flores:
        sc.box('wood', v(x, y - h / 2 - 4.4, z + 3.6), (w / 2 + 3, 2.4, 2.6), rr=.5)
        for i in range(6): xx = x - w / 2 + i * w / 5; sc.sphere('leaf', v(xx, y - h / 2 - 1.4, z + 4), 2.1, k=1); sc.sphere(['red', 'yellow', 'pink', 'white'][int(rng.integers(4))], v(xx + rng.uniform(-1, 1), y - h / 2 + .4 + rng.uniform(0, 1.2), z + 5.4), 1.35)
def porta(sc, x, z, w=11, h=38, base=6, arco=True):
    sc.box('winf', v(x, base + h / 2, z), (w + 2.8, h / 2 + 1, 1.6), rr=.6)
    if arco: sc.cyl('winf', v(x, base + h, z), w + 2.8, 1.6, rr=.4, M=rot_x(R(90)))
    for i in range(5): sc.box('plank', v(x - w + w / 5 + i * w * .4, base + h / 2, z + 1.8), (w / 5 - .25, h / 2 + (math.sqrt(max(0, w * w - (w * (i - 2) * .4) ** 2)) * .5 if arco else 0), .8), rr=.3)
    if arco: sc.cyl('plank', v(x, base + h, z + 1.5), w - .4, .9, rr=.3, M=rot_x(R(90)))
    for k in (.2, .8): sc.box('iron', v(x - 1, base + h * k + 2, z + 2.9), (w - 1.5, 1.2, .4), rr=.2)
    sc.sphere('gold', v(x + w * .62, base + h * .5, z + 3.3), 1.5)
def chamine(sc, x, z, y0, y1, w=8.5):
    sc.box('muro', v(x, (y0 + y1) / 2, z), (w, (y1 - y0) / 2, w), rr=1.4); sc.box('stone2', v(x, y1 + 1.5, z), (w + 2.2, 2.6, w + 2.2), rr=1.2); sc.box('dark', v(x, y1 + 4, z), (w - 2.5, 1, w - 2.5), rr=.3)
def lampiao(sc, x, y, z): sc.box('iron', v(x, y + 7, z + 3), (.8, .8, 4), rr=.2); sc.box('g_win', v(x, y, z + 7), (2.2, 3, 2.2), rr=.6); sc.pcone('iron', v(x, y + 3, z + 7), v(x, y + 6.5, z + 7), 3.6, .4); sc.box('iron', v(x, y - 3.4, z + 7), (2.8, .7, 2.8), rr=.2)
def frontao(sc, x, w, y0, Hw, Hr, zf, zb, tel, ov=6, reboco='reboco'):
    """corpo avançado com empena de frente para a câmera"""
    sc.box(reboco, v(x, (y0 + Hw) / 2, (zf + zb) / 2), (w / 2, (Hw - y0) / 2, (zf - zb) / 2), rr=.8)
    n = 14
    for i in range(n): yy = Hw + Hr * (i + .5) / n; ww = w / 2 * (1 - (i + .5) / n); sc.box(reboco, v(x, yy, (zf + zb) / 2), (ww, Hr / n / 2 + .4, (zf - zb) / 2), rr=.2)
    for s in (-1, 1):
        a = v(x + s * (w / 2 + ov), Hw - ov * Hr / (w / 2) + 3, (zf + zb) / 2 + 2); b = v(x, Hw + Hr + 3, (zf + zb) / 2 + 2); agua(sc, tel, a, b, (zf - zb) / 2 + 5)
        d = (b - a) / np.linalg.norm(b - a); A = look_axis(d); sc.box('timber', (a + b) / 2 + v(0, -1.6, (zf - zb) / 2 + 4.6), (1.4, np.linalg.norm(b - a) / 2 + 1, 1.9) if False else (2.2, np.linalg.norm(b - a) / 2, 1.4), rr=.5, M=A)
    madeira_h(sc, x - w / 2, x + w / 2, Hw - .5, zf + .4); madeira_v(sc, x, Hw, Hw + Hr - 6, zf + .4, 1.9)
    for s in (-1, 1): sc.cone('timber', v(x + s * 3, Hw + 3, zf + .6), v(x + s * w * .24, Hw + Hr * .42, zf + .6), 1.4, 1.4)
def casa(tw, th, telhado, reboco, seed, placa=None, palha=False):
    """devolve imagem com sombra, sobras e as janelas/chaminé (para as luzes)"""
    rng = np.random.default_rng(seed); w = tw * 32; W = w - 26; Dp = 78 + th * 5; Hw = 56; Hr = 50 + th * 3; tel = 'palha' if palha else 'telha'; lado = [-1, 1][seed % 2]; gx = 0 if seed % 3 == 2 else lado * (W / 2 - 34); gw = 74 if gx == 0 else 62; zf = 12; cx = -lado * W * .30
    r = '#%02x%02x%02x' % tuple(int(c) for c in np.array(telhado) * .62 + np.array([112, 88, 66]) * .38); rb = '#%02x%02x%02x' % tuple(int(c) for c in (np.array(reboco[1]) * .55 + np.array([222, 196, 148]) * .45))
    pers = [('#7a4a3a'), ('#4f6a4a'), ('#4a5f78'), ('#8a5a34')][seed % 4]; pal = {'telha': r, 'reboco': rb, 'persiana': pers}; TIPO['persiana'] = 'madeira'; WIN = []; sc = Scene()
    sc.box('muro', v(0, 7.5, -Dp / 2), (W / 2 + 2, 7.5, Dp / 2 + 2), rr=2); sc.box('reboco', v(0, Hw / 2 + 6, -Dp / 2), (W / 2 - 1, Hw / 2 - 5, Dp / 2 - 1), rr=1)
    # esqueleto de madeira
    N = 6
    for i in range(N + 1): madeira_v(sc, -W / 2 + 2 + i * (W - 4) / N, 14, Hw, 0)
    madeira_h(sc, -W / 2, W / 2, 15.5, .4, 2.4); madeira_h(sc, -W / 2, W / 2, Hw - 2, .4, 2.4)
    for i in (0, N - 1): x0 = -W / 2 + 2 + i * (W - 4) / N; x1 = x0 + (W - 4) / N; s = 1 if i else -1; sc.cone('timber', v(x0 if s > 0 else x1, 18, .4), v(x1 if s > 0 else x0, Hw - 5, .4), 1.6, 1.6)
    # telhado principal
    ov = 9; agua(sc, tel, v(0, Hw - 5, ov), v(0, Hw + Hr, -Dp / 2), W / 2 + 9); agua(sc, tel, v(0, Hw - 5, -Dp - ov), v(0, Hw + Hr, -Dp / 2), W / 2 + 9)
    sc.cyl('timber' if not palha else 'hay', v(0, Hw + Hr + 1.4, -Dp / 2), 3.0 if not palha else 5, W / 2 + 10, rr=.8, M=rot_z(R(90)))
    for s in (-1, 1):   # tábuas das pontas
        for (za, zb) in ((ov + 1, -Dp / 2),): a = v(s * (W / 2 + 9.5), Hw - 6, za); b = v(s * (W / 2 + 9.5), Hw + Hr, zb); sc.box('timber', (a + b) / 2, (1.3, np.linalg.norm(b - a) / 2, 2.8), rr=.4, M=look_axis(b - a))
    for i in range(9): x = -W / 2 - 4 + i * (W + 8) / 8; sc.box('timber', v(x, Hw - 6.5, ov - 1), (1.8, 1.8, 3.4), rr=.4)
    # corpo da frente com a porta
    sc.box('muro', v(gx, 7.5, zf / 2), (gw / 2 + 2, 7.5, zf / 2 + 2), rr=2); frontao(sc, gx, gw, 8, Hw + 4, gw * .52, zf, -Dp * .42, tel)
    for s in (-1, 1): madeira_v(sc, gx + s * (gw / 2 - 2), 14, Hw + 4, zf + .4, 2.6)
    # porta no meio da casa (x = 0): alpendre
    porta(sc, 0 if abs(gx) > gw / 2 + 14 else gx, .8 if abs(gx) > gw / 2 + 14 else zf + .6); px = 0; pz = 0 if gx else zf
    for k in range(2): sc.box('stone', v(px, 2.4 + k * 3.4 - 0, pz + 12 - k * 5), (17 - k * 2, 2.6, 6), rr=1.2)
    WIN.append(('l', px + 18, 40, pz + 7)); lampiao(sc, px + 18, 40, pz)
    janela(sc, gx, Hw + 4 + gw * .20, zf + .6, 10, 12, False, False, rng); WIN.append((gx, Hw + 4 + gw * .2, zf))
    if gx: janela(sc, gx, 37, zf + .6, 15, 16, gw > 68, True, rng); WIN.append((gx, 37, zf))
    xs = [-lado * W * .31] if gx else [-W * .335, W * .335]
    for x in xs: janela(sc, x, 38, .8, 13, 15, True, True, rng); WIN.append((x, 38, 0))
    chamine(sc, cx, -Dp * .56, Hw + 10, Hw + Hr + 22); WIN.append(('chim', cx, Hw + Hr + 28, -Dp * .56))
    if placa: sc.cone('iron', v(px - 20, 58, pz + 1), v(px - 20, 58, pz + 14), .9, .9); sc.box('wood', v(px - 20, 48, pz + 12), (9, 7.5, 1.4), rr=1.2); sc.box(placa, v(px - 20, 48, pz + 13.8), (4.8, 3.6, .8), rr=.8); sc.box(placa, v(px - 20, 45, pz + 13.8), (2, 4, .8), rr=.4)
    # coisas encostadas na parede
    e = -lado
    if seed % 3 == 0: [sc.cyl('wood' if (i + j) % 2 else 'woodl', v(e * (W / 2 - 12) - e * 8 * j + (i % 2) * 3, 3.6 + i * 6.4, 7), 3.5, 7, rr=.5, M=rot_x(R(90))) for i in range(3) for j in range(4 - i)]
    elif seed % 3 == 1: sc.cyl('wood', v(e * (W / 2 - 10), 11, 12), 9, 11, rr=1.5); [sc.torus('iron', v(e * (W / 2 - 10), y, 12), 9.2, .8) for y in (5, 17)]; sc.cyl('water', v(e * (W / 2 - 10), 21.6, 12), 7.4, .6)
    else: sc.box('wood', v(e * (W / 2 - 14), 7, 10), (9, 7, 7), rr=.8); sc.box('hay', v(e * (W / 2 - 14), 15, 10), (8, 2.4, 6), rr=1.5)
    IW = w + 24; Hc = int(Hw * .87 + Dp * .5 + Hr * .87 + 84); im, _ = pinta(sc, IW, Hc, 18, pal, cru=True); OX, OY = IW / 2, Hc - 18
    # trepadeira e mato no pé da parede
    B = [];
    for i in range(16 + seed % 9): t = i / 24; B.append((e * (W / 2 - 3) - e * rng.uniform(0, 6) - e * t * t * 26, 10 + t * 62, 3 if t < .7 else 11, rng.uniform(3.4, 5.6) * (1.1 - t * .4)))
    if seed % 2 == 0 or palha: folhagem(im, B, OX, OY, '#4f8432', rng, 2.6, 1.0, quente='#b8cc50')
    for x in np.linspace(-W / 2, W / 2, 15):
        if abs(x - px) > 22 and not abs(x - gx) < gw / 2 + 2: capim(int(rng.integers(1e6)), IW, Hc, 6, rng.uniform(6, 13), 9, foot=18 - 2, img=im, x0=x)
        elif abs(x - px) > 22: capim(int(rng.integers(1e6)), IW, Hc, 6, rng.uniform(6, 11), 8, foot=18 - 8, img=im, x0=x)
    P = [];
    for q in WIN:
        k = q[0] if isinstance(q[0], str) else 'w'; a = q[1:] if isinstance(q[0], str) else q; p = v(*a); P.append((k, OX + p[0], OY - p @ U))
    return reduz(im), P, 18
