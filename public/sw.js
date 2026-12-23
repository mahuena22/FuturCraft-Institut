const CACHE_NAME = 'futurcraft-v5';
const STATIC_ASSETS = [
  '/manifest.json',
  '/images/Logo-crop.png',
  '/images/icon-192x192.png',
];

const OFFLINE_HTML =
  '<!doctype html><html lang="fr"><meta charset="utf-8"><title>Connexion indisponible</title>' +
  '<body style="font-family:sans-serif;padding:2rem;max-width:40rem;margin:auto">' +
  '<h1>Connexion indisponible</h1>' +
  '<p>Le site est momentanément inaccessible. Vérifiez votre connexion puis réessayez.</p>' +
  '<a href="/">Recharger la page</a></body></html>';

// Only immutable public assets are cached. Personalized pages (student portal,
// RSC payloads, API responses) are NEVER cached to avoid stale sessions.
function isStaticAsset(pathname) {
  return (
    pathname.startsWith('/_next/static/') ||
    pathname.startsWith('/images/') ||
    pathname.startsWith('/icons/') ||
    pathname === '/manifest.json' ||
    pathname === '/favicon.ico'
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) =>
      Promise.all(cacheNames.filter((name) => name !== CACHE_NAME).map((name) => caches.delete(name)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== location.origin) return;

  if (isStaticAsset(url.pathname)) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        const network = fetch(event.request)
          .then((response) => {
            if (response.ok && response.type === 'basic') {
              const clone = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
            }
            return response;
          })
          .catch(() => cached || Response.error());
        return cached || network;
      })
    );
    return;
  }

  // Network-only for pages, RSC payloads and API calls: always fresh session data.
  event.respondWith(
    fetch(event.request).catch(() =>
      event.request.mode === 'navigate'
        ? new Response(OFFLINE_HTML, {
            status: 503,
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
          })
        : Response.error()
    )
  );
});
