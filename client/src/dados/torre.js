import './chefes.js'; // ordem de carga
/* =====================================================================
   TORRE INFINITA E TÍTULOS (v67) — números usados pelo jogo e pelo servidor
   v95: sobe um andar por vez. Fragmentos: 3 a cada chefe (10 andares), só na
   primeira vitória. O total ganho fica guardado em torre.g (jogo e servidor);
   saldo = torre.g − preço do que comprou.
   ===================================================================== */
/* v72: bem menos fragmentos e fichas por andar, e preços maiores. O que já foi comprado continua de quem comprou */
/* modo desafio: [vida, ataque, fragmentos a mais por chefe novo] de cada peso */
const TORRE_PESOS = [
  [1, 1, 0],
  [1.5, 1.25, 1],
  [2, 1.5, 2],
  [3, 2, 3],
];
const TORRE_PESO_MAX = 3;
const TORRE_MAX = 1e9,
  TORRE_FG = 3,
  torreG0 = f => (f > 0 ? Math.floor(14 * Math.pow(f, 0.4)) : 0),
  torreG = T => (T ? (T.g != null ? T.g : torreG0(T.f)) : 0),
  torreGanho = (a, f) => Math.max(0, Math.floor(f / 10) - Math.floor(a / 10)) * TORRE_FG,
  torreF = f => (f > 0 ? Math.floor(12 * Math.pow(f, 0.3)) : 0);
/* loja: k = cos (cosmético), of (traje da sua classe; pre = família), arma, pet · a = andar que libera · p = fragmentos */
const TORRE_LOJA = [
  { id: 'r_infinito', k: 'cos', n: 'Rastro do Infinito', a: 10, p: 30, d: 'Poeira de estrelas atrás de você.' },
  { id: 'ch_relogio', k: 'cos', n: 'Cartola do Relojoeiro', a: 25, p: 60, d: 'O relógio da cartola anda de verdade.' },
  {
    id: 'sk_livro',
    k: 'skin',
    sk: 'livro',
    n: 'Livro Vivo',
    a: 30,
    p: 70,
    d: 'Visual de pet: um livro que voa e folheia sozinho.',
  },
  { id: 'aura_infinito', k: 'cos', n: 'Aura do Infinito', a: 50, p: 90, d: 'Raios e estrelas em volta do herói.' },
  { id: 'r_tempo', k: 'cos', n: 'Rastro das Horas', a: 75, p: 120, d: 'Mostradores de relógio pelo caminho.' },
  {
    id: 'traje',
    k: 'of',
    pre: 'tor_',
    n: 'Traje do Infinito',
    a: 100,
    p: 160,
    d: 'Um desenho para cada classe. Você recebe o da sua.',
  },
  {
    id: 'infinito',
    k: 'arma',
    n: 'Arma do Infinito',
    a: 200,
    p: 220,
    d: 'Muda a aparência da arma de qualquer classe.',
  },
  {
    id: 'sk_polvo',
    k: 'skin',
    sk: 'polvo',
    n: 'Polvo Astral',
    a: 150,
    p: 180,
    d: 'Visual de pet: um polvo com estrelas em volta.',
  },
  { id: 'aura_tempo', k: 'cos', n: 'Aura do Tempo Parado', a: 300, p: 280, d: 'Bronze antigo e luz verde-água.' },
  {
    id: 'asa_infinito',
    k: 'cos',
    n: 'Asas dos Mil Anéis',
    a: 500,
    p: 350,
    d: 'Mudam de cor a cada 100 andares vencidos.',
  },
  {
    id: 'traje_tem',
    k: 'of',
    pre: 'tem_',
    n: 'Traje do Relojoeiro',
    a: 750,
    p: 420,
    d: 'Engrenagem nas costas. Um desenho para cada classe.',
  },
  {
    id: 'asa_relogio',
    k: 'cos',
    n: 'Asas de Relojoaria',
    a: 1000,
    p: 500,
    d: 'Lâminas de bronze e engrenagens que giram.',
  },
  { id: 'astro', k: 'pet', n: 'Astro, o Vigia da Torre', a: 1500, p: 600, d: 'Pet raro. Só existe aqui.' },
  {
    id: 'aura_galaxia',
    k: 'cos',
    n: 'Aura da Galáxia',
    a: 2000,
    p: 700,
    d: 'Uma galáxia inteira gira em volta do herói.',
  },
  { id: 'ch_eclipse', k: 'cos', n: 'Coroa do Eclipse', a: 3000, p: 850, d: 'Um sol escuro flutua sobre a cabeça.' },
  {
    id: 'traje_ecl',
    k: 'of',
    pre: 'ecl_',
    n: 'Traje do Eclipse',
    a: 4000,
    p: 1000,
    d: 'Preto, ouro e fogo. Um desenho para cada classe.',
  },
  { id: 'asa_constela', k: 'cos', n: 'Asas de Constelação', a: 5000, p: 1500, d: 'O prêmio mais raro da Torre.' },
];
const CL3 = {
    guerreiro: 'gue',
    guardiao: 'gua',
    arqueira: 'arq',
    mago: 'mag',
    sacerdotisa: 'sac',
    necromante: 'nec',
    monge: 'mon',
    invocador: 'inv',
  },
  trajeLoja = (q, cls) => q.pre + CL3[cls];
/* o que este personagem tem da loja: o que já era dele fica (mesmo com preço novo); o resto precisa de saldo */
/* pago(q, v) = quanto a pessoa pagou por q; a loja de Eventos guarda o preço em L[id], porque ele mudou na v152 */
function lojaConfere(LJ, T, ant, g, pode, pago) {
  const L = {},
    tem = (ant && ant.loja) || {},
    T1 = (T && T.loja) || {};
  for (const q of LJ)
    if (tem[q.id]) {
      L[q.id] = pago ? +tem[q.id] || 1 : 1;
      g -= pago ? pago(q, L[q.id]) : q.p;
    }
  for (const q of LJ)
    if (!L[q.id] && T1[q.id] && pode(q) && g >= q.p) {
      L[q.id] = pago && q.p > 1 ? q.p : 1;
      g -= q.p;
    }
  return L;
}
/* tira do personagem o que é da loja e não foi comprado */
function lojaTira(LJ, L, c) {
  if (c.cosm) {
    const fora = id => LJ.some(q => q.k === 'cos' && q.id === id) && !L[id];
    if (Array.isArray(c.cosm.owned)) c.cosm.owned = c.cosm.owned.filter(k => !fora(k));
    for (const k in c.cosm.on || {}) if (fora(c.cosm.on[k])) c.cosm.on[k] = null;
  }
  for (const q of LJ)
    if (q.k === 'of' && !L[q.id]) {
      if (c.ward && Array.isArray(c.ward.o)) c.ward.o = c.ward.o.filter(k => !String(k).startsWith(q.pre));
      if (c.look && String(c.look.of || '').startsWith(q.pre)) c.look.of = null;
    }
}
const TORRE_MARCOS = [
  [10, 'Desafiante', '#9fe3ff'],
  [25, 'Pé na Torre', '#8affc0'],
  [50, 'Escalador', '#7fd3ff'],
  [100, 'Centurião da Torre', '#ffd166'],
  [250, 'Quebra-Teto', '#ffb35a'],
  [500, 'Acima das Nuvens', '#dff6ff'],
  [1000, 'Mil Andares', '#ff9ad8'],
  [2000, 'Tocador de Estrelas', '#c8a8ff'],
  [3500, 'Além do Céu', '#8ab4ff'],
  [5000, 'Senhor da Torre', '#ff8a5a'],
  [7500, 'Um Milhão de Degraus', '#ff6a8a'],
  [10000, 'Vizinho do Infinito', '#6af0ff'],
  [15000, 'Quase Eterno', '#f6ff9a'],
  [20000, 'O Infinito', '#ffffff'],
];
/* Torre em dupla: o recorde fica em torre.d e vale só para o ranking e para estes títulos */
const TORRE_MARCOS2 = [
  [10, 'Dupla de Ferro', '#9fe3ff'],
  [50, 'Par Imbatível', '#ffd166'],
  [150, 'Dois contra o Infinito', '#ff9ad8'],
];
/* confere o que veio do jogo: devolve quantas fichas a mais são justas */
/* juntos = quantos andares em dupla cabem no tempo que passou (0 se o servidor não viu a outra pessoa na mesma Torre; true = sem limite) */
function torreConfere(c, ant, dt, lvl, juntos = true) {
  const N = v => (Number.isFinite(+v) ? Math.max(0, Math.floor(+v)) : 0),
    A = (ant && ant.torre) || {},
    a0 = N(A.f),
    T = c.torre && typeof c.torre === 'object' ? c.torre : null;
  let f = T ? Math.min(TORRE_MAX, N(T.f)) : 0,
    teto = a0;
  if (f > a0) {
    teto = a0 + Math.min(6000, 4 + Math.floor(dt / 2));
    f = Math.min(f, teto);
  }
  if (f < a0) f = a0;
  /* dupla: sobe no mesmo ritmo máximo, e nunca desce */
  const d0 = N(A.d),
    d = Math.max(
      d0,
      juntos ? Math.min(T ? Math.min(TORRE_MAX, N(T.d)) : 0, d0 + (juntos === true ? 6000 : juntos)) : 0,
    );
  /* modo desafio (v123): cada chefe novo vencido com peso dá até 3 fragmentos a mais. O que vier acima disso não conta */
  const base = torreG(A) + torreGanho(a0, f),
    extra = Math.min(Math.max(0, N(T && T.g) - base), (torreGanho(a0, f) / TORRE_FG) * TORRE_PESO_MAX),
    g = base + extra,
    L = lojaConfere(TORRE_LOJA, T, A, g, q => f >= q.a);
  if (T || f) c.torre = { f, g, loja: L, ...(d ? { d } : {}) };
  lojaTira(TORRE_LOJA, L, c);
  if (c.ward && Array.isArray(c.ward.a)) c.ward.a = c.ward.a.filter(k => k !== 'infinito' || L.infinito);
  if (c.look && c.look.arm === 'infinito' && !L.infinito) c.look.arm = null;
  if (c.pets && c.pets.owned && c.pets.owned.astro && !L.astro) {
    delete c.pets.owned.astro;
    if (c.pets.active === 'astro') c.pets.active = null;
  }
  const mt = n => {
    const m = TORRE_MARCOS.find(q => q[1] === n),
      m2 = TORRE_MARCOS2.find(q => q[1] === n);
    return (m && f < m[0]) || (m2 && d < m2[0]);
  };
  if (Array.isArray(c.tits)) c.tits = c.tits.filter(n => !mt(n));
  if (c.look && mt(c.look.tt)) c.look.tt = '';
  return torreF(f) - torreF(a0);
}

export {
  TORRE_PESOS,
  TORRE_PESO_MAX,
  lojaTira,
  lojaConfere,
  TORRE_MARCOS,
  TORRE_MARCOS2,
  trajeLoja,
  TORRE_LOJA,
  torreF,
  torreGanho,
  TORRE_FG,
  TORRE_MAX,
  torreG,
};
