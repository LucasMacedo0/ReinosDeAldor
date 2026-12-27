import os, sys, json, numpy as np
from PIL import Image
sys.path.insert(0, '/home/claude/arte')
os.environ['CHARS'] = '/tmp/nv/'
import compor
D = '/home/claude/repo/client/public/assets/chars/'
# olhos padrão: íris escura por baixo do contorno
for bt in ('male', 'female'):
    iris = Image.fromarray(compor.tinted(f'{bt}_iris_normal.png', '#3a2a2e').astype(np.uint8), 'RGBA'); iris.alpha_composite(Image.open(f'/tmp/nv/out/{bt}_eyes_normal.png').convert('RGBA'))
    iris.save(f'/tmp/nv/out/{bt}_eyes.png', compress_level=1)
    iris.save(D + f'hd/{bt}_eyes.webp', 'WEBP', quality=86, alpha_quality=100)
compor.CACHE.clear()
src = open('/home/claude/arte/npcs.py').read()
N = eval(src[src.index('N = {') + 4:src.index('\n}\n') + 2])
meta = json.load(open('/home/claude/arte/chars3d/meta.json'))
def build(cls, lk):
    C = meta['classes'][cls]; bt = C['bt']; b = meta['base'][bt]; L = []
    add = lambda lst, h=None: [L.append((e['z'], compor.tinted(e['f'], h, meta.get('tint', 'norm')))) for e in lst]
    add(C.get('body', b['body'])[lk.get('tone', 'light')]); add(C.get('head', b['head'])[lk.get('tone', 'light')]); add(b['eyes'])
    if not (lk.get('hat') and C.get('hideHair', cls in ('guerreiro', 'guardiao'))): add(b['hair'][lk['hair']], lk['hairC'])
    if bt == 'male' and lk.get('beard'): add(b['beard'], lk['hairC'])
    for e in C['layers']:
        if e['f'].endswith('_arma.png') or (e['g'] in ('hat', 'hatfix') and not lk.get('hat')): continue
        h = {'chest': lk.get('chestC'), 'legs': lk.get('legsC'), 'feet': lk.get('feetC'), 'acc': lk.get('accC')}.get(e['g'])
        if e['g'] == 'hat': h = lk.get(C['hatTint'] + 'C') if C.get('hatTint') else (lk.get('accC') if 'hatTint' not in C and cls in ('mago', 'necromante') else None)
        L.append((e['z'], compor.tinted(e['f'], h, meta.get('tint', 'norm'))))
    out = Image.new('RGBA', (1664, 2176))
    for z, a in sorted(L, key=lambda t: t[0]): out.alpha_composite(Image.fromarray(a.astype(np.uint8), 'RGBA'))
    return out
for k, (c, lk) in N.items():
    im = build(c, lk); im.save(D + f'hd/npc_{k}.webp', 'WEBP', quality=86, alpha_quality=100)
    im.convert('RGBa').resize((832, 1088), Image.LANCZOS).convert('RGBA').save(D + k + '.png', optimize=False, compress_level=9)
print(len(N))
