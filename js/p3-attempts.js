/* =====================================================================
   كارت «محاولات امتحان تالتة إعدادي» في لوحة المعلم
   ---------------------------------------------------------------------
   قسم تالتة إعدادي مفتوح للجميع من غير تسجيل، فالسيرفر بيسجّل كل محاولة
   امتحان شامل: الاسم لو الطالب كتبه، أو آخر حروف رقم الجهاز، والدرجة والوقت.
   الكارت ده بيقرا السجل من السيرفر (الأمر teacher.p3attempts) ويعرضه
   للمعلم بس. قراءة بس — مفيش أي كتابة أو تغيير في بيانات الطلاب.
   لو السجل فاضي بيقول كده، ولو السيرفر مش راضي بيرجّع رسالة واضحة.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__p3attLoaded) return; window.__p3attLoaded = true;

  var rows = null, busy = false, err = '', at = 0;

  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  /* المعلم بيتعرف عليه من اللوحة نفسها: زرار العلم مش دايماً مضبوط في صفحة teacher.html،
     فبنسأل: فيه لوحة طلاب ظاهرة على الصفحة؟ (نفس العناصر اللي بيعتمد عليها باقي كروت اللوحة) */
  function isTeacher() {
    try {
      if (window.appState && appState.isTeacherMode) return true;
      var el = document.getElementById('td-students-list');
      if (el) {
        var r = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
        if (!r || r.width > 0 || r.height > 0) return true;
      }
      if (document.getElementById('rc-list')) return true;
      return false;
    } catch (e) { return false; }
  }
  /* التاريخ بأرقام إنجليزية زي باقي المنصة */
  function when(ts) {
    var d = new Date(Number(ts) || 0);
    if (!d.getTime()) return '—';
    try {
      var p2 = function (n) { return (n < 10 ? '0' : '') + n; };
      var q = new Date(d.getTime() + 0); /* توقيت القاهرة */
      var f = null;
      try {
        f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
      } catch (e) { f = null; }
      if (f) {
        var parts = {};
        f.formatToParts(d).forEach(function (x) { parts[x.type] = x.value; });
        return (parts.day || '') + '/' + (parts.month || '') + '/' + (parts.year || '') + ' ' + (parts.hour || '') + ':' + (parts.minute || '');
      }
      return p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + '/' + String(d.getFullYear()).slice(2) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes());
    } catch (e) {
      var p = function (n) { return (n < 10 ? '0' : '') + n; };
      return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + String(d.getFullYear()).slice(2) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
    }
  }
  function pct(r, t) { var n = Number(t) || 0; return n ? Math.round((Number(r) || 0) * 100 / n) : 0; }

  var CSS = '#p3a-card{background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:16px;box-shadow:0 1px 2px rgba(0,0,0,.04);margin-bottom:16px}' +
    '#p3a-card h3{font-size:18px;font-weight:800;color:#0f172a;margin:0 0 4px}' +
    '#p3a-card .p3a-sub{font-size:12px;color:#475569;font-weight:700;margin-bottom:10px;line-height:1.8}' +
    '#p3a-card .p3a-top{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;margin-bottom:10px}' +
    '#p3a-card .p3a-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid #e2e8f0;border-radius:12px}' +
    '#p3a-card table{border-collapse:separate;border-spacing:0;width:100%;min-width:520px;font-size:13px}' +
    '#p3a-card th,#p3a-card td{padding:8px 10px;text-align:center;border-bottom:1px solid #e2e8f0;vertical-align:middle}' +
    '#p3a-card th{background:#f1f5f9;color:#0f172a;font-weight:800;white-space:nowrap}' +
    '#p3a-card td.p3a-name{text-align:right;font-weight:800;color:#0f172a}' +
    '#p3a-card td.p3a-dev{font-family:monospace;direction:ltr;font-size:11px;color:#475569}' +
    '#p3a-card .p3a-sc{font-weight:800;color:#0f172a}' +
    '#p3a-card .p3a-pc{font-size:11px;color:#475569;display:block}' +
    '#p3a-card .p3a-ok{color:#166534}#p3a-card .p3a-bad{color:#b91c1c}' +
    '#p3a-card button.p3a-rf{font-size:12px;font-weight:800;padding:6px 12px;border-radius:999px;background:#0f766e;color:#fff;border:0;cursor:pointer}' +
    '#p3a-card .p3a-msg{font-size:12px;font-weight:700;color:#475569;padding:10px;text-align:center}' +
    'html.dark #p3a-card{background:#1e293b;border-color:#334155}html.dark #p3a-card h3{color:#f1f5f9}' +
    'html.dark #p3a-card .p3a-sub,html.dark #p3a-card .p3a-msg,html.dark #p3a-card .p3a-dev{color:#cbd5e1}' +
    'html.dark #p3a-card .p3a-wrap,html.dark #p3a-card th,html.dark #p3a-card td{border-color:#334155}' +
    'html.dark #p3a-card th{background:#0f172a;color:#f1f5f9}html.dark #p3a-card td.p3a-name{color:#f1f5f9}' +
    'html.dark #p3a-card .p3a-sc{color:#f1f5f9}html.dark #p3a-card .p3a-ok{color:#86efac}html.dark #p3a-card .p3a-bad{color:#fca5a5}' +
    '@media (min-width:768px){#p3a-card{padding:24px}}';

  function style() {
    if (document.getElementById('p3a-style')) return;
    var st = document.createElement('style'); st.id = 'p3a-style'; st.textContent = CSS; document.head.appendChild(st);
  }

  function card() {
    var c = document.getElementById('p3a-card');
    if (c) return c;
    var rc = document.getElementById('rc-list');
    var host = rc ? rc.parentElement : null;
    if (!host) return null;
    c = document.createElement('div'); c.id = 'p3a-card';
    var sg = document.getElementById('sg-card');
    if (sg && sg.parentElement === host) host.insertBefore(c, sg.nextSibling);
    else if (rc) host.insertBefore(c, rc);
    else host.appendChild(c);
    return c;
  }

  /*
     بترسم الكارت في لوحة المعلم وتعرض آخر المحاولات. لو مفيش محاولات بتقول كده بصراحة،
     ولو السيرفر رفض بتظهر رسالة الخطأ بدل جدول فاضي.
   */
  function paint() {
    if (!isTeacher()) { var old = document.getElementById('p3a-card'); if (old) old.remove(); return; }
    var c = card(); if (!c) return;
    style();
    var list = rows || [];
    /* __p3aFilter: استبعاد صفوف امتحانات أولى ثانوي (q يبدأ بـawla-) من العرض فقط — من غير حذف أي صف */
    try { list = list.filter(function (r) { return String((r && r.q) || "").slice(0, 5) !== "awla-"; }); } catch (eF) { }
    var html = '<h3>🧪 محاولات امتحان تالتة إعدادي</h3>';
    html += '<div class="p3a-sub">كل محاولة امتحان شامل في قسم تالتة إعدادي بتتسجل هنا: الاسم لو الطالب كتبه، أو رقم الجهاز، والدرجة والوقت. القسم فاضل مفتوح من غير تسجيل.</div>';
    html += '<div class="p3a-top"><div class="p3a-sub" style="margin:0">' +
      (rows === null ? 'بنحمّل…' : (list.length ? ('عدد المحاولات المسجلة: ' + list.length + (list.length >= 500 ? ' (بيتعرض آخر 500)' : '')) : 'لسه مفيش محاولات مسجلة.')) +
      (err ? ' — <span class="p3a-bad">' + (err === 'not_teacher' ? 'مش قادر أتأكد إنك مسجل دخول كمعلم.' : (err === 'net' ? 'مش قادر أوصل للسيرفر.' : 'حصل خطأ في القراءة.')) + '</span>' : '') +
      '</div><button type="button" class="p3a-rf" id="p3a-refresh">🔄 تحديث</button></div>';
    if (list.length) {
      html += '<div class="p3a-wrap"><table><thead><tr><th>الطالب</th><th>الجهاز</th><th>الدرجة</th><th>الوقت</th></tr></thead><tbody>';
      list.forEach(function (r) {
        var p = pct(r.r, r.t);
        html += '<tr><td class="p3a-name">' + (r.n ? esc(r.n) : '<span style="color:#94a3b8">من غير اسم</span>') + '</td>' +
          '<td class="p3a-dev">#' + esc(r.d || '—') + '</td>' +
          '<td><span class="p3a-sc" dir="ltr">' + esc(r.r) + ' / ' + esc(r.t) + '</span><span class="p3a-pc ' + (p >= 50 ? 'p3a-ok' : 'p3a-bad') + '">' + p + '%</span></td>' +
          '<td style="font-size:12px;color:#475569;white-space:nowrap">' + when(r.at) + '</td></tr>';
      });
      html += '</tbody></table></div>';
    }
    c.innerHTML = html;
    var b = c.querySelector('#p3a-refresh');
    if (b) b.onclick = function () { load(true); };
  }

  /*
     بتجيب سجل المحاولات من السيرفر (teacher.p3attempts). بتحمّل مرة واحدة،
     وبتحدّث نفسها كل شوية (force = تحديث فوري).
   */
  function load(force) {
    if (!isTeacher()) return;
    if (busy) return;
    if (!force && rows && (Date.now() - at) < 60000) { paint(); return; }
    var url = String(window.SERVER_URL || '').replace(/\/+$/, '');
    var cs = window.cloudStore, cu = cs && cs.auth && cs.auth.currentUser;
    if (!url || !cu) { rows = rows || []; err = 'net'; paint(); return; }
    busy = true; err = '';
    paint();
    cu.getIdToken().then(function (tk) {
      if (!tk) throw new Error('no token');
      return fetch(url, {
        method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify({ action: 'teacher.p3attempts', token: tk }), redirect: 'follow'
      }).then(function (r) { return r.json(); });
    }).then(function (j) {
      if (j && j.ok) { rows = j.rows || []; at = Date.now(); }
      else { rows = rows || []; err = (j && j.error) || 'bad'; }
    }).catch(function () { rows = rows || []; err = 'net'; }).then(function () { busy = false; paint(); });
  }

  /* اللوحة بتترسم من أكتر من مكان، فبنربط نفسنا برسمها وبعدين نضيف الكارت */
  var tries = 0;
  function hook() {
    if (typeof window.renderTeacherDashboard === 'function' && !window.renderTeacherDashboard.__p3a) {
      var f = window.renderTeacherDashboard;
      window.renderTeacherDashboard = function () {
        var r = f.apply(this, arguments);
        try { setTimeout(function () { load(false); }, 60); } catch (e) { }
        return r;
      };
      window.renderTeacherDashboard.__p3a = true;
      load(false);
      /* اللوحة بتبني عناصرها بعد التحميل، فبنعيد المحاولة كام مرة لحد ما الكارت يظهر */
      [1200, 3000, 6000, 12000].forEach(function (ms) { setTimeout(function () { if (!document.getElementById('p3a-card')) load(false); }, ms); });
      return;
    }
    if (tries++ < 40) setTimeout(hook, 250);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook);
  else hook();
  window.ictP3AttemptsRefresh = function () { load(true); };
})();
