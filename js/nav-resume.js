/* يحفظ مكان الطالب (التبويب/الدرس/الاختبار) ويرجّعه بعد تحديث الصفحة */
(function () {
  /*
     KEY = مفتاح الحفظ في sessionStorage، MAX_AGE = أقصى عمر للحفظ: 12 ساعة.
     بعد 12 ساعة الحفظ بيترمي والصفحة بتبدأ من الرئيسية.
   */
  var KEY = 'ict_nav_v1', MAX_AGE = 12 * 3600 * 1000, restoring = false, booted = Date.now();
  function uid() {
    try {
      var u = appState.currentUser;
      if (!u || appState.isTeacherMode) return null;
      if (u.username === 'mr_walid_preview') return 'preview';
      return String(u.uid || u.username || '');
    } catch (e) { return null; }
  }
  /*
     بتحفظ التاب والدرس والوحدة المفتوحة وحالة الترم التاني بعد أي تنقّل.
     الحساب هو المفتاح، فكل طالب بيرجع لمكانه هو مش مكان زميله.
   */
  function save() {
    if (restoring) return;
    var id = uid(); if (!id) return;
    try {
      var s = { id: id, t: Date.now(), tab: appState.activeTab, lesson: appState.selectedLessonId,
        chapter: appState.selectedChapter, open: appState.openChapters, sub: window.__ictSub || null, t2: null };
      if (typeof T2 !== 'undefined' && T2) s.t2 = { view: T2.view, lesson: T2.lesson };
      sessionStorage.setItem(KEY, JSON.stringify(s));
    } catch (e) {}
  }
  /*
     بتلفّ دوال التنقّل عشان أي حركة تتسجّل. لو ضفت زرار تنقّل جديد، ضيف اسم دالته
     في الليستة اللي تحت عشان يتحفظ.
   */
  function wrap(name) {
    var f = window[name]; if (typeof f !== 'function') return;
    window[name] = function () {
      if (name === 'switchPracticeSubTab') window.__ictSub = arguments[0];
      var r = f.apply(this, arguments);
      save();
      return r;
    };
  }
  ['switchTab', 'renderLessonExplorer', 'switchPracticeSubTab', 't2Go', 'showT1Exam', 'showT1TermExam'].forEach(wrap);
  var origLogout = window.logoutUser;
  if (typeof origLogout === 'function') window.logoutUser = function () {
    /*
       تسجيل الخروج بيمسح مكان الطالب، لكن تقدّم حساب المعاينة بيفضل (PKEY)
       عشان Ctrl+F5 في وضع المعاينة مايضيّعش شغل وليد.
     */
    try { sessionStorage.removeItem(KEY); } catch (e) {} /* تقدّم حساب المعاينة (PKEY) بيفضل بعد الخروج عشان Ctrl+F5 مايضيّعوش */
    var rr = origLogout.apply(this, arguments);
    /* بعد الخروج مفيش طالب: رقم «إنجازك» مينفعش يفضل رقم آخر طالب دخل */
    try { clearStudentProgress(); } catch (e2) { }
    return rr;
  };
  /* معاينة المعلم: حفظ التقدم المحلي واستعادته */
  var PKEY = 'ict_prevprog_v1';
  var origSaveState = window.saveState;
  if (typeof origSaveState === 'function') window.saveState = function () {
    var r = origSaveState.apply(this, arguments);
    try {
      var u = appState.currentUser;
      if (u && u.username === 'mr_walid_preview') localStorage.setItem(PKEY, JSON.stringify({
        c: appState.completedLessons, m: appState.masteredCards, p: appState.solvedPractice,
        s: appState.examScore, n: appState.examCorrectCount, a: appState.solvedAssess }));
    } catch (e) {}
    return r;
  };
  /*
     وضع المعلم: تقدّم الطالب اللي فتح المنصة على نفس الجهاز كان بيفضل في appState
     فكان هيدر المعلم بيورّي «إنجازك: 7%» وهو رقم طالب تاني. بنصفّر تقدّم الطالب
     أول ما نبقى في وضع المعلم (المعلم مالوش تقدّم طالب).
   */
  function clearStudentProgress() {
    try {
      appState.completedLessons = [];
      appState.masteredCards = [];
      appState.solvedPractice = [];
      appState.solvedAssess = {};
      appState.examScore = null;
      appState.examCorrectCount = null;
    } catch (e) { }
    try {
      var pill = document.getElementById('header-progress-text');
      if (pill) pill.textContent = '0%';
      ['stat-lessons', 'stat-cards', 'stat-practice'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.textContent = '0 / 0';
      });
    } catch (e2) { }
  }
  window.ictClearStudentProgress = clearStudentProgress;
  var origTeacher = window.applyTeacherSession;
  if (typeof origTeacher === 'function') window.applyTeacherSession = function () {
    var r = origTeacher.apply(this, arguments);
    try { clearStudentProgress(); } catch (e) { }
    if (booted && Date.now() - booted < 30000) {
      var snap = null;
      try { snap = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) {}
      if (snap && snap.id === 'preview' && snap.tab && Date.now() - snap.t < MAX_AGE &&
          typeof window.enterStudentPreviewFromTeacher === 'function') {
        window.enterStudentPreviewFromTeacher();
      }
    }
    return r;
  };
  var origApply = window.applyStudentSession;
  if (typeof origApply === 'function') window.applyStudentSession = function (rec) {
    if (rec && rec.username === 'mr_walid_preview') {
      try {
        var pp = JSON.parse(localStorage.getItem(PKEY) || 'null');
        if (pp) rec = Object.assign({}, rec, { completedLessons: pp.c || [], masteredCards: pp.m || [], solvedPractice: pp.p || [],
          examScore: pp.s == null ? null : pp.s, examCorrectCount: pp.n == null ? null : pp.n,
          solvedAssess: pp.a || rec.solvedAssess || {} });
        arguments[0] = rec;
      } catch (e) {}
    }
    var snap = null;
    if (Date.now() - booted < 30000) { booted = 0; try { snap = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) {} }
    restoring = true;
    var r;
    try { r = origApply.apply(this, arguments); } finally { restoring = false; }
    if (snap) restore(snap); else save();
    return r;
  };
  function restore(s) {
    var id = uid();
    if (!s || !id || s.id !== id || Date.now() - s.t > MAX_AGE || !s.tab) return;
    /* the URL wins: if the address bar already names a route, do not restore the last saved tab over it */
    if (new RegExp('^#t[12](/|$)').test(String(location.hash || ''))) return;
    restoring = true; window.__ictRestoring = true;
    try {
      if (s.tab === 'term2') {
        if (typeof t2Unlocked === 'function' && !t2Unlocked()) return;
        window.switchTab('term2');
        if (s.t2 && s.t2.view && s.t2.view !== 'map' && typeof t2Go === 'function') {
          T2.view = s.t2.view; T2.lesson = s.t2.lesson || null;
          if (typeof renderTerm2 === 'function') renderTerm2();
        }
      } else {
        if (s.tab === 'lessons' || s.lesson) {
          if (s.chapter != null) appState.selectedChapter = s.chapter;
          if (s.lesson) appState.selectedLessonId = s.lesson;
          if (Array.isArray(s.open)) appState.openChapters = s.open.slice();
        }
        window.switchTab(s.tab);
        if (s.tab === 'lessons') {
          var m = /^t1-exam-(\w+)$/.exec(s.lesson || '');
          if (m && typeof showT1Exam === 'function') {
            if (m[1] === 'term') window.showT1TermExam(); else window.showT1Exam(parseInt(m[1], 10));
          } else renderLessonExplorer();
        }
        if (s.tab === 'practice' && s.sub) switchPracticeSubTab(s.sub);
      }
      window.scrollTo(0, 0);
    } catch (e) {}
    window.__ictRestoring = false;
    restoring = false;
    save();
  }
})();

/* تباين ألوان النص الثانوي (وضع فاتح وداكن) */
(function () {
  var css = [
    'html:not(.dark) .text-slate-400{color:#475569 !important}',
    'html:not(.dark) .text-slate-500{color:#334155 !important}',
    'html:not(.dark) .text-slate-600{color:#1e293b !important}',
    'html:not(.dark) .text-slate-700{color:#0f172a !important}',
    'html:not(.dark) .text-slate-800{color:#0f172a !important}',
    'html:not(.dark) .text-blue-700{color:#1e3a8a !important}',
    'html.dark .text-slate-500,html.dark .dark\\:text-slate-400{color:#cbd5e1 !important}',
    'html.dark .dark\\:text-slate-300{color:#e2e8f0 !important}',
    'html.dark .dark\\:text-slate-200{color:#f1f5f9 !important}'
  ].join('\n');
  var st = document.createElement('style'); st.id = 'ict-contrast'; st.textContent = css;
  document.head.appendChild(st);
})();

/* مزامنة إجابات الدروس وحالة الاختبارات وتقدم المعاينة مع حساب الطالب في السحابة (Firestore) */
(function () {
  var AP = 'ict_assess_v1_', EP = 'ict_exam_v1_', GP = 'ict_gq_v1_', MP = 'ict_mst_v1_', PKEY = 'ict_prevprog_v1';
  var TEACHER = 'teacher@ict-walid.app', PREV_ID = 'teacher_preview';
  var rawSet = Storage.prototype.setItem, timer = null, applying = false, failed = 0;
  function cs() { var c = window.cloudStore; return (c && c.ready && c.db && c.auth && c.auth.currentUser) ? c : null; }
  function isPrev(u) { return !!(u && u.username === 'mr_walid_preview'); }
  function keys(u) {
    if (!u) return null;
    if (isPrev(u)) return { doc: PREV_ID, a: 'mr_walid_preview', e: 'preview', prev: true };
    var k = u.uid || u.username; if (!k || !u.uid) return null;
    return { doc: String(u.uid), a: k, e: String(k), prev: false };
  }
  function J(k) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return (v && typeof v === 'object') ? v : null; } catch (e) { return null; } }
  function put(k, v) { applying = true; try { rawSet.call(localStorage, k, JSON.stringify(v)); } catch (e) {} applying = false; }
  function mstKey(e) { return (e.g || '') + '|' + (e.l || '') + '|' + String(e.q || ''); }
  /* «أخطائي» بتتخزن في الحساب: بنضم أخطاء السحابة مع أخطاء الجهاز
     (الأحدث وقتًا بيفوز) عشان مفيش جهاز يمسح شغل التاني */
  function mstMerge(a, b) {
    var out = [], at = {};
    [].concat(a || [], b || []).forEach(function (e) {
      if (!e || !e.q) return;
      var k = mstKey(e), i = at[k];
      if (i === undefined) { at[k] = out.length; out.push(e); }
      else if ((e.t || 0) > (out[i].t || 0)) out[i] = e;
    });
    out.sort(function (x, y) { return (x.t || 0) - (y.t || 0); });
    if (out.length > 500) out = out.slice(out.length - 500);
    return out;
  }
  function collect(k) {
    /* Firestore لا يقبل مصفوفة داخل مصفوفة: نحول عناصر list إلى نص */
    var ex = J(EP + k.e) || {}, exs = {}; var base = (appState && appState.currentUser && appState.currentUser.cx && appState.currentUser.cx.exams) || {};
    Object.keys(ex).forEach(function (u) {
      var e = ex[u];
      if (e && Array.isArray(e.list)) { e = Object.assign({}, e); e.list = e.list.map(function (r) { return Array.isArray(r) ? r.join(':') : r; }); }
      var b = base[u]; if (e && b && e.list && b.list && JSON.stringify(b.list) === JSON.stringify(e.list)) { e.finished = !!(e.finished || b.finished); e.res = Object.assign({}, b.res || {}, e.res || {}); e.ans = Object.assign({}, b.ans || {}, e.ans || {}); e.tm = Object.assign({}, b.tm || {}, e.tm || {}); } exs[u] = e;
    });
    var mst = J(MP + k.a);
    mst = Array.isArray(mst) ? mst : [];
    var cloudMst = (appState && appState.currentUser && appState.currentUser.cx && appState.currentUser.cx.mst) || [];
    return { assess: J(AP + k.a) || {}, exams: exs, gq: J(GP + k.a) || {}, mst: mstMerge(cloudMst, mst), prog: k.prev ? (J(PKEY) || null) : null, t: Date.now() };
  }
  function seed(k, cx) {
    if (!cx || typeof cx !== 'object') return;
    if (cx.gq) put(GP + k.a, Object.assign({}, cx.gq, J(GP + k.a) || {}));
    if (cx.mst && Array.isArray(cx.mst)) { var lm = J(MP + k.a); put(MP + k.a, mstMerge(Array.isArray(lm) ? lm : [], cx.mst)); }
    if (cx.assess) put(AP + k.a, Object.assign({}, cx.assess, J(AP + k.a) || {}));
    if (cx.exams) {
      var le = J(EP + k.e) || {}, m = Object.assign({}, le);
      Object.keys(cx.exams).forEach(function (u) {
        var c = cx.exams[u], l = le[u];
        if (!l || ((c && c.t) || 0) > (l.t || 0)) m[u] = c;
      });
      put(EP + k.e, m);
    }
  }
  function push() {
    timer = null;
    var u = (typeof appState !== 'undefined') ? appState.currentUser : null, k = keys(u), c = cs();
    if (!k || !c) return;
    if (k.prev ? String(c.auth.currentUser.email || '').toLowerCase() !== TEACHER : c.auth.currentUser.uid !== k.doc) return;
    var cx = collect(k);
    /* ممنوع نستبدل cx بالكامل: سجل مراجعة النهائي (cx.examLog) لازم يفضل في الذاكرة
       وإلا الواجهة تنسى إن الطالب سلّم وتفقد مراجعة الإجابات */
    try { appState.currentUser.cx = Object.assign({}, appState.currentUser.cx || {}, cx); } catch (e) {}
    var data = k.prev ? { username: 'mr_walid_preview', uid: PREV_ID, fullName: 'teacher preview', cx: cx, updatedAt: Date.now() } : { cx: cx };
    try {
      var ref = c.doc(c.db, 'artifacts', c.appId, 'public', 'data', 'students', k.doc);
      c.setDoc(ref, data, { merge: true }).then(function () { failed = 0; window.__ictSyncOk = Date.now(); })
        .catch(function (e) { failed++; window.__ictSyncErr = String(e && e.code || e); console.warn('ict sync failed', e && e.code); if (failed < 4) timer = setTimeout(push, 8000 * failed); });
    } catch (e) {}
  }
  function schedule() { if (timer) clearTimeout(timer); timer = setTimeout(push, 1200); }
  Storage.prototype.setItem = function (key) {
    var r = rawSet.apply(this, arguments);
    if (!applying && this === window.localStorage && typeof key === 'string' &&
        (key.indexOf(AP) === 0 || key.indexOf(EP) === 0 || key.indexOf(GP) === 0 || key.indexOf(MP) === 0 || key === PKEY)) schedule();
    return r;
  };
  window.addEventListener('pagehide', function () { if (timer) { clearTimeout(timer); push(); } });
  document.addEventListener('visibilitychange', function () { if (document.hidden && timer) { clearTimeout(timer); push(); } });

  var orig = window.applyStudentSession;
  if (typeof orig === 'function') window.applyStudentSession = function (rec) {
    var k = keys(rec);
    if (k && !k.prev) seed(k, rec.cx);
    var r = orig.apply(this, arguments);
    if (k && !k.prev && !rec.cx) schedule();
    if (k && k.prev) previewCloud(k);
    return r;
  };
  window.__ictPreviewCloud = function () { try { var u = appState.currentUser; if (isPrev(u)) previewCloud(keys(u)); } catch (e) {} };
  function previewCloud(k) {
    var c = cs(); if (!c) return;
    var pr; try { pr = c.getDoc(c.doc(c.db, 'artifacts', c.appId, 'public', 'data', 'students', PREV_ID)); } catch (e) { return; }
    pr.then(function (snap) {
      if (!snap.exists() || !isPrev(appState.currentUser)) return;
      var cx = snap.data().cx; if (!cx) return;
      seed(k, cx);
      var a = Object.assign({}, cx.assess || {}, appState.solvedAssess || {});
      appState.solvedAssess = a; put(AP + k.a, a);
      var p = cx.prog;
      if (p) {
        var un = function (x, y) { return Array.from(new Set([].concat(x || [], y || []))); };
        appState.completedLessons = un(p.c, appState.completedLessons);
        appState.masteredCards = un(p.m, appState.masteredCards);
        appState.solvedPractice = un(p.p, appState.solvedPractice);
        put(PKEY, { c: appState.completedLessons, m: appState.masteredCards, p: appState.solvedPractice, s: appState.examScore, n: appState.examCorrectCount });
        try { updateProgressUI(); } catch (e) {}
      }
      try { if (appState.activeTab === 'lessons' && !window.__ictRestoring) renderLessonExplorer(); } catch (e) {}
      try { if (typeof filterGradedLevel === 'function') filterGradedLevel(appState.gradedLevel || 1); } catch (e) {}
    }).catch(function () {});
  }
})();

/* خريطة المنهج على الموبايل فقط: الفصول مطوية، والضغط على الفصل يفتح دروسه */
(function () {
  var st = document.createElement('style');
  st.textContent = [
    '.ict-chev{display:none}',
    '@media (max-width:767px){',
    '#curriculum-grid>div{padding:1rem 1.1rem !important;gap:.6rem}',
    '#curriculum-grid .ict-acc-head{cursor:pointer;-webkit-tap-highlight-color:transparent}',
    '#curriculum-grid .ict-chev{display:inline-block;transition:transform .2s;font-weight:800;color:#1d4ed8}',
    'html.dark #curriculum-grid .ict-chev{color:#93c5fd}',
    '#curriculum-grid .ict-open .ict-chev{transform:rotate(180deg)}',
    '#curriculum-grid .ict-closed .ict-acc-list,#curriculum-grid .ict-closed .ict-acc-sum{display:none}',
    '#curriculum-grid .ict-closed{gap:0}',
    '}'
  ].join('\n');
  document.head.appendChild(st);
  var open = {};
  function enhance() {
    var grid = document.getElementById('curriculum-grid'); if (!grid) return;
    Array.prototype.forEach.call(grid.children, function (card, i) {
      var head = card.children[0], list = card.children[1]; if (!head || !list) return;
      head.classList.add('ict-acc-head'); list.classList.add('ict-acc-list');
      var sum = head.querySelector('p'); if (sum) sum.classList.add('ict-acc-sum');
      var row = head.querySelector('h4'); 
      if (row && !row.querySelector('.ict-chev')) {
        var c = document.createElement('span'); c.className = 'ict-chev'; c.textContent = ' ⌄'; c.setAttribute('aria-hidden', 'true'); row.appendChild(c);
      }
      head.setAttribute('role', 'button'); head.setAttribute('tabindex', '0');
      function set(o) { open[i] = o; card.classList.toggle('ict-open', o); card.classList.toggle('ict-closed', !o); head.setAttribute('aria-expanded', o ? 'true' : 'false'); }
      set(!!open[i]);
      head.onclick = function () { set(!open[i]); };
      head.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); set(!open[i]); } };
    });
  }
  var orig = window.renderCurriculumGrid;
  if (typeof orig === 'function') window.renderCurriculumGrid = function () { var r = orig.apply(this, arguments); enhance(); return r; };
  enhance();
})();


/* حفظ إجابات الأسئلة المتدرجة واستعادتها بعد التحديث (محليًا وفي حساب الطالب) */
(function () {
  var GP = 'ict_gq_v1_', restoring = false;
  function key() {
    try {
      var u = appState.currentUser; if (!u) return null;
      if (u.username === 'mr_walid_preview') return GP + 'mr_walid_preview';
      return GP + String(u.uid || u.username || '');
    } catch (e) { return null; }
  }
  function load() { var k = key(); if (!k) return {}; try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { return {}; } }
  var oa = window.answerGradedQuestion;
  if (typeof oa === 'function') window.answerGradedQuestion = function (id, idx) {
    var r = oa.apply(this, arguments);
    if (!restoring) { var k = key(); if (k) { var m = load(); if (m[id] === undefined) { m[id] = idx; try { localStorage.setItem(k, JSON.stringify(m)); } catch (e) {} } } }
    return r;
  };
  var of = window.filterGradedLevel;
  if (typeof of === 'function') window.filterGradedLevel = function () {
    var r = of.apply(this, arguments);
    var m = load(); restoring = true;
    try { Object.keys(m).forEach(function (id) { if (document.getElementById('gq-fb-' + id)) { try { oa(id, m[id]); } catch (e) {} } }); } finally { restoring = false; }
    return r;
  };
})();

/* لا تُظهر شاشة تسجيل الدخول أثناء استعادة جلسة محفوظة بعد التحديث */
(function () {
  var H = 'ict_sess_hint';
  var hint = false; try { hint = sessionStorage.getItem(H) === '1'; } catch (e) {}
  var root = document.documentElement, t0 = Date.now();
  function done() { root.classList.remove('ict-boot'); }
  if (hint) {
    var st = document.createElement('style');
    st.textContent = 'html.ict-boot #auth-portal-section{display:none !important}html.ict-boot body:after{content:"\u062c\u0627\u0631\u064d \u0627\u0644\u062a\u062d\u0645\u064a\u0644...";display:block;text-align:center;padding:4rem 1rem;font-weight:800;color:#64748b}';
    document.head.appendChild(st);
    root.classList.add('ict-boot');
    var iv = setInterval(function () {
      var ready = false;
      try {
        if (appState.currentUser) ready = true;
        else if (appState.isTeacherMode) {
          var sn = null; try { sn = JSON.parse(sessionStorage.getItem('ict_nav_v1') || 'null'); } catch (e) {}
          ready = !(sn && sn.id === 'preview' && Date.now() - sn.t < 12 * 3600 * 1000) || Date.now() - t0 > 4000;
        } else {
          var c = window.cloudStore;
          if (c && c.ready && c.auth && c.auth.currentUser === null && c._ictAuthReady) ready = true;
          if (c && c.mode === 'local' && Date.now() - t0 > 500) ready = true;
        }
      } catch (e) {}
      if (ready || Date.now() - t0 > 15000) { clearInterval(iv); done(); }
    }, 60);
    var wait = setInterval(function () {
      var c = window.cloudStore;
      if (c && c.ready && c.auth) { clearInterval(wait); try { c.auth.authStateReady().then(function () { c._ictAuthReady = true; }); } catch (e) { c._ictAuthReady = true; } }
    }, 50);
  }
  function mark(name) {
    var f = window[name]; if (typeof f !== 'function') return;
    window[name] = function (rec) { var r = f.apply(this, arguments); try { sessionStorage.setItem(H, '1');
      if (name === 'applyStudentSession' && rec) { if (rec.username === 'mr_walid_preview') { sessionStorage.setItem('ict_sess_kind', 'preview'); } else if (rec.uid) { sessionStorage.setItem('ict_sess_kind', 'student:' + rec.uid); } }
      else if (name === 'applyTeacherSession' && !appState.currentUser) sessionStorage.setItem('ict_sess_kind', 'teacher'); } catch (e) {} return r; };
  }
  mark('applyStudentSession'); mark('applyTeacherSession');
  var lo = window.logoutUser;
  if (typeof lo === 'function') window.logoutUser = function () { try { sessionStorage.removeItem(H); } catch (e) {} return lo.apply(this, arguments); };
})();


/* استعادة فورية للجلسة من الجهاز بدون انتظار Firebase، ثم التحقق منها في الخلفية */
(function () {
  var kind = null; try { kind = sessionStorage.getItem('ict_sess_kind'); } catch (e) {}
  if (!kind || kind === 'teacher' || sessionStorage.getItem('ict_sess_hint') !== '1') return;
  var optimistic = false;
  document.addEventListener('DOMContentLoaded', function () {
    try {
      if (appState.currentUser || appState.isTeacherMode) return;
      if (kind === 'preview') { enterStudentPreviewFromTeacher(); optimistic = true; }
      else if (kind.indexOf('student:') === 0) {
        var rec = studentsRegistry[kind.slice(8)];
        if (rec && rec.uid) { applyStudentSession(rec); optimistic = true; }
      }
    } catch (e) { optimistic = false; }
    if (!optimistic) return;
    var t0 = Date.now();
    var iv = setInterval(function () {
      var c = window.cloudStore;
      if (!(c && c.ready && c.auth && c._ictAuthReady) && Date.now() - t0 < 20000) return;
      clearInterval(iv);
      try {
        var cu = c && c.auth && c.auth.currentUser;
        if (!cu) { if (c && c.ready && c._ictAuthReady) { logoutUser(); } return; }
        if (kind === 'preview') { if (String(cu.email || '').toLowerCase() === 'teacher@ict-walid.app') window.__ictPreviewCloud(); else logoutUser(); }
        else if (cu.uid !== kind.slice(8)) logoutUser();
        else startTermListener();
      } catch (e) {}
    }, 100);
  });
})();


/* زر الرجوع من معاينة المعلم إلى لوحة المعلم (أكواد الطلاب والمتابعة) بدون تسجيل خروج */
(function () {
  var st = document.createElement('style');
  st.textContent = '#ict-back-teacher{position:fixed;left:.75rem;bottom:5rem;z-index:60;display:none;align-items:center;gap:.4rem;background:#1d4ed8;color:#fff;font-weight:800;font-size:.8rem;padding:.65rem .95rem;border-radius:999px;box-shadow:0 6px 18px rgba(0,0,0,.3);border:0;cursor:pointer}#ict-back-teacher.on{display:inline-flex}@media (min-width:768px){#ict-back-teacher{bottom:1.25rem;font-size:.9rem}}';
  document.head.appendChild(st);
  var btn = document.createElement('button');
  btn.id = 'ict-back-teacher'; btn.type = 'button'; btn.textContent = '\u2190 \u0627\u0644\u0639\u0648\u062f\u0629 \u0644\u0644\u0648\u062d\u0629 \u0627\u0644\u0645\u0639\u0644\u0645';
  btn.onclick = function () {
    try { sessionStorage.removeItem('ict_nav_v1'); sessionStorage.setItem('ict_sess_kind', 'teacher'); } catch (e) {}
    appState.currentUser = null;
    applyTeacherSession();
    try { window.scrollTo(0, 0); } catch (e) {}
    refresh();
  };
  function refresh() {
    var on = false;
    try { on = !!(appState.currentUser && appState.currentUser.username === 'mr_walid_preview'); } catch (e) {}
    var home = false; try { home = appState.activeTab === 'home'; } catch (e) {}
    btn.classList.remove('on');
    if (!on) { if (hb && hb.parentNode) hb.parentNode.removeChild(hb); hb = null; return; }
    heroBtn();
    if (hb) hb.style.display = home ? '' : 'none';
  }
  var hb = null;
  function heroBtn() {
    if (hb && hb.parentNode) return;
    var first = document.querySelector('button[onclick="switchTab(\'lessons\')"].bg-amber-500');
    if (!first || !first.parentNode) return;
    hb = document.createElement('button'); hb.type = 'button'; hb.id = 'ict-hero-back';
    hb.className = 'px-5 py-3 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs sm:text-sm shadow-md transition';
    hb.textContent = '\u0627\u0644\u0639\u0648\u062f\u0629 \u0644\u0635\u0641\u062d\u0629 \u0627\u0644\u0645\u0639\u0644\u0645 \ud83c\udfe0';
    hb.style.display = 'none'; hb.onclick = btn.onclick;
    first.parentNode.appendChild(hb);
  }
  function add() { if (!btn.parentNode) document.body.appendChild(btn); refresh(); }
  if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
  ['applyStudentSession', 'applyTeacherSession', 'logoutUser'].forEach(function (n) {
    var f = window[n]; if (typeof f !== 'function') return;
    window[n] = function () { var r = f.apply(this, arguments); refresh(); return r; };
  });
  setInterval(refresh, 700);
})();

/* المصطلحات: إضافة الاسم الإنجليزي الوارد في الكتاب بجانب المصطلح العربي */
(function () {
  var T1 = {
    'الذكاء الاصطناعي (AI)': 'الذكاء الاصطناعي (Artificial Intelligence - AI)',
    'الشبكات العصبية الاصطناعية (ANN)': 'الشبكات العصبية الاصطناعية (Artificial Neural Network - ANN)',
    'الذكاء الاصطناعي القابل للتفسير (XAI)': 'الذكاء الاصطناعي القابل للتفسير (Explainable AI - XAI)',
    'نظام التوصية والصيانة التنبؤية': 'نظام التوصية والصيانة التنبؤية (Recommendation System & Predictive Maintenance)',
    'التحيز الخوارزمي وبيانات التدريب': 'التحيز الخوارزمي وبيانات التدريب (Algorithmic Bias & Training Data)',
    'مبادئ أخلاقيات الذكاء الاصطناعي والمسؤولية': 'مبادئ أخلاقيات الذكاء الاصطناعي والمسؤولية (AI Ethics & Responsibility)',
    'التشفير بالمفتاح العام vs التشفير المتماثل': 'التشفير بالمفتاح العام vs التشفير المتماثل (Public-Key vs Symmetric Encryption)',
    'المصادقة الثنائية (2FA)': 'المصادقة الثنائية (Two-Factor Authentication - 2FA)',
    'المصادقة متعددة العوامل (MFA)': 'المصادقة متعددة العوامل (Multi-Factor Authentication - MFA)',
    'الشهادة الرقمية والتوقيع الرقمي': 'الشهادة الرقمية والتوقيع الرقمي (Digital Certificate & Digital Signature)',
    'الشبكة الافتراضية الخاصة (VPN)': 'الشبكة الافتراضية الخاصة (Virtual Private Network - VPN)',
    'المنطقة المعزولة (DMZ)': 'المنطقة المعزولة (Demilitarized Zone - DMZ)',
    'الحادث الأمني وركائز المعلومات (CIA)': 'الحادث الأمني وركائز المعلومات (Security Incident & CIA Triad)',
    'المراحل الست للاستجابة للحوادث': 'المراحل الست للاستجابة للحوادث (Incident Response)',
    'بنية الطبقات الثلاث لتطبيق الويب': 'بنية الطبقات الثلاث لتطبيق الويب (Three-Tier Architecture)',
    'واجهة برمجة التطبيقات (API) وصيغة JSON': 'واجهة برمجة التطبيقات (Application Programming Interface - API) وصيغة JSON (JavaScript Object Notation)',
    'تصميم المعلومات وتجربة المستخدم (UX)': 'تصميم المعلومات (Information Design) وتجربة المستخدم (User Experience - UX)',
    'التصميم المتمحور حول المستخدم (UCD) ومبادئ CRAP': 'التصميم المتمحور حول المستخدم (User-Centered Design - UCD) ومبادئ CRAP',
    'التقييم النوعي (لماذا؟) vs التقييم الكمي (كم؟)': 'التقييم النوعي (Qualitative - لماذا؟) vs التقييم الكمي (Quantitative - كم؟)'
  };
  var T2 = {
    'جمع البيانات': 'Data Collection', 'البيانات الأولية': 'Primary Data', 'البيانات الثانوية': 'Secondary Data',
    'المجتمع الإحصائي': 'Population', 'العينة': 'Sample', 'تحيز أخذ العينات': 'Sampling Bias',
    'المعاينة العشوائية البسيطة': 'Simple Random Sampling', 'المعاينة الطبقية': 'Stratified Sampling',
    'المجتمع الإحصائي والعينة': 'Population & Sample',
    'تنظيف البيانات': 'Data Cleaning', 'تحويل البيانات': 'Data Transformation', 'القيمة المفقودة': 'Missing Value',
    'القيمة الشاذة': 'Outlier', 'القيم الشاذة والتكرارات': 'Outliers & Duplicates',
    'البيانات المفتوحة': 'Open Data', 'شروط الاستخدام': 'Terms of Use', 'الإشارة إلى المصدر': 'Citing the Source',
    'الاستدلال الإحصائي': 'Statistical Inference', 'التقدير': 'Estimation', 'اختبار الفرضيات': 'Hypothesis Testing',
    'القيمة الاحتمالية': 'p-value', 'مستوى الدلالة': 'Significance Level', 'ذو دلالة إحصائية': 'Statistically Significant',
    'مهم عمليًا': 'Practically Important', 'خطأ النوع الأول': 'Type I Error', 'خطأ النوع الثاني': 'Type II Error',
    'المفاضلة': 'Trade-off', 'تحليل الانحدار': 'Regression Analysis', 'متغير الاستجابة': 'Response Variable',
    'المتغير التفسيري': 'Explanatory Variable', 'المعامل': 'Coefficient', 'نقطة التقاطع': 'Intercept',
    'العامل المربك': 'Confounder', 'المتبقّي': 'Residual',
    'تصور البيانات': 'Data Visualization', 'الخريطة الحرارية': 'Heatmap', 'التراكب الزائد للنقاط': 'Overplotting',
    'مخطط المستطيلات (الفسيفساء)': 'Mosaic Plot', 'سرد قصص البيانات': 'Data Storytelling',
    'الجدولة المتقاطعة': 'Cross-tabulation', 'الرسم البياني المضلِّل': 'Misleading Graph',
    'التعلّم الآلي': 'Machine Learning', 'التحيز': 'Bias', 'مشكلة الصندوق الأسود': 'Black Box Problem',
    'التعلّم غير الخاضع للإشراف': 'Unsupervised Learning', 'التعلّم المعزز': 'Reinforcement Learning', 'الوسم': 'Label',
    'التعلّم الخاضع للإشراف': 'Supervised Learning', 'التصنيف': 'Classification', 'السمة': 'Feature',
    'التجميع': 'Clustering', 'المكافأة': 'Reward', 'الإنسان في الحلقة': 'Human-in-the-Loop',
    'عقدة (خلية عصبية)': 'Node / Neuron', 'طبقة': 'Layer', 'طبقة الإدخال / المخفية / الإخراج': 'Input / Hidden / Output Layer',
    'الوزن': 'Weight', 'التدريب': 'Training', 'بيانات التدريب': 'Training Data', 'التعلم العميق': 'Deep Learning',
    'نموذج اللغة': 'Language Model', 'الهلوسة': 'Hallucination', 'تعدد الوسائط': 'Multimodal',
    'الذكاء الاصطناعي التوليدي': 'Generative AI', 'التحقق من الحقائق': 'Fact-checking'
  };
  var T2X = {
    'RLHF': 'RLHF (Reinforcement Learning from Human Feedback)',
    'JSON': 'JSON (JavaScript Object Notation)',
    'فرضية العدم (H0)': 'فرضية العدم (Null Hypothesis - H0)',
    'الفرضية البديلة (H1)': 'الفرضية البديلة (Alternative Hypothesis - H1)',
    'نموذج اللغة الكبير (LLM)': 'نموذج اللغة الكبير (Large Language Model - LLM)'
  };
  function fix2(s) {
    if (typeof s !== 'string') return s;
    if (T2X[s]) return T2X[s];
    return T2[s] ? s + ' (' + T2[s] + ')' : s;
  }
  try {
    if (typeof FLASHCARDS_DATA !== 'undefined') FLASHCARDS_DATA.forEach(function (x) { if (T1[x.term]) x.term = T1[x.term]; });
  } catch (e) {}
  var orig = window.t2Load;
  if (typeof orig === 'function') window.t2Load = function (id) {
    return orig.apply(this, arguments).then(function (d) {
      try {
        if (d && !d.__enDone) {
          d.__enDone = true;
          if (Array.isArray(d.glossary)) d.glossary.forEach(function (r) { if (Array.isArray(r)) r[0] = fix2(r[0]); });
          if (Array.isArray(d) && d.length && Array.isArray(d[0]) && typeof d[0][1] === 'string') d.forEach(function (r) { r[1] = fix2(r[1]); });
        }
      } catch (e) {}
      return d;
    });
  };
})();

/* إخفاء دخول المعلم عن الطلاب: يظهر فقط عند فتح الموقع بالرابط ‎#teacher */
(function () {
  var st = document.createElement('style');
  st.textContent = '#auth-tab-teacher{display:none !important}div:has(>#auth-tab-teacher){grid-template-columns:repeat(2,minmax(0,1fr)) !important}' +
    'html.ict-show-teacher #auth-tab-teacher{display:block !important}html.ict-show-teacher div:has(>#auth-tab-teacher){grid-template-columns:repeat(3,minmax(0,1fr)) !important}';
  document.head.appendChild(st);
  function wants() { return /^#teacher$/i.test(location.hash) || /[?&]teacher(=|&|$)/i.test(location.search); }
  function apply() {
    if (!wants()) return;
    document.documentElement.classList.add('ict-show-teacher');
    try { if (!appState.currentUser && !appState.isTeacherMode) switchAuthMode('teacher'); } catch (e) {}
  }
  if (wants()) document.documentElement.classList.add('ict-show-teacher');
  document.addEventListener('DOMContentLoaded', apply);
  window.addEventListener('hashchange', apply);
})();
