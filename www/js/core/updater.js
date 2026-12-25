/* Noor Tilawa — Core updater (نظام التحديثات)
 * نوعان من التحديثات:
 *   1) تحديث المحتوى (بدون إعادة تثبيت): ملفات JSON مسموحة فقط، تُنزَّل وتُتحقق (الحجم + SHA-256 + JSON صالح)
 *      ثم تُكتب ذريًا في IndexedDB مع نسخة احتياطية تسمح بالتراجع الفوري. لا تُحدَّث أبدًا ملفات الكود/HTML/JS.
 *   2) تحديث التطبيق نفسه (APK): يُكتشف من manifest.app ويُعرض للمستخدم زر لفتح صفحة التنزيل
 *      (لا يوجد تثبيت صامت — تثبيت APK يتم من نظام أندرويد).
 * الأمان: يُرفض أي رابط خارج نطاقات مستودع المالك على GitHub، ويجب أن يكون update-manifest.json
 * موقّعًا بمفتاح Ed25519 الخاص بالمالك (التحقق بالمفتاح العام المضمّن في التطبيق).
 * ثم يُتحقق لكل ملف محتوى من الحجم + SHA-256 + صلاحية JSON قبل التثبيت الذري.
 * لا يوجد أي تجاوز لرابط الـ manifest من localStorage.
 */
(function (global) {
  'use strict';
  const Noor = (global.Noor = global.Noor || {});
  const Cfg = Noor.Config;
  const K = Cfg.storageKeys;
  const HEX64 = /^[0-9a-f]{64}$/;

  // ---------- SHA-256 (تنفيذ نقي بلا اعتماد على crypto.subtle ليعمل في كل بيئات WebView) ----------
  const K256 = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ]);
  function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }
  function sha256Hex(bytes) {
    const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
    const len = bytes.length;
    const total = Math.ceil((len + 9) / 64) * 64;
    const buf = new Uint8Array(total);
    buf.set(bytes);
    buf[len] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(total - 8, Math.floor(len / 0x20000000), false);
    dv.setUint32(total - 4, (len << 3) >>> 0, false);
    const w = new Uint32Array(64);
    for (let off = 0; off < total; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (let i = 0; i < 64; i++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + K256[i] + w[i]) >>> 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }
    let out = '';
    for (let i = 0; i < 8; i++) out += H[i].toString(16).padStart(8, '0');
    return out;
  }

  function errMsg(err) { return String((err && err.message) || err || 'خطأ غير معروف').slice(0, 300); }
  function looksNetworkMessage(msg) {
    return /failed to fetch|networkerror|network request failed|network|fetch|offline|internet|load failed|ENOTFOUND|ECONN|ERR_INTERNET|net::|abort|timeout|الاتصال بالإنترنت|تعذر الاتصال|الإنترنت|الشبكة|انقطع الاتصال/i.test(String(msg || ''));
  }
  /** فشل الفحص بسبب انقطاع الإنترنت/الشبكة: ليس عطلًا يستحق التسجيل في سجل الأخطاء. */
  function isOfflineFailure(err) {
    try { if (typeof navigator !== 'undefined' && navigator.onLine === false) return true; } catch {}
    return looksNetworkMessage(errMsg(err));
  }
  /** تنظيف أي سطر قديم في «الأخطاء المسجلة» يخص فشل فحص التحديثات بسبب الشبكة. */
  function clearOfflineCheckLogs() {
    try {
      if (Noor.Errors && typeof Noor.Errors.removeWhere === 'function') {
        Noor.Errors.removeWhere((it) => it && it.scope === 'updater.check' && looksNetworkMessage(it.message));
      }
    } catch {}
  }
  function loadJson(key, fallback) {
    try { const v = JSON.parse(localStorage.getItem(key) || 'null'); return v == null ? fallback : v; } catch { return fallback; }
  }
  function saveJson(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch {} }
  function cmpSemver(a, b) {
    const pa = String(a || '0').split('.').map((n) => parseInt(n, 10) || 0);
    const pb = String(b || '0').split('.').map((n) => parseInt(n, 10) || 0);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
      const d = (pa[i] || 0) - (pb[i] || 0);
      if (d) return d > 0 ? 1 : -1;
    }
    return 0;
  }

  function isAllowedUrl(url) {
    if (typeof url !== 'string' || !url || /\s/.test(url)) return false;
    // localhost مسموح فقط لاختبارات التطوير المحلية
    if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(url)) return true;
    try {
      const u = new URL(url);
      if (u.protocol !== 'https:' || u.username || u.password || u.port) return false;
      if (/(^|\/)\.\.(\/|$)/.test(u.pathname)) return false;
      return (Cfg.updateAllowedPrefixes || []).some((prefix) => u.href.startsWith(prefix));
    } catch { return false; }
  }

  // تمثيل JSON قانوني (مفاتيح مرتبة تصاعديًا) يطابق أداة البناء في Node لكانونية التوقيع.
  function canonicalStringify(value) {
    if (value === null || typeof value !== 'object') return JSON.stringify(value);
    if (Array.isArray(value)) return '[' + value.map(canonicalStringify).join(',') + ']';
    const keys = Object.keys(value).filter((k) => value[k] !== undefined).sort();
    return '{' + keys.map((k) => JSON.stringify(k) + ':' + canonicalStringify(value[k])).join(',') + '}';
  }
  function base64ToBytes(b64) {
    const bin = atob(String(b64 || ''));
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function utf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(str);
    const encoded = unescape(encodeURIComponent(str));
    const out = new Uint8Array(encoded.length);
    for (let i = 0; i < encoded.length; i++) out[i] = encoded.charCodeAt(i);
    return out;
  }
  function verifyManifestSignature(m) {
    if (!m || typeof m !== 'object' || Array.isArray(m) || !m.signature || typeof m.signature !== 'object') {
      throw new Error('ملف التحديثات غير موقّع');
    }
    const sig = m.signature;
    const expected = Cfg.updateSigning || {};
    if (sig.alg !== 'ed25519') throw new Error('خوارزمية توقيع ملف التحديثات غير مدعومة');
    if (String(sig.keyId || '') !== String(expected.keyId || '')) throw new Error('مفتاح توقيع ملف التحديثات غير معروف');
    if (!global.nacl || !global.nacl.sign || typeof global.nacl.sign.detached.verify !== 'function') {
      throw new Error('مدقق التوقيع غير متاح');
    }
    const payload = Object.assign({}, m);
    delete payload.signature;
    let sigBytes, pubBytes;
    try {
      sigBytes = base64ToBytes(sig.value);
      pubBytes = base64ToBytes(expected.publicKey);
    } catch { throw new Error('ترميز توقيع ملف التحديثات غير صالح'); }
    if (sigBytes.length !== 64 || pubBytes.length !== 32) throw new Error('توقيع ملف التحديثات غير صالح');
    const ok = global.nacl.sign.detached.verify(utf8Bytes(canonicalStringify(payload)), sigBytes, pubBytes);
    if (!ok) throw new Error('توقيع ملف التحديثات غير صالح');
    return true;
  }

  /** يتحقق من صحة الـ manifest ويبني نسخة منظفة تحتوي الحقول المعروفة فقط. */
  function sanitizeManifest(m) {
    if (!m || typeof m !== 'object' || m.schema !== 1) throw new Error('ملف تحديثات غير معروف (schema)');
    const clean = { schema: 1 };
    if (m.app != null) {
      const a = m.app;
      if (typeof a !== 'object' || !/^\d+\.\d+\.\d+$/.test(String(a.version || ''))) throw new Error('رقم إصدار التطبيق غير صالح');
      if (a.apkUrl && !isAllowedUrl(a.apkUrl)) throw new Error('رابط تنزيل التطبيق غير مسموح');
      if (a.sha256 && !HEX64.test(String(a.sha256))) throw new Error('بصمة ملف التطبيق غير صالحة');
      clean.app = {
        version: String(a.version),
        apkUrl: a.apkUrl ? String(a.apkUrl) : '',
        sha256: a.sha256 ? String(a.sha256) : '',
        notes: Array.isArray(a.notes) ? a.notes.filter((x) => typeof x === 'string').slice(0, 12).map((x) => x.slice(0, 300)) : []
      };
    }
    if (m.content != null) {
      const c = m.content;
      if (typeof c !== 'object' || typeof c.version !== 'string' || !c.version.trim() || c.version.length > 40) throw new Error('رقم إصدار المحتوى غير صالح');
      if (!isAllowedUrl(c.baseUrl)) throw new Error('رابط المحتوى غير مسموح');
      if (!Array.isArray(c.files) || !c.files.length) throw new Error('قائمة ملفات المحتوى فارغة');
      const seen = new Set();
      const files = c.files.map((f) => {
        const path = String((f && f.path) || '');
        if (!Cfg.contentFiles.includes(path)) throw new Error('مسار غير مسموح في التحديث: ' + path);
        if (seen.has(path)) throw new Error('مسار مكرر في التحديث: ' + path);
        seen.add(path);
        if (!HEX64.test(String((f && f.sha256) || ''))) throw new Error('بصمة SHA-256 غير صالحة: ' + path);
        const size = Number(f && f.size);
        if (!Number.isFinite(size) || size <= 0 || size > Cfg.maxContentFileBytes) throw new Error('حجم غير صالح: ' + path);
        return { path, sha256: String(f.sha256), size };
      });
      clean.content = {
        version: c.version.trim(),
        baseUrl: String(c.baseUrl),
        notes: Array.isArray(c.notes) ? c.notes.filter((x) => typeof x === 'string').slice(0, 12).map((x) => x.slice(0, 300)) : [],
        files
      };
    }
    if (!clean.app && !clean.content) throw new Error('ملف التحديثات لا يحتوي على أي تحديث');
    return clean;
  }

  function loadSt() {
    const st = loadJson(K.updateState, null) || {};
    return {
      lastCheck: Number(st.lastCheck) || 0,
      manifest: st.manifest || null,
      lastError: typeof st.lastError === 'string' ? st.lastError : '',
      offline: Boolean(st.offline)
    };
  }
  function saveSt(st) { saveJson(K.updateState, st); }
  function installedMeta() {
    const m = loadJson(K.contentInstalled, null);
    return m && typeof m === 'object' && m.version ? m : null;
  }

  Noor.Updater = {
    _sha256Hex: sha256Hex,
    _sanitizeManifest: sanitizeManifest,
    _canonicalStringify: canonicalStringify,
    _verifyManifestSignature: verifyManifestSignature,
    _compareVersions: cmpSemver,
    isAllowedUrl,

    manifestUrl() {
      // الرابط ثابت من الإعدادات المضمّنة فقط؛ لا يُقبل أي تجاوز من localStorage.
      return Cfg.updateManifestUrl || '';
    },

    installed() { return installedMeta(); },

    /** ملخص حالة التحديث دون أي طلب شبكة. */
    summarize() {
      const st = loadSt();
      const installed = installedMeta();
      let appUpdate = null;
      let contentUpdate = null;
      if (st.manifest) {
        if (st.manifest.app && cmpSemver(st.manifest.app.version, Cfg.version) > 0) {
          appUpdate = { version: st.manifest.app.version, apkUrl: st.manifest.app.apkUrl, sha256: st.manifest.app.sha256 || '', notes: st.manifest.app.notes || [] };
        }
        if (st.manifest.content && st.manifest.content.version !== (installed ? installed.version : '')) {
          contentUpdate = {
            version: st.manifest.content.version,
            notes: st.manifest.content.notes || [],
            fileCount: st.manifest.content.files.length
          };
        }
      }
      return { configured: Boolean(this.manifestUrl()), lastCheck: st.lastCheck, lastError: st.lastError, offline: Boolean(st.offline), appUpdate, contentUpdate, installed };
    },

    /**
     * فحص التحديثات. opts: { force?: boolean }
     * يعيد { status: 'ok'|'disabled'|'throttled'|'offline'|'error', ...summary, error? }
     */
    async check(opts) {
      const force = Boolean(opts && opts.force);
      const url = this.manifestUrl();
      if (!url) return Object.assign({ status: 'disabled' }, this.summarize());
      const st = loadSt();
      const now = Date.now();
      if (!force && st.lastCheck && now - st.lastCheck < Cfg.updateCheckIntervalMs) {
        return Object.assign({ status: 'throttled' }, this.summarize());
      }
      try {
        if (!isAllowedUrl(url)) throw new Error('رابط التحديثات غير مسموح');
        const res = await fetch(url + (url.includes('?') ? '&' : '?') + '_=' + now, { cache: 'no-store' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const rawManifest = await res.json();
        // التحقق من التوقيع أولًا: يضمن أن الروابط والبصمات كلها صادرة من المالك.
        verifyManifestSignature(rawManifest);
        const manifest = sanitizeManifest(rawManifest);
        st.manifest = manifest;
        st.lastCheck = now;
        st.lastError = '';
        st.offline = false;
        saveSt(st);
        clearOfflineCheckLogs();
        const out = Object.assign({ status: 'ok' }, this.summarize());
        Noor.Bus.emit('updater:checked', out);
        return out;
      } catch (err) {
        const offline = isOfflineFailure(err);
        st.lastCheck = now;
        st.lastError = offline ? '' : errMsg(err);
        st.offline = offline;
        saveSt(st);
        // فشل بسبب عدم وجود إنترنت ليس عطلًا: لا يُسجَّل في «الأخطاء المسجلة».
        if (!offline) { try { Noor.Errors && Noor.Errors.log('updater.check', err); } catch {} }
        const out = Object.assign({ status: offline ? 'offline' : 'error', error: st.lastError }, this.summarize());
        Noor.Bus.emit('updater:checked', out);
        return out;
      }
    },

    /**
     * تنزيل والتحقق من ملفات المحتوى ثم تثبيتها ذريًا.
     * عند أي فشل (شبكة/حجم/بصمة/JSON) لا يُكتب أي شيء ويبقى المحتوى الحالي كما هو.
     */
    async installContent() {
      const st = loadSt();
      const content = st.manifest && st.manifest.content;
      if (!content) throw new Error('لا يوجد تحديث محتوى متاح');
      if (!isAllowedUrl(content.baseUrl)) throw new Error('رابط المحتوى غير مسموح');
      const base = content.baseUrl.replace(/\/?$/, '/');
      const records = [];
      for (const f of content.files) {
        const fileUrl = base + f.path;
        if (!isAllowedUrl(fileUrl)) throw new Error('رابط ملف غير مسموح: ' + f.path);
        const res = await fetch(fileUrl, { cache: 'no-store' });
        if (!res.ok) throw new Error('تعذر تنزيل ' + f.path + ' (HTTP ' + res.status + ')');
        const buf = await res.arrayBuffer();
        if (buf.byteLength > Cfg.maxContentFileBytes) throw new Error('الملف أكبر من المسموح: ' + f.path);
        if (buf.byteLength !== f.size) throw new Error('حجم الملف غير مطابق: ' + f.path);
        const hex = sha256Hex(new Uint8Array(buf));
        if (hex !== f.sha256) throw new Error('فشل التحقق من سلامة الملف: ' + f.path);
        const text = new TextDecoder('utf-8').decode(buf);
        let parsed;
        try { parsed = JSON.parse(text); } catch { throw new Error('محتوى JSON غير صالح: ' + f.path); }
        // تحقق بنيوي كامل (عدد السور/الآيات، الأذكار، التفسير) قبل الكتابة في IndexedDB
        try { Noor.Content.validate(f.path, parsed); }
        catch (err) { throw new Error('محتوى غير صالح (' + f.path + '): ' + errMsg(err)); }
        records.push({ path: f.path, version: content.version, sha256: hex, size: f.size, text, savedAt: Date.now() });
      }
      try {
        await Noor.Content.installFiles(records);
      } catch (err) {
        try { Noor.Errors && Noor.Errors.log('updater.install', err); } catch {}
        throw new Error('تعذر حفظ التحديث: ' + errMsg(err));
      }
      const meta = {
        version: content.version,
        installedAt: Date.now(),
        files: records.map((r) => ({ path: r.path, sha256: r.sha256, size: r.size }))
      };
      saveJson(K.contentInstalled, meta);
      Noor.Bus.emit('updater:installed', meta);
      return Object.assign({ status: 'installed' }, this.summarize());
    },

    /** تراجع آمن: استعادة النسخة السابقة من IndexedDB أو العودة للملفات الأساسية. */
    async rollbackContent() {
      let res;
      try {
        res = await Noor.Content.rollback();
      } catch (err) {
        try { Noor.Errors && Noor.Errors.log('updater.rollback', err); } catch {}
        throw new Error('تعذر التراجع: ' + errMsg(err));
      }
      if (res && res.restored > 0 && Array.isArray(res.rows) && res.rows.length) {
        const ver = res.rows[0].version || '';
        saveJson(K.contentInstalled, {
          version: ver,
          installedAt: Date.now(),
          restoredFromBackup: true,
          files: res.rows.map((r) => ({ path: r.path, sha256: r.sha256, size: r.size }))
        });
      } else {
        try { localStorage.removeItem(K.contentInstalled); } catch {}
      }
      Noor.Bus.emit('updater:rolledback', { restored: res ? res.restored : 0 });
      return Object.assign({ status: 'rolledback' }, this.summarize());
    },

    /** يمسح كل تحديثات المحتوى المثبتة ويعود للملفات الأساسية. */
    async resetContent() {
      try { await Noor.Content.clearOverrides(); } catch {}
      try { localStorage.removeItem(K.contentInstalled); } catch {}
      Noor.Bus.emit('updater:rolledback', { restored: 0 });
      return Object.assign({ status: 'reset' }, this.summarize());
    },

    init() {
      if (this._inited) return;
      this._inited = true;
      const auto = () => {
        try {
          if (!this.manifestUrl()) return;
          this.check({ force: false }).catch(() => {});
        } catch {}
      };
      const schedule = () => setTimeout(auto, 2500);
      if (global.document && global.document.readyState === 'complete') schedule();
      else global.addEventListener('load', schedule, { once: true });
      global.addEventListener('online', auto);
    }
  };
})(window);
