/* Conferência (v163): poções, comidas e pergaminhos em uso. O jogo mandava a lista pronta e o servidor só limitava a soma: dava para
   escrever um efeito inventado, aumentar o de verdade ou usar os da guilda e dos eventos sem comprar. Agora cada efeito precisa
   existir, ter a força da receita e uma origem: comprado no servidor, dentro do prazo de quem dá, ou pago em ouro. */
import { EF_CASA, EF_LOJA, EV_USO, RECIPES, SHOP_MARTA } from '../../regras.js';
import { clampN, num } from './base.js';
import { LOJA } from '../guilda.js';
import { conta } from './prazos.js';
import { diaTxt } from '../../../client/src/compartilhado/dias.js';
import { vMat } from './valor.js';

const MIN = 60e3,
  FOLGA = 2 * MIN,
  TETO = 6 * 60 * MIN;
/* nome → { b, min, preco(nível) por dose, e o que mais ele pede } */
const EF = new Map();
for (const prof of ['alquimia', 'culinaria'])
  for (const r of RECIPES[prof])
    if (r.give.buff)
      EF.set(r.n, {
        b: r.give.buff,
        min: r.give.dur / MIN,
        preco: L => Object.entries(r.need).reduce((s, [k, n]) => s + vMat(k, L) * n, 0),
        prof: [prof, r.lvl],
      });
for (const s of SHOP_MARTA) EF.set(s.n, { b: s.buff, min: s.dur / MIN, preco: s.price });
for (const n in EF_LOJA)
  EF.set(n, { b: EF_LOJA[n].b, min: EF_LOJA[n].min, preco: L => EF_LOJA[n].p + EF_LOJA[n].pl * L });
for (const n in EF_CASA)
  EF.set(n, {
    b: EF_CASA[n].b,
    min: EF_CASA[n].min,
    preco: L => EF_CASA[n].p + EF_CASA[n].pl * L,
    caldeirao: EF_CASA[n].l,
  });
for (const q of LOJA) if (q[6].buff) EF.set(q[6].n, { b: q[6].buff, min: 60, guilda: 1 });
const DADO = {
  'Cafezinho da Lia': { b: { xp: 10 }, min: 20, dia: 1 },
  Festa: { b: { xp: 10, gold: 10 }, min: 30, dia: 16 },
  Descansado: { b: { xp: 25, gold: 25 }, min: 30 },
};
for (const n in DADO) EF.set(n, DADO[n]);
const DO_EVENTO = new Set(EV_USO.map(q => q.n));

/* lojas = o que o ADM pôs à venda (nome → efeito) · fu e gu = até quando valem os comprados com selos e na guilda.
   Devolve o ouro que os efeitos novos custam e se alguma coisa mudou */
export function efeitos(c, ant, b, now, { fu = {}, gu = {}, lojas = {}, ft = 0 } = {}) {
  const L = Math.max(1, num(c.lvl)),
    tinha = new Map((Array.isArray(ant.buffs) ? ant.buffs : []).filter(Boolean).map(f => [f.n, num(f.until)])),
    fica = [];
  let custo = 0,
    mudou = 0;
  for (const f of Array.isArray(c.buffs) ? c.buffs : []) {
    const q = EF.get(f.n) || (Object.hasOwn(lojas, f.n) ? lojas[f.n] : null),
      antes = Math.max(now, tinha.get(f.n) || 0);
    if (!q) {
      if (num(f.until) > now) mudou = 1;
      continue;
    }
    /* a força é a da receita. O ADM pode ter mudado a da loja: vale a maior das duas */
    const B = Object.hasOwn(lojas, f.n) ? lojas[f.n].b : {};
    for (const k in f.b) {
      const m = Math.max(num(q.b[k]), num(B[k]));
      if (num(f.b[k]) > m) {
        if (m) f.b[k] = m;
        else delete f.b[k];
        mudou = 1;
      }
    }
    const pago = Math.max(num(gu[f.n]), DO_EVENTO.has(f.n) ? num(fu[f.n]) : 0);
    let ate = Math.min(num(f.until), now + TETO + FOLGA);
    if (ate > antes + 1000 && ate > pago + FOLGA) {
      const novo = ate - Math.max(antes, pago);
      if (q.guilda) ate = Math.max(antes, pago);
      else if (q.dia) {
        /* de graça, mas com conta: um cafezinho por dia, e o bônus de festa só dura o que a festa dá */
        ate = Math.min(ate, now + q.min * MIN + FOLGA);
        /* o bônus de festa só para quem deu a sua ou visitou uma de verdade há pouco */
        if (f.n === 'Festa' && now - Math.max(num(ft), num((c.house || {}).festaT)) > 45 * MIN) ate = antes;
        if (
          ate > antes + 3 * MIN &&
          conta(b, 'e' + (q.dia > 1 ? 'f' : 'l'), diaTxt(now), [diaTxt(now), diaTxt(now - 864e5)], 1, q.dia) > 0
        )
          ate = antes;
      } else if (f.n !== 'Descansado') {
        const nv = q.prof && num(((c.prof || {})[q.prof[0]] || {}).l),
          cal = q.caldeirao && num(((c.house || {}).st || {}).caldeirao);
        if ((q.prof && nv < q.prof[1]) || (q.caldeirao && cal < q.caldeirao)) ate = antes;
        else custo += q.preco(L) * clampN(novo / (q.min * MIN), 0, 40) * 0.6;
      }
    }
    if (ate !== num(f.until)) mudou = 1;
    f.until = ate;
    if (ate > now && Object.keys(f.b).length) fica.push(f);
  }
  if (Array.isArray(c.buffs)) c.buffs = fica;
  return { custo: Math.round(custo), mudou };
}
