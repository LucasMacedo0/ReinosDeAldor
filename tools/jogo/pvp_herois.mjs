/* Personagens de teste para o PvP: equipamento feito por genItem, roda e pet como o jogo salva. */

/* sorteio que se repete: o mesmo número dá o mesmo set para qualquer classe */
export function comSemente(n, f) {
  const r0 = Math.random;
  let s = (n * 2654435761) >>> 0 || 1;
  Math.random = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  try {
    return f();
  } finally {
    Math.random = r0;
  }
}

/* em que cada especialização se apoia: área, dano contínuo, criaturas */
const APOIO = {
  gladiador: 'aoe',
  tempestade: 'aoe',
  elemental: 'aoe',
  praga: 'dot',
  armas: 'dot',
  draconico: 'dot',
  natureza: 'dot',
  ossos: 'summ',
  espectral: 'summ',
  fogo: 'dot',
  vinganca: 'refl',
};
const BONS = { atk: 1, sk: 1.2, hp: 1, def: 0.8, crit: 0.8, critDmg: 0.8, cdr: 0.8, aspd: 0.5, ls: 0.4 };

export function roda(api, spec, lvl, tipo) {
  const w = {},
    n = api.wheelPoints(lvl);
  if (tipo === 'vazia' || n <= 0) return w;
  if (tipo === 'igual') {
    const c = { spec, lvl, wheel: w };
    api.rodaIgual(c);
    return w;
  }
  const nos = api.wheelFor(spec);
  let L;
  if (tipo === 'boa') L = nos.map(q => [q.id, (BONS[q.stat] || 0) + (APOIO[spec] === q.stat ? 1 : 0), q.max]);
  else if (tipo === 'ruim')
    L = nos.map(q => [
      q.id,
      ['gold', 'xp', 'mf'].includes(q.stat) ? 1 : ['mspd', 'mpr'].includes(q.stat) ? 0.3 : 0,
      q.max,
    ]); // quase tudo em ouro, experiência e sorte
  else L = nos.map(q => [q.id, q.stat === tipo ? 1 : 0, q.max]); // um atributo só
  /* dois nós do mesmo atributo dividem o peso */
  const quantos = {};
  nos.forEach(q => (quantos[q.stat] = (quantos[q.stat] || 0) + 1));
  L.forEach((q, i) => (q[1] /= quantos[nos[i].stat]));
  const T = L.reduce((a, q) => a + q[1], 0);
  if (!T) return w;
  let usado = 0;
  for (const [id, p, max] of L) {
    const v = Math.min(max, Math.floor((n * p) / T));
    if (v > 0) {
      w[id] = v;
      usado += v;
    }
  }
  /* os pontos que sobraram do arredondamento vão um a um para quem ficou mais longe da sua parte */
  for (const [id, p, max] of L.filter(q => q[1] > 0).sort((a, b) => (((n * b[1]) / T) % 1) - (((n * a[1]) / T) % 1)))
    if (usado < n && (w[id] || 0) < max) {
      w[id] = (w[id] || 0) + 1;
      usado++;
    }
  for (const [id, p, max] of L)
    if (p > 0 && usado < n) {
      const v = Math.min(n - usado, max - (w[id] || 0));
      if (v > 0) {
        w[id] = (w[id] || 0) + v;
        usado += v;
      }
    }
  return w;
}

/* extras escolhidos */
const GRUPOS = {
  bons: ['atk', 'hp', 'sk', 'critDmg', 'crit', 'def', 'cdr'],
  ataque: ['atk', 'sk', 'critDmg', 'crit'],
  defesa: ['hp', 'def', 'cdr', 'atk'],
};

/* o: { r: raridade, ref, il: nível dos itens, af: atributo dos extras ('azar', um grupo ou um só), gema, nivelGema, set, roda, pet, petLvl, lado, petEq, semente } */
export function heroi(api, cls, spec, lvl, o = {}) {
  const r = o.r ?? 4,
    il = o.il || lvl,
    eq = {};
  comSemente(o.semente || 1, () => {
    if (!o.semSet)
      for (const s of ['arma', 'elmo', 'peito', 'calcas', 'botas', 'anel', 'amuleto']) {
        const it = api.genItem(il, cls, {
          slot: s,
          r,
          ...(o.set && (o.pecas || 7) > Object.keys(eq).length ? { set: o.set } : {}),
        });
        it.ref = o.ref ?? [0, 2, 4, 6, 8, 10][r];
        if (o.af && o.af !== 'azar') {
          const todos = GRUPOS[o.af] || [o.af],
            esc = 1 + Math.log10(il + 1) * 0.35;
          const ini = Math.floor(Math.random() * todos.length),
            stats = GRUPOS[o.af] ? it.aff.map((_, i) => todos[(ini + i) % todos.length]) : it.aff.map(() => o.af);
          it.aff = it.aff.map((a, i) => {
            const st = stats[i] === 'ls' && s !== 'arma' ? 'hp' : stats[i],
              A = api.AFFIXES.find(q => q.stat === st);
            return { stat: st, v: +(A.v * (r + 1) * esc * (0.7 + Math.random() * 0.6)).toFixed(2), n: A.n };
          });
        }
        const G = o.gema || 'mista',
          t = o.nivelGema ?? [0, 0, 2, 3, 4, 5][r];
        it.sock = it.sock.map((_, i) =>
          t > 0 ? (G === 'mista' ? ['rubi', 'esmeralda', 'safira', 'topazio'][(i + s.length) % 4] : G) + '_' + t : null,
        );
        eq[s] = it;
      }
  });
  const pets = { owned: {}, active: null };
  if (o.pet) {
    const pe =
      o.petEq == null
        ? {}
        : {
            eq: Object.fromEntries(
              ['arma', 'armadura', 'amuleto'].map(k => [k, { u: k, s: k, r: o.petEq, ref: o.petRef ?? 5 }]),
            ),
          };
    pets.owned[o.pet] = { lvl: o.petLvl || 50, ...(o.lado ? { lado: o.lado } : {}), ...pe };
    pets.active = o.pet;
  }
  return {
    id: 'sim',
    name: spec,
    cls,
    spec,
    lvl,
    xp: 0,
    gold: 0,
    eq,
    wheel: roda(api, spec, lvl, o.roda || 'boa'),
    pets,
    buffs: [],
    set: { seguir: true, autoAtk: true, combo: false },
    look: {},
    cosm: { on: {} },
    inv: [],
    mats: {},
    kills: 0,
    ph: 0,
    pm: 0,
    dung: {},
    quests: {},
  };
}

/* jogadores de referência usados nos testes entre níveis */
export const PERFIL = {
  bom: { r: 5, ref: 12, af: 'bons', roda: 'boa', set: null, pet: 'dragao', petLvl: 1000, lado: 'som', petEq: 4 },
  medio: { r: 4, ref: 6, af: 'azar', roda: 'igual', pet: 'urso', petLvl: 200 },
  ruim: { r: 1, ref: 0, af: 'azar', roda: 'ruim' },
};
