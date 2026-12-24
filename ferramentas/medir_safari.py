import json,urllib.request,time,subprocess,sys,base64,os
pass
SET=open('cidade.json').read()
B='http://127.0.0.1:4455'
def rq(m,p,d=None,t=100):
    r=urllib.request.Request(B+p,method=m,data=None if d is None else json.dumps(d).encode(),headers={'Content-Type':'application/json'}); 
    op=urllib.request.build_opener(urllib.request.ProxyHandler({}))
    try: return json.loads(op.open(r,timeout=t).read())['value']
    except urllib.error.HTTPError as e: print('ERR',e.read()[:400]); raise
env=dict(os.environ,DISPLAY=':77',WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS='1',LIBGL_ALWAYS_SOFTWARE='1',no_proxy='*',HOME='/root')
for k in ('http_proxy','https_proxy','HTTP_PROXY','HTTPS_PROXY','all_proxy','ALL_PROXY'): env.pop(k,None)
X=subprocess.Popen(['Xvfb',':77','-screen','0','900x1000x24'],stdout=-3,stderr=-3); time.sleep(1.5)
W=subprocess.Popen(['WebKitWebDriver','--port=4455','--host=127.0.0.1'],env=env,stdout=open('/tmp/wkd.txt','w'),stderr=-2); time.sleep(1.5)
try:
  for port in sys.argv[1:]:
    s=rq('POST','/session',{'capabilities':{'alwaysMatch':{'webkitgtk:browserOptions':{'binary':'/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser','args':['--automation']}}}}); S='/session/'+s['sessionId']
    rq('POST',S+'/window/rect',{'x':0,'y':0,'width':500,'height':900}); rq('POST',S+'/timeouts',{'script':90000})
    ex=lambda j,*a: rq('POST',S+'/execute/async',{'script':"const cb=arguments[arguments.length-1],A=arguments;(async()=>{"+j+"})().then(r=>cb(r===undefined?null:r),e=>cb('ERRO '+e+' '+(e.stack||'').slice(0,300)))",'args':list(a)})
    rq('POST',S+'/url',{'url':f'http://localhost:{port}/index.html'}); time.sleep(4)
    ex("localStorage.setItem('aldor-adm-cities',A[0]);localStorage.setItem('aldor-gfx','alta')",SET); rq('POST',S+'/url',{'url':f'http://localhost:{port}/index.html'}); time.sleep(7)
    print(port,ex("const w=m=>new Promise(r=>setTimeout(r,m));lUser.value='m9';lGo.click();await w(900);cNew.click();await w(700);document.querySelector('[data-cls=arqueira]').click();crName.value='Teste';crGo.click();await w(7000);const t=document.querySelector('#tutSkip');t&&t.click();RELOGIO.acerta({es:'verao'});window.gfxTick=()=>{};return [navigator.userAgent,innerWidth,innerHeight,devicePixelRatio,cv.width,cv.height,typeof APPLE==='undefined'?'-':APPLE,GFX.lvl].join(' ')"))
    for c,x,y in (('nevalia',121,107),('nevalia',140,130),('ANDA',121,102)):
        print(port,c,x,y,ex("""const w=m=>new Promise(r=>setTimeout(r,m));const an=A[0]==='ANDA';await enterCity([A[1],A[2]],'nevalia');await w(an?2500:9000);if(an){held.push('pl')}let n=0,js=0,t0=performance.now();const r0=render;render=function(){const a=performance.now();r0();js+=performance.now()-a;n++};await w(6000);const d=performance.now()-t0;render=r0;held.length=0;return {fps:+(n*1000/d).toFixed(1),desenho_ms:+(js/n).toFixed(1),alb:typeof ALB==='undefined'?0:[ALB.pgs.length,ALB.cop,ALB.dir,ALB.alb]}""",c,x,y))
    open(f'/tmp/wk_{port}.png','wb').write(base64.b64decode(rq('GET',S+'/screenshot')))
    rq('DELETE',S)
finally: W.kill(); X.kill()
