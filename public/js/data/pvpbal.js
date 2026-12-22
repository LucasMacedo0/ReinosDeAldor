/* Balanceamento só do PvP, medido por simulação (ferramentas/pvp_sim.mjs):
   all = dano geral entre jogadores, heal = força de curas e escudos,
   dmg = ajuste de cada especialização para todas ficarem perto de 50% de vitórias. */
const PVP_BAL = { all: 1, heal: .24, dmg: {furia: 0.674, armas: 0.875, gladiador: 0.866, fogo: 1.275, gelo: 1.417, arcano: 1.251, precisao: 0.775, tempestade: 1.213, selvagem: 1.012, bastiao: 0.763, vinganca: 0.45, juramento: 0.678, luz: 1.713, natureza: 1.537, lua: 0.962, ossos: 1.333, praga: 1.201, sangue: 1.041, punho: 0.693, vento: 0.922, harmonia: 0.641, elemental: 1.037, draconico: 0.794, espectral: 1.297} };
const PVP_HP = 11;   // vida multiplicada no PvP, para a luta durar uns 30 segundos
