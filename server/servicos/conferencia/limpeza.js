/* Conferência: conserta no personagem o que nunca pode existir, sem olhar o passado. */
import { CLASSES, GEMS as GEMAS_ } from '../../regras.js';
import { CHAVE, clampN, num, tem } from './base.js';
import { PET_S, SL, fixItem } from './itens.js';
import { NV_CASA, PIC_NV, PP, pic } from './valor.js';

/* conserta o que nunca pode existir, sem olhar o passado */
export function limpa(c, now) {
  let n = 0;
  const lvl = Math.max(1, num(c.lvl));
  if (!tem(CLASSES, c.cls)) c.cls = 'guerreiro';
  if (!CLASSES[c.cls].specs.some(s => s.id === c.spec)) c.spec = CLASSES[c.cls].specs[0].id;
  const ok = i => {
    if (!i || typeof i !== 'object' || !SL.has(i.slot)) return false;
    if (fixItem(i, lvl)) n++;
    return true;
  };
  c.inv = (Array.isArray(c.inv) ? c.inv : []).slice(0, 200).filter(ok);
  if (c.house && Array.isArray(c.house.chest)) c.house.chest = c.house.chest.slice(0, 200).filter(ok);
  /* v107: só chaves de verdade, e equipamento de pet dentro das regras antes de contar a riqueza */
  const LG = new Set(GEMAS_.map(g => g.id)),
    obj = k => {
      if (!c[k] || typeof c[k] !== 'object' || Array.isArray(c[k])) c[k] = {};
    };
  obj('mats');
  obj('gems');
  obj('pets');
  obj('wheel');
  obj('prof');
  for (const k of ['cosm', 'ward', 'house', 'tools', 'wheelBy', 'look'])
    if (c[k] != null && (typeof c[k] !== 'object' || Array.isArray(c[k]))) delete c[k]; // texto ou número no lugar de um grupo: o jogo recria
  for (const k in c.mats)
    if (!CHAVE(k)) {
      delete c.mats[k];
      n++;
    }
  for (const k in c.gems) {
    const [a, t] = String(k).split('_');
    if (!LG.has(a) || !/^[1-6]$/.test(t)) {
      delete c.gems[k];
      n++;
    }
  }
  const pecaP = e => {
      if (!e || typeof e !== 'object' || !PET_S.has(e.s)) return false;
      const r = clampN(e.r, 0, 5) | 0,
        f = clampN(e.ref, 0, 10) | 0;
      if (r !== e.r || f !== (e.ref || 0)) n++;
      e.r = r;
      e.ref = f;
      return true;
    },
    PT = c.pets;
  PT.itens = (Array.isArray(PT.itens) ? PT.itens : []).slice(0, 200).filter(pecaP);
  if (!PT.owned || typeof PT.owned !== 'object' || Array.isArray(PT.owned)) PT.owned = {};
  for (const k in PT.owned) {
    const o = PT.owned[k];
    if (!tem(PP, k) || !o || typeof o !== 'object') {
      delete PT.owned[k];
      if (PT.active === k) PT.active = null;
      n++;
      continue;
    }
    o.lvl = clampN(o.lvl, 1, 1000) | 0;
    if (o.eq && typeof o.eq === 'object') {
      for (const s in o.eq)
        if (o.eq[s] && (!PET_S.has(s) || !pecaP(o.eq[s]) || o.eq[s].s !== s)) {
          delete o.eq[s];
          n++;
        }
    } else if (o.eq) delete o.eq;
  }
  if (c.cosm && typeof c.cosm === 'object')
    c.cosm.owned = (Array.isArray(c.cosm.owned) ? c.cosm.owned : []).filter(CHAVE);
  if (c.ward && typeof c.ward === 'object')
    for (const k of ['o', 'a']) c.ward[k] = (Array.isArray(c.ward[k]) ? c.ward[k] : []).filter(CHAVE).slice(0, 400);
  if (c.tools && typeof c.tools === 'object') {
    let p = pic(c);
    while (p > 0 && lvl < PIC_NV[p]) p--;
    if (p !== num(c.tools.picareta)) {
      c.tools.picareta = p;
      n++;
    }
  }
  if (!c.eq || typeof c.eq !== 'object') c.eq = {};
  for (const k in c.eq) {
    const i = c.eq[k];
    if (!i) continue;
    if (!SL.has(k) || i.slot !== k) {
      delete c.eq[k];
      if (ok(i)) c.inv.push(i);
      n++;
    } else ok(i);
  } // cada peça só no seu lugar
  /* poções e comidas: um efeito por nome, no máximo +60% cada (a mais forte do jogo) e +150% somando todos, por 6 horas (o que dá para cozinhar de uma vez) */
  const nomes = new Set(),
    soma = {};
  c.buffs = (Array.isArray(c.buffs) ? c.buffs : [])
    .filter(f => f && f.b && typeof f.b === 'object' && num(f.until) > now - 6e5)
    .filter(f => !nomes.has(String(f.n)) && nomes.add(String(f.n)))
    .slice(0, 12);
  for (const f of c.buffs) {
    f.until = Math.min(num(f.until), now + 6 * 3600e3 + 9e5);
    for (const k in f.b) {
      if (!CHAVE(k)) {
        delete f.b[k];
        continue;
      }
      f.b[k] = Math.min(clampN(f.b[k], 0, 60), 150 - (soma[k] || 0));
      soma[k] = (soma[k] || 0) + f.b[k];
    }
  }
  if (c.house && typeof c.house === 'object' && c.house.lvl != null) {
    let h = clampN(c.house.lvl, 1, 5) | 0;
    while (h > 1 && lvl < NV_CASA[h]) h--;
    if (h !== c.house.lvl) {
      c.house.lvl = h;
      n++;
    }
  }
  for (const k in c.prof || {})
    if (c.prof[k] && typeof c.prof[k] === 'object') {
      c.prof[k].l = clampN(c.prof[k].l, 1, 200) | 0;
      c.prof[k].x = Math.max(0, num(c.prof[k].x));
    }
  return n;
}
