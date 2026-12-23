/* Noor Tilawa — Core storage & migrations (التخزين والترحيلات)
 * «قاعدة البيانات» في التطبيق هي حالة المستخدم في localStorage.
 * القواعد:
 *  - لا نحذف بيانات أبدًا أثناء الترحيل؛ نضيف الحقول الجديدة فقط.
 *  - قبل أي ترحيل تُحفظ نسخة احتياطية كاملة (آخر 3 نسخ).
 *  - الترحيلات متسلسلة (v0→v1→v2...) وقابلة للتكرار بأمان (idempotent).
 *  - أي خطأ في الترحيل يُبقي الحالة الأصلية كما هي.
 */
(function (global) {
  'use strict';
  const Noor = (global.Noor = global.Noor || {});
  const K = Noor.Config.storageKeys;
  const SCHEMA_VERSION = 2;
  const BACKUP_MAX = 3;

  // ترحيل 0 → 1: إضافة خريطة الميزات وخيارات التحديث دون المساس بأي حقل قديم
  function m0to1(st) {
    st.settings = st.settings && typeof st.settings === 'object' ? st.settings : {};
    st.settings.features = Object.assign({}, Noor.Config.features, st.settings.features || {});
    return st;
  }
  // ترحيل 1 → 2: تفضيلات التحديث + تصحيح قيم شاذة بسيطة
  function m1to2(st) {
    st.update = Object.assign({ autoCheck: true, lastCheck: 0 }, st.update && typeof st.update === 'object' ? st.update : {});
    if (st.prayer && Number(st.prayer.cityIdx) < 0) st.prayer.cityIdx = 0;
    if (st.quran && (!Number(st.quran.fontSizeRem) || Number(st.quran.fontSizeRem) < 1)) st.quran.fontSizeRem = 1.8;
    return st;
  }
  const MIGRATIONS = [m0to1, m1to2];

  function schemaOf(st) {
    const n = Number(st && st._schema);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }

  Noor.Storage = {
    schemaVersion: SCHEMA_VERSION,

    /** يشغّل الترحيلات اللازمة على نسخة من الحالة. لا يعدّل الكائن الأصلي. */
    migrate(state) {
      const from = schemaOf(state);
      if (from >= SCHEMA_VERSION) return { state, migrated: false, from, to: from };
      let working;
      try { working = JSON.parse(JSON.stringify(state || {})); } catch { return { state, migrated: false, from, to: from }; }
      let cur = from;
      try {
        while (cur < SCHEMA_VERSION) {
          const fn = MIGRATIONS[cur];
          if (typeof fn === 'function') working = fn(working) || working;
          cur += 1;
          working._schema = cur;
        }
      } catch (err) {
        try { Noor.Errors && Noor.Errors.log('storage.migrate', err); } catch {}
        return { state, migrated: false, from, to: from };
      }
      return { state: working, migrated: true, from, to: cur };
    },

    /** يرقّي الحالة مع أخذ نسخة احتياطية من النسخة الخام المخزنة قبل التغيير (لا نسخة وهمية عند أول تشغيل). */
    upgrade(state, rawStored) {
      const res = Noor.Storage.migrate(state);
      if (res.migrated && rawStored) {
        Noor.Storage.pushBackup(rawStored, `pre-migration-v${res.from}-to-v${res.to}`);
      }
      return res;
    },

    pushBackup(rawJson, label) {
      try {
        const list = Noor.Storage.backups();
        list.push({ t: Date.now(), label: label || 'manual', data: typeof rawJson === 'string' ? rawJson : JSON.stringify(rawJson) });
        while (list.length > BACKUP_MAX) list.shift();
        localStorage.setItem(K.stateBackup, JSON.stringify(list));
        return true;
      } catch { return false; }
    },
    backups() {
      try {
        const raw = JSON.parse(localStorage.getItem(K.stateBackup) || '[]');
        return Array.isArray(raw) ? raw : [];
      } catch { return []; }
    },
    latestBackup() {
      const list = Noor.Storage.backups();
      return list.length ? list[list.length - 1] : null;
    },

    /** يُصدّر حالة المستخدم في مغلف JSON واضح قابل للنقل بين الأجهزة. */
    exportState(state) {
      return JSON.stringify({
        app: 'noor-tilawa',
        exportedAt: new Date().toISOString(),
        schema: schemaOf(state),
        state
      }, null, 2);
    },

    /** يتحقق من ملف نسخة احتياطية مستورد ويعيد كائن حالة جاهزًا للاستخدام (بعد الترحيل). */
    importState(text) {
      let parsed;
      try { parsed = JSON.parse(String(text || '')); } catch { throw new Error('ملف النسخة الاحتياطية غير صالح'); }
      const st = parsed && parsed.app === 'noor-tilawa' && parsed.state ? parsed.state : parsed;
      if (!st || typeof st !== 'object' || Array.isArray(st)) throw new Error('بنية النسخة الاحتياطية غير معروفة');
      if (!st.quran && !st.settings) throw new Error('الملف لا يحتوي على بيانات نور التلاوة');
      const res = Noor.Storage.migrate(st);
      const out = res.state || st;
      out._schema = SCHEMA_VERSION;
      return out;
    }
  };
})(window);
