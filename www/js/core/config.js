/*
 * Noor Tilawa — Core config (التكوين المركزي)
 * نقطة واحدة لكل الإعدادات الثابتة: الإصدار، روابط التحديث، مفاتيح التخزين، الميزات الافتراضية.
 * لا تحتوي على أي أسرار؛ كل ما هنا يذهب مع ملفات الويب العامة.
 */
(function (global) {
  'use strict';
  const Noor = (global.Noor = global.Noor || {});

  Noor.Config = Object.freeze({
    appName: 'نور التلاوة',
    // يجب أن يوازي version في config.xml و package.json
    version: '4.2.4',
    build: 40204,
    widgetId: 'com.noor.tilawa',

    // رابط ملف التحديثات (update-manifest.json) المستضاف على الفرع main من مستودع GitHub الرسمي.
    // ملاحظة: لتحديث المحتوى مستقبلًا عدّل www/data/*.json ثم أعد توليد update-manifest.json
    // عبر tools/build-update-manifest.js وادفعهما معًا على main.
    updateManifestUrl: 'https://raw.githubusercontent.com/abdo266-cpu/noor-tilawa-app/main/update-manifest.json',
    // النطاقات المسموح بها لروابط التحديثات فقط (مستودع المالك) — يُرفض أي رابط آخر حتى لو جاء في البيان.
    updateAllowedPrefixes: Object.freeze([
      'https://raw.githubusercontent.com/abdo266-cpu/noor-tilawa-app/',
      'https://github.com/abdo266-cpu/noor-tilawa-app/'
    ]),
    // مفتاح التحقق العام (Ed25519) لتوقيع update-manifest.json. المفتاح الخاص محفوظ خارج المستودع فقط.
    updateSigning: Object.freeze({
      keyId: 'noor-main-1',
      publicKey: 'CfeOP7ZZVyGSBxsMVTEjwYP1xm5DzXa7kBp4zbMH8MM='
    }),
    // أقل مدة بين فحصين تلقائيين (6 ساعات)
    updateCheckIntervalMs: 6 * 60 * 60 * 1000,
    // الملفات التي يُسمح بتحديثها عن بُعد (محتوى JSON فقط — لا كود ولا HTML ولا JS)
    contentFiles: Object.freeze(['data/quran.json', 'data/adhkar.json', 'data/tafsir.json', 'data/tafsir_en.json']),
    // حدود حجم ملف المحتوى الواحد (حماية من ملفات ضخمة غير متوقعة)
    maxContentFileBytes: 12 * 1024 * 1024,

    storageKeys: Object.freeze({
      state: 'noor_tilawa_state_v7',
      stateBackup: 'noor_state_backup_v1',
      contentInstalled: 'noor_content_installed_v1',
      updateState: 'noor_update_state_v1',
      errorLog: 'noor_error_log_v1'
    }),

    // معلومات الدعم: تُعدّل من هنا فقط. لا تضع روابط دفع وهمية؛ اترك paymentUrl فارغًا إن لم يوجد رابط رسمي.
    support: Object.freeze({
      walletProvider: 'اتصالات كاش',
      walletNumber: '01104832177',
      paymentUrl: '',
      rateUrl: 'https://play.google.com/store/apps/details?id=com.noor.tilawa'
    }),

    // روابط مشاركة التطبيق: رابط تحميل مباشر لآخر إصدار منشور فعليًا على GitHub + صفحة الإصدار.
    // الإصدار 4.2.3 هو الإصدار الحالي؛ (npm run check:release -- --online يتحقق من الرابط بعد النشر).
    share: Object.freeze({
      publishedVersion: '4.2.3',
      downloadUrl: 'https://github.com/abdo266-cpu/noor-tilawa-app/releases/download/4.2.3/noor-tilawa-4.2.3.apk',
      releaseUrl: 'https://github.com/abdo266-cpu/noor-tilawa-app/releases/tag/4.2.3'
    }),

    // الميزات القابلة للتفعيل/التعطيل من مركز النظام (الأقسام الأساسية: الرئيسية، المصحف، الإعدادات غير قابلة للتعطيل)
    features: Object.freeze({
      adhkar: true,
      tasbih: true,
      tajweed: true,
      sadaqa: true,
      share: true
    })
  });
})(window);
