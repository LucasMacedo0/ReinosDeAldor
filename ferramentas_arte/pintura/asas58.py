"""Asas exclusivas das quests do Santuário (v58): folhas de 4 quadros × 2 linhas, 240×192 cada. uso: python3 asas58.py <pasta>"""
import sys
from chefes56 import *
def mare(sc, s, f):
    cor(None, fm='#2ab0d0', fm2='#7ae8f4', g_f='#c8fbff'); cor('reboco', fo='#1a5a86'); r = rot_z(R(s * f)); q = lambda x, y, z=0: r @ v(s * x, y, z)
    pu = q(46, 44, -6); sc.cone('fo', q(4, 2), q(24, 34), 5, 4.4); sc.cone('fo', q(24, 34), pu, 4.4, 3); D = [q(100, 72, -4), q(106, 34, -2), q(94, -4), q(70, -34, 2), q(40, -50, 4), q(12, -30, 4)]
    for d in D: sc.cone('fo', q(26, 30), d, 2.8, .8)
    for i in range(5):
        for t in np.linspace(0, 1, 26): e = L_(L_(D[i], D[i + 1], t), q(26, 30), .20 * math.sin(math.pi * t)); m = L_(q(26, 30), e, .55); sc.cone('fm' if i % 2 else 'fm2', q(26, 30), m, 1, 1.7, k=1); sc.cone('fm2' if i % 2 else 'fm', m, e, 1.7, 1.3, k=1)
        [sc.sphere('g_f', L_(q(26, 30), L_(D[i], D[i + 1], .5), w) + v(0, 0, 3), 1.8 + w) for w in (.4, .62, .8)]
def seda(sc, s, f):
    cor(None, sa='#ff5a9a', sb='#c02a6a', sd='#ffd8ea', g_s='#fff0f8', se='#3a1428'); r = rot_z(R(s * f)); q = lambda x, y, z=0: r @ v(s * x, y, z)
    for (x, y, a, b, an, g) in ((56, 34, 52, 30, 34, 'sa'), (44, -30, 38, 23, -38, 'sb')): M = r @ rot_z(R(s * an)); sc.ell('se', q(x, y, -2), (a + 3, b + 3, 2), M=M); sc.ell(g, q(x, y), (a, b, 2.4), M=M); sc.ell('sd', q(x * 1.06, y * 1.06, 1.6), (a * .62, b * .58, 2.4), M=M); sc.ell('se', q(x * 1.12, y * 1.12, 3), (a * .30, b * .34, 2.4), M=M); sc.ell('g_s', q(x * 1.12, y * 1.12, 4.6), (a * .15, b * .18, 2), M=M)
    for a, L in ((8, 96), (24, 112), (40, 112), (56, 92), (-20, 80), (-38, 88), (-58, 74)): sc.cone('g_s', q(3, 0, 3), q(math.cos(R(a)) * L, math.sin(R(a)) * L, 3), 1.2, .5); sc.sphere('g_s', q(math.cos(R(a)) * L, math.sin(R(a)) * L, 3), 2.6)
    for i in range(3): curva(sc, 'g_s', [q(40 + i * 14, -44 + i * 3, 1), q(44 + i * 15, -66 + i * 4, 1), q(38 + i * 17, -84 + i * 8, 1)], 1, .5, 9)
def vazio_(sc, s, f):
    cor('metal', va='#6a50c0', vb='#a898f0'); cor(None, g_v='#46f0e0', g_v2='#e8dcff', vc='#1a1034'); r = rot_z(R(s * f)); q = lambda x, y, z=0: r @ v(s * x, y, z)
    for i in range(9):
        a = R(74 - i * 17); L = 112 - 7 * abs(i - 2.4); d = r @ nrm(v(s * math.cos(a), math.sin(a), 0)); b = d * (22 + 5 * (i % 2)); g = 'va' if i % 2 else 'vb'; w = 8.4 - i * .4; sc.cone('vc', b * .4, b, 2.2, 1.2); sc.pcone(g, b + d * 16, b - d * 6, w, .6, k=.2); sc.pcone(g, b + d * 15, d * L, w, .5, k=.2); sc.pcone('g_v2' if i % 3 else 'g_v', b + d * 18 + v(0, 0, w * .7), d * L * .86 + v(0, 0, 2), 2.4, .3)
    for i in range(7): a = R(62 - i * 21); d = r @ nrm(v(s * math.cos(a), math.sin(a), 0)); c = d * (112 - 6 * (i % 3)); sc.pcone('g_v', c, c + d * 8, 3, .3); sc.pcone('g_v', c, c - d * 6, 3, .3)
def rei(sc, s, f):
    cor(None, pena0='#fffaf0', pena1='#ffcf5a', g_r='#fff0a0'); cor('metal', ro='#f0b83a'); r = rot_z(R(s * f)); sub = Scene()
    asa_pena(sub, v(s * 4, 0, 0), s, 104, 108); asa_pena(sub, v(s * 4, -12, -8), s, 14, 92); sub.transform(r); base = len(sc.prims); juntar(sc, sub); q = lambda x, y, z=0: r @ v(s * x, y, z)
    [sc.pcone('ro', q(8 + i * 11, 14 + i * 13, 8), q(6 + i * 12, 30 + i * 15, 9), 4.4 - i * .5, .4) for i in range(5)]; [sc.sphere('g_r', q(14 + i * 12, 14 + i * 13, 12), 3.6 - i * .3) for i in range(5)]
def juntar(sc, sub):
    nomes = [g for g, _ in sub.groups]
    for (tp, g, sb, a, b, r, rr, m) in sub.prims:
        n, k = sub.groups[g]
        if (n, k) not in sc.groups: sc.groups.append((n, k))
        sc.prims.append((tp, sc.groups.index((n, k)), sb, a, b, r, rr, m))
if __name__ == '__main__':
    for nome, fn, A in (('asa_mare', mare, (-15, 0, 14)), ('asa_seda', seda, (-16, 0, 15)), ('asa_vazio', vazio_, (-14, 0, 13)), ('asa_rei', rei, (-13, 0, 11))):
        S = Image.new('RGBA', (960, 384))
        for i, k in enumerate((0, 1, 2, 1)):
            sc = Scene(); [fn(sc, s, A[k]) for s in (-1, 1)]; im = pinta(sc, 300, 240, 130, ss=3, brilho=1.1).convert('RGBa').resize((240, 192), Image.LANCZOS).convert('RGBA'); S.paste(im, (i * 240, 0)); S.paste(im, (i * 240, 192))
        S.quantize(255, method=Image.FASTOCTREE).save(f'{sys.argv[1]}/{nome}.png'); print(nome, os.path.getsize(f'{sys.argv[1]}/{nome}.png') // 1024)
