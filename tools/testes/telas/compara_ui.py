#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Compara duas pastas geradas por captura_ui.py: foto, HTML e estilo computado de cada cena.

  python3 compara_ui.py ANTES DEPOIS [--tolerancia 8] [--pixels 0] [--fotos PASTA] [--so TEXTO] [--json ARQ]

  --tolerancia N  diferenca de cor (0-255) por canal que ainda conta como igual (padrao 8)
  --pixels N      quantos pixels podem passar da tolerancia sem acusar (padrao 0)
  --fotos PASTA   grava antes | depois | diferenca lado a lado das cenas com foto diferente
  --com-canvas    compara tambem dentro dos <canvas> (previas do heroi, pets, armas), que sao animados
  --gravar-ruido  guarda em ANTES/ruido.json o que variou entre duas capturas do MESMO jogo;
                  nas proximas comparacoes, so as partes (foto/html/estilo) ja marcadas sao aceitas
Sai com codigo 1 se houver diferenca nova, 2 se faltou captura para comparar.
"""
import argparse, difflib, gzip, json, os, re, sys
from collections import Counter
from PIL import Image, ImageChops

q = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
q.add_argument('antes'); q.add_argument('depois'); q.add_argument('--tolerancia', type=int, default=8); q.add_argument('--pixels', type=int, default=0)
q.add_argument('--fotos'); q.add_argument('--so'); q.add_argument('--json'); q.add_argument('--com-canvas', action='store_true'); q.add_argument('--gravar-ruido', action='store_true')
a = q.parse_args(); A, B = a.antes, a.depois
lej = lambda p: json.loads(gzip.open(p).read()); SITE = re.compile(r'https?://(localhost|127\.0\.0\.1)(:\d+)?/'); norm = lambda t: SITE.sub('/', t)   # a porta do servidor nao conta
props = lambda t: dict(z.split(':', 1) for z in t.split(';') if ':' in z)
ruido = json.load(open(f'{A}/ruido.json')) if os.path.exists(f'{A}/ruido.json') else {}
SUF = '.est.json.gz'

def estilos(x, y, ta, tb):
    r = []
    if len(x) != len(y):
        cx, cy = Counter(n[0] for n in x), Counter(n[0] for n in y)
        r.append(f'elementos visiveis: {len(x)} -> {len(y)}'); r += ['  sumiu ' + k for k in list((cx - cy))[:4]] + ['  novo ' + k for k in list((cy - cx))[:4]]
    P, el = Counter(), []
    pares = zip(x, y) if len(x) == len(y) else [(n, m) for m0 in [{n[0]: n for n in y}] for n in x for m in [m0.get(n[0])] if m]
    for m, n in pares:
        mu = 0
        if len(x) == len(y) and m[0] != n[0]: P['(ordem/caminho)'] += 1; mu = 1
        if m[4:] != n[4:]: P['(posicao/tamanho)'] += 1; mu = 1
        for i, nome in ((1, ''), (2, '::before'), (3, '::after')):
            if m[i] == n[i]: continue
            u, v = ta.get(str(m[i]), ''), tb.get(str(n[i]), '')
            if u == v: continue
            mu = 1; u, v = props(u), props(v)
            for z in set(u) | set(v):
                if u.get(z) != v.get(z): P[z + nome] += 1
        if mu: el.append(m[0])
    if el: r += [f'{len(el)} elementos com estilo diferente: ' + ', '.join(f'{p}({c})' for p, c in P.most_common(8))] + ['  em ' + e for e in el[:3]]
    return r

# minuto do relogio do jogo e class/style vazios variam com a pressa do computador
MIN = re.compile(r'^( *\d\d):\d\d( · )', re.M); limpa = lambda t: MIN.sub(r'\1:00\2', t).replace(' class=""', '').replace(' style=""', '')
def html(x, y):
    x, y = limpa(x), limpa(y)
    if x == y: return []
    d = [l[:180] for l in difflib.unified_diff(x.splitlines(), y.splitlines(), lineterm='', n=0) if l[0] in '+-' and l[:3] not in ('+++', '---')]
    return [f'{len(d)} linhas de HTML diferentes'] + ['  ' + l for l in d[:4]]

def foto(pa, pb, k, nos):
    i, j = Image.open(pa).convert('RGB'), Image.open(pb).convert('RGB')
    if i.size != j.size: return [f'tamanho da foto: {i.size} -> {j.size}']
    if i.tobytes() == j.tobytes(): return []
    # por canal: converter para cinza esconderia uma troca so de matiz
    c = [z.point(lambda v: 255 if v > a.tolerancia else 0) for z in ImageChops.difference(i, j).split()]
    m = ImageChops.lighter(ImageChops.lighter(c[0], c[1]), c[2])
    if not a.com_canvas:   # bonecos e icones desenhados por codigo ficam se mexendo: fora da conta
        for c in {tuple(z[4:8]) for L in nos for z in L if re.search(r'(^|>)canvas[^>]*$', z[0]) and not z[0].endswith('#cv')}: m.paste(0, (int(c[0]), int(c[1]), int(c[0] + c[2]) + 2, int(c[1] + c[3]) + 2))
    n = m.histogram()[255]
    if n <= a.pixels: return []
    if a.fotos:
        os.makedirs(a.fotos, exist_ok=True); w, h = i.size; o = Image.new('RGB', (w * 3 + 20, h), '#ff00ff')
        o.paste(i, (0, 0)); o.paste(j, (w + 10, 0)); o.paste(Image.composite(Image.new('RGB', i.size, '#ff2020'), i.point(lambda v: v // 3), m), (w * 2 + 20, 0)); o.save(f"{a.fotos}/{k.replace('/', '_')}.png")
    return [f'{n} pixels diferentes ({n / m.size[0] / m.size[1]:.2%}), na area {m.getbbox()}']

res, novas, n, incompleto = {}, {}, 0, 0
for t in ('pc', 'cel'):
    falta = [d for d in (A, B) if not os.path.exists(f'{d}/{t}/_estilos.json.gz')]
    if falta:
        if len(falta) == 1: print(f'aviso: {t} nao comparado, captura ausente ou incompleta em {falta[0]}'); incompleto = 1
        continue
    ta, tb = ({k: norm(v) for k, v in lej(f'{d}/{t}/_estilos.json.gz').items()} for d in (A, B))
    la, lb = ({f[:-len(SUF)] for f in os.listdir(f'{d}/{t}') if f.endswith(SUF)} for d in (A, B))
    if a.so: la, lb = ({c for c in L if any(z in c for z in a.so.split(','))} for L in (la, lb))
    for c in sorted(la | lb):
        k = f'{t}/{c}'; n += 1
        if c not in lb: res[k] = {'cena': ['falta na versao nova']}
        elif c not in la: res[k] = {'cena': ['so existe na versao nova']}
        else:
            x, y = f'{A}/{t}/{c}', f'{B}/{t}/{c}'
            nx, ny = lej(x + SUF), lej(y + SUF)
            r = {'foto': foto(x + '.png', y + '.png', k, (nx, ny)), 'html': html(open(x + '.html').read(), open(y + '.html').read()), 'estilo': estilos(nx, ny, ta, tb)}
            r = {i: v for i, v in r.items() if v}
            if r: res[k] = r
        nv = {i: v for i, v in res.get(k, {}).items() if i not in ruido.get(k, [])}
        if nv: novas[k] = nv
print(f'{n} cenas comparadas; {n - len(res)} iguais; {len(res) - len(novas)} so com ruido conhecido; {len(novas)} com diferenca')
for k, r in novas.items():
    print('*', k)
    for i, v in r.items(): print(f'    [{i}]', v[0]); [print('       ', z) for z in v[1:]]
if a.json: json.dump(novas, open(a.json, 'w'), ensure_ascii=False, indent=1)
if a.gravar_ruido:
    for k, r in res.items(): ruido[k] = sorted(set(ruido.get(k, [])) | set(r))
    json.dump(ruido, open(f'{A}/ruido.json', 'w'), ensure_ascii=False, indent=1); print('ruido gravado:', len(ruido), 'cenas')
sys.exit(2 if not n or incompleto else 1 if novas else 0)
