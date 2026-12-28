import './social.js'; // ordem de carga
import { T, fmt, esc } from '../core/util.js';
import { STATS, power } from '../regras/atributos.js';
import { CH } from '../servicos/conta.js';
import { CLASSES, STAT_NAMES } from '../dados/classes/base.js';
import { RARITIES, SLOTS, SETS, GEMS } from '../dados/itens.js';
import { now } from '../core/estado.js';
import { ARMAS_V, TRAJE } from '../dados/trajes/base.js';
import { drawSprite } from '../motor/personagem/sprites.js';
import { cosFront, cosBack } from '../jogo/heroi/cosmeticos.js';
import { openWin, ic, log } from '../interface/base.js';
import { hideItemTip, showItemTip, itemCell } from '../interface/janelas/mochila.js';
import { titCor } from '../jogo/dungeon/torre.js';
import { spentPts } from '../interface/janelas/roda.js';
import { OL, olSend } from './online.js';
import { openPlayer, needNet } from './social.js';
/* =====================================================================
   INSPECIONAR — clicar num jogador e ver o visual e os equipamentos.
   Quem é inspecionado responde sozinho com um resumo (sem inventário).
   ===================================================================== */
const INSP = { id: 0, t: 0, d: null, p: null };
function inspSnap() {
  const L = {};
  for (const s of SLOTS) {
    const it = CH.eq[s.id];
    if (it) {
      const { uid, lock, ...r } = it;
      L[s.id] = r;
    }
  }
  return {
    eq: L,
    pw: power(CH),
    hp: STATS.mhp,
    atk: STATS.atkV,
    def: STATS.def,
    sp: CH.spec,
    t: (CH.look && CH.look.tt) || '',
  };
}
function inspect(p) {
  if (!needNet()) return;
  INSP.id = p.id;
  INSP.p = p;
  INSP.t = Date.now();
  INSP.d = null;
  olSend({ t: 'insp', id: p.id });
  setTimeout(() => {
    if (INSP.id === p.id && !INSP.d) log(`${p.name} não respondeu.`, 'w');
  }, 4000);
}
/* quem está com a minha ficha aberta: recebe de novo só quando algo muda (set, nível, roda, especialização) */
const inspAberta = () => {
  const e = document.querySelector('#insPv');
  return !!e && e.getClientRects().length > 0;
};
const INSPW = new Map(),
  inspMarca = () =>
    CH.lvl +
    CH.spec +
    ((CH.look && CH.look.tt) || '') +
    SLOTS.map(s => {
      const i = CH.eq[s.id];
      return i ? (i.uid || i.name) + ':' + i.r + ':' + (i.ref || 0) + ':' + (i.sock ? i.sock.join('') : '') : '-';
    }).join() +
    spentPts();
function inspAvisa() {
  if (INSP.id && INSP.d && !inspAberta()) {
    INSP.id = 0;
    INSP.d = null;
    olSend({ t: 'inspx' });
  }
  if (!INSPW.size || !STATS || CH._pvp) return;
  const k = inspMarca();
  let d = null;
  for (const [id, v] of INSPW)
    if (v !== k) {
      INSPW.set(id, k);
      d = d || inspSnap();
      olSend({ t: 'inspr', to: id, d });
    }
}
/* o que chega de outro jogador vira só números e textos curtos conhecidos: nada dele é usado como código da página */
function inspLimpa(d) {
  const n = (v, m = 1e15) => Math.max(0, Math.min(m, +v || 0)),
    tx = (v, k) =>
      String(v ?? '')
        .replace(/[<>&"'`]/g, '')
        .slice(0, k),
    eq = {};
  for (const s of SLOTS) {
    const it = d.eq && typeof d.eq === 'object' && d.eq[s.id];
    if (!it || typeof it !== 'object' || !RARITIES[it.r | 0]) continue;
    const main = {};
    for (const k in it.main && typeof it.main === 'object' ? it.main : {}) if (STAT_NAMES[k]) main[k] = n(it.main[k]);
    eq[s.id] = {
      slot: s.id,
      r: it.r | 0,
      name: tx(it.name || s.n, 60),
      ilvl: Math.floor(n(it.ilvl)),
      ref: Math.floor(n(it.ref, 15)),
      main,
      aff: (Array.isArray(it.aff) ? it.aff : [])
        .slice(0, 8)
        .filter(a => a && STAT_NAMES[a.stat])
        .map(a => ({ stat: a.stat, v: n(a.v), n: tx(a.n, 30) })),
      sock: (Array.isArray(it.sock) ? it.sock : []).slice(0, 3).map(g => {
        const [a, t] = String(g || '').split('_');
        return GEMS.some(q => q.id === a) && /^[1-6]$/.test(t) ? a + '_' + t : null;
      }),
      set: SETS.some(q => q.id === it.set) ? it.set : null,
      cls: CLASSES[it.cls] ? it.cls : undefined,
    };
  }
  return { eq, pw: n(d.pw), hp: n(d.hp), atk: n(d.atk), def: n(d.def), sp: tx(d.sp, 20), t: tx(d.t, 40) };
}
function inspRecv(m) {
  if (m.t === 'insp') {
    if (CH && STATS) {
      INSPW.set(m.id, inspMarca());
      olSend({ t: 'inspr', to: m.id, d: inspSnap() });
    }
    return;
  }
  if (m.t === 'inspf') {
    INSPW.delete(m.id);
    return;
  }
  if (m.t !== 'inspr' || m.id !== INSP.id || !m.d) return;
  if (INSP.d && !inspAberta()) return;
  m.d = inspLimpa(m.d);
  INSP.d = m.d;
  if (m.lvl) INSP.p.lvl = m.lvl;
  const p = INSP.p,
    d = m.d,
    e = OL.rp.get(p.id),
    C = CLASSES[p.cls] || {},
    sp = (C.specs || []).find(s => s.id === d.sp),
    look = (e && e.look) || {},
    tj = TRAJE[look.of],
    av = ARMAS_V.find(a => a.id === look.arm);
  const eq = SLOTS.map(s => {
    const it = d.eq && d.eq[s.id];
    let h = `<div class="ins-v">${ic(s.i)}<span>${s.n}<small>Vazio</small></span></div>`;
    if (it && RARITIES[it.r])
      try {
        h = `<div class="ins-i" data-s="${s.id}" style="--c:${RARITIES[it.r].c}">${itemCell({ ...it, uid: 0 }, false)}<span><b>${esc(String(it.name || s.n)).slice(0, 60)}</b><small>${RARITIES[it.r].n} · nível ${fmt(+it.ilvl || 1)}${it.ref ? ' · +' + +it.ref : ''}</small></span></div>`;
      } catch (er) {}
    return h;
  }).join('');
  openWin(
    esc(p.name),
    `<div class="ins"><div class="ins-l"><canvas id="insPv" width="256" height="256"></canvas><b>${C.nome || 'Aventureiro'}${sp ? ' · ' + sp.n : ''}</b>${d.t ? `<small style="color:${titCor(d.t)}">${esc(d.t)}</small>` : ''}<small>Nível ${fmt(p.lvl || 1)} · Poder ${fmt(+d.pw || 0)}</small><p class="mut">${[tj && 'Traje: ' + tj.n, av && 'Arma: ' + av.n].filter(Boolean).join('<br>')}</p></div><div class="ins-r"><div class="ins-st"><span>Vida<b>${fmt(+d.hp || 0)}</b></span><span>Ataque<b>${fmt(+d.atk || 0)}</b></span><span>Defesa<b>${fmt(+d.def || 0)}</b></span></div>${eq}</div></div><div class="acts"><button class="sbtn" id="insB">Voltar</button></div>`,
    {
      wide: 1,
      after: b => {
        b.querySelector('#insB').onclick = () => openPlayer(p);
        b.querySelectorAll('.ins-i').forEach(x => {
          x.onmouseenter = () => {
            try {
              showItemTip(x, { ...d.eq[x.dataset.s], uid: 0 });
            } catch (er) {}
          };
          x.onmouseleave = hideItemTip;
        });
        const c = b.querySelector('#insPv'),
          f = () => {
            if (!c.isConnected || !e) return;
            const g = c.getContext('2d');
            g.setTransform(1, 0, 0, 1, 0, 0);
            g.clearRect(0, 0, 256, 256);
            g.imageSmoothingEnabled = false;
            const mk = 2.9,
              q = {
                ...e,
                kind: 'r',
                dir: [0, 0, 3, 1, 2][Math.floor(now / 1800) % 5],
                moving: false,
                x: 0,
                y: 0,
                fx: 0,
                fy: 0,
                atkT: -9e3,
                hurtT: -9e3,
                pv: 1,
                emo: null,
              };
            if ((e.look || {}).po) {
              q.dir = 0;
              q.emo = { k: 'po_' + e.look.po, t0: 0, end: 9e15 };
            }
            g.setTransform(mk, 0, 0, mk, 0, 0);
            const X = 256 / mk / 2 - 16,
              Y = 256 / mk - 7 - T;
            cosBack(g, q, X, Y);
            drawSprite(g, q, X, Y);
            cosFront(g, q, X, Y);
            requestAnimationFrame(f);
          };
        f();
      },
    },
  );
}

export { inspRecv, inspAvisa, inspect };
