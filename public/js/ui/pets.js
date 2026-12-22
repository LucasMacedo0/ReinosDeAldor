/* =====================================================================
   PETS — adotar (Kaia, Vila Aurora), alimentar e evoluções (Frida, Nevália)
   ===================================================================== */
function petThumb(p, o, forma) {
  const oo = o ? { ...o, forma: forma ?? o.forma } : null, S = oo ? petSprite(p, oo) : spr(p.spr); if (!S.img) return '';
  const F = sprPreview(S); if (!F) return ''; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), ev = oo ? petForm(p, oo) : 0;
  const bb = S.type === 'm3' ? 1.6 : Math.min(64 / F.sw, 64 / F.sh), s = S.type === 'm3' ? Math.min(2, 64 / F.sw * 1.4) : bb;
  if (ev) { g.globalCompositeOperation = 'lighter'; g.drawImage(glowTex(p.cores[ev - 1]), 0, 10, 64, 54); g.globalCompositeOperation = 'source-over' }
  g.imageSmoothingEnabled = false; g.drawImage(F.img, F.sx, F.sy, F.sw, F.sh, (64 - F.sw * s) / 2, 64 - F.sh * s + (S.type === 'm3' ? 4 * s : 0), F.sw * s, F.sh * s); return c.toDataURL();
}
async function openPets(shop) {
  await ensureSprites(PETS.map(p => p.spr));
  const rows = PETS.filter(p => !p.event || CH.pets.owned[p.id] || isXmas()).map(p => {
    const o = CH.pets.owned[p.id], act = CH.pets.active === p.id, cost = o ? petFeedCost(o.lvl) : p.price, ev = petStage(o), nxt = o ? PET_EVOLVE.find(l => l > o.lvl) : null;
    return `<div class="pet${act ? ' on' : ''}"><img src="${petThumb(p, o)}" alt=""><div><b>${esc(o ? petName(p, o) : p.n)}</b>${ev ? ` <span class="rew">★${ev}</span>` : ''}<small>${p.desc}</small><small>${o ? `Nível ${o.lvl} · +${(p.v + p.g * (o.lvl - 1)).toFixed(1)}% ${STAT_NAMES[p.stat]} · ataca com ${p.dmg + o.lvl}% do seu dano${nxt ? ` · evolui no nível ${nxt}` : ' · forma máxima!'}` : p.event ? 'Derrote o Krampus no evento de Natal.' : `+${p.v}% ${STAT_NAMES[p.stat]}`}</small></div><div class="pa">${o ? `<button class="gbtn" data-feed="${p.id}" ${CH.gold >= cost ? '' : 'disabled'}>Alimentar · ${fmt(cost)}</button><button class="sbtn" data-act="${p.id}">${act ? 'Guardar' : 'Levar junto'}</button>` : p.event ? '' : `<button class="gbtn" data-buy="${p.id}" ${shop && CH.gold >= cost ? '' : 'disabled'}>${shop ? 'Adotar · ' + fmt(cost) : 'Fale com a Kaia'}</button>`}</div></div>`
  }).join('');
  openWin('Pets', `<p class="mut">Pets seguem você, lutam junto e dão bônus passivos. Nos níveis ${PET_EVOLVE.join(', ')} eles evoluem: mudam de cor, crescem, ganham aura e um nome novo. A Domadora Frida, em Nevália, deixa você escolher a forma.</p>${rows}`, { after: b => {
    b.querySelectorAll('[data-buy]').forEach(x => x.onclick = () => { const p = PETS.find(q => q.id === x.dataset.buy); CH.gold -= p.price; CH.pets.owned[p.id] = { lvl: 1 }; CH.pets.active = p.id; spawnPet(); calcStats(CH); log(`${p.n} agora é seu companheiro!`, 'y'); sfx('tadaa'); openPets(shop) });
    b.querySelectorAll('[data-feed]').forEach(x => x.onclick = () => { const p = PETS.find(q => q.id === x.dataset.feed), o = CH.pets.owned[p.id]; const c = petFeedCost(o.lvl); if (CH.gold < c) return; CH.gold -= c; o.lvl++; sfx('eat'); if (PET_EVOLVE.includes(o.lvl)) { o.forma = null; log(`${p.n} evoluiu: agora é ${petName(p, o)}!`, 'p'); sfx('tadaa'); if (PET) FXP.levelUp(PET) } if (CH.pets.active === p.id) spawnPet(); calcStats(CH); openPets(shop) });
    b.querySelectorAll('[data-act]').forEach(x => x.onclick = () => { CH.pets.active = CH.pets.active === x.dataset.act ? null : x.dataset.act; spawnPet(); calcStats(CH); olHello(); openPets(shop) });
  }});
}
async function openEvolution(n) {
  await ensureSprites(PETS.map(p => p.spr));
  const own = PETS.filter(p => CH.pets.owned[p.id]);
  const rows = own.map(p => { const o = CH.pets.owned[p.id], st = petStage(o);
    return `<div class="evo"><b>${esc(petName(p, o))}</b> <span class="mut">nível ${o.lvl}</span><div class="evof">${[0, 1, 2, 3].map(f => { const ok = f <= st, cur = petForm(p, o) === f; return `<button data-ef="${p.id}:${f}" ${ok ? '' : 'disabled'} aria-pressed="${cur}" title="${f ? esc(p.formas[f - 1]) : esc(p.n)}"><img src="${ok ? petThumb(p, { ...o, lvl: Math.max(o.lvl, f ? PET_EVOLVE[f - 1] : 1) }, f) : ''}" alt="">${f ? '★' + f : 'Normal'}${ok ? '' : `<small>nível ${PET_EVOLVE[f - 1]}</small>`}</button>` }).join('')}</div></div>` }).join('');
  openWin(n.n, `<p class="say">“Cada pet guarda formas escondidas. Quando ele fica forte, eu desperto a próxima. Escolha qual forma ele vai mostrar!”</p>${rows || '<p class="mut">Você ainda não tem pets. Adote um com a Kaia, na Vila Aurora.</p>'}`, { wide: 1, after: b => b.querySelectorAll('[data-ef]').forEach(x => x.onclick = () => { const [id, f] = x.dataset.ef.split(':'); CH.pets.owned[id].forma = +f; if (CH.pets.active === id) { spawnPet(); if (PET) FXP.levelUp(PET) } sfx('magic'); openEvolution(n) }) });
}
