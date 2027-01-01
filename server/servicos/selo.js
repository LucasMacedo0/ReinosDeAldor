/* SELO (v180): assinatura do servidor num equipamento. Cobre dono, raridade, nível, refino, conjunto e atributos: mudar qualquer
   um deles pede um selo novo, e só o servidor sabe fazer. Fica em it.g = momento.assinatura e não ocupa banco nenhum. */
import { itensDe } from './conferencia/itens.js';

/* até este momento o jogo aceita o que veio sem selo: quem estava com a página antiga aberta não perde nada */
const COBRA_DE = Date.UTC(2026, 11, 31, 15);
export const seloCobra = (env, now) => !!env.SELO_JA || now >= COBRA_DE;

let CHAVE = null;
async function chaveDe(env) {
  if (CHAVE) return CHAVE;
  const novo = [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, '0')).join('');
  await env.DB.prepare("INSERT OR IGNORE INTO segredo (k, v) VALUES ('selo', ?)").bind(novo).run();
  const r = await env.DB.prepare("SELECT v FROM segredo WHERE k = 'selo'").first();
  CHAVE = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(r.v),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  return CHAVE;
}
export async function mac(env, t) {
  const b = new Uint8Array(await crypto.subtle.sign('HMAC', await chaveDe(env), new TextEncoder().encode(t)));
  return btoa(String.fromCharCode(...b.subarray(0, 12)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

/* o que o selo cobre. Gema fica de fora: engastar e tirar é livre */
export const nucleo = i =>
  JSON.stringify([
    i.uid,
    i.slot,
    i.cls || '',
    i.r,
    i.ilvl,
    i.ref || 0,
    i.set || '',
    Object.keys(i.main || {})
      .sort()
      .map(k => [k, i.main[k]]),
    (Array.isArray(i.aff) ? i.aff : []).map(a => [a && a.stat, a && a.v]),
  ]);
const peca = e => JSON.stringify([e.u, e.s]); // a raridade fica de fora: a fusão muda, e quem confere o peso dela é pet-pecas.js

let ULT = 0;
const agora = () => (ULT = Math.max(ULT + 1, Date.now()));
/* pago: veio da loja (o selo termina em $): o valor dele entra na conta da riqueza, porque custou ouro.
   novo: o item acabou de nascer e ganha um número só dele (o contador das regras recomeça toda vez que o servidor liga) */
export async function sela(env, uid, cid, it, novo, pago) {
  const t = agora(),
    n = t.toString(36);
  if (novo) it.uid = t;
  it.g = n + '.' + (await mac(env, `i${pago ? '$' : ''}|${uid}|${cid}|${n}|${nucleo(it)}`)) + (pago ? '$' : '');
  return it;
}
export async function selaPet(env, uid, cid, e) {
  /* v194: a raridade com que a peça nasceu fica escrita no número dela, que o selo cobre */
  if (!/_r\d$/.test(e.u)) e.u += '_r' + (e.r | 0);
  const n = agora().toString(36);
  e.g = n + '.' + (await mac(env, `p|${uid}|${cid}|${n}|${peca(e)}`));
  return e;
}
/* momento do selo, ou 0 se não vale */
export async function seloDe(env, uid, cid, it) {
  const [n, h] = typeof it.g === 'string' && it.g.length < 40 ? it.g.split('.') : [],
    p = h && h.endsWith('$') ? '$' : '';
  return h && h === (await mac(env, `i${p}|${uid}|${cid}|${n}|${nucleo(it)}`)) + p ? parseInt(n, 36) : 0;
}
async function seloPet(env, uid, cid, e) {
  const [n, h] = typeof e.g === 'string' && e.g.length < 40 ? e.g.split('.') : [];
  return h && h === (await mac(env, `p|${uid}|${cid}|${n}|${peca(e)}`)) ? parseInt(n, 36) : 0;
}

/* antes da conferência: quais itens novos ou mudados têm selo que vale. rf = último selo de cada item que já passou pela forja:
   guardar a versão de antes da falha e mandar de novo não vale */
export async function selosDe(env, uid, c, ant, srv, now) {
  /* livre = item novo que o servidor deu de graça depois do último salvamento: o valor dele não gasta o limite de riqueza */
  const visto = +((srv.b || {}).sl || 0);
  let sl = visto;
  const livre = new Set(),
    /* a última passagem pela forja, se foi agora há pouco. Se o salvamento ainda não a tem, ele saiu antes de a resposta chegar: o custo
       fica para o próximo (v195) */
    [ulto, ultR] = Object.entries(srv.rf || {}).sort((x, y) => y[1][0] - x[1][0])[0] || ['', [0]];
  let chegou = !ulto || now - ultR[0] > 30e3;
  const tinha = new Set(itensDe(ant || {}).map(nucleo)),
    rf = srv.rf || {},
    ok = new Set(),
    velho = new Set(),
    pets = new Map(); // número da peça → momento do selo
  for (const i of itensDe(c).slice(0, 900)) {
    const k = `${i.uid}|${i.slot}`,
      era = tinha.has(nucleo(i)),
      n = era && !rf[k] ? 1 : await seloDe(env, uid, c.id, i);
    if (rf[k] && n < rf[k][0]) {
      velho.add(i);
      /* guardou o item de antes da queda do refino: vale o refino que o servidor deixou */
      if (era) {
        i.ref = Math.min(+i.ref || 0, rf[k][1]);
        ok.add(i);
      }
    } else if (n || era) {
      if (k === ulto) chegou = true;
      ok.add(i);
      if (n > 1e6) sl = Math.max(sl, n);
      if (n > visto && n > 1e6 && !rf[k] && !i.g.endsWith('$')) livre.add(i);
    }
  }
  /* estava guardado e já não está mais: foi vendido depois da forja, e o custo vale agora */
  if (!chegou && itensDe(ant || {}).some(i => `${i.uid}|${i.slot}` === ulto))
    chegou = !itensDe(c).some(i => `${i.uid}|${i.slot}` === ulto);
  const P = q => [
      ...(Array.isArray(((q || {}).pets || {}).itens) ? q.pets.itens : []),
      ...Object.values(((q || {}).pets || {}).owned || {}).flatMap(o => Object.values((o && o.eq) || {})),
    ],
    eram = new Set(P(ant).map(e => e && e.u));
  for (const e of P(c))
    if (e && typeof e === 'object' && !eram.has(e.u)) {
      const n = await seloPet(env, uid, c.id, e);
      if (n) pets.set(e.u, n);
    }
  return {
    sl,
    livre,
    ok,
    velho,
    pets,
    eram,
    cobra: seloCobra(env, now),
    rg: +srv.rg || 0,
    rv: +srv.rv || 0,
    lp: srv.lp || {},
    chegou,
  };
}
