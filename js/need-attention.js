/* =====================================================================
   كارت «مين محتاج متابعة» — لوحة المعلم
   ---------------------------------------------------------------------
   بيعرض الطلاب اللي محتاجين وقفة من المعلم، بسببين بس (زي ما اتطلب):
     ١. طالب مفتحش المنصة من أسبوعين أو أكتر (مفيش أي نشاط مسجل).
     ٢. طالب درجاته بتنزل: آخر امتحان شامل/نهائي أقل من اللي قبله بفرق واضح.
   المصادر (قراءة بس، مفيش أي كتابة على حساب طالب):
     • السيرفر: teacher.progress.batch (درجات الشامل والنهائي بوقتها).
     • إجابات الطالب المحفوظة (assessData/picks) لآخر نشاط على الأسئلة.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__needAttentionLoaded) return;
  window.__needAttentionLoaded = true;

  var CARD = 'bg-white dark:bg-slate-800 rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4';
  var ROW = 'rounded-xl border p-3';
  var DAY = 86400000;
  /*
     ABSENT_DAYS = 14 يوم غياب يعتبر الطالب محتاج متابعة.
     DROP_POINTS = 15 نقطة فرق بين امتحانين يعتبر هبوط مفاجئ.
     الرقمين دول بس اللي بيحددوا مين يظهر في الكارت.
   */
  var ABSENT_DAYS = 14;        /* أسبوعين من غير أي نشاط */
  var DROP_POINTS = 15;        /* فرق الدرجات اللي يتحسب «نزول» */
  var TEST_RE = /اختبار|تجرب|instinct|preview|walid\.test|qa0/i;

  var D = { loading: false, at: 0, prog: null, progAt: 0, picks: {}, picksAt: 0, err: '' };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function latn(s) { return String(s == null ? '' : s).replace(/[\u0660-\u0669]/g, function (d) { return String('\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'.indexOf(d)); }); }
  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function isTeacher() { try { return !!(typeof appState !== 'undefined' && appState && appState.isTeacherMode); } catch (e) { return false; } }
  function cs() { var c = window.cloudStore; return (c && c.ready && c.db) ? c : null; }
  function tokenP() {
    try {
      var c = cs(), u = c && c.auth && c.auth.currentUser;
      if (!u) return Promise.resolve('');
      return u.getIdToken().then(function (t) { return t || ''; }).catch(function () { return ''; });
    } catch (e) { return Promise.resolve(''); }
  }
  function srv(action, extra) {
    var url = String(window.SERVER_URL || '').replace(/\/+$/, '');
    if (!url) return Promise.reject(new Error('no_server'));
    return tokenP().then(function (tk) {
      if (!tk) throw new Error('no_token');
      var body = { action: action, token: tk };
      if (extra) { Object.keys(extra).forEach(function (k) { body[k] = extra[k]; }); }
      return fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(body), redirect: 'follow' })
        .then(function (r) { return r.json(); });
    });
  }
  /* التاريخ بأرقام إنجليزية وبتوقيت القاهرة */
  function when(ts) {
    var d = new Date(num(ts));
    if (!d.getTime()) return '—';
    try {
      var f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', day: '2-digit', month: '2-digit', year: '2-digit' });
      var p = {}; f.formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
      return (p.day || '') + '/' + (p.month || '') + '/' + (p.year || '');
    } catch (e) { var q = function (n) { return (n < 10 ? '0' : '') + n; }; return q(d.getDate()) + '/' + q(d.getMonth() + 1) + '/' + String(d.getFullYear()).slice(2); }
  }
  function examName(k) { return k === 'final' ? 'النهائي' : (k === 'term' ? 'شامل الترم' : ('شامل ' + k)); }

  function students() {
    var reg = {};
    try { reg = (typeof studentsRegistry !== 'undefined' && studentsRegistry) ? studentsRegistry : {}; } catch (e) { reg = {}; }
    var out = [];
    Object.keys(reg).forEach(function (k) {
      var s = reg[k]; if (!s) return;
      if (s.username === 'mr_walid_preview') return;
      var nm = String(s.fullName || s.username || '');
      if (TEST_RE.test(nm) || TEST_RE.test(String(s.username || '')) || TEST_RE.test(String(s.email || ''))) return;
      var uid = /^[A-Za-z0-9]{20,}$/.test(String(s.uid || '')) ? String(s.uid) : (/^[A-Za-z0-9]{20,}$/.test(String(k)) ? String(k) : '');
      if (!uid) return;
      out.push({ uid: uid, name: nm });
    });
    out.sort(function (a, b) { return a.name.localeCompare(b.name, 'ar'); });
    return out;
  }

  function loadPicks(list) {
    var c = cs();
    if (!c || !list.length) return Promise.resolve();
    var i = 0, done = 0;
    return new Promise(function (resolve) {
      function next() {
        if (i >= list.length) { if (done === list.length) resolve(); return; }
        var st = list[i++];
        var ref = function (n) { return c.doc(c.db, 'artifacts', c.appId, 'public', 'data', 'students', st.uid, 'assessData', n); };
        Promise.all([
          c.getDoc(ref('picks')).then(function (s) { return s && s.exists() ? s.data() || {} : {}; }).catch(function () { return {}; }),
          c.getDoc(ref('drafts')).then(function (s) { return s && s.exists() ? s.data() || {} : {}; }).catch(function () { return {}; })
        ]).then(function (r) {
          D.picks[st.uid] = Math.max(num(r[0].updatedAt), num(r[1].updatedAt));
        }).catch(function () { }).then(function () {
          done++;
          if (done === list.length) resolve(); else if (i - done < 4) next();
        });
      }
      for (var k = 0; k < Math.min(4, list.length); k++) next();
    });
  }

  function loadAll(force) {
    if (D.loading) return Promise.resolve();
    var list = students();
    if (!list.length) { render(); return Promise.resolve(); }
    D.loading = true;
    var now = Date.now(), jobs = [];
    if (force || !D.prog || now - D.progAt > 120000) {
      jobs.push(srv('teacher.progress.batch', { uids: list.map(function (s) { return s.uid; }) })
        .then(function (j) { if (j && j.ok) { D.prog = j.byUid || {}; D.progAt = Date.now(); D.err = ''; } })
        .catch(function () { D.err = 'net'; }));
    }
    if (force || !D.picksAt || now - D.picksAt > 600000) {
      jobs.push(loadPicks(list).then(function () { D.picksAt = Date.now(); }));
    }
    return Promise.all(jobs).then(function () { D.loading = false; D.at = Date.now(); render(); },
      function () { D.loading = false; render(); });
  }

  /* ---------- الحساب ---------- */
  /*
     بيحلل بيانات الطلاب ويطلّع اللي محتاج وقفة، بسببين بس: غياب طويل،
     أو هبوط واضح في الدرجات. حسابات الاختبار مستثناة.
   */
  function analyze() {
    var list = students(), now = Date.now();
    var out = [];
    list.forEach(function (s) {
      var p = (D.prog || {})[s.uid] || null;
      var exams = [];
      if (p && p.ok !== false) {
        Object.keys(p.units || {}).forEach(function (k) {
          var u = p.units[k] || {};
          var t = num(u.t || u.n);
          if (num(u.ts) && t) exams.push({ k: k, at: num(u.ts), pct: Math.round(num(u.s) * 100 / t) });
        });
        if (p.final && num(p.final.ts) && num(p.final.t)) exams.push({ k: 'final', at: num(p.final.ts), pct: Math.round(num(p.final.r) * 100 / num(p.final.t)) });
      }
      exams.sort(function (a, b) { return a.at - b.at; });
      var lastExam = exams.length ? exams[exams.length - 1].at : 0;
      var picksAt = num(D.picks[s.uid]);
      var lastAct = Math.max(lastExam, picksAt);
      var days = lastAct ? Math.floor((now - lastAct) / DAY) : null;

      /* نزول الدرجات: آخر امتحان مقابل متوسط اللي قبله */
      var drop = null;
      if (exams.length >= 2) {
        var last = exams[exams.length - 1];
        var prevs = exams.slice(0, -1);
        var avg = Math.round(prevs.reduce(function (a, e) { return a + e.pct; }, 0) / prevs.length);
        var diff = avg - last.pct;
        if (diff >= DROP_POINTS) drop = { last: last, avg: avg, diff: diff };
      }
      var reasons = [];
      if (days === null) reasons.push({ t: 'absent', txt: 'مفيش أي نشاط مسجل على حسابه' });
      else if (days >= ABSENT_DAYS) reasons.push({ t: 'absent', txt: 'بقاله ' + latn(days) + ' يوم من غير أي نشاط' });
      if (drop) reasons.push({ t: 'drop', txt: examName(drop.last.k) + ': ' + latn(drop.last.pct) + '% بعد ما كان متوسطه ' + latn(drop.avg) + '% (نزل ' + latn(drop.diff) + ')' });
      if (!reasons.length) return;
      out.push({ name: s.name, uid: s.uid, days: days, lastAct: lastAct, reasons: reasons, exams: exams });
    });
    out.sort(function (a, b) {
      var ad = a.days === null ? 9999 : a.days, bd = b.days === null ? 9999 : b.days;
      return bd - ad;
    });
    return out;
  }

  /* «بيتحمّل…» بدل «مفيش طلاب» لحد ما سجل الطلاب يوصل — عرض بس، مفيش أي منطق */
  function studentsLoading() {
    try {
      if (Object.keys(studentsRegistry || {}).length) return false;
      return !teacherUnsubscribe;
    } catch (e) { return false; }
  }

  function chip(txt, cls) { return '<span class="px-2 py-0.5 rounded-lg text-xs font-bold ' + cls + '">' + txt + '</span>'; }

  function cardHtml() {
    var rows = analyze();
    var n = students().length;
    var h = '<h3 class="text-lg font-extrabold text-slate-900 dark:text-white">🩺 مين محتاج متابعة</h3>';
    h += '<div class="text-xs font-bold text-slate-600 dark:text-slate-300 leading-relaxed">الطلاب اللي محتاجين وقفة: اللي بقالهم ' + latn(ABSENT_DAYS) + ' يوم من غير أي نشاط، أو درجاتهم نازلة ' + latn(DROP_POINTS) + ' نقطة أو أكتر في آخر امتحان. بيتحدّث لوحده كل شوية.</div>';
    if (D.err === 'net') h += '<div class="rounded-xl p-3 text-xs font-extrabold bg-amber-50 text-amber-900 border border-amber-300">مش قادر أوصل للسيرفر دلوقتي — اللي تحت من آخر قراءة ناجحة.</div>';
    if (!n) { h += '<div class="text-xs font-bold text-slate-500 dark:text-slate-400">' + (studentsLoading() ? 'بيتحمّل…' : 'مفيش طلاب مسجلين لسه.') + '</div>'; return h; }
    if (!rows.length) {
      h += '<div class="rounded-xl p-3 border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-xs font-extrabold text-emerald-900 dark:text-emerald-200">كل الطلاب تمام ✅ مفيش حد غايب أسبوعين ولا حد درجاته نازلة.</div>';
    } else {
      h += '<div class="text-xs font-extrabold text-rose-700 dark:text-rose-300">' + latn(rows.length) + ' من ' + latn(n) + ' طالب محتاجين متابعة</div>';
      h += '<div class="space-y-2">';
      rows.forEach(function (r) {
        var absent = r.days === null || r.days >= ABSENT_DAYS;
        var cls = absent ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30' : 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30';
        h += '<div class="' + ROW + ' ' + cls + '">' +
          '<div class="flex flex-wrap items-center justify-between gap-2">' +
            '<div class="text-sm font-extrabold text-slate-900 dark:text-white" style="flex:1 1 10rem">' + esc(r.name) + '</div>' +
            (r.days === null ? chip('مفيش نشاط', 'bg-rose-200 text-rose-900') : chip('آخر نشاط ' + latn(r.days) + ' يوم', r.days >= ABSENT_DAYS ? 'bg-rose-200 text-rose-900' : 'bg-slate-200 text-slate-700')) +
          '</div>' +
          '<div class="text-xs font-bold text-slate-700 dark:text-slate-200 leading-relaxed mt-1">' +
            r.reasons.map(function (x) { return (x.t === 'drop' ? '📉 ' : '⏳ ') + esc(x.txt); }).join('<br>') +
          '</div>' +
          (r.lastAct ? '<div class="text-[11px] font-bold text-slate-500 dark:text-slate-400 mt-1">آخر نشاط: <span dir="ltr">' + when(r.lastAct) + '</span></div>' : '') +
          '</div>';
      });
      h += '</div>';
    }
    h += '<div class="flex flex-wrap items-center justify-between gap-2"><span class="text-xs font-bold text-slate-500 dark:text-slate-400">آخر تحديث: ' + (D.at ? when(D.at) : '—') + '</span>' +
      '<button type="button" data-na-refresh="1" class="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-extrabold">' + (D.loading ? '⏳ جاري التحديث' : '🔄 تحديث') + '</button></div>';
    return h;
  }

  function host() {
    var el = document.getElementById('na-card');
    if (el) return el;
    if (!isTeacher()) return null;
    var anchor = document.getElementById('expx-card') || document.getElementById('ti-card') || document.getElementById('td-students-list');
    if (!anchor || !anchor.parentElement) return null;
    el = document.createElement('div');
    el.id = 'na-card';
    el.className = CARD;
    anchor.insertAdjacentElement('afterend', el);
    el.addEventListener('click', function (ev) {
      var t = ev.target.closest && ev.target.closest('button');
      if (!t) return;
      if (t.getAttribute('data-na-refresh')) loadAll(true);
    });
    return el;
  }

  function render() {
    var el = host();
    if (!el) return;
    try { el.innerHTML = cardHtml(); } catch (e) {
      el.innerHTML = '<h3 class="text-lg font-extrabold text-slate-900 dark:text-white">🩺 مين محتاج متابعة</h3><div class="text-xs font-bold text-rose-700">حصل خطأ في تجهيز الكارت — اضغط تحديث.</div>';
    }
  }

  setInterval(function () {
    if (document.hidden) return;
    if (!isTeacher()) { var old = document.getElementById('na-card'); if (old) old.remove(); return; }
    var el = host();
    if (el && !D.at && !D.loading && document.getElementById('td-students-list')) loadAll(false);
  }, 1500);

  setInterval(function () {
    if (!isTeacher()) return;
    var el = document.getElementById('na-card');
    if (el && el.offsetParent !== null && !document.hidden) loadAll(false);
  }, 120000);

  window.ictNeedAttention = { refresh: function () { return loadAll(true); }, analyze: analyze };
})();
