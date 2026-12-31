/* apoio dos testes: cliente HTTP com cookie, cliente WebSocket, contagem e retrato (formato) das respostas.
   Só usa o Node 22+ (fetch e WebSocket com cabeçalhos). Não conhece a organização interna do servidor. */
import fs from 'node:fs';
export const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true };
export const URL0 = String(arg('url', process.env.ALDOR_URL || 'http://127.0.0.1:8920')).replace(/\/$/, '');
const H0 = new URL(URL0).hostname;
if (!['127.0.0.1', 'localhost', '[::1]'].includes(H0)) { console.error('Por segurança estes testes só rodam contra um servidor local (127.0.0.1/localhost). Recebido: ' + H0); process.exit(2) }
export const espera = ms => new Promise(r => setTimeout(r, ms));
export const R = { ok: 0, falhas: [], info: [], http: {}, ws: {}, t0: Date.now(), casos: [] };
/* retrato: só nomes e tipos dos campos (até 3 níveis), nunca valores */
export function forma(v, n = 0, pai = '') { if (v === null) return 'null'; if (Array.isArray(v)) return n > 2 ? 'lista' : v.length ? [forma(v[0], n + 1)] : []; if (typeof v === 'object') { if (n > 2) return 'objeto'; const o = {}; for (const k of Object.keys(v).sort()) o[pai === 'revs' ? '<id>' : /^\d+$/.test(k) ? '<n>' : k] = forma(v[k], n + 1, k); return o } return typeof v }
export async function caso(nome, f) { const t = Date.now(); try { await f(); R.ok++; R.casos.push({ nome, ok: 1, ms: Date.now() - t }); console.log('  ok    ' + nome) } catch (e) { R.falhas.push(nome + ' -> ' + e.message); R.casos.push({ nome, ok: 0, erro: e.message, ms: Date.now() - t }); console.log('  FALHA ' + nome + '\n        ' + e.message) } }
export function info(nome, v) { R.info.push({ nome, valor: v }); console.log('  info  ' + nome + ': ' + JSON.stringify(v)) }
export const grupo = t => console.log('\n' + t);
export function igual(a, b, m = '') { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${m} esperado ${JSON.stringify(b)}, veio ${JSON.stringify(a)}`) }
export function certo(v, m) { if (!v) throw new Error(m || 'condição falsa') }
export class Cliente {
  /* cada cliente finge um endereço diferente: assim o limite de cadastros por hora não atrapalha */
  constructor(nome, ip) { this.nome = nome; this.ip = ip || `10.${Math.random() * 250 | 0}.${Math.random() * 250 | 0}.${1 + Math.random() * 250 | 0}`; this.ck = '' }
  async cru(m, p, corpo, h = {}) {
    const r = await fetch(URL0 + p, { method: m, redirect: 'manual', headers: { 'cf-connecting-ip': this.ip, ...(this.ck || this.marca ? { cookie: [this.ck, this.marca && 'aldor_d=' + this.marca].filter(Boolean).join('; ') } : {}), ...(m === 'GET' ? {} : { 'x-aldor': '1' }), ...h }, body: corpo });
    for (const sc of r.headers.getSetCookie()) { const v = sc.split(';')[0]; if (v.startsWith('aldor_d=')) { this.marca = v.slice(8); continue } this.ultCookie = sc; this.ck = v.endsWith('=') ? '' : v } return r;
  }
  /* devolve { st, d, h } e guarda o formato da resposta em R.http[rótulo] */
  async api(m, p, o, rot) {
    const r = await this.cru(m, '/api/' + p, o === undefined ? undefined : JSON.stringify(o), o === undefined ? {} : { 'content-type': 'application/json' }); const t = await r.text(); let d = null; try { d = JSON.parse(t) } catch (e) { }
    const k = rot || `${m} /api/${p.replace(/=[^&]*/g, '=')}${o && (o.a || o.act) ? ' ' + (o.a || o.act) : ''} ${r.status}`; const F = R.http[k] = R.http[k] || { st: r.status, campos: {} }; if (d && typeof d === 'object') Object.assign(F.campos, forma(d)); return { st: r.status, d, h: r.headers };
  }
  async pronto(m, p, o) { const r = await this.api(m, p, o); if (r.st !== 200) throw new Error(`${this.nome}: ${m} ${p} -> ${r.st} ${JSON.stringify(r.d)}`); return r.d }
  async registra(login, senha) { this.login = login; this.senha = senha; return this.api('POST', 'register', { login, email: login + '@teste.local', senha }) }
  /* tempo real */
  liga(extra = {}) {
    return new Promise((ok, no) => { const w = new WebSocket(URL0.replace(/^http/, 'ws') + '/api/ws', { headers: { cookie: this.ck, 'cf-connecting-ip': this.ip, ...extra } }); this.ws = w; this.cx = []; this.fechou = null;
      w.onopen = () => ok(this); w.onerror = e => no(new Error('WebSocket: ' + (e.message || 'recusado'))); w.onclose = e => { this.fechou = e.code; for (const f of this.esp || []) f() };
      w.onmessage = e => { const m = JSON.parse(e.data), k = m.t + (m.k && ['iv', 'xo', 'xi', 'xf'].includes(m.t) ? ':' + m.k : ''); const F = R.ws[k] = R.ws[k] || {}; Object.assign(F, forma(m)); this.cx.push(m); for (const f of this.esp || []) f() }; this.esp = this.esp || new Set() });
  }
  manda(o) { this.ws.send(typeof o === 'string' ? o : JSON.stringify(o)) }
  limpa() { this.cx = [] }
  /* espera uma mensagem que combine com o filtro */
  async ve(f, ms = 4000, oque = '') { const t = Date.now(), fn = typeof f === 'string' ? m => m.t === f : f; for (; ;) { const m = this.cx.find(fn); if (m) return m; const falta = ms - (Date.now() - t); if (falta <= 0) throw new Error(`${this.nome} não recebeu ${oque || (typeof f === 'string' ? f : f.toString().slice(0, 90))}; chegaram: ${[...new Set(this.cx.map(m => m.t))].join(',')}`); await new Promise(r => { const g = () => { this.esp.delete(g); clearTimeout(q); r() }, q = setTimeout(g, falta); this.esp.add(g) }) } }
  async naoVe(f, ms = 500) { await espera(ms); const fn = typeof f === 'string' ? m => m.t === f : f, m = this.cx.find(fn); if (m) throw new Error(`${this.nome} recebeu o que não devia: ${JSON.stringify(m).slice(0, 200)}`) }
  async fecha() { if (this.ws && this.ws.readyState < 2) { this.ws.close(); await espera(150) } }
}
export function heroi(nome, cls, spec, o = {}) {
  return { id: 'c' + Math.random().toString(36).slice(2, 11), name: nome, cls, spec, look: {}, lvl: 1, xp: 0, gold: 100, ph: 5, pm: 5, kills: 0, inv: [], eq: {}, gems: {}, mats: {}, wheel: {}, pets: { owned: {}, active: null }, buffs: [], prof: { min: { l: 1, x: 0 }, erva: { l: 1, x: 0 }, pesca: { l: 1, x: 0 }, alquimia: { l: 1, x: 0 }, culinaria: { l: 1, x: 0 } }, dung: {}, idle: null, set: {}, city: 'nevalia', nv46: 1, wv: 45, dv: 72, farm: { plots: [], open: 4 }, seeds: {}, story: { c: 0, p: 0, prog: 0 }, apr: {}, ...o };
}
export const ola = (c, o = {}) => ({ t: 'hello', cid: c.id, name: c.name, cls: c.cls, spec: c.spec, lvl: c.lvl, look: { cor: 'x' }, cos: {}, pet: null, r: 0, w: [3, 0, 0, 0], ...o });
/* compara dois retratos: campo que sumiu ou mudou de tipo é quebra; campo novo é só aviso */
export function compara(velho, novo) { const Q = [], N = []; const anda = (a, b, c) => { if (a && typeof a === 'object' && !Array.isArray(a)) { if (!b || typeof b !== 'object' || Array.isArray(b)) { if (Object.keys(a).length) Q.push(`${c}: era objeto`); return } for (const k in a) k in b ? anda(a[k], b[k], c + '.' + k) : Q.push(`${c}.${k} sumiu`); for (const k in b) if (!(k in a)) N.push(`${c}.${k} é novo`) } else if (Array.isArray(a)) { if (!Array.isArray(b)) Q.push(`${c}: era lista`); else if (a.length && b.length) anda(a[0], b[0], c + '[]') } else if (a !== b && a !== 'null' && b !== 'null') Q.push(`${c}: era ${a}, agora ${JSON.stringify(b).slice(0, 40)}`) };
  for (const k in velho.http) novo.http[k] ? (velho.http[k].st !== novo.http[k].st && Q.push(`${k}: status`), anda(velho.http[k].campos, novo.http[k].campos, k)) : Q.push(`${k}: resposta não apareceu`); for (const k in velho.ws) novo.ws[k] ? anda(velho.ws[k], novo.ws[k], 'ws ' + k) : Q.push(`ws ${k}: mensagem não apareceu`); for (const k in novo.http) if (!velho.http[k]) N.push(k + ' é novo'); return { quebras: Q, novos: N } }
export function relatorio(arq, extra = {}) { const o = { url: URL0, quando: new Date().toISOString(), ok: R.ok, falhas: R.falhas, info: R.info, casos: R.casos, http: R.http, ws: R.ws, ...extra }; if (arq) fs.writeFileSync(arq, JSON.stringify(o, null, 1)); return o }
