import '../servicos/nuvem.js'; // ordem de carga
import { today, weekId } from '../core/util.js';
import { RELOGIO } from '../core/relogio.js';
import { diaTxt } from '../compartilhado/dias.js';
import { CH } from '../servicos/conta.js';
import { WEEKLY_POOL, DAILY_POOL } from '../dados/itens.js';
/* ---------------- missões e login ---------------- */
function rollMissions(ch) {
  const L = ch.lvl;
  if (!ch.daily || ch.daily.day !== today()) {
    /* até o nível 500 nenhuma dungeon solta item Raro: a missão de achar três deles não tinha como ser cumprida */
    const pool = DAILY_POOL.filter(p => p.id !== 'd_item' || L >= 500)
      .sort(() => Math.random() - 0.5)
      .slice(0, 4);
    ch.daily = {
      day: today(),
      list: pool.map(p => ({ id: p.id, ev: p.ev, goal: p.n, label: p.t.replace('{n}', p.n), prog: 0, claimed: false })),
    };
  }
  if (!ch.weekly || ch.weekly.week !== weekId()) {
    const pool = [...WEEKLY_POOL].sort(() => Math.random() - 0.5).slice(0, 3);
    ch.weekly = {
      week: weekId(),
      list: pool.map(p => ({ id: p.id, ev: p.ev, goal: p.n, label: p.t.replace('{n}', p.n), prog: 0, claimed: false })),
    };
  }
  if (!ch.login) ch.login = { last: '', streak: 0, claimed: false };
  if (ch.login.last !== today()) {
    const ys = diaTxt(RELOGIO.agora() - 864e5);
    ch.login.streak = ch.login.last === ys ? (ch.login.streak % 7) + 1 : 1;
    ch.login.last = today();
    ch.login.claimed = false;
  }
}
function track(ev, n = 1) {
  if (!CH) return;
  for (const g of [CH.daily, CH.weekly])
    if (g) for (const m of g.list) if (m.ev === ev && !m.claimed) m.prog = Math.min(m.goal, m.prog + n);
}
const missionReward = (ch, weekly) => ({
  gold: Math.floor((150 + ch.lvl * 35) * (weekly ? 8 : 1)),
  gem: weekly ? 3 : 1,
  item: weekly ? 3 : 0,
});

export { track, rollMissions, missionReward };
export function $set_track(v) {
  return (track = v);
}
