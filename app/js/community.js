// Telegram community signup: inline card on the home page and on the sign-in screen.
// Saving is done by window.DEwegCommunity (js/firebase-app.js): Firestore community/{id} in normal mode,
// localStorage in ?local=1 test mode.
(function () {
  const LEVELS = ['از صفر', 'A1', 'A2', 'B1', 'B2', 'C1'];
  const MAX = 80;
  const ERR = {
    network: 'اتصال اینترنت برقرار نیست یا خیلی کند است. چند لحظه بعد دوباره امتحان کن.',
    invalid: 'آیدی تلگرام درست به نظر نمی‌رسد. یک بار دیگر نگاه کن.',
    unknown: 'ثبت انجام نشد. چند لحظه بعد دوباره امتحان کن.'
  };

  // Returns the normalized "@id", or '' when nothing usable was typed.
  function normalize(raw) {
    let s = String(raw || '').replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '').trim();
    s = s.replace(/^(?:https?:\/\/)?(?:www\.)?(?:t\.me|telegram\.me)\//i, '').replace(/\/+$/, '');
    s = s.replace(/^[@＠\s]+/, '').trim();
    return s ? '@' + s : '';
  }

  function build(source) {
    const card = document.createElement('section');
    card.id = `community-${source}`;
    card.className = `panel community-card community-${source}`;
    card.setAttribute('aria-labelledby', `community-${source}-title`);
    card.innerHTML = `
      <div class="community-head">
        <span class="community-emoji" aria-hidden="true">💬</span>
        <div>
          <h2 id="community-${source}-title" class="community-title">کامیونیتی آلمانی‌خوان‌های DEWeg</h2>
          <p class="community-sub">گروه‌های مطالعه، مکالمه‌های موضوعی باحال، مرور و جمع‌بندی، آمادگی آزمون، ایونت‌های تجربه‌محور به زبان آلمانی و … — آیدی تلگرامت رو بذار تا ادت کنیم.</p>
        </div>
      </div>
      <form class="community-form" novalidate>
        <div class="community-row">
          <div class="community-field">
            <label class="community-label" for="community-${source}-tg">آیدی تلگرام</label>
            <input id="community-${source}-tg" class="search-input community-input" type="text" dir="ltr" inputmode="text"
              autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="${MAX}" placeholder="@username" required>
          </div>
          <div class="community-field">
            <span class="community-label" id="community-${source}-lv">سطح فعلی</span>
            <div class="community-levels" role="radiogroup" aria-required="true" aria-labelledby="community-${source}-lv">
              ${LEVELS.map((l) => `<button type="button" class="community-level" data-level="${l}" dir="${/^[A-C]/.test(l) ? 'ltr' : 'rtl'}" role="radio" aria-checked="false">${l}</button>`).join('')}
            </div>
          </div>
          <button type="submit" class="btn btn-primary community-btn">ثبت آیدی برای عضویت</button>
        </div>
        <p class="community-error" role="alert"></p>
      </form>
      <div class="community-done hidden" role="status" aria-live="polite">
        <p class="community-done-text">✅ ثبت شد! به‌زودی در گروه کامیونیتی تلگرام ادت می‌کنیم.</p>
        <button type="button" class="community-again">ثبت آیدی دیگر</button>
      </div>`;

    const form = card.querySelector('.community-form');
    const input = card.querySelector('.community-input');
    const err = card.querySelector('.community-error');
    const btn = card.querySelector('.community-btn');
    const done = card.querySelector('.community-done');
    const pills = [...card.querySelectorAll('.community-level')];
    const group = card.querySelector('.community-levels');
    let level = '';
    const setLevel = (l) => {
      level = l;
      pills.forEach((p) => p.setAttribute('aria-checked', String(p.dataset.level === l)));
      group.classList.remove('has-error');
    };
    pills.forEach((p) => {
      p.onclick = () => {
        if (submitted && !submitting) unlock();
        if (group.classList.contains('has-error')) err.textContent = '';
        setLevel(p.dataset.level);
      };
    });
    const fail = (msg, onInput) => {
      err.textContent = msg;
      input.classList.toggle('has-error', !!onInput);
      if (onInput) input.focus({ preventScroll: true });
    };
    input.addEventListener('input', () => { if (submitted && !submitting) unlock(); err.textContent = ''; input.classList.remove('has-error'); group.classList.remove('has-error'); });
    input.addEventListener('blur', () => {
      const v = normalize(input.value);
      if (v && !/\s/.test(v) && v.length <= MAX) input.value = v;
    });

    // In-flight guard against accidental double-clicks / rapid repeat submits of the same submission.
    // No rate limit: after an error the form unlocks right away, and after a success it unlocks again
    // when the user starts another signup ("ثبت آیدی دیگر") or edits the Telegram ID or the level.
    let submitting = false;
    let submitted = false;
    const unlock = () => {
      submitting = false;
      submitted = false;
      btn.disabled = false;
      btn.textContent = 'ثبت آیدی برای عضویت';
    };
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (submitting || submitted || btn.disabled) return;
      err.textContent = '';
      const telegram = normalize(input.value);
      if (!telegram) return fail('آیدی تلگرامت رو بنویس.', true);
      if (/\s/.test(telegram)) return fail('آیدی تلگرام فاصله ندارد؛ مثل @username بنویسش.', true);
      if (telegram.length > MAX) return fail('این آیدی خیلی طولانی است.', true);
      input.value = telegram;
      input.classList.remove('has-error');
      if (!LEVELS.includes(level)) {
        fail('لطفاً سطحت را انتخاب کن.', false);
        group.classList.add('has-error');
        pills[0].focus({ preventScroll: true });
        return;
      }
      submitting = true;
      btn.disabled = true; btn.textContent = 'در حال ثبت…';
      let res;
      try {
        // The Firebase module may still be loading when someone is very quick.
        for (let i = 0; i < 40 && !window.DEwegCommunity; i++) await new Promise((r) => setTimeout(r, 250));
        res = window.DEwegCommunity ? await window.DEwegCommunity.submit({ telegram, level, source }) : { ok: false, error: 'network' };
      } catch (ex) { console.warn(ex); res = { ok: false, error: 'unknown' }; }
      submitting = false;
      if (res && res.ok) {
        submitted = true; // button stays disabled until the user changes something or starts another signup
        form.classList.add('hidden');
        done.classList.remove('hidden');
        input.value = '';
        setLevel('');
      } else {
        unlock();
        fail(ERR[(res && res.error) || 'unknown'] || ERR.unknown, false);
      }
    });

    card.querySelector('.community-again').onclick = () => {
      unlock();
      done.classList.add('hidden');
      form.classList.remove('hidden');
      input.focus({ preventScroll: true });
    };
    return card;
  }

  function mount() {
    const home = document.getElementById('view-picker');
    if (home && !document.getElementById('community-home')) home.prepend(build('home'));
    const login = document.getElementById('login-screen');
    if (login && !document.getElementById('community-login')) {
      const card = build('login');
      if (document.getElementById('inapp-notice')) login.prepend(card);
      else login.appendChild(card);
    }
  }
  mount();
})();
