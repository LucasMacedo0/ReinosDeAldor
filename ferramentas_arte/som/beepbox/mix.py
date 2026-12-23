import sys,os,glob,subprocess,numpy as np
ALVO=dict(lead=-20,lead2=-22.5,pad=-29,pad2=-28.5,arp=-26.5,arp2=-29,baixo=-23.5,bumbo=-23,caixa=-31); PAN=dict(lead=-.1,lead2=.28,pad=-.35,pad2=.35,arp=.4,arp2=-.45,baixo=0,bumbo=.05,caixa=-.3); EC=dict(lead=.3,lead2=.34,pad=.35,pad2=.45,arp=.3,arp2=.3,baixo=.06,bumbo=.16,caixa=.2)
SR=44100;TAIL=dict(cripta=4.2,abismo=4.6,gelo=4,chefe=2,arena=1.8,eventos=1.1,taverna=1,guilda=1.8,aurora=1.6,porto=1.5,minas=2.6,forja=2.2)
for d in sys.argv[1:]:
    st={os.path.basename(f)[:-4]:np.fromfile(f,'f4').astype(float) for f in glob.glob(f'out/{d}/*.f32')};n=min(map(len,st.values()));mix=np.zeros((2,n));wet=np.zeros((2,n));info=[]
    for k,a in st.items():
        a=a[:n];w=SR//4;m=len(a)//w;r=np.sqrt((a[:m*w].reshape(m,w)**2).mean(1));at=r[r>r.max()*.12];rms=20*np.log10(np.sqrt((at**2).mean())+1e-9);g=10**((ALVO[k]-rms)/20);a=a*g;info.append(f'{k} {rms:.0f}');th=(PAN[k]+1)*np.pi/4;L=np.cos(th)*1.414;R=np.sin(th)*1.414;mix+=np.stack([a*L,a*R]);wet+=np.stack([a*L,a*R])*EC[k]
    T=TAIL.get(d,2.6);t=np.arange(int(T*SR))/SR;rng=np.random.default_rng(5);out=mix.copy()
    for c in (0,1):
        ir=rng.normal(size=len(t))*np.exp(-6.9*t/T);F=np.fft.rfft(ir);f=np.fft.rfftfreq(len(ir),1/SR);ir=np.fft.irfft(F/(1+(f/3800)**2)*(f/(f+180)),len(ir));ir*=np.minimum(1,t/.018);ir/=np.sqrt((ir**2).sum());z=np.zeros(n);z[:min(n,len(ir))]=ir[:n];out[c]+=np.fft.irfft(np.fft.rfft(wet[c])*np.fft.rfft(z),n)*.9   # circular: a volta fica sem emenda
    out=np.tanh(out*1.5)/1.5;f=int(.004*SR);e=np.ones(n);e[:f]=np.linspace(0,1,f);e[-f:]=np.linspace(1,0,f);out*=e
    out.T.astype('f4').tofile(f'out/{d}/m.raw')
    p=subprocess.run(f'ffmpeg -hide_banner -f f32le -ar {SR} -ac 2 -i out/{d}/m.raw -af loudnorm=print_format=json -f null -',shell=True,capture_output=True,text=True).stderr;import json;J=json.loads(p[p.rindex('{'):p.rindex('}')+1]);g=-17-float(J['input_i']);g=min(g,-1-float(J['input_tp']));mx=f'volume={g}dB'
    os.makedirs('pronto',exist_ok=True);subprocess.run(f'ffmpeg -y -loglevel error -f f32le -ar {SR} -ac 2 -i out/{d}/m.raw -af {mx} -c:a libvorbis -q:a 2 pronto/{d}.ogg && ffmpeg -y -loglevel error -f f32le -ar {SR} -ac 2 -i out/{d}/m.raw -af {mx} -c:a libmp3lame -q:a 3 pronto/{d}.mp3',shell=True)
    print(d,round(n/SR),'s LUFS',J['input_i'],'final',round(float(J['input_i'])+g,1),'|',' '.join(info),os.path.getsize(f'pronto/{d}.ogg')//1024,'KB')
