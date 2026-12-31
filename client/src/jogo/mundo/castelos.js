import '../heroi/mestres.js'; // ordem de carga
import { RELOGIO } from '../../core/relogio.js';
import { INVS, invCidade } from '../../compartilhado/invasao-motor.js';
import { pick, cheb, fmt, esc, T, today, pl } from '../../core/util.js';
import { CH, saveAcct } from '../../servicos/conta.js';
import { $set_track, track } from '../../regras/missoes.js';
import { FLOORS } from '../../dados/pisos.js';
import { rarAte } from '../../dados/dungeons/niveis.js';
import {
  MAP,
  vh,
  camY,
  vw,
  camX,
  P,
  CITIZ,
  now,
  NPCE,
  A,
  ALLY,
  $set_goal,
  $set_CITIZ,
  $set_NPCE,
  $set_ZONES,
  $set_CORPSES,
  $set_ALLY,
  $set_MONS,
  $set_MAP,
} from '../../core/estado.js';
import { sfx, audioScene } from '../../motor/audio.js';
import { TRAJES } from '../../dados/trajes/base.js';
import { defaultLook, buildLook, ela } from '../../motor/personagem/aparencia.js';
import { objFoot, chaoObj, objSrc } from '../../motor/desenho/objetos.js';
import { vruido, tex, chaoK, telaChao } from '../../motor/desenho/chao.js';
import { rnd, part, ring, efeet, flash, burst, FX } from '../../motor/efeitos/particulas.js';
import { npcSprite, $set_npcSprite, CITIES, getCity, buildCityMap } from './cidades.js';
import { ent } from './mapas.js';
import { $set_enterCity, enterCity, findFreeTile, makePlayer } from './viagem.js';
import { $set_updCitizens, updCitizens, spawnPet } from '../pets/aliados.js';
import { $set_enterHouse, enterHouse, miniInterior } from './interiores.js';
import { gq, $set_area } from '../../motor/desenho/quadro.js';
import { $set_useNode, useNode } from '../../motor/controles.js';
import { log, openWin, uiCloseAll, banner } from '../../interface/base.js';
import { uiMapChanged } from '../../interface/hud/hud.js';
import { wardOf } from '../../interface/janelas/guarda-roupa.js';
import { NPC_FN } from '../../interface/janelas/npc.js';
import { olHello } from '../../rede/online.js';
import { giveReward } from '../../rede/social.js';
import { encomenda } from '../../rede/livro.js';
import { IV } from '../eventos/invasao.js';
import { bolhaNpc } from './vida-na-cidade.js';
import { daEpoca } from '../../dados/falas.js';
import { openMestre } from '../heroi/mestres.js';
/* =====================================================================
   REINOS (v36) — os castelos por dentro, os três reis, as pedras de
   viagem, falas soltas dos NPCs e o clima das ruínas.
   Castelo: desenhado por salas (SALAS). Tudo que está fora de uma sala é
   parede. O porão tem celas, adega, tesouro e uma passagem secreta.
   Rei: missão do dia, favor (CH.favor = { cidade: n }) e prêmios.
   ===================================================================== */
const REIS = {
  aurora: {
    nome: 'Rei Aldemar, o Justo',
    trono: 'x:trono_aurora',
    piso: 'marmore',
    pedra: [150, 142, 126],
    face: ['#a89e8a', '#8f8674'],
    tapete: 'fita',
    est: 'x:estandarte',
    look: { cls: 'guardiao', of: 'npc_rei_aurora', beard: true, hairC: '#e8e4da', hair: 'long' },
    bobo: 'Pirueta',
    passagem: 'Ruínas Arcanas',
    lugar: 'as ruínas arcanas',
    fala: [
      'Aldor precisa de heróis, não de estátuas!',
      'Quem comeu o último pernil? Eu era o rei, não era?',
      'Meu avô ergueu este salão. Eu só pago a conta das velas.',
      'Que entre o próximo aventureiro!',
      'A justiça tarda, mas usa coroa.',
      'Mais vinho! …de uva, claro.',
      'Guardem estas palavras: ninguém fica para trás.',
    ],
    miss: { ev: 'kill', q: 60, t: 'Derrote 60 monstros', i: 'crossed-swords' },
    diz: 'Os monstros chegam perto demais dos muros. Preciso de braços fortes.',
  },
  porto: {
    nome: 'Rei Corálio, o Navegante',
    trono: 'x:trono_porto',
    piso: 'laje_clara',
    pedra: [196, 168, 124],
    face: ['#d4b586', '#b8986a'],
    tapete: 'teal',
    est: 'x:estandarte_areia',
    look: { cls: 'guerreiro', of: 'npc_rei_porto', beard: true, hairC: '#3a2a1e', hair: 'long' },
    bobo: 'Marola',
    passagem: 'Enseada dos Piratas',
    lugar: 'a enseada dos piratas',
    fala: [
      'Uma coroa pesa mais que uma âncora, meu amigo!',
      'Já naveguei os sete mares. O melhor é o de casa.',
      'Quem foi que pôs areia no meu trono?!',
      'Içar velas! …força do hábito, desculpem.',
      'O mar dá, o mar tira, e a cozinha frita.',
      'Pirata, eu? Isso foi antes da coroa.',
      'Peixe fresco para todos, por ordem do rei!',
    ],
    miss: { ev: 'pesca', q: 12, t: 'Pesque 12 peixes', i: 'fishing-pole' },
    diz: 'O banquete de hoje depende de você. A despensa está vazia!',
  },
  nevalia: {
    nome: 'Rei Hrodgar, o Urso Branco',
    trono: 'x:trono_nevalia',
    piso: 'laje_escura',
    pedra: [112, 126, 150],
    face: ['#8496b0', '#6c7d96'],
    tapete: 'cloth_b',
    est: 'x:estandarte_gelo',
    look: { cls: 'guardiao', of: 'npc_rei_nevalia', beard: true, hairC: '#f0f0f4', hair: 'xlong' },
    bobo: 'Floco',
    passagem: 'Mina de Cristal',
    lugar: 'a mina de cristal',
    fala: [
      'FECHEM A PORTA! O inverno não foi convidado.',
      'Lutei com um urso. Ele perdeu. Hoje somos amigos.',
      'Mais lenha! Mais histórias! Mais sopa!',
      'O frio faz a gente forte. E um pouco resfriada.',
      'Quem tem coragem senta à minha mesa.',
      'Um rei de verdade carrega a própria lenha.',
      'Escutem o vento… ele está mentindo de novo.',
    ],
    miss: { ev: 'boss', q: 2, t: 'Derrote 2 chefes', i: 'bear-head' },
    diz: 'Os grandes do norte acordaram. Traga-me notícias da queda deles.',
  },
};
/* ---------- desenho: chão das salas e paredes de pedra ---------- */
const SALAS = {
  W: 67,
  H: 56,
  sai: [33, 53],
  salas: [
    { n: 'Salão do Trono', r: [20, 8, 46, 46], p: 'laje_clara' },
    { n: 'Entrada', r: [31, 47, 35, 53], p: 'laje_clara' },
    { n: 'Biblioteca', r: [3, 6, 16, 16], p: 'madeira_escura' },
    { n: 'Arsenal', r: [3, 22, 16, 32], p: 'laje_escura' },
    { n: 'Cozinha', r: [3, 38, 16, 49], p: 'pedras' },
    { n: 'Quarto Real', r: [50, 6, 63, 16], p: 'madeira' },
    { n: 'Sala do Conselho', r: [50, 22, 63, 32], p: 'madeira_escura' },
    { n: 'Capela', r: [50, 38, 63, 49], p: 'xadrez' },
    ...[
      [14, 14],
      [28, 28],
      [44, 44],
    ].flatMap(([y]) => [
      { r: [17, y, 19, y + 1], p: 'laje_clara' },
      { r: [47, y, 49, y + 1], p: 'laje_clara' },
    ]),
  ],
};
const PORAO = {
  W: 40,
  H: 30,
  sai: [4, 18],
  salas: [
    { n: 'Masmorra', r: [3, 13, 36, 18], p: 'pedra_musgo' },
    ...[0, 1, 2, 3, 4].map(i => ({ r: [4 + i * 6, 6, 8 + i * 6, 11], p: 'pedra_musgo' })),
    ...[0, 1, 2, 3, 4].map(i => ({ r: [5 + i * 6, 12, 7 + i * 6, 12], p: 'pedra_musgo' })),
    { n: 'Adega', r: [4, 23, 16, 27], p: 'pedras' },
    { r: [9, 19, 10, 22], p: 'pedras' },
    { n: 'Tesouro Real', r: [21, 23, 30, 27], p: 'laje_escura' },
    { r: [25, 19, 26, 22], p: 'laje_escura' },
  ],
};
function salasMapa(S) {
  const b = Array.from({ length: S.H }, () => new Array(S.W).fill(1)),
    f = Array.from({ length: S.H }, () => new Array(S.W).fill(null));
  for (const q of S.salas)
    for (let y = q.r[1]; y <= q.r[3]; y++)
      for (let x = q.r[0]; x <= q.r[2]; x++) {
        b[y][x] = 0;
        f[y][x] = f[y][x] || q.p;
      }
  return { b, f };
}
function chaoCastelo(S, R, porao) {
  const W = S.W * T,
    H = S.H * T,
    [c, g] = telaChao(W, H, Math.min(chaoK(), 1.5)),
    { b, f } = salasMapa(S);
  let s = 4242;
  const rn = () => (s = (s * 9301 + 49297) % 233280) / 233280,
    par = (x, y) => y < 0 || x < 0 || y >= S.H || x >= S.W || b[y][x],
    cor = porao ? ['#5f6266', '#4c4f54'] : R.face,
    topo = porao ? '#17171b' : '#25242a';
  g.fillStyle = '#0a0a0d';
  g.fillRect(0, 0, W, H);
  if (!porao) for (const r of f) for (let x = 0; x < r.length; x++) if (r[x] === 'laje_clara') r[x] = R.piso;
  g.imageSmoothingEnabled = true;
  for (let y = 0; y < S.H; y++)
    for (let x = 0; x < S.W; x++)
      if (f[y][x]) {
        const F = FLOORS[f[y][x]];
        tex(g, A.floors, (F.i % 8) * 256 + ((x * T) % 256), (F.i >> 3) * 256 + ((y * T) % 256), T, T, x * T, y * T);
      }
  /* topo e frente das paredes: a frente aparece nos 3 quadros acima de um piso */
  for (let y = 0; y < S.H; y++)
    for (let x = 0; x < S.W; x++) {
      if (!b[y][x]) continue;
      let d = 0;
      for (let k = 1; k <= 3 && !d; k++) if (!par(x, y + k)) d = k;
      const X = x * T,
        Y = y * T;
      if (d) {
        for (let l = 0; l < 4; l++) {
          const yy = Y + l * 8,
            of = ((l + y * 4) % 2) * 9;
          g.fillStyle = '#1b1a1e';
          g.fillRect(X, yy, T, 8);
          for (let k = -1; k < 3; k++) {
            const a = Math.max(X, X + k * 18 + of - ((x * T) % 18) + 1),
              e = Math.min(X + T, X + k * 18 + of - ((x * T) % 18) + 18);
            if (e <= a) continue;
            const kk = 0.78 + vruido((x * T + k * 18) / 7, (y * T + l * 8) / 5) * 0.4;
            g.fillStyle = cor[(k + l + x) & 1];
            g.globalAlpha = 1;
            g.fillRect(a, yy + 1, e - a, 7);
            g.fillStyle = kk > 1 ? '#ffffff' : '#000000';
            g.globalAlpha = Math.abs(kk - 1) * 0.6;
            g.fillRect(a, yy + 1, e - a, 7);
            g.globalAlpha = 0.18;
            g.fillStyle = '#fff';
            g.fillRect(a, yy + 1, e - a, 1);
            g.globalAlpha = 0.28;
            g.fillStyle = '#000';
            g.fillRect(a, yy + 7, e - a, 1);
            g.globalAlpha = 1;
          }
        }
        if (d === 3) {
          g.fillStyle = 'rgba(255,255,255,.14)';
          g.fillRect(X, Y, T, 3);
          g.fillStyle = 'rgba(0,0,0,.35)';
          g.fillRect(X, Y + 3, T, 5);
        }
        if (d === 1) {
          g.fillStyle = 'rgba(0,0,0,.4)';
          g.fillRect(X, Y + T - 7, T, 7);
          g.fillStyle = porao ? '#3a3b40' : '#5a4a38';
          g.fillRect(X, Y + T - 5, T, 4);
        }
      } else {
        g.fillStyle = topo;
        g.fillRect(X, Y, T, T);
        const e = [
          [0, -1, 0, 0, T, 3],
          [-1, 0, 0, 0, 3, T],
          [1, 0, T - 3, 0, 3, T],
          [0, 1, 0, T - 3, T, 3],
        ];
        for (const [a, k, ex, ey, w, h] of e)
          if (!par(x + a, y + k)) {
            g.fillStyle = cor[1];
            g.globalAlpha = 0.75;
            g.fillRect(X + ex, Y + ey, w, h);
            g.globalAlpha = 1;
          }
      }
    }
  /* sombra das paredes no piso */
  for (let y = 0; y < S.H; y++)
    for (let x = 0; x < S.W; x++)
      if (!b[y][x]) {
        const X = x * T,
          Y = y * T;
        if (par(x, y - 1)) {
          const q = g.createLinearGradient(0, Y, 0, Y + 26);
          q.addColorStop(0, 'rgba(0,0,0,.55)');
          q.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = q;
          g.fillRect(X, Y, T, 26);
        }
        if (par(x - 1, y)) {
          const q = g.createLinearGradient(X, 0, X + 14, 0);
          q.addColorStop(0, 'rgba(0,0,0,.4)');
          q.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = q;
          g.fillRect(X, Y, 14, T);
        }
        if (par(x + 1, y)) {
          const q = g.createLinearGradient(X + T, 0, X + T - 10, 0);
          q.addColorStop(0, 'rgba(0,0,0,.3)');
          q.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = q;
          g.fillRect(X + T - 10, Y, 10, T);
        }
      }
  /* porta de saída */
  if (!porao) {
    const [x, y] = S.sai;
    g.fillStyle = '#120d08';
    g.fillRect((x - 1) * T, (y + 1) * T - 4, 3 * T, 12);
    const q = g.createLinearGradient(0, (y - 1) * T, 0, (y + 1) * T);
    q.addColorStop(0, 'rgba(255,240,190,0)');
    q.addColorStop(1, 'rgba(255,240,190,.4)');
    g.fillStyle = q;
    g.fillRect((x - 2) * T, (y - 1) * T, 5 * T, 2 * T);
  }
  /* tapete do salão */
  if (!porao) {
    const C = {
      fita: ['#a8242e', '#6a1018'],
      teal: ['#2f8a8c', '#17575a'],
      cloth_b: ['#33539c', '#1c2f62'],
      verde: ['#2f7a44', '#184a28'],
      roxo: ['#6a3a9c', '#3a1c60'],
      preto: ['#3a3640', '#1a181e'],
    }[R.tapete];
    const tap = (x0, y0, x1, y1) => {
      g.fillStyle = C[1];
      g.fillRect(x0 * T, y0 * T, (x1 - x0) * T, (y1 - y0) * T);
      g.fillStyle = '#e8c878';
      g.fillRect(x0 * T + 4, y0 * T + 4, (x1 - x0) * T - 8, (y1 - y0) * T - 8);
      g.fillStyle = C[0];
      g.fillRect(x0 * T + 7, y0 * T + 7, (x1 - x0) * T - 14, (y1 - y0) * T - 14);
      g.globalAlpha = 0.35;
      g.fillStyle = '#f0d898';
      for (let yy = y0 * T + 24; yy < y1 * T - 16; yy += 32)
        for (let xx = x0 * T + 26; xx < x1 * T - 16; xx += 36) {
          g.save();
          g.translate(xx, yy);
          g.rotate(0.785);
          g.fillRect(-3.4, -3.4, 6.8, 6.8);
          g.restore();
        }
      g.globalAlpha = 0.1;
      g.fillStyle = '#000';
      for (let yy = y0 * T; yy < y1 * T; yy += 4) g.fillRect(x0 * T, yy, (x1 - x0) * T, 1);
      g.globalAlpha = 1;
    };
    for (const q of S.tap || [
      [31, 12, 36, 53],
      [27, 12, 40, 14.6],
    ])
      tap(...q);
  }
  for (let i = 0; i < 240; i++) {
    const x = Math.floor(rn() * S.W),
      y = Math.floor(rn() * S.H);
    if (b[y][x]) continue;
    g.fillStyle = `rgba(0,0,0,${0.05 + rn() * 0.1})`;
    g.beginPath();
    g.ellipse(x * T + rn() * T, y * T + rn() * T, 4 + rn() * 12, 2 + rn() * 5, rn() * 3, 0, 7);
    g.fill();
  }
  return c;
}
function mapaSalas(S, id, nome, sub, R, porao) {
  const { b } = salasMapa(S),
    objs = [],
    luzes = [],
    nodes = [],
    bl = b.map(r => r.map(v => (v ? 1 : 0))),
    O = (s, x, y, o = {}) => {
      const S2 = objSrc(s);
      if (!S2) return;
      const r = S2.r,
        by = (y + 1) * T - 2,
        q = { s, x: Math.round((x + 0.5) * T - r[2] / 2), y: Math.round(by - r[3]), by: Math.round(by), ...o };
      objs.push(q);
      if (!o.livre && !chaoObj(s)) for (const [a, k] of objFoot(q)) if (bl[k]) bl[k][a] = 1;
      return q;
    };
  return {
    objs,
    luzes,
    nodes,
    bl,
    O,
    luz: (x, y, r, c = [255, 190, 110], f = 1) => luzes.push({ x: (x + 0.5) * T, y: y * T, r, c, f }),
    fim: () => {
      const def = {
        id,
        nome,
        sub,
        icone: porao ? 'dungeon-gate' : 'castle',
        W: S.W,
        H: S.H,
        piso: [],
        bloqueio: bl.map(r => r.join('')),
        estrada: [],
        objs,
        luzes,
        chamas: [],
        coleta: nodes,
        inicio: [S.sai[0], S.sai[1] - 1],
        passeio: [[21, 14, 45, 45]],
        zonas: S.salas
          .filter(q => q.n)
          .map(q => ({
            n: q.n,
            s: porao ? 'embaixo do castelo' : R.nome,
            i: porao ? 'dungeon-gate' : 'castle',
            r: q.r,
          }))
          .concat([{ n: nome, s: sub, i: 'castle', r: [0, 0, S.W, S.H] }]),
        cidadaos: 0,
        clima: 'limpo',
        musica: porao ? 'cripta' : id.split(':')[0] === 'nevalia' ? 'gelo_eterno' : 'tema_aldor',
        amb: [30, 18, 14],
      };
      const M = buildCityMap(def);
      M.auto.fill(0);
      M.ground = chaoCastelo(S, R, porao);
      M._refaz = null;
      miniInterior(M);
      return M;
    },
  };
}
/* ---------- o castelo ---------- */
const NOBRES = [
  ['mago', 'mag_real'],
  ['sacerdotisa', 'sac_sol'],
  ['guerreiro', 'gue_samurai'],
  ['arqueira', 'arq_falcoeira'],
  ['invocador', 'inv_cristal'],
  ['necromante', 'nec_vampiro'],
  ['monge', 'mon_mestre'],
  ['guardiao', 'gua_templario'],
];
const FALA_NOBRE = [
  'Passe o pão, por favor.',
  'Este pernil está divino!',
  'Ao rei!',
  'Viu quem chegou? Que armadura!',
  'A música poderia ser mais alegre…',
  'Soube da invasão? Que susto!',
  'Mais uma rodada!',
  'Dizem que há uma passagem secreta no porão.',
  'Meu primo é nível 300. Trezentos!',
  'Quem derrubou suco no tapete?',
];
function buildCastelo(city, volta) {
  const R = REIS[city],
    q = mapaSalas(
      SALAS,
      city + ':castelo',
      R.castelo ||
        { aurora: 'Castelo de Aurora', porto: 'Palácio das Marés', nevalia: 'Fortaleza do Urso Branco' }[city],
      'salão real',
      R,
    ),
    { O, luz, nodes } = q,
    N = [],
    C = [];
  /* salão */
  O(R.trono, 33, 11, { by: 9 * T });
  luz(33, 10, 200, [255, 220, 150], 0);
  for (const x of [23, 28, 38, 43]) O('x:vitral', x, 7, { livre: 1 });
  for (const x of [25.5, 40.5]) O(R.est, x, 8);
  O('x:lareira_real', 21.5, 8);
  O('x:lareira_real', 44.5, 8);
  for (const e of [-1, 1]) {
    O('x:armadura', 33 + e * 4, 9);
    O('x:candelabro', 33 + e * 3, 12);
    luz(33 + e * 3, 11.4, 120);
    for (const y of [17, 24, 31, 38, 45]) {
      O('x:coluna_salao', 33 + e * 12, y);
      O(R.est, 33 + e * 4, y);
    }
  }
  const MX = [27, 39];
  let k = 0;
  for (const y of [20, 27, 34, 41])
    for (const x of MX) {
      O('x:mesa_banquete', x, y);
      O('x:banco_longo', x, y + 1, { by: (y + 2) * T + 6 });
      for (const d of [-2, 0, 2]) {
        if ((k * 7 + d + 9) % 5 === 0) {
          k++;
          continue;
        }
        C.push([k++, x + d, y - 1, 0]);
      }
      for (const d of [-1, 1])
        if ((k + d) % 3) C.push([k++, x + d, y + 1, 1]);
        else k++;
    }
  O('x:harpa', 22, 13);
  O('x:vaso_rosas', 23.4, 13);
  O('x:tonel', 44.4, 13);
  /* entrada */
  for (const e of [-1, 1]) {
    O('x:braseiro_alto', 33 + e * 2, 47);
    luz(33 + e * 2, 47, 130);
  }
  /* biblioteca */
  for (const x of [4.5, 7.5, 10.5, 13.5]) O('x:estante_real', x, 6);
  O('x:mesa_mapa', 7, 11);
  O('x:estante_real', 5, 15);
  O('x:pedestal_livro', 11, 11);
  O('x:livros', 13, 10);
  O('x:livros', 4, 9);
  O('x:candelabro', 15, 8);
  luz(15, 7.4, 150);
  O('x:ch_tapete_verde', 9, 13);
  O('cadeira', 7, 12);
  /* arsenal, com a escada do porão */
  for (const x of [4, 6, 8]) O('x:armadura', x, 22);
  O('x:suporte_armas', 11, 22);
  O('x:suporte_armas', 14, 22);
  O('x:suporte_armas', 5, 27);
  O('x:alvo_flecha', 15, 26);
  O('x:bigorna_agua', 9, 27);
  O('x:canhao', 5, 31);
  O('x:barris_pilha', 14.5, 31);
  O('x:escada_porao', 10, 32, { livre: 1 });
  nodes.push({ k: 'porao', x: 10, y: 31, lbl: 'Descer ao porão' });
  O('x:tocha_chao', 12, 23);
  luz(12, 22.6, 170);
  /* cozinha */
  O('x:fogao_real', 6, 39);
  O('x:fogao_real', 11, 39);
  O('x:balcao_cozinha', 6, 43);
  O('x:balcao_cozinha', 11, 43);
  O('x:barris_pilha', 14.6, 39);
  O('x:sacos', 4, 47);
  O('x:caixas_frutas', 7, 47.4);
  O('x:tonel', 13.6, 47);
  O('x:peixes_varal', 10.5, 47);
  luz(8, 39, 260);
  /* quarto do rei */
  O('x:cama_real', 56.5, 9);
  O('x:espelho_magico', 52, 7);
  O('x:quadro_rei', 53.4, 5, { livre: 1 });
  O('x:lareira_real', 61, 6.6);
  O('x:ch_tapete_redondo', 56.5, 13);
  O('x:bau_aberto', 51, 11);
  O('x:vaso_lavanda', 60, 11);
  O('x:estante_real', 51.5, 15.6);
  O('x:mesa_mapa', 61, 14);
  O('x:candelabro', 59, 8.4);
  luz(59, 8, 150);
  /* conselho */
  O('x:mesa_mapa', 56.5, 27, { sc: 1.35 });
  O('x:quadro_rei', 56.5, 21, { livre: 1 });
  for (const x of [52, 61]) O('x:estante_real', x, 22);
  O(R.est, 54.5, 22.4);
  O(R.est, 58.5, 22.4);
  O('x:armadura', 51, 31);
  O('x:armadura', 62, 31);
  O('x:ch_tapete_azul', 56.5, 29);
  O('x:candelabro', 53, 25);
  O('x:candelabro', 60, 25);
  luz(53, 24.4, 130);
  luz(60, 24.4, 130);
  /* capela */
  O('x:altar_arcano', 56.5, 39.4, { tint: '#ffe0a0', ta: 0.7 });
  for (const x of [52, 61]) O('x:vitral', x, 37, { livre: 1 });
  for (const y of [43, 46]) for (const x of [53.5, 60]) O('x:banco_longo', x, y, { sc: 0.7 });
  O('x:velas', 53, 40);
  O('x:velas', 60, 40);
  luz(56.5, 39, 220, [255, 220, 150]);
  O('x:estatua_cavaleiro', 51, 41);
  O('x:estatua_cavaleiro', 62, 41);
  const M = q.fim();
  M.inside = { city, door: volta, castelo: 1, wins: [] };
  M.exitDoor = SALAS.sai;
  /* gente */
  const E = (id, n, r, x, y, look, o = {}) => N.push({ id: 'i_' + id, n, r, x, y, dir: 0, look, ...o });
  E('rei', R.nome, 'Rei · missão do dia', 33, 10, R.look, { fn: 'rei', alc: 4, sit: 14, bolhas: R.fala, rei: city });
  E(
    'cons',
    { aurora: 'Conselheiro Otto', porto: 'Conselheira Pérsia', nevalia: 'Conselheiro Ragnar' }[city],
    'Conselheiro do rei',
    36,
    12,
    { cls: 'mago', of: 'mag_real' },
    {
      fn: 'fala',
      dir: 2,
      fala: [
        'O rei fala alto para todo o salão ouvir. Aproxime-se do trono e ele lhe dá a missão do dia.',
        'Cada missão cumprida aumenta o favor do rei. Com 10 favores ele dá o traje divino da sua classe.',
        'Se um dia sumir vinho da adega, siga a parede estranha do porão. Eu não disse nada.',
      ],
    },
  );
  E(
    'bobo',
    R.bobo,
    'Bobo da corte',
    30,
    16,
    { cls: 'invocador', of: 'inv_portais' },
    {
      fn: 'fala',
      bolhas: [
        'Olha a cambalhota! Hop!',
        'Por que o esqueleto não brigou? Não tinha estômago!',
        'O rei riu! Vocês viram? Quase riu!',
        'Sei fazer malabares com três ratazanas!',
      ],
      fala: [
        'Qual é o reino mais leve? O de penas! …Ninguém nunca ri dessa.',
        'Eu falo a verdade brincando. É o único jeito seguro.',
      ],
    },
  );
  for (const [i, x, y, d] of [
    [1, 29, 14, 0],
    [2, 37, 14, 0],
    [3, 31, 46, 3],
    [4, 35, 46, 2],
    [5, 22, 28, 3],
    [6, 44, 29, 2],
  ])
    E(
      'g' + i,
      'Guarda Real',
      'Guarda do trono',
      x,
      y,
      { cls: 'guardiao', of: 'gua_imperial' },
      {
        fn: 'fala',
        dir: d,
        guarda: 1,
        fala: [
          'Mantenha distância do trono.',
          'Silêncio no salão! …Pode falar com o rei, claro.',
          'Turno de doze horas. Minhas costas…',
        ],
      },
    );
  E(
    'coz',
    { aurora: 'Dona Berta', porto: 'Chef Sardinha', nevalia: 'Tia Sopa' }[city],
    'Cozinha real',
    9,
    41,
    { cls: 'sacerdotisa', of: 'sac_novica' },
    { fn: 'comidas', bolhas: ['Mexam esse ensopado!', 'Quem beliscou meu pão?!'] },
  );
  E(
    'bib',
    'Mestra Pergamina',
    'Bibliotecária',
    10,
    9,
    { cls: 'mago', of: 'mag_astronomo', bt: 'female' },
    { fn: 'historia' },
  );
  E('arm', 'Mestre de Armas', 'Forja do castelo', 11, 26, { cls: 'guerreiro', of: 'gue_viking' }, { fn: 'forja' });
  E('gen', 'General Vigo', 'Estrategista', 56, 25, { cls: 'guerreiro', of: 'gue_dragao' }, { fn: 'dungeons' });
  E(
    'padre',
    'Irmã Clara',
    'Capelã',
    57,
    41,
    { cls: 'sacerdotisa', of: 'sac_serafim' },
    { fn: 'fala', fala: ['Que a luz acompanhe os seus passos.', 'Acenda uma vela por quem ainda não voltou.'] },
  );
  M.npcs = N;
  M.nobres = C;
  return M;
}
function buildPorao(city, volta) {
  const R = REIS[city],
    q = mapaSalas(PORAO, city + ':porao', 'Masmorra do Castelo', 'úmida e escura', R, 1),
    { O, luz, nodes } = q;
  O('x:escada_porao', 4.5, 18, { livre: 1 });
  for (let i = 0; i < 5; i++) {
    O('x:grade_cela', 6 + i * 6, 12);
    O(['x:esqueleto_sentado', 'x:barris_pilha', 'x:esqueleto_sentado', 'x:livros', 'x:bau_aberto'][i], 5 + i * 6, 8);
    O('x:ch_ossos', 7 + i * 6, 10);
    O('x:ch_teia', 8 + i * 6, 7);
    if (i < 4) {
      O('x:tocha_chao', 9 + i * 6, 13);
      luz(9 + i * 6, 12.6, 170);
    }
  }
  O('x:jaula', 34, 14);
  O('x:ossada_grande', 31, 17);
  O('x:ch_rachadura', 20, 16);
  O('x:ch_poca', 14, 16);
  O('x:ch_bueiro', 28, 15);
  O('x:gargula', 36, 13);
  for (const x of [5, 7.6, 10.2, 12.8]) O('x:tonel', x, 24);
  O('x:barris_pilha', 15, 24);
  O('x:mesa_bancos', 8, 27);
  O('x:velas', 13, 27);
  luz(13, 26.6, 160);
  O('x:tesouro', 22.4, 24);
  O('x:tesouro', 28.6, 24, { fl: 1 });
  O('x:bau_aberto', 25.5, 23.6);
  O('x:bau_aberto', 23, 27);
  O('x:trono', 29.6, 27);
  luz(25.5, 24, 220, [255, 214, 120], 0);
  O('x:portao_ferro', 34.5, 18, { livre: 1 });
  nodes.push({ k: 'passagem', x: 35, y: 18, lbl: 'Parede estranha' });
  O('x:pedra_runica', 36, 17);
  nodes.push({ k: 'subir', x: 4, y: 17, lbl: 'Subir ao castelo' });
  const M = q.fim();
  M.inside = { city, door: volta, castelo: 2, wins: [] };
  M.exitDoor = [-9, -9];
  M.start = [6, 16];
  M.npcs = [
    {
      id: 'i_carc',
      n: 'Carcereiro Tranca',
      r: 'Guarda das celas',
      x: 8,
      y: 15,
      dir: 0,
      look: { cls: 'guardiao', of: 'gua_vigia', beard: true },
      fn: 'fala',
      fala: ['Aqui só fica quem mexe na sobremesa do rei.', 'Essa parede do fundo? Faz um vento esquisito…'],
    },
    {
      id: 'i_pres',
      n: 'Prisioneiro',
      r: 'Diz que é inocente',
      x: 13,
      y: 9,
      dir: 0,
      alc: 6,
      look: { cls: 'monge', of: 'mon_andarilho', beard: true },
      fn: 'fala',
      bolhas: ['Eu sou inocente! …quase.', 'Alguém tem uma lima?'],
      fala: [`Escute… a parede no fim do corredor leva até ${R.lugar}. De nada.`],
    },
    {
      id: 'i_pres2',
      n: 'Velha Bruxa',
      r: 'Prisioneira',
      x: 25,
      y: 9,
      dir: 0,
      alc: 6,
      look: { cls: 'necromante', of: 'nec_xama', bt: 'female' },
      fn: 'fala',
      fala: ['O mestre das sombras foi meu aluno, sabia?', 'Quem aprende todas as dez vira sombra também. Uma bonita.'],
    },
  ];
  return M;
}
function poeInterior(M, at) {
  $set_MAP(M);
  $set_MONS([]);
  $set_ALLY([]);
  $set_CORPSES([]);
  $set_ZONES([]);
  FX.tele = [];
  $set_CITIZ([]);
  P.house = null;
  $set_NPCE((M.npcs || []).map(n => ent({ kind: 'n', ...n, spr: npcSprite(n), n: n.n, role: n.r })));
  $set_CITIZ(
    (M.nobres || []).map(([k, x, y, cost]) => {
      const [cls, of] = NOBRES[k % NOBRES.length];
      return ent({
        kind: 'c',
        fixo: 1,
        nobre: 1,
        x,
        y,
        dir: cost ? 1 : 0,
        spr: npcSprite({ id: 'nobre' + (k % NOBRES.length), look: { cls, of } }),
        roam: [x, y, x, y],
        lastStep: Infinity,
        sit: cost ? 10 : 0,
      });
    }),
  );
  makePlayer(at || M.start);
  P.dir = 1;
  P.inT = now;
  spawnPet();
  $set_area('');
  uiMapChanged();
  audioScene();
  sfx('door');
  if (typeof olHello === 'function') olHello();
}
function entraCastelo(d) {
  const id = MAP.id;
  poeInterior(buildCastelo(id, [d.x, d.y]));
  banner(MAP.def.nome, REIS[id].nome);
}
{
  const e0 = enterHouse;
  $set_enterHouse(function (d) {
    if (d && d.o && /^x:castelo_/.test(d.o.s) && REIS[MAP.id]) return entraCastelo(d);
    return e0(d);
  });
}
/* ---------- pontos especiais ---------- */
{
  const u0 = useNode;
  $set_useNode(function (n) {
    if (n.k === 'viagem') return openViagens();
    if (n.k === 'porao') {
      const I = MAP.inside;
      poeInterior(buildPorao(I.city, I.door));
      banner('Masmorra do Castelo', 'cuidado com o degrau');
      return;
    }
    if (n.k === 'subir') {
      const I = MAP.inside;
      poeInterior(buildCastelo(I.city, I.door), [12, 29]);
      return;
    }
    if (n.k === 'passagem') {
      const I = MAP.inside,
        d = getCity(I.city),
        v = (d.viagens || []).find(q => q.n === REIS[I.city].passagem);
      flash('#000', 0.8);
      enterCity(v ? [v.x, v.y] : null, I.city);
      sfx('door');
      log(`Você empurrou a parede e saiu perto de ${v ? v.n : 'algum lugar'}!`, 'y');
      return;
    }
    return u0(n);
  });
}
function openViagens() {
  const V = (MAP.def && MAP.def.viagens) || [];
  if (!V.length) return;
  const eu = V.slice().sort((a, b) => cheb(a, P) - cheb(b, P))[0];
  openWin(
    'Pedras de viagem',
    `<p class="mut">Escolha o bairro. É de graça e na hora.</p><div class="viag">${V.map((v, i) => `<button class="${v === eu ? 'sbtn' : 'gbtn'}" data-v="${i}" ${v === eu ? 'disabled' : ''}>${esc(v.n)}${v === eu ? ' · você está aqui' : ''}</button>`).join('')}</div>`,
    {
      id: 'viagem',
      after: b => b.querySelectorAll('[data-v]').forEach(x => (x.onclick = () => saltaPara(V[+x.dataset.v]))),
    },
  );
}
function saltaPara(v) {
  if (!P || P.dead || MAP.kind !== 'city' || MAP.inside) return;
  const f = findFreeTile([v.x, v.y]);
  if (!f) return;
  uiCloseAll();
  const [x0, y0] = efeet(P);
  burst(x0, y0 - 16, { n: 30, col: ['#7fe8ff', '#ffffff'], spd: 140, life: 700, size: 5, up: 50 });
  flash('#8fe8ff', 0.4);
  sfx('portal');
  P.path = null;
  P.talk = null;
  P.follow = false;
  $set_goal(null);
  P.moving = false;
  P.x = P.fx = f[0];
  P.y = P.fy = f[1];
  for (const a of ALLY) {
    a.x = a.fx = f[0];
    a.y = a.fy = f[1];
    a.moving = false;
  }
  const [x, y] = efeet(P);
  ring(x, y, { r: 60, col: '#7fe8ff', life: 700, fill: 1 });
  $set_area('');
}
/* ---------- o rei ---------- */
const favorDe = id => (CH.favor = CH.favor || {})[id] || 0;
const PREMIOS_REI = [
  [3, '200 fichas do cassino', () => giveReward({ fichas: 200 })],
  [
    6,
    'uma peça de equipamento boa para o seu nível',
    id => encomenda({ k: 'item', por: 'rei', rei: id, r: rarAte(4, CH.lvl) }),
  ],
  [
    10,
    'traje e arma divinos da sua classe',
    () => {
      const t = TRAJES.find(q => q.cls === CH.cls && q.div);
      if (t) {
        const w = wardOf();
        if (!w.o.includes(t.id)) w.o.push(t.id);
        if (!w.a.includes('divina')) w.a.push('divina');
        log(`Traje divino recebido: ${t.n} e a arma Relíquia Divina! Vista no guarda-roupa.`, 'y');
      } else giveReward({ fichas: 1500 });
      sfx('tadaa');
      saveAcct();
    },
  ],
];
function missaoRei(id) {
  const d = today(),
    Q = (CH.mrei = CH.mrei || {});
  const M = REIS[id].miss;
  /* virou o dia: missão nova. A que já estava cumprida espera ser entregue (antes, quem terminava perto da meia-noite perdia) */
  if (!Q[id] || (Q[id].d !== d && !(Q[id].ac === 1 && Q[id].n >= M.q))) Q[id] = { d, n: 0, ac: 0 };
  return Q[id];
}
{
  const t0 = track;
  $set_track(function (ev, n = 1) {
    t0(ev, n);
    if (!CH || !CH.mrei) return;
    for (const id in REIS) {
      const q = CH.mrei[id];
      if (q && q.ac === 1 && REIS[id].miss.ev === ev && q.n < REIS[id].miss.q) {
        q.n = Math.min(REIS[id].miss.q, q.n + n);
        if (q.n >= REIS[id].miss.q) {
          log(`Missão do rei cumprida! Volte ao castelo de ${CITIES[id].nome}.`, 'y');
          sfx('tadaa', 0.6);
        }
      }
    }
  });
}
let REI1 = null; // 1º do ranking da arena
async function reiRanking() {
  if (REI1 || !window.ONLINE) return;
  REI1 = { n: '' };
  try {
    const r = await fetch('api/rank').then(x => x.json());
    if (r && r[0] && r[0].name) REI1 = { n: r[0].name, p: r[0].pts };
  } catch (e) {}
}
function openRei(n) {
  const id = n.rei,
    R = REIS[id],
    q = missaoRei(id),
    M = R.miss,
    fav = favorDe(id),
    pr = { gold: Math.round(1500 + CH.lvl * 140), fichas: 80 },
    G = (CH.favorP = CH.favorP || {});
  G[id] = G[id] || [];
  const iv = typeof IV !== 'undefined' && IV.prox > RELOGIO.agora() ? Math.round((IV.prox - RELOGIO.agora()) / 6e4) : 0;
  const corpo =
    q.ac === 2
      ? '<p>Você já cumpriu a missão de hoje. O rei terá outra amanhã.</p>'
      : q.ac === 0
        ? `<div class="row"><div><b>${M.t}</b><small>${esc(R.diz)}</small><small>Recompensa: ${fmt(pr.gold)} ouro, ${pl(pr.fichas, 'ficha', 'fichas')} e +1 favor</small></div><button class="gbtn" id="rA">Aceitar</button></div>`
        : `<div class="row"><div><b>${M.t}</b><small>${q.n} de ${M.q}</small><div class="tb2"><i style="width:${(100 * q.n) / M.q}%;background:#f2c94c"></i></div></div><button class="gbtn" id="rE" ${q.n >= M.q ? '' : 'disabled'}>Entregar</button></div>`;
  openWin(
    esc(R.nome),
    `<p class="say">“${esc(q.ac === 1 && q.n >= M.q ? 'Eu sabia que podia contar com você!' : pick(daEpoca(R.fala)))}”</p>${iv && iv < 120 ? `<p class="up">O rei avisa: a próxima invasão será em ${INVS[invCidade(IV.prox)].nome} e começa em ${iv} min!</p>` : ''}${REI1 && REI1.n ? `<p class="mut">“Conhece ${esc(REI1.n)}? É o melhor da arena, com ${pl(fmt(REI1.p), 'ponto', 'pontos')}. Será que você o vence?”</p>` : ''}
    <h4>Missão do dia</h4>${corpo}<h4>Favor do rei: ${fav}</h4>${PREMIOS_REI.map(([k, t], i) => `<div class="row${fav >= k ? '' : ' lk'}"><div><b>${pl(k, 'favor', 'favores')}</b><small>${t}</small></div>${G[id].includes(i) ? '<span class="tag">recebido</span>' : `<button data-pr="${i}" ${fav >= k ? '' : 'disabled'}>Receber</button>`}</div>`).join('')}`,
    {
      id: 'rei',
      after: b => {
        const a = b.querySelector('#rA'),
          e = b.querySelector('#rE');
        if (a)
          a.onclick = () => {
            q.ac = 1;
            q.n = 0;
            log(`Missão do rei aceita: ${M.t.toLowerCase()}.`, 'b');
            saveAcct();
            openRei(n);
          };
        if (e)
          e.onclick = () => {
            if (q.n < M.q || q.ac !== 1) return;
            q.ac = 2;
            q.d = today();
            CH.favor[id] = favorDe(id) + 1;
            giveReward(pr);
            log(`O rei agradece: ${fmt(pr.gold)} ouro, ${pl(pr.fichas, 'ficha', 'fichas')} e +1 favor.`, 'y');
            openRei(n);
          };
        b.querySelectorAll('[data-pr]').forEach(
          x =>
            (x.onclick = () => {
              const i = +x.dataset.pr;
              if (favorDe(id) < PREMIOS_REI[i][0] || G[id].includes(i)) return;
              G[id].push(i);
              PREMIOS_REI[i][2](id);
              saveAcct();
              openRei(n);
            }),
        );
      },
    },
  );
}
/* ---------- NPCs: roupa só na memória quando estão perto, e falas soltas ---------- */
const VAZIO1 = document.createElement('canvas');
VAZIO1.width = VAZIO1.height = 1;
const npcChave = n => n._k || (n._k = 'look:' + JSON.stringify(n.look));
$set_npcSprite(
  (s0 =>
    function (n) {
      if (!n.look) return s0(n);
      return { type: 'lpc', img: A.lpc[npcChave(n)] || VAZIO1, ln: n };
    })(npcSprite),
);
let reiT = 0;
function updReinos() {
  if (!P || !MAP || now - reiT < 250) return;
  reiT = now;
  const usa = new Set(),
    todos = [...NPCE, ...CITIZ];
  for (const e of todos) {
    const s = e.spr;
    if (!s || !s.ln) continue;
    const d = cheb(e, P),
      k = npcChave(s.ln);
    if (d < 34) {
      usa.add(k);
      if (!A.lpc[k]) {
        const im = (A.lpc[k] = buildLook(s.ln.look.cls, { npcArma: 1, ...defaultLook(s.ln.look.cls), ...s.ln.look }));
        im._n = 1;
      }
      if (s.img !== A.lpc[k]) s.img = A.lpc[k];
      A.lpc[k]._t = now;
    }
  }
  for (const k in A.lpc) {
    const im = A.lpc[k];
    if (k.startsWith('look:') && im._n && !usa.has(k) && now - im._t > 9000) {
      for (const e of todos) if (e.spr && e.spr.img === im) e.spr.img = VAZIO1;
      delete A.lpc[k];
    }
  }
  if (MAP.kind !== 'city') return;
  for (const e of NPCE)
    if (e.bolhas && now > (e.bt_ || (e.bt_ = now + rnd(800, 4000))) && cheb(e, P) < 16) {
      e.bt_ = now + rnd(6000, 11000);
      let t = pick(daEpoca(e.bolhas)) || '';
      if (e.rei) {
        const iv = typeof IV !== 'undefined' && IV.prox > RELOGIO.agora() ? (IV.prox - RELOGIO.agora()) / 6e4 : 99;
        if (iv < 15) t = `Preparem-se! A invasão começa em ${Math.max(1, Math.round(iv))} min!`;
        else if (REI1 && REI1.n && Math.random() < 0.2) t = `Um brinde a ${REI1.n}, o melhor da arena!`;
        else if (Math.random() < 0.12) t = `Seja bem-${ela() ? 'vinda' : 'vindo'}, ${CH.name}!`;
      }
      if (t) bolhaNpc(e, t);
    }
  if (MAP.inside && MAP.inside.castelo === 1 && CITIZ.length && now > (MAP._fn || 0)) {
    MAP._fn = now + rnd(1800, 3800);
    const L = CITIZ.filter(c => c.nobre && cheb(c, P) < 13);
    if (L.length) bolhaNpc(pick(L), pick(FALA_NOBRE));
  }
  /* névoa roxa das ruínas */
  const z = !MAP.inside && MAP.zonas && zonaSombria(P.x, P.y);
  if (z && gq().glow)
    for (let i = 0; i < 2; i++)
      part({
        x: camX + Math.random() * vw,
        y: camY + Math.random() * vh,
        vx: rnd(-14, 14),
        vy: rnd(-9, 2),
        life: rnd(3200, 5200),
        s0: rnd(26, 40),
        s1: 70,
        col: pick(['rgba(120,70,200,1)', 'rgba(80,50,150,1)']),
        shape: 'smoke',
        a: 0.16,
        drag: 1,
      });
}
function zonaSombria(x, y) {
  for (const z of MAP.zonas) if (z.esc && x >= z.r[0] && x <= z.r[2] && y >= z.r[1] && y <= z.r[3]) return z;
  return null;
}
{
  const u0 = updCitizens;
  $set_updCitizens(function () {
    u0();
    updReinos();
  });
}
{
  const e0 = enterCity;
  $set_enterCity(async function (...a) {
    const r = await e0(...a);
    reiRanking();
    return r;
  });
}
Object.assign(NPC_FN, {
  rei: ['Rei (missão do dia)', n => openRei(n)],
  mestre: ['Mestre sombrio (ensina habilidades)', n => openMestre(n)],
});

export { zonaSombria, saltaPara, poeInterior, mapaSalas, entraCastelo };
