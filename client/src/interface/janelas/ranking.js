import './guilda.js'; // ordem de carga
import { fmt, esc, $ } from '../../core/util.js';
import { calcStats, power } from '../../regras/atributos.js';
import { CH, ACCT } from '../../servicos/conta.js';
import { api } from '../../servicos/nuvem.js';
import { CLASSES } from '../../dados/classes/base.js';
import { DUNGEONS } from '../../dados/dungeons/dungeons.js';
import { floorInfo } from '../../jogo/dungeon/andares.js';
import { ic, openWin } from '../base.js';
import { isAdm } from '../../adm/base.js';
import { OL } from '../../rede/online.js';
import { CLS_I } from './janelas.js';
import { GL, brasaoEl } from './guilda.js';
/* =====================================================================
   RANKS (v54) — Servidor e Global: Poder, Nível, PvP, Dungeon, Raide,
   5×5 e Guildas. Os números vêm do servidor (src/guilda.js, "ranks").
   Raide e 5×5 são do grupo: todos os membros dividem a mesma posição.
   ===================================================================== */
const RK = { t: 'poder', e: 'srv' },
  RK_T = {
    poder: ['muscle-up', 'Poder'],
    nivel: ['star-medal', 'Nível'],
    pvp: ['crossed-sabres', 'PvP'],
    pve: ['dungeon-gate', 'Dungeon'],
    raide: ['crossed-swords', 'Raide'],
    '5x5': ['winged-shield', '5×5'],
    torre: ['stone-tower', 'Torre'],
    guilda: ['castle', 'Guildas'],
  };
const RK_D = {
  torre: 'Andar mais alto vencido na Torre Infinita, sempre sozinho.',
  poder: 'Ataque, vida, defesa e crítico somados, sem elixires.',
  nivel: 'O nível de cada personagem.',
  pvp: 'Pontos da arena 1×1: vitória +15, derrota −10.',
  pve: 'Dungeon mais difícil que o personagem já alcançou, pelo nível dos monstros.',
  raide:
    'Pesadelo (10) vale mais que Difícil (5). Depois conta o nível do chefe vencido e, por último, o tempo. O grupo inteiro divide a posição.',
  '5x5': 'Pontos de cada time de 5: vitória +20, derrota −12. O time inteiro divide a posição.',
  guilda: 'Nível da guilda e experiência somada desde a fundação.',
};
async function openRanks(t) {
  if (typeof t === 'string') RK.t = t;
  const tab = `<div class="nseg">${[
    ['srv', 'Servidor'],
    ['global', 'Global'],
  ]
    .map(([k, n]) => `<button data-re="${k}" aria-pressed="${RK.e === k}">${n}</button>`)
    .join('')}</div><div class="tabs rkt">${Object.entries(RK_T)
    .map(([k, [i, n]]) => `<button data-rt="${k}" aria-pressed="${RK.t === k}">${ic(i, 'inl')} ${n}</button>`)
    .join('')}</div><p class="mut">${RK_D[RK.t]}${RK.e === 'global' ? ' Junta todos os servidores de Aldor.' : ''}</p>`;
  const poe = h =>
    openWin('Ranks', tab + `<div class="rkl">${h}</div>`, {
      ico: 'trophy-cup',
      cls: 'medio',
      after: b => {
        b.querySelectorAll('[data-re]').forEach(
          x =>
            (x.onclick = () => {
              RK.e = x.dataset.re;
              openRanks();
            }),
        );
        b.querySelectorAll('[data-rt]').forEach(x => (x.onclick = () => openRanks(x.dataset.rt)));
        b.querySelectorAll('[data-br]').forEach(x => x.replaceWith(brasaoEl(x.dataset.br, 30)));
      },
    });
  const on = window.ONLINE && ACCT.online,
    ch = RK.t + RK.e;
  if (!on) return poe(rkLocal());
  poe('<p class="mut">Carregando…</p>');
  let r;
  try {
    r = await api('ranks?t=' + encodeURIComponent(RK.t) + '&e=' + RK.e);
  } catch (e) {
    return poe(`<p class="mut">${esc(e.message)}</p>`);
  }
  if (ch !== RK.t + RK.e || $('win').hidden || !document.querySelector('.rkl')) return;
  poe(
    r.L.length
      ? r.L.map(rkLinha).join('') +
          (r.global
            ? '<p class="mut">Por enquanto só existe o servidor Aldor, por isso os dois ranks são iguais.</p>'
            : '')
      : '<p class="mut">Ninguém apareceu aqui ainda. O rank atualiza a cada 5 minutos de jogo.</p>',
  );
}
const rkTempo = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
function rkLinha(r) {
  const eu = window.ONLINE && ACCT.online ? OL.me : -1,
    meu = r.mem
      ? r.mem.some(m => m.id === eu)
      : r.gid
        ? GL.min && GL.min.i === r.gid
        : r.uid === eu && (!r.id || r.id === CH.id),
    p = r.p ? `<b class="rkp p${r.p}">${r.p}º</b>` : isAdm() ? '<b class="rkp adm">ADM</b>' : '<b class="rkp">–</b>',
    g = r.gn ? `<em class="gnm"><i data-br="${esc(r.ge)}"></i>${esc(r.gn)}</em>` : '',
    D = r.pd && DUNGEONS.find(d => d.id === r.pd);
  const v = {
    poder: () => fmt(r.v),
    nivel: () => 'nível ' + fmt(r.v),
    torre: () => 'andar ' + Math.floor(r.v).toLocaleString('pt-BR'),
    pvp: () => `${fmt(r.v)} pts<small>${r.w}V ${r.d}D</small>`,
    pve: () => `monstros nv ${fmt(r.v)}<small>${esc(D ? D.nome : r.pd || '')} · andar ${fmt(r.pf)}</small>`,
    raide: () =>
      `${r.info.nv ? 'chefe nv ' + fmt(r.info.nv) : rkTempo(r.info.s)}<small>${r.info.n === 10 ? 'Pesadelo' : 'Difícil'} · ${rkTempo(r.info.s)} · ${r.w} vitória${r.w > 1 ? 's' : ''}</small>`,
    '5x5': () => `${fmt(r.v)} pts<small>${r.w}V ${r.d}D</small>`,
    guilda: () => `nível ${r.l}<small>${fmt(r.v)} xp · ${r.q} membro${r.q > 1 ? 's' : ''}</small>`,
  }[RK.t]();
  const nm = r.mem
    ? `<div class="rkg">${r.mem.map(m => `<span>${CLS_I[m.c] ? ic(CLS_I[m.c], 'inl') : ''}${esc(m.n)}</span>`).join('')}</div>`
    : r.gid
      ? `<em class="gnm gr"><i data-br="${esc(r.ge)}"></i>${esc(r.n)}</em>`
      : `<b>${esc(r.n || '?')}</b>${g}${r.c && RK.t !== 'pvp' ? `<small>${(CLASSES[r.c] || {}).nome || ''}${RK.t === 'nivel' ? '' : ' · nível ' + fmt(r.l)}</small>` : ''}`;
  return `<div class="rkr${meu ? ' eu' : ''}">${p}<div class="rkn">${nm}</div><span class="rkv">${v}</span></div>`;
}
/* no jogo local não há outros jogadores: mostra os seus personagens */
function rkLocal() {
  const f = {
    poder: c => power(c),
    nivel: c => c.lvl,
    torre: c => (c.torre && c.torre.f) || 0,
    pve: c =>
      Math.max(
        0,
        ...Object.entries(c.dung || {}).map(([k, v]) => {
          const d = DUNGEONS.find(q => q.id === k && !q.evento);
          return d ? floorInfo(d, v).req : 0;
        }),
      ),
  }[RK.t];
  if (!f) return '<p class="mut">Este rank funciona no site, com outros jogadores.</p>';
  const L = ACCT.chars.map(c => ({ n: c.name, c: c.cls, l: c.lvl, v: f(c) })).sort((a, b) => b.v - a.v);
  calcStats(CH);
  return (
    L.map(
      (r, i) =>
        `<div class="rkr${r.n === CH.name ? ' eu' : ''}"><b class="rkp p${i + 1}">${i + 1}º</b><div class="rkn"><b>${esc(r.n)}</b><small>${CLASSES[r.c].nome} · nível ${fmt(r.l)}</small></div><span class="rkv">${RK.t === 'poder' ? fmt(r.v) : (RK.t === 'torre' ? 'andar ' : 'nível ') + fmt(r.v)}</span></div>`,
    ).join('') + '<p class="mut">Aqui aparecem só os seus personagens. No site aparecem todos os jogadores.</p>'
  );
}

export { openRanks, RK, rkLinha };
