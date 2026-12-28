import '../mundo/vida-na-cidade.js'; // ordem de carga
import { esc, cheb, fmt, pick } from '../../core/util.js';
import { saveAcct, CH } from '../../servicos/conta.js';
import { CLASSES } from '../../dados/classes/base.js';
import { skIc } from '../../dados/icones/habilidades.js';
import { RUN, P, $set_goal, MONS, MAP, now, TX } from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { TRAJES } from '../../dados/trajes/base.js';
import { flash, burst, ring, efeet } from '../../motor/efeitos/particulas.js';
import { face, vendo, findPath, alcanca } from '../mundo/mapas.js';
import { enterCity, $set_leaveRun, leaveRun, startRun } from '../mundo/viagem.js';
import { $set_nextFloor, nextFloor, $set_playerDie, playerDie } from '../combate/dano.js';
import { specSkills, castSkill } from '../combate/habilidades.js';
import { banner, log, uiCloseAll, openWin } from '../../interface/base.js';
import { uiSkills } from '../../interface/hud/hud.js';
import { slotsOf, SK_KIND } from '../../interface/janelas/habilidades.js';
import { wardOf } from '../../interface/janelas/guarda-roupa.js';
import { isAdm } from '../../adm/base.js';
import { OL } from '../../rede/online.js';
import { dgPreso } from '../../adm/poderes.js';
/* =====================================================================
   MESTRES SOMBRIOS (v36) — ensinam as habilidades.
   Personagem novo começa com 1 habilidade por especialização e aprende as
   outras aqui, por nível e ouro. A última exige vencer a Prova das Sombras.
   CH.apr = { idDaHabilidade: 1 }   (null = personagem antigo: já sabe todas)
   CH.prova = { especialização: 1 } quando venceu o Guardião.
   ===================================================================== */
const sabeSk = s => !CH || !CH.apr || !!CH.apr[s.id] || specSkills()[0].id === s.id || !!(CH._eqLvl || (CH._pvp && 0));
/* pode usar: tem nível e já aprendeu */
const skOk = s => s.lvl <= Math.max(CH.lvl, CH._eqLvl || 0) && sabeSk(s); // no balanceado e no 5×5 todos lutam com as 10 habilidades
const precoSk = s => Math.round((45 * Math.pow(s.lvl, 1.5)) / 5) * 5;
const ultimaSk = () => {
  const L = specSkills();
  return L.reduce((a, b) => (b.lvl > a.lvl ? b : a), L[0]);
};
let SKDEMO = 0;
const FALA_MESTRE = {
  malakar: [
    'As sombras escutam. Diga o que você quer aprender.',
    'O poder não é dado. É comprado com coragem… e com um pouco de ouro.',
    'Você voltou. As sombras gostam de quem volta.',
  ],
  morena: ['O abismo me ensinou tudo. Chegue mais perto.', 'A maré sobe para quem aprende a ouvir.'],
  hela: ['Até o gelo tem sombra. Quer conhecer a sua?', 'O frio não mata a chama certa. Escolha.'],
};
function openMestre(n) {
  if (!CH) return;
  const L = specSkills(),
    C = CLASSES[CH.cls],
    spec = C.specs.find(x => x.id === CH.spec),
    ult = ultimaSk(),
    venc = CH.prova && CH.prova[CH.spec],
    falta = L.filter(s => !sabeSk(s)),
    pode = falta.filter(s => s.lvl <= CH.lvl && (s !== ult || venc));
  const row = s => {
    const sab = sabeSk(s),
      K = SK_KIND[s.k] || ['Habilidade'],
      pr = precoSk(s),
      prova = s === ult && !venc && !sab;
    const bt = sab
      ? '<span class="tag">Aprendida</span>'
      : s.lvl > CH.lvl
        ? `<span class="mut">nível ${s.lvl}</span>`
        : prova
          ? '<span class="mut">vença a prova</span>'
          : `<button class="gbtn" data-ap="${s.id}" ${CH.gold >= pr ? '' : 'disabled'}>${fmt(pr)} ouro</button>`;
    return `<div class="row ms${sab ? ' ok' : s.lvl > CH.lvl ? ' lk' : ''}"><div class="msi">${skIc(s)}</div><div><b>${esc(s.n)}</b> <small class="msk">${K[0]}</small><small>${esc(s.desc)}</small></div><div class="msb">${bt}<button class="sbtn" data-ver="${s.id}">Ver</button></div></div>`;
  };
  openWin(
    esc(n.n),
    `<p class="say">“${esc(pick(FALA_MESTRE[n.id] || FALA_MESTRE.malakar))}”</p>
    <p>${spec.n}: <b class="gold">${L.length - falta.length} de ${L.length}</b> habilidades. Você tem <b class="gold">${fmt(CH.gold)} ouro</b>.${pode.length ? ` <b class="up">${pode.length === 1 ? '1 pode' : pode.length + ' podem'} ser aprendida${pode.length > 1 ? 's' : ''} agora.</b>` : ''}</p>
    <div class="msl">${L.map(row).join('')}</div>
    <div class="row msp"><div><b>Prova das Sombras</b><small>${venc ? 'Você já venceu o Guardião desta especialização. Pode lutar de novo quando quiser.' : `Vença o Guardião das Ruínas para aprender ${esc(ult.n)}. A partir do nível ${ult.lvl}.`}</small></div><button class="gbtn" id="msP" ${CH.lvl >= ult.lvl || isAdm() ? '' : 'disabled'}>Entrar na prova</button></div>
    ${typeof trajeMestre === 'function' ? trajeMestre() : ''}${isAdm() && CH.apr ? '<div class="acts"><button class="sbtn" id="msAll">ADM: aprender todas</button></div>' : ''}`,
    {
      wide: 1,
      id: 'mestre',
      after: b => {
        b.querySelectorAll('[data-ap]').forEach(
          x =>
            (x.onclick = () => {
              const s = L.find(q => q.id === x.dataset.ap),
                pr = precoSk(s);
              if (!s || sabeSk(s) || s.lvl > CH.lvl || CH.gold < pr || (s === ult && !(CH.prova && CH.prova[CH.spec])))
                return;
              CH.gold -= pr;
              aprende(s);
              openMestre(n);
            }),
        );
        b.querySelectorAll('[data-ver]').forEach(x => (x.onclick = () => demoSk(L.find(q => q.id === x.dataset.ver))));
        b.querySelector('#msP').onclick = () => entraProva();
        const a = b.querySelector('#msAll');
        if (a)
          a.onclick = () => {
            for (const s of L) CH.apr[s.id] = 1;
            uiSkills();
            saveAcct();
            openMestre(n);
          };
        if (typeof ligaTrajeMestre === 'function') ligaTrajeMestre(b, n);
      },
    },
  );
}
function aprende(s) {
  CH.apr = CH.apr || {};
  CH.apr[s.id] = 1;
  if (typeof slotsOf === 'function') {
    const S = slotsOf();
    if (!S.includes(s.id)) {
      const i = S.indexOf(null);
      if (i >= 0) S[i] = s.id;
    }
  }
  if (P) {
    const [x, y] = efeet(P);
    ring(x, y, { r: 70, col: '#b46cff', life: 900, fill: 1 });
    burst(x, y - 20, { n: 40, col: ['#b46cff', '#e6ccff', '#6a3ad0'], spd: 150, life: 900, size: 6, up: 60 });
    flash('#6a2ad0', 0.25);
    TX.push({ x, y: y - 60, t: s.n, c: '#e0b8ff', t0: now, big: 1 });
  }
  sfx('tadaa');
  log(`Você aprendeu ${s.n}!`, 'p');
  uiSkills();
  saveAcct();
}
/* mostra a habilidade de verdade num fantoche por perto, sem gastar mana nem recarga */
function demoSk(s) {
  if (!s || !P || MAP.kind !== 'city') return;
  const f = MONS.filter(m => m.dummy).sort((a, b) => cheb(P, a) - cheb(P, b))[0];
  if (!f || cheb(P, f) > 14) {
    log('Não há fantoche por perto para mostrar.', 'w');
    return;
  }
  uiCloseAll();
  const R = Math.max(1, Math.min(4, s.range || (s.rad ? Math.max(1, Math.floor(s.rad)) : 1)));
  if (!alcanca(P, f, R)) {
    P.talk = null;
    P.follow = false;
    $set_goal(null);
    P.path = findPath(
      P.x,
      P.y,
      (x, y) => Math.max(Math.abs(x - f.x), Math.abs(y - f.y)) <= R && vendo({ x, y }, f),
      3000,
    );
  }
  let t = 0;
  const h = setInterval(() => {
    if (!P || !CH || ++t > 60) return clearInterval(h);
    if (P.moving || (P.path && P.path.length)) return;
    clearInterval(h);
    P.tgt = f;
    face(P, f);
    SKDEMO = 1;
    try {
      castSkill(s);
    } finally {
      SKDEMO = 0;
    }
    banner(s.n, 'demonstração no fantoche');
  }, 120);
}
/* traje sombrio: prêmio de quem aprendeu tudo e venceu a prova */
function trajeMestre() {
  const t = TRAJES.find(q => q.cls === CH.cls && q.tipo === 'som');
  if (!t) return '';
  const tem = wardOf().o.includes(t.id),
    ok = specSkills().every(sabeSk) && CH.prova && CH.prova[CH.spec];
  return `<div class="row msp"><div><b>Traje sombrio: ${esc(t.n)}</b><small>${tem ? 'Você já tem este traje. Vista no guarda-roupa.' : 'Aprenda as 10 habilidades e vença a prova.'}</small></div>${tem ? '<span class="tag">seu</span>' : `<button class="gbtn" id="msT" ${ok ? '' : 'disabled'}>Receber</button>`}</div>`;
}
function ligaTrajeMestre(b, n) {
  const x = b.querySelector('#msT');
  if (x)
    x.onclick = () => {
      const t = TRAJES.find(q => q.cls === CH.cls && q.tipo === 'som'),
        w = wardOf();
      if (!w.o.includes(t.id)) w.o.push(t.id);
      if (!w.a.includes('sombria')) w.a.push('sombria');
      sfx('tadaa');
      flash('#6a2ad0', 0.4);
      log(`Você recebeu ${t.n} e a arma Lâmina do Vazio!`, 'p');
      saveAcct();
      openMestre(n);
    };
}
/* ---------- a prova ---------- */
const PROVA = {
  id: 'prova',
  nome: 'Prova das Sombras',
  nivel: 1,
  tema: 'abismo',
  nivelPorAndar: 1,
  killsPorAndar: 999,
  maxMonstros: 3,
  prova: 1,
  evento: { escala: true },
  monstros: ['demonio', 'esqueleto'],
  chefe: 'cavaleiro_caos',
  descricao: 'O Guardião das Ruínas espera.',
  mobs: {
    cavaleiro_caos: {
      n: 'Guardião das Ruínas',
      scale: 1.6,
      tint: '#b46cff',
      hp: 1,
      atk: 1,
      def: 1,
      boss: [
        { k: 'circle', every: 5200, rad: 2.2, mult: 2 },
        { k: 'rain', every: 9000, n: 6, rad: 1.3, mult: 1.6 },
        { k: 'summon', every: 15000, n: 2 },
      ],
    },
  },
  andares: Array.from({ length: 10 }, (_, i) =>
    i === 9
      ? {
          nome: 'Salão do Guardião',
          forca: 0.75,
          mapa: [
            '##############################',
            '##############################',
            '##############################',
            '####T####T####T####T####T#####',
            '###........................###',
            '###..c......c......c.....c.###',
            '###.........................##',
            '###....m............m.......##',
            '##..........~~~~...........###',
            '##..c......~~~~~~.......c..###',
            '##.........~~~~~~..........###',
            '###.........~~~~............##',
            '###....m.......B....m.......##',
            '###..c.................c....##',
            '###.........................##',
            '###......b.......b.........###',
            '####........P.X...........####',
            '##############################',
            '##############################',
          ],
        }
      : {},
  ),
};
function entraProva() {
  if (RUN || !CH) return;
  if (typeof OL !== 'undefined' && dgPreso()) {
    log('Saia da dungeon do grupo primeiro.', 'w');
    return;
  }
  uiCloseAll();
  PROVA.volta = { city: CH.city, at: [P.x, P.y] };
  startRun(PROVA, 10, 'manual').then(() => {
    if (RUN && RUN.d.prova) banner('Prova das Sombras', 'Derrote o Guardião das Ruínas');
  });
}
function venceProva() {
  if (!CH) return;
  CH.prova = CH.prova || {};
  const novo = !CH.prova[CH.spec];
  CH.prova[CH.spec] = 1;
  const u = ultimaSk();
  log(
    novo ? `Você venceu a Prova das Sombras! Volte ao mestre para aprender ${u.n}.` : 'Você venceu o Guardião de novo.',
    'y',
  );
  banner('Prova vencida!', novo ? `${u.n} foi liberada com o mestre` : 'O Guardião se curva');
  sfx('tadaa');
  saveAcct();
  setTimeout(() => {
    if (RUN && RUN.d.prova) leaveRun();
  }, 4200);
}
{
  const n0 = nextFloor;
  $set_nextFloor(function () {
    if (RUN && RUN.d.prova) {
      venceProva();
      return;
    }
    return n0();
  });
}
/* caiu na prova: volta para o mestre. Antes ia parar num andar que não existe, sem o Guardião */
{
  const d0 = playerDie;
  $set_playerDie(function (m) {
    const run = RUN;
    d0(m);
    if (run && run.d.prova)
      setTimeout(() => {
        if (RUN === run) {
          log('O Guardião venceu desta vez. Fale com o mestre para tentar de novo.', 'w');
          leaveRun();
        }
      }, 2500);
  });
}
{
  const l0 = leaveRun;
  $set_leaveRun(function () {
    if (RUN && RUN.d.prova) {
      const v = PROVA.volta || {};
      enterCity(v.at, v.city);
      return;
    }
    return l0();
  });
}

export { sabeSk, SKDEMO, skOk, openMestre };
