/* O Traidor (v146): bonecos para a partida de teste. Usam os mesmos comandos de um jogador e só reparam no que o
   personagem deles vê, então o teste se comporta como uma partida de verdade. */
import { CAS, SELOS, VELAS, castelo, salaDe } from './traidor-castelo.js';
import { TR } from './traidor-motor.js';

const { W, H } = CAS,
  longe = (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
  onde = s => (!s ? 'no corredor' : (/^(Obs|Gra|Jar)/.test(s) ? 'no ' : 'na ') + s),
  um = L => L[(Math.random() * L.length) | 0];

export class Bonecos {
  constructor(m, eu) {
    this.m = m;
    this.eu = eu;
    this.campos = new Map();
    this.B = new Map();
    this.parados = false;
    this.fila = []; // falas da reunião: [quando, quem, texto]
    for (const p of m.gente())
      if (p.id !== eu) this.B.set(p.id, { susp: new Map(), viu: new Map(), sala: '', faz: 0, voto: 0 });
  }
  /* distância de cada quadro até o alvo, para achar o caminho */
  campo(x, y) {
    const k = (x | 0) + (y | 0) * W;
    let d = this.campos.get(k);
    if (d) return d;
    const B = castelo().bloq,
      q = [];
    d = new Int16Array(W * H).fill(-1);
    for (let r = 0; r < 3 && !q.length; r++)
      for (let b = -r; b <= r; b++)
        for (let a = -r; a <= r; a++) {
          const X = (x | 0) + a,
            Y = (y | 0) + b,
            i = X + Y * W;
          if (X < 1 || Y < 1 || X >= W - 1 || Y >= H - 1 || B.has(i) || d[i] === 0) continue;
          d[i] = 0;
          q.push(i);
        }
    for (let h = 0; h < q.length; h++)
      for (const s of [1, -1, W, -W]) {
        const j = q[h] + s;
        if (j >= 0 && j < W * H && d[j] < 0 && !B.has(j)) {
          d[j] = d[q[h]] + 1;
          q.push(j);
        }
      }
    if (this.campos.size > 60) this.campos.delete(this.campos.keys().next().value);
    this.campos.set(k, d);
    return d;
  }
  vai(p, x, y, perto = 0.7) {
    const anda = (a, b) => {
      const h = Math.hypot(a, b) || 1;
      this.m.comando(p.id, { k: 'in', x: a / h, y: b / h });
    };
    if (Math.hypot(p.x - x, p.y - y) < perto) return this.m.comando(p.id, { k: 'in', x: 0, y: 0 });
    if (!p.vivo) return anda(x - p.x, y - p.y);
    const d = this.campo(x, y),
      i = (p.x | 0) + (p.y | 0) * W;
    let b = i,
      v = d[i] < 0 ? 1e9 : d[i];
    for (const s of [1, -1, W, -W])
      if (d[i + s] >= 0 && d[i + s] < v) {
        v = d[i + s];
        b = i + s;
      }
    if (b === i) anda(x - p.x, y - p.y);
    else anda((b % W) + 0.5 - p.x, ((b / W) | 0) + 0.5 - p.y);
  }

  passo() {
    const m = this.m,
      t = m.t;
    if (m.fim) return;
    if (m.fase === 'reuniao') return this.reuniao(t);
    this.reu = 0;
    if (m.fase !== 'jogo') return;
    for (const [id, b] of this.B) {
      const p = m.P.get(id);
      if (m.fase !== 'jogo') return; // alguém chamou a reunião agora: todos já foram para a mesa
      if (!p || p.saiu) continue;
      if (this.parados) {
        m.comando(id, { k: 'in', x: 0, y: 0 });
        continue;
      }
      const s = salaDe(p.x, p.y);
      if (s) b.sala = s.n;
      const raio = m.raioDe(p);
      if (p.vivo)
        for (const q of m.vivos())
          if (q !== p && longe(p, q) < raio && m.ve(p, q))
            b.viu.set(q.id, { t, x: q.x, y: q.y, s: (salaDe(q.x, q.y) || {}).n });
      if (p.papel && p.vivo) this.traidor(p, b, t);
      else this.grupo(p, b, t);
    }
  }

  /* ---------- tarefas ---------- */
  /* devolve o lugar da tarefa que este boneco escolheu */
  tarefa(p, finge) {
    const m = this.m,
      S = m.S.filter(q => !q.ok);
    if (!S.length) return null;
    const q = S[Math.abs(p.id) % S.length];
    if (q.t === 'chave' && p.leva !== 'chave') {
      const c = m.K.get('chave');
      if (c && !finge) return [q, c.ox, c.oy];
    }
    if (q.t === 'caldeirao' && !p.leva) {
      const L = [...m.K.values()].filter(c => c.k !== 'chave' && !c.com);
      if (L.length) return [q, L[p.id % L.length].x, L[p.id % L.length].y];
    }
    if (q.t === 'velas') {
      const L = [0, 1, 2, 3].filter(i => !q.v[i]);
      if (L.length) return [q, ...VELAS[L[p.id % L.length]]];
    }
    if (q.t === 'altar') return [q, q.x + ((p.id % 3) - 1) * 1.2, q.y + 0.6];
    return [q, SELOS[q.i].x, SELOS[q.i].y];
  }
  grupo(p, b, t) {
    const m = this.m,
      o = m.oque(p),
      u = o && o[0];
    if (u === 'caido') {
      /* demora um instante para reagir, como gente */
      b.achou = b.achou || t + 700 + Math.random() * 900;
      if (t >= b.achou) {
        b.achou = 0;
        m.comando(p.id, { k: 'usa' });
      }
      return;
    }
    b.achou = 0;
    if (p.vivo) {
      for (const x of m.X.values())
        if (longe(x, p) < 1.8 && Math.random() < 0.18) {
          m.comando(p.id, { k: 'bate' });
          break;
        }
    }
    const T = this.tarefa(p);
    if (!T) return this.passeia(p, b, t);
    if (T[0].t === 'runas' && p.seq) {
      m.comando(p.id, { k: 'in', x: 0, y: 0 });
      if (t - p.seqT > 7500) m.comando(p.id, { k: 'runa', v: Math.random() < 0.8 ? p.seq : [] });
      return;
    }
    /* de vez em quando para, olha em volta ou muda de ideia */
    if (t > (b.pensa || 0)) {
      b.pensa = t + 2200 + Math.random() * 1800;
      b.para = Math.random() < 0.3;
    }
    if (b.para) return m.comando(p.id, { k: 'in', x: 0, y: 0 });
    this.vai(p, T[1], T[2], T[0].t === 'altar' ? 1 : 0.7);
    if (u && u !== 'larga' && u !== 'sino' && Math.random() < 0.12) m.comando(p.id, { k: 'usa' });
  }
  passeia(p, b, t) {
    if (!b.ir || t > b.irT) {
      const q = um(SELOS);
      b.ir = [q.x, q.y];
      b.irT = t + 9000;
    }
    this.vai(p, ...b.ir, 2);
  }
  traidor(p, b, t) {
    const m = this.m,
      pode = !m.mini && t >= p.cd.derruba,
      V = m.vivos().filter(q => !q.papel);
    if (m.alvoDe(p) && pode) {
      if (Math.random() < 0.25) {
        m.comando(p.id, { k: 'poder', v: 'derruba' });
        b.foge = t + 9000;
        b.ir = null;
      }
      return;
    }
    if (Math.random() < 0.008) m.comando(p.id, { k: 'poder', v: um(['luz', 'sombra', 'tranca']) });
    if (t < (b.foge || 0)) return this.passeia(p, b, t);
    /* com o golpe pronto, segue quem está mais isolado; sem ele, finge que ajuda */
    if (pode && V.length) {
      if (!b.alvo || t > b.alvoT || !m.P.get(b.alvo).vivo) {
        const so = q => Math.min(99, ...V.filter(z => z !== q).map(z => longe(z, q)));
        b.alvo = V.sort((a, c) => longe(a, p) - so(a) * 1.5 - (longe(c, p) - so(c) * 1.5))[0].id;
        b.alvoT = t + 9000;
      }
      const q = m.P.get(b.alvo);
      return this.vai(p, q.x, q.y, 1.1);
    }
    const T = this.tarefa(p, 1);
    T ? this.vai(p, T[1], T[2], 1.4) : this.passeia(p, b, t);
  }

  /* ---------- reunião ---------- */
  reuniao(t) {
    const m = this.m;
    /* um passo de espera: o aviso de quem caiu chega antes das falas */
    if (!this.reu) {
      this.reu = 1;
      this.fila = [];
      for (const b of this.B.values()) b.voto = t + 12e3;
      return;
    }
    if (this.reu === 1) {
      this.reu = 2;
      this.abre(t);
    }
    for (const [id, b] of this.B) {
      const p = m.P.get(id);
      if (p.vivo && !p.saiu && t >= b.voto && !m.votos.has(id)) m.comando(id, { k: 'voto', v: this.escolhe(p, b) });
    }
  }
  /* chamado com o aviso da reunião: quem achou e quem caiu */
  caiu(id, corpo) {
    this.corpo = corpo && id ? { id, ...corpo } : null;
  }
  abre(t) {
    const m = this.m,
      c = this.corpo,
      n = id => m.P.get(id).nome,
      F = [];
    for (const [id, b] of this.B) {
      const p = m.P.get(id);
      b.voto = t + 12e3 + Math.random() * 16e3;
      if (!p.vivo || p.saiu) continue;
      let quem = null,
        perto = 1e9;
      /* suspeita de quem foi visto há pouco tempo perto do caído */
      for (const [q, v] of b.viu) {
        const z = m.P.get(q);
        if (!z.vivo || z.saiu || (p.papel && z.papel)) continue;
        const d = (c ? Math.hypot(v.x - c.x, v.y - c.y) : 12) + (t - v.t) / 2500;
        if (d < perto) {
          perto = d;
          quem = q;
        }
      }
      if (c && quem && perto < 14) {
        b.susp.set(quem, (b.susp.get(quem) || 0) + 3 - perto / 7);
        const s = b.viu.get(quem).s;
        F.push([id, um([`vi ${n(quem)} ${onde(s)}`, `${n(quem)} estava por ali`, `acho que foi ${n(quem)}`])]);
      } else F.push([id, um([`eu estava ${onde(b.sala)}`, 'não vi nada', `estava fazendo o selo ${onde(b.sala)}`])]);
    }
    F.sort(() => Math.random() - 0.5).forEach((f, i) =>
      this.fila.push([t + 2500 + i * 1900 + Math.random() * 900, ...f]),
    );
    this.corpo = null;
  }
  /* alguém falou: quem é citado pelo nome fica um pouco mais suspeito para os outros */
  ouve(de, texto) {
    const s = String(texto).toLowerCase();
    for (const q of this.m.vivos())
      if (q.id !== de && s.includes(q.nome.toLowerCase()))
        for (const [id, b] of this.B) if (id !== q.id) b.susp.set(q.id, (b.susp.get(q.id) || 0) + 0.7);
  }
  falas(t) {
    const L = this.fila.filter(f => f[0] <= t && this.m.P.get(f[1]).vivo);
    this.fila = this.fila.filter(f => f[0] > t);
    for (const f of L) this.ouve(f[1], f[2]);
    return L;
  }
  escolhe(p, b) {
    let v = 0,
      s = 1.4;
    for (const q of this.m.vivos()) {
      if (q === p || (p.papel && q.papel)) continue;
      const k = (b.susp.get(q.id) || 0) + Math.random() * 1.2 + (p.papel ? 0.8 : 0);
      if (k > s) {
        s = k;
        v = q.id;
      }
    }
    return v;
  }
}

/* monta a partida de teste já com o papel escolhido (1 traidor, 0 grupo, null sorteia) */
export function escolhePapel(m, id, papel) {
  const eu = m.P.get(id);
  if (papel == null || eu.papel === papel) return;
  const o = m.gente().find(q => q !== eu && q.papel === papel);
  [eu.papel, o.papel] = [o.papel, eu.papel];
  [eu.cd, o.cd] = [o.cd, eu.cd];
}
export const NOMES_TESTE = ['Lobo', 'Corvo', 'Raposa', 'Coruja', 'Texugo', 'Lince', 'Urutu'].slice(0, TR.max - 1);
