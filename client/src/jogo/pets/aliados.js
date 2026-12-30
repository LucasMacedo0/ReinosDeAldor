import '../profissoes/coleta.js'; // ordem de carga
import { D4, pick, cheb } from '../../core/util.js';
import { CH } from '../../servicos/conta.js';
import { PETS, PET_EVOLVE } from '../../dados/itens.js';
import { now, CITIZ, PET, ALLY, P, $set_PET, $set_ALLY } from '../../core/estado.js';
import { ensureSprites } from '../../motor/carregador.js';
import { rnd, part, ecen, burst } from '../../motor/efeitos/particulas.js';
import { boom, HEAD, shot } from '../../motor/efeitos/pecas.js';
import { SPG } from '../../motor/magias/receitas.js';
import { move, blocked, isBlk, ent, face, alcanca } from '../mundo/mapas.js';
import { chegaPerto, findFree } from '../combate/monstros.js';
import { dmgMon, rollDmg } from '../combate/dano.js';
import { nearest } from '../combate/habilidades.js';
import { stepDur } from '../heroi/movimento.js';
import { petSprite, petKeys, petDano, PET_LADO, PET_NV } from './equipamento.js';
import { partySpawn } from '../heroi/grupo.js';
import { olHello } from '../../rede/online.js';
import { petGolpe, petForca } from './lados.js';
/* o pet anda colado no mestre: nunca sai de perto para perseguir. Inimigo encostado leva mordida; mais longe, leva um disparo de energia */
function updPet(a) {
  if (a.moving && now - a.mt >= a.dur) a.moving = false;
  const d = cheb(a, P),
    passo = Math.min(230, typeof stepDur === 'function' ? stepDur() * 0.92 : 230);
  if (d > 5) {
    const f = findFree(P.x, P.y + 1) || [P.x, P.y];
    a.x = a.fx = f[0];
    a.y = a.fy = f[1];
    a.moving = false;
  } else if (!a.moving && d > 1) {
    const x0 = a.x,
      y0 = a.y;
    chegaPerto(a, P, d > 2 ? passo * 0.7 : passo);
    if (a.x === x0 && a.y === y0) {
      a.trv = (a.trv || 0) + 1;
      if (a.trv > 25) {
        a.x = a.fx = P.x;
        a.y = a.fy = P.y;
        a.trv = 0;
      }
    } else a.trv = 0;
  }
  const t = P.tgt && P.tgt.hp > 0 && alcanca(P, P.tgt, 9) && !P.tgt.dead ? P.tgt : nearest(P, 5, 1, m => !m.dummy)[0];
  if (!t || now - a.lastAtk <= 1100 || !petForca()) return;
  a.lastAtk = now;
  a.atkT = now;
  face(a, t);
  const bate = () => {
    if (t.hp > 0 && P) dmgMon(t, rollDmg(petForca() / 100, {}).v, { col: a.aura || '#cfe8ff', small: 1, ls: false });
  };
  if (alcanca(a, t, 1)) {
    setTimeout(() => {
      bate();
      const [x, y] = ecen(t);
      burst(x, y, { n: 6, col: a.aura || '#fff', spd: 100, life: 300, size: 5 });
    }, 150);
    return;
  }
  const pal = PET_PAL[CH.pets.active] || 'arcano';
  shot(a, t, { pal, head: HEAD.orbe(5), spd: 0.5 }, (x, y) => {
    boom(x, y, pal, 'estrela', '', 0.45);
    bate();
  });
}
const PET_PAL = {
  gato: 'lua',
  raposa: 'fogo',
  urso: 'terra',
  fada: 'luz',
  pegaso: 'tempestade',
  dragao: 'draconico',
  rena: 'gelo',
};
function updAllies() {
  for (const a of ALLY) {
    if (a.ah || a.pm) continue;
    if (a.pet) {
      updPet(a);
      continue;
    }
    if (a.moving && now - a.mt >= a.dur) a.moving = false;
    const t = (P.tgt && P.tgt.hp > 0 ? P.tgt : null) || nearest(a, 7, 1, m => !m.dummy)[0];
    if (!a.moving && now - a.lastStep > (a.spd || 300)) {
      a.lastStep = now;
      if (cheb(a, P) > 12) {
        /* ficou para trás: volta para perto do dono */
        const f = findFree(P.x, P.y);
        if (f) [a.x, a.y] = [(a.fx = f[0]), (a.fy = f[1])];
      } else if (t && !alcanca(a, t, a.rng || 1)) chegaPerto(a, t, a.spd || 260);
      else if (!t && cheb(a, P) > 2) chegaPerto(a, P, a.spd || 260);
    }
    if (t && alcanca(a, t, a.rng || 1) && now - a.lastAtk > 1100) {
      a.lastAtk = now;
      a.atkT = now;
      face(a, t);
      const pct = a.pct;
      if (a.orb) {
        const hit = () => {
          if (t.hp > 0) {
            const r = rollDmg(pct / 100, { summ: 1 });
            dmgMon(t, r.v, { col: a.aura, small: 1, ls: false });
          }
        };
        shot(a, t, { pal: a.orb, head: HEAD.orbe(4), spd: 0.32 }, (x, y) => {
          boom(x, y, a.orb, SPG[a.orb] || 'estrela', '', 0.5);
          hit();
        });
      } else
        setTimeout(() => {
          if (t.hp > 0) {
            const r = rollDmg(pct / 100, { summ: !a.pet });
            dmgMon(t, r.v, { col: a.aura || '#cfe8ff', small: 1, ls: false });
            if (a.pet) petGolpe(t);
            const [x, y] = ecen(t);
            burst(x, y, { n: 6, col: a.aura || '#fff', spd: 100, life: 300, size: 5 });
          }
        }, 150);
    }
  }
  if (PET && PET.trail && Math.random() < 0.35) {
    const [x, y] = ecen(PET);
    part({ x: x + rnd(-8, 8), y: y + rnd(-4, 10), vy: rnd(-30, -10), life: 700, s0: rnd(3, 6), col: PET.aura });
  }
  $set_ALLY(ALLY.filter(a => a.pet || a.ah || now < a.end));
}
/* pet: evolui nos níveis de PET_EVOLVE (fica maior, muda de cor e ganha aura) */
function petStage(o) {
  return o ? PET_EVOLVE.filter(l => o.lvl >= l).length : 0;
}
function petForm(p, o) {
  const ev = Math.min(petStage(o), o && o.forma != null ? o.forma : 9);
  return ev;
}
function petName(p, o) {
  if (o && o.lado && +o.lvl >= PET_NV)
    return `${p.n.split(',')[0]} ${PET_LADO[o.lado].n}, ${p.formas ? p.formas[2].split(', ')[1] || p.formas[2] : p.n}`;
  const ev = petForm(p, o);
  return ev && p.formas ? p.formas[ev - 1] : p.n;
}
function spawnPet() {
  if (typeof olHello === 'function') setTimeout(olHello, 0);
  $set_ALLY(ALLY.filter(a => !a.pet));
  $set_PET(null);
  const id = CH.pets.active;
  if (!id) {
    if (typeof partySpawn === 'function') partySpawn();
    return;
  }
  const p = PETS.find(x => x.id === id),
    o = CH.pets.owned[id];
  if (!p || !o) return;
  const ev = petForm(p, o);
  $set_PET(
    ent({
      kind: 'a',
      pet: 1,
      x: P.x,
      y: P.y + 1,
      spr: petSprite(p, o),
      scale: o.lado ? 1.5 : 1.22 + ev * 0.13,
      lado: o.lado || '',
      aura: o.lado ? PET_LADO[o.lado].c : ev ? (p.cores ? p.cores[ev - 1] : '#ffd166') : null,
      trail: ev >= 3,
      pct: petDano(p, o),
      lastAtk: 0,
      lastStep: 0,
      spd: 240,
    }),
  );
  if (isBlk(PET.x, PET.y)) {
    PET.x = P.x;
    PET.y = P.y;
  }
  ALLY.push(PET);
  if (typeof partySpawn === 'function') partySpawn();
  ensureSprites(petKeys(p, o)).then(() => {
    if (PET) PET.spr = petSprite(p, o);
  });
}
function updCitizens() {
  for (const c of CITIZ) {
    if (c.moving && now - c.mt >= c.dur) c.moving = false;
    if (!c.moving && now - c.lastStep > 900 + Math.random() * 1600) {
      c.lastStep = now;
      const [dx, dy] = pick(D4),
        nx = c.x + dx,
        ny = c.y + dy,
        R = c.roam;
      if (nx >= R[0] && nx <= R[2] && ny >= R[1] && ny <= R[3] && !blocked(nx, ny, c)) move(c, nx, ny, 420);
    }
  }
}

export { spawnPet, petForm, petName, updCitizens, updAllies, petStage };
export function $set_updCitizens(v) {
  return (updCitizens = v);
}
