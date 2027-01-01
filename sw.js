// Cleanup service worker for the old root scope (/).
// Before the landing page, the app lived at / and registered this file as its offline worker
// (cache deweg-v24 and earlier). This replacement deletes those caches and unregisters itself,
// so the old worker can never keep serving the old app at /. The app now lives at /app/.
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith('deweg-') && k !== 'deweg-v32').map((k) => caches.delete(k)));
    } catch (e) { /* ignore */ }
    try { await self.registration.unregister(); } catch (e) { /* ignore */ }
    try {
      const clients = await self.clients.matchAll({ type: 'window' });
      clients.forEach((client) => { client.navigate(client.url).catch(() => {}); });
    } catch (e) { /* ignore */ }
  })());
});
// No fetch handler: every request goes straight to the network.
