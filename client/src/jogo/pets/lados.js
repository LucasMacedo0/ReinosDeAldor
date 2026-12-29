import '../combate/esquiva.js'; // ordem de carga
import { fmt, esc, pick, T, cheb, pl } from '../../core/util.js';
import { calcStats, STATS } from '../../regras/atributos.js';
import { saveAcct, CH } from '../../servicos/conta.js';
import { cloudSave } from '../../servicos/nuvem.js';
import { STAT_NAMES } from '../../dados/classes/base.js';
import { PVP_PETG } from '../../dados/balanceamento-pvp.js';
import { PETS, MATS } from '../../dados/itens.js';
import { PET, P, now, RUN, TX, MONS, MAP } from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { spr, ensureSprites } from '../../motor/carregador.js';
import { brilhoTex } from '../../motor/desenho/carimbos.js';
import { $set_drawSprite, drawSprite } from '../../motor/personagem/sprites.js';
import { rnd, efeet, shake, flash, part, beam, ecen } from '../../motor/efeitos/particulas.js';
import { boom, eShock, eColumn, eSigil, eFlames, eSpikes } from '../../motor/efeitos/pecas.js';
import { $set_killMon, killMon, $set_dmgMon, dmgMon, rollDmg } from '../combate/dano.js';
import { giveGem } from '../heroi/saque.js';
import { emLuta, within, fixo } from '../combate/habilidades.js';
import { petName, spawnPet } from './aliados.js';
import { PET_LADO, PET_NV, petNv } from './equipamento.js';
import { gq } from '../../motor/desenho/quadro.js';
import { banner, openWin, log, uiCloseAll, uiLoading, SCREEN } from '../../interface/base.js';
import { alertWin } from '../../interface/entrada/personagens.js';
/* =====================================================================
   PETS (v59) — habilidade própria de cada pet novo e a evolução do
   nível 1.000: lado Sombrio (ataque) ou Divino (proteção).
   Os números dos lados ficam em PET_LADO (petgear.js), que o servidor lê.
   No PvP balanceado o pet não conta nada; em chefes e no resto conta.
   ===================================================================== */
const LADO_CUSTO = { evolui: { gold: 25e6, cristal: 100, adamantita: 60 }, troca: { gold: 60e6, fichas: 1500 } };
const petAtivo = () => {
  const id = CH && CH.pets && CH.pets.active,
    o = id && CH.pets.owned[id];
  return o ? [PETS.find(p => p.id === id), o] : [null, null];
};
const PHAB = {};
const petVale = () => PET && P && !P.dead && !(CH._pvp === 1);
/* golpe do pet em % do ataque do dono. No PvP com poder real vale menos; no balanceado o pet não luta */
const petForca = () => (!PET || !CH ? 0 : !emLuta() ? PET.pct : petVale() ? Math.min(40, PET.pct) * PVP_PETG : 0);
const petBate = (m, k, o = {}) => {
  if (!m || m.hp <= 0) return;
  const r = rollDmg((petForca() / 100) * k, {});
  dmgMon(m, r.v, { col: o.col || '#cfe8ff', small: 1, ls: false, crit: r.crit });
};
/* o que acontece quando o pet acerta */
function petGolpe(m) {
  const [p, o] = petAtivo();
  if (!p || !petVale() || !m) return;
  const [x, y] = efeet(m),
    t = now;
  if (p.id === 'lobo' && t > (PHAB.lobo || 0)) {
    PHAB.lobo = t + 4500;
    eFlames(x, y, 46, 9, 'fogo', { life: 2600, h: 30 });
    for (let i = 1; i <= 5; i++)
      setTimeout(() => {
        if (petVale()) within(x, y, 1.6).forEach(q => petBate(q, 0.45, { col: '#ff9a4a' }));
      }, i * 500);
  }
  if (p.id === 'coruja')
    MONS.filter(q => q !== m && q.hp > 0 && !q.dummy && cheb(q, m) <= 4)
      .slice(0, 2)
      .forEach((q, i) => {
        const [a, b] = ecen(i ? (MONS[0] === m ? m : m) : m),
          [c, d] = ecen(q);
        beam(a, b, c, d, { col: '#8ae4ff', w: 3, life: 200, jag: 7 });
        setTimeout(() => petBate(q, 0.6, { col: '#aee6ff' }), 60);
      });
  if (p.id === 'nevasca' && t > (PHAB.nev || 0)) {
    PHAB.nev = t + 6000;
    m.slow = t + 2600;
    if (!fixo(m) && !m.pvp && !m.rd) m.preso = t + 1300;
    eSpikes(x, y, 30, 7, 'gelo', 'gelo', { life: 900 });
  }
}
/* habilidades que rodam com o tempo */
setInterval(() => {
  if (!petVale() || SCREEN !== 'game' || !STATS || (MAP && MAP.inside)) return;
  const [p, o] = petAtivo();
  if (!p) return;
  const t = now,
    luta = MONS.some(m => m.hp > 0 && !m.dummy && cheb(m, P) <= 9),
    [px, py] = efeet(P);
  if (p.id === 'tartaruga' && luta && P.hp < STATS.mhp * 0.4 && t > (PHAB.tar || 0)) {
    PHAB.tar = t + 25000;
    P.shield = Math.max(P.shield || 0, STATS.mhp * (emLuta() ? 0.08 : 0.16));
    P.shieldEnd = t + 7000;
    eSigil(px, py, 44, 'bolha', 'agua', { life: 1500, src: P });
    TX.push({ x: px, y: py - 60, t: 'Escudo da Maré', c: '#8ae4ff', t0: t });
    sfx('water', 0.6);
  }
  if (p.id === 'espirito' && P.hp < STATS.mhp && t > (PHAB.esp || 0)) {
    PHAB.esp = t + 2500;
    const v = STATS.mhp * (emLuta() ? 0.006 : 0.012);
    P.hp = Math.min(STATS.mhp, P.hp + v);
    TX.push({ x: px, y: py - 52, t: '+' + fmt(v), c: '#b9ec6a', t0: t, small: 1 });
    part({ x: px + rnd(-10, 10), y: py - 8, vy: -40, life: 900, s0: 4, col: '#a8e06a', shape: 'leaf' });
  }
  if (p.id === 'corvo' && luta && t > (PHAB.cor || 0)) {
    const L = Object.keys(P.cds).filter(k => P.cds[k] > t + 2500);
    if (L.length) {
      PHAB.cor = t + 14000;
      const k = pick(L);
      P.cds[k] = Math.max(t, P.cds[k] - 6000);
      TX.push({ x: px, y: py - 60, t: 'O tempo adiantou!', c: '#c8a8ff', t0: t });
      if (PET) eSigil(...efeet(PET), 30, 'lua', 'arcano', { life: 900 });
    }
  }
  if (!o.lado || o.lvl < PET_NV || !luta) return;
  if (o.lado === 'som' && t > (PHAB.som || 0)) {
    const m =
      P.tgt && P.tgt.hp > 0 && cheb(P, P.tgt) <= 8
        ? P.tgt
        : MONS.filter(q => q.hp > 0 && !q.dummy).sort((a, b) => cheb(P, a) - cheb(P, b))[0];
    if (!m) return;
    PHAB.som = t + 8000;
    const [x, y] = efeet(m);
    PET.atkT = t;
    eColumn(x, y, 70, 260, 'arcano', { life: 900 });
    boom(x, y - 14, 'arcano', 'garra', 'luz', 2.2);
    eFlames(x, y, 60, 12, 'arcano', { life: 1500, h: 40 });
    within(x, y, 2.4).forEach(q => petBate(q, 3, { col: '#d07aff' }));
    for (let i = 1; i <= 6; i++)
      setTimeout(() => {
        if (petVale()) within(x, y, 2.4).forEach(q => petBate(q, 0.3, { col: '#a85aff' }));
      }, i * 600);
    TX.push({ x, y: y - 70, t: 'Garra do Eclipse', c: '#d07aff', t0: t, big: 1 });
  }
  if (o.lado === 'div' && t > (PHAB.div || 0) && P.hp < STATS.mhp * 0.85) {
    PHAB.div = t + 12000;
    const v = STATS.mhp * (emLuta() ? 0.005 : 0.08);
    P.hp = Math.min(STATS.mhp, P.hp + v);
    P.shield = Math.max(P.shield || 0, v);
    P.shieldEnd = t + 5000;
    PET.atkT = t;
    eColumn(px, py, 64, 320, 'luz', { life: 1100 });
    eSigil(px, py, 50, 'sol', 'juramento', { life: 1500, src: P });
    TX.push({ x: px, y: py - 64, t: 'Bênção Celestial', c: '#ffe89a', t0: t, big: 1 });
  }
}, 400);
/* tigre: depois de um crítico seu, ele pula no alvo na hora */
{
  const d0 = dmgMon;
  $set_dmgMon(function (m, a, o = {}) {
    const v = d0(m, a, o);
    if (o.crit && !o.small && m && m.hp > 0 && PET && now > (PHAB.tig || 0)) {
      const [p] = petAtivo();
      if (p && p.id === 'tigre' && petVale() && cheb(PET, m) <= 8) {
        PHAB.tig = now + 2600;
        PET.atkT = now;
        const [x, y] = efeet(m),
          [a1, b1] = ecen(PET);
        beam(a1, b1, x, y - 12, { col: '#fff6c8', w: 4, life: 220 });
        setTimeout(() => {
          petBate(m, 1.4, { col: '#fff6c8' });
          boom(x, y - 14, 'lua', 'estrela', 'luz', 1.1);
        }, 90);
      }
    }
    return v;
  });
}
/* golem: gemas nos monstros derrotados (dungeon) */
{
  const k0 = killMon;
  $set_killMon(function (m) {
    const r = k0(m);
    if (RUN && m && !m.dummy) {
      const [p, o] = petAtivo();
      if (p && p.id === 'golem' && Math.random() < 0.004 + 0.006 * petNv(o)) {
        giveGem(1, true);
        const [x, y] = efeet(m);
        boom(x, y - 12, 'harmonia', 'gema', 'luz', 0.8);
      }
    }
    return r;
  });
}
/* fogo roxo ou luz em volta dos pets evoluídos (os seus e os dos outros) */
{
  const s0 = drawSprite;
  $set_drawSprite(function (c, e, x, y, a) {
    if (e.lado && !e.pv) {
      const X = x + 16,
        Y = y + T - 2,
        som = e.lado === 'som';
      if (gq().glow) {
        c.save();
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha = 0.34 + 0.1 * Math.sin(now / 240);
        c.drawImage(brilhoTex(...(som ? [170, 70, 255] : [255, 226, 140])), X - 58, Y - 88, 116, 104);
        c.restore();
      }
      if (Math.random() < 0.22)
        part(
          som
            ? {
                x: X + rnd(-20, 20),
                y: Y - rnd(0, 26),
                vy: rnd(-70, -30),
                vx: rnd(-6, 6),
                life: rnd(400, 800),
                s0: rnd(3, 6),
                col: pick(['#c05aff', '#7a2ad0', '#ff5ad0']),
              }
            : {
                x: X + rnd(-24, 24),
                y: Y - rnd(20, 66),
                vy: rnd(6, 20),
                vx: rnd(-6, 6),
                life: rnd(700, 1300),
                s0: rnd(2, 3.4),
                col: pick(['#fff6d0', '#ffe08a', '#ffffff']),
                shape: 'spark',
              },
        );
    }
    return s0(c, e, x, y, a);
  });
}
/* ---------- janela da evolução ---------- */
const ladoPode = c =>
  CH.gold >= c.gold &&
  (!c.fichas || (CH.fichas || 0) >= c.fichas) &&
  ['cristal', 'adamantita'].every(k => !c[k] || (CH.mats[k] || 0) >= c[k]);
const ladoTxt = c =>
  [
    `${fmt(c.gold)} ouro`,
    c.fichas && `${pl(fmt(c.fichas), 'ficha', 'fichas')}`,
    c.cristal && `${c.cristal} ${MATS.cristal.n}`,
    c.adamantita && `${c.adamantita} ${MATS.adamantita.n}`,
  ]
    .filter(Boolean)
    .join(' · ');
async function openLado(id) {
  const p = PETS.find(q => q.id === id),
    o = CH.pets.owned[id];
  if (!p || !o) return;
  uiLoading(true);
  try {
    await ensureSprites([p.spr, p.spr + '_som', p.spr + '_div']);
  } catch (e) {
    uiLoading(false);
    return alertWin('Não foi possível carregar as imagens. Tente de novo.');
  }
  uiLoading(false);
  const c = o.lado ? LADO_CUSTO.troca : LADO_CUSTO.evolui,
    ok = ladoPode(c),
    nv = o.lvl >= PET_NV;
  openWin(
    o.lado ? 'Trocar o lado do pet' : 'Evoluir PET',
    `<p>${o.lado ? `<b>${esc(petName(p, o))}</b> está no lado <b>${PET_LADO[o.lado].n}</b>. Você pode mudar pagando.` : `No nível 1.000, <b>${esc(p.n)}</b> escolhe um lado. Os dois têm a mesma força. Dá para trocar depois, pagando.`}</p><div class="lados">${[
      'som',
      'div',
    ]
      .map(k => {
        const L = PET_LADO[k];
        return `<div class="lado" style="--c:${L.c}"><h4>${L.n}</h4><canvas width="380" height="300" data-l="${k}"></canvas><ul>${Object.entries(
          L.b,
        )
          .map(([s, v]) => `<li>+${v}% ${STAT_NAMES[s]}</li>`)
          .join(
            '',
          )}</ul><p><b>${L.hab}</b><br><small>${L.txt}</small></p>${o.lado === k ? '<span class="up">Lado atual</span>' : `<button class="gbtn" data-e="${k}" ${ok && nv ? '' : 'disabled'}>${o.lado ? 'Trocar para ' + L.n : 'Evoluir para ' + L.n}</button>`}</div>`;
      })
      .join(
        '',
      )}</div><p class="mut">Custo: ${ladoTxt(c)}${nv ? '' : ` · falta chegar ao nível 1.000 (está no ${fmt(o.lvl)})`}</p>`,
    {
      wide: 1,
      after: b => {
        b.querySelectorAll('canvas[data-l]').forEach(cv2 => petPrev2(cv2, p, cv2.dataset.l));
        b.querySelectorAll('[data-e]').forEach(
          x =>
            (x.onclick = () => {
              const k = x.dataset.e;
              if (!ladoPode(c) || o.lvl < PET_NV || o.lado === k) return;
              const go = () => {
                CH.gold -= c.gold;
                if (c.fichas) CH.fichas -= c.fichas;
                for (const m of ['cristal', 'adamantita']) if (c[m]) CH.mats[m] -= c[m];
                o.lado = k;
                CH.pets.active = id;
                calcStats(CH);
                saveAcct();
                cloudSave(true);
                uiCloseAll();
                spawnPet();
                ladoFesta(k);
                log(`${petName(p, o)} despertou!`, 'loot', PET_LADO[k].c);
              };
              if (!o.lado) return go();
              openWin(
                'Trocar de lado?',
                `<p>Seu pet deixa de ser <b>${PET_LADO[o.lado].n}</b> e vira <b>${PET_LADO[k].n}</b> por ${ladoTxt(c)}.</p><div class="acts"><button class="gbtn" id="ldY">Trocar</button><button class="sbtn" data-x>Cancelar</button></div>`,
                { after: w => (w.querySelector('#ldY').onclick = go) },
              );
            }),
        );
      },
    },
  );
}
function ladoFesta(k) {
  if (!P || !PET) return;
  const pal = k === 'som' ? 'arcano' : 'juramento',
    [x, y] = efeet(PET);
  flash(PET_LADO[k].c, 0.55);
  shake(16);
  sfx('tadaa');
  if (k === 'som') sfx('evil', 0.7);
  eColumn(x, y, 130, 460, pal, { life: 2200 });
  for (let i = 0; i < 6; i++)
    setTimeout(() => {
      if (PET) {
        const [a, b] = efeet(PET);
        eShock(a, b, 60 + i * 34, pal, { w: 9 });
        boom(a + rnd(-50, 50), b - rnd(0, 70), pal, k === 'som' ? 'lua' : 'sol', 'luz', 1.6);
      }
    }, i * 230);
  banner(PET_LADO[k].n, k === 'som' ? 'as chamas roxas acordaram' : 'as asas de luz se abriram');
}
/* prévia animada de um lado */
function petPrev2(c, p, k) {
  const S = spr(p.spr + '_' + k),
    g = c.getContext('2d');
  const l = () => {
    if (!c.isConnected || !S.img) return;
    const m = S.m,
      fw = m.fw,
      z = 400 / fw,
      t = performance.now() / 1000,
      f = t % 8,
      dir = f < 3 ? 2 : f < 5.4 ? 3 : f < 6 ? 3 : 2,
      col =
        f >= 3 && f < 5.4
          ? 1 + (Math.floor(t * 10) % m.walk)
          : f >= 5.4 && f < 6
            ? Math.min(m.atk - 1, Math.floor((f - 5.4) * 9))
            : 0,
      row = f >= 5.4 && f < 6 ? 4 + dir : dir;
    g.clearRect(0, 0, 380, 300);
    const cor = k === 'som' ? '170,70,255' : '255,226,140',
      G = g.createRadialGradient(190, 170, 10, 190, 170, 150);
    G.addColorStop(0, `rgba(${cor},${0.42 + 0.1 * Math.sin(t * 3)})`);
    G.addColorStop(1, `rgba(${cor},0)`);
    g.fillStyle = G;
    g.fillRect(0, 0, 380, 300);
    g.imageSmoothingEnabled = false;
    g.drawImage(
      S.img,
      col * fw,
      row * fw,
      fw,
      fw,
      190 - (fw * z) / 2,
      286 - (fw - m.foot * 0.5) * z + (m.fly ? Math.sin(t * 3) * 6 : 0),
      fw * z,
      fw * z,
    );
    for (let i = 0; i < 14; i++) {
      const u = (t * 0.5 + i * 0.37) % 1,
        X = 190 + Math.sin(i * 2.4) * 110 + Math.sin(t * 2 + i) * 8,
        Y = k === 'som' ? 280 - u * 190 : 40 + u * 220;
      g.globalAlpha = 1 - u;
      g.fillStyle = k === 'som' ? ['#c05aff', '#ff5ad0'][i % 2] : ['#fff6d0', '#ffd45a'][i % 2];
      g.fillRect(X, Y, 5, 5);
    }
    g.globalAlpha = 1;
    requestAnimationFrame(l);
  };
  l();
}

export { petGolpe, petForca, openLado };
