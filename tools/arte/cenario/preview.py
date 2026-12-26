import json,sys
from PIL import Image
O='/home/claude/aldor2/';J=json.load(open(O+'world.json'));A=Image.open(O+'atlas.png');G=Image.open(O+'ground.jpg').convert('RGBA')
for o in sorted(J['objs'],key=lambda o:o['by']):
    x,y,w,h=J['rects'][o['s']];G.alpha_composite(A.crop((x,y,x+w,y+h)),(o['x'],max(0,o['y'])) if o['y']>=0 else (o['x'],0))
b=[int(v) for v in sys.argv[1:5]];G.crop(b).convert('RGB').save('/tmp/pv.jpg',quality=85)
