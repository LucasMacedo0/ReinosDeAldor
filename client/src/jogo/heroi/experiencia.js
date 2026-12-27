import '../combate/dano.js'; // ordem de carga
import { fmt, MAXLVL } from '../../core/util.js';
import { STATS, calcStats, xpFor } from '../../regras/atributos.js';
import { saveAcct, CH } from '../../servicos/conta.js';
import { now, P, TX } from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { ecen, FXP } from '../../motor/efeitos/particulas.js';
import { specSkills } from '../combate/habilidades.js';
import { storyEvent } from './historia.js';
import { log } from '../../interface/base.js';
import { uiSkills, uiTrava } from '../../interface/hud/hud.js';
import { sabeSk } from './mestres.js';
function gainXp(n) {
  CH.xp += n;
  let up = 0;
  while (CH.xp >= xpFor(CH.lvl) && CH.lvl < MAXLVL) {
    CH.xp -= xpFor(CH.lvl);
    CH.lvl++;
    up++;
  }
  if (up) {
    calcStats(CH);
    P.hp = STATS.mhp;
    P.mp = STATS.mmp;
    FXP.levelUp(P);
    TX.push({ x: ecen(P)[0], y: ecen(P)[1] - 60, t: 'NÍVEL ' + fmt(CH.lvl), c: '#f2d488', t0: now, big: 1 });
    log(`Você alcançou o nível ${fmt(CH.lvl)}!`, 'y');
    sfx('levelup');
    storyEvent('check');
    uiTrava();
    {
      const nv = specSkills().filter(s => s.lvl > CH.lvl - up && s.lvl <= CH.lvl);
      nv.forEach(s =>
        log(
          sabeSk(s)
            ? `Nova habilidade: ${s.n}!`
            : `Você já tem nível para aprender ${s.n}. Procure um mestre sombrio nas ruínas.`,
          'p',
        ),
      );
    }
    uiSkills();
    saveAcct();
  }
}

export { gainXp };
