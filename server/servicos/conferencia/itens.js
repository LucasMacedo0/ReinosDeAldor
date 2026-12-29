/* Conferência: conserta itens com atributos que não podem existir. */
import { GEMS, RARITIES, SETS, SLOTS } from '../../regras.js';
import { num, tem } from './base.js';

export const SL = new Set(SLOTS.map(s => s.id));
const SETID = new Set(SETS.map(s => s.id));
const GID = new Set(GEMS.map(g => g.id));
const MAIN = Object.fromEntries(SLOTS.map(s => [s.id, s.main]));
const AFX = { atk: 3, hp: 4, def: 3, crit: 1.2, critDmg: 6, aspd: 2, ls: 0.6, xp: 3, gold: 4, mf: 4, cdr: 1.2, sk: 4 };

export function fixItem(it, lvl) {
  // devolve true se precisou corrigir; cada raridade tem o seu próprio limite
  if (!it || typeof it !== 'object' || !SL.has(it.slot)) return true;
  let bad = false;
  const cap = (o, k, m) => {
    const v = +o[k];
    if (!Number.isFinite(v) || v < 0 || v > m * 1.03 + 0.01) {
      o[k] = Number.isFinite(v) && v > 0 ? m : 0;
      bad = true;
    }
  };
  cap(it, 'r', 5);
  it.r = Math.floor(it.r);
  cap(it, 'ref', 15);
  it.ref = Math.floor(it.ref || 0);
  cap(it, 'ilvl', lvl * 1.6 + 80);
  const L = +it.ilvl || 1,
    R = RARITIES[it.r].mult * 1.1,
    M = MAIN[it.slot],
    base = { atk: 5 + L * 1.05, def: 2 + L * 0.5, hp: 6 + L * 1.3 };
  if (!it.main || typeof it.main !== 'object') {
    it.main = {};
    bad = true;
  }
  for (const k in it.main)
    if (tem(M, k)) cap(it.main, k, k === 'crit' ? M[k] * (1 + it.r * 0.5) : base[k] * M[k] * R);
    else {
      delete it.main[k];
      bad = true;
    }
  if (!Array.isArray(it.aff)) it.aff = [];
  if (it.aff.length > Math.max(it.r, 1) + 1) {
    it.aff.length = Math.max(it.r, 1) + 1;
    bad = true;
  }
  const sc = (1 + Math.log10(L + 1) * 0.35) * (it.r + 1) * 1.32;
  it.aff = it.aff.filter(a => a && typeof a === 'object' && tem(AFX, a.stat));
  for (const a of it.aff) {
    if (a.stat === 'ls' && it.slot !== 'arma') {
      a.stat = 'hp';
      a.v = (num(a.v) * 4) / 0.6;
      a.n = 'do Urso';
    }
    cap(a, 'v', AFX[a.stat] * sc);
  }
  if (!Array.isArray(it.sock)) it.sock = [];
  if (it.sock.length > 3) {
    it.sock.length = 3;
    bad = true;
  }
  it.sock = it.sock.map(g => {
    if (g == null) return null;
    const [a, t] = String(g).split('_');
    if (GID.has(a) && /^[1-6]$/.test(t)) return g;
    bad = true;
    return null;
  });
  if (it.set && !SETID.has(it.set)) {
    it.set = null;
    bad = true;
  }
  return bad;
}

export const PET_S = new Set(['arma', 'armadura', 'amuleto']);

/* item novo: atributos extras sem repetir e só quantos a raridade dá */
export function itemNovo(i, lvl) {
  const R = RARITIES[i.r],
    V = {},
    q = i.aff.length;
  i.aff = i.aff.filter(a => (V[a.stat] = (V[a.stat] || 0) + 1) <= (a.stat === 'hp' ? 2 : 1)).slice(0, R.aff);
  const m = Math.max(lvl * 1.6 + 5, Math.min(lvl * 1.6 + 80, lvl * 2.6 + 30));
  let mal = q !== i.aff.length;
  if (num(i.ilvl) > m) {
    i.ilvl = Math.floor(m);
    mal = true;
  }
  if (mal) fixItem(i, lvl);
  return mal;
}

export const itensDe = c =>
  [
    ...(Array.isArray(c.inv) ? c.inv : []),
    ...Object.values(c.eq || {}),
    ...(c.house && Array.isArray(c.house.chest) ? c.house.chest : []),
  ].filter(i => i && typeof i === 'object');

/* item que já existia: raridade, conjunto e atributo principal nascem com ele e nada no jogo muda isso; encantar troca os
   atributos extras, mas nunca passa da quantidade da raridade. L = os itens guardados com a mesma chave. Devolve true se corrigiu */
export function itemVelho(i, L) {
  const igual = a =>
      (a.set || null) === (i.set || null) &&
      Object.keys(i.main || {}).every(k => tem(a.main, k) && num(i.main[k]) <= num(a.main[k]) + 1e-6),
    lim = Math.max(RARITIES[i.r].aff, ...L.map(a => (Array.isArray(a.aff) ? a.aff.length : 0)));
  let mal = false;
  /* folga só para número arredondado, e sempre de volta ao valor guardado: um milésimo a mais por salvamento, salvando sem parar,
     levava qualquer item ao máximo da raridade */
  const perto = L.find(a =>
    Object.keys(i.main || {}).every(k => tem(a.main, k) && num(i.main[k]) <= num(a.main[k]) * 1.001 + 0.01),
  );
  if (perto && !L.some(igual)) for (const k in i.main) i.main[k] = Math.min(num(i.main[k]), num(perto.main[k]));
  if (!L.some(igual)) {
    i.set = L[0].set || null;
    i.main = { ...L[0].main };
    mal = true;
  }
  if (i.aff.length > lim) {
    i.aff.length = lim;
    mal = true;
  }
  return mal;
}

/* os atributos extras mudaram? Devolve o mínimo que isso custa em ouro (o Altar da casa, sem trava; fragmento a 20).
   Atributo repetido que o item não tinha não existe no jogo: volta ao que era */
export function encantou(i, L) {
  const texto = a => (Array.isArray(a) ? a : []).map(q => q.stat + num(q.v).toFixed(1)).join(),
    eu = texto(i.aff);
  if (L.some(a => texto(a.aff) === eu)) return 0;
  const V = {};
  if (i.aff.some(q => (V[q.stat] = (V[q.stat] || 0) + 1) > (q.stat === 'hp' ? 2 : 1))) {
    i.aff = structuredClone(L[0].aff || []);
    return 0;
  }
  return Math.round(((300 + num(i.ilvl) * 20) * (num(i.r) + 1) + 6 * (num(i.r) + 1) * 20) * 0.6);
}

export const chave = i => `${i.uid}|${i.slot}|${Math.floor(num(i.ilvl))}|${i.r}`;
