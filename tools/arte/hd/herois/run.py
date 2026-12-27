"""roda os geradores das camadas em escala K. uso: K=2 python3 run.py <modulo> [args]"""
import sys, os, numpy as np
from PIL import Image
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '../../r3d')))
K = int(os.environ.get('K', '1')); SUAVE = int(os.environ.get('SUAVE', '0')); OUT = os.environ['OUTD'].rstrip('/') + '/'
import core
core.Scene.render.__defaults__ = (128 * K, 128 * K, 2.0 * K, 32.0, 60.0, 30.0)
if SUAVE:
    CENTROS = np.array([.34, .485, .61, .735, .91, 1.12])
    def paint(groups_px, dep, n, names, mats, want, outline=True, base_scene_mask=None):
        H, W = groups_px.shape; img = np.zeros((H, W, 4), np.uint8); hit = groups_px >= 0
        P = np.pad(dep, 1, constant_values=1e9); G = np.pad(groups_px, 1, constant_values=-1)
        for gi, name in enumerate(names):
            if name not in want: continue
            m = groups_px == gi
            if not m.any(): continue
            R, metal = mats[name][:2]; grain = mats[name][2] if len(mats[name]) > 2 else 0
            nn = core.facetize(n) if name.startswith(core.FACET) else n
            lvv = core.light_value(nn, metal)
            if grain: lvv = lvv + (core.GRAIN[:H, :W] - .5) * grain
            lv = np.interp(lvv, CENTROS[:len(R)], np.arange(len(R)))
            if name in core.STRANDS:
                phi = np.arctan2(n[..., 0], n[..., 2]); st = ((phi * 3.4 + n[..., 1] * 1.3) % 1.0) < .3
                lv = np.where(st, lv - .8, lv)
            closer = np.zeros_like(m); seam = np.zeros_like(m)
            for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                nb = P[1 + dy:H + 1 + dy, 1 + dx:W + 1 + dx]; ng = G[1 + dy:H + 1 + dy, 1 + dx:W + 1 + dx]
                closer |= (nb < dep - 2.2); seam |= (ng >= 0) & (ng != gi) & (nb < dep - .35)
            lv = np.clip(np.where(closer | seam, lv - 1.8, lv), 0, len(R) - 1)
            Ra = np.array(R, float); col = np.stack([np.interp(lv, np.arange(len(R)), Ra[:, c]) for c in range(4)], -1).astype(np.uint8)
            if outline:
                Ph = np.pad(hit, 1); edge = ~(Ph[:-2, 1:-1] & Ph[2:, 1:-1] & Ph[1:-1, :-2] & Ph[1:-1, 2:])
                col = np.where((edge & m)[..., None], np.array([int(c * .55) for c in R[0][:3]] + [255], np.uint8), col)
            img[m] = col[m]
        return img
    core.paint = paint
import chars3d as C
C.OUT = OUT; os.makedirs(OUT + 'layers', exist_ok=True)
def put(s, name, im, row, col, also_left=False):
    c = 64 * K
    if name not in s.sh: s.sh[name] = Image.new('RGBA', (13 * c, 17 * c))
    p = Image.fromarray(im, 'RGBA')
    if p.width != c: p = p.resize((c, c), Image.NEAREST)
    s.sh[name].paste(p, (col * c, row * c))
    if also_left: s.sh[name].paste(p.transpose(Image.FLIP_LEFT_RIGHT), (col * c, (row - 2) * c))
def save(s):
    for n, im in s.sh.items():
        if im.getbbox(): im.save(C.OUT + 'layers/' + n + '.png')
C.Sheets.put = put; C.Sheets.save = save
_ei = C.eyes_img
C.eyes_img = lambda J, yaw, hurt, dep, fem: _ei(J, yaw, hurt, dep[::K, ::K], fem)
mod = sys.argv[1]
if os.environ.get('W2', '1') == '1': import weapons2
if mod == 'chars':
    if __name__ == '__main__': C.build_all()
elif mod == 'genders':
    import genders; genders.OUT = OUT; genders.build()
elif mod == 'faces':
    sys.argv = ['x']
    import faces; faces.OUT = OUT; _fi = faces.face_imgs
    faces.face_imgs = lambda J, yaw, hurt, dep, fem: _fi(J, yaw, hurt, dep[::K, ::K], fem)
    faces.build()
elif mod == 'new':
    import newclasses as N
    for cls in N.CL:
        for bt in ('male', 'female'):
            sh = C.Sheets()
            for (anim, d, f, row, col, hurt) in C.all_frames():
                L, _ = N.frame_layers(cls, bt, anim, f, d, hurt)
                for k in L: sh.put(k, L[k], row, col, d == 'right')
            for k, z, g in N.PARTS:
                if k in sh.sh and sh.sh[k].getbbox(): sh.sh[k].save(OUT + f'layers/{cls}_{bt}_{k}.png')
