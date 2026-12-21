/* =====================================================================
   «ضيف لوحة المعلم على شاشتك» — تثبيت مستقل للمعلم
   ---------------------------------------------------------------------
   عشان يبقى عند المعلم اختصارين: واحد للطالب (من index.html) وواحد للوحة
   المعلم (من teacher.html). كل صفحة ليها manifest خاص بيها:
     • site.webmanifest    → start_url = /            (الطالب)
     • teacher.webmanifest → start_url = /teacher.html (المعلم)
   والأيقونة والاسم مختلفين، فالتثبيتين مش بيتعارضوا وكل واحد بيفتح على
   صفحته.
   على teacher.html: زرار في هيدر اللوحة + شرح حسب نوع الجهاز.
   على index.html في وضع المعلم: تلميح صغير يفتح teacher.html (لأن التثبيت
   لازم يتعمل من الصفحة اللي ليها المانيفست بتاعها).
   ===================================================================== */
(function () {
  'use strict';
  if (window.__teacherInstallLoaded) return;
  window.__teacherInstallLoaded = true;

  /*
     مفتاح تثبيت لوحة المعلم على شاشته — منفصل عن تثبيت المنصة للطالب
     عشان المعلم يبقى عنده اختصارين.
   */
  var DONE_KEY = 'ict_install_teacher_done_v2';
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
  function markDone() { ls(DONE_KEY, '1'); paint(); }
  function isIOS() {
    var ua = navigator.userAgent || '';
    return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  function isAndroid() { return /Android/i.test(navigator.userAgent || ''); }
  function isTeacherMode() { try { return !!(window.appState && appState.isTeacherMode); } catch (e) { return false; } }
  function teacherDashVisible() {
    var d = document.getElementById('section-teacher-dashboard');
    return !!(d && !d.classList.contains('hidden'));
  }
  function inTeacherArea() { return isTeacherMode() || teacherDashVisible(); }
  function isTeacherPage() {
    try { return window.__isTeacherPage === true || /teacher\.html$/.test(location.pathname); } catch (e) { return false; }
  }
  function shouldShow() { return !standalone() && !done(); }

  function steps() {
    if (isIOS()) {
      return '<div class="space-y-2 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 leading-relaxed text-right">' +
        '<div class="rounded-xl bg-slate-100 dark:bg-slate-700 px-3 py-2">١. افتح صفحة المعلم من <b>سفاري</b>.</div>' +
        '<div class="rounded-xl bg-slate-100 dark:bg-slate-700 px-3 py-2">٢. اضغط زرار المشاركة <b>⬆️</b> ← <b>«إضافة إلى الشاشة الرئيسية»</b>.</div>' +
        '<div class="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 px-3 py-2 text-emerald-900 dark:text-emerald-200">هتبقى عندك أيقونة «لوحة المعلم» جنب أيقونة الطالب، وتفتح على اللوحة على طول.</div></div>';
    }
    if (isAndroid()) {
      return '<div class="space-y-2 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 leading-relaxed text-right">' +
        '<div class="rounded-xl bg-slate-100 dark:bg-slate-700 px-3 py-2">١. من <b>كروم</b>: النقط التلاتة <b>⋮</b> ← <b>«إضافة إلى الشاشة الرئيسية»</b>.</div>' +
        '<div class="rounded-xl bg-slate-100 dark:bg-slate-700 px-3 py-2">٢. اضغط <b>«إضافة»</b>.</div>' +
        '<div class="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 px-3 py-2 text-emerald-900 dark:text-emerald-200">الأيقونة الجديدة اسمها «لوحة المعلم» وبتفتح على teacher.html.</div></div>';
    }
    return '<div class="space-y-2 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 leading-relaxed text-right">' +
      '<div class="rounded-xl bg-slate-100 dark:bg-slate-700 px-3 py-2">من <b>كروم</b>: أيقونة التثبيت <b>⊕</b> في شريط العنوان، أو ⋮ ← <b>«تثبيت»</b>.</div>' +
      '<div class="rounded-xl bg-slate-100 dark:bg-slate-700 px-3 py-2">من <b>سفاري</b> على الماك: «ملف» ← <b>«إضافة إلى Dock»</b>.</div></div>';
  }
  function modal() {
    var old = document.getElementById('tinst-modal');
    if (old) old.remove();
    var box = document.createElement('div');
    box.id = 'tinst-modal';
    box.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(2,6,23,.8);display:flex;align-items:center;justify-content:center;padding:16px';
    box.innerHTML = '<div class="bg-white dark:bg-slate-800 rounded-3xl p-5 sm:p-6 max-w-md w-full space-y-3" style="max-height:88vh;overflow:auto">' +
      '<div class="flex items-start justify-between gap-2"><div>' +
      '<div class="text-lg font-extrabold text-slate-900 dark:text-white">📲 ضيف لوحة المعلم على شاشتك</div>' +
      '<div class="text-xs font-bold text-slate-500 dark:text-slate-400 mt-1">أيقونة مستقلة تفتح على لوحة المعلم على طول — جنب أيقونة الطالب.</div>' +
      '</div><button type="button" id="tinst-x" class="text-slate-400 text-xl leading-none px-2">✕</button></div>' +
      steps() +
      '<div class="flex flex-wrap gap-2 pt-1">' +
      (deferred ? '<button type="button" id="tinst-go" class="flex-1 px-4 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-extrabold">ثبّت اللوحة دلوقتي</button>' : '') +
      '<button type="button" id="tinst-ok" class="flex-1 px-4 py-3 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-extrabold">تمام</button>' +
      '</div></div>';
    document.body.appendChild(box);
    box.querySelector('#tinst-x').onclick = function () { box.remove(); };
    box.querySelector('#tinst-ok').onclick = function () { box.remove(); };
    var go = box.querySelector('#tinst-go');
    if (go) go.onclick = function () { box.remove(); promptInstall(); };
  }
  function promptInstall() {
    if (deferred) {
      var p = deferred; deferred = null;
      try { p.prompt(); } catch (e) { }
      try { p.userChoice.then(function () { paint(); }); } catch (e) { paint(); }
      return;
    }
    modal();
  }

  function css() {
    if (document.getElementById('tinst-style')) return;
    var s = document.createElement('style'); s.id = 'tinst-style';
    s.textContent = '#tinst-btn{display:inline-flex;align-items:center;gap:6px}' +
      '#tinst-hint{display:flex;align-items:center;justify-content:center;gap:8px;margin:10px 0;padding:8px 12px;border-radius:14px;background:#eff6ff;border:1px solid #bfdbfe;font-family:Cairo,sans-serif;font-size:12px;font-weight:800;color:#1e3a8a}' +
      '#tinst-hint button{border:0;background:#1d4ed8;color:#fff;font-weight:800;font-size:11px;padding:5px 10px;border-radius:999px;font-family:inherit}' +
      'html.dark #tinst-hint{background:#0f172a;border-color:#1e293b;color:#bfdbfe}';
    document.head.appendChild(s);
  }

  function paint() {
    css();
    var show = shouldShow();
    var btn = document.getElementById('tinst-btn');
    var hint = document.getElementById('tinst-hint');
    if (!show) { if (btn) btn.remove(); if (hint) hint.remove(); return; }

    if (isTeacherPage()) {
      /* teacher.html: زرار جوه هيدر اللوحة */
      if (!btn) {
        var hero = null;
        var btns = document.querySelectorAll('button[onclick^="enterStudentPreviewFromTeacher"]');
        if (btns.length) hero = btns[0].parentElement;
        if (hero) {
          var b = document.createElement('button');
          b.type = 'button'; b.id = 'tinst-btn';
          b.className = 'px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white font-extrabold text-xs sm:text-sm transition';
          b.innerHTML = '📲 ضيف لوحة المعلم على شاشتك';
          b.onclick = promptInstall;
          hero.appendChild(b);
        }
      }
      return;
    }
    /* index.html في وضع المعلم: تلميح صغير */
    if (inTeacherArea() && !hint) {
      var dash = document.getElementById('section-teacher-dashboard');
      var anchor = document.getElementById('expx-card') || (dash ? dash.querySelector(':scope > div') : null);
      if (anchor && anchor.parentElement) {
        var h = document.createElement('div');
        h.id = 'tinst-hint';
        h.innerHTML = '<span>📲 عايز أيقونة للوحة المعلم على شاشتك؟ افتح صفحة المعلم وضيفها من هناك.</span>' +
          '<button type="button" id="tinst-open">افتح صفحة المعلم</button>';
        anchor.insertAdjacentElement('beforebegin', h);
        h.querySelector('#tinst-open').onclick = function () { window.open('/teacher.html', '_blank'); };
      }
    }
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    /* بس في صفحة المعلم: التثبيت هنا للوحة، مش للطالب */
    if (!isTeacherPage()) return;
    e.preventDefault();
    deferred = e;
    try { paint(); } catch (err) { }
  });
  window.addEventListener('appinstalled', function () { if (isTeacherPage()) { deferred = null; markDone(); } });
  function boot() {
    var n = 0;
    var t = setInterval(function () { try { paint(); } catch (e) { } if (++n > 150) clearInterval(t); }, 800);
    window.addEventListener('hashchange', function () { setTimeout(paint, 500); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.ictTeacherInstall = { paint: paint, prompt: promptInstall };
})();
