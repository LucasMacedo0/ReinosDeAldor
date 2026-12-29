import './missoes.js'; // ordem de carga
import { fmt, esc, isXmas, pl, pls } from '../../core/util.js';
import { calcStats } from '../../regras/atributos.js';
import { saveAcct, CH } from '../../servicos/conta.js';
import { STAT_NAMES } from '../../dados/classes/base.js';
import { RARITIES, PET_EVOLVE, PETS, petFeedCost } from '../../dados/itens.js';
import { PET } from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { ensureSprites, spr } from '../../motor/carregador.js';
import { sprPreview } from '../../motor/personagem/sprites.js';
import { FXP, glowTex } from '../../motor/efeitos/particulas.js';
import { spawnPet, petForm, petName, petStage } from '../../jogo/pets/aliados.js';
import {
  petItens,
  petVenda,
  PET_SL,
  petItI,
  petItN,
  petItV,
  petDano,
  petAtkPct,
  petSprite,
} from '../../jogo/pets/equipamento.js';
import { openWin, log, ic } from '../base.js';
import { CARO } from './mochila.js';
import { olHello } from '../../rede/online.js';
/* =====================================================================
   PETS — adotar (Kaia, Vila Aurora), alimentar e evoluções (Frida, Valdória)
   ===================================================================== */
function petThumb(p, o, forma) {
  const oo = o ? { ...o, forma: forma ?? o.forma } : null,
    S = oo ? petSprite(p, oo) : spr(p.spr);
  if (!S.img) return '';
  const F = sprPreview(S);
  if (!F) return '';
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d'),
    ev = oo ? petForm(p, oo) : 0;
  const bb = S.type === 'm3' ? 1.6 : Math.min(64 / F.sw, 64 / F.sh),
    s = S.type === 'm3' ? Math.min(2, (64 / F.sw) * 1.4) : bb;
  if (ev) {
    g.globalCompositeOperation = 'lighter';
    g.drawImage(glowTex(p.cores[ev - 1]), 0, 10, 64, 54);
    g.globalCompositeOperation = 'source-over';
  }
  g.imageSmoothingEnabled = false;
  g.drawImage(
    F.img,
    F.sx,
    F.sy,
    F.sw,
    F.sh,
    (64 - F.sw * s) / 2,
    64 - F.sh * s + (S.type === 'm3' ? 4 * s : 0),
    F.sw * s,
    F.sh * s,
  );
  return c.toDataURL();
}
async function openPets(shop) {
  await ensureSprites(PETS.map(p => p.spr));
  const rows = PETS.filter(p => !p.event || CH.pets.owned[p.id] || isXmas())
    .map(p => {
      const o = CH.pets.owned[p.id],
        act = CH.pets.active === p.id,
        cost = o ? petFeedCost(o.lvl) : p.price,
        ev = petStage(o),
        nxt = o ? PET_EVOLVE.find(l => l > o.lvl) : null;
      return `<div class="pet${act ? ' on' : ''}"><img src="${petThumb(p, o)}" alt=""><div><b>${esc(o ? petName(p, o) : p.n)}</b>${ev ? ` <span class="rew">★${ev}</span>` : ''}<small>${p.desc}</small><small>${o ? `Nível ${o.lvl} · +${petAtkPct(o).toFixed(1)}% de ataque · golpe de ${petDano(p, o).toFixed(1)}% do seu ataque${nxt ? ` · evolui no nível ${nxt}` : ' · forma máxima!'}` : p.event ? 'Derrote o Krampus no evento de Natal.' : `+${p.v}% ${STAT_NAMES[p.stat]}`}</small></div><div class="pa">${o ? `<button class="gbtn" data-feed="${p.id}" ${CH.gold >= cost ? '' : 'disabled'}>Alimentar · ${fmt(cost)}</button><button class="sbtn" data-feed="${p.id}" data-n="10" ${CH.gold >= cost ? '' : 'disabled'} title="Dá comida até 10 vezes, enquanto o ouro der">×10</button><button class="sbtn" data-act="${p.id}">${act ? 'Guardar' : 'Levar junto'}</button>` : p.event ? '' : `<button class="gbtn" data-buy="${p.id}" ${shop && CH.gold >= cost ? '' : 'disabled'}>${shop ? 'Adotar · ' + fmt(cost) : 'Fale com a Kaia'}</button>`}</div></div>`;
    })
    .join('');
  openWin(
    'Pets',
    `<p class="mut">Pets seguem você, lutam junto e dão bônus passivos. Nos níveis ${PET_EVOLVE.join(', ')} eles evoluem: mudam de cor, crescem, ganham aura e um nome novo. A Domadora Frida, em Valdória, deixa você escolher a forma.</p>${rows}`,
    {
      after: b => {
        b.querySelectorAll('[data-buy]').forEach(
          x =>
            (x.onclick = () => {
              const p = PETS.find(q => q.id === x.dataset.buy);
              if (CH.gold < p.price || CH.pets.owned[p.id]) return openPets(shop);
              CH.gold -= p.price;
              CH.pets.owned[p.id] = { lvl: 1 };
              CH.pets.active = p.id;
              spawnPet();
              calcStats(CH);
              log(`${p.n} agora é seu companheiro!`, 'y');
              sfx('tadaa');
              openPets(shop);
            }),
        );
        b.querySelectorAll('[data-feed]').forEach(
          x =>
            (x.onclick = () => {
              const p = PETS.find(q => q.id === x.dataset.feed),
                o = CH.pets.owned[p.id];
              let deu = 0,
                evoluiu = false;
              for (let i = 0; i < (+x.dataset.n || 1); i++) {
                const c = petFeedCost(o.lvl);
                if (CH.gold < c || o.lvl >= 1000) break;
                CH.gold -= c;
                o.lvl++;
                deu++;
                if (PET_EVOLVE.includes(o.lvl)) {
                  o.forma = null;
                  evoluiu = true;
                }
              }
              if (!deu) return;
              sfx('eat');
              if (deu > 1) log(`${p.n} comeu ${pl(deu, 'vez', 'vezes')} e chegou ao nível ${o.lvl}.`, 'y');
              if (evoluiu) {
                log(`${p.n} evoluiu: agora é ${petName(p, o)}!`, 'p');
                sfx('tadaa');
                if (PET) FXP.levelUp(PET);
              }
              if (CH.pets.active === p.id) spawnPet();
              calcStats(CH);
              openPets(shop);
            }),
        );
        b.querySelectorAll('[data-act]').forEach(
          x =>
            (x.onclick = () => {
              CH.pets.active = CH.pets.active === x.dataset.act ? null : x.dataset.act;
              spawnPet();
              calcStats(CH);
              olHello();
              openPets(shop);
            }),
        );
      },
    },
  );
}
async function openEvolution(n) {
  await ensureSprites(PETS.map(p => p.spr));
  const own = PETS.filter(p => CH.pets.owned[p.id]);
  const rows = own
    .map(p => {
      const o = CH.pets.owned[p.id],
        st = petStage(o);
      return `<div class="evo"><b>${esc(petName(p, o))}</b> <span class="mut">nível ${o.lvl}</span><div class="evof">${[
        0, 1, 2, 3,
      ]
        .map(f => {
          const ok = f <= st,
            cur = petForm(p, o) === f;
          return `<button data-ef="${p.id}:${f}" ${ok ? '' : 'disabled'} aria-pressed="${cur}" title="${f ? esc(p.formas[f - 1]) : esc(p.n)}">${ok ? `<img src="${petThumb(p, { ...o, lvl: Math.max(o.lvl, f ? PET_EVOLVE[f - 1] : 1) }, f)}" alt="">` : '<i class="evx">?</i>'}${f ? '★' + f : 'Normal'}${ok ? '' : `<small>nível ${PET_EVOLVE[f - 1]}</small>`}</button>`;
        })
        .join('')}</div></div>`;
    })
    .join('');
  openWin(
    n.n,
    `<p class="say">“Cada pet guarda formas escondidas. Quando ele fica forte, eu desperto a próxima. Escolha qual forma ele vai mostrar!”</p>${rows || '<p class="mut">Você ainda não tem pets. Adote um com a Kaia, na Vila Aurora.</p>'}`,
    {
      wide: 1,
      after: b =>
        b.querySelectorAll('[data-ef]').forEach(
          x =>
            (x.onclick = () => {
              const [id, f] = x.dataset.ef.split(':');
              CH.pets.owned[id].forma = +f;
              if (CH.pets.active === id) {
                spawnPet();
                if (PET) FXP.levelUp(PET);
              }
              sfx('magic');
              openEvolution(n);
            }),
        ),
    },
  );
}
/* ---------- venda rápida das peças de pet (v110), igual à da mochila ---------- */
function openPetSell() {
  const Q = CH.set.pqs || (CH.set.pqs = { maxR: 1, s: '', pior: 1, guarda: 1 });
  const ativo = CH.pets.active && CH.pets.owned[CH.pets.active];
  const usa = (ativo && ativo.eq) || {};
  const serve = i => i.r <= Q.maxR && (!Q.s || i.s === Q.s);
  const pior = i => !usa[i.s] || petItV(i) <= petItV(usa[i.s]);
  const escolhe = () => petItens().filter(i => serve(i) && (!Q.pior || pior(i)) && (!Q.guarda || !i.ref));
  const L = escolhe();
  const fora = petItens().filter(i => serve(i) && !L.includes(i)).length;
  const total = L.reduce((a, i) => a + petVenda(i), 0);
  const peca = i =>
    `<span class="it pit" style="--rc:${RARITIES[i.r].c}" title="${petItN(i)}">${ic(petItI(i))}${i.ref ? `<span class="rf">+${i.ref}</span>` : ''}</span>`;
  const tipos = [['', 'Tudo'], ...Object.entries(PET_SL).map(([k, v]) => [k, v.n + 's'])];
  const chave = (k, n, d) =>
    `<div class="row"><div>${n}<small>${d}</small></div><button data-qt="${k}" aria-pressed="${!!Q[k]}">${Q[k] ? 'Sim' : 'Não'}</button></div>`;
  openWin(
    'Venda rápida do pet',
    `<p class="mut">Escolha as regras. O que o pet está usando nunca é vendido.</p>
    <div class="row"><div>Raridade até</div><div class="chips">${RARITIES.map((R, i) => `<button data-qr="${i}" aria-pressed="${Q.maxR === i}" style="color:${R.c}">${R.n}</button>`).join('')}</div></div>
    <div class="row"><div>Tipo de peça</div><div class="chips">${tipos.map(([k, n]) => `<button data-qs="${k}" aria-pressed="${Q.s === k}">${n}</button>`).join('')}</div></div>
    ${chave('pior', 'Só piores que as do pet em uso', 'peças iguais também entram')}
    ${chave('guarda', 'Guardar peças melhoradas', 'as que têm +1 ou mais')}
    <div class="qsprev">${
      L.length
        ? `<b>${L.length}</b> ${L.length > 1 ? 'peças' : 'peça'} · <b class="gold">${fmt(total)} ouro</b><div class="igrid">${L.slice(0, 60).map(peca).join('')}</div>`
        : '<span class="mut">Nenhuma peça com essas regras.</span>'
    }${fora ? `<p class="mut">${fora} ${fora > 1 ? 'ficaram' : 'ficou'} de fora por serem melhores ou melhoradas.</p>` : ''}</div>
    <div class="acts"><button class="gbtn" id="psGo" ${L.length ? '' : 'disabled'}>Vender ${L.length} ${L.length === 1 ? 'peça' : 'peças'}</button><button class="sbtn" id="psBack">Voltar</button></div>`,
    {
      ico: 'paw',
      after: b => {
        const troca = (atr, f) =>
          b.querySelectorAll(`[data-${atr}]`).forEach(x => {
            x.onclick = () => {
              f(x.dataset[atr]);
              openPetSell();
            };
          });
        troca('qr', v => (Q.maxR = +v));
        troca('qs', v => (Q.s = v));
        troca('qt', k => (Q[k] = Q[k] ? 0 : 1));
        const vende = () => {
          const S = new Set(escolhe());
          const ouro = [...S].reduce((a, i) => a + petVenda(i), 0);
          if (!S.size) return openPetSell();
          CH.pets.itens = petItens().filter(i => !S.has(i));
          CH.gold += ouro;
          sfx('coins');
          log(`${S.size} ${S.size > 1 ? 'peças' : 'peça'} de pet: +${fmt(ouro)} ouro.`, 'y');
          saveAcct();
          openPetSell();
        };
        b.querySelector('#psBack').onclick = () => openPets();
        b.querySelector('#psGo').onclick = () => {
          const caras = L.filter(i => i.r >= CARO).length;
          if (!caras) return vende();
          openWin(
            'Confirmar venda',
            `<p>Entre as <b>${L.length}</b> ${pls(L.length, 'peça', 'peças')}, <b>${caras}</b> ${caras > 1 ? 'são Épicas ou melhores' : 'é Épica ou melhor'}. Você recebe <b class="gold">${fmt(total)} ouro</b> e isso não tem volta.</p><div class="acts"><button class="gbtn red" id="psS">Vender</button><button class="sbtn" id="psN">Cancelar</button></div>`,
            {
              after: d => {
                d.querySelector('#psS').onclick = vende;
                d.querySelector('#psN').onclick = () => openPetSell();
              },
            },
          );
        };
      },
    },
  );
}

export { openPets, openEvolution, openPetSell, petThumb };
export function $set_openPets(v) {
  return (openPets = v);
}
