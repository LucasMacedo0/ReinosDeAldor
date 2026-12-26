/* Deixa o jogo instalável e abre mais rápido.
   Imagens e sons ficam guardados entre versões. Código e página buscam sempre a versão nova primeiro. */
const CODIGO = 'aldor-codigo-v__VERSAO__';
const IMAGENS = 'aldor-imagens-__IMAGENS__';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', e => {
  const limpa = async () => {
    const chaves = await caches.keys();
    await Promise.all(chaves.filter(k => k !== CODIGO && k !== IMAGENS).map(k => caches.delete(k)));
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
