"""Junta os 12 trajes do arqueiro (e seus arcos) em 3 arquivos e escreve js/data/trajes41.js.  Uso: empacota41.py <pasta do jogo>"""
import sys, json, arqueiros41 as Q
J = sys.argv[1]; T = J + '/assets/trajes'; F = '/tmp/of'; PK = {}
ORD = ['celestial', 'arconte', 'astral', 'fenixsagrada', 'senhor', 'ceifador', 'pesadelo', 'abismo', 'monarca', 'carrasco', 'cacador', 'carmim']; PR = {'div': 15000, 'som': 15000, 'san': 12000}; L = []
for i in range(0, 12, 4):
    b = b''
    for k in ORD[i:i + 4]:
        for n in (f'arq_{k}', f'a_arqueira_{k}'): d = open(f'{F}/{n}.webp', 'rb').read(); PK['trajes/' + n] = [f'p41_arqueira_{i // 4 + 1}', len(b), len(d)]; b += d
    open(f'{T}/p41_arqueira_{i // 4 + 1}.webp', 'wb').write(b); print(len(b) // 1024, 'KB')
for k in ORD: o = Q.K.O['arq_' + k]; t = Q.K.TR['arq_' + k]; L.append(['arq_' + k, o[0], PR[t], o[6], o[3]['chest_m'], o[3]['g_1'], t, k])
open(J + '/js/data/trajes41.js', 'w').write('''/* Os 12 trajes do arqueiro (v41) — gerado por ferramentas_arte/r3d/empacota41.py. Cada traje traz o seu próprio arco (campo arco). */
[''' + ',\n'.join('  ' + json.dumps(q, ensure_ascii=False) for q in L).strip() + '''].forEach(([id, n, p, semCab, c, br, tipo, arco]) => { const t = { id, n, cls: 'arqueira', p, lend: 1, semCab, c, br, tipo, arco }; if (tipo === 'div') t.div = 1; if (tipo === 'som') t.som = 1; TRAJES.push(t); TRAJE[id] = t });
Object.assign(PACOTE, ''' + json.dumps(PK, separators=(',', ':')) + ''');
/* trajes antigos do arqueiro: 5 continuam só como roupa de NPC; quem comprou recebe as fichas de volta */
const ARQ_VELHO = { arq_batedora: 0, arq_noite: 900, arq_neve: 1200, arq_pirata: 1500, arq_falcoeira: 2000, arq_fenix: 6000, arq_elfa: 1000, arq_dragoa: 1200, arq_floresta: 1200, arq_raposa: 1400, arq_rosas: 1500, arq_real: 1600, arq_falcao: 1800, arq_amazona: 2000, arq_norte: 2200, arq_outono: 2500, arq_divina: 0, arq_sombria: 0 };
const ARQ_TROCA = { arq_divina: 'arq_celestial', arq_sombria: 'arq_senhor' };   // ganhos do rei e do mestre: viram o novo da mesma linha
for (const t of TRAJES) if (t.id in ARQ_VELHO) t.tipo = 'npc';
function trocaArq(c) {
  if (!c || c.cls !== 'arqueira') return c; const novo = v => v in ARQ_VELHO ? ARQ_TROCA[v] || null : v, w = c.ward;
  if (w && w.o && w.o.some(v => v in ARQ_VELHO)) { let f = 0; const o = []; for (const v of w.o) { if (!(v in ARQ_VELHO)) { if (!o.includes(v)) o.push(v); continue } f += ARQ_VELHO[v]; const n = ARQ_TROCA[v]; if (n && !o.includes(n)) o.push(n) } w.o = o; if (f) { c.fichas = (c.fichas || 0) + f; c._arqf = f } }
  if (c.look && c.look.of) c.look.of = novo(c.look.of); if (w && w.set) for (const s of w.set) if (s && s.of) s.of = novo(s.of); return c;
}
''')
