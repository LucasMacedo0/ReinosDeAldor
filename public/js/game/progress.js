function gainXp(n) {
  CH.xp += n; let up = 0;
  while (CH.xp >= xpFor(CH.lvl) && CH.lvl < MAXLVL) { CH.xp -= xpFor(CH.lvl); CH.lvl++; up++ }
  if (up) { calcStats(CH); P.hp = STATS.mhp; P.mp = STATS.mmp; FXP.levelUp(P); TX.push({ x: ecen(P)[0], y: ecen(P)[1] - 60, t: 'NÍVEL ' + fmt(CH.lvl), c: '#f2d488', t0: now, big: 1 }); log(`Você alcançou o nível ${fmt(CH.lvl)}!`, 'y'); sfx('levelup'); storyEvent('check'); const sk = CLASSES[CH.cls].skills.filter(s => s.lvl > CH.lvl - up && s.lvl <= CH.lvl); sk.forEach(s => log(`Nova habilidade: ${s.n}!`, 'p')); uiSkills(); saveAcct() }
}
