/*************************************************************************
 * الاختبارات الشاملة 1-4 (واحد لكل وحدة): 50 سؤالًا = 35 موضوعي + 15 مقالي
 * كل الأسئلة مسحوبة من أسئلة التقييمات الرسمية (T1_ASSESS) دون أي إضافة.
 * الموضوعي: فقط الأسئلة التي لها خيارات حقيقية.
 *************************************************************************/
/*
   دروس كل وحدة في امتحانها الشامل. لو ضفت درس جديد للوحدة، ضيفه هنا
   عشان يدخل في اختيار أسئلة الشامل بتاعها.
 */
const T1_EXAM_UNITS = {1:['1-1','1-2','1-3','1-4'],2:['2-1','2-2','2-3'],3:['3-1','3-2','3-3'],4:['4-1','4-2','4-3','4-4']};
/*
   أسماء الوحدات اللي بتظهر في عنوان الامتحان وعلى ورقة الطباعة.
 */
const T1_EXAM_UNIT_NAME = {1:'الوحدة الأولى',2:'الوحدة الثانية',3:'الوحدة الثالثة',4:'الوحدة الرابعة','term':'الترم الأول كامل'};
window.__t1ex = window.__t1ex || {};

function t1Norm(s) {
  return String(s || '')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .toLowerCase()
    .replace(/[^\u0621-\u064Aa-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ').trim();
}
const T1_STOP = new Set(['في','من','على','الي','عن','هذا','هذه','ذلك','التي','الذي','التى','هو','هي','ان','او','ثم','كما','مع','بين','عند','كل','ما','لا','قد','لم','كان','يكون','تكون','او','اي','به','بها','له','لها','ايضا','حيث','اذا','الى','هناك','فقط','بعد','قبل','خلال','وهو','وهي']);
function t1Stem(w) {
  w = w.replace(/^(وال|بال|لل|كال|فال)/, '').replace(/^(ال|و|ب|ل|ك|ف)(?=.{3,})/, '');
  w = w.replace(/(ات|ون|ين|ان|ها|هم|ه|ي|ا)$/, m => '');
  return w;
}
function t1Terms(s) {
  return t1Norm(s).split(' ').filter(w => w.length > 1 && !T1_STOP.has(w)).map(t1Stem).filter(w => w.length > 1);
}
/*
   تصحيح المقالي المحلي (بدون سيرفر): بيقارن كلمات إجابة الطالب بكلمات الإجابة النموذجية.
   الأرقام دي هي حدود القبول:
     matched >= 3  ⇒ لازم 3 كلمات مشتركة على الأقل
     cover >= 0.6  ⇒ 60% من كلمات النموذج موجودة
     mset.size <= 4 ⇒ لو النموذج قصير (4 كلمات أو أقل)، 90% كفاية.
   لو شدّدت الأرقام، درجات الطلاب هتقل. التصحيح الرسمي على السيرفر — ده احتياطي.
 */
function t1Grade(student, model) {
  const st = t1Terms(student), md = t1Terms(model);
  if (!st.length || !md.length) return {ok: false, cover: 0, dice: 0, matched: 0};
  const sset = new Set(st), mset = new Set(md);
  let matched = 0;
  mset.forEach(m => { if (sset.has(m) || [...sset].some(s => s.length > 3 && m.length > 3 && (s.startsWith(m) || m.startsWith(s)))) matched++; });
  const cover = matched / mset.size;
  let inter = 0; sset.forEach(s => { if (mset.has(s)) inter++; });
  const dice = 2 * inter / (sset.size + mset.size);
  const ok = matched >= 3 && (dice >= 0.9 || cover >= 0.6) || (mset.size <= 4 && cover >= 0.9);
  return {ok, cover, dice, matched};
}

function t1ShuffleSample(arr, n) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a.slice(0, n);
}
function t1Split(total, parts) { const b = Math.floor(total / parts), r = total % parts; return Array.from({length: parts}, (_, i) => b + (i < r ? 1 : 0)); }
function t1Diff(it) {
  if (it.type === 'mcq') return it.x.mcq.stem.length + it.x.mcq.opts.reduce((n, o) => n + o.length, 0) * 0.6 + (it.x.mcq.opts[it.x.mcq.correct] || '').length;
  return (it.x.a || '').length;
}
/* ================= نسخة ٣: الورقة من السيرفر، والتصحيح عند التسليم =================
   الطالب بيختار، الاختيار بيتسجل ومفيش أي رد صح/غلط، وفي «تسليم» السيرفر بيرجّع
   الدرجة والتصحيح كامل بالمفاتيح والإجابات النموذجية. */

function t1ExamFromServer(u, d) {
  var Q = (typeof T1_QUESTIONS !== 'undefined') ? T1_QUESTIONS : {};
  var list = (d.list || []).map(function (ref, i) {
    var lid = String(ref[0]), idx = Number(ref[1]);
    var q = (Q[lid] || [])[idx] || {};
    var type = (q.qtype === 'موضوعي') ? 'mcq' : 'essay';
    return { type: type, lid: lid, i: idx, x: q, id: (u === 'term' ? 'exterm-' : 'ex' + u + '-') + i };
  });
  return { u: u, list: list, res: {}, ans: {}, picks: {}, finished: false, nm: d.nm, ne: d.ne };
}

function t1ExamStart(u) {
  return window.aSrv('examstart2', { u: String(u) }).then(function (d) {
    if (!d || !d.ok || !d.list || !d.list.length) {
      try { console.warn('[exam-gen] تعذّر تجهيز ورقة الامتحان', u, d ? (d.error || 'empty_list') : 'no_response'); } catch (e) { }
      return null;
    }
    return t1ExamFromServer(u, d);
  });
}

/* بعد ريفريش في وسط الامتحان: السيرفر مش عارف إن الجلسة بدأت، فبنعيد تسجيل البداية
   (من غير ما نستبدل أسئلة الطالب ولا إجاباته) عشان التسليم يتقبل. */
var __examStartPinged = {};
function t1PingExamStart(u) {
  try {
    var ex = window.__t1ex && window.__t1ex[u];
    if (!ex || ex.finished || !ex.list || !ex.list.length) return;
    if (__examStartPinged[u]) return;
    __examStartPinged[u] = 1;
    window.aSrv('examstart2', { u: String(u) });
  } catch (e) { }
}

/* الامتحان المسلَّم بيفضل مسلَّم: بنعرض النتيجة بس، ومفيش محاولة جديدة غير لما المعلم يعمل إعادة */
function t1ShowResultOnly(u) {
  var g = null;
  try { g = window.ictGradeCache ? window.ictGradeCache(String(u)) : null; } catch (e) { }
  window.__t1ex = window.__t1ex || {};
  var ex = window.__t1ex[u];
  if (!ex) { ex = { u: u, list: [], res: {}, ans: {}, picks: {} }; window.__t1ex[u] = ex; }
  ex.finished = true;
  if (!ex.marks) ex.marks = { ver: 3, total: (g && typeof g.s === 'number') ? g.s : null, max: (g && g.n) || (u === 'term' ? 80 : 50) };
  appState.selectedLessonId = 't1-exam-' + u;
  if (appState.activeTab !== 'lessons') switchTab('lessons');
  renderLessonExplorer();
  try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e2) { }
  return ex;
}

function showT1Exam(u, fresh) {
  var have = window.__t1ex && window.__t1ex[u] && window.__t1ex[u].list && window.__t1ex[u].list.length;
  /* مسلَّم قبل كده (حتى بعد قفل الصفحة أو ضغط «اختبار جديد»): النتيجة بس */
  var doneBefore = false;
  try {
    doneBefore = !!((window.__t1ex && window.__t1ex[u] && window.__t1ex[u].finished) || (window.ictGradeCache && window.ictGradeCache(String(u))));
  } catch (e0) { }
  /* شامل الترم: طول ما فيه محاولات فاضلة، «محاولة جديدة» لازم تفتح ورقة جديدة
     حتى لو الدرجة القديمة لسه متكاشة على الجهاز أو ex.finished = true */
  if (doneBefore && u === 'term') {
    try {
      var tInfo = t1TermInfo();
      if (tInfo && tInfo.attempt && tInfo.attempts && tInfo.attempt < tInfo.attempts) doneBefore = false;
    } catch (e1) { }
  }
  if (doneBefore && (!have || fresh)) { return Promise.resolve(t1ShowResultOnly(u)); }
  if (have) t1PingExamStart(u);
  if (!fresh && have) {
    appState.selectedLessonId = 't1-exam-' + u;
    if (appState.activeTab !== 'lessons') switchTab('lessons');
    renderLessonExplorer();
    window.scrollTo({top: 0, behavior: 'smooth'});
    return Promise.resolve(window.__t1ex[u]);
  }
  window.__t1ex = window.__t1ex || {};
  window.__t1ex[u] = { u: u, list: [], res: {}, ans: {}, picks: {}, finished: false, pending: true };
  appState.selectedLessonId = 't1-exam-' + u;
  if (appState.activeTab !== 'lessons') switchTab('lessons');
  renderLessonExplorer();
  return t1ExamStart(u).then(function (ex) {
    if (!ex) { window.__t1ex[u].pending = false; window.__t1ex[u].failed = true; renderLessonExplorer(); return null; }
    window.__t1ex[u] = ex;
    renderLessonExplorer();
    window.scrollTo({top: 0, behavior: 'smooth'});
    return ex;
  });
}

function showT1TermExam(fresh) { return showT1Exam('term', fresh); }

/* اختيار بيتسجل بس — مفيش تصحيح هنا */
/* لون الاختيار والتصحيح: بيتظبط بالستايل المباشر ومعاه لون النص، عشان الوضع الليلي ما يخفيش الإجابة */
function t1OptPaint(b, kind) {
  var dark = false;
  try { dark = document.documentElement.classList.contains('dark'); } catch (e) {}
  var bg = '', bd = '', fg = '';
  if (kind === 'pick') { bg = dark ? '#1e3a8a' : '#dbeafe'; bd = dark ? '#60a5fa' : '#3b82f6'; fg = dark ? '#dbeafe' : '#0f172a'; }
  else if (kind === 'ok') { bg = dark ? '#065f46' : '#d1fae5'; bd = dark ? '#34d399' : '#10b981'; fg = dark ? '#d1fae5' : '#064e3b'; }
  else if (kind === 'bad') { bg = dark ? '#7f1d1d' : '#fee2e2'; bd = dark ? '#f87171' : '#ef4444'; fg = dark ? '#fee2e2' : '#7f1d1d'; }
  b.style.backgroundColor = bg; b.style.borderColor = bd; b.style.color = fg;
  var kids = b.querySelectorAll('*');
  for (var i = 0; i < kids.length; i++) { kids[i].style.color = fg; }
}

function examPick(u, i, picked) {
  var ex = window.__t1ex[u]; if (!ex || ex.finished) return;
  var it = ex.list[i]; if (!it || it.type !== 'mcq') return;
  if (!ex.picks) ex.picks = {};
  ex.picks[i] = picked;
  ex.res[it.id] = { picked: picked };
  var box = document.getElementById(it.id + '-mc');
  if (box) box.querySelectorAll('button[data-opt]').forEach(function (b) {
    var k = parseInt(b.dataset.opt, 10);
    var on = k === picked;
    b.classList.toggle('bg-blue-100', on); b.classList.toggle('dark:bg-blue-900/40', on);
    b.classList.toggle('border-blue-500', on); b.classList.toggle('text-blue-900', on); b.classList.toggle('dark:text-blue-100', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    /* اللون بالستايل المباشر: كلاسات الخلفية بتتغلب على bg-white في CSS الموقع */
    t1OptPaint(b, on ? 'pick' : '');
  });
  var fb = document.getElementById(it.id + '-fb');
  if (fb) { fb.classList.add('hidden'); fb.textContent = ''; }
}

/* قاعدة الكلمات: نفس قاعدة js/essay-words.js ونفس قاعدة السيرفر بالظبط.
   أي تعديل هنا لازم يتعمل في التلاتة، وإلا الطالب هيشوف نتيجتين مختلفتين. */
/* قاعدة الكلمات: نفس قاعدة js/essay-words.js ونفس قاعدة السيرفر بالظبط.
   الإجابة المقالية تتحسب بس لو فيها ١٠ كلمات حقيقية مختلفة على الأقل. */
function t1Real(text) {
  try { if (typeof window.ictRealWords === 'function') return window.ictRealWords(text); } catch (e) {}
  var v = String(text == null ? '' : text).trim();
  var n = v ? v.split(/\s+/).length : 0;
  return { ok: n >= 10, count: n, min: 10 };
}
function t1RealOk(text) { return t1Real(text).ok; }

/* بنشيل علامات النقص من محاولة قديمة قبل أي فحص جديد */
function t1ClearMissing() {
  var cards = document.querySelectorAll('.t1-miss-card');
  for (var i = 0; i < cards.length; i++) {
    cards[i].style.outline = '';
    cards[i].classList.remove('t1-miss-card');
    var tg = cards[i].querySelector('.t1-miss-tag');
    if (tg) tg.parentNode.removeChild(tg);
  }
}

/* تعليم الأسئلة الناقصة وروح لأول واحد فيها */
function t1MarkMissing(u, list) {
  var ex = window.__t1ex && window.__t1ex[u];
  if (!ex || !ex.list) return;
  list.forEach(function (num) {
    var it = ex.list[num - 1]; if (!it) return;
    var box = document.getElementById(it.id + '-ta') || document.getElementById(it.id + '-mc');
    var card = box && box.closest ? box.closest('.rounded-2xl') : null;
    if (!card) return;
    card.classList.add('t1-miss-card');
    card.style.outline = '3px solid #dc2626';
    card.style.outlineOffset = '2px';
    if (!card.querySelector('.t1-miss-tag')) {
      var tag = document.createElement('div');
      tag.className = 't1-miss-tag';
      tag.style.cssText = 'margin-top:8px;font-weight:800;font-size:12px;color:#b91c1c';
      tag.textContent = it.type === 'essay' ? ('ناقص — س' + num + ': اكتب 10 كلمات مختلفة على الأقل من غير تكرار') : ('ناقص — س' + num + ': اختر إجابة');
      card.appendChild(tag);
    }
  });
  var first = ex.list[list[0] - 1];
  if (!first) return;
  /* لو أول سؤال ناقص مقالي، نوديه لصفحته في المقالي الأول */
  if (first.type === 'essay' && typeof t1EssayPaint === 'function') {
    try {
      var cards = t1EssayCards();
      var idx = -1;
      for (var k = 0; k < cards.length; k++) { if (cards[k].querySelector('#' + first.id + '-ta')) { idx = k; break; } }
      if (idx >= 0 && typeof T1_ESSAY_PG !== 'undefined' && typeof T1_ESSAY_PER !== 'undefined') {
        T1_ESSAY_PG = Math.floor(idx / T1_ESSAY_PER);
        t1EssayPaint();
      }
    } catch (eP) {}
  }
  var el = document.getElementById(first.id + '-ta') || document.getElementById(first.id + '-mc');
  if (el && el.scrollIntoView) {
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    try { el.focus({ preventScroll: true }); } catch (eF) {}
  }
}

/* نص المقالي بيتسجل بس */
function examCheckEssay(u, i) {
  var ex = window.__t1ex[u]; if (!ex || ex.finished) return;
  var it = ex.list[i]; if (!it || it.type !== 'essay') return;
  if (!ex.ans) ex.ans = {};
  var ta = document.getElementById(it.id + '-ta');
  var v = ta ? String(ta.value || '') : String((ex.ans && ex.ans[i]) || '');
  ex.ans[i] = v;
  var rw = t1Real(v);
  var fb = document.getElementById(it.id + '-fb');
  if (fb) {
    fb.classList.remove('hidden');
    fb.className = 'p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 text-xs font-bold text-slate-600 dark:text-slate-300';
    fb.textContent = !String(v || '').trim() ? 'اكتب إجابتك الأول.'
      : (rw.ok ? ('تم حفظ إجابتك (' + rw.count + ' كلمة) — هتتصحح مع التسليم.')
               : ('كتبت ' + rw.count + ' كلمة حقيقية من ' + rw.min + ' — كمّل إجابتك عشان تتحسب وتقدر تسلّم.'));
  }
}

function examEssayEach(ex) {
  /* درجة السؤال المقالي = أقصى درجة للمقالي على عدد أسئلته (من السيرفر).
     قبل كده كانت 25 ثابتة، فلو السيرفر بيقول المقالي من 20 كان الطالب
     ممكن يجيب 25 في خانة من 20. */
  var n = ex.list.filter(function (it) { return it.type === 'essay'; }).length;
  var max = (ex && ex.marks && Number(ex.marks.essayMax)) || 25;
  return n ? max / n : 0;
}
function examRound(v) { return Math.round(v * 100) / 100; }
var EXAM_LETTERS = ['أ', 'ب', 'ج', 'د'];

/* رسم التصحيح اللي رجع من السيرفر */
function t1PaintCorrection(u, d) {
  var ex = window.__t1ex[u]; if (!ex) return;
  var items = d.items || {};
  ex.list.forEach(function (it, i) {
    var r = items[i]; if (!r) return;
    if (it.type === 'mcq') {
      ex.res[it.id] = { picked: r.picked, ok: !!r.right, right: r.correct };
      var box = document.getElementById(it.id + '-mc');
      if (box) box.querySelectorAll('button[data-opt]').forEach(function (b) {
        var k = parseInt(b.dataset.opt, 10);
        b.disabled = true;
        b.classList.remove('bg-blue-100', 'dark:bg-blue-900/40', 'border-blue-500', 'text-blue-900', 'dark:text-blue-100');
        if (k === r.correct) { b.classList.add('bg-emerald-100', 'dark:bg-emerald-900/50', 'border-emerald-500', 'text-emerald-900', 'dark:text-emerald-100'); t1OptPaint(b, 'ok'); }
        else if (k === r.picked) { b.classList.add('bg-red-100', 'dark:bg-red-900/40', 'border-red-500', 'text-red-900', 'dark:text-red-100'); t1OptPaint(b, 'bad'); }
        else { t1OptPaint(b, ''); }
      });
      var fb = document.getElementById(it.id + '-fb');
      if (fb) {
        fb.classList.remove('hidden');
        var m = it.x && it.x.mcq ? it.x.mcq : null;
        var txt = m && m.opts && m.opts[r.correct] !== undefined ? EXAM_LETTERS[r.correct] + ') ' + m.opts[r.correct] : '';
        fb.className = 'p-3 rounded-xl border text-xs sm:text-sm font-extrabold leading-relaxed ' + (r.right
          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200'
          : 'bg-red-50 dark:bg-red-950/30 border-red-300 dark:border-red-700 text-red-900 dark:text-red-200');
        fb.textContent = r.right ? '✔ إجابة صحيحة' : ('✘ إجابة غير صحيحة — الإجابة الصحيحة: ' + txt);
      }
      return;
    }
    ex.res[it.id] = { ok: !!r.right, score: Number(r.score || 0) };
    var ta = document.getElementById(it.id + '-ta'); if (ta) ta.readOnly = true;
    var bt = document.getElementById(it.id + '-bt'); if (bt) bt.classList.add('hidden');
    var fb2 = document.getElementById(it.id + '-fb');
    if (fb2) {
      var each = examEssayEach(ex);
      fb2.classList.remove('hidden');
      fb2.className = 'p-3.5 rounded-xl border text-xs sm:text-sm font-bold leading-relaxed whitespace-pre-line ' + (r.right
        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200'
        : 'bg-red-50 dark:bg-red-950/30 border-red-300 dark:border-red-700 text-red-900 dark:text-red-200');
      /* الدرجة بقت من المصحح الذكي (السيرفر) — بنفرّق بينها وبين التصحيح المحلي
         وبين «تصحيح آلي احتياطي» اللي لازم يتعرض للطالب كإنه محتاج مراجعة مستر وليد. */
      var _sc = Number(r.score || 0), _mk = examRound(_sc * each), _mx = examRound(each);
      var _src = String(r.src || 'local'), _head = '';
      if (_src === 'ai') {
        _head = (r.right ? '✔ ' : '✘ ') + 'درجة المقالي من المصحح الذكي: ' + _mk + ' من ' + _mx + ' (' + Math.round(_sc * 100) + '٪)' + (r.verdict ? ' — ' + r.verdict : '');
      } else if (_src === 'fallback' || r.fb) {
        _head = '⚠ تصحيح آلي احتياطي — محتاجة مراجعة مستر وليد — الدرجة: ' + _mk + ' من ' + _mx + ' (' + Math.round(_sc * 100) + '٪)';
        fb2.className = 'p-3.5 rounded-xl border text-xs sm:text-sm font-bold leading-relaxed whitespace-pre-line bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200';
      } else {
        _head = (r.right ? '✔ تُحتسب صحيحة' : '✘ الدرجة بحسب ما غطّيت') + ' — غطّيت ' + r.matched + ' من ' + r.total + ' عناصر (' + Math.round(_sc * 100) + '٪) — الدرجة: ' + _mk + ' من ' + _mx;
      }
      if (r.note) _head += '\n' + r.note;
      fb2.textContent = _head + '\n\nالإجابة النموذجية:\n' + (r.model || '');

    }
  });
}

/* ===== شامل الترم: محاولات (٣ بالكتير) — زرار «محاولة جديدة» ومعلومات المحاولة =====
   المعلومات دي للعرض بس: السيرفر هو اللي بيحسب المحاولة والمتوسط ويرفض الرابعة. */
function t1TermInfo(v) {
  try {
    if (v === undefined) return JSON.parse(localStorage.getItem('ict_t1term_attempt_v1') || 'null');
    if (v === null) { localStorage.removeItem('ict_t1term_attempt_v1'); return null; }
    localStorage.setItem('ict_t1term_attempt_v1', JSON.stringify(v));
  } catch (e) {}
  return null;
}
function t1TermNewAttemptBtn(box, next, total) {
  if (!box) return null;
  var b = document.createElement('button');
  b.type = 'button'; b.id = 'ex-again-term';
  b.className = 'mt-2 w-full px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-extrabold';
  b.textContent = '🔀 محاولة جديدة (محاولة ' + next + ' من ' + (total || 3) + ')';
  b.onclick = function () {
    if (!confirm('تبدأ محاولة جديدة بأسئلة مختلفة؟\nالمحاولة الجديدة بتتحسب من الـ' + (total || 3) + '، ودرجتك النهائية هي متوسط المحاولات.')) return;
    try { showT1TermExam(true); } catch (e) {}
  };
  box.appendChild(b);
  return b;
}
/* إعادة عرض امتحان شامل الترم المتسلَّم بعد ريفرش: من غير ما نبعت تسليم تاني للسيرفر
   (التسليم التاني كان بياخد محاولة من الـ٣ من غير ما الطالب يعمل حاجة). */
window.t1TermShowSubmitted = function () {
  var box = document.getElementById('exam-result');
  var info = t1TermInfo();
  var fb = document.getElementById('ex-finish-term'); if (fb) fb.classList.add('hidden');
  var nb = document.getElementById('ex-new-term'); if (nb) nb.classList.add('hidden');
  if (!box) return;
  box.classList.remove('hidden');
  if (info && info.done) {
    box.className = 'p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-200 space-y-1';
    box.innerHTML = '<div class="text-base font-extrabold">خلّصت الـ' + (info.attempts || 3) + ' محاولات</div>'
      + '<div class="text-sm font-bold">درجتك النهائية هي متوسط محاولاتك: ' + (info.avg !== undefined && info.avg !== null ? info.avg : '—') + ' من ' + (info.max || 80) + '.</div>'
      + '<div class="text-xs font-bold">كلم مستر وليد لو محتاج محاولة زيادة.</div>';
    return;
  }
  box.className = 'p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 space-y-1';
  var left = (info && info.attempt && info.attempts) ? (info.attempts - info.attempt) : 1;
  box.innerHTML = '<div class="text-base font-extrabold">الاختبار ده متسلَّم — إجاباتك مقفولة والدرجة اتسجلت.</div>'
    + (info && info.attempt ? '<div class="text-sm font-extrabold">محاولة ' + info.attempt + ' من ' + (info.attempts || 3) + ' — متوسطك الحالي: ' + info.avg + ' من ' + (info.max || 80) + '</div>' : '')
    + (left > 0 ? '<div class="text-sm font-bold">عايز تحسّن درجتك؟ ابدأ محاولة جديدة بأسئلة مختلفة.</div>' : '<div class="text-xs font-bold">كلم مستر وليد لو محتاج محاولة زيادة.</div>');
  if (left > 0) { var next = (info && info.attempt ? info.attempt + 1 : 2); t1TermNewAttemptBtn(box, next, (info && info.attempts) || 3); }
};

/* تقريب الدرجات المعروضة لرقم واحد بعد العلامة (7.15 → 7.2) — العرض بس، الحساب زي ما هو */
function t1FmtG(v) { var n = Number(v); if (!isFinite(n)) return v; return Math.round(n * 10) / 10; }

/* إعادة عرض نتيجة امتحان شامل (وحدة) متسلَّم بعد ريفريش — من المحفوظ،
   من غير أي تسليم جديد للسيرفر (التسليم التاني كان بياخد محاولة ويمسح الدرجة من قدام الطالب). */
window.t1UnitShowSubmitted = function (u) {
  try {
    var ex = window.__t1ex && window.__t1ex[u];
    var m = ex && ex.marks;
    if (!m || typeof m.total !== 'number') return false;
    var box = document.getElementById('exam-result');
    if (!box) return false;
    box.classList.remove('hidden');
    box.className = 'p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 space-y-1';
    box.innerHTML = '<div class="text-base font-extrabold">✅ تم التسليم بنجاح</div>'
      + '<div class="text-base font-extrabold">النتيجة: ' + Math.round(Number(m.total)) + ' / ' + Math.round(Number(m.max) || 50) + '</div>'
      + '<div class="text-sm font-bold">الموضوعي: ' + t1FmtG(m.mcq) + ' / ' + (m.mcqMax || 25) + (m.nm ? ' (' + m.right + ' من ' + m.nm + ' سؤالًا)' : '') + '</div>'
      + '<div class="text-sm font-bold">المقالي: ' + t1FmtG(m.essay) + ' / ' + (m.essayMax || 25) + '</div>'
      + '<div class="text-sm font-bold">التصحيح كامل تحت كل سؤال.</div>';
    var nb = document.getElementById('ex-new-' + u); if (nb) nb.classList.add('hidden');
    var fb = document.getElementById('ex-finish-' + u);
    if (fb && fb.parentNode && fb.parentNode.parentNode) {
      var sbox = document.createElement('div');
      sbox.className = 'mt-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-700 px-4 py-3 text-center text-xs sm:text-sm font-extrabold text-emerald-800 dark:text-emerald-200';
      sbox.textContent = '✅ تم التسليم بنجاح — الإجابات مقفولة والدرجة ظهرت تحت.';
      try { fb.parentNode.parentNode.replaceChild(sbox, fb.parentNode); } catch (eR) {}
    }
    return true;
  } catch (e) { return false; }
};

/* نتيجة مسلَّمة موجودة على الحساب/الجهاز من غير marks محلية (تسليم قديم قبل ما نخزّن marks).
   ممنوع نعيد التسليم: إعادة التسليم بتعيد تصحيح المقالي وبتغيّر الدرجة اللي اتسجلت. */
window.t1UnitShowStored = function (u) {
  try {
    var box = document.getElementById('exam-result');
    if (!box) return false;
    var sc = null;
    try {
      var cu = (window.appState && appState.currentUser) || {};
      var e = cu.examScores && cu.examScores[String(u)];
      if (e && typeof e.s === 'number') sc = e;
    } catch (e1) { }
    if (!sc) { try { sc = (typeof window.ictGradeCache === 'function') ? window.ictGradeCache(String(u)) : null; } catch (e2) { } }
    box.classList.remove('hidden');
    if (sc && typeof sc.s === 'number') {
      box.className = 'p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 space-y-1';
      box.innerHTML = '<div class="text-base font-extrabold">✅ تم التسليم بنجاح</div>'
      + '<div class="text-base font-extrabold">النتيجة: ' + t1FmtG(sc.s) + ' / ' + (sc.n || 50) + '</div>'
        + '<div class="text-sm font-bold">دي الدرجة المسجّلة في حسابك وقت التسليم — الإجابات مقفولة.</div>';
    } else {
      box.className = 'p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-300 dark:border-blue-700 text-blue-900 dark:text-blue-200 space-y-1';
      box.innerHTML = '<div class="text-base font-extrabold">تم تسليم الاختبار — الإجابات مقفولة.</div>'
        + '<div class="text-sm font-bold">درجتك محفوظة في حسابك وبتظهر في الرئيسية.</div>';
    }
    var nb = document.getElementById('ex-new-' + u); if (nb) nb.classList.add('hidden');
    var fb = document.getElementById('ex-finish-' + u);
    if (fb && fb.parentNode && fb.parentNode.parentNode) {
      var sbox = document.createElement('div');
      sbox.className = 'mt-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-700 px-4 py-3 text-center text-xs sm:text-sm font-extrabold text-emerald-800 dark:text-emerald-200';
      sbox.textContent = '✅ تم تسليم الاختبار وتصحيحه — الإجابات مقفولة.';
      try { fb.parentNode.parentNode.replaceChild(sbox, fb.parentNode); } catch (eR) { }
    }
    return true;
  } catch (e) { return false; }
};

/* رسالة تحت زرار التسليم: أي رفض لازم يقول سببه بدل ما الزرار يبان كأنه مش شغال */
function t1FinishMsg(u, text) {
  try {
    var m = document.getElementById('ex-finish-msg-' + u);
    if (m) m.textContent = text;
  } catch (e) { }
}

/* تأكيد التسليم جوه الصفحة: confirm() بتاع المتصفح بيتلغي لو مفيش تفاعل مباشر (زي ما بيحصل بعد
   تصحيح المقالي)، فالزرار كان بيبان كأنه مش شغال. ده تأكيد واضح وزرارين. */
function t1FinishAsk(u) {
  try {
    var old = document.getElementById('ex-finish-ask-' + u);
    if (old) { old.parentNode.removeChild(old); }
    var btn = document.querySelector('button[onclick^="examFinish(\'' + u + '\')"]');
    if (!btn || !btn.parentNode) return;
    var host = document.createElement('div');
    host.id = 'ex-finish-ask-' + u;
    host.style.cssText = 'margin-top:10px;padding:12px;border-radius:14px;background:#fffbeb;border:1px solid #fcd34d;text-align:center;font-weight:800;font-size:13px;color:#78350f;line-height:1.9';
    host.innerHTML = '<div>متأكد إنك عايز تسلّم الاختبار؟ بعد التسليم الإجابات بتتقفل ومش هتقدر تغيّرها.</div>';
    var yes = document.createElement('button');
    yes.type = 'button'; yes.textContent = 'تأكيد التسليم';
    yes.style.cssText = 'margin-top:8px;margin-inline-end:8px;padding:10px 18px;border-radius:12px;border:0;background:#059669;color:#fff;font-weight:900;font-size:13px;cursor:pointer;font-family:inherit';
    var no = document.createElement('button');
    no.type = 'button'; no.textContent = 'إلغاء';
    no.style.cssText = 'margin-top:8px;padding:10px 18px;border-radius:12px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-weight:900;font-size:13px;cursor:pointer;font-family:inherit';
    host.appendChild(yes); host.appendChild(no);
    btn.parentNode.insertBefore(host, btn.nextSibling);
    yes.onclick = function () { try { host.parentNode.removeChild(host); } catch (e) { } t1FinishMsg(u, '⏳ جاري التسليم...'); examFinish(u, true); };
    no.onclick = function () { try { host.parentNode.removeChild(host); } catch (e) { } t1FinishMsg(u, 'التسليم اتلغى — إجاباتك زي ما هي، تقدر تعدّل وتضغط تسليم تاني.'); };
    host.scrollIntoView({ behavior: 'smooth', block: 'center' });
  } catch (e) { }
}

async function examFinish(u, force) {
  var ex = window.__t1ex[u];
  if (!ex || !ex.list.length) { t1FinishMsg(u, 'الاختبار لسه مش محمّل — افتحه من جديد من خريطة المنهج.'); return; }
  if (ex.finished && ex.marks) {
    /* متسلَّم قبل كده (ريفريش مثلًا): نعرض النتيجة بدل ما نرجع بصمت */
    try {
      var bx = document.getElementById('exam-result');
      if (bx) { bx.classList.remove('hidden'); bx.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    } catch (e0) { }
    return;
  }
  var gi, gmissList = [];
  try { t1ClearMissing(); } catch (eC) {}
  for (gi = 0; gi < ex.list.length; gi++) {
    var git = ex.list[gi];
    if (git.type === 'mcq') { if (!(ex.picks && ex.picks[gi] !== undefined)) gmissList.push(gi + 1); }
    else {
      var gta = document.getElementById(git.id + '-ta');
      var gv = gta ? String(gta.value || '') : String((ex.ans && ex.ans[gi]) || '');
      if (!t1RealOk(gv)) gmissList.push(gi + 1);
    }
  }
  if (gmissList.length > 0) {
    var gm = document.getElementById('ex-finish-msg-' + u);
    if (gm) gm.textContent = 'مش هينفع تسلّم: فاضل ' + gmissList.length + ' سؤال — أرقامهم: ' + gmissList.join('، ') + '. كل سؤال مقالي لازم 10 كلمات حقيقية مختلفة على الأقل — من غير تكرار لنفس الجملة أو كلام حشو.';
    try { t1MarkMissing(u, gmissList); } catch (eM) {}
    return;
  }
  /* force = التسليم بعد تأكيد داخل الصفحة (مش confirm بتاع المتصفح: ساعات بيتلغي بصمت) */
  if (!force) { t1FinishAsk(u); return; }
  var box = document.getElementById('exam-result');
  var picks = {}, texts = {}, qs = {}, i;
  for (i = 0; i < ex.list.length; i++) {
    var it = ex.list[i];
    if (it.type === 'mcq') { if (ex.picks && ex.picks[i] !== undefined) picks[i] = ex.picks[i]; }
    else {
      var ta = document.getElementById(it.id + '-ta');
      var v = ta ? String(ta.value || '') : String((ex.ans && ex.ans[i]) || '');
      if (v.trim()) texts[i] = v;
      try { qs[i] = String((it.x && (it.x.q || it.x.stem || it.x.question)) || '').slice(0, 300); } catch (eQ) { }
    }
  }
  if (box) {
    box.classList.remove('hidden');
    box.className = 'p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-300 dark:border-blue-700 text-blue-900 dark:text-blue-200 space-y-1';
    box.innerHTML = '<div class="text-base font-extrabold">⏳ جاري التصحيح...</div>';
    box.scrollIntoView({behavior: 'smooth', block: 'center'});
  }
  var askExam = function () { return window.aSrv('exam2', { u: String(u), picks: picks, texts: texts, qs: qs }); };
  var d = null;
  try { d = await askExam(); } catch (e1) { d = null; }
  /* «خلّصت المحاولات» رد نهائي من السيرفر، مش خطأ شبكة — يتعرض على طول قبل أي إعادة محاولة،
     لأن إعادة الطلب بنفس البيانات بتتلغي (منع التكرار) فالرد كان بيضيع والطالب يشوف رسالة خطأ. */
  if (d && d.error === 'attempts_done') { showAttemptsDone(d); return; }
  if (d && d.error === 'need_examstart') {
    /* الريفريش بيضيّع سجل «الامتحان بدأ» على السيرفر، فالسيرفر بيرفض التسليم.
       بنبعت examstart2 (تسجيل بداية بس، من غير ما نلمس إجابات الطالب) وبنحاول تاني. */
    try { await window.aSrv('examstart2', { u: String(u) }); } catch (e0) { }
    try { d = await askExam(); } catch (e1b) { d = null; }
  }
  if (!d || !d.ok) { try { d = await askExam(); } catch (e2) { d = null; } }
  if (d && d.error === 'attempts_done') { showAttemptsDone(d); return; }
  /* لو السيرفر قال «خلّصت المحاولات» ده رد نهائي مش خطأ شبكة — بنعرضه على طول
     من غير ما نعيد الطلب، لأن إعادة الطلب كانت بتضيع الرد (الطلب المتكرر بيتلغي)
     فالطالب كان بيشوف «التصحيح مش متاح دلوقتي» بدل درجته النهائية. */
  function showAttemptsDone(r) {
    if (!box) return;
    box.className = 'p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-200 space-y-1';
    box.innerHTML = '<div class="text-base font-extrabold">خلّصت الـ' + (r.attempts || 3) + ' محاولات</div>'
      + '<div class="text-sm font-bold">درجتك النهائية هي متوسط محاولاتك: ' + (r.avg !== undefined && r.avg !== null ? r.avg : '—') + ' من ' + (r.max || 80) + '.</div>'
      + '<div class="text-xs font-bold">كلم مستر وليد لو محتاج محاولة زيادة.</div>';
    box.scrollIntoView({behavior: 'smooth', block: 'center'});
    try { t1TermInfo({ attempt: (r.attempts || 3), attempts: (r.attempts || 3), avg: r.avg, max: (r.max || 80), done: true, t: Date.now() }); } catch (e) {}
  }
  if (d && d.error === 'attempts_done') { showAttemptsDone(d); return; }
  if (!d || !d.ok) {
    if (box) {
      box.className = 'p-4 rounded-2xl bg-red-50 dark:bg-red-950/30 border border-red-300 dark:border-red-700 text-red-900 dark:text-red-200 space-y-1';
      box.innerHTML = '<div class="text-base font-extrabold">التصحيح مش متاح دلوقتي — إجاباتك محفوظة زي ما هي. جرّب التسليم تاني بعد شوية.</div>' + (d && d.error === 'need_examstart' ? '<div class="text-sm font-bold">الاختبار ده انتهت صلاحيته — اعمله من جديد.</div>' : '');
    }
    return;
  }
  if (!d.graded) {
    var _miss = (d.missing && d.missing.length) ? d.missing.map(function (k) { return k + 1; }) : null;
    var _mList = _miss || [];
    if (!_miss) { for (var _mi = 0; _mi < ex.list.length; _mi++) { var _it = ex.list[_mi]; if (_it.type === 'mcq' ? !(ex.picks && ex.picks[_mi] !== undefined) : !t1RealOk(String((document.getElementById(_it.id + '-ta') || {}).value || (ex.ans && ex.ans[_mi]) || ''))) _mList.push(_mi + 1); } }
    if (box) {
      box.className = 'p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-200 space-y-1';
      box.innerHTML = '<div class="text-base font-extrabold">مش هينفع تسلّم: فاضل ' + _mList.length + ' سؤال — أرقامهم: ' + _mList.join('، ') + '.</div>'
        + '<div class="text-sm font-bold">كل سؤال مقالي لازم 10 كلمات حقيقية مختلفة على الأقل — من غير تكرار لنفس الجملة أو كلام حشو.</div>';
    }
    try { t1MarkMissing(u, _mList); } catch (eM2) {}
    var gm2 = document.getElementById('ex-finish-msg-' + u);
    if (gm2) gm2.textContent = 'فاضل ' + _mList.length + ' سؤال — أرقامهم: ' + _mList.join('، ') + '.';
    return;
  }
  /* الدرجة مالهاش أي كتابة من المتصفح: السيرفر هو اللي بيحفظها، وهنا بنعرض رده بس.
     اللي بيتحفظ على الجهاز كاش للعرض، مش درجة على الحساب. */
  ex.finished = true; try { if (d && typeof d.total === 'number' && typeof window.ictCacheGrade === 'function') window.ictCacheGrade(String(u), { s: d.total, n: (d.max || (u === 'term' ? 80 : 50)), t: Date.now() }); } catch (eS) {}
  ex.items = d.items || {};
  /*
     شكل حفظ الدرجة: total = الدرجة، max = من كام (50 للشامل، 80 لشامل الترم)،
     وmcq/essay درجات كل نوع. الأرقام الافتراضية (50 و25/25) بتيجي من السيرفر.
   */
  ex.marks = { ver: 3, total: d.total, mcq: d.mcq, essay: d.essay, max: (d.max || 50), mcqMax: (d.mcqMax || 25), essayMax: (d.essayMax || 25), right: d.right, nm: d.nm, ne: d.ne };
  t1PaintCorrection(u, d);
  try {
    var fbtn = document.getElementById('ex-finish-' + u);
    if (fbtn && fbtn.parentNode && fbtn.parentNode.parentNode) {
      var sbox = document.createElement('div');
      sbox.className = 'mt-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-700 px-4 py-3 text-center text-xs sm:text-sm font-extrabold text-emerald-800 dark:text-emerald-200';
      sbox.textContent = '✅ تم التسليم بنجاح — الإجابات مقفولة والدرجة ظهرت تحت.';
      fbtn.parentNode.parentNode.replaceChild(sbox, fbtn.parentNode);
    }
  } catch (e3) {}
  if (box) {
    box.classList.remove('hidden');
    box.className = 'p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 space-y-1';
    box.innerHTML = '<div class="text-base font-extrabold">✅ تم التسليم بنجاح</div>'
      + '<div class="text-base font-extrabold">النتيجة: ' + t1FmtG(d.total) + ' / ' + (d.max || 50) + '</div>'
      + '<div class="text-sm font-bold">الموضوعي: ' + t1FmtG(d.mcq) + ' / ' + (d.mcqMax || 25) + ' (' + d.right + ' من ' + d.nm + ' سؤالًا)</div>'
      + '<div class="text-sm font-bold">المقالي: ' + t1FmtG(d.essay) + ' / ' + (d.essayMax || 25) + '</div>'
      + (u === 'term' && d.attempt ? '<div class="text-sm font-extrabold">محاولة ' + d.attempt + ' من ' + (d.attempts || 3) + ' — متوسطك الحالي: ' + d.avg + ' من ' + (d.max || 80) + '</div>' : '')
      + '<div class="text-sm font-bold">التصحيح كامل تحت كل سؤال.</div>';
    box.scrollIntoView({behavior: 'smooth', block: 'center'});
    if (u === 'term' && d.attempt) {
      t1TermInfo({ attempt: d.attempt, attempts: (d.attempts || 3), avg: d.avg, max: (d.max || 80), total: d.total, done: (d.attempt >= (d.attempts || 3)), t: Date.now() });
      if (d.attempt < (d.attempts || 3)) t1TermNewAttemptBtn(box, d.attempt + 1, d.attempts || 3);
    }
  }
  var nb = document.getElementById('ex-new-' + u); if (nb) nb.classList.add('hidden');
  var fbDone = document.getElementById('ex-finish-' + u); if (fbDone) fbDone.classList.add('hidden');
  if (u === 'term') t1TermCertificate((typeof d.avg === 'number' && d.attempt) ? d.avg : d.total, d.max || 50, box);
  return d;
}


function renderT1Exam(u) {
  const ex = window.__t1ex[u] || { u: u, list: [], res: {}, ans: {}, picks: {}, finished: false, pending: true };
  /* مسلَّم ومفيش أسئلة على الجهاز: نعرض النتيجة بدل ما نبدأ امتحان جديد */
  if (ex.finished && !ex.list.length) {
    var gm = (ex.marks && typeof ex.marks.total === 'number') ? ex.marks.total : null;
    var gmax = (ex.marks && ex.marks.max) ? ex.marks.max : (u === 'term' ? 80 : 50);
    return `<div class="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-700 shadow-sm space-y-3">
      <h2 class="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">${u === 'term' ? '🎓 اختبار شامل للترم الأول' : '📝 شامل ' + u + ' — ' + T1_EXAM_UNIT_NAME[u]}</h2>
      <div class="rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-700 px-4 py-3 text-center text-sm font-extrabold text-emerald-800 dark:text-emerald-200">✅ تم تسليم الاختبار ده وتصحيحه — الإجابات مقفولة.</div>
      <div class="text-center text-2xl font-extrabold text-slate-900 dark:text-white">${gm !== null ? ('درجتك: ' + t1FmtG(gm) + ' / ' + gmax) : 'الدرجة محفوظة على حسابك — افتح صفحة المنهج تشوفها.'}</div>
      <div class="text-center text-xs font-bold text-slate-500 dark:text-slate-400">التصحيح التفصيلي تحت كل سؤال مش متاح على الجهاز ده. لو محتاج تعيد الاختبار، كلّم المعلم يعملك إعادة.</div>
      <div class="text-center"><button onclick="t1ExamBack()" class="px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-extrabold">→ رجوع لاختيار الاختبار</button></div>
    </div>`;
  }
  /* الخانات المقالية بترجع فاضية بعد الريفريش، فبنملأها من الحالة المحفوظة */
  setTimeout(function () {
    try {
      if (!ex || !ex.ans || !ex.list) return;
      ex.list.forEach(function (it, i) {
        if (it.type !== 'essay') return;
        var ta = document.getElementById(it.id + '-ta');
        if (!ta) return;
        var v = String(ex.ans[i] || '');
        if (v && !ta.value) { ta.value = v; try { ta.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) { } }
      });
    } catch (e) { }
  }, 120);
  /* أي إعادة رسم بعد التسليم لازم ترجّع التصحيح، مش تمسحه */
  if (ex.finished && ex.items) setTimeout(function () { try { t1PaintCorrection(u, { items: ex.items }); } catch (e) {} }, 60);
  setTimeout(function () { try { t1EssayPaint(); } catch (e) {} }, 80);
  if (!ex.list.length) {
    if (!ex.pending && !ex.failed && typeof t1ExamStart === 'function') {
      ex.pending = true;
      t1ExamStart(u).then(function (got) {
        if (got) window.__t1ex[u] = got; else { ex.pending = false; ex.failed = true; try { console.warn('[exam-gen] ورقة الامتحان فشلت', u); } catch (e) { } }
        renderLessonExplorer();
      });
    }
    return `<div class="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-700 shadow-sm space-y-3">
      <button onclick="t1ExamBack()" class="px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-extrabold">→ رجوع لاختيار الاختبار</button>
      <div class="text-base font-extrabold text-slate-800 dark:text-slate-100">${ex.failed ? '⚠ الامتحان مش جاهز، حاول تاني بعد شوية.' : '⏳ جاري تجهيز الاختبار...'}</div>
      ${ex.failed ? `<button onclick="showT1Exam('${u}', true)" class="px-3.5 py-2 rounded-xl bg-blue-700 text-white text-xs font-extrabold">🔄 حاول تاني</button>` : ''}
    </div>`;
  }
  const letters = ['أ', 'ب', 'ج', 'د'];
  const cls = 'p-4 rounded-2xl bg-slate-50 dark:bg-slate-700/40 border border-slate-200 dark:border-slate-600 space-y-2.5';
  const q = (it, i) => {
    if (it.type === 'mcq') {
      const m = it.x.mcq;
      return `<div class="${cls}">
        <div class="text-[11px] font-extrabold text-blue-800 dark:text-blue-300">${i + 1} • ${u === 'term' ? 'الوحدة ' + it.lid.split('-')[0] + ' • ' : ''}الدرس ${it.lid}</div>
        <p class="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 leading-relaxed">${escapeHtml(m.stem)}</p>
        <div id="${it.id}-mc" class="space-y-2">${m.opts.map((o, oi) => `
          <button data-opt="${oi}" onclick="examPick('${u}', ${i}, ${oi})" class="w-full text-right px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 leading-relaxed transition">
            <span class="font-extrabold text-blue-800 dark:text-blue-300">${letters[oi]} -</span> <span dir="auto">${escapeHtml(o)}</span></button>`).join('')}</div>
        <div id="${it.id}-fb" class="hidden p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 text-xs sm:text-sm font-extrabold text-slate-800 dark:text-slate-100 leading-relaxed"></div></div>`;
    }
    return `<div class="${cls} ex-essay-card">
        <div class="text-[11px] font-extrabold text-blue-800 dark:text-blue-300">${i + 1} • مقالي • ${u === 'term' ? 'الوحدة ' + it.lid.split('-')[0] + ' • ' : ''}الدرس ${it.lid}</div>
        <p class="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 leading-relaxed whitespace-pre-line">${escapeHtml(it.x.q)}</p>
        <textarea id="${it.id}-ta" rows="4" placeholder="اكتب إجابتك هنا..." data-t1val="${escapeHtml(String((ex.ans && ex.ans[i]) || ''))}" class="w-full p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 text-xs sm:text-sm text-slate-800 dark:text-slate-100 leading-relaxed"></textarea>
        <button id="${it.id}-bt" onclick="examCheckEssay('${u}', ${i})" class="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold transition">حفظ إجابتي</button>
        <div id="${it.id}-fb" class="hidden"></div></div>`;
  };
  const nm = ex.list.filter(x => x.type === 'mcq').length, ne = ex.list.length - nm;
  const per = {}; ex.list.forEach(it => per[it.lid] = (per[it.lid] || 0) + 1);
  return `<div class="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-700 shadow-sm space-y-5 animate-fade-up">
    <div class="space-y-1.5 pb-4 border-b border-slate-100 dark:border-slate-700">
      <button onclick="t1ExamBack()" class="px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-100 text-xs font-extrabold">→ رجوع لاختيار الاختبار</button>
      <h2 class="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">${u === 'term' ? '🎓 اختبار شامل للترم الأول' : '📝 شامل ' + u + ' — ' + T1_EXAM_UNIT_NAME[u]}</h2>
      <p class="text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-300">${u === 'term' ? ex.list.length + ' سؤالًا: ' + nm + ' اختياري + ' + ne + ' مقالي — 20 سؤالًا من كل وحدة من الوحدات الأربع (15 اختياري + 5 مقالي)، موزعة على الدروس (' + Object.keys(per).map(k => k + ': ' + per[k]).join('، ') + '). الأسئلة عشوائية ومرتبة من الأسهل للأصعب في كل قسم.' : ex.list.length + ' سؤالًا: ' + nm + ' موضوعي + ' + ne + ' مقالي، من تقييمات دروس الوحدة (' + Object.keys(per).map(k => k + ': ' + per[k]).join('، ') + '). الأسئلة عشوائية ومرتبة من الأسهل للأصعب في كل قسم.'}</p>
      ${u === 'term' ? '<div class="rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 p-3 text-xs sm:text-sm font-bold text-amber-950 dark:text-amber-200">🏆 <strong>شرط شهادة التقدير:</strong> احصل على 76 من 80 على الأقل (95٪) في هذا الاختبار لتحصل فورًا على <strong>شهادة تقدير رسمية قابلة للطباعة باسمك</strong> من <span dir="ltr">Mr/Walid Mahmoud</span>.</div>' : ''}
      <p class="text-[11px] font-bold text-slate-500 dark:text-slate-400">الدرجة من ${u === 'term' ? '80: 60 للموضوعي و20 للمقالي' : '50: 25 للموضوعي و25 للمقالي'}. المقالي يُصحح بالعناصر: لكل سؤال عناصر مطلوبة بصيغ مقبولة متعددة، وتأخذ درجتك على قدر ما تغطيه منها بأي صياغة صحيحة. الإجابة النموذجية تظهر بعد كتابة إجابتك فقط، ولا يمكن تسليم الاختبار قبل الإجابة على جميع الأسئلة. التصحيح الآلي تقريبي وليس بديلًا عن المدرس.</p>
      <button id="ex-new-${u}" onclick="showT1Exam('${u}', true)" class="px-3.5 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-extrabold ${ex.finished ? 'hidden' : ''}">🔀 اختبار جديد (أسئلة مختلفة)</button>
    </div>
    <div class="text-sm font-extrabold text-blue-900 dark:text-blue-300">القسم الأول: أسئلة موضوعية (${nm})</div>
    ${ex.list.map((it, i) => it.type === 'mcq' ? q(it, i) : '').join('')}
    <div class="text-sm font-extrabold text-blue-900 dark:text-blue-300 pt-2">القسم الثاني: أسئلة مقالية (${ne})</div>
    <div id="ex-essay-pager" class="sticky top-2 z-10 flex flex-col gap-2 p-3 rounded-2xl bg-white/95 dark:bg-slate-800/95 backdrop-blur border border-slate-200 dark:border-slate-600 shadow-sm">
      <div class="flex items-center justify-between text-[11px] sm:text-xs font-extrabold text-slate-700 dark:text-slate-200">
        <span>الأسئلة المقالية: <span id="ex-essay-now">1</span> من <span id="ex-essay-tot">0</span></span>
        <span id="ex-essay-pg" class="text-blue-800 dark:text-blue-300"></span>
      </div>
      <div class="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-600 overflow-hidden"><div id="ex-essay-bar" class="h-full bg-blue-600 transition-all" style="width:0%"></div></div>
      <div class="flex items-center gap-2">
        <button id="ex-essay-prev" onclick="t1EssayPage(-1)" class="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-xs font-extrabold text-slate-800 dark:text-slate-100 disabled:opacity-40">→ السابق</button>
        <button id="ex-essay-next" onclick="t1EssayPage(1)" class="flex-1 px-3 py-2 rounded-xl bg-blue-700 text-white text-xs font-extrabold disabled:opacity-40">التالي ←</button>
      </div>
    </div>
    ${ex.list.map((it, i) => it.type === 'essay' ? q(it, i) : '').join('')}
    ${ex.finished ? `<div class="mt-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-700 px-4 py-3 text-center text-xs sm:text-sm font-extrabold text-emerald-800 dark:text-emerald-200">✅ تم تسليم الاختبار وتصحيحه — الإجابات مقفولة والدرجة فوق.</div>` : `<div style="position:sticky;bottom:12px;z-index:20;margin-top:16px"><button id="ex-finish-${u}" onclick="examFinish('${u}')" class="w-full py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm sm:text-base font-extrabold shadow-lg transition">📤 تسليم الاختبار للتصحيح</button><div id="ex-finish-msg-${u}" class="text-[11px] font-bold text-slate-500 dark:text-slate-400 text-center mt-1.5">التصحيح والدرجة بيظهروا بعد التسليم بس، وقبل كده تقدر تغيّر أي إجابة.</div></div>`}
    <div id="exam-result" class="hidden p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 space-y-1"></div>
  </div>`;
}


/*************************************************************************
 * اختبار شامل للترم الأول: 80 سؤالًا = 60 اختياري + 20 مقالي
 * 20 سؤالًا من كل وحدة (15 اختياري + 5 مقالي)، موزعة على دروس الوحدة.
 * كل الأسئلة مسحوبة من أسئلة التقييمات الرسمية (T1_ASSESS) دون أي إضافة.
 *************************************************************************/
function t1TermCertificate(score, total, anchor) {
  try {
    var old = document.getElementById('term-cert-wrap'); if (old) old.remove();
    var oldSt = document.getElementById('term-cert-style'); if (oldSt) oldSt.remove();
    var wrap = document.createElement('div'); wrap.id = 'term-cert-wrap'; wrap.className = 'space-y-4';
    var name = (typeof appState !== 'undefined' && appState.studentName) ? escapeHtml(appState.studentName) : '';
    var pct = Math.round(score * 100 / (total || 80));
    var need = (Number(total) >= 80) ? 76 : Math.round(Number(total) * 0.95 * 10) / 10;
    if (score >= need) {
      var today = new Date().toLocaleDateString('ar-EG-u-nu-latn', {year: 'numeric', month: 'long', day: 'numeric'}).replace(/[\u0660-\u0669]/g, function (d) { return '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'.indexOf(d); });
      var st = document.createElement('style'); st.id = 'term-cert-style';
      st.textContent = '@media print { body * { visibility: hidden !important; } #term-cert-wrap, #term-cert-wrap * { visibility: visible !important; } #term-cert-wrap { position: absolute !important; left: 0; top: 0; width: 100%; } #term-cert-wrap .no-print { display: none !important; } }';
      document.head.appendChild(st);
      wrap.innerHTML = `
        <div class="no-print bg-gradient-to-l from-amber-50 via-yellow-50 to-teal-50 dark:from-amber-950/50 dark:via-slate-800 dark:to-teal-950/50 rounded-3xl p-5 border-2 border-amber-400 dark:border-amber-600 shadow-sm space-y-4">
          <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div class="space-y-1">
              <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500 text-slate-950 text-xs font-extrabold">🏆 تهانينا! استحققت شهادة التقدير الرسمية</div>
              <h4 class="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">اكتب اسمك الثلاثي ليظهر على الشهادة ثم اضغط «طباعة شهادة التقدير»</h4>
            </div>
            <button onclick="window.print()" class="px-6 py-3.5 rounded-2xl bg-gradient-to-l from-blue-900 to-teal-700 hover:from-blue-800 hover:to-teal-600 text-white font-extrabold text-sm sm:text-base shadow-lg transition">🖨️ طباعة شهادة التقدير (PDF / طابعة)</button>
          </div>
          <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <label for="cert-live-name-input" class="text-xs font-extrabold text-slate-700 dark:text-slate-200 shrink-0">الاسم على الشهادة:</label>
            <input type="text" id="cert-live-name-input" value="${name}" oninput="updateCertificateNameLive(this.value)" placeholder="اكتب اسمك بالكامل هنا ليظهر فورًا داخل الشهادة..." class="flex-1 px-4 py-2.5 rounded-xl border-2 border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-800 text-sm font-extrabold text-slate-900 dark:text-white focus:outline-none focus:border-blue-600" />
          </div>
        </div>
        <div id="printable-certificate-area" class="relative bg-white text-slate-900 rounded-3xl p-3 sm:p-5 shadow-xl border-4 border-blue-950 overflow-hidden">
          <div class="relative border-2 border-amber-500 rounded-2xl p-6 sm:p-10 bg-gradient-to-br from-slate-50 via-white to-amber-50/40 space-y-6 text-center">
            <div class="space-y-2 pt-2">
              <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-950 text-amber-300 text-xs sm:text-sm font-extrabold tracking-wide" dir="ltr">✨ ICT is good with Mr/Walid ✨</div>
              <p class="text-xs sm:text-sm font-bold text-slate-600">منصة البرمجة والذكاء الاصطناعي • تانية بكالوريا (الفصل الدراسي الأول)</p>
              <div class="pt-2">
                <h2 class="text-3xl sm:text-5xl font-extrabold text-blue-950 tracking-tight">شَهَادَةُ تَقْدِيرٍ وَتَفَوُّق</h2>
                <div class="w-40 h-1.5 mx-auto mt-3 rounded-full bg-gradient-to-r from-blue-900 via-amber-500 to-teal-600"></div>
              </div>
            </div>
            <div class="space-y-4 max-w-2xl mx-auto py-2">
              <p class="text-sm sm:text-lg font-bold text-slate-700 leading-relaxed">تتقدم أسرة منصة <strong class="text-blue-950" dir="ltr">ICT is good with Mr/Walid</strong> بخالص التهنئة والتقدير إلى الطالب / الطالبة:</p>
              <div class="py-2 px-4">
                <div id="cert-student-name" class="text-2xl sm:text-4xl font-extrabold text-teal-800 pb-2 border-b-2 border-dashed border-amber-500 inline-block min-w-[240px] sm:min-w-[360px]">${name || 'اكتب اسمك في الخانة أعلاه ليظهر هنا'}</div>
              </div>
              <p class="text-sm sm:text-base font-bold text-slate-700 leading-relaxed">وذلك لتفوقه/ا العلمي واجتيازه/ا اختبار الترم الأول الشامل (80 سؤالًا) في مادة <strong>البرمجة والذكاء الاصطناعي</strong> بنجاح باهر وحصوله/ا على:</p>
              <div class="inline-block px-5 py-2.5 rounded-2xl bg-amber-100/90 border border-amber-400 text-blue-950 font-extrabold text-sm sm:text-lg">🏅 ${score} / ${total} — بنسبة ${pct}%</div>
              <p class="text-xs sm:text-sm font-semibold text-slate-600">مع أطيب التمنيات بدوام التفوق والنجاح والتميز في مسيرتكم العلمية والتقنية.</p>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-6 items-center pt-6 border-t border-slate-200 max-w-3xl mx-auto">
              <div class="text-center space-y-1"><div class="text-xs font-bold text-slate-500">تاريخ الإصدار</div><div class="text-sm font-extrabold text-slate-800">${today}</div></div>
              <div class="flex justify-center"><div class="w-24 h-24 rounded-full border-2 border-dashed border-blue-900 flex flex-col items-center justify-center p-2 bg-blue-50/70 text-blue-950 shadow-inner"><span class="text-[10px] font-extrabold uppercase tracking-wider" dir="ltr">CERTIFIED</span><span class="text-xs font-extrabold text-teal-800 leading-tight" dir="ltr">ICT • Mr/Walid</span><span class="text-[10px] font-bold text-amber-700 mt-0.5">معتمد وموثق ★</span></div></div>
              <div class="text-center space-y-1"><div class="text-xs font-bold text-slate-500">إشراف وتوقيع مقدم المادة</div><div class="text-base sm:text-lg font-extrabold text-blue-950 italic" dir="ltr">Mr/Walid Mahmoud</div><div class="w-32 h-0.5 mx-auto bg-blue-900/40"></div></div>
            </div>
          </div>
        </div>`;
    } else {
      wrap.innerHTML = `<div class="rounded-3xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div class="space-y-1 text-center sm:text-right">
          <div class="text-sm sm:text-base font-extrabold text-blue-950 dark:text-blue-200">🎯 اقتربت من شهادة التقدير الرسمية!</div>
          <p class="text-xs sm:text-sm text-slate-600 dark:text-slate-300">حصلت على <strong>${score} من ${total}</strong>. للحصول على شهادة التقدير القابلة للطباعة باسمك تحتاج إلى <strong>${need} من ${total} على الأقل</strong> (95٪). راجع الدروس وأعد المحاولة باختبار جديد!</p>
        </div>

      </div>`;
    }
    anchor.parentNode.insertBefore(wrap, anchor.nextSibling);
    if (score >= need) wrap.scrollIntoView({behavior: 'smooth', block: 'start'});
  } catch (e) {}
}

function t1ExamBack() {
  switchTab('practice');
  if (typeof switchPracticeSubTab === 'function') switchPracticeSubTab('exam');
  window.scrollTo({top: 0, behavior: 'smooth'});
}


/* صفحات الأسئلة المقالية: 5 أسئلة في الصفحة، والكتابة بتفضل في مكانها */
var T1_ESSAY_PG = 0, T1_ESSAY_PER = 5;
function t1EssayCards() { return Array.prototype.slice.call(document.querySelectorAll('.ex-essay-card')); }
function t1EssayPaint() {
  var cards = t1EssayCards(); if (!cards.length) return;
  var pages = Math.max(1, Math.ceil(cards.length / T1_ESSAY_PER));
  if (T1_ESSAY_PG > pages - 1) T1_ESSAY_PG = pages - 1;
  if (T1_ESSAY_PG < 0) T1_ESSAY_PG = 0;
  cards.forEach(function (c, i) { c.classList.toggle('hidden', Math.floor(i / T1_ESSAY_PER) !== T1_ESSAY_PG); });
  var from = T1_ESSAY_PG * T1_ESSAY_PER + 1, to = Math.min(cards.length, from + T1_ESSAY_PER - 1);
  var now = document.getElementById('ex-essay-now'), tot = document.getElementById('ex-essay-tot'),
      bar = document.getElementById('ex-essay-bar'), pv = document.getElementById('ex-essay-prev'),
      nx = document.getElementById('ex-essay-next'), pg = document.getElementById('ex-essay-pg');
  if (now) now.textContent = from + '–' + to;
  if (tot) tot.textContent = cards.length;
  if (bar) bar.style.width = Math.round(((T1_ESSAY_PG + 1) / pages) * 100) + '%';
  if (pv) pv.disabled = T1_ESSAY_PG === 0;
  if (nx) nx.disabled = T1_ESSAY_PG >= pages - 1;
  if (pg) pg.textContent = 'صفحة ' + (T1_ESSAY_PG + 1) + ' من ' + pages;
}
function t1EssayPage(d) {
  T1_ESSAY_PG += d; t1EssayPaint();
  var w = document.getElementById('ex-essay-pager'); if (w) w.scrollIntoView({ block: 'start', behavior: 'smooth' });
}
