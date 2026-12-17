/* RUTA service worker: installable + push notifications. It does not cache anything. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
/* Ukurasa (index.html) uthibitishwe kwenye server kila unapofunguliwa, ili toleo jipya lipatikane mara moja.
   Hakuna kinachohifadhiwa (cache) hapa. */
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r, { cache: 'no-cache' }).catch(() => fetch(r)));
  }
});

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
      renotify: !!d.tag && !d.silent,
      silent: !!d.silent,
      vibrate: d.silent ? undefined : (d.type === 'call' ? [400, 200, 400, 200, 400, 200, 400] : [120, 60, 120]),
      requireInteraction: d.type === 'call',
      data: { type: d.type || '', actor: d.actor || '', ref: d.ref || '', nid: d.nid || '' }
    })
  ];
  if (n > 0 && self.navigator && self.navigator.setAppBadge) {
    jobs.push(self.navigator.setAppBadge(n).catch(() => {}));
  }
  e.waitUntil(Promise.all(jobs));
});

/* Mtumiaji akifuta (swipe / Clear all) arifa bila kuisoma: tunaomba server itume tena kimya.
   (Browser inaruhusu kuonyesha arifa kwa ujasiri tu inapotoka kwenye push, siyo kutoka kwenye tukio la kufuta.)
   Kufuta kwa code (app ikishaisoma) hakuamshi tukio hili. */
const PUSH_FN = 'https://aualxilvkodkvnaenxlx.supabase.co/functions/v1/send-push';
self.addEventListener('notificationclose', e => {
  const n = e.notification, d = n.data || {};
  e.waitUntil((async () => {
    try {
      const sub = await self.registration.pushManager.getSubscription();
      if (sub && d.nid) {
        await fetch(PUSH_FN, {
          method: 'POST', mode: 'no-cors', keepalive: true,
          headers: { 'Content-Type': 'text/plain' },
          body: JSON.stringify({ resend: { endpoint: sub.endpoint, nid: d.nid } })
        });
        return;
      }
    } catch (_) {}
    if (!d.nid) return; /* arifa za admin (support) hazirudishwi */
    try {
      await self.registration.showNotification(n.title, {
        body: n.body, icon: n.icon || 'icon-192.png', badge: n.badge || 'badge-96.png',
        tag: n.tag || undefined, data: d, silent: true, renotify: false
      });
    } catch (_) {}
  })());
});

/* Kugusa arifa = imesomwa: app inaifungua na kuiweka read */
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
    const q = '?n=' + encodeURIComponent(data.nid || 'x') + '&t=' + encodeURIComponent(data.type || '');
    return self.clients.openWindow(self.registration.scope + q);
  })());
});
