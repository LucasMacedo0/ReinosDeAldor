"""Asas de anjo em pixel art (arte original). Gera assets/cos/asa_celeste.png:
linhas = vista (0 frente: lado de dentro, 1 costas: lado de fora); colunas = 4 quadros de bater as asas."""
import math, sys, numpy as np
from PIL import Image, ImageDraw
SS = 4; W, H = 120, 96          # tamanho final de cada quadro (as duas asas)
PAL = {0: [(0x74, 0x70, 0x92), (0xa8, 0xa5, 0xc6), (0xc9, 0xc7, 0xe0), (0xe3, 0xe2, 0xf2), (0xf8, 0xf8, 0xfd)],   # frente: lavanda
       1: [(0x6a, 0x62, 0x58), (0xb8, 0xb0, 0x9c), (0xd8, 0xd2, 0xbe), (0xee, 0xea, 0xdc), (0xff, 0xfe, 0xf6)]}   # costas: creme
OUT = {0: (0x4a, 0x46, 0x60), 1: (0x5a, 0x52, 0x48)}
def wing(view, flap):
    """uma asa (a direita), em supersample; devolve imagem de tons 0..4 (255 = vazio)"""
    w, h = W // 2 * SS, H * SS; im = Image.new('L', (w, h), 255); d = ImageDraw.Draw(im); OL = 0 if view == 0 else 1
    sx, sy = 3 * SS, 40 * SS                       # ombro
    rot = math.radians(-8 + flap * 8)
    def P(x, y):   # gira em volta do ombro
        x, y = x * SS, y * SS; c, s = math.cos(rot), math.sin(rot); return (sx + x * c - y * s, sy + x * s + y * c)
    # borda de ataque: sobe do ombro, faz o arco e desce no ombro externo
    edge = [(0, 0), (5, -13), (12, -24), (20, -30), (28, -31), (34, -27), (38, -20), (41, -11)]
    def feather(root, ang, L, wid, tone, shade=True):
        a = math.radians(ang); dx, dy = math.cos(a), math.sin(a); px, py = -dy, dx; x0, y0 = root
        pts = [(x0 + px * wid, y0 + py * wid), (x0 + dx * L * .55 + px * wid * 1.05, y0 + dy * L * .55 + py * wid * 1.05), (x0 + dx * L, y0 + dy * L),
               (x0 + dx * L * .55 - px * wid * .9, y0 + dy * L * .55 - py * wid * .9), (x0 - px * wid, y0 - py * wid)]
        d.polygon([P(*p) for p in pts], fill=tone, outline=OL, width=SS)
        if shade:   # metade de sombra (lado de dentro da pena)
            pts2 = [(x0, y0), (x0 + dx * L * .55, y0 + dy * L * .55), (x0 + dx * L, y0 + dy * L), (x0 + dx * L * .55 - px * wid * .9, y0 + dy * L * .55 - py * wid * .9), (x0 - px * wid, y0 - py * wid)]
            d.polygon([P(*p) for p in pts2], fill=max(0, tone - 1)); d.line([P(*p) for p in pts[1:4]], fill=OL, width=SS)
        d.line([P(x0, y0), P(x0 + dx * L * .9, y0 + dy * L * .9)], fill=max(0, tone - 2) if view == 0 else tone + 1 if tone < 4 else 4, width=1)
    def along(u):
        n = len(edge) - 1; t = u * n; i = min(n - 1, int(t)); f = t - i; (a, b), (c, e) = edge[i], edge[i + 1]; return (a + (c - a) * f, b + (e - b) * f)
    # primárias (compridas, penduradas para baixo e para fora)
    for k in range(12):
        t = k / 11; u = .3 + .7 * t; r = along(u); L = 26 + 24 * t - 6 * t ** 4; ang = 100 - 26 * t; feather((r[0] - 1.5, r[1] + 3), ang, L, 3.1, 2 if view == 0 else 3)
    # secundárias (mais curtas, perto das costas)
    for k in range(9):
        u = .05 + k / 8 * .55; r = along(u); L = 16 + 16 * u; ang = 98 - 16 * u; feather((r[0] - 1, r[1] + 6), ang, L, 3.2, 3)
    # coberteiras (escamas perto do arco)
    for row, (off, L, wid, tone) in enumerate(((10, 10, 3, 3), (5, 8, 2.8, 4), (1, 6, 2.6, 4))):
        for k in range(11 - row * 2):
            u = .03 + k / (10 - row * 2) * .9; r = along(u); feather((r[0] - .5, r[1] + off * .55 + 1), 100 - 22 * u, L, wid, tone, shade=row < 2)
    # osso do arco
    d.line([P(*e) for e in edge[:6]], fill=4, width=3 * SS // 2)
    return im
def frame(view, flap):
    half = wing(view, flap).resize((W // 2, H), Image.NEAREST)
    a = np.array(half); full = np.concatenate([a[:, ::-1], a], 1)
    pal = PAL[view]; rgba = np.zeros((H, W, 4), np.uint8); m = full < 255
    for t in range(5): rgba[full == t] = (*pal[t], 255)
    # contorno de 1 pixel
    o = np.zeros_like(m); o[1:] |= m[:-1]; o[:-1] |= m[1:]; o[:, 1:] |= m[:, :-1]; o[:, :-1] |= m[:, 1:]; o &= ~m
    rgba[o] = (*OUT[view], 255)
    # junção no meio (só de frente) — a peça que prende nas costas
    if view == 0:
        cx = W // 2; y0 = 26; rgba[y0:y0 + 12, cx - 4:cx + 4] = (*pal[3], 255); rgba[y0:y0 + 12, cx - 5] = (*OUT[0], 255); rgba[y0:y0 + 12, cx + 4] = (*OUT[0], 255); rgba[y0, cx - 5:cx + 5] = (*OUT[0], 255); rgba[y0 + 11, cx - 5:cx + 5] = (*OUT[0], 255); rgba[y0 + 3:y0 + 9, cx - 1:cx + 1] = (*pal[1], 255)
    return rgba
if __name__ == '__main__':
    flaps = [0, 1, 2, 1]; sheet = np.zeros((H * 2, W * 4, 4), np.uint8)
    for v in (0, 1):
        for i, f in enumerate(flaps): sheet[v * H:(v + 1) * H, i * W:(i + 1) * W] = frame(v, f)
    Image.fromarray(sheet).save(sys.argv[1])
    if len(sys.argv) > 2:
        bg = Image.new('RGBA', (W * 4, H * 2), (110, 110, 110, 255)); bg.alpha_composite(Image.fromarray(sheet)); bg.resize((W * 4 * 3, H * 2 * 3), Image.NEAREST).save(sys.argv[2])
