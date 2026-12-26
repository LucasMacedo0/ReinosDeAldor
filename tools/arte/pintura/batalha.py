"""Torre, forte e mastro da batalha 5×5 (arte original). Uso: batalha.py <saida.webp> <saida.json>"""
import sys, json
from casas import *
def nrm(a): return a / np.linalg.norm(a)
def torre(sc):
    sc.cyl('stone2', v(0, 5, -26), 38, 5, rr=2); sc.cyl('muro', v(0, 52, -26), 27, 48, rr=1); sc.cyl('stone', v(0, 100, -26), 33, 5, rr=1.5); sc.cyl('dark', v(0, 106, -26), 26, 2, rr=.5)
    for i in range(14): a = i / 14 * 2 * math.pi; sc.box('stone' if i % 2 else 'stonel', v(math.sin(a) * 30, 111, -26 + math.cos(a) * 30), (4.6, 6.4, 3.6), rr=1, M=rot_y(a))
    for x, y in ((-11, 74), (12, 54)): sc.box('dark', v(x, y, 0), (2.4, 6.5, 3), rr=1); sc.box('stonel', v(x, y - 8.4, .6), (4, 1.4, 3), rr=.6)
    porta(sc, 0, .4, 8, 22, 9); sc.box('stone', v(0, 5, 6), (13, 4, 7), rr=1.5)
    sc.box('wood', v(0, 142, -26), (1.8, 32, 1.8), rr=.6); sc.sphere('gold', v(0, 175, -26), 3.4)
def altar(sc):
    sc.box('stone2', v(0, 4, -22), (44, 4, 26), rr=2); sc.box('stone', v(0, 11, -23), (34, 4, 19), rr=2); sc.box('stonel', v(0, 17, -24), (23, 3, 13), rr=1.5)
    for s in (-1, 1): sc.cyl('stone', v(s * 38, 20, -8), 5, 14, rr=1); sc.cyl('stonel', v(s * 38, 35, -8), 6.6, 2, rr=.8); sc.sphere('g_fire', v(s * 38, 40, -8), 4.4)
    sc.cyl('gold', v(0, 21, -24), 6, 2.4, rr=.8)
def muralha(sc):
    sc.box('muro', v(0, 21, -8), (47, 21, 8), rr=1); [sc.box('stone' if i % 2 else 'stonel', v(-41 + i * 16.4, 46, -8), (5.4, 5.6, 8), rr=1) for i in range(6)]; sc.box('stone2', v(0, 3, -7), (48.5, 3.4, 9.6), rr=1.2)
def ruina(sc):
    rng = np.random.default_rng(3); sc.box('muro', v(-16, 17, -8), (18, 17, 7), rr=2); sc.box('muro', v(12, 10, -8), (14, 10, 7), rr=2); sc.box('stone2', v(0, 2, -7), (36, 2.6, 9), rr=1)
    for i in range(7): sc.box('stone' if i % 2 else 'stonel', v(rng.uniform(-6, 40), 3.5, rng.uniform(0, 12)), tuple(rng.uniform(3, 6, 3)), rr=1.4, M=rot_y(rng.uniform(0, 3)))
S = {}
for k, fn, W, H, lw, lh in (('torre', torre, 100, 220, 72, 180), ('altar', altar, 120, 90, 92, 52), ('muralha', muralha, 120, 90, 96, 64), ('ruina', ruina, 110, 70, 76, 44)):
    sc = Scene(); fn(sc); im, _ = pinta(sc, W, H, 14, cru=True); rng = np.random.default_rng(len(k))
    if k in ('muralha', 'ruina', 'torre'):
        r = {'torre': 34, 'muralha': 46, 'ruina': 34}[k]
        for x in np.linspace(-r, r, 11): capim(int(rng.integers(1e6)), W, H, 5, rng.uniform(6, 12), 9, foot=11, img=im, x0=x) if abs(x) > 14 or k != 'torre' else 0
        folhagem(im, [(-r * .7 + rng.uniform(-3, 3), 8 + t * 4, 6, rng.uniform(3, 5)) for t in range(7 if k != 'torre' else 15)], W / 2, H - 14, '#54803a', rng, 2.6, 1., quente='#b8c458')
    q = sombra_chao(reduz(im), 14, alt=1.2); w, h = q.size; S[k] = (q.crop(q.getbbox()), q.getbbox(), W, H, lw, lh)
x = 0; R_ = {}; A = Image.new('RGBA', (sum(s[0].width + 2 for s in S.values()), max(s[0].height for s in S.values())))
for k, (im, bb, W, H, lw, lh) in S.items():
    A.paste(im, (x, 0)); L = (W - lw) // 2 - bb[0]; Tp = (H - 13 - lh) - bb[1]; R_[k] = [x + L, Tp, lw, lh, L, Tp, im.width - L - lw, im.height - Tp - lh]; x += im.width + 2
A.save(sys.argv[1], 'WEBP', quality=90); json.dump(R_, open(sys.argv[2], 'w')); b = Image.new('RGBA', A.size, (98, 122, 60, 255)); b.alpha_composite(A); b.resize((b.width * 2, b.height * 2), 0).save('/tmp/pt/bat.png'); print(A.size, R_)
