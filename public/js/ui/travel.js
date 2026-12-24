/* =====================================================================
   VIAGEM — janela do Portal das Cidades
   ===================================================================== */
function openTravel() {
  const cards = cityIds().map(id => getCity(id)).filter(Boolean).sort((a, b) => (a.nivel || 1) - (b.nivel || 1)).map(d => {
    const here = MAP && MAP.kind === 'city' && MAP.id === d.id, lock = CH.lvl < (d.nivel || 1) && !(ACCT && ACCT.adm);
    return `<div class="dg tc${lock ? ' lk' : ''}${here ? ' here' : ''}"><div class="dgh"><b>${ic(d.icone || 'castle', 'inl')} ${esc(d.nome)}</b><span>${here ? 'Você está aqui' : 'Nível ' + fmt(d.nivel || 1) + '+'}</span></div><p>${esc(d.desc || d.sub || '')}</p>
    <div class="acts">${here ? '' : lock ? `<span class="mut">Requer nível ${fmt(d.nivel)}</span>` : `<button class="gbtn" data-tv="${d.id}">Viajar</button>`}</div></div>`
  }).join('');
  openWin('Portal das Cidades', `<p class="mut">Cada cidade tem coisas diferentes: peixes, NPCs, lojas e capítulos da história. O portal leva você de graça. Dá para ir a pé também: siga a rua até a placa na saída da cidade.</p><div class="dgl">${cards}</div>`, { wide: 1, after: b => b.querySelectorAll('[data-tv]').forEach(x => x.onclick = () => travelTo(x.dataset.tv)) });
}
