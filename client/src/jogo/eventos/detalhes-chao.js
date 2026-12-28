/* =====================================================================
   CHÃO DOS EVENTOS (v162) — pedras soltas, cascalho, rachaduras e enfeites
   pintados uma vez só por cima do chão pronto. Nada disso bloqueia ninguém:
   o que tem corpo continua no mapa que o servidor também usa.
   ===================================================================== */
import { drawObj, objSrc } from '../../motor/desenho/objetos.js';
import { pedra } from '../dungeon/cavernas.js';

/* o que combina com cada lugar. cor = pedra; grao = cascalho; ch = enfeites; n = quantos de cada por 100 quadros */
const JEITO = {
  bosque: {
    cor: [112, 112, 100],
    grao: ['#6b5a3c', '#8a8a78'],
    ch: ['ch_folhas', 'ch_folhas_verdes', 'ch_flores_brancas', 'ch_pedrinhas'],
  },
  praia: { cor: [168, 146, 112], grao: ['#d8c090', '#f0e4c4'], ch: ['ch_pedrinhas'] },
  neve: { cor: [128, 150, 176], grao: ['#ffffff', '#c4d8ec'], ch: ['ch_pedrinhas', 'ch_ossos'] },
  ruinas: {
    cor: [104, 102, 112],
    grao: ['#6a6a72', '#8c8a7c'],
    ch: ['ch_rachadura', 'ch_ossos', 'ch_pedrinhas', 'ch_folhas_verdes', 'ch_teia'],
  },
  cinza: { cor: [78, 56, 50], grao: ['#2a1c18', '#8a3a1c'], ch: ['ch_ossos', 'ch_rachadura', 'ch_pedrinhas'] },
  castelo: { cor: [92, 88, 104], grao: ['#5a5668', '#8a8494'], ch: ['ch_rachadura', 'ch_pedrinhas'] },
  muralha: { cor: [116, 110, 100], grao: ['#6a5a44', '#8c8678'], ch: ['ch_ossos', 'ch_rachadura', 'ch_pedrinhas'] },
};
/* bando de pedras: uma grande e algumas miúdas em volta */
function monte(g, R, x, y, r, cor) {
  const tom = k => `rgb(${cor.map(v => Math.min(255, v * k) | 0)})`,
    n = 2 + ((R() * 4) | 0);
  for (let i = 0; i < n; i++)
    pedra(g, R, x + (R() - 0.5) * r * 5, y + (R() - 0.5) * r * 2.6, r * (0.35 + R() * 0.4), tom(0.75 + R() * 0.4));
  pedra(g, R, x, y, r, tom(0.95));
}
/* tema; x0,y0,x1,y1 = área em pixels; livre(x, y) = pode pintar aqui; pes = [[x, y], …] pés de objetos, onde junta mais pedra */
function detalhaChao(g, R, tema, [x0, y0, x1, y1], { livre = () => true, pes = [], q = 1 } = {}) {
  const J = JEITO[tema];
  if (!J) return;
  const area = ((x1 - x0) * (y1 - y0)) / 102400, // de 100 em 100 quadros
    ponto = () => [x0 + R() * (x1 - x0), y0 + R() * (y1 - y0)];
  g.save();
  for (let i = 0; i < area * 26 * q; i++) {
    const [x, y] = ponto();
    if (!livre(x, y)) continue;
    const r = 0.8 + R() * 1.9;
    g.globalAlpha = 0.7;
    g.fillStyle = 'rgba(0,0,0,.4)';
    g.beginPath();
    g.ellipse(x + 0.6, y + 0.9, r, r * 0.7, 0, 0, 7);
    g.fill();
    g.fillStyle = J.grao[(R() * J.grao.length) | 0];
    g.beginPath();
    g.ellipse(x, y, r, r * 0.7, 0, 0, 7);
    g.fill();
  }
  for (let i = 0; i < area * 0.9 * q; i++) {
    const [x, y] = ponto(),
      s = 'x:' + J.ch[(R() * J.ch.length) | 0],
      S = objSrc(s);
    if (!S || !S.r || !livre(x, y) || !livre(x - 40, y) || !livre(x + 40, y)) continue;
    g.globalAlpha = 0.82;
    drawObj(g, { s, x: x - S.r[2] / 2, y: y - S.r[3] / 2 });
  }
  g.globalAlpha = 1;
  for (let i = 0; i < area * 1.3 * q; i++) {
    const [x, y] = ponto();
    if (livre(x, y)) monte(g, R, x, y, 3.5 + R() * 4.5, J.cor);
  }
  for (const [x, y] of pes)
    if (R() < 0.55) monte(g, R, x + (R() < 0.5 ? -1 : 1) * (16 + R() * 14), y + R() * 6 - 2, 3 + R() * 4, J.cor);
  g.restore();
}

export { detalhaChao, monte };
