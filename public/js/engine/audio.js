/* =====================================================================
   SOM E MÚSICA — músicas em assets/audio/music, efeitos em assets/audio/sfx
   (tudo composto e sintetizado por código: arte/som/music.py e arte/som/sfx.py)
   O navegador só libera som depois do primeiro clique ou tecla.
   Volume e atalhos ficam em CFG (salvo neste aparelho).
   ===================================================================== */
const CFG_KEY = 'aldor-cfg';
const CFG = Object.assign({ music: .45, sfx: .7, mute: false, keys: {} }, (() => { try { return JSON.parse(localStorage.getItem(CFG_KEY)) || {} } catch (e) { return {} } })());
function saveCfg() { try { localStorage.setItem(CFG_KEY, JSON.stringify(CFG)) } catch (e) { } }
const SFX = {   // arquivos em assets/audio/sfx (sons sintetizados por código: arte/som/sfx.py)
  melee: ['golpe1', 'golpe2', 'golpe3'], fire: ['fogo1', 'fogo2'], arrow: ['flecha'], magic: ['magia'],
  coins: ['moedas'], sell: ['venda'], heal: ['cura'], click: ['clique'], fishing: ['pesca'], splash: ['respingo'], catch: ['fisgada'],
  hammer: ['martelo'], clang: ['metal'], bell: ['sino'], page: ['pagina'], door: ['porta'], portal: ['portal'], boss: ['rugido1', 'rugido2'],
  levelup: ['nivel'], tadaa: ['tada'], quest: ['missao'], window: ['janela'], login: ['entrar'], loot: ['sino'], dig: ['cavar'], harvest: ['colher'],
  water: ['agua'], eat: ['comer'], mine: ['minerar1', 'minerar2'], die: ['ossos'], undead: ['morto1', 'morto2'], orc: ['orc1', 'orc2'], rat: ['rato'], wolf: ['lobo'], evil: ['risada'],
};
const MUSIC = { login: 'tema_aldor', aurora: 'vila_aurora', boss: 'batalha_chefe', natal: 'noite_de_natal', esgoto: 'esgotos', floresta: 'mata_sombria', pantano: 'mata_sombria', cripta: 'cripta', mina: 'minas', caverna: 'minas', gelo: 'gelo_eterno', lava: 'masmorra', abismo: 'masmorra', cristal: 'cripta', dungeon: 'masmorra' };
let ACX = null; const ABUF = {}, ALAST = {};
function audioUnlock() { if (ACX) return; try { ACX = new (window.AudioContext || window.webkitAudioContext)() } catch (e) { return } audioScene() }
addEventListener('pointerdown', audioUnlock, { once: false, passive: true }); addEventListener('keydown', audioUnlock, { passive: true });
async function abuf(name) {
  if (ABUF[name]) return ABUF[name];
  return ABUF[name] = fetch('assets/audio/sfx/' + name + '.ogg').then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => ACX.decodeAudioData(b, ok, no))).catch(() => null);
}
function sfx(kind, vol = 1) {
  if (!ACX || CFG.mute || !CFG.sfx) return; const L = SFX[kind]; if (!L) return; const t = performance.now(); if (t - (ALAST[kind] || 0) < 70) return; ALAST[kind] = t;
  abuf(pick(L)).then(b => { if (!b) return; const s = ACX.createBufferSource(), g = ACX.createGain(); s.buffer = b; s.playbackRate.value = .94 + Math.random() * .12; g.gain.value = CFG.sfx * vol * .8; s.connect(g).connect(ACX.destination); s.start() });
}
const MUS = { el: null, cur: '', fade: null };
const MUS_MIGRA = { 'town-01': 'vila_aurora', adventurers_wish: 'tema_aldor', warriors_fight: 'batalha_chefe', christmastree: 'noite_de_natal', sewers: 'esgotos', spooky_forest: 'mata_sombria', eerie_curious: 'cripta', the_forsaken_mine: 'minas', ice_cave: 'gelo_eterno', dark_quest: 'masmorra', jump_and_run_tropics: 'porto_coral', come_to_rest: 'lar_doce_lar' };
const MUSIC_LIST = ['vila_aurora', 'porto_coral', 'gelo_eterno', 'lar_doce_lar', 'tema_aldor', 'noite_de_natal', 'mata_sombria', 'cripta', 'esgotos', 'minas', 'masmorra', 'batalha_chefe'];
function playMusic(track) {
  track = MUS_MIGRA[track] || track;
  if (MUS.cur === track) return; MUS.cur = track; const old = MUS.el;
  if (old) { const o = old; let v = o.volume; const f = setInterval(() => { v -= .05; if (v <= 0) { clearInterval(f); o.pause() } else o.volume = v }, 60) }
  if (!track || !ACX) { MUS.el = null; return }
  const a = new Audio('assets/audio/music/' + track + '.ogg'); a.loop = true; a.volume = 0; MUS.el = a; a.play().catch(() => { });
  let v = 0; const tgt = () => CFG.mute ? 0 : CFG.music; const f = setInterval(() => { v = Math.min(tgt(), v + .03); a.volume = v; if (v >= tgt()) clearInterval(f) }, 80);
}
function musicVolume() { if (MUS.el) MUS.el.volume = CFG.mute ? 0 : CFG.music }
/* escolhe a música do lugar atual */
function audioScene() {
  if (!ACX) return;
  if (typeof SCREEN !== 'undefined' && SCREEN !== 'game') return playMusic(MUSIC.login);
  if (!MAP) return;
  if (MAP.kind === 'dungeon') { if (RUN && RUN.bossAlive) return playMusic(MUSIC.boss); return playMusic(MUSIC[MAP.theme] || (RUN && RUN.d.id === 'natal' ? MUSIC.natal : MUSIC.dungeon)) }
  playMusic(MAP.def.musica || MUSIC.aurora);
}
