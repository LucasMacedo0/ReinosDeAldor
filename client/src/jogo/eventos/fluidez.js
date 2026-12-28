/* v154: movimento sem atraso nas partidas que rodam no servidor (Labirinto, Traidor, Arena e Comitiva).
   Antes o herói só andava depois que o comando ia ao servidor e voltava: com a internet a 150 ms, quase meio segundo.
   Agora ele anda na hora, com as mesmas regras do servidor, e a posição de lá só corrige. O servidor continua mandando:
   aqui é só o que aparece na tela. */
import '../../motor/desenho/carimbos.js'; // ordem de carga
import { LIMITE } from '../../motor/desenho/quadro.js';

/* o próprio herói */
export class Previsao {
  constructor() {
    this.zera();
  }
  zera() {
    this.H = []; // por onde passou no último segundo
    this.x = null;
    this.px = this.py = 0; // correção que falta aplicar
    this.mexeu = 0;
  }
  /* um quadro. dx, dy: para onde a pessoa aponta; vel em quadros por segundo; cabe(x, y) = dá para ficar ali */
  anda(e, t, dt, dx, dy, vel, cabe) {
    if (e.tx == null) return false;
    if (this.x == null) {
      this.x = e.tx;
      this.y = e.ty;
    }
    const quer = !!(vel && (dx || dy));
    if (quer) {
      this.mexeu = t;
      const n = Math.max(1, Math.ceil((vel * dt) / 0.12)),
        a = (dx * vel * dt) / n,
        b = (dy * vel * dt) / n;
      for (let i = 0; i < n; i++) {
        if (cabe(this.x + a, this.y)) this.x += a;
        if (cabe(this.x, this.y + b)) this.y += b;
      }
    } else if (t - this.mexeu > 400) {
      /* parado: o lugar certo é o do servidor */
      this.px = e.tx - this.x;
      this.py = e.ty - this.y;
    }
    if (this.px || this.py) {
      const k = 1 - Math.exp(-dt * 11),
        a = this.px * k,
        b = this.py * k;
      this.x += a;
      this.y += b;
      this.px -= a;
      this.py -= b;
      for (const h of this.H) {
        h.x += a;
        h.y += b;
      }
    }
    this.H.push({ t, x: this.x, y: this.y });
    while (this.H.length && t - this.H[0].t > 1100) this.H.shift();
    e.x = this.x;
    e.y = this.y;
    if (quer) e.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 2 : 3) : dy < 0 ? 1 : 0;
    return quer;
  }
  /* chegou a posição do servidor: ela é de um instante atrás, então é comparada com o caminho já feito */
  confere(x, y) {
    if (this.x == null) return;
    let d = Infinity,
      a = 0,
      b = 0;
    for (const h of this.H) {
      const k = Math.hypot(x - h.x, y - h.y);
      if (k < d) {
        d = k;
        a = x - h.x;
        b = y - h.y;
      }
    }
    if (d === Infinity || d > 2.5) {
      this.x = x;
      this.y = y;
      this.px = this.py = 0;
      this.H.length = 0;
    } else if (d > 0.3) {
      this.px = a;
      this.py = b;
    } else this.px = this.py = 0;
  }
}

/* os outros: andam em linha reta de uma posição recebida até a próxima, sem arrancos */
export class Compasso {
  constructor() {
    this.ms = 105;
    this.t = 0;
  }
  chegou(t) {
    if (this.t) this.ms += (Math.max(80, Math.min(220, t - this.t)) - this.ms) * 0.15;
    this.t = t;
  }
  vai(e, x, y, t, pula = 3) {
    if (e.tx == null || e.x == null || Math.hypot(x - e.x, y - e.y) > pula) {
      e.x = x;
      e.y = y;
    }
    e.ix = e.x;
    e.iy = e.y;
    e.tx = x;
    e.ty = y;
    e.it = t;
  }
  move(e, t) {
    if (e.tx == null || e.it == null) return;
    const a = Math.min(1.12, (t - e.it) / this.ms);
    e.x = e.ix + (e.tx - e.ix) * a;
    e.y = e.iy + (e.ty - e.iy) * a;
  }
}

/* aparelho que não dá conta: a partida é desenhada um pouco menor, uma vez, e isso fica lembrado */
const PASSOS = [1, 0.8, 0.64],
  LS = 'aldor-evento-res';
export class Nitidez {
  constructor() {
    this.i = 0;
    try {
      this.i = Math.min(2, Math.max(0, +localStorage.getItem(LS) || 0));
    } catch (e) {}
    this.n = this.s = 0;
    this.ini = performance.now() + 1200;
    this.bom = 0;
  }
  /* ms do último quadro. Devolve por quanto multiplicar a resolução */
  mede(ms, t) {
    if (t < this.ini || ms > 400) return PASSOS[this.i];
    this.n++;
    this.s += ms;
    if (this.s < 1800) return PASSOS[this.i];
    const m = this.s / this.n;
    this.n = this.s = 0;
    const antes = this.i;
    /* com o aparelho segurando em 30 quadros (33 ms), baixar a nitidez não ajuda em nada */
    if (m > Math.max(25, LIMITE.ms * 1.35) && this.i < 2) this.i++;
    /* só volta se sobrar muito tempo, e por bastante tempo: não pode ficar indo e vindo */ else if (
      m < Math.max(9, LIMITE.ms * 1.12) &&
      this.i
    ) {
      if (++this.bom >= 5) {
        this.i--;
        this.bom = 0;
      }
    } else this.bom = 0;
    if (this.i !== antes) {
      this.ini = t + 1500;
      try {
        localStorage.setItem(LS, String(this.i));
      } catch (e) {}
    }
    return PASSOS[this.i];
  }
}
