# معمارية نور التلاوة (الإصدار 4.2.2)

هذا الملف يشرح بنية التطبيق بعد المرحلة 15 (نظام قابل للتحديث والتوسّع)، وكيف تضيف ميزة أو قسمًا أو وحدة أو ملف محتوى جديدًا دون كسر ما هو قائم.

## 1) نظرة عامة

- تطبيق Cordova هجين لنظام أندرويد (`com.noor.tilawa`)، واجهته صفحة ويب واحدة (SPA) بدون إطار عمل ولا خطوة بناء (no bundler): كل شيء ملفات ثابتة داخل `www/`.
- لا يوجد خادم ولا قاعدة بيانات خارجية. «قاعدة البيانات» هي حالة المستخدم في `localStorage`، والمحتوى الكبير (نصوص المصحف/الأذكار/التفسير) ملفات JSON محلية، مع إمكانية استبدالها بتحديث محتوى موقّع عبر IndexedDB.
- النواة `window.Noor` مكتوبة بسكربتات كلاسيكية (IIFE) تعمل من `file://` داخل Cordova ومن `http://` في المتصفح، وتُحمَّل قبل السكربت الرئيسي في `www/index.html`.

## 2) خريطة الملفات

```
noor/
├─ config.xml                  إعدادات Cordova (المعرّف، الإصدار 4.2.2، versionCode 40202)
├─ package.json                تبعيات Cordova 13 + رقم الإصدار
├─ tools/build-update-manifest.js  أداة بناء update-manifest.json الموقّع (Ed25519 + SHA-256 + الأحجام)
├─ tools/update-csp.js         تحديث/فحص بصمة CSP
├─ docs/                       ARCHITECTURE.md و UPDATES.md و SECURITY.md
├─ plugins-local/athan/        إضافة الأذان الأصلية (Java)
└─ www/
   ├─ index.html               الهيكل + سكربت التطبيق الرئيسي (inline)
   ├─ css/noor-pro.css         نظام التصميم «أُرجوان ملكي» 4.0 (فاتح/داكن)
   ├─ css/core-ui.css          أنماط مركز النظام (تعتمد متغيرات noor-pro.css)
   ├─ css/extras.css           أنماط الإضافات (الإذاعة، البطاقات، المحفوظات، الإحصائيات، خطة الختمة…)
   ├─ js/vendor/hls.min.js     مكتبة HLS محلية للإذاعات
   ├─ js/vendor/nacl-fast.min.js  TweetNaCl محلية للتحقق من توقيع Ed25519
   ├─ js/adhan.umd.min.js      مكتبة مواقيت الصلاة (طرف ثالث)
   ├─ js/athan.js              تكامل الأذان والمواقيت (مُصلَّح ومحمي)
   ├─ js/core/config.js        Noor.Config  — التكوين المركزي
   ├─ js/core/bus.js           Noor.Bus     — ناقل أحداث بسيط
   ├─ js/core/errors.js        Noor.Errors  — سجل الأخطاء (آخر 40)
   ├─ js/core/storage.js       Noor.Storage — الترحيلات + النسخ الاحتياطي/الاستيراد
   ├─ js/core/features.js      Noor.Features— سجل الميزات وإظهار/إخفاء الأقسام
   ├─ js/core/content.js       Noor.Content — تخزين المحتوى المُحدَّث في IndexedDB
   ├─ js/core/updater.js       Noor.Updater — فحص/تثبيت/تراجع تحديثات المحتوى والتطبيق
   ├─ js/modules/system-center.js  Noor.SystemCenter — واجهة «مركز النظام» في الإعدادات
   ├─ js/modules/i18n.js      Noor.i18n — التبديل عربي/إنجليزي (ترجمة النصوص الديناميكية، لا تُترجم نصوص القرآن)
   ├─ js/modules/extras.js    المحفوظات والملاحظات، بطاقات المشاركة (Canvas)، الإحصائيات، خطة الختمة، تذكيرات الأذكار، استماع بدون إنترنت
   ├─ js/modules/radio.js     Noor.Radio — قائمة محطات الإذاعة (21 محطة، 4 مجموعات) والتشغيل عبر عنصر audio واحد
   ├─ js/modules/qibla.js     Noor.Qibla — بوصلة القبلة مع GPS/اختيار مدينة ومعالجة أخطاء الصلاحية
   ├─ data/quran.json          المصحف (114 سورة / 6236 آية / 604 صفحات)
   ├─ data/adhkar.json         الأذكار
   ├─ data/tafsir.json         التفسير الميسّر
   ├─ data/tafsir_en.json      ترجمات إنجليزية مبسّطة للتفسير (تُحمَّل عند اختيار الإنجليزية)
   ├─ assets/adhan_madina.mp3  صوت الأذان المحلي
   └─ fonts/                   خطوط عربية محلية (Cairo / Amiri / Amiri Quran)
```

## 3) ترتيب الإقلاع

1. تُحمَّل أنماط `noor-pro.css` ثم `core-ui.css`.
2. تُحمَّل سكربتات النواة بالترتيب: `config → bus → errors → storage → features → content → updater` ثم `adhan.umd.min.js` و`athan.js`.
   - `Noor.Errors.install()` يُثبّت مستمعي `error` و`unhandledrejection` العامَّين.
3. السكربت الرئيسي (inline):
   - `loadState()` يقرأ `noor_tilawa_state_v7` ويطبّع الحقول (بما فيها ترحيل العلامة القديمة إلى `lastRead`).
   - `Noor.Storage.upgrade(state, raw)` يرقّي الحالة إلى أحدث schema ويأخذ نسخة احتياطية قبل الترحيل إن وُجدت حالة مخزنة سابقة.
   - في نهاية السكربت يُنشأ `Noor.App` (الواجهة الرسمية للتطبيق)، ويُربط `Noor.Features.configure(...)` ثم `applyNav()` ثم `Noor.Updater.init()`.
4. بعد السكربت الرئيسي تُحمَّل الوحدات بالترتيب: `system-center.js` ثم `i18n.js` ثم `extras.js` ثم `radio.js` ثم `qibla.js`.
   - سكربتات الوحدات من نوع classic (لا وحدات ES)، و`let/const` العلوية في السكربت الرئيسي (`state`، `SURAHS`، `MUSHAF_PAGES`) مرئية لها لفظيًا لكنها ليست على `window`؛ لذلك يُكتب `typeof state !== 'undefined' ? state : window.state`.
   - `i18n.js` يُطبّق الترجمة عبر `MutationObserver` مجمّع بـ rAF ليعمل مع كل إعادة رسم ديناميكية، ويتجاهل نصوص القرآن والأسماء العربية.

## 4) واجهات النواة (window.Noor)

| الوحدة | أهم الدوال | الوصف |
|---|---|---|
| `Noor.Config` | ثوابت مجمّدة | الإصدار، `updateManifestUrl`، مفاتيح التخزين، ملفات المحتوى المسموح تحديثها، الميزات الافتراضية. |
| `Noor.Bus` | `on(event, fn) → unsubscribe`، `off`، `emit` | أحداث: `features:changed`، `updater:checked`، `updater:installed`، `updater:rolledback`. كل مستمع داخل try/catch. |
| `Noor.Errors` | `list()`، `log(scope, err)`، `clear()`، `install()` | سجل آخر 40 خطأً في الذاكرة + `localStorage['noor_error_log_v1']`. |
| `Noor.Storage` | `schemaVersion`، `migrate(state)`، `upgrade(state, raw)`، `pushBackup(raw, label)`، `backups()`، `latestBackup()`، `exportState(state)`، `importState(text)` | ترحيلات متسلسلة غير مدمّرة مع نسخ احتياطي (آخر 3). |
| `Noor.Features` | `configure(bridge)`، `register({id,title,tab,enabledByDefault})`، `get`، `all`، `isEnabled(id)`، `isTabEnabled(tab)`، `setEnabled(id, on)`، `applyNav()` | تبديل الأقسام من الإعدادات. أي تبويب غير مسجّل (الرئيسية/المصحف/الإعدادات) أساسي ولا يُعطَّل. |
| `Noor.Content` | `getOverride(path)`، `listOverrides()`، `listBackup()`، `installFiles(records)`، `rollback()`، `clearOverrides()`، `loadJson(path, {forceRefresh})` | IndexedDB `noor_content_v1` (مخزنان: `files` و`backup`). `loadJson` يقرأ التحديث المثبّت إن وُجد ثم النسخة المضمّنة ثم الملف المحلي؛ `forceRefresh` يتجاوز الاثنين ويجلب من المصدر بـ `no-store`. |
| `Noor.Updater` | `manifestUrl()`، `isAllowedUrl(url)`، `check({force})`، `installContent()`، `rollbackContent()`، `resetContent()`، `installed()`، `summarize()`، `init()` | فحص التحديثات، التحقق من توقيع Ed25519 للبيان ونطاق روابط مستودع المالك، التحقق من الملفات، التثبيت الذرّي، التراجع. |
| `Noor.App` | `version`، `getState()`، `setState(next)`، `save()`، `toast(msg)`، `arDigits(n)`، `reload()`، `switchTab(tab)` | الجسر بين الوحدات ومنطق التطبيق الداخلي (يُنشأ في `index.html`). |
| `Noor.SystemCenter` | `refresh()` | إعادة رسم بطاقات مركز النظام. |
| `Noor.i18n` | `lang()`، `setLang('ar'\|'en')`، `t(key)`، `L(ar,en)`، `apply()`، `latDigits(n)`، `loadTafsirEn()` | التبديل اللغوي؛ `setLang` يحفظ `state.settings.lang` عبر `Noor.App.save()` ثم يعيد التطبيق فورًا. |
| `Noor.Radio` | واجهة القائمة والتشغيل من `#view-radio` | عنصر `audio` واحد، لكل محطة `{id, cat, ar, en, url}`؛ التبديل بين المحطات يوقف السابق. |
| `Noor.Qibla` | واجهة البوصلة من `#view-qibla` | اتجاه القبلة من الإحداثيات، مع صلاحية الموقع واختيار مدينة. |

## 5) حالة المستخدم وترحيلات قاعدة البيانات

- المفتاح: `noor_tilawa_state_v7` (لم يتغيّر حفاظًا على بيانات المستخدمين الحاليين).
- الحقول الأساسية: `theme`، `activeTab`، `settings` (بما فيها `settings.features` و`settings.lang`)، `quran` (`lastRead`، `bookmark`، `fontSizeRem`)، `adhkar` (`chapterId`، `counts`)، `tasbih`، `prayer`، `featuredIndex`، `update`، و`_schema`.
- حقول الإضافات (تُضاف تدريجيًا بواسطة التطبيع في `loadState` دون رفع `SCHEMA_VERSION`): `savedAyahs` (الآيات المحفوظة والملاحظات)، `khatma` (`active`، `days`، `startDate`، `startPage`، `completedAt`)، `stats` (`pages`، `days`، `daily`، `khatmas`، `lastKhatmaAt`)، ومفاتيح التذكير في `settings`: `quranReminderEnabled/Time`، `adhkarReminderEnabled/Time`، `khatmaReminderEnabled/Time`، و`settings.lang` (`ar`/`en`).
- نص المصحف الكامل (~1.85MB) والأذكار لا تُكتب في `localStorage`؛ تُقرأ من IndexedDB (تحديث OTA) أو النسخة المضمّنة أو `fetch`، وتُنظَّف المفاتيح القديمة تلقائيًا. `saveState` يُبلّغ عن فشل الحفظ ولا يتجاهله، وعند تلف الحالة تُستعاد أحدث نسخة صالحة من `noor_state_backup_v1` مع حفظ الخام في `noor_state_corrupt_v1`.
- «المهام اليومية» في الرئيسية مرتبطة بتاريخ اليوم المحلي (`state.stats.daily[YYYY-MM-DD]`) وتُصفَّر تلقائيًا مع تغيّر اليوم.
- استماع بدون إنترنت تُخزَّن في IndexedDB `noor_offline_audio_v1` (الإصدار 2: مخزن `meta` للميتاداتا فقط + مخزن `files` للبيانات) وتُشغَّل عبر `blob:` URL مع إلغاء التحميل وحد أقصى 60MB.
- `SCHEMA_VERSION = 2` في `www/js/core/storage.js`:
  - `m0to1`: إضافة `settings.features` مع دمج الافتراضي من `Noor.Config.features`.
  - `m1to2`: إضافة `update {autoCheck:true, lastCheck:0}`، تصحيح `prayer.cityIdx` السالب، وضبط `fontSizeRem` الشاذ.
- قواعد الترحيل: لا حذف لأي حقل، الترحيل يعمل على نسخة (deep clone)، عند أي خطأ تبقى الحالة الأصلية كما هي، والنسخة الخام تُحفظ في `noor_state_backup_v1` قبل الترحيل (بحد أقصى 3 نسخ، وعند التخطي يُسقط الأقدم).
- **لإضافة ترحيل جديد (مثال v2→v3):** أضف الدالة `m2to3(st)` في `storage.js`، أضفها إلى `MIGRATIONS`، وارفع `SCHEMA_VERSION` إلى 3. لا تعدّل ترحيلًا قديمًا منشورًا؛ الترحيلات تُضاف فقط.
- التصدير/الاستيراد: `exportState` ينتج مغلفًا `{ app: 'noor-tilawa', exportedAt, schema, state }`، و`importState` يتحقق من البنية ويشغّل الترحيلات اللازمة ويرفض الملفات غير الصالحة برسالة عربية. الاستيراد من الواجهة يأخذ نسخة احتياطية `pre-import` أولًا ثم يعيد التحميل.
- كاشات أخرى (لا تُرحَّل): `noor_tilawa_prayer_v1`، `noor_tajweed_v1`، `noor_athan_v1`، و`noor_content_installed_v1`/`noor_update_state_v1`، و`noor_error_log_v1`. المفاتيح القديمة لمحتوى المصحف/الأذكار في `localStorage` تُحذف عند الإقلاع.
- «مسح جميع البيانات» يفرّغ `localStorage` و`sessionStorage` ومخازن IndexedDB الخاصة بالمحتوى والتحميلات وCacheStorage (بأفضل جهد) ويعيد الحالة الافتراضية.
- جدولة الأذان في `athan.js` تغطي 45 يومًا قادمة (حد أقصى ~675 حدثًا أقل من سقف 1000 في الإضافة الأصلية) وتُعاد الجدولة عند فتح التطبيق/العودة للمقدمة/تغيير الإعدادات/تغيّر اليوم.

## 6) كيف تضيف ميزة/قسمًا جديدًا (مثال: «إذاعة القرآن»)

1. **الافتراضي:** أضف `radio: false` إلى `features` في `www/js/core/config.js` (أو اتركه للافتراضي في `register`).
2. **الواجهة:** أضف زر تنقّل في الشريط الجانبي والسفلي بالسمة `data-nav="radio"`، وقسمًا `<section id="view-radio" class="hidden">…</section>` داخل `www/index.html`، ودالة عرض `renderRadio()` واستدعها من `renderAll()` (المغلّفة بـ `safe()`).
3. **المنطق:** إن كان جديدًا ومعقدًا، ضعه في ملف وحدة `www/js/modules/radio.js` بنمط IIFE مع حراسة أولية (`if (!window.Noor || !Noor.App) return;`)، واقرأ الحالة عبر `Noor.App.getState()` واحفظ عبر `Noor.App.save()`، وسجّل الأخطاء عبر `Noor.Errors.log('radio', err)`، واربط الأحداث بـ `Noor.Bus`، ثم أضف `<script src="js/modules/radio.js"></script>` بعد السكربت الرئيسي في `index.html`.
4. **التسجيل:** في وحدة الإعدادات (أو وحدة الميزة نفسها) استدعِ:
   `Noor.Features.register({ id: 'radio', title: 'إذاعة القرآن', tab: 'radio', enabledByDefault: false });`
   سيظهر المفتاح تلقائيًا في بطاقة «الميزات والأقسام» بمركز النظام، وعند تعطيله تُخفى أزرار `data-nav="radio"` ويُحوَّل التبويب للرئيسية مع إعادة ضبط أعمدة الشريط السفلي.
5. **الاختبار:** شغّل التطبيق وتأكد من: ظهور الزر، فتح القسم، تعطيله من مركز النظام يخفيه ويمنع `switchTab('radio')`، ثم إعادة تفعيله.

### كيف تضيف ملف محتوى JSON قابلًا للتحديث عن بُعد

1. ضع الملف في `www/data/` وأضف مساره إلى `contentFiles` في `config.js` و`ALLOWED` في `tools/build-update-manifest.js`.
2. حمّله في التطبيق عبر `Noor.Content.loadJson('data/xxx.json')` بدل `fetch` المباشر (يرجع للتحديث المثبّت ثم للملف المحلي).
3. النواة تُقرأ عبر `Noor.Content.loadJson` (تحديث IndexedDB ← النسخة المضمّنة ← fetch)؛ لا تُخزَّن بيانات المصحف الكاملة في `localStorage`. عند التلف يُستعاد أحدث backup محلي.

### كيف تضيف وحدة/شاشة إدارية جديدة

اتبع نمط `js/modules/system-center.js`: ملف IIFE بعد السكربت الرئيسي، يتحقق من وجود `Noor.App` والهدف، يبني عناصره، يستمع لـ `Noor.Bus`، ويعيد الرسم عبر `Noor.App`/`Noor.Storage`/`Noor.Updater`. أي ملف جديد يُضاف كوسم `<script>` بعد السكربت الرئيسي حتى تتوفر `state` والدوال العامة.

## 7) مركز النظام (System Center)

قسم داخل تبويب الإعدادات (`#system-center`) يضم أربع بطاقات:

1. **التحديثات والنظام:** الإصدار الحالي، إصدار المحتوى المثبّت، زر «فحص الآن»، حالة الفحص، بطاقة إصدار تطبيق جديد (رقم الإصدار + الملاحظات + فتح رابط APK خارجيًا)، بطاقة تحديث محتوى (تنزيل وتثبيت / إعادة تشغيل / تراجع).
2. **النسخ الاحتياطي والاستعادة:** تصدير JSON، استيراد من ملف، استعادة آخر نسخة محلية.
3. **التشخيص وسجل الأخطاء:** حجم التخزين المستخدم، إصدار schema، مسح السجل، عرض السجل.
4. **الميزات والأقسام:** مفاتيح تشغيل/تعطيل للميزات المسجّلة.

> **لماذا لا توجد لوحة إدارة مركزية على خادم؟** التطبيق يعمل محليًا بالكامل ولا يملك خادمًا ولا حسابات مستخدمين؛ لذلك لا مكان لمصادقة خادم ولا لإدارة مركزية. عند إضافة خادم مستقبلًا يجب أن تكون أي لوحة إدارة على الخادم بمصادقة من جهة الخادم (وليست في الواجهة)، ويمكن لوحدة جديدة أن تستهلك واجهة API عبر `Noor.Bus`/`Noor.Updater`. الوضع الحالي يغطي إدارة جهاز المستخدم محليًا.

## 8) حدود معروفة

- لا يوجد خادم: التحديث الوحيد عن بُعد هو محتوى JSON؛ أي تغيير في الكود/التصميم/الإضافات يتطلب APK جديدًا (انظر `docs/UPDATES.md`).
- `localStorage` محدود السعة (عادة ~5MB)؛ المحتوى الكبير المحمَّل عبر التحديثات يُخزَّن في IndexedDB.
- الإعدادات العامة عبر `window` مشتركة بين السكربتات (لا وحدات ES ولا bundler)، لذا التزم بتسمية `Noor.*` لتجنّب التصادم.
- اختبارات الأتمتة تُشغَّل يدويًا عبر Chrome headless/CDP (لا Playwright/Puppeteer في البيئة) وليست ضمن CI حاليًا.
- بناء APK يتطلب JDK 17 + Android SDK 34 (متوفر عبر GitHub Actions أو محليًا).
