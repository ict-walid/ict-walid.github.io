/* =====================================================================
   راوتر الترمين: بيخلّي اللينك في المتصفح يعبّر عن اللي على الشاشة
   ---------------------------------------------------------------------
   • الشكل اللي بيكتبه: #t1/home أو #t1/lessons/2-1 أو #t2/map أو #t2/explain/5-2
   • أي لينك تاني (#prep3 و #teacher و #dashboard) الملف ده مابيلمسوش خالص.
   • الريفريش والرجوع بـ back/forward بيرجّعوا نفس الدرس ونفس التاب.
   • مكان السكرول بيتحفظ لكل لينك ويرجع زي ما كان.
   لو غيّرت شكل اللينكات دي، الطلاب اللي معاهم لينكات قديمة هيقعوا على الرئيسية. */
(function () {
  'use strict';
  if (window.__r2bLoaded) return;
  window.__r2bLoaded = true;

  var RESERVED = /^#(prep3|p3|teacher|dashboard)(\/|$)/i;
  var T1_TABS = { home: 1, lessons: 1, glossary: 1, lab: 1, flashcards: 1, practice: 1 };
  var T2_VIEWS = { map: 1, explain: 1, gloss: 1, lab: 1, flash: 1, quiz: 1 };

  var applying = false;
  var lastRoute = null;
  var timer = null;
  var scrollMap = {};
  /* أول ما المستخدم بنفسه يغيّر تاب أو مسار (أو يرجع بـ back/forward) بنبدأ نكتب الـ hash.
     قبل كده مفيش أي كتابة: الزائر الجاي من جوجل بيفضل على العنوان النضيف. */
  var userNav = false;
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) {
    window.addEventListener(ev, function () { userNav = true; }, { once: true, passive: true });
  });

  function loggedIn() {
    try { return !!(appState.currentUser || appState.isTeacherMode); } catch (e) { return false; }
  }
  function reserved() {
    return RESERVED.test(String(location.hash || ''));
  }
  function keyOf(r) {
    if (!r) return null;
    if (r.term === 1) return 't1/' + r.tab + (r.lesson ? '/' + r.lesson : '');
    return 't2/' + r.view + (r.lesson ? '/' + r.lesson : '');
  }

  /*
     بتفك اللينك الحالي لمسار مفهوم: ترم + تاب + درس.
     أي لينك مش من شكل #t1/... أو #t2/... بترجّع null (يعني سيبوه زي ما هو).
   */
  function parseHash() {
    var h = String(location.hash || '').replace(/^#/, '');
    if (!h || RESERVED.test('#' + h)) return null;
    var p = h.split('/');
    if (p[0] === 't1') {
      if (p[1] === 'lessons' && p[2]) {
        return { term: 1, tab: 'lessons', lesson: decodeURIComponent(p[2]) };
      }
      if (p[1] === 'exam' && p[2]) return { term: 1, tab: 'lessons', lesson: 't1-exam-' + decodeURIComponent(p[2]), exam: decodeURIComponent(p[2]) };
      if (T1_TABS[p[1]]) return { term: 1, tab: p[1] };
      return { term: 1, tab: 'home' };
    }
    if (p[0] === 't2') {
      if (T2_VIEWS[p[1]]) return { term: 2, view: p[1], lesson: p[2] ? decodeURIComponent(p[2]) : null };
      return { term: 2, view: 'map' };
    }
    return null;
  }

  function teacherMode() {
    try { return !!appState.isTeacherMode; } catch (e) { return false; }
  }
  function onRouteHash() {
    return /^#t[12](\/|$)/.test(String(location.hash || ''));
  }
  /*
     الطالب فتح امتحان شامل (زي «شامل 1»)؟ ساعتها مسار اللينك ممنوع يرجّعه
     لتاب التدريبات ويقفل الامتحان اللي هو فاتحه — دي كانت أكبر مشكلة عند الطلاب.
   */
  function examOpen() {
    try {
      if (!/^t1-exam-/.test(String(appState.selectedLessonId || ''))) return false;
      var k = String(appState.selectedLessonId).slice(8);
      var ex = window.__t1ex && window.__t1ex[k];
      return !!(ex && ex.list && ex.list.length);
    } catch (e) { return false; }
  }

  /*
     بتقول المكان اللي الصفحة واقفة فيه دلوقتي (عشان يتكتب في اللينك).
     مابتشتغلش قبل تسجيل الدخول، ولوحة المعلم ليها لينكها لوحدها.
   */
  function currentRoute() {
    if (!loggedIn()) return null;
    /* لوحة المعلم ليها لينكها لوحدها (#teacher) — ممنوع نكتب فوقه لينك تاب */
    if (teacherMode() && !onRouteHash()) return null;
    try {
      if (appState.activeTab === 'term2') {
        var v = (typeof T2 !== 'undefined' && T2 && T2.view) || 'map';
        var l = (typeof T2 !== 'undefined' && T2 && T2.lesson) || null;
        return 't2/' + v + (l ? '/' + l : '');
      }
      var tab = appState.activeTab || 'home';
      var lid = String(appState.selectedLessonId || '');
      /* امتحان مفتوح: اللينك يفضل على مسار الامتحان — الريفريش وسط الامتحان
         كان بيرجّع الطالب لتبويب الدروس ويضيّع مكانه. */
      if (/^t1-exam-/.test(lid)) return 't1/exam/' + lid.slice(8);
      if (tab === 'lessons' && /^\d+-\d+$/.test(lid)) return 't1/lessons/' + lid;
      return 't1/' + tab;
    } catch (e) { return null; }
  }

  function chapterOf(lid) {
    try {
      for (var i = 0; i < CURRICULUM_DATA.length; i++) {
        var c = CURRICULUM_DATA[i];
        for (var j = 0; j < c.lessons.length; j++) if (c.lessons[j].id === lid) return c.id;
      }
    } catch (e) {}
    return null;
  }

  function writeHash(route, replace) {
    if (!userNav) return;
    var h = '#' + route;
    if (String(location.hash || '') === h) return;
    var st = {};
    try { st = Object.assign({}, history.state || {}); } catch (e) { st = {}; }
    st.r2b = route;
    try {
      if (replace) history.replaceState(st, '', h);
      else history.pushState(st, '', h);
    } catch (e) {}
  }

  /* ---------- شريط تحميل رفيع فوق الصفحة وقت ما اللينك بيتفتح ---------- */
  var bar = null;
  function loader(on) {
    if (!document.body) return;
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'r2b-loader';
      bar.setAttribute('aria-hidden', 'true');
      bar.style.cssText = 'position:fixed;top:0;inset-inline:0;height:3px;z-index:2147483000;pointer-events:none;' +
        'background:linear-gradient(90deg,#0d9488,#0e7490);transform-origin:left;transition:transform .18s ease,opacity .3s ease;' +
        'transform:scaleX(0);opacity:0';
      document.body.appendChild(bar);
    }
    if (on) {
      bar.style.transition = 'transform .18s ease,opacity .1s ease';
      bar.style.opacity = '1';
      bar.style.transform = 'scaleX(0.7)';
    } else {
      bar.style.transform = 'scaleX(1)';
      bar.style.opacity = '0';
      setTimeout(function () { if (bar) bar.style.transform = 'scaleX(0)'; }, 320);
    }
  }

  /*
     بتنفّذ المسار: بتفتح الترم والتاب والدرس، وبتشيل لوحة المعلم لو مفتوحة،
     وبترجّع مكان السكرول لو الطالب راجع بـ back.
   */
  function applyRoute(r, restoreScroll) {
    if (!r) return;
    var key = keyOf(r);
    applying = true;
    loader(true);
    try {
      if (r.term === 1) {
        /* لينك t1 معناه الترم الأول: بنفضّي حالة الترم التاني الأول، وإلا switchTab
           هيرجّع التاب للترم التاني بالغلط */
        try { if (appState.activeTab === 'term2') appState.activeTab = 'home'; } catch (e) {}
        if (r.tab === 'lessons' && r.lesson) {
          if (/^t1-exam-/.test(r.lesson)) {
            /* مسار امتحان: بنفتح الامتحان نفسه بدل ما نفتح درس */
            var k = r.lesson.slice(8);
            try {
              if (k === 'term' && typeof showT1TermExam === 'function') showT1TermExam();
              else if (typeof showT1Exam === 'function') showT1Exam(parseInt(k, 10));
            } catch (eE) { }
          } else {
            var ch = chapterOf(r.lesson);
            if (ch !== null && typeof openLesson === 'function') openLesson(ch, r.lesson);
            else if (typeof switchTab === 'function') switchTab('lessons');
          }
        } else if (typeof switchTab === 'function') {
          switchTab(r.tab);
        }
      } else {
        if (typeof switchTab === 'function') switchTab('term2');
        if (typeof t2Go === 'function') t2Go(r.view, r.lesson || undefined);
      }
    } catch (e) {}
    applying = false;
    /* القسم اللي اللينك بيطلبه بيكسب: لوحة المعلم بتتقفل عشان ماتغطّاهوش */
    var dash = document.getElementById('section-teacher-dashboard');
    if (dash) dash.classList.add('hidden');
    lastRoute = key;
    writeHash(key, true);
    loader(false);
    if (restoreScroll) {
      setTimeout(function () {
        var y = scrollMap[key];
        if (typeof y === 'number') window.scrollTo(0, y);
      }, 140);
    }
  }

  /* ---------- تسجيل المسار اللي الصفحة راحت له بعد أي تنقّل ---------- */
  /*
     بتستنى 60 مللي ثانية بعد أي تنقّل وبعدها بتكتب اللينك الجديد في المتصفح.
     مابتكتبش فوق لينك محفوظ زي #prep3 أو #teacher.
   */
  function schedule() {
    if (applying) return;
    /* مسار محفوظ (زي #prep3 أو #teacher) ما يتكتبش فوقه مسار تاب */
    if (reserved()) return;
    clearTimeout(timer);
    timer = setTimeout(function () {
      var rt = currentRoute();
      if (!rt || rt === lastRoute) return;
      if (lastRoute) scrollMap[lastRoute] = window.scrollY || window.pageYOffset || 0;
      writeHash(rt, false);
      lastRoute = rt;
    }, 60);
  }

  /*
     بتلفّ دوال التنقّل (switchTab, openLesson, t2Go ...) عشان أي تنقّل يسجّل نفسه في اللينك.
     لو ضفت شاشة جديدة بتتنقّل من غير اللينكات دي، ضيف اسمها في الليستة تحت.
   */
  function wrap(name) {
    var f = window[name];
    if (typeof f !== 'function') return;
    window[name] = function () {
      var out = f.apply(this, arguments);
      schedule();
      return out;
    };
  }
  ['switchTab', 'openLesson', 't2Go', 't2OpenLesson', 'renderLessonExplorer',
    'switchPracticeSubTab', 'showT1Exam', 'showT1TermExam'].forEach(wrap);

  /* ---------- زراير الرجوع والتقدّم في المتصفح ---------- */
  function onPop() {
    userNav = true;
    var r = parseHash();
    if (!r) return;
    if (!loggedIn()) { pendingRoute = r; return; }
    applyRoute(r, true);
  }
  window.addEventListener('popstate', onPop);
  window.addEventListener('hashchange', function () {
    if (reserved()) return;
    var r = parseHash();
    if (r) onPop();
  });

  /* ---------- أول فتح للصفحة، والرجوع من الكاش (bfcache) ---------- */
  var pendingRoute = null;
  function boot() {
    var r = pendingRoute || parseHash();
    if (!r) return;
    var tries = 0;
    var iv = setInterval(function () {
      tries++;
      if (loggedIn()) {
        clearInterval(iv);
        pendingRoute = null;
        applyRoute(r, true);
        /* nav-resume ممكن يرجّع مكانه القديم بعد الدخول — اللينك هو اللي بيكسب */
        setTimeout(function () { if (!applying && !examOpen()) applyRoute(r, false); }, 900);
        holdRoute(r);
      } else if (tries > 120) {
        clearInterval(iv);
      }
    }, 500);
  }

  /* ---------- اللينك بيكسب حتى لو استعادة الجلسة اتأخرت ----------
     استعادة الجلسة بعد التحديث بترجّع التاب للرئيسية (خريطة المنهج)، ولو وصلت بعد ما
     مسار اللينك اتفتح بتلغي الدرس واللينك بيفضل بيقول الدرس. بنعيد تطبيق مسار اللينك
     لحد ما الصفحة تستقر أو الطالب نفسه يلمس الصفحة أو يغيّر اللينك. */
  /*
     شبكة أمان: استعادة الجلسة بعد التحديث ممكن ترجّع التاب للرئيسية وتلغي الدرس.
     الملف ده بيعيد فتح مسار اللينك لحد ما الصفحة تستقر أو الطالب نفسه يلمس الصفحة
     (بحد أقصى 8 محاولات أو 20 ثانية).
   */
  function holdRoute(r) {
    var key = keyOf(r);
    var head = key.split('/').slice(0, 2).join('/');
    var started = Date.now();
    var reapplied = 0;
    var done = false;
    function stop() { done = true; }
    ['pointerdown', 'mousedown', 'click', 'keydown', 'wheel', 'touchstart'].forEach(function (ev) {
      window.addEventListener(ev, stop, { once: true, passive: true });
    });
    window.addEventListener('popstate', stop);
    window.addEventListener('hashchange', function () {
      if (!/^#t[12](\/|$)/.test(String(location.hash || ''))) stop();
    });
    var iv = setInterval(function () {
      if (done || reapplied > 8 || Date.now() - started > 20000) { clearInterval(iv); return; }
      /* الطالب فتح امتحان شامل: مفيش إعادة تطبيق للمسار */
      if (examOpen()) { clearInterval(iv); return; }
      var cur = currentRoute();
      if (!cur) return;
      if (cur.split('/').slice(0, 2).join('/') === head) return;
      reapplied++;
      applyRoute(r, false);
    }, 300);
  }

  window.addEventListener('pageshow', function (ev) {
    if (ev && ev.persisted) {
      var r = parseHash();
      if (r && loggedIn()) applyRoute(r, true);
    }
  });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && !loggedIn()) {
      var r = parseHash();
      if (r) pendingRoute = r;
    }
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
