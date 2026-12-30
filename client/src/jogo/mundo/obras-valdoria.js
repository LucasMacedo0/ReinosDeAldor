import './rotas.js'; // ordem de carga
import { FLOORS } from '../../dados/pisos.js';
import { ESTRADAS } from '../../dados/estradas.js';
import { luzesObj, chaoObj, objSrc, objFoot, objBox } from '../../motor/desenho/objetos.js';
import { MINI, buildCityMini, FLOOR_LIST } from '../../motor/desenho/chao.js';
import { estLinha } from '../../motor/desenho/estradas.js';
import { $set_buildCityMap, buildCityMap, refreshAutoBlock } from './cidades.js';
/* =====================================================================
   OBRAS DE VALDÓRIA (v101): parque do balão, caminho do portal e Jardim
   da Árvore dos Desejos. Entram por cima do mapa salvo, na hora de montar,
   sem apagar nada do que foi colocado pelo editor. Quando o mapa é salvo no
   editor, a marca `m101` vai junto e as obras viram peças comuns.
   ===================================================================== */
const OBRAS101 = {
  /* peças do mapa antigo que dão lugar às obras: [nome, meio, pé] */
  tira: [
    ['rcluster0', 119.6, 121.1],
    ['boulder0', 135.4, 124.9],
    ['boulder0', 135.4, 128.9],
    ['pine1', 139.4, 129.7],
    ['d:bcry1', 137.6, 118.1],
    ['d:pcry0', 141.6, 117.5],
    ['d:pcry0', 144.6, 121.5],
    ['d:bcry1', 139.6, 124.1],
    ['d:bcry1', 143.6, 125.1],
    ['mixed2', 123.4, 124.6],
    ['mixed2', 99.4, 89.6],
    ['pine2', 128.4, 126.7],
  ],
  objs: [
    // parque do balão
    ['x:en_mesa_piquenique', 97.2, 88],
    ['x:en_mesa_piquenique', 97.2, 91],
    ['x:en_carrinho_flores', 107.8, 89.6],
    ['x:ar_rosa_gigante', 93.6, 87.2, { sc: 0.8 }],
    ['x:ar_dourada', 92.2, 93.6, { sc: 0.85 }],
    ['x:lz_poste_triplo', 99.2, 95.2],
    ['x:lz_poste_triplo', 105.9, 95.3],
    ['x:pl_canteiro_redondo', 102.5, 94.2],
    ['x:en_banco_ferro', 100.1, 95.4],
    ['x:en_banco_ferro', 104.9, 95.4],
    ['x:pl_tulipas', 94.2, 90.4],
    ['x:pl_lavanda', 109, 94.6],
    // caminho do portal
    ['x:arco_dragao', 121.5, 114.4],
    ['x:lz_tocha_azul', 118.4, 119.4],
    ['x:lz_tocha_azul', 118.4, 123],
    ['x:lz_tocha_azul', 124.7, 123],
    ['x:lz_tocha_azul', 118.4, 126.6],
    ['x:lz_tocha_azul', 124.7, 126.6],
    ['x:ch_circulo_azul', 121.5, 129.6],
    ['x:en_bandeirao_roxa', 118.2, 130.2],
    ['x:en_bandeirao_roxa', 124.8, 130.2, { fl: 1 }],
    // Jardim da Árvore dos Desejos
    ['x:ar_rosa_gigante', 140, 125.4, { sc: 0.92 }],
    ['x:ponte_vermelha', 135.9, 126.15],
    ['x:portal_flores', 131.4, 125.4],
    ['x:lz_poste_cogumelo', 134.2, 121.4],
    ['x:lz_poste_cogumelo', 145.9, 121.4, { fl: 1 }],
    ['x:lz_poste_cogumelo', 135, 129.6],
    ['x:lz_poste_cogumelo', 145.2, 129.6, { fl: 1 }],
    ['x:ch_flores_rosas', 140, 125.4],
    ['x:ch_moedas', 141.4, 126.2, { sc: 0.6 }],
    ['x:es_lua', 147.2, 125.6, { sc: 0.9 }],
    ['x:en_banco_ferro', 138.2, 130.4],
    ['x:en_banco_ferro', 142, 130.4],
    ['x:pl_canteiro_rosa', 135.4, 118.6],
    ['x:pl_canteiro_azul', 144.6, 118.6],
    ['x:pl_lavanda', 131.6, 128.2],
    ['x:pl_tulipas', 148.6, 128.4],
    ['x:lz_lanternas_arvore', 140, 131.6],
  ],
};
function obras101(M) {
  const W = M.W,
    em = o => {
      const b = objBox(o);
      return [b.cx / 32, b.foot / 32];
    },
    bl = (o, v) => {
      for (const [x, y] of objFoot(o)) if (x >= 0 && y >= 0 && x < W && y < M.H) M.blk[y * W + x] = v;
    };
  const semEst = (x, y) => {
      for (const [i, j] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ])
        M.es[(y * 2 + j) * W * 2 + x * 2 + i] = 0;
    },
    chao = M.fl[121 * W + 127],
    pinta = (f, x, y) => {
      M.fl[y * W + x] = f ? FLOORS[f].i + 1 : chao;
      semEst(x, y);
      M.blk[y * W + x] = 0;
    };
  M.objs = M.objs.filter(o => {
    if (!OBRAS101.tira.some(t => t[0] === o.s)) return true;
    const [x, y] = em(o),
      f = !OBRAS101.tira.some(t => t[0] === o.s && Math.abs(t[1] - x) < 0.3 && Math.abs(t[2] - y) < 0.3);
    if (!f) bl(o, 0);
    return f;
  });
  /* caminho do portal */
  for (let y = 110; y <= 131; y++)
    for (let x = y > 127 ? 118 : 119; x <= (y > 127 ? 124 : 123); x++) {
      M.fl[y * W + x] = FLOORS.laje_escura.i + 1;
      semEst(x, y);
    }
  /* parque: caminho e pracinha de tijolo */
  for (let x = 104; x <= 117; x++) for (const y of [92]) pinta('tijolo', x, y);
  for (let y = 91; y <= 95; y++)
    for (let x = 98; x <= 107; x++)
      if (((x - 102.5) / 5) ** 2 + ((y - 93) / 2.4) ** 2 <= 1) {
        M.fl[y * W + x] = FLOORS.tijolo.i + 1;
        semEst(x, y);
      }
  /* jardim: sai a pedreira; lago em anel, com a ilha da árvore no meio */
  for (let y = 116; y <= 128; y++)
    for (let x = 131; x <= 148; x++)
      if (M.fl[y * W + x] !== chao || M.es[y * 2 * W * 2 + x * 2] || M.es[(y * 2 + 1) * W * 2 + x * 2 + 1])
        pinta('', x, y);
  for (let y = 118; y <= 131; y++)
    for (let x = 130; x <= 150; x++) {
      const dx = x - 140,
        dy = y - 124.4,
        q = (a, b) => (dx / a) ** 2 + (dy / b) ** 2;
      if (q(5.9, 4.1) <= 1) pinta('agua', x, y);
      if (q(2.8, 1.9) <= 1) pinta('flores', x, y);
    }
  const E = ESTRADAS.tijolo_claro.i + 1,
    pt = a => [(140.5 + 7.1 * Math.cos(a)) * 32, (124.9 + 5.3 * Math.sin(a)) * 32];
  for (let i = 0; i < 48; i++) estLinha(M, ...pt((i * Math.PI) / 24), ...pt(((i + 1) * Math.PI) / 24), 1.5, E);
  estLinha(M, 124.4 * 32, 125 * 32, 133.6 * 32, 125 * 32, 1.8, E);
  M.nodes = M.nodes.filter(n => !(n.k === 'min' && n.x >= 132 && n.x <= 148 && n.y >= 114 && n.y <= 129));
  for (const [x, y] of [
    [212, 100],
    [216, 107],
    [212, 119],
    [220, 116],
    [217, 125],
  ])
    M.nodes.push({ k: 'min', x, y });
  for (const z of M.zonas)
    if (z.n === 'Pedreira de Cristal') {
      z.n = 'Jardim da Árvore dos Desejos';
      z.s = 'flores e lanternas';
      z.i = 'rose';
      z.r = [130, 117, 150, 131];
    }
  refreshAutoBlock(M);
  for (const [s, x, y, e] of OBRAS101.objs) {
    const S = objSrc(s);
    if (!S) continue;
    const r = S.r,
      chao = chaoObj(s),
      o = {
        s,
        x: Math.round(x * 32 - r[2] / 2),
        y: Math.round(chao ? y * 32 - r[3] / 2 : y * 32 - r[3]),
        by: Math.round(y * 32),
        ...e,
      };
    M.objs.push(o);
    if (!chao) bl(o, 1);
  }
  /* a ponte e o caminho ficam livres para andar */
  for (let x = 124; x <= 139; x++)
    for (const y of [124, 125])
      if (x < 138) {
        M.blk[y * W + x] = 0;
        if (y === 125 && M.fl[y * W + x] === FLOORS.agua.i + 1) M.fl[y * W + x] = FLOORS.deque.i + 1;
      }
  for (let y = 110; y <= 128; y++) for (let x = 120; x <= 122; x++) M.blk[y * W + x] = 0;
  refreshAutoBlock(M);
  M.water = (M.def.agua || []).map(a => [a[0], a[1]]);
  for (let i = 0; i < W * M.H; i++) if (M.fl[i] && FLOOR_LIST[M.fl[i] - 1].agua) M.water.push([i % W, (i / W) | 0]);
  M._esV = null;
  M.def.m101 = 1;
  M.def.coleta = M.nodes;
  luzesObj(M);
  if (!MINI.pula) buildCityMini(M);
  return M;
}
{
  const b0 = buildCityMap;
  $set_buildCityMap(function (def) {
    if (!(def.id === 'nevalia' && !def.m101)) return b0(def);
    let M;
    MINI.pula++;
    try {
      M = b0(def);
    } finally {
      MINI.pula--;
    }
    return obras101(M);
  });
}
