/* GUILDAS: tudo o que vale é decidido no servidor: cargos, nível, cofre, loja e expedição de 2 horas por dia.
   A experiência da guilda vem dos monstros que o servidor conta em cada salvamento (progresso.js, confereJogo) e é somada a cada 5 minutos.
   Aqui: números, loja, brasão, soma da experiência e o resumo que o jogo pede. As ações ficam em guilda/. */
import { diaBR, semBR } from '../comum/numeros.js';

export const SRV = 'aldor-1';
export const SRV_NOME = 'Aldor';
export const SAIU_MS = 30 * 60e3; // espera para entrar em outra guilda depois de sair ou ser removido (v61: 30 minutos)
export const EXP_MS = 2 * 3600e3;
const EXP_XG = 3; // expedição: 2 h por dia (horário de Brasília); cada monstro vale 3 para a guilda
export const CARGOS = ['Membro', 'Recrutador', 'Oficial', 'Sub-líder', 'Líder'];
export const G_MAX = 30;
export const vagas = l => 20 + l;
export const xpG = l => Math.round((5000 * Math.pow(l, 1.7)) / 100) * 100;
export const ouroG = l => Math.round((100e3 * Math.pow(l, 1.5)) / 1e4) * 1e4;
export const tempoG = l => Math.round(Math.min(24 * 3600e3, 5 * 60e3 * Math.pow(l, 1.5)));
export const CRIA = { lvl: 20, ouro: 100e3 };
const MOEDA = 100;

export const METAS = [
  [50e3, 50],
  [200e3, 150],
  [600e3, 400],
];

export const BEN = {
  xp: ['Bênção do Saber', { xp: 10 }],
  ouro: ['Bênção da Fortuna', { gold: 15 }],
  sorte: ['Bênção do Trevo', { mf: 25 }],
};

export const benCusto = l => 100e3 * l;
export const doaMax = lv => 200e3 + lv * 2000;

/* símbolos, formas e cores que o servidor oferece para o brasão: "forma.cor1.cor2.divisão.símbolo.corSímbolo" */
export const BRASAO = {
  formas: 6,
  cores: 16,
  div: 6,
  simb: [
    'wolf-head',
    'crown',
    'eagle-emblem',
    'crossed-swords',
    'castle',
    'fire',
    'star-medal',
    'moon',
    'sun',
    'paw',
    'fox-head',
    'death-skull',
    'thor-hammer',
    'winged-sword',
    'oak',
    'rose',
    'snowflake',
    'lightning-arc',
    'charging-bull',
    'holy-grail',
    'visored-helm',
    'cut-diamond',
    'triple-yin',
    'trophy-cup',
  ],
};

export const brasaoOk = s => {
  const p = String(s || '')
    .split('.')
    .map(Number);
  return p.length === 6 &&
    p.every(n => Number.isInteger(n) && n >= 0) &&
    p[0] < BRASAO.formas &&
    p[1] < BRASAO.cores &&
    p[2] < BRASAO.cores &&
    p[3] < BRASAO.div &&
    p[4] < BRASAO.simb.length &&
    p[5] <= BRASAO.cores
    ? p.join('.')
    : null;
};

/* loja da guilda: [id, nome, ícone, moedas, nível da guilda, limite por semana, prêmio, nível do personagem] */
export const LOJA = [
  ['pocoes', '50 poções de vida e 50 de mana', 'health-potion', 20, 1, 10, { ph: 50, pm: 50 }],
  ['frag', '40 Fragmentos Arcanos', 'anvil', 120, 3, 10, { mat: 'fragmento', matN: 40 }],
  [
    'saber',
    'Elixir do Saber: +25% de experiência por 1 h',
    'magic-potion',
    150,
    5,
    14,
    { buff: { xp: 25 }, n: 'Elixir do Saber' },
  ],
  ['fichas', '100 fichas', 'ficha', 300, 8, 5, { fichas: 100 }],
  [
    'furia',
    'Elixir de Guerra: +15% de ataque por 1 h',
    'poison-bottle',
    200,
    10,
    14,
    { buff: { atk: 15 }, n: 'Elixir de Guerra' },
  ],
  ['cristal', '15 Cristais Arcanos', 'crystal-growth', 250, 12, 10, { mat: 'cristal', matN: 15 }],
  ['gemas', '3 gemas lapidadas', 'cut-diamond', 500, 15, 5, { gemas: 3 }],
  ['epico', 'Item Épico do seu nível', 'chest', 1000, 20, 5, { item: 3 }, 1500],
  ['lendario', 'Item Lendário do seu nível', 'crown', 4000, 25, 1, { item: 4 }, 5000],
];

/* experiência juntada por um jogador: vai para ele e para a guilda dele. k = monstros comuns, e = monstros da expedição */
export function somaGuilda(env, uid, k, e, t = Date.now()) {
  const s = semBR(t),
    d = diaBR(t),
    x = '(?1 + CASE WHEN exp_d >= ?2 - 1 THEN ?3 ELSE 0 END)';
  const x2 = '(?1 + CASE WHEN (SELECT exp_d FROM guild_mem WHERE user_id = ?5) >= ?2 - 1 THEN ?3 ELSE 0 END)';
  return [
    env.DB.prepare(
      `UPDATE guild_mem SET contrib = contrib + ${x}, semx = CASE WHEN sem = ?4 THEN semx ELSE 0 END + ${x}, sem = ?4, moedas = moedas + ${x} / ${MOEDA}.0 WHERE user_id = ?5 AND guild_id > 0`,
    ).bind(k, d, e * EXP_XG, s, uid),
    env.DB.prepare(
      `UPDATE guilds SET xp = xp + ${x2}, tot = tot + ${x2}, semx = CASE WHEN sem = ?4 THEN semx ELSE 0 END + ${x2}, sem = ?4 WHERE id = (SELECT guild_id FROM guild_mem WHERE user_id = ?5 AND guild_id > 0)`,
    ).bind(k, d, e * EXP_XG, s, uid),
  ];
}

/* o que aparece em cima do nome */
export async function guildaDe(env, uid) {
  const r = await env.DB.prepare(
    'SELECT g.id AS i, g.nome AS n, g.icone AS e FROM guild_mem m JOIN guilds g ON g.id = m.guild_id WHERE m.user_id = ? AND m.guild_id > 0',
  )
    .bind(uid)
    .first();
  return r || null;
}

/* chamado de vez em quando pelo jogo: só o necessário para os bônus (nível da guilda e bênção) */
export async function guildaCurta(env, uid) {
  const now = Date.now(),
    r = await env.DB.prepare(
      'SELECT g.id AS i, g.nome AS n, g.icone AS e, g.lvl AS l, g.sobe, g.ben FROM guild_mem m JOIN guilds g ON g.id = m.guild_id WHERE m.user_id = ? AND m.guild_id > 0',
    )
      .bind(uid)
      .first();
  if (!r) return null;
  const b = JSON.parse(r.ben || 'null');
  return {
    i: r.i,
    n: r.n,
    e: r.e,
    l: r.l + (r.sobe && now >= r.sobe ? 1 : 0),
    ben: b && b.ate > now ? { b: BEN[b.k][1], n: BEN[b.k][0], ate: b.ate } : null,
  };
}
