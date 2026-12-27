import json, os, numpy as np
from PIL import Image
D = '/home/claude/repo/client/public/assets/chars/'; HD = D + 'hd/'
TINTA = ('legs', 'feet', 'chest', 'acc', 'hat', 'beard', 'brows')
def lum(a): m = a[..., 3] > 160; return float(a[..., :3][m].mean()) if m.sum() > 50 else None
def menor(im): return im.convert('RGBa').resize((832, 1088), Image.LANCZOS).convert('RGBA')
novas = {}; names = []
for f in sorted(os.listdir('/tmp/nv/out')):
    n = f[:-4]; m = n.split('_')
    if n in ('arqueira_arma', 'arqueira_male_arma'): names.append(n); continue   # desenho do arco fica como está
    a = np.array(Image.open('/tmp/nv/out/' + f).convert('RGBA'))
    if m[-1] in TINTA or '_hair_' in n or '_iris_' in n or '_tatu_' in n:
        old = '/tmp/c2x/v1/layers/' + f
        if os.path.exists(old):
            lo, ln = lum(np.array(Image.open(old).convert('RGBA'))), lum(np.array(menor(Image.fromarray(a))))
            if lo and ln:
                g = min(1.6, max(.7, lo / ln)); a[..., :3] = np.clip(a[..., :3] * g, 0, 255)
    im = Image.fromarray(a, 'RGBA'); im.save(HD + n + '.webp', 'WEBP', quality=86, alpha_quality=100, method=4); names.append(n)
    novas[n] = menor(im)
json.dump(sorted(names), open(HD + 'camadas.json', 'w'), separators=(',', ':'))
# folhas 1× (qualidade baixa, outros jogadores, menus): o mesmo desenho, reduzido
pk = json.load(open(D + 'pacote.json')); folhas = {}
for n, (s, i) in pk.items():
    k = n[:-4]
    if k in novas: folhas.setdefault(s, {})[i] = novas[k]
for cls in ('monge', 'invocador'):
    for bt in ('male', 'female'):
        for i, p in enumerate(('legs', 'feet', 'chest', 'det', 'acc', 'hatfix', 'arma')):
            k = f'{cls}_{bt}_{p}'
            if k in novas: folhas.setdefault(f'{cls}_{bt}', {})[i] = novas[k]
for s, d in folhas.items():
    im = Image.open(D + s + '.webp').convert('RGBA')
    for i, c in d.items(): im.paste(c, (0, i * 1088))
    im.save(D + s + '.webp', 'WEBP', quality=86, alpha_quality=90, method=4)
print(len(names), 'camadas;', len(folhas), 'folhas')
