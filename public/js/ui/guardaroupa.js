/* =====================================================================
   GUARDA-ROUPA — trajes, visuais de arma, entradas e 3 combinações salvas.
   Dá para provar tudo antes de ter. Só aparência: não muda atributos.
   CH.ward = { o: [trajes], a: [armas], e: [entradas], set: [c1, c2, c3] }
   O que está em uso fica em CH.look: of (traje), arm (arma), en (entrada), ofSem (sem chapéu)
   ===================================================================== */
const GR = { tab: 'trajes', try: {}, dir: 0, anda: 0, key: '', img: null };
function wardOf(ch = CH) { const w = ch.ward = ch.ward || {}; w.o = w.o || []; w.a = w.a || []; w.e = w.e || []; w.set = w.set || [null, null, null]; const f = TRAJES.find(t => t.cls === ch.cls && !t.p); if (f && !w.o.includes(f.id)) w.o.push(f.id); if (!w.e.includes('raio')) w.e.push('raio'); return w }
function grLook() { return { ...CH.look, ...GR.try } }
function grImg() { const L = effLook({ ...CH, look: grLook() }), k = JSON.stringify(L); if (GR.key !== k) { GR.key = k; GR.img = buildLook(CH.cls, L, 1) } return GR.img }
function openWardrobe(tab) {
  if (!CH) return; if (tab) GR.tab = tab; const w = wardOf(), L = grLook(), fi = CH.fichas || 0, prova = Object.keys(GR.try).length > 0;
  const card = (id, n, own, on, preco, sub, mini, br) => `<div class="gr-c${on ? ' on' : ''}${sub === 'Lendário' ? ' lend' : ''}" data-v="${id}" style="--br:${br || '#f2d488'}">${mini}<b>${n}</b><small>${sub}</small>${own ? `<button class="${on && !prova ? 'sbtn' : 'gbtn'}" data-u="${id}">${on && !prova ? 'Em uso' : 'Usar'}</button>` : preco == null ? '<span class="mut">Prêmio da raide</span>' : `<button class="gbtn" data-b="${id}" ${fi >= preco ? '' : 'disabled'}>${fmt(preco)} fichas</button>`}</div>`;
  let body = '';
  if (GR.tab === 'trajes') body = `<div class="gr-g">${card('', 'Roupa da classe', 1, !L.of, 0, 'Padrão', '<canvas width="96" height="96" data-m=""></canvas>')}${TRAJES.filter(t => t.cls === CH.cls).map(t => card(t.id, t.n, w.o.includes(t.id), L.of === t.id, t.p, t.lend ? 'Lendário' : t.p ? 'Traje' : 'Grátis', `<canvas width="96" height="96" data-m="${t.id}"></canvas>`, t.br)).join('')}</div>`;
  else if (GR.tab === 'armas') body = `<div class="gr-g">${card('', 'Arma normal', 1, !L.arm, 0, 'Padrão', '<canvas width="96" height="96" data-a=""></canvas>')}${ARMAS_V.map(t => card(t.id, t.n, w.a.includes(t.id), L.arm === t.id, t.raide ? null : t.p, t.raide ? 'Exclusiva' : 'Visual', `<canvas width="96" height="96" data-a="${t.id}"></canvas>`, t.br)).join('')}</div><p class="mut">O dano não muda.</p>`;
  else if (GR.tab === 'entradas') body = `<div class="gr-g">${ENTRADAS.map(t => card(t.id, t.n, w.e.includes(t.id), (L.en || 'raio') === t.id, t.p, 'Entrada na cidade', `<i class="gr-e" style="--br:${t.c}"></i>`, t.c)).join('')}</div><p class="mut">Aparece para todos quando você chega numa cidade.</p>`;
  else body = `<div class="gr-s">${w.set.map((s, i) => `<div class="gr-c${s ? '' : ' vaz'}"><canvas width="96" height="96" data-s="${i}"></canvas><b>Combinação ${i + 1}</b><small>${s ? esc([s.of ? (TRAJE[s.of] || {}).n : 'Roupa da classe', s.arm ? (ARMAS_V.find(a => a.id === s.arm) || {}).n : ''].filter(Boolean).join(' · ')) : 'Vazia'}</small><div class="acts">${s ? `<button class="gbtn" data-su="${i}">Vestir</button>` : ''}<button class="sbtn" data-ss="${i}">Salvar atual</button></div></div>`).join('')}</div><p class="mut">Guarda traje, arma, chapéu, entrada, asas, aura e rastro.</p>`;
  openWin('Guarda-roupa', `<div class="gr"><div class="gr-l"><canvas id="grPv" width="256" height="256"></canvas><div class="acts"><button class="sbtn" data-r="1">Girar</button><button class="sbtn" data-w="1" aria-pressed="${!!GR.anda}">Andar</button></div>
    <label class="gr-h"><input type="checkbox" id="grH" ${L.ofSem ? '' : 'checked'}> Mostrar chapéu do traje</label>
    ${prova ? '<p class="gr-p">Provando</p><button class="sbtn" data-x0="1">Tirar prova</button>' : ''}<p class="gold">${fmt(fi)} fichas</p><button class="sbtn" data-ap="1">Rosto, cabelo e cores</button></div>
    <div class="gr-r"><div class="tabs">${[['trajes', 'Trajes'], ['armas', 'Armas'], ['entradas', 'Entradas'], ['combos', 'Combinações']].map(([k, n]) => `<button data-t="${k}" aria-pressed="${GR.tab === k}">${n}</button>`).join('')}<button data-cosm="1">Asas e auras</button></div>${body}</div></div>`, { wide: 1, id: 'guarda', after: b => {
      const K = { trajes: 'of', armas: 'arm', entradas: 'en' }[GR.tab], O = { trajes: 'o', armas: 'a', entradas: 'e' }[GR.tab];
      const veste = id => { CH.look[K] = id || null; delete GR.try[K]; refreshLook(); saveAcct(); sfx('clang', .5) };
      b.querySelectorAll('[data-t]').forEach(x => x.onclick = () => openWardrobe(x.dataset.t)); b.querySelector('[data-cosm]').onclick = () => openCosmetics();
      b.querySelectorAll('.gr-c[data-v]').forEach(x => x.onclick = e => { if (e.target.closest('button')) return; const v = x.dataset.v; if ((CH.look[K] || '') === v) delete GR.try[K]; else GR.try[K] = v; if (K === 'en') { uiCloseAll(); entrada(P, v); setTimeout(() => openWardrobe(), 1900) } else openWardrobe() });
      b.querySelectorAll('[data-u]').forEach(x => x.onclick = () => { veste(x.dataset.u); openWardrobe() });
      b.querySelectorAll('[data-b]').forEach(x => x.onclick = () => { const id = x.dataset.b, it = GR.tab === 'trajes' ? TRAJE[id] : GR.tab === 'armas' ? ARMAS_V.find(a => a.id === id) : ENTRADA[id]; if (!it || (CH.fichas || 0) < it.p || w[O].includes(id)) return; CH.fichas -= it.p; w[O].push(id); veste(id); sfx('tadaa'); openWardrobe() });
      b.querySelector('[data-r]').onclick = () => { GR.dir = (GR.dir + 1) % 4 }; b.querySelector('[data-w]').onclick = e => { GR.anda = !GR.anda; e.currentTarget.setAttribute('aria-pressed', GR.anda) };
      b.querySelector('#grH').onchange = e => { CH.look.ofSem = e.target.checked ? 0 : 1; refreshLook(); openWardrobe() };
      b.querySelector('[data-ap]').onclick = () => { uiCloseAll(); openAppearance() };
      const x0 = b.querySelector('[data-x0]'); if (x0) x0.onclick = () => { GR.try = {}; openWardrobe() };
      b.querySelectorAll('[data-ss]').forEach(x => x.onclick = () => { w.set[+x.dataset.ss] = { of: CH.look.of || null, arm: CH.look.arm || null, en: CH.look.en || null, ofSem: CH.look.ofSem || 0, cos: { ...cosmOf(CH).on } }; saveAcct(); openWardrobe() });
      b.querySelectorAll('[data-su]').forEach(x => x.onclick = () => { const s = w.set[+x.dataset.su]; GR.try = {}; Object.assign(CH.look, { of: s.of, arm: s.arm, en: s.en, ofSem: s.ofSem, cosHat: !!(s.cos && s.cos.chapeu) }); cosmOf(CH).on = { ...s.cos }; refreshLook(); saveAcct(); sfx('clang', .5); openWardrobe() });
      /* miniaturas: cada uma monta a própria folha e fica só com o quadro de frente */
      const mini = (c, L2) => { const im = buildLook(CH.cls, L2, 1); im.pronto.then(() => { const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(im, 0, 128, 64, 64, 0, 0, 96, 96) }) }, base = effLook();
      b.querySelectorAll('canvas[data-m]').forEach(c => mini(c, { ...base, of: c.dataset.m || null, arm: L.arm })); b.querySelectorAll('canvas[data-a]').forEach(c => mini(c, { ...base, of: L.of, arm: c.dataset.a || null })); b.querySelectorAll('canvas[data-s]').forEach(c => { const s = w.set[+c.dataset.s]; if (s) mini(c, { ...base, ...s, cos: undefined }) });
      grLoop(b.querySelector('#grPv'));
    } });
}
function grLoop(c) {
  if (!c || !c.isConnected) return; const g = c.getContext('2d'), t = performance.now(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 256, 256); g.imageSmoothingEnabled = false;
  const gr = g.createRadialGradient(128, 216, 4, 128, 216, 120); gr.addColorStop(0, 'rgba(242,212,136,.28)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const on = cosmOf(CH).on, e = { kind: 'p', spr: { type: 'lpc', img: grImg() }, dir: [0, 3, 1, 2][GR.dir], moving: !!GR.anda, mt: t, dur: 1e9, atkT: -9999, hurtT: -9999, scale: 1, ph: 0, cos: on, anim: 'slash', pv: 1 };
  if (GR.anda) e.mt = now; const mk = 3.6, fx = 256 / mk / 2 - 16, fy = 256 / mk - 7 - T; g.setTransform(mk, 0, 0, mk, 0, 0); cosBack(g, e, fx, fy); drawSprite(g, e, fx, fy); cosFront(g, e, fx, fy); requestAnimationFrame(() => grLoop(c));
}
