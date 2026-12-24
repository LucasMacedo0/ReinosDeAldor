/* =====================================================================
   CHEFES GIGANTES (v56) — raide (5 e 10) e quests do Santuário.
   Tudo que decide a luta fica aqui: vida e nível do chefe, golpes, vida de
   cada herói, monstros das salas, esquiva, quedas e prêmio.
   O dano do jogador chega em "vezes o ataque" e é convertido para a força
   de verdade dele (ficha calculada do banco), contra a régua do nível do chefe.
   ===================================================================== */
import { CHEFES, RAIDES, QUESTS, REF_NV, refNv, pesoGolpe, RD_MIT, ARENA_B, chefeMapa, SALAS_Q, PORTAO } from './regras.js';
const [BX, BY] = ARENA_B, R_MIN = 15 * 60e3, SELOS = [[8, 14], [29, 14], [18, 27], [7, 25], [30, 25]], NOPAPO = ['juntos', 'aura', 'furia', 'frio', 'selos'];
const rnd = (a, b) => a + Math.random() * (b - a), pick = L => L[Math.floor(Math.random() * L.length)], dist = (a, x, y) => Math.hypot(a.x - x, a.y - y), at = (p, x, y, r) => Math.hypot(p.x - x, (p.y - y) / .8) <= r + .35, semana = t => Math.floor((t / 864e5 - 4) / 7), mist = L => L.slice().sort(() => Math.random() - .5);
const PCT = { impacto: .62, meteoros: .55, faixas: .7, cruz: .62, anel: .78, cone: .78, giro: .3, pocas: .13, onda: .62, marca: .85, puxa: .95, xadrez: .74, linhas: .6, abrigo: 1.05, bote: .3, tiro: .34 };
const ang = (a, b) => { let d = (a - b) % 6.28319; if (d > Math.PI) d -= 6.28319; if (d < -Math.PI) d += 6.28319; return Math.abs(d) };

export const Chefe = {
  R_MIN, SELOS,
  /* prepara a luta: nível único do chefe, força de cada um e vida */
  arma(I, B, nv, n) {
    I.B = B; I.nv = nv; I.R = refNv(nv); I.C = { dano: B.d }; I.ev = []; I.sv = new Map(); I.svq = 0; I.sq = 0; I.ph = 1; I.tonto = 0; I.cura = null; I.tm = {}; I.ultk = '';
    for (const p of I.P.values()) this.pesa(I, p); I.nj = Math.max(1, n);
  },
  pesa(I, p) { const f = p.f || refNv(p.lvl); p.q = Math.max(1, f.ref) / I.R.ref; p.k = pesoGolpe(I.R, f); p.teto = 7 * refNv(p.lvl).u; p.bg = 1.2; p.bt = 0; p.fraco = p.lvl < I.nv * .5 ? 1 : 0 },
  async raideStart(r, t) {
    const C = RAIDES[r.n], B = CHEFES[C.chefe], F = await this.fichas(r.mem), I = this.cria(r, t, 'raide'); for (const p of I.P.values()) p.f = F.get(p.uid);
    this.arma(I, B, r.nv, r.tst ? I.P.size : r.n); I.R0 = C; I.mhp = I.hp = this.teste && +this.w.env.TESTE_HP ? +this.w.env.TESTE_HP : I.nj * I.R.u * C.seg; I.jun = C.juntos * (r.tst ? I.nj / r.n : 1); I.rev = C.rev; I.end = I.t0 + R_MIN; I.reg = { x0: 2, y0: 9, x1: 36, y1: 31 }; this.acorda(I, I.t0); let i = 0; const M = {};
    for (const p of I.P.values()) { p.x = 14 + (i % 5) * 2; p.y = 26 + (i / 5 | 0) * 2; M[p.uid] = [p.x, p.y]; i++ }
    for (const u of I.P.keys()) this.to(u, { ...this.entrada(I, t), at: M[u] });
  },
  entrada(I, t) { return { t: 'xi', tst: I.tst, k: I.k, id: I.id, n: I.n, em: Math.max(0, I.t0 - t), min: I.end ? I.end - Math.max(t, I.t0) : 0, mhp: I.mhp, rev: I.rev, nv: I.nv, ch: I.Q ? I.Q.id : RAIDES[I.n].chefe, selos: SELOS, et: I.et, P: this.time(I), sv: this.svLista(I) } },
  time(I) { return [...I.P.values()].map(p => ({ id: p.uid, name: p.name, cls: p.cls, lvl: p.lvl, time: p.time })) },
  async fichas(L) { const M = new Map(); await Promise.all(L.map(async u => { const s = this.sock(u); if (s) { const f = await this.w.fichaDe(s[1]); if (f) M.set(u, { ref: f.ref, mhp: f.mhp, def: f.def }) } })); return M },
  acorda(I, t) { I.next = t + 2500; I.auto = t + 3000; I.tm = {}; for (const k in I.B.m) I.tm[k] = 0; I.luta = t },
  ev(I, k, dur, o, t) { const e = { id: ++I.sq, k, at: t + dur, dur, ...o }; I.ev.push(e); this.allIn(I, { t: 'xe', e: { ...e, at: undefined, pg: undefined } }); return e },
  vivos(I) { return [...I.P.values()].filter(p => !p.dead && !p.off) },
  /* golpe em quem foi pego. L = [[jogador, parte da vida de um herói do nível do chefe]] */
  fere(I, L, tipo) {
    if (I.imune) return; const t = Date.now(), livre = !NOPAPO.includes(tipo);
    for (const [p, pct] of L) { if (livre && p.inv > t) { this.to(p.uid, { t: 'xo', k: 'esquivou' }); p.esq = (p.esq || 0) + 1; continue } let v = pct * I.C.dano * (livre ? p.k : Math.min(1.4, Math.max(.25, p.k))); v = Math.min(v, 5); p.tank += v * 100; const s = v * (RD_MIT[p.cls] || 1); p.hp -= s; if (p.hp <= 0 && !p.mt) p.mt = t; this.to(p.uid, { t: 'xo', k: 'dano', v, tipo }) } I.suja = 1;
  },
  cai(I, p, t, avisa) { if (p.dead) return; p.dead = 1; p.hp = 0; p.mt = 0; p.deadT = t; p.mortes++; p.lev = 0; I.suja = 1; if (avisa) this.to(p.uid, { t: 'xo', k: 'morre' }); this.allIn(I, { t: 'xo', k: 'caiu', id: p.uid }) },
  /* mensagens da luta */
  async chefeMsg(I, p, a, m, t) {
    switch (m.t) {
      case 'xz': if (!p.dead && t - (p.zt || 0) > 5300) { p.zt = t; p.inv = t + 620 } return true;
      case 'xd': {
        if (p.dead || I.over || t < I.t0) return true; if (t - (p.dt || 0) > 1000) { p.dt = t; p.da = 0 } const U = p.teto / 7; p.mb = Math.min(24 * U, (p.mb ?? 24 * U) + (t - (p.mt0 || t)) / 1000 * 3.5 * U); p.mt0 = t; const S = m.s && typeof m.s === 'object' ? Object.entries(m.s).slice(0, 24) : []; const lim = x => { const d = Math.max(0, Math.min(+x || 0, p.teto - p.da, p.mb)); p.da += d; p.mb -= d; return d * p.q };
        for (const [id, x] of S) { const s = I.sv.get(+id); if (!s || dist(p, s.x, s.y) > 13) continue; const d = lim(x); s.hp -= d; s.suja = 1; p.dmg += d * .3; s.q = p.uid; if (s.hp <= 0) this.svMorre(I, s, p) }
        if (!m.d || !I.luta || t < I.luta) return true; let d = lim(m.d); if (!d || dist(p, BX, BY) > 24) return true; if (I.tonto > t) d *= 1.5; if (I.escudo) d *= .15;
        if (I.cura) { I.cura.d += d; I.cura.q.add(a.uid); d *= .25 } p.dmg += d; I.hp -= d; I.suja = 1; if (I.hp <= 0) await (I.Q ? this.questEnd(I, t) : this.raideEnd(I, true, t)); return true }
      case 'xh': {   // o jogo de cada um avisa a vida, mas ela só pode subir no ritmo de uma cura possível
        if (p.dead) return true; p.bg = Math.min(1.2, p.bg + Math.min(5, (t - (p.bt || t)) / 1000) * (p.cls === 'sacerdotisa' ? .3 : .18)); p.bt = t; if (m.dead) { this.cai(I, p, t); return true } const h = Math.max(0, Math.min(1, +m.hp || 0)); if (h > p.hp) { const g = Math.min(h - p.hp, p.bg); p.bg -= g; p.hp += g } else p.hp = h; if (p.hp > 0) p.mt = 0; I.suja = 1; return true }
      case 'xr': { if (p.dead) return true; if (t - (p.rt || 0) > 1000) { p.rt = t; p.ra = 0 } const v = Math.max(0, Math.min(+m.v || 0, .4, .7 - p.ra)); p.ra += v; if (!v) return true;
        for (const [u, q] of I.P) if (u !== a.uid && !q.dead && dist(q, p.x, p.y) <= 9) { p.heal += Math.max(0, Math.min(v, 1 - q.hp)); q.hp = Math.min(1, q.hp + v); if (q.hp > 0) q.mt = 0; this.to(u, { t: 'xo', k: 'cura', v, de: a.uid }) } p.heal += v * .5; return true }
    }
    return false;
  },
  /* ---------- monstros e alvos ---------- */
  svLista(I) { return I.sv ? [...I.sv.values()].map(s => this.svPub(s)) : [] },
  svPub: s => [s.id, s.k, s.x, s.y, s.t, Math.round(100 * Math.max(0, s.hp / s.mhp)), s.nome || ''],
  chama(I, L) { const N = L.map(o => { const s = { id: ++I.svq, t: 'mob', alc: 1, mv: 520, at: 0, st: 0, ...o }; s.mhp = s.hp = Math.max(.1, o.hp) * I.R.u * (1 + .55 * (I.vv - 1)); I.sv.set(s.id, s); return s }); this.allIn(I, { t: 'sv', L: N.map(s => this.svPub(s)) }) },
  svMorre(I, s, p) { if (!I.sv.delete(s.id)) return; if (p) p.ab = (p.ab || 0) + 1; this.allIn(I, { t: 'so', id: s.id, por: p ? p.uid : 0 }) },
  livre(I, x, y) { const r = I.rows && I.rows[y]; return !!r && !'#~'.includes(r[x] || '#') && !(y >= 5 && y <= 8 && x >= 14 && x <= 23) },
  vaga(I, G = I.reg, longe = 5) { for (let i = 0; i < 60; i++) { const x = Math.floor(rnd(G.x0 + 1, G.x1)), y = Math.floor(rnd(G.y0 + 1, G.y1)); if (this.livre(I, x, y) && (i > 40 || this.vivos(I).every(p => dist(p, x, y) >= longe))) return [x, y] } return [18, Math.round((G.y0 + G.y1) / 2)] },
  svTick(I, V, t) {
    const U = []; for (const s of I.sv.values()) {
      if (s.t === 'mob' && V.length) {
        const q = V.reduce((a, b) => dist(b, s.x, s.y) < dist(a, s.x, s.y) ? b : a), dx = q.x - s.x, dy = q.y - s.y, d = Math.max(Math.abs(dx), Math.abs(dy));
        if (d <= s.alc && t > s.at) { s.at = t + s.cd * (.85 + Math.random() * .3); s.st = t + 650; this.ev(I, s.alc > 1 ? 'tiro' : 'bote', s.alc > 1 ? 950 : 620, { c: [[q.x, q.y]], r: s.alc > 1 ? 1.35 : 1.05, sv: s.id, f: s.f }, t) }
        else if (d > s.alc && t > s.st) { s.st = t + s.mv; const O = (Math.abs(dx) > Math.abs(dy) ? [[Math.sign(dx), 0], [0, Math.sign(dy) || 1], [0, -(Math.sign(dy) || 1)]] : [[0, Math.sign(dy)], [Math.sign(dx) || 1, 0], [-(Math.sign(dx) || 1), 0]]).map(([a, b]) => [s.x + a, s.y + b]).filter(([x, y]) => this.livre(I, x, y) && ![...I.sv.values()].some(z => z !== s && z.x === x && z.y === y)); if (O.length) { [s.x, s.y] = O[Math.random() < .88 ? 0 : O.length - 1]; s.suja = 1 } }
      }
      if (s.suja) { s.suja = 0; U.push([s.id, s.x, s.y, Math.round(100 * s.hp / s.mhp)]) }
    } if (U.length) this.allIn(I, { t: 'su', L: U });
  },
  /* ---------- um passo da luta do chefe (vale para raide e quest) ---------- */
  chefeTick(I, V, t) {
    const B = I.B, nf = B.fases, f = I.hp / I.mhp, ph = Math.max(I.ph, Math.min(nf, 1 + Math.floor((1 - f) * nf + 1e-9)));   // a fase nunca volta
    if (ph !== I.ph) { I.ph = ph; this.allIn(I, { t: 'xo', k: 'fase', v: ph }); I.next = Math.max(I.next, t + 3200); I.auto = Math.max(I.auto, t + 2500) }
    if (I.cura && t >= I.cura.at) { const c = I.cura; I.cura = null; const ok = c.d >= c.need && c.q.size >= Math.min(c.gente, Math.max(1, V.length)); if (ok) { I.tonto = t + 5000; I.next = Math.max(I.next, t + 5200) } else I.hp = Math.min(I.mhp, I.hp + I.mhp * .1); this.allIn(I, { t: 'xo', k: ok ? 'interrompeu' : 'curou' }); I.suja = 1 }
    if (I.tonto > t) return;
    if (ph === nf && t - (I.aura || 0) > 1000) { I.aura = t; this.fere(I, V.map(p => [p, .011]), 'aura') }
    /* golpe comum: quem está mais perto segura; sem ninguém perto, atira em todos */
    if (t >= I.auto && !I.cura && V.length) { I.auto = t + (ph === nf ? 1700 : 2250) * B.r; const q = V.slice().sort((a, b) => dist(a, BX, 9) - dist(b, BX, 9))[0]; if (dist(q, BX, 9) <= 6.5) { this.allIn(I, { t: 'xo', k: 'soco', id: q.uid }); this.fere(I, [[q, .3]], 'soco') } else if (I.P.size > 1 || !I.Q) { this.allIn(I, { t: 'xo', k: 'pedrada' }); this.fere(I, V.map(p => [p, .24]), 'pedrada') } else { this.ev(I, 'tiro', 900, { c: [[q.x, q.y]], r: 1.6 }, t) } }
    /* mecânicas do time */
    const T = I.tm, M = B.m, caido = I.k === 'raide' && I.rev > 0 && [...I.P.values()].some(p => p.dead && !p.off), grande = I.ev.some(e => ['selos', 'juntos', 'abrigo', 'puxa'].includes(e.k)) || I.cura; const fz = I.fz; I.fz = '';
    for (const k in M) if (!T[k] && ph >= M[k][0]) T[k] = t + M[k][1] * (M[k][0] === 1 ? 700 : 350);
    let q = fz && (fz in M || ['selos', 'juntos', 'cura', 'servos', 'abrigo'].includes(fz)) ? fz : ''; if (!q && !grande) q = Object.keys(M).filter(k => T[k] && t >= T[k] && !(k === 'selos' && caido) && !(k === 'juntos' && V.length < 2 && !I.tst) && !(k === 'servos' && [...I.sv.values()].some(s => s.t === 'alvo'))).sort((a, b) => T[a] - T[b])[0] || '';
    const espera = ms => { I.next = Math.max(I.next, t + ms); for (const k in T) if (k !== q && T[k]) T[k] = Math.max(T[k], t + ms + 1500) }, X = B.x || {};
    if (q) T[q] = t + (M[q] ? M[q][1] : 50) * 1000 * (ph === nf ? .84 : 1);
    if (q === 'selos') { espera(11000); const nec = I.R0 && V.length >= 5 * I.R0.selo ? I.R0.selo : 1; this.ev(I, 'selos', 10000, { sel: mist(SELOS).slice(0, Math.min(5, V.length)), nec }, t); return }
    if (q === 'cura') { espera(9500); I.cura = { at: t + 9000, d: 0, need: I.nj * I.R.u * 4.6, gente: I.R0 ? Math.min(I.R0.quebra, V.length) : 1, q: new Set() }; this.allIn(I, { t: 'xe', e: { id: ++I.sq, k: 'cura', dur: 9000, need: I.cura.need, gente: I.cura.gente } }); return }
    if (q === 'juntos') { espera(5600); const p = pick(V); if (p) this.ev(I, 'juntos', 5200, { x: p.x, y: p.y, r: 3 }, t); return }
    if (q === 'abrigo') { espera(4600); const n = V.length > 5 ? 2 : 1; this.ev(I, 'abrigo', X.abrigo || 4000, { c: Array.from({ length: n }, () => this.vaga(I, { x0: 6, y0: 13, x1: 31, y1: 28 }, 4)), r: 2.6 }, t); return }
    if (q === 'servos') { const S = B.servo, n = Math.max(1, Math.round(S.n * (I.R0 ? I.nj / 10 : Math.min(1, .5 + I.P.size * .17)))); I.vv = 1; this.chama(I, Array.from({ length: n }, () => { const [x, y] = this.vaga(I, { x0: 5, y0: 12, x1: 32, y1: 29 }, 3); return { k: S.k, nome: S.nome, t: 'alvo', hp: S.hp || (I.R0 ? 9 : 5), x, y } })); I.escudo = t + (S.s || 16) * 1000; this.allIn(I, { t: 'xe', e: { id: ++I.sq, k: 'servos', dur: (S.s || 16) * 1000 } }); espera(4000); return }
    if (I.escudo) { const L = [...I.sv.values()].filter(s => s.t === 'alvo'); if (!L.length) { I.escudo = 0; I.tonto = t + 4000; this.allIn(I, { t: 'xo', k: 'quebrou' }); return } if (t > I.escudo) { I.escudo = 0; for (const s of L) this.svMorre(I, s); this.allIn(I, { t: 'xo', k: 'explodiu' }); this.fere(I, V.map(p => [p, .25 + .18 * L.length]), 'servos') } }
    if (t >= I.next && V.length && !I.cura) {
      const gap = [0, 4200, 3500, 3000, 2500][ph + (4 - nf)] * B.r; I.next = t + gap; const op = B.g[ph - 1]; let k = pick(op); if (k === I.ultk && op.length > 1) k = pick(op); I.ultk = k; this.golpe(I, k, V, t, ph);
    }
  },
  /* cada golpe com aviso no chão */
  golpe(I, k, V, t, ph = 1) {
    const L = mist(V), n = V.length, G = I.reg, X = (I.B.x || {}), gente = n > 6 ? 4 : ph > 2 ? 3 : 2, em = (a, b) => rnd(a, b); if (!n) return;
    if (k === 'impacto') this.ev(I, k, 1600, { c: [...L.slice(0, gente).map(p => [p.x, p.y]), ...(n < 2 ? [this.vaga(I, G, 0)] : [])], r: 2.6 }, t);
    if (k === 'meteoros') this.ev(I, k, 2100, { c: Array.from({ length: n > 6 ? 18 : 13 }, (_, i) => i < 3 && L[i] ? [L[i].x, L[i].y] : [Math.round(em(G.x0 + 2, G.x1 - 2)), Math.round(em(G.y0 + 2, G.y1 - 1))]), r: 2.3 }, t);
    if (k === 'faixas') { const s = Math.random() < .5 ? 0 : 1; this.ev(I, k, 1950, { v: [0, 1, 2, 3].filter(i => i % 2 === s).map(i => 3 + i * 8) }, t) }
    if (k === 'cruz') { const q = pick(L); this.ev(I, k, 1900, { x: q.x, y: q.y, r: 1.6 }, t) }
    if (k === 'anel') this.ev(I, k, 2500, { dentro: Math.random() < .5 ? 1 : 0, r: 11 }, t);
    if (k === 'cone') { const q = pick(L), a = Math.atan2(q.y - 9, q.x - BX), m = X.cone || (ph > 1 ? 3 : 1); this.ev(I, k, 1700, { a: Array.from({ length: m }, (_, i) => a + (i - (m - 1) / 2) * 1.05), w: m > 1 ? .3 : .46, r: 26 }, t) }
    if (k === 'giro') this.ev(I, k, 1300, { a: em(.4, 2.7), w: (Math.random() < .5 ? 1 : -1) * (X.giroV || .5), n: X.giro || (ph > 2 ? 3 : 2), viva: 5600, pg: {} }, t);
    if (k === 'pocas') this.ev(I, k, 1300, { c: [...L.slice(0, 5).map(p => [p.x, p.y]), ...Array.from({ length: 4 }, () => this.vaga(I, G, 0))], r: 1.9, viva: X.pocas || 9000, pg: {} }, t);
    if (k === 'onda') this.ev(I, k, 900, { ga: em(.55, 2.6), gw: X.onda || .3, v: 6.2, n: ph > 2 ? 2 : 1, viva: 4200 + (ph > 2 ? 1400 : 0), pg: {} }, t);
    if (k === 'marca') { const Q = L.slice(0, n > 6 ? 3 : 1).map(p => p.uid); this.ev(I, k, 4000, { q: Q, r: 3.6 }, t) }
    if (k === 'puxa') { I.next = Math.max(I.next, t + 4200); this.ev(I, k, 3400, { x: BX, y: 14, r: 7 }, t) }
    if (k === 'xadrez') { const s = Math.random() < .5 ? 0 : 1; this.ev(I, k, 1900, { s, l: 5, g: [G.x0, G.y0, G.x1, G.y1] }, t); if (ph > 2) this.ev(I, k, 3700, { s: 1 - s, l: 5, g: [G.x0, G.y0, G.x1, G.y1] }, t) }
    if (k === 'linhas') this.ev(I, k, 1500, { l: [...L.slice(0, n > 6 ? 6 : 4), ...(n < 3 ? [L[0], L[0]] : [])].map(p => [p.x, p.y, em(0, 3.14)]), w: 1 }, t);
  },
  /* golpes que ficam vivos no chão: raio girando, onda e poças */
  vivoTick(I, e, V, t) {
    const s = (t - e.at) / 1000, pode = (p, ms) => t - (e.pg[p.uid] || 0) > ms && (e.pg[p.uid] = t);
    if (e.k === 'giro') { const a = e.a + e.w * s; for (const p of V) { const d = dist(p, BX, 9), b = Math.atan2(p.y - 9, p.x - BX); if (d > 24) continue; for (let i = 0; i < e.n; i++) { const q = ang(b, a + i * 6.28319 / e.n); if (q < 1.4 && Math.sin(q) * d < 1.05) { if (pode(p, 650)) this.fere(I, [[p, PCT.giro]], 'giro'); break } } } }
    if (e.k === 'pocas') this.fere(I, V.filter(p => e.c.some(([x, y]) => at(p, x, y, e.r - .2)) && pode(p, 520)).map(p => [p, PCT.pocas]), 'pocas');
    if (e.k === 'onda') for (let i = 0; i < e.n; i++) { const r = (s - i * 1.4) * e.v, r0 = r - e.v * .24; if (r < 2) continue; for (const p of V) { const d = dist(p, BX, 9); if (d > r0 - .2 && d <= r + .2 && ang(Math.atan2(p.y - 9, p.x - BX), e.ga + i * .5) > e.gw && t - (e.pg[p.uid] || 0) > 900) { e.pg[p.uid] = t; this.fere(I, [[p, PCT.onda]], 'onda') } } }
  },
  resolve(I, e, V, t) {
    const k = e.k, P = PCT[k];
    if (k === 'bote' || k === 'tiro') { if (e.sv && !I.sv.has(e.sv)) return; return this.fere(I, V.filter(p => at(p, e.c[0][0], e.c[0][1], e.r)).map(p => [p, P * (e.f || 1)]), k) }
    if (k === 'impacto' || k === 'meteoros') this.fere(I, V.filter(p => e.c.some(([x, y]) => at(p, x, y, e.r))).map(p => [p, P]), k);
    if (k === 'faixas') this.fere(I, V.filter(p => e.v.some(x => p.x >= x && p.x < x + 8)).map(p => [p, P]), k);
    if (k === 'cruz') this.fere(I, V.filter(p => Math.abs(p.x - e.x) <= e.r || Math.abs(p.y - e.y) <= e.r).map(p => [p, P]), k);
    if (k === 'anel') this.fere(I, V.filter(p => (dist(p, BX, 9) <= e.r) === !!e.dentro).map(p => [p, P]), k);
    if (k === 'cone') this.fere(I, V.filter(p => e.a.some(a => ang(Math.atan2(p.y - 9, p.x - BX), a) <= e.w)).map(p => [p, P]), k);
    if (k === 'xadrez') this.fere(I, V.filter(p => (Math.floor(p.x / e.l) + Math.floor(p.y / e.l)) % 2 === e.s).map(p => [p, P]), k);
    if (k === 'linhas') this.fere(I, V.filter(p => e.l.some(([x, y, a]) => Math.abs((p.x - x) * Math.sin(a) - (p.y - y) * Math.cos(a)) <= e.w)).map(p => [p, P]), k);
    if (k === 'puxa') this.fere(I, V.filter(p => at(p, e.x, e.y, e.r)).map(p => [p, P]), k);
    if (k === 'abrigo') this.fere(I, V.filter(p => !e.c.some(([x, y]) => at(p, x, y, e.r))).map(p => [p, P]), k);
    if (k === 'marca') for (const u of e.q) { const q = I.P.get(u); if (!q || q.dead) continue; this.fere(I, V.filter(p => p !== q && at(p, q.x, q.y, e.r)).map(p => [p, P]), k); this.fere(I, [[q, .3]], k); this.allIn(I, { t: 'xo', k: 'marcou', at: [q.x, q.y] }) }
    if (k === 'juntos') { const L = V.filter(p => at(p, e.x, e.y, e.r)); if (!L.length) this.fere(I, V.map(p => [p, .7]), k); else this.fere(I, L.map(p => [p, I.jun / I.C.dano / L.length]), k); this.allIn(I, { t: 'xo', k: 'dividiu', v: L.length }) }
    if (k === 'selos') { const c = e.sel.map(([x, y]) => V.filter(p => at(p, x, y, 1.7)).length), ok = c.every(q => q >= e.nec); this.allIn(I, { t: 'xo', k: ok ? 'selou' : 'falhou', c }); if (ok) { I.tonto = t + 7000; I.next = Math.max(I.next, t + 7200) } else { this.fere(I, V.map(p => [p, .8]), k); I.hp = Math.min(I.mhp, I.hp + I.mhp * .05) } }
  },
  /* resolve o que chegou na hora (120 ms de folga para a posição chegar) */
  eventos(I, V, t) { for (const e of I.ev) { if (!e.ok && t >= e.at + (e.viva ? 0 : 120)) { e.ok = 1; if (!e.viva) this.resolve(I, e, V, t) } if (e.ok && e.viva && t < e.at + e.viva) this.vivoTick(I, e, V, t) } I.ev = I.ev.filter(e => !e.ok || (e.viva && t < e.at + e.viva)) },
  raideTick(I, t) {
    if (t < I.t0) return; if (!I.rows) I.rows = chefeMapa(0); for (const p of I.P.values()) if (p.mt && t - p.mt > 1500 && !p.dead) p.hp <= 0 ? this.cai(I, p, t, 1) : p.mt = 0;
    /* quedas: volta em 10 s enquanto houver revividas. Amigo com menos da metade do nível do chefe volta sem gastar */
    for (const p of I.P.values()) if (p.dead && t - p.deadT > 1e4 && (I.rev > 0 || p.fraco)) { if (!p.fraco) I.rev--; p.dead = 0; p.hp = .6; p.bg = .6; p.inv = t + 2000; this.allIn(I, { t: 'xo', k: 'volta', id: p.uid, rev: I.rev }); I.suja = 1 }
    const V = this.vivos(I); if (!V.some(p => !p.fraco) && !(I.rev > 0 && [...I.P.values()].some(p => p.dead && !p.fraco))) { I.vazio = I.vazio || t; if (t - I.vazio > 1500 && (!V.length || t - I.vazio > 20e3)) return void this.raideEnd(I, false, t) } else I.vazio = 0;
    this.eventos(I, V, t); if (I.tonto <= t && t > I.end && t - (I.fur || 0) > 2500) { if (!I.fur) this.allIn(I, { t: 'xo', k: 'furia' }); I.fur = t; this.fere(I, V.map(p => [p, .5]), 'furia') }
    I.vv = I.nj; this.svTick(I, V, t); this.chefeTick(I, V, t); this.estado(I, t);
  },
  estado(I, t) { if (t - (I.et_ || 0) < (I.suja ? 400 : 2000)) return; I.et_ = t; I.suja = 0; this.allIn(I, { t: 'xt', hp: Math.max(0, Math.round(I.hp / I.mhp * 1e5) / 1e5), ph: I.ph, rev: I.rev, fim: I.end ? I.end - t : 0, et: I.et, ob: I.ob, cura: I.cura ? [Math.min(1, I.cura.d / I.cura.need), I.cura.q.size, I.cura.gente] : 0, esc: I.escudo ? Math.max(0, I.escudo - t) : 0, tonto: Math.max(0, I.tonto - t), P: [...I.P.values()].map(p => [p.uid, Math.round(Math.max(0, p.hp) * 100), p.dead ? I.Q ? 0 : Math.max(0, 10 - Math.floor((t - p.deadT) / 1000)) : -1, p.lev ? Math.round(p.lev / 40) : 0]) }) },
  async raideEnd(I, win, t) {
    if (I.over) return; I.over = t + 90e3; const G = [...I.P.values()], s = semana(t), fez = p => p.dmg > 0 || p.heal > 0 || p.ab > 0 || I.tst; if (!I.tst) this.w.placar('raide', G.map(p => [p.cls, win])); if (win && !I.tst) this.w.rankG('raide', G.filter(fez).map(p => ({ id: p.uid, name: p.name, cls: p.cls })), { n: I.n, tempo: t - I.t0, nv: I.nv });
    const L = [...G, ...I.saiu].map(p => ({ id: p.uid, name: p.name, cls: p.cls, dmg: Math.round(p.dmg), heal: Math.round(p.heal * 100), tank: Math.round(p.tank), mortes: p.mortes, esq: p.esq || 0, fora: p.fora }));
    for (const p of G) { let pr = 0; const nv = Math.min(p.lvl, I.nv); if (win && !I.tst) { const v = await this.w.ctx.storage.get('rw' + p.uid) || {}; if (v[I.n] !== s && fez(p)) { v[I.n] = s; await this.w.ctx.storage.put('rw' + p.uid, v); pr = 1 } this.w.doa(p.uid, 3000 + nv * 200 + (pr ? 6e4 + nv * 500 : 0)) } this.to(p.uid, { t: 'xf', k: 'raide', n: I.n, win, nv, ch: RAIDES[I.n].chefe, tst: I.tst, tempo: t - I.t0, hp: Math.max(0, I.hp / I.mhp), L, premio: pr }) }
    if (win && !I.tst) for (const [ws, b] of this.w.all()) if (!I.P.has(b.uid)) this.w.send(ws, { t: 'note', text: `${I.B.n} (nível ${I.nv.toLocaleString('pt-BR')}) caiu na raide ${RAIDES[I.n].nome}! Parabéns a ${L.map(p => p.name).join(', ')}.` });
  },
};
