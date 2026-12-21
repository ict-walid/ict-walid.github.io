/* حماية من النسخ + علامة مائية باسم الطالب.
   - منع تحديد نص الأسئلة والاختيارات ونسخها (خانة الإجابة نفسها شغالة عادي).
   - علامة مائية خفيفة باسم الطالب وحسابه فوق الصفحة، بتتكرر، ومش بتمنع أي لمس.
   ملاحظة صريحة: ده بيصعّب النسخ من الصفحة، لكن مش بيمنع تصوير الشاشة. */
(function () {
  'use strict';
  if (window.__egLoaded) return;
  window.__egLoaded = true;

  /* المفتاح ده هو اللي بيسمح بالنسخ في الشامل. لو رجعت لمنع النسخ خليه false. */
  /*
     مفتاح منع النسخ في الامتحانات الشاملة (شامل 1-4 وشامل الترم).
     حاليًا مفتوح (true) يعني النسخ مسموح. لو عايز ترجّع المنع خليها false.
   */
  window.__ICT_COMPREHENSIVE_COPY_ALLOWED = true;
  /*
     بتقول هل الشاشة الحالية امتحان شامل؟ (اللينك بيكتب t1-exam-1 … t1-exam-4 أو t1-exam-term).
   */
  function isComprehensiveExam() {
    if (!window.__ICT_COMPREHENSIVE_COPY_ALLOWED) return false;
    try { return /^t1-exam-(?:[1-4]|term)$/.test(String(appState && appState.selectedLessonId || '')); } catch (e) { return false; }
  }
  window.__ICT_IS_COMPREHENSIVE_EXAM = isComprehensiveExam;

  function user() {
    try {
      var u = appState && appState.currentUser;
      if (!u) return null;
      return u;
    } catch (e) { return null; }
  }
  function isTeacher() { try { return !!(appState && appState.isTeacherMode); } catch (e) { return false; } }
  var TEACHER_EMAIL = 'teacher@ict-walid.app';
  /* المعلم = الجلسة الحقيقية بحساب المعلم، مش علم محلي على الجهاز */
  /*
     المعلم الحقيقي = الجلسة المسجلة بحساب teacher@ict-walid.app،
     مش أي علم محلي على الجهاز (عشان طالب مايفتحش الحماية من الكونسول).
   */
  function teacherAuth() {
    try {
      var c = window.cloudStore;
      var u = (c && c.auth) ? c.auth.currentUser : null;
      var em = (u && u.email) ? String(u.email).trim().toLowerCase() : '';
      return em === TEACHER_EMAIL;
    } catch (e) { return false; }
  }
  /* قسم تالتة إعدادي له حمايته الخاصة: طبقة المنصة (منع النسخ + العلامة المائية) متشتغلش جواه */
  /*
     قسم تالتة إعدادي له حمايته الخاصة جوه prep3.js، فالملف ده بيسيب القسم ده لحاله
     عشان مايتعارضوش (منع النسخ والعلامة المائية بيتعملوا هناك).
   */
  function inPrep3() {
    try { return /^#prep3/.test(location.hash || ''); } catch (e) { return false; }
  }
  /*
     نص العلامة المائية: اسم الطالب • حسابه. لو مفيش اسم، مفيش علامة مائية.
   */
  function label() {
    var u = user();
    if (!u) return '';
    var name = String(u.fullName || u.username || '').trim();
    var acc = String(u.username || u.email || u.regCode || '').trim();
    if (!name && !acc) return '';
    return acc && acc !== name ? (name + ' • ' + acc) : name;
  }

  /* ---------- ١) منع التحديد والنسخ خارج خانة الإجابة ---------- */
  /*
     ستايل منع التحديد + ستايل العلامة المائية. خانات الإجابة مستثناة (بتقدر تحدد وتكتب فيها).
     وفي كلاس eg-teacher بيفتح التحديد للمعلم.
   */
  function injectCss() {
    if (document.getElementById('eg-style')) return;
    var st = document.createElement('style');
    st.id = 'eg-style';
    st.textContent =
      'html,body{-webkit-user-select:none;-moz-user-select:none;-ms-user-select:none;user-select:none;-webkit-touch-callout:none}' +
      'html.eg-copy-open,html.eg-copy-open body{-webkit-user-select:text!important;-moz-user-select:text!important;-ms-user-select:text!important;user-select:text!important;-webkit-touch-callout:default!important}' +
      'input,textarea,select,[contenteditable="true"],.eg-selectable{-webkit-user-select:text!important;user-select:text!important;-webkit-touch-callout:default!important}' +
      '#eg-wm{position:fixed;inset:0;z-index:2147483000;pointer-events:none;opacity:.085;background-repeat:repeat;background-position:0 0;' +
      'transform:translateZ(0)}' +
      'html.dark #eg-wm{opacity:.11}' +
      'html.eg-teacher,html.eg-teacher body{-webkit-user-select:text!important;-moz-user-select:text!important;-ms-user-select:text!important;user-select:text!important;-webkit-touch-callout:default!important}';
    document.head.appendChild(st);
  }

  function inAnswerBox(el) {
    while (el && el !== document.body) {
      var t = el.tagName;
      if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT') return true;
      if (el.isContentEditable) return true;
      if (el.classList && (el.classList.contains('eg-selectable') || el.classList.contains('cm-content'))) return true;
      el = el.parentElement;
    }
    return false;
  }

  /*
     بيمنع النسخ والقص والقائمة اليمين وبداية التحديد خارج خانات الإجابة.
     الامتحانات الشاملة والمعلم وقسم تالتة إعدادي مستثنيين.
   */
  function guardCopy() {
    ['copy', 'cut', 'contextmenu'].forEach(function (ev) {
      document.addEventListener(ev, function (e) {
        if (inPrep3()) return;
        if (isComprehensiveExam()) return;
        if (teacherAuth()) return;
        if (inAnswerBox(e.target)) return;
        var sel = '';
        try { sel = String(window.getSelection ? window.getSelection() : ''); } catch (x) {}
        if (ev === 'contextmenu' && !sel) { e.preventDefault(); return; }
        e.preventDefault();
      }, true);
    });
    document.addEventListener('selectstart', function (e) {
      if (inPrep3()) return;
      if (isComprehensiveExam()) return;
      if (teacherAuth()) return;
      if (inAnswerBox(e.target)) return;
      e.preventDefault();
    }, true);
  }

  /* ---------- ٢) العلامة المائية ---------- */
  function svgWm(text) {
    var t = String(text || '').replace(/[<>&"]/g, '');
    if (!t) return '';
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180">' +
      '<text x="10" y="60" font-family="Tahoma,Arial,sans-serif" font-size="15" fill="#1e293b" transform="rotate(-18 10 60)">' + t + '</text>' +
      '<text x="10" y="140" font-family="Tahoma,Arial,sans-serif" font-size="15" fill="#1e293b" transform="rotate(-18 10 140)">' + t + '</text>' +
      '</svg>';
    return 'url("data:image/svg+xml;utf8,' + encodeURIComponent(svg) + '")';
  }

  var wmEl = null, wmText = '';
  /*
     بيرسم العلامة المائية المتكررة على الصفحة باسم الطالب، وبيرجّعها لو الاسم اتغيّر.
     لو اللي فاتح معلم، العلامة بتتشال خالص.
   */
  function paintWm() {
    if (isTeacher() || teacherAuth()) { if (wmEl) wmEl.remove(); wmEl = null; return; }
    var t = label();
    if (!t) return;
    if (!wmEl) {
      wmEl = document.createElement('div');
      wmEl.id = 'eg-wm';
      wmEl.setAttribute('aria-hidden', 'true');
      document.body.appendChild(wmEl);
    }
    if (t !== wmText) {
      wmText = t;
      wmEl.style.backgroundImage = svgWm(t);
    }
  }

  /*
     بتظبّط الحالة كلها: هل نمنع النسخ، هل نظهر العلامة، وهل المستخدم معلم.
     بتتنادى مع كل تغيير دخول/خروج ومع كل تنقّل.
   */
  function applyMode() {
    if (inPrep3()) {
      var st = document.getElementById('eg-style');
      if (st) st.remove();
      try { document.documentElement.classList.remove('eg-copy-open'); } catch (e) {}
      if (wmEl) { wmEl.remove(); wmEl = null; }
      try { document.documentElement.classList.remove('eg-teacher'); } catch (e) {}
      return;
    }
    injectCss();
    try { document.documentElement.classList.toggle('eg-copy-open', isComprehensiveExam()); } catch (e) {}
    var t = teacherAuth();
    try { document.documentElement.classList.toggle('eg-teacher', t); } catch (e) {}
    paintWm();
  }

  var authHooked = false;
  function hookAuth() {
    if (authHooked) return true;
    var c = window.cloudStore;
    if (!c || !c.auth || !c.auth.onAuthStateChanged) return false;
    try {
      c.auth.onAuthStateChanged(function () { try { applyMode(); } catch (e) {} });
      authHooked = true;
    } catch (e) { return false; }
    return true;
  }

  function boot() {
    injectCss();
    guardCopy();
    applyMode();
    hookAuth();
    var tries = 0;
    var t0 = setInterval(function () {
      tries++;
      if (hookAuth() || tries > 40) clearInterval(t0);
    }, 500);
    setInterval(function () { try { applyMode(); } catch (e) {} }, 3000);
    document.addEventListener('visibilitychange', function () { try { applyMode(); } catch (e) {} });
    window.addEventListener('hashchange', function () { try { applyMode(); } catch (e) {} });
    window.addEventListener('popstate', function () { try { applyMode(); } catch (e) {} });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
