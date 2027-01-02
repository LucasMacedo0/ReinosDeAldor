/* Partidas por dentro, sem rede: quest, raide e 5×5 com jogadores de mentira. Rodar com esbuild (ver LEIA nas outras). */
import { Partidas } from '../../../server/duraveis/partidas/base.js';
import { QUESTS } from '../../../server/regras.js';

let ok = 0,
  ruim = 0;
const certo = (nome, v, x = '') => (v ? ok++ : (ruim++, console.log('FALHA', nome, x)));
const banco = new Map();
function mundo(ids) {
  const S = ids.map(uid => [
    { send: o => S.msgs.push(JSON.parse(o)), serializeAttachment() {} },
    { uid, name: 'J' + uid, cls: 'guerreiro', lvl: 2e9, cid: 'c' + uid, inst: '', map: '', x: 0, y: 0 },
  ]);
  S.msgs = [];
  return {
    S,
    env: { TESTE: '1' },
    info: new Map(),
    ctx: {
      storage: { get: async k => banco.get(k), put: async (k, v) => void banco.set(k, v), delete: async () => 0 },
    },
    all: () => S,
    send: (ws, o) => ws.send(JSON.stringify(o)),
    ocupado: () => false,
    largaFilas() {},
    mundoDe: async () => ({}),
    fichaDe: async () => null,
    falha: (o, e) => certo('sem erro em ' + o, 0, e.stack),
    doa() {},
    qsMarca: async () => 0,
    rdMarca: async () => 0,
    rankG() {},
    placar() {},
  };
}
const real = Date.now;
let T = 1.8e12;
Date.now = () => T;
async function quest(q, ids = [1]) {
  const w = mundo(ids),
    px = new Partidas(w);
  px.start_ = () => 0;
  await px.questStart({ mem: ids, q }, T);
  const I = [...px.inst.values()][0];
  for (const [, a] of w.S) {
    a.map = I.id;
    const p = I.P.get(a.uid);
    [a.x, a.y] = [p.x, p.y];
    px.pos(a);
  }
  const anda = (ms, faz) => {
    for (let i = 0; i < ms; i += 200) {
      T += 200;
      if (faz) faz();
      px.tick(T);
    }
  };
  const poe = (u, x, y) => {
    const a = w.S.find(([, b]) => b.uid === u)[1],
      p = I.P.get(u);
    a.x = p.x = x;
    a.y = p.y = y;
    p.pb = 16;
    p.pt0 = T;
    px.pos(a);
  };
  return { w, px, I, anda, poe };
}

for (const id of Object.keys(QUESTS)) {
  /* água e buraco */
  const { px, I, w, anda, poe } = await quest(id),
    a = w.S[0][1],
    p = I.P.get(1);
  let agua = null;
  I.rows.forEach((r, y) => y > 33 && [...r].forEach((c, x) => c === '~' && !agua && (agua = [x, y])));
  if (agua) {
    p.x = agua[0];
    p.y = agua[1] + 1;
    p.pb = 16;
    [a.x, a.y] = agua;
    px.pos(a);
    certo(id + ': não fica em cima da água nem do buraco', !(p.x === agua[0] && p.y === agua[1]));
  }
  /* sozinho e sem internet: a quest espera */
  anda(6000);
  const [vx, vy] = px.vaga(I, { x0: 4, y0: 55, x1: 33, y1: 71 }, 0);
  poe(1, vx, vy);
  I.imune = 1;
  anda(3000);
  certo(id + ': a sala abre', !!I.q || I.et > 0, [vx, vy, I.et, I.ob]);
  if (I.q) {
    const et = I.et,
      t0 = I.q.t0,
      n = I.tent;
    p.off = T;
    const T0 = T;
    anda(40e3);
    certo(id + ': 40 s sem internet não recomeça', I.tent === n && I.et === et && !!I.q);
    certo(id + ': o relógio da sala espera', !I.q || Math.abs(I.q.t0 - t0 - (T - T0)) < 400, I.q && I.q.t0 - t0);
    p.off = 0;
  }
  /* placas longe umas das outras, sempre */
  if (QUESTS[id].etapas.some(e => e.t === 'placas' || e.t === 'paginas')) {
    I.reg = { x0: 4, y0: 55, x1: 33, y1: 71 };
    let junto = 0;
    for (let i = 0; i < 40; i++) {
      const L = px.espalha(I, 6, 2);
      L.forEach((q, j) =>
        L.forEach((z, k) => k > j && Math.max(Math.abs(q[0] - z[0]), Math.abs(q[1] - z[1])) < 2 && junto++),
      );
    }
    certo(id + ': placas nunca coladas', !junto, junto);
  }
  /* corredor: o chefe se recupera */
  I.et = 2;
  I.q = null;
  for (const s of [...I.sv.values()]) px.svMorre(I, s);
  px.acorda(I, T);
  I.hp = I.mhp * 0.5;
  poe(1, 18, 35);
  anda(20e3);
  certo(id + ': o chefe se recupera com todos no corredor', I.hp > I.mhp * 0.5, I.hp / I.mhp);
  /* selos do chefe em chão de verdade */
  if (I.B.m.selos)
    certo(
      id + ': dá para pisar em todos os selos',
      px.SELOS.every(([x, y]) =>
        [
          [0, 0],
          [1, 0],
          [-1, 0],
          [0, 1],
        ].some(([a, b]) => px.livre(I, x + a, y + b)),
      ),
    );
}
{
  /* recomeçar em grupo: vida dos monstros volta a contar o grupo */
  const { px, I } = await quest('q1', [1, 2, 3]);
  I.vv = 1;
  px.questZera(I, T);
  certo('recomeço em grupo mantém a força dos monstros', I.vv === I.nj && I.nj > 2, I.vv);
  /* mira: parede segura */
  I.rows = I.rows.map(r => r);
  const y = I.rows.findIndex((r, i) => i > 33 && /\.#+\./.test(r)),
    x = I.rows[y].search(/\.#+\./),
    f = x + I.rows[y].slice(x + 1).search(/\./) + 1;
  certo('tiro não atravessa parede', !px.mira(I, { x, y }, { x: f, y }), [x, f, y]);
}
{
  /* voltar para outro lugar: a posição velha que ainda chega não puxa de volta */
  const { px, I, w } = await quest('q1'),
    p = I.P.get(1),
    a = w.S[0][1];
  p.x = a.x = 18;
  p.y = a.y = 60;
  T += 1000;
  px.leva(p, 16, 69, T);
  px.pos(a);
  certo('posição velha não vale logo depois de voltar', p.x === 16 && p.y === 69, [p.x, p.y]);
}
{
  /* quem volta da queda recebe a vida e a queda de verdade */
  const { px, I, w } = await quest('q1', [1, 2]),
    p = I.P.get(1);
  p.dead = 1;
  p.hp = 0;
  p.off = T;
  w.S.msgs.length = 0;
  px.volta(w.S[0][1], w.S[0][0]);
  const m = w.S.msgs.find(q => q.t === 'xi');
  certo('volta caído', m && m.eu && m.eu.dead === 1 && m.eu.hp === 0, JSON.stringify(m && m.eu));
}
{
  /* v196: antes do sinal do 5×5 ninguém sai de perto da própria base */
  const w = mundo([1, 2]),
    px = new Partidas(w);
  px.batStart({ mem: [1, 2], k: 'batalha', n: 10, am: 1, id: 's1' }, T);
  const I = [...px.inst.values()][0],
    a = w.S[0][1],
    p = I.P.get(1);
  a.map = I.id;
  const [x0] = [p.x];
  for (let i = 0; i < 10; i++) {
    T += 200;
    [a.x, a.y] = [p.time ? 6 : 89, 24];
    px.pos(a);
  }
  certo('5×5: parado na base antes do sinal', Math.abs(p.x - x0) <= 9, `${x0} -> ${p.x}`);
  T = I.t0 + 100;
  [a.x, a.y] = [x0 + (p.time ? -5 : 5), 24];
  px.pos(a);
  certo('5×5: depois do sinal anda', Math.abs(p.x - x0) === 5, `${x0} -> ${p.x}`);
}
Date.now = real;
console.log(`Partidas por dentro: ${ok} passaram, ${ruim} falharam`);
process.exit(ruim ? 1 : 0);
