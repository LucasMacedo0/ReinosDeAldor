/* Balanceamento só do PvP, medido por simulação (ferramentas/pvp_sim.mjs):
   all = dano geral entre jogadores,
   dmg = ajuste de cada especialização para todas ficarem perto de 50% de vitórias. */
const PVP_BAL = { all: .82, dmg: {furia: 0.594, armas: 0.554, gladiador: 0.796, fogo: 1.29, gelo: 1.088, arcano: 1.398, precisao: 1.306, tempestade: 1.277, selvagem: 1.044, bastiao: 0.59, vinganca: 0.562, juramento: 0.582, luz: 1.177, natureza: 1.259, lua: 1.067, ossos: 1.184, praga: 1.22, sangue: 0.915, punho: 0.663, vento: 0.675, harmonia: 0.494, elemental: 1.165, draconico: 1.276, espectral: 1.078} };
/* no poder real a roda e o equipamento favorecem algumas especializações: este ajuste devolve o equilíbrio entre elas (medido do nível 100 ao 100 mil, v65).
   O nível, os itens e a build de cada jogador continuam contando inteiros */
const PVP_REAL = {furia: 0.992, armas: 1.124, gladiador: 0.84, fogo: 2.001, gelo: 1.613, arcano: 1.606, precisao: 1.248, tempestade: 1.854, selvagem: 1.549, bastiao: 2.237, vinganca: 1.326, juramento: 2.11, luz: 2.161, natureza: 1.755, lua: 1.159, ossos: 1.885, praga: 1.44, sangue: 1.289, punho: 0.637, vento: 1.118, harmonia: 1.905, elemental: 1.835, draconico: 1.421, espectral: 1.712};
/* v65: firmeza de cada especialização no PvP: mexe na defesa, na vida (raiz) e no dano refletido. Quem aguenta demais perde aqui, e não no dano:
   assim ninguém fica sem bater. Cura, escudo e poção devolvem sempre a % inteira. B = poder balanceado, R = poder real */
const PVP_FIRME_B = {furia: 0.593, armas: 0.558, gladiador: 0.581, fogo: 0.776, gelo: 0.734, arcano: 0.793, precisao: 0.756, tempestade: 0.719, selvagem: 0.678, bastiao: 0.657, vinganca: 0.594, juramento: 0.648, luz: 0.825, natureza: 0.825, lua: 0.776, ossos: 0.792, praga: 0.777, sangue: 0.84, punho: 0.6, vento: 0.565, harmonia: 0.731, elemental: 0.787, draconico: 0.764, espectral: 0.776};
const PVP_FIRME_R = {furia: 0.535, armas: 0.538, gladiador: 0.48, fogo: 0.627, gelo: 0.7, arcano: 0.977, precisao: 0.769, tempestade: 0.731, selvagem: 0.601, bastiao: 0.521, vinganca: 0.505, juramento: 0.427, luz: 0.776, natureza: 0.722, lua: 0.708, ossos: 0.817, praga: 0.72, sangue: 0.72, punho: 0.572, vento: 0.675, harmonia: 0.53, elemental: 0.711, draconico: 0.744, espectral: 0.868};
const pvpCorpo = (spec, real) => Math.sqrt(pvpFirme(spec, real)), pvpRefl = (spec, real) => Math.min(1, pvpFirme(spec, real));
const pvpFirme = (spec, real) => (real ? PVP_FIRME_R : PVP_FIRME_B)[spec] || 1;
const PVP_HP = 41, PVP_HPR = 110;   // vida × 36 no balanceado e × PVP_HPR no poder real (v65: segura a duração média em 118 s e 140 s)
/* ritmo da luta: a mana volta rápido e cada habilidade gasta pouco;
   depois de 60 s o dano dos dois lados sobe 5% por segundo, então nenhuma luta fica infinita */
const PVP_MP = { custo: .5, volta: .07 }, pvpFuria = t => 1 + Math.max(0, t - 60000) / 1000 * .05;
/* v61: no PvP a cura, o escudo e a poção devolvem a % INTEIRA da vida. Para a luta acabar, as curas voltam mais devagar
   (recarga × PVP_CD_CURA, sem redução) e a regeneração parada do equipamento e da roda para em PVP_REGEN % por segundo */
const PVP_CD_CURA = 4, PVP_REGEN = .5, PVP_LS = 8, lsPvp = S => Math.min(PVP_LS, S.B.ls - S.TB.ls) + S.TB.ls;   // roubo de vida parado: até 8%; o das habilidades vale inteiro
/* PvP com poder real: o dano cresce no mesmo passo da vida. Do nível 30 ao 5.000 a vida cresce 330 vezes e o dano 330 (v62), e a proporção
   continua a mesma até o nível 1 bilhão. O freio depende só do NÍVEL de quem bate (nunca da build) e não existe fora do PvP.
   A mesma tabela está em src/worker.js */
const FREIO_PVP = [[30, 1], [60, .893], [100, .542], [300, .305], [1000, .23], [2500, .172], [5000, .079], [10000, .0347], [20000, .0224], [100000, .014], [1e6, .0118], [1e7, .0104], [1e8, .00948], [1e9, .00872]];
const pvpFreio = L => { L = Math.max(1, +L || 1); const F = FREIO_PVP, n = F.length - 1; if (L <= F[0][0]) return 1; if (L >= F[n][0]) return F[n][1]; let i = 0; while (L > F[i + 1][0]) i++; const [a, x] = F[i], [b, y] = F[i + 1], k = Math.log(L / a) / Math.log(b / a); return x * Math.pow(y / x, k) };
/* a vida no poder real cresce um tiquinho mais devagar */
const pvpVida = L => L <= 30 ? 1 : L >= 5000 ? 0.864 : 1 - 0.136 * Math.log(L / 30) / Math.log(5000 / 30);
/* nenhum golpe tira mais de 7% da vida, e em 1 segundo não passa de 13%: o mais forte vence mais rápido, mas nunca num golpe só */
const PVP_TETO_G = .07, PVP_TETO_S = .13;
function pvpTeto(o, v, mhp, t) { if (t - (o.tgT || 0) > 1000) { o.tgT = t; o.tgS = 0 } const c = Math.max(0, Math.min(v, mhp * PVP_TETO_G, mhp * PVP_TETO_S - o.tgS)); o.tgS += c; return c }
/* balanceado = mesmo nível para os dois: o nível do personagem não muda nada (v50) */
const pvpNivel = () => ({ atk: 1, hp: 1 });
/* a roda vale pelo JEITO de distribuir, não pela quantidade: cada atributo tem um teto e recebe a raiz da parte dos pontos que está nele.
   Força = 60% com 50 pontos e 100% com 100 milhões. Ouro, experiência e sorte não contam. */
const PVP_TETO = { atk: 20, hp: 30, def: 40, crit: 12, critDmg: 40, aspd: 20, mspd: 25, sk: 16, aoe: 18, dot: 22, summ: 25, heal: 40, cdr: 12, mpr: 80, ls: 4, refl: 8, all: 10 };
function pvpRoda(spec, w, L) {
  const B = {}, Q = {}; let t = 0; if (!w || !Object.keys(w).length) { w = {}; for (const n of wheelFor(spec)) w[n.id] = 1; w._n = wheelPoints(L || 1) }
  const poe = (k, v) => { if (PVP_TETO[k] && v > 0) { Q[k] = (Q[k] || 0) + v; t += v } }; for (const n of wheelFor(spec)) { const r = w[n.id] || 0; if (r) { poe(n.stat, r); if (n.stat2) { Q[n.stat2] = (Q[n.stat2] || 0) + r * .5 } } } poe('all', w.core || 0);
  if (!t) return B; const n = w._n || t, f = Math.min(1, n / 50) * (.6 + .4 * Math.min(1, Math.log10(1 + n) / 8)); for (const k in Q) B[k] = PVP_TETO[k] * f * Math.sqrt(Math.min(1, Q[k] / t)); return B;
}
