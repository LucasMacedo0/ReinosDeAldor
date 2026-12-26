import '../sprites-importados.js'; // ordem de carga
import { PIXI } from './interface.js';
import { RECIPES, GEMS, MATS, BASE_NAMES, MATERIALS } from '../itens.js';
import { BAITS, RODS, FISH } from '../peixes.js';
import { SEEDS } from '../horta.js';
/* =====================================================================
   ÍCONES DOS ITENS — liga cada item ao seu ícone em pixel art
   (atlas em assets/ui/icones.png, gerado por arte/r3d/build_icons.py)
   ===================================================================== */
const ICON_MATS = ['ferro', 'aco', 'runico', 'mitril', 'celestial', 'abissal', 'draconiano', 'primordial'];
/* ícone de um equipamento: formato vem do nome-base (Capuz/Elmo/Coroa...), cor vem do material ou do conjunto */
function itemIconKey(it) {
  const set = it.set && PIXI.map[`eq_${it.slot}_0_${it.set}`] != null ? it.set : null;
  const mat =
    set ||
    ICON_MATS[
      Math.max(
        0,
        Math.min(
          7,
          MATERIALS.findIndex(m => it.name.includes(m)) >= 0
            ? MATERIALS.findIndex(m => it.name.includes(m))
            : Math.floor(Math.log10((it.ilvl || 1) + 1) * 2.2),
        ),
      )
    ];
  if (it.slot === 'arma') return `eq_arma_${it.cls || 'guerreiro'}_${mat}`;
  const B = BASE_NAMES[it.slot] || [];
  let d = B.findIndex(b => it.name.startsWith(b));
  if (d < 0) d = (it.uid || 0) % 3;
  return `eq_${it.slot}_${d}_${mat}`;
}
const gemIcon = (id, t) => `gema_${id}_${Math.max(0, Math.min(4, (t || 1) - 1))}`; // a Mítica usa o desenho da Imperial com brilho próprio (css .gmit)
(function () {
  for (const k in MATS) {
    if (PIXI.map['m_' + k] != null) MATS[k].i = 'm_' + k;
    else if (PIXI.map['peixe_' + k] != null) MATS[k].i = 'peixe_' + k;
  }
  for (const g of GEMS) g.i = gemIcon(g.id, 3);
  const R = {
    pv: 'pocao_vida',
    pm: 'pocao_mana',
    elf: 'elixir_furia',
    els: 'elixir_sorte',
    elg: 'elixir_glacial',
    pa: 'peixe_assado',
    ens: 'ensopado',
    ban: 'banquete',
    pao: 'pao',
    sopa: 'sopa',
    torta: 'torta',
    moqueca: 'moqueca',
    abob: 'abobora_recheada',
    festim: 'festim',
  };
  for (const c in RECIPES) for (const r of RECIPES[c]) if (R[r.id]) r.i = R[r.id];
  for (const f of FISH) f.i = f.lixo ? 'bota_velha' : f.tesouro ? 'bau' : 'peixe_' + f.id;
  RODS.forEach((r, i) => (r.i = 'vara_' + i));
  BAITS.forEach(b => (b.i = 'isca_' + b.id));
  for (const s of SEEDS) s.i = 'semente_' + s.id;
})();

export { gemIcon, itemIconKey };
