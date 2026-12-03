/* تسجيل درجات الاختبارات (شامل 1-4 + شامل الترم + النهائي) بإجاباتها، وعرضها للمعلم مع التحقق من تطابقها */
(function () {
  'use strict';
  var NAMES = { '1': 'شامل 1', '2': 'شامل 2', '3': 'شامل 3', '4': 'شامل 4', 'term': 'شامل الترم', 'final': 'النهائي' };
  var ORDER = ['1', '2', '3', '4', 'term', 'final'];

  function isStudent() {
    try {
      var u = appState.currentUser;
      return !!(u && !appState.isTeacherMode && u.username !== 'mr_walid_preview');
    } catch (e) { return false; }
  }

  /* ---------- جهة الطالب: حفظ الإجابات والدرجة ---------- */
  function logUnit(u) {
    try {
      if (!isStudent() || window.__ictRestoring) return;
      var ex = window.__t1ex && window.__t1ex[u];
      if (!ex || !ex.finished) return;
      var list = [], res = {}, ans = {}, score = 0;
      ex.list.forEach(function (it, i) {
        var idx = T1_ASSESS[it.lid].indexOf(it.x);
        var r = ex.res[it.id];
        if (it.type === 'mcq') {
          list.push('m:' + it.lid + ':' + idx);
          if (r && typeof r.picked === 'number') res[i] = r.picked;
          if (r && r.ok) score++;
        } else {
          list.push('e:' + it.lid + ':' + idx);
          var ta = document.getElementById(it.id + '-ta');
          var v = ta ? ta.value : ((ex.ans && ex.ans[i]) || '');
          if (v) ans[i] = String(v).slice(0, 1500);
          if (r && r.ok) score++;
        }
      });
      var cu = appState.currentUser;
      var logs = Object.assign({}, cu.examLog || {});
      var scores = Object.assign({}, cu.examScores || {});
      var mk = ex.marks || null;
      logs[u] = { t: Date.now(), list: list, res: res, ans: ans, ver: mk ? 2 : 1 };
      scores[u] = mk ? { s: mk.total, n: 50, t: Date.now(), ver: 2 } : { s: score, n: ex.list.length, t: Date.now() };
      cu.examLog = logs; cu.examScores = scores;
      saveState();
    } catch (e) {}
  }

  function wrapUnit() {
    var f = window.examFinish;
    if (typeof f !== 'function' || f.__sg) return;
    window.examFinish = function (u) {
      var replayOnly = !!window.__ictReplayFinish; window.__ictReplayFinish = false; /* عرض نتيجة امتحان متسلَّم بعد ريفرش: لا يعيد تسجيل الدرجة */
      var r = f.apply(this, arguments);
      if (r && typeof r.then === 'function') return r.then(function (v) { if (!replayOnly) logUnit(u); return v; });
      if (!replayOnly) logUnit(u);
      return r;
    };
    window.examFinish.__sg = true;
  }

  function wrapFinal() {
    var f = window.gradeFinalExam;
    if (typeof f !== 'function' || f.__sg) return;
    window.gradeFinalExam = function () {
      var r = f.apply(this, arguments);
      try {
        var box = document.getElementById('exam-results-container');
        if (isStudent() && box && !box.classList.contains('hidden')) {
          var cu = appState.currentUser;
          var logs = Object.assign({}, cu.examLog || {});
          logs['final'] = { t: Date.now(), a: Object.assign({}, appState.examAnswers) };
          cu.examLog = logs;
          saveState();
        }
      } catch (e) {}
      return r;
    };
    window.gradeFinalExam.__sg = true;
  }

  /* ---------- جهة المعلم: إعادة حساب الدرجة ومقارنتها ---------- */
  function recomputeUnit(log) {
    var s = 0, n = log.list.length;
    if (log.ver === 2) {
      var mt = 0, mc = 0, esum = 0, et = 0;
      for (var i2 = 0; i2 < n; i2++) {
        var r2 = log.list[i2]; if (typeof r2 === 'string') r2 = r2.split(':');
        var arr2 = T1_ASSESS[r2[1]], x2 = arr2 && arr2[r2[2]];
        if (!x2) return null;
        if (r2[0] === 'm') { mt++; var p2 = log.res ? log.res[i2] : undefined; if (typeof p2 === 'number' && x2.mcq && p2 === x2.mcq.correct) mc++; }
        else { et++; var a2 = log.ans ? log.ans[i2] : ''; if (a2 && typeof essayGrade === 'function') esum += essayGrade(r2[1], x2, a2).score; }
      }
      s = Math.round(((mt ? mc * 25 / mt : 0) + (et ? esum * 25 / et : 0)) * 100) / 100;
      return { s: s, n: 50 };
    }
    for (var i = 0; i < n; i++) {
      var r = log.list[i]; if (typeof r === 'string') r = r.split(':');
      var arr = T1_ASSESS[r[1]], x = arr && arr[r[2]];
      if (!x) return null;
      if (r[0] === 'm') {
        var p = log.res ? log.res[i] : undefined;
        if (typeof p === 'number' && x.mcq && p === x.mcq.correct) s++;
      } else {
        var a = log.ans ? log.ans[i] : '';
        if (a && t1Grade(a, x.a).ok) s++;
      }
    }
    return { s: s, n: n };
  }

  function recomputeFinal(log) {
    var c = 0, n = FINAL_EXAM_QUESTIONS.length;
    FINAL_EXAM_QUESTIONS.forEach(function (q) { if (log.a && log.a[q.id] === q.correct) c++; });
    return { s: c, n: n, pct: Math.round(c / n * 100) };
  }

  function chip(text, kind, title) {
    var st = 'display:inline-block;padding:2px 9px;border-radius:999px;font-size:11px;font-weight:800;margin:2px 0 2px 6px;';
    if (kind === 'bad') st += 'background:#fee2e2;color:#b91c1c;border:1px solid #ef4444;';
    else if (kind === 'na') st += 'background:#f1f5f9;color:#475569;border:1px solid #cbd5e1;';
    else st += 'background:#dcfce7;color:#166534;border:1px solid #86efac;';
    return '<span style="' + st + '" title="' + (title || '') + '">' + text + '</span>';
  }

  function rbtn(uid, k) {
    return '<button type="button" data-sg-reset="' + k + '" data-sg-uid="' + uid + '" style="font-size:11px;font-weight:800;padding:2px 8px;margin:2px 0 2px 8px;border-radius:999px;background:#fff;color:#334155;border:1px solid #94a3b8;cursor:pointer;">🔄 إعادة</button>';
  }

  function chipFor(st, k) {
    if (k === 'final') {
      var has = st.examScore !== null && st.examScore !== undefined;
      if (!has) return '';
      var cnt = st.examCorrectCount || 0;
      var lg = st.examLog && st.examLog['final'];
      if (lg && lg.reset) lg = null;
      if (!lg) return chip(NAMES[k] + ': ' + cnt + '/20 (غير قابل للتحقق)', 'na', 'درجة قديمة بدون إجابات محفوظة');
      var rc = recomputeFinal(lg);
      if (rc.s !== cnt || rc.pct !== st.examScore) return chip('⚠ ' + NAMES[k] + ': المسجلة ' + cnt + '/20 والحقيقية ' + rc.s + '/20 — الدرجة مش مطابقة', 'bad');
      return chip(NAMES[k] + ': ' + cnt + '/20', 'ok');
    }
    var sc = st.examScores && st.examScores[k], log = st.examLog && st.examLog[k];
    if (sc && sc.reset) sc = null;
    if (log && log.reset) log = null;
    if (!sc && !log) return '';
    if (!sc || !log || !Array.isArray(log.list)) return chip('⚠ ' + NAMES[k] + ': بيانات ناقصة — الدرجة مش مطابقة', 'bad');
    var rcu = recomputeUnit(log);
    if (!rcu) return chip(NAMES[k] + ': ' + sc.s + '/' + sc.n + ' (غير قابل للتحقق)', 'na', 'تغيّرت بيانات الأسئلة');
    if (rcu.s !== sc.s || rcu.n !== sc.n) return chip('⚠ ' + NAMES[k] + ': المسجلة ' + sc.s + '/' + sc.n + ' والحقيقية ' + rcu.s + '/' + rcu.n + ' — الدرجة مش مطابقة', 'bad');
    return chip(NAMES[k] + ': ' + sc.s + '/' + sc.n, 'ok');
  }

  /* خلية الجدول: {k: ok|bad|na, a: السطر الرئيسي, b: سطر ثانوي} أو null */
  function cellFor(st, k) {
    if (k === 'final') {
      var has = st.examScore !== null && st.examScore !== undefined;
      if (!has) return null;
      var cnt = st.examCorrectCount || 0;
      var lg = st.examLog && st.examLog['final'];
      if (lg && lg.reset) lg = null;
      if (!lg) return { k: 'na', a: cnt + '/20', b: 'غير قابل للتحقق' };
      var rc = recomputeFinal(lg);
      if (rc.s !== cnt || rc.pct !== st.examScore) return { k: 'bad', a: '⚠ ' + cnt + '/20', b: 'الحقيقية ' + rc.s + '/20 — الدرجة مش مطابقة' };
      return { k: 'ok', a: cnt + '/20', b: '' };
    }
    var sc = st.examScores && st.examScores[k], log = st.examLog && st.examLog[k];
    if (sc && sc.reset) sc = null;
    if (log && log.reset) log = null;
    if (!sc && !log) return null;
    if (!sc || !log || !Array.isArray(log.list)) return { k: 'bad', a: '⚠ بيانات ناقصة', b: 'الدرجة مش مطابقة' };
    var rcu = recomputeUnit(log);
    if (!rcu) return { k: 'na', a: sc.s + '/' + sc.n, b: 'غير قابل للتحقق' };
    if (rcu.s !== sc.s || rcu.n !== sc.n) return { k: 'bad', a: '⚠ ' + sc.s + '/' + sc.n, b: 'الحقيقية ' + rcu.s + '/' + rcu.n + ' — الدرجة مش مطابقة' };
    return { k: 'ok', a: sc.s + '/' + sc.n, b: '' };
  }

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  var CSS = '#sg-card{background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:16px;box-shadow:0 1px 2px rgba(0,0,0,.04);margin-bottom:16px}' +
    '#sg-card h3{font-size:18px;font-weight:800;color:#0f172a;margin:0 0 4px}' +
    '#sg-card .sg-sub{font-size:12px;color:#475569;font-weight:700;margin-bottom:10px}' +
    '#sg-card .sg-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid #e2e8f0;border-radius:12px}' +
    '#sg-card table{border-collapse:separate;border-spacing:0;width:100%;min-width:680px;font-size:13px}' +
    '#sg-card th,#sg-card td{padding:8px 10px;text-align:center;border-bottom:1px solid #e2e8f0;vertical-align:middle}' +
    '#sg-card th{background:#f1f5f9;color:#0f172a;font-weight:800;white-space:nowrap;position:sticky;top:0}' +
    '#sg-card td.sg-name,#sg-card th.sg-name{text-align:right;min-width:150px;position:sticky;right:0;background:#fff;z-index:1;border-left:1px solid #e2e8f0}' +
    '#sg-card th.sg-name{background:#f1f5f9;z-index:2}' +
    '#sg-card .sg-n{font-weight:800;color:#0f172a}#sg-card .sg-c{font-size:11px;color:#475569;direction:ltr;display:block;font-family:monospace}' +
    '#sg-card .sg-ok{color:#166534;font-weight:800}' +
    '#sg-card td.sg-bad{background:#fee2e2}#sg-card .sg-bad .sg-a{color:#b91c1c;font-weight:800}#sg-card .sg-bad .sg-b{color:#b91c1c;font-size:11px;font-weight:700}' +
    '#sg-card td.sg-na{background:#f8fafc}#sg-card .sg-na .sg-a{color:#475569;font-weight:800}#sg-card .sg-na .sg-b{color:#64748b;font-size:11px}' +
    '#sg-card .sg-dash{color:#94a3b8}' +
    '#sg-card button.sg-rb{display:block;margin:4px auto 0;font-size:11px;font-weight:800;padding:2px 8px;border-radius:999px;background:#fff;color:#334155;border:1px solid #94a3b8;cursor:pointer}' +
    'html.dark #sg-card{background:#1e293b;border-color:#334155}html.dark #sg-card h3{color:#f1f5f9}html.dark #sg-card .sg-sub,html.dark #sg-card .sg-c{color:#cbd5e1}' +
    'html.dark #sg-card .sg-wrap,html.dark #sg-card th,html.dark #sg-card td{border-color:#334155}html.dark #sg-card th{background:#0f172a;color:#f1f5f9}' +
    'html.dark #sg-card td.sg-name{background:#1e293b}html.dark #sg-card th.sg-name{background:#0f172a}html.dark #sg-card .sg-n{color:#f1f5f9}' +
    'html.dark #sg-card .sg-ok{color:#86efac}html.dark #sg-card td.sg-bad{background:#450a0a}html.dark #sg-card .sg-bad .sg-a,html.dark #sg-card .sg-bad .sg-b{color:#fca5a5}' +
    'html.dark #sg-card td.sg-na{background:#0f172a}html.dark #sg-card button.sg-rb{background:#1e293b;color:#e2e8f0;border-color:#64748b}' +
    '@media (min-width:768px){#sg-card{padding:24px}#sg-card table{font-size:14px;min-width:0}}';

  function renderTable() {
    try {
      var rc = document.getElementById('rc-list');
      if (!rc || typeof studentsRegistry === 'undefined') return;
      var codes = rc.parentElement;
      if (!codes || !codes.parentElement) return;
      if (!document.getElementById('sg-style')) {
        var stl = document.createElement('style'); stl.id = 'sg-style'; stl.textContent = CSS; document.head.appendChild(stl);
      }
      var card = document.getElementById('sg-card');
      if (!card) {
        card = document.createElement('div'); card.id = 'sg-card';
        card.addEventListener('click', function (ev) {
          var bt = ev.target && ev.target.closest && ev.target.closest('button[data-sg-reset]');
          if (bt) teacherReset(bt.getAttribute('data-sg-uid'), bt.getAttribute('data-sg-reset'));
        });
      }
      if (card.parentElement !== codes.parentElement || card.nextSibling !== codes) codes.parentElement.insertBefore(card, codes);
      var rows = [];
      Object.keys(studentsRegistry).forEach(function (uid) {
        var st = studentsRegistry[uid]; if (!st) return;
        var cells = ORDER.map(function (k) { try { return cellFor(st, k); } catch (e) { return null; } });
        if (!cells.some(function (c) { return c; })) return;
        rows.push({ uid: st.uid || uid, st: st, cells: cells });
      });
      rows.sort(function (a, b) { return String(a.st.fullName || a.st.username).localeCompare(String(b.st.fullName || b.st.username), 'ar'); });
      var html = '<h3>📊 درجات الطلاب في الامتحانات</h3><div class="sg-sub">' + (rows.length ? ('عدد الطلاب الذين امتحنوا: ' + rows.length + ' — الأحمر = الدرجة اتعدلت ومش مطابقة لإجاباته') : 'لم يمتحن أي طالب بعد. تظهر هنا درجة كل طالب بعد ما يخلص الامتحان.') + '</div>';
      if (rows.length) {
        html += '<div class="sg-wrap"><table><thead><tr><th class="sg-name">الطالب</th>' + ORDER.map(function (k) { return '<th>' + NAMES[k] + '</th>'; }).join('') + '</tr></thead><tbody>';
        rows.forEach(function (r) {
          html += '<tr><td class="sg-name"><span class="sg-n">' + esc(r.st.fullName || r.st.username) + '</span><span class="sg-c">' + esc(r.st.regCode || r.st.username || '') + '</span></td>';
          r.cells.forEach(function (c, i) {
            var k = ORDER[i];
            if (!c) { html += '<td><span class="sg-dash">—</span></td>'; return; }
            html += '<td class="sg-' + c.k + '"><div class="' + (c.k === 'ok' ? 'sg-ok' : 'sg-a') + '">' + esc(c.a) + '</div>' + (c.b ? '<div class="sg-b">' + esc(c.b) + '</div>' : '') +
              '<button type="button" class="sg-rb" data-sg-reset="' + k + '" data-sg-uid="' + esc(r.uid) + '">🔄 إعادة</button></td>';
          });
          html += '</tr>';
        });
        html += '</tbody></table></div>';
      }
      card.innerHTML = html;
    } catch (e) {}
  }

  function studentChips(st) {
    var out = [], uid = st.uid || '';
    ORDER.forEach(function (k) {
      try { var c = chipFor(st, k); if (c) out.push(c + rbtn(uid, k)); } catch (e) {}
    });
    return out.join('');
  }

  /* تصفير درجة امتحان لطالب (للمعلم فقط) */
  function teacherReset(uid, k) {
    try {
      var st = studentsRegistry[uid];
      if (!st || !appState.isTeacherMode) return;
      var nm = st.fullName || st.username || '';
      if (!window.confirm('تصفير درجة «' + NAMES[k] + '» للطالب ' + nm + '؟\nهتتمسح الدرجة والإجابات المحفوظة ويقدر يحل الامتحان من جديد.')) return;
      var cs = window.cloudStore;
      if (!cs || !cs.ready || !cs.db) { alert('تعذر الاتصال بالسحابة. حاول مرة أخرى.'); return; }
      var ts = Date.now(), upd = { updatedAt: ts };
      upd['examLog.' + k] = { reset: ts };
      if (k === 'final') { upd.examScore = null; upd.examCorrectCount = null; }
      else {
        upd['examScores.' + k] = { reset: ts };
        upd['cx.exams.' + k] = { t: ts, finished: true, res: {}, ans: {}, list: [] };
      }
      var ref = cs.doc(cs.db, 'artifacts', cs.appId, 'public', 'data', 'students', uid);
      cs.updateDoc(ref, upd).then(function () {
        try {
          var cur = studentsRegistry[uid];
          if (cur) {
            cur.examLog = Object.assign({}, cur.examLog || {}); cur.examLog[k] = { reset: ts };
            if (k === 'final') { cur.examScore = null; cur.examCorrectCount = null; }
            else { cur.examScores = Object.assign({}, cur.examScores || {}); cur.examScores[k] = { reset: ts }; }
          }
          renderTeacherDashboard();
        } catch (e) {}
      }).catch(function () { alert('تعذر التصفير الآن. حاول مرة أخرى.'); });
    } catch (e) {}
  }

  /* ---------- جهة الطالب: استقبال التصفير فورًا (حتى لا يعيد جهازه كتابة الدرجة القديمة) ---------- */
  var watchedUid = null;
  function clearLocal(k, ts) {
    try { if (window.__t1ex) delete window.__t1ex[k]; } catch (e) {}
    try {
      var cu = appState.currentUser, key = 'ict_exam_v1_' + String(cu.uid || cu.username);
      var o = JSON.parse(localStorage.getItem(key) || '{}') || {};
      if (o[k]) { delete o[k]; localStorage.setItem(key, JSON.stringify(o)); }
    } catch (e) {}
    try {
      var cx = appState.currentUser.cx;
      if (cx && cx.exams && cx.exams[k]) cx.exams[k] = { t: ts, finished: true, res: {}, ans: {}, list: [] };
    } catch (e) {}
  }
  function applyRemote(d) {
    try {
      var cu = appState.currentUser;
      if (!cu || appState.isTeacherMode || String(cu.uid) !== String(d.uid)) return;
      var changed = false;
      ORDER.forEach(function (k) {
        var rl = d.examLog && d.examLog[k];
        if (!rl || !rl.reset) return;
        var ll = cu.examLog && cu.examLog[k];
        if (k === 'final') {
          var newer = ll && !ll.reset && (ll.t || 0) >= rl.reset;
          if (!newer && (d.examScore === null || d.examScore === undefined) && appState.examScore !== null && appState.examScore !== undefined) {
            appState.examScore = null; appState.examCorrectCount = null; cu.examScore = null; cu.examCorrectCount = null;
            cu.examLog = Object.assign({}, cu.examLog || {}); cu.examLog['final'] = rl; changed = true;
          }
        } else if (ll && !ll.reset && (ll.t || 0) < rl.reset) {
          cu.examLog = Object.assign({}, cu.examLog || {}); cu.examLog[k] = rl;
          cu.examScores = Object.assign({}, cu.examScores || {}); cu.examScores[k] = (d.examScores && d.examScores[k]) || { reset: rl.reset };
          clearLocal(k, rl.reset); changed = true;
        }
      });
      if (changed && typeof updateProgressUI === 'function') updateProgressUI();
    } catch (e) {}
  }
  function watchSelf() {
    try {
      if (!isStudent()) return;
      var cs = window.cloudStore;
      if (!cs || !cs.ready || !cs.db || !cs.auth || !cs.auth.currentUser) return;
      var uid = cs.auth.currentUser.uid;
      if (watchedUid === uid) return;
      watchedUid = uid;
      var ref = cs.doc(cs.db, 'artifacts', cs.appId, 'public', 'data', 'students', uid);
      cs.onSnapshot(ref, function (snap) {
        try { if (snap.exists() && !snap.metadata.hasPendingWrites) applyRemote(snap.data()); } catch (e) {}
      }, function () {});
    } catch (e) {}
  }
  setInterval(watchSelf, 4000);

  function decorate() {
    try {
      var list = document.getElementById('td-students-list');
      if (!list || typeof studentsRegistry === 'undefined') return;
      Array.prototype.forEach.call(list.children, function (card) {
        if (card.getAttribute('data-sg') === '1') return;
        var btn = card.querySelector('button[onclick^="deleteStudentAccount"]');
        if (!btn) return;
        var m = /deleteStudentAccount\('([^']*)'\)/.exec(btn.getAttribute('onclick') || '');
        var st = m && studentsRegistry[m[1]];
        if (!st) return;
        var html = studentChips(st);
        if (!html) return;
        var host = card.querySelector('.space-y-1') || card;
        var row = document.createElement('div');
        row.className = 'sg-scores';
        row.style.cssText = 'margin-top:4px;line-height:1.9;';
        row.innerHTML = html;
        Array.prototype.forEach.call(row.querySelectorAll('button[data-sg-reset]'), function (bt) {
          bt.addEventListener('click', function () { teacherReset(bt.getAttribute('data-sg-uid'), bt.getAttribute('data-sg-reset')); });
        });
        host.appendChild(row);
        card.setAttribute('data-sg', '1');
      });
    } catch (e) {}
  }

  function wrapDash() {
    var f = window.renderTeacherDashboard;
    if (typeof f !== 'function' || f.__sg) return;
    window.renderTeacherDashboard = function () {
      var r = f.apply(this, arguments);
      renderTable();
      return r;
    };
    window.renderTeacherDashboard.__sg = true;
  }

  wrapUnit(); wrapFinal(); wrapDash();
})();
