const CACHE_NAME = 'melody-store-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});

self.addEventListener('fetch', (event) => {
  // We can add caching later. For now, just bypass to network
  // This satisfies the PWA installability requirement.
  event.respondWith(fetch(event.request));
});
