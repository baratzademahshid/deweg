// DEweg service worker: offline app shell.
// HTML and own files: network-first (so updates arrive immediately), cache as offline fallback.
// Firebase SDK files + Google Fonts: cache-first. Firebase/Google API calls are never cached.
const VERSION = 'deweg-v25';
const SHELL = [
  './', './index.html', './css/style.css?v=25', './js/words.js?v=25', './js/words-a2.js?v=25', './js/words-b1.js?v=25', './js/words-b2.js?v=25', './js/app.js?v=25', './js/grammar.js?v=25', './js/request-form.js?v=25', './js/community.js?v=25', './js/firebase-app.js?v=25',
  './firebase-config.js', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './icons/favicon-64.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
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
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put('./index.html', copy));
        return res;
      }).catch(() => caches.match('./index.html').then((r) => r || caches.match('./')))
    );
    return;
  }

  e.respondWith(
    fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then((r) => r || caches.match(req, { ignoreSearch: true })))
  );
});
