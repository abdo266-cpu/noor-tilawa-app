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
    'نور التلاوة • الإصدار 4.1.0': 'Noor Tilawa • Version 4.1.0',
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
    'اختر المؤذن من القائمة ثم اضغط «تجربة الأذان» لسماع الصوت': 'Choose the muezzin from the list, then press "Test Adhan" to hear the sound',
    'تجربة': 'Test',
    'تجربة الأذان': 'Test Adhan',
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
    'تواصل معنا': 'Contact Us',
    'اتصل بنا': 'Call us',
    'شارك التطبيق مع أحبابك': 'Share the app with your loved ones',
    'واتساب، تيليجرام، فيسبوك أو نسخ الرسالة': 'WhatsApp, Telegram, Facebook or copy the message',
    'عن التطبيق': 'About the App',
    'من نحن': 'About Us',
    'ادعم التطبيق': 'Support the App',
    'مشاركة التطبيق، تقييمه، والدعم المادي عبر اتصالات كاش': 'Share the app, rate it, and support it financially via Etisalat Cash',
    'صدقة جارية ودعاء وذكرى لوالدي رحمه الله': 'Ongoing charity, dua and a remembrance of my father, may Allah have mercy on him',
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
    'تذكير يومي بورد الختمة': 'Daily khatma portion reminder',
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
    'أنشئ صورة جميلة لآية أو ذكر أو دعاء وشاركها مع أحبابك. تُنشأ الصورة داخل جهازك بدون إنترنت.': 'Create a beautiful image of an ayah, dhikr or dua and share it with your loved ones. The image is generated on your device offline.',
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
    'حمّل السور واستمع بدون إنترنت': 'Download surahs and listen offline',
    'تحميل السور والاستماع بدون نت': 'Download surahs and listen offline',
    'بطاقات المشاركة': 'Share Cards',
    'أنشئ بطاقة أنيقة لآية أو ذكر وشاركها': 'Create an elegant card for an ayah or dhikr and share it',
    'صورة أنيقة لآية أو ذكر': 'A beautiful image of an ayah or dhikr',
    'بث مباشر للقرآن والتلاوات': 'Live streaming of Quran and recitations',
    'إذاعات القرآن الكريم والتلاوات والأذكار تبث على مدار الساعة. تحتاج اتصالًا بالإنترنت فقط، وباقي التطبيق يعمل بدونها.': 'Quran, recitation and adhkar stations stream around the clock. They only need an internet connection; the rest of the app works without it.',
    'الإذاعة القرآنية، بوصلة القبلة، خطة الختمة، المحفوظات والملاحظات، الإحصائيات، الاستماع بدون إنترنت، وبطاقات المشاركة.': 'Quran radio, Qibla compass, Khatma plan, saved items and notes, statistics, offline listening, and share cards.',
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
    'ورد يومي وتقدّم يوصلك لختم القرآن': 'A daily portion and progress that leads you to finish the Quran',
    /* --- تحديثات الواجهة الإنجليزية --- */
    'عن التطبيق': 'About the App',
    'واجهة عربية أو إنجليزية — نص القرآن يبقى عربيًا': 'Arabic or English interface — Quran text stays Arabic',
    'مثال: النوم، الاستيقاظ، السفر، الوضوء...': 'e.g. Sleep, waking up, travel, ablution...',
    'اسم سورة، رقمها، أو كلمة من آية...': 'Surah name, number, or a word from an ayah...',
    'الآية السابقة': 'Previous ayah',
    'الآية التالية': 'Next ayah',
    'مكتمل': 'Completed',
    'تم الذكر': 'Done',
    'تكرار': 'Repeat',
    'تسبيح': 'Tasbih',
    'مستوى الصوت': 'Volume',
    'وقت تذكير الختمة': 'Khatma reminder time',
    'تفعيل تذكير الختمة': 'Enable khatma reminder',
    'تفعيل تذكير ورد القرآن': 'Enable Quran portion reminder',
    'تفعيل تذكير الأذكار العام': 'Enable general adhkar reminder',
    'وقت تذكير أذكار الصباح': 'Morning adhkar reminder time',
    'تفعيل تذكير أذكار الصباح': 'Enable morning adhkar reminder',
    'وقت تذكير أذكار المساء': 'Evening adhkar reminder time',
    'تفعيل تذكير أذكار المساء': 'Enable evening adhkar reminder',
    'تفعيل الأذكار': 'Enable Adhkar',
    'تفعيل المسبحة': 'Enable Tasbih',
    'تفعيل تعلم التجويد': 'Enable Tajweed',
    'تفعيل صدقة جارية': 'Enable Ongoing Charity',
    'تفعيل شارك التطبيق': 'Enable Share the App',
    /* أذكار التجويد: العناوين والوصف */
    'مقدمة في علم التجويد': 'Introduction to Tajweed',
    'تعريفه، حكمه، وفضل الترتيل': 'Its definition, ruling and the virtue of slow recitation',
    'مخارج الحروف': 'Articulation Points of Letters',
    'أين يخرج كل حرف من جهاز النطق؟': 'Where each letter is produced in the vocal tract',
    'أحكام النون الساكنة والتنوين': 'Rules of Noon Sakinah & Tanween',
    'الإظهار، الإدغام، الإقلاب، الإخفاء': 'Izhar, Idgham, Iqlab and Ikhfa',
    'أحكام الميم الساكنة': 'Rules of Meem Sakinah',
    'الإخفاء الشفوي، الإدغام، الإظهار': 'Ikhfa Shafawi, Idgham and Izhar',
    'أحكام المدود': 'Rules of Madd (Elongation)',
    'طبيعي، متصل، منفصل، لازم، عارض للسكون، لين': 'Natural, connected, separated, necessary, temporary and soft',
    'أحكام الراء': 'Rules of the Letter Ra',
    'متى تُفخَّم ومتى تُرقَّق؟': 'When it is heavy and when it is light',
    'اللام الشمسية والقمرية': 'Solar and Lunar Lam',
    'ظهور اللام أو إدغامها': 'Pronouncing or assimilating the Lam',
    'القلقلة': 'Qalqalah',
    'حروفها، مراتبها، وأمثلتها': 'Its letters, levels and examples',
    'الغنّة': 'Ghunnah',
    'صوت الخيشوم في النون والميم': 'The nasal sound in Noon and Meem',
    'لام لفظ الجلالة': 'Lam of the Divine Name',
    'التفخيم والترقيق في لفظ «الله»': 'Heavy and light pronunciation of “Allah”',
    'الحروف المفخمة والمرققة': 'Heavy and Light Letters',
    'حروف الاستعلاء ومراتب التفخيم': 'Letters of elevation and levels of heaviness',
    'الوقف والابتداء وعلاماته': 'Stopping, Starting and Their Marks',
    'كيف تقف وقفًا صحيحًا؟': 'How to stop correctly',
    /* صندوق المؤذن */
    'المؤذن': 'Muezzin',
    'اختيار المؤذن': 'Choose muezzin',
    'المدينة المنورة': 'Madinah',
    'علي ملا (مكة)': 'Ali Mulla (Makkah)',
    'عبد الباسط': 'Abdul Basit',
    'محمد رفعت': 'Mohamed Refaat',
    'العصر على المذهب الحنفي': 'Asr according to the Hanafi madhhab',
    'تصحيح (دقيقة)': 'Adjust (minutes)',
    'إيقاف الأذان': 'Stop Adhan',
    'صلاحيات التنبيه والبطارية': 'Notification & battery permissions',
    /* المدن */
    'الجيزة': 'Giza',
    'الإسكندرية': 'Alexandria',
    'دمنهور': 'Damanhur',
    'طنطا': 'Tanta',
    'المنصورة': 'Mansoura',
    'الزقازيق': 'Zagazig',
    'بورسعيد': 'Port Said',
    'الإسماعيلية': 'Ismailia',
    'السويس': 'Suez',
    'أسيوط': 'Asyut',
    'سوهاج': 'Sohag',
    'الأقصر': 'Luxor',
    'أسوان': 'Aswan',
    'موقعي الحالي': 'My current location',
    'موقعك الحالي مفعّل — اضغط للتحديث': 'Current location enabled — tap to refresh',
    'استخدم موقعي': 'Use my location',
    /* تذكيرات الأذكار والبيانات */
    'تذكير الأذكار العام': 'General adhkar reminder',
    'إشعار يومي في الوقت الذي تختاره لقراءة الأذكار عمومًا — منفصل عن تذكير الصباح والمساء': 'A daily notification at your chosen time to read adhkar in general — separate from the morning and evening reminders',
    'إعادة تحميل بيانات المصحف والأذكار المحفوظة على جهازك من مصدرها — أما فحص تحديثات التطبيق والمحتوى فيوجد في «مركز النظام ← التحديثات والنظام»': 'Reload the Quran and adhkar data stored on your device from their source — app and content update checks are in “System Center → Updates & System”.',
    /* التواصل والدعم */
    'اتصل بنا على 01273507741': 'Call us at 01273507741',
    'تواصل معنا عبر واتساب على 01273507741': 'Contact us on WhatsApp at 01273507741',
    'دعم التطبيق': 'Support the App',
    'استمرار التطبيق وتطويره يحتاج دعمكم؛ اختر الطريقة الأنسب لك.': 'Keeping the app running and improving takes your support; choose the way that suits you best.',
    'مشاركة التطبيق': 'Share the App',
    'شارك التطبيق مع أحبابك من قسم «مشاركة التطبيق» الموجود في الإعدادات — نفس القسم يُفتح من هنا.': 'Share the app with your loved ones from the “Share the app” section in Settings — the same section opens from here.',
    'فتح قسم المشاركة': 'Open share section',
    'تقييم التطبيق': 'Rate the App',
    'قيّم نور التلاوة على متجر Google Play لدعم استمراره.': 'Rate Noor Tilawa on Google Play to support its continuity.',
    'دعم التطبيق عبر اتصالات كاش': 'Support the App via Etisalat Cash',
    'يمكنك دعم استمرار التطبيق بتحويل مبلغ إلى رقم المحفظة التالي عبر اتصالات كاش:': 'You can support the app’s continuity by transferring an amount to the following wallet number via Etisalat Cash:',
    'رقم المحفظة': 'Wallet number',
    'نسخ الرقم': 'Copy number',
    'فتح رابط الدعم': 'Open support link',
    'لم تُضف وسيلة دعم مادي بعد.': 'No financial support method has been added yet.',
    'تم نسخ رقم المحفظة ✓': 'Wallet number copied ✓',
    'تعذر النسخ، انسخ الرقم يدوياً': 'Could not copy; copy the number manually',
    'تم نسخ الرسالة ✓': 'Message copied ✓',
    'تعذر النسخ، انسخ الرسالة يدوياً': 'Could not copy; copy the message manually',
    'اكتب الذكر هنا...': 'Write your dhikr here...',
    'معاينة بطاقة المشاركة': 'Share card preview',
    /* نصوص الصفحات */
    'اللهم اغفر له وارحمه وعافه واعف عنه، واجعل كل حرف يُتلى وكل ذكر يُقال نورًا ورحمة في قبره.': 'O Allah, forgive him, have mercy on him, grant him safety and pardon, and make every letter recited and every dhikr said a light and mercy in his grave.',
    'اللهم اغفر له وارحمه وعافه واعف عنه، واجعل هذا العمل صدقة جارية ونوراً في قبره.': 'O Allah, forgive him, have mercy on him, grant him safety and pardon, and make this work an ongoing charity and a light in his grave.',
    '«مَنْ دَلَّ عَلَى خَيْرٍ فَلَهُ مِثْلُ أَجْرِ فَاعِلِهِ» — كل من ينتفع بالتطبيق بسببك، لك مثل أجره بإذن الله.': '“Whoever guides to good has the reward of its doer.” — Everyone who benefits from the app because of you earns you a like reward, Allah willing.',
    'الطمأنينة الحقيقية تبدأ بذكر الله واستحضار معيته في كل لحظة.': 'True tranquility begins with remembering Allah and living with awareness of His presence in every moment.',
    'الدعاء للوالدين من أعظم البر الذي يصل أثره ونوره في الدنيا والآخرة.': 'Supplicating for one’s parents is among the greatest acts of devotion, whose impact reaches this world and the Hereafter.',
    'بشارة ربانية تزرع اليقين بأن الفرج قريب مهما اشتد الضيق.': 'A divine glad tiding that plants certainty that relief is near, however tight things become.',
    'قرب الله من عبده قريب بلا حجاب ولا واسطة، فادعه بيقين.': 'Allah is close to His servant without veil or intermediary, so call upon Him with certainty.',
    'رحمة الله أوسع من كل ذنب ومن كل هم يمر بالإنسان.': 'Allah’s mercy is wider than every sin and every worry a person experiences.',
    'مراقبة الله في السر والعلن تفتح أبواب الفرج من حيث لا يحتسب العبد.': 'Mindfulness of Allah in secret and in public opens doors of relief from where one never expects.',
    'ما عند الله خير وأبقى مما في الدنيا، فاجعل سعيك لما يدوم.': 'What is with Allah is better and more enduring than this world, so strive for what lasts.',
    'تفويض الأمور إلى الله يمنح القلب سكينة وثباتاً أمام التحديات.': 'Entrusting matters to Allah grants the heart serenity and steadiness before challenges.',
    'دعاء جامع لخير الدنيا بالطمأنينة والعمل الصالح، وخير الآخرة بالجنة.': 'A comprehensive dua for the good of this world through tranquility and good deeds, and the good of the Hereafter through Paradise.',
    'الصبر الحقيقي عون من الله يثبت القلب حتى يمر الابتلاء.': 'True patience is help from Allah that steadies the heart until the trial passes.',
    'لطف الله خفي قد لا تدركه العين في لحظته، ثم يظهر أثره في تمامه.': 'Allah’s subtle kindness may be unseen in the moment, then its effect becomes clear in the outcome.',
    'الرزق مقسوم ومضمون، والسعي مطلوب مع حسن التوكل على الرزاق.': 'Provision is apportioned and guaranteed; striving is required along with good trust in the Provider.',
    'ذكر العبد لله يثمر ذكر الله له، والشكر يزيد النعم ويحفظها.': 'The servant’s remembrance of Allah yields Allah’s remembrance of him, and gratitude increases and preserves blessings.',
    'الاعتماد على الحي الباقي أمان للقلب حين تتبدل الأحوال وتفنى الأشياء.': 'Relying on the Ever-Living, the Everlasting, brings the heart security when conditions change and things fade.',
    'معية الله الخاصة للصابرين تكفيهم مشقة الطريق وطول الانتظار.': 'Allah’s special companionship with the patient suffices them through the hardship of the path and the length of waiting.',
    'سؤال الله انشراح الصدر وتيسير الأمر مفتاح كل علم وعمل ومسؤولية.': 'Asking Allah for an expanded chest and ease in affairs is the key to every knowledge, deed and responsibility.',
    'التوفيق من الله وحده، فإذا وفّقك الله فاحمده ولا تغتر بجهدك.': 'Success is from Allah alone; when He grants it to you, praise Him and do not be deceived by your own effort.',
    'تذكير يرقق القلوب ويدفع للعمل الصالح والدعاء لمن سبقونا إلى رحمة الله.': 'A reminder that softens hearts and encourages good deeds and dua for those who preceded us to Allah’s mercy.',
    'المبادرة إلى التوبة والعمل الصالح قبل فوات الأوان وتقلب الأيام.': 'Hastening to repentance and good deeds before time runs out and days change.',
    'تنزيه الله وتعظيمه ختام مبارك يجمع القلب على جلاله وكماله.': 'Glorifying and magnifying Allah is a blessed conclusion that gathers the heart upon His majesty and perfection.',
    /* التوستات والحالات */
    'جاري تجهيز صفحة المصحف...': 'Preparing the Mushaf page...',
    'جاري تحميل المصحف الكامل...': 'Loading the full Quran...',
    'جاري تحميل جميع الأبواب...': 'Loading all chapters...',
    'تعذر التحديث — تحقق من الاتصال': 'Could not refresh — check your connection',
    'الأبواب الأساسية': 'Essential chapters',
    'إعادة المحاولة': 'Try again',
    'تعذّر تحميل التفسير. تأكد من توفر الملف ثم أعد المحاولة.': 'Could not load the tafsir. Make sure the file is available, then try again.',
    'لا يتوفر تفسير لهذه الصفحة.': 'No tafsir is available for this page.',
    'اذهب للآية': 'Go to ayah',
    'تمت إزالة العلامة المرجعية': 'Bookmark removed',
    'جاري تحديث المصحف والأذكار...': 'Refreshing Quran and adhkar...',
    'تمت استعادة الإعدادات الافتراضية': 'Settings and counters restored to defaults',
    'تم تصفير عدادات الباب': 'Chapter counters reset',
    'ما شاء الله، اكتملت الدورة': 'Mashallah, round completed',
    'تم تصفير إجمالي التسبيح': 'Total tasbih reset',
    'تعذر تشغيل الأذان تلقائيًا؛ جرّب زر تجربة الأذان مرة واحدة': 'Could not play the adhan automatically; try the “Test Adhan” button once',
    'تم تفعيل الإشعارات ✓': 'Notifications enabled ✓',
    'اسمح بالإشعارات من إعدادات الجهاز لتعمل التذكيرات': 'Allow notifications in device settings so reminders work',
    'جهازك لا يدعم تحديد الموقع': 'Your device does not support location',
    'تم تحديد موقعك': 'Location determined',
    'تعذر تحديد الموقع، اختر مدينتك من القائمة': 'Could not determine your location; choose your city from the list',
    'افتح الإنترنت مرة واحدة لتحميل مواقيت الصلاة': 'Connect to the internet once to load prayer times',
    'نتيجة جديدة أفضل، أحسنت!': 'A new best score — well done!',
    'ما شاء الله، ممتاز!': 'Mashallah, excellent!',
    'جيد، وواصل التقدم!': 'Good, keep going!',
    'راجع الدروس ثم أعد المحاولة': 'Review the lessons and try again',
    'إعادة الاختبار': 'Retake quiz',
    'إجابة صحيحة': 'Correct answer',
    'إجابة غير صحيحة': 'Incorrect answer',
    'عرض النتيجة': 'Show result',
    'السؤال التالي': 'Next question',
    'اختر إجابة واحدة': 'Choose one answer',
    'فحص التحديثات غير متاح حاليًا في هذا الإصدار': 'Update checks are currently unavailable in this version',
    'تعذر الاتصال بالإنترنت. تحقق من اتصالك ثم حاول مرة أخرى.': 'Could not connect to the internet. Check your connection and try again.',
    'تعذر قراءة بيانات التحديث. حاول مرة أخرى لاحقًا.': 'Could not read the update data. Please try again later.',
    'تعذر التحقق من سلامة الملفات، ولم يُطبَّق أي تغيير.': 'Could not verify file integrity, so no changes were applied.',
    'مساحة التخزين على الجهاز غير كافية لإتمام العملية.': 'Device storage is not sufficient to complete the operation.',
    'تعذر الوصول إلى الملف أو الخدمة المطلوبة.': 'Could not access the requested file or service.',
    'حدث خطأ غير متوقع. حاول مرة أخرى.': 'An unexpected error occurred. Please try again.',
    'تعذر البحث عن تحديثات': 'Could not check for updates',
    'تعذرت استعادة النسخة الاحتياطية. جرّب نسخة أخرى.': 'Could not restore the backup. Try another backup.',
    'تحديث بيانات الأذكار: ضبط عناوين الأبواب وتحسين عرضها': 'Adhkar data update: improved chapter titles and presentation',
    'النسخة الأساسية الحالية من بيانات المحتوى': 'Current base content data',
    'التحديثات': 'Updates',
    'التطبيق': 'App',
    'أذكار الصباح والمساء': 'Morning & Evening Adhkar',
    'أذكار النوم': 'Sleep Adhkar',
    'أذكار الاستيقاظ من النوم': 'Waking Up Adhkar',
    'دعاء دخول الخلاء': 'Dua When Entering the Toilet',
    'دعاء الخروج من الخلاء': 'Dua When Leaving the Toilet',
    'الذكر قبل الوضوء': 'Dhikr Before Ablution',
    'الذكر بعد الفراغ من الوضوء': 'Dhikr After Ablution',
    'الذكر عند الخروج من المنزل': 'Dhikr When Leaving Home',
    'الذكر عند دخول المنزل': 'Dhikr When Entering Home',
    'دعاء الذهاب إلى المسجد': 'Dua When Going to the Mosque',
    'دعاء دخول المسجد': 'Dua When Entering the Mosque',
    'دعاء الخروج من المسجد': 'Dua When Leaving the Mosque',
    'أذكار الآذان': 'Adhkar of the Adhan',
    'دعاء ُلبْس الثوب': 'Dua When Wearing a Garment',
    'دعاء ُلبْس الثوب الجديد': 'Dua When Wearing a New Garment',
    'الدعاء لمن لبس ثوبا جديدا': 'Dua for One Wearing a New Garment',
    'ما يقول إذا وضع ثوبه': 'What to Say When Removing One’s Garment',
    'دعاء الاستفتاح': 'Opening Dua (Istiftah)',
    'دعاء الركوع': 'Dua of Bowing (Ruku)',
    'دعاء الرفع من الركوع': 'Dua When Rising from Bowing',
    'دعاء السجود': 'Dua of Prostration (Sujud)',
    'دعاء الجلسة بين السجدتين': 'Dua Between the Two Prostrations',
    'دعاء سجود التلاوة': 'Dua of Prostration of Recitation',
    'التشهد': 'Tashahhud',
    'الصلاة على النبي بعد التشهد': 'Salawat on the Prophet After Tashahhud',
    'الدعاء بعد التشهد الأخير قبل السلام': 'Dua After the Final Tashahhud Before Salam',
    'الأذكار بعد السلام من الصلاة': 'Adhkar After the Prayer Salam',
    'دعاء صلاة الاستخارة': 'Dua of Istikharah Prayer',
    'الدعاء إذا تقلب ليلا': 'Dua When Turning Over at Night',
    'دعاء الفزع في النوم ومن بُلِيَ بالوحشة': 'Dua for Fear in Sleep and Loneliness at Night',
    'ما يفعل من رأى الرؤيا أو الحلم': 'What to Do When Seeing a Dream or Nightmare',
    'دعاء قنوت الوتر': 'Dua of Qunut in Witr',
    'الذكر عقب السلام من الوتر': 'Dhikr After the Salam of Witr',
    'دعاء الهم والحزن': 'Dua for Worry and Grief',
    'دعاء الكرب': 'Dua for Distress',
    'دعاء لقاء العدو وذي السلطان': 'Dua When Meeting an Enemy or a Ruler',
    'دعاء من خاف ظلم السلطان': 'Dua for Fear of a Ruler’s Injustice',
    'الدعاء على العدو': 'Dua Against an Enemy',
    'ما يقول من خاف قوما': 'What to Say When Fearing a People',
    'دعاء من أصابه وسوسة في الإيمان': 'Dua When Troubled by Doubts in Faith',
    'دعاء قضاء الدين': 'Dua for Paying Debt',
    'دعاء الوسوسة في الصلاة والقراءة': 'Dua for Waswas in Prayer and Recitation',
    'دعاء من استصعب عليه أمر': 'Dua When a Matter Becomes Difficult',
    'ما يقول ويفعل من أذنب ذنبا': 'What to Say and Do After Committing a Sin',
    'دعاء طرد الشيطان ووساوسه': 'Dua to Drive Away Satan and His Whisperings',
    'الدعاء حينما يقع ما لا يرضاه أو ُ غلب على أمره': 'Dua When Something Unpleasant Happens or One Is Overcome',
    'ﺗﻬنئة المولود له وجوابه': 'Congratulating a New Parent and Its Response',
    'ما يعوذ به الأولاد': 'Duas to Protect Children',
    'الدعاء للمريض في عيادته': 'Dua for the Sick When Visiting',
    'فضل عيادة المريض': 'Virtue of Visiting the Sick',
    'دعاء المريض الذي يئس من حياته': 'Dua of a Sick Person Who Despairs of Life',
    'تلقين المحتضر': 'Prompting the Dying Person',
    'دعاء من أصيب بمصيبة': 'Dua for One Struck by Calamity',
    'الدعاء عند إغماض الميت': 'Dua When Closing the Eyes of the Deceased',
    'الدعاء للميت في الصلاة عليه': 'Dua for the Deceased in the Funeral Prayer',
    'الدعاء للفرط في الصلاة عليه': 'Dua for a Deceased Child in the Funeral Prayer',
    'دعاء التعزية': 'Dua of Condolence',
    'الدعاء عند إدخال الميت القبر': 'Dua When Placing the Deceased in the Grave',
    'الدعاء بعد دفن الميت': 'Dua After Burying the Deceased',
    'دعاء زيارة القبور': 'Dua When Visiting Graves',
    'دعاء الريح': 'Dua for Wind',
    'دعاء الرعد': 'Dua for Thunder',
    'من أدعية الاستسقاء': 'Duas for Seeking Rain',
    'الدعاء إذا نزل المطر': 'Dua When Rain Falls',
    'الذكر بعد نزول المطر': 'Dhikr After Rain Falls',
    'من أدعية الاستصحاء': 'Duas for Clearing of Rain',
    'دعاء رؤية الهلال': 'Dua When Seeing the New Moon',
    'الدعاء عند إفطار الصائم': 'Dua When Breaking the Fast',
    'الدعاء قبل الطعام': 'Dua Before Eating',
    'الدعاء عند الفراغ من الطعام': 'Dua After Finishing Food',
    'دعاء الضيف لصاحب الطعام': 'Dua of a Guest for the Host',
    'التعريض بالدعاء لطلب الطعام أو الشراب': 'Hinting in Dua for Food or Drink',
    'الدعاء إذا أفطر عند أهل بيت': 'Dua When Breaking Fast at Someone’s Home',
    'دعاء الصائم إذا حضر الطعام ولم يفطر': 'Dua for a Fasting Person When Food Is Presented Before Breaking Fast',
    'ما يقول الصائم إذا سابه أحد': 'What a Fasting Person Says When Insulted',
    'الدعاء عند رؤية باكورة الثمر': 'Dua When Seeing the First Fruits',
    'دعاء العطاس': 'Dua of Sneezing',
    'ما يقال للكافر إذا عطس فحمد الله': 'What to Say to a Non-Muslim Who Sneezes and Praises Allah',
    'الدعاء للمتزوج': 'Dua for the Newly Married',
    'دعاء المتزوج وشراء الدابة': 'Dua of the Newly Married and Buying an Animal',
    'الدعاء قبل إتيان الزوجة': 'Dua Before Intimacy with One’s Spouse',
    'دعاء الغضب': 'Dua When Angry',
    'دعاء من رأى مبتلى': 'Dua When Seeing Someone Afflicted',
    'ما يقال في اﻟﻤﺠلس': 'What to Say in a Gathering',
    'كفارة اﻟﻤﺠلس': 'Expiation for a Gathering',
    'الدعاء لمن قال غفر الله لك': 'Dua for One Who Says “May Allah Forgive You”',
    'الدعاء لمن صنع إليك معروفا': 'Dua for One Who Does You a Favor',
    'ما يعصم الله به من الدجال': 'What Protects One from the Dajjal',
    'الدعاء لمن قال إني أحبك في الله': 'Dua for One Who Says “I Love You for Allah’s Sake”',
    'الدعاء لمن عرض عليك ماله': 'Dua for One Who Offers You His Wealth',
    'الدعاء لمن أقرض عند القضاء': 'Dua for One Who Lends at Repayment',
    'دعاء الخوف من الشرك': 'Dua for Fear of Shirk',
    'الدعاء لمن قال بارك الله فيك': 'Dua for One Who Says “May Allah Bless You”',
    'دعاء كراهية الطيرة': 'Dua for Disliking Bad Omens',
    'دعاء الركوب': 'Dua for Riding',
    'دعاء السفر': 'Dua for Travel',
    'دعاء دخول القرية أو البلدة': 'Dua When Entering a Town or Village',
    'دعاء دخول السوق': 'Dua When Entering the Market',
    'الدعاء إذا تعس المركوب': 'Dua When the Mount Stumbles',
    'دعاء المسافر للمقيم': 'Dua of the Traveler for the Resident',
    'دعاء المقيم للمسافر': 'Dua of the Resident for the Traveler',
    'التكبير والتسبيح في سير السفر': 'Takbir and Tasbih While Traveling',
    'دعاء المسافر إذا أسحر': 'Dua of the Traveler at Dawn',
    'الدعاء إذا نزل مترلا في سفر أو غيره': 'Dua When Stopping at a Place During Travel or Otherwise',
    'ذكر الرجوع من السفر': 'Dhikr Upon Returning from Travel',
    'ما يقول من أتاه أمر يسره أو يكرهه': 'What to Say When Something Pleasing or Displeasing Happens',
    'فضل الصلاة على النبي صلى الله عليه وسلم': 'Virtue of Salawat on the Prophet ﷺ',
    'إفشاء السلام': 'Spreading Salam',
    'كيف يرد السلام على الكافر إذا سلم': 'How to Return Salam to a Non-Muslim',
    'الدُّعاءُ عِنْدَ سَمَاعِ صِياحِ الدِّيكِ ونَهِيقِ الْحِمَارِ': 'Dua Upon Hearing a Rooster Crow or a Donkey Bray',
    'دعاء نباح الكلاب بالليل': 'Dua for Dogs Barking at Night',
    'الدعاء لمن سببته': 'Dua for One You Have Insulted',
    'ما يقول المسلم إذا مدح المسلم': 'What a Muslim Says When Praising Another Muslim',
    'ما يقول المسلم إذا زكي': 'What a Muslim Says When Praised',
    'كيف يلبي المحرم في الحج أو العمرة ؟': 'How the Muhrim Responds to Talbiyah in Hajj or Umrah',
    'التكبير إذا أتى الركن الأسود': 'Takbir When Reaching the Black Stone',
    'الدعاء بين الركن اليماني والحجر الأسود': 'Dua Between the Yamani Corner and the Black Stone',
    'دعاء الوقوف على الصفا والمروة': 'Dua When Standing on Safa and Marwah',
    'الدعاء يوم عرفة': 'Dua on the Day of Arafah',
    'الذكر عند المشعر الحرام': 'Dhikr at Al-Mash’ar Al-Haram',
    'التكبير عند رمي الجمار مع كل حصاة': 'Takbir While Stoning the Jamarat with Each Pebble',
    'دعاء التعجب والأمر السار': 'Dua of Wonder and Joyful News',
    'ما يفعل من أتاه أمر يسره': 'What to Do When Something Pleasing Happens',
    'ما يقول من أحس وجعا في جسده': 'What to Say When Feeling Pain in the Body',
    'دعاء من خشي أن يصيب شيئا بعينه': 'Dua for One Who Fears He Has Afflicted Something with the Evil Eye',
    'ما يقال عند الفزع': 'What to Say When Startled',
    'ما يقول عند الذبح أو النحر': 'What to Say When Slaughtering or Sacrificing',
    'ما يقول لرد كيد مردة الشياطين': 'What to Say to Repel the Schemes of Rebellious Devils',
    'فضل التسبيح والتحميد، والتهليل، والتكبير': 'Virtue of Tasbih, Tahmid, Tahlil and Takbir',
    'كيف كان النبي يسبح؟': 'How the Prophet Used to Glorify Allah',
    'من أنواع الخير والآداب الجامعة': 'Types of Good and Comprehensive Etiquettes',
    /* تسميات الوصول والواجهة المخفية */
    'القائمة الجانبية': 'Side menu',
    'تبديل المظهر': 'Toggle theme',
    'قارئ المصحف': 'Quran reader',
    'العودة إلى فهرس المصحف': 'Back to the Quran index',
    'عرض التفسير': 'Show tafsir',
    'فهرس السور والانتقال إلى صفحة': 'Surah index and jump to page',
    'الصفحة السابقة': 'Previous page',
    'الصفحة التالية': 'Next page',
    'الانتقال إلى صفحة': 'Go to page',
    'رقم الصفحة': 'Page number',
    'ابحث باسم السورة أو رقمها...': 'Search by surah name or number...',
    'إغلاق التفسير': 'Close tafsir',
    'التنقل الرئيسي': 'Main navigation',
    'موضع سجدة': 'Place of prostration (sajda)'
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

  const SKIP_SELECTOR = 'script, style, noscript, textarea, #mushaf-text, #tafsir-body .tafsir-text, #tafsir-body .tafsir-ayah, #tafsir-view .tafsir-text, #tafsir-view .tafsir-ayah, #tafsir-panel .tafsir-text, #tafsir-panel .tafsir-ayah, .featured-arabic, .mushaf-basmala, .quran-text, .ayah-text, [data-no-i18n], .lang-opt, #radio-now-name[data-station], .dhikr-arabic, .dhikr-text, .dhikr-note, .saved-ayah-text, #share-preview, .tj-lesson-body, .tj-quiz-q, .tj-quiz-opt';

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
  const PRAYER_EN = { 'الفجر': 'Fajr', 'الظهر': 'Dhuhr', 'العصر': 'Asr', 'المغرب': 'Maghrib', 'العشاء': 'Isha', 'الجمعة': 'Friday' };
  function prayerEn(x) { const v = norm(x); return PRAYER_EN[v] || (EN[v] ? EN[v] : v); }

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
    if ((m = s.match(/^تعذر البحث عن تحديثات: (.+)$/))) return `Could not check for updates: ${EN[m[1]] || m[1]}`;
    if ((m = s.match(/^(\d+) سورة • (\d+) صفحة$/))) return `${m[1]} surahs • ${m[2]} pages`;
    if ((m = s.match(/^(\d+) باباً مستقلاً$/))) return `${m[1]} independent chapters`;
    if ((m = s.match(/^ذكر (\d+)$/))) return `Dhikr ${m[1]}`;
    if ((m = s.match(/^(\d+) مرة$/))) return `${m[1]} times`;
    if ((m = s.match(/^السؤال (\d+) من (\d+)$/))) return `Question ${m[1]} of ${m[2]}`;
    if ((m = s.match(/^النقاط: (\d+)$/))) return `Score: ${m[1]}`;
    if ((m = s.match(/^نتيجتك: (\d+) من (\d+) \((\d+)%\)$/))) return `Your score: ${m[1]} of ${m[2]} (${m[3]}%)`;
    if ((m = s.match(/^أفضل نتيجة محفوظة: (\d+) من (\d+)$/))) return `Best saved score: ${m[1]} of ${m[2]}`;
    if ((m = s.match(/^(إجابة صحيحة|إجابة غير صحيحة):?$/))) return (m[1] === 'إجابة صحيحة' ? 'Correct answer' : 'Incorrect answer');
    if ((m = s.match(/^أذان (.+)$/))) return `Adhan: ${prayerEn(m[1])}`;
    if ((m = s.match(/^تصحيح وقت أذان (.+)$/))) return `Adjust ${prayerEn(m[1])} adhan time`;
    if ((m = s.match(/^صوت الأذان: (.+)$/))) return `Adhan sound: ${EN[m[1]] || m[1]}`;
    if ((m = s.match(/^حان وقت صلاة (.+)$/))) return `It is time for ${prayerEn(m[1])}`;
    if ((m = s.match(/^اقتربت صلاة (.+)$/))) return `${prayerEn(m[1])} is approaching`;
    if ((m = s.match(/^حان الآن موعد صلاة (.+)$/))) return `It is time for ${prayerEn(m[1])} now`;
    if ((m = s.match(/^باقي (\d+) دقيقة على صلاة (.+)$/))) return `${m[1]} minute${m[1] === '1' ? '' : 's'} left until ${prayerEn(m[2])}`;
    if ((m = s.match(/^(\d+) سورة$/))) return `${m[1]} surahs`;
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
