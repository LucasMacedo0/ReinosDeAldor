/* Restaurar uma cópia (v194) sem repetir o que foi gasto na forja e nas lojas. c = a cópia, que muda aqui · at = o personagem de agora ·
   s = as anotações do servidor · bkT = quando a cópia foi feita. Devolve o que ficou devendo em ouro. */
import { RARITIES } from '../regras.js';
import { itensDe } from './conferencia/itens.js';
import { vItem, vMit, vRef } from './conferencia/valor.js';

const val = i => vItem(i) + vRef(i) + vMit(i),
  chave = i => i.uid + '|' + i.slot,
  MOCHILA = 100,
  nasce = r => (RARITIES[r | 0] || { sock: 0 }).sock;

export function juntaForja(c, at, s, bkT) {
  const H = new Map(itensDe(at).map(i => [chave(i), i])),
    filho = new Map(Array.isArray(s.mz) ? s.mz : []),
    usado = new Set();
  let subiu = 0; // quanto as peças da cópia melhoraram de lá para cá
  const /* a versão de agora, com as gemas que estavam na cópia: gema engastada depois ainda está solta na bolsa da cópia */
    troca = i => {
      if (!i || typeof i !== 'object') return i;
      let n = H.get(chave(i));
      if (!n && i.r === 4 && filho.has(chave(i))) n = [...H.values()].find(q => q.uid === filho.get(chave(i)));
      if (!n) return i;
      usado.add(chave(n));
      subiu += Math.max(0, val(n) - val(i));
      const g = Array.isArray(i.sock) ? i.sock : [];
      return {
        ...structuredClone(n),
        sock: Array.from({ length: Math.max(g.length, nasce(n.r)) }, (_, x) => g[x] ?? null),
      };
    };
  for (const k in c.eq || {}) c.eq[k] = troca(c.eq[k]);
  c.inv = (Array.isArray(c.inv) ? c.inv : []).map(troca);
  if (c.house && Array.isArray(c.house.chest)) c.house.chest = c.house.chest.map(troca);
  /* peça boa que a pessoa ganhou depois da cópia fica com ela */
  const nova = [...H.values()]
    .filter(i => !usado.has(chave(i)) && (+i.r >= 3 || +i.ref >= 5))
    .sort((x, y) => y.r - x.r || y.ilvl - x.ilvl);
  const lp = s.lp || {};
  let comprou = 0;
  for (const i of nova) {
    if (c.inv.length >= MOCHILA) break;
    /* comprada na loja: fica se o preço dela ainda está anotado, e ele continua gasto */
    if (String(i.g || '').endsWith('$')) {
      if (!Object.hasOwn(lp, chave(i))) continue;
      comprou += +lp[chave(i)][0] || 0;
    }
    c.inv.push({ ...structuredClone(i), sock: Array(nasce(i.r)).fill(null) });
  }
  /* quanto foi gasto de lá para cá. Cópia de antes da v194 não tem a marca: vale a primeira que existir */
  const b = s.b || {},
    rh = Array.isArray(b.rh) ? b.rh : [],
    m = rh.find(q => q[0] === bkT) || rh.find(q => q[0] > bkT),
    agora = +(b.rg ?? s.rg) || 0;
  /* v195: o que as peças subiram é o mínimo que se gastou nelas, com ou sem a marca */
  const deve = Math.round(comprou + Math.max(subiu, m ? agora - m[1] : 0));
  const paga = Math.min(deve, Math.max(0, Math.floor(+c.gold || 0)));
  c.gold = (+c.gold || 0) - paga;
  return deve - paga;
}
