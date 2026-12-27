"""Papagaio do Além (skin de pet da temporada Maré Negra, v128): papagaio fantasma de tricórnio.
uso: papagaio.py prev | <pasta assets/mon>"""
import os, sys, json, math
os.environ['MON89'] = '/tmp/mare/mon89'
import core
core.BIN = '/tmp/mare/sdf'
from PIL import Image
import pets59 as P
from pets59 import pet, v, R, nrm, olhos, rot_x, rot_y, rot_z, look_axis

@pet('pet_papagaio', {'pena': '#1f9a86', 'pena2': '#4ad8b8', 'pena3': '#e8fff4', 'ver': '#c0304a', 'bico': '#f0c040', 'iris': '#6dffc0', 'couro': '#241c26', 'ouro2': '#e6b84a', 'osso': '#f0e8d0', 'g_f': '#6dffc0', 'g_f2': '#d8fff0'}, kind='float', fly=13, ext=(34, 42), eq=dict(fada=1, h=v(0, 15, .4), c=v(0, 7, 0)))
def _(sc, J):
    q = J['P']; t = q['f'] * 1.25; c = v(0, 8, 0); f = math.sin(t * 2) * .55 + (.4 if q['anim'] == 'atk' else 0)
    sc.ell('pena', c, (5.2, 6.8, 5.0)); sc.ell('pena3', c + v(0, -1.2, 2.4), (3.8, 4.8, 3.0))
    h = c + v(0, 8.0, 1.0); sc.ell('pena', h, (5.6, 5.2, 5.2), k=1.4)
    for s in (-1, 1): sc.ell('pena3', h + v(s * 2.6, .2, 3.6), (2.2, 2.4, 1.8), k=.3)
    olhos(sc, h, 2.5, .4, 4.7, 1.7)
    # bico curvo de papagaio
    sc.ell('bico', h + v(0, -1.2, 5.4), (2.3, 2.2, 2.6), k=.4); sc.pcone('bico', h + v(0, -1.0, 6.6), h + v(0, -5.0, 6.0), 1.5, .1); sc.ell('couro', h + v(0, -3.4, 5.0), (1.2, 1.0, 1.2))
    # tricórnio com caveira
    a = h + v(0, 4.6, 0)
    sc.ell('couro', a + v(0, 1.8, -.4), (3.8, 2.8, 3.6))
    for i, ang in enumerate((0, 2.094, 4.189)):
        d = v(math.sin(ang + 3.1416), 0, math.cos(ang + 3.1416))
        sc.ell('couro', a + d * 4.6 + v(0, .8, 0), (3.8, 1.0, 2.2), M=rot_y(ang) @ rot_x(R(-24)))
    sc.sphere('osso', a + v(0, 2.0, 3.6), 1.1); sc.torus('ouro2', a + v(0, .4, -.2), 4.0, .45)
    sc.pcone('ver', a + v(-2.4, 3.0, -1), a + v(-6.4, 9.0, -4), 1.3, .1)
    # lenço vermelho
    sc.ell('ver', c + v(0, 4.4, 2.6), (4.0, 1.5, 3.0)); sc.pcone('ver', c + v(.6, 3.6, 5.0), c + v(1.6, -.6, 5.6), 1.6, .1)
    # asas abertas
    for s in (-1, 1):
        b = c + v(s * 4.0, 2.8, -.6); rot = rot_z(R(s * 40 * f))
        for i in range(8):
            ang = R(34 - i * 17); d = rot @ nrm(v(s * math.cos(ang), math.sin(ang), -.3)); L = 14.4 - i * .9
            sc.ell(('pena2', 'pena', 'ver')[i % 3] if i < 6 else 'pena', b + d * L * .5 + v(0, 0, i * .12), (1.8, L * .5, .7), M=look_axis(d), k=.3)
            if i % 2 == 0: sc.pcone('g_f', b + d * L * .82, b + d * L * 1.12, .7, .05)
    # cauda comprida e patas
    for i in range(5):
        x = (i - 2) * 1.2; L = 13 - abs(i - 2) * 2.4; sw = math.sin(t + i * .4) * 1.2
        sc.pcone(('ver', 'pena2', 'pena')[abs(i - 2)], c + v(x * .6, -4.6, -2), c + v(x * 1.8 + sw, -4.6 - L, -5), 1.5, .12)
    for s in (-1, 1): sc.cone('bico', c + v(s * 1.8, -6.2, 1.2), c + v(s * 2.0, -8.4, 2.0), .6, .5)
    # fogos-fátuos girando
    for i in range(4):
        ang = i * 1.571 + t * .8; p = c + v(math.cos(ang) * 11, -2 + math.sin(ang * 2) * 2, math.sin(ang) * 8)
        sc.sphere('g_f2', p, .9); sc.pcone('g_f', p, p + v(math.sin(ang) * 2.4, 1.6, -math.cos(ang) * 2.4), .7, .05)

if __name__ == '__main__':
    if sys.argv[1] == 'prev':
        m, eq = P.PETS['pet_papagaio']; W = Image.new('RGBA', (4 * 190, 200), (92, 122, 78, 255))
        for x, (a, fr, d) in enumerate((('walk', 0, 'down'), ('walk', 2, 'right'), ('walk', 3, 'up'), ('atk', 2, 'down'))):
            i = Image.fromarray(P.quadro(m, eq, a, fr, d, ''), 'RGBA'); i = i.resize((int(i.width * 1.3), int(i.height * 1.3)), Image.LANCZOS); W.alpha_composite(i, (x * 190 + (190 - i.width) // 2, 196 - i.height))
        W.convert('RGB').save('/tmp/mare/papagaio.png')
    else:
        S = P.folha('pet_papagaio', '')
        S[0].save(f'{sys.argv[1]}/pet_papagaio.webp', 'WEBP', quality=90, alpha_quality=95, method=6)
        print(json.dumps(S[1]), S[0].size)
