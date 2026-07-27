// ============================================================
// sw.js — PWA Service Worker for Sta.Mesa Property
// ============================================================

const CACHE_NAME = 'stamesa-prop-v1';
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/manifest.json',
  '/css/main.css',
  '/css/components.css',
  '/css/pages.css',
  '/js/app.js',
  '/js/auth.js',
  '/js/db.js',
  '/js/router.js',
  '/js/utils.js',
  '/js/components/sidebar.js',
  '/js/components/modal.js',
  '/js/components/toast.js',
  '/js/pages/login.js',
  '/js/pages/tenantPortal.js',
  '/js/pages/dashboard.js',
  '/js/pages/rooms.js',
  '/js/pages/meters.js',
  '/js/pages/billing.js',
  '/js/pages/payments.js',
  '/js/pages/reports.js',
  '/js/pages/settings.js'
];

// Install Service Worker
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE).catch((err) => {
        console.warn('PWA Asset Caching partial failure:', err);
      });
    })
  );
  self.skipWaiting();
});

// Activate Service Worker
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

// Network-First / Stale-While-Revalidate Fetch Strategy
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        return caches.match(event.request);
      })
  );
});
