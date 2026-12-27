import sys, os, time, numpy as np; sys.path.insert(0, '/tmp/nv')
from multiprocessing import Pool
from PIL import Image
import gen
def ini(): gen.PINTOR = gen.Pintor()
def um(fr): return fr, gen.quadro(fr)
if __name__ == '__main__':
    frames = list(gen.all_frames()); S = {}; t = time.time()
    with Pool(2, ini) as pool:
        for n, (fr, o) in enumerate(pool.imap_unordered(um, frames)):
            anim, d, f, row, col, hurt = fr
            for k, a in o.items():
                if not a[..., 3].any(): continue
                if k not in S: S[k] = np.zeros((2176, 1664, 4), np.uint8)
                S[k][row * 128:row * 128 + 128, col * 128:col * 128 + 128] = a
                if d == 'right': S[k][(row - 2) * 128:(row - 2) * 128 + 128, col * 128:col * 128 + 128] = a[:, ::-1]
            if n % 10 == 9: print(n + 1, len(frames), int(time.time() - t), flush=True)
    os.makedirs('/tmp/nv/out', exist_ok=True)
    for k, a in S.items(): Image.fromarray(a, 'RGBA').save(f'/tmp/nv/out/{k}.png', compress_level=1)
    print('fim', len(S), int(time.time() - t))
