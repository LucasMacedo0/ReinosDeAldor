/* TEMPORADA MARÉ NEGRA — regras que o jogo e o servidor usam iguais (nada de tela aqui).
   8 semanas. Cada dia tem 1 missão diária (1 moeda; o dia perdido não volta) e cada semana tem 5 missões (3 moedas
   cada). Quem conta o progresso, paga a moeda e vende os prêmios é o servidor, com estas mesmas funções. */
export const TP_ID = 'mare1';
export const TP_NOME = 'Maré Negra';
export const TP_INI = Date.UTC(2026, 11, 27, 3); // 27/12/2026 00:00 em Brasília
export const TP_SEMANAS = 8;
export const TP_FIM = TP_INI + TP_SEMANAS * 7 * 864e5;
export const TP_MOEDA_DIA = 1;
export const TP_MOEDA_SEM = 3;
export const tpDia = t => Math.floor((t - TP_INI) / 864e5);
export const tpSemana = t => Math.floor(tpDia(t) / 7);
export const tpAtiva = t => t >= TP_INI && t < TP_FIM;

/* cada missão: [texto, o que conta, quanto, filtro]. Filtro: c = cidade/estrada, dif = precisa ser de lugares
   diferentes, dupla, limpo (sem morrer), seco (sem poção), noite */
const M = (tx, k, n, f = {}) => ({ tx, k, n, ...f });
export const DIARIAS = [
  M('Matar 10 monstros de elite', 'elite', 10),
  M('Vencer 2 chefes de dungeon', 'chefe', 2),
  M('Sobreviver a 3 emboscadas nas estradas', 'emboscada', 3),
  M('Abrir 6 baús escondidos nas estradas', 'bau', 6),
  M('Pescar 20 peixes', 'peixe', 20),
  M('Minerar 40 minérios', 'minerio', 40),
  M('Limpar 2 acampamentos nos arredores', 'acampamento', 2),
  M('Fechar 1 portal instável', 'portal', 1),
  M('Subir 5 andares na Torre', 'torre', 5),
  M('Ajudar a defender uma cidade numa invasão', 'invasao', 1),
  M('Lutar contra o chefe das 19h', 'chefe19', 1),
  M('Vencer 1 chefe de gruta', 'gruta', 1),
  M('Derrotar 300 monstros em dungeons', 'mob', 300),
  M('Derrotar 3 capitães afogados nas estradas', 'capitao', 3),
  M('Fazer 15 colheitas na horta', 'colheita', 15),
  M('Preparar 10 pratos', 'prato', 10),
  M('Participar de 2 eventos de hora em hora', 'evento', 2),
  M('Vencer um chefe de dungeon sem usar poção', 'chefe', 1, { seco: 1 }),
  M('Ir de Valdória até Vila Aurora e voltar, sem portal', 'viagem', 2, { c: ['nevalia', 'aurora'] }),
  M('Entregar 2 encomendas no prazo', 'entrega', 2),
];
export const SEMANAS = [
  [
    M('Matar 30 elites em 3 dungeons diferentes', 'elite', 30, { dif: 3 }),
    M('Resgatar 5 marujos presos nas estradas', 'marujo', 5),
    M('Vencer os chefes das 3 grutas', 'gruta', 3, { dif: 3 }),
    M('Acender os 3 faróis, um em cada cidade', 'farol', 3, { dif: 3 }),
    M('Subir 10 andares na Torre', 'torre', 10),
  ],
  [
    M('Derrotar 10 capitães afogados nas estradas', 'capitao', 10),
    M('Vencer 5 chefes de dungeon sem morrer', 'chefe', 5, { limpo: 1 }),
    M('Minerar 150 minérios', 'minerio', 150),
    M('Limpar 8 acampamentos nos arredores', 'acampamento', 8),
    M('Defender cidades em 3 invasões', 'invasao', 3),
  ],
  [
    M('Escoltar 3 caravanas até Porto Coral', 'escolta', 3),
    M('Vencer 10 chefes de dungeon', 'chefe', 10),
    M('Preparar 20 pratos', 'prato', 20),
    M('Sobreviver a 10 emboscadas nas estradas', 'emboscada', 10),
    M('Fechar 3 portais instáveis', 'portal', 3),
  ],
  [
    M('Desenterrar 2 tesouros com o mapa rasgado', 'tesouro', 2),
    M('Derrotar 500 monstros em dungeons de gelo ou acima', 'mob', 500, { fundo: 1 }),
    M('Lutar contra o chefe das 19h 2 vezes', 'chefe19', 2),
    M('Fazer 40 colheitas na horta', 'colheita', 40),
    M('Vencer 5 chefes em dupla', 'chefe', 5, { dupla: 1 }),
  ],
  [
    M('Derrotar 1.000 monstros em dungeons', 'mob', 1000),
    M('Vencer 3 chefes de dungeon sem usar poção', 'chefe', 3, { seco: 1 }),
    M('Passar 3 vezes por cada cidade a pé, sem portal', 'viagem', 9),
    M('Caçar 3 Vampiros Errantes à noite', 'vampiro', 3),
    M('Entregar 3 encomendas no prazo', 'entrega', 3),
  ],
  [
    M('Participar do Chefe da semana', 'chefesem', 1),
    M('Pescar 5 peixes raros', 'peixeraro', 5),
    M('Abrir 18 baús escondidos nas estradas', 'bau', 18),
    M('Preparar 15 poções', 'pocao', 15),
    M('Vencer 2 chefes de gruta sem morrer', 'gruta', 2, { limpo: 1 }),
  ],
  [
    M('Segurar o cais de Porto Coral', 'cais', 1),
    M('Pescar 40 peixes em Porto Coral', 'peixe', 40, { c: ['porto'] }),
    M('Derrotar 200 monstros em dungeons à noite', 'mob', 200, { noite: 1 }),
    M('Participar de 4 eventos diferentes', 'evento', 4, { dif: 4 }),
    M('Vencer os chefes de 5 dungeons diferentes', 'chefe', 5, { dif: 5 }),
  ],
  [
    M('Quebrar as 3 âncoras do navio, uma em cada cidade', 'ancora', 3, { dif: 3 }),
    M('Recuperar as 3 relíquias nas três cidades', 'reliquia', 3, { dif: 3 }),
    M('Derrotar o Imediato do navio fantasma', 'imediato', 1),
    M('Vencer 3 chefes em dupla sem morrer', 'chefe', 3, { dupla: 1, limpo: 1 }),
    M('Derrotar o Almirante da Maré Negra', 'almirante', 1),
  ],
];
export const tpDiaria = dia => DIARIAS[((dia % DIARIAS.length) + DIARIAS.length) % DIARIAS.length];
/* missão de dupla: pode ser trocada uma vez por semana por esta, que dá para fazer sozinho */
export const TP_TROCA = M('Vencer 12 chefes de dungeon', 'chefe', 12);

/* prêmios: [id, tipo, nome, preço, preço antes da v152 (10% a menos)] — tudo só visual */
export const TP_LOJA = [
  ['asa_fantasma', 'asas', 'Asas do Galeão Fantasma', 35, 32],
  ['traje_mare', 'traje', 'Traje da Maré Negra (da sua classe)', 33, 30],
  ['arma_mare', 'arma', 'Arma da Maré Negra (da sua classe)', 31, 28],
  ['pet_papagaio', 'pet', 'Papagaio do Além (visual de pet)', 22, 20],
  ['aura_mare', 'aura', 'Aura do Redemoinho', 18, 16],
  ['pet_caranguejo', 'pet', 'Caranguejo Pirata (visual de pet)', 7, 6],
  ['r_mare', 'rastro', 'Rastro de Espuma Fantasma', 13, 12],
  ['mv_leme', 'movel', 'Leme do Capitão', 6, 5],
  ['mv_canhao', 'movel', 'Canhão do Galeão', 6, 5],
  ['mv_bau', 'movel', 'Baú Amaldiçoado', 6, 5],
  ['en_lanterna', 'movel', 'Lanterna de Fogo Verde', 2],
  ['en_bandeira', 'movel', 'Bandeira Pirata Rasgada', 2],
  ['en_ancora', 'movel', 'Âncora Enferrujada', 2],
  ['en_garrafa', 'movel', 'Navio na Garrafa', 2],
  ['tit_marujo', 'titulo', 'Marujo da Maré', 3],
  ['tit_caca', 'titulo', 'Caça-Fantasmas do Mar', 3],
  ['tit_almirante', 'titulo', 'Almirante Negro', 3],
];
/* TRILHA: prêmios de graça, liberados pelo total de moedas ganhas (gastar na loja não faz voltar).
   [id, tipo, nome, moedas] — tudo só visual e só existe nesta temporada */
export const TP_TRILHA = [
  ['tit_grumete', 'titulo', 'Grumete da Maré', 3],
  ['en_barril', 'movel', 'Barril de Rum', 6],
  ['r_tinta', 'rastro', 'Rastro de Tinta do Polvo', 9],
  ['ch_gorro', 'chapeu', 'Gorro de Marujo', 12],
  ['en_sino', 'movel', 'Sino do Navio', 16],
  ['aura_santelmo', 'aura', 'Aura do Fogo de Santelmo', 20],
  ['tit_ondas', 'titulo', 'Lobo das Ondas', 24],
  ['en_moedas', 'movel', 'Ouro Amaldiçoado', 28],
  ['pet_aguaviva', 'pet', 'Água-viva Lanterna (visual de pet)', 33],
  ['r_caveiras', 'rastro', 'Rastro dos Afogados', 38],
  ['mv_mapa', 'movel', 'Mesa do Mapa', 43],
  ['ch_polvo', 'chapeu', 'Polvo na Cabeça', 48],
  ['tit_afogados', 'titulo', 'Caçador de Afogados', 54],
  ['aura_profunda', 'aura', 'Aura das Profundezas', 60],
  ['en_caveira', 'movel', 'Caveira com Vela', 66],
  ['pet_tubarao', 'pet', 'Tubarão Fantasma (visual de pet)', 73],
  ['r_ouro', 'rastro', 'Rastro de Ouro Maldito', 80],
  ['mv_sereia', 'movel', 'Estátua da Sereia', 88],
  ['ch_almirante', 'chapeu', 'Tricórnio do Almirante', 96],
  ['aura_lua', 'aura', 'Aura da Lua Afogada', 105],
  ['tit_lenda', 'titulo', 'Lenda da Maré Negra', 115],
  ['en_tentaculo', 'movel', 'Tentáculo do Kraken', 126],
  ['asa_arraia', 'asas', 'Asas da Arraia Abissal', 140],
];
export const TP_PREMIOS = [...TP_LOJA, ...TP_TRILHA];
export const TP_TITULOS = TP_PREMIOS.filter(q => q[1] === 'titulo').map(q => q[2]);
/* entrega o que o total de moedas já liberou; devolve os nomes novos */
export function tpTrilha(s) {
  const novos = [];
  for (const [id, , nome, marco] of TP_TRILHA)
    if ((s.tot || 0) >= marco && !s.own.includes(id)) {
      s.own.push(id);
      novos.push(nome);
    }
  return novos;
}

/* ---------- estado do personagem (chars.srv.tp) ---------- */
export function tpEstado(st, t) {
  const s = st && st.s === TP_ID ? st : { s: TP_ID, c: 0, own: [], d: null, w: null };
  const dia = tpDia(t),
    sem = tpSemana(t);
  /* quem já tinha moedas antes da trilha: conta o saldo mais o que gastou */
  if (s.tot == null) {
    s.tot = (s.c || 0) + TP_LOJA.reduce((n, q) => n + (s.own.includes(q[0]) ? (q[4] ?? q[3]) : 0), 0);
    tpTrilha(s);
  }
  if (!s.d || s.d.n !== dia) s.d = { n: dia, p: 0, q: [], ok: 0 };
  if (!s.w || s.w.n !== sem) s.w = { n: sem, p: [0, 0, 0, 0, 0], q: [[], [], [], [], []], ok: [0, 0, 0, 0, 0], tr: -1 };
  return s;
}
/* as 6 missões de agora: [diária, ...5 da semana] */
export function tpMissoes(s) {
  const w = SEMANAS[s.w.n] || [];
  return {
    d: tpDiaria(s.d.n),
    w: w.map((m, i) => (s.w.tr === i ? TP_TROCA : m)),
  };
}
const serve = (m, e) =>
  m.k === e.k &&
  (!m.c || m.c.includes(e.c)) &&
  (!m.dupla || e.dupla) &&
  (!m.limpo || e.limpo) &&
  (!m.seco || e.seco) &&
  (!m.noite || e.noite) &&
  (!m.fundo || e.fundo);
/* soma um acontecimento. tag = o lugar (dungeon, estrada, cidade, evento), para as missões de "diferentes" */
function soma(m, p, q, e) {
  if (!serve(m, e) || p >= m.n) return p;
  if (m.dif) {
    const tag = String(e.tag || '');
    if (!tag) return p;
    const novo = !q.includes(tag);
    if (novo && q.length < 12) q.push(tag);
    /* primeiro contam os lugares diferentes; o resto da quantidade vale em qualquer um deles */
    const falta = Math.max(0, m.dif - q.length);
    return Math.min(m.n - falta, p + 1);
  }
  if (m.k === 'viagem' && m.c) {
    /* ida e volta: cada ponta conta uma vez */
    if (q.includes(e.c)) return p;
    q.push(e.c);
  }
  return Math.min(m.n, p + 1);
}
export function tpConta(s, e) {
  const L = tpMissoes(s);
  let mudou = false;
  const d = soma(L.d, s.d.p, s.d.q, e);
  if (d !== s.d.p) {
    s.d.p = d;
    mudou = true;
  }
  L.w.forEach((m, i) => {
    const p = soma(m, s.w.p[i], s.w.q[i], e);
    if (p !== s.w.p[i]) {
      s.w.p[i] = p;
      mudou = true;
    }
  });
  return mudou;
}
/* finalizar: i = -1 é a diária, 0 a 4 as da semana. Devolve as moedas ganhas ou um texto com o motivo */
export function tpFinaliza(s, i) {
  const L = tpMissoes(s);
  if (i === -1) {
    if (s.d.ok) return 'Você já finalizou a diária de hoje.';
    if (s.d.p < L.d.n) return 'A missão ainda não está completa.';
    s.d.ok = 1;
    s.c += TP_MOEDA_DIA;
    s.tot = (s.tot || 0) + TP_MOEDA_DIA;
    tpTrilha(s);
    return TP_MOEDA_DIA;
  }
  const m = L.w[i];
  if (!m) return 'Missão inválida.';
  if (s.w.ok[i]) return 'Você já finalizou essa missão.';
  if (s.w.p[i] < m.n) return 'A missão ainda não está completa.';
  s.w.ok[i] = 1;
  s.c += TP_MOEDA_SEM;
  s.tot = (s.tot || 0) + TP_MOEDA_SEM;
  tpTrilha(s);
  return TP_MOEDA_SEM;
}
export function tpTroca(s, i) {
  const m = (SEMANAS[s.w.n] || [])[i];
  if (!m || !m.dupla) return 'Só missão de dupla pode ser trocada.';
  if (s.w.tr >= 0) return 'Você já trocou uma missão nesta semana.';
  if (s.w.ok[i]) return 'Essa já foi finalizada.';
  s.w.tr = i;
  s.w.p[i] = 0;
  s.w.q[i] = [];
  return 0;
}
export function tpCompra(s, id) {
  const q = TP_LOJA.find(v => v[0] === id);
  if (!q) return 'Item inválido.';
  if (s.own.includes(id)) return 'Você já tem esse prêmio.';
  if (s.c < q[3]) return 'Faltam moedas da temporada.';
  s.c -= q[3];
  s.own.push(id);
  return 0;
}

/* ---------- encontros da temporada: onde nascem e quanto tempo, no mínimo, cada um leva ----------
   [id, o que conta, mapa, x (nas estradas), mínimo em ms, vezes por dia] */
export const TP_CIDADES = ['nevalia', 'aurora', 'porto'];
const NOMES_C = { nevalia: 'Valdória', aurora: 'Vila Aurora', porto: 'Porto Coral' };
export const tpCidadeNome = c => NOMES_C[c] || c;
const E = (id, k, mapa, x, min, vezes = 1) => ({ id, k, mapa, x, min, vezes });
export const TP_ENCONTROS = [
  ...['r_ap', 'r_pn', 'r_na'].flatMap(r => [
    E(`cap_${r}_1`, 'capitao', r, 95, 6000),
    E(`cap_${r}_2`, 'capitao', r, 160, 6000),
    E(`cap_${r}_3`, 'capitao', r, 330, 6000),
    E(`mar_${r}_1`, 'marujo', r, 130, 20000),
    E(`mar_${r}_2`, 'marujo', r, 300, 20000),
    E(`tes_${r}`, 'tesouro', r, 270, 12000),
  ]),
  E('escolta', 'escolta', 'r_pn', 380, 45000, 2),
  E('cais', 'cais', 'porto', 0, 60000),
  E('imediato', 'imediato', 'nevalia', 0, 15000),
  E('almirante', 'almirante', 'nevalia', 0, 30000),
  ...TP_CIDADES.flatMap(c => [
    E(`farol_${c}`, 'farol', c, 0, 20000),
    E(`ancora_${c}`, 'ancora', c, 0, 15000),
    E(`reliquia_${c}`, 'reliquia', c, 0, 8000),
    E(`entrega_${c}`, 'entrega', c, 0, 35000, 2),
  ]),
];
export const tpEncontro = id => TP_ENCONTROS.find(e => e.id === id);
export const TP_PRAZO_ENTREGA = 6 * 60e3;
export const TP_PEDACOS = 4; // pedaços de mapa para cavar um tesouro (cada capitão solta um)
/* quantas vezes esse encontro já foi feito hoje */
export const tpFeito = (s, id) => (s.enc && s.enc.n === s.d.n ? s.enc[id] || 0 : 0);
/* começo de um encontro. Devolve um texto se não pode */
export function tpPodeComecar(s, E) {
  if (tpFeito(s, E.id) >= E.vezes) return 'Isso só volta amanhã.';
  if (E.k === 'tesouro' && (s.mp || 0) < TP_PEDACOS) return `Faltam pedaços do mapa (${s.mp || 0}/${TP_PEDACOS}).`;
  return '';
}
export function tpFimEncontro(s, E) {
  if (!s.enc || s.enc.n !== s.d.n) s.enc = { n: s.d.n };
  s.enc[E.id] = (s.enc[E.id] || 0) + 1;
  if (E.k === 'capitao') s.mp = Math.min(12, (s.mp || 0) + 1);
  if (E.k === 'tesouro') s.mp = Math.max(0, (s.mp || 0) - TP_PEDACOS);
}
