import './brasoes.js'; // ordem de carga
import { esc, fmt, pick, ri, $, pl, teima } from '../../core/util.js';
import { RELOGIO } from '../../core/relogio.js';
import { calcStats } from '../../regras/atributos.js';
import { statLine } from '../../regras/itens.js';
import { saveAcct, ADMF, CH, ACCT } from '../../servicos/conta.js';
import { api, cloudFlush } from '../../servicos/nuvem.js';
import { DUNGEONS } from '../../dados/dungeons/dungeons.js';
import { RUN, P, dpr, zoom } from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { txtQ, textoPronto } from '../../motor/desenho/carimbos.js';
import { mapaProprio } from '../../dados/dungeons/cavernas.js';
import { leaveRun, startRun } from '../../jogo/mundo/viagem.js';
import { ctx, ZOOM } from '../../motor/desenho/quadro.js';
import { banner, log, uiCloseAll, openWin, SCREEN, janelaFica } from '../base.js';
import { alertWin } from '../entrada/personagens.js';
import { durTxt, gastoNo } from '../../servicos/progresso-offline.js';
import { isAdm } from '../../adm/base.js';
import { OL } from '../../rede/online.js';
import { giveReward } from '../../rede/social.js';
import { barra, CLS_I } from './janelas.js';
import { icHD, icSimb, GHD, brasaoSimbolo } from './brasoes.js';
/* =====================================================================
   GUILDA (v54) — janela, brasão, nome em cima do herói, bônus, loja e
   expedição. Quem manda é o servidor (src/guilda.js): aqui só mostra e pede.
   GL.min = { i, n, e, l, ben } (o básico, para o nome e os bônus)
   ===================================================================== */
const GL = { min: null, d: null, tab: 'geral', t: 0, exp: null };
const GCOR = [
  '#c8323c',
  '#e8742a',
  '#f2c94c',
  '#8fce4a',
  '#2f9e5b',
  '#2ec4b6',
  '#3d8bff',
  '#2b4a9e',
  '#7a4de0',
  '#c45cf0',
  '#ff7ab8',
  '#8a5a34',
  '#f4f0e6',
  '#9aa4b2',
  '#3a4250',
  '#14161c',
];
const GSIMB = [
  'wolf-head',
  'crown',
  'eagle-emblem',
  'crossed-swords',
  'castle',
  'fire',
  'star-medal',
  'moon',
  'sun',
  'paw',
  'fox-head',
  'death-skull',
  'thor-hammer',
  'winged-sword',
  'oak',
  'rose',
  'snowflake',
  'lightning-arc',
  'charging-bull',
  'holy-grail',
  'visored-helm',
  'cut-diamond',
  'triple-yin',
  'trophy-cup',
];
const GFORMA = ['Escudo', 'Redondo', 'Losango', 'Estandarte', 'Hexágono', 'Torre'],
  GDIV = ['Liso', 'Metades', 'Faixa', 'Diagonal', 'Quartos', 'Listras'];
/* modelos prontos */
const GPRE = [
  '0.7.6.0.0.12',
  '0.0.2.1.1.2',
  '1.4.3.0.14.16',
  '3.15.0.2.11.12',
  '4.8.9.3.7.12',
  '2.1.0.0.5.2',
  '0.12.13.4.3.15',
  '5.11.2.0.12.12',
  '1.6.12.5.16.12',
  '4.15.2.0.2.2',
  '3.10.12.1.15.12',
  '0.5.15.3.17.2',
];
const GIMG = teima(new Image());
GIMG.src = 'assets/ui/guilda_hd.webp?v=61';
const GBR = new Map();
GIMG.onload = () => GBR.clear();
function brasao(s) {
  let c = GBR.get(s);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.scale(4, 4);
  const [f, a, b, dv, sb, cs] = String(s).split('.').map(Number),
    F = new Path2D();
  if (f === 1) F.arc(32, 32, 28, 0, 7);
  else if (f === 2) {
    F.moveTo(32, 2);
    F.lineTo(61, 32);
    F.lineTo(32, 62);
    F.lineTo(3, 32);
  } else if (f === 3) {
    F.moveTo(8, 3);
    F.lineTo(56, 3);
    F.lineTo(56, 61);
    F.lineTo(32, 48);
    F.lineTo(8, 61);
  } else if (f === 4)
    for (let i = 0; i < 6; i++)
      F.lineTo(
        32 + 29 * Math.cos((i * Math.PI) / 3 - Math.PI / 2),
        32 + 29 * Math.sin((i * Math.PI) / 3 - Math.PI / 2),
      );
  else if (f === 5) {
    F.moveTo(6, 12);
    F.lineTo(6, 3);
    F.lineTo(17, 3);
    F.lineTo(17, 9);
    F.lineTo(26, 9);
    F.lineTo(26, 3);
    F.lineTo(38, 3);
    F.lineTo(38, 9);
    F.lineTo(47, 9);
    F.lineTo(47, 3);
    F.lineTo(58, 3);
    F.lineTo(58, 48);
    F.lineTo(32, 62);
    F.lineTo(6, 48);
  } else {
    F.moveTo(32, 2);
    F.quadraticCurveTo(46, 10, 59, 8);
    F.quadraticCurveTo(61, 44, 32, 62);
    F.quadraticCurveTo(3, 44, 5, 8);
    F.quadraticCurveTo(18, 10, 32, 2);
  }
  F.closePath();
  g.save();
  g.clip(F);
  g.fillStyle = GCOR[a] || GCOR[0];
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = GCOR[b] || GCOR[1];
  if (dv === 1) g.fillRect(32, 0, 32, 64);
  if (dv === 2) g.fillRect(0, 22, 64, 20);
  if (dv === 3) {
    g.beginPath();
    g.moveTo(64, 0);
    g.lineTo(64, 64);
    g.lineTo(0, 64);
    g.fill();
  }
  if (dv === 4) {
    g.fillRect(32, 0, 32, 32);
    g.fillRect(0, 32, 32, 32);
  }
  if (dv === 5) for (let x = 4; x < 64; x += 16) g.fillRect(x, 0, 8, 64);
  const lu = g.createLinearGradient(0, 0, 0, 64);
  lu.addColorStop(0, 'rgba(255,255,255,.28)');
  lu.addColorStop(0.45, 'rgba(255,255,255,0)');
  lu.addColorStop(1, 'rgba(0,0,0,.35)');
  g.fillStyle = lu;
  g.fillRect(0, 0, 64, 64);
  g.restore();
  /* borda de metal: contorno escuro, ouro com luz e um fio claro por dentro */
  const ou = g.createLinearGradient(0, 0, 64, 64);
  for (const [p, q] of [
    [0, '#fff3c4'],
    [0.3, '#e8c36a'],
    [0.55, '#a8792a'],
    [0.8, '#f2d488'],
    [1, '#8a5f1e'],
  ])
    ou.addColorStop(p, q);
  g.lineJoin = 'round';
  g.save();
  g.clip(F);
  g.lineWidth = 11;
  g.strokeStyle = 'rgba(0,0,0,.28)';
  g.stroke(F);
  g.lineWidth = 7.4;
  g.strokeStyle = 'rgba(255,255,255,.22)';
  g.stroke(F);
  g.restore();
  g.lineWidth = 5;
  g.strokeStyle = '#1a120a';
  g.stroke(F);
  g.lineWidth = 3;
  g.strokeStyle = ou;
  g.stroke(F);
  const n = GSIMB[sb],
    z = 34,
    X = 32 - z / 2,
    Y = (f === 3 ? 25 : f === 1 || f === 2 || f === 4 ? 32 : 30) - z / 2;
  let sm = null;
  if (cs < 16) sm = brasaoSimbolo(n, 136, GCOR[cs]);
  else if (GIMG.complete && GIMG.naturalWidth) {
    const q = GHD.indexOf(n);
    sm = document.createElement('canvas');
    sm.width = sm.height = 160;
    sm.getContext('2d').drawImage(GIMG, (q % 7) * 160, Math.floor(q / 7) * 160, 160, 160, 0, 0, 160, 160);
  }
  if (sm) {
    g.imageSmoothingQuality = 'high';
    g.shadowColor = 'rgba(0,0,0,.75)';
    g.shadowBlur = 5;
    g.shadowOffsetY = 3;
    g.drawImage(sm, X, Y, z, z);
    g.shadowBlur = 0;
    g.shadowOffsetY = 0;
  }
  if (GBR.size > 200) GBR.delete(GBR.keys().next().value);
  if (GIMG.complete) GBR.set(s, c);
  return c;
}
function brasaoEl(s, n = 40) {
  const c = document.createElement('canvas');
  c.width = c.height = Math.min(256, Math.round(n * Math.min(2, devicePixelRatio || 1) * 1.5));
  c.className = 'brs';
  c.style.width = c.style.height = n + 'px';
  const d = () => {
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.clearRect(0, 0, c.width, c.height);
    g.drawImage(brasao(s), 0, 0, c.width, c.height);
  };
  d();
  if (!GIMG.complete) GIMG.addEventListener('load', d, { once: true });
  return c;
}
const GPOE = b =>
  b.querySelectorAll('[data-br]').forEach(x => x.replaceWith(brasaoEl(x.dataset.br, +x.dataset.bn || 40)));
/* nome da guilda em cima do jogador (render.js) */
function guildaNome(g, cx, y) {
  if (!g || !g.n) return;
  const e = textoPronto(
      g.n,
      '#5fe07a',
      '800 9px "Nunito Sans", sans-serif',
      ZOOM.al === ZOOM.z ? zoom * dpr : txtQ || zoom * dpr,
    ),
    w = e.w,
    t = 13;
  ctx.drawImage(e.c, cx - e.ox + t / 2 + 1, y - e.oy, e.w, e.h);
  const s = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(brasao(g.e), cx - (w - 6) / 2 - t / 2 - 1, y - t + 3, t, t);
  ctx.imageSmoothingEnabled = s;
}
/* bônus de quem está numa guilda: +0,5% de xp e ouro por nível, mais a bênção ativa */
function guildaBonus(B) {
  const g = GL.min;
  if (!g) return;
  B.xp += g.l * 0.5;
  B.gold += g.l * 0.5;
  if (g.ben && g.ben.ate > RELOGIO.agora()) for (const k in g.ben.b) B[k] = (B[k] || 0) + g.ben.b[k];
}
const guildaOn = () => !!(window.ONLINE && ACCT && ACCT.online);
/* deixa a janela pronta antes do clique */
async function guildaAdianta() {
  if (!guildaOn() || !GL.min || GL.oc) return;
  try {
    GL.d = await api('guilda');
  } catch (e) {}
}
async function guildaCurta() {
  if (!guildaOn()) return;
  try {
    GL.min = (await api('guilda?curta=1')).g;
    if (CH) calcStats(CH);
    if (GL.min && !GL.d) guildaAdianta();
  } catch (e) {}
}
function guildaRecv(m) {
  if (m.t === 'gmin') {
    const tinha = !!GL.min;
    if (!m.g || !GL.min || GL.min.i !== m.g.i) MURAL.d = GNOVA.L = null; // saiu ou trocou: nada da guilda antiga
    GL.min = m.g ? { l: 1, ...(GL.min && GL.min.i === m.g.i ? GL.min : {}), ...m.g } : null;
    if (CH && P) calcStats(CH);
    if (!!m.g !== tinha) {
      log(m.g ? `Você entrou na guilda ${m.g.n}!` : 'Você não faz mais parte da guilda.', m.g ? 'y' : 'w');
      if (m.g) sfx('tadaa');
    }
    if (guildaAberta()) openGuilda();
    else guildaCurta();
  }
  if (m.t === 'gmuda') {
    clearTimeout(GL.tm);
    GL.tm = setTimeout(() => (guildaAberta() ? openGuilda() : guildaCurta()), 500 + Math.random() * 3000);
  }
  if (m.t === 'gconv') {
    log(`${m.de} chamou você para a guilda ${m.nome}. Abra Guilda para responder.`, 'p');
    sfx('bell');
    openGuildaConv(m);
  }
}
const guildaAberta = () =>
  !$('win').hidden && !!document.querySelector('#glW') && !document.querySelector('#glW :focus');
function openGuildaConv(m) {
  if (RUN || OL.pvp || !$('win').hidden) return;
  openWin(
    'Convite de guilda',
    `<div class="glc"><i data-br="${esc(m.icone)}" data-bn="72"></i><p><b>${esc(m.de)}</b> chamou você para a guilda <b class="gvd">${esc(m.nome)}</b>.</p></div><div class="acts"><button class="gbtn" id="gcS">Entrar</button><button class="sbtn" data-x>Decidir depois</button></div>`,
    {
      ico: 'castle',
      after: b => {
        GPOE(b);
        b.querySelector('#gcS').onclick = () => gFaz({ a: 'aceitaConv', gid: m.gid });
      },
    },
  );
}
/* ---------- mural de recados e meta da semana, no salão (v124) ---------- */
const MURAL = { d: null, t: 0 };
async function muralBusca(forca) {
  if (!forca && MURAL.d && Date.now() - MURAL.t < 60000) return MURAL.d;
  const d = await api('guilda');
  MURAL.d = d && d.g ? d : null;
  MURAL.t = Date.now();
  return d;
}
async function openMural(d) {
  try {
    d = d || (await muralBusca(1));
  } catch (e) {
    return alertWin(esc(e.message));
  }
  if (!d || !d.g) return alertWin('Você não está numa guilda.');
  const quando = t =>
    new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  openWin(
    'Mural da guilda',
    `<div class="mur-e"><input id="murT" maxlength="140" placeholder="Escreva um recado para a guilda…"><button class="gbtn" id="murG">Pregar</button></div><div class="mur-l">${
      (d.mural || [])
        .map(
          r =>
            `<div class="mur-r"><p>${esc(r.txt)}</p><small><b>${esc(r.n)}</b> · ${quando(r.ts)}</small>${r.u === OL.me || d.eu.cargo >= 3 ? `<button class="sbtn" data-mr="${r.id}" title="Tirar este recado" aria-label="Tirar este recado">✕</button>` : ''}</div>`,
        )
        .join('') || '<p class="mut">O mural está vazio. Deixe o primeiro recado.</p>'
    }</div><p class="mut">Ficam os 30 recados mais novos. Quem escreveu e a liderança podem tirar.</p>`,
    {
      ico: 'scroll-unfurled',
      after: b => {
        const manda = async o => {
          const fica = janelaFica();
          try {
            const r = await api('guilda', { method: 'POST', body: o });
            MURAL.d = r;
            MURAL.t = Date.now();
            if (fica()) openMural(r);
          } catch (e) {
            log(e.message, 'r');
          }
        };
        const i = b.querySelector('#murT');
        i.onkeydown = e => {
          e.stopPropagation();
          if (e.key === 'Enter') b.querySelector('#murG').click();
        };
        b.querySelector('#murG').onclick = () => i.value.trim() && manda({ a: 'recado', txt: i.value });
        b.querySelectorAll('[data-mr]').forEach(x => (x.onclick = () => manda({ a: 'recadoTira', id: +x.dataset.mr })));
      },
    },
  );
}
/* barra da meta da semana, para o painel do salão */
function metaSalao() {
  if (!guildaOn()) return ''; // salão de exemplo no jogo local: não há a quem perguntar
  muralBusca().catch(() => {});
  const d = MURAL.d;
  if (!d || !d.g) return '';
  const feito = d.g.sem || 0,
    prox = d.metas.find(q => q.v > feito) || d.metas[d.metas.length - 1],
    pct = Math.min(100, (100 * feito) / prox.v),
    pegar = d.metas.filter(q => feito >= q.v && !q.ok).length;
  return `<div class="sal-m" title="Experiência que a guilda juntou nesta semana. Os prêmios se pegam em Guilda e cofre."><small>Meta da semana${pegar ? ` · ${pegar} prêmio${pegar > 1 ? 's' : ''} para pegar` : ''}</small><i><u style="width:${pct.toFixed(1)}%"></u></i><b>${fmt(feito)} / ${fmt(prox.v)}</b></div>`;
}
/* manda um pedido e redesenha com a resposta */
async function gFaz(o, dep) {
  if (GL.oc) return;
  GL.oc = 1;
  const W = document.querySelector('#glW');
  if (W) W.classList.add('ocup');
  const dono = CH;
  try {
    const d = await api('guilda', { method: 'POST', body: ADMF.guildacd ? { ...o, livre: 1 } : o });
    if (CH !== dono) return;
    if (d.custo) {
      CH.gold = Math.max(0, CH.gold - d.custo);
      gastoNo(d.cn);
      saveAcct();
    }
    if ('g' in d) {
      GL.d = d;
      GL.min = d.g ? { i: d.g.id, n: d.g.nome, e: d.g.icone, l: d.g.lvl, ben: d.g.ben } : null;
      calcStats(CH);
    }
    if (d.msg) log(d.msg, 'b');
    if (dep) dep(d);
    if ('g' in d) guildaTela();
    return d;
  } catch (e) {
    alertWin(esc(e.message));
    return null;
  } finally {
    GL.oc = 0;
    document.querySelectorAll('#glW.ocup').forEach(x => x.classList.remove('ocup'));
  }
}
/* doação: aparece na hora; o servidor confirma em seguida. Se ele ainda não sabia do ouro novo, salva e tenta outra vez */
async function doaJa(v) {
  if (GL.oc) return;
  const d = GL.d,
    volta = [d.g.ouro, d.eu.doou];
  d.g.ouro += v;
  d.eu.doou += v;
  guildaTela();
  sfx('coins');
  GL.oc = 1;
  const manda = () => api('guilda', { method: 'POST', body: { a: 'doa', v, id: CH.id } });
  const dono = CH;
  try {
    let r;
    try {
      r = await manda();
    } catch (e) {
      if (!/não tem esse ouro/.test(e.message)) throw e;
      saveAcct();
      await cloudFlush();
      r = await manda();
    }
    if (CH !== dono) return;
    CH.gold = Math.max(0, CH.gold - r.custo);
    gastoNo(r.cn);
    saveAcct();
    GL.d = r;
    if (guildaAberta()) guildaTela();
  } catch (e) {
    [d.g.ouro, d.eu.doou] = volta;
    if (guildaAberta()) guildaTela();
    alertWin(esc(e.message));
  } finally {
    GL.oc = 0;
  }
}
async function openGuilda(tab) {
  if (typeof tab === 'string') GL.tab = tab;
  if (!guildaOn())
    return openWin(
      'Guilda',
      `<p>A guilda só funciona no jogo online.</p><p class="mut">Entre pelo site para criar a sua. Aqui no jogo local você já pode ver os brasões:</p><div class="glpr">${GPRE.map(s => `<i data-br="${s}" data-bn="64"></i>`).join('')}</div>`,
      { ico: 'castle', cls: 'medio', after: GPOE },
    );
  if (GL.d) guildaTela();
  else openWin('Guilda', '<div id="glW"><p class="mut">Carregando…</p></div>', { ico: 'castle', cls: 'grande' });
  try {
    const d = await api('guilda');
    GL.d = d;
    GL.min = d.g ? { i: d.g.id, n: d.g.nome, e: d.g.icone, l: d.g.lvl, ben: d.g.ben } : null;
    calcStats(CH);
    if (!$('win').hidden && document.querySelector('#glW')) guildaTela();
  } catch (e) {
    if (document.querySelector('#glW')) alertWin(esc(e.message));
  }
}
/* ---------- editor do brasão ---------- */
function brasaoEditor(v) {
  const p = v.split('.').map(Number),
    cor = (k, n, extra) =>
      `<div class="glcr"><small>${n}</small>${extra ? `<button data-gb="${k}:16" aria-pressed="${p[k] === 16}" class="nat">natural</button>` : ''}${GCOR.map((c, i) => `<button data-gb="${k}:${i}" aria-pressed="${p[k] === i}" style="background:${c}" aria-label="cor ${i + 1}"></button>`).join('')}</div>`;
  return `<div class="gled"><div class="glpv"><i data-br="${v}" data-bn="132"></i><button class="sbtn" data-gsort>Sortear</button></div><div><small>Modelos prontos</small><div class="glpr">${GPRE.map(s => `<button data-gp="${s}" aria-pressed="${s === v}"><i data-br="${s}" data-bn="38"></i></button>`).join('')}</div>
    <div class="nseg">${GFORMA.map((n, i) => `<button data-gb="0:${i}" aria-pressed="${p[0] === i}">${n}</button>`).join('')}</div><div class="nseg">${GDIV.map((n, i) => `<button data-gb="3:${i}" aria-pressed="${p[3] === i}">${n}</button>`).join('')}</div>${cor(1, 'Cor principal')}${cor(2, 'Segunda cor')}<div class="glsb">${GSIMB.map((n, i) => `<button data-gb="4:${i}" aria-pressed="${p[4] === i}">${icSimb(n)}</button>`).join('')}</div>${cor(5, 'Cor do símbolo', 1)}</div></div>`;
}
function brasaoLiga(b, v, muda) {
  b.querySelectorAll('[data-gb]').forEach(
    x =>
      (x.onclick = () => {
        const [k, i] = x.dataset.gb.split(':'),
          p = v.split('.');
        p[k] = i;
        muda(p.join('.'));
      }),
  );
  b.querySelectorAll('[data-gp]').forEach(x => (x.onclick = () => muda(x.dataset.gp)));
  const s = b.querySelector('[data-gsort]');
  if (s) s.onclick = () => muda([ri(0, 5), ri(0, 15), ri(0, 15), ri(0, 5), ri(0, 23), pick([12, 15, 2, 16])].join('.'));
}
/* só o ADM vê: liga e desliga as esperas da guilda para ele mesmo */
const gAdm = () =>
    typeof isAdm === 'function' && isAdm()
      ? `<button class="nop" id="glLv" role="switch" aria-checked="${!!ADMF.guildacd}"><span><b>Modo ADM: guilda sem espera</b><small>Sair, entrar, criar e refazer a expedição sem nenhum tempo de espera</small></span><i></i></button>`
      : '',
  gAdmLiga = b => {
    const x = b.querySelector('#glLv');
    if (x)
      x.onclick = () => {
        ADMF.guildacd = ADMF.guildacd ? 0 : 1;
        sfx('click');
        guildaTela();
      };
  };
/* ---------- quem não tem guilda ---------- */
const GNOVA = { nome: '', icone: GPRE[0], tab: 'achar', q: '', L: null };
function guildaSem(d) {
  const C = d.cfg.criar,
    okc = CH.lvl >= C.lvl && CH.gold >= C.ouro,
    conv = d.conv || [];
  if (GNOVA.L === null) {
    GNOVA.L = [];
    api('guildas?q=' + encodeURIComponent(GNOVA.q))
      .then(L => {
        GNOVA.L = L;
        if (guildaAberta() || document.querySelector('#gnQ')) guildaTela();
      })
      .catch(() => {});
  }
  openWin(
    'Guilda',
    `<div id="glW">${conv.length ? `<h4>Convites</h4>${conv.map(g => `<div class="row"><div class="glr"><i data-br="${esc(g.icone)}" data-bn="40"></i><div><b class="gvd">${esc(g.nome)}</b><small>nível ${g.lvl}</small></div></div><div class="acts" style="margin:0"><button class="gbtn" data-gac="${g.id}">Entrar</button><button class="sbtn" data-gre="${g.id}">Recusar</button></div></div>`).join('')}` : ''}
    <div class="nseg"><button data-gt="achar" aria-pressed="${GNOVA.tab === 'achar'}">Entrar numa guilda</button><button data-gt="criar" aria-pressed="${GNOVA.tab === 'criar'}">Criar a sua</button></div>
    ${gAdm()}${d.esp && !ADMF.guildacd ? `<p class="mut">Você saiu de uma guilda há pouco. Poderá entrar em outra em ${durTxt(d.esp - RELOGIO.agora())}.</p>` : ''}
    ${
      GNOVA.tab === 'criar'
        ? `<div class="row"><div><b>Nome da guilda</b><small>só letras, até 16</small></div><input id="gnN" maxlength="16" placeholder="Ordem do Falcão" value="${esc(GNOVA.nome)}" autocomplete="off"></div>${brasaoEditor(GNOVA.icone)}<div class="acts"><button class="gbtn big" id="gnG" ${okc ? '' : 'disabled'}>Criar por ${fmt(C.ouro)} de ouro</button>${okc ? '' : `<span class="mut">Precisa do nível ${C.lvl} e de ${fmt(C.ouro)} de ouro.</span>`}</div>`
        : `<div class="acts"><input id="gnQ" placeholder="Buscar pelo nome" maxlength="16" value="${esc(GNOVA.q)}" style="flex:1"><button class="sbtn" id="gnB">Buscar</button></div>${GNOVA.L.length ? GNOVA.L.map(g => `<div class="row"><div class="glr"><i data-br="${esc(g.icone)}" data-bn="40"></i><div><b class="gvd">${esc(g.nome)}</b><small>nível ${g.lvl} · ${g.n}/${g.vagas} membros · ${g.modo ? 'precisa de aprovação' : 'entrada livre'}</small></div></div>${(d.ped || []).includes(g.id) ? `<button class="sbtn" data-gde="${g.id}">Cancelar pedido</button>` : `<button class="gbtn" data-gpe="${g.id}" ${g.n >= g.vagas ? 'disabled' : ''}>${g.modo ? 'Pedir para entrar' : 'Entrar'}</button>`}</div>`).join('') : '<p class="mut">Nenhuma guilda por aqui ainda. Crie a primeira!</p>'}`
    }</div>`,
    {
      ico: 'castle',
      cls: 'grande',
      after: b => {
        GPOE(b);
        const q = s => b.querySelector(s);
        b.querySelectorAll('[data-gt]').forEach(
          x =>
            (x.onclick = () => {
              GNOVA.tab = x.dataset.gt;
              guildaTela();
            }),
        );
        for (const [k, a] of [
          ['gac', 'aceitaConv'],
          ['gre', 'recusaConv'],
          ['gpe', 'pede'],
          ['gde', 'desiste'],
        ])
          b.querySelectorAll(`[data-${k}]`).forEach(
            x =>
              (x.onclick = () =>
                gFaz({ a, gid: +x.dataset[k] }, () => {
                  GL.tab = 'geral';
                })),
          );
        gAdmLiga(b);
        const n = q('#gnN');
        if (n) {
          n.onkeydown = e => e.stopPropagation();
          n.oninput = () => {
            const p = n.selectionStart,
              v = n.value.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ ]/g, '');
            if (v !== n.value) {
              n.value = v;
              n.setSelectionRange(p - 1, p - 1);
            }
            GNOVA.nome = n.value;
          };
        }
        brasaoLiga(b, GNOVA.icone, v => {
          GNOVA.icone = v;
          guildaTela();
        });
        if (q('#gnG'))
          q('#gnG').onclick = async () => {
            if (GNOVA.nome.trim().length < 3) return alertWin('Escolha um nome com pelo menos 3 letras.');
            saveAcct();
            await cloudFlush();
            gFaz({ a: 'cria', nome: GNOVA.nome, icone: GNOVA.icone, id: CH.id }, () => {
              sfx('tadaa');
              GL.tab = 'geral';
            });
          };
        const bq = q('#gnQ');
        if (bq) {
          bq.onkeydown = e => {
            e.stopPropagation();
            if (e.key === 'Enter') q('#gnB').click();
          };
          q('#gnB').onclick = () => {
            GNOVA.q = bq.value.trim();
            GNOVA.L = null;
            guildaTela();
          };
        }
      },
    },
  );
}
/* ---------- janela principal ---------- */
function guildaTela() {
  const d = GL.d;
  if (!d) return;
  if (!d.g) return guildaSem(d);
  const g = d.g,
    e = d.eu,
    C = d.cfg.cargos,
    pode = c => e.cargo >= c,
    t = RELOGIO.agora(),
    T = {
      geral: ['castle', 'Geral'],
      membros: ['triple-yin', 'Membros'],
      exp: ['magic-portal', 'Expedição'],
      loja: ['shop', 'Loja'],
      ...(pode(3) ? { cfg: ['crown', 'Administrar'] } : {}),
    };
  if (!T[GL.tab]) GL.tab = 'geral';
  const bon = o =>
      Object.entries(o)
        .map(([k, v]) => statLine(k, v, 1))
        .join(', '),
    sobe = g.sobe > t;
  const V = {
    geral:
      () => `${g.aviso ? `<div class="ndica">${icHD('scroll-unfurled')}<span>${esc(g.aviso)}</span></div>` : ''}<div class="ndois"><section><h4>Nível da guilda</h4>${barra(g.xp, g.prox, null, '#5fe07a')}<p class="mut">Cada monstro que um membro derrota soma 1. Na expedição soma 3.</p>${g.lvl >= g.max ? '<p>Nível máximo!</p>' : sobe ? `<p class="rew">Subindo para o nível ${g.lvl + 1}. Falta <b>${durTxt(g.sobe - t)}</b>.</p>` : `<p>Para o nível ${g.lvl + 1}: <b>${fmt(g.prox)}</b> xp, <b class="gold">${fmt(g.custo)} ouro</b> do cofre e <b>${durTxt(g.tempo)}</b> de obra.</p>${pode(3) ? `<div class="acts"><button class="gbtn" id="glUp" ${g.xp >= g.prox && g.ouro >= g.custo ? '' : 'disabled'}>Subir de nível</button></div>` : ''}`}
      <p class="mut">Bônus de todos os membros agora: <b>+${String(g.bonus).replace('.', ',')}%</b> de experiência e de ouro. Cada nível dá mais 0,5% e mais uma vaga.</p></section>
      <section><h4>Cofre</h4><p class="nstat"><b class="gold">${fmt(g.ouro)}</b><span>de ouro<small>você doou ${fmt(e.doou)} hoje, de até ${fmt(e.doaMax)}</small></span></p><div class="acts"><input id="glDo" type="number" min="1000" step="1000" placeholder="Quanto doar" style="flex:1;min-width:120px"><button class="gbtn" id="glDg">Doar</button></div>
      <h4>Bênção</h4>${g.ben ? `<p class="rew">${esc(g.ben.n)}: ${bon(g.ben.b)} para todos. Falta ${durTxt(g.ben.ate - t)}.</p>` : `<p class="mut">Um oficial paga ${fmt(g.benCusto)} de ouro do cofre e todos ganham o bônus por 2 horas.</p><div class="chips">${g.bens.map(x => `<button data-gbn="${x.k}" ${pode(2) && g.ouro >= g.benCusto ? '' : 'disabled'} title="${bon(x.b)}">${x.n}<small> ${bon(x.b)}</small></button>`).join('')}</div>`}</section></div>
      <h4>Meta da semana</h4><p class="mut">Monstros derrotados pela guilda toda. Cada membro pega o seu prêmio.</p><div class="glmt">${d.metas.map((m, i) => `<div class="${m.ok ? 'ok' : ''}"><b>${fmt(m.v)}</b>${barra(Math.min(g.sem, m.v), m.v, null, '#f2c94c')}<button class="${m.ok ? 'sbtn' : 'gbtn'}" data-gme="${i}" ${m.ok || g.sem < m.v ? 'disabled' : ''}>${m.ok ? 'Recebido' : `+${pl(m.p, 'moeda', 'moedas')}`}</button></div>`).join('')}</div>
      <h4>Últimos acontecimentos</h4><div class="gllg">${d.log.map(l => `<p><small>${new Date(l.ts).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</small> ${esc(l.txt)}</p>`).join('')}</div>`,
    membros:
      () => `${pode(1) ? `<div class="acts"><input id="glCv" placeholder="Nome de um jogador online" maxlength="24" style="flex:1"><button class="gbtn" id="glCg">Convidar</button></div>` : ''}${d.ped.length ? `<h4>Pedidos para entrar</h4>${d.ped.map(p => `<div class="row"><div><b>${esc(p.n || '?')}</b><small>nível ${fmt(p.l || 1)}</small></div><div class="acts" style="margin:0"><button class="gbtn" data-gas="${p.id}">Aceitar</button><button class="sbtn" data-gan="${p.id}">Recusar</button></div></div>`).join('')}` : ''}
      <h4>${d.mem.length} de ${pl(g.vagas, 'membro', 'membros')}</h4>${d.mem.map(m => `<div class="glm c${m.cargo}"><i class="ond${m.on ? ' on' : ''}"></i>${icHD(CLS_I[m.c] || 'male')}<div><b>${esc(m.n || '?')}</b><small>nível ${fmt(m.l || 1)} · ${m.on ? 'online' : m.v ? 'visto há ' + durTxt(t - m.v) : 'offline'}</small></div><em>${C[m.cargo]}</em><span>${fmt(m.contrib)}<small>${fmt(m.sem)} na semana</small></span>${m.id !== OL.me && e.cargo > m.cargo && pode(2) ? `<button class="sbtn" data-gmm="${m.id}">Opções</button>` : '<u></u>'}</div>`).join('')}<div class="acts"><button class="sbtn" id="glSa">${pode(4) && d.mem.length === 1 ? 'Desfazer a guilda' : 'Sair da guilda'}</button></div>`,
    exp: () => {
      const r = e.exp.resta;
      return `<div class="glex"><h3>Expedição da Guilda</h3><p>Um portal só para membros. Lá dentro o herói luta sozinho, os monstros têm <b>o seu nível</b> e dão <b>2,5 vezes mais experiência</b>. Cada um vale <b>3 pontos</b> para a guilda, e a cada 100 surge um guardião. Ali só se ganha ouro e experiência.</p>${barra(EXP_DIA - r, EXP_DIA, `usou ${r >= EXP_DIA ? '0 min' : durTxt(EXP_DIA - r)} de 2 h`, '#8a5cff')}<p class="mut">São 2 horas por dia para cada jogador, contadas pelo servidor. Volta à meia-noite. Sair guarda o tempo que sobrou.</p><div class="acts"><button class="gbtn big" id="glEx" ${r > 30000 || ADMF.guildacd ? '' : 'disabled'}>${ADMF.guildacd ? 'Entrar sem limite (ADM)' : r > 30000 ? `Entrar · ${/^1 /.test(durTxt(r)) ? 'resta' : 'restam'} ${durTxt(r)}` : 'Acabou por hoje'}</button></div>${gAdm()}</div>`;
    },
    loja: () =>
      `<p class="nstat"><b>${fmt(e.moedas)}</b><span>moedas da guilda<small>1 moeda a cada 100 pontos que você faz para a guilda, mais doações e metas</small></span></p><div class="gllj">${d.loja
        .map(i => {
          const lk = g.lvl < i.l || CH.lvl < i.nv,
            fim = i.foi >= i.q;
          return `<div class="${lk ? 'lk' : ''}">${icHD(i.i)}<b>${esc(i.n)}</b><small>${g.lvl < i.l ? `libera no nível ${i.l} da guilda` : lk ? `seu personagem precisa do nível ${fmt(i.nv)}` : `${i.foi}/${i.q} nesta semana`}</small><button class="gbtn" data-gcp="${i.id}" ${lk || fim || e.moedas < i.p ? 'disabled' : ''}>${fim ? 'Limite da semana' : i.p + ' moedas'}</button></div>`;
        })
        .join('')}</div>`,
    cfg: () =>
      `<h4>Aviso para os membros</h4><textarea id="glAv" maxlength="240" rows="3" style="width:100%">${esc(g.aviso)}</textarea><div class="acts"><button class="gbtn" id="glAg">Guardar aviso</button></div><button class="nop" id="glMo" role="switch" aria-checked="${!!g.modo}"><span><b>Pedir aprovação para entrar</b><small>Desligado, qualquer jogador entra direto enquanto houver vaga</small></span><i></i></button><h4>Brasão</h4>${brasaoEditor(GL.br || g.icone)}<div class="acts"><button class="gbtn" id="glBr" ${GL.br && GL.br !== g.icone ? '' : 'disabled'}>Guardar brasão</button></div>`,
  };
  const rol = document.querySelector('#win .wb, #winB'),
    y = rol ? rol.scrollTop : 0;
  openWin(
    'Guilda',
    `<div id="glW"><div class="glhd"><i data-br="${esc(g.icone)}" data-bn="84"></i><div><h3 class="gvd">${esc(g.nome)}</h3><span>Nível ${g.lvl} · ${d.mem.length}/${g.vagas} membros · você é <b>${C[e.cargo]}</b></span></div></div><div class="tabs">${Object.entries(
      T,
    )
      .map(
        ([k, [i, n]]) =>
          `<button data-gt="${k}" aria-pressed="${GL.tab === k}">${icHD(i, 'inl')} ${n}${k === 'membros' && d.ped.length ? ` (${d.ped.length})` : ''}</button>`,
      )
      .join('')}</div>${V[GL.tab]()}</div>`,
    {
      ico: 'castle',
      cls: 'grande',
      after: b => {
        GPOE(b);
        const q = (s, f) => {
            const x = b.querySelector(s);
            if (x) x.onclick = f;
          },
          L = (k, f) => b.querySelectorAll(`[data-${k}]`).forEach(x => (x.onclick = () => f(x.dataset[k], x)));
        b.querySelectorAll('input,textarea').forEach(x => (x.onkeydown = v => v.stopPropagation()));
        L('gt', k => {
          GL.tab = k;
          GL.br = null;
          guildaTela();
        });
        q('#glUp', () => gFaz({ a: 'sobe' }, () => sfx('hammer')));
        q('#glDg', () => {
          const v = Math.floor(+b.querySelector('#glDo').value || 0);
          if (v < 1000) return alertWin('O mínimo é 1.000 de ouro.');
          if (v > CH.gold) return alertWin('Você não tem esse ouro.');
          if (e.doou + v > e.doaMax) return alertWin('Passou do limite de doação de hoje.');
          doaJa(v);
        });
        L('gbn', k => gFaz({ a: 'bencao', k }, () => sfx('magic')));
        L('gme', i =>
          gFaz({ a: 'meta', i: +i }, r => {
            sfx('tadaa');
            log(`Você recebeu ${pl(r.ganhou, 'moeda', 'moedas')} da guilda.`, 'y');
          }),
        );
        L('gas', i => gFaz({ a: 'aceita', uid: +i }));
        L('gan', i => gFaz({ a: 'recusa', uid: +i }));
        q('#glCg', () => {
          const n = b.querySelector('#glCv').value.trim();
          if (n) gFaz({ a: 'convida', nome: n });
        });
        q('#glSa', x => {
          const z = x.currentTarget;
          if (z.dataset.ok)
            return gFaz({ a: 'sai' }, () => {
              GNOVA.L = null;
            });
          z.dataset.ok = 1;
          z.textContent = 'Tem certeza? Toque de novo';
        });
        L('gmm', i => guildaMembro(d.mem.find(m => m.id === +i)));
        L('gcp', (i, x) => gFaz({ a: 'compra', item: i, id: CH.id }, r => guildaPremio(r)));
        q('#glEx', () => expEntra());
        gAdmLiga(b);
        q('#glAg', () =>
          gFaz({ a: 'edita', aviso: b.querySelector('#glAv').value }, () => log('Aviso guardado.', 'b')),
        );
        q('#glMo', () => gFaz({ a: 'edita', modo: g.modo ? 0 : 1 }));
        if (GL.tab === 'cfg') {
          brasaoLiga(b, GL.br || g.icone, v => {
            GL.br = v;
            guildaTela();
          });
          q('#glBr', () =>
            gFaz({ a: 'edita', icone: GL.br }, () => {
              GL.br = null;
              sfx('tadaa');
            }),
          );
        }
        const r2 = document.querySelector('#win .wb, #winB');
        if (r2 && y) r2.scrollTop = y;
      },
    },
  );
}
function guildaPremio(r) {
  const p = r.premio,
    L = p.buff ? [r.nome] : giveReward(p);
  if (p.buff) {
    /* ainda tinha tempo do mesmo elixir: soma. Antes comprar o segundo jogava fora o que restava do primeiro */
    const t = RELOGIO.agora(),
      v = CH.buffs.find(q => q.n === p.n && q.until > t);
    CH.buffs = CH.buffs.filter(q => q.n !== p.n);
    CH.buffs.push({ n: p.n, b: p.buff, until: Math.min(t + 6 * 3600e3, (v ? v.until : t) + 3600e3) });
    calcStats(CH);
    saveAcct();
    sfx('magic');
  }
  log('Loja da guilda: ' + L.join(', '), 'y');
}
function guildaMembro(m) {
  const d = GL.d,
    e = d.eu,
    C = d.cfg.cargos;
  if (!m) return;
  openWin(
    esc(m.n),
    `<p class="mut">${C[m.cargo]} · nível ${fmt(m.l || 1)} · ${pl(fmt(m.contrib), 'ponto', 'pontos')}</p>${
      e.cargo >= 3
        ? `<h4>Cargo</h4><div class="chips">${C.slice(0, e.cargo)
            .map((n, i) => `<button data-c="${i}" aria-pressed="${m.cargo === i}">${n}</button>`)
            .join(
              '',
            )}</div><p class="mut">Recrutador convida e aceita. Oficial também retira membros e ativa bênçãos. Sub-líder também muda cargos, brasão e sobe a guilda.</p>`
        : ''
    }<div class="acts">${e.cargo === 4 ? '<button class="sbtn" id="gmL">Passar a liderança</button>' : ''}<button class="sbtn" id="gmX">Retirar da guilda</button><button class="sbtn" id="gmV">Voltar</button></div>`,
    {
      ico: 'castle',
      after: b => {
        b.querySelectorAll('[data-c]').forEach(
          x => (x.onclick = () => gFaz({ a: 'cargo', uid: m.id, cargo: +x.dataset.c })),
        );
        const du = (s, o) => {
          const x = b.querySelector(s);
          if (x)
            x.onclick = () => {
              if (x.dataset.ok) return gFaz(o);
              x.dataset.ok = 1;
              x.textContent = 'Tem certeza? Toque de novo';
            };
        };
        du('#gmL', { a: 'lider', uid: m.id });
        du('#gmX', { a: 'expulsa', uid: m.id });
        b.querySelector('#gmV').onclick = guildaTela;
      },
    },
  );
}
/* ---------- expedição ---------- */
const EXP_DIA = 2 * 3600e3;
const GDUN = {
  id: 'guilda',
  guilda: 1,
  nome: 'Expedição da Guilda',
  nivel: 1,
  tema: 'abismo',
  nivelPorAndar: 1,
  killsPorAndar: 100,
  maxMonstros: 18,
  monstros: [],
  chefe: '',
  evento: { escala: true },
  descricao: '',
  mapa: null,
};
async function expEntra() {
  if (!guildaOn() || !CH || GL.ei) return;
  GL.ei = 1;
  const dono = CH;
  try {
    const r = await api('guilda', {
      method: 'POST',
      body: { a: 'expIni', id: CH.id, livre: ADMF.guildacd ? 1 : undefined },
    });
    RELOGIO.acerta({ agora: r.agora });
    if (CH !== dono) return;
    if (!GDUN.mapa) {
      GDUN.mapa = mapaProprio('expedicao', 62, 42, 10, 'expedicao');
      GDUN.cav = 'expedicao';
      const A1 = DUNGEONS.find(d => d.id === 'abismo') || DUNGEONS[8],
        A2 = DUNGEONS.find(d => d.id === 'ninho') || A1;
      GDUN.monstros = [...A1.monstros.slice(0, 3), ...A2.monstros.slice(0, 3)];
      GDUN.chefe = A1.chefe;
    }
    uiCloseAll();
    GL.exp = { fim: r.fim };
    await startRun(GDUN, 1, 'idle');
    if (!RUN || RUN.d !== GDUN) GL.exp = null;
    else {
      saveAcct();
      cloudFlush();
    }
  } catch (e) {
    alertWin(esc(e.message));
  } finally {
    GL.ei = 0;
  }
}
setInterval(() => {
  if (GL.min && !GL.d && !GL.pre && CH && SCREEN === 'game') {
    GL.pre = 1;
    setTimeout(guildaAdianta, 4000);
  }
  if (!GL.exp || GL.ei) return;
  if (!RUN || RUN.d !== GDUN) {
    GL.exp = null;
    saveAcct();
    api('guilda', { method: 'POST', body: { a: 'expFim' } })
      .catch(() => {})
      .then(guildaAdianta);
    return;
  }
  if (RELOGIO.agora() >= GL.exp.fim) {
    log('As 2 horas da expedição de hoje acabaram. Ela volta à meia-noite.', 'y');
    banner('Expedição', 'O tempo de hoje acabou');
    leaveRun();
  }
}, 1000);

export {
  openMural,
  metaSalao,
  guildaBonus,
  guildaNome,
  GL,
  openGuilda,
  guildaRecv,
  brasaoEl,
  expEntra,
  guildaOn,
  guildaTela,
  GIMG,
  brasao,
};
export function $set_guildaRecv(v) {
  return (guildaRecv = v);
}
export function $set_openGuilda(v) {
  return (openGuilda = v);
}
export function $set_guildaTela(v) {
  return (guildaTela = v);
}
