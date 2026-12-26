import './base.js'; // ordem de carga
import { clamp, fmt, T, ri, MAXLVL } from '../core/util.js';
import { xpPenalty, monStats, calcStats, STATS } from '../regras/atributos.js';
import { genItem } from '../regras/itens.js';
import { saveAcct, ADMF, CH } from '../servicos/conta.js';
import { track } from '../regras/missoes.js';
import { CLASSES } from '../dados/classes/base.js';
import { MONSTERS } from '../dados/monstros.js';
import { PETS, GEMS, SET_SLOTS, SETS, RARITIES, SLOTS, MATS } from '../dados/itens.js';
import { DUNGEONS } from '../dados/dungeons/dungeons.js';
import { RUN, now, TX, P, MAP, $set_MONS, MONS } from '../core/estado.js';
import { ensureSprites } from '../motor/carregador.js';
import { defaultLook } from '../motor/personagem/aparencia.js';
import { burst, rnd, proj, efeet, FXP, FX, shake, impact, ecen } from '../motor/efeitos/particulas.js';
import { cityIds } from '../jogo/mundo/cidades.js';
import { travelTo, monLevel, enterCity, startRun, makePlayer } from '../jogo/mundo/viagem.js';
import { findFree, spawnBoss } from '../jogo/combate/monstros.js';
import { killMon } from '../jogo/combate/dano.js';
import { gainXp } from '../jogo/heroi/experiencia.js';
import { spawnPet } from '../jogo/pets/aliados.js';
import { resize } from '../motor/desenho/quadro.js';
import { log, banner, uiCloseAll } from '../interface/base.js';
import { showOffline, offlineGains } from '../interface/entrada/entrar.js';
import { uiSkills } from '../interface/hud/hud.js';
import { rodaIgual } from '../interface/janelas/roda.js';
import { admMsg, need, isAdm, tog, fireworks, admMon, bestKit, rar } from './base.js';
import { openAdm } from './painel.js';
import { openDunEd } from './editores/dungeons.js';
import { openShopList } from './editores/lojas.js';
import { openCityEd } from './editores/cidade.js';
import { openSpriteImport } from './editores/importar-sprite.js';
import { openTheme } from './tema.js';
import { mudaMundo, mandaAtualizar } from '../interface/hud/barra-zoom-atualizacao.js';
/* ---------- comandos ----------
   a: lista de argumentos {k, ph, def, opts}. Cada comando funciona no painel e como /id arg1 arg2 */
const CMDS = [
  // Personagem
  {
    id: 'nivel',
    c: 'Personagem',
    n: 'Definir nível',
    d: 'Muda o nível do herói (até 1 bilhão).',
    a: [{ k: 'n', def: 100 }],
    run: a => {
      CH.lvl = clamp(Math.floor(+a.n || 1), 1, MAXLVL);
      CH.xp = 0;
      calcStats(CH);
      P.hp = STATS.mhp;
      P.mp = STATS.mmp;
      uiSkills();
      FXP.levelUp(P);
    },
  },
  {
    id: 'upar',
    c: 'Personagem',
    n: 'Subir níveis',
    d: 'Soma níveis ao atual.',
    a: [{ k: 'n', def: 10 }],
    run: a => {
      CH.lvl = clamp(CH.lvl + Math.floor(+a.n || 1), 1, MAXLVL);
      calcStats(CH);
      P.hp = STATS.mhp;
      uiSkills();
      FXP.levelUp(P);
    },
  },
  { id: 'xp', c: 'Personagem', n: 'Dar experiência', a: [{ k: 'n', def: 100000 }], run: a => gainXp(+a.n || 0) },
  {
    id: 'ouro',
    c: 'Personagem',
    n: 'Dar ouro',
    d: 'Valor negativo tira ouro.',
    a: [{ k: 'n', def: 1000000 }],
    run: a => {
      CH.gold = Math.max(0, CH.gold + (+a.n || 0));
    },
  },
  {
    id: 'pocoes',
    c: 'Personagem',
    n: 'Definir poções',
    a: [{ k: 'n', def: 999 }],
    run: a => {
      CH.ph = CH.pm = Math.max(0, +a.n || 0);
    },
  },
  {
    id: 'materiais',
    c: 'Personagem',
    n: 'Todos os materiais',
    a: [{ k: 'n', def: 500 }],
    run: a => {
      for (const k in MATS) CH.mats[k] = +a.n || 0;
    },
  },
  {
    id: 'profissoes',
    c: 'Personagem',
    n: 'Nível das profissões',
    a: [{ k: 'n', def: 50 }],
    run: a => {
      for (const k in CH.prof) CH.prof[k] = { l: Math.max(1, +a.n || 1), x: 0 };
    },
  },
  {
    id: 'roda',
    c: 'Personagem',
    n: 'Completar a roda',
    d: 'Divide todos os pontos por igual entre os nódulos.',
    run: () => {
      CH.wheel = {};
      rodaIgual(CH);
      calcStats(CH);
    },
  },
  {
    id: 'resetroda',
    c: 'Personagem',
    n: 'Zerar a roda',
    run: () => {
      CH.wheel = {};
      calcStats(CH);
    },
  },
  {
    id: 'deus',
    c: 'Personagem',
    n: 'Modo deus',
    d: 'Não recebe dano.',
    flag: 'god',
    a: [{ k: 'v', ph: '1/0' }],
    run: a => tog('god', a.v),
  },
  {
    id: 'guildalivre',
    c: 'Personagem',
    n: 'Guilda sem espera',
    d: 'Você sai, entra, cria guilda e refaz a expedição sem nenhum tempo de espera (só vale para o ADM).',
    flag: 'guildacd',
    a: [{ k: 'v', ph: '1/0' }],
    run: a => tog('guildacd', a.v),
  },
  {
    id: 'atravessar',
    c: 'Personagem',
    n: 'Atravessar paredes',
    flag: 'noclip',
    a: [{ k: 'v', ph: '1/0' }],
    run: a => tog('noclip', a.v),
  },
  {
    id: 'velocidade',
    c: 'Personagem',
    n: 'Velocidade de andar',
    a: [{ k: 'x', def: 2 }],
    run: a => {
      ADMF.spd = clamp(+a.x || 1, 0.25, 8);
    },
  },
  {
    id: 'velcombate',
    c: 'Personagem',
    n: 'Velocidade de combate',
    d: '1º valor: % a mais de velocidade de ataque (100 = dobro). 2º valor: % a mais na velocidade das habilidades (recarga menor). 0 0 volta ao normal. Só no seu personagem, até recarregar a página.',
    a: [
      { k: 'ataque', def: 100 },
      { k: 'habilidades', def: 0 },
    ],
    run: a => {
      const n = (v, d) => {
        const x = parseFloat(String(v ?? '').replace(',', '.'));
        return Number.isFinite(x) ? clamp(x, 0, 5000) : d;
      };
      ADMF.vatq = n(a.ataque, 100);
      ADMF.vhab = n(a.habilidades, 0);
      const S = calcStats(CH),
        v = q => q.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
      admMsg(
        `Velocidade de combate: ataque +${v(ADMF.vatq)}% (${v(1000 / S.aspd)} golpes por segundo, 1 a cada ${v(S.aspd / 1000)} s) · habilidades +${v(ADMF.vhab)}%`,
      );
    },
  },
  {
    id: 'classe',
    c: 'Personagem',
    n: 'Trocar de classe',
    a: [{ k: 'cls', opts: () => Object.keys(CLASSES) }],
    run: a => {
      if (!CLASSES[a.cls]) return admMsg('Classe inválida.', 'r');
      CH.cls = a.cls;
      CH.spec = CLASSES[a.cls].specs[0].id;
      CH.look = defaultLook(a.cls);
      CH.wheel = {};
      for (const k in CH.eq) if (CH.eq[k]) CH.eq[k].cls = a.cls;
      makePlayer([P.x, P.y]);
      spawnPet();
      uiSkills();
    },
  },
  {
    id: 'spec',
    c: 'Personagem',
    n: 'Trocar especialização',
    a: [{ k: 'id', opts: () => CLASSES[CH.cls].specs.map(s => s.id) }],
    run: a => {
      if (!CLASSES[CH.cls].specs.some(s => s.id === a.id)) return admMsg('Especialização inválida.', 'r');
      CH.spec = a.id;
      CH.wheel = {};
      calcStats(CH);
      uiSkills();
    },
  },
  {
    id: 'renomear',
    c: 'Personagem',
    n: 'Renomear herói',
    a: [{ k: 'nome', ph: 'Novo nome' }],
    run: a => {
      if (a.nome) CH.name = a.nome.slice(0, 16);
    },
  },
  // Itens
  {
    id: 'item',
    c: 'Itens',
    n: 'Criar item',
    d: 'Raridade 0–5 ou nome (comum, raro, mitico…).',
    a: [
      { k: 'r', def: 'mitico', opts: () => ['comum', 'incomum', 'raro', 'epico', 'lendario', 'mitico'] },
      { k: 'slot', def: 'arma', opts: () => SLOTS.map(s => s.id) },
      { k: 'nivel', ph: 'nível (opcional)' },
    ],
    run: a => {
      const it = genItem(+a.nivel || CH.lvl, CH.cls, { r: rar(a.r), slot: a.slot || undefined });
      CH.inv.push(it);
      log('Item criado: ' + it.name, 'loot', RARITIES[it.r].c);
    },
  },
  {
    id: 'conjunto',
    c: 'Itens',
    n: 'Conjunto completo',
    d: 'As 7 peças míticas do conjunto, já equipadas (bônus de 2, 4 e 6).',
    a: [{ k: 'set', opts: () => SETS.map(s => s.id) }],
    run: a => {
      const s = SETS.find(x => x.id === a.set) || SETS[0];
      for (const sl of SET_SLOTS) {
        const it = genItem(CH.lvl, CH.cls, { slot: sl, r: 5, set: s.id });
        if (CH.eq[sl]) CH.inv.push(CH.eq[sl]);
        CH.eq[sl] = it;
      }
      calcStats(CH);
    },
  },
  {
    id: 'kit',
    c: 'Itens',
    n: 'Kit supremo',
    d: 'Equipa 7 itens míticos +15 com gemas imperiais.',
    a: [{ k: 'nivel', ph: 'nível (opcional)' }],
    run: a => bestKit(+a.nivel || CH.lvl),
  },
  {
    id: 'refinar',
    c: 'Itens',
    n: 'Refinar equipados',
    a: [{ k: 'n', def: 15 }],
    run: a => {
      for (const k in CH.eq) if (CH.eq[k]) CH.eq[k].ref = clamp(+a.n || 0, 0, 15);
      calcStats(CH);
    },
  },
  {
    id: 'gema',
    c: 'Itens',
    n: 'Dar gemas',
    a: [
      { k: 'tipo', opts: () => GEMS.map(g => g.id) },
      { k: 'nivel', def: 5 },
      { k: 'qtd', def: 10 },
    ],
    run: a => {
      const k = (a.tipo || 'rubi') + '_' + clamp(+a.nivel || 1, 1, 5);
      CH.gems[k] = (CH.gems[k] || 0) + (+a.qtd || 1);
    },
  },
  {
    id: 'todasgemas',
    c: 'Itens',
    n: 'Todas as gemas',
    a: [{ k: 'qtd', def: 5 }],
    run: a => {
      for (const G of GEMS)
        for (let t = 1; t <= 5; t++) CH.gems[G.id + '_' + t] = (CH.gems[G.id + '_' + t] || 0) + (+a.qtd || 1);
    },
  },
  {
    id: 'pet',
    c: 'Itens',
    n: 'Dar pet',
    a: [
      { k: 'id', opts: () => PETS.map(p => p.id) },
      { k: 'nivel', def: 50 },
    ],
    run: a => {
      const p = PETS.find(x => x.id === a.id);
      if (!p) return admMsg('Pet inválido.', 'r');
      CH.pets.owned[p.id] = { lvl: Math.max(1, +a.nivel || 1) };
      CH.pets.active = p.id;
      spawnPet();
      calcStats(CH);
    },
  },
  {
    id: 'todospets',
    c: 'Itens',
    n: 'Todos os pets',
    a: [{ k: 'nivel', def: 25 }],
    run: a => {
      for (const p of PETS) CH.pets.owned[p.id] = { lvl: Math.max(1, +a.nivel || 1) };
      calcStats(CH);
    },
  },
  // Mundo
  {
    id: 'tp',
    c: 'Mundo',
    n: 'Teleportar',
    d: 'Coordenadas em quadros.',
    a: [
      { k: 'x', ph: 'x' },
      { k: 'y', ph: 'y' },
    ],
    run: a => {
      const f = findFree(+a.x || 0, +a.y || 0) || [+a.x, +a.y];
      P.x = P.fx = f[0];
      P.y = P.fy = f[1];
      P.moving = false;
      P.path = null;
    },
  },
  { id: 'cidade', c: 'Mundo', n: 'Voltar à cidade', run: () => enterCity() },
  {
    id: 'ir',
    c: 'Mundo',
    n: 'Ir para dungeon',
    a: [
      { k: 'id', opts: () => DUNGEONS.map(d => d.id) },
      { k: 'andar', def: 1 },
      { k: 'modo', def: 'manual', opts: () => ['manual', 'idle'] },
    ],
    run: a => {
      const d = DUNGEONS.find(x => x.id === a.id);
      if (!d) return admMsg('Dungeon não encontrada.', 'r');
      uiCloseAll();
      startRun(d, Math.max(1, +a.andar || 1), a.modo === 'idle' ? 'idle' : 'manual');
    },
  },
  {
    id: 'andar',
    c: 'Mundo',
    n: 'Pular para andar',
    a: [{ k: 'n', def: 10 }],
    run: a => {
      if (!RUN) return admMsg('Use dentro de uma dungeon.', 'r');
      RUN.floor = Math.max(1, +a.n || 1);
      RUN.kills = 0;
      $set_MONS([]);
      RUN.bossAlive = false;
      CH.dung[RUN.d.id] = Math.max(CH.dung[RUN.d.id] || 1, RUN.floor);
      if (RUN.floor % 10 === 0) spawnBoss();
      banner('Andar ' + RUN.floor, 'Monstros nível ' + fmt(monLevel()));
    },
  },
  {
    id: 'chefe',
    c: 'Mundo',
    n: 'Invocar o chefe agora',
    run: () => {
      if (!RUN) return admMsg('Use dentro de uma dungeon.', 'r');
      spawnBoss();
    },
  },
  {
    id: 'spawn',
    c: 'Mundo',
    n: 'Invocar monstros',
    d: 'Funciona até na cidade.',
    a: [
      { k: 'm', opts: () => Object.keys(MONSTERS) },
      { k: 'qtd', def: 3 },
      { k: 'nivel', ph: 'nível' },
      { k: 'chefe', ph: 'chefe 1/0' },
    ],
    run: a => {
      if (!MONSTERS[a.m]) return admMsg('Monstro não existe.', 'r');
      ensureSprites([MONSTERS[a.m].spr]).then(() => {
        for (let i = 0; i < Math.min(30, +a.qtd || 1); i++) {
          const f = findFree(P.x + ri(-3, 3), P.y + ri(-3, 3));
          if (f) {
            const m = admMon(a.m, f[0], f[1], +a.nivel || CH.lvl, +a.chefe === 1);
            if (m) {
              MONS.push(m);
              burst(f[0] * T + 16, f[1] * T + 24, {
                n: 18,
                col: ['#ff4d4d', '#fff'],
                spd: 90,
                life: 600,
                size: 7,
                up: 50,
              });
            }
          }
        }
      });
    },
  },
  {
    id: 'matar',
    c: 'Mundo',
    n: 'Matar todos os monstros',
    d: 'Dá XP e loot normalmente.',
    run: () => {
      [...MONS].forEach(m => {
        const [x, y] = ecen(m);
        impact(x, y, '#ff4d4d', 1.2);
        m.hp = 0;
        killMon(m);
      });
      shake(10);
    },
  },
  {
    id: 'sumir',
    c: 'Mundo',
    n: 'Remover monstros (sem loot)',
    run: () => {
      $set_MONS([]);
      FX.tele = [];
    },
  },
  {
    id: 'congelar',
    c: 'Mundo',
    n: 'Congelar monstros',
    flag: 'freeze',
    a: [{ k: 'v', ph: '1/0' }],
    run: a => tog('freeze', a.v),
  },
  {
    id: 'invisivel',
    c: 'Mundo',
    n: 'Invisível para monstros',
    flag: 'invis',
    a: [{ k: 'v', ph: '1/0' }],
    run: a => tog('invis', a.v),
  },
  {
    id: 'atualizar',
    c: 'Mundo',
    n: 'Atualizar o jogo de alguém',
    d: 'Salva, sai e volta sozinho com a versão nova. Escreva o nome do herói, ou "todos".',
    a: [{ k: 'nome', def: 'todos' }],
    run: a => mandaAtualizar(a.nome),
  },
  {
    id: 'hora',
    c: 'Mundo',
    n: 'Hora do dia',
    a: [{ k: 'h', def: 21 }],
    d: 'Muda para o servidor inteiro, na mesma hora.',
    run: a => mudaMundo({ hora: (((+a.h || 0) % 24) + 24) % 24 }),
  },
  {
    id: 'clima',
    c: 'Mundo',
    n: 'Clima',
    a: [{ k: 't', def: 'neve', opts: () => ['limpo', 'chuva', 'neve', 'automatico'] }],
    d: 'Vale 1 hora para o servidor inteiro. Automático volta ao normal.',
    run: a => mudaMundo({ clima: { limpo: 'clear', chuva: 'rain', neve: 'snow' }[a.t] || '' }),
  },
  {
    id: 'natal',
    c: 'Mundo',
    n: 'Evento de Natal',
    d: '1 liga, 0 desliga, vazio = automático.',
    a: [{ k: 'v', ph: '1/0' }],
    run: a => {
      ADMF.xmas = a.v === '' || a.v === undefined ? null : !!+a.v;
      if (MAP && MAP.kind === 'city') enterCity([P.x, P.y]);
    },
  },
  {
    id: 'niveis',
    c: 'Testes',
    n: 'Entrar em dungeons sem ter o nível',
    d: 'Desligado, o ADM segue a mesma regra de todos.',
    flag: 'allLv',
    a: [{ k: 'v', ph: '1/0' }],
    run: a => tog('allLv', a.v),
  },
  {
    id: 'eventos',
    c: 'Mundo',
    n: 'Mostrar todas as dungeons de evento',
    flag: 'allEv',
    a: [{ k: 'v', ph: '1/0' }],
    run: a => tog('allEv', a.v),
  },
  {
    id: 'zoom',
    c: 'Mundo',
    n: 'Zoom da câmera',
    a: [{ k: 'z', def: 0.7 }],
    run: a => {
      ADMF.zoom = clamp(+a.z || 1, 0.3, 3);
      resize();
    },
  },
  {
    id: 'anuncio',
    c: 'Mundo',
    n: 'Anúncio na tela',
    a: [{ k: 'txt', ph: 'Texto do anúncio' }],
    run: a => {
      banner('Aviso', a.txt || '');
      log('📢 ' + (a.txt || ''), 'y');
    },
  },
  { id: 'fogos', c: 'Mundo', n: 'Fogos de artifício', a: [{ k: 'n', def: 14 }], run: a => fireworks(+a.n || 12) },
  {
    id: 'terremoto',
    c: 'Mundo',
    n: 'Terremoto',
    run: () => {
      FXP.quake(P);
      FXP.titan(P);
    },
  },
  {
    id: 'chuvaouro',
    c: 'Mundo',
    n: 'Chuva de ouro',
    a: [{ k: 'n', def: 100000 }],
    run: a => {
      const g = +a.n || 0;
      CH.gold += g;
      const [x, y] = efeet(P);
      for (let i = 0; i < 40; i++)
        setTimeout(() => {
          const fx = x + rnd(-160, 160);
          proj(fx, y - 300, null, {
            style: 'star',
            col: '#ffd166',
            fall: 1,
            dur: 500,
            tx: fx,
            ty: y + rnd(-40, 30),
            size: 5,
            onHit: (hx, hy) => burst(hx, hy, { n: 6, col: '#ffd166', spd: 80, life: 400, size: 5 }),
          });
        }, i * 40);
      TX.push({ x, y: y - 70, t: '+' + fmt(g) + ' ouro', c: '#ffd166', t0: now, big: 1 });
    },
  },
  // Testes
  {
    id: 'tempo',
    c: 'Testes',
    n: 'Velocidade do tempo',
    d: 'Acelera o jogo inteiro (idle incluso).',
    a: [{ k: 'x', def: 5 }],
    run: a => {
      ADMF.ts = clamp(+a.x || 1, 0.1, 20);
    },
  },
  {
    id: 'offline',
    c: 'Testes',
    n: 'Simular tempo fora',
    d: 'Mostra a tela de ganhos offline.',
    a: [
      { k: 'h', def: 8 },
      { k: 'id', opts: () => DUNGEONS.map(d => d.id) },
      { k: 'andar', def: 1 },
    ],
    run: a => {
      CH.idle = { id: a.id || DUNGEONS[0].id, floor: Math.max(1, +a.andar || 1) };
      CH.lastSeen = Date.now() - (+a.h || 1) * 36e5;
      const o = offlineGains({ el: (+a.h || 8) * 3600e3 });
      CH.idle = RUN && RUN.mode === 'idle' ? { id: RUN.d.id, floor: RUN.floor } : null;
      o ? showOffline(o) : admMsg('Nenhum ganho calculado.', 'r');
    },
  },
  {
    id: 'dano',
    c: 'Testes',
    n: 'Multiplicador de dano',
    a: [{ k: 'x', def: 10 }],
    run: a => {
      ADMF.dmg = Math.max(0, +a.x || 1);
    },
  },
  {
    id: 'drop',
    c: 'Testes',
    n: 'Multiplicador de drop',
    a: [{ k: 'x', def: 10 }],
    run: a => {
      ADMF.drop = Math.max(0, +a.x || 1);
    },
  },
  {
    id: 'xpmult',
    c: 'Testes',
    n: 'Multiplicador de XP',
    a: [{ k: 'x', def: 10 }],
    run: a => {
      ADMF.xp = Math.max(0, +a.x || 1);
    },
  },
  {
    id: 'simular',
    c: 'Testes',
    n: 'Simular abates',
    d: 'Dá recompensas de N monstros da dungeon atual.',
    a: [{ k: 'n', def: 1000 }],
    run: a => {
      if (!RUN) return admMsg('Use dentro de uma dungeon.', 'r');
      const s = monStats(RUN.d.monstros[0], monLevel(), false),
        n = +a.n || 1;
      CH.gold += s.gold * n;
      gainXp(s.xp * n * xpPenalty(s.lvl, CH.lvl));
      CH.kills += n;
      track('kill', n);
    },
  },
  {
    id: 'colisao',
    c: 'Testes',
    n: 'Mostrar colisão',
    flag: 'hit',
    a: [{ k: 'v', ph: '1/0' }],
    run: a => tog('hit', a.v),
  },
  {
    id: 'fps',
    c: 'Testes',
    n: 'Mostrar FPS e números',
    flag: 'fps',
    a: [{ k: 'v', ph: '1/0' }],
    run: a => tog('fps', a.v),
  },
  {
    id: 'missoes',
    c: 'Testes',
    n: 'Completar missões',
    run: () => {
      for (const g of [CH.daily, CH.weekly])
        if (g)
          g.list.forEach(m => {
            m.prog = m.goal;
            m.claimed = false;
          });
      if (CH.login) CH.login.claimed = false;
    },
  },
  {
    id: 'resetflags',
    c: 'Testes',
    n: 'Desligar todos os truques',
    run: () => {
      Object.assign(ADMF, {
        god: 0,
        nocd: 0,
        guildacd: 0,
        infmp: 0,
        ts: 1,
        dmg: 1,
        drop: 1,
        xp: 1,
        spd: 1,
        invis: 0,
        freeze: 0,
        hit: 0,
        fps: 0,
        zoom: 1,
        vatq: 0,
        vhab: 0,
        noclip: 0,
        xmas: null,
        allEv: 0,
      });
      resize();
    },
  },
  { id: 'salvar', c: 'Testes', n: 'Salvar agora', run: () => saveAcct() },
  // Editores
  {
    id: 'editordungeon',
    c: 'Editores',
    n: 'Editor de dungeons',
    d: 'Desenhe mapas, teste e gere o código.',
    run: () => openDunEd(),
  },
  {
    id: 'lojas',
    c: 'Editores',
    n: 'Lojas dos NPCs',
    d: 'O que cada NPC vende e por quanto. Crie lojas novas.',
    run: () => openShopList(),
  },
  {
    id: 'editorcidade',
    c: 'Editores',
    n: 'Editor da cidade',
    d: 'Objetos (girar, espelhar, cor), piso, aumentar o mapa, NPCs, luzes, portais e cidades novas.',
    run: () => openCityEd(),
  },
  {
    id: 'importarimagem',
    c: 'Editores',
    n: 'Importar imagem de monstro',
    d: 'Envie um PNG e vire um monstro em pixel art.',
    run: () => openSpriteImport(),
  },
  {
    id: 'cores',
    c: 'Editores',
    n: 'Cores da interface',
    d: 'Mude as cores dos botões, janelas e textos.',
    run: () => openTheme(),
  },
  {
    id: 'viajar',
    c: 'Mundo',
    n: 'Viajar para cidade',
    a: [{ k: 'id', opts: () => cityIds() }],
    run: a => travelTo(a.id || 'aurora'),
  },
  {
    id: 'editormonstro',
    c: 'Editores',
    n: 'Editor de monstros',
    d: 'Atributos, desenho e ataques de chefe.',
    run: () => openAdm('Monstros'),
  },
  { id: 'ajuda', c: 'Editores', n: 'Lista de comandos', run: () => openAdm('Comandos') },
];
function runCmd(line) {
  if (!isAdm()) return;
  line = line.replace(/^\//, '').trim();
  const parts = line.match(/"[^"]*"|\S+/g) || [];
  const id = (parts.shift() || '')
    .toLowerCase()
    .replace(/[áàâ]/g, 'a')
    .replace(/[éê]/g, 'e')
    .replace(/í/g, 'i')
    .replace(/[óô]/g, 'o')
    .replace(/ú/g, 'u')
    .replace(/ç/g, 'c');
  const c = CMDS.find(x => x.id === id);
  if (!c) {
    admMsg(`Comando "/${id}" não existe. Use /ajuda.`, 'r');
    return;
  }
  const a = {};
  (c.a || []).forEach((p, i) => {
    let v = parts[i];
    if (v != null) v = v.replace(/^"|"$/g, '');
    if (i === c.a.length - 1 && parts.length > c.a.length) v = parts.slice(i).join(' ').replace(/^"|"$/g, '');
    a[p.k] = v ?? '';
  });
  execCmd(c, a);
}
function execCmd(c, a) {
  if (c.c !== 'Editores' && !need()) return;
  try {
    c.run(a);
    if (c.c !== 'Editores') admMsg(`/${c.id} ${Object.values(a).filter(Boolean).join(' ')}`.trim(), 'p');
    saveAcct();
  } catch (e) {
    admMsg('Erro: ' + e.message, 'r');
    console.error(e);
  }
}

export { runCmd, CMDS, execCmd };
