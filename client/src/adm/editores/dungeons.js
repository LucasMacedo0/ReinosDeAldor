import '../contas.js'; // ordem de carga
import { $, D4, clamp, esc, fmt, ri } from '../../core/util.js';
import { CH } from '../../servicos/conta.js';
import { MONSTERS } from '../../dados/monstros.js';
import { DUNGEONS } from '../../dados/dungeons/dungeons.js';
import { A } from '../../core/estado.js';
import { FLOORS_PER, genDungeonMap, floorInfo } from '../../jogo/dungeon/andares.js';
import { startRun } from '../../jogo/mundo/viagem.js';
import { uiCloseAll } from '../../interface/base.js';
import { ADM_LS, lsGet, lsSet, admMsg, isAdm } from '../base.js';
import { openAdm } from '../painel.js';
import { bindCopy, codeBox, $set_meKey, $set_meFloor, $set_meScope } from './monstros.js';
/* =====================================================================
   EDITOR DE DUNGEONS — 10 andares por dungeon. Cada andar tem mapa,
   nível mínimo, força dos monstros, lista de monstros e chefe próprios.
   Salvar = vale neste navegador. Gerar código = bloco para js/data/dungeons.js
   ===================================================================== */
const TILES = [
  ['#', 'Parede', '#2a2730'],
  ['.', 'Chão', '#6b6660'],
  ['~', 'Líquido', '#2f6fd6'],
  ['P', 'Início', '#3ddc84'],
  ['X', 'Saída', '#9fd0ff'],
  ['m', 'Monstro', '#e5484d'],
  ['B', 'Chefe', '#ff3dd0'],
  ['T', 'Tocha', '#ffb347'],
  ['b', 'Braseiro', '#ff7a2f'],
  ['c', 'Coluna', '#a8a49a'],
  ['o', 'Decoração', '#8a6a3a'],
  [',', 'Detalhe', '#8f8a80'],
];
const TCOL = Object.fromEntries(TILES.map(t => [t[0], t[2]]));
let DE = null;
function saveDunLS(d) {
  const i = DUNGEONS.findIndex(x => x.id === d.id);
  if (i >= 0) DUNGEONS[i] = d;
  else DUNGEONS.push(d);
  const s = lsGet(ADM_LS.d, []).filter(x => x.id !== d.id);
  s.push(d);
  lsSet(ADM_LS.d, s);
}
function openDunEd(id, fl = 0) {
  if (!isAdm()) return;
  uiCloseAll();
  const base = id ? DUNGEONS.find(d => d.id === id) : null;
  const d = base
    ? JSON.parse(JSON.stringify(base))
    : {
        id: 'nova_' + ri(100, 999),
        nome: 'Nova Dungeon',
        nivel: Math.max(1, CH ? CH.lvl : 1),
        tema: 'cripta',
        nivelPorAndar: 2,
        killsPorAndar: 50,
        maxMonstros: 14,
        monstros: ['esqueleto', 'zumbi'],
        chefe: 'rei',
        descricao: 'Uma dungeon criada no modo ADM.',
        mapa: genDungeonMap(44, 30),
      };
  d.andares = Array.from({ length: FLOORS_PER }, (_, i) => (d.andares && d.andares[i]) || {});
  const grids = Array.from({ length: FLOORS_PER }, (_, i) => {
    const m = i === 0 ? d.mapa : d.andares[i].mapa || floorInfo({ ...d, andares: [] }, i + 1).mapa;
    const W = Math.max(...m.map(r => r.length));
    return m.map(r => r.padEnd(W, '#').split(''));
  });
  DE = {
    d,
    fl,
    grids,
    edited: d.andares.map((a, i) => i === 0 || !!a.mapa),
    tool: 'pen',
    tile: '.',
    undo: [],
    down: false,
  };
  renderDunEd();
}
Object.defineProperty(window, 'DEG', {
  get: () => DE.grids[DE.fl],
  set: v => {
    DE.grids[DE.fl] = v;
    DE.edited[DE.fl] = true;
  },
});
function renderDunEd() {
  const d = DE.d,
    a = d.andares[DE.fl],
    themes = Object.keys(A.dthemes.themes),
    mons = Object.keys(MONSTERS).filter(k => !MONSTERS[k].boss),
    bosses = Object.keys(MONSTERS).filter(k => MONSTERS[k].boss);
  const fi = floorInfo(dunObj(), DE.fl + 1),
    G = DEG;
  $('dunEd').hidden = false;
  $('dunEd').innerHTML =
    `<div class="frame"><div class="acts" style="margin:0 0 6px"><h3 class="admh">Editor de dungeons · ${esc(d.nome)}</h3>
    <button class="sbtn" data-dt="pen" aria-pressed="${DE.tool === 'pen'}">Pincel</button><button class="sbtn" data-dt="rect" aria-pressed="${DE.tool === 'rect'}">Retângulo</button><button class="sbtn" data-dt="fill" aria-pressed="${DE.tool === 'fill'}">Balde</button><button class="sbtn" id="deUndo">Desfazer</button><button class="sbtn" id="deGen">Gerar mapa</button><button class="sbtn" id="deCopy">Copiar do andar 1</button><button class="sbtn" id="deClear">Limpar</button></div>
    <div class="ftabs">${d.andares
      .map((x, i) => {
        const f = floorInfo(dunObj(), i + 1);
        return `<button data-df="${i}" aria-pressed="${i === DE.fl}"><b>${i + 1}${i === FLOORS_PER - 1 ? ' ★' : ''}</b><small>nv ${fmt(f.req)}</small></button>`;
      })
      .join('')}</div>
    <div class="pal">${TILES.map(t => `<button data-tile="${t[0]}" aria-pressed="${DE.tile === t[0]}" style="background:${t[2]};color:${['#', 'm', 'B'].includes(t[0]) ? '#fff' : '#111'}">${t[0] === ',' ? '，' : t[0]}<small>${t[1]}</small></button>`).join('')}</div>
    <canvas id="deCv"></canvas><p class="mut" style="font-size:12px">Clique ou arraste para pintar. Botão direito apaga (vira parede). Cada andar tem seu próprio mapa. O andar 10 ★ é o do chefe (precisa do <b>B</b>).</p></div>
  <div class="frame"><h4>Andar ${DE.fl + 1}</h4><div class="af">
    <label>Nome do andar<input data-da="nome" value="${esc(a.nome || '')}" placeholder="Andar ${DE.fl + 1}"></label>
    <label>Nível mínimo (e dos monstros)<input data-da="nivel" value="${a.nivel ?? ''}" placeholder="${fmt(fi.req)} (automático)"></label>
    <label>Força dos monstros ×<input data-da="forca" value="${a.forca ?? ''}" placeholder="${(1 + DE.fl * 0.06).toFixed(2)} (automático)"></label>
    <label>Kills para descer<input data-da="kills" value="${a.kills ?? ''}" placeholder="${d.killsPorAndar} (da dungeon)"></label>
    <label>Chefe deste andar<select data-da="chefe"><option value="">o da dungeon</option>${bosses.map(k => `<option ${k === a.chefe ? 'selected' : ''} value="${k}">${esc(MONSTERS[k].n)}</option>`).join('')}</select></label></div>
    <h4>Monstros deste andar <small class="mut">(nenhum marcado = usa os da dungeon)</small></h4><div class="mons">${mons.map(k => `<label><input type="checkbox" data-amon="${k}" ${(a.monstros || []).includes(k) ? 'checked' : ''}>${esc(MONSTERS[k].n)}</label>`).join('')}</div>
    <div class="acts"><button class="sbtn" id="deMob">Editar monstros só deste andar</button></div>
    <h4>Dungeon</h4><div class="af">
    <label>Carregar<select id="deLoad"><option value="">— escolher —</option>${DUNGEONS.map(q => `<option value="${q.id}">${esc(q.nome)}</option>`).join('')}<option value="__new">+ Nova dungeon</option></select></label>
    <label>id<input data-dm="id" value="${esc(d.id)}"></label><label>Nome<input data-dm="nome" value="${esc(d.nome)}"></label>
    <label>Nível (andar 1)<input data-dm="nivel" value="${d.nivel}"></label><label>Níveis a mais por andar<input data-dm="nivelPorAndar" value="${d.nivelPorAndar}"></label>
    <label>Monstros por andar (mínimo 50)<input data-dm="killsPorAndar" value="${d.killsPorAndar}"></label><label>Máx. monstros na tela<input data-dm="maxMonstros" value="${d.maxMonstros}"></label>
    <label>Tema<select data-dm="tema">${themes.map(t => `<option ${t === d.tema ? 'selected' : ''} value="${t}">${A.dthemes.themes[t].n}</option>`).join('')}</select></label>
    <label>Chefe<select data-dm="chefe">${bosses.map(k => `<option ${k === d.chefe ? 'selected' : ''} value="${k}">${esc(MONSTERS[k].n)}</option>`).join('')}</select></label>
    <label>Largura × altura<span style="display:flex;gap:4px"><input id="deW" value="${G[0].length}" style="width:60px"><input id="deH" value="${G.length}" style="width:60px"><button class="sbtn" id="deSize" style="min-height:34px">Ok</button></span></label>
    <label style="grid-column:1/-1">Descrição<input data-dm="descricao" value="${esc(d.descricao || '')}"></label></div>
    <h4>Monstros da dungeon</h4><div class="mons">${mons.map(k => `<label><input type="checkbox" data-mon="${k}" ${d.monstros.includes(k) ? 'checked' : ''}>${esc(MONSTERS[k].n)}</label>`).join('')}</div>
    <div class="val" id="deVal"></div>
    <div class="acts"><button class="gbtn" id="deTest">Testar este andar</button><button class="gbtn" id="deSave">Salvar no jogo</button><button class="sbtn" id="deCode">Gerar código</button><button class="sbtn" id="deDel">Excluir edição</button><button class="sbtn" id="deClose">Fechar</button></div><div id="deOut"></div></div>`;
  const cv = $('deCv'),
    W = G[0].length,
    H = G.length,
    cs = Math.max(8, Math.floor(Math.min(cv.parentElement.clientWidth - 24, 1400) / W));
  cv.width = W * cs;
  cv.height = H * cs;
  cv.style.maxWidth = W * cs + 'px';
  DE.cs = cs;
  drawDunEd();
  validateDun();
  const root = $('dunEd'),
    q = s => root.querySelector(s);
  root.querySelectorAll('[data-df]').forEach(
    b =>
      (b.onclick = () => {
        DE.fl = +b.dataset.df;
        DE.undo = [];
        renderDunEd();
      }),
  );
  root.querySelectorAll('[data-tile]').forEach(
    b =>
      (b.onclick = () => {
        DE.tile = b.dataset.tile;
        root.querySelectorAll('[data-tile]').forEach(x => x.setAttribute('aria-pressed', x === b));
      }),
  );
  root.querySelectorAll('[data-dt]').forEach(
    b =>
      (b.onclick = () => {
        DE.tool = b.dataset.dt;
        root.querySelectorAll('[data-dt]').forEach(x => x.setAttribute('aria-pressed', x === b));
      }),
  );
  root.querySelectorAll('[data-dm]').forEach(
    i =>
      (i.onchange = () => {
        const k = i.dataset.dm;
        d[k] = ['nivel', 'nivelPorAndar', 'killsPorAndar', 'maxMonstros'].includes(k)
          ? Math.max(1, +i.value || 1)
          : i.value;
        renderDunEd();
      }),
  );
  root.querySelectorAll('[data-da]').forEach(
    i =>
      (i.onchange = () => {
        const k = i.dataset.da,
          v = i.value.trim();
        if (v === '') delete a[k];
        else
          a[k] = ['nivel', 'kills'].includes(k)
            ? Math.max(1, Math.floor(+v) || 1)
            : k === 'forca'
              ? Math.max(0.1, +v.replace(',', '.') || 1)
              : v;
        renderDunEd();
      }),
  );
  root.querySelectorAll('[data-mon]').forEach(
    i =>
      (i.onchange = () => {
        d.monstros = [...root.querySelectorAll('[data-mon]:checked')].map(x => x.dataset.mon);
        validateDun();
      }),
  );
  root.querySelectorAll('[data-amon]').forEach(
    i =>
      (i.onchange = () => {
        const l = [...root.querySelectorAll('[data-amon]:checked')].map(x => x.dataset.amon);
        if (l.length) a.monstros = l;
        else delete a.monstros;
      }),
  );
  q('#deMob').onclick = () => {
    saveDunLS(dunObj());
    $set_meScope(d.id);
    $set_meFloor(DE.fl);
    $set_meKey((a.monstros || d.monstros)[0]);
    $('dunEd').hidden = true;
    openAdm('Monstros');
  };
  q('#deLoad').onchange = e => e.target.value && openDunEd(e.target.value === '__new' ? null : e.target.value);
  q('#deUndo').onclick = () => {
    const g = DE.undo.pop();
    if (g) {
      DEG = g;
      drawDunEd();
      validateDun();
    }
  };
  q('#deGen').onclick = () => {
    snap();
    DEG = genDungeonMap(G[0].length, G.length).map(r => r.split(''));
    drawDunEd();
    validateDun();
  };
  q('#deCopy').onclick = () => {
    snap();
    DEG = DE.grids[0].map(r => [...r]);
    renderDunEd();
  };
  q('#deClear').onclick = () => {
    snap();
    DEG = G.map((r, y) => r.map((c, x) => (x === 0 || y < 2 || x === r.length - 1 || y === G.length - 1 ? '#' : '.')));
    drawDunEd();
    validateDun();
  };
  q('#deSize').onclick = () => {
    snap();
    const w = clamp(+q('#deW').value || 40, 16, 140),
      h = clamp(+q('#deH').value || 30, 12, 100);
    DEG = Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => (G[y] && G[y][x]) || '#'));
    renderDunEd();
  };
  q('#deTest').onclick = async () => {
    if (!validateDun().ok) return;
    const dd = dunObj();
    saveDunLS(dd);
    $('dunEd').hidden = true;
    if (!CH) return;
    await startRun(dd, DE.fl + 1, 'manual');
    admMsg(`Testando o andar ${DE.fl + 1}. Abra o editor de novo para continuar.`);
  };
  q('#deSave').onclick = () => {
    if (!validateDun().ok) return;
    saveDunLS(dunObj());
    q('#deOut').innerHTML =
      '<p class="rew">Salvo neste navegador! Já vale na janela de Dungeons. Para ficar no código, use "Gerar código".</p>';
  };
  q('#deCode').onclick = () => {
    const dd = dunObj();
    q('#deOut').innerHTML = codeBox(
      dunCode(dd),
      'Cole este bloco em client/src/dados/dungeons/dungeons.js: substitua o bloco antigo desta dungeon (mesmo id) ou cole antes da linha "];" se for nova.',
    );
    bindCopy(q('#deOut'));
  };
  q('#deDel').onclick = () => {
    lsSet(
      ADM_LS.d,
      lsGet(ADM_LS.d, []).filter(x => x.id !== d.id),
    );
    q('#deOut').innerHTML =
      '<p class="mut">Edição removida deste navegador. Recarregue a página para voltar ao original.</p>';
  };
  q('#deClose').onclick = () => {
    $('dunEd').hidden = true;
  };
  const cell = e => {
    const r = cv.getBoundingClientRect();
    return [Math.floor(((e.clientX - r.left) / r.width) * W), Math.floor(((e.clientY - r.top) / r.height) * H)];
  };
  cv.oncontextmenu = e => e.preventDefault();
  cv.onpointerdown = e => {
    e.preventDefault();
    cv.setPointerCapture(e.pointerId);
    snap();
    DE.edited[DE.fl] = true;
    const [x, y] = cell(e);
    DE.down = e.button === 2 ? '#' : DE.tile;
    DE.from = [x, y];
    if (DE.tool === 'fill') {
      floodFill(x, y, DE.down);
      DE.down = false;
    } else if (DE.tool === 'pen') paint(x, y, DE.down);
    drawDunEd();
  };
  cv.onpointermove = e => {
    if (!DE.down) return;
    const [x, y] = cell(e);
    if (DE.tool === 'pen') paint(x, y, DE.down);
    DE.hover = [x, y];
    drawDunEd();
  };
  cv.onpointerup = e => {
    if (DE.down && DE.tool === 'rect') {
      const [x, y] = cell(e),
        [x0, y0] = DE.from;
      for (let yy = Math.min(y0, y); yy <= Math.max(y0, y); yy++)
        for (let xx = Math.min(x0, x); xx <= Math.max(x0, x); xx++) paint(xx, yy, DE.down);
    }
    DE.down = false;
    DE.hover = null;
    drawDunEd();
    validateDun();
  };
}
function snap() {
  DE.undo.push(DEG.map(r => [...r]));
  if (DE.undo.length > 60) DE.undo.shift();
}
function paint(x, y, t) {
  const G = DEG,
    H = G.length,
    W = G[0].length;
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  if ((x === 0 || y === 0 || x === W - 1 || y === H - 1) && t !== '#' && t !== 'T') return;
  if ('PB'.includes(t))
    G.forEach(r =>
      r.forEach((c, i) => {
        if (c === t) r[i] = '.';
      }),
    );
  G[y][x] = t;
  DE.edited[DE.fl] = true;
}
function floodFill(x, y, t) {
  const G = DEG,
    src = G[y] && G[y][x];
  if (src == null || src === t) return;
  const st = [[x, y]];
  let n = 0;
  while (st.length && n < 20000) {
    const [a, b] = st.pop();
    if (!G[b] || G[b][a] !== src) continue;
    paint(a, b, t);
    n++;
    st.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]);
  }
}
function drawDunEd() {
  const cv = $('deCv');
  if (!cv) return;
  const g = cv.getContext('2d'),
    cs = DE.cs,
    G = DEG;
  G.forEach((r, y) =>
    r.forEach((c, x) => {
      g.fillStyle = TCOL[c] || '#000';
      g.fillRect(x * cs, y * cs, cs, cs);
      if (c !== '#' && c !== '.') {
        g.fillStyle = '#000';
        g.globalAlpha = 0.55;
        g.font = `900 ${Math.floor(cs * 0.7)}px sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(c, x * cs + cs / 2, y * cs + cs / 2 + 1);
        g.globalAlpha = 1;
      }
    }),
  );
  g.strokeStyle = 'rgba(255,255,255,.06)';
  for (let x = 0; x <= G[0].length; x++) {
    g.beginPath();
    g.moveTo(x * cs, 0);
    g.lineTo(x * cs, cv.height);
    g.stroke();
  }
  for (let y = 0; y <= G.length; y++) {
    g.beginPath();
    g.moveTo(0, y * cs);
    g.lineTo(cv.width, y * cs);
    g.stroke();
  }
  if (DE.down && DE.tool === 'rect' && DE.hover) {
    const [x0, y0] = DE.from,
      [x, y] = DE.hover;
    g.strokeStyle = '#fff';
    g.lineWidth = 2;
    g.strokeRect(Math.min(x0, x) * cs, Math.min(y0, y) * cs, (Math.abs(x - x0) + 1) * cs, (Math.abs(y - y0) + 1) * cs);
  }
}
function validateMap(G, boss) {
  const cnt = c => G.flat().filter(x => x === c).length,
    msgs = [],
    ok = [];
  let pass = true;
  const chk = (cond, good, bad) => {
    if (cond) ok.push(good);
    else {
      msgs.push(bad);
      pass = false;
    }
  };
  chk(cnt('P') === 1, 'Tem um início (P)', 'Precisa de exatamente 1 início (P)');
  if (boss) chk(cnt('B') === 1, 'Tem o chefe (B)', 'O andar do chefe precisa de 1 chefe (B)');
  chk(cnt('X') >= 1, 'Tem saída (X)', 'Coloque pelo menos 1 saída (X)');
  chk(cnt('m') >= 3, `${cnt('m')} pontos de monstro`, 'Coloque pelo menos 3 pontos de monstro (m)');
  let p = null;
  G.forEach((r, y) =>
    r.forEach((c, x) => {
      if (c === 'P') p = [x, y];
    }),
  );
  if (p) {
    const seen = new Set([p.join()]),
      st = [p];
    const walk = c => !'#T~bco'.includes(c);
    while (st.length) {
      const [x, y] = st.pop();
      for (const [dx, dy] of D4) {
        const k = x + dx + ',' + (y + dy);
        if (seen.has(k) || !G[y + dy] || !walk(G[y + dy][x + dx] ?? '#')) continue;
        seen.add(k);
        st.push([x + dx, y + dy]);
      }
    }
    const un = [];
    G.forEach((r, y) =>
      r.forEach((c, x) => {
        if ('mBX'.includes(c) && !seen.has(x + ',' + y)) un.push(c);
      }),
    );
    chk(
      !un.length,
      'Tudo alcançável a partir do início',
      `${un.length} ponto(s) (${[...new Set(un)].join(', ')}) não dá para alcançar`,
    );
  }
  return { pass, ok, msgs };
}
function validateDun() {
  const d = DE.d,
    v = validateMap(DEG, DE.fl === FLOORS_PER - 1);
  let pass = v.pass;
  const extra = [];
  if (!d.monstros.length) {
    pass = false;
    extra.push('Escolha pelo menos 1 monstro da dungeon');
  }
  if (!/^[a-z0-9_]+$/.test(d.id)) {
    pass = false;
    extra.push('O id só pode ter letras minúsculas, números e _');
  }
  DE.grids.forEach((g, i) => {
    if (i !== DE.fl && DE.edited[i] && !validateMap(g, i === FLOORS_PER - 1).pass) {
      pass = false;
      extra.push(`O andar ${i + 1} tem problemas no mapa`);
    }
  });
  const el = $('deVal');
  if (el)
    el.innerHTML = [
      ...v.ok.map(t => `<div class="ok">✓ ${t}</div>`),
      ...v.msgs.map(t => `<div class="bad">✗ ${t}</div>`),
      ...extra.map(t => `<div class="bad">✗ ${t}</div>`),
    ].join('');
  return { ok: pass };
}
function dunObj() {
  const d = DE.d,
    andares = d.andares.map((a, i) => {
      const o = { ...a };
      delete o.mapa;
      if (i > 0 && DE.edited[i]) o.mapa = DE.grids[i].map(r => r.join(''));
      return o;
    });
  while (andares.length && !Object.keys(andares[andares.length - 1]).length) andares.pop();
  const o = {
    ...d,
    nivel: +d.nivel,
    nivelPorAndar: +d.nivelPorAndar,
    killsPorAndar: +d.killsPorAndar,
    maxMonstros: +d.maxMonstros,
    mapa: DE.grids[0].map(r => r.join('')),
    andares,
  };
  if (!andares.length) delete o.andares;
  return o;
}
function dunCode(d) {
  const q = s => String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"'),
    mapa = m => `[\n${m.map(r => `      '${r}',`).join('\n')}\n    ]`;
  const an = (d.andares || [])
    .map((a, i) => {
      const p = [];
      for (const k of ['nome', 'nivel', 'forca', 'kills', 'chefe'])
        if (a[k] != null) p.push(`${k}: ${JSON.stringify(a[k])}`);
      if (a.monstros) p.push(`monstros: ${JSON.stringify(a.monstros)}`);
      if (a.deco) p.push(`deco: ${JSON.stringify(a.deco)}`);
      if (a.mobs && Object.keys(a.mobs).length) p.push(`mobs: ${JSON.stringify(a.mobs)}`);
      return `    /* andar ${i + 1} */ { ${p.join(', ')}${a.mapa ? `${p.length ? ', ' : ''}mapa: ${mapa(a.mapa).replace(/\n/g, '\n  ')}` : ''} },`;
    })
    .join('\n');
  return `  {\n    id: '${d.id}', nome: "${q(d.nome)}", nivel: ${d.nivel}, tema: '${d.tema}', nivelPorAndar: ${d.nivelPorAndar}, killsPorAndar: ${d.killsPorAndar}, maxMonstros: ${d.maxMonstros},\n    monstros: ${JSON.stringify(d.monstros)}, chefe: '${d.chefe}',${d.evento ? `\n    evento: ${JSON.stringify(d.evento)},` : ''}${d.mobs && Object.keys(d.mobs).length ? `\n    mobs: ${JSON.stringify(d.mobs)},` : ''}\n    descricao: "${q(d.descricao || '')}",\n    mapa: ${mapa(d.mapa)},${an ? `\n    andares: [\n${an}\n    ],` : ''}\n  },`;
}

export {
  openDunEd,
  saveDunLS,
  dunCode,
  TCOL,
  paint,
  floodFill,
  snap,
  DE,
  TILES,
  validateMap,
  renderDunEd,
  dunObj,
  validateDun,
  drawDunEd,
};
export function $set_renderDunEd(v) {
  return (renderDunEd = v);
}
export function $set_drawDunEd(v) {
  return (drawDunEd = v);
}
