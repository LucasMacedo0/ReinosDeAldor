from PIL import Image
import sys;sys.path.insert(0,'.')
from chars import layers,CH,LPC
ATK={'guerreiro':12,'mago':0,'arqueira':16,'mirela':0,'tobias':12,'rato':12,'lobo':12,'goblin':12,'esqueleto':12,'rei':12,'bruno':12}
import os;os.makedirs('/home/claude/aldor2/chars',exist_ok=True)
for n in CH:
    S=Image.new('RGBA',(832,2944))
    for z,p in layers(n):
        im=Image.open(f'{LPC}/{p}').convert('RGBA')
        if im.size!=(832,2944):
            c=Image.new('RGBA',(832,2944));c.paste(im,(0,0));im=c
        S.alpha_composite(im)
    rows=[8,9,10,11,ATK[n],ATK[n]+1,ATK[n]+2,ATK[n]+3,20]
    O=Image.new('RGBA',(832,64*9))
    for i,r in enumerate(rows):O.paste(S.crop((0,r*64,832,r*64+64)),(0,i*64))
    O.save(f'/home/claude/aldor2/chars/{n}.png')
