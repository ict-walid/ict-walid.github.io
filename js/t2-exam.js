/* تانية بكالوريا — امتحان الترم التاني: التصحيح بعد التسليم فقط
   - مفيش صح/غلط ولا شرح قبل التسليم، ومفيش زرار تثبيت إجابة.
   - الطالب يختار ويغيّر براحته، ويرجع لأي سؤال، لحد ما يسلّم.
   - التقدّم والإجابات والنتيجة محفوظة على الجهاز، فالنتيجة بتفضل بعد refresh. */
(function () {
  /*
     مفتاح حفظ امتحان الترم التاني على جهاز الطالب. لو غيّرته، أي امتحان بدأ قبل كده
     هيضيع — سيبه زي ما هو إلا لو فيه سبب.
   */
  var KEY = 'ict_t2_exam_v1';
  var orig = window.t2Quiz;
  if (typeof orig !== 'function') return;

  function css() {
    if (document.getElementById('t2x-style')) return;
    var st = document.createElement('style');
    st.id = 't2x-style';
    st.textContent =
      '.t2x-opt{display:block;width:100%;text-align:right;border:2px solid #cbd5e1;background:#fff;color:#0f172a;border-radius:.75rem;padding:.7rem .85rem;font-size:.95rem;line-height:1.9;margin-bottom:.5rem;font-weight:600;cursor:pointer}' +
      '.dark .t2x-opt{background:#1e293b;border-color:#475569;color:#e2e8f0}' +
      '.t2x-opt:hover{border-color:#93c5fd}' +
      '.t2x-opt.t2x-sel{border-color:#1d4ed8 !important;background:#eff6ff !important;color:#0f172a !important;font-weight:800}' +
      '.dark .t2x-opt.t2x-sel{background:#1e3a8a !important;border-color:#60a5fa !important;color:#fff !important}' +
      '.t2x-nav{display:inline-block;border-radius:.75rem;padding:.55rem 1rem;font-weight:800;font-size:.85rem;border:1px solid #cbd5e1;background:#fff;color:#0f172a;margin:.15rem;cursor:pointer}' +
      '.dark .t2x-nav{background:#334155;border-color:#475569;color:#e2e8f0}' +
      '.t2x-nav[disabled]{opacity:.4;cursor:default}' +
      '.t2x-dot{display:inline-flex;align-items:center;justify-content:center;width:2rem;height:2rem;border-radius:.5rem;font-size:.75rem;font-weight:800;margin:.12rem;border:1px solid #cbd5e1;background:#fff;color:#334155;cursor:pointer}' +
      '.dark .t2x-dot{background:#334155;border-color:#475569;color:#e2e8f0}' +
      '.t2x-dot.t2x-on{background:#1d4ed8 !important;color:#fff !important;border-color:#1d4ed8 !important}' +
      '.t2x-dot.t2x-cur{outline:2px solid #f59e0b;outline-offset:1px}';
    document.head.appendChild(st);
  }

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function sig(set) {
    var a = set[0] || {}, z = set[set.length - 1] || {};
    return set.length + '|' + String(a.q || '').slice(0, 60) + '|' + String(z.q || '').slice(0, 30);
  }
  /*
     بترجّع المحفوظ لو كان لنفس مجموعة الأسئلة (نفس البصمة sig)، وإلا بتبدأ من جديد.
     كده الطالب مايشوفش إجابات امتحان تاني بالغلط.
   */
  function load(set) {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { s = null; }
    if (!s || s.sig !== sig(set)) return { sig: sig(set), i: 0, picks: {}, ask: false, submitted: false };
    if (!s.picks) s.picks = {};
    if (typeof s.i !== 'number' || s.i < 0 || s.i >= set.length) s.i = 0;
    return s;
  }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function count(s, n) { var c = 0; for (var i = 0; i < n; i++) { if (s.picks[i] !== undefined) c++; } return c; }
  function setOf() { try { return (typeof T2 !== 'undefined' && T2 && T2.quizSet) || []; } catch (e) { return []; } }

  function card(inner) {
    return '<div class="bg-white dark:bg-slate-800 rounded-3xl p-5 sm:p-8 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4">' + inner + '</div>';
  }

  function examHTML(set, title) {
    var s = load(set), n = set.length, q = set[s.i] || set[0], picked = s.picks[s.i], i;
    var opts = '';
    (q.options || []).forEach(function (o, k) {
      opts += '<button type="button" class="t2x-opt' + (picked === k ? ' t2x-sel' : '') + '" onclick="t2xPick(' + k + ')">' + esc(o) + '</button>';
    });
    var dots = '';
    for (i = 0; i < n; i++) {
      dots += '<button type="button" class="t2x-dot' + (s.picks[i] !== undefined ? ' t2x-on' : '') + (i === s.i ? ' t2x-cur' : '') + '" onclick="t2xJump(' + i + ')">' + (i + 1) + '</button>';
    }
    var nav = '<div class="flex flex-wrap items-center justify-between gap-2">' +
      '<button type="button" class="t2x-nav" onclick="t2xGo(-1)"' + (s.i === 0 ? ' disabled' : '') + '>→ السؤال اللي فات</button>' +
      (s.i < n - 1
        ? '<button type="button" class="t2x-nav" onclick="t2xGo(1)">السؤال اللي بعده ←</button>'
        : '<button type="button" class="t2x-nav" style="background:#047857;border-color:#047857;color:#fff" onclick="t2xAsk()">تسليم الامتحان ✓</button>') +
      '</div>';
    return card(
      '<div class="flex flex-wrap items-center justify-between gap-2">' +
        '<div class="text-xs sm:text-sm font-extrabold text-slate-600 dark:text-slate-300">' + esc(title) + ' · سؤال ' + (s.i + 1) + ' من ' + n + '</div>' +
        '<div class="text-xs font-bold text-slate-500 dark:text-slate-400">أجبت ' + count(s, n) + ' من ' + n + '</div>' +
      '</div>' +
      '<p class="text-base sm:text-lg font-bold leading-8">' + esc(q.q) + '</p>' +
      '<div>' + opts + '</div>' +
      '<div class="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 p-3 text-xs font-bold text-amber-900 dark:text-amber-200">الدرجة والتصحيح بيطلعوا بعد التسليم. تقدر ترجع لأي سؤال وتغيّر إجابتك براحتك لحد ما تسلّم.</div>' +
      nav +
      '<div class="pt-2 border-t border-slate-100 dark:border-slate-700">' + dots + '</div>'
    );
  }

  function confirmHTML(set) {
    var s = load(set), n = set.length, left = n - count(s, n);
    return card(
      '<div class="text-center text-4xl">📝</div>' +
      '<h3 class="text-lg sm:text-xl font-extrabold text-center">متأكد إنك خلصت؟</h3>' +
      '<p class="text-sm font-bold text-center leading-8">' +
        (left ? 'فاضل ' + left + ' سؤال من غير إجابة.' : 'جاوبت كل الأسئلة.') +
        ' بعد التسليم بتشوف درجتك وتصحيح كل سؤال، ومش هتقدر تغيّر إجاباتك.' +
      '</p>' +
      (left ? '<div class="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 p-3 text-xs font-bold text-amber-900 dark:text-amber-200 text-center">راجع الأسئلة الفاضية الأول لو تحب.</div>' : '') +
      '<div class="flex flex-wrap justify-center gap-2 pt-1">' +
        '<button type="button" class="t2x-nav" onclick="t2xCancel()">→ رجع راجع الأسئلة</button>' +
        '<button type="button" class="t2x-nav" style="background:#047857;border-color:#047857;color:#fff" onclick="t2xConfirm()">سلّم واعرض التصحيح</button>' +
      '</div>'
    );
  }

  /*
     شاشة النتيجة: الدرجة + الإجابات الصح والغلط. مفيش تصحيح قبل التسليم خالص.
   */
  function resultHTML(set, title) {
    var s = load(set), n = set.length, right = 0, i, q, pick, ok;
    for (i = 0; i < n; i++) { if (s.picks[i] === set[i].correct) right++; }
    var pct = n ? Math.round(right * 100 / n) : 0;
    var rows = '';
    for (i = 0; i < n; i++) {
      q = set[i]; pick = s.picks[i]; ok = pick === q.correct;
      rows += '<div class="rounded-xl border-2 p-3 space-y-1" style="border-color:' + (ok ? '#86efac' : '#fca5a5') + '">' +
        '<div class="text-xs font-bold text-slate-500 dark:text-slate-400">سؤال ' + (i + 1) + ' · ' + (ok ? '✅ صح' : '❌ غلط') + '</div>' +
        '<div class="text-sm font-extrabold leading-7">' + esc(q.q) + '</div>' +
        '<div class="text-sm leading-7">إجابتك: <b style="color:' + (ok ? '#15803d' : '#b91c1c') + '">' + (pick === undefined ? 'مفيش إجابة' : esc(q.options[pick])) + '</b></div>' +
        (ok ? '' : '<div class="text-sm leading-7">الإجابة الصح: <b style="color:#15803d">' + esc(q.options[q.correct]) + '</b></div>') +
        (q.why ? '<div class="text-xs leading-7 text-slate-600 dark:text-slate-300">' + esc(q.why) + '</div>' : '') +
      '</div>';
    }
    return '<div class="space-y-4">' +
      '<div class="bg-white dark:bg-slate-800 rounded-3xl p-5 sm:p-8 border border-slate-200 dark:border-slate-700 shadow-sm space-y-3 text-center">' +
        '<div class="text-xs sm:text-sm font-extrabold text-slate-500 dark:text-slate-400">' + esc(title) + ' — النتيجة</div>' +
        '<div class="text-4xl sm:text-5xl font-extrabold text-slate-900 dark:text-white">' + right + ' من ' + n + '</div>' +
        '<div class="text-base font-extrabold text-blue-800 dark:text-blue-300">' + pct + '٪</div>' +
        '<div class="text-xs font-bold text-slate-500 dark:text-slate-400">التصحيح الكامل تحت كل سؤال.</div>' +
        '<button type="button" class="t2x-nav" onclick="t2xReset()">🔄 امتحان جديد من الأول</button>' +
      '</div>' +
      '<div class="space-y-3">' + rows + '</div>' +
    '</div>';
  }

  window.t2Quiz = function (set, title) {
    var isExam = false;
    try { isExam = (typeof T2 !== 'undefined' && T2 && (T2.qmode === 'exam' || T2.qmode === 'chapter')); } catch (e) {}
    if (!isExam) return orig.apply(this, arguments);
    css();
    var list = set || [], t = title || 'امتحان الترم التاني';
    if (!list.length) return card('<div class="text-center font-bold">مفيش أسئلة في الامتحان.</div>');
    var s = load(list);
    if (s.submitted) return resultHTML(list, t);
    if (s.ask) return confirmHTML(list);
    return examHTML(list, t);
  };

  window.t2xPick = function (k) {
    var set = setOf(), s = load(set);
    if (s.submitted) return;
    s.picks[s.i] = k; save(s); window.renderTerm2();
  };
  window.t2xGo = function (d) {
    var set = setOf(), s = load(set), n = set.length;
    s.i = Math.max(0, Math.min(n - 1, s.i + d)); s.ask = false; save(s);
    window.renderTerm2(); window.scrollTo(0, 0);
  };
  window.t2xJump = function (i) {
    var set = setOf(), s = load(set);
    if (i < 0 || i >= set.length) return;
    s.i = i; s.ask = false; save(s);
    window.renderTerm2(); window.scrollTo(0, 0);
  };
  window.t2xAsk = function () {
    var set = setOf(), s = load(set);
    s.ask = true; save(s); window.renderTerm2(); window.scrollTo(0, 0);
  };
  window.t2xCancel = function () {
    var set = setOf(), s = load(set);
    s.ask = false; save(s); window.renderTerm2();
  };
  window.t2xConfirm = function () {
    var set = setOf(), s = load(set);
    s.submitted = true; s.ask = false; save(s);
    /* بنحفظ النتيجة وقت التسليم — الخريطة بتقراها من هنا */
    try {
      var right = 0;
      set.forEach(function (x, i) { if (s.picks[i] === x.correct) right++; });
      saveScore({ s: right, n: set.length, t: Date.now() });
    } catch (e) { }
    window.renderTerm2(); window.scrollTo(0, 0);
  };
  /* ---------- نتيجة امتحان الترم التاني على جهاز الطالب ----------
     الامتحان بيتصحح على الجهاز، فبنحفظ نتيجته بنفس الطريقة (مفتاح لكل حساب)
     عشان الخريطة تعرض نتيجة الترم التاني، مش نتيجة امتحان الترم الأول. */
  function scoreKey() {
    var u = '';
    try { u = (window.cloudStore && window.cloudStore.auth && window.cloudStore.auth.currentUser && window.cloudStore.auth.currentUser.uid) || ''; } catch (e) { u = ''; }
    /* امتحان شامل الفصل ليه مفتاح لوحده، عشان مايكتبش فوق نتيجة امتحان الترم */
    var ch = '';
    try { if (typeof T2 !== 'undefined' && T2 && T2.qmode === 'chapter' && T2.chapter) ch = 'ch' + String(T2.chapter) + ':'; } catch (e) { ch = ''; }
    return 'ict_t2_term_score_v1:' + ch + (u || 'anon');
  }
  function saveScore(rec) {
    try { localStorage.setItem(scoreKey(), JSON.stringify(rec)); } catch (e) { }
  }
  /* بترجّع آخر نتيجة محفوظة للطالب الحالي: {s: صح, n: إجمالي, t: الوقت} أو null */
  window.ictT2TermScore = function () {
    try {
      var r = JSON.parse(localStorage.getItem(scoreKey()) || 'null');
      if (r && typeof r.s === 'number' && typeof r.n === 'number' && r.n > 0) return { s: r.s, n: r.n, t: Number(r.t) || 0 };
    } catch (e) { }
    return null;
  };

  window.t2xReset = function () {
    try { localStorage.removeItem(KEY); } catch (e) {}
    window.renderTerm2(); window.scrollTo(0, 0);
  };
})();
