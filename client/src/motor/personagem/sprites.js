import '../desenho/carimbos.js'; // ordem de carga
import { T } from '../../core/util.js';
import { STATS } from '../../regras/atributos.js';
import { CH } from '../../servicos/conta.js';
import { P, now } from '../../core/estado.js';
import { TRAJE } from '../../dados/trajes/base.js';
import { miniLook } from './aparencia.js';
import { cola, folhaGelo, sombra } from '../desenho/carimbos.js';
import { armaDepois, corpoVento, armaDe, armaAntes } from './armas.js';
import { traje88, hdInfo } from './trajes-hd.js';
import { sv93 } from './suavizacao.js';
import { rnd, part, glowTex } from '../efeitos/particulas.js';
import { drawFarmAnimal } from '../../jogo/profissoes/animais.js';
import { gq } from '../desenho/quadro.js';
import { emotePose } from '../../rede/social.js';
/* ---------------- desenho de personagens ---------------- */
const LROW = { 0: 2, 1: 0, 2: 1, 3: 3 },
  SROW = { 0: 2, 1: 0, 2: 3, 3: 1 };
const AN = { slash: { r: 8, n: 6, d: 420 }, cast: { r: 4, n: 7, d: 520 }, shoot: { r: 12, n: 13, d: 600, f: 3 } };
function drawSprite(c, e, fx, fy, alpha = 1) {
  const S = e.spr;
  if (S && S.type === 'farm') {
    const cx = fx + T / 2,
      by = fy + T - 1;
    sombra(c, cx, by - 2, S.t === 'galinha' ? 6 : 13, 3.5);
    drawFarmAnimal(c, e, cx, by);
    return;
  }
  if (!S || !S.img) return;
  const sc = e.scale || 1,
    cx = fx + T / 2,
    by = fy + T - 1;
  const shk = S.type === 'm3' ? Math.max(0.8, (S.m.fw / 64 / S.m.ns) * 0.9) : 1;
  const shl = e.lift ? Math.max(0.45, 1 - e.lift / 26) : 1;
  sombra(c, cx, by - 2, 12 * sc * shk * shl, 4.5 * sc * shk * shl);
  const lf = e.lift || 0;
  if (lf) {
    c.save();
    c.translate(0, -lf);
  }
  if (e.aura) {
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = 0.35 + 0.15 * Math.sin(now / 260);
    c.drawImage(glowTex(e.aura), cx - 34 * sc, by - 40 * sc, 68 * sc, 50 * sc);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
  }
  const hurt = now - e.hurtT < 110;
  if (alpha < 1) c.globalAlpha = alpha;
  const SI = !hurt && e.kind === 'm' && now < e.slow && S.type !== 'obj' ? folhaGelo(S.img) : S.img,
    /* folha de monstro não muda depois de pronta: o quadro já esticado serve de um desenho para o outro */
    pinta = (...a) => {
      S.type === 'm3' ? cola(c, SI, ...a) : c.drawImage(SI, ...a);
      if (hurt) {
        c.globalCompositeOperation = 'lighter';
        c.drawImage(SI, ...a);
        c.globalCompositeOperation = 'source-over';
      }
    };
  if (S.type === 'obj') {
    /* objeto como entidade (fantoche): balança quando apanha */
    const [rx, ry, rw, rh] = S.r,
      k = Math.max(0, 1 - (now - (e.wob || -9e9)) / 600),
      a = Math.sin((now - (e.wob || 0)) / 45) * 0.16 * k;
    c.save();
    c.translate(cx, by);
    c.rotate(a);
    pinta(rx, ry, rw, rh, -rw / 2, -rh + 3, rw, rh);
    c.restore();
  } else if (S.type === 'm3') {
    /* arte original: andar 0-3, ataque 4-7, morte 8 (quadros fw×fw, desenhada em escala ns) */
    const m = S.m,
      fw = m.fw,
      dr = LROW[e.dir] ?? 2,
      at = now - e.atkT;
    let row = dr,
      col = 0,
      oy = 0;
    if (e.deadT) {
      row = 8;
      col = Math.min(m.die - 1, Math.floor((now - e.deadT) / (450 / m.die)));
    } else if (at < 420) {
      row = 4 + dr;
      col = Math.min(m.atk - 1, Math.floor((at / 420) * m.atk));
    } else if (e.moving && now - e.mt < e.dur) col = 1 + (Math.floor(now / (510 / m.walk) + (e.ph || 0) * 2) % m.walk);
    else if (!m.fly && !m.hd) oy = Math.sin(now / 420 + (e.ph || 0)) > 0.3 ? 1 : 0;
    const resp =
      m.hd && !e.deadT && col === 0 && row < 4 && !m.fly ? 1 + 0.014 * Math.sin(now / 380 + (e.ph || 0) * 3) : 1; // respira parado
    if (m.fly && !e.deadT) oy = Math.sin(now / 220 + (e.ph || 0)) * 2.5;
    const k = sc / m.ns,
      w = fw * k,
      dx = cx - w / 2,
      dy = by - (fw - m.foot) * k * resp + oy;
    if (m.hd || m.ns >= 2) {
      c.imageSmoothingEnabled = true;
      pinta(col * fw, row * fw, fw, fw, dx, dy, w, w * resp);
      c.imageSmoothingEnabled = false;
      monPo(e, S.n, cx, by - lf, m.h * k);
    } else pinta(col * fw, row * fw, fw, fw, dx, dy, w, w);
  } else if (S.type === 'lpc') {
    const dr = LROW[e.dir] ?? 2,
      A1 = AN[e.anim || 'slash'],
      A2 = e === P && STATS && STATS.aspd < A1.d ? { ...A1, d: STATS.aspd } : A1,
      at = now - e.atkT;
    let row = dr,
      col = 0,
      breathe = 0;
    if (e.deadT) {
      row = 16;
      col = Math.min(5, Math.floor((now - e.deadT) / 100));
    } else if (at < A2.d) {
      row = A2.r + dr;
      const f = A2.f || 0;
      col = Math.min(A2.n - 1, f + Math.floor((at / A2.d) * (A2.n - f)));
    } else if (e.moving && now - e.mt < e.dur)
      col = 1 + (Math.floor((e === P && P.fase != null ? P.fase : now) / 70) % 8);
    else if (S.img._lend) col = 9 + (Math.floor(now / 190 + (e.ph || 0)) % 4);
    else breathe = Math.sin(now / 420 + (e.ph || 0)) > 0 ? 1 : 0;
    if (S.img.pronto && !S.img._ok && !S.img._pv) {
      const mi = S.img._mini && miniLook(...S.img._mini);
      if (mi && mi._ok) c.drawImage(mi, cx - 32 * sc, by - 62 * sc, 64 * sc, 64 * sc);
      else vulto(c, cx, by, sc);
      if (alpha < 1) c.globalAlpha = 1;
      if (lf) c.restore();
      return;
    } // ainda montando: um vulto, nunca vazio
    const w = 64 * sc;
    let dx = cx - w / 2,
      dy = by - 62 * sc;
    const em = e.emo && !e.deadT && at >= A2.d && emotePose(e);
    let w88 = null;
    const h57 = typeof armaAntes === 'function' && (e === P || e.eu || e.cls);
    if (h57) {
      armaAntes(c, e, cx, by, sc, S, em ? em.col : col, em ? em.row : row, alpha);
      c.globalAlpha = alpha;
      if ((w88 = !e.deadT && armaDe(e)))
        traje88(
          c,
          e,
          w88,
          cx,
          by,
          sc,
          em ? em.row : row,
          em ? em.col : col,
          0,
          alpha,
          em ? em.dx || 0 : 0,
          em ? (em.dy || 0) * sc : breathe * 0.5 * sc,
        );
      c.globalAlpha = alpha;
    }
    if (em) {
      row = em.row;
      col = em.col;
      breathe = 0;
      dy += (em.dy || 0) * sc;
      dx += em.dx || 0;
    }
    if (row > 3 && S.img.height === 256) row &= 3; // folha curta de morador: mesma direção, parado
    const q93 = SI === S.img && !(S.img.pronto && !S.img._ok) ? sv93(SI, row, col) : null,
      ptf = (sx, sy, sw, sh, X, Y, W2, H2) => {
        if (!q93) return pinta(col * 64 + sx, row * 64 + sy, sw, sh, X, Y, W2, H2);
        c.drawImage(q93, sx * 3, sy * 3, sw * 3, sh * 3, X, Y, W2, H2);
        if (hurt) {
          c.globalCompositeOperation = 'lighter';
          c.drawImage(q93, sx * 3, sy * 3, sw * 3, sh * 3, X, Y, W2, H2);
          c.globalCompositeOperation = 'source-over';
        }
      };
    if (q93) c.imageSmoothingEnabled = true;
    if (em && em.cut) {
      ptf(0, 0, 64, 64 - em.cut, dx, dy, w, (64 - em.cut) * sc);
      ptf(16, 56, 32, 6, dx + 16 * sc, by - 6 * sc, 32 * sc, 6 * sc);
    } else if (h57 && !hurt && !e.deadT && at >= A2.d && !em && gq().glow) {
      if (breathe) dy += 0.5 * sc;
      q93
        ? corpoVento(c, q93, 0, 0, dx, dy, sc, e, e.cls || CH.cls, 3)
        : corpoVento(c, SI, col * 64, row * 64, dx, dy, sc, e, e.cls || CH.cls);
    } else if (breathe) {
      ptf(0, 0, 64, 38, dx, dy + sc, w, 38 * sc);
      ptf(0, 38, 64, 26, dx, dy + 38 * sc, w, 26 * sc);
    } else ptf(0, 0, 64, 64, dx, dy, w, w);
    c.imageSmoothingEnabled = false;
    const hd88 = w88 && hdInfo(e, w88);
    if (S.img._bri && !(em && em.cut) && !hd88) {
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = alpha * (0.35 + 0.35 * Math.sin(now / 330 + (e.ph || 0)));
      c.drawImage(S.img._bri, col * 64, row * 64, 64, 64, dx, dy, w, w);
      c.globalAlpha = alpha;
      c.globalCompositeOperation = 'source-over';
      lendaFx(e, cx, by, sc);
    }
    if (hd88) {
      traje88(
        c,
        e,
        w88,
        cx,
        by,
        sc,
        row,
        col,
        1,
        alpha,
        em ? em.dx || 0 : 0,
        em ? (em.dy || 0) * sc : breathe * 0.5 * sc,
      );
      c.globalAlpha = alpha;
    }
    if (h57) {
      armaDepois(c, e, cx, by, sc, alpha);
      c.globalAlpha = alpha;
    }
  } else {
    const row = SROW[e.dir] ?? 2,
      mv = e.moving && now - e.mt < e.dur;
    let col = 1,
      ox = 0,
      oy = 0,
      sy = 1;
    if (mv) col = [0, 1, 2, 1][Math.floor(now / 120) % 4];
    const at = now - e.atkT;
    if (at < 260) {
      const k = Math.sin((at / 260) * Math.PI);
      const d = [
        [0, 1],
        [0, -1],
        [-1, 0],
        [1, 0],
      ][e.dir] || [0, 1];
      ox = d[0] * 8 * k;
      oy = d[1] * 8 * k;
      sy = 1 + 0.08 * k;
    }
    if (e.deadT) {
      const k = Math.min(1, (now - e.deadT) / 400);
      sy = 1 - k * 0.6;
    }
    const bob = e.fly ? Math.sin(now / 200 + (e.ph || 0)) * 4 - 8 : !mv ? Math.sin(now / 420 + (e.ph || 0)) * 0.8 : 0;
    const w = S.fw * sc,
      h = S.fh * sc;
    pinta(col * S.fw, row * S.fh, S.fw, S.fh, cx - w / 2 + ox, by - h * sy + oy + bob + 4 * sc, w, h * sy);
  }
  if (alpha < 1) c.globalAlpha = 1;
  if (lf) c.restore();
}
/* brasa, neve ou fumaça que solta dos monstros de elemento e dos chefes (v90) */
const MONPO = {
  elemental_fogo: ['spark', -26, '#ffb040', 0.1],
  esqueleto_fogo: ['spark', -24, '#ff8a2a', 0.05],
  balrog: ['spark', -34, '#ff9a3a', 0.22],
  dragao: ['spark', -30, '#ff7a2a', 0.14],
  demonio: ['spark', -20, '#ff6a2a', 0.025],
  elemental_gelo: ['glow', 10, '#c8f4ff', 0.06],
  golem_gelo: ['glow', 10, '#c8f4ff', 0.03],
  gigante_gelo: ['glow', 12, '#dff8ff', 0.12],
  esqueleto_gelo: ['glow', 9, '#bfeeff', 0.03],
  floco: ['glow', 9, '#ffffff', 0.05],
  rei: ['glow', -16, '#b45aff', 0.1],
  serafim: ['glow', -14, '#c58cff', 0.1],
  arquirato: ['glow', -14, '#b45aff', 0.06],
  cavaleiro_caos: ['glow', -14, '#ff3a3a', 0.03],
  cogumelo: ['glow', -10, '#a8ff6a', 0.03],
  lamia: ['glow', -12, '#8aff6a', 0.06],
  minotauro_rei: ['spark', -20, '#ffa040', 0.06],
};
function monPo(e, n, x, y, h) {
  const p = MONPO[n];
  if (!p || e.pv || e.deadT || !gq().glow || Math.random() > p[3]) return;
  const w = h * 0.3;
  part({
    x: x + rnd(-w, w),
    y: y - rnd(h * 0.15, h * 0.85),
    vx: rnd(-7, 7),
    vy: p[1] + rnd(-7, 7),
    life: rnd(600, 1200),
    s0: p[0] === 'glow' ? rnd(2.4, 4.6) : rnd(1.6, 2.8),
    s1: 0,
    col: p[2],
    shape: p[0],
    blend: 'lighter',
  });
}
/* silhueta de quem ainda está carregando */
function vulto(c, x, y, s) {
  c.save();
  c.globalAlpha *= 0.55 + 0.12 * Math.sin(now / 260);
  c.fillStyle = '#5d6f9c';
  c.beginPath();
  c.arc(x, y - 39 * s, 8 * s, 0, 7);
  c.fill();
  c.beginPath();
  c.roundRect(x - 9 * s, y - 31 * s, 18 * s, 20 * s, 6 * s);
  c.fill();
  c.beginPath();
  c.roundRect(x - 7 * s, y - 13 * s, 6 * s, 13 * s, 2 * s);
  c.roundRect(x + 1 * s, y - 13 * s, 6 * s, 13 * s, 2 * s);
  c.fill();
  c.restore();
}
function spriteTop(e) {
  const sc = e.scale || 1,
    S = e.spr;
  if (S && S.type === 'obj') return S.r[3] + 2;
  if (S && S.type === 'm3') return (S.m.h * sc) / S.m.ns + 4;
  return S && S.type === 'st' ? S.fh * sc - 6 * sc : 60 * sc;
}
/* quadro de pré-visualização (de frente, parado) de qualquer folha */
function sprPreview(S) {
  if (!S || !S.img) return null;
  if (S.type === 'm3') return { img: S.img, sx: 0, sy: 2 * S.m.fw, sw: S.m.fw, sh: S.m.fw };
  if (S.type === 'lpc') return { img: S.img, sx: 0, sy: 128, sw: 64, sh: 64 };
  return { img: S.img, sx: S.fw, sy: 2 * S.fh, sw: S.fw, sh: S.fh };
}
/* faíscas suaves do traje lendário, na cor do brilho dele */
function lendaFx(e, x, y, sc) {
  if (Math.random() > 0.07) return;
  const l = e === P ? CH.look : e.look,
    t = l && TRAJE[l.of];
  part({
    x: x + rnd(-14, 14) * sc,
    y: y - rnd(4, 46) * sc,
    vy: rnd(-30, -10),
    vx: rnd(-5, 5),
    life: rnd(700, 1300),
    s0: rnd(1.6, 3),
    col: t ? t.br : '#ffe08a',
    drag: 1,
  });
}

/* sentado: some com as pernas, que ficam atrás da mesa, do banco ou do trono */
{
  const d0 = drawSprite;
  drawSprite = function (c, e, fx, fy, alpha) {
    if (!e.sit) return d0(c, e, fx, fy, alpha);
    c.save();
    c.beginPath();
    c.rect(fx - 40, fy - 70, 112, 70 + T - 1 - e.sit);
    c.clip();
    d0(c, e, fx, fy, alpha);
    c.restore();
  };
}

export { AN, LROW, spriteTop, drawSprite, sprPreview };
export function $set_drawSprite(v) {
  return (drawSprite = v);
}
export function $set_spriteTop(v) {
  return (spriteTop = v);
}
