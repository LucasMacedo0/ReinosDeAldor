"""Monstros em alta definição (v89): esqueleto de movimento, peças e materiais. Os modelos ficam em monstros89.py.
Folha m3: 9 colunas. Linhas 0-3 andar (cima, esquerda, baixo, direita): col 0 parado + 8 passos; 4-7 ataque (7); 8 morte (6). Tudo em 2x."""
import math, sys, os, io, subprocess, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mon3d as M3
from mon3d import v, nrm, R, hexc, hskel, qskel, HUM
from core import Scene, rot_x, rot_y, rot_z, look_axis, I3
WALK, ATK, DIE, Z, COLS = 8, 7, 6, 2, 9
sin, cos = math.sin, math.cos
def ip(a, x): i = min(len(a) - 2, max(0, int(x))); t = x - i; t = t * t * (3 - 2 * t); return a[i] + (a[i + 1] - a[i]) * t
def hpose(anim, f, style):
    P = dict(armR=(12, 6, 24), armL=(12, 6, 24), legR=(-3, 4), legL=(5, 6), bob=0, twist=0, lean=4, t=0., anim=anim, f=f)
    if style == 'curvo': P.update(armR=(16, 22, 34), armL=(16, 22, 34), lean=12, legR=(-6, 14), legL=(12, 20))
    if anim == 'walk' and f > 0:
        ph = (f - 1) / WALK * 2 * math.pi; s, c = sin(ph), cos(ph); a0 = 16 if style == 'curvo' else 0
        P['legL'] = (30 * s, 38 * max(0, -c) + 8); P['legR'] = (-30 * s, 38 * max(0, c) + 8); P['armL'] = (12, a0 - 28 * s, 28); P['armR'] = (12, a0 + 18 * s, 28)
        P['bob'] = 1.1 * abs(c) - .5; P['t'] = ph; P['twist'] = 7 * s; P['lean'] += 3; P['f'] = (f - 1) * 6 / WALK + 1
    if anim == 'atk':
        x = f / (ATK - 1) * 4; P['f'] = x; P['t'] = x / 4
        if style in ('slash', 'curvo'):
            P['armR'] = (ip([10, 26, 30, 4, 12], x), ip([30, 150, 178, 62, 20], x), ip([40, 70, 40, 2, 20], x)); P['armL'] = (16, ip([10, -16, -26, 34, 18], x), 34); P['twist'] = ip([0, -26, -34, 30, 6], x); P['lean'] += ip([0, -7, -8, 12, 2], x); P['legL'] = (ip([6, 14, 16, 26, 10], x), 10); P['legR'] = (ip([-4, -12, -14, -22, -8], x), 10)
        elif style == 'claw': k = ip([0, .6, 1, .35, .1], x); P['armR'] = (24, 24 + 120 * k, 50 - 36 * k); P['armL'] = (24, 24 + 110 * k, 50 - 36 * k); P['lean'] += ip([0, -8, -8, 18, 6], x); P['legL'] = (18, 12); P['legR'] = (-16, 12)
        elif style == 'cast': k = ip([0, .6, 1, 1, .3], x); P['armR'] = (16 + 16 * k, 20 + 110 * k, 30 * (1 - k) + 10); P['armL'] = (16 + 18 * k, 20 + 118 * k, 30 * (1 - k) + 10); P['lean'] -= 6 * k; P['bob'] = 1.4 * k
        else: k = ip([40, 140, 178, 54, 30], x); o = ip([4, -34, -42, -42, -10], x); P['armR'] = (o, k, 22); P['armL'] = (o, k, 22); P['lean'] += ip([0, -9, -14, 18, 8], x); P['legL'] = (18, 14); P['legR'] = (-14, 12)
    if anim == 'die': P['t'] = f / (DIE - 1); P['armR'] = (30, 40 * P['t'], 30); P['armL'] = (36, 60 * P['t'], 30); P['lean'] = -8 * P['t']
    return P
def qpose(anim, f):
    P = dict(anim=anim, f=f, ph=0., lunge=0., head=0., tail=.12, t=0., bob=0., rear=0.)
    if anim == 'walk' and f > 0: P['ph'] = (f - 1) / WALK * 2 * math.pi; P['tail'] = sin(P['ph']) * .4; P['bob'] = abs(cos(P['ph'])) * .9
    if anim == 'atk': x = f / (ATK - 1) * 4; k = ip([0, .5, 1, .7, .1], x); P.update(lunge=k, head=k, rear=ip([0, .7, .35, 0, 0], x), t=x / 4, f=x)
    if anim == 'die': P['t'] = f / (DIE - 1)
    return P
# tipos: 0 lisa 1 pelo 2 escama 3 pedra 4 metal 5 pano 6 osso 7 madeira 8 gelo 9 luz 10 pena 11 membrana 12 pele
TX = dict(liso=(0, .5), pelo=(1, 1.5), escama=(2, 1.3), pedra=(3, 1.5), metal=(4, .7), pano=(5, 1.4), osso=(6, .8), pau=(7, 1.), gelo=(8, .8), luz=(9, 0), pena=(10, .8), mem=(11, .8), couro=(13, .5), pele=(12, .9))
def rgb(h): return [((int(h[i:i + 2], 16)) / 255) ** 1.35 for i in (1, 3, 5)]
def esc(h, k): c = [int(h[i:i + 2], 16) for i in (1, 3, 5)]; return '#%02x%02x%02x' % tuple(int(max(0, min(255, x * k if k <= 1 else 255 - (255 - x) / k))) for x in c)
def mt(t, c, c2=None, met=0, sc=1.): return (t, c, c2 or esc(c, .5), met, sc)
MAT = dict(aco=mt('metal', '#aeb8c8', '#6c7484', 1), ferro=mt('metal', '#666c7a', '#3c3a44', .9), ouro=mt('metal', '#f2bc3a', '#a86c1c', 1), cobre=mt('metal', '#b8763c', '#5a5440', .9), fer=mt('metal', '#8a5a3c', '#54342a', .6), pau=mt('pau', '#7a5230', '#4a2e1a'),
  couro=mt('pele', '#6a4428', '#3c2616'), osso=mt('osso', '#e8dcc0', '#a08a64'), dente=mt('osso', '#fff6e0', '#d8c8a0'), chifre=mt('osso', '#d8c49c', '#6a5038'), chn=mt('osso', '#3c302e', '#1c1618'), garra=mt('osso', '#2c2428', '#15101a'), preto=mt('liso', '#140e14', '#080608'), boca=mt('liso', '#6a1420', '#2a060c'),
  lingua=mt('liso', '#d84a5a', '#a02a3a'), g_o=mt('luz', '#ffb020'), g_f=mt('luz', '#ff7a1a'), g_a=mt('luz', '#ffd050'), g_v=mt('luz', '#ff2a22'), g_g=mt('luz', '#5ad8ff'), g_r=mt('luz', '#b45aff'), g_e=mt('luz', '#7aff4a'), corda=mt('pau', '#a88a58', '#6a5434'))
BIN = os.environ.get('MON89', '/home/claude/m89/mon89')
class Mon:
    def __init__(s, name, kind, build, mats, ns=1., ext=(32, 58), style='slash', dims=None, quad=None, fly=0, glow=1., pe=4):
        s.name, s.kind, s.build, s.ns, s.ext, s.style, s.dims, s.quad, s.fly, s.glow, s.pe = name, kind, build, ns, ext, style, dims or dict(HUM), quad, fly, glow, pe; s.mats = {**MAT, **mats}; s.Z = {'dragao': 1.3, 'balrog': 1.4}.get(name, 1.6 if ns >= 1.45 else Z)
    def fw(s): E, H = s.ext[0], s.ext[1] + s.pe - 4; return int(math.ceil(max(2 * E, H + 6) * s.ns / 2) * 2)
    def lado_px(s): return int(round(s.fw() * s.Z / 2) * 2)
    def cena(s, anim, f, d):
        if s.kind == 'hum': J = hskel(hpose(anim, f, s.style), s.dims)
        elif s.kind == 'quad': J = qskel(qpose(anim, f), s.quad)
        else: x = f / (ATK - 1) * 4; J = {'P': dict(anim=anim, f=(f / WALK * 6 if anim == 'walk' else x if anim == 'atk' else 0), t=(f / WALK if anim == 'walk' else f / (ATK - 1) if anim == 'atk' else f / (DIE - 1)), ph=(f / WALK * 2 * math.pi if anim == 'walk' else 0))}
        sc = Scene(); s.build(sc, J)
        if anim == 'die':
            t = f / (DIE - 1); H = s.ext[1]
            if s.kind == 'quad': th = R(90 * min(1, t * 1.25) ** 1.4); sc.transform(rot_z(-th), t=v(-H * .3 * sin(th), 0, 0), pivot=v(6, 0, 0))
            elif s.kind == 'float': sc.scale(max(.12, 1 - t * .85)); sc.transform(rot_z(-R(80 * t)))
            else: th = R(90 * t ** 1.6); sc.transform(rot_z(-th), t=v(-H * .46 * sin(th), 0, 0), pivot=v(2, 0, 0))
        sc.transform(rot_y(R({'up': 180, 'down': 0, 'right': 90}[d]))); s.fly and sc.transform(I3, t=v(0, s.fly * (1 - f / (DIE - 1) if anim == 'die' else 1), 0)); return sc
    def texto(s, sc, W, S, OX, OY):
        L = [f'{W} {W} {S} {OX} {OY} 30 {s.glow}', str(len(sc.groups))]
        for n, k in sc.groups: t, c, c2, me, es = s.mats[n.split('~')[0]]; c2 = c if n.endswith('~i') else c2; tx, bp = TX[t]; L.append(' '.join(f'{x:.4f}' for x in [k, *rgb(c), *rgb(c2), me]) + f' {tx} {es} {bp}')
        L.append(str(len(sc.prims)))
        for (tp, g, sb, a, b, r, rr, m) in sc.prims: L.append(f'{tp} {g} {sb} ' + ' '.join(f'{x:.4f}' for x in (*a, *b, *r, rr, *m)))
        return '\n'.join(L) + '\n'
    def quadros(s, lista):
        W = s.lado_px(); u = s.Z * s.ns; S = 2 * u; p = subprocess.Popen([BIN], stdin=subprocess.PIPE, stdout=subprocess.PIPE); out = []
        for a, f, d in lista: p.stdin.write(s.texto(s.cena(a, f, d), W, S, W / (2 * u), (W - s.pe * u) / u).encode()); p.stdin.flush(); out.append(np.frombuffer(p.stdout.read(W * W * 4), np.uint8).reshape(W, W, 4))
        p.stdin.close(); p.wait(); return out
MONS = {}
def mon(name, kind, mats, **kw):
    def deco(fn): MONS[name] = Mon(name, kind, fn, mats, **kw); return fn
    return deco
def dm(alt=1., cab=6.8, corpo=1., larg=1., **kw):
    d = dict(hip=14.6 * alt, hipw=3.1 * larg, thigh=6.9 * alt, shin=6.4 * alt, sh_y=28 * alt, shw=7 * larg, uarm=6.4 * alt, farm=6 * alt, head_y=36.6 * alt, hr=cab, waist=19.6 * alt, chest=24.4 * alt, limb=corpo, torso=(7 * larg, 4.8 * alt, 4 * larg), neck=1.); d.update(kw); return d
# ---------------------------------------------------------------- peças
def curva(sc, g, pts, r0, r1, n=14, k=.8, meio=None):
    P = [np.asarray(p, float) for p in pts]; P = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]; Q = []
    for i in range(1, len(P) - 2):
        for t in np.linspace(0, 1, max(2, n // (len(P) - 3)), endpoint=False): a, b, c, d = P[i - 1:i + 3]; Q.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    Q.append(P[-2]); m = len(Q) - 1; r = lambda q: (r0 + (r1 - r0) * q) if meio is None else (r0 * (1 - q) ** 2 + 2 * meio * q * (1 - q) + r1 * q * q)
    for i in range(m): sc.cone(g, Q[i], Q[i + 1], r(i / m), r((i + 1) / m), k=k)
    return Q
def cab(J): H, M = J['head'], J['M']; return lambda x, y, z: H + M @ v(x, y, z)
def tro(J, o='chest'): C, M = J[o], J['M']; return lambda x, y, z: C + M @ v(x, y, z)
S2 = (-1, 1)
def lado(k): return -1 if k == 'R' else 1
def corpo(sc, J, g, t=1., mao=None, pe=None, garra='garra', mus=1., barriga=0., dedos=1):
    D, M = J['D'], J['M']; t *= D['limb']; tw, th, td = D['torso']; C, Wt = tro(J), tro(J, 'waist'); mao = mao or g; pe = pe or g
    for x in (g, g + '~b', g + '~p'): sc.group(x, 1.1)
    sc.ell(g, J['pelvis'], (D['hipw'] + 2.3 * t, 2.7 * t, 3.2 * t)); sc.ell(g, J['waist'], (tw * (.7 + barriga * .3), 3.6 * t, td * (.9 + barriga)), M=M); sc.ell(g, C(0, .4, -.4), (tw * .94, th, td * .95), M=M)
    if mus:
        for s in S2:
            sc.ell(g, C(s * tw * .42, th * .22, td * .55), (tw * .46, th * .5, td * .5), M=M @ rot_z(R(s * 10))); sc.ell(g, C(s * tw * .74, -th * .3, -.2), (tw * .3, th * .8, td * .7), M=M @ rot_z(R(-s * 14)))
            sc.cone(g, J['neck'] - M @ v(0, .6, .6), (J['shR'] if s < 0 else J['shL']) + M @ v(0, .8, -.6), 2.3 * t, 1.9 * t)
            if barriga < .3: [sc.ell(g, Wt(s * tw * .2, 2.4 - i * 2.4, td * .84), (tw * .2, 1.15, 1.), M=M) for i in range(3)]
    sc.cone(g, J['neck'] - v(0, 2.6, 0), J['neck'] + (J['head'] - J['neck']) * .5, 2.2 * t * D['neck'], 1.9 * t * D['neck'])
    for k in 'RL':
        s = lado(k); a, b, c, h = J['sh' + k], J['el' + k], J['wr' + k], J['hand' + k]; A = g + '~b'
        sc.sphere(A, a + v(0, .2, 0), 2.75 * t); sc.cone(A, a, b, 2.2 * t, 1.6 * t); sc.ell(A, a * .5 + b * .5 + J['fwd'] * .5 * t, (2.1 * t, np.linalg.norm(b - a) * .42, 2.2 * t), M=look_axis(b - a)); sc.cone(A, b, c, 1.75 * t, 1.25 * t); sc.ell(A, b * .68 + c * .32, (2. * t, np.linalg.norm(c - b) * .4, 2. * t), M=look_axis(c - b))
        f = J['fdir' + k]; X = nrm(np.cross(f, v(0, 0, 1)) if abs(f[2]) < .9 else v(1, 0, 0)); sc.sphere(mao + '~b', h, 1.75 * t)
        if dedos:
            for i in (-1, 0, 1): q = h + X * i * 1.25 * t + f * 1. * t; p = q + f * 1.7 * t + J['fwd'] * .7 * t; sc.cone(mao + '~b', q, p, .72 * t, .55 * t); garra and sc.pcone(garra, p, p + f * 1.7 * t + J['fwd'] * .5 * t, .55 * t, .08)
        a, b, c = J['hip' + k], J['knee' + k], J['ank' + k]; A = g + '~p'
        sc.cone(A, a, b, 2.9 * t, 1.9 * t); sc.ell(A, a * .55 + b * .45 + v(0, 0, .4), (2.6 * t, np.linalg.norm(b - a) * .5, 2.7 * t), M=look_axis(b - a)); sc.sphere(A, b + v(0, 0, .3), 1.9 * t); sc.cone(A, b, c, 1.9 * t, 1.25 * t); sc.ell(A, b * .62 + c * .38 - v(0, 0, .6), (1.75 * t, np.linalg.norm(c - b) * .4, 2. * t), M=look_axis(c - b))
        sc.ell(pe + '~p', c + v(0, -.6, 1.3 * t), (1.75 * t, 1.25 * t, 2.7 * t)); garra and [sc.pcone(garra, c + v(i * 1.05 * t, -.8, 3.4 * t), c + v(i * 1.3 * t, -1.2, 5. * t), .6 * t, .1) for i in (-1, 0, 1)]
def olhos(sc, J, x, y, z, r=.9, g='g_v', a=18, fundo='preto'):
    P = cab(J); M = J['M']
    for s in S2: fundo and sc.ell(fundo, P(s * x, y, z - .3), (r * 1.7, r * 1.25, r * .9), M=M @ rot_z(R(s * a))); sc.ell(g, P(s * x, y - .1, z + .25), (r * 1.15, r * .62, r * .8), M=M @ rot_z(R(s * a)))
def testa(sc, J, g, x, y, z, w=1.2, L=3.): P = cab(J); [sc.cone(g, P(s * x * .25, y - .5, z + .5), P(s * (x + L * .5), y + L * .38, z - 1.2), w, w * .7) for s in S2]
def dentes(sc, J, g, w, y, z, n=5, L=1.4, up=0, r=.45):
    P = cab(J)
    for i in range(n): x = (i / (n - 1) - .5) * 2; q = P(x * w, y, z - abs(x) ** 2 * w * .7); sc.pcone(g, q, q + J['M'] @ v(0, (L if up else -L) * (1.35 if i in (0, n - 1) else 1), .1), r, .05)
def focinho(sc, J, g, r=6.4, L=6., ab=1.2, orelha=None, og=None, nariz='preto', larg=1., og2=None, pres=1):
    P = cab(J); M = J['M']; sc.group(g + '~c', 1.3); q = g + '~c'
    sc.ell(q, P(0, .3, -.4), (r * .92 * larg, r * .84, r * .94), M=M); sc.cone(q, P(0, -.6, r * .4), P(0, -1.8, r * .5 + L), r * .56 * larg, r * .3 * larg); [sc.ell(q, P(s * r * .5, -1.8, r * .35), (r * .34, r * .42, r * .5), M=M) for s in S2]
    sc.cone('boca', P(0, -3., r * .3), P(0, -3.3 - ab * .4, r * .42 + L * .86), r * .4 * larg, r * .2 * larg); sc.cone(q, P(0, -3.8, r * .2), P(0, -4. - ab, r * .4 + L * .78), r * .42 * larg, r * .2 * larg)
    sc.ell(nariz, P(0, -1.1, r * .5 + L + r * .2), (r * .2 * larg + .3, r * .15 + .2, r * .16), M=M)
    for s in S2:
        for i in range(3): z = r * .5 + L * (.95 - i * .3); x = s * r * (.2 + .09 * i) * larg; sc.pcone('dente', P(x, -2.8, z), P(x * 1.05, -4.4 - (1. * pres if i == 0 else 0), z + .1), .55, .06); i < 2 and sc.pcone('dente', P(x * .9, -3.6 - ab * .8, z - .7), P(x * .9, -2.3 - ab * .4, z - .6), .45, .06)
        if orelha: h, ab_, w = orelha; b, t = P(s * r * .58, r * .5, -r * .15), P(s * r * (.6 + ab_), r * .5 + h, -r * .25); sc.cone(og or q, b, t, w, .25); sc.cone(og2 or 'boca', b + M @ v(0, .4, w * .55), t * .8 + b * .2 + M @ v(0, 0, .5), w * .55, .15)
def chifres(sc, J, g, x, y, L, r=1.6, tipo='cima', z=-1., n=12):
    P = cab(J); F = dict(cima=[(0, 0, 0), (.35, .35, 0), (.42, .8, .1), (.2, 1.2, .3)], touro=[(0, 0, 0), (.6, .1, .05), (.95, .45, .2), (.8, .95, .35)], tras=[(0, 0, 0), (.25, .45, -.35), (.35, .6, -.9), (.4, .4, -1.3)], bode=[(0, 0, 0), (.3, .7, -.3), (.55, 1.3, -.4), (.95, 1.75, -.2)], carneiro=[(0, 0, 0), (.45, .35, -.5), (.75, -.1, -.75), (.75, -.5, -.1), (.95, -.35, .5)])[tipo]
    for s in S2: Q = curva(sc, g, [P(s * (x + a * L), y + b * L, z + c * L) for a, b, c in F], r, .15, n, .3); [sc.torus(g, Q[i], r * (1 - i / len(Q)) * .98 + .12, .22, M=look_axis(Q[i + 1] - Q[i])) for i in range(1, len(Q) // 2, 1)]
def juba(sc, J, g, n=13, r=6., L=5., y=0., g2=None, cam=2):
    C = J['neck'] + v(0, y, 0); M = J['M']
    for q in range(cam):
        for i in range(n): a = (i + q * .5) / n * 6.283; d = M @ v(sin(a), 0, cos(a) * .86); b = C + d * r * (.45 + .2 * q) + v(0, -q * 1.6, 0); sc.pcone(g if (i + q) % 2 or not g2 else g2, b, b + d * L * .55 + v(0, -L * (.8 + .25 * sin(i * 2.4)), 0), L * .34, .15)
def rabo(sc, J, g, L=14, r=1.6, sw=0., cur=0., tuf=None, o=None, d=(0, -.35, -1), fim=.2, n=14, r1=.25):
    b = J['pelvis'] + J['M'] @ v(0, .4, -2.6) if o is None else o; d = nrm(v(*d)); return curva(sc, g, [b, b + d * L * .35, b + d * L * .68 + v(sw * L * .3, cur * L * .25, 0), b + d * L * .92 + v(sw * L * .6, cur * L * .7, 0)], r, r1, n, .4)
def espi(sc, g, p, d, L, r): sc.pcone(g, p, p + nrm(np.asarray(d, float)) * L, r, .08)
def ombreira(sc, J, k, g, trim=None, r=4., esp=None, n=3, L=5., cam=3, luz=None):
    s = lado(k); o = J['sh' + k]; M = J['M']; W = M @ rot_z(R(-s * 22))
    for i in range(cam): sc.ell(g if i % 2 == 0 or not trim else g, o + M @ v(s * (.4 + i * .9), 1.5 - i * 1.5, 0), (r * (1.05 - i * .1), r * .62, r * (1.05 - i * .1)), M=W); trim and sc.torus(trim, o + M @ v(s * (.4 + i * .9), 1.0 - i * 1.5, 0), r * (1.02 - i * .1), .42, M=W)
    if esp: [espi(sc, esp, o + M @ v(s * (i * 1.5 - .4), 2.6 - i * 1., (i % 2) * 1.2 - .6), M @ v(s * (.35 + i * .5), 1 - i * .28, -.12), L * (1 - i * .14), r * .3) for i in range(n)]
    luz and sc.sphere(luz, o + M @ v(s * .8, 1.6, r * .92), r * .26)
def peitoral(sc, J, g, trim=None, luz=None, f=1.):
    C, M = tro(J), J['M']; tw, th, td = J['D']['torso']; sc.group(g, .7); sc.ell(g, C(0, .2, .1), (tw * 1.05 * f, th * 1.06, td * 1.18), M=M); [sc.ell(g, C(s * tw * .42, th * .24, td * .66), (tw * .5, th * .56, td * .62), M=M @ rot_z(R(s * 12))) for s in S2]
    if trim: [curva(sc, trim, [C(s * .1, -th * .5, td * 1.24), C(s * tw * .5, -th * .25, td * 1.12), C(s * tw * .92, th * .45, td * .55)], .55, .45, 8, .2) for s in S2]; sc.cone(trim, C(0, -th * .5, td * 1.24), C(0, th * .7, td * 1.02), .5, .5)
    if luz: sc.ell(trim or g, C(0, th * .12, td * 1.26), (1.9, 1.9, .8), M=M); sc.sphere(luz, C(0, th * .12, td * 1.36), 1.2)
def cinto(sc, J, g='couro', fiv='ouro', pano=None, L=8., larg=3., tiras=0, y=-1.2, cav=0):
    W, M = tro(J, 'waist'), J['M']; tw, th, td = J['D']['torso']; t = J['D']['limb']; r = tw * .82; z = r * max(.72, td * 1.12 / r); [sc.ell(g, W(0, y - i * 1.3, 0), (r + .8 + i * .3, 1.15, z + .8 + i * .3), M=M) for i in range(2)]
    fiv and (sc.box(fiv, W(0, y - .7, z + .5), (1.7, 1.5, .6), rr=.5, M=M), sc.box(g, W(0, y - .7, z + 1.), (.8, .7, .4), rr=.2, M=M))
    if cav: [(sc.sphere('osso', W(s * r * .62, y - 1.6, z * .82 + .6), 1.35), [sc.sphere('preto', W(s * r * .62 + q * .5, y - 1.6, z * .82 + 1.8), .36) for q in S2]) for s in S2]
    if pano:
        for q in S2:
            sw = sin(J['P']['t'] + q) * 1.2 if J['P']['anim'] == 'walk' else 0; sc.group(pano + '~s', .5); w = larg
            for i in range(5): x = (i / 4 - .5) * 2 * w; a = W(x, y - 1.6, q * (z + .2) - abs(x) * .06 * q); b = W(x * 1.15, y - L + (i % 2) * 1.4 - (0 if i % 4 else -1), q * (z + 1.) + sw); b[1] = max(1.2, b[1]); sc.cone(pano + '~s', a, b, w * .34, w * .3)
    for i in range(tiras): a = (i + .5) / tiras * 6.283; b = W(sin(a) * r * 1.02, y - 1.6, cos(a) * z * 1.02); sc.box(g, b + v(sin(a) * .8, -L * .28, cos(a) * .8), (1.5, L * .3, .55), rr=.4, M=M @ rot_y(a) @ rot_x(-.16)); fiv and sc.sphere(fiv, b + v(sin(a) * 1.5, -L * .46, cos(a) * 1.5), .5)
def bracel(sc, J, g, trim=None, esp=None):
    t = J['D']['limb']
    for k in 'RL':
        a, b = J['el' + k], J['wr' + k]; d = nrm(b - a); sc.cone(g, a + (b - a) * .32, b, 2.25 * t, 1.85 * t); trim and [sc.torus(trim, a + (b - a) * q, w * t, .4, M=look_axis(d)) for q, w in ((.34, 2.2), (.98, 1.9))]
        esp and [espi(sc, esp, a + (b - a) * (.4 + i * .28) - J['fwd'] * 1.2 * t, d * -.6 - J['fwd'] + J['M'] @ v(lado(k) * .8, 0, 0), 3.2 * t, .7 * t) for i in range(2)]
def grevas(sc, J, g, trim=None):
    t = J['D']['limb']
    for k in 'RL': a, b = J['knee' + k], J['ank' + k]; sc.cone(g, a + (b - a) * .15, b, 2.35 * t, 1.9 * t); sc.sphere(g, a + v(0, 0, .8), 2.2 * t); sc.ell(g, b + v(0, -.4, 1.5 * t), (2.1 * t, 1.5 * t, 3. * t)); trim and sc.torus(trim, a + (b - a) * .3, 2.3 * t, .4, M=look_axis(b - a))
def capa(sc, J, g, comp=1., larg=1., rasg=0., gola=None, n=9):
    M, D = J['M'], J['D']; tw, th, td = D['torso']; C = tro(J); sc.group(g + '~k', .9); an = J['P']['anim']; y0 = J['chest'][1] + th * .8
    for i in range(n):
        x = (i / (n - 1) - .5) * 2; w = sin(i * 1.3 + J['P']['t']) * (1.4 if an == 'walk' else .8); ly = y0 * comp - (abs(sin(i * 2.7)) * 7 * rasg); a = C(x * tw * .92, th * .78 - x * x * 1.2, -td * .8 + abs(x) * 1.2); b = v(a[0] + x * 2.4 * larg, max(7., y0 - ly * .5), a[2] - 2.6 + w * .5 - (2 if an == 'walk' else 0)); c = v(a[0] + x * 4.6 * larg, max(5.4, y0 - ly * .88), a[2] - 3.4 + w - (4 if an == 'walk' else 0))
        curva(sc, g + '~k', [a, b, c], 1.2, 1.35 * larg, 7, .9)
    if gola: [curva(sc, gola, [C(s * tw * .2, th * .8, -td * .9), C(s * tw * .8, th * 1.5, -td * .5), C(s * tw * 1.0, th * 2.1, td * .1)], 1.9, .5, 7, .8) for s in S2]
def asa(sc, J, g, mem, s, esp=20., alt=9., bat=0., o=None, garra='garra', nd=4, M=None):
    M = J['M'] if M is None else M; o = J['chest'] + M @ v(s * 2.6, 2.6, -3.) if o is None else o; Rt = M @ rot_z(R(s * 42 * bat)); q = lambda x, y, z: o + Rt @ v(s * x * esp, y * alt, z * esp)
    co, pu = q(.32, .95, -.16), q(.55, 1.5, -.2); r = esp * .052; sc.cone(g, o, co, r * 1.4, r * 1.1); sc.cone(g, co, pu, r * 1.1, r * .8); garra and espi(sc, garra, pu, Rt @ v(s * .2, 1, .4), esp * .16, r * .7)
    D = [q(*p) for p in ([(1.02, 1.25, -.26), (1.0, .3, -.22), (.78, -.5, -.18), (.5, -1., -.14), (.2, -1.1, -.08)] if nd > 4 else [(1.02, 1.1, -.26), (.92, .05, -.22), (.62, -.7, -.16), (.26, -.95, -.08)])]; sc.group(mem + '~m', .5)
    for d in D: m = (pu + d) / 2 + Rt @ v(0, alt * .1, .3); sc.cone(g, pu, m, r * .72, r * .5); sc.cone(g, m, d, r * .5, r * .18)
    D = D + [o + Rt @ v(s * esp * .06, -alt * .55, -1.)]
    for i in range(len(D) - 1):
        n = 9
        for t in np.linspace(0, 1, n): f = D[i] * (1 - t) + D[i + 1] * t; ce = pu if i < len(D) - 2 else pu * (1 - t) + o * t; f = f + (ce - f) * .2 * sin(math.pi * t); sc.cone(mem + '~m', ce, f, .42 + esp * .006, .55 + esp * .012)
def asa_pena(sc, J, g, g2, s, esp=20., bat=0., o=None, n=8):
    M = J['M']; o = J['chest'] + M @ v(s * 2.4, 2.4, -3.2) if o is None else o; Rt = M @ rot_z(R(s * 34 * bat)); co = o + Rt @ v(s * esp * .4, esp * .34, -2); pu = o + Rt @ v(s * esp * .74, esp * .5, -3); sc.cone(g, o, co, 1.8, 1.6); sc.cone(g, co, pu, 1.6, .9)
    for cam, (m, L) in enumerate(((n, 1.), (n - 2, .62), (n - 3, .36))):
        for i in range(m): t = i / (m - 1); b = o + (co - o) * t * 2 if t < .5 else co + (pu - co) * (t - .5) * 2; a = R(-88 + 100 * t); d = nrm(Rt @ v(s * cos(a), sin(a), -.1)); l = esp * L * (.62 + .22 * sin(math.pi * min(1, t * 1.2))); sc.ell(g if (i + cam) % 2 else g2, b + d * l * .5 + v(0, 0, .5 * cam), (esp * .075, l * .54, .5), M=look_axis(d))
# ---------------------------------------------------------------- armas
def dir_arma(J, idle=(0, .8, .3), out=.6): return nrm(J['fdirR'] + v(0, .15, 0)) if J['P']['anim'] == 'atk' else nrm(v(0, idle[1], 0) + J['out'] * out + J['fwd'] * idle[2])
def lat(d): return nrm(np.cross(d, v(0, 0, 1))) if abs(d[2]) < .92 else v(1, 0, 0)
def duas(J, idle=(0, .8, .3)): a = J['P']['anim'] == 'atk'; return ((J['handR'] + J['handL']) / 2, nrm(J['fdirR'] + J['fdirL'])) if a else (J['handR'], dir_arma(J, idle))
def espada(sc, h, d, L=13., w=1.3, g='aco', gu='ouro', pu='couro', luz=None, serra=0):
    d = nrm(d); A = look_axis(d); x = lat(d); sc.cone(pu, h - d * 2.4, h + d * 1., .75, .75); sc.sphere(gu, h - d * 2.9, 1.1); curva(sc, gu, [h + d * 2.4 + x * 3.6, h + d * 1.4 + x * 1.6, h + d * 1.4 - x * 1.6, h + d * 2.4 - x * 3.6], .8, .8, 9, .3, 1.1)
    sc.box(g, h + d * (L * .5 + 1.8), (w, L * .5, .5), rr=.35, M=A); sc.ell(g, h + d * (L + 1.6), (w, L * .22, .45), M=A); luz and sc.box(luz, h + d * (L * .5 + 1.8), (w * .26, L * .42, .75), rr=.1, M=A); [espi(sc, g, h + d * (3.4 + i * L / (serra + .6)) + x * q * w * .8, x * q + d * .7, w * 1.7, w * .55) for i in range(serra) for q in S2]
def adaga(sc, h, d, L=6., g='aco', gu='ferro', luz=None): d = nrm(d); A = look_axis(d); x = lat(d); sc.cone('couro', h - d * 1.6, h + d * .6, .7, .7); sc.box(gu, h + d * 1., (2., .5, .7), rr=.3, M=A); sc.ell(luz or g, h + d * (L * .5 + 1.2), (1.05, L * .55, .42), M=A)
def haste(sc, h, d, a, b, g='pau', r=.85, an='ferro'): d = nrm(d); sc.cone(g, h - d * a, h + d * b, r, r); an and [sc.torus(an, h + d * q, r + .1, .35, M=look_axis(d)) for q in (-a * .7, -1.6, 1.8, b * .75)]
def machado(sc, h, d, L=13., a=6., g='aco', duplo=0, cabo='pau', trim='ferro', luz=None):
    d = nrm(d); x = lat(d); haste(sc, h, d, 5, L + 2, cabo, 1.); c = h + d * (L - .5); sc.ell(trim, c, (1.9, 3., 1.7), M=look_axis(d)); espi(sc, g, c + d * 3, d, 4, 1.1)
    for s in ((-1, 1) if duplo else (1,)):
        for i in range(17): q = (i / 16 - .5) * 2; e = c + x * s * a * (1 - q * q * .26) + d * q * a * 1.02; sc.cone(g + '~l', c + x * s * 1.2 + d * q * 1.8, e, .8, .42, k=.6)
        luz and sc.sphere(luz, c + x * s * a * .38, 1.)
    if not duplo: espi(sc, g, c - x * 1.2, -x, 4.6, 1.3)
def maca(sc, h, d, L=13., r=3.4, g='pau', esp='ferro', n=9):
    d = nrm(d); A = look_axis(d); sc.cone(g, h - d * 3, h + d * (L - 2), .95, r * .62); sc.ell(g, h + d * L, (r, r * 1.35, r), M=A); [sc.torus(esp, h + d * (L - 3 + i * 5.6), r * .86, .5, M=A) for i in range(2)]
    for i in range(n): a = i * 2.4; y = (i / (n - 1) - .5) * 2; o = A @ v(cos(a) * .95, y * .7, sin(a) * .95); espi(sc, esp, h + d * L + (A @ v(cos(a) * r * .8, y * r, sin(a) * r * .8)), o, r * .85, r * .26)
def lanca(sc, h, d, a=8., b=13., g='aco', cabo='pau', L=5.5, pena=None, luz=None): d = nrm(d); x = lat(d); haste(sc, h, d, a, b, cabo, .72); A = look_axis(d); sc.ell(luz or g, h + d * (b + L * .5), (1.7, L * .62, .5), M=A); [espi(sc, g, h + d * (b + .5) + x * s * .4, x * s + d * .9, 2.8, .7) for s in S2]; pena and [sc.ell(pena, h + d * (b - 2) + x * s * 1.4 - d * 1.6, (.7, 2.4, .4), M=look_axis(d * -1 + x * s * .5)) for s in S2]
def cajado(sc, h, d, g='pau', luz='g_r', a=9., b=13., r=2.1, garra='ouro', n=4): d = nrm(d); A = look_axis(d); haste(sc, h, d, a, b, g, .9, garra); c = h + d * (b + r * 1.2); sc.sphere(luz, c, r); [curva(sc, garra, [h + d * b, c + A @ v(cos(q) * r * 1.5, -r * .2, sin(q) * r * 1.5), c + A @ v(cos(q) * r * .9, r * 1.6, sin(q) * r * .9)], .75, .2, 6, .3) for q in np.linspace(0, 6.283, n + 1)[:-1]]
def escudo(sc, J, g, aro, r=5., umbo='ferro', luz=None, tipo='redondo', esp=0):
    n = nrm(J['M'] @ v(.5, 0, 1)); c = J['elL'] * .4 + J['wrL'] * .6 + n * 2.2; A = look_axis(n); up = nrm(v(0, 1, 0) - n * n[1]); x = np.cross(up, n)
    if tipo == 'redondo': sc.cyl(g, c, r, .5, rr=.4, M=A); sc.torus(aro, c + n * .2, r - .1, .65, M=A); sc.sphere(umbo, c + n * .5, r * .32); [sc.sphere(aro, c + n * .6 + (up * sin(a) + x * cos(a)) * r * .66, .45) for a in np.linspace(0, 6.283, 7)[:-1]]
    else: B = np.stack([x, up, n], 1); sc.ell(g, c + up * r * .15, (r * .82, r * 1.1, .9), M=B); sc.ell(g, c - up * r * .5, (r * .6, r * .95, .8), M=B); [curva(sc, aro, [c + up * r * 1.2 + n * .5, c + x * s * r * .82 + up * r * .5 + n * .4, c + x * s * r * .62 - up * r * .6 + n * .4, c - up * r * 1.45 + n * .4], .5, .5, 12, .2) for s in S2]; sc.sphere(umbo, c + n * .8, r * .26)
    luz and sc.sphere(luz, c + n * (r * .34 + .3), r * .2); esp and [espi(sc, aro, c + (up * sin(a) + x * cos(a)) * r, up * sin(a) + x * cos(a) + n * .3, 3., .8) for a in np.linspace(0, 6.283, esp + 1)[:-1]]
def coroa(sc, J, r, y, n=7, L=4., g='ouro', luz='g_v'):
    P, M = cab(J), J['M']; [sc.torus(g, P(0, y + i * 1.1, -.4), r, .8, M=M) for i in range(2)]
    for i in range(n): a = i / n * 6.283; q = P(sin(a) * r, y + 1, cos(a) * r - .4); l = L * (1.4 if i == 0 else 1 if i % 2 == 0 else .7); sc.pcone(g, q, q + M @ v(sin(a) * .8, l, cos(a) * .8), 1.15, .15); i % 2 == 0 and luz and sc.sphere(luz, P(sin(a) * (r + .8), y + .4, cos(a) * (r + .8) - .4), .8)
def pedras(sc, g, p, r, seed=1, M=I3, n=4):
    q = np.random.default_rng(seed); sc.group(g, .5)
    for i in range(n): d = nrm(q.normal(size=3)); sc.box(g, p + M @ (d * r * (.32 if i else 0)), tuple(r * q.uniform(.62, .86) * (1.12 if i == 0 else .78) for _ in range(3)), rr=r * .16, M=M @ rot_y(q.uniform(0, 3)) @ rot_x(q.uniform(-.7, .7)) @ rot_z(q.uniform(-.7, .7)))
def chama(sc, p, L=8., r=2., t=0., g=('g_f', 'g_a'), n=5):
    for i in range(n): a = i * 2.4 + t; b = p + v(cos(a) * r * .5, 0, sin(a) * r * .5); curva(sc, g[0], [b, b + v(cos(a + t) * r * .5, L * .5, sin(a) * r * .4), b + v(sin(t * 2 + i) * r * .6, L * (.8 + .25 * (i % 2)), 0)], r * .7, .1, 5, .6)
    len(g) > 1 and sc.cone(g[1], p, p + v(sin(t * 2) * r * .3, L * .55, r * .5), r * .75, .15)
def ossatura(sc, J, g='osso', t=1.):
    D, M = J['D'], J['M']; C, W = tro(J), tro(J, 'waist'); t *= D['limb']; tw, th, td = D['torso']
    for k in 'RL':
        for a, b in (('hip', 'knee'), ('knee', 'ank'), ('sh', 'el'), ('el', 'wr')): p, q = J[a + k], J[b + k]; sc.cone(g, p, q, .95 * t, .8 * t); sc.sphere(g, p, 1.6 * t); sc.sphere(g, q, 1.35 * t); a in ('knee', 'el') and sc.cone(g, p + J['M'] @ v(.9 * t, 0, -.5), q + J['M'] @ v(.7 * t, 0, -.4), .5 * t, .5 * t)
        sc.ell(g, J['ank' + k] + v(0, -.6, 1.5 * t), (1.5 * t, .9 * t, 2.7 * t)); h, f = J['hand' + k], J['fdir' + k]; X = lat(f); sc.sphere(g, h, 1.3 * t); [sc.cone(g, h + X * i * 1. * t, h + X * i * 1.3 * t + f * 2.6 * t + J['fwd'] * .8, .5 * t, .3 * t) for i in (-1, 0, 1)]
    [sc.ell(g, J['pelvis'] + M @ v(s * 2.2 * t, .4, 0), (2.4 * t, 2. * t, 1.9 * t), M=M @ rot_z(R(s * 24))) for s in S2]; n = 6
    for i in range(n): sc.sphere(g, J['pelvis'] + (J['neck'] - J['pelvis']) * i / (n - 1) - M @ v(0, 0, .8), 1.15 * t)
    for i in range(5): y = th * .7 - i * th * .4; r = tw * (.8 - abs(i - 1.2) * .1); sc.torus(g, C(0, y, 0), r, .62 * t, M=M @ rot_x(.22))
    sc.box(g, C(0, .2, tw * .78), (.8, th * .75, .5), rr=.4, M=M); [sc.cone(g, C(s * .6, th * .84, tw * .6), J['sh' + ('R' if s < 0 else 'L')] + M @ v(0, .8, .4), .7 * t, .8 * t) for s in S2]
def caveira(sc, J, g='osso', r=6.4, olho='g_v', ab=.6, y0=0.):
    P, M = cab(J), J['M']; q = g + '~c'; sc.group(q, .8); sc.ell(q, P(0, 1. + y0, -.4), (r * .9, r * .84, r * .96), M=M); sc.ell(q, P(0, -1.8 + y0, r * .3), (r * .66, r * .5, r * .6), M=M); [sc.ell(q, P(s * r * .56, -1.6 + y0, r * .46), (r * .24, r * .2, r * .3), M=M) for s in S2]; sc.ell(q, P(0, -4.7 - ab + y0, r * .28), (r * .48, r * .24, r * .5), M=M)
    for s in S2: sc.ell('preto', P(s * r * .37, -.1 + y0, r * .8), (r * .27, r * .28, r * .24), M=M @ rot_z(R(s * 14))); sc.sphere(olho, P(s * r * .36, -.2 + y0, r * .9), r * .13); sc.cone(q, P(s * r * .1, 1.1 + y0, r * .9), P(s * r * .62, 2. + y0, r * .66), r * .13, r * .1)
    sc.ell('preto', P(0, -2.2 + y0, r * .9), (r * .1, r * .15, r * .1), M=M); sc.ell('preto', P(0, -3.9 - ab * .5 + y0, r * .62), (r * .4, r * .1 + ab * .5, r * .26), M=M)
    for i in range(6): x = (i / 5 - .5) * 2; [sc.box('dente', P(x * r * .34, (-3.4 if u else -4.3 - ab) + y0, r * (.86 - .14 * x * x)), (r * .055, r * .1, r * .06), rr=.1, M=M) for u in S2 if u or 1]
