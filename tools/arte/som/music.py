"""Músicas originais de Reinos de Aldor, compostas e sintetizadas por código.
Cada música: tonalidade, andamento, progressão de acordes, seções e instrumentos.
A melodia nasce de motivos curtos (sementes fixas), repetidos e variados."""
import numpy as np, os, subprocess, sys
from scipy.signal import butter, lfilter
SR = 22050
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/arte/som/music/'
os.makedirs(OUT, exist_ok=True)
MODES = {'maior': [0, 2, 4, 5, 7, 9, 11], 'menor': [0, 2, 3, 5, 7, 8, 10], 'harm': [0, 2, 3, 5, 7, 8, 11], 'dorio': [0, 2, 3, 5, 7, 9, 10], 'lidio': [0, 2, 4, 6, 7, 9, 11], 'mixo': [0, 2, 4, 5, 7, 9, 10]}
def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def lp(x, f, o=2): b, a = butter(o, min(.99, f / (SR / 2)), 'low'); return lfilter(b, a, x)
def hp(x, f, o=2): b, a = butter(o, min(.99, f / (SR / 2)), 'high'); return lfilter(b, a, x)

# ------------------------------------------------------------------ instrumentos
def adsr(n, a=.01, d=.1, s=.6, r=.08):
    t = np.arange(n) / SR; L = n / SR; e = np.ones(n) * s
    e = np.where(t < a, t / a, np.where(t < a + d, 1 - (1 - s) * (t - a) / d, s))
    rel = max(0, L - r); e = np.where(t > rel, e * np.clip((L - t) / r, 0, 1), e); return e
def phase(f, n, vib=0.0, vr=5.5, vdel=.12):
    t = np.arange(n) / SR; ff = f * (1 + vib * np.sin(2 * np.pi * vr * t) * np.clip((t - vdel) * 4, 0, 1)); return np.cumsum(ff) / SR
def i_square(f, n, duty=.5, vib=.004): p = phase(f, n, vib) % 1; return np.where(p < duty, 1., -1.) * adsr(n, .006, .12, .55, .05) * .32
def i_tri(f, n): p = phase(f, n) % 1; return (4 * np.abs(p - .5) - 1) * adsr(n, .004, .08, .8, .04) * .55
def i_pulse(f, n): p = phase(f, n) % 1; return np.where(p < .125, 1., -1.) * adsr(n, .002, .06, .2, .03) * .16
def i_saw_pad(f, n):
    x = sum(2 * ((phase(f * d, n)) % 1) - 1 for d in (.996, 1.004, 2.002)) / 3; return lp(x, 1400) * adsr(n, .25, .3, .8, .3) * .22
def i_bell(f, n):
    t = np.arange(n) / SR; m = np.sin(2 * np.pi * f * 3.5 * t) * 2.2 * np.exp(-t / .25); return np.sin(2 * np.pi * f * t + m) * np.exp(-t / .7) * .32
def i_flute(f, n): p = phase(f, n, .006, 5.0, .18); x = np.sin(2 * np.pi * p) + .15 * np.sin(4 * np.pi * p); return lp(x + np.random.default_rng(int(f)).normal(0, .03, n), 3000) * adsr(n, .05, .1, .8, .08) * .38
def i_pluck(f, n, bright=.5):
    t = np.arange(n) / SR; x = np.zeros(n)
    for k in range(1, 9):
        if f * k > SR / 2.2: break
        x += np.sin(2 * np.pi * f * k * t) / k ** 1.25 * np.exp(-t * (2.2 + k * 1.1))
    return x * np.minimum(1, t / .002) * .42
def i_organ(f, n): p = phase(f, n); x = np.sin(2 * np.pi * p) + .5 * np.sin(4 * np.pi * p) + .25 * np.sin(6 * np.pi * p); return x * adsr(n, .02, .1, .85, .1) * .2
INST = {'sq': i_square, 'sq25': lambda f, n: i_square(f, n, .25), 'sq12': lambda f, n: i_square(f, n, .125, .006), 'tri': i_tri, 'pulse': i_pulse, 'pad': i_saw_pad, 'bell': i_bell, 'flute': i_flute, 'pluck': i_pluck, 'organ': i_organ}
def kick(n): t = np.arange(n) / SR; return np.sin(2 * np.pi * (50 + 90 * np.exp(-t / .03)) * t) * np.exp(-t / .12) * .9
def snare(n, rng): t = np.arange(n) / SR; return (hp(rng.uniform(-1, 1, n), 1200) * .7 + np.sin(2 * np.pi * 190 * t) * .4) * np.exp(-t / .07) * .5
def hat(n, rng, op=False): t = np.arange(n) / SR; return hp(rng.uniform(-1, 1, n), 6000) * np.exp(-t / (.09 if op else .025)) * .25
def tamb(n, rng): t = np.arange(n) / SR; return hp(rng.uniform(-1, 1, n), 4000) * np.exp(-t / .05) * (1 + .5 * np.sin(2 * np.pi * 60 * t)) * .16
def tom(n, f=110): t = np.arange(n) / SR; return np.sin(2 * np.pi * f * (1 + .6 * np.exp(-t / .05)) * t) * np.exp(-t / .2) * .6
DRUMS = {   # passos de 16 avos por compasso (4/4) ou 12 (3/4): k bumbo, s caixa, h chimbal, o chimbal aberto, t pandeiro, m tom
  'marcha': ['k...h...s...h...', 'k...h.k.s...h.h.'], 'calma': ['k.......h.......', 'k.......h...h...'], 'batalha': ['k.h.s.h.k.k.s.hh', 'k.hks.h.k.h.s.ho'],
  'tropical': ['k..tk.t.k..tk.ts', 'k..tk.t.k..tktts'], 'valsa': ['k...h...h...', 'k...h...h.h.'], 'dark': ['k.......m.......', 'k.....k.m...m.m.'], 'nenhum': ['................'],
  'mina': ['k...m...k.k.m...', 'k...m.m.k...m.mm'], 'natal': ['k...t.t.s...t.t.', 'k...t.t.s..tt.t.']}

# ------------------------------------------------------------------ composição
class Song:
    def __init__(s, name, root, mode, bpm, prog, form, lead='sq', bass='tri', arp='pulse', pad=False, drums='marcha', meter=4, seed=1, lead_oct=0,
                 counter=None, bass_style='oitavas', swing=0.0, bars_per_chord=1, density=.6, rev=.25, melody_range=(0, 10)):
        s.__dict__.update(locals()); del s.__dict__['s']
        s.scale = MODES[mode]; s.rng = np.random.default_rng(seed)
        s.steps = 16 if meter == 4 else 12; s.step_t = 60 / bpm / 4
    def chord(s, deg):
        sc = s.scale; return [s.root + sc[(deg + k) % 7] + 12 * ((deg + k) // 7) for k in (0, 2, 4)]
    def deg_pitch(s, d):
        return s.root + 12 + s.lead_oct * 12 + s.scale[d % 7] + 12 * (d // 7)
    def motif(s, rng):
        """ritmo de 2 compassos (em passos) e contorno em graus"""
        total = s.steps * 2; durs = []
        choices = [2, 2, 4, 4, 4, 6, 8] if s.density < .7 else [2, 2, 2, 4, 4, 1, 1]
        while sum(durs) < total - 4:
            d = int(rng.choice(choices)); durs.append(d)
        durs.append(total - sum(durs))
        if durs[-1] <= 0: durs = durs[:-1]; durs[-1] += total - sum(durs)
        contour = [0]
        for _ in durs[1:]: contour.append(contour[-1] + int(rng.choice([-2, -1, -1, 1, 1, 2, 0, 3, -3])))
        return durs, contour
    def melody(s):
        notes = []; rng = s.rng; M = {}
        for sec in sorted(set(s.form)): M[sec] = [s.motif(rng) for _ in range(2)]
        bar = 0
        for sec in s.form:
            mot = M[sec]
            for ph in range(len(s.prog) // 2 if len(s.prog) >= 2 else 1):
                durs, cont = mot[ph % 2]
                base_chord_deg = s.prog[(ph * 2) % len(s.prog)]
                lvl = {'A': 2, 'B': 4, 'C': 3, 'D': 1}.get(sec, 2) + base_chord_deg % 3
                pos = 0
                for i, (d, c) in enumerate(zip(durs, cont)):
                    step_bar = bar + (pos // s.steps); cd = s.prog[(step_bar // s.bars_per_chord) % len(s.prog)]
                    dg = lvl + c
                    strong = (pos % (s.steps // 2) == 0)
                    if strong:   # nota do acorde no tempo forte
                        tones = [cd, cd + 2, cd + 4, cd + 7]; dg = min(tones, key=lambda tt: abs(tt - dg))
                    if i == len(durs) - 1 and ph % 2 == 1: dg = min([cd, cd + 7, cd + 2], key=lambda tt: abs(tt - dg))
                    dg = int(np.clip(dg, s.melody_range[0], s.melody_range[1]))
                    rest = rng.random() < .08 and not strong
                    if not rest: notes.append((bar * s.steps + pos, d, s.deg_pitch(dg)))
                    pos += d
                bar += 2
        return notes, bar
    def render(s):
        notes, nbars = s.melody(); st = s.step_t; L = int(nbars * s.steps * st * SR) + SR
        mixb = {k: np.zeros(L) for k in ('lead', 'bass', 'arp', 'pad', 'drum', 'counter')}
        def put(buf, start_step, x):
            sw = s.swing * st if (start_step % 2 == 1) else 0
            i0 = int((start_step * st + sw) * SR); n = min(len(x), L - i0)
            if n > 0: buf[i0:i0 + n] += x[:n]
        inst = INST[s.lead]
        for (p0, d, m) in notes: put(mixb['lead'], p0, inst(hz(m), int(d * st * SR * .95)))
        if s.counter:   # segunda voz uma terça abaixo nas notas longas
            ci = INST[s.counter]
            for (p0, d, m) in notes:
                if d >= 4: put(mixb['counter'], p0, ci(hz(m - (3 if s.mode in ('menor', 'harm', 'dorio') else 4)), int(d * st * SR * .9)) * .55)
        rng = np.random.default_rng(s.seed + 7)
        for b in range(nbars):
            cd = s.prog[(b // s.bars_per_chord) % len(s.prog)]; ch = s.chord(cd); r = ch[0] - 12
            bs = INST[s.bass]
            if s.bass_style == 'oitavas':
                for k in range(0, s.steps, 4 if s.steps == 16 else 4): put(mixb['bass'], b * s.steps + k, bs(hz(r + (12 if (k // 4) % 2 else 0)), int(3.6 * st * SR)))
            elif s.bass_style == 'longo': put(mixb['bass'], b * s.steps, bs(hz(r), int(s.steps * st * SR * .95)))
            elif s.bass_style == 'caminhando':
                seq = [r, r + 7, r + 12, r + 7] if s.steps == 16 else [r, r + 7, r + 12]
                for k, m in enumerate(seq): put(mixb['bass'], b * s.steps + k * 4, bs(hz(m), int(3.7 * st * SR)))
            elif s.bass_style == 'valsa':
                put(mixb['bass'], b * s.steps, bs(hz(r), int(3.8 * st * SR)))
                for k in (4, 8): put(mixb['pad'], b * s.steps + k, sum(INST['pluck'](hz(m), int(3.6 * st * SR)) for m in ch) * .4)
            if s.arp:
                ai = INST[s.arp]; pat = ch + [ch[1] + 12, ch[0] + 12, ch[2]]
                for k in range(0, s.steps, 2): put(mixb['arp'], b * s.steps + k, ai(hz(pat[(k // 2) % len(pat)] + 12), int(1.8 * st * SR)))
            if s.pad: put(mixb['pad'], b * s.steps, sum(INST['pad'](hz(m), int(s.steps * st * SR)) for m in ch))
            pats = DRUMS[s.drums]; pat = pats[(b % 4 == 3) * (len(pats) - 1)]
            for k, c in enumerate(pat[:s.steps]):
                n = int(.3 * SR)
                if c == 'k': put(mixb['drum'], b * s.steps + k, kick(n))
                elif c == 's': put(mixb['drum'], b * s.steps + k, snare(n, rng))
                elif c == 'h': put(mixb['drum'], b * s.steps + k, hat(n, rng))
                elif c == 'o': put(mixb['drum'], b * s.steps + k, hat(n, rng, True))
                elif c == 't': put(mixb['drum'], b * s.steps + k, tamb(n, rng))
                elif c == 'm': put(mixb['drum'], b * s.steps + k, tom(n))
        g = {'lead': 1.0, 'counter': .8, 'bass': .9, 'arp': .7, 'pad': .8, 'drum': .75}
        y = sum(lp(mixb[k], 6500) * g[k] for k in mixb)
        y = reverb(y, s.rev)
        loop = int(nbars * s.steps * st * SR); tail = y[loop:]; y = y[:loop].copy(); y[:len(tail)] += tail   # cauda volta para o começo (laço sem corte)
        y = np.tanh(y / (np.abs(y).max() + 1e-9) * 1.6) * .92
        return y
def reverb(x, amt=.25):
    out = np.concatenate([x, np.zeros(int(SR * 1.2))])
    for dl, g in ((.031, .6), (.047, .5), (.071, .4), (.113, .3), (.167, .22), (.233, .15)):
        d = int(dl * SR); y = np.zeros_like(out); y[d:] = out[:-d] * g; out = out + lp(y, 3500) * amt
    return out
def save(name, y):
    pcm = (np.clip(y, -1, 1) * 32767).astype('<i2').tobytes()
    p = subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libvorbis', '-q:a', '2', OUT + name + '.ogg'], input=pcm); assert p.returncode == 0

C4 = 60
SONGS = [
  Song('tema_aldor', C4 - 3, 'maior', 108, [0, 4, 5, 3, 0, 4, 3, 4], 'AABA', lead='sq', counter='sq25', arp='pulse', pad=True, drums='marcha', seed=11, bass_style='caminhando'),
  Song('vila_aurora', C4 + 2, 'maior', 92, [0, 3, 4, 0, 5, 3, 1, 4], 'AABA', lead='flute', counter='pluck', arp='pluck', pad=False, drums='calma', seed=23, bass_style='oitavas', swing=.18, density=.55),
  Song('batalha_chefe', C4 - 4, 'harm', 152, [0, 5, 3, 4, 0, 5, 6, 4], 'AABB', lead='sq25', counter='sq12', arp='pulse', pad=True, drums='batalha', seed=37, bass_style='oitavas', density=.8),
  Song('noite_de_natal', C4 + 5, 'maior', 120, [0, 3, 4, 0, 5, 1, 4, 0], 'AABA', lead='bell', counter='flute', arp='pulse', pad=True, drums='natal', seed=41, meter=3, bass_style='valsa'),
  Song('esgotos', C4 - 5, 'menor', 84, [0, 0, 5, 4, 0, 0, 3, 4], 'ABAB', lead='sq12', counter=None, arp=None, pad=True, drums='dark', seed=53, bass_style='caminhando', density=.5, melody_range=(-2, 7)),
  Song('mata_sombria', C4 - 1, 'dorio', 96, [0, 3, 0, 6, 0, 3, 4, 0], 'AABA', lead='flute', counter='sq25', arp='pluck', pad=True, drums='calma', seed=61, bass_style='longo', density=.5),
  Song('cripta', C4 - 6, 'harm', 76, [0, 5, 3, 4, 0, 1, 4, 4], 'ABAB', lead='organ', counter='bell', arp=None, pad=True, drums='dark', seed=71, bass_style='longo', density=.45, rev=.4),
  Song('minas', C4 - 7, 'menor', 110, [0, 6, 5, 4, 0, 6, 3, 4], 'AABA', lead='sq25', counter=None, arp='pulse', pad=False, drums='mina', seed=83, bass_style='caminhando', density=.6),
  Song('gelo_eterno', C4 + 4, 'lidio', 88, [0, 1, 0, 4, 5, 1, 4, 0], 'AABA', lead='bell', counter='flute', arp='pulse', pad=True, drums='calma', seed=97, bass_style='longo', density=.5, rev=.4),
  Song('masmorra', C4 - 2, 'menor', 124, [0, 5, 6, 4, 0, 3, 6, 4], 'AABA', lead='sq', counter='sq12', arp='pulse', pad=True, drums='marcha', seed=101, bass_style='oitavas', density=.65),
  Song('porto_coral', C4 + 7, 'mixo', 116, [0, 6, 3, 0, 0, 6, 4, 0], 'AABA', lead='pluck', counter='flute', arp='pluck', pad=False, drums='tropical', seed=113, bass_style='caminhando', swing=.22, density=.7),
  Song('lar_doce_lar', C4, 'maior', 80, [0, 5, 3, 4, 0, 5, 1, 4], 'AABA', lead='flute', counter='pluck', arp='pluck', pad=True, drums='nenhum', seed=127, bass_style='valsa', meter=3, density=.5),
]
if __name__ == '__main__':
    only = sys.argv[2].split(',') if len(sys.argv) > 2 else None
    for S in SONGS:
        if only and S.name not in only: continue
        y = S.render(); save(S.name, y); print(S.name, round(len(y) / SR, 1), 's', flush=True)
