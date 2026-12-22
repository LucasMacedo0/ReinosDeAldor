/* Os 12 trajes do arqueiro (v41) — gerado por ferramentas_arte/r3d/empacota41.py. Cada traje traz o seu próprio arco (campo arco). */
[["arq_celestial", "Guardião Celestial", 15000, 1, "#fbf8f0", "#fff0a0", "div", "celestial"],
  ["arq_arconte", "Arconte Divino", 15000, 0, "#fff8ea", "#ffe27a", "div", "arconte"],
  ["arq_astral", "Astral Divina", 15000, 0, "#dfe9fb", "#8fe6ff", "div", "astral"],
  ["arq_fenixsagrada", "Fênix Sagrada", 15000, 1, "#f4a63a", "#ffb02a", "div", "fenixsagrada"],
  ["arq_senhor", "Senhor Sombrio", 15000, 1, "#54506a", "#b45cff", "som", "senhor"],
  ["arq_ceifador", "Ceifador Sombrio", 15000, 1, "#46544f", "#3affa8", "som", "ceifador"],
  ["arq_pesadelo", "Arqueiro Pesadelo", 15000, 1, "#48465c", "#b04cff", "som", "pesadelo"],
  ["arq_abismo", "Fantasma do Abismo", 15000, 1, "#5a7078", "#4affe6", "som", "abismo"],
  ["arq_monarca", "Monarca de Sangue", 12000, 0, "#5c5260", "#ff3a44", "san", "monarca"],
  ["arq_carrasco", "Carrasco de Sangue", 12000, 1, "#54484c", "#ff4a2e", "san", "carrasco"],
  ["arq_cacador", "Caçador de Sangue", 12000, 1, "#7c2a34", "#ff3a34", "san", "cacador"],
  ["arq_carmim", "Senhor do Carmim", 12000, 1, "#8c8c9c", "#ff3a44", "san", "carmim"]].forEach(([id, n, p, semCab, c, br, tipo, arco]) => { const t = { id, n, cls: 'arqueira', p, lend: 1, semCab, c, br, tipo, arco }; if (tipo === 'div') t.div = 1; if (tipo === 'som') t.som = 1; TRAJES.push(t); TRAJE[id] = t });
Object.assign(PACOTE, {"trajes/arq_celestial":["p41_arqueira_1",0,81534],"trajes/a_arqueira_celestial":["p41_arqueira_1",81534,18740],"trajes/arq_arconte":["p41_arqueira_1",100274,79720],"trajes/a_arqueira_arconte":["p41_arqueira_1",179994,18722],"trajes/arq_astral":["p41_arqueira_1",198716,84402],"trajes/a_arqueira_astral":["p41_arqueira_1",283118,18668],"trajes/arq_fenixsagrada":["p41_arqueira_1",301786,91040],"trajes/a_arqueira_fenixsagrada":["p41_arqueira_1",392826,19054],"trajes/arq_senhor":["p41_arqueira_2",0,76238],"trajes/a_arqueira_senhor":["p41_arqueira_2",76238,19294],"trajes/arq_ceifador":["p41_arqueira_2",95532,71082],"trajes/a_arqueira_ceifador":["p41_arqueira_2",166614,18740],"trajes/arq_pesadelo":["p41_arqueira_2",185354,74390],"trajes/a_arqueira_pesadelo":["p41_arqueira_2",259744,19296],"trajes/arq_abismo":["p41_arqueira_2",279040,74624],"trajes/a_arqueira_abismo":["p41_arqueira_2",353664,18738],"trajes/arq_monarca":["p41_arqueira_3",0,64446],"trajes/a_arqueira_monarca":["p41_arqueira_3",64446,18368],"trajes/arq_carrasco":["p41_arqueira_3",82814,75156],"trajes/a_arqueira_carrasco":["p41_arqueira_3",157970,18350],"trajes/arq_cacador":["p41_arqueira_3",176320,72710],"trajes/a_arqueira_cacador":["p41_arqueira_3",249030,18982],"trajes/arq_carmim":["p41_arqueira_3",268012,78392],"trajes/a_arqueira_carmim":["p41_arqueira_3",346404,19086]});
/* trajes antigos do arqueiro: 5 continuam só como roupa de NPC; quem comprou recebe as fichas de volta */
const ARQ_VELHO = { arq_batedora: 0, arq_noite: 900, arq_neve: 1200, arq_pirata: 1500, arq_falcoeira: 2000, arq_fenix: 6000, arq_elfa: 1000, arq_dragoa: 1200, arq_floresta: 1200, arq_raposa: 1400, arq_rosas: 1500, arq_real: 1600, arq_falcao: 1800, arq_amazona: 2000, arq_norte: 2200, arq_outono: 2500, arq_divina: 0, arq_sombria: 0 };
const ARQ_TROCA = { arq_divina: 'arq_celestial', arq_sombria: 'arq_senhor' };   // ganhos do rei e do mestre: viram o novo da mesma linha
for (const t of TRAJES) if (t.id in ARQ_VELHO) t.tipo = 'npc';
function trocaArq(c) {
  if (!c || c.cls !== 'arqueira') return c; const novo = v => v in ARQ_VELHO ? ARQ_TROCA[v] || null : v, w = c.ward;
  if (w && w.o && w.o.some(v => v in ARQ_VELHO)) { let f = 0; const o = []; for (const v of w.o) { if (!(v in ARQ_VELHO)) { if (!o.includes(v)) o.push(v); continue } f += ARQ_VELHO[v]; const n = ARQ_TROCA[v]; if (n && !o.includes(n)) o.push(n) } w.o = o; if (f) { c.fichas = (c.fichas || 0) + f; c._arqf = f } }
  if (c.look && c.look.of) c.look.of = novo(c.look.of); if (w && w.set) for (const s of w.set) if (s && s.of) s.of = novo(s.of); return c;
}
