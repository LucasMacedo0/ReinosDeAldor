"""32 pisos novos do editor (v99), HD=2 → assets/floors/floors2.webp. Uso: HD=2 python3 pisos99.py <assets>"""
from chao import *
def xad(a, b, n, seed, br=1.6):
    k = ((XX // n + YY // n) % 2)[..., None]; e = np.minimum(np.minimum(XX % n, n - .5 - XX % n), np.minimum(YY % n, n - .5 - YY % n)); f = pf(10, seed, 4); return relevo(np.where(k > 0, hexc(a), hexc(b)) * (.8 + .36 * f)[..., None] * (.55 + .45 * sm(e, -.2, .9))[..., None], sm(e, 0, 2.2) * br + f, .9)
def marm(cor, junta, veio, seed, sz=64):
    mv = pf(4, seed, 5); ve = 1 - sm(np.abs(np.sin(mv * 16 + pr(6, seed + 1) * 5)), 0, .16); L_, d, i = lajes(seed + 2, cor, junta, (sz,) * (N // sz), (sz - 1, sz + 1), .08, None, 0, 1.4, 4, 2); return L_ + (ve * (d > 1.2))[..., None] * v(*veio)
def tap(a, b, o, seed):
    tp = mix(hexc(a), hexc(b), pr(6, seed)) * (.9 + .2 * pr(128, seed + 1, 64))[..., None]; dd = np.abs((XX % 32) - 15.5) + np.abs((YY % 32) - 15.5); return np.where(((dd > 9) & (dd < 11) | (dd < 2.2))[..., None], hexc(o), np.where((dd >= 11)[..., None] & (dd < 12.4)[..., None], tp * .72, tp))
def espinha(cor, junta, seed, w=16):
    """tijolo em espinha de peixe (w = largura do tijolo, comprimento 2w)"""
    X = XX / w; Y = YY / w; i = np.floor(X); j = np.floor(Y); k = (i + j) % 4; k = np.where(((i - j) % 4) < 0, 0, (i - j) % 4); hor = k < 2
    x0 = np.where(hor, i - k, i); y0 = np.where(hor, j, j - (3 - k)); lx = np.where(hor, 2, 1); ly = np.where(hor, 1, 2); u = X - x0; q = Y - y0; e = np.minimum(np.minimum(u, lx - u), np.minimum(q, ly - q)) * w; n = N // w; idn = hsh(x0 % n, y0 % n, np.full_like(i, seed)); g_ = sm(e, .4, 1.3); f = pf(14, seed + 1, 4)
    a = hexc(cor) * ((.76 + .4 * idn) * (.78 + .4 * f))[..., None] + (idn - .5)[..., None] * v(18, 4, -12); return relevo(mix(hexc(junta), a, g_), sm(e, .5, 3) * 2.4 + f * 1.3 * g_, 1.)
def azulejo(a, b, o, n, seed):
    x = (XX % n) - n / 2; y = (YY % n) - n / 2; r = np.hypot(x, y); an = np.arctan2(y, x); e = n / 2 - np.maximum(np.abs(x), np.abs(y)); p_ = r < n * .3 * (.55 + .45 * np.cos(an * 4) ** 2); c4 = np.hypot(np.abs(x) - n / 2, np.abs(y) - n / 2) < n * .2; c = np.where(p_[..., None], hexc(b), np.where(c4[..., None], hexc(o), hexc(a))); c = np.where((r < n * .07)[..., None], hexc(o), c); f = pf(8, seed, 4); return relevo(c * (.82 + .3 * f)[..., None] * (.5 + .5 * sm(e, .1, .9))[..., None], sm(e, 0, 1.8) * 1.6 + f * .8, .9)
def espalha_(base, n, seed, cores, L=(4, 7), larg=.45):
    r0 = np.random.default_rng(seed); it = iter([(r0.uniform(0, N), r0.uniform(0, N), r0.uniform(0, 6.28), r0.uniform(*L), hexc(cores[r0.integers(len(cores))]) * r0.uniform(.75, 1.12)) for _ in range(n)])
    def fn(r): x, y, a, l, c = next(it); d = (math.cos(a) * l, math.sin(a) * l); return x, y, [(0, 0, .6), (d[0] * .3, d[1] * .3, l * larg * 2), (d[0] * .65, d[1] * .65, l * larg * 1.7), (d[0], d[1], .3)], np.clip(c, 0, 255)
    return tracos(base, n, seed, fn)
def fazer():
    T = {}
    T['tijolo'] = lajes(301, '#a8583e', '#c4ab8c', (16,) * 16, (30, 34), .30, None, 0, 1.7, 16, 2)[0]; T['tijolo_cinza'] = lajes(302, '#86828a', '#4c4a52', (16,) * 16, (30, 34), .28, None, 0, 1.7, 8, 2)[0]; T['espinha'] = espinha('#a4624a', '#5c4434', 303); T['espinha_clara'] = espinha('#c4b08a', '#7c6a4c', 304)
    T['marmore_preto'] = marm('#3a3842', '#1c1a22', (70, 66, 78), 305); T['marmore_rosa'] = marm('#e2bcb6', '#a47c78', (24, 20, 20), 306); T['marmore_verde'] = marm('#5c8a76', '#2c4a40', (60, 66, 60), 307); T['xadrez_vermelho'] = xad('#9a3430', '#e0d0b0', 32, 308)
    T['xadrez_azul'] = xad('#3c5a90', '#dce2ea', 32, 309); T['xadrez_pequeno'] = xad('#4c4450', '#d8ccb0', 16, 310, 1.2); T['azulejo_azul'] = azulejo('#e6e2d4', '#3a68a8', '#d8a83c', 32, 311); T['azulejo_verde'] = azulejo('#e2dcc4', '#3a7a5c', '#b8543c', 32, 312)
    T['pedra_rio'] = pedras(22, 24, 313, '#9a968c', '#5c564a', .50, 26, .86, .11, 4.0)[0]; T['pedra_vermelha'] = pedras(10, 13, 314, '#a86a52', '#4e2e24', .34, 14, .55, .08, 4.2)[0]; T['pedra_neve'] = pedras(11, 13, 315, '#8a94a4', '#e4ecf4', .30, 8, .6, .14, 3.4)[0]; T['pedra_vulcanica'] = pedras(9, 11, 316, '#45404a', '#d8541c', .30, 8, .7, .07, 4.4)[0]
    T['areia_branca'] = relevo(mix(v(226, 214, 184), v(248, 240, 216), sm(pf(4, 317), .3, .7)) * (.95 + .1 * pr(128, 318))[..., None], pf(5, 319, 3) * 5 + np.sin((YY + pf(3, 320, 2) * 90) * 2 * math.pi * 16 / N) * .4, .7); T['areia_vermelha'] = relevo(mix(v(172, 92, 56), v(208, 128, 80), sm(pf(4, 321), .3, .7)) * (.95 + .1 * pr(128, 322))[..., None], pf(5, 323, 3) * 6 + np.sin((YY + pf(3, 324, 2) * 90) * 2 * math.pi * 20 / N) * .5, .8)
    w = .5 + .5 * np.sin((YY + (pf(6, 325, 3) - .5) * 9) * 2 * math.pi / 16); T['terra_arada'] = relevo(mix(v(74, 48, 30), v(136, 96, 60), w * .7 + pf(20, 326, 3) * .3), w * 7 + pf(30, 327, 3) * 3, .9); T['barro'] = relevo(mix(v(92, 66, 44), v(134, 100, 68), sm(pf(5, 328), .3, .7)), pf(7, 329, 4) * 9, .8) * (1 - .12 * sm(pf(4, 330), .55, .65))[..., None]
    T['musgo'] = tufos(gramado(331, '#36522a', '#5c7e34', '#a0a848', 1.0, (2, 4)), 60, 332, '#2c4622', '#86a440', (3, 5)); b = gramado(333, '#4a5a2c', '#7a7a3a', '#c8a04a', .9); T['folhas_outono'] = espalha_(b, 1500, 334, ['#c8602a', '#d98a34', '#b8402a', '#e0b04a', '#8a5a2a']); T['petalas'] = espalha_(gramado(335, '#3a5c2c', '#5f8a3a', '#a4b050', .9), 900, 336, ['#f2a6bf', '#ffd6e2', '#ee8cae', '#ffffff'], (2.4, 4)); T['palha'] = espalha_(relevo(mix(v(150, 110, 52), v(196, 152, 78), pf(8, 337)), pf(16, 338, 3) * 3, .9), 3400, 339, ['#d2a545', '#e8c870', '#b88a38', '#f0d890'], (9, 17), .06)
    T['grama_roxa'] = tufos(gramado(340, '#4a3468', '#7c58a4', '#c890d8', 1.), 40, 341, '#3c2a58', '#b488d8', (5, 9)); T['grama_azul'] = tufos(gramado(342, '#28505c', '#3f8488', '#8cd0c0', 1.), 40, 343, '#1f444e', '#7cc4b8', (5, 9)); T['madeira_clara'] = tabuas(344, '#cda26a'); T['madeira_cinza'] = tabuas(345, '#8a8278')
    T['tapete_azul'] = tap('#27407c', '#35559c', '#d8b860', 346); T['tapete_verde'] = tap('#285a3c', '#38784e', '#d8b860', 347); T['tapete_roxo'] = tap('#4c2a70', '#683c94', '#e0b85c', 348); T['ladrilho_ouro'] = marm('#d0a040', '#7c5418', (40, 36, 20), 349, 32)
    return {k: np.clip(fino(a, 30 + i), 0, 255).astype(np.uint8) for i, (k, a) in enumerate(T.items())}
if __name__ == '__main__':
    T = fazer(); print(len(T), list(T)); A = Image.new('RGB', (8 * NN, 4 * NN)); [A.paste(Image.fromarray(T[k]), ((i % 8) * NN, (i // 8) * NN)) for i, k in enumerate(T)]; A.save(sys.argv[1] + '/floors/floors2.webp', quality=80, method=6); print(os.path.getsize(sys.argv[1] + '/floors/floors2.webp') // 1024, 'KB'); json_ = {k: '#%02x%02x%02x' % tuple(int(q) for q in T[k].reshape(-1, 3).mean(0)) for k in T}; print(json_)
    # confere as emendas: mostra 2×2 de cada piso
    B = Image.new('RGB', (8 * 256, 4 * 256)); [B.paste(Image.fromarray(np.tile(T[k], (2, 2, 1))).resize((256, 256), Image.LANCZOS), ((i % 8) * 256, (i // 8) * 256)) for i, k in enumerate(T)]; B.save('/tmp/pt/pisos.jpg', quality=88)
