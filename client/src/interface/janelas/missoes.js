import './habilidades.js'; // ordem de carga
import { fmt, esc } from '../../core/util.js';
import { genItem } from '../../regras/itens.js';
import { CH } from '../../servicos/conta.js';
import { missionReward, rollMissions } from '../../regras/missoes.js';
import { RARITIES, LOGIN_REWARDS } from '../../dados/itens.js';
import { rarAte } from '../../dados/dungeons/niveis.js';
import { giveGem } from '../../jogo/heroi/saque.js';
import { log, openWin } from '../base.js';
/* ---------------- missões ---------------- */
function openMissions() {
  rollMissions(CH);
  const L = CH.login,
    rw = LOGIN_REWARDS;
  const row = (m, w) => {
    const r = missionReward(CH, w),
      done = m.prog >= m.goal;
    return `<div class="mis"><div><b>${esc(m.label.replace(/\d{4,}/, v => fmt(+v)))}</b><div class="pbar"><i style="width:${(100 * m.prog) / m.goal}%"></i><span>${fmt(m.prog)} / ${fmt(m.goal)}</span></div><small>Recompensa: ${fmt(r.gold)} ouro, ${r.gem} gema${r.gem > 1 ? 's' : ''}${r.item ? ', item Épico' : ''}</small></div><button class="gbtn" data-cl="${w ? 'w' : 'd'}:${m.id}" ${done && !m.claimed ? '' : 'disabled'}>${m.claimed ? 'Recebida' : 'Receber'}</button></div>`;
  };
  openWin(
    'Missões',
    `<h4>Recompensa de login · dia ${L.streak} de 7</h4><div class="cal">${rw.map((r, i) => `<div class="${i + 1 < L.streak ? 'done' : i + 1 === L.streak ? 'now' : ''}"><b>Dia ${i + 1}</b><span>${r.n}</span></div>`).join('')}</div><div class="acts"><button class="gbtn" id="lgC" ${L.claimed ? 'disabled' : ''}>${L.claimed ? 'Recebida hoje' : 'Receber recompensa de hoje'}</button></div>
  <h4>Diárias <span class="mut">renovam à meia-noite</span></h4>${CH.daily.list.map(m => row(m, 0)).join('')}<h4>Semanais</h4>${CH.weekly.list.map(m => row(m, 1)).join('')}`,
    {
      after: b => {
        b.querySelector('#lgC').onclick = () => {
          const r = rw[L.streak - 1];
          if (r.gold) {
            const g = (300 + CH.lvl * 50) * r.gold;
            CH.gold += g;
          }
          if (r.pot) CH[r.pot === 'h' ? 'ph' : 'pm'] += r.q;
          if (r.gem) giveGem(2);
          if (r.item) {
            const it = genItem(Math.max(1, CH.lvl), CH.cls, { r: rarAte(r.item, CH.lvl) });
            CH.inv.push(it);
            log('Você recebeu: ' + it.name, 'loot', RARITIES[it.r].c);
          }
          L.claimed = true;
          log('Recompensa de login: ' + r.n + '!', 'y');
          openMissions();
        };
        b.querySelectorAll('[data-cl]').forEach(
          x =>
            (x.onclick = () => {
              const [t, id] = x.dataset.cl.split(':');
              const m = (t === 'w' ? CH.weekly : CH.daily).list.find(q => q.id === id);
              const r = missionReward(CH, t === 'w');
              m.claimed = true;
              CH.gold += r.gold;
              for (let i = 0; i < r.gem; i++) giveGem(t === 'w' ? 2 : 1);
              if (r.item) CH.inv.push(genItem(CH.lvl, CH.cls, { r: 3 }));
              log('Missão concluída!', 'y');
              openMissions();
            }),
        );
      },
    },
  );
}

export { openMissions };
export function $set_openMissions(v) {
  return (openMissions = v);
}
