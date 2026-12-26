import './classes/monge-invocador.js'; // ordem de carga
import { RITMO, addB, emptyB, wheelPoints, LENTO } from '../regras/atributos.js';
import { ALLIES, wheelFor } from './classes/base.js';
import { SPEC_SKILLS } from './classes/habilidades.js';
import { SETS, GEM_VALUES, GEMS, AFFIXES, REFINE_BONUS, SLOTS } from './itens.js';
import { petBonus } from '../jogo/pets/equipamento.js';
/* =====================================================================
   PvP (v110): duelo sem limite de dano por golpe ou por segundo.

   Os dois modos usam a mesma conta. Todo herói parte do corpo de um nível
   100 (eqStats, em js/core/stats.js) e a força vem do que ele montou:
   · Poder real: roda, equipamento e pet, sempre medidos contra o que se
     espera do nível dele, e a diferença de nível entre os dois (pvpNv).
   · Balanceado: só a classe e o jeito de dividir a roda.

   Dano = golpe × pvpRed(ataque, defesa) × pvpFuria(tempo) × pvpNv(níveis).
   O servidor usa este mesmo arquivo (src/regras.js, feito por
   ferramentas/gera_regras.mjs). As tabelas por especialização são medidas
   com o jogo de verdade em ferramentas/pvp_sim.mjs.
   ===================================================================== */

/* dano de cada especialização entre jogadores: "dmg" vale nos dois modos e na batalha 5×5;
   "real" multiplica só no poder real, onde equipamento e roda ajudam mais umas do que outras */
const PVP_BAL = {
  dmg: {
    furia: 0.774,
    armas: 0.736,
    gladiador: 1.058,
    fogo: 0.875,
    gelo: 0.861,
    arcano: 1.127,
    precisao: 0.975,
    tempestade: 0.963,
    selvagem: 0.835,
    bastiao: 1.314,
    vinganca: 0.695,
    juramento: 1.35,
    luz: 1.382,
    natureza: 1.328,
    lua: 0.928,
    ossos: 0.956,
    praga: 0.808,
    sangue: 0.926,
    punho: 0.774,
    vento: 0.854,
    harmonia: 1.162,
    elemental: 0.996,
    draconico: 1.041,
    espectral: 0.936,
  },
  real: {
    furia: 0.751,
    armas: 0.781,
    gladiador: 0.761,
    fogo: 0.758,
    gelo: 0.779,
    arcano: 0.744,
    precisao: 0.711,
    tempestade: 0.748,
    selvagem: 0.759,
    bastiao: 0.828,
    vinganca: 0.81,
    juramento: 0.821,
    luz: 0.782,
    natureza: 0.803,
    lua: 0.756,
    ossos: 0.817,
    praga: 0.76,
    sangue: 0.781,
    punho: 0.74,
    vento: 0.769,
    harmonia: 0.809,
    elemental: 0.807,
    draconico: 0.794,
    espectral: 0.781,
  },
};
const pvpDano = (spec, real) => (PVP_BAL.dmg[spec] || 1) * (real ? PVP_BAL.real[spec] || 1 : 1);
/* firmeza de cada especialização: mexe na defesa, na vida (raiz) e no dano refletido */
const PVP_FIRME = {
  furia: 0.723,
  armas: 0.719,
  gladiador: 0.656,
  fogo: 0.836,
  gelo: 0.719,
  arcano: 0.839,
  precisao: 0.788,
  tempestade: 0.787,
  selvagem: 0.67,
  bastiao: 0.361,
  vinganca: 0.597,
  juramento: 0.458,
  luz: 0.749,
  natureza: 0.812,
  lua: 0.724,
  ossos: 0.734,
  praga: 0.856,
  sangue: 0.803,
  punho: 0.662,
  vento: 0.691,
  harmonia: 0.594,
  elemental: 0.752,
  draconico: 0.708,
  espectral: 0.656,
};
const pvpFirme = spec => PVP_FIRME[spec] || 1;
const pvpCorpo = spec => Math.sqrt(pvpFirme(spec));
const pvpRefl = spec => Math.min(1, pvpFirme(spec));

/* acerto fino dos duelos entre duas especializações, em %: linha "a", posição de "b" depois dela na lista.
   "a" bate em "b" com esse tanto a mais e "b" bate em "a" com o mesmo tanto a menos. Só no duelo entre jogadores.
   Serve para nenhum confronto já começar decidido */
const PVP_PAR = {
  furia: [-1, 4, -2, -2, -1, 1, 3, 1, 1, -2, 1, 7, 1, -1, 3, -2, 3, -2, -2, 2, 1, -4, 2],
  armas: [4, -4, -3, -3, -2, 1, 3, 0, -1, 2, 4, -1, -2, 0, -5, -4, -1, 0, 1, -2, -4, -3],
  gladiador: [5, 4, -1, 2, 9, 9, -3, -6, -3, 13, 5, 5, 6, 1, 5, -6, -5, -4, 3, 1, 4],
  fogo: [2, 0, -2, -4, -1, 2, 4, 4, -2, 3, 1, 0, 2, -1, 4, 6, 3, 1, 3, 0],
  gelo: [0, -2, -3, -5, 1, 3, 4, -6, 2, -1, -1, 0, 0, 5, 4, 1, -2, 0, 1],
  arcano: [-2, -1, -3, 1, 1, 5, 1, 3, -2, -4, 2, 0, 3, 2, 0, 0, 0, -2],
  precisao: [1, -3, -1, -3, 3, -2, 4, -1, -5, 0, 3, 5, 2, 1, -1, 1, -2],
  tempestade: [-2, -3, -7, -3, -2, 3, 2, -2, 0, 4, -2, 0, -2, 1, 3, 1],
  selvagem: [-3, -6, -5, -3, 2, 2, -2, 3, 3, -2, -2, -2, 0, 3, 1],
  bastiao: [-2, 0, 10, 0, 0, 5, -3, 1, -3, -2, -2, 2, -6, -1],
  vinganca: [2, 6, 2, -1, 3, -2, 3, 1, -1, -4, 3, -6, -3],
  juramento: [5, 3, -1, 2, -5, 2, -2, -3, 0, 0, -3, 1],
  luz: [-1, 5, 4, 5, 0, 1, -3, -8, 4, 4, 3],
  natureza: [-2, 0, 1, -1, 1, 2, 1, 0, -1, 0],
  lua: [-1, 0, 0, 5, 2, 0, -1, 1, 1],
  ossos: [4, -2, 0, 1, -2, 1, 3, 1],
  praga: [0, 5, 4, 2, -1, -1, -2],
  sangue: [1, -2, 3, -1, 3, 0],
  punho: [1, 2, 0, -4, -4],
  vento: [2, 0, -3, -3],
  harmonia: [0, -5, -1],
  elemental: [2, -2],
  draconico: [-2],
};
const PVP_ESP = Object.keys(PVP_BAL.dmg);
const pvpPar = (a, b) => {
  const i = PVP_ESP.indexOf(a),
    j = PVP_ESP.indexOf(b);
  if (i < 0 || j < 0 || i === j) return 1;
  const v = ((i < j ? PVP_PAR[a] : PVP_PAR[b]) || [])[Math.abs(i - j) - 1] || 0;
  return Math.exp((i < j ? v : -v) / 100);
};

/* vida de todos no PvP: acerta a duração da luta */
const PVP_HP = 41;
/* a mana volta rápido e cada habilidade gasta pouco */
const PVP_MP = { custo: 0.5, volta: 0.07 };
/* depois de 30 s o dano dos dois lados sobe 5% por segundo: nenhuma luta fica infinita */
const pvpFuria = t => 1 + (Math.max(0, t - 30000) / 1000) * 0.05;
/* curas e escudos demoram mais para voltar; a regeneração parada e o roubo de vida parado têm limite (o das habilidades vale inteiro) */
const PVP_CD_CURA = 6,
  PVP_REGEN = 0.5,
  PVP_LS = 8;
const lsPvp = S => Math.min(PVP_LS, S.B.ls - S.TB.ls) + S.TB.ls;
/* poções do duelo: poucas, para a hora de usar contar */
const PVP_POT = { n: 5, h: 25, m: 40, cd: 6000 };

/* diferença de nível no poder real: quanto o golpe de "a" vale em "b".
   2× o nível = 1,03×; 5× = 1,6×; 10× = 4,2×; 20× = 29×; 50× = 2.400×. Quem é menor perde na mesma medida. */
const pvpNv = (a, b) => {
  const x = Math.log((Math.max(1, +a || 1) + 20) / (Math.max(1, +b || 1) + 20));
  const v = Math.min(1e6, Math.exp(0.1 * Math.pow(Math.abs(x), 3.2)));
  return x >= 0 ? v : 1 / v;
};

/* extras e gemas no poder real: o máximo que cada atributo rende (em %).
   Chega à metade com PVP_MEIO extras Míticos do mesmo tipo, e cada um a mais rende menos */
const PVP_EQ = { atk: 40, hp: 52, def: 75, crit: 24, critDmg: 70, aspd: 25, cdr: 14, sk: 30, ls: 5 },
  PVP_MEIO = 4;
/* conjuntos valem PVP_CONJ do que dizem, o bônus do pet vale PVP_PETB (até PVP_PETM% por atributo) e o golpe dele vale PVP_PETG */
const PVP_CONJ = 0.3,
  PVP_PETB = 0.4,
  PVP_PETM = 12,
  PVP_PETG = 0.5;
/* bônus de cura do equipamento e da roda no poder real */
const PVP_CURA = 0.35;

/* equipamento e pet no poder real.
   Devolve atk, def e hp = parte da peça esperada que ele tem (raiz, até 2×; 1 = set Lendário do nível dele)
   e B = bônus em %. Sem equipamento, os três são 0 e fica só o corpo da classe. */
function pvpEquip(ch) {
  const L = Math.max(1, ch.lvl),
    B = emptyB(),
    sets = {},
    N = {};
  const tem = { atk: 0, def: 0, hp: 0 },
    espera = { atk: 0, def: 0, hp: 0 };
  const base = { atk: 5 + L * 1.05, def: 2 + L * 0.5, hp: 6 + L * 1.3 }; // igual a genItem
  const escala = 1 + Math.log10(L + 1) * 0.35;
  let crit = 0;
  for (const s of SLOTS) {
    for (const k in s.main) if (k in espera) espera[k] += base[k] * s.main[k] * 2.8;
    const it = ch.eq && ch.eq[s.id];
    if (!it) continue;
    const refino = 1 + ((it.ref || 0) * REFINE_BONUS) / 100;
    for (const k in it.main || {}) {
      if (k === 'crit') crit += it.main[k] * 100;
      else if (k in tem) tem[k] += it.main[k] * refino;
    }
    for (const a of it.aff || []) {
      if (!PVP_EQ[a.stat] || (a.stat === 'ls' && s.id !== 'arma')) continue;
      const cheio = AFFIXES.find(q => q.stat === a.stat).v * 6 * escala; // extra Mítico médio do nível dele
      N[a.stat] = (N[a.stat] || 0) + a.v / cheio;
    }
    for (const g of it.sock || []) {
      if (!g) continue;
      const [id, t] = String(g).split('_'),
        G = GEMS.find(q => q.id === id);
      if (!G || !PVP_EQ[G.stat]) continue;
      const V = GEM_VALUES[G.stat];
      N[G.stat] = (N[G.stat] || 0) + (0.6 * (V[t - 1] || 0)) / V[V.length - 1];
    }
    if (it.set) sets[it.set] = (sets[it.set] || 0) + 1;
  }
  for (const k in N) if (N[k] > 0) B[k] += (PVP_EQ[k] * N[k]) / (N[k] + (k === 'ls' ? 1 : PVP_MEIO));
  B.crit += Math.min(8, crit * 0.5);
  for (const id in sets) {
    const S = SETS.find(q => q.id === id);
    if (!S) continue;
    for (const [n, b] of [
      [2, S.b2],
      [4, S.b4],
      [6, S.b6],
    ])
      if (sets[id] >= n && b) addB(B, b, PVP_CONJ);
  }
  const pet = emptyB();
  petBonus(ch, pet);
  for (const k in pet)
    if (pet[k] > 0 && !LENTO[k] && k !== 'regen') B[k] = (B[k] || 0) + Math.min(PVP_PETM, pet[k] * PVP_PETB);
  const f = k => Math.min(2, Math.sqrt(Math.max(0, tem[k]) / espera[k]));
  return { atk: f('atk'), def: f('def'), hp: f('hp'), B, sets };
}

/* a roda vale pelo JEITO de distribuir: cada atributo tem um teto e recebe conforme a parte dos pontos que está nele.
   Ouro, experiência e sorte não contam: ponto gasto neles é ponto a menos na luta. */
const PVP_TETO = {
  atk: 20,
  hp: 30,
  def: 40,
  crit: 12,
  critDmg: 40,
  aspd: 20,
  mspd: 25,
  sk: 16,
  aoe: 18,
  dot: 22,
  summ: 25,
  heal: 40,
  cdr: 12,
  mpr: 80,
  ls: 4,
  refl: 8,
  all: 10,
};
function pvpRoda(spec, w, L, real) {
  const nos = wheelFor(spec),
    pts = Math.max(1, wheelPoints(L || 1)),
    B = {},
    Q = {};
  let t = 0;
  w = w || {};
  /* balanceado: quem ainda não montou a roda luta com ela dividida por igual */
  const vazia = !real && !Object.keys(w).length;
  for (const n of nos) {
    const r = vazia ? 1 : w[n.id] || 0;
    if (!PVP_TETO[n.stat] || !(r > 0)) continue;
    Q[n.stat] = (Q[n.stat] || 0) + r;
    t += r;
    if (n.stat2) Q[n.stat2] = (Q[n.stat2] || 0) + r * 0.5;
  }
  if (w.core > 0) {
    Q.all = (Q.all || 0) + w.core;
    t += w.core;
  }
  if (!t) return B;
  /* força da roda: no poder real, a parte dos pontos do nível que ele usou bem; no balanceado só conta a divisão, então todo nível fica igual */
  const f = real ? Math.sqrt(Math.min(1, t / pts)) : 1;
  for (const k in Q) B[k] = PVP_TETO[k] * f * Math.sqrt(Math.min(1, Q[k] / t));
  return B;
}

/* a defesa corta uma porcentagem do golpe (não um valor fixo), assim golpes rápidos e lentos valem igual */
const pvpRed = (atk, def) => {
  const A = 1.5 * Math.max(1, +atk || 1);
  return A / (A + Math.max(0, +def || 0));
};
/* a conta inteira de um golpe: "bruto" é o que sai da habilidade, ms é o tempo de luta e "de/para" são os níveis (só no poder real).
   Todo golpe tira pelo menos 1 de vida */
const pvpConta = (bruto, atk, def, ms, de, para) =>
  Math.max(1, bruto * pvpRed(atk, def) * pvpFuria(ms) * (de ? pvpNv(de, para) : 1));

/* o que esta ficha consegue mandar para o outro, antes da defesa dele. É o que o servidor usa para cortar golpe inventado:
   golpe = o maior golpe possível · ritmo = dano por segundo · reserva = tudo o que pode sair quase ao mesmo tempo
   vidas e cura = quantas vezes a própria vida ela aguenta tomar no começo, com poções e escudos, e quanto mais a cada segundo */
function pvpLimite(S, spec) {
  const B = S.B,
    L = SPEC_SKILLS[spec] || S.C.skills,
    p = v => 1 + (v || 0) / 100,
    E = emptyB();
  for (const s of L) if (s.b) addB(E, s.b); // todos os efeitos ligados ao mesmo tempo
  const comum = S.atk * p(E.atk) * p(B.all) * 1.1 * pvpDano(spec, S.real);
  const critico = p(S.critDmg + E.critDmg),
    medio = 1 + (Math.min(100, S.crit + E.crit) / 100) * (critico - 1);
  const aspd = Math.max(40, S.aspd / p(E.aspd)),
    recarga = 1 - Math.min(65, S.cdr + E.cdr) / 100;
  let golpe = critico,
    reserva = critico,
    ritmo = (medio * 1000) / aspd;
  const curaMais = p(E.heal) * p(S.real ? B.heal * PVP_CURA : 0);
  let vidas = 1 + (PVP_POT.n * PVP_POT.h) / 100,
    cura = 0.02;
  for (const s of L) {
    const tiques = s.tick ? Math.ceil(s.dur / s.tick) : 1;
    const volta =
      (['heal', 'shield', 'hot'].includes(s.k) ? s.pct * tiques : 0) +
      (s.k === 'zone' && s.heal ? s.heal * tiques : 0) +
      (s.healPct || 0) +
      (s.b && s.b.regen ? (s.b.regen * s.dur) / 1000 : 0);
    if (volta) {
      vidas += (volta * curaMais) / 100;
      cura += (volta * curaMais) / 100 / ((s.cd * PVP_CD_CURA) / 1000);
    }
    if (s.leech || s.k === 'leech' || (s.b && s.b.ls)) cura += 0.01; // vida roubada
    if (!s.mult && !s.raios && s.k !== 'summon') continue;
    if (s.k === 'summon') {
      ritmo += ((((s.max + 1) * ALLIES[s.what].atkPct) / 100) * p(B.summ) * p(E.summ) * medio) / 1.1;
      continue;
    }
    if (s.raios) {
      ritmo += (s.raios * 1.5 * p(B.sk) * medio * 1000) / aspd;
      continue;
    }
    let k = 1.5 * p(B.sk) * (s.exec || 1) * (s.venSe || 1) * (1 + (s.missing || 0)) * (1 + (s.longe || 0) * 8);
    if (['aoe', 'aoeT', 'zone', 'marca', 'passo', 'colhe'].includes(s.k)) k *= p(B.aoe) * p(E.aoe);
    if (s.k === 'dot' || s.k === 'colhe') k *= p(B.dot) * p(E.dot);
    const tempo = s.lvl === 1 ? 1000 : (s.lvl === 30 ? RITMO.sup : s.cd * RITMO.cd) * recarga;
    const vezes =
      s.k === 'multi'
        ? s.cnt
        : s.k === 'zone'
          ? Math.ceil(s.dur / s.tick)
          : s.k === 'passo'
            ? Math.ceil(s.chao / s.tick)
            : s.k === 'dot'
              ? Math.ceil(s.dur / s.tick) + 1
              : 1;
    const maior = Math.max(s.mult, s.fim || 0, (s.junta || 0) * 12),
      total = s.mult * vezes + (s.fim || 0) + (s.junta || 0) * 12;
    golpe = Math.max(golpe, maior * k * critico);
    reserva += (s.k === 'dot' || s.k === 'zone' ? Math.min(total, s.mult * 3 + (s.fim || 0)) : total) * k * critico;
    ritmo += ((total * k * medio) / tempo) * 1000;
  }
  ritmo += 1; // pet e dano devolvido
  return { golpe: comum * golpe, reserva: comum * reserva, ritmo: comum * ritmo, vidas, cura };
}

/* PODER (o número que aparece para o jogador e nos rankings) tem as próprias tabelas, separadas do PvP:
   mudar o equilíbrio dos duelos não muda o Poder de ninguém. Só use em power(), em js/core/stats.js */
const PODER_DANO = {
  furia: 0.589248,
  armas: 0.622696,
  gladiador: 0.66864,
  fogo: 2.58129,
  gelo: 1.754944,
  arcano: 2.245188,
  precisao: 1.629888,
  tempestade: 2.367558,
  selvagem: 1.617156,
  bastiao: 1.31983,
  vinganca: 0.745212,
  juramento: 1.22802,
  luz: 2.543497,
  natureza: 2.209545,
  lua: 1.236653,
  ossos: 2.23184,
  praga: 1.7568,
  sangue: 1.179435,
  punho: 0.422331,
  vento: 0.75465,
  harmonia: 0.94107,
  elemental: 2.137775,
  draconico: 1.813196,
  espectral: 1.845536,
};
const PODER_FIRME = {
  furia: 0.535,
  armas: 0.538,
  gladiador: 0.48,
  fogo: 0.627,
  gelo: 0.7,
  arcano: 0.977,
  precisao: 0.769,
  tempestade: 0.731,
  selvagem: 0.601,
  bastiao: 0.521,
  vinganca: 0.505,
  juramento: 0.427,
  luz: 0.776,
  natureza: 0.722,
  lua: 0.708,
  ossos: 0.817,
  praga: 0.72,
  sangue: 0.72,
  punho: 0.572,
  vento: 0.675,
  harmonia: 0.53,
  elemental: 0.711,
  draconico: 0.744,
  espectral: 0.868,
};

export {
  PODER_FIRME,
  PODER_DANO,
  pvpCorpo,
  PVP_HP,
  pvpFirme,
  pvpRoda,
  pvpEquip,
  lsPvp,
  PVP_POT,
  PVP_CURA,
  pvpConta,
  pvpDano,
  PVP_CD_CURA,
  PVP_MP,
  PVP_REGEN,
  pvpPar,
  pvpRefl,
  PVP_PETG,
};
