/* =====================================================================
   كارت «أصعب الأسئلة» في لوحة المعلم
   ---------------------------------------------------------------------
   لكل سؤال موضوعي: عدد الطلاب اللي جاوبوه، ونسبة اللي جاوبوه صح،
   والترتيب من الأصعب (أقل نسبة صح) للأسهل. بيتفلتر بالمادة (تانية
   بكالوريا / تالتة إعدادي) وبالوحدة (الفصل أو الوحدة).
   ---------------------------------------------------------------------
   منين بتيجي الأرقام:
   • تانية بكالوريا: إجابات الطلاب المحفوظة في حساب كل طالب
     (students/<uid>/assessData/picks) — نفس المصدر اللي بتقرأه بطاقة
     متابعة الدروس. مفتاح التصحيح من السيرفر (teacher.answers) ونص السؤال
     من data/t1-questions.js. بنعدّ إجابة الدرس (assess-) وإجابة الشامل
     (comp-) لنفس السؤال مع بعض.
   • تالتة إعدادي: سجل محاولات الامتحان الشامل على السيرفر
     (teacher.p3attempts). كل محاولة بقت بتحفظ قائمة أسئلة الورقة (q)
     والأسئلة اللي الطالب غلط فيها (w)، والكارت بيجمعهم. المحاولات اللي
     اتسجلت قبل التحديث ده ملهاش q/w فمش بتتحسب.
   ---------------------------------------------------------------------
   الكارت قراءة بس: مفيش أي كتابة أو تغيير في بيانات أي طالب.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__hqLoaded) return; window.__hqLoaded = true;

  /*
     حالة الكارت: المادة (t2 = تانية بكالوريا، p3 = تالتة إعدادي)، الوحدة المختارة،
     الصفوف المحسوبة، وآخر تحديث. limit = كام سؤال يتعرض في المرة (40).
   */
  var ST = { mat: 't2', unit: '', rows: null, err: '', busy: false, at: 0, limit: 40, note: '' };
  var KEYS = null;          /* مفاتيح تصحيح تانية بكالوريا (mcq لكل درس) */
  var P3 = null;            /* بيانات دروس تالتة إعدادي (نص الأسئلة) */
  var PICKS = null;         /* إجابات كل طالب: {uid: picks} */
  var ATT = null;           /* محاولات تالتة إعدادي من السيرفر */

  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  /* المعلم بس: نفس الطريقة اللي باقي كروت اللوحة بتعتمد عليها */
  function isTeacher() {
    try {
      if (window.appState && appState.isTeacherMode) return true;
      var el = document.getElementById('td-students-list');
      if (el) { var r = el.getBoundingClientRect ? el.getBoundingClientRect() : null; if (!r || r.width > 0 || r.height > 0) return true; }
      if (document.getElementById('rc-list')) return true;
      return false;
    } catch (e) { return false; }
  }
  function cs() { var c = window.cloudStore; return (c && c.ready && c.db) ? c : null; }
  function tokenP() {
    try {
      var c = cs(), u = c && c.auth && c.auth.currentUser;
      if (!u) return Promise.resolve('');
      return u.getIdToken().then(function (t) { return t || ''; }).catch(function () { return ''; });
    } catch (e) { return Promise.resolve(''); }
  }
  function post(action, extra) {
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
  /* الطلاب الحقيقيين بس (من غير حسابات الاختبار ولا حساب المعاينة) */
  function students() {
    var out = [], reg = {};
    try { reg = (typeof studentsRegistry !== 'undefined' && studentsRegistry) ? studentsRegistry : {}; } catch (e) { reg = {}; }
    Object.keys(reg).forEach(function (k) {
      var s = reg[k]; if (!s) return;
      if (s.username === 'mr_walid_preview') return;
      var marks = [String(s.uid || ''), String(k), String(s.email || ''), String(s.username || ''), String(s.fullName || '')];
      for (var i = 0; i < marks.length; i++) {
        var v = marks[i].toLowerCase();
        if (v.indexOf('instinct.t2test') === 0 || v.indexOf('instinct test') === 0 || v.indexOf('اختبار instinct') === 0) return;
        if (v === 'rbthqdit4bua0gukfqn k0egifpv1'.replace(/ /g, '')) return;
      }
      var uid = /^[A-Za-z0-9]{20,}$/.test(String(s.uid || '')) ? String(s.uid) : (/^[A-Za-z0-9]{20,}$/.test(String(k)) ? String(k) : '');
      if (!uid) return;
      out.push({ uid: uid, name: String(s.fullName || s.username || '') });
    });
    return out;
  }
  /* قراءة إجابات كل الطلاب (بحد أقصى ٤ قراءات في نفس الوقت) */
  function loadPicks(list) {
    var c = cs();
    if (!c || !list.length) return Promise.resolve({});
    var out = {}, i = 0;
    return new Promise(function (resolve) {
      var active = 0, done = 0;
      function next() {
        if (i >= list.length) { if (done === list.length) resolve(out); return; }
        var st = list[i++];
        active++;
        c.getDoc(c.doc(c.db, 'artifacts', c.appId, 'public', 'data', 'students', st.uid, 'assessData', 'picks'))
          .then(function (snap) { if (snap && snap.exists()) { var d = snap.data() || {}; out[st.uid] = d.picks || {}; } })
          .catch(function () { })
          .then(function () {
            active--; done++;
            if (done === list.length) resolve(out); else if (active < 4) next();
          });
      }
      for (var k = 0; k < Math.min(4, list.length); k++) next();
    });
  }
  function loadP3() {
    if (window.PREP3) return Promise.resolve(window.PREP3);
    if (P3) return Promise.resolve(P3);
    return new Promise(function (resolve) {
      var s = document.createElement('script');
      s.src = 'data/prep3-data.js?v=21';
      s.onload = function () { P3 = window.PREP3 || null; resolve(P3); };
      s.onerror = function () { resolve(null); };
      document.head.appendChild(s);
    });
  }
  function cur() { try { return window.ictCurriculum ? window.ictCurriculum() : []; } catch (e) { return []; } }

  /* ---------------- الحساب ---------------- */
  /*
     حساب تانية بكالوريا: لكل سؤال بنعد كام طالب جاوبه وكام واحد صح،
     من إجابات الطلاب المحفوظة + مفتاح التصحيح من السيرفر. النسبة = صح ÷ اللي جاوبوا.
   */
  function t2Stats() {
    var T = (typeof T1_QUESTIONS !== 'undefined') ? T1_QUESTIONS : null;
    if (!T || !KEYS || !PICKS) return [];
    var uids = Object.keys(PICKS), out = [];
    cur().forEach(function (ch) {
      (ch.lessons || []).forEach(function (L) {
        var k = KEYS[L.id]; if (!k || !k.mcq) return;
        var items = T[L.id] || [];
        items.forEach(function (x, i) {
          var correct = k.mcq[i];
          if (typeof correct !== 'number') return;   /* مقالي أو مفيش مفتاح */
          var ans = 0, right = 0;
          uids.forEach(function (uid) {
            var p = PICKS[uid] || {};
            var v = p['assess-' + L.id + '-' + i];
            if (v === undefined) v = p['comp-' + L.id + '-' + i];
            if (v === undefined || v === null || v === '') return;
            ans++;
            if (Number(v) === correct) right++;
          });
          out.push({ mat: 't2', unit: String(ch.id), unitName: ch.title, lid: L.id, lesson: L.title, q: String(x.q || ''), ans: ans, right: right, tries: uids.length });
        });
      });
    });
    return out;
  }
  /*
     حساب تالتة إعدادي: من محاولات الامتحان الشامل على السيرفر (q = أسئلة الورقة،
     w = اللي الطالب غلط فيها). المحاولات القديمة اللي ملهاش q/w مش بتتحسب.
   */
  function p3Stats() {
    if (!ATT || !P3) return [];
    var byKey = {};
    ATT.forEach(function (r) {
      var q = String(r.q || ''); if (!q) return;
      var wl = (',' + String(r.w || '') + ',');
      q.split(',').forEach(function (key) {
        if (!key) return;
        var e = byKey[key] || (byKey[key] = { ans: 0, right: 0 });
        e.ans++;
        if (wl.indexOf(',' + key + ',') < 0) e.right++;
      });
    });
    var out = [];
    (P3.lessons || []).forEach(function (L) {
      ['tf', 'mcq'].forEach(function (kind) {
        (L[kind] || []).forEach(function (q, i) {
          var e = byKey[L.id + ':' + kind + ':' + i];
          if (!e) return;
          out.push({ mat: 'p3', unit: String(L.unit), unitName: 'الوحدة ' + (Number(L.unit) === 1 ? 'الأولى' : 'التانية'), lid: L.id, lesson: L.title, q: String(q.q || ''), ans: e.ans, right: e.right, tries: ATT.length });
        });
      });
    });
    return out;
  }
  function sorted(rows) {
    return rows.slice().sort(function (a, b) {
      var pa = a.ans ? a.right / a.ans : 1, pb = b.ans ? b.right / b.ans : 1;
      if (pa !== pb) return pa - pb;
      if (b.ans !== a.ans) return b.ans - a.ans;
      return String(a.lid).localeCompare(String(b.lid));
    });
  }
  function unitList(rows) {
    var seen = {}, out = [];
    rows.forEach(function (r) { if (!seen[r.unit]) { seen[r.unit] = 1; out.push({ id: r.unit, name: r.unitName }); } });
    return out;
  }

  /* ---------------- الشكل ---------------- */
  var CSS = '#hq-card{background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:16px;box-shadow:0 1px 2px rgba(0,0,0,.04);margin-bottom:16px}' +
    '#hq-card h3{font-size:18px;font-weight:800;color:#0f172a;margin:0 0 4px}' +
    '#hq-card .hq-sub{font-size:12px;color:#475569;font-weight:700;line-height:1.9}' +
    '#hq-card .hq-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0}' +
    '#hq-card .hq-tab{border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;font-weight:800;font-size:12px;padding:7px 14px;border-radius:999px;cursor:pointer}' +
    '#hq-card .hq-tab.on{background:#0f766e;border-color:#0f766e;color:#fff}' +
    '#hq-card select{font-family:inherit;font-weight:700;font-size:12px;padding:7px 10px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;max-width:100%}' +
    '#hq-card button.hq-rf{margin-inline-start:auto;font-size:12px;font-weight:800;padding:7px 14px;border-radius:999px;background:#0f766e;color:#fff;border:0;cursor:pointer}' +
    '#hq-card .hq-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid #e2e8f0;border-radius:12px}' +
    '#hq-card table{border-collapse:separate;border-spacing:0;width:100%;min-width:640px;font-size:13px}' +
    '#hq-card th,#hq-card td{padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:right;vertical-align:top}' +
    '#hq-card th{background:#f1f5f9;color:#0f172a;font-weight:800;white-space:nowrap;font-size:12px}' +
    '#hq-card td.hq-n{text-align:center;color:#64748b;font-weight:800;width:34px}' +
    '#hq-card td.hq-q{font-weight:700;color:#0f172a;line-height:1.7}' +
    '#hq-card td.hq-l{font-size:11px;color:#475569;white-space:nowrap}' +
    '#hq-card td.hq-a{text-align:center;font-weight:800;white-space:nowrap;direction:ltr}' +
    '#hq-card .hq-pc{font-weight:900;display:block}' +
    '#hq-card .hq-mini{font-size:10px;color:#64748b;font-weight:700}' +
    '#hq-card .bad{color:#b91c1c}#hq-card .mid{color:#b45309}#hq-card .ok{color:#166534}' +
    '#hq-card .hq-msg{font-size:12px;font-weight:700;color:#475569;padding:12px;text-align:center}' +
    '#hq-card .hq-more{display:block;margin:10px auto 0;font-size:12px;font-weight:800;padding:8px 16px;border-radius:999px;border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;cursor:pointer}' +
    'html.dark #hq-card{background:#1e293b;border-color:#334155}html.dark #hq-card h3{color:#f1f5f9}' +
    'html.dark #hq-card .hq-sub,html.dark #hq-card .hq-msg,html.dark #hq-card td.hq-l{color:#cbd5e1}' +
    'html.dark #hq-card .hq-wrap,html.dark #hq-card th,html.dark #hq-card td{border-color:#334155}' +
    'html.dark #hq-card th{background:#0f172a;color:#f1f5f9}html.dark #hq-card td.hq-q{color:#f1f5f9}' +
    'html.dark #hq-card .hq-tab{background:#0f172a;border-color:#334155;color:#e2e8f0}' +
    'html.dark #hq-card .hq-tab.on{background:#0d9488;border-color:#0d9488;color:#fff}' +
    'html.dark #hq-card select{background:#0f172a;border-color:#334155;color:#e2e8f0}' +
    'html.dark #hq-card .bad{color:#fca5a5}html.dark #hq-card .mid{color:#fcd34d}html.dark #hq-card .ok{color:#86efac}' +
    '@media (min-width:768px){#hq-card{padding:24px}}';

  function style() {
    if (document.getElementById('hq-style')) return;
    var st = document.createElement('style'); st.id = 'hq-style'; st.textContent = CSS; document.head.appendChild(st);
  }
  function card() {
    var c = document.getElementById('hq-card');
    if (c) return c;
    var rc = document.getElementById('rc-list');
    var host = rc ? rc.parentElement : null;
    if (!host) return null;
    c = document.createElement('div'); c.id = 'hq-card';
    var p3a = document.getElementById('p3a-card');
    if (p3a && p3a.parentElement === host) host.insertBefore(c, p3a);
    else if (rc) host.insertBefore(c, rc);
    else host.appendChild(c);
    return c;
  }
  function pct(r, a) { return a ? Math.round(r * 100 / a) : 0; }
  function cls(p) { return p < 50 ? 'bad' : (p < 75 ? 'mid' : 'ok'); }

  function paint() {
    if (!isTeacher()) { var old = document.getElementById('hq-card'); if (old) old.remove(); return; }
    var c = card(); if (!c) return;
    style();
    var rows = ST.rows;
    var html = '<h3>🎯 أصعب الأسئلة</h3>' +
      '<div class="hq-sub">كل سؤال موضوعي: كام طالب جاوبه، ونسبة اللي جاوبوه صح، والترتيب من الأصعب. الأرقام من إجابات الطلاب المحفوظة على المنصة، ومفيش أي تعديل في بياناتهم.</div>';
    html += '<div class="hq-bar">' +
      '<button type="button" class="hq-tab' + (ST.mat === 't2' ? ' on' : '') + '" data-mat="t2">تانية بكالوريا</button>' +
      '<button type="button" class="hq-tab' + (ST.mat === 'p3' ? ' on' : '') + '" data-mat="p3">تالتة إعدادي</button>' +
      '<select id="hq-unit"><option value="">كل الوحدات</option></select>' +
      '<button type="button" class="hq-rf" id="hq-rf">🔄 تحديث</button></div>';
    if (ST.err) {
      html += '<div class="hq-msg bad">' + esc(ST.err) + '</div>';
    } else if (rows === null) {
      html += '<div class="hq-msg">بنحمّل…</div>';
    } else {
      var all = sorted(rows);
      var units = unitList(all);
      var list = ST.unit ? all.filter(function (r) { return r.unit === ST.unit; }) : all;
      var withAns = list.filter(function (r) { return r.ans > 0; });
      html += '<div class="hq-sub" style="margin:6px 0">' + (withAns.length ? ('عدد الأسئلة اللي عليها إجابات: ' + withAns.length + (list.length > withAns.length ? (' من ' + list.length) : '')) : 'لسه مفيش إجابات على أسئلة القسم ده.') + (ST.note ? ' — ' + esc(ST.note) : '') + '</div>';
      if (withAns.length) {
        var shown = withAns.slice(0, ST.limit);
        html += '<div class="hq-wrap"><table><thead><tr><th>#</th><th>السؤال</th><th>الدرس</th><th>جاوبوه</th><th>نسبة الصح</th></tr></thead><tbody>';
        shown.forEach(function (r, i) {
          var p = pct(r.right, r.ans);
          html += '<tr><td class="hq-n">' + (i + 1) + '</td>' +
            '<td class="hq-q">' + esc(r.q.length > 160 ? r.q.slice(0, 160) + '…' : r.q) + '</td>' +
            '<td class="hq-l">' + esc(r.lesson) + '</td>' +
            '<td class="hq-a">' + r.ans + '</td>' +
            '<td class="hq-a"><span class="hq-pc ' + cls(p) + '">' + p + '%</span><span class="hq-mini">' + r.right + ' صح</span></td></tr>';
        });
        html += '</tbody></table></div>';
        if (withAns.length > shown.length) html += '<button type="button" class="hq-more" id="hq-more">اعرض المزيد (' + (withAns.length - shown.length) + ' سؤال)</button>';
      }
    }
    c.innerHTML = html;
    var sel = c.querySelector('#hq-unit');
    if (sel && rows) {
      var us = unitList(sorted(rows));
      us.forEach(function (u) {
        var o = document.createElement('option'); o.value = u.id; o.textContent = u.name;
        if (u.id === ST.unit) o.selected = true;
        sel.appendChild(o);
      });
      sel.onchange = function () { ST.unit = sel.value; ST.limit = 40; paint(); };
    }
    Array.prototype.forEach.call(c.querySelectorAll('[data-mat]'), function (b) {
      b.onclick = function () { var m = b.getAttribute('data-mat'); if (m === ST.mat) return; ST.mat = m; ST.unit = ''; ST.limit = 40; refresh(true); };
    });
    var rf = c.querySelector('#hq-rf');
    if (rf) rf.onclick = function () { refresh(true); };
    var mo = c.querySelector('#hq-more');
    if (mo) mo.onclick = function () { ST.limit += 40; paint(); };
  }

  /* ---------------- التحميل ---------------- */
  /*
     بتحدّث الأرقام: بتحمّل مفاتيح التصحيح وإجابات الطلاب مرة واحدة، وبتعيد الرسم.
     لو الضغط على تحديث (force) بتتجاهل الكاش.
   */
  function refresh(force) {
    if (!isTeacher()) return;
    if (ST.busy) return;
    if (!force && ST.rows && ST.rows.length && (Date.now() - ST.at) < 60000) { paint(); return; }
    var c = cs();
    if (!c || !c.auth || !c.auth.currentUser) {
      /* الجلسة بتتفتح بعد رسم اللوحة بشوية — بنستنى بدل ما نطلع رسالة على طول */
      if ((ST.aty || 0) < 12) {
        ST.aty = (ST.aty || 0) + 1; ST.busy = false;
        setTimeout(function () { refresh(true); }, 2500);
        if (!ST.rows) { ST.rows = []; ST.note = 'بنجهّز الجلسة…'; }
        paint(); return;
      }
      ST.err = 'لازم تكون داخل بحساب المعلم.'; ST.rows = ST.rows || []; paint(); return;
    }
    ST.aty = 0;
    ST.busy = true; ST.err = ''; ST.note = ''; paint();
    var jobs = [];
    if (ST.mat === 't2') {
      var list = students();
      /* سجل الطلاب بيوصل من السحابة بعد رسم اللوحة بشوية — بنستنى ونعيد المحاولة */
      if (!list.length && (ST.rty || 0) < 12) {
        ST.rty = (ST.rty || 0) + 1; ST.busy = false;
        setTimeout(function () { refresh(true); }, 2500);
        if (!ST.rows) { ST.rows = []; ST.note = 'بنجهّز قايمة الطلاب…'; }
        paint(); return;
      }
      ST.rty = 0;
      if (!KEYS) jobs.push(post('teacher.answers', {}).then(function (j) { if (j && j.ok && j.keys) KEYS = j.keys; else throw new Error('keys'); }));
      jobs.push(loadPicks(list).then(function (p) { PICKS = p; }));
      Promise.all(jobs).then(function () {
        ST.rows = t2Stats();
        if (!Object.keys(PICKS || {}).length) ST.note = 'مفيش طلاب مسجلين بيتقروا دلوقتي.';
        /* لو رجع صفر صفوف، غالبًا بنك الأسئلة أو المنهج لسه بيتحمّل في الصفحة —
           بنعيد المحاولة بدل ما نعرض «لسه مفيش إجابات» بالغلط (حصل فعليًا على اللايف). */
        if (!ST.rows.length && (ST.retry || 0) < 8) {
          ST.retry = (ST.retry || 0) + 1;
          ST.busy = false; ST.rows = null; ST.note = '';
          paint();
          setTimeout(function () { refresh(true); }, 1200);
          return;
        }
        ST.retry = 0;
        ST.at = Date.now(); ST.busy = false; paint();
      }).catch(function (e) {
        ST.busy = false;
        ST.err = (e && e.message === 'keys') ? 'مش قادر أجيب مفتاح التصحيح من السيرفر.' : 'مش قادر أقرا إجابات الطلاب دلوقتي.';
        ST.rows = ST.rows || []; paint();
      });
    } else {
      var p3p = loadP3();
      var attp = post('teacher.p3attempts', {}).then(function (j) { if (j && j.ok) ATT = j.rows || []; else throw new Error('att'); });
      Promise.all([p3p, attp]).then(function () {
        ST.rows = p3Stats();
        /* نفس حكاية تانية بكالوريا: الملفات بتحمّل بعد رسم الكارت، فبنعيد المحاولة */
        if (!ST.rows.length && (ATT || []).length && (ST.retry || 0) < 8) {
          ST.retry = (ST.retry || 0) + 1;
          ST.busy = false; ST.rows = null; ST.note = '';
          paint();
          setTimeout(function () { refresh(true); }, 1200);
          return;
        }
        ST.retry = 0;
        var noQ = (ATT || []).filter(function (r) { return !r.q; }).length;
        if (!ATT || !ATT.length) ST.note = 'لسه مفيش محاولات امتحان مسجلة.';
        else if (noQ) ST.note = 'في ' + noQ + ' محاولة قديمة قبل تحديث السجل، مش داخلة في الحساب.';
        ST.at = Date.now(); ST.busy = false; paint();
      }).catch(function () {
        ST.busy = false; ST.err = 'مش قادر أقرا سجل محاولات تالتة إعدادي.'; ST.rows = ST.rows || []; paint();
      });
    }
  }

  var tries = 0;
  function hook() {
    if (typeof window.renderTeacherDashboard === 'function' && !window.renderTeacherDashboard.__hq) {
      var f = window.renderTeacherDashboard;
      window.renderTeacherDashboard = function () {
        var r = f.apply(this, arguments);
        try { setTimeout(function () { refresh(false); }, 80); } catch (e) { }
        return r;
      };
      window.renderTeacherDashboard.__hq = true;
      refresh(false);
      [1500, 4000, 8000, 14000].forEach(function (ms) { setTimeout(function () { if (!document.getElementById('hq-card')) refresh(false); }, ms); });
      return;
    }
    if (tries++ < 40) setTimeout(hook, 250);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook);
  else hook();
  window.ictHardestRefresh = function () { refresh(true); };
})();
