/* Balanceamento só do PvP, medido por simulação (ferramentas/pvp_sim.mjs):
   all = dano geral entre jogadores,
   dmg = ajuste de cada especialização para todas ficarem perto de 50% de vitórias. */
const PVP_BAL = { all: 1, dmg: {furia: 0.706, armas: 0.637, gladiador: 0.907, fogo: 1.264, gelo: 1.049, arcano: 1.382, precisao: 1.314, tempestade: 1.309, selvagem: 1.058, bastiao: 0.64, vinganca: 0.547, juramento: 0.55, luz: 0.994, natureza: 1.141, lua: 1.055, ossos: 1.213, praga: 1.189, sangue: 0.875, punho: 0.727, vento: 0.769, harmonia: 0.519, elemental: 1.168, draconico: 1.297, espectral: 1.081} };
/* no poder real a roda e o equipamento favorecem algumas especializações: este ajuste devolve o equilíbrio entre elas (medido do nível 300 ao 1 milhão, v61).
   O nível, os itens e a build de cada jogador continuam contando inteiros */
const PVP_REAL = {furia: 0.562, armas: 0.842, gladiador: 0.449, fogo: 1.662, gelo: 1.422, arcano: 1.379, precisao: 1.049, tempestade: 1.499, selvagem: 1.8, bastiao: 0.465, vinganca: 0.446, juramento: 0.387, luz: 1.911, natureza: 1.616, lua: 1.233, ossos: 1.593, praga: 1.253, sangue: 1.171, punho: 0.431, vento: 0.655, harmonia: 0.599, elemental: 1.655, draconico: 1.243, espectral: 1.459};
const PVP_HP = 36, PVP_HPR = 76;   // vida × 36 no balanceado e × 76 no poder real (v61: menos que antes, porque agora cada um tem 10 poções e as curas são inteiras)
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
