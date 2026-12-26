export function gerarServiceWorker(files,version) {
  return `
const CACHE = 'nutriuti-shell-${version}';
const FILES = ${JSON.stringify(files)};
self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES))));
self.addEventListener('activate', event => event.waitUntil(Promise.all([
  caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('nutriuti-shell-') && k !== CACHE).map(k => caches.delete(k)))),
  self.clients.claim()
])));
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || url.search || (!FILES.includes(url.pathname) && event.request.mode !== 'navigate')) return;
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(() => caches.open(CACHE).then(c => c.match('/index.html'))));
    return;
  }
  // Arquivos públicos e imutáveis da lista: normaliza cabeçalhos Vary do servidor.
  // Requisições module/crossorigin podem enviar Origin onde o precache não envia.
  event.respondWith(caches.open(CACHE).then(async c => (await c.match(url.pathname)) || fetch(event.request)));
});
`;
}
