/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

const CACHE_NAME = 'fin-act-pwa-v20';
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/icon-192.png',
  '/icon-512.png',
  '/icon.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(
        ASSETS_TO_CACHE.map((url) => new Request(url, { cache: 'no-store' }))
      ).catch((err) => {
        console.warn('Pre-cache notice: resources will be cached on first load.', err);
      });
    })
  );
  // Force active service worker immediately
  self.skipWaiting();
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Network-first falling back to cache strategy (always bypass HTTP cache for HTML/navigation)
self.addEventListener('fetch', (event) => {
  // Only handle HTTP/HTTPS requests
  if (!event.request.url.startsWith('http')) return;

  // Never intercept or cache non-GET requests (e.g., POST to API or Gemini)
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // Bypass API calls, Vite dev modules, and development endpoints
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/@') ||
    url.pathname.includes('node_modules') ||
    url.pathname.endsWith('/sw.js') ||
    url.pathname.endsWith('/manifest.json') ||
    url.pathname.endsWith('/twa-manifest.json')
  ) {
    return;
  }

  const isNavigationOrHtml =
    event.request.mode === 'navigate' ||
    url.pathname === '/' ||
    url.pathname.endsWith('.html');

  const networkRequest = isNavigationOrHtml
    ? new Request(event.request.url, { cache: 'no-store', credentials: 'same-origin' })
    : event.request;

  event.respondWith(
    fetch(networkRequest)
      .then((response) => {
        // Only cache valid basic or cors responses
        if (response && response.status === 200 && (response.type === 'basic' || response.type === 'cors')) {
          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache).catch(() => {});
          });
        }
        return response;
      })
      .catch(() => {
        // If offline or network fails, match cache
        return caches.match(event.request).then((cached) => {
          if (cached) return cached;
          if (event.request.mode === 'navigate') {
            return caches.match('/index.html');
          }
          return new Response('Offline', { status: 503, statusText: 'Offline' });
        });
      })
  );
});
