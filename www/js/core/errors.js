/* Noor Tilawa — Core error log (سجل الأخطاء المحلي)
 * يحتفظ بآخر 40 خطأ في localStorage لعرضها في «مركز النظام» دون إرسال أي شيء للخارج.
 */
(function (global) {
  'use strict';
  const Noor = (global.Noor = global.Noor || {});
  const KEY = (Noor.Config && Noor.Config.storageKeys.errorLog) || 'noor_error_log_v1';
  const MAX = 40;

  function messageOf(err) {
    if (!err) return 'unknown';
    if (typeof err === 'string') return err;
    return String(err.message || err.reason || err.error || err).slice(0, 500);
  }

  Noor.Errors = {
    list() {
      try {
        const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
        return Array.isArray(raw) ? raw : [];
      } catch { return []; }
    },
    log(scope, err) {
      try {
        const items = Noor.Errors.list();
        items.push({ t: Date.now(), scope: String(scope || 'app').slice(0, 60), message: messageOf(err) });
        while (items.length > MAX) items.shift();
        localStorage.setItem(KEY, JSON.stringify(items));
      } catch {}
    },
    clear() {
      try { localStorage.removeItem(KEY); } catch {}
    },
    /** يحذف السجلات التي يحقق فيها الشرط ويعيد عدد المحذوف. */
    removeWhere(pred) {
      try {
        const items = Noor.Errors.list();
        const kept = [];
        let removed = 0;
        items.forEach((it) => { if (typeof pred === 'function' && pred(it)) removed++; else kept.push(it); });
        if (removed) localStorage.setItem(KEY, JSON.stringify(kept));
        return removed;
      } catch { return 0; }
    },
    install() {
      try {
        global.addEventListener('error', (e) => Noor.Errors.log('window.error', (e && (e.message || e.error)) || 'error'));
        global.addEventListener('unhandledrejection', (e) => Noor.Errors.log('unhandledrejection', e && e.reason));
      } catch {}
    }
  };

  Noor.Errors.install();
})(window);
