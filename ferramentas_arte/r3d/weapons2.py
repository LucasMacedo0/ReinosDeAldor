"""Armas novas (v17), mais detalhadas: espada rúnica, maça com escudo brasonado,
cajado de cristal, cetro solar, cajado-foice de osso e arco recurvo com aljava.
Uso:  python3 weapons2.py prev   -> /tmp/wprev.png (comparação)
      python3 weapons2.py build  -> refaz só as camadas *_arma (os dois corpos)"""
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
import chars3d as C
from chars3d import *
from core import ramp
FIX.update({
  'w_steel2': (ramp((196, 206, 222), hue_shift=False), 1.0), 'w_fuller': (ramp((110, 122, 146), hue_shift=False), .9),
  'w_wood2': (ramp((92, 56, 32)), 0), 'w_glow_b': (ramp((120, 210, 255)), 1.6), 'w_glow_y': (ramp((255, 236, 140)), 1.6), 'w_glow_g': (ramp((120, 255, 150)), 1.6),
  'w_white': (ramp((240, 236, 226)), .2), 'w_blue': (ramp((40, 80, 170)), .3), 'w_purple': (ramp((120, 60, 170)), .3), 'w_green': (ramp((60, 130, 70)), 0),
})
def norm(x): return x / np.linalg.norm(x)
def perp(a, ref):
    p = ref - a * (ref @ a); n = np.linalg.norm(p)
    return p / n if n > 1e-6 else norm(np.cross(a, v(1, 0, 0)))
def staff_dir(J, P_, M):
    out = M @ v(-1, 0, 0); fw = M @ v(0, 0, 1); hold = P_['hold']
    up = norm(v(0, 1, 0) + out * .16 + fw * .06)
    if hold == 'cast': up = norm(J['fdirR'] * -.2 + v(0, 1, 0))
    if hold == 'slash': up = norm(J['fdirR'])
    return up, out, fw
def add_weapon(sc, J, cls):
    P_ = J['P']; hold = P_['hold']; R_ = J['wrR'] + J['fdirR'] * 1.3; L_ = J['wrL'] + J['fdirL'] * 1.3; f = J['fdirR']; M = J['headM']
    if cls == 'guerreiro':   # espada longa rúnica
        out = M @ v(-1, 0, 0); fw = M @ v(0, 0, 1)
        bd = f if hold == 'slash' else (v(0, 1, 0) * .75 + out * .55 + fw * .25); bd = norm(bd); A = look_axis(bd)
        sc.box('w_steel2', R_ + bd * 12.4, (2.05, 10.0, .6), rr=.25, M=A)                        # lâmina larga
        sc.box('w_fuller', R_ + bd * 11.2, (.55, 8.0, .7), rr=.2, M=A)                         # sulco do meio
        sc.cone('w_steel2', R_ + bd * 22.2, R_ + bd * 25.2, 1.95, .08)                           # ponta
        for k in (6.0, 9.5, 13.0, 16.5): sc.sphere('w_glow_b', R_ + bd * k + A @ v(0, 0, .6), .45)    # runas
        side = A @ v(1, 0, 0)
        for s in (-1, 1): sc.cone('w_gold', R_ + bd * 2.2, R_ + bd * 2.9 + side * s * 3.6, .85, .5); sc.sphere('w_gold', R_ + bd * 3.3 + side * s * 3.8, .7)   # guarda curva
        sc.sphere('w_gem_r', R_ + bd * 2.2 + A @ v(0, 0, .8), .85)
        sc.cone('w_leather', R_ - bd * .9, R_ + bd * 1.6, .95, .95)
        for k in (-.4, .4, 1.2): sc.torus('w_gold', R_ + bd * k, .95, .2, M=A @ rot_x(R(90)))
        sc.sphere('w_gold', R_ - bd * 1.8, 1.25); sc.sphere('w_gem_r', R_ - bd * 2.4, .55)
    elif cls == 'guardiao':  # maça estrelada + escudo brasonado
        out = M @ v(-1, 0, 0); fw = M @ v(0, 0, 1)
        bd = f if hold == 'slash' else (v(0, 1, 0) * .8 + out * .4 + fw * .3); bd = norm(bd); A = look_axis(bd)
        sc.cone('w_wood2', R_ - bd * 1.8, R_ + bd * 8.6, 1.25, 1.25)
        for k in (-1.2, 0, 1.2): sc.torus('w_leather', R_ + bd * k, 1.05, .25, M=A @ rot_x(R(90)))
        sc.torus('w_gold', R_ + bd * 7.8, 1.25, .45, M=A @ rot_x(R(90))); sc.sphere('w_gold', R_ - bd * 2.4, 1.1)
        hd = R_ + bd * 11.2; sc.sphere('w_steel2', hd, 3.1)
        for d in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, 0, 1), (0, 0, -1), (.7, .7, 0), (-.7, .7, 0)):
            dd = A @ norm(v(*d)); sc.cone('w_steel2', hd + dd * 2.0, hd + dd * 5.0, 1.15, .1)
        sc.sphere('w_gem_y', hd + A @ v(0, 0, 2.4), .7)
        n = norm(M @ v(.42, 0, 1)); c = J['elL'] * .45 + J['wrL'] * .55 + n * 2.0 + v(0, 1.2, 0); Q = look_axis(n) @ rot_x(R(90))
        sc.ell('w_steel2', c, (5.8, 7.2, .8), M=Q); sc.ell('w_blue', c + n * .5, (4.9, 6.3, .5), M=Q)            # escudo azul com borda de aço
        sc.box('w_white', c + n * .85, (.65, 4.6, .35), rr=.25, M=Q); sc.box('w_white', c + n * .85 + Q @ v(0, 1.3, 0) * 0 + v(0, 1.3, 0), (3.4, .65, .35), rr=.25, M=Q)  # cruz branca
        sc.sphere('w_gold', c + n * 1.25 + v(0, 1.3, 0), 1.15); sc.sphere('w_gem_r', c + n * 1.9 + v(0, 1.3, 0), .5)       # bossa
        for i in range(10):
            a = i / 10 * math.pi * 2; sc.sphere('w_gold', c + Q @ v(5.0 * math.cos(a), 0, 6.3 * math.sin(a)) + n * .6, .42)  # rebites
    elif cls == 'mago':      # cajado retorcido com garra e cristal
        up, out, fw = staff_dir(J, P_, M); low = R_ - up * 10; top = R_ + up * 18; s1 = perp(up, out)
        N = 12
        for i in range(N):
            a, b = low + (top - low) * i / N, low + (top - low) * (i + 1) / N; w = math.sin(i * 1.3) * .35
            sc.cone('w_wood2', a + s1 * w, b + s1 * math.sin((i + 1) * 1.3) * .35, 1.4 - i * .015, 1.38 - i * .015)
        for k in (-4, 3, 10): sc.torus('w_gold', R_ + up * k, 1.5, .4, M=look_axis(up) @ rot_x(R(90)))
        sc.sphere('w_gold', low, 1.0)
        cr = top + up * 3.4; s2 = norm(np.cross(up, s1))
        for a in range(3):   # garras em volta do cristal
            ang = a * math.pi * 2 / 3 + .3; d = s1 * math.cos(ang) + s2 * math.sin(ang)
            p1 = top + d * 1.2; p2 = top + up * 2.2 + d * 2.9; p3 = top + up * 6.4 + d * 1.8
            sc.cone('w_gold', p1, p2, .9, .7); sc.cone('w_gold', p2, p3, .7, .25)
        sc.ell('w_glow_b', cr, (2.2, 3.6, 2.2), M=look_axis(up)); sc.sphere('w_white', cr + up * .9 + s1 * .5, .45)
        for k in range(2): sc.sphere('w_gem_b', top + up * (2 + k * 3) + s1 * (3.6 if k else -3.6), .55)   # cristaizinhos flutuando
    elif cls == 'sacerdotisa':  # cetro solar com asas
        up, out, fw = staff_dir(J, P_, M); low = R_ - up * 9.5; top = R_ + up * 17; s1 = perp(up, out)
        sc.cone('w_white', low, top, 1.2, 1.15)
        for k in (-6, -1, 4, 9): sc.torus('w_gold', R_ + up * k, 1.4, .38, M=look_axis(up) @ rot_x(R(90)))
        sc.cone('w_gold', low - up * 1.2, low, .3, 1.0)
        Q = look_axis(up) @ rot_x(R(90)); cc = top + up * 3.4
        sc.torus('w_gold', cc, 3.8, .7, M=Q); sc.sphere('w_glow_y', cc, 2.3)
        for i in range(12):
            ang = i * math.pi / 6; d = Q @ v(math.cos(ang), 0, math.sin(ang)); L = 6.4 if i % 2 == 0 else 5.2
            sc.cone('w_gold', cc + d * 3.7, cc + d * L, .55, .08)
        for s in (-1, 1):   # asinhas
            for j in range(3):
                base = top + up * (1.2 - j * .9) + s1 * s * 1.2; tip = base + s1 * s * (4.4 - j * .9) + up * (1.6 - j * .8)
                sc.cone('w_white', base, tip, .75, .2)
    elif cls == 'necromante':   # cajado de osso com crânio e foice
        up, out, fw = staff_dir(J, P_, M); low = R_ - up * 9.5; top = R_ + up * 17.5
        for i in range(6):
            a = low + (top - low) * i / 6; b = low + (top - low) * (i + 1) / 6
            sc.cone('w_bone', a, b, 1.25, 1.15); sc.sphere('w_bone', b, 1.45)                       # vértebras
        Q = look_axis(up); side = out * .8 + fw * .6; side = norm(side - up * (side @ up))
        pts = [top + side * (math.sin(t) * 13.0) + up * (-math.cos(t) * 4.6 + 4.6) for t in np.linspace(0, 1.75, 10)]
        for i in range(len(pts) - 1): sc.cone('w_steel2' if i % 3 else 'w_purple', pts[i], pts[i + 1], max(.45, 2.5 - i * .22), max(.4, 2.3 - i * .22))
        for i in range(1, len(pts) - 2, 2): sc.sphere('w_glow_g', pts[i] - up * .9, .35)
        sk = top + up * .9; sc.sphere('w_bone', sk, 2.5); sc.ell('w_bone', sk - up * 1.4 + Q @ v(0, 0, .6), (1.3, .8, 1.1), M=Q)
        eye = Q @ v(0, 0, 1.75)
        for s in (-1, 1): sc.sphere('w_glow_g', sk + eye + Q @ v(s * .8, 0, 0) + up * .1, .5)
        sc.torus('w_dark', top - up * 1.8, 1.2, .45, M=Q @ rot_x(R(90)))
    elif cls == 'arqueira':     # arco recurvo + aljava nas costas
        t = P_['draw']; fwd = M @ v(0, 0, 1); c = L_ + fwd * .5
        def bowpt(a):
            k = a / 1.4; y = 12.8 * math.sin(a); z = 3.4 * math.cos(a) - 2.2
            if abs(k) > .78: z += (abs(k) - .78) * 9.0     # pontas viram para a frente (recurvo)
            return c + v(0, y, 0) + fwd * z
        pts = [bowpt(a) for a in np.linspace(-1.4, 1.4, 15)]
        for i in range(len(pts) - 1):
            mid = abs(i - 7) < 2.2; sc.cone('w_wood2' if not mid else 'w_leather', pts[i], pts[i + 1], 1.55 if mid else max(.75, 1.35 - abs(i - 7) * .06))
        for i in (3, 11): sc.torus('w_gold', pts[i], .95, .25, M=look_axis(norm(pts[i + 1] - pts[i])) @ rot_x(R(90)))
        sc.cone('w_gold', pts[0], pts[0] + fwd * .9 - v(0, 1.1, 0), .55, .1); sc.cone('w_gold', pts[-1], pts[-1] + fwd * .9 + v(0, 1.1, 0), .55, .1)
        sc.sphere('w_gem_g', c + fwd * .9, .55)
        nock = R_ if hold == 'shoot' and t > .05 else (pts[1] + pts[-2]) / 2
        sc.cone('w_string', pts[1], nock, .3, .3); sc.cone('w_string', nock, pts[-2], .3, .3)
        if hold == 'shoot' and .05 < t <= 1:
            sc.cone('w_wood', nock, c + fwd * 3.8, .42, .42); sc.cone('w_steel2', c + fwd * 3.8, c + fwd * 6.4, 1.05, .05)
            sc.ell('w_red', nock + fwd * .9, (.3, 1.1, 1.7), M=look_axis(fwd)); sc.ell('w_white', nock + fwd * 1.8, (.3, 1.0, 1.4), M=look_axis(fwd))
        # aljava nas costas, com penas
        back = -fwd; sh = (J['shR'] + J['shL']) / 2 if 'shR' in J else J['wrR'] * 0 + v(0, 22, 0)
        q0 = sh + back * 3.2 + v(0, -8, 0) + (M @ v(1, 0, 0)) * 2.2; q1 = q0 + v(0, 9.5, 0) + (M @ v(-1, 0, 0)) * 3.0
        sc.cone('w_leather', q0, q1, 2.2, 2.4); sc.torus('w_gold', q1, 1.9, .3, M=look_axis(norm(q1 - q0)) @ rot_x(R(90)))
        for k in range(3):
            o = (M @ v(1, 0, 0)) * (k - 1) * .9; sc.cone('w_wood', q1, q1 + norm(q1 - q0) * 2.2 + o, .25, .25); sc.ell('w_red' if k != 1 else 'w_white', q1 + norm(q1 - q0) * 2.8 + o, (.35, 1.1, .7), M=look_axis(norm(q1 - q0)))
OLD_W = C.add_weapon
C.add_weapon = add_weapon

def preview():
    from PIL import Image
    frames = [('walk', 'down', 0, 2), ('walk', 'right', 0, 3), ('cast', 'down', 3, 2), ('slash', 'right', 2, 3), ('shoot', 'right', 8, 3)]
    mats = {**TINT, **FIX}; tiles = []
    for cls, bt in CLASS_BT.items():
      for WF in (OLD_W, add_weapon):
        row = []
        for anim, d, fr, _ in frames:
            P = pose(anim, fr, bt, VARIANT[cls]); J = skeleton(P, bt); cl = lambda sc, J, c=cls: add_clothes(sc, J, c)
            g, dep, n, names = render_frame([add_body, add_head, cl, lambda sc, J, c=cls: add_hat(sc, J, c), add_weapon.__get__ if 0 else (lambda sc, J, c=cls, WF=WF: WF(sc, J, c))], J, DIRS[d])
            im = Image.new('RGBA', (64, 64), (52, 58, 70, 255))
            for grp in [{'body'}, {'legs'}, {'feet'}, {'chest', 'chest_m'}, {'acc'}, {x for x in names if x.startswith('d_')}, {'head', 'hands'}, {'hat'}, {x for x in names if x.startswith('h_')}, {x for x in names if x.startswith('w_')}]:
                sm = {**mats, 'body': (SKIN['light'], 0), 'head': (SKIN['light'], 0), 'hands': (SKIN['light'], 0)}
                im.alpha_composite(Image.fromarray(paint(g, dep, n, names, sm, grp), 'RGBA'))
            row.append(im)
        tiles.append(row)
    W = Image.new('RGBA', (64 * len(frames), 64 * len(tiles)))
    for y, r in enumerate(tiles):
        for x, im in enumerate(r): W.paste(im, (x * 64, y * 64))
    W.resize((W.width * 3, W.height * 3), Image.NEAREST).save('/tmp/wprev.png')

def build():
    sheets = Sheets(); mats = {**TINT, **FIX}
    for (anim, d, f, row, col, hurt) in all_frames():
        yaw = DIRS[d]; L = d == 'right'
        for cls, bt0 in CLASS_BT.items():
            for bt in (bt0, 'female' if bt0 == 'male' else 'male'):
                P = pose(anim, f, bt, VARIANT[cls]); J = skeleton(P, bt); cl = lambda sc, J, c=cls: add_clothes(sc, J, c)
                g, dep, n, names = render_frame([add_body, add_head, cl, lambda sc, J, c=cls: add_hat(sc, J, c), lambda sc, J, c=cls: add_weapon(sc, J, c)], J, yaw, hurt)
                nm = f'{cls}_arma' if bt == bt0 else f'{cls}_{bt}_arma'
                sheets.put(nm, paint(g, dep, n, names, mats, {x for x in names if x.startswith('w_')}), row, col, L)
        print(anim, d, f, flush=True)
    sheets.save()
if __name__ == '__main__':
    if 'build' in sys.argv: build()
    else: preview()
