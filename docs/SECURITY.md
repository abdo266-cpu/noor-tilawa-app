# الأمان وجهوزية النشر — نور التلاوة 4.1.0

مراجعة أمان شاملة (2026-12-23) لتطبيق `com.noor.tilawa` (Cordova/WebView) وملفات البناء.

## 1) ملخص تنفيذي

- **لا توجد أسرار في الكود:** فحص المستودع كله (`www/`، `js/`، `config.xml`، workflows، الإضافة الأصلية) لم يجد أي مفاتيح API أو كلمات مرور أو keystore أو توكنات.
- **لا توجد ثغرات حقن HTML/JS قابلة للاستغلال:** كل الإدخال المحلي (ملاحظات الآيات، الذكر المخصص، البحث) وكل المحتوى المعروض عبر `innerHTML` يمرّ على `escapeHtml`/`esc` أو يُعرض عبر `textContent`. لا يوجد `eval` / `new Function` / `document.write` / `javascript:`.
- **CSP صارم مفروض** (أُضيف في هذه المراجعة) على `www/index.html`.
- **طبقة التحديثات (OTA) محمية:** HTTPS فقط، قائمة مسارات بيضاء (JSON محتوى فقط)، تحقق حجم + SHA-256 + JSON صالح، تثبيت ذري في IndexedDB مع نسخة للتراجع، ولا تثبيت صامت لـ APK.
- **الإضافة الأصلية (`cordova-plugin-noor-athan`) مقوّاة:** `PendingIntent` بـ `FLAG_IMMUTABLE`، مستقبل الإذن غير مُصدَّر، تنظيف مدخلات الجدولة، قائمة بيضاء لأسماء الأصوات، وإزالة إذن `USE_EXACT_ALARM` المقيّد بسياسة Play.
- **WebView:** محتوى HTTPS محلي (`https://localhost` افتراضيًا في cordova-android 13) + منع mixcontent + منع cleartext + تعطيل النسخ الاحتياطي التلقائي.

## 2) ما أُصلح في هذه المراجعة

| # | الثغرة/النقص | الإصلاح |
|---|---|---|
| 1 | لا يوجد Content-Security-Policy | إضافة `<meta http-equiv="Content-Security-Policy">` بأسلوب بصمة `sha256` للسكربت المضمّن (بدون `unsafe-inline` للسكربتات) + أداة `tools/update-csp.js` لتحديث البصمة تلقائيًا وفحصها (`--check`) |
| 2 | `config.xml` يسمح بـ `allow-intent https://*/*` فقط بدون `tel:` فلا يعمل زر «اتصل بنا» داخل التطبيق | إضافة `allow-intent href="tel:*"` وتقييد التنقّل داخل WebView |
| 3 | لا ضبط صريح لمنع النسخ الاحتياطي أو HTTP الصريح | `edit-config` في `config.xml`: `android:allowBackup="false"` و `android:usesCleartextTraffic="false"` + `AllowMixedContent=false` |
| 4 | إشارة GPS/تسجيل مجاني بدون ضوابط | صلاحيات الإضافة الأصلية لا تتجاوز اللازم؛ لا صلاحيات تخزين/جهات اتصال/كاميرا |
| 5 | `USE_EXACT_ALARM` يخالف سياسة Google Play (للمنبه والتقويم فقط) | استبداله بـ `SCHEDULE_EXACT_ALARM` القابل للمنح من المستخدم مع بديل `setAndAllowWhileIdle` |
| 6 | الإضافة الأصلية تقبل أي اسم صوت/موعد قادم من الويب | تنظيف `schedule`/`test` في `AthanPlugin.java` (حد 1000 موعد، صوت من قائمة بيضاء) والتحقق من اسم الأصل في `AthanService.java` |
| 7 | لا إعداد توقيع للإصدار ولا حماية لمفاتيحه | إضافة `.github/workflows/release.yml` يبني AAB وAPK موقّعين من GitHub Secrets + `.gitignore` يستثني `*.keystore/*.jks/build.json/keystore.properties` |
| 8 | `apk.yml` يبني debug بصلاحيات زائدة | تقليص `permissions` إلى `contents: read` + فحص CSP قبل البناء |
| 9 | `BootReceiver` في الإضافة الأصلية كان بـ `android:exported="true"` | تحويله إلى `android:exported="false"` (يبقى يستقبل بثّ النظام المحمي: BOOT_COMPLETED / MY_PACKAGE_REPLACED / TIME_SET / TIMEZONE_CHANGED) |
| 10 | زر تنزيل تحديث التطبيق في «مركز النظام» لا يفتح الرابط داخل APK (`window.open(url,'_system')` يحتاج inappbrowser غير المثبّت) | توجيه `location.href = apk.href` تحت Cordova فيمرّ على `allow-intent https://*/*` ويُفتح في المتصفح الخارجي |
| 11 | تعارض `edit-config` في `config.xml` مع `config-file` الخاص بالإضافة على `/manifest/application` كان يستبدل مستقبلات الأذان (AthanReceiver/BootReceiver) عند `cordova prepare` | نقل `allowBackup=false` و`usesCleartextTraffic=false` إلى `<edit-config>` داخل `plugins-local/athan/plugin.xml` وإزالة التعارض من `config.xml`؛ أُعيد توليد `platforms/` و`plugins/` من الصفر وتأكّد وجود المستقبلات في البيان المدمج في APK |

## 3) تفاصيل CSP

```
default-src 'self'; script-src 'self' 'sha256-…'; style-src 'self' 'unsafe-inline';
img-src 'self' data: blob:; font-src 'self' data:;
media-src 'self' blob: https://*.mp3quran.net https://*.qurango.net;
connect-src 'self' https:; object-src 'none'; base-uri 'none'; frame-src 'none';
worker-src 'none'; form-action 'none'
```

- **بعد أي تعديل على السكربت المضمّن في `www/index.html` شغّل:** `node tools/update-csp.js` (أو `--check` للتأكد فقط). لو لم يُحدَّث لم يعمل السكربت المضمّن أصلًا — الاختبارات تكشف ذلك فورًا.
- `style-src 'unsafe-inline'` ضروري لأن الواجهة تستخدم `style=""` بكثافة؛ لا يمكن استغلاله لتنفيذ JS.
- `connect-src https:` يلزم لفحص `update-manifest.json` من أي رابط HTTPS يضبطه المالك في `Noor.Config.updateManifestUrl`، ولبثّ إذاعات القرآن الكريم (السعودية والقاهرة) بصيغة HLS عبر `hls.js` المحلي (`www/js/vendor/hls.min.js`، بلا سكربتات خارجية)؛ و`blob:` في `media-src` ضروري لـ MSE، ونطاقات البث الرسمية مسموحة في `config.xml`: `*.kwikmotion.com` و`*.webvideocore.net` (بقيود HTTPS فقط).

## 4) جهوزية النشر على أندرويد — ما يتبقى على المالك

1. **مفتاح توقيع الإصدار (Release keystore):** أنشئه مرة واحدة واحتفظ بنسخة احتياطية آمنة (فقدانه يعني عدم القدرة على تحديث التطبيق على Play):
   ```bash
   keytool -genkeypair -v -keystore noor-release.keystore -alias noor -keyalg RSA -keysize 4096 -validity 10000
   base64 -w0 noor-release.keystore > keystore.b64
   ```
   ثم في GitHub → Settings → Secrets: `ANDROID_KEYSTORE_BASE64`، `ANDROID_KEYSTORE_PASSWORD`، `ANDROID_KEY_ALIAS`، `ANDROID_KEY_PASSWORD`. ثم شغّل `release` workflow (وسم `v*` أو يدويًا) لتحميل `.aab` للمتجر و`.apk` للتوزيع المباشر.
2. **Google Play Console:** حساب المطور (25$ لمرة واحدة)، بطاقة Play App Signing (يُفضَّل)، سياسة الخصوصية (إلزامية لأن التطبيق يطلب الموقع للإذن/القبلة) وبيان Data safety (الموقع يُستخدم محليًا ولا يُرسل لخادم المالك؛ الطلبات تذهب لـ aladhan.com ومصادر الصوت).
3. **تصنيف المحتوى والاستبيان:** تطبيق قرآن/أذكار → تعبئة استبيان المحتوى والسعر مجانًا.
4. **إشعارات دقيقة:** `SCHEDULE_EXACT_ALARM` يتطلب منح المستخدم إذن «المنبهات والتذكيرات» (الإضافة تفتح الإعداد المناسب)؛ بدونه تُجدول التذكيرات تقريبًا.
5. **تحديثات المحتوى الذاتية (مفعّلة):** `updateManifestUrl` مضبوط على `https://raw.githubusercontent.com/abdo266-cpu/noor-tilawa-app/main/update-manifest.json`، والملف `update-manifest.json` في جذر المستودع يشير إلى ملفات `www/data/*.json` على نفس الفرع. التحديث يعتمد على HTTPS + مطابقة الحجم وSHA-256 وJSON صالح ثم كتابة ذرية في IndexedDB مع إمكانية التراجع. **عند إصدار تحديث محتوى مستقبلًا:** عدّل `www/data/*.json` (وحدّث `*.data.js` إن لزم للنسخة المضمّنة) ثم شغّل:
   ```bash
   node tools/build-update-manifest.js --base "https://raw.githubusercontent.com/abdo266-cpu/noor-tilawa-app/main/www/" \
     --version "YYYY.MM.DD" --out update-manifest.json --content-notes "وصف التحديث"
   ```
   ثم ادفع ملفات `www/data/*.json` و`update-manifest.json` معًا على `main`. لتحديث التطبيق نفسه أضف `--app-version x.y.z --apk-url https://github.com/.../releases/download/...apk --notes "..."` وأعد توليد المانيفست بعد نشر الإصدار الجديد.
6. **توصية مستقبلية (غير حاجزة):** توقيع `update-manifest.json` بمفتاح عام/خاص (Ed25519) وتضمين المفتاح العام في التطبيق، لأن التحقق الحالي يعتمد على HTTPS + بصمة SHA-256 داخل البيان نفسه.

## 5) ما تم التحقق منه عمليًا

- تشغيل `noor_qa.js` (41 فحصًا) و`noor_verify4.js` (39) و`noor_extras_test.js` (89) بعد إضافة CSP — كلها ناجحة (0 فشل)، بما فيها فتح `index.html` من `file://` بدون خادم.
- فحص CSP في Chrome headless: محاولات حقن `<script>` مضمّن، وسم `onerror`، ورابط `javascript:` — كلها محجوبة، وصفر مخالفات CSP أثناء الاستخدام العادي.
- بناء debug APK محليًا بنجاح (انظر `PROGRESS.md` لتفاصيل الأدوات والأوامر).
- بناء **APK و AAB للإصدار (release) موقّعين** بالمفتاح الجديد والتحقق منهما:
  - `apksigner verify` → `Verifies` عبر APK Signature Scheme v2، بصمة شهادة SHA-256 تبدأ بـ `9B:F2:92:87…` (RSA 4096 / SHA256withRSA).
  - `jarsigner -verify` على AAB → `jar verified.`
  - فحص البيان المدمج (aapt2): لا يوجد `debuggable`، `allowBackup=false`، `usesCleartextTraffic=false`، `MainActivity` فقط هو `exported=true` (لازم للـ LAUNCHER)، وكل من `AthanReceiver` و`BootReceiver` و`AthanService` و`FileProvider` و`InitializationProvider` بـ `exported=false`.
  - الصلاحيات النهائية: INTERNET، ACCESS_COARSE/FINE_LOCATION، POST_NOTIFICATIONS، SCHEDULE_EXACT_ALARM، RECEIVE_BOOT_COMPLETED، FOREGROUND_SERVICE، FOREGROUND_SERVICE_MEDIA_PLAYBACK، WAKE_LOCK (+ إذن AndroidX الداخلي `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`). لا صلاحيات تخزين/كاميرا/جهات اتصال.

## 6) مفتاح التوقيع (أُنشئ 2026-12-23)

- **النوع:** PKCS12، RSA 4096 / SHA256withRSA، صلاحية 10000 يوم (حتى 2054-05-10)، DN: `CN=Noor Tilawa, OU=Mobile, O=Noor Tilawa, C=SA`.
- **المكان:** خارج المشروع تمامًا في `C:\Users\compu maarouf\AndroidKeys\` (صلاحيات NTFS للمستخدم الحالي فقط، بلا وراثة). لا يوجد أي keystore/p12/build.json/keystore.properties داخل مجلد المشروع، و`.gitignore` يستثني كل صيغ المفاتيح وكلمات المرور.
- **كلمة المرور:** عشوائية 48 حرفًا (36 بايت base64url)، محفوظة في `keystore-password.txt` بجانب المفتاح فقط — **غير مكتوبة في أي ملف بالمشروع ولا في `docs/`**.
- **بصمة شهادة SHA-256:** `9B:F2:92:87:E6:5F:6C:97:80:4E:67:C7:4C:61:9E:4E:4B:76:F4:09:40:F5:21:FE:0F:2D:66:97:B1:E7:0F:49`.
- لتفعيل بناء الإصدار على GitHub Actions أضف الأسرار الأربعة المذكورة في القسم 4 (خُذ القيم من `keystore-password.txt`، و`ANDROID_KEYSTORE_BASE64` هو base64 للملف `noor-release.p12`).
