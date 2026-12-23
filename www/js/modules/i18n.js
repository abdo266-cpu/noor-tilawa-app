/* نور التلاوة — ثنائية اللغة (عربي / English)
 * - الترجمة تعتمد على قاموس عربي→إنجليزي + أنماط للنصوص الديناميكية (أرقام/أسماء سور).
 * - نص القرآن والأذكار والتفسير العربي لا يُترجم أبدًا (data-no-i18n / قائمة الاستثناء).
 * - التبديل من الإعدادات: state.settings.lang = 'ar' | 'en' مع dir/lang على <html>.
 * - في الإنجليزية يُفعَّل MutationObserver لترجمة أي نص ديناميكي يُعاد رسمه لاحقًا.
 */
(function (global) {
  'use strict';
  const Noor = (global.Noor = global.Noor || {});

  const SURAH_EN = ['Al-Fatihah', "Al-Baqarah", "Aal-Imran", "An-Nisa", "Al-Ma'idah", "Al-An'am", "Al-A'raf", "Al-Anfal", "At-Tawbah", 'Yunus', 'Hud', 'Yusuf', "Ar-Ra'd", 'Ibrahim', 'Al-Hijr', 'An-Nahl', 'Al-Isra', 'Al-Kahf', 'Maryam', 'Taha', 'Al-Anbiya', 'Al-Hajj', "Al-Mu'minun", 'An-Nur', 'Al-Furqan', "Ash-Shu'ara", 'An-Naml', 'Al-Qasas', "Al-Ankabut", 'Ar-Rum', 'Luqman', 'As-Sajdah', 'Al-Ahzab', 'Saba', 'Fatir', "Ya-Sin", 'As-Saffat', 'Sad', 'Az-Zumar', 'Ghafir', 'Fussilat', 'Ash-Shura', 'Az-Zukhruf', 'Ad-Dukhan', 'Al-Jathiyah', 'Al-Ahqaf', 'Muhammad', 'Al-Fath', 'Al-Hujurat', 'Qaf', 'Adh-Dhariyat', 'At-Tur', 'An-Najm', 'Al-Qamar', 'Ar-Rahman', "Al-Waqi'ah", 'Al-Hadid', 'Al-Mujadila', 'Al-Hashr', 'Al-Mumtahanah', 'As-Saff', "Al-Jumu'ah", 'Al-Munafiqun', 'At-Taghabun', 'At-Talaq', 'At-Tahrim', 'Al-Mulk', 'Al-Qalam', 'Al-Haqqah', "Al-Ma'arij", 'Nuh', 'Al-Jinn', 'Al-Muzzammil', 'Al-Muddaththir', 'Al-Qiyamah', 'Al-Insan', 'Al-Mursalat', "An-Naba'", "An-Nazi'at", 'Abasa', 'At-Takwir', 'Al-Infitar', 'Al-Mutaffifin', 'Al-Inshiqaq', 'Al-Buruj', 'At-Tariq', "Al-A'la", 'Al-Ghashiyah', 'Al-Fajr', 'Al-Balad', 'Ash-Shams', 'Al-Layl', 'Ad-Duha', 'Ash-Sharh', 'At-Tin', 'Al-Alaq', 'Al-Qadr', 'Al-Bayyinah', 'Az-Zalzalah', 'Al-Adiyat', "Al-Qari'ah", 'At-Takathur', 'Al-Asr', 'Al-Humazah', 'Al-Fil', 'Quraysh', "Al-Ma'un", 'Al-Kawthar', 'Al-Kafirun', 'An-Nasr', 'Al-Masad', 'Al-Ikhlas', 'Al-Falaq', 'An-Nas'];

  /* القاموس: الأصلي (كما في الواجهة) → English */
  const EN = {
    'نور التلاوة — صدقة جارية': 'Noor Tilawa — Ongoing Charity',
    'نور التلاوة': 'Noor Tilawa',
    'صدقة جارية عن روح والدي ياسر خليل الخولي': 'An ongoing charity for the soul of my father Yasser Khalil Al-Khouly',
    'القائمة الرئيسية': 'Main menu',
    'الرئيسية': 'Home',
    'المصحف الشريف': 'The Holy Quran',
    'المصحف': 'Quran',
    'الأذكار': 'Adhkar',
    'المسبحة': 'Tasbih',
    'تعلم التجويد': 'Tajweed',
    'التجويد': 'Tajweed',
    'صدقة جارية': 'Ongoing Charity',
    'صدقة': 'Charity',
    'المزيد': 'More',
    'شارك التطبيق': 'Share the app',
    'الإعدادات': 'Settings',
    'نور التلاوة • الإصدار ٤.١': 'Noor Tilawa • Version 4.1',
    'أذكارك ووردك وتلاوتك في مكان واحد': 'Your adhkar, daily portion and recitation in one place',
    'افتح المصحف': 'Open the Quran',
    'أذكار اليوم': "Today's Adhkar",
    'الصلاة القادمة': 'Next Prayer',
    'القاهرة': 'Cairo',
    'متبقي على الأذان': 'Time left to Adhan',
    'وردك اليومي': 'Your Daily Portion',
    'إنجاز اليوم': "Today's Progress",
    '0 من 3 مهام': '0 of 3 tasks',
    'إنجاز': 'Done',
    'اختصارات': 'Shortcuts',
    'عباداتك في مكان واحد': 'Your worship in one place',
    '٦٠٤ صفحات مرقّمة': '604 numbered pages',
    'التفسير الميسّر': 'Tafsir (Simplified)',
    'التفسير الميسر': 'Tafsir (Simplified)',
    'معنى كل آية بسهولة': 'The meaning of every ayah, made easy',
    'حصن المسلم اليومي': 'Daily Hisn al-Muslim',
    'عداد ذكي بهدف': 'Smart counter with a goal',
    'دروس واختبار تفاعلي': 'Lessons & interactive quiz',
    'دعاء لوالدي رحمه الله': 'A dua for my father, may Allah have mercy on him',
    'الإذاعة القرآنية': 'Quran Radio',
    'بث مباشر على مدار الساعة': 'Live streaming around the clock',
    'بوصلة القبلة': 'Qibla Compass',
    'اتجاه الكعبة من مكانك': 'The Kaaba direction from your place',
    'خطة الختمة': 'Khatma Plan',
    'ورد يومي وتذكير وتقدّم': 'Daily portion, reminder & progress',
    'محفوظاتي، إحصائياتي، بطاقات، وتحميلات': 'Saved items, stats, cards & downloads',
    'شارك التطبيق وانشر الخير': 'Share the app and spread goodness',
    'من دلّ على خير فله مثل أجر فاعله': 'Whoever guides to good has the reward of its doer',
    'إجمالي التسبيح المحفوظ:': 'Total saved tasbih:',
    '0 تسبيحة': '0 tasbih',
    'آخر موضع قراءة': 'Last reading position',
    'سورة الفاتحة — الصفحة ١': 'Surah Al-Fatihah — Page 1',
    'استأنف القراءة من حيث توقفت.': 'Resume reading where you stopped.',
    'الجزء ١': 'Juz 1',
    'المصحف المدينة': 'Madinah Mushaf',
    'متابعة التلاوة الآن': 'Continue recitation now',
    'آية اليوم': 'Ayah of the day',
    'آية أخرى': 'Another ayah',
    'بصفحات مرقّمة': 'with numbered pages',
    'تنقّل بين ٦٠٤ صفحات كما في المصحف المطبوع، مع تفسير ميسر لكل آية، وحفظ تلقائي لموضع القراءة وعلامة مرجعية لا تُحفظ إلا بطلبك.': 'Browse 604 pages just like the printed Mushaf, with a simplified tafsir for every ayah, automatic saving of your reading position, and a bookmark that is only saved when you ask.',
    '٦٠٤': '604',
    'صفحة': 'Page',
    '١١٤': '114',
    'سورة': 'Surah',
    '٣٠': '30',
    'جزءًا': 'Juz',
    '٦٢٣٦': '6236',
    'آية': 'Ayah',
    'الانتقال إلى العلامة': 'Go to bookmark',
    'تصفّح وانتقل': 'Browse & navigate',
    'ابحث في المصحف': 'Search the Quran',
    'جاري تحميل المصحف...': 'Loading the Quran...',
    'انتقال سريع إلى سورة': 'Quick jump to a surah',
    'ابحث في السور والآيات': 'Search surahs and ayahs',
    'علامتك المرجعية': 'Your bookmark',
    'أين توقفت؟': 'Where did you stop?',
    'لا توجد علامة مرجعية محفوظة': 'No bookmark saved',
    'تُحفظ العلامة فقط عند الضغط على زر «حفظ العلامة» داخل المصحف، ولا تتغير أثناء التقليب أو القراءة. موضع آخر صفحة يُحفظ تلقائيًا بشكل منفصل لمتابعة القراءة.': 'The bookmark is saved only when you press "Save bookmark" inside the reader; it does not change while flipping pages or reading. Your last page is saved automatically and separately so you can continue reading.',
    'إزالة العلامة': 'Remove bookmark',
    'تفسير': 'Tafsir',
    '١١٤ سورة': '114 surahs',
    'اختر السورة ثم الآية ليظهر نص الآية ومعناها الميسّر، ويمكنك الانتقال إلى الآية داخل المصحف مباشرة.': 'Choose the surah and then the ayah to see its text and simplified meaning; you can jump straight to the ayah in the Mushaf.',
    'السورة': 'Surah',
    'الآية': 'Ayah',
    'جاري تحميل التفسير...': 'Loading tafsir...',
    'استماع': 'Listen',
    'تلاوة سورة': 'Recitation of Surah',
    'الفاتحة': 'Al-Fatihah',
    'بصوت مشاري العفاسي': 'Voice of Mishary Alafasy',
    'اختر أي سورة من الفهرس ثم استمع لتلاوتها': 'Choose any surah from the index and listen to its recitation',
    'تصفّح': 'Browse',
    'فهرس السور': 'Surah Index',
    'رجوع': 'Back',
    'سورة الفاتحة': 'Surah Al-Fatihah',
    'الجزء ١ • الصفحة ١ من ٦٠٤': 'Juz 1 • Page 1 of 604',
    'التفسير': 'Tafsir',
    'حفظ العلامة': 'Save bookmark',
    'الفهرس': 'Index',
    'علامة القراءة': 'Reading bookmark',
    'الحزب ١': 'Hizb 1',
    'السابقة': 'Previous',
    'من': 'of',
    'التالية': 'Next',
    'اسحب يمينًا أو يسارًا لتقليب الصفحات': 'Swipe right or left to flip pages',
    'حصن المسلم': 'Hisn al-Muslim',
    'أذكارك اليومية': 'Your Daily Adhkar',
    'أذكار الصباح والمساء وكل أبواب الأذكار، مع عدّاد ذكي يحفظ تقدمك في كل باب.': 'Morning and evening adhkar and all adhkar chapters, with a smart counter that saves your progress in each chapter.',
    'أذكار الصباح': 'Morning Adhkar',
    'أذكار المساء': 'Evening Adhkar',
    'النوم': 'Sleep',
    'الاستيقاظ من النوم': 'Waking up',
    'بعد السلام من الصلاة': 'After prayer salam',
    'الاستغفار والتوبة': 'Istighfar & repentance',
    'التسبيح والتهليل': 'Tasbih & Tahlil',
    'اختر بابًا': 'Choose a chapter',
    'بحث في كل الأبواب والأذكار': 'Search all chapters and adhkar',
    'تصفير عدادات الباب': 'Reset chapter counters',
    'المسبحة الإلكترونية': 'Electronic Tasbih',
    'سبّح واحفظ أجرك': 'Glorify Allah and preserve your reward',
    'صيغة الذكر': 'Dhikr phrase',
    'صيغة مخصصة...': 'Custom phrase...',
    'الهدف لكل دورة': 'Goal per round',
    'هدف مخصص': 'Custom goal',
    'اعتماد': 'Apply',
    'هدف مخصص:': 'Custom goal:',
    'تطبيق': 'Apply',
    'إجمالي التسبيحات المحفوظ': 'Total saved tasbih',
    'الدورات المكتملة': 'Completed rounds',
    'تصفير العداد الحالي': 'Reset current counter',
    'تصفير الإجمالي': 'Reset total',
    'اضغط للتسبيح': 'Tap to glorify',
    'أحكام التلاوة': 'Tajweed Rules',
    'دروس مبسّطة في أحكام التجويد بأمثلة ملوّنة من القرآن الكريم، مع اختبار تفاعلي يقيس فهمك خطوة بخطوة.': 'Simplified lessons in tajweed rules with colour-coded examples from the Quran, plus an interactive quiz that measures your understanding step by step.',
    '١٢': '12',
    'درسًا مبسّطًا': 'simplified lessons',
    'سؤالًا تفاعليًا': 'interactive questions',
    '٠٪': '0%',
    'أفضل نتيجة': 'Best score',
    'الدروس': 'Lessons',
    'أحكام التجويد خطوة بخطوة': 'Tajweed rules step by step',
    'اختبر نفسك': 'Test yourself',
    'اختبار التجويد': 'Tajweed Quiz',
    'أفضل نتيجة: ٠ / ١٢': 'Best score: 0 / 12',
    'صدقة جارية ودعاء': 'Ongoing charity & dua',
    'عن روح والدي ياسر خليل الخولي رحمه الله': 'For the soul of my father Yasser Khalil Al-Khouly, may Allah have mercy on him',
    'دعاء': 'Dua',
    'أدعية مباركة لوالدي رحمه الله': 'Blessed supplications for my father, may Allah have mercy on him',
    'انشر الخير': 'Spread goodness',
    'نص الرسالة': 'Message text',
    'مشاركة': 'Share',
    'واتساب': 'WhatsApp',
    'تيليجرام': 'Telegram',
    'فيسبوك': 'Facebook',
    'نسخ الرسالة': 'Copy message',
    'التفضيلات': 'Preferences',
    'خصّص تجربتك كما تريد': 'Customise your experience as you like',
    'إعدادات التطبيق': 'App Settings',
    'لغة التطبيق': 'App Language',
    'واجهة عربية أو إنجليزية — نص القرآن يبقى عربيًا': 'Arabic or English interface — Quran text stays Arabic',
    'العربية': 'العربية',
    'المظهر': 'Appearance',
    'اختر المظهر المناسب لك': 'Choose the appearance that suits you',
    'فاتح': 'Light',
    'تلقائي': 'Auto',
    'داكن': 'Dark',
    'حجم خط المصحف والأذكار': 'Quran & adhkar font size',
    'التحكم في وضوح القراءة': 'Control reading clarity',
    'أ-': 'A-',
    'أ+': 'A+',
    'صوت المسبحة': 'Tasbih sound',
    'نقرة هادئة عند التسبيح': 'A soft click when counting',
    'اهتزاز الهاتف': 'Phone vibration',
    'تنبيه خفيف عند إتمام الدورة': 'A light vibration when a round completes',
    'مواقيت الصلاة': 'Prayer Times',
    'المدينة': 'City',
    'أو استخدم موقعك الحالي': 'Or use your current location',
    'استخدم موقعي': 'Use my location',
    'طريقة الحساب': 'Calculation method',
    'الهيئة المصرية للمساحة': 'Egyptian General Authority of Survey',
    'أم القرى (مكة)': 'Umm al-Qura (Makkah)',
    'رابطة العالم الإسلامي': 'Muslim World League',
    'تنبيه الصلاة': 'Prayer alert',
    'تنبيه محلي عند دخول الوقت حتى مع إغلاق التطبيق': 'A local alert when the time enters, even with the app closed',
    'صوت الأذان (المؤذن)': 'Adhan sound (muezzin)',
    'اختر المؤذن من القائمة ثم اضغط «تجربة» لسماع الصوت': 'Choose the muezzin from the list, then press "Test" to hear the sound',
    'تجربة': 'Test',
    'تنبيه قبل الأذان': 'Alert before Adhan',
    'بدون': 'None',
    '5 دقائق': '5 minutes',
    '10 دقائق': '10 minutes',
    '15 دقيقة': '15 minutes',
    '30 دقيقة': '30 minutes',
    'تذكيرات الورد والأذكار': 'Daily Portion & Adhkar Reminders',
    'تفعيل إشعارات الهاتف': 'Enable phone notifications',
    'اسمح بالإشعارات مرة واحدة لتعمل التذكيرات بالخلفية': 'Allow notifications once so reminders work in the background',
    'تفعيل الإشعارات': 'Enable notifications',
    'تذكير بورد القرآن': 'Quran daily portion reminder',
    'إشعار يومي في الوقت الذي تختاره': 'A daily notification at the time you choose',
    'تذكير بالأذكار': 'Adhkar reminder',
    'اختر وقت تذكير يومي للصباح أو المساء': 'Choose a daily reminder time for morning or evening',
    'تذكير أذكار الصباح': 'Morning adhkar reminder',
    'إشعار محلي يومي في الوقت الذي تختاره لقراءة أذكار الصباح': 'A daily local notification at your chosen time to read morning adhkar',
    'تذكير أذكار المساء': 'Evening adhkar reminder',
    'إشعار محلي يومي في الوقت الذي تختاره لقراءة أذكار المساء': 'A daily local notification at your chosen time to read evening adhkar',
    'تظهر الإشعارات حتى عند إغلاق التطبيق بعد السماح بها من أندرويد. قد يتطلب ضبط وقتها السماح بالمنبهات الدقيقة في إعدادات الجهاز.': 'Notifications appear even when the app is closed after you allow them on Android. Setting exact times may require allowing exact alarms in device settings.',
    'البيانات': 'Data',
    'تحديث المصحف والأذكار': 'Refresh Quran & adhkar',
    'إعادة تحميلهما من المصدر': 'Reload them from the source',
    'تحديث': 'Refresh',
    'إعادة ضبط الإعدادات والعدادات': 'Reset settings & counters',
    'يرجّع كل شيء كما كان': 'Restores everything to defaults',
    'إعادة ضبط': 'Reset',
    'تواصل بنا': 'Contact Us',
    'اتصل بنا': 'Call us',
    'شارك التطبيق مع أحبابك': 'Share the app with your loved ones',
    'واتساب، تيليجرام، فيسبوك أو نسخ الرسالة': 'WhatsApp, Telegram, Facebook or copy the message',
    'معلومات عنا': 'About Us',
    'من نحن': 'About Us',
    'قصة هذا العمل وسبب إنشائه': 'The story of this work and why it was made',
    'انتقل إلى صفحة': 'Go to page',
    'انتقال': 'Go',
    'تفسير الصفحة': 'Page tafsir',
    'صفحة ١': 'Page 1',
    'شرح تفصيلي للآية': 'Detailed explanation of the ayah',
    'المصحف': 'Quran',
    'الرئيسية': 'Home',
    'المزيد — خدمات إضافية': 'More — Extra Services',
    'خدمات إضافية': 'Extra services',
    'بث مباشر': 'Live stream',
    'المحطة الحالية': 'Current station',
    'لم يتم اختيار محطة': 'No station selected',
    'اختر إذاعة من القائمة وابدأ الاستماع': 'Choose a radio station from the list and start listening',
    'تشغيل': 'Play',
    'إيقاف': 'Stop',
    'القائمة': 'List',
    'اختر إذاعة': 'Choose a station',
    'إذاعات القرآن الكريم': 'Quran Radio Stations',
    'تلاوات وقُرّاء': 'Recitations & Reciters',
    'تفسير وعلوم': 'Tafsir & Sciences',
    'أذكار وسكينة': 'Adhkar & Tranquility',
    'جاري الاتصال بالمحطة...': 'Connecting to the station...',
    'تم التشغيل': 'Playing',
    'توقف مؤقتًا': 'Paused',
    'تعذر التشغيل': 'Playback failed',
    'لا يوجد اتصال بالإنترنت. تحتاج اتصالًا لتشغيل الإذاعة، وباقي التطبيق يعمل بدون إنترنت.': 'No internet connection. You need a connection to play the radio; the rest of the app works offline.',
    'تعذر الاتصال بالمحطة. تأكد من الاتصال بالإنترنت ثم أعد المحاولة.': 'Could not connect to the station. Check your internet connection and try again.',
    'اتجاه الكعبة': 'Qibla direction',
    'حدّد اتجاه القبلة من مكانك. تعمل البوصلة بمستشعر الجهاز، وإن لم يتوفر المستشعر نعرض لك زاوية القبلة من الشمال.': 'Find the qibla direction from your place. The compass uses your device sensor; if no sensor is available we show the qibla angle from North.',
    'اتجاه القبلة': 'Qibla direction',
    'جاري تحديد موقعك...': 'Locating you...',
    'تحديث الموقع': 'Refresh location',
    'استخدم موقعي الحالي (GPS)': 'Use my current location (GPS)',
    'وجّه أعلى الهاتف نحو الشمال ثم أدر الجهاز حتى يشير السهم إلى الكعبة. إن لم يدعم جهازك البوصلة فاتبع الزاوية المكتوبة بالنسبة إلى الشمال.': 'Point the top of the phone toward North, then rotate the device until the arrow points to the Kaaba. If your device has no compass, follow the written angle relative to North.',
    'جاري تجهيز البوصلة...': 'Preparing the compass...',
    'جهازك لا يدعم البوصلة.': 'Your device does not support the compass.',
    'لا يوجد مستشعر اتجاه — اتبع الزاوية من الشمال.': 'No direction sensor — follow the angle from North.',
    'تم تحديد اتجاه القبلة': 'Qibla direction determined',
    'تعذر تحديد موقعك. اسمح بالوصول للموقع أو اختر مدينتك من إعدادات مواقيت الصلاة.': 'Could not determine your location. Allow location access or choose your city in Prayer Times settings.',
    'الإذن بالوصول للموقع مرفوض. فعّله من إعدادات المتصفح أو الجهاز ثم أعد المحاولة.': 'Location permission was denied. Enable it from browser or device settings and try again.',
    'خدمة الموقع غير متاحة على هذا الجهاز. يمكنك اختيار مدينة من إعدادات مواقيت الصلاة.': 'Location service is unavailable on this device. You can choose a city in Prayer Times settings.',
    'انتهت مهلة تحديد الموقع. حاول مرة أخرى.': 'Location request timed out. Please try again.',
    'ورد يومي': 'Daily portion',
    'اختر مدة الختمة (٣٠ أو ٦٠ يومًا أو أكثر)، وسنحسب لك وردًا يوميًا من الصفحات ونتابع معك التقدّم مع تذكير يومي محلي.': 'Choose the khatma duration (30 or 60 days or more); we will calculate your daily page portion, track your progress and give you a daily local reminder.',
    'ابدأ خطة': 'Start a plan',
    'كم يومًا تريد أن تختم القرآن؟': 'In how many days would you like to finish the Quran?',
    'يومًا — ٢٠ صفحة يوميًا': 'days — 20 pages daily',
    'يومًا — ١١ صفحة يوميًا': 'days — 11 pages daily',
    'يومًا — ٧ صفحات يوميًا': 'days — 7 pages daily',
    'أو عدد أيام مخصص (٧ إلى ٣٦٥)': 'Or a custom number of days (7 to 365)',
    'مثال: 45': 'e.g. 45',
    'ابدأ الخطة': 'Start the plan',
    'تذكير الورد اليومي': 'Daily portion reminder',
    'تذكير يومي بودّ الختمة': 'Daily khatma portion reminder',
    'إشعار محلي في الوقت الذي تختاره مع تقدّمك اليومي': 'A local notification at your chosen time with your daily progress',
    'أتممت الختمة': 'You completed the khatma',
    'ابدأ خطة جديدة': 'Start a new plan',
    'إلغاء الخطة': 'Cancel plan',
    'خطة الختمة النشطة': 'Active khatma plan',
    'آيات وملاحظات': 'Ayahs & notes',
    'احفظ أي آية من المصحف أو من لوحة التفسير، أضف ملاحظتك وتدبرك عليها، وارجع إليها في أي وقت.': 'Save any ayah from the Mushaf or the tafsir panel, add your note or reflection, and return to it anytime.',
    'حفظ سريع': 'Quick save',
    'احفظ آية مع ملاحظتك': 'Save an ayah with your note',
    'ملاحظتك (اختياري)': 'Your note (optional)',
    'اكتب تدبرك أو ملاحظتك على الآية': 'Write your reflection or note on the ayah',
    'احفظ الآية': 'Save ayah',
    'رحلة القرآن': 'Your journey with the Quran',
    'رحلتك مع القرآن': 'Your journey with the Quran',
    'تابع عدد الآيات التي قرأتها، والأيام المتواصلة على التلاوة، وعدد الختمات التي أتممتها — كل البيانات محفوظة على جهازك فقط.': 'Track the number of ayahs you have read, your consecutive days of recitation, and the khatmas you have completed — all data is stored on your device only.',
    'آخر ٧ أيام': 'Last 7 days',
    'الآيات المقروءة يوميًا': 'Ayahs read per day',
    'الآيات المقروءة': 'Ayahs read',
    'الأيام المتواصلة': 'Consecutive days',
    'الختمات المكتملة': 'Completed khatmas',
    'الصفحات المقروءة': 'Pages read',
    'يوم': 'days',
    'أفضل سلسلة': 'Best streak',
    'استماع بدون إنترنت': 'Listen offline',
    'حمّل السور التي تحب الاستماع إليها بصوت القارئ الذي تختاره، ثم شغّلها في أي وقت دون اتصال بالإنترنت.': 'Download the surahs you love in the voice of your chosen reciter, then play them anytime without internet.',
    'تحميل': 'Download',
    'حمّل سورة للاستماع بدون إنترنت': 'Download a surah to listen offline',
    'القارئ': 'Reciter',
    'تُحفظ الملفات داخل التطبيق على جهازك وتعمل دون اتصال، ويمكنك حذفها في أي وقت.': 'Files are stored inside the app on your device, work offline, and can be deleted anytime.',
    'المحمّلة': 'Downloaded',
    'السور المحفوظة للاستماع': 'Saved surahs for listening',
    'تنزيل': 'Download',
    'حذف': 'Delete',
    'صورة أنيقة': 'An elegant image',
    'أنشئ صورة جميلة لآية أو ذكر أو دعاء بهوية «أرجوان ملكي» وشاركها مع أحبابك. تُنشأ الصورة داخل جهازك بدون إنترنت.': 'Create a beautiful image of an ayah, dhikr or dua in the Royal Orchid identity and share it with your loved ones. The image is generated on your device, offline.',
    'المصدر': 'Source',
    'من محفوظاتي': 'From my saved items',
    'آية من المصحف': 'An ayah from the Mushaf',
    'ذكر أو دعاء': 'Dhikr or dua',
    'التصميم': 'Theme',
    'أرجوان ملكي': 'Royal Orchid',
    'ليل ملكي': 'Royal Night',
    'وردي زاهي': 'Vibrant Rose',
    'تنزيل الصورة': 'Download image',
    'تُنشأ الصورة داخل جهازك بدون إنترنت، ويمكنك تنزيلها أو مشاركتها عبر تطبيقات جهازك.': 'The image is generated on your device offline; you can download it or share it through your device apps.',
    'تم تنزيل الصورة': 'Image downloaded',
    'تم حفظ الآية': 'Ayah saved',
    'محفوظة مسبقًا': 'Already saved',
    'تم حفظ الملاحظة': 'Note saved',
    'تم حذف الآية': 'Ayah removed',
    'تم حذف الملف': 'File deleted',
    'تم إلغاء الخطة': 'Plan cancelled',
    'تم بدء الخطة': 'Plan started',
    'تم حفظ الصورة': 'Image saved',
    'هذه الآية غير محفوظة بعد': 'This ayah is not saved yet',
    'لا توجد محفوظات بعد. اضغط على أي آية في المصحف أو استخدم نموذج الحفظ السريع.': 'No saved items yet. Tap any ayah in the Mushaf or use the quick save form.',
    'لا توجد محفوظات بعد.': 'No saved items yet.',
    'لا توجد سور محمّلة بعد. اختر القارئ والسورة ثم اضغط «تحميل».': 'No downloaded surahs yet. Choose a reciter and a surah, then press "Download".',
    'لا توجد خطة نشطة حاليًا. اختر المدة وابدأ الخطة.': 'No active plan. Choose a duration and start the plan.',
    'إضافة ملاحظة...': 'Add a note...',
    'اقرأ في المصحف': 'Read in the Mushaf',
    'بطاقة مشاركة': 'Share card',
    'حفظ الملاحظة': 'Save note',
    'أضف للمحفوظات': 'Save ayah',
    'إغلاق': 'Close',
    'آية': 'Ayah',
    'الملاحظة': 'Note',
    'تشغيل السورة': 'Play surah',
    'إيقاف التشغيل': 'Stop playback',
    'تحميل وإعادة': 'Download again',
    'تعذر التحميل — تحقق من الاتصال بالإنترنت': 'Download failed — check your internet connection',
    'لا يوجد اتصال بالإنترنت لتحميل التلاوة': 'No internet connection to download the recitation',
    'هذه السورة محمّلة بالفعل': 'This surah is already downloaded',
    'تعذر الوصول إلى التخزين على الجهاز': 'Could not access device storage',
    'اختر ذكرًا': 'Choose a dhikr',
    /* --- عناوين ونصوص الصفحات الجديدة والإعدادات --- */
    'خصّص تجربتك في نور التلاوة': 'Personalize your Noor Tilawa experience',
    'رفيقك اليومي للقرآن والذكر والدعاء': 'Your daily companion for Quran, dhikr and dua',
    'محفوظاتي': 'My Saved Items',
    'آيات حفظتها وملاحظاتك عليها': 'Ayahs you saved along with your notes',
    'آيات وملاحظاتك الخاصة': 'Your saved ayahs and notes',
    'إحصائياتي': 'My Statistics',
    'تقدّمك في القراءة والذكر والختمات': 'Your reading, dhikr and khatma progress',
    'آياتك وأيامك وختماتك': 'Your ayahs, days and khatmas',
    'التلاوات أوفلاين': 'Offline Recitations',
    'حمّل السور واستمع بدون إنترنت': 'Download surahs and listen offline',
    'تحميل السور والاستماع بدون نت': 'Download surahs and listen offline',
    'بطاقات المشاركة': 'Share Cards',
    'أنشئ بطاقة أنيقة لآية أو ذكر وشاركها': 'Create an elegant card for an ayah or dhikr and share it',
    'صورة أنيقة لآية أو ذكر': 'A beautiful image of an ayah or dhikr',
    'بث مباشر للقرآن والتلاوات': 'Live streaming of Quran and recitations',
    'إذاعات القرآن الكريم والتلاوات والأذكار تبث على مدار الساعة. تحتاج اتصالًا بالإنترنت فقط، وباقي التطبيق يعمل بدونها.': 'Quran, recitation and adhkar stations stream around the clock. They only need an internet connection; the rest of the app works without it.',
    'الإذاعة القرآنية، بوصلة القبلة، خطة الختمة، المحفوظات والملاحظات، الإحصائيات، التلاوات أوفلاين، وبطاقات المشاركة — كلها على هوية «أرجوان ملكي».': 'Quran Radio, Qibla Compass, Khatma Plan, Saved items & notes, Statistics, Offline recitations and Share cards — all in the Royal Orchid identity.',
    'الإعدادات واللغة': 'Settings & Language',
    'عربي / English وإشعارات': 'Arabic / English & notifications',
    'موقعي الحالي (GPS)': 'My current location (GPS)',
    'الصفحة': 'Page',
    /* --- مركز النظام --- */
    'التحديثات والنظام': 'Updates & System',
    'إصدار التطبيق الحالي': 'Current app version',
    'نور التلاوة • تحديثات المحتوى لا تحتاج إعادة تثبيت': 'Noor Tilawa • Content updates need no reinstall',
    'تحديث المحتوى المثبّت': 'Installed content update',
    'لا يوجد تحديث محتوى مثبّت': 'No content update installed',
    'لا يوجد تحديث محتوى مثبّت — يُستخدم المحتوى الأساسي المضمّن': 'No content update installed — bundled base content is used',
    'تراجع': 'Roll back',
    'لم يتم الفحص بعد': 'Not checked yet',
    'إعادة تشغيل': 'Restart',
    'فحص الآن': 'Check now',
    'النسخ الاحتياطي والاستعادة': 'Backup & Restore',
    'تصدير بياناتك': 'Export your data',
    'ملف JSON يحتوي إعداداتك وعلاماتك وعداداتك': 'A JSON file containing your settings, bookmarks and counters',
    'تصدير': 'Export',
    'استيراد نسخة احتياطية': 'Import a backup',
    'يُستبدل الحالي بعد التحقق من الملف وترقيته': 'Replaces current data after validating and upgrading the file',
    'استيراد': 'Import',
    'استعادة آخر نسخة محلية': 'Restore latest local backup',
    'تُحفظ تلقائيًا قبل أي ترقية للبيانات': 'Saved automatically before any data upgrade',
    'استعادة': 'Restore',
    'التشخيص وسجل الأخطاء': 'Diagnostics & Error Log',
    'استهلاك التخزين المحلي': 'Local storage usage',
    'قاعدة البيانات المحلية (الحالة)': 'Local database (state)',
    'آخر الأخطاء المسجلة': 'Latest logged errors',
    'تُحفظ محليًا فقط ولا تُرسل لأي جهة': 'Kept locally only and never sent anywhere',
    'مسح السجل': 'Clear log',
    'الميزات والأقسام': 'Features & Sections',
    'لا توجد ميزات قابلة للتفعيل': 'No features available to toggle',
    'ظاهرة في التطبيق': 'Shown in the app',
    'معطّلة ومخفية من التنقل': 'Disabled and hidden from navigation',
    'لا توجد أخطاء مسجلة — كل شيء يعمل بشكل طبيعي': 'No logged errors — everything works normally',
    'لا توجد نسخ محلية بعد': 'No local backups yet',
    'إصدار جديد من التطبيق متوفر': 'A new app version is available',
    'فتح صفحة تنزيل الإصدار الجديد': 'Open the new version download page',
    'التنزيل والتثبيت يتم عبر نظام أندرويد مع الحفاظ على بياناتك وإعداداتك.': 'Download and installation happen through Android while keeping your data and settings.',
    'تحديث محتوى متوفر (بدون إعادة تثبيت)': 'A content update is available (no reinstall needed)',
    'تنزيل وتثبيت تحديث المحتوى': 'Download & install content update',
    'جاري الفحص...': 'Checking...',
    'أنت على أحدث إصدار': 'You are on the latest version',
    'توجد تحديثات متاحة': 'Updates are available',
    'تعذر فحص التحديثات': 'Could not check for updates',
    'فحص التحديثات غير مفعّل (لم يُضبط خادم التحديثات بعد)': 'Update check is disabled (no update server configured yet)',
    'جاري التنزيل والتحقق من سلامة الملفات...': 'Downloading and verifying file integrity...',
    'تعذر تثبيت التحديث': 'Could not install the update',
    'تعذر تثبيت تحديث المحتوى': 'Could not install the content update',
    'تم التراجع عن آخر تحديث محتوى': 'Last content update was rolled back',
    'تعذر التراجع': 'Could not roll back',
    'تم تجهيز ملف النسخة الاحتياطية': 'Backup file is ready',
    'تعذر تجهيز النسخة الاحتياطية على هذا الجهاز': 'Could not prepare the backup on this device',
    'تمت استعادة النسخة الاحتياطية': 'Backup restored',
    'ملف غير صالح': 'Invalid file',
    'ملف النسخة الاحتياطية غير صالح': 'Invalid backup file',
    'تعذر قراءة الملف': 'Could not read the file',
    'لا توجد نسخة محلية للاستعادة': 'No local backup to restore',
    'تم مسح سجل الأخطاء': 'Error log cleared',
    'يدوية': 'Manual',
    'Developed by Eng. Abdulrahman Yasser Al-Khouly': 'Developed by Eng. Abdulrahman Yasser Al-Khouly',
    /* --- عناوين الصفحات الفرعية --- */
    'اقرأ صفحات المصحف المرقّمة كما في المصحف الحقيقي': 'Read the numbered Mushaf pages just like the printed Mushaf',
    'حصن المسلم وأذكار اليوم والليلة': 'Hisn al-Muslim and the adhkar of day and night',
    'سبّح واحتسب وواصل ذكرك': 'Glorify, seek reward and keep your dhikr going',
    'أحكام التلاوة وتمارين تفاعلية': 'Tajweed rules and interactive exercises',
    'دعاء وذكر يبقى أثره بعد الرحيل': 'A dua and dhikr whose impact lives on',
    'المشاركة': 'Share',
    'انشر الخير وشارك التطبيق مع أحبابك': 'Spread the good and share the app with your loved ones',
    'خدمات إضافية تجمعها في مكان واحد': 'Extra services gathered in one place',
    'بث مباشر لإذاعات القرآن والتلاوات': 'Live streaming of Quran and recitation stations',
    'اتجاه الكعبة المشرفة من مكانك': 'The direction of the Holy Kaaba from where you are',
    'ورد يومي وتقدّم يوصلك لختم القرآن': 'A daily portion and progress that leads you to finish the Quran'
  };

  /* صيغة الذكر/الدعاء (تبقى عربية في البطاقات) */
  const DHIKR_LIST = [
    { id: 'subhan', ar: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ', src: 'من أذكار المسلم' },
    { id: 'tahlil', ar: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ', src: 'من أذكار المسلم' },
    { id: 'istighfar', ar: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ وَأَتُوبُ إِلَيْهِ', src: 'من أذكار المسلم' },
    { id: 'hasbala', ar: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', src: 'كنز من كنوز الجنة' },
    { id: 'salawat', ar: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ', src: 'من أذكار المسلم' },
    { id: 'hawqala', ar: 'حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ', src: 'من أذكار الصباح والمساء' },
    { id: 'rabbana', ar: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ', src: 'سورة البقرة — الآية ٢٠١' }
  ];

  const SKIP_SELECTOR = 'script, style, noscript, textarea, #mushaf-text, #tafsir-body .tafsir-text, #tafsir-body .tafsir-ayah, #tafsir-view .tafsir-text, #tafsir-view .tafsir-ayah, #tafsir-panel .tafsir-text, #tafsir-panel .tafsir-ayah, .featured-arabic, .mushaf-basmala, .quran-text, .ayah-text, [data-no-i18n], .lang-opt, #radio-now-name[data-station], .dhikr-arabic, .saved-ayah-text, .card-canvas, #share-preview';

  const ATTRS = ['placeholder', 'aria-label', 'title'];
  const origText = new Map(); // TextNode -> original Arabic string
  const origAttr = new WeakMap(); // Element -> { attr: original }
  let observer = null;
  let applying = false;
  let pendingApply = new Set();
  let rafId = 0;

  function lang() {
    try { const st = (typeof state !== 'undefined' && state) ? state : global.state; return st && st.settings && st.settings.lang === 'en' ? 'en' : 'ar'; } catch { return 'ar'; }
  }
  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function latDigits(s) {
    return String(s == null ? '' : s)
      .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
      .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
  }
  function hasArabic(s) { return /[\u0600-\u06FF]/.test(s); }

  function surahEn(x) {
    if (typeof x === 'number') return SURAH_EN[x - 1] || ('Surah ' + x);
    const n = norm(x).replace(/^سورة\s+/, '');
    try {
      const list = (typeof SURAHS !== 'undefined' && SURAHS) ? SURAHS : (global.SURAHS || []);
      const su = list.find((s) => norm(s.name) === n || norm(s.name) === n.replace(/^ال/, ''));
      if (su) return SURAH_EN[Number(su.id) - 1] || su.name;
    } catch {}
    return n;
  }
  function typeEn(t) { const v = norm(t); if (v === 'مكية') return 'Meccan'; if (v === 'مدنية') return 'Medinan'; return v; }

  function translateSurahTitle(part) {
    // "سورة كذا • سورة كذا"
    return String(part).split('•').map((p) => {
      const t = norm(p);
      const m = t.match(/^سورة\s+(.+)$/);
      return m ? 'Surah ' + surahEn(m[1]) : t;
    }).join(' • ');
  }

  /* أنماط النصوص الديناميكية (تُطبق على النص بعد تحويل الأرقام إلى لاتينية) */
  function translateDynamic(raw) {
    const s = norm(latDigits(raw)).replace(/\u066A/g, '%');
    let m;
    if ((m = s.match(/^سورة (.+?) — الصفحة (\d+)$/))) return `Surah ${surahEn(m[1])} — Page ${m[2]}`;
    if ((m = s.match(/^سورة (.+?) — الآية (\d+) • الصفحة (\d+)$/))) return `Surah ${surahEn(m[1])}, Ayah ${m[2]} • Page ${m[3]}`;
    if ((m = s.match(/^سورة (.+?) — الآية (\d+) • صفحة (\d+)$/))) return `Surah ${surahEn(m[1])}, Ayah ${m[2]} • Page ${m[3]}`;
    if ((m = s.match(/^سورة (.+?) — الآية (\d+)$/))) return `Surah ${surahEn(m[1])}, Ayah ${m[2]}`;
    if ((m = s.match(/^سورة (.+)$/))) {
      if (/•/.test(m[1])) return translateSurahTitle(s);
      return 'Surah ' + surahEn(m[1]);
    }
    if ((m = s.match(/^صفحة (\d+) • (.+)$/))) return `Page ${m[1]} • ${translateSurahTitle(m[2])}`;
    if ((m = s.match(/^الجزء (\d+) • الصفحة (\d+) من (\d+)$/))) return `Juz ${m[1]} • Page ${m[2]} of ${m[3]}`;
    if ((m = s.match(/^الجزء (\d+)$/))) return `Juz ${m[1]}`;
    if ((m = s.match(/^الحزب (\d+)$/))) return `Hizb ${m[1]}`;
    if ((m = s.match(/^الصفحة (\d+) من (\d+)$/))) return `Page ${m[1]} of ${m[2]}`;
    if ((m = s.match(/^صفحة (\d+)$/))) return `Page ${m[1]}`;
    if ((m = s.match(/^(\d+) صفحة$/))) return `${m[1]} pages`;
    if ((m = s.match(/^(\d+) من (\d+) مهام$/))) return `${m[1]} of ${m[2]} tasks`;
    if ((m = s.match(/^(\d+) تسبيحة$/))) return `${m[1]} tasbih`;
    if ((m = s.match(/^(\d+)٪$/))) return `${m[1]}%`;
    if ((m = s.match(/^(\d+)%$/))) return `${m[1]}%`;
    if ((m = s.match(/^آية مختارة للتدبر \((\d+) \/ (\d+)\)$/))) return `Selected reflection ayah (${m[1]} / ${m[2]})`;
    if ((m = s.match(/^متابعة القراءة — صفحة (\d+)$/))) return `Continue reading — Page ${m[1]}`;
    if ((m = s.match(/^(\d+)\. سورة (.+?) \((\d+) آيات\)$/))) return `${m[1]}. Surah ${surahEn(m[2])} (${m[3]} verses)`;
    if ((m = s.match(/^(\d+)\. سورة (.+?) \((\d+) آية\)$/))) return `${m[1]}. Surah ${surahEn(m[2])} (${m[3]} verses)`;
    if ((m = s.match(/^تعذر الفحص: (.+)$/))) return `Update check failed: ${m[1]}`;
    if ((m = s.match(/^أنت على أحدث إصدار • آخر فحص: (.+)$/))) return `You are on the latest version • Last check: ${m[1]}`;
    if ((m = s.match(/^يشمل (\d+) ملفات محتوى — يُتحقق من سلامتها قبل التثبيت، ويمكن التراجع في أي وقت\.$/))) return `Includes ${m[1]} content files — verified before installation, and you can roll back anytime.`;
    if ((m = s.match(/^([\d.]+) م\.ب$/))) return `${m[1]} MB`;
    if ((m = s.match(/^([\d.]+) ك\.ب$/))) return `${m[1]} KB`;
    if ((m = s.match(/^schema v(\d+) • (\d+) نسخة$/))) return `schema v${m[1]} • ${m[2]} backups`;
    if ((m = s.match(/^آخر نسخة: (.+) \((.+)\)$/))) return `Latest backup: ${EN[m[2]] || m[2]} (${m[1]})`;
    if ((m = s.match(/^الإصدار (.+) • (\d+) ملفات محدثة( \(بعد تراجع\))?$/))) return `Version ${m[1]} • ${m[2]} updated files${m[3] ? ' (after rollback)' : ''}`;
    if ((m = s.match(/^تم تثبيت تحديث المحتوى (.+)$/))) return `Content update ${m[1]} installed`;
    if ((m = s.match(/^تم تثبيت المحتوى (.+) والتحقق منه — اضغط «إعادة تشغيل» لتطبيقه$/))) return `Content ${m[1]} installed and verified — press "Restart" to apply it`;
    if ((m = s.match(/^تعذرت استعادة النسخة: ?(.*)$/))) return `Could not restore backup${m[1] ? ': ' + m[1] : ''}`;
    if ((m = s.match(/^تم تفعيل (.+)$/))) return `Enabled ${EN[m[1]] || m[1]}`;
    if ((m = s.match(/^تم تعطيل (.+)$/))) return `Disabled ${EN[m[1]] || m[1]}`;
    if (/^[٠-٩۰-۹\s\u066B\u066C]+$/.test(s)) return latDigits(s).trim();
    if ((m = s.match(/^(مكية|مدنية) • (\d+) آيات • صفحة (\d+)$/))) return `${typeEn(m[1])} • ${m[2]} verses • Page ${m[3]}`;
    if ((m = s.match(/^(مكية|مدنية) • (\d+) آيات$/))) return `${typeEn(m[1])} • ${m[2]} verses`;
    if ((m = s.match(/^(\d+) آيات$/))) return `${m[1]} verses`;
    if ((m = s.match(/^آخر موضع قراءة محفوظ تلقائياً \((.+)\) — الآية (\d+)\.$/))) return `Last reading position saved automatically (${typeEn(m[1])}) — Ayah ${m[2]}.`;
    if ((m = s.match(/^السور المطابقة \((\d+)\)$/))) return `Matching surahs (${m[1]})`;
    if ((m = s.match(/^نتائج الآيات في المصحف \((\d+)\)$/))) return `Ayah results in the Quran (${m[1]})`;
    if ((m = s.match(/^لا توجد سور أو آيات مطابقة لـ "(.+)"\.$/))) return `No matching surahs or ayahs for "${m[1]}".`;
    if ((m = s.match(/^لا توجد سور مطابقة\.$/))) return 'No matching surahs.';
    if ((m = s.match(/^أفضل نتيجة: (\d+) \/ (\d+)$/))) return `Best score: ${m[1]} / ${m[2]}`;
    if ((m = s.match(/^هدف مخصص: (\d+)$/))) return `Custom goal: ${m[1]}`;
    if ((m = s.match(/^تم حفظ العلامة المرجعية عند الصفحة (\d+)$/))) return `Bookmark saved at page ${m[1]}`;
    if ((m = s.match(/^تم الانتقال إلى سورة (.+?) — الآية (\d+)$/))) return `Jumped to Surah ${surahEn(m[1])}, Ayah ${m[2]}`;
    if ((m = s.match(/^أدخل رقم صفحة من 1 إلى (\d+)$/))) return `Enter a page number from 1 to ${m[1]}`;
    if ((m = s.match(/^سورة (.+?) — الآية (\d+)$/))) return `Surah ${surahEn(m[1])}, Ayah ${m[2]}`;
    if ((m = s.match(/^آية (\d+)$/))) return `Ayah ${m[1]}`;
    if ((m = s.match(/^الآية (\d+)$/))) return `Ayah ${m[1]}`;
    if ((m = s.match(/^(\d+) من (\d+)$/))) return `${m[1]} of ${m[2]}`;
    if ((m = s.match(/^(\d+) \/ (\d+)$/))) return `${m[1]} / ${m[2]}`;
    // نصوص بلا حروف عربية (أرقام فقط) → تحويل الأرقام
    if (!hasArabic(s) && s !== norm(raw)) return s;
    return null;
  }

  function translate(s) {
    const n = norm(s);
    if (!n) return null;
    if (Object.prototype.hasOwnProperty.call(EN, n)) return EN[n];
    return translateDynamic(n);
  }

  function skipParent(node) {
    try {
      const el = node.nodeType === 1 ? node : node.parentElement;
      if (!el) return true;
      if (el.closest && el.closest('[dir="ltr"] .lang-opt, .lang-opt, [data-no-i18n]')) {
        // .lang-opt يُستثنى عبر SKIP_SELECTOR
      }
      return Boolean(el.closest && el.closest(SKIP_SELECTOR));
    } catch { return false; }
  }

  function applyTextNode(node) {
    if (!node || node.nodeType !== 3) return;
    const raw = node.nodeValue;
    if (!raw || !raw.trim()) return;
    if (skipParent(node)) return;
    let base = raw;
    if (origText.has(node)) base = origText.get(node);
    let out = translate(base);
    if (out === 'Noor Tilawa' && node.parentElement && node.parentElement.id === 'page-title') out = 'Home';
    if (out == null || out === base) return;
    const lead = raw.match(/^\s*/)[0];
    const trail = raw.match(/\s*$/)[0];
    if (!origText.has(node)) origText.set(node, raw);
    const next = lead + out + trail;
    if (node.nodeValue !== next) node.nodeValue = next;
  }

  function applyAttrs(el) {
    if (!el || el.nodeType !== 1) return;
    if (el.closest && el.closest(SKIP_SELECTOR)) return;
    let map = origAttr.get(el);
    for (const a of ATTRS) {
      if (!el.hasAttribute(a)) continue;
      const cur = el.getAttribute(a);
      if (!cur || !cur.trim()) continue;
      const base = map && map[a] != null ? map[a] : cur;
      const out = translate(base);
      if (out == null || out === base) continue;
      if (!map) { map = {}; origAttr.set(el, map); }
      if (map[a] == null) map[a] = cur;
      if (cur !== out) el.setAttribute(a, out);
    }
  }

  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { applyTextNode(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 11 && root.nodeType !== 9) return;
    const doc = root.ownerDocument || document;
    const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode(node) {
        if (node.nodeType === 1) {
          if (node.matches && node.matches(SKIP_SELECTOR)) return NodeFilter.FILTER_REJECT;
          applyAttrs(node);
          return NodeFilter.FILTER_SKIP;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    let cur;
    while ((cur = walker.nextNode())) applyTextNode(cur);
    if (root.nodeType === 1) applyAttrs(root);
  }

  function apply(root) {
    if (lang() !== 'en') return;
    if (applying) return;
    applying = true;
    try { walk(root || document.body); } catch (err) { try { console.warn('[Noor] i18n apply:', err); } catch {} }
    finally { applying = false; }
  }

  function restoreAll() {
    for (const [node, orig] of origText.entries()) {
      try { if (node && node.nodeType === 3) node.nodeValue = orig; } catch {}
    }
    origText.clear();
    // السمات: نعيدها بالمرور على العناصر المخزّنة (WeakMap غير قابل للتعداد) → نعالج السمات المعروفة في الشجرة
    try {
      document.querySelectorAll('[placeholder], [aria-label], [title]').forEach((el) => {
        const map = origAttr.get(el);
        if (!map) return;
        for (const a of Object.keys(map)) { try { el.setAttribute(a, map[a]); } catch {} }
      });
    } catch {}
  }

  function flush() {
    rafId = 0;
    if (lang() !== 'en') { pendingApply.clear(); return; }
    applying = true;
    try {
      pendingApply.forEach((node) => {
        try {
          if (!node || !node.isConnected) return;
          if (node.nodeType === 3) applyTextNode(node);
          else walk(node);
        } catch {}
      });
    } finally { applying = false; pendingApply.clear(); }
  }
  function schedule(node) {
    if (lang() !== 'en' || applying) return;
    pendingApply.add(node);
    if (!rafId) rafId = requestAnimationFrame(flush);
  }

  function startObserver() {
    if (observer) return;
    try {
      observer = new MutationObserver((records) => {
        if (lang() !== 'en' || applying) return;
        for (const r of records) {
          if (r.type === 'childList') {
            r.addedNodes.forEach((n) => { if (n.nodeType === 3 || n.nodeType === 1) schedule(n); });
          } else if (r.type === 'characterData' && r.target) {
            schedule(r.target);
          } else if (r.type === 'attributes' && r.target) {
            schedule(r.target);
          }
        }
      });
      observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    } catch {}
  }
  function stopObserver() { try { if (observer) observer.disconnect(); } catch {} observer = null; }

  function updateHtmlLang(l) {
    const html = document.documentElement;
    html.setAttribute('lang', l === 'en' ? 'en' : 'ar');
    html.setAttribute('dir', l === 'en' ? 'ltr' : 'rtl');
    document.body.classList.toggle('lang-en', l === 'en');
    try { document.title = l === 'en' ? 'Noor Tilawa — Ongoing Charity' : 'نور التلاوة — صدقة جارية'; } catch {}
  }

  function updateLangButtons(l) {
    document.querySelectorAll('[data-lang-opt]').forEach((b) => b.classList.toggle('is-active', b.dataset.langOpt === l));
  }

  function rerenderDynamic() {
    const safe = (fn) => { try { if (typeof fn === 'function') fn(); } catch {} };
    safe(global.renderHome);
    safe(global.renderQuran);
    safe(global.renderAdhkar);
    safe(global.renderTasbih);
    safe(global.renderTajweed);
    safe(global.syncSettingsUI);
    safe(global.renderPrayer);
    safe(global.renderShare);
    try { if (global.Noor && Noor.SystemCenter && Noor.SystemCenter.refresh) Noor.SystemCenter.refresh(); } catch {}
    try { if (global.NoorExtras && NoorExtras.onLanguageChange) NoorExtras.onLanguageChange(); } catch {}
    try { if (global.NoorRadio && NoorRadio.render) NoorRadio.render(); } catch {}
    try { if (global.NoorQibla && NoorQibla.onLanguageChange) NoorQibla.onLanguageChange(); } catch {}
    try { if (typeof IS_READER_OPEN !== 'function' && typeof renderMushafPage === 'function' && typeof isReaderOpen === 'function' && isReaderOpen()) { /* noop */ } } catch {}
  }

  function setLang(next) {
    const l = next === 'en' ? 'en' : 'ar';
    try {
      const st = (typeof state !== 'undefined' && state) ? state : global.state;
      if (st && st.settings) { st.settings.lang = l; }
      if (global.Noor && Noor.App && Noor.App.save) Noor.App.save(); else if (typeof saveState === 'function') saveState();
    } catch {}
    updateHtmlLang(l);
    updateLangButtons(l);
    if (l === 'en') {
      rerenderDynamic();
      apply(document.body);
      startObserver();
      loadTafsirEn().then(() => {
        try {
          const hub = document.getElementById('tafsir-view');
          if (hub && typeof syncHubTafsir === 'function') { hub.dataset.key = ''; syncHubTafsir(); }
          if (typeof tafsirOpen !== 'undefined' && tafsirOpen && typeof renderTafsirPanel === 'function') renderTafsirPanel();
        } catch {}
      }).catch(() => {});
    } else {
      stopObserver();
      restoreAll();
      rerenderDynamic();
      // إعادة ترجمة أي نص ديناميكي؟ لا — الوضع العربي أصلي.
      try { if (typeof renderHubTafsir === 'function') { const v = document.getElementById('tafsir-view'); if (v) v.dataset.key = ''; syncHubTafsir && syncHubTafsir(); } } catch {}
      try { if (typeof tafsirOpen !== 'undefined' && tafsirOpen && typeof renderTafsirPanel === 'function') renderTafsirPanel(); } catch {}
    }
    try { if (Noor.Bus && Noor.Bus.emit) Noor.Bus.emit('i18n:changed', { lang: l }); } catch {}
    return l;
  }

  let tafsirEnPromise = null;
  function loadTafsirEn() {
    if (global.__NOOR_TAFSIR_EN__) return Promise.resolve(global.__NOOR_TAFSIR_EN__);
    if (tafsirEnPromise) return tafsirEnPromise;
    tafsirEnPromise = new Promise((resolve, reject) => {
      const pick = () => {
        try {
          const b = global.__NOOR_BUNDLED__ && global.__NOOR_BUNDLED__['data/tafsir_en.json'];
          if (b) { global.__NOOR_TAFSIR_EN__ = b; resolve(b); return true; }
        } catch {}
        return false;
      };
      if (pick()) return;
      if (typeof document === 'undefined') { reject(new Error('no document')); return; }
      const sc = document.createElement('script');
      sc.src = 'data/tafsir_en.data.js';
      sc.async = true;
      sc.onload = () => { if (pick()) return; reject(new Error('tafsir_en missing')); };
      sc.onerror = () => reject(new Error('tafsir_en load error'));
      document.head.appendChild(sc);
    }).catch((err) => { tafsirEnPromise = null; throw err; });
    return tafsirEnPromise;
  }

  function init() {
    const l = lang();
    updateHtmlLang(l);
    updateLangButtons(l);
    const box = document.getElementById('lang-options');
    if (box) {
      box.addEventListener('click', (e) => {
        const b = e.target.closest('[data-lang-opt]');
        if (!b) return;
        const next = b.dataset.langOpt === 'en' ? 'en' : 'ar';
        if (next !== lang()) setLang(next);
      });
    }
    if (l === 'en') {
      rerenderDynamic();
      apply(document.body);
      startObserver();
      loadTafsirEn().catch(() => {});
    }
  }

  Noor.i18n = {
    lang,
    setLang,
    t: (ar) => (lang() === 'en' ? (translate(ar) || ar) : ar),
    L: (ar, en) => (lang() === 'en' ? en : ar),
    apply,
    latDigits,
    surahEn,
    loadTafsirEn,
    DHIKR_EN_LABELS: { subhan: 'SubhanAllah wa bihamdih', tahlil: 'La ilaha illa Allah wahdah', istighfar: 'Astaghfirullah al-Adheem', hasbala: 'La hawla wa la quwwata illa billah', salawat: 'Allahumma salli wa sallim', hawqala: 'Hasbiyallahu la ilaha illa Huwa', rabbana: 'Rabbana atina fid-dunya' },
    DHIKR_LIST,
    SURAH_EN,
    _dict: EN
  };
  global.NoorI18n = Noor.i18n;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
