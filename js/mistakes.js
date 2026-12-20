/* =====================================================================
   صفحة «أخطائي» للطالب
   ---------------------------------------------------------------------
   كل سؤال بيطلع غلط في أي درس أو امتحان (تانية بكالوريا وتالتة إعدادي)
   بيتجمع هنا في مكان واحد: نص السؤال، الإجابة الصح، والشرح لو موجود،
   مقسّم بالمادة (الصف) وبعدها بالوحدة/الفصل.
   السؤال بيتسجل وقت التصحيح بس (لما المنصة تعرف الإجابة الصح)، ومفيش
   أي كتابة على حساب الطالب ولا على السيرفر — التخزين على جهاز الطالب،
   والبيانات بتتسمّى باسم الحساب لو الطالب مسجل دخول.
   بيتفتح من زرار «📕 أخطائي» في الهيدر، أو من صفحة تالتة إعدادي،
   أو بالرابط #mistakes.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__mstLoaded) return; window.__mstLoaded = true;

  var KEY = 'ict_mistakes_v2', CAP = 500;
  var OVER = null;

  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function uid() {
    try {
      var u = window.appState && appState.currentUser;
      if (!u) return '';
      if (appState.isTeacherMode || u.username === 'mr_walid_preview') return '';
      return String(u.uid || u.username || '');
    } catch (e) { return ''; }
  }
  function read() {
    try { var a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function write(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { } }
  function mine(e) { var u = uid(); return !e.uid || (u && e.uid === u); }

  /* إضافة سؤال غلط: مفتاح التكرار = الصف + الدرس + نص السؤال */
  function add(list) {
    if (!list || !list.length) return 0;
    var all = read(), u = uid(), added = 0;
    list.forEach(function (e) {
      if (!e || !e.q) return;
      var q = String(e.q).slice(0, 400);
      var key = (e.g || '') + '|' + (e.l || '') + '|' + q;
      var hit = -1;
      for (var i = 0; i < all.length; i++) {
        if ((all[i].g || '') + '|' + (all[i].l || '') + '|' + String(all[i].q || '') === key) { hit = i; break; }
      }
      var rec = {
        g: e.g || '', u: e.u || '', l: e.l || '', lt: e.lt || '', q: q,
        a: String(e.a == null ? '' : e.a).slice(0, 300),
        n: String(e.n == null ? '' : e.n).slice(0, 600),
        src: e.src || '', t: Date.now(), uid: u
      };
      if (hit >= 0) { rec.t = all[hit].t || Date.now(); all[hit] = rec; }
      else { all.push(rec); added++; }
    });
    if (all.length > CAP) all = all.slice(all.length - CAP);
    write(all);
    updateBadge();
    return added;
  }
  window.ictMistakeAdd = add;

  /* ---------- التقاط الأخطاء من تانية بكالوريا ---------- */
  function qText(x) {
    if (!x) return '';
    if (x.mcq && x.mcq.stem) return x.mcq.stem;
    return x.q || '';
  }
  function optText(x, idx) {
    try {
      if (x && x.mcq && x.mcq.opts && x.mcq.opts[idx] !== undefined) return String(x.mcq.opts[idx]);
    } catch (e) { }
    return idx === undefined ? '' : String(idx);
  }
  function unitOf(lid) {
    try {
      var arr = (typeof window.ictCurriculum === 'function') ? window.ictCurriculum() : [];
      for (var i = 0; i < arr.length; i++) {
        var ch = arr[i];
        var ls = (ch && ch.lessons) || [];
        for (var j = 0; j < ls.length; j++) {
          if (ls[j] && String(ls[j].id) === String(lid)) return { u: ch.title || ('الوحدة ' + ch.id), lt: ls[j].title || ('الدرس ' + lid) };
        }
      }
    } catch (e) { }
    return { u: 'الوحدة ' + String(lid || '').split('-')[0], lt: 'الدرس ' + lid };
  }
  function fromT2Lesson(detail) {
    try {
      var lid = String(detail.lid || ''), items = (detail.res && detail.res.items) || {};
      var Q = window.T1_QUESTIONS || {};
      var arr = Q[lid] || [];
      var meta = unitOf(lid), out = [];
      Object.keys(items).forEach(function (k) {
        var r = items[k];
        if (!r || r.right) return;
        var x = arr[Number(k)];
        if (!x || !x.mcq) return;
        out.push({ g: 't2', u: meta.u, l: lid, lt: meta.lt, q: qText(x), a: optText(x, r.correct), src: 'lesson' });
      });
      add(out);
    } catch (e) { }
  }
  function fromT2Exam(u, d) {
    try {
      var ex = (window.__t1ex || {})[u];
      if (!ex || !ex.list || !d || !d.items) return;
      var out = [];
      ex.list.forEach(function (it, i) {
        var r = d.items[i];
        if (!r || r.right || it.type !== 'mcq') return;
        var x = it.x || {};
        var meta = unitOf(it.lid);
        out.push({ g: 't2', u: (u === 'term' ? 'شامل الترم الأول' : ('شامل ' + u + ' — ' + meta.u)), l: it.lid, lt: meta.lt, q: qText(x), a: optText(x, r.correct), src: 'exam' });
      });
      add(out);
    } catch (e) { }
  }

  /* ---------- التقاط الأخطاء من تالتة إعدادي (بيتنادى من prep3.js) ---------- */
  window.ictMistakeP3 = function (items) {
    try {
      var out = [];
      (items || []).forEach(function (it) {
        var les = it.lesson || {};
        var unit = (les.unit === 2) ? 'الوحدة الثانية' : 'الوحدة الأولى';
        out.push({
          g: 'p3', u: unit, l: les.id || '', lt: les.title || '',
          q: String(it.q || ''), a: String(it.a || ''), n: String(it.n || ''),
          src: it.src || 'lesson'
        });
      });
      add(out);
    } catch (e) { }
  };

  /* ---------- الشكل ---------- */
  var CSS = '#mst{position:fixed;inset:0;z-index:99990;background:#f8fafc;overflow-y:auto;-webkit-overflow-scrolling:touch;direction:rtl}' +
    '#mst *{box-sizing:border-box}' +
    '#mst .mst-h{position:sticky;top:0;background:#fff;border-bottom:1px solid #e2e8f0;padding:12px 16px;display:flex;align-items:center;gap:10px;z-index:2}' +
    '#mst .mst-h h2{font-size:17px;font-weight:900;margin:0;color:#0f172a;flex:1}' +
    '#mst .mst-x{border:0;background:#f1f5f9;color:#0f172a;font-weight:900;border-radius:10px;padding:8px 12px;cursor:pointer;font-size:13px}' +
    '#mst .mst-wrap{max-width:860px;margin:0 auto;padding:14px 14px 60px}' +
    '#mst .mst-intro{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:12px 14px;font-size:13px;font-weight:700;color:#475569;line-height:1.9;margin-bottom:12px}' +
    '#mst .mst-g{margin:16px 0 6px;font-size:15px;font-weight:900;color:#0f766e}' +
    '#mst .mst-u{margin:12px 0 6px;font-size:13px;font-weight:900;color:#334155;background:#e2e8f0;display:inline-block;padding:3px 10px;border-radius:999px}' +
    '#mst .mst-c{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:12px 14px;margin:8px 0}' +
    '#mst .mst-q{font-size:13.5px;font-weight:800;color:#0f172a;line-height:1.9}' +
    '#mst .mst-a{margin-top:8px;font-size:13px;font-weight:800;color:#166534;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:10px;padding:8px 10px;line-height:1.8}' +
    '#mst .mst-n{margin-top:6px;font-size:12.5px;font-weight:600;color:#334155;background:#f8fafc;border:1px dashed #cbd5e1;border-radius:10px;padding:8px 10px;line-height:1.9}' +
    '#mst .mst-meta{margin-top:8px;display:flex;flex-wrap:wrap;gap:6px;font-size:11px;font-weight:800;color:#64748b}' +
    '#mst .mst-chip{background:#f1f5f9;border-radius:999px;padding:2px 8px}' +
    '#mst .mst-empty{background:#fff;border:1px dashed #cbd5e1;border-radius:14px;padding:26px 16px;text-align:center;font-weight:800;color:#475569;line-height:2}' +
    '#mst .mst-clr{margin-top:18px;text-align:center}' +
    '#mst .mst-clr button{border:1px solid #fca5a5;background:#fff;color:#b91c1c;font-weight:900;border-radius:10px;padding:8px 14px;font-size:12px;cursor:pointer}' +
    'html.dark #mst{background:#0f172a}html.dark #mst .mst-h{background:#1e293b;border-color:#334155}html.dark #mst .mst-h h2{color:#f1f5f9}' +
    'html.dark #mst .mst-x{background:#334155;color:#f1f5f9}html.dark #mst .mst-intro{background:#1e293b;border-color:#334155;color:#cbd5e1}' +
    'html.dark #mst .mst-g{color:#5eead4}html.dark #mst .mst-u{background:#334155;color:#e2e8f0}' +
    'html.dark #mst .mst-c{background:#1e293b;border-color:#334155}html.dark #mst .mst-q{color:#f1f5f9}' +
    'html.dark #mst .mst-a{background:#052e16;border-color:#166534;color:#86efac}html.dark #mst .mst-n{background:#0f172a;border-color:#334155;color:#cbd5e1}' +
    'html.dark #mst .mst-empty{background:#1e293b;border-color:#475569;color:#cbd5e1}html.dark #mst .mst-clr button{background:#1e293b;color:#fca5a5;border-color:#7f1d1d}' +
    '@media(min-width:768px){#mst .mst-q{font-size:15px}#mst .mst-a,#mst .mst-n{font-size:13.5px}}';

  function style() {
    if (document.getElementById('mst-style')) return;
    var s = document.createElement('style'); s.id = 'mst-style'; s.textContent = CSS; document.head.appendChild(s);
  }

  function body() {
    var all = read().filter(mine);
    if (!all.length) {
      return '<div class="mst-empty">مفيش أخطاء متسجلة لحد دلوقتي 👌<br><span style="font-weight:700;font-size:12.5px">أول ما تسلّم درس أو امتحان، أي سؤال تغلط فيه هيظهر هنا بالإجابة الصح والشرح.</span></div>';
    }
    all.sort(function (a, b) { return (b.t || 0) - (a.t || 0); });
    var byG = { t2: [], p3: [] };
    all.forEach(function (e) { (byG[e.g] === undefined ? (byG[e.g] = []) : byG[e.g]).push(e); });
    var h = '<div class="mst-intro">كل سؤال غلط في أي درس أو امتحان بيتجمع هنا لوحده، بالإجابة الصح والشرح، ومقسّم بالمادة والوحدة. عدد الأخطاء المحفوظة: <b>' + all.length + '</b>.</div>';
    [['t2', 'تانية بكالوريا'], ['p3', 'تالتة إعدادي']].forEach(function (g) {
      var list = byG[g[0]] || [];
      if (!list.length) return;
      h += '<div class="mst-g">📘 ' + g[1] + ' (' + list.length + ')</div>';
      var units = [], byU = {};
      list.forEach(function (e) { var u = e.u || 'من غير وحدة'; if (!byU[u]) { byU[u] = []; units.push(u); } byU[u].push(e); });
      units.forEach(function (u) {
        h += '<div class="mst-u">' + esc(u) + ' — ' + byU[u].length + ' سؤال</div>';
        byU[u].forEach(function (e) {
          h += '<div class="mst-c"><div class="mst-q">' + esc(e.q) + '</div>';
          if (e.a) h += '<div class="mst-a">✓ الإجابة الصح: ' + esc(e.a) + '</div>';
          if (e.n) h += '<div class="mst-n">' + esc(e.n) + '</div>';
          h += '<div class="mst-meta"><span class="mst-chip">' + (e.src === 'exam' ? 'امتحان' : 'درس') + '</span>' +
            (e.lt ? '<span class="mst-chip">' + esc(e.lt) + '</span>' : '') +
            (e.l ? '<a class="mst-chip" style="text-decoration:none" href="' + (e.g === 'p3' ? '#prep3/' + esc(e.l) : '#lesson/' + esc(e.l)) + '">افتح الدرس ›</a>' : '') +
            '</div></div>';
        });
      });
    });
    h += '<div class="mst-clr"><button type="button" id="mst-clear">🗑 مسح كل الأخطاء من الجهاز</button></div>';
    return h;
  }

  function paint() {
    if (!OVER) return;
    var b = OVER.querySelector('.mst-wrap');
    if (b) b.innerHTML = body();
    var c = OVER.querySelector('#mst-clear');
    if (c) c.onclick = function () {
      if (!window.confirm('تمسح كل الأخطاء المحفوظة على الجهاز؟')) return;
      var u = uid();
      var keep = read().filter(function (e) { return !mine(e); });
      write(keep);
      updateBadge();
      paint();
    };
    var x = OVER.querySelector('.mst-x');
    if (x) x.onclick = close;
  }

  function open() {
    style();
    if (!OVER) {
      OVER = document.createElement('div');
      OVER.id = 'mst';
      OVER.innerHTML = '<div class="mst-h"><h2>📕 أخطائي</h2><button type="button" class="mst-x">✕ رجوع</button></div><div class="mst-wrap"></div>';
      /* قسم تالتة إعدادي بيخفي كل حاجة بره #p3، فلو إحنا جواه نركّب الصفحة جواه */
      var host = document.getElementById('p3') || document.body;
      host.appendChild(OVER);
      try { OVER.__ov = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden'; } catch (e) { }
    }
    paint();
    OVER.scrollTop = 0;
    try { history.replaceState(null, '', location.pathname + location.search + '#mistakes'); } catch (e) { }
  }
  function close() {
    if (OVER && OVER.parentNode) OVER.parentNode.removeChild(OVER);
    OVER = null;
    try { document.documentElement.style.overflow = (document.body.classList.contains('p3-mode') ? 'hidden' : ''); } catch (e) { }
    try {
      var h = location.hash;
      if (h === '#mistakes') history.replaceState(null, '', location.pathname + location.search);
    } catch (e) { }
  }
  window.ictOpenMistakes = open;
  window.ictCloseMistakes = close;

  /* ---------- زرار في الهيدر ---------- */
  function updateBadge() {
    var b = document.getElementById('mst-btn');
    if (!b) return;
    var n = read().filter(mine).length;
    var s = b.querySelector('span.mst-n');
    if (s) s.textContent = n ? String(n) : '';
    var authPortal = document.getElementById('auth-portal-section');
    b.style.display = authPortal && !authPortal.classList.contains('hidden') ? 'none' : '';
  }
  function watchAuthVisibility() {
    var authPortal = document.getElementById('auth-portal-section');
    if (!authPortal || !window.MutationObserver) return;
    new MutationObserver(updateBadge).observe(authPortal, { attributes: true, attributeFilter: ['class'] });
  }
  function headerBtn() {
    if (document.getElementById('mst-btn')) return;
    var host = document.getElementById('header-account-btn');
    if (!host || !host.parentNode) return;
    var b = document.createElement('button');
    b.id = 'mst-btn';
    b.type = 'button';
    b.title = 'أخطائي — كل الأسئلة اللي غلطت فيها';
    b.className = 'flex items-center gap-1.5 bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-900/60 border border-amber-200 dark:border-amber-800 px-2.5 py-1.5 rounded-xl transition';
    b.innerHTML = '<span style="font-size:13px">📕</span><span class="hidden sm:inline text-xs font-extrabold text-amber-900 dark:text-amber-200">أخطائي</span><span class="mst-n text-[10px] font-extrabold text-amber-800 dark:text-amber-300"></span>';
    b.onclick = function () { if (OVER) close(); else open(); };
    host.parentNode.insertBefore(b, host);
    updateBadge();
  }

  /* ---------- ربط الأحداث ---------- */
  document.addEventListener('assess-graded', function (ev) {
    try { fromT2Lesson((ev && ev.detail) || {}); } catch (e) { }
  });
  var hooked = 0;
  function hookExam() {
    if (typeof window.examFinish !== 'function') { if (hooked++ < 60) setTimeout(hookExam, 250); return; }
    if (window.examFinish.__mst) return;
    var f = window.examFinish;
    window.examFinish = function (u) {
      var p = f.apply(this, arguments);
      try {
        if (p && typeof p.then === 'function') return p.then(function (d) { try { if (d && d.graded !== false) fromT2Exam(String(u), d); } catch (e) { } return d; });
      } catch (e) { }
      return p;
    };
    window.examFinish.__mst = true;
  }
  function boot() {
    style();
    headerBtn();
    watchAuthVisibility();
    hookExam();
    updateBadge();
    try { if (location.hash === '#mistakes') open(); } catch (e) { }
    setTimeout(headerBtn, 1500);
    setTimeout(updateBadge, 3000);
  }
  window.addEventListener('hashchange', function () {
    try { if (location.hash === '#mistakes') { if (!OVER) open(); } else if (OVER && location.hash !== '#mistakes') { } } catch (e) { }
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
