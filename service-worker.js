const CACHE_NAME = 'gif-ii-v7';

const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/styles.css',
  './icons/icon.svg',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './js/app.js',
  './js/state.js',
  './js/format.js',
  './js/components/bottomNav.js',
  './js/components/confirmModal.js',
  './js/components/heroTop.js',
  './js/components/icons.js',
  './js/components/profileDrawer.js',
  './js/components/topBar.js',
  './js/data/agenda.js',
  './js/data/events.js',
  './js/data/startups.js',
  './js/data/tickets.js',
  './js/views/admin.js',
  './js/views/agenda.js',
  './js/views/eventDetail.js',
  './js/views/gala.js',
  './js/views/login.js',
  './js/views/portfolio.js',
  './js/views/rate.js',
  './js/views/startupDetail.js',
  './js/views/tickets.js',
  './js/views/tonight.js',
  './js/views/meetings.js',
  './js/views/meetingDetail.js',
  './js/views/davosAdmin.js',
  './js/davos/util.js',
  './js/davos/ics.js',
  './js/davos/store.js',
  './js/davos/sync.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  const isSameOrigin = url.origin === self.location.origin;

  // Live, per-person data: never cache it here. The app keeps its own offline
  // copy of the signed-in person's schedule.
  if (isSameOrigin && url.pathname.startsWith('/api/')) return;

  if (isSameOrigin) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const network = fetch(request)
          .then((response) => {
            if (response.ok) {
              const clone = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
            }
            return response;
          })
          .catch(() => cached || caches.match('./index.html'));
        return cached || network;
      })
    );
    return;
  }

  // cross-origin (fonts): cache-first
  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request)
          .then((response) => {
            if (response.ok) {
              const clone = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
            }
            return response;
          })
          .catch(() => cached)
    )
  );
});

// Tapping a schedule-change notification opens (or focuses) the app on that meeting.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL(`./index.html${event.notification.data?.url || '#/meetings'}`, self.location.href).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      const client = clients.find((c) => c.url.startsWith(self.location.origin));
      if (client) {
        client.navigate(target).catch(() => {});
        return client.focus();
      }
      return self.clients.openWindow(target);
    })
  );
});
