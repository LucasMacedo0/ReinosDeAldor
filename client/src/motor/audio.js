import '../core/estado.js'; // ordem de carga
import { pick } from '../core/util.js';
import { MAP, RUN } from '../core/estado.js';
import { SCREEN } from '../interface/base.js';
import { OL } from '../rede/online.js';
/* =====================================================================
   SOM E MÚSICA — músicas em assets/audio/music, efeitos em assets/audio/sfx
   (tudo composto e sintetizado por código: arte/som/music.py e arte/som/sfx.py)
   O navegador só libera som depois do primeiro clique ou tecla.
   Volume e atalhos ficam em CFG (salvo neste aparelho).
   ===================================================================== */
const CFG_KEY = 'aldor-cfg';
const CFG = Object.assign(
  { music: 0.2, sfx: 0.2, mute: false, keys: {} },
  (() => {
    try {
      return JSON.parse(localStorage.getItem(CFG_KEY)) || {};
    } catch (e) {
      return {};
    }
  })(),
);
if (!CFG.v66) {
  CFG.v66 = 1;
  CFG.music = 0.2;
  CFG.sfx = 0.2;
  saveCfg();
} // v66: todo mundo começa com 20% de volume
function saveCfg() {
  try {
    localStorage.setItem(CFG_KEY, JSON.stringify(CFG));
  } catch (e) {}
}
const SFX = {
  // arquivos em assets/audio/sfx (sons sintetizados por código: arte/som/sfx.py)
  melee: ['golpe1', 'golpe2', 'golpe3'],
  fire: ['fogo1', 'fogo2'],
  arrow: ['flecha'],
  magic: ['magia'],
  coins: ['moedas'],
  sell: ['venda'],
  heal: ['cura'],
  click: ['clique'],
  fishing: ['pesca'],
  splash: ['respingo'],
  catch: ['fisgada'],
  hammer: ['martelo'],
  clang: ['metal'],
  bell: ['sino'],
  page: ['pagina'],
  door: ['porta'],
  portal: ['portal'],
  boss: ['rugido1', 'rugido2'],
  levelup: ['nivel'],
  tadaa: ['tada'],
  quest: ['missao'],
  window: ['janela'],
  login: ['entrar'],
  loot: ['sino'],
  dig: ['cavar'],
  harvest: ['colher'],
  water: ['agua'],
  eat: ['comer'],
  mine: ['minerar1', 'minerar2'],
  die: ['ossos'],
  undead: ['morto1', 'morto2'],
  orc: ['orc1', 'orc2'],
  rat: ['rato'],
  wolf: ['lobo'],
  evil: ['risada'],
};
const MUSIC = {
  login: 'm66_login',
  aurora: 'm66_aurora',
  boss: 'm66_chefe',
  arena: 'm66_arena',
  eventos: 'm66_eventos',
  torre: 'm66_torre',
  guilda: 'm66_guilda',
  natal: 'noite_de_natal',
  esgoto: 'm66_cripta',
  floresta: 'm66_floresta',
  pantano: 'm66_floresta',
  cripta: 'm66_cripta',
  mina: 'm66_minas',
  caverna: 'm66_minas',
  gelo: 'm66_gelo',
  lava: 'm66_forja',
  abismo: 'm66_abismo',
  cristal: 'm66_abismo',
  dungeon: 'm66_cripta',
}; // v66: compostas no motor do BeepBox (ferramentas_arte/som/beepbox)
let ACX = null;
const ABUF = {},
  ALAST = {};
function audioUnlock() {
  if (ACX) return;
  try {
    ACX = new (window.AudioContext || window.webkitAudioContext)();
  } catch (e) {
    return;
  }
  audioScene();
}
addEventListener('pointerdown', audioUnlock, { once: false, passive: true });
addEventListener('keydown', audioUnlock, { passive: true });
/* trovão feito na hora: ruído grave que rola e some. perto = 0 a 1 */
let TROVAO = null;
function trovao(perto = 0.6) {
  if (!ACX || CFG.mute || !CFG.sfx || document.hidden) return;
  if (!TROVAO) {
    const n = ACX.sampleRate * 3.2,
      b = ACX.createBuffer(1, n, ACX.sampleRate),
      d = b.getChannelData(0);
    let v = 0;
    for (let i = 0; i < n; i++) {
      const t = i / ACX.sampleRate;
      v = (v + 0.02 * (Math.random() * 2 - 1)) / 1.02; // ruído marrom
      d[i] = v * 5 * Math.min(1, t * 14) * Math.exp(-t * 1.3) * (0.7 + 0.3 * Math.sin(t * 9 + Math.sin(t * 23)));
    }
    TROVAO = b;
  }
  const s = ACX.createBufferSource(),
    f = ACX.createBiquadFilter(),
    g = ACX.createGain();
  s.buffer = TROVAO;
  s.playbackRate.value = 0.8 + Math.random() * 0.3;
  f.type = 'lowpass';
  f.frequency.value = 160 + perto * 420;
  g.gain.value = CFG.sfx * (0.5 + perto * 0.9);
  s.connect(f).connect(g).connect(ACX.destination);
  s.start();
}
async function abuf(name) {
  if (ABUF[name]) return ABUF[name];
  return (ABUF[name] = fetch('assets/audio/sfx/' + name + '.ogg')
    .then(r => r.arrayBuffer())
    .then(b => new Promise((ok, no) => ACX.decodeAudioData(b, ok, no)))
    .catch(() => {
      delete ABUF[name]; // a internet piscou: na próxima vez tenta de novo, em vez de ficar mudo
      return null;
    }));
}
function sfx(kind, vol = 1) {
  if (!ACX || CFG.mute || !CFG.sfx) return;
  const L = SFX[kind];
  if (!L) return;
  const t = performance.now();
  if (t - (ALAST[kind] || 0) < 70) return;
  ALAST[kind] = t;
  abuf(pick(L)).then(b => {
    if (!b) return;
    const s = ACX.createBufferSource(),
      g = ACX.createGain();
    s.buffer = b;
    s.playbackRate.value = 0.94 + Math.random() * 0.12;
    g.gain.value = CFG.sfx * vol * 0.8;
    s.connect(g).connect(ACX.destination);
    s.start();
  });
}
const MUS = { el: null, cur: '', fade: null };
/* nomes antigos (cidades salvas pelo ADM) viram as músicas novas */
const MUS_MIGRA = {
  'town-01': 'm66_aurora',
  vila_aurora: 'm66_aurora',
  adventurers_wish: 'm66_login',
  tema_aldor: 'm66_login',
  warriors_fight: 'm66_chefe',
  batalha_chefe: 'm66_chefe',
  christmastree: 'noite_de_natal',
  sewers: 'm66_cripta',
  esgotos: 'm66_cripta',
  spooky_forest: 'm66_floresta',
  mata_sombria: 'm66_floresta',
  eerie_curious: 'm66_cripta',
  cripta: 'm66_cripta',
  the_forsaken_mine: 'm66_minas',
  minas: 'm66_minas',
  ice_cave: 'm66_nevalia',
  gelo_eterno: 'm66_nevalia',
  dark_quest: 'm66_forja',
  masmorra: 'm66_forja',
  jump_and_run_tropics: 'm66_porto',
  porto_coral: 'm66_porto',
  come_to_rest: 'm66_guilda',
  lar_doce_lar: 'm66_guilda',
};
const MUSIC_LIST = [
  'm66_aurora',
  'm66_porto',
  'm66_nevalia',
  'm66_taverna',
  'm66_guilda',
  'm66_login',
  'noite_de_natal',
  'm66_floresta',
  'm66_cripta',
  'm66_minas',
  'm66_gelo',
  'm66_forja',
  'm66_abismo',
  'm66_eventos',
  'm66_arena',
  'm66_chefe',
  'm66_torre',
];
function playMusic(track) {
  track = MUS_MIGRA[track] || track;
  if (MUS.cur === track) return;
  MUS.cur = track;
  const old = MUS.el;
  if (old) {
    const o = old;
    let v = o.volume;
    const f = setInterval(() => {
      v -= 0.05;
      if (v <= 0) {
        clearInterval(f);
        o.pause();
      } else o.volume = v;
    }, 60);
  }
  if (!track || !ACX) {
    MUS.el = null;
    return;
  }
  const a = new Audio('assets/audio/music/' + track + '.ogg');
  a.loop = true;
  a.volume = 0;
  a.preload = 'auto';
  MUS.el = a;
  let erros = 0;
  a.onerror = () =>
    ++erros < 7 &&
    setTimeout(() => {
      if (MUS.el !== a) return;
      a.load();
      a.play().catch(() => {});
    }, 4000 * erros);
  a.play().catch(() => {});
  let v = 0;
  const tgt = () => (CFG.mute ? 0 : CFG.music);
  const f = setInterval(() => {
    if (MUS.el !== a) return clearInterval(f);
    v = Math.min(tgt(), v + 0.01);
    a.volume = v;
    if (v >= tgt()) clearInterval(f);
  }, 80);
}
function musicVolume() {
  if (MUS.el) MUS.el.volume = CFG.mute ? 0 : CFG.music;
}
/* escolhe a música do lugar atual */
function audioScene() {
  if (!ACX) return;
  if (typeof SCREEN !== 'undefined' && SCREEN !== 'game') return playMusic(MUSIC.login);
  if (!MAP) return;
  if (typeof OL !== 'undefined' && OL.pvp) return playMusic(MUSIC.arena);
  if (MAP.kind === 'dungeon') {
    if (RUN && RUN.bossAlive) return playMusic(MUSIC.boss);
    if (RUN && RUN.d.torre) return playMusic(MUSIC.torre);
    return playMusic(MUSIC[MAP.theme] || (RUN && RUN.d.id === 'natal' ? MUSIC.natal : MUSIC.dungeon));
  }
  playMusic(MAP.def.musica || MUSIC.aurora);
}

export { musicVolume, CFG, sfx, trovao, audioScene, saveCfg, MUSIC_LIST, playMusic, MUSIC, ACX };
export function $set_audioScene(v) {
  return (audioScene = v);
}
