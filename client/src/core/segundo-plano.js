import { fundoPasso } from './laco.js';
/* =====================================================================
   JOGO EM SEGUNDO PLANO (v53)
   O navegador congela a tela e atrasa os cronômetros de uma página
   minimizada. Aqui um "worker" (que não é congelado) bate a cada 50 ms:
   enquanto a janela está escondida ele faz o jogo andar e dispara os
   cronômetros na hora certa. Nada é desenhado, então quase não gasta.
   Se mesmo assim o aparelho parar tudo (celular bloqueado, PC dormindo),
   o tempo perdido é pago pelo SERVIDOR (js/net/progresso.js).
   Este arquivo precisa ser o primeiro a carregar.
   ===================================================================== */
const FUNDO = { T: new Map(), I: new Map(), n: 1e9, w: null, bat: 0 };
(function () {
  const st = window.setTimeout.bind(window),
    ct = window.clearTimeout.bind(window),
    si = window.setInterval.bind(window),
    ci = window.clearInterval.bind(window),
    T = FUNDO.T,
    I = FUNDO.I;
  window.setTimeout = (f, ms, ...a) => {
    ms = +ms || 0;
    if (typeof f !== 'function' || ms > 60000) return st(f, ms, ...a);
    const id = ++FUNDO.n,
      o = {
        at: performance.now() + ms,
        go() {
          if (T.delete(id)) {
            ct(o.h);
            f(...a);
          }
        },
      };
    o.h = st(o.go, ms);
    T.set(id, o);
    return id;
  };
  window.clearTimeout = id => {
    const o = T.get(id);
    if (o) {
      T.delete(id);
      ct(o.h);
    } else ct(id);
  };
  window.setInterval = (f, ms, ...a) => {
    ms = Math.max(4, +ms || 0);
    if (typeof f !== 'function' || ms > 60000) return si(f, ms, ...a);
    const id = ++FUNDO.n,
      o = {
        ms,
        u: performance.now(),
        go() {
          o.u = performance.now();
          f(...a);
        },
      };
    o.h = si(o.go, ms);
    I.set(id, o);
    return id;
  };
  window.clearInterval = id => {
    const o = I.get(id);
    if (o) {
      I.delete(id);
      ci(o.h);
    } else ci(id);
  };
  /* uma batida: jogo primeiro, depois os cronômetros vencidos */
  FUNDO.bate = () => {
    if (!document.hidden) return;
    FUNDO.bat++;
    const t = performance.now();
    try {
      if (typeof fundoPasso === 'function') fundoPasso(t);
    } catch (e) {
      console.error(e);
    }
    for (const o of [...T.values()].filter(o => o.at <= t).sort((a, b) => a.at - b.at))
      try {
        o.go();
      } catch (e) {
        console.error(e);
      }
    for (const o of [...I.values()])
      if (t - o.u >= o.ms)
        try {
          o.go();
        } catch (e) {
          console.error(e);
        }
  };
  try {
    const w = (FUNDO.w = new Worker(
      URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)'], { type: 'text/javascript' })),
    ));
    w.onmessage = FUNDO.bate;
    w.onerror = () => {
      FUNDO.w = null;
      si(FUNDO.bate, 250);
    };
  } catch (e) {
    si(FUNDO.bate, 250);
  }
})();
