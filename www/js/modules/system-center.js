/*
 * Noor Tilawa — Module: System Center (مركز النظام)
 * وحدة مستقلة تُضيف إلى شاشة «البيانات ومركز النظام»: التحديثات، التشخيص وسجل الأخطاء، النسخ الاحتياطي والاستعادة،
 * ومفاتيح تفعيل/تعطيل الميزات. تتواصل مع التطبيق فقط عبر الواجهة الرسمية Noor.App / Noor.Updater / Noor.Storage.
 * لإضافة وحدة مشابهة: انسخ هذا الملف، سجّل ميزاتك عبر Noor.Features.register، وأضف وسم <script> في index.html.
 */
(function (global) {
  'use strict';
  const Noor = global.Noor;
  if (!Noor || !Noor.App || !Noor.Updater || !Noor.Features) return;
  const doc = global.document;
  const view = doc.getElementById('view-settings');
  if (!view || doc.getElementById('system-center')) return;

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const T = (msg, ms) => { try { Noor.App.toast(msg, ms); } catch {} };
  const arNum = (v) => { try { return Noor.App.arDigits ? Noor.App.arDigits(v) : String(v); } catch { return String(v); } };
  const isEnLocale = () => { try { return !!(global.Noor && Noor.i18n && Noor.i18n.lang() === 'en'); } catch { return false; } };
  const fmtTime = (ts) => {
    try { return new Date(ts).toLocaleString(isEnLocale() ? 'en-GB' : 'ar-EG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }
    catch { return ''; }
  };
  // رسائل أخطاء مفهومة للمستخدم بدل النصوص التقنية الخام
  function friendlyError(err) {
    const raw = String((err && (err.message || err)) || '');
    if (/network|fetch|failed|timeout|internet|offline|connect|ECONN|ENOTFOUND/i.test(raw)) return 'تعذر الاتصال بالإنترنت. تحقق من اتصالك ثم حاول مرة أخرى.';
    if (/manifest|json|parse|unexpected token|syntax/i.test(raw)) return 'تعذر قراءة بيانات التحديث. حاول مرة أخرى لاحقًا.';
    if (/hash|integrity|checksum|verify|signature|size|limit|large/i.test(raw)) return 'تعذر التحقق من سلامة الملفات، ولم يُطبَّق أي تغيير.';
    if (/storage|quota|localStorage/i.test(raw)) return 'مساحة التخزين على الجهاز غير كافية لإتمام العملية.';
    if (/permission|denied|forbidden/i.test(raw)) return 'تعذر الوصول إلى الملف أو الخدمة المطلوبة.';
    return 'حدث خطأ غير متوقع. حاول مرة أخرى.';
  }
  const UPDATES_DISABLED_MSG = 'فحص التحديثات غير متاح حاليًا في هذا الإصدار';

  // تسجيل الأقسام القابلة للتفعيل/التعطيل (الأقسام الأساسية: الرئيسية/المصحف/الإعدادات غير قابلة للتعطيل)
  [
    { id: 'adhkar', title: 'الأذكار', tab: 'adhkar' },
    { id: 'tasbih', title: 'المسبحة', tab: 'tasbih' },
    { id: 'tajweed', title: 'تعلم التجويد', tab: 'tajweed' },
    { id: 'sadaqa', title: 'صدقة جارية', tab: 'sadaqa' },
    { id: 'share', title: 'شارك التطبيق', tab: 'share' }
  ].forEach((f) => Noor.Features.register({ id: f.id, title: f.title, tab: f.tab, enabledByDefault: true }));

  const wrap = doc.createElement('div');
  wrap.id = 'system-center';
  wrap.innerHTML = `
    <div class="scard" id="sys-updates-card">
      <div class="stitle"><svg class="icon"><use href="#ic-refresh"/></svg> التحديثات والنظام</div>
      <div class="srow">
        <div><div class="srow-title">إصدار التطبيق الحالي</div></div>
        <span class="sys-badge" id="sys-ver-badge" dir="ltr"></span>
      </div>
      <div class="srow">
        <div><div class="srow-title">تحديث المحتوى المثبّت</div><div class="srow-sub" id="sys-content-sub">لا يوجد تحديث محتوى مثبّت</div></div>
        <button type="button" id="sys-rollback-btn" class="btn btn-soft btn-sm" hidden>تراجع</button>
      </div>
      <div class="srow">
        <span class="sys-status" id="sys-upd-status">لم يتم الفحص بعد</span>
        <div class="sys-actions" style="margin-top:0">
          <button type="button" id="sys-reload-btn" class="btn btn-rose btn-sm" data-sys-action="reload" hidden>إعادة تشغيل</button>
          <button type="button" id="sys-check-btn" class="btn btn-primary btn-sm">فحص الآن</button>
        </div>
      </div>
      <div id="sys-upd-app" hidden></div>
      <div id="sys-upd-content" hidden></div>
    </div>

    <div class="scard">
      <div class="stitle"><svg class="icon"><use href="#ic-upload"/></svg> النسخ الاحتياطي والاستعادة</div>
      <div class="srow">
        <div><div class="srow-title">تصدير بياناتك</div><div class="srow-sub">ملف JSON يحتوي إعداداتك وعلاماتك وعداداتك</div></div>
        <button type="button" id="sys-export-btn" class="btn btn-soft btn-sm">تصدير</button>
      </div>
      <div class="srow">
        <div><div class="srow-title">استيراد نسخة احتياطية</div><div class="srow-sub">يُستبدل الحالي بعد التحقق من الملف وترقيته</div></div>
        <button type="button" id="sys-import-btn" class="btn btn-soft btn-sm">استيراد</button>
        <input type="file" id="sys-import-file" accept=".json,application/json" hidden />
      </div>
      <div class="srow">
        <div><div class="srow-title">استعادة آخر نسخة محلية</div><div class="srow-sub" id="sys-backup-sub">تُحفظ تلقائيًا قبل أي ترقية للبيانات</div></div>
        <button type="button" id="sys-restore-btn" class="btn btn-soft btn-sm" hidden>استعادة</button>
      </div>
      <p class="settings-note" id="sys-bk-status" hidden></p>
    </div>

    <div class="scard">
      <div class="stitle"><svg class="icon"><use href="#ic-list"/></svg> التشخيص وسجل الأخطاء</div>
      <div class="srow">
        <div class="srow-title">استهلاك التخزين المحلي</div>
        <span class="sys-kv" id="sys-storage">—</span>
      </div>
      <div class="srow">
        <div><div class="srow-title">آخر الأخطاء المسجلة</div><div class="srow-sub">تُحفظ محليًا فقط ولا تُرسل لأي جهة</div></div>
        <button type="button" id="sys-log-clear" class="btn btn-danger-soft btn-sm">مسح السجل</button>
      </div>
      <div class="sys-log" id="sys-log"></div>
    </div>

    <details class="scard sys-advanced" id="sys-features-card">
      <summary class="sys-advanced-summary"><span class="stitle" style="margin:0"><svg class="icon"><use href="#ic-settings"/></svg> خيارات متقدمة — الميزات والأقسام</span><svg class="icon sys-advanced-chevron"><use href="#ic-chevron-left"/></svg></summary>
      <div id="sys-features" class="sys-advanced-body"></div>
    </details>`;
  // يُدرج «مركز النظام» داخل شاشة «الإعدادات» ضمن قسم البيانات قبل العنصر الفاصل في نهايته
  const tailAnchor = view.querySelector('#settings-tail-start');
  if (tailAnchor && tailAnchor.parentNode) tailAnchor.parentNode.insertBefore(wrap, tailAnchor); else view.appendChild(wrap);

  const $ = (sel) => wrap.querySelector(sel);

  // ---------- الميزات ----------
  function renderFeatures() {
    const box = $('#sys-features');
    const list = Noor.Features.all();
    if (!list.length) { box.innerHTML = '<div class="sys-empty">لا توجد ميزات قابلة للتفعيل</div>'; return; }
    box.innerHTML = list.map((f) => `
      <div class="srow">
        <div><div class="srow-title">${esc(f.title || f.id)}</div><div class="srow-sub">${Noor.Features.isEnabled(f.id) ? 'ظاهرة في التطبيق' : 'معطّلة ومخفية من التنقل'}</div></div>
        <label class="switch"><input type="checkbox" data-feature="${esc(f.id)}" ${Noor.Features.isEnabled(f.id) ? 'checked' : ''} aria-label="تفعيل ${esc(f.title || f.id)}" /><span></span></label>
      </div>`).join('');
  }
  wrap.addEventListener('change', (e) => {
    const cb = e.target;
    if (cb && cb.dataset && cb.dataset.feature) {
      const f = Noor.Features.get(cb.dataset.feature);
      Noor.Features.setEnabled(cb.dataset.feature, cb.checked);
      T(cb.checked ? `تم تفعيل ${f ? f.title : ''}` : `تم تعطيل ${f ? f.title : ''}`);
      renderFeatures();
    }
  });

  // ---------- التحديثات ----------
  function renderAppUpdate(up) {
    const el = $('#sys-upd-app');
    el.hidden = !up;
    if (!up) { el.innerHTML = ''; return; }
    el.innerHTML = `<div class="sys-upd-card">
      <div class="sys-upd-head"><span class="sys-upd-title">إصدار جديد من التطبيق متوفر</span><span class="sys-badge" dir="ltr">${esc(up.version)}</span></div>
      ${up.notes.length ? `<ul class="sys-notes">${up.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
      ${up.apkUrl ? `<div class="sys-actions"><a class="btn btn-rose btn-sm" id="sys-apk-link" href="${esc(up.apkUrl)}" target="_blank" rel="noopener noreferrer">فتح صفحة تنزيل الإصدار الجديد</a></div>` : ''}
      <div class="sys-status">التنزيل والتثبيت يتم عبر نظام أندرويد مع الحفاظ على بياناتك وإعداداتك.</div>
    </div>`;
  }

  function renderContentUpdate(up) {
    const el = $('#sys-upd-content');
    el.hidden = !up;
    if (!up) { el.innerHTML = ''; return; }
    el.innerHTML = `<div class="sys-upd-card">
      <div class="sys-upd-head"><span class="sys-upd-title">تحديث محتوى متوفر (بدون إعادة تثبيت)</span><span class="sys-badge" dir="ltr">${esc(up.version)}</span></div>
      ${up.notes.length ? `<ul class="sys-notes">${up.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
      <div class="sys-actions">
        <button type="button" class="btn btn-primary btn-sm" data-sys-action="install-content">تنزيل وتثبيت تحديث المحتوى</button>
      </div>
      <div class="sys-status" id="sys-install-status">يشمل ${arNum(up.fileCount)} ملفات محتوى — يُتحقق من سلامتها قبل التثبيت، ويمكن التراجع في أي وقت.</div>
    </div>`;
  }

  async function storageBytes() {
    let bytes = 0;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        bytes += (k.length + (localStorage.getItem(k) || '').length) * 2;
      }
    } catch {}
    // يُضاف حجم IndexedDB (تحديثات المحتوى + التلاوات المحمّلة) عبر تقدير التخزين الأصلي إن توفر،
    // وإلا نحسبه يدويًا من البيانات الوصفية.
    try {
      if (navigator.storage && typeof navigator.storage.estimate === 'function') {
        const est = await navigator.storage.estimate();
        const usage = Number(est && est.usage) || 0;
        if (usage > bytes) bytes = usage;
      } else {
        let idb = 0;
        try { if (Noor.Content && Noor.Content.listOverrides) idb += (await Noor.Content.listOverrides()).reduce((s, r) => s + (Number(r.size) || 0), 0); } catch {}
        try { if (window.NoorExtras && NoorExtras.downloadsBytes) idb += await NoorExtras.downloadsBytes(); } catch {}
        bytes += idb;
      }
    } catch {}
    return bytes;
  }

  async function renderDiag() {
    const bytes = await storageBytes();
    $('#sys-storage').textContent = bytes > 1048576 ? `${arNum((bytes / 1048576).toFixed(1))} م.ب` : `${arNum(Math.round(bytes / 1024))} ك.ب`;
    const latest = Noor.Storage.latestBackup();
    const restoreBtn = $('#sys-restore-btn');
    restoreBtn.hidden = !latest;
    if (latest) $('#sys-backup-sub').textContent = `آخر نسخة: ${fmtTime(latest.t)} (${latest.label || 'يدوية'})`;
    else $('#sys-backup-sub').textContent = 'لا توجد نسخ محلية بعد';
    const log = Noor.Errors.list();
    const logEl = $('#sys-log');
    logEl.innerHTML = log.length
      ? log.slice().reverse().map((it) => `<div class="sys-log-item"><span class="sys-log-scope">${esc(/updater/i.test(it.scope || '') ? 'التحديثات' : 'التطبيق')}</span><span class="sys-log-time">${esc(fmtTime(it.t))}</span><span class="sys-log-msg" dir="auto">${esc(friendlyError(it.message))}</span></div>`).join('')
      : '<div class="sys-empty">لا توجد أخطاء مسجلة — كل شيء يعمل بشكل طبيعي</div>';
  }

  let refreshing = false;
  async function refresh() {
    if (refreshing) return;
    refreshing = true;
    try {
      const s = Noor.Updater.summarize();
      $('#sys-ver-badge').textContent = Noor.App.version;
      const status = $('#sys-upd-status');
      status.classList.remove('ok', 'err');
      if (s.offline) {
        status.textContent = isEnLocale()
          ? 'Last check: no internet — will retry automatically when connected'
          : 'آخر فحص: لا يوجد إنترنت — سيُعاد الفحص تلقائيًا عند توفره';
      }
      else if (s.lastError) { status.textContent = (isEnLocale() ? 'Could not check for updates: ' : 'تعذر البحث عن تحديثات: ') + (isEnLocale() ? 'check your connection and try again.' : friendlyError(s.lastError)); status.classList.add('err'); }
      else if (!s.configured) { status.textContent = UPDATES_DISABLED_MSG; }
      else if (s.appUpdate || s.contentUpdate) { status.textContent = 'توجد تحديثات متاحة'; status.classList.add('ok'); }
      else if (s.lastCheck) { status.textContent = 'أنت على أحدث إصدار • آخر فحص: ' + fmtTime(s.lastCheck); status.classList.add('ok'); }
      else { status.textContent = 'لم يتم الفحص بعد'; }
      renderAppUpdate(s.appUpdate);
      renderContentUpdate(s.contentUpdate);

      // حالة المحتوى المثبّت
      let overrides = [];
      try { overrides = await Noor.Content.listOverrides(); } catch {}
      const inst = s.installed;
      const sub = $('#sys-content-sub');
      const rb = $('#sys-rollback-btn');
      if (inst) {
        sub.textContent = `الإصدار ${inst.version} • ${arNum(overrides.length)} ملفات محدثة${inst.restoredFromBackup ? ' (بعد تراجع)' : ''}`;
      } else {
        sub.textContent = 'لا يوجد تحديث محتوى مثبّت — يُستخدم المحتوى الأساسي المضمّن';
      }
      rb.hidden = !(overrides.length || inst);
      renderFeatures();
      renderDiag();
    } finally { refreshing = false; }
  }

  async function checkNow() {
    const btn = $('#sys-check-btn');
    const status = $('#sys-upd-status');
    btn.disabled = true;
    status.classList.remove('ok', 'err');
    if (!Noor.Updater.manifestUrl()) {
      status.textContent = UPDATES_DISABLED_MSG;
      btn.disabled = false;
      return;
    }
    status.textContent = 'جاري الفحص...';
    try {
      const res = await Noor.Updater.check({ force: true });
      if (res.status === 'ok') T(res.appUpdate || res.contentUpdate ? 'توجد تحديثات متاحة' : 'أنت على أحدث إصدار');
      else if (res.status === 'offline') T(isEnLocale() ? 'No internet right now — updates will be checked automatically later' : 'لا يوجد إنترنت حاليًا — سيُعاد فحص التحديثات تلقائيًا لاحقًا');
      else if (res.status === 'error') T(isEnLocale() ? 'Could not check for updates' : 'تعذر فحص التحديثات');
    } catch { T(isEnLocale() ? 'Could not check for updates' : 'تعذر فحص التحديثات'); }
    btn.disabled = false;
    refresh();
  }

  async function installContent(btn) {
    const st = $('#sys-install-status');
    btn.disabled = true;
    if (st) { st.classList.remove('err', 'ok'); st.textContent = 'جاري التنزيل والتحقق من سلامة الملفات...'; }
    try {
      const res = await Noor.Updater.installContent();
      const ver = res.installed ? res.installed.version : '';
      T(`تم تثبيت تحديث المحتوى ${ver}`);
      await refresh();
      const reloadBtn = $('#sys-reload-btn');
      if (reloadBtn) reloadBtn.hidden = false;
      const statusEl = $('#sys-upd-status');
      statusEl.classList.remove('err');
      statusEl.classList.add('ok');
      statusEl.textContent = `تم تثبيت المحتوى ${ver} والتحقق منه — اضغط «إعادة تشغيل» لتطبيقه`;
    } catch (err) {
      try { Noor.Errors.log('updater.install', err); } catch {}
      const inst = $('#sys-install-status');
      if (inst) { inst.classList.add('err'); inst.textContent = friendlyError(err); btn.disabled = false; }
      T('تعذر تثبيت تحديث المحتوى', 3200);
    }
  }

  async function rollback() {
    const btn = $('#sys-rollback-btn');
    btn.disabled = true;
    try {
      await Noor.Updater.rollbackContent();
      T('تم التراجع عن آخر تحديث محتوى');
    } catch (err) {
      try { Noor.Errors.log('updater.rollback', err); } catch {}
      T('تعذر التراجع', 3000);
    }
    btn.disabled = false;
    refresh();
  }

  // ---------- النسخ الاحتياطي ----------
  function showBkStatus(msg, isErr) {
    const el = $('#sys-bk-status');
    el.hidden = !msg;
    el.textContent = msg || '';
    el.style.color = isErr ? 'var(--danger)' : '';
  }

  function exportData() {
    try {
      const json = Noor.Storage.exportState(Noor.App.getState());
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = doc.createElement('a');
      a.href = url;
      a.download = `noor-tilawa-backup-${new Date().toISOString().slice(0, 10)}.json`;
      doc.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => { try { URL.revokeObjectURL(url); } catch {} }, 4000);
      showBkStatus('تم تجهيز ملف النسخة الاحتياطية');
      T('تم تجهيز ملف النسخة الاحتياطية');
    } catch {
      showBkStatus('تعذر تجهيز النسخة الاحتياطية على هذا الجهاز', true);
    }
  }

  function applyImported(text) {
    const next = Noor.Storage.importState(text);
    try { Noor.Storage.pushBackup(JSON.stringify(Noor.App.getState()), 'pre-import'); } catch {}
    Noor.App.setState(next);
    T('تمت استعادة النسخة الاحتياطية');
    setTimeout(() => { try { Noor.App.reload(); } catch {} }, 600);
  }

  // ---------- الأحداث ----------
  wrap.addEventListener('click', (e) => {
    const act = e.target.closest && e.target.closest('[data-sys-action]');
    if (act) {
      const a = act.dataset.sysAction;
      if (a === 'install-content') installContent(act);
      else if (a === 'reload') { try { Noor.App.reload(); } catch {} }
      return;
    }
    const apk = e.target.closest && e.target.closest('#sys-apk-link');
    if (apk) {
      // في تطبيق أندرويد: التنقّل للرابط يمرّ على Cordova (allow-intent https://*/*) فيُفتح في المتصفح الخارجي.
      // ملاحظة: window.open(url, '_system') يحتاج cordova-plugin-inappbrowser وهو غير مثبّت، لذلك نستخدم توجيهًا عاديًا.
      if (global.cordova) {
        e.preventDefault();
        try { global.location.href = apk.href; } catch {}
      }
    }
  });
  $('#sys-check-btn').addEventListener('click', checkNow);
  $('#sys-rollback-btn').addEventListener('click', rollback);
  $('#sys-export-btn').addEventListener('click', exportData);
  $('#sys-import-btn').addEventListener('click', () => $('#sys-import-file').click());
  $('#sys-import-file').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try { applyImported(String(reader.result || '')); }
      catch { showBkStatus('ملف النسخة الاحتياطية غير صالح', true); T('ملف النسخة الاحتياطية غير صالح', 3000); }
    };
    reader.onerror = () => showBkStatus('تعذر قراءة الملف', true);
    reader.readAsText(file);
  });
  $('#sys-restore-btn').addEventListener('click', () => {
    const latest = Noor.Storage.latestBackup();
    if (!latest) { showBkStatus('لا توجد نسخة محلية للاستعادة', true); return; }
    try { applyImported(latest.data); }
    catch { showBkStatus('تعذرت استعادة النسخة الاحتياطية. جرّب نسخة أخرى.', true); }
  });
  $('#sys-log-clear').addEventListener('click', () => { Noor.Errors.clear(); renderDiag(); T('تم مسح سجل الأخطاء'); });

  Noor.Bus.on('updater:checked', refresh);
  Noor.Bus.on('updater:installed', refresh);
  Noor.Bus.on('updater:rolledback', refresh);

  Noor.SystemCenter = { refresh };
  refresh();
})(window);
