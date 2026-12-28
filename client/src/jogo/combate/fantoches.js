import '../pets/equipamento.js'; // ordem de carga
import { fmt, $ } from '../../core/util.js';
import { CH } from '../../servicos/conta.js';
import { now, MAP, MONS, A } from '../../core/estado.js';
import { isBlk, ent } from '../mundo/mapas.js';
import { findFreeTile } from '../mundo/viagem.js';
/* =====================================================================
   FANTOCHES DE TREINO — bonecos imortais nas cidades para testar dano.
   O medidor mostra dano por segundo, total, maior golpe e acertos.
   Na definição da cidade: fantoches: [[x, y], ...] (vazio = 3 perto do início)
   ===================================================================== */
const DPSM = { t0: 0, last: 0, total: 0, max: 0, hits: 0, crit: 0, log: [] };
function dummySprite() {
  const r = A.extra && A.extra.fantoche;
  return r ? { type: 'obj', img: A.extraAtlas, r } : null;
}
function makeDummy(x, y) {
  const hp = 1e12,
    lvl = CH ? CH.lvl : 1;
  return ent({
    kind: 'm',
    dummy: 1,
    key: 'fantoche',
    M: { n: 'Fantoche de treino', spd: 99999, range: 1 },
    x,
    y,
    lvl,
    hp,
    mhp: hp,
    atk: 0,
    def: 0,
    gold: 0,
    xp: 0,
    spr: dummySprite(),
    scale: 1,
    home: { x, y },
    lastStep: 0,
    lastAtk: 0,
    slow: 0,
    dots: [],
    dir: 0,
  });
}
function spawnDummies(def) {
  let spots = def.fantoches;
  if (!spots) {
    if (def.id !== 'aurora') return;
    const s = MAP.start;
    spots = [];
    const ok = (x, y) => !isBlk(x, y) && !isBlk(x, y + 1) && !isBlk(x, y - 1);
    outer: for (let r = 2; r < 14; r++)
      for (const dy of [r, -r, r + 1])
        for (let dx = -r; dx <= r; dx++) {
          const x = s[0] + dx,
            y = s[1] + dy;
          if ([0, 2, 4].every(k => ok(x + k, y))) {
            spots = [
              [x, y],
              [x + 2, y],
              [x + 4, y],
            ];
            break outer;
          }
        }
  }
  const used = new Set();
  for (const p of spots) {
    const f = findFreeTile(p);
    if (!f || used.has(f + '')) continue;
    used.add(f + '');
    MONS.push(makeDummy(f[0], f[1]));
  }
}
/* chamado pelo dmgMon: registra e mantém o boneco com vida cheia */
function dummyHit(m, v, crit) {
  m.hp = m.mhp;
  if (now - DPSM.last > 6000 || !DPSM.t0) dpsReset();
  if (!DPSM.t0) DPSM.t0 = now;
  DPSM.last = now;
  DPSM.total += v;
  DPSM.hits++;
  if (crit) DPSM.crit++;
  DPSM.max = Math.max(DPSM.max, v);
  DPSM.log.push([now, v]);
  m.wob = now;
}
function dpsReset() {
  Object.assign(DPSM, { t0: 0, last: 0, total: 0, max: 0, hits: 0, crit: 0, log: [] });
}
function dpsTick() {
  const box = $('dpsM');
  if (!box) return;
  const on = DPSM.t0 && now - DPSM.last < 8000 && MAP && MAP.kind !== 'dungeon';
  if (box.hidden === !!on) box.hidden = !on;
  if (!on) return;
  DPSM.log = DPSM.log.filter(e => now - e[0] < 5000);
  const el = Math.max(1, (DPSM.last - DPSM.t0) / 1000),
    avg = DPSM.total / el,
    recent = DPSM.log.reduce((a, e) => a + e[1], 0) / Math.min(5, Math.max(1, (now - DPSM.t0) / 1000));
  $('dpsV').textContent = fmt(recent);
  $('dpsD').innerHTML =
    `<span>Média<b>${fmt(avg)}/s</b></span><span>Total<b>${fmt(DPSM.total)}</b></span><span>Maior golpe<b>${fmt(DPSM.max)}</b></span><span>Acertos<b>${DPSM.hits}</b></span><span>Críticos<b>${DPSM.hits ? Math.round((100 * DPSM.crit) / DPSM.hits) : 0}%</b></span><span>Tempo<b>${el.toFixed(1).replace('.', ',')}s</b></span>`;
}
document.addEventListener('click', e => {
  if (e.target.closest('#dpsR')) dpsReset();
});

export { spawnDummies, dummyHit, dpsTick, makeDummy };
