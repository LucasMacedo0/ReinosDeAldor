/* Baú do acampamento, portal instável e lápides. Desenho simples, só do que está na tela. */
import { T } from '../../core/util.js';
import { MAP, now, camX, camY, vw, vh } from '../../core/estado.js';
import { ARREDOR } from './arredores-estado.js';

const naTela = q => {
  const x = q.x * T + 16,
    y = q.y * T + 26;
  return x > camX - 120 && x < camX + vw + 120 && y > camY - 140 && y < camY + vh + 140 ? [x, y] : null;
};
function drawArredores(c) {
  if (ARREDOR.sobre) ARREDOR.sobre(c); // a Torre usa para o andar escuro
  if (!MAP || MAP.kind !== 'city' || MAP.inside || MAP.arena) return;
  const A = ARREDOR;
  if (A.cemiterio && naTela(A.cemiterio)) {
    const [x, y] = naTela(A.cemiterio);
    for (const [dx, dy] of [
      [-110, -30],
      [-60, -70],
      [20, -80],
      [90, -50],
      [110, 20],
      [-100, 40],
      [50, 55],
    ]) {
      c.fillStyle = 'rgba(0,0,0,.3)';
      c.beginPath();
      c.ellipse(x + dx, y + dy + 2, 13, 5, 0, 0, 7);
      c.fill();
      c.fillStyle = '#767c86';
      c.beginPath();
      c.moveTo(x + dx - 9, y + dy);
      c.lineTo(x + dx - 9, y + dy - 16);
      c.arc(x + dx, y + dy - 16, 9, Math.PI, 0);
      c.lineTo(x + dx + 9, y + dy);
      c.fill();
      c.fillStyle = '#4a4f58';
      c.fillRect(x + dx - 1.5, y + dy - 21, 3, 11);
      c.fillRect(x + dx - 5, y + dy - 18, 10, 3);
    }
  }
  if (A.bau && naTela(A.bau)) {
    const [x, y] = naTela(A.bau);
    c.fillStyle = 'rgba(0,0,0,.35)';
    c.beginPath();
    c.ellipse(x, y + 2, 22, 8, 0, 0, 7);
    c.fill();
    c.fillStyle = '#7a4a22';
    c.fillRect(x - 18, y - 18, 36, 20);
    c.fillStyle = '#935d2c';
    c.beginPath();
    c.ellipse(x, y - 18, 18, 10, 0, Math.PI, 0);
    c.fill();
    c.fillStyle = '#e8b93c';
    c.fillRect(x - 18, y - 19, 36, 3);
    c.fillRect(x - 3, y - 20, 6, 10);
    if (A.bau.aberto) {
      c.strokeStyle = `rgba(255,224,130,${0.5 + 0.3 * Math.sin(now / 200)})`;
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(x, y - 8, 28, 20, 0, 0, 7);
      c.stroke();
    }
  }
  if (A.portal && naTela(A.portal)) {
    const [x, y0] = naTela(A.portal),
      y = y0 - 42;
    c.save();
    c.fillStyle = 'rgba(40,6,70,.85)';
    c.beginPath();
    c.ellipse(x, y, 26, 44, 0, 0, 7);
    c.fill();
    c.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      c.strokeStyle = ['#c58cff', '#ff5ad0', '#7a5cff', '#ffffff'][i];
      c.beginPath();
      const a = now / (260 + i * 90) + i * 1.7;
      c.ellipse(x, y, 26 - i * 5, 44 - i * 9, 0, a, a + 4.2);
      c.stroke();
    }
    c.restore();
  }
}

export { drawArredores };
