/* =====================================================================
   A MURALHA (v155) — as regras da partida, iguais no servidor e no jogo.
   De 1 a 6 jogadores defendem a Chama da Vigia por 10 ondas. Cada trecho da
   muralha tem vida própria. Entre as ondas, o material que caiu dos monstros
   vira conserto, armadilha ou balista. O equipamento não conta.
   Tempo em milissegundos.
   ===================================================================== */
import { Comitiva, coPapel } from './comitiva-motor.js';
import { BALISTAS, LADOS, MR, ladoDe, mrCabe, mrPasso, noPantano } from './muralha-mapa.js';

export const MU = {
  max: 6,
  time: 3, // faltou gente: ajudantes completam até aqui
  ondas: 10,
  prepara: 25e3,
  primeira: 20e3,
  ondaMax: 95e3,
  pocoes: 3,
  parado: 25e3,
  caido: 14e3,
  levanta: 2000,
  vida: [1500, 2100, 1500],
  selosDia: 6,
  mat0: 24,
};
/* o que dá para fazer, e onde. "leva" = pega na oficina e arma no caminho */
export const MU_FAZ = {
  conserta: { n: 'Consertar', c: 8, onde: 'muro' },
  arma: { n: 'Armar aqui', c: 0, onde: 'muro' },
  espinho: { n: 'Espinhos', c: 10, onde: 'oficina', leva: 1 },
  gelo: { n: 'Gelo', c: 10, onde: 'oficina', leva: 1 },
  oleo: { n: 'Óleo quente', c: 16, onde: 'oficina', leva: 1 },
  reforco: { n: 'Reforçar muralha', c: 30, onde: 'oficina', max: 3 },
  armas: { n: 'Afiar armas', c: 30, onde: 'oficina', max: 3 },
  balista: { n: 'Melhorar balista', c: 25, onde: 'balista', max: 3 },
  lenha: { n: 'Pôr lenha na Chama', c: 20, onde: 'chama' },
};
/* preço de agora: melhorias ficam mais caras a cada nível */
export const muPreco = (q, nivel) => MU_FAZ[q].c + (MU_FAZ[q].max ? (nivel | 0) * 10 : 0);
/* selos pela onda vencida */
export const muSelos = (ondas, venceu) =>
  venceu ? 6 : ondas >= 9 ? 4 : ondas >= 7 ? 3 : ondas >= 5 ? 2 : ondas >= 3 ? 1 : 0;

/* vida, dano nas pessoas, alcance, intervalo, velocidade, dano na muralha, material */
const BICHO = {
  sapo: [70, 26, 1.1, 1000, 1.9, 13, 1],
  zumbi: [120, 32, 1.2, 1200, 1.5, 18, 1],
  lagarto: [130, 34, 1.2, 1000, 1.9, 17, 1],
  orc: [210, 44, 1.3, 1100, 1.9, 30, 2],
  minotauro: [380, 60, 1.4, 1300, 1.8, 48, 3],
  golem: [620, 66, 1.4, 1500, 1.4, 70, 4],
  lobo_cinza: [80, 28, 1.1, 900, 3.2, 10, 1],
  morcego: [50, 18, 1, 800, 3.4, 8, 1],
  gargula: [170, 38, 1.2, 1000, 2.8, 18, 2],
  arquirato: [75, 20, 6.2, 1700, 2, 8, 1],
  troll: [2300, 70, 1.8, 1500, 1.5, 115, 20],
  dragao: [6200, 90, 3.2, 1500, 1.7, 120, 0],
};
export const MU_BICHOS = Object.keys(BICHO);
export const MU_CHEFE = { 5: 'troll', 10: 'dragao' };
const POR_LADO = [
  ['sapo', 'zumbi', 'lagarto'],
  ['orc', 'minotauro', 'golem'],
  ['lobo_cinza', 'morcego', 'gargula'],
];
export const MU_CLIMA = {
  neblina: ['Neblina', 'Os monstros só aparecem de perto.'],
  chuva: ['Chuva forte', 'O óleo não pega fogo.'],
  tunel: ['Túnel', 'Alguns monstros vão sair dentro do pátio.'],
};
const AJUDANTES = [
  ['Bram', 'guardiao'],
  ['Sela', 'arqueira'],
  ['Teodor', 'guerreiro'],
];

export function muLugar(x, y) {
  const a = (q, d) => Math.hypot(x - q.x, y - q.y) <= d;
  if (a(MR.chama, 2.6)) return 'chama';
  if (a(MR.oficina, 3.2)) return 'oficina';
  if (BALISTAS.some(q => a(q, 1.7))) return 'balista';
  return y > MR.MURO - 0.4 && y < MR.PATIO + 1.7 ? 'muro' : '';
}

export class Muralha extends Comitiva {
  constructor(semente) {
    super(semente, 0);
    this.w = [0, 1, 2].map(i => ({ hp: MU.vida[i], mhp: MU.vida[i] }));
    this.caiu = [0, 0, 0];
    this.chama = 100;
    this.mat = MU.mat0;
    this.reforco = this.armas = 0;
    this.bal = [0, 0];
    this.balT = [0, 0];
    this.arm = new Map(); // 'lado:tipo' → { n: usos, ate }
    this.fase = 'prepara';
    this.vencidas = 0;
    this.fila = [];
    this.pronto = new Set();
  }

  /* cada corpo tem as suas paredes: bicho não usa a porta nem a escada */
  cabe(x, y) {
    const a = this.quem;
    return mrCabe(x, y, !!(a && a.tipo), a ? a.y : 30, this.caiu);
  }
  solido(x, y) {
    return x < 1 || y < 1 || x >= MR.W - 1 || y >= MR.H - 1;
  }
  /* por cima da muralha tudo se vê */
  ve() {
    return true;
  }
  livre(x, y, a) {
    const antes = this.quem;
    this.quem = a || { y };
    for (let d = 0; d < 6; d += 0.4)
      for (let k = 0; k < 6.28; k += 0.8) {
        const X = x + Math.cos(k) * d,
          Y = y + Math.sin(k) * d;
        if (this.cabe(X, Y)) {
          this.quem = antes;
          return [X, Y];
        }
      }
    this.quem = antes;
    return [MR.chama.x, MR.chama.y - 3];
  }
  anda(p, x, y) {
    this.quem = p;
    super.anda(p, x, y);
    this.quem = null;
  }
  parado(p) {
    return !p.bot && !this.sozinhos && this.t - Math.max(p.mudou, this.t0) > MU.parado;
  }

  entra(id, nome, cls, bot) {
    super.entra(id, nome, cls, bot);
    Object.assign(this.P.get(id), { pot: MU.pocoes, leva: '', consertou: 0, gastou: 0, ergue: 0 });
  }

  inicia(t) {
    for (let i = 0; this.P.size < MU.time; i++) this.entra(-1 - i, ...AJUDANTES[i], 1);
    let k = 0;
    for (const p of this.P.values()) {
      const a = (k++ / this.P.size) * 6.2832;
      [p.x, p.y] = this.livre(MR.chama.x + Math.cos(a) * 2.6, MR.chama.y - 3 + Math.sin(a) * 1.6);
      p.dir = 1;
    }
    this.t0 = this.t = t + 3000;
    this.peso = 0.5 + 0.17 * this.P.size + 0.1 * Math.max(0, this.humanos - 1);
    this.prepara(MU.primeira);
  }

  /* ---------- fases ---------- */
  /* sorteia a próxima onda logo, para avisar qual lado vai apanhar mais */
  prepara(ms) {
    const n = this.vencidas + 1,
      antes = this.prox ? this.prox.forte : 1;
    let forte = MU_CHEFE[n] === 'troll' ? 1 : (this.R() * 3) | 0;
    if (forte === antes && n !== 5 && this.R() < 0.7) forte = (forte + 1 + ((this.R() * 2) | 0)) % 3;
    const clima =
      n > 2 && n !== 5 && n !== 10 && this.R() < 0.62 ? ['neblina', 'chuva', 'tunel'][(this.R() * 3) | 0] : '';
    this.prox = { n, forte, clima };
    this.fase = 'prepara';
    this.ate = this.t + ms;
    this.pronto.clear();
    this.arm.delete('0:gelo');
    this.arm.delete('1:gelo');
    this.arm.delete('2:gelo');
    this.ev.push(['aviso', n, forte, clima]);
  }
  comeca() {
    const { n, forte, clima } = this.prox;
    this.fase = 'onda';
    this.onda = n;
    this.ini = this.t;
    this.clima = clima;
    this.fila = [];
    const total = Math.round((7 + n * 2.1) * this.peso),
      parte = [0, 1, 2].map(i => (i === forte ? 0.5 : 0.25));
    for (let l = 0; l < 3; l++) {
      const q = Math.max(1, Math.round(total * parte[l] * (l === 0 ? 1.35 : l === 1 ? 0.62 : 1.05)));
      for (let i = 0; i < q; i++) {
        const F = POR_LADO[l],
          nivel = Math.min(2, Math.floor(this.R() * (1 + n / 4.2))),
          tipo = n > 1 && this.R() < 0.14 ? 'arquirato' : F[nivel];
        this.fila.push({ t: this.t + 600 + (i / q) * 34e3 + this.R() * 1800, tipo, l });
      }
    }
    if (clima === 'tunel')
      for (let i = 0; i < Math.round(2 + n * 0.45 * this.peso); i++)
        this.fila.push({ t: this.t + 14e3 + i * 900, tipo: i % 3 ? 'lagarto' : 'zumbi', l: 3 });
    if (MU_CHEFE[n]) this.fila.push({ t: this.t + 6000, tipo: MU_CHEFE[n], l: forte, chefe: 1 });
    this.fila.sort((a, b) => a.t - b.t);
    this.ev.push(['onda', n]);
  }
  nasceEm(q) {
    const [hp, dano, alc, cd, vel, muro, mat] = BICHO[q.tipo],
      f = 1 + (this.onda - 1) * 0.085,
      id = this.nm++,
      m = {
        id,
        tipo: q.tipo,
        l: q.l,
        chefe: q.chefe || 0,
        dano: dano * (1 + (this.onda - 1) * 0.05),
        alc,
        cadencia: cd,
        vel,
        muro: muro * (1 + (this.onda - 1) * 0.06) * (0.75 + 0.25 * this.peso),
        mat,
        cd: 0,
        dir: 0,
        anda: 0,
        sobe: 0,
        troca: 0,
      };
    m.hp = m.mhp = hp * f * (q.chefe ? 0.55 + 0.45 * this.peso : 1);
    if (q.l === 3) {
      const x = this.tunelX || (this.tunelX = this.R() < 0.5 ? 9 : 34);
      [m.x, m.y] = this.livre(x + this.R() * 2 - 1, 28.5 + this.R(), m);
      m.dentro = 1;
    } else {
      const L = LADOS[q.l];
      [m.x, m.y] = this.livre(L.x + (this.R() - 0.5) * (L.x1 - L.x0 - 3), 2 + this.R(), m);
      m.px = L.x + (this.R() - 0.5) * (L.x1 - L.x0 - 2.4);
    }
    this.M.set(id, m);
    this.ev.push(['nasce', id, q.tipo]);
  }

  /* ---------- o que as pessoas fazem ---------- */
  perto_(p, q, d) {
    return Math.hypot(p.x - q.x, p.y - q.y) <= d;
  }
  /* de onde a pessoa está, o que ela pode fazer */
  lugar(p) {
    return muLugar(p.x, p.y);
  }
  nivel(q, p) {
    return q === 'reforco'
      ? this.reforco
      : q === 'armas'
        ? this.armas
        : q === 'balista'
          ? this.bal[p.x < 22 ? 0 : 1]
          : 0;
  }
  /* devolve '' quando deu certo, ou o motivo */
  faz(p, q) {
    const F = Object.hasOwn(MU_FAZ, q) ? MU_FAZ[q] : null;
    if (!F || !p.vivo || this.fim || this.t < this.t0) return 'nao';
    if (this.t - (p.fezT || 0) < 350) return 'nao';
    if (this.lugar(p) !== F.onde) return 'longe';
    const l = ladoDe(p.x),
      nv = this.nivel(q, p),
      c = muPreco(q, nv),
      w = this.w[l];
    if (F.max && nv >= F.max) return 'max';
    if (q === 'conserta') {
      if (w.hp >= w.mhp) return 'cheio';
      /* trecho no chão: só ergue sem monstro em cima */
      if (this.caiu[l] && [...this.M.values()].some(m => ladoDe(m.x) === l && m.y > 13 && m.y < 19)) return 'monstro';
    }
    if (F.leva && p.leva) return 'mao';
    if (q === 'arma' && (!p.leva || this.arm.has(l + ':' + p.leva))) return p.leva ? 'ja' : 'nao';
    if (q === 'lenha' && this.chama >= 100) return 'cheio';
    if (this.mat < c) return 'falta';
    this.mat -= c;
    p.gastou += c;
    p.fezT = this.t;
    p.feito++;
    p.mudou = this.t;
    if (q === 'conserta') {
      w.hp = Math.min(w.mhp, w.hp + w.mhp * (this.caiu[l] ? 0.25 : 0.16));
      if (this.caiu[l]) {
        this.caiu[l] = 0;
        this.desatola(l);
      }
      p.consertou++;
      this.ev.push(['conserta', p.id, l]);
    } else if (F.leva) {
      p.leva = q;
      this.ev.push(['pegou', p.id, q]);
    } else if (q === 'arma') {
      this.arm.set(l + ':' + p.leva, { n: p.leva === 'espinho' ? 34 : 1, ate: 0 });
      this.ev.push(['armou', p.id, l, p.leva]);
      p.leva = '';
    } else if (q === 'reforco') {
      this.reforco++;
      this.w.forEach((z, i) => {
        const mais = MU.vida[i] * 0.22;
        z.mhp += mais;
        if (!this.caiu[i]) z.hp += mais;
      });
      this.ev.push(['melhora', p.id, q, this.reforco]);
    } else if (q === 'armas') {
      this.armas++;
      this.ev.push(['melhora', p.id, q, this.armas]);
    } else if (q === 'balista') {
      const i = p.x < 22 ? 0 : 1;
      this.bal[i]++;
      this.ev.push(['melhora', p.id, q, this.bal[i], i]);
    } else if (q === 'lenha') {
      this.chama = Math.min(100, this.chama + 14);
      this.ev.push(['lenha', p.id]);
    }
    return '';
  }
  /* a muralha voltou: quem estava no meio dela vai para o lado mais perto */
  desatola(l) {
    for (const a of [...this.P.values(), ...this.M.values()]) {
      if (a.y < MR.MURO - 0.3 || a.y > MR.PATIO + 0.3 || ladoDe(a.x) !== l) continue;
      if (a.tipo) [a.x, a.y] = this.livre(a.x, MR.MURO - 0.8, a);
      else if (a.y > MR.PATIO - 1.4) [a.x, a.y] = this.livre(a.x, MR.PATIO + 0.6, { y: 19 });
    }
  }
  comando(id, c) {
    const p = this.P.get(id);
    if (!p) return '';
    if (c.f) return this.faz(p, String(c.f));
    if (c.r) {
      if (this.fase === 'prepara' && !p.bot) this.pronto.add(id);
      p.mudou = this.t;
      return '';
    }
    super.comando(id, c);
    return '';
  }

  feri(q, v, de) {
    if (q.troca) return;
    q.hp -= v;
    if (q.hp > 0) return;
    this.M.delete(q.id);
    if (de) de.abates++;
    this.mat = Math.min(200, this.mat + q.mat);
    this.ev.push(['morreu', q.id]);
  }
  fereGente(h, v, m) {
    if (!h.vivo) return;
    const emCima = h.y >= MR.MURO - 0.4 && h.y < MR.PATIO;
    h.hp -= v * (h.bot ? 0.6 : 1) * (h.alc <= 2 ? (h.cls === 'guardiao' ? 0.42 : 0.5) : 0.8) * (emCima ? 0.6 : 1);
    if (h.hp > 0) return;
    h.hp = 0;
    h.vivo = 0;
    h.cai = this.t;
    h.ergue = 0;
    h.leva = '';
    this.ev.push(['caiu', h.id]);
  }

  /* ---------- um passo ---------- */
  passo(t) {
    if (this.fim || t < this.t0) {
      this.t = Math.max(this.t0, t);
      return;
    }
    const dt = Math.min(0.25, (t - this.t) / 1000);
    this.t = t;
    const G = [...this.P.values()],
      gente = G.filter(p => !p.bot);

    if (this.fase === 'prepara') {
      if (gente.length && gente.every(p => this.pronto.has(p.id))) this.ate = Math.min(this.ate, t + 1500);
      if (t >= this.ate) this.comeca();
    } else {
      while (this.fila.length && t >= this.fila[0].t && this.M.size < 34) this.nasceEm(this.fila.shift());
      const chefe = [...this.M.values()].some(m => m.chefe);
      if (!this.fila.length && (!this.M.size || (t - this.ini > MU.ondaMax && !chefe))) {
        this.vencidas = this.onda;
        this.tunelX = 0;
        this.clima = '';
        this.mat = Math.min(200, this.mat + 6 + this.P.size * 2);
        this.ev.push(['venceu', this.onda]);
        if (this.vencidas >= MU.ondas) return this.acaba(1);
        this.prepara(MU.prepara);
      }
    }

    for (const p of G) this.passoGente(p, t, dt);
    this.passoBalistas(t);
    this.passoArmas(t, dt);
    for (const m of [...this.M.values()]) this.passoBicho(m, t, dt);
    this.afasta(dt);

    if (this.chama <= 0) {
      this.chama = 0;
      this.acaba(0);
    } else if (!gente.length && !this.sozinhos) this.acaba(0);
  }

  passoGente(p, t, dt) {
    if (!p.vivo) {
      /* um amigo do lado levanta rápido; sozinho, acorda na enfermaria */
      const amigo = [...this.P.values()].some(q => q !== p && q.vivo && this.perto_(p, q, 1.5));
      p.ergue = amigo ? p.ergue + dt * 1000 : 0;
      if (p.ergue < MU.levanta && t - p.cai < MU.caido) return;
      if (p.ergue < MU.levanta) [p.x, p.y] = this.livre(MR.enfermaria.x, MR.enfermaria.y + 0.6);
      p.vivo = 1;
      p.hp = p.mhp * 0.55;
      p.mudou = t;
      this.ev.push(['levanta', p.id]);
      return;
    }
    if (this.perto_(p, MR.enfermaria, 3)) p.hp = Math.min(p.mhp, p.hp + p.mhp * 0.07 * dt);
    if (p.bot) this.pensaBot(p, t, dt);
    else if (p.dx || p.dy) {
      const v = MR.vel * (noPantano(p.x, p.y) ? 0.65 : 1);
      this.anda(p, p.x + p.dx * v * dt, p.y + p.dy * v * dt);
      p.dir = Math.abs(p.dx) > Math.abs(p.dy) ? (p.dx < 0 ? 2 : 3) : p.dy < 0 ? 1 : 0;
      p.andou = 1;
    } else p.andou = 0;
    if (!p.at || t < p.cd || this.parado(p)) return;
    const ferido =
      p.cura && [...this.P.values()].find(z => z !== p && z.vivo && z.hp < z.mhp * 0.8 && this.perto_(z, p, 6));
    if (ferido && !(p.vez = !p.vez)) {
      p.cd = t + p.cadencia * 1.4;
      ferido.hp = Math.min(ferido.mhp, ferido.hp + p.cura * 2);
      p.feito++;
      this.ev.push(['cura', ferido.id]);
      return;
    }
    const alto = p.y >= MR.MURO - 0.4 && p.y < MR.PATIO,
      alc = p.alc + 0.35 + (alto ? (p.alc > 2 ? 1.4 : 0.5) : 0),
      q = this.perto(
        p,
        [...this.M.values()].filter(m => !m.troca),
        alc,
      );
    if (!q) return;
    p.cd = t + p.cadencia;
    this.vira(p, q);
    this.ev.push(['golpe', p.id, q.id, p.alc > 2 ? 1 : 0]);
    p.feito++;
    this.feri(q, p.dano * (p.alc > 2 ? 1.75 : 1) * (1 + this.armas * 0.12), p);
    if (p.alc <= 2) p.hp = Math.min(p.mhp, p.hp + p.mhp * 0.022);
  }

  /* os ajudantes: cada um cuida de um lado, conserta no intervalo e corre para quem entrou */
  pensaBot(p, t, dt) {
    p.at = 1;
    if (p.hp < p.mhp * 0.35) this.bebe(p);
    if (p.posto == null || this.fase !== p.fv) {
      p.fv = this.fase;
      const humanos = [0, 1, 2].map(
          l => [...this.P.values()].filter(q => !q.bot && q.vivo && ladoDe(q.x) === l).length,
        ),
        outros = [...this.P.values()].filter(q => q.bot && q !== p && q.posto != null).map(q => q.posto);
      p.posto = [0, 1, 2].sort(
        (a, b) =>
          humanos[a] +
          outros.filter(o => o === a).length * 1.5 -
          (a === this.prox.forte ? 0.4 : 0) -
          (humanos[b] + outros.filter(o => o === b).length * 1.5 - (b === this.prox.forte ? 0.4 : 0)),
      )[0];
    }
    const L = LADOS[p.posto],
      w = this.w[p.posto],
      dentro = this.perto(
        p,
        [...this.M.values()].filter(m => m.y > MR.PATIO - 0.5),
        26,
      );
    let tx = L.x,
      ty = 16;
    if (dentro) {
      tx = dentro.x;
      ty = dentro.y;
    } else {
      const m = this.perto(
        { x: L.x, y: 13 },
        [...this.M.values()].filter(z => z.l === p.posto),
        9,
      );
      if (m) tx = Math.max(L.x0 + 1, Math.min(L.x1 - 1, m.x));
    }
    if (w.hp < w.mhp * (this.fase === 'prepara' ? 0.85 : 0.4) && t - (p.fezT || 0) > 1600 && this.mat >= 8) {
      if (this.lugar(p) === 'muro' && ladoDe(p.x) === p.posto) this.faz(p, 'conserta');
    }
    const chega = dentro ? p.alc * 0.9 : 0.5;
    if (Math.hypot(tx - p.x, ty - p.y) <= chega) {
      p.andou = 0;
      return;
    }
    /* entre o pátio e a muralha, passa pela escada do lado dele */
    const alto = p.y < MR.PATIO - 0.4,
      quer = ty < MR.PATIO - 0.4;
    let x = tx,
      y = ty;
    if (alto !== quer && !this.caiu[ladoDe(p.x)]) {
      const e = [7.5, 22, 36.5][ladoDe(p.x)];
      if (Math.abs(p.x - e) > 0.35) {
        x = e;
        y = alto ? 16 : 18.7;
      } else {
        x = e;
        y = alto ? 19 : 16;
      }
    }
    this.vaiAte(p, x, y, 3.7, dt);
    p.andou = 1;
  }

  passoBalistas(t) {
    for (let i = 0; i < 2; i++) {
      if (!this.bal[i] || t < this.balT[i]) continue;
      const B = BALISTAS[i],
        q = [...this.M.values()]
          .filter(m => !m.troca && Math.hypot(m.x - B.x, m.y - B.y) < 13)
          .sort((a, b) => b.hp - a.hp)[0];
      if (!q) continue;
      this.balT[i] = t + 2300 - this.bal[i] * 200;
      this.ev.push(['balista', i, q.id]);
      this.feri(q, 75 + this.bal[i] * 45, null);
    }
  }

  passoArmas(t, dt) {
    for (const [k, a] of this.arm) {
      const l = +k[0],
        tipo = k.slice(2);
      if (tipo === 'espinho') {
        for (const m of [...this.M.values()]) {
          if (m.l !== l || m.y < 10.4 || m.y > 12.2 || t < (m.esp || 0)) continue;
          m.esp = t + 450;
          this.feri(m, 26 + this.onda * 4, null);
          if (--a.n <= 0) {
            this.arm.delete(k);
            this.ev.push(['acabou', l, tipo]);
            break;
          }
        }
      } else if (tipo === 'oleo') {
        const D = [...this.M.values()].filter(m => m.l === l && m.y > 12.3 && m.y < 15 && !m.troca);
        if (!a.ate) {
          if (this.clima === 'chuva' || (D.length < 3 && !D.some(m => m.chefe))) continue;
          a.ate = t + 8000;
          this.ev.push(['fogo', l]);
        }
        for (const m of D) this.feri(m, (45 + this.onda * 7) * dt, null);
        if (t >= a.ate) this.arm.delete(k);
      }
    }
  }

  /* vai reto se der; com pedra no caminho, dá a volta */
  segue(m, q, x, y, v, dt) {
    const d = Math.hypot(x - m.x, y - m.y) || 1,
      a = m.x + ((x - m.x) / d) * 0.9,
      b = m.y + ((y - m.y) / d) * 0.9;
    this.quem = m;
    const passa = this.cabe(a, b) && this.cabe((m.x + a) / 2, (m.y + b) / 2);
    this.quem = null;
    const p = passa && !m.volta ? null : mrPasso(q, m.x, m.y);
    m.volta = passa ? Math.max(0, (m.volta || 0) - dt) : 0.5;
    if (p) this.vaiAte(m, p[0], p[1], v, dt);
    else this.vaiAte(m, x, y, v, dt);
  }
  passoBicho(m, t, dt) {
    if (!this.M.has(m.id)) return;
    const gelo = this.arm.has(m.l + ':gelo') && m.y > 6.5 && m.y < 12,
      v = m.vel * (noPantano(m.x, m.y) ? 0.72 : 1) * (gelo ? 0.45 : 1);
    /* o chefe final troca de lado duas vezes */
    if (m.tipo === 'dragao' && !m.troca && m.hp < m.mhp * (m.trocou ? 0.33 : 0.66) && (m.trocou || 0) < 2) {
      m.trocou = (m.trocou || 0) + 1;
      m.troca = 1;
      m.l = (m.l + 1 + ((this.R() * 2) | 0)) % 3;
      m.px = LADOS[m.l].x;
      this.ev.push(['troca', m.id, m.l]);
    }
    m.anda = 0;
    if (m.troca) {
      /* volta para a mata, atravessa e desce pelo outro lado. Voando, nada fica no caminho */
      const alvo = m.troca === 1 ? [m.x, 3] : [m.px, 3],
        dx = alvo[0] - m.x,
        dy = alvo[1] - m.y,
        d = Math.hypot(dx, dy);
      m.anda = 1;
      if (d < 0.4) m.troca = m.troca === 1 ? 2 : 0;
      else {
        m.x += (dx / d) * Math.min(d, 5.5 * dt);
        m.y += (dy / d) * Math.min(d, 5.5 * dt);
        this.vira(m, { x: m.x + dx, y: m.y + dy });
      }
      return;
    }
    if (m.y > MR.PATIO - 0.3) m.dentro = 1;
    const vivos = [...this.P.values()].filter(p => p.vivo),
      /* quem está em cima da muralha só é alcançado por tiro */
      ao = vivos.filter(p => m.alc > 2 || m.dentro || p.y < MR.MURO - 0.35 || this.caiu[ladoDe(p.x)] || p.y > MR.PATIO),
      h = this.perto(m, ao, m.alc > 2 ? m.alc : m.dentro ? 2.6 : 3);
    if (h && !(m.chefe && this.R() < 0.4)) {
      const d = Math.hypot(h.x - m.x, h.y - m.y);
      if (d <= m.alc) {
        this.vira(m, h);
        if (m.alc > 4) m.para = m.para || t + 11e3;
        if (t >= m.cd) {
          m.cd = t + m.cadencia;
          this.ev.push(['bate', m.id, h.id, m.alc > 2 ? 1 : 0]);
          this.fereGente(h, m.dano, m);
        }
        if (m.alc < 4 || m.dentro || t < m.para) return;
      }
      if (m.alc <= 2 && (m.dentro || h.y < MR.MURO - 0.35)) {
        m.anda = 1;
        return this.vaiAte(m, h.x, h.y, v, dt);
      }
    }
    if (!m.dentro) {
      const l = m.l,
        /* o arqueiro atira de longe por um tempo; depois encosta */
        longe = m.alc > 4 && t < (m.para || Infinity),
        pe = MR.MURO - (longe ? 3.2 : m.tipo === 'dragao' ? 1.2 : 0.55);
      if (this.caiu[l]) {
        m.anda = 1;
        return this.vaiAte(m, Math.max(LADOS[l].x0 + 1, Math.min(LADOS[l].x1 - 1, m.px)), 19.4, v, dt);
      }
      if (m.y < pe - 0.12) {
        m.anda = 1;
        return this.segue(m, l, m.px, pe, v, dt);
      }
      if (longe) m.para = m.para || t + 11e3;
      /* os rápidos do leste escalam em vez de bater */
      if (l === 2 && m.alc <= 2 && !m.chefe) {
        m.sobe = m.sobe || t + (m.tipo === 'morcego' ? 1300 : 3400);
        m.dir = 0;
        m.anda = 1;
        if (t >= m.sobe) {
          m.dentro = 1;
          m.sobe = 0;
          [m.x, m.y] = this.livre(m.x, MR.PATIO + 0.7, m);
          this.ev.push(['pulou', m.id]);
        }
        return;
      }
      m.dir = 0;
      if (t < m.cd) return;
      m.cd = t + m.cadencia;
      this.ev.push(['muro', m.id, l]);
      const w = this.w[l];
      w.hp -= m.muro;
      /* golpe pesado balança quem está em cima */
      if (m.muro > 45)
        for (const p of vivos)
          if (p.y >= MR.MURO - 0.4 && p.y < MR.PATIO && Math.abs(p.x - m.x) < (m.chefe ? 4 : 2.2))
            this.fereGente(p, m.dano * 0.6, m);
      if (w.hp <= 0) {
        w.hp = 0;
        this.caiu[l] = 1;
        this.ev.push(['ruiu', l]);
      }
      return;
    }
    /* dentro do pátio: direto na Chama */
    const d = Math.hypot(MR.chama.x - m.x, MR.chama.y - m.y);
    if (d > 1.9) {
      m.anda = 1;
      return this.segue(m, 3, MR.chama.x, MR.chama.y - 1.2, v, dt);
    }
    this.vira(m, MR.chama);
    if (t < m.cd) return;
    m.cd = t + m.cadencia;
    this.chama -= m.muro * 0.07;
    this.ev.push(['chama', m.id]);
  }

  afasta(dt) {
    const L = [...this.P.values()]
      .filter(p => p.vivo && p.bot)
      .concat([...this.M.values()].filter(m => !m.troca && !m.sobe));
    for (let i = 0; i < L.length; i++)
      for (let j = i + 1; j < L.length; j++) {
        const a = L[i],
          b = L[j],
          dx = b.x - a.x,
          dy = b.y - a.y;
        if (dx > 0.8 || dx < -0.8 || dy > 0.8 || dy < -0.8) continue;
        const d = Math.hypot(dx, dy);
        if (d >= 0.8) continue;
        const f = (0.8 - d) * 2.4 * dt,
          ux = d > 0.01 ? dx / d : i % 2 ? 1 : -1,
          uy = d > 0.01 ? dy / d : 0.4;
        for (const [q, s] of [
          [a, -f],
          [b, f],
        ]) {
          this.quem = q;
          if (this.cabe(q.x + ux * s, q.y)) q.x += ux * s;
          if (this.cabe(q.x, q.y + uy * s)) q.y += uy * s;
        }
        this.quem = null;
      }
  }

  acaba(venceu) {
    this.fim = {
      venceu,
      onda: this.vencidas,
      chama: Math.round(this.chama),
      tempo: Math.round(this.t - this.t0),
      L: [...this.P.values()].map(p => ({
        id: p.id,
        nome: p.nome,
        bot: p.bot,
        abates: p.abates,
        consertou: p.consertou,
        gastou: p.gastou,
        valeu: !p.bot && p.mexeu && p.feito >= 15 && !this.parado(p) ? 1 : 0,
      })),
    };
  }

  /* para quem entra ou volta no meio */
  situacao() {
    return { M: [...this.M.values()].map(m => [m.id, m.tipo]), n: this.fase === 'prepara' ? this.prox.n : this.onda };
  }
  /* quem saiu vira ajudante, com menos força, e não recebe prêmio */
  abandona(id) {
    const p = this.P.get(id);
    if (!p || p.bot) return;
    p.bot = 1;
    p.dano *= 0.7;
    p.leva = '';
    this.humanos--;
    this.pronto.delete(id);
  }
  foto() {
    const r = v => Math.round(v * 100) / 100,
      ms = Math.max(0, this.fase === 'prepara' ? this.ate - this.t : 0);
    return {
      p: [...this.P.values()].map(p => [
        p.id,
        r(p.x),
        r(p.y),
        Math.ceil(p.hp),
        p.pot,
        p.dir,
        p.andou ? 1 : 0,
        p.vivo,
        p.leva ? { espinho: 1, gelo: 2, oleo: 3 }[p.leva] : 0,
        this.pronto.has(p.id) ? 1 : 0,
      ]),
      m: [...this.M.values()].map(m => [m.id, m.tipo, r(m.x), r(m.y), r(m.hp / m.mhp), m.dir, m.anda, m.sobe ? 1 : 0]),
      w: this.w.map((w, i) => (this.caiu[i] ? 0 : Math.max(1, Math.ceil((100 * w.hp) / w.mhp)))),
      c: Math.ceil(this.chama),
      mt: Math.floor(this.mat),
      f: this.fase === 'prepara' ? 0 : 1,
      s: Math.ceil(ms / 1000),
      n: this.fase === 'prepara' ? this.prox.n : this.onda,
      x: [this.prox.forte, this.fase === 'prepara' ? this.prox.clima : this.clima || ''],
      a: [...this.arm].map(([k, a]) => [+k[0], k.slice(2), a.ate ? 1 : 0, a.n]),
      b: this.bal,
      u: [this.reforco, this.armas],
      r: this.fila.length,
      e: this.ev.splice(0),
    };
  }
}
export const muPapel = coPapel;
