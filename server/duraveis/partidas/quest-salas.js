/* Salas de desafio das quests: placas, reflexos e o que cada sala faz por passo. */
import { pick, rnd } from '../../comum/numeros.js';
import { PERIGO_Q } from '../../regras.js';

const NOVAS = new Set(['paginas', 'palco', 'segue', 'alavancas', 'vagoes']);
const perto = (p, x, y, r) => Math.hypot(p.x - x, (p.y - y) / 0.8) <= r + 0.35;

/* métodos de Partidas */
export const QuestSalas = {
  /* n lugares da sala, cada um longe dos outros */
  espalha(I, n, longe = 0, L = []) {
    const fora = L.length;
    for (let i = 0; i < n; i++) {
      let c,
        k = 0;
      do c = this.vaga(I, I.reg, longe);
      while (++k < 60 && L.some(([x, y]) => Math.hypot(x - c[0], y - c[1]) < (k < 40 ? 5 : 3)));
      L.push(c);
    }
    return L.slice(fora);
  },
  salaAbre(I, t) {
    const E = I.Q.etapas[I.et],
      q = (I.q = { t0: t, n: 0, mv: t + 5000, nas: t + 500, vez: 0 }),
      espalha = n => this.espalha(I, n);
    this.allIn(I, { t: 'xo', k: 'sala', n: I.et, tipo: E.t }); // antes das placas e dos braseiros: o aviso limpa a sala na tela
    if (E.t === 'alvos') {
      q.falta = Math.round(E.n * (1 + 0.2 * (I.P.size - 1)));
      q.tot = q.falta;
      const L = espalha(q.falta);
      this.chama(
        I,
        L.map(([x, y], i) => ({
          k: E.alvo,
          nome: E.nome,
          t: 'alvo',
          hp: E.hp,
          x,
          y,
          choca: E.choca ? t + (E.choca + i * 5) * 1000 : 0,
        })),
      );
    }
    if (E.t === 'placas') {
      q.L = espalha(E.n);
      q.i = 0;
      q.mostra = t;
      this.placas(I, t);
    }
    if (E.t === 'fogo') {
      q.L = espalha(E.n).map(([x, y]) => [x, y, 0]);
      this.allIn(I, { t: 'xo', k: 'braseiros', L: q.L });
    }
    if (E.t === 'reflexo') this.reflexos(I, t);
    if (NOVAS.has(E.t)) this.desafioAbre(I, t, espalha);
    I.suja = 1;
  },
  /* o que está no chão da sala, para quem voltou da queda de conexão ver as placas e os braseiros */
  salaAgora(I) {
    const E = I.Q.etapas[I.et],
      q = I.q;
    if (E.t === 'placas') return { k: 'placas', L: q.L, ord: q.ord, ok: q.ord.slice(0, q.i) };
    if (E.t === 'fogo') return { k: 'braseiros', L: q.L, s: E.s };
    if (NOVAS.has(E.t)) return this.desafioFoto(I);
  },
  placas(I, t) {
    const q = I.q,
      O = q.L.map((_, i) => i).sort(() => Math.random() - 0.5);
    q.ord = O;
    q.i = 0;
    q.livre = t + 700 + O.length * 620;
    q.pis = {};
    this.allIn(I, { t: 'xo', k: 'placas', L: q.L, ord: O });
  },
  reflexos(I, t) {
    const E = I.Q.etapas[I.et],
      q = I.q,
      L = [];
    for (const s of [...I.sv.values()]) this.svMorre(I, s);
    for (let i = 0; i < E.n; i++) {
      const [x, y] = this.vaga(I, I.reg, 3);
      L.push({ k: E.alvo, nome: E.nome, t: i ? 'falso' : 'vero', hp: i ? 0.6 : E.hp, x, y });
    }
    q.fim = t + (E.tempo || 22) * 1000;
    this.chama(
      I,
      L.sort(() => Math.random() - 0.5),
    );
  },
  /* monta o perigo do lugar em cima do piso da sala que está valendo */
  lugar(I, V, L, t) {
    const G = I.reg,
      cy = (G.y0 + G.y1) / 2,
      o = { viva: L.viva, pg: L.viva ? {} : undefined },
      alvo = V.slice().sort(() => Math.random() - 0.5);
    if (L.t === 'c')
      Object.assign(o, {
        r: L.r,
        c: Array.from({ length: L.q }, (_, i) => (i < 2 && alvo[i] ? [alvo[i].x, alvo[i].y] : this.vaga(I, G, 0))),
      });
    if (L.t === 'f') {
      /* faixas de 4 quadros que não se encostam: sempre sobra lugar entre elas */
      const C = [4, 10, 16, 22, 28].sort(() => Math.random() - 0.5).slice(0, L.q);
      o.f = C.map(a => [0, a, a + 4]);
      /* faixas deitadas: uma na metade de cima da sala e, se forem duas, outra na de baixo */
      for (let i = 0; i < (L.h || 0); i++) {
        const y =
          L.h > 1 ? G.y0 + 1 + i * 8 + Math.floor(Math.random() * 5) : G.y0 + 2 + Math.floor(Math.random() * 10);
        o.f.push([1, y, y + 3]);
      }
    }
    if (L.t === 'l')
      o.l = Array.from({ length: L.q }, (_, i) => {
        const p = i ? this.vaga(I, G, 0) : [alvo[0].x, alvo[0].y];
        return [p[0], p[1], Math.round(rnd(0, 3.14) * 100) / 100];
      });
    if (L.t === 'meia') o.meia = Math.random() < 0.5 ? -1 : 1;
    if (L.t === 'gira') Object.assign(o, { a: rnd(0, 3.14), gira: Math.random() < 0.5 ? 0.5 : -0.5, cy });
    if (L.t === 'parado') Object.assign(o, { r: L.r, c: V.map(p => [p.x, p.y]) });
    if (L.t === 'espelho') Object.assign(o, { r: L.r, c: V.map(p => [37 - p.x, p.y]) });
    Object.assign(o, this.perigoNovo(I, V, L));
    this.ev(I, 'lugar', L.dur, o, t);
  },
  salaTick(I, V, t) {
    const E = I.Q.etapas[I.et],
      q = I.q,
      mobs = [...I.sv.values()].filter(s => s.t === 'mob').length,
      s = Math.floor((t - q.t0) / 1000);
    let ob = '',
      fim = false;
    const nasce = G => {
        if (t < q.nas || !E.k) return;
        q.nas = t + 900;
        const [x, y] = this.vaga(I, G || I.reg, 4),
          k = pick(E.k),
          lon = ['elemental_gelo', 'elemental_fogo', 'observador', 'sapo'].includes(k);
        this.chama(I, [
          {
            k,
            hp: (E.hp || 1.2) * (I.fo || 1),
            f: E.f || 1,
            alc: lon ? 5 : 1,
            cd: lon ? 2300 : 1700,
            mv: 430 + Math.random() * 160,
            x,
            y,
          },
        ]);
      },
      vivos = Math.round((E.vivos || 0) * (1 + 0.3 * (I.P.size - 1)));
    if (NOVAS.has(E.t)) [ob, fim] = this.desafioPasso(I, V, t, { nasce, mobs, vivos });
    if (E.t === 'onda') {
      const tot = Math.round(E.n * (1 + 0.35 * (I.P.size - 1)));
      q.sai = q.sai || 0;
      if (q.sai < tot && mobs < vivos && t >= q.nas) {
        nasce();
        q.sai++;
      }
      /* conta de novo: o que acabou de nascer também falta. A conta subia e descia a cada monstro */
      const f = tot - q.sai + [...I.sv.values()].filter(z => z.t === 'mob').length;
      ob = `Vença os monstros: ${tot - f}/${tot}`;
      fim = f <= 0;
    }
    if (E.t === 'alvos') {
      const A = [...I.sv.values()].filter(z => z.t === 'alvo');
      for (const z of A)
        if (z.choca && t > z.choca) {
          this.svMorre(I, z);
          this.allIn(I, { t: 'xo', k: 'chocou', at: [z.x, z.y] });
          this.chama(
            I,
            [0, 1].map(i => ({ k: pick(E.k), hp: 2.2, f: E.f * 1.25, cd: 1500, mv: 400, x: z.x + i, y: z.y })),
          );
        }
      /* acabou o último alvo, para de chegar gente. Com ovo que choca a sala só termina sem monstro nenhum, e como sempre nascia
         outro no lugar ela não terminava nunca */
      if (A.length && mobs < vivos) nasce();
      ob = A.length
        ? `Destrua: ${E.nome} (${A.length === 1 ? 'falta' : 'faltam'} ${A.length})`
        : `Vença os que sobraram: ${mobs}`;
      fim = !A.length && (!E.choca || !mobs);
    }
    if (E.t === 'sobrevive') {
      if (mobs < vivos) nasce();
      ob = `Sobreviva: ${Math.max(0, E.s - s)} s`;
      fim = s >= E.s;
    }
    if (E.t === 'fogo') {
      if (mobs < vivos) nasce();
      if (t - (q.fr || 0) > 1000) {
        q.fr = t;
        this.fere(
          I,
          V.filter(p => !q.L.some(([x, y, c]) => perto(p, x, y, c >= E.s ? 3 : 2))).map(p => [p, E.frio / I.C.dano]),
          'frio',
        );
        for (const b of q.L)
          if (b[2] < E.s && V.some(p => perto(p, b[0], b[1], 1.8))) {
            b[2]++;
            this.allIn(I, { t: 'xo', k: 'braseiros', L: q.L, s: E.s });
          }
      }
      const f = q.L.filter(b => b[2] < E.s).length;
      ob = `Acenda os braseiros: ${q.L.length - f}/${q.L.length}`;
      fim = !f;
    }
    if (E.t === 'placas') {
      if (mobs < vivos) nasce();
      if (t > q.livre)
        q.L.forEach(([x, y], i) => {
          const em = V.some(p => Math.abs(p.x - x) <= 0.9 && Math.abs(p.y - y) <= 0.9);
          if (t <= q.livre) return; // outra pessoa errou neste instante: a ordem já é outra
          if (em && !q.pis[i]) {
            q.pis[i] = 1;
            if (q.ord[q.i] === i) {
              q.i++;
              this.allIn(I, { t: 'xo', k: 'placa', i, ok: 1 });
            } else if (!q.ord.slice(0, q.i).includes(i)) {
              this.allIn(I, { t: 'xo', k: 'placa', i, ok: 0 });
              this.fere(
                I,
                V.map(p => [p, 0.3]),
                'placas',
              );
              this.placas(I, t + 900);
              /* quem continua parado em cima de uma placa precisa sair e pisar de novo: errava duas vezes sem se mexer */
              q.L.forEach(([a, b], j) => {
                if (V.some(p => Math.abs(p.x - a) <= 0.9 && Math.abs(p.y - b) <= 0.9)) q.pis[j] = 1;
              });
            }
          } else if (!em) q.pis[i] = 0;
        });
      if (q.i >= q.L.length) {
        q.vez++;
        if (q.vez < E.vezes) {
          q.L = this.espalha(I, q.L.length, 2); // sorteadas uma a uma, duas podiam cair coladas e não dava para pisar numa só
          this.placas(I, t + 700);
        }
      }
      ob = `Pise na ordem que acendeu: ${q.i}/${q.L.length} · sequência ${Math.min(E.vezes, q.vez + 1)} de ${E.vezes}`;
      fim = q.vez >= E.vezes;
    }
    if (E.t === 'reflexo') {
      const L = [...I.sv.values()];
      if (!L.some(z => z.t === 'vero')) {
        q.vez++;
        if (q.vez < E.vezes) this.reflexos(I, t);
        else fim = true;
      } else {
        const f = L.filter(z => z.t === 'falso').length;
        if (q.nf != null && f < q.nf && q.fv === q.vez) {
          this.fere(
            I,
            V.map(p => [p, 0.28]),
            'reflexo',
          );
          this.allIn(I, { t: 'xo', k: 'falso' });
        }
        q.nf = f;
        q.fv = q.vez;
        if (t > q.fim) {
          this.fere(
            I,
            V.map(p => [p, 0.4]),
            'reflexo',
          );
          this.reflexos(I, t);
          q.nf = null;
        }
      }
      ob = `Bata só no Reflexo que está brilhando: ${q.vez}/${E.vezes} · ${Math.max(0, Math.ceil((q.fim - t) / 1000))} s`;
    }
    if (E.mv && t > q.mv && !fim) {
      q.mv = t + E.cada * 1000 * rnd(0.85, 1.15);
      let k = pick(E.mv);
      if (k === q.uk && E.mv.length > 1) k = pick(E.mv);
      q.uk = k;
      if (k === 'abrigo')
        this.ev(
          I,
          k,
          3600,
          { c: this.abrigos(I, V, 1, { x0: 8, y0: I.reg.y0 + 2, x1: 29, y1: I.reg.y1 - 2 }, 3600), r: 2.4 },
          t,
        );
      else this.golpe(I, k, V, t, 1);
    }
    /* o perigo do próprio lugar: começa 9 s depois que a sala abre e não vem junto de outro igual */
    const L = PERIGO_Q[I.Q.id];
    if (L && !fim && V.length) {
      q.lug = q.lug || t + 9000;
      if (t > q.lug) {
        q.lug = t + L.cada * 1000 * rnd(0.9, 1.15);
        this.lugar(I, V, L, t);
      }
    }
    if (I.ob !== ob) {
      I.ob = ob;
      I.suja = 1;
    }
    if (fim) {
      for (const z of [...I.sv.values()]) this.svMorre(I, z);
      I.ev = [];
      I.q = null;
      I.et++;
      I.ob = I.et < 2 ? 'O portão abriu: siga para a próxima sala' : 'O chefe espera por você';
      I.comeca = t + 800;
      I.suja = 1;
      for (const p of V) p.bg = 1.2;
      this.allIn(I, { t: 'xo', k: 'porta', n: I.et });
    }
  },
};
