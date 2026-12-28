/* =====================================================================
   O LABIRINTO VIVO (v152) — as regras. Quem roda é o servidor: paredes,
   feras, golpes, selos e tempo são decididos lá. O jogo manda para onde quer
   andar e que botão apertou, e recebe só o que o grupo já conhece.
   Medidas em quadros. Tempo em milissegundos.
   ===================================================================== */
import { Sobrevivencia } from './sobrevivencia-motor.js';
import {
  AGUAS,
  CENTRO,
  ENTRADA,
  ESPINHOS,
  ESTATUAS,
  FOGOS,
  LADOS,
  LB,
  SALAS_LB,
  SELOS_LB,
  abertoSempre,
  areaDe,
  casaDe,
  espinho,
  meioCasa,
  pino,
  salaDaCasa,
  vao,
} from './labirinto-mapa.js';

export const LV = {
  max: 5,
  vida: 100,
  vel: 4.3,
  espera: 4000, // tempo para ler o objetivo
  dia: 120e3,
  aviso: 10e3,
  noite: 60e3,
  limite: 12 * 60e3,
  abre: 40e3,
  saida: 25e3, // depois que o primeiro sai
  chances: 1, // recomeços do grupo todo
  vista: 8.5,
  vistaRaizes: 6,
  vistaNoite: 5.6,
  fogo: 3.1, // raio seguro da fogueira
  selosDia: 6,
  selosVence: 5,
  selosPerde: 2,
};
/* vida, dano, espera entre golpes, velocidade, alcance, preparo do golpe, faro */
export const FERAS = {
  bicho: { hp: 30, dano: 8, cd: 1300, vel: 2.5, alc: 1.1, prep: 280, faro: 5 },
  sombra: { hp: 22, dano: 9, cd: 1300, vel: 3.1, alc: 1.1, prep: 260, faro: 12 },
  fera: { hp: 130, dano: 26, cd: 1500, vel: 3.75, alc: 1.45, prep: 460, faro: 99 },
  guarda: { hp: 210, dano: 24, cd: 1900, vel: 2.7, alc: 2.2, prep: 750, faro: 7 },
};
const GOLPE = { dano: 12, alc: 1.75, cd: 440 },
  ERGUE = 2600,
  CIRCULO = 14e3,
  ORDEM = 5,
  N = LB.CX * LB.CY,
  dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export class Labirinto extends Sobrevivencia {
  constructor(semente) {
    super(semente);
    this.M = new Map();
    this.nm = 1;
    this.av = [];
    this.t = 0;
    this.fase = 'espera';
    this.vistas = new Set(); // casas que o grupo já viu
    this.novas = [];
    this.quebradas = new Set(); // tábuas que já cederam
    this.fogos = [1, 1, 1, 1];
    this.abrigou = [0, 0, 0, 0];
    this.S = SELOS_LB.map((s, i) => ({ i, st: 0, x: s.x, y: s.y, com: 0 })); // st: 0 guardado, 1 no chão, 2 levado, 3 no centro
    this.seq = Array.from({ length: ORDEM }, () => 0);
    for (let i = 0; i < ORDEM; i++)
      do this.seq[i] = (this.R() * 4) | 0;
      while (i && this.seq[i] === this.seq[i - 1]);
    this.pos = 0; // quantas estátuas certas em seguida
    this.circ = 0;
  }
  mapa() {
    this.par = new Uint8Array(LB.W * LB.H);
    this.liga = new Uint8Array(N);
    this.bloq = this.par;
  }
  solido(x, y) {
    return x < 0 || y < 0 || x >= LB.W || y >= LB.H || this.par[(x | 0) + (y | 0) * LB.W] === 1;
  }
  tapa(x, y) {
    return this.solido(x, y);
  }
  livre(x, y) {
    for (let d = 0; d < 3; d += 0.25)
      for (let a = 0; a < 6.28; a += 0.7) {
        const X = x + Math.cos(a) * d,
          Y = y + Math.sin(a) * d;
        if (this.cabe(X, Y)) return [X, Y];
      }
    const m = meioCasa(casaDe(x, y));
    return [m.x, m.y];
  }

  /* ---------- as paredes ----------
     Sorteia um caminho que passa por todas as casas (então nada fica preso) e abre mais alguns vãos, para dar voltas.
     abre = vãos que têm de continuar abertos, porque tem gente neles */
  gera(abre = []) {
    const L = new Uint8Array(N),
      viu = new Uint8Array(N),
      pilha = [(this.R() * N) | 0],
      une = (i, lado, dx, dy) => {
        L[i] |= lado;
        L[i + dx + dy * LB.CX] |= { 1: 4, 2: 8, 4: 1, 8: 2 }[lado];
      };
    viu[pilha[0]] = 1;
    while (pilha.length) {
      const i = pilha[pilha.length - 1],
        x = i % LB.CX,
        y = (i / LB.CX) | 0,
        V = LADOS.filter(([, dx, dy]) => {
          const a = x + dx,
            b = y + dy;
          return a >= 0 && b >= 0 && a < LB.CX && b < LB.CY && !viu[a + b * LB.CX];
        });
      if (!V.length) {
        pilha.pop();
        continue;
      }
      const [lado, dx, dy] = V[(this.R() * V.length) | 0];
      une(i, lado, dx, dy);
      viu[i + dx + dy * LB.CX] = 1;
      pilha.push(i + dx + dy * LB.CX);
    }
    for (let i = 0; i < N; i++)
      for (const [lado, dx, dy] of LADOS.slice(0, 2)) {
        const x = i % LB.CX,
          y = (i / LB.CX) | 0;
        if (x + dx >= LB.CX || y + dy >= LB.CY || L[i] & lado) continue;
        const a = salaDaCasa(x, y);
        if ((a && a === salaDaCasa(x + dx, y + dy)) || this.R() < 0.13) une(i, lado, dx, dy);
      }
    /* o coração sempre tem as quatro entradas */
    const [cx, cy, w, h] = SALAS_LB.centro;
    une(cx + 1 + cy * LB.CX, 8, 0, -1);
    une(cx + 1 + (cy + h - 1) * LB.CX, 2, 0, 1);
    une(cx + (cy + 1) * LB.CX, 4, -1, 0);
    une(cx + w - 1 + (cy + 1) * LB.CX, 1, 1, 0);
    for (const [i, lado] of abre) {
      const q = LADOS.find(z => z[0] === lado),
        x = (i % LB.CX) + q[1],
        y = ((i / LB.CX) | 0) + q[2];
      if (x >= 0 && y >= 0 && x < LB.CX && y < LB.CY) une(i, ...q);
    }
    this.liga = L;
    this.par.fill(0);
    for (let y = 0; y < LB.H; y++) for (let x = 0; x < LB.W; x++) if (pino(x, y)) this.par[x + y * LB.W] = 1;
    for (let i = 0; i < N; i++)
      for (const [lado] of LADOS)
        if (!(L[i] & lado)) for (const [x, y] of vao(i, lado)) if (!abertoSempre(x, y)) this.par[x + y * LB.W] = 1;
  }
  /* anoiteceu: outro labirinto. Nenhuma parede sobe em cima de alguém, nem de um selo caído */
  muda() {
    const abre = [],
      tem = [...this.P.values(), ...this.S.filter(s => s.st === 1)];
    for (const p of tem) {
      const x = p.x | 0,
        y = p.y | 0;
      if (x % 3 && y % 3) continue; // dentro de uma casa
      const i = casaDe(p.x, p.y);
      if (x % 3 === 0 && y % 3) abre.push([i, 4]);
      else if (y % 3 === 0 && x % 3) abre.push([i, 8]);
    }
    this.gera(abre);
    this.vistas.clear();
    this.novas.length = 0;
    this.quebradas.clear();
    for (const p of [...this.P.values(), ...this.M.values()])
      if (!this.cabe(p.x, p.y)) [p.x, p.y] = this.livre(p.x, p.y);
    this.avisa({ k: 'muda' });
  }

  /* ---------- gente ---------- */
  entra(id, nome, cls) {
    this.P.set(id, {
      id,
      nome,
      cls,
      x: 0,
      y: 0,
      dx: 0,
      dy: 0,
      dir: 1,
      hp: LV.vida,
      vivo: 1,
      bate: 0,
      dor: 0,
      lento: 0,
      ergue: null,
      saiu: 0,
      fora: 0, // passou pelo portal
      quedas: 0,
      feito: 0,
      dano: 0,
      andado: 0,
    });
  }
  gente() {
    return [...this.P.values()].filter(p => !p.saiu);
  }
  vivos() {
    return this.gente().filter(p => p.vivo && !p.fora);
  }
  avisa(o, para = 0) {
    this.av.push([para, o]);
  }
  inicia(t) {
    this.t = t;
    this.t0 = t + LV.espera;
    this.gera();
    const L = this.gente();
    this.n0 = L.length;
    this.chances = LV.chances;
    L.forEach((p, i) => ([p.x, p.y] = this.livre(ENTRADA.x + (i - (L.length - 1) / 2) * 1.2, ENTRADA.y)));
    this.nasce('guarda', SELOS_LB[0].x, SELOS_LB[0].y);
    for (let i = 0; i < 9; i++) this.solta('bicho', 7);
    for (let i = 0; i < 5; i++) this.solta('fogo', 9, 'raizes');
    this.vira = this.t0 + LV.dia;
  }
  nasce(tipo, x, y) {
    if (this.M.size > 40) return null;
    const q = FERAS[tipo] || { hp: 1 },
      hp = tipo === 'guarda' ? q.hp + 130 * (this.n0 - 1) : q.hp,
      [a, b] = this.livre(x, y),
      m = { id: this.nm++, tipo, x: a, y: b, ox: a, oy: b, hp, mhp: hp, cd: this.t + 700, prep: 0, dir: 1, dor: 0 };
    this.M.set(m.id, m);
    return m;
  }
  /* põe um bicho numa casa qualquer, longe de todos e das fogueiras acesas */
  solta(tipo, longe, area) {
    for (let k = 0; k < 40; k++) {
      const i = (this.R() * N) | 0,
        q = meioCasa(i),
        s = salaDaCasa(i % LB.CX, (i / LB.CX) | 0);
      if (s || (area && areaDe(q.x, q.y) !== area)) continue;
      if (this.gente().some(p => dist(p, q) < longe)) continue;
      return this.nasce(tipo, q.x, q.y);
    }
    return null;
  }

  /* ---------- botões ---------- */
  /* t = agora: o que a pessoa andou até este comando é contado antes de mudar de direção (sem isso, cada curva saía até um
     décimo de segundo torta) */
  comando(id, c, t) {
    const p = this.P.get(id);
    if (!p || p.saiu || p.fora || this.fim) return;
    const n = v => (Number.isFinite(+v) ? Math.max(-1, Math.min(1, +v)) : 0);
    if (c.k === 'in') {
      let x = n(c.x),
        y = n(c.y);
      const h = Math.hypot(x, y);
      if (h > 1) {
        x /= h;
        y /= h;
      }
      if (t && p.vivo && this.fase !== 'espera' && !this.fim) this.anda1(p, t);
      p.dx = x;
      p.dy = y;
      return;
    }
    if (this.fase === 'espera' || !p.vivo) return;
    if (c.k === 'usa') this.usa(p);
    else if (c.k === 'bate') this.golpe(p);
  }
  /* o que o botão Usar faz agora */
  oque(p) {
    if (!p.vivo) return null;
    const c = this.gente().find(q => !q.vivo && !q.fora && dist(p, q) < 1.7 && this.ve(p, q));
    if (c) return p.ergue ? null : ['ergue', c];
    if (this.S[1].st === 0 && dist(p, SELOS_LB[1]) < 5) {
      if (dist(p, SELOS_LB[1]) < 1.35) return ['le'];
      for (let i = 0; i < 4; i++) if (dist(p, ESTATUAS[i]) < 1.35) return ['estatua', i];
    }
    return null;
  }
  usa(p) {
    const o = this.oque(p);
    if (!o) return;
    const [k, q] = o;
    if (k === 'ergue') p.ergue = { id: q.id, t: this.t };
    else if (k === 'le') {
      if (this.t < (p.le || 0)) return;
      p.le = this.t + 3500;
      this.pos = 0;
      for (const z of this.gente()) if (dist(z, SELOS_LB[1]) < 5) this.avisa({ k: 'ordem', s: this.seq }, z.id);
    } else if (k === 'estatua') {
      if (this.t < (this.toca || 0)) return;
      this.toca = this.t + 350;
      const certo = this.seq[this.pos] === q;
      this.ev.push(['toca', q, certo ? 1 : 0, ESTATUAS[q].x, ESTATUAS[q].y]);
      if (!certo) {
        this.pos = 0;
        this.toca = this.t + 2500;
        this.avisa({ k: 'errou' });
        for (let i = 0; i < 2; i++) this.nasce('sombra', SELOS_LB[1].x + (i ? 1.5 : -1.5), SELOS_LB[1].y);
      } else if (++this.pos >= ORDEM) this.solta1(1, p);
    }
  }
  /* o selo i sai da proteção */
  solta1(i, p) {
    const s = this.S[i];
    if (s.st) return;
    s.st = 1;
    s.x = SELOS_LB[i].x;
    s.y = SELOS_LB[i].y + (i === 1 ? 1.4 : 0);
    if (p) p.feito++;
    /* fôlego para o caminho de volta */
    for (const q of this.vivos()) if (dist(q, SELOS_LB[i]) < 8) q.hp = Math.min(LV.vida, q.hp + 40);
    this.avisa({ k: 'solto', i });
  }
  golpe(p) {
    if (this.t < p.bate) return;
    p.bate = this.t + GOLPE.cd;
    p.ergue = null;
    this.ev.push(['golpe', p.id, 0, p.x, p.y]);
    let m = null,
      d = 99;
    for (const x of this.M.values()) {
      if (x.tipo === 'fogo') continue;
      const k = dist(x, p);
      if (k < (x.tipo === 'guarda' ? GOLPE.alc + 0.5 : GOLPE.alc) && k < d && this.ve(p, x)) {
        m = x;
        d = k;
      }
    }
    if (!m) return;
    p.dir = Math.abs(m.x - p.x) > Math.abs(m.y - p.y) ? (m.x < p.x ? 2 : 3) : m.y < p.y ? 1 : 0;
    m.hp -= GOLPE.dano;
    m.dor = this.t + 250;
    m.alvo = p.id;
    p.dano += GOLPE.dano;
    this.ev.push(['dor', m.id, GOLPE.dano, m.x, m.y]);
    if (m.tipo !== 'guarda' && !(m.dor0 > this.t)) {
      /* empurrão: abre uma brecha para fugir */
      m.dor0 = this.t + 900;
      const x = m.x + ((m.x - p.x) / (d || 1)) * 0.6,
        y = m.y + ((m.y - p.y) / (d || 1)) * 0.6;
      if (this.cabe(x, y)) {
        m.x = x;
        m.y = y;
      }
    }
    if (m.hp <= 0) this.morre(m, p);
  }
  morre(m, p) {
    this.M.delete(m.id);
    this.ev.push(['sumiu', m.id, m.tipo, m.x, m.y]);
    if (m.tipo === 'guarda') this.solta1(0, p);
    else if (p) p.feito += m.tipo === 'fera' ? 1 : 0;
  }
  fere(p, v) {
    if (!p.vivo || p.fora || this.t < p.dor - 200) return;
    p.hp -= v;
    p.dor = this.t + 450;
    p.calmo = this.t + 6000;
    p.ergue = null;
    this.ev.push(['ai', p.id, v, p.x, p.y]);
    if (p.hp > 0) return;
    p.hp = 0;
    p.vivo = 0;
    p.dx = p.dy = 0;
    p.quedas++;
    this.larga(p);
    this.avisa({ k: 'caiu', id: p.id });
    this.confere();
  }
  larga(p) {
    for (const s of this.S)
      if (s.com === p.id) {
        const [x, y] = this.livre(p.x + (this.R() - 0.5), p.y + (this.R() - 0.5));
        Object.assign(s, { st: 1, com: 0, x, y });
      }
  }
  levanta(p, x, y, hp) {
    p.vivo = 1;
    p.hp = hp;
    p.dor = this.t + 1800; // um respiro ao voltar
    if (x != null) [p.x, p.y] = this.livre(x, y);
  }
  /* todos no chão: o grupo tem um recomeço */
  confere() {
    if (this.fim || this.volta || this.vivos().length) return;
    if (this.gente().some(p => p.fora)) return this.acaba(1, 'saiu');
    if (this.chances > 0) {
      this.volta = this.t + 3000;
      this.avisa({ k: 'todos' });
    } else this.acaba(0, 'cairam');
  }
  recomeca() {
    this.volta = 0;
    this.chances--;
    const L = this.gente(),
      m = L[0] || ENTRADA,
      F = FOGOS.filter((f, i) => this.fogos[i]).sort((a, b) => dist(a, m) - dist(b, m)),
      q = F[0] ? { x: F[0].x, y: F[0].y + 1.4 } : ENTRADA;
    L.forEach((p, i) => p.fora || this.levanta(p, q.x + (i - (L.length - 1) / 2) * 0.9, q.y, LV.vida));
    for (const x of [...this.M.values()])
      if (x.tipo !== 'guarda' && x.tipo !== 'fogo' && dist(x, q) < 9) this.M.delete(x.id);
    this.avisa({ k: 'volta' });
  }
  abandona(id) {
    const p = this.P.get(id);
    if (!p || p.saiu) return;
    this.larga(p);
    p.saiu = 1;
    p.vivo = 0;
    if (this.gente().length) this.confere();
    else this.acaba(0, 'saiu');
  }
  acaba(venceu, por) {
    if (this.fim) return;
    const st = this.S.filter(s => s.st === 3).length;
    this.fim = {
      venceu,
      por,
      tempo: Math.max(0, Math.round((this.saiuT || this.t) - this.t0)),
      n: this.n0,
      selos: st,
      L: [...this.P.values()].map(p => ({
        id: p.id,
        nome: p.nome,
        cls: p.cls,
        fora: p.fora,
        saiu: p.saiu,
        feito: p.feito,
        dano: p.dano,
        quedas: p.quedas,
        /* só ganha quem andou de verdade e ficou até o fim; na derrota, também precisa ter ajudado a soltar um selo */
        valeu: !p.saiu && p.andado > 30 && (venceu || this.S.some(s => s.st)) ? 1 : 0,
      })),
    };
  }

  /* ---------- um passo ---------- */
  passo(t) {
    if (this.fim) return;
    const dt = Math.min(0.25, Math.max(0, (t - this.t) / 1000));
    this.t = t;
    if (this.fase === 'espera') {
      if (t < this.t0) return this.olha();
      this.fase = 'dia';
    }
    if (t - this.t0 > LV.limite) return this.acaba(0, 'tempo');
    if (this.volta && t >= this.volta) this.recomeca();
    if (this.fase !== 'final') {
      if (this.fase === 'dia' && !this.tocou && t > this.vira - LV.aviso) {
        this.tocou = 1;
        this.avisa({ k: 'sino' });
      }
      if (t >= this.vira) this.fase === 'dia' ? this.anoitece() : this.amanhece();
    }
    for (const p of this.vivos()) this.anda1(p, t);
    for (const p of this.P.values()) p.tm = t;
    this.desafios(dt);
    this.selos();
    this.feras(dt);
    if (this.fase === 'final') this.portal();
    if (t - (this.olhou || 0) > 250) this.olha();
  }
  anoitece() {
    this.fase = 'noite';
    this.vira = this.t + LV.noite;
    this.abrigou = [0, 0, 0, 0];
    for (const m of [...this.M.values()]) if (m.tipo === 'bicho') this.M.delete(m.id);
    this.muda();
    for (let i = 0; i < 3 + this.n0; i++) this.solta('fera', 9);
    this.avisa({ k: 'noite' });
  }
  amanhece() {
    this.fase = 'dia';
    this.vira = this.t + LV.dia;
    this.tocou = 0;
    for (const m of [...this.M.values()])
      if (m.tipo === 'fera') {
        this.M.delete(m.id);
        this.ev.push(['sumiu', m.id, m.tipo, m.x, m.y]);
      }
    /* a fogueira que abrigou alguém nesta noite se apaga */
    let apagou = 0;
    this.fogos = this.fogos.map((f, i) => (f && this.abrigou[i] ? ((apagou = 1), 0) : f));
    for (let i = 0; i < 6; i++) this.solta('bicho', 8);
    this.avisa({ k: 'dia', apagou });
  }
  anda1(p, t) {
    const dt = Math.min(0.25, Math.max(0, (t - (p.tm ?? t)) / 1000));
    p.tm = Math.max(t, p.tm ?? 0);
    if (dt) this.andaGente(p, dt);
  }
  noFogo(q, r = LV.fogo) {
    return FOGOS.findIndex((f, i) => this.fogos[i] && dist(f, q) < r);
  }
  andaGente(p, dt) {
    const t = this.t,
      casa = casaDe(p.x, p.y),
      agua = AGUAS.includes(casa),
      f = this.noFogo(p);
    if (f >= 0) {
      p.hp = Math.min(LV.vida, p.hp + 7 * dt);
      if (this.fase === 'noite') this.abrigou[f] = 1;
    } else if (t > (p.calmo || 0)) p.hp = Math.min(LV.vida, p.hp + 1.2 * dt);
    /* a tábua aguenta a passagem de um; quem vem depois anda na água */
    const seca = agua && !this.quebradas.has(casa);
    if (p.casa !== casa) {
      if (p.tabua != null) {
        this.quebradas.add(p.tabua);
        this.ev.push(['tabua', p.tabua, 0, p.x, p.y]);
      }
      p.tabua = seca ? casa : null;
      p.casa = casa;
    }
    if (ESPINHOS.includes(casa) && espinho(casa, t - this.t0) === 2 && !(p.furou > t)) {
      const m = meioCasa(casa);
      if (Math.abs(p.x - m.x) < 1 && Math.abs(p.y - m.y) < 1) {
        p.furou = t + 1500;
        p.lento = t + 700;
        this.fere(p, 13);
        if (!p.vivo) return;
      }
    }
    if (p.dx || p.dy) {
      const v =
          LV.vel * dt * (p.lento > t ? 0.5 : 1) * (agua && !seca && p.tabua !== casa ? 0.55 : 1) * (p.ergue ? 0 : 1),
        x = p.x + p.dx * v,
        y = p.y + p.dy * v,
        ax = p.x,
        ay = p.y;
      if (p.ergue) p.ergue = null;
      if (this.cabe(x, p.y)) p.x = x;
      if (this.cabe(p.x, y)) p.y = y;
      p.andado += Math.hypot(p.x - ax, p.y - ay);
      p.dir = Math.abs(p.dx) > Math.abs(p.dy) ? (p.dx < 0 ? 2 : 3) : p.dy < 0 ? 1 : 0;
      p.anda = 1;
    } else p.anda = 0;
    if (p.ergue) {
      const q = this.P.get(p.ergue.id);
      if (!q || q.vivo || q.saiu || dist(p, q) > 1.9) p.ergue = null;
      else if (t - p.ergue.t >= ERGUE) {
        p.ergue = null;
        p.feito++;
        this.levanta(q, null, null, 50);
        this.avisa({ k: 'ergueu', id: q.id, de: p.id });
      }
    }
  }
  desafios(dt) {
    /* raízes: ficar no círculo de pedras enquanto as sombras chegam */
    const s = this.S[2];
    if (s.st) return;
    const L = this.vivos().filter(p => dist(p, SELOS_LB[2]) < 1.9);
    if (!L.length) {
      this.circ = Math.max(0, this.circ - dt * 0.03);
      return;
    }
    this.circ += ((dt * 1000) / CIRCULO) * (L.length > 1 ? 1.4 : 1);
    if (this.t > (this.chama || 0)) {
      this.chama = this.t + 4200;
      const a = this.R() * 6.28;
      this.nasce('sombra', SELOS_LB[2].x + Math.cos(a) * 2.3, SELOS_LB[2].y + Math.sin(a) * 2.3);
    }
    if (this.circ >= 1) this.solta1(2, L[0]);
  }
  selos() {
    for (const s of this.S) {
      if (s.st === 1) {
        const p = this.vivos().find(p => dist(p, s) < 0.9 && this.t > p.dor - 200);
        if (!p) continue;
        s.st = 2;
        s.com = p.id;
        this.avisa({ k: 'pegou', i: s.i, id: p.id });
      } else if (s.st === 2) {
        const p = this.P.get(s.com);
        s.x = p.x;
        s.y = p.y;
        if (dist(p, CENTRO) > 2.6) continue;
        s.st = 3;
        s.com = 0;
        p.feito += 2;
        const n = this.S.filter(z => z.st === 3).length;
        this.avisa({ k: 'entregou', i: s.i, id: p.id, n });
        if (n === 3) {
          this.fase = 'final';
          this.abre = this.t + LV.abre;
          this.vira = 0;
          for (const m of [...this.M.values()]) if (m.tipo === 'bicho') this.M.delete(m.id);
          this.avisa({ k: 'final' });
        }
      }
    }
  }
  portal() {
    const t = this.t;
    if (t < this.abre) {
      if (
        t > (this.onda || 0) &&
        [...this.M.values()].filter(m => m.tipo === 'fera').length < (this.n0 > 1 ? 2 + this.n0 : 2)
      ) {
        this.onda = t + 6500 - this.n0 * 500;
        const L = [];
        for (let i = 0; i < N; i++) {
          const q = meioCasa(i),
            d = dist(q, CENTRO);
          if (d > 8 && d < 14 && !this.vivos().some(p => dist(p, q) < 6)) L.push(q);
        }
        const q = L[(this.R() * L.length) | 0];
        if (q) this.nasce('fera', q.x, q.y);
      }
      return;
    }
    if (!this.aberto) {
      this.aberto = 1;
      this.avisa({ k: 'aberto' });
    }
    for (const p of this.vivos())
      if (dist(p, CENTRO) < 1.3) {
        p.fora = 1;
        this.saiuT = this.saiuT || t;
        this.avisa({ k: 'saiu', id: p.id });
      }
    if (this.saiuT && (!this.vivos().length || t > this.saiuT + LV.saida)) this.acaba(1, 'saiu');
  }

  /* ---------- feras ---------- */
  /* distância em casas até a pessoa mais perto, andando pelo labirinto */
  farejar() {
    const D = new Int16Array(N).fill(-1),
      Q = [];
    for (const p of this.vivos()) {
      if (this.noFogo(p) >= 0) continue;
      const i = casaDe(p.x, p.y);
      if (D[i] < 0) {
        D[i] = 0;
        Q.push(i);
      }
    }
    for (let k = 0; k < Q.length; k++)
      for (const [lado, dx, dy] of LADOS)
        if (this.liga[Q[k]] & lado) {
          const j = Q[k] + dx + dy * LB.CX;
          if (D[j] < 0) {
            D[j] = D[Q[k]] + 1;
            Q.push(j);
          }
        }
    this.D = D;
  }
  vai(m, x, y, v) {
    const d = Math.hypot(x - m.x, y - m.y) || 1,
      a = m.x + ((x - m.x) / d) * Math.min(v, d),
      b = m.y + ((y - m.y) / d) * Math.min(v, d),
      ax = m.x,
      ay = m.y;
    const pode = (X, Y) => this.cabe(X, Y) && (m.tipo !== 'fera' || this.noFogo({ x: X, y: Y }) < 0);
    if (pode(a, m.y)) m.x = a;
    if (pode(m.x, b)) m.y = b;
    m.anda = Math.hypot(m.x - ax, m.y - ay) > 0.01 ? 1 : 0;
    if (m.anda) m.dir = Math.abs(x - ax) > Math.abs(y - ay) ? (x < ax ? 2 : 3) : y < ay ? 1 : 0;
  }
  feras(dt) {
    const t = this.t,
      V = this.vivos();
    if (t > (this.farejou || 0)) {
      this.farejou = t + 400;
      this.farejar();
    }
    for (const m of this.M.values()) {
      if (m.tipo === 'fogo') {
        /* fogo-fátuo: parece um selo de longe; de perto, estoura e solta uma sombra */
        if (V.some(p => dist(p, m) < 1.7)) {
          this.M.delete(m.id);
          this.ev.push(['sumiu', m.id, m.tipo, m.x, m.y]);
          this.nasce('sombra', m.x, m.y);
        }
        continue;
      }
      const F = FERAS[m.tipo];
      m.anda = 0;
      /* golpe armado: acerta quem ainda estiver no alcance */
      if (m.prep) {
        if (t < m.prep) continue;
        m.prep = 0;
        m.cd = t + F.cd;
        this.ev.push(['morde', m.id, 0, m.x, m.y]);
        let n = 0;
        for (const p of V)
          if ((m.tipo === 'guarda' || !n) && dist(p, m) < F.alc + 0.35 && this.ve(m, p)) {
            this.fere(p, F.dano);
            n++;
          }
        continue;
      }
      if (t < m.dor) continue;
      let h = null,
        d = F.faro;
      for (const p of V) {
        if (!p.vivo || (m.tipo === 'fera' && this.noFogo(p) >= 0)) continue;
        const k = dist(p, m);
        if (k < d && (k < 1.5 || this.ve(m, p))) {
          h = p;
          d = k;
        }
      }
      const longe = m.tipo === 'guarda' && Math.hypot(m.x - m.ox, m.y - m.oy) > 4.2;
      if (h && !longe) {
        if (d < F.alc) {
          if (t >= m.cd) {
            m.prep = t + F.prep;
            m.dir = Math.abs(h.x - m.x) > Math.abs(h.y - m.y) ? (h.x < m.x ? 2 : 3) : h.y < m.y ? 1 : 0;
          }
        } else this.vai(m, h.x, h.y, F.vel * dt);
        continue;
      }
      if (m.tipo === 'guarda') {
        if (dist(m, { x: m.ox, y: m.oy }) > 0.4) this.vai(m, m.ox, m.oy, F.vel * dt);
        else if (!V.some(p => dist(p, m) < 9)) m.hp = Math.min(m.mhp, m.hp + m.mhp * 0.12 * dt);
        continue;
      }
      if (m.tipo === 'fera' || m.tipo === 'sombra') {
        /* segue o faro, casa por casa */
        const i = casaDe(m.x, m.y),
          D = this.D;
        if (D[i] > 0) {
          let j = i,
            b = D[i];
          for (const [lado, dx, dy] of LADOS)
            if (this.liga[i] & lado) {
              const z = i + dx + dy * LB.CX;
              if (D[z] >= 0 && D[z] < b) {
                b = D[z];
                j = z;
              }
            }
          const q = meioCasa(j),
            c = meioCasa(i),
            /* alinha com o vão antes de atravessar, para não prender na quina */
            hz = Math.abs(q.x - c.x) > 0.1,
            fora = hz ? Math.abs(m.y - c.y) > 0.55 : Math.abs(m.x - c.x) > 0.55;
          this.vai(m, fora ? (hz ? m.x : c.x) : q.x, fora ? (hz ? c.y : m.y) : q.y, F.vel * dt);
          continue;
        }
      }
      /* passeio */
      if (!m.rumo || dist(m, m.rumo) < 0.3 || t > m.troca) {
        const i = casaDe(m.x, m.y),
          V1 = LADOS.filter(([l]) => this.liga[i] & l),
          q = V1[(this.R() * V1.length) | 0];
        m.troca = t + 2600;
        m.rumo = q ? meioCasa(i + q[1] + q[2] * LB.CX) : meioCasa(i);
      }
      this.vai(m, m.rumo.x, m.rumo.y, F.vel * 0.5 * dt);
    }
  }

  /* ---------- o que o grupo conhece ---------- */
  /* casas em volta de cada um, seguindo os vãos abertos */
  olha() {
    this.olhou = this.t;
    for (const p of this.gente()) {
      if (p.fora) continue;
      const i0 = casaDe(p.x, p.y),
        raio = this.raioDe(p) + 2.2,
        D = new Map([[i0, 0]]),
        Q = [i0];
      for (let k = 0; k < Q.length; k++) {
        const i = Q[k];
        if (!this.vistas.has(i)) {
          this.vistas.add(i);
          this.novas.push(i);
        }
        if (D.get(i) >= 4) continue;
        for (const [lado, dx, dy] of LADOS) {
          const j = i + dx + dy * LB.CX;
          if (this.liga[i] & lado && !D.has(j) && dist(meioCasa(j), p) < raio) {
            D.set(j, D.get(i) + 1);
            Q.push(j);
          }
        }
      }
    }
  }
  raioDe(p) {
    const noite = this.fase === 'noite' || this.fase === 'final',
      a = areaDe(p.x, p.y);
    let r = a === 'raizes' ? LV.vistaRaizes : LV.vista;
    if (noite) r = a === 'centro' ? 7.5 : Math.min(r, LV.vistaNoite);
    return this.noFogo(p, 6) >= 0 ? Math.max(r, 7.5) : r;
  }
  /* bicho fora da vista não é mandado: nem mexendo no jogo dá para saber onde a fera está */
  foto(id) {
    const eu = this.P.get(id),
      r = v => Math.round(v * 100) / 100,
      /* no chão (ou já fora), acompanha o amigo mais perto que ainda está de pé */
      V = this.vivos(),
      ol = eu.vivo && !eu.fora ? eu : V.sort((a, b) => dist(a, eu) - dist(b, eu))[0] || eu,
      raio = this.raioDe(ol),
      ve = q => Math.hypot(q.x - ol.x, q.y - ol.y) < raio + 1 && this.ve(ol, q),
      o = this.fase === 'espera' ? null : this.oque(eu),
      f = {
        f: this.fase,
        h: Math.round(this.t - this.t0), // relógio da partida (t é o tipo da mensagem)
        r: Math.max(0, Math.round(((this.fase === 'final' ? this.abre : this.vira || 0) - this.t) / 1000)),
        o: ol.id,
        v: r(raio),
        p: this.gente()
          .filter(p => !p.fora)
          .map(p => [
            p.id,
            r(p.x),
            r(p.y),
            p.dir,
            p.anda && p.vivo ? 1 : 0,
            Math.ceil(p.hp),
            p.vivo,
            p.ergue ? r(Math.min(1, (this.t - p.ergue.t) / ERGUE)) : 0,
            p.lento > this.t ? 1 : 0,
          ]),
        m: [...this.M.values()]
          .filter(ve)
          .map(m => [m.id, m.tipo, r(m.x), r(m.y), m.dir, m.anda ? 1 : 0, r(m.hp / m.mhp), m.prep ? 1 : 0]),
        s: this.S.map(s => [s.st, s.st === 1 ? r(s.x) : 0, s.st === 1 ? r(s.y) : 0, s.com]),
        d: [this.pos, r(this.circ)],
        g: this.fogos.join(''),
        c: this.chances,
        e: this.ev.filter(v => ve({ x: v[3], y: v[4] })),
      };
    if (o) f.u = o[0];
    if (this.novas.length) f.n = this.novas.map(i => [i, this.liga[i]]);
    if (this.aberto) f.a = 1;
    return f;
  }
  limpaPasso() {
    this.ev.length = 0;
    this.novas.length = 0;
    return this.av.splice(0);
  }
  /* o que o jogo precisa para montar a tela (no começo e se a pessoa voltar) */
  comeco() {
    return {
      fase: this.fase,
      falta: Math.max(0, this.t0 - this.t),
      n: [...this.vistas].map(i => [i, this.liga[i]]),
      q: [...this.quebradas],
    };
  }
}
