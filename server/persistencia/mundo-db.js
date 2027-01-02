/* Leitura, com memória curta, do que o ADM editou: dungeons e evento de xp, ouro e itens. */
import { LOJA_EQUIP, dgNova } from '../regras.js';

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
const LOJAS = { t: 0, v: {}, eq: {}, fr: [[189, 2.52]] };

export async function lojasEditadas(env) {
  const n = Date.now();
  if (n - LOJAS.t < 300e3) return LOJAS.v;
  LOJAS.t = n;
  const r = await env.DB.prepare("SELECT v FROM world WHERE k = 'aldor-adm-shops'").first(),
    N = {},
    E = { ...LOJA_EQUIP },
    F = [[189, 2.52]]; // Fragmento Arcano, por unidade: [preço, por nível]
  try {
    for (const [id, l] of Object.entries(JSON.parse((r && r.v) || '{}'))) {
      if (!l) continue;
      E[id] = [];
      for (const s of l.itens || []) {
        if (s && s.t === 'equip')
          E[id].push([Math.min(4, +s.r || 0), s.slot || '', +s.p || 0, +s.pl || 0, +s.lvl || 0]);
        if (s && s.t === 'mat' && s.id === 'fragmento') F.push([(+s.p || 0) / (+s.q || 1), (+s.pl || 0) / (+s.q || 1)]);
        if (s && s.t === 'buff' && typeof s.n === 'string' && s.b)
          N[s.n] = { b: s.b, min: +s.min || 10, preco: L => (+s.p || 0) + (+s.pl || 0) * L };
      }
    }
  } catch (e) {}
  LOJAS.eq = E;
  LOJAS.fr = F;
  return (LOJAS.v = N);
}
/* v196: o menor preço do Fragmento Arcano nas lojas, no nível da pessoa */
export const precoFrag = L => Math.min(...LOJAS.fr.map(([p, pl]) => p + pl * L));
/* v194: por quanto as lojas vendem esta peça a quem é deste nível. null = nenhuma vende */
const NV_LOJA = [0, 0, 500, 1500, 5000]; // a loja só vende a raridade que já cai no nível da pessoa (shopNivel, no jogo)
export async function precoEquip(env, r, slot, lvl) {
  await lojasEditadas(env);
  let p = null;
  for (const L of Object.values(LOJAS.eq))
    for (const [q, s, base, pl, nv] of L)
      if (q === r && s === slot && lvl >= Math.max(nv, NV_LOJA[q] || 0)) {
        const v = Math.max(0, Math.round(base + pl * lvl));
        if (p == null || v < p) p = v;
      }
  return p;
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
