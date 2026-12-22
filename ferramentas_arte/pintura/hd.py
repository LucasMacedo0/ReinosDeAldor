"""Pisos em HD (dobro de pontos): texturas, cidade em pedaços, dungeons e capim. Uso: HD=2 python3 hd.py <assets> [cidade|pisos|dungeons]"""
import sys, json, os
from cidade import *; import dungeons, tufos
OUT = sys.argv[1]; Q = sys.argv[2:] or ['pisos', 'cidade', 'dungeons']; assert K == 2, 'rode com HD=2'
T = tudo() if 'pisos' in Q or 'cidade' in Q else None
if 'pisos' in Q:
    A = Image.new('RGB', (8 * NN, 3 * NN)); [A.paste(Image.fromarray(T[k]), ((i % 8) * NN, (i // 8) * NN)) for i, k in enumerate(ORDEM)]; A.save(OUT + '/floors/floors.webp', quality=84, method=6); tufos.folha().save(OUT + '/tufos.webp', quality=90, method=6)
if 'cidade' in Q:
    J = json.load(open(OUT + '/city.json')); g = sem_ruas(np.array([[int(c) for c in r] for r in J['grid']])); H2 = g.shape[0] * 32 * K; im = np.concatenate([chao_cidade(g, T, (y, min(H2, y + 1024))) for y in range(0, H2, 1024)]); os.makedirs(OUT + '/chao', exist_ok=True)
    f = cv2.GaussianBlur(im, (0, 0), 1.3); im = cv2.addWeighted(im, 1.25, f, -.25, 0)
    for y in range(0, im.shape[0], 1024):
        for x in range(0, im.shape[1], 1024): Image.fromarray(im[y:y + 1024, x:x + 1024]).save(f'{OUT}/chao/{x // 1024}_{y // 1024}.webp', quality=78, method=5)
    Image.fromarray(cv2.resize(im, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA)).save(OUT + '/city.webp', quality=80, method=6); Image.fromarray(cv2.resize(im, (g.shape[1] * 4, g.shape[0] * 4), interpolation=cv2.INTER_AREA)).save(OUT + '/city_mini.jpg', quality=90)   # versão leve: aparece enquanto os pedaços chegam
if 'dungeons' in Q:
    for i, k in enumerate(dungeons.TOM): dungeons.tema(k, 200 + i * 60).save(f'{OUT}/dungeon/{k}.webp', quality=82, method=6)
