/* =====================================================================
   تنبيه الطالب اللي بقاله أيام مفتحش المنصة
   ---------------------------------------------------------------------
   بيتسجل على جهاز الطالب (localStorage) تاريخ آخر زيارة لكل حساب، ولما
   يفتح المنصة بعد ٣ أيام أو أكتر من غير ما يدخل، بيطلعله كارت صغير فوق:
   «وحشتنا — بقالك X أيام مفتحتش المنصة» + فاضلك كام درس + زرار يكمّل.
   • بيظهر للطالب بس (مش للمعلم ولا لحساب المعاينة).
   • بيظهر مرة واحدة في الجلسة، ومرة واحدة في اليوم مهما عمل تحديث.
   • مفيش أي كتابة على حساب الطالب ولا على السيرفر — الجهاز بس.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__returnNudgeLoaded) return;
  window.__returnNudgeLoaded = true;

  var KEY = 'ict_last_seen_v1';
  var SHOWN = 'ict_nudge_shown_v1';
  /*
     أقل مدة غياب تخلّي التنبيه يظهر: 3 أيام. لو عايزه يظهر بعد أسبوع، خليه 7.
   */
  var MIN_DAYS = 3;          /* أقل مدة غياب تطلع التنبيه */
  var DAY = 86400000;

  function isTeacher() {
    try { return !!(window.appState && appState.isTeacherMode); } catch (e) { return false; }
  }
  function userName() {
    try {
      var u = window.appState && appState.currentUser;
      if (!u) return 'guest';
      if (appState.isTeacherMode || u.username === 'mr_walid_preview') return '';
      return String(u.uid || u.username || 'guest');
    } catch (e) { return 'guest'; }
  }
  function displayName() {
    try {
      var u = window.appState && appState.currentUser;
      var n = u && (u.fullName || u.name || u.username);
      if (!n) return '';
      n = String(n).split(' ').slice(0, 2).join(' ');
      return n.length > 24 ? '' : n;
    } catch (e) { return ''; }
  }
  function read() {
    try { var a = JSON.parse(localStorage.getItem(KEY) || '{}'); return (a && typeof a === 'object') ? a : {}; } catch (e) { return {}; }
  }
  function write(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function latn(s) { return String(s == null ? '' : s).replace(/[\u0660-\u0669]/g, function (d) { return String('\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'.indexOf(d)); }); }

  /* عدد الدروس الفاضلة في الترم الأول (لو الطالب مسجل ومحمّل تقدمه) */
  /*
     بيحسب كام درس لسه فاضل للطالب عشان التنبيه يقول رقم حقيقي مش كلام عام.
   */
  function remainingLessons() {
    try {
      var done = (appState.completedLessons || []).length;
      var total = 0;
      (window.CURRICULUM_DATA || []).forEach(function (ch) { total += (ch.lessons || []).length; });
      if (!total) return null;
      var left = total - done;
      return left > 0 ? left : 0;
    } catch (e) { return null; }
  }

  function inPrep3() { return /^#prep3/.test(location.hash || ''); }

  function show(days) {
    if (document.getElementById('rn-card')) return;
    var left = remainingLessons();
    var name = displayName();
    var card = document.createElement('div');
    card.id = 'rn-card';
    card.setAttribute('role', 'status');
    card.style.cssText = 'position:fixed;z-index:120;top:64px;right:12px;left:12px;max-width:560px;margin:0 auto;' +
      'background:#fff;border:1px solid #a7f3d0;border-right:6px solid #0d9488;border-radius:16px;' +
      'box-shadow:0 10px 30px rgba(15,23,42,.18);padding:14px 16px;font-family:Cairo,system-ui,sans-serif;text-align:right;direction:rtl';
    var dark = false;
    try { dark = document.documentElement.classList.contains('dark'); } catch (e) { }
    if (dark) card.style.cssText += ';background:#0f172a;border-color:#115e59;color:#e2e8f0';
    var line2 = left === null ? '' : (left > 0 ? ('فاضلك <b>' + latn(left) + '</b> درس في الترم الأول — كمّل من حيث ما وقفت.') : 'خلصت كل دروس الترم الأول — جولة «امتحنّي» أو مراجعة سريعة تفيدك.');

    card.innerHTML =
      '<div style="display:flex;gap:10px;align-items:flex-start">' +
        '<div style="font-size:20px;line-height:1">👋</div>' +
        '<div style="flex:1">' +
          '<div style="font-weight:800;font-size:14px;color:' + (dark ? '#f8fafc' : '#0f172a') + '">' + (name ? ('وحشتنا يا ' + esc(name)) : 'وحشتنا') + ' — بقالك ' + latn(days) + ' أيام مفتحتش المنصة</div>' +
          (line2 ? '<div style="font-size:12.5px;font-weight:700;color:' + (dark ? '#cbd5e1' : '#475569') + ';margin-top:4px;line-height:1.8">' + line2 + '</div>' : '') +
          '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">' +
            '<button type="button" id="rn-go" style="border:0;cursor:pointer;border-radius:10px;padding:8px 14px;background:#0d9488;color:#fff;font-weight:800;font-size:12.5px">كمّل من حيث ما وقفت</button>' +
            '<button type="button" id="rn-close" style="border:1px solid ' + (dark ? '#334155' : '#cbd5e1') + ';cursor:pointer;border-radius:10px;padding:8px 14px;background:transparent;color:' + (dark ? '#e2e8f0' : '#334155') + ';font-weight:800;font-size:12.5px">بعدين</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(card);
    card.querySelector('#rn-close').addEventListener('click', function () { card.remove(); });
    card.querySelector('#rn-go').addEventListener('click', function () {
      card.remove();
      try {
        var last = localStorage.getItem('ict_last_lesson_v1') || '';
        if (inPrep3()) { location.hash = '#prep3'; return; }
        if (last && /^#t1\//.test(last)) { location.hash = last; return; }
        location.hash = '#t1';
      } catch (e) { location.hash = '#t1'; }
    });
  }

  function run() {
    try {
      if (isTeacher()) return;
      var u = userName();
      if (!u) return;
      var all = read();
      var prev = Number(all[u] || 0);
      var now = Date.now();
      all[u] = now;
      write(all);
      if (!prev) return;
      var days = Math.floor((now - prev) / DAY);
      if (days < MIN_DAYS) return;
      /* مرة واحدة في اليوم: لو اتعرض قبل كده النهاردة مش بنكرره */
      try {
        var sh = JSON.parse(localStorage.getItem(SHOWN) || '{}') || {};
        if (sh[u] && (now - Number(sh[u])) < DAY) return;
        sh[u] = now; localStorage.setItem(SHOWN, JSON.stringify(sh));
      } catch (e) { }
      /* بنستنى ثانية عشان الصفحة تكون رست والطلاب المسجلين اتحددوا */
      setTimeout(function () {
        if (isTeacher()) return;              /* لو المعلم دخل في الوقت ده، مفيش تنبيه */
        show(days);
        /* لو المعلم دخل بعد كده (جلسة المعلم بتستعيد متأخر) بنشيل الكارت */
        var k = 0, t = setInterval(function () {
          if (isTeacher()) { var c = document.getElementById('rn-card'); if (c) c.remove(); clearInterval(t); }
          if (++k > 20) clearInterval(t);
        }, 700);
      }, 1800);
    } catch (e) { }
  }

  /* بنشغّل بعد ما الصفحة تحدد مين الطالب (تسجيل الدخول بياخد لحظة) */
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(run, 1500); });
  else setTimeout(run, 1500);

  /* حفظ آخر درس اتفتح — عشان زرار «كمّل من حيث ما وقفت» يعرف يوديه فين */
  window.addEventListener('hashchange', function () {
    try { if (/^#(t1|t2)\//.test(location.hash)) localStorage.setItem('ict_last_lesson_v1', location.hash); } catch (e) { }
  });

  window.ictReturnNudge = { show: show, remaining: remainingLessons };
})();
