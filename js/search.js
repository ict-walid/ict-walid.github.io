/* =====================================================================
   بحث واحد في المنصة كلها
   ---------------------------------------------------------------------
   كلمة واحدة تطلّع: دروس (تانية بكالوريا وتالتة إعدادي)، أسئلة الدروس
   والامتحانات، ومصطلحات القاموس — والضغط على أي نتيجة بيفتح المكان الصح
   (الدرس نفسه أو تاب المصطلحات).
   الفهرس بيتبني مرة واحدة في الذاكرة من البيانات اللي الصفحة محمّلاها
   أصلًا (مفيش أي طلب سيرفر ولا كتابة)، والبحث بيشتغل بأي كلمة عربية أو
   إنجليزية، ومش بيتأثر بالتشكيل أو الهمزات.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__schLoaded) return; window.__schLoaded = true;

  var IDX = null, OVER = null;

  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  /* توحيد النص العربي: نشيل التشكيل ونوحّد الهمزات والتاء المربوطة والياء */
  function norm(s) {
    return String(s == null ? '' : s)
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .toLowerCase();
  }
  function stripHtml(h) {
    var d = document.createElement('div');
    d.innerHTML = String(h || '');
    return (d.textContent || '').replace(/\s+/g, ' ').trim();
  }
  function add(list, o) { list.push(o); }

  /*
     بتبني فهرس البحث من: دروس تانية بكالوريا، دروس تالتة إعدادي، أسئلة الدروس،
     والقاموس. الفهرس بيتبني مرة واحدة عند أول بحث، فلو ضفت درس جديد ومارضاش يظهر
     في البحث، ده المكان اللي بيتحدّث فيه.
   */
  function build() {
    if (IDX) return IDX;
    var out = [], i, j;

    /* ---------- تالتة إعدادي ---------- */
    var P = window.PREP3 || {};
    var units = { 1: 'الوحدة الأولى', 2: 'الوحدة الثانية', 3: 'الوحدة الثالثة', 4: 'الوحدة الرابعة' };
    (P.lessons || []).forEach(function (l) {
      var un = units[l.unit] || ('الوحدة ' + l.unit);
      add(out, { g: 'p3', k: 'lesson', title: l.title, sub: 'الدرس ' + l.no + ' • ' + un, href: '#prep3/' + l.id, text: norm(l.title) });
      var ex = (P.explain || {})[l.id];
      if (ex && ex.html) {
        var t = stripHtml(ex.html);
        if (t) add(out, { g: 'p3', k: 'lesson', title: l.title + ' — الشرح', sub: 'الدرس ' + l.no + ' • ' + un, href: '#prep3/' + l.id, text: norm(l.title + ' ' + t) });
      }
      ['tf', 'mcq', 'essay'].forEach(function (kind) {
        (l[kind] || []).forEach(function (q, qi) {
          var s = (q && q.q) ? String(q.q) : '';
          if (!s) return;
          add(out, { g: 'p3', k: 'q', title: s, sub: 'سؤال • الدرس ' + l.no + ': ' + l.title, href: '#prep3/' + l.id, text: norm(s) });
        });
      });
    });
    /* مصطلحات تالتة إعدادي (P3T_DATA بينكشفه prep3.js) */
    var PT = window.P3T_DATA || {};
    var p3les = {};
    (P.lessons || []).forEach(function (l) { p3les[l.id] = l; });
    Object.keys(PT).forEach(function (lid) {
      (PT[lid] || []).forEach(function (e) {
        if (!e || !e.t) return;
        var L2 = p3les[lid] || {};
        add(out, { g: 'p3', k: 'term', title: e.t + (e.en ? ' — ' + e.en : ''), sub: 'مصطلح • ' + (L2.title || lid), href: '#prep3/tools/gloss', text: norm(e.t + ' ' + (e.en || '') + ' ' + (e.d || '')) });
      });
    });

    /* ---------- تانية بكالوريا ---------- */
    var cur = (typeof window.ictCurriculum === 'function') ? window.ictCurriculum() : [];
    /* ---------- الاختبارات (شامل 1-4 + الترم + النهائي) ---------- */
    [['1', 'شامل 1 — الوحدة الأولى'], ['2', 'شامل 2 — الوحدة الثانية'], ['3', 'شامل 3 — الوحدة الثالثة'], ['4', 'شامل 4 — الوحدة الرابعة'], ['term', 'اختبار الترم الأول الشامل (80 سؤال)']].forEach(function (e) {
      add(out, {
        g: 't2', k: 'exam', title: e[1], sub: 'امتحان شامل • ' + (e[0] === 'term' ? '80 سؤال' : '50 سؤال'),
        href: '#t1/lessons/t1-exam-' + e[0],
        text: norm('امتحان اختبار شامل ' + e[1] + ' ' + e[0] + ' اسئلة أسئلة')
      });
    });
    add(out, {
      g: 't2', k: 'exam', title: 'الاختبار النهائي التشخيصي (20 سؤال)', sub: 'امتحان نهائي • تبويب الاختبار',
      href: '#t1/practice', text: norm('امتحان اختبار نهائي تشخيصي 20 سؤال اسئلة')
    });

    var Q = (typeof T1_QUESTIONS !== 'undefined' && T1_QUESTIONS) ? T1_QUESTIONS : (window.T1_QUESTIONS || {});
    (cur || []).forEach(function (ch) {
      (ch.lessons || []).forEach(function (L) {
        add(out, { g: 't2', k: 'lesson', title: L.title, sub: 'الدرس ' + L.id + ' • ' + (ch.title || ''), href: '#t1/lessons/' + L.id, text: norm(L.title) });
        (Q[L.id] || []).forEach(function (x) {
          var s = (x && x.mcq && x.mcq.stem) ? x.mcq.stem : (x && x.q ? x.q : '');
          if (!s) return;
          add(out, { g: 't2', k: 'q', title: String(s), sub: 'سؤال • الدرس ' + L.id + ': ' + L.title, href: '#t1/lessons/' + L.id, text: norm(s) });
        });
      });
    });

    IDX = out;
    loadT2Terms();
    return IDX;
  }

  /* مصطلحات تانية بكالوريا جاية من قاعدة البيانات — بتتحمّل في الخلفية لو متاحة */
  function loadT2Terms() {
    try {
      var cs = window.cloudStore;
      if (!cs || !cs.ready || !cs.db) return;
      cs.getDoc(cs.doc(cs.db, 'artifacts', cs.appId, 'public', 'data', 'settings', 'terms')).then(function (snap) {
        if (!snap || !snap.exists()) return;
        var d = snap.data() || {}, arr = null;
        try { arr = d.json ? JSON.parse(d.json) : (Array.isArray(d.terms) ? d.terms : null); } catch (e) { arr = null; }
        if (!arr || !arr.length) return;
        arr.forEach(function (e) {
          var t = e && (e.term || e.t || e.name);
          if (!t) return;
          IDX.push({ g: 't2', k: 'term', title: t + (e.en ? ' — ' + e.en : ''), sub: 'مصطلح • ' + (e.lesson || e.l || ''), href: '#t1/glossary', text: norm(t + ' ' + (e.en || '') + ' ' + (e.def || e.d || e.definition || '')) });
        });
        if (OVER) render();
      }).catch(function () { });
    } catch (e) { }
  }

  function search(q) {
    var words = norm(q).split(/\s+/).filter(function (w) { return w.length > 1 || /[0-9a-z]/.test(w); });
    if (!words.length) return [];
    /* «ال» في أول الكلمة مش شرط: «الخوارزمية» لازم تلاقي «خوارزمية» والعكس */
    var alts = words.map(function (w) {
      var a = [w];
      if (w.length > 4 && w.indexOf('ال') === 0) a.push(w.slice(2));
      return a;
    });
    function hitIn(text, list) { for (var i = 0; i < list.length; i++) { if (text.indexOf(list[i]) >= 0) return true; } return false; }
    var out = [];
    (IDX || []).forEach(function (it) {
      for (var i = 0; i < alts.length; i++) { if (!hitIn(it.text, alts[i])) return; }
      var score = 0, tt = norm(it.title);
      for (var j = 0; j < alts.length; j++) { if (hitIn(tt, alts[j])) score += 10; }
      if (it.k === 'lesson') score += 3; else if (it.k === 'term') score += 2;
      out.push({ it: it, s: score });
    });
    out.sort(function (a, b) { return b.s - a.s; });
    return out.slice(0, 40).map(function (x) { return x.it; });
  }

  var CSS = '#sch{position:fixed;inset:0;z-index:99991;background:#f8fafc;overflow-y:auto;-webkit-overflow-scrolling:touch;direction:rtl}' +
    '#sch *{box-sizing:border-box}' +
    '#sch .sch-h{position:sticky;top:0;background:#fff;border-bottom:1px solid #e2e8f0;padding:10px 12px;display:flex;gap:8px;align-items:center;z-index:2}' +
    '@media(max-width:480px){#sch .sch-in{font-size:13px;padding:0 10px}#sch .sch-in::placeholder{font-size:12.5px;opacity:.85}#sch .sch-x{padding:9px 10px}}' +
    '#sch .sch-in{flex:1;min-width:0;border:1px solid #cbd5e1;border-radius:12px;height:44px;padding:0 12px;font-family:inherit;font-size:15px;font-weight:800;background:#fff;color:#0f172a}' +
    '#sch .sch-x{border:0;background:#f1f5f9;color:#0f172a;font-weight:900;border-radius:10px;padding:10px 12px;cursor:pointer;font-size:13px;flex:0 0 auto}' +
    '#sch .sch-wrap{max-width:860px;margin:0 auto;padding:12px 12px 60px}' +
    '#sch .sch-hint{font-size:12.5px;font-weight:700;color:#64748b;line-height:1.9;margin:6px 2px 12px}' +
    '#sch .sch-g{font-size:13px;font-weight:900;color:#0f766e;margin:16px 2px 6px}' +
    '#sch .sch-r{display:block;text-decoration:none;background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:11px 13px;margin:7px 0;color:#0f172a}' +
    '#sch .sch-r:hover{border-color:#0d9488}' +
    '#sch .sch-t{font-size:13.5px;font-weight:800;line-height:1.85;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}' +
    '#sch .sch-s{font-size:11.5px;font-weight:800;color:#64748b;margin-top:4px}' +
    '#sch .sch-tag{font-size:10.5px;font-weight:900;color:#0f766e;background:#ccfbf1;border-radius:999px;padding:1px 8px;margin-inline-start:6px}' +
    'html.dark #sch{background:#0f172a}html.dark #sch .sch-h{background:#1e293b;border-color:#334155}' +
    'html.dark #sch .sch-in{background:#0f172a;color:#f1f5f9;border-color:#475569}html.dark #sch .sch-x{background:#334155;color:#f1f5f9}' +
    'html.dark #sch .sch-r{background:#1e293b;border-color:#334155;color:#f1f5f9}html.dark #sch .sch-s{color:#94a3b8}' +
    'html.dark #sch .sch-tag{background:#134e4a;color:#5eead4}html.dark #sch .sch-hint{color:#94a3b8}' +
    '@media(min-width:768px){#sch .sch-t{font-size:14.5px}}';

  function style() {
    if (document.getElementById('sch-style')) return;
    var s = document.createElement('style'); s.id = 'sch-style'; s.textContent = CSS; document.head.appendChild(s);
  }

  function render() {
    if (!OVER) return;
    var box = OVER.querySelector('.sch-wrap');
    if (!box) return;
    var q = (OVER.querySelector('.sch-in') || {}).value || '';
    q = String(q).trim();
    if (q.length < 2) {
      box.innerHTML = '<div class="sch-hint">اكتب كلمة واحدة وهتلاقي كل حاجة ليها علاقة بيها: دروس تانية بكالوريا وتالتة إعدادي، أسئلة الدروس والامتحانات، ومصطلحات القاموس. مثال: الخوارزمية، range، الذكاء الاصطناعي.</div>';
      return;
    }
    var res = search(q);
    if (!res.length) {
      box.innerHTML = '<div class="sch-hint">مفيش نتيجة لـ «' + esc(q) + '». جرّب كلمة أقصر أو كلمة تانية (عربي أو إنجليزي).</div>';
      return;
    }
    var groups = [['lesson', '📘 دروس'], ['q', '📝 أسئلة'], ['term', '📖 مصطلحات']];
    var h = '<div class="sch-hint">نتائج «' + esc(q) + '»: ' + res.length + '</div>';
    groups.forEach(function (g) {
      var list = res.filter(function (x) { return x.k === g[0]; });
      if (!list.length) return;
      h += '<div class="sch-g">' + g[1] + ' (' + list.length + ')</div>';
      list.forEach(function (x) {
        h += '<a class="sch-r" href="' + esc(x.href) + '" data-sch-go="' + esc(x.href) + '"><div class="sch-t">' + esc(x.title) +
          (x.g === 'p3' ? '<span class="sch-tag">تالتة إعدادي</span>' : '') + '</div><div class="sch-s">' + esc(x.sub) + '</div></a>';
      });
    });
    box.innerHTML = h;
    box.querySelectorAll('[data-sch-go]').forEach(function (a) {
      a.onclick = function (ev) {
        if (ev && ev.preventDefault) ev.preventDefault();
        var href = a.getAttribute('data-sch-go');
        close();
        try { location.hash = href; } catch (e) { location.href = href; }
        window.scrollTo(0, 0);
      };
    });
  }

  /* مصطلحات تالتة إعدادي: ملف صغير لوحده (data/p3-terms.js) عشان البحث ما يحمّلش كود القسم كله */
  function ensureTerms(cb) {
    if (window.P3T_DATA) return cb();
    if (window.__p3TermsLoading) { window.__p3TermsQueue = window.__p3TermsQueue || []; window.__p3TermsQueue.push(cb); return; }
    window.__p3TermsLoading = true;
    window.__p3TermsQueue = [cb];
    var sc = document.createElement('script');
    sc.src = 'data/p3-terms.js?v=1';
    sc.onload = sc.onerror = function () {
      window.__p3TermsLoading = false;
      IDX = null;
      var q = window.__p3TermsQueue || []; window.__p3TermsQueue = [];
      q.forEach(function (f) { try { f(); } catch (e) { } });
    };
    document.head.appendChild(sc);
  }

  /* بيانات تالتة إعدادي بتتحمّل عند الحاجة بس (لو المستخدم مش داخل القسم) */
  function ensureP3(cb) {
    if (window.PREP3) return cb();
    if (window.__p3DataLoading) { window.__p3DataQueue = window.__p3DataQueue || []; window.__p3DataQueue.push(cb); return; }
    window.__p3DataLoading = true;
    window.__p3DataQueue = [cb];
    var sc = document.createElement('script');
    sc.src = 'data/prep3-data.js?v=22';
    sc.onload = sc.onerror = function () {
      window.__p3DataLoading = false;
      IDX = null;
      var q = window.__p3DataQueue || []; window.__p3DataQueue = [];
      q.forEach(function (f) { try { f(); } catch (e) { } });
    };
    document.head.appendChild(sc);
  }

  function open() {
    style();
    if (!OVER) {
      OVER = document.createElement('div');
      OVER.id = 'sch';
      OVER.innerHTML = '<div class="sch-h"><input class="sch-in" type="search" placeholder="دوّر: درس، سؤال، مصطلح…" aria-label="بحث في المنصة"><button type="button" class="sch-x">✕</button></div><div class="sch-wrap"></div>';
      var host = document.getElementById('p3') || document.body;
      host.appendChild(OVER);
      var x = OVER.querySelector('.sch-x'); if (x) x.onclick = close;
      var inp = OVER.querySelector('.sch-in');
      if (inp) {
        inp.oninput = render;
        inp.onkeydown = function (ev) {
          if (ev.key === 'Enter') {
            var first = OVER.querySelector('[data-sch-go]');
            if (first) first.click();
          }
          if (ev.key === 'Escape') close();
        };
      }
    }
    build();
    render();
    ensureP3(function () { build(); render(); ensureTerms(function () { build(); render(); }); });
    try { OVER.scrollTop = 0; } catch (e) { }
    setTimeout(function () { var i = OVER && OVER.querySelector('.sch-in'); if (i) { i.focus(); } }, 60);
  }
  function close() {
    if (OVER && OVER.parentNode) OVER.parentNode.removeChild(OVER);
    OVER = null;
  }
  window.ictOpenSearch = open;
  window.ictCloseSearch = close;

  /* ---------- زرار في الهيدر ---------- */
  function headerBtn() {
    if (document.getElementById('sch-btn')) return;
    var host = document.getElementById('header-account-btn');
    if (!host || !host.parentNode) return;
    var b = document.createElement('button');
    b.id = 'sch-btn';
    b.type = 'button';
    b.title = 'بحث في المنصة';
    b.className = 'flex items-center gap-1.5 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 border border-slate-200 dark:border-slate-600 px-2.5 py-1.5 rounded-xl transition';
    b.innerHTML = '<span style="font-size:13px">🔎</span><span class="hidden sm:inline text-xs font-extrabold text-slate-800 dark:text-slate-100">بحث</span>';
    b.onclick = function () { if (OVER) close(); else open(); };
    host.parentNode.insertBefore(b, host);
  }

  function boot() {
    style();
    headerBtn();
    setTimeout(headerBtn, 1500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
