/* v191: quanto ouro inventado cabe num dia, e se o prêmio de verdade passa inteiro.
   npx esbuild tools/testes/regras/ouro.mjs --bundle --platform=node --format=esm --external:cloudflare:workers --outfile=/tmp/le.mjs && node /tmp/le.mjs */
import { confere } from '../../../server/servicos/conferencia.js';
import { andarMax, DGN } from '../../../server/servicos/progresso.js';
import { diaTxt, semTxt } from '../../../client/src/compartilhado/dias.js';
import { julga, soma } from '../../../server/servicos/vigia.js';
import { DAILY_POOL, PET_LADO, WEEKLY_POOL } from '../../../server/regras.js';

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
const LIM = [
  [1, 6e5],
  [100, 9e5],
  [1000, 4e6],
  [6000, 24e6],
];
const T0 = Date.parse('2027-01-05T09:00:00-03:00');

for (const [L, max] of LIM) {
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
/* porão, bichos da fazenda e carinho, com a caixinha vazia. O sorteio do que está embaixo é o do jogo (quintal-porao-visitas.js) */
{
  const strHash = s => {
      let h = 2166136261;
      for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return h >>> 0;
    },
    CH = { id: 'c1' },
    porRng = (p, x, y) => {
      const s = Math.sin(x * 91.7 + y * 47.3 + p.n * 311.1 + (strHash(CH.id) % 977)) * 43758.5453;
      return s - Math.floor(s);
    },
    porTem = (p, x, y) => {
      const e = [3 + Math.floor(porRng(p, 501, 7) * 17), 12 + Math.floor(porRng(p, 77, 503) * 3)];
      if (x === e[0] && y === e[1]) return 'escada';
      const r = porRng(p, x, y);
      return r < 0.06
        ? 'bau'
        : r < 0.09
          ? 'sala'
          : r < 0.102 && y > 6
            ? 'chefe'
            : r < 0.25
              ? 'minerio'
              : r < 0.5
                ? 'ouro'
                : '';
    },
    dia = Math.floor((T0 - 3 * 36e5) / 864e5);
  for (const L of [5, 300, 6000]) {
    let ant = heroi(L, T0),
      certo = 1,
      tot = 0;
    ant.house.por = { n: 1, a: ['11,2', '11,3', '10,3', '12,3'], b: [], d: dia, q: 30 };
    ant.farmA = [
      { t: 'porco', last: T0 - 300 * 60e3 },
      { t: 'galinha', last: T0 - 60 * 60e3 },
    ];
    ant.bichos = { d: diaTxt(T0), n: 0, c: {} };
    const b = { ...caixa(T0), lw: L };
    let t = T0;
    for (let i = 0; i < 30; i++) {
      const c = structuredClone(ant),
        p = c.house.por,
        [x, y] = [3 + (i % 17), 4 + ((i / 17) | 0)],
        q = porTem(p, x, y),
        v = { ouro: 1, bau: 14, sala: 5, chefe: 40 }[q] || 0;
      p.q--;
      if (!p.a.includes(x + ',' + y)) p.a.push(x + ',' + y);
      if (q === 'bau') p.b.push(x + ',' + y);
      c.gold += (60 + L * 6) * v;
      if (i === 3) {
        c.mats.trufa = 3;
        c.farmA[0].last = t;
      }
      if (i === 4) {
        c.mats.ovo = 6;
        c.farmA[1].last = t;
      }
      if (i > 5 && i < 11) {
        c.gold += 60 + L * 12;
        c.bichos.n++;
      }
      const alvo = [c.gold, c.mats.trufa, c.mats.ovo].join();
      tot = c.gold;
      confere(c, ant, b, (t += 3000), o);
      if ([c.gold, c.mats.trufa, c.mats.ovo].join() !== alvo) certo = 0;
      ant = c;
    }
    ok(certo, `nível ${L}: porão inteiro, bichos e carinho entram sem folga nenhuma (${Math.round(tot)})`);
  }
}
/* anti-cheat: prova fraca repetida não pune; três tipos, ou prova forte, sim; e tudo cai com o tempo */
{
  const junta = (L, cada = 700e3) => {
    let D = {},
      t = T0,
      ts = T0;
    for (const k of L) {
      const N = soma(D, k, 'x', t, ts);
      if (N) {
        D = N;
        ts = t;
      }
      t += cada;
    }
    return [D, ts];
  };
  ok(julga(junta(Array(500).fill('ouro'))[0]) < 2, 'o mesmo engano repetido 500 vezes não restringe');
  ok(julga(junta([...Array(40).fill('ouro'), ...Array(40).fill('nivel')])[0]) < 2, 'dois tipos fracos não restringem');
  const [D, ts] = junta(['ouro', 'nivel', 'item'].flatMap(k => Array(8).fill(k)));
  ok(julga(D) === 2, 'três tipos fracos, várias vezes cada, restringem');
  ok(julga(junta(['isca', 'isca'], 61e3)[0]) === 2, 'mexer nas iscas duas vezes restringe');
  ok(julga(junta(['isca'])[0]) === 1, 'uma vez só fica em observação');
  const N = soma(D, 'andar', 'x', ts + 12 * 864e5, ts);
  ok(julga(N, true) === 0, 'doze dias depois os pontos caíram');
}
{
  /* v196: fragmento que não saiu de item nenhum custa o preço da loja */
  const t = Date.now(),
    pf = L => 189 + 2.52 * L,
    selo = c => ({
      cobra: true,
      chegou: true,
      rg: 0,
      rv: 0,
      sl: 0,
      lp: {},
      livre: new Set(),
      ok: new Set([...c.inv]),
      velho: new Set(),
      pets: new Map(),
      eram: new Set(),
    }),
    it = (uid, r) => ({
      uid,
      slot: 'arma',
      cls: 'mago',
      r,
      ilvl: 6000,
      main: {},
      aff: [],
      ref: 0,
      sock: [],
      name: 'x',
    }),
    com = (fragmento, gold, inv = []) => ({ ...heroi(6000, t), gold, mats: { fragmento }, inv }),
    roda = (ant, c, cl, b = caixa(t)) => (
      confere(c, ant, { ...b, cl: ['e', 0, 0, 0, 0], rg: 0, rv: 0 }, t, {
        ...o,
        cl: ['e', 0, cl * 30, 0, cl],
        selo: selo(c),
        precoFrag: pf,
      }),
      c
    ),
    a = roda(com(0, 5e7), com(3000, 5e7), 0);
  ok(a.gold < 5e7 - 2e7, `3.000 fragmentos do nada custam o preço da loja (pagou ${Math.round(5e7 - a.gold)})`);
  const b = roda(com(0, 5e7), com(3000, 5e7), 3000);
  ok(b.gold === 5e7 && b.mats.fragmento === 3000, 'dos itens que caíram: de graça');
  const q = roda(com(0, 5e7), com(3000, 5e7 - 3000 * pf(6000)), 0);
  ok(q.mats.fragmento === 3000 && Math.abs(q.gold - (5e7 - 3000 * pf(6000))) < 2, 'quem comprou não paga de novo');
  const d = roda(
    com(
      0,
      5e7,
      Array.from({ length: 60 }, (_, i) => it(i + 1, 4)),
    ),
    com(960, 5e7),
    0,
  );
  ok(d.gold === 5e7 && d.mats.fragmento === 960, '60 Lendários da mochila desmontados: de graça');
}
{
  /* v195: evoluir o pet (nível 1.000) e trocar de lado custam o preço do jogo */
  const t = Date.now(),
    com = (lado, gold, mats) => ({
      ...heroi(6000, t),
      gold,
      mats: { ...mats },
      pets: { owned: { lobo: { lvl: 1000, eq: {}, ...(lado ? { lado } : {}) } }, active: null, itens: [] },
    }),
    L = Object.keys(PET_LADO),
    roda = (ant, c) => (confere(c, ant, caixa(t), t, o), c),
    M = { cristal: 500, adamantita: 500 },
    d1 = roda(com(null, 3e7, M), com(L[0], 3e7, M));
  ok(!d1.pets.owned.lobo.lado && d1.gold >= 3e7 - 1, 'pet evoluído sem pagar volta, e o ouro fica');
  const d2 = roda(com(null, 3e7, M), com(L[0], 5e6, { cristal: 400, adamantita: 440 }));
  ok(d2.pets.owned.lobo.lado === L[0] && d2.gold === 5e6, 'quem pagou fica com a evolução');
  const d3 = roda(com(L[0], 3e7, M), com(L[1], 3e7, M));
  ok(d3.pets.owned.lobo.lado === L[0], 'trocar de lado sem pagar volta ao de antes');
}
{
  /* v196: o andar da Torre só sobe com os monstros que o servidor viu cair */
  const sobe = (min, andares, mobs) => {
    let ant = { ...heroi(6000, T0), torre: { f: 0, loja: {} } },
      n = 0;
    const b = { ...caixa(T0), wd: undefined };
    for (let i = 1; i <= min; i++) {
      const c = structuredClone(ant);
      c.torre.f += andares;
      for (let k = 0; k < andares; k++) n += mobs((ant.torre.f || 0) + k + 1);
      confere(c, ant, b, T0 + i * 60e3, { ...o, cl: ['a', 0, 0, 0, 0, n] });
      ant = c;
    }
    return ant.torre.f;
  };
  const nada = sobe(1440, 50, () => 0);
  ok(nada <= 21, `Torre: escrever o andar o dia inteiro sem entrar nela dá ${nada} andares`);
  const certo = sobe(200, 2, f => (f % 10 ? 50 : 1));
  ok(certo === 400, `Torre: quem subiu de verdade fica com tudo (${certo} de 400)`);
  const chefes = sobe(9, 1, () => 1);
  ok(chefes === 9, `Torre: nove andares sem internet ficam (${chefes})`);
}
if (mal) process.exit(1);
