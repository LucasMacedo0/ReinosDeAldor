/* =====================================================================
   A COMITIVA (v136) — as regras da expedição, iguais no servidor e no jogo.
   Cinco etapas, cada uma a partir de uma cidade, até jogar a Coroa de
   Cinzas no Monte Ardente. O progresso vale a semana inteira. Na jornada
   todos usam as mesmas forças (o equipamento não conta). Faltou gente,
   ajudantes completam a comitiva de quatro.
   Medidas em quadros. Tempo em milissegundos.
   ===================================================================== */
import { bloqueados, cenario } from './cenarios.js';
import { Sobrevivencia } from './sobrevivencia-motor.js';

export const CO = { W: 40, H: 24, time: 4, max: 6, contagem: 4000, limite: 6 * 60e3, pocoes: 3, parado: 20e3 };

export const CO_ETAPAS = [
  {
    n: 'O Chamado',
    cidade: 'nevalia',
    onde: 'Valdória',
    obj: 'limpa',
    tema: 'bosque',
    tx: 'A Coroa de Cinzas acordou. Antes de partir, limpem o bosque de quem veio atrás dela.',
    ondas: [
      ['lobo', 'lobo', 'lobo', 'lobo'],
      ['goblin', 'goblin', 'goblin', 'lobo', 'lobo'],
      ['lobo_alfa', 'goblin', 'goblin', 'goblin'],
    ],
  },
  {
    n: 'A Praia dos Ossos',
    cidade: 'porto',
    onde: 'Porto Coral',
    obj: 'leva',
    tema: 'praia',
    tx: 'Levem a Coroa até o barco. Ela só anda com alguém perto e sem inimigo em cima.',
    ondas: [
      ['esqueleto', 'esqueleto', 'sapo'],
      ['sapo', 'sapo', 'lagarto', 'esqueleto'],
      ['esqueleto', 'esqueleto', 'lagarto', 'lagarto'],
      ['lamia', 'esqueleto', 'sapo', 'sapo'],
    ],
  },
  {
    n: 'A Vigília na Neve',
    cidade: 'aurora',
    onde: 'Vila Aurora',
    obj: 'resiste',
    tempo: 80e3,
    tema: 'neve',
    tx: 'A nevasca fechou o caminho. Aguentem em volta da Coroa até amanhecer.',
    ondas: [
      ['lobo_cinza', 'lobo_cinza', 'lobo_cinza'],
      ['esqueleto_gelo', 'esqueleto_gelo', 'lobo_cinza'],
      ['urso_polar', 'esqueleto_gelo', 'morcego', 'morcego'],
    ],
  },
  {
    n: 'As Ruínas Caídas',
    cidade: 'nevalia',
    onde: 'Valdória',
    obj: 'limpa',
    tema: 'ruinas',
    tx: 'Os antigos guardiões não querem que a Coroa passe. Abram caminho.',
    ondas: [
      ['mumia', 'mumia', 'esqueleto', 'esqueleto'],
      ['orc', 'orc', 'esqueleto', 'morcego', 'morcego'],
      ['orc_chefe', 'orc', 'mumia', 'mumia'],
    ],
  },
  {
    n: 'O Monte Ardente',
    cidade: 'porto',
    onde: 'Porto Coral',
    obj: 'leva',
    tema: 'cinza',
    chefe: 'balrog',
    tx: 'Do porto sai o último barco. Subam o monte, vençam o guardião e joguem a Coroa no fogo.',
    ondas: [
      ['esqueleto_fogo', 'esqueleto_fogo', 'gargula'],
      ['elemental_fogo', 'esqueleto_fogo', 'draconiano'],
      ['gargula', 'gargula', 'elemental_fogo'],
    ],
  },
];

/* vida, dano, alcance, intervalo, velocidade, quadros de tamanho */
const MON = {
  lobo: [46, 7, 1.1, 900, 3.1],
  lobo_cinza: [56, 8, 1.1, 900, 3.2],
  lobo_alfa: [260, 16, 1.3, 1100, 2.8],
  goblin: [52, 8, 1.1, 950, 2.6],
  esqueleto: [70, 9, 1.2, 1100, 2.2],
  esqueleto_gelo: [90, 10, 1.2, 1100, 2.2],
  esqueleto_fogo: [95, 13, 1.2, 1000, 2.4],
  sapo: [60, 8, 1.1, 1000, 2.5],
  lagarto: [85, 10, 1.2, 1000, 2.5],
  lamia: [240, 14, 4.5, 1400, 2.1],
  urso_polar: [330, 20, 1.3, 1400, 2.1],
  morcego: [32, 6, 1, 800, 3.6],
  mumia: [120, 12, 1.2, 1300, 1.7],
  orc: [130, 13, 1.3, 1100, 2.3],
  orc_chefe: [420, 22, 1.4, 1300, 2.2],
  gargula: [110, 12, 1.2, 1000, 2.8],
  elemental_fogo: [100, 12, 5, 1500, 2],
  draconiano: [150, 16, 1.4, 1100, 2.5],
  balrog: [2200, 25, 1.8, 1300, 1.9],
};
/* aperto de cada etapa: quanto os monstros aguentam e batem */
export const FORCA = { vida: [3.4, 3.6, 2.7, 3.2, 3.1], dano: [6.5, 6.6, 4, 5.4, 4.3] };
/* cada classe na jornada: vida, dano, alcance, intervalo, cura */
const PAPEL = {
  guerreiro: [380, 34, 1.6, 520, 0],
  guardiao: [480, 26, 1.6, 600, 0],
  monge: [330, 24, 1.4, 360, 0],
  arqueira: [160, 17, 6, 640, 0],
  mago: [150, 22, 5.5, 880, 0],
  necromante: [170, 18, 5.5, 780, 0],
  invocador: [170, 18, 5.5, 780, 0],
  sacerdotisa: [180, 11, 5, 800, 16],
};
export const coPapel = cls => PAPEL[cls] || PAPEL.guerreiro;
const AJUDANTES = [
  ['Bram', 'guardiao'],
  ['Sela', 'arqueira'],
  ['Irmã Noa', 'sacerdotisa'],
  ['Teodor', 'guerreiro'],
];
/* semana de segunda a domingo, no horário de Brasília */
export const coSemana = t => Math.floor((t - 3 * 36e5 + 3 * 864e5) / (7 * 864e5));
export const coEstado = (s, t) => {
  const w = coSemana(t),
    o = s && typeof s === 'object' ? s : {};
  return o.w === w
    ? { w, p: o.p | 0, n: o.n | 0, u: (o.u || []).slice(-6) }
    : { w, p: 0, n: o.n | 0, u: (o.u || []).slice(-6) };
};
/* prêmios pelo número de jornadas completas */
export const CO_PREMIOS = [
  { n: 1, id: 'Portador das Cinzas', t: 'titulo' },
  { n: 1, id: 'co_braseiro', t: 'movel', nome: 'Braseiro do Monte' },
  { n: 3, id: 'aura_cinzas', t: 'aura', nome: 'Aura das Cinzas' },
  { n: 6, id: 'Lenda da Comitiva', t: 'titulo' },
];
export const coSelos = (etapa, ultima) => (ultima ? 6 : 2);

/* o mapa da etapa: o jogo desenha, o servidor usa os quadros bloqueados */
export const coCenario = (semente, etapa) => cenario(semente, { tema: CO_ETAPAS[etapa].tema, W: CO.W, H: CO.H });

export class Comitiva extends Sobrevivencia {
  constructor(semente, etapa) {
    super(semente);
    this.etapa = etapa;
    this.E = CO_ETAPAS[etapa];
    this.C = coCenario(semente, etapa);
    this.bloq = bloqueados(this.C.O, CO.W);
    this.M = new Map();
    this.nm = 1;
    this.humanos = 0;
  }

  solido(x, y) {
    return x < 1 || y < 1 || x >= CO.W - 1 || y >= CO.H - 1 || this.bloq.has((x | 0) + (y | 0) * CO.W);
  }

  entra(id, nome, cls, bot) {
    const [vida, dano, alc, cd, cura] = coPapel(cls);
    if (!bot) this.humanos++;
    this.P.set(id, {
      id,
      nome,
      cls,
      bot: bot ? 1 : 0,
      x: 0,
      y: 0,
      hp: vida,
      mhp: vida,
      dano: dano * (bot ? 0.55 : 1),
      alc,
      cadencia: cd,
      cura,
      pot: CO.pocoes,
      dx: 0,
      dy: 0,
      at: 0,
      dir: 3,
      cd: 0,
      golpe: 0,
      vivo: 1,
      cai: 0,
      feito: 0,
      abates: 0,
      mexeu: 0,
      mudou: 0,
    });
  }

  /* 20 s sem mudar nada no comando: o personagem para de lutar e de escoltar */
  parado(p) {
    return !p.bot && !this.sozinhos && this.t - Math.max(p.mudou, this.t0) > CO.parado;
  }

  inicia(t) {
    let i = 0;
    while (this.P.size < CO.time) {
      const [n, c] = AJUDANTES[i];
      this.entra(-1 - i, n, c, 1);
      i++;
    }
    const meio = CO.H / 2;
    let k = 0;
    for (const p of this.P.values()) {
      const x0 = this.E.obj === 'leva' ? 4 : CO.W / 2;
      [p.x, p.y] = this.livre(x0 + ((k % 2) * 1.4 - 0.7), meio + (k - this.P.size / 2) * 1.1);
      k++;
    }
    this.rel = this.E.obj === 'leva' ? { x: 4, y: meio } : { x: CO.W / 2, y: meio };
    this.fimX = CO.W - 4;
    this.t0 = t + CO.contagem;
    this.t = this.t0;
    this.onda = 0;
    this.prox = this.t0 + 1500;
    /* mais gente que a comitiva de quatro: os monstros aguentam mais */
    this.peso = 1 + Math.max(0, this.P.size - CO.time) * 0.25 + Math.max(0, this.humanos - 1) * 0.12;
  }

  bebe(p) {
    if (p.vivo && p.pot > 0 && p.hp < p.mhp) {
      p.pot--;
      p.hp = Math.min(p.mhp, p.hp + p.mhp * 0.45);
      this.ev.push(['cura', p.id]);
    }
  }

  nasce(tipo, x, y) {
    const [hp, dano, alc, cd, vel] = MON[tipo],
      [a, b] = this.livre(x, y),
      id = this.nm++;
    this.M.set(id, {
      id,
      tipo,
      x: a,
      y: b,
      hp: hp * this.peso * FORCA.vida[this.etapa],
      mhp: hp * this.peso * FORCA.vida[this.etapa],
      dano: dano * FORCA.dano[this.etapa],
      alc,
      cadencia: cd,
      vel,
      cd: 0,
      dir: 2,
      anda: 0,
    });
    this.ev.push(['nasce', id, tipo]);
  }
  ondaNova() {
    const L = this.E.ondas[this.onda % this.E.ondas.length],
      perto = this.E.obj === 'leva' ? Math.min(CO.W - 3, this.rel.x + 13) : null;
    L.forEach((tipo, i) => {
      let x, y;
      if (perto != null) {
        x = perto + this.R() * 2;
        y = 3 + this.R() * (CO.H - 6);
      } else {
        const lado = (i + this.onda) % 4;
        x = lado === 0 ? 2 : lado === 1 ? CO.W - 3 : 4 + this.R() * (CO.W - 8);
        y = lado === 2 ? 2 : lado === 3 ? CO.H - 3 : 3 + this.R() * (CO.H - 6);
      }
      this.nasce(tipo, x, y);
    });
    this.onda++;
  }

  perto(a, L, max, ve) {
    let m = null,
      d = max;
    for (const q of L) {
      if (q.vivo === 0) continue;
      const k = Math.hypot(q.x - a.x, q.y - a.y);
      if (k < d && (!ve || this.ve(a, q))) {
        m = q;
        d = k;
      }
    }
    return m;
  }
  vira(a, q) {
    a.dir = Math.abs(q.x - a.x) > Math.abs(q.y - a.y) ? (q.x < a.x ? 2 : 3) : q.y < a.y ? 1 : 0;
  }
  vaiAte(a, x, y, vel, dt) {
    let ang = Math.atan2(y - a.y, x - a.x);
    if (a.ux != null && a.emperra > 2) ang += a.lado || (a.lado = this.R() < 0.5 ? 1.5 : -1.5);
    else a.lado = 0;
    const ax = a.x,
      ay = a.y;
    this.anda(a, a.x + Math.cos(ang) * vel * dt, a.y + Math.sin(ang) * vel * dt);
    const andou = Math.hypot(a.x - ax, a.y - ay);
    a.ux = ax;
    a.emperra = andou < vel * dt * 0.3 ? (a.emperra || 0) + 1 : Math.max(0, (a.emperra || 0) - 0.3);
    this.vira(a, { x: a.x + Math.cos(ang), y: a.y + Math.sin(ang) });
  }

  afasta(L, dt) {
    for (let i = 0; i < L.length; i++)
      for (let j = i + 1; j < L.length; j++) {
        const a = L[i],
          b = L[j],
          dx = b.x - a.x,
          dy = b.y - a.y,
          d = Math.hypot(dx, dy);
        if (d >= 0.8) continue;
        const f = (0.8 - d) * 3 * dt,
          ux = d > 0.01 ? dx / d : i % 2 ? 1 : -1,
          uy = d > 0.01 ? dy / d : 0.5;
        const vai = (q, s) => {
          if (q.id > 0 && this.P.get(q.id) === q && !q.bot) return;
          if (this.cabe(q.x + ux * f * s, q.y)) q.x += ux * f * s;
          if (this.cabe(q.x, q.y + uy * f * s)) q.y += uy * f * s;
        };
        vai(a, -1);
        vai(b, 1);
      }
  }

  feri(q, v, de) {
    q.hp -= v;
    if (q.hp > 0) return;
    this.M.delete(q.id);
    if (de) de.abates++;
    this.ev.push(['morreu', q.id]);
  }

  passo(t) {
    if (this.fim || t < this.t0) {
      this.t = Math.max(this.t0, t);
      return;
    }
    const dt = Math.min(0.25, (t - this.t) / 1000),
      E = this.E;
    this.t = t;
    const herois = [...this.P.values()],
      vivos = herois.filter(p => p.vivo),
      mon = [...this.M.values()];

    /* ondas */
    const sobra = mon.length;
    if (t >= this.prox) {
      if (E.obj === 'limpa' && this.onda < E.ondas.length && !sobra) {
        this.ondaNova();
        this.prox = t + 2500;
      } else if (E.obj === 'resiste' && t - this.t0 < E.tempo - 6000 && (sobra < 3 || t >= this.prox + 6000)) {
        this.ondaNova();
        this.prox = t + 7000;
      } else if (E.obj === 'leva' && this.onda < E.ondas.length) {
        const marco = 4 + ((this.fimX - 4) * this.onda) / (E.ondas.length + (E.chefe ? 1 : 0));
        if (this.rel.x >= marco && sobra < 3) {
          this.ondaNova();
          this.prox = t + 3000;
        }
      }
    }
    if (E.chefe && !this.chefe && this.rel.x >= this.fimX - 10 && this.onda >= E.ondas.length) {
      this.chefe = 1;
      this.nasce(E.chefe, this.fimX - 2, CO.H / 2);
    }

    /* heróis */
    for (const p of herois) {
      if (!p.vivo) {
        /* caído levanta em 8 s se alguém estiver de pé */
        if (vivos.length && t - p.cai > 8000) {
          p.vivo = 1;
          p.hp = p.mhp * 0.5;
          p.mudou = t;
          this.ev.push(['levanta', p.id]);
        }
        continue;
      }
      const alvo = this.perto(p, mon, p.alc + 0.01, p.alc > 2);
      if (p.bot) {
        if (p.hp < p.mhp * 0.4) this.bebe(p);
        const lider = herois.find(q => !q.bot && q.vivo) || this.rel,
          caca = this.perto(this.rel, mon, 9),
          ref = E.obj === 'leva' ? this.rel : lider;
        p.at = 1;
        let tx = null,
          ty = null;
        if (Math.hypot(p.x - ref.x, p.y - ref.y) > 5) {
          tx = ref.x;
          ty = ref.y;
        } else if (caca && !alvo) {
          tx = caca.x;
          ty = caca.y;
        } else if (!caca) {
          const a = ((-p.id % 6) * 6.2832) / 4 + 0.8,
            lx = ref.x + Math.cos(a) * 1.7,
            ly = ref.y + Math.sin(a) * 1.3;
          if (Math.hypot(p.x - lx, p.y - ly) > 0.5) {
            tx = lx;
            ty = ly;
          }
        }
        if (tx != null) {
          this.vaiAte(p, tx, ty, 3.6, dt);
          p.andou = 1;
        } else p.andou = 0;
      } else if (p.dx || p.dy) {
        this.anda(p, p.x + p.dx * 4.2 * dt, p.y + p.dy * 4.2 * dt);
        p.dir = Math.abs(p.dx) > Math.abs(p.dy) ? (p.dx < 0 ? 2 : 3) : p.dy < 0 ? 1 : 0;
        p.andou = 1;
      } else p.andou = 0;
      if (p.at && t >= p.cd && !this.parado(p)) {
        const q = this.perto(p, [...this.M.values()], p.alc + 0.35, p.alc > 2);
        const ferido =
          p.cura && vivos.filter(z => z !== p && z.hp < z.mhp * 0.8 && Math.hypot(z.x - p.x, z.y - p.y) < 6)[0];
        if (ferido) {
          p.cd = t + p.cadencia * 1.6;
          ferido.hp = Math.min(ferido.mhp, ferido.hp + p.cura * (p.bot ? 1 : 1.5));
          p.feito++;
          this.ev.push(['cura', ferido.id]);
        } else if (q) {
          p.cd = t + p.cadencia;
          this.vira(p, q);
          this.ev.push(['golpe', p.id, q.id, p.alc > 2 ? 1 : 0]);
          p.feito++;
          this.feri(q, p.dano, p);
          /* quem luta de perto recupera um pouco a cada golpe */
          if (p.alc <= 2) p.hp = Math.min(p.mhp, p.hp + p.mhp * 0.026);
        }
      }
    }

    /* ninguém fica em cima de ninguém: quem está colado se afasta um pouco (o jogador nunca é empurrado) */
    this.afasta([...vivos, ...this.M.values()], dt);

    /* monstros: vão no herói mais perto (ou na Coroa, na vigília) */
    for (const m of this.M.values()) {
      const h = this.perto(m, vivos, 99);
      if (!h) continue;
      const d = Math.hypot(h.x - m.x, h.y - m.y);
      if (d > m.alc) {
        this.vaiAte(m, h.x, h.y, m.vel, dt);
        m.anda = 1;
      } else {
        m.anda = 0;
        this.vira(m, h);
        if (t >= m.cd) {
          m.cd = t + m.cadencia;
          this.ev.push(['bate', m.id, h.id, m.alc > 2 ? 1 : 0]);
          /* armadura: quem luta de perto apanha menos */
          h.hp -= m.dano * (h.bot ? 0.7 : 1) * (h.alc <= 2 ? (h.cls === 'guardiao' ? 0.4 : 0.44) : 1);
          if (h.hp <= 0) {
            h.hp = 0;
            h.vivo = 0;
            h.cai = t;
            this.ev.push(['caiu', h.id]);
          }
        }
      }
    }

    /* a Coroa */
    if (E.obj === 'leva') {
      const ajuda = herois.some(
          p =>
            (!p.bot || this.sozinhos) &&
            p.vivo &&
            !this.parado(p) &&
            Math.hypot(p.x - this.rel.x, p.y - this.rel.y) < 5,
        ),
        inimigo = [...this.M.values()].some(m => Math.hypot(m.x - this.rel.x, m.y - this.rel.y) < 2.6),
        barrada = E.chefe && this.rel.x >= this.fimX - 6 && (!this.chefe || this.temChefe());
      this.anda_ = ajuda && !inimigo && !barrada;
      if (this.anda_) {
        this.rel.x = Math.min(this.fimX, this.rel.x + 0.85 * dt);
        this.rel.y += (CO.H / 2 - this.rel.y) * dt;
      }
    }

    /* fim */
    const humanos = herois.filter(p => !p.bot && p.vivo).length,
      ganhou =
        (E.obj === 'limpa' && this.onda >= E.ondas.length && !this.M.size) ||
        (E.obj === 'resiste' && t - this.t0 >= E.tempo) ||
        (E.obj === 'leva' && this.rel.x >= this.fimX - 0.05 && (!E.chefe || !this.temChefe()));
    if (ganhou) this.acaba(1);
    else if (!herois.some(p => p.vivo) || (!humanos && !this.sozinhos) || t - this.t0 >= CO.limite) this.acaba(0);
  }
  temChefe() {
    return [...this.M.values()].some(m => m.tipo === this.E.chefe);
  }
  acaba(venceu) {
    this.fim = {
      venceu,
      L: [...this.P.values()].map(p => ({
        id: p.id,
        nome: p.nome,
        abates: p.abates,
        bot: p.bot,
        mexeu: p.vivo && this.parado(p) ? 0 : p.mexeu,
        feito: p.feito,
      })),
    };
  }

  /* o texto do objetivo, para a tela */
  objetivo() {
    const E = this.E;
    if (E.obj === 'limpa') return `Onda ${Math.max(1, this.onda)} de ${E.ondas.length} · ${this.M.size} inimigos`;
    if (E.obj === 'resiste')
      return `Aguentem ${Math.max(0, Math.ceil((E.tempo - Math.max(0, this.t - this.t0)) / 1000))} s`;
    const pc = Math.round((100 * (this.rel.x - 4)) / (this.fimX - 4));
    return E.chefe && this.temChefe() ? 'Vençam o guardião do monte' : `Levem a Coroa: ${pc}%`;
  }

  foto() {
    const r = v => Math.round(v * 100) / 100;
    return {
      p: [...this.P.values()].map(p => [p.id, r(p.x), r(p.y), Math.ceil(p.hp), p.pot, p.dir, p.andou ? 1 : 0, p.vivo]),
      m: [...this.M.values()].map(m => [m.id, m.tipo, r(m.x), r(m.y), r(m.hp / m.mhp), m.dir, m.anda]),
      r: [r(this.rel.x), r(this.rel.y)],
      o: this.objetivo(),
      e: this.ev.splice(0),
    };
  }
}
