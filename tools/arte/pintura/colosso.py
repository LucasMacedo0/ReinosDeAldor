"""Colosso Ancestral — chefe gigante da raide (arte original). Saída: colosso.webp (quadros 300×280 lado a lado) e colosso_brilho.webp"""
import sys
from casas import *
W_, H_ = 320, 312
def nrm(a): return a / np.linalg.norm(a)
PAL.update({'roch': '#6d6270', 'roch2': '#574d5c', 'roch3': '#857888', 'ouro_v': '#c8943a', 'g_l': '#ffb04a', 'g_olho': '#fff0b0', 'chifre': '#cdbb98'}); TIPO.update({'roch': 'pedra', 'roch2': 'pedra', 'roch3': 'pedra', 'ouro_v': 'metal', 'chifre': 'reboco'})
def pedra(sc, g, c, r, rng, n=5):
    """bloco de rocha irregular"""
    sc.ell(g, c, r, k=3)
    for _ in range(n): d = rng.normal(size=3); d /= np.linalg.norm(d); sc.box(g, c + d * np.array(r) * .5, tuple(np.array(r) * rng.uniform(.42, .6)), rr=3, M=rot_y(rng.uniform(0, 3)) @ rot_x(rng.uniform(0, 3)), k=3)
def colosso(bE, bD, cab=0, resp=0, boca=0, furia=0, peito=1.0):
    """bE, bD = (ombro→cotovelo, cotovelo→mão) em deslocamentos; cab = inclinação da cabeça"""
    def fn(sc):
        rng = np.random.default_rng(4); y0 = resp
        for s in (-1, 1): pedra(sc, 'roch2', v(s * 34, 22, -6), (26, 26, 24), rng); pedra(sc, 'roch', v(s * 38, 8, 8), (24, 12, 22), rng, 4)
        pedra(sc, 'roch', v(0, 62 + y0, -14), (48, 34, 32), rng, 9); pedra(sc, 'roch', v(0, 104 + y0 * 1.5, -14), (66, 36, 36), rng, 12); pedra(sc, 'roch2', v(0, 44 + y0 * .6, -8), (40, 20, 28), rng, 6)
        # couraça antiga e coração de lava
        sc.torus('ouro_v', v(0, 88 + y0 * 1.3, 33), 21, 5, M=rot_x(R(82))); sc.sphere('g_l', v(0, 88 + y0 * 1.3, 30), 16 * peito); sc.sphere('g_olho', v(0, 88 + y0 * 1.3, 41), 8.5 * peito)
        for a in range(8): t = a * math.pi / 4; sc.box('ouro_v', v(math.cos(t) * 27, 88 + y0 * 1.3 + math.sin(t) * 25, 33), (5.4, 2.6, 3), rr=1, M=rot_z(t))
        for (x0, y1, x2, y2) in ((22, 98, 48, 116), (-22, 98, -46, 120), (12, 66, 26, 42), (-14, 66, -30, 46), (28, 80, 52, 74), (-28, 80, -54, 72)):
            m = v((x0 + x2) / 2 + 3, (y1 + y2) / 2 + 3 + y0, 36); [sc.cone('g_l', a, b, 1.9 + furia, 1.3 + furia) for a, b in ((v(x0, y1 + y0, 34), m), (m, v(x2, y2 + y0, 30)))]
        for s, (u, w) in ((-1, bE), (1, bD)):
            S = v(s * 70, 122 + y0 * 1.5, -10); pedra(sc, 'roch3', S + v(0, 4, 0), (30, 26, 28), rng, 7); sc.torus('ouro_v', S + v(s * 4, -4, 0), 27, 3.6, M=rot_z(R(s * 24)))
            for i in range(3): d = nrm(v(s * (.5 + .35 * i), 1.2 - i * .3, -.2)); sc.pcone('g_l' if furia else 'chifre', S + d * 20, S + d * (44 - i * 6), 7 - i, .6)
            E = S + v(s * abs(u[0]) if len(u) == 3 else 0, u[1], u[2]); H = E + v(s * w[0], w[1], w[2])
            for t in (.3, .62, .95): p = S + (E - S) * t; pedra(sc, 'roch', p, (19, 18, 18), rng, 3)
            for t in (.3, .65): p = E + (H - E) * t; pedra(sc, 'roch2', p, (20, 19, 19), rng, 3)
            sc.torus('g_l', E + (H - E) * .12, 17, 2.4, M=look_axis(H - E)); sc.torus('ouro_v', E + (H - E) * .82, 21, 4.4, M=look_axis(H - E)); pedra(sc, 'roch3', H, (25, 22, 24), rng, 6)
            for i in range(4): sc.box('roch3', H + v((i - 1.5) * 10.5, -8, 17), (4.8, 9, 8), rr=3, k=1.5)
        # cabeça com chifres
        c = v(0, 152 + y0 * 1.8 - cab * 5, 10 + cab * 8); pedra(sc, 'roch3', c, (26, 23, 23), rng, 6); sc.box('roch3', c + v(0, 7, 18), (23, 4.6, 7), rr=2, k=2); sc.box('roch', c + v(0, -17 - boca * 5, 14), (17, 6.4, 11), rr=3)
        for s in (-1, 1): sc.ell('g_olho', c + v(s * 10.5, -.5, 23), (5.6, 2.9 + furia, 3), M=rot_z(R(-s * 16))); [sc.cone('chifre', c + v(s * (20 + 26 * math.sin(t)), 8 + t * 24, -4 - t * 5), c + v(s * (20 + 26 * math.sin(t + .28)), 8 + (t + .28) * 24, -4 - (t + .28) * 5), 9 - t * 4.6, 9 - (t + .28) * 4.6) for t in np.arange(0, 1.6, .28)]
        if boca: sc.ell('g_l', c + v(0, -10, 21), (12, 3 + boca * 4, 4))
        for i in range(5): sc.pcone('chifre', c + v(-10 + i * 5, -11 - boca * 1.5, 25), c + v(-10 + i * 5, -16 - boca * 2, 25), 1.8, .3)
        sc.torus('ouro_v', c + v(0, 13, 0), 24, 3, M=rot_x(R(8))); sc.sphere('g_l', c + v(0, 15, 24), 4)
    return fn
DESC = ((14, -44, 12), (4, -44, 20)); ALTO = ((26, 34, 2), (-10, 46, 14)); SOCO = ((6, -46, 40), (-26, -52, 34)); ABRE = ((44, -10, 14), (22, 34, 20)); PEITO = ((22, -36, 24), (-44, 12, 28))
def mist(a, b, t): return tuple(tuple(x + (y - x) * t for x, y in zip(p, q)) for p, q in zip(a, b))
Q = [dict(bE=DESC, bD=DESC, resp=r) for r in (0, 1.6, 2.6, 1.6)]                                   # 0-3 parado
Q += [dict(bE=mist(DESC, ALTO, .5), bD=mist(DESC, ALTO, .5), resp=2, boca=.4), dict(bE=ALTO, bD=ALTO, resp=4, boca=1, cab=-.6, furia=.5), dict(bE=SOCO, bD=SOCO, resp=-4, cab=1.4, boca=.8, furia=.6), dict(bE=SOCO, bD=SOCO, resp=-3, cab=1.1, boca=.3)]   # 4-7 golpe dos dois punhos
Q += [dict(bE=ABRE, bD=ABRE, resp=3, boca=.6, furia=.8, peito=1.15), dict(bE=ABRE, bD=ABRE, resp=4.4, boca=1, furia=1.2, peito=1.35)]   # 8-9 conjurando
Q += [dict(bE=PEITO, bD=PEITO, resp=0, cab=1, peito=1.3, furia=1), dict(bE=PEITO, bD=PEITO, resp=1.6, cab=.8, peito=1.55, furia=1.3)]   # 10-11 cura
Q += [dict(bE=mist(DESC, SOCO, .5), bD=mist(DESC, SOCO, .5), resp=-6, cab=2.4, peito=.55)]          # 12 atordoado
def um(i):
    sc = Scene(); colosso(**Q[i])(sc); return pinta(sc, W_, H_, 48, ss=3)
if __name__ == '__main__':
    F = [um(i) for i in ([0, 5, 6, 9, 10] if 'prev' in sys.argv else range(len(Q)))]; n = len(F); A = Image.new('RGBA', (W_ * n, H_)); [A.paste(f, (i * W_, 0)) for i, f in enumerate(F)]
    if 'prev' in sys.argv: b = Image.new('RGBA', A.size, (64, 56, 66, 255)); b.alpha_composite(A); b.save('/tmp/pt/col.png')
    else: B = Image.new('RGBA', (W_ * 7, H_ * 2)); [B.paste(f, ((i % 7) * W_, i // 7 * H_)) for i, f in enumerate(F)]; B.save(sys.argv[1], 'WEBP', quality=88, alpha_quality=95, method=6); print(B.size, os.path.getsize(sys.argv[1]) // 1024, 'KB')
