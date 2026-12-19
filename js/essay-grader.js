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
      push((typeof one === 'string') ? one : a);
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

function essayGrade(lid, x, student) {
  var text = String(student || '');
  var toks = essayTokens(text);
  var ord = essayOrdinal(lid, x);
  /* لو التصحيح بالمعنى (موديل جوجل) رد، درجته هي المعتمدة */
  try { var _ai = window.__AI_ESSAY && window.__AI_ESSAY[lid + '|' + ord]; if (_ai && typeof _ai.score === 'number') return { score: _ai.score, matched: 0, needed: 0, total: 0, ok: _ai.score >= 0.6, ai: true, conf: _ai.conf || 'high', note: _ai.note || '' }; } catch (eA) {}
  var key = (typeof ESSAY_KEYS !== 'undefined' && ESSAY_KEYS[lid]) ? ESSAY_KEYS[lid][ord] : null;
  if (!key) {
    var c = essayCoverage(text, x && x.a ? x.a : '');
    var ok0 = c.cover >= 0.6;
    return { score: ok0 ? 1 : Math.min(0.5, c.cover), matched: c.matched, needed: 0, total: c.total, fallback: true, ok: ok0 };
  }
  var matched = 0;
  key.e.forEach(function (group) {
    if (group.some(function (w) { return essayWordingHit(w, toks); })) matched++;
  });
  var score = Math.min(1, matched / key.n);
  return { score: score, matched: matched, needed: key.n, total: key.e.length, ok: score >= 0.6 };
}
