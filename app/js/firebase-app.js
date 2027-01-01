// Firebase sign-in + cloud-synced progress for DEweg (A1 + A2 + B1 + B2 sections in one users/{uid} doc).
// No build step: Firebase modular SDK is loaded as ES modules from gstatic.
// Dev flag: add ?local=1 to the URL to skip login and use localStorage only.

import { firebaseConfig } from '../firebase-config.js?v=34';

const SDK_VERSION = '10.14.1';
const SDK = `https://www.gstatic.com/firebasejs/${SDK_VERSION}`;
const LOCAL_KEY = 'a1vocab:local';           // ?local=1 mode / pre-login data
const userKey = (uid) => `a1vocab:u:${uid}`; // per-user offline cache
const SAVE_DEBOUNCE_MS = 1500;
const REQUEST_TIMEOUT_MS = 20000;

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
    if (parsed && (parsed.knownIds || parsed.srs || parsed.a1 || parsed.a2 || parsed.b1 || parsed.b2 || parsed.grammar_a1 || parsed.grammar_a2 || parsed.grammar_b1 || parsed.grammar_b2 || parsed.grammar_c1)) return { state: parsed, updatedAt: 0 };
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
// Section protection: older cached copies of the app know nothing about newer section fields (a2, b1).
// If such a copy ever saved without a2 or b1, take that section's progress from the other source
// (this device's cache, or the cloud) instead of losing it. Returns true when any section was filled in.
function hasSec(st, k) {
  const a = st && st[k];
  return !!(a && typeof a === 'object' && ((a.cards && Object.keys(a.cards).length) || (a.done && Object.keys(a.done).length) || a.streak || a.best || (a.days && Object.keys(a.days).length)));
}
function fillNewSections(target, source) {
  let changed = false;
  for (const k of ['a2', 'b1', 'grammar_a1', 'grammar_a2', 'grammar_b1', 'grammar_b2', 'grammar_c1']) {
    if (target && !hasSec(target, k) && hasSec(source, k)) { target[k] = source[k]; changed = true; }
  }
  return changed;
}
function isPlaceholderConfig(cfg) {
  if (!cfg || typeof cfg !== 'object') return true;
  return ['apiKey', 'authDomain', 'projectId', 'appId'].some((k) => {
    const v = cfg[k];
    return !v || typeof v !== 'string' || /YOUR_|REPLACE|<|xxx/i.test(v);
  });
}

// ---------------- In-app browsers (X/Twitter, Instagram, Telegram, …) ----------------
// Google blocks sign-in inside app webviews, and Firebase's redirect flow loses its state there
// ("missing initial state"). Detect them and ask the user to open the page in Safari/Chrome.
const APP_URL = 'https://deweg.me/app/';
const ANDROID_INTENT = `intent://${APP_URL.replace(/^https:\/\//, '')}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(APP_URL)};end`;

// X (Twitter) and other apps can open links in their own embedded browser. On iOS that is often a
// WKWebView whose UA has no "Safari/" token (X iOS adds "Twitter for iPhone"); on Android it is a
// WebView whose UA contains "; wv)" (X Android adds "TwitterAndroid"). Google refuses OAuth there
// (disallowed_useragent) and Firebase reports it as e.g. auth/network-request-failed.
// iOS in-app browsers built on SFSafariViewController send the normal Safari UA and cannot be told
// apart up front; those are caught afterwards by the error handling below.
function detectInApp() {
  const ua = navigator.userAgent || '';
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const standalone = navigator.standalone === true ||
    (window.matchMedia && ['standalone', 'fullscreen', 'minimal-ui'].some((m) => window.matchMedia(`(display-mode: ${m})`).matches));
  const apps = [
    [/Twitter/i, 'توییتر (X)'],
    [/Instagram/i, 'اینستاگرام'],
    [/FBAN|FBAV|FB_IAB|FBIOS|FB4A|FB_FW/i, 'فیسبوک'],
    [/Telegram/i, 'تلگرام'],
    [/LinkedInApp/i, 'لینکدین'],
    [/\bLine\//i, 'Line'],
    [/Snapchat/i, 'اسنپ‌چت'],
    [/musical_ly|Bytedance|TikTok|BytedanceWebview/i, 'تیک‌تاک'],
    [/WhatsApp/i, 'واتس‌اپ'],
    [/Pinterest/i, 'پینترست'],
    [/MicroMessenger/i, 'وی‌چت']
  ];
  for (const [re, name] of apps) if (re.test(ua)) return { name, isIOS, isAndroid, reason: 'ua-app' };
  // Telegram can also be recognised by its injected bridge objects.
  if (window.TelegramWebviewProxy || window.TelegramWebviewProxyProto || window.TelegramWebview) {
    return { name: 'تلگرام', isIOS, isAndroid, reason: 'telegram-bridge' };
  }
  if (isAndroid && (/; wv\)/.test(ua) || /\bwv\b/.test(ua))) {
    return { name: null, isIOS, isAndroid, reason: 'android-webview' };
  }
  // iOS WKWebView: same as Safari but without the "Safari/" token. Real iOS browsers (Safari,
  // Chrome/CriOS, Firefox/FxiOS, Edge/EdgiOS, Opera/OPT) all carry "Safari/".
  if (isIOS && !standalone && !/Safari\//i.test(ua)) return { name: null, isIOS, isAndroid, reason: 'ios-wkwebview' };
  return null;
}
const inApp = detectInApp();
let embeddedSeen = !!inApp; // becomes true once we know this page runs inside an embedded browser

function cameFromSocialApp() {
  try {
    const ref = document.referrer ? new URL(document.referrer).hostname : '';
    return /(^|\.)(t\.co|x\.com|twitter\.com|instagram\.com|facebook\.com|fb\.com|linkedin\.com|lnkd\.in|t\.me|telegram\.org)$/i.test(ref);
  } catch (e) { return false; }
}
function isMobileDevice() {
  const ua = navigator.userAgent || '';
  return /iPhone|iPad|iPod|Android/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
}

function copyAppLink(btn) {
  const label = '📋 کپی لینک';
  const done = () => { btn.textContent = '✓ لینک کپی شد'; setTimeout(() => { btn.textContent = label; }, 2500); };
  const fallback = () => {
    const input = $('inapp-link');
    input.focus(); input.select(); input.setSelectionRange(0, input.value.length);
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { /* ignore */ }
    if (ok) done(); else btn.textContent = 'لینک را انتخاب کردم؛ نگه دار و Copy را بزن';
  };
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(APP_URL).then(done, fallback);
  else fallback();
}

function showInAppNotice(info, opts) {
  embeddedSeen = true;
  const ua = navigator.userAgent || '';
  info = info || inApp || {
    name: null,
    isIOS: /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1),
    isAndroid: /Android/i.test(ua)
  };
  let box = $('inapp-notice');
  if (!box) {
    box = document.createElement('div');
    box.id = 'inapp-notice';
    box.className = 'inapp-notice';
    box.setAttribute('role', 'alert');
    loginBtn.parentNode.insertBefore(box, loginBtn);
  }
  const where = info.name ? ` (مرورگر داخل ${info.name})` : '';
  const iosSteps = 'آیفون: دکمه‌ی <b>⋯</b> یا آیکون اشتراک‌گذاری (مربع با فلش ↑) را بزن و گزینه‌ی <b dir="ltr">Open in Safari</b> («باز کردن در Safari») را انتخاب کن.';
  const androidSteps = 'اندروید: دکمه‌ی «باز کردن در مرورگر» را بزن، یا از منوی <b>⋮</b> گزینه‌ی <b dir="ltr">Open in Chrome</b> («باز کردن در Chrome») را انتخاب کن.';
  const steps = info.isIOS ? [iosSteps] : info.isAndroid ? [androidSteps] : [iosSteps, androidSteps];
  // «باز کردن در مرورگر»: on Android an intent:// link jumps to Chrome (falls back to the plain URL
  // when Chrome is missing). iOS gives a page no way to leave an in-app browser, so there the
  // button shows the ⋯ / share-menu steps and copies the link.
  const openBtn = info.isAndroid
    ? `<a class="btn btn-primary inapp-open" id="inapp-open" href="${ANDROID_INTENT}">🌐 باز کردن در مرورگر</a>`
    : `<button type="button" class="btn btn-primary inapp-open" id="inapp-open">🌐 باز کردن در مرورگر</button>`;
  box.innerHTML = `
    <p class="inapp-title">ورود با گوگل داخل مرورگر این اپ کار نمی‌کند.</p>
    <p class="inapp-text">لطفاً صفحه را در Safari یا Chrome باز کن${where}.</p>
    <ol class="inapp-steps">${steps.map((x) => `<li>${x}</li>`).join('')}<li>یا «کپی لینک» را بزن و لینک را در Safari یا Chrome باز کن.</li></ol>
    <div class="inapp-actions">
      ${openBtn}
      <button type="button" id="inapp-copy" class="btn btn-white">📋 کپی لینک</button>
    </div>
    <p class="inapp-ios-hint hidden" id="inapp-ios-hint">از منوی <b>⋯</b> (یا آیکون اشتراک‌گذاری) گزینه‌ی <b dir="ltr">Open in Safari</b> را بزن. لینک هم برایت کپی شد؛ اگر این گزینه نبود، Safari را باز کن و لینک را در نوار آدرس بچسبان.</p>
    <div class="inapp-link-row">
      <input id="inapp-link" class="inapp-link" dir="ltr" readonly value="${APP_URL}" aria-label="لینک DEWeg">
    </div>`;
  $('inapp-copy').onclick = () => copyAppLink($('inapp-copy'));
  $('inapp-link').onclick = (e) => e.target.select();
  if (!info.isAndroid) {
    $('inapp-open').onclick = () => {
      const hint = $('inapp-ios-hint');
      hint.classList.remove('hidden');
      copyAppLink($('inapp-copy'));
    };
  }
  // Google sign-in cannot work here, so its button no longer starts it (see loginBtn.onclick).
  loginBtn.classList.add('hidden');
  loginBtn.disabled = true;
  setStatus('');
  if (opts && opts.scroll) box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

// ---------------- Local-only dev mode (?local=1) ----------------
function startLocalMode() {
  const banner = document.createElement('div');
  banner.className = 'local-mode-banner';
  banner.textContent = 'حالت آزمایشی محلی (?local=1): بدون ورود، پیشرفت فقط در همین مرورگر ذخیره می‌شود.';
  appRoot.prepend(banner);
  const saved = readLocal(LOCAL_KEY);
  window.persistAppState = (state) => writeLocal(LOCAL_KEY, cleanState(state), Date.now());
  // Tutoring requests in test mode: kept in this browser only (nothing is sent).
  window.DEwegRequests = {
    defaultName: () => '',
    submit: async (d) => {
      const KEY = 'deweg:requests:local';
      let list = [];
      try { list = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { list = []; }
      list.push({ ...d, createdAt: Date.now(), status: 'new', local: true });
      try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { /* ignore */ }
      return { ok: true, local: true };
    }
  };
  window.DEwegCommunity = {
    submit: async (d) => {
      const KEY = 'deweg:community:local';
      let list = [];
      try { list = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { list = []; }
      list.push({ ...d, createdAt: Date.now(), local: true });
      try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { /* ignore */ }
      return { ok: true, local: true };
    }
  };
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
          doc, getDoc, setDoc, onSnapshot, serverTimestamp, collection } = fsMod;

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

  // Popup first (desktop, iPhone Safari, Android Chrome). Redirect only as a fallback when popups are
  // blocked, and never inside in-app browsers (redirect state gets lost there).
  const NOTICE_CODES = ['auth/operation-not-supported-in-this-environment', 'auth/web-storage-unsupported',
    'auth/missing-initial-state', 'auth/internal-error', 'auth/network-request-failed'];
  const sameOriginAuth = firebaseConfig.authDomain === location.hostname;
  const setAuthBusy = (busy) => { window.__dewegAuthBusy = !!busy; };

  async function continueWithRedirect() {
    setAuthBusy(true);
    loginBtn.disabled = true;
    setStatus('در حال انتقال به صفحه‌ی ورود گوگل…');
    try {
      await signInWithRedirect(auth, provider);
    } catch (e2) {
      setAuthBusy(false);
      setStatus(authErrorText(e2), true);
      loginBtn.disabled = false;
    }
  }

  function showPopupHint(show) {
    let box = document.getElementById('popup-hint');
    if (!show) {
      if (box) box.remove();
      return;
    }
    if (box) return;
    box = document.createElement('div');
    box.id = 'popup-hint';
    box.className = 'login-status';
    box.style.marginTop = '8px';
    if (sameOriginAuth) {
      box.innerHTML = '<p style="margin:0 0 8px">اگر پنجره‌ی ورود گوگل را نمی‌بینی یا کند باز می‌شود، می‌توانی ورود را در همین صفحه ادامه بدهی.</p>';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-white';
      btn.textContent = 'ادامه ورود در همین صفحه';
      btn.onclick = () => continueWithRedirect();
      box.appendChild(btn);
    } else {
      box.innerHTML = '<p style="margin:0 0 8px">اگر پنجره‌ی ورود گوگل باز است، پس از انتخاب حساب کمی صبر کن تا خودکار وارد شوی. اگر پنجره بسته شده یا باز نشده، دوباره امتحان کن.</p>';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-white';
      btn.textContent = 'تلاش مجدد';
      btn.onclick = () => {
        setAuthBusy(false);
        showPopupHint(false);
        setStatus('');
        loginBtn.disabled = false;
      };
      box.appendChild(btn);
    }
    statusEl.parentNode.insertBefore(box, statusEl.nextSibling);
  }

  // Error codes that, inside an embedded browser, mean "Google sign-in can't run here" rather
  // than a real connection problem (Firebase reports Google's refusal / blocked storage this way).
  const EMBEDDED_FAIL_CODES = ['auth/network-request-failed', 'auth/web-storage-unsupported',
    'auth/operation-not-supported-in-this-environment', 'auth/popup-blocked', 'auth/missing-initial-state'];
  function embeddedFailure(code, e) {
    if (!EMBEDDED_FAIL_CODES.includes(code)) return false;
    if (inApp || embeddedSeen || cameFromSocialApp()) return true;
    if (/disallowed_useragent|webview|initial state|sessionStorage/i.test((e && e.message) || '')) return true;
    // X on iOS can open links in SFSafariViewController, whose UA is identical to Safari's, so it
    // can't be detected up front. On a phone/tablet a storage/network failure during Google sign-in
    // is far more often an in-app browser than an outage, so show the open-in-browser help there.
    // Desktop keeps the normal messages (and the popup-blocked -> redirect fallback).
    if (code === 'auth/popup-blocked') return false; // keep the popup-blocked -> redirect fallback elsewhere
    return isMobileDevice();
  }

  loginBtn.onclick = async () => {
    if (inApp || embeddedSeen) { showInAppNotice(null, { scroll: true }); return; } // never start Google sign-in inside an in-app browser
    loginBtn.disabled = true;
    setAuthBusy(true);
    setStatus('در حال ورود…');
    showPopupHint(false);
    const hintTimer = setTimeout(() => { if (!auth.currentUser) showPopupHint(true); }, 15000);
    try {
      await signInWithPopup(auth, provider); // must be the first await so the popup counts as a user tap
      clearTimeout(hintTimer);
      showPopupHint(false);
      setAuthBusy(false);
    } catch (e) {
      clearTimeout(hintTimer);
      showPopupHint(false);
      const code = (e && e.code) || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setStatus('');
      } else if (inApp || embeddedFailure(code, e)) {
        setStatus('');
        showInAppNotice(null, { scroll: true });
      } else if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        await continueWithRedirect();
        return;
      } else if (NOTICE_CODES.includes(code) && code !== 'auth/network-request-failed' && code !== 'auth/internal-error') {
        setStatus('');
        showInAppNotice();
      } else {
        console.error(e);
        setStatus(authErrorText(e), true);
      }
      setAuthBusy(false);
      loginBtn.disabled = false;
    }
  };

  getRedirectResult(auth).catch((e) => {
    console.warn('Redirect sign-in failed', e);
    const code = (e && e.code) || '';
    if (inApp || embeddedFailure(code, e) || ['auth/missing-initial-state', 'auth/web-storage-unsupported', 'auth/operation-not-supported-in-this-environment'].includes(code)
        || /initial state|sessionStorage/i.test((e && e.message) || '')) {
      setStatus('');
      showInAppNotice();
    } else {
      setStatus(authErrorText(e), true);
    }
  });

  // ---- progress sync ----
  let current = null; // { uid, ref, unsub, timer, pending }

  async function flush() {
    if (!current || !current.pending) return;
    clearTimeout(current.timer);
    const { ref, pending } = current;
    current.pending = null;
    try {
      const data = { ...pending.state, clientUpdatedAt: pending.updatedAt, updatedAt: serverTimestamp(), schema: 2 };
      // mergeFields: replace exactly the fields we send and leave any other field (e.g. a2 when this
      // device has no A2 progress yet) untouched in the cloud doc.
      await setDoc(ref, data, { mergeFields: Object.keys(data) });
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

  // ---- tutoring / consultation requests (form on the section picker) ----
  // requests/{autoId}: create-only for the signed-in user (see firestore.rules); nobody can read them back from the app.
  window.DEwegRequests = {
    defaultName: () => (auth.currentUser && auth.currentUser.displayName) || '',
    submit: async (d) => {
      const user = auth.currentUser;
      if (!user) return { ok: false, error: 'auth' };
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return { ok: false, error: 'network' };
      const reqRef = doc(collection(db, 'requests'));
      const write = setDoc(reqRef, {
        uid: user.uid, email: user.email || '',
        name: d.name, contact: d.contact, type: d.type, level: d.level, goal: d.goal, goalText: d.goalText || '',
        timeOfDay: d.timeOfDay, days: d.days, notes: d.notes || '',
        createdAt: serverTimestamp(), status: 'new'
      });
      let timer;
      try {
        await Promise.race([write, new Promise((_, rej) => { timer = setTimeout(() => rej(Object.assign(new Error('timeout'), { code: 'timeout' })), REQUEST_TIMEOUT_MS); })]);
        return { ok: true, id: reqRef.id };
      } catch (e) {
        console.warn('Request save failed', e);
        const code = (e && e.code) || '';
        if (code === 'permission-denied') return { ok: false, error: 'invalid' };
        if (code === 'timeout' || code === 'unavailable' || code === 'deadline-exceeded') return { ok: false, error: 'network' };
        return { ok: false, error: 'unknown' };
      } finally { clearTimeout(timer); }
    }
  };

  // ---- Telegram community signup (home page + sign-in screen) ----
  // community/{autoId}: create-only, also for visitors who are not signed in (see firestore.rules).
  window.DEwegCommunity = {
    submit: async (d) => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return { ok: false, error: 'network' };
      const user = auth.currentUser;
      const ref = doc(collection(db, 'community'));
      const write = setDoc(ref, {
        telegram: d.telegram, level: d.level,
        uid: user ? user.uid : '', email: (user && user.email) || '',
        displayName: user ? String(user.displayName || '').slice(0, 120) : '',
        source: d.source === 'login' ? 'login' : 'home',
        createdAt: serverTimestamp()
      });
      let timer;
      try {
        await Promise.race([write, new Promise((_, rej) => { timer = setTimeout(() => rej(Object.assign(new Error('timeout'), { code: 'timeout' })), REQUEST_TIMEOUT_MS); })]);
        return { ok: true, id: ref.id };
      } catch (e) {
        console.warn('Community save failed', e);
        const code = (e && e.code) || '';
        if (code === 'permission-denied') return { ok: false, error: 'invalid' };
        if (code === 'timeout' || code === 'unavailable' || code === 'deadline-exceeded') return { ok: false, error: 'network' };
        return { ok: false, error: 'unknown' };
      } finally { clearTimeout(timer); }
    }
  };

  async function onSignedIn(user) {
    setAuthBusy(false);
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
        state = { ...cached.state };                // newer offline changes on this device
        fillNewSections(state, remote);             // cache written by an old app copy may miss a2/b1
        current.pending = { state: cleanState(state), updatedAt: cached.updatedAt };
      } else {
        state = { ...remote };
        if (fillNewSections(state, cached && cached.state)) {
          current.pending = { state: cleanState(state), updatedAt: Date.now() }; // restore a2/b1 in the cloud
        }
        writeLocal(userKey(user.uid), cleanState(state), current.pending ? current.pending.updatedAt : remoteAt);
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
      const data = { ...snap.data() };
      const local = readLocal(userKey(current.uid));
      if ((data.clientUpdatedAt || 0) > ((local && local.updatedAt) || 0) && !current.pending) {
        const restored = fillNewSections(data, local && local.state);
        writeLocal(userKey(current.uid), cleanState(data), data.clientUpdatedAt);
        window.A1App.replaceAppState(data);
        if (restored) window.persistAppState(window.A1App.getAppState()); // push a2/b1 back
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
      if (embeddedSeen) { loginBtn.disabled = true; loginBtn.classList.add('hidden'); }
      else loginBtn.disabled = false;
      if (!statusEl.classList.contains('is-error')) setStatus('');
    }
  });
}

const params = new URLSearchParams(location.search);
if (params.get('local') === '1') {
  startLocalMode();
} else {
  if (inApp) {
    showInAppNotice(inApp);
    // Google sign-in is blocked in in-app browsers (e.g. X), so put the community signup first there.
    const community = $('community-login');
    if (community) loginScreen.prepend(community);
  }
  startFirebaseMode().catch((e) => {
    console.error(e);
    setStatus('خطای غیرمنتظره در راه‌اندازی. صفحه را دوباره باز کن.', true);
  });
}
