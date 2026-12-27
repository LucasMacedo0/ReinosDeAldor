"""Monta personagens como o jogo faz (mesma regra de cor do js/engine/look.js)."""
import json, numpy as np
from PIL import Image
import os
D = os.environ.get('CHARS', '/home/claude/arte/chars3d/')
CACHE = {}
def lay(f): 
    if f not in CACHE: CACHE[f] = np.array(Image.open(D + 'layers/' + f).convert('RGBA')).astype(np.float32)
    return CACHE[f]
def tinted(f, hexc, mode='abs'):
    a = lay(f).copy()
    if not hexc: return a
    tr, tg, tb = [int(hexc[i:i + 2], 16) for i in (1, 3, 5)]
    m = a[..., 3] > 30; l = (a[..., 0] * .3 + a[..., 1] * .59 + a[..., 2] * .11) / 255
    if not m.any(): return a
    if mode == 'abs': k = l * 2
    else:
        mn, mx = l[m].min(), l[m].max(); rg = max(.05, mx - mn); k = .28 + (l - mn) / rg * 1.42
    out = a.copy(); lo = k <= 1; e = np.clip((k - 1) * .8, 0, 1)
    for i, t in enumerate((tr, tg, tb)): out[..., i] = np.where(lo, t * k, t + (255 - t) * e)
    out[..., 3] = a[..., 3]; return np.clip(out, 0, 255)
def build(meta, cls, look):
    C = meta['classes'][cls]; bt = C['bt']; b = meta['base'][bt]; L = []; md = meta.get('tint', 'norm')
    add = lambda lst, h=None: [L.append((e['z'], tinted(e['f'], h, md))) for e in lst]
    add(C.get('body', b['body'])[look.get('tone', 'light')]); add(C.get('head', b['head'])[look.get('tone', 'light')]); add(b['eyes'])
    hides = look.get('hat') and C.get('hideHair', cls in ('guerreiro', 'guardiao'))
    if not hides: add(b['hair'][look['hair']], look['hairC'])
    if bt == 'male' and look.get('beard'): add(b['beard'], look['hairC'])
    for e in C['layers']:
        if e['g'] in ('hat', 'hatfix') and not look.get('hat'): continue
        h = {'chest': look.get('chestC'), 'legs': look.get('legsC'), 'feet': look.get('feetC'), 'acc': look.get('accC')}.get(e['g'])
        if e['g'] == 'hat': h = look.get(C['hatTint'] + 'C') if C.get('hatTint') else (look.get('accC') if 'hatTint' not in C and cls in ('mago', 'necromante') else None)
        L.append((e['z'], tinted(e['f'], h, md)))
    out = Image.new('RGBA', (832, 1088))
    for z, a in sorted(L, key=lambda t: t[0]): out.alpha_composite(Image.fromarray(a.astype(np.uint8), 'RGBA'))
    return out
