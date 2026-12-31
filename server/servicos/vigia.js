/* VIGIA (v192): o anti-cheat. As outras conferências cortam o que é impossível; aqui se junta quem fez isso, quantas vezes e de quantos jeitos.
   · Cada prova vale pontos, que caem pela metade a cada três dias.
   · Prova fraca pode ser erro do jogo ou da internet: cada tipo soma no máximo TETO. Uma só, por mais que se repita, não pune ninguém.
   · Prova forte é o que o jogo de verdade nunca faz (mexer nas iscas, chamar ferramenta de administração).
   · Passou do limite: sai dos ranks, o PvP dele não vale pontos e a folga de ouro diminui. Volta sozinho quando os pontos caem.
   Quem bane é gente, nunca este arquivo. */
import { clip } from '../comum/texto.js';

const MEIA = 3 * 864e5,
  TETO = 12,
  ENTRA = 30, // pontos para ser restrito
  SOLTA = 12, // e para voltar
  /* tipo → [pontos, de quanto em quanto tempo conta de novo, forte?] */
  PROVA = {
    isca: [20, 60e3, 1],
    adm: [15, 60e3, 1],
    classe: [15, 600e3, 1],
    ouro: [3, 600e3],
    nivel: [3, 600e3],
    item: [3, 600e3],
    bonus: [3, 600e3],
    andar: [2, 600e3],
    ritmo: [2, 600e3],
    pvp: [4, 600e3],
  };
const NOME = {
  isca: 'mexeu no jogo pelo console',
  adm: 'tentou usar ferramenta de administração',
  classe: 'trocou a classe no salvamento',
  ouro: 'ouro inventado',
  nivel: 'nível inventado',
  item: 'item copiado ou sem assinatura',
  bonus: 'bônus que não tem',
  andar: 'andar sem ter força',
  ritmo: 'mensagens demais',
  pvp: 'PvP impossível',
};
const pontos = D => Object.values(D).reduce((s, q) => s + (+q.p || 0), 0);

/* conta pura, para os testes: D = provas guardadas, k = a nova. Devolve null se esta ainda não conta de novo */
export function soma(D0, k, txt, now, ts) {
  if (!Object.hasOwn(PROVA, k)) return null;
  const [p, cada, forte] = PROVA[k],
    cai = 0.5 ** (Math.max(0, now - (ts || now)) / MEIA),
    D = {};
  if (D0[k] && now - D0[k].t < cada) return null;
  for (const q in D0) if (D0[q].p * cai >= 0.2) D[q] = { ...D0[q], p: +(D0[q].p * cai).toFixed(2) };
  const a = D[k] || { p: 0, n: 0 };
  D[k] = {
    p: forte ? Math.min(60, a.p + p) : Math.min(TETO, a.p + p),
    n: a.n + 1,
    t: now,
    x: clip(txt || NOME[k], 160),
  };
  return D;
}
export const julga = (D, era) => (pontos(D) >= (era ? SOLTA : ENTRA) ? 2 : pontos(D) >= 6 ? 1 : 0);

/* guarda a prova. Devolve 2 se a conta acabou de ser restrita */
export async function aponta(env, uid, k, txt, now = Date.now()) {
  if (!uid || uid < 0 || !Object.hasOwn(PROVA, k)) return 0;
  const r = await env.DB.prepare('SELECT det, ts, nivel, livre FROM vigia WHERE user_id = ?').bind(uid).first();
  if (r && r.livre > now) return 0;
  let D0 = {};
  try {
    D0 = JSON.parse((r && r.det) || '{}') || {};
  } catch (e) {}
  const D = soma(D0, k, txt, now, r && r.ts);
  if (!D) return 0;
  const era = r ? r.nivel : 0,
    n = julga(D, era === 2);
  await env.DB.prepare(
    'INSERT INTO vigia (user_id, pts, ts, nivel, det, livre) VALUES (?1, ?2, ?3, ?4, ?5, 0) ON CONFLICT(user_id) DO UPDATE SET pts = ?2, ts = ?3, nivel = ?4, det = ?5',
  )
    .bind(uid, +pontos(D).toFixed(1), now, n, JSON.stringify(D))
    .run();
  C.delete(uid);
  return n === 2 && era !== 2 ? 2 : 0;
}

/* esta conta está restrita agora? Guardado por um minuto. Os pontos que caíram com o tempo soltam sozinhos */
const C = new Map();
export async function restrito(env, uid, now = Date.now()) {
  const h = C.get(uid);
  if (h && now - h.t < 60e3) return h.v;
  let v = false;
  try {
    const r = await env.DB.prepare('SELECT pts, ts, nivel, livre FROM vigia WHERE user_id = ? AND nivel = 2')
      .bind(uid)
      .first();
    if (r) {
      v = !(r.livre > now) && r.pts * 0.5 ** ((now - r.ts) / MEIA) >= SOLTA;
      if (!v) await env.DB.prepare('UPDATE vigia SET nivel = 1 WHERE user_id = ?').bind(uid).run();
    }
  } catch (e) {}
  C.set(uid, { t: now, v });
  if (C.size > 1000) C.delete(C.keys().next().value);
  return v;
}

/* painel de quem cuida do jogo */
export async function lista(env) {
  return (
    await env.DB.prepare(
      'SELECT v.*, u.login, u.banned, (SELECT name FROM chars c WHERE c.user_id = v.user_id AND c.deleted = 0 ORDER BY c.updated DESC LIMIT 1) AS name FROM vigia v JOIN users u ON u.id = v.user_id WHERE v.pts > 0 AND v.livre < ?1 AND u.banned = 0 ORDER BY v.nivel DESC, v.pts DESC LIMIT 60',
    )
      .bind(Date.now())
      .all()
  ).results.map(({ det, ...r }) => {
    let D = {};
    try {
      D = JSON.parse(det || '{}');
    } catch (e) {}
    return {
      ...r,
      pts: +(r.pts * 0.5 ** ((Date.now() - r.ts) / MEIA)).toFixed(1),
      L: Object.entries(D)
        .sort((a, b) => b[1].p - a[1].p)
        .map(([k, q]) => ({ k: NOME[k] || k, n: q.n, t: q.t, x: q.x, forte: PROVA[k] && PROVA[k][2] ? 1 : 0 })),
    };
  });
}
/* olharam e está tudo bem: zera, e por 7 dias nada conta */
export async function perdoa(env, uid) {
  await env.DB.prepare("UPDATE vigia SET pts = 0, nivel = 0, det = '{}', livre = ? WHERE user_id = ?")
    .bind(Date.now() + 7 * 864e5, uid)
    .run();
  C.delete(uid);
}
