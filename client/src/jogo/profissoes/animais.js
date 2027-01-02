import './horta.js'; // ordem de carga
import { RELOGIO } from '../../core/relogio.js';
import { fmt, pls, ri, T, teima } from '../../core/util.js';
import { CH, saveAcct } from '../../servicos/conta.js';
import { track } from '../../regras/missoes.js';
import { MATS, RECIPES, matNome } from '../../dados/itens.js';
import { CITIZ, now, TX, $set_CITIZ, MAP, A } from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { burst, ecen } from '../../motor/efeitos/particulas.js';
import { pos, ent, isBlk } from '../mundo/mapas.js';
import { gameHour } from '../mundo/clima.js';
import { log, ic, openWin } from '../../interface/base.js';
/* =====================================================================
   ANIMAIS DA PROPRIEDADE — cercado em "Sua Casa" (canto de cima à
   direita). Cada animal produz sozinho com o relógio real, até com o
   jogo fechado (guarda até 3 produtos). Clique no animal para coletar.
   Compra e venda no Celeiro (placa na porteira) ou com o Tio Zeca.
   ===================================================================== */
const FA_TYPES = {
  galinha: { n: 'Galinha', prod: 'ovo', min: 15, q: 2, preco: 600, venda: 25 },
  ovelha: { n: 'Ovelha', prod: 'la', min: 45, q: 2, preco: 3000, venda: 90 },
  vaca: { n: 'Vaca', prod: 'leite', min: 40, q: 2, preco: 4500, venda: 80 },
  porco: { n: 'Porco', m: 1, prod: 'trufa', min: 90, q: 1, preco: 9000, venda: 420 },
};
for (const [k, n, c] of [
  ['ovo', 'Ovo', '#f6efe0'],
  ['leite', 'Leite', '#e8eef4'],
  ['la', 'Lã', '#f4f0ea'],
  ['trufa', 'Trufa', '#6a4a38'],
])
  MATS[k] = { n, c, i: 'fa:' + k };
RECIPES.culinaria.push(
  {
    id: 'omel',
    n: 'Omelete de Ervas',
    i: 'fa:ovo',
    need: { ovo: 3, erva: 1 },
    give: { buff: { hp: 12 }, dur: 900000 },
    lvl: 3,
  },
  {
    id: 'pudim',
    n: 'Pudim da Vovó',
    i: 'fa:leite',
    need: { ovo: 3, leite: 2 },
    give: { buff: { xp: 18 }, dur: 1200000 },
    lvl: 6,
  },
  {
    id: 'queijo',
    n: 'Queijo Curado',
    i: 'fa:leite',
    need: { leite: 4 },
    give: { buff: { def: 12 }, dur: 1200000 },
    lvl: 10,
  },
  {
    id: 'trufado',
    n: 'Risoto Trufado',
    i: 'fa:trufa',
    need: { trufa: 1, leite: 2, ovo: 2 },
    give: { buff: { mf: 35, gold: 15 }, dur: 1200000 },
    lvl: 16,
  },
);
const PEN = [26, 2, 35, 8]; // cercado: borda (x0, y0, x1, y1); porteira embaixo no meio
function farmA() {
  return CH.farmA || (CH.farmA = []);
}
function farmMax() {
  return 4 + 2 * ((CH.house && CH.house.lvl) || 1);
}
function faReady(a) {
  const T0 = FA_TYPES[a.t];
  return Math.max(0, Math.min(3, Math.floor((RELOGIO.agora() - a.last) / (T0.min * 60000))));
}
/* folha única: animais (4 linhas de 240x48) e, embaixo, os ícones dos produtos (32x32) */
const FA_ROW = { galinha: 0, ovelha: 1, vaca: 2, porco: 3 },
  FA_ICO = ['ovo', 'leite', 'la', 'trufa'];
let FA_SHEET = null;
function faSheet() {
  if (!FA_SHEET) {
    FA_SHEET = teima(new Image());
    FA_SHEET.src = 'assets/farm/farm.png?v=18';
  }
  return FA_SHEET.complete && FA_SHEET.naturalWidth ? FA_SHEET : null;
}
/* cercado: cerca, cocho e a placa do celeiro */
function farmPen(M) {
  if (!M || M.id !== 'casa' || M.pen) return;
  M.pen = 1;
  const R = A.city.rects,
    [x0, y0, x1, y1] = PEN,
    gate = (x0 + x1) >> 1;
  const add = (s, tx, ty, blk, oy = 0) => {
    const r = R[s];
    if (!r) return;
    const by = (ty + 1) * T - 2 + oy;
    M.objs.push({ s, x: tx * T + 16 - r[2] / 2, y: by - r[3], by });
    if (blk) M.blk[ty * M.W + tx] = 1;
  };
  for (let x = x0; x <= x1; x++) {
    add('fenceH', x, y0, 1);
    if (x !== gate) add('fenceH', x, y1, 1);
  }
  for (let y = y0 + 1; y < y1; y++) {
    add('fenceV', x0, y, 1);
    add('fenceV', x1, y, 1);
  }
  for (let y = y0 + 1; y < y1; y++)
    for (let x = x0 + 1; x < x1; x++) {
      M.objs = M.objs.filter(o => {
        if (o.s && /^(bush|flowering|tgrass|mixed)/.test(o.s)) {
          const ox = Math.floor((o.x + 12) / T),
            oy = Math.floor(o.by / T);
          if (ox === x && oy === y) return false;
        }
        return true;
      });
    }
  add('hay0', x0 + 2, y0 + 1, 1);
  add('hay0', x0 + 3, y0 + 1, 1);
  add('barrels20', x1 - 1, y0 + 1, 1);
  M.nodes.push({ k: 'celeiro', x: gate + 1, y: y1 + 1, lbl: 'Celeiro' });
  add('bannerG', gate + 1, y1 + 1, 0);
  M.blk[(y1 + 1) * M.W + gate + 1] = 1;
}
function farmSpawn() {
  if (!MAP || MAP.id !== 'casa' || MAP.inside) return;
  farmPen(MAP);
  $set_CITIZ(CITIZ.filter(c => !c.animal));
  const [x0, y0, x1, y1] = PEN;
  farmA().forEach((a, i) => {
    let x,
      y,
      t = 0;
    do {
      x = ri(x0 + 1, x1 - 1);
      y = ri(y0 + 2, y1 - 1);
      t++;
    } while (isBlk(x, y) && t < 40);
    CITIZ.push(
      ent({
        kind: 'c',
        animal: 1,
        fa: a,
        x,
        y,
        spr: { type: 'farm', t: a.t },
        roam: [x0 + 1, y0 + 2, x1 - 1, y1 - 1],
        lastStep: now + Math.random() * 2000,
        ph: Math.random() * 6,
      }),
    );
  });
}
/* desenho de um animal (chamado pelo drawSprite) */
function drawFarmAnimal(c, e, cx, by) {
  const im = faSheet();
  if (!im) return;
  const fw = 60,
    fh = 48,
    ry = FA_ROW[e.spr.t] * 48,
    night = typeof gameHour === 'function' && (gameHour() < 5 || gameHour() >= 22);
  let f = 0;
  if (night) f = 3;
  else if (e.moving) f = Math.floor(now / 160 + e.ph) % 2;
  else if (Math.sin(now / 1400 + e.ph * 3) > 0.55) f = 2;
  c.save();
  c.translate(cx, by);
  if (e.dir === 2) c.scale(-1, 1);
  c.imageSmoothingEnabled = false;
  c.drawImage(im, f * fw, ry, fw, fh, -fw / 2, -fh + 3, fw, fh);
  c.restore();
}
/* balão com o produto pronto em cima do animal */
function drawFarmBubbles(c) {
  for (const e of CITIZ) {
    if (!e.animal || faReady(e.fa) < 1) continue;
    const [x, y] = pos(e),
      im = faSheet(),
      pi = FA_ICO.indexOf(FA_TYPES[e.fa.t].prod),
      bx = x + 16,
      b = y - 20 + Math.sin(now / 300 + e.ph) * 2,
      n = faReady(e.fa);
    c.save();
    c.fillStyle = 'rgba(255,250,236,.95)';
    c.strokeStyle = '#3a2a16';
    c.lineWidth = 1.5;
    c.beginPath();
    c.roundRect(bx - 11, b - 22, 22, 20, 6);
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(bx - 4, b - 2.5);
    c.lineTo(bx, b + 3);
    c.lineTo(bx + 4, b - 2.5);
    c.fill();
    c.stroke();
    c.imageSmoothingEnabled = false;
    if (im) c.drawImage(im, pi * 32, 192, 32, 32, bx - 8, b - 20, 16, 16);
    if (n > 1) {
      c.fillStyle = '#c9a227';
      c.beginPath();
      c.arc(bx + 10, b - 21, 6, 0, 7);
      c.fill();
      c.fillStyle = '#1a1206';
      c.font = '900 9px sans-serif';
      c.textAlign = 'center';
      c.fillText(n, bx + 10, b - 18);
    }
    c.restore();
  }
}
/* o tempo que já andou para o próximo produto continua valendo (só quem estava cheio recomeça do zero) */
const faColhe = (a, n) =>
  (a.last = n >= 3 ? RELOGIO.agora() : Math.min(RELOGIO.agora(), a.last + n * FA_TYPES[a.t].min * 60000));
function collectAnimal(e) {
  const a = e.fa,
    n = faReady(a),
    T0 = FA_TYPES[a.t];
  if (n < 1) {
    const left = Math.ceil((T0.min * 60000 - (RELOGIO.agora() - a.last)) / 60000);
    log(`${T0.n}: o próximo ${MATS[T0.prod].n.toLowerCase()} fica pronto em ${left} min.`, 'w');
    return;
  }
  const q = n * T0.q;
  CH.mats[T0.prod] = (CH.mats[T0.prod] || 0) + q;
  faColhe(a, n);
  const [x, y] = ecen(e);
  TX.push({ x, y: y - 30, t: `+${q} ${matNome(T0.prod, q)}`, c: '#ffe9a0', t0: now, small: 1 });
  burst(x, y, { n: 10, col: ['#ffffff', '#ffe9a0'], spd: 70, life: 500, size: 4, up: 30 });
  sfx('harvest');
  track && track('farm');
  saveAcct();
}
function collectAllAnimals() {
  let t = 0;
  for (const e of CITIZ)
    if (e.animal && faReady(e.fa) > 0) {
      collectAnimal(e);
      t++;
    }
  if (!t)
    for (const a of farmA()) {
      const n = faReady(a);
      if (n > 0) {
        const T0 = FA_TYPES[a.t];
        CH.mats[T0.prod] = (CH.mats[T0.prod] || 0) + n * T0.q;
        faColhe(a, n);
        track('farm');
        t++;
      }
    }
  return t;
}
function openBarn() {
  const L = farmA(),
    mx = farmMax(),
    prods = ['ovo', 'leite', 'la', 'trufa'].filter(k => CH.mats[k] > 0);
  openWin(
    'Celeiro',
    `<p class="say">“Bicho bem cuidado produz sozinho, até com você longe. Cada um guarda até 3 produtos.”</p>
    <p>Animais: <b>${L.length}/${mx}</b> <span class="mut">(cada nível da casa libera mais 2)</span></p>
    <div class="mgrid2">${
      L.map((a, i) => {
        const T0 = FA_TYPES[a.t],
          n = faReady(a),
          left = Math.max(0, Math.ceil((T0.min * 60000 - ((RELOGIO.agora() - a.last) % (T0.min * 60000))) / 60000));
        return `<div class="barnc" style="--rc:${n ? '#5bd06a' : '#8a7a62'}">${ic('fa:' + T0.prod)}<div><b>${T0.n}</b><small>${n ? `${n * T0.q} ${matNome(T0.prod, n * T0.q)} ${pls(n * T0.q, 'pronto', 'prontos')}` : `próximo em ${left} min`}</small></div><button class="xs" data-fs="${i}" title="Vender o animal pela metade do preço">✕</button></div>`;
      }).join('') || '<p class="mut">Nenhum animal ainda.</p>'
    }</div>
    <div class="acts"><button class="gbtn" id="faAll">Coletar tudo</button></div>
    <h4>Comprar animal</h4>${Object.entries(FA_TYPES)
      .map(
        ([k, T0]) =>
          `<div class="row"><div>${ic('fa:' + T0.prod, 'inl')} <b>${T0.n}</b><small>${T0.q} ${matNome(T0.prod, T0.q)} a cada ${T0.min} min</small></div><button data-fb="${k}" ${CH.gold >= T0.preco && L.length < mx ? '' : 'disabled'}>${fmt(T0.preco)} ouro</button></div>`,
      )
      .join('')}
    <h4>Vender produtos</h4>${
      prods
        .map(k => {
          const T0 = Object.values(FA_TYPES).find(t => t.prod === k);
          return `<div class="row"><div>${ic(MATS[k].i, 'inl')} ${MATS[k].n} ×${fmt(CH.mats[k])}<small>${T0.venda} ouro cada · ovos e leite também viram comida na Culinária</small></div><button data-fv="${k}">${fmt(CH.mats[k] * T0.venda)} ouro</button></div>`;
        })
        .join('') || '<p class="mut">Nenhum produto guardado.</p>'
    }`,
    {
      after: b => {
        b.querySelector('#faAll').onclick = () => {
          const n = collectAllAnimals();
          log(n ? 'Produtos coletados!' : 'Nada pronto ainda.', n ? 'y' : 'w');
          openBarn();
        };
        b.querySelectorAll('[data-fb]').forEach(
          x =>
            (x.onclick = () => {
              const k = x.dataset.fb,
                T0 = FA_TYPES[k];
              if (CH.gold < T0.preco || farmA().length >= farmMax()) return;
              CH.gold -= T0.preco;
              farmA().push({ t: k, last: RELOGIO.agora() });
              sfx('coins');
              log(`Você comprou ${T0.m ? 'um' : 'uma'} ${T0.n.toLowerCase()}!`, 'y');
              farmSpawn();
              saveAcct();
              openBarn();
            }),
        );
        b.querySelectorAll('[data-fs]').forEach(
          x =>
            (x.onclick = () => {
              const a = L[+x.dataset.fs],
                i = farmA().indexOf(a);
              if (i < 0) return;
              /* o que ele já tinha produzido fica com você */
              const n = faReady(a),
                p = FA_TYPES[a.t];
              if (n) CH.mats[p.prod] = (CH.mats[p.prod] || 0) + n * p.q;
              farmA().splice(i, 1);
              CH.gold += Math.round(FA_TYPES[a.t].preco / 2);
              farmSpawn();
              saveAcct();
              openBarn();
            }),
        );
        b.querySelectorAll('[data-fv]').forEach(
          x =>
            (x.onclick = () => {
              const k = x.dataset.fv,
                T0 = Object.values(FA_TYPES).find(t => t.prod === k);
              CH.gold += CH.mats[k] * T0.venda;
              CH.mats[k] = 0;
              sfx('coins');
              openBarn();
            }),
        );
      },
    },
  );
}

export { drawFarmAnimal, farmSpawn, drawFarmBubbles, openBarn, collectAnimal, FA_TYPES, faReady, PEN, farmPen, farmA };
export function $set_farmA(v) {
  return (farmA = v);
}
export function $set_farmPen(v) {
  return (farmPen = v);
}
export function $set_farmSpawn(v) {
  return (farmSpawn = v);
}
export function $set_collectAnimal(v) {
  return (collectAnimal = v);
}
export function $set_openBarn(v) {
  return (openBarn = v);
}
