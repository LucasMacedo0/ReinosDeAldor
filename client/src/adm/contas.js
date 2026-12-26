import './editores/monstros.js'; // ordem de carga
import { esc, MAXLVL, clamp, fmt } from '../core/util.js';
import { calcStats } from '../regras/atributos.js';
import { ACCT, CH, SAVE_KEY, loadStore, saveAcct } from '../servicos/conta.js';
import { api, openRestore } from '../servicos/nuvem.js';
import { CLASSES } from '../dados/classes/base.js';
import { uiSkills } from '../interface/hud/hud.js';
import { admMsg } from './base.js';
import { openAdm } from './painel.js';
/* ---------- contas ---------- */
function accHtml() {
  const s = loadStore();
  if (ACCT) s.accounts[ACCT.user] = ACCT;
  return (
    `<p class="mut">Contas salvas neste navegador. Com um servidor, esta aba passa a listar todos os jogadores.</p>` +
    Object.values(s.accounts)
      .map(
        a => `<div class="acc"><div class="row"><div>${esc(a.user)} ${a.adm || a.admFlag ? '<span class="rew">· ADM</span>' : ''}<small>${a.chars.length} personagens</small></div><div class="acts" style="margin:0"><button class="sbtn" data-adm="${esc(a.user)}">${a.admFlag ? 'Remover ADM' : 'Tornar ADM'}</button>${a.user !== ACCT.user ? `<button class="gbtn red" data-delacc="${esc(a.user)}">Excluir conta</button>` : ''}</div></div>
  ${a.chars.map((c, i) => `<div class="row"><div>${esc(c.name)}<small>${CLASSES[c.cls].nome} · nível ${fmt(c.lvl)} · ${fmt(c.gold)} ouro</small></div><div class="acts" style="margin:0"><input data-cl="${esc(a.user)}:${i}" value="${c.lvl}" style="width:110px" aria-label="Nível"><button class="sbtn" data-setl="${esc(a.user)}:${i}">Definir nível</button>${!(CH && c.id === CH.id) ? `<button class="sbtn" data-delc="${esc(a.user)}:${i}">Excluir</button>` : ''}</div></div>`).join('')}</div>`,
      )
      .join('')
  );
}
function accBind(b) {
  const edit = (user, fn) => {
    if (ACCT && user === ACCT.user) {
      fn(ACCT);
      saveAcct();
    } else {
      const s = loadStore();
      fn(s.accounts[user]);
      localStorage.setItem(SAVE_KEY, JSON.stringify(s));
    }
    openAdm('Contas');
  };
  b.querySelectorAll('[data-adm]').forEach(x => (x.onclick = () => edit(x.dataset.adm, a => (a.admFlag = !a.admFlag))));
  b.querySelectorAll('[data-delacc]').forEach(
    x =>
      (x.onclick = () => {
        const s = loadStore();
        delete s.accounts[x.dataset.delacc];
        localStorage.setItem(SAVE_KEY, JSON.stringify(s));
        openAdm('Contas');
      }),
  );
  b.querySelectorAll('[data-setl]').forEach(
    x =>
      (x.onclick = () => {
        const [u, i] = x.dataset.setl.split(':'),
          v = +b.querySelector(`[data-cl="${x.dataset.setl}"]`).value;
        edit(u, a => {
          const c = a.chars[+i];
          c.lvl = clamp(Math.floor(v) || 1, 1, MAXLVL);
          c.xp = 0;
          if (CH && c.id === CH.id) {
            calcStats(CH);
            uiSkills();
          }
        });
      }),
  );
  b.querySelectorAll('[data-delc]').forEach(
    x =>
      (x.onclick = () => {
        const [u, i] = x.dataset.delc.split(':');
        edit(u, a => a.chars.splice(+i, 1));
      }),
  );
}

/* online: contas do servidor (lista, ADM e bloqueio) */
let ACC_ON = null;
const accHtmlLocal = accHtml,
  accBindLocal = accBind;
accHtml = function () {
  if (!(ACCT && ACCT.online)) return accHtmlLocal();
  if (!ACC_ON) {
    api('admin/users')
      .then(L => {
        ACC_ON = L;
        openAdm('Contas');
      })
      .catch(e => admMsg(e.message, 'r'));
    return '<p class="mut">Carregando contas do servidor…</p>';
  }
  const L = ACC_ON;
  ACC_ON = null;
  return (
    `<p class="mut">${L.length} conta(s) no servidor.</p>` +
    L.map(
      u =>
        `<div class="row"><div><b>${esc(u.login)}</b> ${u.adm ? '<span class="tag">ADM</span>' : ''}${u.banned ? '<span class="tag" style="color:#ff8f8f">bloqueada</span>' : ''}<small>${esc(u.email)} · criada em ${new Date(u.created).toLocaleDateString('pt-BR')}</small></div>${u.login === ACCT.user ? '<span class="mut">você</span>' : `<div class="acts" style="margin:0"><button class="sbtn" data-ubk="${u.id}" data-n="${esc(u.login)}">Cópias</button><button class="sbtn" data-uadm="${u.id}:${u.adm ? 0 : 1}">${u.adm ? 'Tirar ADM' : 'Dar ADM'}</button><button class="sbtn" data-uban="${u.id}:${u.banned ? 0 : 1}">${u.banned ? 'Desbloquear' : 'Bloquear'}</button></div>`}</div>`,
    ).join('')
  );
};
accBind = function (b) {
  if (!(ACCT && ACCT.online)) return accBindLocal(b);
  b.querySelectorAll('[data-ubk]').forEach(x => (x.onclick = () => openRestore(+x.dataset.ubk, x.dataset.n)));
  b.querySelectorAll('[data-uadm]').forEach(
    x =>
      (x.onclick = async () => {
        const [id, v] = x.dataset.uadm.split(':').map(Number);
        try {
          await api('admin/user', { method: 'POST', body: { id, adm: v } });
          openAdm('Contas');
        } catch (e) {
          admMsg(e.message, 'r');
        }
      }),
  );
  b.querySelectorAll('[data-uban]').forEach(
    x =>
      (x.onclick = async () => {
        const [id, v] = x.dataset.uban.split(':').map(Number);
        try {
          await api('admin/user', { method: 'POST', body: { id, banned: v } });
          openAdm('Contas');
        } catch (e) {
          admMsg(e.message, 'r');
        }
      }),
  );
};

export { accBind, accHtml };
