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
          list.push(['m', it.lid, idx]);
          if (r && typeof r.picked === 'number') res[i] = r.picked;
          if (r && r.ok) score++;
        } else {
          list.push(['e', it.lid, idx]);
          var ta = document.getElementById(it.id + '-ta');
          var v = ta ? ta.value : ((ex.ans && ex.ans[i]) || '');
          if (v) ans[i] = String(v).slice(0, 1500);
          if (r && r.ok) score++;
        }
      });
      var cu = appState.currentUser;
      var logs = Object.assign({}, cu.examLog || {});
      var scores = Object.assign({}, cu.examScores || {});
      logs[u] = { t: Date.now(), list: list, res: res, ans: ans };
      scores[u] = { s: score, n: ex.list.length, t: Date.now() };
      cu.examLog = logs; cu.examScores = scores;
      saveState();
    } catch (e) {}
  }

  function wrapUnit() {
    var f = window.examFinish;
    if (typeof f !== 'function' || f.__sg) return;
    window.examFinish = function (u) {
      var r = f.apply(this, arguments);
      logUnit(u);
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
    for (var i = 0; i < n; i++) {
      var r = log.list[i], arr = T1_ASSESS[r[1]], x = arr && arr[r[2]];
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
      decorate();
      return r;
    };
    window.renderTeacherDashboard.__sg = true;
  }

  wrapUnit(); wrapFinal(); wrapDash();
})();
