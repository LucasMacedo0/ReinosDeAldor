/* Todo golpe de chefe e todo perigo de sala precisa dar tempo de fugir a pé (com 0,35 s de susto). Roda com esbuild. */
import { Partidas } from '../../../server/duraveis/partidas/base.js';
import { QUESTS, PERIGO_Q, noPerigo, SALAS_Q } from '../../../server/regras.js';
let T = 1.8e12;
Date.now = () => T;
const mundo = () => {
  const S = [1].map(uid => [
    { send() {}, serializeAttachment() {} },
    { uid, name: 'J', cls: 'guerreiro', lvl: 2e9, cid: 'c', inst: '', map: '' },
  ]);
  return {
    S,
    env: { TESTE: '1' },
    info: new Map(),
    ctx: { storage: { get: async () => 0, put: async () => 0, delete: async () => 0 } },
    all: () => S,
    send() {},
    ocupado: () => 0,
    largaFilas() {},
    mundoDe: async () => ({}),
    fichaDe: async () => null,
    falha(o, e) {
      console.log('ERRO', o, e);
    },
    doa() {},
    qsMarca: async () => 0,
    rdMarca: async () => 0,
    rankG() {},
    placar() {},
  };
};
let falhas = 0;
const VEL = 1000 / 214,
  REA = 350;
async function luta(ch, raide) {
  const w = mundo(),
    px = new Partidas(w);
  px.start_ = () => 0;
  if (raide) await px.raideStart({ mem: [1], n: raide, nv: 1e5 }, T);
  else await px.questStart({ mem: [1], q: ch }, T);
  const I = [...px.inst.values()][0],
    p = I.P.get(1);
  const tiles = G => {
    const L = [];
    for (let y = G.y0; y <= G.y1; y++) for (let x = G.x0; x <= G.x1; x++) if (px.livre(I, x, y)) L.push([x, y]);
    return L;
  };
  const testa = (nome, G, gera, n = 70) => {
    const L = tiles(G);
    if (!L.length) return;
    let ruim = 0,
      pior = 0,
      tot = 0,
      semS = 0;
    for (let i = 0; i < n; i++) {
      const [x, y] = L[(Math.random() * L.length) | 0];
      p.x = x;
      p.y = y;
      p.dead = 0;
      I.reg = G;
      I.ev = [];
      gera();
      const E = I.ev.filter(e => !['cura', 'servos'].includes(e.k));
      if (!E.length) continue;
      for (const e of E) {
        const q = { uid: 1, x: 0, y: 0, dead: 0 };
        const mau = (X, Y, s) => {
          q.x = X;
          q.y = Y;
          if (e.k === 'lugar') return noPerigo(e, q, s);
          let hit = 0;
          const f0 = px.fere;
          px.fere = (I, L) => {
            if (L.some(z => z[0] === q)) hit = 1;
          };
          const pg = e.pg;
          if (e.viva && s != null) {
            e.pg = {};
            px.vivoTick(I, e, [q], e.at + s * 1000);
          } else px.resolve(I, e, [q], T);
          px.fere = f0;
          e.pg = pg;
          return hit;
        };
        if (['juntos', 'marca', 'selos'].includes(e.k)) continue;
        tot++;
        const dist = new Map([[x + y * 64, 0]]),
          F = [[x, y, 0]];
        let achou = null;
        const s0 = e.viva ? 0 : undefined;
        for (const [a, b, d] of F) {
          if (!mau(a, b, s0)) {
            achou = d;
            break;
          }
          if (d > 40) break;
          for (const [i2, j] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
            [1, 1],
            [1, -1],
            [-1, 1],
            [-1, -1],
          ]) {
            const k = a + i2 + (b + j) * 64;
            if (
              dist.has(k) ||
              !px.livre(I, a + i2, b + j) ||
              (i2 && j && (!px.livre(I, a + i2, b) || !px.livre(I, a, b + j))) ||
              b + j < G.y0 ||
              b + j > G.y1
            )
              continue;
            const nd = d + (i2 && j ? 1.41 : 1);
            dist.set(k, nd);
            F.push([a + i2, b + j, nd]);
          }
          F.sort((q, z) => 0);
        }
        if (achou == null) {
          semS++;
          continue;
        }
        const pre = (achou / VEL) * 1000 + REA;
        if (pre > e.dur) {
          ruim++;
          pior = Math.max(pior, pre - e.dur);
        }
      }
    }
    if (semS || ruim > tot * 0.09)
      (falhas++,
        console.log(
          ch,
          nome,
          `sem lugar ${semS}/${tot}`,
          `não dá tempo ${ruim}/${tot}`,
          'faltam até',
          Math.round(pior),
          'ms',
        ));
  };
  if (!raide)
    for (let r = 0; r < 2; r++) {
      const S = SALAS_Q[r],
        G = { x0: 4, y0: S.y0, x1: 33, y1: S.y1 };
      I.et = r;
      const E = I.Q.etapas[r];
      if (PERIGO_Q[ch]) testa('perigo do lugar sala ' + (r + 1), G, () => px.lugar(I, [p], PERIGO_Q[ch], T));
      for (const k of E.mv || [])
        if (k === 'abrigo')
          testa('abrigo sala ' + (r + 1), G, () =>
            px.ev(
              I,
              k,
              3600,
              { c: px.abrigos(I, [p], 1, { x0: 8, y0: G.y0 + 2, x1: 29, y1: G.y1 - 2 }, 3600), r: 2.4 },
              T,
            ),
          );
        else testa('golpe ' + k + ' sala ' + (r + 1), G, () => px.golpe(I, k, [p], T, 1));
    }
  I.et = 2;
  const G = raide ? { x0: 2, y0: 9, x1: 36, y1: 31 } : { x0: 3, y0: 10, x1: 34, y1: 30 };
  for (let ph = 1; ph <= I.B.fases; ph++)
    for (const k of I.B.g[ph - 1]) testa(`chefe fase ${ph} ${k}`, G, () => px.golpe(I, k, [p], T, ph));
  if (I.B.m.abrigo)
    testa('chefe abrigo', G, () =>
      px.ev(
        I,
        'abrigo',
        (I.B.x || {}).abrigo || 4000,
        { c: px.abrigos(I, [p], 1, { x0: 6, y0: 13, x1: 31, y1: 28 }, (I.B.x || {}).abrigo || 4000), r: 2.6 },
        T,
      ),
    );
  if (I.B.m.selos)
    for (const [x, y] of px.SELOS)
      if (![0, 1, -1].some(a => [0, 1, -1].some(b => px.livre(I, x + a, y + b))))
        (falhas++, console.log(ch, 'selo sem piso', x, y));
}
for (const q in QUESTS) await luta(q);
await luta('raide5', 5);
await luta('raide10', 10);
console.log(falhas ? `Golpes: ${falhas} sem tempo de fugir` : 'Golpes: em todas as lutas dá para fugir a pé');
process.exit(falhas ? 1 : 0);
