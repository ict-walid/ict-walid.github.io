/*************************************************************************
 * الاختبارات الشاملة 1-4 (واحد لكل وحدة): 50 سؤالًا = 35 موضوعي + 15 مقالي
 * كل الأسئلة مسحوبة من أسئلة التقييمات الرسمية (T1_ASSESS) دون أي إضافة.
 * الموضوعي: فقط الأسئلة التي لها خيارات حقيقية.
 *************************************************************************/
const T1_EXAM_UNITS = {1:['1-1','1-2','1-3','1-4'],2:['2-1','2-2','2-3'],3:['3-1','3-2','3-3'],4:['4-1','4-2','4-3','4-4']};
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
function t1BuildExam(u) {
  const lessons = T1_EXAM_UNITS[u];
  const nM = t1Split(35, lessons.length), nE = t1Split(15, lessons.length);
  const mcq = [], essay = [];
  lessons.forEach((lid, i) => {
    const items = T1_ASSESS[lid] || [];
    const seenQ = new Set();
    const uniq = x => { const k = x.q.replace(/[\s\u064B-\u0652؟?.،:]/g, ''); if (seenQ.has(k)) return false; seenQ.add(k); return true; };
    const pm = items.filter(x => x.qtype === 'موضوعي' && x.mcq).filter(uniq), pe = items.filter(x => x.qtype !== 'موضوعي').filter(uniq);
    t1ShuffleSample(pm, nM[i]).forEach(x => mcq.push({type: 'mcq', lid, x}));
    t1ShuffleSample(pe, nE[i]).forEach(x => essay.push({type: 'essay', lid, x}));
  });
  mcq.sort((a, b) => t1Diff(a) - t1Diff(b));
  essay.sort((a, b) => t1Diff(a) - t1Diff(b));
  const list = mcq.concat(essay);
  list.forEach((it, i) => it.id = 'ex' + u + '-' + i);
  return {u, list, res: {}, finished: false};
}

function showT1Exam(u, fresh) {
  if (fresh || !window.__t1ex[u]) window.__t1ex[u] = t1BuildExam(u);
  appState.selectedLessonId = 't1-exam-' + u;
  if (appState.activeTab !== 'lessons') switchTab('lessons');
  renderLessonExplorer();
  window.scrollTo({top: 0, behavior: 'smooth'});
}

function examPick(u, i, picked) {
  const ex = window.__t1ex[u]; const it = ex.list[i]; if (ex.res[it.id] || ex.finished) return;
  const m = it.x.mcq; ex.res[it.id] = {ok: picked === m.correct, picked};
  const box = document.getElementById(it.id + '-mc');
  box.querySelectorAll('button[data-opt]').forEach(b => {
    const k = parseInt(b.dataset.opt, 10); b.disabled = true;
    if (k === m.correct) b.classList.add('bg-emerald-100', 'dark:bg-emerald-900/50', 'border-emerald-500', 'text-emerald-900', 'dark:text-emerald-100');
    else if (k === picked) b.classList.add('bg-red-100', 'dark:bg-red-900/40', 'border-red-500', 'text-red-900', 'dark:text-red-100');
  });
  const fb = document.getElementById(it.id + '-fb'); fb.classList.remove('hidden');
  fb.textContent = picked === m.correct ? '✔ إجابة صحيحة' : '✘ إجابة غير صحيحة — الإجابة الصحيحة: ' + ['أ', 'ب', 'ج', 'د'][m.correct] + ') ' + m.opts[m.correct];
}

function examEssayEach(ex) { const n = ex.list.filter(it => it.type === 'essay').length; return n ? 25 / n : 0; }
function examMcqEach(ex) { const n = ex.list.filter(it => it.type === 'mcq').length; return n ? 25 / n : 0; }
function examRound(v) { return Math.round(v * 100) / 100; }
async function examCheckEssay(u, i) {
  const ex = window.__t1ex[u]; const it = ex.list[i];
  if (ex.res[it.id]) return ex.res[it.id].g;
  const val = (document.getElementById(it.id + '-ta') || {}).value || '';
  const fb = document.getElementById(it.id + '-fb'); fb.classList.remove('hidden');
  const red = 'bg-red-50 dark:bg-red-950/30 border-red-300 dark:border-red-700 text-red-900 dark:text-red-200';
  const green = 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200';
  fb.className = 'p-3.5 rounded-xl border text-xs sm:text-sm font-bold leading-relaxed whitespace-pre-line ';
  if (t1Terms(val).length < 3) { fb.className += red; fb.textContent = 'يرجى كتابة إجابتك'; return null; }
  ex.ans = ex.ans || {}; ex.ans[i] = val;
  const g = essayGrade(it.lid, it.x, val);
  ex.res[it.id] = {ok: g.ok, g};
  const pct = Math.round(g.score * 100), each = examEssayEach(ex);
  fb.className += g.ok ? green : red;
  fb.textContent = (g.ok ? '✔ تُحتسب صحيحة' : '✘ الدرجة بحسب ما غطّيت') + ' — غطّيت ' + g.matched + ' من ' + (g.total || g.needed) + ' عناصر (' + pct + '٪) — الدرجة: ' + examRound(g.score * each) + ' من ' + examRound(each) + '\n\nالإجابة النموذجية:\n' + it.x.a;
  const ta = document.getElementById(it.id + '-ta'); if (ta) ta.readOnly = true;
  const bt = document.getElementById(it.id + '-bt'); if (bt) bt.classList.add('hidden');
  return g;
}

async function examFinish(u, force) {
  const ex = window.__t1ex[u]; if (ex.finished) return;
  for (let i = 0; i < ex.list.length; i++) {
    const it = ex.list[i]; if (ex.res[it.id]) continue;
    if (it.type === 'essay') {
      const ta = document.getElementById(it.id + '-ta');
      const v = ta ? ta.value : ((ex.ans && ex.ans[i]) || '');
      if (t1Terms(v).length >= 3) { await examCheckEssay(u, i); continue; }
    }
    if (force) continue;
    const box0 = document.getElementById('exam-result'); box0.classList.remove('hidden');
    box0.innerHTML = '<div class="text-base font-extrabold">⚠ لا يمكن تسليم الاختبار قبل الإجابة على جميع الأسئلة.</div><div class="text-sm font-bold">راجع السؤال رقم ' + (i + 1) + ' (' + (it.type === 'mcq' ? 'موضوعي' : 'مقالي') + ') وأجب عنه أولًا.</div>';
    const el = document.getElementById(it.id + '-ta') || document.getElementById(it.id + '-mc');
    if (el) el.scrollIntoView({behavior: 'smooth', block: 'center'});
    return;
  }
  ex.finished = true;
  let mcqRight = 0, mt = 0, essaySum = 0, et = 0;
  ex.list.forEach(it => { const r = ex.res[it.id]; if (it.type === 'mcq') { mt++; if (r && r.ok) mcqRight++; } else { et++; if (r && r.g) essaySum += r.g.score; } });
  const mcqMarks = mt ? mcqRight * (25 / mt) : 0, essayMarks = et ? essaySum * (25 / et) : 0;
  const total = examRound(mcqMarks + essayMarks);
  ex.marks = {ver: 2, total: total, mcq: examRound(mcqMarks), essay: examRound(essayMarks), max: 50, mcqRight: mcqRight, mt: mt, essaySum: examRound(essaySum), et: et};
  const box = document.getElementById('exam-result'); box.classList.remove('hidden');
  box.innerHTML = '<div class="text-base font-extrabold">النتيجة: ' + total + ' / 50</div><div class="text-sm font-bold">الموضوعي: ' + ex.marks.mcq + ' / 25 (' + mcqRight + ' من ' + mt + ' سؤالًا)</div><div class="text-sm font-bold">المقالي: ' + ex.marks.essay + ' / 25</div>';
  box.scrollIntoView({behavior: 'smooth', block: 'center'});
  /* بعد التسليم: إخفاء زرَّي «اختبار جديد» و«إنهاء الاختبار» فورًا — لا إعادة إلا بتصفير المعلم */
  const nbDone = document.getElementById('ex-new-' + u); if (nbDone) nbDone.classList.add('hidden');
  const fbDone = document.getElementById('ex-finish-' + u); if (fbDone) fbDone.classList.add('hidden');
  if (u === 'term') t1TermCertificate(total, 50, box);
}

function renderT1Exam(u) {
  const ex = window.__t1ex[u] || (window.__t1ex[u] = t1BuildExam(u));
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
    return `<div class="${cls}">
        <div class="text-[11px] font-extrabold text-blue-800 dark:text-blue-300">${i + 1} • مقالي • ${u === 'term' ? 'الوحدة ' + it.lid.split('-')[0] + ' • ' : ''}الدرس ${it.lid}</div>
        <p class="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 leading-relaxed whitespace-pre-line">${escapeHtml(it.x.q)}</p>
        <textarea id="${it.id}-ta" rows="4" placeholder="اكتب إجابتك هنا..." class="w-full p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 text-xs sm:text-sm text-slate-800 dark:text-slate-100 leading-relaxed"></textarea>
        <button id="${it.id}-bt" onclick="examCheckEssay('${u}', ${i})" class="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold transition">صحّح إجابتي واعرض النموذجية</button>
        <div id="${it.id}-fb" class="hidden"></div></div>`;
  };
  const nm = ex.list.filter(x => x.type === 'mcq').length, ne = ex.list.length - nm;
  const per = {}; ex.list.forEach(it => per[it.lid] = (per[it.lid] || 0) + 1);
  return `<div class="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-700 shadow-sm space-y-5 animate-fade-up">
    <div class="space-y-1.5 pb-4 border-b border-slate-100 dark:border-slate-700">
      <button onclick="t1ExamBack()" class="px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-100 text-xs font-extrabold">→ رجوع لاختيار الاختبار</button>
      <h2 class="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">${u === 'term' ? '🎓 اختبار شامل للترم الأول' : '📝 شامل ' + u + ' — ' + T1_EXAM_UNIT_NAME[u]}</h2>
      <p class="text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-300">${u === 'term' ? ex.list.length + ' سؤالًا: ' + nm + ' اختياري + ' + ne + ' مقالي — 20 سؤالًا من كل وحدة من الوحدات الأربع (15 اختياري + 5 مقالي)، موزعة على الدروس (' + Object.keys(per).map(k => k + ': ' + per[k]).join('، ') + '). الأسئلة عشوائية ومرتبة من الأسهل للأصعب في كل قسم.' : ex.list.length + ' سؤالًا: ' + nm + ' موضوعي + ' + ne + ' مقالي، من تقييمات دروس الوحدة (' + Object.keys(per).map(k => k + ': ' + per[k]).join('، ') + '). الأسئلة عشوائية ومرتبة من الأسهل للأصعب في كل قسم.'}</p>
      ${u === 'term' ? '<div class="rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 p-3 text-xs sm:text-sm font-bold text-amber-950 dark:text-amber-200">🏆 <strong>شرط شهادة التقدير:</strong> احصل على 47.5 من 50 على الأقل (95٪) في هذا الاختبار لتحصل فورًا على <strong>شهادة تقدير رسمية قابلة للطباعة باسمك</strong> من <span dir="ltr">Mr/Walid Mahmoud</span>.</div>' : ''}
      <p class="text-[11px] font-bold text-slate-500 dark:text-slate-400">الدرجة من 50: ٢٥ للموضوعي و٢٥ للمقالي. المقالي يُصحح بالعناصر: لكل سؤال عناصر مطلوبة بصيغ مقبولة متعددة، وتأخذ درجتك على قدر ما تغطيه منها بأي صياغة صحيحة. الإجابة النموذجية تظهر بعد كتابة إجابتك فقط، ولا يمكن تسليم الاختبار قبل الإجابة على جميع الأسئلة. التصحيح الآلي تقريبي وليس بديلًا عن المدرس.</p>
      <button id="ex-new-${u}" onclick="${u === 'term' ? 'showT1TermExam(true)' : 'showT1Exam(' + u + ', true)'}" class="px-3.5 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-extrabold ${ex.finished ? 'hidden' : ''}">🔀 اختبار جديد (أسئلة مختلفة)</button>
    </div>
    <div class="text-sm font-extrabold text-blue-900 dark:text-blue-300">القسم الأول: أسئلة موضوعية (${nm})</div>
    ${ex.list.map((it, i) => it.type === 'mcq' ? q(it, i) : '').join('')}
    <div class="text-sm font-extrabold text-blue-900 dark:text-blue-300 pt-2">القسم الثاني: أسئلة مقالية (${ne})</div>
    ${ex.list.map((it, i) => it.type === 'essay' ? q(it, i) : '').join('')}
    <button id="ex-finish-${u}" onclick="examFinish('${u}')" class="w-full p-3.5 rounded-2xl bg-blue-700 hover:bg-blue-600 text-white text-sm font-extrabold ${ex.finished ? 'hidden' : ''}">إنهاء الاختبار وعرض النتيجة</button>
    <div id="exam-result" class="hidden p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 space-y-1"></div>
  </div>`;
}


/*************************************************************************
 * اختبار شامل للترم الأول: 80 سؤالًا = 60 اختياري + 20 مقالي
 * 20 سؤالًا من كل وحدة (15 اختياري + 5 مقالي)، موزعة على دروس الوحدة.
 * كل الأسئلة مسحوبة من أسئلة التقييمات الرسمية (T1_ASSESS) دون أي إضافة.
 *************************************************************************/
function t1BuildTermExam() {
  const mcq = [], essay = [];
  const seenQ = new Set();
  const uniq = x => { const k = x.q.replace(/[\s\u064B-\u0652؟?.،:]/g, ''); if (seenQ.has(k)) return false; seenQ.add(k); return true; };
  [1, 2, 3, 4].forEach(u => {
    const lessons = T1_EXAM_UNITS[u];
    const nM = t1Split(15, lessons.length), nE = t1Split(5, lessons.length);
    lessons.forEach((lid, i) => {
      const items = T1_ASSESS[lid] || [];
      const pm = items.filter(x => x.qtype === 'موضوعي' && x.mcq).filter(uniq);
      const pe = items.filter(x => x.qtype !== 'موضوعي' && (x.a || '').trim()).filter(uniq);
      t1ShuffleSample(pm, nM[i]).forEach(x => mcq.push({type: 'mcq', lid, x}));
      t1ShuffleSample(pe, nE[i]).forEach(x => essay.push({type: 'essay', lid, x}));
    });
  });
  mcq.sort((a, b) => t1Diff(a) - t1Diff(b));
  essay.sort((a, b) => t1Diff(a) - t1Diff(b));
  const list = mcq.concat(essay);
  list.forEach((it, i) => it.id = 'exterm-' + i);
  return {u: 'term', list, res: {}, finished: false};
}

function showT1TermExam(fresh) {
  if (fresh || !window.__t1ex['term']) window.__t1ex['term'] = t1BuildTermExam();
  appState.selectedLessonId = 't1-exam-term';
  if (appState.activeTab !== 'lessons') switchTab('lessons');
  renderLessonExplorer();
  window.scrollTo({top: 0, behavior: 'smooth'});
}

/*************************************************************************
 * شهادة التقدير على اختبار الترم الأول الشامل (80 سؤالًا)
  * تُمنح عند الحصول على 76 من 80 على الأقل (95٪).
 *************************************************************************/
var T1_CERT_MIN = 47.5;
function t1TermCertificate(score, total, anchor) {
  try {
    var old = document.getElementById('term-cert-wrap'); if (old) old.remove();
    var oldSt = document.getElementById('term-cert-style'); if (oldSt) oldSt.remove();
    var wrap = document.createElement('div'); wrap.id = 'term-cert-wrap'; wrap.className = 'space-y-4';
    var name = (typeof appState !== 'undefined' && appState.studentName) ? escapeHtml(appState.studentName) : '';
    var pct = Math.round(score * 100 / (total || 80));
    if (score >= T1_CERT_MIN) {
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
          <p class="text-xs sm:text-sm text-slate-600 dark:text-slate-300">حصلت على <strong>${score} من ${total}</strong>. للحصول على شهادة التقدير القابلة للطباعة باسمك تحتاج إلى <strong>${T1_CERT_MIN} من 50 على الأقل</strong> (95٪). راجع الدروس وأعد المحاولة باختبار جديد!</p>
        </div>

      </div>`;
    }
    anchor.parentNode.insertBefore(wrap, anchor.nextSibling);
    if (score >= T1_CERT_MIN) wrap.scrollIntoView({behavior: 'smooth', block: 'start'});
  } catch (e) {}
}

function t1ExamBack() {
  switchTab('practice');
  if (typeof switchPracticeSubTab === 'function') switchPracticeSubTab('exam');
  window.scrollTo({top: 0, behavior: 'smooth'});
}
