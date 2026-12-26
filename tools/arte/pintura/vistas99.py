"""Vistas de lado e de costas de todas as peças (v99): gira o modelo 3D em vez de deitar a imagem.
Uso: python3 vistas99.py <assets> → extra5.webp (peças novas), vista0..N.webp e extra5.json
Lado = porta virada para a direita (90°); 270° é o espelho; 180° são as costas."""
import sys, os, json, pickle, re, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from multiprocessing import Pool
FONTE = sys.argv[2] if len(sys.argv) > 2 else None   # cada fonte roda no seu processo: os catálogos dividem os mesmos nomes
import casas; from montar_util import *
IS = np.eye(3); T_ = 32; PAL.setdefault('persiana', '#4a5f78'); TIPO.setdefault('persiana', 'madeira')
def limites(p, nome=''):
    tp, gi, sb, a, b, r, rr, M = p; a = np.array(a); M = np.abs(np.array(M).reshape(3, 3))
    if tp in (2, 6): b = np.array(b); q = np.array([[a - r[0], a + r[0]], [b - r[1], b + r[1]]]).reshape(4, 3); return q.min(0), q.max(0)
    h = {0: (r[0],) * 3, 1: r, 3: r, 4: (r[0] + r[1], r[1], r[0] + r[1]), 5: (r[0], r[1], r[0])}[tp]; h = M @ np.array(h); return a - h, a + h
def caixa(sc): L = [limites(p) for p in sc.prims if not p[2]]; return np.min([q[0] for q in L], 0), np.max([q[1] for q in L], 0)
def gira(sc, ang):
    """gira em volta do meio e devolve o ponto → ponto novo"""
    lo, hi = caixa(sc); c = v((lo[0] + hi[0]) / 2, 0, (lo[2] + hi[2]) / 2); M = rot_y(math.radians(ang)); sc.transform(M, (0, 0, 0), c); l2, h2 = caixa(sc); d = v(-(l2[0] + h2[0]) / 2, 0, hi[2] - h2[2]); sc.transform(IS, d); return lambda p: M @ (np.asarray(p, float) - c) + c + d
def pes(sc, vao=False):
    """quadros que a base da peça ocupa: [coluna, fileira para trás]"""
    lo, hi = caixa(sc); zf = min(hi[2], 6); S = 4; W = int(max(abs(lo[0]), hi[0]) // 32 + 2); H = int((zf - lo[2]) // 64 + 2); g = np.zeros((H * 16, (2 * W + 1) * 8), bool); ox = W * 32 + 16
    for p in sc.prims:
        if p[2]: continue
        a, b = limites(p)
        if a[1] > 26 or b[1] < 5: continue
        x0, x1 = (a[0] + ox) / S, (b[0] + ox) / S; z0, z1 = (zf - b[2]) / S, (zf - a[2]) / S; g[max(0, int(round(z0))):max(1, int(round(z1))), max(0, int(round(x0))):int(round(x1))] = 1
    q = g.reshape(H, 16, 2 * W + 1, 8).sum(1); c = np.stack([(q[j] >= (2 if j == 0 else 8)).mean(1) for j in range(H)]); L = [[int(i) - W, int(j)] for j, i in zip(*np.nonzero(c > .5))]   # 1ª fileira: basta encostar; as de trás: metade cheia
    if not L and c.max() > 0: j, i = np.unravel_index(c.argmax(), c.shape); L = [[int(i) - W, int(j)]]
    for p in sc.prims:   # poste fininho longe do resto também segura
        if p[2]: continue
        a, b = limites(p)
        if a[1] > 8 or b[1] < 20 or not 5 <= b[0] - a[0] < 32 or b[2] - a[2] > 40: continue
        t = [int((a[0] + b[0]) / 2 // 32 + .5) if False else int(math.floor(((a[0] + b[0]) / 2 + 16) / 32)), max(0, int((zf - (a[2] + b[2]) / 2) // 64))]
        if not any(abs(t[0] - i) + abs(t[1] - j) <= 1 for i, j in L): L.append(t)
    return L
def fumo(sc): return [(p[3][0], p[3][1] + 6, p[3][2]) for p in sc.prims if p[0] == 3 and sc.groups[p[1]][0] == 'dark' and abs(p[5][1] - 1) < .01 and p[3][1] > 60 and p[5][0] > 3 and abs(p[5][0] - p[5][2]) < .01]
def tela_(sc, pal, kw, somb, alt=1.0):
    """escolhe o tamanho da tela pelo modelo e pinta"""
    lo, hi = caixa(sc); up = [y * U[1] + z * U[2] for y in (max(lo[1], 0), hi[1]) for z in (lo[2], hi[2])]; foot = int(12 + max(0, -min(up))); W = int(2 * max(abs(lo[0]), hi[0]) + 28); W += W % 2; H = int(max(up) + foot + 16); H += H % 2
    im = pinta(sc, W, H, foot, pal, **kw); bb = im.getbbox(); cx = W / 2; lw = int(2 * max(cx - bb[0], bb[2] - cx)); lh = H - foot + 1 - bb[1]; cru = im; i2, p = novo(im, foot, lw, lh, somb, alt=alt); return cru, foot, (i2, lw, lh, p)
def igual(a, fa, b, fb):
    """as duas vistas são quase o mesmo desenho?"""
    A = np.asarray(a, np.float32); B = np.asarray(b, np.float32); H = max(A.shape[0] - fa, B.shape[0] - fb) + 40; W = max(A.shape[1], B.shape[1]) + 2; o = []
    for q, f in ((A, fa), (B, fb)): t = np.zeros((H, W, 4), np.float32); y = H - 40 - (q.shape[0] - f); x = (W - q.shape[1]) // 2; t[y:y + min(q.shape[0], H - y), x:x + q.shape[1]] = q[:H - y]; t[..., :3] *= t[..., 3:4] / 255; o.append(cv2.GaussianBlur(t, (0, 0), 2))
    u = np.maximum(o[0][..., 3], o[1][..., 3]) > 60; return np.abs(o[0] - o[1])[u].mean() < 13
M_ = {}   # nome → (fazer a cena, pal, kw, somb, alt, luz, grupo, lado próprio)
def por(k, fn, pal=None, kw=None, somb=True, alt=1.0, luz=(), grupo='', lado=None): M_[k] = (fn, pal, kw or {}, somb, alt, luz, grupo, lado)
CX = {}   # casas retas: nome → [(x do meio, largura, fundo, altura, andares, parede, com madeira)]
for k_, q_ in dict(casa_tres_andares=[(0, 128, 86, 164, (36, 84, 138), 'reboco', 1)], casa_sobrado_varanda=[(0, 164, 90, 128, (36, 100), 'reboco', 0)], casa_mansao=[(0, 300, 100, 134, (40, 104), 'reboco', 0)], casa_padaria=[(0, 144, 84, 62, (38,), 'reboco', 1)], casa_taverna=[(0, 230, 104, 124, (34, 92), 'reboco', 0)], casa_biblioteca=[(0, 200, 96, 76, (42,), 'muro', 0)], sobrado=[(0, 160, 90, 114, (32, 86), 'reboco', 1)], casa_pedra=[(0, 144, 86, 60, (34,), 'muro', 0)], casa_nevada=[(0, 144, 86, 60, (36,), 'reboco', 1)], casa_torre=[(-20, 130, 84, 62, (38,), 'reboco', 1)], temple=[(0, 520, 150, 120, (60,), 'reboco', 0)], casa_praia=[]).items(): CX[k_] = q_
def paredes(sc, x0, W, D, H, ys, g, mad, Hr=None):
    """janelas, vigas e empena nos lados e atrás, que na frente ninguém vê"""
    for lado, L, M, o in ((1, D, rot_y(math.radians(90)), v(x0 + W / 2, 0, -D / 2)), (1, D, rot_y(math.radians(-90)), v(x0 - W / 2, 0, -D / 2)), (0, W, rot_y(math.pi), v(x0, 0, -D))):
        q = Scene(); rng = np.random.default_rng(int(W + D)); n = 1 if lado else max(2, int(W // 62)); n += 1 if n > 2 and n % 2 == 0 else 0; xs = [0] if lado else [-L / 2 + (i + .5) * L / n for i in range(n)]
        for y in ys: [janela(q, x, y, .8, 14, 17, L / n > 50, y < 60 and not lado, rng) for x in xs if not (y == ys[0] and not lado and n > 2 and x == xs[n // 2])]
        if not lado: porta(q, xs[n // 2] if n > 2 else 0, .8, 10, 32, 2)
        if mad: m_ = 3 if lado else 6; [madeira_v(q, -L / 2 + 2 + i * (L - 4) / m_, 14, H - 2, .2) for i in range(m_ + 1)]; madeira_h(q, -L / 2, L / 2, 16, .5, 2.4); madeira_h(q, -L / 2, L / 2, H - 3, .5, 2.4)
        if lado and Hr:
            for i in range(12): ww = L / 2 * (1 - (i + .5) / 12); q.box(g, v(0, H + Hr * (i + .5) / 12 - 3, -2.4), (ww, Hr / 24 + .4, 2), rr=.2)
            if mad: madeira_v(q, 0, H, H + Hr - 8, .2, 2)
            q.box('winf', v(0, H + Hr * .3, .2), (6.4, 7.4, 1.4), rr=.4); q.box('g_win', v(0, H + Hr * .3, 1), (4.6, 5.6, 1), rr=.3); q.box('winf', v(0, H + Hr * .3, 2), (.7, 5.6, .4), rr=.1)
        q.transform(M, o)
        for t, gi, sb, A_, B_, r, rr, M2 in q.prims: sc.prims.append((t, sc.group(*q.groups[gi]), sb, A_, B_, r, rr, M2))
def corta_chao(sc):
    """tira o que fica embaixo da terra (iglu, colina, cogumelo)"""
    for gi in {p[1] for p in sc.prims if not p[2] and limites(p)[0][1] < -5}: sc.box(sc.groups[gi][0], v(0, -200, 0), (900, 200, 900), rr=0, sub=1)
def cena_casa(*a, **k):
    """pega o modelo de casa() sem as folhas pintadas por cima"""
    class Pega(Exception): pass
    G = {}; o = casas.pinta
    def h(sc, W, H, foot=4, pal=None, **kw): G.update(sc=sc, pal=pal); raise Pega
    casas.pinta = h
    try: casa(*a, **k)
    except Pega: pass
    casas.pinta = o; tw, th = a[0], a[1]; W = tw * 32 - 26; paredes(G['sc'], 0, W - 2, 78 + th * 5 - 1, 56, (38,), 'reboco', 1, 50 + th * 3); return G['sc'], G['pal']
SEM = re.compile(r'^(portal$|big\d|oak$|tall\d|pine\d|cherry\d|apple\d|maple\d|bush\d|flowering\d|mixed\d|planted\d|tgrass\d|fbed\d|sfbed\d|xtree|boia|fountain|web|sconce|holly|wreath|flame|banner|.*estandarte|quadro_rei|vitral|tapete|escada$|escora|veio_|fantoche|trigo|casa_x|escada_porao|bones|castelo$|pl_|ch_|ar_|.*_v$|fenceV)')
def carrega(f):
    if f in ('35', '36', '99'):
        N = __import__({'35': 'novos35', '36': 'novos36', '99': 'novos99b'}[f]); import novos35 as N35; X = sys.modules.get('novos99'); lados = X.LADO if X else {}
        for k, (a, kw) in N35.CAS.items(): sc, pal = cena_casa(*a, **kw); por(k, None, pal, alt=1.4, grupo='casas', luz=[[0, 40, 95, [255, 206, 130], 1]]); M_[k] = (('cas', a, kw),) + M_[k][1:]
        for k, (fn, W, H, pal, somb, foot, kw) in N35.F.items(): por(k, fn, pal, kw, somb, luz=N35.LZ.get(k) or (), grupo=N35.GR[k], lado=lados.get(k))
    if f == 'cid':
        src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'montar.py')).read(); src = src[src.index('def telh('):src.index('def pads(')]; import props3d as P3, extras3d as X3; J = json.load(open('/tmp/city_old/city.json')); g = globals(); g.update(P3=P3, X3=X3); exec(src, g)
        for k, (fn, W, H, ex) in P3.CATALOG.items():
            if k in J['rects']: por(k, fn, {'plaster': '#d9c193'}, dict(cristal='cry' in k))
        for i, (a, kw) in enumerate(pickle.load(open('/tmp/houses.pkl', 'rb'))): tw, th, r, wl, sd = a; por(f'house{i + 1}', ('cas', (tw, th, r, wl, sd, kw['sign']), dict(palha=i in (4, 9, 12))), alt=1.4, grupo='casas')
        def templo(sc): P3.temple_model()[0](sc)
        por('temple', templo, {'telha': '#5f6b7c', 'roof': '#5f6b7c', 'stonel': '#b5a98e'}, alt=1.2, grupo='casas')
        for k, (fn, W, H) in X3.CAT.items(): por(k, fn)
    if f == 'est':
        import estatuas46 as E; src = open(E.__file__).read(); a = src.index("gira = lambda"); b = src.index("for k, f in P.items()", a); g = {**vars(E)}; exec('if 1:\n    ' + src[a:b], g); g['P'] = g['P']; P = g['P']
        for k in P: por(k, ('est', k, P[k], E))
def faz(k):
    fn, pal, kw, somb, alt, luz, grupo, lado = M_[k]; out = {}; t0 = time.time()
    try:
        if isinstance(fn, tuple) and fn[0] == 'est': return estatua(k, fn)
        base = None; vao = re.search(r'_portao$', k); novo_ = FONTE == '99'
        for q, ang in ((None, 0), ('l', 90), ('c', 180)):
            if q and SEM.search(k) and not re.match(r'(pl_topiaria_(coelho|dragao)|pl_canteiro_[^r]|pl_hort|pl_parr|pl_gira|pl_lav|pl_milho|pl_tul)', k): break
            sc = Scene()
            if isinstance(fn, tuple): sc, pal = cena_casa(*fn[1], **fn[2])
            else: (lado if q == 'l' and lado else fn)(sc)
            if q and k in CX: [paredes(sc, *c, Hr={'temple': 70, 'casa_biblioteca': 44, 'casa_mansao': 46, 'casa_torre': 48}.get(k, 48)) for c in CX[k]]
            if q: corta_chao(sc)
            lo, hi = caixa(sc); zf = hi[2]; F = gira(sc, ang) if q else (lambda p: np.asarray(p, float)); FU = fumo(sc); foto, ft, S = tela_(sc, pal, kw, somb, alt)
            if q and base and not re.match('mr_|cr_', k) and igual(base[0], base[1], foto, ft): continue
            if not q: base = (foto, ft)
            c2 = sc
            if vao:   # o vão do portão fica livre
                c2 = Scene(); (fn)(c2); c2.prims = [p for p in c2.prims if abs(p[3][0]) > 41]; (gira(c2, ang) if q else 0)
            L = []
            for l in luz or ():
                x, y, r, c, n = l[:5]; z = zf if grupo == 'casas' else (lo[2] + hi[2]) / 2
                if q == 'c' and grupo == 'casas': continue
                p = F((x, y / U[1] if False else y, z)) if q else None; L.append(l if not q else [round(p[0]), round((p[1] * U[1] + (p[2] - (0 if grupo == 'casas' else 0)) * U[2]) / .9), r, c, n, *l[5:]])
            d = dict(S=S, pe=pes(c2), luz=L, fum=[[round(p[0]), round(p[1] * U[1] + p[2] * U[2])] for p in FU])
            if q == 'l' and grupo == 'casas': a, b = caixa(sc); low = [limites(p) for p in sc.prims if not p[2] and limites(p)[0][1] < 14]; xr = max(b_[0] for a_, b_ in low); d['porta'] = [round(xr + 12), round((a[2] + b[2]) / 2 * U[2])]
            if q == 'c' and (CX.get(k) or isinstance(fn, tuple)): d['porta'] = [0, 0]
            out[q or 'f'] = d
        return k, out, round(time.time() - t0, 1)
    except Exception as ex: import traceback; return k, None, 'ERRO ' + repr(ex) + traceback.format_exc()[-300:]
def estatua(k, fn):
    _, nome, f, E = fn; out = {}; Z = 1.32
    for q, ang in (('l', 90), ('c', 180)):
        for tipo in 'nap':
            sc, W, H = f(); sc.scale(Z); gira(sc, ang); W, H = int(W * Z) + 90, int(H * Z) + 110; S = 3; buf, nm = sc.render(W=W * S, H=H * S, S=S, OX=W / 2, OY=H - 84); im = E.pinta(buf, nm, tipo, S); p = cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA); a = p[..., 3:4]; rgb = np.where(a > 0, p[..., :3] / np.maximum(a / 255, 1e-3), 0); a = np.clip((a - 30) * 1.25, 0, 255); i = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), a]).astype(np.uint8), 'RGBA'); b = i.getbbox(); cx = W / 2; lw = int(2 * max(cx - b[0], b[2] - cx)); i = i.crop((int(cx - lw / 2), b[1], int(cx - lw / 2) + lw, b[3])); out[(f'estatua_{nome}_{tipo}', q)] = dict(S=(i, lw, i.height, [0] * 4), pe=pes(sc), luz=[], fum=[])
    return k, out, 0
if __name__ == '__main__' and FONTE and FONTE != '--junta':
    carrega(FONTE); FIL = re.compile(sys.argv[3]) if len(sys.argv) > 3 else None; L = [k for k in M_ if not FIL or FIL.search(k)]; t = time.time()
    with Pool(2) as p: R = p.map(faz, L, chunksize=2)
    [print(k, o) for k, r, o in R if r is None]; D = {}
    for k, r, o in R:
        if r is None: continue
        if FONTE == 'est':
            for (n, q), d in r.items(): D.setdefault(n, {})[q] = d
        else: D[k] = r
    extra = {}
    if FONTE == '99':
        import novos99b as B, novos35 as N35
        for k, (fn, foot) in B.ARV.items():
            if FIL and not FIL.search(k): continue
            im = fn(); b = im.getbbox(); cx = im.width / 2; lw = int(2 * max(cx - b[0], b[2] - cx)); lh = im.height - foot + 1 - b[1]; i, p = novo(im, foot, lw, lh); D[k] = {'f': dict(S=(i, lw, lh, p), pe=[[0, 0]], luz=[], fum=[])}
        for k, (fn, w, h) in N35.CH.items():
            if FIL and not FIL.search(k): continue
            a = np.asarray(fn(*N35.grade(w, h)), np.float32); q = a[..., 3:4] / 255; o = cv2.resize(np.dstack([a[..., :3] * q, q]), (w, h), interpolation=cv2.INTER_AREA); al = o[..., 3:4]; D[k] = {'f': dict(S=(Image.fromarray(np.dstack([np.clip(o[..., :3] / np.maximum(al, 1e-3), 0, 255), al * 255]).astype(np.uint8), 'RGBA'), w, h, [0] * 4), pe=[], luz=[], fum=[])}
        import novos99 as A9; extra = dict(nome=A9.NOME, grupo=N35.GR)
    pickle.dump((D, extra), open(f'/tmp/pt/vis_{FONTE}.pkl', 'wb')); print(FONTE, len(D), 'peças', sum('l' in r for r in D.values()), 'de lado', sum('c' in r for r in D.values()), 'de costas', round(time.time() - t), 's')
def folhas_(S, AW, AH):
    """empacota em folhas de até AW×AH"""
    F = [{}]; x = y = rh = 0; R = {}
    for k, (im, lw, lh, p) in sorted(S.items(), key=lambda q: -q[1][0].height):
        if x + im.width > AW: x = 0; y += rh + 2; rh = 0
        if y + im.height > AH: F.append({}); x = y = rh = 0
        F[-1][k] = (im, x, y); R[k] = [x + p[0], y + p[1], int(lw), int(lh)] + (list(p) if any(p) else [0] * 4) + [len(F) - 1]; x += im.width + 2; rh = max(rh, im.height)
    O = []
    for q in F: A = Image.new('RGBA', (AW, max(y + im.height for im, x, y in q.values()))); [A.paste(im, (x, y)) for im, x, y in q.values()]; O.append(A)
    return O, R
if __name__ == '__main__' and not FONTE:
    import subprocess
    for f in ('cid', '35', '36', 'est', '99'): subprocess.run([sys.executable, __file__, sys.argv[1], f], check=True) if '--junta' not in sys.argv else None
if __name__ == '__main__' and FONTE == '--junta':
    OUT = sys.argv[1]; J = dict(rects={}, nome={}, grupo={}, luz={}, fumaca={}, pe={}, vis={}); SF = {}; SV = {}
    for f in ('cid', '35', '36', 'est', '99'):
        D, ex = pickle.load(open(f'/tmp/pt/vis_{f}.pkl', 'rb'))
        for k, r in D.items():
            if f == '99' and 'f' in r:
                d = r['f']; SF[k] = d['S']; J['pe'][k] = d['pe']; J['nome'][k] = ex['nome'][k]; J['grupo'][k] = ex['grupo'][k]
                if d['luz']: J['luz'][k] = [list(l) for l in d['luz']]
                if d['fum']: J['fumaca'][k] = d['fum']
            for q in 'lc':
                if q in r: d = r[q]; SV[(k, q)] = d['S']; J['vis'].setdefault(k, {})[q] = {a: d[a] for a in ('pe', 'luz', 'fum', 'porta') if d.get(a)}
    n0 = len(SF); FF, R = folhas_(SF, 2048, 3000); J['rects'] = R; FV, RV = folhas_(SV, 2048, 3000)
    for (k, q), r in RV.items(): r[8] += len(FF); J['vis'][k][q]['r'] = r
    import glob; [os.remove(a) for a in glob.glob(OUT + '/peca9_*.webp')]
    for i, A in enumerate(FF + FV): A.save(f'{OUT}/peca9_{i}.webp', quality=86, alpha_quality=92, method=6); print(i, A.size, os.path.getsize(f'{OUT}/peca9_{i}.webp') // 1024, 'KB')
    J['folhas'] = len(FF + FV); json.dump(J, open(OUT + '/extra5.json', 'w'), separators=(',', ':'), ensure_ascii=False); print(n0, 'peças novas', len(J['vis']), 'com vistas', os.path.getsize(OUT + '/extra5.json') // 1024, 'KB')
