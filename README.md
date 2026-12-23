# نور التلاوة — v4.1.0

تطبيق قرآن كريم هجين (Cordova/Android) يجمع المصحف الشريف (٦٠٤ صفحات برواية حفص عن عاصم)، الأذكار، المسبحة، تعلم التجويد، التفسير الميسّر، ومواقيت الصلاة والأذان، مع وضع فاتح/داكن بهوية «أُرجوان ملكي».

> صدقة جارية عن روح والدي ياسر خليل الخولي — تطوير م. عبدالرحمن ياسر الخولي.

## البنية

- `www/index.html` — واجهة التطبيق وسكربته الرئيسي (بلا خطوة بناء).
- `www/css/noor-pro.css` + `www/css/core-ui.css` + `www/css/extras.css` — نظام التصميم، أنماط مركز النظام، وأنماط الإضافات (إذاعة/قبلة/ختمة/محفوظات/بطاقات/إحصائيات/تحميلات + اتجاه LTR).
- `www/js/core/` — نواة `Noor`: `config`, `bus`, `errors`, `storage`, `features`, `content`, `updater`.
- `www/js/modules/system-center.js` — مركز النظام (التحديثات، النسخ الاحتياطي، التشخيص، الميزات).
- `www/js/modules/i18n.js` — الترجمة عربي/إنجليزي (`Noor.i18n`). `www/js/modules/radio.js` — الإذاعات المباشرة (21 محطة). `www/js/modules/qibla.js` — بوصلة القبلة. `www/js/modules/extras.js` — خطة الختمة، المحفوظات والملاحظات، بطاقات المشاركة، الإحصائيات، استماع بدون إنترنت.
- `www/js/athan.js` + `www/js/adhan.umd.min.js` — مواقيت الصلاة والأذان.
- `www/data/` — `quran.json`، `adhkar.json`، `tafsir.json`، `tafsir_en.json` (Al-Mukhtasar in English)، ونسخها المضمّنة `*.data.js` (تعمل عند الفتح من `file://` بدون خادم).
- `www/assets/` — أصوات الأذان الأربعة `adhan_{madina,makka,abdulbasit,refaat}.mp3`.
- `tools/build-update-manifest.js` — بناء ملف التحديثات مع بصمات SHA-256. `tools/build-data-js.js` — إعادة توليد `www/data/*.data.js` بعد أي تعديل على ملفات JSON.
- `docs/ARCHITECTURE.md` — البنية وطريقة إضافة الميزات والوحدات.
- `docs/UPDATES.md` — نظام التحديثات وخطوات النشر والتراجع.
- `CHANGELOG.md` — سجل التغييرات. `PROGRESS.md` — حالة العمل والاختبارات.
- `backup/pre-release-4.1.0/` — نسخة ما قبل إصدار 4.1.0. `original-backup/` — نسخة الأصل.

## التشغيل السريع (بدون أندرويد)

شغّل أي خادم ملفات ثابت على مجلد `www/` وافتح `index.html` في Chrome، مثلًا:
```bash
npx http-server www -p 8080
```

## البناء (Android)

المتطلبات: Node 18+، JDK 17، Android SDK 34.
```bash
npm install
npx cordova prepare android
npx cordova build android
```
الناتج: `platforms/android/app/build/outputs/apk/debug/app-debug.apk`.
بديل: ارفع المشروع إلى GitHub؛ سير العمل `.github/workflows/apk.yml` يبني APK تجريبيًا ويرفعه كـ Artifact عند كل Push.

## التحديثات عن بُعد

1. عدّل `www/data/*.json`.
2. `node tools/build-update-manifest.js --base https://... --version 2026.12.24 --notes "..."` ثم ارفع `update-manifest.json` والملفات.
3. ضع الرابط في `www/js/core/config.js → updateManifestUrl` وأعد بناء APK.
التفاصيل الكاملة في `docs/UPDATES.md`.

## الاختبار

لا توجد اختبارات داخل المستودع حاليًا؛ تم التحقق عبر سكربتات Chrome headless/CDP خارجية (41 فحصًا للنواة والتحديثات + 39 فحصًا لإصلاحات ما بعد التجربة + 89 فحصًا لحزمة الإضافات: الترجمة، الإذاعة، القبلة، الختمة، المحفوظات، البطاقات، الإحصائيات، التحميلات — كلها ناجحة) موثّق في `PROGRESS.md`. أي تعديل مستقبلي يجب أن يعيد نفس الفحوصات على الأقل.
