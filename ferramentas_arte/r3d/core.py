"""Núcleo do pipeline 3D → pixel art (código original de Reinos de Aldor)."""
import subprocess, math, numpy as np
BIN = '/home/claude/arte/r3d/sdf'
I3 = np.eye(3)

def rot_x(a):
    c, s = math.cos(a), math.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def rot_y(a):
    c, s = math.cos(a), math.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def rot_z(a):
    c, s = math.cos(a), math.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def look_axis(d):
    """matriz cujo eixo Y local aponta na direção d (para cilindros/caixas alongadas)"""
    d = np.asarray(d, float); n = np.linalg.norm(d); y = d / n if n > 1e-6 else np.array([0, 1, 0.])
    t = np.array([0, 0, 1.]) if abs(y[2]) < .9 else np.array([1, 0, 0.])
    x = np.cross(y, t); x /= np.linalg.norm(x); z = np.cross(x, y); return np.stack([x, y, z], 1)

class Scene:
    def __init__(s): s.groups = []; s.gid = {}; s.prims = []
    def group(s, name, k=0.0):
        if name not in s.gid: s.gid[name] = len(s.groups); s.groups.append((name, k))
        return s.gid[name]
    def _add(s, t, g, a, b=(0, 0, 0), r=(0, 0, 0), rr=0, M=I3, sub=0, k=None):
        gi = s.group(g, k if k is not None else 0.0); s.prims.append((t, gi, sub, tuple(a), tuple(b), tuple(r), rr, tuple(np.asarray(M, float).reshape(-1))))
    def sphere(s, g, c, r, **kw): s._add(0, g, c, r=(r, 0, 0), **kw)
    def ell(s, g, c, rad, M=I3, **kw): s._add(1, g, c, r=rad, M=M, **kw)
    def cone(s, g, a, b, ra, rb=None, **kw): s._add(2, g, a, b, r=(ra, ra if rb is None else rb, 0), **kw)
    def pcone(s, g, a, b, ra, rb, **kw): s._add(6, g, a, b, r=(ra, rb, 0), **kw)
    def box(s, g, c, half, rr=0.3, M=I3, **kw): s._add(3, g, c, r=half, rr=rr, M=M, **kw)
    def torus(s, g, c, R, r, M=I3, **kw): s._add(4, g, c, r=(R, r, 0), M=M, **kw)
    def cyl(s, g, c, ra, h, rr=0.2, M=I3, **kw): s._add(5, g, c, r=(ra, h, 0), rr=rr, M=M, **kw)
    def transform(s, M, t=(0, 0, 0), pivot=(0, 0, 0)):
        """gira tudo (M) em volta de pivot e desloca por t"""
        M = np.asarray(M, float); pv = np.asarray(pivot, float); out = []
        for (tp, g, sb, a, b, r, rr, m) in s.prims:
            a2 = M @ (np.array(a) - pv) + pv + t; b2 = M @ (np.array(b) - pv) + pv + t if tp in (2, 6) else np.array(b)
            m2 = M @ np.array(m).reshape(3, 3); out.append((tp, g, sb, tuple(a2), tuple(b2), r, rr, tuple(m2.reshape(-1))))
        s.prims = out
    def scale(s, k, pivot=(0, 0, 0)):
        pv = np.asarray(pivot, float); out = []
        for (tp, g, sb, a, b, r, rr, m) in s.prims:
            a2 = (np.array(a) - pv) * k + pv; b2 = (np.array(b) - pv) * k + pv if tp in (2, 6) else np.array(b)
            out.append((tp, g, sb, tuple(a2), tuple(b2), tuple(np.array(r) * k), rr * k, m))
        s.prims = out
    def render(s, W=128, H=128, S=2.0, OX=32.0, OY=60.0, EL=30.0):
        txt = [f'{W} {H} {S} {OX} {OY} {EL}', str(len(s.groups))] + [f'{k}' for _, k in s.groups] + [str(len(s.prims))]
        for (tp, g, sb, a, b, r, rr, m) in s.prims:
            txt.append(' '.join(str(x) for x in (tp, g, sb, *[f'{v:.4f}' for v in (*a, *b, *r, rr, *m)])))
        out = subprocess.run([BIN], input='\n'.join(txt).encode(), capture_output=True).stdout
        return np.frombuffer(out, np.float32).reshape(H, W, 6), [n for n, _ in s.groups]

# ------------------------------------------------------------------ luz e paleta
LIGHT = np.array([-.55, .78, .62]); LIGHT /= np.linalg.norm(LIGHT)
EL = math.radians(30); VIEW = np.array([0, math.sin(EL), math.cos(EL)])
HALF = LIGHT + VIEW; HALF /= np.linalg.norm(HALF)
def light_value(n, metal=0.0):
    d = np.clip((n * LIGHT).sum(-1), -1, 1)
    v = .30 + .62 * np.clip(d * .8 + .2, 0, 1) + .08 * np.clip(n[..., 1], 0, 1)
    rim = np.clip(1 - (n * VIEW).sum(-1), 0, 1) ** 3 * .12
    v = v + rim
    if metal: v = v + metal * np.clip((n * HALF).sum(-1), 0, 1) ** 28 * .9
    return v
def levels(v, n=6):
    th = [.42, .55, .67, .80, 1.02]
    return np.digitize(v, th[:n - 1])

def ramp(base, n=6, hue_shift=True):
    """rampa de cor com sombras frias e luzes quentes (estilo pixel art)"""
    r, g, b = [c / 255 for c in base]; out = []
    for i in range(n):
        t = i / (n - 1); k = .42 + t * .9
        rr, gg, bb = r * k, g * k, b * k
        if hue_shift: rr += (t - .55) * .10; gg += (t - .55) * .04; bb += (.55 - t) * .10
        if i == n - 1: rr, gg, bb = rr + (1 - rr) * .25, gg + (1 - gg) * .25, bb + (1 - bb) * .2
        out.append(tuple(int(np.clip(c, 0, 1) * 255) for c in (rr, gg, bb)) + (255,))
    return out
# cinzas absolutos: no jogo, cor final = cor escolhida × (cinza/128); acima de 128 clareia para o branco
GRAYR = [(40, 40, 40, 255), (66, 66, 66, 255), (94, 94, 94, 255), (128, 128, 128, 255), (152, 152, 152, 255), (190, 190, 190, 255)]

def reduce2(buf, prio=()):
    """2×2 → 1 pixel: cobertura, grupo da maioria, normal média, menor profundidade.
    grupos em 'prio' (armas, enfeites finos) vencem se forem a amostra mais à frente"""
    H, W, _ = buf.shape; b = buf.reshape(H // 2, 2, W // 2, 2, 6).transpose(0, 2, 1, 3, 4).reshape(H // 2, W // 2, 4, 6)
    hit = b[..., 0] >= 0; cnt = hit.sum(-1)
    g = b[..., 0].astype(int); out_g = np.full((H // 2, W // 2), -1)
    for k in range(4):
        cand = g[..., k]; same = ((g == cand[..., None]) & hit).sum(-1)
        better = hit[..., k] & (same >= 2) | (hit[..., k] & (cnt == 1))
        out_g = np.where((out_g < 0) & better, cand, out_g)
    out_g = np.where(cnt >= 2, out_g, -1)
    if len(prio):
        dd = np.where(hit, b[..., 1], 1e9); fi = dd.argmin(-1); fg = np.take_along_axis(g, fi[..., None], -1)[..., 0]
        isp = np.isin(fg, list(prio)) & (cnt >= 1)
        out_g = np.where(isp, fg, out_g)
    sel = hit & (g == out_g[..., None]); w = sel.sum(-1).clip(1)
    n = (b[..., 2:5] * sel[..., None]).sum(2) / w[..., None]; nn = np.linalg.norm(n, axis=-1, keepdims=True).clip(1e-6); n = n / nn
    dep = np.where(sel, b[..., 1], 1e9).min(-1)
    return out_g, dep, n

STRANDS = {'hair', 'beard'}
GRAIN = np.random.default_rng(7).random((1024, 1024))
FACET = ('gc', 'gem', 'cry', 'g_gc', 'g_cry')
def facetize(n, steps_a=8, steps_e=5):
    phi = np.arctan2(n[..., 0], n[..., 2]); th = np.arcsin(np.clip(n[..., 1], -1, 1))
    phi = np.round(phi / (2 * np.pi / steps_a)) * (2 * np.pi / steps_a) + .2; th = np.round(th / (np.pi / 2 / steps_e)) * (np.pi / 2 / steps_e)
    return np.stack([np.cos(th) * np.sin(phi), np.sin(th), np.cos(th) * np.cos(phi)], -1)
def paint(groups_px, dep, n, names, mats, want, outline=True, base_scene_mask=None):
    """pinta os pixels dos grupos 'want' com suas rampas; contorno escuro na borda,
    linha entre peças diferentes e em quinas de profundidade; fios no cabelo"""
    H, W = groups_px.shape; img = np.zeros((H, W, 4), np.uint8)
    hit = groups_px >= 0
    P = np.pad(dep, 1, constant_values=1e9); G = np.pad(groups_px, 1, constant_values=-1)
    for gi, name in enumerate(names):
        if name not in want: continue
        m = groups_px == gi
        if not m.any(): continue
        R, metal = mats[name][:2]; grain = mats[name][2] if len(mats[name]) > 2 else 0
        nn = facetize(n) if name.startswith(FACET) else n
        lvv = light_value(nn, metal)
        if grain: lvv = lvv + (GRAIN[:H, :W] - .5) * grain
        lv = levels(lvv, len(R))
        if name in STRANDS:
            phi = np.arctan2(n[..., 0], n[..., 2]); st = ((phi * 3.4 + n[..., 1] * 1.3) % 1.0) < .3
            lv = np.where(st & (lv > 0) & (lv < len(R) - 1), lv - 1, lv)
        closer = np.zeros_like(m); seam = np.zeros_like(m)
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            nb = P[1 + dy:H + 1 + dy, 1 + dx:W + 1 + dx]; ng = G[1 + dy:H + 1 + dy, 1 + dx:W + 1 + dx]
            closer |= (nb < dep - 2.2); seam |= (ng >= 0) & (ng != gi) & (nb < dep - .35)
        lv = np.where(closer, np.maximum(lv - 2, 0), lv)
        lv = np.where(seam & ~closer, np.maximum(lv - 2, 0), lv)
        col = np.array(R, np.uint8)[np.clip(lv, 0, len(R) - 1)]
        if outline:
            Ph = np.pad(hit, 1)
            edge = ~(Ph[:-2, 1:-1] & Ph[2:, 1:-1] & Ph[1:-1, :-2] & Ph[1:-1, 2:])
            dark = np.array([int(c * .55) for c in R[0][:3]] + [255], np.uint8)
            col = np.where((edge & m)[..., None], dark, col)
        img[m] = col[m]
    return img
