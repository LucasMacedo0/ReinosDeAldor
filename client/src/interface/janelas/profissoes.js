import './pets.js'; // ordem de carga
import { RELOGIO } from '../../core/relogio.js';
import { petDrop } from '../../jogo/pets/equipamento.js';
import { esc, pl } from '../../core/util.js';
import { calcStats } from '../../regras/atributos.js';
import { statLine } from '../../regras/itens.js';
import { CH } from '../../servicos/conta.js';
import { track } from '../../regras/missoes.js';
import { profXp, RECIPES, matNome } from '../../dados/itens.js';
import { log, openWin, ic } from '../base.js';
import { tpEv } from '../../jogo/temporada/avisos.js';
/* ---------------- profissões ---------------- */
function openProf(kind) {
  const P2 = CH.prof,
    bar = (k, n, i) =>
      `<div class="mis"><div><b>${ic(i, 'inl')} ${n} · nível ${P2[k].l}</b><div class="pbar"><i style="width:${(100 * P2[k].x) / profXp(P2[k].l)}%"></i><span>${P2[k].x} / ${profXp(P2[k].l)}</span></div></div></div>`;
  const recs = cat =>
    RECIPES[cat]
      .map(r => {
        const ok = Object.entries(r.need).every(([m, n]) => (CH.mats[m] || 0) >= n) && P2[cat].l >= r.lvl;
        return `<div class="row"><div>${ic(r.i, 'inl')} ${r.n}<small>${Object.entries(r.need)
          .map(([m, n]) => `${n}× ${matNome(m, n)} (${CH.mats[m] || 0})`)
          .join(' · ')}${
          r.give.buff
            ? ' → ' +
              Object.entries(r.give.buff)
                .map(([k, v]) => statLine(k, v, 1))
                .join(', ') +
              ` por ${r.give.dur / 60000} min`
            : r.give.pet
              ? ' → 1 peça de equipamento de pet'
              : ` → ${pl(r.give.n, 'poção', 'poções')}`
        }${P2[cat].l < r.lvl ? ` · requer nível ${r.lvl}` : ''}</small></div>${kind === cat ? `<button data-cr="${cat}:${r.id}" ${ok ? '' : 'disabled'}>Criar</button>` : ''}</div>`;
      })
      .join('');
  const buffs = CH.buffs
    .filter(b => b.until > RELOGIO.agora())
    .map(
      b =>
        `<div class="row"><div>${esc(b.n)}<small>${Object.entries(b.b)
          .map(([k, v]) => statLine(k, v, 1))
          .join(
            ', ',
          )}</small></div><span class="mut">${Math.ceil((b.until - RELOGIO.agora()) / 60000)} min</span></div>`,
    )
    .join('');
  openWin(
    kind === 'alquimia' ? 'Alquimia com Lira' : kind === 'culinaria' ? 'Cozinha do Mestre Hiro' : 'Profissões',
    `${kind ? '' : bar('min', 'Mineração', 'mining') + bar('erva', 'Herbalismo', 'herbs-bundle') + bar('pesca', 'Pesca', 'fishing-pole')}${bar('alquimia', 'Alquimia', 'cauldron')}${bar('culinaria', 'Culinária', 'cooking-pot')}
  ${!kind ? '<p class="mut">Clique nas rochas da pedreira, nos canteiros da horta ou no lago para coletar. A coleta repete sozinha enquanto você fica parado.</p>' : ''}
  ${!kind || kind === 'alquimia' ? '<h4>Alquimia</h4>' + recs('alquimia') : ''}${!kind || kind === 'culinaria' ? '<h4>Culinária</h4>' + recs('culinaria') : ''}${!kind ? '<p class="mut">Para criar, fale com a Lira (alquimia) ou com o Mestre Hiro (culinária).</p>' : ''}${buffs ? '<h4>Efeitos ativos</h4>' + buffs : ''}`,
    {
      after: b => {
        b.querySelectorAll('[data-cr]').forEach(
          x =>
            (x.onclick = () => {
              const [cat, id] = x.dataset.cr.split(':'),
                r = RECIPES[cat].find(q => q.id === id);
              if (Object.entries(r.need).some(([m, n]) => !(CH.mats[m] >= n))) return openProf(kind);
              for (const [m, n] of Object.entries(r.need)) CH.mats[m] -= n;
              if (r.give.pot) CH[r.give.pot === 'h' ? 'ph' : 'pm'] += r.give.n;
              if (r.give.pet) petDrop(1, 0, 0, null, 1);
              if (r.give.buff) {
                CH.buffs = CH.buffs.filter(q => q.n !== r.n);
                CH.buffs.push({ n: r.n, b: r.give.buff, until: RELOGIO.agora() + r.give.dur });
              }
              const p = CH.prof[cat];
              p.x += 15;
              while (p.x >= profXp(p.l)) {
                p.x -= profXp(p.l);
                p.l++;
              }
              track('craft');
              tpEv(cat === 'alquimia' ? 'pocao' : 'prato');
              calcStats(CH);
              log(`Você criou: ${r.n}.`, 'y');
              openProf(kind);
            }),
        );
      },
    },
  );
}

export { openProf };
export function $set_openProf(v) {
  return (openProf = v);
}
