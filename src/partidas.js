/* =====================================================================
   PARTIDAS — salas e batalha 5×5. A luta das raides e quests fica em chefe.js.
   Tudo é decidido aqui no servidor: vida do chefe, golpes, selos, golpe
   dividido, cura interrompida, vida na batalha, torres, bandeiras e prêmio.
   O jogo de cada um só mostra e manda onde está e quanto bateu.
   ===================================================================== */
import { RAIDES, CHEFES, QUESTS, NIVEIS_RAIDE } from './regras.js';
import { Chefe } from './chefe.js';
import { Quest } from './quest.js';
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
const REP = new Map(), freio = (k, n, ms) => { const t = Date.now(), L = (REP.get(k) || []).filter(x => t - x < ms); if (L.length >= n) return true; L.push(t); REP.set(k, L); if (REP.size > 1000) REP.delete(REP.keys().next().value); return false };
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
  list(adm) { const A = new Map(this.w.all().map(([, a]) => [a.uid, a])); return [...this.rooms.values()].filter(r => adm || !r.tst).map(r => ({ id: r.id, tst: r.tst ? 1 : 0, k: r.k, n: r.n, am: r.am, nv: r.nv, q: r.q, lead: r.mem[0], mem: r.mem.map(u => { const a = A.get(u) || {}; return { id: u, name: a.name || '?', cls: a.cls, lvl: a.lvl } }) })) }
  push() { const L = this.list(0), LA = this.list(1); for (const [ws, a] of this.w.all()) if (a.xl || this.roomOf(a.uid)) this.w.send(ws, { t: 'xs', rooms: a.adm ? LA : L }) }
  start_() { if (!this.tk) this.tk = setInterval(() => { try { this.tick(Date.now()) } catch (e) { console.log('partidas', e && e.stack) } }, 200) }
  /* ---------- mensagens ---------- */
  async msg(ws, a, m, t, save) {
    const note = text => this.w.send(ws, { t: 'note', text });
    switch (m.t) {
      case 'xl': a.xl = 1; save(); this.w.send(ws, { t: 'xs', rooms: this.list(a.adm), premio: await this.premios(a.uid, t) }); return true;
      case 'xu': a.xl = 0; save(); return true;
      case 'ql': this.w.send(ws, { t: 'ql', e: await this.questEstado(a.uid, a.cid || '') }); return true;
      case 'qe': {   // entra sozinho (ou o ADM testando)
        const tst = !!(m.tst && a.adm), q = String(m.q), nao = this.questNao(a, q, !tst); if (nao) { note(nao); return true } this.leaveRoom(a.uid); this.push(); await this.questStart({ mem: [a.uid], q, tst, deco: tst && m.deco ? 1 : 0 }, t); return true }
      case 'xc': {
        if (m.k === 'quest') { const q = String(m.q), nao = this.questNao(a, q, 1); if (nao) { note(nao); return true } this.leaveRoom(a.uid); const id = 's' + t + a.uid; this.rooms.set(id, { id, k: 'quest', q, n: 5, nv: QUESTS[q].nv, mem: [a.uid], t }); a.xl = 1; save(); this.push(); for (const [w2, b] of this.w.all()) if (b.uid !== a.uid && b.name && a.party && b.party === a.party) this.w.send(w2, { t: 'xn', from: a.name, k: 'quest', q, id }); return true }
        if (a.inst || a.match) return true; const k = m.k === 'batalha' ? 'batalha' : 'raide', n = k === 'batalha' ? 10 : m.n === 10 ? 10 : 5; const tst = !!m.tst && !!a.adm; if (m.tst && !a.adm) { note('Só o ADM abre sala de teste.'); return true } if (k === 'raide' && a.lvl < 50 && !tst) { note('A raide exige nível 50.'); return true }
        const nv = k === 'raide' ? this.nivelRaide(m.nv, tst ? 1e9 : a.lvl) : 0; if (freio('x' + a.uid, 1, 8000)) { note('Espere alguns segundos para abrir outra sala.'); return true } this.leaveRoom(a.uid); if (!(await this.w.snapV(a, m.snap)) && !a.adm) { note('Espere o seu personagem ser salvo e tente de novo.'); return true } this.leaveRoom(a.uid); this.rooms.set('s' + t + a.uid, { id: 's' + t + a.uid, k, n, nv, tst, am: (!!m.am || tst) && k === 'batalha', mem: [a.uid], t }); this.push();
        for (const [w2, b] of this.w.all()) if (b.uid !== a.uid && b.name && (!tst || b.adm)) this.w.send(w2, { t: 'xn', from: a.name, k, n, nv, tst: tst ? 1 : 0, id: 's' + t + a.uid, gr: tst && a.party && b.party === a.party && !b.inst && !b.match && !this.roomOf(b.uid) ? 1 : 0 }); return true }
      case 'xj': {
        const r = this.rooms.get(String(m.id)); if (!r || a.inst || a.match) { note('Essa sala não existe mais.'); return true } if (r.tst && !a.adm) return true; if (r.mem.length >= r.n) { note('A sala está cheia.'); return true } if (r.k === 'raide' && a.lvl < 50 && !r.tst) { note('A raide exige nível 50.'); return true } if (r.k === 'quest') { const nao = this.questNao(a, r.q, 0); if (nao) { note(nao); return true } }
        this.leaveRoom(a.uid); if (!(await this.w.snapV(a, m.snap)) && !a.adm) { note('Espere o seu personagem ser salvo e tente de novo.'); return true }
        this.leaveRoom(a.uid); if (this.rooms.get(r.id) !== r || r.mem.includes(a.uid) || r.mem.length >= r.n || (this.sock(a.uid) || [0, {}])[1].inst) { note('Não deu para entrar nessa sala.'); this.push(); return true } r.mem.push(a.uid); this.push(); if (r.mem.length === r.n) for (const u of r.mem) this.to(u, { t: 'note', text: 'A sala está completa! O líder já pode começar.' }); return true }
      case 'xq': this.leaveRoom(a.uid); this.push(); return true;
      case 'xv': { const r = this.roomOf(a.uid); if (r && r.k === 'raide' && r.mem[0] === a.uid) { r.nv = this.nivelRaide(m.nv, r.tst ? 1e9 : a.lvl); this.push() } return true }   // o líder troca o nível do chefe
      case 'xk': { const r = this.roomOf(a.uid); if (r && r.mem[0] === a.uid && +m.id !== a.uid && r.mem.includes(+m.id)) { this.leaveRoom(+m.id); this.to(+m.id, { t: 'note', text: 'O líder tirou você da sala.' }); this.push() } return true }
      case 'xg': {
        const r = this.roomOf(a.uid); if (!r || r.mem[0] !== a.uid) return true; r.mem = [...new Set(r.mem)].filter(u => { const s = this.sock(u); return s && !s[1].inst && !s[1].match }); if (r.mem[0] !== a.uid) return true; const need = r.k === 'quest' ? 1 : r.am ? 2 : r.n, n = r.mem.length;
        if (!this.teste && !r.tst && (n < need || (r.am && n % 2))) { note(r.am ? 'A amistosa precisa de times iguais (2, 4, 6, 8 ou 10 jogadores).' : `Precisa de ${r.n} jogadores de verdade para começar. Faltam ${r.n - n}.`); return true }
        this.rooms.delete(r.id); if (r.k === 'quest') await this.questStart(r, t); else if (r.k === 'raide') await this.raideStart(r, t); else this.batStart(r, t); this.push(); return true }
      case 'xout': this.leave(a, ws); return true;
    }
    if (m.t === 'xa') { const I = a.adm && a.inst && this.inst.get(a.inst); if (I && I.tst && !I.over) await this.admTeste(I, m, t); return true }
    if (!a.inst) return m.t[0] === 'x' && m.t.length === 2; const I = this.inst.get(a.inst), p = I && I.P.get(a.uid); if (!p) return false; if (I.k !== 'batalha') return this.chefeMsg(I, p, a, m, t);
    switch (m.t) {
      case 'xz': if (!p.dead && t - (p.zt || 0) > 5300) { p.zt = t; p.inv = t + 620 } return true;
      case 'bk': { if (I.k !== 'batalha' || p.dead || I.over || t < I.t0) return true; const q = I.P.get(+m.to); if (!q || q.dead || q.time === p.time || q.prot > t || q.inv > t || dist(p, q.x, q.y) > 15) return true;
        if (t - (p.dt || 0) > 1000) { p.dt = t; p.da = 0 } if (++p.da > 30) return true; const A = 1.5 * Math.max(1, p.atk); let h = Math.max(0, Math.min(+m.h || 0, p.cap)) * A / (A + q.def); if (q.sh > 0) { const s = Math.min(q.sh, h * .5);   // o escudo segura metade do golpe
           q.sh -= s; h -= s } q.hp -= h; p.dmg += h; q.tank += h; q.ult = a.uid; q.ut = t; q.suja = 1; (q.g = q.g || []).push([a.uid, Math.round(h)]); if (m.slow) q.lento = t + 1800; if (q.hp <= 0) this.morre(I, +m.to, q, t); return true }
      case 'bl': { if (I.k !== 'batalha' || p.dead) return true; if (m.pot) { if (t - (p.pt || 0) < 3500 || (p.pn = p.pn || 0) >= 10) return true; p.pt = t; p.pn++ } const cb = Math.min(.9, (p.cb ?? .9) + (t - (p.rt || t)) / 1000 * .06); p.rt = t;   // cura: guarda até 90% da vida e junta 6% por segundo; poção é contada à parte
        const v = m.pot ? p.mhp * .35 : Math.max(0, Math.min(+m.v || 0, p.mhp * cb)); p.cb = m.pot ? cb : cb - v / p.mhp; p.heal += Math.min(v, p.mhp - p.hp); p.hp = Math.min(p.mhp, p.hp + v); p.suja = 1;
        if (p.cls === 'sacerdotisa' && !m.pot && v > p.mhp * .005) for (const q of I.P.values()) if (q !== p && q.time === p.time && !q.dead && !q.off && q.hp < q.mhp && dist(q, p.x, p.y) <= 9) { const h = Math.min(q.mhp - q.hp, v / p.mhp / 3 * q.mhp); q.hp += h; p.heal += h; q.suja = 1 } return true }
      case 'bs': { if (I.k === 'batalha' && !p.dead && t - (p.st || 0) > 6000) { p.st = t; p.sh = Math.max(0, Math.min(+m.v || 0, p.mhp * .45)) } return true }
    }
    return false;
  }
  /* posição (chega pela mensagem comum "pos") */
  pos(a) { const I = a.inst && this.inst.get(a.inst), p = I && I.P.get(a.uid); if (!p) return;
    /* v107: anda no máximo 14 quadros por segundo (com folga para as habilidades de salto) e nunca sai do mapa */
    const t = Date.now(), W = I.k === 'batalha' ? BT.W : 80, H = I.k === "batalha" ? BT.H : 110; if (a.x < 0 || a.y < 0 || a.x >= W || a.y >= H) return; p.pb = Math.min(16, (p.pb ?? 16) + (t - (p.pt0 || t)) / 1000 * 14); p.pt0 = t; const d = Math.max(Math.abs(a.x - p.x), Math.abs(a.y - p.y)); if (d > p.pb && t > I.t0) return; p.pb -= d; p.x = a.x; p.y = a.y }
  gente(I) { let n = 0; for (const u of I.P.keys()) if (u > 0) n++; return n }   // robôs do teste têm número negativo
  nivelRaide(v, max) { const L = NIVEIS_RAIDE.filter(n => n <= Math.max(50, max)); return L.includes(+v) ? +v : L[L.length - 1] }
  leaveRoom(uid) { const r = this.roomOf(uid); if (!r) return; r.mem = r.mem.filter(u => u !== uid); if (!r.mem.length) this.rooms.delete(r.id) }
  leave(a, ws) { const I = a.inst && this.inst.get(a.inst); a.inst = ''; try { ws.serializeAttachment(a) } catch (e) { } if (!I) return; const p = I.P.get(a.uid); if (I.k === 'batalha' && p && p.band) this.soltaBand(I, p); if (p) p.fora = 1; I.P.delete(a.uid); I.saiu.push({ ...p }); this.allIn(I, { t: 'xo', k: 'saiu', id: a.uid, name: a.name }); if (!this.gente(I)) this.fecha(I) }
  /* caiu a conexão: a vaga fica guardada por 90 s */
  gone(a, ws) { if (this.w.all().some(([w, b]) => w !== ws && b.uid === a.uid && b.inst === a.inst)) return; this.leaveRoom(a.uid); const I = a.inst && this.inst.get(a.inst), p = I && I.P.get(a.uid); if (p && !I.over) { p.off = Date.now(); if (p.band) this.soltaBand(I, p); this.allIn(I, { t: 'note', text: `${a.name} perdeu a conexão. A vaga fica guardada por 90 segundos.` }) } else if (I) { I.P.delete(a.uid); if (!this.gente(I)) this.fecha(I) } this.push() }
  volta(a, ws) {
    for (const I of this.inst.values()) { const p = I.P.get(a.uid); if (!p || p.fora || I.over) continue; const dn = p.off; p.off = 0; if (dn) this.allIn(I, { t: 'note', text: `${a.name} voltou para a partida.` }); a.inst = I.id; ws.serializeAttachment(a); const t = Date.now(), b = { t: 'xi', tst: I.tst, id: I.id, k: I.k, n: I.n, em: Math.max(0, I.t0 - t), min: I.end - Math.max(t, I.t0), at: [p.x, p.y], de: 1 };
      this.w.send(ws, I.k !== 'batalha' ? { ...this.entrada(I, t), at: [p.x, p.y], de: 1 } : { ...b, time: p.time, S: this.lista(I), am: I.am, base: BT.base, torres: BT.torres, alvo: BT.alvo }); I.suja = 1; p.suja = 1; return true }
  }
  fecha(I) { this.inst.delete(I.id); if (!this.inst.size && this.tk) { clearInterval(this.tk); this.tk = null } }
  async premios(uid, t) { const v = await this.w.ctx.storage.get('rw' + uid) || {}, s = semana(t); return { 5: v[5] === s, 10: v[10] === s } }
  cria(r, t, k) {
    const I = { tst: r.tst ? 1 : 0, id: 'r:' + t + '_' + r.mem[0], k, n: r.n, am: r.am, t0: t + 6000, P: new Map(), saiu: [], over: 0, suja: 1 };
    for (const u of r.mem) { const s = this.sock(u); if (!s) continue; const [ws, a] = s, sn = (this.w.info.get(u) || {}).snap || {}; a.inst = I.id; a.q = 0; a.xl = 0; ws.serializeAttachment(a); I.P.set(u, { uid: u, name: a.name, cls: a.cls, lvl: a.lvl, hp: 1, dmg: 0, heal: 0, tank: 0, mortes: 0, ab: 0, x: 0, y: 0, dead: 0, sn }) }
    this.inst.set(I.id, I); this.start_(); return I;
  }
  /* medidor do grupo: uma vez por segundo, só quando muda */
  medidor(I, t) { if (t - (I.mdT || 0) < 1000 || t < I.t0) return; I.mdT = t; const r = I.k !== 'batalha', L = [...I.P.values()].map(p => [p.uid, Math.round(p.dmg), Math.round(p.heal * (r ? 100 : 1)), Math.round(p.tank)]), k = L.join(); if (k === I.mdK) return; I.mdK = k; this.allIn(I, { t: 'xm', L }) }
  tick(t) { for (const I of [...this.inst.values()]) { if (!I.over) this.medidor(I, t); for (const [u, p] of I.P) if (p.off && t - p.off > 90e3) { I.P.delete(u); I.saiu.push({ ...p, fora: 1 }); this.allIn(I, { t: 'xo', k: 'saiu', id: u, name: p.name }) } if (!this.gente(I)) { this.fecha(I); continue } if (I.over) { if (t > I.over) this.fecha(I); continue } I.k === 'raide' ? this.raideTick(I, t) : I.k === 'quest' ? this.questTick(I, t) : this.batTick(I, t) } if (!this.inst.size && this.tk) { clearInterval(this.tk); this.tk = null } }

  /* ================================ TESTE DO ADM ================================
     Sala que só ADM abre e entra. Começa com qualquer número, não dá prêmio e não avisa ninguém.
     Raide: vida e golpe dividido na proporção de quem entrou. Batalha: robôs completam o 5×5. */
  async admTeste(I, m, t) {
    if (m.k === 'fim') return I.k === 'quest' ? this.questEnd(I, t) : I.k === 'raide' ? this.raideEnd(I, !!m.v, t) : this.batEnd(I, m.v ? 0 : 1, t);
    if (I.k === 'batalha' || t < I.t0) return; if (m.k === 'etapa' && I.Q) { for (const s of [...I.sv.values()]) this.svMorre(I, s); I.ev = []; I.q = null; I.et = Math.max(0, Math.min(2, m.v | 0)); I.comeca = t + 500; this.allIn(I, { t: 'xo', k: 'porta', n: I.et }); return } I.suja = 1;
    if (m.k === 'imune') { I.imune = I.imune ? 0 : 1; this.allIn(I, { t: 'xo', k: 'imune', v: I.imune }) }
    const limpa = () => { I.ev = []; I.cura = null; I.tonto = 0; I.escudo = 0; for (const s of [...I.sv.values()]) this.svMorre(I, s); this.allIn(I, { t: 'xo', k: 'limpa' }) };
    if (m.k === 'atk' && I.B.g.flat().includes(m.v)) { this.golpe(I, m.v, this.vivos(I), t, 4); I.next = t + 3500 }
    if (m.k === 'fase' && [1, 2, 3, 4].includes(m.v)) { limpa(); if (I.B.fases === 3) { I.hp = I.mhp * [0, 1, .66, .33, .1][m.v]; I.ph = Math.min(3, m.v) } else { I.hp = I.mhp * [0, 1, .74, .49, .24][m.v]; I.ph = m.v === 1 ? 1 : m.v - 1 } if (I.R0) I.rev = I.R0.rev }
    if (m.k === 'golpe' && ['selos', 'juntos', 'cura', 'servos', 'abrigo'].includes(m.v)) { limpa(); I.fz = m.v }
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
Object.assign(Partidas.prototype, Chefe, Quest);
