/* OFICINA (v180): tudo o que cria ou melhora um equipamento. Quem executa é o servidor (server/duraveis/world/livro.js), que
   assina o resultado; sem servidor (jogo aberto do arquivo), o próprio jogo usa estas mesmas contas.
   R = regras do jogo · c = { lvl, cls, bigorna, altar } · m = pedido. Devolve { it, custo, … } ou { e: 'motivo' } */
const MINERIO = ['cobre', 'ferro', 'prata', 'ouro', 'mitril'],
  int = (v, a, b) => Math.max(a, Math.min(b, Math.floor(+v) || 0)),
  soma = (T, c) => {
    for (const k in c) T[k] = (T[k] || 0) + c[k];
    return T;
  };

/* custo de encantar: na forja 1,2×, no altar da casa menos a cada nível. Cada trava dobra */
export const encCustoDe = (it, desc, travas) => {
  const m = 2 ** travas;
  return {
    gold: Math.round((300 + it.ilvl * 20) * (it.r + 1) * desc) * m,
    fragmento: Math.max(1, Math.round((it.r + 1) * 6 * desc)) * m,
  };
};
export const bigornaCusto = (lvl, r) => ({
  gold: Math.round((200 + lvl * 30) * r ** 2.2),
  [MINERIO[r - 1]]: 10 * r + Math.floor(lvl / 10),
});

export const OFICINA = {
  /* refina até o nível pedido ou até acabar o que a pessoa tem. m.tem = o que ela diz ter: o salvamento cobra de qualquer jeito */
  ref(R, c, m, it) {
    const alvo = int(m.alvo || it.ref + 1, 1, 15),
      uma = !m.alvo,
      T = m.tem || {},
      tem = k => Math.max(0, +T[k] || 0),
      custo = {},
      ref0 = it.ref;
    let n = 0,
      quedas = 0,
      fim = 0;
    it = { ...it };
    while (it.ref < alvo && n < (uma ? 1 : 500)) {
      const q = R.refineCost(it),
        fc = 5 * (it.ref + 1),
        frag = !!m.frag && tem('fragmento') - (custo.fragmento || 0) >= fc;
      if (tem('gold') - (custo.gold || 0) < q.gold || tem(q.ore) - (custo[q.ore] || 0) < q.oreN) break;
      soma(custo, { gold: q.gold, [q.ore]: q.oreN, ...(frag ? { fragmento: fc } : {}) });
      n++;
      fim = 0;
      if (Math.random() * 100 < R.REFINE_CHANCE[it.ref] + (frag ? 15 : 0)) {
        it.ref++;
        fim = 1;
      } else if (it.ref >= 7 && Math.random() < 0.5) {
        it.ref--;
        quedas++;
        fim = -1;
      }
    }
    return n ? { it, custo, vezes: n, quedas, fim, de: ref0 } : { e: 'falta' };
  },
  enc(R, c, m, it) {
    if (!(it.r >= 1)) return { e: 'item' };
    const fica = [...new Set(Array.isArray(m.trava) ? m.trava.map(q => q | 0) : [])].filter(i => it.aff[i]);
    if (fica.length && fica.length > it.aff.length - 1) return { e: 'item' };
    const desc = m.casa ? 1.2 - int(c.altar, 1, 6) * 0.1 : 1.2,
      nw = R.genItem(it.ilvl, it.cls || c.cls, { slot: it.slot, r: it.r }),
      S = new Set(fica.map(i => it.aff[i].stat)),
      L = nw.aff.filter(a => !S.has(a.stat)),
      aff = Array.from({ length: Math.max(R.RARITIES[it.r].aff, fica.length) }, (_, i) =>
        fica.includes(i) ? it.aff[i] : L.shift(),
      ).filter(Boolean);
    return {
      it: { ...it, aff, name: it.set ? it.name : nw.name.replace(nw.aff[0].n, aff[0].n || nw.aff[0].n) },
      custo: encCustoDe(it, desc, fica.length),
    };
  },
  evo(R, c, m, it) {
    const alvo = R.evoDegrau(c.lvl);
    if (it.r !== 5 || alvo <= it.ilvl) return { e: 'nivel' };
    return { it: R.evoItem(it, alvo), custo: R.evoCusto(it.ilvl, alvo) };
  },
  mit(R, c, m, it) {
    if (it.r !== 4) return { e: 'item' };
    const n = R.genItem(Math.max(it.ilvl, c.lvl), it.cls || c.cls, { slot: it.slot, r: 5, set: it.set || null });
    n.ref = it.ref;
    return { it: n, custo: R.miticoCusto(Math.max(it.ilvl, c.lvl, 1)), novo: 1 };
  },
  big(R, c, m) {
    const r = R.rarAte(int(m.r, 1, 4), c.lvl);
    if (r < 1 || r > Math.max(1, c.bigorna || 0)) return { e: 'nivel' };
    return { it: R.genItem(c.lvl, c.cls, { slot: String(m.slot || ''), r }), custo: bigornaCusto(c.lvl, r), novo: 1 };
  },
};
export const PRECISA = { ref: 1, enc: 1, evo: 1, mit: 1 };

/* peça de pet: raridade pelos pesos do jogo, a partir da mínima */
export function petPecaNova(min = 0) {
  const W = [52, 27, 14, 5.6, 1.4, 0],
    t = W.slice(min).reduce((a, b) => a + b, 0);
  let q = Math.random() * t,
    r = min;
  for (; r < 5; r++) {
    q -= W[r];
    if (q <= 0) break;
  }
  return {
    u: Date.now().toString(36) + ((Math.random() * 1e6) | 0).toString(36),
    s: ['arma', 'armadura', 'amuleto'][Math.floor(Math.random() * 3)],
    r,
    ref: 0,
  };
}
