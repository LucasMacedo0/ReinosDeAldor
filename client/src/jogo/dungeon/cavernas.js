/* =====================================================================
   PINTURA DAS CAVERNAS (v160) — borda de pedra solta, manchas, cascalho e
   poças de luz pintadas no chão uma vez só; móveis e objetos encostados nas
   paredes; e o marco no salão do chefe. O que existe em cada caverna está em
   dados/dungeons/cavernas.js.
   ===================================================================== */
import { T } from '../../core/util.js';
import { CAV, semente } from '../../dados/dungeons/cavernas.js';
import { objFoot, objSrc, luzesObj } from '../../motor/desenho/objetos.js';
import { decoAnim } from '../mundo/mapas.js';

const SEM_PE = /^d:(bones|web|mush)|cogumelo_luz|lampiao_chao|^x:velas/,
  rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

/* a textura do alto da parede como tinta, para as pedras da borda casarem com ela */
function tintaPedra(c, TI, v) {
  const k = TI.width / 256,
    q = document.createElement('canvas');
  q.width = q.height = 256 * k;
  q.getContext('2d').drawImage(
    TI,
    0,
    v * k,
    256 * k,
    (v === 512 ? 64 : 256) * k,
    0,
    0,
    256 * k,
    (v === 512 ? 64 : 256) * k,
  );
  const p = c.createPattern(q, 'repeat');
  if (p.setTransform) p.setTransform(new DOMMatrix([1 / k, 0, 0, 1 / k, 0, 0]));
  return p;
}
function pedra(c, R, x, y, r, tinta) {
  const f = R() * 6,
    n = 6 + ((R() * 3) | 0),
    P = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + f,
      z = r * (0.78 + R() * 0.38);
    P.push([x + Math.cos(a) * z, y + Math.sin(a) * z * 0.76]);
  }
  const forma = (dx, dy, s = 1) => {
    c.beginPath();
    for (const [a, b] of P) c.lineTo(x + (a - x) * s + dx, y + (b - y) * s + dy);
    c.closePath();
  };
  c.fillStyle = 'rgba(0,0,0,.42)';
  forma(1.4, 2.6, 1.14);
  c.fill();
  c.fillStyle = tinta;
  forma(0, 0);
  c.fill();
  c.fillStyle = 'rgba(0,0,0,.26)';
  c.fill();
  /* luz em cima e sombra embaixo, para a pedra ter volume */
  c.fillStyle = 'rgba(255,255,255,.17)';
  forma(-r * 0.12, -r * 0.2, 0.62);
  c.fill();
  c.strokeStyle = 'rgba(0,0,0,.4)';
  c.lineWidth = 0.8;
  forma(0, 0);
  c.stroke();
}
function mancha(c, x, y, r, cor, a, modo) {
  const G = c.createRadialGradient(x, y, 0, x, y, r);
  G.addColorStop(0, rgba(cor, a));
  G.addColorStop(1, rgba(cor, 0));
  if (modo) c.globalCompositeOperation = modo;
  c.fillStyle = G;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  if (modo) c.globalCompositeOperation = 'source-over';
}

/* neve acumulada no chão: montinho baixo, de borda macia, com sombra azulada embaixo. O desenho antigo parecia uma nuvem parada */
function neve(c, tx, ty) {
  const R = semente('neve:' + tx + ':' + ty),
    X = tx * T + 16,
    Y = ty * T + 16,
    B = [];
  for (let i = 0; i < 15; i++) {
    const a = R() * 6.283,
      d = Math.sqrt(R());
    B.push([X + Math.cos(a) * d * 40, Y + Math.sin(a) * d * 17, 13 + R() * 11]);
  }
  const borrao = (cor, al, dy, k) => {
    for (const [x, y, r] of B) {
      c.save();
      c.translate(x, y + dy);
      c.scale(1, 0.56);
      const G = c.createRadialGradient(0, 0, 0, 0, 0, r * k);
      G.addColorStop(0, rgba(cor, al));
      G.addColorStop(0.55, rgba(cor, al * 0.7));
      G.addColorStop(1, rgba(cor, 0));
      c.fillStyle = G;
      c.fillRect(-r * k, -r * k, r * k * 2, r * k * 2);
      c.restore();
    }
  };
  borrao([38, 62, 98], 0.16, 4, 1.12);
  borrao([206, 224, 240], 0.34, 0, 1);
  borrao([246, 251, 255], 0.3, -2.5, 0.62);
  for (let i = 0; i < 12; i++) {
    c.fillStyle = `rgba(255,255,255,${0.45 + R() * 0.45})`;
    c.fillRect(X + (R() - 0.5) * 78, Y + (R() - 0.5) * 32, 1, 1);
  }
}

/* coloca objetos sem fechar caminho: cada peça só fica se todo o resto continuar ligado ao começo.
   ch(x, y) = letra do mapa; longe(x, y, n) = a n quadros do começo, da saída e do chefe */
function kitObjetos(M, ch, longe, c) {
  const W = M.W,
    H = M.H;
  const conta = () => {
      const V = new Uint8Array(W * H),
        q = [M.start[1] * W + M.start[0]];
      let n = 0;
      V[q[0]] = 1;
      while (q.length) {
        const k = q.pop();
        n++;
        for (const j of [k + 1, k - 1, k + W, k - W])
          if (!V[j] && !M.blk[j]) {
            V[j] = 1;
            q.push(j);
          }
      }
      return n;
    },
    /* a peça deixaria só um quadro para passar onde antes cabiam dois ou mais? Era aí que o herói enroscava em pedra e barril */
    solto = (x, y) => !'#T~'.includes(ch(x, y)),
    aperta = F =>
      F.some(([a, b]) =>
        [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].some(([dx, dy]) => {
          const X = a + dx,
            Y = b + dy,
            livre = (p, q) => solto(p, q) && !M.blk[q * W + p];
          if (!livre(X, Y) || livre(X + dx, Y + dy) || livre(X - dx, Y - dy)) return false;
          return livre(X + dy, Y + dx) && livre(X - dy, Y - dx);
        }),
      ),
    poe = (s, x, y, sc = 1, forca = 0) => {
      const S = objSrc(s);
      if (!S || !S.r) return false;
      const [, , w, h] = S.r,
        piso = s.startsWith('x:ch_') || s === 'd:bones',
        by = (y + 1) * T - 3,
        o = { s, x: x * T + 16 - w / 2, y: by - h, by: s === 'd:bones' ? y * T : by };
      if (piso && s !== 'd:bones') o.y = y * T + 16 - h / 2;
      if (sc !== 1) o.sc = sc;
      if (s === 'd:web') o.y -= 12;
      if (!piso && !SEM_PE.test(s)) {
        const F = objFoot(o).filter(([a, b]) => a > 0 && b > 0 && a < W - 1 && b < H - 1 && !M.blk[b * W + a]);
        if (F.some(([a, b]) => !'.,'.includes(ch(a, b)) || !longe(a, b, forca ? 2 : 3))) return false;
        const n = conta();
        for (const [a, b] of F) M.blk[b * W + a] = 1;
        if ((forca < 2 && aperta(F)) || conta() !== n - F.length) {
          for (const [a, b] of F) M.blk[b * W + a] = 0;
          return false;
        }
      }
      if (c && s === 'x:ch_neve_monte') {
        neve(c, x, y);
        return true;
      }
      M.objs.push(o);
      if (s.startsWith('d:')) decoAnim(M, s, x * T, y * T);
      return true;
    };
  /* o marco do chefe entra sempre: procura um lugar folgado em volta do ponto certo e, se não houver, fica no próprio ponto */
  const marco = (s, x, y, sc, vale) => {
    for (const forca of [1, 2])
      for (let r = 0; r <= (forca === 1 ? 4 : 2); r++)
        for (let dy = -r; dy <= r; dy++)
          for (const dx of r === Math.abs(dy) ? [0] : [r - Math.abs(dy), Math.abs(dy) - r])
            if (vale(x + dx, y + dy) && poe(s, x + dx, y + dy, sc, forca)) return [x + dx, y + dy];
    return null;
  };
  return { conta, poe, marco };
}

/* rows = mapa em texto; c = tela do chão; TI = textura do tema */
function pintaCaverna(M, d, rows, c, TI) {
  const C = CAV[d.cav];
  if (!C) return;
  const R = semente('pinta:' + d.cav + ':' + (d.andar | 0) + ':' + rows[0].length),
    W = M.W,
    H = M.H,
    ch = (x, y) => (y < 0 || y >= H || x < 0 || x >= W ? '#' : rows[y][x] || '#'),
    par = (x, y) => '#T'.includes(ch(x, y)),
    chao = (x, y) => !par(x, y) && ch(x, y) !== '~',
    longe = (x, y, n) =>
      [M.start, M.exit, M.boss].every(p => !p || Math.max(Math.abs(p[0] - x), Math.abs(p[1] - y)) >= n);

  /* ---------- chão ---------- */
  for (let i = 0; i < W * H * 0.05; i++) {
    const x = R() * W * T,
      y = R() * H * T;
    if (chao(x >> 5, y >> 5)) mancha(c, x, y, 34 + R() * 60, [0, 0, 0], 0.12 + R() * 0.16);
  }
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      if (!chao(x, y)) continue;
      /* cascalho e poeira do tema, mais junto da parede */
      const e = par(x - 1, y) || par(x + 1, y) || par(x, y - 1) || par(x, y + 1);
      for (let n = e ? 4 : R() < 0.35 ? 2 : 0; n > 0; n--) {
        const a = x * T + R() * T,
          b = y * T + R() * T,
          r = 0.7 + R() * 2.1;
        c.globalAlpha = 0.75;
        c.fillStyle = 'rgba(0,0,0,.45)';
        c.beginPath();
        c.ellipse(a + 0.6, b + 0.9, r, r * 0.7, 0, 0, 7);
        c.fill();
        c.fillStyle = C.salpico[(R() * C.salpico.length) | 0];
        c.beginPath();
        c.ellipse(a, b, r, r * 0.7, 0, 0, 7);
        c.fill();
        c.globalAlpha = 1;
      }
    }

  /* ---------- borda de pedra: esconde o quadriculado da parede ---------- */
  const alto = tintaPedra(c, TI, 256),
    face = tintaPedra(c, TI, 512),
    RM = semente('margem:' + d.cav + ':' + (d.andar | 0));
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      if (par(x, y)) continue;
      const px = x * T,
        py = y * T,
        liq = ch(x, y) === '~';
      /* margem da poça e do rio: pedrinhas quebram o corte reto do quadro */
      if (liq && ch(x, y - 1) !== '~' && !par(x, y - 1))
        for (let n = 0; n < 4; n++) pedra(c, RM, px + n * 9 + RM() * 5, py + 1 + RM() * 4, 2.6 + RM() * 3, face);
      if (liq && ch(x, y + 1) !== '~' && !par(x, y + 1))
        for (let n = 0; n < 4; n++) pedra(c, RM, px + n * 9 + RM() * 5, py + 31 - RM() * 4, 2.6 + RM() * 3, face);
      for (const s of [-1, 1])
        if (liq && ch(x + s, y) !== '~' && !par(x + s, y))
          for (let n = 0; n < 4; n++)
            pedra(c, RM, px + 16 + s * (15 - RM() * 4), py + n * 9 + RM() * 5, 2.6 + RM() * 3, face);
      if (par(x, y - 1) && !liq)
        for (let n = 0; n < 2; n++) if (R() < 0.55) pedra(c, R, px + R() * 32, py + 1 + R() * 5, 2.4 + R() * 4, face);
      for (const s of [-1, 1])
        if (par(x + s, y)) {
          const bx = px + 16 + s * 16;
          for (let n = 0; n < 3; n++) pedra(c, R, bx + s * (1 - R() * 4), py + n * 11 + R() * 9, 5 + R() * 5.5, alto);
        }
      if (par(x, y + 1))
        for (let n = 0; n < 3; n++) pedra(c, R, px + n * 11 + R() * 9, py + 31 + R() * 3, 5 + R() * 5, alto);
    }

  /* quinas da parede de frente: pedras cobrem os degraus */
  const frente = (x, y) => par(x, y) && (!par(x, y + 1) || !par(x, y + 2));
  for (let y = 1; y < H - 2; y++)
    for (let x = 1; x < W - 1; x++) {
      if (!frente(x, y)) continue;
      const px = x * T,
        py = y * T;
      if (!frente(x, y - 1) && par(x, y - 1))
        for (let n = 0; n < 4; n++) pedra(c, R, px + n * 8 + R() * 8, py - 1 + R() * 5, 5 + R() * 5, alto);
      for (const s of [-1, 1])
        if (par(x + s, y) && !frente(x + s, y))
          for (let n = 0; n < 4; n++)
            pedra(c, R, px + 16 + s * (15 - R() * 5), py + n * 8 + R() * 8, 5 + R() * 5, alto);
    }

  if (d.soChao) return;
  /* ---------- objetos ---------- */
  const { poe, marco } = kitObjetos(M, ch, longe, c),
    usado = [],
    espaco = (x, y, n) => !usado.some(([a, b]) => Math.abs(a - x) + Math.abs(b - y) < n);

  /* o marco do salão do chefe entra primeiro */
  const [bx, by] = M.boss || M.start;
  for (const [s, dx, dy, sc] of C.marco) {
    const onde = marco(s, bx + dx, by + dy, sc, (x, y) => chao(x, y) && !M.blk[y * W + x]);
    if (onde) usado.push(onde);
  }
  /* trilhos da mina, nos trechos retos */
  if (C.trilho) {
    let n = 0;
    for (let y = 5; y < H - 4 && n < 12; y++)
      for (let x = 3; x < W - 9 && n < 12; x++) {
        let L = 0;
        while (chao(x + L, y) && chao(x + L, y - 1) && chao(x + L, y + 1) && !M.blk[y * W + x + L]) L++;
        if (L >= 6 && R() < 0.5 && espaco(x, y, 5)) {
          for (let i = 1; i + 2 < L && n < 12; i += 3, n++) poe('x:ch_trilho_h', x + i, y);
          usado.push([x + (L >> 1), y]);
          y += 5;
        }
        x += L;
      }
  }
  /* a peça do meio de cada salão (fogueira do acampamento), longe do começo */
  for (const [x, y] of C.centro ? M.spawns : [])
    if (longe(x, y + 1, 5) && espaco(x, y, 12) && chao(x, y + 1) && ch(x, y + 1) === '.' && poe(C.centro, x, y + 1))
      usado.push([x, y]);
  /* encostados na parede: os largos só na parede do fundo */
  const V = [];
  for (let y = 3; y < H - 3; y++)
    for (let x = 2; x < W - 2; x++) {
      if (!'.,'.includes(ch(x, y)) || M.blk[y * W + x]) continue;
      const f = par(x, y - 1),
        l = par(x - 1, y) || par(x + 1, y);
      if (f || l) V.push([x, y, f, R()]);
    }
  V.sort((a, b) => a[3] - b[3]);
  let n = 0;
  for (const [x, y, f] of V) {
    if (n >= 46) break;
    if (!espaco(x, y, 3) || !longe(x, y, 3)) continue;
    const s = C.beira[(R() * C.beira.length) | 0],
      S = objSrc(s);
    if (!S || !S.r || (!f && (S.r[2] > 66 || s === 'd:web' || s.startsWith('dk:')))) continue;
    if (poe(s, x, y)) {
      usado.push([x, y]);
      n++;
    }
  }
  for (let i = 0, k = 0; i < 300 && k < 22; i++) {
    const x = 2 + ((R() * (W - 4)) | 0),
      y = 4 + ((R() * (H - 7)) | 0);
    if (!chao(x, y) || !chao(x - 1, y) || !chao(x + 1, y) || !chao(x, y + 1) || par(x, y - 1) || !espaco(x, y, 3))
      continue;
    if (poe(C.meio[(R() * C.meio.length) | 0], x, y)) {
      usado.push([x, y]);
      k++;
    }
  }
  luzesObj(M);
  /* candelabro, cristal e cogumelo trazem luz própria: perto de outra luz ela não faz falta e pesa no celular */
  {
    /* cristal que pulsa também conta: fica no máximo um a cada seis quadros */
    const K = M.lights.filter(l => l.p === undefined);
    for (const l of M.lights)
      if (l.p !== undefined && K.length <= 15 && !K.some(q => Math.abs(q.x - l.x) + Math.abs(q.y - l.y) < 6.5 * T))
        K.push(l);
    M.lights = K.slice();
    M.lo = (M.lo || []).filter(l => {
      if (K.length > 17 || K.some(q => Math.abs(q.x - l.x) + Math.abs(q.y - l.y) < 6.5 * T)) return false;
      K.push(l);
      return true;
    });
  }

  /* ---------- pontos de luz: um no chefe e um a cada salão ---------- */
  const L = [[bx, by - 1]];
  for (const [x, y] of M.spawns) if (!L.some(([a, b]) => Math.abs(a - x) + Math.abs(b - y) < 13)) L.push([x, y]);
  L.slice(0, 7).forEach(([x, y], i) => {
    const cor = C.luz[i % C.luz.length],
      X = x * T + 16,
      Y = y * T + 8;
    M.lights.push({ x: X, y: Y, r: i ? 215 : 280, c: cor });
    mancha(c, X, Y, i ? 150 : 210, cor, 0.1, 'lighter');
  });
}

export { pintaCaverna, kitObjetos, pedra, mancha, tintaPedra };
