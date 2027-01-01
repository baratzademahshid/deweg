// DEweg app logic: four sections (A1, A2, B1, B2), shared spaced-repetition engine.
// Data: THEMES + RAW_WORDS (js/words.js, A1), A2_THEMES + A2_ROWS (js/words-a2.js),
// B1_THEMES + B1_ROWS (js/words-b1.js) and B2_LEKTIONEN + B2_ROWS (js/words-b2.js).
// Progress is one object { v:2, lastSection, a1:{...}, a2:{...}, b1:{...}, b2:{...} } saved by js/firebase-app.js
// to Firestore users/{uid}. Word IDs are stable: A1 = line number in RAW_WORDS, A2 = a2-<pos 4 digits>,
// B1 = b1-<pos 4 digits>, B2 = b2-L<n>-<pos>.

// ---------------- Data: each level is loaded only when its vocabulary is opened ----------------
let A1_WORDS = [], A2_WORDS = [], B1_WORDS = [], B2_WORDS = [];
const B2_THEME_TITLES = {};

// Generated from the vocabulary files so home statistics don't need to download them.
const VOCAB_COUNTS = {"a1":778,"a2":1391,"b1":3193,"b2":1961};
const B2_LESSON_COUNTS = {"1":153,"2":201,"3":182,"4":167,"5":143,"6":141,"7":199,"8":164,"9":156,"10":143,"11":168,"12":144};

function isVocabId(key, id) {
  id = String(id);
  if (key === 'a1') {
    const n = Number(id);
    return Number.isInteger(n) && n >= 1 && n <= VOCAB_COUNTS.a1 && id === String(n);
  }
  if (key === 'a2' || key === 'b1') {
    if (!id.startsWith(key + '-')) return false;
    const n = Number(id.slice(3));
    return Number.isInteger(n) && n >= 1 && n <= VOCAB_COUNTS[key] && id === key + '-' + String(n).padStart(4, '0');
  }
  if (key === 'b2') {
    const m = /^b2-L([0-9]+)-([0-9]+)$/.exec(id);
    if (!m) return false;
    const n = Number(m[2]);
    return Object.prototype.hasOwnProperty.call(B2_LESSON_COUNTS, m[1]) && n >= 1 && n <= B2_LESSON_COUNTS[m[1]] &&
      id === 'b2-L' + m[1] + '-' + String(n).padStart(3, '0');
  }
  return false;
}

const VOCAB_LOADERS = {
  a1: {
    src: 'js/words.js?v=32',
    build() {
      A1_WORDS = RAW_WORDS.trim().split('\n').map((line, idx) => {
        const p = line.split('|');
        const themeObj = THEMES.find(t => t.num === p[0]) || THEMES[0];
        return {
          id: String(idx + 1), sec: 'a1', group: p[0], theme: null,
          meta: themeObj.id,
          word: p[1] || '', meaning: p[2] || '',
          extraLabel: 'Plural', extra: p[3] || '', syn: '',
          beispiel: p[4] || '', tarjomeh: p[5] || ''
        };
      });
      return { words: A1_WORDS, groups: THEMES.map(t => ({ key: t.num, tag: `تم ${t.num}`, emoji: t.emoji, de: t.id, fa: t.fa, themes: null })) };
    }
  },
  a2: {
    src: 'js/words-a2.js?v=32',
    build() {
      A2_WORDS = A2_ROWS.map((r, i) => ({
        id: `a2-${String(i + 1).padStart(4, '0')}`, sec: 'a2', group: r[0], theme: r[1],
        meta: `${r[0]} ${(A2_THEMES.find(t => t.key === r[0]) || {}).de || ''} · ${r[1]}`,
        word: r[2], meaning: r[3], extraLabel: 'Plural', extra: r[4], syn: '',
        beispiel: r[5], tarjomeh: r[6]
      }));
      return { words: A2_WORDS, groups: A2_THEMES.map(t => ({ key: t.key, tag: `تم ${t.key}`, emoji: t.emoji, de: t.de, fa: t.fa, themes: t.themes })) };
    }
  },
  b1: {
    src: 'js/words-b1.js?v=32',
    build() {
      B1_WORDS = B1_ROWS.map((r, i) => ({
        id: `b1-${String(i + 1).padStart(4, '0')}`, sec: 'b1', group: r[0], theme: r[1] || null,
        meta: `${r[0]} ${(B1_THEMES.find(t => t.key === r[0]) || {}).de || ''}${r[1] ? ' · ' + r[1] : ''}`,
        word: r[2], meaning: r[3], extraLabel: 'Plural', extra: r[4], syn: r[5] || '',
        beispiel: r[6], tarjomeh: r[7]
      }));
      return { words: B1_WORDS, groups: B1_THEMES.map(t => ({ key: t.key, tag: `تم ${t.key}`, emoji: t.emoji, de: t.de, fa: t.fa, themes: t.themes })) };
    }
  },
  b2: {
    src: 'js/words-b2.js?v=32',
    build() {
      B2_LEKTIONEN.forEach(l => l.themes.forEach(t => { B2_THEME_TITLES[t.key] = t.title; }));
      B2_WORDS = (() => {
        const pos = {};
        return B2_ROWS.map(r => {
          const L = r[0];
          pos[L] = (pos[L] || 0) + 1;
          return {
            id: `b2-L${L}-${String(pos[L]).padStart(3, '0')}`, sec: 'b2', group: String(L), theme: r[1],
            meta: `Lektion ${L} · ${r[1]}`,
            word: r[2], meaning: r[3], extraLabel: r[4], extra: r[5], syn: r[6],
            beispiel: r[7], tarjomeh: r[8]
          };
        });
      })();
      return { words: B2_WORDS, groups: B2_LEKTIONEN.map(l => ({ key: String(l.n), tag: `Lektion ${l.n}`, emoji: l.emoji, de: l.de, fa: l.fa, themes: l.themes })) };
    }
  },
};

const vocabLoaded = new Set();
const vocabPromises = {};
function loadVocab(key) {
  if (vocabLoaded.has(key)) return Promise.resolve();
  if (vocabPromises[key]) return vocabPromises[key];
  const loader = VOCAB_LOADERS[key];
  if (!loader) return Promise.reject(new Error('Unknown vocabulary level'));
  vocabPromises[key] = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = loader.src;
    script.onload = () => {
      try {
        const loaded = loader.build();
        SECTIONS[key].words = loaded.words;
        SECTIONS[key].groups = loaded.groups;
        loaded.words.forEach(w => WORD_INDEX.set(w.id, w));
        vocabLoaded.add(key);
        delete vocabPromises[key];
        resolve();
      } catch (e) {
        delete vocabPromises[key];
        script.remove();
        reject(e);
      }
    };
    script.onerror = () => {
      delete vocabPromises[key];
      script.remove();
      reject(new Error('Could not load ' + loader.src));
    };
    document.head.appendChild(script);
  });
  return vocabPromises[key];
}

let loadingTimer = null;
let navigationToken = 0;
function hideVocabLoading() {
  clearTimeout(loadingTimer);
  loadingTimer = null;
  const el = document.getElementById('vocab-loading');
  if (el) el.remove();
}
function showVocabNotice(message, retry) {
  hideVocabLoading();
  const el = document.createElement('div');
  el.id = 'vocab-loading';
  el.className = 'vocab-loading';
  el.setAttribute('role', retry ? 'alert' : 'status');
  const text = document.createElement('span');
  text.textContent = message;
  el.appendChild(text);
  if (retry) {
    const again = document.createElement('button');
    again.type = 'button';
    again.className = 'btn btn-white';
    again.textContent = 'تلاش دوباره';
    again.onclick = () => { hideVocabLoading(); retry(); };
    el.appendChild(again);
  }
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'btn btn-white';
  close.textContent = 'بستن';
  close.onclick = () => { navigationToken++; hideVocabLoading(); };
  el.appendChild(close);
  document.body.appendChild(el);
}
function withVocab(key, action) {
  if (!SECTIONS[key]) return;
  if (vocabLoaded.has(key)) {
    navigationToken++;
    hideVocabLoading();
    action();
    return;
  }
  const token = ++navigationToken;
  hideVocabLoading();
  loadingTimer = setTimeout(() => {
    if (token === navigationToken) showVocabNotice('در حال بارگذاری واژه‌های ' + SECTIONS[key].label + '…');
  }, 150);
  loadVocab(key).then(() => {
    if (token !== navigationToken) return;
    hideVocabLoading();
    action();
  }).catch(e => {
    console.warn(e);
    if (token !== navigationToken) return;
    showVocabNotice('بارگذاری واژه‌ها انجام نشد. اتصال اینترنت را بررسی کن و دوباره تلاش کن.', () => withVocab(key, action));
  });
}

const SECTIONS = {
  a1: {
    key: 'a1', label: 'A1', title: 'فلش‌کارت واژگان A1',
    tagline: 'واژه‌های پایه از فهرست گوته (Goethe)، برای شروع یا مرور',
    source: 'بر پایه فهرست واژگان Goethe-Zertifikat A1: Start Deutsch 1',
    emoji: '🌱', words: A1_WORDS, groupNoun: 'تم',
    groupsTitle: `${toPersianDigits(15)} تم واژگان سطح A1`,
    searchPh: 'مثلاً: Bahnhof یا ایستگاه...',
    groups: [],
  },
  a2: {
    key: 'a2', label: 'A2', title: 'فلش‌کارت واژگان A2',
    tagline: 'واژه‌های سطح A2 از فهرست گوته (Goethe)، موضوع‌به‌موضوع، برای ادامه‌ی A1',
    source: 'بر پایه فهرست واژگان Goethe-Zertifikat A2',
    emoji: '🌿', words: A2_WORDS, groupNoun: 'تم', subNoun: 'بخش',
    groupsTitle: `${toPersianDigits(26)} تم واژگان سطح A2`,
    searchPh: 'مثلاً: Ausflug یا گردش...',
    groups: [],
  },
  b1: {
    key: 'b1', label: 'B1', title: 'فلش‌کارت واژگان B1',
    tagline: 'واژه‌های سطح B1 از فهرست گوته (Goethe)، موضوع‌به‌موضوع، همراه با مترادف‌های معتبر سطح B1',
    source: 'بر پایه فهرست واژگان Goethe-Zertifikat B1',
    emoji: '🌊', words: B1_WORDS, groupNoun: 'تم', subNoun: 'بخش',
    groupsTitle: `${toPersianDigits(28)} تم واژگان سطح B1`,
    searchPh: 'مثلاً: Erfahrung یا تجربه...',
    groups: [],
  },
  b2: {
    key: 'b2', label: 'B2', title: 'فلش‌کارت واژگان B2',
    tagline: 'واژه‌های کتاب Sicher B2 به ترتیب خط‌به‌خط کتاب، با مثال‌های همان کتاب',
    source: 'بر پایه فهرست واژگان Sicher B2 — Lektion 1 تا 12',
    emoji: '📘', words: B2_WORDS, groupNoun: 'درس',
    groupsTitle: `${toPersianDigits(12)} درس واژگان سطح B2 (Sicher B2)`,
    searchPh: 'مثلاً: Herkunft یا خاستگاه...',
    groups: [],
  }
};
const SECTION_KEYS = ['a1', 'a2', 'b1', 'b2'];
const LEVEL_KEYS = ['a1', 'a2', 'b1', 'b2', 'c1'];
const LEVEL_META = {
  a1: { label: 'A1', emoji: '🌱', title: 'سطح A1', tagline: 'شروع آلمانی: واژگان پایه Goethe و ۳۰ فصل گرامر تعاملی Grammatik aktiv' },
  a2: { label: 'A2', emoji: '🌿', title: 'سطح A2', tagline: 'ادامه‌ی مسیر: واژگان Goethe A2 و ۲۰ فصل گرامر تعاملی Grammatik aktiv' },
  b1: { label: 'B1', emoji: '🌊', title: 'سطح B1', tagline: 'تسلط میانی: واژگان Goethe B1 با مترادف و ۳۵ فصل گرامر تعاملی Grammatik aktiv' },
  b2: { label: 'B2', emoji: '📘', title: 'سطح B2', tagline: 'سطح پیشرفته: واژگان کتاب Sicher B2 و ۶۶ فصل گرامر تعاملی Grammatik aktiv' },
  c1: { label: 'C1', emoji: '🎓', title: 'سطح C1', tagline: 'سطح تخصصی: ۲۲ فصل گرامر تعاملی پیشرفته از کتاب Grammatik aktiv C1' }
};
let currentLevel = 'a1';
const WORD_INDEX = new Map();

// Spaced repetition: a wrong answer puts the word back into today's review; each correct
// review moves it to the next interval (1, 3, 7, 14 days). After the 14-day step it graduates.
const SRS_INTERVALS = [1, 3, 7, 14];
const DAY_KEEP = 120; // days of activity history kept per section

// ---------------- Utils ----------------
function dateStr(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function getTodayStr() { return dateStr(new Date()); }
function addDaysStr(days) { const d = new Date(); d.setDate(d.getDate() + days); return dateStr(d); }
function escapeHtml(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function toPersianDigits(num) {
  const map = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(num).replace(/\d/g, d => map[Number(d)]);
}
function pct(a, b) { return b > 0 ? Math.round((a / b) * 100) : 0; }
function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [copy[i], copy[j]] = [copy[j], copy[i]]; }
  return copy;
}
function getArticleInfo(wordStr) {
  const t = String(wordStr).trim();
  if (t.startsWith('der/die/das ') || t.startsWith('der/die ')) return { article: null, cls: 'text-neutral' };
  if (/^der\s+/i.test(t) && !t.includes(',')) return { article: 'der', cls: 'text-der' };
  if (/^die\s+/i.test(t) && !t.includes(',')) return { article: 'die', cls: 'text-die' };
  if (/^das\s+/i.test(t) && !t.includes(',')) return { article: 'das', cls: 'text-das' };
  return { article: null, cls: 'text-neutral' };
}
function getQuizNounArticle(wordStr) {
  const info = getArticleInfo(wordStr);
  if (!info.article) return null;
  if (wordStr.includes('(Pl.)') || wordStr.includes('/')) return null;
  return info.article;
}
function hasSyn(w) { return !!w.syn && !/^[–\-—\s]*$/.test(w.syn); }
function synList(w) { return hasSyn(w) ? w.syn.split(/[,;](?![^()]*\))/).map(s => s.trim()).filter(Boolean) : []; }

// ---- German text-to-speech (Web Speech API) ----
// Mobile browsers often return an empty voice list at first and ignore utter.lang
// unless a German voice is set explicitly, so we pick and cache one.
let germanVoice = null;
let voicesChecked = false;   // true once the browser has reported a non-empty voice list
const PREFERRED_VOICE_NAMES = /google|anna|helena|markus|petra|yannick|katja|conrad|hedda|stefan|vicki|siri|enhanced|premium/i;

function normLang(l) { return String(l || '').replace('_', '-').toLowerCase(); }

function pickGermanVoice() {
  if (!('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return germanVoice;
  voicesChecked = true;
  const german = voices.filter(v => normLang(v.lang).startsWith('de'));
  if (!german.length) { germanVoice = null; return null; }
  const score = (v) => (normLang(v.lang) === 'de-de' ? 10 : 0) + (PREFERRED_VOICE_NAMES.test(v.name) ? 5 : 0) + (v.default ? 1 : 0);
  german.sort((a, b) => score(b) - score(a));
  germanVoice = german[0];
  return germanVoice;
}

(function initGermanVoices() {
  if (!('speechSynthesis' in window)) return;
  pickGermanVoice();
  try { window.speechSynthesis.addEventListener('voiceschanged', pickGermanVoice); } catch (e) { window.speechSynthesis.onvoiceschanged = pickGermanVoice; }
  let tries = 0;
  const poll = setInterval(() => { tries++; pickGermanVoice(); if (germanVoice || tries > 20) clearInterval(poll); }, 250);
})();

function showVoiceNotice() {
  try { if (localStorage.getItem('deweg:voiceNoticeDismissed') === '1') return; } catch (e) {}
  if (document.getElementById('voice-notice')) return;
  const ua = navigator.userAgent || '';
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && 'ontouchend' in document);
  const isAndroid = /Android/i.test(ua);
  const ios = 'آیفون: Settings ← Accessibility ← Spoken Content ← Voices ← German (Deutsch) و یک صدا را دانلود کن.';
  const android = 'اندروید: Settings ← System ← Languages ← Text-to-speech output ← Google speech engine ← Install voice data ← German.';
  const steps = isIOS ? ios : isAndroid ? android : (ios + '<br>' + android);
  const box = document.createElement('div');
  box.id = 'voice-notice';
  box.className = 'voice-notice';
  box.setAttribute('role', 'status');
  box.innerHTML = `<div><strong>صدای آلمانی روی این دستگاه نصب نیست</strong>، برای همین تلفظ ممکن است با لهجه‌ی انگلیسی پخش شود. برای تلفظ درست، یک بار صدای آلمانی را نصب کن:<br><span dir="auto">${steps}</span></div>
    <button type="button" class="btn btn-white" aria-label="بستن">باشه ✕</button>`;
  box.querySelector('button').onclick = () => {
    try { localStorage.setItem('deweg:voiceNoticeDismissed', '1'); } catch (e) {}
    box.remove();
  };
  document.body.appendChild(box);
}

function speakGerman(text) {
  if (!('speechSynthesis' in window)) return;
  try {
    const synth = window.speechSynthesis;
    if (synth.speaking || synth.pending) synth.cancel();
    if (synth.paused) synth.resume();
    const clean = String(text || '').replace(/\(.*?\)/g, '').trim();
    if (!clean) return;
    const voice = germanVoice || pickGermanVoice();
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = 'de-DE';
    if (voice) utter.voice = voice;
    utter.rate = 0.9;
    synth.speak(utter);  // called synchronously inside the click handler (needed on iOS)
    if (!voice) {
      // Voices may still be loading; decide after a moment.
      setTimeout(() => { if (!pickGermanVoice() && voicesChecked) showVoiceNotice(); }, 1200);
    }
  } catch (e) {
    // Speech API unavailable
  }
}

// ---------------- Progress state ----------------
function emptySection() { return { cards: {}, streak: 0, best: 0, lastDate: null, days: {} }; }
const GRAMMAR_STORE_KEYS = ['grammar_a1', 'grammar_a2', 'grammar_b1', 'grammar_b2', 'grammar_c1'];
function emptyGrammarSection() { return { done: {}, streak: 0, best: 0, lastDate: null, days: {} }; }
function normalizeGrammarSection(s) {
  const out = emptyGrammarSection();
  if (!s || typeof s !== 'object') return out;
  if (s.done && typeof s.done === 'object') {
    Object.keys(s.done).forEach(id => { if (s.done[id]) out.done[id] = typeof s.done[id] === 'string' ? s.done[id] : 1; });
  }
  out.streak = Number.isFinite(s.streak) ? s.streak : 0;
  out.best = Math.max(Number.isFinite(s.best) ? s.best : 0, out.streak);
  out.lastDate = typeof s.lastDate === 'string' ? s.lastDate : null;
  if (s.days && typeof s.days === 'object') {
    Object.keys(s.days).forEach(d => { if (/^\d{4}-\d{2}-\d{2}$/.test(d) && Number(s.days[d]) > 0) out.days[d] = Number(s.days[d]); });
  }
  return out;
}
function grammarHasData(x) {
  return !!(x && ((x.done && Object.keys(x.done).length) || x.streak || x.best || (x.days && Object.keys(x.days).length)));
}
let store = { v: 2, lastSection: null, a1: emptySection(), a2: emptySection(), b1: emptySection(), b2: emptySection(), grammar_a1: emptyGrammarSection(), grammar_a2: emptyGrammarSection(), grammar_b1: emptyGrammarSection(), grammar_b2: emptyGrammarSection(), grammar_c1: emptyGrammarSection() };

let currentSection = 'a1';
let currentView = 'picker';
let currentGroup = null;
let currentThemeFilter = 'all';
let currentMode = 'flashcards';
let fcSession = { list: [], index: 0, flipped: false, knownCount: 0, unknownCount: 0, isReview: false };
let quizSession = { questions: [], index: 0, score: 0, answered: false, wrongIds: [] };
let touchStartX = null;

function sec(key) { return store[key || currentSection]; }
function S() { return SECTIONS[currentSection]; }

function normalizeSection(s) {
  const out = emptySection();
  if (!s || typeof s !== 'object') return out;
  if (s.cards && typeof s.cards === 'object') {
    Object.keys(s.cards).forEach(id => {
      const c = s.cards[id];
      if (!c || typeof c !== 'object') return;
      out.cards[id] = {
        s: Number.isFinite(c.s) ? Math.max(0, Math.min(4, c.s)) : 0,
        due: typeof c.due === 'string' ? c.due : null,
        c: Number.isFinite(c.c) ? c.c : 0,
        l: typeof c.l === 'string' ? c.l : null,
        m: c.m ? 1 : 0
      };
    });
  }
  out.streak = Number.isFinite(s.streak) ? s.streak : 0;
  out.best = Math.max(Number.isFinite(s.best) ? s.best : 0, out.streak);
  out.lastDate = typeof s.lastDate === 'string' ? s.lastDate : null;
  if (s.days && typeof s.days === 'object') {
    Object.keys(s.days).forEach(d => { if (/^\d{4}-\d{2}-\d{2}$/.test(d) && Number(s.days[d]) > 0) out.days[d] = Number(s.days[d]); });
  }
  return out;
}

// Converts the old A1-only format { knownIds, srs, streak, lastPracticeDate } into a section.
function migrateLegacyA1(saved) {
  const out = emptySection();
  const known = new Set((Array.isArray(saved.knownIds) ? saved.knownIds : []).map(String));
  const srs = saved.srs && typeof saved.srs === 'object' ? saved.srs : {};
  known.forEach(id => {
    const e = srs[id];
    out.cards[id] = e && e.due
      ? { s: Math.min(4, (e.step || 0) + 1), due: e.due, c: 2, l: null, m: 1 }
      : { s: 4, due: null, c: 2, l: null, m: 1 };
  });
  Object.keys(srs).forEach(id => {
    if (known.has(String(id))) return;
    const e = srs[id] || {};
    const step = e.step || 0;
    out.cards[String(id)] = { s: step === 0 ? 0 : Math.min(4, step + 1), due: e.due || getTodayStr(), c: 0, l: null, m: 0 };
  });
  out.streak = typeof saved.streak === 'number' ? saved.streak : 0;
  out.best = out.streak;
  out.lastDate = saved.lastPracticeDate || null;
  if (out.lastDate) out.days[out.lastDate] = 1;
  return out;
}

function normalizeStore(saved) {
  if (!saved || typeof saved !== 'object') return null;
  const isV2 = saved.v === 2 || (saved.a1 && typeof saved.a1 === 'object') || (saved.a2 && typeof saved.a2 === 'object') || (saved.b1 && typeof saved.b1 === 'object') || (saved.b2 && typeof saved.b2 === 'object') || GRAMMAR_STORE_KEYS.some(k => saved[k] && typeof saved[k] === 'object');
  const st = { v: 2, lastSection: LEVEL_KEYS.includes(saved.lastSection) ? saved.lastSection : null, a1: emptySection(), a2: emptySection(), b1: emptySection(), b2: emptySection(), grammar_a1: emptyGrammarSection(), grammar_a2: emptyGrammarSection(), grammar_b1: emptyGrammarSection(), grammar_b2: emptyGrammarSection(), grammar_c1: emptyGrammarSection() };
  if (isV2) {
    st.a1 = normalizeSection(saved.a1);
    st.a2 = normalizeSection(saved.a2);
    st.b1 = normalizeSection(saved.b1);
    st.b2 = normalizeSection(saved.b2);
    GRAMMAR_STORE_KEYS.forEach(k => { st[k] = normalizeGrammarSection(saved[k]); });
  } else if (saved.knownIds || saved.srs || saved.streak) {
    st.a1 = migrateLegacyA1(saved);
  }
  return st;
}

function sectionHasData(x) {
  return !!(x && ((x.cards && Object.keys(x.cards).length) || x.streak || x.best || (x.days && Object.keys(x.days).length)));
}

function hasProgress(saved) {
  const s = normalizeStore(saved);
  if (!s) return false;
  return SECTION_KEYS.some(k => Object.keys(s[k].cards).length || s[k].streak) || GRAMMAR_STORE_KEYS.some(k => grammarHasData(s[k]));
}

// Plain JSON for Firestore. The legacy A1 fields are written too so an old cached copy of the app
// (before this update) still shows the right A1 progress until it refreshes.
function toCloud(st) {
  const s = normalizeStore(st) || { v: 2, lastSection: null, a1: emptySection(), a2: emptySection(), b1: emptySection(), b2: emptySection(), grammar_a1: emptyGrammarSection(), grammar_a2: emptyGrammarSection(), grammar_b1: emptyGrammarSection(), grammar_b2: emptyGrammarSection(), grammar_c1: emptyGrammarSection() };
  const knownIds = [];
  const srs = {};
  Object.keys(s.a1.cards).forEach(id => {
    const c = s.a1.cards[id];
    if (c.m) knownIds.push(Number(id));
    else srs[id] = { step: Math.max(0, Math.min(3, c.s - 1)), due: c.due || getTodayStr() };
  });
  const out = {
    v: 2, lastSection: s.lastSection, a1: s.a1, b2: s.b2,
    knownIds, srs, streak: s.a1.streak, lastPracticeDate: s.a1.lastDate
  };
  // A2 and B1 are only written once they have progress, so the fields never appear empty in Firestore.
  if (sectionHasData(s.a2)) out.a2 = s.a2;
  if (sectionHasData(s.b1)) out.b1 = s.b1;
  GRAMMAR_STORE_KEYS.forEach(k => { if (grammarHasData(s[k])) out[k] = s[k]; });
  return JSON.parse(JSON.stringify(out));
}

function saveProgress() {
  try { if (typeof window.persistAppState === 'function') window.persistAppState(store); } catch (e) { /* ignore */ }
}

// ---------------- SRS engine ----------------
function wordState(secKey, id) {
  const c = sec(secKey).cards[id];
  if (!c) return 'new';
  return c.m ? 'mastered' : 'learning';
}
function isDue(c, today) { return !!(c && c.due && c.due <= today); }

function recordActivity(secKey) {
  const s = sec(secKey);
  const today = getTodayStr();
  const yesterday = addDaysStr(-1);
  s.days[today] = (s.days[today] || 0) + 1;
  if (s.lastDate !== today) {
    s.streak = s.lastDate === yesterday ? (s.streak || 0) + 1 : 1;
    s.lastDate = today;
  }
  s.best = Math.max(s.best || 0, s.streak);
  const cutoff = addDaysStr(-DAY_KEEP);
  Object.keys(s.days).forEach(d => { if (d < cutoff) delete s.days[d]; });
}

function gradeWord(id, correct) {
  const w = WORD_INDEX.get(String(id));
  if (!w) return;
  const s = sec(w.sec);
  const today = getTodayStr();
  const c = s.cards[w.id];
  if (!correct) {
    s.cards[w.id] = { s: 0, due: today, c: 0, l: c ? c.l : null, m: 0 };
  } else if (!c) {
    // Known on first sight: check again after 3 days; a second correct answer on another day = mastered.
    s.cards[w.id] = { s: 2, due: addDaysStr(SRS_INTERVALS[1]), c: 1, l: today, m: 0 };
  } else {
    const n = { ...c };
    if (n.l !== today) { n.c = (n.c || 0) + 1; n.l = today; }
    if (isDue(c, today)) {
      const step = c.s || 0;
      if (step >= SRS_INTERVALS.length) { n.s = SRS_INTERVALS.length; n.due = null; }
      else { n.s = step + 1; n.due = addDaysStr(SRS_INTERVALS[step]); }
      if (step >= 3) n.m = 1; // passed the 7- or 14-day interval
    }
    if (n.c >= 2) n.m = 1;
    s.cards[w.id] = n;
  }
  recordActivity(w.sec);
  saveProgress();
}

// ---------------- Stats ----------------
function sectionStats(secKey, words) {
  const s = sec(secKey);
  const today = getTodayStr();
  let mastered = 0, learning = 0, due = 0;
  const add = c => {
    if (!c) return;
    if (c.m) mastered++; else learning++;
    if (isDue(c, today)) due++;
  };
  let total;
  if (!words && !vocabLoaded.has(secKey)) {
    total = VOCAB_COUNTS[secKey];
    Object.keys(s.cards).forEach(id => { if (isVocabId(secKey, id)) add(s.cards[id]); });
  } else {
    const list = words || SECTIONS[secKey].words;
    total = list.length;
    list.forEach(w => add(s.cards[w.id]));
  }
  return { total, mastered, learning, fresh: total - mastered - learning, due };
}
function currentStreak(secKey) {
  const s = sec(secKey);
  return (s.lastDate === getTodayStr() || s.lastDate === addDaysStr(-1)) ? (s.streak || 0) : 0;
}
function getDueWords(secKey) {
  const s = sec(secKey);
  const today = getTodayStr();
  return SECTIONS[secKey].words.filter(w => isDue(s.cards[w.id], today));
}

function stackedBarHTML(st, big) {
  const m = pct(st.mastered, st.total), l = pct(st.learning, st.total);
  return `<div class="stack-bar${big ? ' big' : ''}" role="img" aria-label="تسلط ${toPersianDigits(m)}٪، در حال یادگیری ${toPersianDigits(l)}٪">
    <span class="seg seg-mastered" style="width:${(st.mastered / (st.total || 1)) * 100}%"></span>
    <span class="seg seg-learning" style="width:${(st.learning / (st.total || 1)) * 100}%"></span>
  </div>`;
}
function stackLegendHTML(st) {
  return `<div class="stack-legend">
    <span><i class="dot dot-mastered"></i>تسلط ${toPersianDigits(st.mastered)}</span>
    <span><i class="dot dot-learning"></i>در حال یادگیری ${toPersianDigits(st.learning)}</span>
    <span><i class="dot dot-new"></i>جدید ${toPersianDigits(st.fresh)}</span>
  </div>`;
}
const WEEKDAYS_FA = ['ی', 'د', 'س', 'چ', 'پ', 'ج', 'ش'];
function weekCalendarHTML(secKey) {
  const s = sec(secKey);
  const cells = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const key = dateStr(d);
    const n = s.days[key] || 0;
    const label = i === 0 ? 'امروز' : WEEKDAYS_FA[d.getDay()];
    cells.push(`<div class="wk-cell${n ? ' on' : ''}${i === 0 ? ' today' : ''}" title="${n ? toPersianDigits(n) + ' پاسخ' : 'بدون تمرین'}">
      <span class="wk-dot">${n ? '✓' : ''}</span><span class="wk-label">${label}</span></div>`);
  }
  return `<div class="week-cal" aria-label="فعالیت ۷ روز اخیر">${cells.join('')}</div>`;
}

// ---------------- Views ----------------
const VIEWS = ['picker', 'level-hub', 'home', 'group', 'review', 'grammar-home', 'grammar-chapter'];
function showView(viewName) {
  navigationToken++;
  hideVocabLoading();
  currentView = viewName;
  VIEWS.forEach(v => { const el = document.getElementById(`view-${v}`); if (el) el.classList.toggle('hidden', v !== viewName); });
  const credit = document.getElementById('creator-card');
  if (credit) credit.classList.toggle('hidden', viewName !== 'picker');
  updateHeader();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function setText(id, text) { const el = document.getElementById(id); if (el) el.textContent = text; }

function updateHeader() {
  const onPicker = currentView === 'picker';
  const onHub = currentView === 'level-hub';
  const onGrammar = currentView === 'grammar-home' || currentView === 'grammar-chapter';
  const activeLvl = onPicker ? null : (onHub ? currentLevel : (onGrammar ? currentGrammarLevel : currentSection));
  LEVEL_KEYS.forEach(k => {
    const b = document.getElementById(`seg-${k}`);
    if (b) { b.classList.toggle('active', activeLvl === k); b.setAttribute('aria-pressed', String(activeLvl === k)); }
  });
  const due = SECTIONS[currentSection] ? sectionStats(currentSection).due : 0;
  setText('header-review-badge', toPersianDigits(due));
  const rb = document.getElementById('header-review-btn');
  if (rb) rb.classList.toggle('hidden', onPicker || onHub || onGrammar);
  if (onPicker) {
    setText('brand-subtitle', 'اپ سلف‌استادی زبان آلمانی · سطوح A1 تا C1');
  } else if (onHub && LEVEL_META[currentLevel]) {
    setText('brand-subtitle', `اپ سلف‌استادی زبان آلمانی · ${LEVEL_META[currentLevel].title}`);
  } else if (onGrammar && typeof GRAMMAR_LEVELS !== 'undefined' && GRAMMAR_LEVELS[currentGrammarLevel]) {
    setText('brand-subtitle', `${GRAMMAR_LEVELS[currentGrammarLevel].title} · Grammatik aktiv`);
  } else {
    setText('brand-subtitle', `${S().title} · ${S().source}`);
  }
}

function goPicker() {
  renderPicker();
  showView('picker');
}

function renderPicker() {
  const grid = document.getElementById('picker-grid');
  if (!grid) return;
  grid.innerHTML = LEVEL_KEYS.map(lvl => {
    const meta = LEVEL_META[lvl];
    const hasVocab = !!SECTIONS[lvl];
    const vSt = hasVocab ? sectionStats(lvl) : null;
    const gCfg = (typeof GRAMMAR_LEVELS !== 'undefined') ? GRAMMAR_LEVELS[lvl] : null;
    const gDone = (gCfg && typeof grammarDoneCount === 'function') ? grammarDoneCount(lvl) : 0;
    const gPct = gCfg ? pct(gDone, gCfg.exercisesTotal) : 0;
    const vPct = vSt ? pct(vSt.mastered, vSt.total) : 0;
    return `
      <button type="button" class="panel section-card level-card${store.lastSection === lvl ? ' last' : ''}" onclick="openLevel('${lvl}')">
        <div class="section-card-top">
          <span class="level-badge level-${lvl}" dir="ltr">${meta.label}</span>
          ${store.lastSection === lvl ? '<span class="last-chip">آخرین سطحی که خواندی</span>' : ''}
          <span class="theme-emoji" aria-hidden="true">${meta.emoji}</span>
        </div>
        <h3 class="section-card-title">${escapeHtml(meta.title)}</h3>
        <p class="section-card-tagline">${escapeHtml(meta.tagline)}</p>
        <div class="level-card-pills">
          ${hasVocab ? `<span class="level-pill">🗂 فلش‌کارت: ${toPersianDigits(vSt.total)} واژه (${toPersianDigits(vPct)}٪)</span>` : ''}
          ${gCfg ? `<span class="level-pill">📘 گرامر: ${toPersianDigits(gCfg.chaptersTotal)} فصل (${toPersianDigits(gPct)}٪)</span>` : ''}
        </div>
        <span class="btn btn-primary section-card-btn">ورود به سطح ${meta.label} ←</span>
      </button>`;
  }).join('');
}

function openLevel(lvl) {
  if (!LEVEL_META[lvl]) return;
  // Begin loading only the vocabulary for the level the user entered.
  if (SECTIONS[lvl]) loadVocab(lvl).catch(() => {});
  currentLevel = lvl;
  if (store.lastSection !== lvl) { store.lastSection = lvl; saveProgress(); }
  renderLevelHub();
  showView('level-hub');
}

function renderLevelHub() {
  const lvl = currentLevel;
  const meta = LEVEL_META[lvl];
  if (!meta) return;
  const badge = document.getElementById('hub-level-badge');
  if (badge) { badge.className = `level-badge level-${lvl}`; badge.textContent = meta.label; }
  setText('hub-level-title', meta.title);
  setText('hub-level-tagline', meta.tagline);

  const grid = document.getElementById('level-hub-grid');
  if (!grid) return;

  const hasVocab = !!SECTIONS[lvl];
  let vocabCardHTML = '';
  if (hasVocab) {
    const cfg = SECTIONS[lvl];
    const st = sectionStats(lvl);
    const streak = currentStreak(lvl);
    vocabCardHTML = `
      <button type="button" class="panel section-card hub-mode-card" onclick="openSection('${lvl}')">
        <div class="section-card-top">
          <span class="level-badge level-${lvl}" dir="ltr">${cfg.label} · Wortschatz</span>
          <span class="theme-emoji" aria-hidden="true">🗂</span>
        </div>
        <h3 class="section-card-title">فلش‌کارت و واژگان ${cfg.label}</h3>
        <p class="section-card-tagline">${escapeHtml(cfg.tagline)}</p>
        <div class="section-card-stats">
          <span>🔥 ${toPersianDigits(streak)} روز</span>
          <span>🎯 ${toPersianDigits(pct(st.mastered, st.total))}٪ تسلط</span>
          <span>🔁 ${toPersianDigits(st.due)} مرور امروز</span>
        </div>
        ${stackedBarHTML(st)}
        <div class="progress-meta"><span>${toPersianDigits(st.mastered)} از ${toPersianDigits(st.total)} واژه</span></div>
        <span class="btn btn-primary section-card-btn">ورود به فلش‌کارت ${cfg.label} ←</span>
      </button>`;
  } else {
    vocabCardHTML = `
      <div class="panel section-card hub-mode-card hub-card-disabled" aria-disabled="true">
        <div class="section-card-top">
          <span class="level-badge level-${lvl}" dir="ltr">${meta.label} · Wortschatz</span>
          <span class="soon-chip">به‌زودی</span>
        </div>
        <h3 class="section-card-title">فلش‌کارت و واژگان ${meta.label}</h3>
        <p class="section-card-tagline">بخش واژگان و فلش‌کارت سطح ${meta.label} به‌زودی به اپ اضافه خواهد شد.</p>
        <span class="btn btn-white section-card-btn" style="opacity:0.65; pointer-events:none;">به‌زودی…</span>
      </div>`;
  }

  const gCfg = (typeof GRAMMAR_LEVELS !== 'undefined') ? GRAMMAR_LEVELS[lvl] : null;
  let grammarCardHTML = '';
  if (gCfg) {
    const done = typeof grammarDoneCount === 'function' ? grammarDoneCount(lvl) : 0;
    const total = gCfg.exercisesTotal;
    const p = pct(done, total);
    const streak = typeof grammarStreak === 'function' ? grammarStreak(lvl) : 0;
    grammarCardHTML = `
      <button type="button" class="panel section-card hub-mode-card" onclick="openGrammarLevel('${lvl}')">
        <div class="section-card-top">
          <span class="level-badge level-${lvl}" dir="ltr">${gCfg.label} · Grammatik</span>
          <span class="theme-emoji" aria-hidden="true">📘</span>
        </div>
        <h3 class="section-card-title">گرامر تعاملی ${gCfg.label}</h3>
        <p class="section-card-tagline">${toPersianDigits(gCfg.chaptersTotal)} فصل درسنامه، ${toPersianDigits(total)} تمرین تعاملی، تصاویر کتاب و پاسخنامه‌ی رسمی</p>
        <div class="section-card-stats">
          <span>🔥 ${toPersianDigits(streak)} روز</span>
          <span>✅ ${toPersianDigits(p)}٪ انجام‌شده</span>
        </div>
        <div class="stack-bar" role="img" aria-label="پیشرفت گرامر ${gCfg.label}">
          <span class="sb-m" style="width:${p}%"></span>
        </div>
        <div class="progress-meta"><span>${toPersianDigits(done)} از ${toPersianDigits(total)} تمرین</span></div>
        <span class="btn btn-primary section-card-btn">ورود به گرامر ${gCfg.label} ←</span>
      </button>`;
  }

  grid.innerHTML = vocabCardHTML + grammarCardHTML;
}

function openSection(key) {
  if (!SECTIONS[key]) return;
  withVocab(key, () => enterSection(key));
}
function enterSection(key) {
  currentLevel = key;
  if (store.lastSection !== key) { store.lastSection = key; saveProgress(); }
  currentSection = key;
  clearSearch();
  goHome();
}

function goHome() {
  if (SECTIONS[currentSection] && !vocabLoaded.has(currentSection)) {
    openSection(currentSection);
    return;
  }
  renderHome();
  showView('home');
}

function renderHome() {
  const cfg = S();
  const st = sectionStats(currentSection);
  const s = sec();
  const streak = currentStreak(currentSection);
  const practicedToday = s.lastDate === getTodayStr();
  setText('home-section-badge', cfg.label);
  const badge = document.getElementById('home-section-badge');
  if (badge) badge.className = `level-badge level-${currentSection}`;
  setText('home-section-title', cfg.title);
  setText('home-section-tagline', cfg.tagline);
  setText('vocab-switch-grammar-btn', `📘 گرامر ${cfg.label}`);
  setText('vocab-back-level-btn', `← سطح ${cfg.label}`);
  setText('home-streak', toPersianDigits(streak));
  setText('home-best', toPersianDigits(s.best || 0));
  setText('home-streak-note', practicedToday
    ? 'امروز تمرین کردی ✓ فردا هم سر بزن تا زنجیره ادامه پیدا کند.'
    : (streak > 0 ? 'امروز هنوز تمرین نکرده‌ای؛ با یک کارت زنجیره را حفظ کن.' : 'با یک کارت یا کوییز، زنجیره‌ی روزهای پیاپی را شروع کن.'));
  const cal = document.getElementById('home-week');
  if (cal) cal.innerHTML = weekCalendarHTML(currentSection);
  setText('hero-review-count', toPersianDigits(st.due));
  setText('stat-mastery-pct', `${toPersianDigits(pct(st.mastered, st.total))}٪`);
  setText('stat-mastery-sub', `${toPersianDigits(st.mastered)} از ${toPersianDigits(st.total)} واژه در حد تسلط`);
  const bar = document.getElementById('home-stack');
  if (bar) bar.innerHTML = stackedBarHTML(st, true) + stackLegendHTML(st);
  setText('stat-due', toPersianDigits(st.due));
  setText('stat-learning', toPersianDigits(st.learning));
  let done = 0;
  cfg.groups.forEach(g => { const gs = sectionStats(currentSection, cfg.words.filter(w => w.group === g.key)); if (gs.total && gs.mastered === gs.total) done++; });
  setText('stat-groups-done', toPersianDigits(done));
  setText('stat-groups-label', `${cfg.groupNoun}های کامل`);
  setText('stat-groups-sub', `از ${toPersianDigits(cfg.groups.length)} ${cfg.groupNoun}`);
  setText('groups-title', cfg.groupsTitle);
  setText('overall-progress-badge', `پیشرفت کل: ${toPersianDigits(pct(st.mastered, st.total))}٪ (${toPersianDigits(st.mastered)} از ${toPersianDigits(st.total)})`);
  const si = document.getElementById('global-search');
  if (si) si.placeholder = cfg.searchPh;
  setText('search-label', (currentSection === 'b2' || currentSection === 'b1')
    ? `جست‌وجو در همه‌ی واژه‌های ${cfg.label} (آلمانی، هم‌معنی یا فارسی)`
    : `جست‌وجو در همه‌ی واژه‌های ${cfg.label} (آلمانی یا فارسی)`);
  renderGroupsGrid();
  updateHeader();
}

function renderGroupsGrid() {
  const grid = document.getElementById('groups-grid');
  if (!grid) return;
  const cfg = S();
  grid.innerHTML = cfg.groups.map(g => {
    const gw = cfg.words.filter(w => w.group === g.key);
    const st = sectionStats(currentSection, gw);
    const themesNote = g.themes ? ` · ${toPersianDigits(g.themes.length)} ${cfg.subNoun || 'تم'}` : '';
    return `
      <button type="button" class="theme-card" onclick="openGroup('${g.key}')">
        <div class="theme-card-top">
          <span class="theme-tag" dir="ltr">${escapeHtml(g.tag)}</span>
          ${st.due ? `<span class="due-chip">🔁 ${toPersianDigits(st.due)}</span>` : ''}
          <span class="theme-emoji" aria-hidden="true">${g.emoji}</span>
        </div>
        <div class="theme-name-de" dir="ltr">${escapeHtml(g.de)}</div>
        <p class="theme-name-fa">${escapeHtml(g.fa)} — ${toPersianDigits(st.total)} واژه${themesNote}</p>
        <div class="progress-bar-wrap">
          ${stackedBarHTML(st)}
          <div class="progress-meta">
            <span>${toPersianDigits(st.mastered)} از ${toPersianDigits(st.total)} تسلط</span>
            <span>${toPersianDigits(pct(st.mastered, st.total))}٪</span>
          </div>
        </div>
      </button>`;
  }).join('');
}

function groupWords() {
  const all = S().words.filter(w => w.group === currentGroup);
  return currentThemeFilter === 'all' ? all : all.filter(w => w.theme === currentThemeFilter);
}

function openGroup(key) {
  const g = S().groups.find(x => x.key === key);
  if (!g) return;
  currentGroup = key;
  currentThemeFilter = 'all';
  setText('group-view-emoji', g.emoji);
  setText('group-view-title', currentSection === 'b2' ? `${g.tag} – ${g.de}` : ((currentSection === 'a2' || currentSection === 'b1') ? `${g.key} ${g.de}` : g.de));
  const n = S().words.filter(w => w.group === key).length;
  setText('group-view-subtitle', `${g.fa} — ${toPersianDigits(n)} واژه`);
  renderThemeFilter();
  showView('group');
  switchMode('flashcards');
}

function renderThemeFilter() {
  const box = document.getElementById('theme-filter');
  const g = S().groups.find(x => x.key === currentGroup);
  const all = S().words.filter(w => w.group === currentGroup);
  const ast = sectionStats(currentSection, all);
  const prog = document.getElementById('group-progress');
  const fw = groupWords();
  const fst = sectionStats(currentSection, fw);
  if (prog) {
    const label = currentThemeFilter === 'all' ? `پیشرفت این ${S().groupNoun}` : `پیشرفت ${S().subNoun || 'تم'} ${currentThemeFilter}`;
    prog.innerHTML = `<div class="progress-meta"><span>${label}: ${toPersianDigits(fst.mastered)} از ${toPersianDigits(fst.total)} تسلط</span><span>${toPersianDigits(pct(fst.mastered, fst.total))}٪</span></div>${stackedBarHTML(fst)}${stackLegendHTML(fst)}`;
  }
  if (!box) return;
  if (!g || !g.themes) { box.classList.add('hidden'); box.innerHTML = ''; return; }
  box.classList.remove('hidden');
  const chip = (key, label, count, st) => `
    <button type="button" class="theme-chip${currentThemeFilter === key ? ' active' : ''}" onclick="setThemeFilter('${key}')" aria-pressed="${currentThemeFilter === key}">
      <span class="theme-chip-label" dir="ltr">${escapeHtml(label)}</span>
      <span class="theme-chip-count">${toPersianDigits(count)} واژه · ${toPersianDigits(pct(st.mastered, st.total))}٪</span>
    </button>`;
  const subN = S().subNoun || 'تم';
  box.innerHTML = `<div class="theme-filter-title">${subN}‌های این ${S().groupNoun}:</div><div class="theme-chips">
    ${chip('all', `همه‌ی ${subN}‌ها`, all.length, ast)}
    ${g.themes.map(t => chip(t.key, `${t.key} ${t.title}`, all.filter(w => w.theme === t.key).length, sectionStats(currentSection, all.filter(w => w.theme === t.key)))).join('')}
  </div>`;
}

function setThemeFilter(key) {
  currentThemeFilter = key;
  renderThemeFilter();
  switchMode(currentMode);
}

function switchMode(mode) {
  currentMode = mode;
  ['flashcards', 'quiz', 'list'].forEach(m => {
    const btn = document.getElementById(`tab-${m}`);
    if (btn) { btn.classList.toggle('active', m === mode); btn.setAttribute('aria-selected', String(m === mode)); }
  });
  const container = document.getElementById('group-mode-content');
  if (!container) return;
  const words = groupWords();
  if (mode === 'flashcards') startFlashcardSession(words, container, false);
  else if (mode === 'quiz') startQuizSession(words, container);
  else container.innerHTML = `<div class="words-list">${words.map(renderWordCardHTML).join('')}</div>`;
}

function refreshAfterAnswer() {
  if (currentView === 'group') renderThemeFilter();
  updateHeader();
}

function openReviewMode() {
  if (SECTIONS[currentSection] && !vocabLoaded.has(currentSection)) {
    const key = currentSection;
    withVocab(key, () => { currentSection = key; openReviewMode(); });
    return;
  }
  showView('review');
  const due = getDueWords(currentSection);
  setText('review-title', `🔁 مرور امروز — بخش ${S().label}`);
  setText('review-queue-pill', `${toPersianDigits(due.length)} واژه در صف امروز`);
  const container = document.getElementById('review-mode-content');
  if (!container) return;
  if (due.length === 0) {
    container.innerHTML = `
      <div class="panel completion-box">
        <div style="font-size: 2.5rem;">🎉</div>
        <h3 class="section-title">امروز واژه‌ای برای مرور نداری!</h3>
        <p class="hero-note">هر واژه‌ای که بلد نباشی یا در کوییز اشتباه جواب بدهی، و واژه‌هایی که بلد بودی، در چرخه‌ی ۱، ۳، ۷ و ۱۴ روزه دوباره این‌جا می‌آیند.</p>
        <button type="button" class="btn btn-primary" onclick="goHome()">بازگشت به خانه‌ی ${S().label}</button>
      </div>`;
    return;
  }
  startFlashcardSession(shuffleArray(due), container, true);
}

// ---------------- Word card (list + search) ----------------
function stateLabelHTML(w) {
  const st = wordState(w.sec, w.id);
  const c = sec(w.sec).cards[w.id];
  const due = isDue(c, getTodayStr());
  if (st === 'mastered') return `<span class="state-tag st-mastered">✓ تسلط${due ? ' · مرور امروز' : ''}</span>`;
  if (st === 'learning') return `<span class="state-tag st-learning">${due ? '🔁 مرور امروز' : '⏳ در حال یادگیری'}</span>`;
  return '<span class="state-tag st-new">جدید</span>';
}
function extraLineHTML(w, cls) {
  if (!w.extraLabel || !w.extra) return '';
  return `<div class="${cls}">${w.extraLabel}: <bdi dir="ltr">${escapeHtml(w.extra)}</bdi></div>`;
}
function synLineHTML(w, cls) {
  if (w.sec !== 'b2' && !(w.sec === 'b1' && hasSyn(w))) return '';
  return `<div class="${cls}">Synonyme: <bdi dir="ltr">${escapeHtml(w.syn || '–')}</bdi></div>`;
}
function renderWordCardHTML(w) {
  const art = getArticleInfo(w.word);
  const safeWord = escapeHtml(w.word);
  return `
    <article class="word-item">
      <div class="word-item-head">
        <span class="word-item-de ${art.cls}"><bdi dir="ltr">${safeWord}</bdi></span>
        <button type="button" class="fc-speak-btn" style="min-height: 36px; padding: 0.2rem 0.6rem;" onclick="speakByWordId('${w.id}', 'word')" aria-label="تلفظ آلمانی ${safeWord}">🔊</button>
      </div>
      <div class="word-item-meaning">معنی: ${escapeHtml(w.meaning)}</div>
      ${extraLineHTML(w, 'word-item-plural')}
      ${synLineHTML(w, 'word-item-plural')}
      <div class="word-item-example">
        <div class="word-item-example-de">
          <bdi dir="ltr">${escapeHtml(w.beispiel)}</bdi>
          <button type="button" class="fc-speak-btn" style="min-height: 32px; padding: 0.15rem 0.5rem;" onclick="speakByWordId('${w.id}', 'example')" aria-label="تلفظ جمله نمونه">🔊</button>
        </div>
        <div class="word-item-example-fa">${escapeHtml(w.tarjomeh)}</div>
      </div>
      <div class="word-status-row">
        <span class="theme-tag" dir="ltr">${escapeHtml(w.meta)}</span>
        ${stateLabelHTML(w)}
      </div>
    </article>`;
}

function speakByWordId(wordId, part) {
  const w = WORD_INDEX.get(String(wordId));
  if (!w) return;
  speakGerman(part === 'example' ? w.beispiel : w.word);
}

function handleSearch(query) {
  const container = document.getElementById('search-results-container');
  const clearBtn = document.getElementById('clear-search-btn');
  if (!container) return;
  const q = query.trim().toLowerCase();
  if (!q) {
    container.classList.add('hidden'); container.innerHTML = '';
    if (clearBtn) clearBtn.classList.add('hidden');
    return;
  }
  if (clearBtn) clearBtn.classList.remove('hidden');
  const matches = S().words.filter(w =>
    [w.word, w.meaning, w.extra, w.syn, w.beispiel, w.tarjomeh].some(f => String(f || '').toLowerCase().includes(q)));
  container.classList.remove('hidden');
  if (!matches.length) { container.innerHTML = `<p class="hero-note">واژه‌ای با عبارت «${escapeHtml(query)}» پیدا نشد.</p>`; return; }
  const shown = matches.slice(0, 36);
  container.innerHTML = `
    <p class="hero-note" style="margin-bottom: var(--space-sm);">${toPersianDigits(matches.length)} نتیجه پیدا شد${matches.length > 36 ? ' (نمایش ۳۶ مورد اول)' : ''}:</p>
    <div class="words-list">${shown.map(renderWordCardHTML).join('')}</div>`;
}
function clearSearch() {
  const input = document.getElementById('global-search');
  if (input) input.value = '';
  handleSearch('');
}

// ---------------- Flashcards ----------------
const PRAISE = ['آفرین! 🌟', 'عالی پیش می‌ری! 💪', 'دمت گرم، یک قدم جلوتر! 🚀', 'همین‌طور ادامه بده! 🌱'];
function startFlashcardSession(wordsList, container, isReview) {
  fcSession = { list: [...wordsList], index: 0, flipped: false, knownCount: 0, unknownCount: 0, isReview, containerId: container.id };
  renderFlashcard();
}

function renderFlashcard() {
  const container = document.getElementById(fcSession.containerId);
  if (!container) return;
  if (!fcSession.list.length) {
    container.innerHTML = '<div class="panel completion-box"><p class="hero-note">واژه‌ای برای نمایش نیست.</p></div>';
    return;
  }
  if (fcSession.index >= fcSession.list.length) {
    const praise = PRAISE[Math.floor(Math.random() * PRAISE.length)];
    container.innerHTML = `
      <div class="panel completion-box">
        <div style="font-size: 2.5rem;">🌟</div>
        <h3 class="section-title">${praise} جلسه‌ی فلش‌کارت تمام شد</h3>
        <p class="hero-note">
          بلد بودم: <strong>${toPersianDigits(fcSession.knownCount)}</strong> واژه |
          نیاز به مرور: <strong>${toPersianDigits(fcSession.unknownCount)}</strong> واژه
        </p>
        <p class="hero-note">🔥 ${toPersianDigits(currentStreak(currentSection))} روز تمرین پیاپی در بخش ${S().label}</p>
        <div style="display: flex; flex-wrap: wrap; gap: var(--space-sm); justify-content: center;">
          ${fcSession.isReview
            ? '<button type="button" class="btn btn-primary" onclick="openReviewMode()">ادامه‌ی مرور</button>'
            : '<button type="button" class="btn btn-primary" onclick="restartFlashcards()">تمرین دوباره</button>'}
          <button type="button" class="btn btn-white" onclick="goHome()">بازگشت به خانه</button>
        </div>
      </div>`;
    return;
  }
  const w = fcSession.list[fcSession.index];
  const art = getArticleInfo(w.word);
  const meta = `<div class="flashcard-meta"><span>کارت ${toPersianDigits(fcSession.index + 1)} از ${toPersianDigits(fcSession.list.length)}</span><span dir="ltr">${escapeHtml(w.meta)}</span></div>`;
  const actions = `<div class="fc-actions">
      <button type="button" class="btn btn-know" onclick="answerFlashcard(true)">بلد بودم ✓</button>
      <button type="button" class="btn btn-dont-know" onclick="answerFlashcard(false)">بلد نبودم ✗</button>
    </div>`;
  const cardAttrs = `class="flashcard" tabindex="0" role="button" onclick="flipFlashcard()" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();flipFlashcard();}" ontouchstart="onCardTouchStart(event)" ontouchend="onCardTouchEnd(event)"`;
  if (!fcSession.flipped) {
    container.innerHTML = `
      <div class="flashcard-stage">${meta}
        <div ${cardAttrs} aria-label="کارت واژه — برای دیدن معنی بزنید">
          <div class="fc-front-word ${art.cls}"><bdi dir="ltr">${escapeHtml(w.word)}</bdi></div>
          <button type="button" class="fc-speak-btn" onclick="event.stopPropagation(); speakByWordId('${w.id}', 'word')">🔊 تلفظ آلمانی</button>
          <div class="fc-hint">برای دیدن معنی و مثال روی کارت بزن (یا به چپ/راست بکش)</div>
        </div>${actions}
      </div>`;
  } else {
    container.innerHTML = `
      <div class="flashcard-stage">${meta}
        <div ${cardAttrs}>
          <div class="fc-back">
            <div class="fc-back-head">
              <span class="fc-back-word ${art.cls}"><bdi dir="ltr">${escapeHtml(w.word)}</bdi></span>
              <button type="button" class="fc-speak-btn" onclick="event.stopPropagation(); speakByWordId('${w.id}', 'word')">🔊</button>
            </div>
            <div class="fc-line"><span><strong>معنی:</strong> ${escapeHtml(w.meaning)}</span></div>
            ${w.extraLabel && w.extra ? `<div class="fc-line"><span><strong>${w.extraLabel}:</strong> <bdi dir="ltr">${escapeHtml(w.extra)}</bdi></span></div>` : ''}
            ${(w.sec === 'b2' || (w.sec === 'b1' && hasSyn(w))) ? `<div class="fc-line"><span><strong>Synonyme:</strong> <bdi dir="ltr">${escapeHtml(w.syn || '–')}</bdi></span></div>` : ''}
            <div class="fc-line">
              <span class="fc-line-de"><strong>Beispiel:</strong> ${escapeHtml(w.beispiel)}</span>
              <button type="button" class="fc-speak-btn" onclick="event.stopPropagation(); speakByWordId('${w.id}', 'example')">🔊 تلفظ جمله</button>
            </div>
            <div class="fc-line"><span><strong>ترجمه:</strong> ${escapeHtml(w.tarjomeh)}</span></div>
          </div>
        </div>${actions}
      </div>`;
  }
}
function flipFlashcard() { fcSession.flipped = !fcSession.flipped; renderFlashcard(); }
function answerFlashcard(known) {
  const w = fcSession.list[fcSession.index];
  if (!w) return;
  if (known) fcSession.knownCount++; else fcSession.unknownCount++;
  gradeWord(w.id, known);
  fcSession.index++;
  fcSession.flipped = false;
  renderFlashcard();
  refreshAfterAnswer();
}
function restartFlashcards() {
  Object.assign(fcSession, { index: 0, flipped: false, knownCount: 0, unknownCount: 0 });
  renderFlashcard();
}
function onCardTouchStart(e) { if (e.changedTouches && e.changedTouches[0]) touchStartX = e.changedTouches[0].clientX; }
function onCardTouchEnd(e) {
  if (touchStartX === null || !e.changedTouches || !e.changedTouches[0]) return;
  const dx = e.changedTouches[0].clientX - touchStartX;
  touchStartX = null;
  if (Math.abs(dx) < 55) return;
  answerFlashcard(dx > 0); // swipe right = known, left = not known
}

// ---------------- Quiz ----------------
function pickDistinct(pool, valueOf, exclude, n) {
  const seen = new Set(exclude);
  const out = [];
  for (const item of shuffleArray(pool)) {
    const v = valueOf(item);
    if (!v || seen.has(v)) continue;
    seen.add(v); out.push(v);
    if (out.length >= n) break;
  }
  return out;
}

function buildQuestion(w, type, pool) {
  const allSec = SECTIONS[w.sec].words;
  const src = pool.length >= 8 ? pool : allSec;
  if (type === 'article') {
    const nounArt = getQuizNounArticle(w.word);
    if (!nounArt) return null;
    const base = w.word.replace(/^(der|die|das)\s+/i, '');
    return { word: w, typeLabel: 'تشخیص آرتیکل درست', prompt: `آرتیکل درست واژه‌ی «${base}» (${w.meaning}) کدام است؟`,
      isLtrOptions: true, options: ['der', 'die', 'das'], correctIndex: ['der', 'die', 'das'].indexOf(nounArt) };
  }
  if (type === 'synonym') {
    const mine = synList(w);
    if (!mine.length) return null;
    const correct = mine[Math.floor(Math.random() * mine.length)];
    const others = allSec.filter(o => o.id !== w.id && hasSyn(o));
    const d = pickDistinct(others, o => { const l = synList(o); return l[Math.floor(Math.random() * l.length)]; },
      [...mine, w.word], 3).filter(x => !mine.includes(x));
    if (d.length < 3) return null;
    const opts = shuffleArray([correct, ...d]);
    return { word: w, typeLabel: 'هم‌معنی آلمانی', prompt: `هم‌معنی آلمانی «${w.word}» کدام است؟`,
      isLtrOptions: true, options: opts, correctIndex: opts.indexOf(correct) };
  }
  if (type === 'word') {
    const d = pickDistinct(src.filter(o => o.id !== w.id && o.meaning !== w.meaning), o => o.word, [w.word], 3);
    const opts = shuffleArray([w.word, ...d]);
    return { word: w, typeLabel: 'واژه‌ی آلمانی از روی معنی', prompt: `معادل آلمانی «${w.meaning}» کدام است؟`,
      isLtrOptions: true, options: opts, correctIndex: opts.indexOf(w.word) };
  }
  const d = pickDistinct(src.filter(o => o.id !== w.id), o => o.meaning, [w.meaning], 3);
  const opts = shuffleArray([w.meaning, ...d]);
  return { word: w, typeLabel: 'معنی فارسی از روی واژه', prompt: `معنی واژه‌ی «${w.word}» چیست؟`,
    isLtrOptions: false, options: opts, correctIndex: opts.indexOf(w.meaning) };
}

function startQuizSession(words, container) {
  const chosen = shuffleArray(words).slice(0, Math.min(10, words.length));
  const rotation = ['meaning', 'word', 'article', 'synonym'];
  const questions = chosen.map((w, idx) => {
    const first = rotation[idx % 4];
    const order = [first, ...shuffleArray(rotation.filter(t => t !== first))];
    for (const t of order) { const q = buildQuestion(w, t, words); if (q) return q; }
    return buildQuestion(w, 'meaning', words);
  });
  quizSession = { questions, index: 0, score: 0, answered: false, selectedIndex: null, wrongIds: [], containerId: container.id };
  renderQuiz();
}

function renderQuiz() {
  const container = document.getElementById(quizSession.containerId);
  if (!container) return;
  if (!quizSession.questions.length) {
    container.innerHTML = '<div class="panel completion-box"><p class="hero-note">واژه‌ای برای کوییز نیست.</p></div>';
    return;
  }
  if (quizSession.index >= quizSession.questions.length) {
    const total = quizSession.questions.length;
    const p = pct(quizSession.score, total);
    const praise = p >= 80 ? 'عالی بود! 🌟' : p >= 50 ? 'خوب پیش رفتی! 💪' : 'ادامه بده، با مرور بهتر می‌شود! 🌱';
    container.innerHTML = `
      <div class="panel completion-box">
        <div style="font-size: 2.5rem;">🏆</div>
        <h3 class="section-title">نتیجه‌ی کوییز: ${toPersianDigits(quizSession.score)} از ${toPersianDigits(total)} (${toPersianDigits(p)}٪)</h3>
        <p class="hero-note">${praise}</p>
        <p class="hero-note">${quizSession.wrongIds.length
          ? `${toPersianDigits(quizSession.wrongIds.length)} واژه‌ی اشتباه به «مرور امروز» اضافه شد.`
          : 'به همه‌ی سؤال‌ها درست جواب دادی.'}</p>
        <div style="display: flex; flex-wrap: wrap; gap: var(--space-sm); justify-content: center;">
          <button type="button" class="btn btn-primary" onclick="switchMode('quiz')">کوییز جدید</button>
          <button type="button" class="btn btn-white" onclick="openReviewMode()">رفتن به مرور امروز</button>
        </div>
      </div>`;
    return;
  }
  const q = quizSession.questions[quizSession.index];
  const w = q.word;
  const art = getArticleInfo(w.word);
  container.innerHTML = `
    <div class="quiz-stage">
      <div class="flashcard-meta">
        <span>سؤال ${toPersianDigits(quizSession.index + 1)} از ${toPersianDigits(quizSession.questions.length)}</span>
        <span>امتیاز: ${toPersianDigits(quizSession.score)}</span>
      </div>
      <div class="panel quiz-q-card">
        <span class="quiz-type-badge">${q.typeLabel}</span>
        <h3 class="quiz-prompt">${escapeHtml(q.prompt)}</h3>
        <div class="quiz-options">
          ${q.options.map((opt, i) => {
            let cls = 'quiz-option';
            if (quizSession.answered) { if (i === q.correctIndex) cls += ' correct'; else if (i === quizSession.selectedIndex) cls += ' wrong'; }
            return `<button type="button" class="${cls}" ${quizSession.answered ? 'disabled' : ''} onclick="selectQuizOption(${i})">
                <span ${q.isLtrOptions ? 'dir="ltr"' : ''}>${escapeHtml(opt)}</span>
                ${quizSession.answered && i === q.correctIndex ? '<span>✓</span>' : ''}
                ${quizSession.answered && i === quizSession.selectedIndex && i !== q.correctIndex ? '<span>✗</span>' : ''}
              </button>`;
          }).join('')}
        </div>
        ${quizSession.answered ? `
          <div class="quiz-feedback">
            <div><strong>پاسخ درست:</strong> <span class="${art.cls}" style="font-weight: 800;"><bdi dir="ltr">${escapeHtml(w.word)}</bdi></span> — ${escapeHtml(w.meaning)}</div>
            ${hasSyn(w) ? `<div><strong>Synonyme:</strong> <bdi dir="ltr">${escapeHtml(w.syn)}</bdi></div>` : ''}
            <div class="word-item-example-de" style="margin-top: var(--space-xs);">
              <bdi dir="ltr">${escapeHtml(w.beispiel)}</bdi>
              <button type="button" class="fc-speak-btn" style="min-height: 34px; padding: 0.2rem 0.6rem;" onclick="speakByWordId('${w.id}', 'example')">🔊</button>
            </div>
            <div class="word-item-example-fa">${escapeHtml(w.tarjomeh)}</div>
            <div style="margin-top: var(--space-sm);">
              <button type="button" class="btn btn-primary" onclick="nextQuizQuestion()">${quizSession.index + 1 < quizSession.questions.length ? 'سؤال بعدی ←' : 'مشاهده‌ی نتیجه'}</button>
            </div>
          </div>` : ''}
      </div>
    </div>`;
}
function selectQuizOption(idx) {
  if (quizSession.answered) return;
  const q = quizSession.questions[quizSession.index];
  quizSession.answered = true;
  quizSession.selectedIndex = idx;
  const ok = idx === q.correctIndex;
  if (ok) quizSession.score++;
  else if (!quizSession.wrongIds.includes(q.word.id)) quizSession.wrongIds.push(q.word.id);
  gradeWord(q.word.id, ok);
  renderQuiz();
  refreshAfterAnswer();
}
function nextQuizQuestion() {
  quizSession.index++;
  quizSession.answered = false;
  quizSession.selectedIndex = null;
  renderQuiz();
}

// ---------------- Entry points (used by js/firebase-app.js) ----------------
function startApp(saved) {
  navigationToken++;
  hideVocabLoading();
  store = normalizeStore(saved) || { v: 2, lastSection: null, a1: emptySection(), a2: emptySection(), b1: emptySection(), b2: emptySection(), grammar_a1: emptyGrammarSection(), grammar_a2: emptyGrammarSection(), grammar_b1: emptyGrammarSection(), grammar_b2: emptyGrammarSection(), grammar_c1: emptyGrammarSection() };
  fcSession = { list: [], index: 0, flipped: false, knownCount: 0, unknownCount: 0, isReview: false };
  quizSession = { questions: [], index: 0, score: 0, answered: false, wrongIds: [] };
  clearSearch();
  // Always land on the section picker (same on phone and desktop); the last section is only highlighted.
  if (store.lastSection) currentSection = store.lastSection;
  goPicker();
}
// Another device updated the cloud copy while this page is open.
function replaceAppState(saved) {
  const s = normalizeStore(saved);
  if (!s) return;
  store = s;
  if (currentView === 'picker') renderPicker();
  else if (currentView === 'level-hub') renderLevelHub();
  else if (currentView === 'grammar-home' && typeof renderGrammarHome === 'function') renderGrammarHome();
  else if (currentView === 'grammar-chapter' && typeof renderGrammarChapter === 'function') renderGrammarChapter();
  else if (currentView === 'home') renderHome();
  else if (currentView === 'group') renderThemeFilter();
  updateHeader();
}
function getAppState() { return store; }

// Every launch or resume starts on the home section picker: after the app was in the background
// for a while, or when iOS restores the page from its back/forward cache.
let hiddenAt = 0;
const RESUME_TO_HOME_MS = 5 * 60 * 1000;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); return; }
  if (hiddenAt && Date.now() - hiddenAt > RESUME_TO_HOME_MS && currentView !== 'picker' && document.getElementById('view-picker')) goPicker();
  hiddenAt = 0;
});
window.addEventListener('pageshow', (e) => { if (e.persisted && currentView !== 'picker') goPicker(); });

window.A1App = { startApp, replaceAppState, getAppState, normalizeState: normalizeStore, hasProgress, toCloud, SECTIONS };

window.openLevel = openLevel;
