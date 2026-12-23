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
    version: '4.1.0',
    build: 40100,
    widgetId: 'com.noor.tilawa',

    // رابط ملف التحديثات (update-manifest.json) المستضاف على الفرع main من مستودع GitHub الرسمي.
    // ملاحظة: لتحديث المحتوى مستقبلًا عدّل www/data/*.json ثم أعد توليد update-manifest.json
    // عبر tools/build-update-manifest.js وادفعهما معًا على main.
    updateManifestUrl: 'https://raw.githubusercontent.com/abdo266-cpu/noor-tilawa-app/main/update-manifest.json',
    // أقل مدة بين فحصين تلقائيين (6 ساعات)
    updateCheckIntervalMs: 6 * 60 * 60 * 1000,
    // الملفات التي يُسمح بتحديثها عن بُعد (محتوى JSON فقط — لا كود ولا HTML ولا JS)
    contentFiles: Object.freeze(['data/quran.json', 'data/adhkar.json', 'data/tafsir.json']),
    // حدود حجم ملف المحتوى الواحد (حماية من ملفات ضخمة غير متوقعة)
    maxContentFileBytes: 12 * 1024 * 1024,

    storageKeys: Object.freeze({
      state: 'noor_tilawa_state_v7',
      stateBackup: 'noor_state_backup_v1',
      contentInstalled: 'noor_content_installed_v1',
      updateState: 'noor_update_state_v1',
      updateManifestOverride: 'noor_update_manifest_url',
      errorLog: 'noor_error_log_v1'
    }),

    // معلومات الدعم: تُعدّل من هنا فقط. لا تضع روابط دفع وهمية؛ اترك paymentUrl فارغًا إن لم يوجد رابط رسمي.
    support: Object.freeze({
      walletProvider: 'اتصالات كاش',
      walletNumber: '01104832177',
      paymentUrl: '',
      rateUrl: 'https://play.google.com/store/apps/details?id=com.noor.tilawa'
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
