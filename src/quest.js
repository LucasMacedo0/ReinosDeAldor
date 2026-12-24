/* =====================================================================
   QUESTS DO SANTUÁRIO (v58) — duas salas de desafio e um chefe.
   Sem limite de tempo, de vidas ou de poções. Quem cai sozinho recomeça
   do início e o chefe volta inteiro; em grupo, um amigo levanta o outro
   ficando 4 segundos ao lado. Se todos caem, recomeça.
   Prêmios decididos e registrados aqui (storage e chars.srv.qs).
   ===================================================================== */
import { CHEFES, QUESTS, SALAS_Q, chefeMapa, questMescla, Q_DIAS, Q_MITICA, GEMS } from './regras.js';
const pick = L => L[Math.floor(Math.random() * L.length)], rnd = (a, b) => a + Math.random() * (b - a), dist = (a, x, y) => Math.hypot(a.x - x, a.y - y), perto = (p, x, y, r) => Math.hypot(p.x - x, (p.y - y) / .8) <= r + .35;
export const Quest = {
  chaveQ(p) { return 'qs' + p.uid + ':' + (p.cid || '') },
  async questEstado(uid, cid) { return await this.w.ctx.storage.get('qs' + uid + ':' + cid) || { m: {}, s: {}, v: {} } },
  /* pode entrar? devolve o motivo quando não */
  questNao(a, q, lider) { const Q = Object.hasOwn(QUESTS, q) ? QUESTS[q] : null; if (!Q) return 'Esse portal não existe.'; if (a.inst || a.match) return 'Termine a partida em que você está.'; if (lider && !a.adm && a.lvl < Q.nv) return `${Q.n} exige nível ${Q.nv.toLocaleString('pt-BR')}. Você pode ir com um amigo que já tenha esse nível.`; if (a.lvl < 30 && !a.adm) return 'Junte pelo menos nível 30 antes de entrar no Santuário.'; return '' },
  async questStart(r, t) {
    const ed = await this.w.mundoDe('aldor-adm-quests'), Q = questMescla(r.q, ed) || QUESTS[r.q], fo = Q.forca || 1, B = { ...CHEFES[Q.chefe], d: CHEFES[Q.chefe].d * Math.sqrt(fo) }, F = await this.fichas(r.mem), I = this.cria({ ...r, n: 5 }, t, 'quest'); I.t0 = t + 3000; I.Q = Q; I.tent = 0; I.rows = chefeMapa(1, Q.forma); let i = 0; for (const p of I.P.values()) { p.f = F.get(p.uid); const s = this.sock(p.uid); p.cid = s ? s[1].cid : '' }
    this.arma(I, B, Q.nv, 1 + .75 * (I.P.size - 1)); I.vv = I.nj; I.mhp = I.hp = this.teste && +this.w.env.TESTE_HP ? +this.w.env.TESTE_HP : I.nj * I.R.u * (B.seg || 260) * fo; I.fo = fo; I.jun = 2.4; this.questZera(I, I.t0); if (r.deco) { I.deco = 1; I.et = 2 }
    for (const u of I.P.keys()) { const p = I.P.get(u); [p.x, p.y] = this.inicioQ(i++); this.to(u, { ...this.entrada(I, t), at: [p.x, p.y] }) }
  },
  inicioQ: i => [16 + (i % 5), 69 + (i / 5 | 0)],
  questZera(I, t) { I.et = 0; I.q = null; I.ev = []; for (const s of [...I.sv.values()]) this.svMorre(I, s); I.hp = I.mhp; I.ph = 1; I.cura = null; I.escudo = 0; I.tonto = 0; I.luta = 0; I.tm = {}; I.ob = ''; I.suja = 1; I.comeca = t + 1200 },
  /* sala que está valendo agora (0, 1) ou o chefe (2) */
  questTick(I, t) {
    if (t < I.t0) return; if (I.deco) return this.estado(I, t); for (const p of I.P.values()) if (p.mt && t - p.mt > 1500 && !p.dead) p.hp <= 0 ? this.cai(I, p, t, 1) : p.mt = 0;
    let V = this.vivos(I);
    if (!V.length) { I.vazio = I.vazio || t; if (t - I.vazio > 3000) { I.vazio = 0; I.tent++; this.questZera(I, t); let i = 0; const A = {}; for (const p of I.P.values()) { p.dead = 0; p.hp = 1; p.mt = 0; p.bg = 1.2; p.inv = t + 2500; [p.x, p.y] = this.inicioQ(i++); A[p.uid] = [p.x, p.y] } this.allIn(I, { t: 'xo', k: 'recomeca', at: A, n: I.tent }) } return this.estado(I, t) } I.vazio = 0;
    /* levantar um amigo: 4 s ao lado dele (cada queda deixa mais demorado) */
    for (const p of I.P.values()) if (p.dead && !p.off) { const a = V.some(q => dist(q, p.x, p.y) <= 1.6); p.lev = a ? (p.lev || 0) + 200 : Math.max(0, (p.lev || 0) - 100); if (p.lev) I.suja = 1; if (p.lev >= 4000 + 2000 * Math.min(4, p.mortes - 1)) { p.dead = 0; p.lev = 0; p.hp = .4; p.bg = .6; p.mt = 0; p.inv = t + 1800; this.allIn(I, { t: 'xo', k: 'volta', id: p.uid, hp: .4 }) } }
    this.eventos(I, V, t); V = this.vivos(I);
    if (I.et < 2) { const S = SALAS_Q[I.et]; I.reg = { x0: 4, y0: S.y0, x1: 33, y1: S.y1 }; if (!I.q) { if (t > (I.comeca || 0) && V.some(p => p.y <= S.y1 && p.y >= S.y0)) this.salaAbre(I, t) } else this.salaTick(I, V, t) }
    else { I.reg = { x0: 3, y0: 10, x1: 34, y1: 30 }; if (!I.luta) { if (V.some(p => p.y < 27)) { this.allIn(I, { t: 'xo', k: 'acorda' }); this.acorda(I, t + 2600); I.ob = '' } } else if (t >= I.luta) { const D = V.filter(p => p.y < 33); if (D.length) this.chefeTick(I, D, t) } }
    this.svTick(I, V, t); this.estado(I, t);
  },
  salaAbre(I, t) {
    const E = I.Q.etapas[I.et], q = I.q = { t0: t, n: 0, mv: t + 5000, nas: t + 500, vez: 0 }, G = I.reg, espalha = n => { const L = []; for (let i = 0; i < n; i++) { let c, k = 0; do c = this.vaga(I, G, 0); while (++k < 40 && L.some(([x, y]) => Math.hypot(x - c[0], y - c[1]) < 5)); L.push(c) } return L };
    this.allIn(I, { t: 'xo', k: 'sala', n: I.et, tipo: E.t });   // antes das placas e dos braseiros: o aviso limpa a sala na tela
    if (E.t === 'alvos') { q.falta = Math.round(E.n * (1 + .2 * (I.P.size - 1))); q.tot = q.falta; const L = espalha(q.falta); this.chama(I, L.map(([x, y], i) => ({ k: E.alvo, nome: E.nome, t: 'alvo', hp: E.hp, x, y, choca: E.choca ? t + (E.choca + i * 5) * 1000 : 0 }))) }
    if (E.t === 'placas') { q.L = espalha(E.n); q.i = 0; q.mostra = t; this.placas(I, t) } if (E.t === 'fogo') { q.L = espalha(E.n).map(([x, y]) => [x, y, 0]); this.allIn(I, { t: 'xo', k: 'braseiros', L: q.L }) } if (E.t === 'reflexo') this.reflexos(I, t);
    I.suja = 1;
  },
  placas(I, t) { const q = I.q, O = q.L.map((_, i) => i).sort(() => Math.random() - .5); q.ord = O; q.i = 0; q.livre = t + 700 + O.length * 620; q.pis = {}; this.allIn(I, { t: 'xo', k: 'placas', L: q.L, ord: O }) },
  reflexos(I, t) { const E = I.Q.etapas[I.et], q = I.q, L = []; for (const s of [...I.sv.values()]) this.svMorre(I, s); for (let i = 0; i < E.n; i++) { const [x, y] = this.vaga(I, I.reg, 3); L.push({ k: E.alvo, nome: E.nome, t: i ? 'falso' : 'vero', hp: i ? .6 : E.hp, x, y }) } q.fim = t + 14000; this.chama(I, L.sort(() => Math.random() - .5)) },
  salaTick(I, V, t) {
    const E = I.Q.etapas[I.et], q = I.q, mobs = [...I.sv.values()].filter(s => s.t === 'mob').length, s = Math.floor((t - q.t0) / 1000); let ob = '', fim = false; const nasce = n => { if (t < q.nas || !E.k) return; q.nas = t + 900; const [x, y] = this.vaga(I, I.reg, 4), k = pick(E.k), lon = ['elemental_gelo', 'elemental_fogo', 'observador', 'sapo'].includes(k); this.chama(I, [{ k, hp: (E.hp || 1.2) * (I.fo || 1), f: E.f || 1, alc: lon ? 5 : 1, cd: lon ? 2300 : 1700, mv: 430 + Math.random() * 160, x, y }]) }, vivos = Math.round((E.vivos || 0) * (1 + .3 * (I.P.size - 1)));
    if (E.t === 'onda') { const tot = Math.round(E.n * (1 + .35 * (I.P.size - 1))); q.sai = q.sai || 0; if (q.sai < tot && mobs < vivos && t >= q.nas) { nasce(); q.sai++ } const f = tot - q.sai + mobs; ob = `Vença os monstros: ${tot - f}/${tot}`; fim = f <= 0 }
    if (E.t === 'alvos') { const A = [...I.sv.values()].filter(z => z.t === 'alvo'); for (const z of A) if (z.choca && t > z.choca) { this.svMorre(I, z); this.allIn(I, { t: 'xo', k: 'chocou', at: [z.x, z.y] }); this.chama(I, [0, 1].map(i => ({ k: pick(E.k), hp: 2.2, f: E.f * 1.25, cd: 1500, mv: 400, x: z.x + i, y: z.y }))) } if (mobs < vivos) nasce(); ob = `Destrua: ${E.nome} (faltam ${A.length})`; fim = !A.length && (!E.choca || !mobs) }
    if (E.t === 'sobrevive') { if (mobs < vivos) nasce(); ob = `Sobreviva: ${Math.max(0, E.s - s)} segundos`; fim = s >= E.s }
    if (E.t === 'fogo') { if (mobs < vivos) nasce(); if (t - (q.fr || 0) > 1000) { q.fr = t; this.fere(I, V.filter(p => !q.L.some(([x, y, c]) => perto(p, x, y, c >= E.s ? 3 : 2))).map(p => [p, E.frio / I.C.dano]), 'frio'); for (const b of q.L) if (b[2] < E.s && V.some(p => perto(p, b[0], b[1], 1.8))) { b[2]++; this.allIn(I, { t: 'xo', k: 'braseiros', L: q.L, s: E.s }) } } const f = q.L.filter(b => b[2] < E.s).length; ob = `Acenda os braseiros: ${q.L.length - f}/${q.L.length}`; fim = !f }
    if (E.t === 'placas') {
      if (mobs < vivos) nasce(); if (t > q.livre) q.L.forEach(([x, y], i) => { const em = V.some(p => Math.abs(p.x - x) <= .9 && Math.abs(p.y - y) <= .9); if (em && !q.pis[i]) { q.pis[i] = 1; if (q.ord[q.i] === i) { q.i++; this.allIn(I, { t: 'xo', k: 'placa', i, ok: 1 }) } else if (!q.ord.slice(0, q.i).includes(i)) { this.allIn(I, { t: 'xo', k: 'placa', i, ok: 0 }); this.fere(I, V.map(p => [p, .3]), 'placas'); this.placas(I, t + 900) } } else if (!em) q.pis[i] = 0 });
      if (q.i >= q.L.length) { q.vez++; if (q.vez < E.vezes) { q.L = q.L.map(() => this.vaga(I, I.reg, 2)); this.placas(I, t + 700) } } ob = `Pise na ordem que acendeu: ${q.i}/${q.L.length} · sequência ${Math.min(E.vezes, q.vez + 1)} de ${E.vezes}`; fim = q.vez >= E.vezes
    }
    if (E.t === 'reflexo') { const L = [...I.sv.values()]; if (!L.some(z => z.t === 'vero')) { q.vez++; if (q.vez < E.vezes) this.reflexos(I, t); else fim = true } else { const f = L.filter(z => z.t === 'falso').length; if (q.nf != null && f < q.nf && q.fv === q.vez) { this.fere(I, V.map(p => [p, .28]), 'reflexo'); this.allIn(I, { t: 'xo', k: 'falso' }) } q.nf = f; q.fv = q.vez; if (t > q.fim) { this.fere(I, V.map(p => [p, .4]), 'reflexo'); this.reflexos(I, t); q.nf = null } } ob = `Ache o verdadeiro: ele é o único que respira luz · ${q.vez}/${E.vezes}` }
    if (E.mv && t > q.mv && !fim) { q.mv = t + E.cada * 1000 * rnd(.85, 1.15); let k = pick(E.mv); if (k === q.uk && E.mv.length > 1) k = pick(E.mv); q.uk = k; if (k === 'abrigo') this.ev(I, k, 3200, { c: [this.vaga(I, { x0: 8, y0: I.reg.y0 + 2, x1: 29, y1: I.reg.y1 - 2 }, 4)], r: 2.4 }, t); else this.golpe(I, k, V, t, 1) }
    if (I.ob !== ob) { I.ob = ob; I.suja = 1 }
    if (fim) { for (const z of [...I.sv.values()]) this.svMorre(I, z); I.ev = []; I.q = null; I.et++; I.ob = I.et < 2 ? 'O portão abriu: siga para a próxima sala' : 'O chefe espera por você'; I.comeca = t + 800; I.suja = 1; for (const p of V) p.bg = 1.2; this.allIn(I, { t: 'xo', k: 'porta', n: I.et }) }
  },
  async questEnd(I, t) {
    if (I.over) return; I.over = t + 60e3; const Q = I.Q, S = this.w.ctx.storage, L = [...I.P.values(), ...I.saiu].map(p => ({ id: p.uid, name: p.name, cls: p.cls, dmg: Math.round(p.dmg), heal: Math.round(p.heal * 100), tank: Math.round(p.tank), mortes: p.mortes, esq: p.esq || 0, fora: p.fora })), herois = [];
    for (const p of I.P.values()) {
      const k = this.chaveQ(p), v = await S.get(k) || { m: {}, s: {}, v: {} }, fez = p.dmg > 0 || p.heal > 0 || p.ab > 0 || (!p.off && !p.fora), tem = p.lvl >= Q.nv, o = { gold: 0 }, nv = Math.min(p.lvl, Q.nv);
      if (fez && !I.tst) {
        v.v[Q.id] = (v.v[Q.id] || 0) + 1; o.gold = 500 + nv * 40;
        if (t - (v.s[Q.id] || 0) >= Q_DIAS) { v.s[Q.id] = t; const i = Object.keys(QUESTS).indexOf(Q.id); o.menor = 1; o.gold += (4000 + nv * 220) * (Q.ouro ?? 1); o.mats = [['cristal', 6 + i * 3], ['mitril', 8 + i * 4], ['adamantita', 2 + i * 2]]; o.gemas = Array.from({ length: 2 + (i >> 1) }, () => [pick(GEMS).id, Math.min(4, 1 + (i >> 1) + (Math.random() < .25 ? 1 : 0))]); if (Math.random() < Q_MITICA) o.gemas.push([pick(GEMS).id, 6]) }
        if (tem && !v.m[Q.id]) { v.m[Q.id] = t; o.maior = 1; o.gold += (9000 + nv * 600) * (Q.ouro ?? 1); const [g, n] = Q.premio.gemas; o.gemasM = Array.from({ length: n }, () => [pick(GEMS).id, g]); await this.w.qsMarca(p.uid, p.cid, v.m); herois.push(p.name) }
        o.gold = Math.round(o.gold); await S.put(k, v); const G = [...(o.gemas || []), ...(o.gemasM || [])]; this.w.doa(p.uid, o.gold + G.reduce((s, [, g]) => s + 400 * 3 ** (g - 1) * (g === 6 ? 2 : 1), 0) * 1.1 + (o.mats || []).reduce((s, [, n]) => s + n * 450, 0) + (o.maior ? 2e4 : 0));
      }
      this.to(p.uid, { t: 'xf', k: 'quest', q: Q.id, win: true, tst: I.tst, tempo: t - I.t0, tent: I.tent, L, pr: o, falta: tem ? 0 : 1, prox: v.s[Q.id] ? v.s[Q.id] + Q_DIAS - t : 0, qs: v });
    }
    if (herois.length && !I.tst) for (const [ws, b] of this.w.all()) if (!I.P.has(b.uid)) this.w.send(ws, Q.id === 'q10' ? { t: 'say', de: 'Santuário', big: 1, text: `${herois.join(' e ')} derrotou Aurélion, o Primeiro Rei, e virou LENDA VIVA DE ALDOR!` } : { t: 'note', text: `${herois.join(' e ')} venceu ${Q.n} (nível ${Q.nv.toLocaleString('pt-BR')}) no Santuário!` });
  },
};
