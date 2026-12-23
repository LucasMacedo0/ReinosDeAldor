# Um desenho por habilidade. sc = modelo 3D (±15), f = riscos de luz 2D, p = paleta [escuro, médio, claro, brilho]
W_ = (255, 255, 255); FOGO = (255, 120, 30); AM = (255, 220, 90)
# ---------------- FÚRIA
@I('gf1', 'raios')
def _(s, f, p): U.D['decapitation'][0]; s.cone('wood', v(-11, -12, 0), v(5, 6, 0), 1.3, 1.3); s.ell('steel', v(1, 9, 1), (4.6, 8, 1.4), M=rot_z(R(60))); s.ell('steel', v(9, 1, 1), (4.6, 8, 1.4), M=rot_z(R(30))); s.box('p1', v(5, 5, 1), (3.4, 3.4, 2.4), rr=.8, M=rot_z(R(45))); s.sphere('g3', v(5, 5, 3.6), 1.5); f.arc((0, -1), 15, 2.7, .1, p[2], 5)
@I('gf2', 'raios')
def _(s, f, p): boot(s, (2, 1, 0), 1.0, 'p1'); flames(s, v(-7, -13, -3), .8, 'g_orange', 'g_yellow', 3); [f.ln([(-15, 12 - i * 5), (-6, 9 - i * 4)], p[3], .4, 1.6) for i in range(3)]
@I('gf3', 'raios')
def _(s, f, p):
    P = [v(-12 + t * 15, -7 + 9 * t ** 2 + S(t * 3) * -3, 0) for t in np.linspace(0, 1, 9)]; [s.cone('cream' if i % 3 else 'gold', P[i], P[i + 1], 1.3 + i * .62, 1.3 + (i + 1) * .62, k=.2) for i in range(8)]
    d = nrm(P[-1] - P[-2]); s.torus('gold', P[-1] + d * 1.4, 5.8, 1.1, M=look_axis(d)); s.ell('dark', P[-1] + d * 1.8, (5, .8, 5), M=look_axis(d)); [f.arc((3, 2), 9 + i * 3.2, -.15, 1.25, p[3], 2.4) for i in range(3)]
@I('gf4', 'raios')
def _(s, f, p): [f.arc((0, 0), 14 - i * 1.5, a, a + 2.2, c, 5 - i * .5, front=0) for i, (a, c) in enumerate(((.3, p[1]), (2.4, p[2]), (4.5, p[1])))]; sword(s, v(-6, -6, 0), v(12, 12, 0)); sword(s, v(6, -6, 2), v(-12, 12, 2), 'silver')
@I('gf5', 'raios')
def _(s, f, p): shard_ring(s, 11, 6, 'g2', 9, 2.6); s.ell('red', v(0, 0, 2), (8, 8, 6), k=1); [(s.pcone('dark', v(x * 2, 1.6, 7.4), v(x * 6.6, 4.6, 6), 1.1, .3), s.ell('g_yellow', v(x * 3.3, .2, 7.2), (1.7, 1, .8), M=rot_z(R(x * 18)))) for x in (-1, 1)]; s.box('dark', v(0, -4, 7), (3.6, 1.3, .9), rr=.4); [s.pcone('white', v(x, -3, 7.8), v(x, -5, 7.8), .7, .1) for x in (-2.4, -.8, .8, 2.4)]
@I('gf6')
def _(s, f, p): [s.pcone('g_orange', v(-4 + i * 2.6, -4 + i * 2.6, -1), v(-9 + i * 2.8, 5 + i * 2.2, -2), 3, .1) for i in range(6)]; [s.pcone('g_red', v(-2 + i * 2.8, -5 + i * 2.6, -2), v(5 + i * 2, -9 + i * 3, -3), 2.6, .1) for i in range(4)]; sword(s, v(-7, -7, 1), v(12, 12, 1), 'g_yellow', w=2.4)
@I('gf7', 'nuvem')
def _(s, f, p): U.D['vampire-dracula']; s.ell('p0', v(0, 0, -1), (11, 9, 4)); s.ell('dark', v(0, 0, 2), (8.6, 6, 3)); [s.pcone('white', v(x, 5.4, 4), v(x * .92, 5.4 - h, 5), 1.7, .1) for x, h in ((-5.6, 7), (-2, 4), (2, 4), (5.6, 7))]; [s.pcone('white', v(x, -5.4, 4), v(x, -5.4 + h, 5), 1.4, .1) for x, h in ((-4, 4), (0, 3), (4, 4))]; drop(s, 'red', v(-5.2, -4.4, 6), .36); drop(s, 'red', v(5.2, -7, 6), .5)
@I('gf8', 'raios')
def _(s, f, p): flames(s, v(0, 2, -4), 1.25, 'g_orange', 'g_yellow', 4); s.transform(rot_z(R(0))); fist(s, (0, -1, 2), 1.1, 'p1')
@I('gf9', 'chao')
def _(s, f, p): [rock(s, v(x, -11, 1), 3.6, 'dark', i) for i, x in enumerate((-11, -4, 4, 11))]; [flames(s, v(x, -10, -1), q, 'g_orange', 'g_yellow', 1) for x, q in ((-9, .9), (-2, 1.6), (5, 1.2), (11, .8))]; bolt(s, 'g_yellow', [(-13, -8, 5), (-6, -10, 5), (-1, -7.4, 5), (5, -10.6, 5), (13, -8, 5)], .8)
@I('gf10', 'raios')
def _(s, f, p): flames(s, v(0, 6, -4), 1.3, 'g_orange', 'g_yellow', 4); s.ell('p1', v(0, 0, 0), (8.6, 10, 7), k=1); [(s.ell('g_yellow', v(x * 3.4, 1.8, 7), (2, 1, 1), M=rot_z(R(x * 14))), s.cone('bone', v(x * 7, 6, 0), v(x * 13, 12, -1), 2.4, .4)) for x in (-1, 1)]; s.box('dark', v(0, -5, 6.2), (4.4, 2, 1), rr=.6); [s.box('white', v(-3 + i * 2, -4.2, 7), (.8, 1, .5), rr=.2) for i in range(4)]
# ---------------- MESTRE DE ARMAS
@I('gm1')
def _(s, f, p): f.arc((-1, 0), 14, 2.5, -.7, (240, 50, 60), 6); sword(s, v(-7, -7, 0), v(12, 12, 0)); [s.sphere('red', v(3 + i * 2.6, 1 + i * 2.8, 1.4), 1.6 - i * .2) for i in range(4)]; drop(s, 'red', v(8, -7, 2), .6); drop(s, 'red', v(2, -11, 2), .4)
@I('gm2', 'giro')
def _(s, f, p): [f.arc((0, 0), 13, a, a + 1.6, p[2], 3.4, front=0) for a in (0, 2.1, 4.2)]; dagger(s, (-4, -4, 0), (12, 12, 0), s=1.5)
@I('gm3', 'raios')
def _(s, f, p): sword(s, v(-7, -8, 0), v(4, 13, 0), 'silver', w=2.2); sword(s, v(1, -9, 3), v(12, 12, 3), 'silver', w=2.2); f.arc((-3, 2), 12, 3.6, 1.2, p[1], 3)
@I('gm4', 'giro')
def _(s, f, p): [sword(s, v(C(a) * 4, S(a) * 4, 0), v(C(a) * 15, S(a) * 15, 0), 'silver', w=1.5) for a in np.linspace(.5, 2 * pi + .5, 7)[:-1]]; s.sphere('g3', v(0, 0, 2), 3); f.ring((0, 0), 10, p[2], 1.2)
@I('gm5')
def _(s, f, p): f.ln([(-15, 0), (14, 0)], p[2], 2.5, 7); sword(s, v(-8, 0, 0), v(14, 0, 0), 'silver', w=2.6); f.star4((12, 0), 6, W_); [f.ln([(-14, y), (0, y)], p[2], .3, 1.2) for y in (7, -7)]
@I('gm6', 'raios')
def _(s, f, p): skull(s, v(0, -4, -2), .95); sword(s, v(0, 13, 6), v(0, -13, 6), 'silver', w=2.2); f.ln([(0, 10), (0, -13)], (255, 70, 70), .6, 2)
@I('gm7', 'giro')
def _(s, f, p): s.box('dark', v(0, -12, -1), (10, 1.6, 4), rr=.8); sword(s, v(0, 7, 1), v(0, -12, 1), 'silver', w=2.3); [f.arc((0, 0), 12, a, a + 2, p[2], 3, front=0) for a in (.4, 3.5)]; f.star4((0, 8), 7, W_)
@I('gm8', 'giro')
def _(s, f, p): [f.arc((0, 0), 14.5, a, a + 1.8, p[2], 5, front=0) for a in (0, 2.1, 4.2)]; [sword(s, v(C(a) * 2, S(a) * 2, i), v(C(a) * 14, S(a) * 14, i), 'silver', w=2) for i, a in enumerate((.5, 2.6, 4.7))]
@I('gm9', 'chuva')
def _(s, f, p): [dagger(s, (x + 1.6, y + 6, i), (x - 1, y - 6, i), 'silver', s=.95) for i, (x, y) in enumerate(((-9, 4), (-2, -5), (3, 7), (9, -3)))]; [f.ln([(x + 3, 15), (x + 1.8, y)], p[2], .2, .9, front=0) for x, y in ((-9, 9), (-2, 1), (3, 13), (9, 3))]
@I('gm10', 'raios')
def _(s, f, p): [sword(s, v(C(a) * -3, -9, -i * .4), v(C(a) * 15, -9 + S(a) * 21, -i * .4), 'silver', w=1.6) for i, a in enumerate(np.linspace(.35, pi - .35, 7))]; s.sphere('g3', v(0, -9, 3), 3.4); f.star4((0, -9), 9, p[3])
# ---------------- GLADIADOR
@I('gg1', 'giro')
def _(s, f, p): [f.arc((0, -2 + i * 4), 14 - abs(i - 1) * 2, .4 + i, 4.6 + i, p[2], 4, flat=.42, front=i > 1) for i in range(3)]; sword(s, v(-8, -3, 0), v(13, 5, 0), 'silver', w=2.4)
@I('gg2', 'chao')
def _(s, f, p): kite(s, v(3, 1, 0), 1.0, 'p1', 'gold', 'g3'); [f.ln([(-15, 8 - i * 5), (-3, 7 - i * 4)], p[3], .4, 2) for i in range(4)]; [s.sphere('soil', v(-10 + i * 3, -11 + i % 2, 0), 2.2) for i in range(4)]
@I('gg3', 'raios')
def _(s, f, p): spear(s, (-14, -14, 0), (13, 13, 0), 'silver', s=1.4); [leaf(s, 'leaf2', v(x * 3, -9, -1), v(x, .8 + i * .35, 0), 9, 2.2) for x in (-1, 1) for i in range(3)]; f.star4((11, 11), 7, W_)
@I('gg4', 'nuvem')
def _(s, f, p): palm(s, (-6, -5, 0), .8, 'leather'); [s.sphere('gold' if i % 3 else 'g3', v(1 + (i % 5) * 2.7 + (i * 7 % 3), 0 + (i * 5 % 13) - 3, 1), .7 + (i % 3) * .35) for i in range(20)]; [f.ln([(-2, 2), (13, 11 - i * 6)], p[2], .6, 3.6, a=.55) for i in range(4)]
@I('gg5', 'chao')
def _(s, f, p): U.D['earth-crack'][0](s); f.ring((0, -7), 14, p[2], 1.4, .35)
@I('gg6', 'raios')
def _(s, f, p): palm(s, (-4.4, -2, 0), .78); palm(s, (5, -3, 3), .78, 'skin'); [f.ln([(C(a) * 11, S(a) * 11 + 1), (C(a) * 15.5, S(a) * 15.5 + 1)], p[3], 1.6, .6) for a in np.linspace(.4, 2.7, 6)]
@I('gg7', 'giro')
def _(s, f, p): [f.arc((0, -10 + i * 5.4), 4 + i * 2.8, .2 + i * .8, 4.4 + i * .8, p[2], 3, flat=.4, front=1) for i in range(5)]; [dagger(s, (C(a) * 5, y, S(a) * 4), (C(a) * 13, y + 2, S(a) * 4), 'silver') for a, y in ((.2, -6), (2.8, 0), (.4, 6), (3.3, 9))]
@I('gg8', 'raios')
def _(s, f, p): shard_ring(s, 14, 10, 'g2', 5, 1.6); s.cyl('gold', v(0, 0, 0), 11, 1.6, rr=.8, M=rot_x(R(90))); s.cyl('p0', v(0, 0, .6), 8.6, 1.6, rr=.6, M=rot_x(R(90))); star(s, 'g3', v(0, 0, 3), 7, 2.8)
@I('gg9', 'raios')
def _(s, f, p): hammer(s, (3, 4, 0), 1.0, 'p1', 'gold', -35); f.arc((-3, -6), 17, 2.4, .5, p[2], 4, front=0)
@I('gg10', 'raios')
def _(s, f, p): [[s.box('stone' if (i + j) % 2 else 'cream', v(-11 + i * 4.4, -9 + j * 6.4, -abs(i - 2.5) * -1.2), (1.1, 2.6, 2), rr=.4) for i in range(6)] for j in range(3)]; [s.box('gold', v(0, -12 + j * 6.4, 1), (13.6, .9, 3), rr=.4) for j in range(4)]; [s.box('dark', v(0, -9 + j * 6.4, -2.4), (12.6, 2.6, .6), rr=.2) for j in range(3)]; sword(s, v(-6, -6, 7), v(9, 9, 7), 'silver', w=1.6); sword(s, v(6, -6, 9), v(-9, 9, 9), 'silver', w=1.6)
# ---------------- FOGO
@I('mf1')
def _(s, f, p): U.D['fireball'][0](s); f.dots(9, AM, 3)
@I('mf2')
def _(s, f, p): U.D['flame'][0](s); [s.pcone('g_orange', v(x, -9, -1), v(x * 1.6, 3, -2), 3.6, .1) for x in (-5, 5)]; f.dots(8, AM, 5)
@I('mf3')
def _(s, f, p): [s.pcone('g_orange' if i % 2 else 'g_red', v(-14, -4, i), v(13, 9 - i * 5, i), 1.6, 5.4 - i * .3) for i in range(4)]; s.pcone('g_yellow', v(-14, -4, 5), v(11, 1, 6), .8, 3.4); f.dots(10, AM, 9)
@I('mf4', 'chao')
def _(s, f, p): [s.pcone('g_orange' if i % 2 else 'g_yellow', v(C(a) * 11, -6 + S(a) * 4.4, S(a) * -4), v(C(a) * 13, 2 + S(a) * 4.4 + (i % 3) * 2, S(a) * -4), 2.9, .1) for i, a in enumerate(np.linspace(0, 2 * pi, 15)[:-1])]; f.ring((0, -6), 11, AM, 2, .42)
@I('mf5', 'chuva')
def _(s, f, p): [(s.pcone('g_orange', v(x, y, -1), v(x + 10 * q, y + 12 * q, -3), 3.6 * q, .2), s.pcone('g_yellow', v(x, y, 0), v(x + 6 * q, y + 7 * q, -1), 2.6 * q, .1), rock(s, v(x, y, 2), 3.2 * q, 'soil', i)) for i, (x, y, q) in enumerate(((-7, -7, 1.2), (4, -1, .9), (-5, 6, .7), (8, -11, .6)))]
@I('mf6')
def _(s, f, p): s.cone('g_orange', v(0, -12, 0), v(0, 15, 0), 5, 4); s.cone('g_yellow', v(0, -12, 3), v(0, 15, 3), 3, 2.4); s.cone('g_white', v(0, -12, 4.6), v(0, 15, 4.6), 1.4, 1); [s.pcone('g_orange', v(C(a) * 7, -12, S(a) * 5), v(C(a) * 12, -3, S(a) * 5), 2.6, .1) for a in np.linspace(0, 2 * pi, 8)[:-1]]
@I('mf7', 'raios')
def _(s, f, p): kite(s, v(0, 1, 0), 1.0, 'p0', 'gold'); s.pcone('g_orange', v(0, -6, 2), v(0, 8, 2.6), 4.6, .1); s.pcone('g_yellow', v(0, -5.4, 4), v(0, 2, 4.4), 2.8, .1); f.dots(8, AM, 12)
@I('mf8', 'raios')
def _(s, f, p): flames(s, v(0, -4, -3), 1.2, 'g_orange', 'g_yellow', 4); s.ell('p0', v(0, -3, 1), (5.4, 6.8, 4.6), k=1); [s.ell('g_yellow', v(x * 2.2, -2, 5.2), (1.2, .8, .6)) for x in (-1, 1)]; [s.cone('p0', v(x * 5, -7, 0), v(x * 10, 0, 1), 2.2, 2) for x in (-1, 1)]; [flames(s, v(x * 10, 1, 1), .45, 'g_orange', 'g_yellow', 1) for x in (-1, 1)]
@I('mf9', 'raios')
def _(s, f, p): flames(s, v(0, -12, -4), 1.6, 'g_red', 'g_orange', 4); skull(s, v(0, -1, 1), 1.0, 'p0', 'g_yellow'); [s.cone('dark', v(x * 5, 6, 0), v(x * 10, 13, 0), 2.2, .3) for x in (-1, 1)]
@I('mf10', 'raios')
def _(s, f, p): shard_ring(s, 16, 7, 'g_orange', 9, 2.4); orb(s, 'g_yellow', v(0, 0, 2), 8, 0); s.sphere('g_white', v(0, 0, 6), 5); f.ring((0, 0), 13, AM, 1.4)
# ---------------- GELO
@I('mg1')
def _(s, f, p): crystal(s, (-12, -12, 0), (13, 13, 0), 3); [f.ln([(-14 + i * 4, -5 - i * 4), (-4 + i * 4, 5 - i * 4)], p[2], .2, 1.2) for i in (0, 2.4)]; f.star4((9, 9), 5, W_)
@I('mg2')
def _(s, f, p): [crystal(s, (x, y, i), (x + C(a) * 11, y + S(a) * 11, i), 1.6, 'ice' if i % 2 else 'g_ice') for i, (x, y, a) in enumerate(((-10, -9, .5), (-7, -2, .8), (-9, 5, .35), (0, -10, 1.1), (1, 2, .7)))]; f.dots(8, p[3], 4)
@I('mg3', 'giro')
def _(s, f, p): [crystal(s, (C(a) * 3, S(a) * 3, 0), (C(a) * 14, S(a) * 14, 0), 1.9, 'ice' if i % 2 else 'g_ice') for i, a in enumerate(np.linspace(0, 2 * pi, 11)[:-1])]; s.sphere('g_white', v(0, 0, 2), 3.8); f.ring((0, 0), 9, p[2], 1.4)
@I('mg4')
def _(s, f, p): s.box('ice', v(0, -1, 0), (6.6, 8, 4), rr=2, k=1); [s.sphere('ice', v(x * 8.4, 5, 0), 4) for x in (-1, 1)]; [crystal(s, (x * 8, 7, 0), (x * 12, 14, 0), 1.6, 'g_ice') for x in (-1, 1)]; crystal(s, (0, -7, 4), (0, 6, 4), 2.2, 'g_ice'); s.box('p1', v(0, -8, 1), (7, 1.4, 4.4), rr=.6)
@I('mg5')
def _(s, f, p): [f.ln([(-14, -8), (13, 13 - i * 6)], p[2], .6, 5, a=.6, front=0) for i in range(5)]; [crystal(s, (-6 + i * 4, -5 + (i % 3) * 3, i % 2), (0 + i * 4.4, -5 + (i % 3) * 7, i % 2), 1.4, 'g_ice') for i in range(4)]; f.dots(10, W_, 6, (4, 14))
@I('mg6')
def _(s, f, p): U.D['frozen-orb'][0](s); f.ring((0, 0), 13, p[2], 1.3, .4, 1)
@I('mg7', 'nuvem')
def _(s, f, p): [f.arc((0, -6 + i * 6), 13, .3 + i, 3.6 + i, p[3], 2, flat=.35) for i in range(3)]; [[s.cone('g_ice', v(x, y, i), v(x + C(a) * q, y + S(a) * q, i), .7 * q / 5, .4) for a in np.linspace(0, 2 * pi, 7)[:-1]] for i, (x, y, q) in enumerate(((-6, 6, 6), (6, 0, 7), (-5, -8, 5), (9, 10, 4)))]
@I('mg8')
def _(s, f, p): s.ell('p0', v(0, -1, -1), (3.4, 7, 3)); s.sphere('p0', v(0, 7, -1), 2.8); [crystal(s, (x, -13, 3), (x * 1.3, h, 3), 2.7, 'ice') for x, h in ((-9, 6), (9, 8), (-4.6, 0), (4.6, -1))]; [crystal(s, (x, -13, -4), (x * 1.3, h, -4), 3, 'g_ice') for x, h in ((-6, 13), (6, 14), (0, 15))]
@I('mg9', 'chuva')
def _(s, f, p): crystal(s, (0, 15, 0), (0, -13, 0), 4.2, 'ice'); f.ring((0, -11), 11, p[2], 1.8, .35); [crystal(s, (x, -12, 1), (x * 1.6, -5, 1), 1.4, 'g_ice') for x in (-6, 6)]; f.star4((0, -11), 8, W_)
@I('mg10', 'noite')
def _(s, f, p): U.D['snowflake-1'][0](s); s.scale(1.12); f.ring((0, 0), 14.4, p[3], 1.6); f.ring((0, 0), 6, p[2], 1.2)
# ---------------- ARCANO
@I('ma1')
def _(s, f, p): [(f.ln(curve(lambda t: (-14 + t * (14 + x), y0 + (y - y0) * t + S(t * 3) * k)), p[2], .3, 2.4, front=0), orb(s, 'g2', v(x, y, 1), 3.4), s.sphere('g3', v(x + .6, y + .4, 3.2), 1.8)) for x, y, y0, k in ((9, 8, -4, 5), (11, -2, -8, 2), (6, -9, -10, -3))]
@I('ma2', 'raios')
def _(s, f, p): f.ln([(-14, -14), (11, 11)], p[1], 7, 7); orb(s, 'g2', v(9, 9, 0), 5); shard_ring(s, 0, 0, 'g2') if 0 else None; [f.ln([(9, 9), (9 + C(a) * 8, 9 + S(a) * 8)], p[3], 1.2, .3) for a in np.linspace(0, 2 * pi, 9)[:-1]]
@I('ma3')
def _(s, f, p): pts = [(-12, 8), (-1, -3), (4, 9), (12, -8)]; [f.zap(pts[i], pts[i + 1], p[2], i + 3, 2.4, 2.6) for i in range(3)]; [orb(s, 'g2', v(*q, 0), 2.6) for q in pts]
@I('ma4')
def _(s, f, p): s.sphere('p0', v(-1, -2, 0), 9); s.torus('gold', v(-1, -2, 0), 9.2, 1, M=rot_z(R(30))); s.cyl('gold', v(5, 6.4, 0), 2.6, 1.6, rr=.5, M=rot_z(R(-40))); f.star4((9, 11), 6, W_); [s.sphere('g2', v(-1 + C(a) * 5, -2 + S(a) * 5, 7.4), 1.1) for a in np.linspace(0, 2 * pi, 6)[:-1]]; s.sphere('g3', v(-1, -2, 8.4), 1.8)
@I('ma5', 'giro')
def _(s, f, p): kite(s, v(0, 1, 0), .8, 'p1', 'gold', 'g3'); bubble(f, (0, 0), 14, p[2])
@I('ma6', 'raios')
def _(s, f, p): shard_ring(s, 10, 4, 'g2', 10, 3); s.sphere('g3', v(0, 0, 3), 5); [f.ring((0, 0), r, p[2], 1.3) for r in (9, 14)]
@I('ma7', 'giro')
def _(s, f, p): s.cyl('gold', v(0, 0, 0), 11, 1.6, rr=.7, M=rot_x(R(90))); s.cyl('p0', v(0, 0, .8), 9.4, 1.4, rr=.3, M=rot_x(R(90))); [s.box('g3', v(C(a) * 7.6, S(a) * 7.6, 2.6), (.5, 1.2, .5), rr=.2, M=rot_z(a + pi / 2)) for a in np.linspace(0, 2 * pi, 13)[:-1]]; s.cone('g2', v(0, 0, 3), v(0, 6, 3), .8, .5); s.cone('g2', v(0, 0, 3), v(4.4, -2.4, 3), .8, .5); [f.arc((0, 0), 15, a, a + 1.4, p[2], 3) for a in (.6, 2.7, 4.8)]
@I('ma8')
def _(s, f, p): f.ln([(-15, 0), (15, 0)], p[1], 13, 9); f.ln([(-15, 0), (15, 0)], p[2], 6, 4, front=1); s.sphere('black', v(-9, 0, 2), 5); f.ring((-9, 0), 6.4, p[3], 1.8, front=1); [f.zap((-9, 0), (13, y), p[3], 4 + y, .8, 2) for y in (9, -9)]
@I('ma9', 'giro')
def _(s, f, p): [f.arc((0, 0), 14 - i * 2.4, i * 1.3, i * 1.3 + 4.6, p[2] if i % 2 else p[1], 2.6, flat=.55, tilt=.35, front=0) for i in range(4)]; s.sphere('black', v(0, 0, 0), 6); f.ring((0, 0), 6.6, p[3], 1.4, front=1); [rock(s, v(*q, 1), 1.4, 'stone', i) for i, q in enumerate(((-11, 6), (11, -7), (9, 9)))]
@I('ma10', 'noite')
def _(s, f, p): [s.pcone('g2' if i % 2 else 'g1', v(-4, -4, -1), v(13 - i * 3, 5 + i * 3, -3), 6 - i * .5, .3) for i in range(5)]; rock(s, v(-4, -4, 2), 6.4, 'p1', 4); s.sphere('g3', v(-6.4, -6, 6.4), 2.6); [s.sphere('p0', v(-3 + i * 2, -1 - i * 2.4, 7.4 - i * .6), 1.2) for i in range(2)]
# ---------------- PRECISÃO
@I('ap1')
def _(s, f, p): [s.torus(g, v(4, 4, -3), r, 1.5, M=rot_x(R(90))) for g, r in (('p1', 9), ('white', 5.6))]; s.sphere('red', v(4, 4, -3), 3); arrow(s, v(-13, -13, 6), v(4, 4, 0), 'silver', 'red', 'wood', 1.1)
@I('ap2', 'raios')
def _(s, f, p): skull(s, v(3, -1, -2), 1.05); arrow(s, v(-13, 14, 8), v(1.4, 2.6, 6), 'silver', 'red', 'wood', 1.1); f.star4((2, 3), 7, p[3])
@I('ap3')
def _(s, f, p): [s.box('p0', v(x, 0, 0), (1.2, 9 - i, 5), rr=.5) for i, x in enumerate((-5, 2))]; arrow(s, v(-14, 0, 2), v(14, 0, 2), 'silver', 'yellow', 'gold', 1.5); [f.ring((x, 0), 5, p[2], 1.3, 1.6, 1) for x in (-5, 2)]
@I('ap4', 'raios')
def _(s, f, p): s.torus('gold', v(0, 0, 0), 10, 1.5, M=rot_x(R(90))); s.torus('g_yellow', v(0, 0, 1), 5.6, .9, M=rot_x(R(90))); [_pc(s, 'gold', d * 14.5, d * 6.4, 2.3, .2) for d in (v(1, 0, 0), v(-1, 0, 0), v(0, 1, 0), v(0, -1, 0))]; s.sphere('g3', v(0, 0, 2), 2.2); [(lambda x, y: [_pc(s, 'g3', v(x, y, 5), v(x, y + h, 5), 1.7, .05) for h in (3, -3)])(C(a) * 13, S(a) * 13) for a in np.linspace(-pi / 2 - .9, -pi / 2 + .9, 5)]
@I('ap5', 'raios')
def _(s, f, p): [f.ring((x, x), r, p[2], w, 1.5, 1) for x, r, w in ((-11, 3.4, 1), (-4, 6, 1.5), (4, 9, 2.1))]; f.ln([(-15, -15), (4, 4)], p[1], .4, 7); arrow(s, v(-13, -13, 2), v(11, 11, 6), 'g3', 'gold', 'gold', 1.9); f.star4((11, 11), 10, p[3])
@I('ap6', 'raios')
def _(s, f, p): s.ell('brown', v(-2, 1, 0), (9, 8.6, 6), k=1); s.ell('white', v(-4, 5, 1), (8, 5.4, 6)); s.cone('gold', v(5, 0, 3), v(11, -2.6, 3), 3.2, 1.6); s.cone('gold', v(11, -2.6, 3), v(10.4, -7.4, 3), 1.7, .3); s.sphere('g_yellow', v(2.4, 3, 5.4), 2.2); s.sphere('black', v(2.8, 3, 7.2), 1); s.cone('brown', v(-2, 6.4, 5), v(5.4, 4.6, 6), 1.4, .9)
@I('ap7', 'raios')   # v62: Constelação da Caçadora
def _(s, f, p):
    E = [(-11, 4), (-6, 11), (2, 8), (10, 11), (12, 1), (5, -8), (-8, -7)]; f.ln(E + [E[0]], p[3], .9, 1.8)
    for i, (x, y) in enumerate(E): star(s, 'g_yellow' if i % 2 else 'gold', v(x, y, 3), 4.4, 1.5, 4, .4 * i, 1.5)
    s.cone('wood', v(-3, -3, 1), v(4, 4, 1), 1, 1); s.pcone('steel', v(4, 4, 1), v(8, 8, 1), 2.4, .2); s.pcone('p2', v(-5, -5, 1), v(-1, -1, 1), 2.4, .4)
@I('ap8')
def _(s, f, p): arrow(s, v(-12, -12, 0), v(11, 11, 0), 'red', 'red', 'wood', 1.3); [drop(s, 'red', v(x, y, 3), q) for x, y, q in ((8, -1, .55), (3, -7, .4), (12, -8, .35))]; f.arc((8, 8), 8, 2.4, 4.6, (240, 50, 60), 3)
@I('ap9', 'raios')   # v64: Flecha do Amanhecer (sol nascendo atrás da flecha)
def _(s, f, p): s.sphere('g_yellow', v(4, 4, -6), 8.4); [s.pcone('gold', v(4 + C(a) * 9, 4 + S(a) * 9, -6), v(4 + C(a) * 14.4, 4 + S(a) * 14.4, -6), 1.9, .1) for a in np.linspace(0, 2 * pi, 11)[:-1]]; f.ln([(-15, -15), (4, 4)], p[2], .6, 6); arrow(s, v(-12, -12, 5), v(11, 11, 7), 'steel', 'red', 'wood', 1.5)
@I('ap10', 'raios')
def _(s, f, p): f.ln([(-15, -13), (6, 6)], p[1], 2, 13); [f.ring((6, 6), r, c, w, 1, 1) for r, c, w in ((9.4, p[3], 1.4), (13, p[2], 1.1))]; arrow(s, v(-13, -12, 3), v(9, 9, 6), 'g3', 'g2', 'gold', 2.6); wing(s, 'white', v(-5, -1, 1), -1, .62, 'cream'); wing(s, 'white', v(-1, -5, 1), 1, .62, 'cream'); f.star4((11, 11), 11, W_)
# ---------------- TEMPESTADE
@I('at1')
def _(s, f, p): [arrow(s, v(-11, -11, i * .5), v(-11 + C(a) * 26, -11 + S(a) * 26, i * .5), 'silver', 'cyan', 'wood', 1) for i, a in enumerate(np.linspace(.25, 1.32, 4))]; f.star4((-9, -9), 6, W_)
@I('at2')
def _(s, f, p): arrow(s, v(-12, -12, 0), v(11, 11, 0), 'g3', 'cyan', 'wood', 1.2); [f.zap(a, b, p[2], i + 2, 1.7, 2.4) for i, (a, b) in enumerate((((-9, -3), (9, 12)), ((-3, -10), (13, 5))))]
@I('at3', 'chuva')
def _(s, f, p): [arrow(s, v(x + 5, y + 9, i), v(x - 2, y - 5, i), 'silver', 'cyan', 'wood', .9) for i, (x, y) in enumerate(((-9, 5), (-3, -5), (3, 6), (9, -3), (-10, -8)))]; f.ring((0, -12), 12, p[2], 1.2, .25)
@I('at4', 'raios')
def _(s, f, p): boot(s, (2, 1, 2), 1.05, 'blue', 'silver'); f.zap((-15, 9), (-2, -8), p[3], 3, 2.6, 2.4); f.zap((-13, 1), (-3, -11), p[2], 7, 1.8, 2.2); f.ring((0, -11), 13, p[2], 1.7, .32, 1); [f.zap((C(a) * 12, -11 + S(a) * 4), (C(a) * 16, -7 + S(a) * 6), p[3], i, 1.2) for i, a in enumerate((.2, 2.6, 5.4))]
@I('at5', 'raios')
def _(s, f, p): shard_ring(s, 9, 2, 'g_orange', 10, 3); s.sphere('g_yellow', v(4, 4, 0), 5); arrow(s, v(-13, -13, 5), v(5, 5, 4), 'iron', 'red', 'wood', 1.2); f.dots(10, AM, 7)
@I('at6', 'nuvem')
def _(s, f, p): [f.ln(curve(lambda t, i=i: (-14 + t * 24 + (S(t * 5) * 0), 7 - i * 6.5 + (0 if t < .7 else S((t - .7) * 10) * 4)), 16), p[2], 1, 3.6) for i in range(3)]; [leaf(s, 'leaf2', v(x, y, 0), v(1, .4, 0), 6, 1.8) for x, y in ((-8, 1), (2, -6), (4, 10))]
@I('at7', 'nuvem')
def _(s, f, p): U.D['tornado'][0](s); [f.arc((0, -11 + i * 6), 3 + i * 3.4, .4 + i, 4.4 + i, p[3], 2.6, flat=.4) for i in range(5)]; [s.ell('g_yellow', v(x * 3.6, 5, 10), (2, 1.2, .8), M=rot_z(R(x * -20))) for x in (-1, 1)]; f.zap((-12, 12), (-9, -4), p[3], 4, 1.8); f.zap((12, 13), (9, -2), p[3], 8, 1.8); f.arc((0, -12), 12, 2.6, 6.6, p[2], 2.4, flat=.35)
@I('at8', 'raios')
def _(s, f, p): P = [v(C(a) * 6 - 2, S(a) * 14, 0) for a in np.linspace(-1.35, 1.35, 11)]; [s.cone('blue', P[i], P[i + 1], 1.7, 1.7) for i in range(10)]; [s.sphere('gold', q, 2.1) for q in (P[0], P[5], P[-1])]; f.zap((float(P[0][0]), float(P[0][1])), (-9, 0), p[3], 2, 1.6); f.zap((float(P[-1][0]), float(P[-1][1])), (-9, 0), p[3], 5, 1.6); arrow(s, v(-9, 0, 1), v(13, 0, 1), 'g3', 'g2', 'silver', 1.1); f.zap((6, 2), (15, 12), p[2], 9, 2.2); f.zap((6, -2), (15, -12), p[2], 12, 2.2)
@I('at9', 'nuvem')
def _(s, f, p): eye(s, (0, 0, 0), .92, 'g2', 'p1'); f.zap((-6, -7), (-11, -15), p[3], 3, 1.6); f.zap((6, -7), (10, -15), p[3], 6, 1.6); [f.arc((0, 0), 14, a, a + 1.8, p[2], 2.4) for a in (.6, 3.8)]
@I('at10', 'noite')
def _(s, f, p): [f.arc((0, 5), r, a, a + 2.5, c, w, flat=.46) for r, a, c, w in ((15, .3, p[1], 4), (15, 3.4, p[1], 4), (11, 1.5, p[2], 3.4), (11, 4.7, p[2], 3.4), (7, .2, p[3], 2.6), (7, 3.2, p[3], 2.6))]; s.ell('g3', v(0, 5, 2), (3.6, 1.8, 1.4)); [f.zap(a, b, c, i + 3, w, 2.2) for i, (a, b, c, w) in enumerate((((0, 4), (1, -14), W_, 4.4), ((-7, 1), (-9, -11), p[2], 1.7), ((8, 1), (10, -10), p[2], 1.7)))]; f.ring((1, -13), 9, p[3], 1.6, .34, 1)
# ---------------- SELVAGEM
@I('as1')
def _(s, f, p): arrow(s, v(-12, -12, 0), v(11, 11, 0), 'g_green', 'green', 'wood', 1.3); [s.sphere('g_green', v(x, y, 2), r) for x, y, r in ((9, 3, 1.8), (6, -2, 1.2), (12, -3, 1.4), (4, 10, 1.3))]; drop(s, 'g_green', v(9, -8, 2), .4)
@I('as2', 'raios')
def _(s, f, p): U.D['paw'][0](s); s.scale(1.1); f.ring((0, 0), 14, p[2], 1.8)
@I('as3')
def _(s, f, p): snake(s, 1.0, 'green', 'g_red'); s.transform(np.eye(3), t=(-2, -1, 0))
@I('as4', 'chao')
def _(s, f, p): s.torus('iron', v(0, -7, 0), 10, 1.4, M=rot_x(R(20))); [s.pcone('steel', v(C(a) * 10, -6 + S(a) * 3, S(a) * -9), v(C(a) * 6, 3 + S(a) * 3, S(a) * -6), 2, .05) for a in np.linspace(0, 2 * pi, 11)[:-1]]; vine(s, [(-13, -11, 6), (-6, -9, 8), (0, -12, 8), (7, -9, 8), (13, -12, 6)], 1.3)
@I('as5', 'raios')
def _(s, f, p): s.ell('brown', v(-2, 0, 0), (8, 8, 7), k=1); s.cone('brown', v(1, 1, 2), v(8, 2, 3), 5, 3.4, k=1); s.cone('brown', v(0, -4, 2), v(6, -8, 3), 3.6, 2.4); s.ell('dark', v(5, -3, 4), (4.6, 3, 3)); [s.pcone('white', v(5 + i * 2.6, -.4, 5.4), v(5.4 + i * 2.4, -4, 5.6), 1, .05) for i in range(2)]; s.sphere('black', v(11, 3.4, 4), 1.5); s.sphere('g_yellow', v(1.6, 4, 7), 1.3); [s.sphere('brown', v(-6, 8, z), 2.8) for z in (-3, 4)]; [f.ln([(C(a) * k + 4, S(a) * k - 3) for a in np.linspace(-.7, .5, 8)], p[2], 1.4) for k in (8, 11)]
@I('as6', 'noite')
def _(s, f, p): wolf_head(s, v(-6, 3, -4), 'stone2', .72, 'g_green'); wolf_head(s, v(7, 3, -4), 'stone2', .72, 'g_green'); wolf_head(s, v(0, -4, 3), 'fur', .95, 'g_yellow')
@I('as7', 'raios')
def _(s, f, p): shard_ring(s, 9, 6.6, 'g_green', 7, 3); s.sphere('green', v(0, 0, -2), 7.4); skull(s, v(0, .6, 4), .95, 'bone', 'g_green'); f.dots(12, p[3], 6, (10, 15), (.8, 1.9))
@I('as8', 'noite')
def _(s, f, p): s.ell('dark', v(0, 2, 0), (10.4, 9.6, 8), k=2); s.ell('dark', v(0, -4, 6), (6.6, 4.6, 5), k=2); [s.cone('dark', v(x * 6.6, 8, 0), v(x * 9, 14, -1), 3.8, 1.8, k=1) for x in (-1, 1)]; [s.ell('g_yellow', v(x * 4.4, 3.4, 7.6), (2.5, 1.4, 1), M=rot_z(R(x * 20))) for x in (-1, 1)]; s.ell('red', v(0, -1.6, 11), (1.9, 1.2, 1)); s.ell('red', v(0, -8.4, 7), (4, 2.6, 3)); [_pc(s, 'white', v(x, -6, 11), v(x, -11, 11.4), 1.3, .05) for x in (-2.7, 2.7)]; [f.ln([(-15 + i * 2.6, 13 - i), (-12 + i * 2.6, -13 + i)], p[2], .4, 2.4, front=0) for i in (0, 1)]; [f.ln([(15 - i * 2.6, 13 - i), (12 - i * 2.6, -13 + i)], p[2], .4, 2.4, front=0) for i in (0, 1)]
@I('as9', 'chao')
def _(s, f, p): [vine(s, [(x + (y / 9) * (1 if k else -1) * 3, y, (4 if (i + k) % 2 else 1)) for y in (13, 7, 0, -7, -13)], 1.25, 'green' if k else 'leaf') for k in (0, 1) for i, x in enumerate((-9, 0, 9))]; [vine(s, [(x, y + S(x * .25) * 1.6, 3) for x in (-14, -7, 0, 7, 14)], 1.25) for y in (8, -1, -9)]; s.torus('brown', v(0, 0, -1), 13.4, 1.5, M=rot_x(R(90))); arrow(s, v(-13, 13, 7), v(4, -4, 9), 'g_green', 'leaf2', 'wood', 1.1)
@I('as10', 'raios')
def _(s, f, p): bird(s, (0, 9, -3), .62, 'brown', 'gold'); wolf_head(s, v(-7, -4, 2), 'stone2', .8, 'g_green'); s.ell('brown', v(8, -3, 2), (6.8, 6.4, 6), k=2); s.ell('cream', v(8, -6, 7), (3.3, 2.6, 3), k=1); s.ell('black', v(8, -4.8, 10), (1.4, 1, .8)); [s.sphere('brown', v(8 + x * 5.2, 3, 0), 2.6) for x in (-1, 1)]; [s.sphere('g_yellow', v(8 + x * 2.7, -1.8, 7.4), 1.1) for x in (-1, 1)]; [f.arc((0, -12), 12 + i * 3, 3.5, 5.9, p[2 + i], 2.2, flat=.4) for i in (0, 1)]
# ---------------- BASTIÃO
@I('tb1', 'raios')
def _(s, f, p): kite(s, v(-3, 1, 0), 1.0, 'p1', 'silver', 'gold'); f.star4((9, 4), 10, W_); [f.ln([(9, 4), (9 + C(a) * 7, 4 + S(a) * 7)], p[2], 1.4, .3) for a in (-.8, .8, 2.4, -2.4)]
@I('tb2')
def _(s, f, p): wall(s, (0, -1, 0), 4, 6, 1.05, 'iron') if 0 else [[s.box('steel' if (x + y) % 3 else 'iron', v((x - 1.5 - (y % 2) * .5) * 7, -10 + y * 5, 0), (3.2, 2.2, 2.6), rr=.6) for x in range(5)] for y in range(5)]; kite(s, v(0, -1, 5), .7, 'p1', 'gold', 'gold')
@I('tb3')
def _(s, f, p): kite(s, v(4, 0, 0), 1.0, 'steel', 'gold', 'p1'); [f.ln([(-15, y), (-4, y * .8)], p[2], .3, 2.6) for y in (9, 4, -1, -6)]; f.arc((3, 0), 13, -1.2, 1.2, p[3], 3)
@I('tb4', 'raios')
def _(s, f, p): palm(s, (0, -3, 0), .95, 'steel'); [f.ring((0, 0), r, p[2], 1.2) for r in (12, 15)]; s.sphere('g_red', v(0, -3, 3), 2.2)
@I('tb5')
def _(s, f, p): s.cone('stone', v(-9, -12, 0), v(-3, -1, 0), 4.6, 4.2, k=1); fist(s, (3, 3, 0), .9, 'stone'); [s.box('stone2', v(x, y, 6), (1.9, 1.5, 1), rr=.5, M=rot_z(q)) for x, y, q in ((-1, 5, .3), (6, 0, 1), (-6, -6, .6), (2, -2, .2))]
@I('tb6', 'chao')
def _(s, f, p): fist(s, (0, 3, 0), .95, 'steel') if 0 else hammer(s, (0, -4, 0), 1.0, 'steel', 'gold', 0); s.transform(rot_z(0)); [rock(s, v(x, y, 2), r, 'stone', i) for i, (x, y, r) in enumerate(((-12, -9, 2.8), (12, -9, 2.8), (-10, 0, 1.8), (10, 1, 1.8)))]; f.ring((0, -11), 14, p[2], 2, .3, 1)
@I('tb7')
def _(s, f, p): U.D['castle'][0](s); f.ring((0, 0), 15, p[2], 1.4)
@I('tb8', 'giro')
def _(s, f, p): s.cyl('steel', v(0, 0, 0), 9, 1.6, rr=.8, M=rot_x(R(70)) @ rot_z(R(20))); s.torus('gold', v(0, 0, 0), 9, 1.2, M=rot_x(R(70)) @ rot_z(R(20))); s.sphere('p1', v(0, .6, 1.4), 3.4); [f.arc((0, 0), 14, a, a + 2.2, p[2], 3) for a in (.4, 3.5)]
@I('tb9', 'chao')
def _(s, f, p): [s.box('stone' if i % 2 else 'stone2', v(C(a) * 11, -3 + S(a) * 4, -S(a) * 8), (2, 6.4, 2), rr=.8) for i, a in enumerate(np.linspace(.3, 2 * pi + .3, 9)[:-1])]; f.ring((0, -8), 10, p[3], 1.8, .4); s.sphere('g3', v(0, -4, 0), 2)
@I('tb10', 'raios')
def _(s, f, p): wall(s, (0, -3, -3), 4, 5, 1.0, 'stone'); [s.box('stone', v(-9 + i * 6, 10.4, -3), (2, 1.8, 2.4), rr=.5) for i in range(4)]; kite(s, v(0, -1, 5), .85, 'gold', 'white', 'g3'); f.star4((0, 3), 9, W_)
# ---------------- VINGANÇA
@I('tv1')
def _(s, f, p): hammer(s, (2, 4, 0), .95, 'p1', 'iron', -40); f.arc((-3, -5), 17, 2.7, .3, p[2], 5, front=0)
@I('tv2', 'giro')
def _(s, f, p): s.ell('p0', v(0, 0, 0), (7, 7, 5)); [s.pcone('steel' if i % 2 else 'p2', v(C(a) * 5, S(a) * 5, 1), v(C(a) * 14.6, S(a) * 14.6, 1), 2.2, .05) for i, a in enumerate(np.linspace(0, 2 * pi, 13)[:-1])]; s.sphere('g2', v(0, 0, 5), 3)
@I('tv3')
def _(s, f, p): f.arc((0, 0), 14.6, 2.2, -.9, p[2], 8); heart(s, 'red', v(-4, -4, 0), .75); s.sphere('g_white', v(-6.6, -1.4, 4.4), 1)
@I('tv4', 'giro')
def _(s, f, p): [chain(s, (C(a) * 14, S(a) * 14, -1), (C(a) * 3, S(a) * 3, 1), 4, 'iron') for a in (.8, 2.35, 3.93, 5.5)]; s.box('p1', v(0, -1.4, 3), (4.4, 3.8, 2.4), rr=.8); s.torus('iron', v(0, 2.8, 3), 2.8, 1, M=rot_x(R(90))); s.sphere('g3', v(0, -1.4, 5.8), 1.2)
@I('tv5', 'raios')
def _(s, f, p): flames(s, v(0, -12, -3), 1.5, 'g_red', 'g_orange', 4); kite(s, v(0, -1, 2), .8, 'dark', 'p1'); s.box('g2', v(0, 0, 4), (1.2, 5.4, .8), rr=.3, M=rot_z(R(45))); s.box('g2', v(0, 0, 4), (1.2, 5.4, .8), rr=.3, M=rot_z(R(-45)))
@I('tv6')
def _(s, f, p): palm(s, (0, -2, 0), 1.0, 'skin'); s.box('red', v(0, -2, 2.4), (4.6, .8, .6), rr=.3, M=rot_z(R(24))); [drop(s, 'red', v(x, y, 3), q) for x, y, q in ((-3, -7, .35), (2, -10, .45))]; f.ring((0, 0), 14.4, p[2], 1.6)
@I('tv7', 'chuva')
def _(s, f, p): hammer(s, (0, -2, 0), 1.15, 'p1', 'gold', 0); s.transform(rot_z(pi) @ rot_z(R(0))) if 0 else None; f.ln([(0, 15), (0, 2)], p[2], 1, 9); f.ring((0, -11), 13, p[3], 2, .3, 1)
@I('tv8')
def _(s, f, p): kite(s, v(0, 1, 0), .95, 'p0', 'p1', None); [s.pcone('steel', v(x, y, 1), v(x * 1.3, y * 1.2, 9), 1.7, .05) for x, y in ((-5, 6), (5, 6), (0, 2), (-4, -1), (4, -1), (0, -6))]; f.ring((0, 1), 14.6, p[2], 1.4)
@I('tv9', 'raios')
def _(s, f, p): [f.arc((0, 0), 14 - i * 2, 2.8 - i * .8, .4 - i * .8, p[2] if i % 2 else p[3], 4.6) for i in range(3)]; hammer(s, (3, 3, 0), .7, 'p1', 'gold', -45)
@I('tv10', 'raios')
def _(s, f, p): shard_ring(s, 12, 7, 'g_red', 8, 2.4); s.ell('p0', v(0, 0, 1), (8.4, 9.4, 6), k=1); s.box('p1', v(0, 4.6, 5), (8, 2, 3), rr=.8); s.box('dark', v(0, .6, 6), (6.6, 1.6, 1.4), rr=.4); [s.ell('g_yellow', v(x * 3, .6, 7.4), (1.6, .9, .6)) for x in (-1, 1)]; [s.box('iron', v(x * 1.9, -5, 6), (.6, 2.6, 1), rr=.3) for x in (-1.6, -.5, .5, 1.6)]
# ---------------- JURAMENTO
@I('tj1', 'raios')
def _(s, f, p): hammer(s, (3, 4, 0), 1.05, 'gold', 'white', -35); f.star4((4, 5), 13, p[3], 0)
@I('tj2', 'chao')
def _(s, f, p): [f.ring((0, -7), r, p[2], 1.6, .38, 1) for r in (13, 9)]; s.box('gold', v(0, -1, 0), (1.8, 9, 1.4), rr=.5); s.box('gold', v(0, 2.6, 0), (5.6, 1.8, 1.4), rr=.5); [f.ln([(x, -8), (x, 8)], p[2], 3, .4, a=.5, front=0) for x in (-10, 10, -5, 5)]
@I('tj3', 'raios')
def _(s, f, p): kite(s, v(0, 1, 0), 1.0, 'gold', 'white'); s.box('g3', v(0, 1.6, 2), (1.5, 7, .9), rr=.4); s.box('g3', v(0, 4, 2), (5, 1.5, .9), rr=.4)
@I('tj4')
def _(s, f, p): palm(s, (0, -5, 0), .82); s.sphere('g3', v(0, 7, 4), 4.4); [f.ln([(0 + C(a) * 6, 7 + S(a) * 6), (C(a) * 11, 7 + S(a) * 11)], p[2], 1.6, .3) for a in np.linspace(0, 2 * pi, 11)[:-1]]
@I('tj5')
def _(s, f, p): spear(s, (-14, -14, 0), (13, 13, 0), 'g3', 'g2', 1.4); f.ln([(-15, -15), (12, 12)], p[1], 3, 7); f.star4((10, 10), 8, W_)
@I('tj6', 'raios')   # v66: Investida Sagrada
def _(s, f, p): [f.ln([(-15, y), (-2, y * .8)], p[2], .3, 2.8) for y in (9, 3, -3, -9)]; wing(s, 'white', v(-3, 3, 1), -1, .9, 'cream'); s.box('steel', v(6, 5, 4), (6.4, 4.2, 4), rr=1.2, M=rot_z(R(-35))); s.cone('wood', v(3, 1, 3), v(-6, -11, 3), 1.5, 1.4); s.box('gold', v(6, 5, 7), (1.6, 4.4, 1.6), rr=.4, M=rot_z(R(-35))); f.star4((11, 9), 9, p[3])
@I('tj7', 'giro')
def _(s, f, p): hammer(s, (0, 5, 0), .9, 'gold', 'white', 0); [f.arc((0, 0), 14, a, a + 1.7, p[2], 3) for a in (.3, 2.4, 4.5)]; f.dots(9, p[3], 3, (6, 13))
@I('tj8', 'raios')
def _(s, f, p): s.cone('gold', v(0, -10, 0), v(0, 10, 0), 1.3, 1.1); s.cyl('gold', v(0, -11, 0), 5, 1.2, rr=.6); s.cone('gold', v(-10, 8, 0), v(10, 8, 0), 1, 1); s.sphere('g3', v(0, 11, 0), 2); [(s.cone('silver', v(x * 10, 8, 0), v(x * 13, -2, 0), .4, .4), s.cone('silver', v(x * 10, 8, 0), v(x * 7, -2, 0), .4, .4), s.ell('gold', v(x * 10, -3, 0), (4.4, 1.7, 3))) for x in (-1, 1)]
@I('tj9', 'raios')
def _(s, f, p): wing(s, 'white', v(-1.4, -4, 0), -1, 1.12, 'gold', 6); wing(s, 'white', v(1.4, -4, 0), 1, 1.12, 'gold', 6); s.sphere('g3', v(0, -3, 3), 3); f.star4((0, -3), 9, p[3])
@I('tj10', 'raios')
def _(s, f, p): sun(s, v(0, 5, -4), 8, 14, 'g3', 'g2', 7); hammer(s, (0, 1, 5), .95, 'gold', 'white', 0); f.ln([(0, 0), (0, -15)], p[3], 2, 10, a=.35)
# ---------------- LUZ
@I('sl1', 'raios')
def _(s, f, p): f.ln([(0, 15), (0, -10)], p[1], 10, 5); f.ln([(0, 15), (0, -10)], p[3], 5, 2.4, front=1); f.ring((0, -10), 11, p[3], 1.8, .35, 1); f.star4((0, -9), 11, W_); s.sphere('g3', v(0, -10, 0), 3)
@I('sl2')
def _(s, f, p): s.box('g_green', v(0, 0, 0), (3.6, 10.6, 2.6), rr=1.4); s.box('g_green', v(0, 0, 0), (10.6, 3.6, 2.6), rr=1.4); f.ring((0, 0), 14.4, p[2], 1.6); [f.star4(q, 3.4, W_) for q in ((-10, 9), (10, 10), (9, -10))]
@I('sl3', 'raios')
def _(s, f, p): s.cyl('gold', v(0, 0, 0), 11, 1.6, rr=.8, M=rot_x(R(90))); s.cyl('white', v(0, 0, .8), 8.8, 1.4, rr=.4, M=rot_x(R(90))); sun(s, v(0, 0, 3), 3.4, 8, 'g3', 'g_yellow', 4.4); f.ring((0, 0), 14.6, p[3], 1.6)
@I('sl4')
def _(s, f, p): f.ln([(-15, -6), (15, 8)], p[1], 10, 10); f.ln([(-15, -6), (15, 8)], p[3], 5, 5, front=1); orb(s, 'g3', v(-10, -4, 2), 4.4); f.star4((11, 6), 9, W_)
@I('sl5', 'giro')
def _(s, f, p): [f.arc((0, 0), 13.6, a, a + 2.6, p[2], 4) for a in (.4, 3.54)]; [_pc(s, 'g3', v(C(a) * 11.6, S(a) * 11.6, 1), v(C(a) * 11.6 - S(a) * 6, S(a) * 11.6 + C(a) * 6, 1), 3.4, .05) for a in (2.9, 6.04)]; heart(s, 'pink', v(0, 0, 0), .62)
@I('sl6')
def _(s, f, p): s.pcone('g_yellow', v(0, -9, 0), v(0, 14, 0), 7.4, .1); s.pcone('g3', v(0, -8, 3), v(0, 4, 3), 4.6, .1); s.box('gold', v(0, -4, 7), (1, 4.4, .7), rr=.3); s.box('gold', v(0, -2.6, 7), (3, 1, .7), rr=.3); f.dots(7, p[2], 4)
@I('sl7', 'raios')
def _(s, f, p): shard_ring(s, 18, 5, 'g_yellow', 10, 1.8); s.sphere('g3', v(0, 0, 3), 6); [f.ring((0, 0), r, p[2], 1.4) for r in (10, 14.4)]
@I('sl8', 'chao')
def _(s, f, p): [f.ring((0, -6), r, p[2], 1.8, .42, 1) for r in (14, 10, 5)]; [f.ln([(C(a) * 13, -6 + S(a) * 5.4), (C(a) * 13, 7 + S(a) * 5.4)], p[2], 2.4, .3, a=.7, front=S(a) < 0) for a in np.linspace(0, 2 * pi, 9)[:-1]]; s.sphere('g3', v(0, -3, 0), 3)
@I('sl9', 'raios')
def _(s, f, p): bird(s, (0, -1, 0), 1.0, 'white', 'cream'); s.torus('g_yellow', v(1.4, 11.6, 0), 3.6, .7, M=rot_x(R(-15)))
@I('sl10', 'raios')
def _(s, f, p): f.ln([(0, 15), (0, -15)], p[1], 9, 15); wing(s, 'white', v(-2, 0, -3), -1, 1.0, 'cream'); wing(s, 'white', v(2, 0, -3), 1, 1.0, 'cream'); s.cone('white', v(0, 3, 0), v(0, -13, 0), 2.6, 6, k=1); s.sphere('skin', v(0, 7.6, 1), 3.2); s.ell('gold', v(0, 8.8, 0), (3.7, 3, 3.4)); s.torus('g_yellow', v(0, 13, 0), 3.2, .7, M=rot_x(R(-20))); [s.cone('skin', v(x * 2, 1, 2), v(0, -1, 5), 1.1, .9) for x in (-1, 1)]
# ---------------- NATUREZA
@I('sn1')
def _(s, f, p): vine(s, curve(lambda t: (-12 + t * 24, -11 + S(t * 4.4) * 9 + t * 12, C(t * 5) * 3), 16), 2, 'green'); f.arc((2, 2), 13, 2.2, .1, p[2], 2.6)
@I('sn2', 'chao')
def _(s, f, p): [s.pcone('leaf' if i % 2 else 'green', v(x, -12, i % 3), v(x * 1.25, h, i % 3), 2.4, .05) for i, (x, h) in enumerate(((-11, 2), (-6, 9), (-1, 13), (4, 7), (9, 10), (12, 0)))]; vine(s, [(-14, -10, 6), (-6, -7, 7), (1, -11, 7), (8, -7, 7), (14, -11, 6)], 1.4)
@I('sn3', 'giro')
def _(s, f, p): U.D['leaf-swirl'][0](s); f.ring((0, 0), 14, p[2], 1.4); s.sphere('g3', v(0, 0, 3), 2.4)
@I('sn4')
def _(s, f, p): kite(s, v(0, 1, 0), 1.0, 'wood', 'wood2'); [s.cone('wood2', v(x, 8, 2), v(x * .6, -7, 2), .7, .4) for x in (-5, -1.6, 2, 5.4)]; [leaf(s, 'leaf2', v(x, y, 3), v(q, .6, 0), 6, 2) for x, y, q in ((-9, 7, -1), (9, 7, 1), (2, -6, 1))]; s.ell('wood2', v(1, 1, 3), (1.8, 2.6, .8))
@I('sn5', 'raios')
def _(s, f, p): flower(s, (0, 0, 0), 1.35, 'pink', 'g_yellow', 6); [leaf(s, 'leaf', v(0, -6, -2), v(x, -.3, 0), 11, 3) for x in (-1, 1)]; f.dots(8, p[3], 5)
@I('sn6', 'nuvem')
def _(s, f, p): [fly(s, q[:3], q[3], 'yellow') for q in ((-5, 3, 0, 1.05), (6, -3, 2, .95), (6, 9, -2, .7), (-7, -9, 0, .75))]
@I('sn7', 'raios')
def _(s, f, p): [vine(s, [(x * .2, -13, 0), (x * .7, -6, 1), (x, 1, 1), (x * .8 + 2, 8, 0), (x * 1.1, 13, -1)], 2.2, 'green') for x in (-10, 0, 10)]; f.ring((0, -11), 13, p[3], 1.6, .3)
@I('sn8', 'chao')
def _(s, f, p): s.cone('wood', v(0, 14, 0), v(0, 2, 0), 3.4, 4); [vine(s, [(0, 3, 0), (x * .4, -2, z), (x * .8, -5, z), (x, -11, z)], 2.6, 'wood', 'wood2') for x, z in ((-12, 0), (-6, 4), (0, 6), (6, 4), (12, 0))]
@I('sn9')
def _(s, f, p): mushroom(s, (0, 1, 0), 1.15, 'green'); f.dots(16, (170, 255, 150), 2, (7, 15), (.6, 1.8)); [f.star4(q, 3, W_) for q in ((-11, 8), (11, 5))]
@I('sn10', 'raios')
def _(s, f, p): s.cone('wood', v(0, -13, 0), v(0, 0, 0), 4.4, 3.4); [s.sphere('leaf' if i % 2 else 'green', v(x, y, z), r) for i, (x, y, z, r) in enumerate(((0, 8, -1, 7), (-8, 4, 0, 5.4), (8, 4, 0, 5.4), (-4, 12, 0, 4), (5, 12, 0, 4)))]; [s.ell('g_yellow', v(x * 1.8, -3, 3.6), (1, 1.4, .7)) for x in (-1, 1)]; s.ell('dark', v(0, -7, 3.8), (1.8, 1.8, .8)); [vine(s, [(x * 2, -5, 1), (x * 8, -6, 3), (x * 12, -1, 3)], 1.9, 'wood', 'wood2') for x in (-1, 1)]
# ---------------- LUA
@I('su1', 'noite')
def _(s, f, p): moon(s, 'g3', v(0, 8, -2), 6, (3.4, 1.8)); f.ln([(0, 7), (0, -12)], p[2], 3, 8); f.ring((0, -12), 10, p[3], 1.6, .3, 1)
@I('su2', 'noite')
def _(s, f, p): [f.arc((x, y), r, a, a + 3.4, p[3 if i else 2], 6) for i, (x, y, r, a) in enumerate(((-4, 3, 10, .4), (5, -5, 9, 3.4)))]
@I('su3', 'noite')
def _(s, f, p): [(star(s, 'g3', v(x, y, 0), 4.6 * q, 2 * q), f.ln([(x + 8 * q, y + 12 * q), (x, y)], p[1], .3, 4 * q, front=0)) for x, y, q in ((-8, -7, 1), (0, 0, 1.3), (7, -9, .8), (-7, 7, .7))]
@I('su4')
def _(s, f, p): moon(s, 'g2', v(-1, 0, 0), 7.6, (4.2, 2.2)); bubble(f, (0, 0), 14, p[2]); f.dots(6, p[3], 3, (5, 12))
@I('su5', 'noite')
def _(s, f, p): [s.pcone('g2' if i % 2 else 'g1', v(-3, -3, -1), v(13 - i * 2.4, 6 + i * 2.4, -2), 5 - i * .4, .2) for i in range(5)]; star(s, 'g3', v(-4, -4, 2), 9.4, 4, 5, .3)
@I('su6', 'noite')
def _(s, f, p): s.pcone('g1', v(0, -9, 0), v(0, 14, 0), 8, .1); s.pcone('g2', v(0, -8, 2), v(0, 6, 2), 5.6, .1); star(s, 'g3', v(0, -5, 5), 5.6, 2.4)
@I('su7')
def _(s, f, p): moon(s, 'g3', v(6, 9, -4), 5, (2.8, 1.4)); [[s.sphere('p1' if (i + j) % 2 else 'g2', v(-13 + i * 3.4, -9 + j * 4 + S(i * .9 + j) * 2.4, -j * 2), 3.2) for i in range(9)] for j in range(3)]; f.ln(curve(lambda t: (-14 + t * 28, 2 + S(t * 6) * 3)), W_, 1.6)
@I('su8', 'noite')
def _(s, f, p): [f.ln([(C(a) * 9, S(a) * 9), (C(a) * (13 + (i % 2) * 3), S(a) * (13 + (i % 2) * 3))], p[3], 2.6, .3, front=0) for i, a in enumerate(np.linspace(0, 2 * pi, 17)[:-1])]; s.sphere('black', v(0, 0, 0), 9); f.ring((0, 0), 9.6, p[3], 1.8, front=1); f.star4((6.4, 7), 7, W_)
@I('su9', 'noite')
def _(s, f, p): pts = [(-11, -7), (-6, 5), (0, -1), (5, 9), (11, 2), (7, -9)]; f.ln(pts, p[2], .9); [(star(s, 'g3', v(*q, 0), 3 + i % 2, 1.4), f.star4(q, 4, W_)) for i, q in enumerate(pts)]
@I('su10', 'noite')
def _(s, f, p): s.sphere('g2', v(0, 0, 0), 11); [s.ell('p1', v(x, y, z), (r, r, 1.4)) for x, y, z, r in ((-4, 4, 9, 2.6), (4, -2, 9.8, 2), (-2, -6, 8.4, 1.8), (5, 6, 7.4, 1.6))]; f.ring((0, 0), 13.6, p[3], 1.8)
# ---------------- OSSOS
@I('no1')
def _(s, f, p): spear(s, (-13, -13, 0), (13, 13, 0), 'bone', 'bone', 1.5); [s.pcone('bone', v(q, q, 1), v(q - 3, q + 4, 1), 1.2, .1) for q in (2, -3)]; [s.pcone('bone', v(q, q, 1), v(q + 4, q - 3, 1), 1.2, .1) for q in (0, -5)]
@I('no2', 'chao')
def _(s, f, p): U.D['raise-skeleton'][0](s); f.ring((0, -10), 13, (150, 255, 170), 1.6, .3)
@I('no3', 'raios')
def _(s, f, p): shard_ring(s, 10, 3, 'g_red', 9, 2.6); skull(s, v(0, 0, 2), .7); [bone(s, (C(a) * 9, S(a) * 9, 1), (C(a) * 14, S(a) * 14, 1), .9) for a in (.6, 1.9, 3.4, 5.2)]
@I('no4')
def _(s, f, p): [[s.cone('bone', v(x * 1, 7 - i * 4, 1), v(x * 8, 5 - i * 4, 2), 1.2, 1.1) or s.cone('bone', v(x * 8, 5 - i * 4, 2), v(x * 6, 1.6 - i * 4, 4), 1.1, .7) for x in (-1, 1)] for i in range(4)]; s.cone('bone', v(0, 9, 0), v(0, -9, 0), 1.7, 1.4); [skull(s, v(x * 10, 8, 1), .4) for x in (-1, 1)]; f.ring((0, 0), 14.6, p[2], 1.2)
@I('no5', 'chao')
def _(s, f, p): [[s.cone('bone', v(C(a) * 11 * C(R(t0)) , -12 + 24 * S(R(t0)), S(a) * -8 * C(R(t0))), v(C(a) * 11 * C(R(t0 + 18)), -12 + 24 * S(R(t0 + 18)), S(a) * -8 * C(R(t0 + 18))), 1.5 - t0 / 90, 1.3 - t0 / 90) for t0 in range(0, 85, 18)] for a in np.linspace(.2, 2 * pi + .2, 9)[:-1]]; s.sphere('g_purple', v(0, -5, 0), 3)
@I('no6', 'giro')
def _(s, f, p): [f.arc((0, 0), 14 - i * 3, i * 2, i * 2 + 3.6, p[2], 2.6) for i in range(3)]; [bone(s, (C(a) * r - C(a + 1) * 4, S(a) * r - S(a + 1) * 4, 0), (C(a) * r + C(a + 1) * 4, S(a) * r + S(a + 1) * 4, 0), 1.1) for a, r in ((.3, 10), (1.6, 10), (2.9, 10), (4.2, 10), (5.4, 10), (.9, 3))]
@I('no7')
def _(s, f, p): skull(s, v(0, -1, 0), .95, 'bone', 'g_red'); s.ell('iron', v(0, 4, -.6), (9, 7, 8)); s.box('iron', v(0, -5, 2), (12, 6, 12), sub=1); s.box('gold', v(0, 2, 7), (8, .9, 1.6), rr=.4); [s.cone('iron', v(x * 7, 6, 0), v(x * 13, 12, -1), 2, .3) for x in (-1, 1)]; s.box('iron', v(0, 0, 8), (1, 4, .8), rr=.3)
@I('no8')
def _(s, f, p): spear(s, (-12, -7, 0), (6, 14, 0), 'bone', 'bone', 1.25); spear(s, (-6, -13, 2), (13, 7, 2), 'bone', 'bone', 1.25); f.ln([(-14, -14), (0, 0)], p[2], .4, 3, front=0)
@I('no9', 'raios')
def _(s, f, p): [skull(s, v(x, y, z), q, 'bone', 'g_green') for x, y, z, q in ((-9, 5, -5, .55), (9, 5, -5, .55), (0, 8, -7, .55), (-5, -3, 0, .66), (6, -3, 0, .66), (0, -9, 4, .5))]
@I('no10', 'raios')
def _(s, f, p): s.box('bone', v(0, -7, 0), (7.4, 4.4, 3.4), rr=2, k=1); [(s.cone('bone', v(x, -3, 0), v(x * 1.35, h * .5, 1.6), 1.9, 1.6), s.sphere('bone', v(x * 1.35, h * .5, 1.6), 2.1), s.cone('bone', v(x * 1.35, h * .5, 1.6), v(x * 1.3, h, 3), 1.6, 1.1)) for x, h in ((-6, 9), (-2, 13), (2, 13), (6, 10))]; s.cone('bone', v(7, -7, 0), v(13, 0, 2), 2, 1.3); s.sphere('g_purple', v(0, -7, 3.6), 2.4)
# ---------------- PRAGA
@I('np1')
def _(s, f, p): arrow(s, v(-12, -12, 0), v(8, 8, 0), 'g2', 'green', 'wood2', 1.2); skull(s, v(8, 8, 2), .55, 'g2', 'black'); [f.ln([(-10 + i * 3, -14 + i * 2), (2 + i * 3, -2 + i * 2)], p[2], .3, 2) for i in (0, 2)]
@I('np2')
def _(s, f, p): U.D['biohazard'][0](s); s.sphere('p0', v(0, 0, -1), 3); f.dots(7, p[2], 6)
@I('np3', 'nuvem')
def _(s, f, p): [s.sphere('p1' if i % 2 else 'g1', v(x, y, z), r) for i, (x, y, z, r) in enumerate(((-7, -2, 0, 5.4), (0, 2, -1, 6.6), (7, -2, 0, 5.6), (-3, -5, 2, 5), (4, -5, 2, 5)))]; skull(s, v(0, -1, 6), .62, 'g2', 'black')
@I('np4')
def _(s, f, p): pts = [(-9, 6), (0, -7), (9, 5)]; [f.ln([pts[i], pts[(i + 1) % 3]], p[2], 1.8) for i in range(3)]; [(s.sphere('g1', v(*q, 0), 4.2), [s.cone('g2', v(q[0] + C(a) * 3.6, q[1] + S(a) * 3.6, 1), v(q[0] + C(a) * 6, q[1] + S(a) * 6, 1), .8, .6) for a in np.linspace(0, 2 * pi, 8)[:-1]]) for q in pts]
@I('np5', 'chao')
def _(s, f, p): s.ell('g1', v(0, -7, 0), (13.6, 2.4, 9)); s.ell('p0', v(0, -8, 0), (15, 2.4, 10)); [s.sphere('g2', v(x, y, z), r) for x, y, z, r in ((-6, -4, 3, 3), (3, -5, 5, 2.2), (8, -5, 0, 2.6), (-1, 1, 0, 1.7), (5, 4, 1, 1.3), (-8, 5, 0, 1.2))]; s.cone('bone', v(-1, -8, 0), v(1, 1, -2), 1.2, .9)
@I('np6', 'nuvem')
def _(s, f, p): [fly(s, q[:3], q[3]) for q in ((0, -1, 2, 1.3), (-9, 8, -2, .7), (9, 7, -2, .75), (-9, -9, 0, .6), (10, -8, 0, .65))]
@I('np7', 'raios')
def _(s, f, p): shard_ring(s, 11, 4, 'g2', 9, 3.2); s.sphere('g3', v(0, 0, 3), 5); [s.sphere('g2', v(C(a) * 13, S(a) * 13, 1), 1.6) for a in np.linspace(.2, 6.4, 7)]
@I('np8', 'giro')
def _(s, f, p): skull(s, v(0, 0, 0), .85, 'p1', 'g2'); [f.arc((0, 0), 14, a, a + 2.4, p[2], 4) for a in (.2, 2.3, 4.4)]
@I('np9', 'raios')
def _(s, f, p): s.ell('dark', v(0, 3, -1), (8.6, 9, 7), k=1); s.cone('dark', v(0, 0, 0), v(0, -13, -1), 7, 10, k=1); s.cone('cream', v(0, 0, 5), v(3, -9, 12), 3.6, .7); [s.sphere('g2', v(x * 3.2, 2.6, 6.2), 2) for x in (-1, 1)]; [s.torus('brass', v(x * 3.2, 2.6, 6), 2.2, .6, M=rot_x(R(90))) for x in (-1, 1)]; s.cyl('dark', v(0, 8, 0), 12, .9, rr=.5); s.cyl('dark', v(0, 11, -1), 6, 3, rr=1)
@I('np10', 'raios')
def _(s, f, p): [f.ln([(x + 4, 15), (x, y)], p[2], .4, 5, front=0) for x, y in ((-9, 3), (0, -4), (9, 4))]; [skull(s, v(x, y, 0), q, 'g2', 'black') for x, y, q in ((-9, 2, .55), (0, -4, .85), (9, 3, .55))]; f.ring((0, -12), 13, p[3], 1.8, .25, 1)
# ---------------- SANGUE
@I('ns1')
def _(s, f, p): s.pcone('red', v(-2, -2, 0), v(13, 13, 0), 5, .1); s.sphere('red', v(-2, -2, 0), 5); [f.ln([(-14 + i * 3, -9 - i * 2.4), (-4 + i * 2, -2 - i * 2.4)], p[2], .3, 2.6) for i in range(3)]; s.sphere('g_white', v(-1, 2, 4), 1.2)
@I('ns2')
def _(s, f, p): heart(s, 'red', v(-6, 6, -1), .7); [f.ln(curve(lambda t, k=k: (-4 + t * 13, 3 - t * 12 + S(t * 3.1) * k)), p[2], 3, 1) for k in (-4, 0, 4)]; palm(s, (9, -10, 1), .5, 'p1')
@I('ns3')
def _(s, f, p): [f.arc((3, -1 + i * 6), 15, 2.4, 3.8, p[2], 3.4) for i in (-1, 0, 1)]; [drop(s, 'red', v(x, y, 2), q) for x, y, q in ((-4, -8, .55), (3, -4, .8), (9, -10, .5))]
@I('ns4', 'giro')
def _(s, f, p): f.ring((0, 0), 14, p[2], 1.6); P = [(C(pi / 2 + i * 4 * pi / 5) * 13, S(pi / 2 + i * 4 * pi / 5) * 13) for i in range(6)]; f.ln(P, p[2], 1.4); drop(s, 'red', v(0, -3, 2), .85)
@I('ns5')
def _(s, f, p): s.cone('wood2', v(-9, -14, 0), v(4, 11, 0), 1.2, 1.2); P = [v(4 - S(t) * 15 + 2, 11 - (1 - C(t)) * 9, 0) for t in np.linspace(0, 1.75, 11)]; [s.box('steel', (P[i] + P[i + 1]) / 2, (2.9 - i * .22, 1.4, .8), rr=.3, M=look_axis(P[i + 1] - P[i])) for i in range(10)]; f.arc((0, 0), 14.6, 3.4, .2, p[2], 4)
@I('ns6')
def _(s, f, p): kite(s, v(0, 1, 0), .95, 'red', 'p0'); drop(s, 'g2', v(0, -1, 3), .55); bubble(f, (0, 0), 14.6, p[2])
@I('ns7', 'giro')
def _(s, f, p): [f.arc((C(a) * 4, S(a) * 4), 9.4, a - 1, a + 1.7, p[2], 4.6) for a in (.3, 2.4, 4.5)]; [s.sphere('red', v(C(a) * 12, S(a) * 12, 0), 1.2) for a in np.linspace(0, 6, 6)]
@I('ns8', 'chao')
def _(s, f, p): s.ell('red', v(0, -8, 0), (13.6, 2, 9)); s.ell('g2', v(1, -7, 1), (8.6, 1.6, 5)); [s.cone('red', v(x, -8, z), v(x * 1.1, h, z), 1.7, .8) or s.sphere('red', v(x * 1.1, h + 1, z), 1.7) for x, h, z in ((-5, 2, 0), (4, 6, 1), (9, -1, 0))]; f.ring((0, -8), 13, p[2], 1.2, .33, 1)
@I('ns9')
def _(s, f, p): s.sphere('glass' if 0 else 'red', v(0, -4, 0), 7.6); s.cone('silver', v(0, 3, 0), v(0, 8.6, 0), 2.8, 2.4); s.torus('gold', v(0, 9, 0), 2.7, .9); s.box('g_white', v(0, -4, 7.4), (1.2, 3.6, .6), rr=.3); s.box('g_white', v(0, -4, 7.4), (3.6, 1.2, .6), rr=.3); f.ring((0, -2), 13, p[2], 1.4)
@I('ns10', 'noite')
def _(s, f, p): s.sphere('g1', v(0, 2, -2), 11); [s.ell('p0', v(x, y, z), (r, r, 1.2)) for x, y, z, r in ((-4, 6, 6, 2.4), (4, 0, 7.6, 2), (4, 8, 5, 1.4))]; [s.pcone('p0', v(x, -12, 5), v(x * 1.02, h, 5), 2.6, .1) for x, h in ((-11, -2), (-6, -5), (0, -7), (6, -4), (11, -1))]; f.ring((0, 2), 13, p[2], 1.4)
# ---------------- PUNHO DE FERRO
@I('hp1')
def _(s, f, p): fist(s, (-6, 5, -2), .66); fist(s, (5, -3, 3), .8); [f.ln([(12, y), (15.4, y * 1.2)], p[3], 2, .4) for y in (4, -2, -8)]; f.star4((-6, 10), 5, p[3])
@I('hp2')
def _(s, f, p): U.D['sprint'][0](s); s.scale(1.05); f.zap((-15, 6), (-4, -8), p[3], 5, 2.2, 3); f.zap((-15, -2), (-2, -12), p[2], 8, 1.6, 3)
@I('hp3', 'raios')
def _(s, f, p): fist(s, (2, 4, 0), .95); f.arc((-2, -2), 15, 3.6, .9, p[2], 5, front=0); [f.ln([(-10 + i * 3, -14), (-8 + i * 3, -4)], p[2], .3, 2) for i in range(2)]
@I('hp4')
def _(s, f, p): palm(s, (-7, -4, -1), .74, 'skin'); orb(s, 'g2', v(6, 4, 3), 6.4); s.sphere('g3', v(6, 4, 7), 3.6); f.ring((6, 4), 9.4, p[3], 1.5); f.dots(7, p[3], 3, (6, 13))
@I('hp5', 'chao')
def _(s, f, p): boot(s, (-1, 4, 0), .95, 'leather', 'gold'); [rock(s, v(x, y, 1), r, 'stone', i) for i, (x, y, r) in enumerate(((-12, -8, 2.6), (12, -8, 2.6), (-9, -1, 1.5), (12, 0, 1.7), (0, -12, 3)))]; f.ring((0, -8), 14, p[2], 2, .3, 1)
@I('hp6', 'raios')
def _(s, f, p): flames(s, v(0, -13, -4), 1.7, 'g_orange', 'g_yellow', 3); s.sphere('skin', v(0, 7, 0), 3.6); s.ell('skin', v(0, -1, 0), (6, 5.4, 3.4), k=1); [s.cone('skin', v(x * 6, 2, 0), v(x * 9, -5, 2), 2.4, 2, k=1) for x in (-1, 1)]; [s.cone('skin', v(x * 9, -5, 2), v(x * 2, -6, 5), 2, 1.8, k=1) for x in (-1, 1)]; s.ell('p1', v(0, -10, 1), (9, 3, 5)); s.torus('red', v(0, 8, 0), 3.7, .7)
@I('hp7', 'raios')
def _(s, f, p): [fist(s, q[:3], q[3], 'gold' if q[4] else 'skin') for q in ((-9, 8, -5, .4, 1), (3, 9, -5, .42, 1), (11, 3, -4, .4, 1), (-10, -3, -3, .42, 1), (9, -8, 0, .44, 1), (0, 0, 3, .64, 0))]
@I('hp8', 'chao')
def _(s, f, p): [s.pcone('stone' if i % 2 else 'stone2', v(-12 + i * 5.4, -12, 0), v(-9 + i * 5.8, -7 + i * 4.6, 0), 2.8 + i * .35, .3) for i in range(5)]; f.ln([(-14, -11), (13, -11)], p[2], 1, 4)
@I('hp9')
def _(s, f, p): s.ell('brass', v(0, -2, 0), (8.6, 8, 4.6), k=1.5); [s.sphere('brass', v(x * 9.4, 3, 0), 4.2) for x in (-1, 1)]; [s.ell('brass', v(x * 3.8, 1.4, 3), (3.8, 3, 2.4)) for x in (-1, 1)]; [s.ell('brass', v(x * 2, -4 - i * 3.4, 4), (1.9, 1.6, 1.4)) for x in (-1, 1) for i in range(2)]; s.cone('brass', v(0, 5, 0), v(0, 10, 0), 3, 2.8); f.star4((-5, 5), 7, W_); f.star4((7, -3), 4, W_)
@I('hp10', 'raios')
def _(s, f, p): shard_ring(s, 16, 9, 'g2', 6, 1.6); palm(s, (0, -2, 2), 1.08, 'gold'); s.torus('g3', v(0, -2, 4.6), 2.6, .7, M=rot_x(R(90))); s.sphere('g3', v(0, -2, 4.6), 1)
# ---------------- VENTO
@I('hv1', 'giro')
def _(s, f, p): boot(s, (3, 2, 0), .82, 'p0', 'gold'); [f.arc((0, 0), 14.4 - i * 3, 2.4 + i * .5, 5.9 + i * .5, p[2], 4 - i) for i in range(2)]
@I('hv2')
def _(s, f, p): bird(s, (0, 0, 0), 1.02, 'white', 'g2', 'gold'); f.arc((0, -4), 14, 3.4, 6, p[2], 2)
@I('hv3')
def _(s, f, p): f.arc((-6, -4), 17, -.5, 1.9, p[2], 8); [f.ln([(-14, 6 - i * 6), (-2, 7 - i * 5)], p[3], .3, 1.4) for i in range(3)]
@I('hv4', 'giro')
def _(s, f, p): [f.arc((0, 0), r, a, a + 1.9, p[2] if r > 9 else p[3], 4) for r, o in ((14.4, 0), (8.4, 1)) for a in (o, o + 2.1, o + 4.2)]; s.sphere('g3', v(0, 0, 0), 2.6)
@I('hv5')
def _(s, f, p): [s.ell('g3', v(x, y - 2, 0), (3, 5, 1.6), M=rot_z(R(-16))) or [s.sphere('g3', v(x + 1.2 + (i - 2) * 1.5, y + 4.8 - abs(i - 1.6) * .8, 0), 1) for i in range(5)] for x, y in ((-6, -4), (6, 5))]; wing(s, 'white', v(-8, 6, -1), -1, .4); wing(s, 'white', v(9, -5, -1), 1, .4); [f.ln([(-14 + i * 6, -14), (-10 + i * 6, -6)], p[2], .3, 1.6) for i in range(3)]
@I('hv6', 'giro')
def _(s, f, p): [f.arc((C(a) * 7, S(a) * 7), 6.6, a + .6, a + 4.4, p[2], 3.4) for a in (.78, 2.35, 3.93, 5.5)]; crystal(s, (0, -5, 0), (0, 6, 0), 2, 'g2')
@I('hv7', 'giro')
def _(s, f, p): [f.arc((0, 0), 15 - i * 3, i * .9, i * .9 + 4.8, p[2 if i % 2 else 1], 3.4) for i in range(4)]; eye(s, (0, 0, 0), .42, 'g2', 'p1')
@I('hv8')
def _(s, f, p): s.cone('p1', v(0, 8, 0), v(-3, -12, 0), 4, 9, k=1); s.cone('p1', v(0, 6, 0), v(8, -9, -2), 4, 5, k=1); s.torus('gold', v(0, 9, 0), 4, 1.1); s.sphere('g3', v(0, 8, 4), 1.8); bubble(f, (0, 0), 14.8, p[2]); [f.arc((0, -3), 12, a, a + 1.4, p[3], 2, flat=.6) for a in (3.6, 5.2)]
@I('hv9')
def _(s, f, p): [f.ln(curve(lambda t, i=i: (-14 + t * 28, (i - 2) * (1 + t * 4.6) + S(t * 7 + i) * 1.6), 16), p[2 if i % 2 else 3], .8, 4) for i in range(5)]; s.sphere('g3', v(-11, 0, 0), 3)
@I('hv10', 'giro')
def _(s, f, p): [f.arc((0, 0), 15, a, a + 1.8, p[2], 3) for a in (.4, 2.5, 4.6)]; dragon(s, (0, 1, 0), 1.0, 'p1', 'g3', 'white')
# ---------------- HARMONIA
@I('hh1')
def _(s, f, p): palm(s, (0, -3, 0), 1.0); f.ring((0, -3), 6, p[2], 1.4, front=1); [petal(s, (x, y, 3), a, .5, 'pink') for x, y, a in ((-10, 7, 30), (11, 8, 120), (10, -9, 60), (-11, -8, 150))]
@I('hh2', 'giro')
def _(s, f, p): s.sphere('skin', v(0, 7, 0), 3.4); s.ell('p1', v(0, -1, 0), (5, 5.6, 3.2), k=1); s.ell('p1', v(0, -9, 1), (10, 3, 5)); [s.cone('p1', v(x * 5, 2, 0), v(x * 8.6, -6, 2), 2, 1.5, k=1) for x in (-1, 1)]; [f.ln(curve(lambda t, x=x: (x * (3 + t * 9), 5 + S(t * 5) * 3 + t * 3)), p[2], 1, 2.6) for x in (-1, 1)]; s.sphere('g3', v(0, -1, 3.6), 1.7)
@I('hh3', 'giro')
def _(s, f, p): [(petal(s, (C(a) * 8, S(a) * 8, 1), math.degrees(a) + 70, .95, 'pink'), f.arc((0, 0), 13.6, a - .9, a + .2, p[2], 2.6)) for a in np.linspace(0, 2 * pi, 6)[:-1]]
@I('hh4', 'giro')
def _(s, f, p): [f.ln(curve(lambda t, k=k: (S(t * 7 + k) * 7, -14 + t * 28), 24), p[2], 2, 2) for k in (0, pi)]; [s.sphere('g_green', v(S(t * 7 + k) * 7, -14 + t * 28, 1), 1.7) for t in np.linspace(.1, .9, 5) for k in (0, pi)]; heart(s, 'pink', v(0, 0, 3), .45)
@I('hh5')
def _(s, f, p): lotus(s, (0, -8, 0), .72, 'pink'); bubble(f, (0, 0), 14, p[2])
@I('hh6', 'giro')
def _(s, f, p): s.cyl('white', v(0, 0, 0), 9, 1.4, rr=.6, M=rot_x(R(90))); s.sphere('p1', v(0, 0, 0), .1); [s.ell('white' if q > 0 else 'p1', v(0, q * 4.5, 1), (4.5, 4.5, 1.6)) for q in (-1, 1)]; s.box('p1', v(-4.6, 0, .5), (4.6, 9, 1.2), rr=.2) if 0 else None; [s.sphere('p1' if q > 0 else 'white', v(0, q * 4.5, 2.4), 1.4) for q in (-1, 1)]; [f.arc((0, 0), 14.6, a, a + 2.5, p[2], 4) for a in (0, pi)]
@I('hh7', 'chao')
def _(s, f, p): [f.ring((-2, -8), r, p[3], 1.1, .35, 1) for r in (8, 11, 14)]; [rock(s, v(-2, -7 + i * 4.6 - (i > 1) * .8, 0), 4.6 - i * 1.1, 'stone' if i % 2 else 'stone2', i) for i in range(4)]; s.cone('wood', v(11, -10, 0), v(9, 8, 0), 1, .7); [s.sphere('pink', v(x, y, z), 3) for x, y, z in ((9, 9, 0), (5, 7, 1), (12, 6, -1))]
@I('hh8', 'raios')
def _(s, f, p): s.ell('skin', v(0, -1, 0), (7, 8.4, 6), k=1); [s.cone('dark', v(x * 1.6, 0, 6), v(x * 4.6, -.6, 5), .5, .4) for x in (-1, 1)]; s.box('dark', v(0, -5, 5.6), (1.8, .4, .5), rr=.2); lotus(s, (0, 6, 3), .32, 'pink'); [f.ring((0, 0), r, p[2], 1.3) for r in (12, 15)]
@I('hh9')
def _(s, f, p): [f.ln([(-15, -8 + i * 2.4), (15, 2 + i * 3.4)], c, 3, 3.6) for i, c in enumerate(((255, 120, 180), (255, 190, 120), (255, 240, 150), (150, 240, 190), (150, 200, 255)))]; palm(s, (-9, -6, 3), .55); f.star4((11, 9), 8, W_)
@I('hh10', 'raios')
def _(s, f, p): lotus(s, (0, -8, 0), 1.25, 'pink'); f.ln([(0, 0), (0, 15)], p[3], 8, 3); f.star4((0, 2), 10, W_)
# ---------------- ELEMENTAL
@I('ie1')
def _(s, f, p): orb(s, 'g_water', v(1, 1, 0), 8); [f.arc((1, 1), 12 + i * 2, 2 + i * 2, 4 + i * 2, p[2], 3) for i in range(2)]; [s.sphere('g_water', v(*q, 0), r) for *q, r in ((-11, -8, 2), (-7, -12, 1.4), (11, 11, 1.5))]
@I('ie2')
def _(s, f, p): [s.pcone('g_orange' if i % 2 else 'g_red', v(x * .6, -8, -1), v(x, h, -2), 5, .1) for i, (x, h) in enumerate(((-8, 6), (0, 15), (8, 7), (-4, 12), (4, 12)))]; s.ell('g_orange', v(0, -3, 0), (7.6, 8, 5)); [s.ell('dark', v(x * 3, -1, 5), (1.5, 1.9, .8), M=rot_z(R(x * 20))) for x in (-1, 1)]; s.ell('dark', v(0, -6.4, 4.4), (2.8, 1.5, .8))
@I('ie3', 'chao')
def _(s, f, p): [s.pcone('stone' if i % 2 else 'soil', v(x, -13, z), v(x * .55, h, z), 3.4, .2) for i, (x, h, z) in enumerate(((-12, 5, 0), (12, 6, 0), (-6, 11, -2), (6, 12, -2), (0, 3, 5)))]; [rock(s, v(*q, 3), 1.4, 'stone2', i) for i, q in enumerate(((-3, 13), (11, 11), (-12, 10)))]
@I('ie4')
def _(s, f, p): s.ell('ice', v(0, -2, 0), (7.6, 8, 5.4)); [crystal(s, (x * .6, 3, -1), (x, h, -2), 2, 'g_ice') for x, h in ((-9, 11), (0, 15), (9, 11), (-4.6, 14), (4.6, 14))]; [s.ell('g_white', v(x * 3, -.6, 5.2), (1.5, 1.9, .9)) for x in (-1, 1)]; s.ell('p0', v(0, -6, 4.8), (2.4, 1.2, .8)); [s.sphere('ice', v(x * 10, -7, 2), 2.8) for x in (-1, 1)]
@I('ie5')
def _(s, f, p): [f.arc((0, -3), r, .15, pi - .15, AM if r > 10 else W_, 2.4) for r in (14, 10)]; [f.zap((C(a) * 12, -3 + S(a) * 12), (C(a + .7) * 12, -3 + S(a + .7) * 12), AM, int(a * 9), 1.8, 2.6) for a in (.1, .8, 1.5, 2.2)]; [s.cone('brass', v(x * 12, -13, 0), v(x * 12, -4, 0), 2.6, 1.8) or s.sphere('g_yellow', v(x * 12, -3, 0), 2.8) for x in (-1, 1)]
@I('ie6', 'giro')
def _(s, f, p): [orb(s, g, v(C(a) * 8, S(a) * 8, 0), 4.6) for g, a in (('g_red', pi / 2), ('g_water', 0), ('g_green', -pi / 2), ('g_yellow', pi))]; s.sphere('g_white', v(0, 0, 2), 2.6); f.ring((0, 0), 8, p[3], 1.3)
@I('ie7', 'chuva')
def _(s, f, p): [s.sphere('stone2' if i % 2 else 'p1', v(x, 8 + y, 0), r) for i, (x, y, r) in enumerate(((-8, 0, 4.6), (-2, 3, 5.4), (5, 2, 5.4), (10, -1, 4), (1, -1, 4.6)))]; f.zap((-3, 4), (-6, -14), AM, 4, 2.6, 3); f.zap((6, 4), (8, -12), AM, 9, 1.8, 3); [f.ln([(x + 1.4, y + 4), (x, y)], p[2], 1, .6) for x, y in ((-12, -4), (0, -6), (12, -4), (2, -12), (-11, -11))]
@I('ie8')
def _(s, f, p): kite(s, v(0, 1, 0), 1.0, 'stone2', 'stone'); [rock(s, v(x, y, 2), 2.7, 'stone', i) for i, (x, y) in enumerate(((-5, 5), (4, 6), (0, 0), (-4, -3), (4, -2), (0, -7)))]; bolt(s, 'g2', [(-7, 8, 4), (-1, 3, 5), (2, 1, 5), (0, -4, 5), (1, -9, 4)], .6)
@I('ie9', 'raios')
def _(s, f, p): golem(s, (0, 0, 0), 1.0)
@I('ie10', 'giro')
def _(s, f, p): [f.ln(curve(lambda t, a=a: (C(a + t * 1.6) * 15 * (1 - t), S(a + t * 1.6) * 15 * (1 - t))), c, 5, 1.5, front=0) for a, c in ((.6, (255, 100, 50)), (2.2, (80, 170, 255)), (3.8, (130, 255, 110)), (5.3, (255, 225, 90)))]; crystal(s, (0, -8, 1), (0, 9, 1), 3.2, 'ice')
# ---------------- DRACÔNICO
@I('id1')
def _(s, f, p): dragon(s, (-5, 4, 0), .72); [s.pcone('g_orange' if i % 2 else 'g_yellow', v(3, 2, i), v(14, -4 - i * 4, i), 1, 3.6) for i in range(3)]; f.dots(6, AM, 7)
@I('id2', 'raios')
def _(s, f, p): s.ell('p1', v(0, 0, 0), (8, 10.4, 7.6)); [s.ell('p2', v(C(a) * r * 7.4, S(b) * 9.6, S(a) * r * 7), (1.6, 1.8, 1)) for b in (-.7, -.2, .3, .8) for a in (.6, 1.2, 1.9, 2.5) for r in (C(b),)]; bolt(s, 'g_yellow', [(-4, 9, 5), (-1, 5, 7), (1, 6, 7.4), (3, 1, 8), (1, -1, 8)], .8); [s.cone('wood', v(-12 + i * 3, -11, (i % 2) * 4), v(-7 + i * 3, -9, 3), 1.1, .9) for i in range(7)]
@I('id3')
def _(s, f, p): [s.pcone('g_red' if i % 2 else 'g_orange', v(-13, 8, i), v(13, 5 - i * 5.4, i), 1.2, 5.6) for i in range(4)]; s.pcone('g_yellow', v(-13, 8, 5), v(12, -3, 5), .8, 4); f.dots(9, AM, 13)
@I('id4', 'raios')
def _(s, f, p): eye(s, (0, 0, 0), 1.18, 'g_yellow', 'p1', 1); [s.pcone('p1', v(-9 + i * 4.4, 8 - abs(i - 2) * 1.4, 0), v(-10 + i * 5, 14 - abs(i - 2) * 1.6, 0), 1.8, .1) for i in range(5)]
@I('id5')
def _(s, f, p): [s.pcone('bone', v(-9 + i * 6, 6, 2), v(-11 + i * 6.4, -9, 5), 2.5, .1) for i in range(4)]; [s.sphere('p1', v(-8.6 + i * 6, 7.6, 1), 3.6, k=.6) for i in range(4)]; s.ell('p1', v(0, 12, -1), (13, 4, 4), k=1); [f.ln([(-11 + i * 6.4, -8), (-13 + i * 6.8, -15)], p[2], 2, .3) for i in range(4)]
@I('id6')
def _(s, f, p): [[s.ell('p1' if (i + j) % 2 else 'p2', v(-10.4 + i * 5.2 + (j % 2) * 2.6, 9 - j * 5, j * .9), (3.5, 4.6, 1.5), M=rot_x(R(-22))) for i in range(5)] for j in range(5)]; f.star4((-5, 6), 6, W_)
@I('id7', 'chao')
def _(s, f, p): U.D['lava'][0](s); s.scale(1.06); [rock(s, v(x, -10, 5), 2.6, 'dark', i) for i, x in enumerate((-12, 12, -5, 6))]; f.dots(8, AM, 5)
@I('id8', 'raios')
def _(s, f, p): [s.pcone('p1', v(x * 2, 0, -3), v(x * 15, 11 - i * 6, -4), 2.6, .3) for x in (-1, 1) for i in range(3)]; dragon(s, (1, -1, 2), .82); f.ring((0, 0), 14.8, p[2], 1.2)
@I('id9', 'raios')
def _(s, f, p): dragon(s, (0, 0, 0), 1.15, 'p1', 'g_yellow'); [s.pcone('g_orange', v(12, -2, 1), v(16, -6 - i * 3, 1), 1, 2) for i in range(2)]
@I('id10', 'chuva')
def _(s, f, p): [dragon(s, q[:3], q[3], g) for q, g in (((-6, 7, -5, .5), 'p1'), ((8, 5, -3, .46), 'p0'), ((-1, -5, 2, .66), 'p1'))]; [f.ln([(x, y), (x - 6, y + 9)], AM, 2, .3, front=0) for x, y in ((-10, 6), (6, 10), (-3, -1))]
# ---------------- ESPECTRAL
@I('is1')
def _(s, f, p): ghost(s, (0, 2, 0), .98); [f.ln([(x * 8, -12), (x * 11, -3)], p[2], .3, 2) for x in (-1, 1)]
@I('is2', 'noite')
def _(s, f, p): s.sphere('g3', v(3, 3, 2), 4.4); [s.pcone('g2' if i % 2 else 'g1', v(3, 3, 0), v(-12 + i * 3, -8 - i * 2, -2), 4.6 - i * .5, .2) for i in range(4)]; [s.ell('dark', v(3 + x * 1.6, 3.6, 6.2), (.7, 1.1, .5)) for x in (-1, 1)]; f.ring((3, 3), 9, p[2], 1.2)
@I('is3')
def _(s, f, p): [ghost(s, (x, y, z), q, g) for x, y, z, q, g in ((-9, 4, -5, .5, 'g1'), (-1, 2, -1, .62, 'g2'), (8, -1, 4, .74, 'g3'))]; f.ln([(-15, -10), (15, -10)], p[2], .6, 3)
@I('is4')
def _(s, f, p): heart(s, 'g2', v(0, -2, 0), 1.0); [s.ell('dark', v(x * 3.4, .4, 5), (1.4, 2, .9), M=rot_z(R(x * 14))) for x in (-1, 1)]; s.ell('dark', v(0, -5, 4.4), (2, 1.2, 1)); [f.ln(curve(lambda t, k=k: (k + S(t * 6) * 1.8, 6 + t * 9)), p[2], 1.6, .3) for k in (-5, 0, 5)]; f.star4((8, -7), 4, W_)
@I('is5')
def _(s, f, p): s.cone('p1', v(0, 6, 0), v(0, -12, 0), 6, 10, k=1); s.sphere('p1', v(0, 6, 0), 6.6, k=1); s.ell('black', v(0, 5, 5.4), (4.4, 5.2, 2.4)); [s.sphere('g2', v(x * 1.9, 5.6, 7.8), 1.1) for x in (-1, 1)]; bubble(f, (0, 0), 14.8, p[2])
@I('is6')
def _(s, f, p): [chain(s, (-13, 10 - i * 14, 0), (13, -4 - i * -4, 0), 6, 'g2') for i in range(2)]; ghost(s, (2, 2, 5), .5, 'g3')
@I('is7', 'noite')
def _(s, f, p): tomb(s, (-6, -3, 0), .92); tomb(s, (7, -5, 2), .72, 'stone2'); s.ell('soil', v(0, -12, 2), (15, 3, 7)); f.ln(curve(lambda t: (-14 + t * 28, -10 + S(t * 7) * 1.4)), p[2], 3); ghost(s, (3, 8, -3), .38, 'g2')
@I('is8', 'raios')
def _(s, f, p): eye(s, (0, 1, 0), 1.0, 'g2', 'gold'); [s.pcone('g3', v(C(a) * 11, 1 + S(a) * 8, -1), v(C(a) * 15, 1 + S(a) * 12, -1), 1.6, .05) for a in np.linspace(.3, pi - .3, 7)]; drop(s, 'g2', v(0, -11, 2), .3)
@I('is9', 'raios')
def _(s, f, p): [ghost(s, (x, y, z), q, g) for x, y, z, q, g in ((-8, 5, -4, .55, 'g1'), (8, 5, -4, .55, 'g1'), (0, -2, 2, .72, 'g3'))]; f.ring((0, 0), 14.8, p[2], 1.4)
@I('is10', 'giro')
def _(s, f, p): skull(s, v(0, 1, 0), 1.1, 'g2', 'black'); s.transform(rot_z(pi)); [f.arc((0, 0), 14.8, a, a + 2, p[2], 3) for a in (.3, 2.4, 4.5)]
