/* =====================================================================
   v66 — VOLUME (tela de entrada e menu) E NOVIDADES
   O volume começa em 20%. Fica salvo neste aparelho (CFG).
   Para anunciar uma versão nova: acrescente no começo de NOVIDADES.
   ===================================================================== */
const volPct = v => Math.round(v * 100);
function volMuda(k, v) { CFG[k] = clamp(v, 0, 1); if (k === 'music' && v > 0 && CFG.mute) CFG.mute = false; if (k === 'music') musicVolume(); saveCfg(); volPinta() }
function volPinta() {
  document.querySelectorAll('input[data-vol]').forEach(i => { const v = volPct(CFG[i.dataset.vol]); if (document.activeElement !== i || +i.value !== v) i.value = v; i.style.setProperty('--p', v + '%'); const o = i.parentNode.querySelector('output'); if (o) o.textContent = CFG.mute ? 'mudo' : v + '%' });
  const b = $('volB'); if (b) { b.textContent = CFG.mute || !CFG.music ? '🔇' : '🔊'; b.setAttribute('aria-label', CFG.mute ? 'Ligar o som' : 'Desligar o som'); b.title = CFG.mute ? 'Ligar o som' : 'Desligar o som' }
}
const volLinha = (k, n) => `<label class="volL"><span>${n}</span><input type="range" min="0" max="100" step="1" data-vol="${k}" value="${volPct(CFG[k])}" aria-label="${n}"><output>${volPct(CFG[k])}%</output></label>`;
function volLiga(b) { b.querySelectorAll('input[data-vol]').forEach(i => { i.oninput = () => volMuda(i.dataset.vol, i.value / 100); i.onchange = () => { if (i.dataset.vol === 'sfx') sfx('coins') } }); volPinta() }
/* caixinha no canto das telas de entrada, personagens e criação */
{ const d = document.createElement('div'); d.id = 'volT'; d.className = 'frame'; d.innerHTML = `<button id="volB" type="button"></button>${volLinha('music', 'Música')}`; ($('view') || document.body).append(d); $('volB').onclick = () => { CFG.mute = !CFG.mute; musicVolume(); saveCfg(); volPinta() }; volLiga(d);
  const show0 = show; show = function (s) { show0(s); d.hidden = !['login', 'chars', 'create'].includes(s) } }
{ const m0 = openMenu; openMenu = function (t) { m0(t); if (menuTab !== 'som') return; const c = document.querySelector('#winB .ncorpo'); if (!c) return; c.insertAdjacentHTML('afterbegin', `<h4>Volume</h4>${volLinha('music', 'Música')}${volLinha('sfx', 'Efeitos')}`); volLiga(c); c.insertAdjacentHTML('beforeend', '<div class="acts"><button class="sbtn" id="oNov">Ver as novidades</button></div>'); c.querySelector('#oNov').onclick = () => openNovidades() } }
setInterval(() => { if (typeof SCREEN !== 'undefined' && SCREEN === 'game') audioScene() }, 1500);   // duelo, evento e volta para a cidade trocam a música sozinhos

/* ---------- novidades ---------- */
const NOVIDADES = [
  [71, 'Magias novas em 7 classes', ['Cada especialização ganhou a magia dela: 21 espíritos, como o Titã da Fúria, a Fênix, o Golem, o Anjo, o Cervo, o Corvo da Praga e o Dragão.', 'Cada uma escurece a tela do seu jeito: sangue escorrendo, gelo nos cantos, correntes, lua cheia, escamas de dragão, muralha e outros.', 'A força se junta no herói antes do golpe, e cada especialização deixa uma marca própria no alvo.', 'As supremas viraram uma cena completa, com o espírito gigante e um impacto muito maior.', 'A arqueira continua como estava. Dano, alcance e recarga não mudaram.']],
  [70, 'Estilo, presentes e Salão da Guilda', ['Visual, Estilo: 11 tinturas para trajes e asas, 8 poses de perfil, 8 efeitos de vitória no duelo e 8 balões de fala.', 'Presentear: mande traje, asas, aura, chapéu ou rastro para um amigo. O botão fica em Amigos.', 'Salão da Guilda: entre com os membros, arrume a decoração e veja os troféus das raides e da Torre.', 'Fogueira do Salão: sente com um companheiro por 3 minutos e ganhe o Brilho da Fogueira por 1 hora.', 'A Dona Lia agora fofoca sobre jogadores de verdade. Se não quiser aparecer, desligue na conversa com ela.']],
  [69, 'Hoje, metas e comparar', ['Botão Hoje: tudo o que está pronto numa tela só. Presente do dia, missões, evento, horta, animais, pet, pescaria, Torre e raide.', 'Metas na tela: escolha até 3 objetivos e acompanhe o quanto falta.', 'Comparar: veja seus atributos lado a lado com os de um amigo. Está em Amigos e no menu do jogador.', 'Medidor do grupo na raide e no 5×5: dano, cura e dano recebido de cada um.', 'Quando você cai, o jogo mostra os últimos 5 golpes e o que fazer diferente.']],
  [68, 'Eventos de hora em hora', ['Botão Eventos: toda hora começa um evento rápido em Nevália. Chuva de Meteoros, Caça ao Ladrão, Quiz do Bardo, Corrida pela Cidade e Pesca Maluca.', 'Às 12h e às 21h há invasão, e às 19h aparece um chefe para o servidor inteiro.', 'Os eventos dão fichas e Selos do Festival, que valem traje para cada classe, asas arco-íris, aura e rastro. Também há 8 títulos novos.']],
  [67, 'Torre Infinita', ['Botão Torre, ao lado de Dungeons: suba sozinho, andar por andar, até o 1 bilhão. Você sempre continua de onde parou.', 'Cada andar dá Fragmentos do Infinito e fichas. A loja da Torre tem traje para cada classe, asas, aura, rastro, arma e um pet.', 'Ranking da Torre com filtro por classe.', 'Botão Títulos: use e retire seus títulos quando quiser.']],
  [66, 'Músicas novas', ['16 músicas compostas para o jogo: cada cidade, tipo de dungeon, arena, chefes e taverna tem a sua.', 'O som começa baixo, em 20%. Ajuste na tela de entrada ou em Menu, Som e avisos.', 'Juramento Sagrado: a Investida Sagrada entrou no lugar da Aura de Devoção. Ela voa até o alvo e prende por 1,5 s. Ele também tem mais vida no PvP.']],
  [65, 'PvP equilibrado', ['As 24 especializações foram medidas de novo. Quem quase não dava dano agora bate de verdade.', 'Dungeon em grupo: ninguém mais fica para trás quando o líder sobe de andar.']],
  [63, 'Arqueira nova', ['38 arcos com desenho próprio e 8 trajes novos.', 'Tiro Certeiro solta três flechas e chegou a Flecha do Amanhecer.']]
];
const novVista = () => { try { return +localStorage.getItem('aldor-nov') || 0 } catch (e) { return 0 } };
function openNovidades(desde = 0) {
  const L = NOVIDADES.filter(n => n[0] > desde); if (!L.length) return; try { localStorage.setItem('aldor-nov', NOVIDADES[0][0]) } catch (e) { }
  openWin('Novidades', `<div class="nov66">${L.map(([v, t, I]) => `<section><h4><span>v${v}</span>${esc(t)}</h4><ul>${I.map(i => `<li>${esc(i)}</li>`).join('')}</ul></section>`).join('')}</div><div class="acts"><button class="gbtn big" id="novOk">Entendi</button></div>`, { cls: 'medio', after: b => b.querySelector('#novOk').onclick = uiCloseAll });
}
{ let ok = 0; const t = setInterval(() => { if (typeof SCREEN === 'undefined' || SCREEN !== 'game' || !CH || !P || RUN || OL.pvp || !$('win').hidden || document.querySelector('#tut:not([hidden])')) { ok = 0; return } if (++ok < 3) return; clearInterval(t); const v = novVista(); if (CH.lvl < 2 && !v) { try { localStorage.setItem('aldor-nov', NOVIDADES[0][0]) } catch (e) { } return } if (NOVIDADES[0][0] > v) openNovidades(v || NOVIDADES[0][0] - 1) }, 1000) }
