// DEweg Grammar module: Grammatik aktiv (A1, A2, B1)
// Lazy-loads data/grammar-{a1,a2,b1}.json?v=16 on demand so home & vocab stay fast.
// Progress is stored per level in store.grammar_{a1,a2,b1} and synced via window.persistAppState.

const GRAMMAR_LEVELS = {
  a1: {
    key: 'a1', storeKey: 'grammar_a1', label: 'A1', emoji: '📘',
    title: 'گرامر آلمانی A1',
    tagline: 'درسنامه‌های فارسی، تمرین‌های تعاملی و پاسخنامه‌ی رسمی از کتاب Grammatik aktiv A1',
    chaptersTotal: 30, exercisesTotal: 184
  },
  a2: {
    key: 'a2', storeKey: 'grammar_a2', label: 'A2', emoji: '📗',
    title: 'گرامر آلمانی A2',
    tagline: 'درسنامه‌های فارسی، تمرین‌های تعاملی و پاسخنامه‌ی رسمی از کتاب Grammatik aktiv A2',
    chaptersTotal: 20, exercisesTotal: 115
  },
  b1: {
    key: 'b1', storeKey: 'grammar_b1', label: 'B1', emoji: '📙',
    title: 'گرامر آلمانی B1',
    tagline: 'درسنامه‌های فارسی، تمرین‌های تعاملی و پاسخنامه‌ی رسمی از کتاب Grammatik aktiv B1',
    chaptersTotal: 35, exercisesTotal: 232
  },
  b2: {
    key: 'b2', storeKey: 'grammar_b2', label: 'B2', emoji: '📕',
    title: 'گرامر آلمانی B2',
    tagline: 'درسنامه‌های کامل، تمرین‌های تعاملی و پاسخنامه‌ی رسمی از کتاب Grammatik aktiv B2',
    chaptersTotal: 66, exercisesTotal: 378
  },
  c1: {
    key: 'c1', storeKey: 'grammar_c1', label: 'C1', emoji: '🎓',
    title: 'گرامر آلمانی C1',
    tagline: 'درسنامه‌های پیشرفته، تمرین‌های تعاملی و پاسخنامه‌ی رسمی از کتاب Grammatik aktiv C1',
    chaptersTotal: 22, exercisesTotal: 114
  }
};
const GRAMMAR_KEYS = ['a1', 'a2', 'b1', 'b2', 'c1'];
const GRAMMAR_CACHE = {};
const GRAMMAR_DRAFTS_KEY = 'deweg:grammar-drafts:v1';

let currentGrammarLevel = 'a1';
let currentGrammarChapterIdx = 0;
let currentGrammarTab = 'all'; // 'all' | 'lesson' | 'exercises'
let grammarSearchQuery = '';
let grammarDraftsCache = null;

function gStore(lvl) {
  const sk = GRAMMAR_LEVELS[lvl].storeKey;
  if (!store[sk] || typeof store[sk] !== 'object') {
    store[sk] = emptyGrammarSection();
  }
  return store[sk];
}

function grammarStreak(lvl) {
  const s = gStore(lvl);
  if (!s.lastDate) return 0;
  const today = getTodayStr();
  const yesterday = addDaysStr(-1);
  return (s.lastDate === today || s.lastDate === yesterday) ? (s.streak || 0) : 0;
}

function recordGrammarActivity(lvl) {
  const s = gStore(lvl);
  const today = getTodayStr();
  const yesterday = addDaysStr(-1);
  if (!s.days || typeof s.days !== 'object') s.days = {};
  s.days[today] = (s.days[today] || 0) + 1;
  if (s.lastDate !== today) {
    s.streak = s.lastDate === yesterday ? (s.streak || 0) + 1 : 1;
    s.lastDate = today;
  }
  s.best = Math.max(s.best || 0, s.streak);
  const cutoff = addDaysStr(-DAY_KEEP);
  Object.keys(s.days).forEach(d => { if (d < cutoff) delete s.days[d]; });
}

function grammarDoneCount(lvl) {
  return Object.keys(gStore(lvl).done || {}).length;
}

// ---------------- Local Drafts for Interactive Inputs ----------------
function loadGrammarDrafts() {
  if (grammarDraftsCache) return grammarDraftsCache;
  try {
    const raw = localStorage.getItem(GRAMMAR_DRAFTS_KEY);
    grammarDraftsCache = raw ? JSON.parse(raw) : {};
    if (!grammarDraftsCache || typeof grammarDraftsCache !== 'object') grammarDraftsCache = {};
  } catch (e) { grammarDraftsCache = {}; }
  return grammarDraftsCache;
}

function saveGrammarDraft(exId, fieldKey, val) {
  const drafts = loadGrammarDrafts();
  if (!drafts[exId] || typeof drafts[exId] !== 'object') drafts[exId] = {};
  if (val === '' || val === false || val == null) {
    delete drafts[exId][fieldKey];
    if (!Object.keys(drafts[exId]).length) delete drafts[exId];
  } else {
    drafts[exId][fieldKey] = val;
  }
  try { localStorage.setItem(GRAMMAR_DRAFTS_KEY, JSON.stringify(drafts)); } catch (e) { /* quota */ }
}

function clearExerciseDrafts(exId) {
  const drafts = loadGrammarDrafts();
  delete drafts[exId];
  try { localStorage.setItem(GRAMMAR_DRAFTS_KEY, JSON.stringify(drafts)); } catch (e) { /* ignore */ }
  const card = document.querySelector(`[data-ex-id="${CSS.escape(exId)}"]`);
  if (!card) return;
  card.querySelectorAll('input.gr-blank, input.gr-line-input').forEach(inp => { inp.value = ''; });
  card.querySelectorAll('input.gr-check').forEach(cb => { cb.checked = false; });
}

// ---------------- Lazy Data Loader ----------------
async function loadGrammarLevel(lvl) {
  if (GRAMMAR_CACHE[lvl]) return GRAMMAR_CACHE[lvl];
  const resp = await fetch(`data/grammar-${lvl}.json?v=17`);
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const data = await resp.json();
  GRAMMAR_CACHE[lvl] = data;
  return data;
}

// ---------------- Home Picker Grammar Cards ----------------
function renderGrammarPicker() {
  const grid = document.getElementById('grammar-picker-grid');
  if (!grid) return;
  grid.innerHTML = GRAMMAR_KEYS.map(lvl => {
    const cfg = GRAMMAR_LEVELS[lvl];
    const done = grammarDoneCount(lvl);
    const total = cfg.exercisesTotal;
    const p = pct(done, total);
    const streak = grammarStreak(lvl);
    return `
      <button type="button" class="panel section-card grammar-picker-card" onclick="openGrammarLevel('${lvl}')">
        <div class="section-card-top">
          <span class="level-badge level-${lvl}" dir="ltr">${cfg.label} · Grammatik</span>
          <span class="theme-emoji" aria-hidden="true">${cfg.emoji}</span>
        </div>
        <h3 class="section-card-title">${escapeHtml(cfg.title)}</h3>
        <p class="section-card-tagline">${toPersianDigits(cfg.chaptersTotal)} فصل · ${toPersianDigits(total)} تمرین تعاملی با پاسخنامه</p>
        <div class="section-card-stats">
          <span>🔥 ${toPersianDigits(streak)} روز</span>
          <span>✅ ${toPersianDigits(p)}٪ انجام‌شده</span>
        </div>
        <div class="stack-bar" role="img" aria-label="پیشرفت گرامر ${cfg.label}">
          <span class="sb-m" style="width:${p}%"></span>
        </div>
        <div class="progress-meta"><span>${toPersianDigits(done)} از ${toPersianDigits(total)} تمرین</span></div>
        <span class="btn btn-primary section-card-btn">ورود به گرامر ${cfg.label} ←</span>
      </button>`;
  }).join('');
}

// ---------------- Grammar Level Home (Chapter List) ----------------
async function openGrammarLevel(lvl) {
  if (!GRAMMAR_LEVELS[lvl]) return;
  currentGrammarLevel = lvl;
  if (typeof currentLevel !== 'undefined') currentLevel = lvl;
  grammarSearchQuery = '';
  const si = document.getElementById('grammar-search');
  if (si) si.value = '';
  const clearBtn = document.getElementById('clear-grammar-search-btn');
  if (clearBtn) clearBtn.classList.add('hidden');

  showView('grammar-home');
  const grid = document.getElementById('grammar-chapters-grid');
  if (grid && !GRAMMAR_CACHE[lvl]) {
    grid.innerHTML = `<div class="panel empty-state">در حال بارگذاری فصل‌های گرامر ${GRAMMAR_LEVELS[lvl].label}…</div>`;
  }
  updateGrammarLevelHeader();
  try {
    await loadGrammarLevel(lvl);
    renderGrammarHome();
  } catch (e) {
    if (grid) {
      grid.innerHTML = `<div class="panel empty-state">خطا در بارگذاری داده‌های گرامر. لطفاً اتصال اینترنت را بررسی کن و دوباره تلاش کن.</div>`;
    }
  }
}

function updateGrammarLevelHeader() {
  const cfg = GRAMMAR_LEVELS[currentGrammarLevel];
  const badge = document.getElementById('grammar-level-badge');
  if (badge) {
    badge.className = `level-badge level-${currentGrammarLevel}`;
    badge.textContent = cfg.label;
  }
  setText('grammar-level-title', cfg.title);
  setText('grammar-level-tagline', cfg.tagline);
  const swBtn = document.getElementById('gr-switch-vocab-btn');
  if (swBtn) {
    const hasVocab = typeof SECTIONS !== 'undefined' && !!SECTIONS[currentGrammarLevel];
    swBtn.classList.toggle('hidden', !hasVocab);
    swBtn.textContent = `🗂 فلش‌کارت ${cfg.label}`;
  }
  const backBtn = document.getElementById('gr-back-level-btn');
  if (backBtn) backBtn.textContent = `← سطح ${cfg.label}`;
}

function renderGrammarHome() {
  const lvl = currentGrammarLevel;
  const cfg = GRAMMAR_LEVELS[lvl];
  const data = GRAMMAR_CACHE[lvl];
  if (!data) return;
  updateGrammarLevelHeader();

  const doneMap = gStore(lvl).done || {};
  const totalEx = data.chapters.reduce((acc, ch) => acc + (ch.exercises ? ch.exercises.length : 0), 0);
  const doneEx = Object.keys(doneMap).length;
  const p = pct(doneEx, totalEx);
  const streak = grammarStreak(lvl);

  setText('grammar-streak', toPersianDigits(streak));
  setText('grammar-done-count', `${toPersianDigits(doneEx)} از ${toPersianDigits(totalEx)} تمرین`);
  setText('grammar-pct-badge', `${toPersianDigits(p)}٪ انجام‌شده`);
  const bar = document.getElementById('grammar-level-bar');
  if (bar) bar.innerHTML = `<div class="stack-bar"><span class="sb-m" style="width:${p}%"></span></div>`;

  const q = grammarSearchQuery.trim().toLowerCase();
  const chapters = data.chapters.map((ch, idx) => ({ ch, idx })).filter(({ ch }) => {
    if (!q) return true;
    return String(ch.chapterNumber).includes(q)
      || (ch.titleDe || '').toLowerCase().includes(q)
      || (ch.titleFa || '').toLowerCase().includes(q)
      || (ch.subtitleDe || '').toLowerCase().includes(q)
      || (ch.sectionTitle || '').toLowerCase().includes(q);
  });

  setText('grammar-chapters-title', `${toPersianDigits(data.chapters.length)} فصل گرامر ${cfg.label}`);
  const grid = document.getElementById('grammar-chapters-grid');
  if (!grid) return;

  if (!chapters.length) {
    grid.innerHTML = `<div class="panel empty-state">فصلی با این عبارت پیدا نشد.</div>`;
    return;
  }

  grid.innerHTML = chapters.map(({ ch, idx }) => {
    const exList = ch.exercises || [];
    const chDone = exList.filter(ex => doneMap[ex.id]).length;
    const chPct = pct(chDone, exList.length);
    const complete = exList.length > 0 && chDone === exList.length;
    return `
      <button type="button" class="panel theme-card grammar-chapter-card${complete ? ' gr-ch-done' : ''}" onclick="openGrammarChapter('${lvl}', ${idx})">
        <div class="theme-card-top">
          <span class="gr-ch-num">فصل ${toPersianDigits(ch.chapterNumber)}</span>
          ${complete ? '<span class="gr-done-chip">✓ کامل شد</span>' : `<span class="gr-ex-chip">${toPersianDigits(chDone)} از ${toPersianDigits(exList.length)} تمرین</span>`}
        </div>
        <div class="theme-de" dir="ltr">${escapeHtml(ch.titleDe || '')}</div>
        <div class="theme-fa">${escapeHtml(ch.titleFa || '')}</div>
        ${ch.sectionTitle ? `<div class="gr-sec-tag">${escapeHtml(ch.sectionTitle)}</div>` : ''}
        <div class="stack-bar" style="margin-top:auto"><span class="sb-m" style="width:${chPct}%"></span></div>
      </button>`;
  }).join('');
}

function handleGrammarSearch(val) {
  grammarSearchQuery = val || '';
  const clearBtn = document.getElementById('clear-grammar-search-btn');
  if (clearBtn) clearBtn.classList.toggle('hidden', !grammarSearchQuery.trim());
  renderGrammarHome();
}

function clearGrammarSearch() {
  const si = document.getElementById('grammar-search');
  if (si) si.value = '';
  handleGrammarSearch('');
}

// ---------------- Grammar Chapter View ----------------
async function openGrammarChapter(lvl, idx) {
  if (!GRAMMAR_LEVELS[lvl]) return;
  currentGrammarLevel = lvl;
  const data = await loadGrammarLevel(lvl);
  if (!data || !data.chapters[idx]) return;
  currentGrammarChapterIdx = idx;
  currentGrammarTab = 'all';
  showView('grammar-chapter');
  renderGrammarChapter();
}

function switchGrammarTab(tab) {
  currentGrammarTab = tab;
  ['all', 'lesson', 'exercises'].forEach(t => {
    const b = document.getElementById(`gr-tab-${t}`);
    if (b) b.classList.toggle('active', t === tab);
  });
  const lessonEl = document.getElementById('gr-lesson-section');
  const exEl = document.getElementById('gr-exercises-section');
  if (lessonEl) lessonEl.classList.toggle('hidden', tab === 'exercises');
  if (exEl) exEl.classList.toggle('hidden', tab === 'lesson');
}

function renderGrammarChapter() {
  const lvl = currentGrammarLevel;
  const data = GRAMMAR_CACHE[lvl];
  if (!data) return;
  const ch = data.chapters[currentGrammarChapterIdx];
  if (!ch) return;

  const doneMap = gStore(lvl).done || {};
  const exList = ch.exercises || [];
  const chDone = exList.filter(ex => doneMap[ex.id]).length;

  setText('gr-ch-badge', `فصل ${toPersianDigits(ch.chapterNumber)} · ${GRAMMAR_LEVELS[lvl].label}`);
  setText('gr-ch-title-de', ch.titleDe || '');
  setText('gr-ch-title-fa', ch.titleFa || '');
  const subEl = document.getElementById('gr-ch-subtitle');
  if (subEl) {
    const parts = [ch.subtitleDe, ch.sectionTitle].filter(Boolean);
    subEl.textContent = parts.join(' — ');
    subEl.classList.toggle('hidden', !parts.length);
  }
  setText('gr-ch-progress-pill', `${toPersianDigits(chDone)} از ${toPersianDigits(exList.length)} تمرین انجام‌شده`);

  ['all', 'lesson', 'exercises'].forEach(t => {
    const b = document.getElementById(`gr-tab-${t}`);
    if (b) b.classList.toggle('active', t === currentGrammarTab);
  });

  const lessonEl = document.getElementById('gr-lesson-section');
  if (lessonEl) {
    lessonEl.innerHTML = `<h3 class="gr-part-title">📖 درسنامه (Grammatik)</h3>` + renderLessonBlocks(ch.lesson || []);
    lessonEl.classList.toggle('hidden', currentGrammarTab === 'exercises');
  }

  const exEl = document.getElementById('gr-exercises-section');
  if (exEl) {
    exEl.innerHTML = `<h3 class="gr-part-title">✏️ تمرین‌ها (Übungen)</h3>` + exList.map(ex => renderExerciseCard(ex, doneMap)).join('');
    exEl.classList.toggle('hidden', currentGrammarTab === 'lesson');
    bindExerciseInputs(exEl);
  }

  // Prev / Next chapter navigation
  const navEl = document.getElementById('gr-ch-nav');
  if (navEl) {
    const prev = data.chapters[currentGrammarChapterIdx - 1];
    const next = data.chapters[currentGrammarChapterIdx + 1];
    navEl.innerHTML = `
      ${prev ? `<button type="button" class="btn btn-white gr-nav-btn" onclick="openGrammarChapter('${lvl}', ${currentGrammarChapterIdx - 1})">→ فصل قبلی: ${toPersianDigits(prev.chapterNumber)}. ${escapeHtml(prev.titleFa || prev.titleDe)}</button>` : '<span></span>'}
      ${next ? `<button type="button" class="btn btn-primary gr-nav-btn" onclick="openGrammarChapter('${lvl}', ${currentGrammarChapterIdx + 1})">فصل بعدی: ${toPersianDigits(next.chapterNumber)}. ${escapeHtml(next.titleFa || next.titleDe)} ←</button>` : '<span></span>'}
    `;
  }
}

// ---------------- Lesson Block Renderers ----------------
function renderLessonBlocks(blocks) {
  return blocks.map(b => {
    if (!b || !b.type) return '';
    switch (b.type) {
      case 'heading':
        return `<div class="gr-block gr-heading">
          ${b.textDe ? `<div class="gr-heading-de" dir="ltr">${escapeHtml(b.textDe)}</div>` : ''}
          ${b.textFa ? `<div class="gr-heading-fa">${escapeHtml(b.textFa)}</div>` : ''}
        </div>`;

      case 'rule':
        return `<div class="panel gr-block gr-rule">
          ${b.textDe ? `<div class="gr-de" dir="ltr">${formatGrammarText(b.textDe)}</div>` : ''}
          ${b.textFa ? `<div class="gr-fa">${formatGrammarText(b.textFa)}</div>` : ''}
        </div>`;

      case 'tip':
        return `<div class="gr-block gr-callout gr-tip">
          <div class="gr-callout-head">💡 نکته</div>
          ${b.textDe ? `<div class="gr-de" dir="ltr">${formatGrammarText(b.textDe)}</div>` : ''}
          ${b.textFa ? `<div class="gr-fa">${formatGrammarText(b.textFa)}</div>` : ''}
        </div>`;

      case 'note': {
        const pts = Array.isArray(b.points) && b.points.length
          ? `<ul class="gr-note-points">${b.points.map(p => `<li>${formatGrammarText(p)}</li>`).join('')}</ul>`
          : '';
        return `<div class="gr-block gr-callout gr-note">
          <div class="gr-callout-head">📌 ${escapeHtml(b.title || 'توضیح گرامری')}</div>
          ${b.textDe ? `<div class="gr-de" dir="ltr">${formatGrammarText(b.textDe)}</div>` : ''}
          ${b.textFa ? `<div class="gr-fa">${formatGrammarText(b.textFa)}</div>` : ''}
          ${b.text ? `<div class="gr-fa">${formatGrammarText(b.text)}</div>` : ''}
          ${pts}
        </div>`;
      }

      case 'examples': {
        const items = Array.isArray(b.items) ? b.items : [];
        return `<div class="panel gr-block gr-examples">
          <div class="gr-examples-label">مثال‌ها:</div>
          <ul class="gr-examples-list" dir="ltr">
            ${items.map(it => {
              const s = String(it || '');
              const cls = s.trim().startsWith('✗') ? 'gr-ex-wrong' : (s.trim().startsWith('✓') ? 'gr-ex-right' : '');
              return `<li class="${cls}">${formatGrammarText(s)}</li>`;
            }).join('')}
          </ul>
        </div>`;
      }

      case 'table':
        return `<div class="panel gr-block gr-table-block">
          ${b.title ? `<div class="gr-table-title">${escapeHtml(b.title)}</div>` : ''}
          <div class="gr-table-wrap" dir="ltr">
            <table class="gr-table">
              ${Array.isArray(b.headers) && b.headers.length ? `<thead><tr>${b.headers.map(h => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead>` : ''}
              <tbody>
                ${(b.rows || []).map(row => `<tr>${(Array.isArray(row) ? row : [row]).map(cell => `<td>${formatGrammarText(cell)}</td>`).join('')}</tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>`;

      case 'image': {
        const cap = b.caption || b.captionFa || b.captionDe || '';
        return `<figure class="panel gr-block gr-figure">
          <img src="${escapeHtml(b.src)}" alt="${escapeHtml(cap || 'تصویر درسنامه')}" loading="lazy">
          ${cap ? `<figcaption>${escapeHtml(cap)}</figcaption>` : ''}
        </figure>`;
      }

      default:
        return '';
    }
  }).join('');
}

function formatGrammarText(text) {
  let s = escapeHtml(String(text ?? ''));
  s = s.replace(/\n/g, '<br>');
  s = s.replace(/✗/g, '<span class="gr-mark-wrong">✗</span>');
  s = s.replace(/✓/g, '<span class="gr-mark-right">✓</span>');
  return s;
}

// ---------------- Interactive Exercise Renderer ----------------
const BLANK_RE = /(_{2,}|…{2,}|…|\.{4,})/g;
const CHECK_RE = /(☐|\[\s?\])/g;
const NO_INPUT_TYPES = new Set(['read_aloud', 'speaking_reading']);

function renderInteractiveString(raw, exId, keyPrefix, drafts, isExample) {
  let idx = 0;
  let hasWidget = false;
  const escaped = escapeHtml(String(raw ?? ''));

  let out = escaped.replace(BLANK_RE, (m) => {
    if (isExample) return `<span class="gr-blank-example">${m}</span>`;
    hasWidget = true;
    const fk = `${keyPrefix}_b${idx++}`;
    const val = escapeHtml((drafts[exId] && drafts[exId][fk]) || '');
    const size = Math.min(24, Math.max(8, m.length + 3));
    return `<input type="text" class="gr-blank" dir="ltr" autocomplete="off" spellcheck="false" size="${size}" data-ex="${escapeHtml(exId)}" data-fk="${fk}" value="${val}" aria-label="جای خالی">`;
  });

  out = out.replace(CHECK_RE, () => {
    if (isExample) return '☐';
    hasWidget = true;
    const fk = `${keyPrefix}_c${idx++}`;
    const checked = !!(drafts[exId] && drafts[exId][fk]);
    return `<input type="checkbox" class="gr-check" data-ex="${escapeHtml(exId)}" data-fk="${fk}"${checked ? ' checked' : ''} aria-label="انتخاب گزینه">`;
  });

  return { html: out, hasWidget };
}

function renderExerciseCard(ex, doneMap) {
  const exId = ex.id;
  const isDone = !!doneMap[exId];
  const drafts = loadGrammarDrafts();
  const exType = ex.type || '';

  const wordBankHTML = Array.isArray(ex.wordBank) && ex.wordBank.length
    ? `<div class="gr-wordbank" dir="ltr">${ex.wordBank.map(w => `<span class="gr-wb-chip">${escapeHtml(w)}</span>`).join('')}</div>`
    : '';

  const imgHTML = ex.image
    ? `<figure class="gr-figure gr-ex-figure">
        <img src="${escapeHtml(ex.image)}" alt="${escapeHtml(ex.imageCaption || 'تصویر تمرین')}" loading="lazy">
        ${ex.imageCaption ? `<figcaption>${escapeHtml(ex.imageCaption)}</figcaption>` : ''}
      </figure>`
    : '';

  // Exercise table (supports both ex.table.{headers,rows} and ex.headers/ex.rows)
  let tableHTML = '';
  const tblObj = ex.table && typeof ex.table === 'object' ? ex.table : (Array.isArray(ex.rows) && ex.rows.length ? { headers: ex.headers || ex.tableHeaders || [], rows: ex.rows } : null);
  if (tblObj && Array.isArray(tblObj.rows) && tblObj.rows.length) {
    tableHTML = `<div class="gr-table-wrap gr-ex-table-wrap" dir="ltr">
      <table class="gr-table">
        ${Array.isArray(tblObj.headers) && tblObj.headers.length ? `<thead><tr>${tblObj.headers.map(h => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead>` : ''}
        <tbody>
          ${tblObj.rows.map((row, rIdx) => {
            const cells = Array.isArray(row) ? row : [row];
            return `<tr>${cells.map((cell, cIdx) => {
              const txt = String(cell ?? '');
              const isExCell = txt.includes('(مثال)') || txt.includes('(Beispiel)');
              const r = renderInteractiveString(txt, exId, `t${rIdx}_${cIdx}`, drafts, isExCell);
              return `<td>${r.html}</td>`;
            }).join('')}</tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>`;
  } else if (Array.isArray(ex.tableHeaders) && ex.tableHeaders.length) {
    tableHTML = `<div class="gr-wordbank" dir="ltr">${ex.tableHeaders.map(h => `<span class="gr-wb-chip gr-wb-head">${escapeHtml(h)}</span>`).join('')}</div>`;
  }

  // Exercise items
  const items = Array.isArray(ex.items) ? ex.items : [];
  const itemsHTML = items.length ? `<div class="gr-items">
    ${items.map((it, i) => {
      const isObj = it && typeof it === 'object';
      const idLabel = isObj && it.id ? String(it.id) : '';
      const rawPrompt = isObj ? (it.prompt || '') : String(it || '');
      const isExample = !!(isObj && it.example) || /\(مثال\)|\(Beispiel\)/i.test(rawPrompt);
      const r = renderInteractiveString(rawPrompt, exId, `i${i}`, drafts, isExample);
      const needsLineInput = !isExample && !r.hasWidget && !NO_INPUT_TYPES.has(exType);
      const lineFk = `i${i}_line`;
      const lineVal = escapeHtml((drafts[exId] && drafts[exId][lineFk]) || '');
      return `<div class="gr-item${isExample ? ' gr-item-example' : ''}">
        <div class="gr-item-prompt" dir="ltr">
          ${idLabel ? `<span class="gr-item-id">${escapeHtml(idLabel)}.</span> ` : ''}
          ${r.html}
          ${isExample ? ' <span class="gr-ex-badge" dir="rtl">مثال</span>' : ''}
        </div>
        ${needsLineInput ? `<input type="text" class="gr-line-input" dir="ltr" autocomplete="off" spellcheck="false" data-ex="${escapeHtml(exId)}" data-fk="${lineFk}" value="${lineVal}" placeholder="پاسخ خود را اینجا بنویسید…">` : ''}
      </div>`;
    }).join('')}
  </div>` : '';

  // Official Answers (Lösungen)
  const answers = Array.isArray(ex.answers) ? ex.answers : [];
  const solId = `sol-${exId}`;
  const solutionsHTML = answers.length ? `
    <div id="${escapeHtml(solId)}" class="gr-solutions hidden">
      <div class="gr-sol-head">✅ پاسخنامه‌ی رسمی (Lösungen)</div>
      <ul class="gr-sol-list" dir="ltr">
        ${answers.map(a => `<li>${escapeHtml(String(a))}</li>`).join('')}
      </ul>
    </div>` : '';

  const numDisplay = ex.number != null ? `تمرین ${toPersianDigits(String(ex.number))}` : 'تمرین';
  return `
    <article class="panel gr-exercise${isDone ? ' gr-ex-completed' : ''}" data-ex-id="${escapeHtml(exId)}">
      <div class="gr-ex-head">
        <div class="gr-ex-head-main">
          <span class="gr-ex-num">${numDisplay}</span>
          ${ex.titleDe ? `<span class="gr-ex-title" dir="ltr">${escapeHtml(ex.titleDe)}</span>` : ''}
          ${ex.levelBadge ? `<span class="gr-lvl-pill" dir="ltr">${escapeHtml(ex.levelBadge)}</span>` : ''}
        </div>
        ${isDone ? '<span class="gr-done-chip">✓ انجام شد</span>' : ''}
      </div>
      ${ex.instructionDe ? `<p class="gr-inst-de" dir="ltr">${escapeHtml(ex.instructionDe)}</p>` : ''}
      ${ex.instructionFa ? `<p class="gr-inst-fa">${escapeHtml(ex.instructionFa)}</p>` : ''}
      ${ex.tipDe ? `<div class="gr-ex-tip" dir="ltr">💡 ${escapeHtml(ex.tipDe)}</div>` : ''}
      ${imgHTML}
      ${wordBankHTML}
      ${tableHTML}
      ${itemsHTML}
      <div class="gr-ex-actions">
        ${answers.length ? `<button type="button" class="btn btn-white gr-sol-btn" onclick="toggleExerciseSolution('${escapeHtml(exId)}', this)">👁 نمایش پاسخنامه (Lösungen)</button>` : ''}
        <button type="button" class="btn ${isDone ? 'btn-know' : 'btn-primary'} gr-done-btn" onclick="toggleExerciseDone('${escapeHtml(exId)}')">${isDone ? '✓ انجام‌شده (لغو)' : '✓ علامت‌گذاری به عنوان انجام‌شده'}</button>
        <button type="button" class="btn btn-white gr-reset-btn" onclick="clearExerciseDrafts('${escapeHtml(exId)}')">پاک کردن پاسخ‌ها</button>
      </div>
      ${solutionsHTML}
    </article>`;
}

function bindExerciseInputs(container) {
  container.querySelectorAll('input.gr-blank, input.gr-line-input').forEach(inp => {
    inp.addEventListener('input', () => saveGrammarDraft(inp.dataset.ex, inp.dataset.fk, inp.value));
  });
  container.querySelectorAll('input.gr-check').forEach(cb => {
    cb.addEventListener('change', () => saveGrammarDraft(cb.dataset.ex, cb.dataset.fk, cb.checked));
  });
}

function toggleExerciseSolution(exId, btn) {
  const el = document.getElementById(`sol-${exId}`);
  if (!el) return;
  const nowHidden = el.classList.toggle('hidden');
  if (btn) btn.textContent = nowHidden ? '👁 نمایش پاسخنامه (Lösungen)' : '🙈 پنهان کردن پاسخنامه';
}

function toggleExerciseDone(exId) {
  const lvl = currentGrammarLevel;
  const s = gStore(lvl);
  if (!s.done || typeof s.done !== 'object') s.done = {};
  if (s.done[exId]) {
    delete s.done[exId];
  } else {
    s.done[exId] = getTodayStr();
    recordGrammarActivity(lvl);
  }
  saveProgress();
  // Update card UI in place without losing scroll position or open solutions
  const isDone = !!s.done[exId];
  const card = document.querySelector(`[data-ex-id="${CSS.escape(exId)}"]`);
  if (card) {
    card.classList.toggle('gr-ex-completed', isDone);
    const btn = card.querySelector('.gr-done-btn');
    if (btn) {
      btn.className = `btn ${isDone ? 'btn-know' : 'btn-primary'} gr-done-btn`;
      btn.textContent = isDone ? '✓ انجام‌شده (لغو)' : '✓ علامت‌گذاری به عنوان انجام‌شده';
    }
    const head = card.querySelector('.gr-ex-head');
    if (head) {
      const existing = head.querySelector('.gr-done-chip');
      if (isDone && !existing) head.insertAdjacentHTML('beforeend', '<span class="gr-done-chip">✓ انجام شد</span>');
      else if (!isDone && existing) existing.remove();
    }
  }
  // Update chapter progress pill
  const data = GRAMMAR_CACHE[lvl];
  if (data && data.chapters[currentGrammarChapterIdx]) {
    const exList = data.chapters[currentGrammarChapterIdx].exercises || [];
    const chDone = exList.filter(ex => s.done[ex.id]).length;
    setText('gr-ch-progress-pill', `${toPersianDigits(chDone)} از ${toPersianDigits(exList.length)} تمرین انجام‌شده`);
  }
}

window.openGrammarLevel = openGrammarLevel;
window.openGrammarChapter = openGrammarChapter;
window.switchGrammarTab = switchGrammarTab;
window.handleGrammarSearch = handleGrammarSearch;
window.clearGrammarSearch = clearGrammarSearch;
window.toggleExerciseSolution = toggleExerciseSolution;
window.toggleExerciseDone = toggleExerciseDone;
window.clearExerciseDrafts = clearExerciseDrafts;
window.renderGrammarPicker = renderGrammarPicker;
