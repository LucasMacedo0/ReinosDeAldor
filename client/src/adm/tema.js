import './editores/importar-sprite.js'; // ordem de carga
import { openWin } from '../interface/base.js';
import { lsGet, lsSet } from './base.js';
import { bindCopy, codeBox } from './editores/monstros.js';
/* =====================================================================
   CORES DA INTERFACE — o ADM muda as cores de botões, bordas e textos.
   Fica salvo neste navegador; "Gerar código" mostra a linha para css/base.css.
   ===================================================================== */
const THEME_LS = 'aldor-theme';
const THEME_VARS = [
  ['--gold', 'Dourado (títulos, botões)', '#d9b45a'],
  ['--gold2', 'Dourado claro (destaques)', '#f2d488'],
  ['--line', 'Bordas das janelas', '#5b4a2c'],
  ['--ink', 'Texto', '#f1ead8'],
  ['--mut', 'Texto secundário', '#b9ad92'],
  ['--bg', 'Fundo', '#07090b'],
  ['--hp', 'Barra de vida', '#c9353a'],
  ['--mp', 'Barra de mana', '#2f6fd6'],
  ['--panel', 'Fundo das janelas', '#16120d'],
];
const THEME_PRESETS = {
  'Clássico dourado': {},
  Gelo: { '--gold': '#7fc8ff', '--gold2': '#c9ecff', '--line': '#2e5170', '--panel': '#0d1620' },
  Floresta: { '--gold': '#7bd06a', '--gold2': '#c6f5a8', '--line': '#2f5a2a', '--panel': '#0f1a0d' },
  Sangue: { '--gold': '#ff6b6b', '--gold2': '#ffb3b3', '--line': '#6e2323', '--panel': '#1a0c0c' },
  Arcano: { '--gold': '#c58cff', '--gold2': '#e8cfff', '--line': '#4a2f70', '--panel': '#140d1d' },
};
function applyTheme(t) {
  const r = document.documentElement.style;
  for (const [k] of THEME_VARS) r.removeProperty(k);
  for (const k in t || {}) r.setProperty(k, t[k]);
}
applyTheme(lsGet(THEME_LS, {}));
function openTheme() {
  const cur = lsGet(THEME_LS, {}),
    css = getComputedStyle(document.documentElement);
  openWin(
    'Cores da interface',
    `<p class="mut">As cores mudam na hora e ficam salvas neste navegador.</p><div class="chips">${Object.keys(
      THEME_PRESETS,
    )
      .map(n => `<button data-tp="${n}">${n}</button>`)
      .join('')}</div>
  <div class="af">${THEME_VARS.map(([k, n, d]) => `<label>${n}<input type="color" data-tv="${k}" value="${(cur[k] || css.getPropertyValue(k).trim() || d).slice(0, 7)}"></label>`).join('')}</div>
  <div class="acts"><button class="sbtn" id="thReset">Voltar ao original</button><button class="sbtn" id="thCode">Gerar código</button></div><div id="thOut"></div>`,
    {
      after: b => {
        b.querySelectorAll('[data-tv]').forEach(
          i =>
            (i.oninput = () => {
              const t = lsGet(THEME_LS, {});
              t[i.dataset.tv] = i.value;
              lsSet(THEME_LS, t);
              applyTheme(t);
            }),
        );
        b.querySelectorAll('[data-tp]').forEach(
          x =>
            (x.onclick = () => {
              const t = { ...THEME_PRESETS[x.dataset.tp] };
              lsSet(THEME_LS, t);
              applyTheme(t);
              openTheme();
            }),
        );
        b.querySelector('#thReset').onclick = () => {
          localStorage.removeItem(THEME_LS);
          applyTheme({});
          openTheme();
        };
        b.querySelector('#thCode').onclick = () => {
          const t = lsGet(THEME_LS, {});
          b.querySelector('#thOut').innerHTML = codeBox(
            `:root{${Object.entries(t)
              .map(([k, v]) => `${k}:${v}`)
              .join(';')}}`,
            'Cole esta linha no fim de client/css/base/tema.css para deixar estas cores para todo mundo.',
          );
          bindCopy(b.querySelector('#thOut'));
        };
      },
    },
  );
}

export { openTheme };
