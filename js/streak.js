/* =====================================================================
   الستريك + الهدف اليومي + لوحة الصدارة الأسبوعية
   ---------------------------------------------------------------------
   إيه اللي بيعمله الملف ده؟
     • كارت في الرئيسية (تانية بكالوريا) وكمان في رئيسية تالتة إعدادي.
     • «ستريك» = عدد الأيام الورا بعض اللي فيها نشاط (سؤال واحد على الأقل).
     • «هدف يومي» = عدد الأسئلة اللي الطالب عايز يحلها في اليوم (٥/١٠/١٥/٢٠)،
       والطالب بيغيّره من نفس الكارت.
     • «لوحة صدارة أسبوعية» = أعلى ٥ طلاب في الأسبوع الحالي + ترتيب الطالب.

   العدّ بيحصل إزاي؟
     • بنقرا عدد الأسئلة اللي الطالب جاوبها من التخزين الموجود أصلًا:
         - تانية بكالوريا: appState.solvedAssess (المفاتيح اللي بتبدأ بـ assess-)
         - تالتة إعدادي: localStorage['p3_a_*'] (tf + mcq لكل درس)
     • أول ما الصفحة تتفتح في اليوم، بنحفظ «خط الأساس» (العدد الحالي)،
       وأسئلة النهاردة = العدد الحالي ناقص خط الأساس. الطريقة دي مش بتلمس
       أي كود قديم ومش بتغيّر شكل البيانات.

   الحفظ فين؟
     • على السيرفر (Apps Script) عشان الستريك يفضل مع الطالب على أي جهاز،
       ولوحة الصدارة تتحسب مرة واحدة هناك (مش كل طالب يقرا كل الطلاب).
     • الإرسال بيحصل كل دقيقة بالكتير، وفورًا لما الطالب يغيّر هدفه.
     • لو النت قطع أو السيرفر مش راضي: الكارت بيكمل على الجهاز لوحده،
       وبيقول للطالب بهدوء إن الحفظ هيرجع لما الاتصال يرجع.

   إمتى بيتغيّر؟
     • لو الهدف الافتراضي (١٠) اتغيّر: DEF_GOAL تحت.
     • لو عايز تشيل الكارت من قسم معيّن: دوّر على mount() تحت.
     • أي تعديل هنا: زوّد ?v= بتاع الملف ده في index.html.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__ictStkLoaded) return;
  window.__ictStkLoaded = true;

  var S = String(window.SERVER_URL || '').replace(/\/+$/, ''); /* لينك سكربت السيرفر */
  /* حسابات مستثناة من لوحة الصدارة (حسابات تجريبية مش طلاب حقيقيين).
     أي حساب اسمه أو إيميله فيه واحد من الدوال دي بيتشال من الترتيب. */
  var ICT_STK_EXCLUDE = ['muse-test', 'muse test', 'musetest'];
  function ictStkExcluded(r) {
    var t = String((r && (r.n || r.e || r.name || r.email)) || '').toLowerCase();
    if (!t) return false;
    for (var i = 0; i < ICT_STK_EXCLUDE.length; i++) { if (t.indexOf(ICT_STK_EXCLUDE[i]) >= 0) return true; }
    return false;
  }
  var GOALS = [5, 10, 15, 20];   /* الاختيارات اللي بتظهر للطالب في الهدف اليومي */
  var DEF_GOAL = 10;             /* الهدف الافتراضي لأي طالب جديد */
  var DAYCAP = 400;              /* سقف أمان لعدد أسئلة اليوم الواحد */
  var LKEY = 'ict_stk_v1_';      /* بادئة تخزين الكارت على الجهاز */
  var CARD_ID = 'ict-stk-card';
  var SYNC_MS = 60000;           /* أقل مدة بين إرسالين للسيرفر */

  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  /* أرقام عربية (٠١٢) → إنجليزية، زي باقي المنصة */
  function latn(s) {
    return String(s == null ? '' : s).replace(/[\u0660-\u0669]/g, function (d) {
      return String('\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'.indexOf(d));
    });
  }
  /* أرقام إنجليزية دائمًا (قاعدة المنصة): بنستخدم latn عشان لو أي رقم جاي عربي يتحول */
  function n2a(n) {
    return latn(String(Number(n) || 0));
  }
  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }

  /* appState معرّف بـ let جوه app.v7.js، فبنقراه بالاسم مباشرة (window.appState مش مضمون) */
  function st() {
    try { if (typeof appState !== 'undefined' && appState) return appState; } catch (e) { }
    try { return window.appState || null; } catch (e) { return null; }
  }

  /* تاريخ اليوم بتوقيت القاهرة بشكل YYYY-MM-DD (الستريك بيتحسب بتوقيت مصر) */
  function todayKey() {
    try {
      var f = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' });
      var v = f.format(new Date());
      if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
    } catch (e) { }
    var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  /* معرّف الجهاز: نفس المعرّف اللي المنصة بتستخدمه في التصحيح (ict_assess_dev) */
  function devId() {
    try {
      var k = 'ict_assess_dev', v = localStorage.getItem(k);
      if (!v) {
        v = 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
        localStorage.setItem(k, v);
      }
      return String(v).replace(/[^0-9A-Za-z_-]/g, '').slice(0, 40);
    } catch (e) { return ''; }
  }
  function p3name() { try { return String(localStorage.getItem('p3name') || '').slice(0, 40); } catch (e) { return ''; } }

  /* مين الطالب؟ حساب (تانية بكالوريا) ← كود (تالتة إعدادي) ← الجهاز (زائر) */
  function who() {
    var s = st(), u = s && s.currentUser;
    if (u && u.uid && !s.isTeacherMode && u.username !== 'mr_walid_preview') {
      return { kind: 'u', id: 'u_' + u.uid, name: String(u.fullName || u.username || '') };
    }
    var code = '';
    try { code = String(localStorage.getItem('p3code') || '').replace(/[^0-9A-Za-z]/g, '').toUpperCase(); } catch (e) { }
    if (code.length >= 4) return { kind: 'c', id: 'c_' + code, code: code, name: p3name() };
    return { kind: 'd', id: 'd_' + devId(), name: p3name() };
  }

  /* كم سؤال جاوب الطالب؟ (تانية بكالوريا + تالتة إعدادي على نفس الجهاز) */
  function count2bac() {
    var s = st(), sa = (s && s.solvedAssess) || {}, n = 0, k;
    for (k in sa) {
      if (!Object.prototype.hasOwnProperty.call(sa, k)) continue;
      if (k.indexOf('assess-') !== 0) continue;   /* اختيارات الدروس بس (مش المقالي ولا الامتحانات) */
      n++;
    }
    return n;
  }
  function countP3() {
    var n = 0;
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!k || k.indexOf('p3_a_') !== 0) continue;
        var v = null;
        try { v = JSON.parse(localStorage.getItem(k) || '{}'); } catch (e) { v = null; }
        if (!v || typeof v !== 'object') continue;
        n += Object.keys(v.tf || {}).length + Object.keys(v.mcq || {}).length;
      }
    } catch (e) { }
    return n;
  }
  function rawCount() { return count2bac() + countP3(); }

  function loadRec(id) {
    try { var o = JSON.parse(localStorage.getItem(LKEY + id) || '{}'); return (o && typeof o === 'object') ? o : {}; } catch (e) { return {}; }
  }
  function saveRec(id, o) { try { localStorage.setItem(LKEY + id, JSON.stringify(o)); } catch (e) { } }

  /* بنحسب أسئلة النهاردة ونرجّع كمان الهدف المحفوظ */
  function tick() {
    var w = who(), rec = loadRec(w.id), d = todayKey();
    if (!rec.base || rec.base.d !== d) { rec.base = { d: d, n: rawCount() }; }
    var n = Math.max(0, rawCount() - num(rec.base.n));
    if (n > DAYCAP) n = DAYCAP;
    rec.today = { d: d, n: n };
    rec.name = w.name || rec.name || '';
    if (!rec.goal || GOALS.indexOf(num(rec.goal)) < 0) rec.goal = DEF_GOAL;
    saveRec(w.id, rec);
    return { w: w, rec: rec, n: n, goal: num(rec.goal) };
  }

  /* ===== الكارت ===== */
  var CSS = '' +
    '#ict-stk-card{background:#fff;border:1px solid #e2e8f0;border-radius:20px;padding:16px;box-shadow:0 1px 3px rgba(15,23,42,.05);margin:0}' +
    '#ict-stk-card .stk-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:12px}' +
    '#ict-stk-card h3{font-size:16px;font-weight:800;color:#0f172a;margin:0}' +
    '#ict-stk-card .stk-note{font-size:11px;font-weight:700;color:#64748b}' +
    '#ict-stk-card .stk-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:stretch;grid-auto-rows:1fr;margin-bottom:18px}' +
    '#ict-stk-card .stk-box{border:1px solid #e2e8f0;border-radius:14px;padding:12px;background:#f8fafc;display:flex;flex-direction:column;height:100%;box-sizing:border-box;min-width:0;overflow:hidden}' +
    '#ict-stk-card .stk-lab{font-size:11px;font-weight:800;color:#475569;margin-bottom:4px}' +
    '#ict-stk-card .stk-big{font-size:22px;font-weight:900;color:#0f172a;line-height:1.2}' +
    '#ict-stk-card .stk-small{font-size:11px;font-weight:700;color:#64748b;margin-top:2px}' +
    '#ict-stk-card .stk-fire{color:#ea580c}' +
    '#ict-stk-card .stk-soft{font-size:15px;font-weight:800;line-height:1.6;display:inline-block;max-width:100%}' +
    '#ict-stk-card .stk-bar{height:10px;border-radius:99px;background:#e2e8f0;overflow:hidden;margin:8px 0 6px}' +
    '#ict-stk-card .stk-bar span{display:block;height:100%;background:linear-gradient(90deg,#0d9488,#0891b2);border-radius:99px;transition:width .35s}' +
    '#ict-stk-card .stk-goals{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:10px}' +
    '#ict-stk-card .stk-goal{font-size:11px;font-weight:800;padding:5px 0;border-radius:99px;border:1px solid #cbd5e1;background:#fff;color:#334155;cursor:pointer;width:100%;min-width:0;text-align:center;box-sizing:border-box}' +
    '#ict-stk-card .stk-goal.on{background:#0f766e;border-color:#0f766e;color:#fff}' +
    '#ict-stk-card .stk-board{margin-top:18px;border-top:1px dashed #cbd5e1;padding-top:14px}' +
    '#ict-stk-card .stk-row{display:flex;align-items:center;gap:8px;font-size:12px;font-weight:700;color:#334155;padding:3px 0}' +
    '#ict-stk-card .stk-row .stk-rk{width:20px;text-align:center;color:#64748b;font-weight:800}' +
    '#ict-stk-card .stk-row .stk-nm{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '#ict-stk-card .stk-row .stk-pt{font-weight:900;color:#0f766e}' +
    '#ict-stk-card .stk-row.me{background:#ecfdf5;border-radius:8px;padding:3px 6px}' +
    '#ict-stk-card .stk-empty{font-size:12px;font-weight:700;color:#64748b;line-height:1.9}' +
    '#ict-stk-card .stk-msg{font-size:11px;font-weight:700;color:#b45309;margin-top:8px}' +
    'html.dark #ict-stk-card{background:#1e293b;border-color:#334155}' +
    'html.dark #ict-stk-card h3,html.dark #ict-stk-card .stk-big{color:#f1f5f9}' +
    'html.dark #ict-stk-card .stk-box{background:#0f172a;border-color:#334155}' +
    'html.dark #ict-stk-card .stk-lab,html.dark #ict-stk-card .stk-small,html.dark #ict-stk-card .stk-note{color:#cbd5e1}' +
    'html.dark #ict-stk-card .stk-bar{background:#334155}' +
    'html.dark #ict-stk-card .stk-goal{background:#0f172a;border-color:#334155;color:#e2e8f0}' +
    'html.dark #ict-stk-card .stk-goal.on{background:#0d9488;border-color:#0d9488;color:#fff}' +
    'html.dark #ict-stk-card .stk-row{color:#e2e8f0}' +
    'html.dark #ict-stk-card .stk-row.me{background:#064e3b}' +
    'html.dark #ict-stk-card .stk-empty{color:#cbd5e1}' +
    '@media(max-width:420px){#ict-stk-card{padding:14px}#ict-stk-card .stk-grid{grid-template-columns:1fr}#ict-stk-card .stk-big{font-size:20px}}';

  function style() {
    if (document.getElementById('ict-stk-style')) return;
    var s = document.createElement('style');
    s.id = 'ict-stk-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  var net = '';          /* آخر حالة اتصال بالسيرفر */
  var busy = false;

  function cardHTML(t) {
    var rec = t.rec || {}, srv = rec.srv || null;
    var goal = num(t.goal) || DEF_GOAL;
    var n = num(t.n);
    var pct = goal ? Math.min(100, Math.round(n * 100 / goal)) : 0;
    var streak = srv ? num(srv.streak) : 0;
    /* لو الطالب جاوب النهاردة قبل ما السيرفر يرد، الستريك يبدأ يبان فورًا */
    if (!streak && n > 0) streak = 1;
    var best = srv ? num(srv.best) : 0;
    var week = srv ? num(srv.week) : 0;
    var rank = srv ? num(srv.rank) : 0;
    var total = srv ? num(srv.total) : 0;
    var top = (srv && srv.top && srv.top.length) ? srv.top.filter(function (r) { return !ictStkExcluded(r); }) : [];

    var h = '<div class="stk-head"><h3>🔥 إنجازك اليومي</h3>' +
      '<span class="stk-note">' + (t.w.kind === 'd' ? 'محفوظ على الجهاز ده' : 'محفوظ في حسابك — بيظهر على أي جهاز') + '</span></div>';

    h += '<div class="stk-grid">';
    h += '<div class="stk-box"><div class="stk-lab">الستريك</div><div class="stk-big stk-fire">' +
      (streak ? (n2a(streak) + ' يوم') : '<span class="stk-soft">لسه ما بدأش</span>') + '</div>' +
      '<div class="stk-small">' + (streak ? ('أحسن ستريك ليك: ' + n2a(best) + ' يوم') : 'حل سؤال النهاردة والستريك يبدأ') + '</div></div>';
    /* لو الطالب عدّى الهدف مابنكتبش «20 من 10» — بنقفل الرقم عند الهدف والباقي في السطر الصغير */
    var shown = Math.min(n, goal);
    h += '<div class="stk-box"><div class="stk-lab">هدف النهاردة</div><div class="stk-big">' + n2a(shown) + ' من ' + n2a(goal) + (n >= goal ? ' ✅' : '') + '</div>' +
      '<div class="stk-bar"><span style="width:' + pct + '%"></span></div>' +
      '<div class="stk-small">' + (n >= goal ? ('خلصت هدف النهاردة 🎉 حليت ' + n2a(n) + ' سؤال') : ('فاضل ' + n2a(Math.max(0, goal - n)) + ' سؤال وتخلص هدف النهاردة')) + '</div>' +
      '<div class="stk-goals">' + GOALS.map(function (g) {
        return '<button type="button" class="stk-goal' + (g === goal ? ' on' : '') + '" data-goal="' + g + '">' + n2a(g) + '</button>';
      }).join('') + '</div></div>';
    h += '</div>';

    h += '<div class="stk-board"><div class="stk-lab">🏆 لوحة الصدارة — الأسبوع ده' +
      (week ? (' · جاوبت ' + n2a(week) + ' سؤال') : '') +
      (rank && total ? (' · ترتيبك ' + n2a(rank) + ' من ' + n2a(total)) : '') + '</div>';
    if (t.w.kind === 'd') {
      h += '<div class="stk-empty">لوحة الصدارة للطلاب المسجلين. سجّل بالكود بتاعك (أو ادخل بحسابك) عشان اسمك يظهر فيها.</div>';
    } else if (top.length) {
      h += top.slice(0, 5).map(function (r, i) {
        return '<div class="stk-row' + (r.me ? ' me' : '') + '"><span class="stk-rk">' + n2a(i + 1) + '</span>' +
          '<span class="stk-nm">' + esc(r.n || 'طالب') + (r.me ? ' (إنت)' : '') + '</span>' +
          '<span class="stk-pt">' + n2a(num(r.p)) + '</span></div>';
      }).join('');
    } else {
      h += '<div class="stk-empty">لسه محدش حل أسئلة الأسبوع ده. كن أول واحد 💪</div>';
    }
    h += '</div>';

    if (net) {
      h += '<div class="stk-msg">' + (net === 'net' || net === 'noserver' ? 'مش قادر أوصل للسيرفر دلوقتي — الأرقام دي من جهازك وهتتزامن لما النت يرجع.' : 'الحفظ على السيرفر هيتم في أول فرصة.') + '</div>';
    }
    return h;
  }

  function paint() {
    var card = document.getElementById(CARD_ID);
    if (!card) return;
    var t = tick();
    card.innerHTML = cardHTML(t);
  }

  /* بيركّب الكارت في المكان المناسب: رئيسية تالتة إعدادي، أو رئيسية تانية بكالوريا */
  function mount() {
    style();
    var p3slot = document.getElementById('p3-prog-slot');
    var card = document.getElementById(CARD_ID);
    if (p3slot && p3slot.parentNode) {
      /* القسم ده هو اللي ظاهر: الكارت لازم يبقى جوه رئيسية تالتة إعدادي */
      if (!card) {
        card = document.createElement('div');
        card.id = CARD_ID;
        card.style.margin = '14px 0';
      }
      if (card.parentNode !== p3slot.parentNode || card.previousSibling !== p3slot) {
        p3slot.parentNode.insertBefore(card, p3slot.nextSibling);
      }
      paint();
      return;
    }
    var anchor = document.getElementById('stat-exam');
    var grid = anchor && anchor.closest ? anchor.closest('.grid') : null;
    if (grid && grid.parentNode) {
      if (!card) {
        card = document.createElement('div');
        card.id = CARD_ID;
      }
      if (card.parentNode !== grid.parentNode || card.previousSibling !== grid) {
        grid.parentNode.insertBefore(card, grid.nextSibling);
      }
      paint();
    }
  }

  /* أي رسمة جديدة للصفحة (تبويب/قسم) بتمر هنا — بندوّر على مكان الكارت من غير ما نكرره */
  var tmr = null;
  function poke() { clearTimeout(tmr); tmr = setTimeout(function () { mount(); paint(); }, 200); }

  function post(body) {
    if (!S) return Promise.reject(new Error('no_server'));
    var opts = { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(body), redirect: 'follow' };
    var ctrl = null;
    try { if (window.AbortController) { ctrl = new AbortController(); opts.signal = ctrl.signal; setTimeout(function () { try { ctrl.abort(); } catch (e) { } }, 12000); } } catch (e) { }
    return fetch(S, opts).then(function (r) { return r.json(); });
  }

  /* إرسال الحالة للسيرفر: مرة كل دقيقة بالكتير، وفورًا لو force */
  var lastSync = 0, lastN = -1, lastOkN = -1, rateUntil = 0;
  function sync(force) {
    var t = tick(), w = t.w;
    if (busy) return;
    /* السيرفر بيرفض الإرسال المتكرر بـ«rate»: بعد الرفض بنستنى 10 دقايق،
       والإرسال العادي مش أكتر من مرة كل 5 دقايق، ومش بنبعت لو الرقم ماتغيّرش */
    if (rateUntil && Date.now() < rateUntil) return;
    if (!force && Date.now() - lastSync < 300000) return;
    if (force && num(t.n) === lastOkN && Date.now() - lastSync < 180000) return;
    busy = true;
    var tokP = Promise.resolve('');
    if (w.kind === 'u') {
      try {
        var cs = window.cloudStore, cu = cs && cs.auth && cs.auth.currentUser;
        if (cu) tokP = cu.getIdToken().then(function (x) { return x || ''; }).catch(function () { return ''; });
      } catch (e) { }
    }
    tokP.then(function (tk) {
      var body = { action: 'progress', sb: 'sync', dev: devId(), kind: w.kind, n: t.n, goal: t.goal, name: w.name || '', code: w.code || '' };
      if (tk) body.token = tk;
      return post(body);
    }).then(function (j) {
      if (j && j.ok) {
        lastN = num(t.n); lastOkN = num(t.n);
        var rec = loadRec(w.id);
        rec.srv = {
          streak: num(j.streak), best: num(j.best), week: num(j.week), points: num(j.points),
          rank: num(j.rank), total: num(j.total), top: (j.top || []), at: Date.now()
        };
        if (j.goal) rec.goal = num(j.goal);
        saveRec(w.id, rec);
        net = '';
      } else {
        /* السيرفر بيرد «rate» لما الإرسال يتكرر بسرعة: ده مش عطل نت —
           بنسيب آخر أرقام معروفة ونعيد المحاولة بعد 5 دقايق بدل ما نستسلم */
        if (j && j.error === 'rate') { rateUntil = Date.now() + 600000; lastSync = Date.now(); net = ''; }
        else net = (j && j.error) || 'bad';
      }
    }).catch(function () { net = 'net'; }).then(function () {
      busy = false; lastSync = Date.now(); paint();
    });
  }

  /* ضغطة على أزرار الهدف */
  function onGoal(g) {
    var t = tick(), rec = loadRec(t.w.id);
    if (GOALS.indexOf(g) < 0) return;
    rec.goal = g;
    saveRec(t.w.id, rec);
    paint();
    sync(true);
  }

  function bind() {
    document.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('#ict-stk-card .stk-goal') : null;
      if (!b) return;
      e.preventDefault();
      onGoal(num(b.getAttribute('data-goal')));
    }, true);
  }

  function boot() {
    mount();
    paint();
    bind();
    /* أول مزامنة بعد شوية عشان ما نتعبش الصفحة وهي بتفتح */
    setTimeout(function () { sync(false); }, 2500);
    setInterval(function () { poke(); }, 30000);
    setInterval(function () { sync(false); }, 300000);
    /* الرقم اتغيّر (الطالب حل سؤال) → بنبعت، بحد أدنى 3 دقايق بين كل إرسالين */
    setInterval(function () { try { if (num(tick().n) !== lastOkN) sync(true); } catch (e) { } }, 60000);
    try {
      var mo = new MutationObserver(poke);
      mo.observe(document.body, { childList: true, subtree: true });
    } catch (e) { }
    window.addEventListener('online', function () { sync(true); });
    window.addEventListener('hashchange', function () { setTimeout(function () { mount(); paint(); }, 350); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  /* للاختبار من الكونسول: window.ictStreak.sync(true) */
  window.ictStreak = { sync: sync, paint: paint, who: who, today: todayKey };
})();
