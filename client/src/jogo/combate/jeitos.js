/* =====================================================================
   JEITOS DE LUTAR (v160) — cada monstro das cavernas luta de um jeito.
   O campo `ia` de MONSTERS (ou de `mobs` da dungeon) escolhe:
     cerca    dá a volta e ataca pelos lados, em bando
     investe  de longe, dispara para cima do herói
     cura     cura o aliado mais ferido por perto
     uiva     deixa o bando mais rápido por alguns segundos
     cospe    a cada quatro ataques, um golpe no chão que dá para desviar
     recua    ataca de longe e se afasta quando você chega
     drena    recupera um pouco de vida a cada golpe
     furia    com pouca vida, ataca mais rápido
   Tudo roda no jogo de quem manda no andar (em grupo, o anfitrião).
   ===================================================================== */
import { T, cheb } from '../../core/util.js';
import { MONS, P, now } from '../../core/estado.js';
import { FX, burst } from '../../motor/efeitos/particulas.js';
import { blocked } from '../mundo/mapas.js';

const LADOS = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
    [-1, -1],
    [1, 1],
    [1, -1],
    [-1, 1],
  ],
  brilho = (m, cor, n = 10) =>
    burst(m.x * T + 16, m.y * T + 14, { n, col: [cor, '#ffffff'], spd: 46, life: 620, size: 4, up: 46 });

/* ritmo: quanto o passo e o ataque deste monstro aceleram agora */
const passoIA = m => (m.pressa > now ? 0.68 : 1) * (m.corre > now ? 0.34 : 1),
  ataqueIA = m => (m.M.ia === 'furia' && m.hp < m.mhp * 0.4 ? 0.7 : 1);

/* o que ele faz por conta própria, uma vez por quadro (custa quase nada: só olha o relógio) */
function pensaIA(m, d) {
  const ia = m.M.ia;
  if (!ia || now < (m.iaT || 0) || d > 8) return;
  if (ia === 'cura') {
    m.iaT = now + 1200;
    let f = null;
    for (const a of MONS)
      if (
        a !== m &&
        a.hp > 0 &&
        a.hp < a.mhp * 0.75 &&
        !a.boss &&
        !a.totem &&
        !a.dummy &&
        cheb(a, m) <= 5 &&
        (!f || a.hp / a.mhp < f.hp / f.mhp)
      )
        f = a;
    if (!f) return;
    m.iaT = now + 6000;
    m.atkT = now;
    f.hp = Math.min(f.mhp, f.hp + f.mhp * 0.1);
    brilho(f, '#7dff8a', 14);
  } else if (ia === 'uiva') {
    m.iaT = now + 9000;
    m.atkT = now;
    for (const a of MONS) if (a.hp > 0 && !a.boss && cheb(a, m) <= 6) a.pressa = now + 3200;
    brilho(m, '#8fd8ff', 16);
  } else if (ia === 'investe' && d >= 3 && d <= 6) {
    m.iaT = now + 7000;
    m.corre = now + 900;
    brilho(m, '#ffb45a', 8);
  } else if (ia === 'furia' && m.hp < m.mhp * 0.4 !== !!m.raiva) {
    /* um aliado curou: a fúria e a aura vermelha passam */
    m.raiva = !m.raiva;
    if (m.raiva) {
      m.auraDe = m.aura;
      m.aura = '#ff5a3a';
      brilho(m, '#ff5a3a', 14);
    } else m.aura = m.auraDe;
  }
}
/* para onde andar: quem cerca escolhe um lado do herói só seu */
function alvoIA(m, d) {
  if (m.M.ia !== 'cerca' || d < 2 || d > 6) return P;
  const [a, b] = LADOS[m.id % 8],
    x = P.x + a,
    y = P.y + b;
  return blocked(x, y, m) ? P : { x, y };
}
/* quem recua dá um passo para trás de vez em quando, sem fugir para sempre */
function recuaIA(m, d) {
  if (m.M.ia !== 'recua' || d > 2 || now < (m.reT || 0)) return false;
  m.reT = now + 3600;
  return true;
}
/* devolve true se o ataque virou um golpe no chão */
function golpeIA(m) {
  const ia = m.M.ia;
  if (ia === 'drena') m.hp = Math.min(m.mhp, m.hp + m.mhp * 0.03);
  if (ia !== 'cospe') return false;
  m.nAt = (m.nAt | 0) + 1;
  if (m.nAt % 4) return false;
  FX.tele.push({ x: P.x * T + 16, y: P.y * T + 26, r: 1.25 * T, t: 0, dur: 1100, dmg: m.atk * 0.85, m: null });
  return true;
}

export { passoIA, ataqueIA, pensaIA, alvoIA, recuaIA, golpeIA };
