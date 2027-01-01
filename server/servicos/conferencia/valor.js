/* Conferência: quanto vale, em ouro, tudo o que o personagem tem. */
import { ARM_P, COS_P, FISH, PETS, PRES_T, miticoCusto, petFeedCost, petVenda } from '../../regras.js';
import { clampN, num, tem } from './base.js';
import { bens } from './bens.js';
import { estilo, plantado } from './miudos.js';
import { itensDe } from './itens.js';

/* quanto vale cada coisa, em ouro */
const PRECO = {
  carvao: 6,
  cobre: 12,
  ferro: 24,
  prata: 45,
  ouro: 75,
  mitril: 120,
  cristal: 180,
  adamantita: 450,
  ovo: 25,
  la: 90,
  leite: 80,
  trufa: 420,
  fragmento: 20,
};

for (const f of FISH) PRECO[f.id] = ((f.preco * (f.kg[0] + f.kg[1])) / 2) * 1.6;

/* o item sem as gemas: elas são contadas à parte, pelo nível de quem as tem (riqueza) */
export const vItem = i => (10 + num(i.ilvl) * 2.2) * Math.pow(num(i.r) + 1, 2.1);

const refSoma = [];

{
  let s = 0;
  for (let n = 0; n <= 15; n++) {
    refSoma.push(s);
    s += Math.pow(n + 1, 1.6);
  }
}

export const vRef = i => (60 + num(i.ilvl) * 9) * refSoma[clampN(i.ref, 0, 15) | 0] * 0.4;
const petSoma = [0, 0];

{
  let s = 0;
  for (let n = 1; n <= 1000; n++) {
    s += petFeedCost(n) * 0.9;
    petSoma.push(s);
  }
}

/* v106: o Mítico vale quase o que custa na forja; traje, arma visual, casa e poções também entram na conta */
export const vCusto = o =>
  o.gold +
  o.fragmento * PRECO.fragmento +
  o.adamantita * PRECO.adamantita +
  o.mitril * PRECO.mitril +
  o.cristal * PRECO.cristal;

export const vMit = i => (i.r === 5 ? 0.8 * vCusto(miticoCusto(i.ilvl)) : 0);
const vCasa = [0, 0, 22e3, 13e4, 8e5, 4.5e6];
const vPocao = 15;
export const NV_CASA = [0, 0, 20, 60, 150, 400];

export const profTot = q => {
  const l = clampN(q && q.l, 1, 200) | 0;
  let s = 0;
  for (let n = 1; n < l; n++) s += Math.floor(30 * Math.pow(n, 1.5));
  return s + Math.max(0, num(q && q.x));
};

export const PP = Object.fromEntries(PETS.map(p => [p.id, p.price || 0]));

/* v107: minério vale o preço de venda do nível de quem vende (o mesmo da Durga) */
const ORE = { carvao: 4, cobre: 8, ferro: 12, prata: 25, ouro: 50, mitril: 80, cristal: 60, adamantita: 150 };
export const vMat = (k, L) =>
  tem(ORE, k) ? Math.max(PRECO[k], ORE[k] * (1 + L * 0.05)) : tem(PRECO, k) ? PRECO[k] : 15;
/* gema: cada nível vale 3 do anterior, e o preço acompanha o nível de quem vende, como na venda do jogo (gemVenda). A Mítica vale 5 Imperiais
   e mais o que a Forja de Gemas cobra. v195: era um preço fixo, o do nível 1, e no nível alto uma Imperial saía por quase nada.
   k = "rubi_3" ou só o tamanho */
export function vGema(k, L = 1) {
  const t = clampN(typeof k === 'number' ? k : String(k).split('_')[1], 1, 6) | 0,
    v = Math.max(400, (400 + L * 60) * 0.25) * 3 ** (t - 1);
  return t < 6
    ? v
    : (v * 5) / 3 +
        0.7 * (60000 + 1200 * L + 250 * PRECO.fragmento + 60 * vMat('cristal', L) + 40 * vMat('adamantita', L));
}
const gemasDe = (i, L) => (Array.isArray(i.sock) ? i.sock : []).reduce((s, g) => (g ? s + vGema(g, L) : s), 0);
const PICARETA = [0, 800, 6800, 46800, 296800, 1796800]; // somadas: pular direto para a última saía mais barato
export const PIC_NV = [0, 0, 15, 40, 90, 200];
export const pic = c => clampN(c.tools && c.tools.picareta, 0, 5) | 0;

export function riqueza(c, NV) {
  const LV = Math.max(1, num(NV || c.lvl));
  let v = Math.max(0, num(c.gold)) + 10 * Math.max(0, num(c.fichas));
  for (const i of itensDe(c)) v += vItem(i) + vRef(i) + vMit(i) + gemasDe(i, LV);
  for (const k in c.mats || {}) v += num(c.mats[k]) * vMat(k, LV);
  v += 0.9 * PICARETA[pic(c)];
  for (const k in c.gems || {}) v += num(c.gems[k]) * vGema(k, LV);
  const pt = c.pets || {};
  for (const k in pt.owned || {}) {
    const o = pt.owned[k];
    if (o) {
      v += (tem(PP, k) ? PP[k] : 0) * 0.9 + petSoma[clampN(o.lvl, 1, 1000) | 0];
      for (const e of Object.values(o.eq || {})) if (e) v += petVenda(e);
    }
  }
  for (const e of pt.itens || []) if (e) v += petVenda(e);
  const cs = c.cosm && Array.isArray(c.cosm.owned) ? new Set(c.cosm.owned) : [];
  for (const k of cs) v += k === 'aura_colosso' || !tem(COS_P, k) ? 0 : COS_P[k] * 9;
  const W = c.ward || {};
  for (const k of new Set(Array.isArray(W.o) ? W.o : [])) if (Object.hasOwn(PRES_T, k)) v += PRES_T[k][0] * 9;
  for (const k of new Set(Array.isArray(W.a) ? W.a : [])) if (Object.hasOwn(ARM_P, k)) v += ARM_P[k] * 9;
  return (
    v +
    (vCasa[clampN(c.house && c.house.lvl, 0, 5) | 0] || 0) +
    (Math.max(0, num(c.ph)) + Math.max(0, num(c.pm))) * vPocao +
    bens(c) +
    estilo(c) +
    plantado(c)
  );
}
