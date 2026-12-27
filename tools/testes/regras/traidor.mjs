/* O Traidor: segredo dos papéis, o que cada um recebe e tentativas de trapaça. Roda só as regras, sem servidor. */
import { Traidor, TR } from '../../../client/src/compartilhado/traidor-motor.js';
import { CAS, castelo } from '../../../client/src/compartilhado/traidor-castelo.js';
const ok = (c, t) => { console.log(c ? 'ok  ' : 'FALHOU', t); if (!c) process.exitCode = 1 };
const nova = (n, tr = [1]) => { const m = new Traidor(99); for (let i = 1; i <= n; i++) m.entra(i, 'p' + i, 'mago'); m.inicia(0); for (const p of m.gente()) { p.papel = tr.includes(p.id) ? 1 : 0; for (const k in p.cd) p.cd[k] = 0 } m.passo(TR.papel + 1); return m };
const poe = (m, id, x, y) => Object.assign(m.P.get(id), { x, y, dx: 0, dy: 0 });
let m = nova(6);
ok(!('papel' in m.foto(2)) && !JSON.stringify(m.foto(2)).includes('papel'), 'a foto não fala de papel');
ok(m.comeco(2).papel === 0 && m.comeco(2).aliados.length === 0, 'quem é do grupo não recebe o traidor');
{ const d = nova(8, [1, 2]); ok(d.comeco(1).aliados.join() === '2' && d.comeco(3).aliados.length === 0, 'só os traidores se conhecem') }
poe(m, 2, 10, 9.5); poe(m, 3, 53, 39); poe(m, 4, 12, 9.5); poe(m, 5, 21.5, 9); poe(m, 6, 6, 16);
{ const v = m.foto(2).p.map(p => p[0]); ok(v.includes(4) && !v.includes(3), 'só chega quem está à vista'); ok(!v.includes(5) && !v.includes(6), 'quem está atrás da parede não chega') }
ok(m.foto(2).pw === undefined, 'poderes só no jogo do traidor');
/* derrubar */
poe(m, 1, 11, 10); m.comando(1, { k: 'poder', v: 'derruba' }); ok(m.P.get(2).vivo && m.P.get(4).vivo, 'não derruba com testemunha');
m.comando(3, { k: 'poder', v: 'derruba' }); m.comando(2, { k: 'poder', v: 'luz' }); ok(!m.escuro && m.vivos().length === 6, 'quem não é traidor não usa poder');
poe(m, 4, 53, 41); poe(m, 1, 10.8, 9.5); m.comando(1, { k: 'poder', v: 'derruba' }); ok(!m.P.get(2).vivo, 'sozinho: derruba');
ok(m.P.get(1).cd.derruba > m.t, 'fica esperando para derrubar de novo'); poe(m, 1, 53.5, 40); m.comando(1, { k: 'poder', v: 'derruba' }); ok(m.vivos().length === 5, 'não derruba sem esperar');
ok(!JSON.stringify(m.foto(3)).includes('"c":[[2'), 'longe do corpo ninguém fica sabendo');
{ const av = m.limpaPasso(); ok(av.filter(a => a[1].k === 'caiu').every(a => a[0] === 2), 'o aviso de queda vai só para quem caiu') }
for (const v of ['constructor', '__proto__', null, {}, [], 'luz2']) m.comando(1, { k: 'poder', v }); ok(!m.escuro, 'poder inventado não faz nada');
/* fantasma */
m.comando(2, { k: 'bate' }); poe(m, 2, 26.5, 21.6); m.t = m.sinoT + 1; m.comando(2, { k: 'usa' }); ok(m.fase === 'jogo', 'fantasma não toca o sino');
/* corpo e reunião */
m.C2[0].x = 53; m.C2[0].y = 38; m.comando(3, { k: 'usa' }); ok(m.fase === 'reuniao', 'achar o caído chama a reunião');
m.comando(3, { k: 'voto', v: 1 }); ok(!m.votos.size, 'não dá para votar nos primeiros segundos'); m.passo(m.t + 3100);
m.comando(2, { k: 'voto', v: 3 }); ok(!m.votos.size, 'fantasma não vota'); m.comando(3, { k: 'voto', v: 2 }); m.comando(3, { k: 'voto', v: 77 }); m.comando(3, { k: 'voto', v: '__proto__' }); ok(!m.votos.size, 'voto em caído ou inventado não vale');
m.comando(3, { k: 'voto', v: 1 }); m.comando(3, { k: 'voto', v: 4 }); ok(m.votos.get(3) === 1, 'um voto só, e não muda'); ok(!m.limpaPasso().some(a => a[1].k === 'votou' && 'v' in a[1]), 'o voto fica secreto até apurar');
m.comando(1, { k: 'poder', v: 'luz' }); ok(!m.escuro, 'sem poderes na reunião');
for (const i of [4, 5, 6]) m.comando(i, { k: 'voto', v: 1 }); m.comando(1, { k: 'voto', v: 3 }); m.passo(m.t + 1300); ok(m.fase === 'resultado' && m.P.get(1).expulso, 'mais votado sai'); m.passo(m.t + TR.resultado + 1); ok(m.fim && m.fim.quem === 'grupo', 'sem traidor, o grupo vence');
/* empate */
m = nova(5); m.sinoT = 0; poe(m, 2, 26.5, 21.6); m.comando(2, { k: 'usa' }); m.passo(m.t + 3100); m.comando(2, { k: 'voto', v: 3 }); m.comando(3, { k: 'voto', v: 2 }); m.passo(m.fimR + 1); ok(m.vivos().length === 5, 'empate: ninguém sai');
/* andar */
m = nova(3); const p = m.P.get(2); poe(m, 2, 32, 27); m.comando(2, { k: 'in', x: 1e9, y: Infinity }); let mx = 0; for (let i = 0; i < 80; i++) { const a = p.x; m.passo(m.t + 100); mx = Math.max(mx, Math.abs(p.x - a)) } ok(mx <= TR.vel * 0.1 + 1e-6, 'não corre mais que os outros'); ok(!castelo().bloq.has((p.x | 0) + (p.y | 0) * CAS.W), 'não atravessa parede');
m.comando(1, { k: 'poder', v: 'derruba' }); ok(m.vivos().length === 3, 'com 3 ou 4 o traidor não derruba');
/* runas */
m = nova(6); m.falta = [4]; m.S = []; m.passo(m.prox + 1); poe(m, 2, 11, 10); m.comando(2, { k: 'runa', v: [0, 0, 0, 0, 0, 0] }); ok(!m.S[0].ok, 'runa sem ler não vale'); m.comando(2, { k: 'usa' }); const s = [...m.P.get(2).seq]; m.comando(2, { k: 'runa', v: s }); ok(!m.S[0].ok, 'resposta instantânea (robô) não vale'); m.passo(m.t + 5100); m.comando(2, { k: 'usa' }); const s2 = [...m.P.get(2).seq]; m.passo(m.t + 4000); m.comando(2, { k: 'runa', v: s2 }); ok(m.S[0].ok, 'certo e no tempo: acende');
m = nova(5); m.abandona(1); ok(m.fim && m.fim.quem === 'grupo' && !m.fim.L[0].valeu, 'traidor que foge perde e não ganha prêmio');
