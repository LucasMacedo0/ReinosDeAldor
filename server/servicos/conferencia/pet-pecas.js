/* Conferência (v169): equipamento de pet. Só o preço de venda entrava na conta da riqueza, e refinar custa umas cem vezes isso: dava
   para escrever uma peça Mítica +10 no salvamento quase de graça. Aqui a melhoria e a raridade cobram o que custam no jogo. */
import { petCusto } from '../../regras.js';
import { num } from './base.js';

const pecas = c => {
  const P = (c && c.pets) || {};
  return [
    ...(Array.isArray(P.itens) ? P.itens : []),
    ...Object.values(P.owned || {}).flatMap(o => Object.values((o && o.eq) || {})),
  ].filter(e => e && typeof e === 'object');
};
/* a fusão junta três peças iguais numa da raridade de cima: o "peso" triplica a cada degrau e nunca aumenta sozinho */
const peso = L => L.reduce((s, e) => s + 3 ** num(e.r), 0);
const RITMO = 0.15; // peso por segundo que os monstros soltam, com folga: na dungeon é uns 0,1
const MEDIA = 5.2; // peso médio de um baú de pet

/* devolve o ouro que as peças novas custam. Peça que cai dos monstros não custa: tem uma folga que enche com o tempo */
export function petPecas(c, ant, b, dr) {
  const A = pecas(ant),
    C = pecas(c),
    M = new Map(A.map(e => [e.u, e]));
  let ouro = 0;
  for (const e of C) {
    const a = M.get(e.u),
      r = a ? Math.min(num(a.r), num(e.r)) : num(e.r),
      de = a ? Math.max(0, num(a.ref) - 2 * Math.max(0, num(e.r) - num(a.r))) : 0;
    for (let n = de; n < Math.min(10, num(e.ref)); n++) ouro += petCusto({ r, ref: n }).ouro * 0.6;
  }
  const B = (b.cx = b.cx && typeof b.cx === 'object' ? b.cx : {}),
    livre = Math.min(
      Math.max(250, dr * RITMO),
      (B.pg == null ? 250 : Math.min(num(B.pg), Math.max(250, dr * RITMO))) + dr * RITMO,
    ),
    veio = Math.max(0, peso(C) - peso(A)),
    pago = Math.max(0, veio - livre);
  B.pg = +Math.max(0, livre - veio).toFixed(2);
  return Math.round(ouro + (pago / MEDIA) * (5000 + num(ant.lvl) * 180) * 0.25);
}
