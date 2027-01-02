/* COLHEITA (v181): o prêmio de cada monstro sai daqui. O jogo manda os monstros que caíram, em pacotes de um segundo; o servidor
   confere o lugar, o nível e se o herói dá conta desse ritmo, sorteia o saque e devolve experiência, ouro e itens já prontos.
   Tudo o que foi dado soma numa conta (a.cl, explicada em comum/conta.js) e o salvamento só aceita o que está nela. */
import {
  DG_NV,
  DG_XP,
  GEMS,
  MONSTERS,
  OURO_DG,
  POUCO,
  dgPorNivel,
  dgSorteia,
  genItem,
  itemValue,
  monStats,
  petVenda,
  pvpDano,
  pvpLimite,
  xpPenalty,
  ficha,
} from '../../regras.js';
import { petPecaNova } from '../../../client/src/compartilhado/oficina-regras.js';
import { somaConta } from '../../comum/conta.js';
import { dgEditada, eventoDe } from '../../persistencia/mundo-db.js';
import { MINA, lugar, matador } from '../../servicos/conferencia/ritmo.js';
import { vGema, vItem, vMat } from '../../servicos/conferencia/valor.js';
import { DGN, andarMax, proprio, srvDe } from '../../servicos/progresso.js';
import { sela, selaPet } from '../../servicos/selo.js';

const SOLTOS = new Set(['fora', 'estrada']), // monstros do mundo aberto: não há dungeon aberta
  LOTE = 40,
  FICHA_MS = 45e3,
  CASA_XP = [0, 4, 7, 10, 14, 20]; // bônus máximo da casa em cada nível (HOUSE_LV)
const cl = (v, a, b) => (v > a ? (v < b ? v : b) : a), // número estranho cai no mínimo
  um = L => L[Math.floor(Math.random() * L.length)],
  ri = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
/* balde que enche com o tempo: devolve quantos ainda cabem */
function balde(B, k, t, porS, max) {
  const q = B[k] || (B[k] = [max, t]);
  q[0] = Math.min(Math.max(max, porS * 90), q[0] + (Math.max(0, t - q[1]) / 1000) * porS);
  q[1] = t;
  return q;
}

export const mensagensColheita = {
  async mt({ ws, a, m, t, save }) {
    if (!a.name || !a.cid) return;
    const id = m.i | 0,
      q = this.colheDe(a, t);
    /* o pacote já chegou antes e só a resposta se perdeu: manda a mesma resposta */
    if (id && id === q.id && !(q.r && q.r.fraco && m.v)) {
      if (q.r) this.send(ws, q.r);
      return;
    }
    q.id = id;
    q.r = null;
    const r = await this.colheFaz(a, m, t, q);
    /* enquanto esperava o banco, um baú ou um minério pode ter entrado na conta */
    const ja = (ws.deserializeAttachment() || {}).cl;
    a.cl = somaConta(ja || (a.cl && a.cl[0] === r.ep[0] ? a.cl : null), [r.vx, r.vw, r.vp, r.vf, r.vt, r.vk], r.ep[0]);
    save();
    /* v187: a conta vai para o disco de tempos em tempos. Quando o jogo era atualizado, a conexão caía sem aviso e o que veio depois do último
       salvamento sumia da conta: a pessoa perdia a experiência e os itens desses segundos */
    if (r.vx + r.vw > 0 && t - (q.gt || 0) > 6000) {
      q.gt = t;
      await this.ctx.storage.put(`cl${a.uid}:${a.cid}`, { cl: a.cl, t });
    }
    q.r = { t: 'mtr', i: id, ...r.d };
    this.send(ws, q.r);
  },
};

export const Colheita = {
  /* conta desta pessoa na memória. Os baldes (B) são da conta, e não da conexão nem do personagem: cair e voltar, ou trocar de herói,
     enchia tudo de novo, e cada volta valia quarenta monstros e quatro chefes de graça */
  colheDe(a, t) {
    const C = (this.colh = this.colh || new Map());
    let q = C.get(a.uid);
    if (!q || q.cid !== a.cid) {
      q = { cid: a.cid, B: q ? q.B : {}, t: 0, id: 0, r: null };
      C.delete(a.uid);
      C.set(a.uid, q);
      if (C.size > 400) for (const [k, v] of C) if (t - (v.u || 0) > 3600e3) C.delete(k);
    }
    q.u = t;
    return q;
  },
  /* ficha do personagem salvo: relida de tempos em tempos, para o nível e o equipamento acompanharem */
  async colheFicha(a, q, t) {
    if (q.f && t - q.t < FICHA_MS) return q.f;
    const r = await this.env.DB.prepare('SELECT data, srv, lvl FROM chars WHERE user_id = ? AND id = ? AND deleted = 0')
      .bind(a.uid, a.cid)
      .first();
    if (!r) return null;
    const c = JSON.parse(r.data);
    q.f = ficha(c);
    q.c = {
      prof: c.prof || {},
      pic: Math.max(0, Math.min(5, ((c.tools || {}).picareta || 0) | 0)),
      rod: c.rod | 0,
      mina: Math.max(1, (c.dung || {}).minas_aldor | 0 || 1),
    };
    const ct = (srvDe(r).ct || []).filter(c => c.u > t).length,
      P = c.party && typeof c.party === 'object' ? c.party : {};
    q.ct = ct > 0;
    q.gn = Math.min(ct, Array.isArray(P.members) ? P.members.length : 0);
    q.her = q.gn > 0 && !!P.heroic;
    q.casa = CASA_XP[Math.max(0, Math.min(5, ((c.house || {}).lvl || 0) | 0))];
    q.bf = (Array.isArray(c.buffs) ? c.buffs : []).filter(f => f && f.b && f.until > t).map(f => [+f.until || 0, f.b]);
    q.t = t;
    return q.f;
  },
  async colheFaz(a, m, t, q) {
    const d = { x: 0, g: 0, it: [], gm: [], pt: [], mt: {} },
      nada = { ep: a.cl || [Math.random().toString(36).slice(2, 10)], vx: 0, vw: 0, vp: 0, vf: 0, vt: 0, vk: 0, d };
    const naCidade = /^c:/.test(a.map || ''),
      saiu = Array.isArray(a.rx) && a.rx[0] === m.d && t - a.rx[2] < 8000,
      ONDE = saiu ? a.rx : Array.isArray(a.rn) && !naCidade ? a.rn : null,
      rn = ONDE ? String(ONDE[0]) : '',
      p = SOLTOS.has(m.p) && !rn ? m.p : rn;
    if (!p || !Array.isArray(m.L) || !m.L.length) return nada;
    if (m.v && t - (q.vt || 0) > 3000) {
      q.vt = t;
      q.f = null;
    } // o jogo acabou de salvar o equipamento novo
    const f = await this.colheFicha(a, q, t);
    if (!f) return nada;
    const ed = await dgEditada(this.env),
      ev = await eventoDe(this.env),
      lvl = Math.max(1, a.lvl || 1),
      loc = { id: p, f: SOLTOS.has(p) ? 1 : ONDE[1] },
      ate = a.party ? lvl * 1.1 + 8 : lvl * 1.05 + 3, // até que nível de lugar alcança. Sozinho a folga é só a do nível que ainda não salvou
      torre = p === 'torre',
      mina = MINA(p),
      tab = k => proprio(ed, k) || proprio(DGN, k);
    /* v183: o andar vem do jogo. Vale até onde o nível do personagem alcança (a mesma folga do salvamento): em grupo a força não é
       conferida, e dizer "andar um milhão" rendia experiência e itens de um milhão */
    if (!torre && !mina && tab(p)) {
      loc.f = Math.max(1, Math.min(loc.f | 0, andarMax(p, ate, ed)));
    } else if (p === 'natal') loc.f = Math.min(loc.f, lvl + 50);
    const T = torre ? { q: null, L: lvl, dif: 1, forca: 1 } : lugar(loc, lvl, tab);
    if (!T) return nada;
    /* dungeon mexida pelo ADM tem nível por andar: vale o que o jogo diz, até onde o personagem alcança */
    const livre = !!(proprio(ed, p) && ed[p][2] === true),
      Lm = livre ? cl(m.nv, 1, lvl * 1.1 + 10) : torre || mina ? lvl : T.q ? Math.min(T.L, ate + 2) : T.L; // levado por um amigo a uma dungeon acima do nível dele: ganha como quem é do seu nível
    /* ritmo: quantos monstros destes o herói derruba por segundo */
    /* ajuda de amigo é de quem está na mesma dungeon em grupo ("g:quem abriu:andar") e tem pelo menos metade do nível dos monstros.
       Uma segunda conta parada na praça valia como grupo */
    const sala = v => (/^g:/.test(v || '') ? v.split(':')[1] : ''),
      onde = sala(a.map);
    if (
      a.party &&
      onde &&
      this.all().some(
        ([, b]) =>
          b.uid !== a.uid && b.party === a.party && sala(b.map) === onde && (b.adm || (b.lvl || 1) >= Lm * 0.5),
      )
    )
      q.am = t;
    const amigo = !!a.party && t - (q.am || 0) < 12e3, // na troca de andar um chega antes do outro
      ajuda = amigo ? 2 : q.ct ? 1 : 0,
      k = torre ? 3.2 : matador(f, Lm, T.forca, ajuda),
      /* no mundo aberto os monstros aparecem aos poucos: não há catorze vivos de cada vez como na dungeon */
      solto = SOLTOS.has(p),
      B = balde(q.B, solto ? 'ks' : 'k', t, (solto ? Math.min(1, k) : k) * 1.25, k ? LOTE : 0),
      BC = balde(q.B, solto ? 'cs' : 'c', t, solto ? 0.01 : 0.06, 4),
      BE = balde(q.B, 'e', t, 0.1, 6),
      BS = balde(q.B, 's', t, 0.01, 2),
      BA = balde(q.B, 'a', t, 1 / 600, 2); // chefe fora da conta (a internet caiu no meio da luta): dois, e volta um a cada dez minutos
    /* pela ficha guardada o herói não daria conta deste lugar. Pode ter trocado de equipamento agora há pouco: o jogo salva e pede
       de novo, uma vez só */
    if (!k && !m.v) return { ...nada, d: { fraco: 1 } };
    /* v191: bônus de experiência, ouro e sorte: os do equipamento salvo, das poções em uso, da casa e da guilda. O jogo dizia quanto tinha
       e valia até +115% sem poção nenhuma. Quem bebeu ou trocou de peça agora há pouco ainda não salvou: isso cabe numa reserva de
       cinco minutos, que volta devagar */
    const RB = balde(q.B, 'bf', t, 0.05, 300),
      passou = Math.max(0.5, Math.min(5, (t - (q.bt || t)) / 1000)),
      pocao = k => q.bf.reduce((s, [u, b]) => s + (u > t ? +b[k] || 0 : 0), 0),
      gui = a.g ? 1 : 0,
      teto = {
        x: (f.xp || 0) + pocao('xp') + q.casa + gui * 25 + 8,
        g: (f.ouro || 0) + pocao('gold') + q.casa + gui * 30 + 8,
        mf: (f.mf || 0) + pocao('mf') + gui * 25 + 8,
      },
      alem = m.bx > teto.x || m.bg > teto.g || m.bm > teto.mf || (!q.her && m.L.some(z => Array.isArray(z) && z[5])),
      solta = alem && RB[0] >= passou;
    q.bt = t;
    if (solta) RB[0] -= passou;
    const mult = {
        x: cl(m.bx, 0, solta ? (f.xp || 0) + 115 : teto.x),
        g: cl(m.bg, 0, solta ? (f.ouro || 0) + 100 : teto.g),
        mf: cl(m.bm, 0, solta ? (f.mf || 0) + 150 : teto.mf),
      },
      heroi = q.her || solta;
    /* acabou a reserva e continua dizendo que tem muito mais: não é poção que ainda não salvou */
    if (alem && !solta && (m.bx > teto.x + 25 || m.bg > teto.g + 25 || m.bm > teto.mf + 60))
      this.prova(
        a,
        'bonus',
        `disse ter +${Math.round(m.bx)}% de experiência, e o personagem tem +${Math.round(teto.x)}%`,
      );
    if (this.env.TESTE && alem)
      console.log('BONUS', p, m.bx, m.bg, m.bm, JSON.stringify(teto), 'reserva', RB[0].toFixed(0));
    const pm = cl(m.pm, 0.3, a.party ? 0.65 : q.gn ? (1 + 0.3 * q.gn) / (1 + q.gn) + 0.001 : 1),
      evx = ev.xp || 1,
      evg = ev.gold || 1,
      evd = ev.drop || 1,
      itens = !!T.q && !!proprio(DG_NV, p);
    let vw = 0;
    const da = (r, set, nv) => {
      const it = genItem(Math.max(1, Math.floor(nv)), a.cls, { r, set });
      d.it.push(it);
      vw += Math.max(vItem(it), itemValue(it));
    };
    const gema = n => {
      const g = um(GEMS).id + '_' + n;
      d.gm.push(g);
      vw += vGema(n, lvl) * 1.01;
    };
    const mat = (key, n) => {
      d.mt[key] = (d.mt[key] || 0) + n;
      vw += vMat(key, lvl) * n;
    };
    const cred = { mob: 0, chefe: 0 };
    for (const z of m.L.slice(0, LOTE)) {
      if (!Array.isArray(z) || B[0] < 1) break;
      B[0]--;
      const M = proprio(MONSTERS, String(z[0]));
      let chefe = !!z[1] && BC[0] >= 1;
      if (
        chefe &&
        !this.chefeVale(a, q, t, {
          p,
          itens,
          livre,
          alto: andarMax(p, ate, ed),
          f,
          Lm,
          M,
          k: String(z[0]),
          forca: T.forca,
          amigo,
        })
      ) {
        if (BA[0] >= 1) BA[0]--;
        else chefe = false;
      }
      /* elite: só os que o servidor sorteou (sorteios.js) */
      const elite = !chefe && z[2] === 1 && BE[0] >= 1 && (a.tek > 0 || BA[0] >= 1),
        guardiao = z[2] === 2 && BS[0] >= 1;
      if (elite) a.tek > 0 ? a.tek-- : BA[0]--;
      cred.mob++;
      if (chefe) {
        cred.chefe++;
        q.ck = 0;
        q.cu = t;
      } else q.ck = (q.ck || 0) + 1;
      if (chefe) BC[0]--;
      if (elite) BE[0]--;
      if (guardiao) BS[0]--;
      /* quanto este monstro pode valer, e o que o jogo diz que ele vale: fica o menor */
      const s = monStats(
          M ? String(z[0]) : 'lobo',
          Lm,
          chefe,
          M ? null : { hp: 1, atk: 1, def: 1, gold: 1.6, xp: 1.6 },
          1,
        ),
        base = torre ? POUCO : mina ? 1.2 : T.dif,
        folga = M ? 1.02 : 1.75, // monstro criado pelo ADM: o servidor não sabe o valor exato
        hero = z[5] && heroi ? [1.3, 1.25] : [1, 1],
        X =
          s.xp *
          base *
          (T.q || livre ? DG_XP : 1) *
          (guardiao ? 6 : 1) *
          hero[0] *
          (p === 'guilda' ? 2.5 : 1) *
          folga *
          (livre ? 2 : 1),
        G =
          s.gold *
          base *
          OURO_DG *
          (elite ? 4 : 1) *
          (guardiao ? 6 : 1) *
          (p === 'estrada' ? 3 : 1) *
          hero[1] *
          folga *
          (livre ? 2 : 1),
        x = cl(z[3], 0, X) * (1 + mult.x / 100) * evx * xpPenalty(torre || mina ? lvl : Lm, lvl) * pm,
        g = cl(z[4], 0, G) * (1 + mult.g / 100) * evg;
      d.x += x;
      d.g += g;
      if (torre || p === 'guilda') continue;
      /* saque: as mesmas chances de sempre */
      const sorte = Math.min(
        1,
        0.055 * (1 + (mult.mf + (z[5] && heroi ? cl(z[5], 0, q.gn ? 60 * q.gn : 180) : 0)) / 200) * evd,
      );
      if (itens) {
        const dg = dgPorNivel(lvl),
          de = proprio(DG_NV, p) && DG_NV[p][0] <= DG_NV[dg][0] ? p : dg;
        if (chefe || Math.random() < sorte) da(dgSorteia(de, chefe), false, Lm);
        if (chefe) {
          da(dgSorteia(de, true), Math.random() < 0.35, Lm);
          if (Math.random() < 0.5 * evd) da(dgSorteia(de, true), false, Lm);
        }
      }
      if (chefe && !z[6]) {
        gema(ri(1, 2));
        if (Math.random() < 0.4 * evd) d.pt.push(petPecaNova(Lm > 500 ? 2 : 1));
        if (loc.id === 'caca') {
          gema(2);
          gema(2);
        }
      } else if (!SOLTOS.has(p) && !chefe && Math.random() < 0.004 * evd) d.pt.push(petPecaNova(0));
      if (p === 'natal' && Math.random() < 0.12) mat('presente', 1);
      if (loc.id === 'caca' && !chefe && Math.random() < 0.02 + 0.01 * cl(ONDE[1], 1, 10)) mat('pedaco_chave', 1);
    }
    for (const it of d.it) await sela(this.env, a.uid, a.cid, it, 1, 1);
    for (const e of d.pt) {
      await selaPet(this.env, a.uid, a.cid, e);
      vw += petVenda(e);
    }
    if (cred.mob) this.tpPago(a, 'mob', cred.mob);
    if (cred.chefe) this.tpPago(a, 'chefe', cred.chefe);
    if (d.mt.presente) await this.livroGuarda(a, d.mt.presente);
    /* vp = o peso das peças de pet que caíram: a conferência aceita a fusão delas (pet-pecas.js) */
    return {
      ep: nada.ep,
      vx: d.x,
      vw: vw + d.g,
      vp: d.pt.reduce((s, e) => s + 3 ** e.r, 0),
      vf: d.it.reduce((s, i) => s + 2 ** i.r, 0),
      vt: torre ? cred.mob : 0,
      vk: cred.mob,
      d,
    };
  },
  /* este chefe pode ter caído agora? O servidor sabe em que andar a pessoa está, quando chegou, quantos monstros caíram desde o último
     chefe e quanta vida ele tem. Só há chefe de 10 em 10 andares: quem chega encontra um, e quem fica espera outra leva de monstros */
  chefeVale(a, q, t, o) {
    const leva = q.ck || 0;
    if (o.p === 'portal') return leva >= 20;
    if (!o.itens || o.livre) return true;
    const no = h => !!h && h.d === o.p && h.f % 10 === 0,
      A = a.rh && a.rh.a,
      H = no(a.rh) ? a.rh : no(A) && t - A.s < 15e3 ? A : null;
    if (!H || (!o.amigo && H.f > o.alto)) return false; // andar que o nível dele não abre
    /* sair e entrar de novo no andar de um chefe que acabou de cair não traz ele de volta (chefeRecente, no jogo) */
    const k = H.d + ':' + H.f,
      C = q.cf || (q.cf = {}),
      novo = H.t > (q.cu || 0) && (H.v || t - (C[k] || 0) > 180e3);
    if (!novo && leva < 40) return false;
    /* tempo mínimo de luta: a vida do chefe pelo dano que a ficha dele dá, com folga para habilidades, pets e amigos */
    const S = o.f.S,
      X = S.X || {},
      n = v => +v || 0,
      id = S.spec.id,
      lim = pvpLimite(S, id),
      /* a mesma conta do limite dos duelos, sem o equilíbrio deles e com os bônus da roda */
      m =
        ((1 + (n(X.all) + n(X.atk) + n(X.sk) + Math.max(n(X.aoe), n(X.dot), n(X.summ)) + n(X.cd)) / 100) /
          pvpDano(id, S.real)) *
        1.15 *
        (o.amigo || q.ct ? 5 : 1),
      hp = monStats(
        o.M ? o.k : 'lobo',
        o.Lm,
        true,
        o.M ? null : { hp: 1, atk: 1, def: 1, gold: 1, xp: 1 },
        o.forca,
      ).mhp,
      min = Math.max(2.5, Math.min(60, (hp - lim.reserva * m) / Math.max(1, lim.ritmo * m) - 2)),
      foi = (t - Math.max(H.t, q.cu || 0)) / 1000;
    if (this.env.TESTE) console.log('CHEFE', o.p, id, 'luta', foi.toFixed(1), 'min', min.toFixed(1));
    if (foi < min) return false;
    C[k] = t;
    return true;
  },
  /* o que esta pessoa já recebeu, para a conferência do salvamento */
  async colheConta(uid, cid) {
    const x = this.all().find(([, b]) => b.uid === uid);
    if (x && x[1].cid === cid && x[1].cl) return x[1].cl;
    const g = await this.ctx.storage.get(`cl${uid}:${cid}`);
    return g ? g.cl : null;
  },
};
