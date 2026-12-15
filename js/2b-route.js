/* Hash routing for the 2bac app (term 1 / term 2, tab + lesson).
   - The rendered view is a pure function of location.hash on load and on back/forward.
   - Routes used here: #t1/<tab>, #t1/lessons/<lessonId>, #t2/<view>[/<lessonId>]
   - Every other hash (#prep3, #p3/..., #teacher, #dashboard, #prep3-admin) is left alone.
   - Scroll position is remembered per route and restored on back/forward. */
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

  function parseHash() {
    var h = String(location.hash || '').replace(/^#/, '');
    if (!h || RESERVED.test('#' + h)) return null;
    var p = h.split('/');
    if (p[0] === 't1') {
      if (p[1] === 'lessons' && p[2]) {
        return { term: 1, tab: 'lessons', lesson: decodeURIComponent(p[2]) };
      }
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

  function currentRoute() {
    if (!loggedIn()) return null;
    /* the teacher dashboard keeps its own URL; never write a tab route over it */
    if (teacherMode() && !onRouteHash()) return null;
    try {
      if (appState.activeTab === 'term2') {
        var v = (typeof T2 !== 'undefined' && T2 && T2.view) || 'map';
        var l = (typeof T2 !== 'undefined' && T2 && T2.lesson) || null;
        return 't2/' + v + (l ? '/' + l : '');
      }
      var tab = appState.activeTab || 'home';
      var lid = String(appState.selectedLessonId || '');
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

  /* ---------- thin top loader while a route is being applied ---------- */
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

  function applyRoute(r, restoreScroll) {
    if (!r) return;
    var key = keyOf(r);
    applying = true;
    loader(true);
    try {
      if (r.term === 1) {
        /* a t1 link means term 1: clear term-2 state first, or switchTab() maps the tab back into term 2 */
        try { if (appState.activeTab === 'term2') appState.activeTab = 'home'; } catch (e) {}
        if (r.tab === 'lessons' && r.lesson) {
          var ch = chapterOf(r.lesson);
          if (ch !== null && typeof openLesson === 'function') openLesson(ch, r.lesson);
          else if (typeof switchTab === 'function') switchTab('lessons');
        } else if (typeof switchTab === 'function') {
          switchTab(r.tab);
        }
      } else {
        if (typeof switchTab === 'function') switchTab('term2');
        if (typeof t2Go === 'function') t2Go(r.view, r.lesson || undefined);
      }
    } catch (e) {}
    applying = false;
    /* the routed section wins over the teacher dashboard */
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

  /* ---------- record the route the app just moved to ---------- */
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

  /* ---------- back / forward ---------- */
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

  /* ---------- first load / bfcache ---------- */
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
        /* nav-resume may restore its own snapshot right after login; the URL wins */
        setTimeout(function () { if (!applying) applyRoute(r, false); }, 900);
        holdRoute(r);
      } else if (tries > 120) {
        clearInterval(iv);
      }
    }, 500);
  }

  /* ---------- the URL keeps winning over a late session restore ----------
     استعادة الجلسة بعد التحديث بترجّع التاب للرئيسية (خريطة المنهج)، ولو وصلت بعد ما
     مسار اللينك اتفتح بتلغي الدرس واللينك بيفضل بيقول الدرس. بنعيد تطبيق مسار اللينك
     لحد ما الصفحة تستقر أو الطالب نفسه يلمس الصفحة أو يغيّر اللينك. */
  function holdRoute(r) {
    var key = keyOf(r);
    var head = key.split('/').slice(0, 2).join('/');
    var started = Date.now();
    var reapplied = 0;
    var done = false;
    function stop() { done = true; }
    ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function (ev) {
      window.addEventListener(ev, stop, { once: true, passive: true });
    });
    window.addEventListener('popstate', stop);
    window.addEventListener('hashchange', function () {
      if (!/^#t[12](\/|$)/.test(String(location.hash || ''))) stop();
    });
    var iv = setInterval(function () {
      if (done || reapplied > 8 || Date.now() - started > 20000) { clearInterval(iv); return; }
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
