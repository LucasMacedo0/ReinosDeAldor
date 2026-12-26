/* Casa vista por uma visita: vem do save do dono, então só passa o que tem o formato certo. Um save mexido não pode travar a
   tela de quem visita. */
import { CLASSES, GEMS, PETS } from '../regras.js';
import { clip } from '../comum/texto.js';
import { num } from '../comum/numeros.js';
import { tem } from '../comum/tabela.js';

const obj = o => (o && typeof o === 'object' && !Array.isArray(o) ? o : {}),
  lista = (L, n) => (Array.isArray(L) ? L.slice(0, n) : []),
  int = (v, a, b) => Math.floor(num(v, a, b, a)),
  id = v => (typeof v === 'string' && /^[a-z_0-9]{1,40}$/i.test(v) ? v : '');

const BICHOS = ['galinha', 'ovelha', 'vaca', 'porco'],
  ESTACOES = ['auto', 'primavera', 'verao', 'outono', 'inverno'],
  GEMA = new Set(GEMS.map(g => g.id)),
  PET = new Set(PETS.map(p => p.id));

/* o que está na vitrine: uma arma (com classe e raridade) ou uma gema */
function vitrine(v, movel) {
  v = obj(v);
  if (movel === 'vitrine')
    return tem(CLASSES, v.cls) ? { n: clip(v.n, 60), cls: v.cls, r: int(v.r, 0, 5), ref: int(v.ref, 0, 15) } : null;
  const [g, t] = String(v.k).split('_');
  return GEMA.has(g) && /^[1-6]$/.test(t) ? { k: g + '_' + t } : null;
}

export function casaVisita(dono, c) {
  const H = obj(c.house),
    furn = lista(H.furn, 300)
      .map(obj)
      .filter(f => id(f.id))
      .map(f => ({ id: f.id, x: int(f.x, 0, 99), y: int(f.y, 0, 99), ...(f.st ? { st: 1 } : {}) })),
    st = {},
    yard = {},
    vit = {},
    pets = {};
  for (const k in obj(H.st)) if (id(k)) st[k] = int(H.st[k], 0, 99);
  for (const k of ['casa', 'zeca', 'cel', 'pra', ...Array.from({ length: 8 }, (_, i) => 'h' + i)]) {
    const p = obj(H.yard)[k];
    if (Array.isArray(p)) yard[k] = [int(p[0], 2, 36), int(p[1], 2, 27)];
  }
  for (const f of furn)
    if (/^vitrine/.test(f.id)) {
      const k = f.x + ',' + f.y,
        v = vitrine(obj(H.vit)[k], f.id);
      if (v) vit[k] = v;
    }
  const owned = obj(obj(c.pets).owned);
  for (const k in owned)
    if (PET.has(k)) {
      const o = obj(owned[k]),
        eq = obj(o.eq),
        peca = e =>
          e && typeof e === 'object' ? { s: id(e.s), r: int(e.r, 0, 5), ref: int(e.ref, 0, 10) } : undefined;
      pets[k] = {
        lvl: int(o.lvl, 1, 1000),
        forma: o.forma == null ? undefined : int(o.forma, 0, 9),
        lado: ['som', 'div'].includes(o.lado) ? o.lado : undefined,
        eq: { arma: peca(eq.arma), armadura: peca(eq.armadura) },
      };
    }
  const F = obj(c.farm);
  return {
    ...dono,
    cls: tem(CLASSES, c.cls) ? c.cls : 'guerreiro',
    lvl: int(c.lvl, 1, 1e9),
    house: {
      lvl: int(H.lvl, 1, 5),
      furn,
      st,
      stock: {},
      chest: [],
      init: 1,
      v34: 1,
      yard,
      vit,
      est: ESTACOES.includes(H.est) ? H.est : undefined,
    },
    pets: { owned: pets },
    farm: {
      plots: lista(F.plots, 8).map(p =>
        id(obj(p).s) ? { s: p.s, t0: num(p.t0, 0, 9e15), agua: p.agua ? 1 : undefined } : null,
      ),
      open: int(F.open, 4, 8),
    },
    farmA: lista(c.farmA, 20)
      .map(a => obj(a).t)
      .filter(t => BICHOS.includes(t))
      .map(t => ({ t, last: Date.now() })),
  };
}
