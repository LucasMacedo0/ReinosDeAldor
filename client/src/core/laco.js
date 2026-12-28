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
import { chaoFolga } from '../motor/desenho/chao.js';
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
    if (MAP && !window.SV_ON) render();
  }
  drawFishUI();
  uiTick();
  requestAnimationFrame(frame);
  medeQuadro(t, performance.now() - ini);
  /* o tempo que sobrou até o próximo quadro vai para montar o chão que ainda falta */
  const d = t - tAnt;
  tAnt = t;
  if (d > 3 && d < 50) PERIODO = Math.min(d, PERIODO * 0.9 + d * 0.1);
  if (SCREEN === 'game' && MAP && MAP.chunks) chaoFolga(t + PERIODO - 1, !RUN && !MONS.length);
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
