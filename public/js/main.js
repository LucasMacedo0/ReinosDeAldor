/* ---------------- início ---------------- */
async function boot() {
  try { await loadBase(p => { $('lfill').style.width = (p * 100) + '%'; $('ltxt').textContent = `Carregando o mundo… ${Math.round(p * 100)}%` }) }
  catch (e) { $('ltxt').textContent = 'Não foi possível carregar o mundo. Recarregue a página.'; console.error(e); return }
  $('load').hidden = true; resize(); bootLogin(); requestAnimationFrame(frame);
}
boot();
/* app instalável (funciona quando o jogo está num site com https) */
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) { try { navigator.serviceWorker.register('sw.js').catch(() => { }) } catch (e) { } }
