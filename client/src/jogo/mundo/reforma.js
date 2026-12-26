/* v113: praça central maior, campo de fantoches e mais casas nas três cidades.
   Entra por cima do mapa que já existe (inclusive o salvo pelo editor): só tira e põe o que está na lista,
   o resto fica como está. Depois de salva pelo editor, a cidade leva a marca "reforma" e não recebe de novo. */
import { REFORMA } from '../../dados/cidades/reforma-dados.js';
import { getCity, $set_getCity } from './cidades.js';
import { estDec, estEnc, estMigra } from '../../motor/desenho/estradas.js';

const chave = (s, x, y) => s + ',' + Math.round(x) + ',' + Math.round(y);

/* troca trechos de linhas de texto */
function trechos(linhas, lista, W, H, vazio) {
  const L = [];
  for (let y = 0; y < H; y++) L.push((linhas[y] || '').padEnd(W, vazio).split(''));
  for (const [y, x, n, v] of lista) L[y].fill(v, x, x + n);
  return L.map(l => l.join(''));
}

function reforma(d) {
  const R = d && REFORMA[d.id];
  if (!R || d.reforma || d.W !== 240 || d.H !== 200) return d;
  const sai = new Map();
  for (let i = 0; i < R.t.length; i += 3) {
    const k = chave(R.n[R.t[i]], R.t[i + 1], R.t[i + 2]);
    sai.set(k, (sai.get(k) || 0) + 1);
  }
  let achou = 0;
  const objs = d.objs.filter(o => {
    const k = chave(o.s, o.x, o.y),
      n = sai.get(k);
    if (!n) return true;
    sai.set(k, n - 1);
    achou++;
    return false;
  });
  /* mapa muito diferente do que foi desenhado: não mexe */
  if (achou < (R.t.length / 3) * 0.8) return d;
  estMigra(d);
  for (const [s, x, y, pe, extra] of R.a) objs.push({ ...extra, s: R.n[s], x, y, by: y + pe });
  d.objs = objs;
  d.piso = trechos(d.piso, R.p, d.W, d.H, ' ');
  d.bloqueio = trechos(d.bloqueio, R.b, d.W, d.H, '0');
  const es = estDec(d.estrada, d.W, d.H),
    W2 = d.W * 2;
  for (const [y, x, n, v] of R.e) {
    const val = v === '.' ? 0 : estDec([v], 1, 1)[0];
    es.fill(val, y * W2 + x, y * W2 + x + n);
  }
  d.estrada = estEnc(es, d.W, d.H);
  for (const [id, x, y] of R.m) {
    const n = d.npcs.find(q => q.id === id);
    if (n) Object.assign(n, { x, y });
  }
  if (R.f) d.fantoches = R.f.map(f => [...f]);
  const listas = [d.luzes, d.chamas, d.fumacas];
  const movidas = R.l.map(([k, x, y, nx, ny]) => [
    (listas[k] || []).find(l => Math.round(l.x) === x && Math.round(l.y) === y),
    nx,
    ny,
  ]);
  for (const [l, x, y] of movidas) if (l) Object.assign(l, { x, y });
  const praca = d.id === 'nevalia' && d.zonas.find(z => z.n === 'Praça da Fogueira');
  if (praca) praca.r = [92, 94, 148, 116];
  d.reforma = 1;
  return d;
}
{
  const g0 = getCity;
  $set_getCity(function (id) {
    return reforma(g0(id));
  });
}

export { reforma };
