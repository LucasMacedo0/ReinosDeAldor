import './obras-arredores.js'; // ordem de carga: por último, com o mapa já montado
import { T } from '../../core/util.js';
import { objBox, objFoot, chaoObj } from '../../motor/desenho/objetos.js';
import { ROTAS } from './rotas.js';
import { $set_buildCityMap, buildCityMap, CITIES, $set_cityFromMap, cityFromMap } from './cidades.js';
/* =====================================================================
   PASSAGEM DAS CIDADES (v171) — o que barra o passo combina com o que se vê.
   · Quadro barrado sem nada desenhado em cima (casa que mudou de lugar ou
     de tamanho) volta a ser chão: eram as "paredes invisíveis" na grama.
   · Casa, pedra, barraca e fonte que davam para atravessar barram na base.
   O desenho da cidade não muda, e o editor continua salvando o mapa original.
   ===================================================================== */
const SOLIDO =
    /^(house|temple|boulder|mboulder|rcluster|fountain|stall|well|x:(casa_|sobrado|cabana|capela|ferraria|celeiro|iglu|iurta|barraca|guarita|cristal_gigante|fonte_|tenda))/,
  FINO =
    /^(pine|oak|maple|cherry|apple|tall|big\d|xtree|mixed|bush|flowering|tgrass|planted|potted|lamp|x:(varal|poste|lz_|lanterna|estandarte|ar_|pl_|vagalumes|cerca_viva|balanco|tocha))/,
  CASA = /^(house|x:casa_|x:sobrado|x:capela|x:cabana)/,
  PEDRA = /^(boulder|mboulder|rcluster|fountain|stall|well|x:(iglu|cristal_gigante|fonte_|guarita))/,
  D8 = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ];

/* os quadros ("L") podem fechar sem separar o que está em volta? Olha só a vizinhança: conferir o mapa inteiro pesaria no celular */
function naoFecha(M, L) {
  const W = M.W,
    barra = (x, y) => x < 1 || y < 1 || x >= W - 1 || y >= M.H - 1 || M.blk[y * W + x] === 1 || M.auto[y * W + x] === 1,
    X = L.map(q => q[0]),
    Y = L.map(q => q[1]),
    x0 = Math.min(...X) - 4,
    x1 = Math.max(...X) + 4,
    y0 = Math.min(...Y) - 4,
    y1 = Math.max(...Y) + 4,
    novo = new Set(L.map(([x, y]) => y * W + x)),
    volta = [];
  for (const [x, y] of L)
    for (const [i, j] of D8) if (!barra(x + i, y + j) && !novo.has((y + j) * W + x + i)) volta.push([x + i, y + j]);
  if (!volta.length) return false;
  const anda = fechado => {
    const V = new Set([volta[0][1] * W + volta[0][0]]),
      q = [volta[0]];
    while (q.length) {
      const [x, y] = q.pop();
      for (let d = 0; d < 4; d++) {
        const a = x + D8[d][0],
          b = y + D8[d][1],
          k = b * W + a;
        if (a < x0 || a > x1 || b < y0 || b > y1 || V.has(k) || barra(a, b) || (fechado && novo.has(k))) continue;
        V.add(k);
        q.push([a, b]);
      }
    }
    return V;
  };
  const antes = anda(false),
    depois = anda(true);
  return volta.every(([x, y]) => !antes.has(y * W + x) || depois.has(y * W + x));
}

function ajusta(M) {
  const W = M.W,
    H = M.H,
    B0 = M.blk.slice(),
    coberto = new Uint8Array(W * H),
    guarda = new Uint8Array(W * H),
    reserva = (x, y, r) => {
      for (let j = -r; j <= r; j++)
        for (let i = -r; i <= r; i++)
          if (x + i >= 0 && y + j >= 0 && x + i < W && y + j < H) guarda[(y + j) * W + x + i] = 1;
    };
  /* quem precisa de lugar: gente (e o caminho de cada um), portais, coleta, saídas e o começo */
  const pares = v => {
    if (!Array.isArray(v)) return void (v && typeof v === 'object' && Object.values(v).forEach(pares));
    if (v.length >= 2 && Number.isInteger(v[0]) && Number.isInteger(v[1])) reserva(v[0], v[1], 0);
    v.forEach(q => q && typeof q === 'object' && pares(q));
  };
  for (const n of M.npcs || []) {
    reserva(n.x, n.y, 1);
    pares(n);
  }
  for (const n of [...(M.nodes || []), ...(M.portals || []), ...(M.saidas || []), ...(M.qp || [])])
    reserva(n.x, n.y, 1);
  if (M.portal) reserva(M.portal.tx, M.portal.ty, 3);
  reserva(M.start[0], M.start[1], 2);

  const solidos = [],
    portas = [];
  for (const o of M.objs) {
    if (chaoObj(o.s)) continue;
    const b = objBox(o),
      pes = objFoot(o),
      /* árvore, poste e varal só ocupam o pé; a copa passa por cima de quem anda */
      fino = FINO.test(o.s),
      xa = Math.max(0, Math.floor((b.x + 8) / T)),
      xb = Math.min(W - 1, Math.floor((b.x + b.w - 8) / T)),
      ya = Math.max(0, Math.floor((b.y + 6) / T)),
      yb = Math.min(H - 1, Math.floor((b.foot + 6) / T));
    if (!fino) for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) coberto[y * W + x] = 1;
    for (const [x, y] of pes) if (x >= 0 && y >= 0 && x < W && y < H) coberto[y * W + x] = 1;
    if (SOLIDO.test(o.s)) solidos.push(o);
    if (CASA.test(o.s)) {
      const x = Math.floor(b.cx / T),
        y = Math.round((o.by ?? b.foot) / T);
      if (y < H - 2) portas.push([x, y]);
    }
  }
  for (const [x, y] of portas) guarda[y * W + x] = 1;
  /* 1. parede invisível vira chão */
  for (let y = 5; y < H - 5; y++)
    for (let x = 5; x < W - 5; x++) {
      const i = y * W + x;
      if (M.blk[i] === 1 && !coberto[i] && !M.auto[i] && !guarda[i]) M.blk[i] = 0;
    }
  /* 2. o que é sólido barra na base: duas fileiras nas casas, a peça inteira nas pedras */
  for (const o of solidos) {
    const F = objFoot(o),
      base = Math.max(...F.map(q => q[1])),
      L = F.filter(
        ([x, y]) =>
          x > 1 &&
          y > 1 &&
          x < W - 2 &&
          y < H - 2 &&
          (PEDRA.test(o.s) || y >= base - 1) &&
          !guarda[y * W + x] &&
          !M.auto[y * W + x] &&
          M.blk[y * W + x] !== 1,
      );
    if (L.length && naoFecha(M, L)) for (const [x, y] of L) M.blk[y * W + x] = 1;
  }
  /* 3. porta de casa que estava tapada: abre se der para chegar nela pela frente */
  const pes = new Set();
  for (const o of solidos) for (const [x, y] of objFoot(o)) pes.add(y * W + x);
  for (const [x, y] of portas) {
    const i = y * W + x;
    if (M.blk[i] === 1 && !pes.has(i) && !M.auto[i] && M.blk[i + W] !== 1 && !M.auto[i + W]) M.blk[i] = 0;
  }
  M._blk0 = B0;
  M._blk1 = M.blk.slice();
  M.doors = null;
  return M;
}
{
  const b0 = buildCityMap;
  $set_buildCityMap(function (def) {
    const M = b0(def);
    return def.id !== 'casa' && (CITIES[def.id] || ROTAS[def.id]) && !M.inside ? ajusta(M) : M;
  });
  /* ao salvar no editor vai o que o ADM desenhou: o ajuste é refeito toda vez que o mapa abre */
  const c0 = cityFromMap;
  $set_cityFromMap(function (M) {
    if (!M._blk0) return c0(M);
    const agora = M.blk;
    M.blk = agora.map((v, i) => (v === M._blk1[i] ? M._blk0[i] : v));
    try {
      return c0(M);
    } finally {
      M.blk = agora;
    }
  });
}
