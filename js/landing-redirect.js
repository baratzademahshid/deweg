// Landing (site root): send people who already use the app straight to app/,
// and retire the old root-scope service worker (deweg v24 and earlier).
(function () {
  var html = document.documentElement;
  var redirected = false;

  function appUrl() {
    // Keep query and hash (e.g. ?local=1) so old links keep working.
    // Relative to the landing directory, so it works at /deweg/ (github.io) and at a domain root.
    return new URL('app/' + location.search + location.hash, location.href).href;
  }
  function go() {
    if (redirected) return;
    redirected = true;
    location.replace(appUrl());
  }
  function reveal() {
    if (!redirected) html.classList.remove('boot');
  }

  // Preview escape hatch: /?landing=1 shows the landing even for returning users.
  var stay = new URLSearchParams(location.search).get('landing') === '1';

  function isStandalone() {
    try {
      if (navigator.standalone === true) return true; // iOS home-screen app
      var modes = ['standalone', 'fullscreen', 'minimal-ui'];
      for (var i = 0; i < modes.length; i++) {
        if (window.matchMedia && window.matchMedia('(display-mode: ' + modes[i] + ')').matches) return true;
      }
    } catch (e) {}
    return false;
  }

  // localStorage keys written by the app itself.
  function usedAppLocally() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i) || '';
        if (k === 'a1vocab:local' || k.indexOf('a1vocab:u:') === 0 || k.indexOf('deweg:') === 0 ||
            k.indexOf('firebase:authUser:') === 0) return true;
      }
    } catch (e) {}
    return false;
  }

  // Firebase Auth (browserLocalPersistence) keeps the signed-in user in IndexedDB.
  function checkFirebaseAuth(done) {
    var finished = false;
    function finish(v) { if (!finished) { finished = true; done(v); } }
    try {
      if (!window.indexedDB) return finish(false);
      var req;
      if (indexedDB.databases) {
        // Don't create the database for visitors who never opened the app.
        indexedDB.databases().then(function (list) {
          if (!(list || []).some(function (d) { return d.name === 'firebaseLocalStorageDb'; })) return finish(false);
          openAuthDb(finish);
        }, function () { openAuthDb(finish); });
      } else {
        openAuthDb(finish);
      }
    } catch (e) { finish(false); }
    setTimeout(function () { finish(false); }, 1200);
  }
  function openAuthDb(finish) {
    var req = indexedDB.open('firebaseLocalStorageDb');
    req.onerror = function () { finish(false); };
    req.onsuccess = function () {
      var db = req.result;
      try {
        if (!db.objectStoreNames.contains('firebaseLocalStorage')) { db.close(); return finish(false); }
        var keysReq = db.transaction('firebaseLocalStorage', 'readonly').objectStore('firebaseLocalStorage').getAllKeys();
        keysReq.onsuccess = function () {
          db.close();
          finish((keysReq.result || []).some(function (k) { return String(k).indexOf('firebase:authUser:') === 0; }));
        };
        keysReq.onerror = function () { db.close(); finish(false); };
      } catch (e) { try { db.close(); } catch (e2) {} finish(false); }
    };
  }

  // Old service worker lived at the site root (sw.js, scope = the landing directory:
  // /deweg/ on github.io, / on a custom domain). The replacement sw.js cleans up by itself;
  // this is a safety net in case the browser has not updated it yet.
  function retireRootServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    // Scope of the old site-root worker = directory of this landing page.
    var siteRoot = new URL('.', document.baseURI).pathname;
    navigator.serviceWorker.getRegistrations().then(function (regs) {
      regs.forEach(function (reg) {
        try {
          if (new URL(reg.scope).pathname === siteRoot) reg.unregister();
        } catch (e) {}
      });
    }).catch(function () {});
    if (window.caches && caches.keys) {
      caches.keys().then(function (keys) {
        keys.forEach(function (k) { if (k.indexOf('deweg-') === 0 && k !== 'deweg-v34') caches.delete(k); });
      }).catch(function () {});
    }
  }

  retireRootServiceWorker();

  if (stay) { reveal(); return; }
  if (isStandalone() || usedAppLocally()) { go(); return; }
  checkFirebaseAuth(function (signedIn) {
    if (signedIn) go(); else reveal();
  });
  // Never leave the page hidden if something stalls.
  setTimeout(reveal, 1500);
})();
