/* حفظ حالة الاختبارات (أسئلة + إجابات) عبر تحديث الصفحة حتى التسليم؛ بعد التسليم أي إعادة تعطي أسئلة جديدة */
(function () {
  /*
     PFX = بادئة مفاتيح الحفظ على جهاز الطالب (كل حساب له مفتاح لوحده)،
     MAX_AGE = أقصى عمر لحالة اختبار محفوظة: 48 ساعة، بعدها بتترمي وبيبدأ من جديد.
   */
  var PFX = 'ict_exam_v1_', MAX_AGE = 48 * 3600 * 1000;
  function uid() {
    try {
      var u = appState.currentUser;
      if (appState.isTeacherMode || (u && u.username === 'mr_walid_preview')) return 'preview';
      if (!u) return null;
      return String(u.uid || u.username || '');
    } catch (e) { return null; }
  }
  var UNITS = ['1', '2', '3', '4', 'term'], CKEY = 'exam:', cloudTimer = null;
  function cloudEntry(u) {
    try {
      var raw = appState.solvedAssess && appState.solvedAssess[CKEY + u];
      var v = raw ? JSON.parse(raw) : null;
      return (v && v.list && v.t) ? v : null;
    } catch (e) { return null; }
  }
  /*
     بتقرا حالة الاختبارات من جهاز الطالب، ولو فيه نسخة أحدث في حسابه على السحابة
     بتاخد السحابة (عشان الطالب اللي بدّل جهاز يكمل من حيث ما وقف).
   */
  function load() {
    var id = uid(); if (!id) return null;
    var all; try { all = JSON.parse(localStorage.getItem(PFX + id) || '{}') || {}; } catch (e) { all = {}; }
    if (id !== 'preview') UNITS.forEach(function (u) {
      var c = cloudEntry(u);
      if (c && (!all[u] || (all[u].t || 0) < c.t)) all[u] = c;
    });
    return all;
  }
  /*
     بتحفظ الحالة في حساب الطالب على Firestore، بتأخير 1.2 ثانية
     عشان مايتبعتش طلب مع كل حرف الطالب بيكتبه.
   */
  function cloudPut(u, entry) {
    try {
      if (uid() === 'preview' || !entry) return;
      (appState.solvedAssess = appState.solvedAssess || {})[CKEY + u] = JSON.stringify(entry);
      if (typeof persistAssessLocal === 'function') persistAssessLocal();
      clearTimeout(cloudTimer);
      cloudTimer = setTimeout(function () { try { persistAssessCloud(); } catch (e) {} }, 1200);
    } catch (e) {}
  }
  function store(all) { var id = uid(); if (!id) return; try { localStorage.setItem(PFX + id, JSON.stringify(all)); } catch (e) {} }
  /*
     بتحفظ الاختبار الحالي: الاختيارات، نصوص المقالي، وزمن كل سؤال.
     لو الطالب فاتح تابين على نفس الاختبار، بتضم إجابات التاب التاني بدل ما تكتب عليها.
   */
  function save(u) {
    try {
      var ex = window.__t1ex && window.__t1ex[u]; if (!ex) return;
      var all = load(); if (!all) return;
      var res = {}, ans = {}, tm = {};
      ex.list.forEach(function (it, i) {
        var r = ex.res[it.id];
        if (it.type === 'mcq') { if (r) res[i] = r.picked; }
        else {
          var ta = document.getElementById(it.id + '-ta');
          var v = ta ? ta.value : (ex.ans && ex.ans[i]) || '';
          if (v) ans[i] = v;
          if (r) res[i] = 'c';
          var t = null;
          try { t = (typeof window.__qtimeGet === 'function') ? window.__qtimeGet(it.id) : null; } catch (e2) {}
          if (!t) { try { t = (appState.solvedAssess || {})['tm:' + it.id] || null; } catch (e3) {} }
          if (t && t.ms) tm[i] = t;
        }
      });
      ex.ans = ex.ans || {}; Object.keys(ans).forEach(function (k) { ex.ans[k] = ans[k]; });
      var listOut = ex.list.map(function (it) { return [it.type === 'mcq' ? 'm' : 'e', it.lid, (typeof it.i === 'number' ? it.i : ((typeof T1_ASSESS !== 'undefined' && T1_ASSESS[it.lid]) ? T1_ASSESS[it.lid].indexOf(it.x) : -1))]; });
      /* تابين مفتوحين على نفس الاختبار: بنضم إجابات التاب التاني بدل ما نكتب عليها */
      var prev = all[u];
      var sameExam = !!(prev && prev.list && JSON.stringify(prev.list) === JSON.stringify(listOut));
      if (sameExam) {
        Object.keys(prev.res || {}).forEach(function (k) { if (res[k] === undefined) res[k] = prev.res[k]; });
        Object.keys(prev.ans || {}).forEach(function (k) { if (!ans[k]) ans[k] = prev.ans[k]; });
        Object.keys(prev.tm || {}).forEach(function (k) { if (!tm[k]) tm[k] = prev.tm[k]; });
      }
      /* بنحفظ صندوق النتيجة نفسه: بعد الريفريش السيرفر مش بيرجّع النتيجة تاني،
         فالطالب كان بياخد درجة وبتختفي من قدامه. */
      var rb = document.getElementById('exam-result');
      var resHtml = (rb && ex.finished && String(rb.innerHTML || '').trim()) ? rb.innerHTML : ((prev && prev.resultHtml) || '');
      all[u] = { t: Date.now(), finished: !!(ex.finished || (sameExam && prev.finished)), res: res, ans: ans, tm: tm,
        resultHtml: resHtml, list: listOut,
        marks: ex.marks || (prev && prev.marks) || null, items: ex.items || (prev && prev.items) || null };
      store(all);
      cloudPut(u, all[u]);
    } catch (e) {}
  }
  function rebuild(u, s) {
    var list = s.list.map(function (r, i) {
      if (typeof r === 'string') r = r.split(':');
      var Q = (typeof T1_QUESTIONS !== 'undefined') ? T1_QUESTIONS : {};
      var x = (Q[r[1]] || [])[Number(r[2])]; if (!x) throw 0;
      return { type: r[0] === 'm' ? 'mcq' : 'essay', lid: r[1], i: Number(r[2]), x: x, id: (u === 'term' ? 'exterm-' : 'ex' + u + '-') + i };
    });
    return { u: u, list: list, res: {}, finished: false };
  }
  /*
     ترجيع الإجابات على الصفحة بعد الاستعادة.
     المشكلة القديمة: الرسم بيحصل بعد ما الدالة ترجع، فكانت الاستعادة بتنادي examPick
     والزرار لسه مش موجود في الصفحة → الإجابة محفوظة بس مش متعلّمة.
     الحل: نستنى لحد ما زرار أول سؤال اختيار يظهر في الصفحة (محاولات متكررة) وبعدها نعلّم.
   */
  function applyReplay(u, replay, tries) {
    try {
      var ex = window.__t1ex && window.__t1ex[u];
      if (!ex || !replay) return;
      var firstMc = null;
      for (var j = 0; j < ex.list.length; j++) { if (ex.list[j].type === 'mcq') { firstMc = ex.list[j]; break; } }
      if (firstMc && !document.getElementById(firstMc.id + '-mc')) {
        if ((tries || 0) > 0) setTimeout(function () { applyReplay(u, replay, (tries || 0) - 1); }, 150);
        return;
      }
      ex.ans = replay.ans || {};
      ex.list.forEach(function (it, i) {
        if (it.type === 'essay' && replay.ans && replay.ans[i]) { var ta = document.getElementById(it.id + '-ta'); if (ta) ta.value = replay.ans[i]; }
      });
      ex.list.forEach(function (it, i) {
        var v = replay.res[i]; if (v === undefined) return;
        if (it.type === 'mcq') examPick(u, i, v); else examCheckEssay(u, i);
      });
      if (replay.finished) {
        window.__ictReplayFinish = true;
        /* النتيجة المحفوظة بتترجع الأول — أسرع وأضمن من إعادة حساب */
        var rb0 = document.getElementById('exam-result');
        var rHtml = replay.html || replay.resultHtml || '';
        if (rHtml && rb0 && !String(rb0.innerHTML || '').trim()) {
          try {
            rb0.innerHTML = rHtml;
            rb0.classList.remove('hidden');
            var nbR = document.getElementById('ex-new-' + u); if (nbR) nbR.classList.add('hidden');
            var fbR = document.getElementById('ex-finish-' + u); if (fbR) fbR.classList.add('hidden');
            var fR = window.__t1ex[u]; if (fR) fR.finished = true;
            /* النتيجة المحفوظة اترجعت — مفيش داعي نعيد التسليم/الحساب (كان بيمسح الصندوق) */
            if (typeof save === 'function') save(u);
            return;
          } catch (eH) { }
        }
        /* ممنوع إعادة التسليم عند الاستعادة: إعادة التصحيح كانت بتغيّر درجة المقالي
           بعد الريفريش (7.15 بقت 5.7 في نفس التسليم). بنعرض المخزّن بس. */
        if (u === 'term' && typeof window.t1TermShowSubmitted === 'function') { try { window.t1TermShowSubmitted(); } catch (eR) {} }
        else if (typeof window.t1UnitShowStored === 'function') { try { window.t1UnitShowStored(u); } catch (eU) {} }
        var nb = document.getElementById('ex-new-' + u); if (nb) nb.classList.add('hidden');
        var fb2 = document.getElementById('ex-finish-' + u); if (fb2) fb2.classList.add('hidden');
        try { var f2 = window.__t1ex[u]; if (f2) f2.finished = true; } catch (eF) {}
      }
      save(u);
    } catch (e) {}
  }

  /*
     شبكة أمان: بعد أي استعادة لاختبار متسلَّم، لو صندوق النتيجة فضل فاضي
     (السيرفر مش بيرجّع النتيجة تاني بعد الريفريش) بنحط النتيجة المحفوظة.
   */
  function restoreResultBox(u, html, tries) {
    if (!html) return;
    try {
      var box = document.getElementById('exam-result');
      if (box) {
        if (!String(box.innerHTML || '').trim()) {
          box.innerHTML = html;
          box.classList.remove('hidden');
          var ex = window.__t1ex && window.__t1ex[u];
          if (ex) ex.finished = true;
          var nb = document.getElementById('ex-new-' + u); if (nb) nb.classList.add('hidden');
          var fb = document.getElementById('ex-finish-' + u); if (fb) fb.classList.add('hidden');
        }
        return;
      }
    } catch (e) { }
    if ((tries || 0) > 0) setTimeout(function () { restoreResultBox(u, html, (tries || 0) - 1); }, 250);
  }

  /*
     إعادة تلوين الاختيارات بعد الريفريش — نسخة مقاومة لإعادة الرسم.
     applyReplay بتعلّم الاختيارات، لكن فيه مسار بيإعيد رسم الاختبار بعدها
     (تأمين فتح الاختبار جوه الدروس)، فالرسم الجديد بيمسح التلوين.
     الدالة دي بتعيد التلوين من الحالة المحفوظة كذا مرة في أول ثواني.
  */
  function repaintPicks(u, src, tries) {
    try {
      var ex = window.__t1ex && window.__t1ex[u];
      if (!ex || !ex.list) return;
      var res = (src && src.res) || {};
      ex.list.forEach(function (it, i) {
        if (it.type !== 'mcq') return;
        var v = (ex.picks && ex.picks[i] !== undefined) ? ex.picks[i] : res[i];
        if (v === undefined || v === null || v === 'c') return;
        var box = document.getElementById(it.id + '-mc');
        if (!box) return;
        var btns = box.querySelectorAll('button[data-opt]');
        if (!btns.length) return;
        var painted = false;
        for (var j = 0; j < btns.length; j++) { if ((btns[j].className || '').indexOf('bg-blue-100') >= 0) { painted = true; break; } }
        if (painted) return;
        if (!ex.picks) ex.picks = {};
        ex.picks[i] = v;
        try { if (typeof window.examPick === 'function') window.examPick(u, i, v); } catch (e2) { }
      });
    } catch (e) { }
    if ((tries || 0) > 0) setTimeout(function () { repaintPicks(u, src, (tries || 0) - 1); }, 400);
  }

  var origShow = {};
  /*
     بتلفّ دالة عرض الاختبار: تستعيد المحفوظ قبل الرسم، وبعد الرسم ترجّع الإجابات مكانها.
     الاختبار المتسلَّم بيفضل متسلَّم — مفيش إعادة فتح تمسح النتيجة.
   */
  function wrapShow(name, key) {
    var f = window[name]; if (typeof f !== 'function') return; origShow[name] = f;
    window[name] = function (a, b) {
      var u = key || a, fresh = key ? a : b;
      var args = Array.prototype.slice.call(arguments);
      var mem = window.__t1ex[u], restoring = !!window.__ictRestoring;
      var s = null;
      /* بنقرا المحفوظ دايمًا (مش بس لما الذاكرة فاضية): الذاكرة بعد الريفريش بتتعمل
         جديدة ومابتعرفش إن الاختبار متسلَّم، فالمحفوظ هو اللي بيقول. */
      if (!fresh) { var all = load(); s = all && all[u]; if (s && (Date.now() - s.t > MAX_AGE || !s.list || !s.list.length)) s = null; }
      /* الامتحان المتسلَّم يفضل متسلَّم: إعادة الفتح تعرض النتيجة، ولا إعادة إلا بعد تصفير المعلم (السجل الفارغ بعد التصفير = اختبار جديد مختلف) */
      if (fresh) { delete window.__t1ex[u]; s = null; args = key ? [true] : [u, true]; mem = null; }
      var replay = null;
      /* لو المحفوظ بيقول إن الاختبار متسلَّم والذاكرة ماعندهاش كده، المحفوظ هو الصحيح:
         من غيره الطالب بيفتح الاختبار بعد الريفريش بيلاقيه «متسلَّم» من غير نتيجة. */
      if (s && (!mem || (s.finished && !mem.finished))) { try { window.__t1ex[u] = rebuild(u, s); replay = s; } catch (e) { delete window.__t1ex[u]; replay = null; } }
      else if (!fresh && mem) {
        /* الاختبار محمّل بالفعل في الذاكرة: أعد رسم إجاباته (أو نتيجته لو متسلَّم) على الصفحة الجديدة */
        replay = { finished: !!mem.finished, res: {}, ans: mem.ans || {}, html: (s && s.resultHtml) || '' };
        mem.list.forEach(function (it, i) { var rr = mem.res[it.id]; if (rr) replay.res[i] = it.type === 'mcq' ? rr.picked : 'c'; });
        mem.res = {}; mem.finished = false;
      }
      var r = f.apply(this, args);
      if (replay) { applyReplay(u, replay, 12); if (replay.finished) { try { window.scrollTo(0, 0); } catch (eS) {} } }
      var sFin = !!((s && s.finished) || (replay && replay.finished));
      if (sFin) {
        /* الدرجة المحفوظة بترجع للذاكرة، وبعدها بنرسم صندوق النتيجة من غير تسليم جديد */
        try {
          var exR = window.__t1ex && window.__t1ex[u];
          if (exR && s && s.marks && !exR.marks) { exR.marks = s.marks; exR.items = s.items || {}; exR.finished = true; }
        } catch (eM) { }
        restoreResultBox(u, ((s && s.resultHtml) || (replay && (replay.resultHtml || replay.html)) || ''), 24);
        (function (uu) {
          var n = 0;
          var iv = setInterval(function () {
            n++;
            try {
              var ex2 = window.__t1ex && window.__t1ex[uu];
              if (ex2 && typeof window.t1UnitShowSubmitted === 'function') {
                if (ex2.marks) { if (window.t1UnitShowSubmitted(uu)) { clearInterval(iv); return; } }
                else if (typeof window.t1UnitShowStored === 'function') { if (window.t1UnitShowStored(uu)) { clearInterval(iv); return; } }
              }
            } catch (e) { }
            if (n > 24) clearInterval(iv);
          }, 250);
        })(u);
      }
      save(u);
      /* إعادة تلوين الاختيارات المحفوظة (ضد أي إعادة رسم بعد الاستعادة) */
      if (replay) repaintPicks(u, replay, 10);
      /* أمان: لو الاختبار اتحمّل لكن الصفحة مارضيتش تعرضه، بنفتحه إحنا */
      (function (uu) {
        var tries = 0;
        var iv = setInterval(function () {
          tries++;
          try {
            var ex = window.__t1ex && window.__t1ex[uu];
            if (ex && !ex.pending && ex.list && ex.list.length) {
              clearInterval(iv);
              var want = 't1-exam-' + uu;
              appState.selectedLessonId = want;
              if (appState.activeTab !== 'lessons') switchTab('lessons');
              renderLessonExplorer();
            } else if (tries > 25) clearInterval(iv);
          } catch (e) { clearInterval(iv); }
        }, 200);
      })(u);
      return r;
    };
  }
  /*
     بنلفّ الدالتين: شامل الوحدات (showT1Exam) وشامل الترم الأول (showT1TermExam).
     لو ضفت نوع امتحان جديد، ضيف سطر زي دول.
   */
  wrapShow('showT1Exam'); wrapShow('showT1TermExam', 'term');
  /* عند إعادة رسم صفحة الاختبار مباشرة (استعادة الجلسة بعد تحديث الصفحة) بدون المرور بـ showT1Exam:
     renderT1Exam كان يبني اختبارًا جديدًا يمسح المحفوظ؛ الآن يستعيد المحفوظ أولًا ثم يعيد رسم الإجابات */
  /*
     لو الصفحة أعادت رسم الاختبار بعد تحديث (استعادة الجلسة)، بنستعيد المحفوظ الأول.
     قبل الإصلاح ده كانت الصفحة بتبدأ اختبار جديد فاضي وتمسح إجابات الطالب.
   */
  var origRenderT1 = window.renderT1Exam;
  if (typeof origRenderT1 === 'function') window.renderT1Exam = function (u) {
    var k = String(u), replay = null;
    if (uid() && !(window.__t1ex && window.__t1ex[k])) {
      var all = load(); var s = all && all[k];
      if (s && Date.now() - s.t <= MAX_AGE && s.list && s.list.length) { try { window.__t1ex[k] = rebuild(k, s); replay = s; } catch (e) { delete window.__t1ex[k]; replay = null; } }
    }
    var html = origRenderT1.apply(this, arguments);
    if (replay) setTimeout(function () { applyReplay(k, replay, 12); }, 0);

    return html;
  };
  /*
     أي اختيار أو تسليم أو تصحيح مقالي بيحفظ فورًا — مش مستنيين الطالب يقفل الصفحة.
   */
  ['examPick', 'examCheckEssay', 'examFinish'].forEach(function (n) {
    var f = window[n]; if (typeof f !== 'function') return;
    window[n] = function (u) { var r = f.apply(this, arguments); if (r && typeof r.then === 'function') return r.then(function (v) { save(u); return v; }); save(u); return r; };
  });
  /*
     كل حرف بيتكتب في خانة مقالي بيتحفظ على طول (مفيش زرار حفظ في المنصة).
   */
  document.addEventListener('input', function (e) {
    var t = e.target; if (!t || !t.id || !/-ta$/.test(t.id)) return;
    var m = /^(?:ex(\d)-|exterm-)\d+-ta$/.exec(t.id); if (!m) return;
    save(m[1] || 'term');
  });
  /* دمج أحدث حالة اختبار من الحساب (السحابة) مع المحلية عند تسجيل الدخول */
  var origMerge = window.mergeCloudAssess;
  if (typeof origMerge === 'function') window.mergeCloudAssess = function (uid0) {
    var r = origMerge.apply(this, arguments);
    try {
      var cs = window.cloudStore;
      if (cs && cs.ready && cs.db && uid0 && !(appState.currentUser && appState.currentUser.username === 'mr_walid_preview')) {
        cs.getDoc(cs.doc(cs.db, 'artifacts', cs.appId, 'public', 'data', 'students', uid0, 'assessData', 'picks')).then(function (snap) {
          if (!snap.exists()) return;
          var cloud = (snap.data() && snap.data().picks) || {}, ch = false;
          Object.keys(cloud).forEach(function (k) {
            if (k.indexOf(CKEY) !== 0) return;
            try {
              var c = JSON.parse(cloud[k]), raw = appState.solvedAssess && appState.solvedAssess[k], l = raw ? JSON.parse(raw) : null;
              if (c && c.t && (!l || (l.t || 0) < c.t)) { (appState.solvedAssess = appState.solvedAssess || {})[k] = cloud[k]; ch = true; }
            } catch (e) {}
          });
          if (ch && typeof persistAssessLocal === 'function') persistAssessLocal();
        }).catch(function () {});
      }
    } catch (e) {}
    return r;
  };
  /*
     تسجيل الخروج بيمسح حالة الاختبار من الجهاز عشان الجهاز المشترك مايسرّبش إجابات،
     ماعدا حساب المعاينة اللي بيفضل زي ما هو.
   */
  var lo = window.logoutUser;
  if (typeof lo === 'function') window.logoutUser = function () {
    var id = uid(); try { if (id && id !== 'preview') localStorage.removeItem(PFX + id); } catch (e) {} /* preview exam state survives logout/refresh */
    window.__t1ex = {};
    return lo.apply(this, arguments);
  };
})();
