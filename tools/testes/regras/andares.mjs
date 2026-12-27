/* Andares das dungeons: quem vence no limite da força avança, e quem declara andar que não venceria continua barrado.
   Rodar: npx esbuild tools/testes/regras/andares.mjs --bundle --platform=node --format=esm --outfile=/tmp/andares.mjs && node /tmp/andares.mjs */
import { ficha } from '../../../server/regras.js';
import { DGN } from '../../../server/servicos/progresso.js';
import { confere } from '../../../server/servicos/conferencia.js';
import { ritmo } from '../../../server/servicos/conferencia/ritmo.js';
import { andarMax } from '../../../server/servicos/progresso.js';

let ruim = 0;
const ok = (n, v) => {
  console.log((v ? 'ok   ' : 'FALHA') + ' ' + n);
  if (!v) ruim++;
};
const tab = k => DGN[k],
  heroi = lvl => ({
    eq: {},
    inv: [],
    look: {},
    set: {},
    pets: { owned: {} },
    wheel: {},
    gold: 0,
    xp: 0,
    cls: 'guerreiro',
    spec: 'furia',
    lvl,
    dv: 97,
    dung: {},
  }),
  sobe = (lvl, k, de, para) => {
    const ant = heroi(lvl),
      c = heroi(lvl);
    ant.dung[k] = de;
    c.dung[k] = para;
    const now = Date.now();
    confere(c, ant, { t: now - 60e3, f: 6, x: 0, w: 0, r4: 0, r5: 0, h: 0 }, now, {
      tab,
      ev: {},
      andarMax: (q, l) => andarMax(q, l, {}),
    });
    return c.dung[k];
  };
for (const k of Object.keys(DGN).filter(k =>
  /^(esgotos|toca|covil|cripta|pantano|minas|gelo|forja|abismo|ninho)$/.test(k),
)) {
  /* herói sem equipamento: acha o último andar que ele vence */
  const lvl = DGN[k][0] + DGN[k][1] * 60,
    fa = ficha(heroi(lvl)),
    da = f => ritmo(fa, lvl, { id: k, f }, tab, {}).ok;
  let F = 0;
  while (F < 58 && da(F + 1)) F++;
  if (F >= 58) {
    ok(`${k}: herói forte sobe do 40 ao 41`, sobe(lvl, k, 40, 41) === 41);
    ok(`${k}: herói forte sobe do 50 ao 51`, sobe(lvl, k, 50, 51) === 51);
  } else {
    if (F) ok(`${k}: vence o andar ${F} no limite e chega ao ${F + 1}`, sobe(lvl, k, F, F + 1) === F + 1);
    ok(`${k}: sem força, não passa do ${F + 1}`, sobe(lvl, k, F + 1, F + 2) === F + 1);
  }
  ok(`${k}: pular 30 andares de uma vez é cortado`, sobe(lvl, k, 1, 31) < 12);
}
process.exit(ruim ? 1 : 0);
