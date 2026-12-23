/* Balanceamento só do PvP, medido por simulação (ferramentas/pvp_sim.mjs):
   all = dano geral entre jogadores, heal = força de curas e escudos,
   dmg = ajuste de cada especialização para todas ficarem perto de 50% de vitórias. */
const PVP_BAL = { all: 1, heal: .24, dmg: {furia: 0.717, armas: 0.855, gladiador: 0.915, fogo: 1.103, gelo: 1.339, arcano: 1.289, precisao: 0.931, tempestade: 1.113, selvagem: 0.887, bastiao: 0.741, vinganca: 0.511, juramento: 0.734, luz: 1.362, natureza: 1.404, lua: 0.886, ossos: 1.269, praga: 1.16, sangue: 1.027, punho: 0.71, vento: 0.908, harmonia: 0.7, elemental: 1.001, draconico: 0.797, espectral: 1.276} };
const PVP_HP = 20;   // vida multiplicada no PvP, para a luta durar perto de 25 segundos
const PVP_RITMO = 140;   // poder real: vida ÷ dano por segundo de uma luta entre iguais (medido no modo balanceado)
/* ritmo da luta: a mana volta rápido e cada habilidade gasta pouco; cura perde força com o tempo;
   depois de 22 s o dano dos dois lados sobe 6% por segundo, então nenhuma luta fica infinita */
const PVP_MP = { custo: .5, volta: .07 }, pvpCansaco = t => Math.max(0, Math.min(1, 1 - (t - 6000) / 22000)), pvpFuria = t => 1 + Math.max(0, t - 22000) / 1000 * .06;
/* o nível pesa pouco: a cada 10 vezes mais nível, +0,7% de ataque e +1% de vida */
const pvpNivel = L => { const d = Math.log10(Math.max(1, L || 1)); return { atk: 1 + .007 * d, hp: 1 + .01 * d } };
/* a roda vale pelo JEITO de distribuir, não pela quantidade: cada atributo tem um teto e recebe a raiz da parte dos pontos que está nele.
   Força = 60% com 50 pontos e 100% com 100 milhões. Ouro, experiência e sorte não contam. */
const PVP_TETO = { atk: 20, hp: 30, def: 40, crit: 12, critDmg: 40, aspd: 20, mspd: 25, sk: 16, aoe: 18, dot: 22, summ: 25, heal: 40, cdr: 12, mpr: 80, ls: 4, refl: 8, all: 10 };
function pvpRoda(spec, w, L) {
  const B = {}, Q = {}; let t = 0; if (!w || !Object.keys(w).length) { w = {}; for (const n of wheelFor(spec)) w[n.id] = 1; w._n = wheelPoints(L || 1) }
  const poe = (k, v) => { if (PVP_TETO[k] && v > 0) { Q[k] = (Q[k] || 0) + v; t += v } }; for (const n of wheelFor(spec)) { const r = w[n.id] || 0; if (r) { poe(n.stat, r); if (n.stat2) { Q[n.stat2] = (Q[n.stat2] || 0) + r * .5 } } } poe('all', w.core || 0);
  if (!t) return B; const n = w._n || t, f = Math.min(1, n / 50) * (.6 + .4 * Math.min(1, Math.log10(1 + n) / 8)); for (const k in Q) B[k] = PVP_TETO[k] * f * Math.sqrt(Math.min(1, Q[k] / t)); return B;
}
