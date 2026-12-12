/* Service Worker exclusivo para el Panel Administrativo (/admin) */
const CACHE_NAME = 'admin-crm-shell-v1';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Network-First seguro: nunca cachea /api/* ni /uploads/*
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/uploads/')) return;

  event.respondWith(
    fetch(request).catch(() => caches.match(request))
  );
});

// Recepción de Notificaciones Push (incluso con la app cerrada)
self.addEventListener('push', (event) => {
  let data = {
    title: '🛒 Nuevo pedido recibido',
    body: 'Tienes un nuevo pedido pendiente por atender.',
    url: '/admin/pedidos',
    tag: 'nuevo-pedido',
  };

  try {
    if (event.data) {
      const parsed = event.data.json();
      data = { ...data, ...parsed };
    }
  } catch {
    if (event.data) data.body = event.data.text();
  }

  const options = {
    body: data.body,
    icon: '/pwa-icon-192.png',
    badge: '/pwa-icon-192.png',
    tag: data.tag || 'nuevo-pedido',
    renotify: true,
    requireInteraction: true,
    vibrate: [220, 100, 220, 100, 300],
    data: { url: data.url || '/admin/pedidos' },
  };

  const tasks = [self.registration.showNotification(data.title, options)];

  if (typeof data.badgeCount === 'number' && self.navigator?.setAppBadge) {
    tasks.push(
      data.badgeCount > 0
        ? self.navigator.setAppBadge(data.badgeCount).catch(() => {})
        : self.navigator.clearAppBadge?.().catch(() => {})
    );
  }

  event.waitUntil(Promise.all(tasks));
});

// Al tocar la notificación: abrir o enfocar /admin/pedidos dentro de la app instalada
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification?.data?.url || '/admin/pedidos';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes('/admin') && 'focus' in client) {
          client.navigate(targetUrl).catch(() => {});
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
