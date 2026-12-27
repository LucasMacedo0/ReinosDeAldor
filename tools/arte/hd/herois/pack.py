import json,os,numpy as np
from PIL import Image
D='/home/claude/repo/client/public/assets/chars/';OUT=D+'hd/';os.makedirs(OUT,exist_ok=True)
PARTS=['legs','feet','chest','det','acc','hatfix','arma']
names=[];tot=0;skip=[]
for f in sorted(os.listdir('v2/layers')):
    n=f[:-4]
    if 'hair_afro' in n: skip.append(n); continue
    m=n.split('_')
    if m[0] in ('monge','invocador'):   # conferir com a folha atual
        cur=Image.open(D+f'{m[0]}_{m[1]}.webp').convert('RGBA').crop((0,PARTS.index(m[2])*1088,832,(PARTS.index(m[2])+1)*1088))
        a=np.array(cur).astype(int); b=np.array(Image.open('v1/layers/'+f).convert('RGBA')).astype(int); k=(a[...,3]>0)|(b[...,3]>0)
        d=float((np.abs(a-b).max(-1)[k]>12).mean()) if k.any() else 0
        if d>.08: skip.append((n,round(d,2))); continue
    im=Image.open('v2/layers/'+f).convert('RGBA')
    if not im.getbbox(): continue
    im.save(OUT+n+'.webp','WEBP',quality=88,alpha_quality=100,method=4); tot+=os.path.getsize(OUT+n+'.webp'); names.append(n)
json.dump(names,open(OUT+'camadas.json','w'),separators=(',',':'))
print(len(names),tot//1024,'KB; fora',skip)
