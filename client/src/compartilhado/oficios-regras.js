/* OFÍCIOS (v181): o que sai de cada golpe de picareta, colheita, peixe e baú. Quem sorteia é o servidor (world/oficios.js); sem
   servidor, o próprio jogo usa estas contas. R = tabelas · c = { lvl, prof, pic, rod } · m = pedido.
   Devolve { ouro, mats: {id: n}, gemas: [nível], pet, ph, pm, … } */
const um = L => L[Math.floor(Math.random() * L.length)],
  ri = (a, b) => Math.floor(a + Math.random() * (b - a + 1)),
  int = (v, a, b) => Math.max(a, Math.min(b, Math.floor(+v) || 0)),
  nivel = (c, k) => Math.max(1, ((c.prof || {})[k] || {}).l || 1),
  RW = [60, 28, 12, 5, 1.6, 0.4];

export const OFICIO = {
  /* planta ou pedra da cidade */
  col(R, c, m) {
    const k = m.of === 'min' ? 'min' : 'erva',
      G = R.GATHER[k],
      l = nivel(c, k),
      n = 1 + Math.floor(l / 15) + (k === 'min' ? Math.floor((c.pic || 0) / 2) : 0),
      mats = {};
    for (const [id, ch, lv] of G.drops) if (l >= lv && Math.random() * 100 < ch) mats[id] = n;
    return { mats, gemas: G.gem && Math.random() * 100 < G.gem ? [l >= 30 ? 2 : 1] : [] };
  },
  /* veio da mina: um golpe */
  vei(R, c, m) {
    const d = int(m.andar, 1, 10),
      L = R.VEIOS[d - 1],
      ore = L.includes(m.ore) ? m.ore : L[0],
      n = 1 + Math.floor(nivel(c, 'min') / 15) + Math.floor((c.pic || 0) / 2) + (Math.random() < d * 0.05 ? 1 : 0);
    return { mats: { [ore]: n }, gemas: Math.random() * 100 < 2 + d ? [d >= 7 ? 3 : d >= 4 ? 2 : 1] : [] };
  },
  hor(R, c, m) {
    const S = Object.hasOwn(R.SEMENTES, m.s) ? R.SEMENTES[m.s] : null;
    if (!S) return null;
    return {
      mats: { [S[0]]: ri(S[1], S[2]) + Math.floor(nivel(c, 'erva') / 20) },
      gemas: [],
      volta: Math.random() < 0.35 ? 1 : 0,
    };
  },
  /* qual peixe mordeu */
  isca(R, c, m) {
    const l = nivel(c, 'pesca'),
      sorte = Math.max(0, Math.min(+m.sorte || 0, (R.RODS[c.rod || 0] || R.RODS[0]).sorte + 60 + (l + 5) * 0.5)),
      L = R.FISH.filter(
        f => (f.onde.includes(m.cid) || f.onde.includes('todas')) && l >= f.lvl && (!f.noite || !!m.noite),
      );
    if (!L.length) return { peixe: R.FISH[0].id, sorte };
    const w = L.map(f =>
      f.lixo ? 6 : f.tesouro ? 1.2 * (1 + sorte / 200) : RW[f.r] * (f.r >= 2 ? 1 + sorte / 100 : 1),
    );
    let t = w.reduce((a, b) => a + b) * Math.random();
    for (let i = 0; i < L.length; i++) if ((t -= w[i]) <= 0) return { peixe: L[i].id, sorte };
    return { peixe: L[0].id, sorte };
  },
  /* pescou: e = o que o servidor guardou quando mordeu */
  pes(R, c, m, e) {
    const f = e && R.FISH.find(q => q.id === e.peixe);
    if (!f) return null;
    const kg = +(
        f.kg[0] +
        (f.kg[1] - f.kg[0]) * Math.min(1, Math.pow(Math.random(), 2.2 - Math.min(1.2, e.sorte / 150)))
      ).toFixed(2),
      d = { kg, peixe: f.id, mats: {}, gemas: [], ouro: 0 };
    if (f.tesouro) {
      d.ouro = Math.floor((500 + c.lvl * 120) * (1 + Math.random()));
      d.gemas = [ri(1, 3)];
    } else if (!f.lixo) d.mats[f.id] = 1;
    return d;
  },
  /* minério do porão */
  por(R, c, m) {
    const n = int(m.andar, 1, 99);
    return {
      mats: {
        [um(
          n > 3
            ? ['mitril', 'adamantita', 'cristal']
            : n > 1
              ? ['prata', 'ouro', 'mitril']
              : ['cobre', 'ferro', 'prata'],
        )]: 2,
      },
      gemas: [],
    };
  },
  /* baú da estrada */
  bau(R, c, m) {
    const g = !!m.grande,
      d = { ouro: Math.round((4 + c.lvl * 1.1) * (g ? 110 : 32)), mats: {}, gemas: [] };
    if (g) {
      d.gemas = [2];
      d.mats.cristal = ri(1, 2);
      return d;
    }
    const q = Math.random();
    if (q < 0.25) d.gemas = [1];
    else if (q < 0.75) d.mats[um(['ferro', 'prata', 'ouro'])] = ri(3, 7);
    else d.ph = d.pm = 3;
    return d;
  },
  /* baú do acampamento */
  acamp(R, c) {
    return {
      ouro: Math.round((4 + c.lvl * 1.1) * R.OURO_DG * 40),
      ph: 5,
      pm: 5,
      mats: { [um(['mitril', 'cristal', 'raiz'])]: 2 + Math.floor(Math.random() * 4) },
      gemas: Math.random() < 0.3 ? [2] : [],
      pet: Math.random() < 0.05 ? 1 : 0,
    };
  },
  /* baú atrás da parede oca */
  sec(R, c, m) {
    const L = Math.max(1, Math.min(+m.nv || 1, c.lvl * 1.1 + 10));
    return {
      ouro: Math.round((4 + L * 1.1) * R.OURO_DG * 30),
      mats: {},
      gemas: [2],
      pet: Math.random() < 0.15 ? 1 : 0,
    };
  },
  /* monstros especiais dos arredores */
  arr(R, c, m) {
    const r = Math.random(),
      um2 = 1 + (Math.random() < 0.3 ? 1 : 0),
      T = {
        noite: () => ({
          mats: r < 0.04 ? { presa_sombria: 1 } : r < 0.18 ? { couro_noturno: 1 } : r < 0.6 ? { po_lunar: 1 } : {},
          gemas: [],
        }),
        neve: () => ({ mats: { coracao_gelo: um2 }, gemas: [2] }),
        trovao: () => ({ mats: { pena_trovao: um2 }, gemas: [2] }),
        heroi: () => ({ mats: { po_lunar: 4 }, gemas: [2] }),
        portal: () => ({ mats: { [r < 0.5 ? 'coracao_gelo' : 'pena_trovao']: 2, presa_sombria: 2 }, gemas: [3] }),
      };
    return Object.hasOwn(T, m.q) ? T[m.q]() : null;
  },
  /* gema avulsa (história, missão, cidade): o servidor escolhe qual */
  gem(R, c, m) {
    return { mats: {}, gemas: [int(m.q, 1, 3)] };
  },
};
