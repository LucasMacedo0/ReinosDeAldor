import '../../dados/falas.js'; // ordem de carga
import { T } from '../../core/util.js';
import { objBox, objSrc } from '../../motor/desenho/objetos.js';
import { $set_getCity, getCity, CITIES, cityOverrides } from './cidades.js';
import { CID46 } from '../../dados/cidades/enfeites.js';
import { poeFalas } from '../../dados/falas.js';
/* =====================================================================
   NEVÁLIA, CIDADE PRINCIPAL (v46)
   · todos começam no centro de Valdória, com fantoches de treino por perto
   · os NPCs da Vila Aurora também ficam em Valdória (e continuam em Aurora)
   · a mineira Durga leva às minas, no lugar da vendedora de minérios
   · estátuas grandes e enfeites nas três cidades (dados em js/data/cidades46.js)
   Vale também para as cidades salvas no editor do ADM: o que falta é somado uma
   vez só (def.x46), então o que o ADM mover ou apagar depois fica como ele deixou.
   ===================================================================== */
const CIDADE_INICIAL = 'nevalia';
/* id do NPC da Aurora → onde fica em Valdória [x, y, olhando para] */
const NEV_NPCS = {
  // praça: só quem recebe o jogador
  lia: [127, 105, 2],
  mirela: [124, 99, 0],
  noel: [117, 100, 0],
  bardo: [114, 107, 0],
  davi: [121, 113, 3],
  // rua do oeste: poções, magia e móveis
  tobias: [106, 102, 0],
  lira: [99, 107, 1],
  edrin: [92, 102, 0],
  merlo: [84, 106, 0],
  samir: [74, 105, 0],
  bruno: [98, 101, 0],
  // rua do leste: forja, joias, comida e a taverna do Hiro
  brasa: [131, 113, 0],
  safira: [137, 101, 0],
  hiro: [146, 102, 0],
  marta: [152, 106, 0],
  amelia: [160, 102, 0],
  drago: [168, 106, 0],
  zuri: [144, 109, 1],
  // norte, perto dos monumentos: pets e visual
  kaia: [108, 90, 0],
  elandra: [126, 88, 0],
  salma: [96, 88, 0],
  petra: [140, 86, 0],
  // sul: portal das dungeons, armas e mina
  valeria: [125, 131, 2],
  gorim: [115, 130, 3],
  otavio: [129, 137, 0],
  rosa: [107, 137, 0],
  vesna: [98, 135, 0],
  jonas: [88, 141, 0],
  bento: [140, 117, 0],
  orvalho: [84, 120, 0],
  // lago
  garca: [116, 118, 2],
  tome: [104, 127, 0],
  ciro: [30, 168, 0],
  malakar: [50, 41, 0],
  nix: [40, 45, 0],
  eco: [54, 36, 0],
};
/* NPCs que já eram de Valdória e estavam amontoados na praça: [de onde, para onde] */
const NEV_MUDA = {
  bjorn: [
    [121, 105],
    [123, 105],
    [132, 98],
  ],
  frida: [[116, 99], null, [102, 92]],
};
const NEV_FANTOCHES = [
  [113, 110],
  [115, 110],
  [117, 110],
  [125, 110],
  [127, 110],
];
/* o ADM mudou os objetos desta cidade? */
function igualObjs(ov, id) {
  try {
    const n = L => (L.oz ? L.oz.v.length / 5 : (L.objs || []).length);
    return n(ov) === n(CITIES[id]);
  } catch (e) {
    return false;
  }
}
function cidadeExtra(d) {
  if (!d) return d;
  if (d.x46 || window.semExtra46) {
    poeFalas(d);
    return d;
  }
  d.x46 = 1;
  const X = CID46[d.id],
    W = d.W;
  const bl = (d.bloqueio || []).map(r => r.split('')),
    livre = (x, y) => bl[y] && bl[y][x] !== '1' && bl[y][x] != null;
  if (X && d.W === 240 && d.H === 200) {
    const L = [];
    for (let i = 0; i < X.o.length; i += 4)
      L.push({ s: X.n[X.o[i]], x: X.o[i + 1], y: X.o[i + 2], by: X.o[i + 2] + X.o[i + 3] });
    const ov = cityOverrides()[d.id],
      ok = !(ov && ov.ger === d.ger && !igualObjs(ov, d.id)); // cidade mudada pelo ADM: não põe enfeite por cima do trabalho dele
    if (ok) {
      const MOLE =
          /^(oak|pine|tall|big|maple|apple|cherry|xtree|bush|flowering|tgrass|mixed|boulder|mboulder|rcluster|rock|flower|planted)|^x:(ch_folhas|ch_flores|ch_petalas|ch_pedrinhas|ch_ossos|cogumelo|toco|tronco)/,
        Zs = d.id === 'nevalia' ? [...X.z, [112, 108, 129, 113]] : X.z,
        na = (x, y) => Zs.some(z => x >= z[0] && x <= z[2] && y >= z[1] && y <= z[3]);
      d.objs = d.objs.filter(o => {
        if (!MOLE.test(o.s)) return true;
        const S = objSrc(o.s);
        if (!S) return true;
        return !na(Math.floor((o.x + S.r[2] / 2) / T), Math.floor((o.y + S.r[3] - 6) / T));
      });
      for (const [x0, y0, x1, y1] of Zs)
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (bl[y] && bl[y][x] === '1') bl[y][x] = '0';
      d.objs.push(...L);
      for (const i of X.b) {
        const x = i % W,
          y = (i / W) | 0;
        if (bl[y] && bl[y][x] != null) bl[y][x] = '1';
      }
      const P0 = [];
      for (let y = 0; y < d.H; y++) P0.push((d.piso[y] || '').padEnd(W, ' ').split(''));
      for (const [x0, y0, x1, y1] of X.f) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) P0[y][x] = X.p;
      d.piso = P0.map(r => r.join('').replace(/\s+$/, ''));
    }
  }
  if (d.id === 'nevalia') {
    d.nivel = 1;
    d.sub = 'A capital do norte';
    d.desc = 'A cidade principal. Tem todas as lojas, forja, pets, mina e o portal das dungeons.';
    d.inicio = [121, 108];
    d.fantoches = [...NEV_FANTOCHES, ...(d.fantoches || [])];
    const ov = cityOverrides().aurora,
      src = new Map([...((CITIES.aurora && CITIES.aurora.npcs) || []), ...((ov && ov.npcs) || [])].map(n => [n.id, n])),
      oc = new Set((d.npcs || []).map(n => n.x + ',' + n.y)),
      tem = new Set((d.npcs || []).map(n => n.id));
    const longe = (x, y) =>
      ![...oc].some(k => {
        const [a, b] = k.split(',').map(Number);
        return Math.max(Math.abs(a - x), Math.abs(b - y)) < 4;
      });
    /* não deixa ninguém atrás de árvore, estátua ou casa */
    const caixas = d.objs
        .map(o => {
          const b = objBox(o);
          return b && b.h > 44
            ? [b.cx - (b.lw || b.w) / 2 - 10, b.cx + (b.lw || b.w) / 2 + 10, b.y, o.by ?? b.foot]
            : null;
        })
        .filter(Boolean),
      tapado = (x, y) => {
        const X = x * T + 16,
          Y = y * T + 28;
        return caixas.some(q => X > q[0] && X < q[1] && q[3] > Y && Y - 34 > q[2] - 10);
      };
    const acha = (x, y) => {
      for (const perto of [0, 1])
        for (let r = 0; r < 9; r++)
          for (let b = -r; b <= r; b++)
            for (let a = -r; a <= r; a++)
              if (
                Math.max(Math.abs(a), Math.abs(b)) === r &&
                (perto || (longe(x + a, y + b) && !tapado(x + a, y + b))) &&
                livre(x + a, y + b) &&
                livre(x + a, y + b + 1) &&
                !oc.has(`${x + a},${y + b}`)
              )
                return [x + a, y + b];
      return [x, y];
    };
    const br = (d.npcs || []).find(n => n.fn === 'loja' && n.shop === 'minerios'),
      du = src.get('durga');
    d.npcs = (d.npcs || []).filter(n => !(n.fn === 'loja' && n.shop === 'minerios')); // em Valdória ninguém vende minério
    if (du && !tem.has('durga')) {
      const p = br ? [br.x, br.y] : [206, 106];
      d.npcs.push({ ...du, x: p[0], y: p[1], dir: 0 });
    }
    for (const id in NEV_MUDA) {
      const n = d.npcs.find(q => q.id === id),
        [a, b, p] = NEV_MUDA[id];
      if (n && [a, b].some(q => q && n.x === q[0] && n.y === q[1])) {
        oc.delete(n.x + ',' + n.y);
        const z = acha(...p);
        n.x = z[0];
        n.y = z[1];
        oc.add(z + '');
      }
    }
    for (const id in NEV_NPCS) {
      const n = src.get(id);
      if (!n || tem.has(id)) continue;
      const [x, y, dir] = NEV_NPCS[id],
        p = acha(x, y);
      oc.add(p + '');
      d.npcs.push({ ...n, x: p[0], y: p[1], dir });
    }
  }
  {
    const i = (d.npcs || []).findIndex(n => n.id === 'lia');
    if (i > 0) d.npcs.unshift(...d.npcs.splice(i, 1));
  }
  d.bloqueio = bl.map(r => r.join(''));
  poeFalas(d);
  return d;
}
{
  const g0 = getCity;
  $set_getCity(function (id) {
    return cidadeExtra(g0(id));
  });
}

export { CIDADE_INICIAL };
