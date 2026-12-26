import './segundo-plano.js'; // ordem de carga
import { ACCT } from '../servicos/conta.js';
import { admMsg } from '../adm/base.js';
/* =====================================================================
   INÍCIO ONLINE — roda antes de tudo. Descobre se o jogo está no servidor
   (Cloudflare) e já baixa as edições do ADM (dungeons, cidades, lojas,
   monstros) para todo mundo jogar com a mesma versão do mundo.
   Quando o ADM salva qualquer editor, a mudança vai direto para o servidor.
   ===================================================================== */
(function () {
  let ok = false;
  try {
    const x = new XMLHttpRequest();
    x.open('GET', '/api/health', false);
    x.send();
    ok = x.status === 200 && /"ok":true/.test(x.responseText);
    if (ok) {
      const t = (JSON.parse(x.responseText) || {}).t;
      if (t) window.__SRV_T = { t, at: performance.now() };
    }
  } catch (e) {}
  window.ONLINE = ok;
  if (!ok) return;
  try {
    const x = new XMLHttpRequest();
    x.open('GET', '/api/world', false);
    x.send();
    if (x.status === 200) {
      const w = JSON.parse(x.responseText);
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i);
        if (k && k.startsWith('aldor-adm-') && !(k in w)) localStorage.removeItem(k);
      }
      window.NATAL = w._natal === '1';
      for (const k in w) if (k[0] !== '_') localStorage.setItem(k, w[k]);
    }
  } catch (e) {}
  const set0 = Storage.prototype.setItem,
    rm0 = Storage.prototype.removeItem,
    pend = {};
  const amAdm = () => {
    try {
      return typeof ACCT !== 'undefined' && ACCT && ACCT.adm && ACCT.online;
    } catch (e) {
      return false;
    }
  };
  window.lsRaw = (k, v) => (v == null ? rm0.call(localStorage, k) : set0.call(localStorage, k, v));
  function push(k, del) {
    clearTimeout(pend[k]);
    pend[k] = setTimeout(() => {
      fetch('/api/world/' + encodeURIComponent(k), {
        method: del ? 'DELETE' : 'PUT',
        headers: { 'x-aldor': '1', 'content-type': 'application/json' },
        body: del ? undefined : JSON.stringify({ v: localStorage.getItem(k) }),
      })
        .then(r => {
          if (typeof admMsg === 'function')
            admMsg(
              r.ok
                ? 'Salvo! Já vale para todos os jogadores, sem precisar recarregar.'
                : r.status === 413
                  ? 'Grande demais para o servidor (limite de 900 mil caracteres).'
                  : 'O servidor não aceitou salvar (' + r.status + ').',
              r.ok ? 'p' : 'r',
            );
        })
        .catch(() => {
          if (typeof admMsg === 'function') admMsg('Sem conexão com o servidor. Tente salvar de novo.', 'r');
        });
    }, 700);
  }
  Storage.prototype.setItem = function (k, v) {
    set0.call(this, k, v);
    if (this === localStorage && String(k).startsWith('aldor-adm-') && amAdm()) push(k);
  };
  Storage.prototype.removeItem = function (k) {
    rm0.call(this, k);
    if (this === localStorage && String(k).startsWith('aldor-adm-') && amAdm()) push(k, 1);
  };
})();
