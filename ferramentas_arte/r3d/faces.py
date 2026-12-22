"""Rostos e penteados extras (v9): estilos de olhos, cor da íris, sobrancelhas, cicatrizes, tatuagens
e 6 penteados novos (todos os penteados servem para os dois corpos). Gera camadas no mesmo formato do jogo
e um faces_meta.json para juntar ao meta.json. Uso: python3 faces.py [quick]"""
import sys, os, json, math, numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import chars3d as C
from chars3d import v, R, rot_x, rot_z, project, face_markers, all_frames, pose, skeleton, render_frame, add_body, add_head, add_hair, paint, TINT, DIRS, VIEW, OUT, Sheets, HAIRS

NEW_HAIRS = ['moicano', 'coque', 'afro', 'tranca', 'topete', 'cachos']
ALL_HAIRS = sorted(set(HAIRS['male']) | set(HAIRS['female']), key=lambda h: (HAIRS['male'] + HAIRS['female']).index(h)) + NEW_HAIRS
EYES = ['normal', 'grandes', 'finos', 'sonolentos']
MARKS = ['cicatriz_olho', 'cicatriz_bochecha', 'cicatriz_x', 'tatu_tribal', 'tatu_lua', 'tatu_lagrima', 'pintura_guerra']

def add_hair2(sc, J, style):
    if style not in NEW_HAIRS: return add_hair(sc, J, style)
    Hc = J['head']; M = J['headM']; r = J['D']['hr']; g = 'hair'; P = lambda x, y, z: Hc + M @ v(x, y, z)
    face_top = 2.6
    if style == 'moicano':
        sc.ell(g, P(0, .2, -.5), (r + .35, r + .3, r + .35), M=M, k=.9)
        for i in range(7):
            a = R(-60 + i * 25); d = M @ v(0, math.cos(a), math.sin(a)); base = Hc + d * (r * .8); sc.cone(g, base, base + d * (4.8 - abs(i - 2.5) * .4), 2.0, .5, k=.8)
        sc.box(g, P(0, face_top - 7.5, r * .55 + 3.5), (r * .78, 7.5, 6), rr=2.5, M=M, sub=1)
    else:
        sc.ell(g, P(0, .7, -.5), (r + 1.0, r + .8, r + 1.0), M=M, k=.9)
        sc.box(g, P(0, face_top - 7.5, r * .55 + 3.5), (r * .78, 7.5, 6), rr=2.5, M=M, sub=1)
        if style != 'topete':
            for i, x in enumerate((-4.5, -1.5, 1.5, 4.5)): sc.ell(g, P(x, face_top + 1.4 + (i % 2) * .5, r * .78), (2.4, 2.2, 1.8), M=M, k=.9)
        if style == 'coque': sc.sphere(g, P(0, r * .85, -r * .45), 3.6, k=.8); sc.torus(g, P(0, r * .7, -r * .38), 2.6, .9, M=M @ rot_x(R(-30)), k=.5)
        if style == 'afro':
            rnd = np.random.default_rng(5)
            sc.ell(g, P(0, 3.2, -4.6), (r + 2.8, r + 1.8, r + 1.8), M=M, k=1.2)
            for i in range(16):
                d = M @ v(rnd.uniform(-1, 1), rnd.uniform(0, 1), rnd.uniform(-1, .05)); d = d / np.linalg.norm(d); sc.sphere(g, Hc + M @ v(0, 3.0, -4.2) + d * (r + 1.2), 2.4, k=1)
            sc.box(g, P(0, face_top - 7.5, r * .55 + 5.0), (r * .8, 7.6, 7), rr=2.5, M=M, sub=1)
        if style == 'tranca':
            a = P(0, -1, -r - .4)
            for i in range(6): sc.sphere(g, a + M @ v(math.sin(i * 1.6) * .6, -i * 2.6, -i * .3), 2.4 - i * .18, k=.9)
            sc.sphere('hair', a + M @ v(0, -16.5, -1.8), 1.4, k=.4)
        if style == 'topete':
            sc.ell(g, P(0, face_top + 3.4, r * .55), (r * .7, 3.0, 3.6), M=M @ rot_x(R(-25)), k=1)
            sc.ell(g, P(0, face_top + 4.6, r * .78), (r * .5, 2.0, 2.2), M=M @ rot_x(R(-40)), k=1)
        if style == 'cachos':
            rnd = np.random.default_rng(9)
            for i in range(18):
                d = M @ v(rnd.uniform(-1, 1), rnd.uniform(-.6, 1), rnd.uniform(-1, .45)); d = d / np.linalg.norm(d); sc.sphere(g, Hc + d * (r + 1.2), 2.2, k=.7)
            for s in (-1, 1):
                for j in range(3): sc.sphere(g, P(s * (r * .9), -2 - j * 2.6, 1 - j * .6), 2.1, k=.7)
    neck_cut = {'tranca': -3.6, 'cachos': -9}.get(style, -3.6)
    sc.box(g, P(0, neck_cut - 6, -2), (r + 6, 6, r + 6), rr=1, M=M, sub=1)

LID, WHITE, HI, IRIS, SCAR, INK, BROW = (36, 24, 30, 255), (236, 232, 226, 255), (255, 255, 255, 255), (128, 128, 128, 255), (176, 74, 72, 255), (128, 128, 128, 255), (128, 128, 128, 255)
def surf(J, x, y):
    r = J['D']['hr']; z = math.sqrt(max(0, (r * .97) ** 2 - x * x - (y * .9) ** 2)); return J['head'] + J['headM'] @ v(x, y, z)
def visible(dep, xi, yi, t): return 0 <= xi < 64 and 0 <= yi < 64 and dep[min(63, yi), xi] >= t - 1.6
def face_imgs(J, yaw, hurt, dep, fem):
    """devolve {nome: imagem 64×64} com olhos (4 estilos + íris), sobrancelha e marcas"""
    out = {}; m = face_markers(J); fwd = C.rot_y(R(yaw)) @ m['fwd']; front = (fwd * VIEW).sum() >= .15; side = abs(fwd[0]) > .6
    for st in EYES:
        e = np.zeros((64, 64, 4), np.uint8); ir = np.zeros((64, 64, 4), np.uint8)
        if front:
            for k in ('eyeR', 'eyeL'):
                x, y, t = project(m[k], yaw, hurt); xi, yi = int(round(x - .5)), int(round(y - 1.5))
                if not (1 <= xi < 61 and 1 <= yi < 60) or dep[min(63, yi + 1), xi] < t - 1.4: continue
                w = 1 if side else 2; outer = w if fwd[0] * (1 if k == 'eyeR' else -1) >= 0 else -1
                if st == 'normal':
                    for dx in range(w): e[yi, xi + dx] = LID; ir[yi + 1, xi + dx] = IRIS; ir[yi + 2, xi + dx] = IRIS
                    e[yi + 1, xi] = HI; ir[yi + 1, xi] = 0
                    if fem: e[yi, xi + outer] = LID
                elif st == 'grandes':
                    for dx in range(w): e[yi - 1, xi + dx] = LID; ir[yi, xi + dx] = IRIS; ir[yi + 1, xi + dx] = IRIS; ir[yi + 2, xi + dx] = IRIS
                    e[yi, xi] = HI; ir[yi, xi] = 0; e[yi + 1, xi + (w - 1)] = HI if w > 1 else e[yi + 1, xi];
                    if w > 1: ir[yi + 1, xi + 1] = 0
                    e[yi - 1, xi + outer] = LID
                elif st == 'finos':
                    for dx in range(w): e[yi + 1, xi + dx] = LID; ir[yi + 2, xi + dx] = IRIS
                    e[yi + 1, xi + outer] = LID
                else:   # sonolentos
                    for dx in range(w): e[yi, xi + dx] = (90, 70, 60, 255); e[yi + 1, xi + dx] = LID; ir[yi + 2, xi + dx] = IRIS
                    e[yi + 2, xi] = HI; ir[yi + 2, xi] = 0
            x, y, t = project(m['mouth'], yaw, hurt); xi, yi = int(round(x - .5)), int(round(y - .5))
            if 0 <= xi < 63 and 0 <= yi < 64 and dep[yi, xi] >= t - 1.2 and not side: e[yi, xi] = (150, 70, 70, 255); e[yi, xi + 1] = (150, 70, 70, 255)
        out['eyes_' + st] = e; out['iris_' + st] = ir
    b = np.zeros((64, 64, 4), np.uint8)
    if front:
        for k in ('eyeR', 'eyeL'):
            x, y, t = project(m[k], yaw, hurt); xi, yi = int(round(x - .5)), int(round(y - 1.5))
            if not (1 <= xi < 61 and 3 <= yi < 60) or dep[min(63, yi + 1), xi] < t - 1.4: continue
            w = 1 if side else 2
            for dx in range(-(1 if not side and fwd[0] * (1 if k == 'eyeR' else -1) < 0 else 0), w + (1 if not side and fwd[0] * (1 if k == 'eyeR' else -1) >= 0 else 0)): b[yi - 2, xi + dx] = BROW
    out['brows'] = b
    LINES = {
        'cicatriz_olho': [((3.4, 2.0), (2.6, -3.6))], 'cicatriz_bochecha': [((-5.0, -2.2), (-2.0, -4.2))], 'cicatriz_x': [((2.6, -2.4), (4.6, -4.2)), ((4.6, -2.4), (2.6, -4.2))],
        'tatu_tribal': [((2.0, -2.6), (4.6, -2.2)), ((-2.0, -2.6), (-4.6, -2.2)), ((3.0, -3.6), (4.2, -3.4)), ((-3.0, -3.6), (-4.2, -3.4))],
        'tatu_lua': [((3.0, -2.6), (3.8, -3.6)), ((3.8, -3.6), (4.8, -3.4)), ((3.4, -2.8), (4.0, -3.2))], 'tatu_lagrima': [((-3.2, -2.8), (-3.2, -3.4))],
        'pintura_guerra': [((1.6, -2.4), (5.2, -2.4)), ((-1.6, -2.4), (-5.2, -2.4)), ((1.8, -3.4), (5.0, -3.4)), ((-1.8, -3.4), (-5.0, -3.4))],
    }
    for mk in MARKS:
        im = np.zeros((64, 64, 4), np.uint8); col = SCAR if mk.startswith('cicatriz') else INK
        for (a, b2) in LINES[mk]:
            for s in np.linspace(0, 1, 14):
                p = surf(J, a[0] + (b2[0] - a[0]) * s, a[1] + (b2[1] - a[1]) * s); x, y, t = project(p, yaw, hurt); xi, yi = int(round(x - .5)), int(round(y - .5))
                if visible(dep, xi, yi, t): im[yi, xi] = col
        out[mk] = im
    return out

def build(quick=False, hairs=True):
    sh = Sheets(); frames = list(all_frames())
    if quick: frames = [fr for fr in frames if (fr[0] == 'walk' and fr[4] in (0, 3)) or fr[3] in (7, 11, 15) or (fr[3] == 16 and fr[4] == 5)]
    for (anim, d, f, row, col, hurt) in frames:
        yaw = DIRS[d]; L = d == 'right'
        for bt in ('male', 'female'):
            J = skeleton(pose(anim, f, bt), bt)
            g, dep, n, names = render_frame([add_body, add_head], J, yaw, hurt)
            for k, im in face_imgs(J, yaw, hurt, dep, bt == 'female').items(): sh.put(f'{bt}_{k}', im, row, col, L)
            if hairs:
                for h in ALL_HAIRS:
                    if h in HAIRS[bt] or (ONLY and h not in ONLY): continue
                    g2, dep2, n2, nm2 = render_frame([add_body, add_head, lambda sc, J, h=h: add_hair2(sc, J, h)], J, yaw, hurt)
                    sh.put(f'{bt}_hair_{h}', paint(g2, dep2, n2, nm2, TINT, {'hair'}), row, col, L)
        print(anim, d, f, flush=True)
    sh.save()
    meta = {'hair': {bt: [h for h in ALL_HAIRS] for bt in ('male', 'female')}, 'eyesStyles': EYES, 'marks': MARKS, 'base': {}}
    for bt in ('male', 'female'):
        meta['base'][bt] = {'hair': {h: [{'f': f'{bt}_hair_{h}.png', 'z': 120}] for h in ALL_HAIRS},
                            'eyeSt': {st: [{'f': f'{bt}_iris_{st}.png', 'z': 104, 'g': 'iris'}, {'f': f'{bt}_eyes_{st}.png', 'z': 105}] for st in EYES},
                            'brows': [{'f': f'{bt}_brows.png', 'z': 106}], 'marks': {mk: [{'f': f'{bt}_{mk}.png', 'z': 103}] for mk in MARKS}}
    json.dump(meta, open(OUT + 'faces_meta.json', 'w'))

ONLY = [a[5:] for a in sys.argv if a.startswith('only=')]
if __name__ == '__main__':
    build(quick='quick' in sys.argv, hairs='nohair' not in sys.argv)
