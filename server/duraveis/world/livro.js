/* LIVRO (v180): a oficina roda aqui. O jogo pede ("refina este item", "forja um Mítico", "caiu uma peça de pet") e recebe o item
   pronto e assinado (servicos/selo.js). O item pedido precisa ter selo ou estar igual ao que está salvo.
   O custo de cada pedido soma em chars.srv.rg e o salvamento cobra; srv.rf guarda o selo mais novo de cada item que passou aqui. */
import * as R from '../../regras.js';
import { OFICINA, PRECISA, petPecaNova } from '../../../client/src/compartilhado/oficina-regras.js';
import { SL, itensDe } from '../../servicos/conferencia/itens.js';
import { vItem, vMat, vMit, vRef } from '../../servicos/conferencia/valor.js';
import { precoEquip } from '../../persistencia/mundo-db.js';
import { freio } from '../../servicos/limites.js';
import { srvDe } from '../../servicos/progresso.js';
import { nucleo, sela, selaPet, seloCobra, seloDe } from '../../servicos/selo.js';
import { semTxt } from '../../../client/src/compartilhado/dias.js';

/* os últimos pedidos de cada conta: se a resposta se perder no caminho, repetir devolve a mesma. Com um só guardado, bastava pedir outra
   coisa antes da repetição para o prêmio que tinha se perdido não voltar mais */
const LIGADO = new Map(),
  GUARDA = 12,
  PASSA = new Set(['erro', 'calma', 'salva']); // estes não são resposta: da próxima vez tenta de verdade

/* item que não cai de monstro: [maior raridade, quantos a cada 10 minutos] */
const VEM = { loja: [4, 200], dia: [4, 3], mis: [3, 12], hist: [4, 20], noel: [4, 60], rei: [4, 6], cod: [4, 6] },
  COD_ATE = Date.UTC(2027, 0, 10),
  HISTORIA_ITENS = R.STORY.flatMap(q => q.passos).filter(p => (p.recompensa || {}).item).length;

export const mensagensLivro = {
  async lv({ ws, a, m }) {
    const n = m.n | 0,
      volta = o => this.send(ws, { t: 'lvr', ...o, n });
    if (!a.name || !a.cid) return volta({ e: 'entra' });
    let u = LIGADO.get(a.uid);
    const id = typeof m.id === 'string' && m.id.length < 40 ? m.id : '',
      ch = a.cid + '|' + id;
    if (id && u && u.L.has(ch)) return volta(await u.L.get(ch));
    if (freio('lv' + a.uid, 60, 10e3)) return volta({ e: 'calma' });
    /* um pedido por vez em cada conta: vários juntos liam a mesma ficha e cada um sorteava a sua chance no mesmo item */
    const p = Promise.resolve(u && u.p)
      .then(() => this.livroFaz(a, m))
      .catch(e => (this.falha('livro ' + m.k, e), { e: 'erro' }));
    u = u || { L: new Map() };
    u.p = p;
    if (id) u.L.set(ch, p);
    if (u.L.size > GUARDA) u.L.delete(u.L.keys().next().value);
    LIGADO.delete(a.uid);
    LIGADO.set(a.uid, u);
    if (LIGADO.size > 600) LIGADO.delete(LIGADO.keys().next().value);
    const r = await p;
    if (r && PASSA.has(r.e)) u.L.delete(ch);
    volta(r);
  },
};

export const Livro = {
  async livroFaz(a, m) {
    if (m.k === 'pet') {
      if (freio('lp' + a.uid, 60, 60e3)) return { e: 'calma' };
      return this.livroPeca(a, m);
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
    /* v195: o que já foi vendido, desmontado ou gasto não entra na forja (b.ft, na conferência) */
    if (it && ((s.b || {}).ft || []).includes(`${it.uid}|${it.slot}`)) return { e: 'item' };
    /* v193: um Lendário vira um Mítico só. Pedir outra vez com o mesmo devolve o mesmo Mítico (a resposta pode ter se perdido), e depois
       que ele já apareceu no salvamento o Lendário não vale mais. Antes, dez pedidos com o mesmo Lendário davam dez Míticos */
    const fk = m.k === 'mit' ? `mz${a.uid}:${a.cid}` : '',
      lk = it && `${it.uid}|${it.slot}`,
      FJ = fk ? (await this.ctx.storage.get(fk)) || {} : {};
    if (fk && ((s.b || {}).mf || []).includes(lk)) return { e: 'item' };
    if (fk && Object.hasOwn(FJ, lk)) return structuredClone(FJ[lk]);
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
    const meus = new Set(itensDe(c).map(i => `${i.uid}|${i.slot}`)),
      mz = fk ? [...(Array.isArray(s.mz) ? s.mz : []), [lk, q.it.uid]].slice(-80) : null;
    const sel = parseInt(q.it.g, 36), // o momento vem antes do ponto
      novo = Object.entries({ ...rf, [`${q.it.uid}|${q.it.slot}`]: [sel, q.it.ref || 0] })
        .sort((x, y) => y[1][0] - x[1][0])
        /* os 60 últimos e os de todo item que a pessoa ainda tem: refinar 60 peças baratas apagava a marca de uma que tinha caído, e a versão
           de antes da queda voltava a valer */
        .filter(([k], i) => i < 60 || (i < 500 && meus.has(k)));
    await this.env.DB.prepare(
      "UPDATE chars SET srv = json_set(COALESCE(srv, '{}'), '$.rf', json(?), '$.rg', COALESCE(json_extract(srv, '$.rg'), 0) + ?, '$.rv', COALESCE(json_extract(srv, '$.rv'), 0) + ?, '$.mz', json(COALESCE(?, json_extract(srv, '$.mz'), '[]'))) WHERE user_id = ? AND id = ? AND deleted = 0",
    )
      .bind(
        JSON.stringify(Object.fromEntries(novo)),
        Math.round(custo),
        subiu,
        mz ? JSON.stringify(mz) : null,
        a.uid,
        a.cid,
      )
      .run();
    if (fk) {
      const L = Object.entries({ ...FJ, [lk]: q }).slice(-40);
      await this.ctx.storage.put(fk, Object.fromEntries(L));
    }
    return q;
  },
  /* o que caiu enquanto o jogo estava fechado: até 40 itens, uma vez por volta */
  async livroFora(a, m) {
    if (freio('lo' + a.uid, 3, 900e3)) return { L: [] };
    /* v183: só de quem ficou fora de verdade: /api/entrar anota quanto tempo pagou (srv.ofi), e o que caiu sai uma vez só */
    const r = await this.env.DB.prepare(
        "SELECT json_extract(srv, '$.ofi') AS s FROM chars WHERE user_id = ? AND id = ? AND deleted = 0",
      )
        .bind(a.uid, a.cid)
        .first(),
      seg = r && r.s != null ? +r.s || 0 : seloCobra(this.env, Date.now()) ? 0 : 43200;
    if (!(seg > 0)) return { L: [] };
    if (r && r.s)
      await this.env.DB.prepare("UPDATE chars SET srv = json_set(srv, '$.ofi', 0) WHERE user_id = ? AND id = ?")
        .bind(a.uid, a.cid)
        .run();
    const L = [],
      cabe = Math.min(40, Math.ceil(seg * 0.15)),
      lvl = Math.max(1, Math.min(Math.floor(+m.l) || 1, (a.lvl || 1) * 1.6 + 5)),
      T = Object.keys(R.DG_DROP),
      teto = T.indexOf(R.dgPorNivel(a.lvl || 1)),
      i = T.indexOf(String(m.dg || '')),
      dg = T[Math.max(0, Math.min(i < 0 ? teto : i, teto))];
    for (let n = Math.max(0, Math.min(cabe, m.q | 0)); n > 0; n--)
      L.push(await sela(this.env, a.uid, a.cid, R.genItem(lvl, a.cls, { r: R.dgSorteia(dg) }), 1));
    return { L };
  },
  /* loja, missão, prêmio do dia, história, presente */
  async livroItem(a, m) {
    const V = Object.hasOwn(VEM, m.por) ? VEM[m.por] : null;
    if (!V) return { e: 'item' }; // pedido que não existe não pode ficar preso na fila, segurando os outros
    if (freio('li' + a.uid + m.por, V[1], 600e3)) return { e: 'calma' };
    const lvl = Math.max(1, a.lvl || 1);
    /* v194: a loja só entrega o que ela vende, e o preço fica anotado aqui. Antes dava para pedir Lendário, que loja nenhuma tem, e
       pagar só o valor de revenda */
    const loja = m.por === 'loja',
      id = !loja && typeof m.id === 'string' && m.id.length < 40 ? m.id : '',
      ku = `li${a.uid}:${a.cid}`;
    /* v198: o prêmio que já saiu fica guardado. Pedir outra vez com o mesmo número devolve o mesmo item, mesmo que o servidor tenha reiniciado */
    if (id) {
      const saiu = (((await this.ctx.storage.get(ku)) || {}).it || []).find(x => x[0] === id);
      if (saiu) return { it: saiu[1] };
    }
    let preco = null;
    if (loja) {
      preco = await precoEquip(
        this.env,
        Math.max(0, Math.min(V[0], m.r | 0)),
        typeof m.slot === 'string' ? m.slot : '',
        lvl,
      );
      if (preco == null) return { e: 'item' };
    } else if (!(await this.livroDireito(a, m))) return { e: 'item' };
    const r = m.por === 'noel' ? (Math.random() < 0.15 ? 4 : 3) : Math.max(0, Math.min(V[0], m.r | 0));
    const it = await sela(
      this.env,
      a.uid,
      a.cid,
      R.genItem(lvl, a.cls, { r: R.rarAte(r, lvl), slot: SL.has(m.slot) ? m.slot : undefined }),
      1,
      loja,
    );
    if (id) {
      const q = (await this.ctx.storage.get(ku)) || {};
      q.it = [...(q.it || []), [id, it]].slice(-6);
      await this.ctx.storage.put(ku, q);
    }
    if (preco != null && !(await this.livroAnota(a, `${it.uid}|${it.slot}`, preco))) return { e: 'salva' };
    return { it };
  },
  /* v195: o preço do que se compra fica anotado junto do número da peça (srv.lp), e a conferência cobra quando ela aparece no salvamento,
     ao mesmo tempo que o ouro sai. Antes a cobrança entrava na hora do pedido: um salvamento automático no meio de uma compra grande
     via o preço sem ver o ouro sair, e tirava as peças de quem tinha pago */
  async livroAnota(a, chave, custo, peso = 0) {
    const r = await this.env.DB.prepare(
      "SELECT json_extract(srv, '$.lp') AS lp FROM chars WHERE user_id = ? AND id = ? AND deleted = 0",
    )
      .bind(a.uid, a.cid)
      .first();
    if (!r) return false;
    const L = Object.entries(JSON.parse(r.lp || '{}')).slice(-149);
    L.push([chave, [Math.round(custo), Date.now(), peso]]);
    await this.env.DB.prepare(
      "UPDATE chars SET srv = json_set(COALESCE(srv, '{}'), '$.lp', json(?)) WHERE user_id = ? AND id = ? AND deleted = 0",
    )
      .bind(JSON.stringify(Object.fromEntries(L)), a.uid, a.cid)
      .run();
    return true;
  },
  /* v194: peça de pet do baú comprado ou da receita do arreio */
  async livroPeca(a, m) {
    const e = petPecaNova(Math.max(0, Math.min(2, m.min | 0))),
      caiu = !m.rec && !!m.a && (await this.oficioDia(a, 'pd')),
      rec = !!m.rec && (await this.oficioDia(a, 'rec'));
    await selaPet(this.env, a.uid, a.cid, e);
    const custo = caiu ? 0 : rec ? 120 : 5000 + Math.max(1, a.lvl || 1) * 180;
    return (await this.livroAnota(a, e.u, custo, 3 ** e.r)) ? { pet: e } : { e: 'salva' };
  },
  /* v183: item de graça só para quem tem direito. O que já saiu fica anotado no mundo (li + conta + personagem): três missões por
     semana, o prêmio de entrada uma vez por dia, os itens da história uma vez na vida e um item a cada cinco presentes */
  async livroDireito(a, m) {
    const k = `li${a.uid}:${a.cid}`,
      q = (await this.ctx.storage.get(k)) || {},
      t = Date.now();
    if (m.por === 'mis') {
      const s = semTxt(t);
      if (q.ms !== s) Object.assign(q, { ms: s, mn: 0 });
      if (q.mn >= 4) return false; // três, e uma que ficou para trás na virada da semana
      q.mn++;
    } else if (m.por === 'dia') {
      const d = 'd' + (m.r > 3 ? 4 : 3); // no calendário de 7 dias há um Épico e um Lendário
      if (t - (q[d] || 0) < 5.5 * 864e5) return false;
      q[d] = t;
    } else if (m.por === 'hist') {
      if ((q.h || 0) >= HISTORIA_ITENS) return false;
      q.h = (q.h || 0) + 1;
    } else if (m.por === 'noel') {
      await this.livroPresentes(a, q, 0);
      if (q.pr < 5) return false;
      q.pr -= 5;
    } else if (m.por === 'rei') {
      /* a peça do rei: uma por castelo, com 6 favores (o último pode ainda não estar salvo) */
      const id = String(m.rei || ''),
        r = await this.env.DB.prepare(
          "SELECT json_extract(data, '$.favor') AS f FROM chars WHERE user_id = ? AND id = ? AND deleted = 0",
        )
          .bind(a.uid, a.cid)
          .first(),
        F = JSON.parse((r && r.f) || '{}');
      if (!Object.hasOwn(F, id) || !(F[id] >= 5) || (q.rei || []).includes(id)) return false;
      q.rei = [...(q.rei || []), id];
    } else if (m.por === 'cod') {
      /* v190: prêmio que ficou preso na fila desde a v180. Só com prova: compra da guilda que não foi entregue, ou a peça do rei
         já marcada como recebida. Depois do prazo, não vale mais */
      if (t > COD_ATE || !(await this.livroDevido(a, m, q))) return false;
    }
    await this.ctx.storage.put(k, q);
    return true;
  },
  async livroDevido(a, m, q) {
    const [g, r] = await Promise.all([
        this.env.DB.prepare('SELECT compras AS c FROM guild_mem WHERE user_id = ?').bind(a.uid).first(),
        this.env.DB.prepare(
          "SELECT json_extract(data, '$.favorP') AS p FROM chars WHERE user_id = ? AND id = ? AND deleted = 0",
        )
          .bind(a.uid, a.cid)
          .first(),
      ]),
      C = JSON.parse((g && g.c) || '{}'),
      kg = 'lg' + a.uid, // a compra é da conta, e não do personagem
      D = (await this.ctx.storage.get(kg)) || {},
      i = m.r > 3 ? 'lendario' : 'epico';
    if (m.r >= 3 && (C[i] || 0) - (C['ok_' + i] || 0) - (D[i] || 0) > 0) {
      D[i] = (D[i] || 0) + 1;
      await this.ctx.storage.put(kg, D);
      return true;
    }
    const P = JSON.parse((r && r.p) || '{}'),
      id = Object.keys(P).find(x => Array.isArray(P[x]) && P[x].includes(1) && !(q.rei || []).includes(x));
    if (!id) return false;
    q.rei = [...(q.rei || []), id];
    return true;
  },
  /* presentes do Natal que este personagem tem para trocar: os que já estavam salvos, os de código e os que caíram daqui em diante */
  async livroPresentes(a, q, veio) {
    const r = await this.env.DB.prepare(
        "SELECT json_extract(data, '$.mats.presente') AS n, json_extract(srv, '$.cm.presente') AS c FROM chars WHERE user_id = ? AND id = ? AND deleted = 0",
      )
        .bind(a.uid, a.cid)
        .first(),
      cod = Math.max(0, +(r && r.c) || 0);
    if (q.pr == null) q.pr = Math.max(0, +(r && r.n) || 0);
    else q.pr += Math.max(0, cod - (q.pc || 0));
    q.pc = cod;
    q.pr += veio;
  },
  async livroGuarda(a, veio) {
    const k = `li${a.uid}:${a.cid}`,
      q = (await this.ctx.storage.get(k)) || {};
    if (q.pr == null) await this.livroPresentes(a, q, veio);
    else q.pr += veio;
    await this.ctx.storage.put(k, q);
  },
};
