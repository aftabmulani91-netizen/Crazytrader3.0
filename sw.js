// CrazyTrader — service worker
// Caches the app shell (this HTML file itself) so it opens even with no signal — real trading
// analysis still needs a live connection (Groq API, price feeds), but the app itself, your saved
// trades/JASON memory/growth log (all in localStorage, untouched by this file), and the UI load
// instantly and work offline. Bump CACHE_NAME any time you ship a new version of the HTML so old
// installs pick up the update instead of being stuck on a stale cached copy.
const CACHE_NAME = 'crazytrader-shell-v1';
const APP_SHELL = [
  './',
  './index.html'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => {})
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Network-first for everything: always try to get the freshest app + live data first (this is a
// live trading tool, staleness is actively bad here), fall back to the cached shell ONLY when
// there's genuinely no connection — e.g. opening the app in airplane mode to review past trades.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
        return response;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match('./')))
  );
});
