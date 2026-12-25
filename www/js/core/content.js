/* Noor Tilawa — Core content layer (طبقة المحتوى)
 * طبقتان للقراءة:
 *   1) تحديث محتوى مُثبَّت في IndexedDB (بعد التحقق من SHA-256) — يُقدَّم أولًا.
 *   2) النسخة المضمّنة JS (data/*.data.js عبر window.__NOOR_BUNDLED__) وهي الأساس،
 *      ثم الملفات الأساسية JSON عبر fetch النسبي (احتياطي).
 * أي خلل في الطبقة الأولى يسقط تلقائيًا إلى الملفات الأساسية دون تعطيل التطبيق.
 */
(function (global) {
  'use strict';
  const Noor = (global.Noor = global.Noor || {});
  const DB_NAME = 'noor_content_v1';
  const STORE_FILES = 'files';
  const STORE_BACKUP = 'backup';
  let dbPromise = null;

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      try {
        if (!global.indexedDB) { reject(new Error('IndexedDB unavailable')); return; }
        const req = global.indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_FILES)) db.createObjectStore(STORE_FILES, { keyPath: 'path' });
          if (!db.objectStoreNames.contains(STORE_BACKUP)) db.createObjectStore(STORE_BACKUP, { keyPath: 'path' });
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
        req.onblocked = () => reject(new Error('IndexedDB blocked'));
      } catch (err) { reject(err); }
    }).catch((err) => { dbPromise = null; throw err; });
    return dbPromise;
  }

  function tx(storeNames, mode, work) {
    return openDb().then((db) => new Promise((resolve, reject) => {
      const t = db.transaction(storeNames, mode);
      let result;
      t.oncomplete = () => resolve(result);
      t.onerror = () => reject(t.error || new Error('IndexedDB tx error'));
      t.onabort = () => reject(t.error || new Error('IndexedDB tx aborted'));
      try { work(t, (v) => { result = v; }); } catch (err) { try { t.abort(); } catch {} reject(err); }
    }));
  }

  function reqVal(req) {
    return new Promise((resolve, reject) => {
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('IndexedDB request error'));
    });
  }

  Noor.Content = {
    /** يعيد سجل التحديث المثبّت لملف معيّن أو null. */
    async getOverride(path) {
      try {
        const db = await openDb();
        const t = db.transaction(STORE_FILES, 'readonly');
        const rec = await reqVal(t.objectStore(STORE_FILES).get(path));
        return rec || null;
      } catch { return null; }
    },

    async listOverrides() {
      try {
        const db = await openDb();
        const t = db.transaction(STORE_FILES, 'readonly');
        const rows = await reqVal(t.objectStore(STORE_FILES).getAll());
        return (rows || []).map((r) => ({ path: r.path, version: r.version, size: r.size, sha256: r.sha256, savedAt: r.savedAt }));
      } catch { return []; }
    },

    async listBackup() {
      try {
        const db = await openDb();
        const t = db.transaction(STORE_BACKUP, 'readonly');
        const rows = await reqVal(t.objectStore(STORE_BACKUP).getAll());
        return (rows || []).map((r) => ({ path: r.path, version: r.version }));
      } catch { return []; }
    },

    /** يكتب الملفات الجديدة ذريًا مع نقل النسخة الحالية إلى نسخة احتياطية للتراجع. */
    async installFiles(records) {
      const db = await openDb();
      return new Promise((resolve, reject) => {
        const t = db.transaction([STORE_FILES, STORE_BACKUP], 'readwrite');
        const files = t.objectStore(STORE_FILES);
        const backup = t.objectStore(STORE_BACKUP);
        t.oncomplete = () => resolve(true);
        t.onerror = () => reject(t.error || new Error('IndexedDB install error'));
        t.onabort = () => reject(t.error || new Error('IndexedDB install aborted'));
        try {
          // انسخ الحالة الحالية إلى النسخة الاحتياطية (نستبدل النسخة الاحتياطية السابقة)
          backup.clear();
          files.getAll().onsuccess = (ev) => {
            (ev.target.result || []).forEach((row) => { backup.put(row); });
            records.forEach((rec) => { files.put(rec); });
          };
        } catch (err) { try { t.abort(); } catch {} reject(err); }
      });
    },

    /** تراجع: يستعيد النسخة الاحتياطية إن وُجدت، وإلا يمسح التحديثات المثبتة. */
    async rollback() {
      const db = await openDb();
      return new Promise((resolve, reject) => {
        const t = db.transaction([STORE_FILES, STORE_BACKUP], 'readwrite');
        const files = t.objectStore(STORE_FILES);
        const backup = t.objectStore(STORE_BACKUP);
        let restored = 0;
        let restoredRows = [];
        t.oncomplete = () => resolve({ restored, rows: restoredRows });
        t.onerror = () => reject(t.error || new Error('IndexedDB rollback error'));
        t.onabort = () => reject(t.error || new Error('IndexedDB rollback aborted'));
        try {
          backup.getAll().onsuccess = (ev) => {
            const rows = ev.target.result || [];
            restored = rows.length;
            restoredRows = rows.map((r) => ({ path: r.path, version: r.version, sha256: r.sha256, size: r.size }));
            files.clear();
            backup.clear();
            rows.forEach((row) => { files.put(row); });
          };
        } catch (err) { try { t.abort(); } catch {} reject(err); }
      });
    },

    async clearOverrides() {
      const db = await openDb();
      return new Promise((resolve, reject) => {
        const t = db.transaction([STORE_FILES, STORE_BACKUP], 'readwrite');
        t.objectStore(STORE_FILES).clear();
        t.objectStore(STORE_BACKUP).clear();
        t.oncomplete = () => resolve(true);
        t.onerror = () => reject(t.error || new Error('IndexedDB clear error'));
      });
    },

    /** يتحقق من صحة الملف إن توفرت وحدة التحقق؛ يرفع خطأً للملفات غير الصالحة. */
    validate(path, data) {
      if (Noor.Validation && typeof Noor.Validation.validateContentFile === 'function') {
        return Noor.Validation.validateContentFile(path, data);
      }
      return null;
    },

    async _dropOverride(path) {
      try {
        const db = await openDb();
        await new Promise((resolve) => {
          try {
            const t = db.transaction(STORE_FILES, 'readwrite');
            t.objectStore(STORE_FILES).delete(path);
            t.oncomplete = () => resolve(true);
            t.onerror = () => resolve(false);
            t.onabort = () => resolve(false);
          } catch { resolve(false); }
        });
      } catch {}
    },

    /** القراءة الموحّدة لأي ملف JSON: تحديث مثبّت ← ثم النسخة المضمّنة (data/*.data.js) ← ثم fetch.
     *  opts.forceRefresh = true يتخطى التحديث المثبّت والنسخة المضمّنة ويجلب الملف من مصدره مباشرةً دون ذاكرة مؤقتة.
     *  كل ملف يُتحقق من بنيته عبر Noor.Validation قبل تسليمه للتطبيق. */
    async loadJson(path, opts) {
      const forceRefresh = Boolean(opts && opts.forceRefresh);
      if (!forceRefresh) {
        try {
          const rec = await Noor.Content.getOverride(path);
          if (rec && typeof rec.text === 'string') {
            try {
              const parsed = JSON.parse(rec.text);
              Noor.Content.validate(path, parsed);
              return parsed;
            } catch (err) {
              // ملف تحديث تالف أو غير مطابق للبنية: أزله واستخدم الملف الأساسي
              try { Noor.Errors && Noor.Errors.log('content.invalid:' + path, err); } catch {}
              await Noor.Content._dropOverride(path);
            }
          }
        } catch {}
        // النسخة المضمّنة تُحمَّل بوسم <script> (data/*.data.js) فتعمل حتى عند فتح index.html من file://
        // حيث تمنع المتصفحات fetch() للملفات المحلية.
        const bundled = global.__NOOR_BUNDLED__;
        if (bundled && Object.prototype.hasOwnProperty.call(bundled, path)) {
          Noor.Content.validate(path, bundled[path]);
          return bundled[path];
        }
      }
      let url = path;
      let init;
      if (forceRefresh) {
        url = path + (path.includes('?') ? '&' : '?') + '_=' + Date.now();
        init = { cache: 'no-store' };
      }
      const res = await fetch(url, init);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      Noor.Content.validate(path, data);
      return data;
    }
  };
})(window);
