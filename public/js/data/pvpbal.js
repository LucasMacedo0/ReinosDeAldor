/* Balanceamento só do PvP, medido por simulação (ferramentas/pvp_sim.mjs):
   all = dano geral entre jogadores,
   dmg = ajuste de cada especialização para todas ficarem perto de 50% de vitórias. */
const PVP_BAL = { all: 1, dmg: {furia: 0.604, armas: 0.549, gladiador: 0.83, fogo: 1.256, gelo: 1.09, arcano: 1.385, precisao: 1.294, tempestade: 1.261, selvagem: 1.051, bastiao: 0.608, vinganca: 0.612, juramento: 0.605, luz: 1.164, natureza: 1.222, lua: 1.046, ossos: 1.17, praga: 1.179, sangue: 0.907, punho: 0.679, vento: 0.707, harmonia: 0.492, elemental: 1.156, draconico: 1.273, espectral: 1.081} };
/* no poder real a roda e o equipamento favorecem algumas especializações: este ajuste devolve o equilíbrio entre elas (medido do nível 100 ao 100 mil, v65).
   O nível, os itens e a build de cada jogador continuam contando inteiros */
const PVP_REAL = {furia: 0.926, armas: 1.115, gladiador: 0.78, fogo: 2.101, gelo: 1.754, arcano: 1.679, precisao: 1.295, tempestade: 1.961, selvagem: 2.143, bastiao: 2.083, vinganca: 1.15, juramento: 2.072, luz: 2.291, natureza: 1.927, lua: 1.285, ossos: 1.948, praga: 1.541, sangue: 1.396, punho: 0.613, vento: 0.98, harmonia: 1.658, elemental: 1.967, draconico: 1.503, espectral: 1.786};
/* v65: firmeza de cada especialização no PvP: mexe na defesa, na vida (raiz) e no dano refletido. Quem aguenta demais perde aqui, e não no dano:
   assim ninguém fica sem bater. Cura, escudo e poção devolvem sempre a % inteira. B = poder balanceado, R = poder real */
const PVP_FIRME_B = {furia: 0.703, armas: 0.696, gladiador: 0.677, fogo: 0.798, gelo: 0.763, arcano: 0.793, precisao: 0.795, tempestade: 0.824, selvagem: 0.76, bastiao: 0.735, vinganca: 0.592, juramento: 0.745, luz: 0.832, natureza: 0.818, lua: 0.783, ossos: 0.809, praga: 0.783, sangue: 0.843, punho: 0.668, vento: 0.663, harmonia: 0.884, elemental: 0.792, draconico: 0.784, espectral: 0.787};
const PVP_FIRME_R = {furia: 0.337, armas: 0.795, gladiador: 0.337, fogo: 0.878, gelo: 0.93, arcano: 1.142, precisao: 0.887, tempestade: 0.884, selvagem: 0.87, bastiao: 0.256, vinganca: 0.262, juramento: 0.41, luz: 1.016, natureza: 0.995, lua: 1.196, ossos: 0.911, praga: 0.902, sangue: 0.966, punho: 0.509, vento: 0.497, harmonia: 0.294, elemental: 0.905, draconico: 0.905, espectral: 1.003};
const pvpCorpo = (spec, real) => Math.sqrt(pvpFirme(spec, real)), pvpRefl = (spec, real) => Math.min(1, pvpFirme(spec, real));
const pvpFirme = (spec, real) => (real ? PVP_FIRME_R : PVP_FIRME_B)[spec] || 1;
const PVP_HP = 42, PVP_HPR = 123;   // vida × 36 no balanceado e × PVP_HPR no poder real (v65: segura a duração média em 118 s e 140 s)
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
