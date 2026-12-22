/* =====================================================================
   كارت «شامل الترم التدريبي — تالتة إعدادي» في لوحة المعلم
   ---------------------------------------------------------------------
   امتحان «شامل الترم الأول (10 اختياري + 10 مقالي)» اللي في قسم تالتة
   إعدادي بيسجّل نتيجة الطالب المسجل في وثيقته في حقل منفصل تمامًا:
     cx.p3term = { s, n, best, tries, t }
   والكارت ده بيعرضه للمعلم في جدول لوحده — عشان ميتلخبطش مع درجة
   «شامل الترم» الرسمية القديمة اللي بتتحسب على السيرفر.
   قراءة بس: مفيش أي كتابة على بيانات الطلاب من هنا.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__p3termBoardLoaded) return;
  window.__p3termBoardLoaded = true;

  /*
     شكل الكارت (كلاسات Tailwind) — نفس شكل باقي كروت لوحة المعلم.
     لو غيّرت ألوان اللوحة، غيّرها هنا كمان عشان الكارت مايبانش غريب.
   */
  var CARD = 'bg-white dark:bg-slate-800 rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-slate-700 shadow-sm space-y-3';

  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function n2a(v) { return String(v == null ? '' : v).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[Number(d)]; }); }
  function when(ts) {
    var d = new Date(Number(ts) || 0);
    if (!d.getTime()) return '—';
    var p2 = function (n) { return (n < 10 ? '0' : '') + n; };
    return p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + '/' + d.getFullYear() + ' — ' + p2(d.getHours()) + ':' + p2(d.getMinutes());
  }
  function isTeacher() {
    try {
      if (window.appState && appState.isTeacherMode) return true;
      var el = document.getElementById('td-students-list');
      if (el && el.getBoundingClientRect && (el.getBoundingClientRect().width > 0)) return true;
      return false;
    } catch (e) { return false; }
  }
  function reg() { try { return (typeof studentsRegistry !== 'undefined' && studentsRegistry) ? studentsRegistry : {}; } catch (e) { return {}; } }
  function isTest(s, k) {
    var m = [String(s.uid || ''), String(k || ''), String(s.email || ''), String(s.username || ''), String(s.fullName || '')];
    for (var i = 0; i < m.length; i++) {
      var v = m[i].toLowerCase();
      if (v.indexOf('instinct.t2test') === 0 || v.indexOf('instinct test') === 0 || v.indexOf('اختبار instinct') === 0) return true;
    }
    return false;
  }
  /*
     بتجمع صفوف الجدول من سجل الطلاب: الاسم، آخر درجة، أفضل درجة، عدد المحاولات، آخر محاولة.
     الدرجة بتتقرا من cx.p3term (أو p3termExam في النسخ القديمة)، وحساب المعاينة وحسابات الاختبار بتتشال.
   */
  function rows() {
    var r = reg(), out = [];
    Object.keys(r).forEach(function (k) {
      var s = r[k];
      if (!s || s.username === 'mr_walid_preview' || isTest(s, k)) return;
      var rec = (s.cx && s.cx.p3term) || s.p3termExam || null;
      if (!rec || typeof rec.s !== 'number') return;
      out.push({
        name: String(s.fullName || s.username || 'طالب'),
        s: Number(rec.s) || 0, n: Number(rec.n) || 30,
        best: Number(rec.best || rec.s) || 0,
        tries: Number(rec.tries) || 1, t: Number(rec.t) || 0
      });
    });
    return out.sort(function (a, b) { return b.t - a.t; });
  }
  function tableHtml() {
    var list = rows();
    if (!list.length) {
      return '<div class="text-xs font-bold text-slate-500 dark:text-slate-400">لسه مفيش طالب مسجل عمل الامتحان التدريبي. (الزوار بيعملوه من غير تسجيل، فمش بيظهروا هنا.)</div>';
    }
    var h = '<div class="overflow-x-auto"><table class="w-full text-xs sm:text-sm" style="min-width:520px">' +
      '<thead><tr class="bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100">' +
      '<th class="p-2 text-right font-extrabold">الطالب</th>' +
      '<th class="p-2 font-extrabold">آخر درجة</th>' +
      '<th class="p-2 font-extrabold">أفضل درجة</th>' +
      '<th class="p-2 font-extrabold">عدد المحاولات</th>' +
      '<th class="p-2 font-extrabold">آخر محاولة</th></tr></thead><tbody>';
    list.forEach(function (r) {
      h += '<tr class="border-b border-slate-200 dark:border-slate-700">' +
        '<td class="p-2 text-right font-extrabold text-slate-900 dark:text-white">' + esc(r.name) + '</td>' +
        '<td class="p-2 text-center font-extrabold">' + n2a(Math.round(r.s * 10) / 10) + ' / ' + n2a(r.n) + '</td>' +
        '<td class="p-2 text-center font-bold">' + n2a(Math.round(r.best * 10) / 10) + ' / ' + n2a(r.n) + '</td>' +
        '<td class="p-2 text-center font-bold">' + n2a(r.tries) + '</td>' +
        '<td class="p-2 text-center font-bold text-slate-600 dark:text-slate-300">' + when(r.t) + '</td></tr>';
    });
    return h + '</tbody></table></div>';
  }
  function cardHtml() {
    return '<h3 class="text-lg font-extrabold text-slate-900 dark:text-white">🎓 شامل الترم التدريبي — تالتة إعدادي</h3>' +
      '<div class="text-xs font-bold text-slate-600 dark:text-slate-300 leading-relaxed">نتيجة امتحان «شامل الترم الأول (10 اختياري + 10 مقالي)» اللي في قسم تالتة إعدادي — من 30 درجة. دي خانة منفصلة تمامًا عن درجة «شامل الترم» الرسمية.</div>' +
      '<div id="p3tb-body">' + tableHtml() + '</div>';
  }
  /*
     بترسم الكارت تحت كارت الأكواد في لوحة المعلم، وبتحدّث الجدول كل 3 ثواني.
     لو الصفحة مش لوحة معلم (يعني طالب)، الكارت بيتشال خالص.
   */
  function paint() {
    if (!isTeacher()) { var old = document.getElementById('p3tb-card'); if (old) old.remove(); return; }
    var host = document.getElementById('p3tb-card');
    if (!host) {
      var anchor = document.getElementById('p3a-card') || document.getElementById('sp-card') || document.getElementById('qr-card') || document.getElementById('expx-card');
      if (!anchor) {
        var dash = document.getElementById('section-teacher-dashboard');
        if (dash) anchor = dash.querySelector(':scope > div');
      }
      if (!anchor || !anchor.parentElement) return;
      host = document.createElement('div');
      host.id = 'p3tb-card';
      host.className = CARD;
      host.innerHTML = cardHtml();
      anchor.insertAdjacentElement('afterend', host);
      return;
    }
    var body = document.getElementById('p3tb-body');
    if (body) body.innerHTML = tableHtml();
  }
  setInterval(function () { if (!document.hidden) { try { paint(); } catch (e) { } } }, 3000);
})();
