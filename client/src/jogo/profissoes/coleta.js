import '../combate/macro.js'; // ordem de carga
import { RELOGIO } from '../../core/relogio.js';
import { T } from '../../core/util.js';
import { CH } from '../../servicos/conta.js';
import { track } from '../../regras/missoes.js';
import { MATS, profXp, GATHER, matNome } from '../../dados/itens.js';
import { SHOPS_BASE } from '../../dados/lojas.js';
import { now, TX, P, RUN, MAP } from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { burst, rnd, ecen } from '../../motor/efeitos/particulas.js';
import { face } from '../mundo/mapas.js';
import { mineHit } from '../dungeon/minas.js';
import { giveGem } from '../heroi/saque.js';
import { storyEvent } from '../heroi/historia.js';
import { log } from '../../interface/base.js';
import { tpEv } from '../temporada/avisos.js';
const PICKS = [
  null,
  { n: 'Picareta de Cobre', p: 800 },
  { n: 'Picareta de Ferro', p: 6000, lvl: 15 },
  { n: 'Picareta de Prata', p: 40000, lvl: 40 },
  { n: 'Picareta de Mitril', p: 250000, lvl: 90 },
  { n: 'Picareta de Adamantita', p: 1.5e6, lvl: 200 },
];
const pickLv = () => (CH.tools && CH.tools.picareta) || 0;
for (let i = 1; i < PICKS.length; i++)
  SHOPS_BASE.ferramentas.itens.push({
    t: 'tool',
    id: 'picareta',
    nv: i,
    n: PICKS[i].n,
    i: 'mining',
    p: PICKS[i].p,
    pl: 0,
    lvl: PICKS[i].lvl,
    d: `Minera ${i * 12}% mais rápido${i >= 2 ? ` · +${Math.floor(i / 2)} minério por golpe` : ''}${i >= 3 ? ' · mais chance de gemas' : ''}`,
  });
function startGather(n) {
  const G = GATHER[n.k];
  let dur = G.time * Math.max(0.4, 1 - (CH.prof[n.k].l - 1) * 0.01);
  if (n.k === 'min') {
    dur *= 1 - pickLv() * 0.12;
    if (MAP.kind === 'city' && !RUN) CH.afkMine = { t: RELOGIO.agora(), city: CH.city };
  }
  P.gather = { n, t0: now, dur };
  face(P, n);
  P.atkT = now;
}
function updGather() {
  const g = P.gather;
  if (P.moving || (P.path && P.path.length)) {
    P.gather = null;
    if (CH.afkMine) CH.afkMine = null;
    return;
  }
  if (now - P.atkT > 700) P.atkT = now;
  if (now - g.t0 >= g.dur) {
    const G = GATHER[g.n.k],
      pr = CH.prof[g.n.k];
    if (g.n.ore) {
      mineHit(g.n);
      pr.x += 10 + (RUN ? RUN.floor * 3 : 0);
      while (pr.x >= profXp(pr.l)) {
        pr.x -= profXp(pr.l);
        pr.l++;
        log(`${G.n} subiu para o nível ${pr.l}!`, 'y');
      }
      track('min');
      tpEv('minerio');
      sfx('mine');
      g.t0 = now;
      return;
    }
    const got = G.drops.filter(([m, ch, l]) => pr.l >= l && Math.random() * 100 < ch).map(([m]) => m);
    const qty = 1 + Math.floor(pr.l / 15) + (g.n.k === 'min' ? Math.floor(pickLv() / 2) : 0);
    for (const m of got) {
      CH.mats[m] = (CH.mats[m] || 0) + qty;
      const [x, y] = ecen(P);
      TX.push({ x: x + rnd(-10, 10), y: y - 46, t: `+${qty} ${matNome(m, qty)}`, c: MATS[m].c, t0: now, small: 1 });
    }
    if (G.gem && Math.random() * 100 < G.gem) giveGem(pr.l >= 30 ? 2 : 1);
    pr.x += 10;
    while (pr.x >= profXp(pr.l)) {
      pr.x -= profXp(pr.l);
      pr.l++;
      log(`${G.n} subiu para o nível ${pr.l}!`, 'y');
    }
    track(g.n.k);
    if (g.n.k === 'min') tpEv('minerio');
    storyEvent('coletar', g.n.k);
    sfx(g.n.k === 'min' ? 'mine' : 'harvest');
    const [x, y] = [g.n.x * T + 16, g.n.y * T + 20];
    burst(x, y, { n: 10, col: [MATS[got[0] || 'ferro'].c, '#ffffff'], spd: 90, life: 500, size: 5, up: 40 });
    g.t0 = now;
  }
}

export { PICKS, pickLv, updGather, startGather };
