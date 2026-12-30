/* v159: o que tem hora marcada anda no relógio do servidor, e a temporada só conta o que o servidor viu.
   npx esbuild tools/testes/regras/prazos.mjs --bundle --platform=node --format=esm --external:cloudflare:workers --outfile=/tmp/le.mjs && node /tmp/le.mjs */
import { prazos } from '../../../server/servicos/conferencia/prazos.js';
import { confere } from '../../../server/servicos/conferencia.js';
import { MOVEL_P, RODS, torreConfere } from '../../../server/regras.js';
import { TP_RITMO, tpAvisos, tpTorre } from '../../../server/servicos/temporada.js';
import { Temporada, mensagensTemporada } from '../../../server/duraveis/world/temporada.js';
import { mensagensSorteios } from '../../../server/duraveis/world/sorteios.js';
import { SEMANAS, DIARIAS, TP_INI, tpEstado } from '../../../client/src/compartilhado/temporada-regras.js';
import { diaTxt, faltaDia, semTxt } from '../../../client/src/compartilhado/dias.js';
import { criaFreio } from '../../../server/comum/freio.js';

let mal = 0;
const ok = (c, t) => (c ? console.log('ok   ' + t) : (mal++, console.log('FALHOU ' + t)));
const H = 36e5,
  D = 24 * H,
  now = Date.UTC(2026, 11, 28, 18), // 15h em Brasília
  hoje = diaTxt(now),
  ontem = diaTxt(now - D);
const heroi = (o = {}) => ({
  id: 'c1',
  name: 'Bento',
  cls: 'mago',
  spec: 'fogo',
  look: {},
  lvl: 100,
  xp: 0,
  gold: 1e6,
  fichas: 0,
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
  story: { c: 0, p: 0, prog: 0 },
  apr: {},
  seeds: {},
  farm: { plots: [], open: 4 },
  farmA: [],
  house: { lvl: 1, init: 1, v34: 1, furn: [], stock: {}, st: { cama: 1, bau: 1 }, chest: [] },
  ...o,
});
const passa = (ant, muda, b = {}, antes = now - 10e3, t = now) => {
  const c = structuredClone(ant);
  muda(c);
  const m = prazos(c, ant, b, t, antes);
  return { c, m, b };
};

/* dia e semana */
ok(diaTxt(Date.UTC(2026, 11, 29, 2, 59)) === '2026-12-28', 'o dia vira à meia-noite de Brasília, e não na do aparelho');
ok(faltaDia(Date.UTC(2026, 11, 28, 18)) === 9 * H, 'faltam 9 horas às 15h');
ok(semTxt(Date.UTC(2027, 0, 10, 4)) !== semTxt(Date.UTC(2027, 0, 10, 2)), 'a semana vira no domingo à meia-noite');
ok(
  semTxt(Date.UTC(2027, 11, 31, 12)) === semTxt(Date.UTC(2028, 0, 1, 12)),
  'a virada do ano não renova as missões da semana',
);

/* missões do dia */
const lista = (n, day, id = 'm') => ({
  day,
  week: day,
  list: Array.from({ length: n }, (_, i) => ({ id: id + i, goal: 1, prog: 1, claimed: true })),
});
{
  const ant = heroi({ daily: { day: hoje, list: lista(4, hoje).list.map(m => ({ ...m, claimed: false })) } });
  let r = passa(ant, c => (c.daily = lista(4, hoje)));
  ok(!r.m && r.c.gold === 1e6, 'as quatro missões do dia recebidas: nada muda');
  const b = r.b,
    a2 = r.c;
  r = passa(a2, c => (c.daily = lista(4, hoje, 'z')), b);
  ok(r.m && r.c.gold === 1e6 - 4 * Math.floor(150 + 3500), 'mais quatro no mesmo dia: o ouro delas sai');
  r = passa(a2, c => (c.daily = lista(4, '2031-01-01', 'z')), b);
  ok(r.m && r.c.gold < 1e6, 'dia inventado também cai na conta de hoje');
  r = passa(a2, c => (c.daily = lista(4, diaTxt(now + D))), b, now + D - 1e4, now + D);
  ok(!r.m, 'no dia seguinte vale de novo');
  /* recebidas às 23:59 e salvas depois da meia-noite, com as novas em seguida */
  const mn = Date.UTC(2026, 11, 29, 3, 0, 10),
    b2 = {};
  r = passa(ant, c => (c.daily = lista(4, hoje)), b2, mn - 2e4, mn);
  const r2 = passa(r.c, c => (c.daily = lista(4, diaTxt(mn))), b2, mn, mn + 6e4);
  ok(!r.m && !r2.m, 'receber perto da meia-noite e de novo depois dela não perde nada');
}
{
  const s = semTxt(now),
    ant = heroi(),
    b = {};
  let r = passa(ant, c => (c.weekly = lista(3, s)), b);
  ok(!r.m, 'as três da semana recebidas');
  r = passa(r.c, c => (c.weekly = lista(3, s, 'k')), b);
  ok(r.m && r.c.gold < 1e6, 'missão da semana de novo na mesma semana: devolve');
}
{
  const b = {},
    ant = heroi({ login: { last: ontem, streak: 3, claimed: true } });
  let r = passa(ant, c => (c.login = { last: hoje, streak: 4, claimed: true }), b);
  ok(!r.m && r.c.login.streak === 4, 'prêmio de entrada: dia 4 depois do dia 3');
  r = passa(r.c, c => (c.login = { last: ontem, streak: 7, claimed: true }), b);
  ok(r.c.login.streak < 7, 'pular para o dia 7 não vale');
  r = passa(heroi({ login: { last: '2026-12-20', streak: 5, claimed: true } }), c => {
    c.login = { last: hoje, streak: 6, claimed: true };
  });
  ok(r.c.login.streak === 1, 'faltou dias: a sequência recomeça');
}

/* favor do rei */
{
  const b = {},
    ant = heroi({ favor: { aurora: 2 }, favorP: { aurora: [] } });
  let r = passa(ant, c => (c.favor = { aurora: 3, porto: 1, nevalia: 1 }), b);
  ok(!r.m && r.c.favor.porto === 1 && r.c.favor.aurora === 3, 'um favor em cada castelo no mesmo dia');
  r = passa(ant, c => (c.favor.aurora = 10), {});
  ok(r.c.favor.aurora <= 4, 'dez favores de uma vez não');
  r = passa(heroi({ favor: { aurora: 3 }, favorP: { aurora: [0] } }), c => (c.favorP.aurora = []));
  ok(r.c.favorP.aurora.includes(0), 'prêmio já recebido não volta para a prateleira');
  r = passa(heroi({ favor: { aurora: 3 } }), c => (c.favorP = { aurora: [0, 2] }));
  ok(r.c.favorP.aurora.includes(0) && !r.c.favorP.aurora.includes(2), 'prêmio de 10 favores com 3 não');
  r = passa(heroi({ favor: { aurora: 9 } }), c => delete c.favor);
  ok(r.c.favor.aurora === 9, 'apagar o favor não zera a conta');
}

/* horta e bichos */
{
  const ant = heroi({
    farm: { open: 4, plots: [{ s: 'morango', t0: now - H }] },
    farmA: [
      { t: 'vaca', last: now - 3 * H },
      { t: 'vaca', last: now - H },
    ],
  });
  let r = passa(ant, c => {
    c.farm.plots[1] = { s: 'estrela', t0: now - 5e3 };
    c.farm.plots[0].t0 += 6e5;
    c.farm.plots[0].agua = 1;
    c.farmA[0].last = now;
    c.farmA.push({ t: 'porco', last: now });
  });
  ok(!r.m, 'plantar, regar, recolher e comprar: nada muda');
  r = passa(ant, c => c.farmA.splice(0, 1));
  ok(!r.m, 'vender o bicho mais antigo não mexe no outro');
  r = passa(ant, c => (c.farm.plots[1] = { s: 'estrela', t0: now - 9 * D }));
  ok(r.c.farm.plots[1].t0 > now - 5 * 6e4, 'semente plantada agora não está madura');
  r = passa(ant, c => (c.farm.plots[0].t0 = 0));
  ok(r.c.farm.plots[0].t0 === now - H, 'adiantar o canteiro não funciona');
  r = passa(ant, c => c.farmA.forEach(a => (a.last = 0)));
  ok(
    r.c.farmA.every(a => a.last >= now - 3 * H),
    'bicho parado há anos não',
  );
  r = passa(ant, c => (c.farm.plots[0].t0 = now + 9 * H));
  ok(r.c.farm.plots[0].t0 <= now, 'relógio adiantado do aparelho não trava a horta');
}

/* cama, festa, especialização, baús da estrada */
{
  const ant = heroi({ house: { lvl: 1, init: 1, v34: 1, st: { cama: 2 }, rest: now - 2 * H, furn: [], stock: {} } }),
    deita = (c, t = now, v = 10) => {
      c.house.rest = t;
      c.buffs = [{ n: 'Descansado', b: { xp: v, gold: v }, until: t + 18e5 }];
    };
  let r = passa(ant, c => deita(c));
  ok(!r.m && r.c.buffs[0].b.xp === 10, 'descansar depois de duas horas vale');
  r = passa({ ...ant, house: { ...ant.house, rest: now - 6e5 } }, c => deita(c));
  ok(r.m && r.c.buffs[0].until < now + 25 * 6e4, 'descansar de novo em dez minutos não');
  r = passa(ant, c => deita(c, now, 60));
  ok(r.c.buffs[0].b.xp === 10, 'cama nível 2 dá 10%, não 60%');
  r = passa(heroi({ house: { ...ant.house, rest: now + 9 * H } }), c => deita(c));
  ok(r.c.house.rest === now, 'descanso marcado no futuro não segura a pessoa');
  r = passa(heroi({ house: { ...ant.house, festaT: now - H } }), c => (c.house.festaT = now));
  ok(r.c.house.festaT === now - H, 'festa sem parar não');
  r = passa(heroi({ house: { ...ant.house, festaT: now - 5 * H } }), c => (c.house.festaT = now));
  ok(r.c.house.festaT === now, 'festa depois de quatro horas vale');
}
{
  const b = {},
    ant = heroi({ wheel: { core: 3 } });
  let r = passa(ant, c => ((c.spec = 'gelo'), (c.wheel = {})), b);
  ok(r.c.spec === 'gelo', 'a primeira troca de especialização vale');
  const r2 = passa(r.c, c => (c.spec = 'fogo'), b, now, now + 5 * 6e4);
  ok(r2.c.spec === 'gelo', 'trocar de novo em cinco minutos não');
  const r3 = passa(r.c, c => (c.spec = 'fogo'), b, now, now + 31 * 6e4);
  ok(r3.c.spec === 'fogo', 'depois de meia hora, sim');
}
{
  const ant = heroi({ rota: { d: hoje, b: { r_ap0: 1 } } });
  let r = passa(ant, c => (c.rota.b = { r_ap1: 1 }));
  ok(r.c.rota.b.r_ap0 && r.c.rota.b.r_ap1, 'baú da estrada aberto hoje continua aberto');
  r = passa(ant, c => (c.rota = { d: '2099-01-01', b: {} }));
  ok(r.c.rota.d === hoje, 'dia inventado não enche os baús');
  r = passa(ant, c => (c.rota = { d: diaTxt(now + D), b: {} }), {}, now, now + D);
  ok(r.c.rota.d === diaTxt(now + D) && !r.m, 'no dia seguinte enche');
}

/* pela conferência inteira: mina, vara, isca, móvel e roda */
{
  const O = { tab: () => null, ev: {}, loc0: null, off: 0, cassino: 0, ajuda: 0, andarMax: () => 1e9 },
    roda = (ant, muda, w = 0) => {
      const c = structuredClone(ant),
        b = { t: now - 5e3, x: 0, w, r4: 1, r5: 1, f: 1, h: 1, p: 100 };
      muda(c);
      confere(c, structuredClone(ant), b, now, O);
      return c;
    },
    rico = heroi({ gold: 1e5 });
  let c = roda(rico, c => (c.dung = { minas_aldor: 10 }));
  ok(c.dung.minas_aldor <= 2, 'mina: não dá para nascer na camada 10');
  c = roda(heroi({ dung: { minas_aldor: 9 } }), c => (c.dung.minas_aldor = 10));
  ok(c.dung.minas_aldor === 10, 'mina: descer uma camada vale');
  c = roda(rico, c => (c.rod = 4));
  ok(!(c.rod === 4 && c.gold > 0), 'vara de 12 milhões de graça não');
  c = roda(heroi({ gold: 1e6 }), c => ((c.rod = 1), (c.gold -= RODS[1].preco)));
  ok(c.rod === 1 && c.gold === 1e6 - RODS[1].preco, 'vara comprada fica');
  c = roda(rico, c => (c.rod = 99));
  ok(!(c.rod > 4), 'vara que não existe sai');
  c = roda(rico, c => (c.bait = { id: 'lunar', n: 1e6 }));
  ok(!(c.bait && c.bait.n > 100), 'um milhão de iscas não');
  c = roda(rico, c => (c.house.stock = { cavaleiro: 500 }));
  ok(!(c.house.stock.cavaleiro > 60), 'quinhentas estátuas não: ' + (c.house.stock.cavaleiro || 0));
  c = roda(heroi({ gold: 1e6 }), c => ((c.house.stock = { fonte: 1 }), (c.gold -= MOVEL_P.fonte)));
  ok(c.house.stock.fonte === 1 && c.gold === 1e6 - MOVEL_P.fonte, 'móvel comprado fica');
  const semCasa = heroi({ gold: 1e5 });
  delete semCasa.house;
  c = roda(semCasa, c => {
    c.house = {
      lvl: 1,
      init: 1,
      v34: 1,
      furn: [{ id: 'lareira', x: 7, y: 2 }],
      stock: {},
      st: { cama: 1, bau: 1 },
      chest: [],
    };
  });
  ok(c.gold === 1e5 && c.house.furn.length === 1, 'a casa nova já vem mobiliada, sem cobrar');
}
/* Torre em dupla */
{
  const a = { torre: { f: 5, d: 2, loja: {} } };
  let c = { torre: { f: 5, d: 6, loja: {} } };
  torreConfere(c, a, 100, 50, false);
  ok(c.torre.d === 2, 'recorde da dupla não sobe sozinho');
  c = { torre: { f: 5, d: 3, loja: {} } };
  torreConfere(c, a, 100, 50, true);
  ok(c.torre.d === 3, 'com o parceiro junto, sobe');
}

/* temporada */
{
  const t = TP_INI + 5 * H,
    est = () => tpEstado(null, t),
    todas = (k, n) => {
      const s = est();
      s.w.n = SEMANAS.findIndex(w => w.some(m => m.k === k && !m.dif));
      const i = SEMANAS[s.w.n].findIndex(m => m.k === k && !m.dif),
        w0 = s.w.n;
      tpAvisos(
        s,
        { tf: 0 },
        Array.from({ length: n }, () => ({ k, c: '', tag: 'x' })),
        { tel: 99 },
        t,
      );
      s.w.n = w0;
      return s.w.p[i];
    };
  ok(todas('prato', 12) === 12, 'doze pratos de um clique só contam doze');
  ok(todas('pocao', 9) === 9, 'nove poções contam nove');
  ok(todas('colheita', 8) === 8, 'colher a horta inteira conta tudo');
  ok(todas('minerio', 3) === 3, 'três golpes no mesmo pacote contam três');
  {
    const s = est();
    tpAvisos(
      s,
      { tf: 0 },
      Array.from({ length: 40 }, () => ({ k: 'prato' })),
      {},
      t,
    );
    ok(s.rt.q.prato === 30, 'mais de trinta de uma vez não: ' + s.rt.q.prato);
  }
  ok(
    todas('peixe', 40) < 6 || !SEMANAS.some(w => w.some(m => m.k === 'peixe' && !m.dif && !m.c)),
    'peixe continua no ritmo',
  );
  ok(!('evento' in TP_RITMO), 'evento só o servidor conta');
  const s = est();
  s.w.n = 0;
  s.tf = 3;
  tpTorre(s, { tf: 9 });
  ok(s.tf === 9 && s.w.p[4] === 6, 'seis andares salvos de uma vez contam seis');
}
{
  const W = Object.assign(Object.create(Temporada), {
    tempo: { off: 0 },
    /* aqui o teste é de lugar e hora: os prêmios já foram pagos (o crédito é testado na bateria da API) */
    colheDe: () => ({
      tp: {
        mob: 99,
        chefe: 99,
        bau: 99,
        gruta: 99,
        acampamento: 99,
        portal: 99,
        minerio: 99,
        colheita: 99,
        peixe: 99,
        peixeraro: 99,
      },
    }),
    emDungeon: a => Array.isArray(a.rn) && !/^(arena|casa|dentro:)/.test(a.rn[0]),
    gente: [],
    all() {
      return this.gente.map(a => [{}, a]);
    },
    send(ws, o) {
      this.foi = o;
    },
  });
  const linha = { srv: '{}', tf: 0, lvl: 100, cls: 'mago' };
  let grava = null;
  W.env = {
    DB: {
      prepare: sql => ({
        bind: (...a) => ({
          first: async () => linha,
          run: async () => (
            (grava = JSON.parse(a[0])),
            (linha.srv = JSON.stringify({ tp: grava })),
            { meta: { changes: 1 } }
          ),
        }),
      }),
    },
  };
  const conta = async (a, L, t) => {
    linha.srv = '{}';
    grava = null;
    a.tpt = 0;
    await mensagensTemporada.tp.call(W, { ws: {}, a, m: { L }, t, save() {} });
    return grava;
  };
  const real = Date.now;
  /* um dia em que a diária é "vencer 2 chefes" e outro em que é a viagem */
  const dia = k => TP_INI + (DIARIAS.findIndex(m => m.k === k) + 20) * D + 5 * H;
  let t = dia('chefe'),
    a = { uid: 1, cid: 'c', name: 'A', map: 'c:nevalia', lvl: 100 };
  Date.now = () => t;
  let g = await conta(a, [{ k: 'chefe', tag: 'toca' }], t);
  ok(!g || !g.d.p, 'chefe vencido na praça não conta');
  a.rn = ['toca', 10];
  a.map = '';
  g = await conta(a, [{ k: 'chefe', tag: 'abismo' }], t);
  ok(g && g.d.p === 1, 'chefe vencido na dungeon conta');
  W.tpAnda(a, '', t);
  a.rn = undefined;
  a.map = 'c:nevalia';
  g = await conta(a, [{ k: 'chefe', tag: 'toca' }], t + 5000);
  ok(g && g.d.p === 1, 'saiu da dungeon há cinco segundos: ainda conta');
  a.rn = ['torre', 10];
  g = await conta(a, [{ k: 'chefe', tag: 'toca' }], t);
  ok(!g || !g.d.p, 'chefe da Torre não é chefe de dungeon');
  t = dia('viagem');
  a = { uid: 2, cid: 'c', name: 'B', map: 'c:nevalia', lvl: 100 };
  g = await conta(a, [{ k: 'viagem' }], t);
  ok(!g || !g.d.p, 'dizer que viajou sem sair do lugar não conta');
  const vai = (m, seg) => {
    const old = a.map;
    a.map = m;
    W.tpAnda(a, old, (t += seg * 1000));
  };
  const anda = seg => {
    for (let x = 5; x < 430; x += 10) ((a.x = x), W.tpAnda(a, a.map, (t += (seg * 1000) / 43)));
  };
  a.x = 5;
  vai('c:r_na', 5);
  vai('c:aurora', 70);
  g = await conta(a, [{ k: 'viagem' }], t);
  ok(!g || !g.d.p, 'ficar parado na entrada da estrada e sair do outro lado não');
  vai('c:nevalia', 5);
  a.x = 5;
  vai('c:r_na', 5);
  anda(60);
  vai('c:aurora', 2);
  g = await conta(a, [{ k: 'viagem' }], t);
  ok(g && g.d.p === 1, 'atravessou a estrada: conta');
  vai('c:r_na', 5);
  vai('c:nevalia', 2);
  g = await conta(a, [{ k: 'viagem' }], t);
  ok(!g || !g.d.p, 'estrada atravessada em dois segundos não');
  t = dia('bau');
  a = { uid: 3, cid: 'c', name: 'C', map: 'c:nevalia', lvl: 100 };
  g = await conta(a, [{ k: 'bau', tag: 'r_ap' }], t);
  ok(!g || !g.d.p, 'baú da estrada aberto da cidade não');
  a.map = 'c:r_ap';
  g = await conta(a, [{ k: 'bau', tag: 'r_ap' }], t);
  ok(g && g.d.p === 1, 'baú aberto na estrada conta');
  W.gente = [
    { uid: 5, party: 'p', map: 'g:5:3' },
    { uid: 6, party: 'p', map: 'c:nevalia' },
  ];
  ok(!W.tpDupla(W.gente[0]), 'parceiro na cidade não faz dupla');
  W.gente[1].map = 'g:5:4';
  ok(W.tpDupla(W.gente[0]), 'parceiro na mesma dungeon, mesmo na troca de andar, faz');
  Date.now = real;
}
/* elites sorteadas só em dungeon e no ritmo de quem joga */
{
  let el = 0;
  const conta = { B: {} },
    pede = (a, s, t) =>
      mensagensSorteios.kl.call(
        { send: (w, o) => (el += o.el), falha() {}, colheDe: () => conta },
        { ws: {}, a, m: { n: 1, L: [], s }, t, save() {} },
      );
  const r0 = Math.random;
  Math.random = () => 0;
  const a = { name: 'A', cid: 'c', rn: ['toca', 3], lvl: 100 };
  for (let i = 0; i < 50; i++) await pede(a, 40, 1e12 + i * 20);
  ok(el <= 70, 'pedir 2.000 monstros num segundo não enche de elite: ' + el);
  el = 0;
  await pede({ ...a, ks: undefined, rn: undefined }, 40, 1e12);
  ok(el === 0, 'na cidade não nasce elite');
  Math.random = r0;
}
{
  const f = criaFreio(3);
  f('a', 1, 1e4);
  for (const k of ['b', 'c']) f(k, 5, 1e4);
  f('b', 5, 1e4);
  f('d', 5, 1e4);
  ok(f('b', 1, 1e4), 'memória cheia não solta quem está em uso');
}
{
  const agora = Date.now(),
    hoje = Math.floor((agora - 3 * 36e5) / 864e5),
    ini = ['11,2', '11,3', '10,3', '12,3'],
    por = o => ({ lvl: 10, house: { por: { n: 1, a: ini, b: [], d: hoje, q: 10, ...o } } }),
    roda = (antes, novo) => {
      const c = por(novo);
      prazos(c, por(antes), {}, agora, agora - 3e4);
      return c.house.por;
    };
  ok(roda({}, { q: 30 }).q === 10, 'porão: escavadas do dia não voltam');
  ok(roda({}, { q: 9, a: [...ini, '9,3'] }).q === 9, 'porão: cavar vale');
  ok(roda({ d: hoje - 1, q: 0 }, { q: 28, a: [...ini, '9,3', '8,3'] }).q === 28, 'porão: dia novo vale');
  ok(roda({ d: hoje + 3, q: 0 }, { q: 30 }).q === 30, 'porão: data adiantada antiga não prende');
  ok(roda({}, { d: hoje + 1, q: 30 }).d === hoje, 'porão: amanhã ainda não chegou');
  ok(roda({ b: ['9,3'], a: [...ini, '9,3'] }, { q: 9 }).b.length === 1, 'porão: baú aberto continua aberto');
  ok(roda({}, { n: 5, q: 9 }).n === 1, 'porão: não pula subsolos');
  ok(roda({}, { n: 2, q: 9 }).n === 2, 'porão: descer vale');
}
console.log(mal ? `${mal} FALHOU` : 'tudo certo');
process.exit(mal ? 1 : 0);
