/**
 * C. J.'s Family Chore Tracker - Offline Service Worker
 * Precaches app shell, fonts, car images, and handles mobile push notifications
 */

const CACHE_NAME = 'cj-chore-tracker-v12';
const PRECACHE_ASSETS = [
  '/manifest.json',
  '/favicon.png',
  '/apple-touch-icon.png',
  '/pwa-192x192.png',
  '/pwa-maskable-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/assets/images/cj_official_logo.png',
];

// Install: precache only static icons & manifest (never cache app JS/TS/CSS bundles cache-first)
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS).catch((err) => {
        console.warn('[SW] Some precache assets failed to fetch:', err);
      });
    })
  );
});

// Activate: purge ALL older caches (including poisoned v10 caches) and claim clients immediately
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((name) => {
            if (name !== CACHE_NAME) {
              return caches.delete(name);
            }
          })
        );
      })
      .then(() => self.clients.claim())
  );
});

// Handle Web Push payloads for lock-screen / background mobile chore alerts
self.addEventListener('push', (event) => {
  let payload = {
    title: "C. J.'s Family Chore Tracker",
    body: 'New chore photo proof is ready for review!',
    tag: 'cj-chore-push',
    tab: 'proofs',
    choreId: '',
    image: undefined,
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch {
      payload.body = event.data.text() || payload.body;
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/assets/images/cj_official_logo.png',
      badge: '/pwa-192x192.png',
      image: payload.image,
      tag: payload.tag,
      renotify: true,
      vibrate: [200, 100, 200],
      data: {
        tab: payload.tab || 'proofs',
        choreId: payload.choreId || '',
      },
    })
  );
});

// Handle tapping a mobile OS chore notification: focus open window & navigate directly to tab
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const notifData = event.notification.data || {};
  const targetTab = notifData.tab || 'proofs';
  const targetChoreId = notifData.choreId || '';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.postMessage({
            type: 'NOTIFICATION_CLICK',
            tab: targetTab,
            choreId: targetChoreId,
          });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        const dest = `/?tab=${encodeURIComponent(targetTab)}${
          targetChoreId ? `&choreId=${encodeURIComponent(targetChoreId)}` : ''
        }`;
        return self.clients.openWindow(dest);
      }
    })
  );
});

// Fetch: Strictly NEVER cache JS/TS/CSS/Vite/API/Firebase requests; only cache static icons & images
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== 'GET') {
    return;
  }

  // Always bypass cross-origin, API, Firebase Auth, Vite dev modules, and all JS/TS/CSS bundles
  if (
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/__/') ||
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/@') ||
    url.pathname.startsWith('/node_modules/') ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.mjs') ||
    url.pathname.endsWith('.ts') ||
    url.pathname.endsWith('.tsx') ||
    url.pathname.endsWith('.css') ||
    url.pathname.endsWith('.map') ||
    request.destination === 'script' ||
    request.destination === 'style' ||
    request.destination === 'worker' ||
    request.mode === 'navigate'
  ) {
    return;
  }

  // Cache static images/icons only
  if (request.destination === 'image' || url.pathname.endsWith('/manifest.json')) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        const networkFetch = fetch(request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              const clone = networkResponse.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
            }
            return networkResponse;
          })
          .catch(() => cachedResponse);
        return cachedResponse || networkFetch;
      })
    );
  }
});
