"""Junta as peças HD em folhas (assets/hd/p<n>.webp + pecas.json). Usa as de /tmp/hd/*.pkl que batem com o desenho atual
e, para árvores e plantas pintadas do atlas da cidade, as de cidade_hd.py.
Ordem: cidade_hd.py <assets>; pecas_hd.py <assets> cid|35|36|99|dec; juntar.py <assets> [usados.json] (compile pintura/sdf2.c antes)."""
import sys, json, glob, os, pickle, re
import numpy as np, cv2
from PIL import Image

A = sys.argv[1]; K = 2; LARG, ALT = 2048, 1024
usados = json.load(open(sys.argv[2])) if len(sys.argv) > 2 else {}

def inteiro(r): return [r[0] - r[4], r[1] - r[5], r[2] + r[4] + r[6], r[3] + r[5] + r[7]] if len(r) >= 8 else r[:4]

def diferenca(o, a):
    n = cv2.resize(a, (o.shape[1], o.shape[0]), interpolation=cv2.INTER_AREA).astype(np.float32)
    def pm(q): q = q.copy(); q[..., :3] *= q[..., 3:] / 255; return cv2.GaussianBlur(q, (0, 0), 1)
    u = (o[..., 3] > 60) | (n[..., 3] > 60)
    return float(np.abs(pm(o) - pm(n))[u].mean()) if u.any() else 0

folhas = {}
def atual(fonte, r):
    nome = {'cid': 'city_atlas', '35': 'extra2', '36': 'extra3', 'dec': 'dungeon/decor'}.get(fonte) or f'peca9_{r[8]}'
    if nome not in folhas: folhas[nome] = np.array(Image.open(f'{A}/{nome}.webp').convert('RGBA'), np.float32)
    x, y, w, h = inteiro(r); return folhas[nome][y:y + h, x:x + w]

pecas = {}
velho = f'{A}/hd/cidade.json'
assert os.path.exists(velho), 'rode cidade_hd.py antes'
if True:   # árvores, arbustos e capim
    j = json.load(open(velho)); im = np.array(Image.open(f'{A}/hd/cidade.webp').convert('RGBA'))
    for n, (x, y, w, h) in j['rects'].items(): pecas[n] = im[y:y + h, x:x + w]
for fonte, atl in (('cid', 'city'), ('35', 'extra2'), ('36', 'extra3'), ('99', 'extra5'), ('dec', 'dungeon/themes')):
    R = json.load(open(f'{A}/{atl}.json'))['rects']; D = pickle.load(open(f'/tmp/hd/{fonte}.pkl', 'rb')); bons = 0
    for k, a in D.items():
        r = R[k]; o = atual(fonte, r)
        if o.shape[0] * K != a.shape[0] or o.shape[1] * K != a.shape[1] or diferenca(o, a) >= 12: continue
        pecas[k if fonte == 'cid' else 'd:' + k if fonte == 'dec' else 'x:' + k] = a; bons += 1
    print(fonte, bons, 'de', len(D))

# primeiro o que a cidade principal usa (assim ela baixa poucas folhas), depois por grupo de altura
ordem = sorted(pecas, key=lambda n: (n not in usados, -(pecas[n].shape[0] // 64), n))
paginas = []; x = y = linha = 0; pos = {}
for n in ordem:
    h, w = pecas[n].shape[:2]
    assert w <= LARG and h <= ALT * 2, (n, w, h)
    if x + w > LARG: x, y, linha = 0, y + linha + 2, 0
    if not paginas or y + h > max(ALT, paginas[-1][1]): paginas.append([[], 0]); x = y = linha = 0
    paginas[-1][0].append(n); paginas[-1][1] = max(paginas[-1][1], y + h); pos[n] = [len(paginas) - 1, x, y, w, h]; x += w + 2; linha = max(linha, h)
for f in glob.glob(f'{A}/hd/p*.webp'): os.remove(f)
for i, (nomes, alt) in enumerate(paginas):
    out = np.zeros((alt, LARG, 4), np.uint8)
    for n in nomes:
        _, x, y, w, h = pos[n]; out[y:y + h, x:x + w] = pecas[n]
    Image.fromarray(out).save(f'{A}/hd/p{i}.webp', quality=82, method=5, alpha_quality=90)
    print(i, out.shape[1], 'x', out.shape[0], os.path.getsize(f'{A}/hd/p{i}.webp') // 1024, 'KB', sum(n in usados for n in nomes), 'usadas')
json.dump({'k': K, 'rects': pos}, open(f'{A}/hd/pecas.json', 'w'), separators=(',', ':'))
print(len(pos), 'peças')
for f in ('cidade.webp', 'cidade.json'): os.remove(f'{A}/hd/{f}')
