import './itens.js'; // ordem de carga
import { ic } from '../../interface/base.js';
/* =====================================================================
   ÍCONES DAS HABILIDADES — 240 desenhos em assets/ui/habilidades.webp
   (16 por linha, 64×64, 10 por especialização) e 5 molduras em
   molduras.png: ataque, defesa, cura, invocação e suprema.
   Gerados por ferramentas_arte/r3d/skicons.py e skframes.py.
   ===================================================================== */
const SKPRE = [
  'gf',
  'gm',
  'gg',
  'mf',
  'mg',
  'ma',
  'ap',
  'at',
  'as',
  'tb',
  'tv',
  'tj',
  'sl',
  'sn',
  'su',
  'no',
  'np',
  'ns',
  'hp',
  'hv',
  'hh',
  'ie',
  'id',
  'is',
];
const SK_TIPO = ['Ataque', 'Defesa', 'Cura', 'Invocação', 'Suprema'];
const skTipo = s =>
  /10$/.test(s.id)
    ? 4
    : s.k === 'summon'
      ? 3
      : s.k === 'heal' || s.k === 'hot'
        ? 2
        : s.k === 'shield' || s.k === 'buff'
          ? 1
          : 0;
function skIc(s) {
  const m = /^([a-z]+)(\d+)$/.exec(s.id),
    b = m ? SKPRE.indexOf(m[1]) : -1;
  if (b < 0) return ic(s.i);
  const n = b * 10 + +m[2] - 1;
  return `<i class="skp t${skTipo(s)}" style="--x:${n % 16};--y:${Math.floor(n / 16)}" aria-hidden="true"></i>`;
}

export { skIc, skTipo, SK_TIPO };
