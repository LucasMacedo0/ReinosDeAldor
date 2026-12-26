"""Efeitos sonoros sintetizados por código — originais de Reinos de Aldor."""
import numpy as np, os, subprocess, sys
from scipy.signal import butter, lfilter
SR = 22050
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/arte/som/sfx/'
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(1)
def t_(d): return np.arange(int(SR * d)) / SR
def env(n, a=.005, d=.2, s=0.0, r=.0, curve=4):
    t = np.arange(n) / SR; e = np.where(t < a, t / max(a, 1e-6), np.exp(-(t - a) / max(d, 1e-6) * 1.0)); return e
def lp(x, f, o=2): b, a = butter(o, min(.99, f / (SR / 2)), 'low'); return lfilter(b, a, x)
def hp(x, f, o=2): b, a = butter(o, min(.99, f / (SR / 2)), 'high'); return lfilter(b, a, x)
def bp(x, f1, f2, o=2): b, a = butter(o, [f1 / (SR / 2), min(.99, f2 / (SR / 2))], 'band'); return lfilter(b, a, x)
def noise(d): return rng.uniform(-1, 1, int(SR * d))
def sine(f, d, ph=0):
    f = np.broadcast_to(np.asarray(f, float), (int(SR * d),)); return np.sin(2 * np.pi * np.cumsum(f) / SR + ph)
def saw(f, d):
    f = np.broadcast_to(np.asarray(f, float), (int(SR * d),)); p = np.cumsum(f) / SR; return 2 * (p % 1) - 1
def sq(f, d, duty=.5):
    f = np.broadcast_to(np.asarray(f, float), (int(SR * d),)); p = np.cumsum(f) / SR; return np.where(p % 1 < duty, 1., -1.)
def sweep(f0, f1, d, k=1.0): t = np.linspace(0, 1, int(SR * d)) ** k; return f0 + (f1 - f0) * t
def bell(f, d, ratio=2.76, idx=3, dec=.6):
    t = t_(d); m = np.sin(2 * np.pi * f * ratio * t) * idx * np.exp(-t / (dec * .5)); return np.sin(2 * np.pi * f * t + m) * np.exp(-t / dec)
def mix(*parts):
    n = max(len(p[1]) + int(p[0] * SR) for p in parts); out = np.zeros(n)
    for off, x, *g in parts: s = int(off * SR); out[s:s + len(x)] += x * (g[0] if g else 1)
    return out
def reverb(x, amt=.25, size=.06):
    out = x.copy()
    for i, (dl, g) in enumerate(((size, .5), (size * 1.7, .35), (size * 2.9, .22), (size * 4.3, .14))):
        d = int(dl * SR); y = np.zeros(len(x) + d); y[d:] = x * g; out = np.concatenate([out, np.zeros(max(0, len(y) - len(out)))]); out[:len(y)] += y * amt * 2
    return out
def save(name, x, gain=.9):
    x = np.asarray(x, float); x = x / (np.abs(x).max() + 1e-9) * gain
    fade = min(len(x), int(.01 * SR)); x[-fade:] *= np.linspace(1, 0, fade)
    pcm = (x * 32767).astype('<i2').tobytes()
    p = subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libvorbis', '-q:a', '3', OUT + name + '.ogg'], input=pcm)
    assert p.returncode == 0

def whoosh(d=.22, f0=500, f1=2600):
    n = noise(d); x = np.zeros_like(n); fs = sweep(f0, f1, d)
    for i in range(0, len(n), 256): x[i:i + 256] = bp(n[max(0, i - 512):i + 256], fs[i] * .6, fs[i] * 1.4)[-len(n[i:i + 256]):]
    return x * np.sin(np.linspace(0, np.pi, len(n))) ** 1.5
def thud(f=90, d=.18): t = t_(d); return np.sin(2 * np.pi * sweep(f * 1.8, f * .6, d) * t) * np.exp(-t / .06)
S = {}
for i, (f0, f1, th) in enumerate(((400, 2400, 110), (300, 1800, 90), (600, 3000, 130))):
    S[f'golpe{i + 1}'] = mix((0, whoosh(.2, f0, f1)), (.13, thud(th), .9), (.13, lp(noise(.06), 2500) * np.exp(-t_(.06) / .015), .5))
def crackle(d):
    x = lp(noise(d), 3000) * .3
    for _ in range(int(d * 60)): p = int(rng.uniform(0, len(x) - 200)); x[p:p + 120] += rng.uniform(-1, 1, 120) * np.exp(-np.arange(120) / 20) * rng.uniform(.3, 1)
    return x
S['fogo1'] = mix((0, lp(noise(.5), 1800) * np.exp(-t_(.5) / .2)), (0, crackle(.5), .6), (0, sine(sweep(220, 80, .5), .5) * np.exp(-t_(.5) / .15), .5))
S['fogo2'] = mix((0, whoosh(.35, 200, 1200)), (.05, crackle(.4), .7))
S['flecha'] = mix((0, whoosh(.12, 1500, 4000), .6), (.1, thud(160, .1)), (.1, hp(noise(.03), 2000) * np.exp(-t_(.03) / .008), .5))
def sparkle(notes, d=.09, gap=.07, wave='sine', dec=.25):
    parts = []
    for i, f in enumerate(notes): parts.append((i * gap, (bell(f, d + dec, 2.0, 1.2, dec) if wave == 'bell' else sine(f, d + dec) * np.exp(-t_(d + dec) / dec)), 1))
    return mix(*parts)
S['cura'] = reverb(sparkle([523, 659, 784, 1047, 1319], gap=.06, wave='bell', dec=.35), .3)
S['magia'] = reverb(mix((0, sine(sweep(300, 1200, .4, .5), .4) * np.sin(np.linspace(0, np.pi, int(.4 * SR)))), (0, sparkle([880, 1175, 1568], gap=.08, wave='bell'), .6)), .3)
S['moedas'] = mix(*[(i * .045 + rng.uniform(0, .01), bell(rng.uniform(2400, 3400), .25, 1.41, 1.5, .12), .6) for i in range(5)])
S['venda'] = mix((0, S['moedas'], .7), (.12, bell(1568, .6, 2.0, 1, .3)), (.22, bell(2093, .7, 2.0, 1, .35)))
S['clique'] = hp(noise(.02), 2500) * np.exp(-t_(.02) / .004) + sine(1800, .02) * np.exp(-t_(.02) / .005) * .5
S['pesca'] = mix((0, whoosh(.3, 600, 2000), .8), (.32, sine(sweep(900, 300, .15), .15) * np.exp(-t_(.15) / .05), .6), (.32, lp(noise(.2), 1500) * np.exp(-t_(.2) / .06), .5))
def splash(d=.45): n = noise(d); return lp(n, 2200) * np.exp(-t_(d) / .1) + bp(noise(d), 300, 900) * np.exp(-t_(d) / .2) * .6
S['respingo'] = mix((0, splash()), (.05, sparkle([1200, 900], gap=.05), .3))
S['fisgada'] = reverb(sparkle([659, 784, 988, 1319], gap=.08, wave='bell', dec=.3), .25)
def metal(f, d=.9, n=6):
    t = t_(d); x = np.zeros(len(t))
    for k, r in enumerate((1, 2.41, 3.83, 5.2, 6.7, 8.1)[:n]): x += np.sin(2 * np.pi * f * r * t) * np.exp(-t / (d * .4 / (1 + k * .5))) / (1 + k * .6)
    return x
S['martelo'] = mix((0, thud(120, .15)), (0, metal(620, .7), .5), (0, hp(noise(.03), 1500) * np.exp(-t_(.03) / .006), .6))
S['metal'] = mix((0, metal(840, .8)), (0, hp(noise(.02), 2000) * np.exp(-t_(.02) / .005), .5))
S['sino'] = reverb(mix((0, bell(1046, 1.4, 2.76, 2.6, .7)), (0, bell(1568, 1.0, 2.76, 1.4, .5), .4)), .25)
S['pagina'] = bp(noise(.25), 1500, 6000) * np.sin(np.linspace(0, np.pi, int(.25 * SR))) ** 2 * (1 + .6 * np.sin(np.linspace(0, 30, int(.25 * SR))))
def creak(d=.8):
    f = 70 + 30 * np.sin(np.linspace(0, 9, int(d * SR))) + rng.normal(0, 6, int(d * SR)).cumsum() * .02
    return bp(saw(f, d), 300, 2400) * np.sin(np.linspace(0, np.pi, int(d * SR))) ** .6
S['porta'] = mix((0, creak(.7), .7), (.65, thud(80, .25)))
S['portal'] = reverb(mix((0, sine(sweep(200, 900, 1.0, .7), 1.0) * np.sin(np.linspace(0, np.pi, SR)) * .6), (0, lp(noise(1.0), 1200) * np.sin(np.linspace(0, np.pi, SR)), .5),
                         (.3, sparkle([1319, 1568, 1976, 2637], gap=.09, wave='bell'), .4)), .35, .08)
def growl(f0=70, d=1.0, rough=1.0, bright=1600):
    f = f0 * (1 + .25 * np.sin(np.linspace(0, 3, int(d * SR)))) + rng.normal(0, 1, int(d * SR)).cumsum() * .01 * f0
    x = saw(f, d) + rough * lp(noise(d), bright) * .8; x = lp(x, bright) * (np.sin(np.linspace(0, np.pi, int(d * SR))) ** .5)
    am = 1 + .5 * np.sin(2 * np.pi * 22 * t_(d)); return x * am
S['rugido1'] = reverb(growl(55, 1.3, 1.2, 1200), .3, .07)
S['rugido2'] = reverb(growl(80, .9, .8, 1800), .25)
def arp(notes, d=.11, wave='sq', dec=.3, duty=.25):
    parts = []
    for i, f in enumerate(notes):
        L = d + dec; x = (sq(f, L, duty) * .5 if wave == 'sq' else sine(f, L)) * np.exp(-t_(L) / dec)
        parts.append((i * d, lp(x, 5000)))
    return mix(*parts)
S['nivel'] = reverb(mix((0, arp([523, 659, 784, 1047], .09, 'sq', .22)), (.36, arp([784, 988, 1175, 1568], .07, 'sq', .5), .9), (.36, sparkle([2093, 2637], gap=.1, wave='bell'), .3)), .25)
S['tada'] = reverb(mix((0, arp([392, 523], .1, 'sq', .1)), (.2, mix((0, sq(523, .7, .3) * np.exp(-t_(.7) / .35)), (0, sq(659, .7, .3) * np.exp(-t_(.7) / .35)), (0, sq(784, .7, .3) * np.exp(-t_(.7) / .35))), .5)), .25)
S['missao'] = reverb(mix((0, bell(880, .5, 2.0, 1.2, .25)), (.12, bell(1319, .7, 2.0, 1.2, .35))), .25)
S['janela'] = bp(noise(.18), 800, 4000) * np.sin(np.linspace(0, np.pi, int(.18 * SR))) ** 2 * .6 + sine(sweep(600, 900, .18), .18) * np.exp(-t_(.18) / .05) * .2
S['entrar'] = reverb(mix((0, bell(659, .8, 2.0, 1.4, .4)), (.15, bell(988, .8, 2.0, 1.4, .4)), (.3, bell(1319, 1.0, 2.0, 1.4, .5))), .3)
S['cavar'] = mix((0, lp(noise(.25), 900) * np.exp(-t_(.25) / .06)), (0, thud(70, .2), .7), (.08, bp(noise(.15), 1500, 5000) * np.exp(-t_(.15) / .04), .4))
def rustle(d=.6):
    x = bp(noise(d), 1500, 7000) * .4
    for _ in range(int(d * 40)): p = int(rng.uniform(0, len(x) - 400)); x[p:p + 300] += bp(rng.uniform(-1, 1, 300), 2000, 8000) * np.hanning(300) * rng.uniform(.4, 1)
    return x * np.sin(np.linspace(0, np.pi, len(x)))
S['colher'] = rustle(.55)
S['agua'] = mix((0, splash(.35), .7), (.1, sine(sweep(500, 1200, .12), .12) * np.exp(-t_(.12) / .04), .3), (.22, sine(sweep(450, 1000, .1), .1) * np.exp(-t_(.1) / .03), .25))
def crunch(n=3, gap=.12): return mix(*[(i * gap, bp(noise(.08), 800, 5000) * np.exp(-t_(.08) / .02) * rng.uniform(.6, 1)) for i in range(n)])
S['comer'] = crunch(3, .14)
S['minerar1'] = mix((0, metal(1400, .5, 4), .7), (0, hp(noise(.03), 2500) * np.exp(-t_(.03) / .006)), (.02, lp(noise(.2), 1200) * np.exp(-t_(.2) / .05), .5))
S['minerar2'] = mix((0, lp(noise(.4), 700) * np.exp(-t_(.4) / .1)), (.05, crunch(4, .07), .6))
def rattle(n=8, gap=.04, f=2500): return mix(*[(i * gap + rng.uniform(0, .015), bp(noise(.03), f * .6, f * 1.6) * np.exp(-t_(.03) / .006) * rng.uniform(.5, 1)) for i in range(n)])
S['ossos'] = rattle(10, .035)
def moan(f0=140, d=1.2):
    f = f0 * (1 + .12 * np.sin(np.linspace(0, 5, int(d * SR)))) * np.linspace(1.1, .85, int(d * SR))
    x = saw(f, d); x = bp(x, 300, 900) + bp(x, 1000, 1400) * .5; return x * np.sin(np.linspace(0, np.pi, int(d * SR)))
S['morto1'] = reverb(moan(130, 1.2), .35, .08)
S['morto2'] = mix((0, rattle(14, .05, 2000)), (0, moan(220, .8), .3))
S['orc1'] = growl(110, .6, .9, 2200)
def chatter(f0=500, n=5, d=.07):
    return mix(*[(i * d * 1.3, bp(saw(f0 * rng.uniform(.8, 1.3) * np.linspace(1, 1.25, int(d * SR)), d), 600, 3000) * np.sin(np.linspace(0, np.pi, int(d * SR)))) for i in range(n)])
S['orc2'] = chatter(420, 5)
S['rato'] = mix((0, sine(sweep(2400, 3200, .12), .12) * np.sin(np.linspace(0, np.pi, int(.12 * SR)))), (.15, sine(sweep(2600, 3600, .1), .1) * np.sin(np.linspace(0, np.pi, int(.1 * SR))), .8), (0, growl(200, .3, .5, 2500), .3))
S['lobo'] = growl(95, .8, 1.0, 1500)
def laugh(f0=180, n=5):
    parts = []
    for i in range(n):
        d = .13; f = f0 * (1 - i * .04) * np.linspace(1.1, .9, int(d * SR)); x = saw(f, d); x = bp(x, 400, 1100) + bp(x, 1200, 2600) * .6
        parts.append((i * .17, x * np.sin(np.linspace(0, np.pi, int(d * SR))) ** .8))
    return reverb(mix(*parts), .35, .07)
S['risada'] = laugh(170, 5)
for k, x in S.items(): save(k, x)
print(len(S), 'efeitos')
