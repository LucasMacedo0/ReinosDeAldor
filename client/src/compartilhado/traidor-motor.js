/* =====================================================================
   O TRAIDOR (v145) — as regras. Quem roda é o servidor: papéis, golpes,
   votos e tarefas são decididos lá, e cada jogador só recebe o que o
   personagem dele consegue ver. O jogo manda para onde quer andar e que
   botão apertou. No passeio (sozinho), o próprio aparelho roda.
   Medidas em quadros. Tempo em milissegundos.
   ===================================================================== */
import { Sobrevivencia } from './sobrevivencia-motor.js';
import {
  CAS,
  CHAVES,
  ESPELHOS,
  INGREDIENTES,
  MESA,
  PORTAS,
  SELOS,
  SINO,
  VELAS,
  castelo,
  salaDe,
} from './traidor-castelo.js';

export const TR = {
  min: 3,
  max: 8,
  cheio: 5, // a partir daqui: 5 selos e o traidor pode derrubar
  dois: 8, // a partir daqui: 2 traidores
  vel: 4.3,
  vista: 7.5,
  vistaTraidor: 9.5,
  vistaEscuro: 2.8,
  papel: 6000, // tempo para ler o papel
  tempo: 8 * 60e3,
  tempoMini: 5 * 60e3,
  reuniao: 60e3,
  resultado: 7000,
  novoSelo: 30e3,
  selosDia: 6,
  selosVence: 5,
  selosPerde: 2,
};
/* poderes do traidor: [nome, espera, primeira espera] */
export const PODERES = {
  luz: ['Apagar luzes', 45e3, 15e3],
  tranca: ['Trancar porta', 22e3, 10e3],
  sombra: ['Soltar sombras', 40e3, 20e3],
  derruba: ['Derrubar', 34e3, 30e3],
  espelho: ['Atravessar espelho', 8e3, 0],
};
const ESCURO = 12e3,
  TRANCADA = 10e3,
  LEVA = 45e3,
  VELAS_T = 26e3,
  ALTAR_T = 26e3,
  RUNAS = 6,
  dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export class Traidor extends Sobrevivencia {
  constructor(semente) {
    super(semente);
    this.S = []; // selos
    this.K = new Map(); // coisas no chão: chave e ingredientes
    this.X = new Map(); // sombras
    this.C2 = []; // caídos no chão
    this.trancas = new Map();
    this.nx = 1;
    this.fase = 'papel';
    this.av = []; // avisos para mandar: [para quem (0 = todos), dados]
  }
  mapa() {
    this.C = castelo();
    this.bloq = this.C.bloq;
  }
  solido(x, y) {
    const i = (x | 0) + (y | 0) * CAS.W;
    return x < 0 || y < 0 || x >= CAS.W || y >= CAS.H || this.bloq.has(i) || this.trancas.has(i);
  }
  /* tapa a vista: parede e porta trancada (móvel não tapa) */
  tapa(x, y) {
    const i = (x | 0) + (y | 0) * CAS.W;
    return this.C.parede.has(i) || this.trancas.has(i);
  }
  livre(x, y) {
    for (let d = 0; d < 6; d += 0.4)
      for (let a = 0; a < 6.28; a += 0.7) {
        const X = x + Math.cos(a) * d,
          Y = y + Math.sin(a) * d;
        if (this.cabe(X, Y)) return [X, Y];
      }
    return [MESA.x, MESA.y + 2];
  }
  ve(a, b) {
    const n = Math.ceil(dist(a, b) * 3);
    for (let i = 1; i < n; i++) if (this.tapa(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)) return false;
    return true;
  }

  entra(id, nome, cls) {
    this.P.set(id, {
      id,
      nome,
      cls,
      x: 0,
      y: 0,
      dx: 0,
      dy: 0,
      dir: 0,
      vivo: 1,
      papel: 0,
      leva: null,
      levaT: 0,
      tonto: 0,
      cd: {},
      bate: 0,
      sinos: 1,
      feito: 0,
      andado: 0,
      saiu: 0,
      expulso: 0,
    });
  }
  gente() {
    return [...this.P.values()];
  }
  vivos() {
    return this.gente().filter(p => p.vivo && !p.saiu);
  }

  /* so = passeio sozinho: sem traidor e sem fim por número de gente */
  inicia(t, so) {
    this.so = !!so;
    const L = this.gente().sort(() => this.R() - 0.5);
    this.mini = L.length < TR.cheio;
    const n = so ? 0 : L.length >= TR.dois ? 2 : 1;
    this.dupla = n > 1;
    for (let i = 0; i < n; i++) L[i].papel = 1;
    const tipos = SELOS.map((s, i) => i).sort(() => this.R() - 0.5);
    this.falta = tipos.slice(0, this.mini && !so ? 4 : 5);
    this.total = this.falta.length;
    this.volta(t);
    this.t = t;
    this.t0 = t + TR.papel;
    this.resta = this.mini && !so ? TR.tempoMini : TR.tempo;
    for (const p of L) for (const k in PODERES) p.cd[k] = this.t0 + PODERES[k][2];
    if (this.dupla) L[1].cd.derruba += 25e3;
    this.sinoT = this.t0 + 20e3;
    this.escuro = 0;
    this.prox = this.t0;
  }
  /* todos em volta da mesa */
  volta() {
    const L = this.vivos();
    L.forEach((p, i) => {
      const a = (i / L.length) * 6.2832 + 0.3;
      [p.x, p.y] = this.livre(MESA.x + Math.cos(a) * 4.4, MESA.y + Math.sin(a) * 2.6);
      p.dx = p.dy = 0;
      p.dir = Math.abs(Math.cos(a)) > 0.7 ? (Math.cos(a) > 0 ? 2 : 3) : Math.sin(a) > 0 ? 1 : 0;
    });
  }
  avisa(o, para = 0) {
    this.av.push([para, o]);
  }

  /* ---------- selos ---------- */
  abreSelo(t) {
    const i = this.falta.shift();
    if (i == null) return;
    const q = { ...SELOS[i], i, ok: 0, p: 0 };
    if (q.t === 'chave') {
      const [sala, x, y] = CHAVES[(this.R() * CHAVES.length) | 0];
      this.K.set('chave', { k: 'chave', n: 'Chave do baú', sala, x, y, ox: x, oy: y, com: 0 });
      q.sala2 = sala;
    } else if (q.t === 'caldeirao') {
      q.tem = [];
      for (const g of INGREDIENTES) this.K.set(g.k, { ...g, ox: g.x, oy: g.y, com: 0 });
    } else if (q.t === 'velas') {
      q.v = [0, 0, 0, 0];
      q.fim = 0;
    } else if (q.t === 'altar') q.ondas = 0;
    this.S.push(q);
    this.avisa({ k: 'novo', n: q.n, sala: salaDe(q.x, q.y).n });
    this.prox = t + TR.novoSelo;
  }
  cumpre(q, p) {
    q.ok = 1;
    q.p = 1;
    if (p) p.feito++;
    this.avisa({ k: 'selo', n: q.n, f: this.S.filter(s => s.ok).length, de: this.total });
    this.prox = Math.max(this.prox, this.t + TR.novoSelo);
  }
  larga(p, casa) {
    const c = p.leva && this.K.get(p.leva);
    p.leva = null;
    if (!c) return;
    c.com = 0;
    c.x = casa ? c.ox : p.x;
    c.y = casa ? c.oy : p.y;
  }

  /* ---------- botões ---------- */
  comando(id, c) {
    const p = this.P.get(id);
    if (!p || p.saiu || this.fim) return;
    const n = v => (Number.isFinite(+v) ? Math.max(-1, Math.min(1, +v)) : 0);
    if (c.k === 'in') {
      let x = n(c.x),
        y = n(c.y);
      const h = Math.hypot(x, y);
      if (h > 1) {
        x /= h;
        y /= h;
      }
      p.dx = x;
      p.dy = y;
      return;
    }
    if (c.k === 'voto') return this.vota(p, c.v);
    if (this.fase !== 'jogo') return;
    if (c.k === 'usa') this.usa(p);
    else if (c.k === 'bate') this.golpe(p);
    else if (c.k === 'runa') this.runa(p, c.v);
    else if (c.k === 'poder') this.poder(p, String(c.v));
  }
  /* o que o botão Usar faz agora (o jogo pergunta a mesma coisa para escrever no botão) */
  oque(p) {
    const vivo = p.vivo;
    if (vivo) {
      const c = this.C2.find(c => dist(c, p) < 2.2 && this.ve(p, c));
      if (c) return ['caido', c];
      if (!this.so && p.sinos > 0 && dist(p, SINO) < 1.9 && this.t >= this.sinoT) return ['sino'];
    }
    for (const q of this.S) {
      if (q.ok) continue;
      const perto = dist(p, q) < 2;
      if (q.t === 'chave' && perto && p.leva === 'chave') return ['abre', q];
      if (q.t === 'caldeirao' && perto && p.leva && p.leva !== 'chave') return ['poe', q];
      if (q.t === 'runas' && perto && !(p.erro > this.t)) return ['runas', q];
      if (q.t === 'velas')
        for (let i = 0; i < 4; i++)
          if (!q.v[i] && Math.hypot(p.x - VELAS[i][0], p.y - VELAS[i][1]) < 1.5) return ['vela', q, i];
    }
    if (!p.leva) for (const c of this.K.values()) if (!c.com && !c.usado && dist(p, c) < 1.5) return ['pega', c];
    if (p.leva) return ['larga'];
    return null;
  }
  usa(p) {
    const o = this.oque(p);
    if (!o || p.tonto > this.t) return;
    const [k, q, i] = o;
    if (k === 'caido') this.reune(p, q);
    else if (k === 'sino') {
      p.sinos--;
      this.reune(p, null);
    } else if (k === 'abre') {
      this.K.delete('chave');
      p.leva = null;
      this.cumpre(q, p);
    } else if (k === 'poe') {
      q.tem.push(p.leva);
      this.K.delete(p.leva);
      p.leva = null;
      p.feito++;
      q.p = q.tem.length / 3;
      if (q.tem.length >= 3) this.cumpre(q, p);
    } else if (k === 'vela') {
      if (!q.v.some(Boolean)) q.fim = this.t + VELAS_T;
      q.v[i] = 1;
      p.feito++;
      q.p = q.v.filter(Boolean).length / 4;
      if (q.p === 1) this.cumpre(q, p);
    } else if (k === 'runas') {
      p.seq = Array.from({ length: RUNAS }, () => (this.R() * 5) | 0);
      p.seqT = this.t;
      this.avisa({ k: 'runas', s: p.seq }, p.id);
    } else if (k === 'pega') {
      q.com = p.id;
      p.leva = q.k;
      p.levaT = this.t;
    } else if (k === 'larga') this.larga(p);
  }
  /* repetir a sequência que o servidor mostrou só para esta pessoa */
  runa(p, v) {
    const q = this.S.find(s => s.t === 'runas' && !s.ok);
    if (!q || !p.seq || dist(p, q) > 2.6) return;
    const certo = Array.isArray(v) && v.length === RUNAS && v.every((x, i) => x === p.seq[i]);
    /* ninguém lê e toca seis runas em menos de 3 segundos */
    const cedo = this.t - p.seqT < 3000;
    p.seq = null;
    if (certo && !cedo) this.cumpre(q, p);
    else {
      p.erro = this.t + 5000;
      this.avisa({ k: 'errou' }, p.id);
    }
  }
  golpe(p) {
    if (!p.vivo || p.tonto > this.t || this.t < p.bate) return;
    p.bate = this.t + 420;
    this.ev.push(['golpe', p.id, p.x, p.y]);
    let m = null,
      d = 1.9;
    for (const x of this.X.values()) {
      const k = dist(x, p);
      if (k < d && this.ve(p, x)) {
        m = x;
        d = k;
      }
    }
    if (!m) return;
    m.hp--;
    m.dor = this.t + 350;
    if (m.hp <= 0) {
      this.X.delete(m.id);
      this.ev.push(['sumiu', m.id, m.x, m.y]);
    }
  }

  /* ---------- poderes ---------- */
  /* quem o traidor pode derrubar agora: alguém ao lado, sem nenhuma testemunha */
  alvoDe(p) {
    if (this.mini || !p.papel) return null;
    const L = this.vivos().filter(q => !q.papel);
    let m = null,
      d = 1.7;
    for (const q of L) {
      const k = dist(p, q);
      if (k < d && this.ve(p, q)) {
        m = q;
        d = k;
      }
    }
    if (!m) return null;
    return L.some(q => q !== m && dist(q, m) < TR.vista && this.ve(q, m)) ? null : m;
  }
  portaDe(p) {
    let m = null,
      d = 3.2;
    for (const o of PORTAS) {
      const k = Math.hypot(o.cx - p.x, o.cy - p.y);
      if (k < d && !this.trancas.has(o.q[0][0] + o.q[0][1] * CAS.W)) {
        m = o;
        d = k;
      }
    }
    return m;
  }
  poder(p, k) {
    if (!p.papel || !p.vivo || !Object.hasOwn(PODERES, k) || this.t < p.cd[k] || p.tonto > this.t) return;
    if (k === 'luz') {
      if (this.escuro > this.t) return;
      this.escuro = this.t + ESCURO;
      this.avisa({ k: 'escuro' });
    } else if (k === 'tranca') {
      const o = this.portaDe(p);
      if (!o) return;
      /* não prende ninguém dentro da porta */
      if (
        this.gente().some(
          q =>
            q.vivo && !q.saiu && o.q.some(([x, y]) => Math.abs(q.x - x - 0.5) < 0.9 && Math.abs(q.y - y - 0.5) < 0.9),
        )
      )
        return;
      for (const [x, y] of o.q) this.trancas.set(x + y * CAS.W, { ate: this.t + TRANCADA, id: o.id });
    } else if (k === 'sombra') {
      const S = this.S.filter(q => !q.ok);
      if (!S.length) return;
      const L = this.vivos().filter(q => !q.papel),
        nota = q => Math.min(...L.map(z => dist(z, q)), 99);
      const q = S.sort((a, b) => nota(a) - nota(b))[0];
      for (let i = 0; i < 3; i++) this.nasce(q.x + (this.R() - 0.5) * 9, q.y + (this.R() - 0.5) * 5, 22e3);
    } else if (k === 'espelho') {
      const e = ESPELHOS.find(e => Math.hypot(e.ux - p.x, e.uy - p.y) < 1.7);
      if (!e) return;
      const f = ESPELHOS[e.par];
      [p.x, p.y] = this.livre(f.ux, f.uy);
      this.avisa({ k: 'pulo' }, p.id);
    } else if (k === 'derruba') {
      const q = this.alvoDe(p);
      if (!q) return;
      this.cai(q);
      p.derrubou = (p.derrubou || 0) + 1;
    }
    /* com dois traidores, cada um espera mais para derrubar de novo */
    p.cd[k] = this.t + PODERES[k][1] * (k === 'derruba' && this.dupla ? 1.6 : 1);
  }
  cai(q) {
    q.vivo = 0;
    this.larga(q);
    this.C2.push({ id: q.id, x: q.x, y: q.y, dir: q.dir });
    this.avisa({ k: 'caiu' }, q.id);
    this.confere();
  }
  nasce(x, y, vida) {
    if (this.X.size >= 10) return;
    const s = salaDe(x, y),
      [a, b] = this.livre(x, y);
    if (!s && !salaDe(a, b)) return;
    this.X.set(this.nx, { id: this.nx, x: a, y: b, hp: 2, ate: this.t + vida, cd: this.t + 900 });
    this.nx++;
  }

  /* ---------- reunião ---------- */
  reune(p, caido) {
    this.fase = 'reuniao';
    this.fimR = this.t + TR.reuniao;
    this.votos = new Map();
    this.X.clear();
    this.trancas.clear();
    this.escuro = 0;
    const novos = this.C2.map(c => c.id);
    this.C2 = [];
    for (const q of this.gente()) q.seq = null;
    this.volta();
    this.avisa({
      k: 'reuniao',
      quem: p.id,
      caido: caido ? caido.id : 0,
      mortos: this.gente()
        .filter(q => !q.vivo && !q.expulso)
        .map(q => q.id),
      novos,
      fora: this.gente()
        .filter(q => q.saiu)
        .map(q => q.id),
      ms: TR.reuniao,
    });
  }
  vota(p, v) {
    if (this.fase !== 'reuniao' || !p.vivo || this.votos.has(p.id) || this.t < this.fimR - TR.reuniao + 3000) return;
    const q = v === 0 ? 0 : this.P.get(v);
    if (q !== 0 && (!q || !q.vivo || q.saiu)) return;
    this.votos.set(p.id, q ? q.id : 0);
    /* todo mundo vê quem já votou, mas não em quem */
    this.avisa({ k: 'votou', id: p.id });
    if (this.vivos().every(z => this.votos.has(z.id))) this.fimR = Math.min(this.fimR, this.t + 1200);
  }
  apura() {
    const N = new Map();
    for (const [de, v] of this.votos) if (!(this.P.get(de) || {}).saiu) N.set(v, (N.get(v) || 0) + 1);
    const L = [...N].sort((a, b) => b[1] - a[1]);
    let sai = null;
    if (L.length && L[0][0] !== 0 && (L.length < 2 || L[0][1] > L[1][1])) sai = this.P.get(L[0][0]);
    if (sai && sai.saiu) sai = null;
    if (sai) {
      sai.vivo = 0;
      sai.expulso = 1;
      this.larga(sai, 1);
      for (const [de, v] of this.votos) if (v === sai.id && sai.papel) this.P.get(de).faro = 1;
    }
    this.fase = 'resultado';
    this.fimR = this.t + TR.resultado;
    this.avisa({
      k: 'apurou',
      sai: sai ? sai.id : 0,
      papel: sai ? sai.papel : 0,
      votos: [...this.votos],
      resta: this.vivos().filter(p => p.papel).length,
    });
  }

  /* alguém fechou o jogo no meio */
  abandona(id) {
    const p = this.P.get(id);
    if (!p || p.saiu) return;
    p.saiu = 1;
    this.larga(p, 1);
    this.C2 = this.C2.filter(c => c.id !== id);
    if (p.papel && p.vivo) this.fugiu = 1;
    p.vivo = 0;
    this.confere();
  }

  confere() {
    if (this.fim || this.so) return;
    const L = this.vivos(),
      tr = L.filter(p => p.papel).length,
      bons = L.length - tr;
    if (!tr) this.acaba('grupo', this.fugiu ? 'fugiu' : 'achou');
    else if (bons <= tr) this.acaba('traidor', 'maioria');
  }
  acaba(quem, por) {
    if (this.fim) return;
    this.fim = {
      quem,
      por,
      jogou: this.t - this.t0,
      selos: this.S.filter(s => s.ok).length,
      L: this.gente().map(p => ({
        id: p.id,
        nome: p.nome,
        papel: p.papel,
        vivo: p.vivo,
        expulso: p.expulso,
        saiu: p.saiu,
        feito: p.feito,
        derrubou: p.derrubou || 0,
        venceu: (quem === 'traidor') === !!p.papel,
        /* só ganha prêmio quem jogou: andou de verdade e ficou até o fim */
        valeu: !p.saiu && p.andado > 25,
      })),
    };
  }

  /* ---------- um passo ---------- */
  passo(t) {
    if (this.fim) return;
    const dt = Math.min(0.25, Math.max(0, (t - this.t) / 1000));
    this.t = t;
    if (this.fase === 'papel') {
      if (t < this.t0) return;
      this.fase = 'jogo';
      this.avisa({ k: 'comeca' });
    }
    if (this.fase === 'reuniao') {
      if (t >= this.fimR) this.apura();
      return;
    }
    if (this.fase === 'resultado') {
      if (t < this.fimR) return;
      this.confere();
      if (this.fim) return;
      this.fase = 'jogo';
      for (const p of this.gente()) {
        p.dx = p.dy = 0;
        p.cd.derruba = Math.max(p.cd.derruba, t + 15e3);
        p.cd.sombra = Math.max(p.cd.sombra, t + 8e3);
      }
      this.sinoT = t + 40e3;
      this.avisa({ k: 'comeca' });
    }
    this.resta -= dt * 1000;
    if (this.resta <= 0) return this.so ? this.acaba('grupo', 'tempo') : this.acaba('traidor', 'tempo');

    for (const [i, q] of this.trancas) if (t >= q.ate) this.trancas.delete(i);
    /* até dois selos abertos de cada vez */
    const abertos = this.S.filter(q => !q.ok).length;
    if (this.falta.length && abertos < (this.mini ? 1 : 2) && t >= this.prox) this.abreSelo(t);

    for (const p of this.P.values()) {
      if (p.saiu) continue;
      if ((p.dx || p.dy) && p.tonto <= t) {
        const v = TR.vel * (p.vivo ? 1 : 1.25) * dt,
          x = p.x + p.dx * v,
          y = p.y + p.dy * v,
          ax = p.x,
          ay = p.y;
        if (p.vivo) {
          if (this.cabe(x, p.y)) p.x = x;
          if (this.cabe(p.x, y)) p.y = y;
        } else {
          /* fantasma atravessa parede */
          p.x = Math.max(2, Math.min(CAS.W - 2, x));
          p.y = Math.max(3, Math.min(CAS.H - 2, y));
        }
        p.andado += Math.hypot(p.x - ax, p.y - ay);
        p.dir = Math.abs(p.dx) > Math.abs(p.dy) ? (p.dx < 0 ? 2 : 3) : p.dy < 0 ? 1 : 0;
        p.anda = 1;
      } else p.anda = 0;
      if (p.leva) {
        const c = this.K.get(p.leva);
        if (c) {
          c.x = p.x;
          c.y = p.y;
        }
        /* ninguém esconde a chave para sempre: depois de um tempo ela volta ao lugar */
        if (t - p.levaT > LEVA) this.larga(p, 1);
      }
    }
    for (const c of this.K.values())
      if (!c.com && (c.x !== c.ox || c.y !== c.oy)) {
        c.chao = c.chao || t;
        if (t - c.chao > 25e3) {
          c.x = c.ox;
          c.y = c.oy;
          c.chao = 0;
        }
      } else c.chao = 0;

    for (const q of this.S) {
      if (q.ok) continue;
      if (q.t === 'velas' && q.fim && t >= q.fim) {
        q.v = [0, 0, 0, 0];
        q.fim = q.p = 0;
        this.avisa({ k: 'velas' });
      }
      if (q.t === 'altar') {
        const L = this.gente().filter(p => !p.saiu && p.tonto <= t && dist(p, q) < 2.4),
          n = L.length;
        if (n) {
          q.p += ((dt * 1000) / ALTAR_T) * (n > 1 ? 1.5 : 1);
          if (!q.ondas || (q.ondas === 1 && q.p > 0.5)) {
            q.ondas++;
            for (let i = 0; i < 2; i++) this.nasce(q.x + (i ? 6 : -6), q.y + (this.R() - 0.5) * 5, 25e3);
          }
          if (q.p >= 1) this.cumpre(q, L[0]);
        } else q.p = Math.max(0, q.p - dt * 0.03);
      }
    }
    if (this.S.length === this.total && this.S.every(q => q.ok)) return this.acaba('grupo', 'selos');

    /* sombras: vão em quem não é traidor, atordoam e somem com o tempo */
    for (const m of this.X.values()) {
      if (t >= m.ate) {
        this.X.delete(m.id);
        this.ev.push(['sumiu', m.id, m.x, m.y]);
        continue;
      }
      if (t < m.dor) continue;
      let h = null,
        d = 12;
      for (const p of this.vivos()) {
        if (p.tonto > t) continue;
        const k = dist(p, m) + (p.papel ? 4 : 0);
        if (k < d && this.ve(m, p)) {
          h = p;
          d = k;
        }
      }
      if (!h) continue;
      const r = dist(h, m);
      if (r > 0.9) {
        const v = 2.5 * dt,
          x = m.x + ((h.x - m.x) / r) * v,
          y = m.y + ((h.y - m.y) / r) * v;
        if (!this.tapa(x, m.y)) m.x = x;
        if (!this.tapa(m.x, y)) m.y = y;
      } else if (t >= m.cd) {
        m.cd = t + 2600;
        h.tonto = t + 1800;
        h.dx = h.dy = 0;
        this.ev.push(['tonto', h.id, h.x, h.y]);
      }
    }
  }

  /* ---------- o que esta pessoa vê ---------- */
  raioDe(p) {
    if (!p.vivo) return 99;
    if (p.papel) return TR.vistaTraidor;
    return this.escuro > this.t ? TR.vistaEscuro : TR.vista;
  }
  /* fora da vista não vai nada: nem mexendo no jogo dá para achar alguém no escuro */
  foto(id) {
    const eu = this.P.get(id),
      r = v => Math.round(v * 100) / 100,
      raio = this.raioDe(eu),
      ve = (x, y, folga = 1) => raio > 50 || (Math.hypot(x - eu.x, y - eu.y) < raio + folga && this.ve(eu, { x, y })),
      o = this.fase === 'jogo' ? this.oque(eu) : null,
      reu = this.fase !== 'jogo';
    const f = {
      f: this.fase,
      eu: [r(eu.x), r(eu.y), eu.vivo, eu.tonto > this.t ? 1 : 0, eu.leva || 0, eu.sinos],
      p: this.gente()
        .filter(p => !p.saiu && (p === eu || (p.vivo ? reu || ve(p.x, p.y) : !eu.vivo && !reu)))
        .map(p => [p.id, r(p.x), r(p.y), p.dir, p.anda ? 1 : 0, p.vivo, p.tonto > this.t ? 1 : 0, p.leva || 0]),
      c: this.C2.filter(c => ve(c.x, c.y)).map(c => [c.id, r(c.x), r(c.y), c.dir]),
      x: [...this.X.values()].filter(m => ve(m.x, m.y)).map(m => [m.id, r(m.x), r(m.y), m.dor > this.t ? 1 : 0]),
      i: [...this.K.values()].filter(c => !c.com && ve(c.x, c.y)).map(c => [c.k, r(c.x), r(c.y)]),
      s: this.S.map(q => [
        q.i,
        q.ok,
        r(q.p),
        q.t === 'velas'
          ? [q.v.join(''), q.fim ? Math.max(0, Math.round((q.fim - this.t) / 1000)) : 0]
          : q.t === 'chave'
            ? q.sala2
            : q.t === 'caldeirao'
              ? q.tem.join()
              : 0,
      ]),
      tr: [...new Set([...this.trancas.values()].map(q => q.id))].filter(i => ve(PORTAS[i].cx, PORTAS[i].cy, 2)),
      e: this.ev.filter(v => ve(v[v.length - 2], v[v.length - 1])),
      z: this.escuro > this.t ? 1 : 0,
      r: Math.max(0, Math.round(this.resta / 1000)),
      n: this.total,
      u: o ? o[0] : 0,
      b: this.t >= this.sinoT ? 1 : 0,
    };
    if (reu) f.fr = Math.max(0, Math.round((this.fimR - this.t) / 1000));
    if (eu.papel && eu.vivo && !reu)
      f.pw = [
        Object.keys(PODERES).map(k => Math.max(0, Math.ceil((eu.cd[k] - this.t) / 1000))),
        this.alvoDe(eu) ? 1 : 0,
        this.portaDe(eu) ? 1 : 0,
        ESPELHOS.some(e => Math.hypot(e.ux - eu.x, e.uy - eu.y) < 1.7) ? 1 : 0,
      ];
    return f;
  }
  limpaPasso() {
    this.ev.length = 0;
    return this.av.splice(0);
  }
  /* dados fixos do começo: cada um só recebe o próprio papel (traidores se conhecem) */
  comeco(id) {
    const eu = this.P.get(id);
    return {
      papel: eu.papel,
      aliados: eu.papel
        ? this.gente()
            .filter(p => p.papel && p !== eu)
            .map(p => p.id)
        : [],
      mini: this.mini ? 1 : 0,
      so: this.so ? 1 : 0,
      total: this.total,
      fase: this.fase,
      falta: Math.max(0, this.t0 - this.t),
      mortos:
        this.fase === 'reuniao'
          ? this.gente()
              .filter(q => !q.vivo)
              .map(q => q.id)
          : [],
    };
  }
}
