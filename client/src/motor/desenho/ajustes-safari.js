import './quadro.js'; // ordem de carga
import { APPLE } from './carimbos.js';
import { lx, ctx } from './quadro.js';
/* =====================================================================
   IPHONE, IPAD E SAFARI (v105)
   O Safari só usa a placa de vídeo em telas de desenho com mais de 256×257
   pontos e sem leitura frequente. As menores (nomes, brilhos, árvores,
   bichos, partículas) ficam na memória comum e são copiadas inteiras a cada
   uso: centenas de cópias por quadro. Aqui elas vão para poucas folhas
   grandes ("álbum") e o jogo passa a desenhar da folha.
   · Vale sozinho para tudo o que é desenhado na tela e no mapa de luz.
   · Quem muda depois de guardado é copiado de novo; quem muda sempre
     continua como antes.
   ===================================================================== */
const ALB = { N: 2048, MIN: 257 * 256, MAXP: 3, pgs: [], ger: 1, cop: 0, dir: 0, alb: 0 };
if (APPLE)
  (function () {
    /* conta as mudanças de cada tela de desenho */
    const P2 = CanvasRenderingContext2D.prototype,
      tipos = [P2];
    if (window.OffscreenCanvasRenderingContext2D) tipos.push(OffscreenCanvasRenderingContext2D.prototype);
    const muda = C => {
      for (const m of [
        'drawImage',
        'fillRect',
        'clearRect',
        'strokeRect',
        'fill',
        'stroke',
        'fillText',
        'strokeText',
        'putImageData',
        'reset',
      ]) {
        const f = C[m];
        if (!f) continue;
        C[m] = function (...a) {
          this.canvas._mv = (this.canvas._mv | 0) + 1;
          return f.apply(this, a);
        };
      }
    };
    const cru = P2.drawImage;
    tipos.forEach(muda);
    for (const E of [HTMLCanvasElement, window.OffscreenCanvas])
      if (E)
        for (const p of ['width', 'height']) {
          const d = Object.getOwnPropertyDescriptor(E.prototype, p);
          if (d && d.set && d.configurable)
            Object.defineProperty(E.prototype, p, {
              ...d,
              set(v) {
                this._mv = (this._mv | 0) + 1;
                d.set.call(this, v);
              },
            });
        }
    /* saber quem pediu leitura frequente */
    for (const E of [HTMLCanvasElement, window.OffscreenCanvas])
      if (E) {
        const g0 = E.prototype.getContext;
        E.prototype.getContext = function (t, o) {
          if (o && o.willReadFrequently) this._cpu = 1;
          return g0.apply(this, arguments);
        };
      }
    const nova = (w, h) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      return { c, g, x: 0, y: 0, h: 0 };
    };
    const lugar = (w, h) => {
      // prateleiras: enche uma linha, depois a de baixo
      const N = ALB.N;
      for (const p of ALB.pgs) {
        if (p.x + w > N) {
          if (p.y + p.h + h > N) continue;
          p.y += p.h;
          p.x = 0;
          p.h = 0;
        }
        if (p.y + h > N) continue;
        const r = [p, p.x, p.y];
        p.x += w;
        p.h = Math.max(p.h, h);
        return r;
      }
      if (ALB.pgs.length < ALB.MAXP) {
        ALB.pgs.push(nova(N, N));
        return lugar(w, h);
      }
      for (const p of ALB.pgs) {
        p.g.clearRect(0, 0, N, N);
        p.x = p.y = p.h = 0;
      }
      ALB.ger++;
      return lugar(w, h); // cheio: recomeça (só acontece de vez em quando)
    };
    const INF = new WeakMap(),
      bmp = window.ImageBitmap;
    /* onde está a cópia boa desta imagem: null = desenhar como sempre */
    function acha(im) {
      const tela = im instanceof HTMLCanvasElement || (window.OffscreenCanvas && im instanceof OffscreenCanvas),
        map = !tela && bmp && im instanceof bmp;
      if (!tela && !map) return null;
      const w = im.width,
        h = im.height,
        area = w * h,
        peq = area < ALB.MIN;
      if (!w || !h || (tela && !peq && !im._cpu) || area > 1e7) return null;
      let e = INF.get(im);
      if (!e) INF.set(im, (e = { v: -1, n: 0, tr: 0, ger: 0 }));
      const v = im._mv | 0;
      if (e.ok && e.v === v && (e.g || e.ger === ALB.ger)) return e;
      if (e.v !== v) {
        if (e.ok && ++e.tr > 12) e.fora = 1;
        e.v = v;
        e.n = 0;
        e.ok = 0;
      }
      if (e.fora) return null;
      if (++e.n < 2 && !map) return null; // ainda sendo pintada
      if (peq) {
        const [p, x, y] = lugar(w + 2, h + 2);
        p.g.clearRect(x, y, w + 2, h + 2);
        cru.call(p.g, im, x + 1, y + 1);
        e.c = p.c;
        e.x = x + 1;
        e.y = y + 1;
        e.g = 0;
        e.ger = ALB.ger;
      } else {
        const p = e.c && e.g && e.c.width === w && e.c.height === h ? { c: e.c, g: e.c.getContext('2d') } : nova(w, h);
        p.g.clearRect(0, 0, w, h);
        cru.call(p.g, im, 0, 0);
        e.c = p.c;
        e.x = e.y = 0;
        e.g = 1;
      }
      e.ok = 1;
      ALB.cop++;
      return e;
    }
    function liga(g) {
      g.drawImage = function (im, a, b, c, d, x, y, w, h) {
        const e = acha(im);
        if (!e) {
          ALB.dir++;
          return arguments.length > 5
            ? cru.call(this, im, a, b, c, d, x, y, w, h)
            : arguments.length > 3
              ? cru.call(this, im, a, b, c, d)
              : cru.call(this, im, a, b);
        }
        ALB.alb++;
        if (arguments.length > 5) {
          // o recorte não pode sair da figura (na folha ele pegaria a vizinha)
          const W = im.width,
            H = im.height;
          if (a < 0 || b < 0 || a + c > W || b + d > H) {
            const kx = w / c,
              ky = h / d,
              a2 = Math.max(0, a),
              b2 = Math.max(0, b),
              c2 = Math.min(W, a + c) - a2,
              d2 = Math.min(H, b + d) - b2;
            if (!(c2 > 0 && d2 > 0)) return;
            x += (a2 - a) * kx;
            y += (b2 - b) * ky;
            w = c2 * kx;
            h = d2 * ky;
            a = a2;
            b = b2;
            c = c2;
            d = d2;
          }
          return cru.call(this, e.c, e.x + a, e.y + b, c, d, x, y, w, h);
        }
        return cru.call(
          this,
          e.c,
          e.x,
          e.y,
          im.width,
          im.height,
          a,
          b,
          arguments.length > 3 ? c : im.width,
          arguments.length > 3 ? d : im.height,
        );
      };
    }
    liga(ctx);
    liga(lx);
  })();
