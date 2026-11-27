// Firebase sign-in + cloud-synced progress for DEweg (A1 + B2 sections in one users/{uid} doc).
// No build step: Firebase modular SDK is loaded as ES modules from gstatic.
// Dev flag: add ?local=1 to the URL to skip login and use localStorage only.

import { firebaseConfig } from '../firebase-config.js';

const SDK_VERSION = '10.14.1';
const SDK = `https://www.gstatic.com/firebasejs/${SDK_VERSION}`;
const LOCAL_KEY = 'a1vocab:local';           // ?local=1 mode / pre-login data
const userKey = (uid) => `a1vocab:u:${uid}`; // per-user offline cache
const SAVE_DEBOUNCE_MS = 1500;

const $ = (id) => document.getElementById(id);
const loginScreen = $('login-screen');
const appRoot = $('app-root');
const loginBtn = $('google-login-btn');
const statusEl = $('login-status');

function setStatus(text, isError = false) {
  statusEl.textContent = text || '';
  statusEl.classList.toggle('is-error', !!isError);
}
function showLogin() {
  appRoot.classList.add('hidden');
  loginScreen.classList.remove('hidden');
}
function showApp() {
  loginScreen.classList.add('hidden');
  appRoot.classList.remove('hidden');
  window.scrollTo(0, 0);
}
function readLocal(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.state) return parsed;            // { state, updatedAt }
    if (parsed && (parsed.knownIds || parsed.srs || parsed.a1 || parsed.b2)) return { state: parsed, updatedAt: 0 };
  } catch (e) { /* ignore */ }
  return null;
}
function writeLocal(key, state, updatedAt) {
  try { localStorage.setItem(key, JSON.stringify({ state, updatedAt })); } catch (e) { /* quota / private mode */ }
}
function hasProgress(state) {
  return window.A1App.hasProgress(state);
}
function cleanState(s) {
  return window.A1App.toCloud(s); // plain JSON (v2 sections + legacy A1 fields) for Firestore
}
// If an old cached copy of the app (pre-B2) overwrote the cloud doc with the A1-only format,
// keep the B2 progress this device still has.
function keepLocalB2(remote, cached) {
  if (!remote || remote.v === 2 || remote.a1 || remote.b2) return remote;
  const c = cached && cached.state;
  if (!c || !c.b2 || !hasProgress({ v: 2, b2: c.b2 })) return remote;
  return { ...window.A1App.toCloud(remote), b2: c.b2 };
}
function isPlaceholderConfig(cfg) {
  if (!cfg || typeof cfg !== 'object') return true;
  return ['apiKey', 'authDomain', 'projectId', 'appId'].some((k) => {
    const v = cfg[k];
    return !v || typeof v !== 'string' || /YOUR_|REPLACE|<|xxx/i.test(v);
  });
}

// ---------------- Local-only dev mode (?local=1) ----------------
function startLocalMode() {
  const banner = document.createElement('div');
  banner.className = 'local-mode-banner';
  banner.textContent = 'حالت آزمایشی محلی (?local=1): بدون ورود، پیشرفت فقط در همین مرورگر ذخیره می‌شود.';
  appRoot.prepend(banner);
  const saved = readLocal(LOCAL_KEY);
  window.persistAppState = (state) => writeLocal(LOCAL_KEY, cleanState(state), Date.now());
  window.A1App.startApp(saved ? saved.state : null);
  showApp();
}

// ---------------- Firebase mode ----------------
const AUTH_ERRORS = {
  'auth/unauthorized-domain': 'این دامنه هنوز در Firebase مجاز نشده است. در Firebase Console → Authentication → Settings → Authorized domains، آدرس سایت را اضافه کنید.',
  'auth/network-request-failed': 'اتصال اینترنت برقرار نیست. دوباره امتحان کن.',
  'auth/operation-not-allowed': 'ورود با گوگل در Firebase فعال نشده است (Authentication → Sign-in method → Google).',
  'auth/invalid-api-key': 'کلید API در firebase-config.js درست نیست.',
  'auth/api-key-not-valid.-please-pass-a-valid-api-key.': 'کلید API در firebase-config.js درست نیست.',
  'auth/too-many-requests': 'تعداد تلاش‌ها زیاد بود. کمی بعد دوباره امتحان کن.',
  'auth/web-storage-unsupported': 'مرورگر اجازه‌ی ذخیره‌سازی نمی‌دهد (مثلاً حالت خصوصی). در حالت عادی مرورگر باز کن.'
};
const authErrorText = (e) => AUTH_ERRORS[e && e.code] || `ورود انجام نشد. دوباره امتحان کن. (${(e && e.code) || 'error'})`;

async function startFirebaseMode() {
  if (isPlaceholderConfig(firebaseConfig)) {
    setStatus('تنظیمات Firebase هنوز وارد نشده است. لطفاً فایل firebase-config.js را با اطلاعات پروژه‌ی Firebase پر کنید (راهنما در README.md).', true);
    statusEl.innerHTML = 'تنظیمات Firebase هنوز وارد نشده است. لطفاً فایل <bdi dir="ltr">firebase-config.js</bdi> را با اطلاعات پروژه‌ی Firebase پر کنید (راهنما در <bdi dir="ltr">README.md</bdi>).';
    loginBtn.disabled = true;
    return;
  }

  let appMod, authMod, fsMod;
  try {
    [appMod, authMod, fsMod] = await Promise.all([
      import(`${SDK}/firebase-app.js`),
      import(`${SDK}/firebase-auth.js`),
      import(`${SDK}/firebase-firestore.js`)
    ]);
  } catch (e) {
    console.error(e);
    setStatus('بارگذاری سرویس ورود ممکن نشد. اتصال اینترنت را بررسی کن و صفحه را دوباره باز کن.', true);
    return;
  }

  const { initializeApp } = appMod;
  const { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult,
          onAuthStateChanged, signOut, setPersistence, browserLocalPersistence } = authMod;
  const { initializeFirestore, getFirestore, persistentLocalCache, persistentMultipleTabManager,
          doc, getDoc, setDoc, onSnapshot, serverTimestamp } = fsMod;

  let app, auth, db;
  try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    try {
      db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
    } catch (e) {
      console.warn('Firestore offline cache unavailable, using memory cache', e);
      db = getFirestore(app);
    }
    await setPersistence(auth, browserLocalPersistence).catch(() => {});
  } catch (e) {
    console.error(e);
    setStatus('تنظیمات Firebase در firebase-config.js معتبر نیست.', true);
    return;
  }

  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  // Popup first (works on desktop and modern mobile browsers); fall back to redirect when popups are blocked.
  loginBtn.onclick = async () => {
    loginBtn.disabled = true;
    setStatus('در حال ورود…');
    try {
      await signInWithPopup(auth, provider);
    } catch (e) {
      if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment'].includes(e.code)) {
        setStatus('در حال انتقال به صفحه‌ی ورود گوگل…');
        try { await signInWithRedirect(auth, provider); return; } catch (e2) { setStatus(authErrorText(e2), true); }
      } else if (['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(e.code)) {
        setStatus('');
      } else {
        console.error(e);
        setStatus(authErrorText(e), true);
      }
      loginBtn.disabled = false;
    }
  };

  getRedirectResult(auth).catch((e) => { console.error(e); setStatus(authErrorText(e), true); });

  // ---- progress sync ----
  let current = null; // { uid, ref, unsub, timer, pending }

  async function flush() {
    if (!current || !current.pending) return;
    clearTimeout(current.timer);
    const { ref, pending } = current;
    current.pending = null;
    try {
      await setDoc(ref, { ...pending.state, clientUpdatedAt: pending.updatedAt, updatedAt: serverTimestamp(), schema: 2 });
    } catch (e) {
      console.warn('Cloud save failed (kept in local cache)', e);
    }
  }

  window.persistAppState = (state) => {
    if (!current) return;
    const s = cleanState(state);
    const updatedAt = Date.now();
    writeLocal(userKey(current.uid), s, updatedAt);
    current.pending = { state: s, updatedAt };
    clearTimeout(current.timer);
    current.timer = setTimeout(flush, SAVE_DEBOUNCE_MS);
  };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  window.addEventListener('pagehide', flush);

  window.appSignOut = async () => {
    await flush();
    if (current && current.unsub) current.unsub();
    current = null;
    await signOut(auth).catch(() => {});
  };

  async function onSignedIn(user) {
    setStatus('در حال بارگذاری پیشرفت…');
    const ref = doc(db, 'users', user.uid);
    const cached = readLocal(userKey(user.uid));
    let remote = null;
    let remoteOk = true;
    try {
      const snap = await getDoc(ref);
      if (snap.exists()) remote = keepLocalB2(snap.data(), cached);
    } catch (e) {
      console.warn('Could not read cloud progress, using local cache', e);
      remoteOk = false;
    }

    current = { uid: user.uid, ref, unsub: null, timer: null, pending: null };
    let state;
    if (remote) {
      const remoteAt = remote.clientUpdatedAt || 0;
      if (cached && cached.updatedAt > remoteAt) {
        state = cached.state;                       // newer offline changes on this device
        current.pending = { state: cleanState(state), updatedAt: cached.updatedAt };
      } else {
        state = remote;
        writeLocal(userKey(user.uid), cleanState(remote), remoteAt);
      }
    } else if (remoteOk) {
      // Nothing in Firestore yet: migrate this device's data (user cache, then pre-login/local-mode data).
      const legacy = cached || readLocal(LOCAL_KEY);
      state = legacy && hasProgress(legacy.state) ? legacy.state : null;
      if (state) current.pending = { state: cleanState(state), updatedAt: Date.now() };
    } else {
      state = cached ? cached.state : null;          // offline: use this device's cache
    }

    window.A1App.startApp(state);
    if (current.pending) flush();

    // Live updates from other devices.
    current.unsub = onSnapshot(ref, (snap) => {
      if (!current || snap.metadata.hasPendingWrites || !snap.exists()) return;
      const data = snap.data();
      const local = readLocal(userKey(current.uid));
      if ((data.clientUpdatedAt || 0) > ((local && local.updatedAt) || 0) && !current.pending) {
        writeLocal(userKey(current.uid), cleanState(data), data.clientUpdatedAt);
        window.A1App.replaceAppState(data);
      }
    }, (e) => console.warn('Live sync stopped', e));

    // Header chip (name + photo only; email is never shown)
    $('user-name').textContent = user.displayName || 'کاربر';
    const av = $('user-avatar');
    if (user.photoURL) { av.src = user.photoURL; av.classList.remove('hidden'); } else { av.classList.add('hidden'); }
    $('user-chip').classList.remove('hidden');
    setStatus('');
    showApp();
  }

  onAuthStateChanged(auth, (user) => {
    if (user) {
      onSignedIn(user);
    } else {
      $('user-chip').classList.add('hidden');
      showLogin();
      loginBtn.disabled = false;
      if (!statusEl.classList.contains('is-error')) setStatus('');
    }
  });
}

const params = new URLSearchParams(location.search);
if (params.get('local') === '1') {
  startLocalMode();
} else {
  startFirebaseMode().catch((e) => {
    console.error(e);
    setStatus('خطای غیرمنتظره در راه‌اندازی. صفحه را دوباره باز کن.', true);
  });
}
