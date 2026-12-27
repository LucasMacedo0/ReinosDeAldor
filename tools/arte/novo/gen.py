"""modelo novo dos personagens: mesmo esqueleto e camadas do jogo, pintura com textura (mon89l)."""
import sys, os, subprocess, numpy as np, math
from PIL import Image
sys.path.insert(0, '/home/claude/repo/tools/arte/r3d')
import chars3d as C
import weapons2, newclasses as N, faces as F, base89 as B
from chars3d import v, R, rot_x, rot_y, rot_z, look_axis, TINT, FIX, TONES, CLASS_BT, VARIANT, DIRS, all_frames, pose, skeleton, add_body, add_head, add_beard
BIN = os.environ.get('MON89L', '/tmp/nv/mon89l')
B.TX['oculto'] = (99, 0)
SIN, COS = math.sin, math.cos
mt = B.mt
def hexa(c): return '#%02x%02x%02x' % tuple(int(x) for x in c[:3])
GR = lambda t, c='#a4a4a4', c2='#767676', met=0, sc=1.: mt(t, c, c2, met, sc)
PELE = mt('pele', '#eec4a4', '#cf9a7c', 0, 1.2)
def material(n, cls):
    if n in ('body', 'head', 'hands'): return PELE
    metal_chest = cls in ('guerreiro', 'guardiao')
    if n == 'chest_m': return GR('metal', '#a8a8a8', '#777777', .9)
    if n == 'chest': return GR('pano', sc=1.2)
    if n == 'legs': return GR('pano')
    if n == 'feet': return GR('couro' if 'couro' in B.TX else 'pele')
    if n == 'acc': return GR('pano', sc=1.4)
    if n == 'hat': return GR('pano')
    if n == 'hair': return GR('pelo', '#a8a8a8', '#6a6a6a', 0, 1.)
    if n == 'beard': return GR('pelo', '#a8a8a8', '#6a6a6a', 0, 1.3)
    if n == 'iris': return GR('liso', '#a0a0a0', '#808080')
    if n == 'brow': return GR('pelo', '#8a8a8a', '#565656')
    if n == 'tinta': return GR('liso', '#969696', '#808080')
    if n == 'sclera': return mt('liso', '#f6f2ee', '#d8d0d4')
    if n == 'lid': return mt('liso', '#2a1a1e', '#140c10')
    if n == 'brilho': return mt('luz', '#ffffff')
    if n == 'boca': return mt('liso', '#b05a58', '#7a3236')
    if n == 'cicatriz': return mt('liso', '#b8685c', '#8a4038')
    e = FIX.get(n) or TINT.get(n)
    if e is None: return GR('pano')
    base = hexa(e[0][3]); metal = e[1]
    if any(k in n for k in ('gem', 'glow', 'chi', 'orb', 'star', 'rn')): return mt('luz', base)
    if any(k in n for k in ('wood', 'ash')): return mt('pau', base)
    if 'bone' in n or 'horn' in n or 'page' in n: return mt('osso', base)
    if 'leather' in n or 'cover' in n: return mt('pele', base)
    if metal >= .45: return mt('metal', base, None, min(1, metal + .15))
    return mt('pano', base)

# ---------------------------------------------------------------- detalhes a mais por classe
def capa(sc, J, larg=1., compr=1., g='acc'):
    M = J['headM']; topo = J['chest'] + M @ v(0, 3.4, -3.6); pe = v(J['waist'][0], 5.5 + (1 - compr) * 9, J['waist'][2] - 7.0)
    for i in range(7):
        x = (i - 3) / 3
        a = topo + M @ v(x * 4.6 * larg, -abs(x) * .6, -abs(x) * -.4); b = pe + M @ v(x * 8.0 * larg, abs(x) * 1.2, abs(x) * 2.0 - (i % 2) * .8)
        sc.cone(g, a, b, 1.5, 2.0 * larg, k=1.6)
def joelheiras(sc, J, g, trim='d_gold'):
    M = J['headM']
    for s in 'RL':
        K = J['knee' + s]; sc.ell(g, K + M @ v(0, 0, 1.7), (2.0, 2.2, 1.3), M=M, k=.3); sc.sphere(trim, K + M @ v(0, 0, 2.9), .65, k=.1)
def ombro(sc, J, g, r, trim='d_gold', camadas=2):
    M = J['headM']
    for k in 'RL':
        s = -1 if k == 'R' else 1; S = J['sh' + k] + M @ v(s * .6, 1.3, 0)
        for i in range(camadas):
            c = S + M @ v(s * i * 1.0, -i * 1.5, 0); sc.ell(g, c, (r - i * .5, r * .55, r - i * .4), M=M @ rot_z(R(-s * (16 + i * 16))), k=.25)
            sc.torus(trim, c + M @ v(s * .25, -.5, 0), r - .5 - i * .5, .34, M=M @ rot_z(R(-s * (16 + i * 16))), k=.05)
def manoplas(sc, J, g, ex=1.0, trim='d_gold'):
    for s in 'RL':
        f = J['fdir' + s]; W = J['wr' + s]; sc.cone(g, W - f * 2.6, W - f * .2, 1.6 + ex, 2.1 + ex, k=.4); sc.torus(trim, W - f * 2.4, 1.7 + ex, .36, M=look_axis(f), k=.05)
def extras(sc, J, cls):
    M = J['headM']; Fp = lambda x, y, z: J['chest'] + M @ v(x, y, z); W = J['waist']
    if cls == 'guerreiro':
        capa(sc, J, 1.0, .95); ombro(sc, J, 'chest_m', 3.9); manoplas(sc, J, 'chest_m', .7); joelheiras(sc, J, 'chest_m')
        sc.torus('d_gold', Fp(0, -.4, 4.7), 1.9, .42, M=M @ rot_x(R(90))); sc.sphere('d_gem_b', Fp(0, -.4, 4.9), 1.15)
        for s in (-1, 1): sc.cone('d_gold', Fp(s * 4.6, 2.8, 3.2), Fp(s * .8, -3.4, 4.6), .42, .42, k=.1)
    elif cls == 'guardiao':
        ombro(sc, J, 'chest_m', 5.0, camadas=3); manoplas(sc, J, 'chest_m', 1.1); joelheiras(sc, J, 'chest_m')
        sc.torus('d_gold', Fp(0, -.2, 5.5), 2.2, .5, M=M @ rot_x(R(90))); sc.sphere('d_gem_y', Fp(0, -.2, 5.6), 1.2)
    elif cls == 'mago':
        capa(sc, J, .95, 1.0); ombro(sc, J, 'acc', 3.6, camadas=2)
        sc.torus('d_gold', Fp(0, 2.2, 4.9), 1.6, .35, M=M @ rot_x(R(90))); sc.sphere('d_gem_b', Fp(0, 2.2, 5.2), 1.0)
        for i in range(9):
            a = -1.4 + i * .35; sc.sphere('d_gold', v(W[0] + SIN(a) * 8.9, 3.6 + (i % 2) * 1.1, W[2] + COS(a) * 8.9), .62, k=.05)
    elif cls == 'arqueira':
        capa(sc, J, .72, .8); ombro(sc, J, 'acc', 3.2, camadas=1); joelheiras(sc, J, 'feet')
        sc.torus('d_gold', Fp(0, .4, 4.6), 1.1, .3, M=M @ rot_x(R(90))); sc.sphere('d_gem_b', Fp(0, .4, 4.9), .7)
        for i in range(10):
            a = i / 10 * 6.283; p = J['pelvis'] + M @ v(SIN(a) * 6.2, -1.6, COS(a) * 4.6); sc.cone('chest', p, p + v(SIN(a) * 1.0, -3.0, COS(a) * .8), 1.6, .5, k=.8)
    elif cls == 'sacerdotisa':
        capa(sc, J, .95, 1.0); ombro(sc, J, 'acc', 3.4, camadas=2)
        for i in range(11):
            a = -1.5 + i * .3; sc.sphere('d_gold', v(W[0] + SIN(a) * 9.8, 3.4 + (i % 2) * .8, W[2] + COS(a) * 9.8), .55, k=.05)
        for s in (-1, 1): sc.cone('d_gold', Fp(s * 2.6, 2.0, 4.4), J['waist'] + M @ v(s * 1.6, -9, 7.6), .42, .42, k=.1)
    elif cls == 'necromante':
        capa(sc, J, 1.05, 1.05); ombro(sc, J, 'acc', 3.7, 'd_silver', 2)
        for k in 'RL':
            s = -1 if k == 'R' else 1
            for i in range(3):
                b = J['sh' + k] + M @ v(s * (1.0 + i * 1.3), 3.0 - i * .7, -1 + i * .4); sc.cone('d_bone', b, b + M @ v(s * (1.2 + i * .6), 3.6 - i * .7, -1.2), .75, .1, k=.1)
        for i in range(5):
            a = -.9 + i * .45; sc.sphere('d_bone', W + M @ v(SIN(a) * 5.8, -1.6 - COS(a) * .8, COS(a) * 4.8), .8, k=.1)
    elif cls == 'monge':
        manoplas(sc, J, 'acc', .7)
        for i in range(14):
            a = i / 14 * 6.283; sc.sphere('d_wood', J['neck'] + M @ v(SIN(a) * 5.0, -2.8 - COS(a) * 2.6, COS(a) * 3.8 + 1), .95, k=.05)
        joelheiras(sc, J, 'feet')
    else:
        capa(sc, J, .85, 1.0); ombro(sc, J, 'acc', 3.4, camadas=1)
        sc.torus('d_gold', Fp(0, -.6, 5.0), 1.6, .36, M=M @ rot_x(R(90))); sc.sphere('d_gem_p', Fp(0, -.6, 5.2), 1.05)
def roupa(cls):
    base = N.clothes if cls in N.CL else C.add_clothes
    def f(sc, J): base(sc, J, cls); extras(sc, J, cls)
    return f

# ---------------------------------------------------------------- rosto
def olhos(sc, J, estilo):
    Hc, M, r = J['head'], J['headM'], J['D']['hr']; fem = J['fem']
    def sup(x, y, fora=0.):   # ponto na frente da cabeça
        z = r * .94 * math.sqrt(max(.05, 1 - (x / r) ** 2 - (y / (r * .96)) ** 2)); return Hc + M @ v(x, y, z + fora)
    for s in (-1, 1):
        x, y = s * 3.0, -1.0
        al = {'normal': 1.55, 'grandes': 1.95, 'finos': .85, 'sonolentos': 1.15}[estilo]; la = {'normal': 1.6, 'grandes': 1.85, 'finos': 1.75, 'sonolentos': 1.65}[estilo]
        Q = M @ rot_y(R(s * 18))
        sc.ell('sclera', sup(x, y, -.35), (la, al, .75), M=Q, k=0)
        ri = min(al * .8, 1.25)
        sc.ell('iris', sup(x * .96, y - .15, .22), (ri * .86, ri, .45), M=Q, k=0)
        sc.sphere('lid', sup(x * .96, y - .15, .55), ri * .42, k=0)
        sc.sphere('brilho', sup(x * .96 - .45, y + al * .3, .85), .34, k=0)
        teto = al + (.1 if estilo != 'sonolentos' else -.55)
        pts = [sup(x + dx * la, y + teto - dx * dx * .55, .5) for dx in (-1.05, -.5, 0, .5, 1.05)]
        for a, b in zip(pts, pts[1:]): sc.cone('lid', a, b, .34 if not fem else .42, .34 if not fem else .42, k=0)
        if fem: sc.cone('lid', sup(x + s * la * 1.0, y + teto - .55, .5), sup(x + s * (la + .9), y + teto + .25, .3), .34, .12, k=0)
    g = 'boca'
    pts = [sup(dx, -4.3 + dx * dx * .12, .25) for dx in (-1.4, -.7, 0, .7, 1.4)]
    for a, b in zip(pts, pts[1:]): sc.cone(g, a, b, .42 if fem else .3, .42 if fem else .3, k=0)
def sobrancelhas(sc, J):
    Hc, M, r = J['head'], J['headM'], J['D']['hr']
    def sup(x, y): return Hc + M @ v(x, y, r * .94 * math.sqrt(max(.05, 1 - (x / r) ** 2 - (y / (r * .96)) ** 2)) + .25)
    for s in (-1, 1): sc.cone('brow', sup(s * 1.5, 1.35), sup(s * 3.0, 1.85), .48 if not J['fem'] else .34, .5 if not J['fem'] else .36, k=0); sc.cone('brow', sup(s * 3.0, 1.85), sup(s * 4.5, 1.3), .5 if not J['fem'] else .36, .2, k=0)
LINHAS = {
    'cicatriz_olho': [((3.4, 2.0), (2.6, -3.6))], 'cicatriz_bochecha': [((-5.0, -2.2), (-2.0, -4.2))], 'cicatriz_x': [((2.6, -2.4), (4.6, -4.2)), ((4.6, -2.4), (2.6, -4.2))],
    'tatu_tribal': [((2.0, -3.0), (5.0, -2.6)), ((-2.0, -3.0), (-5.0, -2.6)), ((3.0, -4.0), (4.6, -3.8)), ((-3.0, -4.0), (-4.6, -3.8))],
    'tatu_lua': [((3.0, -2.8), (3.8, -4.0)), ((3.8, -4.0), (5.0, -3.6))], 'tatu_lagrima': [((-3.4, -3.0), (-3.4, -4.0))],
    'pintura_guerra': [((1.6, -3.0), (5.4, -2.8)), ((-1.6, -3.0), (-5.4, -2.8)), ((1.8, -4.2), (5.0, -3.9)), ((-1.8, -4.2), (-5.0, -3.9))],
}
def marca(sc, J, nome):
    g = 'cicatriz' if nome.startswith('cicatriz') else 'tinta'
    for a, b in LINHAS[nome]:
        pts = [F.surf(J, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for t in np.linspace(0, 1, 6)]
        for p, q in zip(pts, pts[1:]): sc.cone(g, p, q, .42, .42, k=0)

# ---------------------------------------------------------------- render
class Pintor:
    def __init__(s): s.p = subprocess.Popen([BIN], stdin=subprocess.PIPE, stdout=subprocess.PIPE, env={**os.environ, 'OMP_NUM_THREADS': '1'})
    def render(s, builders, J, yaw, hurt, camadas, cls=None):
        """camadas: {nome: função(grupo)->bool} → {nome: rgba 128×128}"""
        sc = C.Scene()
        for b in builders: b(sc, J)
        C.place(sc, yaw, hurt)
        nomes = [n for n, _ in sc.groups]
        quer = [any(f(n) for f in camadas.values()) for n in nomes]
        class D: pass
        d = D(); d.glow = .55; d.mats = {}
        for n, q in zip(nomes, quer):
            m = material(n.split('~')[0], cls); d.mats[n.split('~')[0]] = m if q else mt('oculto', '#000000')
        s.p.stdin.write(B.Mon.texto(d, sc, 128, 4.0, 32.0, 60.0).encode()); s.p.stdin.flush()
        im = np.frombuffer(s.p.stdout.read(128 * 128 * 4), np.uint8).reshape(128, 128, 4); gid = np.frombuffer(s.p.stdout.read(128 * 128), np.uint8).reshape(128, 128)
        out = {}
        for nome, f in camadas.items():
            ids = [i for i, n in enumerate(nomes) if f(n)]
            q = im.copy(); q[~np.isin(gid, ids)] = 0; out[nome] = q
        return out
def eh(*g): return lambda n: n in g
PELES = ('body', 'head', 'hands')
def tom(a, t):
    k = np.array(TONES[t], float) / np.array(TONES['light'], float); q = a.copy(); q[..., :3] = np.clip(a[..., :3] * k, 0, 255); return q
def cabelos(bt): return F.ALL_HAIRS
PARTES = (('legs', eh('legs')), ('feet', eh('feet')), ('chest', eh('chest', 'chest_m')), ('acc', eh('acc')), ('det', lambda n: n.startswith('d_')))
def quadro(fr, so=None, P_=None):
    """todas as camadas de um quadro → {nome: 128×128}"""
    anim, d, f, row, col, hurt = fr; yaw = DIRS[d]; p = P_ or PINTOR; o = {}
    corpo = [add_body, add_head]
    for bt in ('male', 'female'):
        for var in ('hold', 'shield', 'std'):
            J = skeleton(pose(anim, f, bt, var), bt); suf = '' if var == C.DEFV[bt] else '_' + var
            q = p.render(corpo, J, yaw, hurt, {'body': eh('body'), 'head': eh('head', 'hands')})
            for t in TONES:
                o[f'{bt}_body_{t}{suf}'] = tom(q['body'], t); o[f'{bt}_head_{t}{suf}'] = tom(q['head'], t)
        J = skeleton(pose(anim, f, bt), bt)
        for st in F.EYES:
            q = p.render(corpo + [lambda sc, J, st=st: olhos(sc, J, st)], J, yaw, hurt, {'e': eh('sclera', 'lid', 'brilho', 'boca'), 'i': eh('iris')})
            o[f'{bt}_eyes_{st}'] = q['e']; o[f'{bt}_iris_{st}'] = q['i']
            if st == 'normal':
                o[f'{bt}_eyes'] = p.render(corpo + [lambda sc, J: olhos(sc, J, 'normal')], J, yaw, hurt, {'e': eh('sclera', 'lid', 'brilho', 'boca', 'iris')})['e']
        o[f'{bt}_brows'] = p.render(corpo + [sobrancelhas], J, yaw, hurt, {'x': eh('brow')})['x']
        for m in F.MARKS:
            o[f'{bt}_{m}'] = p.render(corpo + [lambda sc, J, m=m: marca(sc, J, m)], J, yaw, hurt, {'x': eh('cicatriz', 'tinta')})['x']
        for h in F.ALL_HAIRS:
            o[f'{bt}_hair_{h}'] = p.render(corpo + [lambda sc, J, h=h: F.add_hair2(sc, J, h)], J, yaw, hurt, {'x': eh('hair')})['x']
    J = skeleton(pose(anim, f, 'male'), 'male')
    o['male_beard'] = p.render(corpo + [add_beard], J, yaw, hurt, {'x': eh('beard')})['x']
    for cls, bt0 in CLASS_BT.items():
        for bt in ('male', 'female'):
            pre = cls if bt == bt0 else f'{cls}_{bt}'
            J = skeleton(pose(anim, f, bt, VARIANT[cls]), bt)
            q = p.render(corpo + [roupa(cls)], J, yaw, hurt, dict(PARTES), cls)
            for k in q: o[f'{pre}_{k}'] = q[k]
            q = p.render(corpo + [roupa(cls), lambda sc, J: C.add_hat(sc, J, cls), lambda sc, J: C.add_weapon(sc, J, cls)], J, yaw, hurt,
                         {'hat': eh('hat'), 'hatfix': lambda n: n.startswith('h_'), 'arma': lambda n: n.startswith('w_')}, cls)
            for k in q: o[f'{pre}_{k}'] = q[k]
    for cls in N.CL:
        for bt in ('male', 'female'):
            J = skeleton(pose(anim, f, bt, 'std'), bt); pre = f'{cls}_{bt}'
            q = p.render(corpo + [roupa(cls)], J, yaw, hurt, dict(PARTES), cls)
            for k in q: o[f'{pre}_{k}'] = q[k]
            q = p.render(corpo + [roupa(cls), lambda sc, J: N.hat(sc, J, cls), lambda sc, J: N.weapon(sc, J, cls)], J, yaw, hurt,
                         {'hatfix': lambda n: n.startswith('h_'), 'arma': lambda n: n.startswith('w_')}, cls)
            for k in q: o[f'{pre}_{k}'] = q[k]
    return o
PINTOR = None
