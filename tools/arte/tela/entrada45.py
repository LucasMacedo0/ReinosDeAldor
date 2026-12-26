"""Imagem da tela de entrada (v45): pôr do sol, castelo de Aldor, lago e cinco heróis de costas. Pintada em 640×360 e ampliada 3× (pixel art).
uso: entrada45.py <pasta do jogo>  → assets/ui/entrada.webp"""
import sys, os, json, re, math, numpy as np, cv2
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'r3d')); import fxsim45 as S
J = sys.argv[1]; W, H = 640, 360; F = np.float32; hx = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], F); g = np.random.default_rng(4); N1 = lambda *a: S.noise(*a).ravel()
Y, X = np.mgrid[0:H, 0:W].astype(F); HZ = 236; SX, SY = 232, 206
def grad(t, L): xs = [a for a, _ in L]; return np.stack([np.interp(t, xs, [hx(c)[k] for _, c in L]) for k in range(3)], -1).astype(F)
bay = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], F) / 16 - .5; D = np.tile(bay, (H // 4 + 1, W // 4 + 1))[:H, :W]
def faixa(im, n=26): return np.clip(np.round((im + D[..., None] * 255 / n * .9) / (255 / n)) * (255 / n), 0, 255)
# céu
im = grad(Y / HZ, [(0, '#120f34'), (.22, '#2a1d5a'), (.45, '#5a2a78'), (.64, '#a63e7c'), (.80, '#e8686a'), (.92, '#ffa45c'), (1, '#ffd98a')])
r = np.hypot(X - SX, (Y - SY) * 1.05); im += np.exp(-(r / 120) ** 1.3)[..., None] * (hx('#ffdf9a') - 60) * .55; im = np.where((r < 34)[..., None], grad(np.clip((Y - SY + 34) / 68, 0, 1), [(0, '#fff8d8'), (1, '#ffd070')]), im)
for i in range(150):
    x, y = int(g.uniform(0, W)), int(g.uniform(0, 120) ** 1.0); a = max(0, 1 - y / 125) * g.uniform(.3, 1); im[y, x] = im[y, x] * (1 - a) + 255 * a
    if g.random() < .08 and 2 < x < W - 2 and y > 2: im[y, x - 1:x + 2] = im[y, x - 1:x + 2] * .5 + 120; im[y - 1:y + 2, x] = im[y - 1:y + 2, x] * .5 + 120
# nuvens iluminadas por baixo
for k, (y0, esp, sx, sy, th, op) in enumerate(((62, 40, 34, 9, .60, .75), (118, 34, 42, 8, .56, .9), (165, 26, 52, 6, .52, .95), (196, 18, 60, 4, .52, .9))):
    n = S.noise(X / sx + k * 21, Y / sy + k * 13, k + .3, 5); n2 = S.noise(X / sx + k * 21, (Y + 4) / sy + k * 13, k + .3, 5); m = n - th - np.abs(Y - y0) / esp * .32; lit = np.clip((n - n2) * 5 + .5 + np.exp(-r / 150) * .35, 0, 1); al = np.clip(m * 16, 0, 1) * op; c = grad(lit, [(0, ['#241a4e', '#4a2468', '#7a3070', '#b04868'][k]), (.5, ['#5a3480', '#9a4080', '#e06a70', '#ff9a68'][k]), (1, ['#b05a9a', '#ff9a78', '#ffd08a', '#fff0b0'][k])]); im = im * (1 - al[..., None]) + c * al[..., None]
# montanhas
def serra(y0, amp, esc, sd, L, neve=0):
    global im; q = N1(X[0] / esc + sd, X[0] * 0 + sd * 3, 1, 5); top = y0 - amp * (q - .2) * (1 + .5 * np.sin(X[0] / 97 + sd)); a = Y > top; f = S.noise(X / 9 + sd + (Y - top) * .10, Y / 15 + sd, 2, 4); dl = S.noise((X + 6) / esc + sd, X * 0 + sd * 3, 1, 4) - S.noise((X - 6) / esc + sd, X * 0 + sd * 3, 1, 4); luz = np.clip(.45 + (dl * 6) * np.sign(SX - X) * -1 * .5 + (f - .5) * .9 - (Y - top) / 130, 0, 1); c = grad(luz, L)
    if neve: sn = (Y - top) < (10 + 26 * f) * (amp / 60); c = np.where((sn & (f > .38))[..., None], grad(luz, [(0, '#6a4a92'), (.5, '#d07a98'), (1, '#ffd8b0')]), c)
    im = np.where(a[..., None], c, im)
serra(224, 92, 62, 3, [(0, '#3a2266'), (.5, '#6e3678'), (1, '#c86880')], 1); serra(236, 58, 38, 9, [(0, '#2a1a52'), (.5, '#4c2864'), (1, '#8a4470')], 1); serra(243, 26, 22, 14, [(0, '#1c1440'), (1, '#4a2858')])
im = faixa(im); C = Image.fromarray(im.astype(np.uint8)).convert('RGBA')
# castelo no monte
ca = Image.open(sys.argv[2] if len(sys.argv) > 2 else J + '/assets/castelo.webp').convert('RGBA'); k = 168 / ca.height; ca = ca.resize((int(ca.width * k), 168), Image.LANCZOS); q = np.array(ca).astype(F); lum = (q[..., :3] * [.3, .55, .15]).sum(-1) / 255; jan = (q[..., 0] > 200) & (q[..., 1] > 150) & (q[..., 2] < 140); bx = np.arange(ca.width)[None, :] / ca.width; luz = np.clip(lum * 1.15 + (bx - .5) * -.0, 0, 1); c = grad(luz, [(0, '#140e30'), (.3, '#2e1c50'), (.6, '#6a3868'), (.85, '#c8686a'), (1, '#ffc890')]); c = np.where(jan[..., None], hx('#ffe27a'), c); al = (q[..., 3] > 120)
b = al & ~np.roll(al, 1, 1); b2 = al & ~np.roll(al, -1, 1); c[b2] = c[b2] * .4 + hx('#ffb070') * .6; ca = Image.fromarray(np.dstack([c, al * 255]).astype(np.uint8), 'RGBA'); CX = 336; C.alpha_composite(ca, (CX - ca.width // 2, 246 - 168))
# dragão ao longe
fx = json.loads(re.search(r'FXA = (\{.*?\});', open(J + '/js/data/fxatlas.js').read()).group(1)); A_ = Image.open(J + '/assets/fx/efeitos.webp').convert('RGBA'); x, y, w, h, n = fx['dragao']
for i, (px, py, z, fl) in enumerate(((92, 44, .62, 0), (512, 70, .34, 1), (150, 92, .22, 0))): d = A_.crop((x + w * (2 + i), y, x + w * (3 + i), y + h)); d = d.resize((int(w * z), int(h * z)), 1); a = np.array(d)[..., 3] > 110; v = np.array(d)[..., 0:1].astype(F) / 255; o = np.dstack([hx('#1a1038') * (1 - v * .6) + hx('#c8507a') * v * .6, a * 255]).astype(np.uint8); d = Image.fromarray(o, 'RGBA'); C.alpha_composite(d.transpose(0) if fl else d, (px, py))
# lago: reflexo ondulado
im = np.array(C.convert('RGB')).astype(F); LY = 246
for y_ in range(LY, H): dy = y_ - LY; s = int(LY - 1 - dy * 1.05); s = max(0, s); of = int(round(math.sin(dy * .9) * (1 + dy * .05) + math.sin(dy * .37 + 2) * 1.5)); im[y_] = np.roll(im[s], of, 0) * .62 + hx('#2a1650') * .30
n = S.noise(X / 34, Y / 2.2, 3, 4); br = (Y > LY) & (n > .70 - np.exp(-np.abs(X - SX) / 46) * .26); im = np.where(br[..., None], im * .35 + hx('#ffd08a') * .65 * np.clip(1.15 - (Y - LY)[..., None] / 130, .25, 1), im); im[LY:LY + 1] = im[LY:LY + 1] * .5 + hx('#ffb878') * .5
# margem e penhasco da frente
q = N1(X[0] / 26 + 5, X[0] * 0 + 9, 1, 5); topo = 312 + (q - .5) * 16 + np.clip((X[0] - 420) / 220, 0, 1) * -26 + np.clip((40 - X[0]) / 40, 0, 1) * -14; a = Y > topo; f = S.noise(X / 8, Y / 5, 5, 4); lz = np.clip(.9 - (Y - topo) / 9 + (f - .5) * .8, 0, 1); c = grad(lz, [(0, '#0c0a20'), (.35, '#1a1434'), (.7, '#3a2448'), (1, '#c86a5a')]); im = np.where(a[..., None], c, im)
for i in range(620):   # capim
    x = int(g.uniform(0, W)); t = int(topo[x]); hh = int(g.uniform(2, 8)); lean = g.uniform(-1, 1); cor = hx('#1a1434') if g.random() < .6 else hx('#7a3c50')
    for j in range(hh): xx = int(x + lean * j * .5); (im.__setitem__((max(0, t - j + 1), min(W - 1, max(0, xx))), cor * (1 - j / hh) + (hx('#ff9a68') if cor[0] > 60 else cor) * (j / hh)))
C = Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)).convert('RGBA')
# heróis de costas: peças reais do jogo, com a luz do sol na borda
PK = json.loads(re.search(r'Object\.assign\(PACOTE, (\{.*?\})\);', open(J + '/js/data/trajes41.js').read()).group(1)); ME = json.load(open(J + '/assets/chars/meta.json'))
import io
def folha(ch, i): a, o, t = PK['trajes/' + ch]; d = open(f'{J}/assets/trajes/{a}.webp', 'rb').read()[o:o + t]; im_ = Image.open(io.BytesIO(d)).convert('RGBA'); return im_.crop((0, i * 1088, 64, i * 1088 + 64))
HE = [('mag_julgamento', 'a_mago_l_julgamento', 0, 118, 2), ('sac_luz', 'a_sacerdotisa_l_luz', 1, 176, 2), ('gua_santificado', 'a_guardiao_l_santificado', 0, 246, 2), ('arq_senhor', 'a_arqueira_l_senhor', 0, 312, 2), ('mag_carmesim', 'a_mago_l_carmesim', 0, 370, 2)]
for tr, ar, fem, px, z in HE:
    b = Image.new('RGBA', (64, 64))
    for n in (folha(ar, fem) if 0 else None, folha(tr, fem * 3), folha(tr, fem * 3 + 1), folha(ar, fem)):
        if n: b.alpha_composite(n)
    q = np.array(b).astype(F); a = q[..., 3] > 100; v = q[..., :3]; esc = v * .62 + hx('#2a1650') * .16; b1 = a & ~np.roll(a, 1, 1) if px > SX else a & ~np.roll(a, -1, 1); top = a & ~np.roll(a, 1, 0); esc[b1] = esc[b1] * .35 + hx('#ffc080') * .75; esc[top] = esc[top] * .6 + hx('#ffb070') * .45; e = Image.fromarray(np.dstack([np.clip(esc, 0, 255), q[..., 3]]).astype(np.uint8), 'RGBA').resize((64 * z, 64 * z), 0); by = int(topo[px]) + 5
    sh = Image.new('RGBA', C.size); ImageDraw.Draw(sh).ellipse((px - 24, by - 5, px + 24, by + 3), fill=(6, 4, 18, 150)); C.alpha_composite(sh); C.alpha_composite(e, (px - 32 * z, by - 62 * z))
# vaga-lumes e brasas
im = np.array(C.convert('RGB')).astype(F)
for i in range(46): x, y = int(g.uniform(6, W - 6)), int(g.uniform(225, 345)); c = hx('#ffe58a'); im[y, x] = c; im[y - 1:y + 2, x - 1:x + 2] = np.maximum(im[y - 1:y + 2, x - 1:x + 2], im[y - 1:y + 2, x - 1:x + 2] * .6 + c * .28); im[y, x] = c
vg = np.clip(1.12 - np.hypot((X - W / 2) / W * 1.15, (Y - H / 2) / H * 1.1) ** 2 * .9, .55, 1); im *= vg[..., None]
os.makedirs(J + '/assets/ui', exist_ok=True); o = Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)); o.save(J + '/assets/ui/entrada.webp', lossless=True, method=6); o.resize((1920, 1080), 0).save('/tmp/pt/entrada.png'); print(os.path.getsize(J + '/assets/ui/entrada.webp') // 1024, 'KB')
