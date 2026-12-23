/* =====================================================================
   NÍVEIS DAS DUNGEONS (v72) — usado pelo jogo e pelo servidor
   Do nível 1 ao 1 bilhão, cada dungeon cobre uma faixa inteira: os andares
   dela (uns 100) levam até a porta da próxima, então nenhuma fica para trás.
   id: [nível para entrar, níveis a mais por andar, dificuldade, nível antigo, por andar antigo]
   A dificuldade multiplica vida e ataque dos monstros; o xp e o ouro sobem junto.
   ===================================================================== */
const DG_NV = {
  esgotos: [1, 1, 1, 1, 1], toca: [50, 2, 1.6, 10, 1], covil: [250, 8, 2, 25, 2], cripta: [1000, 40, 2.3, 50, 2], pantano: [5000, 250, 2.3, 100, 3],
  minas: [30000, 2200, 2.3, 200, 4], gelo: [250000, 22500, 2.4, 400, 6], forja: [2500000, 225000, 2.6, 700, 8], abismo: [25000000, 2250000, 2.8, 1000, 10], ninho: [250000000, 7500000, 3, 1500, 15]
};
const dgDif = id => (DG_NV[id] || [])[2] || 1;
/* dungeon guardada com os níveis antigos (inclusive as editadas pelo ADM) passa para os novos; se o ADM escolheu outro nível, fica o dele */
function dgNova(d) { const q = d && DG_NV[d.id]; if (!q || d.dv) return d; for (const [i, a] of (d.andares || []).entries()) if (a && a.nivel === q[3] + i * q[4]) delete a.nivel; if (d.nivel === q[3]) d.nivel = q[0]; if ((d.nivelPorAndar || 1) === q[4]) d.nivelPorAndar = q[1]; d.dv = 72; return d }
/* andares já vencidos: quem chegou a um nível de monstro continua no mesmo nível, agora na dungeon certa */
function dgConverte(c) {
  if (!c || typeof c !== 'object' || c.dv >= 72) return c; c.dv = 72; const D = c.dung; if (!D || typeof D !== 'object') return c; let L = 0;
  for (const k in DG_NV) { const f = Math.floor(+D[k] || 0); if (f > 0) L = Math.max(L, DG_NV[k][3] + (f - 1) * DG_NV[k][4]); delete D[k] } if (!L) return c; L = Math.min(L, Math.max(1, +c.lvl || 1)); let ult = 'esgotos';
  for (const k in DG_NV) if (L >= DG_NV[k][0]) { D[k] = Math.floor((L - DG_NV[k][0]) / DG_NV[k][1]) + 1; ult = k }
  const i = c.idle; if (i && DG_NV[i.id]) { if (!D[i.id]) i.id = ult; i.floor = D[i.id] } return c;
}
