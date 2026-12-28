/* Regras de A Muralha: node tools/testes/regras/muralha.mjs */
import { MU, MU_FAZ, Muralha, muLugar, muPreco, muSelos } from '../../../client/src/compartilhado/muralha-motor.js';
import { BALISTAS, LADOS, MR, mrCabe, mrPasso, mrPecas } from '../../../client/src/compartilhado/muralha-mapa.js';
let ok = 0;
const certo = (v, n) => {
    if (!v) {
      console.error('FALHOU: ' + n);
      process.exitCode = 1;
    } else ok++;
  },
  novo = (s = 5, n = 2) => {
    const m = new Muralha(s);
    for (let i = 1; i <= n; i++) m.entra(i, 'J' + i, i % 2 ? 'guerreiro' : 'arqueira', 0);
    m.inicia(1000);
    m.passo(4100);
    return m;
  },
  anda = (m, s) => {
    for (let i = 0, t = m.t; i < s * 10; i++) m.passo((t += 100));
  },
  poe = (p, x, y) => Object.assign(p, { x, y, fezT: -1e9 });

/* mapa */
const nada = [0, 0, 0];
certo(!mrCabe(5, 15.5, false, 13, nada), 'de fora não sobe a muralha');
certo(mrCabe(5, 15.5, false, 16, nada), 'em cima dela se anda');
certo(mrCabe(22, 15.5, false, 13, nada), 'pela porta se entra');
certo(!mrCabe(22, 15.5, true, 13, nada), 'bicho não usa a porta');
certo(mrCabe(22, 15.5, true, 13, [0, 1, 0]) && mrCabe(18, 17.4, false, 19, [0, 1, 0]), 'trecho caído abre para todos');
certo(mrCabe(7.5, 17.5, false, 19, nada) && !mrCabe(4, 17.5, false, 19, nada), 'do pátio só se sobe pela escada');
for (const [q, y] of [
  [0, 1.5],
  [1, 1.5],
  [2, 1.5],
  [3, 19.5],
]) {
  let x = q === 3 ? 5.5 : LADOS[q].x,
    Y = y,
    n = 0,
    p;
  while ((p = mrPasso(q, x, Y)) && ++n < 200) [x, Y] = p;
  certo(n > 5 && n < 200 && (q === 3 ? Math.hypot(x - 22, Y - 27) < 3 : Y > 14), 'o caminho ' + q + ' chega');
}
certo(
  ['oficina', 'enfermaria', 'chama'].every(k =>
    mrCabe(MR[k].x, MR[k].y + (k === 'chama' ? 1.4 : 0.6), false, 25, nada),
  ),
  'dá para chegar nos lugares do pátio',
);
certo(BALISTAS.every(b => muLugar(b.x, b.y) === 'balista') && mrPecas().length > 40, 'torres no lugar');

/* compras: lugar, preço e limite são do servidor */
{
  const m = novo(),
    p = m.P.get(1);
  m.mat = 200;
  poe(p, 22, 24);
  certo(m.faz(p, 'espinho') === 'longe' && m.mat === 200, 'longe da oficina não compra');
  poe(p, 7.5, 23.8);
  certo(m.faz(p, 'constructor') === 'nao' && m.faz(p, '__proto__') === 'nao', 'nome inventado não existe');
  certo(m.faz(p, 'espinho') === '' && m.mat === 200 - MU_FAZ.espinho.c && p.leva === 'espinho', 'pegou e pagou');
  p.fezT = -1e9;
  certo(m.faz(p, 'gelo') === 'mao', 'uma armadilha por vez');
  poe(p, 7.5, 18.8);
  certo(m.faz(p, 'arma') === '' && m.arm.has('0:espinho') && !p.leva, 'armou no pântano');
  p.fezT = -1e9;
  certo(m.faz(p, 'arma') === 'nao', 'sem nada na mão não arma');
  poe(p, 15, 18.9);
  let gasto = 0;
  poe(p, 15, 16.2);
  for (let i = 0; i < 5; i++) {
    const a = m.mat;
    m.mat = 200;
    p.fezT = -1e9;
    if (!m.faz(p, 'balista')) gasto += 200 - m.mat;
    void a;
  }
  certo(
    m.bal[0] === 3 && gasto === muPreco('balista', 0) + muPreco('balista', 1) + muPreco('balista', 2),
    'balista vai até 3 e fica mais cara',
  );
  m.mat = 3;
  m.w[0].hp = 100;
  poe(p, 7.5, 18.8);
  certo(m.faz(p, 'conserta') === 'falta' && m.w[0].hp === 100, 'sem material não conserta');
  m.mat = 200;
  certo(m.faz(p, 'conserta') === '' && m.faz(p, 'conserta') === 'nao', 'um conserto de cada vez');
  p.vivo = 0;
  p.fezT = -1e9;
  certo(m.faz(p, 'conserta') === 'nao', 'caído não faz nada');
}
/* o que o jogo manda não muda posição, vida nem material */
{
  const m = novo(),
    p = m.P.get(1),
    a = [p.x, p.y, p.hp, m.mat];
  m.comando(1, { x: 1e9, y: 'z', a: 1, hp: 1e9, mat: 999, px: 3 });
  certo(p.dx === 1 && p.dy === 0 && p.x === a[0] && p.hp === a[2] && m.mat === a[3], 'comando só dá direção');
  m.comando(1, { x: NaN, y: Infinity, a: 0 });
  certo(Number.isFinite(p.dx) && Number.isFinite(p.dy), 'direção quebrada vira zero');
  m.comando(99, { f: 'lenha' });
  m.comando(1, { x: 1, y: 0, a: 0 });
  const x0 = p.x;
  for (let i = 0, t = m.t; i < 10; i++) {
    for (let k = 0; k < 50; k++) m.comando(1, { x: 1, y: 0, a: 0 });
    m.passo((t += 100));
  }
  certo(p.x - x0 <= MR.vel * 1.05, 'mandar muito comando não anda mais rápido');
}
/* partida */
{
  const m = novo(9, 3);
  m.comando(1, { r: 1 });
  m.comando(2, { r: 1 });
  const ate = m.ate;
  m.passo(m.t + 100);
  certo(m.ate === ate, 'espera todo mundo ficar pronto');
  m.comando(3, { r: 1 });
  m.passo(m.t + 100);
  certo(m.ate < ate, 'todos prontos: começa logo');
  anda(m, 3);
  certo(m.fase === 'onda' && m.onda === 1, 'a onda começou');
  m.w[1].hp = 1;
  anda(m, 60);
  const f = JSON.stringify(m.foto());
  certo(f.length < 5500, 'mensagem pequena: ' + f.length);
}
{
  /* sem ninguém ajudando, a Chama apaga; e quem não fez nada não ganha */
  const m = novo(3, 1);
  let t = m.t;
  while (!m.fim && t < 40 * 60e3) m.passo((t += 100));
  certo(m.fim && !m.fim.venceu && m.fim.onda < 9, 'parado perde (onda ' + (m.fim && m.fim.onda) + ')');
  certo(
    m.fim.L.every(q => !q.valeu),
    'parado não ganha prêmio',
  );
}
{
  const m = novo(4, 2);
  m.abandona(2);
  certo(m.P.get(2).bot === 1 && m.humanos === 1, 'quem sai vira ajudante');
  m.abandona(1);
  m.passo(m.t + 100);
  certo(m.fim && !m.fim.venceu, 'sem ninguém de verdade, acaba');
}
certo(muSelos(0) === 0 && muSelos(3) === 1 && muSelos(9) === 4 && muSelos(10, 1) === 6 && MU.selosDia === 6, 'selos');
console.log(ok + ' ok');
