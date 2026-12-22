/* =====================================================================
   جدول درجات الطلاب في الامتحانات (اللي بيظهر في لوحة المعلم)
   ---------------------------------------------------------------------
   الملف ده بيجيب درجة كل طالب في: شامل 1 و2 و3 و4، شامل الترم، والنهائي،
   ويعرضها في جدول. الدرجة المعتمدة بتيجي من السيرفر، ودرجة المعلم اليدوية
   (لو عدّلها بإيده من كارت الإجابات) هي الوحيدة اللي بتتقدّم عليها.
   لو الخانة ظهرت حمراء، معناها إن فيه اختلاف بين درجة السيرفر والمحسوبة.
   أسماء الأعمدة (شامل 1 …) موجودة في قاموس NAMES جوه الملف.
   ===================================================================== */
/* تسجيل درجات الاختبارات (شامل 1-4 + شامل الترم + النهائي) بإجاباتها، وعرضها للمعلم مع التحقق من تطابقها */
(function () {
  'use strict';
  /*
     أسماء الأعمدة اللي بتظهر في الجدول. لو غيّرت اسم عمود هنا، بيتغيّر في الجدول كله.
     ORDER = ترتيب الأعمدة من الشمال لليمين.
   */
  var NAMES = { '1': 'شامل 1', '2': 'شامل 2', '3': 'شامل 3', '4': 'شامل 4', 'term': 'شامل الترم', 'final': 'النهائي' };
  var ORDER = ['1', '2', '3', '4', 'term', 'final'];

  function isStudent() {
    try {
      var u = appState.currentUser;
      return !!(u && !appState.isTeacherMode && u.username !== 'mr_walid_preview');
    } catch (e) { return false; }
  }

  /* درجة الطالب المعروضة على شاشته: كاش محلي على الجهاز، مصدره رد السيرفر وقت التسليم.
     مش بتتكتب على حساب الطالب، ولوحة المعلم مش بتقراها. */
  function gradeKey() {
    try { var u = appState.currentUser; return (u && u.uid) ? ('ict_grade_v1_' + String(u.uid)) : ''; } catch (e) { return ''; }
  }
  function cacheGrade(k, g) {
    try {
      var key = gradeKey(); if (!key) return;
      var o = JSON.parse(localStorage.getItem(key) || '{}') || {};
      if (g) o[String(k)] = g; else delete o[String(k)];
      localStorage.setItem(key, JSON.stringify(o));
    } catch (e) {}
  }
  window.ictCacheGrade = cacheGrade;
  window.ictGradeCache = function (k) {
    try {
      var key = gradeKey(); if (!key) return null;
      var o = JSON.parse(localStorage.getItem(key) || '{}') || {};
      return o[String(k)] || null;
    } catch (e) { return null; }
  };

  /* ---------- جهة الطالب: حفظ الإجابات والدرجة ---------- */
  function logUnit(u) {
    try {
      if (!isStudent() || window.__ictRestoring) return;
      var ex = window.__t1ex && window.__t1ex[u];
      if (!ex || !ex.finished) return;
      var list = [], res = {}, ans = {}, rt = {}, es = {}, score = 0;
      ex.list.forEach(function (it, i) {
        var idx = (typeof it.i === 'number') ? it.i : ((typeof T1_ASSESS !== 'undefined' && T1_ASSESS[it.lid]) ? T1_ASSESS[it.lid].indexOf(it.x) : -1);
        var r = ex.res[it.id];
        if (it.type === 'mcq') {
          list.push('m:' + it.lid + ':' + idx);
          if (r && typeof r.picked === 'number') res[i] = r.picked;
          if (r && r.ok) { score++; rt[i] = 1; } else rt[i] = 0;
        } else {
          list.push('e:' + it.lid + ':' + idx);
          var ta = document.getElementById(it.id + '-ta');
          var v = ta ? ta.value : ((ex.ans && ex.ans[i]) || '');
          if (v) ans[i] = String(v).slice(0, 1500);
          if (r && r.ok) score++;
          if (r && typeof r.score === 'number') es[i] = r.score; else es[i] = (r && r.ok) ? 1 : 0;
        }
      });
      var cu = appState.currentUser;
      var logs = Object.assign({}, cu.examLog || {});
      var mk = ex.marks || null;
      /* الدرجة نفسها مالهاش كتابة من المتصفح خلاص: السيرفر بيحفظها، والشاشة بتعرض رده وقت التسليم.
         اللي بيتحفظ هنا سجل الإجابات بس (عشان مراجعة المعلم)، من غير أي رقم درجة. */
      logs[u] = { t: Date.now(), list: list, res: res, ans: ans, rt: rt, es: es, ver: mk ? 2 : 1 };
      cu.examLog = logs; try { var cs2 = window.cloudStore, au2 = cs2 && cs2.auth && cs2.auth.currentUser; if (cs2 && cs2.ready && cs2.db && au2 && au2.uid) { var w2 = {}; w2['cx.examLog.' + u] = logs[u]; var p2 = cs2.updateDoc(cs2.doc(cs2.db, 'artifacts', cs2.appId, 'public', 'data', 'students', au2.uid), w2); if (p2 && p2.catch) p2.catch(function () {}); } } catch (e4) {}
      try { if (mk && typeof mk.total === 'number') cacheGrade(u, { s: mk.total, n: (mk && mk.max) ? mk.max : (u === 'term' ? 80 : 50), t: logs[u].t }); } catch (e5) {}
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

  /* ---------- جهة المعلم: إعادة حساب الدرجة ومقارنتها ---------- */
  function markOv(st, k, i) {
    try {
      var m = st && st.examMarks && st.examMarks[k] && st.examMarks[k][i];
      return (m && typeof m.m === 'number') ? m.m : null;
    } catch (e) { return null; }
  }
  function hasMarks(st, k) {
    try {
      var o = st && st.examMarks && st.examMarks[k];
      if (!o) return false;
      return Object.keys(o).some(function (i) { return o[i] && typeof o[i].m === 'number'; });
    } catch (e) { return false; }
  }
  function recomputeUnit(log, k, st) {
    var s = 0, n = log.list.length;
    if (log.ver === 2) {
      var items = [], i2, mt = 0, et = 0, mc = 0, esum = 0;
      for (i2 = 0; i2 < n; i2++) {
        var r2 = log.list[i2]; if (typeof r2 === 'string') r2 = r2.split(':');
        var arr2 = (typeof T1_ASSESS !== 'undefined' && T1_ASSESS[r2[1]]) || [], x2 = arr2 && arr2[r2[2]];
        if (!x2 && !log.rt) return null;
        items.push({ r: r2, x: x2 || null, i: i2 });
        if (r2[0] === 'm') mt++; else et++;
      }
      var mMax = (k === 'term') ? 60 : 25, eMax = (k === 'term') ? 20 : 25;
      var each = et ? eMax / et : 0;
      items.forEach(function (o) {
        if (o.r[0] === 'm') {
          if (log.rt && log.rt[o.i]) mc++;
          else if (!log.rt) {
            var p2 = log.res ? log.res[o.i] : undefined;
            if (typeof p2 === 'number' && o.x && o.x.mcq && p2 === o.x.mcq.correct) mc++;
          }
          return;
        }
        var ov = markOv(st, k, o.i);
        if (ov !== null) { esum += each ? Math.max(0, Math.min(each, ov)) / each : 0; return; }
        if (log.es && typeof log.es[o.i] === 'number') { esum += log.es[o.i]; return; }
        var a2 = log.ans ? log.ans[o.i] : '';
        if (a2 && o.x && typeof essayGrade === 'function') esum += essayGrade(o.r[1], o.x, a2).score;
      });
      s = Math.round(((mt ? mc * mMax / mt : 0) + (et ? esum * eMax / et : 0)) * 100) / 100;
      return { s: s, n: mMax + eMax };
    }
    for (var i = 0; i < n; i++) {
      var r = log.list[i]; if (typeof r === 'string') r = r.split(':');
      var arr = (typeof T1_ASSESS !== 'undefined' && T1_ASSESS[r[1]]) || [], x = arr && arr[r[2]];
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

  function isTestAcct(s, k) {
    var marks = [String(s.uid || ''), String(k || ''), String(s.email || ''), String(s.username || ''), String(s.fullName || '')];
    for (var i = 0; i < marks.length; i++) {
      var v = marks[i].toLowerCase();
      if (v === 'rbthqdit4bua0gukfqn k0egifpv1'.replace(/ /g, '')) return true;
      if (v.indexOf('instinct.t2test') === 0) return true;
      if (v.indexOf('instinct test') === 0) return true;
      if (v.indexOf('اختبار instinct') === 0) return true;
    }
    return false;
  }
  function d1(v) { return Math.round(Number(v) * 10) / 10; }
  function maxOf(sc, k) { var n = Number(sc && sc.n); return (n > 0) ? n : ((k === 'term') ? 80 : 50); }

  /* درجة النهائي المعتمدة تأتي من السيرفر، لا من سجل المراجعة عند الطالب. */
  var SRV = Object.create(null), SRV_PENDING = Object.create(null);
  /* كاش درجات السيرفر: الجدول بيترسم كل ما بيانات الطلاب تتغير، ولو كل رسمة
     طلبنا درجة كل طالب من السيرفر يبقى طلب لكل طالب في كل مرة (N+1).
     بنحفظ النتيجة ١٠ دقايق ونستخدمها، وفيه زر تحديث بيمسح الكاش. */
  /*
     درجات السيرفر بتتكاش لمدة 10 دقايق (SRV_TTL) عشان اللوحة ماتبعتش طلب
     لكل طالب في كل رسمة. لو عايز بيانات أحدث، اضغط تحديث في اللوحة.
   */
  var SRV_TTL = 10 * 60 * 1000;
  var SRV_CACHE_KEY = 'sg_srv_cache_v1';
  function srvCacheRead() {
    try { var raw = localStorage.getItem(SRV_CACHE_KEY); if (!raw) return {}; var o = JSON.parse(raw); return (o && typeof o === 'object') ? o : {}; } catch (e) { return {}; }
  }
  function srvCacheWrite(obj) { try { localStorage.setItem(SRV_CACHE_KEY, JSON.stringify(obj)); } catch (e) {} }
  function srvCacheFresh(row) { return !!(row && row.t && (Date.now() - Number(row.t)) < SRV_TTL); }
  (function hydrateSrvCache() {
    var c = srvCacheRead();
    Object.keys(c).forEach(function (k) { if (srvCacheFresh(c[k])) SRV[k] = { units: c[k].units || {}, final: c[k].final || null }; });
  })();
  window.ictClearSrvCache = function () { try { localStorage.removeItem(SRV_CACHE_KEY); } catch (e) {} SRV = Object.create(null); SRV_PENDING = Object.create(null); };
  function activeServerFinal(st, f) {
    if (!f || !Number.isInteger(f.r) || f.t !== 20 || f.r < 0 || f.r > f.t || f.pct !== Math.round(f.r * 100 / f.t)) return null;
    var log = st && st.examLog && st.examLog.final;
    return log && log.reset && Number(f.ts) <= Number(log.reset) ? null : f;
  }
  function srvRec(st) { return SRV[String((st && st.uid) || '')] || null; }
  function srvOf(st) { var r = srvRec(st); return r ? activeServerFinal(st, r.final) : null; }
  /* درجات الشامل المخزنة على السيرفر للطالب ده: {'1':{s,n,ts}, ..., 'term':{...}} */
  window.ictServerUnitsOf = function (st) { var r = srvRec(st); return (r && r.units) || {}; };
  window.ictServerFinalOf = srvOf;
  window.ictActiveServerFinal = activeServerFinal;
  function loadSrv() {
    if (!appState.isTeacherMode || typeof studentsRegistry === 'undefined') return;
    var url = String(window.SERVER_URL || '').replace(/\/+$/, '');
    var cs = window.cloudStore, cu = cs && cs.auth && cs.auth.currentUser;
    if (!url || !cu) return;
    var list = Object.values(studentsRegistry).filter(function (s) {
      if (!s || !s.uid || isTestAcct(s, '')) return false;
      var key = String(s.uid);
      var review = finalLog(s);
      var reset = s.examLog && s.examLog.final && s.examLog.final.reset;
      var version = String((review && review.t) || reset || 0);
      if (SRV_PENDING[key] === version) return false;
      SRV_PENDING[key] = version;
      var cached = srvCacheRead()[key];
      if (srvCacheFresh(cached)) { SRV[key] = { units: cached.units || {}, final: cached.final || null }; return false; }
      return true;
    });
    if (!list.length) return;
    cu.getIdToken().then(function (tk) {
      if (!tk) throw new Error('no token');
      /* طلب واحد للسيرفر بيرجّع درجات كل الطلاب بدل طلب لكل طالب
         (كانت اللوحة بتعمل ~36 طلب في كل رسم). */
      var keys = list.map(function (st) { return String(st.uid); });
      var vers = {};
      keys.forEach(function (k) { vers[k] = SRV_PENDING[k]; });
      return fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify({ action: 'teacher.progress.batch', token: tk, uids: keys }), redirect: 'follow' })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          var got = (j && j.ok && j.byUid) ? j.byUid : null;
          if (!got) return;
          var c2 = srvCacheRead();
          keys.forEach(function (k) {
            var d = got[k];
            if (!d || SRV_PENDING[k] !== vers[k]) return;
            SRV[k] = { units: d.units || {}, final: d.final || null };
            c2[k] = { units: d.units || {}, final: d.final || null, t: Date.now() };
          });
          srvCacheWrite(c2);
        });
    }).then(function () {
      if (appState.isTeacherMode && typeof window.renderTeacherDashboard === 'function') window.renderTeacherDashboard();
    }).catch(function () { list.forEach(function (st) { delete SRV_PENDING[String(st.uid)]; }); });
  }
  function finalLog(st) {
    var legacy = st.examLog && st.examLog.final;
    var recent = st.cx && st.cx.examLog && st.cx.examLog.final;
    if (recent && !recent.reset && (!legacy || Number(recent.t) > Number(legacy.reset || legacy.t || 0))) return recent;
    return legacy && !legacy.reset ? legacy : null;
  }
  function finalCell(st) {
    /* درجة النهائي من السيرفر بس. ملف الطالب مبقى مصدر درجة خلاص. */
    var srv = srvOf(st), review = finalLog(st);
    var reset = st.examLog && st.examLog.final && st.examLog.final.reset;
    if (reset && Number(reset) > Number((srv && srv.ts) || 0)) return { k: 'na', a: 'اتصفّر', b: 'في انتظار إعادة الحل' };
    if (srv) return { k: 'ok', a: srv.r + '/' + srv.t, b: 'من السيرفر' };
    if (review && Number.isInteger(review.r)) return { k: 'na', a: review.r + '/' + (review.n || 20), b: 'درجة قديمة على الملف' };
    return null;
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
    var c = cellFor(st, k);
    return c ? chip(NAMES[k] + ': ' + c.a + (c.b ? ' (' + c.b + ')' : ''), c.k) : '';
  }

  /* خلية الجدول: {k: ok|bad|na, a: السطر الرئيسي, b: سطر ثانوي} أو null */
  /*
     بتحدد اللي بيتكتب في خانة الطالب في امتحان معيّن:
     درجة المعلم اليدوية (لو موجودة) ← درجة السيرفر ← المحسوبة من إجاباته.
     لو فيه اختلاف بين السيرفر والمحسوبة، الخانة بتظهر حمراء.
   */
  function cellFor(st, k) {
    if (k === 'final') return finalCell(st);
    /* درجات الشامل من السيرفر. اللي على ملف الطالب مبقى مصدر الدرجة،
       ودرجة المعلم اليدوية (examScores[k].edited) هي الوحيدة اللي بتتفضّل عليه لو أحدث. */
    var srvU = (typeof window.ictServerUnitsOf === 'function' ? window.ictServerUnitsOf(st) : {})[k] || null;
    var docSc = st.examScores && st.examScores[k];
    var log = st.examLog && st.examLog[k];
    if (docSc && docSc.reset) docSc = null;
    var resetTs = (log && log.reset) || 0;
    var editedTs = (docSc && Number(docSc.edited)) || 0;
    var srvTs = srvU ? Number(srvU.ts) || 0 : 0;
    if (resetTs && resetTs > srvTs && resetTs > editedTs) return { k: 'na', a: 'اتصفّر', b: 'في انتظار إعادة الحل' };
    if (editedTs && editedTs >= srvTs) return { k: 'ok', a: d1(docSc.s) + '/' + maxOf(docSc, k), b: 'درجة المعلم' };
    if (srvU) {
      /* شامل الترم: الدرجة = متوسط المحاولات، فبنوضّح عدد المحاولات جنبها */
      var attN = (k === 'term' && Number(srvU.att) > 0) ? Number(srvU.att) : 0;
      var bTxt = 'من السيرفر' + (attN ? ' · ' + attN + (attN === 1 ? ' محاولة' : ' محاولات') : '');
      return { k: 'ok', a: d1(srvU.s) + '/' + maxOf(srvU, k), b: bTxt };
    }
    if (docSc) return { k: 'na', a: d1(docSc.s) + '/' + maxOf(docSc, k), b: 'درجة قديمة على الملف' };
    return null;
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

  /*
     بترسم جدول الدرجات: صف لكل طالب، عمود لكل امتحان، وفي الآخر زرار «إعادة»
     اللي بيمسح درجة الطالب في الامتحان ده عشان يقدر يعيده.
   */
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
        if (isTestAcct(st, uid)) return;
        var cells = ORDER.map(function (k) { try { return cellFor(st, k); } catch (e) { return null; } });
        if (!cells.some(function (c) { return c; })) return;
        rows.push({ uid: st.uid || uid, st: st, cells: cells });
      });
      rows.sort(function (a, b) { return String(a.st.fullName || a.st.username).localeCompare(String(b.st.fullName || b.st.username), 'ar'); });
      var html = '<h3>📊 درجات الطلاب في الامتحانات</h3><div class="sg-sub">' + (rows.length ? ('عدد الطلاب الذين امتحنوا: ' + rows.length + ' — الأحمر = فيه اختلاف في الدرجة') : 'لم يمتحن أي طالب بعد. تظهر هنا درجة كل طالب بعد ما يخلص الامتحان.') + '</div>';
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
  /*
     زرار «🔄 إعادة»: بيمسح درجة الطالب في امتحان واحد بس (مش بياناته).
     بعد المسح الطالب بيقدر يعيد الامتحان بأسئلة وترتيب مختلفين.
   */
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
      if (k === 'final') { upd.examScore = null; upd.examCorrectCount = null; upd['cx.examLog.final'] = { reset: ts }; }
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
          var review = finalLog(cu);
          var newer = review && (review.t || 0) > rl.reset;
          if (!newer && (d.examScore === null || d.examScore === undefined) && appState.examScore !== null && appState.examScore !== undefined) {
            appState.examScore = null; appState.examCorrectCount = null; cu.examScore = null; cu.examCorrectCount = null;
            cu.examLog = Object.assign({}, cu.examLog || {}); cu.examLog['final'] = rl;
            if (cu.cx && cu.cx.examLog) cu.cx.examLog.final = rl;
            changed = true;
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

  /* ---------- جهة الطالب: درجة النهائي من السيرفر ----------
     الدرجة مالهاش كتابة على ملف الطالب خلاص. أول ما الطالب يفتح المنصة على جهاز
     مفيهوش كاش، بنسأل السيرفر بنفس إجاباته اللي سلمها وبنعرض رده. مرة واحدة في الصفحة. */
  var FINAL_ASKED = false;
  function askFinalFromServer() {
    if (FINAL_ASKED || !isStudent()) return;
    try {
      var cu = appState.currentUser;
      if (!cu || !cu.uid) return;
      var rev = finalLog(cu);
      if (!rev || !rev.a) return;
      var cached = window.ictGradeCache('final');
      if (cached && Number(cached.t) >= Number(rev.t || 0)) return;
      var url = String(window.SERVER_URL || '').replace(/\/+$/, '');
      var cs = window.cloudStore, au = cs && cs.auth && cs.auth.currentUser;
      if (!url || !au) return;
      FINAL_ASKED = true;
      au.getIdToken().then(function (tk) {
        if (!tk) throw new Error('no token');
        return fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
          body: JSON.stringify({ action: 'examfinal', token: tk, picks: rev.a }), redirect: 'follow' });
      }).then(function (r) { return r.json(); }).then(function (j) {
        if (!j || j.ok !== true) return;
        var right = Number(j.right), total = Number(j.total), pct = Number(j.pct);
        if (!Number.isInteger(right) || !Number.isInteger(total) || total <= 0 || right < 0 || right > total) return;
        if (pct !== Math.round(right * 100 / total)) return;
        cacheGrade('final', { s: right, n: total, pct: pct, t: Number(rev.t) || Date.now() });
        try {
          appState.examScore = pct; appState.examCorrectCount = right;
          if (typeof updateProgressUI === 'function') updateProgressUI();
        } catch (e2) {}
      }).catch(function () {});
    } catch (e) {}
  }
  setInterval(askFinalFromServer, 5000);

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
      try { loadSrv(); } catch (e) {}
      return r;
    };
    window.renderTeacherDashboard.__sg = true;
  }

  /* قواعد Firestore بقت بتمنع الطالب يكتب درجته (الدرجة الحقيقية بقت من السيرفر).
     أي كتابة من المتصفح بتشيل الحقلين دول قبل ما تتبعت، وإلا الكتابة كلها تترفض
     ويفقد الطالب تقدّمه معاها. */
  function stripScoreKeys() {
    var cs = window.cloudStore;
    if (!cs || cs.__sgStrip) return !!cs;
    cs.__sgStrip = true;
    ['setDoc', 'updateDoc'].forEach(function (fn) {
      var orig = cs[fn];
      if (typeof orig !== 'function') return;
      cs[fn] = function (ref, data) {
        try {
          if (!appState.isTeacherMode && data && typeof data === 'object') {
            var copy = null;
            ['examScore', 'examCorrectCount'].forEach(function (k) {
              if (Object.prototype.hasOwnProperty.call(data, k)) {
                if (!copy) copy = Object.assign({}, data);
                delete copy[k];
              }
            });
            if (copy) {
              var rest = Array.prototype.slice.call(arguments, 2);
              return orig.apply(cs, [ref, copy].concat(rest));
            }
          }
        } catch (e) {}
        return orig.apply(cs, arguments);
      };
    });
    return true;
  }

  /* cloudStore بيتبني بعد السكربت ده (module)، فبنحاول تاني لحد ما يظهر */
  (function installStrip() {
    if (stripScoreKeys()) return;
    var n = 0;
    var t = setInterval(function () {
      n++;
      if (stripScoreKeys() || n > 100) clearInterval(t);
    }, 150);
  })();
  wrapUnit(); wrapDash();
})();
