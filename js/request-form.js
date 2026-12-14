// Tutoring / self-study consultation request: card on the section picker + form dialog.
// Saving is done by window.DEwegRequests (js/firebase-app.js): Firestore in normal mode,
// localStorage in ?local=1 test mode.
(function () {
  const OPTS = {
    type: [['private', 'کلاس خصوصی'], ['consult', 'مشاوره سلف‌استادی']],
    level: [['none', 'مبتدی (هیچی)'], ['A1', 'A1'], ['A2', 'A2'], ['B1', 'B1'], ['B2', 'B2'], ['C1', 'C1']],
    goal: [['exam', 'آزمون (گوته، telc، …)'], ['migration', 'مهاجرت'], ['work', 'کار'], ['study', 'تحصیل'], ['interest', 'علاقهٔ شخصی'], ['other', 'دیگر']],
    timeOfDay: [['morning', 'صبح'], ['afternoon', 'عصر'], ['evening', 'شب']],
    days: [['weekdays', 'روزهای هفته'], ['weekend', 'آخر هفته'], ['any', 'فرقی ندارد']]
  };
  const MAX = { name: 80, contact: 80, goalText: 500, notes: 1000 };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (id) => document.getElementById(id);

  function chips(name, label, required, ltrValues) {
    return `<fieldset class="req-field" id="rf-${name}">
      <legend class="req-label">${label}${required ? ' <span class="req-star" aria-hidden="true">*</span>' : ''}</legend>
      <div class="req-chips" role="radiogroup">${OPTS[name].map(([v, t]) => `
        <label class="req-chip"><input type="radio" name="${name}" value="${v}"${required ? ' required' : ''}><span${ltrValues && /^[A-C]\d$/.test(v) ? ' dir="ltr"' : ''}>${esc(t)}</span></label>`).join('')}
      </div>
      <p class="req-error" id="re-${name}" role="alert"></p>
    </fieldset>`;
  }

  function buildCard() {
    const picker = $('view-picker');
    if (!picker || $('request-card')) return;
    const card = document.createElement('section');
    card.id = 'request-card';
    card.className = 'panel request-card';
    card.innerHTML = `<div class="request-card-text">
        <span class="request-card-emoji" aria-hidden="true">🎓</span>
        <p>برای سلف‌استادی به مشاوره نیاز داری یا کلاس خصوصی آلمانی می‌خوای؟ درخواستت رو ثبت کن.</p>
      </div>
      <button type="button" class="btn btn-primary request-card-btn" id="request-open-btn">ثبت درخواست</button>`;
    picker.appendChild(card);
    $('request-open-btn').onclick = openForm;
  }

  function buildDialog() {
    const wrap = document.createElement('div');
    wrap.id = 'request-dialog';
    wrap.className = 'req-overlay hidden';
    wrap.innerHTML = `<div class="req-modal" role="dialog" aria-modal="true" aria-labelledby="req-title">
      <div class="req-head">
        <h2 id="req-title" class="section-title">ثبت درخواست کلاس یا مشاوره</h2>
        <button type="button" class="btn btn-white req-close" id="req-close" aria-label="بستن">✕</button>
      </div>
      <form id="req-form" novalidate>
        <p class="req-intro">فرم را پر کن تا خودم باهات تماس بگیرم. فیلدهای ستاره‌دار لازم‌اند.</p>
        <div class="req-field">
          <label class="req-label" for="rf-name-in">نام و نام خانوادگی <span class="req-star" aria-hidden="true">*</span></label>
          <input id="rf-name-in" name="name" class="search-input" type="text" maxlength="${MAX.name}" autocomplete="name" required>
          <p class="req-error" id="re-name" role="alert"></p>
        </div>
        <div class="req-field">
          <label class="req-label" for="rf-contact-in">راه ارتباطی <span class="req-star" aria-hidden="true">*</span></label>
          <input id="rf-contact-in" name="contact" class="search-input" type="text" maxlength="${MAX.contact}" placeholder="آیدی تلگرام یا شماره موبایل" autocomplete="tel" required>
          <p class="req-error" id="re-contact" role="alert"></p>
        </div>
        ${chips('type', 'نوع درخواست', true)}
        ${chips('level', 'سطح فعلی آلمانی', true, true)}
        ${chips('goal', 'هدف یادگیری', true)}
        <div class="req-field">
          <label class="req-label" for="rf-goaltext-in">در چند جمله بگو هدفت چیست <span class="req-opt">(اختیاری)</span></label>
          <textarea id="rf-goaltext-in" name="goalText" class="search-input req-textarea" rows="2" maxlength="${MAX.goalText}" placeholder="در چند جمله بگو…"></textarea>
        </div>
        <div class="req-field">
          <span class="req-label">زمان پیشنهادی <span class="req-star" aria-hidden="true">*</span></span>
          ${chips('timeOfDay', 'چه ساعتی؟', true)}
          ${chips('days', 'چه روزهایی؟', true)}
        </div>
        <div class="req-field">
          <label class="req-label" for="rf-notes-in">توضیحات بیشتر <span class="req-opt">(اختیاری)</span></label>
          <textarea id="rf-notes-in" name="notes" class="search-input req-textarea" rows="3" maxlength="${MAX.notes}"></textarea>
        </div>
        <p class="req-error req-form-error" id="re-form" role="alert"></p>
        <div class="req-actions">
          <button type="submit" class="btn btn-primary" id="req-submit">ثبت درخواست</button>
          <button type="button" class="btn btn-white" id="req-cancel">انصراف</button>
        </div>
      </form>
      <div id="req-done" class="req-done hidden">
        <div class="req-done-emoji" aria-hidden="true">🌿</div>
        <p class="req-done-title">درخواستت ثبت شد!</p>
        <p class="req-done-text">به‌زودی از همان راه ارتباطی که نوشتی باهات تماس می‌گیرم.</p>
        <button type="button" class="btn btn-primary" id="req-done-close">باشه</button>
      </div>
    </div>`;
    document.body.appendChild(wrap);
    const close = () => closeForm();
    $('req-close').onclick = close; $('req-cancel').onclick = close; $('req-done-close').onclick = close;
    wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !wrap.classList.contains('hidden')) close(); });
    $('req-form').addEventListener('submit', onSubmit);
    $('req-form').addEventListener('input', (e) => {
      const n = e.target.name; if (!n) return;
      const err = $(`re-${n}`); if (err) err.textContent = '';
      const fs = $(`rf-${n}`); if (fs) fs.classList.remove('has-error');
      if (e.target.classList) e.target.classList.remove('has-error');
    });
  }

  let lastFocus = null;
  function openForm() {
    if (!$('request-dialog')) buildDialog();
    lastFocus = document.activeElement;
    const form = $('req-form');
    form.classList.remove('hidden'); $('req-done').classList.add('hidden');
    $('re-form').textContent = '';
    const nameIn = $('rf-name-in');
    if (!nameIn.value) {
      const d = window.DEwegRequests && window.DEwegRequests.defaultName();
      if (d) nameIn.value = d.slice(0, MAX.name);
    }
    $('request-dialog').classList.remove('hidden');
    document.body.classList.add('req-open');
    setTimeout(() => (nameIn.value ? $('rf-contact-in') : nameIn).focus({ preventScroll: true }), 50);
  }
  function closeForm() {
    $('request-dialog').classList.add('hidden');
    document.body.classList.remove('req-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  function setErr(name, msg) {
    const e = $(`re-${name}`); if (e) e.textContent = msg;
    const fs = $(`rf-${name}`); if (fs) fs.classList.add('has-error');
    const inp = document.querySelector(`#req-form [name="${name}"]`);
    if (inp && inp.type === 'text') inp.classList.add('has-error');
  }

  function collect() {
    const f = $('req-form');
    const val = (n) => { const el = f.querySelector(`[name="${n}"]:checked`) || f.querySelector(`[name="${n}"]:not([type=radio])`); return el ? el.value : ''; };
    const clean = (s, max) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, max);
    const cleanMulti = (s, max) => String(s || '').replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max);
    return {
      name: clean(val('name'), MAX.name), contact: clean(val('contact'), MAX.contact),
      type: val('type'), level: val('level'), goal: val('goal'),
      goalText: cleanMulti(val('goalText'), MAX.goalText),
      timeOfDay: val('timeOfDay'), days: val('days'),
      notes: cleanMulti(val('notes'), MAX.notes)
    };
  }

  function validate(d) {
    let first = null;
    const bad = (n, m) => { setErr(n, m); if (!first) first = n; };
    if (d.name.length < 2) bad('name', 'نام و نام خانوادگی‌ات را بنویس.');
    if (d.contact.length < 3) bad('contact', 'آیدی تلگرام یا شماره موبایلت را بنویس تا بتوانم باهات تماس بگیرم.');
    else if (!/[A-Za-z0-9۰-۹٠-٩]/.test(d.contact)) bad('contact', 'آیدی تلگرام (مثلاً @name) یا شماره موبایل درست بنویس.');
    if (!d.type) bad('type', 'نوع درخواست را انتخاب کن.');
    if (!d.level) bad('level', 'سطح فعلی آلمانی‌ات را انتخاب کن.');
    if (!d.goal) bad('goal', 'هدفت از یادگیری را انتخاب کن.');
    if (!d.timeOfDay) bad('timeOfDay', 'ساعت مناسب را انتخاب کن.');
    if (!d.days) bad('days', 'روزهای مناسب را انتخاب کن.');
    if (first) {
      const el = $(`rf-${first}`) || $(`rf-${first}-in`);
      if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      const inp = document.querySelector(`#req-form [name="${first}"]`);
      if (inp && inp.type === 'text') inp.focus({ preventScroll: true });
    }
    return !first;
  }

  const ERR = {
    limit: 'امروز یک درخواست ثبت کرده‌ای و به دستم رسیده 🌿 اگر چیزی را می‌خواهی عوض کنی، فردا دوباره می‌توانی درخواست بدهی.',
    auth: 'برای ثبت درخواست اول با حساب گوگل وارد شو.',
    network: 'اتصال اینترنت برقرار نیست یا خیلی کند است. چند لحظه بعد دوباره «ثبت درخواست» را بزن.',
    invalid: 'بعضی از فیلدها درست پر نشده‌اند. یک بار دیگر نگاه کن.',
    unknown: 'ثبت درخواست انجام نشد. چند لحظه بعد دوباره امتحان کن.'
  };

  async function onSubmit(e) {
    e.preventDefault();
    $('re-form').textContent = '';
    const d = collect();
    if (!validate(d)) return;
    const btn = $('req-submit');
    btn.disabled = true; btn.textContent = 'در حال ثبت…';
    let res;
    try {
      res = window.DEwegRequests ? await window.DEwegRequests.submit(d) : { ok: false, error: 'unknown' };
    } catch (err) { console.warn(err); res = { ok: false, error: 'unknown' }; }
    btn.disabled = false; btn.textContent = 'ثبت درخواست';
    if (res && res.ok) {
      $('req-form').classList.add('hidden');
      $('req-done').classList.remove('hidden');
      $('req-form').reset();
      $('req-done-close').focus({ preventScroll: true });
    } else {
      $('re-form').textContent = ERR[(res && res.error) || 'unknown'] || ERR.unknown;
      $('re-form').scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }

  window.openRequestForm = openForm;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', buildCard); else buildCard();
})();
