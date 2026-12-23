"""Pantera e urso espirituais (v49), quadro a quadro, para o Bote da Pantera e a Caçada Selvagem.
uso: python3 bichos49.py  ->  assets/fx/bichos49.webp (pantera na 1ª linha, urso na 2ª)"""
import sys
from fxsheets import *
from fxsheets import _pc
W_, H_, N_ = 136, 92, 8
def perna(sc, g, q, a1, a2, L1_, L2_, r, zp, pata=1.25):   # quadril -> joelho -> pata, com pé apoiado
    k1 = q + v(S(R(a1)) * L1_, -C(R(a1)) * L1_, 0); k2 = k1 + v(S(R(a2)) * L2_, -C(R(a2)) * L2_, 0)
    sc.cone(g, q, k1, r * 1.45, r, k=1.4); sc.cone(g, k1, k2, r * .98, r * .74, k=.8); sc.ell(g, k2 + v(1.6, -.4, 0), (r * pata * 1.2, r * .72, r * .95), k=.8)
    [_pc(sc, 'white', k2 + v(1.8 + r, -.6, z * r * .5), k2 + v(3.6 + r, -1.8, z * r * .5), .55, .05) for z in (-1, 0, 1)]
def pantera(f, n):
    ph = f / n * 2 * pi; e = C(ph)   # e: +1 esticada, -1 encolhida
    def B(sc):
        g = 'p1'; y = 3 + S(ph) * 1.8; qd = v(-15 - e * 3, y + 1.5 - e * 1, 0); om = v(11 + e * 3, y + 1 + e * 1, 0); md = v(-2, y + .2 - e * 2.4 + 1.8, 0)
        sc.ell(g, qd, (8.6, 6.8, 5.2), k=3.4, M=rot_z(R(-12 - e * 8))); sc.ell(g, md, (12.5, 5.2, 4.8), k=3.4); sc.ell(g, om, (8.8, 7.2, 5.6), k=3.4, M=rot_z(R(10 + e * 8)))
        nk = om + v(9, 5.4, 0); sc.cone(g, om + v(3, 2.6, 0), nk, 5, 4, k=2.4); h = nk + v(4.6, 1.6, 0); sc.ell(g, h, (5.6, 4.9, 4.7), k=1.6); sc.ell(g, h + v(5.2, -1.4, 0), (3.6, 2.7, 3), k=1.2); sc.ell('black', h + v(8.5, -.6, 0), (1, .9, 1.3))
        J = h + v(4.4, -4.6 - (1 + e) * .7, 0); sc.ell(g, J, (3.3, 1.2, 2.2), k=.5); sc.ell('black', h + v(5.2, -3.2, 0), (2.6, .9, 2)); [_pc(sc, 'white', h + v(7.2, -2.6, z * 1.5), h + v(7.4, -5.4, z * 1.5), .75, .05) for z in (-1, 1)]
        for z in (-1, 1): sc.ell(g, h + v(-2.4, 4.8, z * 2.9), (1.9, 2.5, 1.2), k=.7, M=rot_z(R(18))); sc.ell('g3', h + v(3.3, 1, z * 3.3), (1.5, .75, .9), M=rot_z(R(-14)))
        for z, d in ((3, 0), (-3, .55)):
            c = C(ph - d); s = S(ph - d); perna(sc, g, om + v(1, -3, z), 14 + c * 46, 6 + c * 40 - max(0, -s) * 62, 9, 8.6, 2.35, z); perna(sc, g, qd + v(-1, -2, z * 1.05), 4 - c * 46, -22 - c * 34 - max(0, s) * 26, 9.4, 9.4, 2.8, z)
        P0 = qd + v(-7, 2.6, 0)
        for j in range(11): u = j / 10; a = P0 + v(-17 * u, S(u * 4.2 - ph) * 4.4 * u + u * u * 7, 0); b = P0 + v(-17 * (u + .1), S((u + .1) * 4.2 - ph) * 4.4 * (u + .1) + (u + .1) ** 2 * 7, 0); sc.cone(g, a, b, 1.9 - u * .5, 1.9 - u * .5, k=.5)
        for i in range(4): a = qd + v(3 + i * 8, 6.4 - abs(i - 1.5) * .3, 0); flame(sc, 'g2', a, a + v(-9, 3.6 + S(ph + i * 1.3) * 1.3, 0), 1.5)
        for x, r in ((-11, 1.5), (-4, 1.7), (4, 1.6), (10, 1.4)): sc.ell('p2', v(x, y + 2.4, 5.1), (r * 1.3, r * .8, .8))
    return r3(B, W_, H_, 1.62, oy=50)
def urso(f, n):
    ph = f / n * 2 * pi; e = C(ph)
    def B(sc):
        g = 'p1'; y = 5 + abs(S(ph)) * 2; qd = v(-12 - e * 1.6, y, 0); om = v(8 + e * 1.6, y + 1.6, 0)
        sc.ell(g, qd, (10.4, 9.6, 8), k=4); sc.ell(g, v(-2, y, 0), (12, 9, 8.2), k=4); sc.ell(g, om, (10, 10, 8.4), k=4); sc.ell(g, om + v(-1.6, 6.6, 0), (7, 5, 5.6), k=4)
        nk = om + v(9, 1.8 - e, 0); sc.cone(g, om + v(3, 2, 0), nk, 7.6, 6.4, k=3); h = nk + v(4.6, 0, 0); sc.ell(g, h, (6.8, 6.3, 6.3), k=2); sc.cone(g, h + v(3.4, -1.4, 0), h + v(9.6, -2.6, 0), 3.7, 2.7, k=1.3); sc.ell('black', h + v(12.2, -1.7, 0), (1.3, 1.2, 1.7))
        sc.ell(g, h + v(6, -6.6 - (1 + e) * .8, 0), (4.4, 1.6, 2.8), k=.6); sc.ell('black', h + v(6.8, -5, 0), (3.6, 1.2, 2.5)); [_pc(sc, 'white', h + v(9.4, -4.2, z * 1.8), h + v(9.7, -7.4, z * 1.8), .95, .05) for z in (-1, 1)]
        for z in (-1, 1): sc.sphere(g, h + v(-2.6, 5.8, z * 4.4), 2.5, k=.8); sc.sphere('p2', h + v(-1.8, 5.8, z * 5.4), 1.4); sc.ell('g3', h + v(4.3, 1.3, z * 4.3), (1.5, .9, 1), M=rot_z(R(-14)))
        for z, d in ((4.6, 0), (-4.6, .6)):
            c = C(ph - d); s = S(ph - d); perna(sc, g, om + v(1, -4, z), 8 + c * 36, 2 + c * 26 - max(0, -s) * 50, 8.4, 7.6, 4.1, z, 1.1); perna(sc, g, qd + v(-1, -3.4, z), 4 - c * 36, -10 - c * 24 - max(0, s) * 22, 8.4, 8, 4.5, z, 1.1)
        sc.sphere(g, qd + v(-10.4, 3, 0), 2.4, k=1)
        for i in range(7): a = qd + v(-3 + i * 4.8, 8.4 + S(i / 6 * pi) * 3.4, 0); flame(sc, 'g2', a, a + v(-9, 4.6 + S(ph + i * 1.3) * 1.6, 0), 2.4)
    return r3(B, W_, H_, 1.62, oy=52)
def jb(a): return (pantera if a[0] == 0 else urso)(a[1], N_)
if __name__ == '__main__':
    J = [(k, f) for k in (0, 1) for f in range(N_)]
    with ProcessPoolExecutor(2) as ex: L = list(ex.map(jb, J))
    A = np.concatenate([np.concatenate(L[:N_], 1), np.concatenate(L[N_:], 1)], 0); im = Image.fromarray(A, 'LA').convert('RGBA'); d = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/aldor4/assets/fx/bichos49.webp'; im.save(d, lossless=True, quality=100, method=6); print(im.size, os.path.getsize(d) // 1024, 'KB')
    bg = Image.new('RGBA', im.size, (60, 90, 50, 255)); bg.alpha_composite(im); bg.convert('RGB').resize((im.width * 3 // 2, im.height * 3 // 2), 0).save('/tmp/bi.png')
