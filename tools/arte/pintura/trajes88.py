"""Trajes em alta definição (v88): elmo, ombreiras, peitoral e saia de cada traje das 7 classes (a arqueira fica como está).
As peças são presas ao corpo pelo jogo (js/engine/traje88.js), que segue a cabeça e o peito em cada quadro.
Quadro de 216×216 = sprite de 72×72 em 3×; a linha dos pés (y = 60 do sprite) fica 12 acima da base.
Arquivo de cada traje: 6 quadros (peito frente, costas, lado; cabeça frente, costas, lado) e, embaixo, a 50%, só o que brilha.
uso: python3 trajes88.py <pasta do jogo> | prev classe id,id…"""
import sys, json, re, io
from armas87 import *
from armas87 import T as TA
G = 216; FT = 12; HU, HR, SU = 97, 26, 71   # centro da cabeça, raio, altura do ombro
MET = dict(o='#f0c040', p='#dfe6f2', b='#c08a4a', r='#b01c34', n='#7a4ac0', v='#4a9a4a', w='#e8dcc0', k='#2e2836', c='#4ac8d8', a='#3a6ac8', l='#ff8a2a', g='#8a94a4', s='#f29ac0')
# id: (cor principal ou None = a do traje, metal, enfeite, joia, elmo, força)
D = {
 'gue_recruta': (None, 'b', None, 'gema', '', 1), 'gue_viking': (None, 'g', 'espinho', 'lobo', 'viking', 2), 'gue_samurai': ('#a82030', 'o', 'espinho', 'sol', 'kabuto', 2), 'gue_gladiador': ('#a83a28', 'b', 'espinho', 'gema', 'crista', 2), 'gue_negro': ('#34303e', 'r', 'espinho', 'olho', 'elmo', 3), 'gue_dragao': ('#a82a20', 'o', 'asa', 'dragao', 'dragao', 5), 'gue_prata': ('#dfe6f2', 'a', 'pena', 'gema', 'crista', 3), 'gue_barbaro': ('#8a3a28', 'w', 'espinho', 'caveira', 'viking', 2), 'gue_general': ('#4a5a5a', 'o', 'espinho', 'gema', 'elmo', 3), 'gue_leao': ('#d8902a', 'o', 'chama', 'lobo', 'fera', 3), 'gue_azul': ('#2f6ac8', 'p', 'pena', 'gema', 'pluma', 2), 'gue_centuriao': ('#c83038', 'o', 'espinho', 'sol', 'crista', 3), 'gue_cruzado': ('#d8dce4', 'v', 'pena', 'gema', 'elmo', 3), 'gue_deserto': ('#e8d4a0', 'l', 'fio', 'gema', 'turbante', 2), 'gue_trovao': ('#34489a', 'o', 'raio', 'gema', 'alado', 5), 'gue_rei': ('#a8223a', 'o', 'pena', 'sol', 'coroa', 5), 'gue_divino': ('#fff4dc', 'o', 'pena', 'sol', 'alado', 5), 'gue_sombrio': ('#352a4e', 'n', 'gomo', 'caveira', 'chifres', 5),
 'nec_coveiro': (None, 'g', None, 'caveira', 'aba', 1), 'nec_vampiro': ('#3a1c2a', 'r', 'asa', 'gema', 'tiara', 3), 'nec_peste': ('#34323a', 'v', 'fio', 'olho', 'corvo', 3), 'nec_xama': ('#6a4a34', 'w', 'espinho', 'caveira', 'cranio', 3), 'nec_ceifador': ('#24222c', 'c', 'espinho', 'caveira', 'capuz', 3), 'nec_lich': ('#2c3a5a', 'c', 'cristal', 'caveira', 'lich', 5), 'nec_corvos': ('#2a2834', 'r', 'pena', 'olho', 'corvo', 3), 'nec_rosa': ('#6a1c3a', 's', 'folha', 'flor', 'tiara', 3), 'nec_alquimia': ('#34422a', 'v', 'fio', 'gema', 'capuz', 2), 'nec_viuva': ('#a01c2c', 'k', 'gomo', 'gema', 'tiara', 3), 'nec_esquecido': ('#5a5034', 'o', 'espinho', 'olho', 'coroa', 3), 'nec_sussurro': ('#1f4a34', 'v', 'gomo', 'olho', 'capuz', 2), 'nec_almas': ('#34425a', 'c', 'gomo', 'anel', 'aba', 3), 'nec_gala': ('#2a2430', 's', 'pena', 'gema', 'cartola', 3), 'nec_ouro': ('#6a4a14', 'o', 'espinho', 'gema', 'capuz', 3), 'nec_fantasma': ('#4a7ac0', 'p', 'gomo', 'olho', 'capuz', 5), 'nec_divino': ('#f4f4fc', 'p', 'pena', 'olho', 'halo', 5), 'nec_sombrio': ('#4a3a68', 'w', 'espinho', 'caveira', 'cranio', 5),
 'mon_andarilho': (None, 'b', None, 'gema', 'kasa', 1), 'mon_mestre': ('#e87a2a', 'o', None, 'sol', 'faixa', 2), 'mon_ninja': ('#2a2a38', 'r', 'espinho', 'gema', 'ninja', 2), 'mon_deserto': ('#e8d8b0', 'c', 'fio', 'gema', 'turbante', 2), 'mon_tigre': ('#e8882a', 'k', 'espinho', 'lobo', 'fera', 3), 'mon_celestial': ('#f4f8ff', 'c', 'onda', 'lua', 'tiara', 5), 'mon_jade': ('#2a9a6a', 'o', 'asa', 'dragao', 'dragao', 3), 'mon_lobo': ('#5a6478', 'p', 'espinho', 'lobo', 'fera', 3), 'mon_fogo': ('#d84a1e', 'o', 'chama', 'gema', 'faixa', 3), 'mon_lotus': ('#f0a0c0', 'p', 'folha', 'flor', 'tiara', 3), 'mon_nevoa': ('#7a8494', 'p', 'fio', 'gema', 'kasa', 2), 'mon_ronin': ('#7a2028', 'k', 'espinho', 'gema', 'kasa', 2), 'mon_garca': ('#f4f4f8', 'r', 'pena', 'gema', 'faixa', 3), 'mon_trovao': ('#2a3a7a', 'o', 'raio', 'gema', 'alado', 5), 'mon_mestre2': ('#f0ead8', 'n', 'pena', 'sol', 'coroa', 3), 'mon_urso': ('#7a4a2a', 'b', 'espinho', 'lobo', 'fera', 3), 'mon_divino': ('#fff8e8', 'o', 'pena', 'sol', 'halo', 5), 'mon_sombrio': ('#3a2a5a', 'n', 'gomo', 'olho', 'ninja', 5),
 'inv_estudioso': (None, 'b', None, 'gema', '', 1), 'inv_domador': ('#7a5030', 'w', 'espinho', 'lobo', 'fera', 2), 'inv_cristal': ('#7a4ab8', 's', 'cristal', 'gema', 'cristal', 3), 'inv_abismo': ('#34203e', 's', 'gomo', 'olho', 'chifres', 3), 'inv_tecela': ('#26346e', 'o', 'estrela', 'anel', 'capuz', 3), 'inv_portais': ('#3a1e7a', 'c', 'cristal', 'anel', 'coroa', 5), 'inv_serpente': ('#2a7a4a', 's', 'gomo', 'olho', 'turbante', 3), 'inv_danca': ('#e84a8a', 'o', 'fio', 'flor', 'tiara', 3), 'inv_raposa': ('#f4ece0', 'l', 'chama', 'lobo', 'fera', 3), 'inv_coruja': ('#7a5a34', 'o', 'pena', 'olho', 'coruja', 3), 'inv_druida': ('#2f6a8a', 'c', 'folha', 'gema', 'galhada', 3), 'inv_golem': ('#7a766c', 'b', 'roca', 'gema', 'elmo', 3), 'inv_fada': ('#7ac83a', 's', 'folha', 'flor', 'tiara', 3), 'inv_dragoes': ('#5a2a20', 'l', 'asa', 'dragao', 'dragao', 5), 'inv_ilhas': ('#1fa89a', 'l', 'pena', 'sol', 'cocar', 3), 'inv_runas': ('#5a4a9a', 'g', 'fio', 'gema', 'aba', 2), 'inv_divino': ('#fffaf0', 'o', 'pena', 'sol', 'halo', 5), 'inv_sombrio': ('#30243e', 'w', 'gomo', 'caveira', 'cranio', 5)}
D.update({
 'arq_celestial': ('#f4f4fc', 'o', 'pena', 'sol', 'alado', 5), 'arq_fenixsagrada': ('#e07a24', 'o', 'chama', 'sol', 'cocar', 5), 'arq_tempestade': ('#2c56bc', 'p', 'raio', 'gema', 'alado', 5), 'arq_estelar': ('#27307a', 'o', 'estrela', 'lua', 'capuz', 5), 'arq_inverno': ('#cfe4f8', 'c', 'cristal', 'floco', 'cristal', 5), 'arq_faraonico': ('#1f4aa0', 'o', 'pena', 'sol', 'turbante', 5), 'arq_feerico': ('#4a9a34', 'o', 'folha', 'flor', 'galhada', 5), 'arq_alfa': ('#dde4ee', 'g', 'espinho', 'lobo', 'fera', 5),
 'arq_senhor': ('#33284a', 'n', 'gomo', 'olho', 'chifres', 5), 'arq_ceifador': ('#1c4038', 'c', 'espinho', 'caveira', 'capuz', 5), 'arq_pesadelo': ('#3c3454', 'n', 'espinho', 'olho', 'cranio', 5), 'arq_cerejeira': ('#b02440', 'o', 'folha', 'flor', 'kabuto', 5), 'arq_draconico': ('#a42c1c', 'o', 'asa', 'dragao', 'dragao', 5), 'arq_carrasco': ('#8c1a1e', 'g', 'espinho', 'caveira', 'elmo', 5), 'arq_cacador': ('#7a1622', 'k', 'espinho', 'gema', 'ninja', 5), 'arq_carmim': ('#6c6c7c', 'r', 'espinho', 'gema', 'coroa', 5)})
HL = {'solar': 'halo', 'cosmico': 'coroa', 'julgamento': 'alado', 'trovao': 'chifres', 'vazio': 'chifres', 'abissal': 'capuz', 'pesadelo': 'cranio', 'peste': 'corvo', 'alquimista': 'tiara', 'carmesim': 'chifres', 'ceifador': 'elmo', 'vampiro': 'coroa', 'luz': 'halo', 'vida': 'galhada', 'alvorada': 'coroa', 'aguas': 'coroa', 'penumbra': 'tiara', 'ceifavida': 'capuz', 'eclipse': 'lua', 'ceifalma': 'capuz', 'sangue': 'capuz', 'alqsangue': 'chifres', 'santificada': 'coroa', 'vital': 'tiara', 'fortaleza': 'alado', 'astral': 'crista', 'sol': 'alado', 'aurora': 'alado', 'baluarte': 'cranio', 'abismo': 'chifres', 'santificado': 'crista', 'cavaleiro': 'chifres', 'monarca': 'coroa'}
FAM = dict(tor=('infinito', 'coroa'), fes=(('#c83050', '#ffd24a', '#4a1424', '#fff0a0', '#ffffff', '#6ae0a0'), 'pena', 'flor', 'pluma'), tem=(('#2a6a66', '#d89a4a', '#3a2418', '#7af0ff', '#fff0d0'), 'dente', 'relogio', 'engrenagem'), ecl=(('#241c22', '#ff9a2a', '#120c10', '#ffb84a', '#ffe8c0'), 'chama', 'sol', 'halo'), bai=(('#7ab0e8', '#eef6ff', '#2a4a7a', '#c0f0ff', '#ffffff'), 'cristal', 'floco', 'cristal'), car=(('#2ab04a', '#ffe03a', '#6a1c9a', '#ff6ae0', '#ffffff', '#8a3ae0'), 'pena', 'gema', 'cocar'))
FC = dict(arq='pluma', gue='elmo', gua='elmo', mag='chapeu', sac='halo', nec='capuz', mon='faixa', inv='chifres')
CL3 = dict(arq='arqueira', gue='guerreiro', gua='guardiao', mag='mago', sac='sacerdotisa', nec='necromante', mon='monge', inv='invocador')
def esc(h, k): c = [int(h[i:i + 2], 16) for i in (1, 3, 5)]; return '#%02x%02x%02x' % tuple(int(max(0, min(255, x * k if k <= 1 else 255 - (255 - x) / k))) for x in c)
def tema(id_, cor=None, bri=None):
    """→ (cores, enfeite, joia, elmo, força)"""
    pre, r = id_[:3], id_[4:]
    if id_[:2] == 't:': cl, n = id_[2:].split(':'); K, kd, nu, _, f = TA['t' + n]; return K, kd, nu, {'gue': 'elmo', 'gua': 'elmo', 'mag': 'chapeu', 'sac': 'tiara' if int(n) < 4 else 'halo', 'nec': 'capuz', 'mon': 'faixa', 'arq': 'pluma' if int(n) < 3 else 'capuz' if int(n) < 5 else 'alado', 'inv': 'galhada' if int(n) < 4 else 'chifres'}[cl], int(n)
    if pre in FAM:
        F = FAM[pre]
        if pre == 'tor': K, kd, nu, _, f = TA['infinito']; return K, kd, nu, {'mag': 'chapeu', 'gua': 'alado', 'gue': 'alado', 'nec': 'capuz'}.get(r, 'coroa'), 5
        h = F[3]; h = {'chapeu': 'chapeu', 'capuz': 'capuz'}.get(FC[r], h) if pre in ('fes', 'tem', 'bai') else h; return F[0], F[1], F[2], 'elmo' if r in ('gue', 'gua') and pre in ('tem', 'ecl', 'bai') else 'crista' if r in ('gue', 'gua') and pre == 'fes' else h, 5
    if 'l_' + r in TA and pre != 'arq': K, kd, nu, _, f = TA['l_' + r]; return K, kd, nu, HL[r], 5
    c, m, kd, nu, h, f = D[id_]; c = c or cor; m = MET[m]; return (c, m, esc(c, .5), bri or '#ffe08a', '#fff4e4', bri), kd, nu, h, f
# ---------------------------------------------------------------- cabeça. v: 0 frente, 1 costas, 2 lado (olhando para a direita)
def olhos(sc, v_, dx=9.5, u=HU - 1, r=4.6, z=27):
    if v_ == 1: return
    for s in (S if v_ == 0 else (1,)): x = s * dx if v_ == 0 else 15; el(sc, 'g_w', x, u, z, (r, r * .5, 2.4), a=s * 14 if v_ == 0 else 10)
def chifre(sc, g, s, x, u, L, ab=1, r=6, z=0): ln(sc, g, [(s * x, u, z), (s * (x + L * .42 * ab), u + L * .16, z), (s * (x + L * .62 * ab), u + L * .62, z), (s * (x + L * .34 * ab), u + L * 1.02, z)], r, .5, 0, 20)
def casco(sc, g='wm', r=1.0, z=0): el(sc, g, 0, HU + 2, z, (HR * 1.04 * r, HR * .98 * r, HR * .96 * r))
def aba(sc, g, u, W, H, z=0): el(sc, g, 0, u, z, (W, H, W * .9), k=1)
def arco_(sc, g, u, r, h, q_=8, z0=0): ln(sc, g, [(s_(a) * r, u - c_(a) * q_, z0 + c_(a) * r * .92) for a in np.linspace(-1.62, 1.62, 13)], h, h, 0, 40, .4)
def faixa(sc, g, u, h=3.6, r=HR + .6, v_=0): arco_(sc, g, u, r, h)
def lados(v_): return S if v_ != 2 else (1,)
def cabeca(sc, h, th, v_):
    K, kd, nu, _, f = th; fx = 0 if v_ == 0 else 7; fr = v_ == 0; L = 13 + f * 3.4; topo = HU + HR
    def joia(u=HU + 14, r=5.4, z=24):
        if v_ == 0: nucleo(sc, nu, 0, u, r + f * .5, z, f > 2)
        elif v_ == 2: sc.sphere('g_w', q(HR - 3, u, 10), r * .8)
    def orla(n=5, a0=150, a1=30, r0=HR - 2, c=HU + 3, LL=None, z=-4): leque(sc, kd, 0, c, n, a0, a1, LL or L, r0, z, .35)
    if h in ('elmo', 'crista', 'alado', 'viking', 'kabuto', 'dragao', 'chifres') and not (h == 'chifres' and K[5:] and False):
        casco(sc); an_ = faixa(sc, 'wm2', HU + 5, 2.6)
        if v_ != 1:
            el(sc, 'wk', fx * 1.6, HU - 2, 13, (18 if fr else 13, 8.5, 14), k=.4); ln(sc, 'wm2', [(-20 + fx * 2.4, HU + 5, 22 - fx), (fx * 2, HU + 8, 28), (20 + fx * .6, HU + 5, 22)], 2.6, 2.6, 0, 14); el(sc, 'wm', fx * 1.2, HU - 17, 12, (17, 9, 15), k=1.4); ln(sc, 'wm2', [(fx * 2.4, HU + 9, 28), (fx * 2.7, HU - 4, 30), (fx * 2.4, HU - 16, 27)], 2.8, 1.6, 0, 10); olhos(sc, v_)
            [cn(sc, 'wk', fx * 2.6 + s * (4 + i * 4), HU - 13, fx * 2.6 + s * (4 + i * 4), HU - 20, .9, .9, 27 - i * 2, k=.2) for s in S for i in range(2)]
        else: ln(sc, 'wm2', [(0, topo, 4), (0, HU + 6, 28), (0, HU - 18, 26)], 2.6, 2.2, 0, 14); [cn(sc, 'wm2', s * 9, HU - 6, s * 12, HU - 20, 1.6, 1.6, 25) for s in S]
        if h == 'crista': [el(sc, 'g_j' if i % 3 == 1 else 'wm2', (0 if v_ != 2 else -20 + i * 6), topo + 8 + (0 if v_ != 2 else -abs(i - 3.4) * 2.4), 14 - i * 5 if v_ != 2 else 0, (5 if v_ != 2 else 5.4, 12, 6), a=0 if v_ != 2 else 20 - i * 6, k=2) for i in range(8)]; f > 2 and [orn(sc, kd, s * 22, HU + 8, 90 - s * 50, L, -4, i) for i, s in enumerate(lados(v_))]
        elif h == 'alado': [[orn(sc, 'pena' if kd in ('pena', 'estrela') else kd, s * (HR - 3), HU + 2 + j * 4, 90 - s * (62 - j * 19), L * (1.25 - j * .12), -3 + j, j) for j in range(4)] for s in (S if v_ != 2 else (-1,))]; pc(sc, 'wm2', fx, topo - 5, fx, topo + 18, 6, .5, 6); sc.sphere('g_j', q(fx, topo - 3, 13), 4.6)
        elif h == 'viking': [chifre(sc, 'wo', s, HR - 4, HU + 6, 30 + f * 3) for s in lados(v_)]; [an(sc, 'wm2', s * (HR - 1), HU + 9, 6.4, 1.8) for s in lados(v_)]; v_ == 2 and chifre(sc, 'wo', -1, HR - 10, HU + 6, 26, z=-14)
        elif h == 'kabuto': el(sc, 'wm2', 0, HU - 4, -8, (HR + 11, 15, HR + 6), k=2); [ln(sc, 'wm2', [(fx * 2, topo - 8, 20), (fx * 2 + s * 14, topo + 6, 16), (fx * 2 + s * 24, topo + 24, 8)], 4.4, .8, 0, 14) for s in S]; an(sc, 'g_w', fx * 2.4, topo - 7, 5.4, 2, 22)
        elif h == 'dragao': [chifre(sc, 'wo', s, 13, HU + 16, 34, .8, 6) for s in lados(v_)]; [orn(sc, 'espinho', (0 if v_ != 2 else -8 - i * 7), topo - (0 if v_ != 2 else i * 5), 90 if v_ != 2 else 118 + i * 16, 16 - i * 2, 6 - i * 8 if v_ != 2 else 0, i) for i in range(4)]; fr and [pc(sc, 'wo', s * 6 + s * i * 5, HU + 5, s * 7 + s * i * 5, HU - 4, 2.2, .3, 26 - i * 2) for s in S for i in range(2)]; [orn(sc, 'asa', s * (HR - 3), HU - 2, 90 - s * 74, 18, -5, i) for i, s in enumerate(lados(v_))]
        elif h == 'chifres': [(ln(sc, 'wm2', [(s * 14, HU + 14, 4), (s * 34, HU + 18, 2), (s * 42, HU + 40, 0), (s * 28, HU + 58, 0)], 7.6, .6, 0, 22), ln(sc, 'g_w', [(s * 18, HU + 17, 10), (s * 34, HU + 20, 8), (s * 41, HU + 38, 5)], 1.4, .6, 0, 14, .2)) for s in lados(v_)]; v_ == 2 and ln(sc, 'wm2', [(-4, HU + 16, -14), (-26, HU + 24, -14), (-28, HU + 44, -14)], 6, .6, 0, 14); f > 3 and orla(3, 120, 60, HR - 3, HU + 2, L * .9)
        else: [orn(sc, kd, s * 12, topo - 5, 90 - s * 26, L * 1.05, -2, i) for i, s in enumerate(S if v_ != 2 else (-1,))]; f > 2 and orn(sc, kd, 0 if v_ != 2 else -6, topo - 2, 90 if v_ != 2 else 108, L * 1.35, 0, 0)
        f > 2 and joia(HU + 13, 4.6)
    elif h in ('capuz', 'corvo', 'ninja', 'lich', 'cranio', 'fera', 'coruja'):
        g = 'wm'; casco(sc, g, 1.08); pc(sc, g, -4 if v_ == 2 else 0, topo - 10, -13 if v_ == 2 else 0, topo + 12, 17, 2, -4, k=6) if h in ('capuz', 'corvo') else 0; el(sc, g, 0 if v_ != 2 else -4, HU - 21, -2, (HR * .92, 12, HR * .8), k=4)
        if v_ != 1:
            if h == 'capuz': el(sc, 'wk', fx * 1.7, HU - 3, 15, (18 if fr else 12, 18, 14), k=.4); [ln(sc, 'wm2', [(fx * 1.6 + s * 4, topo - 6, 20), (fx * 1.6 + s * 20, HU + 7, 20), (fx * 1.6 + s * 16, HU - 20, 20)], 2.4, 2.4, 0, 16) for s in (S if fr else (-1,))]; olhos(sc, v_, 8, HU - 1, 4.4, 29)
            elif h == 'corvo': el(sc, 'wo', fx * 1.4, HU - 3, 14, (17 if fr else 13, 17, 13), k=1); (pc(sc, 'wo', 0, HU - 6, 0, HU - 32, 9, 1.4, 30, k=2) if fr else pc(sc, 'wo', 16, HU - 5, 46, HU - 15, 9, 1.2, 6, k=2)); [(an(sc, 'wm2', s * 9 if fr else 15, HU + 3, 5.6, 1.8, 27), sc.sphere('g_w', q(s * 9 if fr else 15, HU + 3, 26), 4.6)) for s in lados(v_)]
            elif h == 'ninja': el(sc, 'wk', fx * 1.6, HU + 1, 16, (18 if fr else 12, 6.6, 12), k=.3); olhos(sc, v_, 8, HU + 1, 5, 28); el(sc, 'wm2', fx * 1.5, HU + 13, 14, (19 if fr else 15, 5.4, 13), k=.6)
            elif h in ('lich', 'cranio'):
                el(sc, 'wo', fx * 1.4, HU - 1, 9, (20 if fr else 16, 20, 19), k=1); el(sc, 'wo', fx * 1.5, HU - 18, 12, (13 if fr else 10, 7, 13), k=1); [sc.ell('wk', q(s * 8.6 if fr else 15, HU - 1, 26), (6 if fr else 4.4, 6.4, 4)) for s in lados(v_)]; [sc.sphere('g_w', q(s * 8.6 if fr else 16, HU - 1, 30), 3) for s in lados(v_)]; pc(sc, 'wk', fx * 2.6, HU - 11, fx * 2.6, HU - 6, 2.6, .6, 27); [cn(sc, 'wk', fx * 2 + i * 4, HU - 16, fx * 2 + i * 4, HU - 22, .7, .7, 26 - abs(i), k=.2) for i in range(-2, 3)]
            else:
                w = 'wo' if h == 'coruja' else 'wm2'; el(sc, w, fx * 1.4, HU + 8, 14, (19 if fr else 15, 11, 13), k=1.4); [(sc.sphere('g_w', q(s * 9 if fr else 14, HU + 10, 27), 4.2 if h == 'coruja' else 3.4), h == 'coruja' and an(sc, 'wm2', s * 9 if fr else 14, HU + 10, 6.4, 1.6, 24)) for s in lados(v_)]; (el(sc, 'wm', 0, HU + 3, 27, (8, 5.4, 8), k=1.4), sc.sphere('wk', q(0, HU + 5, 34), 2.6)) if fr else (el(sc, 'wm', 25, HU + 3, 6, (10, 5.4, 8), k=1.4), sc.sphere('wk', q(34, HU + 5, 6), 2.6)); [pc(sc, 'wn', fx * 2.6 + s * 6, HU, fx * 2.6 + s * 6, HU - 7, 1.9, .3, 26) for s in S]
        if h in ('fera', 'coruja'): [(pc(sc, 'wm', s * 15 if v_ != 2 else -2, topo - 11, s * 24 if v_ != 2 else -8, topo + 13, 9, .8, 0, k=2), pc(sc, 'wm2', s * 15.6 if v_ != 2 else 0, topo - 9, s * 22 if v_ != 2 else -4, topo + 6, 5, .6, 6, k=.6)) for s in lados(v_)]; f > 1 and [orn(sc, kd if kd != 'espinho' else 'chama', c_(R(a)) * 22, HU - 6 + s_(R(a)) * 22, a, 15 + f, -10, i) for i, a in enumerate((200, 180, 160, 20, 0, -20) if v_ != 2 else (200, 180, 160, 140))]
        elif h in ('lich', 'cranio'): [chifre(sc, 'wo' if h == 'cranio' else 'wm2', s, 16, HU + 13, 30 + f * 3, 1, 7) for s in lados(v_)]; orla(5 if f > 3 else 3, 130, 50, HR - 2, HU + 2, L * .9)
        elif h == 'ninja': ln(sc, 'wm2', [(-20, HU + 14, -6), (-38, HU + 8, -10), (-46, HU - 10, -10)], 4.4, 1.2, 0, 12); ln(sc, 'wm2', [(-20, HU + 13, -8), (-34, HU, -12), (-36, HU - 20, -12)], 3.8, 1, 0, 12); f > 3 and orla(5, 140, 40, HR - 2, HU + 2, L)
        else: f > 2 and [orn(sc, kd, s * 24, HU - 4, 90 - s * 66, L * .95, -6, i) for i, s in enumerate(lados(v_))]; f > 3 and orla(3, 118, 62, HR, HU + 2, L * .9)
        f > 1 and h in ('capuz', 'lich', 'cranio') and joia(HU + 19, 4.4, 20)
    elif h in ('chapeu', 'aba', 'cartola', 'pluma', 'kasa'):
        c = HU + 13
        if h == 'kasa': [el(sc, 'wm', 0, c - 2 + i * 2.7, 0, (41 - i * 5.3, 5.4, 36 - i * 4.7), k=2) for i in range(8)]; arco_(sc, 'wm2', c - 3, 41, 1.7, 9); [cn(sc, 'wm2', 0, c + 18, s_(a) * 40, c - 3 - c_(a) * 8, .8, .8, 0, k=.3, d1=c_(a) * 38) for a in (-1.2, -.6, 0, .6, 1.2)]; sc.sphere('g_j', q(0, c + 19, 0), 3.6)
        else:
            el(sc, 'wm', 0, c, 0, (39, 10.5, 34), k=1); arco_(sc, 'wm2', c - .5, 38.4, 1.7, 9.6)
            if h == 'chapeu': ln(sc, 'wm', [(0, c + 15, 0), (1, c + 25, -2), (-7 if v_ != 1 else 7, c + 42, -6), (-24 if v_ != 1 else 24, c + 50 + f * 1.4, -8)], 20, 1.6, 0, 24, 2); [ln(sc, 'g_w', [(-15, c + 22, 14), (0, c + 19, 20), (14, c + 23, 14)], 1.3, 1.3, 0, 10, .2)]; sc.sphere('g_w', q(-24 if v_ != 1 else 24, c + 50 + f * 1.4, -8), 4.6)
            elif h == 'cartola': cn(sc, 'wm', 0, c + 17, 0, c + 32, 18, 21, 0, k=1)
            else: el(sc, 'wm', 0, c + 9, 0, (24, 17, 22), k=2)
            arco_(sc, 'wm2', c + 13, 23, 2.8, 6); (h == 'pluma' or f > 2) and [orn(sc, 'pena' if h == 'pluma' else kd, 20 if v_ != 1 else -20, c + 8, 76 - i * 22 if v_ != 1 else 104 + i * 22, 25 + f * 2.4 - i * 3, 6 - i * 3, i) for i in range(3)]; f > 3 and [orn(sc, kd, -20, c + 8, 118 + i * 20, 20 + f * 1.4, 2, i) for i in range(2)]
            v_ == 0 and nucleo(sc, nu, 0, c + 8, 5 + f * .6, 23, f > 2)
    elif h == 'turbante': [el(sc, 'wm' if i % 2 else 'wo', 0, HU + 10 + i * 5, 0, (HR * (1.12 - i * .1), 8, HR * (1.06 - i * .1)), a=(8 if i % 2 else -8), k=1) for i in range(4)]; joia(HU + 14, 5.6, 26); orn(sc, 'pena', 0 if v_ == 0 else 14 if v_ == 2 else 0, HU + 20, 90 if v_ != 2 else 74, 26 + f, 12 if v_ != 1 else -8, 1); [ln(sc, 'wo', [(-16, HU + 4, -14), (-24, HU - 12, -14), (-20, HU - 28, -12)], 5, 2, 0, 12)] if v_ else 0
    else:   # coroas, tiaras, faixas: deixam o rosto e o cabelo à vista
        if h == 'faixa': faixa(sc, 'wm', HU + 12, 4); v_ == 0 and nucleo(sc, nu, 0, HU + 12, 5 + f * .5, 25, 0); [ln(sc, 'wm', [(-20 if v_ != 1 else 4 * s, HU + 11, -10 if v_ != 1 else 26), (-34 if v_ != 1 else 12 * s, HU + 4 + s * 5, -12 if v_ != 1 else 24), (-44 if v_ != 1 else 16 * s, HU - 12 + s * 8, -12 if v_ != 1 else 18)], 4, 1.4, 0, 12) for s in S]
        else: faixa(sc, 'wm2', HU + 13, 3 if h in ('tiara', 'galhada') else 4.4)
        n = dict(coroa=7, engrenagem=0, tiara=3, halo=3, lua=3, cocar=0, cristal=7, galhada=0, faixa=0).get(h, 5)
        if h == 'coroa': [(pc(sc, 'wm2', s_(a) * 25, HU + 14 - c_(a) * 9, s_(a) * 29, HU + 36 - c_(a) * 8 + (7 if i == 0 else 0), 5.6, .6, c_(a) * 24), sc.sphere('g_w' if i % 2 == 0 else 'g_j', q(s_(a) * 29, HU + 37 - c_(a) * 8 + (7 if i == 0 else 0), c_(a) * 24), 2.6)) for i, a in enumerate(np.linspace(0, 6.283, 8)[:-1])]; f > 3 and [orn(sc, kd, s * 24, HU + 12, 90 - s * 54, L, -5, i) for i, s in enumerate(lados(v_))]
        elif h == 'cristal': [orn(sc, 'cristal', s_(a) * 24, HU + 14 - c_(a) * 8, 90 - s_(a) * 28, 26 + (9 if i == 0 else 0) - 5 * (i % 2), c_(a) * 20, i) for i, a in enumerate(np.linspace(0, 6.283, 9)[:-1])]
        elif h == 'galhada': [(ln(sc, 'wo', [(s * 13, HU + 18, 0), (s * 24, HU + 32, 0), (s * 27, HU + 58, 0)], 4, .8, 0, 16), [pc(sc, 'wo', s * (21 + i * 3), HU + 29 + i * 11, s * (36 + i * 2), HU + 37 + i * 13, 2.6, .3) for i in range(2)], f > 2 and [orn(sc, kd, s * 20, HU + 16, 90 - s * (70 + i * 26), 14 + f, 2 - i * 3, i) for i in range(2)]) for s in lados(v_)]
        elif h == 'cocar': [orn(sc, 'pena', c_(R(a)) * 22, HU + 6 + s_(R(a)) * 22, a, 34 + f - abs(i - 5) * 1.6, -8 + (i % 2) * 2, i) for i, a in enumerate(np.linspace(168, 12, 11) if v_ != 2 else np.linspace(178, 80, 7))]
        elif h == 'engrenagem': an(sc, 'wm2', 0, HU + 14, 40, 4, -14); an(sc, 'g_w', 0, HU + 14, 40, 1.2, -10); [bx(sc, 'wm2', c_(a) * 46, HU + 14 + s_(a) * 46, -14, (5, 5, 4), math.degrees(a), rr=1) for a in np.linspace(0, 6.283, 13)[:-1]]
        elif h in ('halo', 'lua'):
            ln(sc, 'wm2', [(-30 + 8 * c_(a), HU + 22 + 36 * s_(a), 0) for a in np.linspace(0, 6.283, 20)], 2.8, 2.8, 0, 50) if h == 'halo' and v_ == 2 else (lambda z: (an(sc, 'wm2', 0, HU + 18, 35, 3.2, z), an(sc, 'g_w', 0, HU + 18, 35, 1.4, z + 3), [orn(sc, kd, c_(R(a)) * 36, HU + 18 + s_(R(a)) * 36, a, 15 + (i % 2) * 7, z - 2, i) for i, a in enumerate(np.linspace(0, 360, 13)[:-1])]) if h == 'halo' and v_ != 2 else (lam(sc, 'g_w' if h == 'lua' else 'wm2', HU - 16, HU + 60, lambda t: (7 if h == 'lua' else 4) * s_(math.pi * t) + .8, lambda t: (-34 * s_(math.pi * t) + 6) if h == 'lua' or v_ == 2 else 0, 3, z)))(-22 if v_ != 1 else 24)
        n and h not in ('coroa', 'cristal') and leque(sc, kd if kd != 'dente' else 'espinho', 0, HU + 2, n, 122, 58, 14 + f * 1.6, 24, 8 if v_ == 0 else -2, .5); h != 'faixa' and joia(HU + 14, 4.4, 25)
        h == 'faixa' and f > 2 and [orn(sc, kd, s * 24, HU + 12, 90 - s * 48, L * .95, -4, i) for i, s in enumerate(lados(v_))]
# ---------------------------------------------------------------- tronco: ombreiras, gola, peitoral, cinto e saia
def ombro(sc, kd, s, x, u, f, pes, v_, seed):
    r = (13 if pes else 10.4) + f * (1.7 if pes else 1.35); y = u + f * .5
    for i in range(3 if f > 1 else 2): el(sc, 'wm' if i % 2 == 0 else 'wm2', s * (x + 2 + i * 3.4), y - i * (4.4 + f * .35), 6 - i * 3, (r * (1 - i * .09), r * .64, r * (1.02 - i * .1)), a=-s * 24, k=.5)
    ln(sc, 'wm2', [(s * (x - r * .7), y + r * .2, 8), (s * (x + r * .2), y + r * .62, 11), (s * (x + r * 1.16), y - r * .1, 7)], 1.9 + f * .14, 1.5, 0, 14); f > 1 and ln(sc, 'g_w', [(s * (x - r * .4), y - r * .04, r + 4), (s * (x + r * .3), y + r * .2, r + 5), (s * (x + r * .95), y - r * .32, r + 2)], 1.1, .8, 0, 12, .2)
    if f > 1 and kd: [orn(sc, kd, s * (x + r * (.1 + .42 * j)), y + r * (.5 - .22 * j), 90 - s * (12 + j * 32), (12 + f * 4.6) * (1 - j * .13), -2 - j, j + (s > 0)) for j in range(1 + (f > 2) + (f > 4))]
    if f > 2: sc.sphere('g_w', q(s * (x + r * .3), y + 1, r + 3), 3.2 + f * .3); an(sc, 'wm2', s * (x + r * .3), y + 1, 4.8 + f * .3, 1.5, r + 1)
def aljava(sc, kd, x, u, a, f, z, n=5):
    """aljava com flechas: boca em (x,u), corpo para baixo no ângulo a"""
    d = (c_(R(a)), s_(R(a))); p = (-d[1], d[0]); L = 34; cn(sc, 'wm', x - d[0] * L, u - d[1] * L, x, u, 6.4, 8.4, z, k=.6); [cn(sc, 'wm2', x - d[0] * t - p[0] * w, u - d[1] * t - p[1] * w, x - d[0] * t + p[0] * w, u - d[1] * t + p[1] * w, 2.2, 2.2, z + 3, k=.3) for t, w in ((0, 7.6), (13, 6.4), (28, 5.4))]; cn(sc, 'g_w', x - d[0] * 22, u - d[1] * 22, x - d[0] * 7, u - d[1] * 7, 1.3, 1.3, z + 8.4)
    for i in range(n):
        o = (i - (n - 1) / 2) * 3.2; l = 15 + f + (i % 2) * 5; q0 = (x + p[0] * o, u + p[1] * o); q1 = (q0[0] + d[0] * l + p[0] * o * .5, q0[1] + d[1] * l + p[1] * o * .5); cn(sc, 'wo', *q0, *q1, 1.1, 1.1, z - 2 + i % 2 * 3); [el(sc, 'g_j' if i % 2 else 'wm2', q1[0] - d[0] * 5 + p[0] * s * 2.6, q1[1] - d[1] * 5 + p[1] * s * 2.6, z - 1 + i % 2 * 3, (6.4, 2.1, 1.2), a=a + s * 10, k=.2) for s in S]
def tronco(sc, th, v_, kc, seed):
    K, kd, nu, _, f = th; pes = kc in ('guerreiro', 'guardiao'); rob = kc in ('mago', 'sacerdotisa', 'necromante', 'invocador'); mk = kc == 'monge'; aq = kc == 'arqueira'
    if v_ != 2:
        z = 11 if v_ == 0 else 10
        if pes and f > 0: el(sc, 'wm', 0, 63, z - 7, (18, 14, 10), k=1.4); el(sc, 'wm', 0, 53, z - 7, (15, 8, 9), k=2); [ln(sc, 'wm2', [(s * 2, 57 - i * 4.4, z + 3 - i), (s * 9, 58 - i * 4.4, z + 1.6 - i), (s * 14, 60 - i * 4.4, z - 2 - i)], 1.3, 1, 0, 8, .3) for s in S for i in range(2)]; [ln(sc, 'wm2', [(s * 3, 70, z + 2), (s * 14, 73, z), (s * 17, 66, z - 2)], 1.6, 1.2, 0, 10) for s in S]
        elif rob and f > 0: [ln(sc, 'wm2', [(s * 13, 74, z - 1), (s * 8, 62, z + 3), (s * 3, 50, z + 2)], 3 + f * .2, 2.4, 0, 14) for s in S]
        elif mk: ln(sc, 'wm2', [(-14, 72, z - 1), (0, 61, z + 3), (12, 49, z)], 3.6, 3, 0, 14); f > 2 and [sc.sphere('g_j' if i % 3 == 0 else 'wo', q(c_(a) * 15, 70 + s_(a) * 9, z + 3 + s_(-a) * 2), 2.7) for i, a in enumerate(np.linspace(3.3, 6.12, 8))]
        if aq:
            if f > 0: el(sc, 'wm', 0, 57, z - 7, (15.4, 13, 9.6), k=1.6); [el(sc, 'wm', s * 6.4, 65, z - 3, (8, 7.4, 7.4), a=s * 14, k=2) for s in S if v_ == 0]; [ln(sc, 'wm2', [(s * 14.6, 74, z - 5), (s * 9, 63, z + 3), (s * 10, 52, z + 1)], 1.7 + f * .12, 1.4, 0, 14) for s in S]; v_ == 0 and [(cn(sc, 'wm2', -3.6, 59 - i * 4.4, 3.6, 56.4 - i * 4.4, .8, .8, z + 3, k=.2), cn(sc, 'wm2', 3.6, 59 - i * 4.4, -3.6, 56.4 - i * 4.4, .8, .8, z + 3, k=.2)) for i in range(2)]
            t_ = -1 if v_ else 1; ln(sc, 'wn', [(-t_ * 17, 74, z), (0, 62, z + 4), (t_ * 15, 48, z + 1)], 2.7, 2.7, 0, 16); [sc.sphere('wm2', q(-t_ * (11 - i * 7), 70.6 - i * 4.8, z + 5.4), 1.5) for i in range(4)]
            aljava(sc, kd, 15 if v_ else -21, 88 if v_ else 91, 58 if v_ else 118, f, z + 9 if v_ else -16)
        el(sc, 'wm2', 0, 47, z - 8, (17, 4, 10), k=.6); v_ == 0 and (bx(sc, 'wm', 0, 47, z + 2, (6, 4.6, 2.6), rr=1.4), sc.sphere('g_w', q(0, 47, z + 5), 2.6))
        # saia: painel central (longo na túnica) e placas de lado
        lo = 14 if rob else 24 if pes else 26
        if f > 0: lam(sc, 'wm2', lo, 44, lambda t: (8.6 if rob else 6.6) * (.8 + .3 * (1 - t)), th=1.6, z=z + 1); lam(sc, 'wm', lo + 2.6, 44, lambda t: (6.6 if rob else 4.6) * (.8 + .3 * (1 - t)), th=1.4, z=z + 2.6); pc(sc, 'wm2', 0, lo + 2, 0, lo - 6, 7 if rob else 5.4, .5, z + 1); f > 1 and v_ == 0 and runas(sc, lo + 5, 42, 2 + (f > 3) * rob, z=z + 4.4, e=.72, sd=seed)
        aq and f > 0 and [(lam(sc, 'wm', 22 - f, 45, lambda t, s=s: 6.4 * (.7 + .5 * (1 - t)), lambda t, s=s: 0, 1.5, z - 3 - (1 if s > 0 else 0)) if 0 else None, ln(sc, 'wm', [(s * 12, 45, z - 4), (s * 17, 33, z - 3), (s * (20 + f * .8), 20 - f * .6, z - 6)], 6.4, 1.2, 0, 16, 1.6), ln(sc, 'wm2', [(s * 16, 44, z - 2), (s * 21, 33, z - 2), (s * (22 + f * .8), 21 - f * .6, z - 5)], 1.4, .6, 0, 14)) for s in S]
        pes and f > 0 and [[el(sc, 'wm' if i else 'wm2', s * (12 + i * 5.6), 39 - i * 1.4, z - 6 - i * 3, (5.6, 9, 4), a=-s * (8 + i * 7), k=.5) for i in range(2)] for s in S]
        if f > 3: [orn(sc, kd, s * 13, 44, 90 - s * 124, 13 + f, z - 6, 1) for s in S]
        # gola
        f > 1 and [ln(sc, 'wm2', [(0, 73 if v_ == 0 else 76, z + 3), (s * 10, 77, z), (s * 17, 82 + f, -2)], 3 + f * .24, 1.6, 0, 12) for s in S]
        v_ == 0 and f > 0 and nucleo(sc, nu, 0, 64 if pes else 66, 5.4 + f * .5, z + 4, f > 2)
        if f > 0: [ombro(sc, kd, s, 20, SU, f if (not mk and not aq) or s < 0 else max(1, f - (2 if mk else 1)), pes, v_, seed) for s in S]
    else:
        aq and (aljava(sc, kd, -16, 90, 116, f, -10), ln(sc, 'wn', [(-8, 76, 12), (6, 64, 14), (13, 50, 8)], 2.6, 2.6, 0, 12)); aq and f > 0 and (el(sc, 'wm', 1, 59, 2, (13, 14, 13), k=1.4), ln(sc, 'wm2', [(12, 72, 6), (14.6, 62, 6), (11, 52, 6)], 1.7, 1.3, 0, 10), ln(sc, 'wm', [(-2, 45, 10), (-6, 33, 11), (-10, 19, 10)], 6.4, 1.4, 0, 14, 1.6), ln(sc, 'wm2', [(3, 45, 12), (0, 33, 14), (-6, 20, 12)], 1.4, .6, 0, 12))
        pes and f > 0 and (el(sc, 'wm', 1, 62, 2, (14, 14, 14), k=1.4), ln(sc, 'wm2', [(12, 72, 6), (15, 62, 6), (11, 52, 6)], 1.8, 1.4, 0, 10)); el(sc, 'wm2', 0, 47, 0, (13, 4, 14), k=.6); sc.sphere('g_w', q(12, 47, 4), 2.6); f > 0 and v_ and nucleo(sc, 'gema', 13.4, 64, 3.6 + f * .3, 0, 0)
        if f > 0 and rob: lam(sc, 'wm2', 14, 44, lambda t: 3.4, lambda t: 12 + 2 * (1 - t), 3, 4)
        pes and f > 0 and [el(sc, 'wm' if i else 'wm2', -4 + i * 8, 39, 12, (6, 9, 4), a=6 - i * 12, k=.5) for i in range(2)]
        f > 1 and ln(sc, 'wm2', [(12, 75, 4), (2, 79, 8), (-11, 82 + f, 2)], 3 + f * .24, 1.6, 0, 12)
        if f > 0: r0 = f; ombro(sc, kd, 1, -6, SU, r0, pes, v_, seed); f > 2 and orn(sc, kd, -10, SU + 6, 128, 11 + f * 3, -8, 1)
# ----------------------------------------------------------------
def quadro(id_, th, kc, i, seed):
    cores(*th[0]); sc = Scene(); v_ = i % 3; (cabeca(sc, th[3], th, v_) if i > 2 else tronco(sc, th, v_, kc, seed)) if i < 3 or th[3] else None
    if not sc.prims: return np.zeros((G, G, 4), np.uint8), np.zeros((G // 2, G // 2, 4), np.uint8)
    A = np.asarray(pinta(sc, G, G, FT, ss=3, contorno=.95, brilho=1.12)).copy(); g0 = dict(PAL)
    for k in ('wm', 'wm2', 'wc', 'wo', 'wn', 'wk'): PAL[k] = '#000000'
    for k in ('g_w', 'g_j'): PAL[k] = '#ffffff'
    L = np.asarray(pinta(sc, G, G, FT, ss=2, contorno=0, brilho=0)).astype(float); PAL.update(g0); m = np.clip((L[..., 0] - 60) / 150, 0, 1) * L[..., 3] / 255; return A, np.asarray(Image.fromarray(np.dstack([A[..., :3], (m * 255).astype(np.uint8)])).resize((G // 2, G // 2), Image.LANCZOS))
def um(a):
    id_, cor, bri, kc = a; th = tema(id_, cor, bri); seed = sum(ord(x) * (i + 3) for i, x in enumerate(id_)); W = Image.new('RGBA', (G * 6, G + G // 2))
    for i in range(6): A, M = quadro(id_, th, kc, i, seed); W.paste(Image.fromarray(A), (i * G, 0)); W.paste(Image.fromarray(M), (i * G // 2, G))
    b = io.BytesIO(); W.save(b, 'WEBP', quality=86, alpha_quality=90, method=6); return id_, b.getvalue(), W, th
if __name__ == '__main__':
    if sys.argv[1] == 'prev':
        L = [(i, '#8a6a44', '#ffe08a', CL3.get(i[:3]) or CL3[i.split(':')[1]] if i[:2] == 't:' else CL3.get(i[:3]) or CL3[i[4:]]) for i in sys.argv[2].split(',')]
        with ProcessPoolExecutor(2) as ex: F = list(ex.map(um, L))
        b = Image.new('RGBA', (G * 6, G * len(F)), (78, 90, 82, 255)); [b.alpha_composite(w.crop((0, 0, G * 6, G)), (0, i * G)) for i, (_, _, w, _) in enumerate(F)]; b.convert('RGB').save('/tmp/a.png'); sys.exit()
    J = sys.argv[1]; LI = json.load(open('/tmp/trajes_lista.json')); P = {}; X = {}
    JA = json.load(open('/tmp/hd88.json')) if len(sys.argv) > 2 else dict(P={}, X={}); P, X = JA['P'], JA['X']
    for kc in ([sys.argv[2]] if len(sys.argv) > 2 else CL3.values()):
        pre = [k for k, x in CL3.items() if x == kc][0]; L = [(t['id'], t['c'], t['br'], kc) for t in LI if t['cls'] == kc] + [(f't:{pre}:{n}', None, None, kc) for n in range(1, 6)]
        with ProcessPoolExecutor(2) as ex: F = list(ex.map(um, L))
        b = b''
        for id_, d, _, th in F: P[id_] = [kc, len(b), len(d)]; b += d; X[id_] = [th[0][0], th[0][1], th[0][3], th[1], th[3], th[4], th[0][2]]
        open(f'{J}/assets/trajes/hd_{kc}.webp', 'wb').write(b); print(kc, len(F), len(b) // 1024, 'KB', flush=True)
    json.dump(dict(P=P, X=X), open('/tmp/hd88.json', 'w'), separators=(',', ':'), ensure_ascii=False)
