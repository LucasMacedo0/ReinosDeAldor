/* Faxina diária e lista de erros: só sai o que já foi usado ou venceu.
   Rodar: npx esbuild tools/testes/regras/faxina.mjs --bundle --platform=node --format=esm --outfile=/tmp/faxina.mjs && node /tmp/faxina.mjs */
import { DatabaseSync } from 'node:sqlite';
import { Registro } from '../../../server/duraveis/world/registro.js';
import { schema } from '../../../server/persistencia/esquema.js';
import { diaBR } from '../../../server/comum/numeros.js';

let ruim = 0;
const ok = (n, v) => {
  console.log((v ? 'ok   ' : 'FALHA') + ' ' + n);
  if (!v) ruim++;
};
const db = new DatabaseSync(':memory:'),
  st = (sql, v = []) => ({
    bind: (...a) => st(sql, a),
    run: async () => db.prepare(sql).run(...v),
    first: async () => db.prepare(sql).get(...v) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...v) }),
  }),
  DB = { prepare: s => st(s), batch: async L => Promise.all(L.map(q => q.run())) },
  M = new Map(),
  storage = {
    get: async k => structuredClone(M.get(k)),
    put: async (k, v) => void M.set(k, structuredClone(v)),
    delete: async k => void [].concat(k).forEach(x => M.delete(x)),
    list: async ({ prefix }) => new Map([...M].filter(([k]) => k.startsWith(prefix))),
  },
  W = { ctx: { storage }, env: { DB }, all: () => [[null, { party: 'p9_x' }]], ...Registro };
await schema({ DB });
const t = Date.now(),
  D = 864e5,
  n = (q, ...a) => db.prepare(q).get(...a).n,
  por = (q, ...a) => db.prepare(q).run(...a);

/* erros */
await W.anotaErro({ n: 'Ana', v: '150', o: 'dungeon', e: 'FPS baixo: 12 · contas 3.4 ms' });
await W.anotaErro({ n: 'Bia', v: '150', o: 'cidade', e: 'FPS baixo: 9 · contas 5 ms' });
await W.anotaErro({ n: 'Ana', v: '150', o: 'dungeon', e: 'x is not defined' });
let L = await W.listaErros();
ok('o mesmo erro soma na conta em vez de repetir a linha', L.length === 2 && L[1].q === 2 && L[1].n === 'Bia');
for (let i = 0; i < 500; i++) W.falha('laço', new Error('quebrou'));
await new Promise(r => setTimeout(r, 20));
L = await W.listaErros();
ok('erro do servidor em laço grava uma vez só', L[0].n === 'Servidor' && L[0].q === 1 && L.length === 3);
M.get('errs').push({ t: 1, n: 'Velho', v: '143', o: 'dungeon', e: 'RUN is not defined' });
L = await W.listaErros();
ok(
  'linha antiga, sem chave, também pode ser apagada',
  (await W.apagaErros(L[3].k)) === 1 && (await W.listaErros()).length === 3,
);
ok('apagar um deixa os outros', (await W.apagaErros(L[1].k)) === 1 && (await W.listaErros()).length === 2);
ok('apagar todos não deixa nada guardado', (await W.apagaErros('')) === 2 && !M.has('errs'));

/* faxina */
const g = (u, usado, ts) => por('INSERT INTO grants (user_id, gold, ts, used) VALUES (?, 10, ?, ?)', u, ts, usado);
g(1, 1, t - 40 * D); // usado e velho: sai
g(2, 1, t - 5 * D); // usado há pouco: fica
g(3, 0, t - 20 * D); // ainda não pego: fica
g(4, 0, t - 70 * D); // venceu: sai
for (const [d, ts] of [
  [1, 40],
  [0, 400],
  [1, 3],
])
  por('INSERT INTO flags (user_id, name, what, ts, done) VALUES (1, ?, ?, ?, ?)', 'a', 'b', t - ts * D, d);
for (const [s, ts] of [
  [1, 40],
  [0, 400],
  [1, 3],
])
  por("INSERT INTO presentes (de, nome, para, tipo, item, ts, st) VALUES (1, 'a', 2, 'x', 'y', ?, ?)", t - ts * D, s);
por('INSERT INTO visitas (user_id, dia) VALUES (1, ?), (1, ?)', diaBR(t), diaBR(t) - 90);
por("INSERT INTO sessions (token, user_id, expires) VALUES ('a', 1, ?), ('b', 1, ?)", t - 1, t + D);
por("INSERT INTO users (login, email, pass, salt, adm, created) VALUES ('a', 'a@a', 'x', 'y', 0, 1)");
por(
  "INSERT INTO chars (user_id, id, name, cls, lvl, data, rev, updated) VALUES (1, 'c', 'Ana', 'mago', 9, '{}', 1, 1)",
);
Object.entries({
  g1: { p: 'p1_a', t: t - 2 * D },
  g2: { p: 'p2_b', t },
  gvp1_a: {},
  gvp2_b: {},
  gvp9_x: {},
  pd1_2: { d: diaBR(t) - 1 },
  pd3_4: { d: diaBR(t) },
  ep1: { t: t - 2 * D },
  ep2: { t },
  hf1: t - 2 * D,
  qs1: { m: 1 },
  rw1: { s: 1 },
  svr1: { fe: 1 },
}).forEach(([k, v]) => M.set(k, v));
await W.faxina(t);
ok(
  'prêmio usado e vencido sai; o que ainda pode ser pego fica',
  n('SELECT COUNT(*) AS n FROM grants') === 2 && n('SELECT COUNT(*) AS n FROM grants WHERE user_id IN (2, 3)') === 2,
);
ok(
  'suspeita aberta nunca sai',
  n('SELECT COUNT(*) AS n FROM flags') === 2 && n('SELECT COUNT(*) AS n FROM flags WHERE done = 0') === 1,
);
ok(
  'presente ainda não aceito nunca sai',
  n('SELECT COUNT(*) AS n FROM presentes') === 2 && n('SELECT COUNT(*) AS n FROM presentes WHERE st = 0') === 1,
);
ok(
  'visitas e sessões velhas saem',
  n('SELECT COUNT(*) AS n FROM visitas') === 1 && n('SELECT COUNT(*) AS n FROM sessions') === 1,
);
ok(
  'contas e personagens intactos',
  n('SELECT COUNT(*) AS n FROM users') === 1 && n('SELECT COUNT(*) AS n FROM chars') === 1,
);
ok(
  'grupos vivos ficam e os abandonados saem',
  !M.has('g1') && !M.has('gvp1_a') && M.has('g2') && M.has('gvp2_b') && M.has('gvp9_x'),
);
ok(
  'duelos, eventos e convites de ontem saem; os de hoje ficam',
  !M.has('pd1_2') && M.has('pd3_4') && !M.has('ep1') && M.has('ep2') && !M.has('hf1'),
);
ok('quests, raides e prêmios pendentes intactos', M.has('qs1') && M.has('rw1') && M.has('svr1'));
/* cópia velha guardada: o presente dado depois dela continua contando na restauração */
por("INSERT INTO presentes (de, nome, para, tipo, item, ts, st) VALUES (1, 'a', 2, 'x', 'z', ?, 1)", t - 45 * D);
por(
  "INSERT INTO backups (user_id, char_id, name, lvl, data, created, why) VALUES (1, 'c', 'Ana', 9, '{}', ?, 'x')",
  t - 50 * D,
);
g(1, 1, t - 40 * D);
await W.faxina(t + 60e3);
ok('roda no máximo uma vez por dia', n('SELECT COUNT(*) AS n FROM grants') === 3);
await W.faxina(t + D);
ok('com cópia velha guardada, o presente fica', n("SELECT COUNT(*) AS n FROM presentes WHERE item = 'z'") === 1);
process.exit(ruim ? 1 : 0);
