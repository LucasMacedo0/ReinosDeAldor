import { ALB } from '../motor/desenho/ajustes-safari.js'; // ordem de carga
import { calcStats, STATS } from '../regras/atributos.js';
import { saveAcct, CH, ADMF } from '../servicos/conta.js';
import { CLOUD } from '../servicos/nuvem.js';
import {
  MAP,
  dt,
  dpr,
  TX,
  $set_lastSave,
  lastSave,
  now,
  RUN,
  MONS,
  $set_lastStat,
  lastStat,
  P,
  $set_dt,
  $set_now,
} from './estado.js';
import { updFX, FX } from '../motor/efeitos/particulas.js';
import { maxMon } from '../jogo/dungeon/andares.js';
import { updTele, updMonsters, spawnMon } from '../jogo/combate/monstros.js';
import { updZones } from '../jogo/combate/habilidades.js';
import { updPlayer } from '../jogo/heroi/movimento.js';
import { autoTarget, macroTick } from '../jogo/combate/macro.js';
import { updCitizens, updAllies } from '../jogo/pets/aliados.js';
import { updArena } from '../jogo/combate/arena.js';
import { updParty } from '../jogo/heroi/grupo.js';
import { updFishing } from '../jogo/profissoes/pesca.js';
import { updWeather } from '../jogo/mundo/clima.js';
import { render, zoomTela, ZOOM, gfxTick, sonda, LIMITE, GFX, placaVideo } from '../motor/desenho/quadro.js';
import { CELULAR, ECON } from '../motor/desenho/carimbos.js';
import { AQUECE, chaoFolga } from '../motor/desenho/chao.js';
import { SCREEN, log } from '../interface/base.js';
import { drawTitle } from '../interface/entrada/titulo.js';
import { progParado } from '../servicos/progresso-offline.js';
import { uiTick } from '../interface/hud/hud.js';
import { drawFishUI } from '../interface/janelas/pesca.js';
import { zoomChefe79 } from '../interface/hud/tela-livre.js';
/* ---------------- laço ---------------- */
const VOLTA_MON = 4500; // v144: era 3 s
let titT = 0,
  last = performance.now(),
  VT = performance.now();
/* um passo do jogo, sem desenhar: usado com a janela aberta e também minimizada */
function passo(t) {
  const rd = Math.min(50, t - last);
  last = t;
  VT += rd * ADMF.ts;
  $set_now(VT);
  $set_dt(Math.min(250, rd * ADMF.ts));
  if (ADMF.infmp && P && STATS) P.mp = STATS.mmp;
  if (!(CH && P && MAP)) return;
  if (now - lastStat > 1000) {
    $set_lastStat(now);
    calcStats(CH);
  }
  if (RUN && !RUN.espera2) {
    if (!RUN.bossAlive || MONS.length < 4) {
      // cada monstro volta 4,5 s depois de cair
      const F = RUN.volta || (RUN.volta = []),
        falta = maxMon() - MONS.length;
      while (F.length < falta) F.push(now + VOLTA_MON);
      if (falta <= 0) F.length = 0;
      else if (F.length && now >= F[0]) {
        F.shift();
        spawnMon();
      }
    }
  }
  macroTick();
  autoTarget();
  updMonsters();
  updArena();
  updPlayer();
  updAllies();
  if (typeof updParty === 'function') updParty();
  updZones();
  updTele();
  updCitizens();
  updFishing();
  if (Date.now() - lastSave > 10000) {
    $set_lastSave(Date.now());
    saveAcct(1);
  }
}
/* janela minimizada: recupera em passos de 50 ms o que passou desde a última batida */
function fundoPasso(t) {
  if (CLOUD.halt || SCREEN !== 'game') {
    last = t;
    return;
  }
  if (t - last > 20000) {
    parado(t - last);
    last = t - 50;
  }
  let n = 0;
  while (t - last >= 50 && n++ < 40) {
    passo(last + 50);
    updFX(dt);
  }
  if (t - last > 2000) last = t;
  FX.parts.length = 0;
  if (FX.s3.length > 60) FX.s3.splice(0, FX.s3.length - 60);
  if (TX.length > 40) TX.splice(0, TX.length - 40);
}
/* o aparelho parou o jogo de verdade (celular bloqueado, PC dormindo) */
function parado(ms) {
  if (ms > 60000 && typeof progParado === 'function') progParado(ms);
}
/* v107: um erro num quadro nunca para o jogo: o próximo quadro sempre vem */
let FALHA = 0,
  BOM = 0;
/* erro dentro do jogo: vai para o servidor e aparece no chat, para dar para contar o que foi */
const ERROS = new Set();
try {
  localStorage.removeItem('aldor-erros'); // v150: a lista fica só no servidor
} catch (e) {}
function erroVisto(e) {
  const onde = String((e && e.stack) || '')
      .split('\n')
      .slice(1, 4)
      .map(l =>
        l
          .trim()
          .replace(/^at /, '')
          .replace(/https?:\/\/[^/]+\//, ''),
      )
      .join(' < '),
    txt = `${(e && e.message) || e} · ${onde}`.slice(0, 300);
  if (ERROS.has(txt) || ERROS.size > 4) return;
  ERROS.add(txt);
  try {
    if (window.ONLINE && window.olErro) window.olErro(txt);
  } catch (x) {}
  try {
    log(`O jogo tropeçou num erro e continuou. Mande esta linha para quem cuida do jogo: ${txt}`, 'r');
  } catch (x) {}
}
function frame(t) {
  try {
    quadro(t);
    /* v144: dois segundos sem tropeço zeram a conta. Antes ela só crescia, e o jogo ficava em 5 quadros por segundo */
    if (FALHA && ++BOM > 120) FALHA = BOM = 0;
  } catch (e) {
    BOM = 0;
    if (FALHA++ < 5) console.error(e);
    erroVisto(e);
    setTimeout(() => requestAnimationFrame(frame), FALHA > 50 ? 100 : 16);
  }
}
function quadro(t) {
  if (CLOUD.halt) return; // conta aberta em outro lugar: o jogo para aqui
  if (AQUECE.on && SCREEN === 'game') {
    /* viajando: a tela está coberta, e todo o tempo vai para pintar o chão (chao.js) */
    last = tAnt = t;
    requestAnimationFrame(frame);
    return;
  }
  const ini = performance.now();
  if (t - last > 20000 && SCREEN === 'game') parado(t - last);
  gfxTick(t);
  if (ZOOM.z !== ZOOM.al) {
    ZOOM.z += (ZOOM.al - ZOOM.z) * 0.22;
    if (Math.abs(ZOOM.z - ZOOM.al) < 0.004) ZOOM.z = ZOOM.al;
    zoomTela();
  }
  if (typeof zoomChefe79 === 'function') zoomChefe79();
  try {
    /* aparelho lento: o tempo que passou entra em pedaços de 50 ms. Antes o que passava disso se perdia, o jogo andava em
       câmera lenta e as magias ficavam mais tempo na tela, uma por cima da outra, deixando tudo ainda mais lento */
    for (let i = 0; i < 4 && t - last > 58 && t - last < 1500 && SCREEN === 'game'; i++) {
      passo(last + 50);
      updFX(dt);
    }
    passo(t);
  } catch (e) {
    /* um erro nas regras não impede a tela de ser desenhada */
    if (FALHA++ < 5) console.error(e);
    BOM = 0;
    erroVisto(e);
  }
  drawTitle();
  if (SCREEN === 'login' || SCREEN === 'chars') {
    if (sonda(t)) return void requestAnimationFrame(frame);
    if (SCREEN === 'chars') uiTick();
    setTimeout(() => requestAnimationFrame(frame), 90);
    return;
  } // imagem parada: quase nada para fazer
  updFX(dt);
  updWeather();
  if (SCREEN === 'game' || t - titT >= 48) {
    titT = t;
    if (MAP && !window.SV_ON && !ECON.para) render();
  }
  drawFishUI();
  uiTick();
  requestAnimationFrame(frame);
  if (CELULAR) testaAparelho(t);
  medeQuadro(t, performance.now() - ini);
  /* o tempo que sobrou até o próximo quadro vai para montar o chão que ainda falta */
  const d = t - tAnt;
  tAnt = t;
  if (d > 3 && d < 50) PERIODO = Math.min(d, PERIODO * 0.9 + d * 0.1);
  if (SCREEN === 'game' && MAP && MAP.chunks) chaoFolga(t + PERIODO - 1, !RUN && !MONS.length);
}
/* v167: teste do aparelho. Cada celular tem um ponto fraco diferente, e daqui não dá para adivinhar qual. Com o jogo abaixo de
   28 quadros, ele troca um caminho de desenho por vez durante um segundo e pouco, compara com antes e depois, e fica só com o que
   rendeu mais de 12%. Roda uma vez por visita e guarda o resultado neste aparelho */
const PROVAS = ['alb', 'lad', 'css', 'meia', 'para'], // cada prova troca o que está valendo pelo contrário
  /* só estas podem ficar: não mudam nada na imagem. As outras servem para saber onde está o peso e voltam ao que eram */
  FICA = ['alb', 'lad'],
  TA = { ligado: 0, feito: 0, ult: 0, L: [], i: -1, fase: 0, t0: 0, a: 0, b: 0, res: [] };
const poeCss = () => document.body.classList.toggle('econ', !!ECON.css);
try {
  const g = CELULAR && JSON.parse(localStorage.getItem('aldor-econ') || 'null');
  if (g) for (const k of FICA) if (g[k] === 0 || g[k] === 1) ECON[k] = g[k];
} catch (e) {}
function testaAparelho(t) {
  const gap = t - TA.ult;
  TA.ult = t;
  if (TA.feito) return;
  if (SCREEN !== 'game' || document.hidden || gap > 1500 || t - GFX.desde < 12e3 || LIMITE.ms) {
    if (TA.ligado) desfaz();
    TA.t0 = 0;
    return;
  }
  if (!TA.ligado) {
    /* seis segundos seguidos abaixo de 28 */
    if (!TA.t0) ((TA.t0 = t), (TA.L = []));
    TA.L.push(gap);
    if (t - TA.t0 < 6e3) return;
    const lento = TA.L.length < 28 * 6;
    TA.t0 = 0;
    if (!lento) return;
    Object.assign(TA, { ligado: 1, i: -1, fase: 0, res: [], L: [], t0: t });
    GFX.teste = 1;
    return;
  }
  if (t - TA.t0 < 250) return; // o quadro da troca não conta
  TA.L.push(gap);
  const k = PROVAS[Math.max(0, TA.i)];
  if (t - TA.t0 < (k === 'para' && TA.fase ? 700 : 1500)) return;
  const m = TA.L.sort((a, b) => a - b)[TA.L.length >> 1];
  TA.L = [];
  TA.t0 = t;
  if (TA.i < 0) {
    TA.a = m;
    TA.i = 0;
    TA.fase = 1;
    TA.velho = ECON[PROVAS[0]];
    return troca(PROVAS[0], 1 - ECON[PROVAS[0]]);
  }
  if (TA.fase) {
    TA.b = m;
    TA.fase = 0;
    troca(k, TA.velho);
    return;
  }
  /* m = de volta ao normal: só vale o que ganhou das duas medidas */
  const bom = TA.b < Math.min(TA.a, m) * 0.88;
  TA.res.push(`${k} ${Math.round(TA.b)}${bom ? '*' : ''}`);
  TA.a = m;
  /* os ladrilhos só existem na cidade: numa dungeon a diferença é acaso */
  if (bom && FICA.includes(k) && (k !== 'lad' || MAP.kind === 'city')) {
    troca(k, 1 - TA.velho);
    TA.a = TA.b;
  }
  /* a última congela a imagem por um instante: nunca no meio de uma luta */
  if (++TA.i < PROVAS.length && !(PROVAS[TA.i] === 'para' && (MONS.length || window.SV_ON))) {
    TA.fase = 1;
    TA.velho = ECON[PROVAS[TA.i]];
    return troca(PROVAS[TA.i], 1 - TA.velho);
  }
  TA.feito = 1;
  TA.ligado = GFX.teste = 0;
  ECON.txt = `${Math.round(m)} · ${TA.res.join(' · ')}`;
  try {
    localStorage.setItem('aldor-econ', JSON.stringify({ alb: ECON.alb, lad: ECON.lad }));
    if (window.ONLINE && window.olErro)
      window.olErro(
        `Teste do aparelho (ms por quadro): normal ${ECON.txt} · contas ${(GFX.js || 0).toFixed(0)} · ${dpr.toFixed(2)}x`,
      );
  } catch (e) {}
}
function troca(k, v) {
  ECON[k] = v;
  if (k === 'css') poeCss();
}
/* saiu do jogo no meio do teste: tudo volta como estava, e o teste recomeça depois */
function desfaz() {
  if (TA.i >= 0 && TA.fase) troca(PROVAS[TA.i], TA.velho);
  TA.ligado = GFX.teste = 0;
  TA.L = [];
}
/* FPS baixo por meio minuto seguido: manda uma linha com o que gastou o tempo (uma vez por visita), para dar para achar a causa */
const MED = { cop: 0, n: 0, js: 0, t0: 0, ruim: 0, foi: 0, ult: 0, max: 0 };
function medeQuadro(t, js) {
  GFX.js = (GFX.js || js) * 0.95 + js * 0.05;
  const gap = t - MED.ult;
  MED.ult = t;
  /* janela coberta, aba parada ou sem foco: o navegador segura os quadros de propósito */
  if (gap > 1500 || document.hidden || !document.hasFocus()) {
    MED.n = MED.js = MED.ruim = MED.max = 0;
    MED.t0 = t;
    return;
  }
  MED.max = Math.max(MED.max, gap);
  MED.n++;
  MED.js += js;
  if (!MED.t0) MED.t0 = t;
  if (t - MED.t0 < 5000) return;
  const fps = (MED.n * 1000) / (t - MED.t0),
    conta = MED.js / MED.n,
    maior = MED.max,
    copias = (ALB.cop - MED.cop) / MED.n;
  MED.cop = ALB.cop;
  MED.t0 = t;
  MED.n = MED.js = MED.max = 0;
  if (SCREEN !== 'game' || document.hidden || MED.foi) return;
  MED.ruim = fps < 30 ? MED.ruim + 1 : 0;
  if (MED.ruim < 6) return;
  MED.foi = 1;
  try {
    if (window.ONLINE && window.olErro)
      window.olErro(
        `FPS baixo: ${fps.toFixed(0)} · contas ${conta.toFixed(1)} ms · cópias ${copias.toFixed(1)} · teto ${LIMITE.ms.toFixed(0)} · maior pausa ${maior.toFixed(0)} ms · gráficos ${GFX.mode}/${GFX.lvl} ${dpr.toFixed(2)}x · tela ${innerWidth}x${innerHeight} · monstros ${MONS.length} · aberto há ${Math.round(t / 60e3)} min · placa ${placaVideo().slice(0, 70)} · ${
          (/(Edg|OPR|Firefox|Electron|Chrome|Version)\/[\d.]+/.exec(navigator.userAgent) || ['?'])[0]
        }`,
      );
  } catch (e) {}
}
let tAnt = 0,
  PERIODO = 16.7;

export { fundoPasso, VT, frame };
