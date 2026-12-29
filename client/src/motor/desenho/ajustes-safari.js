import './quadro.js'; // ordem de carga
import { APPLE, CELULAR, ECON } from './carimbos.js';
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
const ALB = { N: 1024, MIN: 257 * 256, MAXP: 16, pgs: [], ger: 1, vez: 0, cop: 0, dir: 0, alb: 0 };
/* ---------------------------------------------------------------------
   v144, celular: as folhas grandes (cidade em HD, magias, armas) somavam
   mais de 500 MB abertas. O aparelho jogava fora e abria a mesma folha de
   novo no meio da luta. Agora cada pedaço usado vira um recorte pequeno e a
   folha grande pode ser solta. O desenho é o mesmo, ponto por ponto.
   --------------------------------------------------------------------- */
const REC = { m: new WeakMap(), L: [], px: 0, max: 13e6, t: 0, vistos: 0 };
const desenhaCru = CanvasRenderingContext2D.prototype.drawImage;
function recorte(im, a, b, c, d) {
  if (!(im instanceof HTMLImageElement)) return null;
  let F = REC.m.get(im);
  if (!F) {
    const area = im.naturalWidth * im.naturalHeight;
    if (!area) return null;
    REC.m.set(im, (F = { area, q: area < 1.4e6 ? null : new Map() }));
  }
  if (!F.q) return null;
  if (
    !(a >= 0 && b >= 0 && c > 0 && d > 0) ||
    c * d > 1.2e6 ||
    (a | 0) !== a ||
    (b | 0) !== b ||
    (c | 0) !== c ||
    (d | 0) !== d
  )
    return null;
  const k = ((a * 8192 + b) * 8192 + c) * 8192 + d;
  let e = F.q.get(k);
  if (e && e.c) {
    e.u = ++REC.t;
    return e.c;
  }
  /* só guarda o que se repete */
  if (!e) {
    if (F.q.size > 3000) F.q.clear();
    F.q.set(k, (e = { n: 0, c: null, u: 0 }));
  }
  if (++e.n < (APPLE ? 2 : 3)) return null; // no Safari cada uso da folha grande pode custar abrir ela inteira de novo
  const t = document.createElement('canvas');
  t.width = c;
  t.height = d;
  desenhaCru.call(t.getContext('2d'), im, a, b, c, d, 0, 0, c, d);
  e.c = t;
  e.u = ++REC.t;
  e.F = F;
  e.k = k;
  REC.L.push(e);
  REC.px += c * d;
  if (REC.px > REC.max) {
    REC.L.sort((p, q) => q.u - p.u);
    while (REC.px > REC.max * 0.7 && REC.L.length > 8) {
      const v = REC.L.pop();
      REC.px -= v.c.width * v.c.height;
      v.F.q.delete(v.k);
      v.c.width = v.c.height = 0;
    }
  }
  return t;
}
/* v155: as telas dos eventos usam o mesmo atalho da tela do jogo (antes só ela tinha) */
let ligaTela = g => g;
if (CELULAR && !APPLE) {
  ligaTela = g => {
    g.drawImage = desenhaRecorte;
    return g;
  };
  ligaTela(ctx);
}
function desenhaRecorte(im, a, b, c, d) {
  if (arguments.length > 5) {
    const r = recorte(im, a, b, c, d);
    if (r) {
      const [, , , , , x, y, w, h] = arguments;
      return desenhaCru.call(this, r, 0, 0, c, d, x, y, w, h);
    }
  }
  return desenhaCru.apply(this, arguments);
}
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
      return { c, g, x: 0, y: 0, h: 0, ger: 0 };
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
      /* cheio: limpa só a folha mais antiga. Antes limpava todas, e tudo o que estava na tela era copiado de novo no mesmo quadro */
      const p = ALB.pgs[ALB.vez++ % ALB.pgs.length];
      p.g.clearRect(0, 0, N, N);
      p.x = p.y = p.h = 0;
      p.ger++;
      return lugar(w, h);
    };
    /* cópias grandes que ninguém usa há 20 s devolvem a memória */
    const GRANDES = new Set();
    let faxG = 0;
    const faxina = t => {
      faxG = t;
      for (const e of GRANDES)
        if (t - e.ut > 20e3) {
          GRANDES.delete(e);
          e.c.width = e.c.height = 0;
          e.c = null;
          e.ok = e.n = 0;
        }
    };
    /* v167: gravar numa folha que acabou de ser usada faz o Safari copiar a folha inteira. Nas lutas isso acontecia de uma a duas vezes
       por quadro (13 a 25 MB copiados em cada um). Agora as figuras novas esperam na fila e entram juntas, poucas vezes por segundo;
       até lá são desenhadas direto, iguais */
    const FILA = [];
    let filaT = 0;
    const guarda = t => {
      filaT = t;
      for (const [im, e] of FILA) {
        e.fila = 0;
        const w = im.width,
          h = im.height;
        if (e.ok || e.v !== (im._mv | 0) || !w || !h || w * h >= ALB.MIN) continue; // mudou enquanto esperava
        const [p, x, y] = lugar(w + 2, h + 2);
        p.g.clearRect(x, y, w + 2, h + 2);
        cru.call(p.g, im, x + 1, y + 1);
        e.c = p.c;
        e.x = x + 1;
        e.y = y + 1;
        e.g = 0;
        e.p = p;
        e.ger = p.ger;
        e.ok = 1;
        ALB.cop++;
      }
      FILA.length = 0;
    };
    const INF = new WeakMap(),
      bmp = window.ImageBitmap;
    /* onde está a cópia boa desta imagem: null = desenhar como sempre */
    function acha(im) {
      const tela = im instanceof HTMLCanvasElement || (window.OffscreenCanvas && im instanceof OffscreenCanvas),
        map = !tela && bmp && im instanceof bmp;
      if (!tela && !map) return null;
      if (FILA.length) {
        const t = performance.now();
        if (t - filaT > 200) guarda(t);
      }
      const w = im.width,
        h = im.height,
        area = w * h,
        peq = area < ALB.MIN;
      if (!w || !h || (tela && !peq && !im._cpu) || area > 1e7) return null;
      let e = INF.get(im);
      if (!e) INF.set(im, (e = { v: -1, n: 0, tr: 0, ger: 0 }));
      const v = im._mv | 0;
      if (e.ok && e.v === v && (e.g || e.ger === e.p.ger)) {
        if (e.g) e.ut = performance.now();
        return e;
      }
      if (e.v !== v) {
        if (e.ok && ++e.tr > 12) e.fora = 1;
        e.v = v;
        e.n = 0;
        e.ok = 0;
      }
      if (e.fora) return null;
      if (++e.n < 2 && !map) return null; // ainda sendo pintada
      if (peq) {
        if (e.fila || w + 2 > ALB.N || h + 2 > ALB.N) return null;
        e.fila = 1;
        e.ok = 0;
        FILA.push([im, e]);
        return null;
      } else {
        const p = e.c && e.g && e.c.width === w && e.c.height === h ? { c: e.c, g: e.c.getContext('2d') } : nova(w, h);
        p.g.clearRect(0, 0, w, h);
        cru.call(p.g, im, 0, 0);
        e.c = p.c;
        e.x = e.y = 0;
        e.g = 1;
        e.ut = performance.now();
        GRANDES.add(e);
        if (e.ut - faxG > 5e3) faxina(e.ut);
      }
      e.ok = 1;
      ALB.cop++;
      return e;
    }
    function liga(g) {
      g.drawImage = function (im, a, b, c, d, x, y, w, h) {
        if (arguments.length > 5) {
          const r = recorte(im, a, b, c, d);
          if (r) {
            im = r;
            a = b = 0;
          }
        }
        const e = ECON.alb ? acha(im) : null;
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
    ligaTela = g => {
      liga(g);
      return g;
    };
  })();
export { ALB, ligaTela };
