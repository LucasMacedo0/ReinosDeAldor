/* ---------------- forja ---------------- */
let forgeSel = null, forgeFrag = false;
let forgeTab = 'refino';
/* FORJA MÍTICA: transforma um item Lendário num Mítico do mesmo tipo (e do mesmo conjunto) */
function mythicCost(it) { const L = Math.max(it.ilvl, 1); return { gold: Math.round(20000 + L * 900), frag: 120 + Math.floor(L / 4), adamantita: 15 + Math.floor(L / 25), mitril: 25 + Math.floor(L / 15), cristal: 10 + Math.floor(L / 30) } }
function openMythicForge() {
  const leg = [...Object.values(CH.eq).filter(Boolean), ...CH.inv].filter(i => i.r === 4).sort((a, b) => b.ilvl - a.ilvl); const sel = leg.find(i => i.uid === forgeSel) || leg[0];
  let det = '<p class="mut">Você precisa de um item <b style="color:#ff9f1a">Lendário</b>. Ele vira um <b style="color:#ff3d6e">Mítico</b> do mesmo tipo, com 5 atributos extras e 3 engastes. Itens de conjunto continuam no mesmo conjunto.</p>';
  if (sel) {
    const c = mythicCost(sel), have = { gold: CH.gold, frag: CH.mats.fragmento || 0, adamantita: CH.mats.adamantita || 0, mitril: CH.mats.mitril || 0, cristal: CH.mats.cristal || 0 };
    const row = (k, n, lbl) => `<div class="row"><div>${lbl}</div><b class="${have[k] >= n ? 'up' : 'down'}">${fmt(have[k])} / ${fmt(n)}</b></div>`;
    const ok = Object.keys(c).every(k => have[k] >= c[k]);
    det = `${itemInfo(sel)}<h4>Custo da Forja Mítica</h4>${row('gold', c.gold, 'Ouro')}${row('frag', c.frag, 'Fragmento Arcano (desmonte itens)')}${row('adamantita', c.adamantita, 'Adamantita (Minas, camadas 7 a 10)')}${row('mitril', c.mitril, 'Mitril')}${row('cristal', c.cristal, 'Cristal Arcano')}
      <div class="acts"><button class="gbtn" id="fMyth" ${ok ? '' : 'disabled'}>Forjar Mítico</button></div><p class="mut">O item novo mantém o refino e as gemas.</p>`;
  }
  return `<div class="bag"><div class="invw"><div class="igrid">${leg.map(i => itemCell(i, sel && sel.uid === i.uid)).join('') || '<p class="mut">Nenhum item lendário.</p>'}</div></div><div class="invw">${det}</div></div>`;
}
function doMythic() {
  const all = [...Object.values(CH.eq).filter(Boolean), ...CH.inv], sel = all.filter(i => i.r === 4).find(i => i.uid === forgeSel) || all.filter(i => i.r === 4).sort((a, b) => b.ilvl - a.ilvl)[0]; if (!sel) return;
  const c = mythicCost(sel); if (CH.gold < c.gold || (CH.mats.fragmento || 0) < c.frag || (CH.mats.adamantita || 0) < c.adamantita || (CH.mats.mitril || 0) < c.mitril || (CH.mats.cristal || 0) < c.cristal) return;
  CH.gold -= c.gold; CH.mats.fragmento -= c.frag; CH.mats.adamantita -= c.adamantita; CH.mats.mitril -= c.mitril; CH.mats.cristal -= c.cristal;
  const it = genItem(Math.max(sel.ilvl, CH.lvl), sel.cls || CH.cls, { slot: sel.slot, r: 5, set: sel.set || null }); it.ref = sel.ref; sel.sock.forEach((g, i) => { if (g && i < it.sock.length) it.sock[i] = g });
  const eqSlot = Object.keys(CH.eq).find(k => CH.eq[k] === sel); if (eqSlot) CH.eq[eqSlot] = it; else CH.inv[CH.inv.indexOf(sel)] = it;
  forgeSel = it.uid; calcStats(CH); saveAcct(); sfx('tadaa'); flash('#ff3d6e', .25); const [x, y] = efeet(P); FXP.loot(x, y, '#ff3d6e'); anim && anim('pilar', x, y, { pal: 'sangue', sc: 1.2, ay: .96, life: 1200 }); log(`Forja Mítica: ${it.name}!`, 'loot', '#ff3d6e');
}
function openForge(it) {
  if (forgeTab === 'mitica') { if (it) forgeSel = it.uid; openWin('Forja do Mestre Brasa', forgeTabs() + openMythicForge(), { wide: 1, after: b => { forgeTabBind(b); b.querySelectorAll('[data-uid]').forEach(x => x.onclick = () => { forgeSel = +x.dataset.uid; openForge() }); const m = b.querySelector('#fMyth'); if (m) m.onclick = () => { doMythic(); openForge() } } }); return }
  if (it) forgeSel = it.uid; const all = [...Object.values(CH.eq).filter(Boolean), ...CH.inv].sort((a, b) => b.r - a.r || b.ilvl - a.ilvl);
  const sel = all.find(i => i.uid === forgeSel);
  let det = '<p class="mut">Escolha um item para refinar ou engastar gemas.</p>';
  if (sel) {
    const c = refineCost(sel), ch = REFINE_CHANCE[sel.ref] ?? 0, can = sel.ref < 15 && CH.gold >= c.gold && (CH.mats[c.ore] || 0) >= c.oreN;
    const gemOpts = Object.entries(CH.gems).filter(([, n]) => n > 0).map(([k]) => { const [id, t] = k.split('_'); const G = GEMS.find(x => x.id === id); return `<option value="${k}">${G.n} ${GEM_TIERS[t - 1]} (${statLine(G.stat, GEM_VALUES[G.stat][t - 1], 1)})</option>` }).join('');
    det = itemInfo(sel) + `<div class="forge"><h4>Refino +${sel.ref} → +${sel.ref + 1}</h4>${sel.ref >= 15 ? '<p class="rew">Refino máximo!</p>' : `<p>Chance de sucesso: <b>${ch}%</b>${sel.ref >= 7 ? ' · se falhar, pode cair 1 nível' : ''}</p><p>Custo: <b class="gold">${fmt(c.gold)} ouro</b> + <b>${c.oreN}× ${MATS[c.ore].n}</b> (você tem ${fmt(CH.mats[c.ore] || 0)})</p>${(() => { const fc = 5 * (sel.ref + 1), hv = CH.mats.fragmento || 0; return `<label class="sel"><input type="checkbox" id="fFrag" ${forgeFrag && hv >= fc ? 'checked' : ''} ${hv >= fc ? '' : 'disabled'}> Usar ${fc} Fragmentos Arcanos (+15% de chance) · você tem ${fmt(hv)}</label>` })()}<div class="acts"><button class="gbtn" id="fRef" ${can ? '' : 'disabled'}>Refinar</button></div>`}
    <h4>Engastes (${sel.sock.length})</h4>${sel.sock.length ? sel.sock.map((g, i) => g ? `<div class="row"><div>Engaste ${i + 1}: ${GEMS.find(x => x.id === g.split('_')[0]).n} ${GEM_TIERS[g.split('_')[1] - 1]}</div><button data-rm="${i}">Remover</button></div>` : `<div class="row"><div>Engaste ${i + 1}: vazio</div>${gemOpts ? `<select data-g="${i}"><option value="">Escolher gema…</option>${gemOpts}</select>` : '<span class="mut">sem gemas</span>'}</div>`).join('') : '<p class="mut">Itens raros ou melhores têm engastes.</p>'}</div>`;
  }
  openWin('Forja do Mestre Brasa', forgeTabs() + `<div class="bag"><div class="invw"><div class="igrid">${all.map(i => itemCell(i, forgeSel === i.uid)).join('')}</div></div><div class="invw">${det}</div></div>`, { wide: 1, after: b => {
    forgeTabBind(b); b.querySelectorAll('[data-uid]').forEach(x => x.onclick = () => { forgeSel = +x.dataset.uid; openForge() });
    const f = b.querySelector('#fRef'); if (f) f.onclick = () => {
      const c = refineCost(sel); CH.gold -= c.gold; CH.mats[c.ore] -= c.oreN; track('refine'); sfx('hammer');
      const fc = 5 * (sel.ref + 1), useF = b.querySelector('#fFrag') && b.querySelector('#fFrag').checked && (CH.mats.fragmento || 0) >= fc; forgeFrag = useF; if (useF) CH.mats.fragmento -= fc;
      if (Math.random() * 100 < REFINE_CHANCE[sel.ref] + (useF ? 15 : 0)) { sel.ref++; log(`Sucesso! ${sel.name} agora é +${sel.ref}.`, 'y'); const [x, y] = efeet(P); FXP.loot(x, y, '#f2d488') }
      else { if (sel.ref >= 7 && Math.random() < .5) { sel.ref--; log(`O refino falhou e o item caiu para +${sel.ref}.`, 'r') } else log('O refino falhou.', 'r') }
      calcStats(CH); openForge();
    };
    b.querySelectorAll('[data-g]').forEach(s => s.onchange = () => { const k = s.value; if (!k) return; sel.sock[+s.dataset.g] = k; CH.gems[k]--; calcStats(CH); openForge() });
    b.querySelectorAll('[data-rm]').forEach(x => x.onclick = () => { const i = +x.dataset.rm, k = sel.sock[i]; CH.gems[k] = (CH.gems[k] || 0) + 1; sel.sock[i] = null; calcStats(CH); openForge() });
  }});
}
function forgeTabs() { return `<div class="tabs"><button data-ft="refino" aria-pressed="${forgeTab === 'refino'}">Refino e gemas</button><button data-ft="mitica" aria-pressed="${forgeTab === 'mitica'}" style="--c:#ff3d6e">Forja Mítica</button></div>` }
function forgeTabBind(b) { b.querySelectorAll('[data-ft]').forEach(x => x.onclick = () => { forgeTab = x.dataset.ft; openForge() }) }
function openJeweler() {
  const rows = GEMS.map(G => [1, 2, 3, 4].map(t => { const k = G.id + '_' + t, n = CH.gems[k] || 0; return n >= 3 ? `<div class="row"><div>${ic(gemIcon(G.id, t), 'inl')} 3× ${G.n} ${GEM_TIERS[t - 1]} → 1× ${GEM_TIERS[t]}</div><button data-cb="${k}">Fundir (${n})</button></div>` : '' }).join('')).join('');
  const price = 400 + CH.lvl * 60;
  openWin('Safira, a Joalheira', `<p>“Gemas dão poder aos engastes dos seus itens. Junte três iguais e eu fundo numa melhor.”</p>${rows || '<p class="mut">Você não tem 3 gemas iguais para fundir.</p>'}<div class="row"><div>Gema lascada aleatória<small>Rubi, Safira, Esmeralda, Topázio ou Ametista</small></div><button id="jBuy" ${CH.gold >= price ? '' : 'disabled'}>${fmt(price)} ouro</button></div>`, { after: b => {
    b.querySelectorAll('[data-cb]').forEach(x => x.onclick = () => { const k = x.dataset.cb, [id, t] = k.split('_'); CH.gems[k] -= 3; const nk = id + '_' + (+t + 1); CH.gems[nk] = (CH.gems[nk] || 0) + 1; log('Gemas fundidas!', 'p'); openJeweler() });
    const bb = b.querySelector('#jBuy'); if (bb) bb.onclick = () => { CH.gold -= price; giveGem(1); openJeweler() };
  }});
}
