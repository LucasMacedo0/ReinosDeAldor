/* Sorteios (v127): o que antes o jogo de cada um sorteava agora sai daqui, com as mesmas chances.
   · raridade do item que caiu (tabela DG_DROP: chance do degrau de cima, dobrada no chefe)
   · monstro de elite (3% de cada monstro que nasce)
   · totem do andar (60% dos andares comuns)
   O jogo avisa em pacotes (não uma mensagem por monstro). Cada lendário sorteado é anotado no personagem
   (chars.srv.dr4): é esse número que dá crédito para o item passar na conferência do salvamento. */
import { DG_DROP, dgPorNivel, dgSorteia, genItem } from '../../regras.js';
import { sela } from '../../servicos/selo.js';

/* v183: os itens dos monstros saem da colheita (colheita.js). Por aqui só passam os do baú da sala secreta, um ou dois de cada vez:
   com a conta antiga dava para pedir item de graça sem parar, e sem crédito ele ainda vinha, na raridade de baixo */
const ROLO_S = 0.02, // sorteios de item por segundo, em média
  ROLO_MAX = 8, // folga para vários baús seguidos
  ELITE = 0.03,
  TOTEM = 0.6,
  ORDEM = Object.keys(DG_DROP),
  SEM_ITEM = /^(guilda|portal|caca|fora|estrada|torre|arena|casa|dentro|minas_|mina[^s])/;

export const mensagensSorteios = {
  /* m.L = [[dungeon, chefe?], ...] itens que caíram · m.s = monstros que nasceram desde o último pacote */
  async kl({ ws, a, m, t, save }) {
    if (!a.name || !a.cid) return;
    /* v144: equipamento só cai nas dungeons. Lugar informado pelo jogo em "pos"; expedição, covil, portal e o resto não sorteiam */
    /* quem está na cidade não está na dungeon: dizer as duas coisas juntas dava sorteio parado na praça */
    const onde = Array.isArray(a.rn) && !/^c:/.test(a.map || '') ? String(a.rn[0]) : '';
    const L = Array.isArray(m.L) && onde && !SEM_ITEM.test(onde) ? m.L.slice(0, 24) : [],
      B1 = this.colheDe(a, t).B, // o crédito é da conta: cair e voltar não enche
      c = (B1.kr = B1.kr || [ROLO_MAX, t]),
      teto = ORDEM.indexOf(dgPorNivel(a.lvl || 1)),
      R = [];
    c[0] = Math.min(ROLO_MAX, c[0] + (Math.max(0, t - c[1]) / 1000) * ROLO_S);
    c[1] = t;
    const B = Array.isArray(a.kb) ? a.kb : [10, t];
    B[0] = Math.min(10, B[0] + (Math.max(0, t - B[1]) / 1000) * 0.2);
    B[1] = t;
    a.kb = B;
    let l4 = 0;
    /* v180: o item sai pronto e assinado daqui. q = [dungeon, chefe?, nível do monstro, pode ser de conjunto?] */
    const faz = (r, q) =>
      sela(
        this.env,
        a.uid,
        a.cid,
        genItem(Math.max(1, Math.min(Math.floor(+(q && q[2])) || 1, (a.lvl || 1) * 1.6 + 5)), a.cls, {
          r,
          set: !!(q && q[3]) && Math.random() < 0.35,
        }),
        1,
      );
    for (const q of L) {
      /* a dungeon pedida não pode ser melhor que a do nível do personagem (o nível vem do banco) */
      const i = ORDEM.indexOf(String((q && q[0]) || '')),
        dg = ORDEM[Math.max(0, Math.min(i < 0 ? teto : i, teto))];
      if (c[0] < 1) {
        R.push(null); // o jogo pula quem veio vazio
        continue;
      }
      c[0]--;
      /* chefe tem o dobro da chance do degrau de cima. Só aparece de 10 em 10 andares: dizer que todo item veio de um não vale */
      const chefe = !!(q && q[1]) && B[0] >= 1;
      if (chefe) B[0]--;
      const r = dgSorteia(dg, chefe);
      if (r >= 4) l4++;
      R.push(await faz(r, q));
    }
    /* monstros que nasceram: só em dungeon, até 5 por segundo. Pedir 40 a cada mensagem enchia o andar de elites */
    const N = Array.isArray(a.ks) ? a.ks : [60, t];
    N[0] = Math.min(60, N[0] + (Math.max(0, t - N[1]) / 1000) * 4.5);
    N[1] = t;
    a.ks = N;
    const s = onde && !/^(arena|casa|dentro)/.test(onde) ? Math.max(0, Math.min(40, m.s | 0, Math.floor(N[0]))) : 0;
    N[0] -= s;
    let el = 0;
    for (let i = 0; i < s; i++) if (Math.random() < ELITE) el++;
    /* crédito para a missão de elite da temporada (tel) e para o prêmio dele (tek). O elite do grupo vale para todos que estão lá */
    if (el) {
      const da = q => {
          q.tel = Math.min(12, (q.tel || 0) + el);
          q.tek = Math.min(12, (q.tek || 0) + el);
        },
        sala = /^g:/.test(a.map || '') ? a.map.split(':')[1] : '';
      da(a);
      if (sala && a.party)
        for (const [w, b] of this.all())
          if (b.uid !== a.uid && b.party === a.party && String(b.map).split(':')[1] === sala) {
            da(b);
            w.serializeAttachment(b);
          }
    }
    save();
    if (l4)
      try {
        await this.env.DB.prepare(
          "UPDATE chars SET srv = json_set(COALESCE(srv, '{}'), '$.dr4', COALESCE(json_extract(srv, '$.dr4'), 0) + ?) WHERE user_id = ? AND id = ? AND deleted = 0",
        )
          .bind(l4, a.uid, a.cid)
          .run();
      } catch (e) {
        this.falha('sorteio: lendário sem anotar', e);
      }
    this.send(ws, { t: 'kr', n: m.n | 0, L: R, el });
  },
  /* andar novo de uma dungeon comum: tem totem? qual? */
  an({ ws, a, m, t, save }) {
    if (!a.name || t - (a.ant || 0) < 1500) return;
    a.ant = t;
    const d = String(m.d || '').slice(0, 24),
      f = m.f | 0,
      k = d + ':' + f,
      /* o mesmo andar dá a mesma resposta por 3 minutos: sair e entrar até o totem aparecer não adianta */
      L = (Array.isArray(a.anx) ? a.anx : []).filter(q => t - q[2] < 180e3),
      ja = L.find(q => q[0] === k),
      tt = ja ? ja[1] : Math.random() < TOTEM ? (Math.random() < 0.5 ? 'totem_f' : 'totem_v') : '';
    if (!ja) L.push([k, tt, t]);
    a.anx = L.slice(-5);
    save();
    this.send(ws, { t: 'anr', d, f, tt });
  },
};
