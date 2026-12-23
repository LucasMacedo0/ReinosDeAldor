"""Armas das 7 classes (v87): cada raridade e cada aparência tem desenho próprio, com runas acesas.
Um tema dá cores, enfeite, joia e forma; cada classe monta a sua arma com isso.
uso: python3 armas87.py <pasta> <classe|todas>  →  arm_<classe>.webp + armas87.json (metade de cima: arma; embaixo, a 50%: só o que brilha)"""
import sys, json, math
from concurrent.futures import ProcessPoolExecutor
import pintura as PT
from armas57 import *
AW, AH, AF = 196, 300, 22
S = (-1, 1); c_ = math.cos; s_ = math.sin
def cores(a, b, c, g, w='#fff6e8', j=None, tipo='metal'):
    cor('metal', wm=a, wm2=b); cor('madeira', wc=c); cor('reboco', wo=w); cor(None, g_w=g, wn=w, g_j=j or g, wk='#120e18')
    if tipo != 'metal': cor(tipo, wm=a)
def dd(a): return c_(R(a)), s_(R(a))
def ln(sc, g, P, r0, r1=None, z=0, n=20, k=.8): curva(sc, g, [q(p[0], p[1], p[2] if len(p) > 2 else z) for p in P], r0, r0 if r1 is None else r1, n, k)
def lam(sc, g, u0, u1, w, c=lambda t: 0, th=2.4, z=0, n=40, k=.02):
    n = max(n, int((u1 - u0) / 1.7))
    """chapa com perfil: w(t) = meia largura, c(t) = desvio do centro"""
    h = (u1 - u0) / n
    for i in range(n):
        t = (i + .5) / n; W = w(t)
        if W > .35: bx(sc, g, c(t), u0 + (u1 - u0) * t, z, (W, h * .8, th), rr=.15, k=k)
def runas(sc, u0, u1, n, c=lambda t: 0, z=3.2, e=1, sd=1, dx=0):
    rg = np.random.default_rng(sd); F = [((0, -5, 0, 5), (0, 1, 3.4, 4)), ((-2.6, -5, 0, 4), (2.6, -5, 0, 4)), ((0, -5, 0, 5), (-3, 2, 3, -1)), ((-2.4, -4, -2.4, 4), (-2.4, 0, 3, 4), (3, 4, 3, -4)), ((-3, 0, 0, 5), (0, 5, 3, 0), (3, 0, 0, -5), (0, -5, -3, 0))]
    for i in range(n):
        t = (i + .5) / n; u = u0 + (u1 - u0) * t; x = c(t) + dx
        for a, b, d, f in F[rg.integers(len(F))]: cn(sc, 'g_w', x + a * e, u + b * e, x + d * e, u + f * e, 1.15 * e, 1.15 * e, z, k=.2)
def orn(sc, kd, x, u, a, L, z=0, i=0):
    """um enfeite saindo de (x, u) na direção a (graus)"""
    if L < 3: return
    dx, du = dd(a); nx, nu = -du, dx; P = lambda f, h=0: (x + dx * L * f + nx * L * h, u + du * L * f + nu * L * h); r = L * .15; s = 1 if i % 2 else -1
    if kd == 'chama': ln(sc, 'wm2', [P(0), P(.35, .16 * s), P(.7, -.1 * s), P(1, .1 * s)], r * 1.25, .4, z, 12); ln(sc, 'g_w', [P(0), P(.25, .1 * s), P(.5, -.05 * s), P(.68, .04 * s)], r * .62, .3, z + r * .9, 10, .3)
    elif kd == 'cristal': cn(sc, 'wm2', *P(-.08), *P(.62), r * .8, r * 1.1, z, k=.2); pc(sc, 'wm2', *P(.6), *P(1), r * 1.1, .3, z, k=.2); cn(sc, 'g_w', *P(.1), *P(.55), r * .3, r * .45, z + r * .95, k=.1)
    elif kd == 'pena':
        m = P(.5); el(sc, 'wm2' if i % 2 else 'wm', m[0], m[1], z, (L * .13, L * .54, 2), a=a - 90, k=.3); cn(sc, 'g_w' if i % 3 == 0 else 'wn', *P(.08), *P(.78), 1, .5, z + 2, k=.2)
    elif kd == 'espinho': pc(sc, 'wm2' if i % 2 else 'wm', *P(-.05), *P(1), r * 1.25, .3, z); pc(sc, 'g_w', *P(.05), *P(.5), r * .4, .2, z + r, k=.2)
    elif kd == 'folha': m = P(.52); cn(sc, 'wc', *P(0), *P(.3), 1.8, 1.2, z); el(sc, 'wm2' if i % 3 else 'g_j', m[0], m[1], z + 1, (L * .2, L * .5, 2.2), a=a - 90, k=.3); cn(sc, 'wn', *P(.15), *P(.85), .8, .4, z + 3.4, k=.2)
    elif kd == 'raio': Q = [P(0), P(.34, .17 * s), P(.4, -.1 * s), P(.72, .1 * s), P(1, 0)]; [cn(sc, 'wm2', *Q[j], *Q[j + 1], r * (1.1 - j * .22), r * (.88 - j * .22), z, k=.3) for j in range(4)]; [cn(sc, 'g_w', *Q[j], *Q[j + 1], r * (.5 - j * .1), r * (.4 - j * .1), z + r * .9, k=.2) for j in range(4)]
    elif kd == 'onda': ln(sc, 'wm2', [P(0), P(.4, .22 * s), P(.86, .16 * s), P(.98, -.16 * s), P(.72, -.24 * s), P(.62, -.04 * s)], r * 1.1, .8, z, 20); ln(sc, 'g_w', [P(.05), P(.4, .16 * s), P(.76, .1 * s)], r * .4, .4, z + r, 10, .2)
    elif kd == 'gomo': ln(sc, 'wm', [P(0), P(.36, .2 * s), P(.74, .2 * s), P(1, -.12 * s), P(.86, -.26 * s)], r * 1.35, .5, z, 18); [sc.sphere('g_w', q(*P(.2 + j * .22, (.13, .24, .16)[j] * s), z + r * 1.1), r * (.42 - j * .08)) for j in range(3)]
    elif kd == 'roca': rg = np.random.default_rng(i + 5); m = P(.3); bloco(sc, 'wm', q(*m, z), (L * .3, L * .27, L * .25), rg, 3); sc.sphere('g_w', q(*P(.02), z + L * .2), L * .1); pc(sc, 'wm2', *P(.4), *P(1), r * 1.3, .5, z)
    elif kd == 'dente': bx(sc, 'wm2', *P(.4), z, (L * .2, L * .4, 4), a - 90, rr=1); bx(sc, 'wm', *P(.86), z, (L * .14, L * .14, 4.6), a - 90, rr=1); sc.sphere('g_w', q(*P(.42), z + 4.4), L * .1)
    elif kd == 'estrela': ln(sc, 'wm2', [P(0), P(.4, .1 * s), P(.66)], r * .6, .7, z, 8); m = P(.86); [pc(sc, 'g_w' if j % 2 == 0 else 'wn', *m, m[0] + c_(j * .7854 + R(a)) * L * (.3 if j % 2 == 0 else .14), m[1] + s_(j * .7854 + R(a)) * L * (.3 if j % 2 == 0 else .14), L * .075, .1, z + 2, k=.2) for j in range(8)]
    elif kd == 'asa':
        T = [P(1.05, .34 * s), P(1.02, -.02 * s), P(.8, -.32 * s), P(.42, -.5 * s)]; co = P(.5, .42 * s); cn(sc, 'wm', *P(0), *co, r * .8, r * .6, z); 
        for t in T: cn(sc, 'wm', *co, *t, r * .5, .6, z)
        for j in range(3):
            for f in np.linspace(0, 1, 9): m = (T[j][0] * (1 - f) + T[j + 1][0] * f, T[j][1] * (1 - f) + T[j + 1][1] * f); k = .2 * s_(math.pi * f); m = (m[0] + (co[0] - m[0]) * k, m[1] + (co[1] - m[1]) * k); cn(sc, 'wm2', *co, *m, 1.2, 1.5, z - 1.4, k=1)
    elif kd == 'fio': ln(sc, 'wm2', [P(0), P(.3, .16 * s), P(.66, -.12 * s), P(1, .08 * s)], r * .8, .6, z, 14); sc.sphere('g_w', q(*P(1.02, .08 * s), z), r * .62)
def nucleo(sc, kd, x, u, r, z=6, aro=1):
    if aro: an(sc, 'wm2', x, u, r + 2.4, 2.4, z - 3); an(sc, 'wm', x, u, r + 5.4, 1.4, z - 4)
    if kd == 'gema': sc.sphere('g_w', q(x, u, z), r); [cn(sc, 'wm2', x + c_(a) * r * 1.2, u + s_(a) * r * 1.2, x + c_(a) * r * .72, u + s_(a) * r * .72, r * .2, r * .13, z + r * .72, k=.3) for a in (.785, 2.356, 3.927, 5.498)]; sc.sphere('wn', q(x - r * .3, u + r * .34, z + r * .8), r * .24)
    elif kd == 'olho': el(sc, 'g_w', x, u, z, (r * 1.15, r * .84, r * .8)); el(sc, 'wk', x, u, z + r * .74, (r * .17, r * .66, r * .2)); [ln(sc, 'wm', [(x - r * 1.4, u, z), (x, u + s * r * 1.12, z + r * .5), (x + r * 1.4, u, z)], r * .26, r * .2, n=14) for s in S]; sc.sphere('wn', q(x - r * .4, u + r * .34, z + r * .74), r * .16)
    elif kd == 'caveira':
        el(sc, 'wo', x, u + r * .15, z, (r, r * .95, r * .85)); el(sc, 'wo', x, u - r * .72, z + r * .15, (r * .6, r * .42, r * .55)); [sc.ell('wk', q(x + s * r * .4, u + r * .08, z + r * .7), (r * .3, r * .3, r * .22)) for s in S]; [sc.sphere('g_w', q(x + s * r * .4, u + r * .08, z + r * .88), r * .17) for s in S]; pc(sc, 'wk', x, u - r * .42, x, u - r * .16, r * .14, .2, z + r * .8); [bx(sc, 'wk', x + i * r * .24, u - r * .86, z + r * .66, (r * .05, r * .2, r * .12)) for i in (-1, 0, 1)]
    elif kd == 'flor': [[el(sc, 'g_j' if m else 'wm2', x + c_(j * 6.283 / n + m) * r * d, u + s_(j * 6.283 / n + m) * r * d, z + m * 3, (r * .5, r * .34, 2.2), a=math.degrees(j * 6.283 / n + m), k=.3) for j in range(n)] for m, (n, d) in enumerate(((7, .95), (5, .5)))]; sc.sphere('wn', q(x, u, z + 6), r * .3)
    elif kd == 'relogio': el(sc, 'wn', x, u, z - 1, (r, r, 2.6)); [bx(sc, 'wk', x + c_(a) * r * .8, u + s_(a) * r * .8, z + 2, (r * .11, r * .05, .8), math.degrees(a), rr=.2) for a in np.linspace(0, 6.283, 13)[:-1]]; cn(sc, 'g_w', x, u, x, u + r * .66, 1.7, 1, z + 4); cn(sc, 'g_w', x, u, x + r * .42, u - r * .22, 1.9, 1.2, z + 4); sc.sphere('wm2', q(x, u, z + 4), 2.6); [bx(sc, 'wm', x + c_(a) * (r + 7), u + s_(a) * (r + 7), z - 4, (3, 3, 3), math.degrees(a), rr=.6) for a in np.linspace(0, 6.283, 11)[:-1]]
    elif kd == 'sol': sc.sphere('g_w', q(x, u, z), r * .74); [pc(sc, 'wm2' if j % 2 else 'g_w', x + c_(j * .5236) * r * .7, u + s_(j * .5236) * r * .7, x + c_(j * .5236) * r * (1.9 if j % 2 else 1.5), u + s_(j * .5236) * r * (1.9 if j % 2 else 1.5), r * .24, .3, z - 1, k=.3) for j in range(12)]; sc.sphere('wn', q(x, u, z + r * .5), r * .34)
    elif kd == 'lua': ln(sc, 'g_w', [(x + r * .72, u + r * .95), (x - r * .5, u + r * .9), (x - r * .98, u), (x - r * .5, u - r * .9), (x + r * .72, u - r * .95)], r * .1, r * .1, z, 4); lam(sc, 'g_w', u - r, u + r, lambda t: r * .34 * s_(math.pi * t) ** .8, lambda t: -r * .74 * s_(math.pi * t) + r * .42, 3, z, 24); sc.sphere('wn', q(x + r * .2, u, z + 2), r * .24)
    elif kd == 'floco': [cn(sc, 'g_w', x, u, x + c_(a) * r * 1.05, u + s_(a) * r * 1.05, r * .15, r * .08, z + 2, k=.2) or [cn(sc, 'wn', x + c_(a) * r * .6, u + s_(a) * r * .6, x + c_(a + e) * r, u + s_(a + e) * r, r * .08, r * .05, z + 2, k=.2) for e in (-.42, .42)] for a in np.linspace(.5236, 6.8, 7)[:-1]]; el(sc, 'wm', x, u, z - 2, (r, r, 3)); sc.sphere('wn', q(x, u, z + 4), r * .24)
    elif kd == 'concha': [el(sc, 'wo' if j % 2 else 'wm2', x + s_(R(b)) * r * .62, u - r * .3 + c_(R(b)) * r * .62, z, (r * .22, r * .66, r * .3), a=-b, k=.4) for j, b in enumerate((-72, -48, -24, 0, 24, 48, 72))]; sc.sphere('g_w', q(x, u - r * .3, z + r * .5), r * .42)
    elif kd == 'anel': sc.sphere('g_w', q(x, u, z), r * .56); [sc.torus('wm2' if j else 'wm', q(x, u, z), r * (1 + j * .1), r * .11, M=M0 @ rot_x(R(62 - j * 40)) @ rot_z(R(28 + j * 74))) for j in range(3)]
    elif kd == 'dragao':
        el(sc, 'wm', x, u, z, (r * .82, r * 1.05, r * .8), k=2); el(sc, 'wm', x, u - r * .7, z + r * .4, (r * .54, r * .6, r * .55), k=2); [(pc(sc, 'wo', x + s * r * .5, u + r * .6, x + s * r * 1.25, u + r * 1.75, r * .27, .3, z), el(sc, 'g_w', x + s * r * .42, u + r * .16, z + r * .72, (r * .22, r * .12, r * .14), a=s * 24), pc(sc, 'wm2', x + s * r * .7, u, x + s * r * 1.5, u + r * .4, r * .22, .3, z), pc(sc, 'wn', x + s * r * .3, u - r * .95, x + s * r * .3, u - r * 1.36, r * .1, .2, z + r * .7)) for s in S]; [sc.sphere('wk', q(x + s * r * .2, u - r * 1.0, z + r * .92), r * .08) for s in S]
    elif kd == 'lobo': el(sc, 'wm', x, u, z, (r * .85, r * .8, r * .7), k=2); cn(sc, 'wm2', x, u - r * .2, x, u - r * .95, r * .5, r * .28, z + r * .5, k=2); [(pc(sc, 'wm', x + s * r * .55, u + r * .4, x + s * r * .85, u + r * 1.35, r * .34, .3, z), el(sc, 'g_w', x + s * r * .36, u + r * .06, z + r * .66, (r * .19, r * .1, r * .12), a=s * 24)) for s in S]; sc.sphere('wk', q(x, u - r * 1.0, z + r * .72), r * .15)
# ---------------------------------------------------------------- temas: cores, enfeite, joia, forma da lâmina, força (0 simples … 5 cheia)
T = dict(
 t0=(('#8f959e', '#6a5a48', '#7a5638', '#cfd8e4'), None, 'nada', 'reta', 0), t1=(('#a87a4a', '#d8b27a', '#4a3a2a', '#9af08a', '#f4e8d0'), 'espinho', 'gema', 'reta', 1), t2=(('#a8bcdc', '#4a6cb4', '#2c3352', '#6ac0ff'), 'pena', 'gema', 'curva', 2),
 t3=(('#5a4a86', '#a884e0', '#241c38', '#d08aff', '#f4e8ff'), 'cristal', 'olho', 'dupla', 3), t4=(('#f4c04a', '#fff0c0', '#7a2a1c', '#ffe06a', '#fffbe8', '#ff6a3a'), 'pena', 'sol', 'larga', 4), t5=(('#3a2230', '#c01f38', '#1c1218', '#ff4a62', '#ffd6cc', '#ffb03a'), 'espinho', 'olho', 'maldita', 5),
 chamas=(('#6a2a1a', '#ff9a2a', '#2a1410', '#ffd84a', '#fff4b0', '#ff5a1a'), 'chama', 'gema', 'chama', 4), geada=(('#8ec8ec', '#e4f6ff', '#3a6a94', '#bff4ff', '#ffffff', '#5ac0ff'), 'cristal', 'floco', 'cristal', 4), sombras=(('#3a2a58', '#7a4ac0', '#1a1228', '#d07aff', '#f0dcff'), 'gomo', 'olho', 'curva', 4),
 colosso=(('#8c8272', '#ffd05a', '#4a3a2a', '#ffe08a', '#fff4d8', None, 'pedra'), 'roca', 'gema', 'larga', 4), relogio=(('#c8923a', '#ffe4a0', '#4a2e1c', '#7af0ff', '#fff8e0'), 'dente', 'relogio', 'dupla', 4), vazio=(('#2a2048', '#6a4ad0', '#120e20', '#a070ff', '#e8dcff', '#5affff'), 'cristal', 'anel', 'partida', 5),
 aurora=(('#2ab8a0', '#ff9ad8', '#1c4a5a', '#7affd8', '#f0fff8', '#c88aff'), 'fio', 'gema', 'curva', 4), rosas=(('#3f7a3a', '#ff6a9a', '#2a4a24', '#ffb0cc', '#fff0f4', '#e02a5a', 'folha'), 'folha', 'flor', 'espinhada', 4), trovao=(('#2a4a9a', '#ffe04a', '#1a2448', '#8af0ff', '#ffffff'), 'raio', 'gema', 'raio', 5),
 oceano=(('#1f7ab0', '#8ae8f4', '#174a6a', '#7af4ff', '#fff4e8', '#ff8a7a'), 'onda', 'concha', 'curva', 4), floresta=(('#6a4a2a', '#7ac04a', '#4a3420', '#c8ff7a', '#fff8c8', '#ffb03a', 'casca'), 'folha', 'gema', 'espinhada', 4), ouro=(('#ffc83a', '#fff4d0', '#7a1c34', '#fff0b0', '#ffffff', '#e02a4a'), 'espinho', 'sol', 'larga', 4),
 sangue=(('#7a1424', '#3a1820', '#1a0c10', '#ff3a4a', '#ffd8d0'), 'espinho', 'caveira', 'maldita', 5), lunar=(('#8a96c8', '#eef2ff', '#3a4070', '#cfdcff', '#ffffff', '#9ab4ff'), 'estrela', 'lua', 'curva', 4), dragao=(('#c8441e', '#ffb04a', '#4a1a12', '#ffe04a', '#fff0d0'), 'asa', 'dragao', 'espinhada', 5),
 veneno=(('#3a5a2a', '#8a4ac0', '#22301c', '#a8ff4a', '#f0ffd0'), 'gomo', 'olho', 'curva', 4), divina=(('#fff4d8', '#ffc84a', '#a8782a', '#fff0a0', '#ffffff', '#7ae0ff'), 'pena', 'sol', 'larga', 5), sombria=(('#2e2442', '#8a5ae0', '#140e1e', '#b85cff', '#e8dcc8'), 'gomo', 'caveira', 'maldita', 5), infinito=(('#3a4590', '#f4cf6a', '#20265a', '#6af0ff', '#ffffff', '#a070ff'), 'estrela', 'anel', 'dupla', 5),
 l_solar=(('#fff0d0', '#ffc040', '#8a5a1a', '#ffe884', '#ffffff', '#ff9a3a'), 'raio', 'sol', 'larga', 5), l_cosmico=(('#2c3c94', '#e8c870', '#141a48', '#9adcff', '#ffffff', '#ff9af0'), 'estrela', 'anel', 'dupla', 5), l_julgamento=(('#fff2d2', '#d8a83a', '#6a4a2a', '#ffe884', '#ffffff'), 'pena', 'olho', 'larga', 5), l_trovao=(('#e4eaf8', '#5a8ae0', '#2a3a70', '#8af0ff', '#ffffff'), 'raio', 'gema', 'raio', 5),
 l_vazio=(('#4c4666', '#8a5ae0', '#1a1628', '#b85cff', '#f0e0ff'), 'cristal', 'anel', 'partida', 5), l_abissal=(('#48564e', '#2a8a6a', '#18221e', '#46ffa4', '#e4f0dc'), 'gomo', 'caveira', 'maldita', 5), l_pesadelo=(('#4a4058', '#7a3ab0', '#1a1424', '#c060ff', '#f4e0ff'), 'gomo', 'olho', 'maldita', 5), l_peste=(('#4a5a4c', '#8ab03a', '#222a20', '#7aff3a', '#f0ffd8'), 'gomo', 'caveira', 'espinhada', 5),
 l_alquimista=(('#6c6672', '#c03a44', '#2a2228', '#ff3a44', '#ffe4e0'), 'fio', 'gema', 'curva', 5), l_carmesim=(('#524448', '#e8502a', '#241a1c', '#ff5a2a', '#ffe8d0'), 'chama', 'gema', 'chama', 5), l_ceifador=(('#5a565e', '#a02028', '#1c181c', '#ff3a34', '#ece0d0'), 'espinho', 'caveira', 'maldita', 5), l_vampiro=(('#54484e', '#b01c34', '#1e1418', '#ff3a48', '#ffe0e0'), 'asa', 'gema', 'maldita', 5),
 l_luz=(('#fff6e0', '#f0c860', '#a8884a', '#ffe884', '#ffffff', '#8ae0ff'), 'pena', 'sol', 'larga', 5), l_vida=(('#d8f0dc', '#5ac06a', '#4a6a3a', '#a8ffb0', '#ffffff', '#ff9ac0'), 'folha', 'flor', 'curva', 5), l_alvorada=(('#fff0e8', '#ffa8c8', '#a86a7a', '#ffd0e8', '#ffffff', '#ffd884'), 'pena', 'sol', 'larga', 5), l_aguas=(('#d4f0f4', '#3aa8d0', '#2a5a7a', '#7aeaff', '#ffffff', '#ffc0b0'), 'onda', 'concha', 'curva', 5),
 l_penumbra=(('#565068', '#9a6ae0', '#1e1a2a', '#b86aff', '#f4ecff'), 'cristal', 'lua', 'curva', 5), l_ceifavida=(('#4c5c5a', '#2aa88a', '#1a2422', '#46ffc4', '#e8f4e8'), 'espinho', 'caveira', 'maldita', 5), l_eclipse=(('#3c3660', '#d8b8ff', '#16122a', '#b07aff', '#ffffff', '#ffc86a'), 'estrela', 'lua', 'dupla', 5), l_ceifalma=(('#3e4e48', '#7ae0b0', '#161e1a', '#4affa8', '#e8f0e0'), 'gomo', 'caveira', 'curva', 5),
 l_sangue=(('#5c5058', '#c02838', '#241a1e', '#ff3a44', '#ffe8e4'), 'espinho', 'gema', 'maldita', 5), l_alqsangue=(('#54444a', '#e0503a', '#221a1a', '#ff4a3a', '#ffe8dc'), 'fio', 'gema', 'curva', 5), l_santificada=(('#a8a4b4', '#c82c40', '#3a2a30', '#ff3a48', '#ffffff'), 'pena', 'gema', 'larga', 5), l_vital=(('#8a8894', '#d83a48', '#3a3038', '#ff4a4a', '#ffffff', '#ffb0a0'), 'folha', 'flor', 'curva', 5),
 l_fortaleza=(('#f8f2e2', '#e8b840', '#8a6a3a', '#ffe884', '#ffffff', '#7ac8ff'), 'pena', 'sol', 'larga', 5), l_astral=(('#c4d2ec', '#5a7ad0', '#2a3460', '#96dcff', '#ffffff', '#ffe08a'), 'estrela', 'anel', 'dupla', 5), l_sol=(('#fff0c8', '#f0a828', '#8a4a1a', '#ffe070', '#ffffff', '#ff7a3a'), 'raio', 'sol', 'larga', 5), l_aurora=(('#f8ecec', '#e888b8', '#8a5a78', '#ffc0e0', '#ffffff', '#8ae8ff'), 'pena', 'flor', 'curva', 5),
 l_baluarte=(('#40605c', '#8ac8b0', '#182422', '#46ffa8', '#e8f4e8'), 'gomo', 'caveira', 'larga', 5), l_abismo=(('#3e5660', '#2a9ab0', '#142028', '#4affc0', '#e4f8f4'), 'onda', 'olho', 'maldita', 5), l_santificado=(('#b0a8b4', '#b82838', '#3a2a30', '#ff3a44', '#ffffff'), 'pena', 'gema', 'larga', 5), l_cavaleiro=(('#5a565e', '#b81c2c', '#221a1e', '#ff3a40', '#f0e4dc'), 'espinho', 'caveira', 'espinhada', 5), l_monarca=(('#8c2a30', '#f0b040', '#3a141a', '#ff4a3a', '#fff0d8', '#ffd86a'), 'espinho', 'dragao', 'larga', 5))
CLS = dict(guerreiro=[], mago='solar cosmico julgamento trovao vazio abissal pesadelo peste alquimista carmesim ceifador vampiro', guardiao='fortaleza astral sol aurora vazio baluarte pesadelo abismo santificado carmesim cavaleiro monarca', sacerdotisa='luz vida alvorada aguas penumbra ceifavida eclipse ceifalma sangue alqsangue santificada vital', necromante=[], monge=[], invocador=[])
COM = ['t0', 't1', 't2', 't3', 't4', 't5', 'chamas', 'geada', 'sombras', 'colosso', 'relogio', 'vazio', 'aurora', 'rosas', 'trovao', 'oceano', 'floresta', 'ouro', 'sangue', 'lunar', 'dragao', 'veneno', 'divina', 'sombria', 'infinito']
def lista(c): e = CLS[c]; L = COM + (['l_' + k for k in e.split()] if e else []); return L + ['e:' + k for k in L] if c == 'guardiao' else L
# ---------------------------------------------------------------- peças comuns
def haste(sc, u0, u1, r, f, orna=None, torto=0):
    P = [(torto * s_(i * 1.3), u0 + (u1 - u0) * i / 6) for i in range(7)]; ln(sc, 'wc', P, r, r * .95, 0, 26); A = [.1, .16, .5, .56, .93] + ([.3, .36, .74] if f > 2 else [])
    for t in A: an_ = sc.torus('wm2', q(torto * s_(t * 6 * 1.3), u0 + (u1 - u0) * t), r + .5, 1.5, M=np.stack([X_, V_, U], 1)); 
    if f > 1: ln(sc, 'g_w', [(P[0][0] + s_(t * 22) * r * .9, u0 + (u1 - u0) * (.18 + t * .7), c_(t * 22) * r * .9 + 1.2) for t in np.linspace(0, 1, 40)], 1.1, 1.1, 0, 60, .2)
    pc(sc, 'wm2', P[0][0], u0 + 2, P[0][0], u0 - 14, r * 1.2, .4); sc.sphere('g_j' if f else 'wm2', q(P[0][0], u0 + 4), r * 1.25)
def leque(sc, kd, x, u, n, a0, a1, L, r0=0, z=-1, cresce=.5):
    if not kd: return
    for i in range(n): t = i / max(1, n - 1); a = a0 + (a1 - a0) * t; dx, du = dd(a); orn(sc, kd, x + dx * r0, u + du * r0, a, L * (1 - cresce * abs(t - .5) * 1.2), z + (i % 2) * 1.5, i)
# ---------------------------------------------------------------- espada
def lamina87(sc, fm, u0, u1, w, f):
    H = u1 - u0; po = lambda t, a=.82: 1 if t < a else max(0, (1 - t) / (1 - a)) ** .75; zero = lambda t: 0
    if fm == 'reta': W = lambda t: w * po(t); C = zero
    elif fm == 'larga': W = lambda t: w * (1.12 + .34 * t if t < .74 else 1.37 * ((1 - t) / .26) ** .8) * (.86 if t < .05 else 1); C = zero
    elif fm == 'curva': C = lambda t: 26 * t * t - 13 * t; W = lambda t: w * (.92 + .34 * s_(t * 2.6)) * po(t, .62)
    elif fm == 'chama': C = lambda t: 5.4 * s_(t * 15) * min(1, 1.2 - t); W = lambda t: w * 1.05 * po(t, .7)
    elif fm == 'cristal': W = lambda t: w * (1.05 + .34 * abs(((t * 4) % 1) - .5) * 2) * po(t, .72); C = zero
    elif fm == 'raio': C = lambda t: (abs(((t * 3.2) % 1) - .5) * 4 - 1) * 8 * (1 - t * .5); W = lambda t: w * .95 * po(t, .7)
    elif fm == 'espinhada': W = lambda t: w * (1 + .28 * s_(t * 9)) * po(t, .74); C = zero
    elif fm == 'maldita': W = lambda t: w * (1.3 - .24 * t + .24 * (1 - ((t * 5.4) % 1))) * po(t, .78); C = lambda t: 2.4 * s_(t * 5)
    else: W = lambda t: w * po(t); C = zero
    if fm == 'dupla':
        for s in S: lam(sc, 'wm', u0, u1, lambda t: w * .56 * po(t, .7), lambda t, s=s: s * w * (.86 - .22 * max(0, t - .7) / .3), 2.6); ln(sc, 'wn', [(s * w * 1.36, u0 + H * t, 1.5) for t in (.02, .3, .7)], 1.1, 1, 0, 12, .2)
        lam(sc, 'g_w', u0 + 4, u1 - H * .2, lambda t: w * .22 * po(t, .8), zero, 1.4, 0, 30); [bx(sc, 'wm2', 0, u0 + H * t, 1, (w * 1.1, 2.4, 3.2), rr=1) for t in (.2, .45, .7)]; W = lambda t: w * 1.4 * po(t, .7); C = zero
    elif fm == 'partida':
        rg = np.random.default_rng(4)
        for i in range(6): t = (i + .5) / 6; x = 4.6 * (-1) ** i * (1 + t); y = u0 + H * t; ww = w * (1.25 - .75 * t); lam(sc, 'wm', y - H * .075, y + H * .075, lambda e: ww * (.7 + .5 * s_(math.pi * e)), lambda e: x + (e - .5) * 7 * (-1) ** i, 3.2, 0, 10); cn(sc, 'wm2', x - ww, y, x + ww * .6, y + H * .05, 1.4, 1, 3)
        ln(sc, 'g_w', [(4 * s_(i * 1.9), u0 + H * i / 9, -1) for i in range(10)], 4, 1.6, -1, 40, .4); W = lambda t: w; C = zero
    else:
        lam(sc, 'wm', u0, u1, W, C, 2, 0); lam(sc, 'wm', u0, u1 - 2, lambda t: W(t) * .72, C, 2, .9); lam(sc, 'wm2', u0 + 3, u1 - H * .16, lambda t: W(t * .84) * .4, lambda t: C(t * .84), 1.2, 2.4, 36)
        for s in S: ln(sc, 'wn', [(C(t) + s * W(t) * .93, u0 + H * t, 1.6) for t in np.linspace(.03, .97, 26)], 1.05, .5, 0, 50, .2)
        if f: ln(sc, 'g_w', [(C(t), u0 + H * t, 3.8) for t in np.linspace(.05, .84, 16)], 1.5 + .16 * f, .7, 0, 40, .2)
    return W, C
def espada(sc, th, seed):
    K, kd, nu, fm, f = T[th]; cn(sc, 'wc', 0, 2, 0, 33, 4.2, 4); [an(sc, 'wm2', 0, 6 + i * 6, 4.3, 1.2) for i in range(5)]; el(sc, 'wm2', 0, -3, 0, (7.4, 7.4, 6.6)); sc.sphere('g_w' if f else 'wm', q(0, -3, 5), 3.4)
    u0, u1, w = 44, 158 + f * 8, 10.5 + f * 1.5; W, C = lamina87(sc, fm, u0, u1 + (14 if fm in ('larga', 'maldita') else 6), w, f); H = u1 - u0
    if f == 0: bx(sc, 'wm2', 0, 38, 0, (21, 4, 4.4), rr=2); return
    g = 16 + f * 5
    for s in S: ln(sc, 'wm2', [(0, 38), (s * g * .55, 36 - f), (s * g, 44 + f), (s * g * (1.08 if f < 4 else .92), 54 + f * 3)], 5.6 + f * .3, 1, 1, 18); (f > 2 and ln(sc, 'wm', [(s * 4, 34), (s * g * .5, 27), (s * g * .82, 24)], 4, .6, 0, 10))
    if f > 1: [orn(sc, kd, s * (g * .72), 42, 90 - s * 48, 13 + f * 3.4, 2, i) for i, s in enumerate(S)]
    if f > 2 and fm not in ('dupla',): [orn(sc, kd, C(t) + s * W(t) * .8, u0 + H * t, 90 - s * (64 - 26 * t), 17 + f * 2 - 9 * t, -1.6, i) for i, t in enumerate((.12, .36, .6) if f > 4 else (.14, .46)) for s in S]
    if f > 1: runas(sc, u0 + H * .14, u0 + H * .74, 4 + (f > 3), lambda t: C(.14 + .6 * t), 4.6, .92 + f * .05, seed)
    nucleo(sc, nu, 0, 40, 6.4 + f * .9, 5, f > 2)
# ---------------------------------------------------------------- cajado do mago
def cajado(sc, th, seed):
    K, kd, nu, fm, f = T[th]; haste(sc, -8, 138, 4.4, f, torto=1.6 if f < 4 else 0); c = 176; r = 9 + f * 1.4
    if f == 0: [ln(sc, 'wc', [(0, 134), (s * 15, 146), (s * 15, 168), (s * 4, 180)], 4.4, 1.6, 0, 16) for s in S]; sc.sphere('g_w', q(0, 162), 9); return
    est = seed % 4 if f > 2 else 0; g = 'wm2'
    if est == 0:
        for s in S: ln(sc, 'wm', [(0, 132), (s * (17 + f * 2), 142), (s * (25 + f * 2), 172), (s * (13 + f), 200 + f * 2)], 5.4 + f * .3, .9, 0, 22); ln(sc, 'g_w', [(s * 3, 140, 5), (s * (15 + f * 2), 148, 5), (s * (22 + f * 2), 172, 4)], 1.3, .7, 0, 14, .2)
    elif est == 1: an(sc, 'wm', 0, c, r + 15, 3.8); an(sc, 'g_w', 0, c, r + 15, 1.2, 3.6); [cn(sc, 'wm2', c_(R(a)) * (r + 3), c + s_(R(a)) * (r + 3), c_(R(a)) * (r + 14), c + s_(R(a)) * (r + 14), 2, 1.6) for a in (45, 135, 225, 315)]; cn(sc, 'wm', 0, 130, 0, c - r - 12, 7, 4)
    elif est == 2: lam(sc, 'wm', c - 40, c + 40, lambda t: 9 * s_(math.pi * t) ** .7 + 1, lambda t: -40 * s_(math.pi * t) + 14, 3.4, 0, 44); ln(sc, 'g_w', [(-40 * s_(math.pi * t) + 14, c - 40 + 80 * t, 4) for t in np.linspace(.08, .92, 18)], 1.8, 1.8, 0, 34, .2); cn(sc, 'wm', 0, 130, -6, c - 34, 6, 4); [cn(sc, 'wm2', -26, c + s * 5, -r, c + s * 3, 1.8, 1.5) for s in S]
    else: [ln(sc, 'wm' if i % 2 else 'wm2', [(0, 130), (c_(R(a)) * 14, 150), (c_(R(a)) * 27, c - 4 + 8 * s_(R(a)), 6 * c_(i)), (c_(R(a)) * 11, c + 30)], 4.8, .8, 0, 20) for i, a in enumerate((180, 215, 325, 0, 270))]
    leque(sc, kd, 0, c, 5 + f, 200, -20, 22 + f * 3.4, r + (13 if est == 1 else 4 if est == 3 else 9), -3); [orn(sc, kd, s * 5, 134, 90 - s * 100, 15 + f * 2.4, 1, i) for i, s in enumerate(S)]
    nucleo(sc, nu, 0, c, r + 1, 6, est in (1, 3)); f > 2 and [sc.sphere('g_j', q(c_(a) * (r + 30), c + s_(a) * (r + 26), 3), 2.4 + (i % 2)) for i, a in enumerate(np.linspace(.4, 5.9, 5))]
# ---------------------------------------------------------------- cetro da sacerdotisa
def cetro(sc, th, seed):
    K, kd, nu, fm, f = T[th]; haste(sc, -8, 136, 3.9, f); c = 172; r = 8 + f * 1.3
    if f == 0: cn(sc, 'wm', 0, 134, 0, 158, 5, 6); an(sc, 'wm', 0, c, 15, 3); sc.sphere('g_w', q(0, c), 8); return
    cn(sc, 'wm2', 0, 132, 0, 146, 7, 4.4); an(sc, 'wm', 0, c, r + 12, 3.2 + f * .2); an(sc, 'g_w', 0, c, r + 12, 1.1, 3.4); est = seed % 3 if f > 2 else 0
    for s in S:
        n = 3 + f
        if est == 0: [orn(sc, kd, s * (r + 11), c - 10 + i * 5, 90 - s * (98 - i * 15), 25 + f * 4 - i * 2.4, -2 + i % 2, i) for i in range(n)]
        elif est == 1: ln(sc, 'wm2', [(0, 140), (s * 26, 146), (s * 42, 172), (s * 30, 204)], 5, 1, -1, 20); [orn(sc, kd, s * (30 + 9 * s_(i * .9)), 152 + i * 11, 90 - s * (76 - i * 12), 20 + f * 2, -2, i) for i in range(5)]
        else: [orn(sc, kd, c_(R(a)) * (r + 11), c + s_(R(a)) * (r + 11), a if s > 0 else 180 - a, 19 + f * 3, -2, i) if s > 0 else orn(sc, kd, -c_(R(a)) * (r + 11), c + s_(R(a)) * (r + 11), 180 - a, 19 + f * 3, -2, i) for i, a in enumerate((-30, 0, 30, 60))]
        orn(sc, kd, s * 4, 134, 90 - s * 122, 14 + f * 2.4, 1, 1); f > 2 and (ln(sc, 'wm2', [(s * (r + 12), c - 6), (s * (r + 20), c - 24), (s * (r + 14), c - 40)], 1.2, 1, 3, 10), sc.sphere('g_j', q(s * (r + 14), c - 43, 3), 3.4))
    pc(sc, 'wm2', 0, c + r + 12, 0, c + r + 28 + f * 2, 5, .4); sc.sphere('g_j', q(0, c + r + 13, 3), 3.4); nucleo(sc, nu, 0, c, r + 1, 6, 0)
# ---------------------------------------------------------------- martelo do guardião
def martelo(sc, th, seed):
    K, kd, nu, fm, f = T[th]; haste(sc, -2, 128, 4.9, f); c = 152; W = 25 + f * 2.6; H = 15 + f * 2
    if f == 0: bx(sc, 'wm', 0, c, 0, (W, H, 13), rr=3); [bx(sc, 'wm2', s * (W - 2), c, 0, (5, H + 3, 16), rr=2) for s in S]; return
    est = seed % 3 if f > 2 else 0
    if est == 0: bx(sc, 'wm', 0, c, 0, (W * .82, H * .86, 14), rr=4); [(bx(sc, 'wm2', s * (W + 1), c, 0, (8 + f * .6, H + 6, 18), rr=4), bx(sc, 'g_w', s * (W - 10), c, 11, (1.3, H * .8, 4), rr=.6)) for s in S]
    elif est == 1:   # cabeça em cunha: de um lado bate, do outro fura
        bx(sc, 'wm', 8, c, 0, (W * .7, H * .9, 14), rr=4); bx(sc, 'wm2', W + 6, c, 0, (9, H + 8, 18), rr=4); [cn(sc, 'wm', -10, c + s * 7, -W - 16, c + s * 2, 11, 5, 0, k=2) for s in S]; pc(sc, 'wm2', -W - 6, c, -W - 32, c - 6, 9, .5); bx(sc, 'g_w', W - 7, c, 11, (1.4, H * .8, 4), rr=.6)
    else: el(sc, 'wm', 0, c, 0, (W * .9, H * 1.05, 17), k=2); [(el(sc, 'wm2', s * W * .86, c, 0, (11, H + 5, 17), k=1), [pc(sc, 'wm2', s * (W + 4), c + i * 13, s * (W + 21), c + i * 19, 6, .5) for i in (-1, 0, 1)]) for s in S]; an(sc, 'wm2', 0, c, H + 3, 2.6, 8)
    [orn(sc, kd, s * W * .55, c + H - 2, 90 - s * (18 + 22 * j), 18 + f * 3.6 - j * 3, -2, j) for s in S for j in range(2 + (f > 3))]; orn(sc, kd, 0, c + H, 90, 22 + f * 4, 1, 0)
    [orn(sc, kd, s * 6, c - H - 2, 90 - s * 128, 13 + f * 2, 1, 1) for s in S]; runas(sc, c - H * .5, c + H * .5, 2, z=15, e=.95, sd=seed, dx=-W * .56 if est == 0 else -8); runas(sc, c - H * .5, c + H * .5, 2, z=15, e=.95, sd=seed + 9, dx=W * .56); nucleo(sc, nu, 0, c, 9 + f * 1.1, 15)
# ---------------------------------------------------------------- foice do necromante
def foice(sc, th, seed):
    K, kd, nu, fm, f = T[th]; haste(sc, -8, 176, 4.6, f, torto=2.6); c = 184; B = 52 + f * 4.6
    def fol(L, h, w, dy, g='wm', z=0, bri=1):
        P = lambda t: (L * s_(t * 1.75) * (1 - .1 * t), c + dy + h * s_(t * 2.6) - (h + 28 + f * 4) * t ** 2.2); n = 80; Q = [P(t) for t in np.linspace(0, 1, n + 1)]
        for i in range(n): t = i / n; r = w * (1 - t) ** .7 * (.72 + .42 * s_(t * 3)) + .5; a = math.degrees(math.atan2(Q[i + 1][1] - Q[i][1], Q[i + 1][0] - Q[i][0])); bx(sc, g, *Q[i], z, (math.hypot(Q[i + 1][0] - Q[i][0], Q[i + 1][1] - Q[i][1]) * .95, r, 2.4), a, rr=.15, k=.02)
        N = lambda i: (lambda a: (s_(a), -c_(a)))(math.atan2(Q[min(n, i + 1)][1] - Q[max(0, i - 1)][1], Q[min(n, i + 1)][0] - Q[max(0, i - 1)][0])); R_ = lambda i: w * (1 - i / n) ** .7 * (.72 + .42 * s_(i / n * 3)) + .5
        ln(sc, 'wn', [(Q[i][0] + N(i)[0] * R_(i) * .92, Q[i][1] + N(i)[1] * R_(i) * .92, z + 1.8) for i in range(4, n, 2)], 1.1, .4, 0, 60, .2)
        if bri: ln(sc, 'g_w', [(Q[i][0], Q[i][1], z + 3.4) for i in range(5, int(n * .84), 2)], 1.5 + f * .15, .6, 0, 50, .2)
        return Q, N, R_
    Q, N, R_ = fol(B + 14, 24, 9 + f * 1.3, 0, bri=f > 0)
    if f == 0: el(sc, 'wm2', 0, c, 2, (8, 9, 7)); return
    if f > 3 or fm == 'dupla': fol(B * .72, 14, 6 + f * .6, -24, 'wm2', -3)
    for j, i in enumerate((12, 26, 40, 54) if f > 3 else (16, 36) if f > 1 else (20,)): a = math.degrees(math.atan2(-N(i)[1], -N(i)[0])); orn(sc, kd, Q[i][0] - N(i)[0] * R_(i) * .8, Q[i][1] - N(i)[1] * R_(i) * .8, a, 20 + f * 2.4 - j * 3, -2, j)
    ln(sc, 'wm2', [(0, c), (-18 - f, c + 9), (-31 - f * 2, c - 1), (-36 - f * 2, c - 17)], 6 + f * .4, .6, 0, 16); leque(sc, kd, -4, c + 6, 2 + (f > 2), 150, 84, 17 + f * 3, 4, -3, .2)
    [orn(sc, kd, s * 4, c - 26, 90 - s * 124, 12 + f * 1.8, 1, 1) for s in S]; f > 2 and [(ln(sc, 'wm2', [(x, c - 6), (x + 2 * s_(i), c - 26 - i * 5)], 1.1, 1, 3, 8), sc.sphere('g_j', q(x + 2 * s_(i), c - 29 - i * 5, 3), 2.8)) for i, x in enumerate((-22, -30))]
    nucleo(sc, nu, 0, c, 9 + f, 7)
# ---------------------------------------------------------------- manopla do monge (dedos para cima)
def garra(sc, th, seed):
    K, kd, nu, fm, f = T[th]; W = 17 + f * .8; bx(sc, 'wm', 0, 58, 0, (W, 17, 12), rr=7, k=2); [el(sc, 'wm2', (i - 1.5) * W * .5, 77, 4, (5.4, 8, 8), k=1) for i in range(4)]; [bx(sc, 'wm', (i - 1.5) * W * .5, 86, 1, (4.4, 6.4, 6), rr=3) for i in range(4)]
    cn(sc, 'wc', 0, 10, 0, 40, 11.4, 13, k=2); [sc.torus('wm2', q(0, u), 12.4 + u * .03, 2, M=np.stack([X_, V_, U], 1)) for u in (12, 22, 32, 41)]; el(sc, 'wm', s_(1) * 0 - W - 1, 58, 3, (5, 11, 7), a=18)
    if f == 0: return
    lam(sc, 'wm2', 14, 40, lambda t: 9 + 5 * t, th=3, z=10, n=12); runas(sc, 17, 38, 2, z=14, e=.95, sd=seed); est = seed % 3 if f > 2 else 0
    if est == 0: [orn(sc, 'espinho' if kd in ('roca', 'dente', 'fio') else kd, (i - 1.5) * W * .56, 88, 90 - (i - 1.5) * 7, 34 + f * 8 - abs(i - 1.5) * 6, 4, i) for i in range(4)]
    elif est == 1: [(lam(sc, 'wm', 84, 120 + f * 9, lambda t: 5 * (1 - t) ** .6 + .4, lambda t, s=s: s * (8 + 9 * t * t), 2.2, 5, 24), ln(sc, 'g_w', [(s * (8 + 9 * t * t), 84 + (36 + f * 9) * t, 8) for t in np.linspace(.04, .8, 9)], 1.4, .6, 0, 16, .2)) for s in S]; orn(sc, kd, 0, 88, 90, 40 + f * 5, 4, 1)
    else: [sc.sphere('wm2', q((i - 1.5) * W * .56, 92, 6), 6.4) or sc.sphere('g_w', q((i - 1.5) * W * .56, 94, 11), 3.4) for i in range(4)]; leque(sc, kd, 0, 82, 7, 155, 25, 32 + f * 4, 14, -3)
    [orn(sc, kd, s * W * .95, 46 + j * 12, 90 - s * (66 + j * 12), 17 + f * 3.4 - j * 3, -2, j) for s in S for j in range(1 + (f > 2) + (f > 4))]; [orn(sc, kd, s * 12, 22, 90 - s * 118, 11 + f * 1.8, 0, 1) for s in S if f > 2]
    nucleo(sc, nu, 0, 58, 8 + f * .8, 13)
# ---------------------------------------------------------------- bastão do invocador: máscara de fera com orbe flutuando
def totem(sc, th, seed):
    K, kd, nu, fm, f = T[th]; haste(sc, -8, 130, 4.8, f, torto=2.2 if f < 4 else 1); c = 150; m = 13 + f * 1.1
    el(sc, 'wm', 0, c, 0, (m, m * 1.12, 12), k=2); cn(sc, 'wm2', 0, c - 3, 0, c - m * 1.24, m * .5, m * .26, 8, k=2); [(el(sc, 'g_w', s * m * .44, c + 2, 10.6, (m * .24, m * .13, 2.6), a=s * 22), ln(sc, 'wm2', [(s * m * .9, c + 6, 8), (s * m * .4, c + 7.4, 12), (s * 2, c + 2, 13)], 2.2, 1.4, 0, 8)) for s in S]
    H = 34 + f * 6; est = seed % 3 if f > 1 else 0
    for s in S:
        if est == 0: ln(sc, 'wo', [(s * m * .6, c + 7), (s * (m + 13), c + 13), (s * (m + 18 + f), c + H * .7), (s * (m + 5), c + H + 7)], 5.4 + f * .3, .5, 0, 20)
        elif est == 1: ln(sc, 'wo', [(s * m * .5, c + 9), (s * (m + 6), c + 24), (s * (m + 2 + f), c + H + 8)], 4.6, .7, 0, 16); [pc(sc, 'wo', s * (m + 3), c + 18 + i * 13, s * (m + 19 - i * 2), c + 30 + i * 14, 3, .4) for i in range(2 + (f > 3))]
        else: ln(sc, 'wo', [(s * m * .6, c + 6), (s * (m + 16), c + 18), (s * (m + 21), c - 3), (s * (m + 8), c - 14), (s * (m + 3), c - 2)], 6.4, 1, 0, 26)
    if f: [orn(sc, kd, s * m * .86, c - 4 - j * 7, 90 - s * (92 + j * 20), 18 + f * 3 - j * 3, -2, j) for s in S for j in range(2 + (f > 3))]; [orn(sc, kd, s * 5, 126, 90 - s * 126, 13 + f * 2, 1, 1) for s in S]; nucleo(sc, nu, 0, c + H - 2, 8 + f, 4, f > 2)
    if f > 2: leque(sc, kd, 0, c + H - 2, 5, 160, 20, 17 + f * 2, 13 + f, -3); [sc.sphere('g_j', q(c_(a) * 27, c + H - 2 + s_(a) * 21, 5), 2.6) for a in (.3, 2.8, 4.1, 5.3)]
# ---------------------------------------------------------------- escudo do guardião
FE = dict(brasao=lambda t: (1 - (1 - t / .56) ** 2.2) ** .62 if t < .56 else 1 - .05 * ((t - .56) / .44) ** 2, torre=lambda t: min(1, .42 + t * 3.4) * (1 - .06 * abs(t - .5)), pipa=lambda t: min(1, (t / .72)) ** .82 if t < .72 else (1 - ((t - .72) / .28) ** 2 * .34), redondo=lambda t: max(.02, 1 - (2 * t - 1) ** 2) ** .5, asa=lambda t: (t / .5) ** .62 if t < .5 else 1 + .1 * s_((t - .5) * 8) - .26 * max(0, t - .8) / .2)
def escudo(sc, th, seed):
    K, kd, nu, fm, f = T[th]; fo = ('redondo' if f == 0 else ('brasao', 'torre', 'pipa', 'redondo', 'asa')[seed % 5]); w = FE[fo]; R0 = fo == 'redondo'; W = (32 if R0 else 30 if fo in ('torre', 'pipa') else 34) + f * 3.2; H = (64 if R0 else 82) + f * 6.6; u0 = 74 - H / 2; c = u0 + H * (.5 if R0 else .6)
    lam(sc, 'wm2', u0, u0 + H, lambda t: W * w(t), th=3, z=0, n=54); lam(sc, 'wm', u0 + 5, u0 + H - 4, lambda t: W * w(.05 + t * .9) - 4.4, th=3, z=2.6, n=50); lam(sc, 'wc', u0 + 11, u0 + H - 9, lambda t: W * w(.11 + t * .8) - 9.4, th=2.2, z=4.6, n=46)
    if f == 0: el(sc, 'wm', 0, c, 8, (11, 11, 8)); [cn(sc, 'wm2', c_(a) * 11, c + s_(a) * 11, c_(a) * (W - 6), c + s_(a) * (W - 6), 2.2, 2, 7) for a in (.785, 2.356, 3.927, 5.498)]; [sc.sphere('wm', q(c_(a) * (W - 2.4), c + s_(a) * (W - 2.4), 4), 2) for a in np.linspace(0, 6.283, 13)[:-1]]; return
    bor = lambda t, d=0: W * w(t) - d
    for s in S:
        ln(sc, 'wn', [(s * bor(t, .6), u0 + H * t, 3) for t in np.linspace(.04, .97, 30)], 1.3, 1.3, 0, 60, .2); ln(sc, 'g_w', [(s * bor(t, 7), u0 + H * t, 7) for t in np.linspace(.17, .88, 24)], 1.2 + f * .1, 1.2 + f * .1, 0, 48, .2)
        [sc.sphere('wm2', q(s * bor(t, 3.4), u0 + H * t, 5.6), 2.1) for t in np.linspace(.2, .92, 6)]; ln(sc, 'wm2', [(s * 5, c, 8), (s * W * .42, c + 8, 8.4), (s * bor(.8, 9), u0 + H * .84, 6)], 3 + f * .3, 1.6, 0, 14); ln(sc, 'wm2', [(s * 5, c - 3, 8), (s * W * .34, c - 14, 8), (s * bor(.34, 10), u0 + H * .34, 6)], 2.8 + f * .3, 1.4, 0, 14)
        if f > 1: runas(sc, u0 + H * .4, u0 + H * .72, 2 + (f > 3), z=8, e=.86, sd=seed + (s > 0) * 5, dx=s * (W * .6))
        TT = [.9, .74, .56, .4][:1 + (f > 1) + (f > 2) + (f > 4)]
        for j, t in enumerate(TT): orn(sc, kd, s * bor(t, 5), u0 + H * t, 90 - s * (34 + j * 26), 19 + f * 4.4 - j * 3.4, -3, j)
    ln(sc, 'wm2', [(0, u0 + 6, 7), (0, c, 10), (0, u0 + H - 5, 7)], 3, 3, 0, 14); pc(sc, 'wm2', 0, u0 + 5, 0, u0 - 9 - f * 3, 6 + f * .5, .4, 1); sc.sphere('g_j', q(0, u0 + 7, 8), 2.6 + f * .4)
    leque(sc, kd, 0, u0 + H - 3, 3 if f > 2 else 1, 122 if f > 2 else 90, 58, 19 + f * 4, 2, -2, .3); el(sc, 'wm', 0, c, 7, (13 + f * 1.4, 13 + f * 1.4, 5), k=1); nucleo(sc, nu, 0, c, 9.5 + f * 1.3, 13)
ARM = dict(guerreiro=(espada, 17), mago=(cajado, 56), guardiao=(martelo, 40), sacerdotisa=(cetro, 54), necromante=(foice, 60), monge=(garra, 34), invocador=(totem, 52))
def um(a):
    cl, n = a; fn = ARM[cl][0]; th = n
    if n[:2] == 'e:': fn, th = escudo, n[2:]
    cores(*T[th][0]); sc = Scene(); sd = sum(ord(x) * (i + 3) for i, x in enumerate(th)); fn(sc, th, sd)
    im = pinta(sc, AW, AH, AF, ss=3, contorno=.85, brilho=1.14); A = np.asarray(im).copy(); g0 = {k: PAL[k] for k in PAL}
    # o que brilha: a mesma cena com tudo preto, menos g_*
    for k in ('wm', 'wm2', 'wc', 'wo', 'wn', 'wk'): PAL[k] = '#000000'
    for k in ('g_w', 'g_j'): PAL[k] = '#ffffff'
    L = np.asarray(pinta(sc, AW, AH, AF, ss=2, contorno=0, brilho=0)).astype(float); PAL.update(g0); m = np.clip((L[..., 0] - 60) / 150, 0, 1) * L[..., 3] / 255; M = np.dstack([A[..., :3], (m * 255).astype(np.uint8)]); return A, np.asarray(Image.fromarray(M).resize((AW // 2, AH // 2), Image.LANCZOS))
def folha(cl, pasta):
    L = lista(cl); col = 10; ln_ = (len(L) + col - 1) // col
    with ProcessPoolExecutor(2) as ex: F = list(ex.map(um, [(cl, n) for n in L]))
    W = Image.new('RGBA', (AW * col, AH * ln_ + AH // 2 * ((ln_ + 1) // 2)))
    for i, (a, m) in enumerate(F): W.paste(Image.fromarray(a), (i % col * AW, i // col * AH)); W.paste(Image.fromarray(m), (i % 20 * (AW // 2), AH * ln_ + i // 20 * (AH // 2)))
    p = f'{pasta}/arm_{cl}.webp'; W.save(p, 'WEBP', quality=88, alpha_quality=92, method=6); print(cl, len(L), W.size, os.path.getsize(p) // 1024, 'KB', flush=True); return L
if __name__ == '__main__':
    pa, qu = sys.argv[1], sys.argv[2]
    if qu == 'prev':   # prev classe tema,tema…
        cl = sys.argv[3]; N = sys.argv[4].split(','); 
        with ProcessPoolExecutor(2) as ex: F = list(ex.map(um, [(cl, n) for n in N]))
        b = Image.new('RGBA', (AW * len(N), AH), (74, 84, 78, 255)); [b.alpha_composite(Image.fromarray(a), (i * AW, 0)) for i, (a, m) in enumerate(F)]; b.convert('RGB').save(f'/tmp/a_{cl}.png'); sys.exit()
    CL = list(ARM) if qu == 'todas' else qu.split(','); [folha(c, pa) for c in CL]
    json.dump(dict(w=AW, h=AH, col=10, foot=AF, L={c: lista(c) for c in ARM}, mao={c: ARM[c][1] for c in ARM}), open(pa + '/armas87.json', 'w'), separators=(',', ':'))
