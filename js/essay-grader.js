/* تصحيح المقالي بالعناصر (نسخة ٢): لكل سؤال عناصر مطلوبة، ولكل عنصر صيغ مقبولة متعددة.
   التحسينات على النسخة الأولى:
   - توحيد الحروف: الهمزات (أ إ آ ؤ ئ)، التاء المربوطة/الهاء، الألف المقصورة/الياء، التشكيل، التطويل، الأرقام العربية.
   - حذف علامات الترقيم وكلمات الحشو (فصحى + مصري + إنجليزي).
   - تجذيع الكلمات (السوابق واللواحق) عشان "المصادقة/مصادقه/يتأكدوا" تتقابل.
   - قاموس مرادفات: عربي فصيح / مصري / إنجليزي / ترانسليت (كمبيوتر=حاسوب، سيرفر=خادم، داتا=بيانات، ماشين ليرنينج=تعلم آلي...).
   - سماح بخطأ حرف واحد في الكلمات الطويلة (٤ حروف أو أكتر).
   - الترتيب مش مهم: كل عنصر بيتحسب لوحده من أي مكان في الإجابة.
   - الصيغة الطويلة (٣ كلمات أو أكتر) بتتقبل لو الطالب غطّى تلتين كلماتها على الأقل.
   - الدرجة = نسبة العناصر المغطاة (توزيع جزئي)، والنص الخارج عن الموضوع يفضل صفر. */

function essayOrdinal(lid, x) {
  var src = (typeof T1_QUESTIONS !== 'undefined' && T1_QUESTIONS[lid]) ? T1_QUESTIONS[lid] : ((typeof T1_ASSESS !== 'undefined' && T1_ASSESS[lid]) || []); var items = src.filter(function (v) { return v.qtype !== 'موضوعي'; });
  return items.indexOf(x);
}

/* ---------- ١) توحيد الشكل ---------- */
function essayNorm(s) {
  return String(s == null ? '' : s)
    .replace(/[\u064B-\u065F\u0670\u0653-\u0656\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); })
    .toLowerCase()
    .replace(/[^\u0621-\u064Aa-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/* ---------- ٢) كلمات الحشو ---------- */
var ESSAY_STOP = {};
('في من علي الي عن هذا هذه ذلك تلك التي الذي التى هو هي هم هن ان او ثم كما مع بين عند كل ما لا قد لم كان يكون تكون '
 + 'اي به بها له لها ايضا حيث اذا هناك فقط بعد قبل خلال وهو وهي وكان كانت عليه عليها منه منها اليه اليها بهذا بذلك '
 + 'حتي لكن بل الا وان كذلك مثل نحو دون سوي جدا اكثر اقل بعض جميع فقد وقد ولذلك لذلك '
 + 'اللي الل بس زي عشان ايه فين ده دي دا كده محدش حد برضه تاني قوي خالص يعني بقي عايز عاوز ممكن فيه فيها '
 + 'the a an of to in on for and or is are was were be been being that this these those it its as at by with from '
 + 'which who whom what when where how not no if then than so such can could would should may might will shall do does did '
 + 'have has had into about over under more most less least very also there here their they them his her our your').split(' ')
  .forEach(function (w) { if (w) ESSAY_STOP[w] = 1; });

/* ---------- ٣) تجذيع خفيف ---------- */
var ESSAY_PREFIX = ['وال', 'بال', 'كال', 'فال', 'لل', 'ال', 'و', 'ف', 'ب', 'ك', 'ل'];
var ESSAY_SUFFIX = ['هما', 'هم', 'هن', 'ها', 'كم', 'نا', 'تين', 'ات', 'ون', 'ين', 'ان', 'يه', 'ه', 'ي', 'ك', 'ت', 'ا'];
function essayStem(w) {
  w = String(w || '');
  if (!w) return '';
  for (var i = 0; i < ESSAY_PREFIX.length; i++) {
    var p = ESSAY_PREFIX[i];
    if (w.length > p.length + 2 && w.indexOf(p) === 0) { w = w.slice(p.length); break; }
  }
  for (var j = 0; j < ESSAY_SUFFIX.length; j++) {
    var s = ESSAY_SUFFIX[j];
    if (w.length > s.length + 2 && w.slice(-s.length) === s) { w = w.slice(0, -s.length); break; }
  }
  if (/^[a-z]+$/.test(w)) w = w.replace(/(ing|ed|es|s)$/, '');
  return w;
}

/* ---------- ٤) قاموس المرادفات (عربي فصيح / مصري / إنجليزي / ترانسليت) ---------- */
var ESSAY_SYN = {
  /* حاسوب وبرمجيات */
  'كمبيوتر': 'حاسوب', 'كومبيوتر': 'حاسوب', 'computer': 'حاسوب', 'computers': 'حاسوب', 'حاسب': 'حاسوب',
  'حاسبات': 'حاسوب', 'حواسيب': 'حاسوب', 'كمبيوترات': 'حاسوب', 'pc': 'حاسوب',
  'برنامج': 'برنامج', 'software': 'برنامج', 'تطبيق': 'تطبيق', 'app': 'تطبيق', 'application': 'تطبيق',
  'نظام': 'نظام', 'system': 'نظام', 'انظمه': 'نظام',
  'متصفح': 'متصفح', 'browser': 'متصفح', 'براوزر': 'متصفح', 'براوسر': 'متصفح',
  /* بيانات وشبكات */
  'داتا': ['بيانات'], 'data': ['بيانات'], 'داتابيز': ['قاعده', 'بيانات'], 'database': ['قاعده', 'بيانات'],
  'db': ['قاعده', 'بيانات'], 'قواعد': ['قاعده'], 'معلومات': 'بيانات', 'info': 'بيانات',
  'سيرفر': 'خادم', 'server': 'خادم', 'servers': 'خادم', 'خوادم': 'خادم',
  'كلاینت': 'عميل', 'client': 'عميل', 'كلاينت': 'عميل',
  'نت': 'انترنت', 'internet': 'انترنت', 'ويب': 'ويب', 'web': 'ويب', 'انترنت': 'انترنت',
  'شبكه': 'شبكه', 'network': 'شبكه', 'networks': 'شبكه', 'شبكات': 'شبكه',
  'فايروول': 'جدار', 'فايرول': 'جدار', 'firewall': 'جدار', 'جدار': 'جدار',
  'بواب': 'جدار',
  /* أمن */
  'تشفير': 'تشفير', 'encryption': 'تشفير', 'encrypt': 'تشفير', 'مشفر': 'تشفير', 'مشفره': 'تشفير',
  'encrypted': 'تشفير', 'كود': 'تشفير',
  'مصادقه': 'مصادقه', 'authentication': 'مصادقه', 'auth': 'مصادقه', 'توثيق': 'مصادقه',
  'شهاد': 'شهاد', 'certificate': 'شهاد', 'cert': 'شهاد', 'شهاده': 'شهاد',
  'مصافحه': 'مصافحه', 'handshake': 'مصافحه',
  'مفتاح': 'مفتاح', 'مفاتيح': 'مفتاح', 'key': 'مفتاح', 'keys': 'مفتاح',
  'جلسه': 'جلسه', 'session': 'جلسه',
  'متماثل': 'متماثل', 'symmetric': 'متماثل',
  'سري': 'سري', 'سرية': 'سري', 'confidentiality': 'سري', 'خصوصيه': 'سري', 'privacy': 'سري',
  'سلامه': 'سلامه', 'integrity': 'سلامه', 'دقه': 'سلامه',
  'توافر': 'توافر', 'اتاح': 'توافر', 'متاح': 'توافر', 'availability': 'توافر',
  'تسرب': 'تسرب', 'تتسرب': 'تسرب', 'leak': 'تسرب', 'تسريب': 'تسرب',
  'تلاعب': 'تلاعب', 'tamper': 'تلاعب', 'تغيير': ['تغيير', 'تلاعب'], 'يغير': 'تغيير',
  'انقطاع': 'انقطاع', 'توقف': 'انقطاع', 'يقف': 'انقطاع', 'down': 'انقطاع', 'dos': 'انقطاع',
  'امن': 'امن', 'security': 'امن', 'حماي': 'حماي', 'protection': 'حماي', 'protect': 'حماي',
  'فيروس': 'فيروس', 'virus': 'فيروس', 'malware': 'فيروس', 'برمجيات': 'فيروس', 'برمجيه': 'فيروس',
  'هويه': 'هويه', 'identity': 'هويه', 'نطاق': 'نطاق', 'domain': 'نطاق', 'dns': 'نطاق',
  /* ذكاء اصطناعي */
  'ذكاء': 'ذكاء', 'ai': 'ذكاء', 'اصطناعي': 'اصطناعي', 'artificial': 'اصطناعي', 'intelligence': 'اصطناعي',
  'تعلم': 'تعلم', 'يتعلم': 'تعلم', 'اتعلم': 'تعلم', 'learning': 'تعلم', 'ml': 'تعلم',
  'ماشين': 'تعلم', 'ليرنينج': 'تعلم', 'machine': 'تعلم',
  'ديب': 'عميق', 'lيرنينج': 'عميق', 'deep': 'عميق', 'عميق': 'عميق', 'عميقه': 'عميق',
  'نموذج': 'نموذج', 'موديل': 'نموذج', 'موديلز': 'نموذج', 'model': 'نموذج', 'models': 'نموذج',
  'تدريب': 'تدريب', 'اتدرب': 'تدريب', 'يتدرب': 'تدريب', 'training': 'تدريب', 'train': 'تدريب',
  'متحيز': 'متحيز', 'متحيزه': 'متحيز', 'bias': 'متحيز', 'biased': 'متحيز', 'تحيز': 'متحيز',
  'قرار': 'قرار', 'قرارات': 'قرار', 'يقرر': 'قرار', 'decision': 'قرار',
  'تنبؤ': 'تنبؤ', 'تنبؤات': 'تنبؤ', 'توقع': 'تنبؤ', 'توقعات': 'تنبؤ', 'predict': 'تنبؤ', 'prediction': 'تنبؤ',
  'شبك': 'شبكه', 'عصبي': 'عصبي', 'عصبيه': 'عصبي', 'neural': 'عصبي',
  'طبق': 'طبق', 'طبقات': 'طبق', 'طبقه': 'طبق', 'layer': 'طبق', 'layers': 'طبق',
  'توليدي': 'توليدي', 'generative': 'توليدي', 'genai': 'توليدي', 'توليد': 'توليدي',
  'مجال': 'مجال', 'field': 'مجال', 'علم': 'مجال',
  /* وسائط وتصميم */
  'صور': ['صور', 'فيديو'], 'صوره': ['صور', 'فيديو'], 'image': 'صور', 'video': 'فيديو',
  'فيديو': 'فيديو', 'مرئي': 'فيديو', 'صوت': 'صوت', 'audio': 'صوت', 'sound': 'صوت',
  'راديو': 'راديو', 'radio': 'راديو', 'تلفزيون': 'تلفزيون', 'تليفزيون': 'تلفزيون', 'tv': 'تلفزيون', 'television': 'تلفزيون',
  'اتجاه': 'اتجاه', 'رايح': 'اتجاه', 'oneway': 'اتجاه',
  'مره': 'وقت', 'وقت': 'وقت', 'time': 'وقت',
  'جمهور': 'جمهور', 'audience': 'جمهور',
  'سكتش': ['مخطط', 'اولي'], 'sketch': ['مخطط', 'اولي'], 'wireframe': 'مخطط', 'مخطط': 'مخطط',
  'مبدئي': 'اولي', 'مبدئيه': 'اولي', 'اولي': 'اولي',
  'زخرف': 'مظهر', 'زخارف': 'مظهر', 'زينه': 'مظهر', 'مظهر': 'مظهر', 'شكل': 'مظهر', 'look': 'مظهر',
  'ذوق': 'تفضيل', 'اذواق': 'تفضيل', 'تفضيل': 'تفضيل', 'تفضيلات': 'تفضيل', 'preference': 'تفضيل',
  'نتفق': 'اتفاق', 'اتفق': 'اتفاق', 'يتفقوا': 'اتفاق', 'اتفاق': 'اتفاق', 'agree': 'اتفاق',
  'محتوي': 'محتوي', 'content': 'محتوي',
  'مستخدم': 'مستخدم', 'user': 'مستخدم', 'users': 'مستخدم', 'ناس': 'مستخدم',
  'راي': 'ملاحظه', 'ملاحظه': 'ملاحظه', 'ملاحظات': 'ملاحظه', 'ملاحظ': 'ملاحظه', 'feedback': 'ملاحظه',
  'نقيس': 'قياس', 'يقاس': 'قياس', 'قيس': 'قياس', 'measure': 'قياس', 'قياس': 'قياس',
  'نعدل': 'تعديل', 'عدل': 'تعديل', 'تعديل': ['تعديل', 'تغيير'], 'نكرر': 'متكرر', 'متكرر': 'متكرر',
  'الوان': 'لون', 'لون': 'لون', 'color': 'لون', 'خط': 'خط', 'خطوط': 'خط', 'font': 'خط'
};

/* مرادفات إضافية (نفسها في السيرفر) — بتوسّع القبول للعامية والإنجليزي والأسماء البديلة */
var ESSAY_SYN_ADD = {
  'باسورد': 'كلمه المرور', 'باسوورد': 'كلمه المرور', 'password': 'كلمه المرور', 'باسور': 'كلمه المرور',
  'كلمه السر': 'كلمه المرور', 'كلمة السر': 'كلمه المرور',
  'سوشيال': 'شبك', 'social': 'شبك', 'ميديا': 'وسايل', 'فيسبوك': 'شبك', 'واتساب': 'شبك', 'انستجرام': 'شبك', 'تويتر': 'شبك',
  'اونلاين': 'انترن', 'أونلاين': 'انترن', 'online': 'انترن', 'نت': 'انترن',
  'موبايل': 'هاتف', 'تليفون': 'هاتف', 'جوال': 'هاتف', 'mobile': 'هاتف', 'phone': 'هاتف',
  'كود': 'رمز', 'code': 'رمز', 'اكواد': 'رمز', 'أكواد': 'رمز', 'otp': 'رمز',
  'ايميل': 'بريد', 'إيميل': 'بريد', 'email': 'بريد', 'ميل': 'بريد',
  'بيت': 'منزل', 'البيت': 'منزل', 'شغل': 'عمل', 'يشتغل': 'عمل', 'اشتغل': 'عمل', 'شغال': 'عمل', 'بيشتغل': 'عمل', 'تشغيل': 'عمل',
  'بيشتغلوا': 'عمل', 'يشتغلوا': 'عمل', 'اشتغال': 'عمل', 'work': 'عمل', 'working': 'عمل', 'remote': 'بعيد',
  'شرا': 'شراء', 'بيشتري': 'شراء', 'يشتري': 'شراء', 'بيع': 'شراء', 'buy': 'شراء', 'shopping': 'تسوق', 'تسوق': 'تسوق',
  'عربيه': 'سياره', 'عربية': 'سياره', 'عربيات': 'سياره', 'car': 'سياره', 'vehicle': 'مركبه', 'مركبات': 'مركبه',
  'كاميرا': 'كاميرا', 'كاميرات': 'كاميرا', 'camera': 'كاميرا',
  'ماكينه': 'اله', 'ماكينة': 'اله', 'معدات': 'اله', 'الات': 'اله', 'machine': 'اله', 'machines': 'اله', 'equipment': 'اله',
  'مصنع': 'تصنيع', 'مصانع': 'تصنيع', 'factory': 'تصنيع', 'manufacturing': 'تصنيع',
  'جوده': 'جوده', 'quality': 'جوده', 'inspection': 'فحص',
  'توقع': 'تنبو', 'يتوقع': 'تنبو', 'predict': 'تنبو', 'predictive': 'تنبو', 'maintenance': 'صيانه', 'صيانة': 'صيانه',
  'سرعه': 'سرع', 'سريع': 'سرع', 'fast': 'سرع', 'speed': 'سرع', 'بيسرع': 'سرع',
  'داتا': 'بيان', 'data': 'بيان', 'dataset': 'بيان',
  'موديل': 'نموذج', 'model': 'نموذج', 'models': 'نموذج', 'موديلات': 'نموذج',
  'براوزر': 'متصفح', 'browser': 'متصفح', 'براوسر': 'متصفح',
  'server': 'خادم', 'servers': 'خادم', 'خوادم': 'خادم',
  'tunnel': 'نفق', 'tunneling': 'نفق',
  'مشفر': 'تشفير', 'encrypt': 'تشفير', 'encryption': 'تشفير', 'encrypted': 'تشفير', 'symmetric': 'متماثل',
  'شهادة': 'شهاد', 'certificate': 'شهاد', 'cert': 'شهاد',
  'دومين': 'نطاق', 'domain': 'نطاق',
  'لوجين': 'دخول', 'login': 'دخول', 'sign in': 'دخول',
  'استئصال': 'استيصال', 'eradication': 'استيصال', 'ازاله': 'استيصال', 'إزالة': 'استيصال',
  'containment': 'احتواء', 'عزل': 'احتواء', 'معزول': 'احتواء',
  'preparation': 'تحضير', 'استعداد': 'تحضير', 'تجهيز': 'تحضير',
  'detection': 'اكتشاف', 'كشف': 'اكتشاف',
  'استعاده': 'استعاده', 'recovery': 'استعاده', 'استرجاع': 'استعاده', 'استعادة': 'استعاده',
  'واجهه اماميه': 'واجه', 'frontend': 'واجه', 'front end': 'واجه', 'واجهه خلفيه': 'واجه', 'backend': 'واجه', 'back end': 'واجه',
  'قاعده بيانات': 'قاعده', 'database': 'قاعده', 'داتابيز': 'قاعده', 'db': 'قاعده',
  'structure': 'هيكل', 'بناء': 'هيكل',
  'تنسيق': 'مظهر', 'styling': 'مظهر', 'style': 'مظهر', 'color': 'لون',
  'interactive': 'تفاعل', 'interactivity': 'تفاعل', 'حركه': 'تفاعل',
  'headings': 'عنوان', 'heading': 'عنوان', 'paragraph': 'فقره',
  'image': 'صور', 'images': 'صور',
  'لينك': 'رابط', 'links': 'رابط', 'link': 'رابط', 'روابط': 'رابط',
  'تليفزيون': 'تلفزيون', 'tv': 'تلفزيون', 'television': 'تلفزيون', 'radio': 'راديو',
  'video': 'فيديو', 'audio': 'صوت', 'sound': 'صوت',
  'one way': 'اتجاه', 'oneway': 'اتجاه', 'باتجاه واحد': 'اتجاه',
  'audience': 'جمهور', 'people': 'جمهور',
  'spread': 'انتشار', 'wide': 'انتشار', 'reach': 'انتشار',
  'share': 'مشارك', 'sharing': 'مشارك', 'ينشر': 'نشر', 'post': 'نشر',
  'contrast': 'تباين', 'repetition': 'تكرار', 'alignment': 'محاذاه', 'proximity': 'تقارب',
  'consistency': 'اتساق', 'consistent': 'اتساق', 'موحد': 'اتساق', 'موحده': 'اتساق', 'موحدة': 'اتساق',
  'errors': 'خطا', 'اخطاء': 'خطا', 'أخطاء': 'خطا', 'error': 'خطا',
  'qualitative': 'نوعي', 'quantitative': 'كمي', 'numbers': 'رقم',
  'interviews': 'مقابل', 'interview': 'مقابل', 'observation': 'ملاحظ',
  'analytics': 'تحليل', 'metric': 'مؤشر', 'metrics': 'مؤشر', 'measure': 'قياس',
  'sample': 'عينه', 'عينة': 'عينه',
  'plan': 'خطه', 'تخطيط': 'خطه', 'خطط': 'خطه', 'do': 'تنفيذ', 'check': 'تحقق', 'act': 'تصرف',
  'مبادئ': 'مبدا', 'principle': 'مبدا', 'principles': 'مبدا',
  'عدالة': 'عدال', 'fairness': 'عدال', 'عدل': 'عدال', 'discrimination': 'تمييز', 'bias': 'تحيز', 'biased': 'تحيز',
  'شفافية': 'شفاف', 'transparency': 'شفاف', 'transparent': 'شفاف',
  'privacy': 'خصوص', 'private': 'خصوص',
  'accountability': 'مساءل', 'accountable': 'مساءل', 'responsibility': 'مسوول', 'مسؤولية': 'مسوول', 'مسئولية': 'مسوول',
  'ai': 'ذكاء', 'artificial intelligence': 'ذكاء',
  'machine learning': 'تعلم', 'ml': 'تعلم', 'deep learning': 'عميق', 'dl': 'عميق',
  'generative': 'توليدي', 'genai': 'توليدي', 'llm': 'توليدي',
  'hallucination': 'هلوس', 'هلوسة': 'هلوس',
  'neural network': 'عصبي', 'neural': 'عصبي', 'عصبيه': 'عصبي',
  'narrow ai': 'نطاق', 'narrow': 'نطاق', 'general ai': 'نطاق',
  'ar': 'معزز', 'augmented reality': 'معزز', 'vr': 'افتراضي', 'virtual reality': 'افتراضي',
  'edge computing': 'طرفي', 'cloud': 'سحاب', 'حوسبه سحابيه': 'سحاب',
  'qubit': 'كيوبت', 'qubits': 'كيوبت', 'bit': 'بت', 'moore': 'مور',
  'e commerce': 'تجار', 'ecommerce': 'تجار',
  'firewall': 'جدار', 'فايروول': 'جدار',
  'dmz': 'معزول', 'demilitarized': 'معزول',
  'zero trust': 'ثقه', 'trust': 'ثقه',
  'defense in depth': 'عمق', 'depth': 'عمق', 'layers': 'طبق', 'طبقه': 'طبق',
  'incident': 'حادث', 'incidents': 'حادث', 'حوادث': 'حادث',
  'risk': 'خطر', 'مخاطر': 'خطر', 'impact': 'اثر', 'likelihood': 'احتمال', 'probability': 'احتمال',
  'matrix': 'مصفوف', 'مصفوفة': 'مصفوف',
  'واجهه برمجه': 'api', 'request': 'طلب', 'requests': 'طلب', 'response': 'استجاب', 'resource': 'مورد'
};
Object.keys(ESSAY_SYN_ADD).forEach(function (k) { if (!ESSAY_SYN[k]) ESSAY_SYN[k] = ESSAY_SYN_ADD[k]; });

/* ---------- ٥) التوكنز ---------- */
function essayTokens(s) {
  var out = [], seen = {};
  function push(x) { if (x && !seen[x]) { seen[x] = 1; out.push(x); } }
  essayNorm(s).split(' ').forEach(function (w) {
    if (!w || ESSAY_STOP[w]) return;
    var st = essayStem(w);
    if (!st || ESSAY_STOP[st]) return;
    var alt = ESSAY_SYN[st] || ESSAY_SYN[w] || null;
    if (!alt) { push(st); return; }
    (Array.isArray(alt) ? alt : [alt]).forEach(function (a) {
      var one = ESSAY_SYN[a];
      var val = (typeof one === 'string') ? one : a;
      /* المرادف ممكن يكون أكتر من كلمة (كلمه المرور / قاعده بيانات / one way) */
      if (String(val).indexOf(' ') >= 0) { String(val).split(' ').forEach(function (p) { push(essayStem(p)); }); }
      else push(val);
    });
  });
  return out;
}

/* ---------- ٦) مطابقة كلمة ---------- */
function essayLev(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  var prev = [], cur = [], i, j;
  for (j = 0; j <= b.length; j++) prev[j] = j;
  for (i = 1; i <= a.length; i++) {
    cur[0] = i;
    var best = cur[0];
    for (j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (cur[j] < best) best = cur[j];
    }
    if (best > max) return max + 1;
    prev = cur.slice();
  }
  return prev[b.length];
}
function essayTokHit(t, toks) {
  for (var i = 0; i < toks.length; i++) {
    var s = toks[i];
    if (s === t) return true;
    if (s.length >= 3 && t.length >= 3 && (s.indexOf(t) === 0 || t.indexOf(s) === 0)) return true;
    if (t.length >= 4 && s.length >= 4 && essayLev(t, s, 1) <= 1) return true;
  }
  return false;
}

/* ---------- ٧) مطابقة صيغة (عبارة) ---------- */
function essayPhraseScore(wording, stToks) {
  var toks = essayTokens(wording);
  if (!toks.length) return { score: 0, len: 0, strong: false };
  var hit = 0, strong = false;
  toks.forEach(function (t) {
    if (essayTokHit(t, stToks)) { hit++; if (t.length >= 4) strong = true; }
  });
  return { score: hit / toks.length, len: toks.length, strong: strong };
}
function essayWordingHit(wording, stToks) {
  var r = essayPhraseScore(wording, stToks);
  if (r.score >= 1) return true;
  /* الصيغ الطويلة (٣ كلمات أو أكتر): تلتين الكلمات كفاية لو في كلمة معتبرة متطابقة */
  return r.len >= 3 && r.score >= 0.66 && r.strong;
}

/* ---------- ٨) الدرجة ---------- */
function essayCoverage(student, model) {
  var st = essayTokens(student), md = essayTokens(model);
  if (!st.length || !md.length) return { cover: 0, matched: 0, total: md.length };
  var matched = 0;
  md.forEach(function (m) { if (essayTokHit(m, st)) matched++; });
  return { cover: matched / md.length, matched: matched, total: md.length };
}

/* نفس محرك السيرفر: عناصر الإجابة (بنود الإجابة النموذجية) بتتقسم وتتحسب واحدة واحدة */
function essayUnits(model) {
  var raw = String(model || '').replace(/[□▪◾●·◆]/g, '•');
  var parts = raw.split(/\s*(?:•|؛|;|\n|\.\s+|؟\s*!?\s*)\s*/);
  var out = [];
  parts.forEach(function (p) {
    p = String(p || '').trim(); if (!p) return;
    p.split(/\s*(?:[-–—•]\s*(?=[٠-٩0-9])|\d{1,2}\s*[\.\)\-]|[٠-٩]{1,2}\s*[\.\)\-])\s*/).forEach(function (sp) {
      sp = String(sp || '').trim(); if (!sp) return;
      sp.split(/\s*(?:أما|اما|بينما|بين ما)\s+/).forEach(function (q) { q = String(q || '').trim(); if (q) out.push(q); });
    });
  });
  if (out.length < 2) out = raw.split(/[.؟!]\s+/).map(function (x) { return x.trim(); }).filter(function (x) { return x; });
  var uniq = [], seen = {};
  out.forEach(function (u) { var k = essayNorm(u); if (!k || seen[k]) return; if (!essayTokens(u).length) return; seen[k] = 1; uniq.push(u); });
  return uniq;
}
function essayUnitHit(unit, toks, thr) {
  if (essayWordingHit(unit, toks)) return true;
  var t = essayTokens(unit);
  if (!t.length) return false;
  var h = 0;
  t.forEach(function (x) { if (essayTokHit(x, toks)) h++; });
  return h >= 1 && (h / t.length) >= (thr || 0.4);
}
/* التقييم بالعناصر لما الإجابة النموذجية متاحة (زي السيرفر بالظبط) */
function essayGradeByElements(text, model) {
  var toks = essayTokens(text);
  var mt = essayTokens(model);
  if (!toks.length || !mt.length) return { score: 0, hits: 0, total: 0, ok: false };
  var m = 0; mt.forEach(function (t) { if (essayTokHit(t, toks)) m++; });
  var cover = m / mt.length;
  var units = essayUnits(model);
  var thr = (toks.length <= 30) ? 0.3 : 0.4;
  var hits = 0;
  units.forEach(function (u) { if (essayUnitHit(u, toks, thr)) hits++; });
  var n = Math.max(1, Math.ceil(units.length * 0.6));
  if (units.length) n = Math.min(n, units.length);
  var elem = units.length ? Math.min(1, hits / n) : 0;
  var score = Math.max(Math.min(1, cover / 0.35), elem * 0.97);
  if (units.length >= 2) {
    if (hits === 0) score = Math.min(score, 0.12);
    else if (elem < 0.5) score = Math.min(score, 0.6);
  } else {
    if (hits === 0 && cover < 0.3) score = Math.min(score, 0.12);
  }
  if (cover < 0.10 && hits === 0) score = 0;
  return { score: Math.round(score * 1000) / 1000, hits: hits, total: units.length, cover: Math.round(cover * 100) / 100, ok: score >= 0.6 };
}

function essayGrade(lid, x, student) {
  var text = String(student || '');
  var toks = essayTokens(text);
  var ord = essayOrdinal(lid, x);
  /* مفتاح درجة الذكاء الاصطناعي: السيرفر بيرجّعها برقم السؤال في الدرس (idx)،
     والواجهة كانت بتدور بالرقم الترتيبي للمقالي (ord) — بنجرب الاتنين. */
  var idx = -1;
  try { var src = (typeof T1_QUESTIONS !== 'undefined' && T1_QUESTIONS[lid]) ? T1_QUESTIONS[lid] : null; if (src) idx = src.indexOf(x); } catch (eI) {}
  try {
    var bag = window.__AI_ESSAY || null;
    var _ai = bag ? (bag[lid + '|' + ord] || (idx >= 0 ? bag[lid + '|' + idx] : null)) : null;
    if (_ai && typeof _ai.score === 'number') return { score: _ai.score, matched: 0, needed: 0, total: 0, ok: _ai.score >= 0.6, ai: true, conf: _ai.conf || 'high', note: _ai.note || '' };
  } catch (eA) {}
  var key = (typeof ESSAY_KEYS !== 'undefined' && ESSAY_KEYS[lid]) ? ESSAY_KEYS[lid][ord] : null;
  if (!key) {
    var model = (x && x.a) ? String(x.a) : '';
    if (!model) return { score: 0, matched: 0, needed: 0, total: 0, fallback: true, noModel: true, ok: false };
    var g = essayGradeByElements(text, model);
    return { score: g.score, matched: g.hits, needed: 0, total: g.total, fallback: true, ok: g.ok };
  }
  var matched = 0;
  key.e.forEach(function (group) {
    if (group.some(function (w) { return essayWordingHit(w, toks); })) matched++;
  });
  var score = Math.min(1, matched / key.n);
  return { score: score, matched: matched, needed: key.n, total: key.e.length, ok: score >= 0.6 };
}
