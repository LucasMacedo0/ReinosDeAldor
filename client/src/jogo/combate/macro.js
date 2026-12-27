import '../heroi/movimento.js'; // ordem de carga
import { T, cheb, esc } from '../../core/util.js';
import { STATS } from '../../regras/atributos.js';
import { CH, saveAcct } from '../../servicos/conta.js';
import { CLASSES } from '../../dados/classes/base.js';
import { skIc } from '../../dados/icones/habilidades.js';
import { P, RUN, now, zoom, camY, camX, MAP, CITIZ, NPCE, MONS, $set_goal, ALLY } from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { spriteTop } from '../../motor/personagem/sprites.js';
import { pos, vendo, alcanca } from '../mundo/mapas.js';
import { $set_nextTarget, specSkills, castSkill, nearest, usePot, CURA_RAIO } from './habilidades.js';
import { held, toggleSeguir, toggleAtk } from '../heroi/movimento.js';
import { houseObjAt } from '../mundo/interiores.js';
import { cv } from '../../motor/desenho/quadro.js';
import { keyOf, keyLabel } from '../../motor/controles.js';
import { SCREEN, uiCloseAll, openWin, log } from '../../interface/base.js';
import { CE } from '../../adm/editores/cidade.js';
import { OL } from '../../rede/online.js';
import { qkDots } from '../../rede/social.js';
import { skOk } from '../heroi/mestres.js';
/* =====================================================================
   MACRO E ALVO
   · Macro: o jogador escolhe as habilidades e a ordem; ligado, o herói vai
     usando a primeira que estiver pronta, até desligar (tecla X ou botão).
   · Alvo: clique com folga em volta do monstro, Tab passa pelos inimigos
     do mais perto ao mais longe, V pega o mais perto, e o próximo alvo é
     escolhido sozinho quando o atual morre.
   ===================================================================== */
const MACRO = { on: false, t: 0, seen: [], ab: null };
/* regra de cada habilidade: quando usar, vida, mana, vida do alvo, quantos inimigos e se repete com o efeito ativo.
   Fica em CH.set.macro[especialização].cf[id]; o que não foi mudado usa a regra sugerida para o tipo da habilidade. */
const MC_CURA = ['heal', 'hot'],
  MC_DURA = ['buff', 'shield', 'hot'];
function regraPadrao(s, M) {
  const r = { q: 'luta', hp: '', hpv: 60, mp: 0, al: '', alv: 30, n: 1, rep: 0, ali: 0 };
  if (MC_CURA.includes(s.k)) {
    r.q = 'sempre';
    r.hp = 'menos';
    r.hpv = (M && M.heal) || 60;
    if (CH.cls === 'sacerdotisa') r.ali = r.hpv;
  }
  if (s.k === 'buff') {
    r.q = 'sempre';
    if (s.cost) {
      r.q = 'luta';
      r.hp = 'mais';
      r.hpv = 60;
    }
  }
  if (['aoe', 'zone'].includes(s.k) && (s.self || !s.at)) r.n = 1;
  return r;
}
function regraDe(s) {
  const M = macOf();
  return { ...regraPadrao(s, M), ...((M.cf || {})[s.id] || {}) };
}
function macSugerido() {
  const L = specSkills(),
    o = s => (s.k === 'buff' ? 0 : s.k === 'shield' ? 1 : MC_CURA.includes(s.k) ? 2 : 3);
  return L.slice()
    .sort((a, b) => o(a) - o(b) || b.lvl - a.lvl)
    .map(s => s.id);
}
function macOf() {
  CH.set.macro = CH.set.macro || {};
  return CH.set.macro[CH.spec] || (CH.set.macro[CH.spec] = { sk: macSugerido(), atk: 1, heal: 60, pot: 40, cf: {} });
}
function toggleMacro(v) {
  if (!CH) return;
  const on = v === undefined ? !MACRO.on : v;
  if (on && !macOf().sk.length) {
    openMacro();
    return;
  }
  MACRO.on = on;
  log(on ? `Macro ligado. Aperte ${keyLabel(keyOf('macro'))} para desligar.` : 'Macro desligado.', on ? 'b' : 'w');
  sfx('click');
  qkDots();
}
const macFoe = m => m.hp > 0 && (!m.dummy || P.tgt === m);
/* algum aliado perto com pouca vida? (computador, grupo na raide) */
function aliadoFraco(pc) {
  for (const q of ALLY)
    if ((q.pm || q.ah) && q.hp > 0 && q.hp < (q.mhp * pc) / 100 && cheb(P, q) <= CURA_RAIO) return true;
  if (typeof OL !== 'undefined')
    for (const e of OL.rp.values())
      if (e.mhp && !e.bt && !e.deadT && !e.morto && e.hp > 0 && e.hp < (e.mhp * pc) / 100 && cheb(P, e) <= CURA_RAIO)
        return true;
  return false;
}
/* a regra desta habilidade permite usar agora? */
function regraOk(s, r, t, foes) {
  const S = STATS,
    hp = (100 * P.hp) / S.mhp,
    mp = (100 * P.mp) / S.mmp;
  if (r.q === 'luta' && !foes.length) return false;
  if (r.q === 'chefe' && !foes.some(m => m.boss || m.wb || m.rd || m.pvp || m.bt)) return false;
  if (r.mp && mp < r.mp) return false;
  if (r.hp === 'menos' && hp >= r.hpv && !(r.ali && aliadoFraco(r.ali))) return false;
  if (r.hp === 'mais' && hp < r.hpv) return false;
  if (r.al && !(t && (r.al === 'menos' ? t.hp < (t.mhp * r.alv) / 100 : t.hp >= (t.mhp * r.alv) / 100))) return false;
  if (r.n > 1) {
    const c = ['aoeT', 'colhe', 'julg'].includes(s.k) || (s.k === 'zone' && !s.self) || s.at ? t : P;
    if (!c || foes.filter(m => cheb(c, m) <= Math.ceil(s.rad || 3)).length < r.n) return false;
  }
  if (MC_DURA.includes(s.k) && !r.rep) {
    if (
      s.k === 'shield' ? P.shield > 0 && P.shieldEnd > now + 300 : P.tb.some(b => b.id === s.id && b.until > now + 300)
    )
      return false;
  }
  return true;
}
function macroTick() {
  if (!MACRO.on || !P || P.dead || !MAP || now - MACRO.t < 180 || (typeof CE !== 'undefined' && CE.on)) return;
  MACRO.t = now;
  const M = macOf(),
    S = STATS,
    sk = specSkills(),
    idle = RUN && RUN.mode === 'idle';
  if (M.pot && P.hp < (S.mhp * M.pot) / 100) usePot('h', 1);
  let t = P.tgt && P.tgt.hp > 0 ? P.tgt : null;
  if (t && t.dummy && M.atk && MONS.some(m => !m.dummy && m.hp > 0 && alcanca(P, m, 9))) t = null;
  if (!t && M.atk && !idle) {
    t = nearest(P, 9, 1, m => !m.dummy)[0] || nearest(P, 9, 1, macFoe)[0] || null;
    if (t && !held.length && !P.path) {
      P.tgt = t;
      P.follow = true;
    }
  }
  const foes = MONS.filter(m => macFoe(m) && cheb(P, m) <= 9 && vendo(P, m));
  if (P.moving && S.C.range > 1 && held.length) return;
  for (const id of M.sk) {
    const s = sk.find(q => q.id === id);
    if (!s || !skOk(s) || (P.cds[s.id] || 0) > now) continue;
    if (regraOk(s, regraDe(s), t, foes) && castSkill(s, 1)) return;
  }
}
/* resumo da regra em uma frase */
function regraTxt(s, r) {
  const L = [
    r.q === 'sempre'
      ? MC_DURA.includes(s.k) && !r.rep
        ? 'mantém sempre ativa'
        : 'sempre que estiver pronta'
      : r.q === 'chefe'
        ? 'só contra chefes'
        : 'durante a luta',
  ];
  if (r.hp)
    L.push(
      `sua vida ${r.hp === 'menos' ? 'abaixo' : 'acima'} de ${r.hpv}%${r.hp === 'menos' && r.ali && CH.cls === 'sacerdotisa' ? ` ou aliado abaixo de ${r.ali}%` : ''}`,
    );
  if (r.mp) L.push(`${STATS.C.res.toLowerCase()} acima de ${r.mp}%`);
  if (r.al) L.push(`alvo ${r.al === 'menos' ? 'abaixo' : 'acima'} de ${r.alv}%`);
  if (r.n > 1) L.push(`${r.n} ou mais inimigos juntos`);
  return L.join(' · ');
}
function openMacro(abre) {
  if (!CH) return;
  if (abre !== undefined) MACRO.ab = abre;
  const M = macOf(),
    L = specSkills().filter(skOk),
    sel = M.sk.map(id => L.find(s => s.id === id)).filter(Boolean),
    rest = L.filter(s => !M.sk.includes(s.id)),
    col = (CLASSES[CH.cls].specs.find(x => x.id === CH.spec) || {}).c;
  if (MACRO.ab && !M.sk.includes(MACRO.ab)) MACRO.ab = null;
  const pc = (v, k, L2) =>
      `<select data-k="${k}">${L2.map(q => `<option value="${q}" ${+v === q ? 'selected' : ''}>${q}%</option>`).join('')}</select>`,
    P5 = Array.from({ length: 19 }, (_, i) => 95 - i * 5),
    op = (v, k, L2) =>
      `<select data-k="${k}">${L2.map(([a, n]) => `<option value="${a}" ${String(v) === String(a) ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  const painel = s => {
    const r = regraDe(s),
      dur = MC_DURA.includes(s.k);
    return `<div class="mcr" data-r="${s.id}">
    <label><span>Usar</span>${op(r.q, 'q', [
      ['luta', 'durante a luta'],
      ['sempre', 'sempre que estiver pronta, mesmo fora da luta'],
      ['chefe', 'só contra chefes'],
    ])}</label>
    <label><span>Minha vida</span><span class="du">${op(r.hp, 'hp', [
      ['', 'não importa'],
      ['menos', 'abaixo de'],
      ['mais', 'acima de'],
    ])}${r.hp ? pc(r.hpv, 'hpv', P5) : ''}</span></label>
    ${r.hp === 'menos' && CH.cls === 'sacerdotisa' && (MC_CURA.includes(s.k) || s.heal || s.healPct) ? `<label><span>Ou aliado perto com vida abaixo de</span>${op(r.ali, 'ali', [[0, 'não olhar aliados'], ...P5.map(q => [q, q + '%'])])}</label>` : ''}
    <label><span>${esc(STATS.C.res)} acima de</span>${op(r.mp, 'mp', [[0, 'não importa'], ...[10, 20, 30, 40, 50, 60, 70, 80].map(q => [q, q + '%'])])}</label>
    <label><span>Vida do alvo</span><span class="du">${op(r.al, 'al', [
      ['', 'não importa'],
      ['menos', 'abaixo de'],
      ['mais', 'acima de'],
    ])}${r.al ? pc(r.alv, 'alv', P5) : ''}</span></label>
    <label><span>Inimigos juntos</span>${op(r.n, 'n', [[1, 'qualquer quantidade'], ...[2, 3, 4, 5, 6, 8].map(q => [q, `${q} ou mais`])])}</label>
    ${
      dur
        ? `<label><span>Se o efeito ainda estiver ativo</span>${op(r.rep, 'rep', [
            [0, 'esperar acabar'],
            [1, 'usar de novo assim que carregar'],
          ])}</label>`
        : ''
    }
    <div class="acts"><button class="sbtn" data-rz="${s.id}">Voltar ao sugerido</button></div></div>`;
  };
  const it = (s, i) =>
    `<div class="mci${MACRO.ab === s.id ? ' ab' : ''}"><span class="ski" style="color:${col}">${skIc(s)}</span><b>${i != null ? i + 1 + '. ' : ''}${esc(s.n)}${i != null ? `<small>${regraTxt(s, regraDe(s))}</small>` : `<small>${esc(s.desc || '')}</small>`}</b>${i != null ? `<button class="${MACRO.ab === s.id ? 'gbtn' : 'sbtn'}" data-mg="${s.id}" aria-expanded="${MACRO.ab === s.id}">Regras</button><button class="sbtn" data-mu="${s.id}" ${i ? '' : 'disabled'} aria-label="Subir">▲</button><button class="sbtn" data-md="${s.id}" ${i < sel.length - 1 ? '' : 'disabled'} aria-label="Descer">▼</button><button class="sbtn" data-mr="${s.id}" aria-label="Tirar">✕</button>` : `<button class="gbtn" data-ma="${s.id}">Usar</button>`}</div>${i != null && MACRO.ab === s.id ? painel(s) : ''}`;
  const rol = (document.querySelector('#win') || {}).scrollTop,
    el = () => document.querySelector('.win'),
    y0 = el() ? el().scrollTop : 0;
  openWin(
    'Macro de habilidades',
    `<p class="mut">Ligado, o herói olha esta lista de cima para baixo e usa a primeira habilidade que estiver pronta e cumprir a regra dela. Clique em <b>Regras</b> para escolher quando cada uma entra. ${document.body.classList.contains('cel') ? 'O botão da ampulheta' : `Tecla <b>${keyLabel(keyOf('macro'))}</b>`} liga e desliga.</p>
    <div class="acts"><button class="gbtn big" id="mcT">${MACRO.on ? '■ Desligar macro' : '▶ Ligar macro'}</button><button class="sbtn" id="mcS">Montar para mim</button></div>
    <label class="row"><div>Seguir o alvo<small>Ligado, o herói anda atrás do inimigo até alcançar. Desligado, ele fica onde você parar: bom para quem ataca de longe. Tecla ${keyLabel(keyOf('seguir'))}</small></div><input type="checkbox" id="mcF" ${CH.set.seguir !== false ? 'checked' : ''}></label>
    <h4>Usar nesta ordem</h4><div class="mcl">${sel.map(it).join('') || '<p class="mut">Escolha habilidades abaixo ou clique em Montar para mim.</p>'}</div>${rest.length ? `<h4>Fora do macro</h4><div class="mcl">${rest.map(s => it(s)).join('')}</div>` : ''}
    <h4>Opções</h4><label class="row"><div>Procurar alvo sozinho<small>Escolhe o inimigo mais perto</small></div><input type="checkbox" id="mcA" ${M.atk ? 'checked' : ''}></label>
    <label class="row"><div>Ataque básico automático<small>Desligado, só as habilidades atacam. Tecla ${keyLabel(keyOf('atk'))}</small></div><input type="checkbox" id="mcB" ${CH.set.autoAtk !== false ? 'checked' : ''}></label>
    <label class="row"><div>Beber poção de vida abaixo de</div><select id="mcP">${[0, 80, 70, 60, 50, 40, 30, 20].map(v => `<option value="${v}" ${M.pot === v ? 'selected' : ''}>${v ? v + '%' : 'não usar'}</option>`).join('')}</select></label>`,
    {
      wide: 1,
      after: b => {
        if (el()) el().scrollTop = y0;
        const on = (q, f) =>
            b.querySelectorAll(q).forEach(
              x =>
                (x.onclick = () => {
                  f(x);
                  saveAcct();
                  openMacro();
                }),
            ),
          mv = (id, d) => {
            const i = M.sk.indexOf(id),
              j = i + d;
            if (j >= 0 && j < M.sk.length) [M.sk[i], M.sk[j]] = [M.sk[j], M.sk[i]];
          };
        const fora = M.sk.filter(id => !L.some(s => s.id === id));
        M.sk = sel.map(s => s.id).concat(fora);
        on('[data-ma]', x => M.sk.splice(sel.length, 0, x.dataset.ma));
        on('[data-mr]', x => (M.sk = M.sk.filter(i => i !== x.dataset.mr)));
        on('[data-mu]', x => mv(x.dataset.mu, -1));
        on('[data-md]', x => mv(x.dataset.md, 1));
        on('[data-mg]', x => (MACRO.ab = MACRO.ab === x.dataset.mg ? null : x.dataset.mg));
        on('[data-rz]', x => {
          if (M.cf) delete M.cf[x.dataset.rz];
        });
        b.querySelectorAll('.mcr [data-k]').forEach(
          x =>
            (x.onchange = () => {
              const id = x.closest('.mcr').dataset.r,
                k = x.dataset.k;
              M.cf = M.cf || {};
              (M.cf[id] = M.cf[id] || {})[k] = ['q', 'hp', 'al'].includes(k) ? x.value : +x.value;
              saveAcct();
              openMacro();
            }),
        );
        b.querySelector('#mcS').onclick = () => {
          M.sk = macSugerido();
          M.cf = {};
          MACRO.ab = null;
          saveAcct();
          sfx('click');
          openMacro();
        };
        b.querySelector('#mcT').onclick = () => {
          toggleMacro();
          if (MACRO.on) uiCloseAll();
          else openMacro();
        };
        b.querySelector('#mcA').onchange = e => {
          M.atk = e.target.checked ? 1 : 0;
          saveAcct();
        };
        b.querySelector('#mcB').onchange = () => toggleAtk();
        b.querySelector('#mcF').onchange = () => toggleSeguir();
        b.querySelector('#mcP').onchange = e => {
          M.pot = +e.target.value;
          saveAcct();
        };
      },
    },
  );
}
/* ---------- alvo ---------- */
const foesNear = (d = 10) =>
  MONS.filter(m => m.hp > 0 && cheb(P, m) <= d).sort(
    (a, b) =>
      (a.dummy ? 50 : 0) - (b.dummy ? 50 : 0) + Math.hypot(P.x - a.x, P.y - a.y) - Math.hypot(P.x - b.x, P.y - b.y),
  );
/* alvo marcado pelo líder do grupo (caveira): n = número do monstro na dungeon do grupo */
const MARCA = { n: 0, poe: null };
function setTarget(m) {
  if (!m) return;
  P.tgt = m;
  P.follow = true;
  P.path = null;
  $set_goal(null);
  P.talk = null;
  m.selT = now;
}
$set_nextTarget(function (back) {
  if (!P) return;
  const L = foesNear();
  if (!L.length) return;
  MACRO.seen = MACRO.seen.filter(m => L.includes(m));
  if (back === 1) {
    MACRO.seen.pop();
    const p = MACRO.seen[MACRO.seen.length - 1];
    if (p) return setTarget(p);
  }
  let n = L.find(m => m !== P.tgt && !MACRO.seen.includes(m));
  if (!n) {
    MACRO.seen = P.tgt ? [P.tgt] : [];
    n = L.find(m => m !== P.tgt) || L[0];
  }
  MACRO.seen.push(n);
  setTarget(n);
});
function nearTarget() {
  const m = foesNear()[0];
  if (m) {
    MACRO.seen = [m];
    setTarget(m);
  }
}
/* o monstro embaixo do ponteiro, com folga (escolhe o mais perto do clique) */
function monAt(wx, wy, slack = 8) {
  let best = null,
    bd = 1e9;
  for (const m of MONS) {
    if (m.hp <= 0) continue;
    const [x, y] = pos(m),
      s = m.scale || 1,
      h = Math.max(34, Math.min(90, spriteTop(m))),
      dx = Math.max(0, Math.abs(wx - x - 16) - 15 * s),
      dy = wy > y + T ? wy - y - T : wy < y + T - h ? y + T - h - wy : 0,
      d = Math.hypot(dx, dy);
    if (d <= slack && d + Math.abs(wx - x - 16) * 0.02 < bd) {
      best = m;
      bd = d + Math.abs(wx - x - 16) * 0.02;
    }
  }
  return best;
}
const HOV = { m: null };
/* pessoas, portas e coletas: o mesmo cursor, aceso */
function curClicavel(wx, wy) {
  const x = Math.floor(wx / T),
    y = Math.floor(wy / T),
    p = (e, h = 1) => Math.abs(e.x - x) < 1 && y <= e.y && y >= e.y - h;
  if (MAP.kind !== 'city') return false;
  for (const e of NPCE) if (p(e)) return true;
  for (const e of CITIZ) if ((e.animal || e.bicho) && p(e, 0)) return true;
  for (const e of OL.rp.values()) if (p(e)) return true;
  if (MAP.nodes) for (const n of MAP.nodes) if (p(n, 0)) return true;
  return !MAP.inside && !!houseObjAt(wx, wy);
}
document.getElementById('cv').addEventListener('pointermove', e => {
  if (!P || !MAP || SCREEN !== 'game' || (typeof CE !== 'undefined' && CE.on)) {
    HOV.m = null;
    return;
  }
  const r = cv.getBoundingClientRect(),
    wx = camX + (e.clientX - r.left) / zoom,
    wy = camY + (e.clientY - r.top) / zoom;
  HOV.m = monAt(wx, wy, 6);
  const c = HOV.m ? 'var(--cur-alvo)' : curClicavel(wx, wy) ? 'var(--cur-luz)' : '';
  if (cv._cur !== c) {
    cv._cur = c;
    cv.style.cursor = c;
  }
});
/* marca do alvo: quatro cantos que giram e uma seta */
function drawTarget(c, m, hover) {
  const [x, y] = pos(m),
    s = m.scale || 1,
    cx = x + 16,
    cy = y + 28,
    r = 17 * s,
    k = hover ? 0.55 : 1,
    pop = m.selT ? Math.max(0, 1 - (now - m.selT) / 220) * 10 : 0;
  c.save();
  c.globalAlpha = k;
  c.translate(cx, cy);
  c.scale(1, 0.45);
  c.rotate(hover ? 0 : now / 1400);
  c.lineWidth = 3;
  for (const [w, col] of [
    [5, 'rgba(0,0,0,.65)'],
    [2.6, hover ? '#ffe08a' : m.wb || m.boss ? '#ff6ae0' : '#ff5a4a'],
  ]) {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.3;
      c.moveTo(Math.cos(a) * (r + pop), Math.sin(a) * (r + pop));
      c.arc(0, 0, r + pop, a, a + 0.97);
    }
    c.stroke(); // os quatro arcos de uma vez
  }
  c.restore();
}
/* fim do alvo atual: pega sozinho quem está mais perto */
function autoTarget() {
  if (!P || P.dead || !CH || CH.set.autoTgt === false || (RUN && RUN.mode === 'idle')) return;
  if (P.lastTgt && P.lastTgt.hp <= 0 && !P.tgt) {
    const m = foesNear(STATS.C.range > 1 ? 7 : 4).find(q => !q.dummy);
    P.lastTgt = null;
    if (m && !held.length && !(P.path && P.path.length)) setTarget(m);
  }
  if (P.tgt) P.lastTgt = P.tgt;
}

export {
  MARCA,
  MACRO,
  drawTarget,
  HOV,
  autoTarget,
  macroTick,
  setTarget,
  monAt,
  toggleMacro,
  nearTarget,
  openMacro,
  macOf,
  regraDe,
  regraTxt,
};
