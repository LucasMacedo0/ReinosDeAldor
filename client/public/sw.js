/* Deixa o jogo instalável e abre mais rápido.
   Imagens e sons ficam guardados entre versões. Código e página buscam sempre a versão nova primeiro. */
const CODIGO = 'aldor-codigo-v__VERSAO__';
/* v186: o nome não muda mais. Antes, uma imagem nova em qualquer lugar do jogo jogava fora todas as outras, e tudo era baixado de novo.
   Agora a lista (imagens.json, feita na montagem) diz quais mudaram, e só essas saem */
const IMAGENS = 'aldor-imagens-7541ac990a';
const LISTA = '__IMAGENS__';
const GUARDADA = './imagens-lista';

async function trocaImagens() {
  const c = await caches.open(IMAGENS),
    v = await c.match(GUARDADA),
    velha = v ? await v.json() : null;
  if (velha && velha.h === LISTA) return;
  try {
    const r = await fetch('./imagens.json?h=' + LISTA, { cache: 'no-store' });
    if (!r.ok) throw new Error('sem lista');
    const f = await r.json();
    /* sem lista guardada, só dá para confiar nas cópias da versão que deu nome a este cache */
    const igual = k => (velha ? velha.f[k] === f[k] : IMAGENS === 'aldor-imagens-' + LISTA);
    for (const q of await c.keys()) {
      const i = q.url.indexOf('/assets/');
      if (i >= 0 && !igual(decodeURIComponent(new URL(q.url).pathname.split('/assets/')[1]))) await c.delete(q);
    }
    await c.put(GUARDADA, new Response(JSON.stringify({ h: LISTA, f })));
  } catch (e) {
    await caches.delete(IMAGENS);
  }
}

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', e => {
  const limpa = async () => {
    const chaves = await caches.keys();
    await Promise.all(chaves.filter(k => k !== CODIGO && k !== IMAGENS).map(k => caches.delete(k)));
    await trocaImagens();
    await self.clients.claim();
  };
  e.waitUntil(limpa());
});

const guarda = (nome, pedido, resposta) => {
  if (resposta.ok) {
    const copia = resposta.clone();
    caches.open(nome).then(c => c.put(pedido, copia));
  }
  return resposta;
};

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  /* o servidor (contas, progresso) nunca passa pelo cache */
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  const imagem = /\/assets\//.test(u.pathname);
  /* os arquivos de /app/ têm um código no nome: se mudou o conteúdo, mudou o nome */
  const fixo = /\/app\//.test(u.pathname);
  if (imagem || fixo) {
    const nome = imagem ? IMAGENS : CODIGO;
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => guarda(nome, e.request, res))));
    return;
  }
  e.respondWith(
    fetch(e.request)
      .then(res => guarda(CODIGO, e.request, res))
      .catch(() => caches.match(e.request)),
  );
});

/* tocar no aviso abre o jogo, ou traz para a frente se já estiver aberto */
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const abre = async () => {
    const janelas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const aberta = janelas.find(c => 'focus' in c);
    return aberta ? aberta.focus() : self.clients.openWindow('./');
  };
  e.waitUntil(abre());
});
