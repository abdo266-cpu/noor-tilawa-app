/* نور التلاوة — حزمة الخدمات الإضافية (NoorExtras)
 * خطة الختمة • محفوظاتي والملاحظات • بطاقات المشاركة (Canvas) • الإحصائيات • استماع بدون إنترنت (IndexedDB)
 * - لا تعتمد على أي مكتبة خارجية، وتعمل من file:// ومن الخادم.
 * - تُعرّض: NoorExtras.{ onTab, onPageShown, render, onLanguageChange, saveAyah }
 */
(function (global) {
  'use strict';
  const Noor = (global.Noor = global.Noor || {});
  const L = (ar, en) => (Noor.i18n ? Noor.i18n.L(ar, en) : ar);
  const isEn = () => (Noor.i18n ? Noor.i18n.lang() === 'en' : false);
  const latDigits = (v) => (Noor.i18n ? Noor.i18n.latDigits(String(v)) : String(v));
  const dsp = (v) => (isEn() ? latDigits(v) : (typeof arDigits === 'function' ? arDigits(String(v)) : String(v)));
  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = (msg, ms) => { try { if (typeof showToast === 'function') showToast(msg, ms); } catch {} };
  const getState = () => (typeof state !== 'undefined' && state ? state : null);
  const save = () => { try { if (typeof saveState === 'function') saveState(); else if (Noor.App && Noor.App.save) Noor.App.save(); } catch {} };
  const surahList = () => (typeof SURAHS !== 'undefined' && Array.isArray(SURAHS) ? SURAHS : []);
  const surahById = (id) => surahList().find((s) => Number(s.id) === Number(id)) || null;
  const surahEn = (id) => (Noor.i18n ? Noor.i18n.surahEn(Number(id)) : ('Surah ' + id));
  const surahLabel = (id) => {
    const su = surahById(id);
    return isEn() ? `${id}. ${surahEn(id)}` : `${dsp(id)}. ${su ? su.name : ''}`.trim();
  };
  const pad2 = (n) => String(n).padStart(2, '0');
  const dayKey = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  const todayKey = () => dayKey(new Date());
  const shiftKey = (key, delta) => {
    const p = String(key).split('-').map(Number);
    const d = new Date(p[0] || 2026, (p[1] || 1) - 1, p[2] || 1);
    d.setDate(d.getDate() + delta);
    return dayKey(d);
  };
  const diffDays = (fromKey, toKey) => {
    const a = String(fromKey).split('-').map(Number);
    const b = String(toKey).split('-').map(Number);
    const da = new Date(a[0], (a[1] || 1) - 1, a[2] || 1);
    const db = new Date(b[0], (b[1] || 1) - 1, b[2] || 1);
    return Math.round((db - da) / 86400000);
  };
  const fmtBytes = (n) => {
    const b = Number(n) || 0;
    if (b >= 1048576) return `${(b / 1048576).toFixed(1)} MB`;
    if (b >= 1024) return `${Math.round(b / 1024)} KB`;
    return `${b} B`;
  };
  const fmtDate = (ts) => {
    try {
      const d = new Date(Number(ts) || Date.now());
      const loc = isEn() ? 'en-GB' : 'ar-EG';
      return new Intl.DateTimeFormat(loc, { year: 'numeric', month: 'short', day: 'numeric' }).format(d);
    } catch { return ''; }
  };

  /* ============================ الحالة ============================ */
  function ensureStats() {
    const st = getState();
    if (!st) return { pages: [], days: [], daily: {}, khatmas: 0, lastKhatmaAt: 0 };
    if (!st.stats || typeof st.stats !== 'object') st.stats = {};
    const s = st.stats;
    if (!Array.isArray(s.pages)) s.pages = [];
    if (!Array.isArray(s.days)) s.days = [];
    if (!s.daily || typeof s.daily !== 'object') s.daily = {};
    s.khatmas = Number(s.khatmas) || 0;
    s.lastKhatmaAt = Number(s.lastKhatmaAt) || 0;
    return s;
  }
  function ensureKhatma() {
    const st = getState();
    if (!st) return { active: false, days: 30, startDate: '', startPage: 1, completedAt: 0, readPages: [] };
    if (!st.khatma || typeof st.khatma !== 'object') st.khatma = { active: false, days: 30, startDate: '', startPage: 1, completedAt: 0, readPages: [] };
    const k = st.khatma;
    if (!Array.isArray(k.readPages)) k.readPages = [];
    if (!Number(k.days)) k.days = 30;
    return k;
  }
  function ensureSaved() {
    const st = getState();
    if (!st) return [];
    if (!Array.isArray(st.savedAyahs)) st.savedAyahs = [];
    return st.savedAyahs;
  }
  function dayEntry(key, create) {
    const s = ensureStats();
    let d = s.daily[key];
    if (!d || typeof d !== 'object') {
      if (!create) return { pages: [], ayahs: 0 };
      d = { pages: [], ayahs: 0 };
      s.daily[key] = d;
    }
    if (!Array.isArray(d.pages)) d.pages = [];
    d.ayahs = Number(d.ayahs) || 0;
    return d;
  }

  /* ============================ الإحصائيات ============================ */
  const TOTAL_AYAHS = 6236;
  const TOTAL_PAGES = 604;

  function recordPageRead(pageNum) {
    const st = getState();
    if (!st) return false;
    const p = Math.max(1, Math.min(TOTAL_PAGES, Number(pageNum) || 0));
    if (!p) return false;
    const s = ensureStats();
    const pages = (typeof MUSHAF_PAGES !== 'undefined' && MUSHAF_PAGES) || [];
    const pg = pages[p - 1];
    const ayCount = Math.max(1, Number(pg && pg.ayahCount) || 1);
    const tk = todayKey();
    let changed = false;

    const day = dayEntry(tk, true);
    if (!day.pages.includes(p)) {
      day.pages.push(p);
      day.ayahs += ayCount;
      changed = true;
    }
    if (!s.pages.includes(p)) { s.pages.push(p); changed = true; }
    if (!s.days.includes(tk)) { s.days.push(tk); changed = true; }

    const kh = ensureKhatma();
    if (kh.active) {
      if (!kh.readPages.includes(p)) {
        kh.readPages.push(p);
        changed = true;
        if (kh.days && diffDays(kh.startDate, tk) >= Number(kh.days) && kh.readPages.length < TOTAL_PAGES) {
          // تجاوز المدة المخططة: تستمر الخطة حتى تُكمل الصفحات
        }
        if (kh.readPages.length >= TOTAL_PAGES) completeKhatma();
      }
    }
    if (changed) save();
    return changed;
  }

  function completeKhatma() {
    const kh = ensureKhatma();
    const s = ensureStats();
    kh.active = false;
    kh.completedAt = Date.now();
    s.khatmas = (Number(s.khatmas) || 0) + 1;
    s.lastKhatmaAt = kh.completedAt;
    save();
    toast(L('ما شاء الله! أتممت ختمة القرآن الكريم — تقبّل الله منك', 'MashaAllah! You have completed a full Quran khatma — may Allah accept it'), 4200);
    try { renderKhatma(); } catch {}
    try { if (Noor.Bus && Noor.Bus.emit) Noor.Bus.emit('khatma:completed', { at: kh.completedAt }); } catch {}
  }

  function statsSummary() {
    const s = ensureStats();
    const ayahsRead = Math.min(TOTAL_AYAHS, s.pages.reduce((sum, p) => {
      const pages = (typeof MUSHAF_PAGES !== 'undefined' && MUSHAF_PAGES) || [];
      const pg = pages[p - 1];
      return sum + Math.max(1, Number(pg && pg.ayahCount) || 1);
    }, 0));
    const daySet = new Set(s.days);
    // السلسلة الحالية
    let cur = 0;
    let probe = daySet.has(todayKey()) ? todayKey() : shiftKey(todayKey(), -1);
    while (daySet.has(probe)) { cur++; probe = shiftKey(probe, -1); }
    // أفضل سلسلة
    const sorted = Array.from(daySet).sort();
    let best = 0, run = 0, prev = null;
    sorted.forEach((k) => {
      if (prev && diffDays(prev, k) === 1) run++; else run = 1;
      if (run > best) best = run;
      prev = k;
    });
    return {
      ayahsRead,
      pagesRead: s.pages.length,
      currentStreak: cur,
      bestStreak: Math.max(best, cur),
      khatmas: Number(s.khatmas) || 0,
      activePlan: ensureKhatma().active
    };
  }

  function renderStats() {
    const box = $('stats-cards');
    const chart = $('stats-week-chart');
    const totalEl = $('stats-week-total');
    if (!box || !chart) return;
    const sum = statsSummary();
    const pct = Math.round((sum.ayahsRead / TOTAL_AYAHS) * 100);
    const cards = [
      { icon: '#ic-book', val: dsp(sum.ayahsRead), label: L('آية مقروءة', 'Ayahs read'), sub: L(`من ${dsp(TOTAL_AYAHS)} آية (${dsp(pct)}%)`, `of ${latDigits(TOTAL_AYAHS)} ayahs (${pct}%)`) },
      { icon: '#ic-bookmark', val: dsp(sum.pagesRead), label: L('صفحة من المصحف', 'Mushaf pages read'), sub: L(`من ${dsp(TOTAL_PAGES)} صفحة`, `of ${latDigits(TOTAL_PAGES)} pages`) },
      { icon: '#ic-clock', val: dsp(sum.currentStreak), label: L('يوم متواصل', 'Day streak'), sub: L(`أفضل سلسلة: ${dsp(sum.bestStreak)} يوم`, `Best streak: ${latDigits(sum.bestStreak)} days`) },
      { icon: '#ic-sparkle', val: dsp(sum.khatmas), label: L('ختمة مكتملة', 'Completed khatmas'), sub: sum.activePlan ? L('لديك خطة ختمة نشطة', 'You have an active khatma plan') : L('ابدأ خطة ختمة جديدة', 'Start a new khatma plan') }
    ];
    box.innerHTML = cards.map((c) => `
      <div class="stat-card">
        <span class="stat-card-icon"><svg class="icon"><use href="${c.icon}"/></svg></span>
        <div class="stat-card-value">${esc(c.val)}</div>
        <div class="stat-card-label">${esc(c.label)}</div>
        <div class="stat-card-sub">${esc(c.sub)}</div>
      </div>`).join('');

    // آخر 7 أيام
    const days = [];
    for (let i = 6; i >= 0; i--) days.push(shiftKey(todayKey(), -i));
    const vals = days.map((k) => dayEntry(k, false).ayahs || 0);
    const maxVal = Math.max(1, ...vals);
    const total = vals.reduce((a, b) => a + b, 0);
    let wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    try {
      wd = days.map((k) => {
        const p = k.split('-').map(Number);
        const d = new Date(p[0], p[1] - 1, p[2]);
        return new Intl.DateTimeFormat(isEn() ? 'en-US' : 'ar-EG', { weekday: 'short' }).format(d);
      });
    } catch {}
    chart.innerHTML = days.map((k, i) => {
      const v = vals[i];
      const h = v > 0 ? Math.max(6, Math.round((v / maxVal) * 100)) : 0;
      const isToday = k === todayKey();
      return `<div class="stats-bar-col${isToday ? ' is-today' : ''}">
        <span class="stats-bar-value">${esc(dsp(v))}</span>
        <div class="stats-bar-track"><span class="stats-bar-fill${v ? '' : ' is-zero'}" style="height:${v ? h : 3}%"></span></div>
        <span class="stats-bar-day">${esc(wd[i])}</span>
      </div>`;
    }).join('');
    if (totalEl) totalEl.textContent = L(`${dsp(total)} آية هذا الأسبوع`, `${latDigits(total)} ayahs this week`);
  }

  /* ============================ خطة الختمة ============================ */
  function startKhatma(days) {
    const d = Math.round(Number(days));
    if (!Number.isFinite(d) || d < 7 || d > 365) {
      toast(L('اختر مدة بين ٧ و٣٦٥ يومًا', 'Choose a duration between 7 and 365 days'));
      return false;
    }
    const kh = ensureKhatma();
    kh.active = true;
    kh.days = d;
    kh.startDate = todayKey();
    kh.startPage = (getState() && getState().quran && Number(getState().quran.page)) || 1;
    kh.completedAt = 0;
    kh.readPages = [];
    // إذا كانت الصفحة الحالية قد قُرئت اليوم قبل بدء الخطة نحتسبها
    save();
    renderKhatma();
    toast(L(`تم بدء خطة الختمة في ${dsp(d)} يومًا — وردك اليومي نحو ${dsp(Math.ceil(TOTAL_PAGES / d))} صفحة`, `Khatma plan started in ${latDigits(d)} days — your daily portion is about ${Math.ceil(TOTAL_PAGES / d)} pages`), 3400);
    return true;
  }
  function cancelKhatma() {
    const kh = ensureKhatma();
    kh.active = false;
    kh.readPages = [];
    save();
    renderKhatma();
    toast(L('تم إلغاء خطة الختمة', 'Khatma plan cancelled'));
  }

  function renderKhatma() {
    const active = $('khatma-active');
    if (!active) return;
    const kh = ensureKhatma();
    const s = ensureStats();
    // مزامنة حقول التذكير
    try {
      const chk = $('setting-khatma-reminder');
      const tm = $('khatma-reminder-time');
      const st = getState();
      if (chk && st && st.settings) chk.checked = Boolean(st.settings.khatmaReminderEnabled);
      if (tm && st && st.settings) tm.value = st.settings.khatmaReminderTime || '20:30';
    } catch {}

    if (!kh.active) {
      if (!kh.completedAt && !s.khatmas) { active.classList.add('hidden'); active.innerHTML = ''; return; }
      active.classList.remove('hidden');
      const last = kh.completedAt || s.lastKhatmaAt;
      active.innerHTML = `
        <div class="khatma-done">
          <svg class="icon"><use href="#ic-sparkle"/></svg>
          <div>
            <div>${esc(L('ما شاء الله! أتممت ختمة القرآن الكريم', 'MashaAllah! You completed a full Quran khatma'))}</div>
            <div style="font-weight:600;font-size:.72rem;color:var(--muted)">${esc(L(`عدد الختمات المكتملة: ${dsp(s.khatmas)}${last ? ' — آخر ختمة: ' + fmtDate(last) : ''}`, `Completed khatmas: ${latDigits(s.khatmas)}${last ? ' — last one: ' + fmtDate(last) : ''}`))}</div>
          </div>
        </div>`;
      return;
    }

    active.classList.remove('hidden');
    const done = Math.min(TOTAL_PAGES, kh.readPages.length);
    const pct = Math.round((done / TOTAL_PAGES) * 100);
    const target = Math.ceil(TOTAL_PAGES / Number(kh.days || 30));
    const todayPages = dayEntry(todayKey(), false).pages.length;
    const elapsed = Math.max(1, diffDays(kh.startDate, todayKey()) + 1);
    const remainingDays = Math.max(0, Number(kh.days) - elapsed);
    const remainingPages = Math.max(0, TOTAL_PAGES - done);
    const todayPct = Math.min(100, Math.round((todayPages / Math.max(1, target)) * 100));
    const todayDone = todayPages >= target;

    active.innerHTML = `
      <div class="khatma-active-head">
        <div>
          <span class="section-eyebrow">${esc(L('خطة نشطة', 'Active plan'))}</span>
          <h3>${esc(L(`ختمة ${dsp(kh.days)} يومًا`, `Khatma in ${latDigits(kh.days)} days`))}</h3>
        </div>
        <span class="status-pill">${esc(L(`اليوم ${dsp(Math.min(elapsed, Number(kh.days)))} من ${dsp(kh.days)}`, `Day ${latDigits(Math.min(elapsed, Number(kh.days)))} of ${latDigits(kh.days)}`))}</span>
      </div>
      <div class="khatma-progress">
        <div class="khatma-progress-row"><span>${esc(L('تقدّم الختمة', 'Khatma progress'))}</span><strong>${esc(L(`${dsp(done)} / ${dsp(TOTAL_PAGES)} صفحة (${dsp(pct)}%)`, `${latDigits(done)} / ${latDigits(TOTAL_PAGES)} pages (${pct}%)`))}</strong></div>
        <div class="khatma-bar"><span style="width:${pct}%"></span></div>
      </div>
      <div class="khatma-progress">
        <div class="khatma-progress-row"><span>${esc(L("ورد اليوم", "Today's portion"))}</span><strong>${esc(L(`${dsp(todayPages)} / ${dsp(target)} صفحة${todayDone ? ' ✓' : ''}`, `${latDigits(todayPages)} / ${latDigits(target)} pages${todayDone ? ' ✓' : ''}`))}</strong></div>
        <div class="khatma-bar is-today"><span style="width:${todayPct}%"></span></div>
      </div>
      <div class="khatma-stats">
        <div class="khatma-stat"><strong>${esc(dsp(target))}</strong><span>${esc(L('وردك اليومي (صفحة)', 'Daily portion (pages)'))}</span></div>
        <div class="khatma-stat"><strong>${esc(dsp(remainingPages))}</strong><span>${esc(L('صفحة متبقية', 'Pages remaining'))}</span></div>
        <div class="khatma-stat"><strong>${esc(dsp(remainingDays))}</strong><span>${esc(L('يوم متبقٍ', 'Days remaining'))}</span></div>
        <div class="khatma-stat"><strong>${esc(dsp(done))}</strong><span>${esc(L('صفحة مقروءة', 'Pages read'))}</span></div>
      </div>
      <div class="khatma-actions">
        <button type="button" class="btn btn-rose btn-sm" data-khatma-goto-quran><svg class="icon"><use href="#ic-book"/></svg> ${esc(L('اذهب للمصحف واقرأ وردك', 'Go to the Mushaf and read your portion'))}</button>
        <button type="button" class="btn btn-soft btn-sm" data-khatma-cancel><svg class="icon"><use href="#ic-x"/></svg> ${esc(L('إلغاء الخطة', 'Cancel plan'))}</button>
      </div>`;
  }

  /* ============================ محفوظاتي والملاحظات ============================ */
  function findSaved(id) { return ensureSaved().find((x) => x.id === id) || null; }

  function saveAyah(surahId, ayahNum, surahName, note) {
    const st = getState();
    const su = surahById(surahId);
    if (!st || !su) { toast(L('تعذر حفظ الآية', 'Could not save the ayah')); return 'error'; }
    const ay = Math.max(1, Math.min((su.ayahs || []).length || 1, Number(ayahNum) || 1));
    const text = (su.ayahs || [])[ay - 1];
    if (!text) { toast(L('تعذر العثور على نص الآية', 'Ayah text not found')); return 'error'; }
    const id = `${Number(su.id)}:${ay}`;
    const list = ensureSaved();
    const existing = list.find((x) => x.id === id);
    const cleanNote = note == null ? null : String(note).trim().slice(0, 600);
    if (existing) {
      if (cleanNote != null && cleanNote !== (existing.note || '')) {
        existing.note = cleanNote;
        save();
        toast(L('الآية محفوظة بالفعل — تم تحديث ملاحظتك', 'Ayah already saved — your note was updated'));
        refreshAfterSavedChange();
        return 'updated';
      }
      toast(L('هذه الآية محفوظة بالفعل في محفوظاتي', 'This ayah is already in your saved items'));
      return 'exists';
    }
    list.unshift({ id, surahId: Number(su.id), ayahNum: ay, note: cleanNote || '', createdAt: Date.now() });
    save();
    toast(L('تم حفظ الآية — تجدها في «محفوظاتي»', 'Ayah saved — find it in "Saved"'));
    refreshAfterSavedChange();
    return 'added';
  }
  function refreshAfterSavedChange() {
    try {
      if (typeof state !== 'undefined' && state && (state.activeTab === 'saved' || state.activeTab === 'cards')) {
        if (state.activeTab === 'saved') renderSaved();
        if (state.activeTab === 'cards') renderCards();
      }
    } catch {}
  }
  function deleteSaved(id) {
    const st = getState();
    if (!st) return;
    st.savedAyahs = ensureSaved().filter((x) => x.id !== id);
    save();
    renderSaved();
    toast(L('تم حذف الآية من المحفوظات', 'Ayah removed from saved items'));
  }
  function updateSavedNote(id, note) {
    const it = findSaved(id);
    if (!it) return;
    const clean = String(note == null ? '' : note).trim().slice(0, 600);
    if ((it.note || '') === clean) return;
    it.note = clean;
    save();
    toast(L('تم حفظ الملاحظة', 'Note saved'));
  }

  function savedRef(surahId, ayahNum) {
    const su = surahById(surahId);
    const name = isEn() ? surahEn(surahId) : (su ? su.name : '');
    return isEn() ? `Surah ${name} — Ayah ${latDigits(ayahNum)}` : `سورة ${name} — الآية ${arDigits(ayahNum)}`;
  }

  function fillSurahSelect(sel, selectedId) {
    if (!sel) return;
    const cur = Number(selectedId) || 1;
    sel.innerHTML = surahList().map((s) => `<option value="${s.id}">${esc(surahLabel(s.id))}</option>`).join('');
    sel.value = String(cur);
  }
  function fillAyahSelect(sel, surahId, selectedAyah) {
    if (!sel) return;
    const su = surahById(surahId) || surahList()[0];
    const n = Math.max(1, Number(su && su.versesCount) || (su && su.ayahs && su.ayahs.length) || 1);
    const cur = Math.max(1, Math.min(n, Number(selectedAyah) || 1));
    let html = '';
    for (let i = 1; i <= n; i++) html += `<option value="${i}">${esc(L(`الآية ${dsp(i)}`, `Ayah ${latDigits(i)}`))}</option>`;
    sel.innerHTML = html;
    sel.value = String(cur);
  }

  function renderSaved() {
    const listEl = $('saved-list');
    if (!listEl) return;
    // نموذج الإضافة
    const suSel = $('saved-add-surah');
    const aySel = $('saved-add-ayah');
    if (suSel && !suSel.options.length) {
      const lr = (getState() && getState().quran && getState().quran.lastRead) || {};
      fillSurahSelect(suSel, lr.surahId || 1);
      fillAyahSelect(aySel, suSel.value, lr.ayahNum || 1);
    }

    const items = ensureSaved();
    if (!items.length) {
      listEl.innerHTML = `<div class="saved-empty">${esc(L('لا توجد آيات محفوظة بعد. احفظ آية من النموذج أعلاه، أو اضغط على أي آية في المصحف لفتح لوحة الحفظ وإضافة ملاحظتك.', 'No saved ayahs yet. Save one from the form above, or tap any ayah in the Mushaf to open the save sheet and add a note.'))}</div>`;
      return;
    }
    listEl.innerHTML = items.map((it) => {
      const su = surahById(it.surahId);
      const text = su && su.ayahs ? (su.ayahs[Number(it.ayahNum) - 1] || '') : '';
      return `<article class="saved-item" data-saved-id="${esc(it.id)}">
        <div class="saved-item-head">
          <span class="saved-item-ref">${esc(savedRef(it.surahId, it.ayahNum))}</span>
          <span class="saved-item-date">${esc(fmtDate(it.createdAt))}</span>
        </div>
        <p class="saved-ayah-text" dir="rtl" lang="ar" data-no-i18n>${esc(text)}</p>
        <div class="saved-note-row">
          <textarea class="saved-note-input" data-saved-note rows="2" placeholder="${esc(L('اكتب ملاحظتك أو تدبرك على الآية', 'Write your note or reflection on this ayah'))}">${esc(it.note || '')}</textarea>
        </div>
        <div class="saved-item-actions">
          <button type="button" class="btn btn-primary btn-sm" data-saved-goto><svg class="icon icon-sm"><use href="#ic-book"/></svg> ${esc(L('اقرأ في المصحف', 'Read in the Mushaf'))}</button>
          <button type="button" class="btn btn-rose btn-sm" data-saved-card><svg class="icon icon-sm"><use href="#ic-image"/></svg> ${esc(L('بطاقة مشاركة', 'Share card'))}</button>
          <button type="button" class="btn btn-danger-soft btn-sm" data-saved-delete><svg class="icon icon-sm"><use href="#ic-trash"/></svg> ${esc(L('حذف', 'Delete'))}</button>
        </div>
      </article>`;
    }).join('');
  }

  /* ============================ لوحة إجراءات الآية ============================ */
  let sheetCtx = null;
  function ensureSheet() {
    let sheet = $('ayah-sheet');
    if (sheet) return sheet;
    sheet = document.createElement('div');
    sheet.id = 'ayah-sheet';
    sheet.className = 'ayah-sheet hidden';
    sheet.innerHTML = `<div class="ayah-sheet-card" role="dialog" aria-modal="true" aria-label="${esc(L('إجراءات الآية', 'Ayah actions'))}">
      <span class="ayah-sheet-ref" id="ayah-sheet-ref" data-no-i18n></span>
      <p class="ayah-sheet-text" id="ayah-sheet-text" dir="rtl" lang="ar" data-no-i18n></p>
      <textarea id="ayah-sheet-note" rows="2" placeholder="${esc(L('أضف ملاحظتك على الآية (اختياري)', 'Add your note on this ayah (optional)'))}"></textarea>
      <div class="ayah-sheet-actions">
        <button type="button" class="btn btn-primary btn-sm" id="ayah-sheet-save"><svg class="icon icon-sm"><use href="#ic-bookmark"/></svg> ${esc(L('احفظ الآية', 'Save ayah'))}</button>
        <button type="button" class="btn btn-rose btn-sm" id="ayah-sheet-card"><svg class="icon icon-sm"><use href="#ic-image"/></svg> ${esc(L('بطاقة مشاركة', 'Share card'))}</button>
        <button type="button" class="btn btn-soft btn-sm" id="ayah-sheet-close">${esc(L('إغلاق', 'Close'))}</button>
      </div>
    </div>`;
    document.body.appendChild(sheet);
    const close = () => sheet.classList.add('hidden');
    sheet.addEventListener('click', (e) => {
      if (e.target === sheet) { close(); return; }
      if (e.target.closest('#ayah-sheet-close')) { close(); return; }
      if (e.target.closest('#ayah-sheet-save')) {
        if (!sheetCtx) return;
        const note = ($('ayah-sheet-note') || {}).value || '';
        saveAyah(sheetCtx.surahId, sheetCtx.ayahNum, '', note);
        close();
        return;
      }
      if (e.target.closest('#ayah-sheet-card')) {
        if (!sheetCtx) return;
        cardState.source = 'ayah';
        cardState.surahId = sheetCtx.surahId;
        cardState.ayahNum = sheetCtx.ayahNum;
        close();
        try { if (typeof switchTab === 'function') switchTab('cards'); } catch {}
        return;
      }
    });
    return sheet;
  }
  function openAyahSheet(surahId, ayahNum) {
    const su = surahById(surahId);
    if (!su || !su.ayahs) return;
    const ay = Math.max(1, Math.min(su.ayahs.length, Number(ayahNum) || 1));
    sheetCtx = { surahId: Number(su.id), ayahNum: ay };
    const sheet = ensureSheet();
    const refEl = $('ayah-sheet-ref');
    const textEl = $('ayah-sheet-text');
    const noteEl = $('ayah-sheet-note');
    if (refEl) refEl.textContent = savedRef(su.id, ay);
    if (textEl) textEl.textContent = su.ayahs[ay - 1] || '';
    const existing = findSaved(`${Number(su.id)}:${ay}`);
    if (noteEl) noteEl.value = existing ? (existing.note || '') : '';
    sheet.classList.remove('hidden');
    // ضمان أن نص الآية يبقى عربيًا حتى في الوضع الإنجليزي
    try { if (noteEl) noteEl.setAttribute('dir', isEn() ? 'ltr' : 'rtl'); } catch {}
  }

  /* ============================ بطاقات المشاركة ============================ */
  const CARD_W = 1080, CARD_H = 1350;
  const CARD_THEMES = {
    orchid: {
      bg1: '#2a1060', bg2: '#4c2499', bg3: '#7d3fc9',
      glow1: 'rgba(240,111,159,.4)', glow2: 'rgba(125,77,219,.45)',
      text: '#ffffff', ref: '#ffd9e7', sub: 'rgba(244,239,252,.82)', frame: 'rgba(247,172,200,.55)', frame2: 'rgba(247,172,200,.22)', accent: '#ffd9e7', chip: 'rgba(247,172,200,.16)'
    },
    night: {
      bg1: '#0e0819', bg2: '#1a0f33', bg3: '#2b1557',
      glow1: 'rgba(240,111,159,.24)', glow2: 'rgba(102,51,196,.32)',
      text: '#ffffff', ref: '#f0a6c4', sub: 'rgba(233,214,255,.8)', frame: 'rgba(240,166,196,.45)', frame2: 'rgba(240,166,196,.16)', accent: '#f0a6c4', chip: 'rgba(240,166,196,.12)'
    },
    rose: {
      bg1: '#961c4c', bg2: '#c22c64', bg3: '#e24a80',
      glow1: 'rgba(255,225,236,.35)', glow2: 'rgba(150,28,76,.5)',
      text: '#ffffff', ref: '#ffe1ec', sub: 'rgba(255,243,248,.88)', frame: 'rgba(255,225,236,.6)', frame2: 'rgba(255,225,236,.24)', accent: '#ffe1ec', chip: 'rgba(255,225,236,.18)'
    }
  };
  let cardState = { source: 'saved', theme: 'orchid', savedId: '', surahId: 1, ayahNum: 1, dhikrId: 'subhan' };
  let cardRenderedKey = '';
  let fontsPromise = null;

  function ensureFonts() {
    if (fontsPromise) return fontsPromise;
    if (!document.fonts || !document.fonts.load) { fontsPromise = Promise.resolve(); return fontsPromise; }
    fontsPromise = Promise.all([
      document.fonts.load('400 64px "Amiri Quran"').catch(() => {}),
      document.fonts.load('700 52px "Amiri"').catch(() => {}),
      document.fonts.load('700 40px "Cairo"').catch(() => {}),
      document.fonts.load('600 26px "Cairo"').catch(() => {})
    ]).catch(() => {});
    return fontsPromise;
  }

  function dhikrLabel(d) {
    if (isEn() && Noor.i18n && Noor.i18n.DHIKR_EN_LABELS && Noor.i18n.DHIKR_EN_LABELS[d.id]) return Noor.i18n.DHIKR_EN_LABELS[d.id];
    return d.ar.length > 46 ? d.ar.slice(0, 46) + '…' : d.ar;
  }

  function cardPayload() {
    if (cardState.source === 'saved') {
      const it = findSaved(cardState.savedId) || ensureSaved()[0];
      if (!it) return null;
      const su = surahById(it.surahId);
      const text = su && su.ayahs ? (su.ayahs[Number(it.ayahNum) - 1] || '') : '';
      if (!text) return null;
      return {
        key: `saved:${it.id}`,
        text,
        refAr: `سورة ${su ? su.name : ''} — الآية ${arDigits(it.ayahNum)}`,
        refEn: `Surah ${surahEn(su.id)} • Ayah ${it.ayahNum}`
      };
    }
    if (cardState.source === 'ayah') {
      const su = surahById(cardState.surahId) || surahList()[0];
      if (!su || !su.ayahs || !su.ayahs.length) return null;
      const ay = Math.max(1, Math.min(su.ayahs.length, Number(cardState.ayahNum) || 1));
      return {
        key: `ayah:${su.id}:${ay}`,
        text: su.ayahs[ay - 1] || '',
        refAr: `سورة ${su.name} — الآية ${arDigits(ay)}`,
        refEn: `Surah ${surahEn(su.id)} • Ayah ${ay}`
      };
    }
    const list = (Noor.i18n && Noor.i18n.DHIKR_LIST) || [];
    const d = list.find((x) => x.id === cardState.dhikrId) || list[0];
    if (!d) return null;
    const enLabel = (Noor.i18n && Noor.i18n.DHIKR_EN_LABELS && Noor.i18n.DHIKR_EN_LABELS[d.id]) || 'Dhikr';
    return { key: `dhikr:${d.id}`, text: d.ar, refAr: d.src, refEn: enLabel };
  }

  function renderCardPickers() {
    const box = $('card-pickers');
    if (!box) return;
    const saved = ensureSaved();
    if (cardState.source === 'saved') {
      if (saved.length && !saved.some((x) => x.id === cardState.savedId)) cardState.savedId = saved[0].id;
      box.innerHTML = `<div class="field-group"><label for="card-saved-select">${esc(L('الآية المحفوظة', 'Saved ayah'))}</label>
        <select id="card-saved-select" class="field-select" ${saved.length ? '' : 'disabled'}>
          ${saved.length ? saved.map((x) => `<option value="${esc(x.id)}">${esc(savedRef(x.surahId, x.ayahNum))}</option>`).join('') : `<option value="">${esc(L('لا توجد آيات محفوظة بعد', 'No saved ayahs yet'))}</option>`}
        </select></div>`;
      const sel = $('card-saved-select');
      if (sel && saved.length) sel.value = cardState.savedId;
      return;
    }
    if (cardState.source === 'ayah') {
      const su = surahById(cardState.surahId) || surahList()[0];
      if (su) cardState.surahId = Number(su.id);
      const maxA = Math.max(1, (su && su.ayahs && su.ayahs.length) || 1);
      cardState.ayahNum = Math.max(1, Math.min(maxA, Number(cardState.ayahNum) || 1));
      let suOpts = '';
      surahList().forEach((s) => { suOpts += `<option value="${s.id}">${esc(surahLabel(s.id))}</option>`; });
      let ayOpts = '';
      for (let i = 1; i <= maxA; i++) ayOpts += `<option value="${i}">${esc(L(`الآية ${dsp(i)}`, `Ayah ${latDigits(i)}`))}</option>`;
      box.innerHTML = `<div class="field-group"><label for="card-surah-select">${esc(L('السورة', 'Surah'))}</label><select id="card-surah-select" class="field-select">${suOpts}</select></div>
        <div class="field-group"><label for="card-ayah-select">${esc(L('الآية', 'Ayah'))}</label><select id="card-ayah-select" class="field-select">${ayOpts}</select></div>`;
      const suSel = $('card-surah-select');
      const aySel = $('card-ayah-select');
      if (suSel) suSel.value = String(cardState.surahId);
      if (aySel) aySel.value = String(cardState.ayahNum);
      return;
    }
    const list = (Noor.i18n && Noor.i18n.DHIKR_LIST) || [];
    if (list.length && !list.some((d) => d.id === cardState.dhikrId)) cardState.dhikrId = list[0].id;
    box.innerHTML = `<div class="field-group"><label for="card-dhikr-select">${esc(L('الذكر أو الدعاء', 'Dhikr or dua'))}</label>
      <select id="card-dhikr-select" class="field-select">${list.map((d) => `<option value="${esc(d.id)}">${esc(dhikrLabel(d))}</option>`).join('')}</select></div>`;
    const sel = $('card-dhikr-select');
    if (sel) sel.value = cardState.dhikrId;
  }

  function rr(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }
  function diamond(ctx, cx, cy, r) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r, cy); ctx.lineTo(cx, cy + r); ctx.lineTo(cx - r, cy); ctx.closePath();
  }
  function wrapLines(ctx, text, maxWidth) {
    const words = String(text || '').split(/\s+/).filter(Boolean);
    const lines = [];
    let cur = '';
    words.forEach((w) => {
      const test = cur ? cur + ' ' + w : w;
      if (!cur || ctx.measureText(test).width <= maxWidth) cur = test;
      else { lines.push(cur); cur = w; }
    });
    if (cur) lines.push(cur);
    return lines;
  }

  function drawCard(payload, themeKey) {
    const canvas = $('card-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const th = CARD_THEMES[themeKey] || CARD_THEMES.orchid;
    ctx.save();
    ctx.clearRect(0, 0, CARD_W, CARD_H);
    // الخلفية المتدرجة
    const g = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
    g.addColorStop(0, th.bg1); g.addColorStop(0.55, th.bg2); g.addColorStop(1, th.bg3);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CARD_W, CARD_H);
    // توهجات ناعمة
    const rg1 = ctx.createRadialGradient(CARD_W * 0.18, CARD_H * 0.1, 20, CARD_W * 0.18, CARD_H * 0.1, 560);
    rg1.addColorStop(0, th.glow1); rg1.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg1; ctx.fillRect(0, 0, CARD_W, CARD_H);
    const rg2 = ctx.createRadialGradient(CARD_W * 0.86, CARD_H * 0.9, 20, CARD_W * 0.86, CARD_H * 0.9, 620);
    rg2.addColorStop(0, th.glow2); rg2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg2; ctx.fillRect(0, 0, CARD_W, CARD_H);
    // زخارف دوائر خفيفة
    ctx.save();
    ctx.globalAlpha = 0.1;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    [180, 300, 430].forEach((r) => { ctx.beginPath(); ctx.arc(CARD_W - 40, 90, r, 0, Math.PI * 2); ctx.stroke(); });
    [150, 260].forEach((r) => { ctx.beginPath(); ctx.arc(40, CARD_H - 60, r, 0, Math.PI * 2); ctx.stroke(); });
    ctx.restore();
    // الإطار المزدوج
    ctx.strokeStyle = th.frame; ctx.lineWidth = 4;
    rr(ctx, 42, 42, CARD_W - 84, CARD_H - 84, 48); ctx.stroke();
    ctx.strokeStyle = th.frame2; ctx.lineWidth = 2;
    rr(ctx, 60, 60, CARD_W - 120, CARD_H - 120, 36); ctx.stroke();
    // أركان زخرفية
    ctx.fillStyle = th.frame;
    [[76, 76], [CARD_W - 76, 76], [76, CARD_H - 76], [CARD_W - 76, CARD_H - 76]].forEach(([x, y]) => { diamond(ctx, x, y, 9); ctx.fill(); });
    // الترويسة
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.direction = 'rtl';
    ctx.fillStyle = th.accent;
    ctx.font = '700 54px "Amiri", "Amiri Quran", serif';
    ctx.fillText('نُورُ التِّلَاوَة', CARD_W / 2, 176);
    ctx.direction = 'ltr';
    ctx.fillStyle = th.sub;
    ctx.font = '600 24px "Cairo", sans-serif';
    ctx.fillText('N O O R   T I L A W A', CARD_W / 2, 220);
    // فاصل زخرفي
    ctx.strokeStyle = th.frame2; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(CARD_W / 2 - 150, 252); ctx.lineTo(CARD_W / 2 - 22, 252); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(CARD_W / 2 + 22, 252); ctx.lineTo(CARD_W / 2 + 150, 252); ctx.stroke();
    ctx.fillStyle = th.frame; diamond(ctx, CARD_W / 2, 252, 9); ctx.fill();

    if (!payload) {
      ctx.direction = 'rtl';
      ctx.fillStyle = th.text;
      ctx.font = '700 46px "Cairo", sans-serif';
      const msg = isEn() ? 'No saved ayahs yet — save an ayah first' : 'لا توجد آيات محفوظة بعد — احفظ آية أولًا';
      const lines = wrapLines(ctx, msg, CARD_W - 260);
      let y = 620;
      lines.forEach((ln) => { ctx.fillText(ln, CARD_W / 2, y); y += 74; });
      ctx.restore();
      return;
    }

    // النص الرئيسي: نبحث عن أكبر حجم يناسب
    const maxW = CARD_W - 220;
    const maxBlockH = 650;
    let fontSize = 78, lines = [], lineH = 1;
    for (; fontSize >= 34; fontSize -= 2) {
      ctx.font = `400 ${fontSize}px "Amiri Quran", "Amiri", serif`;
      lines = wrapLines(ctx, payload.text, maxW);
      lineH = fontSize * 2.05;
      const fitsWidth = lines.every((ln) => ctx.measureText(ln).width <= maxW);
      const fitsH = lines.length * lineH <= maxBlockH;
      const okayCount = lines.length <= 9;
      if (fitsWidth && fitsH && okayCount) break;
    }
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.fillStyle = th.text;
    ctx.font = `400 ${fontSize}px "Amiri Quran", "Amiri", serif`;
    const blockH = lines.length * lineH;
    const centerY = 590;
    let startY = centerY - blockH / 2 + lineH / 2 + fontSize * 0.32;
    lines.forEach((ln, i) => { ctx.fillText(ln, CARD_W / 2, startY + i * lineH); });

    // المرجع
    const afterText = centerY + blockH / 2 + 70;
    ctx.direction = 'rtl';
    ctx.fillStyle = th.ref;
    ctx.font = '700 40px "Cairo", "Amiri", sans-serif';
    ctx.fillText(isEn() ? payload.refEn : payload.refAr, CARD_W / 2, Math.min(afterText, CARD_H - 330));
    ctx.direction = 'ltr';
    ctx.fillStyle = th.sub;
    ctx.font = '600 26px "Cairo", sans-serif';
    ctx.fillText(isEn() ? payload.refAr : payload.refEn, CARD_W / 2, Math.min(afterText + 46, CARD_H - 280));

    // التذييل
    ctx.strokeStyle = th.frame2; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(CARD_W / 2 - 170, CARD_H - 190); ctx.lineTo(CARD_W / 2 + 170, CARD_H - 190); ctx.stroke();
    ctx.direction = 'rtl';
    ctx.fillStyle = th.accent;
    ctx.font = '700 34px "Amiri", serif';
    ctx.fillText('صَدَقَةٌ جَارِيَة', CARD_W / 2, CARD_H - 136);
    ctx.direction = 'ltr';
    ctx.fillStyle = th.sub;
    ctx.font = '600 22px "Cairo", sans-serif';
    ctx.fillText('Developed by Eng. Abdulrahman Yasser Al-Khouly', CARD_W / 2, CARD_H - 92);
    ctx.restore();
  }

  function cardKey() {
    return [cardState.source, cardState.theme, cardState.savedId, cardState.surahId, cardState.ayahNum, cardState.dhikrId, isEn() ? 'en' : 'ar'].join('|');
  }

  function renderCard(force) {
    const canvas = $('card-canvas');
    if (!canvas) return;
    const payload = cardPayload();
    const key = cardKey() + '|' + (payload ? payload.key : 'none');
    const dlBtn = $('card-download-btn');
    const shBtn = $('card-share-btn');
    const hint = $('card-hint');
    if (dlBtn) dlBtn.disabled = !payload;
    if (shBtn) shBtn.disabled = !payload;
    if (hint && !payload) hint.textContent = L('لا توجد آيات محفوظة بعد. احفظ آية من «محفوظاتي» أو اختر «آية من المصحف» لتظهر البطاقة.', 'No saved ayahs yet. Save an ayah from "Saved" or choose "Ayah from the Mushaf" to show the card.');
    else if (hint) hint.textContent = L('تُنشأ الصورة داخل جهازك بدون إنترنت، ويمكنك تنزيلها أو مشاركتها عبر تطبيقات جهازك.', 'The image is created on your device offline; you can download it or share it via your device apps.');
    if (!force && key === cardRenderedKey) return;
    cardRenderedKey = key;
    ensureFonts().then(() => {
      if (cardKey() + '|' + ((cardPayload() || {}).key || 'none') !== key) return;
      drawCard(payload, cardState.theme);
    });
  }

  function renderCards() {
    const src = $('card-source');
    const th = $('card-theme');
    if (src && src.value !== cardState.source) src.value = cardState.source;
    if (th && th.value !== cardState.theme) th.value = cardState.theme;
    renderCardPickers();
    renderCard(true);
  }

  function cardBlob() {
    return new Promise((resolve) => {
      const canvas = $('card-canvas');
      if (!canvas) { resolve(null); return; }
      try { canvas.toBlob((b) => resolve(b), 'image/png'); } catch { resolve(null); }
    });
  }
  function downloadBlob(blob, name) {
    try {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = name || 'noor-card.png';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => { try { URL.revokeObjectURL(url); } catch {} }, 5000);
      return true;
    } catch { return false; }
  }
  async function downloadCard() {
    if (!cardPayload()) { toast(L('لا توجد بطاقة لتنزيلها', 'No card to download')); return; }
    // نضمن رسم البطاقة بعد تحميل الخطوط
    await ensureFonts().catch(() => {});
    drawCard(cardPayload(), cardState.theme);
    const blob = await cardBlob();
    if (!blob) { toast(L('تعذر إنشاء الصورة', 'Could not create the image')); return; }
    downloadBlob(blob, `noor-tilawa-card-${Date.now()}.png`);
    toast(L('تم تجهيز الصورة — احفظها من التنزيلات وشاركها', 'Image ready — save it from downloads and share it'));
  }
  async function shareCard() {
    const payload = cardPayload();
    if (!payload) { toast(L('لا توجد بطاقة لمشاركتها', 'No card to share')); return; }
    await ensureFonts().catch(() => {});
    drawCard(payload, cardState.theme);
    const blob = await cardBlob();
    const refText = isEn() ? payload.refEn : payload.refAr;
    const text = `${payload.text}\n${refText}\n— ${L('نور التلاوة', 'Noor Tilawa')}`;
    try {
      if (blob && navigator.canShare && navigator.share) {
        const file = new File([blob], 'noor-tilawa-card.png', { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: L('نور التلاوة', 'Noor Tilawa'), text });
          return;
        }
      }
      if (navigator.share) {
        await navigator.share({ title: L('نور التلاوة', 'Noor Tilawa'), text });
        return;
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
    // بديل: تنزيل الصورة
    if (blob) {
      downloadBlob(blob, `noor-tilawa-card-${Date.now()}.png`);
      toast(L('المشاركة غير متاحة على هذا الجهاز — تم تنزيل الصورة لتشاركها من معرض الصور', 'Sharing is not available on this device — the image was downloaded so you can share it from your gallery'), 3600);
    } else {
      toast(L('تعذر إنشاء الصورة', 'Could not create the image'));
    }
  }

  /* ============================ استماع بدون إنترنت ============================ */
  const RECITERS = [
    { id: 'afs', ar: 'مشاري راشد العفاسي', en: 'Mishary Rashid Alafasy', base: 'https://server8.mp3quran.net/afs/' },
    { id: 'basit', ar: 'عبد الباسط عبد الصمد', en: 'Abdul Basit Abdul Samad', base: 'https://server7.mp3quran.net/basit/' },
    { id: 'maher', ar: 'ماهر المعيقلي', en: 'Maher Al-Muaiqly', base: 'https://server12.mp3quran.net/maher/' },
    { id: 'yasser', ar: 'ياسر الدوسري', en: 'Yasser Al-Dosari', base: 'https://server11.mp3quran.net/yasser/' }
  ];
  const DL_DB = 'noor_offline_audio_v1';
  const DL_STORE = 'files';
  const DL_META_STORE = 'meta';
  const DL_MAX_BYTES = 60 * 1024 * 1024; // حد أقصى لحجم التلاوة الواحدة (60 م.ب)
  let dlDbPromise = null;
  let dlBusy = false;
  let dlAbort = null;
  let offlinePlayingKey = null;
  let offlineUrl = null;

  function dlDb() {
    if (dlDbPromise) return dlDbPromise;
    dlDbPromise = new Promise((resolve, reject) => {
      if (!global.indexedDB) { reject(new Error('IndexedDB unavailable')); return; }
      let req;
      try { req = indexedDB.open(DL_DB, 2); } catch (e) { reject(e); return; }
      req.onupgradeneeded = () => {
        try {
          const db = req.result;
          const upTx = req.transaction;
          if (!db.objectStoreNames.contains(DL_STORE)) db.createObjectStore(DL_STORE, { keyPath: 'key' });
          if (!db.objectStoreNames.contains(DL_META_STORE)) db.createObjectStore(DL_META_STORE, { keyPath: 'key' });
          // ترقية من الإصدار 1: بناء فهرس بيانات وصفية خفيف بدون Blobs لتفادي تحميل كل الملفات في الذاكرة.
          if (upTx && req.oldVersion < 2 && db.objectStoreNames.contains(DL_STORE)) {
            const metaStore = upTx.objectStore(DL_META_STORE);
            const curReq = upTx.objectStore(DL_STORE).openCursor();
            curReq.onsuccess = () => {
              const cur = curReq.result;
              if (!cur) return;
              const r = cur.value || {};
              if (r.key) metaStore.put(dlMetaOf(r));
              cur.continue();
            };
          }
        } catch {}
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
    }).catch((err) => { dlDbPromise = null; throw err; });
    return dlDbPromise;
  }
  function dlMetaOf(rec) {
    return {
      key: rec.key,
      reciterId: rec.reciterId,
      surahId: rec.surahId,
      surahNameAr: rec.surahNameAr,
      surahNameEn: rec.surahNameEn,
      size: Number(rec.size) || 0,
      savedAt: Number(rec.savedAt) || 0
    };
  }
  // قائمة التحميلات: بيانات وصفية فقط (بدون Blobs) حتى لا تُستهلك الذاكرة.
  async function dlAll() {
    const db = await dlDb();
    return new Promise((resolve, reject) => {
      try {
        const tx = db.transaction(DL_META_STORE, 'readonly');
        const req = tx.objectStore(DL_META_STORE).getAll();
        req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
        req.onerror = () => reject(req.error || new Error('IndexedDB read failed'));
      } catch (e) { reject(e); }
    });
  }
  async function dlHas(key) {
    const db = await dlDb();
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(DL_META_STORE, 'readonly');
        const req = tx.objectStore(DL_META_STORE).get(key);
        req.onsuccess = () => resolve(Boolean(req.result));
        req.onerror = () => resolve(false);
      } catch { resolve(false); }
    });
  }
  async function dlGet(key) {
    const db = await dlDb();
    return new Promise((resolve, reject) => {
      try {
        const tx = db.transaction(DL_STORE, 'readonly');
        const req = tx.objectStore(DL_STORE).get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error || new Error('IndexedDB read failed'));
      } catch (e) { reject(e); }
    });
  }
  async function dlPut(rec) {
    const db = await dlDb();
    return new Promise((resolve, reject) => {
      try {
        const tx = db.transaction([DL_STORE, DL_META_STORE], 'readwrite');
        tx.objectStore(DL_STORE).put(rec);
        tx.objectStore(DL_META_STORE).put(dlMetaOf(rec));
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error || new Error('IndexedDB write failed'));
        tx.onabort = () => reject(tx.error || new Error('IndexedDB write aborted'));
      } catch (e) { reject(e); }
    });
  }
  async function dlDelete(key) {
    const db = await dlDb();
    return new Promise((resolve, reject) => {
      try {
        const tx = db.transaction([DL_STORE, DL_META_STORE], 'readwrite');
        tx.objectStore(DL_STORE).delete(key);
        tx.objectStore(DL_META_STORE).delete(key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error || new Error('IndexedDB delete failed'));
      } catch (e) { reject(e); }
    });
  }
  async function clearAllDownloads() {
    try { if (dlAbort) { try { dlAbort.abort(); } catch {} dlAbort = null; } } catch {}
    stopOfflineAudio();
    const db = await dlDb();
    return new Promise((resolve, reject) => {
      try {
        const tx = db.transaction([DL_STORE, DL_META_STORE], 'readwrite');
        tx.objectStore(DL_STORE).clear();
        tx.objectStore(DL_META_STORE).clear();
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error || new Error('IndexedDB clear failed'));
        tx.onabort = () => reject(tx.error || new Error('IndexedDB clear aborted'));
      } catch (e) { reject(e); }
    });
  }
  async function downloadsBytes() {
    try {
      const all = await dlAll();
      return all.reduce((sum, r) => sum + (Number(r.size) || 0), 0);
    } catch { return 0; }
  }
  function cancelDownload() {
    if (!dlAbort) return false;
    try { dlAbort.abort(); } catch {}
    return true;
  }
  function reciterLabel(r) { return isEn() ? r.en : r.ar; }
  function reciterById(id) { return RECITERS.find((r) => r.id === id) || null; }

  function fillDownloadPickers() {
    const rSel = $('dl-reciter');
    const sSel = $('dl-surah');
    if (rSel && !rSel.options.length) {
      rSel.innerHTML = RECITERS.map((r) => `<option value="${r.id}">${esc(reciterLabel(r))}</option>`).join('');
    } else if (rSel) {
      const cur = rSel.value || RECITERS[0].id;
      rSel.innerHTML = RECITERS.map((r) => `<option value="${r.id}">${esc(reciterLabel(r))}</option>`).join('');
      rSel.value = cur;
    }
    if (sSel && !sSel.options.length) {
      sSel.innerHTML = surahList().map((s) => `<option value="${s.id}">${esc(surahLabel(s.id))}${s.versesCount ? ` (${esc(L(`${dsp(s.versesCount)} آية`, `${latDigits(s.versesCount)} ayahs`))})` : ''}</option>`).join('');
    } else if (sSel) {
      const cur = sSel.value || '1';
      sSel.innerHTML = surahList().map((s) => `<option value="${s.id}">${esc(surahLabel(s.id))}</option>`).join('');
      sSel.value = cur;
    }
  }

  function setDlProgress(pct, text) {
    const wrap = $('dl-progress');
    const fill = $('dl-progress-fill');
    const txt = $('dl-progress-text');
    if (wrap) wrap.classList.remove('hidden');
    if (fill) fill.style.width = `${Math.max(0, Math.min(100, Math.round(pct)))}%`;
    if (txt) txt.textContent = text != null ? text : `${Math.round(pct)}%`;
  }
  function hideDlProgress() { const w = $('dl-progress'); if (w) w.classList.add('hidden'); }

  async function startDownload() {
    if (dlBusy) return;
    const rSel = $('dl-reciter');
    const sSel = $('dl-surah');
    const reciter = reciterById(rSel && rSel.value) || RECITERS[0];
    const surahId = Math.max(1, Math.min(114, Number(sSel && sSel.value) || 1));
    const key = `${reciter.id}:${surahId}`;
    const su = surahById(surahId);
    const sName = isEn() ? surahEn(surahId) : (su ? su.name : `#${surahId}`);
    const btn = $('dl-start-btn');
    const cancelBtn = $('dl-cancel-btn');
    try {
      const exists = await dlHas(key);
      if (exists) { toast(L('هذه السورة محمّلة بالفعل لهذا القارئ', 'This surah is already downloaded for this reciter')); return; }
    } catch {}
    if (global.navigator && navigator.onLine === false) {
      toast(L('لا يوجد اتصال بالإنترنت. تحتاج اتصالًا لتحميل التلاوة، وباقي التطبيق يعمل بدون إنترنت.', 'No internet connection. You need a connection to download the recitation; the rest of the app works offline.'), 3600);
      return;
    }
    const url = `${reciter.base}${String(surahId).padStart(3, '0')}.mp3`;
    dlBusy = true;
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    dlAbort = controller;
    if (btn) btn.disabled = true;
    if (cancelBtn) cancelBtn.classList.remove('hidden');
    setDlProgress(0, '0%');
    try {
      let res;
      try { res = await fetch(url, { mode: 'cors', signal: controller ? controller.signal : undefined }); }
      catch (e) { if (e && e.name === 'AbortError') throw e; throw new Error(global.navigator && navigator.onLine === false ? 'offline' : 'network'); }
      if (!res.ok) throw new Error('http');
      const total = Number(res.headers.get('content-length')) || 0;
      if (total > DL_MAX_BYTES) { try { if (controller) controller.abort(); } catch {} throw new Error('toolarge'); }
      let blob;
      if (res.body && res.body.getReader) {
        const reader = res.body.getReader();
        const chunks = [];
        let received = 0;
        /* eslint-disable no-await-in-loop */
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            received += value.length || value.byteLength || 0;
            if (received > DL_MAX_BYTES) {
              try { await reader.cancel(); } catch {}
              try { if (controller) controller.abort(); } catch {}
              throw new Error('toolarge');
            }
            chunks.push(value);
            const pct = total ? Math.min(99, (received / total) * 100) : 0;
            setDlProgress(total ? pct : 50, total ? null : `${fmtBytes(received)} / ${fmtBytes(DL_MAX_BYTES)}`);
          }
        }
        blob = new Blob(chunks, { type: 'audio/mpeg' });
        chunks.length = 0;
      } else {
        blob = await res.blob();
      }
      if (controller && controller.signal.aborted) throw new Error('canceled');
      if (!blob || !blob.size) throw new Error('empty');
      if (blob.size > DL_MAX_BYTES) throw new Error('toolarge');
      setDlProgress(100, '100%');
      await dlPut({
        key, reciterId: reciter.id, surahId,
        surahNameAr: su ? su.name : '', surahNameEn: surahEn(surahId),
        blob, size: blob.size, savedAt: Date.now()
      });
      toast(L(`تم تحميل سورة ${sName} بصوت ${reciter.ar} — يمكنك الاستماع إليها بدون إنترنت`, `Surah ${sName} by ${reciter.en} downloaded — you can listen offline`), 3400);
    } catch (err) {
      const code = (err && err.name === 'AbortError') ? 'canceled' : (err && err.message);
      if (code === 'toolarge') toast(L(`حجم الملف أكبر من الحد المسموح (${fmtBytes(DL_MAX_BYTES)}) — اختر سورة أقصر`, `The file exceeds the allowed size (${fmtBytes(DL_MAX_BYTES)}) — pick a shorter surah`), 3600);
      else if (code === 'canceled') toast(L('تم إلغاء التحميل', 'Download canceled'));
      else if (code === 'offline') toast(L('انقطع الاتصال بالإنترنت — تعذر إكمال التحميل', 'Connection lost — download could not be completed'), 3400);
      else if (code === 'http') toast(L('تعذر العثور على ملف التلاوة على الخادم، جرّب قارئًا أو سورة أخرى', 'The recitation file was not found on the server; try another reciter or surah'), 3600);
      else if (code === 'network') toast(L('تعذر الاتصال بخادم التحميل — تأكد من الاتصال بالإنترنت', 'Could not reach the download server — check your internet connection'), 3600);
      else toast(L('تعذر حفظ التلاوة على الجهاز', 'Could not save the recitation on this device'), 3400);
    } finally {
      dlBusy = false;
      dlAbort = null;
      if (btn) btn.disabled = false;
      if (cancelBtn) cancelBtn.classList.add('hidden');
      setTimeout(hideDlProgress, 700);
      renderDownloads();
    }
  }

  function pauseOtherAudio(except) {
    try {
      document.querySelectorAll('audio').forEach((a) => {
        if (a === except) return;
        try { if (!a.paused) a.pause(); } catch {}
      });
    } catch {}
  }
  function stopOfflineAudio() {
    const audio = $('offline-audio');
    offlinePlayingKey = null;
    if (audio) { try { audio.pause(); audio.removeAttribute('src'); audio.load(); } catch {} }
    if (offlineUrl) { try { URL.revokeObjectURL(offlineUrl); } catch {} offlineUrl = null; }
    try { if (typeof state !== 'undefined' && state && state.activeTab === 'downloads') renderDownloads(); } catch {}
  }
  async function toggleOfflinePlay(key) {
    const audio = $('offline-audio');
    if (!audio) return;
    if (offlinePlayingKey === key && !audio.paused) { stopOfflineAudio(); return; }
    let rec = null;
    try { rec = await dlGet(key); } catch {}
    if (!rec || !rec.blob) { toast(L('الملف غير موجود على الجهاز', 'File not found on this device')); return; }
    try { if (window.NoorRadio && NoorRadio.pause) NoorRadio.pause(); } catch {}
    pauseOtherAudio(audio);
    if (offlineUrl) { try { URL.revokeObjectURL(offlineUrl); } catch {} }
    offlineUrl = URL.createObjectURL(rec.blob);
    offlinePlayingKey = key;
    // اسم التلاوة والقارئ لإشعار الميديا في شريط الإشعارات
    try {
      const meta = dlItemName(rec);
      audio.dataset.mediaTitle = meta.title;
      audio.dataset.mediaSubtitle = meta.sub;
    } catch (_) {}
    audio.src = offlineUrl;
    try { audio.volume = 1; await audio.play(); }
    catch (err) {
      toast(L('تعذر تشغيل التلاوة', 'Could not play the recitation'));
      offlinePlayingKey = null;
      try { audio.removeAttribute('src'); audio.load(); } catch {}
      if (offlineUrl) { try { URL.revokeObjectURL(offlineUrl); } catch {} offlineUrl = null; }
    }
    try { if (typeof state !== 'undefined' && state && state.activeTab === 'downloads') renderDownloads(); } catch {}
  }

  function dlItemName(rec) {
    const su = surahById(rec.surahId);
    const name = isEn() ? (rec.surahNameEn || surahEn(rec.surahId)) : (rec.surahNameAr || (su ? su.name : `#${rec.surahId}`));
    const r = reciterById(rec.reciterId);
    const rName = r ? reciterLabel(r) : '';
    return { title: L(`سورة ${name}`, `Surah ${name}`), sub: L(`${rName} • ${fmtBytes(rec.size)}`, `${rName} • ${fmtBytes(rec.size)}`) };
  }

  async function renderDownloads() {
    fillDownloadPickers();
    const listEl = $('dl-list');
    const pill = $('dl-storage-pill');
    if (!listEl) return;
    let all = [];
    try { all = await dlAll(); }
    catch (err) {
      listEl.innerHTML = `<div class="saved-empty">${esc(L('تعذر الوصول إلى مساحة التخزين على هذا الجهاز، لذا لا يمكن التحميل للاستماع بدون إنترنت.', 'Storage is unavailable on this device, so downloads for offline listening are not possible.'))}</div>`;
      if (pill) pill.textContent = L('التخزين غير متاح', 'Storage unavailable');
      return;
    }
    all.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
    const total = all.reduce((s, r) => s + (Number(r.size) || 0), 0);
    if (pill) pill.textContent = all.length ? L(`${dsp(all.length)} سورة • ${fmtBytes(total)}`, `${latDigits(all.length)} surahs • ${fmtBytes(total)}`) : L('لا توجد تحميلات', 'No downloads');
    if (!all.length) {
      listEl.innerHTML = `<div class="saved-empty">${esc(L('لم تحمّل أي سورة بعد. اختر قارئًا وسورة ثم اضغط «تحميل»، وستظهر هنا للاستماع بدون إنترنت.', 'You have not downloaded any surahs yet. Pick a reciter and a surah, then press "Download" — it will appear here for offline listening.'))}</div>`;
      return;
    }
    listEl.innerHTML = all.map((rec) => {
      const n = dlItemName(rec);
      const playing = offlinePlayingKey === rec.key;
      return `<div class="dl-item${playing ? ' is-playing' : ''}" data-dl-key="${esc(rec.key)}">
        <span class="dl-item-icon"><svg class="icon"><use href="${playing ? '#ic-stop' : '#ic-play'}"/></svg></span>
        <div class="dl-item-info"><strong>${esc(n.title)}</strong><small>${esc(n.sub)}</small></div>
        <div class="dl-item-actions">
          <button type="button" class="btn ${playing ? 'btn-soft' : 'btn-primary'} btn-sm" data-dl-play>${playing ? esc(L('إيقاف', 'Stop')) : esc(L('تشغيل', 'Play'))}</button>
          <button type="button" class="btn btn-danger-soft btn-sm" data-dl-delete>${esc(L('حذف', 'Delete'))}</button>
        </div>
      </div>`;
    }).join('');
  }

  /* ============================ الخطافات العامة ============================ */
  let lastTab = '';
  function onTab(tab) {
    lastTab = tab || '';
    try { if (window.NoorRadio && NoorRadio.onTab) NoorRadio.onTab(lastTab); } catch {}
    try { if (window.NoorQibla && NoorQibla.onTab) NoorQibla.onTab(lastTab); } catch {}
    if (lastTab === 'khatma') renderKhatma();
    else if (lastTab === 'saved') renderSaved();
    else if (lastTab === 'stats') renderStats();
    else if (lastTab === 'downloads') renderDownloads();
    else if (lastTab === 'cards') renderCards();
  }

  function onPageShown(pageNum) {
    recordPageRead(pageNum);
    try {
      const tab = (typeof state !== 'undefined' && state && state.activeTab) || '';
      if (tab === 'stats') renderStats();
      if (tab === 'khatma') renderKhatma();
    } catch {}
  }

  function render() {
    const tab = (typeof state !== 'undefined' && state && state.activeTab) || '';
    if (tab === 'khatma') renderKhatma();
    else if (tab === 'saved') renderSaved();
    else if (tab === 'stats') renderStats();
    else if (tab === 'downloads') renderDownloads();
    else if (tab === 'cards') renderCards();
  }

  function onLanguageChange() {
    // إعادة بناء القوائم الديناميكية باللغة الجديدة
    const suSel = $('saved-add-surah');
    if (suSel) {
      const cur = suSel.value || '1';
      fillSurahSelect(suSel, cur);
      const aySel = $('saved-add-ayah');
      if (aySel) fillAyahSelect(aySel, cur, aySel.value || 1);
    }
    fillDownloadPickers();
    cardRenderedKey = '';
    const tab = (typeof state !== 'undefined' && state && state.activeTab) || '';
    if (tab === 'khatma') renderKhatma();
    else if (tab === 'saved') renderSaved();
    else if (tab === 'stats') renderStats();
    else if (tab === 'downloads') renderDownloads();
    else if (tab === 'cards') renderCards();
  }

  /* ============================ التهيئة ============================ */
  function bind() {
    // خطة الختمة
    const kOpts = $('khatma-days-options');
    if (kOpts) {
      kOpts.addEventListener('click', (e) => {
        const b = e.target.closest('[data-khatma-days]');
        if (!b) return;
        kOpts.querySelectorAll('.khatma-opt').forEach((x) => x.classList.toggle('is-active', x === b));
        const c = $('khatma-custom-days'); if (c) c.value = '';
        startKhatma(Number(b.dataset.khatmaDays));
      });
    }
    const kStart = $('khatma-start-btn');
    if (kStart) {
      kStart.addEventListener('click', () => {
        const c = $('khatma-custom-days');
        const v = Number(c && c.value);
        if (!v) { toast(L('اختر مدة جاهزة أو أدخل عدد الأيام (٧ إلى ٣٦٥)', 'Pick a preset duration or enter the number of days (7 to 365)')); return; }
        kOpts && kOpts.querySelectorAll('.khatma-opt').forEach((x) => x.classList.remove('is-active'));
        startKhatma(v);
      });
    }
    const kActive = $('khatma-active');
    if (kActive) {
      kActive.addEventListener('click', (e) => {
        if (e.target.closest('[data-khatma-goto-quran]')) {
          try {
            if (typeof switchTab === 'function') switchTab('quran');
            const lr = (getState() && getState().quran && getState().quran.lastRead) || {};
            if (typeof openQuranReader === 'function') openQuranReader(lr.surahId ? { surahId: lr.surahId, ayahNum: lr.ayahNum || 1 } : null);
          } catch {}
          return;
        }
        if (e.target.closest('[data-khatma-cancel]')) cancelKhatma();
      });
    }

    // محفوظاتي
    const sSurah = $('saved-add-surah');
    const sAyah = $('saved-add-ayah');
    if (sSurah) {
      sSurah.addEventListener('change', () => fillAyahSelect(sAyah, sSurah.value, 1));
    }
    const addBtn = $('saved-add-btn');
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        if (!sSurah || !sAyah) return;
        const noteEl = $('saved-add-note');
        const res = saveAyah(Number(sSurah.value), Number(sAyah.value), '', noteEl ? noteEl.value : '');
        if ((res === 'added' || res === 'updated') && noteEl) noteEl.value = '';
      });
    }
    const sList = $('saved-list');
    if (sList) {
      sList.addEventListener('click', (e) => {
        const card = e.target.closest('.saved-item');
        if (!card) return;
        const id = card.dataset.savedId;
        const it = findSaved(id);
        if (!it) return;
        if (e.target.closest('[data-saved-delete]')) { deleteSaved(id); return; }
        if (e.target.closest('[data-saved-goto]')) {
          try { if (typeof openQuranReader === 'function') openQuranReader({ surahId: it.surahId, ayahNum: it.ayahNum, focusAyah: true }); } catch {}
          return;
        }
        if (e.target.closest('[data-saved-card]')) {
          cardState.source = 'saved';
          cardState.savedId = id;
          try { if (typeof switchTab === 'function') switchTab('cards'); } catch {}
        }
      });
      sList.addEventListener('change', (e) => {
        const ta = e.target.closest('[data-saved-note]');
        if (!ta) return;
        const card = e.target.closest('.saved-item');
        if (!card) return;
        updateSavedNote(card.dataset.savedId, ta.value);
      });
    }

    // لوحة إجراءات الآية عند الضغط على آية في المصحف
    const mushafText = $('mushaf-text');
    if (mushafText) {
      mushafText.addEventListener('click', (e) => {
        const a = e.target.closest && e.target.closest('.ayah-text');
        if (!a) return;
        try {
          const sel = window.getSelection && window.getSelection();
          if (sel && String(sel).trim()) return;
        } catch {}
        const sid = Number(a.dataset.surahId);
        const ay = Number(a.dataset.ayahNum);
        if (typeof window.openTafsirForAyah === 'function') window.openTafsirForAyah(sid, ay);
        else openAyahSheet(sid, ay);
      });
    }

    // بطاقات المشاركة
    const cSrc = $('card-source');
    const cTheme = $('card-theme');
    if (cSrc) {
      cSrc.addEventListener('change', () => {
        cardState.source = cSrc.value;
        renderCardPickers();
        renderCard(true);
      });
    }
    if (cTheme) {
      cTheme.addEventListener('change', () => {
        cardState.theme = cTheme.value;
        renderCard(true);
      });
    }
    const cPick = $('card-pickers');
    if (cPick) {
      cPick.addEventListener('change', (e) => {
        const t = e.target;
        if (!t || !t.id) return;
        if (t.id === 'card-saved-select') cardState.savedId = t.value;
        else if (t.id === 'card-surah-select') { cardState.surahId = Number(t.value) || 1; cardState.ayahNum = 1; renderCardPickers(); }
        else if (t.id === 'card-ayah-select') cardState.ayahNum = Number(t.value) || 1;
        else if (t.id === 'card-dhikr-select') cardState.dhikrId = t.value;
        renderCard(true);
      });
    }
    const cDl = $('card-download-btn');
    if (cDl) cDl.addEventListener('click', downloadCard);
    const cSh = $('card-share-btn');
    if (cSh) cSh.addEventListener('click', shareCard);

    // استماع بدون إنترنت
    const dlBtn = $('dl-start-btn');
    if (dlBtn) dlBtn.addEventListener('click', startDownload);
    const dlCancel = $('dl-cancel-btn');
    if (dlCancel) dlCancel.addEventListener('click', () => { if (!cancelDownload()) toast(L('لا يوجد تحميل جارٍ', 'No download in progress')); });
    const dlList = $('dl-list');
    if (dlList) {
      dlList.addEventListener('click', (e) => {
        const item = e.target.closest('.dl-item');
        if (!item) return;
        const key = item.dataset.dlKey;
        if (e.target.closest('[data-dl-play]')) { toggleOfflinePlay(key); return; }
        if (e.target.closest('[data-dl-delete]')) {
          if (offlinePlayingKey === key) stopOfflineAudio();
          dlDelete(key).then(() => { toast(L('تم حذف التلاوة من الجهاز', 'Recitation removed from this device')); renderDownloads(); })
            .catch(() => toast(L('تعذر حذف الملف', 'Could not delete the file')));
        }
      });
    }
    const offAudio = $('offline-audio');
    if (offAudio) {
      offAudio.addEventListener('ended', () => stopOfflineAudio());
      offAudio.addEventListener('error', () => { if (offlinePlayingKey) { toast(L('تعذر تشغيل التلاوة', 'Could not play the recitation')); stopOfflineAudio(); } });
    }
  }

  function init() {
    try {
      ensureStats(); ensureKhatma(); ensureSaved();
      bind();
      render();
    } catch (err) { try { console.warn('[Noor] extras init:', err); } catch {} }
  }

  global.NoorExtras = {
    onTab,
    onPageShown,
    render,
    onLanguageChange,
    saveAyah,
    openAyahSheet,
    stopOfflineAudio,
    cancelDownload,
    clearAllDownloads,
    downloadsBytes,
    // للاختبارات والاستخدام الداخلي
    _startKhatma: startKhatma,
    _cancelKhatma: cancelKhatma,
    _recordPageRead: recordPageRead,
    _statsSummary: statsSummary,
    _renderCard: renderCard,
    _cardState: () => cardState,
    _openAyahSheet: openAyahSheet,
    _RECITERS: RECITERS,
    _refresh: render
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
