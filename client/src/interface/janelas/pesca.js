import './viagem.js'; // ordem de carga
import { fmt, esc, $ } from '../../core/util.js';
import { CH } from '../../servicos/conta.js';
import { MATS, RARITIES, plural } from '../../dados/itens.js';
import { BAITS, RODS, FISH } from '../../dados/peixes.js';
import { now } from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { sellFish, FISHG, startFishing, $set_FISHG, endFishing } from '../../jogo/profissoes/pesca.js';
import { log, ic, openWin } from '../base.js';
/* =====================================================================
   TELA DA PESCARIA — minigame, registro de peixes e lojas do porto
   ===================================================================== */
$('hud').insertAdjacentHTML(
  'beforeend',
  `<div id="fishOv" class="frame" hidden role="dialog" aria-label="Pescaria">
  <div class="fhd"><b id="fishT">Pescando…</b><button class="sbtn" id="fishX" aria-label="Parar de pescar">✕</button></div>
  <div class="fbody"><canvas id="fishCv" width="120" height="300"></canvas><div class="finfo"><p id="fishMsg" class="mut"></p><button class="gbtn" id="fishHold">Segurar</button><button class="sbtn" id="fishAgain" hidden>Pescar de novo</button></div></div></div>`,
);
const fishEls = {
  ov: $('fishOv'),
  cv: $('fishCv'),
  msg: $('fishMsg'),
  t: $('fishT'),
  hold: $('fishHold'),
  again: $('fishAgain'),
};
function uiFishing(on) {
  fishEls.ov.hidden = !on;
  if (!on) return;
  const g = FISHG;
  if (!g) return;
  const R = RARITIES[g.f.r];
  fishEls.again.hidden = !(g.st === 'won' || g.st === 'lost');
  fishEls.hold.hidden = g.st !== 'reel';
  if (g.st === 'cast') {
    fishEls.t.textContent = 'Aguardando a fisgada…';
    fishEls.msg.innerHTML = `Vara: <b>${RODS[CH.rod || 0].n}</b>${CH.bait && CH.bait.n > 0 ? `<br>Isca: ${BAITS.find(b => b.id === CH.bait.id).n} (${CH.bait.n})` : ''}`;
  }
  if (g.st === 'reel') {
    fishEls.t.textContent = 'Fisgou! Segure para subir a barra';
    fishEls.msg.innerHTML = 'Mantenha o peixe dentro da barra verde. Segure o botão, toque na tela ou aperte Espaço.';
  }
  if (g.st === 'won') {
    fishEls.t.innerHTML = `${ic(g.f.i, 'inl')} <span style="color:${R.c}">${esc(g.f.n)}</span>`;
    fishEls.msg.innerHTML = `${R.n} · <b>${String(g.kg).replace('.', ',')} kg</b>${g.record ? '<br><span class="rew">Novo recorde!</span>' : ''}${g.extra ? '<br>' + g.extra : ''}${g.f.lixo ? '<br>Que azar… era lixo.' : ''}`;
  }
  if (g.st === 'lost') {
    fishEls.t.textContent = 'Escapou!';
    fishEls.msg.textContent = 'O peixe fugiu. Tente de novo!';
  }
}
const fishHold = v => {
  if (FISHG) FISHG.hold = v;
};
fishEls.hold.addEventListener('pointerdown', e => {
  e.preventDefault();
  fishHold(true);
});
['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => fishEls.hold.addEventListener(ev, () => fishHold(false)));
fishEls.cv.addEventListener('pointerdown', e => {
  e.preventDefault();
  fishHold(true);
});
/* soltar fora da barra também solta */
['pointerup', 'pointercancel', 'blur'].forEach(ev => addEventListener(ev, () => fishHold(false)));
const fishDigita = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target && e.target.tagName);
addEventListener(
  'keydown',
  e => {
    if (fishDigita(e)) return;
    if (FISHG && e.key === ' ') {
      e.preventDefault();
      e.stopImmediatePropagation();
      fishHold(true);
    }
    if (FISHG && e.key === 'Escape') endFishing();
  },
  true,
);
addEventListener(
  'keyup',
  e => {
    if (FISHG && e.key === ' ') fishHold(false);
  },
  true,
);
$('fishX').onclick = () => endFishing();
fishEls.again.onclick = () => {
  const n = FISHG && FISHG.node;
  $set_FISHG(null);
  if (n) startFishing(n);
};
function drawFishUI() {
  const g = FISHG;
  if (!g || fishEls.ov.hidden) return;
  const c = fishEls.cv.getContext('2d'),
    W = 120,
    H = 300;
  c.clearRect(0, 0, W, H);
  const gr = c.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#2c6a8a');
  gr.addColorStop(1, '#0b2034');
  c.fillStyle = gr;
  c.fillRect(20, 0, 50, H);
  c.strokeStyle = '#5b4a2c';
  c.lineWidth = 3;
  c.strokeRect(20, 0, 50, H);
  if (g.st === 'cast') {
    const b = Math.sin(now / 250) * 6;
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(45, H / 2 + b, 7, 0, 7);
    c.fill();
    c.fillStyle = '#e5484d';
    c.beginPath();
    c.arc(45, H / 2 + b, 7, Math.PI, 0);
    c.fill();
    return;
  }
  const zh = g.zone * H,
    zy = g.zy * H;
  c.fillStyle = g.inside ? 'rgba(91,208,106,.75)' : 'rgba(91,208,106,.4)';
  c.fillRect(22, zy - zh / 2, 46, zh);
  c.strokeStyle = '#b8f5b8';
  c.lineWidth = 2;
  c.strokeRect(22, zy - zh / 2, 46, zh);
  const fy = g.fy * H,
    R = RARITIES[g.f.r];
  c.save();
  c.translate(45, fy);
  c.fillStyle = R.c;
  c.beginPath();
  c.ellipse(0, 0, 13, 7, 0, 0, 7);
  c.fill();
  c.beginPath();
  c.moveTo(11, 0);
  c.lineTo(20, -7);
  c.lineTo(20, 7);
  c.fill();
  c.fillStyle = '#000';
  c.fillRect(-7, -2, 3, 3);
  c.restore();
  c.fillStyle = '#0b0a09';
  c.fillRect(84, 0, 18, H);
  const ph = g.prog * H;
  const pg = c.createLinearGradient(0, H - ph, 0, H);
  pg.addColorStop(0, '#f2d488');
  pg.addColorStop(1, g.prog < 0.25 ? '#e5484d' : '#5bd06a');
  c.fillStyle = pg;
  c.fillRect(86, H - ph, 14, ph);
  c.strokeStyle = '#5b4a2c';
  c.strokeRect(84, 0, 18, H);
}
/* registro de pesca */
function openFishLog() {
  const where = {
    aurora: 'Vila Aurora',
    casa: 'Sua Casa',
    porto: 'Porto Coral',
    nevalia: 'Valdória',
    todas: 'qualquer lugar',
  };
  const rows = FISH.map(f => {
    const r = CH.fish[f.id],
      R = RARITIES[f.r];
    return r
      ? `<div class="row"><div>${ic(f.i, 'inl')} <b style="color:${R.c}">${esc(f.n)}</b><small>${R.n} · ${f.onde.map(o => where[o]).join(', ')}${f.noite ? ' · só à noite' : ''} · pescados: ${r.n}</small></div><span class="rew">${String(r.best).replace('.', ',')} kg</span></div>`
      : `<div class="row"><div><b class="mut">???</b><small>${R.n} · ${f.onde.map(o => where[o]).join(', ')} · pesca nível ${f.lvl}${f.noite ? ' · só à noite' : ''}</small></div><span class="mut">—</span></div>`;
  }).join('');
  const got = FISH.filter(f => CH.fish[f.id]).length;
  openWin(
    'Registro de pesca',
    `<p>Espécies descobertas: <b>${got} / ${FISH.length}</b> · Vara: <b>${RODS[CH.rod || 0].n}</b> · Pesca nível ${CH.prof.pesca.l}</p>${rows}`,
  );
}
function openFishMarket(n) {
  const list = Object.keys(CH.mats).filter(k => MATS[k] && MATS[k].peixe && CH.mats[k] > 0);
  openWin(
    n.n,
    `<p class="say">“Peixe fresco vale ouro! Quanto mais pesado e raro, melhor eu pago.”</p><div class="acts"><button class="sbtn" id="fmLog">Registro de pesca</button>${list.length ? '<button class="gbtn" id="fmAll">Vender todos</button>' : ''}</div>${
      list
        .map(k => {
          const f = FISH.find(x => x.id === k);
          return `<div class="row"><div>${esc(MATS[k].n)}<small>Você tem ${CH.mats[k]}</small></div><button data-sf="${k}">Vender 1</button></div>`;
        })
        .join('') || '<p class="mut">Você não tem peixes para vender.</p>'
    }`,
    {
      after: b => {
        b.querySelector('#fmLog').onclick = openFishLog;
        const a = b.querySelector('#fmAll');
        if (a)
          a.onclick = () => {
            let v = 0;
            for (const k of list) v += sellFish(k, CH.mats[k]);
            log(`Vendeu peixes por ${fmt(v)} ouro.`, 'y');
            sfx('coins');
            openFishMarket(n);
          };
        b.querySelectorAll('[data-sf]').forEach(
          x =>
            (x.onclick = () => {
              const v = sellFish(x.dataset.sf, 1);
              log(`+${fmt(v)} ouro`, 'y');
              sfx('coins');
              openFishMarket(n);
            }),
        );
      },
    },
  );
}
function openBaitShop(n) {
  const r = CH.rod || 0,
    next = RODS[r + 1];
  openWin(
    n.n,
    `<p class="say">“Uma boa vara deixa a barra maior. Uma boa isca atrai peixes raros!”</p><h4>Sua vara: ${RODS[r].n}</h4>${next ? `<div class="row"><div>${ic(next.i, 'inl')} ${next.n}<small>Barra maior e +${next.sorte}% de sorte</small></div><button id="bsRod" ${CH.gold >= next.preco ? '' : 'disabled'}>${fmt(next.preco)} ouro</button></div>` : '<p class="rew">Você tem a melhor vara de Aldor!</p>'}
  <h4>Iscas ${CH.bait && CH.bait.n > 0 ? `<span class="mut">(você tem ${CH.bait.n} ${iscaN(CH.bait)})</span>` : ''}</h4>${BAITS.map(b => `<div class="row"><div>${ic(b.i, 'inl')} ${b.n} ×${b.qtd}<small>+${b.sorte}% de chance de peixe raro</small></div><button data-bb="${b.id}" ${CH.gold >= b.preco ? '' : 'disabled'}>${fmt(b.preco)} ouro</button></div>`).join('')}`,
    {
      after: b => {
        const rb = b.querySelector('#bsRod');
        if (rb)
          rb.onclick = () => {
            if (CH.gold < next.preco) return;
            CH.gold -= next.preco;
            CH.rod = r + 1;
            log(`Nova vara: ${next.n}!`, 'y');
            sfx('tadaa');
            openBaitShop(n);
          };
        b.querySelectorAll('[data-bb]').forEach(
          x =>
            (x.onclick = () => {
              const B = BAITS.find(q => q.id === x.dataset.bb),
                tem = CH.bait && CH.bait.n > 0 && CH.bait.id !== B.id ? CH.bait : null;
              if (CH.gold < B.preco) return;
              /* só cabe um tipo de isca: trocar jogava fora as outras sem avisar */
              if (tem && x.dataset.ok !== '1') {
                x.dataset.ok = '1';
                x.textContent = `Trocar? Perde ${tem.n} ${iscaN(tem)}`;
                return;
              }
              CH.gold -= B.preco;
              CH.bait = { id: B.id, n: (CH.bait && CH.bait.id === B.id ? CH.bait.n : 0) + B.qtd };
              sfx('coins');
              openBaitShop(n);
            }),
        );
      },
    },
  );
}

/* "1 Isca Lunar", "4 Iscas Lunares" */
function iscaN(q) {
  const n = BAITS.find(b => b.id === q.id).n;
  return q.n === 1 ? n : plural(n);
}

export { uiFishing, drawFishUI, openFishLog, openBaitShop, openFishMarket };
