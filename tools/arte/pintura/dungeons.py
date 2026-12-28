"""Chão, parede, topo e líquido das 11 dungeons (arte original)."""
from chao import *
import sys
TOM = { 'esgoto': dict(p='tijolo', ch='tijolo', c='#77806a', j='#33392a', m='#5e7a34', w='#8a9276', t='#2b3226', l=('#3f6a26', '#8aa83a', (210, 255, 120))),
 'floresta': dict(p='tijolo', ch='laje', c='#8b9278', j='#434a30', m='#5f8a34', w='#959c80', t='#2c4526', l=('#1f5a62', '#3a8a8c', (170, 230, 220))),
 'caverna': dict(p='rocha', ch='terra', c='#8a6c4a', c2='#ad8c62', w='#93785a', t='#3a2e24', l=('#1c4456', '#33748a', (160, 215, 230))),
 'cripta': dict(p='tijolo', ch='laje', c='#767086', j='#33303e', m=None, w='#8d86a2', t='#292634', l=('#1c2348', '#3b4684', (150, 160, 240)), runa=(150, 130, 220)),
 'pantano': dict(p='rocha', ch='terra', c='#5e6236', c2='#878a4e', w='#747c4c', t='#28301c', l=('#4a7a1e', '#a4c83a', (230, 255, 130)), m='#6a9434'),
 'mina': dict(p='rocha', ch='terra', c='#7e7266', c2='#a2957f', w='#9a9080', t='#37322d', l=('#22485a', '#3e7488', (160, 215, 230))),
 'gelo': dict(p='tijolo', ch='laje', c='#a9c6da', j='#6f93b0', m=None, w='#a6c8e2', t='#54789c', l=('#3a7ab0', '#86c4e6', (235, 250, 255)), neve=1),
 'lava': dict(p='rocha', ch='lava', c='#4b3a34', w='#6b4436', t='#2a1c18', l=('#c8400c', '#ffb43c', (255, 240, 150))),
 'abismo': dict(p='tijolo', ch='laje', c='#4a3e60', j='#1c1528', m=None, w='#68568c', t='#1c162c', l=('#3a1464', '#7e3ac0', (220, 160, 255)), runa=(190, 110, 255)),
 'cristal': dict(p='rocha', ch='laje', c='#5c8490', j='#2a4854', m=None, w='#5e8ca0', t='#22404c', l=('#1c8aa4', '#66dcee', (220, 255, 255)), runa=(120, 236, 255)),
 'natal': dict(p='tijolo', ch='neve', c='#dfe6f0', w='#a8604e', t='#8494ac', l=('#4684b4', '#96ccea', (240, 250, 255)), neve=1),
 # cavernas da v160: rocha no lugar do tijolo
 'cav_toca': dict(p='rocha', ch='terra', c='#6a5236', c2='#94764c', w='#7c6a4e', t='#33291c', l=('#1f5a62', '#3a8a8c', (170, 230, 220)), m='#5f8a34'),
 'cav_gelo': dict(p='rocha', ch='terra', c='#86a8c4', c2='#c4dcec', w='#7fa8cc', t='#3c5e80', l=('#3a7ab0', '#86c4e6', (235, 250, 255)), neve=1),
 'cav_ninho': dict(p='rocha', ch='terra', c='#5e4636', c2='#8e6c48', w='#86604a', t='#2e211c', l=('#c8400c', '#ffb43c', (255, 240, 150)), m=None) }
def tijolo(seed, cor, junta, bh=16, bw=(26, 46), musgo=None, alt=2.0):
    n = N // bh; return lajes(seed, cor, junta, (bh,) * n, bw, .30, musgo, .15, alt, 14, 2.6)[0]
def tema(k, s):
    t = TOM[k]; ch = t['ch']
    if ch == 'laje': fl = lajes(s, t['c'], t['j'], musgo=t.get('m'), trinca=.0)[0]
    elif ch == 'tijolo': fl = tijolo(s, t['c'], t['j'], 21.3333 and 16, (28, 40), t.get('m'), 1.2)
    elif ch == 'neve': fl = neve(s)
    elif ch == 'lava':
        fl = lava(s, (92, 72, 66), n=6); e, i, _, _ = pcel(6, 6, s, .85, .9); fl = relevo(np.array(hexc(t['c'])) * (.7 + .5 * pf(12, s + 2))[..., None], pf(9, s + 4, 4) * 5, 1.); cr = np.abs(pf(5, s + 6, 4) - .5); cr = cr + (pf(4, s + 7, 2) < .5) * .05; fl = mix(fl + ((1 - sm(cr, 0, .05)) * 60)[..., None] * v(1, .35, .05), v(255, 176, 60), 1 - sm(cr, .004, .013))
    else:
        fl = terra(s, t['c'], t['c2'], .16)
        if t.get('m'): fl = mix(fl, gramado(s + 5, '#3e5a24', '#6a8a34', '#a8b04a', .8), sm(pf(5, s + 8), .54, .64))
    if t.get('neve') and ch in ('laje', 'terra'): fl = mix(fl, neve(s + 3), sm(pf(4, s + 11), .55, .66) * .85)
    if t.get('runa'):
        o = Image.fromarray(np.zeros((NN, NN), np.uint8)); from PIL import ImageDraw; d = ImageDraw.Draw(o); r = np.random.default_rng(s)
        for _ in range(4):
            cx, cy = r.integers(24, N - 24, 2) * K; d.ellipse([cx - 9 * K, cy - 9 * K, cx + 9 * K, cy + 9 * K], outline=200, width=K); a = r.uniform(0, 6); pts = [(cx + 8 * K * math.cos(a + q), cy + 8 * K * math.sin(a + q)) for q in (0, 2.09, 4.19)]; d.line(pts + pts[:1], fill=230, width=K)
        m = np.array(o) / 255.; gl = cv2.GaussianBlur(m, (0, 0), 3 * K) * 2.2; fl = fl + (m * .8 + gl * .5)[..., None] * np.array(t['runa'])
    # topo das paredes: rocha bruta escura
    tp = pedras(9, 9, s + 20, t['t'], '#%02x%02x%02x' % tuple(int(c * .45) for c in hexc(t['t'])), .4, 10, .85, .05, 4.5, None, 1.1)[0] * 1.05
    if k == 'floresta': tp = mix(tp, gramado(s + 22, '#28421f', '#456a2e', '#7c8a40'), sm(pf(5, s + 23), .36, .52))
    if t.get('neve') and k != 'cav_gelo': tp = mix(tp, neve(s + 24) * .92, sm(pf(5, s + 25), .40, .54))
    # face da parede (64 de altura): 8 fileiras não, 4 de blocos, com musgo e sombra embaixo
    if t['p'] == 'tijolo': fc = tijolo(s + 30, t['w'], '#%02x%02x%02x' % tuple(int(c * .34) for c in hexc(t['w'])), 16, (26, 46), t.get('m'), 2.8)[:64 * K]
    else: fc = pedras(9, 11, s + 30, t['w'], '#%02x%02x%02x' % tuple(int(c * .34) for c in hexc(t['w'])), .34, 14, .8, .05, 5.0, t.get('m'), .9)[0][:64 * K]
    y = np.arange(64 * K) / K / 63; fc = fc * (1.16 - .52 * y ** 1.4)[:, None, None]; q = np.exp(-(np.arange(64 * K) / K / 2.2) ** 2)[:, None, None]; fc = fc * (1 + q * .5) + q * 14
    if t.get('neve'): h = 5 + pr(12, s + 33)[0] * 7; m = sm(h[None, :] - (np.arange(64 * K) / K)[:, None], -1, 1.5); fc = mix(fc, v(236, 242, 250) * np.ones((64 * K, NN, 3)), m)
    l1, l2, lb = t['l']; L0 = agua(s + 40, l1, l2, lb, 5); L1 = agua(s + 41, l1, l2, lb, 5)
    if k in ('lava', 'cav_ninho'): L0 = lava(s + 40, (120, 34, 14), n=7); L1 = lava(s + 41, (120, 34, 14), n=7)
    lf = fl.mean(); fl = fl * (.80 if lf < 170 else .92); fl = fl * .86 + fl.mean() * .14 * np.ones(3); fc = fc * 1.14
    if K > 1: fl, tp, L0, L1 = (fino(a, i) for i, a in enumerate((fl, tp, L0, L1))); fc = fc + (fc - cv2.GaussianBlur(fc.astype(np.float32), (0, 0), 1.3)) * .5
    if k == 'cav_gelo': fl, fc = (a * np.array([.84, .98, 1.12]) for a in (fl, fc)); tp = tp * np.array([.62, .72, .86])
    im = np.concatenate([fl, tp, fc, L0, L1], 0); return Image.fromarray(np.clip(im, 0, 255).astype(np.uint8))
if __name__ == '__main__':
    if len(sys.argv) > 2:  # python3 dungeons.py <pasta do jogo> tema,tema  (HD=2 no ambiente)
        for k in sys.argv[2].split(','): tema(k, 200 + list(TOM).index(k) * 60).save(f'{sys.argv[1]}/assets/dungeon/{k}.webp', quality=82, method=5)
        sys.exit()
    P = Image.new('RGB', (256 * 11, 640))
    for i, k in enumerate(TOM): im = tema(k, 200 + i * 60); im.save(f'/tmp/pt/dg_{k}.png'); a = np.array(im); P.paste(Image.fromarray(np.concatenate([a[256:384], a[512:576], a[:256], a[576:768]], 0)), (i * 256, 0))
    P.resize((1408, 320), Image.LANCZOS).save('/tmp/pt/dg.png')
