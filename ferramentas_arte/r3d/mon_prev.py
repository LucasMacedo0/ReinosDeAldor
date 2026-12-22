import sys, os, time
sys.path.insert(0, os.path.dirname(__file__))
from mons import MONS
from PIL import Image
names = sys.argv[1].split(',') if len(sys.argv) > 1 else list(MONS)
cols = []
for n in names:
    t = time.time(); im, meta = MONS[n].sheet(quick=True); fw = meta['fw']
    cells = [(2, 0), (2, 2), (3, 0), (0, 0), (7, 2), (8, 4)]
    strip = Image.new('RGBA', (len(cells) * fw, fw), (70, 90, 70, 255))
    for i, (r, c) in enumerate(cells): strip.alpha_composite(im.crop((c * fw, r * fw, c * fw + fw, r * fw + fw)), (i * fw, 0))
    cols.append(strip); print(n, fw, round(time.time() - t, 1), 's')
W = max(s.width for s in cols); H = sum(s.height for s in cols)
out = Image.new('RGBA', (W, H), (40, 40, 40, 255)); y = 0
for s in cols: out.alpha_composite(s, (0, y)); y += s.height
out = out.resize((out.width * 2, out.height * 2), Image.NEAREST); out.save('/tmp/mon_prev.png')
