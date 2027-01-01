/* OFÍCIOS (v181): mineração, coleta, horta, pesca e baús. O jogo pede quando termina o golpe; o servidor vê se já deu tempo,
   sorteia e soma na mesma conta dos monstros (a.cl). As contas estão em compartilhado/oficios-regras.js. */
import * as R from '../../regras.js';
import { OFICIO } from '../../../client/src/compartilhado/oficios-regras.js';
import { diaTxt } from '../../../client/src/compartilhado/dias.js';
import { petPecaNova } from '../../../client/src/compartilhado/oficina-regras.js';
import { freio } from '../../servicos/limites.js';
import { vGema, vMat } from '../../servicos/conferencia/valor.js';
import { selaPet } from '../../servicos/selo.js';

/* quantos de cada um cabem em quanto tempo */
const LIM = {
  col: [70, 30e3],
  vei: [70, 30e3], // o ritmo de verdade está em golpe()
  hor: [24, 60e3],
  isca: [12, 60e3],
  pes: [12, 60e3],
  por: [30, 60e3],
  bau: [12, 600e3],
  acamp: [4, 1200e3], // um em cada cidade a cada 20 minutos
  sec: [4, 600e3],
  arr: [40, 60e3],
  gem: [60, 600e3],
};

/* v184: quantos por dia cada personagem consegue de verdade. Fica guardado no mundo: desligar o servidor não zera */
const POR_DIA = {
    por: 34,
    bau: 30,
    grande: 5,
    g2: 30,
    g3: 4,
    acamp: 150,
    sec: 100,
    g1: 120,
    kl: 200,
    rec: 30,
    pd: 20, // peça de pet que caiu com a internet fora: chega depois, pela fila
    neve: 150,
    trovao: 150,
    heroi: 80,
  },
  /* dos monstros especiais só o vampiro da noite vem em bando. O portal abre a cada meia hora */
  ARR = { neve: [8, 600e3], trovao: [8, 600e3], heroi: [6, 600e3], portal: [2, 1800e3] };

/* cada golpe leva o tempo da ferramenta e da profissão (startGather, no jogo), com 30% de folga e dez guardados para a internet que falha */
function golpe(q, c, k, t) {
  const l = Math.max(1, ((c.prof || {})[k] || {}).l || 1),
    dur = R.GATHER[k].time * Math.max(0.4, 1 - (l - 1) * 0.01) * (k === 'min' ? 1 - c.pic * 0.12 : 1),
    B = q.B,
    g = B.of || (B.of = [10, t]);
  g[0] = Math.min(10, g[0] + ((t - g[1]) / dur) * 1.3);
  g[1] = t;
  if (g[0] < 1) return false;
  g[0]--;
  return true;
}

/* três hortas cheias guardadas, e daí em diante o que dá tempo de crescer, com folga */
function canteiro(B, s, t) {
  const min = Object.hasOwn(R.SEMENTES_MIN, s) ? R.SEMENTES_MIN[s] : 0;
  if (!min) return false;
  const H = B.hor || (B.hor = {}),
    g = H[s] || (H[s] = [24, t]);
  g[0] = Math.min(24, g[0] + ((t - g[1]) / (min * 60e3)) * 8 * 2.5);
  g[1] = t;
  if (g[0] < 1) return false;
  g[0]--;
  return true;
}

export const Oficios = {
  /* mais um deste hoje? false = já passou do que dá para fazer num dia */
  async oficioDia(a, q) {
    const k = `od${a.uid}:${a.cid}`,
      L = await this.ctx.storage.get(k),
      d = diaTxt(Date.now()),
      D = L && L.d === d ? L : { d };
    if ((D[q] || 0) >= POR_DIA[q]) return false;
    D[q] = (D[q] || 0) + 1;
    await this.ctx.storage.put(k, D);
    return true;
  },
  async oficioFaz(a, m) {
    const k = m.of1;
    if (!Object.hasOwn(LIM, k)) return { e: 'erro' };
    if (k === 'isca') {
      /* a cidade e a noite são as do servidor: peixe raro de outro mar mordia em qualquer poça */
      const h = this.horaJogo(Date.now());
      m = {
        ...m,
        cid: /^c:/.test(a.map || '') ? a.map.slice(2).split(':')[0] : '',
        noite: m.noite && (h >= 18 || h < 7) ? 1 : 0,
      };
    }
    if (freio('of' + k + a.uid, LIM[k][0], LIM[k][1])) return { e: 'calma' };
    if (k === 'sec' && !(Array.isArray(a.rn) && !/^c:/.test(a.map || ''))) return { e: 'item' };
    if (k === 'vei' && !(Array.isArray(a.rn) && /^mina/.test(String(a.rn[0])))) return { e: 'item' };
    const t = Date.now(),
      q = this.colheDe(a, t);
    /* v194: a mesma horta não se colhe sem parar: são 8 canteiros, e cada semente tem o seu tempo */
    if (k === 'hor' && !canteiro(q.B, m.s, t)) return { e: 'item' };
    if (!(await this.colheFicha(a, q, t))) return { e: 'salva' };
    const c = { ...q.c, lvl: Math.max(1, a.lvl || 1) };
    if ((k === 'col' || k === 'vei') && !golpe(q, c, k === 'vei' || m.of === 'min' ? 'min' : 'erva', t))
      return { e: 'item' };
    let e = null;
    if (k === 'pes') {
      e = q.isca;
      q.isca = null;
      if (!e || t - e.t < 2500 || t - e.t > 180e3) return { e: 'item' };
    }
    /* camada da mina: até a que está salva, e mais as que dá tempo de descer desde então */
    if (k === 'vei') m = { ...m, andar: Math.min(m.andar | 0, a.rn[1], c.mina + 2 + Math.floor((t - q.t) / 15e3)) };
    /* a conta do dia vem por último: pedido recusado antes daqui não gasta nada */
    if (k === 'arr' && Object.hasOwn(ARR, m.q) && freio('or' + m.q + a.uid, ...ARR[m.q])) return { e: 'item' };
    if (k === 'arr' && Object.hasOwn(POR_DIA, m.q) && m.q !== 'portal' && !(await this.oficioDia(a, m.q)))
      return { e: 'item' };
    if (k === 'gem') {
      /* gema grande além da conta do dia vem pequena */
      let g = Math.max(1, Math.min(3, m.q | 0));
      if (g > 1 && !(await this.oficioDia(a, 'g' + g))) g = 1;
      if (g === 1 && !(await this.oficioDia(a, 'g1'))) return { e: 'item' };
      m = { ...m, q: g };
    } else {
      const dia = k === 'bau' && m.grande ? 'grande' : k;
      if (Object.hasOwn(POR_DIA, dia) && !(await this.oficioDia(a, dia))) return { e: 'item' };
    }
    const d = OFICIO[k](R, c, m, e);
    if (!d) return { e: 'item' };
    /* temporada: conta o que foi pago aqui, e não o que o jogo diz */
    if (k === 'vei' || (k === 'col' && m.of === 'min')) this.tpPago(a, 'minerio');
    else if (k === 'hor') this.tpPago(a, 'colheita');
    else if (k === 'acamp') this.tpPago(a, 'acampamento');
    else if (k === 'bau') this.tpPago(a, m.grande ? 'gruta' : 'bau');
    else if (k === 'arr' && m.q === 'portal') this.tpPago(a, 'portal');
    else if (k === 'pes') {
      const f = R.FISH.find(q => q.id === d.peixe);
      if (f && !f.lixo && !f.tesouro) {
        this.tpPago(a, 'peixe');
        if (f.r >= 3) this.tpPago(a, 'peixeraro');
      }
    }
    if (k === 'isca') {
      q.isca = { peixe: d.peixe, sorte: d.sorte, t };
      return { d };
    }
    let vw = (d.ouro || 0) + ((d.ph || 0) + (d.pm || 0)) * 20;
    for (const id in d.mats) vw += vMat(id, c.lvl) * d.mats[id];
    /* o pescador experiente vende melhor (sellFish, no jogo): a diferença também entra na conta */
    if (k === 'pes' && d.mats[d.peixe]) {
      const f = R.FISH.find(q => q.id === d.peixe),
        l = ((c.prof || {}).pesca || {}).l || 1;
      vw += Math.max(0, ((f.preco * (f.kg[0] + f.kg[1])) / 2) * (1 + (l + 5) * 0.02) - vMat(d.peixe, c.lvl));
    }
    d.gm = d.gemas.map(n => {
      vw += vGema(n, c.lvl) * 1.01;
      return R.GEMS[Math.floor(Math.random() * R.GEMS.length)].id + '_' + n;
    });
    if (d.pet) {
      d.pet = await selaPet(this.env, a.uid, a.cid, petPecaNova(d.pet));
      vw += R.petVenda(d.pet);
    }
    /* a conta fica na conexão: outra mensagem pode ter mudado enquanto esta esperava o banco */
    const x = this.all().find(([, b]) => b.uid === a.uid);
    if (x && x[1].cid === a.cid) {
      const b = x[1];
      const vp = d.pet ? 3 ** d.pet.r : 0;
      b.cl = b.cl
        ? [b.cl[0], b.cl[1], b.cl[2] + vw, (b.cl[3] || 0) + vp]
        : [Math.random().toString(36).slice(2, 10), 0, vw, vp];
      x[0].serializeAttachment(b);
      if (vw > 0 && t - (q.gt || 0) > 6000) {
        q.gt = t; // vai para o disco, como a conta dos monstros (colheita.js)
        await this.ctx.storage.put(`cl${a.uid}:${a.cid}`, { cl: b.cl, t });
      }
    }
    return { d };
  },
};
