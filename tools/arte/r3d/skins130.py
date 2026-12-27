"""Visuais de pet vendidos nas lojas (v130): Torre, fichas, eventos e temporada.
uso: skins130.py prev <saida.png> | <pasta assets/mon> [nomes]
Precisa do sdf.c e do mon89.c compilados em /tmp/mare (como no papagaio.py)."""
import os, sys, json, math
os.environ['MON89'] = '/tmp/mare/mon89'
import core
core.BIN = '/tmp/mare/sdf'
from PIL import Image
import pets59 as P
from pets59 import pet, v, R, nrm, olhos, rot_x, rot_y, rot_z, look_axis

def voa(J, h=8):
    """tempo da animação, centro do corpo e força do ataque"""
    q = J['P']; t = q['f'] * 1.25
    return t, v(0, h, 0), (math.sin(q['t'] * 3.14) if q['anim'] == 'atk' else 0)

def pet_skin(nome, mats, fly=12, ext=(34, 42)):
    return pet(nome, mats, kind='float', fly=fly, ext=ext, eq=dict(fada=1, h=v(0, 15, .4), c=v(0, 7, 0)))

# ---------- Torre Infinita ----------
@pet_skin('pet_livro', {'capa': '#2c3f8f', 'capa2': '#4a66c0', 'folha': '#fbf3da', 'traco': '#8a7a5a', 'ouro': '#f0c65a', 'g_f': '#7fe6ff', 'g_f2': '#e8fcff', 'iris': '#7fe6ff', 'fita': '#d0324a'})
def _(sc, J):
    t, c, k = voa(J, 9); a = .34 + .22 * math.sin(t * 2) + .5 * k
    for s in (-1, 1):
        M = rot_y(s * a); o = c + v(0, 0, -1.5)
        sc.box('capa', o + M @ v(s * 6.6, 0, -1.4), (6.8, 8.6, 1.0), rr=.6, M=M)
        sc.box('folha', o + M @ v(s * 6.0, 0, .3), (5.9, 7.7, 1.0), rr=.5, M=M)
        for i in range(4): sc.box('traco', o + M @ v(s * 6.4, 4.4 - i * 2.9, 1.5), (3.8, .45, .2), rr=.1, M=M)
        for x, y in ((12.2, 7.6), (12.2, -7.6), (1.6, 7.6), (1.6, -7.6)): sc.sphere('ouro', o + M @ v(s * x, y, -.4), 1.1)
    sc.cyl('capa2', c + v(0, 0, -2.6), 1.6, 8.6)
    olhos(sc, c + v(0, 1.0, -1.4), 3.4, .6, 4.6, 2.2)
    sc.ell('capa', c + v(0, -3.0, 2.8), (2.0, .7, .6))
    sc.pcone('fita', c + v(1.0, -8, 0), c + v(2.4 + math.sin(t) * 1.4, -14.4, 1), 1.4, .3)
    for i in range(6):
        g = t * .9 + i * 1.047; p = c + v(math.cos(g) * 12.4, 6 + math.sin(g * 2) * 4, math.sin(g) * 8)
        sc.box('g_f' if i % 2 else 'g_f2', p, (.9, 1.3, .3), rr=.1, M=rot_z(g))

@pet_skin('pet_polvo', {'pele': '#6a3fb0', 'pele2': '#9a6ae0', 'barriga': '#e0c8ff', 'g_est': '#ffe98a', 'g_anel': '#8affea', 'iris': '#8affea', 'boch': '#ff8ac0'}, fly=13)
def _(sc, J):
    t, c, k = voa(J, 9)
    h = c + v(0, 4.4 + math.sin(t) * .5, 0); sc.ell('pele', h, (7.8, 7.4, 7.0)); sc.ell('pele2', h + v(0, 2.6, 2.2), (5.2, 3.8, 4.2), k=1.4)
    olhos(sc, h, 3.0, -.8, 6.3, 2.3); sc.ell('barriga', h + v(0, -3.8, 6.2), (1.5, 1.0, .9))
    for s in (-1, 1): sc.ell('boch', h + v(s * 5.2, -2.8, 4.8), (1.3, .8, .6))
    for i in range(8):
        g = i * .785 + .39; d = v(math.sin(g), 0, math.cos(g)); w = math.sin(t * 2 + i) * (1.4 + 2 * k)
        p0 = h + d * 4.6 + v(0, -4.6, 0); p1 = p0 + d * 4.0 + v(0, -3.4 + w * .4, 0); p2 = p1 + d * 2.6 + v(0, -.6 + w, 0)
        sc.cone('pele', p0, p1, 2.1, 1.3, k=.8); sc.pcone('pele2', p1, p2, 1.3, .35, k=.5); sc.sphere('barriga', (p0 + p1) / 2 + v(0, -1.0, 0), .7)
    for x, y, z in ((-4, 4.6, 4.2), (3.4, 5.6, 3.6), (6, 1.4, 2.6), (0, 7.2, 1.4)): sc.sphere('g_est', h + v(x, y, z), .75)
    sc.torus('g_anel', h + v(0, 1, 0), 11.4, .5, M=rot_x(R(74)) @ rot_z(math.sin(t * .7) * .2))

# ---------- fichas ----------
@pet_skin('pet_sapo', {'pele': '#e0aa24', 'pele2': '#ffd65a', 'barriga': '#fff3c0', 'pinta': '#b07a14', 'iris': '#2a1a06', 'ouro': '#fff0a0', 'g_gema': '#ff5a7a', 'boca': '#8a4a1a'}, fly=3, ext=(34, 34))
def _(sc, J):
    t, c, k = voa(J, 6); pulo = abs(math.sin(t * 1.3)) * 2.4; c = c + v(0, pulo, 0)
    sc.ell('pele', c, (8.2, 5.8, 7.4)); sc.ell('barriga', c + v(0, -1.8, 3.4), (6.0, 3.9, 4.8))
    h = c + v(0, 4.0, 2.0); sc.ell('pele', h, (7.0, 4.4, 5.6), k=1.6)
    for s in (-1, 1):
        o = h + v(s * 3.8, 3.8, 1.4); sc.sphere('pele2', o, 2.9, k=1); sc.sphere('barriga', o + v(0, .2, 1.8), 1.9); sc.sphere('iris', o + v(0, .2, 3.3), 1.1)
        perna = c + v(s * 7.0, -2.6, -1); sc.ell('pele2', perna, (3.0, 3.4, 4.6), M=rot_x(R(-20)), k=.6); sc.ell('pele', c + v(s * 8.0, -5.8 - pulo * .5, 2.4), (2.8, 1.0, 3.6), k=.5)
        sc.cone('pele', c + v(s * 3.4, -2.4, 5.4), c + v(s * 4.0, -6.2 - pulo * .5, 6.8), 1.5, 1.0)
    sc.ell('boca', h + v(0, -1.4, 5.3), (3.4, .4 + 1.2 * k, .7))
    for x, z in ((-4.4, -2), (3.6, -3.6), (1, -5.4), (-1.6, 1)): sc.ell('pinta', c + v(x, 5.0, z), (1.4, .7, 1.4))
    cr = h + v(0, 5.4, -.4); sc.cyl('ouro', cr, 2.8, 1.0)
    for i in range(5):
        g = i * 1.257; d = v(math.sin(g) * 2.5, 0, math.cos(g) * 2.5); sc.pcone('ouro', cr + d + v(0, .6, 0), cr + d * 1.15 + v(0, 4.0, 0), 1.0, .15)
    sc.sphere('g_gema', cr + v(0, .2, 3.0), .9)

@pet_skin('pet_dado', {'corpo': '#f4f0e8', 'borda': '#c8c0b0', 'ponto': '#c02438', 'asa': '#ff5a6a', 'asa2': '#ffc0c8', 'ouro': '#f0c040', 'iris': '#20161a', 'boca': '#7a1a2a'}, fly=13)
def _(sc, J):
    t, c, k = voa(J, 9); c = c + v(0, math.sin(t * 2) * .7, 0); M = rot_z(math.sin(t) * .1 + k * .5)
    def em(x, y, z): return c + M @ v(x, y, z)
    sc.box('corpo', c, (6.6, 6.6, 6.6), rr=2.0, M=M)
    for s in (-1, 1):
        sc.ell('borda', em(s * 2.8, .8, 6.6), (1.9, 2.3, .6), M=M); sc.ell('iris', em(s * 2.6, .6, 7.1), (1.1, 1.5, .5), M=M)
    sc.ell('boca', em(0, -2.8, 6.7), (1.9, .6 + 1.4 * k, .5), M=M)
    for x, z in ((-3, -3), (0, 0), (3, 3)): sc.ell('ponto', em(x, 6.6, z), (1.3, .6, 1.3), M=M)
    for s in (-1, 1):
        for y, z in ((3, -3), (-3, 3)): sc.ell('ponto', em(s * 6.6, y, z), (.6, 1.3, 1.3), M=M)
        b = c + v(s * 7.0, 2.4, -1.6); rot = rot_z(R(s * 36 * math.sin(t * 2.4)))
        for i in range(4):
            g = R(44 - i * 24); d = rot @ nrm(v(s * math.cos(g), math.sin(g), -.2)); L = 10.4 - i * 1.4
            sc.ell('asa2' if i % 2 else 'asa', b + d * L * .55 + v(0, 0, i * .12), (1.8, L * .5, .6), M=look_axis(d), k=.3)
    sc.torus('ouro', em(0, 10.6, 0), 4.0, .7, M=M @ rot_x(R(12)))

# ---------- eventos ----------
@pet_skin('pet_abobora', {'casca': '#e8701c', 'casca2': '#ff9430', 'talo': '#5a7a2a', 'folha': '#7ab83a', 'g_luz': '#ffe45a', 'g_luz2': '#fff6b0', 'chapeu': '#3a2258', 'fita': '#8ae04a', 'ouro': '#f0c040', 'iris': '#ffe45a'}, fly=12)
def _(sc, J):
    t, c, k = voa(J, 8); c = c + v(0, math.sin(t * 1.6) * .6, 0)
    for x, rx, mat in ((-4.6, 4.2, 'casca'), (4.6, 4.2, 'casca'), (-2.4, 4.6, 'casca2'), (2.4, 4.6, 'casca2'), (0, 4.4, 'casca')): sc.ell(mat, c + v(x, 0, 0), (rx, 6.8 - abs(x) * .22, 6.6 - abs(x) * .2), k=.25)
    for s in (-1, 1):
        sc.pcone('g_luz', c + v(s * 3.2, .4, 6.6), c + v(s * 2.8, 4.0, 6.3), 1.9, .15); sc.sphere('g_luz2', c + v(s * 3.2, .8, 7.2), .8)
    for i in range(5): sc.ell('g_luz', c + v((i - 2) * 1.7, -3.0 - (i % 2) * (.9 + k), 6.5), (1.0, .8 + k * .8, .5), k=.2)
    a = c + v(0, 6.6, 0); sc.cyl('chapeu', a + v(0, .4, 0), 7.2, .5); sc.cone('chapeu', a + v(0, .8, 0), a + v(.6, 7.0, -.6), 4.2, 1.9, k=.6); sc.pcone('chapeu', a + v(.6, 7.0, -.6), a + v(4.4 + math.sin(t), 8.6, -1.6), 1.9, .2, k=.6)
    sc.torus('fita', a + v(0, 1.6, 0), 4.0, .7); sc.box('ouro', a + v(0, 1.6, 4.3), (1.3, 1.1, .4), rr=.2)
    for s in (-1, 1):
        sc.ell('folha', c + v(s * 8.8, -1.0 + math.sin(t * 2 + s) * 1.4, .6), (3.2, 1.3, 1.8), M=rot_z(R(s * 24)))
    sc.pcone('talo', c + v(0, -6.2, 0), c + v(math.sin(t) * 2, -11.4, -.6), 1.4, .3)

@pet_skin('pet_neve', {'neve': '#f4faff', 'neve2': '#d4e6f8', 'iris': '#1a2230', 'cenoura': '#ff8a1e', 'lenco': '#d83440', 'lenco2': '#ffffff', 'gorro': '#2a6ac8', 'pompom': '#ffffff', 'graveto': '#7a5030', 'g_f': '#bff0ff'}, fly=8)
def _(sc, J):
    t, c, k = voa(J, 6); c = c + v(0, math.sin(t * 1.4) * .5, 0)
    sc.ell('neve', c, (6.8, 5.8, 6.2)); h = c + v(0, 9.0, .4); sc.ell('neve', h, (5.4, 5.0, 5.0), k=.8)
    for s in (-1, 1): sc.sphere('iris', h + v(s * 2.0, .8, 4.6), 1.0)
    sc.pcone('cenoura', h + v(0, -.6, 4.6), h + v(0, -1.2, 9.6), 1.3, .15)
    for i in range(5): sc.sphere('iris', h + v((i - 2) * 1.0, -2.8 - .5 * (1 - abs(i - 2) / 2), 4.4), .45)
    sc.torus('lenco', c + v(0, 4.9, .3), 4.2, 1.3); sc.box('lenco', c + v(2.8, 1.6, 5.0), (1.4, 3.2, .6), rr=.4, M=rot_z(R(8 + 6 * math.sin(t)))); sc.box('lenco2', c + v(3.0, .4, 5.7), (1.4, .5, .2), rr=.1, M=rot_z(R(8)))
    for y in (1.6, -1.2, -3.8): sc.sphere('iris', c + v(-.4, y, 5.9 - abs(y) * .2), .7)
    g = h + v(0, 4.2, 0); sc.ell('gorro', g, (4.6, 2.8, 4.4)); sc.torus('pompom', g + v(0, -.4, 0), 4.4, .9); sc.pcone('gorro', g + v(0, 1.6, 0), g + v(3.6, 5.0, -1), 2.4, .5, k=.8); sc.sphere('pompom', g + v(4.0, 5.2, -1), 1.6)
    for s in (-1, 1):
        a = c + v(s * 6.0, 1.6, 0); m = a + v(s * 4.4, 1.6 + 4 * k + math.sin(t * 2 + s), 1); sc.cone('graveto', a, m, .7, .55); sc.cone('graveto', m, m + v(s * 2.2, 1.6, 0), .5, .3); sc.cone('graveto', m, m + v(s * .6, 2.6, .4), .5, .3)
    for i in range(6):
        g = t * .7 + i * 1.047; sc.sphere('g_f', c + v(math.cos(g) * 12, 4 + math.sin(g * 3) * 6, math.sin(g) * 8), .75)

# ---------- temporada Maré Negra ----------
@pet_skin('pet_caranguejo', {'casco': '#d8402c', 'casco2': '#ff6a48', 'barriga': '#ffd0a8', 'iris': '#1a1014', 'olho': '#ffffff', 'chapeu': '#1e2a40', 'ouro': '#f0c040', 'osso': '#f4ecd8', 'g_f': '#6dffc0'}, fly=2, ext=(38, 34))
def _(sc, J):
    t, c, k = voa(J, 6)
    sc.ell('casco', c, (8.6, 5.0, 6.4)); sc.ell('casco2', c + v(0, 2.2, -.4), (7.0, 3.4, 5.0), k=1.2); sc.ell('barriga', c + v(0, -2.0, 3.6), (5.6, 2.6, 3.4))
    for s in (-1, 1):
        o = c + v(s * 3.0, 6.8, 3.4); sc.cone('casco', c + v(s * 2.6, 2.6, 3.4), o, .9, .8); sc.sphere('olho', o, 2.0); sc.sphere('iris', o + v(0, 0, 1.8), 1.0)
        b = c + v(s * 7.6, 0, 3.0); m = b + v(s * 4.4, 2.6 + math.sin(t * 2 + s) * 1.2 + 3 * k, 1.6)
        sc.cone('casco', b, m, 1.5, 1.8); p = m + v(s * .6, 2.6, .6); sc.ell('casco2', p, (3.4, 3.8, 2.6))
        for q, L in ((-1, 5.2), (1, 4.0)): sc.pcone('casco2', p + v(q * 1.8, 2.0, 0), p + v(q * (.6 + 1.4 * k), 2.0 + L, 0), 1.6, .25, k=.5)
        for i in range(3):
            w = math.sin(t * 2.6 + i * 2 + s) * 1.3; a = c + v(s * 6.6, -1.6, 2.0 - i * 3.0); j = a + v(s * 4.6, .8 + w * .5, -.4); sc.cone('casco', a, j, 1.0, .85); sc.pcone('casco2', j, j + v(s * 1.6, -4.6 + w, 0), .85, .2)
    sc.ell('iris', c + v(0, -.2, 6.3), (2.4, .5 + .8 * k, .4))
    a = c + v(0, 6.0, -1.6); sc.ell('chapeu', a + v(0, 1.4, 0), (4.2, 3.0, 3.8))
    for ang in (0, 2.094, 4.189):
        d = v(math.sin(ang + 3.1416), 0, math.cos(ang + 3.1416)); sc.ell('chapeu', a + d * 4.4 + v(0, .6, 0), (3.8, 1.0, 2.2), M=rot_y(ang) @ rot_x(R(-22)))
    sc.sphere('osso', a + v(0, 2.2, 3.8), 1.2); sc.torus('ouro', a + v(0, .2, -.2), 4.2, .45)
    for i in range(3):
        g = t + i * 2.094; sc.sphere('g_f', c + v(math.cos(g) * 14, 8 + math.sin(g * 2) * 2, math.sin(g) * 7), .8)

def quase_de_frente(nome):
    """o livro é fino: de lado ele sumiria, então vira só até meio caminho"""
    import pets46 as B
    if nome == 'pet_livro' and not hasattr(B, '_dirs0'):
        B._dirs0 = dict(B.DIRS)
        B.DIRS['right'] = B.DIRS['right'] * .45
    elif nome != 'pet_livro' and hasattr(B, '_dirs0'):
        B.DIRS.update(B._dirs0)
        del B._dirs0

NOMES = ['pet_livro', 'pet_polvo', 'pet_sapo', 'pet_dado', 'pet_abobora', 'pet_neve', 'pet_caranguejo']

def salva(a):
    nome, pasta = a
    quase_de_frente(nome)
    S = P.folha(nome, ''); S[0].save(f'{pasta}/{nome}.webp', 'WEBP', quality=90, alpha_quality=95, method=6)
    return nome, {**S[1], 'hd': 1}

if __name__ == '__main__':
    if sys.argv[1] == 'prev':
        L = sys.argv[3].split(',') if len(sys.argv) > 3 else NOMES
        W = Image.new('RGBA', (len(L) * 190, 2 * 200), (92, 122, 78, 255))
        for x, n in enumerate(L):
            m, eq = P.PETS[n]
            quase_de_frente(n)
            for y, (an, fr, d) in enumerate((('walk', 0, 'down'), ('walk', 2, 'right'))):
                i = Image.fromarray(P.quadro(m, eq, an, fr, d, ''), 'RGBA'); i = i.resize((int(i.width * 1.3), int(i.height * 1.3)), Image.LANCZOS)
                W.alpha_composite(i, (x * 190 + (190 - i.width) // 2, y * 200 + 196 - i.height))
        W.convert('RGB').save(sys.argv[2])
    else:
        from multiprocessing import Pool
        pasta = sys.argv[1]; L = sys.argv[2].split(',') if len(sys.argv) > 2 else NOMES
        with Pool(2) as p: M = dict(p.map(salva, [(n, pasta) for n in L]))
        meta = json.load(open(f'{pasta}/meta.json')); meta.update(M)
        json.dump(meta, open(f'{pasta}/meta.json', 'w'), separators=(',', ':'))
        print(M)
