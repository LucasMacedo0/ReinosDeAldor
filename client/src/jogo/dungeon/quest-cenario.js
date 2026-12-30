/* =====================================================================
   CENÁRIO DAS QUESTS (v175) — cada portal do Santuário é um lugar próprio:
   jardim, areia, navio, relógio, pico, vulcão, ninho, cidadela, espelhos e
   trono. A planta das salas está em dados/chefes.js (o servidor usa a
   mesma); aqui fica só o desenho: piso, beirada, o que existe em volta, os
   objetos e o que se mexe.
   Quase tudo é pintado uma vez, ao entrar. Por quadro sobram o fundo de
   quem está solto no ar e poucas peças em movimento.
   ===================================================================== */
import { T, clamp, pick } from '../../core/util.js';
import { A, MAP, now, camX, camY, vw, vh } from '../../core/estado.js';
import { FLOORS } from '../../dados/pisos.js';
import { $set_drawGround, drawGround, pisoIm, telaChao, texPiso, texXY } from '../../motor/desenho/chao.js';
import { objSrc, luzesObj } from '../../motor/desenho/objetos.js';
import { brilhoTex, CELULAR } from '../../motor/desenho/carimbos.js';
import { forca, sorte } from '../../motor/desenho/atmosfera.js';
import { clarao } from '../../motor/desenho/luz-viva.js';
import { part, rnd } from '../../motor/efeitos/particulas.js';
import { hsh } from '../../motor/efeitos/pecas.js';
import { SCREEN } from '../../interface/base.js';
import { blankMap } from '../mundo/mapas.js';
import { mancha } from './cavernas.js';
import { ceuTorre, emblemaTor, longeTor } from './torre-cenario.js';

const MEIO = [
    [18.5, 63],
    [18.5, 43],
  ],
  CHEFE = [19, 9.5];
/* ---------- fundos ---------- */
const degrade = (g, W, H, ...C) => {
  const q = g.createLinearGradient(0, 0, 0, H);
  C.forEach((c, i) => q.addColorStop(i / (C.length - 1), c));
  g.fillStyle = q;
  g.fillRect(0, 0, W, H);
};
/* piso repetido no fundo inteiro, escurecido */
function forra(g, W, H, id, cor, a) {
  const f = FLOORS[id];
  for (let y = 0; y < H; y += T) for (let x = 0; x < W; x += T) texPiso(g, f, ...texXY(f, x, y), T, T, x, y);
  g.fillStyle = cor;
  g.globalAlpha = a;
  g.fillRect(0, 0, W, H);
  g.globalAlpha = 1;
}
function espinheiro(g, x, y, r, s) {
  g.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    let a = sorte(s, i, 300) * 6.28,
      X = x,
      Y = y;
    g.strokeStyle = i % 2 ? '#1c2a12' : '#26381a';
    g.lineWidth = 5 - i * 0.7;
    g.beginPath();
    g.moveTo(X, Y);
    const P = [];
    for (let k = 0; k < 9; k++) {
      a += (sorte(s + k, i, 301) - 0.5) * 1.3;
      X += Math.cos(a) * r * 0.2;
      Y += Math.sin(a) * r * 0.15;
      g.lineTo(X, Y);
      P.push([X, Y, a]);
    }
    g.stroke();
    g.strokeStyle = '#4c5f2e';
    g.lineWidth = 1.4;
    g.beginPath();
    for (const [px, py, b] of P) {
      g.moveTo(px, py);
      g.lineTo(px + Math.cos(b + 1.4) * 7, py + Math.sin(b + 1.4) * 7);
    }
    g.stroke();
  }
}
/* fios de teia saindo do meio de cada sala */
function teia(g, cx, cy, R, cor, n = 14, aneis = 9) {
  g.strokeStyle = cor;
  g.lineWidth = 1.4;
  const ang = i => (i / n) * 6.2832 + (sorte(i, n, 310) - 0.5) * 0.16;
  g.beginPath();
  for (let i = 0; i < n; i++) {
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(ang(i)) * R, cy + Math.sin(ang(i)) * R * 0.8);
  }
  g.stroke();
  g.lineWidth = 1;
  for (let k = 1; k <= aneis; k++) {
    const r = (R * k) / aneis;
    g.beginPath();
    for (let i = 0; i <= n; i++) {
      const a = ang(i % n) + (i === n ? 6.2832 : 0),
        b = ang((i + n - 1) % n) + (i === n ? 6.2832 : i ? 0 : -6.2832),
        x = cx + Math.cos(a) * r,
        y = cy + Math.sin(a) * r * 0.8;
      if (!i) g.moveTo(x, y);
      else {
        const m = (a + b) / 2;
        g.quadraticCurveTo(cx + Math.cos(m) * r * 0.86, cy + Math.sin(m) * r * 0.86 * 0.8, x, y);
      }
    }
    g.stroke();
  }
}
/* paredes de um quadro só, no meio das salas: g, canto, tem outra em cima, tem outra embaixo */
const FINO = {
  estante(g, X, Y, cima, baixo, x, y) {
    g.fillStyle = 'rgba(0,0,0,.35)';
    g.fillRect(X + 3, Y + 26, T, 12);
    g.fillStyle = '#3a2414';
    g.fillRect(X, Y - 34, T, 66);
    g.fillStyle = '#6a4426';
    g.fillRect(X, Y - 38, T, 10);
    if (baixo) {
      /* estante vista de cima: tampo claro com a beirada escura e livros empilhados */
      g.fillStyle = '#2a1810';
      g.fillRect(X, Y - 38, T, 70);
      g.fillStyle = '#9a6a3c';
      g.fillRect(X + 3, Y - (cima ? 38 : 35), T - 6, cima ? 70 : 67);
      for (let i = 0; i < 2; i++) {
        g.fillStyle = ['#8a2f34', '#2f5a6a', '#6a7a34', '#a8792f'][(sorte(x, y * 3 + i, 353) * 4) | 0];
        g.fillRect(X + 6 + sorte(x, y + i, 354) * 5, Y - 30 + i * 30, 13, 18);
        g.fillStyle = '#efe3c2';
        g.fillRect(X + 8 + sorte(x, y + i, 354) * 5, Y - 14 + i * 30, 11, 3);
      }
      return;
    }
    for (let n = 0; n < 2; n++) {
      g.fillStyle = '#1c100a';
      g.fillRect(X + 1, Y - 25 + n * 28, T - 2, 24);
      for (let q = 0, i = 0; q < T - 6; i++) {
        const w = 3 + sorte(x * 7 + i, y * 5 + n, 350) * 4,
          h = 14 + sorte(x * 7 + i, y * 5 + n, 351) * 8;
        g.fillStyle = ['#8a2f34', '#2f5a6a', '#6a7a34', '#a8792f', '#5a3a72', '#c8b48a'][
          (sorte(x * 7 + i, y * 5 + n, 352) * 6) | 0
        ];
        g.fillRect(X + 2 + q, Y - 1 + n * 28 - h, w - 0.8, h);
        g.fillStyle = 'rgba(255,230,170,.5)';
        g.fillRect(X + 2 + q, Y + 3 + n * 28 - h, w - 0.8, 1.4);
        q += w;
      }
      g.fillStyle = '#7a5230';
      g.fillRect(X, Y - 1 + n * 28, T, 4);
    }
  },
  ferro(g, X, Y, cima, baixo) {
    g.fillStyle = 'rgba(0,0,0,.35)';
    g.fillRect(X + 3, Y + 26, T, 10);
    g.fillStyle = baixo ? '#3a4450' : '#2a323c';
    g.fillRect(X + 4, Y - 30, T - 8, 62);
    g.fillStyle = '#5a6672';
    g.fillRect(X + 4, Y - 34, T - 8, baixo ? 66 : 12);
    g.fillStyle = '#c8963c';
    for (let i = 0; i < 4; i++) g.fillRect(X + 7 + (i % 2) * 14, Y - 26 + (i >> 1) * 26, 3, 3);
    if (!cima) {
      g.fillStyle = '#c8963c';
      g.fillRect(X + 2, Y - 37, T - 4, 5);
    }
  },
};
const FUNDO = {
  /* biblioteca debaixo d'água: paredes de livros sumindo no azul */
  biblioteca(g, W, H) {
    for (let y = -20; y < H; y += 62)
      for (let x = 0, n = 0; x < W; n++) {
        const w = 3 + sorte(n, y, 360) * 6,
          h = 34 + sorte(n, y, 361) * 18;
        g.fillStyle = ['#4a2430', '#24424e', '#43502a', '#5e4726', '#3a2a4a'][(sorte(n, y, 362) * 5) | 0];
        g.fillRect(x, y + 56 - h, w, h);
        x += w + 0.6;
      }
    g.fillStyle = '#2c1a10';
    for (let y = -20; y < H; y += 62) g.fillRect(0, y + 54, W, 9);
    for (let x = 0; x < W; x += 210) g.fillRect(x, 0, 12, H);
    degrade(g, W, H, 'rgba(8,46,66,.72)', 'rgba(10,64,84,.6)', 'rgba(4,28,42,.8)');
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 12; i++) {
      const x = sorte(i, 1, 363) * W;
      g.fillStyle = 'rgba(70,180,200,.045)';
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + 90, 0);
      g.lineTo(x - 280, H);
      g.lineTo(x - 440, H);
      g.fill();
    }
    g.restore();
  },
  /* galerias da mina: rocha, trilhos e veios brilhando */
  galeria(g, W, H) {
    forra(g, W, H, 'pedra_vulcanica', '#120a06', 0.55);
    for (let i = 0; i < 9; i++) {
      const y = 60 + i * 270 + sorte(i, 1, 364) * 80,
        k = (sorte(i, 2, 364) - 0.5) * 160;
      for (const d of [-9, 9]) {
        g.strokeStyle = '#6a625c';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(0, y + d);
        g.bezierCurveTo(W * 0.3, y + d + k, W * 0.7, y + d - k, W, y + d);
        g.stroke();
      }
      g.fillStyle = '#4a3220';
      for (let x = 0; x < W; x += 26) {
        const t = x / W,
          yy = y + k * 3 * t * (1 - t) * (1 - 2 * t);
        g.fillRect(x, yy - 15, 7, 30);
      }
    }
    for (let i = 0; i < 80; i++) {
      const x = sorte(i, 3, 364) * W,
        y = sorte(i, 4, 364) * H,
        c = [
          [255, 150, 60],
          [120, 200, 255],
          [255, 210, 90],
        ][i % 3];
      mancha(g, x, y, 34, c, 0.4);
      g.fillStyle = `rgb(${c})`;
      for (let q = 0; q < 4; q++) {
        const a = q * 1.6 + i;
        g.beginPath();
        g.moveTo(x + Math.cos(a) * 9, y + Math.sin(a) * 7);
        g.lineTo(x + Math.cos(a) * 9 + 4, y + Math.sin(a) * 7 + 3);
        g.lineTo(x + Math.cos(a) * 9 + 1, y + Math.sin(a) * 7 + 6);
        g.fill();
      }
    }
  },
  recife(g, W, H) {
    degrade(g, W, H, '#050c2a', '#0a1a4a', '#0c1238', '#040618');
    for (let i = 0; i < 120; i++) {
      const x = sorte(i, 1, 365) * W,
        y = sorte(i, 2, 365) * H,
        c = [
          [255, 110, 170],
          [90, 230, 220],
          [170, 120, 255],
          [255, 170, 90],
        ][i % 4],
        n = 4 + ((sorte(i, 3, 365) * 4) | 0);
      mancha(g, x, y, 70, c, 0.24);
      g.lineCap = 'round';
      for (let q = 0; q < n; q++) {
        const a = -1.57 + (q - n / 2) * 0.35,
          l = 18 + sorte(i, q, 366) * 26;
        g.strokeStyle = `rgba(${c},.8)`;
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(
          x + Math.cos(a) * l * 0.4,
          y + Math.sin(a) * l * 0.6,
          x + Math.cos(a) * l,
          y + Math.sin(a) * l,
        );
        g.stroke();
        g.fillStyle = '#fff';
        g.globalAlpha = 0.7;
        g.beginPath();
        g.arc(x + Math.cos(a) * l, y + Math.sin(a) * l, 2.4, 0, 7);
        g.fill();
        g.globalAlpha = 1;
      }
    }
  },
  /* vale de ossos: costelas do tamanho de casas na névoa */
  ossos(g, W, H) {
    degrade(g, W, H, '#1c2420', '#2c3a32', '#24302a', '#101814');
    g.lineCap = 'round';
    for (let k = 0; k < 7; k++) {
      const y = 120 + k * 350,
        x = k % 2 ? W * 0.12 : W * 0.88,
        d = k % 2 ? 1 : -1;
      for (let i = 0; i < 6; i++) {
        const yy = y + i * 46,
          l = 150 - Math.abs(i - 2.5) * 26;
        g.strokeStyle = '#0e1410';
        g.lineWidth = 24;
        g.beginPath();
        g.moveTo(x, yy);
        g.bezierCurveTo(x + d * l * 0.7, yy - 44, x + d * l, yy + 10, x + d * l * 0.8, yy + 58);
        g.stroke();
        g.strokeStyle = '#8e8a70';
        g.lineWidth = 16;
        g.stroke();
        g.strokeStyle = 'rgba(232,226,196,.5)';
        g.lineWidth = 5;
        g.stroke();
      }
      g.strokeStyle = '#9a957a';
      g.lineWidth = 22;
      g.setLineDash([12, 16]);
      g.beginPath();
      g.moveTo(x, y - 40);
      g.lineTo(x, y + 280);
      g.stroke();
      g.setLineDash([]);
    }
    for (let i = 0; i < 70; i++) mancha(g, sorte(i, 1, 367) * W, sorte(i, 2, 367) * H, 170, [120, 160, 138], 0.13);
  },
  /* a mata está pendurada: troncos descem de cima e o céu fica no chão */
  virada(g, W, H) {
    degrade(g, W, H, '#6a3a1c', '#a8622c', '#e0a050', '#7ab0c8');
    for (let i = 0; i < 70; i++) {
      const x = sorte(i, 1, 368) * W,
        y = sorte(i, 2, 368) * H,
        h = 90 + sorte(i, 3, 368) * 150;
      g.fillStyle = '#2e1c12';
      g.beginPath();
      g.moveTo(x - 10, y);
      g.lineTo(x + 10, y);
      g.lineTo(x + 4, y + h);
      g.lineTo(x - 4, y + h);
      g.fill();
      for (let q = 0; q < 16; q++) {
        const a = sorte(i, q, 369) * 6.28,
          z = sorte(i, q, 370) * 44;
        g.fillStyle = ['#c8582a', '#e08a34', '#a83a24', '#e8b84a'][(q + i) % 4];
        g.globalAlpha = 0.85;
        g.beginPath();
        g.ellipse(x + Math.cos(a) * z, y + h + Math.sin(a) * z * 0.7, 15, 11, a, 0, 7);
        g.fill();
      }
      g.globalAlpha = 1;
    }
    for (let i = 0; i < 40; i++) mancha(g, sorte(i, 5, 368) * W, sorte(i, 6, 368) * H, 130, [60, 24, 10], 0.3);
  },
  /* pergaminho com o litoral, a grade e as rotas */
  papel(g, W, H) {
    degrade(g, W, H, '#d8c08a', '#c8ac74', '#d0b680', '#b89a62');
    for (let i = 0; i < 90; i++)
      mancha(g, sorte(i, 1, 371) * W, sorte(i, 2, 371) * H, 60 + sorte(i, 3, 371) * 120, [96, 62, 24], 0.16);
    g.strokeStyle = 'rgba(80,48,16,.3)';
    g.lineWidth = 1.2;
    g.beginPath();
    for (let x = 0; x < W; x += 96) (g.moveTo(x, 0), g.lineTo(x, H));
    for (let y = 0; y < H; y += 96) (g.moveTo(0, y), g.lineTo(W, y));
    g.stroke();
    for (let i = 0; i < 16; i++) {
      const x = sorte(i, 4, 371) * W,
        y = sorte(i, 5, 371) * H,
        z = 50 + sorte(i, 6, 371) * 90;
      for (let w = 0; w < 3; w++) {
        g.strokeStyle = `rgba(62,34,10,${0.7 - w * 0.22})`;
        g.lineWidth = 2.6 - w * 0.8;
        g.beginPath();
        for (let q = 0; q <= 40; q++) {
          const a = (q / 40) * 6.2832,
            R = (z + w * 8) * (1 + 0.16 * Math.sin(a * 5 + i) + 0.08 * Math.sin(a * 11 + i * 3));
          g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R * 0.7);
        }
        g.stroke();
      }
      /* morrinhos desenhados à pena */
      for (let q = 0; q < 5; q++) {
        const a = x + (sorte(i, q, 372) - 0.5) * z,
          b = y + (sorte(i, q, 373) - 0.5) * z * 0.6;
        g.beginPath();
        g.moveTo(a - 12, b + 8);
        g.lineTo(a, b - 9);
        g.lineTo(a + 12, b + 8);
        g.moveTo(a, b - 9);
        g.lineTo(a + 4, b + 6);
        g.stroke();
      }
    }
    g.setLineDash([9, 8]);
    g.strokeStyle = 'rgba(160,40,30,.75)';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(40, H - 60);
    for (let i = 1; i < 12; i++) g.lineTo(sorte(i, 7, 371) * W, H - (H / 12) * i);
    g.stroke();
    g.setLineDash([]);
  },
  jardim(g, W, H) {
    forra(g, W, H, 'floresta', '#0a1408', 0.62);
    for (let i = 0; i < 90; i++)
      espinheiro(g, sorte(i, 1, 302) * W, sorte(i, 2, 302) * H, 70 + sorte(i, 3, 302) * 60, i);
    for (let i = 0; i < 40; i++) mancha(g, sorte(i, 4, 302) * W, sorte(i, 5, 302) * H, 90, [0, 0, 0], 0.4);
  },
  areia(g, W, H) {
    forra(g, W, H, 'areia_vermelha', '#3a1c08', 0.5);
    g.lineCap = 'round';
    for (let i = 0; i < 130; i++) {
      const x = sorte(i, 1, 303) * W,
        y = sorte(i, 2, 303) * H,
        l = 80 + sorte(i, 3, 303) * 160;
      g.strokeStyle = i % 2 ? 'rgba(255,214,150,.13)' : 'rgba(30,12,2,.22)';
      g.lineWidth = 3 + sorte(i, 4, 303) * 6;
      g.beginPath();
      g.moveTo(x - l, y);
      g.bezierCurveTo(x - l * 0.4, y - 18, x + l * 0.3, y + 18, x + l, y - 6);
      g.stroke();
    }
  },
  mar(g, W, H) {
    degrade(g, W, H, '#062230', '#0c4256', '#0a3546', '#04161f');
    /* luz que desce da superfície, algas e corais */
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 14; i++) {
      const x = sorte(i, 1, 304) * W;
      g.fillStyle = 'rgba(70,170,190,.05)';
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + 60 + sorte(i, 2, 304) * 60, 0);
      g.lineTo(x - 260, H);
      g.lineTo(x - 420, H);
      g.fill();
    }
    g.restore();
    g.lineCap = 'round';
    for (let i = 0; i < 90; i++) {
      const x = sorte(i, 3, 304) * W,
        y = sorte(i, 4, 304) * H,
        h = 40 + sorte(i, 5, 304) * 80;
      g.strokeStyle = ['rgba(18,74,60,.75)', 'rgba(28,96,72,.6)', 'rgba(12,52,54,.8)'][i % 3];
      g.lineWidth = 3 + sorte(i, 6, 304) * 4;
      for (let k = 0; k < 3; k++) {
        g.beginPath();
        g.moveTo(x + k * 8, y);
        g.bezierCurveTo(x + k * 8 - 16, y - h * 0.4, x + k * 8 + 18, y - h * 0.7, x + k * 12 - 6, y - h);
        g.stroke();
      }
    }
  },
  abismoNeve(g, W, H) {
    degrade(g, W, H, '#9fc4e6', '#6a9ccc', '#3c6ca4', '#1c3f70');
    /* picos ao longe, em camadas */
    for (let c = 0; c < 9; c++)
      for (let i = 0; i < 7; i++) {
        const x = (i + sorte(i, c, 305)) * 200 - 80,
          y = 170 + c * 270 + sorte(i, c, 306) * 90,
          w = 120 + sorte(i, c, 307) * 120,
          h = 150 + sorte(i, c, 308) * 120;
        g.fillStyle = `rgba(${52 + c * 3},${92 + c * 3},${146},.55)`;
        g.beginPath();
        g.moveTo(x - w, y);
        g.lineTo(x - w * 0.2, y - h * 0.7);
        g.lineTo(x, y - h);
        g.lineTo(x + w * 0.35, y - h * 0.55);
        g.lineTo(x + w, y);
        g.fill();
        g.fillStyle = 'rgba(240,248,255,.7)';
        g.beginPath();
        g.moveTo(x - w * 0.24, y - h * 0.62);
        g.lineTo(x, y - h);
        g.lineTo(x + w * 0.3, y - h * 0.6);
        g.lineTo(x + w * 0.1, y - h * 0.68);
        g.lineTo(x - w * 0.02, y - h * 0.54);
        g.lineTo(x - w * 0.12, y - h * 0.68);
        g.fill();
        mancha(g, x, y, w, [190, 216, 240], 0.35);
      }
  },
  lava(g, W, H) {
    const TI = A.theme.lava,
      k = TI.width / 256;
    for (let y = 0; y < H; y += 256)
      for (let x = 0; x < W; x += 256) g.drawImage(TI, 0, 576 * k, 256 * k, 256 * k, x, y, 256, 256);
    g.fillStyle = 'rgba(40,6,0,.34)';
    g.fillRect(0, 0, W, H);
    /* crostas escuras boiando */
    for (let i = 0; i < 170; i++) {
      const x = sorte(i, 1, 309) * W,
        y = sorte(i, 2, 309) * H,
        r = 16 + sorte(i, 3, 309) * 42;
      g.beginPath();
      for (let q = 0; q < 8; q++) {
        const a = (q / 8) * 6.28,
          z = r * (0.7 + sorte(i, q, 311) * 0.5);
        g.lineTo(x + Math.cos(a) * z, y + Math.sin(a) * z * 0.62);
      }
      g.closePath();
      g.fillStyle = 'rgba(28,14,12,.86)';
      g.fill();
      g.strokeStyle = 'rgba(255,150,50,.5)';
      g.lineWidth = 1.6;
      g.stroke();
    }
  },
  ninho(g, W, H) {
    degrade(g, W, H, '#140a1c', '#1e0f2a', '#160b20', '#0a0510');
    for (let i = 0; i < 60; i++)
      mancha(g, sorte(i, 1, 312) * W, sorte(i, 2, 312) * H, 120, i % 3 ? [70, 24, 90] : [0, 0, 0], 0.22);
    teia(g, 19 * T, 63 * T, 26 * T, 'rgba(214,196,232,.34)', 18, 12);
    teia(g, 19 * T, 43 * T, 26 * T, 'rgba(214,196,232,.34)', 16, 12);
    teia(g, 19 * T, 17 * T, 27 * T, 'rgba(214,196,232,.3)', 20, 12);
  },
};

/* ---------- detalhes pintados em cima do piso ---------- */
const naLinha = (g, cor, w, f) => {
  g.strokeStyle = cor;
  g.lineWidth = w;
  g.beginPath();
  f();
  g.stroke();
};
const DETALHE = {
  biblioteca(g, K) {
    K.tapete(g, 'tapete_verde', 17, 35, 21, 73, 1);
    for (const x of [17, 21]) naLinha(g, '#d0a048', 3, () => (g.moveTo(x * T, 35 * T), g.lineTo(x * T, 74 * T)));
    for (const [x, y] of [...MEIO, [18.5, 20]])
      emblemaTor(g, 'astro', x * T + 16, y * T + 16, 4.6 * T, 'rgba(60,150,170,.55)', 'rgba(200,250,255,.5)');
    /* folhas soltas pelo chão */
    for (let i = 0; i < 90; i++) {
      g.save();
      g.translate(sorte(i, 1, 380) * 38 * T, sorte(i, 2, 380) * 74 * T);
      g.rotate(sorte(i, 3, 380) * 6.28);
      g.fillStyle = 'rgba(0,0,0,.25)';
      g.fillRect(-6, -7, 14, 18);
      g.fillStyle = '#efe3c2';
      g.fillRect(-8, -9, 14, 18);
      g.fillStyle = 'rgba(60,40,30,.55)';
      for (let q = 0; q < 4; q++) g.fillRect(-6, -6 + q * 4, 10 - (q % 2) * 3, 1);
      g.restore();
    }
  },
  circo(g, K) {
    /* gomos vermelhos e creme saindo do meio de cada pista */
    for (const [cx, cy, R] of [
      [18.5, 63, 17],
      [18.5, 43, 17],
      [18.5, 20, 19],
    ]) {
      const X = cx * T + 16,
        Y = cy * T + 16;
      if (Y + R * T < K.a * T || Y - R * T > K.b * T) continue;
      for (let i = 0; i < 24; i += 2) {
        g.fillStyle = 'rgba(120,20,44,.66)';
        g.beginPath();
        g.moveTo(X, Y);
        g.arc(X, Y, R * T, (i / 24) * 6.2832, ((i + 1) / 24) * 6.2832);
        g.fill();
      }
      for (const [z, w, c] of [
        [6.2, 14, '#e8dcc0'],
        [6.2, 5, '#a8283c'],
        [3, 6, '#e0b048'],
      ])
        naLinha(g, c, w, () => g.arc(X, Y, z * T, 0, 7));
      emblemaTor(g, 'sol', X, Y, 2.6 * T, '#e0b048', '#fff0b0');
    }
    for (let i = 0; i < 260; i++) {
      g.fillStyle = ['#ffd45a', '#5ac8ff', '#ff6a9a', '#7affa0', '#fff'][i % 5];
      g.save();
      g.translate(sorte(i, 1, 381) * 38 * T, sorte(i, 2, 381) * 74 * T);
      g.rotate(i);
      g.fillRect(-3, -1.5, 6, 3);
      g.restore();
    }
  },
  mina(g) {
    /* trilhos cruzando as duas salas */
    for (const y of [58, 63, 68, 38, 43, 48]) {
      g.fillStyle = '#4a3220';
      for (let x = 0; x < 38 * T; x += 24) g.fillRect(x, y * T, 8, T);
      for (const d of [6, 24]) {
        g.fillStyle = '#2a2624';
        g.fillRect(0, y * T + d + 2, 38 * T, 4);
        g.fillStyle = '#9a948c';
        g.fillRect(0, y * T + d, 38 * T, 3);
      }
    }
    for (let i = 0; i < 40; i++)
      mancha(g, sorte(i, 1, 382) * 38 * T, sorte(i, 2, 382) * 74 * T, 60, i % 3 ? [0, 0, 0] : [200, 96, 30], 0.25);
  },
  recife(g) {
    for (let i = 0; i < 130; i++) {
      const c = [
        [255, 120, 180],
        [90, 240, 225],
        [180, 140, 255],
        [255, 200, 120],
      ][i % 4];
      const x = sorte(i, 1, 383) * 38 * T,
        y = sorte(i, 2, 383) * 74 * T,
        r1 = 3 + sorte(i, 3, 383) * 6;
      mancha(g, x, y, r1 * 5, c, 0.3);
      naLinha(g, `rgba(${c},.75)`, 2, () => g.arc(x, y, r1, 0, 7));
    }
    for (const [x, y] of [...MEIO, [18.5, 20]])
      emblemaTor(g, 'lua', x * T + 16, y * T + 16, 4.4 * T, 'rgba(90,240,225,.42)', 'rgba(255,160,220,.4)');
  },
  gigantes(g, K) {
    for (const [x, y, a, b] of [
      [18.5, 63, 6, 4],
      [18.5, 43, 9, 5],
      [18.5, 20, 9, 6],
    ])
      K.flor(g, 'pedra_musgo', x * T + 16, y * T + 16, a * T, b * T);
    for (let i = 0; i < 26; i++) {
      const x = (4 + sorte(i, 1, 384) * 30) * T,
        y = (34 + sorte(i, 2, 384) * 38) * T,
        a = sorte(i, 3, 384) * 3;
      for (const [w, c] of [
        [9, 'rgba(30,26,18,.6)'],
        [6, '#c8bc94'],
        [2, '#efe6c4'],
      ])
        naLinha(g, c, w, () => {
          g.lineCap = 'round';
          g.moveTo(x, y);
          g.lineTo(x + Math.cos(a) * 24, y + Math.sin(a) * 15);
        });
    }
  },
  virada(g, K) {
    for (const [x, y, a, b] of [
      [18.5, 63, 11, 6],
      [18.5, 43, 6, 5],
      [18.5, 20, 11, 7],
    ])
      K.flor(g, 'folhas_outono', x * T + 16, y * T + 16, a * T, b * T);
    /* raízes para cima: riscos claros abrindo em leque */
    for (let i = 0; i < 60; i++) {
      let x = sorte(i, 1, 385) * 38 * T,
        y = sorte(i, 2, 385) * 74 * T,
        a = sorte(i, 3, 385) * 6.28;
      naLinha(g, 'rgba(46,26,12,.6)', 3, () => {
        g.moveTo(x, y);
        for (let k = 0; k < 6; k++) {
          a += (sorte(i, k, 386) - 0.5) * 1.2;
          g.lineTo((x += Math.cos(a) * 16), (y += Math.sin(a) * 10));
        }
      });
    }
  },
  vidro(g, K) {
    /* lajes de vidro colorido com chumbo entre elas */
    for (let y = K.a - (K.a % 2); y < K.b; y += 2)
      for (let x = 0; x < 38; x += 2) {
        const v = sorte(x, y, 387);
        g.fillStyle = [
          'rgba(90,184,216,.42)',
          'rgba(143,224,238,.34)',
          'rgba(216,106,154,.32)',
          'rgba(240,184,80,.3)',
          'rgba(122,106,224,.38)',
        ][(v * 5) | 0];
        g.fillRect(x * T, y * T, 2 * T, 2 * T);
        g.fillStyle = 'rgba(255,255,255,.22)';
        g.beginPath();
        g.moveTo(x * T + 6, y * T + 6);
        g.lineTo(x * T + 26, y * T + 6);
        g.lineTo(x * T + 6, y * T + 26);
        g.fill();
      }
    g.strokeStyle = 'rgba(20,26,40,.75)';
    g.lineWidth = 3;
    g.beginPath();
    for (let x = 0; x <= 38; x += 2) (g.moveTo(x * T, K.a * T), g.lineTo(x * T, K.b * T));
    for (let y = K.a - (K.a % 2); y <= K.b; y += 2) (g.moveTo(0, y * T), g.lineTo(38 * T, y * T));
    g.stroke();
    for (const [x, y] of [...MEIO, [18.5, 20]])
      emblemaTor(g, 'rosa', x * T + 16, y * T + 16, 4.6 * T, 'rgba(240,184,80,.8)', 'rgba(216,106,154,.7)');
  },
  trem(g, K) {
    K.tapete(g, 'tapete_roxo', 3, 62, 35, 65, 1);
    for (const y of [38, 47]) K.tapete(g, 'tapete_roxo', 3, y, 35, y + 2, 1);
    K.tapete(g, 'tapete_roxo', 17, 9, 21, 31, 0.9);
    g.fillStyle = '#c8963c';
    for (const [y, h] of [
      [62, 3],
      [38, 2],
      [47, 2],
    ])
      for (const q of [0, h * T - 3]) g.fillRect(0, y * T + q, 38 * T, 3);
    for (let y = 0; y < 74 * T; y += 32) {
      g.fillStyle = 'rgba(0,0,0,.28)';
      g.fillRect(0, y, 38 * T, 1.6);
    }
  },
  luar(g, K) {
    /* crateras */
    for (let i = 0; i < 54; i++) {
      const x = sorte(i, 1, 388) * 38 * T,
        y = sorte(i, 2, 388) * 74 * T,
        z = 10 + sorte(i, 3, 388) * 34;
      if (y + z < K.a * T || y - z > K.b * T) continue;
      g.fillStyle = 'rgba(60,66,100,.34)';
      g.beginPath();
      g.ellipse(x, y, z, z * 0.7, 0, 0, 7);
      g.fill();
      naLinha(g, 'rgba(255,255,255,.45)', 2, () => g.ellipse(x, y + 1, z, z * 0.7, 0, 0.3, 2.9));
      naLinha(g, 'rgba(30,34,64,.5)', 2.4, () => g.ellipse(x, y, z, z * 0.7, 0, 3.4, 6));
    }
    for (const [x, y] of [...MEIO, [18.5, 20]])
      emblemaTor(g, 'lua', x * T + 16, y * T + 16, 3.8 * T, 'rgba(120,150,230,.6)', 'rgba(255,255,255,.7)');
  },
  mapa(g, K) {
    g.strokeStyle = 'rgba(90,54,18,.34)';
    g.lineWidth = 1.2;
    g.beginPath();
    for (let x = 0; x < 38; x += 2) (g.moveTo(x * T, K.a * T), g.lineTo(x * T, K.b * T));
    for (let y = K.a - (K.a % 2); y < K.b; y += 2) (g.moveTo(0, y * T), g.lineTo(38 * T, y * T));
    g.stroke();
    for (const [x, y, z] of [
      [18.5, 63, 5.4],
      [18.5, 43, 5.4],
      [18.5, 20, 7],
    ]) {
      const X = x * T + 16,
        Y = y * T + 16;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * 6.2832,
          l = (i % 4 === 0 ? 1 : i % 2 === 0 ? 0.68 : 0.42) * z * T;
        for (const d of [-1, 1]) {
          g.fillStyle = d > 0 ? 'rgba(120,34,24,.8)' : 'rgba(236,214,160,.9)';
          g.beginPath();
          g.moveTo(X, Y);
          g.lineTo(X + Math.cos(a + d * 0.17) * l * 0.28, Y + Math.sin(a + d * 0.17) * l * 0.28);
          g.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l);
          g.fill();
        }
      }
      naLinha(g, 'rgba(90,40,16,.8)', 3, () => g.arc(X, Y, z * T * 0.74, 0, 7));
      g.fillStyle = 'rgba(90,40,16,.85)';
      g.font = `900 ${Math.round(z * 5)}px Cinzel, serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      [
        ['N', 0, -1],
        ['S', 0, 1],
        ['L', 1, 0],
        ['O', -1, 0],
      ].forEach(([t, a, b]) => g.fillText(t, X + a * z * T * 1.12, Y + b * z * T * 1.12));
    }
    for (let i = 0; i < 16; i++) {
      const x = sorte(i, 1, 389) * 38 * T,
        y = sorte(i, 2, 389) * 74 * T;
      g.fillStyle = 'rgba(24,18,30,.55)';
      g.beginPath();
      g.arc(x, y, 5 + sorte(i, 3, 389) * 10, 0, 7);
      g.fill();
    }
  },
  jardim(g, K) {
    for (const [x, y] of [...MEIO, [18.5, 20]]) {
      K.flor(g, 'pedra_musgo', x * T + 16, y * T + 16, 92, 70);
    }
    K.tapete(g, 'pedra_musgo', 17, 31, 21, 73, 0.9);
    K.flor(g, 'pedra_musgo', CHEFE[0] * T, 9.5 * T, 210, 130);
  },
  areia(g, K) {
    K.regiao(g, 'laje_clara', 0, 33, 38, 53);
    K.regiao(g, 'laje', 0, 0, 38, 32);
    K.tapete(g, 'ladrilho_ouro', 18, 35, 20, 52, 1);
    emblemaTor(g, 'sol', CHEFE[0] * T, 20 * T, 5.6 * T, 'rgba(150,84,20,.7)', 'rgba(255,224,150,.6)');
    for (let i = 0; i < 26; i++) {
      const x = 4 + sorte(i, 1, 320) * 30,
        y = 35 + sorte(i, 2, 320) * 16;
      mancha(g, x * T, y * T, 40 + sorte(i, 3, 320) * 40, [226, 184, 116], 0.75);
    }
  },
  navio(g) {
    /* tábuas compridas, no sentido do navio */
    for (let y = 0; y < 74 * T; y += 16) {
      naLinha(g, 'rgba(18,8,2,.55)', 1.6, () => {
        g.moveTo(0, y);
        g.lineTo(38 * T, y);
      });
      for (let x = (y % 32) * 3 + 20; x < 38 * T; x += 150 + sorte(x | 0, y, 321) * 60) {
        g.fillStyle = 'rgba(18,8,2,.55)';
        g.fillRect(x, y, 1.6, 16);
        g.fillStyle = 'rgba(210,190,150,.4)';
        g.fillRect(x - 5, y + 4, 2, 2);
        g.fillRect(x + 5, y + 10, 2, 2);
      }
    }
    for (const [x, y] of [...MEIO, [18.5, 20]])
      emblemaTor(g, 'rosa', x * T + 16, y * T + 16, 4.4 * T, 'rgba(206,160,80,.55)', 'rgba(20,60,66,.6)');
    for (let i = 0; i < 70; i++)
      mancha(g, sorte(i, 1, 322) * 38 * T, sorte(i, 2, 322) * 74 * T, 60, i % 2 ? [20, 70, 66] : [0, 0, 0], 0.26);
  },
  relogio(g, K) {
    for (const [i, [x, y]] of MEIO.entries()) mostrador(g, x * T + 16, y * T + 16, 7.6 * T, i);
    mostrador(g, CHEFE[0] * T, 20 * T, 8.6 * T, 2);
    for (const [cx, cy, r] of K.rodas) aro(g, cx * T + 16, cy * T + 16, r * T);
  },
  pico(g, K) {
    for (const [x, y, a, b] of [
      [18.5, 63, 10, 5.4],
      [18.5, 43, 6, 3.4],
      [18.5, 20, 9, 6],
    ])
      K.flor(g, 'gelo', x * T + 16, y * T + 16, a * T, b * T);
    g.lineCap = 'round';
    for (let i = 0; i < 34; i++) {
      let x = (9 + sorte(i, 1, 323) * 20) * T,
        y =
          (i % 3 === 0
            ? 60 + sorte(i, 2, 323) * 7
            : i % 3 === 1
              ? 41 + sorte(i, 2, 323) * 4
              : 15 + sorte(i, 2, 323) * 10) * T,
        a = sorte(i, 3, 323) * 6.28;
      naLinha(g, 'rgba(240,250,255,.6)', 1.3, () => {
        g.moveTo(x, y);
        for (let k = 0; k < 5; k++) {
          a += (sorte(i, k, 324) - 0.5) * 1.4;
          g.lineTo((x += Math.cos(a) * 17), (y += Math.sin(a) * 11));
        }
      });
    }
  },
  vulcao(g) {
    g.lineCap = 'round';
    for (let i = 0; i < 120; i++) {
      const P = [];
      let x = sorte(i, 1, 325) * 38 * T,
        y = sorte(i, 2, 325) * 74 * T,
        a = sorte(i, 3, 325) * 6.28;
      for (let k = 0; k < 6; k++) {
        P.push([x, y]);
        a += (sorte(i, k, 326) - 0.5) * 1.5;
        x += Math.cos(a) * 15;
        y += Math.sin(a) * 10;
      }
      for (const [w, cor] of [
        [6, 'rgba(255,90,20,.16)'],
        [2.4, 'rgba(255,120,30,.8)'],
        [0.9, 'rgba(255,226,140,.9)'],
      ])
        naLinha(g, cor, w, () => P.forEach(([a1, b], k) => (k ? g.lineTo(a1, b) : g.moveTo(a1, b))));
    }
  },
  ninho(g) {
    teia(g, 19 * T, 63 * T + 16, 15 * T, 'rgba(236,226,246,.42)', 16, 8);
    teia(g, 19 * T, 43 * T + 16, 15 * T, 'rgba(236,226,246,.42)', 14, 8);
    teia(g, 19 * T, 21 * T, 15 * T, 'rgba(236,226,246,.42)', 18, 8);
    for (let i = 0; i < 46; i++)
      mancha(g, sorte(i, 1, 327) * 38 * T, sorte(i, 2, 327) * 74 * T, 46, [90, 20, 90], 0.24);
  },
  cidadela(g, K) {
    for (const [x, y] of MEIO)
      emblemaTor(g, 'vento', x * T + 16, y * T + 16, 5.6 * T, 'rgba(62,92,180,.6)', 'rgba(210,226,255,.5)');
    emblemaTor(g, 'astro', CHEFE[0] * T, 21 * T, 6 * T, 'rgba(62,92,180,.55)', 'rgba(210,226,255,.5)');
    K.tapete(g, 'tapete_azul', 18, 31, 20, 73, 0.85);
    for (const [x, y] of MEIO) emblemaTor(g, 'vento', x * T + 16, y * T + 16, 2.6 * T, '#e8c25a', '#fff3c0');
  },
  espelhos(g, K) {
    K.xadrez(g, 'marmore_preto', 'marmore', 2);
    for (const [x, y] of [...MEIO, [18.5, 20.5]])
      emblemaTor(g, 'lua', x * T + 16, y * T + 16, 5 * T, 'rgba(200,176,255,.8)', 'rgba(255,255,255,.7)');
    /* reflexos de luz no mármore */
    for (let i = 0; i < 60; i++) {
      const x = sorte(i, 1, 328) * 38 * T,
        y = sorte(i, 2, 328) * 74 * T;
      g.fillStyle = 'rgba(220,210,255,.10)';
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 26, y);
      g.lineTo(x - 34, y + 90);
      g.lineTo(x - 60, y + 90);
      g.fill();
    }
  },
  trono(g, K) {
    K.tapete(g, 'tapete_real', 17, 26, 21, 73, 1);
    for (const x of [17, 21])
      for (const [w, cor] of [
        [5, '#6a4410'],
        [3, '#f0c860'],
      ])
        naLinha(g, cor, w, () => {
          g.moveTo(x * T, 26 * T);
          g.lineTo(x * T, 74 * T);
        });
    for (const y of [20, 43])
      emblemaTor(g, 'sol', 18.5 * T + 16, y * T + 16, 5.6 * T, 'rgba(214,164,60,.9)', 'rgba(255,240,190,.85)');
    emblemaTor(g, 'rosa', 18.5 * T + 16, 63 * T + 16, 3.4 * T, 'rgba(214,164,60,.9)', 'rgba(150,30,40,.8)');
  },
};
/* aro de engrenagem com rebites */
function aro(g, x, y, r) {
  for (const [q, w, cor] of [
    [0.95, 9, '#3a2408'],
    [0.95, 5, '#c08a34'],
    [0.86, 2, '#6a4410'],
  ])
    naLinha(g, cor, w, () => g.arc(x, y, r * q, 0, 7));
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * 6.2832;
    g.fillStyle = '#f0cc7a';
    g.beginPath();
    g.arc(x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95, 2, 0, 7);
    g.fill();
  }
}
/* relógio parado: um minuto para a meia-noite */
function mostrador(g, x, y, r, v) {
  g.save();
  g.translate(x, y);
  g.fillStyle = 'rgba(240,220,170,.16)';
  g.beginPath();
  g.arc(0, 0, r, 0, 7);
  g.fill();
  naLinha(g, 'rgba(60,34,8,.8)', 5, () => g.arc(0, 0, r, 0, 7));
  naLinha(g, 'rgba(226,176,84,.9)', 2, () => g.arc(0, 0, r * 0.82, 0, 7));
  g.fillStyle = 'rgba(50,28,8,.85)';
  g.font = `900 ${Math.round(r * 0.15)}px Cinzel, serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => {
    g.save();
    g.rotate((i / 12) * 6.2832);
    g.fillText(t, 0, -r * 0.905);
    g.restore();
  });
  for (let i = 0; i < 60; i++) {
    g.save();
    g.rotate((i / 60) * 6.2832);
    g.fillRect(-1, -r * 0.8, 2, i % 5 ? 6 : 13);
    g.restore();
  }
  for (const [a, l, w] of [
    [-0.03 - v * 0.02, 0.5, 9],
    [-0.105, 0.76, 6],
  ]) {
    g.save();
    g.rotate(a);
    g.fillStyle = 'rgba(40,22,6,.9)';
    g.beginPath();
    g.moveTo(-w, r * 0.1);
    g.lineTo(0, -r * l);
    g.lineTo(w, r * 0.1);
    g.fill();
    g.restore();
  }
  g.fillStyle = '#e2b054';
  g.beginPath();
  g.arc(0, 0, r * 0.05, 0, 7);
  g.fill();
  g.restore();
}

/* ---------- os dez lugares ----------
   piso      piso de cima             tom: cor por cima dele e força
   alt       altura da beirada que desce (plataforma) · altN: altura da parede do fundo (sala fechada)
   face      cores da beirada, de cima para baixo      tijolo: linhas na beirada
   liso      quanto o contorno é arredondado
   coluna    o que fica nos '#' soltos, em rodízio      fundo: objetos na parede do fundo   chao: enfeites do piso
   longe     objetos grandes fora do caminho [desenho, x, y, tamanho]
   ceu       fundo solto no ar (nuvens da Torre)        cai, sobe: o que voa */
const LUGAR = {
  q1: {
    fundo: 'jardim',
    piso: 'grama',
    detalhe: 'jardim',
    liso: 7,
    altN: 34,
    face: ['#4d7a32', '#1b3312'],
    folha: 1,
    coluna: ['x:pl_topiaria_espiral', 'x:pl_roseira', 'x:pl_topiaria_bola', 'x:estatua_sombria'],
    parede: ['x:pl_roseira', 'x:pl_carnivora', 'x:arvore_morta', 'x:lapide', 'x:pl_flor_gigante', 'cherry0'],
    chao: ['x:ch_flores_vermelhas', 'x:ch_petalas', 'x:ch_flores_rosas', 'x:ch_ossos', 'x:ch_folhas_verdes'],
    longe: [
      ['x:pl_topiaria_dragao', 6, 4],
      ['x:pl_topiaria_dragao', 31, 4],
      ['x:arco_flores', 18.5, 74],
    ],
    luz: [150, 255, 150],
    tema: 'floresta',
    cai: ['#e0506a', '#f08aa0', '#c8364e'],
    folhas: 1,
    amb: [10, 26, 16, 0.3],
  },
  q2: {
    fundo: 'areia',
    piso: 'areia',
    detalhe: 'areia',
    liso: 6,
    altN: 44,
    face: ['#d9ab66', '#6a3f18'],
    tijolo: 1,
    coluna: ['x:mr_claro_pilar', 'x:obelisco', 'x:mr_claro_torre'],
    parede: [
      'x:estatua_grifo_a',
      'x:obelisco',
      'x:braseiro_alto',
      'x:sarcofago',
      'x:estatua_cavaleiro_a',
      'x:pl_cacto',
    ],
    chao: ['x:ch_areia_monte', 'x:ch_ossos', 'x:ch_pedrinhas', 'x:ch_rachadura'],
    longe: [
      ['x:estatua_grifo_a', 5, 5],
      ['x:estatua_grifo_a', 32, 5],
    ],
    luz: [255, 200, 110],
    tema: 'caverna',
    liq: 'areia_vermelha',
    cai: ['#e8c488', '#d8a860'],
    vento: 1,
    amb: [40, 22, 6, 0.2],
  },
  q3: {
    fundo: 'mar',
    piso: 'madeira_escura',
    detalhe: 'navio',
    liso: 8,
    alt: 52,
    face: ['#7a4c26', '#1c0f08'],
    tabua: 1,
    coluna: ['x:poste_madeira', 'x:tonel', 'x:barril', 'x:ancora', 'x:lanterna_azul'],
    chao: ['x:ch_conchas', 'x:ch_poca', 'x:ch_ossos', 'x:ch_rachadura'],
    longe: [
      ['x:en_barco_parado', 4, 34, 1.2],
      ['x:ossada_grande', 33, 33, 1.3],
      ['x:es_polvo', 2.5, 54],
      ['x:es_sereia', 34.5, 54],
      ['x:torre_ruina', 3, 3],
      ['x:torre_ruina', 34, 3],
      ['x:es_polvo', 35, 75],
    ],
    luz: [90, 210, 230],
    tema: 'mina',
    tex: 'gelo',
    bolhas: 1,
    amb: [2, 26, 40, 0.42],
  },
  q4: {
    ceu: {
      ceu: ['#120a04', '#3a2208', '#7a4c14'],
      pd: ['#b8862e', '#7a5418', '#3a260a'],
      nv: '#5a3a14',
      cor: '#e0a030',
      astro: ['sol', '#ffd98a'],
      n: 'relogio',
    },
    rodas: 1,
    piso: 'ladrilho_ouro',
    tom: ['#5a3a12', 0.34],
    detalhe: 'relogio',
    liso: 6,
    alt: 34,
    face: ['#a8782a', '#2c1a06'],
    metal: 1,
    coluna: ['x:en_relogio_rua', 'x:relogio_sol', 'x:sino', 'x:coluna_salao'],
    chao: [],
    longe: [
      ['x:torre_relogio', 4, 5],
      ['x:torre_relogio', 33, 5],
    ],
    luz: [255, 196, 96],
    tema: 'mina',
    sobe: ['#ffcf70', '#ff9a30'],
    amb: [30, 16, 4, 0.3],
  },
  q5: {
    fundo: 'abismoNeve',
    piso: 'neve',
    detalhe: 'pico',
    liso: 7,
    alt: 58,
    face: ['#d8ecfa', '#3f6c9c'],
    gelo: 1,
    coluna: ['x:cristal_azul', 'd:bcry1', 'x:mr_neve_pilar', 'x:boneco_neve'],
    chao: ['x:ch_neve_monte', 'x:ch_ossos', 'x:ch_pegadas'],
    longe: [
      ['x:estatua_urso', 4, 5],
      ['x:estatua_urso', 33, 5],
    ],
    luz: [150, 210, 255],
    tema: 'gelo',
    cai: ['#ffffff', '#e6f2ff'],
    vento: 1,
    amb: [14, 30, 60, 0.24],
  },
  q6: {
    fundo: 'lava',
    piso: 'pedra_vulcanica',
    detalhe: 'vulcao',
    liso: 7,
    alt: 16,
    face: ['#4a2c24', '#120806'],
    coluna: ['x:lz_pilar_fogo', 'd:rcry1', 'x:estalagmites', 'x:braseiro_alto'],
    chao: ['x:ch_ossos', 'x:ch_rachadura', 'x:ch_poca_lava'],
    longe: [
      ['x:en_esqueleto_dragao', 5, 33, 1.1],
      ['x:estatua_dragao_p', 5, 5, 0.8],
      ['x:estatua_dragao_p', 32, 5, 0.8],
    ],
    luz: [255, 130, 50],
    tema: 'lava',
    sobe: ['#ffb04a', '#ff6a1a'],
    amb: [26, 7, 3, 0.52],
  },
  q7: {
    fundo: 'ninho',
    piso: 'pedras',
    tom: ['#2a1038', 0.62],
    detalhe: 'ninho',
    liso: 8,
    alt: 30,
    face: ['#4a2c5c', '#0c0512'],
    coluna: ['x:gaiola_alma', 'x:ovos_aranha', 'x:jaula', 'x:ovos_aranha'],
    chao: ['x:ch_teia', 'x:ch_ossos', 'x:ch_teia', 'x:ch_cascalho_roxo'],
    longe: [
      ['x:gaiola_alma', 3, 34, 1.2],
      ['x:gaiola_alma', 34, 34, 1.2],
      ['x:arvore_morta', 4, 5, 1.4],
      ['x:arvore_morta', 33, 5, 1.4],
      ['x:gaiola_alma', 2, 56],
      ['x:gaiola_alma', 35, 71],
    ],
    luz: [190, 90, 255],
    tema: 'abismo',
    fios: 1,
    amb: [12, 4, 22, 0.66],
  },
  q8: {
    ceu: {
      ceu: ['#0e1a44', '#34508e', '#90acd8'],
      pd: ['#c8d2e6', '#8494b8', '#48587e'],
      nv: '#c4d0ea',
      cor: '#4a6ad0',
      astro: ['lua', '#eef2ff'],
      est: 1,
      n: 'cidadela',
    },
    piso: 'marmore',
    tom: ['#6a7eb4', 0.4],
    detalhe: 'cidadela',
    liso: 7,
    alt: 60,
    face: ['#aab6d4', '#2c3a66'],
    tijolo: 1,
    coluna: ['x:coluna_salao', 'x:lz_tocha_azul', 'x:estandarte_gelo', 'x:lz_orbe'],
    chao: ['x:ch_rachadura'],
    longe: [
      ['x:estatua_anjo_a', 5, 5, 0.8],
      ['x:estatua_anjo_a', 32, 5, 0.8],
    ],
    luz: [150, 180, 255],
    tema: 'cripta',
    raios: 1,
    cai: ['#c8d8ff', '#ffffff'],
    vento: 1,
    amb: [8, 12, 40, 0.44],
  },
  q9: {
    ceu: {
      ceu: ['#0c0620', '#2a1658', '#5a3a9c'],
      pd: ['#b8a8e0', '#7a68b0', '#3a2c68'],
      nv: '#6a50b0',
      cor: '#a88aff',
      astro: ['lua', '#e8dcff'],
      est: 1,
      n: 'espelhos',
    },
    cacos: 1,
    piso: 'marmore_preto',
    detalhe: 'espelhos',
    liso: 6,
    alt: 40,
    face: ['#8e7cc8', '#1a1036'],
    vidro: 1,
    coluna: ['x:espelho_magico', 'x:coluna_arcana', 'x:espelho_magico', 'x:cristal_roxo'],
    chao: [],
    longe: [
      ['x:cristal_gigante', 4, 5],
      ['x:cristal_gigante', 33, 5],
      ['x:espelho_magico', 8, 4, 1.5],
      ['x:espelho_magico', 29, 4, 1.5],
    ],
    luz: [190, 160, 255],
    tema: 'cristal',
    espelha: 1,
    sobe: ['#e0d0ff', '#ffffff'],
    amb: [16, 8, 42, 0.38],
  },
  q10: {
    ceu: {
      ceu: ['#3a2050', '#c07a34', '#ffe6a8'],
      pd: ['#ffe8b0', '#c89a48', '#7a5420'],
      nv: '#ffe2ae',
      cor: '#e8b040',
      astro: ['sol', '#fff6d0'],
      n: 'trono',
    },
    piso: 'marmore',
    tom: ['#e8c078', 0.24],
    detalhe: 'trono',
    liso: 7,
    alt: 56,
    face: ['#f0dcae', '#7a5424'],
    tijolo: 1,
    coluna: ['x:coluna_salao', 'x:estandarte', 'x:coluna_salao', 'x:estatua_cavaleiro_n'],
    chao: [],
    longe: [
      ['x:estatua_rei', 7, 4],
      ['x:estatua_rei', 30, 4],
      ['x:estatua_anjo_a', 3.5, 6, 0.7],
      ['x:estatua_anjo_a', 33.5, 6, 0.7],
      ['x:vitral', 10.5, 4, 1.3],
      ['x:vitral', 26.5, 4, 1.3],
    ],
    luz: [255, 220, 130],
    tema: 'cripta',
    sobe: ['#ffe08a', '#fff3c4'],
    amb: [30, 18, 6, 0.34],
  },
  q11: {
    fundo: 'biblioteca',
    fino: 'estante',
    tex: 'gelo',
    piso: 'madeira_escura',
    detalhe: 'biblioteca',
    liso: 5,
    alt: 40,
    face: ['#6a4428', '#150c08'],
    tabua: 1,
    coluna: ['x:pedestal_livro', 'x:candelabro'],
    chao: ['x:livros', 'x:ch_poca', 'x:ch_rachadura'],
    longe: [
      ['x:en_livros_gigantes', 3, 34, 1.3],
      ['x:en_livros_gigantes', 34, 34, 1.3],
      ['x:estante_real', 5, 5, 1.2],
      ['x:estante_real', 9, 4, 1.2],
      ['x:estante_real', 28, 4, 1.2],
      ['x:estante_real', 32, 5, 1.2],
      ['x:es_polvo', 2, 55],
    ],
    luz: [110, 210, 230],
    tema: 'mina',
    bolhas: 1,
    cai: ['#efe3c2', '#d6c398'],
    folhas: 1,
    amb: [4, 26, 38, 0.38],
  },
  q12: {
    ceu: {
      ceu: ['#12061e', '#3a1450', '#a8386a'],
      pd: ['#e88ab0', '#8a3a72', '#3a1440'],
      nv: '#6a2a6a',
      cor: '#ff7ab0',
      astro: ['lua', '#ffe6b0'],
      est: 1,
      n: 'circo',
    },
    baloes: 1,
    piso: 'areia',
    detalhe: 'circo',
    liso: 7,
    alt: 34,
    face: ['#e0b048', '#5a1428'],
    metal: 1,
    coluna: ['x:en_bandeirao_vermelha', 'x:en_barril_flores', 'x:poste_duplo', 'x:lanterna_vermelha'],
    chao: [],
    longe: [
      ['x:tenda_listrada', 4, 6, 1.3],
      ['x:tenda_listrada', 33, 6, 1.3],
      ['x:en_balao', 9, 5, 0.9],
      ['x:en_balao', 28, 5, 0.9],
      ['x:coreto', 3, 34],
      ['x:tenda_listrada', 34, 34],
    ],
    luz: [255, 170, 120],
    tema: 'cripta',
    cai: ['#ffd45a', '#ff6a9a', '#5ac8ff', '#7affa0'],
    folhas: 1,
    amb: [34, 8, 30, 0.3],
  },
  q13: {
    fundo: 'galeria',
    piso: 'cascalho',
    tom: ['#6a4a34', 0.3],
    detalhe: 'mina',
    tex: 'lava',
    liqCor: '#ffffff',
    liso: 6,
    alt: 44,
    face: ['#7a5a40', '#140a06'],
    coluna: ['x:escora', 'x:barril_explosivo', 'x:veio_cobre', 'x:carrinho', 'x:cristal_dourado'],
    chao: ['x:ch_pedrinhas', 'x:ch_rachadura', 'x:ch_ossos'],
    longe: [
      ['x:veio_ouro', 4, 34, 1.3],
      ['x:veio_mitril', 33, 34, 1.3],
      ['x:silo', 5, 6, 1.1],
      ['x:silo', 32, 6, 1.1],
      ['x:ferraria', 10, 4, 0.8],
      ['x:ferraria', 27, 4, 0.8],
    ],
    luz: [255, 160, 80],
    tema: 'mina',
    sobe: ['#ffb04a', '#ff7a2a'],
    amb: [24, 11, 5, 0.5],
  },
  q14: {
    fundo: 'recife',
    piso: 'areia_branca',
    tom: ['#5a6ad0', 0.46],
    detalhe: 'recife',
    liso: 8,
    alt: 36,
    face: ['#a86a9a', '#120a2e'],
    coluna: ['x:cristal_roxo', 'x:cristal_azul', 'x:cogumelo_luz', 'x:en_cristais_mistos'],
    chao: ['x:ch_conchas', 'x:ch_pedrinhas', 'x:ch_conchas'],
    longe: [
      ['x:es_sereia', 4, 34, 1.2],
      ['x:es_tartaruga', 33, 34, 1.2],
      ['x:cristal_gigante', 4, 6],
      ['x:cristal_gigante', 33, 6],
      ['x:es_polvo', 10, 4],
      ['x:es_polvo', 27, 4],
    ],
    luz: [120, 200, 255],
    tema: 'mina',
    tex: 'gelo',
    liqCor: '#3a5ad0',
    bolhas: 1,
    sobe: ['#8affea', '#ff9ae0'],
    amb: [6, 11, 50, 0.48],
  },
  q15: {
    fundo: 'ossos',
    piso: 'terra',
    tom: ['#6a7a58', 0.4],
    detalhe: 'gigantes',
    tex: 'pantano',
    liqCor: '#ffffff',
    liso: 8,
    alt: 54,
    face: ['#7a6a4c', '#12160e'],
    coluna: ['x:lapide', 'x:tumulo_arcano', 'x:arvore_morta', 'x:lapide_quebrada', 'x:estatua_sombria'],
    chao: ['x:ch_ossos', 'x:ossada_grande', 'x:ch_ossos', 'x:ch_rachadura'],
    longe: [
      ['x:en_esqueleto_dragao', 5, 34, 1.1],
      ['x:arvore_morta', 34, 34, 1.4],
      ['x:arco_ruina', 5, 6, 1.1],
      ['x:arco_ruina', 32, 6, 1.1],
      ['x:es_mao', 10, 4, 1.2],
      ['x:es_mao', 27, 4, 1.2],
    ],
    luz: [150, 235, 170],
    tema: 'mina',
    sobe: ['#9affb8', '#d8ffe0'],
    amb: [8, 20, 14, 0.44],
  },
  q16: {
    fundo: 'virada',
    piso: 'grama_seca',
    detalhe: 'virada',
    tex: 'gelo',
    liso: 8,
    alt: 46,
    face: ['#8a5a30', '#2a140a'],
    coluna: ['x:ar_outono_laranja', 'x:ar_outono_amarela', 'x:cogumelo_gigante', 'x:ar_outono_vermelha'],
    chao: ['x:ch_folhas', 'x:ch_palha', 'x:tronco_caido', 'x:ch_folhas'],
    longe: [
      ['x:ar_outono_vermelha', 3, 34, 1.2],
      ['x:ar_outono_amarela', 34, 34, 1.2],
      ['x:ar_outono_laranja', 4, 6, 1.3],
      ['x:ar_outono_laranja', 33, 6, 1.3],
      ['x:lz_lanternas_arvore', 10, 4],
      ['x:lz_lanternas_arvore', 27, 4],
    ],
    luz: [255, 200, 120],
    tema: 'cripta',
    sobe: ['#e08a34', '#c8582a', '#e8b84a'],
    folhaSobe: 1,
    amb: [40, 20, 8, 0.2],
  },
  q17: {
    ceu: {
      ceu: ['#1a3a6a', '#5aa8d0', '#e8c8e0'],
      pd: ['#e0f6ff', '#9ad0e8', '#5a7ab0'],
      nv: '#e0f0fa',
      cor: '#7ad8f0',
      astro: ['sol', '#fff0d0'],
      n: 'vidro',
    },
    cacos: 1,
    piso: 'marmore',
    detalhe: 'vidro',
    liso: 3,
    alt: 58,
    face: ['#bfeaf6', '#2a4a7a'],
    vidro: 1,
    coluna: ['x:en_cristais_mistos', 'x:lz_poste_cristal', 'x:ar_cristal', 'x:vitral'],
    chao: ['x:ch_rachadura'],
    longe: [
      ['x:cristal_gigante', 4, 5, 1.1],
      ['x:cristal_gigante', 33, 5, 1.1],
      ['x:vitral', 9, 4, 1.4],
      ['x:vitral', 28, 4, 1.4],
      ['x:ar_cristal', 3, 34],
      ['x:ar_cristal', 34, 34],
    ],
    luz: [170, 230, 250],
    tema: 'cristal',
    sobe: ['#ffffff', '#c8f4ff'],
    amb: [14, 30, 50, 0.16],
  },
  q18: {
    ceu: {
      ceu: ['#05070c', '#101a26', '#24384a'],
      pd: ['#3a4a5a', '#222e3a', '#10161e'],
      nv: '#3a4a58',
      cor: '#7affb0',
      astro: ['lua', '#d8ffe8'],
      est: 1,
      n: 'trem',
    },
    corre: 1,
    fino: 'ferro',
    piso: 'madeira_escura',
    detalhe: 'trem',
    liso: 2,
    alt: 46,
    face: ['#7a2a2a', '#0c0e12'],
    metal: 1,
    coluna: ['x:candelabro'],
    chao: [],
    longe: [
      ['x:lz_poste_estrela', 6, 4],
      ['x:lz_poste_estrela', 31, 4],
      ['x:estatua_sombria', 10, 5],
      ['x:estatua_sombria', 27, 5],
    ],
    luz: [170, 255, 200],
    tema: 'cripta',
    cai: ['#9ab0a8', '#ffb04a'],
    vento: 1,
    amb: [6, 16, 20, 0.42],
  },
  q19: {
    ceu: {
      ceu: ['#02030a', '#0a1030', '#1c2c60'],
      pd: ['#c8d0e8', '#7a84a8', '#2a3258'],
      nv: '#2a3a70',
      cor: '#a8c8ff',
      astro: ['lua', '#ffffff'],
      est: 1,
      n: 'lua',
    },
    pedras: 1,
    piso: 'pedra_neve',
    tom: ['#aab4dc', 0.3],
    detalhe: 'luar',
    liso: 8,
    alt: 62,
    face: ['#c8d0e8', '#1a2048'],
    coluna: ['x:cristal_azul', 'x:lz_orbe', 'x:es_lua'],
    chao: ['x:ch_pedrinhas', 'x:ch_rachadura'],
    longe: [
      ['x:es_lua', 6, 5, 1.1],
      ['x:es_lua', 31, 5, 1.1],
      ['x:en_telescopio', 10, 5],
      ['x:cristal_gigante', 28, 5],
    ],
    luz: [190, 215, 255],
    tema: 'cristal',
    sobe: ['#ffffff', '#c8dcff'],
    amb: [8, 12, 44, 0.3],
  },
  q20: {
    fundo: 'papel',
    piso: 'areia_branca',
    tom: ['#e8d2a0', 0.4],
    detalhe: 'mapa',
    tex: 'gelo',
    liqCor: '#2a2030',
    liso: 6,
    alt: 26,
    face: ['#e8d8ae', '#5a3a18'],
    coluna: ['x:mesa_mapa', 'x:es_globo', 'x:en_telescopio', 'x:candelabro'],
    chao: ['x:livros', 'x:tesouro'],
    longe: [
      ['x:es_globo', 5, 5, 1.3],
      ['x:es_globo', 32, 5, 1.3],
      ['x:es_dragao_dormindo', 5, 34],
      ['x:veleiro', 32, 33, 0.6],
      ['x:castelo_nevalia', 11, 4, 0.22],
      ['x:castelo_porto', 26, 4, 0.22],
    ],
    luz: [255, 220, 150],
    tema: 'cripta',
    sobe: ['#3a2a1a', '#8a5a2a'],
    folhas: 1,
    amb: [40, 26, 8, 0.12],
  },
};
const temCenario = (id, Q, Q0) => !!LUGAR[id] && (!Q0 || (Q.tema === Q0.tema && Q.tinta === Q0.tinta));
const temaCenario = id => (LUGAR[id] && (LUGAR[id].tex || LUGAR[id].tema)) || null;
/* a segunda folha de pisos só baixa quando alguém usa: espera ela chegar, no máximo 6 s */
async function pisosProntos(id) {
  if (!LUGAR[id]) return;
  for (let i = 0; i < 60 && !pisoIm(FLOORS.marmore_preto); i++) await new Promise(r => setTimeout(r, 100));
}

/* ---------- máscaras: o contorno do piso sem degrau ---------- */
const N = 10;
function mascara(W, H, cheio, liso, extra) {
  const w = W * N,
    h = H * N;
  let a = new Float32Array(w * h),
    b = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) a[y * w + x] = cheio((x / N) | 0, (y / N) | 0) ? 1 : 0;
  for (let q = 0; q < 2 && liso; q++) {
    /* borrão em duas direções, por soma corrida */
    for (let y = 0; y < h; y++) {
      let s = 0;
      for (let x = -liso; x < w; x++) {
        s += a[y * w + Math.min(w - 1, x + liso)] - (x - liso - 1 >= 0 ? a[y * w + x - liso - 1] : 0);
        if (x >= 0) b[y * w + x] = s / (liso * 2 + 1);
      }
    }
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let y = -liso; y < h; y++) {
        s += b[Math.min(h - 1, y + liso) * w + x] - (y - liso - 1 >= 0 ? b[(y - liso - 1) * w + x] : 0);
        if (y >= 0) a[y * w + x] = s / (liso * 2 + 1);
      }
    }
  }
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d'),
    im = g.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = 255;
    im.data[i * 4 + 3] = 255 * clamp((a[i] - 0.42) / 0.16, 0, 1);
  }
  g.putImageData(im, 0, 0);
  if (extra) {
    g.scale(N / T, N / T);
    g.fillStyle = '#fff';
    extra(g);
  }
  return c;
}
const tingida = (m, cor) => {
  const c = document.createElement('canvas');
  c.width = m.width;
  c.height = m.height;
  const g = c.getContext('2d');
  g.drawImage(m, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = cor;
  g.fillRect(0, 0, c.width, c.height);
  return c;
};
/* a mesma máscara ao contrário: pinta o que está fora do piso */
const avesso = (m, cor) => {
  const c = document.createElement('canvas');
  c.width = m.width;
  c.height = m.height;
  const g = c.getContext('2d');
  g.fillStyle = cor;
  g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'destination-out';
  g.drawImage(m, 0, 0);
  return c;
};
const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)),
  entre = (a, b, k) => {
    const p = hx(a),
      q = hx(b);
    return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * k)).join()})`;
  };
/* dentes da engrenagem em volta de cada roda */
const RODAS_Q4 = [
  [18.5, 63, 8.9],
  [7.5, 63, 6.4],
  [29.5, 63, 6.4],
  [18.5, 43, 8.9],
  [8.1, 47, 4.9],
  [28.9, 47, 4.9],
  [8.1, 39, 4.9],
  [28.9, 39, 4.9],
];

/* ---------- montagem ---------- */
function montaQuest(id, rows, B) {
  const L = LUGAR[id],
    W = rows[0].length,
    H = rows.length,
    PW = W * T,
    PH = H * T,
    M = blankMap('dungeon', W, H),
    ch = (x, y) => (y < 0 || y >= H || x < 0 || x >= W ? '#' : rows[y][x] || '#'),
    sol = (x, y) => ch(x, y) === '#' && [ch(x - 1, y), ch(x + 1, y), ch(x, y - 1), ch(x, y + 1)].every(c => c !== '#'),
    /* sebe: parede de um quadro só, no meio do gramado */
    livre = (x, y) => ch(x, y) !== '#',
    sebe = (x, y) =>
      !!(L.folha || L.fino) &&
      ch(x, y) === '#' &&
      !sol(x, y) &&
      ((livre(x - 1, y) && livre(x + 1, y)) || (livre(x, y - 1) && livre(x, y + 1))),
    /* nos lugares soltos no ar, a água vira buraco: dá para ver o céu lá embaixo */
    piso = (x, y) => (ch(x, y) === '~' ? !L.ceu : ch(x, y) !== '#' || sol(x, y) || sebe(x, y)),
    liq = (x, y) => ch(x, y) === '~';
  M.theme = L.tema;
  M.tex = A.theme[L.tex || L.tema];
  M.fog = L.luz;
  M.glow = L.tema === 'lava';
  M.d = { id, tema: L.tema };
  M.quest9 = L;
  M._atm = 1; // o cenário já vem com os próprios detalhes
  M.op = new Uint8Array(W * H);
  const colunas = [],
    agua = [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const c = ch(x, y);
      if (c === '#') M.blk[y * W + x] = 1;
      if (c === '#' && !sol(x, y) && !L.alt) M.op[y * W + x] = 1; // no ar não há parede para tapar a visão
      if (c === '~') {
        M.blk[y * W + x] = 1;
        if (!L.ceu) agua.push([x, y]);
      }
      if (c === 'P') M.start = [x, y];
      if (sol(x, y)) colunas.push([x, y]);
    }
  if (!M.start) M.start = [18, 69];
  M.boss = [18, 8];
  M._poc = [];

  const [cv0, g] = telaChao(PW, PH),
    k = cv0._k,
    /* rascunho em faixas: uma tela inteira a mais não caberia na memória do celular */
    FA = 11 * T,
    ras = document.createElement('canvas');
  ras.width = Math.round(PW * k);
  ras.height = Math.round(FA * k);
  const rg = ras.getContext('2d'),
    faixas = f => {
      for (let y0 = 0; y0 < PH; y0 += FA) {
        rg.setTransform(1, 0, 0, 1, 0, 0);
        rg.globalCompositeOperation = 'source-over';
        rg.globalAlpha = 1;
        rg.clearRect(0, 0, ras.width, ras.height);
        rg.setTransform(k, 0, 0, k, 0, -y0 * k);
        rg.imageSmoothingEnabled = true;
        f(rg, y0, Math.min(PH, y0 + FA));
        rg.setTransform(1, 0, 0, 1, 0, 0);
        rg.globalCompositeOperation = 'source-over';
        const h = Math.min(FA, PH - y0);
        g.drawImage(ras, 0, 0, ras.width, Math.round(h * k), 0, y0, PW, h);
      }
    },
    corta = (c, m, dy = 0) => {
      c.globalCompositeOperation = 'destination-in';
      c.drawImage(m, 0, dy, PW, PH);
      c.globalCompositeOperation = 'source-over';
    };
  if (L.fundo) {
    g.save();
    FUNDO[L.fundo](g, PW, PH);
    g.restore();
    M._opaco = 1;
  }
  const dentes = L.rodas
      ? c => {
          for (const [x, y, r] of RODAS_Q4) {
            c.beginPath();
            c.arc(x * T + 16, y * T + 16, r * T - 2, 0, 7);
            c.fill();
            const n = Math.round(r * 3.2);
            for (let i = 0; i < n; i++) {
              c.save();
              c.translate(x * T + 16, y * T + 16);
              c.rotate((i / n) * 6.2832);
              c.beginPath();
              c.moveTo(-9, -r * T + 6);
              c.lineTo(-6, -r * T - 9);
              c.lineTo(6, -r * T - 9);
              c.lineTo(9, -r * T + 6);
              c.fill();
              c.restore();
            }
          }
        }
      : null,
    MP = mascara(W, H, piso, L.liso, dentes),
    temLiq = agua.length > 0,
    ML = temLiq && mascara(W, H, liq, 6);
  /* desenha com a máscara numa tela do tamanho dela e passa para o chão */
  const pilha = f => {
    const t = document.createElement('canvas');
    t.width = MP.width;
    t.height = MP.height;
    const c = t.getContext('2d');
    c.scale(N / T, N / T);
    f(c);
    g.drawImage(t, 0, 0, PW, PH);
  };
  /* ---------- beirada que desce (plataforma) ---------- */
  if (L.alt) {
    /* a beirada inteira é montada numa tela pequena e vai para o chão de uma vez só */
    pilha(c => {
      if (L.fundo) {
        const s = tingida(MP, '#000');
        c.globalAlpha = 0.16;
        for (const d of [10, 18, 26]) c.drawImage(s, 0, L.alt + d, PW, PH);
        c.globalAlpha = 1;
      }
      const P = 14;
      for (let i = P; i >= 0; i--)
        c.drawImage(tingida(MP, entre(L.face[0], L.face[1], i / P)), 0, (L.alt * i) / P, PW, PH);
    });
    /* junta das pedras, tábuas ou gelo na face da frente */
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        if (!piso(x, y) || piso(x, y + 1)) continue;
        const X = x * T,
          Y = (y + 1) * T,
          a = L.alt;
        g.save();
        g.beginPath();
        g.rect(X, Y, T, a);
        g.clip();
        g.strokeStyle = 'rgba(0,0,0,.34)';
        g.lineWidth = 1.4;
        g.beginPath();
        if (L.tabua || L.tijolo || L.metal)
          for (let j = 8; j < a; j += L.tabua ? 10 : 13) {
            g.moveTo(X, Y + j);
            g.lineTo(X + T, Y + j);
            if (!L.tabua) {
              const m = ((j / 13) | 0) % 2 ? 8 : 24;
              g.moveTo(X + m, Y + j);
              g.lineTo(X + m, Y + j + 13);
            }
          }
        g.stroke();
        if (L.gelo || L.vidro)
          for (let j = 0; j < 4; j++) {
            const q = X + j * 8 + sorte(x, y * 9 + j, 330) * 6,
              l = a * (0.35 + sorte(x, y * 9 + j, 331) * 0.6);
            g.fillStyle = 'rgba(255,255,255,.34)';
            g.beginPath();
            g.moveTo(q - 3, Y);
            g.lineTo(q + 3, Y);
            g.lineTo(q, Y + l);
            g.fill();
          }
        if (L.metal) {
          const q = g.createLinearGradient(0, Y, 0, Y + a);
          q.addColorStop(0.3, 'rgba(255,120,30,0)');
          q.addColorStop(1, 'rgba(255,190,90,.25)');
          g.fillStyle = q;
          g.fillRect(X, Y, T, a);
        }
        g.restore();
      }
  }
  /* ---------- parede do fundo (sala fechada) ---------- */
  if (L.altN) {
    pilha(c => {
      const P = 14;
      for (let i = P; i >= 0; i--)
        c.drawImage(
          tingida(MP, i === P ? entre(L.face[0], '#ffffff', 0.22) : entre(L.face[1], L.face[0], i / P)),
          0,
          (-L.altN * i) / P,
          PW,
          PH,
        );
    });
    for (let y = 1; y < H; y++)
      for (let x = 0; x < W; x++) {
        if (!piso(x, y) || piso(x, y - 1)) continue;
        const X = x * T,
          Y = y * T;
        if (L.folha)
          for (let j = 0; j < 26; j++) {
            const q = X + sorte(x, y * 40 + j, 332) * T,
              z = Y - sorte(x, y * 40 + j, 333) * L.altN,
              v = sorte(x, y * 40 + j, 334);
            g.fillStyle = v < 0.08 ? '#d8405a' : v < 0.5 ? '#2f5a20' : '#6a9a44';
            g.beginPath();
            g.ellipse(q, z, 3.4, 2, v * 6, 0, 7);
            g.fill();
          }
        if (L.tijolo) {
          g.strokeStyle = 'rgba(50,24,4,.45)';
          g.lineWidth = 1.3;
          g.beginPath();
          for (let j = 11; j < L.altN; j += 11) {
            const m = ((j / 11) | 0) % 2 ? 8 : 24;
            g.moveTo(X, Y - j);
            g.lineTo(X + T, Y - j);
            g.moveTo(X + m, Y - j);
            g.lineTo(X + m, Y - j + 11);
          }
          g.stroke();
        }
      }
  }
  /* ---------- piso ---------- */
  const claro = avesso(MP, L.alt ? entre(L.face[0], '#ffffff', 0.5) : 'rgb(0,0,0)'),
    esc = L.alt && avesso(MP, 'rgba(0,0,0,.55)');
  const tapa = (c, idp, x0, y0, x1, y1, a = 1) => {
      const f = FLOORS[idp];
      c.globalAlpha = a;
      for (let y = y0; y < y1; y++)
        for (let x = x0; x < x1; x++) texPiso(c, f, ...texXY(f, x * T, y * T), T, T, x * T, y * T);
      c.globalAlpha = 1;
    },
    K = {
      rodas: L.rodas ? RODAS_Q4 : [],
      regiao: (c, idp, x0, y0, x1, y1) => tapa(c, idp, x0, Math.max(y0, K.a), x1, Math.min(y1, K.b)),
      tapete: (c, idp, x0, y0, x1, y1, a) => tapa(c, idp, x0, Math.max(y0, K.a), x1, Math.min(y1, K.b), a),
      xadrez: (c, p, q, l) => {
        for (let y = K.a; y < K.b; y++)
          for (let x = 0; x < W; x++)
            tapa(c, (((x + 1) / l) | 0) % 2 === ((y / l) | 0) % 2 ? p : q, x, y, x + 1, y + 1);
      },
      /* mancha de outro piso com a beirada torta */
      flor: (c, idp, x, y, a, b) => {
        c.save();
        c.beginPath();
        for (let i = 0; i < 40; i++) {
          const q = (i / 40) * 6.2832,
            r = 1 + 0.12 * Math.sin(q * 5 + x) + 0.07 * Math.sin(q * 11 + y);
          c.lineTo(x + Math.cos(q) * a * r, y + Math.sin(q) * b * r);
        }
        c.clip();
        tapa(
          c,
          idp,
          Math.floor((x - a * 1.3) / T),
          Math.max(K.a, Math.floor((y - b * 1.3) / T)),
          Math.ceil((x + a * 1.3) / T),
          Math.min(K.b, Math.ceil((y + b * 1.3) / T)),
        );
        c.restore();
      },
    };
  faixas((c, y0, y1) => {
    K.a = Math.max(0, Math.floor(y0 / T));
    K.b = Math.min(H, Math.ceil(y1 / T) + 1);
    c.save();
    c.beginPath();
    c.rect(0, y0, PW, y1 - y0);
    c.clip();
    tapa(c, L.piso, 0, K.a, W, K.b);
    if (L.tom) {
      c.globalCompositeOperation = 'multiply';
      c.globalAlpha = L.tom[1] + 0.2;
      c.fillStyle = L.tom[0];
      c.fillRect(0, y0, PW, y1 - y0);
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';
    }
    if (DETALHE[L.detalhe]) {
      c.save();
      DETALHE[L.detalhe](c, K);
      c.restore();
    }
    /* manchas largas, para o piso não parecer repetido, e sombra junto da parede */
    for (let i = 0; i < 90; i++) {
      const y = sorte(i, 2, 335) * PH;
      if (y > y0 - 120 && y < y1 + 120)
        mancha(c, sorte(i, 1, 335) * PW, y, 60 + sorte(i, 3, 335) * 70, i % 4 ? [0, 0, 0] : L.luz, i % 4 ? 0.16 : 0.09);
    }
    if (L.altN)
      for (let y = K.a; y < K.b; y++)
        for (let x = 0; x < W; x++)
          if (piso(x, y) && !piso(x, y - 1)) {
            const q = c.createLinearGradient(0, y * T, 0, y * T + 20);
            q.addColorStop(0, 'rgba(0,0,0,.5)');
            q.addColorStop(1, 'rgba(0,0,0,0)');
            c.fillStyle = q;
            c.fillRect(x * T, y * T, T, 20);
          }
    c.restore();
    corta(c, MP);
    /* fio de luz na quina de cima e sombra na de baixo: dá espessura à beirada */
    c.globalCompositeOperation = 'source-atop';
    c.drawImage(claro, 0, L.alt ? -2.6 : 2.6, PW, PH);
    if (esc) c.drawImage(esc, 0, 2.2, PW, PH);
    c.globalCompositeOperation = 'source-over';
  });
  if (L.fino)
    for (let y = 33; y < H; y++)
      for (let x = 0; x < W; x++)
        if (sebe(x, y)) FINO[L.fino](g, x * T, y * T, ch(x, y - 1) === '#', ch(x, y + 1) === '#', x, y);
  if (L.folha)
    for (let y = 33; y < H; y++)
      for (let x = 0; x < W; x++) {
        if (!sebe(x, y)) continue;
        const X = x * T,
          Y = y * T,
          v = ch(x, y - 1) === '#', // sebe em pé: continua a de cima, sem face no meio
          b = ch(x, y + 1) === '#';
        g.fillStyle = 'rgba(0,0,0,.3)';
        g.fillRect(X + 3, Y + 24, T, 14);
        for (let j = 0; j < 130; j++) {
          const q = sorte(x, y * 200 + j, 340),
            z = sorte(x, y * 200 + j, 341),
            cor = sorte(x, y * 200 + j, 342),
            alto = z < 0.62,
            yy = Y - 14 + z * (b ? 46 : 44);
          g.fillStyle =
            cor < 0.05 && alto
              ? '#d8405a'
              : alto || v
                ? cor < 0.5
                  ? '#3f7a2a'
                  : '#5f9a3c'
                : cor < 0.5
                  ? '#1c3a14'
                  : '#28501c';
          g.beginPath();
          g.ellipse(X + q * T, yy, 4.6, 3, cor * 6, 0, 7);
          g.fill();
        }
      }
  /* ---------- líquido ---------- */
  if (temLiq) {
    const TI = M.tex,
      kt = TI.width / 256,
      m2 = tingida(ML, 'rgba(0,0,0,.6)');
    g.drawImage(m2, 0, -3, PW, PH);
    faixas((c, y0, y1) => {
      if (L.liq) {
        /* areia movediça: redemoinhos na areia escura */
        tapa(c, L.liq, 0, Math.floor(y0 / T), W, Math.min(H, Math.ceil(y1 / T) + 1));
        for (const [x, y] of agua)
          if ((x + y * 3) % 5 === 0)
            for (let q = 1; q < 5; q++)
              naLinha(c, q % 2 ? 'rgba(60,26,6,.5)' : 'rgba(255,214,150,.4)', 2, () =>
                c.ellipse(x * T + 16, y * T + 16, q * 11, q * 7, 0, q, q + 5),
              );
      } else
        for (let y = Math.floor(y0 / 256) * 256; y < y1; y += 256)
          for (let x = 0; x < PW; x += 256) c.drawImage(TI, 0, 576 * kt, 256 * kt, 256 * kt, x, y, 256, 256);
      if (L.tex) {
        c.globalCompositeOperation = 'multiply';
        c.fillStyle = L.liqCor || '#5a9aa8';
        c.fillRect(0, y0, PW, y1 - y0);
      }
      c.globalCompositeOperation = 'source-over';
      corta(c, ML, 2);
    });
  }
  /* o brilho que anda na água e na lava, já com o contorno redondo */
  if (temLiq && !L.liq) {
    M._liq9 = [new Path2D(), new Path2D(), new Path2D()];
    for (const [x, y] of agua) {
      const p = M._liq9[y < 33 ? 0 : y < 53 ? 1 : 2];
      const X = x * T + 16,
        Y = y * T + 18,
        d = liq(x + 1, y),
        b = liq(x, y + 1);
      p.moveTo(X + 14, Y);
      p.arc(X, Y, 14, 0, 7);
      if (d) p.rect(X, Y - 14, T, 28);
      if (b) p.rect(X - 14, Y, 28, T);
      if (d && b && liq(x + 1, y + 1)) p.rect(X, Y, T, T);
    }
  }
  M.ground = cv0;
  for (const q of [ras]) q.width = q.height = 0;

  /* ---------- objetos ---------- */
  const poe = (s, x, y, sc = 1, fl) => {
    const S = objSrc(s);
    if (!S || !S.r) return;
    const raso = s.startsWith('x:ch_'),
      by = (y + 1) * T - 3,
      o = { s, x: x * T + 16 - S.r[2] / 2, y: raso ? y * T + 16 - S.r[3] / 2 : by - S.r[3], by: raso ? 1 : by };
    if (sc !== 1) o.sc = sc;
    if (fl) o.fl = 1;
    M.objs.push(o);
  };
  colunas.forEach(([x, y]) => {
    /* o par dos dois lados é sempre igual */
    const mx = x > 18 ? 37 - x : x;
    poe(L.coluna[(mx * 3 + (y > 52 ? y : y + 1)) % L.coluna.length], x, y, 1, x > 18);
  });
  for (const [s, x, y, sc] of L.longe) poe(s, x, y, sc || 1, x > 18.5);
  /* encostados na parede do fundo, em cima da linha dela: ninguém passa por dentro */
  if (L.parede) {
    let u = -9;
    for (let y = 32; y < H; y++)
      for (let x = 3; x < W - 3; x++)
        if (
          ch(x, y) !== '#' &&
          !piso(x, y - 1) &&
          (x < 15 || x > 22) &&
          Math.abs(x + y * 7 - u) > 4 &&
          sorte(x, y, 336) < 0.42
        ) {
          poe(L.parede[(sorte(x, y, 337) * L.parede.length) | 0], x, y - 1, 1, x > 18);
          u = x + y * 7;
        }
  }
  if (L.chao.length)
    for (let i = 0, n = 0; i < 200 && n < 16; i++) {
      const x = 4 + ((sorte(i, 1, 338) * 30) | 0),
        y = 34 + ((sorte(i, 2, 338) * 38) | 0);
      if (![-1, 0, 1].every(a => ch(x + a, y) === '.') || ch(x, y + 1) !== '.' || (x > 15 && x < 22)) continue;
      poe(L.chao[(sorte(i, 3, 338) * L.chao.length) | 0], x, y);
      n++;
    }
  M.cor9 = L.luz;
  luzesObj(M);
  return M;
}
/* luzes do lugar, no lugar das luzes iguais de antes */
const luzesCenario = id => {
  const c = LUGAR[id].luz,
    /* nos lugares escuros a luz da sala é menor: sobra sombra em volta */
    e = { q6: 0.8, q7: 0.66, q8: 0.85, q10: 0.8, q13: 0.8, q14: 0.85 }[id] || 1,
    z = (x, y, r) => ({ x: x * T, y: y * T, r: r * e, c, f: LUGAR[id].tema === 'lava' ? 1 : undefined, p: 0 });
  return [
    z(19, 63.5, 330),
    z(8, 63, 230),
    z(30, 63, 230),
    z(19, 43.5, 320),
    z(8, 43, 220),
    z(30, 43, 220),
    z(19, 53, 170),
    z(19, 34, 170),
  ];
};

/* ---------- o que se mexe ---------- */
/* engrenagem pronta, por tamanho */
const DENTADA = {};
function dentada(r) {
  if (DENTADA[r]) return DENTADA[r];
  const c = document.createElement('canvas'),
    n = Math.round(r / 9);
  c.width = c.height = r * 2 + 30;
  const g = c.getContext('2d');
  g.translate(r + 15, r + 15);
  const q = g.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
  q.addColorStop(0, '#9a6c26');
  q.addColorStop(1, '#3a240a');
  g.fillStyle = q;
  g.beginPath();
  for (let i = 0; i < n * 4; i++) {
    const a = (i / (n * 4)) * 6.2832,
      z = i % 4 < 2 ? r + 11 : r - 3;
    g.lineTo(Math.cos(a) * z, Math.sin(a) * z);
  }
  g.closePath();
  g.moveTo(r * 0.72, 0);
  g.arc(0, 0, r * 0.72, 0, 6.2832, true);
  g.fill('evenodd');
  g.lineWidth = r * 0.1;
  g.strokeStyle = '#7a5420';
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(Math.cos(i * 1.0472) * r * 0.76, Math.sin(i * 1.0472) * r * 0.76);
    g.stroke();
  }
  g.fillStyle = '#b8862e';
  g.beginPath();
  g.arc(0, 0, r * 0.2, 0, 7);
  g.fill();
  g.strokeStyle = 'rgba(255,220,140,.35)';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(0, 0, r * 0.98, 0, 7);
  g.stroke();
  return (DENTADA[r] = c);
}
const ENGRENAGENS = [
  [2, 14, 150, 0.12],
  [36, 24, 190, -0.09],
  [1, 34, 120, -0.15],
  [37, 45, 150, 0.12],
  [4, 53, 170, 0.1],
  [34, 55, 110, -0.17],
  [2, 73, 150, -0.12],
  [36, 71, 170, 0.1],
  [12, 33, 90, 0.2],
  [25, 53, 90, -0.2],
];
/* o céu está longe e quase não anda: é desenhado 16 vezes por segundo numa tela à parte, no tamanho certo da tela do aparelho */
const CEU = { cv: null, t: 0, L: null };
function ceu(c, L) {
  const k = c.getTransform().a,
    w = Math.ceil((vw + 8) * k),
    h = Math.ceil((vh + 8) * k);
  if (!CEU.cv || CEU.cv.width !== w || CEU.cv.height !== h) {
    CEU.cv = document.createElement('canvas');
    CEU.cv.width = w;
    CEU.cv.height = h;
    CEU.g = CEU.cv.getContext('2d', { alpha: false });
    CEU.L = null;
  }
  if (CEU.L !== L || now - CEU.t > 60 || now < CEU.t) {
    CEU.L = L;
    CEU.t = now;
    CEU.g.setTransform(k, 0, 0, k, (4 - camX) * k, (4 - camY) * k);
    ceuTorre(CEU.g, { torre: L.ceu, longe: L._l || (L._l = longeTor(L.ceu)) });
  }
  c.drawImage(CEU.cv, camX - 4, camY - 4, w / k, h / k);
}
/* antes do chão: o que aparece embaixo e em volta das plataformas soltas no ar */
function atras(c, M) {
  const L = M.quest9;
  if (!L.ceu) return;
  ceu(c, L);
  const t = now / 1000,
    liso = c.imageSmoothingEnabled;
  c.imageSmoothingEnabled = true;
  if (L.rodas)
    for (const [x, y, r, v] of ENGRENAGENS) {
      const X = x * T,
        Y = y * T;
      if (X + r < camX - 20 || X - r > camX + vw + 20 || Y + r < camY - 20 || Y - r > camY + vh + 20) continue;
      const im = dentada(r);
      c.save();
      c.translate(X, Y);
      c.rotate(t * v);
      c.drawImage(im, -im.width / 2, -im.height / 2);
      c.restore();
    }
  if (L.cacos)
    /* cacos de espelho boiando no vazio */
    for (let i = 0; i < (CELULAR ? 10 : 20); i++) {
      const x = hsh(i + 3) * 38 * T,
        y = hsh(i + 60) * 74 * T + Math.sin(t * 0.5 + i) * 10,
        s = 16 + hsh(i + 20) * 30;
      if (x < camX - 60 || x > camX + vw + 60 || y < camY - 60 || y > camY + vh + 60) continue;
      c.save();
      c.translate(x, y);
      c.rotate(Math.sin(t * 0.2 + i * 2) * 0.5 + i);
      c.fillStyle = `rgba(190,176,240,${0.28 + 0.18 * Math.sin(t + i)})`;
      c.strokeStyle = 'rgba(240,232,255,.75)';
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(0, -s);
      c.lineTo(s * 0.5, -s * 0.1);
      c.lineTo(s * 0.16, s);
      c.lineTo(-s * 0.45, s * 0.2);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
    }
  if (L.baloes)
    for (let i = 0; i < (CELULAR ? 7 : 14); i++) {
      const x = hsh(i + 3) * 40 * T + Math.sin(t * 0.4 + i) * 20,
        y =
          ((hsh(i + 60) * 80 * T - t * (14 + hsh(i) * 14)) % (80 * T)) +
          80 * T * (t * (14 + hsh(i) * 14) > hsh(i + 60) * 80 * T ? 1 : 0) -
          60;
      if (x < camX - 50 || x > camX + vw + 50 || y < camY - 90 || y > camY + vh + 50) continue;
      const s = 15 + hsh(i + 20) * 13;
      c.fillStyle = ['#e0405a', '#f0b848', '#4aa8e0', '#9a5ae0', '#5ac87a'][i % 5];
      c.beginPath();
      c.ellipse(x, y, s, s * 1.2, 0, 0, 7);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,.4)';
      c.beginPath();
      c.ellipse(x - s * 0.35, y - s * 0.4, s * 0.2, s * 0.36, 0.5, 0, 7);
      c.fill();
      c.strokeStyle = 'rgba(240,230,210,.7)';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(x, y + s * 1.2);
      c.quadraticCurveTo(x + Math.sin(t + i) * 8, y + s * 2.2, x, y + s * 3.4);
      c.stroke();
    }
  if (L.pedras)
    for (let i = 0; i < (CELULAR ? 9 : 18); i++) {
      const x = hsh(i + 3) * 40 * T,
        y = hsh(i + 60) * 74 * T + Math.sin(t * 0.4 + i) * 12,
        s = 9 + hsh(i + 20) * 22;
      if (x < camX - 60 || x > camX + vw + 60 || y < camY - 60 || y > camY + vh + 60) continue;
      c.save();
      c.translate(x, y);
      c.rotate(t * 0.08 * (i % 2 ? 1 : -1) + i);
      c.fillStyle = '#5a6288';
      c.beginPath();
      for (let q = 0; q < 8; q++) {
        const a = (q / 8) * 6.2832,
          z = s * (0.75 + 0.35 * hsh(i * 9 + q));
        c.lineTo(Math.cos(a) * z, Math.sin(a) * z);
      }
      c.fill();
      c.fillStyle = '#b8c0dc';
      c.beginPath();
      for (let q = 0; q < 8; q++) {
        const a = (q / 8) * 6.2832,
          z = s * 0.78 * (0.75 + 0.35 * hsh(i * 9 + q));
        c.lineTo(Math.cos(a) * z - s * 0.12, Math.sin(a) * z - s * 0.14);
      }
      c.fill();
      c.restore();
    }
  if (L.corre) {
    /* o trem anda: postes, luzes e dormentes passam por baixo */
    const v = t * 620;
    c.fillStyle = 'rgba(120,150,150,.2)';
    for (let i = 0; i < 26; i++) {
      const y = camY + hsh(i + 7) * vh,
        w = 60 + hsh(i) * 220;
      c.fillRect(camX + vw - ((hsh(i + 40) * vw * 1.6 + v * (0.5 + hsh(i + 2))) % (vw + w)), y, w, 1.6);
    }
    for (let i = 0; i < 3; i++) {
      const x = camX + vw + 80 - ((i * 700 + v) % (vw + 700));
      c.fillStyle = '#0a0e14';
      c.fillRect(x, camY, 12, vh);
      c.fillRect(x - 34, camY + vh * 0.2, 80, 7);
      c.globalCompositeOperation = 'lighter';
      c.drawImage(brilhoTex(150, 255, 190), x - 64, camY + vh * 0.2 - 60, 140, 140);
      c.globalCompositeOperation = 'source-over';
    }
  }
  c.imageSmoothingEnabled = liso;
}
/* depois do chão */
function porCima(c, M) {
  const L = M.quest9,
    t = now / 1000;
  if (M._liq9 && forca()) {
    const lv = (L.tex || L.tema) === 'lava',
      im = lv ? brilhoTex(255, 170, 60) : L.tema === 'abismo' ? brilhoTex(200, 90, 255) : brilhoTex(150, 230, 240);
    M._liq9.forEach((p, i) => {
      const y0 = [16, 34, 54][i] * T;
      if (camY > y0 + 20 * T || camY + vh < y0) return;
      c.save();
      c.clip(p);
      c.globalCompositeOperation = 'lighter';
      for (let q = 0; q < 14; q++) {
        const x = ((hsh(q + 5) * 38 * T + t * (lv ? 9 : 16)) % (40 * T)) - T,
          y = y0 + hsh(q + 40) * 18 * T + Math.sin(t * 0.7 + q) * 12;
        c.globalAlpha = (lv ? 0.34 : 0.22) + 0.1 * Math.sin(t * 1.6 + q * 2);
        c.drawImage(im, x - 70, y - 34, 140, 68);
      }
      c.restore();
    });
  }
  if (L.bolhas && forca()) {
    /* luz da superfície dançando no convés */
    c.save();
    c.globalCompositeOperation = 'lighter';
    const im = brilhoTex(60, 170, 190);
    for (let i = 0; i < (CELULAR ? 5 : 9); i++) {
      const x = camX + ((hsh(i) * vw * 1.4 + Math.sin(t * 0.3 + i) * 60) % (vw * 1.2)) - 60,
        y = camY + hsh(i + 9) * vh + Math.cos(t * 0.4 + i * 2) * 40;
      c.globalAlpha = 0.1 + 0.05 * Math.sin(t * 1.4 + i);
      c.drawImage(im, x - 130, y - 60, 260, 120);
    }
    c.restore();
  }
  if (L.raios) {
    /* raio cruzando o céu: clareia as torres e o chão por um instante */
    const k = clarao();
    if (k > 0) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.fillStyle = `rgba(130,150,230,${0.15 * k})`;
      c.fillRect(camX - 4, camY - 4, vw + 8, vh + 8);
      c.restore();
    }
  }
}
{
  const g0 = drawGround;
  $set_drawGround(function (c, M) {
    if (!M.quest9) return g0(c, M);
    atras(c, M);
    const r = g0(c, M);
    porCima(c, M);
    return r;
  });
}
/* pétalas, areia, neve, brasas, bolhas e fios soltos */
setInterval(() => {
  const L = MAP && MAP.quest9;
  if (!L || SCREEN !== 'game' || document.hidden) return;
  const n = forca() ? 2 : 1;
  for (let i = 0; i < n; i++) {
    if (L.cai)
      part({
        x: camX + rnd(-60, vw),
        y: camY + (L.vento ? rnd(-10, vh * 0.7) : -8),
        vx: L.vento ? rnd(90, 190) : rnd(8, 40),
        vy: L.vento ? rnd(10, 46) : rnd(30, 66),
        life: 4200,
        s0: rnd(2, 4),
        s1: 1.6,
        col: pick(L.cai),
        shape: L.folhas ? 'leaf' : 'glow',
        blend: L.folhas ? 'source-over' : 'lighter',
        drag: 1,
        a: L.folhas ? 0.9 : 0.6,
      });
    if (L.sobe)
      part({
        x: camX + rnd(0, vw),
        y: camY + rnd(vh * 0.3, vh + 8),
        vx: rnd(-16, 16),
        vy: rnd(-90, -40),
        life: 2600,
        s0: rnd(1.6, 3.4),
        s1: 0.5,
        col: pick(L.sobe),
        shape: L.folhaSobe ? 'leaf' : 'spark',
        blend: L.folhaSobe ? 'source-over' : 'lighter',
        drag: 1,
      });
    if (L.bolhas)
      part({
        x: camX + rnd(0, vw),
        y: camY + rnd(vh * 0.2, vh),
        vx: rnd(-8, 8),
        vy: rnd(-60, -26),
        life: 3000,
        s0: rnd(2, 5),
        s1: 5,
        col: '#9fe6f0',
        shape: 'glow',
        drag: 1,
        a: 0.5,
      });
    if (L.fios && Math.random() < 0.5)
      part({
        x: camX + rnd(0, vw),
        y: camY + rnd(0, vh),
        vx: rnd(-6, 6),
        vy: rnd(6, 16),
        life: 3600,
        s0: 2.4,
        s1: 1,
        col: '#d8c4ee',
        shape: 'glow',
        drag: 1,
        a: 0.6,
      });
  }
}, 240);

export { LUGAR, luzesCenario, montaQuest, pisosProntos, temaCenario, temCenario };
