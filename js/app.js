// THEMES and RAW_WORDS are defined in js/words.js



const WORDS = RAW_WORDS.trim().split('\n').map((line, idx) => {
  const parts = line.split('|');
  const themeNum = parts[0];
  const themeObj = THEMES.find(t => t.num === themeNum) || THEMES[0];
  return {
    id: idx + 1,
    themeNum,
    thema: themeObj.id,
    word: parts[1] || '',
    meaning: parts[2] || '',
    plural: parts[3] || '',
    beispiel: parts[4] || '',
    tarjomeh: parts[5] || ''
  };
});

const SRS_INTERVALS = [1, 3, 7, 14];

let appState = {
  knownIds: [],
  srs: {}, // { [wordId]: { step: 0..3, due: 'YYYY-MM-DD' } }
  streak: 0,
  lastPracticeDate: null
};

let currentView = 'home';
let currentThemeNum = '01';
let currentThemeMode = 'flashcards';
let fcSession = { list: [], index: 0, flipped: false, knownCount: 0, unknownCount: 0, isReview: false };
let quizSession = { questions: [], index: 0, score: 0, answered: false, wrongIds: [] };
let touchStartX = null;

function getTodayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDaysStr(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getArticleInfo(wordStr) {
  const trimmed = wordStr.trim();
  if (trimmed.startsWith('der/die/das ')) return { article: null, cls: 'text-neutral', pill: 'art-neutral' };
  if (trimmed.startsWith('der/die ')) return { article: null, cls: 'text-neutral', pill: 'art-neutral' };
  if (/^der\s+/i.test(trimmed) && !trimmed.includes(',')) return { article: 'der', cls: 'text-der', pill: 'art-der' };
  if (/^die\s+/i.test(trimmed) && !trimmed.includes(',')) return { article: 'die', cls: 'text-die', pill: 'art-die' };
  if (/^das\s+/i.test(trimmed) && !trimmed.includes(',')) return { article: 'das', cls: 'text-das', pill: 'art-das' };
  return { article: null, cls: 'text-neutral', pill: 'art-neutral' };
}

function getQuizNounArticle(wordStr) {
  const info = getArticleInfo(wordStr);
  if (!info.article) return null;
  if (wordStr.includes('(Pl.)') || wordStr.includes('/')) return null;
  return info.article;
}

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

async function saveProgress() {
  const today = getTodayStr();
  if (appState.lastPracticeDate !== today) {
    const yesterday = addDaysStr(-1);
    if (appState.lastPracticeDate === yesterday) {
      appState.streak = (appState.streak || 0) + 1;
    } else if (!appState.lastPracticeDate || appState.streak === 0) {
      appState.streak = 1;
    } else {
      appState.streak = 1;
    }
    appState.lastPracticeDate = today;
  }
  try {
    if (typeof window.persistAppState === 'function') window.persistAppState(appState);
  } catch (e) {
    // Ignore persistence error
  }
  updateHeaderAndHomeStats();
}

function getDueReviewWords() {
  const today = getTodayStr();
  const ids = Object.keys(appState.srs).filter(id => {
    const entry = appState.srs[id];
    return entry && entry.due <= today;
  }).map(Number);
  return WORDS.filter(w => ids.includes(w.id));
}

function markWordKnown(wordId, isFromReview) {
  if (!appState.knownIds.includes(wordId)) {
    appState.knownIds.push(wordId);
  }
  if (appState.srs[wordId]) {
    const currentStep = appState.srs[wordId].step || 0;
    const nextStep = currentStep + 1;
    if (nextStep >= SRS_INTERVALS.length) {
      delete appState.srs[wordId];
    } else {
      appState.srs[wordId] = {
        step: nextStep,
        due: addDaysStr(SRS_INTERVALS[nextStep])
      };
    }
  } else if (isFromReview) {
    appState.srs[wordId] = { step: 1, due: addDaysStr(SRS_INTERVALS[1]) };
  }
  saveProgress();
}

function markWordUnknown(wordId) {
  appState.knownIds = appState.knownIds.filter(id => id !== wordId);
  appState.srs[wordId] = {
    step: 0,
    due: getTodayStr()
  };
  saveProgress();
}

function toPersianDigits(num) {
  const map = ['۰','۱','۲','۳','۴','۵','۶','۷','۸','۹'];
  return String(num).replace(/\d/g, d => map[Number(d)]);
}

function updateHeaderAndHomeStats() {
  const total = WORDS.length;
  const knownCount = appState.knownIds.length;
  const dueList = getDueReviewWords();
  const srsTotal = Object.keys(appState.srs).length;

  let completedThemes = 0;
  THEMES.forEach(t => {
    const tWords = WORDS.filter(w => w.themeNum === t.num);
    const tKnown = tWords.filter(w => appState.knownIds.includes(w.id)).length;
    if (tWords.length > 0 && tKnown === tWords.length) completedThemes++;
  });

  const pct = total > 0 ? Math.round((knownCount / total) * 100) : 0;

  const setEl = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };

  setEl('header-review-badge', toPersianDigits(dueList.length));
  setEl('hero-review-count', toPersianDigits(dueList.length));
  setEl('home-streak', toPersianDigits(appState.streak || 0));
  setEl('stat-known', toPersianDigits(knownCount));
  setEl('stat-known-sub', `${toPersianDigits(knownCount)} از ${toPersianDigits(total)} واژه`);
  setEl('stat-review', toPersianDigits(srsTotal));
  setEl('stat-themes-done', toPersianDigits(completedThemes));
  setEl('overall-progress-badge', `پیشرفت کل: ${toPersianDigits(pct)}٪ (${toPersianDigits(knownCount)} از ${toPersianDigits(total)})`);
  setEl('review-queue-pill', `${toPersianDigits(dueList.length)} واژه در صف امروز`);
}

function renderThemesGrid() {
  const grid = document.getElementById('themes-grid');
  if (!grid) return;

  grid.innerHTML = THEMES.map(t => {
    const tWords = WORDS.filter(w => w.themeNum === t.num);
    const tKnown = tWords.filter(w => appState.knownIds.includes(w.id)).length;
    const pct = tWords.length ? Math.round((tKnown / tWords.length) * 100) : 0;
    return `
      <button type="button" class="theme-card" onclick="openTheme('${t.num}')">
        <div class="theme-card-top">
          <span class="theme-tag">تم ${t.num}</span>
          <span class="theme-emoji" aria-hidden="true">${t.emoji}</span>
        </div>
        <div class="theme-name-de">${escapeHtml(t.id)}</div>
        <p class="theme-name-fa">${escapeHtml(t.fa)}</p>
        <div class="progress-bar-wrap">
          <div class="progress-track">
            <div class="progress-fill" style="width: ${pct}%;"></div>
          </div>
          <div class="progress-meta">
            <span>${toPersianDigits(tKnown)} از ${toPersianDigits(tWords.length)} واژه</span>
            <span>${toPersianDigits(pct)}٪</span>
          </div>
        </div>
      </button>
    `;
  }).join('');
}

function renderWordCardHTML(w) {
  const art = getArticleInfo(w.word);
  const isKnown = appState.knownIds.includes(w.id);
  const inSrs = Boolean(appState.srs[w.id]);
  const safeWord = escapeHtml(w.word);
  const safeExample = escapeHtml(w.beispiel);

  return `
    <article class="word-item">
      <div class="word-item-head">
        <span class="word-item-de ${art.cls}"><bdi dir="ltr">${safeWord}</bdi></span>
        <button type="button" class="fc-speak-btn" style="min-height: 36px; padding: 0.2rem 0.6rem;" onclick="speakByWordId(${w.id}, 'word')" aria-label="تلفظ آلمانی ${safeWord}">🔊</button>
      </div>
      <div class="word-item-meaning">معنی: ${escapeHtml(w.meaning)}</div>
      <div class="word-item-plural">Plural: <bdi dir="ltr">${escapeHtml(w.plural)}</bdi></div>
      <div class="word-item-example">
        <div class="word-item-example-de">
          <bdi dir="ltr">${safeExample}</bdi>
          <button type="button" class="fc-speak-btn" style="min-height: 32px; padding: 0.15rem 0.5rem;" onclick="speakByWordId(${w.id}, 'example')" aria-label="تلفظ جمله نمونه">🔊</button>
        </div>
        <div class="word-item-example-fa">${escapeHtml(w.tarjomeh)}</div>
      </div>
      <div class="word-status-row">
        <span class="theme-tag">${escapeHtml(w.thema)}</span>
        <span style="font-size: 0.75rem; font-weight: 700; color: ${isKnown ? 'var(--positive)' : (inSrs ? 'var(--art-die)' : 'var(--on-surface-variant)')};">
          ${isKnown ? '✓ بلد شده‌ام' : (inSrs ? '🔁 در صف مرور' : 'جدید')}
        </span>
      </div>
    </article>
  `;
}

function speakByWordId(wordId, part) {
  const w = WORDS.find(item => item.id === wordId);
  if (!w) return;
  speakGerman(part === 'example' ? w.beispiel : w.word);
}

function handleSearch(query) {
  const container = document.getElementById('search-results-container');
  const clearBtn = document.getElementById('clear-search-btn');
  if (!container) return;

  const q = query.trim().toLowerCase();
  if (!q) {
    container.classList.add('hidden');
    container.innerHTML = '';
    if (clearBtn) clearBtn.classList.add('hidden');
    return;
  }
  if (clearBtn) clearBtn.classList.remove('hidden');

  const matches = WORDS.filter(w =>
    w.word.toLowerCase().includes(q) ||
    w.meaning.toLowerCase().includes(q) ||
    w.plural.toLowerCase().includes(q) ||
    w.beispiel.toLowerCase().includes(q) ||
    w.tarjomeh.toLowerCase().includes(q)
  );

  container.classList.remove('hidden');
  if (matches.length === 0) {
    container.innerHTML = `<p class="hero-note">واژه‌ای با عبارت «${escapeHtml(query)}» پیدا نشد.</p>`;
    return;
  }

  const shown = matches.slice(0, 36);
  container.innerHTML = `
    <p class="hero-note" style="margin-bottom: var(--space-sm);">
      ${toPersianDigits(matches.length)} نتیجه پیدا شد${matches.length > 36 ? ' (نمایش ۳۶ مورد اول)' : ''}:
    </p>
    <div class="words-list">
      ${shown.map(renderWordCardHTML).join('')}
    </div>
  `;
}

function clearSearch() {
  const input = document.getElementById('global-search');
  if (input) input.value = '';
  handleSearch('');
}

function showView(viewName) {
  currentView = viewName;
  ['home', 'theme', 'review'].forEach(v => {
    const el = document.getElementById(`view-${v}`);
    if (el) el.classList.toggle('hidden', v !== viewName);
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function goHome() {
  renderThemesGrid();
  updateHeaderAndHomeStats();
  showView('home');
}

function openTheme(themeNum) {
  currentThemeNum = themeNum;
  const t = THEMES.find(item => item.num === themeNum) || THEMES[0];
  const emojiEl = document.getElementById('theme-view-emoji');
  const titleEl = document.getElementById('theme-view-title');
  const subEl = document.getElementById('theme-view-subtitle');
  const tWords = WORDS.filter(w => w.themeNum === themeNum);

  if (emojiEl) emojiEl.textContent = t.emoji;
  if (titleEl) titleEl.textContent = t.id;
  if (subEl) subEl.textContent = `${t.fa} — ${toPersianDigits(tWords.length)} واژه`;

  showView('theme');
  switchThemeMode('flashcards');
}

function switchThemeMode(mode) {
  currentThemeMode = mode;
  ['flashcards', 'quiz', 'list'].forEach(m => {
    const btn = document.getElementById(`tab-${m}`);
    if (btn) btn.classList.toggle('active', m === mode);
  });

  const container = document.getElementById('theme-mode-content');
  if (!container) return;

  const tWords = WORDS.filter(w => w.themeNum === currentThemeNum);
  if (mode === 'flashcards') {
    startFlashcardSession(tWords, container, false);
  } else if (mode === 'quiz') {
    startQuizSession(tWords, container);
  } else {
    container.innerHTML = `<div class="words-list">${tWords.map(renderWordCardHTML).join('')}</div>`;
  }
}

function openReviewMode() {
  showView('review');
  updateHeaderAndHomeStats();
  const container = document.getElementById('review-mode-content');
  if (!container) return;

  const dueWords = getDueReviewWords();
  if (dueWords.length === 0) {
    container.innerHTML = `
      <div class="panel completion-box">
        <div style="font-size: 2.5rem;">🎉</div>
        <h3 class="section-title">امروز واژه‌ای برای مرور نداری!</h3>
        <p class="hero-note">هر واژه‌ای که در فلشکارت «بلد نبودم» بزنی یا در کوییز اشتباه جواب بدهی، به‌طور خودکار در چرخه‌ی ۱، ۳، ۷ و ۱۴ روزه‌ی مرور امروز قرار می‌گیرد.</p>
        <button type="button" class="btn btn-primary" onclick="goHome()">بازگشت به ۱۵ تم</button>
      </div>
    `;
    return;
  }

  startFlashcardSession(dueWords, container, true);
}

function startFlashcardSession(wordsList, container, isReview) {
  fcSession = {
    list: [...wordsList],
    index: 0,
    flipped: false,
    knownCount: 0,
    unknownCount: 0,
    isReview,
    containerId: container.id
  };
  renderFlashcard();
}

function renderFlashcard() {
  const container = document.getElementById(fcSession.containerId);
  if (!container) return;

  if (fcSession.index >= fcSession.list.length) {
    container.innerHTML = `
      <div class="panel completion-box">
        <div style="font-size: 2.5rem;">🌟</div>
        <h3 class="section-title">آفرین! جلسه‌ی فلشکارت تمام شد</h3>
        <p class="hero-note">
          بلد بودم: <strong>${toPersianDigits(fcSession.knownCount)}</strong> واژه |
          نیاز به مرور: <strong>${toPersianDigits(fcSession.unknownCount)}</strong> واژه
        </p>
        <div style="display: flex; flex-wrap: wrap; gap: var(--space-sm); justify-content: center;">
          <button type="button" class="btn btn-primary" onclick="restartFlashcards()">تمرین دوباره</button>
          <button type="button" class="btn btn-white" onclick="goHome()">بازگشت به خانه</button>
        </div>
      </div>
    `;
    return;
  }

  const w = fcSession.list[fcSession.index];
  const art = getArticleInfo(w.word);
  const total = fcSession.list.length;
  const num = fcSession.index + 1;

  if (!fcSession.flipped) {
    container.innerHTML = `
      <div class="flashcard-stage">
        <div class="flashcard-meta">
          <span>کارت ${toPersianDigits(num)} از ${toPersianDigits(total)}</span>
          <span>${escapeHtml(w.thema)}</span>
        </div>
        <div class="flashcard" tabindex="0" role="button" onclick="flipFlashcard()" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();flipFlashcard();}" ontouchstart="onCardTouchStart(event)" ontouchend="onCardTouchEnd(event)" aria-label="کارت واژه — برای دیدن معنی کلیک کنید">
          <div class="fc-front-word ${art.cls}"><bdi dir="ltr">${escapeHtml(w.word)}</bdi></div>
          <button type="button" class="fc-speak-btn" onclick="event.stopPropagation(); speakByWordId(${w.id}, 'word')">🔊 تلفظ آلمانی</button>
          <div class="fc-hint">برای دیدن معنی و مثال روی کارت بزنید (یا به چپ/راست بکشید)</div>
        </div>
        <div class="fc-actions">
          <button type="button" class="btn btn-know" onclick="answerFlashcard(true)">بلد بودم ✓</button>
          <button type="button" class="btn btn-dont-know" onclick="answerFlashcard(false)">بلد نبودم ✗</button>
        </div>
      </div>
    `;
  } else {
    container.innerHTML = `
      <div class="flashcard-stage">
        <div class="flashcard-meta">
          <span>کارت ${toPersianDigits(num)} از ${toPersianDigits(total)}</span>
          <span>${escapeHtml(w.thema)}</span>
        </div>
        <div class="flashcard" tabindex="0" role="button" onclick="flipFlashcard()" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();flipFlashcard();}" ontouchstart="onCardTouchStart(event)" ontouchend="onCardTouchEnd(event)">
          <div class="fc-back">
            <div class="fc-back-head">
              <span class="fc-back-word ${art.cls}"><bdi dir="ltr">${escapeHtml(w.word)}</bdi></span>
              <button type="button" class="fc-speak-btn" onclick="event.stopPropagation(); speakByWordId(${w.id}, 'word')">🔊</button>
            </div>
            <div class="fc-line">
              <span><strong>معنی:</strong> ${escapeHtml(w.meaning)}</span>
            </div>
            <div class="fc-line">
              <span><strong>Plural:</strong> <bdi dir="ltr">${escapeHtml(w.plural)}</bdi></span>
            </div>
            <div class="fc-line">
              <span class="fc-line-de"><strong>Beispiel:</strong> ${escapeHtml(w.beispiel)}</span>
              <button type="button" class="fc-speak-btn" onclick="event.stopPropagation(); speakByWordId(${w.id}, 'example')">🔊 تلفظ جمله</button>
            </div>
            <div class="fc-line">
              <span><strong>ترجمه:</strong> ${escapeHtml(w.tarjomeh)}</span>
            </div>
          </div>
        </div>
        <div class="fc-actions">
          <button type="button" class="btn btn-know" onclick="answerFlashcard(true)">بلد بودم ✓</button>
          <button type="button" class="btn btn-dont-know" onclick="answerFlashcard(false)">بلد نبودم ✗</button>
        </div>
      </div>
    `;
  }
}

function flipFlashcard() {
  fcSession.flipped = !fcSession.flipped;
  renderFlashcard();
}

function answerFlashcard(known) {
  const w = fcSession.list[fcSession.index];
  if (!w) return;
  if (known) {
    fcSession.knownCount++;
    markWordKnown(w.id, fcSession.isReview);
  } else {
    fcSession.unknownCount++;
    markWordUnknown(w.id);
  }
  fcSession.index++;
  fcSession.flipped = false;
  renderFlashcard();
}

function restartFlashcards() {
  fcSession.index = 0;
  fcSession.flipped = false;
  fcSession.knownCount = 0;
  fcSession.unknownCount = 0;
  renderFlashcard();
}

function onCardTouchStart(e) {
  if (e.changedTouches && e.changedTouches[0]) {
    touchStartX = e.changedTouches[0].clientX;
  }
}

function onCardTouchEnd(e) {
  if (touchStartX === null || !e.changedTouches || !e.changedTouches[0]) return;
  const dx = e.changedTouches[0].clientX - touchStartX;
  touchStartX = null;
  if (Math.abs(dx) < 55) return;
  // Swipe right => known, swipe left => unknown
  if (dx > 0) answerFlashcard(true);
  else answerFlashcard(false);
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function startQuizSession(themeWords, container) {
  const pool = shuffleArray(themeWords);
  const count = Math.min(10, pool.length);
  const chosen = pool.slice(0, count);

  const questions = chosen.map((w, idx) => {
    const nounArt = getQuizNounArticle(w.word);
    const modeRoll = idx % 3;

    if (modeRoll === 2 && nounArt) {
      const baseNoun = w.word.replace(/^(der|die|das)\s+/i, '');
      return {
        word: w,
        typeLabel: 'تشخیص آرتیکل درست',
        prompt: `آرتیکل درست واژه‌ی «${baseNoun}» (${w.meaning}) کدام است؟`,
        isLtrOptions: true,
        options: ['der', 'die', 'das'],
        correctIndex: ['der', 'die', 'das'].indexOf(nounArt)
      };
    }

    const distractors = shuffleArray(
      (themeWords.length >= 4 ? themeWords : WORDS).filter(other => other.id !== w.id)
    ).slice(0, 3);

    if (modeRoll === 1) {
      const opts = shuffleArray([w, ...distractors]);
      return {
        word: w,
        typeLabel: 'واژه‌ی آلمانی از روی معنی',
        prompt: `معادل آلمانی «${w.meaning}» کدام است؟`,
        isLtrOptions: true,
        options: opts.map(o => o.word),
        correctIndex: opts.findIndex(o => o.id === w.id)
      };
    }

    const opts = shuffleArray([w, ...distractors]);
    return {
      word: w,
      typeLabel: 'معنی فارسی از روی واژه',
      prompt: `معنی واژه‌ی «${w.word}» چیست؟`,
      isLtrOptions: false,
      options: opts.map(o => o.meaning),
      correctIndex: opts.findIndex(o => o.id === w.id)
    };
  });

  quizSession = {
    questions,
    index: 0,
    score: 0,
    answered: false,
    selectedIndex: null,
    wrongIds: [],
    containerId: container.id
  };
  renderQuiz();
}

function renderQuiz() {
  const container = document.getElementById(quizSession.containerId);
  if (!container) return;

  if (quizSession.index >= quizSession.questions.length) {
    const total = quizSession.questions.length;
    const pct = total ? Math.round((quizSession.score / total) * 100) : 0;
    container.innerHTML = `
      <div class="panel completion-box">
        <div style="font-size: 2.5rem;">🏆</div>
        <h3 class="section-title">نتیجه‌ی کوییز: ${toPersianDigits(quizSession.score)} از ${toPersianDigits(total)} (${toPersianDigits(pct)}٪)</h3>
        <p class="hero-note">
          ${quizSession.wrongIds.length > 0
            ? `${toPersianDigits(quizSession.wrongIds.length)} واژه‌ی اشتباه به بخش «مرور امروز» اضافه شد تا در چرخه‌ی تکرار فاصله‌دار مرور شوند.`
            : 'عالی بود! به همه‌ی سؤال‌ها پاسخ درست دادی.'}
        </p>
        <div style="display: flex; flex-wrap: wrap; gap: var(--space-sm); justify-content: center;">
          <button type="button" class="btn btn-primary" onclick="switchThemeMode('quiz')">کوییز جدید</button>
          <button type="button" class="btn btn-white" onclick="openReviewMode()">رفتن به مرور امروز</button>
        </div>
      </div>
    `;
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
            if (quizSession.answered) {
              if (i === q.correctIndex) cls += ' correct';
              else if (i === quizSession.selectedIndex) cls += ' wrong';
            }
            return `
              <button type="button" class="${cls}" ${quizSession.answered ? 'disabled' : ''} onclick="selectQuizOption(${i})">
                <span ${q.isLtrOptions ? 'dir="ltr"' : ''}>${escapeHtml(opt)}</span>
                ${quizSession.answered && i === q.correctIndex ? '<span>✓</span>' : ''}
                ${quizSession.answered && i === quizSession.selectedIndex && i !== q.correctIndex ? '<span>✗</span>' : ''}
              </button>
            `;
          }).join('')}
        </div>

        ${quizSession.answered ? `
          <div class="quiz-feedback">
            <div><strong>پاسخ درست:</strong> <span class="${art.cls}" style="font-weight: 800;"><bdi dir="ltr">${escapeHtml(w.word)}</bdi></span> — ${escapeHtml(w.meaning)}</div>
            <div class="word-item-example-de" style="margin-top: var(--space-xs);">
              <bdi dir="ltr">${escapeHtml(w.beispiel)}</bdi>
              <button type="button" class="fc-speak-btn" style="min-height: 34px; padding: 0.2rem 0.6rem;" onclick="speakByWordId(${w.id}, 'example')">🔊</button>
            </div>
            <div class="word-item-example-fa">${escapeHtml(w.tarjomeh)}</div>
            <div style="margin-top: var(--space-sm);">
              <button type="button" class="btn btn-primary" onclick="nextQuizQuestion()">
                ${quizSession.index + 1 < quizSession.questions.length ? 'سؤال بعدی ←' : 'مشاهده‌ی نتیجه'}
              </button>
            </div>
          </div>
        ` : ''}
      </div>
    </div>
  `;
}

function selectQuizOption(idx) {
  if (quizSession.answered) return;
  const q = quizSession.questions[quizSession.index];
  quizSession.answered = true;
  quizSession.selectedIndex = idx;

  if (idx === q.correctIndex) {
    quizSession.score++;
  } else {
    if (!quizSession.wrongIds.includes(q.word.id)) {
      quizSession.wrongIds.push(q.word.id);
    }
    markWordUnknown(q.word.id);
  }
  renderQuiz();
}

function nextQuizQuestion() {
  quizSession.index++;
  quizSession.answered = false;
  quizSession.selectedIndex = null;
  renderQuiz();
}

function normalizeState(saved) {
  if (!saved || typeof saved !== 'object') return null;
  return {
    knownIds: Array.isArray(saved.knownIds) ? saved.knownIds : [],
    srs: saved.srs && typeof saved.srs === 'object' ? saved.srs : {},
    streak: typeof saved.streak === 'number' ? saved.streak : 0,
    lastPracticeDate: saved.lastPracticeDate || null
  };
}

// Called by js/firebase-app.js after sign-in (or in ?local=1 mode) with the loaded state.
function startApp(saved) {
  appState = normalizeState(saved) || { knownIds: [], srs: {}, streak: 0, lastPracticeDate: null };
  fcSession = { list: [], index: 0, flipped: false, knownCount: 0, unknownCount: 0, isReview: false };
  quizSession = { questions: [], index: 0, score: 0, answered: false, wrongIds: [] };
  clearSearch();
  goHome();
  renderThemesGrid();
  updateHeaderAndHomeStats();
}

// Used when another device updates the cloud copy while this page is open.
function replaceAppState(saved) {
  const s = normalizeState(saved);
  if (!s) return;
  appState = s;
  renderThemesGrid();
  updateHeaderAndHomeStats();
}

function getAppState() { return appState; }

window.A1App = { startApp, replaceAppState, getAppState, normalizeState, WORDS, THEMES };
  
