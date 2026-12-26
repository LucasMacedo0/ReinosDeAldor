import './dungeons.js'; // ordem de carga
import { cheb, esc } from '../../core/util.js';
import { P, $set_goal, MAP, NPCE } from '../../core/estado.js';
import { findPath } from '../../jogo/mundo/mapas.js';
import { findFree } from '../../jogo/combate/monstros.js';
import { walkToNpc } from '../../motor/controles.js';
import { uiCloseAll, log, openWin } from '../base.js';
import { miniMarks, miniCnv } from '../hud/hud.js';
import { saltaPara } from '../../jogo/mundo/castelos.js';
/* ---------------- mapa e menu ---------------- */
function openMap() {
  if (MAP.kind !== 'city') {
    openWin('Mapa da dungeon', '<canvas id="bm" width="620" height="420"></canvas>', {
      after: b => {
        const c = b.querySelector('#bm'),
          g = c.getContext('2d');
        const s = Math.min(620 / miniCnv.width, 420 / miniCnv.height);
        g.imageSmoothingEnabled = false;
        g.drawImage(miniCnv, 0, 0, miniCnv.width * s, miniCnv.height * s);
        g.fillStyle = '#fff';
        g.fillRect(P.x * 3 * s - 3, P.y * 3 * s - 3, 7, 7);
      },
    });
    return;
  }
  const mw = 800,
    mh = Math.round((800 * MAP.H) / MAP.W),
    VG = (!MAP.inside && MAP.def.viagens) || [];
  openWin(
    'Mapa de ' + esc(MAP.def.nome),
    `<div class="mapw"><canvas id="bm" width="${mw}" height="${mh}"></canvas><div class="mapn">${VG.length ? `<h4>Viagem rápida</h4><div class="mapv">${VG.map((v, i) => `<button data-vg="${i}">${esc(v.n)}</button>`).join('')}</div>` : ''}<h4>Ir até</h4><input id="mapQ" placeholder="Buscar NPC…">${NPCE.map((n, i) => (n.guarda ? '' : `<button data-gn="${i}"><b>${esc(n.n)}</b><small>${esc(n.role || '')}</small></button>`)).join('')}</div></div>` +
      '<p class="mut">Clique num lugar do mapa ou num NPC da lista para o herói ir andando até lá.</p>',
    {
      wide: 1,
      after: b => {
        const c = b.querySelector('#bm'),
          g = c.getContext('2d'),
          sx = c.width / MAP.W,
          sy = c.height / MAP.H;
        g.drawImage(MAP.mini, 0, 0, c.width, c.height);
        g.fillStyle = 'rgba(0,0,0,.25)';
        g.fillRect(0, 0, c.width, c.height);
        g.font = '700 13px Cinzel, serif';
        g.textAlign = 'center';
        (MAP.id === 'aurora' && !MAP.def.ox
          ? [
              ['Templo', 50, 11],
              ['Praça', 50, 33],
              ['Mercado', 74, 27],
              ['Pets', 87, 22],
              ['Dungeons', 90, 30],
              ['Forja', 28, 25],
              ['Alquimia', 28, 38],
              ['Lago', 19, 70],
              ['Pedreira', 84, 74],
              ['Taverna', 57, 58],
              ['Portal das Cidades', 8, 33],
            ]
          : MAP.zonas
              .filter(z => z.r[2] - z.r[0] < MAP.W - 2)
              .map(z => [z.n, (z.r[0] + z.r[2]) / 2, (z.r[1] + z.r[3]) / 2])
              .concat(MAP.portals.map(p => ['Portal', p.x, p.y - 2]))
        ).forEach(([t, x, y]) => {
          g.lineWidth = 3;
          g.strokeStyle = '#000';
          g.strokeText(t, x * sx, y * sy);
          g.fillStyle = '#f2d488';
          g.fillText(t, x * sx, y * sy);
        });
        g.fillStyle = '#f2d488';
        for (const n of NPCE) g.fillRect(n.x * sx - 2, n.y * sy - 2, 5, 5);
        miniMarks(g, (x, y) => [x * sx, y * sy], c.width, c.height);
        g.fillStyle = '#fff';
        g.beginPath();
        g.arc(P.x * sx, P.y * sy, 5, 0, 7);
        g.fill();
        b.querySelectorAll('[data-vg]').forEach(
          x =>
            (x.onclick = () => {
              const v = VG[+x.dataset.vg];
              if (VG.some(q => cheb(q, P) <= 6)) saltaPara(v);
              else {
                const p = VG.slice().sort((a, c) => cheb(a, P) - cheb(c, P))[0];
                uiCloseAll();
                $set_goal({ x: p.x, y: p.y });
                P.path = findPath(P.x, P.y, (x, y) => x === p.x && y === p.y, 48000);
                log(`Indo até a pedra de viagem mais perto (${p.n}). Lá você escolhe o destino.`, 'b');
              }
            }),
        );
        b.querySelectorAll('[data-gn]').forEach(x => (x.onclick = () => walkToNpc(NPCE[+x.dataset.gn])));
        b.querySelector('#mapQ').oninput = e => {
          const q = e.target.value.toLowerCase();
          b.querySelectorAll('[data-gn]').forEach(x => (x.hidden = q && !x.textContent.toLowerCase().includes(q)));
        };
        c.onclick = e => {
          const r = c.getBoundingClientRect(),
            tx = Math.floor(((e.clientX - r.left) / r.width) * MAP.W),
            ty = Math.floor(((e.clientY - r.top) / r.height) * MAP.H);
          const f = findFree(tx, ty);
          if (!f) return;
          uiCloseAll();
          $set_goal({ x: f[0], y: f[1] });
          P.path = findPath(P.x, P.y, (x, y) => x === f[0] && y === f[1], 48000);
        };
      },
    },
  );
}

export { openMap };
export function $set_openMap(v) {
  return (openMap = v);
}
