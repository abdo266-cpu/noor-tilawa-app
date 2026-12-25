# نظام التحديثات في نور التلاوة

## 1) ما يمكن تحديثه عن بُعد وما لا يمكن

| النوع | كيف يصل | ملاحظات |
|---|---|---|
| محتوى JSON: `data/quran.json`، `data/adhkar.json`، `data/tafsir.json` | **تحديث محتوى OTA** من داخل التطبيق عبر `update-manifest.json` | يُتحقق من توقيع Ed25519 ونطاق الروابط والمسار والحجم وSHA-256 ثم يُثبَّت في IndexedDB ويُطبَّق بعد إعادة التشغيل. |
| كود/تصميم/صفحات/إضافات أندرويد/أذونات | **APK جديد** | يظهر إشعار داخل التطبيق برقم الإصدار والملاحظات وزر يفتح رابط تنزيل APK في المتصفح (إن وُجد `apk.sha256` يُعرض للمطابقة)؛ التثبيت بموافقة المستخدم من نظام أندرويد. |
| بيانات المستخدم وإعداداته | لا تُلمس | تبقى في `localStorage` وتُرقّى بترحيلات آمنة، ومعها نسخ احتياطية محلية في `noor_state_backup_v1`. |

قيود مقصودة: التحديث لا يُنزّل ولا ينفّذ أي كود أو HTML أو JS؛ فقط ملفات JSON ضمن القائمة المسموحة وبحد أقصى 12MB للملف الواحد. لا يمكن تجاوز رابط البيان من `localStorage` أو من أي إدخال مستخدم.

## 2) صيغة `update-manifest.json` (schema 1)

```json
{
  "schema": 1,
  "generatedAt": "2026-12-25T00:00:00.000Z",
  "content": {
    "version": "2026.12.25.1",
    "baseUrl": "https://raw.githubusercontent.com/abdo266-cpu/noor-tilawa-app/main/www/",
    "notes": ["تصحيح نصي", "إضافة أذكار"],
    "files": [
      { "path": "data/quran.json",  "sha256": "<64 hex>", "size": 1851291 },
      { "path": "data/adhkar.json", "sha256": "<64 hex>", "size": 148985 },
      { "path": "data/tafsir.json", "sha256": "<64 hex>", "size": 2513981 }
    ]
  },
  "app": {
    "version": "4.2.2",
    "apkUrl": "https://github.com/abdo266-cpu/noor-tilawa-app/releases/download/4.2.2/noor-tilawa-4.2.2.apk",
    "sha256": "<64 hex اختياري لبصمة APK>",
    "notes": ["ما الجديد في التطبيق"]
  },
  "signature": {
    "alg": "ed25519",
    "keyId": "noor-main-1",
    "value": "<base64 توقيع 64 بايت>"
  }
}
```

### قواعد التحقق في التطبيق (`Noor.Updater`)

- `signature` إلزامي: `alg === 'ed25519'`، `keyId` يطابق `Noor.Config.updateSigning.keyId`، والتوقيع يُتحقق منه عبر `nacl.sign.detached.verify` (TweetNaCl محلي في `www/js/vendor/nacl-fast.min.js`) بالمفتاح العام `Noor.Config.updateSigning.publicKey` على البيان كاملًا **بدون** حقل `signature` وبتمثيل JSON قانوني: مفاتيح الكائنات مرتبة أبجديًا تعاقبيًا، وترتيب المصفوفات محفوظ كما هو، بدون مسافات.
- `schema === 1`.
- `content.baseUrl` و`app.apkUrl` يجب أن يكونا HTTPS وآمنين (بلا مستخدم/كلمة مرور/منفذ/`..`) وأن يقعا داخل بادئات مستودع المالك في `Noor.Config.updateAllowedPrefixes`:
  `https://raw.githubusercontent.com/abdo266-cpu/noor-tilawa-app/` و`https://github.com/abdo266-cpu/noor-tilawa-app/`.
  (للاختبار المحلي فقط يُسمح بـ `http://localhost` أو `http://127.0.0.1`).
- `content.files` غير فارغة، وكل `path` ضمن `Noor.Config.contentFiles` فقط وبلا تكرار، و`sha256` بصيغة 64 حرفًا hex، و`0 < size ≤ maxContentFileBytes`.
- `app.version` بصيغة `x.y.z`، و`app.sha256` إن وُجد 64 حرفًا hex. أي مخالفة تُرفض برسالة عربية وتُسجَّل في سجل الأخطاء.

## 3) بناء البيان الموقّع ونشره

1. عدّل ملفات المحتوى في `www/data/` ثم أعد توليد النسخ المضمّنة: `node tools/build-data-js.js`.
2. ابنِ البيان ووقّعه (يحسب SHA-256 والحجم من الملفات الموجودة، ثم يوقّع بمفتاح Ed25519 الخاص الموجود خارج المستودع):

```bash
node tools/build-update-manifest.js \
  --base "https://raw.githubusercontent.com/abdo266-cpu/noor-tilawa-app/main/www/" \
  --version 2026.12.25.1 \
  --content-notes "تصحيح نصي" \
  --app-version 4.2.2 \
  --apk-url "https://github.com/abdo266-cpu/noor-tilawa-app/releases/download/4.2.2/noor-tilawa-4.2.2.apk" \
  --apk-sha256 "<sha256 hex للـ APK>" \
  --notes "ما الجديد" \
  --sign-key "%USERPROFILE%/AndroidKeys/noor-update-ed25519-private.pem" \
  --out update-manifest.json
```

   - يمكن تمرير مسار المفتاح عبر متغير البيئة `NOOR_UPDATE_SIGNING_KEY` بدل `--sign-key`. لا تضع المفتاح الخاص داخل المستودع أو في أي Release.
   - `--base` يجب أن ينتهي بـ `/` ويشير إلى مجلد `www/` على الفرع `main` في مستودع المالك.
   - اختياري `--files data/adhkar.json,data/tafsir.json` لتحديث مجموعة جزئية، و`--key-id` (افتراضي `noor-main-1`).
   - الأداة تتحقق ذاتيًا من التوقيع قبل الكتابة وتطبع البصمات وبداية التوقيع فقط.

3. ارفع `update-manifest.json` وملفات `www/data/*.json` إلى `main` في المستودع الرسمي (CORS متوفر على `raw.githubusercontent.com`).
4. لتحديث إصدار التطبيق: ارفع الرقم في `config.xml` (`version` و`android-versionCode` = x*10000+y*100+z)، و`package.json`، و`www/js/core/config.js` (`version` و`build`)، و`www/js/modules/i18n.js`، ثم أعد توليد البيان (مع `--apk-sha256` بعد بناء الـ APK) وارفع الـ Release.

## 4) ما يحدث عند الفحص والتثبيت

- **الفحص:** تلقائيًا بعد الإقلاع بفترة قصيرة وعند عودة الاتصال (`online`)، وبحد أدنى 6 ساعات بين فحصين (`updateCheckIntervalMs`)، أو يدويًا بزر «فحص الآن» (`check({force:true})`).
- **النتيجة:** إن كان `app.version` أحدث تظهر بطاقة «إصدار جديد من التطبيق متوفر» مع الملاحظات وزر فتح رابط التنزيل خارجيًا. إن كان `content.version` غير مثبّت تظهر بطاقة «تحديث محتوى متوفر».
- **تثبيت المحتوى (`installContent`):**
  1. التحقق من البيان وتوقيعه أولًا (قبل أي استعمال للحقول).
  2. لكل ملف: التحقق من الرابط داخل نطاق المالك، تنزيل بـ `cache: 'no-store'`، التحقق من الحجم، حساب SHA-256 ومقارنته، ثم `JSON.parse`.
  3. بعد نجاح الجميع فقط: كتابة ذرّية في IndexedDB (`installFiles`): تُنسخ الملفات الحالية إلى مخزن `backup` ثم تُكتب الجديدة، وتُحفظ بيانات `noor_content_installed_v1`. عند أي فشل لا يُكتب شيء.
  4. يظهر زر «إعادة تشغيل»؛ بعد إعادة التشغيل يقرأ التطبيق الملفات المحدَّثة تلقائيًا.
- **التراجع (`rollbackContent`):** يستعيد الملفات السابقة من مخزن `backup` (أو يزيل الـ override إن لم تكن هناك نسخة سابقة). عند أي خطأ في القراءة أثناء التشغيل يسقط `Noor.Content.loadJson` تلقائيًا إلى الملف المحلي الأساسي.
- **التطبيق:** لا يوجد تحديث ذاتي للكود؛ المستخدم ينزّل APK الجديد ويثبّته فوق القديم (نفس Application ID `com.noor.tilawa` ومفتاح التوقيع نفسه) فتبقى بياناته.

## 5) الاختبار المحلي للتحديثات

- شغّل `www/` على خادم محلي، ووجّه مؤقتًا `updateManifestUrl` في `www/js/core/config.js` إلى `http://127.0.0.1:PORT/update-manifest.json` (لا يوجد تجاوز عبر `localStorage`). التطبيق يقبل `http` للمضيف المحلي فقط في وضع الاختبار.
- للاختبار يمكن توليد زوج مفاتيح تجريبي ووضع المفتاح العام المقابل في `Noor.Config.updateSigning.publicKey` مؤقتًا وتوقيع البيان المحلي بنفس الأداة.
- اختُبر آليًا (Chrome headless/CDP): قبول بيان موقّع صحيح، رفض بيان غير موقّع أو معدَّل، رفض مسار غير مسموح، رفض رابط خارج نطاق المالك، رفض ملف معدَّل (SHA خاطئ) دون تثبيت، تثبيت ناجح ثم إعادة تحميل تُظهر المحتوى الجديد، ثم تراجع يعيد المحتوى الأساسي.

## 6) استكشاف الأخطاء

| الأعراض | السبب المحتمل |
|---|---|
| «ملف التحديثات غير موقّع» / «توقيع ملف التحديثات غير صالح» | البيان غير موقّع، أو عُدّل بعد التوقيع، أو وُقّع بمفتاح مختلف عن المضمّن في التطبيق. أعد توليده بالأداة والمفتاح الصحيح. |
| «رابط التحديث خارج النطاق المسموح» | `baseUrl` أو `apkUrl` ليس داخل مستودع `abdo266-cpu/noor-tilawa-app`. |
| فشل الفحص «تعذر الوصول إلى خادم التحديثات» | لا اتصال، أو الملف غير منشور على `main`، أو CSP/الشبكة تمنع المضيف. |
| «فشل التحقق من سلامة الملف» | الملف على الخادم لا يطابق `sha256`/`size` في البيان؛ أعد بناء البيان بعد رفع الملفات. |
| التحديث مثبّت لكن النص لم يتغير | لم تُعد تشغيل التطبيق بعد التثبيت (يُطبَّق عند الإقلاع). |

## 7) خطة التراجع عند مشكلة في إصدار

1. محتوى: من «مركز النظام» اضغط «تراجع» (أو `Noor.Updater.rollbackContent()` ثم إعادة تشغيل)، أو أعد نشر بيانًا موقّعًا بملفات صحيحة.
2. تطبيق: أعد نشر APK برقم `versionCode` أعلى من الحالي يحتوي الكود السابق (أندرويد لا يسمح بتثبيت versionCode أقل فوق الأعلى).
3. بيانات المستخدم: «تصدير» من مركز النظام ثم «استيراد»، أو «استعادة» آخر نسخة محلية، أو استرجاع `noor_state_backup_v1`؛ عند تلف الحالة يستعيد التطبيق تلقائيًا أحدث نسخة صالحة.
