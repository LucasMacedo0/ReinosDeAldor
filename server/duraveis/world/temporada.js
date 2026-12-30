/* TEMPORADA: o jogo manda os avisos em pacote ('tp') e o começo de cada encontro ('tpi'). Quem conta é
   servicos/temporada.js. Invasão e chefes do mundo são contados direto daqui (tpDe). */
import { tpAtiva, tpEncontro, tpEstado, tpPodeComecar } from '../../../client/src/compartilhado/temporada-regras.js';
import { srvDe } from '../../servicos/progresso.js';
import { DG_NV } from '../../regras.js';
import { freio } from '../../servicos/limites.js';
import { tpAvisos, tpMexe, tpServidor } from '../../servicos/temporada.js';

const txt = v => String(v || '').slice(0, 24),
  FOLGA = 20e3, // o aviso chega alguns segundos depois: vale onde a pessoa esteve há pouco
  RUA_MIN = 30e3, // a estrada tem 430 quadros e o herói mais rápido leva uns 38 s
  RUA_TRECHOS = 25, // dos 43 trechos de 10 quadros, quantos o servidor precisa ver a pessoa atravessar
  CIDADE = /^c:(nevalia|aurora|porto)$/,
  RUA = /^c:r_/,
  NA_DUNGEON = new Set(['mob', 'elite', 'chefe', 'torre', 'portal']),
  /* pescar, minerar e colher também têm lugar: antes dava para mandar 300 peixes de dentro de uma dungeon, ou sem sair da taverna */
  ONDE = {
    peixe: /^c:(nevalia|aurora|porto|casa)/,
    peixeraro: /^c:(nevalia|aurora|porto|casa)/,
    minerio: /^(c:|d:minas_aldor)/,
    colheita: /^c:casa/,
  },
  NO_LUGAR = new Set(['bau', 'acampamento', 'emboscada', 'vampiro']),
  SEM_CHEFE = /^(torre|guilda|arena|minas_aldor)/,
  /* estes o servidor paga: só conta o que ele pagou */
  COM_PREMIO = new Set([
    'mob',
    'chefe',
    'bau',
    'gruta',
    'acampamento',
    'portal',
    'minerio',
    'colheita',
    'peixe',
    'peixeraro',
  ]),
  noite = h => h >= 19 || h < 6;

/* só o que o servidor entende de cada aviso. Onde a pessoa está, se é noite, com quem está e se a dungeon é funda quem diz é o
   servidor: antes era o jogo de cada um, e bastava mandar a mensagem. Devolve null quando não pode ser verdade */
function limpaAviso(W, e, a, t) {
  const k = txt(e && e.k),
    cidade = String(a.map || '').startsWith('c:') ? a.map.slice(2) : '',
    q = {
      k,
      c: cidade,
      tag: '',
      dupla: false,
      limpo: !!(e && e.limpo),
      seco: !!(e && e.seco),
      noite: noite(W.horaJogo(t)),
      fundo: false,
      enc: e && e.enc ? txt(e.enc) : '',
    };
  if (q.enc) return q;
  if (Object.hasOwn(ONDE, k) && !W.tpPassou(a, ONDE[k], t)) return null;
  const tag = txt(e && e.tag);
  if (NA_DUNGEON.has(k)) {
    const d = W.tpDungeon(a, t);
    if (
      !d ||
      (k === 'chefe' && SEM_CHEFE.test(d[0])) ||
      (k === 'portal' && d[0] !== 'portal') ||
      (k === 'torre' && d[0] !== 'torre')
    )
      return null;
    q.tag = d[0];
    const n = Object.hasOwn(DG_NV, d[0]) ? DG_NV[d[0]] : null;
    /* dungeon funda: quem não tem nível nem para o primeiro andar dela não está lá, a não ser levado por um amigo */
    q.dupla = W.tpDupla(a);
    q.fundo =
      (q.dupla || (a.lvl || 1) >= DG_NV.gelo[0] * 0.8) &&
      (n ? n[0] + (d[1] - 1) * n[1] : (a.lvl || 1) * 1.1 + 30) >= DG_NV.gelo[0];
  } else if (NO_LUGAR.has(k)) {
    /* baú, emboscada, acampamento: no mapa em que aconteceu */
    if (!W.tpEsteve(a, 'c:' + tag, t)) return null;
    if (k === 'bau' || k === 'emboscada' ? !RUA.test('c:' + tag) : false) return null;
    if (k === 'vampiro' && !q.noite) return null;
    q.tag = tag;
  } else if (k === 'gruta') {
    const L = W.tpL && W.tpL.get(a.uid);
    if (!RUA.test('c:' + tag) || (L && L.rua && L.rua !== 'c:' + tag)) return null;
    q.tag = tag;
  } else if (k === 'viagem') {
    /* a pé: só depois de atravessar a estrada de uma cidade até a outra */
    if (!cidade || a.via !== cidade) return null;
    a.via = null;
    q.tag = cidade;
  }
  return q;
}

export const mensagensTemporada = {
  async tp({ ws, a, m, t, save }) {
    if (!a.name || !a.cid || a.fan || !tpAtiva(t) || !Array.isArray(m.L) || t - (a.tpt || 0) < 1500) return;
    a.tpt = t;
    const q = this.colheDe(a, t),
      L = m.L.slice(0, 40)
        .flatMap(e => limpaAviso(this, e, a, t) || [])
        .filter(e => e.enc || !COM_PREMIO.has(e.k) || this.tpUsa(q, e, t));
    if (!L.length) return save();
    const out = await tpMexe(this.env, a.uid, a.cid, (s, r) => tpAvisos(s, r, L, a, t));
    save();
    if (out) this.send(ws, { t: 'tp', s: out.s });
  },
  /* começo de um encontro: o servidor marca a hora. O herói precisa estar no mapa do encontro
     (as estradas também chegam como 'c:r_ap') */
  async tpi({ ws, a, m, t, save }) {
    const E = tpEncontro(txt(m.id));
    if (!E || !a.name || !a.cid || a.fan || !tpAtiva(t)) return;
    if (a.map !== 'c:' + E.mapa || freio('tpi' + a.uid, 6, 10e3)) return;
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
  /* v185: cada um destes avisos precisa do prêmio que o servidor pagou. O aviso pode chegar antes do prêmio: aí ele espera */
  tpUsa(q, e, t) {
    const C = q.tp || (q.tp = {});
    if (C[e.k] >= 1) {
      C[e.k]--;
      return true;
    }
    const E = (q.tw || []).filter(x => t - x.t < 600e3);
    if (E.length < 150) E.push({ e, t });
    q.tw = E;
    return false;
  },
  tpPago(a, k, n = 1) {
    const t = Date.now();
    if (!tpAtiva(t)) return;
    const q = this.colheDe(a, t),
      C = q.tp || (q.tp = {}),
      L = [];
    C[k] = Math.min(300, (C[k] || 0) + n);
    if (!q.tw) return;
    q.tw = q.tw.filter(x => {
      if (x.e.k !== k || C[k] < 1) return t - x.t < 600e3;
      C[k]--;
      L.push(x.e);
      return false;
    });
    if (!L.length) return;
    const { uid, cid } = a;
    this.ctx.waitUntil(
      tpMexe(this.env, uid, cid, (s, r) => tpAvisos(s, r, L, a, t))
        .then(out => {
          const x = out && this.all().find(([, b]) => b.uid === uid && b.cid === cid);
          if (x) this.send(x[0], { t: 'tp', s: out.s });
        })
        .catch(e => this.falha('temporada', e)),
    );
  },
  /* hora do jogo: 1 minuto de verdade = 1 hora (a mesma conta de jogo/mundo/clima.js) */
  horaJogo(t) {
    return (((t / 60000 + (this.tempo.off || 0)) % 24) + 24) % 24;
  },
  /* chamado a cada posição: guarda por onde a pessoa passou e se ela foi de uma cidade a outra pela estrada */
  tpAnda(a, old, t) {
    const M = (this.tpL = this.tpL || new Map()),
      q = M.get(a.uid) || { L: [], rua: '' };
    for (const p of [a.map, this.emDungeon(a) ? 'd:' + a.rn.join(':') : '']) {
      if (!p) continue;
      const i = q.L.findIndex(x => x[0] === p);
      if (i >= 0) q.L.splice(i, 1);
      q.L.push([p, t]);
    }
    /* a hora em que saiu do lugar: parado, a posição só chega a cada 25 s, e o que foi feito ali há pouco era recusado */
    if (old && old !== a.map) {
      const o = q.L.find(x => x[0] === old);
      if (o) o[1] = t;
    }
    if (q.L.length > 8) q.L.splice(0, q.L.length - 8);
    if (RUA.test(a.map)) q.rua = a.map;
    M.set(a.uid, q);
    if (M.size > 600) M.delete(M.keys().next().value);
    if (old === a.map) {
      /* na estrada: conta os trechos vizinhos por onde passou. Ficar parado na entrada e sair pelo outro lado não é viagem */
      if (a.sai && RUA.test(a.map)) {
        const q = Math.floor(a.x / 10),
          d = Math.abs(q - (a.sai[2] ?? q));
        if (d && d <= 4) a.sai[3] = (a.sai[3] || 0) + d;
        a.sai[2] = q;
      }
      return;
    }
    if (RUA.test(a.map)) {
      if (CIDADE.test(old)) a.sai = [old.slice(2), t, Math.floor(a.x / 10), 0];
    } else if (CIDADE.test(a.map)) {
      const c = a.map.slice(2);
      if (RUA.test(old) && a.sai && a.sai[0] !== c && t - a.sai[1] >= RUA_MIN && a.sai[3] >= RUA_TRECHOS) {
        a.via = c;
        if (a.tpc) a.tpc.pe = c; // a encomenda chegou a pé
      } else if (a.tpc && a.tpc.id !== 'entrega_' + c) a.tpc = null; // chegou em outra cidade sem atravessar a estrada: foi portal
      a.sai = null;
    }
  },
  tpEsteve(a, p, t) {
    if (a.map === p) return true;
    const q = this.tpL && this.tpL.get(a.uid);
    return !!q && q.L.some(x => x[0] === p && t - x[1] < FOLGA);
  },
  /* esteve há pouco num lugar deste tipo? */
  tpPassou(a, re, t) {
    if (re.test(a.map || '') || (this.emDungeon(a) && re.test('d:' + a.rn.join(':')))) return true;
    const q = this.tpL && this.tpL.get(a.uid);
    return !!q && q.L.some(x => re.test(x[0]) && t - x[1] < FOLGA);
  },
  /* [dungeon, andar] de agora ou de há pouco */
  tpDungeon(a, t) {
    if (this.emDungeon(a)) return a.rn;
    const q = this.tpL && this.tpL.get(a.uid),
      x = q && [...q.L].reverse().find(x => x[0].startsWith('d:') && t - x[1] < FOLGA);
    if (!x) return null;
    const [, id, f] = x[0].split(':');
    return [id, +f || 1];
  },
  /* em dupla: outra pessoa do grupo na mesma dungeon ("g:quem abriu:andar") */
  tpDupla(a) {
    const s = m => (/^g:/.test(m || '') ? m.split(':')[1] : ''),
      k = s(a.map);
    return !!k && !!a.party && this.all().some(([, b]) => b.uid !== a.uid && b.party === a.party && s(b.map) === k);
  },
  /* o que o servidor viu acontecer com um grupo de jogadores (invasão, chefes do mundo) */
  async tpDe(ids, k, tag = k) {
    const Q = new Set(ids);
    for (const [ws, a] of this.all())
      if (Q.has(a.uid) && a.cid && a.name) {
        const out = await tpServidor(this.env, a.uid, a.cid, k, tag);
        if (out) this.send(ws, { t: 'tp', s: out.s });
      }
  },
};
