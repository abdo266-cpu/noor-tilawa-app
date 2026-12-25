# نور التلاوة — v4.2.2

تطبيق قرآن كريم هجين (Cordova/Android) يجمع المصحف الشريف (٦٠٤ صفحات برواية حفص عن عاصم)، الأذكار، المسبحة، تعلم التجويد، التفسير الميسّر، ومواقيت الصلاة والأذان، مع وضع فاتح/داكن بهوية «أُرجوان ملكي».

> صدقة جارية عن روح والدي ياسر خليل الخولي — تطوير م. عبدالرحمن ياسر الخولي.

## البنية

- `www/index.html` — واجهة التطبيق وسكربته الرئيسي (بلا خطوة بناء).
- `www/css/noor-pro.css` + `www/css/core-ui.css` + `www/css/extras.css` — نظام التصميم، أنماط مركز النظام، وأنماط الإضافات (إذاعة/قبلة/ختمة/محفوظات/بطاقات/إحصائيات/تحميلات + اتجاه LTR).
- `www/js/core/` — نواة `Noor`: `config`, `bus`, `errors`, `storage`, `features`, `content`, `updater`.
- `www/js/vendor/` — مكتبات محلية: `hls.min.js` و`nacl-fast.min.js` (TweetNaCl للتحقق من توقيع Ed25519) مع تراخيصها.
- `www/js/modules/system-center.js` — مركز النظام (التحديثات، النسخ الاحتياطي، التشخيص، الميزات).
- `www/js/modules/i18n.js` — الترجمة عربي/إنجليزي (`Noor.i18n`). `www/js/modules/radio.js` — الإذاعات المباشرة (21 محطة، منها القرآن الكريم من القاهرة ببث HLS رسمي واحتياطي MP3). `www/js/modules/qibla.js` — بوصلة القبلة. `www/js/modules/extras.js` — خطة الختمة، المحفوظات والملاحظات، بطاقات المشاركة، الإحصائيات، استماع بدون إنترنت.
- `www/js/athan.js` + `www/js/adhan.umd.min.js` — مواقيت الصلاة والأذان (جدولة 45 يومًا ضمن حد 1000 حدث للإضافة الأصلية).
- `www/data/` — `quran.json`، `adhkar.json`، `tafsir.json`، `tafsir_en.json` (Al-Mukhtasar in English)، ونسخها المضمّنة `*.data.js` (تعمل عند الفتح من `file://` بدون خادم).
- `www/assets/` — أصوات الأذان الأربعة `adhan_{madina,makka,abdulbasit,refaat}.mp3`.
- `tools/build-update-manifest.js` — بناء ملف التحديثات الموقّع (Ed25519) مع بصمات SHA-256. `tools/update-csp.js` — تحديث/فحص بصمة CSP. `tools/build-data-js.js` — إعادة توليد `www/data/*.data.js` بعد أي تعديل على ملفات JSON.
- `docs/ARCHITECTURE.md` — البنية وطريقة إضافة الميزات والوحدات.
- `docs/UPDATES.md` — نظام التحديثات وتوقيعه وخطوات النشر والتراجع.
- `docs/SECURITY.md` — مراجعة الأمان وإعدادات التوقيع.
- `CHANGELOG.md` — سجل التغييرات. `PROGRESS.md` — حالة العمل والاختبارات.

## التشغيل السريع (بدون أندرويد)

شغّل أي خادم ملفات ثابت على مجلد `www/` وافتح `index.html` في Chrome، مثلًا:
```bash
npx http-server www -p 8080
```

## البناء (Android)

المتطلبات: Node 18+، JDK 17، Android SDK 34. التبعيات: Cordova CLI 13 و`cordova-android` 13.
```bash
npm ci --ignore-scripts
npx cordova prepare android
npx cordova build android
```
الناتج: `platforms/android/app/build/outputs/apk/debug/app-debug.apk`.
بديل: ارفع المشروع إلى GitHub؛ سير العمل `.github/workflows/apk.yml` يبني APK تجريبيًا ويرفعه كـ Artifact عند كل Push (الإجراءات مثبتة على commit SHA، والتثبيت بـ `npm ci --ignore-scripts`).

## التحديثات عن بُعد

1. عدّل `www/data/*.json` ثم `node tools/build-data-js.js`.
2. `node tools/build-update-manifest.js --base "https://raw.githubusercontent.com/abdo266-cpu/noor-tilawa-app/main/www/" --version 2026.12.25.1 --sign-key "<مسار المفتاح الخاص Ed25519 خارج المستودع>"` ثم ارفع `update-manifest.json` والملفات على `main`.
3. التطبيق يتحقق من توقيع Ed25519 بالمفتاح العام المضمّن في `www/js/core/config.js` ومن أن كل الروابط داخل مستودع المالك فقط.
لا تضع المفتاح الخاص في المستودع أبدًا. التفاصيل الكاملة في `docs/UPDATES.md`.

## الاختبار

فحوص CSP والنسخة: `node tools/update-csp.js --check`. كانت الاختبارات الوظيفية تُشغَّل يدويًا عبر Chrome headless/CDP خارج المستودع وتُوثَّق في `PROGRESS.md`. أي تعديل مستقبلي يجب أن يعيد نفس الفحوصات على الأقل.
