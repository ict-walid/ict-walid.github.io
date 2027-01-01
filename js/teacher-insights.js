/* =====================================================================
   تقرير الأسبوع + جرس إشعارات المعلم (لوحة المعلم بس)
   ---------------------------------------------------------------------
   الكارت الأول: «📅 تقرير الأسبوع»
     • مين حلّ الأسبوع ده: تسليمات الشامل (شامل ١–٤ + النهائي) بوقتها من
       السيرفر، ومحاولات امتحان تالتة إعدادي، والطلاب اللي اشتغلوا على
       أسئلة الدروس (آخر تحديث لإجاباتهم المحفوظة).
     • مين مافتحش المنصة الأسبوع ده (أسماء).
     • متوسط درجات كل درس: عدد اللي حلّوا الدرس ومتوسط نسبتهم، محسوب من
       إجاباتهم المحفوظة على حسابهم + مفاتيح التصحيح من السيرفر.
     الأسبوع يبدأ السبت ١٢ بالليل (توقيت القاهرة) ويتحدث لوحده.
   الكارت التاني: جرس إشعارات فوق للمعلم
     • لما طالب يسلّم امتحان شامل أو نهائي.
     • لما تيجي إجابات مقالية جديدة محتاجة نظرته.
     • محاولات تالتة إعدادي الجديدة.
     الإشعارات بتتجمع بالعدد (مش إشعار لكل طالب) عشان ما تزعجش.
   قراءة فقط: الملف ده مابيكتبش أي بيانات في حساب أي طالب.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__tiLoaded) return; window.__tiLoaded = true;

  var CARD = 'bg-white dark:bg-slate-800 rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4';
  var ROW = 'rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700/40 p-3';
  /*
     مفتاح حفظ «آخر إشعار شافه المعلم» على جهازه، عشان الجرس مايعدّش نفس الإشعارات
     كل مرة يفتح اللوحة.
   */
  var SEEN_KEY = 'ict_tnotify_seen_v1';
  /*
     أقل عدد كلمات تتحسب بيه الإجابة المقالية: 10 (نفس قاعدة المنصة والسيرفر).
   */
  var MIN_WORDS = 10;
  var TEST_RE = /اختبار|تجرب|instinct|preview|walid\.test|qa0/i;

  var D = {
    at: 0, loading: false, err: '',
    prog: null, progAt: 0,
    p3: null, p3At: 0,
    keys: null, keysAt: 0,
    dev: null, devAt: 0,
    picks: {}, picksAt: 0, picksBusy: false
  };
  var OPEN = false, panel = null, btn = null, badge = null;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function latn(s) { return String(s == null ? '' : s).replace(/[\u0660-\u0669]/g, function (d) { return String('\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'.indexOf(d)); }); }
  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function wc(v) { v = String(v || '').trim(); return v ? v.split(/\s+/).length : 0; }
  function pct(a, b) { var t = num(b); return t ? Math.round(num(a) * 100 / t) : 0; }
  function lsGet(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return (v && typeof v === 'object') ? v : d; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* التاريخ بأرقام إنجليزية وبتوقيت القاهرة، زي باقي المنصة */
  function when(ts) {
    var d = new Date(num(ts));
    if (!d.getTime()) return '—';
    try {
      var f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
      var p = {}; f.formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
      return (p.day || '') + '/' + (p.month || '') + ' ' + (p.hour || '') + ':' + (p.minute || '');
    } catch (e) {
      var q = function (n) { return (n < 10 ? '0' : '') + n; };
      return q(d.getDate()) + '/' + q(d.getMonth() + 1) + ' ' + q(d.getHours()) + ':' + q(d.getMinutes());
    }
  }
  function dayName(ts) {
    try {
      return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { timeZone: 'Africa/Cairo', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(num(ts)));
    } catch (e) { return when(ts); }
  }

  /* بداية الأسبوع = السبت ١٢ بالليل بتوقيت القاهرة */
  /*
     بداية الأسبوع: السبت 12 بالليل بتوقيت القاهرة. لو عايز الأسبوع يبدأ من يوم تاني،
     ده المكان الوحيد اللي بيتغيّر.
   */
  function weekStart() {
    var now = new Date();
    var dow = now.getDay();                 /* 0=الأحد … 6=السبت */
    var back = (dow + 1) % 7;               /* السبت = 0، الأحد = 1 … */
    var s = new Date(now.getFullYear(), now.getMonth(), now.getDate() - back, 0, 0, 0, 0);
    return s.getTime();
  }

  function isTeacher() {
    try { return !!(typeof appState !== 'undefined' && appState && appState.isTeacherMode); } catch (e) { return false; }
  }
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
      if (extra) { for (var k in extra) { if (Object.prototype.hasOwnProperty.call(extra, k)) body[k] = extra[k]; } }
      return fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(body), redirect: 'follow' })
        .then(function (r) { return r.json(); });
    });
  }

  /* الطلاب الحقيقيين بس (من غير حساب المعاينة وحسابات الاختبار) */
  function students() {
    var reg = {};
    try { reg = (typeof studentsRegistry !== 'undefined' && studentsRegistry) ? studentsRegistry : {}; } catch (e) { reg = {}; }
    var out = [];
    Object.keys(reg).forEach(function (k) {
      var s = reg[k]; if (!s) return;
      if (s.username === 'mr_walid_preview') return;
      /* حساب الاختبار MUSE-TEST مش طالب حقيقي: مش بيتعدّ في تقرير الأسبوع */
      if (String(s.uid || k) === 'gwVMePxfqrQ9j8jdpN5DQIqBIkl1' || String(s.email || '').toLowerCase().indexOf('muse-test@') === 0) return;
      var nm = String(s.fullName || s.username || '');
      if (TEST_RE.test(nm) || TEST_RE.test(String(s.username || '')) || TEST_RE.test(String(s.email || ''))) return;
      var uid = /^[A-Za-z0-9]{20,}$/.test(String(s.uid || '')) ? String(s.uid) : (/^[A-Za-z0-9]{20,}$/.test(String(k)) ? String(k) : '');
      if (!uid) return;
      out.push({ uid: uid, name: nm, code: String(s.regCode || s.username || ''), st: s });
    });
    out.sort(function (a, b) { return a.name.localeCompare(b.name, 'ar'); });
    return out;
  }

  function loadPicks(list) {
    var c = cs();
    if (!c || !list.length) return Promise.resolve();
    if (D.picksBusy) return Promise.resolve();
    D.picksBusy = true;
    var i = 0, active = 0, done = 0;
    return new Promise(function (resolve) {
      function next() {
        if (i >= list.length) { if (done === list.length) resolve(); return; }
        var st = list[i++]; active++;
        var ref = function (n) { return c.doc(c.db, 'artifacts', c.appId, 'public', 'data', 'students', st.uid, 'assessData', n); };
        Promise.all([
          c.getDoc(ref('picks')).then(function (s) { return s && s.exists() ? (s.data() || {}) : {}; }).catch(function () { return {}; }),
          c.getDoc(ref('drafts')).then(function (s) { return s && s.exists() ? (s.data() || {}) : {}; }).catch(function () { return {}; })
        ]).then(function (r) {
          var picks = r[0].picks || {}, drafts = r[1].drafts || {};
          D.picks[st.uid] = {
            picks: Object.assign({}, picks, drafts),
            at: Math.max(num(r[0].updatedAt), num(r[1].updatedAt))
          };
        }).catch(function () { }).then(function () {
          active--; done++;
          if (done === list.length) resolve(); else if (active < 4) next();
        });
      }
      for (var k = 0; k < Math.min(4, list.length); k++) next();
    }).then(function () { D.picksAt = Date.now(); D.picksBusy = false; }, function () { D.picksBusy = false; });
  }

  function loadAll(force) {
    if (D.loading) return Promise.resolve();
    var list = students();
    if (!list.length) { render(); return Promise.resolve(); }
    D.loading = true; D.startedAt = Date.now();
    setTimeout(function () { try { if (D.loading && !D.at) render(); } catch (e) { } }, 9500);
    var now = Date.now();
    var jobs = [];
    if (force || !D.prog || now - D.progAt > 120000) {
      jobs.push(srv('teacher.progress.batch', { uids: list.map(function (s) { return s.uid; }) })
        .then(function (j) { if (j && j.ok) { D.prog = j.byUid || {}; D.progAt = Date.now(); } })
        .catch(function () { D.err = 'net'; }));
    }
    if (force || !D.p3 || now - D.p3At > 120000) {
      jobs.push(srv('teacher.p3attempts', {})
        .then(function (j) { if (j && j.ok) { D.p3 = j.rows || []; D.p3At = Date.now(); } })
        .catch(function () { }));
    }
    if (force || !D.keys || now - D.keysAt > 600000) {
      jobs.push(srv('teacher.answers', { lesson: 'all' })
        .then(function (j) { if (j && j.ok && j.keys) { D.keys = j.keys; D.keysAt = Date.now(); } })
        .catch(function () { }));
    }
    if (force || !D.dev || now - D.devAt > 120000) {
      jobs.push(srv('teacher.devices', {})
        .then(function (j) { if (j && j.ok) { D.dev = j.rows || []; D.devAt = Date.now(); } })
        .catch(function () { }));
    }
    if (force || !D.picksAt || now - D.picksAt > 600000) jobs.push(loadPicks(list));
    return Promise.all(jobs).then(function () {
      D.loading = false; D.at = Date.now(); render(); renderBell();
    }, function () { D.loading = false; render(); renderBell(); });
  }

  /* ---------- الحساب ---------- */
  function lessonStruct() {
    var out = [];
    try {
      (window.CURRICULUM_DATA || CURRICULUM_DATA || []).forEach(function (ch) {
        (ch.lessons || []).forEach(function (L) {
          var items = (typeof T1_QUESTIONS !== 'undefined' && T1_QUESTIONS[L.id]) ? T1_QUESTIONS[L.id] : [];
          var mcq = [], ess = [];
          items.forEach(function (x, i) { if (x.qtype === 'موضوعي' && x.mcq) mcq.push(i); else ess.push(i); });
          out.push({ id: L.id, title: L.title, unit: ch.title, mcq: mcq, ess: ess });
        });
      });
    } catch (e) {}
    return out;
  }
  function examName(k) {
    if (k === 'final') return 'الاختبار النهائي';
    if (k === 'term') return 'شامل الترم الأول';
    return 'شامل ' + k;
  }
  function progressOf(uid) {
    var r = (D.prog || {})[String(uid)] || null;
    return r && r.ok !== false ? r : null;
  }

  /*
     بيحسب التقرير: مين سلّم الشامل، مين حلّ الدروس، مين مافتحش المنصة، ومتوسط
     كل درس. قراءة بس من البيانات المحفوظة — مفيش أي كتابة.
   */
  function compute() {
    var list = students(), ws = weekStart(), now = Date.now();
    var names = {};
    list.forEach(function (s) { names[s.uid] = s.name; });

    /* ١) تسليمات الامتحانات الأسبوع ده (من وقت التسليم على السيرفر) */
    var exams = [];
    list.forEach(function (s) {
      var p = progressOf(s.uid); if (!p) return;
      var units = p.units || {};
      Object.keys(units).forEach(function (k) {
        var u = units[k] || {};
        if (num(u.ts) && num(u.ts) >= ws) exams.push({ name: s.name, uid: s.uid, k: k, at: num(u.ts), s: num(u.s), t: num(u.t || u.n), pct: num(u.t || u.n) ? Math.round(num(u.s) * 100 / num(u.t || u.n)) : num(u.pct) });
      });
      if (p.final && num(p.final.ts) && num(p.final.ts) >= ws) {
        exams.push({ name: s.name, uid: s.uid, k: 'final', at: num(p.final.ts), s: num(p.final.r), t: num(p.final.t), pct: num(p.final.pct) });
      }
    });
    exams.sort(function (a, b) { return b.at - a.at; });

    /* ٢) محاولات امتحان تالتة إعدادي */
    var p3 = (D.p3 || []).filter(function (r) { return num(r.at) >= ws && !TEST_RE.test(String(r.n || '')); }).sort(function (a, b) { return num(b.at) - num(a.at); });

    /* ٣) نشاط الدروس: آخر تحديث لإجابات الطالب */
    var lessons = [];
    list.forEach(function (s) {
      var rec = D.picks[s.uid];
      if (!rec || !rec.at || rec.at < ws) return;
      var ess = 0, mcq = 0;
      Object.keys(rec.picks || {}).forEach(function (k) {
        if (k.indexOf('essay:') === 0) { if (wc(rec.picks[k]) >= MIN_WORDS) ess++; }
        else if (/^(assess|comp)-/.test(k)) mcq++;
      });
      if (ess || mcq) lessons.push({ name: s.name, uid: s.uid, at: rec.at, ess: ess, mcq: mcq });
    });
    lessons.sort(function (a, b) { return b.at - a.at; });

    /* ٤) مين مافتحش الأسبوع ده */
    var active = {};
    exams.forEach(function (e) { active[e.uid] = 1; });
    lessons.forEach(function (l) { active[l.uid] = 1; });
    list.forEach(function (s) { if (D.picks[s.uid] && num(D.picks[s.uid].at) >= ws) active[s.uid] = 1; });
    var absent = list.filter(function (s) { return !active[s.uid]; });

    /* ٥) متوسط درجات كل درس (من الإجابات المحفوظة + مفاتيح السيرفر) */
    var per = [];
    lessonStruct().forEach(function (L) {
      var key = (D.keys && D.keys[L.id] && D.keys[L.id].mcq) ? D.keys[L.id].mcq : null;
      var solved = 0, sum = 0, right = 0, tot = 0;
      list.forEach(function (s) {
        var rec = D.picks[s.uid]; if (!rec) return;
        var pk = rec.picks || {}, answered = 0;
        L.mcq.forEach(function (i) { if (pk['assess-' + L.id + '-' + i] !== undefined || pk['comp-' + L.id + '-' + i] !== undefined) answered++; });
        if (!L.mcq.length || answered < L.mcq.length) return;
        if (!key) return;
        var r = 0, t = 0;
        for (var i = 0; i < key.length; i++) {
          if (key[i] === null || key[i] === undefined) continue;
          t++;
          var v = pk['assess-' + L.id + '-' + i];
          if (v === undefined) v = pk['comp-' + L.id + '-' + i];
          if (v !== undefined && v !== null && v !== '' && Number(v) === Number(key[i])) r++;
        }
        if (!t) return;
        solved++; right += r; tot += t; sum += Math.round(r * 100 / t);
      });
      per.push({ id: L.id, title: L.title, unit: L.unit, solved: solved, avg: solved ? Math.round(sum / solved) : null, right: right, tot: tot });
    });

    /* ٦) الأكواد اللي اتفتحت على أكتر من جهاز (أو حاول حد يفتحها على جهاز زيادة) */
    var devs = (D.dev || []).filter(function (r) { return (r.devs || []).length >= 2 || (r.blocked || []).length; })
      .map(function (r) {
        var bl = (r.blocked || []).slice(-5).reverse();
        return { code: String(r.code || ''), name: String(r.name || ''), n: (r.devs || []).length, revoked: !!r.revoked, blocked: bl, at: num(r.at), last: bl.length ? num(bl[0].at) : 0 };
      })
      .sort(function (a, b) { return (b.last || b.at) - (a.last || a.at); });

    return { list: list, ws: ws, now: now, exams: exams, p3: p3, lessons: lessons, absent: absent, per: per, devs: devs };
  }

  /* ---------- كارت تقرير الأسبوع ---------- */
  function chip(txt, cls) { return '<span class="px-2 py-0.5 rounded-lg text-xs font-bold ' + cls + '">' + txt + '</span>'; }

  function reportHtml() {
    var C = compute();
    var n = C.list.length;
    var activeN = n - C.absent.length;
    var h = '<h3 class="text-lg font-extrabold text-slate-900 dark:text-white">📅 تقرير الأسبوع</h3>';
    h += '<div class="text-xs font-bold text-slate-600 dark:text-slate-300 leading-relaxed">الأسبوع من <span dir="ltr">' + dayName(C.ws) + '</span> لحد دلوقتي — بيتحدّث لوحده كل شوية. الأرقام من تسليمات السيرفر وإجابات الطلاب المحفوظة.</div>';
    if (D.err === 'net') h += '<div class="rounded-xl p-3 text-xs font-extrabold bg-amber-50 text-amber-900 border border-amber-300">مش قادر أوصل للسيرفر دلوقتي — الأرقام اللي تحت من آخر قراءة ناجحة.</div>';

    /* أرقام كبيرة */
    h += '<div class="grid grid-cols-2 sm:grid-cols-4 gap-2">' +
      '<div class="rounded-xl p-3 border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/40"><div class="text-xs font-extrabold text-blue-900 dark:text-blue-200">طلاب نشطين</div><div class="text-2xl font-extrabold text-blue-800 dark:text-blue-300" dir="ltr">' + latn(activeN) + ' / ' + latn(n) + '</div></div>' +
      '<div class="rounded-xl p-3 border border-teal-200 dark:border-teal-900 bg-teal-50 dark:bg-teal-950/40"><div class="text-xs font-extrabold text-teal-900 dark:text-teal-200">تسليمات امتحانات</div><div class="text-2xl font-extrabold text-teal-800 dark:text-teal-300" dir="ltr">' + latn(C.exams.length) + '</div></div>' +
      '<div class="rounded-xl p-3 border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40"><div class="text-xs font-extrabold text-amber-900 dark:text-amber-200">محاولات تالتة إعدادي</div><div class="text-2xl font-extrabold text-amber-800 dark:text-amber-300" dir="ltr">' + latn(C.p3.length) + '</div></div>' +
      '<div class="rounded-xl p-3 border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40"><div class="text-xs font-extrabold text-rose-900 dark:text-rose-200">مافتحوش الأسبوع</div><div class="text-2xl font-extrabold text-rose-800 dark:text-rose-300" dir="ltr">' + latn(C.absent.length) + '</div></div>' +
      '</div>';

    /* اللي حلّوا */
    h += '<div class="text-sm font-extrabold text-slate-900 dark:text-white pt-1">✅ اللي حلّوا الأسبوع ده</div>';
    if (!C.exams.length && !C.lessons.length && !C.p3.length) {
      h += '<div class="text-xs font-bold text-slate-500 dark:text-slate-400">مفيش أي تسليم أو نشاط على الأسئلة الأسبوع ده لحد دلوقتي.</div>';
    } else {
      var byUid = {};
      function add(uid, name, line) {
        var k = uid || ('n:' + name);
        byUid[k] = byUid[k] || { name: name, lines: [] };
        byUid[k].lines.push(line);
      }
      C.exams.forEach(function (e) {
        add(e.uid, e.name, '<b>' + esc(examName(e.k)) + '</b> — <span dir="ltr">' + latn(e.s) + '/' + latn(e.t) + '</span> (' + latn(e.pct) + '%) — ' + when(e.at));
      });
      C.p3.forEach(function (r) {
        add('p3:' + (r.d || ''), r.n ? String(r.n) : ('جهاز #' + String(r.d || '—')), '<b>امتحان تالتة إعدادي</b> — <span dir="ltr">' + latn(r.r) + '/' + latn(r.t) + '</span> (' + pct(r.r, r.t) + '%) — ' + when(r.at));
      });
      C.lessons.forEach(function (l) {
        add(l.uid, l.name, 'شغل على أسئلة الدروس — <span dir="ltr">' + latn(l.mcq) + '</span> اختياري و<span dir="ltr">' + latn(l.ess) + '</span> مقالي — ' + when(l.at));
      });
      var rows = Object.keys(byUid).map(function (k) { return byUid[k]; })
        .sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'ar'); });
      h += '<div class="space-y-2">';
      rows.forEach(function (r) {
        h += '<div class="' + ROW + '"><div class="text-sm font-extrabold text-slate-900 dark:text-white">' + esc(r.name) + '</div>' +
          '<div class="text-xs font-bold text-slate-600 dark:text-slate-300 leading-relaxed">' + r.lines.join('<br>') + '</div></div>';
      });
      h += '</div>';
    }

    /* اللي مافتحوش */
    h += '<div class="text-sm font-extrabold text-slate-900 dark:text-white pt-1">⚠️ مافتحوش المنصة الأسبوع ده</div>';
    if (!C.absent.length) h += '<div class="text-xs font-bold text-emerald-700 dark:text-emerald-300">كل الطلاب عندهم نشاط الأسبوع ده ✅</div>';
    else {
      h += '<div class="' + ROW + '"><div class="text-xs font-extrabold text-rose-700 dark:text-rose-300 leading-relaxed">' +
        C.absent.map(function (s) { return esc(s.name); }).join('، ') + '</div></div>';
    }

    /* أكواد الأجهزة */
    h += '<div class="text-sm font-extrabold text-slate-900 dark:text-white pt-1">🔐 أكواد اتفتحت على أجهزة</div>';
    if (!D.dev) h += '<div class="text-xs font-bold text-slate-500 dark:text-slate-400">بيانات الأجهزة مش متاحة دلوقتي.</div>';
    else if (!C.devs.length) h += '<div class="text-xs font-bold text-emerald-700 dark:text-emerald-300">مفيش كود اتفتح على أكتر من جهاز ✅</div>';
    else {
      h += '<div class="space-y-2">';
      C.devs.slice(0, 12).forEach(function (r) {
        h += '<div class="' + ROW + '"><div class="flex flex-wrap items-center justify-between gap-2">' +
          '<div class="text-xs font-extrabold text-slate-900 dark:text-white" style="flex:1 1 9rem"><span dir="ltr">' + esc(r.code) + '</span>' + (r.name ? ' — ' + esc(r.name) : '') + (r.revoked ? ' (ملغي)' : '') + '</div>' +
          chip('أجهزة ' + latn(r.n), r.n >= 2 ? 'bg-amber-100 text-amber-900' : 'bg-slate-200 text-slate-700') +
          (r.blocked.length ? chip('محاولات زيادة ' + latn(r.blocked.length), 'bg-rose-100 text-rose-900') : '') +
          '</div>' +
          (r.blocked.length ? '<div class="text-[11px] font-bold text-rose-700 dark:text-rose-300 leading-relaxed">جهاز زيادة حاول: ' + r.blocked.map(function (b) { return when(b.at); }).join('، ') + '</div>' : '') +
          '</div>';
      });
      h += '</div>';
      h += '<div class="text-[11px] font-bold text-slate-500 dark:text-slate-400 leading-relaxed">الكود المسموح له جهازين (موبايل + لابتوب). أي محاولة من جهاز تالت بتتسجل هنا بوقتها والسيرفر بيرفضها.</div>';
    }

    /* متوسط درجات كل درس */
    h += '<details class="rounded-2xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800">' +
      '<summary class="cursor-pointer list-none p-3.5 font-extrabold text-sm text-slate-900 dark:text-white">📊 متوسط درجات كل درس (عدد اللي حلّوا + متوسط النسبة) ▾</summary><div class="px-3.5 pb-3.5 space-y-2">';
    if (!D.keys) h += '<div class="text-xs font-bold text-amber-800 dark:text-amber-300">مفاتيح التصحيح مش محمّلة، فالمتوسطات مش ظاهرة دلوقتي.</div>';
    var lastUnit = '';
    C.per.forEach(function (L) {
      if (L.unit !== lastUnit) { h += '<div class="pt-1 text-xs font-extrabold text-slate-700 dark:text-slate-200">' + esc(L.unit) + '</div>'; lastUnit = L.unit; }
      h += '<div class="flex flex-wrap items-center justify-between gap-2 ' + ROW + '">' +
        '<div class="text-xs font-extrabold text-slate-900 dark:text-white" style="flex:1 1 10rem">' + esc(L.id) + ' - ' + esc(L.title) + '</div>' +
        '<div class="flex items-center gap-1.5">' +
        chip('حلّوه ' + latn(L.solved) + '/' + latn(C.list.length), L.solved ? 'bg-blue-100 text-blue-900' : 'bg-slate-200 text-slate-700') +
        (L.avg === null ? chip('مفيش درجات', 'bg-slate-200 text-slate-700') : chip('متوسط ' + latn(L.avg) + '%', L.avg >= 70 ? 'bg-emerald-100 text-emerald-900' : (L.avg >= 50 ? 'bg-amber-100 text-amber-900' : 'bg-rose-100 text-rose-900'))) +
        '</div></div>';
    });
    h += '<div class="text-[11px] font-bold text-slate-500 dark:text-slate-400 leading-relaxed">«حلّوه» = طلاب جاوبوا كل أسئلة الاختياري في الدرس. المتوسط محسوب من إجاباتهم المحفوظة على حساباتهم بمفاتيح التصحيح، يعني من بداية الترم مش الأسبوع ده بس.</div>';
    h += '</div></details>';

    /* البند 9: من غير ما السيرفر يرد، «جاري التحديث» و«آخر تحديث: —» كانوا بيفضلوا
       دقيقة كاملة من غير أي تفسير. بعد 9 ثواني بنقول للمعلم إن السيرفر بطيء
       ونديله زرار تحديث واضح. */
    var slow = !!(D.loading && !D.at && D.startedAt && (Date.now() - D.startedAt > 9000));
    h += '<div class="flex flex-wrap items-center justify-between gap-2"><span class="text-xs font-bold ' + (slow ? 'text-amber-800 dark:text-amber-300' : 'text-slate-500 dark:text-slate-400') + '">' + (slow ? 'السيرفر بطيء — البيانات لسه مجاتش. اضغط تحديث.' : ('آخر تحديث: ' + (D.at ? when(D.at) : '—'))) + '</span>' +
      '<button type="button" data-ti-refresh="1" class="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-extrabold">' + (D.loading ? '⏳ جاري التحديث' : '🔄 تحديث') + '</button></div>';
    return h;
  }

  function cardHost() {
    var list = document.getElementById('td-students-list');
    if (!list) return null;
    var host = document.getElementById('ti-card');
    if (!host) {
      host = document.createElement('div'); host.id = 'ti-card'; host.className = CARD;
      var card = list.parentElement;
      card.parentElement.insertBefore(host, card);
      host.addEventListener('click', function (ev) {
        var t = ev.target.closest && ev.target.closest('button'); if (!t) return;
        if (t.getAttribute('data-ti-refresh')) loadAll(true);
      });
    }
    return host;
  }

  function render() {
    if (!isTeacher()) { var old = document.getElementById('ti-card'); if (old) old.remove(); return; }
    var host = cardHost(); if (!host) return;
    try { host.innerHTML = reportHtml(); } catch (e) { host.innerHTML = '<h3 class="text-lg font-extrabold text-slate-900 dark:text-white">📅 تقرير الأسبوع</h3><div class="text-xs font-bold text-rose-700">حصل خطأ في تجهيز التقرير — اضغط تحديث.</div>'; }
  }

  /* ---------- جرس إشعارات المعلم ---------- */
  /*
     بيجمّع الإشعارات الجديدة بالعدد (مش إشعار لكل طالب) عشان الجرس مايبقاش مزعج.
   */
  function groups() {
    var C = compute();
    var seen = lsGet(SEEN_KEY, { at: 0 });
    var last = num(seen.at);
    var out = [], byExam = {};
    C.exams.forEach(function (e) {
      if (e.at <= last) return;
      byExam[e.k] = byExam[e.k] || { k: e.k, n: 0, at: 0, names: [] };
      byExam[e.k].n++; byExam[e.k].at = Math.max(byExam[e.k].at, e.at);
      if (byExam[e.k].names.indexOf(e.name) < 0) byExam[e.k].names.push(e.name);
    });
    Object.keys(byExam).forEach(function (k) {
      var g = byExam[k];
      out.push({ icon: '📝', title: g.n + ' تسليم جديد في ' + examName(k), sub: 'آخر تسليم ' + when(g.at) + ' — ' + g.names.slice(0, 4).join('، ') + (g.names.length > 4 ? ' وغيرهم' : ''), go: 'td-students-list' });
    });
    var newEssays = C.lessons.filter(function (l) { return l.at > last && l.ess > 0; });
    if (newEssays.length) {
      var at = Math.max.apply(null, newEssays.map(function (l) { return l.at; }));
      out.push({ icon: '✍️', title: newEssays.length + ' طالب عندهم إجابات مقالية جديدة', sub: 'محتاجة نظرتك — آخر تحديث ' + when(at) + ' — ' + newEssays.slice(0, 4).map(function (l) { return l.name; }).join('، ') + (newEssays.length > 4 ? ' وغيرهم' : ''), go: 'av-card' });
    }
    var newDev = (C.devs || []).filter(function (r) { return r.last && r.last > last; });
    if (newDev.length) {
      out.push({ icon: '🔐', title: newDev.length + ' كود حاول يتفتح على جهاز زيادة', sub: 'آخر محاولة ' + when(newDev[0].last) + ' — ' + newDev.slice(0, 3).map(function (r) { return r.code + (r.name ? ' (' + r.name + ')' : ''); }).join('، '), go: 'ti-card' });
    }
    var newP3 = C.p3.filter(function (r) { return num(r.at) > last; });
    if (newP3.length) {
      out.push({ icon: '🧪', title: newP3.length + ' محاولة جديدة في امتحان تالتة إعدادي', sub: 'آخر محاولة ' + when(newP3[0].at), go: 'p3a-card' });
    }
    return out;
  }

  function bellCss() {
    if (document.getElementById('ti-style')) return;
    var s = document.createElement('style'); s.id = 'ti-style';
    s.textContent = '#ti-btn{position:relative;display:flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius:12px;border:1px solid #cbd5e1;background:#f8fafc;cursor:pointer;font-size:16px}' +
      '#ti-btn:hover{background:#eef2f7}' +
      '#ti-btn .ti-b{position:absolute;top:-4px;left:-4px;min-width:17px;height:17px;border-radius:999px;background:#dc2626;color:#fff;font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center;padding:0 4px}' +
      '#ti-panel{position:fixed;z-index:90;width:min(94vw,380px);max-height:70vh;overflow:auto;background:#fff;border:1px solid #e2e8f0;border-radius:16px;box-shadow:0 10px 30px rgba(15,23,42,.18);padding:10px;font-family:inherit}' +
      '#ti-panel h4{margin:2px 4px 8px;font-size:14px;font-weight:800;color:#0f172a}' +
      '#ti-panel .ti-a{display:flex;gap:8px;align-items:flex-start;padding:9px;border-radius:12px;cursor:pointer}' +
      '#ti-panel .ti-a:hover{background:#f1f5f9}' +
      '#ti-panel .ti-t{font-size:13px;font-weight:800;color:#0f172a;line-height:1.5}' +
      '#ti-panel .ti-s{font-size:11px;font-weight:700;color:#64748b;line-height:1.6}' +
      '#ti-panel .ti-e{font-size:12px;font-weight:700;color:#475569;padding:10px;text-align:center}' +
      'html.dark #ti-btn{background:#1e293b;border-color:#334155}' +
      'html.dark #ti-panel{background:#1e293b;border-color:#334155}' +
      'html.dark #ti-panel h4,html.dark #ti-panel .ti-t{color:#f1f5f9}' +
      'html.dark #ti-panel .ti-a:hover{background:#0f172a}';
    document.head.appendChild(s);
  }
  function placePanel() {
    if (!btn || !panel) return;
    var r = btn.getBoundingClientRect();
    var w = Math.min(window.innerWidth * 0.94, 380);
    var left = Math.max(8, Math.min(window.innerWidth - w - 8, r.right - w));
    panel.style.top = Math.round(r.bottom + 8) + 'px';
    panel.style.left = Math.round(left) + 'px';
  }
  function closePanel() { OPEN = false; if (panel) { panel.remove(); panel = null; } }
  function renderBell() {
    if (!btn) return;
    var g = groups();
    if (badge) { badge.textContent = g.length ? String(g.length) : ''; badge.style.display = g.length ? 'flex' : 'none'; }
    if (!OPEN) return;
    bellCss();
    if (!panel) { panel = document.createElement('div'); panel.id = 'ti-panel'; document.body.appendChild(panel); }
    var h = '<h4>🔔 إشعارات المعلم</h4>' +
      (g.length ? '<button type="button" id="ti-all" style="display:block;width:calc(100% - 8px);margin:0 4px 8px;padding:8px 10px;border-radius:10px;border:1px solid #cbd5e1;background:#f1f5f9;color:#0f172a;font-family:inherit;font-size:12px;font-weight:900;cursor:pointer">✅ تعليم الكل كمقروء</button>' : '');
    if (!g.length) h += '<div class="ti-e">مفيش جديد من آخر مرة فتحت الإشعارات ✅</div>';
    g.forEach(function (a, i) {
      h += '<div class="ti-a" data-i="' + i + '"><span style="font-size:16px">' + a.icon + '</span><span><span class="ti-t">' + esc(a.title) + '</span><br><span class="ti-s">' + esc(a.sub) + '</span></span></div>';
    });
    panel.innerHTML = h;
    var allBtn = document.getElementById('ti-all');
    if (allBtn) allBtn.onclick = function () {
      lsSet(SEEN_KEY, { at: Date.now() });
      closePanel(); renderBell();
    };
    Array.prototype.forEach.call(panel.querySelectorAll('.ti-a'), function (el) {
      el.onclick = function () {
        var a = g[Number(el.getAttribute('data-i'))];
        try {
          var t = document.getElementById(a.go);
          if (t) { t.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
        } catch (e) {}
        lsSet(SEEN_KEY, { at: Date.now() });
        closePanel(); renderBell();
      };
    });
    placePanel();
  }
  function togglePanel() {
    if (OPEN) { closePanel(); return; }
    OPEN = true; renderBell();
  }
  function mountBell() {
    if (btn) return true;
    if (!isTeacher()) return false;
    var anchor = document.getElementById('header-account-btn');
    if (!anchor || !anchor.parentElement) return false;
    bellCss();
    btn = document.createElement('button');
    btn.type = 'button'; btn.id = 'ti-btn'; btn.title = 'إشعارات المعلم'; btn.setAttribute('aria-label', 'إشعارات المعلم');
    btn.innerHTML = '🔔<span class="ti-b" style="display:none"></span>';
    badge = btn.querySelector('.ti-b');
    btn.onclick = function (e) { e.stopPropagation(); togglePanel(); };
    anchor.parentElement.insertBefore(btn, anchor);
    document.addEventListener('click', function (e) {
      if (!OPEN) return;
      if (panel && panel.contains(e.target)) return;
      if (btn && btn.contains(e.target)) return;
      closePanel();
    });
    window.addEventListener('resize', placePanel);
    return true;
  }

  function tick() {
    try {
      if (!isTeacher()) { if (btn) { btn.remove(); btn = null; badge = null; } closePanel(); return; }
      mountBell();
      renderBell();
    } catch (e) {}
  }

  function boot() {
    var n = 0;
    var t = setInterval(function () {
      tick();
      if (++n > 240) clearInterval(t);
    }, 800);
    var first = setInterval(function () {
      if (isTeacher() && document.getElementById('td-students-list')) { clearInterval(first); loadAll(false); }
    }, 1500);
    setTimeout(function () { clearInterval(first); }, 60000);
  }

  /* تحديث دوري هادئ: السيرفر كل دقيقتين، وإجابات الطلاب كل ١٠ دقايق */
  setInterval(function () {
    if (!isTeacher()) return;
    var host = document.getElementById('ti-card');
    if (host && host.offsetParent !== null && !document.hidden) loadAll(false);
  }, 120000);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.ictTeacherInsightsRefresh = function () { loadAll(true); };
})();
