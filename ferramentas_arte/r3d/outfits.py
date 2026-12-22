"""48 trajes (6 por classe) nos dois corpos e 4 visuais de arma por classe. Arte original de Reinos de Aldor.
Uso: outfits.py prev [classe]  → /tmp/of_<classe>.png     outfits.py build [ids…] → /tmp/of/<id>.webp     outfits.py armas"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import weapons2 as W2, newclasses as NC
from chars3d import *
from weapons2 import norm, perp
hx = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
F_ = lambda J: (lambda x, y, z: J['chest'] + J['headM'] @ v(x, y, z)); P_ = lambda J: (lambda x, y, z: J['head'] + J['headM'] @ v(x, y, z))
# ---------------- peças de corpo
def calca(ex=.55): return lambda s, J: pants(s, J, ex)
def larga():
    def f(s, J):
        s.ell('legs', J['pelvis'], (J['D']['hipw'] + 3.8, 3.6, 4.6), k=1)
        for k in 'RL': s.cone('legs', J['hip' + k], J['knee' + k], 3.6, 3.6, k=.8); s.cone('legs', J['knee' + k], J['ank' + k] + (J['knee' + k] - J['ank' + k]) * .28, 3.6, 2.5, k=.8)
    return f
def bota(t=4.2, ex=.7, aba=None):
    def f(s, J):
        boots(s, J, t, ex)
        if aba:
            for k in 'RL': d = norm(J['knee' + k] - J['ank' + k]); s.torus(aba, J['ank' + k] + d * t, 2.2 + ex, .8, M=look_axis(d))
    return f
def tronco(g='chest', ex=.8, manga='long', mex=.65, fl=0, mg=None): return lambda s, J: (torso_shell(s, g, J, ex), sleeves(s, J, mg or g, manga, mex, fl) if manga else None)
def tunica(y=6, r=7.4, g='chest', aber=True):
    def f(s, J):
        W = J['waist']; s.cone(g, W + v(0, .5, 0), v(W[0], y + 1, W[2]), 5.4, r, k=1.2)
        if aber: s.box(g, W + v(0, -9, 8.2), (1.5, 9, 5), rr=.4, sub=1)
    return f
def manto(b=1.0, fl=8.6, rasg=False, g='chest'): return lambda s, J: robe(s, J, b, fl, g, rasg)
def barra(g='o_m', y=2, r=8.3, t=.6): return lambda s, J: hem(s, J, g, y, r, t)
def punhos(g='o_m', ex=2.2): return lambda s, J: cuffs(s, J, g, ex)
def ombro(g='acc', ex=1.4): return lambda s, J: mantle(s, J, g, ex)
def cinto(g='acc', y=0, w=1.0, fiv='o_m'): return lambda s, J: (belt(s, J, g, y, w), s.box(fiv, J['waist'] + J['headM'] @ v(0, y - .8, 5.5 * w), (1.4, 1.2, .5), rr=.35, M=J['headM']))
def faixa(g='o_2'): return lambda s, J: s.cone(g, F_(J)(-4.6, 4, 3.4), J['waist'] + J['headM'] @ v(4, -1, 4), 1.0, 1.0)
def tabardo(g='acc', w=2.8, L=8): return lambda s, J: (s.box(g, F_(J)(0, -L + 2.6, 4.5), (w, L * .9, .5), rr=.5, M=J['headM'] @ rot_x(R(4))), s.box('o_m', F_(J)(0, -L * 1.86 + 2.6, 5.0), (w, .5, .55), rr=.3, M=J['headM'] @ rot_x(R(4))))
def emblema(g='o_m', r=1.6, y=-.6, gl=None): return lambda s, J: (s.ell(g, F_(J)(0, y, 5.0), (r, r, .7), M=J['headM']), s.sphere(gl, F_(J)(0, y, 5.8), r * .55) if gl else None)
def ombreira(g='chest_m', r=3.6, esp=0, rim='o_m', eg='o_w', cam=1):
    def f(s, J):
        for k, sg in (('R', -1), ('L', 1)):
            c = J['sh' + k] + v(0, 1.0, 0)
            for i in range(cam): s.ell(g, c + J['headM'] @ v(sg * i * 1.1, -i * 1.7, 0), (r - i * .4, r * .66, r * .95), M=J['headM'])
            if rim: s.torus(rim, c + v(0, -1, 0), r - .4, .5, k=.1)
            for i in range(esp): a = (i - (esp - 1) / 2) * .8; d = norm(J['headM'] @ v(sg * (1.0), .9, math.sin(a) * 1.1)); s.cone(eg, c + d * (r * .6), c + d * (r + 3.4), 1.15, .15)
    return f
def pelo(g='o_w', r=6.6):
    def f(s, J):
        for i in range(13): a = i / 13 * 2 * math.pi; s.sphere(g, F_(J)(math.sin(a) * r, 4.2 + .7 * math.cos(i * 2.4), math.cos(a) * r * .66 - .4), 2.0, k=.8)
    return f
def bracal(g='o_d', ex=.8, cot=None):
    def f(s, J):
        for k in 'RL': s.cone(g, J['el' + k] + J['fdir' + k] * .7, J['wr' + k] - J['fdir' + k] * .1, 1.6 + ex * .7, 1.4 + ex * .8); (s.sphere(cot, J['el' + k], 1.9 + ex * .5) if cot else None)
    return f
def joelheira(g='chest_m'): return lambda s, J: [s.ell(g, J['knee' + k] + v(0, 0, 1.0), (2.5, 2.3, 2.1)) for k in 'RL']
def saiote(g='chest_m', n=6, L=5):
    def f(s, J):
        for i in range(n): a = i / n * 2 * math.pi + .3; p = J['waist'] + v(math.sin(a) * 5.8, -L * .55 - 1, math.cos(a) * 4.8); s.box(g, p, (2.2, L * .55, .6), rr=.4, M=rot_y(a) @ rot_x(R(-12)))
    return f
def capa(L=1.0, w=1.05, g='o_c', forro=None, borda=None, gola=False, rasg=False, runa=None):
    def f(s, J):
        M = J['headM']; sw = J.get('sw', 0); a = J['chest'] + M @ v(0, 3.4, -4.0); mv = J['P'].get('andar', 0); b = v(J['waist'][0] + math.sin(sw) * 1.6, 3.2 + (1 - L) * 11, J['waist'][2] - 7.0 - 1.4 * math.cos(sw) - mv * 2.4); m = (a + b) / 2 + v(math.sin(sw + 1) * .9, 0, -.8 * math.sin(sw + .8) - .8); d1, d2 = norm(a - m), norm(m - b)
        s.box(g, (a + m) / 2, (6.0 * w, np.linalg.norm(a - m) / 2 + .9, .8), rr=.7, M=look_axis(a - m), k=1.2); s.box(g, (m + b) / 2, (7.3 * w, np.linalg.norm(m - b) / 2 + .6, .8), rr=.7, M=look_axis(m - b), k=1.2)
        for i in range(4): x = (i - 1.5) * 3.6 * w; s.cone(g, m + v(x, 3, -.7), b + v(x * 1.12, 0, -1.0), .7, 1.3, k=1)
        s.ell(g, J['chest'] + M @ v(0, 3.6, -1.4), (7.1 * w, 2, 4.6), M=M, k=1)
        if borda: s.box(borda, b + v(0, .3, 0), (7.4 * w, .8, 1.1), rr=.5, M=look_axis(m - b))
        if rasg: [s.box(g, b + v((i - 2.5) * 2.7 * w, 0, -.6), (.75, 2.4 + (i % 2) * 1.6, 3), rr=.2, sub=1) for i in range(6)]
        if gola: [s.ell(g, F_(J)(q * 4.4, 6.0, -2.6), (2.4, 4.0, 1.2), M=M @ rot_z(R(-q * 20)) @ rot_y(R(q * 34))) for q in (-1, 1)]
        if runa:
            for i in range(4): t = i / 3; p = m + (b - m) * t * .8; s.torus(runa, p + v(0, 1, -1.6), 1.6 - t * .3, .38, M=look_axis(v(0, .1, 1))) if i in (0, 2) else s.box(runa, p + v(0, 1, -1.6), (.45, 1.5, .5), rr=.2)
    return f
def cachecol(g='acc', L=7): return lambda s, J: (s.torus(g, J['neck'] + v(0, .2, .3), 3.6, 1.6, M=J['headM'], k=.4), s.cone(g, J['neck'] + J['headM'] @ v(2.6, -.6, 3.4), J['neck'] + J['headM'] @ v(3.6, -L, 4.6), 1.4, 1.2))
def cristais(g='g_1', loc='ombro', n=3, L=6):
    def f(s, J):
        for sg, k in ((-1, 'R'), (1, 'L')):
            for i in range(n): d = norm(J['headM'] @ v(sg * (.6 + .5 * i), 1.3 - i * .35, -.5 + i * .3)); b = J['sh' + k] + v(0, 1, 0); s.pcone(g, b + d * 1.6, b + d * (L - i * .8 + 1.6), 1.5 - i * .2, .1)
    return f
def penas(g='o_w', n=5, L=7, sob='o_2'):
    def f(s, J):
        for sg, k in ((-1, 'R'), (1, 'L')):
            for i in range(n): a = -.7 + i * .42; d = norm(J['headM'] @ v(sg * 1.3, .25 - i * .05, a)); b = J['sh' + k] + v(0, .8, 0); s.ell(g if i % 2 else sob, b + d * (L * .55), (1.1, L * .55, .55), M=look_axis(d))
    return f
def caveiras(g='o_w'):
    def f(s, J):
        for k in 'RL': c = J['sh' + k] + v(0, 2.2, 1.2); s.sphere(g, c, 2.3, k=.4); s.box(g, c + v(0, -1.8, .8), (1.2, .9, 1), rr=.4, k=.4); [s.sphere('o_x', c + v(q * .85, .1, 1.9), .7) for q in (-1, 1)]
    return f
def livro(g='o_2'): return lambda s, J: (s.box(g, J['waist'] + v(5.8, -3.6, .6), (.9, 2.4, 2.0), rr=.3, M=rot_z(R(8))), s.box('o_w', J['waist'] + v(5.8, -3.6, .7), (.6, 2.1, 2.1), rr=.2, M=rot_z(R(8))))
def contas(g='o_2', r=.95): return lambda s, J: [s.sphere(g, F_(J)(math.sin(-2.2 + i * .366) * 4.9, 3.4 - (1 + math.cos(-2.2 + i * .366)) * 2.0, 1.2 + (1 + math.cos(-2.2 + i * .366)) * 1.9), r) for i in range(13)]
def estrelas(g='g_1', n=9, y0=4, y1=16, r=.62): return lambda s, J: [s.sphere(g, v(J['waist'][0] + math.sin(a) * (8.7 - (y - y0) * .28), y, J['waist'][2] + math.cos(a) * (8.7 - (y - y0) * .28)), r) for i in range(n) for a, y in [(i * 2.4, y0 + (y1 - y0) * ((i * .618) % 1))]]
def mochila(g='o_d'): return lambda s, J: (s.box(g, F_(J)(0, -.6, -6.0), (4.2, 4.6, 2.4), rr=1.4, M=J['headM']), s.cyl('o_2', F_(J)(0, 4.6, -6.0), 1.7, 5, rr=.8, M=J['headM'] @ rot_z(R(90))), s.box('o_m', F_(J)(0, -.4, -8.6), (1, .8, .4), rr=.2, M=J['headM']))
def aljava(g='o_d', p='o_w'):
    def f(s, J):
        M = J['headM']; q = F_(J)(1.6, .6, -5.4); A = M @ rot_z(R(-24)); s.cyl(g, q, 2.0, 5.2, rr=.6, M=A)
        for i, dx in enumerate((-.9, .4, 1.2)): s.ell(p, q + A @ v(dx, 7, (i - 1) * .7), (.5, 1.7, .9), M=A)
    return f
def asinhas(g='o_w', L=10, gl='g_1'):
    def f(s, J):
        M = J['headM']; sw = J.get('sw', 0)
        for q in (-1, 1):
            for i in range(5): d = norm(M @ v(q * (1.3 - i * .12), .95 - i * .42, -.55 - .12 * math.sin(sw))); b = F_(J)(q * 2, 2 - i * .5, -4.6); l = L - i * 1.2; s.ell(g if i % 2 == 0 else gl, b + d * l * .55, (1.25, l * .55, .5), M=look_axis(d))
    return f
def veste_monge():
    def f(s, J):
        torso_shell(s, 'chest', J, .8); M = J['headM']; s.ell('chest', J['shL'] + v(0, .8, 0), (3.1, 2.2, 3.1), M=M, k=.8); limb_shell(s, 'chest', J, 'L', 'uarm', .9); s.cone('acc', F_(J)(-5.2, 4.2, 2.9), J['waist'] + M @ v(3.6, .4, 4.2), 1.2, 1.4); s.cone('acc', F_(J)(-5.2, 4.2, -2.9), J['waist'] + M @ v(3.6, .4, -3.8), 1.2, 1.4)
    return f
def faixa_cintura(g='acc', pontas=True):
    def f(s, J):
        M = J['headM']; W = J['waist'] + v(0, -.8, 0); s.torus(g, W, 5.4, 1.35, M=M, k=.4)
        if pontas: [s.box(g, W + M @ v(dx, -L / 2 - .6, 5.4), (1.0, L / 2, .45), rr=.3, M=M @ rot_x(R(-10)) @ rot_z(R(dx * 2))) for dx, L in ((2.0, 8.2), (3.6, 6.4))]
    return f
def ataduras(g='o_w'):
    def f(s, J):
        for k in 'RL':
            A = J['ank' + k]; d = norm(J['knee' + k] - A); s.cone(g, A, A + d * 2.8, 2.1, 2.3); s.ell('feet', A + v(0, -.7, 1.2), (2.3, 1.5, 3.3), k=.5); s.cone(g, J['el' + k] + J['fdir' + k] * .6, J['wr' + k], 2.05, 1.8)
    return f
# ---------------- peças de cabeça
def chapeu(alt=1.0, aba=5.2, torto=1.0, faixa='h_m', gem=None, g='hat'):
    def f(s, J):
        P = P_(J); M = J['headM']; r = J['D']['hr']; s.cyl(g, P(0, 4.6, -.3), r + aba, .5, rr=.45, M=M @ rot_x(R(-6)), k=.4); b = P(0, 5 + 8 * alt, -1.5 * torto); s.cone(g, P(0, 5, -.5), b, r * .82, 4.0); s.cone(g, b, P(1.5 * torto, 5 + 14.5 * alt, -5 * torto), 4.0, .7); s.torus(faixa, P(0, 5.8, -.4), r * .84, .95, M=M)
        if gem: s.sphere(gem, P(0, 6.0, r * .9), 1.3)
    return f
def capuz(g='hat', ponta=1, abert=1.0):
    def f(s, J):
        P = P_(J); M = J['headM']; r = J['D']['hr']; s.ell(g, P(0, .6, -.8), (r + 1.6, r + 1.5, r + 1.8), M=M, k=1.2); s.cone(g, P(0, 4, -r + 1), P(0, 2, -r - 4.5 * ponta), 3, .4); s.cone(g, P(0, -6.5, -1.6), P(0, -9.5, -3.2), r + 1.4, r + 2.8); s.ell(g, P(0, -1.6, r + 3.0), (r * .88 * abert, r * .96, 6.6), M=M, sub=1); s.box(g, P(0, -13.5, 0), (r + 7, 3.2, r + 7), rr=.5, M=M, sub=1)
    return f
def coroa(g='h_m', n=9, L=3.6, gem='g_1', r_=0, y=3.6):
    def f(s, J):
        P = P_(J); M = J['headM'] @ rot_x(R(-8)); r = J['D']['hr'] + .7 + r_; s.torus(g, P(0, y, -.3), r, .95, M=M)
        for i in range(n): a = i / n * 2 * math.pi; q = P(math.sin(a) * r, y + .2 + math.cos(a) * .9, math.cos(a) * r - .3); s.pcone(g, q, q + M @ v(math.sin(a) * .6, L * (1.35 if i == 0 else 1), math.cos(a) * .6), 1.25, .2); (s.sphere(gem, q + M @ v(math.sin(a) * .7, .2, math.cos(a) * .7), .75) if gem and i % 2 == 0 else None)
    return f
def tiara(g='h_m', gem='g_1'): return lambda s, J: (s.torus(g, P_(J)(0, 3.6, -.2), J['D']['hr'] + .6, .65, M=J['headM'] @ rot_x(R(-10))), s.ell(gem, P_(J)(0, 4.2, J['D']['hr'] + .8), (1.2, 1.7, .9), M=J['headM']))
def elmo(g='h_a', visor='fenda', crista=None, chifre=None, asa=None, rim='h_m'):
    def f(s, J):
        P = P_(J); M = J['headM']; r = J['D']['hr']; s.ell(g, P(0, .9, -.4), (r + 1.3, r + 1.3, r + 1.3), M=M, k=.8)
        if visor == 'aberto': s.box(g, P(0, -4.6, r * .55 + 4), (r * .72, 6.6, 6), rr=2, M=M, sub=1); s.box(rim, P(0, 2.4, r + .9), (r * .8, .7, .9), rr=.4, M=M); s.box(rim, P(0, -.4, r + 1.1), (.8, 2.8, .7), rr=.4, M=M)
        else: s.box('o_x', P(0, -.2, r + .9), (5.6, 1.0, .9), rr=.4, M=M); s.box(rim, P(0, -3.6, r + 1.0), (.7, 3.2, .8), rr=.4, M=M); s.box(rim, P(0, 1.6, r + .9), (r * .74, .6, .8), rr=.3, M=M)
        s.box(g, P(0, -13, 0), (r + 6, 5.4, r + 6), rr=1, M=M, sub=1)
        if crista: [s.ell(crista, P(0, r + 2.2 + math.sin(i * .42) * 1.8, 4.6 - i * 1.8), (1.4, 2.6 - i * .1, 1.9), M=M) for i in range(8)]
        if chifre: [[s.cone(chifre, P(q * (r * .8 + 5.2 * math.sin(t)), 3.6 + t * 5.4, -.4), P(q * (r * .8 + 5.2 * math.sin(t + .3)), 3.6 + (t + .3) * 5.4, -.4), 2.0 - t * .95, 1.8 - (t + .3) * .95) for t in np.arange(0, 1.5, .3)] for q in (-1, 1)]
        if asa: [[s.ell(asa, P(q * (r + 1.0), 2.4 + i * 1.6, -2.6 - i * 1.5), (.7, 3.8 - i * .4, 1.3), M=M @ rot_x(R(-38 - i * 9))) for i in range(3)] for q in (-1, 1)]
    return f
def chifres(g='h_w', L=1.0, tras=1.0, n=1):
    def f(s, J):
        P = P_(J); r = J['D']['hr']
        for q in (-1, 1):
            for j in range(n):
                pts = [P(q * (r * (.70 - j * .3) + math.sin(t) * 4.4 * L), 4.6 + j * 1.6 + t * 4.4 * L, -1.0 - math.sin(t * 1.2) * 3.0 * tras) for t in np.linspace(0, 1.75, 7)]; [s.cone(g, pts[i], pts[i + 1], 1.8 - i * .25, 1.55 - i * .25) for i in range(6)]
    return f
def orelhas(g='hat', d='h_w', L=5): return lambda s, J: [(s.pcone(g, P_(J)(q * 5.0, 6.2, -.6), P_(J)(q * 7.2, 6.2 + L, -.6), 2.7, .3), s.pcone(d, P_(J)(q * 5.0, 6.4, .7), P_(J)(q * 6.9, 5.2 + L, .5), 1.4, .2)) for q in (-1, 1)]
def gorro(g='hat', pomp=None, aba=None): return lambda s, J: (s.ell(g, P_(J)(0, 2.6, -.6), (J['D']['hr'] + 1.2, J['D']['hr'] - .4, J['D']['hr'] + 1.0), M=J['headM'], k=.8), s.box(g, P_(J)(0, -6.4, 3), (14, 8.6, 14), rr=1, M=J['headM'], sub=1), s.torus(aba or g, P_(J)(0, 2.8, -.4), J['D']['hr'] + .7, 1.6, M=J['headM'] @ rot_x(R(-6))), s.sphere(pomp, P_(J)(0, 11.2, -1), 2.4) if pomp else None)
def aba_larga(g='hat', r=6.4, cop=4.0, faixa='h_m', pena=None): return lambda s, J: (s.cyl(g, P_(J)(0, 4.4, -.3), J['D']['hr'] + r, .55, rr=.5, M=J['headM'] @ rot_x(R(-5)), k=.5), s.cyl(g, P_(J)(0, 7.0, -.5), J['D']['hr'] * .74, cop, rr=2.0, M=J['headM'], k=.5), s.torus(faixa, P_(J)(0, 5.8, -.4), J['D']['hr'] * .76, .9, M=J['headM']), s.ell(pena, P_(J)(J['D']['hr'] * .8, 9, -4), (.7, 5.6, 1.8), M=J['headM'] @ rot_x(R(-42)) @ rot_z(R(-20))) if pena else None)
def tricornio(g='hat', d='h_m', cav='h_w'): return lambda s, J: (s.ell(g, P_(J)(0, 5.4, -.4), (J['D']['hr'] + .2, 4.6, J['D']['hr']), M=J['headM'], k=.8), [s.box(g, P_(J)(q * 5.4, 6.6, 1.2), (6.6, 3.0, .9), rr=.8, M=J['headM'] @ rot_y(R(q * 42)) @ rot_x(R(14)), k=.6) for q in (-1, 1)], s.box(g, P_(J)(0, 6.4, -7.2), (7.4, 3, .9), rr=.8, M=J['headM'] @ rot_x(R(-14)), k=.6), s.sphere(cav, P_(J)(0, 7.0, 7.4), 1.7), s.box(cav, P_(J)(0, 5.4, 7.4), (.9, .7, .8), rr=.3, M=J['headM']))
def mascara(g='hat', bico=0): return lambda s, J: (s.ell(g, P_(J)(0, -3.6, J['D']['hr'] * .5), (6.6, 4.2, 5.6), M=J['headM'], k=.5), s.cone(g, P_(J)(0, -2.4, J['D']['hr'] + .6), P_(J)(0, -5.4, J['D']['hr'] + bico), 2.6, .7) if bico else None, [s.torus('h_m', P_(J)(q * 3.1, -.6, J['D']['hr'] + .4), 1.7, .5, M=J['headM'] @ rot_x(R(90))) for q in (-1, 1)] if bico else None)
def ninja(g='hat'): return lambda s, J: (s.ell(g, P_(J)(0, .1, -.3), (J['D']['hr'] + .9, J['D']['hr'] + .9, J['D']['hr'] + .9), M=J['headM'], k=.6), s.box(g, P_(J)(0, -.5, J['D']['hr'] + 1), (6.4, 1.9, 5), rr=1.0, M=J['headM'], sub=1), s.box('h_m', P_(J)(0, 3.4, J['D']['hr'] + .6), (3.4, 1.4, .6), rr=.4, M=J['headM'] @ rot_x(R(-14))), s.cone('acc', P_(J)(3, 2.6, -8.8), P_(J)(7, -4, -11.5), 1.1, .6), s.cone('acc', P_(J)(3, 2.6, -8.8), P_(J)(4.4, -6.4, -11.5), 1.1, .6))
def aureola(g='g_1', r=6.6, y=13.4): return lambda s, J: s.torus(g, P_(J)(0, y, -1.6), r, .85, M=J['headM'] @ rot_x(R(-14)))
def folhas(g='h_l', f='h_r'): return lambda s, J: [(s.ell(g, P_(J)(math.sin(a) * 9.6, 3.6 + (i % 2) * .8, math.cos(a) * 9.4 - .3), (1.0, .8, 1.9), M=J['headM'] @ rot_y(a + .5)), s.sphere(f, P_(J)(math.sin(a + .2) * 9.8, 4.6, math.cos(a + .2) * 9.6 - .3), .85) if i % 3 == 0 else None) for i in range(14) for a in [i / 14 * 6.283]]
def cranio(g='h_w', ch='h_w'): return lambda s, J: (s.ell(g, P_(J)(0, 3.2, -.2), (J['D']['hr'] + 1.4, J['D']['hr'] - .6, J['D']['hr'] + 1.4), M=J['headM'], k=.8), s.box(g, P_(J)(0, -7, 2), (14, 8.4, 14), rr=1.5, M=J['headM'], sub=1), [s.sphere('o_x', P_(J)(q * 3.6, 4.2, J['D']['hr'] + .4), 1.7) for q in (-1, 1)], [s.pcone(g, P_(J)(x, 1.6, J['D']['hr'] + .5), P_(J)(x, -.8, J['D']['hr'] + .9), .8, .2) for x in (-3, -1, 1, 3)], chifres(ch, 1.15, .5)(s, J) if ch else None)
def turbante(g='hat', gem='g_1'): return lambda s, J: ([s.torus(g, P_(J)(0, 3.2 + i * 1.8, -.5), J['D']['hr'] + .6 - i * 1.5, 2.0, M=J['headM'] @ rot_z(R([8, -9, 7][i])), k=.4) for i in range(3)], s.sphere(gem, P_(J)(0, 5.4, J['D']['hr'] + 1.4), 1.4), s.ell(g, P_(J)(0, 7, -.5), (5.6, 3.8, 5.6), M=J['headM'], k=.5))
def mitra(g='hat', gem='g_1'): return lambda s, J: (s.torus('h_m', P_(J)(0, 4.0, -.3), J['D']['hr'] + .3, 1.0, M=J['headM']), s.ell(g, P_(J)(0, 8.4, -.4), (6.2, 8.2, 4.6), M=J['headM'], k=.6), s.box(g, P_(J)(0, -1, 0), (13, 4.4, 13), rr=.5, M=J['headM'], sub=1), s.box('h_m', P_(J)(0, 9.4, 4.0), (.7, 5.4, .8), rr=.3, M=J['headM'] @ rot_x(R(-12))), s.sphere(gem, P_(J)(0, 9.6, 4.6), 1.3))
def veu(g='hat', gem='g_1'): return lambda s, J: (s.ell(g, P_(J)(0, 1.2, -1.2), (J['D']['hr'] + 1.4, J['D']['hr'] + 1.0, J['D']['hr'] + 1.3), M=J['headM'], k=1), s.ell(g, P_(J)(0, -8, -5), (9.2, 11, 4.2), M=J['headM'], k=1.4), s.box(g, P_(J)(0, -4.6, J['D']['hr'] * .55 + 4), (J['D']['hr'] * .82, 8, 6.6), rr=2.4, M=J['headM'], sub=1), tiara('h_m', gem)(s, J))
def bandana(g='hat'): return lambda s, J: (s.ell(g, P_(J)(0, 2.0, -.4), (J['D']['hr'] + .9, J['D']['hr'] + .1, J['D']['hr'] + .9), M=J['headM'], k=.6), s.box(g, P_(J)(0, -5.6, 3), (14, 8.4, 14), rr=1, M=J['headM'] @ rot_x(R(-7)), sub=1), s.cone(g, P_(J)(4, 1.6, -8.6), P_(J)(8, -4.6, -10.6), 1.4, .6), s.cone(g, P_(J)(4, 1.6, -8.6), P_(J)(5.4, -6.4, -10.6), 1.4, .6))
def dragao(g='h_a', gl='g_1'): return lambda s, J: (elmo(g, 'aberto')(s, J), s.ell(g, P_(J)(0, 6.4, J['D']['hr'] - .4), (4.4, 2.6, 5.4), M=J['headM'] @ rot_x(R(12)), k=.8), [s.pcone('h_w', P_(J)(x, 4.4, J['D']['hr'] + 3.8), P_(J)(x, 2.0, J['D']['hr'] + 4.2), .8, .1) for x in (-2.4, 2.4)], [s.sphere(gl, P_(J)(q * 3.4, 8.2, J['D']['hr'] + .8), 1.1) for q in (-1, 1)], chifres('h_w', 1.2, 1.7)(s, J), [s.pcone(gl, P_(J)(0, 9.4 - i * .9, 1 - i * 3.2), P_(J)(0, 13.4 - i * 1.4, -1.4 - i * 3.6), 1.4, .1) for i in range(3)])
# ---------------- trajes: id: (nome, classe, lendário, cores, corpo, cabeça, esconde cabelo)
A = lambda metal, tecido, capa_=None, **k: {'legs': k.get('legs', tecido), 'feet': k.get('feet', metal), 'chest': tecido, 'chest_m': metal, 'acc': k.get('acc', tecido), 'hat': k.get('hat', tecido), 'o_c': capa_ or tecido, 'o_m': k.get('m', '#e2b040'), 'h_m': k.get('m', '#e2b040'), 'o_2': k.get('c2', tecido), 'o_d': k.get('d', '#6a4630'), 'o_w': k.get('w', '#eae2d0'), 'h_w': k.get('w', '#eae2d0'), 'g_1': k.get('g', '#7fe0ff'), 'h_a': k.get('ha', metal), 'h_l': '#6fa04a', 'h_r': '#d8463a', 'o_x': '#1a1420'}
arm = lambda om=ombreira(), ex=[], capa_=None, alta=5.0: [calca(.8), bota(alta, .9, 'o_m'), tronco('chest_m', 1.2, 'long', .9), joelheira(), saiote(), bracal('chest_m', 1.4), cinto(), om, *([capa_] if capa_ else []), *ex]
rob = lambda ex=[], fl=8.6, rasg=False: [calca(.3), bota(2.2, .5), tronco('chest', .9, 'long', .8, 1.7), manto(1.0, fl, rasg), barra('o_m', 2, fl - .3), punhos('o_m', 2.4), cinto('acc', .3, .96), *ex]
cas = lambda ex=[]: [calca(.5), bota(5.6, .8, 'o_m'), tronco('chest', .8, 'long', .7, 1.2), tunica(6, 8.2), barra('o_m', 6.2, 8.0, .5), punhos('o_m', 2.0), cinto('acc', .2, .98), *ex]
O = {
 'gue_recruta': ('Recruta', 'guerreiro', 0, A('#8a8f98', '#a86a34', c2='#c8462e', legs='#4a5264', feet='#5a3f2a'), [calca(), bota(4.4), tronco('chest', .8, 'short', .7), bracal('o_d'), cinto('o_d'), faixa('o_2'), ombreira('o_d', 3.0, 0, None)], [], 0),
 'gue_viking': ('Viking do Norte', 'guerreiro', 0, A('#8a929c', '#5a4a3a', '#7a6248', w='#d8c8ac', legs='#4a4038', feet='#5a4634', m='#b0885a'), [calca(.7), bota(5, .9, 'o_w'), tronco('chest', 1.0, 'short', .8), bracal('o_d', 1.1), cinto('o_d'), saiote('o_d', 6, 5), emblema('chest_m', 2.2), capa(.75, 1.1, 'o_c'), pelo()], [elmo('h_a', 'aberto', chifre='h_w')], 0),
 'gue_samurai': ('Samurai Carmesim', 'guerreiro', 0, A('#b02a2a', '#2a2430', m='#e0b04a', legs='#2c2632', feet='#241e28', ha='#8e2020', w='#f0e2c0'), [larga(), bota(4, .7), tronco('chest_m', 1.1, 'long', .8, 0, 'chest'), ombreira('chest_m', 4.2, 0, 'o_m', cam=3), saiote('chest_m', 7, 7), bracal('chest_m', 1.1), cinto('o_m')], [elmo('h_a', 'aberto'), chifres('h_m', .9, -.4), lambda s, J: s.pcone('h_a', P_(J)(0, -1.4, -2.4), P_(J)(0, -5.4, -3.4), 9.4, 11.4)], 0),
 'gue_gladiador': ('Gladiador', 'guerreiro', 0, A('#c08a3a', '#8a2e24', '#a82a22', legs='#7a4a30', feet='#6a4028', d='#6e4026', m='#f0c050'), [bota(5, .6, 'o_m'), saiote('chest', 8, 6), faixa('o_d'), ombreira('chest_m', 4.0, 0, 'o_m', cam=2), bracal('chest_m', 1.2), cinto('o_d', 0, 1.05), emblema('chest_m', 2.0), lambda s, J: s.ell('legs', J['pelvis'], (6.4, 3.4, 4.2))], [elmo('h_a', 'fenda', crista='hat')], 1),
 'gue_negro': ('Cavaleiro Negro', 'guerreiro', 0, A('#3a3844', '#2a2430', '#6a1420', m='#a02a34', g='#ff4a4a', w='#8a8490', legs='#26222c'), arm(ombreira('chest_m', 4.0, 3, 'o_m', 'chest_m'), [emblema('o_m', 1.6, -.6, 'g_1')], capa(1, 1.05, 'o_c', rasg=True)), [elmo('h_a', 'fenda', chifre='h_a', rim='h_m'), lambda s, J: s.box('g_1', P_(J)(0, -.2, J['D']['hr'] + 1.7), (4.8, .55, .5), rr=.2, M=J['headM'])], 1),
 'gue_dragao': ('Cavaleiro do Dragão', 'guerreiro', 1, A('#b83426', '#4a1a1c', '#7a1a1c', m='#f2b63c', g='#ffb03a', w='#f0dcb0', legs='#3a1a20', ha='#a82c22'), arm(ombreira('chest_m', 4.4, 3, 'o_m', 'o_w', 2), [emblema('o_m', 2.0, -.6, 'g_1'), cristais('g_1', n=1, L=5)], capa(1, 1.15, 'o_c', borda='o_m', runa='g_1')), [dragao()], 1),
 'mag_aprendiz': ('Aprendiz', 'mago', 0, A('#8a8a90', '#4a6a8a', c2='#8a4a2a', m='#c8b078', acc='#d8c8a0', feet='#5a4030'), [calca(.4), bota(3.4), tronco('chest', .8, 'long', .7, .8), tunica(8, 7.0), cinto('o_d'), cachecol('acc'), livro('o_2')], [], 0),
 'mag_real': ('Arquimago Real', 'mago', 0, A('#d8b04a', '#3a2a7a', '#5a2a8a', acc='#e8e0f0', m='#f0c050', g='#8ad0ff', hat='#3a2a7a'), rob([ombro('acc', 2.2), tabardo('acc', 2.4, 9), capa(1, 1.05, 'o_c', borda='o_m', gola=True), emblema('o_m', 1.6, 1.6, 'g_1')], 9.2), [chapeu(1.1, 5.8, .8, 'h_m', 'g_1'), coroa('h_m', 9, 2.6, None, -.9, 5.4)], 0),
 'mag_piromante': ('Piromante', 'mago', 0, A('#8a3a20', '#9a2a1a', '#d8641e', acc='#f0a030', m='#ffcf5a', g='#ffa030', legs='#3a1a16', feet='#3a201a'), cas([ombreira('chest_m', 3.2, 2, 'o_m', 'g_1'), emblema('o_m', 1.6, .4, 'g_1'), cachecol('acc', 6)]), [tiara(), lambda s, J: [s.pcone('g_1', P_(J)(x, 5.8, 5.6 - abs(x) * .6), P_(J)(x * 1.3, 11.5 - abs(x) * 1.0, 3.0), 1.7, .1) for x in (-4.4, -2.2, 0, 2.2, 4.4)]], 0),
 'mag_sombras': ('Bruxo das Sombras', 'mago', 0, A('#4a4456', '#2c2238', '#1e1828', acc='#5a2a7a', m='#8a5ac0', g='#c06aff', hat='#2a2036'), rob([ombro('acc', 1.6), caveiras('o_w'), emblema('o_m', 1.5, 1.4, 'g_1')], 9.4, True), [capuz('hat', 1.3)], 1),
 'mag_gelo': ('Mago do Gelo', 'mago', 0, A('#b8dcf0', '#5a9cc8', '#e8f4fc', acc='#e8f2fa', m='#cfe8f8', g='#9aeaff', w='#f4f8fc', hat='#4a8abc', legs='#4a6a8a', feet='#6a8aa4'), rob([pelo('o_w'), cristais('g_1', n=3, L=6), tabardo('acc', 2.0, 8)], 8.8), [gorro('hat', 'h_w', 'h_w'), lambda s, J: [s.pcone('g_1', P_(J)(x, 4, 8.6 - abs(x) * .2), P_(J)(x * 1.2, 8.4 - abs(x) * .5, 9.4), 1.1, .1) for x in (-3, 0, 3)]], 0),
 'mag_astronomo': ('Astrônomo Celeste', 'mago', 1, A('#d8c070', '#1e2a6a', '#16205a', acc='#2e4aa0', m='#ffd76a', g='#bfe8ff', hat='#1a2460'), rob([ombro('acc', 2.0), estrelas('g_1', 16), capa(1, 1.15, 'o_c', borda='o_m', runa='g_1', gola=True), emblema('o_m', 1.9, 1.4, 'g_1'), lambda s, J: s.torus('o_m', J['chest'] + v(0, 5.4, -.4), 9.4, .55, M=rot_z(R(14 + 8 * math.sin(J.get('sw', 0)))) @ rot_x(R(12)))], 9.4), [chapeu(1.3, 6.2, 1.2, 'h_m', 'g_1'), lambda s, J: [s.sphere('g_1', P_(J)(math.sin(a) * (11 - i * 1.3), 7 + i * 2.0, math.cos(a) * (8 - i * 1.4)), .75) for i, a in enumerate((0, 1.1, -1, .5, -.4))]], 0),
 'arq_batedora': ('Batedora', 'arqueira', 0, A('#8a8a80', '#7a6a4a', '#5a6a3a', legs='#5a4a38', feet='#4a3626', acc='#6a7a3a', m='#c0a060'), [calca(.5), bota(6), tronco('chest', .8, 'short', .6), tunica(11, 6.6), bracal('o_d'), cinto('o_d'), aljava(), cachecol('acc', 5)], [bandana('acc')], 0),
 'arq_noite': ('Caçadora da Noite', 'arqueira', 0, A('#5a5a6a', '#2a2a3a', '#1e1e2c', acc='#7a2a3a', m='#a8b0c0', legs='#24222e', feet='#1c1a24', hat='#24222e', g='#ff5a6a'), [calca(.5), bota(7, .8, 'o_m'), tronco('chest', .8, 'long', .6), saiote('o_d', 5, 5), bracal('chest_m', 1), cinto('acc'), aljava('o_d', 'acc'), capa(.8, 1, 'o_c'), faixa('acc')], [capuz('hat', .8), mascara('acc')], 1),
 'arq_neve': ('Patrulheira da Neve', 'arqueira', 0, A('#a8c0d0', '#e0e8f0', '#8ab0d0', acc='#4a7aa8', m='#b8d0e0', w='#fbfdff', legs='#7a90a4', feet='#8a7a6a', hat='#dce8f2'), [calca(.6), bota(6.4, .9, 'o_w'), tronco('chest', 1, 'long', .8, .6), tunica(9, 7.4), bracal('o_d', 1), cinto('acc'), aljava('acc'), pelo('o_w', 6.4)], [gorro('hat', None, 'h_w'), orelhas('hat', 'acc', 5)], 0),
 'arq_pirata': ('Pirata dos Mares', 'arqueira', 0, A('#c8a040', '#a82a30', '#2a3a5a', acc='#2a2430', m='#f0c050', legs='#e0d4bc', feet='#3a2820', hat='#2a2430', c2='#f0e8d8'), [calca(.7), bota(7, .9, 'o_m'), tronco('chest', .9, 'long', .8, 1.4), tunica(8, 8), barra('o_m', 8.2, 7.9, .5), punhos('o_m', 2.2), cinto('acc', 0, 1.02), aljava('acc'), faixa('acc'), lambda s, J: s.box('o_2', F_(J)(0, -.6, 4.4), (2.0, 4.6, .8), rr=.6, M=J['headM'])], [tricornio()], 0),
 'arq_falcoeira': ('Falcoeira Real', 'arqueira', 0, A('#d8b858', '#2e6a4e', '#c8a040', acc='#e8dcc0', m='#f0c860', legs='#e8dcc0', feet='#6a4428', w='#f8f0dc', c2='#8a5a30', hat='#2e6a4e', g='#ffe08a'), [calca(.5), bota(7, .8, 'o_m'), tronco('chest', .9, 'long', .7), tunica(10, 7.2), penas('o_w', 5, 7, 'o_2'), bracal('chest_m', 1.1), cinto('o_d'), aljava('o_d'), emblema('o_m', 1.5, 0, 'g_1')], [aba_larga('hat', 5.2, 3.4, 'h_m', 'h_w')], 0),
 'arq_fenix': ('Arqueira Fênix', 'arqueira', 1, A('#f0b040', '#c8321e', '#e8701e', acc='#ffc850', m='#ffd76a', g='#ffb43a', w='#ffdca0', c2='#ff7a2a', legs='#6a1a1a', feet='#8a2a1a'), [calca(.5), bota(7, .8, 'o_m'), tronco('chest', .9, 'long', .6), saiote('o_2', 7, 7), penas('g_1', 5, 7.5, 'o_2'), bracal('chest_m', 1.2), cinto('acc'), aljava('o_d', 'g_1'), capa(.95, 1.15, 'o_c', borda='g_1', rasg=True, runa='g_1'), emblema('o_m', 1.8, .2, 'g_1')], [tiara(), lambda s, J: [[s.ell('g_1' if i % 2 else 'o_2', P_(J)(q * (8.8 + i * .6), 4.4 + i * 1.8, -2 - i * 1.7), (.9, 4.6 - i * .4, 1.5), M=J['headM'] @ rot_x(R(-34 - i * 9)) @ rot_z(R(-q * 14))) for i in range(4)] for q in (-1, 1)]], 0),
 'gua_vigia': ('Vigia da Muralha', 'guardiao', 0, A('#8a909a', '#4a5a7a', '#4a5a7a', legs='#4a4a54', feet='#4a3a30', m='#a8a8b0', acc='#4a5a7a'), [calca(.7), bota(4.6, .8), tronco('chest', 1.1, 'long', .9), tabardo('acc', 3.2, 8), ombreira('chest_m', 3.2, 0, None), bracal('o_d', 1.1), cinto('o_d', 0, 1.08)], [elmo('h_a', 'aberto')], 0),
 'gua_templario': ('Templário', 'guardiao', 0, A('#c0c4cc', '#f0e8d8', '#f4ecdc', acc='#c02a2a', m='#d8b050', legs='#8a8a94', ha='#c0c4cc'), arm(ombreira('chest_m', 3.8, 0, 'o_m'), [tabardo('chest', 3.6, 9), lambda s, J: (s.box('acc', F_(J)(0, -2.4, 5.6), (.9, 4, .5), rr=.2, M=J['headM']), s.box('acc', F_(J)(0, -.8, 5.6), (2.6, .9, .5), rr=.2, M=J['headM']))], capa(1, 1.1, 'o_c')), [elmo('h_a', 'fenda')], 1),
 'gua_anao': ('Anão da Montanha', 'guardiao', 0, A('#a8743a', '#5a3a28', '#6a3a24', acc='#c87a2a', m='#f0b848', w='#c8a888', legs='#4a3628', feet='#5a4230', ha='#b8823e'), arm(ombreira('chest_m', 4.6, 0, 'o_m', cam=2), [emblema('o_m', 2.4), pelo('o_w', 7)], None, 4.6), [elmo('h_a', 'aberto', chifre='h_m')], 0),
 'gua_imperial': ('Guarda Imperial', 'guardiao', 0, A('#d8ae48', '#8a1e2a', '#a8202e', acc='#f0e2c0', m='#fff0b8', legs='#6a1a24', g='#ff8a7a', ha='#e0b850'), arm(ombreira('chest_m', 4.4, 0, 'o_m', cam=3), [emblema('acc', 2.0, -.6, 'g_1'), tabardo('chest', 3, 8)], capa(1, 1.15, 'o_c', borda='o_m')), [elmo('h_a', 'aberto', crista='o_c', rim='h_m')], 1),
 'gua_cristal': ('Cavaleiro de Cristal', 'guardiao', 0, A('#8ac8e8', '#4a6a9a', '#5a8ac8', acc='#d0f0ff', m='#e8faff', g='#a8f4ff', legs='#4a6a8a', ha='#90ccec'), arm(ombreira('chest_m', 4.0, 0, 'o_m'), [cristais('g_1', n=3, L=7), emblema('o_m', 2, -.6, 'g_1')]), [elmo('h_a', 'fenda', rim='h_m'), lambda s, J: [s.pcone('g_1', P_(J)(x, 8 - abs(x) * .3, 2), P_(J)(x * 1.7, 15 - abs(x) * .8, 0), 1.7, .1) for x in (-4, 0, 4)]], 1),
 'gua_tita': ('Titã de Obsidiana', 'guardiao', 1, A('#38303e', '#2a1c24', '#3a1418', acc='#ff7a2a', m='#ff9a3a', g='#ff8a2a', w='#5a4a50', legs='#241a22', ha='#3a323e'), arm(ombreira('chest_m', 5.2, 3, 'g_1', 'chest_m', 2), [emblema('chest_m', 2.6, -.6, 'g_1'), lambda s, J: [s.cone('g_1', F_(J)(x0, y0, 5.6), F_(J)(x1, y1, 5.4), .5, .5) for x0, y0, x1, y1 in ((2, 0, 4.6, 2.6), (-2, 0, -4.6, 2.2), (1.4, -2.4, 3.6, -5), (-1.4, -2.4, -3.2, -5))]], capa(1, 1.2, 'o_c', rasg=True, runa='g_1', borda='g_1')), [elmo('h_a', 'fenda', rim='h_a'), chifres('h_a', 1.4, .6), lambda s, J: s.box('g_1', P_(J)(0, -.2, J['D']['hr'] + 1.7), (5.0, .7, .5), rr=.2, M=J['headM'])], 1),
 'sac_novica': ('Noviça', 'sacerdotisa', 0, A('#c0c0c8', '#e8e0d0', acc='#6a8ab0', m='#b8c0d0', hat='#6a8ab0', feet='#7a5a40', legs='#d8ccb8'), [calca(.3), bota(2.4, .5), tronco('chest', .8, 'long', .7, .8), manto(1.4, 7.6), tabardo('acc', 1.8, 9), cinto('o_d', .2, .95)], [veu('hat', 'h_m')], 0),
 'sac_sol': ('Sacerdotisa do Sol', 'sacerdotisa', 0, A('#e8b84a', '#fff2d8', '#f0a030', acc='#f0b040', m='#ffd060', g='#ffe488', feet='#c89040'), rob([ombro('acc', 2), tabardo('acc', 2.0, 10), emblema('o_m', 2.0, 1.4, 'g_1')], 8.6), [coroa('h_m', 11, 4.6, 'g_1', .2, 3.4)], 0),
 'sac_druida': ('Druida da Floresta', 'sacerdotisa', 0, A('#8a7040', '#4e7a3a', '#3a5a2e', acc='#8a5a34', m='#c8a860', c2='#8ab050', legs='#4a3a28', feet='#5a4028', w='#e0d0a8'), [calca(.4), bota(3.4), tronco('chest', .8, 'long', .7, .8), tunica(5, 8.2), saiote('o_2', 9, 6), ombro('o_2', 1.4), cinto('acc'), cachecol('acc', 4)], [folhas(), chifres('h_w', 1.25, .4)], 0),
 'sac_lua': ('Monja Lunar', 'sacerdotisa', 0, A('#c0c8e8', '#4a4a8a', '#2e2e64', acc='#c8d0f0', m='#dfe6ff', g='#cfdcff', hat='#3a3a78', feet='#5a5a8a'), rob([ombro('acc', 1.6), estrelas('g_1', 9), capa(.9, 1, 'o_c', borda='o_m')], 8.6), [veu('hat', 'g_1'), lambda s, J: [s.cone('g_1', P_(J)(math.cos(t) * 4.6, 13 + math.sin(t) * 4.6, 1), P_(J)(math.cos(t + .4) * 4.6, 13 + math.sin(t + .4) * 4.6, 1), 1.3 - abs(t + 1.37) * .5, 1.3 - abs(t + .97) * .5) for t in np.arange(-3.3, .4, .4)]], 0),
 'sac_oraculo': ('Oráculo', 'sacerdotisa', 0, A('#40a8a0', '#1e6a6a', '#e8dcc0', acc='#e8d8b0', m='#f0c860', g='#7affe8', hat='#e8dcc0', feet='#8a6a3a'), rob([ombro('acc', 1.6), contas('o_m', .9), tabardo('acc', 2.4, 9), faixa('acc'), emblema('o_m', 1.6, -2.4, 'g_1')], 8.8), [mitra('hat', 'g_1')], 0),
 'sac_serafim': ('Serafim', 'sacerdotisa', 1, A('#f0d080', '#fffaf0', '#fdf2dc', acc='#ffdf90', m='#ffd76a', g='#fff0a8', w='#ffffff', feet='#e0b860'), rob([ombro('acc', 1.8), asinhas('o_w', 11, 'g_1'), capa(.95, 1, 'o_c', borda='o_m', runa='g_1'), tabardo('acc', 1.8, 10), emblema('o_m', 2.0, 1.4, 'g_1')], 9.2), [tiara(), aureola()], 0),
 'nec_coveiro': ('Coveiro', 'necromante', 0, A('#8a8a84', '#5a5448', acc='#3a342c', m='#a89868', legs='#3a342e', feet='#3a2c22', hat='#3a342c', c2='#8a7a5a'), [calca(.5), bota(5), tronco('chest', .9, 'long', .8, .8), tunica(7, 7.8), cinto('o_d'), cachecol('o_2', 6)], [aba_larga('hat', 5.6, 4.2, 'o_2')], 0),
 'nec_vampiro': ('Lorde Vampiro', 'necromante', 0, A('#b0b0c0', '#2a1c26', '#8a1626', acc='#d8cfe0', m='#d8b860', g='#ff4a5a', legs='#241a24', feet='#1a1218', c2='#8a1626'), cas([tabardo('acc', 1.6, 5), capa(1, 1.15, 'o_c', gola=True, borda='o_m'), emblema('o_m', 1.4, 2.4, 'g_1')]), [tiara('h_m', 'g_1')], 0),
 'nec_peste': ('Médico da Peste', 'necromante', 0, A('#8a7a5a', '#2e2c30', '#26242a', acc='#5a4630', m='#c8a860', legs='#26242a', feet='#1e1a1c', hat='#262228', w='#d8c8a0', g='#9aff6a'), cas([ombro('chest', 2), faixa('o_d'), livro('o_d'), lambda s, J: [s.cyl('g_1', J['waist'] + v(-5.6, -2.4, 1.6 - i * 2.2), .9, 1.5, rr=.4) for i in range(2)]]), [aba_larga('hat', 5.8, 5.4, 'o_d'), mascara('h_w', 7.5)], 1),
 'nec_xama': ('Xamã de Ossos', 'necromante', 0, A('#a89878', '#6a4a34', '#5a3a2a', acc='#8a3a2a', m='#c89a5a', w='#ece0c4', g='#8affc0', legs='#5a4430', feet='#6a4e38', c2='#a83a2a'), [calca(.6), bota(4, .8, 'o_w'), tronco('chest', .8, None), saiote('o_d', 8, 7), contas('o_w', 1.1), pelo('o_w', 6.6), bracal('o_w', .9), cinto('acc'), capa(.8, 1.05, 'o_c', rasg=True), emblema('o_w', 1.6, -2.6, 'g_1')], [cranio()], 0),
 'nec_ceifador': ('Ceifador', 'necromante', 0, A('#4a4a54', '#1c1a22', '#141218', acc='#3a3844', m='#6a6a78', hat='#1a1820', g='#7affd0', w='#e8e0cc'), rob([caveiras('o_w'), cinto('o_w', .3, 1), capa(1, 1.1, 'o_c', rasg=True)], 9.6, True), [capuz('hat', 1.2), lambda s, J: (s.ell('h_w', P_(J)(0, -1.4, 3.4), (6.0, 6.4, 5.4), M=J['headM'], k=.6), [s.sphere('g_1', P_(J)(q * 2.9, -.9, 8.2), 1.25) for q in (-1, 1)], [s.box('o_x', P_(J)(x, -5.4, 8.0), (.3, 1.0, .6), rr=.1, M=J['headM']) for x in (-1.6, 0, 1.6)])], 1),
 'nec_lich': ('Lich Rei', 'necromante', 1, A('#5a6a8a', '#26304a', '#1e2644', acc='#8aa0c8', m='#9ab8e8', g='#7affe0', w='#dfe8f0', hat='#26304a', legs='#1e2438'), rob([ombreira('chest_m', 4.4, 3, 'o_m', 'g_1', 2), pelo('o_w', 7), capa(1, 1.2, 'o_c', borda='o_m', rasg=True, runa='g_1'), caveiras('o_w'), emblema('o_m', 2, 0, 'g_1')], 9.4, True), [lambda s, J: (s.ell('h_w', P_(J)(0, -.6, 0), (9.6, 9.6, 9.6), M=J['headM'], k=.6), [s.sphere('o_x', P_(J)(q * 3.2, -.6, 8.6), 2.0) for q in (-1, 1)], [s.sphere('g_1', P_(J)(q * 3.2, -.6, 10.0), 1.15) for q in (-1, 1)], [s.box('o_x', P_(J)(x, -5.4, 8.8), (.3, 1.2, .8), rr=.1, M=J['headM']) for x in (-2, -.7, .7, 2)]), coroa('h_m', 9, 5.4, 'g_1', .6, 4.0)], 1),
 'mon_andarilho': ('Andarilho', 'monge', 0, A('#8a7a5a', '#8a6a44', '#6a5a40', acc='#a8462e', legs='#6a5a44', feet='#5a4430', hat='#d8b870', m='#8a6a3a', w='#e0d4b8'), [larga(), ataduras(), tronco('chest', .8, 'short', .8), tunica(11, 6.4), faixa_cintura('acc'), mochila()], [lambda s, J: (s.pcone('hat', P_(J)(0, 4.2, -.3), P_(J)(0, 10.4, -.6), 14.4, 1.0), s.torus('h_m', P_(J)(0, 4.6, -.3), 14, .6, M=J['headM']))], 0),
 'mon_mestre': ('Mestre do Templo', 'monge', 0, A('#d0a848', '#f0c040', '#a83a1e', acc='#b8321e', legs='#f0e6d0', feet='#4a3426', m='#ffe08a', c2='#8a3a20', w='#fff4e0', g='#ffe08a'), [larga(), ataduras(), veste_monge(), tunica(7, 7.0, 'acc'), faixa_cintura('o_2'), contas('o_2', 1.15), emblema('o_m', 1.6, -1.6, 'g_1')], [lambda s, J: s.torus('h_m', P_(J)(0, 4.2, -.3), J['D']['hr'] + .5, .8, M=J['headM'] @ rot_x(R(-8)))], 0),
 'mon_ninja': ('Ninja', 'monge', 0, A('#6a6a7a', '#22222e', '#1a1a24', acc='#b82a34', legs='#22222e', feet='#16161e', hat='#22222e', m='#a8b0c0', w='#5a5a68', d='#2a2a36'), [calca(.7), bota(5, .5), ataduras('o_w'), tronco('chest', .8, 'long', .6), saiote('chest', 5, 4), faixa_cintura('acc'), faixa('o_d'), cachecol('acc', 3), lambda s, J: s.box('o_d', F_(J)(1, 1, -5.2), (1.0, 9.6, .8), rr=.3, M=J['headM'] @ rot_z(R(38)))], [ninja()], 1),
 'mon_deserto': ('Lutador do Deserto', 'monge', 0, A('#d8a850', '#e8d8b0', '#c86a2a', acc='#2a7a8a', legs='#e8dcc0', feet='#8a5a34', hat='#f0e6cc', m='#f0c050', g='#50e0e8', w='#f0e6cc', c2='#2a7a8a'), [larga(), ataduras('o_d'), tronco('chest', .7, None), ombro('acc', 1.2), faixa_cintura('acc'), bracal('chest_m', 1.1), capa(.7, 1, 'o_c'), emblema('o_m', 1.6, -1, 'g_1')], [turbante()], 0),
 'mon_tigre': ('Punho do Tigre', 'monge', 0, A('#e08a2a', '#e8882a', '#e8882a', acc='#2a2024', legs='#2a2226', feet='#1e181a', hat='#e8882a', w='#fff0d8', m='#f0c060', g='#ffd060', c2='#2a2024'), [larga(), ataduras('o_w'), veste_monge(), saiote('chest', 6, 6), faixa_cintura('acc'), pelo('o_w', 6.4), bracal('chest', 1.1), lambda s, J: [s.cone('o_2', J['waist'] + v(math.sin(a) * 6.8, -2, math.cos(a) * 5.6), J['waist'] + v(math.sin(a) * 7.6, -7, math.cos(a) * 6.4), .8, .3) for a in (-1.2, -.4, .4, 1.2, 2.4, 3.6)]], [orelhas('hat', 'h_w', 4), lambda s, J: (s.ell('hat', P_(J)(0, 2.8, -.8), (9.7, 8.0, 9.6), M=J['headM'], k=.6), s.box('hat', P_(J)(0, -5.6, 3), (14, 8.4, 14), rr=1.4, M=J['headM'], sub=1), [s.cone('acc', P_(J)(x, 10.2, 3.4), P_(J)(x * 1.3, 7.2, 8.0), .8, .35) for x in (-3, 0, 3)])], 0),
 'mon_celestial': ('Punho Celestial', 'monge', 1, A('#e8d8a0', '#f8f2e4', '#5ac0e8', acc='#48b0e0', legs='#fdf8ec', feet='#d0a850', m='#ffd76a', g='#8af0ff', w='#ffffff', c2='#ffd76a', hat='#48b0e0'), [larga(), ataduras('o_m'), veste_monge(), tunica(6, 7.4, 'acc'), faixa_cintura('acc'), contas('g_1', 1.2), capa(.95, 1.0, 'o_c', borda='o_m', runa='g_1'), bracal('chest_m', 1.2), lambda s, J: s.torus('g_1', J['chest'] + v(0, 7.5, -7.5), 10.5, .75, M=rot_x(R(82)))], [tiara(), chifres('h_m', .8, .2)], 0),
 'inv_estudioso': ('Estudioso', 'invocador', 0, A('#a8a090', '#7a5a8a', acc='#e0d4bc', legs='#5a4a44', feet='#4a3628', m='#c8a860', c2='#3a6a8a', hat='#7a5a8a'), [calca(.5), bota(4.4), tronco('chest', .8, 'long', .7, .7), tunica(8, 7.2), cinto('o_d'), livro('o_2'), mochila(), cachecol('acc', 5)], [gorro('hat')], 0),
 'inv_domador': ('Domador de Feras', 'invocador', 0, A('#8a7050', '#7a5030', '#9a7048', acc='#a8462a', legs='#5a4430', feet='#5a4028', w='#e8dcc0', hat='#8a6040', m='#c89a50', g='#ffd060'), [calca(.7), bota(5, .9, 'o_w'), tronco('chest', .9, 'short', .8), saiote('o_d', 7, 6), contas('o_w', 1.0), bracal('o_d', 1.1), cinto('acc'), capa(.85, 1.1, 'o_c'), pelo('o_w', 6.8)], [gorro('hat', None, 'h_w'), orelhas('hat', 'h_w', 5)], 0),
 'inv_cristal': ('Senhora dos Cristais', 'invocador', 0, A('#c0a0e8', '#7a4ab8', '#a878e0', acc='#e0c8ff', m='#e8d8ff', g='#e08aff', legs='#5a3a80', feet='#6a4a90'), cas([ombro('acc', 1.2), cristais('g_1', n=3, L=6), emblema('o_m', 1.8, .4, 'g_1')]), [coroa('g_1', 7, 5.4, None, -.2, 3.8)], 0),
 'inv_abismo': ('Invocador do Abismo', 'invocador', 0, A('#4a3a5a', '#2a1838', '#40103a', acc='#8a1a4a', m='#c04a7a', g='#ff4aa0', w='#c8b0c0', legs='#20142a', feet='#1a1020', hat='#2a1838'), rob([ombreira('chest_m', 3.6, 3, 'o_m', 'g_1'), capa(1, 1.1, 'o_c', rasg=True, gola=True), emblema('o_m', 2, .6, 'g_1')], 9, True), [chifres('h_a', 1.3, .8, 2), tiara('h_m', 'g_1')], 0),
 'inv_tecela': ('Tecelão das Estrelas', 'invocador', 0, A('#a0b0e0', '#26346e', '#3a4a9a', acc='#e8d090', m='#ffe08a', g='#fff2b0', hat='#26346e', feet='#3a3a5a'), rob([ombro('chest', 2.2), estrelas('g_1', 14), tabardo('acc', 1.8, 10), punhos('acc', 2.8)], 9.2), [capuz('hat', .9, 1.05), lambda s, J: s.sphere('g_1', P_(J)(0, 7.4, 8.4), 1.2)], 0),
 'inv_portais': ('Senhor dos Portais', 'invocador', 1, A('#8a7ad8', '#3a1e7a', '#2a1660', acc='#b48aff', m='#ffd07a', g='#7af0ff', w='#e8e0ff', legs='#2a1a54', feet='#3a2a6a', hat='#3a1e7a'), cas([ombreira('chest_m', 4.2, 2, 'o_m', 'g_1', 2), capa(1, 1.2, 'o_c', borda='o_m', runa='g_1', gola=True), emblema('o_m', 2.0, .4, 'g_1'), lambda s, J: [s.torus('g_1', J['chest'] + v(0, 7.0, -8.0), 9.6, .7, M=rot_x(R(80)) @ rot_y(J.get('sw', 0))), [s.sphere('o_m', J['chest'] + v(math.sin(a + J.get('sw', 0) * .25) * 9.6, 7 + math.cos(a + J.get('sw', 0) * .25) * 9.4, -8.0), 1.4) for a in np.linspace(0, 6.283, 7)[:-1]]]]), [coroa('h_m', 7, 4.4, 'g_1', .1, 3.8), chifres('h_m', 1.0, .8)], 0),
}
VAR = {**{c: VARIANT[c] for c in VARIANT}, 'monge': 'std', 'invocador': 'std'}
def mats_of(cor, brilho=False):
    o = {}
    for k, h in cor.items():
        met = 1.5 if k == 'g_1' else .75 if k in ('chest_m', 'o_m', 'h_m', 'h_a') else .3 if k == 'feet' else .06; o[k] = (ramp(hx(h)) if k != 'g_1' else [tuple(int(min(255, c * f + a)) for c in hx(h)) + (255,) for f, a in ((.62, 0), (.8, 0), (.95, 0), (1, 10), (1, 40), (1, 90))], met)
    return o
def quadro(oid, bt, anim, f, d, hurt=0, sw=0.0):
    nome, cls, lend, cor, corpo, cab, esc = O[oid]; m = mats_of(cor); var = VAR[cls]; J = skeleton(pose(anim, f, bt, var), bt); J['sw'] = sw; J['P']['andar'] = 1 if anim == 'walk' and f else 0; yaw = DIRS[d]
    cl = [(lambda s, J, b=b: b(s, J)) for b in corpo]; hd = [(lambda s, J, b=b: b(s, J)) for b in cab]
    g, dep, n, names = render_frame([add_body, add_head, *cl], J, yaw, hurt); use = {x for x in names if x not in ('body', 'head', 'hands')}; C = paint(g, dep, n, names, m, use); br = paint(g, dep, n, names, m, {'g_1'} & use) if 'g_1' in names else np.zeros((64, 64, 4), np.uint8)
    if hd:
        g, dep, n, names = render_frame([add_body, add_head, *hd], J, yaw, hurt); use = {x for x in names if x not in ('body', 'head', 'hands')}; H = paint(g, dep, n, names, m, use)
        if 'g_1' in names: b2 = paint(g, dep, n, names, m, {'g_1'}); br = np.where(b2[..., 3:4] > 0, b2, np.where(H[..., 3:4] > 0, 0, br))
    else: H = np.zeros((64, 64, 4), np.uint8)
    return C, H, br, J
def pele(J, bt, d, hurt=0):
    g, dep, n, names = render_frame([add_body, add_head], J, DIRS[d], hurt); sm = {k: (SKIN['light'], 0) for k in ('body', 'head', 'hands')}; a = Image.fromarray(paint(g, dep, n, names, sm, {'body'}), 'RGBA'); b = Image.fromarray(paint(g, dep, n, names, sm, {'head', 'hands'}), 'RGBA'); b.alpha_composite(Image.fromarray(eyes_img(J, DIRS[d], hurt, dep, bt == 'female'), 'RGBA')); return a, b
def previa(cls):
    ids = [k for k in O if O[k][1] == cls]; fr = [('walk', 'down', 0), ('walk', 'right', 3), ('walk', 'up', 0), ('cast', 'down', 3)]; W = Image.new('RGBA', (64 * 8, 64 * len(ids)), (96, 120, 74, 255))
    for y, k in enumerate(ids):
        for z, bt in enumerate(('male', 'female')):
            for x, (a, d, f) in enumerate(fr):
                C, H, br, J = quadro(k, bt, a, f, d); im = Image.new('RGBA', (64, 64)); p, q = pele(J, bt, d); im.alpha_composite(p); im.alpha_composite(Image.fromarray(C, 'RGBA')); im.alpha_composite(q)
                if not O[k][6]: g, dep, n, nm = render_frame([add_body, add_head, lambda s, J: add_hair(s, J, 'plain' if bt == 'male' else 'long')], J, DIRS[d]); im.alpha_composite(Image.fromarray(paint(g, dep, n, nm, {'hair': (ramp((110, 66, 40)), .3)}, {'hair'}), 'RGBA'))
                im.alpha_composite(Image.fromarray(H, 'RGBA')); W.alpha_composite(im, ((x + z * 4) * 64, y * 64))
    W.resize((W.width * 2, W.height * 2), 0).save(f'/tmp/of_{cls}.png')
def monta(oid):
    os.makedirs('/tmp/of', exist_ok=True); sh = {b: Sheets() for b in ('male', 'female')}; lend = O[oid][2]
    for bt in sh:
        for (anim, d, f, row, col, hurt) in all_frames():
            C, H, br, _ = quadro(oid, bt, anim, f, d, hurt)
            for n, i in (('c', C), ('h', H), ('b', br)): sh[bt].put(n, i, row, col, d == 'right')
        if lend:   # parado: capa balança (colunas 9 a 12)
            for d, row in (('up', 0), ('down', 2), ('right', 3)):
                for q in range(4):
                    C, H, br, _ = quadro(oid, bt, 'walk', 0, d, 0, (q + 1) * math.pi / 2)
                    for n, i in (('c', C), ('h', H), ('b', br)): sh[bt].put(n, i, row, 9 + q, d == 'right')
    S = Image.new('RGBA', (832, 1088 * 6))
    for i, (bt, n) in enumerate([(b, n) for b in ('male', 'female') for n in 'chb']): S.paste(sh[bt].sh[n], (0, 1088 * i))
    S.save(f'/tmp/of/{oid}.webp', 'WEBP', lossless=True, quality=70, method=4); print(oid, os.path.getsize(f'/tmp/of/{oid}.webp') // 1024, 'KB', flush=True)
# ---------------- visuais de arma
PELES = {'chamas': ('#e8a04a', '#8a2a1a', '#ffb43a', '#ff6a1f'), 'geada': ('#cfeaf8', '#4a86b8', '#a8f4ff', '#7fd8ff'), 'sombras': ('#6a5a86', '#2a2038', '#d07aff', '#9a4af0'), 'colosso': ('#f4e2a8', '#7a5a2a', '#fff2a0', '#ffd34a')}
CLARO = ('w_steel', 'w_steel2', 'w_gold', 'w_bronze', 'w_bone', 'w_white', 'w_page'); BRI = ('w_gem_b', 'w_gem_g', 'w_gem_y', 'w_gem_r', 'w_glow_b', 'w_glow_y', 'w_glow_g', 'w_orb', 'w_chi', 'w_star', 'w_rn')
def arma_pele(cls, pl):
    cl, es, br, esp = PELES[pl]; m = {}
    for k in list(FIX) + ['w_rn', 'w_sk']:
        if not k.startswith('w_'): continue
        if k in BRI: m[k] = (ramp(hx(br)), 1.7)
        elif k == 'w_sk': m[k] = (ramp(hx(esp)), .9)
        elif k in CLARO: m[k] = (ramp(hx(cl)), .9)
        elif k == 'w_string': m[k] = (ramp(hx(br)), .5)
        else: m[k] = (ramp(hx(es)), .4)
    def f(s, J):
        n0 = len(s.prims); (NC.weapon if cls in NC.CL else W2.add_weapon)(s, J, cls); R_ = J['wrR'] + J['fdirR'] * 1.3
        if cls == 'monge':
            for k in 'RL':
                w = J['wr' + k] + J['fdir' + k] * 1.6; A = look_axis(J['fdir' + k]); [s.pcone('w_sk', w + A @ v(math.sin(a) * 1.6, 0, math.cos(a) * 1.6), w + A @ v(math.sin(a) * 4.2, 3.4, math.cos(a) * 4.2), 1.0, .1) for a in (-.8, 0, .8)]
            return
        if cls == 'arqueira':
            c = J['wrL'] + J['fdirL'] * 1.3; pts = [np.array(p[3]) for p in s.prims[n0:] if p[0] in (2, 6)]; far = sorted(pts, key=lambda q: -np.linalg.norm(q - c)); fw = J['headM'] @ v(0, 0, 1)
            for q in (max(pts, key=lambda q: q[1]), min(pts, key=lambda q: q[1])): d = norm(q - c); s.pcone('w_sk', q, q + d * 4.4 + fw * 1.4, 1.3, .1); s.sphere('w_rn', q - d * 2.4 + fw * .9, 1.0)
            s.sphere('w_rn', c + fw * 1.6, 1.1); return
        g0 = {nm: i for nm, i in s.gid.items()}; P = [np.array(p[3]) for p in s.prims[n0:]]; ax = max(P, key=lambda q: np.linalg.norm(q - R_) if (q - J['wrL']) @ (q - J['wrL']) > 40 or cls != 'guardiao' else 0); d = norm(ax - R_); L = np.linalg.norm(ax - R_); Q = look_axis(d)
        for a in (.4, 1.97, 3.54, 5.1): s.pcone('w_sk', ax - d * 1.2 + Q @ v(math.sin(a) * 1.2, 0, math.cos(a) * 1.2), ax + Q @ v(math.sin(a) * 4.0, 2.6, math.cos(a) * 4.0), 1.15, .1)
        for t in (.35, .55, .75): s.sphere('w_rn', R_ + d * L * t + Q @ v(0, 0, 1.1), .75)
    return f, m
def quadro_arma(cls, pl, bt, anim, f, d, hurt=0):
    J = skeleton(pose(anim, f, bt, VAR[cls]), bt); fn, m = arma_pele(cls, pl); cl = (lambda s, J: NC.clothes(s, J, cls)) if cls in NC.CL else (lambda s, J: add_clothes(s, J, cls)); g, dep, n, names = render_frame([add_body, add_head, cl, fn], J, DIRS[d], hurt); return paint(g, dep, n, names, {**FIX, **m}, {x for x in names if x.startswith('w_')}), J
def armas(cls):
    S = Image.new('RGBA', (832, 1088 * 8))
    for i, (pl, bt) in enumerate([(p, b) for p in PELES for b in ('male', 'female')]):
        sh = Sheets(); [sh.put('a', quadro_arma(cls, pl, bt, an, f, d, h)[0], r, c, d == 'right') for (an, d, f, r, c, h) in all_frames()]; S.paste(sh.sh['a'], (0, 1088 * i))
    os.makedirs('/tmp/of', exist_ok=True); S.save(f'/tmp/of/arma_{cls}.webp', 'WEBP', lossless=True, quality=70, method=4); print(cls, os.path.getsize(f'/tmp/of/arma_{cls}.webp') // 1024, 'KB', flush=True)
def previa_armas():
    W = Image.new('RGBA', (64 * 16, 64 * 8), (96, 120, 74, 255)); fr = [('walk', 'down', 0), ('walk', 'right', 0), ('slash', 'right', 3), ('cast', 'down', 3)]
    for y, cls in enumerate(VAR):
        for i, pl in enumerate(PELES):
            for x, (a, d, f) in enumerate(fr):
                bt = 'female' if cls in ('arqueira', 'sacerdotisa', 'invocador') else 'male'; a2, f2 = ('shoot', 8) if cls == 'arqueira' and a != 'walk' else (a, f); w, J = quadro_arma(cls, pl, bt, a2, f2, d); p, q = pele(J, bt, d); p.alpha_composite(q); p.alpha_composite(Image.fromarray(w, 'RGBA')); W.alpha_composite(p, ((i * 4 + x) * 64, y * 64))
    W.resize((W.width * 2, W.height * 2), 0).save('/tmp/of_armas.png')
if __name__ == '__main__':
    from multiprocessing import Pool
    if sys.argv[1] == 'prev': Pool(2).map(previa, sys.argv[2:] or list(VAR))
    elif sys.argv[1] == 'build': Pool(2).map(monta, sys.argv[2:] or list(O), chunksize=1)
    elif sys.argv[1] == 'armas': Pool(2).map(armas, sys.argv[2:] or list(VAR), chunksize=1)
    elif sys.argv[1] == 'prevarmas': previa_armas()
