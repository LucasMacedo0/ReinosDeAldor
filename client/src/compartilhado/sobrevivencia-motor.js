/* =====================================================================
   ARENA DE SOBREVIVÊNCIA (v135) — as regras, iguais no servidor e no jogo.
   Todos entram sem equipamento, pegam o que acharem no chão e a área vai
   fechando. Quem cai não volta. No online quem roda isto é o servidor; o
   jogo só manda para onde quer andar e se está atacando. No treino, o
   próprio aparelho roda (sem prêmio).
   Medidas em quadros. Tempo em milissegundos.
   ===================================================================== */
import { bloqueados, cenario, sorteio as sorte } from './cenarios.js';

export const SV = {
  W: 44,
  H: 32,
  vagas: 10,
  vida: 160,
  andarMin: 4,
  vel: 4.2,
  golpe: 0.85, // o passo enquanto golpeia: era 0,55 e o herói andava aos trancos
  raio: 0.34,
  contagem: 5000,
  duracao: 4 * 60e3,
  selosDia: 6, // selos por dia, na conta toda
};
/* dano, alcance, intervalo entre golpes */
export const SV_ARMAS = {
  punho: { n: 'Punhos', dano: 7, alc: 1.15, cd: 550 },
  adaga: { n: 'Adaga', dano: 13, alc: 1.25, cd: 420 },
  espada: { n: 'Espada', dano: 21, alc: 1.55, cd: 640 },
  lanca: { n: 'Lança', dano: 19, alc: 2.3, cd: 760 },
  machado: { n: 'Machado', dano: 33, alc: 1.45, cd: 1000 },
  arco: { n: 'Arco', dano: 14, alc: 7, cd: 880 },
};
export const SV_ARMADURAS = [
  { n: 'Sem armadura', tira: 0 },
  { n: 'Couro', tira: 0.2 },
  { n: 'Ferro', tira: 0.35 },
];
const POCAO = 60;
const BOTS = ['Lobo Cinza', 'Corvo', 'Javali', 'Raposa', 'Víbora', 'Coruja', 'Texugo', 'Lince', 'Urutu', 'Carcará'];
const CLASSES = ['guerreiro', 'guardiao', 'arqueira', 'mago', 'sacerdotisa', 'necromante', 'monge', 'invocador'];

/* o mapa: mesmo desenho para o mesmo número */
export const svCenario = semente => cenario(semente, { tema: 'bosque', W: SV.W, H: SV.H, modo: 'arena' });

/* para onde o corpo olha. Na diagonal, continua como estava: sem isso ele ficava virando de um lado para o outro */
export const olhaPara = (dx, dy, dir) => {
  const a = Math.abs(dx),
    b = Math.abs(dy);
  if (a > b * (dir > 1 ? 0.75 : 1.33)) return dx < 0 ? 2 : 3;
  return dy < 0 ? 1 : 0;
};
/* posição que veio do jogo (px, py): só números de verdade */
const lugar = c => (Number.isFinite(c.px) && Number.isFinite(c.py) ? [c.px, c.py] : null);

export class Sobrevivencia {
  /* segredo = número que o servidor não conta a ninguém. A semente vai para o jogo (o mapa sai dela); se os sorteios saíssem dela
     também, daria para calcular onde a área vai fechar */
  constructor(semente, segredo) {
    this.semente = semente;
    this.R = sorte(segredo || semente + 7);
    this.mapa();
    this.P = new Map();
    this.I = new Map();
    this.ni = 1;
    this.ev = [];
    this.fim = null;
  }

  mapa() {
    this.C = svCenario(this.semente);
    this.bloq = bloqueados(this.C.O, SV.W);
  }

  entra(id, nome, cls, bot) {
    this.P.set(id, {
      id,
      nome,
      cls,
      bot: bot ? 1 : 0,
      x: 0,
      y: 0,
      hp: SV.vida,
      arma: 'punho',
      arm: 0,
      pot: 0,
      dx: 0,
      dy: 0,
      at: 0,
      dir: 0,
      cd: 0,
      golpe: 0,
      vivo: 1,
      pos: 0,
      abates: 0,
      dano: 0,
      mexeu: 0,
    });
  }

  /* completa as vagas, espalha todos em roda e põe os itens */
  inicia(t) {
    let b = 0;
    while (this.P.size < SV.vagas) {
      this.entra(-1 - b, BOTS[b % BOTS.length], CLASSES[(this.R() * CLASSES.length) | 0], 1);
      b++;
    }
    const L = [...this.P.values()].sort(() => this.R() - 0.5),
      cx = SV.W / 2,
      cy = SV.H / 2;
    L.forEach((p, i) => {
      const a = (i / L.length) * 6.2832;
      [p.x, p.y] = this.livre(cx + Math.cos(a) * 17, cy + Math.sin(a) * 12);
    });
    const poe = (k, x, y) => {
      const [a, c] = this.livre(x, y);
      this.I.set(this.ni, { id: this.ni, k, x: a, y: c });
      this.ni++;
    };
    /* as melhores no meio; as simples espalhadas */
    for (const k of ['machado', 'lanca', 'arco', 'ferro', 'ferro', 'pocao', 'pocao'])
      poe(k, cx + (this.R() - 0.5) * 8, cy + (this.R() - 0.5) * 6);
    for (const k of [
      'adaga',
      'adaga',
      'adaga',
      'adaga',
      'espada',
      'espada',
      'espada',
      'lanca',
      'lanca',
      'arco',
      'arco',
      'machado',
      'couro',
      'couro',
      'couro',
      'couro',
      'couro',
      'ferro',
      'pocao',
      'pocao',
      'pocao',
      'pocao',
      'pocao',
      'pocao',
    ])
      poe(k, 3 + this.R() * (SV.W - 6), 3 + this.R() * (SV.H - 6));
    this.t0 = t + SV.contagem;
    this.t = this.t0;
    this.zx = cx + (this.R() - 0.5) * 12;
    this.zy = cy + (this.R() - 0.5) * 8;
    this.cx = cx;
    this.cy = cy;
    this.raio = 30;
  }

  solido(x, y) {
    return x < 1 || y < 1 || x >= SV.W - 1 || y >= SV.H - 1 || this.bloq.has((x | 0) + (y | 0) * SV.W);
  }
  cabe(x, y) {
    const r = SV.raio;
    return !(
      this.solido(x - r, y - r) ||
      this.solido(x + r, y - r) ||
      this.solido(x - r, y + r) ||
      this.solido(x + r, y + r)
    );
  }
  livre(x, y) {
    for (let d = 0; d < 8; d += 0.5)
      for (let a = 0; a < 6.28; a += 0.8) {
        const X = x + Math.cos(a) * d,
          Y = y + Math.sin(a) * d;
        if (this.cabe(X, Y)) return [X, Y];
      }
    return [SV.W / 2, SV.H / 2];
  }

  /* c = { x, y: para onde anda (-1 a 1), a: atacando, p: beber poção } */
  comando(id, c) {
    const p = this.P.get(id);
    if (!p || !p.vivo) return;
    let x = Number.isFinite(+c.x) ? Math.max(-1, Math.min(1, +c.x)) : 0,
      y = Number.isFinite(+c.y) ? Math.max(-1, Math.min(1, +c.y)) : 0;
    const n = Math.hypot(x, y);
    if (n > 1) {
      x /= n;
      y /= n;
    }
    const at = c.a ? 1 : 0;
    /* quando foi a última vez que a pessoa fez algo diferente (o jogo repete o mesmo comando sozinho) */
    if (x !== p.dx || y !== p.dy || at !== p.at || c.p) p.mudou = this.t;
    p.dx = x;
    p.dy = y;
    p.at = at;
    this.mostra(p, c);
    if (c.p) this.bebe(p);
  }
  /* v158: o jogo diz onde o herói está na tela e o servidor leva a pessoa até lá, andando: mesma velocidade, mesmas paredes.
     Assim ninguém é puxado de volta ao parar ou virar. Mentir a posição não adianta: o passo é o mesmo para todos */
  mostra(p, c) {
    if (!(p.nq > this.t)) p.q = lugar(c);
  }
  /* um passo de uma pessoa. vai(x, y) tenta andar até ali */
  passoDe(p, vel, dt, vai = (x, y) => this.anda(p, x, y)) {
    /* alguma regra mudou a pessoa de lugar (portal, mesa, queda): o que o jogo ainda mandar do lugar velho não vale */
    if (p.ax != null && Math.hypot(p.x - p.ax, p.y - p.ay) > 0.05) {
      p.q = null;
      p.nq = this.t + 500;
    }
    const x0 = p.x,
      y0 = p.y;
    if (p.q && Math.hypot(p.q[0] - x0, p.q[1] - y0) > 2.5) p.q = null;
    p.folga = Math.min((p.folga || 0) + vel * dt * 1.08, vel * 0.25);
    if (!p.q) {
      if (p.dx || p.dy) vai(x0 + p.dx * vel * dt, y0 + p.dy * vel * dt);
      p.folga = 0;
    } else {
      let d = Math.hypot(p.q[0] - x0, p.q[1] - y0),
        n = Math.min(d, p.folga);
      while (n > 0.004) {
        const s = Math.min(n, 0.12),
          ax = p.x,
          ay = p.y;
        vai(ax + ((p.q[0] - ax) / d) * s, ay + ((p.q[1] - ay) / d) * s);
        const foi = Math.hypot(p.x - ax, p.y - ay);
        p.folga -= foi;
        n -= s;
        if (foi < 0.002) break;
        d = Math.hypot(p.q[0] - p.x, p.q[1] - p.y);
        if (d < 0.004) break;
      }
    }
    p.ax = p.x;
    p.ay = p.y;
    const foi = Math.hypot(p.x - x0, p.y - y0) > 0.01;
    if (p.dx || p.dy) p.dir = olhaPara(p.dx, p.dy, p.dir);
    return p.dx || p.dy || foi ? 1 : 0;
  }
  bebe(p) {
    if (p.vivo && p.pot > 0 && p.hp < SV.vida) {
      p.pot--;
      p.hp = Math.min(SV.vida, p.hp + POCAO);
      this.ev.push(['cura', p.id]);
    }
  }

  anda(p, x, y) {
    const ax = p.x,
      ay = p.y;
    if (this.cabe(x, p.y)) p.x = x;
    if (this.cabe(p.x, y)) p.y = y;
    p.andado = (p.andado || 0) + Math.hypot(p.x - ax, p.y - ay);
    /* só conta como quem jogou quem andou de verdade */
    if (p.andado >= SV.andarMin) p.mexeu = 1;
  }

  ve(a, b) {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 3);
    for (let i = 1; i < n; i++) if (this.solido(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)) return false;
    return true;
  }

  alvo(p, alc) {
    let m = null,
      d = alc + 0.01;
    for (const q of this.P.values()) {
      if (q === p || !q.vivo) continue;
      const k = Math.hypot(q.x - p.x, q.y - p.y);
      if (k < d && this.ve(p, q)) {
        m = q;
        d = k;
      }
    }
    return m;
  }

  fere(q, v, de) {
    q.hp -= v;
    if (de) de.dano += Math.min(v, q.hp + v);
    if (q.hp > 0 || !q.vivo) return;
    q.hp = 0;
    q.vivo = 0;
    q.ate = this.t;
    q.pos = [...this.P.values()].filter(z => z.vivo).length + 1;
    if (de) de.abates++;
    /* deixa no chão o que carregava */
    const larga = k => {
      this.I.set(this.ni, { id: this.ni, k, x: q.x + (this.R() - 0.5), y: q.y + (this.R() - 0.5) });
      this.ev.push(['item', this.ni, k, this.I.get(this.ni).x, this.I.get(this.ni).y]);
      this.ni++;
    };
    if (q.arma !== 'punho') larga(q.arma);
    if (q.arm) larga(q.arm === 2 ? 'ferro' : 'couro');
    if (q.pot) larga('pocao');
    this.ev.push(['caiu', q.id, de ? de.id : null, q.pos]);
  }

  pega(p) {
    for (const it of this.I.values()) {
      if (Math.hypot(it.x - p.x, it.y - p.y) > 0.8) continue;
      if (SV_ARMAS[it.k]) {
        /* só troca por arma mais forte (dano por segundo, e o alcance conta) */
        const nota = k => (SV_ARMAS[k].dano / SV_ARMAS[k].cd) * (1 + SV_ARMAS[k].alc / 6);
        if (nota(it.k) <= nota(p.arma)) continue;
        p.arma = it.k;
      } else if (it.k === 'pocao') {
        if (p.pot >= 2) continue;
        p.pot++;
      } else {
        const a = it.k === 'ferro' ? 2 : 1;
        if (p.arm >= a) continue;
        p.arm = a;
      }
      this.I.delete(it.id);
      this.ev.push(['pegou', it.id, p.id, it.k]);
    }
  }

  /* os bots: fogem da área fechada, procuram item e brigam com quem chega perto */
  pensa(p, t) {
    if (t < (p.pensa || 0)) return;
    p.pensa = t + 250 + this.R() * 200;
    const A = SV_ARMAS[p.arma],
      cedo = t - this.t0 < 45e3,
      perto = this.alvo(p, cedo ? (p.arma === 'punho' ? 1.4 : 2.8) : p.arma === 'punho' ? 3 : 7);
    let tx = null,
      ty = null;
    p.at = 0;
    if (p.hp < 55) this.bebe(p);
    if (Math.hypot(p.x - this.cx, p.y - this.cy) > this.raio - 2) {
      tx = this.cx;
      ty = this.cy;
      p.at = perto ? 1 : 0;
    } else if (perto && (p.arma !== 'punho' || Math.hypot(perto.x - p.x, perto.y - p.y) < 2)) {
      const d = Math.hypot(perto.x - p.x, perto.y - p.y);
      p.at = this.R() < 0.75 ? 1 : 0;
      if (p.hp < 30 && perto.hp > p.hp) {
        tx = p.x * 2 - perto.x;
        ty = p.y * 2 - perto.y;
      } else if (d > A.alc * 0.85) {
        tx = perto.x;
        ty = perto.y;
      }
    } else {
      let d = 1e9;
      for (const it of this.I.values()) {
        const util = SV_ARMAS[it.k]
          ? p.arma === 'punho' || (p.arma === 'adaga' && it.k !== 'adaga')
          : it.k === 'pocao'
            ? p.pot < 2
            : p.arm < (it.k === 'ferro' ? 2 : 1);
        const k = Math.hypot(it.x - p.x, it.y - p.y);
        if (util && k < d) {
          d = k;
          tx = it.x;
          ty = it.y;
        }
      }
      if (tx == null) {
        /* no começo anda à toa; depois vai atrás dos outros */
        let q = t - this.t0 > 75e3 ? this.alvo(p, 40) : null;
        if (!q) {
          if (!p.rumo || Math.hypot(p.rumo.x - p.x, p.rumo.y - p.y) < 2 || this.R() < 0.03)
            p.rumo = {
              x: this.cx + (this.R() - 0.5) * Math.min(30, this.raio),
              y: this.cy + (this.R() - 0.5) * Math.min(22, this.raio),
            };
          q = p.rumo;
        } else p.at = 1;
        tx = q.x;
        ty = q.y;
      }
    }
    if (tx == null) {
      p.dx = p.dy = 0;
      return;
    }
    let a = Math.atan2(ty - p.y, tx - p.x);
    /* desvia de obstáculo: se não andou desde a última vez, vira */
    if (p.ux != null && Math.hypot(p.x - p.ux, p.y - p.uy) < 0.25 && (p.dx || p.dy))
      p.vira = (this.R() < 0.5 ? -1 : 1) * 1.7;
    else if (this.R() < 0.5) p.vira = 0;
    p.ux = p.x;
    p.uy = p.y;
    a += p.vira || 0;
    p.dx = Math.cos(a) * 0.9;
    p.dy = Math.sin(a) * 0.9;
  }

  /* um passo da luta. t = agora */
  passo(t) {
    if (this.fim || t < this.t0) {
      this.t = Math.max(this.t0, t);
      return;
    }
    const dt = Math.min(0.25, (t - this.t) / 1000);
    this.t = t;
    const k = Math.min(1, (t - this.t0) / (SV.duracao - 30e3));
    this.raio = 30 - 28 * k;
    this.cx = SV.W / 2 + (this.zx - SV.W / 2) * k;
    this.cy = SV.H / 2 + (this.zy - SV.H / 2) * k;
    const vivos = () => [...this.P.values()].filter(p => p.vivo);
    for (const p of vivos()) {
      if (!p.vivo) continue;
      if (p.bot) this.pensa(p, t);
      const lento = p.golpe > t ? SV.golpe : 1;
      if (!p.bot) p.anda = this.passoDe(p, SV.vel * lento, dt);
      else if (p.dx || p.dy) {
        this.anda(p, p.x + p.dx * SV.vel * lento * dt, p.y + p.dy * SV.vel * lento * dt);
        p.dir = Math.abs(p.dx) > Math.abs(p.dy) ? (p.dx < 0 ? 2 : 3) : p.dy < 0 ? 1 : 0;
      }
      this.pega(p);
      if (p.at && t >= p.cd) {
        const A = SV_ARMAS[p.arma],
          q = this.alvo(p, A.alc);
        if (q) {
          p.cd = t + A.cd;
          p.golpe = t + 260;
          p.dir = Math.abs(q.x - p.x) > Math.abs(q.y - p.y) ? (q.x < p.x ? 2 : 3) : q.y < p.y ? 1 : 0;
          this.ev.push(['golpe', p.id, q.id, p.arma]);
          this.fere(q, A.dano * (p.bot ? (q.bot ? 0.55 : 0.75) : 1) * (1 - SV_ARMADURAS[q.arm].tira), p);
        }
      }
      if (p.vivo && Math.hypot(p.x - this.cx, p.y - this.cy) > this.raio) this.fere(p, (8 + 22 * k) * dt, null);
    }
    const L = vivos(),
      gente = L.filter(p => !p.bot).length;
    /* acaba com um só de pé, no fim do tempo ou quando não sobra ninguém de verdade */
    if (L.length <= 1 || t - this.t0 >= SV.duracao || (!gente && !this.sozinhos)) this.acaba(L);
  }

  acaba(L) {
    L.sort((a, b) => b.hp - a.hp || b.abates - a.abates).forEach((p, i) => (p.pos = i + 1));
    this.fim = [...this.P.values()]
      .sort((a, b) => a.pos - b.pos)
      .map(p => ({
        id: p.id,
        nome: p.nome,
        pos: p.pos,
        abates: p.abates,
        bot: p.bot,
        mexeu: p.mexeu,
        seg: Math.max(0, ((p.ate || this.t) - this.t0) / 1000),
      }));
  }

  /* o que muda a cada envio */
  foto() {
    const r = v => Math.round(v * 100) / 100;
    return {
      z: [r(this.cx), r(this.cy), r(this.raio)],
      p: [...this.P.values()].map(p => [
        p.id,
        r(p.x),
        r(p.y),
        Math.ceil(p.hp),
        p.arma,
        p.arm,
        p.pot,
        p.dir,
        p.anda || p.dx || p.dy ? 1 : 0,
        p.vivo,
      ]),
      e: this.ev.splice(0),
    };
  }
}

/* prêmio por colocação: quantas vezes o rendimento normal de um evento (pelo tempo que ficou de pé) e os selos */
export function svPremio(pos) {
  if (pos === 1) return { vezes: 2, selos: 6 };
  if (pos <= 3) return { vezes: 1.5, selos: 4 };
  if (pos <= 6) return { vezes: 1.2, selos: 2 };
  return { vezes: 1, selos: 1 };
}
