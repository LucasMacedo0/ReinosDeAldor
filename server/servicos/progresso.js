/* Tempo jogado, andares, contratos e banco de horas contados pelo servidor.
   chars.srv = { run: { on, id, f, t, x, k, n }, ct: [{ n, c, u }] }: nunca vem do jogador.
   run: último salvamento com o Idle ligado (t) e o ritmo medido entre salvamentos (x = xp por segundo, k = monstros por segundo). */
import { DG_NV, dgConverte, ficha } from '../regras.js';
import { OFF_MAX } from '../config.js';
import { clip } from '../comum/texto.js';
import { xpTotal } from './conferencia/nivel.js';

export const DGN = DG_NV; // níveis das dungeons: dados/dungeons/niveis.js

/* v106: o farm com o jogo fechado tem um banco de 12 horas. Gasta enquanto o herói farma sozinho e volta a encher no resto do tempo, hora por hora.
   ini = quando o jogo fechou · el = tempo pago · fica = o que sobra depois de pagar · agora = o que ele teria sem gastar nada */
export function bancoFora(fz, ini, now) {
  const v = fz && Number.isFinite(+fz.v) ? Math.max(0, +fz.v) : OFF_MAX,
    t = (fz && +fz.t) || ini,
    lim = x => Math.max(0, Math.min(OFF_MAX, x)),
    tinha = lim(v + Math.max(0, ini - t)),
    fora = Math.max(0, now - ini),
    el = Math.min(tinha, fora);
  return { el, fica: lim(tinha - el + fora - el), agora: lim(v + Math.max(0, now - t)) };
}

export const srvDe = r => {
  try {
    return JSON.parse((r && r.srv) || '{}') || {};
  } catch (e) {
    return {};
  }
};

/* andar que o nível do personagem permite: vale por personagem, não por conta */
export const proprio = (o, k) => (o && Object.hasOwn(o, k) ? o[k] : undefined);

export function andarMax(id, lvl, ed) {
  const e = proprio(ed, id),
    q = e || proprio(DGN, id);
  if (!q || (e && e[2])) return 1e9;
  return lvl < q[0] ? 0 : Math.floor((lvl - q[0]) / q[1]) + 1;
}

/* b.kg = monstros que o servidor viu cair (conferencia.js). Sem ela, vale só o ritmo */
export function confereJogo(c, r, now, ed, kMax = 6, exped = true, b = null) {
  if (!exped && c.idle && c.idle.id === 'guilda') c.idle = null;
  if (c.idle && typeof c.idle.id !== 'string') c.idle = null;
  dgConverte(c);
  const o = srvDe(r),
    lvl = Math.max(1, +c.lvl || 1),
    F = [];
  if (c.dung && typeof c.dung === 'object')
    for (const k in c.dung) {
      const m = andarMax(k, lvl, ed),
        v = Math.max(0, Math.floor(+c.dung[k] || 0));
      if (v > m) {
        if (m) c.dung[k] = m;
        else delete c.dung[k];
        if (v > m + 1) F.push(['andar', `andar ${v} de ${k} sem ter o nível`]);
      } else c.dung[k] = v;
    }
  const run = o.run || { on: 0 },
    i = c.idle && typeof c.idle === 'object' ? c.idle : null;
  let id = i ? clip(i.id, 30) : '';
  if (i && id !== 'guilda' && andarMax(id, lvl, ed) < 1) {
    c.idle = null;
    id = '';
  }
  if (i && id && +i.floor > andarMax(id, lvl, ed)) i.floor = andarMax(id, lvl, ed);
  if (id && r && run.on && run.id === id) {
    const dt = (now - run.t) / 1000;
    if (dt >= 5 && dt <= 300) {
      const x = Math.max(0, xpTotal(lvl, c.xp) - xpTotal(Math.max(1, +r.lvl || 1), r.xp0)) / dt,
        k = Math.min(6, Math.max(0, (+c.kills || 0) - (+r.kills0 || 0)) / dt),
        n = Math.min(40, (run.n || 0) + 1),
        w = Math.max(0.05, 1 / n);
      run.x = (run.x || 0) + (x - (run.x || 0)) * w;
      run.k = (run.k || 0) + (k - (run.k || 0)) * w;
      run.n = n;
    }
  } else if (id) {
    run.x = 0;
    run.k = 0;
    run.n = 0;
  }
  /* monstros para a guilda: nunca mais do que 6 por segundo */
  if (r) {
    const dt = Math.min(300, Math.max(0, (now - r.updated) / 1000)),
      /* v196: a contagem do jogo sozinha dava experiência para a guilda sem ninguém lutar */
      viu = b && b.kg != null ? b.kg : Infinity,
      k = Math.floor(Math.min(kMax * dt, viu, Math.max(0, (+c.kills || 0) - (+r.kills0 || 0))));
    if (viu < Infinity) b.kg -= k;
    if (id === 'guilda' && run.id === 'guilda') run.ge = (run.ge || 0) + k;
    else run.gk = (run.gk || 0) + k;
  }
  let solta = null;
  if (!run.gt || now - run.gt >= 300e3) {
    solta = { k: run.gk || 0, e: run.ge || 0 };
    run.gt = now;
    run.gk = 0;
    run.ge = 0;
  }
  run.on = id ? 1 : 0;
  run.id = id;
  run.f = i ? Math.max(1, Math.floor(+i.floor || 1)) : 0;
  run.t = now;
  /* aventureiros: só fica quem tem contrato valendo */
  const p = c.party;
  if (p && Array.isArray(p.members)) {
    const ct = (o.ct || []).filter(q => q.u > now);
    {
      p.members = p.members.filter(m => m && ct.some(q => q.n === m.name)).slice(0, 4);
      for (const m of p.members) {
        const q = ct.find(q => q.n === m.name);
        m.cls = q.c;
        m.ate = q.u;
      }
    }
  }
  /* ranks: poder com teto pelo nível, e o andar mais fundo já vencido (pelo nível dos monstros) */
  let pve = [0, '', 0];
  if (solta)
    for (const k in c.dung || {}) {
      const q = (ed || {})[k] || DGN[k],
        f = c.dung[k] | 0;
      if (!q || f < 1) continue;
      const v = q[0] + (f - 1) * q[1];
      if (v > pve[0]) pve = [v, k, f];
    }
  delete c.pw;
  return { run, F, solta, pve, pw: solta ? ficha(c).pw : 0 }; // o poder é calculado aqui, com as regras do jogo
}
