"""monta assets/fx/efeitos45.webp (tom no vermelho, transparência no alfa) e js/data/fxatlas45.js"""
import sys, json, numpy as np; from PIL import Image; import fxsim45 as S
J = sys.argv[2]; M = {}; L = []; y = 0; W = 2300
IT = sorted(((k, np.load(S.OUT + k + '.npz')['q']) for k in S.ALL), key=lambda q: -q[1].shape[1])
for k, q in IT:
    n, h, w, _ = q.shape; por = max(1, W // (w + 1)); lin = -(-n // por); f = np.zeros((lin * (h + 1), por * (w + 1), 2), np.uint8)
    for i in range(n): a, b = divmod(i, por); f[a * (h + 1):a * (h + 1) + h, b * (w + 1):b * (w + 1) + w] = q[i]
    M[k] = [0, y, w, h, n, por]; L.append((y, f)); y += lin * (h + 1)
A = np.zeros((y, max(f.shape[1] for _, f in L), 4), np.uint8)
for y0, f in L: A[y0:y0 + f.shape[0], :f.shape[1], 0] = A[y0:y0 + f.shape[0], :f.shape[1], 1] = A[y0:y0 + f.shape[0], :f.shape[1], 2] = f[..., 0]; A[y0:y0 + f.shape[0], :f.shape[1], 3] = f[..., 1]
Image.fromarray(A).save(J + '/assets/fx/efeitos45.webp', quality=86, alpha_quality=88, method=5); open(J + '/js/data/fxatlas45.js', 'w').write('/* efeitos45.webp: nome: [x, y, largura, altura, quadros, por linha] — gerado por ferramentas_arte/r3d/fxsim45.py junta */\nconst FXB = ' + json.dumps(M, separators=(',', ':')) + ';\n'); print(A.shape)
