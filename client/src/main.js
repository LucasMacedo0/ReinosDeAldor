import './interface/hud/menu-grupos.js'; // ordem de carga
import { $ } from './core/util.js';
import { loadBase } from './motor/carregador.js';
import { resize } from './motor/desenho/quadro.js';
import { frame } from './core/laco.js';
import { bootLogin } from './interface/entrada/login.js';
import './jogo/eventos/arredores.js';
import './jogo/casa/assentos.js';
import './jogo/mundo/covil.js';
import './jogo/dungeon/secreta.js';
import './jogo/dungeon/torre-dupla.js';
import './jogo/dungeon/totens.js';
import './jogo/eventos/viajante.js';
import './jogo/heroi/bestiario.js';
import './interface/olhar.js';
import './jogo/mundo/reforma.js'; // ordem de carga: a última camada sobre as cidades
import './dados/trajes/temporada.js';
import './interface/janelas/temporada.js';
import './jogo/eventos/sobrevivencia.js';
import './jogo/eventos/comitiva.js';
import './jogo/eventos/traidor-arte.js';
import './jogo/eventos/traidor.js';
import './jogo/eventos/labirinto-arte.js';
import './jogo/eventos/labirinto.js';
import './jogo/eventos/muralha-arte.js';
import './jogo/eventos/muralha.js';
/* ---------------- início ---------------- */
async function boot() {
  try {
    await loadBase(p => {
      $('lfill').style.width = p * 100 + '%';
      $('ltxt').textContent = `Carregando o mundo… ${Math.round(p * 100)}%`;
    });
  } catch (e) {
    $('ltxt').textContent = 'Não foi possível carregar o mundo. Recarregue a página.';
    console.error(e);
    return;
  }
  $('load').hidden = true;
  resize();
  bootLogin();
  requestAnimationFrame(frame);
}
boot();
/* app instalável (funciona quando o jogo está num site com https) */
if (
  'serviceWorker' in navigator &&
  (location.protocol === 'https:' || (import.meta.env.PROD && location.hostname === 'localhost'))
) {
  try {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  } catch (e) {}
}
