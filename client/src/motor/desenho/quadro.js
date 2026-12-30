import '../../jogo/mundo/clima.js'; // ordem de carga
import { CAV } from '../../dados/dungeons/cavernas.js';
import { drawArredores } from '../../jogo/eventos/arredores-desenho.js';
import { T, fmt, pick, clamp, $ } from '../../core/util.js';
import { STATS } from '../../regras/atributos.js';
import { CH, ACCT, ADMF } from '../../servicos/conta.js';
import { QUESTS } from '../../dados/chefes.js';
import { GATHER, PETS } from '../../dados/itens.js';
import {
  dt,
  now,
  P,
  ch_,
  cw,
  dpr,
  vw,
  camX,
  TX,
  $set_TX,
  vh,
  camY,
  MAP,
  RUN,
  amb,
  WX,
  CORPSES,
  $set_CORPSES,
  CITIZ,
  NPCE,
  ALLY,
  MONS,
  goal,
  A,
  $set_camY,
  $set_camX,
  zoom,
  $set_vh,
  $set_vw,
  $set_zoom,
  $set_dpr,
  $set_ch_,
  $set_cw,
} from '../../core/estado.js';
import {
  guardaPronta,
  colaQuadro,
  brilhoTex,
  luzTex,
  txtQ,
  textoPronto,
  brilhaEm,
  zoomFirme,
  LuzGrande,
  APPLE,
  CELULAR,
  ECON,
} from './carimbos.js';
import { spriteTop, drawSprite } from '../personagem/sprites.js';
import { luzesDe, fumacasDe, chamasDe, drawObj, drawObjAnim, objBox, objsVis } from './objetos.js';
import { CHAO_PRONTO, tex, drawGround, floorAt } from './chao.js';
import { marca } from './ladrilhos.js';
import {
  desenhaPocas,
  enfeitaDungeon,
  forca,
  halo,
  luzNoChao,
  pertoDe,
  pocasDe,
  refleteAgua,
  refleteLiso,
  refletePocas,
} from './atmosfera.js';
import { abreNoEscuro, brilhoVivo, clarao, espelhaObjetos, GIG, lisoDe, refleteChao, tingeEscuro } from './luz-viva.js';
import {
  balanca,
  bichos,
  camChegada,
  capimVivo,
  chamine,
  correnteza,
  feixes,
  janelaAcesa,
  LADO,
  marcas,
  novoQuadro,
  raios,
  rastroArma,
  relampago,
  sombraDeGente,
  sombrasDoSol,
  sombrasProntas,
  tempestade,
} from './natureza.js';
import { FOTO, FX, drawFX, rnd, part, ecen, drawDecals } from '../efeitos/particulas.js';
import { drawAnims, animLights } from '../efeitos/animacoes.js';
import { cityZone } from '../../jogo/mundo/cidades.js';
import { pos } from '../../jogo/mundo/mapas.js';
import { drawTarget, HOV, MARCA } from '../../jogo/combate/macro.js';
import { petName } from '../../jogo/pets/aliados.js';
import { drawInteriorWindows } from '../../jogo/mundo/interiores.js';
import { drawHouseOverlay, houseData } from '../../jogo/casa/casa.js';
import { cosFront, cosBack } from '../../jogo/heroi/cosmeticos.js';
import { drawCrops } from '../../jogo/profissoes/horta.js';
import { drawFarmBubbles } from '../../jogo/profissoes/animais.js';
import { drawClima, dayDark, gameHour } from '../../jogo/mundo/clima.js';
import { pingos, respingos, telhado } from './chuva.js';
import { dissolve } from '../efeitos/dissolve.js';
import { corDeCinema } from './cor.js';
import { menor, upsInicia, upsMede, upsPinta } from './nitido.js';
import { uiArea, log, SCREEN } from '../../interface/base.js';
import { admHud, admDraw } from '../../adm/desenho.js';
import { drawBubbles } from '../../interface/hud/chat.js';
import { OL, remotes } from '../../rede/online.js';
import { drawEmote } from '../../rede/social.js';
import { PT } from '../../rede/partidas.js';
import { drawQPortal } from '../../rede/quests.js';
import { VIS } from '../../jogo/casa/quintal-porao-visitas.js';
import { zonaSombria } from '../../jogo/mundo/castelos.js';
import { guildaNome, GL } from '../../interface/janelas/guilda.js';
import { titCor } from '../../jogo/dungeon/torre.js';
import { livre79 } from '../../interface/hud/tela-livre.js';
/* =====================================================================
   RENDERIZAÇÃO E LAÇO PRINCIPAL
   ===================================================================== */
const cv = $('cv'),
  ctx = cv.getContext('2d', { alpha: false }),
  lc = document.createElement('canvas'),
  lx = lc.getContext('2d');
const FLC = {};
let area = '';
/* ---------- qualidade gráfica: Automático baixa sozinho quando o FPS cai ---------- */
const GFX_LV = {
  alta: { mp: 3.2e6, dpr: 2, ld: 4, fog: 4, glow: 1, pskip: 0, wx: 1 },
  media: { mp: 1.9e6, dpr: 1.25, ld: 4, fog: 2, glow: 1, pskip: 0.4, wx: 0.6 },
  baixa: { mp: 1e6, dpr: 1, ld: 6, fog: 0, glow: 0, pskip: 0.7, wx: 0.3 },
};
/* celular em HD (v105): nitidez de tela de celular em todos os níveis */
if (CELULAR) {
  Object.assign(GFX_LV.alta, { mp: 2.1e6, dpr: 3, pskip: 0.35 }); // v140: ~19% menos pontos para pintar por quadro, mais FPS
  Object.assign(GFX_LV.media, { mp: 1.7e6, dpr: 2, pskip: 0.5 });
  Object.assign(GFX_LV.baixa, { mp: 1.1e6, dpr: 1.5, ld: 4 });
}
const GFX = {
  mode: (() => {
    try {
      return localStorage.getItem('aldor-gfx') || 'auto';
    } catch (e) {
      return 'auto';
    }
  })(),
  lvl: 'alta',
  nat: 1,
  fps: 60,
  n: 0,
  t0: 0,
  low: 0,
  bom: 0,
  res: 1,
  sobe: 0,
  preso: 0,
  antes: null,
  pior: 0,
  desde: 0,
  soc: null,
  ult: 0,
  showFps: (() => {
    try {
      return localStorage.getItem('aldor-fps') === '1';
    } catch (e) {
      return false;
    }
  })(),
};
GFX.lvl =
  GFX.mode !== 'auto' ? GFX.mode : !APPLE && (CELULAR || (navigator.hardwareConcurrency || 8) <= 4) ? 'media' : 'alta';
const gq = () => GFX_LV[GFX.lvl] || GFX_LV.alta;
function setGfx(mode) {
  GFX.mode = mode;
  try {
    localStorage.setItem('aldor-gfx', mode);
  } catch (e) {}
  GFX.lvl = mode === 'auto' ? 'alta' : mode;
  GFX.low = GFX.bom = 0;
  GFX.res = 1;
  GFX.sobe = GFX.preso = GFX.pior = 0;
  GFX.antes = GFX.soc = null;
  LEVE.n = LEVE.fps = LEVE.fim = LEVE.max = LEVE.bom = LEVE.voltou = 0;
  resize();
}
/* a nitidez nunca desce daqui: no celular continua mais fina que os pontos da tela de um computador comum */
const nitidezMin = () => (!CELULAR ? 1.25 : GFX.lvl === 'baixa' ? 1 : 1.8);
/* mede o FPS a cada 3 s. No Automático (v110), primeiro mexe um pouco na nitidez e só depois na qualidade dos efeitos.
   Se baixar não ajudou, o limite é do aparelho (tela de 30 quadros, economia de bateria): volta tudo para o máximo e para de mexer. */
function gfxTick(t) {
  /* janela coberta ou aba parada: mais de 1,5 s sem quadro não é lentidão, então a medida recomeça */
  if (t - GFX.ult > 1500) {
    GFX.n = 0;
    GFX.t0 = t;
  }
  GFX.ult = t;
  GFX.n++;
  if (!GFX.t0) GFX.t0 = t;
  if (t - GFX.t0 < 3000) return;
  GFX.fps = (GFX.n * 1000) / (t - GFX.t0);
  GFX.n = 0;
  GFX.t0 = t;
  if (GFX.teste) return; // o teste do aparelho está medindo: nada muda no meio
  tetoAviso();
  if (upsMede(GFX.fps)) return; // o upscaling está medindo se ajuda neste aparelho
  const soc = socorro(t); // os dois sempre rodam: no socorro a qualidade já é a Baixa, e a nitidez ainda pode descer
  if (leve(t) || soc) return;
  if (GFX.mode !== 'auto' || document.hidden || SCREEN !== 'game') {
    GFX.low = GFX.bom = 0;
    return;
  }
  if (GFX.preso) return;
  if (GFX.fps >= fpsBom(50)) {
    GFX.low = 0;
    /* folga por 15 s: devolve um pouco da nitidez, sem voltar ao ponto que já não deu certo */
    if (GFX.res < 1 && GFX.fps >= fpsBom(57) && ++GFX.bom >= 5 && t > GFX.sobe) {
      GFX.bom = 0;
      GFX.res = Math.min(1, GFX.res + 0.1);
      GFX.sobe = t + 60e3;
      resize();
    }
    return;
  }
  GFX.bom = 0;
  if (++GFX.low < 2) return;
  GFX.low = 0;
  const antes = GFX.antes;
  const fundo = GFX.lvl === 'baixa' && !(GFX.nat > nitidezMin() + 0.05 && GFX.res > 0.65);
  if (antes && fundo && GFX.fps < antes.fps * 1.12) {
    /* abaixo de 24 não é limite de tela: fica no leve. Antes voltava para a Alta e piorava */
    if (GFX.fps < 24) return void (GFX.preso = 1);
    Object.assign(GFX, { preso: 1, res: 1, lvl: antes.lvl, antes: null });
    resize();
    return;
  }
  if (!antes) GFX.antes = { fps: GFX.fps, lvl: GFX.lvl };
  GFX.sobe = t + 120e3;
  if (GFX.nat > nitidezMin() + 0.05 && GFX.res > 0.65) {
    GFX.res -= 0.12;
    resize();
    return;
  }
  if (GFX.fps < 40 && GFX.lvl !== 'baixa') {
    GFX.lvl = GFX.lvl === 'alta' ? 'media' : 'baixa';
    resize();
    log(
      `Gráficos ajustados para ${GFX.lvl === 'media' ? 'Média' : 'Baixa'} para o jogo rodar mais liso (Menu → Gráficos).`,
      'b',
    );
  }
}
/* v155: na Baixa, se o celular ainda não chega a 40 quadros, a nitidez desce em passos até um ponto por ponto da tela.
   Se isso não render nada, o limite não é o desenho: volta como estava e não mexe mais */
/* v157: o aparelho segura os quadros? O iPhone em Modo Pouca Energia (ou quente) só dá 30 por segundo a qualquer página, e
   nenhuma economia no desenho muda isso. A medida é feita na tela de personagens, com a imagem parada: nunca durante o jogo.
   Saber do teto só evita cortar nitidez à toa; ele nunca aumenta a nitidez. ms = intervalo do aparelho (0 = sem teto) */
const LIMITE = { ms: 0, L: [], ult: 0, t0: 0, feito: 0, avisou: 0 };
/* true = ainda medindo: o próximo quadro vem sem espera */
function sonda(t) {
  const S = LIMITE;
  if (!CELULAR || S.feito || SCREEN !== 'chars' || document.hidden) return false;
  if (!S.t0) S.t0 = t;
  if (t - S.t0 < 1500) return false; // a tela acabou de abrir
  if (S.ult) S.L.push(t - S.ult);
  S.ult = t;
  if (S.L.length < 16) return true;
  const L = S.L.slice(5).sort((a, b) => a - b);
  S.feito = 1;
  /* teto de verdade é regular: quase todos os intervalos iguais */
  if (L[1] > 28 && L[L.length - 2] < 40) S.ms = 33.3;
  return false;
}
function tetoAviso() {
  const S = LIMITE;
  if (!S.ms || SCREEN !== 'game') return;
  if (GFX.fps > 36)
    S.ms = 0; // desligou a economia
  else if (!S.avisou) {
    S.avisou = 1;
    log(
      APPLE
        ? 'O iPhone está segurando o jogo em 30 FPS. Quase sempre é o Modo Pouca Energia: vá em Ajustes, Bateria e desligue.'
        : 'O aparelho está segurando o jogo em 30 FPS. Desligue a economia de bateria para passar disso.',
      'y',
    );
  }
}
/* quantos quadros por segundo já é o bom para este aparelho */
const fpsBom = n => (LIMITE.ms ? Math.min(n, 900 / LIMITE.ms) : n);
const LEVE = { n: 0, fps: 0, fim: 0, max: 0, bom: 0, voltou: 0 };
function leve(t) {
  if (!CELULAR || GFX.lvl !== 'baixa' || LEVE.fim > 1 || document.hidden || SCREEN !== 'game' || t - GFX.desde < 9e3)
    return false;
  if (LEVE.fim) {
    /* a nitidez voltou porque baixar não rendia. Se agora pesou, desce de novo e fica */
    LEVE.n = GFX.fps < LEVE.max * 0.88 ? LEVE.n + 1 : 0;
    if (LEVE.n < 2) return false;
    LEVE.fim = 2;
    GFX.res = 0.6;
    resize();
    return true;
  }
  LEVE.max = Math.max(LEVE.max, GFX.fps); // o melhor desde a última mudança: carregar uma cidade não conta como lento
  if (GFX.fps >= fpsBom(40)) {
    LEVE.n = 0;
    /* sobrando folga por 15 s (era só a cidade carregando): devolve a nitidez, uma vez */
    LEVE.bom = GFX.res < 1 && GFX.fps >= 55 ? LEVE.bom + 1 : 0;
    if (LEVE.bom >= 5 && !LEVE.voltou) {
      LEVE.voltou = 1;
      LEVE.bom = LEVE.fps = LEVE.max = 0;
      GFX.res = 1;
      resize();
    }
    return false;
  }
  const chao = GFX.nat <= nitidezMin() + 0.05;
  if (++LEVE.n < (chao ? 5 : 1)) return true;
  LEVE.n = 0;
  LEVE.fps = LEVE.fps || LEVE.max;
  if (!chao) GFX.res = Math.max(0.6, GFX.res - 0.25);
  else {
    LEVE.fim = 1;
    /* só volta se parece teto do aparelho (perto de 30 e sem ganho nenhum); lento de verdade fica leve */
    if (LEVE.max >= LEVE.fps * 1.12 || LEVE.max < 27) {
      LEVE.fim = 2;
      return true;
    }
    GFX.res = 1;
    resize();
    return true;
  }
  LEVE.max = 0;
  resize();
  return true;
}
/* v147: abaixo de 20 quadros não dá para jogar. Em qualquer modo, passa para a Baixa e devolve a qualidade
   escolhida quando o aparelho folgar. Se cair de novo, fica na Baixa até a pessoa mexer em Gráficos. */
function socorro(t) {
  if (document.hidden || SCREEN !== 'game') {
    GFX.pior = 0;
    if (SCREEN !== 'game') GFX.desde = t;
    return !!GFX.soc;
  }
  if (t - GFX.desde < 20e3) return false; // acabou de entrar: ainda está carregando
  const S = GFX.soc;
  if (S && S.on) {
    S.bom = GFX.fps >= fpsBom(50) ? S.bom + 1 : 0;
    if (S.bom < 20 || S.vezes > 1) return true; // um minuto inteiro liso
    S.on = 0;
    GFX.lvl = S.lvl;
    GFX.res = S.res;
    GFX.low = 0;
    resize();
    return true;
  }
  GFX.pior = GFX.fps < 20 ? GFX.pior + 1 : 0;
  if (GFX.pior < 2) return false;
  GFX.pior = 0;
  if (GFX.lvl === 'baixa') return false; // já é a mais leve. Antes a nitidez voltava ao máximo aqui, bem na hora do aperto
  GFX.soc = { on: 1, lvl: GFX.lvl, res: GFX.res, bom: 0, vezes: ((S && S.vezes) || 0) + 1 };
  GFX.lvl = 'baixa';
  GFX.res = 1;
  resize();
  log(
    semPlaca()
      ? 'O jogo ficou lento porque o navegador não está usando a placa de vídeo. Ligue a "aceleração gráfica" nas configurações do navegador e abra o jogo de novo.'
      : 'O jogo ficou lento agora e os gráficos baixaram por um tempo. Eles voltam sozinhos quando melhorar.',
    'b',
  );
  return true;
}
/* nome da placa de vídeo que o navegador usa (perguntado só quando o jogo está lento) */
let PLACA = null;
function placaVideo() {
  if (PLACA != null) return PLACA;
  try {
    const g = document.createElement('canvas').getContext('webgl');
    if (!g) return (PLACA = 'nenhuma');
    const x = g.getExtension('WEBGL_debug_renderer_info');
    PLACA = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER));
    const f = g.getExtension('WEBGL_lose_context');
    if (f) f.loseContext();
  } catch (e) {
    PLACA = '?';
  }
  return PLACA;
}
const semPlaca = () => /^nenhuma$|swiftshader|basic render|llvmpipe|software/i.test(placaVideo());
/* v151, cidade de dia: o mapa de luz só escurecia os cantos, e colar ele na tela inteira era quase metade do quadro.
   De dia os cantos são uma camada fixa por cima do jogo, que não é redesenhada, e os brilhos vão direto na tela */
const CANTOS = { el: null, k: '' };
function cantos(on) {
  if (!CANTOS.el) {
    CANTOS.el = [0, 1].map(() => {
      const e = document.createElement('div');
      e.className = 'cantos';
      e.hidden = true;
      cv.after(e);
      return e;
    });
  }
  const m = LUZ9.m * 2 * zoom,
    w = cw + m,
    h = ch_ + m,
    k = on ? `${Math.round(w)}x${Math.round(h)}` : '';
  if (k === CANTOS.k) return;
  CANTOS.k = k;
  /* o meio da tela não tem escurecido nenhum: a camada cobre só as duas pontas do lado mais comprido */
  const r0 = Math.min(w, h) * 0.4,
    r1 = Math.max(w, h) * 0.78,
    ini = r0 + (r1 - r0) * 0.12,
    deitada = cw > ch_,
    L = Math.max(0, Math.round((deitada ? cw : ch_) / 2 - ini));
  CANTOS.el.forEach((e, i) => {
    e.hidden = !on || !L;
    if (e.hidden) return;
    const s = e.style;
    s.inset = deitada ? (i ? '0 0 0 auto' : '0 auto 0 0') : i ? 'auto 0 0 0' : '0 0 auto 0';
    s.width = deitada ? L + 'px' : 'auto';
    s.height = deitada ? 'auto' : L + 'px';
    const meio = Math.round((deitada ? cw : ch_) / 2),
      c = i ? L - meio : meio;
    s.background = `radial-gradient(circle at ${deitada ? `${c}px 50%` : `50% ${c}px`}, transparent ${Math.round(ini)}px, rgba(0,0,0,.42) ${Math.round(r1)}px)`;
  });
}
function brilhosDoDia() {
  if (!gq().glow) return;
  const L = luzesDe(MAP),
    q = zoom * dpr,
    firme = zoomFirme(q),
    /* o tamanho é fixo (a imagem já vem pronta nele); quem treme é a força da luz */
    poe = (x, y, r, c, a) => {
      if (x < camX - r || x > camX + vw + r || y < camY - r || y > camY + vh + r) return;
      ctx.globalAlpha = a;
      brilhaEm(ctx, brilhoTex(c[0], c[1], c[2]), (x - r - camX) * q, (y - r - camY) * q, r * 2 * q, r * 2 * q, firme);
    };
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'lighter';
  for (const l of L) {
    if (l.n || l.lq || !l.c) continue; // acesa só de noite
    const fl = l.f
      ? 0.88 + Math.sin(now / 95 + l.x) * 0.06 + Math.sin(now / 37 + l.y) * 0.04
      : l.p !== undefined
        ? 0.8 + 0.25 * Math.sin(now / 520 + l.p)
        : 1;
    poe(l.x, l.y, l.r * 0.75 * (l.f ? 0.88 : l.p !== undefined ? 0.8 : 1), l.c, (l.f ? 0.2 : 0.12) * 0.4 * fl);
  }
  if (MAP.portals) for (const p of MAP.portals) poe(p.px, p.py - 50, 142, [70, 210, 255], 0.08);
  ctx.restore();
}
let VIG = null;
/* v153, computador: a luz já esticada no tamanho da tela (carimbos.js) */
const LUZG = new LuzGrande();
const LUZ9 = { m: 40, n: 9, x: 0, y: 0, vw: 0, M: null, lit: false };
function resize() {
  const r = cv.getBoundingClientRect();
  $set_cw(r.width);
  $set_ch_(r.height);
  $set_dpr(Math.min(gq().dpr, window.devicePixelRatio || 1));
  {
    const mp = cw * ch_ * dpr * dpr,
      lim = gq().mp;
    if (mp > lim) $set_dpr(dpr * Math.sqrt(lim / mp));
  }
  $set_dpr(Math.max(Math.min(dpr, nitidezMin()), dpr * GFX.res));
  GFX.nat = dpr; // a nitidez sem o upscaling: é ela que as contas de qualidade comparam
  $set_dpr(menor(dpr));
  VIG = null;
  cv.width = Math.max(1, Math.round(cw * dpr));
  cv.height = Math.max(1, Math.round(ch_ * dpr));
  zoomTela();
  {
    let ld = gq().ld;
    if (APPLE) ld = Math.min(ld, Math.sqrt((cw * ch_) / 70000));
    lc.width = Math.ceil(cw / ld) || 1;
    lc.height = Math.ceil(ch_ / ld) || 1;
  } // no Safari o mapa de luz precisa de tamanho mínimo para usar a placa de vídeo
}
/* zoom do jogo (roda do mouse, pinça no celular): só muda a câmera, a interface fica do mesmo tamanho */
const ZOOM = { z: 1, al: 1, min: 0.55, max: 1.6 };
try {
  ZOOM.z = ZOOM.al = Math.min(ZOOM.max, Math.max(ZOOM.min, +localStorage.getItem('aldor-zoom') || 1));
} catch (e) {}
function zoomTela() {
  $set_zoom(cw < 700 ? clamp(cw / (11 * T), 1.15, 1.5) : ch_ < 521 && cw < 1000 ? 1.12 : clamp(cw / (24 * T), 1.35, 2));
  $set_zoom(zoom * (ADMF.zoom * ZOOM.z * (ZOOM.chefe || 1)));
  $set_vw(cw / zoom);
  $set_vh(ch_ / zoom);
}
const ro = new ResizeObserver(resize);
ro.observe(cv);
function flames(kind) {
  if (FLC[kind]) return FLC[kind];
  const R = A.city.rects;
  const col =
    {
      fire: null,
      esgoto: '#8dff6a',
      cripta: '#5dff9a',
      pantano: '#b6ff4a',
      abismo: '#c084fc',
      gelo: '#7fd3ff',
      natal: '#ff6b6b',
      cristal: '#6ff0ff',
      lava: '#ff7a2f',
    }[kind] || null;
  return (FLC[kind] = [0, 1, 2, 3].map(i => {
    const r = R['flame' + i],
      k = document.createElement('canvas');
    k.width = r[2];
    k.height = r[3];
    const g = k.getContext('2d');
    g.drawImage(A.cityAtlas, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]);
    if (col) {
      g.globalCompositeOperation = 'source-atop';
      g.globalAlpha = 0.6;
      g.fillStyle = col;
      g.fillRect(0, 0, r[2], r[3]);
    }
    return k;
  }));
}
/* bolhas que sobem e estouram nos líquidos (lava, esgoto, pântano…) */
const BUB = {
  lava: ['#ffb347', '#ff6a1f'],
  esgoto: ['#9be37c', '#5a8a2a'],
  pantano: ['#b6ff4a', '#6a8a20'],
  abismo: ['#c084fc', '#5b21b6'],
  gelo: ['#cfefff', '#7fd3ff'],
  natal: ['#cfefff', '#7fd3ff'],
};
function liquidBubbles() {
  const cols = BUB[MAP.theme] || ['#9fd0ff', '#4a7ab0'],
    L = MAP.liquid,
    n = MAP.theme === 'lava' ? 3 : 1;
  for (let i = 0; i < n; i++) {
    const [x, y] = L[(Math.random() * L.length) | 0];
    if (x * T < camX - T || x * T > camX + vw || y * T < camY - T || y * T > camY + vh) continue;
    if (Math.random() < 0.5)
      part({
        x: x * T + rnd(4, 28),
        y: y * T + rnd(6, 28),
        life: rnd(600, 1100),
        s0: 1.5,
        s1: rnd(4, 7),
        col: cols[0],
        col2: cols[1],
        shape: 'bubble',
        blend: 'source-over',
        a: 0.9,
        drag: 1,
      });
  }
}
function zoneName() {
  if (!P || !MAP) return ['', '', 'castle'];
  if (MAP.raide)
    return PT && PT.k === 'quest'
      ? [QUESTS[PT.m.ch].n, 'Santuário das Quests', 'portal']
      : [PT && PT.B ? 'Santuário de ' + PT.B.n.split(',')[0] : 'Santuário', 'Raide', 'skull-crossed-bones'];
  if (MAP.porao) return ['Porão secreto', `${houseData().por.n}º subsolo`, 'ore'];
  if (MAP.torre) return ['Torre Infinita', RUN ? RUN.fi.nome : MAP.torre.n, 'castle'];
  if (MAP.kind === 'dungeon')
    return [
      MAP.d.nome,
      `${MAP.d.mina ? 'Camada' : 'Andar'} ${RUN ? RUN.floor : 1} · ${(MAP.d.cav && CAV[MAP.d.cav].andares[MAP.d.andar | 0]) || (RUN && RUN.fi.a.nome && RUN.fi.a.nome.replace(/^Camada \d+ · /, '')) || A.dthemes.themes[MAP.theme].n}`,
      'skull-crossed-bones',
    ];
  const z = cityZone(MAP, P.x, P.y),
    nm = MAP.id === 'casa' && !MAP.inside && VIS ? 'Casa de ' + VIS.ch.name : MAP.def.nome;
  return z ? [z.n, nm + ' · ' + z.s, z.i] : [nm, MAP.def.sub || '', MAP.def.icone || 'castle'];
}
function label(t, x, y, c, font) {
  const e = textoPronto(
    t,
    c,
    font || '700 10px Cinzel, Georgia, serif',
    ZOOM.al === ZOOM.z ? zoom * dpr : txtQ || zoom * dpr,
  );
  ctx.drawImage(e.c, x - e.ox, y - e.oy, e.w, e.h);
}
function hpbar(x, y, p, w = 30, col) {
  ctx.fillStyle = 'rgba(0,0,0,.85)';
  ctx.fillRect(x - w / 2 - 1, y, w + 2, 5);
  ctx.fillStyle = col || (p > 0.5 ? '#5bd06a' : p > 0.25 ? '#f2c94c' : '#ef4444');
  ctx.fillRect(x - w / 2, y + 1, Math.max(0, w * p), 3);
}
function nameCol(m) {
  if (m.boss) return '#ff9be0';
  const d = m.lvl - CH.lvl;
  return d >= 5 ? '#ff7b7b' : d >= -2 ? '#ffd166' : '#c8f7b8';
}
/* sombra do sol e poças entram nos quadrados prontos do chão da cidade */
function camadasDoChao(S, P) {
  const M = [];
  if (S && S.L.length) {
    const toca = ([, x, y], x0, y0, x1, y1) =>
      x * LADO < x1 + 1 && (x + 1) * LADO > x0 - 1 && y * LADO < y1 + 1 && (y + 1) * LADO > y0 - 1;
    M.push({
      marca: (...r) => {
        let v = 0;
        for (const b of S.L) if (toca(b, ...r)) v = (Math.imul(v, 31) + marca(b[0]) * 64 + b[0]._v + S.a * 1e4) | 0;
        return v;
      },
      pinta: (g, X, Y, lado, q, ...r) => {
        g.setTransform(q, 0, 0, q, -X, -Y);
        g.imageSmoothingEnabled = true;
        g.globalAlpha = S.a;
        for (const b of S.L) if (toca(b, ...r)) g.drawImage(b[0], b[1] * LADO, b[2] * LADO, LADO, LADO);
        g.globalAlpha = 1;
        g.setTransform(1, 0, 0, 1, 0, 0);
      },
    });
  }
  const V = P.filter(p => p.im && p.visto === now);
  if (V.length) {
    const toca = (p, x0, y0, x1, y1) =>
      p.x - p.rx < x1 + 1 && p.x + p.rx > x0 - 1 && p.y - p.ry < y1 + 1 && p.y + p.ry > y0 - 1;
    M.push({
      marca: (...r) => {
        let v = 0;
        for (const p of V) if (toca(p, ...r)) v = (Math.imul(v, 31) + marca(p.im)) | 0;
        return v;
      },
      pinta: (g, X, Y, lado, q, ...r) => {
        g.imageSmoothingEnabled = true;
        for (const p of V)
          if (toca(p, ...r))
            g.drawImage(
              p.im,
              Math.round((p.x - p.rx) * q) - X,
              Math.round((p.y - p.ry) * q) - Y,
              p.k === Math.round(q * 100) / 100 ? p.im.width : p.rx * 2 * q,
              p.k === Math.round(q * 100) / 100 ? p.im.height : p.ry * 2 * q,
            );
      },
    });
  }
  return M;
}
/* quem está de pé perto de poça, água ou gelo aparece refletido */
function reflexos(c, list, pocas) {
  const f = forca();
  if (!f || (MAP.inside && !MAP.inside.castelo)) return;
  const ag = MAP.liquid.length || (MAP.fl && MAP.water.length);
  if (GIG.reflexo && lisoDe(MAP) && (f === 2 || !CELULAR))
    for (const { e } of list) if (e && e.gig) GIG.reflexo(c, e, lisoDe(MAP));
  const V = [];
  for (const { e, x, y } of list)
    if (
      e &&
      x > camX - 50 &&
      x < camX + vw + 20 &&
      y > camY - 50 &&
      y < camY + vh + 20 &&
      !e.gig &&
      !e.deadT &&
      !e.lift &&
      !(e.M && e.M.fly)
    )
      V.push({ e, eu: e === P, x: x + 16, pe: y + T - 2, faz: (g, a) => drawSprite(g, e, x, y, a) });
  /* o herói vem primeiro: se o limite acabar, é o reflexo dos outros que falta */
  V.sort((a, b) => (b.eu | 0) - (a.eu | 0));
  const max = f === 2 ? (CELULAR ? 3 : 8) : 2;
  refletePocas(c, pocas, V, max);
  if (MAP.inside) refleteLiso(c, V, CELULAR ? 1 : 3, 0.14);
  else {
    refleteChao(c, V, f === 2 ? (CELULAR ? 2 : 6) : 1);
    if (ag && !MAP.glow) refleteAgua(c, V, aguaEm, max);
  }
}
/* quadro de água: no mapa das dungeons e no piso das cidades */
function aguaEm(x, y) {
  if (x < 0 || y < 0 || x >= MAP.W || y >= MAP.H) return false;
  if (!MAP.liquid.length) {
    const p = MAP.fl && floorAt(MAP, x, y);
    return !!(p && p.agua);
  }
  const S = MAP._agS || (MAP._agS = new Set(MAP.liquid.map(q => q[0] + q[1] * MAP.W)));
  return S.has(x + y * MAP.W);
}
function render() {
  const noCel = document.body.classList.contains('cel');
  if (!MAP) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#07090b';
    ctx.fillRect(0, 0, cv.width, cv.height);
    return;
  }
  let [fx, fy] = P
    ? pos(P)
    : [MAP.start[0] * T + Math.sin(now / 16000) * 520, MAP.start[1] * T - 200 + Math.cos(now / 21000) * 260];
  const cg = camChegada();
  if (cg) {
    fx += cg[0];
    fy += cg[1];
  }
  novoQuadro();
  const enfeite = Math.min(1, dt / 16.7);
  FOTO.f = enfeite;
  const W = MAP.W * T,
    H = MAP.H * T;
  /* v79: o herói fica no centro do espaço livre entre os painéis, e perto da borda a câmera continua andando para ele não entrar embaixo de nada */
  const L9 = P && typeof livre79 === 'function' ? livre79() : { t: 0, b: 0, l: 0, r: 0 },
    lt = L9.t / zoom,
    lb = L9.b / zoom,
    ll = L9.l / zoom,
    lr = L9.r / zoom,
    hv = vh - lt - lb;
  $set_camX(vw >= W + ll + lr ? (W - vw) / 2 : clamp(fx + T / 2 - vw / 2, -ll, W - vw + lr));
  $set_camY(hv >= H ? (H - hv) / 2 - lt : clamp(fy + T / 2 - lt - hv / 2, -lt, H - vh + lb));
  if (MAP.inside && MAP.inside.own && vh < H + T * 3.4)
    $set_camY(clamp(fy + T / 2 - vh / 2, -T * 1.7, Math.max(-T * 1.7, H - vh))); // sobra em cima para a placa com o nome do dono
  if (MAP.raide) $set_camY(clamp(camY - vh * 0.16, -lt, H - vh + lb)); // na raide a câmera olha para cima, para o Colosso aparecer inteiro
  const q = zoom * dpr;
  $set_camX(Math.round(camX * q) / q);
  $set_camY(Math.round(camY * q) / q);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (MAP._opaco && MAP.ground) {
    /* só o que sobra para fora do mapa */
    ctx.setTransform(q, 0, 0, q, -camX * q, -camY * q);
    ctx.fillStyle = '#050608';
    const f = (x0, y0, x1, y1) => x1 > x0 && y1 > y0 && ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    const x1 = camX + vw + 2,
      y1 = camY + vh + 2;
    f(camX - 2, camY - 2, x1, 1);
    f(camX - 2, H - 1, x1, y1);
    f(camX - 2, camY - 2, 1, y1);
    f(W - 1, camY - 2, x1, y1);
  } else if (camX < 0 || camY < 0 || camX + vw > W || camY + vh > H || (!MAP.ground && !MAP._cheio)) {
    ctx.fillStyle = '#050608';
    ctx.fillRect(0, 0, cv.width, cv.height);
  }
  ctx.setTransform(q, 0, 0, q, -camX * q, -camY * q);
  ctx.imageSmoothingEnabled = false;
  const sx = Math.max(0, Math.floor(camX)),
    sy = Math.max(0, Math.floor(camY)),
    sw = Math.min(W - sx, Math.ceil(vw) + 2),
    sh = Math.min(H - sy, Math.ceil(vh) + 2);
  if (MAP.ground && !MAP._atm && MAP.kind === 'dungeon') enfeitaDungeon(MAP);
  if (MAP.ground) espelhaObjetos(MAP);
  colaQuadro(q);
  const pocas = pocasDe(MAP),
    sombras = sombrasProntas();
  if (MAP.chunks) {
    desenhaPocas(ctx, pocas, camX, camY, vw, vh, p => pertoDe(MAP, p), 1);
    CHAO_PRONTO.mais = camadasDoChao(sombras, pocas);
  }
  drawGround(ctx, MAP);
  // líquidos e água
  if (MAP.kind === 'dungeon') {
    const TI = MAP.tex || A.theme[MAP.theme],
      off = Math.floor(now / 90) % 256;
    ctx.globalAlpha = 0.5 + 0.3 * Math.sin(now / 700);
    for (const [x, y, l = 0, t = 0, r = 0, b = 0] of MAP.liquid) {
      if (x * T < camX - T || x * T > camX + vw || y * T < camY - T || y * T > camY + vh) continue;
      tex(
        ctx,
        TI,
        ((x * T + off) % 224) + l,
        576 + 256 + ((y * T) % 224) + t,
        32 - l - r,
        32 - t - b,
        x * T + l,
        y * T + t,
      );
    }
    ctx.globalAlpha = 1;
  } else {
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(120,190,230,.16)';
    for (const [wx, wy] of MAP.water) {
      if (wx * T < camX - T || wx * T > camX + vw || wy * T < camY - T || wy * T > camY + vh) continue;
      const o = (now / 45 + wx * 13 + wy * 7) % 40;
      ctx.fillRect(wx * T + ((o * 1.3) % 28), wy * T + ((wx * 7 + wy * 3) % 26) + 3, 6, 1);
      ctx.fillRect(wx * T + ((o * 2.1 + 11) % 26), wy * T + ((wx * 5 + wy * 11) % 24) + 6, 4, 1);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  if (MAP.inside) {
    drawInteriorWindows(ctx);
    drawHouseOverlay(ctx);
  }
  if (!CHAO_PRONTO.v) {
    sombrasDoSol(ctx, sombras);
    desenhaPocas(ctx, pocas, camX, camY, vw, vh, p => pertoDe(MAP, p));
  }
  correnteza(ctx);
  marcas(ctx);
  pingos(ctx);
  FOTO.f = 1;
  drawDecals(ctx);
  if (typeof drawAnims === 'function') drawAnims(ctx, 'g');
  drawCrops(ctx);
  // lava pintada nas cidades: brilho pulsando
  if (MAP.lava && MAP.lava.length) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.12 + 0.08 * Math.sin(now / 400);
    ctx.fillStyle = '#ff7a1a';
    for (const [x, y] of MAP.lava)
      if (x * T > camX - T && x * T < camX + vw && y * T > camY - T && y * T < camY + vh)
        ctx.fillRect(x * T, y * T, T, T);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
  if (MAP.exit) {
    const x = MAP.exit[0] * T + 16,
      y = MAP.exit[1] * T + 22;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.5);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = `rgba(150,200,255,${0.5 - i * 0.12})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 14 + i * 5 + Math.sin(now / 300 + i) * 2, now / 600 + i, now / 600 + i + 4.5);
      ctx.stroke();
    }
    ctx.restore();
    ctx.globalCompositeOperation = 'source-over';
  }
  if (goal && P && P.path && P.path.length) {
    ctx.strokeStyle = 'rgba(242,212,136,.75)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(goal.x * T + 16, goal.y * T + 24, 10, 4, 0, 0, 7);
    ctx.stroke();
  }
  if (HOV.m && HOV.m !== P.tgt && HOV.m.hp > 0 && MONS.includes(HOV.m)) drawTarget(ctx, HOV.m, 1);
  if (P && P.tgt) drawTarget(ctx, P.tgt);
  // objetos e entidades ordenados
  const ox0 = camX - 220,
    ox1 = camX + vw + 220,
    oy0 = camY - 40,
    oy1 = camY + vh + 360,
    pp = P ? pos(P) : [0, 0],
    list = [];
  objsVis(MAP, ox0, oy0, ox1, oy1, list);
  if (MAP.portals)
    for (const p of MAP.portals) {
      const o = { s: 'portal', x: p.x * T + 16 - 64, y: (p.y + 1) * T - 176, tint: '#46d9ff', ta: 0.75 };
      list.push({ k: (p.y + 1) * T, o, b: objBox(o), portal: 1 });
    }
  for (const e of [
    ...MONS,
    ...ALLY,
    ...NPCE.filter(n => !n.dentro),
    ...CITIZ,
    ...(typeof remotes === 'function' ? remotes() : []),
    ...CORPSES,
    ...(P && !P.dead ? [P] : P && P.dead ? [P] : []),
  ]) {
    const [x, y] = pos(e);
    if (x > camX - 160 && x < camX + vw + 96 && y > camY - 160 && y < camY + vh + 160)
      list.push({ k: y + T - (e.deadT ? 20 : 0), e, x, y });
  }
  list.sort((a, b) => a.k - b.k);
  luzNoChao(ctx, MONS);
  reflexos(ctx, list, pocas);
  if (forca() && !MAP.inside) {
    const V = [];
    for (const { e, x, y } of list)
      if (e && !e.gig && !e.deadT) V.push({ x: x + 16, y: y + 26, pe: y + T - 3, k: e.scale || 1 });
    sombraDeGente(ctx, V);
    capimVivo(ctx, V);
  }
  FOTO.f = enfeite;
  for (const it of list) {
    if (it.qp) {
      drawQPortal(ctx, it.qp);
      continue;
    }
    if (it.fn) {
      it.fn(ctx);
      continue;
    }
    if (it.o) {
      const o = it.o,
        b = it.b,
        sobra = o.anim ? 96 : 4;
      // fora da tela não se desenha (v139): era mais da metade dos desenhos de cada quadro
      if (b.x > camX + vw + sobra || b.x + b.w < camX - sobra || b.y > camY + vh + sobra || b.y + b.h < camY - sobra)
        continue;
      let a = 1;
      if (
        P &&
        (o.occ ||
          /^(big|oak|pine|tall|maple|apple|cherry|house|temple|xtree|tent|portal|x:cas|x:sobrado|x:cabana|x:celeiro|x:capela|x:ferraria|x:iurta|x:barraca|x:moinho|x:torre|x:tenda|x:portao|x:arco|x:estatua|x:obelisco|x:cogumelo_g)/.test(
            o.s,
          ))
      ) {
        const px = pp[0] + 16,
          py = pp[1] + 8,
          by = it.k;
        const hw = (b.lw || b.w) / 2 - 6;
        if (px > b.cx - hw && px < b.cx + hw && py > b.foot - (b.lh || b.h) - 16 && py < by - 8 && pp[1] + T < by + 2)
          a = 0.5;
      }
      if (o.anim) drawObjAnim(ctx, o, a);
      else if (!balanca(ctx, o, a, b)) drawObj(ctx, o, a);
      telhado(ctx, o, b, a);
      halo(ctx, o, b);
    } else {
      const e = it.e,
        al =
          e.deadT && e !== P
            ? Math.max(0, 1 - Math.max(0, now - e.deadT - 700) / 800)
            : e === P && ADMF.fan && ACCT && ACCT.adm
              ? 0.5
              : 1,
        cs = e === P || e.cos;
      if (e.deadT && e.kind === 'm' && dissolve(ctx, e, it.x, it.y)) continue;
      if (cs) cosBack(ctx, e, it.x, it.y);
      drawSprite(ctx, e, it.x, it.y, al);
      if (cs) cosFront(ctx, e, it.x, it.y);
      rastroArma(ctx, e, it.x, it.y);
    }
  }
  respingos(ctx, list);
  $set_CORPSES(CORPSES.filter(c => now - c.deadT < 1500));
  const fi = Math.floor(now / 110) % 4;
  for (const f of chamasDe(MAP)) {
    if (f.x < camX - 40 || f.x > camX + vw + 40 || f.y < camY - 80 || f.y > camY + vh + 40) continue;
    const F = flames(f.k || 'fire')[(fi + ((f.x / 32) | 0)) % 4],
      s = (f.s || 1) * (1 + 0.07 * Math.sin(now / 70 + f.x) + 0.04 * Math.sin(now / 23 + f.y)),
      sw = 1 + 0.05 * Math.sin(now / 50 + f.y);
    ctx.drawImage(F, f.x - 12 * s * sw, f.y - 34 * s, 24 * s * sw, 48 * s);
    if (Math.random() < 0.05)
      part({
        x: f.x + rnd(-4, 4),
        y: f.y - 20 * s,
        vx: rnd(-12, 12),
        vy: rnd(-70, -40),
        life: rnd(500, 900),
        s0: 2.4,
        s1: 0.5,
        col: f.k === 'fire' || !f.k ? '#ffc062' : '#ffffff',
        shape: 'spark',
        drag: 0.99,
      });
  }
  if (MAP.kind === 'dungeon' && MAP.liquid.length) liquidBubbles();
  const FUM = fumacasDe(MAP),
    fumo = chamine();
  if (FUM)
    for (const s of FUM)
      if (Math.random() < fumo && s.x > camX && s.x < camX + vw && s.y > camY - 40 && s.y < camY + vh)
        part({
          x: s.x,
          y: s.y,
          vx: rnd(4, 12),
          vy: rnd(-22, -12),
          life: 3200,
          s0: 6,
          s1: 22,
          col: 'rgba(200,200,210,1)',
          shape: 'smoke',
          blend: 'source-over',
          a: 0.25,
          drag: 1,
        });
  // iluminação
  let target;
  if (MAP.kind === 'dungeon') target = MAP.amb;
  else if (MAP.inside)
    target = MAP.inside.castelo ? [22, 14, 16, MAP.inside.castelo > 1 ? 0.68 : 0.42] : [34, 18, 8, 0.5];
  else {
    const h = gameHour(),
      d =
        dayDark(h) +
        (WX.type === 'rain' ? (tempestade() ? 0.22 : 0.12) : WX.type === 'snow' ? 0.05 : 0) +
        (MAP.def.escuro || 0);
    const dusk = h >= 16 && h < 20 ? 1 - Math.abs(h - 18) / 2 : 0,
      ab = MAP.amb || [14, 16, 40];
    target = [ab[0] + dusk * 50, ab[1] + dusk * 10, ab[2] - dusk * 10, Math.min(0.75, d)];
    const zs = P && MAP.zonas && typeof zonaSombria === 'function' && zonaSombria(P.x, P.y);
    if (zs) target = [34, 12, 62, Math.max(target[3], zs.esc)];
  }
  for (let i = 0; i < 4; i++) amb[i] += (target[i] - amb[i]) * 0.05;
  /* v105: no celular e no Safari o mapa de luz é um pouco maior que a tela, fica preso ao chão e só é refeito a cada 3 quadros */
  const LM = LUZ9.m,
    dia = MAP.kind === 'city' && !MAP.inside && amb[3] < 0.06 && !FX.lit;
  cantos(dia);
  /* na Baixa do celular a luz é refeita a cada 4 quadros e o clarão das magias não força uma luz nova por quadro. Ela vai direto
     para a tela: com placa de vídeo, a cópia grande (LuzGrande) é uma passada a mais */
  const pobre = CELULAR && GFX.lvl === 'baixa',
    grande = guardaPronta(),
    cl = pobre ? 0 : clarao(); // relâmpago: o escuro abre por um instante
  const novaLuz =
    !dia &&
    (!LM ||
      LUZ9.M !== MAP ||
      (!pobre && (FX.lit || LUZ9.lit)) ||
      cl !== LUZ9.cl ||
      ++LUZ9.n >= (pobre ? 4 : 3) ||
      LUZ9.vw !== vw ||
      Math.abs(camX - LM - LUZ9.x) > LM - 2 ||
      Math.abs(camY - LM - LUZ9.y) > LM - 2);
  if (dia) {
    if (LUZG.pronta) LUZG.solta();
    LUZ9.M = null; // ao escurecer, o mapa de luz é feito na hora
    brilhosDoDia();
  }
  if (novaLuz) {
    LUZ9.n = 0;
    LUZ9.M = MAP;
    LUZ9.vw = vw;
    LUZ9.lit = !!FX.lit;
    LUZ9.cl = cl;
    LUZ9.x = camX - LM;
    LUZ9.y = camY - LM;
    const LX = LUZ9.x,
      LY = LUZ9.y;
    lx.setTransform(1, 0, 0, 1, 0, 0);
    lx.globalCompositeOperation = 'source-over';
    lx.clearRect(0, 0, lc.width, lc.height);
    lx.fillStyle = `rgba(${amb[0] | 0},${amb[1] | 0},${amb[2] | 0},${amb[3] * (1 - 0.62 * cl)})`;
    lx.fillRect(0, 0, lc.width, lc.height);
    lx.globalCompositeOperation = 'destination-out';
    const LT = luzTex(),
      L2 = lc.width / (vw + LM * 2),
      glows = [],
      night = amb[3];
    const hole = (x, y, r, s) => {
      const X = (x - LX) * L2,
        Y = (y - LY) * L2,
        RR = r * L2;
      if (X < -RR || Y < -RR || X > lc.width + RR || Y > lc.height + RR) return false;
      lx.globalAlpha = Math.min(1, s);
      lx.drawImage(LT, X - RR, Y - RR, RR * 2, RR * 2);
      lx.globalAlpha = 1;
      return true;
    };
    for (const l of luzesDe(MAP)) {
      if (l.jan !== undefined ? !janelaAcesa(l.jan) : l.n && night < 0.2) continue;
      const fl = l.f
        ? 0.88 + Math.sin(now / 95 + l.x) * 0.06 + Math.sin(now / 37 + l.y) * 0.04 + (Math.random() < 0.03 ? -0.08 : 0)
        : l.p !== undefined
          ? 0.8 + 0.25 * Math.sin(now / 520 + l.p)
          : 1;
      if (hole(l.x, l.y, l.r * fl, 0.95) && !l.lq) glows.push([l, fl]);
    }
    for (const p of FX.projs) hole(p.x, p.y, 70, 0.7);
    if (typeof animLights === 'function') animLights(hole);
    if (MAP.portals)
      for (const p of MAP.portals) {
        if (hole(p.px, p.py - 50, 190, 0.9))
          glows.push([{ x: p.px, y: p.py - 50, r: 190, c: [70, 210, 255], f: 1 }, 1]);
      }
    for (const r of FX.pillars) hole(r.x, r.y - 30, 110, 0.8 * (1 - r.t / r.life));
    if (P) {
      const [cx, cy] = ecen(P);
      hole(cx, cy, MAP.kind === 'dungeon' ? 170 : 200, 0.8);
    }
    abreNoEscuro(lx, LX, LY, L2, vw + LM * 2, vh + LM * 2, night);
    if (FX.lit) {
      lx.globalCompositeOperation = 'destination-out';
      lx.globalAlpha = 0.85 * (1 - FX.lit.t / FX.lit.life);
      lx.fillStyle = '#000';
      lx.fillRect(0, 0, lc.width, lc.height);
      lx.globalAlpha = 1;
    }
    tingeEscuro(lx, LX, LY, L2, vw + LM * 2, vh + LM * 2, night);
    // brilhos coloridos e vinheta entram no mesmo mapa de luz: uma única passada na tela inteira (era a parte mais pesada do quadro)
    if (gq().glow) {
      lx.globalCompositeOperation = 'lighter';
      for (const [l, fl] of glows) {
        const r = l.r * 0.75 * fl * L2,
          X = (l.x - LX) * L2,
          Y = (l.y - LY) * L2;
        let c = l.c;
        if (l.x2)
          c = [
            [255, 80, 80],
            [80, 255, 120],
            [255, 220, 80],
            [120, 160, 255],
          ][Math.floor(now / 500) % 4];
        lx.globalAlpha = Math.min(1, (l.f ? 0.2 : 0.12) * (0.4 + night * 0.8) * (MAP.kind === 'dungeon' ? 0.8 : 1));
        lx.drawImage(brilhoTex(c[0], c[1], c[2]), X - r, Y - r, r * 2, r * 2);
      }
    }
    if (MAP.kind === 'dungeon') {
      lx.globalCompositeOperation = 'lighter';
      lx.globalAlpha = 0.08;
      const f = MAP.fog;
      for (let i = 0; i < gq().fog; i++) {
        const x = lc.width * (0.5 + 0.55 * Math.sin(now / 9000 + i * 2.1)),
          y = lc.height * (0.5 + 0.45 * Math.cos(now / 11000 + i * 1.7)),
          r = 320 * L2;
        lx.drawImage(brilhoTex(f[0], f[1], f[2]), x - r, y - r, r * 2, r * 2);
      }
    } // neblina
    lx.globalCompositeOperation = 'source-over';
    lx.globalAlpha = 1;
    if (!VIG) {
      VIG = document.createElement('canvas');
      const w = lc.width,
        h = lc.height;
      VIG.width = w;
      VIG.height = h;
      const g = VIG.getContext('2d'),
        vg = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.4, w / 2, h / 2, Math.max(w, h) * 0.78);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(0,0,0,.42)');
      g.fillStyle = vg;
      g.fillRect(0, 0, w, h);
    }
    lx.drawImage(VIG, 0, 0);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'low';
  if (grande && !dia) {
    if (novaLuz || LUZG.q !== q) LUZG.nova(lc, LUZ9.x, LUZ9.y, vw + LM * 2, vh + LM * 2, q);
    LUZG.cola(ctx, Math.round(camX * q), Math.round(camY * q));
  } else if (!dia) ctx.drawImage(lc, LUZ9.x, LUZ9.y, vw + LM * 2, vh + LM * 2);
  ctx.setTransform(q, 0, 0, q, -camX * q, -camY * q);
  if (MAP.portals)
    for (const p of MAP.portals) {
      if (Math.abs(p.px - camX - vw / 2) > vw || Math.abs(p.py - camY - vh / 2) > vh) continue;
      for (let i = 0; i < 2; i++)
        part({
          x: p.px + rnd(-26, 26),
          y: p.py + rnd(-70, 10),
          vx: rnd(-10, 10),
          vy: rnd(-40, -10),
          life: 900,
          s0: rnd(4, 8),
          col: pick(['#46d9ff', '#9ff3ff', '#ffffff']),
        });
    }
  if (MAP.portal) {
    const p = MAP.portal;
    for (let i = 0; i < 2; i++)
      part({
        x: p.x + rnd(-26, 26),
        y: p.y + rnd(-10, 60),
        vx: rnd(-10, 10),
        vy: rnd(-40, -10),
        life: 900,
        s0: rnd(4, 8),
        col: pick(['#c58cff', '#8f6bff', '#ffffff']),
      });
  }
  if (MAP.kind === 'dungeon' && MAP.exit && Math.random() < 0.3) {
    const x = MAP.exit[0] * T + 16,
      y = MAP.exit[1] * T + 20;
    part({ x: x + rnd(-12, 12), y, vy: rnd(-50, -20), life: 800, s0: 5, col: '#9fd0ff' });
  }
  FOTO.f = 1;
  brilhoVivo(ctx);
  raios(ctx, list);
  feixes(ctx);
  bichos(ctx);
  drawFX(ctx);
  if (typeof drawAnims === 'function') drawAnims(ctx, 't');
  if (typeof admDraw === 'function') admDraw(ctx);
  if (typeof drawBubbles === 'function') drawBubbles(ctx);
  drawWalkTrail(ctx);
  if (typeof drawFarmBubbles === 'function' && MAP.id === 'casa') drawFarmBubbles(ctx);
  // nomes e barras
  for (const it of list) {
    const e = it.e;
    if (!e || e.deadT) continue;
    const cx = it.x + 16,
      top = it.y + T - spriteTop(e) - 4 - (e.lift || 0);
    if (e.emo) drawEmote(ctx, e, cx, top - 6);
    if (e === P) {
      if (CH.look.tt && !PT)
        label(CH.look.tt, cx, top - 9, titCor(CH.look.tt), 'italic 800 8px "Nunito Sans", sans-serif');
      if (GL.min && !PT) guildaNome(GL.min, cx, top - (CH.look.tt ? 19 : 9));
      label(CH.name, cx, top + 2, '#ffffff');
      hpbar(cx, top + 5, P.hp / STATS.mhp);
      if (P.shield > 0) hpbar(cx, top + 11, Math.min(1, P.shield / STATS.mhp), 30, '#ffe08a');
      if (P.gather) {
        const k = (now - P.gather.t0) / P.gather.dur;
        hpbar(cx, top - 10, k, 34, '#7fd3ff');
      }
    } else if (e.kind === 'n') {
      label(e.n, cx, top + 2, e.id === 'lia' ? '#ff9ed2' : '#f2d488');
      label(e.role, cx, top + 12, '#e6dcc2', 'italic 700 8px "Nunito Sans", sans-serif');
    } else if (e.kind === 'm' && e.dummy) label('Fantoche', cx, top, '#e6dcc2');
    else if (e.gig) {
    } else if (e.bt) {
      label(e.M.n, cx, top, '#ff8a8a');
      hpbar(cx, top + 3, e.hp / e.mhp, 34, '#ef4444');
    } else if (e.kind === 'm') {
      // no celular só o alvo, o chefe e o monstro marcado mostram o nome; os outros, só a vida
      if (!noCel || e.boss || e === P.tgt || (e.nid && e.nid === MARCA.n))
        label(
          (e.nid && e.nid === MARCA.n ? '☠ ' : '') + (e.boss ? '★ ' : '') + e.M.n + ' · ' + fmt(e.lvl),
          cx,
          top,
          e.nid && e.nid === MARCA.n ? '#ffffff' : nameCol(e),
          e.boss || (e.nid && e.nid === MARCA.n) ? '800 11px Cinzel, serif' : undefined,
        );
      hpbar(cx, top + 3, e.hp / e.mhp, e.boss ? 46 : 30);
    } else if (e.kind === 'r' && e.mhp && PT) {
      label(e.name, cx, top, '#9fd4ff');
      hpbar(cx, top + 3, e.hp / e.mhp, 34);
    } else if (e.kind === 'r') {
      if (e.look && e.look.tt)
        label(
          String(e.look.tt).slice(0, 24),
          cx,
          top - 9,
          titCor(e.look.tt),
          'italic 800 8px "Nunito Sans", sans-serif',
        );
      if (e.g) guildaNome(e.g, cx, top - (e.look && e.look.tt ? 19 : 9));
      label(e.name, cx, top + 2, OL.party.some(q => q.id === e.rid) ? '#7fd3ff' : '#9ff0c8');
      label('nv ' + fmt(e.lvl || 1), cx, top + 12, '#c9e8d8', '700 8px "Nunito Sans", sans-serif');
    } else if (e.kind === 'm' && e.pvp) {
      label(e.M.n, cx, top, '#ff9a9a', '800 11px Cinzel, serif');
      hpbar(cx, top + 3, e.hp / e.mhp, 40);
    } else if (e.kind === 'a' && e.pm) {
      label(e.M.n.split(' · ')[0], cx, top, '#9fe3ff');
      hpbar(cx, top + 3, e.hp / e.mhp, 30, '#5bc0eb');
    } else if (e.kind === 'a' && e.ah) {
      label(e.M.n.split(' · ')[0], cx, top, '#7fd3ff');
      hpbar(cx, top + 3, e.hp / e.mhp, 30, '#5bc0eb');
    } else if (e.kind === 'a' && e.pet) {
      const p = PETS.find(x => x.id === CH.pets.active);
      if (p)
        label(
          petName(p, CH.pets.owned[p.id]).split(',')[0],
          cx,
          top + 4,
          '#a9d4ff',
          '700 8px "Nunito Sans", sans-serif',
        );
    }
  }
  if (MAP.nodes && (MAP.kind === 'city' || (RUN && (RUN.d.mina || RUN.d.caca)) || MAP.sec))
    for (const n of MAP.nodes) {
      const x = n.x * T + 16,
        y = n.y * T - 12;
      if (x < camX || x > camX + vw || y < camY || y > camY + vh) continue;
      const G = n.lbl ? { n: n.lbl } : GATHER[n.k];
      if (!G || n.k === 'oca') continue; // a parede oca não se anuncia
      ctx.globalAlpha = 0.7 + 0.3 * Math.sin(now / 400 + n.x);
      label(G.n, x, y - (n.k === 'pesca' ? -20 : 8), '#a9e8ff', '800 8px "Nunito Sans", sans-serif');
      ctx.globalAlpha = 1;
    }
  $set_TX(TX.filter(t => now - t.t0 < 1100));
  for (const t of TX) {
    if (t.x < camX - 60 || t.x > camX + vw + 60) continue;
    const k = (now - t.t0) / 1100;
    ctx.globalAlpha = 1 - k * k;
    label(
      t.t,
      t.x,
      t.y - k * 30,
      t.c,
      (t.big ? '900 16px' : t.small ? '800 10px' : '900 13px') + ' "Nunito Sans", sans-serif',
    );
    ctx.globalAlpha = 1;
  }
  drawArredores(ctx);
  drawClima(ctx);
  relampago(ctx);
  // tela: vinheta, flash
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (FX.flash) {
    ctx.globalAlpha = FX.flash.a * (1 - FX.flash.t / FX.flash.life);
    ctx.fillStyle = FX.flash.col;
    ctx.fillRect(0, 0, cw, ch_);
    ctx.globalAlpha = 1;
  }
  if (GFX.showFps) {
    ctx.font = '800 11px "Nunito Sans", sans-serif';
    /* no celular a barra de magias cobria o canto de baixo: fica embaixo do ouro */
    ctx.textAlign = CELULAR ? 'right' : 'left';
    ctx.fillStyle = GFX.fps < 30 ? '#ff8a8a' : GFX.fps < 45 ? '#ffd166' : '#9ff0c8';
    const X = CELULAR ? cw - 8 : 8,
      Y = CELULAR ? 122 : ch_ - 8;
    ctx.fillText(`${Math.round(GFX.fps)} FPS · ${GFX.lvl} ${dpr.toFixed(1)}x · ${Math.round(GFX.js || 0)} ms`, X, Y);
    if (LIMITE.ms) ctx.fillText('limite do aparelho: 30', X, Y + 14);
    if (ECON.txt) {
      ctx.font = '800 9px "Nunito Sans", sans-serif';
      ctx.fillText(ECON.txt, X, Y + (LIMITE.ms ? 27 : 13));
    }
    ctx.textAlign = 'left';
  }
  if (typeof admHud === 'function') admHud(ctx);
  const z = zoneName();
  if (z[0] !== area) {
    area = z[0];
    uiArea(z);
  }
  upsInicia();
  upsPinta();
  corDeCinema();
}

/* trilha até o destino (NPC, ponto de coleta ou lugar clicado no mapa) */
function drawWalkTrail(c) {
  if (!P || !P.path || P.path.length < 2) return;
  const L = P.path,
    t = now / 120;
  c.save();
  for (let i = 0; i < L.length; i++) {
    if (i % 2) continue;
    const p = L[i],
      a = Math.min(1, (L.length - i) / 6) * 0.85;
    c.globalAlpha = a * (0.65 + 0.35 * Math.sin(t - i * 0.6));
    c.fillStyle = '#ffe08a';
    c.beginPath();
    c.arc(p.x * T + 16, p.y * T + 22, 3.4, 0, 7);
    c.fill();
  }
  const e = L[L.length - 1],
    k = (now % 1200) / 1200;
  c.globalAlpha = 1 - k;
  c.strokeStyle = '#ffd166';
  c.lineWidth = 2.5;
  c.beginPath();
  c.ellipse(e.x * T + 16, e.y * T + 26, 8 + k * 10, (8 + k * 10) * 0.45, 0, 0, 7);
  c.stroke();
  const n = P.talk && P.talk.kind === 'n' ? P.talk : null;
  if (n) {
    const [x, y] = pos(n);
    c.globalAlpha = 0.8;
    c.fillStyle = '#ffd166';
    c.beginPath();
    const by = y - 44 + Math.sin(now / 200) * 3;
    c.moveTo(x + 16, by + 8);
    c.lineTo(x + 10, by);
    c.lineTo(x + 22, by);
    c.fill();
  }
  c.restore();
}

export {
  LIMITE,
  fpsBom,
  semPlaca,
  sonda,
  placaVideo,
  gq,
  GFX,
  cv,
  label,
  lx,
  ctx,
  render,
  zoomTela,
  ZOOM,
  gfxTick,
  nameCol,
  setGfx,
  resize,
  drawWalkTrail,
  flames,
  zoneName,
};
export function $set_area(v) {
  return (area = v);
}
export function $set_zoneName(v) {
  return (zoneName = v);
}
export function $set_render(v) {
  return (render = v);
}
export function $set_drawWalkTrail(v) {
  return (drawWalkTrail = v);
}
