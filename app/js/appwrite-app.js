// Appwrite sign-in + cloud-synced progress for DEWeg (A1 + A2 + B1 + B2 + grammar sections in one users/{uid} doc).
// Self-hosted Appwrite Web SDK (./appwrite.js): zero CDN or Google API requests from the browser.
// Dev flag: add ?local=1 to the URL to skip login and use localStorage only.

import { Client, Account, Databases, ID, Permission, Role, OAuthProvider } from './appwrite.js?v=40';

const APPWRITE_ENDPOINT = 'https://fra.cloud.appwrite.io/v1';
const APPWRITE_PROJECT = '6b380a15000f3e5aea1a';
const DB_ID = 'deweg';

const LOCAL_KEY = 'a1vocab:local';           // ?local=1 mode / pre-login data
const CACHED_USER_KEY = 'deweg:user';        // cached profile for offline resume
const userKey = (uid) => `a1vocab:u:${uid}`; // per-user offline cache
const SAVE_DEBOUNCE_MS = 1500;
const REQUEST_TIMEOUT_MS = 20000;

const $ = (id) => document.getElementById(id);
const loginScreen = $('login-screen');
const appRoot = $('app-root');
const loginBtn = $('google-login-btn');
const statusEl = $('login-status');

const APP_VERSION = 'v40';

function setStatus(text, isError = false, errorCode = '') {
  statusEl.textContent = text || '';
  statusEl.classList.toggle('is-error', !!isError);
  if (isError && errorCode) {
    const detail = document.createElement('small');
    detail.style.cssText = 'display:block;margin-top:4px;font-size:0.75rem;opacity:0.8;overflow-wrap:anywhere;';
    const code = document.createElement('bdi');
    code.dir = 'ltr';
    code.textContent = errorCode + ' · ' + APP_VERSION;
    detail.append('کد خطا: ', code);
    statusEl.appendChild(detail);
  }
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
    if (parsed && parsed.state) return parsed;
    if (parsed && (parsed.knownIds || parsed.srs || parsed.a1 || parsed.a2 || parsed.b1 || parsed.b2 || parsed.grammar_a1 || parsed.grammar_a2 || parsed.grammar_b1 || parsed.grammar_b2 || parsed.grammar_c1)) return { state: parsed, updatedAt: 0 };
  } catch (e) { /* ignore */ }
  return null;
}
function writeLocal(key, state, updatedAt) {
  try { localStorage.setItem(key, JSON.stringify({ state, updatedAt })); } catch (e) { /* quota / private mode */ }
}
function readCachedUser() {
  try {
    const raw = localStorage.getItem(CACHED_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}
function writeCachedUser(u) {
  try {
    if (u) localStorage.setItem(CACHED_USER_KEY, JSON.stringify({
      $id: u.$id, name: u.name || '', email: u.email || '',
      prefs: { photoURL: (u.prefs && u.prefs.photoURL) || '' }
    }));
    else localStorage.removeItem(CACHED_USER_KEY);
  } catch (e) { /* ignore */ }
}
function hasProgress(state) {
  return window.A1App.hasProgress(state);
}
function cleanState(s) {
  return window.A1App.toCloud(s);
}
function keepLocalB2(remote, cached) {
  if (!remote || remote.v === 2 || remote.a1 || remote.b2) return remote;
  const c = cached && cached.state;
  if (!c || !c.b2 || !hasProgress({ v: 2, b2: c.b2 })) return remote;
  return { ...window.A1App.toCloud(remote), b2: c.b2 };
}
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

// ---------------- In-app browsers (X/Twitter, Instagram, Telegram, …) ----------------
// Google blocks OAuth sign-in inside embedded webviews. Detect them and ask the user to open Safari/Chrome.
const APP_URL = 'https://deweg.me/app/';
function detectInApp() {
  const ua = navigator.userAgent || '';
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const standalone = navigator.standalone === true ||
    (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  const apps = [
    [/Twitter/i, 'توییتر (X)'], [/Instagram/i, 'اینستاگرام'], [/FBAN|FBAV|FB_IAB|FBIOS|FB4A/i, 'فیسبوک'],
    [/Telegram/i, 'تلگرام'], [/LinkedInApp/i, 'لینکدین'], [/\bLine\//i, 'Line'], [/Snapchat/i, 'اسنپ‌چت'],
    [/musical_ly|Bytedance|TikTok|BytedanceWebview/i, 'تیک‌تاک'], [/WhatsApp/i, 'واتس‌اپ']
  ];
  for (const [re, name] of apps) if (re.test(ua)) return { name, isIOS, isAndroid };
  if (isAndroid && /; wv\)/.test(ua)) return { name: null, isIOS, isAndroid };
  if (isIOS && !standalone && !/Safari\//i.test(ua)) return { name: null, isIOS, isAndroid };
  return null;
}
const inApp = detectInApp();

function copyAppLink(btn) {
  const done = () => { btn.textContent = '✓ لینک کپی شد'; setTimeout(() => { btn.textContent = '📋 کپی لینک'; }, 2500); };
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

function showInAppNotice(info) {
  info = info || inApp || { name: null, isIOS: /iPhone|iPad|iPod/i.test(navigator.userAgent), isAndroid: /Android/i.test(navigator.userAgent) };
  let box = $('inapp-notice');
  if (!box) {
    box = document.createElement('div');
    box.id = 'inapp-notice';
    box.className = 'inapp-notice';
    box.setAttribute('role', 'alert');
    loginBtn.parentNode.insertBefore(box, loginBtn);
  }
  const where = info.name ? `مرورگر داخل ${info.name}` : 'مرورگر داخل این برنامه';
  const iosSteps = 'آیفون: دکمه‌ی <b>⋯</b> یا آیکون اشتراک‌گذاری (مربع با فلش) را بزن و <b dir="ltr">Open in Safari</b> یا «باز کردن در مرورگر» را انتخاب کن.';
  const androidSteps = 'اندروید: دکمه‌ی <b>⋮</b> را بزن و <b dir="ltr">Open in Chrome</b> یا «باز کردن در مرورگر» را انتخاب کن.';
  const steps = info.isIOS ? [iosSteps] : info.isAndroid ? [androidSteps] : [iosSteps, androidSteps];
  box.innerHTML = `
    <p class="inapp-title">برای ورود با گوگل، این صفحه را در Safari یا Chrome باز کن.</p>
    <p class="inapp-text">${where} اجازه‌ی ورود با گوگل نمی‌دهد.</p>
    <ol class="inapp-steps">${steps.map((x) => `<li>${x}</li>`).join('')}<li>یا لینک را کپی کن و در Safari یا Chrome باز کن.</li></ol>
    <div class="inapp-link-row">
      <input id="inapp-link" class="inapp-link" dir="ltr" readonly value="${APP_URL}" aria-label="لینک DEWeg">
      <button type="button" id="inapp-copy" class="btn btn-primary">📋 کپی لینک</button>
    </div>
    ${info.isAndroid ? `<a class="btn btn-white inapp-chrome" href="intent://${APP_URL.replace(/^https:\/\//, '')}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(APP_URL)};end">باز کردن در Chrome</a>` : ''}`;
  $('inapp-copy').onclick = () => copyAppLink($('inapp-copy'));
  $('inapp-link').onclick = (e) => e.target.select();
  loginBtn.classList.add('btn-google-secondary');
  const label = loginBtn.querySelector('span');
  if (label) label.textContent = 'باز هم در همین‌جا امتحان کن';
}

// ---------------- Local-only dev mode (?local=1) ----------------
function startLocalMode() {
  const banner = document.createElement('div');
  banner.className = 'local-mode-banner';
  banner.textContent = 'حالت آزمایشی محلی (?local=1): بدون ورود، پیشرفت فقط در همین مرورگر ذخیره می‌شود.';
  appRoot.prepend(banner);
  const saved = readLocal(LOCAL_KEY);
  window.persistAppState = (state) => writeLocal(LOCAL_KEY, cleanState(state), Date.now());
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

// ---------------- Appwrite mode ----------------
function errCode(e) {
  if (!e) return 'error';
  if (e.type) return String(e.type);
  if (e.code) return String(e.code);
  if (e.name === 'TypeError') return 'network-error';
  return 'error';
}
function isNetworkError(e) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  if (!e) return false;
  return !e.code && (e.name === 'TypeError' || /fetch|network|failed/i.test(String(e.message || '')));
}
function authErrorText(e) {
  if (isNetworkError(e)) return 'اتصال اینترنت برقرار نیست. دوباره امتحان کن.';
  const t = e && e.type;
  if (t === 'general_rate_limit_exceeded') return 'تعداد تلاش‌ها زیاد بود. کمی بعد دوباره امتحان کن.';
  if (t === 'user_invalid_token') return 'زمان ورود تمام شد. دوباره روی «ورود با گوگل» بزن.';
  return 'ورود انجام نشد. دوباره امتحان کن.';
}

async function startAppwriteMode() {
  const client = new Client()
    .setEndpoint(APPWRITE_ENDPOINT)
    .setProject(APPWRITE_PROJECT);
  const account = new Account(client);
  const databases = new Databases(client);

  let currentUser = null;
  let current = null; // { uid, docExists, unsub, timer, pending }

  // Single minimal OAuth path: Appwrite OAuth2 token flow (works on Safari/iOS without third-party cookies).
  const callbackBase = location.origin === 'https://deweg.me'
    ? 'https://deweg.me/app/'
    : new URL('./', location.href).href;

  loginBtn.onclick = () => {
    loginBtn.disabled = true;
    setStatus('در حال انتقال به صفحه‌ی ورود گوگل…');
    try {
      account.createOAuth2Token(
        OAuthProvider.Google,
        callbackBase,
        callbackBase + '?auth=failed'
      );
    } catch (e) {
      console.error(e);
      setStatus(authErrorText(e), true, errCode(e));
      loginBtn.disabled = false;
    }
  };

  // ---- progress sync ----
  async function saveDoc(uid, data) {
    const perms = [
      Permission.read(Role.user(uid)),
      Permission.update(Role.user(uid)),
      Permission.delete(Role.user(uid))
    ];
    if (current && current.docExists) {
      try {
        await databases.updateDocument(DB_ID, 'users', uid, data);
        return;
      } catch (e) {
        if (e && e.code !== 404) throw e;
      }
    }
    try {
      await databases.createDocument(DB_ID, 'users', uid, data, perms);
      if (current) current.docExists = true;
    } catch (e) {
      if (e && e.code === 409) {
        if (current) current.docExists = true;
        await databases.updateDocument(DB_ID, 'users', uid, data);
      } else {
        throw e;
      }
    }
  }

  async function flush() {
    if (!current || !current.pending) return;
    clearTimeout(current.timer);
    const { uid, pending } = current;
    current.pending = null;
    try {
      const payload = { ...pending.state, clientUpdatedAt: pending.updatedAt, schema: 2 };
      await saveDoc(uid, {
        state: JSON.stringify(payload),
        clientUpdatedAt: pending.updatedAt,
        schema: 2
      });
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
    if (current && current.unsub) { try { current.unsub(); } catch (e) { /* ignore */ } }
    current = null;
    currentUser = null;
    writeCachedUser(null);
    await account.deleteSession('current').catch(() => {});
    $('user-chip').classList.add('hidden');
    showLogin();
    loginBtn.disabled = false;
    setStatus('');
  };

  // ---- tutoring / consultation requests (form on the section picker) ----
  window.DEwegRequests = {
    defaultName: () => (currentUser && currentUser.name) || '',
    submit: async (d) => {
      if (!currentUser) return { ok: false, error: 'auth' };
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return { ok: false, error: 'network' };
      const write = databases.createDocument(DB_ID, 'requests', ID.unique(), {
        uid: currentUser.$id,
        email: currentUser.email || '',
        name: String(d.name || '').slice(0, 80),
        contact: String(d.contact || '').slice(0, 80),
        type: d.type,
        level: d.level,
        goal: d.goal,
        goalText: String(d.goalText || '').slice(0, 500),
        timeOfDay: d.timeOfDay,
        days: d.days,
        notes: String(d.notes || '').slice(0, 1000),
        createdAt: new Date().toISOString(),
        status: 'new'
      });
      let timer;
      try {
        const doc = await Promise.race([
          write,
          new Promise((_, rej) => { timer = setTimeout(() => rej(Object.assign(new Error('timeout'), { type: 'timeout' })), REQUEST_TIMEOUT_MS); })
        ]);
        return { ok: true, id: doc.$id };
      } catch (e) {
        console.warn('Request save failed', e);
        if (e && e.code === 400) return { ok: false, error: 'invalid' };
        if (e && (e.code === 401 || e.code === 403)) return { ok: false, error: 'auth' };
        if ((e && e.type === 'timeout') || isNetworkError(e)) return { ok: false, error: 'network' };
        return { ok: false, error: 'unknown' };
      } finally { clearTimeout(timer); }
    }
  };

  // ---- Telegram community signup (home page + sign-in screen; guests allowed) ----
  window.DEwegCommunity = {
    submit: async (d) => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return { ok: false, error: 'network' };
      const write = databases.createDocument(DB_ID, 'community', ID.unique(), {
        telegram: String(d.telegram || '').slice(0, 120),
        level: String(d.level || '').slice(0, 40),
        uid: currentUser ? currentUser.$id : '',
        email: (currentUser && currentUser.email) || '',
        displayName: currentUser ? String(currentUser.name || '').slice(0, 120) : '',
        source: d.source === 'login' ? 'login' : 'home',
        createdAt: new Date().toISOString(),
        status: 'new'
      });
      let timer;
      try {
        const doc = await Promise.race([
          write,
          new Promise((_, rej) => { timer = setTimeout(() => rej(Object.assign(new Error('timeout'), { type: 'timeout' })), REQUEST_TIMEOUT_MS); })
        ]);
        return { ok: true, id: doc.$id };
      } catch (e) {
        console.warn('Community save failed', e);
        if (e && e.code === 400) return { ok: false, error: 'invalid' };
        if ((e && e.type === 'timeout') || isNetworkError(e)) return { ok: false, error: 'network' };
        return { ok: false, error: 'unknown' };
      } finally { clearTimeout(timer); }
    }
  };

  function parseDocState(doc) {
    if (!doc || !doc.state) return null;
    try {
      const parsed = JSON.parse(doc.state);
      if (parsed && typeof parsed === 'object') {
        if (!parsed.clientUpdatedAt && doc.clientUpdatedAt) parsed.clientUpdatedAt = doc.clientUpdatedAt;
        return parsed;
      }
    } catch (e) { console.warn('Could not parse progress state', e); }
    return null;
  }

  async function onSignedIn(user, offlineFallback = false) {
    currentUser = user;
    if (!offlineFallback) writeCachedUser(user);
    setStatus('در حال بارگذاری پیشرفت…');
    const uid = user.$id;
    const cached = readLocal(userKey(uid));
    let remote = null;
    let remoteOk = !offlineFallback;
    let docExists = false;

    if (!offlineFallback) {
      try {
        const doc = await databases.getDocument(DB_ID, 'users', uid);
        docExists = true;
        const parsed = parseDocState(doc);
        if (parsed) remote = keepLocalB2(parsed, cached);
      } catch (e) {
        if (e && e.code === 404) {
          docExists = false;
        } else {
          console.warn('Could not read cloud progress, using local cache', e);
          remoteOk = false;
        }
      }
    }

    current = { uid, docExists, unsub: null, timer: null, pending: null };
    let state;
    if (remote) {
      const remoteAt = remote.clientUpdatedAt || 0;
      if (cached && cached.updatedAt > remoteAt) {
        state = { ...cached.state };
        fillNewSections(state, remote);
        current.pending = { state: cleanState(state), updatedAt: cached.updatedAt };
      } else {
        state = { ...remote };
        if (fillNewSections(state, cached && cached.state)) {
          current.pending = { state: cleanState(state), updatedAt: Date.now() };
        }
        writeLocal(userKey(uid), cleanState(state), current.pending ? current.pending.updatedAt : remoteAt);
      }
    } else if (remoteOk) {
      const legacy = cached || readLocal(LOCAL_KEY);
      state = legacy && hasProgress(legacy.state) ? legacy.state : null;
      if (state) current.pending = { state: cleanState(state), updatedAt: Date.now() };
    } else {
      state = cached ? cached.state : null;
    }

    window.A1App.startApp(state);
    if (current.pending && !offlineFallback) flush();

    // Live updates from other devices.
    if (!offlineFallback) {
      try {
        const channel = `databases.${DB_ID}.collections.users.documents.${uid}`;
        current.unsub = client.subscribe(channel, (ev) => {
          if (!current || current.pending || !ev || !ev.payload) return;
          const data = parseDocState(ev.payload);
          if (!data) return;
          const local = readLocal(userKey(current.uid));
          if ((data.clientUpdatedAt || 0) > ((local && local.updatedAt) || 0)) {
            const restored = fillNewSections(data, local && local.state);
            writeLocal(userKey(current.uid), cleanState(data), data.clientUpdatedAt);
            window.A1App.replaceAppState(data);
            if (restored) window.persistAppState(window.A1App.getAppState());
          }
        });
      } catch (e) { console.warn('Live sync unavailable', e); }
    }

    // Header chip (name + photo only; email is never shown)
    $('user-name').textContent = user.name || 'کاربر';
    const av = $('user-avatar');
    const photoURL = user.prefs && user.prefs.photoURL;
    if (photoURL) { av.src = photoURL; av.classList.remove('hidden'); } else { av.classList.add('hidden'); }
    $('user-chip').classList.remove('hidden');
    setStatus('');
    showApp();
  }

  // ---- OAuth callback handling ----
  const urlParams = new URLSearchParams(location.search);
  const tokenId = urlParams.get('tokenId') || urlParams.get('userId');
  const secret = urlParams.get('secret');
  const authFlag = urlParams.get('auth');

  if (tokenId || secret || authFlag) {
    urlParams.delete('tokenId');
    urlParams.delete('userId');
    urlParams.delete('secret');
    urlParams.delete('auth');
    const clean = location.pathname + (urlParams.toString() ? '?' + urlParams.toString() : '') + location.hash;
    history.replaceState(null, '', clean);
  }

  if (tokenId && secret) {
    loginBtn.disabled = true;
    setStatus('در حال ورود…');
    try {
      await account.createSession(tokenId, secret);
    } catch (e) {
      if (!(e && e.type === 'user_session_already_exists')) {
        console.error('OAuth session creation failed', e);
        setStatus(authErrorText(e), true, errCode(e));
        loginBtn.disabled = false;
        showLogin();
        return;
      }
    }
  } else if (authFlag === 'failed') {
    setStatus('ورود با گوگل کامل نشد. دوباره امتحان کن.', true, 'oauth-failed');
  }

  // ---- Check current session ----
  try {
    const user = await account.get();
    await onSignedIn(user);
  } catch (e) {
    if (isNetworkError(e)) {
      const cachedUser = readCachedUser();
      if (cachedUser && cachedUser.$id) {
        await onSignedIn(cachedUser, true);
        return;
      }
    } else if (e && (e.code === 401 || e.type === 'general_unauthorized_scope' || e.type === 'user_unauthorized')) {
      writeCachedUser(null);
    }
    $('user-chip').classList.add('hidden');
    showLogin();
    loginBtn.disabled = false;
    if (!statusEl.classList.contains('is-error')) setStatus('');
  }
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
  startAppwriteMode().catch((e) => {
    console.error(e);
    setStatus('خطای غیرمنتظره در راه‌اندازی. صفحه را دوباره باز کن.', true, errCode(e));
    loginBtn.disabled = false;
  });
}
