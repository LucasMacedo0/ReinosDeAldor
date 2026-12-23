/* Balanceamento só do PvP, medido por simulação (ferramentas/pvp_sim.mjs):
   all = dano geral entre jogadores, heal = força de curas e escudos,
   dmg = ajuste de cada especialização para todas ficarem perto de 50% de vitórias. */
const PVP_BAL = { all: 1, heal: .24, dmg: {furia: 0.71, armas: 0.849, gladiador: 0.914, fogo: 1.064, gelo: 1.322, arcano: 1.33, precisao: 0.942, tempestade: 1.09, selvagem: 0.908, bastiao: 0.742, vinganca: 0.506, juramento: 0.73, luz: 1.223, natureza: 1.391, lua: 0.919, ossos: 1.305, praga: 1.197, sangue: 0.987, punho: 0.702, vento: 0.898, harmonia: 0.693, elemental: 1.024, draconico: 0.806, espectral: 1.296} };
const PVP_HP = 50;   // v51: vida × 50 em todo PvP (duelo, arena e batalha 5×5), no balanceado e no poder real. Só a vida muda
/* ritmo da luta: a mana volta rápido e cada habilidade gasta pouco; cura perde força com o tempo;
   depois de 22 s o dano dos dois lados sobe 6% por segundo, então nenhuma luta fica infinita */
const PVP_MP = { custo: .5, volta: .07 }, pvpCansaco = t => Math.max(0, Math.min(1, 1 - (t - 6000) / 22000)), pvpFuria = t => 1 + Math.max(0, t - 22000) / 1000 * .06;
/* v52: no PvP com poder real o dano cresce junto com a vida. Do nível 30 ao 5.000 a vida cresce 382 vezes e o dano crescia 3.841; agora cresce 385.
   O freio depende só do NÍVEL de quem bate (nunca da build) e não existe fora do PvP. A mesma tabela está em src/worker.js */
const FREIO_PVP = [[30, 1], [60, .97], [100, .84], [300, .45], [1000, .34], [2500, .24], [5000, .097], [20000, .031], [100000, .0204], [1000000, .0163]];
const pvpFreio = L => { L = Math.max(1, +L || 1); const F = FREIO_PVP, n = F.length - 1; if (L <= F[0][0]) return 1; if (L >= F[n][0]) return F[n][1]; let i = 0; while (L > F[i + 1][0]) i++; const [a, x] = F[i], [b, y] = F[i + 1], k = Math.log(L / a) / Math.log(b / a); return x * Math.pow(y / x, k) };
/* as curas e escudos em % continuam devolvendo a MESMA quantidade de antes da v51 (senão seriam 50 vezes maiores também) */
const pvpCuraK = () => !CH || !CH._pvp ? 1 : CH._pvp === 2 ? 1 / PVP_HP : 20 / PVP_HP;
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
