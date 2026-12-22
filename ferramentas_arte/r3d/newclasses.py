"""Classes Monge e Invocador (roupas, adorno e arma nos dois corpos).
Uso: python3 newclasses.py prev  -> /tmp/ncprev.png
     python3 newclasses.py build -> /tmp/nc/<classe>_<corpo>.png (tiras de camadas) e /tmp/nc/meta.json"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import weapons2 as W2
from chars3d import *
from weapons2 import norm, perp
FIX.update({
  'd_wrap': (ramp((226, 214, 188)), 0), 'd_bead': (ramp((150, 72, 44)), .5), 'd_rope': (ramp((206, 170, 104)), 0), 'd_ink': (ramp((44, 40, 70)), .1),
  'd_star': (ramp((130, 240, 255)), 1.4), 'h_horn': (ramp((222, 208, 176)), .1), 'h_ink': (ramp((52, 46, 82)), .1), 'h_star': (ramp((130, 240, 255)), 1.5), 'h_cloth': (ramp((206, 62, 52)), .1),
  'w_page': (ramp((244, 232, 200)), 0), 'w_cover': (ramp((96, 46, 128)), .3), 'w_orb': (ramp((110, 236, 255)), 1.7), 'w_chi': (ramp((255, 206, 96)), 1.6), 'w_bronze': (ramp((198, 128, 66)), .8),
})
def clothes(sc, J, cls):
    M = J['headM']; F = lambda x, y, z: J['chest'] + M @ v(x, y, z); fem = J['fem']
    if cls == 'monge':
        D = J['D']; ex = 1.5   # calça larga
        sc.ell('legs', J['pelvis'], (D['hipw'] + 3.8, 3.6, 4.6), k=1)
        for s in 'RL':
            sc.cone('legs', J['hip' + s], J['knee' + s], 3.6, 3.5, k=.8); sc.cone('legs', J['knee' + s], J['ank' + s] + (J['knee' + s] - J['ank' + s]) * .28, 3.5, 2.5, k=.8)
            A_ = J['ank' + s]; d = norm(J['knee' + s] - A_); sc.cone('d_wrap', A_, A_ + d * 2.6, 2.1, 2.2); sc.torus('d_rope', A_ + d * 2.7, 2.1, .45, M=look_axis(d))
            sc.ell('feet', A_ + v(0, -.7, 1.2), (2.3, 1.5, 3.3), k=.5)
        torso_shell(sc, 'chest', J, .8); sc.ell('chest', J['shL'] + v(0, .8, 0), (3.1, 2.2, 3.1), M=M, k=.8); limb_shell(sc, 'chest', J, 'L', 'uarm', .9)
        sc.cone('acc', F(-5.2, 4.2, 2.9), J['waist'] + M @ v(3.6, .4, 4.2), 1.2, 1.4); sc.cone('acc', F(-5.2, 4.2, -2.9), J['waist'] + M @ v(3.6, .4, -3.8), 1.2, 1.4)   # faixa no peito
        W = J['waist'] + v(0, -.8, 0); sc.torus('acc', W, 5.6 if not fem else 5.1, 1.35, M=M, k=.4)
        for dx, L in ((2.0, 7.2), (3.4, 5.6)): sc.box('acc', W + M @ v(dx, -L / 2 - .6, 5.4), (1.0, L / 2, .45), rr=.3, M=M @ rot_x(R(-10)) @ rot_z(R(dx * 2)))
        sc.torus('d_rope', W + v(0, 1.0, 0), 5.7 if not fem else 5.2, .4, M=M)
        for i in range(13):   # colar de contas
            a = -2.2 + i * 4.4 / 12; sc.sphere('d_bead', F(math.sin(a) * 4.9, 3.4 - (1 + math.cos(a)) * 2.0, 1.2 + (1 + math.cos(a)) * 1.9), .95)
        sc.sphere('d_gold', F(0, -1.6, 5.2), 1.25)
        for s in 'RL': sc.cone('d_wrap', J['el' + s] + J['fdir' + s] * .6, J['wr' + s], 2.05, 1.8); sc.torus('d_rope', J['el' + s] + J['fdir' + s] * .8, 1.9, .4, M=look_axis(J['fdir' + s]))
    else:   # invocador: casaco longo aberto, capa curta de estrelas, cinto com pergaminhos
        pants(sc, J, .5); boots(sc, J, 4.6, .7)
        torso_shell(sc, 'chest', J, .9); sleeves(sc, J, 'chest', 'long', .7, flare=1.3)
        W = J['waist']; sc.cone('chest', W + v(0, .5, 0), v(W[0], 5.2, W[2]), 5.4, 8.6, k=1.2); sc.box('chest', W + M @ v(0, -9, 8.2), (2.3, 9.0, 5), rr=.4, M=M, sub=1)
        hem(sc, J, 'd_gold', 5.4, 8.5, .55); cuffs(sc, J, 'd_gold', 2.1)
        sc.ell('acc', F(0, 2.4, -.6), (8.0, 3.5, 5.2), M=M, k=1); sc.torus('d_gold', F(0, .6, -.6), 7.0, .5, M=M @ rot_x(R(4)))
        for i in range(5): a = -1.1 + i * .55; sc.sphere('d_star', F(math.sin(a) * 7.3, 1.9, math.cos(a) * 5.0 - .6), .6)
        belt(sc, J, 'acc', .2, .98); sc.sphere('d_star', J['waist'] + M @ v(0, -.6, 5.7), 1.0)
        for s_ in (-1, 1): sc.cone('d_wrap', J['waist'] + M @ v(s_ * 4.6, -2.0, 3.4), J['waist'] + M @ v(s_ * 6.8, -2.6, 1.2), 1.25, 1.25)
        sc.sphere('d_gold', F(0, 3.2, 4.8), 1.3); sc.sphere('d_star', F(0, 3.2, 5.7), .7)
def hat(sc, J, cls):
    Hc = J['head']; M = J['headM']; r = J['D']['hr']; P = lambda x, y, z: Hc + M @ v(x, y, z)
    if cls == 'monge':
        sc.torus('h_cloth', P(0, 3.0, -.3), r + .45, 1.0, M=M @ rot_x(R(-8))); sc.sphere('h_gold', P(0, 3.6, r + .7), 1.1)
        k = P(r * .3, 2.2, -r - .9); sc.sphere('h_cloth', k, 1.3); sc.cone('h_cloth', k, k + M @ v(3.0, -5.4, -3.2), 1.0, .5); sc.cone('h_cloth', k, k + M @ v(.6, -7.2, -3.6), 1.0, .5)
    else:
        sc.torus('h_gold', P(0, 3.4, -.3), r + .4, .75, M=M @ rot_x(R(-9))); sc.ell('h_star', P(0, 4.2, r + .9), (1.1, 1.8, .9), M=M)
        for s_ in (-1, 1):   # chifres curvos
            pts = [P(s_ * (r * .72 + math.sin(t) * 4.2), 5.0 + t * 4.2, -1.0 - math.sin(t * 1.2) * 2.6) for t in np.linspace(0, 1.75, 7)]
            for i in range(6): sc.cone('h_horn', pts[i], pts[i + 1], 1.75 - i * .25, 1.5 - i * .25)
            sc.torus('h_gold', pts[1], 1.65, .35, M=look_axis(pts[2] - pts[0]))
def weapon(sc, J, cls):
    P_ = J['P']; hold = P_['hold']; M = J['headM']; fw = M @ v(0, 0, 1); out = M @ v(-1, 0, 0)
    if cls == 'monge':   # manoplas de bronze com brilho de chi
        for s in 'RL':
            f = J['fdir' + s]; W = J['wr' + s]; h = W + f * 1.4; A = look_axis(f)
            sc.cone('w_bronze', W - f * 1.6, W + f * .4, 2.35, 2.5); sc.torus('w_gold', W + f * .4, 2.35, .45, M=A); sc.sphere('w_bronze', h + f * .5, 2.35)
            for i in range(3): a = i * 1.0 - 1.0; sc.sphere('w_gold', h + A @ v(math.sin(a) * 1.7, 1.9, math.cos(a) * 1.5), .7)
            if hold in ('slash', 'cast'): sc.sphere('w_chi', h + f * 2.6, 1.25)
            else: sc.sphere('w_chi', W - f * .6 + A @ v(0, 0, 2.2), .7)
    else:   # grimório aberto na mão esquerda e esfera flutuando na direita
        t = P_['glow']; L_ = J['wrL'] + J['fdirL'] * 1.3; R_ = J['wrR'] + J['fdirR'] * 1.3
        up = norm(v(0, 1, 0) * .82 + fw * -.55); c = L_ + v(0, 1.8, 0) + fw * 1.6 - out * .6; rt = norm(np.cross(up, fw)); n = norm(np.cross(rt, up)) if (np.cross(rt, up) @ v(0, 1, 0)) > 0 else -norm(np.cross(rt, up))
        for s_ in (-1, 1):
            Q = np.stack([rt, up, np.cross(rt, up)], 1) @ rot_y(R(s_ * 20)); p = c + rt * s_ * 2.7
            sc.box('w_cover', p - n * .5, (2.9, 3.7, .5), rr=.3, M=Q); sc.box('w_page', p + n * .25, (2.5, 3.2, .55), rr=.25, M=Q)
            for k in (-1, 1): sc.sphere('w_gold', p + rt * s_ * 2.4 + up * k * 3.2, .6)
        sc.cone('w_gold', c - up * 3.8, c + up * 3.8, .55, .55)
        o = R_ + v(0, 4.2 + 2 * t, 0) + fw * 1.2; sc.sphere('w_orb', o, 2.3 + t * .8)
        for a0 in (0, 1.2): sc.torus('w_gold', o, 3.6 + t * .8, .38, M=rot_z(R(25 + a0 * 60)) @ rot_x(R(70 * a0)))
CL = {'monge': ('male', 'std'), 'invocador': ('female', 'std')}
VAR = {'male': 'std', 'female': 'std'}
PARTS = [('legs', 20, 'legs'), ('feet', 25, 'feet'), ('chest', 40, 'chest'), ('det', 45, 'fix'), ('acc', 85, 'acc'), ('hatfix', 131, 'hatfix'), ('arma', 140, 'fix')]
def groups(names): return {'legs': {'legs'}, 'feet': {'feet'}, 'chest': {'chest'}, 'acc': {'acc'}, 'det': {x for x in names if x.startswith('d_')}, 'hatfix': {x for x in names if x.startswith('h_')}, 'arma': {x for x in names if x.startswith('w_')}}
def frame_layers(cls, bt, anim, f, d, hurt=0):
    mats = {**TINT, **FIX}; J = skeleton(pose(anim, f, bt, 'std'), bt); yaw = DIRS[d]; out = {}
    cl = lambda sc, J: clothes(sc, J, cls)
    g, dep, n, names = render_frame([add_body, add_head, cl], J, yaw, hurt); G = groups(names)
    for k in ('legs', 'feet', 'chest', 'det', 'acc'): out[k] = paint(g, dep, n, names, mats, G[k])
    base = (g, dep, n, names)
    g, dep, n, names = render_frame([add_body, add_head, cl, lambda sc, J: hat(sc, J, cls), lambda sc, J: weapon(sc, J, cls)], J, yaw, hurt); G = groups(names)
    for k in ('hatfix', 'arma'): out[k] = paint(g, dep, n, names, mats, G[k])
    return out, J
def prev():
    fr = [('walk', 'down', 0), ('walk', 'right', 3), ('walk', 'up', 0), ('cast', 'down', 3), ('slash', 'right', 3), ('slash', 'down', 3)]
    col = {'monge': {'legs': (120, 70, 40), 'feet': (70, 50, 40), 'chest': (214, 120, 40), 'acc': (170, 40, 40)}, 'invocador': {'legs': (50, 44, 80), 'feet': (60, 44, 60), 'chest': (86, 60, 150), 'acc': (40, 50, 110)}}
    W = Image.new('RGBA', (64 * len(fr), 256), (70, 96, 70, 255)); y = 0
    for cls in CL:
        for bt in ('male', 'female'):
            for x, (a, d, f) in enumerate(fr):
                L, J = frame_layers(cls, bt, a, f, d); g, dep, n, names = render_frame([add_body, add_head], J, DIRS[d]); sm = {k: (SKIN['light'], 0) for k in ('body', 'head', 'hands')}
                im = Image.new('RGBA', (64, 64)); im.alpha_composite(Image.fromarray(paint(g, dep, n, names, sm, {'body'}), 'RGBA'))
                order = [('legs', 0), ('feet', 0), ('chest', 0), ('det', 0), ('acc', 0), ('HEAD', 0), ('hatfix', 0), ('arma', 0)]
                for k, _ in order:
                    if k == 'HEAD':
                        im.alpha_composite(Image.fromarray(paint(g, dep, n, names, sm, {'head', 'hands'}), 'RGBA')); im.alpha_composite(Image.fromarray(eyes_img(J, DIRS[d], 0, dep, bt == 'female'), 'RGBA')); continue
                    q = L[k].astype(float).copy()
                    if k in col[cls]:
                        lum = (q[..., 0] * .3 + q[..., 1] * .59 + q[..., 2] * .11) / 255 * 2
                        for i in range(3): c0 = col[cls][k][i]; q[..., i] = np.where(lum <= 1, c0 * lum, c0 + (255 - c0) * (lum - 1) * .8)
                    im.alpha_composite(Image.fromarray(np.clip(q, 0, 255).astype(np.uint8), 'RGBA'))
                W.alpha_composite(im, (x * 64, y * 64))
            y += 1
    W.resize((W.width * 3, W.height * 3), Image.NEAREST).save('/tmp/ncprev.png')
def build(which):
    os.makedirs('/tmp/nc', exist_ok=True)
    for cls in which:
        for bt in ('male', 'female'):
            sh = Sheets()
            for (anim, d, f, row, col, hurt) in all_frames():
                L, _ = frame_layers(cls, bt, anim, f, d, hurt)
                for k in L: sh.put(k, L[k], row, col, d == 'right')
            strip = Image.new('RGBA', (832, 1088 * len(PARTS)))
            for i, (k, z, g) in enumerate(PARTS): strip.paste(sh.sh[k], (0, 1088 * i))
            strip.save(f'/tmp/nc/{cls}_{bt}.png'); print(cls, bt, flush=True)
if __name__ == '__main__': prev() if 'prev' in sys.argv else build([a for a in sys.argv[2:]] or list(CL))
