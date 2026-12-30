/* Desafios das quests novas (v177): páginas, palco, luz que anda, alavancas e vagões.
   Cada um tem "abre" (monta a sala) e "passo" (chamado 5 vezes por segundo; devolve o texto do objetivo e se acabou). */
const perto = (p, x, y, r) => Math.hypot(p.x - x, (p.y - y) / 0.8) <= r + 0.35,
  em = (p, x, y) => Math.abs(p.x - x) <= 0.9 && Math.abs(p.y - y) <= 0.9,
  VIZ = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
/* os vagões da sala: do fundo para a frente, em quatro pedaços */
const VAGAO = [
  [3, 10],
  [11, 18],
  [19, 26],
  [27, 34],
];

/* métodos de Partidas */
export const QuestDesafios = {
  /* o que está no chão agora: vai para todos quando muda, e para quem volta de uma queda de conexão */
  desafioFoto(I) {
    const E = I.Q.etapas[I.et],
      q = I.q;
    if (E.t === 'paginas') return { k: 'desafio', d: 'paginas', L: q.L, quer: q.quer, n: q.n, tot: E.n };
    if (E.t === 'palco') return { k: 'desafio', d: 'palco', c: q.c, r: E.r, prox: Math.max(0, q.troca - Date.now()) };
    if (E.t === 'segue') return { k: 'desafio', d: 'segue', c: q.c, r: E.r };
    if (E.t === 'alavancas') return { k: 'desafio', d: 'alavancas', L: q.L, s: E.s };
    if (E.t === 'vagoes') return { k: 'desafio', d: 'vagoes', v: VAGAO[q.vg], i: q.vg };
  },
  desafioMostra(I) {
    this.allIn(I, { t: 'xo', ...this.desafioFoto(I) });
  },
  desafioAbre(I, t, espalha) {
    const E = I.Q.etapas[I.et],
      q = I.q;
    if (E.t === 'paginas') {
      /* cada folha tem um símbolo de 0 a 5; sempre existe pelo menos uma do símbolo pedido */
      q.L = espalha(E.L).map(([x, y], i) => [x, y, i % 6]);
      q.quer = Math.floor(Math.random() * Math.min(6, E.L));
      q.pis = {};
    }
    if (E.t === 'palco') {
      q.c = this.vaga(I, I.reg, 0);
      q.troca = t + 9000;
      q.f = 0;
    }
    if (E.t === 'segue') {
      const p = this.vivos(I)[0];
      q.c = p ? [p.x, p.y] : [18, Math.round((I.reg.y0 + I.reg.y1) / 2)];
      q.f = 0;
      q.anda = t + 3500; // tempo de entender antes de a luz sair do lugar
      q.cam = [];
    }
    if (E.t === 'alavancas') q.L = espalha(E.n).map(([x, y]) => [x, y, 0]);
    if (E.t === 'vagoes') {
      q.vg = 0;
      q.sai = 0;
    }
    this.desafioMostra(I);
  },
  /* caminho livre até um lugar sorteado, para a luz nunca atravessar buraco nem parede */
  desafioRota(I, [x0, y0]) {
    const alvo = this.vaga(I, I.reg, 0),
      V = new Map([[x0 + y0 * 64, null]]),
      F = [[x0, y0]];
    for (const [x, y] of F) {
      if (x === alvo[0] && y === alvo[1]) {
        const L = [];
        for (let k = x + y * 64; V.get(k) != null; k = V.get(k)) L.unshift([k % 64, Math.floor(k / 64)]);
        return L;
      }
      for (const [a, b] of VIZ) {
        const k = x + a + (y + b) * 64;
        if (!V.has(k) && y + b >= I.reg.y0 && y + b <= I.reg.y1 && this.livre(I, x + a, y + b)) {
          V.set(k, x + y * 64);
          F.push([x + a, y + b]);
        }
      }
    }
    return [];
  },
  desafioPasso(I, V, t, { nasce, mobs, vivos }) {
    const E = I.Q.etapas[I.et],
      q = I.q,
      passou = Math.min(1000, t - (q.pt || t)) / 1000;
    q.pt = t;
    if (E.t === 'paginas') {
      if (mobs < vivos) nasce();
      q.L.forEach((c, i) => {
        const pisa = V.some(p => em(p, c[0], c[1]));
        if (!pisa) return void (q.pis[i] = 0);
        if (q.pis[i]) return;
        q.pis[i] = 1;
        const certo = c[2] === q.quer;
        this.allIn(I, { t: 'xo', k: 'folha', at: [c[0], c[1]], ok: certo ? 1 : 0 });
        if (certo) q.n++;
        else
          this.fere(
            I,
            V.filter(p => em(p, c[0], c[1])).map(p => [p, 0.25]),
            'placas',
          );
        /* a folha voa para outro canto, e o pedido muda para um símbolo que está na sala */
        [[c[0], c[1]]] = this.espalha(
          I,
          1,
          4,
          q.L.filter(z => z !== c).map(z => [z[0], z[1]]),
        );
        q.pis[i] = 0;
        if (certo) {
          const S = [...new Set(q.L.map(z => z[2]))].filter(z => z !== q.quer);
          q.quer = S[Math.floor(Math.random() * S.length)];
        }
        this.desafioMostra(I);
      });
      return [`Pegue só a página do símbolo pedido: ${Math.min(q.n, E.n)}/${E.n}`, q.n >= E.n];
    }
    if (E.t === 'palco') {
      if (mobs < vivos) nasce();
      const D = V.filter(p => perto(p, q.c[0], q.c[1], E.r));
      /* conta mais rápido com o grupo inteiro na luz, e nunca mais que um segundo por segundo */
      if (V.length) q.f += (passou * D.length) / V.length;
      if (t > q.troca) {
        q.troca = t + E.troca * 1000;
        q.c = this.vaga(I, I.reg, 7);
        this.desafioMostra(I);
      }
      return [`Fique na luz do picadeiro: ${Math.min(E.s, Math.floor(q.f))}/${E.s}`, q.f >= E.s];
    }
    if (E.t === 'segue') {
      if (mobs < vivos) nasce();
      if (t > q.anda) {
        if (!q.cam.length) q.cam = this.desafioRota(I, q.c.map(Math.round));
        const n = q.cam.shift();
        if (n) q.c = n;
        q.anda = t + 1000 / E.v;
        this.allIn(I, { t: 'xo', k: 'luz', c: q.c, ms: Math.round(1000 / E.v) });
      }
      const D = V.filter(p => perto(p, q.c[0], q.c[1], E.r));
      if (V.length) q.f += (passou * D.length) / V.length;
      if (t - (q.esc || t) > 1000 || !q.esc) {
        const primeira = !q.esc;
        q.esc = t;
        if (!primeira)
          this.fere(
            I,
            V.filter(p => !D.includes(p)).map(p => [p, E.dano]),
            'escuro',
          );
      }
      return [`Ande junto com a luz: ${Math.min(E.s, Math.floor(q.f))}/${E.s}`, q.f >= E.s];
    }
    if (E.t === 'alavancas') {
      if (mobs < vivos) nasce();
      if (t - (q.al || 0) >= 500) {
        q.al = t;
        for (const b of q.L)
          if (b[2] < E.s) {
            const tem = V.some(p => perto(p, b[0], b[1], 1.5)),
              a = b[2];
            b[2] = tem ? Math.min(E.s, a + 0.5) : Math.max(0, a - 0.25); // largou antes do fim, ela volta devagar
            if (a !== b[2]) q.mudou = 1;
          }
        if (q.mudou) {
          q.mudou = 0;
          this.desafioMostra(I);
        }
      }
      const f = q.L.filter(b => b[2] < E.s).length;
      return [`Puxe as alavancas: ${q.L.length - f}/${q.L.length}`, !f];
    }
    if (E.t === 'vagoes') {
      const tot = Math.round(E.por * (1 + 0.3 * (I.P.size - 1)));
      if (q.sai < tot && mobs < vivos && t >= q.nas) {
        const [a, b] = VAGAO[q.vg];
        nasce({ ...I.reg, x0: a - 1, x1: b });
        q.sai++;
      }
      const f = tot - q.sai + [...I.sv.values()].filter(z => z.t === 'mob').length;
      if (f <= 0) {
        q.vg++;
        if (q.vg >= VAGAO.length) return ['Todos os vagões livres', true];
        q.sai = 0;
        q.nas = t + 1200;
        this.desafioMostra(I);
      }
      return [`Vagão ${q.vg + 1} de ${VAGAO.length}: ${f > 0 ? `faltam ${f}` : 'siga em frente'}`, false];
    }
    return ['', false];
  },
  /* perigos das quests novas. Devolve a forma ou nada */
  perigoNovo(I, V, L) {
    const G = I.reg;
    if (L.t === 'carro') {
      const Y = [];
      for (let y = G.y0 + 1; y < G.y1; y++) Y.push(y);
      const v = [];
      for (const y of Y.sort(() => Math.random() - 0.5)) {
        if (v.length >= L.q) break;
        if (v.every(([a]) => Math.abs(a - y) >= 4)) v.push([y, Math.random() < 0.5 ? 1 : -1]);
      }
      return { v, vel: Math.round((41 / (L.viva / 1000)) * 100) / 100 };
    }
    if (L.t === 'inverte') return { inv: 1 };
    if (L.t === 'zonas') {
      const X = [2, 13, 24, 36],
        m = Math.round((G.y0 + G.y1) / 2),
        Z = [];
      for (let i = 0; i < 3; i++)
        for (const [a, b] of [
          [G.y0, m],
          [m, G.y1 + 1],
        ])
          Z.push([X[i], a, X[i + 1], b]);
      return { z: Z.sort(() => Math.random() - 0.5).slice(0, L.q) };
    }
  },
};
