import '../mundo/viagem.js'; // ordem de carga
import { SORTE } from '../heroi/saque.js';
import { T, pick, ri, D4, cheb } from '../../core/util.js';
import { DG_XP, OURO_DG, POUCO, monStats } from '../../regras/atributos.js';
import { ADMF, CH } from '../../servicos/conta.js';
import { MONSTERS } from '../../dados/monstros.js';
import { DG_NV, dgDif } from '../../dados/dungeons/niveis.js';
import { P, RUN, MONS, now, MAP } from '../../core/estado.js';
import { audioScene, sfx } from '../../motor/audio.js';
import { spr } from '../../motor/carregador.js';
import { tintSheet } from '../../motor/personagem/aparencia.js';
import { FX, efeet, FXP, burst, rnd, onIce, shake, flash } from '../../motor/efeitos/particulas.js';
import { isBlk, face, move, blocked, vendo, ent } from '../mundo/mapas.js';
import { runMon } from '../dungeon/andares.js';
import { monLevel } from '../mundo/viagem.js';
import { hurtPlayer, dmgMon } from './dano.js';
import { log, banner } from '../../interface/base.js';
import { gHost, gSend } from '../../rede/dungeon-grupo.js';
import { passoIA, ataqueIA, pensaIA, alvoIA, recuaIA, golpeIA } from './jeitos.js';
/* ---------------- monstros ---------------- */
/* desenho do monstro (com a cor escolhida no editor ADM, se tiver) */
function monSprite(M) {
  const S = spr(M.spr);
  if (M.cor && S.img) S.img = tintSheet(S.img, M.cor, M.corForca ?? 0.6);
  return S;
}
/* chefe feito de um monstro que não tem golpes de chefe: usa estes */
const GOLPE_CHEFE = [
  { k: 'circle', every: 5000, mult: 1.6, rad: 2 },
  { k: 'ring', every: 9000, mult: 1.8, rad: 3 },
];
const golpesDe = M => M.boss || GOLPE_CHEFE;
function makeMon(key, x, y, boss) {
  const M = runMon(key),
    L = monLevel(),
    s = monStats(key, L, boss, M, RUN && RUN.fi ? RUN.fi.forca : 1),
    dif = RUN ? dgDif(RUN.d.id) : 1;
  s.gold *= dif * OURO_DG;
  s.xp *= dif * (RUN && DG_NV[RUN.d.id] ? DG_XP : 1);
  if (RUN && RUN.d.torre) {
    /* Torre: a força é a do andar; o ganho é 5% do que um monstro do seu nível daria numa dungeon */
    const q = monStats(key, CH.lvl, boss, M);
    s.gold = q.gold * OURO_DG * POUCO;
    s.xp = q.xp * POUCO;
  }
  if (RUN && RUN.d.mina) {
    const q = monStats(key, CH.lvl, boss, M);
    s.gold = q.gold * 1.2 * OURO_DG;
    s.xp = q.xp * 1.2;
  } // na mina o monstro é bem mais forte que você, mas o ouro e a experiência seguem o seu nível
  return ent({
    kind: 'm',
    key,
    M,
    x,
    y,
    lvl: L,
    boss,
    hp: s.mhp,
    mhp: s.mhp,
    atk: s.atk,
    def: s.def,
    gold: s.gold,
    xp: s.xp,
    spr: monSprite(M),
    scale: M.scale || 1,
    fly: M.fly,
    aura: boss ? M.tint || '#ff4d4d' : null,
    anim: 'slash',
    home: { x, y },
    lastStep: now + Math.random() * 600,
    lastAtk: now + 400,
    slow: 0,
    dots: [],
    bossT: boss ? golpesDe(M).map(b => now + b.every * (0.5 + Math.random() * 0.5)) : null,
    dir: 0,
  });
}
/* monstro de elite (v122): de vez em quando um nasce maior, com aura, bem mais forte e com mais ouro.
   Só nas dungeons comuns, um por vez, e nunca junto com o chefe */
const elitePode = () =>
  !!(
    RUN &&
    !RUN.bossAlive &&
    !RUN.d.torre &&
    !RUN.d.mina &&
    !RUN.d.portal &&
    !RUN.d.caca &&
    !RUN.d.guilda &&
    !RUN.d.evento &&
    RUN.floor % 10 &&
    !MONS.some(m => m.elite)
  );
function viraElite(m) {
  if (m.elite || m.boss) return m;
  m.elite = 1;
  m.mhp *= 6;
  m.hp = m.mhp;
  m.atk *= 1.6;
  m.gold *= 4;
  m.scale = (m.scale || 1) * 1.35;
  m.aura = '#ffd24a';
  m.M = { ...m.M, n: 'Elite · ' + m.M.n };
  return m;
}
/* nas cavernas, perto da entrada aparecem mais os fracos e perto do chefe os fortes. No andar inteiro a conta dá igual */
function escolheMon(x, y) {
  const L = RUN.fi.monstros,
    a = pick(L);
  if (!RUN.fi.cav || !MAP.start || !MAP.boss) return a;
  const b = pick(L),
    f = k => MONSTERS[k].hp * MONSTERS[k].atk,
    i = cheb({ x, y }, { x: MAP.start[0], y: MAP.start[1] }),
    c = cheb({ x, y }, { x: MAP.boss[0], y: MAP.boss[1] }),
    q = i / (i + c || 1);
  if (q > 0.36 && q < 0.64) return a;
  return f(a) < f(b) === q <= 0.36 ? a : b;
}
function spawnMon() {
  if (!RUN || (RUN.bossAlive && MONS.length >= 4)) return;
  if (!MAP || !MAP.spawns || !MAP.spawns.length) return; // mapa sem lugar para nascer: dava erro a cada quadro
  for (let t = 0; t < 12; t++) {
    // sorteia 3 lugares e prefere o mais perto do herói, para a caçada não esvaziar
    const [x, y] = Array.from({ length: P && !RUN.d.mina ? 3 : 1 }, () => pick(MAP.spawns))
      .sort((a, b) => (P ? cheb({ x: a[0], y: a[1] }, P) - cheb({ x: b[0], y: b[1] }, P) : 0))
      .find(q => !blocked(q[0], q[1], null) && (!P || cheb({ x: q[0], y: q[1] }, P) >= 4)) || [-1, -1];
    if (x < 0) continue;
    const novo = makeMon(escolheMon(x, y), x, y, false);
    MONS.push(novo);
    SORTE.nasc++;
    /* online o servidor diz quantos elites nascem (3% de cada monstro); sozinho no aparelho, sorteia aqui */
    if (elitePode() && (SORTE.manda && SORTE.manda() ? SORTE.elite > 0 && SORTE.elite-- : Math.random() < 0.03)) {
      viraElite(novo);
      log('Um monstro de elite apareceu neste andar. Ele é bem mais forte e carrega mais ouro.', 'y');
    }
    return;
  }
}
function spawnBoss() {
  let [x, y] = MAP.boss;
  if (blocked(x, y, null)) {
    const f = findFree(x, y);
    if (f) [x, y] = f;
  }
  const b = makeMon(RUN.fi.chefe, x, y, true);
  MONS.push(b);
  RUN.bossAlive = true;
  RUN.boss = b;
  banner(b.M.n, `Chefe do andar ${RUN.floor}!`);
  flash('#ff2020', 0.2);
  shake(10);
  sfx('boss');
  audioScene();
}
function findFree(x, y) {
  for (let r = 1; r < 6; r++)
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) if (!blocked(x + dx, y + dy, null)) return [x + dx, y + dy];
  return null;
}
/* cada um para num ponto um pouco diferente do quadro, sem encostar em parede: o bando não anda mais em fila certinha (v164) */
const D8 = [...D4, [1, 1], [-1, 1], [1, -1], [-1, -1]],
  folga = (x, y, a, b) => {
    const v = (Math.random() - 0.5) * 0.5;
    return isBlk(x + a * Math.sign(v), y + b * Math.sign(v)) ? 0 : v;
  };
function solto(e, p, dur) {
  /* na diagonal o caminho é mais comprido, então demora mais */
  move(e, p.x, p.y, p.d ? dur * 1.38 : dur, folga(p.x, p.y, 1, 0), folga(p.x, p.y, 0, 1));
}
function stepToward(e, tx, ty, dur, avoid) {
  const d2 = a => (a.x - tx) ** 2 + (a.y - ty) ** 2;
  const o = D8.map(([dx, dy]) => ({ x: e.x + dx, y: e.y + dy, d: dx && dy }))
    .filter(p => !blocked(p.x, p.y, e) && !(p.d && (isBlk(p.x, e.y) || isBlk(e.x, p.y))))
    .sort((a, b) => (avoid ? d2(b) - d2(a) : d2(a) - d2(b)));
  if (o.length && (avoid ? d2(o[0]) > d2(e) : d2(o[0]) < d2(e))) {
    solto(e, o[0], dur);
    return true;
  }
  if (o.length && Math.random() < 0.3) {
    const p = pick(o);
    solto(e, p, dur);
    return true;
  }
  return false;
}
/* quantos passos faltam até o herói, dando a volta em pedra e parede. Uma conta só serve para todos os monstros, e só é refeita
   quando ele muda de quadro. Antes o monstro andava reto e ficava preso atrás da primeira quina */
const VOLTAS = new WeakMap(); // uma conta por pessoa: no grupo o monstro também segue os amigos
function volta(alvo) {
  let V = VOLTAS.get(alvo);
  if (!V) VOLTAS.set(alvo, (V = { M: null, k: '', D: null, R: 12, L: 25 }));
  const k = alvo.x + ',' + alvo.y;
  if (V.M === MAP && V.k === k) return V;
  V.M = MAP;
  V.k = k;
  V.x0 = alvo.x - V.R;
  V.y0 = alvo.y - V.R;
  const D = (V.D = V.D || new Uint8Array(V.L * V.L)).fill(99),
    F = [V.R + V.R * V.L];
  D[F[0]] = 0;
  for (const i of F) {
    const x = i % V.L,
      y = (i / V.L) | 0;
    if (D[i] >= 18) break;
    for (const [a, b] of D4) {
      const X = x + a,
        Y = y + b,
        q = X + Y * V.L;
      if (X < 0 || Y < 0 || X >= V.L || Y >= V.L || D[q] < 99 || isBlk(V.x0 + X, V.y0 + Y)) continue;
      D[q] = D[i] + 1;
      F.push(q);
    }
  }
  return V;
}
function passoRota(m, dur, alvo = P) {
  const V = volta(alvo),
    em = (x, y) => {
      const X = x - V.x0,
        Y = y - V.y0;
      return X < 0 || Y < 0 || X >= V.L || Y >= V.L ? 99 : V.D[X + Y * V.L];
    },
    aqui = em(m.x, m.y);
  if (aqui > 18) return false;
  const o = D8.map(([dx, dy]) => ({ x: m.x + dx, y: m.y + dy, d: dx && dy, n: em(m.x + dx, m.y + dy) }))
    .filter(p => p.n < aqui && !(p.d && (isBlk(p.x, m.y) || isBlk(m.x, p.y))) && !blocked(p.x, p.y, m))
    .sort((a, b) => a.n - b.n)[0];
  if (!o) return false;
  solto(m, o, dur);
  return true;
}
/* vai até alguém dando a volta no que estiver no caminho */
function chegaPerto(e, alvo, dur) {
  return passoRota(e, dur, alvo) || stepToward(e, alvo.x, alvo.y, dur);
}
function updMonsters() {
  for (const m of MONS) {
    if (m.moving && now - m.mt >= m.dur) m.moving = false;
    if (ADMF.freeze) continue;
    if (!m.dummy && onIce(m)) m.slow = Math.max(m.slow, now + 600);
    const M = m.M,
      slow = now < m.slow ? 1.8 : 1,
      d = P && !P.dead && !ADMF.invis ? cheb(m, P) : 99,
      rng = M.range || 1,
      ve = d <= rng && vendo(m, P);
    for (const o of m.dots)
      if (now >= o.next && now < o.end) {
        o.next += o.tick;
        dmgMon(m, o.dmg, { col: o.col, small: 1 });
      }
    m.dots = m.dots.filter(o => now < o.end);
    if (m.hp <= 0 || m.dummy || m.ah) continue;
    if (M.ia) pensaIA(m, d);
    const passo = M.spd * slow * passoIA(m);
    if (!m.moving && !(m.preso > now) && now - m.lastStep >= passo) {
      m.lastStep = now;
      const dur = passo; // um passo emenda no outro, sem parada no meio
      if (d <= 8 && !ve) {
        const q = alvoIA(m, d);
        if ((q !== P && vendo(m, q)) || !passoRota(m, dur)) stepToward(m, q.x, q.y, dur);
      } else if (rng > 1 && (d <= 1 || recuaIA(m, d))) stepToward(m, P.x, P.y, dur, true);
      else if (d > 8 && Math.random() < 0.25) {
        const [dx, dy] = pick(D4);
        if (!blocked(m.x + dx, m.y + dy, m)) solto(m, { x: m.x + dx, y: m.y + dy }, dur * 1.2);
      }
      if (ve) face(m, P);
    }
    if (ve && now - m.lastAtk >= M.aspd * ataqueIA(m)) {
      m.lastAtk = now;
      m.atkT = now;
      face(m, P);
      const p0 = P; // mudou de andar ou voltou para a cidade: o golpe fica para trás
      if (M.ia && golpeIA(m));
      else if (rng > 1) (FXP[M.shot] || FXP.shadowShot)(m, P, null, () => P === p0 && hurtPlayer(m, m.atk));
      else setTimeout(() => P === p0 && hurtPlayer(m, m.atk), 160);
    }
    if (m.boss || m.chefeIv) bossAI(m);
  }
}
/* de longe, com o herói do outro lado do andar, o chefe não acerta ninguém */
const CHEFE_VE = 16;
function bossAI(m, alvo = P) {
  if (!alvo || cheb(m, alvo) > CHEFE_VE) return;
  const G = golpesDe(m.M);
  if (!m.bossT) m.bossT = G.map(b => now + b.every);
  G.forEach((b, i) => {
    if (now < m.bossT[i] || !P || (alvo === P && P.dead)) return;
    m.bossT[i] = now + b.every;
    m.atkT = now;
    const [px, py] = efeet(alvo),
      [bx, by] = efeet(m),
      R = (b.rad || 2) * T;
    if (b.k === 'circle') tele(px, py, R, 1300, m.atk * b.mult, m);
    if (b.k === 'ring') tele(bx, by, R, 1100, m.atk * b.mult, m);
    if (b.k === 'rain')
      for (let k = 0; k < b.n; k++) tele(px + rnd(-110, 110), py + rnd(-70, 70), R, 1200 + k * 90, m.atk * b.mult, m);
    if (b.k === 'summon' && RUN) {
      for (let k = 0; k < b.n && MONS.length < 14; k++) {
        const f = findFree(m.x + ri(-2, 2), m.y + ri(-2, 2));
        if (f) {
          MONS.push(makeMon(pick(RUN.fi.monstros), f[0], f[1], false));
          const [sx, sy] = [f[0] * T + 16, f[1] * T + 26];
          burst(sx, sy, { n: 20, col: [m.aura, '#ffffff'], spd: 90, life: 700, size: 8, up: 60 });
        }
      }
      log(`${m.M.n} invoca reforços!`, 'p');
    }
  });
}
function tele(x, y, r, dur, dmg, m) {
  FX.tele.push({ x, y, r, t: 0, dur, dmg, m: m && m.dez ? m : null });
  /* quem está no grupo também vê a marca no chão e precisa sair dela */
  if (gHost()) gSend({ k: 'tele', f: RUN.floor, x: Math.round(x), y: Math.round(y), r, u: dur, a: dmg });
}
function updTele() {
  for (const t of FX.tele)
    if (t.t >= t.dur && !t.done) {
      t.done = 1;
      FXP.bossBlast(t.x, t.y, t.r);
      if (P && !P.dead) {
        const [px, py] = efeet(P);
        const dx = px - t.x,
          dy = (py - t.y) / 0.55;
        if (dx * dx + dy * dy <= t.r * t.r) hurtPlayer(t.m, t.dmg, true);
      }
    }
  FX.tele = FX.tele.filter(t => !t.done);
}

export {
  passoRota,
  chegaPerto,
  viraElite,
  spawnBoss,
  spawnMon,
  stepToward,
  findFree,
  makeMon,
  updTele,
  updMonsters,
  monSprite,
  bossAI,
};
export function $set_makeMon(v) {
  return (makeMon = v);
}
export function $set_spawnMon(v) {
  return (spawnMon = v);
}
export function $set_spawnBoss(v) {
  return (spawnBoss = v);
}
export function $set_updMonsters(v) {
  return (updMonsters = v);
}
