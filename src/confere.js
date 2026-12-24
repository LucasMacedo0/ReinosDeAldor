/* =====================================================================
   CONFERÊNCIA DO PROGRESSO (v55)
   A luta roda no aparelho de cada um, então o servidor não acredita no
   resultado: ele calcula o MÁXIMO possível e corta o que passar.
   · Crédito: experiência e riqueza têm uma "caixinha" que enche com o
     tempo, no ritmo máximo do lugar onde o herói está. O que ele ganhou
     sai da caixinha; o que não couber é cortado.
   · Riqueza = ouro + fichas + itens + materiais + gemas + pets + refino.
     Trocar uma coisa por outra não muda a soma, então vender é livre.
   · Força: com as mesmas regras do jogo (regras.js) o servidor sabe quanto
     o herói bate e aguenta. Fraco demais para o andar = não ganha ali.
   A folga é grande de propósito: jogador honesto não sente.
   ===================================================================== */
import { OURO_DG, dgDif, dgConverte, xpPenalty, ficha, monStats, killsNeeded, xpFor, petFeedCost, petVenda, SLOTS, SETS, GEMS, PETS, FISH, STORY, COS_P, RARITIES, CLASSES, torreConfere, PRES_T, ARM_P, GEMS as GEMAS_, miticoCusto, evoDegrau, evoCusto } from './regras.js';
/* v107: consulta a tabelas só por chave própria: 'constructor' e afins nunca valem nada */
const tem = (o, k) => o != null && Object.hasOwn(o, k), CHAVE = k => typeof k === 'string' && /^[a-z_0-9]{1,40}$/i.test(k) && !(k in Object.prototype);
const num = v => Number.isFinite(+v) ? +v : 0, clampN = (v, a, b) => Math.max(a, Math.min(b, num(v)));
/* experiência somada desde o nível 1 */
/* v63: quatro trajes da arqueira saíram da loja e as fichas voltam uma vez só. Vale apenas para quem já tinha o traje guardado aqui; ninguém consegue colocá-lo de novo. */
const TRAJE_SAIU = { arq_arconte: 15000, arq_astral: 15000, arq_abismo: 15000, arq_monarca: 12000 };
function trajeDevolve(ant, c) { const A = (ant && ant.ward && Array.isArray(ant.ward.o)) ? ant.ward.o : [], W = c.ward; let f = 0; if (W && Array.isArray(W.o)) W.o = W.o.filter(v => !(v in TRAJE_SAIU) || A.includes(v)); const B = W && Array.isArray(W.o) ? W.o : []; for (const v in TRAJE_SAIU) if (A.includes(v) && !B.includes(v)) f += TRAJE_SAIU[v] * 10; return f }

export const xpTotal = (L, x) => { L = Math.max(1, num(L)); return 60 / 2.65 * (Math.pow(L - .5, 2.65) - Math.pow(.5, 2.65)) + 40 * (L - 1) + Math.max(0, num(x)) };
export function nivelDe(t) { let a = 1, b = 2; while (xpTotal(b, 0) <= t && b < 1e9) b *= 2; while (b - a > 1) { const m = Math.floor((a + b) / 2); if (xpTotal(m, 0) <= t) a = m; else b = m } return [a, Math.floor(clampN(t - xpTotal(a, 0), 0, xpFor(a) - 1))] }
/* ---------- itens ---------- */
const SL = new Set(SLOTS.map(s => s.id)), SETID = new Set(SETS.map(s => s.id)), GID = new Set(GEMS.map(g => g.id)), MAIN = Object.fromEntries(SLOTS.map(s => [s.id, s.main]));
const AFX = { atk: 3, hp: 4, def: 3, crit: 1.2, critDmg: 6, aspd: 2, ls: .6, xp: 3, gold: 4, mf: 4, cdr: 1.2, sk: 4 };
export function fixItem(it, lvl) {   // devolve true se precisou corrigir; cada raridade tem o seu próprio limite
  if (!it || typeof it !== 'object' || !SL.has(it.slot)) return true; let bad = false; const cap = (o, k, m) => { const v = +o[k]; if (!Number.isFinite(v) || v < 0 || v > m * 1.03 + .01) { o[k] = Number.isFinite(v) && v > 0 ? m : 0; bad = true } };
  cap(it, 'r', 5); it.r = Math.floor(it.r); cap(it, 'ref', 15); it.ref = Math.floor(it.ref || 0); cap(it, 'ilvl', lvl * 1.6 + 80); const L = +it.ilvl || 1, R = RARITIES[it.r].mult * 1.1, M = MAIN[it.slot], base = { atk: 5 + L * 1.05, def: 2 + L * .5, hp: 6 + L * 1.3 }; if (!it.main || typeof it.main !== 'object') { it.main = {}; bad = true }
  for (const k in it.main) if (tem(M, k)) cap(it.main, k, k === 'crit' ? M[k] * (1 + it.r * .5) : base[k] * M[k] * R); else { delete it.main[k]; bad = true }
  if (!Array.isArray(it.aff)) it.aff = []; if (it.aff.length > Math.max(it.r, 1) + 1) { it.aff.length = Math.max(it.r, 1) + 1; bad = true } const sc = (1 + Math.log10(L + 1) * .35) * (it.r + 1) * 1.32;
  it.aff = it.aff.filter(a => a && typeof a === 'object' && tem(AFX, a.stat)); for (const a of it.aff) { if (a.stat === 'ls' && it.slot !== 'arma') { a.stat = 'hp'; a.v = num(a.v) * 4 / .6; a.n = 'do Urso' } cap(a, 'v', AFX[a.stat] * sc) }
  if (!Array.isArray(it.sock)) it.sock = []; if (it.sock.length > 3) { it.sock.length = 3; bad = true } it.sock = it.sock.map(g => { if (g == null) return null; const [a, t] = String(g).split('_'); if (GID.has(a) && /^[1-6]$/.test(t)) return g; bad = true; return null });
  if (it.set && !SETID.has(it.set)) { it.set = null; bad = true } return bad;
}
const PET_S = new Set(['arma', 'armadura', 'amuleto']);
/* item novo: atributos extras sem repetir e só quantos a raridade dá */
function itemNovo(i, lvl) { const R = RARITIES[i.r], V = {}, q = i.aff.length; i.aff = i.aff.filter(a => (V[a.stat] = (V[a.stat] || 0) + 1) <= (a.stat === 'hp' ? 2 : 1)).slice(0, R.aff); const m = Math.max(lvl * 1.6 + 5, Math.min(lvl * 1.6 + 80, lvl * 2.6 + 30)); let mal = q !== i.aff.length; if (num(i.ilvl) > m) { i.ilvl = Math.floor(m); mal = true } if (mal) fixItem(i, lvl); return mal }
const itensDe = c => [...(Array.isArray(c.inv) ? c.inv : []), ...Object.values(c.eq || {}), ...((c.house && Array.isArray(c.house.chest)) ? c.house.chest : [])].filter(i => i && typeof i === 'object');
const chave = i => `${i.uid}|${i.slot}|${Math.floor(num(i.ilvl))}|${i.r}`;
/* quanto vale cada coisa, em ouro */
const PRECO = { carvao: 6, cobre: 12, ferro: 24, prata: 45, ouro: 75, mitril: 120, cristal: 180, adamantita: 450, ovo: 25, la: 90, leite: 80, trufa: 420, fragmento: 20 }; for (const f of FISH) PRECO[f.id] = f.preco * (f.kg[0] + f.kg[1]) / 2 * 1.6;
/* gema: cada nível vale 3 do anterior; a Mítica vale 5 Imperiais. A gema engastada conta igual à guardada */
const vGema = k => { const t = clampN(String(k).split('_')[1], 1, 6) | 0; return 400 * Math.pow(3, t - 1) * (t === 6 ? 5 / 3 : 1) };
const vItem = i => (10 + num(i.ilvl) * 2.2) * Math.pow(num(i.r) + 1, 2.1) + (Array.isArray(i.sock) ? i.sock : []).reduce((s, g) => g ? s + vGema(g) : s, 0), refSoma = []; { let s = 0; for (let n = 0; n <= 15; n++) { refSoma.push(s); s += Math.pow(n + 1, 1.6) } }
const vRef = i => (60 + num(i.ilvl) * 9) * refSoma[clampN(i.ref, 0, 15) | 0] * .4, petSoma = [0, 0]; { let s = 0; for (let n = 1; n <= 1000; n++) { s += petFeedCost(n) * .9; petSoma.push(s) } }
/* v106: o Mítico vale quase o que custa na forja; traje, arma visual, casa e poções também entram na conta */
const vCusto = o => o.gold + o.fragmento * PRECO.fragmento + o.adamantita * PRECO.adamantita + o.mitril * PRECO.mitril + o.cristal * PRECO.cristal, vMit = i => i.r === 5 ? .8 * vCusto(miticoCusto(i.ilvl)) : 0;
const vCasa = [0, 0, 22e3, 13e4, 8e5, 4.5e6], vPocao = 15, NV_CASA = [0, 0, 20, 60, 150, 400];
const profTot = q => { const l = clampN(q && q.l, 1, 200) | 0; let s = 0; for (let n = 1; n < l; n++) s += Math.floor(30 * Math.pow(n, 1.5)); return s + Math.max(0, num(q && q.x)) };
const PP = Object.fromEntries(PETS.map(p => [p.id, p.price || 0]));
/* v107: minério vale o preço de venda do nível de quem vende (o mesmo da Durga) */
const ORE = { carvao: 4, cobre: 8, ferro: 12, prata: 25, ouro: 50, mitril: 80, cristal: 60, adamantita: 150 }, vMat = (k, L) => tem(ORE, k) ? Math.max(PRECO[k], ORE[k] * (1 + L * .05)) : tem(PRECO, k) ? PRECO[k] : 15;
const PICARETA = [0, 800, 6000, 4e4, 25e4, 1.5e6], PIC_NV = [0, 0, 15, 40, 90, 200];
const pic = c => clampN(c.tools && c.tools.picareta, 0, 5) | 0;
export function riqueza(c, NV) {
  const LV = Math.max(1, num(NV || c.lvl));
  let v = Math.max(0, num(c.gold)) + 10 * Math.max(0, num(c.fichas)); for (const i of itensDe(c)) v += vItem(i) + vRef(i) + vMit(i); for (const k in c.mats || {}) v += num(c.mats[k]) * vMat(k, LV); v += .9 * PICARETA[pic(c)]; for (const k in c.gems || {}) v += num(c.gems[k]) * vGema(k);
  const pt = c.pets || {}; for (const k in pt.owned || {}) { const o = pt.owned[k]; if (o) { v += (tem(PP, k) ? PP[k] : 0) * .9 + petSoma[clampN(o.lvl, 1, 1000) | 0]; for (const e of Object.values(o.eq || {})) if (e) v += petVenda(e) } } for (const e of pt.itens || []) if (e) v += petVenda(e);
  const cs = c.cosm && Array.isArray(c.cosm.owned) ? new Set(c.cosm.owned) : []; for (const k of cs) v += k === 'aura_colosso' || !tem(COS_P, k) ? 0 : COS_P[k] * 9;
  const W = c.ward || {}; for (const k of new Set(Array.isArray(W.o) ? W.o : [])) if (Object.hasOwn(PRES_T, k)) v += PRES_T[k][0] * 9; for (const k of new Set(Array.isArray(W.a) ? W.a : [])) if (Object.hasOwn(ARM_P, k)) v += ARM_P[k] * 9;
  return v + (vCasa[clampN(c.house && c.house.lvl, 0, 5) | 0] || 0) + (Math.max(0, num(c.ph)) + Math.max(0, num(c.pm))) * vPocao;
}
/* conserta o que nunca pode existir, sem olhar o passado */
export function limpa(c, now) {
  let n = 0; const lvl = Math.max(1, num(c.lvl)); if (!CLASSES[c.cls]) c.cls = 'guerreiro'; if (!CLASSES[c.cls].specs.some(s => s.id === c.spec)) c.spec = CLASSES[c.cls].specs[0].id;
  const ok = i => { if (!i || typeof i !== 'object' || !SL.has(i.slot)) return false; if (fixItem(i, lvl)) n++; return true }; c.inv = (Array.isArray(c.inv) ? c.inv : []).slice(0, 200).filter(ok); if (c.house && Array.isArray(c.house.chest)) c.house.chest = c.house.chest.slice(0, 200).filter(ok);
  /* v107: só chaves de verdade, e equipamento de pet dentro das regras antes de contar a riqueza */
  const LG = new Set(GEMAS_.map(g => g.id)), obj = k => { if (!c[k] || typeof c[k] !== 'object' || Array.isArray(c[k])) c[k] = {} }; obj('mats'); obj('gems'); obj('pets'); for (const k in c.mats) if (!CHAVE(k)) { delete c.mats[k]; n++ } for (const k in c.gems) { const [a, t] = String(k).split('_'); if (!LG.has(a) || !/^[1-6]$/.test(t)) { delete c.gems[k]; n++ } }
  const pecaP = e => { if (!e || typeof e !== 'object' || !PET_S.has(e.s)) return false; const r = clampN(e.r, 0, 5) | 0, f = clampN(e.ref, 0, 10) | 0; if (r !== e.r || f !== (e.ref || 0)) n++; e.r = r; e.ref = f; return true }, PT = c.pets; PT.itens = (Array.isArray(PT.itens) ? PT.itens : []).slice(0, 200).filter(pecaP); if (!PT.owned || typeof PT.owned !== 'object' || Array.isArray(PT.owned)) PT.owned = {};
  for (const k in PT.owned) { const o = PT.owned[k]; if (!tem(PP, k) || !o || typeof o !== 'object') { delete PT.owned[k]; if (PT.active === k) PT.active = null; n++; continue } o.lvl = clampN(o.lvl, 1, 1000) | 0; if (o.eq && typeof o.eq === 'object') { for (const s in o.eq) if (o.eq[s] && (!PET_S.has(s) || !pecaP(o.eq[s]) || o.eq[s].s !== s)) { delete o.eq[s]; n++ } } else if (o.eq) delete o.eq }
  if (c.cosm && typeof c.cosm === 'object') c.cosm.owned = (Array.isArray(c.cosm.owned) ? c.cosm.owned : []).filter(CHAVE); if (c.ward && typeof c.ward === 'object') for (const k of ['o', 'a']) c.ward[k] = (Array.isArray(c.ward[k]) ? c.ward[k] : []).filter(CHAVE).slice(0, 400);
  if (c.tools && typeof c.tools === 'object') { let p = pic(c); while (p > 0 && lvl < PIC_NV[p]) p--; if (p !== num(c.tools.picareta)) { c.tools.picareta = p; n++ } }
  if (!c.eq || typeof c.eq !== 'object') c.eq = {}; for (const k in c.eq) { const i = c.eq[k]; if (!i) continue; if (!SL.has(k) || i.slot !== k) { delete c.eq[k]; if (ok(i)) c.inv.push(i); n++ } else ok(i) }   // cada peça só no seu lugar
  /* poções e comidas: no máximo +40% por atributo e 2 horas */
  c.buffs = (Array.isArray(c.buffs) ? c.buffs : []).filter(f => f && f.b && typeof f.b === 'object' && num(f.until) > now - 6e5).slice(0, 12); for (const f of c.buffs) { f.until = Math.min(num(f.until), now + 3 * 3600e3 + 9e5); for (const k in f.b) f.b[k] = clampN(f.b[k], 0, 40) }
  if (c.house && typeof c.house === 'object' && c.house.lvl != null) { let h = clampN(c.house.lvl, 1, 5) | 0; while (h > 1 && lvl < NV_CASA[h]) h--; if (h !== c.house.lvl) { c.house.lvl = h; n++ } }
  for (const k in c.prof || {}) if (c.prof[k] && typeof c.prof[k] === 'object') { c.prof[k].l = clampN(c.prof[k].l, 1, 200) | 0; c.prof[k].x = Math.max(0, num(c.prof[k].x)) } return n;
}
/* ---------- ritmo máximo ---------- */
const xpMob = L => xpFor(L) / killsNeeded(L);
/* o herói mata e aguenta os monstros deste lugar? devolve monstros por segundo (0 = não aguenta) */
function matador(f, L, forca, ajuda) {
  const m = monStats('lobo', Math.max(1, L), false, null, forca), S = f.S, gente = ajuda > 1;   /* ajuda: 1 = aventureiros contratados (força parecida com a do herói), 2 = grupo de verdade */
  const hit = Math.max(m.atk * .2, m.atk - S.def * .85) / Math.max(1, S.mhp), dps = f.golpe * S.atk * (1 + S.crit / 100 * S.critDmg / 100) * 1000 / S.aspd * 9 * (ajuda ? 4 : 1), ttk = m.mhp / Math.max(dps * .1, dps - m.def);
  if (!gente && hit > .6 && ttk > 2) return 0; return Math.min(3.2, gente ? 3.2 : .6 + 9 / Math.max(.05, ttk));
}
const MINA = id => /^mina/.test(id) && id !== 'minas';   // a mina da cidade: desce por escada, sem precisar vencer monstros
export const AND = { maxNatal: 2000 };
/* loc = { id, f, g }: dungeon, andar e se está em grupo. tab = nível de cada dungeon */
function ritmo(f, lvl, loc, tab, ev, ajuda) {
  const o = { x: xpMob(lvl) * 1.3 * .35, w: 0, ok: 1, k: 0 };   // na cidade: invasão, missões, pesca
  if (!loc || !loc.id) return o; const q = tab(loc.id); if (!q && !['natal', 'guilda', 'estrada'].includes(loc.id) && !MINA(loc.id)) return o; const fl = Math.max(1, Math.floor(num(loc.f))), L = q ? q[0] + (fl - 1) * q[1] : loc.id === 'natal' ? lvl - 2 + Math.min(fl, AND.maxNatal) : loc.id === 'guilda' ? lvl : lvl + 25, dif = dgDif(loc.id), forca = q ? dif * (1 + ((fl - 1) % 10) * .06) * (1 + .12 * Math.log(1 + Math.floor((fl - 1) / 10))) : 1;
  const k = o.k = matador(f, L, forca, ajuda); if (!k) { o.ok = 0; return o } const pen = xpPenalty(L, lvl);
  o.x += k * dif * xpMob(L) * 1.75 * pen * (1 + (f.xp + 115) / 100) * (ev.xp || 1) * (loc.id === 'guilda' ? 2.5 : 1) * 1.3;
  o.w += k * dif * OURO_DG * (4 + L * 1.1) * 2.4 * (1 + (f.ouro + 100) / 100) * (ev.gold || 1) + k * (10 + 2.2 * L) * 6 * (1 + f.mf / 150) * (ev.drop || 1); return o;
}
/* v106: o máximo que o herói junta com o jogo fechado, por segundo. É a conta do jogo (40% do ritmo medido, ou da força) com folga pequena.
   run = { on, x, k, n } medido pelo servidor antes de fechar. Fora da dungeon não há experiência (mineração) */
function foraMax(f, lvl, loc, tab, ev, run) {
  if (!run || !run.on || !loc || !loc.id) return null; const q = tab(loc.id); if (!q) return null; const L = q[0] + (Math.max(1, Math.floor(num(loc.f))) - 1) * q[1], dif = dgDif(loc.id), med = run.n >= 2, k = Math.max(.27, med ? num(run.k) * .4 : 0) * 1.1, xb = .27 * dif * xpMob(L) * 1.6 * xpPenalty(L, lvl) * (1 + (f.xp + 115) / 100) * (ev.xp || 1);
  return { x: Math.max(xb, med ? num(run.x) * .4 * 1.1 : 0), w: k * dif * OURO_DG * (4 + L * 1.1) * 1.8 * (1 + (f.ouro + 100) / 100) * (ev.gold || 1), i: 40 * (10 + 2.2 * L) * 14 };
}
/* compara o personagem c com o que estava guardado (ant) e corta o impossível.
   b = caixinha guardada · dt em segundos · o = { tab, ev, loc0, off, doado, cassino, ajuda, andarMax } */
export function confere(c, ant, b, now, o) {
  dgConverte(ant); dgConverte(c); limpa(ant, now); for (const k of ['x', 'w', 'xo', 'wo', 'r4', 'r5', 'f', 'h', 'p', 'tw', 'dv', 'gd']) if (b[k] != null && !Number.isFinite(b[k])) b[k] = 0; if (o.loc0 && o.loc0.id === 'guilda' && !o.exped) o.loc0 = null; const F = [], L0 = Math.max(1, num(ant.lvl)), dr = clampN((now - (b.t || 0)) / 1000, 0, 6 * 3600), dt = Math.min(dr, 600) + Math.max(0, dr - 600) * .6, novo = b.t == null; let duro = 0;
  const N = limpa(c, now); if (N) { F.push(['item', `${N} item(ns) com atributos impossíveis`]); duro = 1 }
  const fa = ficha(ant), loc = c.loc && typeof c.loc === 'object' ? { id: String(c.loc.id || '').slice(0, 30), f: c.loc.f, g: c.loc.g } : null, ev = o.ev || {};
  if (loc && (!CHAVE(loc.id) || (loc.id === 'guilda' && !o.exped))) loc.id = '';
  /* andar declarado: precisa do nível e de já ter chegado perto dele */
  if (loc && loc.id !== 'guilda' && !MINA(loc.id)) { const m = o.andarMax(loc.id, Math.max(L0, 1) * 1.1 + 8), best = num((ant.dung || {})[loc.id]) || 1; loc.f = Math.min(Math.max(1, Math.floor(num(loc.f))), m, best + 2 + dt / 10); if (loc.f < 1) loc.id = '' }
  const R = [ritmo(fa, L0, loc, o.tab, ev, o.ajuda), ritmo(fa, L0, o.loc0, o.tab, ev, o.ajuda)], rx = Math.max(R[0].x, R[1].x), P = c.prof || {}, wb = 150 + Math.min(60, num(P.pesca && P.pesca.l)) * 9 + 5 * (L0 + 10), pr = P.min || {}, pl = Math.min(num(pr.l) || 1, (num(((ant.prof || {}).min || {}).l) || 1) + 10), pk = pic(ant), mina = MINA(loc ? loc.id : '') ? clampN(loc.f, 1, 10) : 0;
  /* minério por segundo × preço de venda (pedreira da cidade ou camada da mina) */
  const mo = 1.3 * 1000 / (2600 * Math.max(.4, 1 - (pl - 1) * .01) * (1 - pk * .12)) * (1 + Math.floor(pl / 15) + Math.floor(pk / 2)), wm = mo * Math.max(vMat('carvao', L0) + vMat('cobre', L0) * .7 + (pl >= 4 ? vMat('ferro', L0) * .55 : 0) + (pl >= 12 ? vMat('prata', L0) * .18 : 0) + (pl >= 25 ? vMat('ouro', L0) * .05 : 0), mina ? 1.4 * (mina >= 9 ? vMat('adamantita', L0) : mina >= 6 ? vMat('mitril', L0) : vMat('ouro', L0)) : 0), rw = Math.max(R[0].w, R[1].w, wm) + wb;
  /* v95: quem ficou sem internet manda depois, de uma vez, o que jogou: o limite cresce com o tempo que passou (até 6 horas) */
  const maxX = Math.max(rx * Math.max(150, dt), xpMob(L0) * 260 + 1500), maxW = Math.max(rw * Math.max(240, dt), 2500 * (L0 + 10) + 300e3); if (novo) { b.x = maxX; b.w = maxW; b.r4 = 14; b.r5 = 2; b.f = 5; b.h = 10 }
  b.x = Math.min(maxX, num(b.x) + rx * dt); b.w = Math.min(maxW, num(b.w) + rw * dt); b.r4 = Math.min(Math.max(20, dt / 15), num(b.r4) + dt / 15); b.r5 = Math.min(Math.max(3, dt / 90), num(b.r5) + dt / 90); b.f = Math.min(Math.max(6, dt / 13), num(b.f) + dt / 13); b.h = Math.min(Math.max(10, dt / 20), num(b.h) + dt / 20); b.t = now;
  /* tempo fora: 40% do ritmo, uma vez só (vem de /api/entrar) */
  const of = clampN(o.off, 0, 12 * 3600), fm = of ? foraMax(fa, L0, o.loc0, o.tab, ev, o.run) : null, exX = (fm ? Math.min(fm.x, rx * .5) : o.run && !o.run.on ? 0 : rx * .5) * of + (b.xo || 0), exW = (fm ? Math.min(fm.w, rw * .5) * of + fm.i : Math.max(rw * .5, 0) * of) + (b.wo || 0), tf0 = num((ant.torre || {}).f), tf1 = num((c.torre || {}).f); b.tw = Math.min(Math.max(6, dt / 2), (b.tw == null ? 6 : num(b.tw)) + dt / 2);
  const sobe = tf1 > tf0 && (o.ajuda || matador(fa, Math.max(1, Math.min(tf1, tf0 + b.tw) * .6), 1, 0)) ? Math.floor(b.tw) : 0, doa = num(b.gd) + num(o.doado) + trajeDevolve(ant, c) + torreConfere(c, ant, (sobe - 4) * 2, L0) * 10; b.tw = Math.max(0, b.tw - Math.max(0, num((c.torre || {}).f) - tf0)); b.xo = b.wo = 0; if (of) { b.r4 = Math.min(30, b.r4 + 12) }
  /* andares vencidos */
  if (!c.dung || typeof c.dung !== 'object') c.dung = {}; for (const k in c.dung) { const m = o.andarMax(k, Math.max(1, num(c.lvl))), v0 = num((ant.dung || {})[k]); let v = Math.max(0, Math.floor(num(c.dung[k]))); if (MINA(k)) { c.dung[k] = Math.max(1, Math.min(10, v)); continue } if (v > v0) { const q = ritmo(fa, L0, { id: k, f: v }, o.tab, ev, o.ajuda), pode = Math.max(v0, q.ok ? Math.min(v, Math.floor(v0 + b.f)) : v0); if (v > 1 || v0) { if (pode < v && !(v0 === 0 && v === 1)) { F.push(['andar', q.ok ? `andar ${v} de ${k} rápido demais` : `andar ${v} de ${k} sem força para vencer`]); duro = 1; v = Math.max(1, pode) } b.f = Math.max(0, b.f - (v - v0)) } } if (v > m) { v = m; duro = 1; F.push(['andar', `andar de ${k} sem ter o nível`]) } if (v < 1) delete c.dung[k]; else c.dung[k] = v }
  /* missões da história: o prêmio entra quando o passo é cumprido */
  const st0 = ant.story || {}, st1 = c.story && typeof c.story === 'object' ? c.story : (c.story = { c: 0, p: 0, prog: 0 }), pos = s => { let n = 0; for (let i = 0; i < Math.min(num(s.c), STORY.length); i++) n += STORY[i].passos.length; return n + num(s.p) }; let a0 = pos(st0), a1 = pos(st1), hist = 0; const T9 = STORY.flatMap(q => q.passos.map(p => ({ ...p, L: q.lvl }))), pago = Math.max(num(b.hs), a0);
  /* v107: cada passo pede o nível do capítulo, o nível e o andar certos, e cada prêmio sai uma vez só */
  if (a1 > a0) for (let i = a0; i < Math.min(a1, T9.length); i++) { const p = T9[i], d = num((c.dung || {})[p.dungeon]), nv = Math.max(num(p.L), p.t === 'nivel' ? num(p.qtd) : 0); if (num(c.lvl) < nv || L0 * 1.3 + 12 < nv || (p.t === 'andar' && d < num(p.qtd) - 2) || (p.t === 'chefe' && d < 8)) { a1 = -1; break } }
  if (a1 < a0) { const volta = a1 < 0; Object.assign(st1, { c: num(st0.c), p: num(st0.p), prog: num(st0.prog) }); a1 = a0; duro = 1; if (volta) F.push(['histo', 'passo da história sem ter o nível ou o andar']) } else if (a1 - a0 > b.h) { Object.assign(st1, { c: num(st0.c), p: num(st0.p), prog: 0 }); F.push(['histo', `pulou ${a1 - a0} passos da história`]); duro = 1 } else if (a1 > a0) { b.h -= a1 - a0; for (let i = Math.max(a0, pago); i < a1; i++) hist += num(((T9[i] || {}).recompensa || {}).ouro); b.hs = Math.max(pago, a1) }
  /* experiência */
  c.lvl = Math.max(1, Math.floor(num(c.lvl))); c.xp = clampN(c.xp, 0, xpFor(c.lvl)); const t0 = xpTotal(ant.lvl, ant.xp), g = xpTotal(c.lvl, c.xp) - t0; if (g > 0) { const pode = b.x + exX; if (g > pode * 1.001 + 60) { const [l, x] = nivelDe(t0 + pode); if (g > pode * 1.15 + 300) F.push(['nivel', `subiu do nível ${L0} para ${c.lvl} em ${Math.round(dt)} s (o possível era ${l})`]); c.lvl = l; c.xp = x; b.x = 0; duro = 1 } else { const s = Math.max(0, g - exX); b.x = Math.max(0, b.x - s); if (g < exX) b.xo = Math.min(exX - g, exX) * (of || exX ? 1 : 0) } } else b.xo = exX; if (b.xo && !of) b.xo *= Math.exp(-dt / 600);
  /* profissões: até 80 pontos por segundo, com folga para colher tudo de uma vez */
  { b.p = Math.min(Math.max(9000, 80 * dt), (b.p == null ? 9000 : num(b.p)) + 80 * dt + of / 3); let mal = 0; for (const k in c.prof || {}) { const q = c.prof[k], a = (ant.prof || {})[k] || { l: 1, x: 0 }; if (!q || typeof q !== 'object') { c.prof[k] = a; continue } const g = profTot(q) - profTot(a); if (g <= 0) continue; if (g > b.p) { q.l = clampN(a.l, 1, 200) | 0; q.x = num(a.x); mal++ } else b.p -= g } if (mal) { F.push(['prof', 'profissão subiu rápido demais']); duro = 1 } }
  /* itens raros novos */
  const tinha = new Map(); for (const i of itensDe(ant)) { const k = chave(i); tinha.set(k, (tinha.get(k) || 0) + 1) } const novos = []; for (const i of itensDe(c)) { const k = chave(i), n = tinha.get(k) || 0; if (n) tinha.set(k, n - 1); else novos.push(i) }
  /* v109: Mítico que evoluiu. É o mesmo item (uid e lugar) num degrau que o nível permite: não gasta a cota de raros e vale só o que custou */
  const evol = []; { const M = new Map(); for (const i of itensDe(ant)) if (i.r === 5) { const k = i.uid + '|' + i.slot; if (!M.has(k)) M.set(k, i) } for (let n = novos.length - 1; n >= 0; n--) { const i = novos[n], k = i.uid + '|' + i.slot, a = i.r === 5 ? M.get(k) : null; if (!a || !(num(i.ilvl) > num(a.ilvl))) continue; M.delete(k); novos.splice(n, 1); if (i.ilvl === evoDegrau(i.ilvl) && i.ilvl <= num(c.lvl)) { fixItem(i, num(c.lvl)); evol.push([i, a]) } else { for (const q in i) delete i[q]; Object.assign(i, structuredClone(a)); duro = 1; F.push(['item', 'evolução de item sem ter o nível']) } } }
  const vTudo = i => vItem(i) + vRef(i) + vMit(i); let evo = 0; for (const [i, a] of evol) evo += .95 * vCusto(evoCusto(a.ilvl, i.ilvl)) - vTudo({ ...i, ref: a.ref, sock: a.sock }) + vTudo(a);
  let raro = 0; for (const i of novos) { if (i.r === 5) { if (b.r5 >= 1) b.r5--; else { i.r = 3; raro++ } } if (i.r === 4) { if (b.r4 >= 1) b.r4--; else { i.r = 3; raro++ } } fixItem(i, c.lvl); if (itemNovo(i, Math.max(1, num(c.lvl)))) raro++ } if (raro) { F.push(['item', `${raro} item(ns) raro(s) demais em pouco tempo`]); duro = 1 }
  /* riqueza */
  c.gold = Math.max(0, num(c.gold)); for (const k of ['ph', 'pm', 'fichas']) if (c[k] != null) c[k] = clampN(c[k], 0, 1e9); for (const q of ['mats', 'gems']) { if (!c[q] || typeof c[q] !== 'object') c[q] = {}; for (const k in c[q]) c[q][k] = clampN(c[q][k], 0, 1e7) }
  /* dívida: gasto que o jogo não descontou e não deu para cobrar na hora sai do ouro que entrar */
  let toca = 0; if (num(b.dv) > 0 && c.gold > 0) { const p = Math.min(b.dv, c.gold); c.gold -= p; b.dv -= p; toca = 1 }
  const w0 = riqueza(ant, L0), rq = () => riqueza(c, L0), cas = num(o.cassino), ganho = rq() - w0 - cas + evo, podeW = b.w + exW + doa + hist;
  if (!Number.isFinite(ganho) || !Number.isFinite(podeW)) return { invalido: 1, F: [['ouro', 'valores inválidos no salvamento']], duro: 1, b };
  if (ganho > podeW * 1.001 + 100) { let ex = ganho - podeW; F.push(['ouro', `ganhou ${Math.round(ganho).toLocaleString('pt-BR')} em ouro e bens em ${Math.round(dt)} s (o possível era ${Math.round(podeW).toLocaleString('pt-BR')})`]); duro = 1; b.w = 0;
    const corta = (v, m) => { const x = Math.min(ex, Math.max(0, v)); ex -= x; return x / m }; c.gold -= corta(c.gold - num(ant.gold), 1); if (ex > 0) c.fichas = Math.floor(Math.max(0, num(c.fichas) - corta((num(c.fichas) - num(ant.fichas)) * 10, 10)));
    if (ex > 0) for (const q of ['mats', 'gems']) for (const k in c[q]) if (c[q][k] > num((ant[q] || {})[k])) { c[q][k] = num((ant[q] || {})[k]) } if (ex > 0 && c.pets && c.pets.owned) for (const k in c.pets.owned) { const v = (((ant.pets || {}).owned || {})[k] || {}).lvl; if (c.pets.owned[k] && c.pets.owned[k].lvl > (v || 1)) c.pets.owned[k].lvl = v || 1 }
    ex = rq() - w0 - cas + evo - podeW; if (ex > 0 && evol.length) { for (const [i, a] of evol) { for (const q in i) delete i[q]; Object.assign(i, structuredClone(a)) } evo = 0 }
    ex = rq() - w0 - cas + evo - podeW; if (ex > 0) for (const k of ['ph', 'pm']) { const m = num(ant[k]); if (num(c[k]) > m) c[k] = m } for (const k of ['o', 'a']) { ex = rq() - w0 - cas + evo - podeW; if (ex > 0 && c.ward && Array.isArray(c.ward[k])) { const T = new Set((ant.ward && ant.ward[k]) || []), pr = k === 'o' ? PRES_T : ARM_P; c.ward[k] = c.ward[k].filter(i => T.has(i) || !Object.hasOwn(pr, i)) } }
    ex = rq() - w0 - cas + evo - podeW; if (ex > 0 && c.house && num(c.house.lvl) > num((ant.house || {}).lvl)) c.house.lvl = num((ant.house || {}).lvl) || 1;
    ex = rq() - w0 - cas + evo - podeW; if (ex > 0) { const ref = new Map(itensDe(ant).map(i => [chave(i), num(i.ref)])); for (const i of itensDe(c)) { const v = ref.get(chave(i)) || 0; if (i.ref > v) i.ref = v } } ex = rq() - w0 - cas + evo - podeW;
    if (ex > 0) for (const i of novos.sort((p, q) => vItem(q) + vMit(q) - vItem(p) - vMit(p))) { if (ex <= 0) break; ex -= vItem(i) + vMit(i); const tira = L => { const n = L.indexOf(i); if (n >= 0) L.splice(n, 1) }; tira(c.inv); if (c.house && c.house.chest) tira(c.house.chest); for (const k in c.eq) if (c.eq[k] === i) delete c.eq[k] } if (ex > 0) { const p = Math.min(ex, c.gold); c.gold -= p }
    /* v107: ainda sobrou? equipamento de pet, pets e cosméticos novos voltam ao que eram; por fim, tudo */
    const sobra = () => rq() - w0 - cas + evo - podeW, A = ant.pets || {}; if (sobra() > 1) { const T = new Map(); for (const e of [...(A.itens || []), ...Object.values(A.owned || {}).flatMap(o => Object.values((o && o.eq) || {}))]) if (e) { const k = e.u + '|' + e.s + '|' + e.r; T.set(k, Math.max(T.get(k) || 0, num(e.ref))) } const ok = e => { const k = e.u + '|' + e.s + '|' + e.r; if (!T.has(k)) return false; e.ref = Math.min(num(e.ref), T.get(k)); return true }; c.pets.itens = c.pets.itens.filter(ok); for (const k in c.pets.owned) { const o = c.pets.owned[k]; for (const s in o.eq || {}) if (o.eq[s] && !ok(o.eq[s])) delete o.eq[s] } }
    if (sobra() > 1) for (const k in c.pets.owned) if (!tem(A.owned, k)) { delete c.pets.owned[k]; if (c.pets.active === k) c.pets.active = null }
    if (sobra() > 1 && c.cosm) { const T = new Set((ant.cosm && ant.cosm.owned) || []); c.cosm.owned = c.cosm.owned.filter(k => T.has(k)) } if (sobra() > 1 && pic(c) > pic(ant)) c.tools.picareta = pic(ant);
    if (sobra() > 1) { const deve = Math.min(sobra(), Math.max(0, -cas)); if (deve > 1) b.dv = num(b.dv) + deve; if (sobra() - deve > 1) for (const k of ['gold', 'fichas', 'mats', 'gems', 'pets', 'cosm', 'inv', 'eq', 'house', 'ward', 'ph', 'pm', 'tools']) if (k in ant) c[k] = structuredClone(ant[k]) }
  b.gd = 0; } else { const s = Math.max(0, ganho - exW - doa - hist); b.w = Math.max(0, b.w - s); b.gd = Math.max(0, Math.min(doa, doa + hist - Math.max(0, ganho))) * (o.doado ? 1 : Math.exp(-dt / 3600)); if (b.gd < 1) b.gd = 0 }
  if (duro && o.ajuda !== 2) b.s = Math.min(20, num(b.s) + 1); else if (b.s) b.s = Math.max(0, b.s - dt / 86400);   // uma correção some depois de um dia sem outra
  const lf = loc && loc.id ? { id: loc.id, f: Math.floor(loc.f), g: loc.g } : null; return { F, duro, toca, b, loc: lf, forte: R[0].ok, k: Math.max(R[0].k, R[1].k) };
}
export { ficha };
