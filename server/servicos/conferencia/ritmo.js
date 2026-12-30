/* Conferência: ritmo máximo de experiência e riqueza em cada lugar do jogo. */
import { DG_XP, OURO_DG, POUCO, dgDif, killsNeeded, monStats, xpFor, xpPenalty } from '../../regras.js';
import { num } from './base.js';

export const xpMob = L => xpFor(L) / killsNeeded(L);

/* o herói mata e aguenta os monstros deste lugar? devolve monstros por segundo (0 = não aguenta) */
export function matador(f, L, forca, ajuda) {
  const m = monStats('lobo', Math.max(1, L), false, null, forca),
    S = f.S,
    gente = ajuda > 1; /* ajuda: 1 = aventureiros contratados (força parecida com a do herói), 2 = grupo de verdade */
  const hit = Math.max(m.atk * 0.2, m.atk - S.def * 0.85) / Math.max(1, S.mhp),
    dps = ((f.golpe * S.atk * (1 + ((S.crit / 100) * S.critDmg) / 100) * 1000) / S.aspd) * 9 * (ajuda ? 4 : 1),
    ttk = m.mhp / Math.max(dps * 0.1, dps - m.def);
  if (!gente && hit > 0.6 && ttk > 2) return 0;
  return Math.min(3.2, gente ? 3.2 : 0.6 + 9 / Math.max(0.05, ttk));
}

export const MINA = id => /^mina/.test(id) && id !== 'minas'; // a mina da cidade: desce por escada, sem precisar vencer monstros
const AND = { maxNatal: 2000 };
const CACA = 0.1; // covil: rende 10% (o mesmo número do jogo)

/* nível, rendimento e força dos monstros de um lugar; null = lugar que não existe */
export function lugar(loc, lvl, tab) {
  const q = tab(loc.id);
  if (!q && !['natal', 'guilda', 'estrada', 'portal', 'fora', 'caca'].includes(loc.id) && !MINA(loc.id)) return null;
  const fl = Math.max(1, Math.floor(num(loc.f))),
    L = q
      ? q[0] + (fl - 1) * q[1]
      : loc.id === 'natal'
        ? lvl - 2 + Math.min(fl, AND.maxNatal)
        : loc.id === 'guilda'
          ? lvl
          : loc.id === 'fora' || loc.id === 'caca'
            ? lvl
            : loc.id === 'portal'
              ? lvl + 15
              : lvl + 25,
    dif = loc.id === 'caca' ? CACA : dgDif(loc.id),
    forca = q ? dif * (1 + ((fl - 1) % 10) * 0.06) * (1 + 0.12 * Math.log(1 + Math.floor((fl - 1) / 10))) : 1;
  return { q, L, dif, forca, fl };
}

/* loc = { id, f, g }: dungeon, andar e se está em grupo. tab = nível de cada dungeon */
export function ritmo(f, lvl, loc, tab, ev, ajuda) {
  const o = { x: xpMob(lvl) * 1.3 * 0.35, w: 0, ok: 1, k: 0 }; // na cidade: invasão, missões, pesca
  if (!loc || !loc.id) return o;
  if (loc.id === 'torre') {
    o.x += 3.2 * POUCO * xpMob(lvl) * 1.75 * (1 + (f.xp + 115) / 100) * (ev.xp || 1) * 1.3;
    o.w += 3.2 * POUCO * OURO_DG * (4 + lvl * 1.1) * 2.4 * (1 + (f.ouro + 100) / 100) * (ev.gold || 1);
    return o;
  }
  const lu = lugar(loc, lvl, tab);
  if (!lu) return o;
  const { q, L, dif, forca } = lu;
  /* em grupo a força é de todos, mas o amigo precisa ter pelo menos metade do nível dos monstros */
  const so = ajuda > 1 && f.amigo != null && f.amigo < L * 0.5,
    k = (o.k = matador(f, L, forca, so ? 0 : ajuda));
  if (!k) {
    o.ok = 0;
    return o;
  }
  const pen = xpPenalty(L, lvl);
  o.x +=
    k *
    dif *
    (q ? DG_XP : 1) *
    xpMob(L) *
    1.75 *
    pen *
    (1 + (f.xp + 115) / 100) *
    (ev.xp || 1) *
    (loc.id === 'guilda' ? 2.5 : 1) *
    1.3;
  o.w +=
    k * dif * OURO_DG * (4 + L * 1.1) * 2.4 * (1 + (f.ouro + 100) / 100) * (ev.gold || 1) +
    /* expedição da guilda não dá item: ali só entra ouro */
    (loc.id === 'guilda' ? 0 : k * (10 + 2.2 * L) * 6 * (1 + f.mf / 150) * (ev.drop || 1));
  return o;
}

/* v106: o máximo que o herói junta com o jogo fechado, por segundo. É a conta do jogo (40% do ritmo medido, ou da força) com folga pequena.
   run = { on, x, k, n } medido pelo servidor antes de fechar. Fora da dungeon não há experiência (mineração) */
export function foraMax(f, lvl, loc, tab, ev, run) {
  if (!run || !run.on || !loc || !loc.id) return null;
  const q = tab(loc.id);
  if (!q) return null;
  const L = q[0] + (Math.max(1, Math.floor(num(loc.f))) - 1) * q[1],
    dif = dgDif(loc.id),
    med = run.n >= 2,
    k = Math.max(0.27, med ? num(run.k) * 0.4 : 0) * 1.1,
    xb = 0.27 * dif * DG_XP * xpMob(L) * 1.6 * xpPenalty(L, lvl) * (1 + (f.xp + 115) / 100) * (ev.xp || 1);
  return {
    x: Math.max(xb, med ? num(run.x) * 0.4 * 1.1 : 0),
    w: k * dif * OURO_DG * (4 + L * 1.1) * 1.8 * (1 + (f.ouro + 100) / 100) * (ev.gold || 1),
    i: 40 * (10 + 2.2 * L) * 14,
  };
}
