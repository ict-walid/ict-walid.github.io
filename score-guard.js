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

  function studentChips(st) {
    var out = [];
    ORDER.forEach(function (k) {
      try {
        if (k === 'final') {
          var has = st.examScore !== null && st.examScore !== undefined;
          if (!has) return;
          var cnt = st.examCorrectCount || 0;
          var lg = st.examLog && st.examLog['final'];
          if (!lg) { out.push(chip(NAMES[k] + ': ' + cnt + '/20 (غير قابل للتحقق)', 'na', 'درجة قديمة بدون إجابات محفوظة')); return; }
          var rc = recomputeFinal(lg);
          if (rc.s !== cnt || rc.pct !== st.examScore) out.push(chip('⚠ ' + NAMES[k] + ': المسجلة ' + cnt + '/20 والحقيقية ' + rc.s + '/20 — الدرجة مش مطابقة', 'bad'));
          else out.push(chip(NAMES[k] + ': ' + cnt + '/20', 'ok'));
          return;
        }
        var sc = st.examScores && st.examScores[k], log = st.examLog && st.examLog[k];
        if (!sc && !log) return;
        if (!sc || !log || !Array.isArray(log.list)) { out.push(chip('⚠ ' + NAMES[k] + ': بيانات ناقصة — الدرجة مش مطابقة', 'bad')); return; }
        var rcu = recomputeUnit(log);
        if (!rcu) { out.push(chip(NAMES[k] + ': ' + sc.s + '/' + sc.n + ' (غير قابل للتحقق)', 'na', 'تغيّرت بيانات الأسئلة')); return; }
        if (rcu.s !== sc.s || rcu.n !== sc.n) out.push(chip('⚠ ' + NAMES[k] + ': المسجلة ' + sc.s + '/' + sc.n + ' والحقيقية ' + rcu.s + '/' + rcu.n + ' — الدرجة مش مطابقة', 'bad'));
        else out.push(chip(NAMES[k] + ': ' + sc.s + '/' + sc.n, 'ok'));
      } catch (e) {}
    });
    return out.join('');
  }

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
