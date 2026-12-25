/* Noor Tilawa — Content integrity validation (التحقق من سلامة المحتوى)
 * وحدة نقية تعمل في المتصفح (Noor.Validation) وفي Node (module.exports) لاستخدامها في:
 *   1) رفض أي تحديث محتوى (OTA) أو ملف محلي لا يطابق البنية الأساسية للقرآن/التفسير/الأذكار.
 *   2) اختبارات الحماية التي تمنع أي تغيير غير مقصود في نص القرآن أو ترتيب الآيات أو السور.
 *
 * المرجع: عدد آيات كل سورة (114 سورة، مجموعها 6236 آية) — ثابت معروف لا يُستنتج من الملف نفسه.
 */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    const Noor = (root.Noor = root.Noor || {});
    Noor.Validation = api;
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const SURAH_COUNT = 114;
  const TOTAL_AYAHS = 6236;
  // عدد آيات سور المصحف من الفاتحة (1) إلى الناس (114)
  const SURAH_AYAH_COUNTS = Object.freeze([
    7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99,
    128, 111, 110, 98, 135, 112, 78, 118, 64, 77, 227, 93, 88, 69, 60,
    34, 30, 73, 54, 45, 83, 182, 88, 75, 85, 54, 53, 89, 59, 37, 35,
    38, 29, 18, 45, 60, 49, 62, 55, 78, 96, 29, 22, 24, 13, 14, 11,
    11, 18, 12, 12, 30, 52, 52, 44, 28, 28, 20, 56, 40, 31, 50, 40,
    46, 42, 29, 19, 36, 25, 22, 17, 19, 26, 30, 20, 15, 21, 11, 8,
    8, 19, 5, 8, 8, 11, 11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6
  ]);

  function fail(msg) { throw new Error('محتوى غير صالح: ' + msg); }

  /** يتحقق من بنية quran.json: 114 سورة بالترتيب، عدد الآيات لكل سورة، ونص عربي غير فارغ لكل آية. */
  function validateQuran(json) {
    const surahs = json && json.data && json.data.surahs;
    if (!Array.isArray(surahs)) fail('quran.data.surahs مفقود');
    if (surahs.length !== SURAH_COUNT) fail('عدد السور ' + surahs.length + ' بدل ' + SURAH_COUNT);
    let total = 0;
    surahs.forEach((surah, i) => {
      if (!surah || typeof surah !== 'object') fail('سورة غير صالحة في الموضع ' + (i + 1));
      if (Number(surah.number) !== i + 1) fail('ترتيب السور مختل عند الموضع ' + (i + 1));
      if (!Array.isArray(surah.ayahs)) fail('آيات السورة ' + (i + 1) + ' مفقودة');
      if (surah.ayahs.length !== SURAH_AYAH_COUNTS[i]) fail('عدد آيات السورة ' + (i + 1) + ' هو ' + surah.ayahs.length + ' بدل ' + SURAH_AYAH_COUNTS[i]);
      surah.ayahs.forEach((ayah, aIdx) => {
        if (!ayah || typeof ayah !== 'object') fail('آية غير صالحة في السورة ' + (i + 1));
        if (typeof ayah.text !== 'string' || !ayah.text.trim()) fail('نص فارغ في السورة ' + (i + 1) + ' الآية ' + (aIdx + 1));
      });
      total += surah.ayahs.length;
    });
    if (total !== TOTAL_AYAHS) fail('مجموع الآيات ' + total + ' بدل ' + TOTAL_AYAHS);
    return { surahs: SURAH_COUNT, ayahs: total };
  }

  /** يتحقق من بنية adhkar.json: مصفوفة أبواب غير فارغة، كل باب يحوي عناصر نصها غير فارغ. */
  function validateAdhkar(data) {
    if (!Array.isArray(data) || !data.length) fail('قائمة الأذكار فارغة');
    let entries = 0;
    data.forEach((section, i) => {
      if (!section || typeof section !== 'object') fail('باب أذكار غير صالح في الموضع ' + (i + 1));
      if (!Array.isArray(section.array)) fail('عناصر الباب ' + (i + 1) + ' مفقودة');
      section.array.forEach((entry) => {
        if (!entry || typeof entry.text !== 'string' || !entry.text.trim()) fail('ذكر فارغ داخل الباب ' + (i + 1));
        if (entry.count != null && (!Number.isFinite(Number(entry.count)) || Number(entry.count) <= 0)) fail('عدد تكرار غير صالح داخل الباب ' + (i + 1));
        entries += 1;
      });
    });
    return { sections: data.length, entries };
  }

  /** يتحقق من بنية Tafsir al-Muyassar العربي: 114 سورة بمفاتيح مرقّمة ونص غير فارغ لكل آية (6236). */
  function validateTafsir(data) {
    return checkTafsir(data, false);
  }

  /** يتحقق من tafsir_en.json: نفس البنية، ويُسمح بـ null في الآيات التي لم يُنشر ترجمتها (5 آيات حاليًا)
   *  لكن مع فرض أن تكون الغالبية العظمى (≥ 99%) مترجمة فعلًا حتى لا يمر ملف فارغ. */
  function validateTafsirEn(data) {
    return checkTafsir(data, true);
  }

  function checkTafsir(data, allowMissing) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) fail('ملف التفسير غير صالح');
    let total = 0;
    let missing = 0;
    for (let i = 0; i < SURAH_COUNT; i++) {
      const surahNum = i + 1;
      const arr = data[surahNum] != null ? data[surahNum] : data[String(surahNum)];
      if (!Array.isArray(arr)) fail('تفسير السورة ' + surahNum + ' مفقود');
      if (arr.length !== SURAH_AYAH_COUNTS[i]) fail('عدد آيات تفسير السورة ' + surahNum + ' هو ' + arr.length + ' بدل ' + SURAH_AYAH_COUNTS[i]);
      arr.forEach((text, aIdx) => {
        if (allowMissing && text == null) { missing += 1; return; }
        if (typeof text !== 'string' || !text.trim()) fail('تفسير فارغ في السورة ' + surahNum + ' الآية ' + (aIdx + 1));
      });
      total += arr.length;
    }
    if (total !== TOTAL_AYAHS) fail('مجموع آيات التفسير ' + total + ' بدل ' + TOTAL_AYAHS);
    if (allowMissing && missing > Math.floor(TOTAL_AYAHS * 0.01)) fail('عدد الآيات غير المترجمة في التفسير الإنجليزي كبير جدًا: ' + missing);
    return { surahs: SURAH_COUNT, ayahs: total, missing };
  }

  const VALIDATORS = Object.freeze({
    'data/quran.json': validateQuran,
    'data/adhkar.json': validateAdhkar,
    'data/tafsir.json': validateTafsir,
    'data/tafsir_en.json': validateTafsirEn
  });

  /** يتحقق من ملف محتوى حسب مساره المسموح؛ يرفع خطأً عند أي اختلاف. */
  function validateContentFile(path, data) {
    const fn = Object.prototype.hasOwnProperty.call(VALIDATORS, path) ? VALIDATORS[path] : null;
    if (!fn) fail('مسار غير مسموح: ' + path);
    return fn(data);
  }

  return {
    SURAH_COUNT,
    TOTAL_AYAHS,
    SURAH_AYAH_COUNTS,
    validateQuran,
    validateAdhkar,
    validateTafsir,
    validateTafsirEn,
    validateContentFile,
    validators: VALIDATORS
  };
});
