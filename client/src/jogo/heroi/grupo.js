import '../combate/arena.js'; // ordem de carga
import { pick, fmt, cheb } from '../../core/util.js';
import { STATS } from '../../regras/atributos.js';
import { CH } from '../../servicos/conta.js';
import { CLASSES } from '../../dados/classes/base.js';
import { ALLY, now, TX, P, MONS, MAP, $set_ALLY, RUN } from '../../core/estado.js';
import { buildLook } from '../../motor/personagem/aparencia.js';
import { proj, burst, ecen, ring, decal, rnd } from '../../motor/efeitos/particulas.js';
import { vendo, face, alcanca, ent } from '../mundo/mapas.js';
import { $set_makeMon, makeMon, chegaPerto, stepToward, findFree } from '../combate/monstros.js';
import { dmgMon, rollDmg } from '../combate/dano.js';
import { AR_CLS } from '../combate/arena.js';
import { chatPush } from '../../interface/hud/chat.js';
/* =====================================================================
   GRUPO (PARTY) — até 5 heróis. Sem servidor, os companheiros são
   aventureiros controlados pelo computador, contratados na Taverna
   (ou no botão Grupo). O sistema já guarda um id de grupo (CH.party.net)
   para quando houver servidor e os membros forem outros jogadores.
   · Na dungeon, os membros entram com você, lutam e usam golpes.
   · A experiência é dividida: cada membro a mais tira um pouco da sua
     parte, mas o grupo mata muito mais rápido.
   · Modo Heroico (só em grupo): monstros bem mais fortes, mais itens.
   ===================================================================== */
const PARTY_MAX = 5;
const PT_LINES = [
  'Pode deixar!',
  'Tô contigo!',
  'Bora!',
  'Cuidado com o chefe.',
  'Vou na frente.',
  'Preciso de mana…',
  'Boa!',
  'Ha! Fácil.',
  'Mais um andar?',
  'Segura aí que eu curo.',
];
function partyData() {
  const p = CH.party || (CH.party = { members: [], heroic: false, net: 'g' + Math.random().toString(36).slice(2, 9) });
  p.members = p.members || [];
  return p;
}
function partyOn() {
  return !!(CH && CH.party && CH.party.members.length);
}
function partySize() {
  return 1 + (CH && CH.party ? CH.party.members.length : 0);
}
/* quanto da experiência fica com você: a parte de cada um, mais um bônus de grupo */
function partyXpMul() {
  const n = partySize();
  return n <= 1 ? 1 : (1 + 0.3 * (n - 1)) / n;
}
function partyHeroic() {
  return partyOn() && CH.party.heroic && RUN && !RUN.d.mina && !RUN.edit;
}
function partyMf() {
  return partyHeroic() ? 60 * (partySize() - 1) : 0;
}
function hireCost() {
  return Math.round(500 + CH.lvl * 60);
}
let openParty = () => {}; // a janela fica em js/ui/nova46.js; os contratos de 2 horas, em js/net/progresso.js
/* coloca os membros no mapa (dungeons e cidade) */
function partySpawn() {
  $set_ALLY(ALLY.filter(a => !a.pm));
  if (!partyOn() || !P || !MAP || MAP.arena || MAP.inside) return;
  const base = Math.max(STATS.mhp, 100);
  CH.party.members.forEach((m, i) => {
    const f = findFree(P.x + (i % 2 ? 1 : -1), P.y + 1 + (i >> 1)) || [P.x, P.y];
    const C = AR_CLS[m.cls],
      mhp = Math.round(base * C.hp);
    if (!m.look.cosHat && m.cos && m.cos.chapeu) m.look.cosHat = true;
    ALLY.push(
      ent({
        kind: 'a',
        pm: 1,
        cls: m.cls,
        M: { n: m.name + ' · ' + CLASSES[m.cls].nome },
        x: f[0],
        y: f[1],
        lvl: CH.lvl,
        hp: mhp,
        mhp,
        spr: { type: 'lpc', img: buildLook(m.cls, m.look) },
        scale: 1,
        cos: m.cos || {},
        lastStep: 0,
        lastAtk: now + rnd(300, 900),
        spT: now + rnd(3000, 6000),
        dir: 0,
        end: Infinity,
        home: { x: f[0], y: f[1] },
      }),
    );
  });
}
/* dano de um membro do grupo: parte do dano do jogador */
function pmHit(a, t, k, col) {
  if (!t || t.hp <= 0) return;
  const r = rollDmg(k, { summ: 1 });
  dmgMon(t, r.v, { col: col || AR_CLS[a.cls].col, small: 1, ls: false, crit: r.crit });
}
function updParty() {
  if (!partyOn()) return;
  const inD = MAP && MAP.kind === 'dungeon';
  for (const a of ALLY) {
    if (!a.pm) continue;
    if (a.moving && now - a.mt >= a.dur) a.moving = false;
    const C = AR_CLS[a.cls];
    if (a.hp < a.mhp && now - (a.hurtT || 0) > 4000) a.hp = Math.min(a.mhp, a.hp + a.mhp * 0.002);
    const foes = inD ? MONS.filter(m => !m.dummy && m.hp > 0 && alcanca(m, a, 8)) : [],
      t =
        (P.tgt && P.tgt.hp > 0 && !P.tgt.dummy && cheb(P.tgt, a) <= 9 ? P.tgt : null) ||
        foes.sort((p, q) => cheb(a, p) - cheb(a, q))[0];
    if (!a.moving && now - a.lastStep > C.spd) {
      a.lastStep = now;
      const dist = cheb(a, P);
      if (dist > 10) {
        const f = findFree(P.x, P.y);
        if (f) {
          a.x = f[0];
          a.y = f[1];
        }
      } else if (t && !alcanca(a, t, C.range)) chegaPerto(a, t, C.spd * 0.9);
      else if (!t && dist > 2) chegaPerto(a, P, C.spd * 0.9);
      else if (t && C.range > 1 && cheb(a, t) <= 1 && Math.random() < 0.5) stepToward(a, t.x, t.y, C.spd * 0.9, true);
    }
    if (t && alcanca(a, t, C.range) && now - a.lastAtk > C.aspd) {
      a.lastAtk = now;
      a.atkT = now;
      face(a, t);
      if (C.range > 1) {
        const [x, y] = ecen(a);
        proj(x, y, t, { style: C.shot, col: C.col, spd: 380, size: 7, onHit: () => pmHit(a, t, 0.32) });
      } else setTimeout(() => pmHit(a, t, 0.38), 150);
    }
    if (t && now >= a.spT && vendo(a, t)) {
      a.spT = now + rnd(6000, 9000);
      pmSpecial(a, t);
    }
    if (Math.random() < 0.00025 && inD) chatPush({ ch: 'grupo', from: a.M.n.split(' · ')[0], t: pick(PT_LINES) });
  }
}
function pmSpecial(a, t) {
  const C = AR_CLS[a.cls],
    [bx, by] = ecen(a);
  /* líder caído: a cura e o escudo esperam ele levantar */
  if (P.dead && (C.sp === 'shield' || C.sp === 'heal')) return;
  a.atkT = now;
  if (C.sp === 'whirl') {
    ring(bx, by + 14, { r: 60, col: C.col, life: 400, w: 6 });
    burst(bx, by, { n: 20, col: [C.col, '#fff'], spd: 160, life: 400, size: 6 });
    for (const m of MONS) if (!m.dummy && cheb(a, m) <= 1) pmHit(a, m, 0.9);
  } else if (C.sp === 'fireball')
    proj(bx, by, t, {
      style: 'fireball',
      col: '#ff7a2f',
      spd: 300,
      size: 12,
      onHit: () => {
        const [x, y] = ecen(t);
        burst(x, y, { n: 26, col: ['#ff7a2f', '#ffd166', '#fff1a8'], spd: 170, life: 600, size: 8 });
        decal(x, y + 8, { r: 30 });
        for (const m of MONS) if (!m.dummy && cheb(t, m) <= 1) pmHit(a, m, 1.1, '#ff7a2f');
      },
    });
  else if (C.sp === 'volley')
    for (let i = 0; i < 3; i++)
      setTimeout(() => {
        if (t.hp > 0) {
          const [x, y] = ecen(a);
          proj(x, y, t, { style: 'arrow', col: '#ffe08a', spd: 460, size: 6, onHit: () => pmHit(a, t, 0.45) });
        }
      }, i * 140);
  else if (C.sp === 'shield') {
    P.shield = Math.max(P.shield || 0, STATS.mhp * 0.12);
    ring(bx, by + 10, { r: 34, col: '#ffd166', life: 600, w: 5 });
    TX.push({ x: bx, y: by - 40, t: 'Escudo no líder!', c: '#ffd166', t0: now, small: 1 });
  } else if (C.sp === 'heal') {
    const v = STATS.mhp * 0.14;
    P.hp = Math.min(STATS.mhp, P.hp + v);
    const [x, y] = ecen(P);
    burst(x, y, { n: 18, col: ['#9dffb0', '#ffffff'], spd: 60, life: 800, size: 6, up: 60 });
    TX.push({ x, y: y - 36, t: '+' + fmt(v), c: '#7dff9a', t0: now, small: 1 });
    for (const q of ALLY) if (q.pm) q.hp = Math.min(q.mhp, q.hp + q.mhp * 0.14);
  } else if (C.sp === 'drain')
    proj(bx, by, t, { style: 'shadow', col: '#b05cff', spd: 300, size: 10, onHit: () => pmHit(a, t, 0.9, '#b05cff') });
}
/* respostas no chat de grupo */
function partyReply(t) {
  if (!partyOn()) return;
  const m = pick(CH.party.members);
  setTimeout(
    () =>
      chatPush({
        ch: 'grupo',
        from: m.name,
        t: /\?$/.test(t) ? pick(['Acho que sim!', 'Não sei não…', 'Bora ver!', 'Com certeza.']) : pick(PT_LINES),
      }),
    700 + Math.random() * 1600,
  );
}
/* Modo Heroico: monstros mais fortes */
const makeMon0 = makeMon;
$set_makeMon(function (...args) {
  const m = makeMon0(...args);
  if (partyHeroic()) {
    const n = partySize(),
      k = 1 + 0.7 * (n - 1);
    m.mhp *= k * 1.6;
    m.hp = m.mhp;
    m.atk *= 1 + 0.25 * (n - 1);
    m.gold *= 1.25;
    m.xp *= 1.3;
    m.heroic = partyMf(); // a chance de item é a da hora em que ele nasceu: ligar o modo depois não vale
    if (!m.aura) m.aura = '#ff7ad9';
  }
  return m;
});

export {
  partyMf,
  partyXpMul,
  partySpawn,
  updParty,
  partyData,
  PARTY_MAX,
  partySize,
  hireCost,
  openParty,
  partyReply,
  partyOn,
};
export function $set_openParty(v) {
  return (openParty = v);
}
