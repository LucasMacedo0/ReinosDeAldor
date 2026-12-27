/* =====================================================================
   TORRE: ANDARES ESPECIAIS E SUBIDA EM DUPLA
   Especiais: a cada 25 andares o andar tem uma regra só dele (vale
   sozinho e em dupla).
   Dupla: dois jogadores do mesmo grupo sobem juntos, com monstros bem
   mais fortes. O recorde fica em torre.d e tem ranking próprio. Não dá
   fragmentos nem fichas: vale o ranking e três títulos.
   ===================================================================== */
import { fmt, esc, $ } from '../../core/util.js';
import { STATS } from '../../regras/atributos.js';
import { CH, salvaJa } from '../../servicos/conta.js';
import { TORRE_MAX, TORRE_MARCOS2, TORRE_PESOS } from '../../dados/torre.js';
import { P, RUN, MONS, $set_MONS, $set_ALLY, now, camX, camY, vw, vh } from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { FX, flash, ecen, efeet, rnd } from '../../motor/efeitos/particulas.js';
import { eColumn, eShock } from '../../motor/efeitos/pecas.js';
import { floorInfo, $set_floorInfo } from './andares.js';
import { loadFloor, $set_loadFloor, startRun, $set_startRun } from '../mundo/viagem.js';
import { makeMon, $set_makeMon } from '../combate/monstros.js';
import { log, banner, uiCloseAll, uiDead } from '../../interface/base.js';
import { OL } from '../../rede/online.js';
import { GDG, gSend, gClose, startRun0 } from '../../rede/dungeon-grupo.js';
import { PT } from '../../rede/partidas.js';
import { ARREDOR } from '../eventos/arredores-estado.js';
import {
  DUPLA,
  TORJ,
  torreDe,
  torreDg,
  torreCarrega,
  torreRelogio,
  torreHud,
  torreFim,
  torreSai,
  ganhaTitulo,
  nAnd,
  openTorre,
} from './torre.js';

/* ---------- andares especiais ---------- */
const REGRAS = [
  ['escuro', 'Escuridão', 'Só dá para ver bem perto do herói.'],
  ['lava', 'Chão em erupção', 'O chão explode em volta de você. Não fique parado.'],
  ['gigantes', 'Gigantes', 'São poucos monstros, mas enormes e muito resistentes.'],
  ['seca', 'Sem poções', 'Neste andar as poções não funcionam.'],
];
const regraDe = f => (f % 25 === 0 ? REGRAS[(f / 25 - 1) % REGRAS.length] : null),
  regra = () => (RUN && RUN.d.torre && RUN.regra) || '';
{
  const f0 = floorInfo;
  $set_floorInfo(function (d, f) {
    const o = f0(d, f),
      r = d.torre && regraDe(f);
    if (r && r[0] === 'gigantes') o.kills = 12;
    return o;
  });
  const l0 = loadFloor;
  $set_loadFloor(function () {
    l0();
    if (!RUN || !RUN.d.torre) return;
    const r = regraDe(RUN.floor);
    RUN.regra = r ? r[0] : '';
    RUN.semPocao = RUN.regra === 'seca';
    if (!r) return;
    const run = RUN,
      f = RUN.floor;
    setTimeout(() => {
      if (RUN !== run || RUN.floor !== f) return;
      banner(`Andar especial: ${r[1]}`, r[2]);
      log(`Andar especial: ${r[1]}. ${r[2]}`, 'p');
      sfx('bell');
    }, 900);
  });
  const m0 = makeMon;
  $set_makeMon(function (key, x, y, boss) {
    const m = m0(key, x, y, boss);
    if (!RUN || !RUN.d.torre) return m;
    if (!boss && regraDe(RUN.floor) && regraDe(RUN.floor)[0] === 'gigantes') {
      m.mhp = m.hp = m.mhp * 5;
      m.atk *= 1.3;
      m.scale *= 1.55;
    }
    const peso = RUN.dupla || RUN.espera2 ? 0 : TORJ.pesoAtivo || 0;
    if (peso) {
      m.mhp = m.hp = m.mhp * TORRE_PESOS[peso][0];
      m.atk *= TORRE_PESOS[peso][1];
    }
    if (RUN.dupla) {
      /* em dupla: bem mais fortes do que na subida sozinho */
      m.mhp = m.hp = m.mhp * 3.4;
      m.atk *= 1.8;
    }
    return m;
  });
}
/* escuridão: um véu com um buraco em volta do herói */
ARREDOR.sobre = c => {
  if (regra() !== 'escuro' || !P) return;
  const [x, y] = ecen(P),
    g = c.createRadialGradient(x, y - 10, 60, x, y - 10, 215);
  g.addColorStop(0, 'rgba(3,3,9,0)');
  g.addColorStop(1, 'rgba(3,3,9,.97)');
  c.fillStyle = g;
  c.fillRect(camX - 20, camY - 20, vw + 40, vh + 40);
};
/* erupção: avisa no chão e explode pouco depois */
setInterval(() => {
  if (regra() !== 'lava' || RUN.fimT || RUN.espera2 || !P || P.dead) return;
  const [x, y] = efeet(P),
    dano = STATS.mhp * 0.22 + STATS.def * 0.4;
  FX.tele.push({ x: x + rnd(-40, 40), y: y + rnd(-26, 26), r: 44, t: 0, dur: 1250, dmg: dano });
  FX.tele.push({ x: x + rnd(-170, 170), y: y + rnd(-110, 110), r: 52, t: 0, dur: 1250, dmg: dano });
}, 1500);

/* ---------- subida em dupla ---------- */
const parceiro = () => (OL.party || []).filter(q => q.id !== OL.me),
  podeDupla = () => !!(window.ONLINE && OL.on && (OL.party || []).length === 2);
async function vai(f) {
  const run = RUN,
    d = torreDg(f);
  try {
    await torreCarrega(d);
  } catch (e) {}
  if (RUN !== run) return false;
  RUN.d = d;
  RUN.floor = f;
  RUN.kills = 0;
  RUN.fimT = 0;
  if (P && P.dead) {
    P.dead = false;
    P.deadT = 0;
    uiDead(false);
  }
  flash('#ffffff', 0.5);
  loadFloor();
  torreRelogio();
  torreHud();
  return true;
}
async function duplaEntra() {
  if (!podeDupla()) return log('Para subir em dupla, monte um grupo com exatamente 2 jogadores.', 'w');
  if (OL.pvp || PT) return log('Termine a luta antes de entrar na Torre.', 'w');
  if (OL.dg) gClose(true);
  const f = Math.min(TORRE_MAX, (torreDe().d || 0) + 1),
    d = torreDg(f);
  uiCloseAll();
  TORJ.pesoAtivo = 0; // o modo desafio é só da subida sozinho
  $set_ALLY([]);
  await startRun0(d, f, 'manual');
  if (!RUN || !RUN.d.torre) return;
  RUN.dupla = 1;
  RUN.espera2 = now;
  RUN.tF = now + 9e8;
  $set_MONS([]);
  OL.dg = { role: 'host', key: 'g:' + OL.me, d: 'torre2', guests: new Set() };
  gSend({ k: 'open', d: 'torre2', f, key: OL.dg.key });
  torreHud(1);
  espera(true);
}
/* tela de espera: nada acontece na Torre até o parceiro aceitar */
function espera(on) {
  let el = $('torEsp');
  if (!on) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('div');
    el.id = 'torEsp';
    el.className = 'frame';
    el.setAttribute('role', 'status');
    $('hud').append(el);
    el.addEventListener('click', e => e.target.closest('button') && torreSai());
  }
  const s = Math.max(0, Math.ceil((ESPERA - (now - RUN.espera2)) / 1000)),
    nome = parceiro()[0] ? parceiro()[0].name : 'o parceiro';
  el.innerHTML = `<b>Torre em dupla</b><span>Esperando ${esc(nome)} aceitar o convite…</span><small>A subida começa quando ele entrar. ${s} s</small><button class="sbtn">Cancelar</button>`;
}
GDG.extra.torre2 = o => torreDg(Math.max(1, Math.min(TORRE_MAX, Math.floor(+(o && o.f) || 1))));
GDG.aoEntrar = d => (d.torre ? { td: torreDe().d || 0 } : {});
/* o parceiro entrou: a subida começa no andar que os dois já podem tentar */
GDG.entrou = (de, d) => {
  if (!RUN || !RUN.dupla || !RUN.espera2) return;
  RUN.espera2 = 0;
  espera(false);
  vai(Math.max(1, Math.min(RUN.floor, Math.floor(+d.td || 0) + 1)));
};
/* quem entrou segue o andar de quem abriu */
GDG.torreVai = async f => {
  if (GDG.torreIndo || !RUN || !RUN.d.torre) return;
  GDG.torreIndo = 1;
  try {
    const subiu = f === RUN.floor + 1,
      T = torreDe();
    if (subiu && RUN.floor > (T.d || 0)) {
      T.d = RUN.floor;
      marcos(T.d);
      salvaJa();
    }
    if (await vai(f)) RUN.tF += 4000; // quem manda no relógio é quem abriu
  } finally {
    GDG.torreIndo = 0;
  }
};
{
  const s0 = startRun;
  $set_startRun(async function (d, f, m) {
    await s0(d, f, m);
    if (d.torre && RUN && RUN.d === d && OL.dg && OL.dg.role === 'guest') {
      RUN.dupla = 1;
      TORJ.pesoAtivo = 0;
      torreRelogio();
      RUN.tF += 4000;
      torreHud();
    }
  });
}
function marcos(d) {
  for (const [n, nome] of TORRE_MARCOS2) if (d >= n) ganhaTitulo(nome, `andar ${nAnd(n)} da Torre em dupla`);
}
DUPLA.vence = () => {
  RUN.fimT = now;
  const f = RUN.floor,
    t = (now - RUN.tI) / 1000,
    T = torreDe(),
    recorde = f > (T.d || 0);
  if (recorde) T.d = f;
  marcos(T.d);
  const [x, y] = ecen(P);
  eColumn(x, y + 16, 60, 300, 'precisao', { life: 700 });
  for (let i = 0; i < 3; i++) eShock(x, y + 16, 60 + i * 34, 'precisao', { delay: i * 90, w: 7 });
  sfx('levelup', 0.6);
  $set_MONS([]);
  banner(`Andar ${nAnd(f)} vencido em dupla`, `${t.toFixed(1).replace('.', ',')} s${recorde ? ' · recorde novo' : ''}`);
  salvaJa();
  const run = RUN;
  setTimeout(() => RUN === run && P && !P.dead && vai(Math.min(TORRE_MAX, f + 1)), 1300);
};
const ESPERA = 60000;
setInterval(() => {
  if (!RUN || !RUN.dupla || !RUN.d.torre) return espera(false);
  if (RUN.espera2) {
    if (MONS.length) $set_MONS([]);
    espera(true);
    if (now - RUN.espera2 > ESPERA) {
      const nome = parceiro()[0] ? parceiro()[0].name : 'O parceiro';
      RUN.espera2 = 0;
      espera(false);
      torreSai(1);
      log(
        `${nome} não aceitou o convite da Torre em dupla. Se ele estiver com o jogo aberto há muito tempo, peça para atualizar a página.`,
        'w',
      );
    }
    return;
  }
  /* quem abriu: se o parceiro saiu ou caiu, a subida acaba para os dois */
  if (RUN.fimT !== -1 && OL.dg && OL.dg.role === 'host' && !OL.dg.guests.size) torreFim('Seu parceiro saiu da Torre');
}, 400);
/* ---------- janela ---------- */
DUPLA.botao = () => {
  const d = torreDe().d || 0,
    px = TORRE_MARCOS2.find(q => q[0] > d),
    ok = podeDupla();
  return `<section class="torS"><h4>Dupla</h4><div class="torA"><small>Próximo andar</small><b>${nAnd(d + 1)}</b><span>${ok ? `com ${esc(parceiro()[0].name)}` : 'precisa de um grupo de 2'} · monstros muito mais fortes</span></div><button class="gbtn big" id="toD" ${ok ? '' : 'disabled'}>Subir em dupla</button><dl><div><dt>Recorde da dupla</dt><dd>${d ? 'andar ' + nAnd(d) : 'nenhum ainda'}</dd></div><div><dt>Próximo título</dt><dd>${px ? `${px[1]} (andar ${fmt(px[0])})` : 'você tem todos'}</dd></div></dl><p class="mut">${ok ? 'A subida só começa quando o parceiro aceitar o convite.' : 'Monte um grupo com exatamente 2 jogadores (Social, Grupo).'} Se um dos dois cair, acaba para a dupla. Vale o ranking da dupla e três títulos.</p></section>`;
};
DUPLA.liga = b => {
  const v = b.querySelector('#toD');
  if (v) v.onclick = duplaEntra;
  b.querySelectorAll('[data-td]').forEach(
    x =>
      (x.onclick = () => {
        TORJ.d = x.dataset.td ? 1 : 0;
        openTorre();
      }),
  );
};
