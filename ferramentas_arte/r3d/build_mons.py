import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from mons import MONS
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/arte/mon/'
os.makedirs(OUT, exist_ok=True)
names = sys.argv[2].split(',') if len(sys.argv) > 2 else list(MONS)
mp = OUT + 'meta.json'; meta = json.load(open(mp)) if os.path.exists(mp) else {}
for n in names:
    t = time.time(); im, m = MONS[n].sheet(); im.save(OUT + n + '.png'); meta[n] = m
    json.dump(meta, open(mp, 'w'), indent=0); print(n, m['fw'], round(time.time() - t, 1), flush=True)
print('ok')
