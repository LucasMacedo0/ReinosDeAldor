/* ---------------- dia/noite e clima ---------------- */
function gameHour() { return ((Date.now() / 60000 + (ADMF.hOff || 0)) % 24 + 24) % 24 }
function dayDark(h) { const N = .44, D = 0; if (h >= 7 && h < 17) return D; if (h >= 17 && h < 20) return D + (h - 17) / 3 * (N - D); if (h >= 20 || h < 5) return N; return N - (h - 5) / 2 * (N - D) }
function updWeather() {
  if (MAP && MAP.inside) { WXP.length = 0; return }
  if (Date.now() > WX.until) { const r = Math.random(), x = isXmas(); WX = { type: x ? (r < .45 ? 'snow' : r < .6 ? 'rain' : 'clear') : (r < .25 ? 'rain' : 'clear'), until: Date.now() + 180000 + Math.random() * 240000 } }
  if (MAP && MAP.kind === 'city' && MAP.clima && MAP.clima !== 'auto') { const t = { limpo: 'clear', chuva: 'rain', neve: 'snow' }[MAP.clima]; if (WX.type !== t) { WX = { type: t, until: Date.now() + 60000 }; WXP.length = 0 } }
  else if (MAP && MAP.kind === 'city' && WX.type === 'snow' && !isXmas() && WX.forced) { WX.until = 0 }
  if (!MAP || MAP.kind !== 'city' || WX.type === 'clear') { WXP.length = 0; return }
  const n = Math.round((WX.type === 'rain' ? 140 : 110) * gq().wx); if (WXP.length > n) WXP.length = n;
  while (WXP.length < n) WXP.push({ x: Math.random() * cw, y: Math.random() * ch_, s: Math.random() });
  for (const p of WXP) { if (WX.type === 'rain') { p.y += (10 + p.s * 8) * dt / 16; p.x -= 2 * dt / 16 } else { p.y += (.6 + p.s) * dt / 16; p.x += Math.sin(now / 900 + p.s * 10) * .4 } if (p.y > ch_) { p.y = -10; p.x = Math.random() * cw } if (p.x < -10) p.x = cw }
}
