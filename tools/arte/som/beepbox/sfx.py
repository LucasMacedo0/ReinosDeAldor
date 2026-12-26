import numpy as np,subprocess
SR=44100;rng=np.random.default_rng(3)
def t(d):return np.arange(int(d*SR))/SR
def band(x,lo,hi):
    F=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/SR);return np.fft.irfft(F/(1+(f/hi)**4)*(f**2/(f**2+lo**2)),len(x))
def sweep(x,f0,f1,q=.25):   # filtro passa-faixa que varre
    y=np.zeros(len(x));l=b=0.;fs=np.geomspace(f0,f1,len(x));k=2*np.sin(np.pi*np.minimum(fs,7000)/SR)
    for i in range(len(x)): l+=k[i]*b;h=x[i]-l-q*b;b+=k[i]*h;y[i]=b
    return y
def env(n,a,d):x=np.arange(n)/SR;return np.minimum(1,x/a)*np.exp(-x/d)
def eco(x,T=.9,m=.25):
    n=int(T*SR);ir=band(rng.normal(size=n)*np.exp(-6.9*np.arange(n)/n),200,4500);ir/=np.sqrt((ir**2).sum());N=len(x)+n;return np.pad(x,(0,n))+m*np.fft.irfft(np.fft.rfft(x,N)*np.fft.rfft(ir,N),N)
def soma(*L):
    n=max(int(a*SR)+len(x) for a,x in L);o=np.zeros(n)
    for a,x in L:i=int(a*SR);o[i:i+len(x)]+=x
    return o
def nz(d):return rng.normal(size=int(d*SR))
def sub(f0,f1,d,dec):x=t(d);f=f1+(f0-f1)*np.exp(-x*14);return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-x/dec)
def estalo(d,n,lo=1500):
    o=np.zeros(int(d*SR));[o.__setitem__(slice(i,i+300),o[i:i+300]+rng.normal(size=len(o[i:i+300]))*np.exp(-np.arange(len(o[i:i+300]))/40)*rng.uniform(.2,1)) for i in rng.integers(0,len(o)-300,n)];return band(o,lo,9000)
norm=lambda x,p=.85:np.tanh(x/np.abs(x).max()*1.6)/np.tanh(1.6)*p
def fogo():
    v=sweep(nz(.55),300,1900,.5)*np.sin(np.linspace(0,np.pi,int(.55*SR)))**1.5;b=band(nz(1.1),50,1100)*env(int(1.1*SR),.004,.24);return norm(eco(soma((0,norm(v,.55)),(.42,norm(b,1.)),(.42,sub(150,42,.9,.28)*1.1),(.45,estalo(.9,60)*.35*np.exp(-t(.9)/.4)))))
def gelo():
    c=sum(np.sin(2*np.pi*f*t(1.2))*np.exp(-t(1.2)/d)*a for f,d,a in ((2093,.3,.5),(3136,.22,.4),(4699,.16,.3),(6271,.1,.25)));q=[(.3+i*.035,c[:int(.5*SR)]*rng.uniform(.2,.6)*1.0) for i in range(6)];return norm(eco(soma((0,sweep(nz(.4),4500,1500,.3)*env(int(.4*SR),.2,.3)*.25),(.3,c),*q,(.3,band(nz(.35),2500,9000)*env(int(.35*SR),.001,.06)*1.2)),1.4,.35))
def raio():
    z=nz(.5)*(rng.random(int(.5*SR))>.5)*env(int(.5*SR),.001,.07);r=band(nz(1.8),30,260)*env(int(1.8*SR),.03,.5)*3;return norm(eco(soma((0,estalo(.2,50,2500)*.6),(.18,band(z,400,9000)*1.6),(.2,r),(.18,sub(110,35,1,.3)*1.2)),1.8,.3))
def flecha():
    x=t(.35);c=np.sin(2*np.pi*(210*np.exp(-x*3)+90)*x)*np.exp(-x/.07);v=sweep(nz(.4),2600,900,.3)*np.sin(np.linspace(0,np.pi,int(.4*SR)))**2;return norm(eco(soma((0,c*.9),(.03,norm(v,.6)),(.4,band(nz(.2),300,3500)*env(int(.2*SR),.001,.03)*.8),(.4,sub(240,120,.2,.05)*.7)),.6,.15))
S=[fogo(),gelo(),raio(),flecha()];o=np.concatenate([np.concatenate([x,np.zeros(int(.7*SR))]) for x in S for _ in (0,1)]);o.astype('f4').tofile('s.raw');subprocess.run('ffmpeg -y -loglevel error -f f32le -ar 44100 -ac 1 -i s.raw -c:a libmp3lame -q:a 2 "pronto/sons.mp3"',shell=True);print(len(o)/SR,[round(len(x)/SR,1) for x in S],np.abs(o).max())
