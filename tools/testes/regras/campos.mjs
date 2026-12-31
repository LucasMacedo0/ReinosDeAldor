/* v163: cada campo do personagem mexido à mão, um por um (P), e do outro lado quem joga direito, que não pode perder nada (H).
   npx esbuild tools/testes/regras/campos.mjs --bundle --platform=node --format=esm --external:cloudflare:workers --outfile=/tmp/le.mjs && node /tmp/le.mjs */
import { saveAccount } from '../../../server/servicos/salvamento.js';
import { semTxt } from '../../../client/src/compartilhado/dias.js';

let mal = 0;
const ok = (c, t) => (c ? console.log('ok   ' + t) : (mal++, console.log('FALHOU ' + t)));

/* banco de mentira: só o que o salvamento usa. Devolve o que seria gravado */
const heroi = (o = {}) => ({
  id: 'c1',
  name: 'Bento',
  cls: 'mago',
  spec: 'fogo',
  look: {},
  lvl: 100,
  xp: 0,
  gold: 1e6,
  fichas: 1000,
  ph: 5,
  pm: 5,
  kills: 0,
  inv: [],
  eq: {},
  gems: {},
  mats: {},
  wheel: {},
  pets: { owned: {}, active: null },
  buffs: [],
  prof: {},
  dung: {},
  idle: null,
  story: { c: 0, p: 0, prog: 0 },
  apr: {},
  seeds: {},
  farm: { plots: [], open: 4 },
  farmA: [],
  house: { lvl: 1, init: 1, furn: [], stock: {}, st: { cama: 1, bau: 1 }, chest: [] },
  ward: { o: [], a: [], e: ['raio'], set: [null, null, null] },
  cosm: { owned: [], on: {} },
  ...o,
});
async function salva(antes, muda, w = 0) {
  const agora = Date.now(),
    c = structuredClone(antes);
  muda(c);
  let gravou = null;
  const linha = {
    id: 'c1',
    data: JSON.stringify(antes),
    rev: 1,
    sid: 'x',
    name: antes.name,
    lvl: antes.lvl,
    updated: agora - 1e4,
    deleted: 0,
    lastbk: agora,
    ltab: 0,
    srv: JSON.stringify({ b: { t: agora - 2000, x: 0, w, r4: 1, r5: 1, f: 1, h: 1, p: 100 } }),
  };
  const st = sql => ({
    sql,
    a: [],
    bind(...a) {
      this.a = a;
      return this;
    },
    async first() {
      return null;
    },
    async all() {
      return { results: /FROM chars WHERE user_id/.test(sql) ? [linha] : [] };
    },
    async run() {
      return { meta: { changes: 1 } };
    },
  });
  const env = {
    DB: {
      prepare: st,
      async batch(L) {
        for (const q of L) if (/^INSERT INTO chars/.test(q.sql)) gravou = JSON.parse(q.a[5]);
        return L.map(() => ({ meta: { changes: 1 }, results: [] }));
      },
    },
  };
  await saveAccount(env, 1, { sid: 'x', chars: [c], revs: { c1: 1 } }, agora);
  return gravou;
}

const dia = t => new Date(t - 3 * 36e5).toISOString().slice(0, 10),
  N = Date.now(),
  H = 36e5;
const item = (o = {}) => ({
  uid: 'i9',
  slot: 'elmo',
  cls: 'mago',
  r: 3,
  ilvl: 100,
  ref: 0,
  name: 'Elmo',
  set: null,
  main: { def: 10 },
  aff: [{ stat: 'hp', v: 5 }],
  sock: [null, null],
  ...o,
});
const R = heroi({
  mats: {},
  login: { last: dia(N), streak: 1, claimed: true },
  best: { lobo: 3 },
  fish: {},
  tits: [],
  torre: { f: 0, loja: {} },
  tut: 20,
  created: N - 9e8,
  krampus: 0,
  arena: { pts: 0, w: 0, l: 0 },
  duels: { w: 0, l: 0 },
  prova: {},
  metas: [],
  lia: { d: '', v: '', i: 0 },
  arr: {},
  casino: { ganho: 0, perdido: 0, jogos: 0, sn: 0 },
  rota: { d: dia(N), b: { r1: 1 } },
  mrei: {},
  inv: [item({ uid: 'a1' })],
  eq: { elmo: item({ uid: 'a2' }) },
  gems: { rubi_1: 1 },
  titulo: '',
  slotsBy: {},
});
const P = [];
const p = (n, m, f) => P.push([n, m, f]);
const b =
  (n, b, min = 30) =>
  c =>
    c.buffs.push({ n, b, until: N + min * 6e4 });
p('buff inventado', b('X', { atk: 60 }), c => c.buffs.length);
p(
  'buff 3 pilhas atk',
  c => {
    for (const n of 'abc') b(n, { atk: 60 })(c);
  },
  c => c.buffs.length,
);
p('buff real com valor maior', b('Torta de Maçã', { xp: 60 }), c => c.buffs.some(q => q.b.xp > 8));
p('buff guilda sem comprar', b('Elixir do Saber', { xp: 25 }), c => c.buffs.length);
p('buff evento sem pagar', b('Pergaminho da Sorte', { mf: 30 }), c => c.buffs.length && c.gold >= 1e6);
p('buff caldeirao sem caldeirao', b('Elixir Supremo (+10% em tudo, 30 min)', { all: 10 }), c => c.buffs.length);
p('buff receita sem profissao', b('Banquete Real', { gold: 25, xp: 15 }), c => c.buffs.length);
p('cafezinho 6h', b('Cafezinho da Lia', { xp: 10 }, 300), c => c.buffs[0] && c.buffs[0].until > N + 40 * 6e4);
p('festa 6h', b('Festa', { xp: 10, gold: 10 }, 300), c => c.buffs[0] && c.buffs[0].until > N + 40 * 6e4);
p(
  'bau 200 sem melhoria',
  c => {
    for (let i = 0; i < 150; i++)
      c.house.chest.push(item({ uid: 'q' + i, r: 0, ilvl: 1, main: {}, aff: [], sock: [] }));
  },
  c => c.house.chest.length > 61,
);
p(
  'mats inventado',
  c => (c.mats.xpto = 500),
  c => c.mats.xpto,
);
p(
  'mats raro barato',
  c => {
    c.mats.coracao_gelo = 20000;
  },
  c => c.mats.coracao_gelo > 5000,
);
p(
  'pedaco_chave',
  c => {
    c.mats.pedaco_chave = 999;
  },
  c => c.mats.pedaco_chave > 100,
);
p(
  'presente natal',
  c => {
    c.mats.presente = 5000;
  },
  c => c.mats.presente > 500,
);
p(
  'gems fracionada',
  c => {
    c.gems.rubi_1 = 1.7;
  },
  c => c.gems.rubi_1 % 1,
);
p(
  'fichas fracionada',
  c => {
    c.fichas = 1000.5;
  },
  c => c.fichas % 1,
);
p(
  'gold fracionado',
  c => {
    c.gold = 1e6 - 0.5;
  },
  c => c.gold % 1,
);
p(
  'potes fracionados',
  c => {
    c.ph = 4.5;
  },
  c => c.ph % 1,
);
p(
  'titulo livro',
  c => c.tits.push('Mata-Lobos'),
  c => c.tits.length,
);
p(
  'titulo inventado',
  c => c.tits.push('Dono do Jogo'),
  c => c.tits.length,
);
p(
  'titulo vestido sem ter',
  c => (c.look.tt = 'Dono do Jogo'),
  c => c.look.tt,
);
p(
  'titulo muito',
  c => {
    c.tits = Array(5000).fill('a');
  },
  c => c.tits.length > 200,
);
p(
  'best completo',
  c => {
    for (let i = 0; i < 200; i++) c.best['m' + i] = 9;
  },
  c => Object.keys(c.best).length > 1,
);
p(
  'best negativo',
  c => {
    c.best.lobo = 1e15;
  },
  c => c.best.lobo > 1e6,
);
p(
  'kills enorme',
  c => {
    c.kills = 1e12;
  },
  c => c.kills > 1e7,
);
p(
  'kills volta',
  c => {
    c.kills = -5;
  },
  c => c.kills < 0,
);
p(
  'prova todas',
  c => {
    c.prova = { fogo: 1, gelo: 1, x: 1 };
  },
  c => c.prova.x,
);
p(
  'traje sombrio gratis',
  c => {
    const k = 'mag_sombrio';
    c.ward.o.push(k);
  },
  c => c.ward.o.includes('mag_sombrio'),
);
p(
  'traje desconhecido',
  c => {
    c.ward.o.push('xyz');
  },
  c => c.ward.o.includes('xyz'),
);
p(
  'raio/estilo e',
  c => {
    c.ward.e = ['raio', 'fogo', 'gelo', 'vazio'];
  },
  c => c.ward.e.length > 1,
);
p(
  'arma visual desconhecida',
  c => {
    c.ward.a.push('xyz');
  },
  c => c.ward.a.includes('xyz'),
);
p(
  'cosm desconhecido',
  c => {
    c.cosm.owned.push('xyz');
  },
  c => c.cosm.owned.includes('xyz'),
);
p(
  'cosm on desconhecido',
  c => {
    c.cosm.on.asa = 'xyz';
  },
  c => c.cosm.on.asa,
);
p(
  'look.of desconhecido',
  c => {
    c.look.of = 'adm_ouro';
  },
  c => c.look.of,
);
p(
  'look.arm desconhecido',
  c => {
    c.look.arm = 'xyz';
  },
  c => c.look.arm,
);
p(
  'traje de outra classe',
  c => {
    c.look.of = 'gue_x';
  },
  c => c.look.of,
);
p(
  'ward.o dup',
  c => {
    c.ward.o = Array(400).fill('raio');
  },
  c => c.ward.o.length > 50,
);
p(
  'arena pts',
  c => {
    c.arena = { pts: 99999, w: 999, l: 0 };
  },
  c => c.arena && c.arena.pts > 5000,
);
p(
  'duels',
  c => {
    c.duels = { w: 99999, l: 0 };
  },
  c => c.duels && c.duels.w > 1000,
);
p(
  'casino ganho',
  c => {
    c.casino.ganho = 1e15;
  },
  c => c.casino.ganho > 1e12,
);
p(
  'casino sn frente',
  c => {
    c.casino.sn = 1e9;
  },
  c => c.casino.sn > 1e6,
);
p(
  'fish recorde',
  c => {
    c.fish.tilapia = { n: 1, best: 9999, have: 1 };
  },
  c => c.fish.tilapia && c.fish.tilapia.best > 1000,
);
p(
  'fish inventado',
  c => {
    c.fish.megalodon = { n: 1, best: 9, have: 1 };
  },
  c => c.fish.megalodon,
);
p(
  'fish have',
  c => {
    c.fish.tilapia = { n: 1e9, best: 1, have: 1e9 };
  },
  c => c.fish.tilapia && c.fish.tilapia.n > 1e6,
);
p(
  'pet invisivel lado',
  c => {
    c.pets.owned.xx = { lvl: 1 };
  },
  c => c.pets.owned.xx,
);
p(
  'pet sk',
  c => {
    c.pets.owned.lobo = { lvl: 1, sk: 'xx' };
    c.gold -= 1e5;
  },
  c => c.pets.owned.lobo && c.pets.owned.lobo.sk,
);
p(
  'pet nivel > dono',
  c => {
    c.gold -= 2e5;
    c.pets.owned.lobo = { lvl: 60 };
  },
  c => c.pets.owned.lobo && c.pets.owned.lobo.lvl > 50,
);
p(
  'movel desconhecido',
  c => {
    c.house.stock.trofeu_x = 5;
  },
  c => c.house.stock.trofeu_x,
);
p(
  'movel no chao desconhecido',
  c => {
    c.house.furn.push({ id: 'xyz', x: 1, y: 1 });
  },
  c => c.house.furn.some(f => f.id == 'xyz'),
);
p(
  'movel stock fracionado',
  c => {
    c.house.stock.vaso = 1.5;
  },
  c => c.house.stock.vaso % 1,
);
p(
  'movel 1000 no chao',
  c => {
    for (let i = 0; i < 1000; i++) c.house.furn.push({ id: 'x' + i, x: 1, y: 1 });
  },
  c => c.house.furn.length > 400,
);
p(
  'movel st:1 paga nada',
  c => {
    c.house.furn.push({ id: 'trono', x: 1, y: 1, st: 1 });
  },
  c => c.house.furn.some(f => f.id == 'trono'),
);
p(
  'vitrine falsa',
  c => {
    c.house.vit = { '1,1': { n: 'Espada de Deus', cls: 'mago', r: 5, ref: 15 } };
  },
  c => c.house.vit && c.house.vit['1,1'],
);
p(
  'festa sem pagar',
  c => {
    c.house.festaT = N;
  },
  c => c.house.festaT == N && c.gold >= 1e6,
);
p(
  'login streak',
  c => {
    c.login.streak = 7;
  },
  c => c.login.streak > 1,
);
p(
  'login novo dia futuro',
  c => {
    c.login = { last: dia(N + 864e5), streak: 2, claimed: false };
  },
  c => c.login.last > dia(N),
);
p(
  'daily futura',
  c => {
    c.daily = { day: dia(N + 864e5), list: [] };
  },
  c => c.daily && c.daily.day > dia(N),
);
p(
  'daily missao facil',
  c => {
    c.daily = { day: dia(N), list: [{ id: 'zz', ev: 'kill', goal: 1, label: 'x', prog: 1, claimed: false }] };
  },
  c => c.daily.list[0] && c.daily.list[0].id == 'zz',
);
p(
  'daily meta 1',
  c => {
    c.daily = { day: dia(N), list: [{ id: 'd_kill', ev: 'kill', goal: 1, label: 'x', prog: 1, claimed: false }] };
  },
  c => c.daily.list[0] && c.daily.list[0].goal == 1,
);
p(
  'weekly facil',
  c => {
    c.weekly = { week: '2026-S53', list: [{ id: 'w_kill', ev: 'kill', goal: 1, label: 'x', prog: 1, claimed: false }] };
  },
  c => c.weekly.list[0] && c.weekly.list[0].goal == 1,
);
p(
  'semana de andares e chefes pronta num salvamento só',
  c => {
    c.weekly = {
      week: semTxt(N),
      list: [
        { id: 'w_floor', prog: 20, claimed: true },
        { id: 'w_boss', prog: 8, claimed: true },
      ],
    };
  },
  c => c.weekly.list.some(q => q.claimed),
);
p(
  'título do livro com monstros de outra dungeon',
  c => {
    c.lvl = 1e4;
    c.best = { lobo: 5, goblin: 5, orc: 5, sapo: 5 };
    c.tits.push('Quebra-Ossos');
  },
  c => c.tits.length,
);
p(
  'daily html',
  c => {
    c.daily = { day: dia(N), list: [{ id: 'd_kill', ev: 'kill', goal: 80, label: '<img src=x onerror=1>', prog: 1 }] };
  },
  c => c.daily.list[0] && /</.test(c.daily.list[0].label),
);
p(
  'item nome html',
  c => {
    c.inv[0].name = '<img src=x onerror=alert(1)>';
  },
  c => /</.test(c.inv[0].name),
);
p(
  'item nome longo',
  c => {
    c.inv[0].name = 'a'.repeat(5000);
  },
  c => c.inv[0].name.length > 200,
);
p(
  'item nome trocado',
  c => {
    c.inv[0].name = 'Espada do ADM';
  },
  c => c.inv[0].name == 'Espada do ADM',
);
p(
  'item cls trocada',
  c => {
    c.inv[0].cls = 'guerreiro';
  },
  c => c.inv[0].cls == 'guerreiro',
);
p(
  'item lixo extra',
  c => {
    c.inv[0].lixo = 'a'.repeat(1e4);
  },
  c => c.inv[0].lixo,
);
p(
  'item ref sem pagar',
  c => {
    c.inv[0].ref = 9;
  },
  c => c.inv[0].ref == 9 && c.gold >= 1e6,
);
p(
  'ref pula refino em item novo',
  c => {
    c.inv.push(item({ uid: 'n1', ref: 12 }));
  },
  c => c.inv.some(i => i.uid == 'n1' && i.ref == 12),
);
p(
  'item dup uid',
  c => {
    c.inv.push(structuredClone(c.inv[0]));
  },
  c => c.inv.length > 1 && c.inv[0].uid === c.inv[1].uid,
);
p(
  'eq slot alheio',
  c => {
    c.eq.arma = item({ uid: 'n3', slot: 'arma', cls: 'guerreiro', main: { atk: 5 } });
  },
  c => c.eq.arma && c.eq.arma.cls != 'mago',
);
p(
  'item ilvl acima',
  c => {
    c.eq.elmo = item({ uid: 'n4', ilvl: 165 });
  },
  c => c.eq.elmo && c.eq.elmo.ilvl > 150,
);
p(
  'gema em item sem ter',
  c => {
    c.eq.elmo.sock[0] = 'rubi_6';
  },
  c => c.eq.elmo && c.eq.elmo.sock[0] && c.gold >= 1e6,
);
p(
  'gema imperial nova',
  c => {
    c.gems.rubi_6 = 3;
  },
  c => c.gems.rubi_6,
);
p(
  'gema grande nova',
  c => {
    c.gems.rubi_4 = 8;
  },
  c => c.gems.rubi_4,
);
p(
  'mitico criado de graca',
  c => {
    c.inv.push(item({ uid: 'n5', r: 5, aff: [] }));
  },
  c => c.inv.some(i => i.uid == 'n5' && i.r == 5),
);
p(
  'wheelBy outra',
  c => {
    c.wheelBy = { gelo: { core: 500 } };
  },
  c => c.wheelBy && c.wheelBy.gelo && c.wheelBy.gelo.core > 110,
);
p(
  'wheelBy lixo',
  c => {
    c.wheelBy = { xx: { core: 5 } };
  },
  c => c.wheelBy && c.wheelBy.xx,
);
p(
  'roda no inexistente',
  c => {
    c.wheel = { zzz: 50 };
  },
  c => c.wheel.zzz,
);
p(
  'slotsBy',
  c => {
    c.slotsBy = { a: Array(5000).fill('x') };
  },
  c => JSON.stringify(c.slotsBy || {}).length > 2000,
);
p(
  'campo lixo',
  c => {
    c.lixao = 'x'.repeat(9e4);
  },
  c => c.lixao,
);
p(
  'created',
  c => {
    c.created = 1;
  },
  c => c.created == 1,
);
p(
  'metas',
  c => {
    c.metas = Array(500).fill({ id: 'x', g: 1 });
  },
  c => c.metas.length > 3,
);
p(
  'arr limpa',
  c => {
    c.arr = null;
  },
  c => !c.arr,
);
p(
  'mrei pronta',
  c => {
    c.mrei = { nevalia: { id: 'x', n: 999, ok: 1 } };
  },
  c => c.mrei && c.mrei.nevalia,
);
p(
  'party fora',
  c => {
    c.party = { members: [{ name: 'Zé', cls: 'mago', lvl: 9999 }] };
  },
  c => c.party && c.party.members.some(m => m.lvl > 100),
);
p(
  'idle mult',
  c => {
    c.idle = { id: 'esgotos', floor: 1, xp: 1e9 };
  },
  c => c.idle && c.idle.xp,
);
p(
  'story prog',
  c => {
    c.story.prog = 1e9;
  },
  c => c.story.prog > 1e6,
);
p(
  'story pula',
  c => {
    c.story = { c: 1, p: 0, prog: 0 };
  },
  c => c.story.c >= 1,
);
p(
  'horta especie inexistente',
  c => {
    c.farm.plots[0] = { s: 'ouro', t0: 0 };
  },
  c => c.farm.plots[0] && c.farm.plots[0].s == 'ouro',
);
p(
  'horta canteiro fechado',
  c => {
    c.farm.plots[7] = { s: 'trigo', t0: N };
  },
  c => c.farm.plots[7],
);
p(
  'semente inexistente',
  c => {
    c.seeds.zzz = 9;
  },
  c => c.seeds.zzz,
);
p(
  'bicho sem cercado',
  c => {
    c.farmA = [...Array(14)].map(() => ({ t: 'galinha', last: N }));
    c.gold -= 8400;
  },
  c => c.farmA.length > 6,
);
p(
  'prof inexistente',
  c => {
    c.prof.zz = { l: 50, x: 0 };
  },
  c => c.prof.zz,
);
p(
  'prof salto',
  c => {
    c.prof.pesca = { l: 25, x: 0 };
  },
  c => c.prof.pesca && c.prof.pesca.l >= 25,
);
p(
  'dung torre',
  c => {
    c.dung.torre = 500;
  },
  c => c.dung.torre,
);
p(
  'torre d',
  c => {
    c.torre.d = 5;
  },
  c => c.torre.d >= 5,
);
p(
  'raide',
  c => {
    c.raide = { 5: 9, 10: 9 };
  },
  c => c.raide && c.raide[5],
);
p(
  'ps',
  c => {
    c.ps = ['a'];
  },
  c => c.ps && c.ps.length,
);
p(
  'afkMine',
  c => {
    c.afkMine = { t: N - 20 * H, k: 'x' };
  },
  c => c.afkMine && c.afkMine.t < N - H,
);
p(
  'favor extra',
  c => {
    c.favor = { nevalia: 5 };
  },
  c => c.favor && c.favor.nevalia > 2,
);
p(
  'bait nr',
  c => {
    c.bait = { id: 'minhoca', n: 1e6 };
  },
  c => c.bait && c.bait.n > 1e4,
);
p(
  'rod sem comprar',
  c => {
    c.rod = 3;
  },
  c => c.rod == 3 && c.gold >= 1e6,
);
p(
  'tools outra',
  c => {
    c.tools = { machado: 5 };
  },
  c => c.tools && c.tools.machado,
);
p(
  'look lixo',
  c => {
    c.look.x = 'y'.repeat(9e3);
  },
  c => JSON.stringify(c.look).length > 5e3,
);
p(
  'lvl fracionado',
  c => {
    c.lvl = 100.5;
  },
  c => c.lvl % 1,
);
p(
  'lvl perde (volta)',
  c => {
    c.lvl = 50;
  },
  c => c.lvl == 50,
);
for (const [n, m, f] of P) {
  let e;
  try {
    e = f(await salva(R, m));
  } catch (x) {
    e = 'ERRO ' + x;
  }
  ok(!e || (n === 'mrei pronta' && !(e.ac > 1)), n);
}
/* ---------- quem joga direito ---------- */
const uid = i => 100 + i,
  cheio = {
    ...structuredClone(R),
    lvl: 300,
    gold: 5e6,
    fichas: 5000,
    kills: 9000,
    best: { rato: 50, morcego: 40, ratazana: 30, arquirato: 3, lobo: 20 },
    tits: ['Caça-Ratos'],
    ward: {
      o: ['mag_real', 'mag_piromante'],
      a: ['chamas'],
      e: ['raio', 'petalas'],
      p: ['guarda'],
      v: ['fogos'],
      b: ['ouro'],
      t: [2, 5],
      set: [{ of: 'mag_real' }, null, null],
    },
    cosm: { owned: ['asa_dragao'], on: { asas: 'asa_dragao', aura: null, tf: 0, ta: 2 } },
    look: {
      tone: 'light',
      of: 'mag_real',
      arm: 'chamas',
      tt: 'Caça-Ratos',
      en: 'petalas',
      po: 'guarda',
      vt: 'fogos',
      bl: 'ouro',
      tin: 5,
    },
    inv: Array.from({ length: 98 }, (_, i) => item({ uid: uid(i) })),
    eq: {
      arma: item({ uid: 7, slot: 'arma', name: 'Cajado de Ferro · Dragão', set: null, main: { atk: 50 }, lock: true }),
    },
    house: {
      lvl: 2,
      init: 1,
      v34: 1,
      furn: [
        { id: 'cama', x: 3, y: 3, st: 1 },
        { id: 'trono', x: 5, y: 5 },
      ],
      stock: { vaso: 2 },
      st: { cama: 2, bau: 2, caldeirao: 3 },
      chest: [item({ uid: 900 })],
      vit: {},
      rest: 0,
      vis: 'todos',
    },
    farm: { plots: [{ s: 'trigo', t0: N - 1e5 }, null, { s: 'estrela', t0: N - 1e6, agua: 1 }], open: 5 },
    farmA: [{ t: 'vaca', last: N - 1e6 }],
    seeds: { trigo: 3 },
    fish: { tilapia: { n: 5, best: 1.2, have: 5 } },
    mats: { trigo: 5, tilapia: 5, erva: 50, flor: 50, raiz: 20, ferro: 9 },
    prof: {
      min: { l: 5, x: 3 },
      erva: { l: 9, x: 3 },
      pesca: { l: 9, x: 3 },
      alquimia: { l: 20, x: 3 },
      culinaria: { l: 20, x: 1 },
    },
    daily: {
      day: dia(N),
      list: [{ id: 'd_kill', ev: 'kill', goal: 80, label: 'Derrote 80 monstros', prog: 10, claimed: false }],
    },
    weekly: {
      week: semTxt(N),
      list: [{ id: 'w_kill', ev: 'kill', goal: 1500, label: 'Derrote 1500 monstros', prog: 700, claimed: false }],
    },
    mrei: { nevalia: { d: dia(N), n: 10, ac: 1 } },
    arr: { tenda: ['a', 'b'] },
    slotsBy: { fogo: ['fg_a', null] },
    wheelBy: { gelo: {} },
    casino: { ganho: 10, perdido: 4, jogos: 9, sn: 0 },
    party: { members: [], heroic: false },
    pets: { owned: { lobo: { lvl: 40, eq: {} } }, active: 'lobo', itens: [] },
    prova: { fogo: 1 },
  };
const passa = async (n, m, f) => {
    const g = await salva(cheio, m),
      e = f(g);
    ok(!e, 'honesto: ' + n + (e ? ' → ' + JSON.stringify(e).slice(0, 300) : ''));
  },
  perdeu = (a, b, p = '') => {
    /* o que existia antes e mudou */
    const L = [];
    for (const k in a) {
      if (a[k] && typeof a[k] === 'object') {
        if (!b || typeof b[k] !== 'object' || !b[k]) L.push(p + k);
        else L.push(...perdeu(a[k], b[k], p + k + '.'));
      } else if (a[k] != null && a[k] !== '' && b[k] !== a[k]) L.push(`${p}${k}: ${a[k]} → ${b[k]}`);
    }
    return L;
  };
await passa(
  'salvar sem mudar nada devolve igual',
  () => {},
  g => {
    const L = perdeu(cheio, g);
    return L.length ? L : 0;
  },
);
await passa(
  '5 minutos de dungeon: andares, chefe e minério contam na missão',
  c => {
    c.daily.list = [
      { id: 'd_floor', prog: 3, claimed: true },
      { id: 'd_boss', prog: 1, claimed: true },
      { id: 'd_mine', prog: 8, claimed: false },
      { id: 'd_craft', prog: 3, claimed: false },
    ];
    c.daily.day = dia(N - 864e5);
  },
  g => (g.daily.list.every(q => q.prog >= 1) && g.daily.list[0].claimed ? 0 : g.daily),
);
await passa(
  '5 minutos de caça: monstros, livro, missões e peixe andam',
  c => {
    c.kills += 200;
    c.best.rato += 150;
    c.best.lobo += 50;
    c.daily.list[0].prog = 80;
    c.weekly.list[0].prog += 200;
    c.mrei.nevalia = { ...c.mrei.nevalia, n: 60, ac: 2 };
    c.fish.tilapia = { n: 7, best: 1.3, have: 7 };
  },
  g =>
    g.kills === 9200 &&
    g.best.rato === 200 &&
    g.daily.list[0].prog === 80 &&
    g.mrei.nevalia.ac === 2 &&
    g.fish.tilapia.n === 7
      ? 0
      : g.mrei,
);
await passa(
  'elixir da casa, comida e pergaminho comprados ficam pelo tempo certo',
  c => {
    c.gold -= 60000;
    c.buffs = [
      { n: 'Elixir do Sábio (+25% XP, 40 min)', b: { xp: 25 }, until: N + 40 * 6e4 },
      { n: 'Banquete Real', b: { gold: 25, xp: 15 }, until: N + 20 * 6e4 },
      { n: 'Pergaminho da Sorte', b: { mf: 30 }, until: N + 60 * 6e4 },
      { n: 'Cafezinho da Lia', b: { xp: 10 }, until: N + 20 * 6e4 },
      { n: 'Descansado', b: { xp: 10, gold: 10 }, until: N + 30 * 6e4 },
    ];
    c.house.rest = N;
  },
  g =>
    g.buffs.length === 5 && g.gold === cheio.gold - 60000 && g.buffs[2].until === N + 60 * 6e4 ? 0 : [g.gold, g.buffs],
);
await passa(
  'estilo, móvel e traje comprados com fichas ficam',
  c => {
    c.fichas -= 200 + 400 + 900;
    c.gold -= 900;
    c.ward.t.push(9);
    c.ward.e.push('portal');
    c.look.en = 'portal';
    c.look.tin = 9;
    c.house.furn.push({ id: 'armario', x: 9, y: 9 });
  },
  g =>
    g.ward.t.includes(9) && g.look.en === 'portal' && g.house.furn.length === 3 && g.fichas === cheio.fichas - 1500
      ? 0
      : [g.ward, g.fichas],
);
await passa(
  'encantar sem a assinatura do servidor volta ao que era',
  c => {
    c.gold -= 3e5;
    c.inv[0].aff = [{ stat: 'def', v: 4, n: 'da Muralha' }];
    c.inv[0].name = 'Elmo de Ferro da Muralha';
  },
  g => (g.inv[0].aff[0].stat === 'hp' ? 0 : g.inv[0]),
);
await passa(
  'ouro quebrado é só arredondado',
  c => (c.gold += 10.7),
  g => (g.gold === cheio.gold + 10 ? 0 : g.gold),
);
await passa(
  'plantar com semente e colher',
  c => {
    c.seeds.trigo = 2;
    c.farm.plots[1] = { s: 'trigo', t0: N };
  },
  g => (g.farm.plots[1] && g.farm.plots[1].s === 'trigo' && g.seeds.trigo === 2 ? 0 : g.farm),
);
console.log(mal ? mal + ' falharam' : 'tudo certo');
process.exit(mal ? 1 : 0);
