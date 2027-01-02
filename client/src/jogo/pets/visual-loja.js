import './equipamento.js'; // ordem de carga
import { CH, saveAcct } from '../../servicos/conta.js';
import { ensureSprites } from '../../motor/carregador.js';
import { olHello } from '../../rede/online.js';
import { teima } from '../../core/util.js';

/* prêmios que a temporada já entregou (a loja dela preenche) */
const DONO = { tp: [] };
/* qual visual está no pet que acompanha o herói */
const skinAtiva = () => {
  const P = CH.pets,
    o = P && P.active && P.owned[P.active];
  return (o && o.sk) || '';
};
/* coloca o visual no pet que está com o herói; se já estava, tira. Devolve falso quando não há pet acompanhando */
function skinUsa(k) {
  const P = CH.pets,
    o = P && P.active && P.owned[P.active];
  if (!o) return false;
  const tira = o.sk === k;
  for (const q of Object.values(P.owned)) if (q) delete q.sk;
  if (!tira) {
    o.sk = k;
    ensureSprites(['m3:pet_' + k]);
  }
  saveAcct();
  olHello();
  return true;
}
/* prévia animada do visual (a folha tem 7 quadros por linha; a segunda linha de baixo é o pet de frente) */
const FOLHAS = {};
function skinPrevia(c, k) {
  const im = (FOLHAS[k] ||= Object.assign(teima(new Image()), { src: `assets/mon/pet_${k}.webp` })),
    g = c.getContext('2d');
  const l = () => {
    if (!c.isConnected) return;
    if (im.complete && im.naturalWidth) {
      const fw = im.naturalWidth / 7,
        f = 1 + (Math.floor(performance.now() / 140) % 6),
        t = Math.min(c.width, c.height) * 1.5; // o pet ocupa só o meio do quadro
      g.clearRect(0, 0, c.width, c.height);
      g.imageSmoothingEnabled = false;
      g.drawImage(im, f * fw, 2 * fw, fw, fw, (c.width - t) / 2, c.height - t * 0.9, t, t);
    }
    requestAnimationFrame(l);
  };
  requestAnimationFrame(l); // no próximo quadro a tela já está montada
}

export { DONO, skinAtiva, skinUsa, skinPrevia };
