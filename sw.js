/* ==========================================================================
   MCBÜ PİK — Service Worker (PWA Uygulama Desteği)
   ========================================================================== */

const CACHE_NAME = 'mcbu-pik-pwa-v54';
const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css?v=54',
  './js/supabase-client.js?v=54',
  './js/data.js?v=54',
  './js/i18n.js?v=54',
  './js/workshop.js?v=54',
  './js/modules-v3.js?v=54',
  './js/modules-v4.js?v=54',
  './js/scrolltide.js?v=54',
  './js/app.js?v=54',
  './assets/logo.jpg?v=15',
  './assets/teams/vorion-robotics.png',
  './assets/teams/a2-stardust.png',
  './assets/teams/uartek-rover.png',
  './assets/teams/gallery/vorion-iha-prototip.jpg',
  './assets/teams/gallery/vorion-aviyonik-pcb.jpg',
  './assets/teams/gallery/stardust-a2-roket.jpg',
  './assets/teams/gallery/stardust-ileri-roket.jpg',
  './assets/teams/gallery/stardust-cop31.jpg',
  './assets/teams/gallery/uartek-erc25.jpg',
  './assets/teams/gallery/uartek-erc24.jpg',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/apple-touch-icon.png',
  './assets/icon.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Supabase API / Auth / Storage isteklerini asla önbelleğe alma
  if (url.hostname.includes('supabase.co') || url.pathname.includes('/rest/v1') || url.pathname.includes('/auth/v1')) {
    return;
  }

  // Aynı origin dosyaları için Network-First (güncellemeleri hemen al, çevrimdışıyken cache kullan)
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
    );
  }
});

// Gerçek Mobil Web Push Bildirimleri (VAPID)
self.addEventListener('push', (event) => {
  let data = { title: 'MCBÜ PİK Bildirimi', body: 'Yeni bir güncelleme var.', url: './index.html?portal=1' };
  try {
    if (event.data) {
      const parsed = event.data.json();
      data = { ...data, ...parsed };
    }
  } catch (_) {
    if (event.data) data.body = event.data.text();
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'MCBÜ PİK', {
      body: data.body || '',
      icon: './assets/icon-192.png',
      badge: './assets/icon-192.png',
      vibrate: [140, 60, 140],
      data: { url: data.url || './index.html?portal=1' }
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || './index.html?portal=1';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      if (clients.length > 0) {
        return clients[0].focus();
      }
      return self.clients.openWindow(targetUrl);
    })
  );
});
