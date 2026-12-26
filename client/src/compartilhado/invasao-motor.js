/* =====================================================================
   MOTOR DA INVASÃO — módulo usado pelo servidor (src/worker.js) e, quando
   o jogo roda sem servidor, pelo próprio navegador (js/game/invasao.js).
   Não desenha nada: só decide onde estão os monstros, a vida deles, a
   defesa da praça, as ondas e quem ajudou.
   ===================================================================== */
export const INV = {
  cidade: 'aurora',
  centro: [120, 117],
  area: [107, 96, 133, 128],
  dur: 9 * 60e3,
  portas: [
    [108, 117],
    [132, 117],
    [120, 127],
    [114, 127],
    [127, 127],
    [108, 110],
    [132, 110],
  ],
  ondas: [
    { n: 'Bando de goblins', L: ['goblin', 'kobold', 'goblin', 'orc'], q: 7, hp: 7 },
    { n: 'Mortos que andam', L: ['esqueleto', 'zumbi', 'esqueleto', 'mumia'], q: 9, hp: 10 },
    { n: 'Feras das trevas', L: ['lobo_cinza', 'gargula', 'lobo_alfa', 'demonio'], q: 10, hp: 14 },
    { n: 'O general da invasão', L: ['orc', 'demonio'], q: 6, hp: 14, chefe: 'balrog', chp: 150 },
  ],
};
const R = L => L[Math.floor(Math.random() * L.length)],
  D = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
export class Invasao {
  /* envia(o) manda para quem está na cidade; gente() devolve [{ id, name, x, y }]; acaba(r) recebe o resultado */
  constructor(envia, gente, acaba, t = Date.now()) {
    Object.assign(this, {
      envia,
      gente,
      acaba,
      M: new Map(),
      seq: 0,
      onda: 0,
      defesa: 100,
      dano: new Map(),
      t0: t + 8000,
      fim: t + 8000 + INV.dur,
      prox: t + 8000,
      over: 0,
      pico: 1,
    });
  }
  pub(t = Date.now()) {
    return {
      onda: this.onda,
      de: INV.ondas.length,
      n: this.onda ? INV.ondas[this.onda - 1].n : 'Eles estão chegando!',
      defesa: Math.max(0, Math.round(this.defesa)),
      falta: Math.max(0, (this.onda ? this.fim : this.t0) - t),
      M: [...this.M.values()].map(m => [
        m.id,
        m.key,
        m.x,
        m.y,
        Math.max(1, Math.round((1000 * m.hp) / m.mhp)),
        m.b ? 1 : 0,
      ]),
    };
  }
  novaOnda(t) {
    const O = INV.ondas[this.onda++],
      g = Math.max(1, this.gente().length);
    this.pico = Math.max(this.pico, g);
    const n = Math.min(26, Math.round(O.q * (1 + (g - 1) * 0.45))),
      k = 1 + Math.min(1.2, (g - 1) * 0.12);
    for (let i = 0; i < n; i++) this.cria(R(O.L), O.hp * k, 0);
    if (O.chefe) this.cria(O.chefe, O.chp * (1 + (g - 1) * 0.8), 1);
    this.envia({ t: 'iv', k: 'onda', onda: this.onda, n: O.n, chefe: O.chefe || '' });
  }
  cria(key, hp, b) {
    const p = b ? [120, 126] : R(INV.portas),
      id = ++this.seq;
    this.M.set(id, {
      id,
      key,
      b,
      hp,
      mhp: hp,
      x: p[0] + Math.floor(Math.random() * 3) - 1,
      y: p[1] + Math.floor(Math.random() * 3) - 1,
      p: 0,
    });
  }
  passo(t = Date.now()) {
    // chamado a cada 500 ms
    if (this.over) return;
    const G = this.gente(),
      [cx, cy] = INV.centro;
    if (!this.M.size && t >= this.prox) {
      if (this.onda >= INV.ondas.length) return this.encerra(true, t);
      if (!this.espera) {
        this.espera = 1;
        this.prox = t + (this.onda ? 5000 : 0);
        if (this.onda) return this.envia({ t: 'iv', k: 'est', ...this.pub(t) });
      }
      if (t >= this.prox) {
        this.espera = 0;
        this.novaOnda(t);
      }
    }
    const ocup = new Set([...this.M.values()].map(m => m.x + ',' + m.y));
    for (const m of this.M.values()) {
      if (t < (m.pt || 0)) continue;
      m.pt = t + (m.b ? 1100 : 750 + Math.random() * 350);
      const alvo = G.filter(g => D(g, m) <= (m.b ? 9 : 6)).sort((a, b) => D(a, m) - D(b, m))[0],
        tx = alvo ? alvo.x : cx,
        ty = alvo ? alvo.y : cy,
        d = Math.max(Math.abs(tx - m.x), Math.abs(ty - m.y));
      if (!alvo && d <= 4) {
        this.defesa -= m.b ? 2.4 : 0.55;
        m.bate = 1;
        continue;
      }
      m.bate = 0;
      if (d <= 1) continue;
      const dx = Math.sign(tx - m.x),
        dy = Math.sign(ty - m.y),
        op = (
          Math.abs(tx - m.x) >= Math.abs(ty - m.y)
            ? [
                [dx, 0],
                [0, dy],
              ]
            : [
                [0, dy],
                [dx, 0],
              ]
        ).concat([
          [Math.random() < 0.5 ? 1 : -1, 0],
          [0, Math.random() < 0.5 ? 1 : -1],
        ]);
      for (const [a, b] of op) {
        if (!a && !b) continue;
        const X = m.x + a,
          Y = m.y + b,
          [x0, y0, x1, y1] = INV.area;
        if (
          X < x0 ||
          Y < y0 ||
          X > x1 ||
          Y > y1 ||
          ocup.has(X + ',' + Y) ||
          (this.blk && this.blk(X, Y)) ||
          (Math.abs(X - cx) <= 2 && Math.abs(Y - cy) <= 1)
        )
          continue;
        ocup.delete(m.x + ',' + m.y);
        m.x = X;
        m.y = Y;
        ocup.add(X + ',' + Y);
        break;
      }
    }
    if (this.defesa <= 0 || t > this.fim) return this.encerra(false, t);
    this.envia({ t: 'iv', k: 'est', ...this.pub(t) });
  }
  /* golpe de um jogador, em múltiplos do ataque dele */
  golpe(uid, name, id, d, t = Date.now()) {
    const m = this.M.get(id);
    if (!m || this.over || !(d > 0)) return;
    const q = this.dano.get(uid) || { n: name, d: 0, k: 0 };
    q.n = name;
    const v = Math.min(d, m.hp);
    q.d += v;
    this.dano.set(uid, q);
    m.hp -= d;
    if (m.hp <= 0) {
      q.k++;
      this.M.delete(id);
      this.envia({ t: 'iv', k: 'morre', id, por: uid });
    }
  }
  encerra(win, t) {
    if (this.over) return;
    this.over = 1;
    const L = [...this.dano].map(([id, q]) => ({ id, n: q.n, d: q.d, k: q.k })).sort((a, b) => b.d - a.d),
      tot = L.reduce((a, q) => a + q.d, 0) || 1;
    this.acaba({
      win,
      L: L.map(q => ({ ...q, d: Math.round((100 * q.d) / tot) })),
      defesa: Math.max(0, Math.round(this.defesa)),
      onda: this.onda,
      tempo: Math.max(0, t - this.t0),
    });
  }
}
/* próxima invasão: horas em "HH:MM" no fuso de Brasília (UTC−3, sem horário de verão) */
export function proxInvasao(horas, t = Date.now()) {
  let b = null;
  for (const h of horas) {
    const [H, M] = h.split(':').map(Number),
      d = new Date(t - 3 * 36e5);
    let q = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), H, M) + 3 * 36e5;
    if (q <= t + 500) q += 864e5;
    if (b == null || q < b) b = q;
  }
  return b;
}
export const horasOk = L =>
  [
    ...new Set(
      (Array.isArray(L) ? L : String(L || '').split(/[,;\s]+/))
        .map(s => String(s).trim().replace('h', ':'))
        .map(s => (/^\d{1,2}:?$/.test(s) ? s.replace(':', '') + ':00' : s))
        .filter(s => /^([01]?\d|2[0-3]):[0-5]\d$/.test(s))
        .map(s => s.padStart(5, '0')),
    ),
  ]
    .sort()
    .slice(0, 8);
