/* نور التلاوة — حقول الوقت بنظام 12 ساعة (صباحًا/مساءً أو AM/PM)
 * - تُخفي حقل type="time" الأصلي وتحتفظ بقيمته 24 ساعة (HH:MM) كما هي للتخزين والجدولة.
 * - تعرض ثلاثة قوائم منسدلة: الساعة (1-12) والدقيقة (00-59) والفترة، وتُحدَّث تلقائيًا عند أي إسناد برمجي للقيمة.
 * - تتبدّل تسمياتها فورًا مع تبديل لغة التطبيق.
 */
(function (global) {
  'use strict';
  const doc = global.document;
  if (!doc) return;
  const list = [];
  let protoDesc = null;
  try { protoDesc = Object.getOwnPropertyDescriptor(global.HTMLInputElement.prototype, 'value'); } catch {}

  function lang() {
    try {
      if (global.Noor && Noor.i18n && typeof Noor.i18n.lang === 'function') return Noor.i18n.lang() === 'en' ? 'en' : 'ar';
    } catch {}
    try { return doc.documentElement.lang === 'en' ? 'en' : 'ar'; } catch { return 'ar'; }
  }
  function L(ar, en) { return lang() === 'en' ? en : ar; }
  function pad(n) { return String(n).padStart(2, '0'); }
  function arDigits(s) {
    if (lang() === 'en') return String(s);
    try { if (global.Noor && Noor.App && typeof Noor.App.arDigits === 'function') return Noor.App.arDigits(s); } catch {}
    return String(s).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
  }
  function parse(v) {
    const m = String(v == null ? '' : v).match(/^(\d{1,2}):(\d{2})/);
    if (!m) return null;
    const h = Math.min(23, Math.max(0, Number(m[1]) || 0));
    const mi = Math.min(59, Math.max(0, Number(m[2]) || 0));
    return { h, m: mi };
  }
  function rawValue(el) {
    try { return protoDesc ? protoDesc.get.call(el) : el.value; } catch { return el.value; }
  }
  function rawSet(el, v) {
    try { if (protoDesc) protoDesc.set.call(el, v); else el.value = v; } catch { el.value = v; }
  }

  function fill(sel, items) {
    const cur = sel.value;
    sel.innerHTML = items.map((it) => `<option value="${it.v}">${it.t}</option>`).join('');
    if (cur && items.some((it) => it.v === cur)) sel.value = cur;
  }

  function refreshOne(entry) {
    const { el, hourSel, minSel, perSel } = entry;
    const base = el.getAttribute('aria-label') || '';
    hourSel.setAttribute('aria-label', base ? `${base} — ${L('الساعة', 'Hour')}` : L('الساعة', 'Hour'));
    minSel.setAttribute('aria-label', base ? `${base} — ${L('الدقيقة', 'Minute')}` : L('الدقيقة', 'Minute'));
    perSel.setAttribute('aria-label', base ? `${base} — ${L('الفترة', 'Period')}` : L('الفترة', 'Period'));
    fill(hourSel, Array.from({ length: 12 }, (_, i) => ({ v: String(i + 1), t: arDigits(i + 1) })));
    fill(minSel, Array.from({ length: 60 }, (_, i) => ({ v: pad(i), t: arDigits(pad(i)) })));
    fill(perSel, [
      { v: 'AM', t: lang() === 'en' ? 'AM' : 'صباحًا' },
      { v: 'PM', t: lang() === 'en' ? 'PM' : 'مساءً' }
    ]);
    syncFromEl(entry);
  }

  function syncFromEl(entry) {
    const { el, hourSel, minSel, perSel } = entry;
    const parsed = parse(rawValue(el)) || { h: 0, m: 0 };
    const pm = parsed.h >= 12;
    entry.syncing = true;
    hourSel.value = String(parsed.h % 12 || 12);
    minSel.value = pad(parsed.m);
    perSel.value = pm ? 'PM' : 'AM';
    entry.syncing = false;
  }

  function writeToEl(entry, dispatch) {
    const { el, hourSel, minSel, perSel } = entry;
    const h12 = Math.min(12, Math.max(1, Number(hourSel.value) || 12));
    const mi = Math.min(59, Math.max(0, Number(minSel.value) || 0));
    const pm = perSel.value === 'PM';
    const h24 = pm ? (h12 === 12 ? 12 : h12 + 12) : (h12 === 12 ? 0 : h12);
    const next = `${pad(h24)}:${pad(mi)}`;
    if (rawValue(el) === next) return;
    rawSet(el, next);
    if (dispatch) {
      try { el.dispatchEvent(new Event('input', { bubbles: true })); } catch {}
      try { el.dispatchEvent(new Event('change', { bubbles: true })); } catch {}
    }
  }

  function enhance(el) {
    if (!el || el.dataset.time12 === '1') return;
    el.dataset.time12 = '1';
    const wrap = doc.createElement('span');
    wrap.className = 'time12';
    wrap.setAttribute('dir', 'ltr');
    wrap.setAttribute('data-no-i18n', '');
    const mk = (cls) => { const s = doc.createElement('select'); s.className = `time12-part ${cls}`; return s; };
    const hourSel = mk('time12-hour');
    const minSel = mk('time12-minute');
    const perSel = mk('time12-period');
    wrap.appendChild(hourSel);
    wrap.appendChild(minSel);
    wrap.appendChild(perSel);
    el.classList.add('time12-native');
    el.setAttribute('tabindex', '-1');
    el.setAttribute('aria-hidden', 'true');
    el.insertAdjacentElement('afterend', wrap);

    const entry = { el, hourSel, minSel, perSel, syncing: false, onChange: null };
    entry.onChange = () => {
      if (entry.syncing) return;
      writeToEl(entry, true);
    };
    [hourSel, minSel, perSel].forEach((s) => s.addEventListener('change', entry.onChange));

    // الحفاظ على واجهة value الأصلية (24 ساعة) مع مزامنة العرض عند أي إسناد برمجي
    try {
      Object.defineProperty(el, 'value', {
        configurable: true,
        enumerable: true,
        get() { return rawValue(el); },
        set(v) {
          rawSet(el, v == null ? '' : String(v));
          syncFromEl(entry);
        }
      });
    } catch {}
    el.addEventListener('change', () => { if (!entry.syncing) syncFromEl(entry); });

    refreshOne(entry);
    list.push(entry);
  }

  function enhanceAll(root) {
    const scope = root || doc;
    if (!scope.querySelectorAll) return;
    scope.querySelectorAll('input[type="time"]').forEach(enhance);
  }

  function refreshTime12Labels() {
    list.forEach((entry) => { try { refreshOne(entry); } catch {} });
  }

  global.enhanceTime12 = enhanceAll;
  global.refreshTime12Labels = refreshTime12Labels;

  function init() {
    enhanceAll(doc);
    try {
      if (global.Noor && Noor.Bus && typeof Noor.Bus.on === 'function') Noor.Bus.on('i18n:changed', refreshTime12Labels);
    } catch {}
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
