import sys, os, time
sys.path.insert(0, os.path.dirname(__file__))
import props3d as P
from PIL import Image
t = time.time(); names = sys.argv[1].split(',') if len(sys.argv) > 1 and sys.argv[1] else None
ims = P.build(names); print(len(ims), round(time.time() - t, 1))
W = 1400; x = y = 0; rowh = 0; pos = []
for k, im in ims.items():
    if x + im.width > W: x = 0; y += rowh + 6; rowh = 0
    pos.append((k, x, y)); x += im.width + 6; rowh = max(rowh, im.height)
out = Image.new('RGBA', (W, y + rowh + 6), (74, 110, 60, 255))
for k, x, y in pos: out.alpha_composite(ims[k], (x, y))
out.save('/tmp/props.png'); print(out.size)
