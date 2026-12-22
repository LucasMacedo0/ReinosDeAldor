/* ---------------- carregamento ---------------- */
const IMGC = {};
function img(src) { if (IMGC[src]) return IMGC[src]; return IMGC[src] = new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Falha ao carregar ' + src)); i.src = src }) }
async function json(src) { const r = await fetch(src); if (!r.ok) throw new Error('Falha ao carregar ' + src); return r.json() }
async function loadBase(progress) {
  const NPCS_L = ['mirela', 'tobias', 'bruno', 'brasa', 'lira', 'safira', 'marta', 'hiro', 'tome', 'durga', 'kaia', 'valeria', 'elandra', 'noel', 'cid1', 'cid2', 'cid3', 'cid4'];
  const jobs = [['city', () => json('assets/city.json')], ['cityImg', () => img('assets/city.jpg')], ['cityAtlas', () => img('assets/city_atlas.png')], ['cityMini', () => img('assets/city_mini.jpg')],
    ['dthemes', () => json('assets/dungeon/themes.json')], ['decor', () => img('assets/dungeon/decor.png')], ['meta', () => json('assets/chars/meta.json')], ['monMeta', () => json('assets/mon/meta.json')], ['floors', () => img('assets/floors/floors.jpg')], ['extra', () => json('assets/extra.json')], ['extraAtlas', () => img('assets/extra.png')], ['castelo', () => img('assets/castelo.png')], ['faces', () => json('assets/chars/faces_meta.json').catch(() => null)], ['fxj', () => json('assets/fx/fx.json')], ['fxl', () => img('assets/fx/fx_l.png')], ['fxc', () => img('assets/fx/fx_c.png')], ['altm', () => json('assets/chars/alt_meta.json').catch(() => null)]];
  let done = 0, total = jobs.length + NPCS_L.length + 100;
  const tick = () => progress(++done / total);
  await Promise.all(jobs.map(async ([k, f]) => { A[k] = await f(); tick() }));
  const files = new Set(); const m = A.meta;
  if (A.faces) { const F = A.faces; for (const bt of ['male', 'female']) { const b = m.base[bt], fb = F.base[bt]; Object.assign(b.hair, fb.hair); b.eyeSt = fb.eyeSt; b.brows = fb.brows; b.marks = fb.marks; m.hair[bt] = F.hair[bt]; for (const k of ['eyeSt', 'marks']) for (const v in b[k]) b[k][v].forEach(e => files.add(e.f)); b.brows.forEach(e => files.add(e.f)) } m.eyesStyles = F.eyesStyles; m.marks = F.marks }
  for (const bt of ['male', 'female']) { const b = m.base[bt]; for (const k of ['body', 'head', 'hair']) for (const v in b[k]) b[k][v].forEach(e => files.add(e.f)); b.eyes.forEach(e => files.add(e.f)); (b.beard || []).forEach(e => files.add(e.f)) }
  if (A.altm) for (const c in A.altm) if (m.classes[c]) m.classes[c].alt = A.altm[c];
  for (const c in m.classes) { const C = m.classes[c]; if (C.alt) { C.alt.layers.forEach(e => files.add(e.f)); for (const k of ['body', 'head']) if (C.alt[k]) for (const v in C.alt[k]) C.alt[k][v].forEach(e => files.add(e.f)) } C.layers.forEach(e => files.add(e.f)); for (const k of ['body', 'head']) if (C[k]) for (const v in C[k]) C[k][v].forEach(e => files.add(e.f)) }
  /* classes novas: cada corpo é uma tira só, com as camadas empilhadas (recortada aqui) */
  const STRIP = [['legs', 20, 'legs'], ['feet', 25, 'feet'], ['chest', 40, 'chest'], ['det', 45, 'fix'], ['acc', 85, 'acc'], ['hatfix', 131, 'hatfix'], ['arma', 140, 'fix']], strips = [];
  for (const [c, bt] of [['monge', 'male'], ['invocador', 'female']]) { const mk = b => { const o = { bt: b, layers: STRIP.map(([n, z, g]) => ({ f: `${c}_${b}_${n}`, z, g })) }; if (b === 'male') { o.body = {}; o.head = {}; for (const t of m.tones) { o.body[t] = [{ f: `male_body_${t}_std.png`, z: 10 }]; o.head[t] = [{ f: `male_head_${t}_std.png`, z: 100 }] } } return o }; m.classes[c] = { ...mk(bt), hideHair: false, hatTint: null, alt: mk(bt === 'male' ? 'female' : 'male') }; for (const b of ['male', 'female']) strips.push([c, b]) }
  for (const t of m.tones) for (const k of ['body', 'head']) files.add(`male_${k}_${t}_std.png`);
  total = jobs.length + NPCS_L.length + files.size + strips.length;
  await Promise.all([...strips.map(async ([c, b]) => { const im = await img(`assets/chars/${c}_${b}.png?v=30`); STRIP.forEach(([n], i) => { const cv = document.createElement('canvas'); cv.width = 832; cv.height = 1088; cv.getContext('2d').drawImage(im, 0, 1088 * i, 832, 1088, 0, 0, 832, 1088); A.layers[`${c}_${b}_${n}`] = cv }); tick() }), ...[...files].map(async f => { A.layers[f] = await img('assets/chars/layers/' + f + '?v=17'); tick() }), ...NPCS_L.map(async n => { A.lpc[n] = await img('assets/chars/' + n + '.png'); tick() })]);
}
async function ensureSprites(keys) {
  await Promise.all(keys.map(async k => {
    const [t, n] = sprKey(k).split(':');
    if (t === 'm3' && !A.mon[n]) A.mon[n] = await img('assets/mon/' + n + '.png');
    if (t === 'lpc' && !A.lpc[n]) A.lpc[n] = await img('assets/chars/' + n + '.png');
    if (t === 'st' && !A.st[n]) A.st[n] = await img('assets/st/' + n + '.png');
    if (t === 'cu' && !A.cu[n]) { const c = customSprites()[n]; if (c) A.cu[n] = await img(c.data || c.file) }
  }));
}
/* monstros com imagem enviada pelo ADM (folha 3 colunas × 4 linhas, igual às do Stendhal) */
function customSprites() { let ls = {}; try { ls = JSON.parse(localStorage.getItem('aldor-adm-sprites')) || {} } catch (e) { } return { ...(typeof CUSTOM_SPRITES !== 'undefined' ? CUSTOM_SPRITES : {}), ...ls } }
/* nomes antigos de imagens (de versões anteriores) → arte nova */
const SPR_MIGRA = {"lpc:rato":"m3:rato","st:bat":"m3:morcego","st:giantrat":"m3:ratazana","st:archrat":"m3:arquirato","lpc:lobo":"m3:lobo","st:wolf":"m3:lobo_cinza","lpc:javali":"m3:javali","lpc:lobo_alfa":"m3:lobo_alfa","lpc:goblin":"m3:goblin","st:kobold":"m3:kobold","lpc:orc":"m3:orc","lpc:orc_chefe":"m3:orc_chefe","lpc:esqueleto":"m3:esqueleto","lpc:zumbi":"m3:zumbi","st:mummy":"m3:mumia","lpc:rei":"m3:rei","lpc:lagarto":"m3:lagarto","st:frogman":"m3:sapo","st:poison_shroom":"m3:cogumelo","st:lamia":"m3:lamia","lpc:minotauro":"m3:minotauro","st:stone_golem":"m3:golem","lpc:troll":"m3:troll","lpc:minotauro_rei":"m3:minotauro_rei","st:ice_elemental":"m3:elemental_gelo","st:ice_golem":"m3:golem_gelo","lpc:esqueleto_gelo":"m3:esqueleto_gelo","st:ice_giant":"m3:gigante_gelo","lpc:demonio":"m3:demonio","st:fire_elemental":"m3:elemental_fogo","lpc:esqueleto_fogo":"m3:esqueleto_fogo","st:balrog":"m3:balrog","lpc:vampiro":"m3:vampiro","st:gargoyle":"m3:gargula","st:beholder":"m3:observador","st:dark_angel":"m3:serafim","lpc:lagarto_dragao":"m3:draconiano","st:dark_gargoyle":"m3:gargula_negra","st:chaos_warrior":"m3:cavaleiro_caos","st:red_dragon":"m3:dragao","st:killer_snowflake":"m3:floco","st:polar_bear":"m3:urso_polar","lpc:krampus":"m3:krampus","st:pet_cat":"m3:pet_gato","st:pet_fox":"m3:pet_raposa","st:pet_bear":"m3:pet_urso","st:pet_fairy":"m3:pet_fada","st:pet_pegasus":"m3:pet_pegaso","st:pet_dragon":"m3:pet_dragao","st:pet_reindeer":"m3:pet_rena","lpc:zumbi_putrido":"m3:zumbi"};
const sprKey = k => SPR_MIGRA[k] || k;
function spr(key) {
  const [t, n] = sprKey(key).split(':');
  if (t === 'm3') return { type: 'm3', img: A.mon[n], m: (A.monMeta || {})[n] || { fw: 64, ns: 1, foot: 4, h: 40, walk: 6, atk: 5, die: 5 } };
  if (t === 'lpc') return { type: 'lpc', img: A.lpc[n] };
  if (t === 'cu') { const c = customSprites()[n] || { fw: 48, fh: 64 }; return c.lpc ? { type: 'lpc', img: A.cu[n] } : { type: 'st', img: A.cu[n], fw: c.fw, fh: c.fh } }
  return { type: 'st', img: A.st[n], fw: ((A.stSizes || {})[n] || [48, 64])[0], fh: ((A.stSizes || {})[n] || [48, 64])[1] };
}
