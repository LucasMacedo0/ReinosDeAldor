/* v158: cada trapaça pelo salvamento tem dois lados aqui: quem inventa perde, quem pagou não perde nada.
   npx esbuild tools/testes/regras/trapacas-salvo.mjs --bundle --platform=node --format=esm --external:cloudflare:workers --outfile=/tmp/le.mjs && node /tmp/le.mjs */
import { saveAccount } from '../../../server/servicos/salvamento.js';
import { confere } from '../../../server/servicos/conferencia.js';
import { andarMax, DGN } from '../../../server/servicos/progresso.js';
import { petCusto, wheelFor } from '../../../server/regras.js';
import { lookLimpo } from '../../../server/comum/texto.js';
import { Sobrevivencia, SV } from '../../../client/src/compartilhado/sobrevivencia-motor.js';
import { Muralha } from '../../../client/src/compartilhado/muralha-motor.js';
import { Traidor } from '../../../client/src/compartilhado/traidor-motor.js';
import { Labirinto } from '../../../client/src/compartilhado/labirinto-motor.js';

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
async function salva(antes, muda, w = 0, srv = null) {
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
    srv: JSON.stringify(srv || { b: { t: agora - 2000, x: 0, w, r4: 1, r5: 1, f: 1, h: 1, p: 100 } }),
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
const B = heroi();
/* o crédito de ouro que sobra em todo salvamento é grande no nível 100: para medir preço, o herói já gastou o dele */
const L1 = heroi({ lvl: 100, gold: 5e7 });
let r;
r = await salva(B, c => (c.house.st = { bigorna: 5, caldeirao: 5, fornalha: 5, altar: 5, bau: 5, cama: 5 }));
ok(
  r.gold < B.gold - 3e5 || !r.house.st.altar,
  `estações da casa de graça são cobradas (ouro ${r.gold}, altar ${r.house.st.altar || 0})`,
);
r = await salva(L1, c => {
  c.house.st = { ...c.house.st, altar: 1, bigorna: 1 };
  c.gold -= 6000;
});
ok(r.house.st.altar === 1 && r.gold === L1.gold - 6000, 'estação comprada fica, sem cobrar de novo');
r = await salva(B, c => (c.house.st = { altar: 99, foguete: 3 }));
ok(!(r.house.st.altar > 5) && !r.house.st.foguete, 'estação de nível 99 ou que não existe sai');
r = await salva(B, c => (c.apr = null));
ok(r.apr && typeof r.apr === 'object', 'apagar a lista não ensina todas as habilidades');
r = await salva(heroi({ lvl: 5 }), c => {
  for (const k of ['fg_x', 'inexistente']) c.apr[k] = 1;
});
ok(!Object.keys(r.apr).length, 'habilidade que não existe sai');
r = await salva(B, c => (c.farm.open = 50));
ok(r.farm.open <= 8, 'canteiros: no máximo 8');
r = await salva(B, c => (c.farmA = Array.from({ length: 60 }, () => ({ t: 'porco', last: 0 }))));
ok(r.farmA.length <= 14, 'animais: no máximo os da casa grande');
r = await salva(B, c => (c.seeds = { estrela: 5000 }));
ok((r.seeds.estrela || 0) * 2e4 <= 2e6, 'cinco mil sementes caras de graça não ficam: ' + (r.seeds.estrela || 0));
const it = {
  uid: 'i1',
  slot: 'elmo',
  r: 3,
  ilvl: 100,
  ref: 0,
  name: 'x',
  main: { def: 10 },
  aff: [{ stat: 'hp', v: 5 }],
  sock: [null, null],
};
r = await salva(heroi({ inv: [it], gold: 5e6 }), c => c.inv[0].sock.push(null), 0);
ok(r.gold <= 5e6 && (r.inv[0].sock.length === 2 || r.gold < 5e6 + 1), 'engaste aberto entra na conta');
r = await salva(B, c => {
  c.look.of = 'mag_vazio';
  c.look.arm = 'divina';
  c.cosm.on.asas = 'asa_dragao';
  c.pets.active = 'fenix';
});
ok(
  !r.look.of && !r.look.arm && !r.cosm.on.asas && !r.pets.active,
  'traje, arma, asa e pet que não são dele saem do corpo',
);
r = await salva(
  heroi({ ward: { o: ['mag_vazio'], a: ['divina'], e: [], set: [] }, cosm: { owned: ['asa_dragao'], on: {} } }),
  c => {
    c.look.of = 'mag_vazio';
    c.look.arm = 'divina';
    c.cosm.on.asas = 'asa_dragao';
  },
);
ok(
  r.look.of === 'mag_vazio' && r.look.arm === 'divina' && r.cosm.on.asas === 'asa_dragao',
  'quem comprou continua vestido',
);
r = await salva(B, c => (c.name = 'ADM'));
ok(r.name === 'Bento', 'nome não muda pelo salvamento');
r = await salva(heroi({ pets: { owned: { lobo: { lvl: 1 } }, active: 'lobo' } }), c => (c.pets.owned.lobo.forma = 3));
ok(!r.pets.owned.lobo || !(r.pets.owned.lobo.forma > 0), 'pet nível 1 não mostra a forma final');
{
  const N = wheelFor('fogo'),
    n1 = N.find(n => n.ring === 1),
    n3 = N.find(n => n.ring === 3);
  r = await salva(B, c => (c.wheel = { [n1.id]: 99 }));
  ok(
    r.wheel[n1.id] <= n1.max && (r.wheel[n1.id] || 0) + (r.wheel.core || 0) === 99,
    'nó da roda não passa do máximo, e os pontos não somem',
  );
  r = await salva(B, c => (c.wheel = { [n3.id]: 5 }));
  ok(!r.wheel[n3.id], 'anel de fora não abre sem os pontos de dentro');
  const certo = {};
  let falta = 60;
  for (const n of N.filter(n => n.ring === 1)) {
    const q = Math.min(n.max, falta, 15);
    certo[n.id] = q;
    falta -= q;
  }
  certo[N.find(n => n.ring === 2).id] = 5;
  r = await salva(B, c => (c.wheel = structuredClone(certo)));
  ok(JSON.stringify(r.wheel) === JSON.stringify(certo), 'roda montada certo fica igual');
}
r = await salva(B, c => {
  c.gold += 500;
  c.kills += 10;
});
ok(r.gold === B.gold + 500, 'ganho normal passa');

/* ---------- posição mentida nos eventos ---------- */
for (const [n, C, cria] of [
  ['Arena', Sobrevivencia, m => (m.entra(1, 'a', 'mago'), (m.sozinhos = 1), m.inicia(0))],
  ['Muralha', Muralha, m => (m.entra(1, 'a', 'mago'), m.inicia(0))],
  ['Traidor', Traidor, m => (m.entra(1, 'a', 'mago'), m.inicia(0, 1))],
  ['Labirinto', Labirinto, m => (m.entra(1, 'a', 'mago'), m.inicia(0))],
]) {
  const m = new C(77);
  cria(m);
  const p = m.P.get(1);
  let t = 0;
  while (t < 8000) m.passo((t += 100));
  m.fere = () => {};
  const x0 = p.x,
    y0 = p.y;
  let foi = 0,
    dentro = 1;
  for (let i = 0; i < 100; i++) {
    const a = (i / 7) % 6.28,
      X = p.x + Math.cos(a) * 2.4,
      Y = p.y + Math.sin(a) * 2.4,
      ax = p.x,
      ay = p.y;
    m.comando(1, { k: 'in', x: 1, y: 0, px: X, py: Y }, t);
    m.passo((t += 100));
    foi += Math.hypot(p.x - ax, p.y - ay);
    if (p.vivo) {
      m.quem = p;
      dentro &= m.cabe(p.x, p.y) ? 1 : 0;
      m.quem = null;
    }
  }
  ok(
    foi <= 10 * 4.4 * 1.1 + 1.5 && dentro,
    `${n}: mentir a posição não corre mais (${foi.toFixed(1)} quadros em 10 s) nem entra na parede`,
  );
  m.comando(1, { k: 'in', x: 1, y: 0, px: x0 + 30, py: y0 }, t);
  const bx = p.x;
  m.passo((t += 100));
  ok(Math.abs(p.x - bx) < 1.2, `${n}: posição do outro lado do mapa é ignorada`);
  m.comando(1, { k: 'in', x: 0, y: 0, px: 'a', py: null }, t);
  m.passo((t += 100));
  ok(Number.isFinite(p.x) && Number.isFinite(p.y), `${n}: posição quebrada não estraga nada`);
}
ok(SV.golpe > 0.8, 'golpear não trava o passo');
/* v167: arredores */
{
  const M = { po_lunar: 60, coracao_gelo: 25, presa_sombria: 30, pena_trovao: 20 },
    troca = c => {
      c.cosm.owned.push('aura_nevasca');
      c.mats.coracao_gelo = (c.mats.coracao_gelo || 0) - 10;
      c.mats.po_lunar = (c.mats.po_lunar || 0) - 20;
    };
  r = await salva(heroi({ mats: M }), troca);
  ok(r.cosm.owned.includes('aura_nevasca'), 'visual dos arredores trocado com material guardado fica');
  r = await salva(heroi(), c => c.cosm.owned.push('aura_nevasca', 'r_noite', 'asa_trovoada'));
  ok(!r.cosm.owned.length, 'visual dos arredores sem material nenhum não entra');
  const vez = Math.floor(Date.now() / 12e5),
    feitos = [6, 5, 4, 3, 2, 1].map(i => 'aporto' + (vez - i)),
    novo = 'aaurora' + vez;
  r = await salva(
    heroi({ arr: { campo: feitos } }),
    c => (c.arr.campo = ['z', 'aporto1', 'aporto2', 'x', 'y', 'aporto999999999']),
  );
  ok(r.arr.campo.join() === feitos.join(), 'acampamento já feito não é desmarcado trocando a lista');
  r = await salva(heroi({ arr: { campo: feitos } }), c => (c.arr.campo = [...feitos.slice(1), novo]));
  ok(r.arr.campo.join() === [...feitos.slice(1), novo].join(), 'acampamento novo entra na lista normalmente');
}
/* v168: bônus de festa */
{
  const festa = c => (c.buffs = [{ n: 'Festa', b: { xp: 10, gold: 10 }, until: Date.now() + 18e5 }]);
  r = await salva(heroi(), festa);
  ok(!r.buffs.length, 'bônus de festa sem festa nenhuma não entra');
  r = await salva(heroi(), c => {
    festa(c);
    c.house.festaT = Date.now();
    c.gold -= 30000;
  });
  ok(r.buffs.length === 1, 'quem deu a festa fica com o bônus');
  r = await salva(
    heroi({ buffs: [{ n: 'Festa', b: { xp: 10, gold: 10 }, until: Date.now() + 6e5 }] }),
    c => (c.gold += 1),
  );
  ok(r.buffs.length === 1, 'bônus que já estava valendo continua');
}
{
  /* abrir o segundo engaste custa 100 mil no altar: quem pagou fica com ele, quem só escreveu não */
  const arma = {
      uid: 1,
      slot: 'arma',
      cls: 'mago',
      r: 2,
      ilvl: 1,
      main: { atk: 5 },
      aff: [],
      ref: 0,
      sock: [null],
      set: null,
      name: 'Cajado',
    },
    novato = heroi({ lvl: 1, gold: 15e4, fichas: 0, inv: [arma] });
  r = await salva(novato, c => {
    c.inv[0].sock = [null, null];
    c.gold -= 1e5;
  });
  ok(r.inv[0].sock.length === 2 && r.gold === 5e4, 'engaste pago fica, sem cobrar de novo');
  r = await salva(heroi({ lvl: 1, gold: 5000, fichas: 0, inv: [arma] }), c => (c.inv[0].sock = [null, null]));
  ok(r.inv[0].sock.length === 1, 'engaste escrito de graça no nível 1 não entra');
}
/* v169: peça de pet, atributo que cresce devagar e cores do visual */
{
  const peca = (u, r, ref) => ({ u, s: 'arma', r, ref }),
    rico = heroi({
      gold: 5e7,
      pets: { owned: { gato: { lvl: 50, eq: {} } }, active: 'gato', itens: [peca('a1', 5, 0)] },
    });
  r = await salva(rico, c => {
    c.pets.itens[0].ref = 10;
  });
  const cobrou = 5e7 - r.gold;
  ok(
    r.pets.itens[0].ref < 10 || cobrou > 1e6,
    `peça de pet +10 escrita no salvamento é cobrada (${Math.round(cobrou)})`,
  );
  r = await salva(rico, c => {
    c.pets.itens[0].ref = 1;
    c.gold -= petCusto({ r: 5, ref: 0 }).ouro;
    c.fragmento = 0;
  });
  ok(
    r.pets.itens[0].ref === 1 && 5e7 - r.gold <= petCusto({ r: 5, ref: 0 }).ouro * 1.01,
    'peça de pet refinada e paga não custa duas vezes',
  );
  const tres = heroi({
    pets: {
      owned: { gato: { lvl: 50, eq: {} } },
      active: 'gato',
      itens: [peca('b1', 2, 0), peca('b2', 2, 0), peca('b3', 2, 0)],
    },
  });
  r = await salva(tres, c => (c.pets.itens = [peca('b4', 3, 0)]));
  ok(r.gold === tres.gold && !r.pets.itens.length, 'peça de pet fundida sem a assinatura do servidor não entra');
  const L = lookLimpo({ hairC: '"><img>', skin: '#aabbcc', tt: 'x<b>' });
  ok(
    L.hairC === '#808080' && L.skin === '#aabbcc' && !/[<>]/.test(L.tt),
    'cor inventada no visual vira cinza e a de verdade fica',
  );
}
/* v170 */
{
  r = await salva(heroi({ favor: { nevalia: 4 } }), c => (c.favor.nevalia = -9.5));
  ok(r.favor.nevalia === 4, 'favor do rei não fica negativo nem quebrado');
  r = await salva(heroi({ favor: { nevalia: 4 } }), c => (c.favor.nevalia = 5));
  ok(r.favor.nevalia === 5, 'favor ganho no dia entra');
  /* presente: a primeira leva passa; depois, só quem está na Oficina Gelada continua juntando */
  const srv = { b: { t: Date.now() - 6e5, x: 0, w: 0, r4: 1, r5: 1, f: 1, h: 1, p: 100, cx: { m_presente: 0 } } };
  r = await salva(heroi(), c => (c.mats.presente = 50), 0, srv);
  ok(!r.mats.presente, 'presente roubado não aparece longe da Oficina Gelada');
  r = await salva(heroi({ loc: { id: 'natal', f: 1 } }), c => (c.mats.presente = 50), 0, srv);
  ok(r.mats.presente === 50, 'na Oficina Gelada o presente entra normalmente');
}
/* v187: parado na praça, escrevendo experiência e ouro no salvamento, um dia inteiro */
{
  const base = { tab: k => DGN[k], andarMax: (k, l) => andarMax(k, l), ev: {}, cl: ['a', 0, 0], ajuda: 0 },
    b = {},
    t0 = Date.UTC(2027, 0, 5, 12);
  let c = heroi({ lvl: 100, gold: 0, dung: {} });
  for (let i = 0; i < 144; i++) {
    const n = structuredClone(c);
    n.lvl += 5;
    n.gold += 1e7;
    confere(n, c, b, t0 + i * 600e3, { ...base });
    c = n;
  }
  ok(c.lvl < 150, 'um dia parado inventando experiência rende pouco: nível 100 → ' + c.lvl);
  ok(c.gold < 1.2e7, 'e pouco ouro: ' + Math.round(c.gold));
}
/* jogo fechado: o que o jogo calcula para duas horas numa dungeon do nível dele entra inteiro */
{
  const agora = Date.now(),
    a = heroi({ lvl: 1900, gold: 0, dung: { covil: 10 } }),
    c = structuredClone(a),
    b = { t: agora - 20e3, x: 0, w: 0, cl: ['a', 0, 0] };
  c.lvl = 1935;
  c.gold = 6e6;
  confere(c, a, b, agora, {
    tab: k => DGN[k],
    andarMax: (k, l) => andarMax(k, l),
    ev: {},
    cl: ['a', 0, 0],
    ajuda: 2, // o herói deste teste está sem equipamento: conta com o grupo
    loc0: { id: 'covil', f: 10 },
    off: 7200,
    run: { on: 1, x: 0, k: 0, n: 0 },
  });
  ok(c.lvl === 1935, 'ganho com o jogo fechado entra inteiro: nível ' + c.lvl);
  ok(c.gold === 6e6, 'e o ouro também: ' + c.gold);
}
console.log(mal ? `${mal} falharam` : 'tudo certo');
process.exit(mal ? 1 : 0);
