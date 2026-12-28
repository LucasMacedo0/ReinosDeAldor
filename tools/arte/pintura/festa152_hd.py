"""Peças em alta dos trajes Floresta Viva e Luar (v152).
uso: festa152_hd.py prev | <pasta client/public>  (grava assets/trajes/hd_festa152.webp e /tmp/f152/hd.json)"""
import sys, json
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
import trajes88 as T
# (cor, metal, enfeite, joia, chapéu, força)
F_ = dict(gue=('#4c7a34', 'b', 'folha', 'flor', 'galhada', 5), gua=('#3f6a30', 'b', 'folha', 'flor', 'elmo', 5), arq=('#4f8038', 'o', 'folha', 'flor', 'capuz', 5), mag=('#4a7434', 'o', 'folha', 'flor', 'chapeu', 5), sac=('#e6f0cc', 'o', 'folha', 'flor', 'tiara', 5), nec=('#34502a', 'w', 'folha', 'olho', 'capuz', 5), mon=('#5a8a3a', 'o', 'folha', 'flor', 'faixa', 4), inv=('#3f6e3a', 'w', 'folha', 'flor', 'galhada', 5))
L_ = dict(gue=('#24306a', 'p', 'estrela', 'lua', 'alado', 5), gua=('#2a386e', 'p', 'estrela', 'lua', 'crista', 5), arq=('#28347a', 'p', 'estrela', 'lua', 'capuz', 5), mag=('#24306a', 'p', 'estrela', 'lua', 'chapeu', 5), sac=('#eef2ff', 'p', 'estrela', 'lua', 'lua', 5), nec=('#1a2148', 'p', 'estrela', 'lua', 'capuz', 5), mon=('#33448e', 'p', 'estrela', 'lua', 'faixa', 4), inv=('#3a2f7a', 'p', 'estrela', 'lua', 'lua', 5))
for t, D in (('flo', F_), ('lua', L_)):
    for k, v in D.items(): T.D[f'{t}_{k}'] = v
GLOW = dict(flo='#c8ff7a', lua='#bfe0ff')
_tema = T.tema
def tema(id_, *a):
    th = _tema(id_, *a)
    if id_[:3] == 'flo':  # folhas verdes e flor rosa, no lugar do marfim
        K = list(th[0]); K[4] = '#8fd04c' if id_ != 'flo_sac' else '#a8dc6a'; K[5] = '#ff8ab4'; th = (tuple(K), *th[1:])
    return th
def um(a):
    T.tema = tema
    return T.um(a)
if __name__ == '__main__':
    L = [(f'{t}_{k}', v[0], GLOW[t], T.CL3[k]) for t, D in (('flo', F_), ('lua', L_)) for k, v in D.items()]
    with ProcessPoolExecutor(2) as ex: F = list(ex.map(um, L))
    G = T.G; b = Image.new('RGBA', (G * 12, G * 8), (78, 96, 72, 255))
    for i, (_, _, w, _) in enumerate(F): b.alpha_composite(w.crop((0, 0, G * 6, G)), (i // 8 * G * 6, i % 8 * G))
    b.convert('RGB').resize((G * 6, G * 4)).save('/tmp/f152/hd.png')
    if sys.argv[1] != 'prev':
        P, X, b = {}, {}, b''
        for id_, d, _, th in F:
            P[id_] = ['festa152', len(b), len(d)]; b += d
            X[id_] = [th[0][0], th[0][1], th[0][3], th[1], th[3], th[4], th[0][2]]
        open(f'{sys.argv[1]}/assets/trajes/hd_festa152.webp', 'wb').write(b)
        json.dump(dict(P=P, X=X), open('/tmp/f152/hd.json', 'w'), separators=(',', ':')); print(len(b) // 1024, 'KB')
