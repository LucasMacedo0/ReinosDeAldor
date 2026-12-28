/* Regras do Labirinto Vivo: node tools/testes/regras/labirinto.mjs */
import { Labirinto, LV, FERAS } from '../../../client/src/compartilhado/labirinto-motor.js';
import * as M from '../../../client/src/compartilhado/labirinto-mapa.js';
let ok = 0;
const certo = (v, n) => {
  if (!v) {
    console.error('FALHOU: ' + n);
    process.exitCode = 1;
  } else ok++;
};
const novo = (s, n = 1) => {
  const m = new Labirinto(s);
  for (let i = 1; i <= n; i++) m.entra(i, 'J' + i, 'mago');
  m.inicia(1000);
  return m;
};
/* alcança tudo andando pelos quadros livres? */
const alcanca = m => {
  const W = M.LB.W,
    v = new Uint8Array(W * M.LB.H),
    Q = [(M.ENTRADA.x | 0) + (M.ENTRADA.y | 0) * W];
  v[Q[0]] = 1;
  for (const i of Q) for (const d of [1, -1, W, -W]) if (!m.par[i + d] && !v[i + d]) ((v[i + d] = 1), Q.push(i + d));
  let livre = 0;
  for (let i = 0; i < v.length; i++) livre += !m.par[i];
  return [Q.length, livre, v];
};
let tudo = 1,
  borda = 1;
for (let s = 1; s <= 200; s++) {
  const m = novo(s);
  for (let k = 0; k < 3; k++) {
    const [a, b] = alcanca(m);
    if (a !== b) tudo = 0;
    for (let x = 0; x < M.LB.W; x++) if (!m.par[x] || !m.par[x + (M.LB.H - 1) * M.LB.W]) borda = 0;
    m.muda();
  }
}
certo(tudo, '600 labirintos: dá para chegar em todo lugar');
certo(borda, 'a borda é fechada');
/* parede não sobe em cima de ninguém */
let livre = 1;
for (let s = 1; s <= 150; s++) {
  const m = novo(s, 5),
    r = m.R;
  for (const p of m.P.values()) {
    let x, y;
    do [x, y] = [1 + r() * 56, 1 + r() * 44];
    while (!m.cabe(x, y));
    p.x = x;
    p.y = y;
  }
  const A = [...m.P.values()].map(p => [p.x, p.y]);
  m.muda();
  [...m.P.values()].forEach((p, i) => {
    if (!m.cabe(p.x, p.y) || Math.hypot(p.x - A[i][0], p.y - A[i][1]) > 1.1) livre = 0;
  });
}
certo(livre, 'na troca de paredes ninguém fica preso nem é jogado longe');
/* robô: anda pelo caminho até um ponto */
const vai = (m, p, alvo, lim = 90e3, para = 0.5, luta = true) => {
  const fim = m.t + lim;
  while (m.t < fim && !m.fim) {
    if (Math.hypot(p.x - alvo.x, p.y - alvo.y) < para) {
      m.comando(p.id, { k: 'in', x: 0, y: 0 });
      return true;
    }
    const W = M.LB.W,
      D = new Int32Array(W * M.LB.H).fill(-1),
      Q = [(alvo.x | 0) + (alvo.y | 0) * W];
    D[Q[0]] = 0;
    for (const i of Q)
      for (const d of [1, -1, W, -W]) if (!m.par[i + d] && D[i + d] < 0) ((D[i + d] = D[i] + 1), Q.push(i + d));
    const i = (p.x | 0) + (p.y | 0) * W;
    let tx = alvo.x,
      ty = alvo.y;
    if (D[i] > 0)
      for (const d of [1, -1, W, -W])
        if (D[i + d] >= 0 && D[i + d] < D[i]) ((tx = ((i + d) % W) + 0.5), (ty = (((i + d) / W) | 0) + 0.5));
    m.comando(p.id, { k: 'in', x: (tx - p.x) * 6, y: (ty - p.y) * 6 });
    if (luta) m.comando(p.id, { k: 'bate' });
    m.passo(m.t + 100);
    m.foto(p.id);
    m.limpaPasso();
  }
  return false;
};
{
  const m = novo(11),
    p = m.P.get(1);
  for (let i = 0; i < 45; i++) m.passo(m.t + 100);
  certo(m.fase === 'dia', 'depois da espera vem o dia');
  const f = m.foto(1);
  certo(
    !JSON.stringify(f).includes('seq') && f.m.every(q => Math.hypot(q[2] - p.x, q[3] - p.y) < LV.vista + 1.1),
    'a foto só leva o que está à vista',
  );
  certo(m.vistas.size < 60, 'o mapa inteiro não é mandado: ' + m.vistas.size);
  m.fere = () => {}; // robô imortal: aqui interessa o caminho até o fim
  certo(vai(m, p, { x: M.SELOS_LB[0].x + 1.3, y: M.SELOS_LB[0].y }), 'chega no jardim');
  while (m.S[0].st === 0 && m.t < 200e3) {
    const g = [...m.M.values()].find(q => q.tipo === 'guarda');
    vai(m, p, g, 400, 1.2);
    m.comando(1, { k: 'bate' });
    m.passo(m.t + 100);
  }
  certo(m.S[0].st > 0, 'guardião vencido solta o selo');
  certo(vai(m, p, m.S[0].st === 1 ? m.S[0] : p, 20e3, 0.4) && m.S[0].com === 1, 'pega o selo encostando');
  certo(vai(m, p, { x: M.SELOS_LB[1].x, y: M.SELOS_LB[1].y + 0.6 }, 200e3), 'chega nas ruínas');
  m.comando(1, { k: 'usa' });
  const o = m.av.find(a => a[1].k === 'ordem');
  certo(o && o[1].s.length === 5, 'a pedra mostra a ordem');
  const errada = (o[1].s[0] + 1) % 4;
  vai(m, p, M.ESTATUAS[errada], 9e3, 0.9);
  m.comando(1, { k: 'usa' });
  certo(m.pos === 0 && m.S[1].st === 0, 'estátua errada não vale');
  for (let i = 0; i < 30; i++) m.passo(m.t + 100);
  for (const q of o[1].s) {
    certo(vai(m, p, M.ESTATUAS[q], 9e3, 0.9, false), 'anda até a estátua');
    for (let i = 0; i < 5; i++) m.passo(m.t + 100);
    m.comando(1, { k: 'usa' });
  }
  certo(m.S[1].st > 0, 'ordem certa solta o selo');
  vai(m, p, m.S[1], 9e3, 0.4);
  certo(m.S[1].com === 1, 'dá para levar mais de um');
  certo(vai(m, p, M.SELOS_LB[2], 250e3), 'chega nas raízes');
  for (let i = 0; i < 170 && !m.S[2].st; i++) m.passo(m.t + 100);
  certo(m.S[2].st > 0, 'o círculo solta o terceiro');
  vai(m, p, m.S[2], 5e3, 0.3);
  certo(vai(m, p, { x: M.CENTRO.x, y: M.CENTRO.y + 2 }, 250e3), 'volta ao centro');
  for (let i = 0; i < 3; i++) m.passo(m.t + 100);
  certo(m.fase === 'final', 'os três selos abrem o final');
  certo(!m.fim, 'não acaba antes de abrir');
  vai(m, p, M.CENTRO, 60e3, 0.2);
  for (let i = 0; i < 500 && !m.fim; i++) m.passo(m.t + 100);
  certo(m.fim && m.fim.venceu && m.fim.L[0].fora && m.fim.L[0].valeu, 'saiu pelo portal: ' + JSON.stringify(m.fim));
  certo(m.fim.tempo > 60e3 && m.fim.tempo < LV.limite, 'tempo ' + m.fim.tempo);
}
{
  /* sozinho: um recomeço, depois acaba */
  const m = novo(5),
    p = m.P.get(1);
  for (let i = 0; i < 45; i++) m.passo(m.t + 100);
  m.fere(p, 500);
  certo(!p.vivo && !m.fim && m.volta, 'primeira queda tem volta');
  m.comando(1, { k: 'in', x: 1, y: 0 });
  m.comando(1, { k: 'bate' });
  const x0 = p.x;
  for (let i = 0; i < 20; i++) m.passo(m.t + 100);
  certo(p.x === x0 && !m.ev.some(e => e[0] === 'golpe'), 'caído não anda nem bate');
  for (let i = 0; i < 20; i++) m.passo(m.t + 100);
  certo(p.vivo && p.hp > 90 && m.chances === 0, 'voltou na fogueira');
  for (let i = 0; i < 25; i++) m.passo(m.t + 100);
  m.fere(p, 500);
  certo(m.fim && !m.fim.venceu && m.fim.por === 'cairam', 'segunda queda acaba');
  certo(!m.fim.L[0].valeu, 'perder sem fazer nada não paga');
}
{
  /* grupo: levantar o amigo */
  const m = novo(8, 2),
    [a, b] = [...m.P.values()];
  for (let i = 0; i < 45; i++) m.passo(m.t + 100);
  m.S[0].st = 2;
  m.S[0].com = 1;
  m.fere(a, 500);
  certo(!m.volta && !m.fim && m.S[0].st === 1, 'o outro continua; o selo cai no chão');
  [b.x, b.y] = m.livre(a.x + 1, a.y);
  m.comando(2, { k: 'usa' });
  certo(!!b.ergue, 'começa a levantar');
  for (let i = 0; i < 30; i++) m.passo(m.t + 100);
  certo(a.vivo && a.hp === 50, 'amigo de pé com metade da vida');
  m.abandona(1);
  certo(!m.fim && m.gente().length === 1, 'quem sai não acaba com a partida');
  m.abandona(2);
  certo(m.fim && !m.fim.venceu, 'todos saíram: acaba');
}
{
  /* noite: feras não entram na fogueira, e ela se apaga ao amanhecer */
  const m = novo(21),
    p = m.P.get(1);
  for (let i = 0; i < 45; i++) m.passo(m.t + 100);
  [p.x, p.y] = [M.FOGOS[2].x, M.FOGOS[2].y + 1.3];
  let perto = 1,
    n = 0;
  while (m.fase !== 'noite') m.passo(m.t + 100);
  while (m.fase === 'noite') {
    m.passo(m.t + 100);
    for (const q of m.M.values())
      if (q.tipo === 'fera') {
        n++;
        if (Math.hypot(q.x - M.FOGOS[2].x, q.y - M.FOGOS[2].y) < LV.fogo - 0.05) perto = 0;
      }
  }
  certo(n > 0 && perto && p.hp === LV.vida, 'fogueira protege a noite toda');
  certo(m.fogos[2] === 0 && m.fogos.filter(Boolean).length === 3, 'a que abrigou se apagou');
  certo(![...m.M.values()].some(q => q.tipo === 'fera'), 'as feras somem de dia');
}
{
  /* fora da fogueira a noite cobra caro: parado, cai */
  let q = 0;
  for (let s = 30; s < 40; s++) {
    const m = novo(s),
      p = m.P.get(1);
    while (m.fase !== 'noite') m.passo(m.t + 100);
    while (m.fase === 'noite' && !p.quedas && !m.fim) m.passo(m.t + 100);
    q += p.quedas ? 1 : 0;
  }
  certo(q >= 8, 'quem fica parado no escuro é achado: ' + q + ' de 10');
}
{
  /* mensagens tortas */
  const m = novo(3);
  for (let i = 0; i < 45; i++) m.passo(m.t + 100);
  const p = m.P.get(1),
    x = p.x;
  for (const c of [
    { k: 'in', x: 1e9, y: 'a' },
    { k: 'in', x: NaN },
    { k: 'usa', v: {} },
    { k: 'bate' },
    { k: 'fim' },
    {},
  ])
    m.comando(1, c);
  m.comando(99, { k: 'in', x: 1, y: 1 });
  m.comando(1, { k: 'in', x: 1e9, y: 0 });
  m.passo(m.t + 100);
  certo(Math.abs(p.x - x) <= LV.vel * 0.11, 'direção gigante não acelera');
  m.passo(m.t + 1e6);
  certo(Number.isFinite(p.x) && FERAS.fera.vel < LV.vel, 'salto de tempo não teletransporta');
}
/* custo de um passo com 5 pessoas à noite */
{
  const m = novo(77, 5);
  m.fere = () => {};
  while (m.fase !== 'noite') m.passo(m.t + 100);
  const t = performance.now();
  for (let i = 0; i < 500; i++) {
    m.passo(m.t + 100);
    for (let k = 1; k < 6; k++) JSON.stringify(m.foto(k));
    m.limpaPasso();
  }
  console.log('passo com 5 pessoas:', ((performance.now() - t) / 500).toFixed(3), 'ms');
}
console.log(`${ok} ok`);
