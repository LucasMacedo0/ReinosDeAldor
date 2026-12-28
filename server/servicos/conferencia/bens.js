/* Conferência (v158): o que se compra com ouro e não entrava na conta da riqueza. Sem isto dava para escrever no salvamento uma
   casa pronta, a horta aberta ou todas as habilidades, sem gastar nada. Conta 80% do preço: quem comprou nunca passa do limite. */
import { BAITS, CLASSES, MOVEL_P, RARITIES, RODS, SPEC_SKILLS } from '../../regras.js';
import { itensDe } from './itens.js';
import { clampN, num, tem } from './base.js';

/* estação da casa: o nível L custa base × L³ em ouro */
export const ESTACAO = { bigorna: 2000, caldeirao: 1500, fornalha: 1800, altar: 4000, bau: 1000, cama: 1200 };
const CANTEIRO = [0, 0, 0, 0, 2000, 8000, 30000, 120000],
  BICHO = { galinha: 600, ovelha: 3000, vaca: 4500, porco: 9000 },
  SEMENTE = { morango: 300, flor_l: 520, abobora: 1200, raiz_d: 4000, estrela: 25000 };
const HAB = {},
  HAB_NV = {};
for (const L of [...Object.values(SPEC_SKILLS), ...Object.values(CLASSES).map(q => q.skills || [])])
  for (const s of L) {
    HAB[s.id] = Math.round((45 * Math.pow(s.lvl || 1, 1.5)) / 5) * 5;
    HAB_NV[s.id] = s.lvl || 1;
  }

const obj = o => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});

export function bens(c) {
  let v = 0;
  const st = obj(obj(c.house).st);
  for (const k in ESTACAO) {
    const n = clampN(st[k], 0, 5) | 0;
    for (let L = k === 'bau' || k === 'cama' ? 2 : 1; L <= n; L++) v += ESTACAO[k] * L ** 3;
  }
  const f = obj(c.farm);
  for (let i = 4; i < Math.min(8, num(f.open)); i++) v += CANTEIRO[i];
  for (const a of Array.isArray(c.farmA) ? c.farmA : []) if (a && tem(BICHO, a.t)) v += BICHO[a.t];
  for (const k in SEMENTE) v += Math.max(0, num(obj(c.seeds)[k])) * SEMENTE[k];
  v += moveis(c) + vVara(c.rod) / 0.8;
  const isca = obj(c.bait),
    I = BAITS.find(q => q.id === isca.id);
  if (I) v += (Math.max(0, num(isca.n)) * I.preco) / I.qtd;
  /* sem a lista (personagem antigo) = já sabe todas, desde sempre */
  if (c.apr && typeof c.apr === 'object') for (const k in c.apr) if (c.apr[k] && tem(HAB, k)) v += HAB[k];
  /* engaste aberto além dos que o item já traz */
  return v * 0.8 + itensDe(c).reduce((s, i) => s + vaga(i), 0);
}
/* móveis no chão e guardados */
function moveis(c) {
  const H = obj(c.house);
  let v = 0;
  for (const f of Array.isArray(H.furn) ? H.furn : []) if (f && !f.st && tem(MOVEL_P, f.id)) v += MOVEL_P[f.id];
  for (const k in obj(H.stock)) if (tem(MOVEL_P, k)) v += Math.max(0, num(H.stock[k])) * MOVEL_P[k];
  return v;
}
/* a casa nova já vem mobiliada: esses móveis não são ouro que apareceu */
export const mobiliada = (c, ant) => (obj(ant.house).init && obj(ant.house).v34 ? 0 : Math.min(20e3, moveis(c) * 0.8));
/* as varas de pescar compradas até aqui, uma depois da outra */
export const vVara = r => {
  let v = 0;
  for (let i = 1; i <= Math.min(RODS.length - 1, num(r)); i++) v += RODS[i].preco;
  return v * 0.8;
};
const nasceCom = r => (RARITIES[r | 0] || { sock: 0 }).sock;
function vaga(i) {
  let v = 0;
  for (let n = nasceCom(i.r); n < (Array.isArray(i.sock) ? i.sock.length : 0); n++) v += (n + 1) * 40000;
  return v;
}

/* conserta sozinho o que nunca pode existir */
export function bensLimpa(c, ant) {
  /* "já sabe todas" é só de quem é de antes da v36: trocar a lista por nada liberava as dez habilidades */
  if (ant && ant.apr && typeof ant.apr === 'object' && (!c.apr || typeof c.apr !== 'object'))
    c.apr = structuredClone(ant.apr);
  if (c.rod != null) c.rod = Math.floor(clampN(c.rod, 0, RODS.length - 1));
  if (c.bait && (typeof c.bait !== 'object' || !BAITS.some(q => q.id === c.bait.id))) c.bait = null;
  const H = obj(c.house);
  if (H.st && typeof H.st === 'object')
    for (const k in H.st) {
      if (!tem(ESTACAO, k)) delete H.st[k];
      else H.st[k] = clampN(H.st[k], 0, 5) | 0;
    }
  if (c.farm && typeof c.farm === 'object') {
    c.farm.open = Math.floor(clampN(c.farm.open, 4, 8));
    if (Array.isArray(c.farm.plots) && c.farm.plots.length > 8) c.farm.plots.length = 8;
  }
  if (Array.isArray(c.farmA)) c.farmA = c.farmA.filter(a => a && tem(BICHO, a.t)).slice(0, 14);
  if (c.seeds && typeof c.seeds === 'object')
    for (const k in c.seeds) c.seeds[k] = Math.floor(clampN(c.seeds[k], 0, 1e5));
  if (c.apr && typeof c.apr === 'object')
    for (const k in c.apr) if (!tem(HAB, k) || HAB_NV[k] > num(c.lvl)) delete c.apr[k];
}
/* passou do limite: o que é novo volta ao que era */
export function bensVolta(c, ant) {
  for (const k of ['farm', 'farmA', 'seeds', 'apr', 'rod', 'bait'])
    if (ant[k] !== undefined) c[k] = structuredClone(ant[k]);
    else delete c[k]; // não tinha nada: o que apareceu também sai
  if (c.house && ant.house && ant.house.st) {
    c.house.st = structuredClone(ant.house.st);
    for (const k of ['furn', 'stock']) if (ant.house[k]) c.house[k] = structuredClone(ant.house[k]);
  }
  const A = new Map(itensDe(ant).map(i => [i.uid + '|' + i.slot, (i.sock || []).length]));
  for (const i of itensDe(c)) {
    const n = Math.max(A.get(i.uid + '|' + i.slot) ?? 0, nasceCom(i.r));
    while (Array.isArray(i.sock) && i.sock.length > n && i.sock[i.sock.length - 1] == null) i.sock.pop();
  }
}
