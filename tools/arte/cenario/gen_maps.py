import random
def gen(seed,W=46,H=32,nrooms=6,liquid=.4):
    r=random.Random(seed);g=[['#']*W for _ in range(H)];rooms=[]
    tries=0
    while len(rooms)<nrooms and tries<2000:
        tries+=1
        last=len(rooms)==nrooms-1
        w=r.randint(11,14) if last else r.randint(7,11);h=r.randint(8,10) if last else r.randint(6,8)
        x=r.randint(2,W-w-2);y=r.randint(3,H-h-2)
        if any(x<R[0]+R[2]+3 and x+w+3>R[0] and y<R[1]+R[3]+3 and y+h+3>R[1] for R in rooms):continue
        rooms.append((x,y,w,h))
    rooms.sort(key=lambda R:R[0]+R[1]*.3)
    def carve(x0,y0,x1,y1):
        for yy in range(min(y0,y1),max(y0,y1)+1):
            for xx in range(min(x0,x1),max(x0,x1)+1):
                if 1<=xx<W-1 and 2<=yy<H-1:g[yy][xx]='.'
    for (x,y,w,h) in rooms:carve(x,y,x+w-1,y+h-1)
    for a,b in zip(rooms,rooms[1:]):
        ax,ay=a[0]+a[2]//2,a[1]+a[3]//2;bx,by=b[0]+b[2]//2,b[1]+b[3]//2
        if r.random()<.5: carve(ax,ay-1,bx,ay+1);carve(bx-1,ay,bx+1,by)
        else: carve(ax-1,ay,ax+1,by);carve(ax,by-1,bx,by+1)
    def put(x,y,c,only='.'):
        if g[y][x]==only:g[y][x]=c;return True
        return False
    for i,(x,y,w,h) in enumerate(rooms):
        for xx in range(x+1,x+w-1,3):
            if g[y-1][xx]=='#' and g[y-2][xx]=='#':g[y-1][xx]='T'
        if i==0:
            put(x+w//2,y+h//2,'P');put(x+w//2-2,y+h//2,'X');continue
        if i==len(rooms)-1:
            put(x+w//2,y+h//2-1,'B')
            for (cx,cy) in ((x+1,y+1),(x+w-2,y+1),(x+1,y+h-2),(x+w-2,y+h-2)):put(cx,cy,'b')
            for (cx,cy) in ((x+3,y+3),(x+w-4,y+3),(x+3,y+h-4),(x+w-4,y+h-4)):put(cx,cy,'c')
            continue
        if w>=9 and h>=7 and r.random()<.6:
            for (cx,cy) in ((x+2,y+2),(x+w-3,y+2),(x+2,y+h-3),(x+w-3,y+h-3)):put(cx,cy,'c')
        if r.random()<liquid and w>=8 and h>=7:
            px,py=x+w//2-1,y+h//2
            for dx in range(-1,3):
                for dy in range(-1,1):put(px+dx,py+dy,'~')
        for _ in range(3+w*h//14):put(r.randint(x+1,x+w-2),r.randint(y+1,y+h-2),'m')
        for _ in range(3):put(r.choice([x,x+w-1]),r.randint(y,y+h-1),'o')
        for _ in range(4):put(r.randint(x,x+w-1),r.randint(y,y+h-1),',')
    # trim rows/cols full of '#' beyond 1 margin
    return [''.join(row) for row in g]
import json,sys
seeds={'esgotos':3,'toca':8,'covil':13,'cripta':21,'pantano':34,'minas':55,'gelo':89,'forja':144,'abismo':233,'ninho':377,'natal':610}
out={}
for k,s in seeds.items():
    out[k]=gen(s,nrooms=7 if k in('abismo','ninho','forja') else 6,liquid=.6 if k in('pantano','forja','esgotos') else .3)
json.dump(out,open('/tmp/maps.json','w'))
print('\n'.join(out['cripta']))
