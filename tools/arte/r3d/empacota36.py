"""Junta os trajes e armas da v36 em poucos arquivos (vários webp um atrás do outro; o jogo recorta o pedaço certo).
Uso: python3 empacota36.py <pasta do jogo>   (depois de outfits36.py build e armas)"""
import sys, os, json, re, shutil
import outfits36 as X
J = sys.argv[1]; T = J + '/assets/trajes'; F = '/tmp/of'; PK = {}
def junta(nome, L):
    b = b''
    for chave, arq in L: d = open(arq, 'rb').read(); PK['trajes/' + chave] = [nome, len(b), len(d)]; b += d
    open(f'{T}/{nome}.webp', 'wb').write(b); print(nome, len(b) // 1024, 'KB')
novos = [k for k in X.O if not os.path.exists(f'{T}/{k}.webp') or k in PK]; antigos = [k for k in X.O if k not in novos]
for k in antigos: shutil.copy(f'{F}/{k}.webp', f'{T}/{k}.webp')
CL = list(dict.fromkeys(X.O[k][1] for k in X.O)); npc = [k for k in novos if X.TIPO_[k] == 'npc']
for c in CL:
    L = [k for k in novos if X.O[k][1] == c and k not in npc]
    for i in range(0, len(L), 6): junta(f'p36_{c}_{i // 6 + 1}', [(k, f'{F}/{k}.webp') for k in L[i:i + 6] + (npc if c == 'necromante' and i >= 6 else [])])
    a = f'{T}/arma_{c}.webp'; L = [(f'a_{c}_{p}', f'{F}/a_{c}_{p}.webp') for p in X.AV]
    if os.path.exists(a): shutil.copy(a, f'/tmp/of/arma_{c}.webp'); os.remove(a)
    junta(f'a36_{c}', [('arma_' + c, f'{F}/arma_{c}.webp')] + L)
P = [1000, 1200, 1200, 1400, 1500, 1600, 1800, 2000, 2200, 2500]; L = []; n = {}
for k in novos:
    o = X.O[k]; t = X.TIPO_[k]; i = n.get(o[1], 0); n[o[1]] = i + 1; p = 15000 if t in ('div', 'som') else 0 if t == 'npc' else 5000 if o[2] else P[min(i, 9)]
    L.append([k, o[0], o[1], p, o[2], o[6], o[3]['chest'], o[3]['g_1'], t])
NA = {'aurora': 'Aurora Boreal', 'rosas': 'Espinho de Rosas', 'trovao': 'Fúria do Trovão', 'oceano': 'Maré Profunda', 'floresta': 'Coração da Mata', 'ouro': 'Tesouro Real', 'sangue': 'Sede Rubra', 'lunar': 'Luz da Lua', 'dragao': 'Garra de Dragão', 'veneno': 'Presa Venenosa', 'divina': 'Relíquia Divina', 'sombria': 'Lâmina do Vazio'}
A = [[p, NA[p], 9000 if p in ('divina', 'sombria') else 1500 + 100 * i, X.AV[p][2], {'divina': 'div', 'sombria': 'som'}.get(p, '')] for i, p in enumerate(X.AV)]
open(J + '/js/data/trajes36.js', 'w').write('/* Trajes e armas da v36 — gerado por ferramentas_arte/r3d/empacota36.py\n   PACOTE: [arquivo, começo, tamanho] de cada imagem dentro do arquivo juntado. */\n[' + ',\n'.join('  ' + json.dumps(q, ensure_ascii=False) for q in L).strip() + "].forEach(([id, n, cls, p, lend, semCab, c, br, tipo]) => { const t = { id, n, cls, p, lend, semCab, c, br, tipo }; TRAJES.push(t); TRAJE[id] = t; if (tipo === 'div') t.div = 1; if (tipo === 'som') t.som = 1 });\n" + json.dumps(A, ensure_ascii=False) + ".forEach(([id, n, p, br, tipo]) => ARMAS_V.push({ id, n, p, br, tipo, v36: 1 }));\nconst PACOTE = " + json.dumps(PK, separators=(',', ':')) + ';\n'); print(len(L), 'trajes,', len(PK), 'imagens')
