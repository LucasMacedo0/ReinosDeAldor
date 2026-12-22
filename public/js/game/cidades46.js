/* =====================================================================
   NEVÁLIA, CIDADE PRINCIPAL (v46)
   · todos começam no centro de Nevália, com fantoches de treino por perto
   · os NPCs da Vila Aurora também ficam em Nevália (e continuam em Aurora)
   · a mineira Durga leva às minas, no lugar da vendedora de minérios
   · estátuas grandes e enfeites nas três cidades (dados em js/data/cidades46.js)
   Vale também para as cidades salvas no editor do ADM: o que falta é somado uma
   vez só (def.x46), então o que o ADM mover ou apagar depois fica como ele deixou.
   ===================================================================== */
const CIDADE_INICIAL = 'nevalia';
/* id do NPC da Aurora → onde fica em Nevália [x, y, olhando para] */
const NEV_NPCS = {
  mirela: [124, 100, 0], noel: [118, 100, 0], tobias: [114, 96, 0], lira: [117, 95, 0], elandra: [125, 95, 0], brasa: [128, 96, 0], valeria: [130, 100, 2], kaia: [113, 100, 3], bruno: [110, 104, 0],
  gorim: [108, 105, 0], edrin: [105, 105, 0], vesna: [102, 105, 0], rosa: [99, 105, 0], safira: [134, 105, 0], marta: [139, 105, 0], bento: [142, 105, 0], hiro: [146, 105, 0], otavio: [149, 105, 0],
  salma: [108, 110, 1], merlo: [105, 110, 1], orvalho: [102, 110, 1], petra: [99, 110, 1], zuri: [139, 110, 1], jonas: [142, 110, 1], amelia: [145, 110, 1], drago: [148, 110, 1], garca: [114, 118, 2], tome: [111, 125, 2],
  bardo: [116, 104, 0], samir: [96, 111, 1], lia: [127, 106, 2], davi: [118, 108, 3], ciro: [30, 168, 0], malakar: [50, 41, 0], nix: [40, 45, 0], eco: [54, 36, 0],
};
const NEV_FANTOCHES = [[113, 110], [115, 110], [117, 110], [125, 110], [127, 110]];
/* o ADM mudou os objetos desta cidade? */
function igualObjs(ov, id) { try { const n = L => L.oz ? L.oz.v.length / 5 : (L.objs || []).length; return n(ov) === n(CITIES[id]) } catch (e) { return false } }
function cidadeExtra(d) {
  if (!d || d.x46 || window.semExtra46) return d; d.x46 = 1; const X = CID46[d.id], W = d.W;
  const bl = (d.bloqueio || []).map(r => r.split('')), livre = (x, y) => bl[y] && bl[y][x] !== '1' && bl[y][x] != null;
  if (X && d.W === 240 && d.H === 200) {
    const L = []; for (let i = 0; i < X.o.length; i += 4) L.push({ s: X.n[X.o[i]], x: X.o[i + 1], y: X.o[i + 2], by: X.o[i + 2] + X.o[i + 3] });
    const ov = cityOverrides()[d.id], ok = !(ov && ov.ger === d.ger && !igualObjs(ov, d.id));   // cidade mudada pelo ADM: não põe enfeite por cima do trabalho dele
    if (ok) { const MOLE = /^(oak|pine|tall|big|maple|apple|cherry|xtree|bush|flowering|tgrass|mixed|boulder|mboulder|rcluster|rock|flower|planted)|^x:(ch_folhas|ch_flores|ch_petalas|ch_pedrinhas|ch_ossos|cogumelo|toco|tronco)/, Zs = d.id === 'nevalia' ? [...X.z, [112, 108, 129, 113]] : X.z, na = (x, y) => Zs.some(z => x >= z[0] && x <= z[2] && y >= z[1] && y <= z[3]);
      d.objs = d.objs.filter(o => { if (!MOLE.test(o.s)) return true; const S = objSrc(o.s); if (!S) return true; return !na(Math.floor((o.x + S.r[2] / 2) / T), Math.floor((o.y + S.r[3] - 6) / T)) });
      for (const [x0, y0, x1, y1] of Zs) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (bl[y] && bl[y][x] === '1') bl[y][x] = '0'; d.objs.push(...L); for (const i of X.b) { const x = i % W, y = i / W | 0; if (bl[y] && bl[y][x] != null) bl[y][x] = '1' }
      const P0 = []; for (let y = 0; y < d.H; y++) P0.push((d.piso[y] || '').padEnd(W, ' ').split('')); for (const [x0, y0, x1, y1] of X.f) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) P0[y][x] = X.p; d.piso = P0.map(r => r.join('').replace(/\s+$/, '')) }
  }
  if (d.id === 'nevalia') {
    d.nivel = 1; d.sub = 'A capital do norte'; d.desc = 'A cidade principal de Aldor: todos os mestres, lojas, forja, pets, mina e o portal das dungeons.'; d.inicio = [121, 108]; d.fantoches = [...NEV_FANTOCHES, ...(d.fantoches || [])];
    const ov = cityOverrides().aurora, src = new Map([...((CITIES.aurora && CITIES.aurora.npcs) || []), ...((ov && ov.npcs) || [])].map(n => [n.id, n])), oc = new Set((d.npcs || []).map(n => n.x + ',' + n.y)), tem = new Set((d.npcs || []).map(n => n.id));
    const acha = (x, y) => { for (let r = 0; r < 9; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (Math.max(Math.abs(a), Math.abs(b)) === r && livre(x + a, y + b) && livre(x + a, y + b + 1) && !oc.has(`${x + a},${y + b}`)) return [x + a, y + b]; return [x, y] };
    const br = (d.npcs || []).find(n => n.fn === 'loja' && n.shop === 'minerios'), du = src.get('durga'); d.npcs = (d.npcs || []).filter(n => !(n.fn === 'loja' && n.shop === 'minerios'));   // em Nevália ninguém vende minério
    if (du && !tem.has('durga')) { const p = br ? [br.x, br.y] : [206, 106]; d.npcs.push({ ...du, x: p[0], y: p[1], dir: 0 }) }
    for (const id in NEV_NPCS) { const n = src.get(id); if (!n || tem.has(id)) continue; const [x, y, dir] = NEV_NPCS[id], p = acha(x, y); oc.add(p + ''); d.npcs.push({ ...n, x: p[0], y: p[1], dir }) }
    const bj = d.npcs.find(n => n.id === 'bjorn'); if (bj && bj.x === 121 && bj.y === 105) bj.x = 123;
  }
  d.bloqueio = bl.map(r => r.join('')); return d;
}
{ const g0 = getCity; getCity = function (id) { return cidadeExtra(g0(id)) } }
