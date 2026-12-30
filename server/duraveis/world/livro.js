/* LIVRO (v180): a oficina roda aqui. O jogo pede ("refina este item", "forja um Mítico", "caiu uma peça de pet") e recebe o item
   pronto e assinado (servicos/selo.js). O item pedido precisa ter selo ou estar igual ao que está salvo.
   O custo de cada pedido soma em chars.srv.rg e o salvamento cobra; srv.rf guarda o selo mais novo de cada item que passou aqui. */
import * as R from '../../regras.js';
import { OFICINA, PRECISA, petPecaNova } from '../../../client/src/compartilhado/oficina-regras.js';
import { SL, itensDe } from '../../servicos/conferencia/itens.js';
import { vItem, vMat, vMit, vRef } from '../../servicos/conferencia/valor.js';
import { freio } from '../../servicos/limites.js';
import { srvDe } from '../../servicos/progresso.js';
import { nucleo, sela, selaPet, seloDe } from '../../servicos/selo.js';

const LIGADO = new Map(); // último pedido de cada conta: se a resposta se perder no caminho, repetir devolve a mesma

/* item que não cai de monstro: [maior raridade, quantos a cada 10 minutos] */
const VEM = { loja: [4, 200], dia: [4, 3], mis: [3, 12], hist: [4, 20], noel: [4, 60], cod: [4, 30], fora: [4, 80] };

export const mensagensLivro = {
  async lv({ ws, a, m }) {
    const n = m.n | 0,
      volta = o => this.send(ws, { t: 'lvr', ...o, n });
    if (!a.name || !a.cid) return volta({ e: 'entra' });
    const u = LIGADO.get(a.uid);
    if (u && u.cid === a.cid && u.id && u.id === m.id) return volta(await u.p);
    if (freio('lv' + a.uid, 60, 10e3)) return volta({ e: 'calma' });
    const p = this.livroFaz(a, m).catch(e => (this.falha('livro ' + m.k, e), { e: 'erro' }));
    LIGADO.set(a.uid, { cid: a.cid, id: m.id, p });
    volta(await p);
  },
};

export const Livro = {
  async livroFaz(a, m) {
    if (m.k === 'pet') {
      if (freio('lp' + a.uid, 60, 60e3)) return { e: 'calma' };
      return { pet: await selaPet(this.env, a.uid, a.cid, petPecaNova(Math.max(0, Math.min(2, m.min | 0)))) };
    }
    if (m.k === 'of') return this.oficioFaz(a, m);
    if (m.k === 'item') return this.livroItem(a, m);
    if (m.k === 'off') return this.livroFora(a, m);
    const F = Object.hasOwn(OFICINA, m.k) ? OFICINA[m.k] : null;
    if (!F) return { e: 'erro' };
    const r = await this.env.DB.prepare('SELECT data, srv, lvl FROM chars WHERE user_id = ? AND id = ? AND deleted = 0')
      .bind(a.uid, a.cid)
      .first();
    if (!r) return { e: 'salva' };
    const c = JSON.parse(r.data),
      s = srvDe(r),
      rf = s.rf || {},
      st = (c.house && c.house.st) || {};
    let it = null;
    if (PRECISA[m.k]) {
      it = m.i && typeof m.i === 'object' && SL.has(m.i.slot) ? m.i : null;
      if (!it) return { e: 'item' };
      const k = `${it.uid}|${it.slot}`,
        g = await seloDe(this.env, a.uid, a.cid, it),
        salvo = itensDe(c).find(q => q.uid === it.uid && q.slot === it.slot);
      if (rf[k] && g < rf[k][0]) {
        /* versão de antes da última passagem pela forja */
        if (!salvo || nucleo(salvo) !== nucleo(it)) return { e: 'salva' };
        it.ref = Math.min(it.ref || 0, rf[k][1]);
      } else if (!g && (!salvo || nucleo(salvo) !== nucleo(it))) return { e: 'salva' };
    }
    /* o nível que o servidor aceita desta pessoa agora: pode ter subido desde o último salvamento */
    const nv = Math.max(r.lvl, Math.min(a.lvl || 1, Math.ceil(r.lvl * 1.06 + 12)));
    const antes = it ? vItem(it) + vRef(it) + vMit(it) : 0;
    const q = F(R, { lvl: nv, cls: c.cls, bigorna: st.bigorna, altar: st.altar }, m, it);
    if (q.e) return q;
    if (!SL.has(q.it.slot)) return { e: 'item' };
    await sela(this.env, a.uid, a.cid, q.it, q.novo);
    /* rg = quanto custou, rv = quanto o item passou a valer. O salvamento cobra o custo e não estranha o valor */
    const val = i => (i ? vItem(i) + vRef(i) + vMit(i) : 0),
      subiu = Math.round(val(q.it) - antes);
    let custo = 0;
    for (const k in q.custo) custo += q.custo[k] * (k === 'gold' ? 1 : vMat(k, r.lvl));
    const sel = parseInt(q.it.g, 36), // o momento vem antes do ponto
      novo = Object.entries({ ...rf, [`${q.it.uid}|${q.it.slot}`]: [sel, q.it.ref || 0] })
        .sort((x, y) => y[1][0] - x[1][0])
        .slice(0, 60);
    await this.env.DB.prepare(
      "UPDATE chars SET srv = json_set(COALESCE(srv, '{}'), '$.rf', json(?), '$.rg', COALESCE(json_extract(srv, '$.rg'), 0) + ?, '$.rv', COALESCE(json_extract(srv, '$.rv'), 0) + ?) WHERE user_id = ? AND id = ? AND deleted = 0",
    )
      .bind(JSON.stringify(Object.fromEntries(novo)), Math.round(custo), subiu, a.uid, a.cid)
      .run();
    return q;
  },
  /* o que caiu enquanto o jogo estava fechado: até 40 itens, uma vez por volta */
  async livroFora(a, m) {
    if (freio('lo' + a.uid, 3, 900e3)) return { L: [] };
    const L = [],
      lvl = Math.max(1, Math.min(Math.floor(+m.l) || 1, (a.lvl || 1) * 1.6 + 5)),
      T = Object.keys(R.DG_DROP),
      teto = T.indexOf(R.dgPorNivel(a.lvl || 1)),
      i = T.indexOf(String(m.dg || '')),
      dg = T[Math.max(0, Math.min(i < 0 ? teto : i, teto))];
    for (let n = Math.max(0, Math.min(40, m.q | 0)); n > 0; n--)
      L.push(await sela(this.env, a.uid, a.cid, R.genItem(lvl, a.cls, { r: R.dgSorteia(dg) }), 1));
    return { L };
  },
  /* loja, missão, prêmio do dia, história, presente */
  async livroItem(a, m) {
    const V = Object.hasOwn(VEM, m.por) ? VEM[m.por] : null;
    if (!V || freio('li' + a.uid + m.por, V[1], 600e3)) return { e: 'calma' };
    const lvl = Math.max(1, a.lvl || 1),
      r = m.por === 'noel' ? (Math.random() < 0.15 ? 4 : 3) : Math.max(0, Math.min(V[0], m.r | 0));
    return {
      it: await sela(
        this.env,
        a.uid,
        a.cid,
        R.genItem(lvl, a.cls, { r: m.por === 'cod' ? r : R.rarAte(r, lvl), slot: SL.has(m.slot) ? m.slot : undefined }),
        1,
        m.por === 'loja',
      ),
    };
  },
};
