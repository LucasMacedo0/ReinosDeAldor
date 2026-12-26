/* Moderação do chat. ofensa(texto) devolve '' ou o motivo: 'racismo', 'homofobia' ou 'xingamento'.
   Usa palavras inteiras, para não barrar "computador", e entende disfarces: acentos, números no lugar de letras,
   letras repetidas, pontos no meio (p.u.t.a) e letras separadas. Aqui "limpa" normaliza texto. */

export const MUTE_MS = 60 * 60e3; // 1 hora
const R = 'racismo';
const H = 'homofobia';
const X = 'xingamento';

/* raiz → motivo; a terminação aceita plural, diminutivo e aumentativo */
const PAL = {
  [R]: 'crioulo criola crioula neguim tiziu macacada pretaiada negrada judiaria nigger nigga chink spic kike',
  [H]: 'viado viada viadao viadagem viadinho boiola bichona bichinha baitola sapatao traveco faggot fag dyke tranny',
  [X]: 'puta putinha putona putaria puto putao          foder foda fodase fodido fodida fodendo foderse foda-se cu cuzao cuzinho cusao arrombado arrombada buceta boceta xoxota xereca xota pica piroca pau-no-cu rola-na punheta punheteiro punhetinha otario otaria babaca imbecil idiota retardado retardada mongol mongoloide debil corno corna cornudo vagabundo vagabunda vadia  rapariga desgracado desgracada desgraca filhodaputa fdp pqp vsf vtnc vsfd vsfdp tnc vtmnc tmnc   escroto escrota nojento nojenta lixo-humano fuck fucker fucking motherfucker   bitch asshole  cunt whore slut bastard puta-que-pariu chupador estuprador estupro',
};

const FIM = '(?:s|es|zinho|zinha|zinhos|zinhas|zao|zona)?';
const DIC = [];

for (const m in PAL) {
  const L = PAL[m]
    .split(' ')
    .map(p => p.replace(/[^a-z]/g, ''))
    .map(p => [...p].map(c => c + '+').join(''));
  DIC.push([m, new RegExp(`^(?:${L.join('|')})${FIM}$`)]);
}

/* expressões (texto já limpo, palavras separadas por um espaço) */
const ALVO =
  '(?:seu|sua|seus|esse|essa|este|esta|voce e um|voce e uma|vc e um|vc e uma|tu e um|tu e uma|cala a boca|vai|um|que)';

const RUIM =
  '(?:imund\\w*|fedid\\w*|fedorent\\w*|safad\\w*|nojent\\w*|desgracad\\w*|burr[oa]s?|suj[oa]s?|maldit\\w*|vagabund\\w*|ladra\\w*|escrav[oa]s?|lix[oa]|de merda|do caralho)';

const FRASES = [
  [R, new RegExp(`\\b${ALVO} macac[oa]s?\\b`)],
  [R, /\bmacac[oa]s? (?:pret|negr|imund|fedid|de merda|do caralho|fdp)/],
  [R, new RegExp(`\\b(?:pret|negr|negu)[oai]?\\w* ${RUIM}`)],
  [R, new RegExp(`\\b${RUIM} (?:pret|negr)[oa]s?\\b`)],
  [R, /\b(?:volta|vai) (?:pra|para a?) (?:senzala|tronco|africa)\b/],
  [R, /\bservico de pret[oa]\b/],
  [
    R,
    /\b(?:odeio|mata|matar|morte aos?|morram|morra) (?:os? |as? |tod[oa]s? (?:os |as )?)?(?:pret|negr|judeu|judia|nordestin|indi)/,
  ],
  [R, /\b(?:heil hitler|sieg heil|white power|poder branco)\b/],
  [
    H,
    /\b(?:odeio|mata|matar|morte aos?|morram|morra) (?:os? |as? |tod[oa]s? (?:os |as )?)?(?:gay|viad|bicha|lesbica|trans|homossexua)/,
  ],
  [H, new RegExp(`\\b(?:seu|sua|sai|cala a boca) (?:gay|bicha|veado|veadinho|bixa)\\b`)],
  [H, new RegExp(`\\b(?:gay|bicha|bixa|veado|lesbica) ${RUIM}`)],
  [X, /\b(?:filh[oa]|fi) d[aeo] (?:uma )?(?:puta|quenga|rapariga|vagabunda|egua)\b/],
  [
    X,
    /\b(?:seu|sua|um|uma|esse|essa|cala a boca|voce e|vc e|tu e) (?:monte de )?(?:merd\w*|bost\w*|piranha|caralho|cacete|shit|dick)\b/,
  ],
  [X, /\bvai (?:se|te|tomar no|toma no) (?:fud\w*|fod\w*|cu|ferrar|lascar)\b/],
  [X, /\bvai tomar\b.{0,6}\bcu\b/],
  [X, /\b(?:seu|sua) (?:lixo|burr[oa]|animal|verme|escori[ao]|jumento|jegue|inutil|cadela|galinha|vaca|nojo)\b/],
  [X, /\bsua mae (?:e|eh|aquela) (?:uma )?\w*(?:puta|vaca|vadia|piranha)/],
  [X, /\b(?:se mata|vai morrer|vou te matar de verdade|te estupr\w*)\b/],
];

const LEET = {
  0: 'o',
  1: 'i',
  3: 'e',
  4: 'a',
  5: 's',
  7: 't',
  8: 'b',
  9: 'g',
  '@': 'a',
  $: 's',
  '!': 'i',
  '|': 'i',
  '€': 'e',
  '£': 'l',
};

const GREGO = {
  α: 'a',
  β: 'b',
  ε: 'e',
  ι: 'i',
  κ: 'k',
  ο: 'o',
  ρ: 'p',
  τ: 't',
  υ: 'u',
  ν: 'v',
  χ: 'x',
  ᴀ: 'a',
  ʙ: 'b',
  ᴄ: 'c',
  ᴅ: 'd',
  ᴇ: 'e',
  ꜰ: 'f',
  ɢ: 'g',
  ʜ: 'h',
  ɪ: 'i',
  ᴊ: 'j',
  ᴋ: 'k',
  ʟ: 'l',
  ᴍ: 'm',
  ɴ: 'n',
  ᴏ: 'o',
  ᴘ: 'p',
  ʀ: 'r',
  ꜱ: 's',
  ᴛ: 't',
  ᴜ: 'u',
  ᴠ: 'v',
  ᴡ: 'w',
  ʏ: 'y',
  ᴢ: 'z',
  '¡': 'i',
};

export function limpa(s) {
  return String(s || '')
    .normalize('NFKD')
    .replace(/[^\x00-\x7f]/g, c => GREGO[c.toLowerCase()] || c)
    .replace(/[\u0300-\u036f\u200b-\u200f\u2060\ufeff]/g, '')
    .toLowerCase()
    .replace(
      /[а-я]/g,
      c => ({ а: 'a', с: 'c', е: 'e', о: 'o', р: 'p', х: 'x', у: 'y', т: 't', к: 'k', м: 'm', н: 'h', в: 'b' })[c] || c,
    );
}

const acha = L => {
  for (const w of L) if (w.length > 1) for (const [m, re] of DIC) if (re.test(w)) return m;
  return '';
};

export function ofensa(texto) {
  const t = limpa(texto),
    semNum = w => (/^\d+$/.test(w) ? w : w.replace(/[0134578 9@$!|€£]/g, c => LEET[c] ?? c));
  const crus = t.split(/\s+/),
    junto = crus.map(w => semNum(w.replace(/^[^\w@$]+|[^\w@$]+$/g, '')).replace(/[^a-z]/g, '')),
    sep = crus
      .flatMap(w => w.split(/[^a-z0-9@$!|€£]+/))
      .map(w => semNum(w).replace(/[^a-z]/g, ''))
      .filter(Boolean);
  let m = acha(sep) || acha(junto);
  if (m) return m;
  const forte = L => acha(L.filter(w => w.length > 3));
  if ((m = forte(crus.map(w => w.replace(/[^a-z]/g, ''))) || forte(sep.map(w => w.replace(/v/g, 'u'))))) return m;
  for (let i = 1; i < sep.length; i++)
    if (
      sep[i].length < 3 &&
      sep[i - 1].length < 3 &&
      sep[i].length + sep[i - 1].length === 4 &&
      (m = forte([sep[i - 1] + sep[i]]))
    )
      return m;
  /* letras soltas: "p u t a" vira uma palavra só */
  let b = '';
  const soltas = [];
  for (const w of [...sep, '--']) {
    if (w.length === 1) b += w;
    else {
      if (b.length > 2) soltas.push(b);
      b = '';
    }
  }
  if ((m = acha(soltas))) return m;
  const f = sep.map(w => w.replace(/(.)\1{2,}/g, '$1')).join(' ');
  for (const [k, re] of FRASES) if (re.test(f)) return k;
  return '';
}

export const MOTIVO = { racismo: 'ofensa racista', homofobia: 'ofensa homofóbica', xingamento: 'xingamento' };
