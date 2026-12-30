import './mapas.js'; // ordem de carga
import { MAP, P, now, dt } from '../../core/estado.js';
import { ADMF } from '../../servicos/conta.js';
import { CE } from '../../adm/editores/cidade.js';
import { olhaPara } from '../../compartilhado/sobrevivencia-motor.js';
import { blocked, isBlk } from './mapas.js';
/* =====================================================================
   ANDAR SOLTO (v164) — o herói anda em qualquer direção, e não mais de quadrado em quadrado.
   P.lx, P.ly = lugar de verdade, em quadros com fração. P.x, P.y continuam sendo o quadro em que ele está: alcance, portas,
   saídas, monstros e servidor usam esse número, então nenhuma regra muda.
   Quem teleporta o herói só troca P.x e P.y, como antes: sincroniza() percebe e recomeça do meio do quadro novo.
   ===================================================================== */
const CORPO = 0.3; // meia largura do corpo: passa em corredor de um quadro com folga
const passaTudo = () => ADMF.noclip || (typeof CE !== 'undefined' && CE.on);

function sincroniza() {
  if (P.lx == null || P._x !== P.x || P._y !== P.y) {
    P.lx = P._x = P.x;
    P.ly = P._y = P.y;
    P.desl = null;
  }
}
/* levantou do banco: volta para o quadro de onde ele se sentou. Alguns bancos ficam cercados e não tinham saída */
function levanta() {
  const s = P.saida;
  P.saida = null;
  if (s.mapa !== MAP || P.x !== s.x || P.y !== s.y) return;
  P.x = P.fx = s.fx;
  P.y = P.fy = s.fy;
  P.emo = null;
  sincroniza();
}
/* o corpo encosta numa parede ali? Quem já está dentro de uma (banco, porta que fechou) pode sair, só não entra mais */
function bate(x, y, r = CORPO) {
  for (let i = 0; i < 4; i++) {
    const tx = Math.round(x + (i & 1 ? r : -r)),
      ty = Math.round(y + (i & 2 ? r : -r));
    if (!isBlk(tx, ty)) continue;
    if (Math.max(Math.abs(x - tx), Math.abs(y - ty)) <= Math.max(Math.abs(P.lx - tx), Math.abs(P.ly - ty))) return true;
  }
  return false;
}
function cabe(x, y) {
  const X = Math.round(x),
    Y = Math.round(y);
  if (passaTudo()) return X >= 0 && Y >= 0 && X < MAP.W && Y < MAP.H;
  if ((X !== P.x || Y !== P.y) && blocked(X, Y, P)) return false;
  return !bate(x, y);
}
function poe(x, y) {
  P.lx = x;
  P.ly = y;
  /* o quadro só troca depois de passar um pouco da divisa: andando em cima da linha ele não fica trocando toda hora */
  if (Math.abs(x - P.x) > 0.54) P.x = Math.round(x);
  if (Math.abs(y - P.y) > 0.54) P.y = Math.round(y);
  P._x = P.fx = P.x;
  P._y = P.fy = P.y;
}
/* bateu de leve numa quina: escorrega para o lado livre, em vez de travar */
function quina(a, b) {
  const hz = Math.abs(a) > Math.abs(b),
    s = Math.max(Math.abs(a), Math.abs(b)),
    f = Math.sign(hz ? a : b) * 0.1;
  if (!f) return;
  for (let d = 0.08; d < 0.6; d += 0.08)
    for (const l of [1, -1]) {
      const v = l * d,
        p = l * Math.min(s, d);
      if (hz ? cabe(P.lx + f, P.ly + v) && cabe(P.lx, P.ly + p) : cabe(P.lx + v, P.ly + f) && cabe(P.lx + p, P.ly)) {
        hz ? poe(P.lx, P.ly + p) : poe(P.lx + p, P.ly);
        return;
      }
    }
}
/* dois monstros encostados na diagonal: o caminho passa entre eles, mas andando um lado por vez o corpo batia nos dois e o herói
   ficava preso ali. Encostado no canto, ele atravessa os dois lados juntos se o quadro da diagonal está livre */
function vao(a, b) {
  if (!a || !b) return false;
  const m = Math.max(Math.abs(a), Math.abs(b)),
    x = P.lx + Math.sign(a) * m,
    y = P.ly + Math.sign(b) * m;
  if (Math.round(x) === P.x || Math.round(y) === P.y || !cabe(x, y)) return false;
  poe(x, y);
  return true;
}
/* anda "dist" quadros na direção (dx, dy), que já vem com tamanho 1. Devolve quanto andou */
function andaLivre(dx, dy, dist) {
  sincroniza();
  const x0 = P.lx,
    y0 = P.ly,
    n = Math.max(1, Math.ceil(dist / 0.12)),
    a = (dx * dist) / n,
    b = (dy * dist) / n;
  for (let i = 0; i < n; i++) {
    const X = P.lx,
      Y = P.ly;
    if (a && cabe(X + a, Y)) poe(X + a, Y);
    if (b && cabe(P.lx, Y + b)) poe(P.lx, Y + b);
    if (P.lx === X && P.ly === Y && !vao(a, b)) quina(a, b);
  }
  const foi = Math.hypot(P.lx - x0, P.ly - y0);
  /* no meio do golpe ele continua olhando para o alvo */
  if (!(P.tgt && now - P.atkT < 220)) P.dir = olhaPara(dx, dy, P.dir);
  /* empurrando a parede ele fica parado, e não andando no lugar */
  if (foi > dist * 0.2) {
    P.moving = true;
    P.mt = now;
    P.dur = 120;
    P.fase = (P.fase || 0) + ((dt * foi) / (dist || 1)) * (P.ritmo || 1);
  } else P.moving = false;
  return foi;
}
/* parou: o quadro volta a ser o mais perto de onde ele está */
function para() {
  if (P.moving) P.moving = false;
  if (P.lx == null || P._x !== P.x || P._y !== P.y) return;
  const X = Math.round(P.lx),
    Y = Math.round(P.ly);
  if ((X !== P.x || Y !== P.y) && !blocked(X, Y, P)) {
    P.x = P._x = P.fx = X;
    P.y = P._y = P.fy = Y;
  }
}
/* dá para ir em linha reta de onde ele está até ali? */
function reto(x, y) {
  const dx = x - P.lx,
    dy = y - P.ly,
    n = Math.ceil(Math.hypot(dx, dy) / 0.2);
  let ux = P.x,
    uy = P.y;
  for (let i = 1; i <= n; i++) {
    const a = P.lx + (dx * i) / n,
      b = P.ly + (dy * i) / n,
      X = Math.round(a),
      Y = Math.round(b);
    if (X !== ux || Y !== uy) {
      if (blocked(X, Y, P)) return false;
      ux = X;
      uy = Y;
    }
    if (bate(a, b)) return false;
  }
  return true;
}
/* segue um caminho cortando as quinas: mira no ponto mais longe a que dá para ir em linha reta. Devolve false se acabou ou travou */
function segueTrilha(L, vel) {
  if (!L || !L.length) return false;
  sincroniza();
  if (P.fio !== L || now - (P.fioT || 0) > 110) {
    if (P.fio !== L) P.trava = 0;
    P.fio = L;
    P.fioT = now;
    if (!passaTudo())
      for (let i = Math.min(L.length - 1, 14); i > 0; i--)
        if (reto(L[i].px ?? L[i].x, L[i].py ?? L[i].y)) {
          L.splice(0, i);
          break;
        }
  }
  const q = L[0],
    dx = (q.px ?? q.x) - P.lx,
    dy = (q.py ?? q.y) - P.ly,
    d = Math.hypot(dx, dy),
    passo = vel * dt;
  if (d > 0.01) {
    const foi = andaLivre(dx / d, dy / d, Math.min(d, passo));
    if (foi < Math.min(d, passo) * 0.25) P.trava = (P.trava || 0) + dt;
    else P.trava = 0;
    if (P.trava > 200) {
      P.trava = 0;
      return false;
    }
  }
  if (d <= passo + 0.02 || (L.length > 1 && d < 0.2)) L.shift();
  return true;
}
/* empurrão de fora (o chefe que puxa): desliza até o quadro, sem obedecer às teclas */
function deslize() {
  const k = P.desl;
  if (!k) return false;
  if (P._x !== P.x || P._y !== P.y) return ((P.desl = null), false);
  const f = Math.min(1, (now - k.t0) / k.dur);
  P.lx = k.x0 + (k.x - k.x0) * f;
  P.ly = k.y0 + (k.y - k.y0) * f;
  P.moving = f < 1;
  P.mt = now;
  P.dur = 120;
  if (f >= 1) P.desl = null;
  return true;
}
/* ponto exato em que a pessoa clicou, se o corpo couber ali; senão, o meio do quadro */
function pontoLivre(tx, ty, x, y) {
  const m = v => Math.max(-0.42, Math.min(0.42, v)),
    ox = m(x - tx),
    oy = m(y - ty),
    livre = (a, b) => !isBlk(tx + a, ty + b);
  const lado = (o, a, b) => (Math.abs(o) > 0.5 - CORPO && !livre(a, b) ? Math.sign(o) * (0.5 - CORPO) : o);
  let px = lado(ox, Math.sign(ox), 0),
    py = lado(oy, 0, Math.sign(oy));
  if (Math.abs(px) > 0.5 - CORPO && Math.abs(py) > 0.5 - CORPO && !livre(Math.sign(px), Math.sign(py))) px = py = 0;
  return { px: tx + px, py: ty + py };
}

export { sincroniza, levanta, andaLivre, segueTrilha, para, deslize, pontoLivre, cabe };
