import './audio.js'; // ordem de carga
import { CUSTOM_SPRITES } from '../dados/sprites-importados.js';
import { A } from '../core/estado.js';
/* ---------------- carregamento ---------------- */
const IMGC = {};
/* v197: a internet pisca, e uma imagem só não pode estragar a partida: tenta mais quatro vezes, em uns 11 segundos. Se não veio mesmo, a falha
   não fica guardada. Antes ficava, e a dungeon não abria mais (ou o monstro vinha invisível) até recarregar a página */
const PAUSA = [500, 1500, 3000, 6000];
async function insiste(pede) {
  for (let n = 0; ; n++)
    try {
      return await pede();
    } catch (e) {
      if (n >= PAUSA.length || e.fim) throw e;
      await new Promise(r => setTimeout(r, PAUSA[n]));
    }
}
function img(src) {
  if (!IMGC[src]) {
    const p = (IMGC[src] = insiste(() => abre(src)));
    p.catch(() => IMGC[src] === p && delete IMGC[src]);
  }
  return IMGC[src];
}
function abre(src) {
  return new Promise((ok, no) => {
    const i = new Image();
    i.onload = () =>
      i.decode
        ? i.decode().then(
            () => ok(i),
            () => ok(i),
          )
        : ok(i);
    i.onerror = () => no(new Error('Falha ao carregar ' + src));
    i.src = src;
  });
}
const json = src =>
  insiste(async () => {
    const r = await fetch(src);
    if (!r.ok) throw Object.assign(new Error('Falha ao carregar ' + src), { fim: r.status < 500 }); // não existe: insistir não adianta
    return r.json();
  });
async function loadBase(progress) {
  const NPCS_L = [
    'mirela',
    'tobias',
    'bruno',
    'brasa',
    'lira',
    'safira',
    'marta',
    'hiro',
    'tome',
    'durga',
    'kaia',
    'valeria',
    'elandra',
    'noel',
    'cid1',
    'cid2',
    'cid3',
    'cid4',
  ];
  const jobs = [
    ['city', () => json('assets/city.json?v=31')],
    ['cityImg', () => img('assets/city.webp?v=35')],
    ['cityAtlas', () => img('assets/city_atlas.webp?v=31')],
    ['cityMini', () => img('assets/city_mini.jpg?v=35')],
    [
      'hdHeroi',
      () =>
        json('assets/chars/hd/camadas.json?v=143').then(
          l => new Set(l),
          () => null,
        ),
    ],
    ['hdPecas', () => json('assets/hd/pecas.json?v=140').catch(() => null)],
    ['dthemes', () => json('assets/dungeon/themes.json?v=31')],
    ['decor', () => img('assets/dungeon/decor.webp?v=31')],
    ['pack', () => json('assets/chars/pacote.json?v=31')],
    ['meta', () => json('assets/chars/meta.json')],
    ['monMeta', () => json('assets/mon/meta.json?v=161')],
    ['floors', () => img('assets/floors/floors.webp?v=34')],
    ['extra', () => json('assets/extra.json?v=35')],
    ['extraAtlas', () => img('assets/extra.webp?v=35')],
    ['extra2', () => json('assets/extra2.json?v=35')],
    ['extra2Atlas', () => img('assets/extra2.webp?v=35')],
    ['extra3', () => json('assets/extra3.json?v=36')],
    ['extra3Atlas', () => img('assets/extra3.webp?v=36')],
    ['extra4', () => json('assets/extra4.json?v=46')],
    ['extra4Atlas', () => img('assets/extra4.webp?v=46')],
    ['extra5', () => json('assets/extra5.json?v=99')],
    ['tufos', () => img('assets/tufos.webp?v=34')],
    ['faces', () => json('assets/chars/faces_meta.json').catch(() => null)],
    ['fx5', () => img('assets/fx/efeitos45.webp?v=45')],
    ['fx4', () => img('assets/fx/efeitos.webp?v=31')],
    ['fx49', () => img('assets/fx/bichos49.webp?v=49').catch(() => null)],
    ['fxj', () => json('assets/fx/fx.json')],
    ['fxl', () => img('assets/fx/fx_l.png')],
    ['fxc', () => img('assets/fx/fx_c.png')],
    ['altm', () => json('assets/chars/alt_meta.json').catch(() => null)],
  ];
  let done = 0,
    total = jobs.length + NPCS_L.length;
  const tick = () => progress(++done / total);
  await Promise.all(
    jobs.map(async ([k, f]) => {
      A[k] = await f();
      tick();
    }),
  );
  {
    const X = A.extra2;
    for (const k in X.rects) {
      const r = X.rects[k];
      r.at = 2;
      A.extra[k] = r;
    }
    A.luzObj = X.luz;
    A.fumObj = X.fumaca;
    A.grupoObj = X.grupo;
    const Y = A.extra3;
    for (const k in Y.rects) {
      const r = Y.rects[k];
      r.at = 3;
      A.extra[k] = r;
    }
    Object.assign(A.luzObj, Y.luz);
    Object.assign(A.grupoObj, Y.grupo);
    const Z = A.extra4;
    for (const k in Z.rects) {
      const r = Z.rects[k];
      r.at = 4;
      A.extra[k] = r;
    }
    Object.assign(A.grupoObj, Z.grupo);
    const N9 = A.extra5;
    for (const k in N9.rects) {
      const r = N9.rects[k];
      r.at = 10 + r[8];
      A.extra[k] = r;
    }
    Object.assign(A.luzObj, N9.luz);
    Object.assign(A.fumObj, N9.fumaca);
    Object.assign(A.grupoObj, N9.grupo);
    A.vis = N9.vis;
    A.pe9 = N9.pe;
    A.nome9 = N9.nome;
  } // catálogo novo do editor (v35)
  const m = A.meta;
  if (A.faces) {
    const F = A.faces;
    for (const bt of ['male', 'female']) {
      const b = m.base[bt],
        fb = F.base[bt];
      Object.assign(b.hair, fb.hair);
      b.eyeSt = fb.eyeSt;
      b.brows = fb.brows;
      b.marks = fb.marks;
      m.hair[bt] = F.hair[bt];
    }
    m.eyesStyles = F.eyesStyles;
    m.marks = F.marks;
  }
  if (A.altm) for (const c in A.altm) if (m.classes[c]) m.classes[c].alt = A.altm[c];
  /* classes novas: cada corpo é uma tira só, com as camadas empilhadas (recortada aqui) */
  const STRIP = [
    ['legs', 20, 'legs'],
    ['feet', 25, 'feet'],
    ['chest', 40, 'chest'],
    ['det', 45, 'fix'],
    ['acc', 85, 'acc'],
    ['hatfix', 131, 'hatfix'],
    ['arma', 140, 'fix'],
  ];
  for (const [c, bt] of [
    ['monge', 'male'],
    ['invocador', 'female'],
  ]) {
    const mk = b => {
      const o = { bt: b, layers: STRIP.map(([n, z, g]) => ({ f: `${c}_${b}_${n}`, z, g })) };
      if (b === 'male') {
        o.body = {};
        o.head = {};
        for (const t of m.tones) {
          o.body[t] = [{ f: `male_body_${t}_std.png`, z: 10 }];
          o.head[t] = [{ f: `male_head_${t}_std.png`, z: 100 }];
        }
      }
      return o;
    };
    m.classes[c] = { ...mk(bt), hideHair: false, hatTint: null, alt: mk(bt === 'male' ? 'female' : 'male') };
  }
  await Promise.all(
    NPCS_L.map(async n => {
      A.lpc[n] = await img('assets/chars/' + n + '.png?v=143');
      A.lpc[n]._npc = n; // tem versão HD em chars/hd (heroi-hd.js)
      tick();
    }),
  );
}
/* pets da v59: folhas empilhadas num arquivo só (base, armadura e arma; ou os lados Sombrio e Divino) */
const PET_NOVO = /^pet_(lobo|tartaruga|coruja|golem|espirito|corvo|tigre|astro|nevasca)$/;
function pet59(n) {
  const q = /^(pet_[a-z]+?)(?:_(ar|wp|som|div))?$/.exec(n);
  return q && (q[2] === 'som' || q[2] === 'div' || PET_NOVO.test(q[1])) ? [q[1], q[2] || ''] : null;
}
const urlMon = n =>
  'assets/mon/' + n + ((A.monMeta[n] || {}).hd ? '.webp?v=90' : '.png' + (n.startsWith('pet_') ? '?v=46' : ''));
/* v186: com o herói na cidade, baixa aos poucos as imagens da dungeon em que ele costuma entrar. Só guarda no aparelho (sw.js):
   nada é aberto nem ocupa memória. Uma de cada vez, para não disputar a internet com o jogo */
const ADIANTADO = new Set();
async function adianta(keys, urls) {
  const N = navigator;
  if (!N.serviceWorker || !N.serviceWorker.controller || (N.connection && N.connection.saveData)) return;
  for (const k of keys) {
    const [t, n] = sprKey(k).split(':');
    if (t === 'm3' && !A.mon[n] && !pet59(n)) urls.push(urlMon(n));
  }
  for (const u of urls) {
    if (ADIANTADO.has(u) || IMGC[u]) continue;
    ADIANTADO.add(u);
    try {
      await (await fetch(u, { priority: 'low' })).blob();
    } catch (e) {
      return;
    }
  }
}
async function ensureSprites(keys) {
  await Promise.all(
    keys.map(async k => {
      const [t, n] = sprKey(k).split(':');
      if (t === 'm3' && !A.mon[n] && pet59(n)) {
        const [b, q] = pet59(n),
          evo = q === 'som' || q === 'div',
          F = evo ? b + '_evo' : b,
          im = await img(`assets/mon/${F}.webp?v=59`),
          m = A.monMeta[n] || A.monMeta[b],
          w = m.fw * 7,
          h = m.fw * 9,
          i = evo ? (q === 'div' ? 1 : 0) : { ar: 1, wp: 2 }[q] || 0,
          c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        c.getContext('2d').drawImage(im, 0, Math.round((i * im.height) / (evo ? 2 : 3)), w, h, 0, 0, w, h);
        A.mon[n] = c;
      }
      if (t === 'm3' && !A.mon[n]) A.mon[n] = await img(urlMon(n));
      if (t === 'lpc' && !A.lpc[n]) A.lpc[n] = await img('assets/chars/' + n + '.png');
      if (t === 'st' && !A.st[n]) A.st[n] = await img('assets/st/' + n + '.png');
      if (t === 'cu' && !A.cu[n]) {
        const c = customSprites()[n];
        if (c) A.cu[n] = await img(c.data || c.file);
      }
    }),
  );
}
/* monstros com imagem enviada pelo ADM (folha 3 colunas × 4 linhas, igual às do Stendhal) */
function customSprites() {
  let ls = {};
  try {
    ls = JSON.parse(localStorage.getItem('aldor-adm-sprites')) || {};
  } catch (e) {}
  return { ...(typeof CUSTOM_SPRITES !== 'undefined' ? CUSTOM_SPRITES : {}), ...ls };
}
/* nomes antigos de imagens (de versões anteriores) → arte nova */
const SPR_MIGRA = {
  'lpc:rato': 'm3:rato',
  'st:bat': 'm3:morcego',
  'st:giantrat': 'm3:ratazana',
  'st:archrat': 'm3:arquirato',
  'lpc:lobo': 'm3:lobo',
  'st:wolf': 'm3:lobo_cinza',
  'lpc:javali': 'm3:javali',
  'lpc:lobo_alfa': 'm3:lobo_alfa',
  'lpc:goblin': 'm3:goblin',
  'st:kobold': 'm3:kobold',
  'lpc:orc': 'm3:orc',
  'lpc:orc_chefe': 'm3:orc_chefe',
  'lpc:esqueleto': 'm3:esqueleto',
  'lpc:zumbi': 'm3:zumbi',
  'st:mummy': 'm3:mumia',
  'lpc:rei': 'm3:rei',
  'lpc:lagarto': 'm3:lagarto',
  'st:frogman': 'm3:sapo',
  'st:poison_shroom': 'm3:cogumelo',
  'st:lamia': 'm3:lamia',
  'lpc:minotauro': 'm3:minotauro',
  'st:stone_golem': 'm3:golem',
  'lpc:troll': 'm3:troll',
  'lpc:minotauro_rei': 'm3:minotauro_rei',
  'st:ice_elemental': 'm3:elemental_gelo',
  'st:ice_golem': 'm3:golem_gelo',
  'lpc:esqueleto_gelo': 'm3:esqueleto_gelo',
  'st:ice_giant': 'm3:gigante_gelo',
  'lpc:demonio': 'm3:demonio',
  'st:fire_elemental': 'm3:elemental_fogo',
  'lpc:esqueleto_fogo': 'm3:esqueleto_fogo',
  'st:balrog': 'm3:balrog',
  'lpc:vampiro': 'm3:vampiro',
  'st:gargoyle': 'm3:gargula',
  'st:beholder': 'm3:observador',
  'st:dark_angel': 'm3:serafim',
  'lpc:lagarto_dragao': 'm3:draconiano',
  'st:dark_gargoyle': 'm3:gargula_negra',
  'st:chaos_warrior': 'm3:cavaleiro_caos',
  'st:red_dragon': 'm3:dragao',
  'st:killer_snowflake': 'm3:floco',
  'st:polar_bear': 'm3:urso_polar',
  'lpc:krampus': 'm3:krampus',
  'st:pet_cat': 'm3:pet_gato',
  'st:pet_fox': 'm3:pet_raposa',
  'st:pet_bear': 'm3:pet_urso',
  'st:pet_fairy': 'm3:pet_fada',
  'st:pet_pegasus': 'm3:pet_pegaso',
  'st:pet_dragon': 'm3:pet_dragao',
  'st:pet_reindeer': 'm3:pet_rena',
  'lpc:zumbi_putrido': 'm3:zumbi',
};
const sprKey = k => SPR_MIGRA[k] || k;
function spr(key) {
  const [t, n] = sprKey(key).split(':');
  if (t === 'm3')
    return {
      type: 'm3',
      n,
      img: A.mon[n],
      m: (A.monMeta || {})[n] || { fw: 64, ns: 1, foot: 4, h: 40, walk: 6, atk: 5, die: 5 },
    };
  if (t === 'lpc') return { type: 'lpc', img: A.lpc[n] };
  if (t === 'cu') {
    const c = customSprites()[n] || { fw: 48, fh: 64 };
    return c.lpc ? { type: 'lpc', img: A.cu[n] } : { type: 'st', img: A.cu[n], fw: c.fw, fh: c.fh };
  }
  return {
    type: 'st',
    img: A.st[n],
    fw: ((A.stSizes || {})[n] || [48, 64])[0],
    fh: ((A.stSizes || {})[n] || [48, 64])[1],
  };
}

export { img, json, adianta, ensureSprites, spr, customSprites, loadBase };
