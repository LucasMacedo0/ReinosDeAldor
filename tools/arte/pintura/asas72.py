"""Asas das lojas da Torre e dos Eventos (v72). uso: python3 asas72.py <pasta assets/cos>"""
import sys
from asas58 import *
def relogio(sc, s, f):
    cor('metal', la='#d89a44', lb='#8a5a2a', lc='#f0c878'); cor(None, g_t='#7affe0', es='#2a1a10'); r = rot_z(R(s * f)); q = lambda x, y, z=0: r @ v(s * x, y, z)
    for i in range(7):
        a = R(76 - i * 20); L = 108 - 6 * abs(i - 2); d = r @ nrm(v(s * math.cos(a), math.sin(a), 0)); sc.pcone('es', d * 20, d * (L + 3), 7.4, .8, k=.2); sc.pcone('la' if i % 2 else 'lc', d * 22 + v(0, 0, 2), d * L + v(0, 0, 2), 6.2, .6, k=.2); [sc.sphere('lb', d * (34 + j * 18) + v(0, 0, 6), 2) for j in range(4)]
    for (x, y, rr, n, w) in ((34, 30, 19, 10, 0), (66, 44, 12, 8, .3), (50, 0, 11, 8, .2)):
        c = q(x, y, 9); g = f * .03 * (1 if x != 66 else -1) + w
        for i in range(48): t = i / 48 * 6.283; sc.sphere('la', c + v(math.cos(t) * rr, math.sin(t) * rr, 0), 2.6)
        for i in range(n): t = i / n * 6.283 + g; u = v(math.cos(t), math.sin(t), 0); sc.cone('lc', c + u * rr, c + u * (rr + 5), 2.8, 2.2); i % 2 or sc.cone('lb', c, c + u * rr, 1.4, 1.4)
        sc.sphere('g_t', c + v(0, 0, 2), 4.4)
def constela(sc, s, f):
    cor(None, fa='#1c2a6a', fb='#3a3f9a', g_l='#8ab4ff', g_e='#ffffff', g_d='#ffe28a'); r = rot_z(R(s * f)); q = lambda x, y, z=0: r @ v(s * x, y, z)
    Pt = [(6, 4), (26, 40), (46, 66), (84, 84), (112, 72), (92, 40), (108, 10), (74, 4), (84, -34), (50, -26), (44, -62), (22, -34)]
    for i in range(1, 11):
        a, b = Pt[i], Pt[i + 1] if i < 11 else Pt[1]
        for w in np.linspace(.12, .94, 9): sc.cone('fa' if i % 2 else 'fb', q(a[0] * w, a[1] * w, -2), q(b[0] * w, b[1] * w, -2), 3.4 * w + 1.4, 3.4 * w + 1.4, k=1)
    E = [(i, i + 1) for i in range(11)] + [(1, 5), (5, 7), (7, 9), (2, 5), (9, 11), (0, 7)]
    for a, b in E: sc.cone('g_l', q(*Pt[a], 2), q(*Pt[b], 2), 1, 1)
    for i, (x, y) in enumerate(Pt): g = 'g_d' if i % 3 == 0 else 'g_e'; sc.sphere(g, q(x, y, 4), 3.6); [sc.pcone(g, q(x, y, 4), q(x + dx, y + dy, 4), 1.7, .1) for dx, dy in ((10, 0), (-10, 0), (0, 10), (0, -10))]
def pavao(sc, s, f):
    cor(None, pa='#1a8a6a', pb='#2ab08a', pc='#1a4ab0', pd='#ffd24a', pe='#0e1e5a', g_p='#6af0ff'); r = rot_z(R(s * f)); q = lambda x, y, z=0: r @ v(s * x, y, z)
    for cam, (n, L, w) in enumerate(((9, 108, 0), (8, 82, 8), (6, 56, 14))):
        for i in range(n):
            a = R(80 - w * .4 - i * (136 - w) / (n - 1)); d = nrm(v(math.cos(a), math.sin(a), 0)); e = d * L; z = cam * 5; sc.cone('pb', q(d[0] * 12, d[1] * 12, z), q(e[0], e[1], z), 1.4, 2.6); M = r @ rot_z(math.atan2(d[1], s * d[0]))
            for g, a1, b1, o, zz in (('pa', 24, 11, -8, 0), ('pb', 18, 9, -2, 1.4), ('pd', 11, 7.4, 0, 2.8), ('pc', 7.6, 5.4, 1, 4.4), ('pe', 4, 3.2, 1.4, 6)): c = d * (L + o); sc.ell(g, q(c[0], c[1], z + zz), (a1, b1, 2), M=M)
            sc.sphere('g_p', q(e[0] + d[0] * 2, e[1] + d[1] * 2, z + 8), 1.5)
def lanterna(sc, s, f):
    cor(None, va='#e0342c', vb='#ff7a3a', g_l='#ffd86a', g_b='#fff0b0', ma='#5a2a14', do='#f0b83a'); r = rot_z(R(s * f)); q = lambda x, y, z=0: r @ v(s * x, y, z)
    for x1, y1 in ((60, 82), (108, 48), (98, -4)): curva(sc, 'ma', [q(4, 4), q(x1 * .5, y1 * .62 + 12), q(x1, y1)], 3.4, 1.6, 24)
    for x, y, a in ((60, 62, 17), (108, 26, 16), (98, -26, 15), (34, 28, 13), (74, 24, 14), (62, -14, 12)):
        sc.cone('do', q(x, y + a + 10), q(x, y + a), .9, .9); sc.ell('g_l', q(x, y), (a * .9, a * .92, a * .5)); 
        for j in range(-3, 4): u = j / 3.4; sc.ell('va' if j % 2 else 'vb', q(x + u * a, y, 2), (2.6, a * math.sqrt(1 - u * u * .85), a * .55 * math.sqrt(1 - u * u * .9)))
        for h in (a * .92, -a * .92): sc.ell('do', q(x, y + h, 3), (a * .55, 2.6, a * .4))
        [sc.cone('do', q(x + j * 2.4, y - a), q(x + j * 3, y - a - 13), 1, .5) for j in (-1, 0, 1)]; sc.sphere('g_b', q(x, y - a - 14), 1.8)
if __name__ == '__main__':
    for nome, fn, A in (('asa_relogio', relogio, (-12, 0, 11)), ('asa_constela', constela, (-14, 0, 13)), ('asa_pavao', pavao, (-13, 0, 12)), ('asa_lanterna', lanterna, (-10, 0, 9))):
        S = Image.new('RGBA', (960, 384))
        for i, k in enumerate((0, 1, 2, 1)):
            sc = Scene(); [fn(sc, s, A[k]) for s in (-1, 1)]; im = pinta(sc, 300, 240, 130, ss=3, brilho=1.1).convert('RGBa').resize((240, 192), Image.LANCZOS).convert('RGBA'); S.paste(im, (i * 240, 0)); S.paste(im, (i * 240, 192))
        S.quantize(255, method=Image.FASTOCTREE).save(f'{sys.argv[1]}/{nome}.png'); print(nome, os.path.getsize(f'{sys.argv[1]}/{nome}.png') // 1024)
