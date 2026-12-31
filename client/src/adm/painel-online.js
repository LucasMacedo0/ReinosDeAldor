import './desenho.js'; // ordem de carga
import { esc, fmt } from '../core/util.js';
import { ACCT, ADMF } from '../servicos/conta.js';
import { openRestore, api } from '../servicos/nuvem.js';
import { CLASSES } from '../dados/classes/base.js';
import { MONSTERS } from '../dados/monstros.js';
import { MATS, RARITIES } from '../dados/itens.js';
import { DUNGEONS } from '../dados/dungeons/dungeons.js';
import { P, MAP } from '../core/estado.js';
import { getCity, cityIds, cityOverrides, CITIES } from '../jogo/mundo/cidades.js';
import { findFree } from '../jogo/combate/monstros.js';
import { COSM, cosItem } from '../jogo/heroi/cosmeticos.js';
import { gameHour } from '../jogo/mundo/clima.js';
import { admMsg } from './base.js';
import { openAdm } from './painel.js';
import { evText, SOC, openDm } from '../rede/social.js';
import { mudaMundo, mandaAtualizar } from '../interface/hud/barra-zoom-atualizacao.js';
import { estMundo, EST_NOME } from '../motor/desenho/estacoes.js';
import { poeFan, admIr, ondeTxt } from './poderes.js';
/* =====================================================================
   PAINEL ADM ONLINE — visão do servidor, jogadores conectados, eventos,
   chefe da cidade, códigos de presente, denúncias, suspeitos e histórico.
   Tudo passa pelo servidor, que confere se a conta é ADM.
   ===================================================================== */
const ADL = {
  tabs: [
    ['Servidor', 'crown'],
    ['Números', 'treasure-map'],
    ['Eventos', 'falling-star'],
    ['Códigos', 'present'],
    ['Denúncias', 'shouting'],
  ],
  q: '',
  n: 0,
};
const admPost = (k, body, ok) =>
  api('admin/' + k, { method: 'POST', body })
    .then(r => {
      if (ok) admMsg(typeof ok === 'function' ? ok(r) : ok);
      return r;
    })
    .catch(e => {
      admMsg(e.message, 'r');
      return null;
    });
const ago = t => {
  const s = Math.max(0, (Date.now() - t) / 1000);
  return s < 90
    ? 'agora'
    : s < 5400
      ? `há ${Math.round(s / 60)} min`
      : s < 129600
        ? `há ${Math.round(s / 3600)} h`
        : `há ${Math.round(s / 86400)} dias`;
};
const whereIs = m =>
  !m
    ? 'carregando ou numa dungeon'
    : m.startsWith('c:')
      ? ((CITIES[m.slice(2).split(':')[0]] || cityOverrides()[m.slice(2)] || {}).nome || m.slice(2)) +
        (m.includes(':castelo') ? ' (castelo)' : m.includes(':porao') ? ' (masmorra)' : '')
      : m.startsWith('d:') || m.startsWith('g:')
        ? 'numa dungeon'
        : m.startsWith('i:')
          ? 'dentro de uma casa'
          : 'na arena';
const sect = (t, h, d = '') =>
  `<section class="adsec"><h4>${t}</h4>${d ? `<p class="mut">${d}</p>` : ''}${h}</section>`;
const bossList = () => {
  const s = new Set(DUNGEONS.map(d => d.chefe).filter(Boolean));
  for (const d of DUNGEONS) for (const a of d.andares || []) if (a.chefe) s.add(a.chefe);
  return [...s].filter(k => MONSTERS[k]);
};
/* ---------- números: o que precisa melhorar ---------- */
const FAIXAS = [
  [1, 1],
  [2, 5],
  [6, 10],
  [11, 20],
  [21, 35],
  [36, 50],
  [51, 80],
  [81, 120],
  [121, 200],
  [201, 500],
  [501, 99999],
];
function admNumeros(d) {
  const h = d.dias[13],
    on = d.dias[12],
    fx = FAIXAS.map(([a, b]) => {
      const L = d.niveis.filter(q => q.lvl >= a && q.lvl <= b),
        s = p => L.filter(q => q.parou === p).reduce((t, q) => t + q.n, 0);
      return { n: a === b ? `${a}` : b > 9999 ? `${a}+` : `${a} a ${b}`, ativos: s(0), parou: s(1) };
    }),
    tp = fx.reduce((t, q) => t + q.parou, 0),
    pior = fx.slice().sort((a, b) => b.parou - a.parou)[0],
    mx = Math.max(1, ...fx.map(q => q.ativos + q.parou)),
    md = Math.max(1, ...d.dias.map(q => q.v));
  const nome = c => (CLASSES[c] || {}).nome || c,
    tot = c => {
      const L = d.placar.filter(q => q.cls === c),
        v = L.reduce((t, q) => t + q.v, 0),
        n = v + L.reduce((t, q) => t + q.d, 0);
      return { v, n };
    },
    pvp = Object.keys(CLASSES).map(c => {
      const L = d.placar.filter(q => q.cls === c && q.tipo !== 'raide'),
        v = L.reduce((t, q) => t + q.v, 0),
        n = v + L.reduce((t, q) => t + q.d, 0);
      return { c, v, n, p: n ? v / n : 0 };
    }),
    jog = d.classes.reduce((t, q) => t + q.n, 0) || 1,
    bons = pvp.filter(q => q.n >= 10).sort((a, b) => b.p - a.p),
    rv = d.placar.filter(q => q.tipo === 'raide');
  const dicas = [];
  if (tp >= 5 && pior.parou / tp > 0.25)
    dicas.push(
      `<b>${Math.round((100 * pior.parou) / tp)}% de quem parou está no nível ${pior.n}.</b> Vale deixar essa parte mais fácil ou dar um prêmio logo depois dela.`,
    );
  if (d.volta.novos >= 5)
    dicas.push(
      `<b>${Math.round((100 * d.volta.volta) / d.volta.novos)}% dos jogadores novos voltaram no dia seguinte</b> (${d.volta.volta} de ${d.volta.novos}).${d.volta.volta / d.volta.novos < 0.3 ? ' É pouco: melhore os primeiros minutos.' : ''}`,
    );
  if (bons.length && bons[0].p > 0.58)
    dicas.push(
      `<b>${nome(bons[0].c)} vence ${Math.round(100 * bons[0].p)}% das lutas</b> contra jogadores. Talvez esteja forte demais.`,
    );
  const fr = bons[bons.length - 1];
  if (bons.length > 1 && fr.p < 0.42)
    dicas.push(`<b>${nome(fr.c)} vence só ${Math.round(100 * fr.p)}%.</b> Pode precisar de um reforço.`);
  if (!dicas.length) dicas.push('Ainda há poucos jogadores para tirar conclusões. Volte quando houver mais movimento.');
  return `<div class="adst">${[
    ['entraram hoje', h.v],
    ['entraram ontem', on.v],
    ['contas novas hoje', h.n],
    ['pico de hoje', h.p],
    ['pararam há 3 dias ou mais', tp],
  ]
    .map(([n, v]) => `<div><b>${fmt(v)}</b><span>${n}</span></div>`)
    .join('')}</div>
    ${sect('O que os números dizem', `<ul class="numd">${dicas.map(t => `<li>${t}</li>`).join('')}</ul>`)}
    ${sect(
      'Jogadores por dia',
      `<div class="numg" role="img" aria-label="Jogadores por dia nas últimas duas semanas">${d.dias
        .map(q => {
          const D = new Date(q.dia);
          return `<div title="${D.toLocaleDateString('pt-BR')}: ${q.v} ${q.v === 1 ? 'jogador' : 'jogadores'}, ${q.n} ${q.n === 1 ? 'conta nova' : 'contas novas'}, pico de ${q.p}"><b>${q.v || ''}</b><i style="height:${Math.round((84 * q.v) / md)}px"><u style="height:${q.v ? Math.min(100, Math.round((100 * q.n) / q.v)) : 0}%"></u></i><small>${String(D.getUTCDate()).padStart(2, '0')}</small></div>`;
        })
        .join(
          '',
        )}</div><p class="numl"><span class="a"></span>jogadores <span class="b"></span>dos quais, contas novas</p>`,
      'A contagem por dia começa a partir desta versão.',
    )}
    ${sect('Em que nível param de jogar', fx.map(q => `<div class="numr"><span>nível ${q.n}</span><div><i class="a" style="width:${(100 * q.ativos) / mx}%"></i><i class="p" style="width:${(100 * q.parou) / mx}%"></i></div><b>${q.parou ? `${q.parou} pararam` : ''}</b></div>`).join('') + '<p class="numl"><span class="a"></span>ainda jogam <span class="p"></span>não entram há 3 dias ou mais</p>', 'Conta o personagem mais forte de cada jogador.')}
    ${sect(
      'Classes',
      `<div class="sl-tb"><table><tr><th>Classe</th><th>Personagens</th><th>Lutas</th><th>Vitórias</th></tr>${pvp
        .sort((a, b) => b.p - a.p || b.n - a.n)
        .map(q => {
          const k = d.classes.find(z => z.cls === q.c) || { n: 0 };
          return `<tr><td>${nome(q.c)}</td><td>${k.n} (${Math.round((100 * k.n) / jog)}%)</td><td>${q.n}</td><td>${q.n ? Math.round(100 * q.p) + '%' : 'sem lutas'}</td></tr>`;
        })
        .join('')}</table></div>`,
      `Arena e batalha 5×5 oficiais. Raides: ${rv.reduce((t, q) => t + q.v, 0)} participações com vitória e ${rv.reduce((t, q) => t + q.d, 0)} com derrota.`,
    )}`;
}
async function admLive(tab, b) {
  const box = b.querySelector('#adL');
  if (!box) return;
  const my = ++ADL.n,
    put = (h, f) => {
      if (my !== ADL.n || !box.isConnected) return;
      box.innerHTML = h;
      f && f(box);
      box.querySelectorAll('input,textarea').forEach(i => i.addEventListener('keydown', e => e.stopPropagation()));
    };
  if (!(ACCT && ACCT.online))
    return put(
      '<p class="mut">Esta aba mostra o servidor de verdade. Entre no jogo pelo site publicado, com a sua conta de ADM.</p>',
    );
  const get = k => api('admin/' + k),
    again = () => admLive(tab, b),
    on = (el, s, f) => el.querySelectorAll(s).forEach(x => (x.onclick = () => f(x)));
  const sure = (x, f) => {
    if (x.dataset.ok) return f();
    x.dataset.ok = 1;
    x.dataset.t = x.textContent;
    x.textContent = 'Clique de novo para confirmar';
    setTimeout(() => {
      if (x.isConnected) {
        delete x.dataset.ok;
        x.textContent = x.dataset.t;
      }
    }, 3500);
  };
  try {
    if (tab === 'Servidor') {
      const s = await get('stats');
      put(
        `<div class="adst">${[
          ['online agora', s.online.length],
          ['jogaram em 24 h', s.day],
          ['contas', s.users],
          ['personagens', s.chars],
          ['maior nível', s.top || 1],
          ['denúncias abertas', s.reports, 'Denúncias'],
          ['suspeitas abertas', s.flags, 'Denúncias'],
        ]
          .map(
            ([n, v, t]) =>
              `<${t ? `button data-go="${t}"` : 'div'} class="${t && v ? 'hot' : ''}"><b>${fmt(v || 0)}</b><span>${n}</span></${t ? 'button' : 'div'}>`,
          )
          .join('')}</div>
        ${sect(
          'Rede (pacotes)',
          s.net
            ? `<div class="adst">${[
                ['mensagens que chegaram', s.net.antes.chegam],
                ['mensagens que saíram', s.net.antes.saem],
                ['passos recebidos', s.net.antes.passos],
                ['pacotes de passos', s.net.antes.pacotes],
                ['envios poupados', s.net.antes.poupadas],
              ]
                .map(([n, v]) => `<div><b>${fmt(v || 0)}</b><span>${n}</span></div>`)
                .join('')}</div>`
            : '<p class="mut">Sem números ainda.</p>',
          'Números do último minuto inteiro. Os passos de cada mapa saem juntos, 5 vezes por segundo.',
        )}
        ${sect(
          'Erros que o jogo pegou',
          (s.errs || []).length
            ? (() => {
                const linha = q =>
                    `<div class="row"><div style="min-width:0;overflow-wrap:anywhere;white-space:normal"><b>${esc(q.n)}</b>${q.q > 1 ? ` <span class="tag">${fmt(q.q)} vezes</span>` : ''} <small class="mut">${new Date(q.t).toLocaleString('pt-BR')}${q.v ? ` · v${esc(q.v)}` : ''} · ${esc(q.o || '')}${q.q > 1 ? ` · primeira vez ${new Date(q.t0).toLocaleString('pt-BR')}` : ''}</small><br><small>${esc(q.e)}</small></div><button class="sbtn" data-errx="${esc(q.k)}" aria-label="Apagar este erro">Apagar</button></div>`,
                  novos = s.errs.filter(q => q.n === 'Servidor' || String(q.v) === String(__VERSAO__)),
                  velhos = s.errs.filter(q => !novos.includes(q));
                return `<div style="max-height:260px;overflow:hidden auto">${novos.length ? novos.map(linha).join('') : `<p class="mut">Nenhum erro na v${esc(__VERSAO__)}.</p>`}${velhos.length ? `<details><summary class="mut" style="cursor:pointer;padding:8px 0">De versões anteriores (${velhos.length})</summary>${velhos.map(linha).join('')}</details>` : ''}</div><div class="acts"><button class="gbtn red" id="adErrs">Apagar todos</button></div>`;
              })()
            : '<p class="mut">Nenhum erro guardado.</p>',
          'Erros do jogo dos jogadores e do servidor. O mesmo erro não repete linha, só soma na conta. Ficam os 80 mais novos, guardados no servidor. Apagou, não volta.',
        )}
        ${sect('Aviso para todos', `<div class="acts"><input id="adSay" maxlength="200" placeholder="Ex.: chefe na Vila Aurora em 5 minutos!" style="flex:1"><button class="gbtn" id="adSayG">Enviar</button></div>`)}
        ${sect(
          'Atualização e hora do servidor',
          `<div class="acts"><button class="gbtn" id="adAtu">Atualizar o jogo de todos</button><span class="mut">Cada jogador salva, sai e volta sozinho para o mesmo lugar.</span></div><div class="acts"><label>Hora <input id="adH" type="number" min="0" max="23" value="${Math.floor(gameHour())}" style="width:80px"></label><button class="sbtn" id="adHg">Mudar a hora</button>${[
            ['clear', 'Limpo'],
            ['rain', 'Chuva'],
            ['snow', 'Neve'],
            ['', 'Automático'],
          ]
            .map(([k, n]) => `<button class="sbtn" data-cl="${k}">${n}</button>`)
            .join('')}</div>`,
          'Vale para o servidor inteiro, na mesma hora para todos.',
        )}
        ${sect('Cópia de segurança', '<div class="acts"><button class="sbtn" id="adCop">Baixar cópia de todos os jogadores</button></div>', 'Personagens, mundo e guildas num arquivo, para você guardar no seu computador. Não tem senha nem e-mail.')}
        ${sect(
          'Estação do ano',
          `<div class="acts">${[
            ['primavera', 'Primavera'],
            ['verao', 'Verão'],
            ['outono', 'Outono'],
            ['inverno', 'Inverno'],
            ['', 'Automática'],
          ]
            .map(([k, n]) => `<button class="sbtn" data-es="${k}">${n}</button>`)
            .join('')}</div>`,
          `Agora: ${EST_NOME[estMundo()]}. No automático troca a cada 3 dias, em todas as cidades.`,
        )}
        ${sect('Jogadores online', `<div class="acts"><button class="${ADMF.fan ? 'gbtn' : 'sbtn'}" id="adFan">${ADMF.fan ? 'Você está invisível: voltar a aparecer' : 'Ficar invisível para todos'}</button></div>` + (s.online.length ? s.online.map(p => `<div class="row"><div><b>${esc(p.name || p.login)}</b> <span class="tag">${(CLASSES[p.cls] || {}).nome || '?'}</span><small>nível ${fmt(p.lvl || 1)} · conta ${esc(p.login)} · ${esc(ondeTxt(p))}</small></div><div class="acts" style="margin:0">${p.login === ACCT.user ? '<span class="mut">você</span>' : `<button class="sbtn" data-ir="${p.uid}">Ir até</button><button class="sbtn" data-dmm="${p.uid}" data-n="${esc(p.name)}">Mensagem</button><button class="sbtn" data-bk="${p.uid}" data-n="${esc(p.name)}">Cópias</button><button class="sbtn" data-atu="${esc(p.name || p.login)}" title="Salva, sai e volta sozinho com a versão nova">Atualizar jogo</button><button class="sbtn" data-mut="${esc(p.login)}" data-on="${p.mudo ? 1 : 0}">${p.mudo ? 'Deixar falar' : 'Silenciar 1 h'}</button><button class="sbtn" data-kick="${esc(p.login)}">Expulsar</button><button class="gbtn red" data-ban="${esc(p.login)}">Banir</button>`}</div></div>`).join('') : '<p class="mut">Ninguém conectado.</p>'))}`,
        el => {
          on(el, '[data-go]', x => openAdm(x.dataset.go));
          const say = () => {
            const t = el.querySelector('#adSay').value.trim();
            if (t)
              admPost(
                'say',
                { text: t },
                r => `Aviso enviado para ${r.n} ${r.n === 1 ? 'jogador' : 'jogadores'}.`,
              ).then(again);
          };
          el.querySelector('#adSayG').onclick = say;
          on(el, '#adErrs', x => sure(x, () => admPost('errs', {}, r => `${r.n} erro(s) apagado(s).`).then(again)));
          on(el, '[data-errx]', x => admPost('errs', { k: x.dataset.errx }, 'Erro apagado.').then(again));
          on(el, '[data-ir]', x => admIr(+x.dataset.ir));
          on(el, '#adCop', async x => {
            x.disabled = true;
            try {
              const o = { data: new Date().toISOString(), chars: [] };
              let de = 0;
              do {
                const r = await get('copia?de=' + de);
                if (!de)
                  Object.assign(o, {
                    metas: r.metas,
                    mundo: r.mundo,
                    guildas: r.guildas,
                    membros: r.membros,
                    amigos: r.amigos,
                  });
                o.chars.push(...r.L);
                de = r.prox;
                x.textContent = `Baixando… ${o.chars.length}`;
              } while (de);
              const a = document.createElement('a');
              a.href = URL.createObjectURL(new Blob([JSON.stringify(o)], { type: 'application/json' }));
              a.download = `aldor-copia-${o.data.slice(0, 10)}.json`;
              a.click();
              setTimeout(() => URL.revokeObjectURL(a.href), 5000);
              x.textContent = `Pronto: ${o.chars.length} personagens`;
            } catch (e) {
              x.disabled = false;
              admMsg(e.message, 'r');
            }
          });
          on(el, '#adFan', () => {
            poeFan();
            again();
          });
          on(el, '[data-es]', x => mudaMundo({ estacao: x.dataset.es }));
          on(el, '[data-dmm]', x => openDm({ id: +x.dataset.dmm, name: x.dataset.n }));
          on(el, '[data-bk]', x => openRestore(+x.dataset.bk, x.dataset.n));
          on(el, '[data-atu]', x => mandaAtualizar(x.dataset.atu));
          on(el, '#adAtu', x => sure(x, () => mandaAtualizar('todos')));
          on(el, '#adHg', () => mudaMundo({ hora: Math.max(0, Math.min(23, +el.querySelector('#adH').value || 0)) }));
          on(el, '[data-cl]', x => mudaMundo({ clima: x.dataset.cl }));
          on(el, '[data-mut]', x =>
            admPost(
              'mod',
              { act: +x.dataset.on ? 'unmute' : 'mute', name: x.dataset.mut },
              +x.dataset.on ? 'Ele já pode falar.' : 'Silenciado por 1 hora.',
            ).then(again),
          );
          on(el, '[data-kick]', x =>
            sure(x, () => admPost('mod', { act: 'kick', name: x.dataset.kick }, 'Jogador expulso.').then(again)),
          );
          on(el, '[data-ban]', x =>
            sure(x, () =>
              admPost('mod', { act: 'ban', name: x.dataset.ban, why: 'decisão do ADM' }, 'Conta banida.').then(again),
            ),
          );
        },
      );
    }
    if (tab === 'Números') {
      const d = await get('numeros');
      put(admNumeros(d));
    }
    if (tab === 'Eventos') {
      const [s, iv] = await Promise.all([get('stats'), get('invasao')]),
        e = SOC.ev && SOC.ev.until > Date.now() ? SOC.ev : null,
        sel = (id, v) =>
          `<select id="${id}">${[1, 1.5, 2, 3, 5].map(x => `<option value="${x}" ${x === v ? 'selected' : ''}>${x === 1 ? 'normal' : '×' + String(x).replace('.', ',')}</option>`).join('')}</select>`,
        B = s.boss;
      put(
        `${sect(
          'Bônus para todos',
          `<div class="qkev">${[
            ['2 h de XP em dobro', 2, 1, 1, 120],
            ['2 h de itens em dobro', 1, 2, 1, 120],
            ['Fim de semana: tudo em dobro', 2, 2, 2, 2880],
          ]
            .map(([n, x, d, g, m]) => `<button class="sbtn" data-ev="${x}:${d}:${g}:${m}">${n}</button>`)
            .join(
              '',
            )}</div><div class="af1 af3"><label>Experiência${sel('evX', e ? e.xp : 2)}</label><label>Itens${sel('evD', e ? e.drop : 1)}</label><label>Ouro${sel('evG', e ? e.gold : 1)}</label><label>Duração<select id="evM">${[
            [30, '30 minutos'],
            [60, '1 hora'],
            [120, '2 horas'],
            [360, '6 horas'],
            [1440, '1 dia'],
            [2880, '2 dias'],
            [10080, '7 dias'],
          ]
            .map(([v, n]) => `<option value="${v}" ${v === 120 ? 'selected' : ''}>${n}</option>`)
            .join(
              '',
            )}</select></label></div><div class="acts"><button class="gbtn" id="evOn">Começar agora</button>${e ? '<button class="sbtn" id="evOff">Desligar evento</button>' : ''}</div>`,
          e
            ? `<b class="up">Ligado:</b> ${evText()}, termina ${new Date(e.until).toLocaleString('pt-BR')}.`
            : 'Nenhum bônus ligado.',
        )}
        ${sect('Evento de Natal', `<div class="acts"><button class="${window.NATAL ? 'sbtn' : 'gbtn'}" id="ntB">${window.NATAL ? 'Desligar o Natal' : 'Ligar o Natal'}</button></div>`, window.NATAL ? '<b class="up">Ligado para todos.</b>' : 'Desligado. Com ele ligado aparecem o Noel, a Oficina Gelada e mais neve.')}
        ${sect('Invasão da cidade', `<div class="acts"><input id="ivHs" value="${esc(iv.horas.join(', '))}" placeholder="12:00, 18:00, 21:00" style="flex:1" aria-label="Horários da invasão"><button class="gbtn" id="ivSv">Salvar horários</button><button class="sbtn" id="ivJa" ${iv.on ? 'disabled' : ''}>${iv.on ? 'Acontecendo agora' : 'Começar agora'}</button></div>`, `Todo dia, no horário de Brasília. ${iv.prox ? 'A próxima é ' + new Date(iv.prox).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) + '.' : 'Está desligada.'} Deixe vazio para desligar.`)}
        ${sect(
          'Soltar um chefe na cidade',
          B
            ? `<div class="row"><div><b>${esc(B.name)}</b><small>${esc((getCity(B.city) || {}).nome || B.city)} · ${Math.ceil((100 * B.hp) / B.mhp)}% de vida · vai embora ${new Date(B.end).toLocaleTimeString('pt-BR').slice(0, 5)}</small></div><button class="gbtn red" id="wbOff">Retirar</button></div>`
            : `<div class="af1 af3"><label>Monstro<select id="wbK">${bossList()
                .map(k => `<option value="${k}">${esc(MONSTERS[k].n)}</option>`)
                .join(
                  '',
                )}</select></label><label>Nome<input id="wbN" maxlength="40" placeholder="o nome do monstro"></label><label>Cidade<select id="wbC">${cityIds()
                .map(
                  c =>
                    `<option value="${c}" ${MAP && MAP.id === c ? 'selected' : ''}>${esc((getCity(c) || {}).nome || c)}</option>`,
                )
                .join(
                  '',
                )}</select></label><label>Força<select id="wbH"><option value="400">1 a 3 jogadores</option><option value="1500" selected>4 a 10 jogadores</option><option value="5000">10 a 30 jogadores</option><option value="15000">servidor cheio</option></select></label><label>Fica por<select id="wbM">${[10, 20, 30, 60].map(m => `<option value="${m}" ${m === 20 ? 'selected' : ''}>${m} minutos</option>`).join('')}</select></label></div><div class="acts"><button class="gbtn" id="wbOn">Soltar chefe</button></div>`,
          'Todos na cidade lutam contra o mesmo chefe. Quem bate ganha prêmio, e os três que mais batem ganham item lendário. Se você estiver nessa cidade, ele aparece do seu lado.',
        )}`,
        el => {
          const ev = (xp, drop, gold, min) =>
              admPost('event', { xp, drop, gold, min }, min ? 'Evento ligado para todos!' : 'Evento desligado.').then(
                () => setTimeout(again, 300),
              ),
            v = q => +el.querySelector(q).value;
          on(el, '[data-ev]', x => ev(...x.dataset.ev.split(':').map(Number)));
          el.querySelector('#evOn').onclick = () => ev(v('#evX'), v('#evD'), v('#evG'), v('#evM'));
          const of = el.querySelector('#evOff');
          if (of) of.onclick = () => ev(1, 1, 1, 0);
          el.querySelector('#ntB').onclick = () =>
            admPost(
              'natal',
              { on: window.NATAL ? 0 : 1 },
              window.NATAL ? 'Natal desligado para todos.' : 'Natal ligado para todos.',
            ).then(() => setTimeout(again, 500));
          el.querySelector('#ivSv').onclick = () =>
            admPost('invasao', { horas: el.querySelector('#ivHs').value }, r =>
              r.horas.length ? 'Horários salvos: ' + r.horas.join(', ') : 'Invasão desligada.',
            ).then(again);
          el.querySelector('#ivJa').onclick = () => admPost('invasao', { act: 'ja' }, 'A invasão começou!').then(again);
          const wo = el.querySelector('#wbOff');
          if (wo) wo.onclick = () => admPost('boss', { act: 'del' }, 'Chefe retirado.').then(again);
          const wn = el.querySelector('#wbOn');
          if (wn)
            wn.onclick = () => {
              const k = el.querySelector('#wbK').value,
                c = el.querySelector('#wbC').value,
                d = getCity(c),
                here = MAP && MAP.kind === 'city' && !MAP.inside && MAP.id === c,
                st = here
                  ? findFree(P.x + 2, P.y) || [P.x, P.y]
                  : [(d.inicio || [10, 10])[0] + 3, (d.inicio || [10, 10])[1] + 3];
              admPost(
                'boss',
                {
                  key: k,
                  name: el.querySelector('#wbN').value.trim() || MONSTERS[k].n,
                  city: c,
                  x: st[0],
                  y: st[1],
                  hp: v('#wbH'),
                  min: v('#wbM'),
                },
                'Chefe solto!',
              ).then(again);
            };
        },
      );
    }
    if (tab === 'Códigos') {
      const L = await get('codes'),
        txt = r =>
          [
            r.gold && fmt(r.gold) + ' ouro',
            r.fichas && fmt(r.fichas) + ' fichas',
            r.ph && r.ph + ' poções de vida',
            r.pm && r.pm + ' poções de mana',
            r.gemas && r.gemas + ' gemas',
            r.item != null && 'item ' + RARITIES[r.item].n,
            r.cosm && (cosItem(r.cosm) || {}).n,
            r.mat && `${r.matN} ${(MATS[r.mat] || {}).n || r.mat}`,
          ]
            .filter(Boolean)
            .join(' · ');
      put(
        `${sect(
          'Criar código',
          `<div class="af1 af3"><label>Código<input id="cdC" maxlength="24" placeholder="ALDOR2026" style="text-transform:uppercase"></label><label>Limite de jogadores<input id="cdM" type="number" min="0" value="0" title="0 = sem limite"></label><label>Vale por (dias)<input id="cdD" type="number" min="0" value="30" title="0 = para sempre"></label>
        <label>Ouro<input id="cdG" type="number" min="0" value="5000"></label><label>Fichas<input id="cdF" type="number" min="0" value="100"></label><label>Poções de vida<input id="cdH" type="number" min="0" value="10"></label><label>Poções de mana<input id="cdP" type="number" min="0" value="10"></label><label>Gemas<input id="cdE" type="number" min="0" value="0"></label>
        <label>Item<select id="cdI"><option value="">nenhum</option>${RARITIES.map((r, i) => `<option value="${i}">${r.n}</option>`).join('')}</select></label><label>Cosmético<select id="cdS"><option value="">nenhum</option>${COSM.map(c => `<option value="${c.id}">${esc(c.n)}</option>`).join('')}</select></label><label>Material<select id="cdT"><option value="">nenhum</option>${Object.entries(
          MATS,
        )
          .map(([k, m]) => `<option value="${k}">${esc(m.n)}</option>`)
          .join('')}</select></label><label>Quantidade<input id="cdQ" type="number" min="1" value="10"></label></div>
        <label class="af1">Recado para quem resgatar<input id="cdX" maxlength="120" placeholder="Obrigado por jogar!"></label><div class="acts"><button class="gbtn" id="cdGo">Criar código</button></div>`,
          'Cada conta usa cada código uma vez. Coloque 0 no limite ou nos dias para não limitar.',
        )}
        ${sect('Códigos criados', L.map(c => `<div class="row"><div><b>${esc(c.code)}</b><small>${esc(txt(c.reward))}</small><small>usado ${c.uses}${c.max ? ' de ' + c.max : ''} vez(es) · ${c.expires ? (c.expires < Date.now() ? 'vencido' : 'até ' + new Date(c.expires).toLocaleDateString('pt-BR')) : 'sem prazo'}</small></div><button class="sbtn" data-cdel="${esc(c.code)}">Apagar</button></div>`).join('') || '<p class="mut">Nenhum código ainda.</p>')}`,
        el => {
          const v = q => el.querySelector(q).value;
          el.querySelector('#cdGo').onclick = () =>
            admPost(
              'codes',
              {
                code: v('#cdC'),
                max: +v('#cdM'),
                dias: +v('#cdD'),
                reward: {
                  gold: +v('#cdG'),
                  fichas: +v('#cdF'),
                  ph: +v('#cdH'),
                  pm: +v('#cdP'),
                  gemas: +v('#cdE'),
                  item: v('#cdI'),
                  cosm: v('#cdS') || undefined,
                  mat: v('#cdT') || undefined,
                  matN: +v('#cdQ'),
                  msg: v('#cdX'),
                },
              },
              'Código criado!',
            ).then(r => r && again());
          on(el, '[data-cdel]', x =>
            sure(x, () => admPost('codes', { act: 'del', code: x.dataset.cdel }, 'Código apagado.').then(again)),
          );
        },
      );
    }
    if (tab === 'Denúncias') {
      const [R, F, V] = await Promise.all([get('reports'), get('flags'), get('vigia').catch(() => [])]),
        G = {};
      for (const f of F) (G[f.user_id] = G[f.user_id] || { ...f, L: [] }).L.push(f);
      put(
        `${sect('Denúncias', R.map(r => `<div class="rpt${r.done ? ' done' : ''}"><div class="row"><div><b>${esc(r.target_name)}</b> <small>conta ${esc(r.tlogin || '?')} · denunciado por ${esc(r.by_name)} ${ago(r.ts)}</small><p>${esc(r.why)}</p></div>${r.done ? '<span class="mut">resolvida</span>' : `<div class="acts" style="margin:0"><button class="sbtn" data-rd="${r.id}">Resolvida</button><button class="sbtn" data-kick="${esc(r.tlogin || '')}">Expulsar</button><button class="gbtn red" data-ban="${esc(r.tlogin || '')}">Banir</button></div>`}</div><details><summary>Últimas mensagens dele (${r.msgs.length})</summary>${r.msgs.map(m => `<p class="lgl"><small>${new Date(m.ts || 0).toLocaleTimeString('pt-BR').slice(0, 5)} [${esc(m.ch)}]</small> ${esc(m.text)}</p>`).join('') || '<p class="mut">Ele não escreveu nada.</p>'}</details></div>`).join('') || '<p class="mut">Nenhuma denúncia.</p>')}
        ${sect(
          'Anti-cheat',
          V.map(
            g =>
              `<div class="row"><div><b>${esc(g.name || g.login)}</b> <small>conta ${esc(g.login)} · ${g.pts} pontos</small> <span class="tag">${g.nivel === 2 ? 'restrita: fora dos ranks' : g.nivel === 1 ? 'em observação' : 'poucos indícios'}</span>${g.L.map(q => `<small>${q.forte ? '<b>Prova forte:</b> ' : ''}${esc(q.k)} · ${q.n} vez${q.n === 1 ? '' : 'es'} · ${ago(q.t)}<br>${esc(q.x || '')}</small>`).join('')}</div><div class="acts" style="margin:0"><button class="sbtn" data-fd="${g.user_id}">Está tudo bem</button><button class="sbtn" data-bk="${g.user_id}" data-n="${esc(g.login)}">Cópias</button><button class="gbtn red" data-ban="${esc(g.login)}">Banir</button></div></div>`,
          ).join('') || '<p class="mut">Nenhuma conta com provas.</p>',
          'Cada prova soma pontos, que somem com o tempo. Com 30 pontos a conta sai dos ranks sozinha e volta quando eles caem. Uma prova fraca repetida não basta. Banir é sempre decisão sua. "Está tudo bem" zera e não conta nada por 7 dias.',
        )}
        ${sect(
          'Suspeitas e mensagens barradas',
          Object.values(G)
            .map(
              g =>
                `<div class="row"><div><b>${esc(g.name || g.login)}</b> <small>conta ${esc(g.login)}</small>${g.L.slice(
                  0,
                  4,
                )
                  .map(f => `<small>${esc(f.what)} · ${ago(f.ts)}</small>`)
                  .join(
                    '',
                  )}</div><div class="acts" style="margin:0"><button class="sbtn" data-fd="${g.user_id}">Está tudo bem</button><button class="sbtn" data-bk="${g.user_id}" data-n="${esc(g.login)}">Cópias</button><button class="gbtn red" data-ban="${esc(g.login)}">Banir</button></div></div>`,
            )
            .join('') || '<p class="mut">Nada estranho encontrado.</p>',
          'O servidor confere cada salvamento: ouro, nível e itens que crescem rápido demais aparecem aqui. Pode ser engano, então olhe antes de banir.',
        )}`,
        el => {
          on(el, '[data-rd]', x => admPost('reports', { id: +x.dataset.rd }).then(again));
          on(el, '[data-fd]', x => admPost('flags', { uid: +x.dataset.fd }).then(again));
          on(el, '[data-bk]', x => openRestore(+x.dataset.bk, x.dataset.n));
          on(el, '[data-kick]', x =>
            sure(x, () => admPost('mod', { act: 'kick', name: x.dataset.kick }, 'Jogador expulso.').then(again)),
          );
          on(el, '[data-ban]', x =>
            sure(x, () =>
              admPost('mod', { act: 'ban', name: x.dataset.ban, why: 'denúncia confirmada' }, 'Conta banida.').then(
                again,
              ),
            ),
          );
        },
      );
    }
  } catch (e) {
    put(`<p class="lerr">${esc(e.message)}</p>`);
  }
}

export { admLive, ADL, admPost, whereIs };
