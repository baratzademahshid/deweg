// DEweg service worker: offline app shell.
// Versioned assets: cache-first (a new release changes ?v=). HTML and other files: network-first.
// Vocabulary files are cached on demand when the user opens a level.
// Firebase SDK files + Google Fonts: cache-first. Firebase/Google API calls are never cached.
const VERSION = 'deweg-v38';
const SHELL = [
  './', './index.html', './css/style.css?v=38', './js/app.js?v=38', './js/grammar.js?v=38', './js/request-form.js?v=38', './js/community.js?v=38', './js/firebase-app.js?v=38',
  './firebase-config.js?v=38', '../fonts/vazirmatn-arabic.woff2?v=38', '../fonts/vazirmatn-latin.woff2?v=38', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './icons/favicon-64.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    // The vocabulary files are unchanged since v26. Keep existing users' offline copies
    // without downloading them again.
    if (keys.includes('deweg-v26')) {
      try {
        const old = await caches.open('deweg-v26');
        const current = await caches.open(VERSION);
        for (const file of ['words.js', 'words-a2.js', 'words-b1.js', 'words-b2.js']) {
          const target = new URL('./js/' + file + '?v=38', self.registration.scope).href;
          const hit = await old.match(new URL('./js/' + file + '?v=26', self.registration.scope).href);
          if (hit && !(await current.match(target))) await current.put(target, hit);
        }
      } catch (err) { /* vocabulary can be fetched again on demand */ }
    }
    await Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

function isStaticCdn(url) {
  return (url.hostname === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/')) ||
         url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Cross-origin: only cache the Firebase SDK and fonts; let everything else (auth, Firestore, APIs) go straight to network.
  if (url.origin !== self.location.origin) {
    if (!isStaticCdn(url)) return;
    e.respondWith(caches.open(VERSION).then(async (c) => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok || res.type === 'opaque') c.put(req, res.clone());
      return res;
    }));
    return;
  }

  // Firebase auth helper pages are never cached.
  if (url.pathname.includes('/__/')) return;

  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    e.respondWith(
      // Bypass the browser's HTTP cache (GitHub Pages sends max-age=600).
      fetch(req.url, { cache: 'no-store', credentials: 'same-origin' }).then((res) => {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put('./index.html', copy));
        return res;
      }).catch(() => caches.match('./index.html').then((r) => r || caches.match('./')))
    );
    return;
  }

  if (url.pathname.endsWith('/sw.js')) return;

  if (url.searchParams.has('v')) {
    e.respondWith(caches.open(VERSION).then(async (c) => {
      const hit = await c.match(req);
      if (hit) return hit;
      try {
        const res = await fetch(req);
        if (res.ok) await c.put(req, res.clone());
        return res;
      } catch (err) {
        const fallback = await caches.match(req, { ignoreSearch: true });
        if (fallback) return fallback;
        throw err;
      }
    }));
    return;
  }

  e.respondWith(
    fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then((r) => r || caches.match(req, { ignoreSearch: true })))
  );
});
