import * as itens from '../regras/itens.js';
import { REFINE_CHANCE, RARITIES, refineCost } from '../dados/itens.js';
import { rarAte } from '../dados/dungeons/niveis.js';
import { OFICINA, petPecaNova } from '../compartilhado/oficina-regras.js';
import { CH } from '../servicos/conta.js';
import { cloudFlush } from '../servicos/nuvem.js';
import { alertWin } from '../interface/entrada/personagens.js';
import { olSend } from './online.js';
/* =====================================================================
   LIVRO (v180) — pedidos à oficina do servidor. O jogo não cria nem melhora item nenhum quando está online:
   pede(k, dados) devolve o resultado pronto e assinado, ou null (e já avisa a pessoa do motivo).
   ===================================================================== */
const LV = { n: 0, esp: new Map(), ocupado: 0 };
const R = () => ({ ...itens, REFINE_CHANCE, RARITIES, refineCost, rarAte });
const MOTIVO = {
  calma: 'Calma! Espere alguns segundos e tente de novo.',
  falta: 'Faltam materiais ou ouro.',
  nivel: 'Ainda não dá para fazer isso no seu nível.',
  item: 'Este item não serve para isso.',
  rede: 'Sem conexão com o servidor. Tente de novo quando a internet voltar.',
};
const espera = ms => new Promise(r => setTimeout(r, ms));
function manda(o) {
  return new Promise(ok => {
    const n = ++LV.n,
      t = setTimeout(() => {
        LV.esp.delete(n);
        ok({ e: 'rede' });
      }, 7000);
    LV.esp.set(n, r => {
      clearTimeout(t);
      ok(r);
    });
    if (!olSend({ ...o, t: 'lv', n })) {
      clearTimeout(t);
      LV.esp.delete(n);
      ok({ e: 'rede' });
    }
  });
}
function livroChega(m) {
  const f = LV.esp.get(m.n);
  LV.esp.delete(m.n);
  if (f) f(m);
}
/* sem servidor (jogo aberto do arquivo), as mesmas contas rodam aqui */
function local(k, m) {
  const H = (CH.house && CH.house.st) || {};
  if (k === 'pet') return { pet: petPecaNova(m.min || 0) };
  if (k === 'off') return { L: Array.from({ length: m.q }, () => itens.genItem(m.l, CH.cls, { dg: m.dg })) };
  if (k === 'item') return { it: itens.genItem(Math.max(1, CH.lvl), CH.cls, { r: rarAte(m.r, CH.lvl), slot: m.slot }) };
  return OFICINA[k](R(), { lvl: CH.lvl, cls: CH.cls, bigorna: H.bigorna, altar: H.altar }, m, m.i);
}
async function pede(k, m = {}, quieto) {
  let r;
  const dono = CH;
  if (!window.ONLINE) r = local(k, m);
  else {
    /* o mesmo id nas repetições: o servidor devolve a mesma resposta e não faz de novo */
    let id = Date.now().toString(36) + ((Math.random() * 1e6) | 0).toString(36);
    for (let i = 0; i < 4; i++) {
      r = await manda({ k, id, ...m });
      if (r.e === 'salva' && i < 2) {
        await cloudFlush(); // o item é novo ou mudou agora há pouco: o servidor precisa ver primeiro
        id += 's';
      } else if (r.e === 'rede') await espera(1200 * (i + 1));
      else break;
    }
  }
  if (CH !== dono || !r) return null;
  if (r.e) {
    if (!quieto) alertWin(MOTIVO[r.e] || 'O servidor não conseguiu fazer isso agora. Tente de novo.');
    return null;
  }
  return r;
}
/* o que o servidor entregou há pouco. Se um salvamento que saiu antes voltar corrigido, ele não sabe destes: entram de novo */
const RECENTE = [];
function anota(it, dono = CH) {
  RECENTE.push({ it, dono, t: Date.now() });
  if (RECENTE.length > 60) RECENTE.shift();
}
/* desde = quando o salvamento corrigido saiu daqui. antes = a mochila de antes da correção */
function devolveRecentes(desde, antes) {
  const T = [...Object.values(CH.eq), ...CH.inv, ...((CH.house && CH.house.chest) || [])].filter(Boolean),
    acha = i => T.find(q => q.uid === i.uid && q.slot === i.slot);
  for (const { it, dono, t } of RECENTE) {
    if (dono !== CH || t < desde || !antes.has(it.uid + '|' + it.slot)) continue;
    const q = acha(it);
    if (q) Object.assign(q, it, { sock: q.sock });
    else CH.inv.push(it);
  }
}
/* um pedido de cada vez: clicar várias vezes não gasta várias vezes */
async function oficina(k, m, faz) {
  if (LV.ocupado) return;
  LV.ocupado = 1;
  try {
    /* m também pode ser uma função que faz vários pedidos e devolve a lista */
    const r = typeof m === 'function' ? await m() : await pede(k, m);
    if (r && (!Array.isArray(r) || r.length)) {
      for (const i of Array.isArray(r) ? r : [r.it]) if (i) anota(i);
      faz(r);
    }
  } finally {
    LV.ocupado = 0;
  }
}
const gasta = c => {
  for (const k in c) k === 'gold' ? (CH.gold -= c[k]) : (CH.mats[k] = Math.max(0, (CH.mats[k] || 0) - c[k]));
};

/* a janela só volta se a pessoa não fechou enquanto o servidor respondia */
const reabre = f => {
  const w = document.querySelector('#win');
  if (w && !w.hidden) f();
};
/* vários itens de uma vez (loja): devolve os que vieram */
async function pedeItens(por, L) {
  const V = [];
  for (const q of L) {
    const r = await pede('item', { por, ...q }, V.length > 0);
    if (!r) break;
    V.push(r.it);
  }
  return V;
}

/* prêmio que é um equipamento ou uma peça de pet: entra na fila do personagem (CH.fit, salva junto com ele) e sai dela quando o
   servidor entrega. Caiu a internet ou fechou o jogo no meio: chega depois, sem se perder.
   o = { k: 'item' | 'pet' | 'off', … }. aoVir(resultado) é chamado se o jogo continuar aberto */
const ENTREGA = {},
  AOVIR = new Map();
let andando = 0;
function encomenda(o, aoVir) {
  const L = CH.fit || (CH.fit = []);
  o.f = Date.now().toString(36) + ((Math.random() * 1e6) | 0).toString(36);
  if (L.length < 80) L.push(o);
  if (aoVir) AOVIR.set(o.f, aoVir);
  if (!window.ONLINE) {
    CH.fit = L.filter(q => q !== o);
    entrega(o, local(o.k, o));
  } else anda();
}
function entrega(o, r) {
  const v = AOVIR.get(o.f);
  AOVIR.delete(o.f);
  for (const i of r.L || [r.it]) if (i) anota(i);
  if (o.pg) CH.gold = Math.max(0, CH.gold - o.pg); // pago quando chega: o ouro sai junto com a peça que entra
  if (ENTREGA[o.k]) ENTREGA[o.k](r, o);
  if (v) v(r);
}
async function anda() {
  if (andando) return;
  andando = 1;
  try {
    while (CH && CH.fit && CH.fit.length) {
      const c = CH,
        o = c.fit[0],
        r = await manda({ id: o.f, ...o });
      if (CH !== c) break;
      if (r.e === 'rede' || r.e === 'calma' || r.e === 'entra') break; // tenta de novo daqui a pouco
      /* o servidor tropeçou, ou ainda não viu o personagem salvo: o prêmio espera na fila. Antes era jogado fora */
      if ((r.e === 'erro' || r.e === 'salva') && (o.x = (o.x || 0) + 1) < 40) {
        if (r.e === 'salva') cloudFlush();
        c.fit = [...c.fit.slice(1), o]; // vai para o fim: não segura os outros
        break;
      }
      c.fit = c.fit.filter(q => q !== o);
      if (!r.e) entrega(o, r);
    }
  } finally {
    andando = 0;
  }
}
setInterval(() => window.ONLINE && CH && CH.fit && CH.fit.length && anda(), 5000);

export { anota, devolveRecentes, encomenda, ENTREGA, reabre, pedeItens, pede, oficina, livroChega, gasta };
