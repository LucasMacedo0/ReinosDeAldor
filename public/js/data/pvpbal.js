/* Balanceamento só do PvP, medido por simulação (ferramentas/pvp_sim.mjs):
   all = dano geral entre jogadores, heal = força de curas e escudos,
   dmg = ajuste de cada especialização para todas ficarem perto de 50% de vitórias. */
const PVP_BAL = { all: 1, heal: .24, dmg: {furia: 1.026, armas: 1.428, gladiador: 1.517, fogo: 1.092, gelo: 1.251, arcano: 1.114, precisao: 0.69, tempestade: 1.102, selvagem: 0.907, bastiao: 1.056, vinganca: 0.639, juramento: 1.072, luz: 1.426, natureza: 1.295, lua: 0.835, ossos: 1.15, praga: 1.046, sangue: 0.886, punho: 0.634, vento: 0.837, harmonia: 0.613, elemental: 0.907, draconico: 0.68, espectral: 1.131} };
const PVP_HP = 11;   // vida multiplicada no PvP, para a luta durar uns 30 segundos
