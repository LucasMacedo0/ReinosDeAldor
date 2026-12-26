import '../../efeitos/pecas-fluido.js'; // ordem de carga
import { T } from '../../../core/util.js';
import { CH } from '../../../servicos/conta.js';
import { P, now } from '../../../core/estado.js';
import { ecen, shake, rnd, efeet, flash } from '../../efeitos/particulas.js';
import {
  shot,
  disc,
  stamp,
  bolt3,
  glow3,
  poly,
  eCrack,
  f3,
  boom,
  eFly,
  eo,
  big,
  eSigil,
  PAL3,
  TAU,
  clamp01,
  eShock,
  eCut,
  hsh,
  oval,
  eColumn,
  eFlare,
} from '../../efeitos/pecas.js';
import { FXA } from '../../../dados/efeitos/atlas-base.js';
import { eSpr, put4 } from '../../efeitos/pecas-folhas.js';
import { BAS3, SKFX } from '../receitas.js';
import { anelF, cabF, arcoE, tiroF, flechaG, fitaF, impF, miraF } from './base.js';
import { JULG_T } from '../../../jogo/combate/habilidades.js';
/* =====================================================================
   ARQUEIRA v49 — as 12 habilidades trocadas e o ataque básico novo.
   Precisão: Alvo Marcado, Flecha do Destino, Julgamento
   Tempestade: Passo do Trovão, Tornado Caçador, Arco Sobrecarregado, Olho do Furacão
   Selvagem: Colheita Venenosa, Bote da Pantera, Rede de Cipó, Caçada Selvagem
   ===================================================================== */
/* escurece o chão (o herói, o alvo e os efeitos continuam claros) */
function escuro(dur, cor = '#05060f', a = 0.72) {
  f3(
    dur,
    (g, k) => {
      g.globalAlpha = a * Math.min(1, k * 6, (1 - k) * 4);
      g.fillStyle = cor;
      if (P) g.fillRect(P.fx * T - 1600, P.fy * T - 1200, 3200, 2400);
    },
    { ground: 1 },
  );
  f3(dur, (g, k) => {
    g.globalAlpha = a * 0.34 * Math.min(1, k * 6, (1 - k) * 4);
    g.fillStyle = cor;
    if (P) g.fillRect(P.fx * T - 1600, P.fy * T - 1200, 3200, 2400);
  });
}
const raiz49 = (g, pts, cores) => {
  g.lineCap = 'round';
  for (const [w, c] of cores) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    pts.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0], q[1]));
    g.stroke();
  }
};
/* pantera e urso espirituais (assets/fx/bichos49.webp, feitos por ferramentas_arte/r3d/bichos49.py). ph = passo da corrida, d = lado */
FXA.pantera = [0, 0, 136, 92, 8, 'fx49'];
FXA.urso = [0, 92, 136, 92, 8, 'fx49'];
function bicho49(g, tipo, pal, x, y, s, d, ph, a = 1) {
  put4(g, tipo, pal, ph, x, y, { s, flip: d < 0, a, ay: 0.86 });
  if (a > 0.5) glow3(x, y - 26 * s, 50 * s, PAL3[pal][1], 0.4 * a);
}
/* raio solto pelo Arco Sobrecarregado */
function raioFx(de, m) {
  const [x, y] = ecen(m),
    sd = Math.random() * 99,
    p = PAL3.tempestade;
  f3(260, (g, k, tm) => {
    g.globalAlpha = 1 - k * k;
    bolt3(g, de[0], de[1], x, y, sd + Math.floor(tm / 45), p, 3 * (1 - k * 0.5), 12);
    glow3(x, y, 40, p[1], 0.6 * (1 - k));
  });
  eSpr('impacto', x, y, 'tempestade', { s: 0.4, ms: 26, luz: 26 });
}
const crava49 = (t, a, pal, L = 17) => {
  const p = PAL3[pal],
    [x0, y0] = ecen(t),
    h = Math.random() * 10 - 5;
  let ux = x0,
    uy = y0;
  f3(1000, (g, k, tm) => {
    if (t.hp > 0) [ux, uy] = ecen(t);
    const v = Math.sin(tm / 20) * 0.12 * Math.max(0, 1 - k * 5);
    g.globalAlpha = k > 0.7 ? (1 - k) * 3.3 : 1;
    flechaG(g, ux + Math.cos(a) * 2, uy + h, a + v, p, L, { w: 0.62 });
  });
};
/* luz sendo puxada pela corda do arco */
const puxaLuz = (s, t, pal, T0, n = 5) => {
  const p = PAL3[pal],
    L = Array.from({ length: n }, (_, i) => [(i / n) * TAU + rnd(-0.5, 0.5), rnd(20, 34)]);
  f3(T0, (g, k) => {
    const [x, y] = ecen(s);
    for (const [a, d] of L) {
      const q = d * (1 - k),
        X = x + Math.cos(a) * q,
        Y = y + Math.sin(a) * q;
      g.strokeStyle = p[3];
      g.lineWidth = 2;
      g.globalAlpha = k;
      g.beginPath();
      g.moveTo(X, Y);
      g.lineTo(X + Math.cos(a) * 7, Y + Math.sin(a) * 7);
      g.stroke();
    }
    glow3(x, y, 26 + 14 * k, p[2], 0.5 * k);
  });
};
Object.assign(SKFX, {
  /* ---------------- PRECISÃO ---------------- */
  ap4: (s, t, c, hit) => {
    // a mira gruda no alvo e mostra as cargas
    const pal = 'precisao',
      p = PAL3[pal];
    miraF(t, pal, 380, 44);
    tiroF({ L: 26, fita: 10, spd: 1, puxa: 90, b: 0.8, crava: 0 })(s, t, c, hit, { tag: pal });
    let fora = 0;
    f3(s === P ? 12200 : 3500, (g, k, tm, e) => {
      const M = t.marca,
        n = M ? M.n : 0;
      if ((tm > 700 && s === P && !M) || t.hp <= 0) {
        if (!fora) {
          fora = 1;
          e.life = e.t;
        }
        return;
      }
      const [x, y] = ecen(t),
        R = 25 + Math.sin(tm / 180) * 1.5,
        a = Math.min(1, tm / 200);
      g.globalAlpha = a;
      for (const [w, q] of [
        [5, p[0]],
        [2.4, p[2]],
      ]) {
        g.strokeStyle = q;
        g.lineWidth = w;
        for (let i = 0; i < 4; i++) {
          const z = tm / 700 + (i * TAU) / 4;
          g.beginPath();
          g.arc(x, y, R, z, z + 1.05);
          g.stroke();
        }
      }
      if (s === P)
        for (let i = 0; i < 5; i++) {
          const X = x + (i - 2) * 13,
            Y = y + R + 16 - Math.abs(i - 2) * 3,
            on = i < n,
            q = on ? 1.25 : 1;
          poly(
            g,
            [
              [X, Y - 7.5 * q],
              [X + 5.8 * q, Y],
              [X, Y + 7.5 * q],
              [X - 5.8 * q, Y],
            ],
            p[0],
          );
          poly(
            g,
            [
              [X, Y - 5.6 * q],
              [X + 4.2 * q, Y],
              [X, Y + 5.6 * q],
              [X - 4.2 * q, Y],
            ],
            p[2],
          );
          poly(
            g,
            [
              [X, Y - 4 * q],
              [X + 2.9 * q, Y],
              [X, Y + 4 * q],
              [X - 2.9 * q, Y],
            ],
            on ? '#fff' : '#3a2a0c',
          );
          if (on) glow3(X, Y, 12, p[1], 0.8);
        }
      glow3(x, y, 40 + n * 6, p[1], 0.25 + n * 0.08);
    });
  },
  ap4x: (s, t, c, hit, sk) => {
    const pal = 'precisao',
      x = c.x,
      y = c.y - 14;
    f3(150, (g, k) => {
      const R = 60 * (1 - k) + 6;
      g.globalAlpha = 1;
      oval(g, x, y, R, R, PAL3[pal][3], 4);
      glow3(x, y, 70, PAL3[pal][1], k);
    });
    setTimeout(() => {
      boom(x, y, pal, 'estrela', 'luz', 1.9);
      eFlare(x, y, 78, pal, { life: 380, rot: 0 });
      eFlare(x, y, 56, pal, { life: 460, rot: 0.78 });
      eShock(x, c.y, sk.rad * T * 1.2, pal, { w: 9 });
      eCrack(x, c.y, 46, pal);
      eFly(x, y, 8, 'estrela', pal, { v: 90, life: 620 });
      shake(6);
    }, 110);
  },
  ap5: (s, t, c, hit, sk) => {
    const pal = 'precisao',
      p = PAL3[pal],
      T0 = arcoE(s, t, pal, { t: 330, carga: 1, r: 28, w: 1.5 });
    miraF(t, pal, 420, 30);
    puxaLuz(s, t, pal, 330, 9);
    f3(330, (g, k) => {
      const [x, y] = ecen(s),
        [X, Y] = ecen(t);
      g.globalAlpha = k * 0.6;
      g.strokeStyle = p[2];
      g.lineWidth = 1.6;
      g.setLineDash([7, 6]);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(X, Y);
      g.stroke();
      g.setLineDash([]);
    });
    setTimeout(() => {
      const de = ecen(s),
        D = Math.hypot(ecen(t)[0] - de[0], ecen(t)[1] - de[1]),
        F = Math.min(1.6, 0.9 + D / 420);
      shot(
        s,
        t,
        {
          head: (g, x, y, a, tm, q, tr) => {
            const u = 1 + Math.min(0.55, Math.hypot(x - de[0], y - de[1]) / 420);
            cabF(38 * u, { w: 1.2 * u, fita: 22 * u, helice: 1, luz: 40 * u })(g, x, y, a, tm, q, tr);
          },
          pal,
          spd: 0.95,
          tail: 18,
          sz: 10,
        },
        (x, y) => {
          const a = Math.atan2(y - de[1], x - de[0]);
          impF(x, y, a, pal, 1.2 * F);
          boom(x, y, pal, 'estrela', 'luz', 1.15 * F);
          eCrack(x, y + 16, 36 * F, pal);
          shake(4 * F);
          hit && hit();
        },
      );
    }, T0);
  },
  ap10: (s, t, c, hit, sk) => {
    // a flecha gigante sai do arco do herói e vai até o alvo
    const pal = 'precisao',
      p = PAL3[pal],
      eu = s === P || t === P,
      V = 250,
      M = JULG_T - V;
    if (eu) escuro(JULG_T + 520);
    arcoE(s, t, pal, { t: M, carga: 1, r: 46, w: 2.2 });
    puxaLuz(s, t, pal, M, 14);
    f3(M + 120, (g, k, tm) => {
      const [x, y] = ecen(t),
        u = Math.min(1, tm / (M * 0.55)),
        R = 150 - 96 * eo(u),
        a = tm > M ? 1 - (tm - M) / 120 : Math.min(1, u * 3),
        tr = tm > M * 0.55 && Math.floor(tm / 70) % 2;
      g.globalAlpha = a;
      for (const [w, q] of [
        [8, p[0]],
        [4, tr ? '#fff' : p[1]],
        [1.6, p[3]],
      ]) {
        g.strokeStyle = q;
        g.lineWidth = w;
        g.beginPath();
        g.arc(x, y, R, 0, TAU);
        g.stroke();
        for (let i = 0; i < 3; i++) {
          const z = -tm / 260 + (i * TAU) / 3;
          g.beginPath();
          g.arc(x, y, R * 0.72, z, z + 1.4);
          g.stroke();
        }
        for (let i = 0; i < 4; i++) {
          const z = (i * TAU) / 4 + (1 - eo(u)) * 1.6;
          g.beginPath();
          g.moveTo(x + Math.cos(z) * R * 0.82, y + Math.sin(z) * R * 0.82);
          g.lineTo(x + Math.cos(z) * R * 1.3, y + Math.sin(z) * R * 1.3);
          g.stroke();
        }
      }
      disc(g, x, y, 4, p[3]);
      glow3(x, y, R * 1.6, p[1], 0.5 * a);
    });
    f3(M, (g, k, tm) => {
      const [x, y] = ecen(s),
        [X, Y] = ecen(t),
        a = Math.atan2(Y - y, X - x),
        q = eo(k);
      g.globalAlpha = q;
      flechaG(g, x + Math.cos(a) * (46 - 18 * q), y + Math.sin(a) * (46 - 18 * q), a, p, 40 + 62 * q, { w: 1 + 2 * q });
      glow3(x + Math.cos(a) * 34, y + Math.sin(a) * 34, 40 + 60 * q, p[1], 0.8 * q);
      g.globalAlpha = q * 0.5;
      g.strokeStyle = p[2];
      g.lineWidth = 2;
      g.setLineDash([12, 8]);
      g.lineDashOffset = -tm / 12;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(X, Y);
      g.stroke();
      g.setLineDash([]);
    });
    setTimeout(() => {
      const [sx, sy] = ecen(s);
      let [ex, ey] = ecen(t),
        a = Math.atan2(ey - sy, ex - sx),
        D = Math.hypot(ex - sx, ey - sy),
        tr = [],
        voo = 130;
      if (eu) shake(7);
      for (let i = 0; i < 3; i++) anelF(sx + Math.cos(a) * 40, sy + Math.sin(a) * 40, a, pal, 44 + i * 16, i * 45);
      eFlare(sx + Math.cos(a) * 40, sy + Math.sin(a) * 40, 70, pal, { life: 300, rot: a });
      f3(V + voo, (g, k, tm) => {
        const u = tm / V,
          v = u < 1 ? u * u * (1.6 - 0.6 * u) : 1 + (u - 1) * 0.55,
          x = sx + Math.cos(a) * D * v,
          y = sy + Math.sin(a) * D * v;
        tr.push([x, y]);
        if (tr.length > 26) tr.shift();
        if (u > 1) g.globalAlpha = Math.max(0, 1 - (tm - V) / voo);
        const al = g.globalAlpha;
        fitaF(g, tr, p, 86, 6, tm);
        g.globalAlpha = al;
        for (const z of [0, Math.PI]) {
          g.strokeStyle = p[3];
          g.lineWidth = 3;
          g.beginPath();
          for (let i = 0; i < 18; i++) {
            const d = i * 9,
              q = Math.sin(i * 0.6 - tm / 30 + z) * 26 * (i / 17);
            g[i ? 'lineTo' : 'moveTo'](x - Math.cos(a) * d - Math.sin(a) * q, y - Math.sin(a) * d + Math.cos(a) * q);
          }
          g.stroke();
        }
        flechaG(g, x, y, a, p, 124, { w: 3.6 });
        glow3(x, y, 110, p[1], 0.9);
        glow3(x - Math.cos(a) * 60, y - Math.sin(a) * 60, 80, p[2], 0.6);
      });
      f3(V + 420, (g, k, tm) => {
        const q = tm > V ? 1 - (tm - V) / 420 : 1,
          u = Math.min(1, tm / V);
        for (const [w, z] of [
          [34, 0.22],
          [16, 0.4],
          [5, 0.9],
        ]) {
          g.globalAlpha = q * z;
          g.strokeStyle = w > 20 ? p[1] : w > 8 ? p[2] : p[3];
          g.lineWidth = w * q;
          g.beginPath();
          g.moveTo(sx, sy);
          g.lineTo(sx + Math.cos(a) * D * u, sy + Math.sin(a) * D * u);
          g.stroke();
        }
      });
      for (let i = 1; i < 6; i++)
        setTimeout(
          () => {
            const x = sx + (Math.cos(a) * D * i) / 6,
              y = sy + (Math.sin(a) * D * i) / 6;
            anelF(x, y, a, pal, 54);
            eShock(x, y + 16, 40, pal, { w: 5 });
            eFly(x, y, 3, 'pena', pal, { v: 80, life: 800, g: 40 });
          },
          (V * i) / 6,
        );
      setTimeout(() => {
        [ex, ey] = t.hp > 0 ? ecen(t) : [ex, ey];
        boom(ex, ey, pal, 'estrela', 'luz', 2.8);
        eFlare(ex, ey, 130, pal, { life: 420, rot: a });
        eFlare(ex, ey, 90, pal, { life: 520, rot: a + 0.78 });
        for (let i = 0; i < 3; i++) eShock(ex, ey + 16, 70 + i * 34, pal, { delay: i * 90, w: 10 });
        eCrack(ex, ey + 16, 100, pal);
        for (let i = 0; i < 4; i++)
          anelF(ex + Math.cos(a) * i * 26, ey + Math.sin(a) * i * 26, a, pal, 60 - i * 8, i * 50);
        f3(950, (g, k, tm) => {
          g.globalAlpha = k > 0.55 ? (1 - k) * 2.2 : 1;
          flechaG(g, ex, ey, a + Math.sin(tm / 24) * 0.05 * Math.max(0, 1 - k * 3), p, 104, { w: 3 });
        });
        if (eu) {
          shake(16);
          flash(p[2], 0.4);
        }
        hit && hit();
      }, V);
    }, M);
  },
  /* ---------------- TEMPESTADE ---------------- */
  at4: (s, t, c, hit, sk) => {
    const pal = 'tempestade',
      p = PAL3[pal],
      [x0, y0] = c.de || efeet(s),
      R = 1.6 * T;
    eSpr('raio', x0, y0 + 6, pal, { ay: 0.93, ms: 40, luz: 80 });
    eShock(x0, y0, 46, pal, { w: 7 });
    f3(360, (g, k, tm) => {
      const [x, y] = [c.x, c.y - 15],
        a = 1 - k;
      g.globalAlpha = a;
      for (let i = 0; i < 3; i++)
        bolt3(g, x0, y0 - 15, x, y, i * 9 + Math.floor(tm / 40), p, (i ? 2.2 : 6) * a, i ? 26 : 14);
      for (let i = 0; i < 5; i++) glow3(x0 + ((x - x0) * i) / 4, y0 - 15 + ((y - y0 + 15) * i) / 4, 44, p[1], 0.55 * a);
    });
    setTimeout(() => {
      eSpr('raio', c.x, c.y + 6, pal, { ay: 0.93, ms: 38, luz: 80 });
      eShock(c.x, c.y, 40, pal, { w: 6 });
      eFlare(c.x, c.y - 14, 44, pal, { life: 280 });
    }, 90);
    const [gx, gy] = c.chao || [x0, y0];
    eSpr('raio', gx, gy + 6, pal, { ay: 0.93, ms: 40, luz: 60 });
    f3(
      3000,
      (g, k, tm) => {
        const a = Math.min(1, k * 12, (1 - k) * 6);
        g.globalAlpha = a * 0.35;
        g.fillStyle = p[1];
        g.beginPath();
        g.ellipse(gx, gy, R, R * 0.5, 0, 0, TAU);
        g.fill();
        g.globalAlpha = a;
        oval(g, gx, gy, R, R * 0.5, p[0], 5);
        oval(g, gx, gy, R, R * 0.5, p[2], 2);
        const f = Math.floor(tm / 70);
        for (let i = 0; i < 4; i++) {
          const z = hsh(f + i * 7) * TAU,
            w = z + 1.2 + hsh(f * 3 + i) * 2.4,
            r = R * 0.92;
          bolt3(
            g,
            gx + Math.cos(z) * r,
            gy + Math.sin(z) * r * 0.5,
            gx + Math.cos(w) * r,
            gy + Math.sin(w) * r * 0.5,
            f + i,
            p,
            1.6,
            8,
          );
        }
        glow3(gx, gy, R * 1.3, p[1], 0.4 * a);
      },
      { ground: 1 },
    );
  },
  at4z: (s, t, c, hit) => {
    const p = PAL3.tempestade;
    for (let i = 0; i < 2; i++) {
      const a = Math.random() * TAU,
        r = rnd(6, 34);
      eSpr('raio', c.x + Math.cos(a) * r, c.y + Math.sin(a) * r * 0.5, 'tempestade', {
        ay: 0.93,
        s: 0.34,
        ms: 36,
        luz: 26,
        delay: i * 90,
      });
    }
    hit && setTimeout(hit, 90);
  },
  at7: (s, t, c, hit, sk) => {
    // c é a própria zona: o desenho anda junto com ela
    const pal = 'tempestade',
      p = PAL3[pal],
      R = sk.rad * T;
    if (!c.start) {
      eCut(c.x, c.y - 26, R * 0.7, Math.random() * TAU, 3.4, pal, { w: 9, flat: 0.5 });
      eCut(c.x, c.y - 8, R * 0.9, Math.random() * TAU, 3, pal, { w: 7, flat: 0.5, delay: 70 });
      if (hit) setTimeout(hit, 100);
      return;
    }
    const pe = [];
    f3(
      sk.dur,
      (g, k, tm) => {
        const al = Math.min(1, k * 8, (1 - k) * 6),
          [x, y] = [c.x, c.y];
        pe.push([x, y]);
        if (pe.length > 40) pe.shift();
        g.globalAlpha = al * 0.5;
        if (pe.length > 3)
          raiz49(g, pe, [
            [26, p[0]],
            [15, '#6b7f98'],
            [5, p[2]],
          ]);
        g.globalAlpha = al;
        oval(g, x, y, R, R * 0.5, p[0], 5);
        g.setLineDash([22, 12]);
        g.lineDashOffset = -tm / 6;
        oval(g, x, y, R, R * 0.5, p[2], 2.4);
        oval(g, x, y, R * 0.7, R * 0.35, p[1], 2);
        g.setLineDash([]);
      },
      { ground: 1 },
    );
    f3(sk.dur, (g, k, tm) => {
      const al = Math.min(1, k * 8, (1 - k) * 6),
        [x, y] = [c.x + Math.sin(tm / 260) * 5, c.y];
      put4(g, 'fumaca', 'poeira', 3 + ((tm / 90) % 5), x, y + 8, { s: 1, ay: 0.74, a: al * 0.5 });
      put4(g, 'vortice', pal, tm / 42, x, y + 8, { s: (al * R) / 50, ay: 0.97 });
      for (let i = 0; i < 12; i++) {
        const u = (tm / 1300 + i / 12) % 1,
          a = tm / 130 + i * 2.1,
          d = R * (0.2 + u * 0.7),
          X = x + Math.cos(a) * d,
          Y = y - u * 125 + Math.sin(a) * d * 0.32;
        g.globalAlpha = al * Math.min(1, (1 - u) * 3);
        i % 3
          ? i % 3 === 1
            ? stamp(g, 'folha', 'selvagem', X, Y, 1.1, tm / 80 + i)
            : disc(g, X, Y, 2.6, '#8b7a64')
          : flechaG(g, X, Y, a + 1.6, p, 20, { w: 0.75 });
      }
      if (Math.floor(tm / 90) % 4 === 0) {
        g.globalAlpha = al;
        bolt3(g, x, y - 120, x + Math.sin(tm) * 24, y, Math.floor(tm / 90), p, 2.4, 14);
      }
      glow3(x, y - 55, R * 1.7, p[1], 0.45 * al);
    });
  },
  at8: s => {
    // arco envolto em raios enquanto durar
    const pal = 'tempestade',
      p = PAL3[pal],
      fim = now + 6000;
    const [x, y] = efeet(s);
    eSpr('raio', x, y + 6, pal, { ay: 0.93, ms: 44, luz: 90, s: 1.2 });
    boom(x, y - 18, pal, 'raio', 'raio', 1.2);
    eShock(x, y, 60, pal, { w: 8 });
    arcoE(s, null, pal, { t: 420, carga: 1, r: 34, w: 1.6 });
    f3(6000, (g, k, tm) => {
      if (s.dead) return;
      const [X, Y] = ecen(s),
        a = Math.min(1, k * 14, (1 - k) * 8),
        f = Math.floor(tm / 80);
      g.globalAlpha = a;
      for (let i = 0; i < 2; i++) {
        const z = hsh(f + i * 5) * TAU,
          w = z + 1.4 + hsh(f + i) * 1.5;
        bolt3(
          g,
          X + Math.cos(z) * 20,
          Y + Math.sin(z) * 24,
          X + Math.cos(w) * 22,
          Y + Math.sin(w) * 26,
          f + i,
          p,
          1.5,
          7,
        );
      }
      for (let i = 0; i < 3; i++) {
        const z = tm / 190 + (i * TAU) / 3;
        put4(g, 'orbe', pal, tm / 45, X + Math.cos(z) * 30, Y + 4 + Math.sin(z) * 12, { s: 0.2 });
      }
      glow3(X, Y, 48, p[1], 0.45 * a);
    });
  },
  at10: (s, t, c, hit, sk) => {
    const pal = 'tempestade',
      p = PAL3[pal],
      R = sk.rad * T,
      x = c.x,
      y = c.y;
    if (c.fim) {
      f3(
        300,
        (g, k) => {
          g.globalAlpha = k;
          oval(g, x, y, R * (1.1 - k), R * 0.5 * (1.1 - k), p[3], 5);
        },
        { ground: 1 },
      );
      setTimeout(() => {
        f3(620, (g, k, tm) => {
          const a = k > 0.4 ? (1 - k) * 1.66 : 1;
          g.globalAlpha = a;
          for (let i = 0; i < 5; i++)
            bolt3(
              g,
              x + (i - 2) * 26,
              y - 420,
              x + (i - 2) * 5,
              y,
              i * 7 + Math.floor(tm / 45),
              p,
              i === 2 ? 16 * (1 - k * 0.6) : 4,
              i === 2 ? 26 : 34,
            );
          for (let i = 0; i < 4; i++) glow3(x, y - i * 95, 130, p[1], 0.7 * a);
        });
        eColumn(x, y, 90, 330, pal, { life: 700 });
        boom(x, y - 14, pal, 'raio', 'raio', 2.8);
        for (let i = 0; i < 4; i++) eShock(x, y, R * (0.7 + i * 0.28), pal, { delay: i * 80, w: 11 });
        eCrack(x, y, R, pal);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU;
          eSpr('raio', x + Math.cos(a) * R * 0.7, y + Math.sin(a) * R * 0.35, pal, {
            ay: 0.93,
            s: 0.7,
            ms: 40,
            delay: 60 + i * 30,
            luz: 50,
          });
        }
        if (P && Math.abs(P.fx * T - x) < 500) {
          shake(17);
          flash('#cfeaff', 0.45);
        }
        hit && hit();
      }, 300);
      return;
    }
    if (c.start) {
      arcoE(s, null, pal, { t: 240, carga: 1, r: 34, w: 1.6 });
      if (P && Math.abs(P.fx * T - x) < 700) escuro(sk.dur + 900, '#060b18', 0.5);
      f3(
        sk.dur + 300,
        (g, k, tm) => {
          const a = Math.min(1, k * 8, (1 - k) * 7);
          g.globalAlpha = a;
          oval(g, x, y, R, R * 0.5, p[0], 6);
          g.setLineDash([34, 16]);
          g.lineDashOffset = -tm / 5;
          oval(g, x, y, R, R * 0.5, p[2], 3);
          g.lineDashOffset = -tm / 3.4;
          oval(g, x, y, R * 0.72, R * 0.36, p[1], 3);
          oval(g, x, y, R * 0.42, R * 0.21, p[2], 2);
          g.setLineDash([]);
          glow3(x, y, R * 1.5, p[1], 0.35 * a);
        },
        { ground: 1 },
      );
      f3(sk.dur + 300, (g, k, tm) => {
        const a = Math.min(1, k * 7, (1 - k) * 7);
        for (let j = 0; j < 2; j++)
          for (let i = 0; i < 11; i++) {
            const z = (i / 11) * TAU - tm / (620 - j * 180),
              r = R * (1.08 - j * 0.42);
            put4(
              g,
              'fumaca',
              'fumo',
              5 + ((tm / 220 + i) % 3),
              x + Math.cos(z) * r,
              y - 190 + j * 12 + Math.sin(z) * r * 0.34,
              { s: 1.35 - j * 0.3, a: a * 0.75, flip: i % 2 },
            );
          }
        glow3(x, y - 185, R * 0.9, p[3], 0.55 * a);
        for (let i = 0; i < 26; i++) {
          const z = hsh(i) * TAU - tm / 300,
            u = (tm / 420 + hsh(i + 3)) % 1,
            r = R * (0.35 + hsh(i + 8) * 0.7);
          g.globalAlpha = a * 0.7;
          g.strokeStyle = p[2];
          g.lineWidth = 1.4;
          const X = x + Math.cos(z) * r,
            Y = y - 180 * (1 - u) + Math.sin(z) * r * 0.4;
          g.beginPath();
          g.moveTo(X, Y);
          g.lineTo(X - 5, Y + 14);
          g.stroke();
        }
      });
      return;
    }
    for (let i = 0; i < 3; i++) {
      const a = Math.random() * TAU,
        d = Math.sqrt(Math.random()) * R * 0.85;
      eSpr('raio', x + Math.cos(a) * d, y + Math.sin(a) * d * 0.5, pal, {
        ay: 0.93,
        s: 0.95,
        ms: 40,
        delay: i * 90,
        luz: 60,
      });
      eShock(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.5, 26, pal, { delay: i * 90 + 60, w: 4 });
    }
    eCut(x, y - 14, R * 0.8, Math.random() * TAU, 3.6, pal, { w: 11, flat: 0.5 });
    hit && setTimeout(hit, 140);
  },
  /* ---------------- SELVAGEM ---------------- */
  as7: (s, t, c, hit, sk) => {
    const pal = 'praga',
      p = PAL3[pal],
      [x, y] = efeet(t),
      n = t.dots && t.dots.length ? 1.5 : 1,
      R = sk.rad * T;
    arcoE(s, t, 'selvagem', { t: 80 });
    f3(330, (g, k) => {
      const [X, Y] = ecen(t);
      for (let i = 0; i < 14; i++) {
        const a = i * 2.4,
          d = 60 * (1 - eo(k));
        disc(g, X + Math.cos(a) * d, Y + Math.sin(a) * d * 0.8, 5 * k + 2.4, p[0]);
        disc(g, X + Math.cos(a) * d, Y + Math.sin(a) * d * 0.8, 4 * k + 1.2, p[2]);
      }
      g.globalAlpha = k;
      disc(g, X, Y, 22 * k * n, p[1]);
      disc(g, X, Y, 14 * k * n, p[3]);
      glow3(X, Y, 80 * k * n, p[1], 0.9);
    });
    setTimeout(() => {
      const [X, Y] = efeet(t);
      boom(X, Y - 14, pal, 'caveira', 'gosma', 1.5 * n);
      boom(X, Y - 14, pal, 'bolha', 'fogo', 1.1 * n);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        eSpr('fumaca', X + Math.cos(a) * R * 0.55, Y + Math.sin(a) * R * 0.28 + 8, pal, {
          s: 0.85,
          ay: 0.74,
          a: 0.65,
          delay: i * 35,
          ms: 64,
        });
      }
      eShock(X, Y, R, pal, { w: 9 });
      eFly(X, Y - 14, 12, 'bolha', pal, { v: 130, g: 160, life: 760 });
      f3(620, (g, k) =>
        big(
          'caveira',
          g,
          pal,
          X,
          Y - 50 - 34 * eo(k),
          1.15 * n * (0.6 + 0.4 * eo(k)),
          0,
          k * 500,
          k > 0.4 ? (1 - k) * 1.5 : 0.95,
        ),
      );
      shake(6 * n);
      hit && hit();
    }, 330);
  },
  as8: (s, t, c, hit) => {
    const pal = t && t.dots && t.dots.length ? 'praga' : 'selvagem',
      [x0, y0] = efeet(s),
      d = c.x < x0 ? -1 : 1,
      V = 300;
    eShock(x0, y0, 34, pal, { w: 5 });
    eFly(x0, y0 - 12, 5, 'folha', pal, { v: 60, life: 600 });
    f3(V, (g, k) => {
      for (let i = 3; i >= 0; i--) {
        const u = Math.max(0, k - i * 0.09),
          X = x0 + (c.x - x0) * u,
          Y = y0 + (c.y - y0) * u - Math.sin(u * Math.PI) * 62;
        g.save();
        g.translate(X, Y - 20);
        g.rotate(d * (u - 0.5) * 1.1);
        bicho49(g, 'pantera', pal, 0, 24, 1.15, d, u < 0.35 ? 5 + u * 8 : u < 0.8 ? 0 : 1, i ? 0.22 : 1);
        g.restore();
      }
    });
    for (const [q, fl, r] of [
      [V - 20, 0, -0.2],
      [V + 130, 1, 0.2],
    ])
      f3(
        380,
        (g, k) =>
          put4(g, 'garra', pal, Math.min(FXA.garra[4] - 1, k * FXA.garra[4]), c.x, c.y - 16, {
            s: 1.5,
            flip: fl,
            rot: r,
          }),
        { delay: q },
      );
    setTimeout(() => {
      boom(c.x, c.y - 16, pal, 'pata', 'sangue', 1.4);
      eCrack(c.x, c.y, 48, pal);
      eCut(c.x, c.y - 16, 46, d > 0 ? -2.4 : 0.7, 3, pal, { w: 13 });
      f3(460, (g, k) => bicho49(g, 'pantera', pal, c.x + d * 90 * eo(k), c.y + 6, 1.15, d, 1 + k * 9, 1 - k));
      shake(7);
      hit && hit();
    }, V);
  },
  as9: (s, t, c, hit) => {
    const pal = 'selvagem',
      p = PAL3[pal];
    tiroF({ L: 27, fita: 14, onda: 5, gl: 'folha', b: 0.9, spd: 0.8, puxa: 90, crava: 0 })(
      s,
      t,
      c,
      () => {
        hit && hit();
        const boss = t.boss;
        let [x, y] = efeet(t);
        eShock(x, y, 38, pal, { w: 6 });
        eCrack(x, y, 34, pal);
        eFly(x, y - 10, 7, 'folha', pal, { v: 70, life: 800, g: 40 });
        const W = boss ? 1.8 : 1,
          volta = (g, h, r, frente, q, sd) => {
            const L = [],
              n = 14;
            for (let j = 0; j <= n * q; j++) {
              const z = (frente ? 0 : Math.PI) + (j / n) * Math.PI;
              L.push([
                x + Math.cos(z) * r * W,
                y -
                  h * W +
                  Math.sin(z) * r * 0.42 * W +
                  Math.sin(j * 1.3 + sd) * 1.4 -
                  (j / n - 0.5) * 7 * (frente ? 1 : -1),
              ]);
            }
            if (L.length > 1)
              raiz49(g, L, [
                [6.4 * W, p[0]],
                [3.8 * W, p[1]],
                [1.1 * W, p[2]],
              ]);
            return L;
          };
        /* três voltas de cipó apertando o corpo: a metade de trás fica atrás do alvo, a da frente por cima */
        f3(2000, (g, k, tm) => {
          if (t.hp > 0) [x, y] = efeet(t);
          const q = eo(Math.min(1, k * 7)),
            a = Math.min(1, (1 - k) * 6),
            ap = 1 + 0.06 * Math.sin(tm / 140);
          g.globalAlpha = a;
          [
            [4, 21],
            [17, 18],
            [30, 15],
          ].forEach(([h, r], i) => {
            const L = volta(g, h, r * ap, 1, clamp01(q * 1.6 - i * 0.2), i * 2);
            if (q > 0.7)
              for (const j of [3, 8, 12])
                if (L[j]) stamp(g, j === 8 ? 'espinho' : 'folha', pal, L[j][0], L[j][1] - 1, 0.75, i + j);
          });
          glow3(x, y - 16, 38, p[1], 0.3 * a);
        });
        f3(
          2000,
          (g, k) => {
            const q = eo(Math.min(1, k * 6)),
              a = Math.min(1, (1 - k) * 6);
            g.globalAlpha = a;
            for (let i = 0; i < 7; i++) {
              const z = (i / 7) * TAU + 0.2,
                L = [];
              for (let j = 0; j <= 9; j++) {
                const u = (j / 9) * q,
                  w = z + Math.sin(u * 5 + i) * 0.28;
                L.push([x + Math.cos(w) * (14 + 44 * u) * W, y + Math.sin(w) * (7 + 22 * u) * W]);
              }
              raiz49(g, L, [
                [5.4, p[0]],
                [3, p[1]],
                [1, p[2]],
              ]);
            }
            [
              [4, 21],
              [17, 18],
              [30, 15],
            ].forEach(([h, r]) => volta(g, h, r, 0, q, h));
          },
          { ground: 1 },
        );
      },
      { tag: pal },
    );
  },
  as10: (s, t, c, hit, sk) => {
    // a manada atravessa o campo na direção do alvo
    const pal = 'selvagem',
      p = PAL3[pal],
      { sx, sy, ex, ey, a } = c,
      D = Math.hypot(ex - sx, ey - sy),
      d = Math.cos(a) < 0 ? -1 : 1,
      W = 62,
      eu = s === P || t === P;
    if (eu) escuro(1300, '#04120a', 0.5);
    eSigil(sx, sy + 16, 70, 'pata', pal, { life: 800, n: 8 });
    f3(520, (g, k) =>
      big('fera', g, pal, sx, sy - 70, 1.7 * eo(Math.min(1, k * 3)), 0, k * 500, k > 0.6 ? (1 - k) * 2.5 : 0.9),
    );
    if (eu) shake(6);
    const M = [
        ['urso', 0, 0, 1.5, 0],
        ['lobo', -44, 60, 1.05, 0],
        ['lobo', 46, 90, 1.05, 1],
        ['pantera', -20, 170, 1.05, 0],
        ['pantera', 26, 230, 1.05, 1],
        ['lobo', -52, 290, 0.9, 1],
        ['lobo', 8, 330, 1, 0],
        ['lobo', 54, 380, 0.9, 0],
      ].sort((u, v) => u[1] - v[1]),
      V = 640;
    for (const [tipo, lado, at, z] of M)
      f3(
        V,
        (g, k, tm) => {
          const u = -0.14 + 1.28 * k,
            X = sx + Math.cos(a) * D * u - Math.sin(a) * lado,
            Y = sy + 16 + Math.sin(a) * D * u + Math.cos(a) * lado * 0.75 - Math.abs(Math.sin(tm / 90 + lado)) * 7,
            al = Math.min(1, k * 6, (1 - k) * 5);
          for (let i = 2; i >= 0; i--) {
            const q = i ? 0.2 * al : al,
              x = X - Math.cos(a) * i * 16,
              y = Y - Math.sin(a) * i * 16;
            if (tipo === 'lobo') put4(g, 'lobo', pal, tm / 55 - i + at, x, y + 4, { s: z, flip: d < 0, a: q, ay: 0.9 });
            else bicho49(g, tipo, tipo === 'urso' ? 'terra' : pal, x, y, z, d, tm / 58 + at - i, q);
          }
        },
        { delay: 120 + at },
      );
    f3(
      760,
      (g, k, tm) => {
        const u = k * 1.25 - 0.1,
          X = sx + Math.cos(a) * D * u,
          Y = sy - 74 + Math.sin(a) * D * u,
          vira = Math.cos(a) < 0;
        for (let i = 2; i >= 0; i--)
          put4(g, 'fenix', 'precisao', tm / 55 - i, X - Math.cos(a) * i * 20, Y - Math.sin(a) * i * 20, {
            s: 1.25,
            flip: vira,
            rot: vira ? a + Math.PI : a,
            a: (i ? 0.2 : 1) * Math.min(1, k * 6, (1 - k) * 5),
          });
      },
      { delay: 140 },
    );
    for (let i = 0; i < 9; i++)
      setTimeout(
        () => {
          const u = i / 8,
            l = rnd(-W, W) * 0.8,
            X = sx + Math.cos(a) * D * u - Math.sin(a) * l,
            Y = sy + 16 + Math.sin(a) * D * u + Math.cos(a) * l * 0.7;
          eSpr('fumaca', X, Y + 8, 'poeira', { s: 0.8, ay: 0.74, a: 0.7, ms: 60 });
          eCrack(X, Y, 26, pal);
          if (i % 2) eFly(X, Y - 10, 4, 'folha', pal, { v: 80, life: 700 });
          if (eu) shake(5);
        },
        160 + i * 55,
      );
    setTimeout(() => {
      const [x, y] = t ? ecen(t) : [ex, ey];
      boom(x, y, pal, 'pata', 'pedra', 2.2);
      f3(420, (g, k) => put4(g, 'garra', pal, k * 8.9, x, y, { s: 2, a: 1 - k * 0.5 }));
      eCrack(x, y + 16, 80, pal);
      if (eu) shake(13);
      hit && hit();
    }, sk.espera || 380);
  },
});
function pontoE(x, y) {
  const X = x / T - 0.5,
    Y = (y + 14) / T - 0.5;
  return { x: X, y: Y, fx: X, fy: Y, hp: 1 };
}
/* ---------- ataque básico: a corda puxa luz, cada caminho tem o seu rastro e a flecha fica cravada ---------- */
const RASTRO49 = {
  precisao: (g, tr, p, t) => {
    for (let i = 1; i < tr.length; i += 3) {
      const u = i / tr.length,
        q = 5 * u + 1;
      poly(
        g,
        [
          [tr[i][0], tr[i][1] - q],
          [tr[i][0] + q * 0.4, tr[i][1]],
          [tr[i][0], tr[i][1] + q],
          [tr[i][0] - q * 0.4, tr[i][1]],
        ],
        p[3],
      );
      glow3(tr[i][0], tr[i][1], 9 * u + 3, p[1], 0.5 * u);
    }
  },
  tempestade: (g, tr, p, t) => {
    if (tr.length < 3) return;
    const A0 = tr[0],
      B0 = tr[tr.length - 1];
    bolt3(g, A0[0], A0[1], B0[0], B0[1], Math.floor(t / 35), p, 1.8, 8);
  },
  selvagem: (g, tr, p, t) => {
    for (let i = 1; i < tr.length; i += 2) {
      const u = i / tr.length,
        a = i * 1.9 + t / 60;
      if (i % 4 === 1) stamp(g, 'folha', 'selvagem', tr[i][0] + Math.sin(a) * 7, tr[i][1] + Math.cos(a) * 7, 0.8, a, u);
      else {
        disc(g, tr[i][0] + Math.cos(a) * 5, tr[i][1] + Math.sin(a) * 5 + (1 - u) * 6, 2.4 * u + 0.8, '#23400f');
        disc(g, tr[i][0] + Math.cos(a) * 5, tr[i][1] + Math.sin(a) * 5 + (1 - u) * 6, 1.5 * u + 0.5, '#c3e84a');
      }
    }
  },
};
BAS3.arqueira = (s, t, c, hit) => {
  let e = s === P && CH ? CH.spec : s.spec || s.sp || 'precisao';
  if (e === 'selvagem') e = 'sombria';
  const pal = RASTRO49[e] ? e : 'precisao',
    T0 = arcoE(s, t, pal, { t: 70, r: 19, w: 0.9, leve: 1 }),
    de = ecen(s),
    cab = cabF(26, { fita: 13, w: 0.95, luz: 26, leve: 1 }),
    ra = RASTRO49[pal];
  puxaLuz(s, t, pal, T0, 4);
  setTimeout(
    () =>
      shot(
        s,
        t,
        {
          head: (g, x, y, a, tm, p, tr) => {
            ra(g, tr, p, tm);
            cab(g, x, y, a, tm, p, tr);
          },
          pal,
          spd: 0.85,
          tail: 11,
          sz: 7,
        },
        (x, y) => {
          const a = Math.atan2(y - de[1], x - de[0]);
          eSpr('impacto', x, y, pal, { s: 0.36, ms: 28, rot: a, luz: 26 });
          anelF(x, y, a, pal, 12);
          if (t.hp > 0) crava49(t, a, pal);
          hit && hit();
        },
      ),
    T0,
  );
};

export { escuro, RASTRO49, raioFx };
