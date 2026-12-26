import './lojas.js'; // ordem de carga
import { T, $, clamp, esc, ri } from '../../core/util.js';
import { CLASSES } from '../../dados/classes/base.js';
import { QUESTS } from '../../dados/chefes.js';
import { SHOP_LS, shopOverrides, getShop, shopIds } from '../../dados/lojas.js';
import { FLOORS } from '../../dados/pisos.js';
import {
  A,
  MAP,
  MONS,
  NPCE,
  vw,
  camX,
  vh,
  camY,
  zoom,
  P,
  PET,
  $set_MONS,
  CITIZ,
  $set_CITIZ,
  $set_NPCE,
  $set_MAP,
} from '../../core/estado.js';
import { audioScene, MUSIC_LIST } from '../../motor/audio.js';
import { defaultLook } from '../../motor/personagem/aparencia.js';
import { drawSprite } from '../../motor/personagem/sprites.js';
import { objBox, drawObj, chaoObj, objSrc, objFoot, luzesObj, allObjNames } from '../../motor/desenho/objetos.js';
import { FLOOR_LIST, dirtyTiles, texPiso, texXY, buildCityMini } from '../../motor/desenho/chao.js';
import { estEnc, estDec, estPinta } from '../../motor/desenho/estradas.js';
import {
  cityFromMap,
  CITY_LS,
  zipObjs,
  cityOverrides,
  getCity,
  refreshAutoBlock,
  CITIES,
  npcSprite,
  buildCityMap,
} from '../../jogo/mundo/cidades.js';
import { CIDADE_INICIAL } from '../../jogo/mundo/valdoria-principal.js';
import { pos, isBlk, ent } from '../../jogo/mundo/mapas.js';
import { enterCity, findFreeTile } from '../../jogo/mundo/viagem.js';
import { makeDummy, spawnDummies } from '../../jogo/combate/fantoches.js';
import { cv, $set_area } from '../../motor/desenho/quadro.js';
import { typing } from '../../motor/controles.js';
import { uiCloseAll, openWin } from '../../interface/base.js';
import { alertWin } from '../../interface/entrada/personagens.js';
import { uiMapChanged } from '../../interface/hud/hud.js';
import { NPC_FN } from '../../interface/janelas/npc.js';
import { admMsg, need, isAdm } from '../base.js';
import { bindCopy, codeBox } from './monstros.js';
import { DL, renderDunLive } from './dungeon-no-mapa.js';
import { openShopEditor } from './lojas.js';
import { bloqDraw, bloqUp, bloqPinta, bloqDown, bloqBind, bloqHtml } from './cidade-bloqueios.js';
import {
  ceEstDraw,
  ceNovoGira,
  ceEstUp,
  ceEstMove,
  ceEstDown,
  dlGuarda,
  ceObjBind,
  ceEstBind,
  ceEstHtml,
  ceObjHtml,
  dlDeco,
} from './mapa.js';
import { NPC_MOD, npcFig, npcGira, npcNovo, npcPartesBind, npcGalBind, npcGaleria, npcPartes } from './npcs.js';
/* =====================================================================
   EDITOR DA CIDADE — edita a cidade onde você está, ao vivo.
   Abas: Objetos · Estradas · Piso · Mapa · NPCs · Luzes · Portais · Coleta · Cidade
   Atalhos com um objeto selecionado: setas movem (Shift = 1 quadro),
   F espelha, R gira, + e − mudam o tamanho, Delete apaga,
   Ctrl+D duplica, Ctrl+Z desfaz.
   ===================================================================== */
const CE = {
  on: false,
  tab: 'obj',
  tool: 'colocar',
  spr: 'oak',
  cat: 'tudo',
  find: '',
  blk: true,
  sel: null,
  drag: null,
  hov: null,
  undo: [],
  floor: 'grama',
  brush: 1,
  ftool: 'pen',
  fdown: null,
  col: false,
  npc: null,
  light: { r: 160, c: '#ffc882', n: 1 },
  node: 'erva',
  grow: 10,
  fill: 'grama',
  est: 'antiga',
  etam: 2,
  eft: 'pen',
};
const OBJ_CATS = {
  tudo: 'Tudo',
  novas: 'Peças novas',
  casas: 'Casas e prédios',
  castelo: 'Castelos e muralhas',
  muros: 'Muros, cercas e pontes',
  estatuas: 'Estátuas',
  luzes: 'Luzes (já acendem)',
  enfeites: 'Enfeites da cidade',
  chao: 'Enfeites de chão',
  arvores: 'Árvores',
  plantas: 'Plantas e flores',
  mercado: 'Mercado e carroças',
  moveis: 'Móveis e objetos',
  salao: 'Salão do rei',
  ruinas: 'Ruínas',
  porto: 'Porto',
  neve: 'Neve',
  campo: 'Campo',
  pedras: 'Pedras',
  dungeon: 'Dungeon (cristais, ossos…)',
  natal: 'Natal',
};
const OBJ_NOME = {
  house: 'casa',
  temple: 'templo',
  tent: 'barraca',
  well: 'poço',
  fountain: 'fonte',
  oak: 'carvalho',
  pine: 'pinheiro',
  tall: 'árvore alta',
  big: 'árvore grande',
  maple: 'árvore gigante',
  apple: 'macieira',
  cherry: 'cerejeira',
  bush: 'arbusto',
  flowering: 'arbusto com flor',
  tgrass: 'capim alto',
  mixed: 'planta',
  planted: 'canteiro',
  potted: 'vaso',
  stall: 'banca',
  crates: 'caixas',
  carts: 'carroça',
  barrels: 'barril',
  hay: 'feno',
  boulder: 'rocha',
  rcluster: 'pedras',
  mboulder: 'rocha com musgo',
  lamp: 'poste',
  bench: 'banco',
  banner: 'estandarte',
  column: 'coluna',
  brazier: 'braseiro',
  chest: 'baú',
  fence: 'cerca',
  rowboat: 'barco',
  urn: 'urna',
  lion: 'leão',
  goddess: 'deusa',
  sword: 'espada gigante',
  anvil: 'bigorna',
  stove: 'forno',
  cauldron: 'caldeirão',
  bones: 'ossos',
  web: 'teia',
  mush: 'cogumelo',
  spike: 'espinhos',
  fbed: 'canteiro de flores',
  sfbed: 'canteiro pequeno',
  xtree: 'árvore de natal',
  beds: 'horta',
  wreath: 'guirlanda',
  holly: 'azevinho',
  pillar: 'pilar com fogo',
  portal: 'portal',
  sconce: 'tocha de parede',
  sdragon: 'dragão de pedra',
  gcry: 'cristal verde',
  bcry: 'cristal azul',
  pcry: 'cristal roxo',
  rcry: 'cristal vermelho',
  grcry: 'cristal',
};
const objNome = n => {
  if (n[0] === 'x' && A.nome9 && A.nome9[n.slice(2)]) return A.nome9[n.slice(2)];
  const k = n.replace(/^[dx]:/, ''),
    b = k.replace(/[0-9]*[A-Z]?$/, '');
  return OBJ_NOME[b] || OBJ_NOME[k] || k.replace(/^ch_/, '').replace(/_/g, ' ');
};
function objCat(n) {
  if (n.startsWith('x:') && A.grupoObj[n.slice(2)]) return A.grupoObj[n.slice(2)];
  if (n.startsWith('d:')) return 'dungeon';
  if (/^(lamp|pillar|brazier)/.test(n)) return 'luzes';
  if (/^fence/.test(n)) return 'muros';
  if (/^(house|temple|tent|well|fountain|portal)/.test(n)) return 'casas';
  if (/^(oak|pine|tall|big|maple|apple|cherry)/.test(n)) return 'arvores';
  if (/^(flower|bush|tgrass|mixed|planted|potted)/.test(n)) return 'plantas';
  if (/^(stall|crates|carts|barrels|hay|sack)/.test(n)) return 'mercado';
  if (/^(boulder|rcluster|mboulder|rock)/.test(n)) return 'pedras';
  if (/^(xtree|holly|wreath|present|snowman|candy)/.test(n)) return 'natal';
  return 'moveis';
}
async function openCityEd() {
  if (!isAdm() || !need()) return;
  uiCloseAll();
  if (!MAP || MAP.kind !== 'city' || MAP.inside) await enterCity();
  CE.on = true;
  CE.sel = null;
  $('cityEd').hidden = false;
  $('hud').classList.add('ed-on');
  renderCityEd();
  admMsg(`Editor da cidade ligado em ${MAP.def.nome}. Ande com WASD: no editor você passa por cima de tudo.`);
}
function closeCityEd() {
  CE.on = false;
  CE.sel = null;
  $('cityEd').hidden = true;
  $('cityEd').innerHTML = '';
  $('hud').classList.remove('ed-on');
}
/* algo mudou nos objetos: refaz luzes, portas e minimapa */
function ceMudou() {
  MAP.doors = null;
  MAP._fx = null;
  luzesObj(MAP);
  if (MAP.kind === 'city') buildCityMini(MAP);
  else if (DL.on) dlGuarda();
}
/* ---------- desfazer e recarregar ---------- */
function ceSnap() {
  if (DL.on) {
    DL.und.push(JSON.stringify(dlDeco()));
    if (DL.und.length > 40) DL.und.shift();
    return;
  }
  CE.undo.push(JSON.stringify(cityFromMap(MAP)));
  if (CE.undo.length > 30) CE.undo.shift();
  const b = $('ceUndo');
  if (b) b.disabled = false;
}
function ceReload(def, sx = 0, sy = 0) {
  const px = P.x + sx,
    py = P.y + sy;
  $set_MAP(buildCityMap(def));
  $set_NPCE(MAP.npcs.map(n => ent({ kind: 'n', ...n, spr: npcSprite(n), n: n.n, role: n.r })));
  $set_CITIZ(
    CITIZ.filter(c => !isBlk(c.x + sx, c.y + sy)).map(c => {
      c.x += sx;
      c.y += sy;
      c.fx = c.x;
      c.fy = c.y;
      return c;
    }),
  );
  const f = findFreeTile([clamp(px, 0, MAP.W - 1), clamp(py, 0, MAP.H - 1)]) || MAP.start;
  P.x = P.fx = f[0];
  P.y = P.fy = f[1];
  P.moving = false;
  P.path = null;
  if (PET) {
    PET.x = PET.fx = P.x;
    PET.y = PET.fy = P.y;
  }
  $set_area('');
  CE.sel = null;
  uiMapChanged();
}
function ceUndo() {
  const s = CE.undo.pop();
  CE.bqs = null;
  if (s) {
    ceReload(JSON.parse(s));
    renderCityEd();
  }
}
/* ---------- painel ---------- */
function renderCityEd() {
  if (DL.on) {
    renderDunLive();
    return;
  }
  const tabs = [
    ['obj', 'Objetos'],
    ['est', 'Estradas'],
    ['piso', 'Piso'],
    ['mapa', 'Mapa'],
    ['bloq', 'Bloqueios'],
    ['npc', 'NPCs'],
    ['luz', 'Luzes'],
    ['portal', 'Portais'],
    ['coleta', 'Coleta'],
    ['fant', 'Fantoches'],
    ['cidade', 'Cidade'],
  ];
  let body = '';
  if (CE.tab === 'obj') {
    body = ceObjHtml();
  } else if (CE.tab === 'est') {
    body = ceEstHtml();
  } else if (CE.tab === 'piso') {
    body = `<div class="modes2"><button data-ft="pen" aria-pressed="${CE.ftool === 'pen'}">Pincel</button><button data-ft="rect" aria-pressed="${CE.ftool === 'rect'}">Retângulo</button><button data-ft="fill" aria-pressed="${CE.ftool === 'fill'}">Balde</button></div>
    <div class="tools">Tamanho do pincel ${[1, 2, 3, 5, 9].map(b => `<button data-br="${b}" aria-pressed="${CE.brush === b}">${b}</button>`).join('')}</div>
    <div class="fpal"><button data-fl="" aria-pressed="${CE.floor === ''}" class="er">Apagar piso</button>${FLOOR_LIST.map(f => `<button data-fl="${f.id}" aria-pressed="${CE.floor === f.id}" title="${esc(f.n)}"><canvas width="40" height="40" data-fth="${f.id}"></canvas><small>${esc(f.n)}</small></button>`).join('')}</div>
    <p class="mut">Pinte no mapa. Água e lava não dão para andar. "Apagar piso" tira também a estrada que estiver em cima. As estradas de borda natural ficam na aba Estradas.</p>`;
  } else if (CE.tab === 'mapa') {
    body = `<p>Tamanho: <b>${MAP.W} × ${MAP.H}</b> quadros</p><div class="tools"><label>Quadros <input id="ceGrow" type="number" min="1" max="60" value="${CE.grow}" style="width:70px"></label><label>Piso novo <select id="ceFill"><option value="">vazio</option>${FLOOR_LIST.map(f => `<option value="${f.id}" ${CE.fill === f.id ? 'selected' : ''}>${esc(f.n)}</option>`).join('')}</select></label></div>
    <div class="grow"><span></span><button data-gr="top:1">⬆ Aumentar</button><span></span><button data-gr="left:1">⬅ Aumentar</button><b>Mapa</b><button data-gr="right:1">Aumentar ➡</button><span></span><button data-gr="bottom:1">⬇ Aumentar</button><span></span></div>
    <div class="grow sm"><span></span><button data-gr="top:-1">cortar em cima</button><span></span><button data-gr="left:-1">cortar esquerda</button><span></span><button data-gr="right:-1">cortar direita</button><span></span><button data-gr="bottom:-1">cortar embaixo</button><span></span></div>
    <label class="sel"><input type="checkbox" id="ceEdge" ${CE.edge !== false ? 'checked' : ''}> ao aumentar, abrir a borda antiga (tira as árvores e pedras que fechavam o caminho)</label>
    <label class="sel"><input type="checkbox" id="ceCol" ${CE.col ? 'checked' : ''}> Pintar colisão (vermelho = não dá para andar)</label><p class="mut">Com a colisão ligada, clique e arraste no mapa para marcar ou desmarcar.</p>`;
  } else if (CE.tab === 'bloq') {
    body = bloqHtml();
  } else if (CE.tab === 'npc') {
    const list = MAP.def.npcs || [],
      n = CE.npc ? list.find(q => q.id === CE.npc) : null,
      lk = n && (n.look || {});
    const pt = n && npcPartes(n);
    body = CE.nadd
      ? npcGaleria()
      : `<input id="ceNq" placeholder="Buscar NPC…" value="${esc(CE.nq || '')}"><p class="mut">Arraste o NPC no mapa, ou escolha aqui e clique no lugar novo. Vale para todos.</p><div class="nlist">${list.map(q => `<button data-np="${q.id}" aria-pressed="${CE.npc === q.id}">${esc(q.n)}<small>${esc(q.r || '')}</small></button>`).join('')}</div><div class="acts" style="margin:4px 0"><button class="gbtn" id="ceNpcNew">+ Adicionar NPC</button></div>
    ${
      n
        ? `<p class="mut">Clique no mapa para mudar ${esc(n.n)} de lugar. Tecla R vira.</p><div class="af1">${pt.vira}<label>Nome<input data-nf="n" value="${esc(n.n)}"></label><label>Título<input data-nf="r" value="${esc(n.r || '')}"></label>
      <label>Função<select data-nf="fn">${Object.entries(NPC_FN)
        .map(([k, v]) => `<option value="${k}" ${(n.fn || '') === k ? 'selected' : ''}>${v[0]}</option>`)
        .join('')}<option value="" ${!n.fn ? 'selected' : ''}>a original</option></select></label>
      ${
        n.fn === 'loja'
          ? `<label>Loja<select data-nf="shop">${shopIds()
              .map(
                id =>
                  `<option value="${id}" ${(n.shop || 'suprimentos') === id ? 'selected' : ''}>${esc(getShop(id).n)}</option>`,
              )
              .join(
                '',
              )}</select></label><div class="acts"><button class="gbtn" id="ceShopEd">Editar produtos e preços</button><button class="sbtn" id="ceShopNew">+ Loja nova para este NPC</button></div>`
          : ''
      }
      <label>Falas (uma por linha)<textarea data-nf="fala">${esc((n.fala || []).join('\n'))}</textarea></label>
      <label>Visual<select data-lk="cls">${n.look ? '' : '<option value="">o original</option>'}${Object.entries(
        CLASSES,
      )
        .map(([k, c]) => `<option value="${k}" ${lk.cls === k ? 'selected' : ''}>${c.nome}</option>`)
        .join('')}</select></label>
      ${pt.traje}${
        n.look
          ? `<label>Pele<select data-lk="tone">${A.meta.tones.map(t => `<option ${lk.tone === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label>Cabelo<select data-lk="hair">${A.meta.hair[CLASSES[lk.cls].bt].map(h => `<option ${lk.hair === h ? 'selected' : ''}>${h}</option>`).join('')}</select></label>
      <div class="tools">${[
        ['hairC', 'Cabelo'],
        ['chestC', 'Roupa'],
        ['legsC', 'Calça'],
        ['feetC', 'Sapato'],
        ['accC', 'Detalhe'],
      ]
        .map(([k, l]) => `<label>${l}<input type="color" data-lk="${k}" value="${lk[k] || '#888888'}"></label>`)
        .join('')}</div>`
          : ''
      }
      ${pt.resto}<div class="acts"><button class="sbtn" id="nrD">Duplicar</button><button class="gbtn red" id="ceNpcDel">Remover NPC</button></div></div>`
        : '<p class="mut">Escolha um NPC da lista.</p>'
    }`;
  } else if (CE.tab === 'luz') {
    body = `<p class="mut">Clique para criar uma luz. Shift + clique apaga a luz mais perto.</p><div class="tools"><label>Cor <input type="color" id="ceLc" value="${CE.light.c}"></label><label>Tamanho <input type="range" id="ceLr" min="60" max="400" value="${CE.light.r}"></label></div><label class="sel"><input type="checkbox" id="ceLn" ${CE.light.n ? 'checked' : ''}> acende só de noite</label><label class="sel"><input type="checkbox" id="ceLf"> chama tremendo</label>`;
  } else if (CE.tab === 'portal') {
    body = `<p class="mut">Clique no mapa para colocar. Shift + clique apaga o portal mais perto.</p><div class="modes2"><button data-pt="cidade" aria-pressed="${CE.pt !== 'dung'}">Portal das Cidades</button><button data-pt="dung" aria-pressed="${CE.pt === 'dung'}">Portal de Dungeons</button></div>${MAP.qp ? `<p>Portais das quests (escolha e clique no lugar novo):</p><div class="chips">${MAP.qp.map(p => `<button data-qpm="${p.q}" aria-pressed="${CE.qpm === p.q}">${esc(QUESTS[p.q].n)}</button>`).join('')}</div>` : ''}${MAP.saidas ? `<p>Saídas para a estrada (escolha e clique no lugar novo):</p><div class="chips">${MAP.saidas.map(s => `<button data-sdm="${s.r}" aria-pressed="${CE.sdm === s.r}">${esc(s.n)}</button>`).join('')}</div>` : ''}<p>Portais aqui: <b>${MAP.portals.length}</b> de cidades${MAP.portal ? ' · 1 de dungeons' : ''}</p>`;
  } else if (CE.tab === 'fant') {
    const L = MONS.filter(m => m.dummy);
    body = `<p class="mut">Clique num fantoche para pegar e clique no chão para soltar no lugar novo. Clique no chão (sem nada pego) para criar um. Shift + clique apaga.</p><p>Fantoches aqui: <b>${L.length}</b>${CE.fsel ? ' · <b style="color:#ffd166">um fantoche pego, clique onde quer colocar</b>' : ''}</p>
    <div class="acts"><button class="sbtn" id="ceFClr">Tirar todos</button><button class="sbtn" id="ceFDef">Voltar ao padrão</button></div>`;
  } else if (CE.tab === 'coleta') {
    body = `<p class="mut">Clique para colocar um ponto de coleta. Shift + clique apaga.</p><div class="modes2">${[
      ['erva', 'Ervas'],
      ['min', 'Minério'],
      ['pesca', 'Pesca'],
      ['horta', 'Canteiro'],
    ]
      .map(([k, n]) => `<button data-nd="${k}" aria-pressed="${CE.node === k}">${n}</button>`)
      .join('')}</div>`;
  } else {
    const d = MAP.def;
    body = `<div class="af1"><label>Nome<input data-cf="nome" value="${esc(d.nome)}"></label><label>Subtítulo<input data-cf="sub" value="${esc(d.sub || '')}"></label><label>Descrição<textarea data-cf="desc">${esc(d.desc || '')}</textarea></label>
      <label>Nível para viajar<input data-cf="nivel" type="number" value="${d.nivel || 1}"></label><label>Música<select data-cf="musica">${MUSIC_LIST.map(m => `<option ${d.musica === m ? 'selected' : ''}>${m}</option>`).join('')}</select></label>
      <label>Clima<select data-cf="clima">${[
        ['auto', 'automático'],
        ['limpo', 'sempre limpo'],
        ['chuva', 'sempre chuva'],
        ['neve', 'sempre neve'],
      ]
        .map(([k, n]) => `<option value="${k}" ${d.clima === k ? 'selected' : ''}>${n}</option>`)
        .join('')}</select></label>
      <label>Cor da noite<input type="color" data-cf="amb" value="${'#' + (d.amb || [14, 16, 40]).map(v => v.toString(16).padStart(2, '0')).join('')}"></label><label>Cidadãos passeando<input data-cf="cidadaos" type="number" min="0" max="12" value="${d.cidadaos ?? 6}"></label></div>
      <div class="acts"><button class="sbtn" id="ceStart">Início = onde estou</button><button class="sbtn" id="ceNew">+ Criar cidade nova</button>${CITIES[d.id] || d.id === 'aurora' ? '' : '<button class="gbtn red" id="ceDelCity">Excluir esta cidade</button>'}</div>`;
  }
  $('cityEd').innerHTML =
    `<div class="ceh"><b>Editor · ${esc(MAP.def.nome)}</b><button class="sbtn" id="ceExit" aria-label="Fechar editor">✕</button></div><div class="ctabs">${tabs.map(([k, n]) => `<button data-tab="${k}" aria-pressed="${CE.tab === k}">${n}</button>`).join('')}</div><div class="cebody">${body}</div>
  <div class="acts cefoot"><button class="gbtn" id="ceSave">Salvar</button><button class="sbtn" id="ceUndo" ${CE.undo.length ? '' : 'disabled'}>Desfazer</button><button class="sbtn" id="ceCode">Gerar código</button><button class="sbtn" id="ceReset">Original</button></div>`;
  bindCityEd();
}
function bindCityEd() {
  const R = $('cityEd'),
    q = s => R.querySelector(s),
    all = (s, f) => R.querySelectorAll(s).forEach(f);
  all(
    '[data-tab]',
    b =>
      (b.onclick = () => {
        CE.tab = b.dataset.tab;
        CE.sel = null;
        renderCityEd();
      }),
  );
  q('#ceExit').onclick = closeCityEd;
  q('#ceUndo').onclick = ceUndo;
  q('#ceSave').onclick = () => {
    const d = cityFromMap(MAP),
      ov = cityOverrides();
    ov[d.id] = zipObjs(d);
    try {
      localStorage.setItem(CITY_LS, JSON.stringify(ov));
      CE.saved = JSON.stringify(d);
      admMsg(window.ONLINE ? `Enviando ${d.nome} para o servidor…` : `${d.nome} salva neste navegador.`);
    } catch (e) {
      admMsg('Sem espaço para salvar no navegador. Use "Gerar código".', 'r');
    }
  };
  q('#ceCode').onclick = () => {
    const d = cityFromMap(MAP);
    openWin(
      'Código da cidade',
      codeBox(
        `/* ${d.nome} — gerado no modo ADM */\nregisterCity(${JSON.stringify(zipObjs(d))});\n`,
        `Crie (ou substitua) o arquivo <b>js/data/cities/${d.id}.js</b> com este código${CITIES[d.id] || d.id === 'aurora' ? '' : ' e adicione a linha &lt;script src="js/data/cities/' + d.id + '.js"&gt; no index.html, junto das outras cidades'}.`,
      ),
      { after: bindCopy },
    );
  };
  q('#ceReset').onclick = () => {
    const ov = cityOverrides();
    delete ov[MAP.id];
    localStorage.setItem(CITY_LS, JSON.stringify(ov));
    ceReload(getCity(MAP.id));
    admMsg('Cidade voltou ao original do código.');
    renderCityEd();
  };
  if (CE.tab === 'est') ceEstBind(R);
  if (CE.tab === 'obj') {
    ceObjBind(R);
  }
  if (CE.tab === 'piso') {
    all(
      '[data-ft]',
      b =>
        (b.onclick = () => {
          CE.ftool = b.dataset.ft;
          renderCityEd();
        }),
    );
    all(
      '[data-br]',
      b =>
        (b.onclick = () => {
          CE.brush = +b.dataset.br;
          renderCityEd();
        }),
    );
    all(
      '[data-fl]',
      b =>
        (b.onclick = () => {
          CE.floor = b.dataset.fl;
          all('[data-fl]', x => x.setAttribute('aria-pressed', x === b));
        }),
    );
    all('[data-fth]', c => {
      const f = FLOORS[c.dataset.fth],
        [u, v] = texXY(f, 0, 0);
      texPiso(c.getContext('2d'), f, u, v, 96, 96, 0, 0, 40, 40);
    });
  }
  if (CE.tab === 'mapa') {
    q('#ceGrow').onchange = e => (CE.grow = clamp(+e.target.value || 1, 1, 60));
    q('#ceFill').onchange = e => (CE.fill = e.target.value);
    q('#ceEdge').onchange = e => (CE.edge = e.target.checked);
    q('#ceCol').onchange = e => {
      CE.col = e.target.checked;
    };
    all(
      '[data-gr]',
      b =>
        (b.onclick = () => {
          const [side, sg] = b.dataset.gr.split(':');
          resizeCity(side, CE.grow * +sg, CE.fill);
          renderCityEd();
        }),
    );
  }
  if (CE.tab === 'bloq') bloqBind(R);
  if (CE.tab === 'npc' && CE.nadd) npcGalBind(R);
  else if (CE.tab === 'npc') {
    {
      const f = () =>
          all('[data-np]', b => (b.hidden = !b.textContent.toLowerCase().includes((CE.nq || '').toLowerCase()))),
        i = q('#ceNq');
      i.oninput = () => {
        CE.nq = i.value;
        f();
      };
      f();
      const s = q('.nlist [aria-pressed=true]');
      if (s) s.scrollIntoView({ block: 'nearest' });
    }
    all(
      '[data-np]',
      b =>
        (b.onclick = () => {
          CE.npc = b.dataset.np;
          renderCityEd();
        }),
    );
    q('#ceNpcNew').onclick = () => {
      CE.nadd = 1;
      CE.nmod = 0;
      CE.ndir = 0;
      renderCityEd();
    };
    const npcEdit = fn => {
      ceSnap();
      const d = cityFromMap(MAP),
        n = d.npcs.find(q => q.id === CE.npc);
      fn(n, d);
      if (n && n.look) delete A.lpc['look:' + n.id];
      ceReload(d);
      renderCityEd();
    };
    npcPartesBind(R, npcEdit);
    all(
      '[data-nf]',
      i =>
        (i.onchange = () =>
          npcEdit(n => {
            const k = i.dataset.nf;
            if (k === 'fala')
              n.fala = i.value
                .split('\n')
                .map(s => s.trim())
                .filter(Boolean);
            else if (k === 'fn' && !i.value) delete n.fn;
            else n[k] = i.value;
          })),
    );
    all(
      '[data-lk]',
      i =>
        (i.onchange = () =>
          npcEdit(n => {
            const k = i.dataset.lk;
            if (k === 'cls' && !i.value) {
              delete n.look;
              return;
            }
            n.look = n.look || { ...defaultLook(i.value), cls: i.value, hat: false };
            if (k === 'of') {
              if (i.value) n.look.of = i.value;
              else delete n.look.of;
            } else if (k === 'cls') {
              delete n.look.of;
              n.look = { ...defaultLook(i.value), ...n.look, cls: i.value, hair: A.meta.hair[CLASSES[i.value].bt][0] };
            } else n.look[k] = i.value;
          })),
    );
    if (q('#ceShopEd'))
      q('#ceShopEd').onclick = () => {
        const n = (MAP.def.npcs || []).find(x => x.id === CE.npc);
        openShopEditor(n.shop || 'suprimentos');
      };
    if (q('#ceShopNew'))
      q('#ceShopNew').onclick = () => {
        const id = 'loja_' + CE.npc;
        const o = shopOverrides();
        if (!o[id]) {
          o[id] = {
            n: 'Loja de ' + ((MAP.def.npcs || []).find(x => x.id === CE.npc) || {}).n,
            fala: 'Dê uma olhada!',
            itens: [],
          };
          localStorage.setItem(SHOP_LS, JSON.stringify(o));
        }
        npcEdit(n => (n.shop = id));
        openShopEditor(id);
      };
    if (q('#ceNpcDel'))
      q('#ceNpcDel').onclick = () =>
        npcEdit((n, d) => {
          d.npcs = d.npcs.filter(x => x.id !== CE.npc);
          CE.npc = null;
        });
  }
  if (CE.tab === 'luz') {
    q('#ceLc').oninput = e => (CE.light.c = e.target.value);
    q('#ceLr').oninput = e => (CE.light.r = +e.target.value);
    q('#ceLn').onchange = e => (CE.light.n = e.target.checked ? 1 : 0);
    q('#ceLf').onchange = e => (CE.light.f = e.target.checked ? 1 : 0);
  }
  if (CE.tab === 'portal') {
    all(
      '[data-sdm]',
      b =>
        (b.onclick = () => {
          CE.sdm = CE.sdm === b.dataset.sdm ? '' : b.dataset.sdm;
          renderCityEd();
        }),
    );
    all(
      '[data-pt]',
      b =>
        (b.onclick = () => {
          CE.pt = b.dataset.pt;
          CE.qpm = '';
          CE.sdm = '';
          renderCityEd();
        }),
    );
    all(
      '[data-qpm]',
      b =>
        (b.onclick = () => {
          CE.qpm = CE.qpm === b.dataset.qpm ? '' : b.dataset.qpm;
          renderCityEd();
        }),
    );
  }
  if (CE.tab === 'fant') {
    q('#ceFClr').onclick = () => {
      ceSnap();
      setDummies([]);
      renderCityEd();
    };
    q('#ceFDef').onclick = () => {
      ceSnap();
      delete MAP.def.fantoches;
      $set_MONS(MONS.filter(m => !m.dummy));
      spawnDummies(MAP.def);
      renderCityEd();
    };
  }
  if (CE.tab === 'coleta')
    all(
      '[data-nd]',
      b =>
        (b.onclick = () => {
          CE.node = b.dataset.nd;
          renderCityEd();
        }),
    );
  if (CE.tab === 'cidade') {
    all(
      '[data-cf]',
      i =>
        (i.onchange = () => {
          ceSnap();
          const k = i.dataset.cf;
          let v = i.value;
          if (k === 'nivel' || k === 'cidadaos') v = Math.max(0, +v || 0);
          if (k === 'amb') v = [1, 3, 5].map(j => parseInt(i.value.slice(j, j + 2), 16));
          MAP.def[k] = v;
          if (k === 'amb') MAP.amb = v;
          if (k === 'musica') audioScene();
          if (k === 'clima') MAP.clima = v;
        }),
    );
    q('#ceStart').onclick = () => {
      MAP.start = [P.x, P.y];
      admMsg('Ponto de início marcado.');
    };
    q('#ceNew').onclick = () => newCityDialog();
    if (q('#ceDelCity'))
      q('#ceDelCity').onclick = () => {
        const ov = cityOverrides(),
          id = MAP.id;
        delete ov[id];
        localStorage.setItem(CITY_LS, JSON.stringify(ov));
        closeCityEd();
        enterCity(null, CIDADE_INICIAL);
        admMsg('Cidade excluída deste navegador.');
      };
  }
}
const objNaCat = (n, k) => k === 'tudo' || (k === 'novas' ? n[0] === 'x' && !!A.nome9[n.slice(2)] : objCat(n) === k),
  semAc = s =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
function cePal() {
  const f = semAc(CE.find),
    names = allObjNames().filter(n => objNaCat(n, CE.cat) && (n.includes(f) || semAc(objNome(n)).includes(f)));
  const P2 = $('cePal');
  if (!P2) return;
  P2.innerHTML =
    names
      .map(
        n =>
          `<button data-sp="${n}" title="${esc(objNome(n))}" aria-pressed="${CE.spr === n}"><canvas width="84" height="84" data-th="${n}"></canvas><small>${esc(objNome(n))}</small></button>`,
      )
      .join('') || '<p class="mut">Nada encontrado.</p>';
  P2.querySelectorAll('canvas').forEach(c => {
    const S = objSrc(c.dataset.th);
    if (!S) return;
    const r = S.r,
      g = c.getContext('2d'),
      s = Math.min(84 / r[2], 84 / r[3], 2);
    g.imageSmoothingEnabled = s < 1;
    g.imageSmoothingQuality = 'high';
    g.drawImage(S.im, r[0], r[1], r[2], r[3], (84 - r[2] * s) / 2, (84 - r[3] * s) / 2, r[2] * s, r[3] * s);
  });
  P2.querySelectorAll('[data-sp]').forEach(
    b =>
      (b.onclick = () => {
        CE.spr = b.dataset.sp;
        CE.tool = 'colocar';
        CE.sel = null;
        renderCityEd();
      }),
  );
}
/* fantoches: grava a lista na cidade e recria os bonecos */
function setDummies(L) {
  MAP.def.fantoches = L;
  $set_MONS(MONS.filter(m => !m.dummy));
  for (const [x, y] of L) MONS.push(makeDummy(x, y));
}
/* ---------- operações em objetos ---------- */
function footSet(o, v) {
  for (const [x, y] of objFoot(o)) if (x >= 0 && y >= 0 && x < MAP.W && y < MAP.H) MAP.blk[y * MAP.W + x] = v;
}
function objChanged(o, fn) {
  const bk = o.bk;
  if (bk) footSet(o, 0);
  fn();
  o._b = null;
  if (bk) footSet(o, 1);
  ceMudou();
}
function objOp(op, v) {
  const o = CE.sel;
  if (!o) return;
  if (!['tint', 'ta', 'cl', 'sc'].includes(op)) ceSnap();
  if (op === 'fl') objChanged(o, () => (o.fl = o.fl ? 0 : 1));
  if (op === 'rot') objChanged(o, () => (o.rot = ((o.rot || 0) + 90) % 360));
  if (op === 'sm' || op === 'bg')
    objChanged(o, () => (o.sc = clamp(+((o.sc || 1) + (op === 'bg' ? 0.1 : -0.1)).toFixed(2), 0.3, 3)));
  if (op === 'tint') {
    o.tint = v;
    o.ta = o.ta ?? 0.6;
  }
  if (op === 'ta') o.ta = v;
  if (op === 'tm') o.tm = v === 'color' ? undefined : v;
  if (op === 'notint') {
    delete o.tint;
    delete o.ta;
    delete o.tm;
  }
  if (op === 'sc') objChanged(o, () => (o.sc = clamp(+v || 1, 0.3, 3)));
  if (op === 'up' || op === 'down') o.by = (o.by ?? objBox(o).foot) + (op === 'up' ? 6 : -6);
  if (op === 'blk') {
    if (o.bk) {
      footSet(o, 0);
      o.bk = 0;
    } else {
      o.bk = 1;
      footSet(o, 1);
    }
  }
  if (op === 'cl') o.cl = v;
  if (op === 'clx') delete o.cl;
  if (op === 'lz') {
    if (o.apagado) delete o.apagado;
    else o.apagado = 1;
  }
  if (op === 'dup') {
    const c = { ...o, x: o.x + T, by: o.by ?? objBox(o).foot, _b: null };
    MAP.objs.push(c);
    if (c.bk) footSet(c, 1);
    CE.sel = c;
  }
  if (op === 'del') {
    if (o.bk) footSet(o, 0);
    MAP.objs = MAP.objs.filter(q => q !== o);
    CE.sel = null;
    ceMudou();
  }
  o._b = null;
  luzesObj(MAP);
  if (DL.on) dlGuarda();
  if (!['tint', 'ta', 'cl', 'sc'].includes(op)) renderCityEd();
}
/* NPC embaixo do mouse */
const npcEm = (wx, wy) =>
  NPCE.filter(n => (MAP.def.npcs || []).some(q => q.id === n.id)).find(n => {
    const [x, y] = pos(n);
    return wx > x + 2 && wx < x + 30 && wy > y - 28 && wy < y + 34;
  });
/* o clique pega o que está desenhado: a parte transparente de uma árvore não esconde mais a casa atrás dela */
const PXC = document.createElement('canvas');
PXC.width = PXC.height = 3;
const PXG = PXC.getContext('2d', { willReadFrequently: true });
function objTocado(o, wx, wy) {
  const b = objBox(o);
  if (!(wx >= b.x && wx <= b.x + b.w && wy >= b.y && wy <= b.y + b.h)) return false;
  try {
    PXG.setTransform(1, 0, 0, 1, 0, 0);
    PXG.clearRect(0, 0, 3, 3);
    PXG.translate(1 - wx, 1 - wy);
    drawObj(PXG, o);
    const a = PXG.getImageData(0, 0, 3, 3).data;
    for (let i = 3; i < 36; i += 4) if (a[i] > 90) return true;
    return false;
  } catch (e) {
    return true;
  }
}
function objAt(wx, wy) {
  const k = o => (o.by ?? objBox(o).foot) - (chaoObj(o.s) ? 1e6 : 0);
  return (DL.on ? MAP.objs.filter(o => o.dc) : [...MAP.objs])
    .sort((a, b) => k(b) - k(a))
    .find(o => objTocado(o, wx, wy));
}
function placeObj(tx, ty) {
  const S = objSrc(CE.spr);
  if (!S) return;
  ceSnap();
  const [, , rw, rh] = S.r,
    foot = (ty + 1) * T - 2;
  const ch = chaoObj(CE.spr),
    o = ch
      ? {
          s: CE.spr,
          x: Math.round(tx * T + 16 - rw / 2),
          y: Math.round(ty * T + 16 - rh / 2),
          by: Math.round(ty * T + 16 + rh / 2),
        }
      : { s: CE.spr, x: tx * T + 16 - Math.round(rw / 2), y: foot - rh, by: foot };
  if (DL.on) o.dc = 1;
  if (CE.novoSc && CE.novoSc !== 1) o.sc = CE.novoSc;
  if (CE.novoFl) o.fl = 1;
  if (CE.novoRot) o.rot = CE.novoRot;
  if (rh > 90 && !ch) o.occ = 1;
  if (CE.blk && objFoot(o).length) {
    o.bk = 1;
    footSet(o, 1);
  }
  MAP.objs.push(o);
  CE.sel = null;
  ceMudou();
}
/* ---------- piso ---------- */
function paintFloor(tx, ty, done) {
  const f = CE.floor ? FLOORS[CE.floor].i + 1 : 0,
    r = CE.brush,
    h = Math.floor((r - 1) / 2),
    tiles = [];
  for (let dy = 0; dy < r; dy++)
    for (let dx = 0; dx < r; dx++) {
      const x = tx - h + dx,
        y = ty - h + dy;
      if (x < 0 || y < 0 || x >= MAP.W || y >= MAP.H) continue;
      if (MAP.fl[y * MAP.W + x] !== f) {
        MAP.fl[y * MAP.W + x] = f;
        tiles.push([x, y]);
      }
    }
  if (!CE.floor) estPinta(MAP, (tx - h + r / 2) * T, (ty - h + r / 2) * T, r * 1.1, 0);
  if (tiles.length) {
    dirtyTiles(MAP, tiles);
    refreshAutoBlock(MAP);
  }
  if (done) floorDone();
}
function floorRect(x0, y0, x1, y1) {
  const f = CE.floor ? FLOORS[CE.floor].i + 1 : 0,
    tiles = [];
  for (let y = Math.max(0, Math.min(y0, y1)); y <= Math.min(MAP.H - 1, Math.max(y0, y1)); y++)
    for (let x = Math.max(0, Math.min(x0, x1)); x <= Math.min(MAP.W - 1, Math.max(x0, x1)); x++) {
      MAP.fl[y * MAP.W + x] = f;
      tiles.push([x, y]);
      if (!f)
        for (const [i, j] of [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ])
          MAP.es[(y * 2 + j) * MAP.W * 2 + x * 2 + i] = 0;
    }
  dirtyTiles(MAP, tiles);
  refreshAutoBlock(MAP);
  floorDone();
}
function floorFill(tx, ty) {
  const f = CE.floor ? FLOORS[CE.floor].i + 1 : 0,
    W = MAP.W,
    src = MAP.fl[ty * W + tx];
  if (src === f) return;
  const st = [[tx, ty]],
    tiles = [];
  while (st.length && tiles.length < 20000) {
    const [x, y] = st.pop();
    if (x < 0 || y < 0 || x >= W || y >= MAP.H || MAP.fl[y * W + x] !== src) continue;
    MAP.fl[y * W + x] = f;
    tiles.push([x, y]);
    st.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  MAP.chunks.clear();
  refreshAutoBlock(MAP);
  floorDone();
}
function floorDone() {
  MAP.water = (MAP.def.agua || []).slice();
  for (let i = 0; i < MAP.W * MAP.H; i++)
    if (MAP.fl[i] && FLOOR_LIST[MAP.fl[i] - 1].agua) MAP.water.push([i % MAP.W, (i / MAP.W) | 0]);
  ceMudou();
}
/* ---------- aumentar / cortar o mapa ---------- */
function resizeCity(side, n, fill) {
  if (!n) return;
  ceSnap();
  const d = cityFromMap(MAP),
    W = d.W,
    H = d.H,
    fc = fill ? FLOORS[fill].ch : ' ';
  const nw = side === 'left' || side === 'right' ? W + n : W,
    nh = side === 'top' || side === 'bottom' ? H + n : H;
  if (nw < 12 || nh < 10 || nw > 400 || nh > 400) {
    admMsg('Tamanho fora do limite (12 a 400 quadros).', 'r');
    CE.undo.pop();
    return;
  }
  const sx = side === 'left' ? n : 0,
    sy = side === 'top' ? n : 0;
  const row = (r, len, ch) => (r || '').padEnd(len, ' ');
  let piso = Array.from({ length: H }, (_, y) => row(d.piso[y], W)),
    bl = d.bloqueio.map(r => r.padEnd(W, '0'));
  if (side === 'left') {
    piso = piso.map(r => (n > 0 ? fc.repeat(n) + r : r.slice(-n)));
    bl = bl.map(r => (n > 0 ? '0'.repeat(n) + r : r.slice(-n)));
  }
  if (side === 'right') {
    piso = piso.map(r => (n > 0 ? r + fc.repeat(n) : r.slice(0, W + n)));
    bl = bl.map(r => (n > 0 ? r + '0'.repeat(n) : r.slice(0, W + n)));
  }
  if (side === 'top') {
    piso = n > 0 ? [...Array(n).fill(fc.repeat(W)), ...piso] : piso.slice(-n);
    bl = n > 0 ? [...Array(n).fill('0'.repeat(W)), ...bl] : bl.slice(-n);
  }
  if (side === 'bottom') {
    piso = n > 0 ? [...piso, ...Array(n).fill(fc.repeat(W))] : piso.slice(0, H + n);
    bl = n > 0 ? [...bl, ...Array(n).fill('0'.repeat(W))] : bl.slice(0, H + n);
  }
  if (n > 0 && CE.edge !== false) openEdge(d, side, n, nw, nh, bl);
  const px = sx * T,
    py = sy * T,
    inT = (x, y) => x >= 0 && y >= 0 && x < nw && y < nh;
  {
    const a = estDec(d.estrada, W, H),
      b = new Uint8Array(nw * 2 * nh * 2),
      ex = sx * 2,
      ey = sy * 2;
    for (let y = 0; y < H * 2; y++)
      for (let x = 0; x < W * 2; x++) {
        const X = x + ex,
          Y = y + ey;
        if (a[y * W * 2 + x] && X >= 0 && Y >= 0 && X < nw * 2 && Y < nh * 2) b[Y * nw * 2 + X] = a[y * W * 2 + x];
      }
    d.estrada = estEnc(b, nw, nh);
  } // as estradas acompanham o mapa
  d.W = nw;
  d.H = nh;
  d.piso = piso.map(r => r.replace(/\s+$/, ''));
  d.bloqueio = bl;
  if (d.base) {
    d.ox = (d.ox || 0) + sx;
    d.oy = (d.oy || 0) + sy;
  }
  d.objs = d.objs
    .map(o => ({ ...o, x: o.x + px, y: o.y + py, by: o.by + py }))
    .filter(o => inT(Math.floor((o.x + 16) / T), Math.floor(o.by / T)));
  for (const k of ['luzes', 'chamas', 'fumacas'])
    d[k] = (d[k] || [])
      .map(l => ({ ...l, x: l.x + px, y: l.y + py }))
      .filter(l => inT(Math.floor(l.x / T), Math.floor(l.y / T)));
  for (const k of ['npcs', 'coleta', 'portais'])
    d[k] = (d[k] || []).map(l => ({ ...l, x: l.x + sx, y: l.y + sy })).filter(l => inT(l.x, l.y));
  d.agua = (d.agua || []).map(([x, y]) => [x + sx, y + sy]).filter(([x, y]) => inT(x, y));
  if (d.dportal) {
    d.dportal = { tx: d.dportal.tx + sx, ty: d.dportal.ty + sy };
    if (!inT(d.dportal.tx, d.dportal.ty)) d.dportal = null;
  }
  d.inicio = [clamp(d.inicio[0] + sx, 0, nw - 1), clamp(d.inicio[1] + sy, 0, nh - 1)];
  d.passeio = d.passeio.map(r => [r[0] + sx, r[1] + sy, r[2] + sx, r[3] + sy]);
  if (d.fantoches) d.fantoches = d.fantoches.map(([x, y]) => [x + sx, y + sy]).filter(([x, y]) => inT(x, y));
  if (n > 0)
    d.passeio.push([
      side === 'right' ? W : 0,
      side === 'bottom' ? H : 0,
      side === 'left' ? n - 1 : nw - 1,
      side === 'top' ? n - 1 : nh - 1,
    ]);
  d.zonas = (d.zonas || []).map(z => ({ ...z, r: [z.r[0] + sx, z.r[1] + sy, z.r[2] + sx, z.r[3] + sy] }));
  ceReload(d, sx, sy);
  if (n > 0) {
    const q = { left: [n - 2, P.y], right: [W + 1, P.y], top: [P.x, n - 2], bottom: [P.x, H + 1] }[side],
      f = findFreeTile([clamp(q[0], 0, nw - 1), clamp(q[1], 0, nh - 1)]) || q;
    P.x = P.fx = f[0];
    P.y = P.fy = f[1];
    if (PET) {
      PET.x = PET.fx = P.x;
      PET.y = PET.fy = P.y;
    }
  }
  admMsg(
    `Mapa agora tem ${nw} × ${nh} quadros.${n > 0 ? ' Você está na parte nova. Clique em Salvar para valer para todos.' : ''}`,
  );
}
/* a borda antiga ficava bloqueada (árvores, pedras, cerca invisível): abre a passagem para a parte nova.
   "bl" já está no tamanho novo; os objetos de d.objs ainda estão nas posições antigas. */
function openEdge(d, side, n, nw, nh, bl) {
  const W = d.W0 || (side === 'left' || side === 'right' ? nw - n : nw),
    H = side === 'top' || side === 'bottom' ? nh - n : nh,
    vert = side === 'left' || side === 'right',
    len = vert ? H : W,
    DEEP = 8;
  const wet = new Set((d.agua || []).map(a => a[0] + ',' + a[1])),
    open = new Set(),
    keep = new Set();
  const nat = o =>
    /^(oak|pine|tall|big|maple|apple|cherry|bush|boulder|rcluster|mboulder|rock|bcry|gcry|pcry|rcry|tgrass|xtree|mixed|flower)/.test(
      o.s.replace(/^[dx]:/, ''),
    );
  for (const o of d.objs) if (!nat(o)) for (const [x, y] of objFoot(o)) keep.add(x + ',' + y);
  const row = y => (side === 'top' ? y + n : y),
    col = x => (side === 'left' ? x + n : x),
    G = bl.map(r => r.split(''));
  for (let i = 0; i < len; i++)
    for (let k = 0; k < DEEP; k++) {
      const x = side === 'left' ? k : side === 'right' ? W - 1 - k : i,
        y = side === 'top' ? k : side === 'bottom' ? H - 1 - k : i;
      if (G[row(y)][col(x)] !== '1') {
        if (k > 2) break;
        continue;
      }
      const key = x + ',' + y;
      if (wet.has(key) || keep.has(key)) continue;
      G[row(y)][col(x)] = '0';
      open.add(key);
    }
  bl.splice(0, bl.length, ...G.map(r => r.join('')));
  d.objs = d.objs.filter(o => {
    if (!nat(o)) return true;
    const fx = Math.floor((o.x + (objBox(o).w >> 1)) / T),
      fy = Math.floor(((o.by ?? objBox(o).foot) - 4) / T);
    return !open.has(fx + ',' + fy) && !objFoot(o).some(([x, y]) => open.has(x + ',' + y));
  });
}
function newCityDialog() {
  openWin(
    'Criar cidade nova',
    `<div class="af1"><label>id (sem espaço)<input id="ncId" value="cidade_${ri(100, 999)}"></label><label>Nome<input id="ncN" value="Nova Cidade"></label><label>Largura<input id="ncW" type="number" value="50"></label><label>Altura<input id="ncH" type="number" value="40"></label>
  <label>Piso<select id="ncF">${FLOOR_LIST.map(f => `<option value="${f.id}">${esc(f.n)}</option>`).join('')}</select></label></div><div class="acts"><button class="gbtn" id="ncGo">Criar e entrar</button></div>`,
    {
      after: b =>
        (b.querySelector('#ncGo').onclick = async () => {
          const id = b
              .querySelector('#ncId')
              .value.trim()
              .toLowerCase()
              .replace(/[^a-z0-9_]/g, '_'),
            W = clamp(+b.querySelector('#ncW').value || 50, 16, 300),
            H = clamp(+b.querySelector('#ncH').value || 40, 12, 300),
            ch = FLOORS[b.querySelector('#ncF').value].ch;
          if (getCity(id)) return alertWin('Já existe uma cidade com esse id.');
          const d = {
            id,
            nome: b.querySelector('#ncN').value || id,
            sub: 'Criada no modo ADM',
            nivel: 1,
            icone: 'castle',
            musica: 'vila_aurora',
            clima: 'auto',
            desc: 'Uma cidade nova de Aldor.',
            W,
            H,
            base: null,
            ox: 0,
            oy: 0,
            piso: Array.from({ length: H }, () => ch.repeat(W)),
            bloqueio: Array.from({ length: H }, (_, y) =>
              Array.from({ length: W }, (_, x) => (x < 1 || y < 1 || x >= W - 1 || y >= H - 1 ? '1' : '0')).join(''),
            ),
            objs: [],
            luzes: [],
            chamas: [],
            fumacas: [],
            npcs: [],
            coleta: [],
            portais: [{ x: 4, y: 4, n: 'Portal das Cidades' }],
            inicio: [4, 7],
            passeio: [[2, 2, W - 3, H - 3]],
            zonas: [],
            cidadaos: 0,
          };
          const ov = cityOverrides();
          ov[id] = zipObjs(d);
          localStorage.setItem(CITY_LS, JSON.stringify(ov));
          uiCloseAll();
          await enterCity(null, id);
          CE.on = true;
          $('cityEd').hidden = false;
          CE.tab = 'piso';
          renderCityEd();
          admMsg(`${d.nome} criada! Ela já aparece no Portal das Cidades.`);
        }),
    },
  );
}
/* ---------- mouse no mapa ---------- */
function worldPt(e) {
  const r = cv.getBoundingClientRect(),
    wx = camX + (e.clientX - r.left) / zoom,
    wy = camY + (e.clientY - r.top) / zoom;
  return [wx, wy, Math.floor(wx / T), Math.floor(wy / T)];
}
cv.addEventListener(
  'pointerdown',
  e => {
    if (!CE.on || !MAP || MAP.kind !== 'city') return;
    e.stopImmediatePropagation();
    e.preventDefault();
    cv.setPointerCapture(e.pointerId);
    const [wx, wy, tx, ty] = worldPt(e);
    if (tx < 0 || ty < 0 || tx >= MAP.W || ty >= MAP.H) return;
    if (CE.tab === 'npc' && CE.nadd) {
      if (CE.nmod == null || tx < 0 || ty < 0 || tx >= MAP.W || ty >= MAP.H) return;
      ceSnap();
      const d = cityFromMap(MAP),
        n = npcNovo(CE.nmod, tx, ty, CE.ndir);
      d.npcs = [...(d.npcs || []), n];
      ceReload(d);
      CE.npc = n.id;
      CE.nadd = 0;
      renderCityEd();
      admMsg(`${n.n} colocado. Clique em Salvar para valer para todos.`);
      return;
    }
    {
      const n = CE.tab === 'npc' || (CE.tab === 'obj' && CE.tool === 'selecionar') ? npcEm(wx, wy) : null;
      if (n) {
        ceSnap();
        CE.npc = n.id;
        CE.ndrag = { n, x: tx, y: ty };
        if (CE.tab === 'npc') renderCityEd();
        return;
      }
    }
    if (CE.tab === 'bloq') {
      bloqDown(tx, ty);
      return;
    }
    if (CE.tab === 'mapa' && CE.col) {
      ceSnap();
      const i = ty * MAP.W + tx;
      CE.paintV = MAP.blk[i] ? 0 : 1;
      MAP.blk[i] = CE.paintV;
      return;
    }
    if (CE.tab === 'obj') {
      if (CE.tool === 'colocar') placeObj(tx, ty);
      else if (CE.tool === 'apagar') {
        const o = objAt(wx, wy);
        if (o) {
          CE.sel = o;
          objOp('del');
        }
      } else {
        const o = objAt(wx, wy);
        CE.sel = o || null;
        if (o) {
          ceSnap();
          CE.drag = { o, wx, wy, x: o.x, y: o.y, by: o.by ?? objBox(o).foot, bk: o.bk };
          if (o.bk) footSet(o, 0);
        }
        renderCityEd();
      }
    }
    if (CE.tab === 'est') {
      ceEstDown(e, wx, wy);
      return;
    }
    if (CE.tab === 'piso') {
      ceSnap();
      if (CE.ftool === 'fill') floorFill(tx, ty);
      else if (CE.ftool === 'rect') CE.fdown = [tx, ty];
      else {
        CE.fdown = [tx, ty];
        paintFloor(tx, ty);
      }
    }
    if (CE.tab === 'npc' && CE.npc) {
      ceSnap();
      const d = cityFromMap(MAP),
        n = d.npcs.find(q => q.id === CE.npc);
      if (n) {
        n.x = tx;
        n.y = ty;
        ceReload(d);
        renderCityEd();
      }
    }
    if (CE.tab === 'luz') {
      ceSnap();
      if (e.shiftKey) {
        const l = MAP.lights.map(l => [l, Math.hypot(l.x - wx, l.y - wy)]).sort((a, b) => a[1] - b[1])[0];
        if (l && l[1] < 80) MAP.lights = MAP.lights.filter(q => q !== l[0]);
      } else {
        const c = CE.light.c;
        MAP.lights.push({
          x: wx | 0,
          y: wy | 0,
          r: CE.light.r,
          c: [1, 3, 5].map(j => parseInt(c.slice(j, j + 2), 16)),
          f: CE.light.f ? 1 : 0,
          ...(CE.light.n ? { n: 1 } : {}),
        });
      }
    }
    if (CE.tab === 'portal' && CE.sdm && MAP.saidas) {
      ceSnap();
      const d = cityFromMap(MAP);
      d.saidas = { ...(d.saidas || {}), [CE.sdm]: [tx, ty] };
      CE.sdm = '';
      ceReload(d);
      renderCityEd();
      admMsg('Saída mudou de lugar. Clique em Salvar.');
      return;
    }
    if (CE.tab === 'portal' && CE.qpm && MAP.qp) {
      ceSnap();
      const d = cityFromMap(MAP),
        p0 = MAP.qp.find(p => p.q === CE.qpm),
        b = d.bloqueio.map(r => [...r]);
      for (let i = -1; i <= 1; i++) if (b[p0.y] && b[p0.y][p0.x + i]) b[p0.y][p0.x + i] = '0';
      d.bloqueio = b.map(r => r.join(''));
      d.qp = MAP.qp.map(p => (p.q === CE.qpm ? { ...p, x: tx, y: ty } : p));
      CE.qpm = '';
      ceReload(d);
      renderCityEd();
      return;
    }
    if (CE.tab === 'portal') {
      ceSnap();
      const d = cityFromMap(MAP);
      if (e.shiftKey) {
        d.portais = d.portais.filter(p => Math.hypot(p.x - tx, p.y - ty) > 3);
        if (d.dportal && Math.hypot(d.dportal.tx - tx, d.dportal.ty - ty) < 4) {
          d.objs = d.objs.filter(o => !(o.s === 'portal' && Math.abs(o.x + 64 - d.dportal.tx * T - 16) < 40));
          d.dportal = null;
        }
      } else if (CE.pt === 'dung') {
        if (d.dportal)
          d.objs = d.objs.filter(o => !(o.s === 'portal' && Math.abs(o.x + 64 - d.dportal.tx * T - 16) < 40));
        d.dportal = { tx, ty };
        d.objs.push({
          s: 'portal',
          x: tx * T + 16 - 64,
          y: (ty + 1) * T - 2 - 176,
          by: (ty + 1) * T - 2,
          tint: '#ff8a3d',
          ta: 0.35,
        });
        for (let dx = -1; dx <= 1; dx++) {
          const r = d.bloqueio[ty];
          d.bloqueio[ty] = r.slice(0, tx + dx) + '1' + r.slice(tx + dx + 1);
        }
      } else d.portais.push({ x: tx, y: ty, n: 'Portal das Cidades' });
      ceReload(d);
      renderCityEd();
    }
    if (CE.tab === 'fant') {
      ceSnap();
      const L = MONS.filter(m => m.dummy).map(m => [m.x, m.y]),
        hit = MONS.find(m => m.dummy && m.x === tx && (m.y === ty || m.y === ty + 1));
      if (e.shiftKey) {
        if (hit) setDummies(L.filter(([x, y]) => !(x === hit.x && y === hit.y)));
      } else if (CE.fsel) {
        if (!isBlk(tx, ty)) {
          setDummies(L.filter(([x, y]) => !(x === CE.fsel[0] && y === CE.fsel[1])).concat([[tx, ty]]));
          CE.fsel = null;
        }
      } else if (hit) CE.fsel = [hit.x, hit.y];
      else if (!isBlk(tx, ty)) setDummies(L.concat([[tx, ty]]));
      renderCityEd();
      return;
    }
    if (CE.tab === 'coleta') {
      ceSnap();
      if (e.shiftKey) MAP.nodes = MAP.nodes.filter(n => Math.hypot(n.x - tx, n.y - ty) > 1.5);
      else {
        const n = { k: CE.node, x: tx, y: ty };
        if (CE.node === 'horta') {
          n.i = MAP.nodes.filter(q => q.k === 'horta').length;
          MAP.blk[ty * MAP.W + tx] = 1;
        }
        MAP.nodes.push(n);
      }
      MAP.def.coleta = MAP.nodes;
    }
  },
  true,
);
cv.addEventListener(
  'pointermove',
  e => {
    if (!CE.on || !MAP || MAP.kind !== 'city') return;
    const [wx, wy, tx, ty] = worldPt(e);
    CE.hov = [tx, ty, wx, wy];
    if (CE.ndrag && e.buttons && tx >= 0 && ty >= 0 && tx < MAP.W && ty < MAP.H) {
      const n = CE.ndrag.n;
      n.x = n.fx = tx;
      n.y = n.fy = ty;
      n.moving = false;
      n.cx = null;
    }
    if (CE.drag && e.buttons) {
      const D = CE.drag,
        o = D.o,
        dx = Math.round((wx - D.wx) / 4) * 4,
        dy = Math.round((wy - D.wy) / 4) * 4;
      o.x = D.x + dx;
      o.y = D.y + dy;
      o.by = D.by + dy;
      o._b = null;
    }
    if (CE.tab === 'mapa' && CE.col && e.buttons && CE.paintV != null && tx >= 0 && ty >= 0 && tx < MAP.W && ty < MAP.H)
      MAP.blk[ty * MAP.W + tx] = CE.paintV;
    if (CE.tab === 'bloq' && e.buttons && CE.bqd && CE.bqt === 'pen') bloqPinta(tx, ty);
    if (CE.tab === 'est') ceEstMove(e, wx, wy);
    if (CE.tab === 'piso' && e.buttons && CE.fdown && CE.ftool === 'pen') paintFloor(tx, ty);
  },
  true,
);
cv.addEventListener(
  'pointerup',
  e => {
    if (CE.eds) ceEstUp(e);
    if (CE.bqd) bloqUp(worldPt(e));
    if (CE.ndrag) {
      const { n, x, y } = CE.ndrag;
      CE.ndrag = null;
      if (n.x !== x || n.y !== y) {
        const d = cityFromMap(MAP);
        ceReload(d);
        admMsg(`${n.n} mudou de lugar. Clique em Salvar para valer para todos.`);
      }
      renderCityEd();
    }
    if (CE.drag) {
      if (CE.drag.bk) footSet(CE.drag.o, 1);
      CE.drag = null;
      ceMudou();
    }
    if (CE.fdown && CE.on) {
      const [, , tx, ty] = worldPt(e);
      if (CE.ftool === 'rect') floorRect(CE.fdown[0], CE.fdown[1], tx, ty);
      else floorDone();
      CE.fdown = null;
    }
    CE.paintV = null;
  },
  true,
);
/* teclas com um objeto selecionado */
addEventListener(
  'keydown',
  e => {
    if (!CE.on || typing(e)) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      e.stopImmediatePropagation();
      ceUndo();
      return;
    }
    if (
      /^r$/i.test(e.key) &&
      !e.ctrlKey &&
      !e.metaKey &&
      ((CE.tab === 'npc' && (CE.npc || CE.nadd)) || (CE.tab === 'obj' && CE.tool === 'selecionar' && !CE.sel && CE.npc))
    ) {
      e.preventDefault();
      e.stopImmediatePropagation();
      npcGira();
      return;
    }
    if (!CE.sel && CE.tab === 'obj' && CE.tool === 'colocar' && /^r$/i.test(e.key) && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      e.stopImmediatePropagation();
      ceNovoGira();
      return;
    }
    const o = CE.sel;
    if (!o || CE.tab !== 'obj') return;
    const k = e.key,
      st = e.shiftKey ? T : 4;
    const mv = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[k];
    if (mv) {
      e.preventDefault();
      e.stopImmediatePropagation();
      objChanged(o, () => {
        o.x += mv[0];
        o.y += mv[1];
        o.by = (o.by ?? objBox(o).foot) + mv[1];
      });
      return;
    }
    const op =
      { f: 'fl', F: 'fl', r: 'rot', R: 'rot', '+': 'bg', '=': 'bg', '-': 'sm', Delete: 'del', Backspace: 'del' }[k] ||
      ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'd' ? 'dup' : null);
    if (op) {
      e.preventDefault();
      e.stopImmediatePropagation();
      objOp(op);
    }
  },
  true,
);
/* ---------- desenho do editor no mundo ---------- */
function drawCityEd(c) {
  if (!CE.on || !MAP || MAP.kind !== 'city') return;
  c.strokeStyle = 'rgba(255,255,255,.07)';
  c.lineWidth = 1;
  for (let x = Math.floor(camX / T); x * T < camX + vw; x++) {
    c.beginPath();
    c.moveTo(x * T, camY);
    c.lineTo(x * T, camY + vh);
    c.stroke();
  }
  for (let y = Math.floor(camY / T); y * T < camY + vh; y++) {
    c.beginPath();
    c.moveTo(camX, y * T);
    c.lineTo(camX + vw, y * T);
    c.stroke();
  }
  if (CE.tab === 'bloq') bloqDraw(c);
  c.strokeStyle = 'rgba(255,90,90,.8)';
  c.lineWidth = 3;
  c.strokeRect(0, 0, MAP.W * T, MAP.H * T);
  if (CE.hov) {
    const [tx, ty, wx, wy] = CE.hov;
    c.strokeStyle = '#ffb0b0';
    c.lineWidth = 2;
    if (CE.tab === 'est') {
      ceEstDraw(c, wx, wy);
    } else if (CE.tab === 'piso') {
      const r = CE.ftool === 'pen' ? CE.brush : 1,
        h = Math.floor((r - 1) / 2);
      c.strokeRect((tx - h) * T, (ty - h) * T, r * T, r * T);
      if (CE.ftool === 'rect' && CE.fdown) {
        const [x0, y0] = CE.fdown;
        c.strokeStyle = '#fff';
        c.strokeRect(
          Math.min(x0, tx) * T,
          Math.min(y0, ty) * T,
          (Math.abs(tx - x0) + 1) * T,
          (Math.abs(ty - y0) + 1) * T,
        );
      }
    } else c.strokeRect(tx * T, ty * T, T, T);
    if (CE.tab === 'obj' && CE.tool === 'colocar') {
      const S = objSrc(CE.spr);
      if (S) {
        const [, , rw, rh] = S.r,
          foot = (ty + 1) * T - 2;
        const G = {
          s: CE.spr,
          x: tx * T + 16 - Math.round(rw / 2),
          y: chaoObj(CE.spr) ? ty * T + 16 - rh / 2 : foot - rh,
          sc: CE.novoSc || 1,
          fl: CE.novoFl ? 1 : 0,
          rot: CE.novoRot || 0,
        };
        drawObj(c, G, 0.6);
      }
    }
    if (CE.tab === 'obj' && CE.tool !== 'colocar' && !CE.drag) {
      const o = objAt(wx, wy);
      if (o) {
        const b = objBox(o);
        c.strokeStyle = CE.tool === 'apagar' ? '#ff4d4d' : '#9fd0ff';
        c.strokeRect(b.x, b.y, b.w, b.h);
      }
    }
  }
  if (CE.sel) {
    const b = objBox(CE.sel);
    c.strokeStyle = '#9fd0ff';
    c.lineWidth = 2;
    c.setLineDash([5, 4]);
    c.strokeRect(b.x - 1, b.y - 1, b.w + 2, b.h + 2);
    c.setLineDash([]);
  }
  if (CE.tab === 'npc' && CE.nadd && CE.nmod != null && CE.hov)
    drawSprite(c, npcFig(NPC_MOD[CE.nmod], CE.ndir), CE.hov[0] * T, CE.hov[1] * T, 0.7);
  if (CE.tab === 'npc')
    for (const n of NPCE) {
      const [x, y] = pos(n);
      c.strokeStyle = n.id === CE.npc ? '#ffd166' : 'rgba(255,209,102,.35)';
      c.lineWidth = n.id === CE.npc ? 3 : 1;
      c.strokeRect(x, y - 32, 32, 64);
    }
  if (CE.tab === 'luz')
    for (const l of MAP.lights) {
      c.fillStyle = `rgb(${l.c.join(',')})`;
      c.beginPath();
      c.arc(l.x, l.y, 5, 0, 7);
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,.3)';
      c.beginPath();
      c.arc(l.x, l.y, l.r * 0.5, 0, 7);
      c.stroke();
    }
  if (CE.tab === 'fant')
    for (const m of MONS)
      if (m.dummy) {
        const sel = CE.fsel && CE.fsel[0] === m.x && CE.fsel[1] === m.y;
        c.strokeStyle = sel ? '#ffd166' : 'rgba(159,208,255,.7)';
        c.lineWidth = sel ? 3 : 2;
        c.strokeRect(m.x * T, m.y * T - 32, T, 64);
      }
  if (CE.tab === 'coleta')
    for (const n of MAP.nodes) {
      c.fillStyle = { erva: '#5bd06a', min: '#9fb4c8', pesca: '#4da3ff', horta: '#c49a62' }[n.k] || '#fff';
      c.globalAlpha = 0.6;
      c.fillRect(n.x * T + 4, n.y * T + 4, T - 8, T - 8);
      c.globalAlpha = 1;
    }
  if (CE.tab === 'mapa' && MAP.def.base) {
    c.strokeStyle = 'rgba(255,209,102,.5)';
    c.setLineDash([8, 6]);
    c.strokeRect(MAP.def.ox * T, MAP.def.oy * T, A.city.W * T, A.city.H * T);
    c.setLineDash([]);
  }
}

export {
  CE,
  cePal,
  renderCityEd,
  closeCityEd,
  openCityEd,
  ceSnap,
  objOp,
  objChanged,
  objAt,
  ceMudou,
  footSet,
  placeObj,
  objNaCat,
  OBJ_CATS,
  objNome,
  drawCityEd,
  ceReload,
};
