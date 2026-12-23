/* Balanceamento só do PvP, medido por simulação (ferramentas/pvp_sim.mjs):
   all = dano geral entre jogadores,
   dmg = ajuste de cada especialização para todas ficarem perto de 50% de vitórias. */
const PVP_BAL = { all: 1, dmg: {furia: 0.728, armas: 0.634, gladiador: 0.927, fogo: 1.275, gelo: 1.041, arcano: 1.389, precisao: 1.458, tempestade: 1.422, selvagem: 1.118, bastiao: 0.63, vinganca: 0.563, juramento: 0.546, luz: 0.918, natureza: 1.058, lua: 1.049, ossos: 1.207, praga: 1.216, sangue: 0.89, punho: 0.726, vento: 0.765, harmonia: 0.506, elemental: 1.167, draconico: 1.268, espectral: 1.091} };
/* no poder real a roda e o equipamento favorecem algumas especializações: este ajuste devolve o equilíbrio entre elas (medido do nível 300 ao 1 milhão, v61).
   O nível, os itens e a build de cada jogador continuam contando inteiros */
const PVP_REAL = {furia: 0.72, armas: 1.04, gladiador: 0.95, fogo: 1.11, gelo: 1.1, arcano: 0.96, precisao: 0.67, tempestade: 1.28, selvagem: 1.19, bastiao: 1.04, vinganca: 0.84, juramento: 1.14, luz: 1.12, natureza: 1.29, lua: 0.96, ossos: 1.1, praga: 1.41, sangue: 0.67, punho: 0.66, vento: 1.12, harmonia: 0.89, elemental: 1.21, draconico: 0.79, espectral: 1.29};
const PVP_HP = 36, PVP_HPR = 76;   // vida × 36 no balanceado e × 76 no poder real (v61: menos que antes, porque agora cada um tem 10 poções e as curas são inteiras)
/* ritmo da luta: a mana volta rápido e cada habilidade gasta pouco;
   depois de 60 s o dano dos dois lados sobe 5% por segundo, então nenhuma luta fica infinita */
const PVP_MP = { custo: .5, volta: .07 }, pvpFuria = t => 1 + Math.max(0, t - 60000) / 1000 * .05;
/* v61: no PvP a cura, o escudo e a poção devolvem a % INTEIRA da vida. Para a luta acabar, as curas voltam mais devagar
   (recarga × PVP_CD_CURA, sem redução) e a regeneração parada do equipamento e da roda para em PVP_REGEN % por segundo */
const PVP_CD_CURA = 4, PVP_REGEN = .5, PVP_LS = 8, lsPvp = S => Math.min(PVP_LS, S.B.ls - S.TB.ls) + S.TB.ls;   // roubo de vida parado: até 8%; o das habilidades vale inteiro
/* PvP com poder real: o dano cresce no mesmo passo da vida. Do nível 30 ao 5.000 a vida cresce 350 vezes e o dano 355 (v56), e a proporção
   continua a mesma até o nível 1 bilhão. O freio depende só do NÍVEL de quem bate (nunca da build) e não existe fora do PvP.
   A mesma tabela está em src/worker.js */
const FREIO_PVP = [[30, 1], [60, .902], [100, .551], [300, .315], [1000, .242], [2500, .183], [5000, .085], [1e4, .0373], [2e4, .0241], [1e5, .0151], [1e6, .0127], [1e7, .0112], [1e8, .0102], [1e9, .00938]];
const pvpFreio = L => { L = Math.max(1, +L || 1); const F = FREIO_PVP, n = F.length - 1; if (L <= F[0][0]) return 1; if (L >= F[n][0]) return F[n][1]; let i = 0; while (L > F[i + 1][0]) i++; const [a, x] = F[i], [b, y] = F[i + 1], k = Math.log(L / a) / Math.log(b / a); return x * Math.pow(y / x, k) };
/* a vida no poder real cresce um tiquinho mais devagar */
const pvpVida = L => L <= 30 ? 1 : L >= 5000 ? .916 : 1 - .084 * Math.log(L / 30) / Math.log(5000 / 30);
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
