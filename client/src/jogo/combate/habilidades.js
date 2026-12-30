import '../heroi/saque.js'; // ordem de carga
import { cheb, fmt, T, ri } from '../../core/util.js';
import { STATS, calcStats, RITMO } from '../../regras/atributos.js';
import { CH, ADMF } from '../../servicos/conta.js';
import { ALLIES, CLASSES } from '../../dados/classes/base.js';
import { SPEC_SKILLS } from '../../dados/classes/habilidades.js';
import { PVP_POT, PVP_CURA, pvpConta, pvpDano, PVP_CD_CURA, PVP_MP } from '../../dados/balanceamento-pvp.js';
import { $set_goal, P, MONS, now, TX, ZONES, $set_ZONES, dt, ALLY, MAP, RUN } from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { marcaMagia } from '../../motor/efeitos/dissolve.js';
import { spr, ensureSprites } from '../../motor/carregador.js';
import { ecen, ring, efeet, FXP } from '../../motor/efeitos/particulas.js';
import { eColumn } from '../../motor/efeitos/pecas.js';
import { fxOf, SKFX } from '../../motor/magias/receitas.js';
import { raioFx } from '../../motor/magias/arqueira/precisao-tempestade.js';
import { face, alcanca, vendo, blocked, ent, findPath } from '../mundo/mapas.js';
import { stepToward, findFree } from './monstros.js';
import { playerHit, dmgMon, rollDmg } from './dano.js';
import { rumo8 } from '../heroi/movimento.js';
import { ARN } from './arena.js';
import { log } from '../../interface/base.js';
import { TUTS } from '../../interface/entrada/tutorial.js';
import { olSend, OL, olSummon, olAct, lutaValendo } from '../../rede/online.js';
import { gGuest } from '../../rede/dungeon-grupo.js';
import { PT, inBat } from '../../rede/partidas.js';
import { SKDEMO, skOk } from '../heroi/mestres.js';
import { tpEv } from '../temporada/avisos.js';
/* ---------------- habilidades ---------------- */
function specSkills() {
  return (typeof SPEC_SKILLS !== 'undefined' && SPEC_SKILLS[CH.spec]) || CLASSES[CH.cls].skills;
}
/* barra de 10 espaços: a ordem que o jogador montou na tela Habilidades (null = espaço vazio) */
function skillList() {
  const L = specSkills(),
    S = CH.slotsBy && CH.slotsBy[CH.spec];
  if (!S || !S.some(id => L.some(s => s.id === id))) return L;
  return S.map(id => (id ? L.find(s => s.id === id) || null : null));
}
/* custo: sobe com o nível, mas nunca passa de uma fatia da barra (s.mp / 320). Assim a mana dura em qualquer nível e em qualquer classe */
function custoOf(s) {
  if (emLuta()) return ((STATS.mmp * s.mp) / 320) * PVP_MP.custo * RITMO.mana;
  return Math.min(s.mp * (1 + CH.lvl * 0.02), (STATS.mmp * s.mp) / 320) * RITMO.mana;
}
/* a primeira habilidade de todo personagem volta sempre em 1 segundo. No PvP as curas e escudos valem a % inteira, mas demoram mais para voltar */
const ehCura = s =>
  s.k === 'heal' ||
  s.k === 'hot' ||
  s.k === 'shield' ||
  (!!s.heal && s.k !== 'leech') ||
  !!s.healPct ||
  !!(s.b && s.b.regen);
function cdOf(s) {
  const v = 1 + (ADMF.vhab || 0) / 100;
  if (s.lvl === 1) return s.cd / v;
  return (
    (emLuta() && ehCura(s)
      ? s.cd * PVP_CD_CURA
      : (s.lvl === 30 ? RITMO.sup : s.cd * RITMO.cd) * (1 - STATS.cdr / 100)) / v
  );
}
function nearest(from, maxD, n = 1, filter) {
  /* espelhos da quest: o jogo não escolhe reflexo sozinho, só usa o que a pessoa marcou */
  return MONS.filter(
    m => m.hp > 0 && (!(m.falso || m.vero) || m === P.tgt) && alcanca(from, m, maxD) && (!filter || filter(m)),
  )
    .sort((a, b) => cheb(from, a) - cheb(from, b))
    .slice(0, n);
}
function within(cx, cy, rad) {
  const R = rad * T,
    o = { x: Math.floor(cx / T), y: Math.floor((cy - 4) / T) };
  return MONS.filter(m => {
    if (!vendo(o, m)) return false;
    const [x, y] = efeet(m);
    const dx = Math.max(0, Math.abs(x - cx) - (m.rx || 0) * T),
      dy = (y - cy) / 0.7;
    return dx * dx + dy * dy <= R * R;
  });
}
/* demonstração do mestre: o efeito aparece e some logo. Era um jeito de sair dali com escudo, bônus e aliados de graça */
const DEMO_T = 4000;
function castSkill(i, auto) {
  if (!P || P.dead || !CH) return false;
  const s = typeof i === 'object' ? i : skillList()[i];
  if (!s || (!skOk(s) && !SKDEMO)) return false;
  if ((P.cds[s.id] || 0) > now && !SKDEMO) return false;
  if (OL.pvp && ARN && ARN.w0 && !lutaValendo()) return false; // na contagem ninguém gasta habilidade à toa
  const cost = SKDEMO ? 0 : custoOf(s);
  if (P.mp < cost) {
    if (!auto) log('Recurso insuficiente.', 'r');
    return false;
  }
  let t = P.tgt && P.tgt.hp > 0 ? P.tgt : null;
  const R = s.range || 1;
  const needT =
    ['hit', 'dot', 'leech', 'dash', 'aoeT', 'line', 'chain', 'salto', 'marca', 'julg', 'colhe'].includes(s.k) ||
    (s.k === 'multi' && s.same) ||
    (s.k === 'zone' && !s.self) ||
    (s.k === 'aoe' && s.at && CLASSES[CH.cls].range > 1); // quem ataca de longe solta a suprema no alvo, nunca em si mesmo
  if (needT) {
    const t0 = t;
    if (!t || !alcanca(P, t, R)) t = nearest(P, R)[0];
    if (!t) {
      if (!auto) log(t0 && cheb(P, t0) <= R ? 'Tem uma parede no caminho.' : 'Nenhum alvo ao alcance.', 'r');
      return false;
    }
  }
  if (s.k === 'multi' && !s.same && !nearest(P, R).length) {
    if (!auto) log('Nenhum alvo ao alcance.', 'r');
    return false;
  }
  if (s.k === 'aoe' && s.at && (!t || !alcanca(P, t, R))) t = nearest(P, R)[0] || null;
  if (s.k === 'aoe' && auto && !within(...(s.at && t ? efeet(t) : efeet(P)), s.rad).length) return false;
  if (
    s.k === 'summon' &&
    ALLY.filter(a => a.what === s.what).length >= s.max + (['ossos', 'espectral'].includes(CH.spec) ? 1 : 0)
  )
    return false;
  if (auto && (s.k === 'salto' ? cheb(P, t) > 3 : s.k === 'passo' && !nearest(P, 3).length)) return false; // sozinho, o macro só foge quando o inimigo está perto
  P.mp -= ADMF.infmp ? 0 : cost;
  if (!SKDEMO) {
    P.cds[s.id] = ADMF.nocd ? now + 150 : now + cdOf(s);
    (P.cdt = P.cdt || {})[s.id] = P.cds[s.id] - now;
  }
  P.atkT = now;
  TUTS.cast = 1;
  sfx(clsSfx(), 0.8);
  if (t) {
    face(P, t);
    if (!P.tgt) P.tgt = t;
  }
  const o = {
      tag: s.tag,
      exec: s.exec,
      missing: s.missing,
      slow: s.slow,
      longe: s.longe,
      preso: s.preso,
      col: CLASSES[CH.cls].specs.find(x => x.id === s.tag)?.c,
    },
    mult = s.mult || 1,
    fx = fxOf(s);
  const [px, py] = efeet(P),
    seen = []; // "seen" = pontos que os outros jogadores precisam para ver a mesma magia
  switch (s.k) {
    case 'hit':
      seen.push(t);
      fx(P, t, { x: 0, y: 0 }, () => playerHit(t, mult, o), s);
      break;
    case 'dash': {
      seen.push(t);
      const de = ecen(P),
        f = findPath(P.x, P.y, (x, y) => cheb({ x, y }, t) <= 1, 900);
      if (f && f.length && !(P.presoT > now)) {
        const e = f[f.length - 1]; // preso no lugar: bate, mas não sai do quadro
        P.x = P.fx = e.x;
        P.y = P.fy = e.y;
        P.moving = false;
      }
      fx(P, t, { de }, () => playerHit(t, mult, o), s);
      break;
    }
    case 'multi': {
      const ts = s.same ? Array(s.cnt).fill(t) : nearest(P, R, s.cnt);
      if (!s.same && ts.length === 1) while (ts.length < Math.min(s.cnt, 3)) ts.push(ts[0]);
      if (s.same && SKFX[s.id] && s.cnt > 1 && s.id !== 'hp7' && s.id !== 'ap7') {
        seen.push(t);
        fx(P, t, null, null, s);
        ts.forEach((m, k) => setTimeout(() => m.hp > 0 && playerHit(m, mult, o), 90 + k * 75));
        break;
      }
      seen.push(...ts);
      ts.forEach((m, k) =>
        setTimeout(
          () =>
            m.hp > 0 &&
            P &&
            fx(P, m, null, () => playerHit(m, k && !s.same && ts[k] === ts[0] ? mult * 0.5 : mult, o), s),
          k * 90,
        ),
      );
      break;
    }
    case 'chain': {
      let cur = t,
        done = [t],
        sx = ecen(P),
        m2 = mult;
      for (let k = 0; k < s.cnt && cur; k++) {
        seen.push(cur);
        fx(P, cur, { from: sx, k }, null, s);
        {
          const c0 = cur,
            mm = m2;
          setTimeout(() => c0.hp > 0 && playerHit(c0, mm, o), 60 + k * 70);
        }
        m2 *= 0.85;
        sx = ecen(cur);
        cur = MONS.filter(x => x.hp > 0 && !done.includes(x) && alcanca(done[done.length - 1], x, 4))[0];
        if (cur) done.push(cur);
      }
      break;
    }
    case 'line': {
      seen.push(t);
      const c = lineOf(P, t, R),
        L = R * T;
      fx(P, t, c, null, s);
      setTimeout(() => naLinha(c, L, s.larg).forEach(m => playerHit(m, mult, o)), s.espera || 110);
      break;
    }
    case 'julg': {
      seen.push(t);
      fx(P, t, { x: 0, y: 0 }, null, s);
      setTimeout(() => {
        if (!P || P.dead || !MONS.includes(t)) return;
        const c = lineOf(P, t, R),
          H = naLinha(c, R * T, s.larg);
        if (!H.includes(t)) H.push(t);
        H.forEach(m => playerHit(m, mult, o));
      }, JULG_T);
      break;
    }
    case 'salto': {
      seen.push(t);
      const de = ecen(P);
      if (!SKDEMO) fuga(Math.sign(P.x - t.x), Math.sign(P.y - t.y), s.pulo);
      fx(P, t, { de }, () => playerHit(t, mult, o), s);
      break;
    }
    case 'marca':
      seen.push(t);
      fx(
        P,
        t,
        { x: 0, y: 0 },
        () => {
          playerHit(t, mult, { ...o, mk: 1 });
          t.marca = { s, n: 0, ate: now + s.dur, o };
        },
        s,
      );
      break;
    case 'passo': {
      const [ox, oy] = efeet(P),
        de = { x: P.x, y: P.y };
      seen.push(de);
      const hd = rumo8(),
        ini = nearest(P, 3)[0],
        d =
          hd ||
          (ini
            ? [Math.sign(P.x - ini.x), Math.sign(P.y - ini.y)]
            : [
                [0, 1],
                [0, -1],
                [-1, 0],
                [1, 0],
              ][P.dir]);
      if (!SKDEMO) fuga(d[0], d[1], s.pulo);
      const [nx, ny] = efeet(P),
        al = P.tgt && P.tgt.hp > 0 && alcanca(de, P.tgt, R) ? P.tgt : nearest(de, R)[0],
        [cx, cy] = al ? efeet(al) : [ox, oy];
      if (al) seen.push(al);
      fx(P, null, { x: nx, y: ny, de: [ox, oy], chao: [cx, cy] }, null, s);
      P.tb = P.tb.filter(q => q.id !== s.id);
      P.tb.push({ id: s.id, b: s.b, until: now + (SKDEMO ? DEMO_T : s.dur * 1.3) });
      calcStats(CH);
      ZONES.push({
        s: { id: s.id + 'z', rad: s.rad, tick: s.tick, tag: s.tag },
        x: cx,
        y: cy,
        end: now + s.chao,
        next: now + 200,
        o,
        mult,
      });
      break;
    }
    case 'colhe': {
      seen.push(t);
      fx(
        P,
        t,
        { x: 0, y: 0 },
        () => {
          const V = t.dots || [],
            rest = V.reduce((a, d) => a + d.dmg * Math.max(0, Math.ceil((d.end - now) / d.tick)), 0);
          t.dots = [];
          playerHit(t, mult, o);
          if (rest && t.hp > 0) dmgMon(t, rest * s.junta, { col: o.col, dot: 1, crit: 1 });
          const [cx, cy] = efeet(t);
          for (const m of within(cx, cy, s.rad))
            if (m !== t && m.hp > 0) {
              playerHit(m, mult * 0.5, { ...o, aoe: 1 });
              m.dots = m.dots.filter(d => d.id !== 'as1');
              m.dots.push({
                id: 'as1',
                dmg: rollDmg(0.5, { ...o, dot: 1 }).v,
                tick: 1000,
                next: now + 1000,
                end: now + 5050,
                col: o.col,
              });
            }
        },
        s,
      );
      break;
    }
    case 'aoe': {
      const tg = s.at && t,
        [ax, ay] = tg ? efeet(t) : [px, py];
      if (tg) seen.push(t); // magias de área com alvo caem no alvo
      fx(
        P,
        t,
        { x: ax, y: ay },
        () => {
          const hits = within(ax, ay, s.rad);
          hits.forEach(m => {
            const v = playerHit(m, mult, { ...o, aoe: 1 });
            if (s.leech && v && P) P.hp = Math.min(STATS.mhp, P.hp + ((v * s.leech) / 100) * 1);
          });
          if (s.healPct) healP(s.healPct);
        },
        s,
      );
      break;
    }
    case 'aoeT': {
      seen.push(t);
      const [cx, cy] = efeet(t);
      fx(
        P,
        t,
        { x: cx, y: cy },
        () =>
          within(cx, cy, s.rad).forEach(m =>
            playerHit(m, mult * (s.venSe && m.dots && m.dots.length ? s.venSe : 1), { ...o, aoe: 1 }),
          ),
        s,
      );
      break;
    }
    case 'zone': {
      if (t && !s.self) seen.push(t);
      const c = s.self ? null : efeet(t),
        z = { s, x: c ? c[0] : px, y: c ? c[1] : py, self: s.self, end: now + s.dur, next: now + 150, o, mult };
      if (s.caca) z.alvo = t;
      ZONES.push(z);
      fx(P, t, s.caca ? Object.assign(z, { start: 1 }) : { x: z.x, y: z.y, start: 1 }, null, s);
      break;
    }
    case 'dot': {
      seen.push(t);
      const r = rollDmg(mult, { ...o, dot: 1 });
      fx(
        P,
        t,
        null,
        () => {
          if (t.hp > 0) {
            const v0 = t.dots.find(d => d.id === s.id && d.end > now);
            if (s.ini) dmgMon(t, r.v, { col: o.col, dot: 1 });
            if (t.hp <= 0) return;
            t.dots = t.dots.filter(d => d.id !== s.id);
            t.dots.push({
              id: s.id,
              dmg: r.v,
              tick: s.tick,
              next: v0 ? v0.next : now + s.tick,
              end: now + s.dur + 50,
              col: o.col,
            });
          }
        },
        s,
      );
      break;
    }
    case 'leech':
      seen.push(t);
      fx(
        P,
        t,
        null,
        () => {
          const v = playerHit(t, mult, o);
          healP(0, (v * s.heal) / 100);
        },
        s,
      );
      break;
    case 'heal':
      fx(P);
      healP(s.pct);
      break;
    case 'hot':
      fx(P);
      P.tb = P.tb.filter(q => q.id !== s.id);
      P.tb.push({
        id: s.id,
        b: {},
        until: now + (SKDEMO ? DEMO_T : s.dur),
        hot: s.pct,
        tick: s.tick,
        next: now + s.tick,
      });
      break;
    case 'shield':
      P.shield = ((STATS.mhp * s.pct) / 100) * curaMul();
      P.shieldEnd = now + (SKDEMO ? DEMO_T : s.dur);
      fx(P, null, null, null, s);
      break;
    case 'buff':
      fx(P, null, null, null, s);
      if (s.cost) P.hp = Math.max(1, P.hp - (STATS.mhp * s.cost) / 100);
      P.tb = P.tb.filter(q => q.id !== s.id);
      P.tb.push({ id: s.id, b: s.b, raios: s.raios, until: now + (SKDEMO ? DEMO_T : s.dur * 1.3) });
      calcStats(CH);
      break;
    case 'summon': {
      for (let k = 0; k < s.count; k++) {
        const f = findFree(P.x + ri(-1, 1), P.y + ri(-1, 1));
        if (!f) continue;
        const A2 = ALLIES[s.what];
        fx(P, null, { x: f[0] * T + 16, y: f[1] * T + 28 }, null, s);
        const al = ent({
          kind: 'a',
          what: s.what,
          x: f[0],
          y: f[1],
          spr: spr(A2.spr),
          scale: A2.scale,
          aura: A2.tint,
          end: now + (SKDEMO ? DEMO_T : s.dur),
          pct: A2.atkPct,
          rng: A2.rng || 1,
          orb: A2.orb,
          lastAtk: 0,
          lastStep: 0,
          anim: 'slash',
          spd: 300,
        });
        ALLY.push(al);
        ensureSprites([A2.spr]).then(() => (al.spr = spr(A2.spr)));
      }
      break;
    }
  }
  if (typeof olAct === 'function') olAct(s.id, seen);
  return true;
}
/* quem está no caminho de um tiro reto; larg = meia largura em pixels */
function naLinha(c, L, larg = 28) {
  return MONS.filter(m => {
    if (!P || m.hp <= 0 || !vendo(P, m)) return false;
    const [mx, my] = ecen(m),
      u = ((mx - c.sx) * (c.ex - c.sx) + (my - c.sy) * (c.ey - c.sy)) / (L * L);
    if (u < 0 || u > 1) return false;
    const qx = c.sx + (c.ex - c.sx) * u,
      qy = c.sy + (c.ey - c.sy) * u;
    return Math.hypot(Math.max(0, Math.abs(mx - qx) - (m.rx || 0) * T), my - qy) < larg + (m.rx || 0) * 14;
  });
}
/* salto para longe: tenta o lugar mais distante na direção pedida, sem atravessar parede */
function fuga(dx, dy, max) {
  if (P.presoT > now) return false;
  if (!dx && !dy) dy = 1;
  const lados = [
    [dx, dy],
    [dx, 0],
    [0, dy],
    [dx - dy, dy + dx].map(Math.sign),
    [dx + dy, dy - dx].map(Math.sign),
  ].filter(q => q[0] || q[1]);
  for (const [n, a, b] of lados
    .flatMap(([a, b], i) =>
      Array.from({ length: max }, (_, k) => [k + 1, a, b, k + 1 - (i && (a !== dx || b !== dy) ? 1.5 : 0)]),
    )
    .sort((u, v) => v[3] - u[3])) {
    const q = { x: P.x + a * n, y: P.y + b * n };
    if (blocked(q.x, q.y, P) || !vendo(P, q)) continue;
    P.x = P.fx = q.x;
    P.y = P.fy = q.y;
    P.moving = false;
    P.path = null;
    $set_goal(null);
    return true;
  }
  return false;
}
const JULG_T = 900; // mira (650 ms) + voo da flecha gigante
/* a marca do Alvo Marcado: cinco acertos e explode */
function marcaConta(m) {
  const K = m.marca;
  if (!K) return;
  if (now > K.ate) {
    m.marca = null;
    return;
  }
  if (++K.n < 5) {
    sfx('click', 0.3);
    return;
  }
  m.marca = null;
  const [x, y] = efeet(m);
  if (SKFX.ap4x) SKFX.ap4x(P, m, { x, y }, null, K.s);
  setTimeout(() => {
    if (P) within(x, y, K.s.rad).forEach(q => playerHit(q, K.s.fim, { ...K.o, aoe: 1, mk: 1 }));
  }, 120);
}
/* raio extra do Arco Sobrecarregado */
function raioExtra(m) {
  const b = P && P.tb.find(q => q.raios && q.until > now);
  if (!b || !m) return;
  const L = MONS.filter(q => q !== m && q.hp > 0 && !q.dummy && alcanca(m, q, 4))
      .sort((a, c) => cheb(m, a) - cheb(m, c))
      .slice(0, 2),
    o = { tag: CH.spec, col: '#aee6ff' };
  if (!L.length) {
    raioFx(ecen(P), m);
    setTimeout(() => playerHit(m, b.raios * 0.6, o), 60);
    return;
  }
  let de = ecen(m);
  for (const q of L) {
    raioFx(de, q);
    de = ecen(q);
    setTimeout(() => playerHit(q, b.raios, o), 70);
  }
}
function lineOf(a, b, R) {
  const [tx, ty] = ecen(b),
    [sx, sy] = ecen(a),
    an = Math.atan2(ty - sy, tx - sx),
    L = R * T;
  return { sx, sy, ex: sx + Math.cos(an) * L, ey: sy + Math.sin(an) * L, a: an };
}
/* mostra a habilidade de OUTRO jogador (só o visual, sem dano) */
function castVisual(e, s, ts) {
  marcaMagia(ts, s);
  const fx = fxOf(s),
    t = ts[0],
    here = () => {
      const [x, y] = efeet(e);
      return { x, y };
    },
    at = q => {
      const [x, y] = efeet(q);
      return { x, y };
    };
  e.atkT = now;
  if (t) face(e, t);
  if (['hit', 'dot', 'leech'].includes(s.k)) return t && fx(e, t, null, null, s);
  if (s.k === 'dash') return t && fx(e, t, { de: ecen(e) }, null, s);
  if (s.k === 'multi') {
    if (s.same && s.id !== 'hp7' && s.id !== 'ap7') return t && fx(e, t, null, null, s);
    return ts.forEach((m, k) => setTimeout(() => fx(e, m, null, null, s), k * 90));
  }
  if (s.k === 'chain') {
    let from = ecen(e);
    return ts.forEach((m, k) => {
      fx(e, m, { from, k }, null, s);
      from = ecen(m);
    });
  }
  if (s.k === 'line') return t && fx(e, t, lineOf(e, t, s.range || 1), null, s);
  if (s.k === 'aoe') return fx(e, t, s.at && t ? at(t) : here(), null, s);
  if (s.k === 'aoeT' || ['salto', 'marca', 'julg', 'colhe'].includes(s.k))
    return t && fx(e, t, s.k === 'salto' ? { de: ecen(e) } : at(t), null, s);
  if (s.k === 'passo') {
    const de = t ? at(t) : here(),
      al = ts[1] ? at(ts[1]) : de;
    return fx(e, null, { ...here(), de: [de.x, de.y], chao: [al.x, al.y] }, null, s);
  }
  if (s.k === 'zone') {
    const c = s.self || !t ? here() : at(t);
    const z = {
      s,
      e: s.self ? e : null,
      x: c.x,
      y: c.y,
      next: now + 150,
      end: now + s.dur,
      alvo: s.caca ? t : null,
      start: 1,
    };
    fx(e, t, s.caca ? z : { ...c, start: 1 }, null, s);
    RZON.push(z);
    return;
  }
  if (s.k === 'summon') {
    fx(e, null, here(), null, s);
    return typeof olSummon === 'function' && olSummon(e, s);
  }
  fx(e, null, null, null, s);
}
let RZON = [];
function updRZones() {
  for (const z of RZON) {
    if (z.s.caca) zonaCaca(z);
    if (z.s.fim && now >= z.end && !z.fez) {
      z.fez = 1;
      fxOf(z.s)(P, null, { x: z.x, y: z.y, fim: 1 }, null, z.s);
    }
  }
  for (const z of RZON)
    if (now >= z.next && now < z.end) {
      z.next += z.s.tick;
      if (z.e) [z.x, z.y] = efeet(z.e);
      fxOf(z.s)(z.e || P, null, { x: z.x, y: z.y, tick: 1 }, null, z.s);
    }
  RZON = RZON.filter(z => now < z.end);
}
const pvpT = () => (ARN ? Math.max(0, ARN.w0 ? performance.now() - ARN.w0 : now - ARN.start) : 0);
const inPvp = () => !!(typeof OL !== 'undefined' && OL.pvp),
  emLuta = () => inPvp() || !!(typeof ARN !== 'undefined' && ARN && ARN.bot && MAP && MAP.arena);
const pvpReal = () => !!CH && CH._pvp === 2; // poder real: contam o nível, o equipamento, a roda e o pet
/* o golpe entre jogadores, e também contra os robôs da arena (a conta está em js/data/pvpbal.js e é a mesma do servidor) */
const pvpMul = () => pvpDano(CH.spec, pvpReal());
const pvpGolpe = (bruto, atk, def, de, para) => pvpConta(bruto, atk, def, pvpT(), pvpReal() ? de : 0, para);
/* cura e escudo: a % é sempre sobre a vida máxima de verdade. Fora do PvP o bônus de cura do equipamento e da roda soma por cima;
   no PvP vale o que a habilidade diz, mais os efeitos ativos (como Graça Divina); no poder real entra também uma parte do bônus de cura */
const curaMul = () => {
  const luta = emLuta() || (typeof inBat === 'function' && inBat());
  return (1 + (STATS.B.heal * (luta ? (pvpReal() ? PVP_CURA : 0) : 1)) / 100) * (1 + STATS.TB.heal / 100);
};
function healP(pct, flat = 0) {
  if (!P) return;
  const v = ((STATS.mhp * pct) / 100 + flat) * curaMul();
  if (v <= 0) return;
  P.hp = Math.min(STATS.mhp, P.hp + v);
  const [x, y] = ecen(P);
  TX.push({ x, y: y - 34, t: '+' + fmt(v), c: '#86efac', t0: now });
  curaGrupo(pct * curaMul());
}
/* a Sacerdotisa cura também quem é do grupo e está perto: cada aliado recebe um terço da porcentagem, sobre a vida dele */
const CURA_ALI = 1 / 3,
  CURA_RAIO = 8;
function curaGrupo(pct) {
  if (!P || !CH || CH.cls !== 'sacerdotisa' || pct < 0.5) return;
  const f = Math.min(0.35, (pct / 100) * CURA_ALI);
  for (const q of ALLY)
    if ((q.pm || q.ah) && q.hp > 0 && q.hp < q.mhp && cheb(P, q) <= CURA_RAIO) {
      const v = Math.min(q.mhp - q.hp, q.mhp * f);
      q.hp += v;
      curaVista(q, v);
    }
  if (typeof OL !== 'undefined' && OL.on && OL.party.length > 1 && !OL.pvp && !(typeof PT !== 'undefined' && PT))
    olSend({ t: 'cura', v: +f.toFixed(4) });
}
function curaVista(e, v) {
  const [x, y] = ecen(e),
    [fx, fy] = efeet(e);
  TX.push({ x, y: y - 34, t: '+' + fmt(v), c: '#86efac', t0: now });
  eColumn(fx, fy, 22, 90, 'luz', { life: 600 });
}
/* o Tornado Caçador anda atrás do alvo (ou do inimigo mais perto) */
function zonaCaca(z) {
  if (!z.alvo || z.alvo.hp <= 0)
    z.alvo = MONS.filter(m => m.hp > 0)
      .map(m => [m, Math.hypot(...efeet(m).map((v, i) => v - [z.x, z.y][i]))])
      .filter(q => q[1] < 9 * T)
      .sort((a, b) => a[1] - b[1])
      .map(q => q[0])[0];
  if (!z.alvo) return;
  const [x, y] = efeet(z.alvo),
    d = Math.hypot(x - z.x, y - z.y),
    v = (z.s.caca * Math.min(50, dt)) / 1000;
  if (d > 3) {
    z.x += ((x - z.x) / d) * Math.min(v, d);
    z.y += ((y - z.y) / d) * Math.min(v, d);
  }
}
const fixo = m => m.boss || m.dummy || m.rd || m.wb || m.iv || m.bt || m.pvp || m.chefeIv; // quem não pode ser puxado nem preso
function updZones() {
  updRZones();
  for (const z of ZONES) {
    if (z.s.caca) zonaCaca(z);
    if (z.s.fim && now >= z.end && !z.fez) {
      z.fez = 1;
      const zz = z;
      fxOf(z.s)(
        P,
        null,
        { x: z.x, y: z.y, fim: 1 },
        () => within(zz.x, zz.y, zz.s.rad).forEach(m => playerHit(m, zz.s.fim, { ...zz.o, aoe: 1 })),
        z.s,
      );
    }
    if (now >= z.next && now < z.end) {
      z.next += z.s.tick;
      if (z.self) [z.x, z.y] = efeet(P);
      if (z.s.puxa && !(typeof gGuest === 'function' && gGuest())) {
        const tx = Math.floor(z.x / T),
          ty = Math.floor((z.y - 4) / T);
        for (const m of within(z.x, z.y, z.s.rad + 1.6))
          if (!fixo(m) && !m.ah && !m.moving && Math.max(Math.abs(m.x - tx), Math.abs(m.y - ty)) > 0) {
            stepToward(m, tx, ty, 240);
            m.lastStep = now;
          }
      }
      const hitFn = () => {
        within(z.x, z.y, z.s.rad).forEach(m => playerHit(m, z.mult, { ...z.o, aoe: 1, slow: z.s.slow }));
        if (z.s.heal) healP(z.s.heal);
      };
      fxOf(z.s)(P, null, { x: z.x, y: z.y, tick: 1 }, hitFn, z.s);
    }
  }
  $set_ZONES(ZONES.filter(z => now < z.end));
  if (P) {
    for (const b of P.tb)
      if (b.hot && now >= b.next && now < b.until) {
        b.next += b.tick;
        healP(b.hot);
      }
    const n = P.tb.length;
    P.tb = P.tb.filter(b => b.until > now);
    if (P.tb.length !== n) calcStats(CH);
    if (P.shield && now > P.shieldEnd) P.shield = 0;
  }
}
/* som do ataque de cada classe */
function clsSfx() {
  return (
    {
      guerreiro: 'melee',
      guardiao: 'melee',
      arqueira: 'arrow',
      mago: 'fire',
      necromante: 'fire',
      sacerdotisa: 'magic',
      monge: 'melee',
      invocador: 'magic',
    }[CH.cls] || 'melee'
  );
}
function usePot(k, auto) {
  if (!P || P.dead || (P.potCd || 0) > now) return;
  if (RUN && RUN.semPocao) {
    if (!auto) log('Neste andar as poções não funcionam.', 'r');
    return;
  }
  const L = potLuta(),
    tem = L ? L[k] : k === 'h' ? CH.ph : CH.pm;
  if (tem < 1) {
    if (!auto)
      log(
        L ? 'Você já usou todas as poções desta luta.' : k === 'h' ? 'Sem poções de vida.' : 'Sem poções de mana.',
        'r',
      );
    return;
  }
  if (k === 'h' ? P.hp >= STATS.mhp : P.mp >= STATS.mmp) return;
  if (L) {
    L[k]--;
  } else if (k === 'h') CH.ph--;
  else CH.pm--;
  tpEv('pocao_usada');
  if (k === 'h') {
    potCura();
    FXP.heal(P);
    sfx('heal');
  } else {
    P.mp = Math.min(STATS.mmp, P.mp + (STATS.mmp * POT.m) / 100);
    const [x, y] = efeet(P);
    ring(x, y, { r: 40, col: '#5aa0ff', life: 600, fill: 1 });
  }
  P.potCd = now + (!L ? 1200 : noBat() ? POT.cdL : PVP_POT.cd);
}
/* poções: vida e mana em % do total. Na arena, no duelo e no PvP cada um recebe 5 de cada por luta (PVP_POT, em js/data/pvpbal.js);
   na batalha 5×5 são 10 de cada, mais fortes. Nenhuma sai da mochila */
const POT = { h: 35, m: 40, n: 10, cdL: 4000 };
const noBat = () => typeof inBat === 'function' && inBat();
function potLuta() {
  const id = noBat() ? PT : emLuta() ? ARN || OL.pvp : null;
  if (!id) return null;
  const n = noBat() ? POT.n : PVP_POT.n;
  return id.pots || (id.pots = { h: n, m: n });
}
function potCura() {
  const pct = emLuta() && !noBat() ? PVP_POT.h : POT.h,
    v = Math.min(STATS.mhp - P.hp, (STATS.mhp * pct) / 100),
    [x, y] = ecen(P);
  P.hp += v;
  TX.push({ x, y: y - 34, t: '+' + fmt(v), c: '#86efac', t0: now });
  if (noBat()) olSend({ t: 'bl', pot: 1 });
}
function nextTarget() {
  if (!P || !MONS.length) return;
  const list = MONS.filter(m => cheb(P, m) <= 9).sort((a, b) => cheb(P, a) - cheb(P, b));
  if (!list.length) return;
  const i = list.indexOf(P.tgt);
  P.tgt = list[(i + 1) % list.length];
  P.follow = true;
  P.path = null;
  $set_goal(null);
}

export {
  JULG_T,
  emLuta,
  marcaConta,
  fixo,
  clsSfx,
  pvpMul,
  pvpGolpe,
  specSkills,
  castSkill,
  skillList,
  usePot,
  raioExtra,
  nearest,
  CURA_RAIO,
  updZones,
  nextTarget,
  custoOf,
  cdOf,
  potLuta,
  curaMul,
  curaVista,
  castVisual,
  CURA_ALI,
  healP,
  fuga,
  within,
};
export function $set_healP(v) {
  return (healP = v);
}
export function $set_nextTarget(v) {
  return (nextTarget = v);
}
