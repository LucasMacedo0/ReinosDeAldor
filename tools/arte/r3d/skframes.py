"""Molduras 64×64 das habilidades: ataque, defesa, cura, invocação e suprema. uso: python3 skframes.py saida.png"""
import sys, numpy as np
from PIL import Image
C = [((120, 26, 22), (226, 74, 50), (255, 170, 120)), ((28, 54, 110), (74, 132, 224), (176, 214, 255)), ((22, 84, 40), (64, 176, 88), (178, 246, 180)), ((66, 28, 112), (150, 84, 226), (222, 184, 255)), ((128, 80, 14), (240, 180, 50), (255, 246, 190))]
def frame(i):
    d, m, l = C[i]; a = np.zeros((64, 64, 4), np.uint8); y, x = np.mgrid[0:64, 0:64]; e = np.minimum(np.minimum(x, 63 - x), np.minimum(y, 63 - y)); cs = np.minimum(x, 63 - x) + np.minimum(y, 63 - y)
    def put(k, c): a[k] = (*c, 255)
    put(e == 0, (12, 9, 12)); tl = (x + y) < 63; put((e == 1), l if 0 else m); put((e == 1) & tl, l); put((e == 1) & ~tl, d); put(e == 2, m); put((e == 3), d); put(e == 4, (12, 9, 12)); a[e == 4, 3] = 150
    a[cs < 3] = 0; put((cs >= 3) & (cs <= 3) & (e < 4), (12, 9, 12))   # cantos cortados
    for cx, cy in ((0, 0), (1, 0), (0, 1), (1, 1)):   # enfeite de canto
        X = 63 - x if cx else x; Y = 63 - y if cy else y; k = (X + Y >= 4) & (X + Y < 14) & (X < 11) & (Y < 11); put(k & (X + Y == 13), (12, 9, 12)); put(k & (X + Y < 13), m); put(k & (X + Y < 9), l if not cx and not cy else m); put(k & (X + Y == 12), d)
    def badge(pts, c):
        for py, r in enumerate(pts):
            for px, q in enumerate(r):
                if q != '.': a[52 + py if 0 else py + 51, px + 26] = (*{'#': (12, 9, 12), 'm': m, 'l': l, 'd': d}[q], 255)
    B = ['...######...|..#llllmm#..|.#lm.##.md#.|.#mm####md#.'][:0]
    G = [['.....##.....', '....#ll#....', '....#lm#....', '....#lm#....', '..###lm###..', '..#lllmmd#..', '...##lm##...', '....#md#....', '....####....'],
         ['..########..', '.#llllmmmd#.', '.#lmmmmmmd#.', '.#lmmmmmmd#.', '.#lmmmmmmd#.', '..#lmmmmd#..', '...#lmmd#...', '....#md#....', '.....##.....'],
         ['....####....', '....#ll#....', '....#lm#....', '.####lm####.', '.#llllmmmd#.', '.####lm####.', '....#lm#....', '....#md#....', '....####....'],
         ['....####....', '...#llmm#...', '..#l#mm#d#..', '..#lmmmmd#..', '..#lmmmmd#..', '..#lmmmmd#..', '..#lmmmmd#..', '..#m#mm#d#..', '...#.##.#...'],
         ['.#...##...#.', '.##.#ll#.##.', '.#l##lm##m#.', '.#ll#lm#mm#.', '.#lllmmmmd#.', '.#llmmmmmd#.', '.#lmmmmmdd#.', '.##########.', '............']][i]
    badge(G, C[i]); return a
if __name__ == '__main__': Image.fromarray(np.concatenate([frame(i) for i in range(5)], 1), 'RGBA').save(sys.argv[1])
