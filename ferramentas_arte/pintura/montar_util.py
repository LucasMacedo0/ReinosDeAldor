"""Partes de montar.py que também servem para o catálogo novo."""
import os
from casas import *
def pads(im, bx, by, lw, lh):
    """im com caixa lógica em (bx,by,lw,lh) → recorta o que sobra e devolve (im, [e,c,d,b])"""
    a, b, c, d = im.getbbox(); a = min(a, bx); b = min(b, by); c = max(c, bx + lw); d = max(d, by + lh); return im.crop((a, b, c, d)), [int(round(q)) for q in (bx - a, by - b, c - bx - lw, d - by - lh)]
def novo(im, foot, lw, lh, somb=True, **k):
    """modelo novo: pé no centro embaixo da caixa lógica"""
    W, H = im.size; i2 = sombra_chao(im, foot, **k) if somb else im; return pads(i2, (W - lw) // 2, H - foot + 1 - lh, lw, lh)
def atlas(S, AW, png, webp=None):
    R = {}; x = y = rh = 0; it = sorted(S.items(), key=lambda q: -q[1][0].height); pos = {}
    for k, (im, lw, lh, p) in it:
        if x + im.width > AW: x = 0; y += rh + 2; rh = 0
        pos[k] = (x, y); R[k] = [x + p[0], y + p[1], int(lw), int(lh)] + (list(p) if any(p) else []); x += im.width + 2; rh = max(rh, im.height)
    A = Image.new('RGBA', (AW, y + rh)); [A.paste(S[k][0], pos[k]) for k in S]; A.save(png, 'WEBP', quality=90, alpha_quality=96, method=6); print(png, A.size, os.path.getsize(png) // 1024, 'KB'); return R
