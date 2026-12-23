"""Ícones da guilda em alta resolução (v61): os mesmos modelos 3D do atlas, com 160 px e bordas suaves.
uso: python3 icones_hd.py saida.webp saida.json"""
import sys, os, json, time, numpy as np
from PIL import Image, ImageFilter, ImageChops
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import icons3d as I, icons_misc as M, icons_ui as U
L = ['wolf-head', 'crown', 'eagle-emblem', 'crossed-swords', 'castle', 'fire', 'star-medal', 'moon', 'sun', 'paw', 'fox-head', 'death-skull', 'thor-hammer', 'winged-sword', 'oak', 'rose', 'snowflake', 'lightning-arc', 'charging-bull', 'holy-grail', 'visored-helm', 'cut-diamond', 'triple-yin', 'trophy-cup', 'magic-portal', 'shop', 'scroll-unfurled', 'two-coins']
G = 480; N = 160
R0 = I.render_icon; I.render_icon = lambda fn, mats, scale=1.0, size=None: R0(fn, mats, scale, G)
if __name__ == '__main__':
    I.shadowed = lambda im: im; im = {}; p = I.PALS['aco']; W = {'thor-hammer': I.WEAPONS['guardiao'][1], 'holy-grail': I.WEAPONS['sacerdotisa'][1], 'visored-helm': I.ARMOR['elmo'][1][1]}
    for n in L:
        if n in W: im[n] = I.render_icon(lambda sc: W[n](sc, p), I.mats_for(p))
        elif n == 'cut-diamond': fn, ex = M.make_gem('rubi', 2); im[n] = I.render_icon(fn, M.mats_from(ex))
        elif n in U.D or n in M.D: fn, ex = (U.D.get(n) or M.D.get(n)); im[n] = I.render_icon(fn, M.mats_from(ex))
        else: print('falta', n)
    L = [n for n in L if n in im]; S = Image.new('RGBA', (N * 7, N * ((len(L) + 6) // 7)))
    for i, n in enumerate(L):
        a = Image.fromarray(im[n], 'RGBA'); a = a.filter(ImageFilter.MedianFilter(5)); bb = a.getbbox(); a = a.crop(bb); k = 140 / max(a.size); p = np.asarray(a).astype(float); p[..., :3] *= p[..., 3:] / 255; a = Image.fromarray(p.astype('uint8'), 'RGBA').resize((round(a.width * k), round(a.height * k)), Image.LANCZOS); q = np.asarray(a).astype(float); q[..., :3] = np.clip(q[..., :3] * 255 / np.maximum(q[..., 3:], 1), 0, 255); a = Image.fromarray(q.astype('uint8'), 'RGBA')
        c = Image.new('RGBA', (N, N)); c.paste(a, ((N - a.width) // 2, (N - a.height) // 2)); S.paste(c, (i % 7 * N, i // 7 * N))
    S.save(sys.argv[1], 'WEBP', quality=92, alpha_quality=96, method=6); json.dump(L, open(sys.argv[2], 'w')); b = Image.new('RGBA', S.size, (58, 48, 38, 255)); b.alpha_composite(S); b.convert('RGB').save('/tmp/hd.png'); print(len(L), S.size, os.path.getsize(sys.argv[1]) // 1024, 'KB')
