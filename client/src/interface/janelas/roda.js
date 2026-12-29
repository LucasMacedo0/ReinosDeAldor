import './forja.js'; // ordem de carga
import { RELOGIO } from '../../core/relogio.js';
import { esc, fmt, pl, pls } from '../../core/util.js';
import { calcStats, lento, LENTO, wheelPoints, STATS } from '../../regras/atributos.js';
import { CH, saveAcct } from '../../servicos/conta.js';
import { STAT_NAMES, RING_REQ, WHEEL_CORE, wheelFor, CLASSES } from '../../dados/classes/base.js';
import { SPEC_SKILLS } from '../../dados/classes/habilidades.js';
import { focoHtml, focoSelo } from '../../dados/classes/focos.js';
import { skIc } from '../../dados/icones/habilidades.js';
import { P, RUN } from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { ARN } from '../../jogo/combate/arena.js';
import { openWin, pixSvg, log } from '../base.js';
import { alertWin } from '../entrada/personagens.js';
import { uiSkills } from '../hud/hud.js';
import { isAdm } from '../../adm/base.js';
import { OL } from '../../rede/online.js';
import { PT } from '../../rede/partidas.js';
/* ---------------- roda de habilidades ---------------- */
/* trocar de especialização: primeiro uma prévia, depois um botão e uma confirmação. 30 minutos entre uma troca e outra (ADM troca à vontade) */
const SPEC_ESPERA = 30 * 60e3;
let wheelPrev = null;
const specFalta = () => (isAdm() ? 0 : Math.max(0, (CH.specT || 0) + SPEC_ESPERA - RELOGIO.agora()));
const specOcupado = () => (typeof PT !== 'undefined' && PT) || (typeof ARN !== 'undefined' && ARN) || OL.pvp || RUN;
function specTroca(id) {
  const C = CLASSES[CH.cls],
    S = C.specs.find(s => s.id === id);
  if (!S || id === CH.spec || specFalta() || specOcupado()) return;
  CH.wheelBy = CH.wheelBy || {};
  CH.wheelBy[CH.spec] = CH.wheel;
  CH.spec = id;
  CH.wheel = { ...(CH.wheelBy[id] || {}) };
  if (Object.values(CH.wheel).reduce((a, b) => a + b, 0) > wheelPoints(CH.lvl)) CH.wheel = {};
  CH.specT = RELOGIO.agora();
  wheelPrev = null;
  wheelSel = 'core';
  calcStats(CH);
  if (P) {
    P.hp = Math.min(P.hp, STATS.mhp);
    P.mp = Math.min(P.mp, STATS.mmp);
  }
  uiSkills();
  saveAcct();
  sfx('tadaa', 0.6);
  log(`Especialização: ${S.n}.`, 'b');
  openWheel();
}
function specConfirma(id) {
  const C = CLASSES[CH.cls],
    S = C.specs.find(s => s.id === id),
    A0 = C.specs.find(s => s.id === CH.spec);
  openWin(
    'Mudar de especialização',
    `<p>Mudar de <b style="color:${A0.c}">${A0.n}</b> para <b style="color:${S.c}">${S.n}</b>?</p>${focoHtml(S.id)}<ul class="mut" style="margin:0;padding-left:18px;display:grid;gap:4px"><li>As suas habilidades passam a ser as de ${S.n}.</li><li>Os pontos da roda de ${A0.n} ficam guardados e voltam quando você voltar para ela.</li><li>${isAdm() ? 'Você é ADM: pode trocar de novo quando quiser.' : 'Depois de mudar, só dá para trocar de novo em <b>30 minutos</b>.'}</li></ul><div class="acts"><button class="gbtn" id="scS">Sim, mudar para ${S.n}</button><button class="sbtn" id="scN">Cancelar</button></div>`,
    {
      after: b => {
        b.querySelector('#scS').onclick = () => specTroca(id);
        b.querySelector('#scN').onclick = () => openWheel();
      },
    },
  );
}
function spentPts() {
  return Object.values(CH.wheel).reduce((a, b) => a + b, 0);
}
let wheelSel = 'core',
  wheelFx = null;
/* tirar todos os pontos da roda custa ouro e sobe com o nível (perto de 300 monstros do seu nível) */
const rodaPreco = () => Math.round(((4 + CH.lvl * 1.1) * 300) / 100) * 100;
function rodaZera() {
  const p = rodaPreco();
  if (!spentPts()) return alertWin('Você ainda não colocou pontos na roda.');
  if (CH.gold < p) return alertWin(`Faltam ${fmt(p - CH.gold)} de ouro para redistribuir os pontos.`);
  openWin(
    'Redistribuir pontos',
    `<p>Todos os <b>${fmt(spentPts())}</b> ${pls(fmt(spentPts()), 'ponto', 'pontos')} voltam para você escolher de novo.</p><p>Preço: <b class="gold">${fmt(p)} ouro</b> · você tem ${fmt(CH.gold)}.</p><div class="acts"><button class="gbtn" id="rzS">Redistribuir</button><button class="sbtn" id="rzN">Voltar</button></div>`,
    {
      after: b => {
        b.querySelector('#rzN').onclick = () => openWheel();
        b.querySelector('#rzS').onclick = () => {
          if (CH.gold < p) return;
          CH.gold -= p;
          CH.wheel = {};
          calcStats(CH);
          wheelFx = null;
          saveAcct();
          sfx('coins');
          openWheel();
        };
      },
    },
  );
}
/* divide os pontos livres por igual entre os nódulos (sem ouro, experiência e sorte, que são escolha de cada um) */
function rodaIgual(ch) {
  const ns = wheelFor(ch.spec).filter(n => !LENTO[n.stat]),
    usado = () => Object.values(ch.wheel).reduce((a, b) => a + b, 0);
  let left = wheelPoints(ch.lvl) - usado();
  /* com poucos pontos, primeiro abre os anéis de fora. Ponto em anel fechado voltava para o centro ao salvar */
  const todos = wheelFor(ch.spec);
  let fora = 4;
  for (const r of [2, 3]) {
    const tem = todos.filter(n => n.ring < r).reduce((a, n) => a + (ch.wheel[n.id] || 0), 0);
    let falta = RING_REQ[r] - tem;
    if (falta > left) {
      fora = r;
      break;
    }
    while (falta > 0) {
      const L = ns.filter(n => n.ring < r && (ch.wheel[n.id] || 0) < n.max);
      if (!L.length) break;
      const n = L.reduce((a, b) => ((ch.wheel[b.id] || 0) < (ch.wheel[a.id] || 0) ? b : a));
      ch.wheel[n.id] = (ch.wheel[n.id] || 0) + 1;
      falta--;
      left--;
    }
  }
  for (let q = 0; q < 8 && left > 0; q++) {
    const L = ns.filter(n => n.ring < fora && (ch.wheel[n.id] || 0) < n.max);
    if (!L.length) break;
    const k = Math.max(1, Math.floor(left / L.length));
    for (const n of L) {
      const v = Math.min(k, left, n.max - (ch.wheel[n.id] || 0));
      if (v > 0) {
        ch.wheel[n.id] = (ch.wheel[n.id] || 0) + v;
        left -= v;
      }
    }
  }
  if (left > 0) ch.wheel.core = (ch.wheel.core || 0) + left;
}
const wNota = {
  crit: 'O crítico vai até 85%. O que passar vira dano crítico.',
  aspd: 'A velocidade de ataque vai até +200%. O que passar vira dano.',
  cdr: 'A recarga cai até 50%. O que passar vira dano das habilidades.',
  mspd: 'O movimento vai até +120%. O que passar vira vida.',
  ls: 'O roubo de vida vai até 40%. O que passar vira vida.',
  refl: 'A reflexão vai até 150%. O que passar vira defesa.',
  gold: 'Depois dos primeiros pontos, o ouro sobe mais devagar.',
  xp: 'Depois dos primeiros pontos, a experiência sobe mais devagar.',
  mf: 'Depois dos primeiros pontos, a sorte sobe mais devagar.',
};
/* nomes curtos para caber embaixo de cada nódulo */
const WNM = {
  hp: 'Vida',
  atk: 'Ataque',
  def: 'Defesa',
  crit: 'Crítico',
  critDmg: 'Dano crít.',
  aspd: 'Vel. ataque',
  mspd: 'Movimento',
  ls: 'Roubo vida',
  refl: 'Reflexão',
  heal: 'Cura',
  dot: 'Contínuo',
  aoe: 'Área',
  summ: 'Criaturas',
  mpr: 'Recurso',
  xp: 'Experiência',
  gold: 'Ouro',
  mf: 'Sorte',
  cdr: 'Recarga',
  sk: 'Habilidade',
  all: 'Tudo',
};
const pct1 = v => (v >= 1e4 ? fmt(v) : (+v.toFixed(1)).toLocaleString('pt-BR'));
/* ícones vetoriais dos atributos (desenhados para a roda) */
const STAT_ICO = {
  hp: [
    '#ff5a6a',
    '#b0142a',
    '<path d="M0 12 C-14 2 -14 -10 -7 -11 C-3 -12 -1 -9 0 -7 C1 -9 3 -12 7 -11 C14 -10 14 2 0 12Z"/>',
  ],
  atk: [
    '#f4f6fa',
    '#8a93a3',
    '<path d="M9 -12 L12 -12 L12 -9 L-3 6 L-6 3 Z"/><path d="M-9 1 L-1 9 L-3 11 L-5 9 L-9 13 L-12 10 L-8 6 L-10 4 Z" fill="#c9a227"/>',
  ],
  def: [
    '#c9d1d9',
    '#5a6370',
    '<path d="M0 -13 L11 -9 C11 2 7 9 0 13 C-7 9 -11 2 -11 -9 Z"/><path d="M0 -9 L0 9 M-7 -2 L7 -2" stroke="#ffd166" stroke-width="2.4" fill="none"/>',
  ],
  crit: [
    '#ffd166',
    '#c87a10',
    '<circle r="10" fill="none" stroke-width="2.6" stroke="currentColor"/><circle r="3"/><path d="M0 -14 V-6 M0 6 V14 M-14 0 H-6 M6 0 H14" stroke-width="2.6" stroke="currentColor"/>',
  ],
  critDmg: ['#ff8a3d', '#a8340a', '<path d="M0 -14 L3 -4 L13 -5 L5 2 L9 12 L0 6 L-9 12 L-5 2 L-13 -5 L-3 -4 Z"/>'],
  aspd: ['#fff27a', '#d08a10', '<path d="M3 -14 L-8 2 L-1 2 L-4 14 L8 -3 L1 -3 Z"/>'],
  mspd: [
    '#9fe3ff',
    '#2a7ab0',
    '<path d="M-6 -10 H2 V3 L10 6 V10 H-6 Z"/><path d="M-6 -6 L-14 -12 M-6 -2 L-15 -5 M-6 2 L-14 2" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>',
  ],
  ls: [
    '#ff3d5a',
    '#6a0a1a',
    '<path d="M0 -13 C5 -5 9 0 9 5 C9 10 5 13 0 13 C-5 13 -9 10 -9 5 C-9 0 -5 -5 0 -13Z"/><path d="M-3 2 L-1 8 L1 2 Z M3 2 L5 8 L7 2Z" fill="#fff"/>',
  ],
  refl: [
    '#ff7a7a',
    '#7a1a1a',
    '<path d="M0 -13 L11 -9 C11 2 7 9 0 13 C-7 9 -11 2 -11 -9 Z"/><path d="M-6 6 L6 -6 M6 -6 L1 -6 M6 -6 L6 -1" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/>',
  ],
  heal: ['#86efac', '#1a7a3a', '<path d="M-4 -12 H4 V-4 H12 V4 H4 V12 H-4 V4 H-12 V-4 H-4 Z"/>'],
  dot: [
    '#ffb347',
    '#a8240a',
    '<path d="M0 -14 C4 -7 10 -4 9 4 C8 10 4 13 0 13 C-4 13 -8 10 -9 4 C-10 -2 -4 -4 -3 -9 C-1 -6 0 -4 0 -14Z"/><path d="M0 1 C2 4 4 5 3 8 C2 10 -2 10 -3 8 C-4 5 -1 4 0 1Z" fill="#fff4a0"/>',
  ],
  aoe: [
    '#c58cff',
    '#4a1a8a',
    '<circle r="4"/><circle r="9" fill="none" stroke="currentColor" stroke-width="2.4"/><circle r="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="4 3"/>',
  ],
  summ: [
    '#e8e2d0',
    '#6a6258',
    '<path d="M0 -12 C8 -12 11 -6 11 -1 C11 4 8 6 6 7 V11 H-6 V7 C-8 6 -11 4 -11 -1 C-11 -6 -8 -12 0 -12Z"/><circle cx="-4.5" cy="-1" r="3" fill="#1a1410"/><circle cx="4.5" cy="-1" r="3" fill="#1a1410"/><path d="M-3 7 V11 M0 7 V11 M3 7 V11" stroke="#1a1410" stroke-width="1.2"/>',
  ],
  mpr: [
    '#7fb8ff',
    '#1a3a9a',
    '<path d="M0 -13 C5 -5 9 0 9 5 C9 10 5 13 0 13 C-5 13 -9 10 -9 5 C-9 0 -5 -5 0 -13Z"/><ellipse cx="-3" cy="4" rx="2" ry="3.4" fill="#fff" opacity=".7"/>',
  ],
  xp: [
    '#ffe9a0',
    '#c8961a',
    '<path d="M0 -13 L3.8 -4.2 L13 -4 L5.8 2 L8.2 11 L0 5.8 L-8.2 11 L-5.8 2 L-13 -4 L-3.8 -4.2 Z"/>',
  ],
  gold: [
    '#ffd166',
    '#a8780a',
    '<ellipse cy="6" rx="11" ry="5"/><ellipse cy="1" rx="11" ry="5"/><ellipse cy="-4" rx="11" ry="5"/><ellipse cy="-4" rx="6" ry="2.4" fill="#fff4c2" opacity=".6"/>',
  ],
  mf: [
    '#5bd06a',
    '#1a6a2a',
    '<circle cx="-5" cy="-5" r="5.5"/><circle cx="5" cy="-5" r="5.5"/><circle cx="-5" cy="5" r="5.5"/><circle cx="5" cy="5" r="5.5"/><path d="M0 0 L5 13" stroke="#1a6a2a" stroke-width="2"/>',
  ],
  cdr: [
    '#9fe3ff',
    '#3a5a8a',
    '<path d="M-9 -13 H9 V-10 C9 -4 3 -2 3 0 C3 2 9 4 9 10 V13 H-9 V10 C-9 4 -3 2 -3 0 C-3 -2 -9 -4 -9 -10 Z"/><path d="M-5 9 L5 9 L0 3 Z" fill="#ffd166"/>',
  ],
  all: ['#f2d488', '#a8780a', '<path d="M0 -14 L3 -3 L14 0 L3 3 L0 14 L-3 3 L-14 0 L-3 -3 Z"/>'],
};
function statIcon(stat, dim, spec) {
  if (stat === 'sk') return `<g opacity="${dim ? 0.5 : 1}">${pixSvg(spec.i, -16, -16, 32, dim)}</g>`;
  const I = STAT_ICO[stat] || STAT_ICO.all,
    id = 'si_' + stat;
  return `<g class="si" style="color:${I[0]}" fill="url(#${id})" stroke="${I[1]}" stroke-width=".8" opacity="${dim ? 0.45 : 1}" filter="${dim ? '' : 'url(#sglow)'}">${I[2]}</g>`;
}
function wheelDefs(spec) {
  return `<defs><radialGradient id="wg"><stop offset="0" stop-color="${spec.c}" stop-opacity=".38"/><stop offset=".6" stop-color="${spec.c}" stop-opacity=".08"/><stop offset="1" stop-color="${spec.c}" stop-opacity="0"/></radialGradient>
    <radialGradient id="nodeOn" cx=".5" cy=".35"><stop offset="0" stop-color="${spec.c}" stop-opacity=".55"/><stop offset="1" stop-color="#120f0b"/></radialGradient>
    <radialGradient id="nodeOff" cx=".5" cy=".35"><stop offset="0" stop-color="#2a241c"/><stop offset="1" stop-color="#0e0c09"/></radialGradient>
    <filter id="sglow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <filter id="nglow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter>
    ${Object.entries(STAT_ICO)
      .map(
        ([k, v]) =>
          `<linearGradient id="si_${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="${v[0]}"/><stop offset="1" stop-color="${v[1]}"/></linearGradient>`,
      )
      .join('')}</defs>`;
}
const arcPath = (r, k) => {
  if (k <= 0) return '';
  if (k >= 1) k = 0.9999;
  const a = -Math.PI / 2 + k * Math.PI * 2,
    x = Math.cos(a) * r,
    y = Math.sin(a) * r;
  return `M0 ${-r} A${r} ${r} 0 ${k > 0.5 ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)}`;
};
function openWheel() {
  if (wheelPrev && (wheelPrev === CH.spec || !CLASSES[CH.cls].specs.some(s => s.id === wheelPrev))) wheelPrev = null;
  const pv = !!wheelPrev,
    eu = CH;
  {
    const CH = pv ? { ...eu, spec: wheelPrev, wheel: (eu.wheelBy || {})[wheelPrev] || {} } : eu; // na prévia, tudo abaixo desenha a outra especialização sem mexer no personagem
    const C = CLASSES[CH.cls],
      nodes = wheelFor(CH.spec),
      total = wheelPoints(CH.lvl),
      spent = Object.values(CH.wheel).reduce((a, b) => a + b, 0),
      free = pv ? 0 : total - spent,
      spec = C.specs.find(s => s.id === CH.spec);
    const ringPts = r => nodes.filter(n => n.ring < r).reduce((a, n) => a + (CH.wheel[n.id] || 0), 0);
    const open = r => r === 1 || ringPts(r) >= RING_REQ[r];
    const R = { 1: 134, 2: 232, 3: 326 },
      cx = 390,
      cy = 390,
      corDe = st => (STAT_ICO[st] || [spec.c])[0];
    let svg = `<svg viewBox="0 0 780 780" class="wheel">${wheelDefs(spec)}<circle cx="${cx}" cy="${cy}" r="386" fill="url(#wg)"/>${[1, 2, 3].map(r => `<circle cx="${cx}" cy="${cy}" r="${R[r] + 48}" fill="#fff" fill-opacity="${0.012 * (4 - r)}"/>`).join('')}${Array.from({ length: 60 }, (_, i) => `<circle cx="${cx + Math.cos(i * 2.4) * (60 + i * 5.2)}" cy="${cy + Math.sin(i * 2.4) * (60 + i * 5.2)}" r="${0.7 + (i % 3) * 0.5}" fill="${spec.c}" opacity="${0.18 + (i % 4) * 0.1}"/>`).join('')}
    <g class="wrot" style="transform-origin:${cx}px ${cy}px"><circle cx="${cx}" cy="${cy}" r="372" fill="none" stroke="${spec.c}" stroke-opacity=".25" stroke-width="1" stroke-dasharray="2 8"/>${Array.from(
      { length: 48 },
      (_, i) => {
        const a = (i / 48) * Math.PI * 2;
        return `<line x1="${cx + Math.cos(a) * 364}" y1="${cy + Math.sin(a) * 364}" x2="${cx + Math.cos(a) * (i % 4 ? 369 : 380)}" y2="${cy + Math.sin(a) * (i % 4 ? 369 : 380)}" stroke="${spec.c}" stroke-opacity=".4"/>`;
      },
    ).join('')}</g>`;
    for (const r of [1, 2, 3])
      svg += `<circle cx="${cx}" cy="${cy}" r="${R[r]}" fill="none" stroke="${open(r) ? spec.c : '#3a332a'}" stroke-opacity="${open(r) ? 0.55 : 0.5}" stroke-width="${open(r) ? 2.5 : 2}" stroke-dasharray="${open(r) ? '' : '6 6'}"/>${open(r) ? `<circle cx="${cx}" cy="${cy}" r="${R[r]}" fill="none" stroke="${spec.c}" stroke-opacity=".18" stroke-width="10"/>` : `<text x="${cx}" y="${cy - R[r] + 4}" text-anchor="middle" class="wreq">🔒 ${RING_REQ[r]} pts</text>`}`;
    nodes.forEach((n, i) => {
      const rn = nodes.filter(x => x.ring === n.ring),
        k = rn.indexOf(n),
        a = -Math.PI / 2 + (k / rn.length) * Math.PI * 2 + (n.ring === 2 ? Math.PI / rn.length : 0),
        x = cx + Math.cos(a) * R[n.ring],
        y = cy + Math.sin(a) * R[n.ring],
        rk = CH.wheel[n.id] || 0,
        full = rk >= n.max,
        op = open(n.ring),
        col = full ? '#ffe08a' : corDe(n.stat);
      svg += `<line x1="${cx + Math.cos(a) * (R[n.ring] - 96)}" y1="${cy + Math.sin(a) * (R[n.ring] - 96)}" x2="${x}" y2="${y}" stroke="${rk ? spec.c : '#2a251f'}" stroke-width="${rk ? 3 : 2}" opacity="${rk ? 0.85 : 0.6}"/>
    <g class="wn${wheelSel === n.id ? ' on' : ''}${op ? '' : ' lk'}${full ? ' full' : ''}${wheelFx && wheelFx.id === n.id ? ' up' : ''}" data-node="${n.id}" transform="translate(${x},${y}) scale(1.28)">
      ${rk ? `<circle r="30" fill="${col}" opacity=".35" filter="url(#nglow)"/>` : ''}<circle r="27" fill="url(#${rk ? 'nodeOn' : 'nodeOff'})" stroke="#3a2f20" stroke-width="3"/>
      <circle r="27" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="5"/><path d="${arcPath(27, Math.log(1 + rk) / Math.log(1 + n.max))}" fill="none" stroke="${col}" stroke-width="4" stroke-linecap="round"/>
      <g transform="translate(0,-3) scale(${op ? 1 : 0.9})">${statIcon(n.stat, !rk, spec)}</g>${op ? '' : '<text y="5" text-anchor="middle" class="wlock">🔒</text>'}
      <rect x="-20" y="16" width="40" height="13" rx="6.5" fill="#0b0a08" stroke="${rk ? col : '#4a3e2a'}"/><text y="26" text-anchor="middle">${full ? 'Máx.' : fmt(rk)}</text><text y="39" text-anchor="middle" class="wnm" fill="${rk ? '#fff' : '#b9ad92'}">${WNM[n.stat] || STAT_NAMES[n.stat]}</text>
      ${wheelSel === n.id ? `<circle r="34" fill="none" stroke="#f2d488" stroke-width="2" class="wsel"/>` : ''}
      ${wheelFx && wheelFx.id === n.id ? `<circle r="27" fill="none" stroke="${col}" stroke-width="4" class="wburst"/><text y="-34" text-anchor="middle" class="wplus">+${fmt(wheelFx.n)}</text>` : ''}</g>`;
    });
    const core = CH.wheel.core || 0;
    svg += `<g class="wn core${wheelSel === 'core' ? ' on' : ''}${wheelFx && wheelFx.id === 'core' ? ' up' : ''}" data-node="core" transform="translate(${cx},${cy}) scale(1.22)"><circle r="56" fill="${spec.c}" opacity=".3" filter="url(#nglow)" class="cpulse"/><circle r="46" fill="url(#nodeOn)" stroke="${spec.c}" stroke-width="3"/>
    <g class="wrot2">${Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2;
      return `<circle cx="${Math.cos(a) * 46}" cy="${Math.sin(a) * 46}" r="2.4" fill="${spec.c}"/>`;
    }).join(
      '',
    )}</g>${pixSvg(spec.i, -24, -30, 48)}<rect x="-24" y="22" width="48" height="15" rx="7.5" fill="#0b0a08" stroke="${spec.c}"/><text y="33" text-anchor="middle">${fmt(core)}</text>
    ${wheelFx && wheelFx.id === 'core' ? `<circle r="46" fill="none" stroke="${spec.c}" stroke-width="5" class="wburst"/><text y="-54" text-anchor="middle" class="wplus">+${fmt(wheelFx.n)}</text>` : ''}</g></svg>`;
    const soma = {};
    for (const q of nodes) {
      const v = CH.wheel[q.id] || 0;
      if (v) {
        soma[q.stat] = (soma[q.stat] || 0) + (LENTO[q.stat] ? lento(q, v) : q.v * v);
        if (q.stat2) soma[q.stat2] = (soma[q.stat2] || 0) + q.v2 * v;
      }
    }
    if (core) soma.all = (soma.all || 0) + core * WHEEL_CORE.v;
    const n = wheelSel === 'core' ? WHEEL_CORE : nodes.find(x => x.id === wheelSel),
      rk = CH.wheel[n.id] || 0,
      max = n.max ?? Infinity,
      ok = wheelSel === 'core' || open(n.ring);
    const det = `<h4>${esc(n.n)}</h4><p>${wheelSel === 'core' ? `Sem limite de pontos. Cada ponto dá +${String(n.v).replace('.', ',')}% a todo o dano e à vida. Os nódulos menores rendem mais.` : `+${n.v}% de ${STAT_NAMES[n.stat]}${n.stat2 ? ` e +${n.v2}% de ${STAT_NAMES[n.stat2]}` : ''} por ponto · anel ${n.ring}${ok ? '' : ` (bloqueado: precisa de ${pl(RING_REQ[n.ring], 'ponto', 'pontos')} nos anéis internos)`}`}</p><p class="rew">Atual: +${pct1(LENTO[n.stat] ? lento(n, rk) : rk * n.v)}%${n.stat2 ? ' de cada' : ''}${max !== Infinity ? ` · ${fmt(rk)} de ${pl(fmt(max), 'ponto', 'pontos')}` : ''}</p>${wNota[n.stat] ? `<p class="mut">${wNota[n.stat]}</p>` : ''}
  <div class="acts">${[1, 100, ...(total > 5000 ? ['10%', '50%'] : [10])].map(k => `<button class="gbtn" data-add="${k}" ${ok && free > 0 && rk < max ? '' : 'disabled'}>${typeof k === 'string' ? k : '+' + k}</button>`).join('')}<button class="gbtn" data-add="max" ${ok && free > 0 && rk < max ? '' : 'disabled'}>Máx.</button></div>`;
    openWin(
      `Roda de Habilidades · ${spec.n}${pv ? ' (prévia)' : ''}`,
      `<div class="whw"><div>${svg}</div><div class="wside"><div class="tabs">${C.specs.map(s => `<button data-spec="${s.id}" aria-pressed="${s.id === CH.spec}" style="--c:${s.c}">${s.n}${s.id === eu.spec ? ' ✓' : ''} ${focoSelo(s.id)}</button>`).join('')}</div>${pv ? `<div class="wprev"><b>Prévia de ${spec.n}</b><p>Você continua sendo ${C.specs.find(s => s.id === eu.spec).n}. Nada mudou ainda.</p><div class="wsk">${(SPEC_SKILLS[spec.id] || []).map(s => `<span title="${esc(s.n)}: ${esc(s.desc)}">${skIc(s)}</span>`).join('')}</div>${specFalta() ? `<p class="rew">Você poderá trocar de novo em ${Math.ceil(specFalta() / 60e3)} min.</p>` : specOcupado() ? '<p class="rew">Saia da dungeon ou da partida para trocar.</p>' : ''}<div class="acts"><button class="gbtn" id="wMuda" ${specFalta() || specOcupado() ? 'disabled' : ''}>Mudar para ${spec.n}${isAdm() ? ' (ADM: sem espera)' : ''}</button><button class="sbtn" id="wVolta">Voltar para ${C.specs.find(s => s.id === eu.spec).n}</button></div></div>` : ''}${focoHtml(spec.id)}<p class="mut">Habilidades marcadas com esta especialização ficam 50% mais fortes e recarregam mais rápido.</p>
  ${
    pv
      ? det.replace(/<div class="acts">[\s\S]*$/, '')
      : `<div class="pts"><b>${fmt(free)}</b> ${pls(fmt(free), 'ponto livre', 'pontos livres')} <span class="mut">de ${fmt(total)}</span></div>${det}<div class="acts"><button class="sbtn" id="wIgual" ${free > 0 ? '' : 'disabled'}>Dividir os livres por igual</button><button class="sbtn" id="wReset">Redistribuir pontos · ${fmt(rodaPreco())} ouro</button></div>${
          Object.keys(soma).length
            ? `<h4>Tudo o que a roda dá</h4><div class="wsoma">${Object.entries(soma)
                .sort((a, b) => b[1] - a[1])
                .map(
                  ([k, v]) =>
                    `<span style="--c:${corDe(k)}"><i></i>${STAT_NAMES[k] || (k === 'all' ? 'Tudo' : k)}<b>+${pct1(v)}%</b></span>`,
                )
                .join('')}</div>`
            : ''
        }<p class="mut">No duelo balanceado o equipamento e o Poder não contam: vale o jeito que você dividiu os pontos. No duelo com poder real, tudo conta.</p>`
  }</div></div>`,
      {
        cls: 'enorme',
        after: b => {
          b.querySelectorAll('[data-node]').forEach(
            g =>
              (g.onclick = () => {
                wheelSel = g.dataset.node;
                wheelFx = null;
                sfx('click', 0.5);
                openWheel();
              }),
          );
          b.querySelectorAll('[data-spec]').forEach(
            x =>
              (x.onclick = () => {
                if (x.dataset.spec === CH.spec) return;
                wheelPrev = x.dataset.spec === eu.spec ? null : x.dataset.spec;
                wheelSel = 'core';
                wheelFx = null;
                sfx('click', 0.5);
                openWheel();
              }),
          );
          if (pv) {
            b.querySelector('#wMuda').onclick = () => specConfirma(wheelPrev);
            b.querySelector('#wVolta').onclick = () => {
              wheelPrev = null;
              wheelSel = 'core';
              openWheel();
            };
            return;
          }
          b.querySelectorAll('[data-add]').forEach(
            x =>
              (x.onclick = () => {
                const q = x.dataset.add,
                  k =
                    q === 'max'
                      ? Infinity
                      : q.endsWith('%')
                        ? Math.max(1, Math.floor((free * parseFloat(q)) / 100))
                        : +q;
                const add = Math.min(k, free, max - rk);
                if (add > 0) {
                  CH.wheel[n.id] = rk + add;
                  calcStats(CH);
                  wheelFx = { id: n.id, n: add };
                  sfx(CH.wheel[n.id] >= max ? 'tadaa' : 'levelup', 0.45);
                  openWheel();
                  clearTimeout(wheelFx.t);
                  wheelFx.t = setTimeout(() => {
                    wheelFx = null;
                  }, 50);
                }
              }),
          );
          b.querySelector('#wIgual').onclick = () => {
            rodaIgual(CH);
            calcStats(CH);
            wheelFx = null;
            sfx('tadaa', 0.45);
            openWheel();
          };
          b.querySelector('#wReset').onclick = rodaZera;
        },
      },
    );
  }
}

export { rodaIgual, openWheel, spentPts };
export function $set_openWheel(v) {
  return (openWheel = v);
}
