/* =====================================================================
   TORRE INFINITA E TÍTULOS (v67) — números usados pelo jogo e pelo servidor
   Fragmentos e fichas dependem só do andar mais alto já vencido, então não
   dá para ganhar duas vezes: saldo = torreG(recorde) − preço do que comprou.
   ===================================================================== */
const TORRE_MAX = 1e9, torreG = f => f > 0 ? Math.floor(60 * Math.pow(f, .4)) : 0, torreF = f => f > 0 ? Math.floor(40 * Math.pow(f, .35)) : 0;
/* loja: k = cos (cosmético), of (traje da sua classe), arma, pet · a = andar que libera · p = fragmentos */
const TORRE_LOJA = [
  { id: 'r_infinito', k: 'cos', n: 'Rastro do Infinito', a: 5, p: 60, d: 'Poeira de estrelas atrás de você.' },
  { id: 'aura_infinito', k: 'cos', n: 'Aura do Infinito', a: 25, p: 180, d: 'Raios e estrelas em volta do herói.' },
  { id: 'traje', k: 'of', n: 'Traje do Infinito', a: 50, p: 350, d: 'Um desenho para cada classe. Você recebe o da sua.' },
  { id: 'infinito', k: 'arma', n: 'Arma do Infinito', a: 75, p: 450, d: 'Muda a aparência da arma de qualquer classe.' },
  { id: 'asa_infinito', k: 'cos', n: 'Asas do Infinito', a: 100, p: 600, d: 'Mudam de cor a cada 100 andares vencidos.' },
  { id: 'astro', k: 'pet', n: 'Astro, o Vigia da Torre', a: 250, p: 3000, d: 'Pet raro. Só existe aqui.' }
];
const TORRE_TRAJE = { guerreiro: 'tor_gue', guardiao: 'tor_gua', arqueira: 'tor_arq', mago: 'tor_mag', sacerdotisa: 'tor_sac', necromante: 'tor_nec', monge: 'tor_mon', invocador: 'tor_inv' };
const TORRE_MARCOS = [[10, 'Desafiante', '#9fe3ff'], [25, 'Pé na Torre', '#8affc0'], [50, 'Escalador', '#7fd3ff'], [100, 'Centurião da Torre', '#ffd166'], [250, 'Quebra-Teto', '#ffb35a'], [500, 'Acima das Nuvens', '#dff6ff'], [1000, 'Mil Andares', '#ff9ad8'], [5000, 'Tocador de Estrelas', '#c8a8ff'], [1e4, 'Além do Céu', '#8ab4ff'], [1e5, 'Senhor da Torre', '#ff8a5a'], [1e6, 'Um Milhão de Degraus', '#ff6a8a'], [1e7, 'Vizinho do Infinito', '#6af0ff'], [1e8, 'Quase Eterno', '#f6ff9a'], [1e9, 'O Infinito', '#ffffff']];
/* maior salto permitido a partir do andar f para um personagem de nível L (o servidor usa a mesma conta) */
const torreSaltoMax = (f, L) => Math.max(3, Math.ceil(f * .02), Math.ceil((L * .5 - f) * .25));
/* confere o que veio do jogo: devolve quantas fichas a mais são justas */
function torreConfere(c, ant, dt, lvl) {
  const N = v => Number.isFinite(+v) ? Math.max(0, Math.floor(+v)) : 0, A = ant && ant.torre || {}, a0 = N(A.f), T = c.torre && typeof c.torre === 'object' ? c.torre : null; let f = T ? Math.min(TORRE_MAX, N(T.f)) : 0, teto = a0;
  if (f > a0) { for (let i = 0, n = Math.min(120, 2 + Math.floor(dt / 4)); i < n && teto < f; i++) teto += torreSaltoMax(teto + 1, lvl); f = Math.min(f, teto) } if (f < a0) f = a0;
  const L = {}; let g = torreG(f); if (T && T.loja && typeof T.loja === 'object') for (const q of TORRE_LOJA) if (T.loja[q.id] && f >= q.a && g >= q.p) { L[q.id] = 1; g -= q.p } if (T || f) c.torre = { f, loja: L };
  if (c.cosm) { const fora = id => TORRE_LOJA.some(q => q.k === 'cos' && q.id === id) && !L[id]; if (Array.isArray(c.cosm.owned)) c.cosm.owned = c.cosm.owned.filter(k => !fora(k)); for (const k in c.cosm.on || {}) if (fora(c.cosm.on[k])) c.cosm.on[k] = null }
  if (c.ward) { if (Array.isArray(c.ward.o)) c.ward.o = c.ward.o.filter(k => !/^tor_/.test(k) || L.traje); if (Array.isArray(c.ward.a)) c.ward.a = c.ward.a.filter(k => k !== 'infinito' || L.infinito) }
  if (c.look) { if (/^tor_/.test(c.look.of || '') && !L.traje) c.look.of = null; if (c.look.arm === 'infinito' && !L.infinito) c.look.arm = null }
  if (c.pets && c.pets.owned && c.pets.owned.astro && !L.astro) { delete c.pets.owned.astro; if (c.pets.active === 'astro') c.pets.active = null }
  const mt = n => { const m = TORRE_MARCOS.find(q => q[1] === n); return m && f < m[0] }; if (Array.isArray(c.tits)) c.tits = c.tits.filter(n => !mt(n)); if (c.look && mt(c.look.tt)) c.look.tt = '';
  return torreF(f) - torreF(a0);
}
