import './login.js'; // ordem de carga
import { $ } from '../../core/util.js';
import { cv } from '../../motor/desenho/quadro.js';
import { SCREEN } from '../base.js';
/* =====================================================================
   TELA DE ENTRADA (v45) — uma imagem pronta (assets/ui/entrada.webp,
   feita por ferramentas_arte/tela/entrada45.py). Nada é redesenhado:
   nesta tela o jogo fica parado e o mundo, escondido.
   ===================================================================== */
let TTLON = null;
function drawTitle() {
  const on = SCREEN === 'login' || SCREEN === 'chars';
  if (on === TTLON) return;
  TTLON = on;
  $('ttl').hidden = !on;
  cv.style.visibility = on ? 'hidden' : '';
}

export { drawTitle };
