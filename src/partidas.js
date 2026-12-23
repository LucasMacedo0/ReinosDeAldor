/* =====================================================================
   PARTIDAS — salas, raide (5 ou 10 jogadores) e batalha 5×5.
   Tudo é decidido aqui no servidor: vida do chefe, golpes, selos, golpe
   dividido, cura interrompida, vida na batalha, torres, bandeiras e prêmio.
   O jogo de cada um só mostra e manda onde está e quanto bateu.
   ===================================================================== */
export const RAIDE = {
  5: { nome: 'Difícil', hp: 5 * 8.5 * 700, rev: 5, juntos: 2.7, selo: 1, quebra: 3, dano: 1.25 },
  10: { nome: 'Pesadelo', hp: 10 * 8.5 * 735, rev: 6, juntos: 5.6, selo: 2, quebra: 6, dano: 1.42 },
};
const R_W = 38, R_H = 32, CX = 18.5, CY = 8, R_MIN = 12 * 60e3;
const SELOS = [[8, 14], [29, 14], [18, 27], [7, 25], [30, 25]];
const BT = { W: 96, H: 48, alvo: 1000, min: 10 * 60e3, base: [[6, 24], [89, 24]], torres: [[27, 12], [48, 24], [68, 36]] };
/* caminhos dos robôs: as mesmas estradas desenhadas em js/net/partidas.js (mapaBatalha), que nunca têm obstáculo */
const BCLS = ['guerreiro', 'mago', 'arqueira', 'sacerdotisa', 'guardiao', 'necromante', 'monge', 'invocador'];
const NOS = { A: BT.base[0], B: BT.base[1], 1: BT.torres[0], 2: BT.torres[1], 3: BT.torres[2], s: [27, 38], n: [68, 9] }, VIAS = ['A1', '12', '23', '3B', 'As', 's2', '2n', 'nB', 'A2', '2B'];
function trecho(v) {
  const a = NOS[v[0]], b = NOS[v[1]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2), L = []; let u = '';
  for (let i = 0; i <= n; i++) { const t = i / n, x = Math.round(a[0] + (b[0] - a[0]) * t); let y = Math.round(a[1] + (b[1] - a[1]) * t + Math.sin(t * 6.28) * 1.4); for (const [tx, ty] of BT.torres) if (Math.abs(x - tx) <= 1 && (y === ty || y === ty - 1)) y = ty + 1; for (const [bx, by] of BT.base) if (Math.abs(x - bx) <= 1 && y === by - 1) y = by; const k = x + ',' + y; if (k !== u) { u = k; L.push([x, y]) } }
  return L;
}
function rota(a, b) {   // menor número de estradas, com sorteio na ordem para variar
  const F = [[a]], V = new Set([a]); while (F.length) { const c = F.shift(), q = c[c.length - 1]; if (q === b) { const L = []; for (let i = 1; i < c.length; i++) { const d = VIAS.includes(c[i - 1] + c[i]); const s = trecho(d ? c[i - 1] + c[i] : c[i] + c[i - 1]); L.push(...(d ? s : s.reverse())) } return L } for (const v of VIAS.slice().sort(() => Math.random() - .5)) { const o = v[0] === q ? v[1] : v[1] === q ? v[0] : ''; if (o && !V.has(o)) { V.add(o); F.push([...c, o]) } } } return [];
}
const semana = t => Math.floor((t / 864e5 - 4) / 7);
const rnd = (a, b) => a + Math.random() * (b - a), pick = L => L[Math.floor(Math.random() * L.length)], dist = (a, x, y) => Math.hypot(a.x - x, a.y - y);

export class Partidas {
  constructor(w) { this.w = w; this.rooms = new Map(); this.inst = new Map(); this.tk = null; this.teste = w.env && w.env.TESTE === '1' }
  /* ---------- utilidades ---------- */
  sock(uid) { return this.w.all().find(([, a]) => a.uid === uid) }
  to(uid, o) { const s = this.sock(uid); if (s) this.w.send(s[0], o) }
  allIn(I, o) { const t = JSON.stringify(o); for (const [ws, a] of this.w.all()) if (I.P.has(a.uid) && a.inst === I.id) try { ws.send(t) } catch (e) { } }
  roomOf(uid) { for (const r of this.rooms.values()) if (r.mem.includes(uid)) return r; return null }
  /* salas de teste (tst) só aparecem para o ADM */
  list(adm) { const A = new Map(this.w.all().map(([, a]) => [a.uid, a])); return [...this.rooms.values()].filter(r => adm || !r.tst).map(r => ({ id: r.id, tst: r.tst ? 1 : 0, k: r.k, n: r.n, am: r.am, lead: r.mem[0], mem: r.mem.map(u => { const a = A.get(u) || {}; return { id: u, name: a.name || '?', cls: a.cls, lvl: a.lvl } }) })) }
  push() { const L = this.list(0), LA = this.list(1); for (const [ws, a] of this.w.all()) if (a.xl || this.roomOf(a.uid)) this.w.send(ws, { t: 'xs', rooms: a.adm ? LA : L }) }
  start_() { if (!this.tk) this.tk = setInterval(() => { try { this.tick(Date.now()) } catch (e) { console.log('partidas', e && e.stack) } }, 200) }
  /* ---------- mensagens ---------- */
  async msg(ws, a, m, t, save) {
    const note = text => this.w.send(ws, { t: 'note', text });
    switch (m.t) {
      case 'xl': a.xl = 1; save(); this.w.send(ws, { t: 'xs', rooms: this.list(a.adm), premio: await this.premios(a.uid, t) }); return true;
      case 'xu': a.xl = 0; save(); return true;
      case 'xc': {
        if (a.inst || a.match) return true; const k = m.k === 'batalha' ? 'batalha' : 'raide', n = k === 'batalha' ? 10 : m.n === 10 ? 10 : 5; const tst = !!m.tst && !!a.adm; if (m.tst && !a.adm) { note('Só o ADM abre sala de teste.'); return true } if (k === 'raide' && a.lvl < 50 && !tst) { note('A raide exige nível 50.'); return true }
        this.leaveRoom(a.uid); await this.w.snapV(a, m.snap); this.rooms.set('s' + t + a.uid, { id: 's' + t + a.uid, k, n, tst, am: (!!m.am || tst) && k === 'batalha', mem: [a.uid], t }); this.push();
        for (const [w2, b] of this.w.all()) if (b.uid !== a.uid && b.name && (!tst || b.adm)) this.w.send(w2, { t: 'xn', from: a.name, k, n, tst: tst ? 1 : 0, id: 's' + t + a.uid, gr: tst && a.party && b.party === a.party && !b.inst && !b.match && !this.roomOf(b.uid) ? 1 : 0 }); return true }
      case 'xj': {
        const r = this.rooms.get(String(m.id)); if (!r || a.inst || a.match) { note('Essa sala não existe mais.'); return true } if (r.tst && !a.adm) return true; if (r.mem.length >= r.n) { note('A sala está cheia.'); return true } if (r.k === 'raide' && a.lvl < 50 && !r.tst) { note('A raide exige nível 50.'); return true }
        this.leaveRoom(a.uid); await this.w.snapV(a, m.snap); r.mem.push(a.uid); this.push(); if (r.mem.length === r.n) for (const u of r.mem) this.to(u, { t: 'note', text: 'A sala está completa! O líder já pode começar.' }); return true }
      case 'xq': this.leaveRoom(a.uid); this.push(); return true;
      case 'xk': { const r = this.roomOf(a.uid); if (r && r.mem[0] === a.uid && +m.id !== a.uid) { this.leaveRoom(+m.id); this.to(+m.id, { t: 'note', text: 'O líder tirou você da sala.' }); this.push() } return true }
      case 'xg': {
        const r = this.roomOf(a.uid); if (!r || r.mem[0] !== a.uid) return true; const need = r.am ? 2 : r.n, n = r.mem.length;
        if (!this.teste && !r.tst && (n < need || (r.am && n % 2))) { note(r.am ? 'A amistosa precisa de times iguais (2, 4, 6, 8 ou 10 jogadores).' : `Precisa de ${r.n} jogadores de verdade para começar. Faltam ${r.n - n}.`); return true }
        this.rooms.delete(r.id); r.k === 'raide' ? this.raideStart(r, t) : this.batStart(r, t); this.push(); return true }
      case 'xout': this.leave(a, ws); return true;
    }
    if (m.t === 'xa') { const I = a.adm && a.inst && this.inst.get(a.inst); if (I && I.tst && !I.over) await this.admTeste(I, m, t); return true }
    if (!a.inst) return m.t[0] === 'x' && m.t.length === 2; const I = this.inst.get(a.inst), p = I && I.P.get(a.uid); if (!p) return false;
    switch (m.t) {
      case 'xd': {   // golpe no chefe, em múltiplos do ataque de quem bateu
        if (I.k !== 'raide' || p.dead || I.over) return true; if (t - (p.dt || 0) > 1000) { p.dt = t; p.da = 0 } let d = Math.max(0, Math.min(+m.d || 0, 25, 45 - p.da)); p.da += d; if (!d || dist(p, CX, CY + 1) > 24) return true; if (I.tonto > t) d *= 1.5;
        if (I.cura) { I.cura.d += d; I.cura.q.add(a.uid); d *= .25 } p.dmg += d; I.hp -= d; I.suja = 1; if (I.hp <= 0) await this.raideEnd(I, true, t); return true }
      case 'xh': { if (I.k !== 'raide') return true; p.hp = Math.max(0, Math.min(1, +m.hp || 0)); I.suja = 1; if (m.dead && !p.dead) { p.dead = 1; p.deadT = t; p.mortes++; this.allIn(I, { t: 'xo', k: 'caiu', id: a.uid }) } return true }
      case 'xr': { if (I.k !== 'raide' || p.dead) return true; if (t - (p.rt || 0) > 1000) { p.rt = t; p.ra = 0 } const v = Math.max(0, Math.min(+m.v || 0, .5, 1 - p.ra)); p.ra += v; if (!v) return true;   // cura em área: vale para quem está perto
        for (const [u, q] of I.P) if (u !== a.uid && !q.dead && dist(q, p.x, p.y) <= 9) { p.heal += Math.min(v, 1 - q.hp); q.hp = Math.min(1, q.hp + v); this.to(u, { t: 'xo', k: 'cura', v, de: a.uid }) } p.heal += v * .5; return true }
      case 'bk': { if (I.k !== 'batalha' || p.dead || I.over || t < I.t0) return true; const q = I.P.get(+m.to); if (!q || q.dead || q.time === p.time || q.prot > t || dist(p, q.x, q.y) > 15) return true;
        if (t - (p.dt || 0) > 1000) { p.dt = t; p.da = 0 } if (++p.da > 30) return true; const A = 1.5 * Math.max(1, p.atk); let h = Math.max(0, Math.min(+m.h || 0, p.cap)) * A / (A + q.def); if (q.sh > 0) { const s = Math.min(q.sh, h); q.sh -= s; h -= s } q.hp -= h; p.dmg += h; q.ult = a.uid; q.ut = t; q.suja = 1; (q.g = q.g || []).push([a.uid, Math.round(h)]); if (m.slow) q.lento = t + 1800; if (q.hp <= 0) this.morre(I, +m.to, q, t); return true }
      case 'bl': { if (I.k !== 'batalha' || p.dead) return true; if (t - (p.rt || 0) > 1000) { p.rt = t; p.ra = 0 } const v = Math.max(0, Math.min(+m.v || 0, p.mhp * .12 - p.ra)); p.ra += v; p.heal += Math.min(v, p.mhp - p.hp); p.hp = Math.min(p.mhp, p.hp + v); p.suja = 1;
        if (p.cls === 'sacerdotisa' && v > p.mhp * .005) for (const q of I.P.values()) if (q !== p && q.time === p.time && !q.dead && !q.off && q.hp < q.mhp && dist(q, p.x, p.y) <= 9) { const h = Math.min(q.mhp - q.hp, v / p.mhp / 3 * q.mhp); q.hp += h; p.heal += h; q.suja = 1 } return true }
      case 'bs': { if (I.k === 'batalha' && !p.dead && t - (p.st || 0) > 6000) { p.st = t; p.sh = Math.max(0, Math.min(+m.v || 0, p.mhp * .2)) } return true }
    }
    return false;
  }
  /* posição (chega pela mensagem comum "pos") */
  pos(a) { const I = a.inst && this.inst.get(a.inst), p = I && I.P.get(a.uid); if (p) { p.x = a.x; p.y = a.y } }
  gente(I) { let n = 0; for (const u of I.P.keys()) if (u > 0) n++; return n }   // robôs do teste têm número negativo
  leaveRoom(uid) { const r = this.roomOf(uid); if (!r) return; r.mem = r.mem.filter(u => u !== uid); if (!r.mem.length) this.rooms.delete(r.id) }
  leave(a, ws) { const I = a.inst && this.inst.get(a.inst); a.inst = ''; try { ws.serializeAttachment(a) } catch (e) { } if (!I) return; const p = I.P.get(a.uid); if (I.k === 'batalha' && p && p.band) this.soltaBand(I, p); if (p) p.fora = 1; I.P.delete(a.uid); I.saiu.push({ ...p }); this.allIn(I, { t: 'xo', k: 'saiu', id: a.uid, name: a.name }); if (!this.gente(I)) this.fecha(I) }
  /* caiu a conexão: a vaga fica guardada por 90 s */
  gone(a, ws) { if (this.w.all().some(([w, b]) => w !== ws && b.uid === a.uid && b.inst === a.inst)) return; this.leaveRoom(a.uid); const I = a.inst && this.inst.get(a.inst), p = I && I.P.get(a.uid); if (p && !I.over) { p.off = Date.now(); if (p.band) this.soltaBand(I, p); this.allIn(I, { t: 'note', text: `${a.name} perdeu a conexão. A vaga fica guardada por 90 segundos.` }) } else if (I) { I.P.delete(a.uid); if (!this.gente(I)) this.fecha(I) } this.push() }
  volta(a, ws) {
    for (const I of this.inst.values()) { const p = I.P.get(a.uid); if (!p || p.fora || I.over) continue; const dn = p.off; p.off = 0; if (dn) this.allIn(I, { t: 'note', text: `${a.name} voltou para a partida.` }); a.inst = I.id; ws.serializeAttachment(a); const t = Date.now(), b = { t: 'xi', tst: I.tst, id: I.id, k: I.k, n: I.n, em: Math.max(0, I.t0 - t), min: I.end - Math.max(t, I.t0), at: [p.x, p.y], de: 1 };
      this.w.send(ws, I.k === 'raide' ? { ...b, mhp: I.mhp, rev: I.rev, selos: SELOS, P: this.time(I) } : { ...b, time: p.time, S: this.lista(I), am: I.am, base: BT.base, torres: BT.torres, alvo: BT.alvo }); I.suja = 1; p.suja = 1; return true }
  }
  fecha(I) { this.inst.delete(I.id); if (!this.inst.size && this.tk) { clearInterval(this.tk); this.tk = null } }
  async premios(uid, t) { const v = await this.w.ctx.storage.get('rw' + uid) || {}, s = semana(t); return { 5: v[5] === s, 10: v[10] === s } }
  cria(r, t, k) {
    const I = { tst: r.tst ? 1 : 0, id: 'r:' + t + '_' + r.mem[0], k, n: r.n, am: r.am, t0: t + 6000, P: new Map(), saiu: [], over: 0, suja: 1 };
    for (const u of r.mem) { const s = this.sock(u); if (!s) continue; const [ws, a] = s, sn = (this.w.info.get(u) || {}).snap || {}; a.inst = I.id; a.q = 0; a.xl = 0; ws.serializeAttachment(a); I.P.set(u, { uid: u, name: a.name, cls: a.cls, lvl: a.lvl, hp: 1, dmg: 0, heal: 0, tank: 0, mortes: 0, ab: 0, x: 0, y: 0, dead: 0, sn }) }
    this.inst.set(I.id, I); this.start_(); return I;
  }
  tick(t) { for (const I of [...this.inst.values()]) { for (const [u, p] of I.P) if (p.off && t - p.off > 90e3) { I.P.delete(u); I.saiu.push({ ...p, fora: 1 }); this.allIn(I, { t: 'xo', k: 'saiu', id: u, name: p.name }) } if (!this.gente(I)) { this.fecha(I); continue } if (I.over) { if (t > I.over) this.fecha(I); continue } I.k === 'raide' ? this.raideTick(I, t) : this.batTick(I, t) } if (!this.inst.size && this.tk) { clearInterval(this.tk); this.tk = null } }

  /* ================================ TESTE DO ADM ================================
     Sala que só ADM abre e entra. Começa com qualquer número, não dá prêmio e não avisa ninguém.
     Raide: vida e golpe dividido na proporção de quem entrou. Batalha: robôs completam o 5×5. */
  async admTeste(I, m, t) {
    if (m.k === 'fim') return I.k === 'raide' ? this.raideEnd(I, !!m.v, t) : this.batEnd(I, m.v ? 0 : 1, t);
    if (I.k !== 'raide' || t < I.t0) return; I.suja = 1;
    if (m.k === 'imune') { I.imune = I.imune ? 0 : 1; this.allIn(I, { t: 'xo', k: 'imune', v: I.imune }) }
    const limpa = () => { I.ev = []; I.cura = null; I.tonto = 0; this.allIn(I, { t: 'xo', k: 'limpa' }) };
    if (m.k === 'fase' && [1, 2, 3, 4].includes(m.v)) { limpa(); I.hp = I.mhp * [0, 1, .74, .49, .24][m.v]; I.ph = m.v === 1 ? 1 : m.v - 1; I.rev = I.C.rev }
    if (m.k === 'golpe' && ['selos', 'juntos', 'cura'].includes(m.v)) { limpa(); I.fz = m.v }
  }
  robos(I, T2) {
    const R = [...I.P.keys()], md = k => R.reduce((s, u) => s + (+(I.P.get(u).sn[k]) || 0), 0) / R.length; R.forEach((u, i) => T2[i < 5 ? 0 : 1].push(u));
    const sn = { atk: md('atk') || 400, def: md('def') || 400, mhp: (md('mhp') || 20000) * .85 }; let n = 0;
    for (const L of T2) while (L.length < 5) { const u = -++n; I.P.set(u, { uid: u, bot: 1, name: 'Robô ' + n, cls: BCLS[(n - 1) % 8], lvl: 100, hp: 1, dmg: 0, heal: 0, tank: 0, mortes: 0, ab: 0, x: 0, y: 0, dead: 0, sn, cam: [] }); L.push(u) }
  }
  robosTick(I, t) {
    const cheio = t - (I.bp || 0) > 3000; if (cheio) I.bp = t;
    for (const p of I.P.values()) { if (!p.bot) continue;
      const pos = cheio || p.novo; p.novo = 0; let andou = 0;
      if (p.dead) { p.cam = []; p.no = null; continue }
      if (t >= I.t0) {
        const E = [...I.P.values()].filter(q => q.time !== p.time && !q.dead && !q.off && q.prot < t).sort((a, b) => dist(a, p.x, p.y) - dist(b, p.x, p.y))[0], d = E ? dist(E, p.x, p.y) : 99, casa = p.time ? 'B' : 'A';
        if (E && d < 6 && t > (p.ba || 0)) { p.ba = t + rnd(1100, 1700); const h = E.mhp * rnd(.025, .05); E.hp -= h; p.dmg += h; E.ult = p.uid; E.ut = t; E.suja = 1; (E.g = E.g || []).push([p.uid, Math.round(h)]); this.allIn(I, { t: 'act', id: p.uid, s: '0', x: p.x, y: p.y, d: 0, ts: [[E.x, E.y]] }); if (E.hp <= 0) this.morre(I, E.uid, E, t) }
        if (p.no == null) p.no = casa;
        if (p.band && p.ir !== casa && !p.cam.length) p.cam = rota(p.no, p.ir = casa);
        if (!p.cam.length && t > (p.fica || 0) && !p.band) {
          const i = ['1', '2', '3'].indexOf(p.no); if (i >= 0 && I.tor[i].d !== p.time && t < (p.max || 0)) p.fica = t + 1000;   // segura a torre até conquistar
          else { const L = ['1', '2', '3'].filter((q, j) => q !== p.no && I.tor[j].d !== p.time), al = Math.random() < .25 || !L.length ? (p.time ? 'A' : 'B') : pick(L); p.cam = al === p.no ? rota(p.no, casa) : rota(p.no, al); p.ir = al === p.no ? casa : al }
        }
        if (p.cam.length && (d > 4.5 || p.band)) { const [x, y] = p.cam.shift(); p.dir = Math.abs(x - p.x) >= Math.abs(y - p.y) ? x > p.x ? 3 : 2 : y > p.y ? 0 : 1; p.x = x; p.y = y; andou = 1; if (!p.cam.length) { p.no = p.ir; p.fica = t + 1500; p.max = t + 14000; p.ir = '' } }
      }
      if (pos) this.allIn(I, { t: 'pos', p: { id: p.uid, name: p.name, cls: p.cls, lvl: p.lvl, look: {}, cos: {}, map: I.id, x: p.x, y: p.y, dir: p.dir || 0 } }); else if (andou) this.allIn(I, { t: 'mv', id: p.uid, x: p.x, y: p.y, d: p.dir });
    }
  }

  /* ================================ RAIDE ================================ */
  raideStart(r, t) {
    const C = RAIDE[r.n], I = this.cria(r, t, 'raide'); I.C = C; I.nj = Math.max(1, I.P.size); I.mhp = I.hp = this.teste ? +(this.w.env.TESTE_HP || 0) || C.hp : C.hp; I.jun = C.juntos; if (I.tst) { I.mhp = I.hp = C.hp * I.nj / r.n; I.jun = C.juntos * I.nj / r.n } I.rev = C.rev; I.ph = 1; I.end = I.t0 + R_MIN; I.ev = []; I.sq = 0; I.next = I.t0 + 2500; I.auto = I.t0 + 3000; I.tJ = I.t0 + 26000; I.tS = I.t0 + 58000; I.tC = 0; I.tonto = 0; let i = 0;
    for (const p of I.P.values()) { p.x = 14 + (i % 5) * 2; p.y = 26 + (i / 5 | 0) * 2; i++ }
    i = 0; for (const u of I.P.keys()) this.to(u, { t: 'xi', tst: I.tst, k: 'raide', id: I.id, n: I.n, em: 6000, min: R_MIN, mhp: I.mhp, rev: I.rev, at: [14 + (i % 5) * 2, 26 + (i++ / 5 | 0) * 2], selos: SELOS, P: this.time(I) });
  }
  time(I) { return [...I.P.values()].map(p => ({ id: p.uid, name: p.name, cls: p.cls, lvl: p.lvl, time: p.time })) }
  ev(I, k, dur, o, t) { const e = { id: ++I.sq, k, at: t + dur, dur, ...o }; I.ev.push(e); this.allIn(I, { t: 'xe', e: { ...e, at: undefined } }); return e }
  vivos(I) { return [...I.P.values()].filter(p => !p.dead && !p.off) }
  fere(I, L, tipo) { if (I.imune) return; for (const [p, pct] of L) { p.tank += pct * 100; this.to(p.uid, { t: 'xo', k: 'dano', v: pct, tipo }) } }
  raideTick(I, t) {
    if (t < I.t0) return; const V = this.vivos(I), C = I.C, D = C.dano, f = I.hp / I.mhp, ph = Math.max(I.ph, f > .75 ? 1 : f > .5 ? 2 : f > .25 ? 3 : 4);   // a fase nunca volta
    if (ph !== I.ph) { I.ph = ph; this.allIn(I, { t: 'xo', k: 'fase', v: ph }); I.next = Math.max(I.next, t + 3200); if (ph === 3) I.tC = t + 14000 }
    /* quedas: volta em 9 s enquanto houver revividas do time */
    for (const p of I.P.values()) if (p.dead && t - p.deadT > 9000 && I.rev > 0) { I.rev--; p.dead = 0; p.hp = .6; this.allIn(I, { t: 'xo', k: 'volta', id: p.uid, rev: I.rev }); I.suja = 1 }
    if (!V.length && !(I.rev > 0 && [...I.P.values()].some(p => p.dead))) return void this.raideEnd(I, false, t);
    if (!V.length) { I.vazio = I.vazio || t; if (t - I.vazio > 1500) return void this.raideEnd(I, false, t) } else I.vazio = 0;
    /* resolve os golpes que chegaram na hora (120 ms de folga para a posição chegar) */
    for (const e of I.ev) if (!e.ok && t >= e.at + 120) { e.ok = 1; this.resolve(I, e, V, t) } I.ev = I.ev.filter(e => !e.ok);
    if (I.cura && t >= I.cura.at) { const c = I.cura; I.cura = null; const ok = c.d >= c.need && c.q.size >= c.gente; if (ok) { I.tonto = t + 5000; I.next = Math.max(I.next, t + 5200) } else I.hp = Math.min(I.mhp, I.hp + I.mhp * .12); this.allIn(I, { t: 'xo', k: ok ? 'interrompeu' : 'curou' }); I.suja = 1 }
    if (I.tonto > t) return this.estado(I, t);
    if (t > I.end) { if (t - (I.fur || 0) > 2500) { if (!I.fur) this.allIn(I, { t: 'xo', k: 'furia' }); I.fur = t; this.fere(I, V.map(p => [p, .55]), 'furia') } }
    else if (I.ph === 4 && t - (I.aura || 0) > 1000) { I.aura = t; this.fere(I, V.map(p => [p, .012 * D]), 'aura') }
    /* golpe comum: quem está mais perto segura; sem ninguém perto, atira pedras em todos */
    if (t >= I.auto && !I.cura && V.length) { I.auto = t + (I.ph === 4 ? 1700 : 2300); const q = V.slice().sort((a, b) => dist(a, CX, CY + 1) - dist(b, CX, CY + 1))[0]; if (dist(q, CX, CY + 1) <= 6.5) { this.allIn(I, { t: 'xo', k: 'soco', id: q.uid }); this.fere(I, [[q, .30 * D]], 'soco') } else { this.allIn(I, { t: 'xo', k: 'pedrada' }); this.fere(I, V.map(p => [p, .26 * D]), 'pedrada') } }
    /* mecânicas de grupo */
    const caido = I.rev > 0 && [...I.P.values()].some(p => p.dead && !p.off);   // espera quem vai voltar antes dos selos
    const fz = I.fz; I.fz = '';   // golpe pedido pelo ADM na sala de teste
    if (fz === 'selos' || (!fz && I.ph >= 2 && t >= I.tS && !I.cura && !caido)) { I.tS = t + (I.ph === 4 ? 52000 : 62000); I.next = t + 11000; I.tJ = Math.max(I.tJ, t + 14000); this.ev(I, 'selos', 10000, { sel: SELOS.slice().sort(() => Math.random() - .5).slice(0, Math.min(5, V.length)), nec: V.length >= 5 * C.selo ? C.selo : 1 }, t) }
    else if (fz === 'cura' || (!fz && I.ph >= 3 && t >= I.tC && !I.ev.some(e => e.k === 'selos'))) { I.tC = t + 55000; I.next = t + 9500; I.tJ = Math.max(I.tJ, t + 13000); I.cura = { at: t + 9000, d: 0, need: I.nj * 8.5 * 4.2, gente: Math.min(C.quebra, V.length), q: new Set() }; this.allIn(I, { t: 'xe', e: { id: ++I.sq, k: 'cura', dur: 9000, need: I.cura.need, gente: I.cura.gente } }) }
    else if (fz === 'juntos' || (!fz && t >= I.tJ && !I.cura && !I.ev.some(e => e.k === 'selos'))) { I.tJ = t + (I.ph === 4 ? 27000 : 36000); I.next = Math.max(I.next, t + 5600); const q = pick(V); if (q) this.ev(I, 'juntos', 5200, { x: q.x, y: q.y, r: 3 }, t) }
    else if (t >= I.next && V.length) {
      const gap = [0, 4300, 3700, 3200, 2600][I.ph] * (I.n === 10 ? .92 : 1); I.next = t + gap; const op = ['impacto', 'impacto', 'faixas', ...(I.ph >= 2 ? ['meteoros', 'anel'] : []), ...(I.ph >= 3 ? ['cruz', 'meteoros'] : []), ...(I.ph >= 4 ? ['anel', 'cruz'] : [])]; let k = pick(op); if (k === I.ultk) k = pick(op); I.ultk = k;
      const L = V.slice().sort(() => Math.random() - .5);
      if (k === 'impacto') this.ev(I, k, 1700, { c: L.slice(0, I.n === 10 ? 4 : I.ph > 2 ? 3 : 2).map(p => [p.x, p.y]), r: 2.6 }, t);
      if (k === 'meteoros') this.ev(I, k, 2300, { c: Array.from({ length: I.n === 10 ? 17 : 12 }, (_, i) => i < 2 && L[i] ? [L[i].x, L[i].y] : [Math.round(rnd(4, R_W - 5)), Math.round(rnd(12, R_H - 3))]), r: 2.3 }, t);
      if (k === 'faixas') { const s = Math.floor(rnd(0, 2)); this.ev(I, k, 2200, { v: [0, 1, 2, 3].filter(i => i % 2 === s).map(i => 3 + i * 8) }, t) }
      if (k === 'cruz') { const q = pick(L); this.ev(I, k, 2100, { x: q.x, y: q.y, r: 1.6 }, t) }
      if (k === 'anel') this.ev(I, k, 2700, { dentro: Math.random() < .5 ? 1 : 0, r: 11 }, t);
    }
    this.estado(I, t);
  }
  estado(I, t) { if (t - (I.et || 0) < (I.suja ? 400 : 2000)) return; I.et = t; I.suja = 0; this.allIn(I, { t: 'xt', hp: Math.max(0, Math.round(I.hp * 10) / 10), ph: I.ph, rev: I.rev, fim: I.end - t, cura: I.cura ? [Math.min(1, I.cura.d / I.cura.need), I.cura.q.size, I.cura.gente] : 0, tonto: Math.max(0, I.tonto - t), P: [...I.P.values()].map(p => [p.uid, Math.round(p.hp * 100), p.dead ? Math.max(0, 9 - Math.floor((t - p.deadT) / 1000)) : -1]) }) }
  resolve(I, e, V, t) {
    const D = I.C.dano, at = (p, x, y, r) => Math.hypot(p.x - x, (p.y - y) / .8) <= r + .35;
    if (e.k === 'impacto' || e.k === 'meteoros') this.fere(I, V.filter(p => e.c.some(([x, y]) => at(p, x, y, e.r))).map(p => [p, (e.k === 'impacto' ? .62 : .55) * D]), e.k);
    if (e.k === 'faixas') this.fere(I, V.filter(p => e.v.some(x => p.x >= x && p.x < x + 8)).map(p => [p, .7 * D]), e.k);
    if (e.k === 'cruz') this.fere(I, V.filter(p => Math.abs(p.x - e.x) <= e.r || Math.abs(p.y - e.y) <= e.r).map(p => [p, .62 * D]), e.k);
    if (e.k === 'anel') this.fere(I, V.filter(p => (dist(p, CX, CY + 1) <= e.r) === !!e.dentro).map(p => [p, .78 * D]), e.k);
    if (e.k === 'juntos') { const L = V.filter(p => at(p, e.x, e.y, e.r)); if (!L.length) this.fere(I, V.map(p => [p, .7 * D]), 'juntos'); else this.fere(I, L.map(p => [p, I.jun / L.length]), 'juntos'); this.allIn(I, { t: 'xo', k: 'dividiu', v: L.length }) }
    if (e.k === 'selos') { const c = e.sel.map(([x, y]) => V.filter(p => at(p, x, y, 1.7)).length), ok = c.every(q => q >= e.nec); this.allIn(I, { t: 'xo', k: ok ? 'selou' : 'falhou', c }); if (ok) { I.tonto = t + 7000; I.next = Math.max(I.next, t + 7200); for (const p of V) if (e.sel.some(([x, y]) => at(p, x, y, 1.7))) p.ab += 1 } else { this.fere(I, V.map(p => [p, .85 * D]), 'selos'); I.hp = Math.min(I.mhp, I.hp + I.mhp * .05) } }
  }
  async raideEnd(I, win, t) {
    if (I.over) return; I.over = t + 90e3; if (!I.tst) this.w.placar('raide', [...I.P.values()].map(p => [p.cls, win])); if (win && !I.tst) this.w.rankG('raide', [...I.P.values()].filter(p => p.dmg > 0 || p.heal > 0).map(p => ({ id: p.uid, name: p.name, cls: p.cls })), { n: I.n, tempo: t - I.t0 }); const L = [...I.P.values(), ...I.saiu].map(p => ({ id: p.uid, name: p.name, cls: p.cls, dmg: Math.round(p.dmg), heal: Math.round(p.heal * 100), tank: Math.round(p.tank), mortes: p.mortes, fora: p.fora })), s = semana(t);
    for (const p of [...I.P.values()]) { let pr = 0; if (win && !I.tst) { const v = await this.w.ctx.storage.get('rw' + p.uid) || {}; if (v[I.n] !== s && p.dmg > 0) { v[I.n] = s; await this.w.ctx.storage.put('rw' + p.uid, v); pr = 1 } } this.to(p.uid, { t: 'xf', k: 'raide', n: I.n, win, tst: I.tst, tempo: t - I.t0, hp: Math.max(0, I.hp / I.mhp), L, premio: pr }) }
    if (win && !I.tst) for (const [ws, b] of this.w.all()) if (!I.P.has(b.uid)) this.w.send(ws, { t: 'note', text: `O Colosso Ancestral caiu na raide ${I.C.nome}! Parabéns a ${L.map(p => p.name).join(', ')}.` });
  }

  /* ================================ BATALHA ================================ */
  batStart(r, t) {
    const I = this.cria(r, t, 'batalha'); I.end = I.t0 + BT.min; I.pts = [0, 0]; I.tor = BT.torres.map(() => ({ d: -1, p: 0 })); I.band = [{ st: 0 }, { st: 0 }]; let i = 0;
    /* quem está no mesmo grupo fica junto; o resto completa os times */
    const pt = new Map(this.w.all().map(([, a]) => [a.uid, a.party || 'u' + a.uid])), G = Object.values([...I.P.keys()].reduce((o, u) => ((o[pt.get(u)] = o[pt.get(u)] || []).push(u), o), {})).sort((a, b) => b.length - a.length), T2 = [[], []], half = Math.ceil(I.P.size / 2);
    if (I.tst) this.robos(I, T2);
    else for (const g of G) for (const u of g) { const k = T2[0].length <= T2[1].length ? 0 : 1, pref = T2[0].includes(g[0]) ? 0 : T2[1].includes(g[0]) ? 1 : k; T2[T2[pref].length < half ? pref : 1 - pref].push(u) }
    T2.forEach((L, k) => L.forEach((u, j) => { const p = I.P.get(u), s = p.sn; Object.assign(p, { time: k, atk: Math.min(+s.atk || 1, 1500), def: Math.max(0, Math.min(+s.def || 0, 4000)), mhp: Math.max(1, Math.min(+s.mhp || 1000, 1e6)), kills: 0, caps: 0, tor: 0, sh: 0, x: BT.base[k][0], y: BT.base[k][1] - 4 + j * 2 }); p.hp = p.mhp; p.cap = Math.round(p.atk * 16); p.prot = I.t0 + 3000 }));
    const S = this.lista(I);
    for (const p of I.P.values()) this.to(p.uid, { t: 'xi', tst: I.tst, k: 'batalha', id: I.id, em: 6000, min: BT.min, time: p.time, at: [p.x, p.y], S, am: I.am, base: BT.base, torres: BT.torres, alvo: BT.alvo });
  }
  lista(I) { return [...I.P.values()].map(p => ({ id: p.uid, name: p.name, cls: p.cls, time: p.time, mhp: p.mhp, def: p.def, atk: p.atk })) }
  morre(I, uid, p, t) { p.dead = 1; p.deadT = t; p.hp = 0; p.mortes++; p.sh = 0; const k = I.P.get(p.ult); if (k && k !== p) { k.kills++; I.pts[k.time] += 10 } if (p.band) this.soltaBand(I, p); this.allIn(I, { t: 'xo', k: 'matou', id: uid, por: p.ult, em: this.espera(I, t) }) }
  espera(I, t) { return 6 + Math.min(8, Math.floor((t - I.t0) / 90e3)) }
  soltaBand(I, p) { const b = I.band[1 - p.time]; p.band = 0; Object.assign(b, { st: 2, x: p.x, y: p.y, quem: 0, tt: Date.now() }); this.allIn(I, { t: 'xo', k: 'caiuband', time: 1 - p.time }); I.suja = 1 }
  batTick(I, t) {
    if (I.tst) this.robosTick(I, t); if (t < I.t0) return; const V = this.vivos(I);
    for (const p of I.P.values()) { if (p.dead && t - p.deadT > this.espera(I, t) * 1000) { p.dead = 0; p.hp = p.mhp; p.prot = t + 3000; p.x = BT.base[p.time][0]; p.y = BT.base[p.time][1]; this.allIn(I, { t: 'xo', k: 'nasceu', id: p.uid, at: BT.base[p.time] }); p.suja = 1 } if (!p.dead && p.hp < p.mhp && t - (p.ut || 0) > 6000 && t - (p.rg || 0) > 1000) { p.rg = t; p.hp = Math.min(p.mhp, p.hp + p.mhp * (dist(p, ...BT.base[p.time]) < 6 ? .15 : .03)); p.suja = 1 } }
    /* torres: fica com quem estiver em maior número perto dela */
    I.tor.forEach((o, i) => { const [x, y] = BT.torres[i], n = [0, 1].map(k => V.filter(p => p.time === k && dist(p, x, y + 1) <= 4.2).length), dif = n[0] - n[1]; if (!dif) return; const alvo = dif > 0 ? 0 : 1, passo = Math.min(3, Math.abs(dif)) * .2 / 7 * (alvo ? 1 : -1), a = o.p; o.p = Math.max(-1, Math.min(1, o.p + passo)); if (a !== o.p) I.suja = 1; const novo = o.p <= -1 ? 0 : o.p >= 1 ? 1 : (o.d === 0 && o.p > 0) || (o.d === 1 && o.p < 0) ? -1 : o.d; if (novo !== o.d) { o.d = novo; if (novo >= 0) { for (const p of V) if (p.time === novo && dist(p, x, y + 1) <= 4.2) p.tor++; I.pts[novo] += 15 } this.allIn(I, { t: 'xo', k: 'torre', i, d: novo }) } });
    if (t - (I.pt || 0) >= 1000) { I.pt = t; for (const o of I.tor) if (o.d >= 0) { I.pts[o.d] += 1; I.suja = 1 } }
    /* bandeiras: pegue a do outro time e leve até a sua base (a sua precisa estar lá) */
    for (const k of [0, 1]) { const b = I.band[k], [hx, hy] = BT.base[k], bx = b.st === 2 ? b.x : hx, by = b.st === 2 ? b.y : hy;
      if (b.st !== 1) { const q = V.find(p => p.time !== k && dist(p, bx, by) <= 1.6); if (q) { Object.assign(b, { st: 1, quem: q.uid }); q.band = 1; this.allIn(I, { t: 'xo', k: 'pegou', id: q.uid, time: k }); I.suja = 1 } else if (b.st === 2 && (t - b.tt > 20000 || V.some(p => p.time === k && dist(p, bx, by) <= 1.6))) { b.st = 0; this.allIn(I, { t: 'xo', k: 'voltou', time: k }); I.suja = 1 } }
      else { const q = I.P.get(b.quem); if (!q || q.dead) { b.st = 0; continue } const [mx, my] = BT.base[q.time]; if (dist(q, mx, my) <= 2 && I.band[q.time].st === 0) { b.st = 0; q.band = 0; q.caps++; I.pts[q.time] += 150; this.allIn(I, { t: 'xo', k: 'entregou', id: q.uid, time: k }); I.suja = 1 } } }
    if (t - (I.ht || 0) >= 200) { I.ht = t; const L = [...I.P.values()].filter(p => p.suja); if (L.length) this.allIn(I, { t: 'bh', L: L.map(p => { const o = [p.uid, Math.max(0, Math.round(p.hp)), Math.round(p.sh), p.lento > t ? 1 : 0, (p.g || []).slice(-6)]; p.suja = 0; p.g = []; return o }) }) }
    if (t - (I.et || 0) >= (I.suja ? 400 : 2000)) { I.et = t; I.suja = 0; this.allIn(I, { t: 'xt', pts: I.pts, fim: I.end - t, tor: I.tor.map(o => [o.d, Math.round(o.p * 100)]), band: I.band.map(b => [b.st, b.quem || 0, b.x | 0, b.y | 0]) }) }
    const n0 = [...I.P.values()].filter(p => !p.time).length, vazio = !n0 ? 1 : n0 === I.P.size ? 0 : -1;
    if (I.pts[0] >= BT.alvo || I.pts[1] >= BT.alvo || t > I.end || vazio >= 0) this.batEnd(I, vazio >= 0 ? vazio : I.pts[0] === I.pts[1] ? -1 : I.pts[0] > I.pts[1] ? 0 : 1, t);
  }
  batEnd(I, w, t) { if (I.over) return; I.over = t + 90e3; if (!I.am && w >= 0) this.w.placar('batalha', [...I.P.values()].map(p => [p.cls, p.time === w])); if (!I.am && !I.tst && w >= 0 && t - I.t0 > 60e3) for (const k of [0, 1]) this.w.rankG('5x5', [...I.P.values(), ...I.saiu].filter(p => p.time === k).map(p => ({ id: p.uid, name: p.name, cls: p.cls })), { win: k === w }); const L = [...I.P.values(), ...I.saiu].map(p => ({ id: p.uid, name: p.name, cls: p.cls, time: p.time, dmg: Math.round(p.dmg), heal: Math.round(p.heal), kills: p.kills, mortes: p.mortes, caps: p.caps, tor: p.tor, fora: p.fora })); for (const p of I.P.values()) this.to(p.uid, { t: 'xf', tst: I.tst, k: 'batalha', w, win: w === p.time, emp: w < 0, pts: I.pts, tempo: t - I.t0, L, am: I.am, premio: !I.am && t - I.t0 > 60e3 }) }
}
