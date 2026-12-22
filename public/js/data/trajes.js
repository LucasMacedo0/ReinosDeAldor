/* =====================================================================
   TRAJES E VISUAIS DE ARMA — só aparência, não mudam atributos.
   Cada traje é um arquivo assets/trajes/<id>.webp com 6 faixas de 1088 px:
   corpo, cabeça e brilho (masculino) e corpo, cabeça e brilho (feminino).
   Cada classe tem assets/trajes/arma_<classe>.webp com 8 faixas (4 visuais × 2 corpos).
   [id, nome, classe, preço em fichas, lendário, esconde o cabelo, cor, brilho]
   ===================================================================== */
const TRAJES = [
  ["gue_recruta", "Recruta", "guerreiro", 0, 0, 0, "#a86a34", "#7fe0ff"],
  ["gue_viking", "Viking do Norte", "guerreiro", 900, 0, 0, "#5a4a3a", "#7fe0ff"],
  ["gue_samurai", "Samurai Carmesim", "guerreiro", 1200, 0, 0, "#2a2430", "#7fe0ff"],
  ["gue_gladiador", "Gladiador", "guerreiro", 1500, 0, 1, "#8a2e24", "#7fe0ff"],
  ["gue_negro", "Cavaleiro Negro", "guerreiro", 2000, 0, 1, "#2a2430", "#ff4a4a"],
  ["gue_dragao", "Cavaleiro do Dragão", "guerreiro", 6000, 1, 1, "#4a1a1c", "#ffb03a"],
  ["mag_aprendiz", "Aprendiz", "mago", 0, 0, 0, "#4a6a8a", "#7fe0ff"],
  ["mag_real", "Arquimago Real", "mago", 900, 0, 0, "#3a2a7a", "#8ad0ff"],
  ["mag_piromante", "Piromante", "mago", 1200, 0, 0, "#9a2a1a", "#ffa030"],
  ["mag_sombras", "Bruxo das Sombras", "mago", 1500, 0, 1, "#2c2238", "#c06aff"],
  ["mag_gelo", "Mago do Gelo", "mago", 2000, 0, 0, "#5a9cc8", "#9aeaff"],
  ["mag_astronomo", "Astrônomo Celeste", "mago", 6000, 1, 0, "#1e2a6a", "#bfe8ff"],
  ["arq_batedora", "Batedora", "arqueira", 0, 0, 0, "#7a6a4a", "#7fe0ff"],
  ["arq_noite", "Caçadora da Noite", "arqueira", 900, 0, 1, "#2a2a3a", "#ff5a6a"],
  ["arq_neve", "Patrulheira da Neve", "arqueira", 1200, 0, 0, "#e0e8f0", "#7fe0ff"],
  ["arq_pirata", "Pirata dos Mares", "arqueira", 1500, 0, 0, "#a82a30", "#7fe0ff"],
  ["arq_falcoeira", "Falcoeira Real", "arqueira", 2000, 0, 0, "#2e6a4e", "#ffe08a"],
  ["arq_fenix", "Arqueira Fênix", "arqueira", 6000, 1, 0, "#c8321e", "#ffb43a"],
  ["gua_vigia", "Vigia da Muralha", "guardiao", 0, 0, 0, "#4a5a7a", "#7fe0ff"],
  ["gua_templario", "Templário", "guardiao", 900, 0, 1, "#f0e8d8", "#7fe0ff"],
  ["gua_anao", "Anão da Montanha", "guardiao", 1200, 0, 0, "#5a3a28", "#7fe0ff"],
  ["gua_imperial", "Guarda Imperial", "guardiao", 1500, 0, 1, "#8a1e2a", "#ff8a7a"],
  ["gua_cristal", "Cavaleiro de Cristal", "guardiao", 2000, 0, 1, "#4a6a9a", "#a8f4ff"],
  ["gua_tita", "Titã de Obsidiana", "guardiao", 6000, 1, 1, "#2a1c24", "#ff8a2a"],
  ["sac_novica", "Noviça", "sacerdotisa", 0, 0, 0, "#e8e0d0", "#7fe0ff"],
  ["sac_sol", "Sacerdotisa do Sol", "sacerdotisa", 900, 0, 0, "#fff2d8", "#ffe488"],
  ["sac_druida", "Druida da Floresta", "sacerdotisa", 1200, 0, 0, "#4e7a3a", "#7fe0ff"],
  ["sac_lua", "Monja Lunar", "sacerdotisa", 1500, 0, 0, "#4a4a8a", "#cfdcff"],
  ["sac_oraculo", "Oráculo", "sacerdotisa", 2000, 0, 0, "#1e6a6a", "#7affe8"],
  ["sac_serafim", "Serafim", "sacerdotisa", 6000, 1, 0, "#fffaf0", "#fff0a8"],
  ["nec_coveiro", "Coveiro", "necromante", 0, 0, 0, "#5a5448", "#7fe0ff"],
  ["nec_vampiro", "Lorde Vampiro", "necromante", 900, 0, 0, "#2a1c26", "#ff4a5a"],
  ["nec_peste", "Médico da Peste", "necromante", 1200, 0, 1, "#2e2c30", "#9aff6a"],
  ["nec_xama", "Xamã de Ossos", "necromante", 1500, 0, 0, "#6a4a34", "#8affc0"],
  ["nec_ceifador", "Ceifador", "necromante", 2000, 0, 1, "#1c1a22", "#7affd0"],
  ["nec_lich", "Lich Rei", "necromante", 6000, 1, 1, "#26304a", "#7affe0"],
  ["mon_andarilho", "Andarilho", "monge", 0, 0, 0, "#8a6a44", "#7fe0ff"],
  ["mon_mestre", "Mestre do Templo", "monge", 900, 0, 0, "#f0c040", "#ffe08a"],
  ["mon_ninja", "Ninja", "monge", 1200, 0, 1, "#22222e", "#7fe0ff"],
  ["mon_deserto", "Lutador do Deserto", "monge", 1500, 0, 0, "#e8d8b0", "#50e0e8"],
  ["mon_tigre", "Punho do Tigre", "monge", 2000, 0, 0, "#e8882a", "#ffd060"],
  ["mon_celestial", "Punho Celestial", "monge", 6000, 1, 0, "#f8f2e4", "#8af0ff"],
  ["inv_estudioso", "Estudioso", "invocador", 0, 0, 0, "#7a5a8a", "#7fe0ff"],
  ["inv_domador", "Domador de Feras", "invocador", 900, 0, 0, "#7a5030", "#ffd060"],
  ["inv_cristal", "Senhora dos Cristais", "invocador", 1200, 0, 0, "#7a4ab8", "#e08aff"],
  ["inv_abismo", "Invocador do Abismo", "invocador", 1500, 0, 0, "#2a1838", "#ff4aa0"],
  ["inv_tecela", "Tecelão das Estrelas", "invocador", 2000, 0, 0, "#26346e", "#fff2b0"],
  ["inv_portais", "Senhor dos Portais", "invocador", 6000, 1, 0, "#3a1e7a", "#7af0ff"]
].map(([id, n, cls, p, lend, semCab, c, br]) => ({ id, n, cls, p, lend, semCab, c, br }));
const TRAJE = Object.fromEntries(TRAJES.map(t => [t.id, t]));
const ARMAS_V = [{ id: 'chamas', n: 'Forjada em Chamas', p: 1400, br: '#ffb43a' }, { id: 'geada', n: 'Geada Eterna', p: 1400, br: '#a8f4ff' }, { id: 'sombras', n: 'Eco das Sombras', p: 1800, br: '#d07aff' }, { id: 'colosso', n: 'Relíquia do Colosso', raide: 1, br: '#ffe08a' }];
