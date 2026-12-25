# الأمان وجهوزية النشر — نور التلاوة 4.2.2

مراجعة أمان شاملة لتطبيق `com.noor.tilawa` (Cordova/WebView) وملفات البناء، محدَّثة لإصدار 4.2.2.

## 1) ملخص تنفيذي

- **لا توجد أسرار في الكود:** لا مفاتيح API ولا كلمات مرور ولا keystore ولا مفاتيح خاصة داخل المستودع. المفتاح الخاص لتوقيع الإصدار ومفتاح Ed25519 الخاص بتوقيع تحديثات المحتوى محفوظان خارج المشروع فقط، و`.gitignore` يستثني `*.pem` و`*.key` وكل صيغ المفاتيح.
- **لا توجد ثغرات حقن HTML/JS قابلة للاستغلال:** كل الإدخال المحلي والمحتوى المعروض عبر `innerHTML` يمرّ على `escapeHtml`/`esc` أو يُعرض عبر `textContent`. لا يوجد `eval` / `new Function` / `document.write` / `javascript:`.
- **CSP صارم مفروض** على `www/index.html` بقائمة نطاقات فعلية فقط (بدون `https:` عامة في `connect-src`).
- **طبقة التحديثات (OTA) موقّعة ومقيّدة:** HTTPS فقط، روابط داخل مستودع المالك على GitHub فقط، توقيع Ed25519 إلزامي على البيان كاملًا (بدون حقل `signature`)، ثم تحقق حجم + SHA-256 + JSON صالح، وتثبيت ذرّي في IndexedDB مع نسخة للتراجع، ولا تثبيت صامت لـ APK.
- **الإضافة الأصلية (`cordova-plugin-noor-athan`) مقوّاة:** `PendingIntent` بـ `FLAG_IMMUTABLE`، مستقبل الإذن غير مُصدَّر، تنظيف مدخلات الجدولة، قائمة بيضاء لأسماء الأصوات، وطلب إذن الإشعارات على Android 13+ ثم فتح إعداد المنبهات الدقيقة/تفاصيل التطبيق.
- **WebView:** محتوى HTTPS محلي + منع mixed content + منع cleartext + تعطيل النسخ الاحتياطي التلقائي.

## 2) ما أُصلح في المراجعات

| # | الثغرة/النقص | الإصلاح |
|---|---|---|
| 1 | لا يوجد Content-Security-Policy | `<meta http-equiv="Content-Security-Policy">` ببصمة `sha256` للسكربت المضمّن + `tools/update-csp.js` وفحص `--check` |
| 2 | `allow-intent` بدون `tel:` | إضافة `tel:*` وتقييد التنقّل داخل WebView |
| 3 | لا منع للنسخ الاحتياطي أو HTTP الصريح | `allowBackup=false` و`usesCleartextTraffic=false` من `plugin.xml` الخاص بالإضافة + `AllowMixedContent=false` |
| 4 | صلاحيات زائدة | لا صلاحيات تخزين/جهات اتصال/كاميرا |
| 5 | `USE_EXACT_ALARM` يخالف سياسة Play | استبداله بـ `SCHEDULE_EXACT_ALARM` مع بديل `setAndAllowWhileIdle` |
| 6 | الإضافة تقبل أي صوت/موعد | تنظيف `schedule`/`test` في `AthanPlugin.java` (حد 1000 موعد، صوت من قائمة بيضاء) والتحقق من اسم الأصل في `AthanService.java` |
| 7 | لا توقيع إصدار | `.github/workflows/release.yml` يبني AAB وAPK موقّعين من GitHub Secrets فقط |
| 8 | `apk.yml` صلاحيات زائدة | `permissions: contents: read` + فحص CSP قبل البناء |
| 9 | `BootReceiver` مُصدَّر | `android:exported="false"` |
| 10 | زر تنزيل التحديث لا يفتح داخل APK | `location.href = apk.href` تحت Cordova ليمر على `allow-intent` |
| 11 | تعارض `edit-config` مع مستقبلات الأذان | نقل `allowBackup`/`usesCleartextTraffic` إلى `plugins-local/athan/plugin.xml` |
| 12 | `connect-src https:` واسع | تضييق إلى نطاقات المحتوى والصوت والتحديث والتقويم الفعلية فقط |
| 13 | بيان تحديثات غير موقّع وقابل للتلاعب | توقيع Ed25519 إلزامي + قائمة نطاقات المالك + منع تجاوز رابط البيان من `localStorage` + `app.sha256` اختياري |
| 14 | سير العمل يشغّل `npm install` بصلاحيات أسرار | `npm ci --ignore-scripts` في خطوة منفصلة بلا أسرار + تثبيت جميع الإجراءات على commit SHA |
| 15 | نسخ احتياطية قديمة داخل المستودع | حذف `backup/` و`original-backup/` |

## 3) تفاصيل CSP

```
default-src 'self';
script-src 'self' 'sha256-…';
style-src 'self' 'unsafe-inline';
img-src 'self' data: blob:; font-src 'self' data:;
media-src 'self' blob: https://*.mp3quran.net https://*.qurango.net https://qurango.net
          https://*.kwikmotion.com https://*.webvideocore.net https://*.radiojar.com;
connect-src 'self' https://raw.githubusercontent.com https://*.mp3quran.net
             https://*.qurango.net https://qurango.net https://*.kwikmotion.com
             https://*.webvideocore.net https://*.radiojar.com https://api.aladhan.com;
object-src 'none'; base-uri 'none'; frame-src 'none'; worker-src 'none'; form-action 'none'
```

- بعد أي تعديل على السكربت المضمّن في `www/index.html` (أو إضافة/حذف وسم سكربت) شغّل: `node tools/update-csp.js`، وتأكد بـ `node tools/update-csp.js --check`.
- `style-src 'unsafe-inline'` ضروري لأن الواجهة تستخدم `style=""`؛ لا يمكن استغلاله لتنفيذ JS.
- `media-src`/`connect-src` تشمل فقط: mp3quran.net، qurango.net (بما فيه النطاق الجذر)، kwikmotion.com (السعودية)، webvideocore.net (القاهرة HLS)، radiojar.com (احتياطي القاهرة MP3)، raw.githubusercontent.com (ملف التحديثات)، api.aladhan.com (التقويم). `blob:` في `media-src` ضروري لـ MSE.
- نفس النطاقات مسموحة في `config.xml` عبر `<access origin>` ما عدا `raw.githubusercontent.com` المضاف أيضًا.

## 4) جهوزية النشر على أندرويد — ما يتبقى على المالك

1. **مفتاح توقيع الإصدار (Release keystore):** موجود ومستخدم منذ 4.1.0. احتفظ بنسخة احتياطية آمنة خارج الجهاز (فقدانه يعني عدم القدرة على تحديث التطبيق على Play). لتفعيل بناء الإصدار على GitHub Actions أضف في GitHub → Settings → Secrets: `ANDROID_KEYSTORE_BASE64` (base64 لملف `noor-release.p12`)، `ANDROID_KEYSTORE_PASSWORD`، `ANDROID_KEY_ALIAS`، `ANDROID_KEY_PASSWORD`.
2. **Google Play Console:** حساب المطور، بطاقة Play App Signing (يُفضَّل)، سياسة الخصوصية (إلزامية لأن التطبيق يطلب الموقع للإذن/القبلة)، وبيان Data safety (الموقع يُستخدم محليًا؛ الطلبات تذهب لـ aladhan.com ومصادر الصوت).
3. **تصنيف المحتوى:** تطبيق قرآن/أذكار → تعبئة استبيان المحتوى والسعر مجانًا.
4. **إشعارات دقيقة:** `SCHEDULE_EXACT_ALARM` يتطلب منح المستخدم إذن «المنبهات والتذكيرات» (التطبيق يطلب إذن الإشعارات على Android 13+ ثم يفتح الإعداد المناسب)؛ بدونه تُجدول التذكيرات تقريبًا.
5. **حماية الفرع `main` وCodeQL:** يُفعَّلان من إعدادات المستودع على GitHub بواسطة صاحب الحساب (Branch protection + Code scanning).
6. **تحديثات المحتوى الموقّعة (مفعّلة):** `updateManifestUrl` مضبوط على `https://raw.githubusercontent.com/abdo266-cpu/noor-tilawa-app/main/update-manifest.json`. التحديث يعتمد على: توقيع Ed25519 على البيان + نطاقات مستودع المالك فقط + مطابقة الحجم وSHA-256 وJSON صالح ثم كتابة ذرية في IndexedDB مع إمكانية التراجع. **عند إصدار تحديث محتوى:**
   ```bash
   node tools/build-update-manifest.js \
     --base "https://raw.githubusercontent.com/abdo266-cpu/noor-tilawa-app/main/www/" \
     --version "YYYY.MM.DD.N" --out update-manifest.json \
     --content-notes "وصف التحديث" \
     --sign-key "%USERPROFILE%/AndroidKeys/noor-update-ed25519-private.pem"
   ```
   ثم ادفع ملفات `www/data/*.json` و`update-manifest.json` معًا على `main`. لتحديث التطبيق نفسه أضف `--app-version x.y.z --apk-url https://github.com/abdo266-cpu/noor-tilawa-app/releases/download/x.y.z/noor-tilawa-x.y.z.apk --apk-sha256 <hex> --notes "..."` وأعد توليد البيان بعد رفع الـ APK.
7. **مفتاح توقيع التحديثات (Ed25519):** أُنشئ مرة واحدة خارج المستودع (`noor-update-ed25519-private.pem` خاص، و`noor-update-ed25519-public.pem` عام). يُضمَّن العام فقط في `www/js/core/config.js`:
   - `keyId: 'noor-main-1'`
   - `publicKey: 'CfeOP7ZZVyGSBxsMVTEjwYP1xm5DzXa7kBp4zbMH8MM='`
   فقدان المفتاح الخاص يمنع إصدار تحديثات محتوى مقبولة لدى التطبيقات المنشورة (يجب حفظ نسخة احتياطية آمنة منه). لا يُرفع أبدًا للمستودع أو Release.

## 5) ما تم التحقق منه عمليًا

- فحص CSP في Chrome headless: محاولات حقن `<script>` مضمّن، وسم `onerror`، ورابط `javascript:` — كلها محجوبة، وصفر مخالفات CSP أثناء الاستخدام العادي.
- اختبارات التحديثات الموقّعة: قبول بيان موقّع صحيح، ورفض بيان غير موقّع أو معدَّل أو بمفتاح/خوارزمية غير معروفة أو رابط خارج نطاق مستودع المالك، ورفض ملف SHA خاطئ دون تثبيت.
- بناء **APK و AAB للإصدار (release) موقّعين** والتحقق منهما:
  - `apksigner verify` → `Verifies` عبر APK Signature Scheme v2، بصمة شهادة SHA-256 `9B:F2:92:87:E6:5F:6C:97:80:4E:67:C7:4C:61:9E:4E:4B:76:F4:09:40:F5:21:FE:0F:2D:66:97:B1:E7:0F:49` (RSA 4096 / SHA256withRSA).
  - `jarsigner -verify` على AAB → `jar verified.`
  - فحص البيان المدمج (aapt2): لا يوجد `debuggable`، `allowBackup=false`، `usesCleartextTraffic=false`، `MainActivity` فقط `exported=true`، وبقية المكوّنات `exported=false`.
  - الصلاحيات النهائية: INTERNET، ACCESS_COARSE/FINE_LOCATION، POST_NOTIFICATIONS، SCHEDULE_EXACT_ALARM، RECEIVE_BOOT_COMPLETED، FOREGROUND_SERVICE، FOREGROUND_SERVICE_MEDIA_PLAYBACK، WAKE_LOCK (+ إذن AndroidX الداخلي). لا صلاحيات تخزين/كاميرا/جهات اتصال.

## 6) مفاتيح التوقيع (خارج المستودع)

- **مفتاح الإصدار:** PKCS12، RSA 4096 / SHA256withRSA، صلاحية 10000 يوم (حتى 2054-05-10)، DN: `CN=Noor Tilawa, OU=Mobile, O=Noor Tilawa, C=SA`. محفوظ داخل مجلد `AndroidKeys` في ملف المستخدم (`%USERPROFILE%\AndroidKeys\`) مع كلمة المرور في ملف نصي بجانبه (صلاحيات NTFS للمستخدم فقط). لا يوجد أي keystore/p12/build.json/keystore.properties داخل المشروع.
- **بصمة شهادة SHA-256:** `9B:F2:92:87:E6:5F:6C:97:80:4E:67:C7:4C:61:9E:4E:4B:76:F4:09:40:F5:21:FE:0F:2D:66:97:B1:E7:0F:49`.
- **مفتاح تحديث المحتوى:** Ed25519، خاص/عام داخل نفس المجلد الخارجي. لا يُكتب أي منهما في المستودع أو `docs/`.
