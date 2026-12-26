/* Balanceamento das habilidades fora do PvP (v61): mede o dano por segundo de cada especialização numa luta longa,
   contra 1 inimigo e contra 3 juntos, e ajusta o "mult" das habilidades (menos a inicial) até cada uma ficar no alvo do seu papel.
   uso: node ferramentas/pve_bal.mjs [ajustar pasta-js] */
/* RITMO=0 mede com o ritmo antigo (antes da v91) */
const RT =
  process.env.RITMO === '0' ? { vel: 1, cd: 0.8, sup: 0, mana: 1 } : { vel: 1.224, cd: 0.72, sup: 20000, mana: 0.85 };
import fs from 'fs';
import { comoScripts } from '../classico.mjs';
import vm from 'vm';
import path from 'path';
const adj = process.argv[2] === 'ajustar',
  R = process.argv[3] || comoScripts(),
  rd = f => fs.readFileSync(path.join(R, f), 'utf8');
const ctx = {
  console,
  Math,
  Date,
  document: { getElementById: () => null },
  window: {},
  localStorage: { getItem: () => null },
  performance,
  P: null,
};
vm.createContext(ctx);
vm.runInContext(
  ['core/util.js', 'data/classes.js', 'data/specskills.js', 'data/classes2.js'].map(rd).join('\n') +
    ';globalThis.G={CLASSES,ALLIES,SPEC_SKILLS}',
  ctx,
);
const { CLASSES, ALLIES, SPEC_SKILLS } = ctx.G;
const PAPEL = {
  guerreiro: 1.05,
  mago: 1.05,
  arqueira: 1.1,
  necromante: 1,
  invocador: 1,
  monge: 1.05,
  guardiao: 0.84,
  sacerdotisa: 1,
  juramento: 0.78,
  luz: 0.76,
  natureza: 0.78,
  lua: 1.03,
  harmonia: 0.84,
  sangue: 0.97,
  vinganca: 0.92,
};
const DANO = [
    'hit',
    'multi',
    'chain',
    'line',
    'aoe',
    'aoeT',
    'zone',
    'dot',
    'leech',
    'dash',
    'salto',
    'marca',
    'passo',
    'colhe',
    'julg',
  ],
  F = {};
function sim(c, sp, n) {
  const C = CLASSES[c],
    S = C.specs.find(s => s.id === sp),
    L = SPEC_SKILLS[sp],
    cd = {},
    tb = [],
    dots = {},
    zs = [],
    sum = [];
  let t = 0,
    mp = 1,
    la = 0,
    lc = 0,
    D = 0,
    mk = 0;
  const base = { ...S.b },
    B = k => (base[k] || 0) + ({ aspd: 40, cdr: 15, crit: 25, critDmg: 60, sk: 30 }[k] || 0),
    TB = k => tb.reduce((a, q) => a + (q.e > t ? q.b[k] || 0 : 0), 0);
  const hit = (m, o) => {
    let v = m * (1 + (base.atk || 0) / 400) * (1 + TB('atk') / 100);
    if (o.sk) v *= 1.5 * 1.3;
    for (const k of ['aoe', 'dot', 'summ']) if (o[k]) v *= (1 + B(k) / 100) * (1 + TB(k) / 100);
    if (!o.dot) v *= 1 + ((Math.min(95, B('crit') + TB('crit')) / 100) * (50 + B('critDmg') + TB('critDmg'))) / 100;
    D += v;
    return v;
  };
  for (; t < 120e3; t += 60) {
    mp = Math.min(1, mp + 0.05 * 0.06 * (1 + (base.mpr || 0) / 100));
    if (t - la >= C.aspd / RT.vel / (1 + B('aspd') / 100) / (1 + TB('aspd') / 100)) {
      la = t;
      hit(1, {});
      const r = tb.find(q => q.r && q.e > t);
      if (r) hit(r.r * (n > 1 ? 2 : 0.6), { sk: 1 });
    }
    for (const z of zs)
      if (t >= z.n && t < z.e) {
        z.n += z.s.tick;
        for (let i = 0; i < n; i++) if (i ? 1 : 1) hit(z.s.mult * 0.85, { sk: 1, aoe: 1 });
        if (z.s.fim && z.n >= z.e) for (let i = 0; i < n; i++) hit(z.s.fim, { sk: 1, aoe: 1 });
      }
    for (const k in dots) {
      const q = dots[k];
      if (t >= q.n && t < q.e) {
        q.n += 1000;
        hit(q.m, { sk: 1, dot: 1 });
      }
    }
    for (const a of sum)
      if (t < a.e && t >= a.n) {
        a.n += 1100;
        hit(a.p / 100, { summ: 1 });
      }
    if (t - lc < 180) continue;
    for (const s of [...L].reverse()) {
      if ((cd[s.id] || 0) > t || mp < (s.mp * RT.mana) / 320) continue;
      if (['heal', 'hot', 'shield'].includes(s.k)) continue;
      if (s.k === 'summon' && sum.filter(a => a.w === s.what && a.e > t).length >= s.max) continue;
      if (s.k === 'colhe' && !dots.as1) continue;
      mp -= (s.mp * RT.mana) / 320;
      lc = t;
      cd[s.id] =
        t +
        (s.lvl === 1 && !process.env.ANTES
          ? 1000
          : ((s.lvl === 30 && RT.sup) || s.cd * RT.cd) * (1 - Math.min(65, B('cdr') + TB('cdr')) / 100));
      const o = { sk: 1 },
        m = s.mult;
      switch (s.k) {
        case 'hit':
        case 'dash':
        case 'leech':
        case 'salto':
          hit(m * (s.exec ? 1.3 : 1) * (s.missing ? 1 + s.missing * 0.25 : 1) * (s.longe ? 1 + s.longe * 3 : 1), o);
          break;
        case 'marca':
          hit(m, o);
          hit(s.fim, { sk: 1, aoe: 1 });
          break;
        case 'julg':
        case 'line':
          for (let i = 0; i < Math.min(n, 2); i++) hit(m, o);
          break;
        case 'multi':
          if (s.same) for (let i = 0; i < s.cnt; i++) hit(m, o);
          else if (n === 1) {
            hit(m, o);
            for (let i = 1; i < Math.min(s.cnt, 3); i++) hit(m * 0.5, o);
          } else for (let i = 0; i < Math.min(n, s.cnt); i++) hit(m, o);
          break;
        case 'chain': {
          let q = m;
          for (let i = 0; i < Math.min(n, s.cnt); i++) {
            hit(q, o);
            q *= 0.85;
          }
          break;
        }
        case 'aoe':
        case 'aoeT':
          for (let i = 0; i < n; i++) hit(m * (s.venSe && dots.as1 ? s.venSe : 1), { sk: 1, aoe: 1 });
          break;
        case 'zone':
          zs.push({ s, n: t + 150, e: t + s.dur });
          break;
        case 'passo':
          tb.push({ b: s.b, e: t + s.dur * 1.3 });
          zs.push({ s, n: t + 200, e: t + s.chao });
          break;
        case 'dot': {
          const q = dots[s.id],
            n0 = q && q.e > t ? q.n : t + 1000;
          if (s.ini) hit(m, { sk: 1, dot: 1 });
          dots[s.id] = { m, n: n0, e: t + s.dur + 50 };
          break;
        }
        case 'colhe': {
          const q = dots.as1;
          if (q && q.e > t) hit(q.m * Math.ceil((q.e - t) / 1000) * s.junta, { sk: 1, dot: 1 });
          delete dots.as1;
          hit(m, o);
          break;
        }
        case 'buff':
          tb.push({ b: s.b, e: t + s.dur * 1.3, r: s.raios });
          break;
        case 'summon':
          for (let i = 0; i < s.count; i++) sum.push({ w: s.what, p: ALLIES[s.what].atkPct, n: t + 800, e: t + s.dur });
          break;
      }
      break;
    }
  }
  return D / 120;
}
const SP = [];
for (const c in CLASSES) for (const s of CLASSES[c].specs) SP.push([c, s.id]);
for (const [, s] of SP) F[s] = 1;
const orig = {};
for (const [, s] of SP) orig[s] = SPEC_SKILLS[s].map(k => ({ mult: k.mult, fim: k.fim }));
const mede = () => {
  const u = SP.map(([c, s]) => [c, s, sim(c, s, 1), sim(c, s, 3)]),
    m1 = u.reduce((a, q) => a + q[2], 0) / 24,
    m3 = u.reduce((a, q) => a + q[3], 0) / 24;
  return u.map(q => [...q, ((0.6 * q[2]) / m1 + (0.4 * q[3]) / m3) / (PAPEL[q[1]] || PAPEL[q[0]])]);
};
const mostra = () => {
  for (const q of mede())
    console.log(
      q[0].padEnd(12),
      q[1].padEnd(12),
      '1 alvo',
      q[2].toFixed(1).padStart(6),
      ' 3 alvos',
      q[3].toFixed(1).padStart(6),
      ' índice',
      q[4].toFixed(2),
      adj ? '×' + F[q[1]].toFixed(2) : '',
    );
};
mostra();
if (adj) {
  for (let i = 0; i < 40; i++) {
    for (const q of mede()) F[q[1]] = Math.max(0.65, Math.min(1.5, F[q[1]] * (1 + (1 / q[4] - 1) * 0.5)));
    const g = Math.exp(Object.values(F).reduce((a, v) => a + Math.log(v), 0) / 24);
    for (const [, s] of SP) {
      F[s] /= g;
      SPEC_SKILLS[s].forEach((k, j) => {
        if (j && k.mult) {
          k.mult = orig[s][j].mult * F[s];
          if (k.fim) k.fim = orig[s][j].fim * F[s];
        }
      });
    }
  }
  console.log('--- depois');
  mostra();
  const r = v => +(v < 1 ? v.toFixed(2) : (Math.round(v * 20) / 20).toFixed(2));
  for (const f of ['data/classes.js', 'data/specskills.js', 'data/classes2.js']) {
    let t = rd(f);
    t = t
      .split('\n')
      .map(l => {
        const m = l.match(/id: '([a-z]+\d+)'/);
        if (!m) return l;
        for (const [, s] of SP) {
          const j = SPEC_SKILLS[s].findIndex(k => k.id === m[1]);
          if (j > 0 && SPEC_SKILLS[s][j].mult) {
            l = l.replace(/mult: [\d.]+/, 'mult: ' + r(SPEC_SKILLS[s][j].mult));
            if (SPEC_SKILLS[s][j].fim) l = l.replace(/fim: [\d.]+/, 'fim: ' + r(SPEC_SKILLS[s][j].fim));
          }
        }
        return l;
      })
      .join('\n');
    fs.writeFileSync(path.join(R, f), t);
  }
}
