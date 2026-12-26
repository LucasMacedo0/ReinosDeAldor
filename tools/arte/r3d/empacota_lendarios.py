"""Junta os trajes lendários de cada classe (12 por classe, com a arma própria) e escreve js/data/trajes41.js.
Uso: empacota_lendarios.py <pasta do jogo> [classes a juntar de novo]   (as outras classes só entram no .js)
Para uma classe nova: criar o arquivo de arte, acrescentar aqui a ordem e os trajes antigos com o preço."""
import sys, json, os, importlib
J = sys.argv[1]; T = J + '/assets/trajes'; F = '/tmp/of'; IDX = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lendarios.json'); G = json.load(open(IDX)) if os.path.exists(IDX) else {}
PR = {'div': 15000, 'som': 15000, 'san': 12000}
CL = {   # classe: (arquivo de arte, prefixo, nome no plural, ordem, trajes antigos com o preço, trocas dos prêmios)
 'arqueira': ('arqueiros41', 'arq_', 'arqueiro', ['celestial', 'fenixsagrada', 'tempestade', 'estelar', 'inverno', 'faraonico', 'feerico', 'alfa', 'senhor', 'ceifador', 'pesadelo', 'cerejeira', 'draconico', 'carrasco', 'cacador', 'carmim'],
  dict(batedora=0, noite=900, neve=1200, pirata=1500, falcoeira=2000, fenix=6000, elfa=1000, dragoa=1200, floresta=1200, raposa=1400, rosas=1500, real=1600, falcao=1800, amazona=2000, norte=2200, outono=2500, arconte=15000, astral=15000, abismo=15000, monarca=12000, divina=0, sombria=0), {'divina': 'celestial', 'sombria': 'senhor'}),
 'mago': ('magos42', 'mag_', 'mago', ['solar', 'cosmico', 'julgamento', 'trovao', 'vazio', 'abissal', 'pesadelo', 'peste', 'alquimista', 'carmesim', 'ceifador', 'vampiro'],
  dict(aprendiz=0, real=900, piromante=1200, sombras=1500, gelo=2000, astronomo=6000, corte=1000, tempestade=1200, ilusao=1200, alquimia=1400, runas=1500, esmeralda=1600, livros=1800, areia=2000, cristal=5000, tempo=5000, divino=0, sombrio=0), {'divino': 'solar', 'sombrio': 'vazio'}),
 'sacerdotisa': ('sacerdotisas43', 'sac_', 'sacerdotisa', ['luz', 'vida', 'alvorada', 'aguas', 'penumbra', 'ceifavida', 'eclipse', 'ceifalma', 'sangue', 'alqsangue', 'santificada', 'vital'],
  dict(novica=0, sol=900, druida=1200, lua=1500, oraculo=2000, serafim=6000, cerejeira=1000, agua=1200, rosa=1200, esmeralda=1400, safira=1500, aurora=1600, chama=1800, colheita=2000, vestal=2200, lago=5000, divina=0, sombria=0), {'divina': 'luz', 'sombria': 'penumbra'}),
 'guardiao': ('guardioes44', 'gua_', 'guardiao', ['fortaleza', 'astral', 'sol', 'aurora', 'vazio', 'baluarte', 'pesadelo', 'abismo', 'santificado', 'carmesim', 'cavaleiro', 'monarca'],
  dict(vigia=0, templario=900, anao=1200, imperial=1500, cristal=2000, tita=6000, muralha=1000, rubro=1200, leao=1200, bronze=1400, verde=1500, rosa=1600, gelo=1800, templo=2000, trovao=5000, marechal=5000, divino=0, sombrio=0), {'divino': 'fortaleza', 'sombrio': 'vazio'}),
}
for c in sys.argv[2:]:
    m, pf, _, ORD, _, _ = CL[c]; Q = importlib.import_module(m); PK = {}; L = []
    for i in range(0, len(ORD), 4):
        b = b''; n0 = f'{dict(arqueira="p63").get(c, "p41")}_{c}_{i // 4 + 1}'   # nome novo quando o conteúdo muda (cache)
        for k in ORD[i:i + 4]:
            for n in (pf + k, f'a_{c}_{k}'): d = open(f'{F}/{n}.webp', 'rb').read(); PK['trajes/' + n.replace(f'a_{c}_', f'a_{c}_l_')] = [n0, len(b), len(d)]; b += d
        open(f'{T}/{n0}.webp', 'wb').write(b); print(n0, len(b) // 1024, 'KB')
    for k in ORD: o = Q.K.O[pf + k]; t = Q.K.TR[pf + k]; L.append([pf + k, o[0], c, PR[t], o[6], o[3]['chest_m'], o[3]['g_1'], t, 'l_' + k])
    G[c] = {'L': L, 'PK': PK}
json.dump(G, open(IDX, 'w'), ensure_ascii=False)
js = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':')); LL = [q for c in CL if c in G for q in G[c]['L']]; PK = {k: v for c in CL if c in G for k, v in G[c]['PK'].items()}
VE = {c: {CL[c][1] + k: p for k, p in CL[c][4].items()} for c in G}; TR = {CL[c][1] + a: CL[c][1] + b for c in G for a, b in CL[c][5].items()}
open(J + '/js/data/trajes41.js', 'w').write('''/* Trajes lendários por classe — gerado por ferramentas_arte/r3d/empacota_lendarios.py. Cada traje traz a sua própria arma (campo arma). */
[''' + ',\n'.join('  ' + json.dumps(q, ensure_ascii=False) for q in LL).strip() + '''].forEach(([id, n, cls, p, semCab, c, br, tipo, arma]) => { const t = { id, n, cls, p, lend: 1, semCab, c, br, tipo, arma }; if (tipo === 'div') t.div = 1; if (tipo === 'som') t.som = 1; TRAJES.push(t); TRAJE[id] = t });
Object.assign(PACOTE, ''' + js(PK) + ''');
/* trajes antigos dessas classes: alguns continuam só como roupa de NPC; quem comprou recebe as fichas de volta */
const TRAJE_VELHO = ''' + js(VE) + ''';
const TRAJE_TROCA = ''' + js(TR) + ''';   // ganhos do rei e do mestre: viram o novo da mesma linha
for (const c in TRAJE_VELHO) for (const t of TRAJES) if (t.id in TRAJE_VELHO[c]) t.tipo = 'npc';
function trocaTraje(c) {
  const V = c && TRAJE_VELHO[c.cls]; if (!V) return c; const novo = v => v in V ? TRAJE_TROCA[v] || null : v, w = c.ward;
  if (w && w.o && w.o.some(v => v in V)) { let f = 0; const o = []; for (const v of w.o) { if (!(v in V)) { if (!o.includes(v)) o.push(v); continue } f += V[v]; const n = TRAJE_TROCA[v]; if (n && !o.includes(n)) o.push(n) } w.o = o; if (f) { c.fichas = (c.fichas || 0) + f; c._trf = (c._trf || 0) + f } }
  if (c.look && c.look.of) c.look.of = novo(c.look.of); if (w && w.set) for (const s of w.set) if (s && s.of) s.of = novo(s.of); return c;
}
''')
print(len(LL), 'trajes')
