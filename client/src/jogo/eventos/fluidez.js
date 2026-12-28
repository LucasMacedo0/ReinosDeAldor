/* v154: movimento sem atraso nas partidas que rodam no servidor (Labirinto, Traidor, Arena e Comitiva).
   Antes o herói só andava depois que o comando ia ao servidor e voltava: com a internet a 150 ms, quase meio segundo.
   Agora ele anda na hora, com as mesmas regras do servidor, e a posição de lá só corrige. O servidor continua mandando:
   aqui é só o que aparece na tela. */
import '../../motor/desenho/carimbos.js'; // ordem de carga
import { LIMITE } from '../../motor/desenho/quadro.js';
import { OL } from '../../rede/online.js';
import { log } from '../../interface/base.js';
import { olhaPara } from '../../compartilhado/sobrevivencia-motor.js';

/* para onde a pessoa aponta: teclas ou direcional. O direcional sempre anda na velocidade cheia: meio passo com as pernas
   correndo parecia patinar */
export function rumo(L) {
  const k = L.teclas;
  let x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0),
    y = (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0);
  if (!x && !y) [x, y] = L.stick;
  const n = Math.hypot(x, y);
  if (n < 0.01) return [0, 0];
  return [x / n, y / n];
}
/* é hora de mandar o comando? s = o que mudou nos botões. A posição da tela vai junto, no máximo 10 por segundo */
export function horaDeMandar(L, s, t) {
  const e = L.P.get(L.eu),
    foi = e && e.tx != null ? Math.hypot(e.x - (L.mandX ?? 1e9), e.y - (L.mandY ?? 1e9)) : 0;
  if (s === L.ult ? !(foi > 0.03 && t - L.ultT >= 95) && t - L.ultT < 500 : t - L.ultT < 45) return null;
  L.ult = s;
  L.ultT = t;
  if (!e || e.tx == null) return {};
  L.mandX = e.x;
  L.mandY = e.y;
  return { px: Math.round(e.x * 100) / 100, py: Math.round(e.y * 100) / 100 };
}
/* 12 s sem nada do servidor, com a internet ligada: a partida não existe mais (o servidor reiniciou ou ela deu erro). Sem isto a
   pessoa ficava presa numa tela parada */
export function sumiu(L, t) {
  if (L.fim || !L.compasso.t || !OL.ws || OL.ws.readyState !== 1) {
    L.semT = 0;
    return false;
  }
  if (t - L.compasso.t < 12e3) {
    L.semT = 0;
    return false;
  }
  L.semT = L.semT || t;
  if (t - L.semT < 6000) return false; // a internet acabou de voltar: dá tempo da partida responder
  log('A partida foi encerrada no servidor. Você voltou para o jogo.', 'b');
  return true;
}
/* a câmera fica presa no próprio herói, como na dungeon. Só quando acompanha outra pessoa ela desliza */
export function segueCam(L, x, y, meu, dt) {
  const k = meu && L.camMeu ? 1 : 1 - Math.exp(-dt * 10);
  L.cam = L.cam || [x, y];
  L.cam[0] += (x - L.cam[0]) * k;
  L.cam[1] += (y - L.cam[1]) * k;
  L.camMeu = meu && Math.hypot(x - L.cam[0], y - L.cam[1]) < 0.05;
}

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
    const quer = !!(vel && (dx || dy)),
      x0 = this.x,
      y0 = this.y;
    if (quer) {
      this.mexeu = t;
      const n = Math.max(1, Math.ceil((vel * dt) / 0.12)),
        a = (dx * vel * dt) / n,
        b = (dy * vel * dt) / n;
      for (let i = 0; i < n; i++) {
        const X = this.x,
          Y = this.y;
        if (cabe(X + a, Y)) this.x += a;
        if (cabe(this.x, Y + b)) this.y += b;
        if (this.x === X && this.y === Y) this.quina(a, b, cabe);
      }
    } else if (t - this.mexeu > 900 && Math.hypot(e.tx - this.x, e.ty - this.y) > 0.25) {
      /* parado há um tempo e o servidor não chegou aqui: algo barrou lá, e vale o lugar dele */
      this.px = e.tx - this.x;
      this.py = e.ty - this.y;
    }
    const foi = Math.hypot(this.x - x0, this.y - y0);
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
    while (this.H.length && t - this.H[0].t > 1600) this.H.shift();
    e.x = this.x;
    e.y = this.y;
    if (quer) e.dir = olhaPara(dx, dy, e.dir);
    /* empurrando a parede ele fica parado, não anda no lugar */
    if (quer && foi > vel * dt * 0.2) this.andou = t;
    return quer && t - (this.andou || 0) < 90;
  }
  /* bateu de leve numa quina: escorrega para o lado livre, em vez de travar */
  quina(a, b, cabe) {
    const hz = Math.abs(a) > Math.abs(b),
      s = Math.max(Math.abs(a), Math.abs(b)),
      f = Math.sign(hz ? a : b) * 0.1;
    if (!f) return;
    for (const l of [1, -1])
      for (let d = 0.08; d < 0.45; d += 0.08) {
        const v = l * d,
          p = l * s;
        if (
          hz
            ? cabe(this.x + f, this.y + v) && cabe(this.x, this.y + p)
            : cabe(this.x + v, this.y + f) && cabe(this.x + p, this.y)
        ) {
          if (hz) this.y += p;
          else this.x += p;
          return;
        }
      }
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
    if (d === Infinity || d > 2.2) {
      this.x = x;
      this.y = y;
      this.px = this.py = 0;
      this.H.length = 0;
    } else if (d > 0.8) {
      this.px = a;
      this.py = b;
    }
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
    /* um pouco mais devagar que o intervalo: a próxima posição chega antes de ele parar */
    const a = Math.min(1.1, (t - e.it) / (this.ms * 1.15));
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
    if (m > Math.max(25, LIMITE.ms * 1.12) && this.i < 2) this.i++;
    /* só volta se sobrar muito tempo, e por bastante tempo: não pode ficar indo e vindo */ else if (m < 9 && this.i) {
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
