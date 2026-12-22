/* =====================================================================
   الواجب الأسبوعي بموعد — كارت الطالب + كارت المعلم
   ---------------------------------------------------------------------
   إيه اللي بيعمله الملف ده؟
     • كارت للطالب في أول رئيسية تانية بكالوريا وفي أول رئيسية تالتة إعدادي:
       عنوان الواجب، الدرس، المعاد (عدّ تنازلي)، وحالة التسليم.
     • كارت للمعلم في اللوحة: يضيف واجب (قسم + درس + عنوان + ملاحظة + معاد)،
       ويشوف الواجبات ويقفل/يفتح أو يحذف.
   • الطالب بيسلّم لما يخلّص الدرس بتاع الواجب: الكارت بيلاحظ إن الدرس
     اتسلّم (تالتة إعدادي من سجله المحلي) ويسجل التسليم على السيرفر، أو
     بيضغط زرار «سلّمت الواجب» لو الدرس مش بيتعلّم لوحده.
   • السيرفر (z-homework.gs) هو اللي بيحدد الوقت: في المعاد ولا متأخر،
     وبيتأكد بنفسه من سجل تالتة إعدادي.

   الطلبات بتروح على نفس لينك السيرفر بـ action='progress' مع hw:
     hw:'list'  /  hw:'done'  /  hw:'teacher.hw.list' | 'teacher.hw.save' |
     'teacher.hw.toggle' | 'teacher.hw.del'

   إمتى بيتغيّر؟
     • مدة إخفاء الواجب بعد المعاد متحددة على السيرفر (HW_GRACE = أسبوع).
     • أي تعديل هنا: زوّد ?v= بتاع js/homework.js في index.html وteacher.html.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__ictHwLoaded) return;
  window.__ictHwLoaded = true;

  var S = String(window.SERVER_URL || '').replace(/\/+$/, '');
  var CARD = 'ict-hw-card';
  var TCARD = 'ict-hw-teacher';
  var LIST_MS = 5 * 60 * 1000;   /* مش بنسأل السيرفر عن الواجبات أكتر من كل ٥ دقايق */

  var D = { list: [], at: 0, atEmpty: false, lastTry: 0, busy: false, err: '', tlist: [], tat: 0, terr: '', tbusy: false };

  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  /* أرقام إنجليزية دائمًا (قاعدة المنصة): n2a دلوقتي بترجّع إنجليزي، وlatn بتحوّل أي عربي جاي من برة */
  function latn(s) { return String(s == null ? '' : s).replace(/[\u0660-\u0669]/g, function (d) { return String('\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'.indexOf(d)); }); }
  function n2a(n) { return latn(String(Number(n) || 0)); }
  function st() { try { if (typeof appState !== 'undefined' && appState) return appState; } catch (e) { } try { return window.appState || null; } catch (e) { return null; } }
  function devId() {
    try { var v = localStorage.getItem('ict_assess_dev'); if (v) return String(v).slice(0, 40); } catch (e) { }
    return '';
  }
  function p3code() { try { return String(localStorage.getItem('p3code') || '').replace(/[^0-9A-Za-z]/g, '').toUpperCase(); } catch (e) { return ''; } }
  function isTeacher() { try { var s = st(); return !!(s && s.isTeacherMode); } catch (e) { return false; } }
  function user() {
    var s = st(), u = s && s.currentUser;
    if (u && u.uid && !s.isTeacherMode && u.username !== 'mr_walid_preview') return u;
    return null;
  }
  /* توكن الحساب: لو الطالب مسجل بحساب والسحابة لسه بتستقر، بنستنى لحد ما التيوكن يبقى متاح
     (قبل كده كان الطلب بيروح من غير توكن فالسيرفر يرد no_code والواجب مايوصلش). */
  function tokenOnce() {
    try {
      var cs = window.cloudStore, cu = cs && cs.auth && cs.auth.currentUser;
      if (!cu) return Promise.resolve('');
      return cu.getIdToken().then(function (t) { return t || ''; }).catch(function () { return ''; });
    } catch (e) { return Promise.resolve(''); }
  }
  function tokenP() {
    return tokenOnce().then(function (t) {
      if (t || !user()) return t;
      return new Promise(function (res) {
        var n = 0;
        var iv = setInterval(function () {
          n++;
          tokenOnce().then(function (x) {
            if (x || n >= 6) { clearInterval(iv); res(x || ''); }
          });
        }, 700);
      });
    });
  }
  /* كل طلب لازم يبقى معاه sb:'sync' — ده اللي بيوجهه لبوابة sbRoute_ في السيرفر
     (البوابة القديمة progress_ بتبص على sb الأول، وبعدها hw). */
  function post(body) {
    if (!S) return Promise.reject(new Error('no_server'));
    body.sb = 'sync';
    var opts = { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(body), redirect: 'follow' };
    var ctrl = null;
    try { if (window.AbortController) { ctrl = new AbortController(); opts.signal = ctrl.signal; setTimeout(function () { try { ctrl.abort(); } catch (e) { } }, 12000); } } catch (e) { }
    return fetch(S, opts).then(function (r) { return r.json(); });
  }
  /* التاريخ بالعربي المفهوم: ٢١/١٢ و١٠:٣٠ م */
  function when(ts) {
    var d = new Date(Number(ts) || 0);
    if (!d.getTime()) return '';
    try {
      var f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: true });
      var p = {}; f.formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
      return latn(p.day) + '/' + latn(p.month) + ' — ' + latn(p.hour) + ':' + latn(p.minute) + ' ' + (String(p.dayPeriod || '').toLowerCase().indexOf('p') >= 0 ? 'م' : 'ص');
    } catch (e) { return latn(d.toLocaleString('en-GB')); }
  }
  function left(ts) {
    var ms = Number(ts) - Date.now();
    if (!(Number(ts) > 0)) return '';
    if (ms <= 0) return 'فات المعاد';
    var h = Math.floor(ms / 3600000), d = Math.floor(h / 24);
    if (d >= 1) return 'فاضل ' + n2a(d) + ' يوم';
    if (h >= 1) return 'فاضل ' + n2a(h) + ' ساعة';
    return 'فاضل ' + n2a(Math.max(1, Math.floor(ms / 60000))) + ' دقيقة';
  }

  /* ===== القسم الحالي: تالتة إعدادي ولا تانية بكالوريا ===== */
  function vis(el) { try { return !!(el && el.offsetParent !== null); } catch (e) { return false; } }
  function section() {
    /* القسم اللي ظاهر فعلًا: تالتة إعدادي لو مكانها في الشاشة، غير كده تانية بكالوريا */
    try { var slot = document.getElementById('p3-prog-slot'); if (slot && vis(slot)) return 'p3'; } catch (e) { }
    try { if (location.hash.indexOf('#prep3') === 0 && document.getElementById('p3-prog-slot')) return 'p3'; } catch (e) { }
    return 't2';
  }

  /* ===== كارت الطالب ===== */
  var CSS = '' +
    '#ict-hw-card{background:linear-gradient(135deg,#0f766e,#0e7490);color:#fff;border-radius:18px;padding:14px 16px;box-shadow:0 6px 18px rgba(13,148,136,.18);margin:0 0 14px}' +
    '#ict-hw-card .hw-top{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}' +
    '#ict-hw-card .hw-tag{font-size:11px;font-weight:800;background:rgba(255,255,255,.18);border:1px solid rgba(255,255,255,.35);padding:3px 10px;border-radius:99px}' +
    '#ict-hw-card .hw-when{font-size:11px;font-weight:800;opacity:.95}' +
    '#ict-hw-card .hw-dt{display:inline-block;direction:ltr;unicode-bidi:isolate;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;font-variant-numeric:lining-nums tabular-nums}' +
    '#ict-hw-card h3{font-size:16px;font-weight:900;margin:8px 0 2px}' +
    '#ict-hw-card .hw-note{font-size:12px;font-weight:600;opacity:.92;line-height:1.8}' +
    '#ict-hw-card .hw-acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}' +
    '#ict-hw-card a.hw-go,#ict-hw-card button.hw-done{font-size:12px;font-weight:900;padding:8px 14px;border-radius:12px;border:0;cursor:pointer;text-decoration:none}' +
    '#ict-hw-card a.hw-go{background:#fff;color:#0f766e}' +
    '#ict-hw-card button.hw-done{background:rgba(255,255,255,.16);color:#fff;border:1px solid rgba(255,255,255,.45)}' +
    '#ict-hw-card .hw-ok{font-size:12px;font-weight:900;background:#dcfce7;color:#166534;padding:6px 12px;border-radius:99px;display:inline-block}' +
    '#ict-hw-card .hw-late{font-size:11px;font-weight:800;background:#fef3c7;color:#92400e;padding:4px 10px;border-radius:99px;display:inline-block}' +
    '#ict-hw-card .hw-more{font-size:11px;font-weight:800;opacity:.9;margin-top:8px}' +
    '#ict-hw-teacher{background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:16px;margin-bottom:16px}' +
    '#ict-hw-teacher h3{font-size:17px;font-weight:800;color:#0f172a;margin:0 0 6px}' +
    '#ict-hw-teacher .hwf{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin:10px 0}' +
    '#ict-hw-teacher input,#ict-hw-teacher select,#ict-hw-teacher textarea{width:100%;font-size:12px;font-weight:700;padding:8px 10px;border:1px solid #cbd5e1;border-radius:10px;color:#0f172a;background:#f8fafc}' +
    '#ict-hw-teacher button{font-size:12px;font-weight:900;padding:8px 14px;border-radius:10px;border:0;cursor:pointer;background:#0f766e;color:#fff}' +
    '#ict-hw-teacher .hwr{display:flex;align-items:center;justify-content:space-between;gap:8px;border-top:1px dashed #cbd5e1;padding:8px 0;font-size:12px;font-weight:700;color:#334155;flex-wrap:wrap}' +
    '#ict-hw-teacher .hwr small{color:#64748b;font-weight:700}' +
    '#ict-hw-teacher .hwb{background:#f1f5f9;border:1px solid #cbd5e1;color:#334155}' +
    '#ict-hw-teacher .hwd{background:#fee2e2;border:1px solid #fca5a5;color:#991b1b}' +
    'html.dark #ict-hw-teacher{background:#1e293b;border-color:#334155}' +
    'html.dark #ict-hw-teacher h3{color:#f1f5f9}' +
    'html.dark #ict-hw-teacher input,html.dark #ict-hw-teacher select,html.dark #ict-hw-teacher textarea{background:#0f172a;border-color:#334155;color:#f1f5f9}' +
    'html.dark #ict-hw-teacher .hwr{color:#e2e8f0;border-color:#334155}' +
    '@media(max-width:420px){#ict-hw-card h3{font-size:15px}#ict-hw-card .hw-acts a.hw-go,#ict-hw-card .hw-acts button.hw-done{flex:1;text-align:center}}';

  function style() {
    if (document.getElementById('ict-hw-style')) return;
    var s = document.createElement('style');
    s.id = 'ict-hw-style'; s.textContent = CSS; document.head.appendChild(s);
  }

  function cardHTML(list) {
    var sec = section();
    var mine = list.filter(function (h) { return !h.sec || h.sec === sec; });
    var u = user(), code = p3code();
    /* غير المسجل: بنقوله يسجل دخول.
       تالتة إعدادي بقى زي تانية بكالوريا بالظبط (قرار وليد): الواجب مبيظهرش
       لغير صاحب الحساب أو كود الترم — والزائر بيشوف رسالة تسجيل الدخول بس. */
    if ((sec === 't2' && !u && list.length) || (sec === 'p3' && !known())) {
      return '<div class="hw-top"><span class="hw-tag">📌 واجب الأسبوع</span></div>' +
        '<h3>سجّل دخول عشان تشوف واجبك</h3>' +
        '<div class="hw-note">واجب الأسبوع بيظهر هنا بعد تسجيل الدخول.</div>';
    }
    /* مفيش واجب: بعد ما التحميل يخلص بنقول للطالب كده بصراحة بدل كارت فاضي ارتفاعه صفر */
    /* البانر بيفضل ظاهر في كل الحالات (تحميل / خطأ / مفيش واجب) — مينفعش يختفي من الصفحة */
    if (!mine.length) {
      if (!known()) return '';
      var top0 = '<div class="hw-top"><span class="hw-tag">📌 واجب الأسبوع</span></div>';
      /* «rate» رد السيرفر لما النداء يتكرر بسرعة — ده مش عطل، فبنعرض حالة «لسه مفيش واجب» */
      if (D.err && String(D.err) === 'rate') {
        return top0 + '<div class="hw-note" style="margin-top:6px">لسه مفيش واجب عليك دلوقتي — هيظهر هنا أول ما المستر ينزّل واجب.</div>';
      }
      if (D.err) {
        return top0 + '<div class="hw-note" style="margin-top:6px">مش قادر أجيب واجبك دلوقتي (' + String(D.err) + ') — ' +
          '<button type="button" data-hw-retry="1" style="border:0;background:none;color:#0f766e;font-weight:900;cursor:pointer;padding:0;font:inherit">إعادة المحاولة</button></div>';
      }
      if (!D.at || !D.atEmpty) return top0 + '<div class="hw-note" style="margin-top:6px">بنحمّل واجبك…</div>';
      return top0 + '<div class="hw-note" style="margin-top:6px">لسه مفيش واجب عليك دلوقتي — هيظهر هنا أول ما المستر ينزّل واجب.</div>';
    }
    var h = mine[0], extra = mine.length - 1;
    var _gen2 = String(h.lesson || '') === 'gen';
    var out = '<div class="hw-top"><span class="hw-tag">📌 واجب الأسبوع</span>' + (_gen2 ? '' : ('<span class="hw-when">' + esc(left(h.due)) +
      (h.due ? (' · <span class="hw-dt" dir="ltr">' + esc(when(h.due)) + '</span>') : '') + '</span>')) + '</div>';
    out += '<h3>' + esc(h.title || h.lesson) + '</h3>';
    if (h.note) out += '<div class="hw-note">' + esc(h.note) + '</div>';
    out += '<div class="hw-acts">';
    if (h.done) {
      out += '<span class="hw-ok">✓ سلّمت الواجب' + (h.doneAt ? (' — ' + when(h.doneAt)) : '') + '</span>';
      if (h.late) out += '<span class="hw-late">اتسلّم بعد المعاد</span>';
    } else {
      /* مفيش تسجيل ذاتي للتسليم: الحالة بتيجي من تسليم الدرس/الامتحان على السيرفر بس.
         الزرار بيفتح الواجب نفسه، ولو الطالب محلّوش بيفضل «لسه». */
      if (h.lesson && String(h.lesson) !== 'gen') {
        out += '<a class="hw-go" href="' + esc(lessonHref(sec, h.lesson)) + '">افتح الدرس وحلّه ←</a>';
        out += '<span class="hw-late" style="background:rgba(255,255,255,.18);color:#fff;border:1px solid rgba(255,255,255,.4)">لسه محلتش</span>';
      } else {
        /* تانية بكالوريا: قسم الامتحانات جوّه تاب «الأسئلة» — مفيش عنوان #exam */
        if (sec === 'p3') {
          out += '<a class="hw-go" href="#prep3/exam">افتح الامتحان ←</a>';
        } else {
          /* الزرار بيفتح الامتحان اللي الواجب بيشاور عليه بالاسم (شامل 2 / شامل الترم / النهائي).
             قبل كده كان بيدوّر على «الاختبار النهائي» بس، فواجب اسمه «شامل 2» مكانش بيفتح حاجة. */
          out += '<a class="hw-go" href="#practice" data-hw-exam="1" data-hw-title="' + esc(String(h.title || '')) + '">افتح الامتحان ←</a>';
        }
        out += '<span class="hw-late" style="background:rgba(255,255,255,.18);color:#fff;border:1px solid rgba(255,255,255,.4)">لسه محلتش</span>';
      }
      if (h.note) { /* ملاحظة المعلم ظاهرة فوق خلاص */ }
    }
    out += '</div>';
    if (extra > 0) out += '<div class="hw-more">فيه ' + n2a(extra) + ' واجب كمان — هتلاقيهم هنا بعد ما تخلّص ده.</div>';
    return out;
  }


  /* ---------- فتح الامتحان بتاع الواجب من الكارت ----------
     الواجب العام (تانية بكالوريا) عنوانه اسم الامتحان، مش مفتاح. فبندوّر على
     زرار الامتحان اللي نصه يطابق العنوان (بعد توحيد الأرقام والحروف)، ولو
     مفيش بنجرّب رقم الشامل، ولو مفيش برضه بنفتح أول امتحان في القايمة. */
  function hwNorm(s) {
    return String(s == null ? '' : s)
      .replace(/[\u0660-\u0669]/g, function (d) { return String('\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'.indexOf(d)); })
      .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627').replace(/\u0649/g, '\u064a').replace(/\u0629/g, '\u0647')
      .replace(/[^\u0600-\u06FF0-9a-zA-Z]+/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function hwOpenExam(title) {
    try { if (typeof switchTab === 'function') switchTab('practice'); } catch (e) { }
    var want = hwNorm(title), tries = 0;
    (function go() {
      tries++;
      var all = [].slice.call(document.querySelectorAll('#section-practice button, #section-practice a'));
      var cand = all.filter(function (b) { var t = hwNorm(b.textContent); return t && t.length <= 60; });
      var hit = null;
      if (want) {
        hit = cand.filter(function (b) { var t = hwNorm(b.textContent); return t === want || t.indexOf(want) > -1 || want.indexOf(t) > -1; })[0] || null;
        if (!hit) {
          /* رقم الامتحان: «شامل 2» أو «حل الاختبار الشامل رقم 2» */
          var m = want.match(/(?:\u0634\u0627\u0645\u0644|\u0627\u0645\u062a\u062d\u0627\u0646)[^0-9]{0,20}([0-9]+)/) || want.match(/\u0631\u0642\u0645\s*([0-9]+)/);
          /* الرقم لازم ييجي بعد كلمة «شامل» نفسها — عشان «شامل 1 نتيجتك: 7.2» ميتحسبش شامل 2 */
          if (m) {
            var re = new RegExp('\u0634\u0627\u0645\u0644\\s*' + m[1] + '(?![0-9])');
            hit = cand.filter(function (b) { return re.test(hwNorm(b.textContent)); })[0] || null;
          }
        }
        if (!hit && /\u0646\u0647\u0627\u0626\u064a/.test(want)) hit = cand.filter(function (b) { return /\u0646\u0647\u0627\u0626\u064a/.test(hwNorm(b.textContent)); })[0] || null;
        if (!hit && /\u062a\u0631\u0645/.test(want)) hit = cand.filter(function (b) { var t = hwNorm(b.textContent); return /\u0634\u0627\u0645\u0644/.test(t) && /\u062a\u0631\u0645/.test(t); })[0] || null;
      }
      if (!hit) hit = cand.filter(function (b) { return /\u0634\u0627\u0645\u0644\s*[0-9]/.test(hwNorm(b.textContent)); })[0] || null;
      if (!hit) hit = cand.filter(function (b) { return /\u0634\u0627\u0645\u0644|\u0627\u0644\u0627\u062e\u062a\u0628\u0627\u0631/.test(b.textContent); })[0] || null;
      if (hit) { try { hit.click(); } catch (e) { } return; }
      if (tries < 6) setTimeout(go, 350);
    })();
    return false;
  }
  window.ictHwOpenExam = hwOpenExam;
  /* تفويض واحد على الصفحة كلها: الكارت بيترسم من جديد كل مرة، فاللينك بيتبني بالـdata */
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[data-hw-exam]') : null;
    if (!a) return;
    e.preventDefault();
    hwOpenExam(a.getAttribute('data-hw-title') || '');
  });

  function lessonHref(sec, lesson) {
    if (sec === 'p3') return '#prep3/' + String(lesson || '').replace(/[^0-9A-Za-z]/g, '');
    return '#lessons';
  }

  /* بعد أي إعادة رسم: قول لفلتر تابات لوحة المعلم يطبّق الفلترة تاني */
  function tabRefresh() {
    try { document.dispatchEvent(new CustomEvent('ict-tabfilter-refresh')); } catch (e) { }
  }

  function paintCard() {
    var el = document.getElementById(CARD);
    if (!el) return;
    var html = cardHTML(D.list);
    if (!html) {
      if (el.style.display !== 'none') { el.style.display = 'none'; el.innerHTML = ''; el.removeAttribute('data-sig'); }
      return;
    }
    if (el.getAttribute('data-sig') === html) { el.style.display = ''; tabRefresh(); return; }
    el.setAttribute('data-sig', html);
    el.style.display = '';
    el.innerHTML = html;
    tabRefresh();
  }

  /* مين الطالب؟ بنستنى جلسة الدخول تخلص الأول، عشان السيرفر ما يردش فاضي
     قبل ما يعرف مين اللي بيسأل (وقتها الفاضي مش معناه «مفيش واجب»). */
  function ready() {
    try { if (window.__cloudReadyDone) return true; } catch (e) { }
    try { if (window.cloudStore && window.cloudStore.auth && window.cloudStore.auth.currentUser) return true; } catch (e) { }
    try { var st = st(); if (st && (st.currentUser || st.isTeacherMode)) return true; } catch (e) { }
    if (p3code()) return true;
    return false;
  }
  function known() { return !!(user() || p3code()); }

  function load(force) {
    if (D.busy) return;
    if (!force && D.at && Date.now() - D.at < (D.atEmpty ? 60000 : LIST_MS)) { paintCard(); return; }
    if (!force && !ready()) { paintCard(); return; }          /* لسه مش عارفين مين الطالب */
    if (!force && D.lastTry && Date.now() - D.lastTry < 15000) { paintCard(); return; }
    D.lastTry = Date.now();
    D.busy = true;
    var sec = section();
    tokenP().then(function (tk) {
      var body = { action: 'progress', hw: 'list', sec: sec, dev: devId(), code: p3code() };
      if (tk) body.token = tk;
      return post(body);
    }).then(function (j) {
      if (j && j.ok) {
        D.list = j.list || [];
        D.err = '';
        if (D.list.length) { D.at = Date.now(); D.atEmpty = false; }
        else if (ready()) {
          /* فاضي مؤكد؟ بنعرضه بس بنعيد السؤال كمان 20 ثانية — يمكن الجلسة لسه بتستقر */
          D.at = Date.now(); D.atEmpty = true;
          setTimeout(function () { if (!D.list.length) { D.at = 0; load(true); } }, 20000);
        } else { D.at = 0; D.atEmpty = false; }                      /* فاضي قبل الجلسة = لسه */
      } else {
        D.err = (j && j.error) || 'bad';
        /* توكن مكنش جاهز؟ نحاول تاني مرة واحدة بعد لحظة */
        if (D.err === 'no_code' && user() && (D.__tokRetry || 0) < 5) {
          D.__tokRetry = (D.__tokRetry || 0) + 1;
          setTimeout(function () { D.lastTry = 0; load(true); }, 1500 * D.__tokRetry);
        }
      }
    }).catch(function () {
      D.err = 'net';
      /* فشل الشبكة: بنحاول تاني بعد شوية بدل ما نستنى الدقيقتين */
      setTimeout(function () { if (!D.at) load(true); }, 20000);
    }).then(function () {
      D.busy = false; paintCard(); autoDone();
      /* تسليم الواجب: لو السيرفر رد ok بس التسليم مش متسجل، لازم الطالب يعرف مش يفضل يضغط على الفاضي */
      if (D.pendingDone) {
        var pd = D.pendingDone, pq = D.pendingQuiet;
        D.pendingDone = null; D.pendingQuiet = false;
        var hit = (D.list || []).filter(function (h) { return String(h.id) === String(pd); })[0];
        if (hit && !hit.done && !pq) { try { alert('السيرفر ماسجّلش تسليم الواجب. جرّب تاني، ولو المشكلة فضلت كلّم المعلم.'); } catch (eP) { } }
      }
    });
  }

  /* لو الدرس بتاع الواجب اتسلّم فعلًا (تالتة إعدادي بيتحفظ في p3_fin_) بنسجل التسليم لوحده */
  function autoDone() {
    var sec = section();
    if (sec !== 'p3') return;
    var mine = D.list.filter(function (h) { return (!h.sec || h.sec === 'p3') && !h.done; });
    mine.forEach(function (h) {
      try {
        var fin = localStorage.getItem('p3_fin_' + h.lesson);
        if (!fin) return;
        markDone(h.id, true);
      } catch (e) { }
    });
  }

  function markDone(id, quiet) {
    var body = { action: 'progress', hw: 'done', id: id, dev: devId(), code: p3code() };
    tokenP().then(function (tk) {
      if (tk) body.token = tk;
      return post(body);
    }).then(function (j) {
      if (j && j.ok) { D.at = 0; D.lastTry = 0; D.pendingDone = String(id); D.pendingQuiet = !!quiet; load(true); }
      else if (!quiet) { alert('لسه مسجلتش إن الدرس اتسلّم. خلّص الدرس الأول وبعدين اضغط «سلّمت الواجب».'); }
    }).catch(function () { if (!quiet) alert('مش قادر أوصل للسيرفر دلوقتي — جرّب تاني بعد شوية.'); });
  }

  /* مكان الكارت: أول الصفحة (مش مدفون) */
  function mountCard() {
    style();
    var el = document.getElementById(CARD);
    var slot = document.getElementById('p3-prog-slot');
    if (slot && slot.parentNode && vis(slot)) {
      if (!el) { el = document.createElement('div'); el.id = CARD; }
      /* فوق «تقدمي»: أول حاجة الطالب يشوفها في القسم */
      if (el.parentNode !== slot.parentNode || el.nextSibling !== slot) slot.parentNode.insertBefore(el, slot);
      paintCard();
      if (!D.at) load(false);
      return;
    }
    var home = document.getElementById('section-home');
    if (home && vis(home)) {
      if (!el) { el = document.createElement('div'); el.id = CARD; }
      if (el.parentNode !== home || home.firstChild !== el) home.insertBefore(el, home.firstChild);
      paintCard();
      if (!D.at) load(false);
      return;
    }
    if (el) paintCard();
  }

  /* ===== كارت المعلم ===== */
  /* الفورم بيتبني مرة واحدة، والقائمة بس اللي بتترسم تاني — عشان الاختيار
     اللي المعلم بيعمله في القائمة ما يتمسحش وهو بيعمل select */
  function rowsHTML() {
    if (!D.tlist.length) {
      /* البند 9: قبل ما البيانات توصل، «لسه مفيش واجبات» مش صح — بنقول بنجيب */
      if (D.tbusy || !D.tat) return '<div style="margin-top:12px;font-size:12px;color:#64748b;font-weight:700">' +
        (D.terr ? 'مش قادر أجيب الواجبات دلوقتي — اضغط «تحديث».' : '⏳ بجيب الواجبات…') + '</div>';
      return '<div style="margin-top:12px;font-size:12px;color:#64748b;font-weight:700">لسه مفيش واجبات.</div>';
    }
    return '<div style="margin-top:12px">' + D.tlist.map(function (h) {
      var _gen = String(h.lesson || '') === 'gen';
      var _examName = h.exam ? (h.exam === 'term' ? 'شامل الترم' : (h.exam === 'final' ? 'الاختبار النهائي' : ('شامل ' + h.exam))) : '';
      var _sub = [(!_gen && h.lesson) ? esc(h.lesson) : '', (!_gen && h.due) ? when(h.due) : '', _examName ? ('مسلَّم من: ' + _examName) : '', h.open ? '' : 'مقفول'].filter(Boolean).join(' · ');
      return '<div class="hwr"><span>' + (h.sec === 'p3' ? 'تالتة إعدادي' : 'تانية بكالوريا') + ' · ' + esc(h.title || h.lesson) +
        (_sub ? '<br><small>' + _sub + '</small>' : '') + '</span>' +
        '<span style="display:flex;gap:6px"><button type="button" class="hwb" data-hw-toggle="' + esc(h.id) + '">' + (h.open ? 'اقفل' : 'افتح') + '</button>' +
        '<button type="button" class="hwd" data-hw-del="' + esc(h.id) + '">حذف</button></span></div>';
    }).join('') + '</div>';
  }
  /*
     قايمة الدروس في الواجب: قايمة اختيار بدل نص حر.
     تانية بكالوريا: دروس الوحدات الأربع (1-1 … 4-4) من T1_EXAM_UNITS.
     تالتة إعدادي: دروس window.PREP3 (u1l1 …) بعناوينها.
   */
  function fillLessonOptions() {
    var sec = ((document.getElementById('hw-sec') || {}).value) || 't2';
    var sel = document.getElementById('hw-lesson');
    if (!sel) return;
    var prev = sel.value;
    var out = ['<option value="">اختر الدرس…</option>'];
    if (sec === 'p3') {
      var L = (window.PREP3 && window.PREP3.lessons) || [];
      L.forEach(function (l) {
        out.push('<option value="' + esc(l.id) + '">' + esc(l.id) + ' — ' + esc(l.title || '') + '</option>');
      });
    } else {
      var U = (typeof T1_EXAM_UNITS !== 'undefined') ? T1_EXAM_UNITS : null;
      var N = (typeof T1_EXAM_UNIT_NAME !== 'undefined') ? T1_EXAM_UNIT_NAME : {};
      if (U) Object.keys(U).forEach(function (u) {
        (U[u] || []).forEach(function (code) {
          out.push('<option value="' + esc(code) + '">' + esc(code) + ' — ' + esc(N[u] || ('الوحدة ' + u)) + '</option>');
        });
      });
    }
    sel.innerHTML = out.join('');
    if (prev) sel.value = prev;
  }

  function shellHTML() {
    return '<h3>📌 الواجب الأسبوعي</h3>' +
      '<div style="font-size:12px;color:#64748b;font-weight:700">اختار القسم، واكتب نص الواجب في العنوان والملاحظة — الواجب يظهر لطلاب القسم ده بس في أول صفحتهم.</div>' +
      '<div class="hwf">' +
      '<select id="hw-sec"><option value="t2">تانية بكالوريا</option><option value="p3">تالتة إعدادي</option></select>' +
      '<input id="hw-title" placeholder="عنوان الواجب (نص الواجب نفسه)">' +
      '<select id="hw-exam" title="الواجب يتحسب مسلَّم من نتيجة الامتحان (اختياري)">' +
      '<option value="">مسلَّم زي الأول (من غير امتحان)</option>' +
      '<option value="1">يتحسب من نتيجة شامل 1</option>' +
      '<option value="2">يتحسب من نتيجة شامل 2</option>' +
      '<option value="3">يتحسب من نتيجة شامل 3</option>' +
      '<option value="4">يتحسب من نتيجة شامل 4</option>' +
      '<option value="term">يتحسب من نتيجة شامل الترم</option>' +
      '<option value="final">يتحسب من نتيجة الاختبار النهائي</option>' +
      '</select>' +
      '</div>' +
      '<textarea id="hw-note" rows="3" placeholder="تفاصيل الواجب / ملاحظة للطلاب (اختياري)"></textarea>' +
      '<div style="margin-top:10px"><button type="button" id="hw-save">أضف الواجب</button> <span id="hw-msg" style="font-size:12px;font-weight:800;color:#0f766e"></span></div>' +
      '<div id="hw-rows"></div>';
  }
  function paintRows() {
    var box = document.getElementById('hw-rows');
    if (!box) return;
    var h = rowsHTML();
    if (box.getAttribute('data-sig') === h) return;
    box.setAttribute('data-sig', h);
    box.innerHTML = h;
  }
  function paintTeacher() {
    var el = document.getElementById(TCARD);
    if (!el) return;
    if (!isTeacher()) { el.style.display = 'none'; return; }
    if (el.getAttribute('data-shell') !== '1') {
      el.innerHTML = shellHTML();
      el.setAttribute('data-shell', '1');
      var sc = document.getElementById('hw-sec');
      if (sc && !sc.getAttribute('data-fill')) { sc.setAttribute('data-fill', '1'); sc.addEventListener('change', fillLessonOptions); }
      fillLessonOptions();
    }
    el.style.display = '';
    paintRows();
    tabRefresh();
  }

  function tLoad(force) {
    if (!isTeacher()) return Promise.resolve();
    if (D.tbusy) return Promise.resolve();
    if (!force && D.tat && Date.now() - D.tat < 60000) { paintRows(); return Promise.resolve(); }
    D.tbusy = true;
    return tokenP().then(function (tk) {
      return post({ action: 'progress', hw: 'teacher.hw.list', token: tk });
    }).then(function (j) {
      if (j && j.ok) { D.tlist = j.list || []; D.tat = Date.now(); D.terr = ''; }
      else D.terr = (j && j.error) || 'bad';
    }).catch(function () { D.terr = 'net'; }).then(function () { D.tbusy = false; paintRows(); });
  }

  /* المعاد بصيغة عربية واضحة: يوم/شهر/سنة والساعة اختياري */
  function parseDue(v) {
    var t = String(v || '').trim().replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); });
    var m = /^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})(?:[\s\-—]*([01]?\d|2[0-3]):([0-5]\d))?$/.exec(t);
    if (m) return new Date(+m[3], +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0)).getTime();
    var n = new Date(t).getTime();
    return isNaN(n) ? 0 : n;
  }

  function tSave() {
    var sec = (document.getElementById('hw-sec') || {}).value || 't2';
    var lesson = ((document.getElementById('hw-lesson') || {}).value || '').trim();
    var title = ((document.getElementById('hw-title') || {}).value || '').trim();
    var note = ((document.getElementById('hw-note') || {}).value || '').trim();
    var exam = ((document.getElementById('hw-exam') || {}).value || '').trim();
    var msg = document.getElementById('hw-msg');
    /* الواجب بقى من غير درس ومن غير معاد: نص الواجب في العنوان والملاحظة */
    if (!title && !note) { if (msg) msg.textContent = 'اكتب نص الواجب في العنوان أو الملاحظة.'; return; }
    if (!title) title = note.slice(0, 80);
    var due = 0;
    if (msg) msg.textContent = 'بنحفظ…';
    tokenP().then(function (tk) {
      return post({ action: 'progress', hw: 'teacher.hw.save', token: tk, sec: sec, lesson: lesson, title: title, note: note, due: due, exam: exam })
        .then(function (j) {
          /* السيرفر الحالي بيرفض الواجب من غير درس/معاد: بنعيد المحاولة بقيم مخفية
             (الدرس 'gen' والمعاد بعيد) والواجهة بتخفي الدرس والمعاد لما يكونوا كده */
          if (j && !j.ok && (j.error === 'no_lesson' || j.error === 'no_due')) {
            var far = Date.now() + 3650 * 24 * 3600 * 1000;
            return post({ action: 'progress', hw: 'teacher.hw.save', token: tk, sec: sec, lesson: 'gen', title: title, note: note, due: far, exam: exam })
              .then(function (j2) { if (j2 && j2.ok) j2._gen = true; return j2; });
          }
          return j;
        });
    }).then(function (j) {
      if (j && j.ok) {
        /* الصف بيظهر فورًا من رد السيرفر، والقايمة بتتحدث في الخلفية بعد كده */
        D.tlist = [{ id: j.id || ('h' + Date.now()), sec: sec, lesson: lesson, title: title, note: note, due: due, exam: exam, open: true }].concat(D.tlist);
        paintRows();
        var m = document.getElementById('hw-msg');
        if (m) m.textContent = 'تم إضافة الواجب ✓';
        ['hw-title', 'hw-note'].forEach(function (id) {
          var e = document.getElementById(id); if (e) e.value = '';
        });
        var ex = document.getElementById('hw-exam'); if (ex) ex.value = '';
        D.tat = 0;
        tLoad(true);
        return;
      }
      var m2 = document.getElementById('hw-msg');
      if (m2) m2.textContent = (j && j.error === 'not_teacher') ? 'مش قادر أتأكد إنك معلم.' : 'مقدرتش أحفظ — جرّب تاني.';
    }).catch(function () { var m3 = document.getElementById('hw-msg'); if (m3) m3.textContent = 'مش قادر أوصل للسيرفر.'; });
  }

  function mountTeacher() {
    if (!isTeacher()) { var old = document.getElementById(TCARD); if (old) old.style.display = 'none'; return; }
    var host = document.getElementById('section-teacher-dashboard') || document.getElementById('td-students-list');
    if (!host) return;
    style();
    var el = document.getElementById(TCARD);
    if (!el) { el = document.createElement('div'); el.id = TCARD; host.insertBefore(el, host.firstChild); }
    else if (el.parentNode !== host) host.insertBefore(el, host.firstChild);
    paintTeacher();
    if (!D.tat) tLoad(false);
  }

  /* ===== ربط الأزرار (تفويض واحد على الصفحة) ===== */
  document.addEventListener('click', function (e) {
    var rt = e.target && e.target.closest ? e.target.closest('[data-hw-retry]') : null;
    if (rt) { e.preventDefault(); D.err = ''; D.lastTry = 0; D.at = 0; D.atEmpty = false; load(true); return; }
    var t = e.target;
    if (!t || !t.closest) return;
    var done = t.closest('#ict-hw-card .hw-done');
    if (done) { e.preventDefault(); markDone(done.getAttribute('data-hw'), false); return; }
    if (t.closest('#hw-save')) { e.preventDefault(); tSave(); return; }
    var tg = t.closest('[data-hw-toggle]');
    if (tg) {
      e.preventDefault();
      tokenP().then(function (tk) { return post({ action: 'progress', hw: 'teacher.hw.toggle', token: tk, id: tg.getAttribute('data-hw-toggle') }); })
        .then(function () { D.tat = 0; tLoad(true); }).catch(function () { });
      return;
    }
    var dl = t.closest('[data-hw-del]');
    if (dl) {
      e.preventDefault();
      if (!confirm('تحذف الواجب ده؟')) return;
      tokenP().then(function (tk) { return post({ action: 'progress', hw: 'teacher.hw.del', token: tk, id: dl.getAttribute('data-hw-del') }); })
        .then(function () { D.tat = 0; tLoad(true); }).catch(function () { });
    }
  }, true);

  var tmr = null;
  function poke() { clearTimeout(tmr); tmr = setTimeout(function () { mountCard(); mountTeacher(); }, 250); }

  function boot() {
    mountCard(); mountTeacher();
    load(false);
    try { var mo = new MutationObserver(poke); mo.observe(document.body, { childList: true, subtree: true }); } catch (e) { }
    setInterval(function () { load(false); if (isTeacher()) tLoad(false); }, 120000);
    /* وضع المعلم بيتفعّل بعد ما Firebase يرد (من غير أي تغيير في الصفحة)، فبنعيد
       الفحص كل شوية بدل ما نستنى MutationObserver */
    setInterval(function () {
      mountCard(); mountTeacher();
      var c = document.getElementById(CARD);
      if (c && !D.at && vis(c) && !D.busy) load(false);
    }, 2000);
    window.addEventListener('hashchange', function () { setTimeout(function () { D.at = 0; load(true); }, 400); });
    /* رجوع التاب للظهور: بنسأل تاني — أرخص من إن الكارت يفضل فاضي */
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) return;
      D.at = 0; load(true);
      if (isTeacher()) { D.tat = 0; tLoad(true); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.ictHomework = { load: load, list: function () { return D.list; } };
})();
