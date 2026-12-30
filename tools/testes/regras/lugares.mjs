/* quests do Santuário: dá para andar em toda a planta, cabe a brincadeira das placas e todo perigo do lugar tem como escapar */
import { PERIGO_Q, PULOS, QUESTS, SALAS_Q, chefeMapa, noPerigo } from '../../../server/regras.js';
const { QuestSalas } = await import('../../../server/duraveis/partidas/quest-salas.js');
const { QuestDesafios } = await import('../../../server/duraveis/partidas/quest-desafios.js');
const { ChefeServos } = await import('../../../server/duraveis/partidas/chefe-servos.js').then(m => ({
  ChefeServos: Object.values(m).find(v => v && v.vaga),
}));
let ok = 0,
  ruim = 0;
const ve = (n, c) => (c ? ok++ : (ruim++, console.log('FALHA', n)));
for (const id in QUESTS) {
  const Q = QUESTS[id],
    rows = chefeMapa(1, Q.forma, id),
    livre = (x, y) => rows[y] && rows[y][x] && !'#~'.includes(rows[y][x]),
    V = new Set(['18,69']),
    F = [[18, 69]];
  for (const [x, y] of F)
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const k = `${x + a},${y + b}`;
      if (!V.has(k) && livre(x + a, y + b)) V.add(k) && F.push([x + a, y + b]);
    }
  /* os saltos ligam pedaços soltos: sem eles nenhum lugar de fora existe */
  for (const [a, b, c, d] of PULOS[id] || []) {
    ve(`${id} salto em lugar fechado ${a},${b}`, livre(a, b) && livre(c, d));
    if (!V.has(`${c},${d}`)) {
      const G = [[c, d]];
      V.add(`${c},${d}`);
      for (const [x, y] of G)
        for (const [e, f] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const k = `${x + e},${y + f}`;
          if (!V.has(k) && livre(x + e, y + f)) V.add(k) && G.push([x + e, y + f]);
        }
    }
  }
  let solto = 0;
  rows.forEach((r, y) => [...r].forEach((c, x) => livre(x, y) && !V.has(`${x},${y}`) && solto++));
  ve(id + ' tem piso sem ligação: ' + solto, !solto);
  ve(id + ' não chega no chefe', V.has('18,20'));
  ve(id + ' largura', rows.length === 74 && rows.every(r => r.length === 38));
  const alto = chefeMapa(1, Q.forma);
  ve(id + ' mudou a luta do chefe', rows.slice(0, 30).join() === alto.slice(0, 30).join());
  SALAS_Q.slice(0, 2).forEach((S, et) => {
    const piso = [];
    for (let y = S.y0; y <= S.y1; y++) for (let x = 1; x < 37; x++) if (livre(x, y)) piso.push([x, y]);
    ve(id + ' sala pequena', piso.length > 290);
    /* cinco jogadores andando: o perigo é montado mil vezes e cada um precisa alcançar um lugar seguro no tempo do aviso */
    const eu = { ...ChefeServos, ...QuestSalas, ...QuestDesafios, vivos: I => [...I.P.values()], sai: null };
    eu.ev = (I, k, dur, o) => (eu.sai = { k, dur, ...o });
    let preso = 0,
      vazio = 0;
    for (let i = 0; i < 300; i++) {
      const P = Array.from({ length: 5 }, (_, u) => {
          const [x, y] = piso[(Math.random() * piso.length) | 0];
          return { uid: u, x, y };
        }),
        I = { rows, Q, et, reg: { x0: 1, x1: 36, ...S }, P: new Map(P.map(p => [p.uid, p])), sv: new Map(), ev: [] };
      eu.lugar(I, P, PERIGO_Q[id], 0);
      const e = eu.sai,
        passos = Math.floor((e.dur - 400) / 170);
      if ([e.c, e.f, e.l, e.meia, e.gira, e.v, e.z, e.inv].every(v => !v)) vazio++;
      if ((e.c || []).flat().some(n => !Number.isFinite(n))) vazio++;
      for (const p of P) {
        const D = new Map([[p.x + ',' + p.y, 0]]),
          L = [[p.x, p.y]];
        let salvo = false;
        for (const [x, y] of L) {
          const d = D.get(x + ',' + y);
          if (
            ![0, 0.3, 0.6, 0.9, 1.2, 1.5, 1.8, 2.1, 2.4, 2.7, 3].some(s => noPerigo(e, { x, y }, e.gira || e.v ? s : 0))
          ) {
            salvo = true;
            break;
          }
          if (d < passos)
            for (const [a, b] of [
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1],
            ])
              if (livre(x + a, y + b) && !D.has(x + a + ',' + (y + b))) {
                D.set(x + a + ',' + (y + b), d + 1);
                L.push([x + a, y + b]);
              }
        }
        if (!salvo) preso++;
      }
    }
    ve(`${id} sala ${et + 1}: sem saída em ${preso} de 1500`, preso <= 15);
    ve(id + ' perigo sem forma', !vazio);
  });
}
console.log(`Lugares das quests: ${ok} passaram, ${ruim} falharam`);
process.exit(ruim ? 1 : 0);
