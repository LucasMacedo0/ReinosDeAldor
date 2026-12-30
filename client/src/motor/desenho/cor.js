/* =====================================================================
   COR DE CINEMA (v173) — cada lugar com o seu tom: caverna fria, forja
   quente, floresta verde. É uma camada parada por cima do mundo e embaixo
   dos painéis. Só muda quando a pessoa troca de lugar, e não clareia nada.
   ===================================================================== */
import { MAP } from '../../core/estado.js';
import { CELULAR } from './carimbos.js';
import { GFX, cv, semPlaca } from './quadro.js';

/* [cor do computador, força, cor do celular, força] */
const TOM = {
  fria: ['64,108,158', 0.56, '20,44,78', 0.1],
  quente: ['158,88,50', 0.56, '92,34,8', 0.1],
  verde: ['88,132,74', 0.54, '18,52,22', 0.1],
  lodo: ['104,124,58', 0.52, '40,52,14', 0.1],
  cripta: ['98,92,148', 0.54, '34,28,72', 0.1],
  brejo: ['64,122,112', 0.54, '10,48,42', 0.1],
  mina: ['142,112,82', 0.5, '58,36,16', 0.09],
  gelo: ['92,140,182', 0.56, '24,60,98', 0.1],
  roxa: ['112,78,160', 0.56, '42,16,76', 0.1],
  dourada: ['146,126,92', 0.5, '86,58,18', 0.07],
  mar: ['84,134,146', 0.5, '14,58,70', 0.07],
  neve: ['98,126,164', 0.52, '28,54,90', 0.07],
  lar: ['156,116,78', 0.48, '84,48,16', 0.07],
};
const TEMA = {
    esgoto: 'lodo',
    floresta: 'verde',
    caverna: 'fria',
    cripta: 'cripta',
    pantano: 'brejo',
    mina: 'mina',
    gelo: 'gelo',
    lava: 'quente',
    abismo: 'roxa',
    cristal: 'fria',
    natal: 'neve',
  },
  LUGAR = {
    aurora: 'dourada',
    porto: 'mar',
    nevalia: 'neve',
    casa: 'verde',
    santuario: 'roxa',
    r_ap: 'dourada',
    r_pn: 'mar',
    r_na: 'neve',
  };
/* v178: quest, raide e Torre têm a cor do próprio lugar */
function tomProprio(M) {
  const c = M.quest9 ? M.quest9.luz : M.torre || M.raide ? M.fog : null;
  if (!c) return '';
  const k = 'p' + c.join();
  if (!TOM[k]) {
    const m = (c[0] + c[1] + c[2]) / 3;
    TOM[k] = [c.map(v => Math.round(112 + (v - m) * 0.62)).join(), 0.55, c.map(v => Math.round(v * 0.3)).join(), 0.1];
  }
  return k;
}
function tomDe(M) {
  if (!M) return '';
  const p = tomProprio(M);
  if (p) return p;
  if (M.inside || M.porao) return 'lar';
  return M.kind === 'dungeon' ? TEMA[M.theme] || 'fria' : LUGAR[M.id] || 'dourada';
}
const COR9 = { el: null, k: null };
function corDeCinema() {
  /* na Baixa do celular e em computador sem placa de vídeo, uma camada a mais na tela inteira custa caro */
  const t = (CELULAR && GFX.lvl === 'baixa') || semPlaca() ? '' : tomDe(MAP);
  if (COR9.k === t) return;
  COR9.k = t;
  if (!COR9.el) {
    COR9.el = document.createElement('div');
    COR9.el.className = 'cor9' + (CELULAR ? ' cel' : '');
    COR9.el.setAttribute('aria-hidden', 'true');
    /* logo acima do mundo e embaixo de tudo o que é painel */
    const ups = document.getElementById('cvN');
    (ups || cv).after(COR9.el);
  }
  const q = TOM[t];
  COR9.el.hidden = !q;
  if (q) COR9.el.style.backgroundColor = CELULAR ? `rgba(${q[2]},${q[3]})` : `rgba(${q[0]},${q[1]})`;
}

export { corDeCinema, tomDe };
