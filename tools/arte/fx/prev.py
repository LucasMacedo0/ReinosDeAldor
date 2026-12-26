import json, sys, numpy as np, cv2
from PIL import Image
PAL = {'fogo': [(60, 8, 4), (200, 40, 10), (255, 120, 30), (255, 210, 90), (255, 255, 235)],
       'arcano': [(30, 10, 60), (110, 40, 200), (180, 100, 255), (230, 180, 255), (255, 255, 255)],
       'gelo': [(10, 30, 70), (40, 120, 220), (110, 200, 255), (200, 240, 255), (255, 255, 255)],
       'sagrado': [(60, 40, 0), (200, 140, 30), (255, 210, 90), (255, 240, 180), (255, 255, 255)],
       'sombra': [(20, 0, 30), (90, 20, 150), (150, 60, 230), (120, 255, 140), (240, 255, 240)],
       'veneno': [(10, 30, 5), (40, 120, 30), (110, 210, 60), (190, 255, 120), (240, 255, 220)],
       'sangue': [(40, 0, 0), (140, 10, 20), (230, 40, 40), (255, 140, 120), (255, 240, 230)],
       'aco': [(30, 30, 40), (120, 130, 150), (200, 210, 225), (240, 245, 255), (255, 255, 255)],
       'natureza': [(5, 30, 10), (30, 140, 60), (110, 230, 120), (200, 255, 200), (255, 255, 255)],
       'lua': [(20, 20, 60), (90, 100, 200), (170, 180, 255), (220, 225, 255), (255, 255, 255)]}
def lut(p):
    xs = np.linspace(0, 1, len(p)); t = np.linspace(0, 1, 256); return np.stack([np.interp(t, xs, [c[i] for c in p]) for i in range(3)], 1)
J = json.load(open(sys.argv[1] + '/fx.json')); A = cv2.imread(sys.argv[1] + '/fx_l.png', 0); C = cv2.cvtColor(cv2.imread(sys.argv[1] + '/fx_c.png', cv2.IMREAD_UNCHANGED), cv2.COLOR_BGRA2RGBA)
def frame(name, i):
    r = J['l'][name]; x = r['x'] + (i % r['per']) * r['fw']; y = r['y'] + (i // r['per']) * r['fh']; return A[y:y + r['fh'], x:x + r['fw']]
rows = [(n, p) for n, p in [x.split(':') for x in sys.argv[3].split(',')]]
W = 1400; out = np.zeros((len(rows) * 230, W, 3), np.float32) + np.array([30, 34, 44])
for j, (n, p) in enumerate(rows):
    if n in J['c']:
        r = J['c'][n]
        for i in range(r['n']):
            x = r['x'] + (i % r['per']) * r['fw']; y = r['y'] + (i // r['per']) * r['fh']; f = C[y:y + r['fh'], x:x + r['fw']].astype(np.float32); a = f[..., 3:] / 255
            ox = 10 + i * (r['fw'] + 4); 
            if ox + r['fw'] > W: break
            fh = min(r['fh'], 220); reg = out[j * 230:j * 230 + fh, ox:ox + r['fw']]; reg[:] = reg * (1 - a[:fh]) + f[:fh, :, :3] * a[:fh]
        continue
    r = J['l'][n]; L_ = lut(PAL[p])
    for i in range(r['n']):
        f = frame(n, i); fh = min(f.shape[0], 220); col = L_[f[:fh]] * (f[:fh, :, None] / 255.)
        ox = 10 + i * (r['fw'] + 4)
        if ox + r['fw'] > W: break
        out[j * 230:j * 230 + fh, ox:ox + r['fw']] += col
Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(sys.argv[2])
