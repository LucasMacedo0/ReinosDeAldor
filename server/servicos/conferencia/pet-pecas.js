/* Conferência (v169): equipamento de pet. Só o preço de venda entrava na conta da riqueza, e refinar custa umas cem vezes isso: dava
   para escrever uma peça Mítica +10 no salvamento quase de graça. Aqui a melhoria e a raridade cobram o que custam no jogo. */
import { LADO_CUSTO, petCusto, petVenda } from '../../regras.js';
import { vCusto } from './valor.js';
import { num } from './base.js';

/* v195: o lado do pet (evolução do nível 1.000) tem preço, e trocar custa mais. Devolve o ouro que as mudanças deste salvamento custam */
export function petLados(c, ant) {
  const A = (ant.pets || {}).owned || {};
  let v = 0;
  for (const [k, o] of Object.entries((c.pets || {}).owned || {})) {
    const de = A[k] && A[k].lado;
    if (!o || !o.lado || o.lado === de) continue;
    const q = { fragmento: 0, adamantita: 0, mitril: 0, cristal: 0, ...LADO_CUSTO[de ? 'troca' : 'evolui'] };
    v += 0.95 * (vCusto(q) + 10 * num(q.fichas));
  }
  return Math.round(v);
}

const pecas = c => {
  const P = (c && c.pets) || {};
  return [
    ...(Array.isArray(P.itens) ? P.itens : []),
    ...Object.values(P.owned || {}).flatMap(o => Object.values((o && o.eq) || {})),
  ].filter(e => e && typeof e === 'object');
};
/* a fusão junta três peças iguais numa da raridade de cima: o "peso" triplica a cada degrau e nunca aumenta sozinho */
const peso = L => L.reduce((s, e) => s + 3 ** num(e.r), 0);
const RITMO = 0.15; // peso por segundo que os monstros soltam, com folga: na dungeon é uns 0,1
const MEDIA = 5.2; // peso médio de um baú de pet
const FOLGA = 2 * 60e3; // o mesmo pacote de peças pode chegar fora de ordem

/* v194: peça que o servidor já viu sair (vendida ou usada na fusão) não volta. Só vale a que nasceu depois do último salvamento */
export const petVolta = (b, n) => n > 1e6 && n < num((b.cx || {}).pn) - FOLGA;

/* devolve o ouro que as peças novas custam. selos = número da peça nova → momento do selo (v194): cada uma vale o peso com que nasceu,
   uma vez só. Antes a raridade vinha escrita pelo jogo, e uma folga que enchia sozinha pagava peça que ninguém ganhou.
   v195: lp = as compradas, com o preço de cada uma (livro.js) · caiu = o peso das que caíram desde o último salvamento, pela conta do
   servidor: quem funde antes de o jogo salvar não mostra as peças que gastou. Sem selos (regra antiga), há uma folga que enche com o tempo */
export function petPecas(c, ant, b, dr, selos, lp = {}, caiu = 0) {
  const A = pecas(ant),
    C = pecas(c),
    M = new Map(A.map(e => [e.u, e]));
  let ouro = 0;
  for (const e of C) {
    const a = M.get(e.u),
      r = a ? Math.min(num(a.r), num(e.r)) : num(e.r),
      de = a ? Math.max(0, num(a.ref) - 2 * Math.max(0, num(e.r) - num(a.r))) : 0;
    for (let n = de; n < Math.min(10, num(e.ref)); n++) ouro += petCusto({ r, ref: n }).ouro * 0.6;
  }
  const B = (b.cx = b.cx && typeof b.cx === 'object' ? b.cx : {});
  if (selos) {
    const ja = new Set(Array.isArray(B.lq) ? B.lq : []),
      preco = q => 0.95 * num(q[0]);
    let gratis = 0,
      falta = peso(C) - peso(A),
      ult = num(B.pn);
    for (const e of C) {
      const n = M.has(e.u) ? 0 : num(selos.get(e.u));
      if (!n) continue;
      const r = /_r(\d)$/.exec(e.u),
        w = r ? 3 ** r[1] : 1,
        q = Object.hasOwn(lp, e.u) ? lp[e.u] : null;
      if (q) {
        if (ja.has(e.u)) continue;
        ja.add(e.u);
        ouro += preco(q) - petVenda({ ...e, r: r ? +r[1] : 0, ref: 0 });
        falta -= w;
      } else if (n > num(B.pn)) gratis += w;
      ult = Math.max(ult, n);
    }
    B.pn = ult;
    const conta = Math.max(gratis, num(B.pl) + num(caiu)),
      usou = Math.max(0, Math.min(conta, falta));
    falta -= usou;
    B.pl = Math.min(conta - usou, Math.max(40, num(caiu)));
    const sobra = Math.min(15, (B.pg == null ? 15 : num(B.pg)) + dr * 0.0005);
    /* comprada e já fundida: aparece só no peso da que ficou. Paga o preço dela também */
    if (falta > 0)
      for (const [u, q] of Object.entries(lp).reverse()) {
        if (falta <= 0) break;
        if (!num(q[2]) || ja.has(u) || num(q[1]) < num(b.ta) - FOLGA) continue;
        ja.add(u);
        ouro += preco(q);
        falta -= num(q[2]);
      }
    if (ja.size) B.lq = [...ja].filter(u => Object.hasOwn(lp, u)).slice(-150);
    falta = Math.max(0, falta);
    B.pg = +Math.max(0, sobra - falta).toFixed(2);
    return Math.round(ouro + (Math.max(0, falta - sobra) / MEDIA) * (5000 + num(ant.lvl) * 180));
  }
  const livre = Math.min(
      Math.max(250, dr * RITMO),
      (B.pg == null ? 250 : Math.min(num(B.pg), Math.max(250, dr * RITMO))) + dr * RITMO,
    ),
    veio = Math.max(0, peso(C) - peso(A)),
    pago = Math.max(0, veio - livre);
  B.pg = +Math.max(0, livre - veio).toFixed(2);
  return Math.round(ouro + (pago / MEDIA) * (5000 + num(ant.lvl) * 180) * 0.25);
}
