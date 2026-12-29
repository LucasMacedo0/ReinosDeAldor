import './personagens.js'; // ordem de carga
import { $, ri } from '../../core/util.js';
import { CH, saveAcct, ACCT, newChar } from '../../servicos/conta.js';
import { cloudSave } from '../../servicos/nuvem.js';
import { CLASSES } from '../../dados/classes/base.js';
import { focoHtml, focoSelo } from '../../dados/classes/focos.js';
import { A } from '../../core/estado.js';
import { buildLook, defaultLook } from '../../motor/personagem/aparencia.js';
import { LROW } from '../../motor/personagem/sprites.js';
import { armaPrevia } from '../../motor/personagem/armas.js';
import { sv93 } from '../../motor/personagem/suavizacao.js';
import { refreshLook } from '../../jogo/mundo/viagem.js';
import { show, log, SWATCH, MARKN, EYEC, EYEN, HAIRC, HAIRN, TONEC, ic } from '../base.js';
import { fundoCidade } from './login.js';
import { $set_selChar, alertWin, bootChars } from './personagens.js';
import { enterGame } from './entrar.js';
/* ---------------- criação e aparência ---------------- */
let CR = null;
function bootCreate() {
  fundoCidade();
  CR = { cls: 'guerreiro', spec: 'furia', look: defaultLook('guerreiro'), dir: 0, name: 'Herói' + ri(10, 99) };
  show('create');
  $('crGo').textContent = 'Criar e entrar'; // quem mudou o visual antes via "Salvar visual" aqui
  $('crName').disabled = false;
  $('crName').value = CR.name;
  renderCreate();
}
function renderCreate(edit) {
  const C = CLASSES[CR.cls];
  $('crCls').innerHTML = edit
    ? ''
    : Object.entries(CLASSES)
        .map(
          ([k, c]) =>
            `<button data-cls="${k}" aria-pressed="${k === CR.cls}"><b>${c.nome}</b><span>${c.papel}</span></button>`,
        )
        .join('');
  $('crClsD').innerHTML = edit ? '' : `<p>${C.desc}</p>`;
  $('crSpec').innerHTML = edit
    ? ''
    : C.specs
        .map(
          s =>
            `<button data-spec="${s.id}" aria-pressed="${s.id === CR.spec}" style="--c:${s.c}">${ic(s.i)}<b>${s.n} ${focoSelo(s.id)}</b><span>${s.desc}</span></button>`,
        )
        .join('') + focoHtml(CR.spec);
  const bt = C.bt,
    L = CR.look;
  const sw = (key, list) =>
    `<div class="sw">${list.map(c => `<button data-k="${key}" data-v="${c}" style="background:${c}" aria-pressed="${L[key] === c}" aria-label="${c}"></button>`).join('')}<label class="cpick"><input type="color" data-k="${key}" value="${L[key]}"><span>+</span></label></div>`;
  $('crLook').innerHTML = `
    ${A.meta.classes[CR.cls].alt ? `<div class="grp"><h4>Corpo</h4><div class="chips"><button data-k="bt" data-v="male" aria-pressed="${(L.bt || A.meta.classes[CR.cls].bt) === 'male'}">Masculino</button><button data-k="bt" data-v="female" aria-pressed="${(L.bt || A.meta.classes[CR.cls].bt) === 'female'}">Feminino</button></div></div>` : ''}
    <div class="grp"><h4>Pele</h4><div class="sw">${A.meta.tones.map((t, i) => `<button data-k="tone" data-v="${t}" style="background:${TONEC[t]}" aria-pressed="${L.tone === t}" aria-label="Pele ${i + 1}"></button>`).join('')}</div></div>
    <div class="grp"><h4>Cabelo</h4><div class="chips">${A.meta.hair[bt].map(h => `<button data-k="hair" data-v="${h}" aria-pressed="${L.hair === h}">${HAIRN[h] || h}</button>`).join('')}${(L.bt || bt) === 'male' ? `<button data-k="beard" data-v="${L.beard ? 0 : 1}" aria-pressed="${!!L.beard}">Barba</button>` : ''}</div>${sw('hairC', HAIRC)}</div>
    <div class="grp"><h4>Olhos</h4><div class="chips">${(A.meta.eyesStyles || ['normal']).map(h => `<button data-k="eyes" data-v="${h}" aria-pressed="${(L.eyes || 'normal') === h}">${EYEN[h] || h}</button>`).join('')}<button data-k="brows" data-v="${L.brows ? 0 : 1}" aria-pressed="${!!L.brows}">Sobrancelhas</button></div>${sw('eyeC', EYEC)}</div>
    ${
      A.meta.marks
        ? `<div class="grp"><h4>Cicatriz</h4><div class="chips"><button data-k="scar" data-v="" aria-pressed="${!L.scar}">Nenhuma</button>${A.meta.marks
            .filter(m => m.startsWith('cicatriz'))
            .map(h => `<button data-k="scar" data-v="${h}" aria-pressed="${L.scar === h}">${MARKN[h]}</button>`)
            .join('')}</div></div>
    <div class="grp"><h4>Tatuagem e pintura</h4><div class="chips"><button data-k="tattoo" data-v="" aria-pressed="${!L.tattoo}">Nenhuma</button>${A.meta.marks
      .filter(m => !m.startsWith('cicatriz'))
      .map(h => `<button data-k="tattoo" data-v="${h}" aria-pressed="${L.tattoo === h}">${MARKN[h]}</button>`)
      .join(
        '',
      )}</div>${sw('tatC', ['#2a4a9a', '#1d1a1a', '#8b2323', '#3f7a3a', '#6b3fa0', '#e8e2d0', '#c9a227'])}</div>`
        : ''
    }
    <div class="grp"><h4>Peito</h4>${sw('chestC', SWATCH)}</div>
    <div class="grp"><h4>Calça</h4>${sw('legsC', SWATCH)}</div>
    <div class="grp"><h4>Sapato</h4>${sw('feetC', SWATCH)}</div>
    <div class="grp"><h4>Roupa (capa e detalhes)</h4>${sw('accC', SWATCH)}</div>
    <div class="grp"><div class="chips"><button data-k="hat" data-v="${L.hat ? 0 : 1}" aria-pressed="${!!L.hat}">Mostrar capacete ou chapéu</button></div></div>`;
  {
    const im = buildLook(CR.cls, CR.look, 1);
    if (!CR.img) CR.img = im;
    CR.pend = im;
    im.pronto.then(() => {
      if (CR.pend === im) CR.img = im;
    });
  }
}
$('create').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.cls) {
    CR.cls = b.dataset.cls;
    CR.spec = CLASSES[CR.cls].specs[0].id;
    CR.look = defaultLook(CR.cls);
    renderCreate(CR.edit);
  } else if (b.dataset.spec) {
    CR.spec = b.dataset.spec;
    renderCreate(CR.edit);
  } else if (b.dataset.k) {
    const k = b.dataset.k,
      v = b.dataset.v;
    CR.look[k] = k === 'beard' || k === 'hat' || k === 'brows' ? v === '1' : v;
    renderCreate(CR.edit);
  } else if (b.dataset.rot) CR.dir = (CR.dir + 1) % 4;
});
$('create').addEventListener('input', e => {
  const i = e.target;
  if (i.type === 'color') {
    CR.look[i.dataset.k] = i.value;
    const im = buildLook(CR.cls, CR.look, 1);
    CR.pend = im;
    im.pronto.then(() => {
      if (CR.pend === im) CR.img = im;
    });
  }
});
$('crBack').addEventListener('click', () => {
  if (CR.edit) {
    show('game');
    return;
  }
  bootChars();
});
$('crGo').addEventListener('click', () => {
  if (CR.edit) {
    CH.look = { ...CR.look };
    refreshLook();
    saveAcct();
    show('game');
    log('Visual atualizado!', 'b');
    return;
  }
  const name = $('crName').value.trim().slice(0, 16);
  if (name.length < 2) {
    alertWin('Escolha um nome com pelo menos 2 letras.');
    return;
  }
  if (ACCT.chars.some(c => c.name.toLowerCase() === name.toLowerCase())) {
    alertWin('Você já tem um personagem com esse nome.');
    return;
  }
  const c = newChar(name, CR.cls, CR.spec, { ...CR.look });
  ACCT.chars.push(c);
  $set_selChar(ACCT.chars.length - 1);
  saveAcct();
  cloudSave(true);
  enterGame(c);
});
function openAppearance() {
  CR = { cls: CH.cls, spec: CH.spec, look: { ...CH.look }, dir: 0, edit: 1 };
  show('create');
  $('crName').value = CH.name;
  $('crName').disabled = true; // o nome não muda por aqui
  renderCreate(1);
  $('crGo').textContent = 'Salvar visual';
}
function drawPreview(cnv, im, dir, t, big, w57) {
  if (!cnv || !im) return;
  const g = cnv.getContext('2d'),
    s = cnv.width;
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, s, s);
  const gr = g.createRadialGradient(s / 2, s * 0.86, 4, s / 2, s * 0.86, s * 0.4);
  gr.addColorStop(0, 'rgba(242,212,136,.28)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, s, s);
  g.fillStyle = 'rgba(0,0,0,.45)';
  g.beginPath();
  g.ellipse(s / 2, s * 0.92, s * 0.18, s * 0.05, 0, 0, 7);
  g.fill();
  const row = LROW[dir],
    walking = big && Math.floor(t / 2600) % 2 === 1,
    col = walking ? 1 + (Math.floor(t / 85) % 8) : 0,
    br = !walking && Math.sin(t / 420) > 0 ? s / 64 : 0;
  g.save();
  // o boneco fica um pouco menor que o quadro, para caber inteiro com a arma
  const z = !w57 ? 0.88 : (w57.r > 3 || w57.s) && !['arqueira', 'monge'].includes(w57.cls) ? 0.57 : 0.68;
  g.translate((s * (1 - z)) / 2, s * (1 - z) * 0.91);
  g.scale(z, z);
  armaPrevia(g, w57, s, dir, 0, walking, col);
  g.imageSmoothingEnabled = false;
  const q = im.pronto && !im._ok ? null : sv93(im, row, col, 1),
    K = q ? 3 : 1,
    I = q || im,
    X = q ? 0 : col * 64,
    Y = q ? 0 : row * 64;
  g.imageSmoothingEnabled = !!q;
  if (br) {
    g.drawImage(I, X, Y, 64 * K, 38 * K, 0, br, s, (s * 38) / 64);
    g.drawImage(I, X, Y + 38 * K, 64 * K, 26 * K, 0, (s * 38) / 64, s, (s * 26) / 64);
  } else g.drawImage(I, X, Y, 64 * K, 64 * K, 0, 0, s, s);
  armaPrevia(g, w57, s, dir, 1, walking, col);
  g.restore();
}

export { bootCreate, CR, drawPreview, openAppearance };
