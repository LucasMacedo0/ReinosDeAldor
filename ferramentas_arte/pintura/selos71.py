"""Selos de chão das magias (v71): a geometria de cada um só existe naquela especialização. Ver espiritos71.py"""
from math import sin, cos, pi, tau
import numpy as np
S_ = {}
def sel(f): S_[f.__name__] = f; return f
P = lambda r, a: (r * cos(a), r * sin(a))
def rad(d, n, r0, r1, w=.012, l=.85, o=0): [d.linha([P(r0, o + i * tau / n), P(r1, o + i * tau / n)], w, l, 'p', False) for i in range(n)]
@sel
def furia(d):   # serra de garras
    d.corpo([P(.98 if i % 2 else .74, i * tau / 28 + (.09 if i % 2 else 0)) for i in range(28)], .4, .45, 'p', False, .022); d.aro(0, 0, .68, .03, 1)
    for i in range(3): a = i * tau / 3 - pi / 2; [d.corpo([P(.64, a + k * .2 - .06), P(.36, a + k * .24), P(.16, a + k * .5), P(.4, a + k * .2 + .06)], .8, .9, 's', False, .012) for k in (-1, 0, 1)]
    d.aro(0, 0, .13, .03, 1)
@sel
def armas(d):   # relógio de lâminas
    d.aro(0, 0, .96, .014, .9); d.aro(0, 0, .5, .02, 1)
    for i in range(12): a = i * tau / 12; L = .94 if i % 3 == 0 else .8; d.corpo([P(.54, a - .05), P(L - .08, a - .035), P(L, a), P(L - .08, a + .035), P(.54, a + .05)], .6, .9, 'p', False, .012); d.linha([P(.5, a - .12), P(.5, a + .12)], .03, 1, 'p', False)
    d.linha([P(.46, i * tau * 2 / 5 - pi / 2) for i in range(5)], .014, .95, 'p', False, f=True)
@sel
def gladiador(d):   # arena vista de cima
    for r, w in ((.97, .03), (.8, .012), (.62, .02)): d.aro(0, 0, r, w, .95)
    for i in range(24): a = i * tau / 24; d.corpo([P(.82, a - .07), P(.94, a - .06), P(.94, a + .06), P(.82, a + .07)], .4, .8, 'p', False, .01); d.linha([P(.64, a), P(.78, a)], .01, .8, 'p', False)
    for q in (1, -1):
        for i in range(8): a = pi / 2 + q * (.35 + i * .3); d.corpo([P(.4, a), P(.5, a + q * .1), P(.56, a + q * .28), P(.42, a + q * .16)], .7, .9, 's', False, .01)
    d.corpo([P(.26 if i % 2 else .1, i * pi / 5 - pi / 2 + pi / 5) for i in range(10)], .9, .95, 'p', False, .014)
@sel
def fogo(d):   # sol em espiral
    for i in range(12): a = i * tau / 12; d.corpo([P(.46, a), P(.62, a + .3), P(.96, a + .5), P(.7, a + .56), P(.5, a + .5)], .6, .85, 's', False, .014)
    d.aro(0, 0, .44, .03, 1); d.aro(0, 0, .36, .01, .9)
    for i in range(3): a = i * tau / 3; d.corpo([P(.02, a), P(.2, a + .5), P(.34, a + 1.1), P(.2, a + 1.3), P(.08, a + 1.2)], .85, .95, 's', False, .012)
@sel
def gelo(d):   # floco de neve inteiro
    for i in range(6):
        a = i * tau / 6; d.linha([P(.1, a), P(.96, a)], .03, 1, 'p', False)
        for r, l in ((.4, .2), (.6, .26), (.78, .16)): [d.linha([P(r, a), (P(r, a)[0] + l * cos(a + q * .95), P(r, a)[1] + l * sin(a + q * .95))], .02, .95, 'p', False) for q in (-1, 1)]
        d.corpo([P(.88, a), P(.95, a + .07), P(1.02, a), P(.95, a - .07)], .9, .95, 'p', False, .01); d.linha([P(.3, a), P(.3, a + tau / 6)], .016, .9, 'p', False); d.linha([P(.86, a + .2), P(.92, a + tau / 12), P(.86, a + tau / 6 - .2)], .014, .8, 'p', False)
@sel
def arcano(d):   # astrolábio: aros fora de centro
    d.aro(0, 0, .97, .02, 1); rad(d, 60, .9, .96, .007, .8); rad(d, 12, .84, .96, .018, 1)
    for i in range(3): a = i * tau / 3; x, y = P(.3, a); d.aro(x, y, .54, .014, .9); d.disco(*P(.84, a), .045, 1, 1, False)
    d.linha([P(.8, i * tau * 3 / 7 - pi / 2) for i in range(7)], .012, .9, 'p', False, f=True); d.aro(0, 0, .2, .02, 1); d.disco(0, 0, .06)
@sel
def bastiao(d):   # muralha octogonal
    for r, w in ((.97, .04), (.76, .02), (.4, .03)): d.linha([P(r, i * tau / 8 + pi / 8) for i in range(8)], w, .95, 'p', False, f=True)
    for i in range(8): a = i * tau / 8 + pi / 8; d.linha([P(.76, a), P(.95, a)], .02, .9, 'p', False); d.corpo([P(.8, a - .1), P(1.0, a - .08), P(1.0, a + .08), P(.8, a + .1)], .7, .95, 'p', False, .014); d.linha([P(.4, a), P(.76, a)], .012, .7, 'p', False); d.linha([P(.86, a + .3), P(.86, a + .48)], .012, .7, 'p', False); d.linha([P(.56, a), P(.56, a + tau / 8)], .012, .7, 'p', False)
    d.corpo([(0, -.24), (.2, -.14), (.17, .1), (0, .26), (-.17, .1), (-.2, -.14)], .8, .95, 'p', False, .02)
@sel
def vinganca(d):   # corrente fechada com espinhos
    for i in range(18):
        a = i * tau / 18; x, y = P(.78, a); d.cl.save(); d.cl.translate(x, y); d.cl.rotate(a + pi / 2); d.cl.scale(1, .5 if i % 2 else .28); d.aro(0, 0, .15, .045, 1 if i % 2 else .8); d.cl.restore()
    for i in range(9): a = i * tau / 9; d.corpo([P(.88, a - .05), P(1.02, a), P(.88, a + .05)], .8, .95, 'p', False, .01); d.corpo([P(.66, a + .3), P(.34, a + .35), P(.66, a + .4)], .6, .9, 'p', False, .012)
    d.corpo([P(.3 if i % 2 else .16, i * pi / 4) for i in range(8)], .8, .95, 'p', False, .02)
@sel
def juramento(d):   # rosácea de catedral
    d.aro(0, 0, .97, .03, 1); d.aro(0, 0, .9, .01, .8); d.aro(0, 0, .34, .024, 1)
    for i in range(12): a = i * tau / 12; d.linha([P(.36, a), P(.62, a - .14), P(.76, a - .2), P(.88, a), P(.76, a + .2), P(.62, a + .14)], .016, .95, 's', False, f=True); d.aro(*P(.76, a), .07, .014, .9); d.disco(*P(.76, a), .025, 1, 1, False)
    d.linha([(0, -.26), (0, .26)], .06, 1, 'p', False); d.linha([(-.26, 0), (.26, 0)], .06, 1, 'p', False)
@sel
def luz(d):   # aurora: raios de tamanhos diferentes
    for i in range(32): a = i * tau / 32; L = (.98, .62, .8, .62)[i % 4]; d.corpo([P(.4, a - .04), P(L, a), P(.4, a + .04)], .8, .85, 'p', False, .009)
    d.aro(0, 0, .38, .03, 1); d.aro(0, 0, .3, .01, .9)
    for i in range(4): a = i * pi / 2; d.corpo([P(.04, a - .7), P(.27, a - .22), P(.27, a + .22), P(.04, a + .7)], .9, .95, 'p', False, .012)
@sel
def natureza(d):   # anéis de árvore com folhas
    for r, w, f in ((.72, .02, .05), (.56, .014, .07), (.4, .014, .06), (.24, .012, .05), (.1, .012, .02)): d.linha([P(r + f * sin(i * 1.7 + r * 9) * .6, i * tau / 20) for i in range(20)], w, .9, 's', False, f=True)
    for i in range(14): a = i * tau / 14; d.corpo([P(.74, a), P(.86, a + .1), P(1.0, a + .16), P(.9, a - .02)], .8, .92, 's', False, .012); d.linha([P(.75, a), P(.96, a + .13)], .008, 1, 'p', False)
@sel
def lua(d):   # fases da lua em volta
    d.aro(0, 0, .97, .012, .8); d.aro(0, 0, .6, .012, .8)
    for i in range(8):
        x, y = P(.785, i * tau / 8 - pi / 2); d.aro(x, y, .13, .012, .9); f = [1, .5, 0, -.5, -1, -.5, 0, .5][i]; q = 1 if i <= 4 else -1; T = np.linspace(-pi / 2, pi / 2, 10); d.luz([(x + q * .12 * cos(t), y + .12 * sin(t)) for t in T] + [(x - q * .12 * f * cos(t), y + .12 * sin(t)) for t in T[::-1]], .95, 'p', False)
    d.corpo([P(.5, a) for a in np.linspace(.7, tau - .7, 20)] + [(.2 + .36 * cos(a), .36 * sin(a)) for a in np.linspace(tau - 1.1, 1.1, 16)], .8, .9, 'p', False, .018); [d.linha([(.28 - r, 0), (.28 + r, 0)] if k else [(.28, -r), (.28, r)], .016, 1, 'p', False) for k, r in ((0, .16), (1, .16))]
@sel
def ossos(d):   # roda de ossos e crânio
    for i in range(8):
        a = i * tau / 8; A, B = P(.34, a), P(.9, a); d.linha([A, B], .05, .85, 'p', False)
        for r in (.36, .9): [d.disco(*P(r, a + q * (.045 / r)), .042, .95, 1, False) for q in (-1, 1)]
        d.linha([P(.7, a), P(.74, a + tau / 16), P(.7, a + tau / 8)], .024, .8, 's', False)
    d.corpo([(0, -.27), (.2, -.2), (.24, 0), (.13, .12), (.1, .25), (-.1, .25), (-.13, .12), (-.24, 0), (-.2, -.2)], .9, .98, 's', False, .014); d.escuro([(.03, -.03), (.13, -.08), (.13, .04), (.05, .06)]); d.cl.set_operator(6); d.disco(.09, .0, .055, 1, 1); d.disco(0, .12, .025, 1, 1); d.cl.set_operator(2)
@sel
def praga(d):   # células e perigo
    for x, y, r in [(0, 0, .3)] + [(*P(.62, i * tau / 6), .25) for i in range(6)]: d.linha([(x + r * cos(i * tau / 6 + pi / 6), y + r * sin(i * tau / 6 + pi / 6)) for i in range(6)], .022, .95, 'p', False, f=True)
    for i in range(6): x, y = P(.62, i * tau / 6); d.disco(x, y, .07, 1, 1, False); d.aro(x, y, .13, .01, .8); d.disco(*P(.93, i * tau / 6 + .3), .04, .9, 1, False); d.disco(*P(.96, i * tau / 6 + .55), .024, .8, 1, False)
    for i in range(3): a = i * tau / 3 - pi / 2; d.aro(*P(.12, a), .11, .034, 1, a - 2.4, a + 2.4)
@sel
def sangue(d):   # poça com veias e coração
    d.corpo([P(.8 + .16 * sin(i * 2.4) * (i % 3 == 0) + .05 * sin(i), i * tau / 30) for i in range(30)], .4, .55, 's', False, .024)
    for i in range(7): a = i * tau / 7; d.linha([P(.2, a), P(.44, a + .22), P(.6, a - .06), P(.78, a + .1)], .018, .9, 's', False); d.linha([P(.44, a + .22), P(.6, a + .42), P(.72, a + .4)], .012, .8, 's', False)
    for i in range(5): a = i * tau / 5 + .4; x, y = P(.98, a); d.disco(x, y, .03, 1, 1, False)
    d.corpo([(0, .24), (-.22, .0), (-.18, -.16), (-.06, -.16), (0, -.07), (.06, -.16), (.18, -.16), (.22, 0)], .9, .97, 's', False, .016)
@sel
def punho(d):   # bagua: trigramas
    for r, w in ((.97, .03), (.52, .03)): d.linha([P(r, i * tau / 8 + pi / 8) for i in range(8)], w, 1, 'p', False, f=True)
    T = [7, 3, 5, 1, 0, 4, 2, 6]
    for i in range(8):
        a = i * tau / 8
        for k in range(3):
            r = .6 + k * .1; u = (-sin(a), cos(a)); c = P(r, a); L = .15 + k * .03; q = lambda s: (c[0] + u[0] * s, c[1] + u[1] * s)
            if T[i] >> k & 1: d.linha([q(-L), q(L)], .036, .95, 'p', False)
            else: d.linha([q(-L), q(-.035)], .036, .95, 'p', False); d.linha([q(.035), q(L)], .036, .95, 'p', False)
    d.corpo([(-.2, -.16), (.18, -.18), (.24, -.06), (.22, .14), (.1, .22), (-.14, .22), (-.24, .08)], .8, .95, 's', False, .02); [d.linha([(x, -.16), (x, .02)], .016, .3, 'p', False) for x in (-.1, 0, .1)]
@sel
def vento(d):   # espirais de nuvem
    for i in range(5):
        a = i * tau / 5; d.linha([P(.12 + t * .84, a + t * 2.6) for t in np.linspace(0, 1, 14)], .034, .95, 's', False); d.linha([P(.2 + t * .7, a + .22 + t * 2.6) for t in np.linspace(0, 1, 12)], .012, .8, 's', False)
        x, y = P(.8, a + 2.3); d.linha([(x + (.02 + t * .13) * cos(t * 8 + a), y + (.02 + t * .13) * sin(t * 8 + a)) for t in np.linspace(0, 1, 14)], .02, 1, 's', False)
@sel
def harmonia(d):   # lótus de mandala
    for n, r0, r1, w, l in ((16, .62, .98, .15, .4), (12, .4, .74, .2, .6), (8, .16, .5, .3, .85)):
        for i in range(n): a = i * tau / n + (r0 * 3); d.corpo([P(r0, a - w * .5), P((r0 + r1) / 2, a - w), P(r1, a), P((r0 + r1) / 2, a + w), P(r0, a + w * .5)], l, .75, 's', False, .014)
    d.disco(0, 0, .09); d.aro(0, 0, .15, .014, 1)
@sel
def elemental(d):   # quatro triângulos alquímicos
    d.aro(0, 0, .97, .018, .9); d.linha([P(.97, i * pi / 2) for i in range(4)], .014, .8, 'p', False, f=True)
    for i, (up, tr) in enumerate(((1, 0), (0, 0), (1, 1), (0, 1))):
        x, y = P(.52, i * pi / 2 - pi / 2); s = -1 if up else 1; V = [(x, y + s * .25), (x + .23, y - s * .15), (x - .23, y - s * .15)]; d.corpo(V, .6, .85, 'p', False, .026)
        if tr: d.linha([(x - .2, y + s * .05), (x + .2, y + s * .05)], .02, 1, 'p', False)
        d.disco(*P(.8, i * pi / 2 - pi / 4), .05, 1, 1, False); d.aro(*P(.8, i * pi / 2 - pi / 4), .09, .012, .9)
    d.corpo([P(.2, i * pi / 2) for i in range(4)], .9, .95, 'p', False, .018)
@sel
def draconico(d):   # escamas
    for k, (r, n) in enumerate(((.94, 20), (.74, 16), (.54, 12), (.34, 8))):
        for i in range(n): a = (i + k % 2 * .5) * tau / n; w = pi / n; d.corpo([P(r - .2, a - w * .5), P(r - .1, a - w), P(r + .04, a), P(r - .1, a + w), P(r - .2, a + w * .5)], .34 + k * .15, .85, 's', False, .015)
    d.corpo([(-.17, 0), (0, -.1), (.17, 0), (0, .1)], 1, .98, 's', False, .016); d.cl.set_operator(6); d.luz([(0, -.08), (.025, 0), (0, .08), (-.025, 0)], 1, 's', False); d.cl.set_operator(2)
@sel
def espectral(d):   # olhos que olham para o centro
    d.aro(0, 0, .97, .012, .8); d.aro(0, 0, .46, .016, .9)
    for i in range(7):
        a = i * tau / 7 - pi / 2; x, y = P(.72, a); q = lambda u, v: (x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a)); d.corpo([q(0, -.21), q(-.1, 0), q(0, .21), q(.1, 0)], .4, .9, 's', False, .02); d.disco(*q(-.02, 0), .055, 1, 1, False); d.linha([q(.12, -.14), q(.2, 0), q(.12, .14)], .012, .8, 's', False)
    for i in range(7): a = i * tau / 7 - pi / 2 + pi / 7; d.linha([P(.46, a), P(.6, a + .1), P(.74, a - .06), P(.93, a)], .014, .8, 's', False)
    d.corpo([(0, -.34), (.16, -.24), (.2, .0), (.2, .3), (.1, .2), (0, .32), (-.1, .2), (-.2, .3), (-.2, 0), (-.16, -.24)], .8, .92, 's', False, .018)
