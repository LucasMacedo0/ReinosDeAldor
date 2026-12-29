/* Loja de Eventos e prêmios do Labirinto contra trapaça. O servidor lê o package.json, então passa pelo esbuild:
   npx esbuild tools/testes/regras/loja-eventos.mjs --bundle --platform=node --format=esm --external:cloudflare:workers --outfile=/tmp/le.mjs && node --no-warnings /tmp/le.mjs */
import { DatabaseSync } from 'node:sqlite';
import { eventosConfere, EV_USO, evGasto } from '../../../server/regras.js';
import { rotas } from '../../../server/http/rotas/economia.js';
import { LabirintoMundo, mensagensLabirinto } from '../../../server/duraveis/world/labirinto.js';
import { Agenda } from '../../../server/duraveis/world/agenda.js';
import { Chefe } from '../../../server/duraveis/partidas/chefe.js';
import { UmPorVez } from '../../../server/duraveis/world/um-por-vez.js';
import { confere } from '../../../server/servicos/conferencia.js';
import { Eventos } from '../../../server/duraveis/world/eventos.js';
import { limpa } from '../../../server/servicos/conferencia/limpeza.js';
const ok = (c, t) => {
  console.log(c ? 'ok  ' : 'FALHOU', t);
  if (!c) process.exitCode = 1;
};
/* ---------- compras de visual ---------- */
const fe = (s, w = {}) => ({ s, n: 5, w });
let c = { fest: { loja: { traje_lua: 1 } }, ward: { o: ['lua_mag'] }, look: { of: 'lua_mag' } };
eventosConfere(c, fe(100), null, 0);
ok(!c.fest.loja.traje_lua && !c.ward.o.length && !c.look.of, 'traje sem selo não fica');
c = { fest: { s: 1e9, loja: { asa_pipas: 1 } }, cosm: { owned: ['asa_pipas'], on: { asas: 'asa_pipas' } } };
eventosConfere(c, fe(2600), null, 0);
ok(
  c.fest.s === 2600 && c.fest.loja.asa_pipas === 2600 && c.cosm.owned.length === 1,
  'com selos fica, e guarda o preço pago',
);
let d = { fest: { loja: { asa_pipas: 1, r_confete: 1 } }, cosm: { owned: ['r_confete'], on: {} } };
eventosConfere(d, fe(2600), { fest: c.fest }, 0);
ok(
  !d.fest.loja.r_confete && d.fest.loja.asa_pipas === 2600,
  'o que já gastou não gasta de novo; preço mandado pelo jogo é ignorado',
);
d = { fest: { loja: {} } };
eventosConfere(d, fe(600), { fest: { loja: { traje: 1 } } }, 0);
ok(d.fest.loja.traje === 1 && evGasto(d.fest) === 600, 'quem comprou antes do aumento continua com o saldo que tinha');
d = { fest: { loja: { aura_labirinto: 1 } }, cosm: { owned: ['aura_labirinto'], on: { aura: 'aura_labirinto' } } };
eventosConfere(d, fe(9999, { lab: 4 }), null, 0);
ok(!d.fest.loja.aura_labirinto && !d.cosm.owned.length && !d.cosm.on.aura, 'aura do labirinto com 4 fugas não vale');
d = {
  fest: { loja: { aura_labirinto: 1 } },
  cosm: { owned: ['aura_labirinto'], on: {} },
  tits: ['Senhor do Labirinto', 'Achou a Saída'],
  look: { tt: 'Senhor do Labirinto' },
};
eventosConfere(d, fe(0, { lab: 5 }), null, 0);
ok(d.fest.loja.aura_labirinto && d.cosm.owned.length === 1, 'com 5 vale, sem gastar selo');
ok(d.tits.join() === 'Achou a Saída' && !d.look.tt, 'título que não ganhou sai');
d = { fest: { loja: { r_confete: 1 } }, cosm: { owned: [], on: {} } };
eventosConfere(d, fe(100), null, 40);
ok(!d.fest.loja.r_confete && d.fest.g === 40, 'selo gasto em pergaminho não compra visual');
/* ---------- consumíveis ---------- */
const db = new DatabaseSync(':memory:');
db.exec(
  "CREATE TABLE grants(user_id INT,gold REAL,ts INT,cid TEXT,xp REAL);CREATE TABLE chars(user_id INT,id TEXT,name TEXT,cls TEXT,lvl INT,rev INT,data TEXT,deleted INT DEFAULT 0,srv TEXT);INSERT INTO chars VALUES(1,'aaaaaaaa','x','mago',10,1,'{\"fest\":{\"loja\":{\"r_confete\":1}}}',0,'{\"fe\":{\"s\":100,\"n\":3,\"w\":{}}}'),(2,'bbbbbbbb','y','mago',10,1,'{}',0,NULL),(1,'cccccccc','z','mago',10,1,'{}',1,'{\"fe\":{\"s\":100,\"n\":3,\"w\":{}}}')",
);
const DB = {
    prepare: s => ({
      bind: (...a) => ({
        first: async () => db.prepare(s).get(...a) ?? null,
        run: async () => ({ meta: { changes: db.prepare(s).run(...a).changes } }),
      }),
    }),
  },
  pede = async (u, b) => {
    const r = await rotas['POST /api/festa']({
      req: new Request('http://x/', { method: 'POST', body: typeof b === 'string' ? b : JSON.stringify(b) }),
      env: { DB },
      u: { id: u },
    });
    return [r.status, await r.json()];
  };
let r = await pede(1, { id: 'aaaaaaaa', k: 'saber' });
ok(
  r[0] === 200 && r[1].g === 12 && r[1].saldo === 28,
  'compra desconta o rastro antigo (60) e o pergaminho (12): ' + JSON.stringify(r[1]),
);
r = await Promise.all([1, 2, 3, 4].map(() => pede(1, { id: 'aaaaaaaa', k: 'furia' })));
ok(r.filter(q => q[0] === 200).length === 1, 'quatro pedidos juntos: só um cabe no saldo');
const fg = JSON.parse(db.prepare("SELECT srv FROM chars WHERE id='aaaaaaaa'").get().srv).fg;
ok(fg === 27, 'gasto anotado uma vez: ' + fg);
for (const [n, u, b] of [
  ['sem saldo', 1, { id: 'aaaaaaaa', k: 'sorte' }],
  ['personagem de outra conta', 2, { id: 'aaaaaaaa', k: 'saber' }],
  ['personagem apagado', 1, { id: 'cccccccc', k: 'saber' }],
  ['quem nunca ganhou selo', 2, { id: 'bbbbbbbb', k: 'saber' }],
  ['item que não existe', 1, { id: 'aaaaaaaa', k: '__proto__' }],
  ['preço mandado pelo jogo', 1, { id: 'aaaaaaaa', k: 'sorte', p: 0, g: -500 }],
  ['corpo vazio', 1, 'null'],
  ['corpo torto', 1, '{'],
])
  ok((await pede(u, b))[0] >= 400, 'recusa ' + n);
ok(
  EV_USO.every(q => q.p > 0),
  'todo consumível tem preço',
);
/* ---------- efeitos ---------- */
const now = Date.now(),
  h = {
    lvl: 10,
    inv: [],
    eq: {},
    pets: {},
    buffs: [
      { n: 'A', b: { atk: 9999 }, until: now + 1e12 },
      { n: 'A', b: { atk: 60 }, until: now + 6e4 },
      ...Array.from({ length: 10 }, (_, i) => ({ n: 'F' + i, b: { atk: 60, __proto__x: 5 }, until: now + 6e4 })),
    ],
  };
limpa(h, now);
const soma = h.buffs.reduce((s, f) => s + (f.b.atk || 0), 0);
ok(
  h.buffs.filter(f => f.n === 'A').length === 1 && soma <= 150 && h.buffs[0].until < now + 7 * 3600e3,
  'efeitos inventados: um por nome, somados até 150%: ' + soma,
);
/* ---------- labirinto no servidor ---------- */
const st = new Map(),
  W = Object.assign(
    {
      env: { DB },
      ctx: {
        storage: {
          get: async k => structuredClone(st.get(k)),
          put: async (k, v) => void st.set(k, structuredClone(v)),
        },
      },
      info: new Map(),
      coDe: () => null,
      svDe: () => null,
      trDe: () => null,
      px: { roomOf: () => null, leaveRoom() {}, push() {} },
      muDe: () => null,
      muRecusa() {},
      muSai() {},
      falha: (a, e) => {
        console.log('FALHOU', a, e);
        process.exitCode = 1;
      },
      send: (w, o) => w.L.push(JSON.parse(JSON.stringify(o))),
    },
    Eventos,
    LabirintoMundo,
    UmPorVez,
  ),
  so = [0, 1].map(() => ({ L: [], deserializeAttachment: () => null, serializeAttachment() {} })),
  A = [
    { uid: 1, name: 'x', cls: 'mago', cid: 'aaaaaaaa', party: 'p1' },
    { uid: 2, name: 'y', cls: 'mago', cid: 'bbbbbbbb', party: 'p1' },
  ];
W.all = () => so.map((s, i) => [s, A[i]]);
const manda = (i, m) => mensagensLabirinto.lb.call(W, { ws: so[i], a: A[i], m, t: Date.now() }),
  ult = (i, k) => so[i].L.filter(m => m.k === k).at(-1);
await manda(0, { k: 'so' });
ok(W.lbDe(1) && ult(0, 'ini') && ult(0, 'ini').t === 'lb', 'sozinho entra na hora');
await manda(0, { k: 'so' });
ok(W.lbL.size === 1, 'pedir de novo não abre outra partida');
const S1 = W.lbDe(1);
W.lbPasso();
const ini = JSON.stringify(ult(0, 'ini')) + JSON.stringify(ult(0, 'f'));
ok(
  ult(0, 'f') && ult(0, 'f').t === 'lb' && !/semente|"seq"|"par"|"liga"/.test(ini),
  'a mensagem não leva o mapa nem a ordem das estátuas',
);
await manda(0, { k: 'in', x: 1e9, y: 'z' });
const p = S1.m.P.get(1);
ok(p.dx === 1 && p.dy === 0, 'direção cortada em 1');
const x0 = [p.x, p.y];
await manda(0, { k: 'in', x: 0, y: 0, px: 29, py: 22, hp: 1e9, fora: 1 });
ok(p.x === x0[0] && p.hp === 100 && !p.fora, 'o jogo não manda posição, vida nem vitória');
await manda(0, { k: 'fim', venceu: 1 });
await manda(0, { k: 'usa' });
ok(!S1.m.fim, 'pedir vitória não faz nada');
await manda(0, { k: 'larga' });
ok(!W.lbDe(1), 'saiu');
const fim = (id, uid, cid, venceu, valeu, tempo, n = 1) =>
  W.lbFim({
    id,
    jogam: new Map([[uid, cid]]),
    m: {
      fim: { venceu, por: 'saiu', tempo, n, selos: 3, L: [{ id: uid, nome: 'x', valeu, fora: 1, dano: 0, quedas: 0 }] },
    },
  });
await fim('l1', 1, 'aaaaaaaa', 1, 1, 300e3);
ok(ult(0, 'fim').selos === 5 && ult(0, 'fim').lugar === 1, 'vitória: 5 selos e 1º lugar');
{
  const g = db.prepare('SELECT * FROM grants').all(),
    r = ult(0, 'fim');
  ok(
    g.length === 1 && g[0].cid === 'aaaaaaaa' && g[0].xp === r.xp && g[0].gold === r.ouro && r.xp > 0,
    'dá um pouco de XP e ouro, anotados no servidor',
  );
}
await fim('l1', 1, 'aaaaaaaa', 1, 1, 300e3);
ok(
  !ult(0, 'fim').fe && db.prepare('SELECT COUNT(*) AS n FROM grants').get().n === 1,
  'a mesma partida não paga duas vezes',
);
await fim('l2', 1, 'aaaaaaaa', 1, 1, 200e3);
ok(ult(0, 'fim').selos === 1, 'segunda do dia: só o que falta para 6');
await fim('l3', 1, 'aaaaaaaa', 1, 1, 400e3);
ok(ult(0, 'fim').selos === 0 && ult(0, 'fim').fe.w.lab === 3, 'depois do limite conta a fuga, sem selo');
ok(st.get('lbr').s.length === 1 && st.get('lbr').s[0][2] === 200e3, 'placar guarda só o melhor tempo de cada um');
await fim('l4', 2, 'bbbbbbbb', 0, 0, 5e3);
ok(!ult(1, 'fim').fe && st.get('lbr').s.length === 1, 'quem largou ou ficou parado não ganha nem entra no placar');
/* grupo */
await new Promise(z => setTimeout(z, 4100)); // freio entre uma entrada e outra
await manda(0, { k: 'grupo' });
ok(ult(1, 'chama') && !W.lbDe(1), 'convite chega e espera');
await manda(1, { k: 'ja' });
ok(!W.lbDe(1), 'só quem chamou começa antes');
await manda(1, { k: 'vou' });
ok(W.lbDe(1) && W.lbDe(1) === W.lbDe(2) && W.lbDe(1).m.P.size === 2, 'todos aceitaram: começa junto');
/* ---------- um lugar por vez (v155) ---------- */
{
  const a = { uid: 9, name: 'z', cid: 'cccccccc' };
  ok(W.porqueNao(a) === '' && W.porqueNao({ ...a, rn: ['casa', 1] }) === '', 'na cidade ou em casa pode entrar');
  ok(/dungeon/.test(W.porqueNao({ ...a, rn: ['toca', 3] })), 'em dungeon não entra em evento');
  ok(
    /partida/.test(W.porqueNao({ ...a, match: 'x' })) && /partida/.test(W.porqueNao({ ...a, inst: 'y' })),
    'em luta também não',
  );
  const agora = Date.now(),
    conta = ej => {
      const c = {
          lvl: 100,
          cls: 'guerreiro',
          gold: 0,
          inv: [],
          equip: {},
          dung: { toca: 40 },
          loc: { id: 'toca', f: 30 },
          xp: 0,
        },
        b = { t: agora - 60e3, x: 0, w: 0 };
      confere(structuredClone(c), structuredClone(c), b, agora, {
        tab: () => [80, 1],
        ev: {},
        loc0: { id: 'toca', f: 30 },
        off: 0,
        andarMax: () => 99,
        ajuda: 2,
        ej,
      });
      return b.x;
    },
    cheio = conta(null),
    meio = conta([agora - 30e3, agora + 60e3]),
    zero = conta([agora - 90e3, agora + 60e3]);
  ok(
    cheio > 0 && Math.abs(meio / cheio - 0.5) < 0.1 && zero < cheio * 0.05,
    `tempo no evento não vale como dungeon: ${cheio | 0} ${meio | 0} ${zero | 0}`,
  );
  ok(conta([NaN, 'x']) === cheio && conta({}) === cheio, 'horário quebrado não muda a conta');
}
/* ---------- v156: classe, encantar, agenda, cura e reinício ---------- */
{
  const agora = Date.now(),
    item = (aff, o = {}) => ({
      uid: 'i1',
      slot: 'elmo',
      r: 3,
      ilvl: 100,
      ref: 0,
      main: { def: 10 },
      aff,
      sock: [],
      ...o,
    }),
    A = [
      { stat: 'hp', v: 20 },
      { stat: 'def', v: 12 },
    ],
    B = [
      { stat: 'hp', v: 20 },
      { stat: 'atk', v: 12 },
    ],
    roda = (a, c, w = 1e9) => {
      const base = { lvl: 100, cls: 'guerreiro', gold: 1e6, inv: [], eq: {}, xp: 0 },
        b = { t: agora - 5e3, x: 0, w },
        n = { ...structuredClone(base), ...c },
        q = confere(n, { ...structuredClone(base), ...a }, b, agora, { tab: () => null, ev: {}, andarMax: () => 99 });
      return { n, b, q };
    };
  let r = roda({}, { cls: 'mago' });
  ok(r.n.cls === 'guerreiro' && r.q.duro, 'trocar de classe no salvamento volta ao que era');
  const igual = roda({ inv: [item(A)] }, { inv: [item(A)] }).b.w,
    pago = roda({ inv: [item(A)] }, { inv: [item(B)], gold: 1e6 - 9000 }),
    graca = roda({ inv: [item(A)] }, { inv: [item(B)] });
  ok(!pago.q.duro && pago.n.inv[0].aff[1].stat === 'atk', 'quem pagou para encantar não perde nada');
  ok(igual - graca.b.w > 4000, 'encantar sem pagar gasta a folga: ' + Math.round(igual - graca.b.w));
  r = roda(
    { inv: [item(A)] },
    {
      inv: [
        item([
          { stat: 'atk', v: 12 },
          { stat: 'atk', v: 12 },
        ]),
      ],
    },
  );
  ok(r.n.inv[0].aff[0].stat === 'hp', 'atributo repetido volta ao que era');

  const g = new Map([
      ['cht', agora - 400],
      ['invt', agora + 36e5],
    ]),
    F = {
      invH: ['12:00'],
      svAgenda() {},
      ctx: {
        storage: {
          get: async k => (Array.isArray(k) ? new Map(k.filter(x => g.has(x)).map(x => [x, g.get(x)])) : g.get(k)),
          put: async (k, v) => void g.set(k, v),
          delete: async k => void g.delete(k),
          setAlarm: async t => void g.set('al', t),
          deleteAlarm: async () => {},
        },
      },
    };
  await Agenda.agenda.call(F);
  ok(
    g.get('cht') === agora - 400 && g.get('al') < agora + 5000,
    'chefe das 19h que ainda não nasceu não é trocado pelo de amanhã',
  );
  g.delete('cht');
  await Agenda.agenda.call(F);
  ok(g.get('cht') > agora, 'depois de atendido, marca o próximo');

  const P = new Map([
      [1, { uid: 1, cls: 'mago', x: 0, y: 0, hp: 1, heal: 0 }],
      [2, { uid: 2, cls: 'sacerdotisa', x: 1, y: 0, hp: 0.5, heal: 0 }],
      [3, { uid: 3, cls: 'mago', x: 1, y: 1, hp: 0.5, heal: 0 }],
    ]),
    cura = id => Chefe.chefeMsg.call({ to() {}, agiu() {} }, { P }, P.get(id), { uid: id }, { t: 'xr', v: 0.4 }, agora);
  await cura(1);
  ok(P.get(2).hp === 0.5, 'mago não cura o grupo');
  await cura(2);
  ok(P.get(3).hp > 0.8, 'sacerdotisa cura');
}
clearInterval(W.lbT);
process.exit(process.exitCode || 0);
