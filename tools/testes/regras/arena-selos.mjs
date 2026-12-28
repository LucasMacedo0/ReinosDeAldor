import { UmPorVez } from '../../../server/duraveis/world/um-por-vez.js';
import { DatabaseSync } from 'node:sqlite';
const R = new URL('../../../server/duraveis/world/', import.meta.url).href;
const { ArenaSobrevivencia, mensagensSobrevivencia } = await import(R + 'sobrevivencia.js');
const { default: _, ...ev } = await import(R + 'eventos.js');
const Fest = Object.values(ev).find(o => o && o.festaDa);
const db = new DatabaseSync(':memory:');
db.exec(
  "CREATE TABLE chars(user_id INT,id TEXT,lvl INT,deleted INT DEFAULT 0,srv TEXT);CREATE TABLE grants(user_id INT,gold REAL,ts INT,cid TEXT,xp REAL);INSERT INTO chars VALUES(1,'a',100,0,'{}'),(1,'b',50,0,NULL),(2,'c',10,0,NULL)",
);
const DB = {
  prepare: s => ({
    bind: (...a) => ({
      first: async () => db.prepare(s).get(...a) ?? null,
      run: async () => ({ meta: { changes: db.prepare(s).run(...a).changes } }),
      all: async () => ({ results: db.prepare(s).all(...a) }),
    }),
  }),
};
const env = [];
const st = new Map();
const W = Object.assign(
  {
    env: { DB },
    ctx: { storage: { get: async k => st.get(k), put: async (k, v) => st.set(k, v), delete: async k => st.delete(k) } },
    info: new Map(),
    coDe: () => null,
    trDe: () => null,
    lbDe: () => null,
    px: { roomOf: () => null, leaveRoom() {}, push() {} },
    muDe: () => null,
    muRecusa() {},
    lbRecusa() {},
    conta() {},
    agenda: async () => {},
    send: (w, o) => w.L.push(o),
  },
  Fest,
  ArenaSobrevivencia,
  UmPorVez,
);
const S = [0, 1].map(() => ({ L: [], deserializeAttachment: () => null, serializeAttachment() {} })),
  A = [
    { uid: 1, name: 'x', cls: 'mago', cid: 'a', lvl: 100 },
    { uid: 2, name: 'y', cls: 'mago', cid: 'c', lvl: 10 },
  ];
W.all = () => S.map((s, i) => [s, A[i]]);
const fim = (id, pos, uid = 1, cid = 'a', mexeu = 1) =>
  W.svFim({
    id,
    jogam: new Map([[uid, { cid }]]),
    m: { fim: [{ id: uid, pos, nome: 'x', abates: 0, bot: 0, mexeu, seg: 200 }] },
  });
const ok = (c, t) => {
  console.log(c ? 'ok  ' : 'FALHOU', t);
  if (!c) process.exitCode = 1;
};
await fim('sv1', 2);
let r = S[0].L.at(-1);
ok(r.selos === 4 && r.hoje === 4, '2º lugar: 4 selos');
await fim('sv2', 1);
r = S[0].L.at(-1);
ok(r.selos === 2 && r.hoje === 6, '1º em seguida: só os 2 que faltavam');
await fim('sv3', 1);
r = S[0].L.at(-1);
ok(r.selos === 0 && r.xp > 0 && r.ouro > 0, 'depois do limite: sem selo, com XP e ouro');
A[0].cid = 'b';
await fim('sv4', 1, 1, 'b');
r = S[0].L.at(-1);
ok(r.selos === 0, 'outro personagem da mesma conta não ganha mais selos');
db.exec("UPDATE chars SET deleted=1 WHERE id='a'");
await fim('sv5', 1, 1, 'b');
ok(S[0].L.at(-1).selos === 0, 'apagar o personagem não zera o limite');
await fim('sv5', 1, 1, 'b');
ok(!S[0].L.at(-1).fe, 'mesma luta não paga duas vezes');
await fim('sv6', 7, 2, 'c', 0);
ok(!S[1].L.at(-1).fe, 'quem ficou parado não ganha');
await fim('sv7', 1, 2, 'c');
ok(S[1].L.at(-1).selos === 6, 'outra conta tem o limite dela');
const o = JSON.parse(db.prepare("SELECT srv FROM chars WHERE id='b'").get().srv);
o.fe.sv[0]--;
db.prepare("UPDATE chars SET srv=? WHERE id='b'").run(JSON.stringify(o));
db.exec("UPDATE chars SET srv='{}' WHERE id='a'");
await fim('sv8', 1, 1, 'b');
ok(S[0].L.at(-1).selos === 6, 'no dia seguinte volta a ganhar');
// fila e luta
const sv = mensagensSobrevivencia.sv,
  save = () => {};
await sv.call(W, { ws: S[0], a: A[0], m: { k: 'entrar' }, t: Date.now(), save });
await sv.call(W, { ws: S[1], a: A[1], m: { k: 'entrar' }, t: Date.now(), save });
ok(W.svInscritos().length === 2, 'dois na mesma fila');
await W.svHora(W.svAb);
ok(W.svDe(1) && W.svDe(1) === W.svDe(2), 'mesma luta');
await sv.call(W, { ws: S[0], a: A[0], m: { k: 'entrar' }, t: Date.now(), save });
ok(!W.svAb, 'quem está lutando não entra em outra');
const p = W.svDe(1).m.P.get(1),
  x0 = p.x;
await sv.call(W, { ws: S[0], a: A[0], m: { k: 'in', x: 9999, y: NaN, a: 1, p: 1, hp: 9999 }, t: 0, save });
ok(p.dx === 1 && p.dy === 0 && p.x === x0 && p.hp === 160, 'comando impossível é cortado');
await sv.call(W, { ws: S[0], a: A[0], m: { k: 'larga' }, t: 0, save });
ok(!W.svDe(1) && W.svDe(2), 'quem sai larga a luta sem prêmio');
clearInterval(W.svT);
clearTimeout(W.svRel);
process.exit(process.exitCode || 0); // o relógio dos eventos fica ligado
