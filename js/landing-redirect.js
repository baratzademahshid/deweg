// Landing (site root): send people who already use the app straight to app/,
// and retire the old root-scope service worker (deweg v24 and earlier).
(function () {
  var html = document.documentElement;
  var redirected = false;

  function appUrl() {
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
      if (navigator.standalone === true) return true;
      var modes = ['standalone', 'fullscreen', 'minimal-ui'];
      for (var i = 0; i < modes.length; i++) {
        if (window.matchMedia && window.matchMedia('(display-mode: ' + modes[i] + ')').matches) return true;
      }
    } catch (e) {}
    return false;
  }

  // localStorage keys written by the app or Appwrite SDK.
  function usedAppLocally() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i) || '';
        if (k === 'a1vocab:local' || k.indexOf('a1vocab:u:') === 0 || k.indexOf('deweg:') === 0 ||
            k === 'cookieFallback') return true;
      }
    } catch (e) {}
    return false;
  }

  function retireRootServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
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
        keys.forEach(function (k) { if (k.indexOf('deweg-') === 0 && k !== 'deweg-v40') caches.delete(k); });
      }).catch(function () {});
    }
  }

  retireRootServiceWorker();

  if (stay) { reveal(); return; }
  if (isStandalone() || usedAppLocally()) { go(); return; }
  reveal();
})();
