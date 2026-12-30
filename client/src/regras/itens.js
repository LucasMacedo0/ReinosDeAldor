import './atributos.js'; // ordem de carga
import { fmt } from '../core/util.js';
import { itemStats } from './atributos.js';
import { STAT_NAMES } from '../dados/classes/base.js';
import { MATERIALS, SETS, BASE_NAMES, WEAPON_NAMES, AFFIXES, RARITIES, SLOTS, SET_SLOTS } from '../dados/itens.js';
import { dgPorNivel, DG_DROP, dgSorteia } from '../dados/dungeons/niveis.js';
/* ---------------- itens ---------------- */
let UID = Date.now() % 1e7;
/* o material concorda com a peça: "Espada Rúnica", "Perneiras Primordiais" */
const FEMEA = /^(Espada|Maça|Foice|Manopla|Coroa|Couraça|Calças|Grevas|Perneiras|Sandálias|Botas)$/,
  VARIOS = /^(Calças|Grevas|Perneiras|Sandálias|Botas|Escarpes)$/;
function materialDe(base, tier) {
  let m = MATERIALS[tier];
  if (m.startsWith('de ')) return m;
  if (FEMEA.test(base)) m = m.replace(/o$/, 'a');
  return VARIOS.test(base) ? m.replace(/l$/, 'is').replace(/([ao])$/, '$1s') : m;
}
/* raridade: segue a dungeon (o.dg) ou, fora dela, a dungeon do nível do item. A Sorte aumenta a quantidade de itens, não a raridade */
/* sorteio de verdade: no servidor, pick() devolve sempre o primeiro */
const umDe = L => L[Math.floor(Math.random() * L.length)];
function genItem(ilvl, cls, o = {}) {
  const slot = o.slot || (o.set ? umDe(SET_SLOTS) : umDe(SLOTS).id),
    S = SLOTS.find(s => s.id === slot);
  const r = o.r != null ? o.r : dgSorteia(o.dg && DG_DROP[o.dg] ? o.dg : dgPorNivel(ilvl), o.chefe),
    R = RARITIES[r];
  const main = {};
  for (const st in S.main) {
    const c = S.main[st];
    main[st] =
      st === 'atk'
        ? (5 + ilvl * 1.05) * c * R.mult * (0.9 + Math.random() * 0.2)
        : st === 'def'
          ? (2 + ilvl * 0.5) * c * R.mult * (0.9 + Math.random() * 0.2)
          : st === 'hp'
            ? (6 + ilvl * 1.3) * c * R.mult * (0.9 + Math.random() * 0.2)
            : c * (1 + r * 0.5);
  }
  const aff = [];
  const pool = AFFIXES.filter(a => a.stat !== 'ls' || slot === 'arma').sort(() => Math.random() - 0.5);
  const scale = 1 + Math.log10(ilvl + 1) * 0.35;
  for (let i = 0; i < R.aff; i++) {
    const a = pool[i];
    aff.push({ stat: a.stat, v: +(a.v * (r + 1) * scale * (0.7 + Math.random() * 0.6)).toFixed(2), n: a.n });
  }
  const tier = Math.min(MATERIALS.length - 1, Math.floor(Math.log10(ilvl + 1) * 2.2));
  let base = slot === 'arma' ? WEAPON_NAMES[cls] : umDe(BASE_NAMES[slot]);
  let name = `${base} ${materialDe(base, tier)}`;
  if (aff[0]) name += ' ' + aff[0].n;
  const it = {
    uid: ++UID,
    slot,
    cls,
    r,
    ilvl: Math.floor(ilvl),
    main,
    aff,
    ref: 0,
    sock: Array(R.sock).fill(null),
    set: null,
    name,
  };
  if (o.set) {
    const s = typeof o.set === 'string' ? o.set : umDe(SETS).id;
    it.set = s;
    it.name = `${base} · ${SETS.find(x => x.id === s).n}`;
  }
  return it;
}
/* v109: preço de criar um Mítico no nível L. O ouro acompanha o nível; os materiais sobem mais devagar depois do 100 mil */
function miticoCusto(L) {
  L = Math.max(1, +L || 1);
  const m = L <= 1e5 ? L : 1e5 * Math.pow(L / 1e5, 0.35);
  return {
    gold: Math.round(20000 + L * 900),
    fragmento: 120 + Math.floor(m / 4),
    adamantita: 15 + Math.floor(m / 25),
    mitril: 25 + Math.floor(m / 15),
    cristal: 10 + Math.floor(m / 30),
  };
}
/* v109: o Mítico evolui de 10 mil em 10 mil até 1 milhão, e de 10 em 10 milhões do 10 milhões em diante. Devolve o maior degrau que o nível L permite */
const evoDegrau = L => (L >= 1e7 ? Math.floor(L / 1e7) * 1e7 : Math.min(1e6, Math.floor((+L || 0) / 1e4) * 1e4));
/* preço pela distância: subir aos poucos ou de uma vez dá o mesmo total, sempre abaixo de um Mítico novo */
function evoCusto(de, para) {
  const a = miticoCusto(de),
    b = miticoCusto(para),
    o = {};
  for (const k in b) o[k] = Math.max(k === 'gold' ? 1 : 0, Math.ceil((b[k] - a[k]) * 0.8));
  return o;
}
/* o mesmo item no nível novo: guarda a qualidade de cada atributo, o refino, as gemas e o conjunto */
function evoItem(it, para) {
  const a = Math.max(1, it.ilvl),
    f = { atk: L => 5 + L * 1.05, def: L => 2 + L * 0.5, hp: L => 6 + L * 1.3 },
    e = L => 1 + Math.log10(L + 1) * 0.35,
    grau = L => Math.min(MATERIALS.length - 1, Math.floor(Math.log10(L + 1) * 2.2)),
    base = String(it.name).split(' ')[0],
    main = {};
  for (const k in it.main) main[k] = f[k] ? (it.main[k] * f[k](para)) / f[k](a) : it.main[k];
  return {
    ...it,
    ilvl: para,
    main,
    aff: it.aff.map(q => ({ ...q, v: +((q.v * e(para)) / e(a)).toFixed(2) })),
    sock: [...it.sock],
    name: it.set
      ? it.name
      : String(it.name)
          .replace(materialDe(base, grau(a)), '§')
          .replace(MATERIALS[grau(a)], '§')
          .replace('§', materialDe(base, grau(para))),
  };
}
/* v53: roubo de vida só existe na arma. Nas outras peças antigas ele vira Vida, na mesma força */
function semVampiro(it) {
  if (!it || it.slot === 'arma' || !Array.isArray(it.aff)) return;
  for (const a of it.aff)
    if (a.stat === 'ls') {
      a.stat = 'hp';
      a.v = +((a.v * 4) / 0.6).toFixed(2);
      a.n = 'do Urso';
      if (it.name) it.name = it.name.replace('do Vampiro', 'do Urso');
    }
}
function itemValue(it) {
  return Math.floor((10 + it.ilvl * 2.2) * Math.pow(it.r + 1, 2.1) * (1 + it.ref * 0.2));
}
function itemScore(it) {
  const s = itemStats(it);
  let v = 0;
  for (const k in s.flat)
    v += k === 'atk' ? s.flat[k] * 3 : k === 'def' ? s.flat[k] * 2 : k === 'hp' ? s.flat[k] * 0.3 : s.flat[k] * 400;
  for (const k in s.pct) v += s.pct[k] * (it.ilvl + 10) * 0.4;
  return v;
}
function statLine(stat, v, pct) {
  const n = STAT_NAMES[stat] || stat;
  return pct ? `+${(+v).toFixed(v < 10 ? 1 : 0).replace('.', ',')}% ${n}` : `+${fmt(v)} ${n}`;
}

export { semVampiro, genItem, itemValue, statLine, itemScore, evoItem, evoCusto, evoDegrau, miticoCusto };
