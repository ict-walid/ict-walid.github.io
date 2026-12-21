/* =====================================================================
   تصدير درجات الطلاب من لوحة المعلم إلى ملف واحد (Excel / CSV)
   ---------------------------------------------------------------------
   زرار واحد في لوحة المعلم بينزّل ملف CSV فيه كل الطلاب في صفوف، وكل
   الامتحانات (شامل 1-4 + شامل الترم + النهائي) والدروس الـ14 كأعمدة.
   الدرجات بتيجي من نفس مصادر اللوحة (درجات السيرفر + سجل الدرس)، فالمف
   بيطابق اللي المعلم شايفه على الشاشة.
   الملف بيكتب بالعربي بترميز UTF-8 مع BOM، فيفتح في Excel عادي من غير
   أي خطوات زيادة.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__gxLoaded) return; window.__gxLoaded = true;

  /*
     أعمدة الامتحانات في الملف المصدَّر. لو ضفت امتحان جديد، ضيفه هنا بنفس الشكل
     ['المفتاح', 'الاسم اللي يظهر في الإكسل'].
   */
  var EXAMS = [['1', 'شامل 1'], ['2', 'شامل 2'], ['3', 'شامل 3'], ['4', 'شامل 4'], ['term', 'شامل الترم'], ['final', 'النهائي']];

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function isTeacher() {
    try {
      if (window.appState && appState.isTeacherMode) return true;
      var el = document.getElementById('td-students-list');
      if (el) {
        var r = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
        if (!r || r.width > 0 || r.height > 0) return true;
      }
      return !!document.getElementById('rc-list');
    } catch (e) { return false; }
  }
  function students() {
    try {
      var reg = (typeof studentsRegistry !== 'undefined' && studentsRegistry) ? studentsRegistry : {};
      return Object.keys(reg).map(function (k) { return reg[k]; })
        .filter(function (s) { return s && s.username !== 'mr_walid_preview'; })
        .sort(function (a, b) { return String(a.fullName || a.username).localeCompare(String(b.fullName || b.username), 'ar'); });
    } catch (e) { return []; }
  }
  function num(v) { return (v === undefined || v === null || v === '' || isNaN(Number(v))) ? null : Number(v); }

  /* درجة امتحان لطالب: من السيرفر الأول، وبعدها كاش الدرجة */
  function examCell(st, k) {
    try {
      if (k === 'final') {
        var f = (typeof window.ictServerFinalOf === 'function') ? window.ictServerFinalOf(st) : null;
        if (f && num(f.r) !== null) return String(f.r) + ' / ' + String(f.t);
      } else {
        var u = (typeof window.ictServerUnitsOf === 'function') ? (window.ictServerUnitsOf(st) || {}) : {};
        var row = u[k];
        if (row && num(row.s) !== null) return String(row.s) + ' / ' + String(num(row.n) || 50);
      }
      if (typeof window.ictGradeCache === 'function') {
        var c = window.ictGradeCache(k);
        if (c && num(c.s) !== null) return String(c.s) + ' / ' + String(num(c.n) || 50);
      }
    } catch (e) { }
    return '';
  }

  function csvCell(v) {
    var s = String(v == null ? '' : v);
    if (/[",\n\r]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  /* بيبني نص الملف كامل ويرجّعه (بنستخدمه في التنزيل وفي الاختبار) */
  /*
     بتبني الملف كله في الذاكرة: صف لكل طالب، وأعمدة الامتحانات والدروس الـ14.
     الأرقام بتتاخد من نفس مصادر اللوحة، فالملف بيطابق الشاشة.
   */
  function buildCsv() {
    var list = students();
    var les = (typeof window.ictLessonRows === 'function') ? (window.ictLessonRows() || []) : [];
    var lesByUid = {};
    les.forEach(function (r) { lesByUid[String(r.uid)] = r.lessons || []; });
    var lessonIds = [], lessonTitles = {};
    les.forEach(function (r) {
      (r.lessons || []).forEach(function (L) {
        if (!lessonTitles[L.lid]) { lessonTitles[L.lid] = L.title || L.lid; lessonIds.push(L.lid); }
      });
    });
    if (!lessonIds.length) {
      /* مفيش بيانات دروس محمّلة: أعمدة الدروس بتتكتب من المنهج لو متاح */
      try {
        var cur = (typeof window.ictCurriculum === 'function') ? window.ictCurriculum() : [];
        (cur || []).forEach(function (ch) { (ch.lessons || []).forEach(function (L) { if (!lessonTitles[L.id]) { lessonTitles[L.id] = L.title || L.id; lessonIds.push(L.id); } }); });
      } catch (e) { }
    }

    var head = ['الطالب', 'الكود'];
    EXAMS.forEach(function (e) { head.push(e[1]); });
    head.push('الدروس المكتملة');
    lessonIds.forEach(function (id) { head.push('درس ' + id + ' (صح/إجمالي)'); });

    var lines = [head.map(csvCell).join(',')];
    list.forEach(function (st) {
      var row = [st.fullName || st.username || '', st.regCode || st.username || ''];
      EXAMS.forEach(function (e) { row.push(examCell(st, e[0])); });
      var mine = lesByUid[String(st.uid)] || [];
      var done = mine.filter(function (x) { return x.done; }).length;
      row.push(mine.length ? (done + ' / ' + mine.length) : '');
      lessonIds.forEach(function (id) {
        var L = null;
        for (var i = 0; i < mine.length; i++) { if (mine[i].lid === id) { L = mine[i]; break; } }
        if (!L) { row.push(''); return; }
        if (L.scT && (L.mS || L.done)) row.push(L.scG + ' / ' + L.scT);
        else if (L.done) row.push('تم');
        else if (L.mS || L.eS) row.push('جزئي');
        else row.push('');
      });
      lines.push(row.map(csvCell).join(','));
    });
    return { csv: '\uFEFF' + lines.join('\r\n'), rows: lines.length - 1, cols: head.length, lessons: lessonIds.length };
  }
  window.ictBuildGradesCsv = buildCsv;

  /* هل بيانات الدروس/الدرجات اتحمّلت خلاص؟ (اللوحة بتحمّلها بالتدريج) */
  /* الملف جاهز لما تكون درجات الدروس (صح/إجمالي) اتحمّلت، مش بس علامة «تم» */
  function ready() {
    try {
      var les = (typeof window.ictLessonRows === 'function') ? (window.ictLessonRows() || []) : [];
      for (var i = 0; i < les.length; i++) {
        var L = les[i].lessons || [];
        for (var j = 0; j < L.length; j++) { if (L[j].scT > 0) return true; }
      }
    } catch (e) { }
    return false;
  }
  /*
     بتنزّل الملف باسم فيه التاريخ، بترميز UTF-8 مع BOM عشان يفتح في Excel عربي صح.
     لو اللوحة لسه بتحمّل، بتعيد المحاولة (tries) بدل ما تنزّل ملف فاضي.
   */
  function download(tries) {
    tries = tries || 0;
    if (!ready() && tries < 7) {
      note('بنجهّز الملف… (بنجيب درجات الدروس من قاعدة البيانات)');
      try { if (typeof window.renderTeacherDashboard === 'function') window.renderTeacherDashboard(); } catch (e) { }
      setTimeout(function () { download(tries + 1); }, 3200);
      return;
    }
    var b = buildCsv();
    var d = new Date();
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    var name = 'grades-' + d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '.csv';
    try {
      var blob = new Blob([b.csv], { type: 'text/csv;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = name; a.style.display = 'none';
      document.body.appendChild(a); a.click();
      setTimeout(function () { try { document.body.removeChild(a); URL.revokeObjectURL(url); } catch (e) { } }, 1500);
      note('تم تنزيل الملف: ' + name + ' — ' + b.rows + ' طالب، ' + b.cols + ' عمود.');
    } catch (e) {
      note('مقدرناش ننزّل الملف. جرّب من متصفح تاني.', true);
    }
  }
  window.ictDownloadGrades = download;

  function note(txt, bad) {
    var el = document.getElementById('gx-note');
    if (!el) return;
    el.textContent = txt;
    el.style.color = bad ? '#b91c1c' : '#166534';
  }

  function place() {
    if (!isTeacher()) { var o = document.getElementById('gx-bar'); if (o) o.remove(); return; }
    if (document.getElementById('gx-bar')) return;
    var host = null, card = document.getElementById('sg-card');
    if (card && card.parentElement) host = card.parentElement;
    else {
      var rc = document.getElementById('rc-list');
      if (rc && rc.parentElement) host = rc.parentElement;
    }
    if (!host) return;
    var bar = document.createElement('div');
    bar.id = 'gx-bar';
    bar.style.cssText = 'display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:12px 16px;margin-bottom:16px';
    bar.innerHTML = '<div style="font-size:12.5px;font-weight:800;color:#475569;line-height:1.8">⬇️ تصدير كل الدرجات في ملف واحد (Excel / CSV): كل الامتحانات والدروس لكل الطلاب.</div>' +
      '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button type="button" id="gx-btn" style="border:0;background:#0f766e;color:#fff;font-weight:900;font-size:13px;padding:9px 16px;border-radius:12px;cursor:pointer">⬇️ تنزيل ملف الدرجات</button><span id="gx-note" style="font-size:12px;font-weight:800"></span></div>';
    if (card && card.parentElement === host) host.insertBefore(bar, card);
    else host.insertBefore(bar, host.firstChild);
    var b = bar.querySelector('#gx-btn');
    if (b) b.onclick = download;
    try {
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) { }
    } catch (e) { }
  }

  var tries = 0;
  function hook() {
    if (typeof window.renderTeacherDashboard === 'function' && !window.renderTeacherDashboard.__gx) {
      var f = window.renderTeacherDashboard;
      window.renderTeacherDashboard = function () {
        var r = f.apply(this, arguments);
        try { setTimeout(place, 80); } catch (e) { }
        return r;
      };
      window.renderTeacherDashboard.__gx = true;
      place();
      [1200, 3000, 6000].forEach(function (ms) { setTimeout(place, ms); });
      return;
    }
    if (tries++ < 40) setTimeout(hook, 250);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook);
  else hook();
})();
