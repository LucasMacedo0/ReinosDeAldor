/* =====================================================================
   TORRE INFINITA E TÍTULOS (v67) — números usados pelo jogo e pelo servidor
   Fragmentos e fichas dependem só do andar mais alto já vencido, então não
   dá para ganhar duas vezes: saldo = torreG(recorde) − preço do que comprou.
   ===================================================================== */
/* v72: bem menos fragmentos e fichas por andar, e preços maiores. O que já foi comprado continua de quem comprou */
const TORRE_MAX = 1e9, torreG = f => f > 0 ? Math.floor(14 * Math.pow(f, .4)) : 0, torreF = f => f > 0 ? Math.floor(12 * Math.pow(f, .3)) : 0;
/* loja: k = cos (cosmético), of (traje da sua classe; pre = família), arma, pet · a = andar que libera · p = fragmentos */
const TORRE_LOJA = [
  { id: 'r_infinito', k: 'cos', n: 'Rastro do Infinito', a: 10, p: 60, d: 'Poeira de estrelas atrás de você.' },
  { id: 'ch_relogio', k: 'cos', n: 'Cartola do Relojoeiro', a: 25, p: 120, d: 'O relógio da cartola anda de verdade.' },
  { id: 'aura_infinito', k: 'cos', n: 'Aura do Infinito', a: 50, p: 260, d: 'Raios e estrelas em volta do herói.' },
  { id: 'r_tempo', k: 'cos', n: 'Rastro das Horas', a: 75, p: 380, d: 'Mostradores de relógio pelo caminho.' },
  { id: 'traje', k: 'of', pre: 'tor_', n: 'Traje do Infinito', a: 100, p: 700, d: 'Um desenho para cada classe. Você recebe o da sua.' },
  { id: 'infinito', k: 'arma', n: 'Arma do Infinito', a: 200, p: 1000, d: 'Muda a aparência da arma de qualquer classe.' },
  { id: 'aura_tempo', k: 'cos', n: 'Aura do Tempo Parado', a: 300, p: 1400, d: 'Bronze antigo e luz verde-água.' },
  { id: 'asa_infinito', k: 'cos', n: 'Asas do Infinito', a: 500, p: 1900, d: 'Mudam de cor a cada 100 andares vencidos.' },
  { id: 'traje_tem', k: 'of', pre: 'tem_', n: 'Traje do Relojoeiro', a: 1000, p: 2600, d: 'Engrenagem nas costas. Um desenho para cada classe.' },
  { id: 'asa_relogio', k: 'cos', n: 'Asas de Relojoaria', a: 2500, p: 3500, d: 'Lâminas de bronze e engrenagens que giram.' },
  { id: 'astro', k: 'pet', n: 'Astro, o Vigia da Torre', a: 5000, p: 4800, d: 'Pet raro. Só existe aqui.' },
  { id: 'aura_galaxia', k: 'cos', n: 'Aura da Galáxia', a: 10000, p: 6500, d: 'Uma galáxia inteira gira em volta do herói.' },
  { id: 'ch_eclipse', k: 'cos', n: 'Coroa do Eclipse', a: 25000, p: 8000, d: 'Um sol escuro flutua sobre a cabeça.' },
  { id: 'traje_ecl', k: 'of', pre: 'ecl_', n: 'Traje do Eclipse', a: 100000, p: 11000, d: 'Preto, ouro e fogo. Um desenho para cada classe.' },
  { id: 'asa_constela', k: 'cos', n: 'Asas de Constelação', a: 1000000, p: 15000, d: 'O prêmio mais raro da Torre.' }
];
const CL3 = { guerreiro: 'gue', guardiao: 'gua', arqueira: 'arq', mago: 'mag', sacerdotisa: 'sac', necromante: 'nec', monge: 'mon', invocador: 'inv' }, trajeLoja = (q, cls) => q.pre + CL3[cls];
/* o que este personagem tem da loja: o que já era dele fica (mesmo com preço novo); o resto precisa de saldo */
function lojaConfere(LJ, T, ant, g, pode) { const L = {}, tem = ant && ant.loja || {}, T1 = T && T.loja || {}; for (const q of LJ) if (tem[q.id]) { L[q.id] = 1; g -= q.p } for (const q of LJ) if (!L[q.id] && T1[q.id] && pode(q) && g >= q.p) { L[q.id] = 1; g -= q.p } return L }
/* tira do personagem o que é da loja e não foi comprado */
function lojaTira(LJ, L, c) {
  if (c.cosm) { const fora = id => LJ.some(q => q.k === 'cos' && q.id === id) && !L[id]; if (Array.isArray(c.cosm.owned)) c.cosm.owned = c.cosm.owned.filter(k => !fora(k)); for (const k in c.cosm.on || {}) if (fora(c.cosm.on[k])) c.cosm.on[k] = null }
  for (const q of LJ) if (q.k === 'of' && !L[q.id]) { if (c.ward && Array.isArray(c.ward.o)) c.ward.o = c.ward.o.filter(k => !String(k).startsWith(q.pre)); if (c.look && String(c.look.of || '').startsWith(q.pre)) c.look.of = null }
}
const TORRE_MARCOS = [[10, 'Desafiante', '#9fe3ff'], [25, 'Pé na Torre', '#8affc0'], [50, 'Escalador', '#7fd3ff'], [100, 'Centurião da Torre', '#ffd166'], [250, 'Quebra-Teto', '#ffb35a'], [500, 'Acima das Nuvens', '#dff6ff'], [1000, 'Mil Andares', '#ff9ad8'], [5000, 'Tocador de Estrelas', '#c8a8ff'], [1e4, 'Além do Céu', '#8ab4ff'], [1e5, 'Senhor da Torre', '#ff8a5a'], [1e6, 'Um Milhão de Degraus', '#ff6a8a'], [1e7, 'Vizinho do Infinito', '#6af0ff'], [1e8, 'Quase Eterno', '#f6ff9a'], [1e9, 'O Infinito', '#ffffff']];
/* maior salto permitido a partir do andar f para um personagem de nível L (o servidor usa a mesma conta) */
const torreSaltoMax = (f, L) => Math.max(3, Math.ceil(f * .02), Math.ceil((L * .5 - f) * .25));
/* confere o que veio do jogo: devolve quantas fichas a mais são justas */
function torreConfere(c, ant, dt, lvl) {
  const N = v => Number.isFinite(+v) ? Math.max(0, Math.floor(+v)) : 0, A = ant && ant.torre || {}, a0 = N(A.f), T = c.torre && typeof c.torre === 'object' ? c.torre : null; let f = T ? Math.min(TORRE_MAX, N(T.f)) : 0, teto = a0;
  if (f > a0) { for (let i = 0, n = Math.min(120, 2 + Math.floor(dt / 4)); i < n && teto < f; i++) teto += torreSaltoMax(teto + 1, lvl); f = Math.min(f, teto) } if (f < a0) f = a0;
  const L = lojaConfere(TORRE_LOJA, T, A, torreG(f), q => f >= q.a); if (T || f) c.torre = { f, loja: L }; lojaTira(TORRE_LOJA, L, c);
  if (c.ward && Array.isArray(c.ward.a)) c.ward.a = c.ward.a.filter(k => k !== 'infinito' || L.infinito); if (c.look && c.look.arm === 'infinito' && !L.infinito) c.look.arm = null;
  if (c.pets && c.pets.owned && c.pets.owned.astro && !L.astro) { delete c.pets.owned.astro; if (c.pets.active === 'astro') c.pets.active = null }
  const mt = n => { const m = TORRE_MARCOS.find(q => q[1] === n); return m && f < m[0] }; if (Array.isArray(c.tits)) c.tits = c.tits.filter(n => !mt(n)); if (c.look && mt(c.look.tt)) c.look.tt = '';
  return torreF(f) - torreF(a0);
}
