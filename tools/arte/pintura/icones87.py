"""Troca os ícones de arma da mochila (40×40 em assets/ui/icones.png) pelos desenhos da v87. uso: python3 icones87.py <pasta do jogo>"""
import sys, re, json, numpy as np
from PIL import Image, ImageFilter
from armas87 import um
G = sys.argv[1]; m = json.loads(re.search(r'map: (\{.*?\})', open(G + '/js/lib/pixicons.js').read())[1]); A = Image.open(G + '/assets/ui/icones.png').convert('RGBA')
MT = dict(ferro='t0', aco='t1', runico='t2', mitril='geada', celestial='divina', abissal='sombria', draconiano='dragao', primordial='t5')
CORTE = dict(guerreiro=(0, 300, 45), mago=(0, 190, 38), guardiao=(0, 230, 38), sacerdotisa=(0, 200, 38), necromante=(0, 190, 20), monge=(0, 300, 20), invocador=(0, 205, 34))
for c, (y0, y1, a) in CORTE.items():
    for k, t in MT.items():
        im, _ = um((c, t)); im = Image.fromarray(im).crop((0, y0, 196, y1)); p = np.asarray(im).astype(np.float32); p[..., :3] *= p[..., 3:] / 255; im = Image.fromarray(p.astype(np.uint8), 'RGBA').rotate(-a, resample=Image.BICUBIC, expand=True); im = im.crop(im.getbbox()); z = 38 / max(im.size); im = im.resize((max(1, round(im.width * z)), max(1, round(im.height * z))), Image.LANCZOS)
        p = np.asarray(im).astype(np.float32); al = p[..., 3:]; p[..., :3] = np.clip(p[..., :3] / np.maximum(al / 255, .02), 0, 255); p[..., 3] = np.where(al[..., 0] > 96, 255, np.where(al[..., 0] > 40, al[..., 0] * 1.2, 0)).clip(0, 255); im = Image.fromarray(p.astype(np.uint8), 'RGBA'); h = np.asarray(im)[..., 3] > 90; b = np.zeros((40, 40), bool); x, y = (40 - im.width) // 2, (40 - im.height) // 2; b[y:y + im.height, x:x + im.width] = h; o = b.copy(); o[1:] |= b[:-1]; o[:-1] |= b[1:]; o[:, 1:] |= b[:, :-1]; o[:, :-1] |= b[:, 1:]
        C = np.zeros((40, 40, 4), np.uint8); C[o & ~b] = (24, 16, 22, 230); C = Image.fromarray(C, 'RGBA'); C.alpha_composite(im, (x, y)); i = m[f'eq_arma_{c}_{k}']; A.paste(C, (i % 16 * 40, i // 16 * 40))
A.save(G + '/assets/ui/icones.png'); b = Image.new('RGBA', (640, 200), (60, 48, 40, 255)); b.alpha_composite(A.crop((0, 0, 640, 200))); b.resize((1920, 600), 0).convert('RGB').save('/tmp/a.png')
