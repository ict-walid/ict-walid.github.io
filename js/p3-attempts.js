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
/* =====================================================================
   كارت «امتحانات أولى ثانوي — النماذج الخمسة» في لوحة المعلم
   ---------------------------------------------------------------------
   • فوق: درجة كل طالب مسجل في كل نموذج (بتتقرا من حسابه) وزرار «إعادة»
     بيمسح الدرجة المسجلة عشان الطالب يرجع أول محاولة جديدة تتسجل.
   • تحت: سجل المحاولات اللي جاي من السيرفر (p3log) — بيشمل الطلبة اللي
     بيحلوا من غير حساب، لأن أولى ثانوي مفتوحة لأي حد باللينك.
   قراءة بس + تصفير الدرجة. مش بيلمس أي بيانات تانية.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__awlaTeacherLoaded) return;
  window.__awlaTeacherLoaded = true;

  var MODELS = [
    { k: 'm1', n: 'نموذج 1' }, { k: 'm2', n: 'نموذج 2' }, { k: 'm3', n: 'نموذج 3' },
    { k: 'm4', n: 'نموذج 4' }, { k: 'm5', n: 'نموذج 5' }
  ];
  var MAX = 20;
  var rows = null, busy = false, err = '', at = 0;

  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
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
  function when(ts) {
    var d = new Date(Number(ts) || 0);
    if (!d.getTime()) return '—';
    try {
      var f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
      var p = {}; f.formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
      return (p.day || '') + '/' + (p.month || '') + '/' + (p.year || '') + ' ' + (p.hour || '') + ':' + (p.minute || '');
    } catch (e) {
      var q = function (n) { return (n < 10 ? '0' : '') + n; };
      return q(d.getDate()) + '/' + q(d.getMonth() + 1) + '/' + String(d.getFullYear()).slice(2) + ' ' + q(d.getHours()) + ':' + q(d.getMinutes());
    }
  }
  function fmt(x) { return String(Math.round(Number(x || 0) * 10) / 10); }
  function modelName(k) {
    for (var i = 0; i < MODELS.length; i++) if (MODELS[i].k === k) return MODELS[i].n;
    return k;
  }

  var CSS = '#awt-card{background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:16px;box-shadow:0 1px 2px rgba(0,0,0,.04);margin-bottom:16px}' +
    '#awt-card h3{font-size:18px;font-weight:800;color:#0f172a;margin:0 0 4px}' +
    '#awt-card .awt-sub{font-size:12px;color:#475569;font-weight:700;margin-bottom:10px;line-height:1.8}' +
    '#awt-card .awt-top{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;margin-bottom:10px}' +
    '#awt-card .awt-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid #e2e8f0;border-radius:12px;margin-bottom:14px}' +
    '#awt-card table{border-collapse:separate;border-spacing:0;width:100%;min-width:560px;font-size:13px}' +
    '#awt-card th,#awt-card td{padding:7px 9px;text-align:center;border-bottom:1px solid #e2e8f0;vertical-align:middle}' +
    '#awt-card th{background:#f1f5f9;color:#0f172a;font-weight:800;white-space:nowrap}' +
    '#awt-card td.awt-name{text-align:right;font-weight:800;color:#0f172a}' +
    '#awt-card .awt-sc{font-weight:800;color:#0f172a;direction:ltr;display:block}' +
    '#awt-card .awt-ok{color:#166534}#awt-card .awt-bad{color:#b91c1c}' +
    '#awt-card .awt-dash{color:#94a3b8}' +
    '#awt-card button.awt-rb{font-size:10.5px;font-weight:800;padding:2px 7px;margin-top:2px;border-radius:999px;background:#fff;color:#334155;border:1px solid #94a3b8;cursor:pointer}' +
    '#awt-card .awt-h{font-size:13.5px;font-weight:800;color:#0f172a;margin:12px 0 6px}' +
    '#awt-card .awt-msg{font-size:12px;font-weight:700;color:#475569;padding:8px;text-align:center}' +
    '#awt-card button.awt-rf{font-size:12px;font-weight:800;padding:6px 12px;border-radius:999px;background:#0f766e;color:#fff;border:0;cursor:pointer}' +
    'html.dark #awt-card{background:#1e293b;border-color:#334155}html.dark #awt-card h3,html.dark #awt-card .awt-h{color:#f1f5f9}' +
    'html.dark #awt-card .awt-sub,html.dark #awt-card .awt-msg{color:#cbd5e1}' +
    'html.dark #awt-card .awt-wrap,html.dark #awt-card th,html.dark #awt-card td{border-color:#334155}' +
    'html.dark #awt-card th{background:#0f172a;color:#f1f5f9}html.dark #awt-card td.awt-name,html.dark #awt-card .awt-sc{color:#f1f5f9}' +
    'html.dark #awt-card .awt-ok{color:#86efac}html.dark #awt-card .awt-bad{color:#fca5a5}' +
    'html.dark #awt-card button.awt-rb{background:#1e293b;color:#e2e8f0;border-color:#64748b}' +
    '@media (min-width:768px){#awt-card{padding:24px}}';

  function style() {
    if (document.getElementById('awt-style')) return;
    var st = document.createElement('style'); st.id = 'awt-style'; st.textContent = CSS; document.head.appendChild(st);
  }
  function card() {
    var c = document.getElementById('awt-card');
    if (c) return c;
    var rc = document.getElementById('rc-list');
    var host = rc ? rc.parentElement : null;
    if (!host) return null;
    c = document.createElement('div'); c.id = 'awt-card';
    var p3 = document.getElementById('p3a-card');
    if (p3 && p3.parentElement === host) host.insertBefore(c, p3.nextSibling);
    else if (rc) host.insertBefore(c, rc);
    else host.appendChild(c);
    return c;
  }

  function students() {
    try {
      var reg = (typeof window.ictRegistry === 'function') ? window.ictRegistry() : {};
      return Object.keys(reg).map(function (k) { var s = reg[k] || {}; s.__key = k; return s; })
        .filter(function (s) { return s && s.username && s.username !== 'mr_walid_preview'; });
    } catch (e) { return []; }
  }
  function gradeOf(st, k) {
    try {
      var m = st && st.cx && st.cx.awlaExams && st.cx.awlaExams[k];
      if (!m) return null;
      var s = Number(m.s);
      if (!isFinite(s)) return null;
      return s;
    } catch (e) { return null; }
  }

  function paint() {
    if (!isTeacher()) { var old = document.getElementById('awt-card'); if (old) old.remove(); return; }
    var c = card(); if (!c) return;
    style();
    var list = rows || [];
    var sts = students();
    var done = sts.filter(function (s) { return MODELS.some(function (m) { return gradeOf(s, m.k) !== null; }); });

    var h = '<h3>📝 امتحانات أولى ثانوي — النماذج الخمسة</h3>';
    h += '<div class="awt-sub">الخمسة نماذج موجودة على صفحة <b dir="ltr">/awla-thanawy.html</b>: كل نموذج 20 درجة، ساعة واحدة. ' +
      'الدرجة الأولى هي اللي بتتسجل على حساب الطالب، و«إعادة» بتمسحها عشان أول محاولة جديدة تتسجل.</div>';
    h += '<div class="awt-top"><div class="awt-sub" style="margin:0">' +
      (rows === null ? 'بنحمّل…' : ('محاولات مسجلة على السيرفر: ' + list.length)) +
      (err ? ' — <span class="awt-bad">' + (err === 'not_teacher' ? 'مش قادر أتأكد إنك مسجل دخول كمعلم.' : (err === 'net' ? 'مش قادر أوصل للسيرفر.' : 'حصل خطأ في القراءة.')) + '</span>' : '') +
      '</div><button type="button" class="awt-rf" id="awt-refresh">🔄 تحديث</button></div>';

    /* جدول الطلاب المسجلين */
    h += '<div class="awt-h">درجات الطلاب المسجلين (' + done.length + ' طالب حلّوا)</div>';
    if (!sts.length) h += '<div class="awt-msg">مفيش طلاب مسجلين على المنصة لحد الآن.</div>';
    else {
      h += '<div class="awt-wrap"><table><thead><tr><th>الطالب</th>' +
        MODELS.map(function (m) { return '<th>' + esc(m.n) + '</th>'; }).join('') + '</tr></thead><tbody>';
      sts.forEach(function (s) {
        h += '<tr><td class="awt-name">' + esc(s.fullName || s.username) + '</td>';
        MODELS.forEach(function (m) {
          var g = gradeOf(s, m.k);
          if (g === null) { h += '<td><span class="awt-dash">—</span></td>'; return; }
          var pct = Math.round(g * 100 / MAX);
          h += '<td><span class="awt-sc">' + fmt(g) + ' / ' + MAX + '</span>' +
            '<span class="awt-sc ' + (pct >= 50 ? 'awt-ok' : 'awt-bad') + '" style="font-size:11px">' + pct + '%</span>' +
            '<button type="button" class="awt-rb" data-awt-reset="' + esc(m.k) + '" data-awt-uid="' + esc(s.uid || s.__key) + '">🔄 إعادة</button></td>';
        });
        h += '</tr>';
      });
      h += '</tbody></table></div>';
    }

    /* سجل المحاولات من السيرفر */
    h += '<div class="awt-h">آخر المحاولات (من السيرفر — بتشمل اللي بيحلوا من غير حساب)</div>';
    if (!list.length) h += '<div class="awt-msg">لسه مفيش محاولات مسجلة.</div>';
    else {
      h += '<div class="awt-wrap"><table><thead><tr><th>الاسم</th><th>الجهاز</th><th>النموذج</th><th>الدرجة</th><th>الوقت</th></tr></thead><tbody>';
      list.slice(0, 60).forEach(function (r) {
        var pct = r.t ? Math.round(Number(r.r) * 100 / Number(r.t)) : 0;
        h += '<tr><td class="awt-name">' + (r.n ? esc(r.n) : '<span class="awt-dash">من غير اسم</span>') + '</td>' +
          '<td dir="ltr" style="font-family:monospace;font-size:11px;color:#475569">#' + esc(r.d || '—') + '</td>' +
          '<td>' + esc(modelName(String(r.q || '').replace('awla-', ''))) + '</td>' +
          '<td><span class="awt-sc">' + esc(r.r) + ' / ' + esc(r.t) + '</span><span class="awt-sc ' + (pct >= 50 ? 'awt-ok' : 'awt-bad') + '" style="font-size:11px">' + pct + '%</span></td>' +
          '<td style="font-size:12px;color:#475569;white-space:nowrap">' + when(r.at) + '</td></tr>';
      });
      h += '</tbody></table></div>';
    }
    c.innerHTML = h;

    var b = c.querySelector('#awt-refresh');
    if (b) b.onclick = function () { load(true); };
    Array.prototype.forEach.call(c.querySelectorAll('button[data-awt-reset]'), function (bt) {
      bt.onclick = function () { reset(bt.getAttribute('data-awt-uid'), bt.getAttribute('data-awt-reset')); };
    });
  }

  function reset(uid, key) {
    if (!uid || !key) return;
    var cs = window.cloudStore;
    if (!cs || !cs.ready || !cs.db || !cs.auth || !cs.auth.currentUser) { alert('مش قادر أوصل للسيرفر.'); return; }
    if (!confirm('تصفير درجة ' + modelName(key) + ' لهذا الطالب؟ أول محاولة جديدة هي اللي هتتسجل.')) return;
    var w = {};
    w['cx.awlaExams.' + key] = { reset: Date.now() };
    cs.updateDoc(cs.doc(cs.db, 'artifacts', cs.appId, 'public', 'data', 'students', uid), w)
      .then(function () { paint(); })
      .catch(function () { alert('مش قادر أصفّر الدرجة. جرّب تاني.'); });
  }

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
      if (j && j.ok) {
        var all = j.rows || [];
        rows = all.filter(function (r) { return String(r.q || '').indexOf('awla-') === 0; });
        at = Date.now();
      } else { rows = rows || []; err = (j && j.error) || 'bad'; }
    }).catch(function () { rows = rows || []; err = 'net'; }).then(function () { busy = false; paint(); });
  }

  var tries = 0;
  function hook() {
    if (typeof window.renderTeacherDashboard === 'function' && !window.renderTeacherDashboard.__awt) {
      var f = window.renderTeacherDashboard;
      window.renderTeacherDashboard = function () {
        var r = f.apply(this, arguments);
        try { setTimeout(function () { load(false); }, 90); } catch (e) { }
        return r;
      };
      window.renderTeacherDashboard.__awt = true;
      load(false);
      [1200, 3000, 6000, 12000].forEach(function (ms) { setTimeout(function () { if (!document.getElementById('awt-card')) load(false); }, ms); });
      return;
    }
    if (tries++ < 40) setTimeout(hook, 250);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook);
  else hook();
  window.ictAwlaAttemptsRefresh = function () { load(true); };
})();
