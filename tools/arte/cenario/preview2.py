import json,sys
from PIL import Image
O='/home/claude/aldor3/assets/';J=json.load(open(O+'city.json'));A=Image.open(O+'city_atlas.png');G=Image.open(O+'city.jpg').convert('RGBA')
for o in sorted(J['objs'],key=lambda o:o['by']):
    x,y,w,h=J['rects'][o['s']];G.alpha_composite(A.crop((x,y,x+w,y+h)),(max(0,o['x']),max(0,o['y'])))
b=[int(v) for v in sys.argv[1:5]];im=G.crop(b).convert('RGB')
if len(sys.argv)>5: im=im.resize((im.width//int(sys.argv[5]),im.height//int(sys.argv[5])))
im.save('/tmp/pv.jpg',quality=85)
