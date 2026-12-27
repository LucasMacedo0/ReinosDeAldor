/* TEMPORADA: o jogo manda os avisos em pacote ('tp') e o começo de cada encontro ('tpi'). Quem conta é
   servicos/temporada.js. Invasão e chefes do mundo são contados direto daqui (tpDe). */
import {
  tpAtiva,
  tpEncontro,
  tpEstado,
  tpPodeComecar,
} from '../../../client/src/compartilhado/temporada-regras.js';
import { srvDe } from '../../servicos/progresso.js';
import { tpAvisos, tpMexe, tpServidor } from '../../servicos/temporada.js';

const txt = v => String(v || '').slice(0, 24);

/* só o que o servidor entende de cada aviso; o grupo quem diz é o servidor */
function limpaAviso(e, a) {
  const k = txt(e && e.k),
    cidade = String(a.map || '').startsWith('c:') ? a.map.slice(2) : '';
  return {
    k,
    /* na viagem e na pesca, a cidade é a que o servidor está vendo */
    c: k === 'viagem' || k === 'peixe' ? cidade : txt(e && e.c),
    tag: txt(e && e.tag),
    dupla: !!a.party && !!(e && e.dupla),
    limpo: !!(e && e.limpo),
    seco: !!(e && e.seco),
    noite: !!(e && e.noite),
    fundo: !!(e && e.fundo),
    enc: e && e.enc ? txt(e.enc) : '',
  };
}

export const mensagensTemporada = {
  async tp({ ws, a, m, t, save }) {
    if (!a.name || !a.cid || a.fan || !tpAtiva(t) || !Array.isArray(m.L) || t - (a.tpt || 0) < 1500) return;
    a.tpt = t;
    const L = m.L.slice(0, 40).map(e => limpaAviso(e, a));
    const out = await tpMexe(this.env, a.uid, a.cid, (s, r) => tpAvisos(s, r, L, a, t));
    save();
    if (out) this.send(ws, { t: 'tp', s: out.s });
  },
  /* começo de um encontro: o servidor marca a hora. O herói precisa estar no mapa do encontro
     (as estradas também chegam como 'c:r_ap') */
  async tpi({ ws, a, m, t, save }) {
    const E = tpEncontro(txt(m.id));
    if (!E || !a.name || !a.cid || a.fan || !tpAtiva(t)) return;
    if (a.map !== 'c:' + E.mapa) return;
    const r = await this.env.DB.prepare('SELECT srv FROM chars WHERE user_id = ? AND id = ? AND deleted = 0')
      .bind(a.uid, a.cid)
      .first();
    if (!r) return;
    const erro = tpPodeComecar(tpEstado(srvDe(r).tp || null, t), E);
    if (erro) return this.send(ws, { t: 'tpno', id: E.id, erro });
    /* recomeçar o mesmo encontro não zera o relógio */
    /* a encomenda tem a sua marca: outro encontro no caminho não apaga */
    const onde = E.k === 'entrega' ? 'tpc' : 'tpk';
    if (!a[onde] || a[onde].id !== E.id) a[onde] = { id: E.id, t };
    save();
  },
};

/* métodos do World (fora da tabela de mensagens: o jogo não consegue chamar) */
export const Temporada = {
  /* o que o servidor viu acontecer com um grupo de jogadores (invasão, chefes do mundo) */
  async tpDe(ids, k) {
    const Q = new Set(ids);
    for (const [ws, a] of this.all())
      if (Q.has(a.uid) && a.cid && a.name) {
        const out = await tpServidor(this.env, a.uid, a.cid, k);
        if (out) this.send(ws, { t: 'tp', s: out.s });
      }
  },
};
