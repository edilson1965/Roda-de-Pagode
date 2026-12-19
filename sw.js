// Service worker do Roda de Samba e Pagode.
// Guarda os arquivos do app (página, manifest, ícones e imagens das
// cifras) em cache para o app instalado abrir rápido e funcionar
// mesmo sem internet depois da primeira visita.
const CACHE = 'roda-de-samba-pagode-v9';
const ARQUIVOS = [
  './',
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
  'apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.allSettled(ARQUIVOS.map((arquivo) => cache.add(arquivo))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((nomes) => Promise.all(
        nomes.filter((nome) => nome !== CACHE).map((nome) => caches.delete(nome))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Áudio dos ritmos: nunca interceptar. O player pede o MP3 em
  // pedaços (Range) e responder pelo cache quebra a reprodução no
  // Chrome do celular; deixa o navegador buscar direto na rede.
  if (request.headers.has('range') || url.pathname.endsWith('.mp3')) return;

  // Navegação (abrir o app): tenta a rede primeiro para pegar a versão
  // mais nova e cai para o cache quando estiver sem internet.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((resposta) => {
          const copia = resposta.clone();
          caches.open(CACHE).then((cache) => cache.put('./', copia));
          return resposta;
        })
        .catch(() => caches.match('./'))
    );
    return;
  }

  // Demais arquivos (imagens das cifras, ícones): cache primeiro,
  // buscando na rede e guardando o que ainda não estiver salvo.
  event.respondWith(
    caches.match(request).then((emCache) => {
      if (emCache) return emCache;
      return fetch(request).then((resposta) => {
        if (resposta && resposta.status === 200) {
          const copia = resposta.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copia));
        }
        return resposta;
      });
    })
  );
});
