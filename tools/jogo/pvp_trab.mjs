/* um trabalhador do simulador: recebe confrontos e devolve a soma dos resultados */
import { parentPort, workerData } from 'worker_threads';
import { Campo } from './pvp_motor.mjs';
import { heroi } from './pvp_herois.mjs';

const campo = new Campo(),
  api = campo.api[0];

/* aplica tabelas de teste nos dois lados sem gravar no arquivo */
function tabelas(T) {
  for (const a of campo.api) {
    if (T.dmg) Object.assign(a.PVP_BAL.dmg, T.dmg);
    if (T.real) Object.assign(a.PVP_BAL.real, T.real);
    if (T.firme) Object.assign(a.PVP_FIRME, T.firme);
    if (T.par) Object.assign(a.PVP_PAR, T.par);
  }
}

/* a mesma conta do servidor (golpePvp, em src/worker.js): quanto do limite um jogador honesto usa e quantas vidas o outro toma */
function vigia() {
  const conta = api.le('pvpConta'),
    limite = api.le('pvpLimite');
  const L = [0, 1].map(i => {
    const S = campo.ficha[i];
    return { L: limite(S, S.spec.id), t: 0, n: 0, golpe: 0, reserva: 0, tot: 0, folga: 0 };
  });
  campo.golpe = (i, h, t) => {
    const q = L[i],
      a = campo.ficha[i],
      o = campo.ficha[1 - i],
      dur = Math.max(0, t - campo.t0);
    q.n = Math.max(0, q.n - (q.L.ritmo * (t - q.t)) / 1000) + h;
    q.t = t;
    q.golpe = Math.max(q.golpe, h / q.L.golpe);
    q.reserva = Math.max(q.reserva, q.n / q.L.reserva);
    q.tot += Math.min(
      1,
      conta(h, a.atk, o.def, dur, campo.nv ? campo.nv[i] : 0, campo.nv ? campo.nv[1 - i] : 0) / o.mhp,
    );
    const T = L[1 - i].L,
      hp = Math.max(0, campo.api[1 - i].vida());
    if (q.tot > 0.3) q.folga = Math.max(q.folga, q.tot / (T.vidas - hp + (T.cura * dur) / 1000));
  };
  return L;
}

parentPort.on('message', m => {
  if (m.T) {
    tabelas(m.T);
    return;
  }
  const { A, B, eq, n, i } = m,
    r = {
      w: 0,
      t: 0,
      n,
      maior: 0,
      maiorS: 0,
      umSo: 0,
      emp: 0,
      t2: 0,
      tmin: 1e9,
      tmax: 0,
      sv: [0, 0, 0],
      dps: [0, 0],
      golpes: [],
      sobra: 0,
    };
  for (let k = 0; k < n; k++) {
    const sem = (m.sem || 0) + k + 1,
      x = heroi(api, A.c, A.s, A.l, { semente: sem, ...A.o }),
      y = heroi(api, B.c, B.s, B.l, { semente: sem, ...B.o });
    const troca = k & 1;
    campo.ficha = [0, 1].map(j => ({ ...campo.api[0].calc(j === troca ? x : y, eq ? 1 : 2) }));
    campo.nv = eq ? null : troca ? [B.l, A.l] : [A.l, B.l];
    const V = vigia();
    const z = troca
      ? campo.luta(y, x, eq, m.gente ?? Math.random() < 0.6)
      : campo.luta(x, y, eq, m.gente ?? Math.random() < 0.6);
    const w = troca ? 1 - z.w : z.w,
      a = troca ? z.cb : z.ca,
      b = troca ? z.ca : z.cb;
    /* folga: quanto A tirou de B contra quanto B tirou de A (0 = empate técnico) */
    r.sobra += Math.log(Math.max(0.03, 1 - (troca ? z.va : z.vb)) / Math.max(0.03, 1 - (troca ? z.vb : z.va)));
    r.w += w;
    r.t += z.t;
    r.t2 += z.t * z.t;
    r.tmin = Math.min(r.tmin, z.t);
    r.tmax = Math.max(r.tmax, z.t);
    r.emp += z.emp ? 1 : 0;
    r.maior = Math.max(r.maior, a.maior, b.maior);
    r.maiorS += Math.max(a.maior, b.maior);
    r.umSo += a.umSo || b.umSo ? 1 : 0;
    r.golpes.push(b.maior, a.maior);
    r.dps[0] += b.tomou / z.t;
    r.dps[1] += a.tomou / z.t;
    for (const q of V) {
      ['golpe', 'reserva', 'folga'].forEach((k, x) => (r.sv[x] = Math.max(r.sv[x], q[k])));
    }
  }
  parentPort.postMessage({ i, r });
});
