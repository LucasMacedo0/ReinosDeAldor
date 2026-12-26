import sys,json,math,numpy as np
sys.path.insert(0,'/home/claude/repo/ferramentas_arte/r3d')
import chars3d as C
U=np.array([0,.8660254,-.5]); X=np.array([1,0,0.])
N=dict(walk=9,slash=6,cast=7,shoot=13); YA=[0,180,-90,90]   # dir do jogo: 0 baixo, 1 cima, 2 esquerda, 3 direita
O={}
for var,bt in (('hold','male'),('shield','male'),('hold','female'),('std','female')):
    J0=C.skeleton(C.pose('walk',0,bt,var),bt); R_={}
    for an,n in N.items():
        for d,y in enumerate(YA):
            M=C.rot_y(math.radians(y)); f=lambda p:M@p; L=[]
            for i in range(n):
                J=C.skeleton(C.pose(an,i,bt,var),bt)
                q=[]
                for k in ('head','chest'):
                    a=f(J[k])-f(J0[k]); q+=[round(float(a@X),1),round(float(-a@U),1)]
                L.append(q)
            R_[an[0:2]+str(d)]=L
    O[var+bt[0]]=R_
print(json.dumps(O['holdm'])[:900]); same=O['holdm']==O['shieldm']; print(same, max(abs(a-b) for k in O['holdm'] for x,y in zip(O['holdm'][k],O['holdf'][k]) for a,b in zip(x,y)))
json.dump(O['holdm'],open('/tmp/off88.json','w'),separators=(',',':'))
