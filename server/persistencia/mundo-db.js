/* Leitura, com memória curta, do que o ADM editou: dungeons e evento de xp, ouro e itens. */
import { dgNova } from '../regras.js';

const MUNDO_DG = { t: 0, ed: false }; // o ADM mudou as dungeons? Então o nível exigido vem da edição dele e não desta tabela

export async function dgEditada(env) {
  const n = Date.now();
  if (n - MUNDO_DG.t > 300e3) {
    MUNDO_DG.t = n;
    const r = await env.DB.prepare("SELECT v FROM world WHERE k = 'aldor-adm-dungeons'").first();
    MUNDO_DG.v = {};
    if (r)
      try {
        const o = JSON.parse(r.v);
        for (const d of Array.isArray(o) ? o : Object.values(o))
          if (d && d.id && dgNova(d))
            MUNDO_DG.v[d.id] = [
              +d.nivel || 1,
              +d.nivelPorAndar || 1,
              (d.andares || []).some(a => a && a.nivel != null),
            ];
      } catch (e) {}
  }
  return MUNDO_DG.v;
}

/* v163: poções e pergaminhos que o ADM pôs nas lojas: nome → { b, min, preco } */
const LOJAS = { t: 0, v: {} };

export async function lojasEditadas(env) {
  const n = Date.now();
  if (n - LOJAS.t < 300e3) return LOJAS.v;
  LOJAS.t = n;
  const r = await env.DB.prepare("SELECT v FROM world WHERE k = 'aldor-adm-shops'").first(),
    N = {};
  try {
    for (const l of Object.values(JSON.parse((r && r.v) || '{}')))
      for (const s of (l && l.itens) || [])
        if (s && s.t === 'buff' && typeof s.n === 'string' && s.b)
          N[s.n] = { b: s.b, min: +s.min || 10, preco: L => (+s.p || 0) + (+s.pl || 0) * L };
  } catch (e) {}
  return (LOJAS.v = N);
}

/* evento de xp, ouro e itens ligado pelo ADM */
const EV_C = { t: 0, v: {} };

export async function eventoDe(env) {
  const n = Date.now();
  if (n - EV_C.t > 30e3) {
    EV_C.t = n;
    const r = await env.DB.prepare("SELECT v FROM world WHERE k = '_evento'").first();
    try {
      EV_C.v = JSON.parse((r && r.v) || '{}');
    } catch (e) {
      EV_C.v = {};
    }
  }
  const e = EV_C.v;
  return e.until > n - 180e3 ? e : {};
}
