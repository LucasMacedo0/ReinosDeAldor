/* OFÍCIOS (v181): mineração, coleta, horta, pesca e baús. O jogo pede quando termina o golpe; o servidor vê se já deu tempo,
   sorteia e soma na mesma conta dos monstros (a.cl). As contas estão em compartilhado/oficios-regras.js. */
import * as R from '../../regras.js';
import { OFICIO } from '../../../client/src/compartilhado/oficios-regras.js';
import { petPecaNova } from '../../../client/src/compartilhado/oficina-regras.js';
import { freio } from '../../servicos/limites.js';
import { vMat } from '../../servicos/conferencia/valor.js';
import { selaPet } from '../../servicos/selo.js';

/* quantos de cada um cabem em quanto tempo */
const LIM = {
  col: [32, 30e3],
  vei: [32, 30e3],
  hor: [24, 60e3],
  isca: [12, 60e3],
  pes: [12, 60e3],
  por: [30, 60e3],
  bau: [12, 600e3],
  acamp: [6, 600e3],
  sec: [4, 600e3],
  arr: [40, 60e3],
  gem: [60, 600e3],
};

export const Oficios = {
  async oficioFaz(a, m) {
    const k = m.of1;
    if (!Object.hasOwn(LIM, k)) return { e: 'erro' };
    if (freio('of' + k + a.uid, LIM[k][0], LIM[k][1])) return { e: 'calma' };
    if (k === 'sec' && !(Array.isArray(a.rn) && !/^c:/.test(a.map || ''))) return { e: 'item' };
    if (k === 'vei' && !(Array.isArray(a.rn) && /^mina/.test(String(a.rn[0])))) return { e: 'item' };
    const t = Date.now(),
      C = (this.colh = this.colh || new Map());
    let q = C.get(a.uid);
    if (!q || q.cid !== a.cid) C.set(a.uid, (q = { cid: a.cid, B: {}, t: 0, id: 0, r: null }));
    if (!(await this.colheFicha(a, q, t))) return { e: 'salva' };
    const c = { ...q.c, lvl: Math.max(1, a.lvl || 1) };
    let e = null;
    if (k === 'pes') {
      e = q.isca;
      q.isca = null;
      if (!e || t - e.t < 2500 || t - e.t > 180e3) return { e: 'item' };
    }
    const d = OFICIO[k](R, c, k === 'vei' ? { ...m, andar: Math.min(m.andar | 0, a.rn[1]) } : m, e);
    if (!d) return { e: 'item' };
    if (k === 'isca') {
      q.isca = { peixe: d.peixe, sorte: d.sorte, t };
      return { d };
    }
    let vw = (d.ouro || 0) + ((d.ph || 0) + (d.pm || 0)) * 20;
    for (const id in d.mats) vw += vMat(id, c.lvl) * d.mats[id];
    d.gm = d.gemas.map(n => {
      vw += Math.max(400 * 3 ** (n - 1), (400 + c.lvl * 60) * 0.25 * 3 ** (n - 1)) * 1.01;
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
      b.cl = b.cl ? [b.cl[0], b.cl[1], b.cl[2] + vw] : [Math.random().toString(36).slice(2, 10), 0, vw];
      x[0].serializeAttachment(b);
    }
    return { d };
  },
};
