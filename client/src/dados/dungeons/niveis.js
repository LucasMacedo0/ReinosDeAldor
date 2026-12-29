import '../historia.js'; // ordem de carga
/* =====================================================================
   NÍVEIS E ITENS DAS DUNGEONS (v72, v97) — usado pelo jogo e pelo servidor
   Do nível 1 ao 1 bilhão, cada dungeon cobre uma faixa inteira: os andares
   dela (uns 100) levam até a porta da próxima, então nenhuma fica para trás.
   id: [nível para entrar, níveis a mais por andar, dificuldade, nível antigo, por andar antigo]
   A dificuldade multiplica vida e ataque dos monstros; o xp e o ouro sobem junto.
   ===================================================================== */
const DG_NV = {
  esgotos: [1, 5, 1, 1, 1],
  toca: [500, 10, 1.6, 10, 1],
  covil: [1500, 35, 2, 25, 2],
  cripta: [5000, 250, 2.3, 50, 2],
  pantano: [30000, 1200, 2.3, 100, 3],
  minas: [150000, 8500, 2.3, 200, 4],
  gelo: [1e6, 90000, 2.4, 400, 6],
  forja: [1e7, 400000, 2.6, 700, 8],
  abismo: [5e7, 2e6, 2.8, 1000, 10],
  ninho: [2.5e8, 7.5e6, 3, 1500, 15],
};
/* níveis da v72 à v96, para converter os andares e as dungeons mudadas pelo ADM */
const DG_72 = {
  esgotos: [1, 1],
  toca: [50, 2],
  covil: [250, 8],
  cripta: [1000, 40],
  pantano: [5000, 250],
  minas: [30000, 2200],
  gelo: [250000, 22500],
  forja: [2500000, 225000],
  abismo: [25000000, 2250000],
  ninho: [250000000, 7500000],
};
/* o que cai em cada dungeon (v97): [raridade comum dela, % de vir a raridade seguinte]. 0 Comum · 1 Incomum · 2 Raro · 3 Épico · 4 Lendário.
   Mítico nunca cai: só sai da Forja Mítica. Chefe tem o dobro da chance. Fora das dungeons vale a dungeon do nível do herói */
const DG_DROP = {
  esgotos: [0, 10],
  toca: [1, 10],
  covil: [2, 10],
  cripta: [3, 1],
  pantano: [3, 2],
  minas: [3, 4],
  gelo: [3, 6],
  forja: [3, 8],
  abismo: [3, 10],
  ninho: [3, 15],
};
const dgPorNivel = L => Object.keys(DG_NV).reduce((a, k) => (L >= DG_NV[k][0] ? k : a), 'esgotos');
const dgSorteia = (id, chefe) => {
  const [b, p] = DG_DROP[id] || DG_DROP.esgotos;
  return b + (Math.random() * 100 < p * (chefe ? 2 : 1) ? 1 : 0);
};
/* melhor raridade que o herói pode receber no nível L (loja, bancada, prêmios) */
const rarMax = L => DG_DROP[dgPorNivel(L)][0] + 1,
  rarAte = (r, L) => Math.min(r, rarMax(L));
const dgDif = id => (DG_NV[id] || [])[2] || 1;
/* dungeon guardada com os níveis antigos (inclusive as editadas pelo ADM) passa para os novos; se o ADM escolheu outro nível, fica o dele */
/* os três monstros que cada dungeon tinha até a v159 e os três que entraram na v160 */
const DG_MON = {
  esgotos: ['rato,morcego,ratazana', 'rato_curandeiro,rato_bruto,lodo_vivo'],
  toca: ['lobo,lobo_cinza,javali', 'lobo_sombrio,urso_raizes,uivador'],
  covil: ['goblin,kobold,orc', 'goblin_lanceiro,goblin_xama,orc_furioso'],
  cripta: ['esqueleto,zumbi,mumia', 'mumia_real,noiva_palida,conde'],
  pantano: ['lagarto,sapo,cogumelo', 'aranha_lodo,olho_sangue,olho_lodo'],
  minas: ['minotauro,golem,troll', 'golem_cristal,mineiro_perdido,morcego_cristal'],
  gelo: ['elemental_gelo,golem_gelo,esqueleto_gelo', 'lobo_branco,urso_ancestral,draco_geada'],
  forja: ['demonio,elemental_fogo,esqueleto_fogo', 'arauto_brasa,touro_infernal,cao_infernal'],
  abismo: ['vampiro,gargula,observador', 'anjo_caido,cavaleiro_vazio,demonio_vazio'],
  ninho: ['draconiano,gargula_negra,cavaleiro_caos', 'dragao_rubro,dragao_musgo,xama_brasa'],
};
function dgNova(d) {
  const q = d && DG_NV[d.id],
    m = d && DG_MON[d.id];
  /* dungeon guardada antes da v160 com os monstros de fábrica: ganha os novos também (se o ADM trocou a lista, fica a dele) */
  if (m)
    for (const o of [d, ...(d.andares || [])])
      if (o && Array.isArray(o.monstros) && o.monstros.join() === m[0])
        o.monstros = [...o.monstros, ...m[1].split(',')];
  if (!q || d.dv >= 97) return d;
  const v = d.dv ? DG_72[d.id] : [q[3], q[4]];
  for (const [i, a] of (d.andares || []).entries()) if (a && a.nivel === v[0] + i * v[1]) delete a.nivel;
  if (d.nivel === v[0]) d.nivel = q[0];
  if ((d.nivelPorAndar || 1) === v[1]) d.nivelPorAndar = q[1];
  d.dv = 97;
  return d;
}
/* andares já vencidos: quem chegou a um nível de monstro continua no mesmo nível, agora na dungeon certa */
function dgConverte(c) {
  if (!c || typeof c !== 'object' || c.dv >= 97) return c;
  const V = c.dv ? DG_72 : null;
  c.dv = 97;
  const D = c.dung;
  if (!D || typeof D !== 'object') return c;
  let L = 0;
  for (const k in DG_NV) {
    const f = Math.floor(+D[k] || 0);
    if (f > 0) {
      const q = V ? V[k] : [DG_NV[k][3], DG_NV[k][4]];
      L = Math.max(L, q[0] + (f - 1) * q[1]);
    }
    delete D[k];
  }
  if (!L) return c;
  L = Math.min(L, Math.max(1, +c.lvl || 1));
  let ult = 'esgotos';
  for (const k in DG_NV)
    if (L >= DG_NV[k][0]) {
      D[k] = Math.floor((L - DG_NV[k][0]) / DG_NV[k][1]) + 1;
      ult = k;
    }
  const i = c.idle;
  if (i && DG_NV[i.id]) {
    if (!D[i.id]) i.id = ult;
    i.floor = D[i.id];
  }
  return c;
}

export { DG_MON, dgPorNivel, DG_DROP, dgSorteia, dgConverte, DG_NV, dgDif, rarAte, rarMax, dgNova };
