/* =====================================================================
   «ضيف المنصة على شاشتك» — تثبيت المنصة كتطبيق (PWA)
   ---------------------------------------------------------------------
   المنصة ليها manifest وأيقونات و service worker. الملف ده بيحوّل ده
   لزرار واضح في مكانين:
     ١) زرار رابع جوه كارت الترحيب في الصفحة الرئيسية (جنب التلاتة بتوعه).
     ٢) زرار صغير جنب شريط التبويبات (فوق على الكمبيوتر، وتحته على الموبايل)
        من غير ما يزحم التبويبات أو يكسرها.
   • بيظهر للطالب المسجل بس — مش للمعلم ومش للي مش مسجل.
   • على أندرويد/كروم: بيستخدم نافذة التثبيت الرسمية.
   • على آيفون/سفاري: مفيش نافذة تثبيت، فبيظهر شرح «مشاركة ← إضافة إلى
     الشاشة الرئيسية» بالصور والخطوات.
   • بيفضل ظاهر لحد ما الطالب يضيفها أو يقفلها، وبعد كده مش بيظهر تاني.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__installAppLoaded) return;
  window.__installAppLoaded = true;

  /*
     مفتاح «الطالب ثبّت المنصة خلاص» على جهازه — بعد كده مابنعرضش له الطلب تاني.
   */
  var DONE_KEY = 'ict_install_done_v2';
  var OLD_HIDE = 'ict_install_hide_v1';
  var deferred = null;

  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { } return null; }
  function standalone() {
    try {
      if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return true;
      if (window.navigator.standalone === true) return true;
    } catch (e) { }
    return false;
  }
  function done() { return ls(DONE_KEY) === '1'; }
  function markDone() { ls(DONE_KEY, '1'); try { localStorage.removeItem(OLD_HIDE); } catch (e) { } paint(); }
  function isIOS() {
    var ua = navigator.userAgent || '';
    return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  function isAndroid() { return /Android/i.test(navigator.userAgent || ''); }
  function teacherMode() {
    try { return !!(typeof appState !== 'undefined' && appState && appState.isTeacherMode); } catch (e) { return false; }
  }
  function loggedStudent() {
    try {
      if (typeof appState === 'undefined' || !appState) return false;
      return !!(appState.currentUser || appState.studentName);
    } catch (e) { return false; }
  }
  /* وليد طلب إن الزرار يبان للزائر في الصفحة الرئيسية كمان، مش للطالب المسجل بس —
     ويفضل مخفي في وضع المعلم */
  /*
     شروط ظهور طلب التثبيت: مش مثبتة، مش متجاهلة، ومش وضع معلم.
   */
  function shouldShow() {
    if (standalone() || done()) return false;
    return !teacherMode();
  }

  /* ---------- نافذة شرح الإضافة ---------- */
  function stepsHtml() {
    var ua = navigator.userAgent || '';
    if (isIOS()) {
      return '<div class="space-y-2 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 leading-relaxed text-right">' +
        '<div class="rounded-xl bg-slate-100 dark:bg-slate-700 px-3 py-2">١. افتح المنصة من <b>سفاري</b> (مش من جوه فيسبوك أو واتساب).</div>' +
        '<div class="rounded-xl bg-slate-100 dark:bg-slate-700 px-3 py-2">٢. اضغط زرار المشاركة <b>⬆️</b> اللي تحت في وسط الشاشة.</div>' +
        '<div class="rounded-xl bg-slate-100 dark:bg-slate-700 px-3 py-2">٣. اختار <b>«إضافة إلى الشاشة الرئيسية»</b> ← <b>«إضافة»</b>.</div>' +
        '<div class="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 px-3 py-2 text-emerald-900 dark:text-emerald-200">هتلاقي أيقونة المنصة على شاشتك، وتفتح على طول من غير شريط المتصفح.</div>' +
        '</div>';
    }
    if (isAndroid()) {
      return '<div class="space-y-2 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 leading-relaxed text-right">' +
        '<div class="rounded-xl bg-slate-100 dark:bg-slate-700 px-3 py-2">١. من <b>كروم</b>: اضغط النقط التلاتة <b>⋮</b> فوق على اليمين.</div>' +
        '<div class="rounded-xl bg-slate-100 dark:bg-slate-700 px-3 py-2">٢. اختار <b>«إضافة إلى الشاشة الرئيسية»</b> (أو «تثبيت التطبيق»).</div>' +
        '<div class="rounded-xl bg-slate-100 dark:bg-slate-700 px-3 py-2">٣. اضغط <b>«إضافة»</b>.</div>' +
        '<div class="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 px-3 py-2 text-emerald-900 dark:text-emerald-200">الأيقونة هتظهر مع تطبيقاتك، وتفتح المنصة على طول.</div>' +
        '</div>';
    }
    return '<div class="space-y-2 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 leading-relaxed text-right">' +
      '<div class="rounded-xl bg-slate-100 dark:bg-slate-700 px-3 py-2">من <b>كروم</b> على الكمبيوتر: اضغط أيقونة التثبيت <b>⊕</b> في شريط العنوان، أو من القائمة ⋮ ← <b>«تثبيت المنصة»</b>.</div>' +
      '<div class="rounded-xl bg-slate-100 dark:bg-slate-700 px-3 py-2">من <b>سفاري</b> على الماك: قائمة «ملف» ← <b>«إضافة إلى Dock»</b>.</div>' +
      '<div class="rounded-xl bg-slate-100 dark:bg-slate-700 px-3 py-2">على الموبايل: افتح المنصة من كروم (أندرويد) أو سفاري (آيفون) واتبع خطوات الإضافة.</div>' +
      '</div>';
  }
  function modal() {
    var old = document.getElementById('inst-modal');
    if (old) old.remove();
    var box = document.createElement('div');
    box.id = 'inst-modal';
    box.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(2,6,23,.8);display:flex;align-items:center;justify-content:center;padding:16px';
    box.innerHTML = '<div class="bg-white dark:bg-slate-800 rounded-3xl p-5 sm:p-6 max-w-md w-full space-y-3" style="max-height:88vh;overflow:auto">' +
      '<div class="flex items-start justify-between gap-2"><div>' +
      '<div class="text-lg font-extrabold text-slate-900 dark:text-white">📲 ضيف المنصة على شاشتك</div>' +
      '<div class="text-xs font-bold text-slate-500 dark:text-slate-400 mt-1">زي أي تطبيق: أيقونة باسم المنصة، وتفتح على طول من غير شريط المتصفح.</div>' +
      '</div><button type="button" id="inst-modal-x" class="text-slate-400 text-xl leading-none px-2">✕</button></div>' +
      stepsHtml() +
      '<div class="flex flex-wrap gap-2 pt-1">' +
      (deferred ? '<button type="button" id="inst-modal-go" class="flex-1 px-4 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-extrabold">ثبّت المنصة دلوقتي</button>' : '') +
      '<button type="button" id="inst-modal-ok" class="flex-1 px-4 py-3 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-extrabold">تمام</button>' +
      '</div></div>';
    document.body.appendChild(box);
    box.querySelector('#inst-modal-x').onclick = function () { box.remove(); };
    box.querySelector('#inst-modal-ok').onclick = function () { box.remove(); };
    var go = box.querySelector('#inst-modal-go');
    if (go) go.onclick = function () { box.remove(); promptInstall(); };
  }
  function promptInstall() {
    if (deferred) {
      var p = deferred; deferred = null;
      try { p.prompt(); } catch (e) { }
      try { p.userChoice.then(function () { paint(); }); } catch (e) { paint(); }
      return true;
    }
    modal();
    return false;
  }
  function dismiss() { markDone(); }

  /* ---------- رسم الأزرار ---------- */
  function css() {
    if (document.getElementById('inst-style')) return;
    var s = document.createElement('style'); s.id = 'inst-style';
    s.textContent = '#inst-hero-btn{display:inline-flex;align-items:center;gap:6px}' +
      '#inst-nav-btn{margin-inline-start:4px;white-space:nowrap}' +
      '#inst-mobile-bar{display:flex;align-items:center;justify-content:center;gap:8px;padding:6px 10px;background:#eff6ff;border-top:1px solid #bfdbfe;font-family:Cairo,sans-serif}' +
      '#inst-mobile-bar .t{font-size:11.5px;font-weight:800;color:#1e3a8a;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '#inst-mobile-bar .b{border:0;background:#1d4ed8;color:#fff;font-weight:800;font-size:12.5px;line-height:1;padding:0 16px;min-height:38px;border-radius:999px;display:inline-flex;align-items:center;flex:0 0 auto}' +
      '#inst-mobile-bar .x{border:0;background:transparent;color:#64748b;font-size:16px;padding:8px 6px;min-height:38px;flex:0 0 auto}' +
      'html.dark #inst-mobile-bar{background:#0f172a;border-top-color:#1e293b}html.dark #inst-mobile-bar .t{color:#bfdbfe}' +
      '@media (min-width:1024px){#inst-mobile-bar{display:none!important}}';
    document.head.appendChild(s);
  }
  function paint() {
    css();
    var show = shouldShow();
    var heroBtn = document.getElementById('inst-hero-btn');
    var navBtn = document.getElementById('inst-nav-btn');
    var mbar = document.getElementById('inst-mobile-bar');
    var landBtn = document.getElementById('inst-landing-btn');
    if (!show) {
      if (heroBtn) heroBtn.remove();
      if (navBtn) navBtn.remove();
      if (mbar) mbar.remove();
      if (landBtn) landBtn.remove();
      return;
    }
    /* زائر مش مسجل: الزرار في هيرو الصفحة الرئيسية (اللاندنج) */
    if (!loggedStudent()) {
      if (heroBtn) heroBtn.remove();
      if (navBtn) navBtn.remove();
      if (mbar) mbar.remove();
      if (!landBtn) {
        var login = document.querySelector('a[href="#login"]');
        var row = login && login.parentElement;
        if (row && /flex/.test(row.className || '')) {
          var lb = document.createElement('button');
          lb.type = 'button'; lb.id = 'inst-landing-btn';
          lb.className = 'inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-white/10 border border-white/30 text-white font-extrabold text-sm sm:text-base hover:bg-white/20 transition';
          lb.innerHTML = '📲 ضيف المنصة على شاشتك';
          lb.onclick = promptInstall;
          row.appendChild(lb);
        }
      }
      return;
    }
    if (landBtn) landBtn.remove();
    /* ١) زرار رابع في كارت الترحيب */
    var home = document.getElementById('section-home');
    if (home && !heroBtn) {
      var row = null;
      var btns = home.querySelectorAll('button[onclick^="switchTab("]');
      for (var i = 0; i < btns.length; i++) {
        if (btns[i].parentElement && /flex-wrap/.test(btns[i].parentElement.className || '')) { row = btns[i].parentElement; break; }
      }
      if (row) {
        var b = document.createElement('button');
        b.type = 'button'; b.id = 'inst-hero-btn';
        b.className = 'px-5 py-3 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/30 text-white font-extrabold text-xs sm:text-sm transition';
        b.innerHTML = '📲 ضيف المنصة على شاشتك';
        b.onclick = promptInstall;
        row.appendChild(b);
      }
    }
    /* ٢) زرار جنب شريط التبويبات — كمبيوتر */
    var dnav = document.getElementById('desktop-main-nav');
    if (dnav && !navBtn) {
      var nb = document.createElement('button');
      nb.type = 'button'; nb.id = 'inst-nav-btn';
      nb.className = 'nav-btn px-3 py-2 rounded-lg text-xs xl:text-sm font-extrabold transition-all';
      nb.style.cssText = 'background:#1d4ed8;color:#fff';
      nb.textContent = '📲 ضيف المنصة';
      nb.onclick = promptInstall;
      dnav.appendChild(nb);
    }
    /* ٢) جنب شريط التبويبات — موبايل (شريط صغير تحته، مش بيكسر التبويبات) */
    var mnav = document.getElementById('mobile-bottom-nav');
    if (mnav && !mbar) {
      var bar = document.createElement('div');
      bar.id = 'inst-mobile-bar';
      bar.innerHTML = '<span class="t">📲 ضيف المنصة على شاشتك — تفتح زي التطبيقات</span>' +
        '<button type="button" class="b" id="inst-mobile-go">إزاي؟</button>' +
        '<button type="button" class="x" id="inst-mobile-x" aria-label="إخفاء">✕</button>';
      mnav.insertAdjacentElement('afterend', bar);
      bar.querySelector('#inst-mobile-go').onclick = promptInstall;
      bar.querySelector('#inst-mobile-x').onclick = dismiss;
    }
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    try { paint(); } catch (err) { }
  });
  window.addEventListener('appinstalled', function () {
    deferred = null;
    markDone();
  });
  function boot() {
    var n = 0;
    var t = setInterval(function () {
      try { paint(); } catch (e) { }
      if (++n > 120) clearInterval(t);
    }, 800);
    /* الطالب بيدخل بعد تحميل الصفحة، فبنعيد الرسم عند الدخول/الخروج */
    window.addEventListener('hashchange', function () { setTimeout(paint, 400); });
    document.addEventListener('click', function () { setTimeout(paint, 600); }, true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.ictInstallRefresh = function () { try { paint(); } catch (e) { } };
})();
