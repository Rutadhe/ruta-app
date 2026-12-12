/* RUTA service worker: installable + push notifications. It does not cache anything. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) {}
  const n = Number(d.count) || 0;
  const jobs = [
    self.registration.showNotification(d.title || 'RUTA', {
      body: d.body || '',
      icon: 'icon-192.png',
      badge: 'badge-96.png',
      tag: d.tag || undefined,
      renotify: !!d.tag,
      vibrate: [120, 60, 120],
      data: { type: d.type || '', actor: d.actor || '', ref: d.ref || '' }
    })
  ];
  if (n > 0 && self.navigator && self.navigator.setAppBadge) {
    jobs.push(self.navigator.setAppBadge(n).catch(() => {}));
  }
  e.waitUntil(Promise.all(jobs));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const data = e.notification.data || {};
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if ('focus' in c) {
        c.postMessage({ ruta: 'open', data });
        return c.focus();
      }
    }
    const w = await self.clients.openWindow(self.registration.scope);
    return w;
  })());
});
