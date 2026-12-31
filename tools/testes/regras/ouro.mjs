/* v191: quanto ouro inventado cabe num dia, e se o prêmio de verdade passa inteiro.
   npx esbuild tools/testes/regras/ouro.mjs --bundle --platform=node --format=esm --external:cloudflare:workers --outfile=/tmp/le.mjs && node /tmp/le.mjs */
import { confere } from '../../../server/servicos/conferencia.js';
import { andarMax, DGN } from '../../../server/servicos/progresso.js';
import { diaTxt, semTxt } from '../../../client/src/compartilhado/dias.js';
import { DAILY_POOL, WEEKLY_POOL } from '../../../server/regras.js';

let mal = 0;
const ok = (c, t) => (c ? console.log('ok   ' + t) : (mal++, console.log('FALHOU ' + t)));
const lista = (P, n, claimed) =>
  P.slice(0, n).map(p => ({ id: p.id, ev: p.ev, goal: p.n, prog: p.n, label: '', claimed }));
const heroi = (l, t) => ({
  id: 'c1',
  cls: 'mago',
  spec: 'fogo',
  lvl: l,
  xp: 0,
  gold: 100,
  fichas: 0,
  inv: [],
  eq: {},
  mats: {},
  gems: {},
  wheel: {},
  pets: { owned: {}, active: null },
  buffs: [],
  dung: {},
  prof: {},
  story: { c: 0, p: 0, prog: 0 },
  house: { lvl: 1, init: 1, v34: 1, furn: [], stock: {}, st: {} },
  daily: { day: diaTxt(t), list: lista(DAILY_POOL, 4, false) },
  weekly: { week: semTxt(t), list: lista(WEEKLY_POOL, 3, false) },
  login: { last: diaTxt(t), streak: 4, claimed: false },
  mrei: Object.fromEntries(
    [
      ['nevalia', 60],
      ['aurora', 12],
      ['porto', 2],
    ].map(([k, n]) => [k, { d: diaTxt(t), n, ac: 1 }]),
  ),
  favor: { nevalia: 1, aurora: 1, porto: 1 },
});
const o = {
  dr4: 0,
  tab: k => DGN[k],
  ev: {},
  cl: ['a', 0, 0],
  andarMax: (k, l) => andarMax(k, l, null),
  cassino: 0,
  ej: [0, 0],
};
const caixa = t => ({
  t: t - 60e3,
  x: 0,
  w: 0,
  r4: 0,
  r5: 0,
  f: 0,
  h: 0,
  mb: 1,
  cl: ['a', 0, 0],
  lw: 1e9,
  wd: { d: diaTxt(t), s: 14400 },
});
const T0 = Date.parse('2027-01-05T09:00:00-03:00');

for (const [L, max] of [
  [1, 1.6e6],
  [100, 2.6e6],
  [1000, 11e6],
  [6000, 56e6],
]) {
  let ant = heroi(L, T0),
    b = { ...caixa(T0), wd: undefined, w: 1e9 };
  const g0 = ant.gold;
  for (let i = 1; i <= 840; i++) {
    const c = structuredClone(ant);
    c.gold += 1e12;
    confere(c, ant, b, T0 + i * 60e3, o);
    ant = c;
  }
  ok(ant.gold - g0 < max, `nível ${L}: parado na praça, o ouro inventado no dia fica em ${Math.round(ant.gold - g0)}`);
}
for (const L of [5, 300, 6000]) {
  const ant = heroi(L, T0),
    c = structuredClone(ant),
    um = Math.floor(150 + L * 35),
    ganhou = um * 4 + um * 24 + (300 + L * 50) * 2 + 3 * Math.round(1500 + L * 140);
  c.gold += ganhou;
  c.fichas += 240;
  for (const m of [...c.daily.list, ...c.weekly.list]) m.claimed = true;
  c.login.claimed = true;
  for (const k in c.mrei) {
    c.mrei[k].ac = 2;
    c.favor[k]++;
  }
  const alvo = c.gold,
    b = caixa(T0);
  confere(c, ant, b, T0, o);
  ok(
    c.gold === alvo && c.fichas === 240,
    `nível ${L}: missões, entrada e rei recebidos de uma vez, com a folga zerada, entram inteiros (${c.gold - alvo})`,
  );
  /* receber de novo as mesmas */
  const d = structuredClone(ant);
  d.gold = c.gold + ganhou;
  confere(d, { ...structuredClone(ant), gold: c.gold }, b, T0 + 1000, o);
  ok(
    d.gold < c.gold + ganhou * 0.2 + 5000,
    `nível ${L}: marcar como não recebida e pegar outra vez não paga (${d.gold - c.gold})`,
  );
}
if (mal) process.exit(1);
