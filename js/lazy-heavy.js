/* =====================================================================
   تحميل الأجزاء التقيلة عند الحاجة (بدل ما تتحمّل مع أول فتحة)
   ---------------------------------------------------------------------
   الطالب اللي نتّه ضعيف مش محتاج ينزّل كود لوحة المعلم ولا بنك الأسئلة
   عشان يشوف شاشة الدخول. الملف ده بيأجّلهم:
     • سكربتات لوحة المعلم (درجات، إجابات، متابعة، أصعب الأسئلة…) بتتحمّل
       أول ما المعلم يدخل بس.
     • بنك الأسئلة (data/t1-questions.js) بيتحمّل بعد ما حد يسجل دخول،
       أو أول ما يحتاجه المعلم.
   الترتيب محفوظ زي ما هو في الصفحة، وأي ملف بيتحمّل مرة واحدة بس.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__lazyHeavy) return; window.__lazyHeavy = true;

  var loaded = {};
  function load(src) {
    if (loaded[src]) return loaded[src];
    loaded[src] = new Promise(function (resolve) {
      var s = document.createElement('script');
      s.src = src; s.async = false;
      s.onload = function () { resolve(true); };
      s.onerror = function () { loaded[src] = null; resolve(false); };
      document.head.appendChild(s);
    });
    return loaded[src];
  }
  function chain(list) {
    var p = Promise.resolve(true);
    list.forEach(function (src) { p = p.then(function () { return load(src); }); });
    return p;
  }
  window.ictLoadScript = load;

  /* سكربتات لوحة المعلم — بالترتيب اللي كانت بيه في الصفحة */
  var TEACHER = [
    'js/p3-attempts.js?v=5',
    'js/hardest-questions.js?v=6',
    'js/progress-board.js?v=19',
    'js/answers-view.js?v=27',
    'js/grades-export.js?v=5',
    'js/prep3/p3-gate-admin.js?v=22',
    'js/teacher-insights.js?v=4'
  ];
  var teacherDone = false;
  function needTeacher() {
    if (teacherDone) return;
    teacherDone = true;
    chain(TEACHER).then(function () {
      try { if (typeof renderTeacherDashboard === 'function' && isTeacherOn()) renderTeacherDashboard(); } catch (e) {}
    });
  }
  function isTeacherOn() {
    try { if (typeof appState !== 'undefined' && appState && appState.isTeacherMode) return true; } catch (e) {}
    try {
      var el = document.getElementById('td-students-list');
      if (el) { var r = el.getBoundingClientRect ? el.getBoundingClientRect() : null; if (!r || r.width > 0 || r.height > 0) return true; }
    } catch (e) {}
    return false;
  }

  /* بنك الأسئلة */
  var qDone = false;
  function needQuestions() {
    if (qDone) return;
    qDone = true;
    load('data/t1-questions.js?v=4').then(function (ok) {
      /* لو الطالب فاتح درس أو امتحان قبل ما الملف يوصل، بنخلي الصفحة تعيد الرسم */
      if (!ok) return;
      try {
        if (/#(t1|t2|prep3|lesson|exam)/.test(location.hash || '')) {
          window.dispatchEvent(new Event('hashchange'));
        }
      } catch (e) {}
    });
  }
  window.ictNeedQuestions = needQuestions;

  function loggedIn() {
    try { if (window.cloudStore && cloudStore.auth && cloudStore.auth.currentUser) return true; } catch (e) {}
    try { if (typeof appState !== 'undefined' && appState && appState.currentUser) return true; } catch (e) {}
    return false;
  }

  /* متابعة الحالة: أول ما يبان معلم أو طالب مسجل، نحمّل اللي يخصه */
  var tries = 0;
  var t = setInterval(function () {
    tries++;
    if (isTeacherOn()) { needTeacher(); needQuestions(); }
    else if (loggedIn()) { needQuestions(); }
    if ((teacherDone && qDone) || tries > 600) clearInterval(t);
  }, 400);

  /* لو الصفحة اتفتحت على مسار لوحة المعلم (#teacher) نبدأ فورًا */
  try {
    if (/#teacher/.test(location.hash || '')) { needTeacher(); }
    if (/#(t1|t2|prep3|lesson|exam)/.test(location.hash || '')) { needQuestions(); }
  } catch (e) {}
})();
