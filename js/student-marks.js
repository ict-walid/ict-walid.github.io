/* درجات الاختياري للطالب + حماية إجابات المقالي (ترم أول)
   1) في الدرس: لما الطالب يجاوب كل أسئلة الاختيار تظهرله درجته: «درجة الاختياري: ٨ من ١٠».
   2) في الامتحان: بعد التسليم تظهر درجة الاختيار جنب النتيجة.
   3) النسخ واللصق والإفلات داخل صناديق الإجابة المقالية مقفولين (ردع، مش حماية كاملة).
   4) زر «اعرض الإجابة النموذجية» مايفتحش قبل ما الطالب يكتب إجابته (١٠ كلمات على الأقل)،
      وكذلك نص الإجابة النموذجية في تصحيح الامتحان.
   الملف بيقرأ نفس بيانات الحفظ (appState.solvedAssess) ومايغيّرش طريقة الحفظ ولا التصحيح. */
(function () {
  'use strict';
  if (window.__smLoaded) return; window.__smLoaded = true;

  /*
     أقل عدد كلمات لإجابة مقالي (10) — نفس الرقم في lesson-gate.js وessay-words.js وعلى السيرفر.
   */
  var MIN_WORDS = 10;
  /* نفس قاعدة السيرفر: كلمات حقيقية مختلفة بس (مش رموز ولا أرقام ولا كلمة مكررة) */
  function wc(v) {
    try { if (typeof window.ictRealWords === 'function') return window.ictRealWords(v).count; } catch (e) {}
    v = String(v || '').trim(); return v ? v.split(/\s+/).length : 0;
  }
  function picks() { try { return (appState && appState.solvedAssess) || {}; } catch (e) { return {}; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function toast(msg) {
    try {
      var host = document.getElementById('sm-toast');
      if (!host) {
        host = document.createElement('div'); host.id = 'sm-toast';
        host.style.cssText = 'position:fixed;z-index:9999;inset-inline:0;bottom:18px;display:flex;justify-content:center;pointer-events:none;padding:0 12px';
        document.body.appendChild(host);
      }
      host.innerHTML = '<div style="background:#1e293b;color:#fff;font-weight:800;font-size:.85rem;line-height:1.6;padding:.7rem 1.1rem;border-radius:.9rem;box-shadow:0 10px 30px rgba(0,0,0,.28);max-width:34rem;text-align:center">' + esc(msg) + '</div>';
      clearTimeout(host.__t);
      host.__t = setTimeout(function () { host.innerHTML = ''; }, 3600);
    } catch (e) {}
  }

  /* ---------- 1) درجة الاختياري في الدرس ---------- */
  /* الدرجة بقت من السيرفر: بعد تسليم الدرس كله السيرفر بيرجّع الصح والغلط والمفتاح.
     مفيش حساب محلي للمفتاح في الصفحة. */
  /*
     بتجيب درجة الاختيار من السيرفر بعد التسليم. مفيش تصحيح في المتصفح،
     عشان الطالب مايشوفش الإجابات الصح قبل ما يسلّم.
   */
  function srvScore(prefix) {
    try { return window.aLessonSummary ? window.aLessonSummary(prefix) : null; } catch (e) { return null; }
  }
  function scoreHtml(s) {
    if (!s || !s.graded || !s.total) return '';
    var good = s.right === s.total;
    var bg = good ? 'bg-emerald-100 text-emerald-900 border-emerald-300' : 'bg-blue-100 text-blue-900 border-blue-300';
    return '<div class="mb-2"><span class="inline-block px-3 py-1.5 rounded-xl border text-xs sm:text-sm font-extrabold ' + bg + '">📊 درجة الاختياري: ' + s.right + ' من ' + s.total + '</span></div>';
  }

  var origRenderAssess = window.renderAssessItems;
  if (typeof origRenderAssess === 'function') {
    window.renderAssessItems = function (items, prefix) {
      var html = origRenderAssess.apply(this, arguments);
      try {
        return '<div id="sm-score-' + esc(prefix) + '">' + scoreHtml(srvScore(prefix)) + '</div>' + html;
      } catch (e) { return html; }
    };
  }
  function refreshScore(prefix) {
    try {
      var host = document.getElementById('sm-score-' + prefix); if (!host) return;
      host.innerHTML = scoreHtml(srvScore(prefix));
    } catch (e) {}
  }
  /* السيرفر رجّع نتيجة الدرس كله بعد التسليم: نحدّث شريط الدرجة */
  window.addEventListener('assess-graded', function (ev) {
    try { var d = (ev && ev.detail) || {}; if (d.prefix) refreshScore(d.prefix); } catch (e) {}
  });
  var origPick = window.assessPick;
  if (typeof origPick === 'function') {
    window.assessPick = function (id) {
      var r = origPick.apply(this, arguments);
      try {
        var m = String(id || '').match(/^(assess|comp)-(\d+-\d+)-\d+$/);
        if (m) refreshScore(m[1] + '-' + m[2]);
      } catch (e) {}
      return r;
    };
  }

  /* ---------- 2) درجة الاختيار في الامتحان بعد التسليم ---------- */
  var origFinish = window.examFinish;
  if (typeof origFinish === 'function') {
    window.examFinish = function (u, force) {
      var r = origFinish.apply(this, arguments);
      function add() {
        try {
          var ex = window.__t1ex && window.__t1ex[u];
          if (!ex || !ex.finished) return;
          var box = document.getElementById('exam-result');
          if (!box || box.classList.contains('hidden') || box.querySelector('.sm-mcq')) return;
          var mt = 0, right = 0;
          ex.list.forEach(function (it) {
            if (it.type !== 'mcq') return;
            mt++;
            var rr = ex.res[it.id];
            if (rr && rr.ok) right++;
          });
          var d = document.createElement('div');
          d.className = 'sm-mcq text-sm sm:text-base font-extrabold text-blue-900 dark:text-blue-200 mt-1';
          d.textContent = '📊 درجة الاختياري: ' + right + ' من ' + mt;
          box.appendChild(d);
        } catch (e) {}
      }
      if (r && typeof r.then === 'function') return r.then(function (v) { add(); return v; });
      add(); return r;
    };
  }

  /* ---------- 3) منع النسخ واللصق في صناديق المقالي ---------- */
  function isComprehensiveExamCopyAllowed() {
    try { return window.__ICT_COMPREHENSIVE_COPY_ALLOWED === true && typeof window.__ICT_IS_COMPREHENSIVE_EXAM === 'function' && window.__ICT_IS_COMPREHENSIVE_EXAM(); } catch (e) { return false; }
  }
  function isEssayBox(t) {
    if (!t || t.tagName !== 'TEXTAREA') return false;
    var id = String(t.id || '');
    return /-eta$/.test(id) || /-ta$/.test(id);
  }
  ['paste', 'drop', 'copy', 'cut'].forEach(function (evt) {
    document.addEventListener(evt, function (ev) {
      if (!isEssayBox(ev.target) || isComprehensiveExamCopyAllowed()) return;
      ev.preventDefault();
      ev.stopPropagation();
      if (evt === 'paste' || evt === 'drop') toast('اللصق مقفول هنا — اكتب إجابتك بنفسك.');
      else toast('النسخ مقفول من صندوق الإجابة — اكتب إجابتك بنفسك.');
    }, true);
  });
  document.addEventListener('keydown', function (ev) {
    if (!isEssayBox(ev.target) || isComprehensiveExamCopyAllowed()) return;
    var k = String(ev.key || '').toLowerCase();
    if ((ev.ctrlKey || ev.metaKey) && (k === 'v' || k === 'x' || k === 'c')) {
      ev.preventDefault();
      ev.stopPropagation();
      if (k === 'v') toast('اللصق مقفول هنا — اكتب إجابتك بنفسك.');
    }
  }, true);

  /* ---------- 4) الإجابة النموذجية بعد كتابة إجابتك ---------- */
  document.addEventListener('click', function (ev) {
    try {
      var bt = ev.target && ev.target.closest ? ev.target.closest('button') : null;
      if (!bt) return;
      var oc = bt.getAttribute('onclick') || '';
      if (!/classList\.toggle\('hidden'\)/.test(oc)) return;
      var label = String(bt.textContent || '');
      if (label.indexOf('اعرض الإجابة') === -1) return;
      var m = /getElementById\('([^']+)'\)/.exec(oc);
      if (!m) return;
      var ta = document.getElementById(m[1] + '-eta') || document.getElementById(m[1] + '-ta');
      if (!ta) return; /* سؤال بدون صندوق إجابة (مالوش خيارات) — يتفتح عادي */
      if (wc(ta.value) >= MIN_WORDS) return;
      ev.preventDefault();
      ev.stopPropagation();
      toast('اكتب إجابتك الأول (' + MIN_WORDS + ' كلمات على الأقل) وبعدها تظهر الإجابة النموذجية.');
    } catch (e) {}
  }, true);

  /* تصحيح الامتحان: نخفي نص الإجابة النموذجية لو إجابة الطالب أقل من ١٠ كلمات */
  var origCheck = window.examCheckEssay;
  if (typeof origCheck === 'function') {
    window.examCheckEssay = function (u, i) {
      var r = origCheck.apply(this, arguments);
      try {
        var ex = window.__t1ex && window.__t1ex[u];
        if (!ex || !ex.list || !ex.list[i]) return r;
        var it = ex.list[i];
        if (it.type !== 'essay') return r;
        var ta = document.getElementById(it.id + '-ta');
        var v = ta ? ta.value : ((ex.ans && ex.ans[i]) || '');
        if (wc(v) >= MIN_WORDS) return r;
        var fb = document.getElementById(it.id + '-fb');
        if (!fb || !fb.textContent || fb.textContent.indexOf('الإجابة النموذجية') === -1) return r;
        var cut = fb.textContent.indexOf('الإجابة النموذجية');
        fb.textContent = fb.textContent.slice(0, cut).replace(/\s+$/, '') +
          '\n\nالإجابة النموذجية تظهر بعد ما تكتب إجابتك (' + MIN_WORDS + ' كلمات على الأقل).';
      } catch (e) {}
      return r;
    };
  }
})();
