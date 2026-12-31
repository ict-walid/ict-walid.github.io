/* قسم تالتة إعدادي المفتوح: يعمل بدون تسجيل دخول. يعتمد على prep3-data.js */
(function () {
  'use strict';
  var BASE = (function () {
    var s = document.currentScript; if (s && s.src) return s.src.replace(/[^\/]*$/, '');
    return 'prep3/';
  })();
  /*
     رقم واتساب المعلم الظاهر في قسم تالتة إعدادي. لو الرقم اتغيّر، غيّره هنا
     وفي index.html (سكشن التواصل) — الرقم ده هو اللي الطالب بيكلم عليه.
   */
  var PHONE = '01225632200', WA = 'https://wa.me/2' + PHONE;
  /*
     لينك المنصة اللي بيتحط في المشاركة والـ QR. متغيّرش الدومين — الطلاب متعوّدين عليه.
   */
  var SITE = 'https://ict-walid.github.io/';
  /*
     ملف المذكرة (PDF) على جوجل درايف. لو رفعت مذكرة جديدة، بدّل الـ id اللي بعد id=
     وسيب باقي اللينك زي ما هو. تأكد إن الملف متاح للجميع (Anyone with the link).
   */
  var NOTE_PDF = 'https://drive.google.com/uc?export=download&id=1uEWJEsd_bFyDqkAxvcBQLdyGtnMna_VI';
  /*
     عارض المذكرة جوه الصفحة: قبل كده اللينك كان بينزّل/يفتح الملف بره المنصة،
     فالطالب على الموبايل كان بيتوه ومش بيرجع للامتحان. العارض ده بيقفل ويرجع
     للدرس أو الامتحان زي ما هو، وإجابات الطالب مش بتتأثر.
   */
  var NOTE_PDF_ID = '1uEWJEsd_bFyDqkAxvcBQLdyGtnMna_VI';
  window.p3OpenPdf = function () {
    try {
      if (document.getElementById('p3pdf-ov')) return;
      var ov = document.createElement('div');
      ov.id = 'p3pdf-ov';
      ov.setAttribute('style', 'position:fixed;inset:0;z-index:2147483000;background:#0f172a;display:flex;flex-direction:column;direction:rtl');
      ov.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px 12px;background:#0f172a;color:#fff;font-family:Cairo,system-ui,sans-serif">' +
        '<b style="font-size:14px">📄 المذكرة PDF</b>' +
        '<span style="display:flex;gap:8px">' +
        '<a href="' + NOTE_PDF + '" download style="border:0;background:#334155;color:#fff;border-radius:10px;padding:8px 12px;font-weight:800;font-size:12px;text-decoration:none;font-family:inherit">⬇ تحميل</a>' +
        '<button type="button" id="p3pdf-x" style="border:0;background:#0d9488;color:#fff;border-radius:10px;padding:8px 14px;font-weight:800;font-size:13px;font-family:inherit;cursor:pointer">✕ رجوع</button>' +
        '</span></div>' +
        '<iframe src="https://drive.google.com/file/d/' + NOTE_PDF_ID + '/preview" style="flex:1;width:100%;border:0;background:#fff" allow="autoplay; encrypted-media"></iframe>';
      document.body.appendChild(ov);
      document.getElementById('p3pdf-x').onclick = function () { try { ov.remove(); } catch (e) { } };
    } catch (e) { }
  };
var IMG_LOGO = 'data:image/png;base64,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';
  var IMG_COVER = window.PREP3_COVER || '/img/og-image.jpg';
  /*
     مكان حفظ بيانات اللي بيسيبوا رقمهم في صندوق «سجل بياناتك» (اسم/رقم/محافظة).
     اسم المستند leads9 — لو غيّرته، القراءة في لوحة المعلم هتفضل فاضية.
   */
  var LEADS = 'artifacts/ict-mr-walid-app/public/data/leads9';

  /* سكربت التصحيح على السيرفر — بيشتغل بس لو window.SERVER_URL متحدد */
  var SERVER = (function(){ var u = (window.SERVER_URL || '').replace(/\/+$/, ''); return u; })();
  /* نداء السيرفر: مهلة 10 ثواني + محاولة تانية تلقائية (التصحيح كان بيفشل على نت بطيء) */
  /*
     نداء واحد للسيرفر: مهلة 10 ثواني (ms) وبيرجّع JSON.
     لو الشبكة بطيئة، srvTry اللي تحت بتعيد المحاولة مرة واحدة بعد 1.2 ثانية.
   */
  function srvFetch(body, ms) {
    var opts = { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(body), redirect: 'follow' };
    var ctrl = null;
    if (window.AbortController) { try { ctrl = new AbortController(); opts.signal = ctrl.signal; } catch (e) { } }
    var tm = setTimeout(function () { if (ctrl) { try { ctrl.abort(); } catch (e) { } } }, ms || 10000);
    return fetch(SERVER, opts).then(function (r) { clearTimeout(tm); return r.json(); }, function (e) { clearTimeout(tm); throw e; });
  }
  function srvTry(body) {
    return srvFetch(body, 10000).catch(function () {
      return new Promise(function (res) { setTimeout(res, 1200); }).then(function () { return srvFetch(body, 10000); });
    });
  }
  function tokP() {
    try {
      var cs = window.cloudStore, cu = cs && cs.auth && cs.auth.currentUser;
      if (!cu || typeof cu.getIdToken !== 'function') return Promise.resolve('');
      return cu.getIdToken().then(function (t) { return t || ''; }).catch(function () { return ''; });
    } catch (e) { return Promise.resolve(''); }
  }
  function srv(action, payload) {
    if (!SERVER) return Promise.resolve(null);
    var body = { action: action };
    if (payload) { for (var k in payload) { if (Object.prototype.hasOwnProperty.call(payload, k)) body[k] = payload[k]; } }
    body.dev = devId();
    /* الكود بيتبعت مع أي طلب تصحيح: السكربت بيرفض التصحيح وهو مقفول من غير كود سليم */
    if (action !== 'state' && action !== 'code') {
      try { var pc = localStorage.getItem('p3code'); if (pc) body.code = pc; } catch (e) { }
    }
    /* توكن الحساب: من غيره السيرفر بيرد graded:false (تصحيح من غير مفاتيح)،
       فالإجابات الصح والشرح وأخطاء الدرس كلها كانت بتضيع للطالب المسجل بحساب */
    return tokP().then(function (tk) {
      if (tk) body.token = tk;
      return srvTry(body);
    })
      .then(function (d) {
        /* الكود مش سليم أو القسم اتقفل: بنرجّعه لشاشة الكود */
        if (d && d.error === 'need_code') {
          try { localStorage.removeItem('p3code'); } catch (e) { }
          GATE = null; GATE_P = null; gateDrop();
          setTimeout(function () { try { route(); } catch (e) { } }, 50);
        }
        return d;
      }).catch(function () { return null; });
  }
  var P3K = null, P3K_P = null, DATA_P = null, DATA_FAIL = 0;
  function hydrate() {
    if (!P3K || !window.PREP3) return;
    (window.PREP3.lessons || []).forEach(function (l) {
      var k = P3K[l.id]; if (!k) return;
      (l.tf || []).forEach(function (q, i) { if (k.tf && k.tf[i] !== undefined) q.a = !!k.tf[i]; });
      (l.mcq || []).forEach(function (q, i) { if (k.mcq && k.mcq[i] !== undefined) q.a = k.mcq[i]; });
      (l.essay || []).forEach(function (q, i) { if (k.essay && k.essay[i] !== undefined) q.a = k.essay[i]; });
    });
  }
  /* مفاتيح الإجابات بقت بتيجي من السكربت مع كل تصحيح، فمفيش مسار Firestore للمفاتيح في الواجهة.
     الدالة فاضلة بنفس الاسم عشان نقاط النداء القديمة تكمل زي ما هي. */
  function loadKeys() {
    P3K = {}; P3K_P = Promise.resolve(P3K);
    return P3K_P;
  }

  /* في وضع السيرفر: بنجيب تصحيح كل سؤال من السكربت وقت ما الطالب يجاوب */
  function srvAns(l, st, cb) {
    if (!SERVER) return cb();
    var tf = {}, mcq = {}, any = false;
    ['tf', 'mcq'].forEach(function (t) {
      (l[t] || []).forEach(function (q, i) {
        var v = st[t] && st[t][i];
        if (v === undefined || q.a !== undefined) return;
        if (t === 'tf') tf[i] = v ? 1 : 0; else mcq[i] = Number(v);
        any = true;
      });
    });
    if (!any) return cb();
    /* طلب واحد لكل الدرس بدل طلب لكل سؤال */
    srv('lesson', { lesson: l.id, tf: tf, mcq: mcq }).then(function (d) {
      if (d && d.ok) {
        ['tf', 'mcq'].forEach(function (t) {
          var m = d[t] || {};
          Object.keys(m).forEach(function (k) {
            var q = (l[t] || [])[Number(k)];
            if (!q || !m[k]) return;
            /* بعد التسليم الكامل بس السيرفر بيرجع الإجابة الصح؛ قبل كده صح/غلط فقط */
            if (m[k].correct !== undefined) q.a = (t === 'tf' ? !!m[k].correct : m[k].correct);
            if (m[k].right !== undefined) q.r = !!m[k].right;
            /* شرح السؤال بقى من السيرفر بعد التسليم (اتشال من الملف العام عشان مايسرّبش الإجابة) */
            if (m[k].expl) q.n = String(m[k].expl);
          });
        });
        cb(); return;
      } else if (d && d.error === 'rate') { cb(); rateNote(); return; }
      cb();
    }, function () { cb(); });
  }

  var P3BASE = 'artifacts/ict-mr-walid-app/public/data/p3keys';
  var P3API = 'AIzaSyCWY9GlGjJ60fdpAYo7waUn5iORfR41t00';
  /* الترم التاني: الحالة في Firestore settings/p3terms، مقفول افتراضيًا لحد ما المعلم يفتحه */
  var TERM2 = false, TERM_P = null;
  function term2Load() {
    if (TERM_P) return TERM_P;
    /* في وضع السكربت: حالة الترم التاني بتيجي من السكربت، فبتشتغل للزائر من غير تسجيل دخول */
    if (SERVER) {
      TERM_P = srv('state').then(function (d) {
        TERM2 = !!(d && d.ok && d.term2Open === true); return TERM2;
      }).catch(function () { TERM2 = false; return false; });
      return TERM_P;
    }
    TERM_P = fetch('https://firestore.googleapis.com/v1/projects/ict-walid/databases/(default)/documents/artifacts/ict-mr-walid-app/public/data/settings/p3terms?key=' + P3API, { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (d) { TERM2 = !!(d && d.fields && d.fields.term2Open && d.fields.term2Open.booleanValue === true); return TERM2; })
      .catch(function () { TERM2 = false; return false; });
    return TERM_P;
  }
  function termBar(cur) {
    var on = 'background:#0d9488;border-color:#0d9488;color:#fff', off = 'background:transparent;border-color:currentColor;color:inherit';
    var b = 'flex:1 1 150px;height:48px;border-radius:14px;border:1px solid;font-weight:900;font-family:inherit;font-size:15px;cursor:pointer;';
    return '<div style="display:flex;gap:10px;margin:0 0 16px;flex-wrap:wrap">' +
      '<button type="button" data-term="1" style="' + b + (cur === 1 ? on : off) + '">الترم الأول</button>' +
      '<button type="button" data-term="2" style="' + b + (cur === 2 ? on : off) + '">' + (TERM2 ? 'الترم الثاني' : '🔒 الترم الثاني') + '</button></div>';
  }
  function wireTerms(r) {
    r.querySelectorAll('[data-term]').forEach(function (x) {
      x.onclick = function () { if (x.getAttribute('data-term') === '2') term2(); else home(); };
    });
  }
  /* ---- بوابة الترم التاني: اسم ثلاثي + كود من المعلم (مفتاح مستقل عن كود القسم) ---- */
  function t2CodeGet() { try { return localStorage.getItem('p3t2code') || ''; } catch (e) { return ''; } }
  function t2CodeSet(c) { try { localStorage.setItem('p3t2code', c); } catch (e) { } }
  function t2CodeClear() { try { localStorage.removeItem('p3t2code'); } catch (e) { } }
  /* نداء للسيرفر من غير ما نلمس كود القسم (p3code) */
  function t2srv(action, payload) {
    if (!SERVER) return Promise.resolve(null);
    var body = { action: action };
    if (payload) { for (var k in payload) { if (Object.prototype.hasOwnProperty.call(payload, k)) body[k] = payload[k]; } }
    body.dev = devId();
    return tokP().then(function (tk) { if (tk) body.token = tk; return body; }).then(function (b) {
      return fetch(SERVER, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(b), redirect: 'follow' })
        .then(function (r) { return r.json(); });
    }).catch(function () { return null; });
  }
  function t2GateUI(b, r) {
    b.innerHTML = '<div class="p3-box"><div class="p3-h">الترم التاني — تالتة إعدادي</div>' +
      '<p style="font-weight:600;line-height:1.9">الترم التاني بيتفتح بكود من مستر وليد محمود. اكتب اسمك الثلاثي والكود اللي معاك.</p>' +
      '<input id="p3t2name" class="p3-in" placeholder="الاسم الثلاثي" autocomplete="off" style="width:100%;margin-top:12px">' +
      '<div style="display:flex;gap:8px;margin-top:8px"><input id="p3t2codein" class="p3-in" placeholder="الكود" autocomplete="off" style="flex:1">' +
      '<button class="p3-btn pri" id="p3t2go">فتح</button></div>' +
      '<div id="p3t2msg" style="margin-top:10px;font-weight:700;color:#b91c1c"></div>' +
      '<p style="margin-top:14px;font-size:13px;color:#64748b">لو معندكش كود، ابعت على واتساب: <a href="' + WA + '" target="_blank"><span dir="ltr">' + PHONE + '</span></a></p></div>';
    var nm = b.querySelector('#p3t2name'), inp = b.querySelector('#p3t2codein'), msg = b.querySelector('#p3t2msg');
    var go = function () {
      var n = String(nm.value || '').replace(/\s+/g, ' ').trim();
      var c = String(inp.value || '').replace(/[^0-9A-Za-z]/g, '').toUpperCase();
      if (n.length < 6 || n.split(' ').length < 2) { msg.textContent = 'اكتب اسمك الثلاثي كامل.'; return; }
      if (c.length < 4) { msg.textContent = 'اكتب الكود صح.'; return; }
      msg.style.color = '#0f172a'; msg.textContent = 'بنراجع الكود…';
      t2srv('t2code', { code: c, name: n }).then(function (d) {
        if (!d) { msg.style.color = '#b91c1c'; msg.textContent = 'تعذر التحقق من الكود. جرب تاني.'; return; }
        if (d.ok) { t2CodeSet(c); term2(); return; }
        msg.style.color = '#b91c1c';
        msg.textContent = d.reason === 'revoked' ? 'الكود ده ملغي. كلم مستر وليد.'
          : d.reason === 'devices' ? 'الكود ده اتفتح على جهازين خلاص، ومينفعش يفتح على جهاز تالت. اطلب من مستر وليد كود جديد.'
            : d.reason === 'rate' ? 'محاولات كتير. استنى شوية وجرب تاني.'
              : d.reason === 'name' ? 'اكتب اسمك الثلاثي كامل.'
                : 'الكود مش صح.';
      });
    };
    b.querySelector('#p3t2go').onclick = go;
    inp.onkeydown = function (e) { if (e.key === 'Enter') go(); };
  }
  /* الترم التاني: بوابة كود، وبعدها المحتوى لما المعلم يفتحه */
  function term2() {
    curKey = '';
    var r = mount();
    r.innerHTML = '<main class="p3-wrap">' + bar(false) + termBar(2) + '<div id="p3t2-body" class="p3-box"><div class="p3-load">بنحمّل…</div></div>' + foot() + '</main>' + waFab();
    r.scrollTop = 0; wire(); wireTerms(r);
    term2Load().then(function (open) {
      var b = r.querySelector('#p3t2-body'); if (!b) return;
      var saved = t2CodeGet();
      var showContent = function () {
        var b2 = r.querySelector('#p3t2-body'); if (!b2) return;
        if (open) {
          b2.innerHTML = '<div class="p3-h">الترم التاني</div><p style="font-weight:600;line-height:1.9">لسه مفيش دروس مضافة للترم التاني. أول ما المذكرة تيجي هتلاقي الدروس هنا بنفس طريقة الترم الأول.</p>';
        } else {
          b2.innerHTML = '<div style="text-align:center"><div style="font-size:44px">🔒</div><div class="p3-h">الترم التاني قريبًا</div><p style="font-weight:600;line-height:1.9">الكود اتأكد ✓ — والترم التاني لسه مش مفتوح للطلاب. هيتفتح لما المدرس يفتحه.</p></div>';
        }
        wireTerms(r);
      };
      if (!saved) { t2GateUI(b, r); wireTerms(r); return; }
      t2srv('t2check', { code: saved }).then(function (d) {
        if (d && d.valid) { showContent(); return; }
        t2CodeClear(); t2GateUI(r.querySelector('#p3t2-body') || b, r); wireTerms(r);
      });
    });
  }

  var GATE = null, GATE_P = null;
  /* تجربة gate2 (مخفية): ?gate2=1 في الرابط أو gate2=1 جوه الهاش. من غيرها السلوك الحالي بالظبط */
  var G2 = (function () { try { return /(?:^|[?&])gate2=1/.test(location.search) || /gate2=1/.test(location.hash); } catch (e) { return false; } })();
  function gateStatic() {
    var t0 = Date.now();
    return fetch('data/p3gate.json?cb=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) return null; return r.json().then(function (d) { if (!d || typeof d.open !== 'boolean') return null; gateLog('static', Date.now() - t0, 'open=' + d.open); return { open: d.open }; }); })
      .catch(function () { return null; });
  }
  function gateFast2() {
    var t0 = Date.now(), ctrl = null, opts = { cache: 'no-store' };
    if (window.AbortController) { try { ctrl = new AbortController(); opts.signal = ctrl.signal; } catch (e) { } }
    var tm = setTimeout(function () { if (ctrl) { try { ctrl.abort(); } catch (e) { } } }, 2500);
    return fetch(GATE_REST, opts).then(function (r) {
      clearTimeout(tm);
      if (!r.ok) { gateLog('fs2-fail', Date.now() - t0, 'status=' + r.status); return null; }
      return r.json().then(function (d) { var f = d && d.fields && d.fields.open; if (!f || typeof f.booleanValue !== 'boolean') return null; gateLog('fs2', Date.now() - t0, 'open=' + f.booleanValue); return { open: f.booleanValue }; });
    }).catch(function (e) { clearTimeout(tm); gateLog('fs2-fail', Date.now() - t0, 'err=' + String((e && e.name) || e)); return null; });
  }
  function applyGate2(g) {
    var was = GATE ? GATE.open : null;
    GATE = g; gateSave(g);
    if (was !== g.open) { try { route(); } catch (e) { } }
  }
  var GATE_R2 = null;
  function gateRefresh2() {
    if (GATE_R2) return;
    GATE_R2 = gateFast2().then(function (g) {
      GATE_R2 = null;
      if (g) { applyGate2(g); return; }
      return gateStatic().then(function (s) { if (s) applyGate2(s); });
    }).catch(function () { GATE_R2 = null; });
  }
  function loadGate2() {
    if (GATE) { gateRefresh2(); return Promise.resolve(GATE); }
    var cached = gateCachedAny();
    if (cached) { gateLog('cache2', 0, 'open=' + cached.open); GATE = cached; gateRefresh2(); return Promise.resolve(GATE); }
    if (GATE_P) return GATE_P;
    GATE_T0 = Date.now();
    var screenT = setTimeout(function () { screenT = null; if (!GATE && !p3HasContent()) { try { gatePendingScreen(); } catch (e) { } } }, 2000);
    GATE_P = gateFast2().then(function (g) { return g || gateStatic(); }).then(function (g) {
      if (screenT) { clearTimeout(screenT); screenT = null; }
      if (g) { GATE = g; gateSave(g); GATE_FAILED = false; return g; }
      GATE_FAILED = true; return null;
    }, function () { if (screenT) { clearTimeout(screenT); screenT = null; } GATE_FAILED = true; return null; });
    return GATE_P;
  }
  function p3url(doc) { return 'https://firestore.googleapis.com/v1/projects/ict-walid/databases/(default)/documents/' + P3BASE + '/' + doc + '?key=' + P3API; }
  /* حالة القسم بتيجي من السيرفر وبتاخد ~3 ثواني، فبنحتفظ بيها في الذاكرة واللوكال ستوريج
     لمدة قصيرة، وبنستخدمها على طول عند التنقل، وبنحدّثها في الخلفية */
  var GATE_TTL = 30 * 60 * 1000, GATE_CK = 'p3gate', GATE_R = null, GATE_TRIED = 0;
  /* مستند صغير في Firestore بقراءة عامة لحالة القسم — أسرع بكتير من نداء Apps Script */
  var GATE_DOC = 'artifacts/ict-mr-walid-app/public/data/settings/p3gate';
  var TEACHER_EMAIL = 'teacher@ict-walid.app';
  var GATE_T0 = 0, GATE_FAILED = false;
  function gateCached() {
    try {
      var raw = localStorage.getItem(GATE_CK); if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o || typeof o.open !== 'boolean' || !o.t) return null;
      if ((Date.now() - o.t) > GATE_TTL) return null;
      return { open: o.open };
    } catch (e) { return null; }
  }
  function gateSave(g) { try { localStorage.setItem(GATE_CK, JSON.stringify({ open: !!g.open, t: Date.now() })); } catch (e) { } }
  function gateDrop() { try { localStorage.removeItem(GATE_CK); } catch (e) { } }
  /* قراءة مباشرة بـ fetch على Firestore REST: مستند صغير، قراءة عامة، مش محتاجة تسجيل دخول
     ومش محتاجة تحميل وحدة Firebase (اللي كانت بتضيف مئات الكيلوبايتات على المسار الحرج) */
  var FB_KEY = 'AIzaSyCWY9GlGjJ60fdpAYo7waUn5iORfR41t00';
  var GATE_REST = 'https://firestore.googleapis.com/v1/projects/ict-walid/databases/(default)/documents/artifacts/ict-mr-walid-app/public/data/settings/p3gate?key=' + FB_KEY;
  function gateLog(src, ms, extra) {
    try { console.info('[prep3] gate source=' + src + ' ms=' + ms + (extra ? ' ' + extra : '')); } catch (e) { }
  }
  function gateFast() {
    var t0 = Date.now();
    return fetch(GATE_REST, { cache: 'no-store' })
      .then(function (r) {
        if (!r.ok) { gateLog('firestore-fail', Date.now() - t0, 'status=' + r.status); return null; }
        return r.json().then(function (d) {
          var f = d && d.fields && d.fields.open;
          if (!f || typeof f.booleanValue !== 'boolean') { gateLog('firestore-empty', Date.now() - t0, 'status=' + r.status); return null; }
          gateLog('firestore', Date.now() - t0, 'status=' + r.status + ' open=' + f.booleanValue);
          return { open: f.booleanValue };
        });
      })
      .catch(function (e) { gateLog('firestore-fail', Date.now() - t0, 'err=' + String((e && e.message) || e).slice(0, 40)); return null; });
  }
  /* آخر حالة متخزنة حتى لو الكاش منتهي — آخر خط دفاع قبل رسالة الفشل */
  function gateCachedAny() {
    try {
      var raw = localStorage.getItem(GATE_CK); if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o || typeof o.open !== 'boolean') return null;
      return { open: o.open };
    } catch (e) { return null; }
  }
  /* نداء Apps Script بمهلة 3 ثواني + تسجيل الحالة بالتفصيل (من غير ما نلمس srv بتاعة التصحيح) */
  function srvGate() {
    var t0 = Date.now(), ctrl = null, opts = { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ action: 'state', dev: devId() }), redirect: 'follow' };
    if (window.AbortController) { try { ctrl = new AbortController(); opts.signal = ctrl.signal; } catch (e) { } }
    var tm = setTimeout(function () { if (ctrl) { try { ctrl.abort(); } catch (e) { } } }, 10000);
    return fetch(SERVER, opts).then(function (r) {
      clearTimeout(tm);
      if (!r.ok) { gateLog('apps-script-fail', Date.now() - t0, 'status=' + r.status); return null; }
      return r.json().then(function (d) {
        if (d && d.ok) { var g = { open: d.gateOpen !== false }; gateLog('apps-script', Date.now() - t0, 'status=' + r.status + ' open=' + g.open); return g; }
        gateLog('apps-script-empty', Date.now() - t0, 'status=' + r.status);
        return null;
      }, function () { gateLog('apps-script-fail', Date.now() - t0, 'bad-json'); return null; });
    }).catch(function (e) { clearTimeout(tm); gateLog('apps-script-fail', Date.now() - t0, 'err=' + String((e && e.name) || e)); return null; });
  }
  /* شاشة فشل نهائي (بعد فشل كل المصادر) فيها زرار إعادة محاولة */
  function gateFailScreen() {
    var r = mount();
    r.innerHTML = '<div class="p3-load" style="flex-direction:column;text-align:center;line-height:1.9">' +
      '<div style="font-size:16px;color:#0f172a;font-weight:800">القسم مش بيتحمّل دلوقتي</div>' +
      '<div style="font-size:13.5px;font-weight:600;color:#64748b;max-width:380px">اتأكد إن النت شغال وجرب تاني.</div>' +
      '<button class="p3-btn pri" id="p3-retry2" style="margin-top:14px">إعادة المحاولة</button></div>';
    var b = r.querySelector('#p3-retry2');
    if (b) b.onclick = function () { GATE_FAILED = false; GATE_P = null; GATE_TRIED = 0; try { loading('بنجهّز القسم…'); } catch (e) { } try { route(); } catch (e) { } };
    r.scrollTop = 0;
  }
  /* شاشة انتظار فيها زرار إعادة المحاولة بدل ما الصفحة تفضل معلقة */
  function gatePendingScreen() {
    var r = mount();
    r.innerHTML = '<style>#p3 .p3-load{display:flex;align-items:center;justify-content:center;gap:10px;padding:64px 16px 10px;font-weight:700;font-size:15px;color:#64748b}#p3 .p3-spin{width:22px;height:22px;border-radius:50%;border:3px solid rgba(13,148,136,.22);border-top-color:#0d9488;animation:p3spin .7s linear infinite}@keyframes p3spin{to{transform:rotate(360deg)}}#p3 .p3-prog{position:relative;height:4px;border-radius:99px;background:rgba(13,148,136,.15);overflow:hidden;margin:0 auto;max-width:220px}#p3 .p3-prog i{position:absolute;top:0;bottom:0;width:40%;background:#0d9488;border-radius:99px;animation:p3prog 1.1s ease-in-out infinite}@keyframes p3prog{0%{left:-40%}100%{left:100%}}</style>' +
      '<div class="p3-load"><span class="p3-spin"></span> بنجهّز القسم…</div><div class="p3-prog"><i></i></div>' +
      '<div style="text-align:center;margin-top:18px"><button class="p3-btn pri" id="p3-retry">إعادة المحاولة</button></div>';
    var b = r.querySelector('#p3-retry');
    if (b) b.onclick = function () {
      GATE_P = null; GATE_TRIED = 0;
      try { loading('بنجهّز القسم…'); } catch (e) { }
      try { route(); } catch (e) { }
    };
    r.scrollTop = 0;
  }
  /* بنكتب الحالة في المستند السريع لما نعرفها من السيرفر — المعلم بس اللي مسموح له بالكتابة */
  function gateFastSave(g) {
    try {
      var cs = window.cloudStore;
      var u = cs && cs.auth && cs.auth.currentUser;
      /* لازم نكتب من نسخة Firebase اللي عليها جلسة المعلم (مش نسخة القسم اللي من غير تسجيل) */
      if (!u || u.email !== TEACHER_EMAIL || !cs.db || !cs.setDoc || !cs.doc) return;
      cs.setDoc(cs.doc(cs.db, GATE_DOC), { open: !!g.open, ts: new Date() }, { merge: true }).catch(function () { });
    } catch (e) { }
  }
  function gateRefresh() {
    if (!SERVER || GATE_R) return;
    GATE_R = srv('state').then(function (d) {
      GATE_R = null;
      if (!d || !d.ok) return;
      var g = { open: d.gateOpen !== false }, was = GATE ? GATE.open : null;
      GATE = g; gateSave(g); gateFastSave(g);
      if (was !== null && was !== g.open && g.open === false && !codeOK()) { try { route(); } catch (e) { } }
    }, function () { GATE_R = null; });
  }
  function loadGate() {
    if (G2) return loadGate2();
    if (GATE) { gateRefresh(); return Promise.resolve(GATE); }
    var cg = gateCached();
    if (cg) { gateLog('cache', 0, 'open=' + cg.open); GATE = cg; gateRefresh(); return Promise.resolve(GATE); }
    if (GATE_P) return GATE_P;
    GATE_T0 = Date.now();
    /* أقصى انتظار 2 ثانية: بعدها شاشة «بنجهّز القسم…» بزرار إعادة محاولة، والمحاولة بتكمل في الخلفية */
    var screenT = setTimeout(function () {
      screenT = null;
      if (!GATE && !p3HasContent()) { try { gatePendingScreen(); } catch (e) { } }
    }, 2000);
    var finish = function (g) {
      if (screenT) { clearTimeout(screenT); screenT = null; }
      if (g) { GATE = g; gateSave(g); GATE_FAILED = false; }
    };
    /* الترتيب: Firestore → Apps Script → آخر حالة متخزنة → إعادة محاولة بعد ثانيتين → رسالة فشل */
    var attempt = function (n) {
      /* المصدرين بيبدأوا مع بعض (كل واحد ~1-1.5 ثانية)، والأولوية لـ Firestore لو رد */
      var fastP = gateFast();
      var srvP = SERVER ? srvGate() : Promise.resolve(null);
      return fastP.then(function (g) {
        if (g) return g;
        return srvP.then(function (g2) {
          if (g2) { gateFastSave(g2); return g2; }
          var st = gateCachedAny();
          if (st) { gateLog('stale-cache', 0, 'open=' + st.open); return st; }
          if (n < 1) {
            gateLog('retry', 0);
            return new Promise(function (res) { setTimeout(res, 2000); }).then(function () { return attempt(n + 1); });
          }
          gateLog('all-failed', Date.now() - GATE_T0);
          GATE_FAILED = true;
          return null;
        });
      });
    };
    GATE_P = attempt(0).then(function (g) { finish(g); return g; }, function () { finish(null); GATE_FAILED = true; return null; });
    return GATE_P;
  }
  function legacyGate() {
    return fetch(p3url('gate'), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
      var open = true;
      if (d && d.fields && d.fields.open && d.fields.open.booleanValue !== undefined) open = d.fields.open.booleanValue;
      GATE = { open: open }; gateSave(GATE); return GATE;
    }).catch(function () { GATE = { open: true }; return GATE; });
  }
  function codeOK() { try { return !!localStorage.getItem('p3code'); } catch (e) { return false; } }
  /* رسالة الهدوء: بتظهر لو السيرفر رفض الطلب بسبب الزحمة، ومش بتأثر على تصحيح أي سؤال */
  var RATE_T = null;
  function rateNote() {
    var r = mount(); if (!r) return;
    var n = r.querySelector('#p3-rate');
    if (!n) {
      n = document.createElement('div'); n.id = 'p3-rate';
      n.style.cssText = 'position:fixed;z-index:10050;left:50%;transform:translateX(-50%);top:14px;background:#b91c1c;color:#fff;font-weight:800;padding:10px 16px;border-radius:12px;box-shadow:0 6px 20px rgba(0,0,0,.25);font-size:14px';
      r.appendChild(n);
    }
    n.textContent = 'استنى شوية وجرب تاني';
    clearTimeout(RATE_T);
    RATE_T = setTimeout(function () { var x = r.querySelector('#p3-rate'); if (x && x.parentNode) x.parentNode.removeChild(x); }, 6000);
  }
  /* هوية الجهاز: رقم عشوائي بيتولد مرة واحدة ويفضل في المتصفح. مفيش أي بصمة للجهاز. */
  var DEV_MEM = '';
  function devId() {
    try {
      var d = localStorage.getItem('p3dev');
      if (d) return d;
      var a = new Uint8Array(12), i;
      if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(a);
      else for (i = 0; i < 12; i++) a[i] = Math.floor(Math.random() * 256);
      d = Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
      localStorage.setItem('p3dev', d);
      return d;
    } catch (e) {
      if (!DEV_MEM) DEV_MEM = 'm' + Math.random().toString(36).slice(2, 12);
      return DEV_MEM;
    }
  }
  function gateScreen() {
    var r = mount();
    r.innerHTML = top() + '<main class="p3-wrap"><div class="p3-bar2"><button class="p3-back" data-exit="">‹ رجوع للمنصة</button>' + themeBtn() + '</div>' +
      '<div class="p3-box"><div class="p3-h">تالتة إعدادي</div>' +
      '<p style="font-weight:600;color:#475569;line-height:1.9">القسم ده محتاج كود من مستر وليد محمود. اكتب الكود اللي معاك وهيفتح.</p>' +
      '<div style="display:flex;gap:8px;margin-top:12px"><input id="p3codein" class="p3-in" placeholder="الكود" style="flex:1" autocomplete="off">' +
      '<button class="p3-btn pri" id="p3codego">فتح</button></div>' +
      '<div id="p3codemsg" style="margin-top:10px;font-weight:700;color:#b91c1c"></div>' +
      '<p style="margin-top:14px;font-size:13px;color:#64748b">لو معندكش كود، ابعت على واتساب: <a href="' + WA + '" target="_blank"><span dir="ltr">' + PHONE + '</span></a></p></div></main>';
    wire();
    var inp = r.querySelector('#p3codein'), msg = r.querySelector('#p3codemsg');
    var go = function () {
      var c = (inp.value || '').replace(/[^0-9A-Za-z]/g, '').toUpperCase();
      if (c.length < 4) { msg.textContent = 'اكتب الكود صح.'; return; }
      msg.textContent = 'بنراجع الكود…';
      if (SERVER) {
        srv('code', { code: c, dev: devId() }).then(function (d) {
          if (d && d.error === 'rate') { msg.textContent = 'استنى شوية وجرب تاني'; return; }
          if (!d || !d.ok) { msg.textContent = 'تعذر التحقق من الكود. جرب تاني.'; return; }
          if (!d.valid) {
            msg.textContent = d.reason === 'revoked' ? 'الكود ده ملغي. كلم مستر وليد.'
              : (d.reason === 'devices' ? 'الكود ده اتفتح على جهازين خلاص، ومينفعش يفتح على جهاز تالت. اطلب من مستر وليد كود جديد.'
                : (d.reason === 'used' ? 'الكود ده مستخدم قبل كده.' : 'الكود مش صح.'));
            return;
          }
          try { localStorage.setItem('p3code', c); } catch (e) {}
          route();
        });
        return;
      }
      fetch(p3url('c_' + c), { cache: 'no-store' }).then(function (x) { return x.json(); }).then(function (d) {
        if (!d || !d.fields) { msg.textContent = 'الكود مش صح.'; return; }
        if (d.fields.revoked && d.fields.revoked.booleanValue) { msg.textContent = 'الكود ده ملغي. كلم مستر وليد.'; return; }
        try { localStorage.setItem('p3code', c); } catch (e) {}
        route();
      }).catch(function () { msg.textContent = 'تعذر التحقق من الكود. جرب تاني.'; });
    };
    r.querySelector('#p3codego').onclick = go;
    inp.onkeydown = function (e) { if (e.key === 'Enter') go(); };
  }
  var FB = { apiKey: 'AIzaSyCWY9GlGjJ60fdpAYo7waUn5iORfR41t00', authDomain: 'ict-walid.firebaseapp.com', projectId: 'ict-walid', appId: '1:783826795702:web:4831b8394d623b1c06fa17' };
  var GOVS = ['الدقهلية','القاهرة','الجيزة','الإسكندرية','القليوبية','الشرقية','الغربية','المنوفية','كفر الشيخ','دمياط','بورسعيد','الإسماعيلية','السويس','البحيرة','الفيوم','بني سويف','المنيا','أسيوط','سوهاج','قنا','الأقصر','أسوان','البحر الأحمر','الوادي الجديد','مطروح','شمال سيناء','جنوب سيناء','أخرى'];
  var D = function () { return window.PREP3 || { lessons: [] }; };
  var root, cssDone = false;
  function $(h) { var d = document.createElement('div'); d.innerHTML = h; return d.firstElementChild; }
  function ar2w(s) { return String(s == null ? '' : s).replace(/[٠-٩۰-۹]/g, function (d) { var c = d.charCodeAt(0); return String(c >= 0x06F0 ? c - 0x06F0 : c - 0x0660); }); }
  function esc(s) { return ar2w(String(s == null ? '' : s)).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function n2a(n) { return String(n).replace(/\d/g, function (d) { return '0123456789'[d]; }); }
  var LET = ['أ', 'ب', 'ج', 'د'];
  function ensureCss() {
    if (cssDone) return; cssDone = true;
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = BASE + '../../css/prep3.css?v=23'; document.head.appendChild(l);
  }
  /* اسم الطالب (اختياري): بيتحفظ على الجهاز وبيتبعت مع تسليم الامتحان الشامل بس،
     عشان المعلم يعرف مين حل. القسم فاضل مفتوح من غير تسجيل. */
  function p3name() { try { return String(localStorage.getItem('p3name') || '').slice(0, 40); } catch (e) { return ''; } }
  function p3setName(v) { try { var s = String(v || '').trim().slice(0, 40); if (s) localStorage.setItem('p3name', s); else localStorage.removeItem('p3name'); } catch (e) { } }
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem('p3_' + k)); localStorage.setItem('p3_' + k, JSON.stringify(v)); } catch (e) { } }
  function srcTag() { try { return (new URLSearchParams(location.search).get('src') || 'direct').slice(0, 20); } catch (e) { return 'direct'; } }
  function lessonUrl(id) { return SITE + '#prep3/' + id; }

  /* المسار في الهاش: الدرس والتبويب، عشان الريفريش وزرار الرجوع يفتكروا */
  var MAIN_OK = { explain: 1, video: 1, q: 1 }, TAB_OK = { tf: 1, mcq: 1, essay: 1 };
  function hashFor(id, main, tab) {
    var s = '#prep3/' + id;
    if (main) { s += '/' + main; if (main === 'q' && tab) s += '/' + tab; }
    return s;
  }
  function setHash(h) { try { if (location.hash !== h) history.replaceState(null, '', h); } catch (e) { } }
  var curKey = '';
  function saveScroll(k, v) { try { if (k) sessionStorage.setItem('p3sy_' + k, String(v)); } catch (e) { } }
  function getScroll(k) { try { var v = sessionStorage.getItem('p3sy_' + k); return v === null ? null : +v; } catch (e) { return null; } }
  function trackScroll(r) {
    if (r.__p3sy) return;
    r.__p3sy = function () { if (curKey) saveScroll(curKey, r.scrollTop); };
    r.addEventListener('scroll', r.__p3sy, { passive: true });
  }
  function loading(note) {
    var r = mount();
    var msg = note || 'جاري تحميل الدرس...';
    r.innerHTML = '<style>#p3 .p3-load{display:flex;align-items:center;justify-content:center;gap:10px;padding:64px 16px 10px;font-weight:700;font-size:15px;color:#64748b}#p3 .p3-spin{width:22px;height:22px;border-radius:50%;border:3px solid rgba(13,148,136,.22);border-top-color:#0d9488;animation:p3spin .7s linear infinite}@keyframes p3spin{to{transform:rotate(360deg)}}#p3 .p3-prog{position:relative;height:4px;border-radius:99px;background:rgba(13,148,136,.15);overflow:hidden;margin:0 auto;max-width:220px}#p3 .p3-prog i{position:absolute;top:0;bottom:0;width:40%;background:#0d9488;border-radius:99px;animation:p3prog 1.1s ease-in-out infinite}@keyframes p3prog{0%{left:-40%}100%{left:100%}}</style><div class="p3-load"><span class="p3-spin"></span> ' + msg + '</div><div class="p3-prog"><i></i></div>';
    r.scrollTop = 0;
  }

  function applyTheme() {
    var t = null; try { t = localStorage.getItem('ict-theme'); } catch (e) { }
    var dark;
    if (t === 'dark') dark = true;
    else if (t === 'light') dark = false;
    else dark = !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.toggle('dark', dark);
  }
  function themeBtn() {
    return '<button class="p3-theme" data-theme="" title="تبديل الوضع الليلي المريح للعين" aria-label="تبديل وضع الإضاءة"><svg class="p3-moon" width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"></path></svg><svg class="p3-sun" width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"></path></svg></button>';
  }
  function bar(back) { return '<div class="p3-bar2">' + (back ? '<button class="p3-back" data-go="">‹ خريطة المنهج</button>' : '<span></span>') + '<button class="p3-back" data-sch="">🔎 بحث</button>' + themeBtn() + '</div>'; }
  function mount() {
    ensureCss(); applyTheme();
    if (!root) { root = document.createElement('div'); root.id = 'p3'; document.body.appendChild(root); document.documentElement.style.overflow = 'hidden'; }
    return root;
  }
  var examTimer = null;
  function unmount() { if (examTimer) { clearInterval(examTimer); examTimer = null; } if (root) { root.remove(); root = null; document.documentElement.style.overflow = ''; } }

  function top(active) {
    if (!active) return '<div class="p3-head"><a class="p3-head-b" href="' + SITE + '#login"><img src="' + IMG_LOGO + '" alt="" width="34" height="34"><span><b>م/ وليد محمود</b><small>تالتة إعدادي • تكنولوجيا المعلومات</small></span></a></div>';
    var tabs = [['home','المنهج',''],['lessons','الشرح','/lessons'],['gloss','المصطلحات','/tools/gloss'],['lab','المحاكاة','/tools/lab'],['cards','البطاقات','/tools/cards'],['exam','الاختبار','/exam']];
    var n = '<nav aria-label="التنقل الرئيسي لتالتة إعدادي">' + tabs.map(function(t) {
      return '<a href="#prep3' + t[2] + '"' + (active === t[0] ? ' aria-current="page"' : '') + '>' + t[1] + '</a>';
    }).join('') + '</nav>';
    return '<header class="p3-nav-head"><div class="p3-nav-inner"><a class="p3-nav-brand" href="#prep3"><img src="/img/logo.png" alt="" width="40" height="40"><span>منصة مستر وليد محمود<small>تالتة إعدادي · تكنولوجيا المعلومات</small></span></a>' + n + themeBtn() + '</div></header>';
  }
  function foot() { return '<footer class="p3-foot"><a href="' + SITE + '" data-exit="">المنصة كاملة: منصة م/ وليد محمود ›</a></footer>'; }
  function waFab() { return '<a class="p3-wa" href="' + WA + '" target="_blank" rel="noopener">واتساب</a>'; }

  var UNITS = [[1, 'الوحدة الأولى: الذكاء الاصطناعي ولغات البرمجة', '🤖'], [2, 'الوحدة الثانية: الذكاء الاصطناعي والأمن السيبراني', '🛡️']];
  function isDone(l) { var t = l.tf.length + l.mcq.length, n = (store('done_' + l.id) || {}).n || 0; return t > 0 && n >= t; }
  /* ===== أدوات المراجعة: قاموس المصطلحات، البطاقات، المحاكاة =====
     كل المعاني هنا مأخوذة من شرح م/ وليد محمود لكل درس، مفيش حاجة مضافة من برة. */
  /* قاموس المصطلحات: لو عدّلت هنا، عدّل نفس المصطلح في data/p3-terms.js كمان (البحث الشامل بيقرا منها) */
  var P3T = {
    u1l1: [
      { t: 'التفكير الحاسوبي', en: 'Computational Thinking', d: 'طريقة منظمة للتفكير تساعدنا على حل المشكلات بنفس أسلوب الكمبيوتر، ويعتمد على أربع خطوات: تحليل المشكلة، التعرف على الأنماط، التجريد، تصميم الخوارزمية.' },
      { t: 'تحليل المشكلة', en: 'Decomposition', d: 'تقسيم المشكلة الكبيرة إلى أجزاء صغيرة يسهل فهمها.' },
      { t: 'التعرف على الأنماط', en: 'Pattern Recognition', d: 'ملاحظة التشابه بين المشكلات الحالية ومشكلات سابقة.' },
      { t: 'التجريد', en: 'Abstraction', d: 'التركيز على المعلومات المهمة وترك التفاصيل غير الضرورية.' },
      { t: 'تصميم الخوارزمية', en: 'Algorithm', d: 'وضع خطوات محددة ومرتبة لحل المشكلة.' }
    ],
    u1l2: [
      { t: 'الخوارزمية', en: 'Algorithm', d: 'مجموعة من الخطوات المرتبة ترتيباً منطقياً لحل مشكلة معينة أو إنجاز مهمة محددة.' },
      { t: 'الخوارزميات الشرطية', en: 'Conditional', d: 'تعتمد على جملة if: إذا تحقق الشرط ينفذ أمراً، وإذا لم يتحقق ينفذ أمراً آخر.' },
      { t: 'الخوارزميات التكرارية', en: 'Loop', d: 'تكرر نفس العملية عدة مرات، فتوفر الوقت والجهد بدلاً من كتابة الكود مرات كثيرة.' },
      { t: 'خوارزميات البحث', en: 'Search', d: 'تبحث عن قيمة معينة داخل البيانات، مثل البحث عن الرقم 10.' },
      { t: 'خوارزميات الترتيب', en: 'Sorting', d: 'ترتب البيانات، مثل ترتيب الأرقام من الأصغر إلى الأكبر.' },
      { t: 'تعلم الآلة', en: 'Machine Learning', d: 'البرنامج يتعلم من البيانات والأمثلة بدل الأوامر الثابتة، وكلما زادت البيانات تحسنت النتائج.' },
      { t: 'التعلم العميق', en: 'Deep Learning', d: 'يستخدم شبكات عصبية متعددة الطبقات، ويستخدم في التعرف على الصور والصوت والوجه وفي ترجمة اللغات.' },
      { t: 'الشكل البيضاوي', en: 'Oval', d: 'في المخطط الانسيابي: البداية والنهاية.' },
      { t: 'المستطيل', en: 'Rectangle', d: 'في المخطط الانسيابي: العمليات الحسابية أو الخطوات الثابتة.' },
      { t: 'متوازي الأضلاع', en: 'Parallelogram', d: 'في المخطط الانسيابي: الإدخال والإخراج.' },
      { t: 'المعين', en: 'Diamond', d: 'في المخطط الانسيابي: اتخاذ القرار (الشرط).' }
    ],
    u1l3: [
      { t: 'السلسلة النصية', en: 'String', d: 'مجموعة من الحروف أو الأرقام أو الرموز داخل علامتي تنصيص مزدوجتين أو مفردتين.' },
      { t: 'القائمة', en: 'List', d: 'مجموعة مرتبة من القيم داخل قوسين مربعين، وقابلة للتعديل بعد إنشائها.' },
      { t: 'الفهرس', en: 'Index', d: 'رقم موضع العنصر داخل السلسلة أو القائمة، ويبدأ من صفر. والفهرس السالب يعد من الآخر: -1 هو آخر عنصر.' },
      { t: 'len()', en: 'Length', d: 'دالة ترجع عدد حروف السلسلة أو عدد عناصر القائمة، مثل print(len("hello")) والناتج 5.' },
      { t: 'التعديل', en: 'Mutable / Immutable', d: 'القائمة قابلة للتعديل بعد إنشائها، أما السلسلة النصية فغير قابلة للتعديل.' },
      { t: 'append()', en: 'Append', d: 'تضيف عنصراً جديداً في آخر القائمة.' },
      { t: 'remove()', en: 'Remove', d: 'تحذف عنصراً من القائمة بالاسم.' }
    ],
    u1l4: [
      { t: 'الدالة', en: 'Function', d: 'مجموعة من التعليمات البرمجية نكتبها مرة واحدة ونستخدمها عدة مرات داخل البرنامج، زي الزر في الآلة الحاسبة.' },
      { t: 'المعاملات', en: 'Parameters', d: 'قيم نرسلها إلى الدالة لكي تعمل عليها، أي المدخلات التي تعتمد عليها الدالة في عملها.' }
    ],
    u1l5: [
      { t: 'ValueError', en: 'ValueError', d: 'يحدث عند إدخال نص بدل رقم، أي عند فشل تحويل نص يحتوي حروفاً إلى قيمة رقمية عبر int().' },
      { t: 'ZeroDivisionError', en: 'ZeroDivisionError', d: 'يحدث عند القسمة على صفر.' }
    ],
    u2l1: [
      { t: 'التنبؤ', en: 'Prediction', d: 'توقع قيمة غير معروفة بناءً على بيانات سابقة ووجود نمط: بيانات قديمة + اكتشاف النمط ← توقع قيمة جديدة.' },
      { t: 'بيانات سابقة', en: 'Data', d: 'معلومات قديمة حدثت بالفعل، مثل درجات الطالب في الشهور الماضية أو أسعار الذهب أو حالة الطقس.' },
      { t: 'النمط', en: 'Pattern', d: 'علاقة متكررة بين البيانات، مثل: كلما زادت ساعات المذاكرة زادت الدرجة.' },
      { t: 'النموذج الخطي', en: 'Linear Model', d: 'نموذج يربط المدخل بالمخرج بمعادلة y = wx + b، حيث w الوزن و b الحد الثابت.' }
    ],
    u2l2: [
      { t: 'الشفافية', en: 'Transparency', d: 'إذا استخدمت الذكاء الاصطناعي للبحث عن معلومات يجب أن تذكر ذلك في الهامش أو قسم المصادر.' },
      { t: 'الانتحال (السرقة الأدبية)', en: 'Plagiarism', d: 'أن تنسب نصاً لغيرك دون ذكر مصدره، والذكاء الاصطناعي قد يقتبس نصوصاً من كتب أخرى فتقع في الفخ دون قصد.' },
      { t: 'المعلومات الشخصية', en: 'PII', d: 'اسمك الكامل، عنوان منزلك، رقم هاتفك، اسم مدرستك: لا تشاركها مع أدوات الذكاء الاصطناعي.' },
      { t: 'كلمات المرور', en: 'Passwords', d: 'لا تطلب من الذكاء الاصطناعي تنظيم كلمات مرورك أو حفظها أبداً.' }
    ],
    u2l3: [
      { t: 'الألعاب الإلكترونية', en: 'Video Games', d: 'برامج أو تطبيقات رقمية تصمم بهدف الترفيه أو التعليم أو التدريب، وتمارس على الحاسب والهواتف الذكية وأجهزة الألعاب.' },
      { t: 'ألعاب تعليمية', en: 'Educational', d: 'تنمي المهارات العقلية مثل الرياضيات واللغات.' },
      { t: 'ألعاب استراتيجية', en: 'Strategy', d: 'تعلم التخطيط والتفكير البديل واتخاذ قرارات سريعة وصحيحة تحت ضغط.' },
      { t: 'ألعاب محاكاة', en: 'Simulation', d: 'تحاكي الواقع مثل قيادة السيارات أو الطيران.' }
    ],
    u2l4: [
      { t: 'التزييف العميق', en: 'Deepfake', d: 'استخدام الذكاء الاصطناعي لإنشاء صور أو فيديوهات أو أصوات مزيفة تبدو حقيقية جداً، مثل فيديو لشخص مشهور يقول أشياء لم يقلها.' },
      { t: 'الشبكات التوليدية التنافسية', en: 'GANs', d: 'تتكون من شبكتين: مولّد يحاول إنتاج محتوى مزيف، ومميّز يحاول اكتشافه، وكلما تطورت المنافسة أصبح التزييف أدق.' },
      { t: 'علامات التزييف', en: 'Detection', d: 'حركة العين والرمش غير طبيعية، إضاءة الوجه غير متناسقة، الصوت لا يتطابق مع الشفاه، تشوهات في الوجه، وخلفية غير واضحة.' }
    ]
  };
  /* قاموس المصطلحات مكشوف للقراءة بس عشان البحث الشامل يلاقيه */
  try { window.P3T_DATA = P3T; } catch (ePT) { }
  var P3T_SHAPE = [['البداية والنهاية', 'الشكل البيضاوي'], ['العمليات الحسابية أو الخطوات الثابتة', 'المستطيل'], ['الإدخال والإخراج', 'متوازي الأضلاع'], ['اتخاذ القرار (الشرط)', 'المعين']];
  var P3T_CODE = [
    ['print(len("hello"))', '5', 'طول النص'],
    ['print(text[0])', 'h', 'الوصول لحرف'],
    ['print(text[-1])', 'o', 'آخر حرف'],
    ['print("h" in text)', 'True', 'البحث في النص'],
    ['print(text.upper())', 'HELLO', 'حروف كبيرة']
  ];
  function p3tAll() {
    var out = [];
    (D().lessons || []).forEach(function (l) {
      (P3T[l.id] || []).forEach(function (e) { out.push({ l: l.id, no: l.no, title: l.title, t: e.t, en: e.en, d: e.d }); });
    });
    return out;
  }
  function p3tLessonName(id) {
    var l = (D().lessons || []).filter(function (x) { return x.id === id; })[0];
    return l ? ('الدرس ' + n2a(l.no) + ': ' + l.title) : id;
  }
  var P3T_CSS = '<style>' +
    /* one token set for all three tools: contrast, repetition, alignment, proximity */
    '.p3t-shell{--line:#e2e8f0;--bg:#fff;--sunk:#f8fafc;--ink:#0f172a;--mut:#64748b;--acc:#0d9488;--soft:#eff6ff;display:block;font-family:inherit;-webkit-text-size-adjust:100%;text-size-adjust:100%}' +
    'html.dark .p3t-shell{--line:#334155;--bg:#1e293b;--sunk:#0f172a;--ink:#f1f5f9;--mut:#94a3b8;--acc:#14b8a6;--soft:#0b2b3a}' +
    /* nav: segmented, one alignment line, equal gaps */
    '.p3t-tabs{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 16px}' +
    '.p3t-tabs.sub{margin:14px 0 0;gap:8px}' +
    '.p3t-tab{border:1px solid var(--line);background:var(--sunk);color:var(--ink);font-family:inherit;font-weight:800;font-size:14px;padding:0 16px;height:46px;border-radius:13px;cursor:pointer;line-height:1}' +
    '.p3t-tabs.sub .p3t-tab{height:40px;font-size:13px;padding:0 13px;border-radius:11px}' +
    '.p3t-tab.on{background:var(--acc);border-color:var(--acc);color:#fff;box-shadow:0 8px 18px -12px rgba(13,148,136,.95)}' +
    /* control row: same surface, same height, one line */
    '.p3t-top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;background:var(--sunk);border:1px solid var(--line);border-radius:16px;padding:12px 14px}' +
    '.p3t-top .p3t-side{display:flex;align-items:center;gap:10px;flex-wrap:wrap;min-width:0}' +
    '.p3t-lab{font-size:12.5px;font-weight:900;color:var(--mut)}' +
    '.p3t-in,.p3t-sel{border:1px solid var(--line);border-radius:11px;height:42px;padding:0 12px;font-family:inherit;font-size:13.5px;font-weight:800;background:var(--bg);color:var(--ink);min-width:0;max-width:100%}' +
    '.p3t-in{flex:1 1 220px}' +
    '.p3t-sel{max-width:none;flex:1 1 240px}@media(max-width:639px){.p3t-top .p3t-side{height:auto;align-content:flex-start;row-gap:8px}.p3t-lessonname{margin:0 0 2px!important;font-size:12px}.p3t-in,.p3t-sel{font-size:12.5px;height:48px;padding:0 8px}}' +
    /* على الموبايل: كل عنصر في سطر لوحده وبالعرض الكامل، عشان اسم الدرس يبان كامل ومفيش نص بيتقطع */
    '@media(max-width:639px){.p3t-top{flex-direction:column;align-items:stretch}.p3t-top .p3t-side{width:100%}.p3t-in,.p3t-sel{flex:1 1 100%;width:100%;max-width:none;font-size:13px;height:40px}.p3t-pill{white-space:normal;max-width:100%;text-align:center}}' +
    '.p3t-pill{display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:6px 13px;font-size:12.5px;font-weight:900;white-space:nowrap}' +
    '.p3t-pill.t{background:rgba(13,148,136,.14);color:#0f766e}' +
    'html.dark .p3t-pill.t{background:rgba(20,184,166,.18);color:#5eead4}' +
    '.p3t-pill.b{background:rgba(3,105,161,.12);color:#075985}' +
    'html.dark .p3t-pill.b{background:rgba(56,189,248,.16);color:#7dd3fc}' +
    '.p3t-count{font-size:15px;font-weight:900;color:var(--ink);white-space:nowrap}' +
    /* glossary grid: uses the desktop width */
    '.p3t-grid{display:grid;grid-template-columns:1fr;gap:12px;margin-top:14px}' +
    '@media(min-width:640px){.p3t-grid{grid-template-columns:1fr 1fr}}' +
    '@media(min-width:1080px){.p3t-grid{grid-template-columns:1fr 1fr 1fr;gap:14px}}' +
    '.p3t-card{background:var(--bg);border:1px solid var(--line);border-radius:16px;padding:15px 17px}' +
    '@media(min-width:900px){.p3t-card{padding:19px 21px;border-radius:18px}}' +
    '.p3t-term{font-size:16px;font-weight:900;color:var(--ink);display:flex;gap:8px;align-items:baseline;flex-wrap:wrap;line-height:1.5}' +
    '@media(min-width:900px){.p3t-term{font-size:18px}}' +
    '.p3t-en{font-size:11.5px;font-weight:800;color:#0d9488;direction:ltr}' +
    'html.dark .p3t-en{color:#5eead4}' +
    '.p3t-def{font-size:13.5px;line-height:1.95;color:#334155;margin-top:8px}' +
    '@media(min-width:900px){.p3t-def{font-size:14.5px}}' +
    'html.dark .p3t-def{color:#cbd5e1}' +
    '.p3t-src{font-size:11.5px;color:var(--mut);margin-top:8px;font-weight:700}' +
    /* flashcard: the تانية بكالوريا card, scaled to the desktop width */
    /* البطاقة بتطول مع المحتوى: الوشين في خلية واحدة، فمفيش قص ولا تراكب */
    '.p3t-flip{perspective:1400px;margin:16px 0 0;cursor:pointer}' +
    '@media(min-width:900px){.p3t-flip{margin-top:18px}}' +
    '.p3t-flip-in{position:relative;display:grid;width:100%;transform-style:preserve-3d;transition:transform .5s;border-radius:24px;box-shadow:0 22px 44px -28px rgba(15,23,42,.55)}' +
    '.p3t-flip.on .p3t-flip-in{transform:rotateY(180deg)}' +
    '.p3t-face{grid-area:1/1;position:relative;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:24px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:12px;padding:26px 20px;min-height:264px;border:2px solid #bfdbfe;background:linear-gradient(135deg,#fff,#eff6ff);overflow-wrap:anywhere;word-break:break-word}' +
    '@media(min-width:900px){.p3t-face{padding:34px 36px;min-height:330px;gap:16px}}' +
    'html.dark .p3t-face{border-color:#1e40af;background:linear-gradient(135deg,#1e293b,#1e293b)}' +
    '.p3t-face .p3t-lbl{font-size:12px;font-weight:900;letter-spacing:.04em;color:#2563eb}' +
    'html.dark .p3t-face .p3t-lbl{color:#93c5fd}' +
    '.p3t-face b{font-size:21px;line-height:1.6;font-weight:900;color:#0f172a;max-width:24ch}' +
    '@media(min-width:900px){.p3t-face b{font-size:32px;max-width:26ch}}' +
    'html.dark .p3t-face b{color:#f8fafc}' +
    '.p3t-face .p3t-en{font-size:13px;display:block}' +
    '.p3t-hint{font-size:12px;color:#94a3b8;display:flex;gap:6px;align-items:center;justify-content:center;font-weight:700}' +
    '.p3t-face.b{transform:rotateY(180deg);border-color:rgba(20,184,166,.45);background:linear-gradient(135deg,#1e3a8a,#134e4a)}' +
    '.p3t-face.b .p3t-lbl{color:#5eead4}' +
    '.p3t-face.b p{font-size:15.5px;line-height:1.9;font-weight:600;color:#f8fafc;max-width:50ch;margin:0;text-align:center}' +
    '@media(min-width:900px){.p3t-face.b p{font-size:20px;max-width:54ch}}' +
    '.p3t-face.b .p3t-hint{color:#bfdbfe}' +
    /* buttons: one shape, one height, three roles */
    '.p3t-ctrl{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-top:16px}' +
    '.p3t-ctrl .p3t-mid{display:flex;gap:8px;flex-wrap:wrap}' +
    '.p3t-btn{border:1px solid var(--line);background:var(--bg);color:var(--ink);font-family:inherit;font-weight:800;font-size:14px;height:46px;padding:0 18px;border-radius:13px;cursor:pointer;line-height:1}' +
    '.p3t-btn.sm{height:38px;font-size:12.5px;padding:0 13px;border-radius:11px}' +
    '.p3t-btn.pri{background:var(--acc);border-color:var(--acc);color:#fff}' +
    '.p3t-btn.warn{background:rgba(245,158,11,.16);border-color:transparent;color:#92400e}' +
    'html.dark .p3t-btn.warn{background:rgba(245,158,11,.2);color:#fcd34d}' +
    /* lab */
    '.p3t-opts{display:grid;grid-template-columns:1fr;gap:10px;margin-top:14px}' +
    '@media(min-width:760px){.p3t-opts{grid-template-columns:1fr 1fr}}' +
    '.p3t-opt{text-align:right;border:1px solid var(--line);background:var(--bg);border-radius:13px;padding:15px 17px;font-family:inherit;font-weight:800;font-size:14px;cursor:pointer;color:var(--ink);min-height:54px;line-height:1.5}' +
    '.p3t-opt.ok{background:#dcfce7;border-color:#16a34a;color:#14532d}' +
    '.p3t-opt.bad{background:#fee2e2;border-color:#dc2626;color:#7f1d1d}' +
    'html.dark .p3t-opt.ok{background:#14532d;color:#dcfce7;border-color:#16a34a}' +
    'html.dark .p3t-opt.bad{background:#7f1d1d;color:#fee2e2;border-color:#dc2626}' +
    '.p3t-msg{font-weight:900;font-size:14px;margin-top:12px;min-height:22px}' +
    '.p3t-glyph{font-size:44px;text-align:center;margin:16px 0;color:var(--ink);line-height:1}' +
    '.p3t-glyph svg{width:104px;height:52px;margin:0 auto}' +
    /* خريطة التدفق: الأشكال والأسهم بلون واحد بيتغير مع الوضع الليلي */
    '.p3f-wrap{max-width:440px;margin:14px auto 0}' +
    '.p3t-flow{margin:0;border:1px solid var(--line);border-radius:16px;background:var(--sunk);padding:12px 8px}' +
    '.p3t-flow svg{display:block;width:100%;height:auto;max-width:360px;margin:0 auto}' +
    '.p3f-sh{fill:var(--bg);stroke:#1d4ed8;stroke-width:1.7}' +
    'html.dark .p3f-sh{stroke:#60a5fa}' +
    '.p3f-l{fill:none;stroke:#475569;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}' +
    'html.dark .p3f-l{stroke:#94a3b8}' +
    '.p3f-ah{fill:#475569}html.dark .p3f-ah{fill:#94a3b8}' +
    '.p3f-t{fill:#0f172a;font-family:Cairo,system-ui,sans-serif;font-size:16px;font-weight:800;text-anchor:middle}' +
    'html.dark .p3f-t{fill:#f1f5f9}' +
    '.p3f-t2{font-size:15px}' +
    '.p3f-b{font-family:Cairo,system-ui,sans-serif;font-size:13px;font-weight:900;text-anchor:middle}' +
    '.p3f-yes{fill:#15803d}html.dark .p3f-yes{fill:#4ade80}' +
    '.p3f-no{fill:#b91c1c}html.dark .p3f-no{fill:#fca5a5}' +
    '.p3f-keys{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}' +
    '.p3f-key{display:flex;align-items:center;gap:8px;border:1px solid var(--line);border-radius:12px;padding:8px 10px;background:var(--bg);min-width:0}' +
    '.p3f-key svg{flex:none;width:44px;height:22px;display:block}' +
    '.p3f-key b{display:block;font-size:12px;font-weight:900;color:var(--ink);line-height:1.45}' +
    '.p3f-key small{display:block;font-size:11px;font-weight:700;color:var(--mut);line-height:1.45}' +
    '.p3f-g{display:block}' +
    '@media(min-width:900px){.p3t-glyph{font-size:56px}}' +
    '.p3t-code{background:#0f172a;color:#e2e8f0;border-radius:13px;padding:14px 16px;direction:ltr;text-align:left;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:13.5px;line-height:1.95;white-space:pre-wrap;margin-top:12px}' +
    '@media(min-width:900px){.p3t-code{font-size:15px}}' +
    '.p3t-out{display:flex;align-items:center;gap:10px;margin-top:12px;font-size:15px;font-weight:900;color:var(--ink)}' +
    '.p3t-out .p3t-en{font-size:15px}' +
    '.p3t-chips{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}' +
    '.p3t-chip{border:1px solid var(--line);background:var(--sunk);color:var(--ink);font-family:inherit;font-weight:800;font-size:13px;height:40px;padding:0 13px;border-radius:11px;cursor:pointer}' +
    '.p3t-chip.on{background:var(--acc);border-color:var(--acc);color:#fff}' +
    '</style>';
  var p3tState = { tab: 'gloss', q: '', lesson: 'all', card: 0, flipped: false, lab: 'steps', steps: [], shape: null, codeIdx: 0 };
  function p3tMastery() { try { return JSON.parse(localStorage.getItem('p3tmaster') || '{}') || {}; } catch (e) { return {}; } }
  function p3tSetMaster(k, v) { var m = p3tMastery(); if (v) m[k] = 1; else delete m[k]; try { localStorage.setItem('p3tmaster', JSON.stringify(m)); } catch (e) {} }
  function p3tCardKey(e) { return e.l + '|' + e.t; }
  function p3tToolsHTML(standalone) {
    if (standalone) return P3T_CSS + '<div class="p3t-shell"><div id="p3t-body"></div></div>';
    return P3T_CSS + '<div class="p3t-shell"><div class="p3t-tabs">' +
      '<button class="p3t-tab on" data-p3t="gloss">📖 قاموس المصطلحات</button>' +
      '<button class="p3t-tab" data-p3t="cards">🃏 بطاقات المراجعة</button>' +
      '<button class="p3t-tab" data-p3t="lab">🧪 المحاكاة</button>' +
      '</div><div id="p3t-body"></div></div>';
  }
  function p3tRender(host) {
    var b = host.querySelector('#p3t-body'); if (!b) return;
    host.querySelectorAll('[data-p3t]').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-p3t') === p3tState.tab); });
    if (p3tState.tab === 'gloss') return p3tGloss(b);
    if (p3tState.tab === 'cards') return p3tCards(b);
    return p3tLab(b);
  }
  function p3tGloss(b) {
    var all = p3tAll(), q = p3tState.q.trim().toLowerCase();
    var rows = all.filter(function (e) {
      if (p3tState.lesson !== 'all' && e.l !== p3tState.lesson) return false;
      if (!q) return true;
      return (e.t + ' ' + e.en + ' ' + e.d).toLowerCase().indexOf(q) !== -1;
    });
    var opts = '<option value="all">كل الدروس</option>' + (function () { var out = '', u = null; (D().lessons || []).forEach(function (l) { if (l.unit !== u) { if (u !== null) out += '</optgroup>'; u = l.unit; out += '<optgroup label="' + ('الوحدة ' + (['الأولى', 'الثانية', 'الثالثة', 'الرابعة'][u - 1] || n2a(u))) + '">'; } out += '<option value="' + l.id + '"' + (p3tState.lesson === l.id ? ' selected' : '') + ' data-title="الدرس ' + n2a(l.no) + ': ' + esc(l.title) + '">الدرس ' + n2a(l.no) + '</option>'; }); if (u !== null) out += '</optgroup>'; return out; })();
    var h = '<div class="p3t-top"><div class="p3t-side" style="flex:1 1 260px">' +
      '<input class="p3t-in" id="p3t-q" type="search" placeholder="دوّر على مصطلح…" value="' + esc(p3tState.q) + '">' +
      '<select class="p3t-sel" id="p3t-ls">' + opts + '</select></div>' +
      '<span class="p3t-pill t">' + n2a(rows.length) + ' مصطلح</span></div>';
    h += '<div class="p3t-grid">' + rows.map(function (e) {
      return '<div class="p3t-card"><div class="p3t-term">' + esc(e.t) + '<span class="p3t-en">' + esc(e.en) + '</span></div><div class="p3t-def">' + esc(e.d) + '</div><div class="p3t-src">' + esc(p3tLessonName(e.l)) + '</div></div>';
    }).join('') + '</div>';
    if (!rows.length) h += '<p class="p3t-src">مفيش مصطلح بالاسم ده. جرّب كلمة تانية.</p>';
    b.innerHTML = h;
    var qi = b.querySelector('#p3t-q'), ls = b.querySelector('#p3t-ls');
    if (qi) qi.oninput = function () { p3tState.q = qi.value; p3tGloss(b); var n = b.querySelector('#p3t-q'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } };
    if (ls) ls.onchange = function () { p3tState.lesson = ls.value; p3tGloss(b); };
  }
  function p3tCards(b) {
    var all = p3tAll().filter(function (e) { return p3tState.lesson === 'all' || e.l === p3tState.lesson; });
    if (!all.length) { b.innerHTML = '<p class="p3t-src">مفيش بطاقات في الدرس ده.</p>'; return; }
    if (p3tState.card >= all.length) p3tState.card = 0;
    var e = all[p3tState.card], M = p3tMastery(), done = 0;
    all.forEach(function (x) { if (M[p3tCardKey(x)]) done++; });
    var mastered = !!M[p3tCardKey(e)];
    var opts = '<option value="all" data-title="كل البطاقات (' + n2a(p3tAll().length) + ')">كل البطاقات (' + n2a(p3tAll().length) + ')</option>' + (D().lessons || []).map(function (l) { return '<option value="' + l.id + '"' + (p3tState.lesson === l.id ? ' selected' : '') + ' data-title="الدرس ' + n2a(l.no) + ': ' + esc(l.title) + '">الدرس ' + n2a(l.no) + '</option>'; }).join('');
    b.innerHTML = '<div class="p3t-top">' +
      '<div class="p3t-side"><span class="p3t-lab">الدرس:</span><select class="p3t-sel" id="p3t-cls">' + opts + '</select></div>' +
      '<div class="p3t-side"><span class="p3t-pill t">متقنة: <span class="cnt">' + n2a(done) + ' / ' + n2a(all.length) + '</span></span>' +
      '<span class="p3t-count"><span class="cnt">' + n2a(p3tState.card + 1) + ' / ' + n2a(all.length) + '</span></span>' +
      '<span class="p3t-pill b">' + esc(p3tLessonName(e.l)) + '</span></div></div>' +
      '<div class="p3t-flip' + (p3tState.flipped ? ' on' : '') + '" id="p3t-flip"><div class="p3t-flip-in">' +
      '<div class="p3t-face"><span class="p3t-lbl">المفهوم الأساسي</span><b>' + esc(e.t) + '</b><span class="p3t-en">' + esc(e.en) + '</span>' +
      '<span class="p3t-hint">اضغط لقلب البطاقة وعرض الإجابة ↻</span></div>' +
      '<div class="p3t-face b"><span class="p3t-lbl">التعريف من المذكرة</span><p>' + esc(e.d) + '</p>' +
      '<span class="p3t-hint">اضغط للعودة إلى المصطلح ↺</span></div>' +
      '</div></div>' +
      '<div class="p3t-ctrl"><button class="p3t-btn" id="p3t-prev">→ السابقة</button>' +
      '<button class="p3t-btn" id="p3t-next">التالية ←</button></div>' +
      '<div class="p3t-ctrl" style="margin-top:10px"><div class="p3t-mid">' +
      '<button class="p3t-btn warn" id="p3t-rev">تحتاج مراجعة</button>' +
      '<button class="p3t-btn pri" id="p3t-ok">' + (mastered ? '✓ متقنة بالفعل' : '✓ أتقنتها') + '</button>' +
      '<button class="p3t-btn sm" id="p3t-shuf">🔀 خلط</button></div>' +
      '<span class="p3t-src" style="margin:0">اضغط البطاقة للقلب، وعلّم البطاقة اللي أتقنتها.</span></div>';
    var fl = b.querySelector('#p3t-flip');
    if (fl) fl.onclick = function () { p3tState.flipped = !p3tState.flipped; fl.classList.toggle('on', p3tState.flipped); };
    var pr = b.querySelector('#p3t-prev'), nx = b.querySelector('#p3t-next'), sh = b.querySelector('#p3t-shuf'), cl = b.querySelector('#p3t-cls');
    var ok = b.querySelector('#p3t-ok'), rv = b.querySelector('#p3t-rev');
    if (pr) pr.onclick = function () { p3tState.card = (p3tState.card - 1 + all.length) % all.length; p3tState.flipped = false; p3tCards(b); };
    if (nx) nx.onclick = function () { p3tState.card = (p3tState.card + 1) % all.length; p3tState.flipped = false; p3tCards(b); };
    if (sh) sh.onclick = function () { p3tState.card = Math.floor(Math.random() * all.length); p3tState.flipped = false; p3tCards(b); };
    if (cl) cl.onchange = function () { p3tState.lesson = cl.value; p3tState.card = 0; p3tState.flipped = false; p3tCards(b); };
    if (ok) ok.onclick = function (ev) { ev.stopPropagation(); p3tSetMaster(p3tCardKey(e), true); p3tCards(b); };
    if (rv) rv.onclick = function (ev) { ev.stopPropagation(); p3tSetMaster(p3tCardKey(e), false); p3tCards(b); };
  }
  function p3tLab(b) {
    b.innerHTML = '<div class="p3t-tabs sub">' +
      '<button class="p3t-tab' + (p3tState.lab === 'steps' ? ' on' : '') + '" data-lab="steps">1. خطوات التفكير الحاسوبي</button>' +
      '<button class="p3t-tab' + (p3tState.lab === 'shapes' ? ' on' : '') + '" data-lab="shapes">2. المخطط الانسيابي</button>' +
      '<button class="p3t-tab' + (p3tState.lab === 'code' ? ' on' : '') + '" data-lab="code">3. السلاسل والقوائم</button></div><div id="p3t-lab-body"></div>';
    var body = b.querySelector('#p3t-lab-body');
    b.querySelectorAll('[data-lab]').forEach(function (x) { x.onclick = function () { p3tState.lab = x.getAttribute('data-lab'); p3tState.steps = []; p3tState.shape = null; p3tLab(b); }; });
    if (p3tState.lab === 'shapes') return p3tLabShapes(body);
    if (p3tState.lab === 'code') return p3tLabCode(body);
    return p3tLabSteps(body);
  }
  function p3tLabSteps(body) {
    var order = ['تحليل المشكلة', 'التعرف على الأنماط', 'التجريد', 'تصميم الخوارزمية'];
    var pool = order.slice().sort(function () { return Math.random() - 0.5; });
    function draw() {
      var h = '<div class="p3t-card"><div class="p3t-term">خطوات التفكير الحاسوبي</div><div class="p3t-def">دوس على الخطوات بالترتيب الصح من الأول للرابع.</div>' +
        '<div class="p3t-opts">' + pool.map(function (s) {
          var picked = p3tState.steps.indexOf(s);
          var cls = picked === -1 ? '' : (picked === order.indexOf(s) ? ' ok' : ' bad');
          return '<button class="p3t-opt' + cls + '" data-step="' + esc(s) + '">' + (picked === -1 ? '' : '[' + n2a(picked + 1) + '] ') + esc(s) + '</button>';
        }).join('') + '</div><div class="p3t-msg" id="p3t-smsg"></div>' +
        '<div class="p3t-ctrl"><span class="p3t-src" style="margin:0">الترتيب الصح هو اللي بيوصلك للحل.</span><button class="p3t-btn sm" id="p3t-sreset">من الأول</button></div></div>';
      body.innerHTML = h;
      var msg = body.querySelector('#p3t-smsg');
      if (p3tState.steps.length === 4) {
        var right = p3tState.steps.every(function (s, i) { return s === order[i]; });
        msg.style.color = right ? '#047857' : '#b91c1c';
        msg.textContent = right ? 'تمام، ده الترتيب الصح.' : 'الترتيب مش مظبوط، جرّب تاني.';
      }
      body.querySelectorAll('[data-step]').forEach(function (btn) {
        btn.onclick = function () {
          var s = btn.getAttribute('data-step');
          if (p3tState.steps.indexOf(s) !== -1 || p3tState.steps.length >= 4) return;
          p3tState.steps.push(s); draw();
        };
      });
      var rs = body.querySelector('#p3t-sreset');
      if (rs) rs.onclick = function () { p3tState.steps = []; draw(); };
    }
    draw();
  }
  /* ===== خريطة التدفق =====
     مثال حقيقي من الدرس الأول (زوجي/فردي) مرسوم بالشكل الصح لكل خطوة وموصول بالأسهم،
     وتحته مفتاح الأشكال. الرسم SVG عشان الأسهم والخطوط تفضل مظبوطة على أي عرض شاشة. */
  function p3fGlyph(kind) {
    var s = '<svg viewBox="0 0 120 60" class="p3f-g" aria-hidden="true">';
    if (kind === 'oval') s += '<ellipse class="p3f-sh" cx="60" cy="30" rx="46" ry="19"/>';
    else if (kind === 'rect') s += '<rect class="p3f-sh" x="18" y="11" width="84" height="38" rx="4"/>';
    else if (kind === 'para') s += '<polygon class="p3f-sh" points="34,11 112,11 86,49 8,49"/>';
    else s += '<polygon class="p3f-sh" points="60,9 112,30 60,51 8,30"/>';
    return s + '</svg>';
  }
  function p3fChart() {
    return '<svg class="p3f-chart" viewBox="0 0 360 500" role="img" aria-label="مخطط انسيابي لبرنامج يقرأ رقم ويطبع هل هو زوجي أم فردي">' +
      '<defs><marker id="p3f-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M0 0 L10 5 L0 10 Z" class="p3f-ah"/></marker></defs>' +
      /* البداية */
      '<ellipse class="p3f-sh" cx="180" cy="34" rx="58" ry="21"/><text class="p3f-t" x="180" y="39">البداية</text>' +
      '<path class="p3f-l" d="M180 56 V75" marker-end="url(#p3f-ah)"/>' +
      /* إدخال */
      '<polygon class="p3f-sh" points="80,80 256,80 280,130 104,130"/><text class="p3f-t" x="180" y="109">أدخل الرقم</text>' +
      '<path class="p3f-l" d="M180 131 V151" marker-end="url(#p3f-ah)"/>' +
      /* عملية */
      '<rect class="p3f-sh" x="70" y="156" width="220" height="50" rx="5"/><text class="p3f-t" x="180" y="185">احسب باقي القسمة على 2</text>' +
      '<path class="p3f-l" d="M180 207 V225" marker-end="url(#p3f-ah)"/>' +
      /* قرار */
      '<polygon class="p3f-sh" points="180,230 280,280 180,330 80,280"/><text class="p3f-t" x="180" y="285">هل الباقي = 0؟</text>' +
      '<path class="p3f-l" d="M280 280 V350" marker-end="url(#p3f-ah)"/><text class="p3f-b p3f-yes" x="296" y="266">نعم</text>' +
      '<path class="p3f-l" d="M80 280 H56 V350" marker-end="url(#p3f-ah)"/><text class="p3f-b p3f-no" x="44" y="266">لا</text>' +
      /* إخراج */
      '<polygon class="p3f-sh" points="228,356 332,356 348,402 244,402"/><text class="p3f-t p3f-t2" x="288" y="383">اطبع: زوجي</text>' +
      '<polygon class="p3f-sh" points="4,356 108,356 124,402 20,402"/><text class="p3f-t p3f-t2" x="64" y="383">اطبع: فردي</text>' +
      '<path class="p3f-l" d="M296 403 V420 H180"/><path class="p3f-l" d="M72 403 V420 H180"/>' +
      '<path class="p3f-l" d="M180 420 V444" marker-end="url(#p3f-ah)"/>' +
      /* النهاية */
      '<ellipse class="p3f-sh" cx="180" cy="468" rx="58" ry="21"/><text class="p3f-t" x="180" y="473">النهاية</text>' +
      '</svg>';
  }
  var P3F_KEYS = [['oval', 'الشكل البيضاوي', 'البداية والنهاية'], ['rect', 'المستطيل', 'العمليات أو الخطوات الثابتة'], ['para', 'متوازي الأضلاع', 'الإدخال والإخراج'], ['diam', 'المعين', 'اتخاذ القرار (الشرط)']];
  function p3tLabShapes(body) {
    var cur = P3T_SHAPE[Math.floor(Math.random() * P3T_SHAPE.length)];
    function draw() {
      var kind = { 'البداية والنهاية': 'oval', 'العمليات الحسابية أو الخطوات الثابتة': 'rect', 'الإدخال والإخراج': 'para', 'اتخاذ القرار (الشرط)': 'diam' }[cur[0]] || 'rect';
      body.innerHTML =
        '<div class="p3t-card"><div class="p3t-term">خريطة التدفق</div>' +
        '<div class="p3t-def">مثال من الدرس الأول: برنامج يقرأ رقم ويقول إذا كان زوجي أم فردي. الأسهم بتوضح ترتيب الخطوات من البداية للنهاية.</div>' +
        '<div class="p3f-wrap"><div class="p3t-flow">' + p3fChart() + '</div>' +
        
        '<div class="p3t-src">الرسمة كلها من خطوات الدرس الأول في كتاب الوزارة: إدخال الرقم، باقي القسمة على 2، ثم القرار.</div></div></div>' +
        '<div class="p3t-card" style="margin-top:14px"><div class="p3t-term">اختبر نفسك</div><div class="p3t-def">الشكل ده بيعمل إيه؟</div>' +
        '<div class="p3t-glyph">' + p3fGlyph(kind) + '</div>' +
        '<div class="p3t-term" style="justify-content:center">' + esc(cur[1]) + '</div>' +
        '<div class="p3t-opts">' + P3T_SHAPE.map(function (s) {
          var cls = p3tState.shape === null ? '' : (s[0] === cur[0] ? ' ok' : (p3tState.shape === s[0] ? ' bad' : ''));
          return '<button class="p3t-opt' + cls + '" data-sh="' + esc(s[0]) + '">' + esc(s[0]) + '</button>';
        }).join('') + '</div>' +
        '<details class="p3f-rev" style="margin-top:10px"><summary style="cursor:pointer;font-weight:800;font-size:13px">اعرض مفتاح الأشكال بعد ما تجاوب</summary>' +
        '<div class="p3f-keys">' + P3F_KEYS.map(function (k) {
          return '<div class="p3f-key">' + p3fGlyph(k[0]) + '<span><b>' + esc(k[1]) + '</b><small>' + esc(k[2]) + '</small></span></div>';
        }).join('') + '</div></details>' +
        '<div class="p3t-msg" id="p3t-shmsg"></div><div class="p3t-ctrl"><span class="p3t-src" style="margin:0">جرّب شكل تاني بعد ما تعرف الإجابة.</span><button class="p3t-btn sm" id="p3t-shnext">شكل تاني</button></div></div>';
      var msg = body.querySelector('#p3t-shmsg');
      if (p3tState.shape !== null) {
        var ok = p3tState.shape === cur[0];
        msg.style.color = ok ? '#047857' : '#b91c1c';
        msg.textContent = ok ? 'صح.' : ('مش صح، الصح: ' + cur[0]);
      }
      body.querySelectorAll('[data-sh]').forEach(function (btn) { btn.onclick = function () { if (p3tState.shape !== null) return; p3tState.shape = btn.getAttribute('data-sh'); draw(); }; });
      var nx = body.querySelector('#p3t-shnext');
      if (nx) nx.onclick = function () { cur = P3T_SHAPE[Math.floor(Math.random() * P3T_SHAPE.length)]; p3tState.shape = null; draw(); };
    }
    draw();
  }
  function p3tLabCode(body) {
    var row = P3T_CODE[p3tState.codeIdx] || P3T_CODE[0];
    body.innerHTML = '<div class="p3t-card"><div class="p3t-term">السلاسل والقوائم</div><div class="p3t-def">جرّب العمليات اللي في الدرس وشوف الناتج.</div>' +
      '<div class="p3t-code">text = "hello"\nnames = ["Ahmed", "Ali"]</div>' +
      '<div class="p3t-chips">' + P3T_CODE.map(function (c, i) {
        return '<button class="p3t-chip' + (i === p3tState.codeIdx ? ' on' : '') + '" data-cidx="' + i + '">' + esc(c[2]) + '</button>';
      }).join('') + '</div>' +
      '<div class="p3t-code">' + esc(row[0]) + '</div>' +
      '<div class="p3t-out">الناتج: <span class="p3t-en">' + esc(row[1]) + '</span></div></div>';
    body.querySelectorAll('[data-cidx]').forEach(function (x) { x.onclick = function () { p3tState.codeIdx = +x.getAttribute('data-cidx'); p3tLabCode(body); }; });
  }
  function p3tWire(r, standalone) {
    var host = r.querySelector('#p3t-tools'); if (!host) return;
    host.innerHTML = p3tToolsHTML(standalone);
    host.querySelectorAll('[data-p3t]').forEach(function (x) { x.onclick = function () { p3tState.tab = x.getAttribute('data-p3t'); p3tRender(host); }; });
    p3tRender(host);
  }

  /* خريطة المنهج بنفس تصميم خريطة تانية بكالوريا: كارت لكل وحدة، جواه صفوف الدروس */
  function lessonMap(L) {
    var h = '';
    h += '<div class="p3-sec">خريطة المنهج<span class="p3-sec-hint">اختر أي درس لبدء المذاكرة</span></div>';
    h += '<style>.p3-map a{text-decoration:none;color:inherit}</style>';
    h += '<div class="p3-map grid grid-cols-1 md:grid-cols-2 gap-5">';
    UNITS.forEach(function (u) {
      var ls = L.filter(function (x) { return x.unit === u[0]; }), dn = ls.filter(isDone).length, qs = 0, qo = 0, qe = 0;
      ls.forEach(function (x) { qs += x.tf.length + x.mcq.length + (x.essay || []).length; qo += x.tf.length + x.mcq.length; qe += (x.essay || []).length; });
      h += '<div class="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4 flex flex-col justify-between">';
      h += '<div class="space-y-3"><div class="flex items-center justify-between gap-2">';
      h += '<span class="text-3xl">' + u[2] + '</span>';
      h += '<span class="px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-200 text-xs font-extrabold">مكتمل: <span class="cnt">' + dn + ' / ' + ls.length + '</span></span>';
      h += '</div>';
      h += '<h4 class="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">' + esc(u[1]) + '</h4>';
      h += '<p class="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">' + ls.length + ' دروس • ' + qs + ' سؤال (' + qo + ' موضوعي + ' + qe + ' مقالي)</p>';
      h += '</div>';
      h += '<div class="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-700">';
      ls.forEach(function (l, i) {
        var done = isDone(l), no = u[0] + '-' + (i + 1);
        h += '<a href="#prep3/' + l.id + '" class="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-700/50 hover:bg-blue-50 dark:hover:bg-blue-900/30 border border-slate-200 dark:border-slate-600 flex items-center justify-between gap-2 text-right transition">';
        h += '<span class="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100"><span class="text-blue-700 dark:text-blue-300 font-extrabold">' + no + ':</span> ' + esc(l.title) + '</span>';
        h += '<span class="text-xs font-extrabold ' + (done ? 'text-teal-600 dark:text-teal-400' : 'text-slate-400') + '">' + (done ? '✓ مكتمل' : 'ابدأ ←') + '</span>';
        h += '</a>';
      });
      h += '</div></div>';
    });
    return h + '</div>';
  }

  /* خريطة المنهج موجودة في «المنهج» وفي الصفحة الرئيسية، فتاب «الشرح» بيفتح آخر درس اتفتح.
     لو القسم مقفول بكود ولسه محدش دخل، بنفضل نعرض الخريطة زي الأول عشان الطالب يشوف الدروس. */
  function lessonIndex() {
    /* تاب «الشرح» بيفتح خريطة الدروس (قايمة المنهج) — قرار وليد: ميفتحش آخر درس اتفتح */
    curKey = '';
    var r0 = mount();
    r0.innerHTML = top('lessons') + '<main class="p3-wrap">' + lessonMap(D().lessons) + foot() + '</main>' + waFab();
    r0.scrollTop = 0; wire(); return;
  }
  function reviewPage(tab) {
    curKey = '';
    var r = mount(), titles = {gloss:'قاموس المصطلحات', lab:'المختبر التفاعلي والمحاكاة العملية', cards:'بطاقات المراجعة'};
    p3tState.tab = tab;
    r.innerHTML = top(tab) + '<main class="p3-wrap p3-review"><div class="p3-sec">' + titles[tab] + '</div><div id="p3t-tools" class="p3-box p3-review-box"></div>' + foot() + '</main>' + waFab();
    r.scrollTop = 0; wire(); p3tWire(r, true);
  }
  /* ===== تقدمي: أرقام من شغل الطالب نفسه، مش إجمالي أسئلة المنهج ===== */
  function p3Answered(l) {
    var a = store('a_' + l.id) || {};
    var n = Object.keys(a.tf || {}).length + Object.keys(a.mcq || {}).length;
    var d = (store('done_' + l.id) || {}).n || 0;
    return Math.min(Math.max(n, d), l.tf.length + l.mcq.length);
  }
  /* سجل الطالب من السيرفر: بيوصل بكوده عشان يفضل معاه على أي جهاز.
     لو الأكشن مش موجود (زي ما هو الحال قبل نشر النسخة الجديدة من السكربت) بنكمل ببيانات الجهاز زي الأول. */
  var P3SRV = null, P3SRV_P = null, P3EXLAST = null;
  function srvProg(force) {
    if (force) P3SRV_P = null;
    if (P3SRV_P) return P3SRV_P;
    P3SRV_P = srv('progress', {}).then(function (d) {
      if (d && d.ok && d.record && d.record.lessons) P3SRV = d.record;
      /* نتيجة الامتحان الشامل بتيجي من سجل الامتحان نفسه (examrec)، ومش دايمًا موجودة
         جوه سجل التقدم — عشان كده بنقراها من هنا كمان، وكارت التقدم يبقى زي صفحة الامتحان */
      if (P3SRV && P3SRV.exam) return true;
      return srv('examrec', {}).then(function (e) {
        if (e && e.ok && e.res && e.res.length) P3EXLAST = e.res[e.res.length - 1];
        return !!(P3SRV || P3EXLAST);
      }, function () { return !!P3SRV; });
    });
    return P3SRV_P;
  }
  function p3SrvLesson(id) {
    var r = P3SRV && P3SRV.lessons ? P3SRV.lessons[id] : null;
    return (r && typeof r.right === 'number' && typeof r.total === 'number') ? r : null;
  }
  function p3SrvExam() {
    var e = P3SRV && P3SRV.exam ? P3SRV.exam : null;
    if (e && typeof e.right === 'number' && typeof e.total === 'number') return e;
    if (P3EXLAST && typeof P3EXLAST.r === 'number' && typeof P3EXLAST.t === 'number') return { right: P3EXLAST.r, total: P3EXLAST.t };
    return null;
  }
  /* بنقول للطالب إن أرقامه محفوظة بس لما يبقى في السيرفر حاجة فعلًا،
     مش بمجرد إن الكود سليم: السجل الفاضي معناه إن اللي على الشاشة لسه بيانات الجهاز */
  function p3SrvHas() {
    if (!P3SRV) return false;
    if (p3SrvExam()) return true;
    var L = P3SRV.lessons || {};
    for (var k in L) { if (Object.prototype.hasOwnProperty.call(L, k)) return true; }
    return false;
  }
  function p3Prog() {
    var L = D().lessons || [];
    var o = { lessons: L.length, done: 0, answered: 0, graded: 0, right: 0, bank: 0, per: [] };
    L.forEach(function (l) {
      var tot = l.tf.length + l.mcq.length, ans = p3Answered(l);
      var fin = store('fin_' + l.id) || null;
      var sv = p3SrvLesson(l.id);
      var row = { id: l.id, no: l.no, title: l.title, ans: ans, tot: tot, right: null, gtot: null };
      if (sv) {
        row.right = sv.right; row.gtot = sv.total;
        row.ans = Math.max(ans, Number(sv.ans) || 0);
      } else if (fin && typeof fin.right === 'number' && typeof fin.total === 'number') {
        row.right = fin.right; row.gtot = fin.total;
      }
      if (row.right !== null) { o.right += row.right; o.graded += row.gtot; }
      o.answered += row.ans; o.bank += tot;
      if (isDone(l) || sv) o.done++;
      o.per.push(row);
    });
    return o;
  }
  /* نتيجة الاختبار الشامل من الجهاز: بنحسبها من نفس الحاجة اللي صفحة الامتحان بتقراها
     (المراجع المحفوظة + الإجابات + مفاتيح التصحيح)، عشان الخانة تقول نفس اللي بيظهر في صفحة الامتحان */
  function p3ExLocal() {
    var s = null; try { s = store('ex'); } catch (e) { s = null; }
    if (!s || !s.done || !s.refs || !s.refs.length) return null;
    var Ls = D().lessons || [], keys = s.res, a = s.ans || {}, right = 0, total = 0;
    for (var i = 0; i < s.refs.length; i++) {
      var rf = s.refs[i], Lq = null;
      for (var j = 0; j < Ls.length; j++) { if (Ls[j].id === rf.l) { Lq = Ls[j]; break; } }
      if (!Lq) return null;
      var q = (Lq[rf.t] || [])[rf.qi];
      if (!q) return null;
      var c;
      if (keys && keys[i] && keys[i].correct !== undefined) c = Number(keys[i].correct);
      else if (q.a !== undefined && q.a !== null) c = (rf.t === 'tf') ? (q.a ? 1 : 0) : Number(q.a);
      if (c === undefined || isNaN(c)) return null;
      total++;
      if (a[i] !== undefined && Number(a[i]) === c) right++;
    }
    return total ? { right: right, total: total } : null;
  }
  function progSection() {
    var P = p3Prog();
    var pctDone = P.lessons ? Math.round(P.done / P.lessons * 100) : 0;
    var pctRight = P.graded ? Math.round(P.right / P.graded * 100) : 0;
    var exSv = p3SrvExam();
    var exLoc = exSv ? null : p3ExLocal();
    var exTxt = exSv ? (n2a(exSv.right) + ' من ' + n2a(exSv.total))
      : (exLoc ? (n2a(exLoc.right) + ' من ' + n2a(exLoc.total)) : 'لم يُجرَ بعد');
    var hint = !P.lessons ? '' : (P.done >= P.lessons ? 'كمّلت المنهج كله' : (P.done ? 'كمّل اللي بعده في خريطة المنهج' : 'ابدأ بأول درس من خريطة المنهج'));
    var hintLine = p3SrvHas() ? 'الأرقام دي محفوظة بكودك وبتظهر على أي جهاز تدخل منه' : 'الأرقام دي من شغلك إنت على الجهاز ده';
    var h = '<div class="p3-sec">تقدمي<span class="p3-sec-hint">' + hintLine + '</span></div>';
    h += '<section class="p3-prog">';
    h += '<div class="p3-prog-head"><div><b>خلصت ' + n2a(P.done) + ' من ' + n2a(P.lessons) + ' دروس</b><small>' + hint + '</small></div><span class="p3-prog-pct">' + n2a(pctDone) + '٪</span></div>';
    h += '<div class="p3-bar"><span style="width:' + pctDone + '%"></span></div>';
    h += '<div class="p3-prog-grid">';
    h += '<div class="p3-ptile"><b>أسئلة جاوبتها (موضوعي)</b><strong>' + n2a(P.answered) + '</strong><small>من ' + n2a(P.bank) + ' سؤال في المنهج</small></div>';
    h += '<div class="p3-ptile"><b>إجابات صح</b><strong>' + (P.graded ? n2a(P.right) + ' من ' + n2a(P.graded) : '—') + '</strong><small>' + (P.graded ? n2a(pctRight) + '٪ من اللي سلّمته' : 'بيتحسب بعد ما تسلّم الدرس') + '</small></div>';
    h += '<div class="p3-ptile"><b>نتيجة الاختبار الشامل</b><strong>' + exTxt + '</strong><small>20 سؤال من كل المنهج</small></div>';
    h += '</div>';
    return h + '</section>';
  }
  function home() {
    curKey = '';
    var r = mount(), L = D().lessons, h = top('home') + '<main class="p3-wrap">';
    h += termBar(1);
    h += '<section class="p3-hero"><div class="p3-hero-body"><div class="p3-hero-top"><span class="p3-pill lt">مجانًا وبدون تسجيل</span></div><h1>تالتة إعدادي — تكنولوجيا المعلومات والاتصالات</h1><p>مذكرة كاملة من إعداد م/ وليد محمود، وأسئلة صح وغلط واختيار من متعدد من كتاب الوزارة بتتصحح فورًا، وأسئلة مقالية بإجابات نموذجية.</p>';
    h += '<div class="p3-btns"><button class="p3-btn pri" onclick="p3OpenPdf()">📄 المذكرة PDF</button><a class="p3-btn grn" href="#prep3/exam">امتحان شامل</a><button class="p3-btn ghost" data-mist="">📕 أخطائي</button><button class="p3-btn ghost" data-share="">شارك الصفحة</button><a class="p3-btn ghost" href="' + SITE + '#login">الرجوع لصفحة تسجيل الدخول</a></div></div></section>';
    h += '<div id="p3-prog-slot">' + progSection() + '</div>';
    h += lessonMap(L);
    h += '<div class="p3-cta"><div><h3>عايز تعرف الجديد وتتابع الدروس والأسئلة؟</h3><p>سجل اسمك ورقمك وهنبعتلك الجديد.</p></div><button class="p3-btn grn" data-reg="">سجل بياناتك</button></div>';
    h += '<p class="p3-note">للتواصل: م/ وليد محمود، واتساب <span dir="ltr">' + PHONE + '</span></p>' + foot() + '</main>' + waFab();
    r.innerHTML = h; r.scrollTop = 0; wire(); wireTerms(r); p3tWire(r);
    /* سجل الطالب من السيرفر: لو رجع بنعيد رسم كارت التقدم بس، ولو مش متاح الكارت بيفضل زي ما هو */
    srvProg(true).then(function (ok) {
      if (!ok) return;
      var slot = document.getElementById('p3-prog-slot');
      if (slot && r.contains(slot)) slot.innerHTML = progSection();
    });
    /* حالة الترم التاني بتوصل من السكربت بعد الرسم، فبنظبط عنوان التاب لما تكون مفتوحة */
    term2Load().then(function (open) { var b = r.querySelector('[data-term="2"]'); if (b && open) b.textContent = 'الترم الثاني'; });
  }


  /* امتحان شامل: أسئلة عشوائية من كل الدروس، مؤقت، تصحيح فوري، وإعادة بأسئلة مختلفة */
  function exam() {
    var r = mount(), L = D().lessons, N = 20, SECS = 15 * 60;
    var qs = [], ans = {}, left = SECS, done = false, exRes = null, exRight = null, exTotal = null, exTimedOut = false, sending = false, st = 0, exNet = false, timeUp = false;
    var EX_SRV = null;
    /* أسئلة الامتحان ثابتة للطالب: بنحفظ نفس الـ20 سؤال بترتيبهم مع الإجابات والوقت */
    function saveEx() {
      try {
        var refs = qs.map(function (it) { return { l: it.l.id, t: it.t, qi: it.qi, ord: it.ord || null }; });
        var prev = null;
        try { prev = store('ex'); } catch (e1) { prev = null; }
        var same = false;
        if (prev && prev.refs && prev.refs.length === refs.length) {
          same = true;
          for (var i = 0; i < refs.length; i++) {
            var a = prev.refs[i] || {}, b = refs[i];
            if (a.l !== b.l || a.t !== b.t || a.qi !== b.qi) { same = false; break; }
          }
        }
        /* تابين مفتوحين على نفس الامتحان: بنضم إجابات التاب التاني بدل ما نكتب عليها */
        var out = {};
        if (same) {
          var pa = prev.ans || {};
          Object.keys(pa).forEach(function (k) { if (ans[k] === undefined) out[k] = pa[k]; });
          if (prev.done && !done) { done = true; exRes = prev.res || exRes; }
          if (typeof prev.left === 'number' && prev.left < left) left = prev.left;
        }
        Object.keys(ans).forEach(function (k) { out[k] = ans[k]; });
        ans = out;
        store('ex', { refs: refs, ans: out, left: left, done: done, res: exRes, right: exRight, total: exTotal, st: st });
      } catch (e) { }
    }
    function loadEx() {
      var sv = store('ex');
      if (!sv || !sv.refs || !sv.refs.length) return false;
      var out = [];
      for (var k = 0; k < sv.refs.length; k++) {
        var rf = sv.refs[k], L2 = null;
        for (var j = 0; j < L.length; j++) { if (L[j].id === rf.l) { L2 = L[j]; break; } }
        if (!L2) return false;
        var q0 = (L2[rf.t] || [])[rf.qi];
        if (!q0) return false;
        out.push({ l: L2, t: rf.t, q: q0, qi: rf.qi, ord: rf.ord || null });
      }
      qs = out; ans = sv.ans || {}; left = (typeof sv.left === 'number' ? sv.left : SECS);
      /* الوقت بيتحسب من بداية الامتحان مش من آخر مرة الصفحة كانت مفتوحة */
      st = Number(sv.st || 0);
      if (st > 0) left = Math.max(0, SECS - Math.floor((Date.now() - st) / 1000));
      done = !!sv.done; exRes = sv.res || null; exRight = (typeof sv.right === 'number' ? sv.right : null); exTotal = (typeof sv.total === 'number' ? sv.total : null); sending = false;
      /* امتحان محفوظ كمنتهي من غير مفاتيح: بنرجعه امتحان شغال بدل ما يفتح مصحح ومقفول */
      if (done && !exRes) { done = false; st = 0; left = SECS; }
      /* رجع بعد ما الوقت خلص: الامتحان بيتقفل وبيتسلم لوحده */
      if (!done && left <= 0) { if (!Object.keys(ans).length) { st = 0; left = SECS; timeUp = false; saveEx(); } else { timeUp = true; exTimedOut = true; } }
      return true;
    }
    function mmss(t) { var m = Math.floor(t / 60), s = t % 60; return n2a(m) + ':' + n2a(('0' + s).slice(-2)); }
    function pool() {
      var all = [];
      L.forEach(function (l) {
        (l.tf || []).forEach(function (q, qi) { all.push({ l: l, t: 'tf', q: q, qi: qi }); });
        (l.mcq || []).forEach(function (q, qi) { all.push({ l: l, t: 'mcq', q: q, qi: qi }); });
      });
      return all;
    }
    function localBuild() {
      var all = pool(), picked = [];
      while (picked.length < N && all.length) {
        var k = Math.floor(Math.random() * all.length), it = all.splice(k, 1)[0];
        if (it.t === 'mcq') {
          var ord = it.q.o.map(function (_, j) { return j; });
          for (var i = ord.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = ord[i]; ord[i] = ord[j]; ord[j] = t; }
          it.ord = ord;
        }
        picked.push(it);
      }
      qs = picked;
    }
    function shuffleIdx(n) {
      var ord = [];
      for (var i = 0; i < n; i++) ord.push(i);
      for (var k = n - 1; k > 0; k--) { var j = Math.floor(Math.random() * (k + 1)); var t = ord[k]; ord[k] = ord[j]; ord[j] = t; }
      return ord;
    }
    /* الأسئلة بتيجي من السيرفر للجهاز ده: الطالب مش بيختار اللي بيتصحح عليه.
       لو السيرفر مش متاح أو مش عارف الأمر، بنرجع للاختيار المحلي (التصحيح وقتها مش بينزّل مفاتيح). */
    function build() {
      qs = []; ans = {}; done = false; left = SECS; exRes = null; sending = false; st = Date.now(); exNet = false;
      if (!SERVER) { localBuild(); saveEx(); return; }
      srv('examstart', {}).then(function (d) {
        var refs = (d && d.items) || null, made = [];
        if (refs && refs.length) {
          for (var k = 0; k < refs.length; k++) {
            var rf = refs[k], L2 = null;
            for (var j = 0; j < L.length; j++) { if (L[j].id === rf.l) { L2 = L[j]; break; } }
            var q0 = L2 && (L2[rf.t] || [])[Number(rf.i)];
            if (!q0) { made = []; break; }
            made.push({ l: L2, t: rf.t, q: q0, qi: Number(rf.i), ord: (rf.t === 'mcq' ? shuffleIdx((q0.o || []).length) : null) });
          }
        }
        if (made.length) { qs = made; } else { localBuild(); }
        saveEx(); draw();
      }, function () { localBuild(); saveEx(); draw(); });
    }
    /* آخر نتيجة محفوظة على السيرفر للجهاز ده: بتتسجل حتى من غير كود، وبتفضل بعد ما الصفحة تتقفل وتتفتح */
    function pullLast() {
      if (!SERVER) return;
      srv('examrec', {}).then(function (d) {
        if (!d || !d.ok || !d.res || !d.res.length) return;
        EX_SRV = { last: d.res[d.res.length - 1], all: d.res };
        if (document.getElementById('p3ex-t')) draw();
      });
    }
    function stopTick() { if (examTimer) { clearInterval(examTimer); examTimer = null; } }
    function corr(it, i) {
      if (exRes && exRes[i] && exRes[i].correct !== undefined) return exRes[i].correct;
      return it.t === 'tf' ? (it.q.a ? 1 : 0) : it.q.a;
    }
    /* تسجيل أسئلة الامتحان الشامل الغلط في «أخطائي» */
    function mstExam() {
      try {
        if (typeof window.ictMistakeP3 !== 'function' || !exRes) return;
        var out = [];
        qs.forEach(function (it, i) {
          if (ans[i] === undefined) return;
          var r = exRes[i];
          var ok = (r && typeof r.right === 'boolean') ? r.right : (ans[i] === corr(it, i));
          if (ok) return;
          var c = corr(it, i);
          out.push({ lesson: it.l, q: it.q.q, a: (it.t === 'tf' ? (Number(c) === 1 ? 'صح' : 'غلط') : String((it.q.o || [])[Number(c)] || '')), n: it.q.n || '', src: 'exam' });
        });
        window.ictMistakeP3(out);
      } catch (e) { }
    }
    function grade() {
      if (done || sending) return;
      if (!SERVER) { done = true; stopTick(); saveEx(); draw(); return; }
      sending = true;
      var items = qs.map(function (it, i) { return { lesson: it.l.id, kind: it.t, i: it.qi, v: ans[i] }; });
      srv('exam', { items: items, name: p3name() }).then(function (d) {
        if (d && d.error === 'rate') { sending = false; stopTick(); draw(); rateNote(); return; }
        if (d && d.ok && d.results) { exRes = d.results; exRight = (typeof d.right === 'number' ? d.right : null); exTotal = (typeof d.total === 'number' ? d.total : null); sending = false; done = true; stopTick(); saveEx(); if (d.graded !== false) { try { mstExam(); } catch (eM2) { } pullLast(); } draw(); return; }
        /* مفيش نتائج من السيرفر: بنسيب الامتحان مفتوح بدل ما يتقفل من غير تصحيح */
        sending = false; exNet = true; timeUp = false; if (left <= 0) left = 60; draw();
      }, function () {
        /* الاتصال قطع: مش بنقفل الامتحان ومش بنسجل صفر، الطالب يضغط تسليم تاني */
        sending = false; exNet = true; timeUp = false; if (left <= 0) left = 60; draw();
        var b2 = document.getElementById('p3ex-sub'); if (b2) { b2.disabled = false; b2.textContent = 'جرّب تسليم تاني'; }
        alert('الاتصال قطع ومقدرناش نسلّم. إجاباتك محفوظة، دوس تسليم تاني.');
      });
    }
    function startTick() {
      stopTick();
      examTimer = setInterval(function () {
        if (done) return stopTick();
        left--; if (left % 5 === 0) saveEx(); var el = document.getElementById('p3ex-t');
        if (el) el.textContent = '⏱ ' + mmss(left);
        if (left <= 0) { left = 0; timeUp = true; exTimedOut = true; stopTick(); grade(); setTimeout(function () { if (!done && !sending) { timeUp = false; left = 60; saveEx(); draw(); var nn = document.getElementById('p3ex-note'); if (nn) { nn.textContent = 'مقدرناش نسلّم الامتحان دلوقتي. إجاباتك محفوظة، دوس «سلّم الامتحان» تاني.'; nn.style.display = 'block'; } } }, 8000); }
      }, 1000);
    }
    function draw() {
      var okN = 0;
      if (done && exRight !== null) okN = exRight; else qs.forEach(function (it, i) { var c = corr(it, i); if (ans[i] !== undefined && c !== undefined && ans[i] === c) okN++; });
      var h = top('exam') + '<main class="p3-wrap">';
      h += '<section class="p3-lh"><div><span class="p3-pill">امتحان شامل</span><h2>امتحان تالتة إعدادي الشامل</h2><small>' + n2a(qs.length) + ' سؤال من كل الدروس • ' + n2a(SECS / 60) + ' دقيقة</small></div>';
      h += '<div id="p3ex-t" style="font-weight:800;font-size:17px;color:#0d9488;white-space:nowrap">⏱ ' + mmss(left) + '</div></section>';
      /* اسم اختياري: بيتبعت مع التسليم عشان المعلم يشوف مين حل (مش شرط للتسليم) */
      if (!done) h += '<div class="p3-box" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><label for="p3ex-name" style="font-weight:800;font-size:13px">اسمك (اختياري)</label><input id="p3ex-name" maxlength="40" value="' + esc(p3name()) + '" placeholder="اكتب اسمك علشان المعلم يعرف مين حل" style="flex:1 1 12rem;padding:9px 11px;border-radius:10px;border:1px solid #cbd5e1;font-family:inherit;font-weight:700;font-size:13px;background:transparent;color:inherit"></div>';
      var exSvNow = p3SrvExam();
      var exLast = exSvNow ? { r: exSvNow.right, t: exSvNow.total } : (EX_SRV && EX_SRV.last ? { r: EX_SRV.last.r, t: EX_SRV.last.t } : null);
      if (exLast) {
        var exHist = (EX_SRV && EX_SRV.all && EX_SRV.all.length > 1) ? EX_SRV.all.slice(0, EX_SRV.all.length - 1).slice(-4) : null;
        h += '<div class="p3-box" style="border-color:#0d9488;text-align:center"><div style="font-weight:800">آخر نتيجة محفوظة على السيرفر: ' + n2a(exLast.r) + ' من ' + n2a(exLast.t) + '</div>' + (exHist ? '<div style="font-size:12px;color:#64748b;margin-top:4px">محاولات قبل كده: ' + exHist.map(function (x) { return n2a(x.r) + ' من ' + n2a(x.t); }).join(' • ') + '</div>' : '') + '<div style="font-size:12px;color:#64748b;margin-top:4px">دي نفس النتيجة اللي بتظهر في كارت التقدم.</div></div>';
      }
      if (done) {
        var denom = (done && exTotal) ? exTotal : qs.length; var pct = denom ? Math.round(okN * 100 / denom) : 0;
        h += '<div class="p3-box" style="text-align:center"><div style="font-weight:800;font-size:15px">نتيجتك</div>' + (exTimedOut ? '<div style="font-weight:800;color:#b91c1c;margin-bottom:6px">انتهى الوقت — تم تسليم إجاباتك تلقائيًا</div>' : '') + '<div style="font-weight:900;font-size:34px;color:' + (pct >= 50 ? '#047857' : '#b91c1c') + '">' + n2a(pct) + '%</div><div style="font-weight:700">' + n2a(okN) + ' صح من ' + n2a(denom) + '</div><div style="font-size:12px;color:#64748b;margin-top:6px">درجتك بتتحفظ على السيرفر، وهتلاقيها هنا تاني لما ترجع للصفحة.</div><div class="p3-btns" style="justify-content:center;margin-top:10px"><button class="p3-btn lite" data-mist="">📕 شوف أخطاءك في الامتحان ده</button></div></div>';
      }
      h += '<div class="p3-qs">';
      qs.forEach(function (it, i) {
        var a = ans[i], answered = a !== undefined;
        var correct = corr(it, i);
        var show = done && (correct !== undefined || (exRes && exRes[i] && typeof exRes[i].right === 'boolean'));
        var ok = (exRes && exRes[i] && typeof exRes[i].right === 'boolean') ? (answered && exRes[i].right === true) : (answered && a === correct);
        h += '<div class="p3-q' + (show ? (ok ? ' ok' : ' bad') : '') + '" id="p3xq-' + i + '"><div class="p3-qh"><span class="p3-qn">' + n2a(i + 1) + '</span><div class="p3-qt">' + esc(it.q.q) + '</div></div>';
        if (it.t === 'tf') {
          h += '<div class="p3-tfrow"><button class="p3-opt' + (show && correct === 1 ? ' right' : (show && a === 1 ? ' wrong' : '')) + (a === 1 && !show ? ' on' : '') + '" ' + (show ? 'disabled' : 'data-ex="' + i + '.1"') + '>✓ صح</button><button class="p3-opt' + (show && correct === 0 ? ' right' : (show && a === 0 ? ' wrong' : '')) + (a === 0 && !show ? ' on' : '') + '" ' + (show ? 'disabled' : 'data-ex="' + i + '.0"') + '>✗ غلط</button></div>';
        } else {
          it.ord.forEach(function (j) {
            var cls = '';
            if (show) cls = j === correct ? ' right' : (a === j ? ' wrong' : '');
            h += '<button class="p3-opt' + cls + (a === j && !show ? ' on' : '') + '" ' + (show ? 'disabled' : 'data-ex="' + i + '.' + j + '"') + '><i>' + LET[it.ord.indexOf(j)] + '</i><span>' + esc(it.q.o[j]) + '</span></button>';
          });
        }
        if (show && !ok) h += '<div class="p3-fb bad">' + (correct === undefined ? '✗ إجابة غير صحيحة' : '✗ الصحيحة: ' + (it.t === 'tf' ? (correct === 1 ? 'صح' : 'غلط') : LET[it.ord.indexOf(correct)] + ') ' + esc(it.q.o[correct]))) + (it.q.n ? '<div style="margin-top:6px;font-weight:600">' + esc(it.q.n) + '</div>' : '') + '</div>';
        if (show && ok) h += '<div class="p3-fb ok">✓ إجابة صحيحة</div>';
        h += '</div>';
      });
      h += '</div>';
      h += '<div id="p3ex-note" class="p3-fb bad" style="display:none;margin:10px 0"></div>';
      h += '<div class="p3-btns" style="margin:16px 0"><button class="p3-btn pri" id="p3ex-sub">' + (done ? 'إعادة الامتحان بأسئلة جديدة' : 'سلّم الامتحان') + '</button></div>';
      h += foot() + '</main>' + waFab();
      var keepY = r.scrollTop; r.innerHTML = h; r.scrollTop = keepY; wire();
      var sub = r.querySelector('#p3ex-sub');
      sub.onclick = function () {
        if (done) { store('ex', null); build(); draw(); return; }
        var missing = qs.length - Object.keys(ans).length;
        var note = r.querySelector('#p3ex-note');
        if (missing > 0 && sub.getAttribute('data-armed') !== '1') {
          sub.setAttribute('data-armed', '1');
          sub.textContent = 'تسليم على أي حال (' + n2a(missing) + ' سؤال فاضي)';
          if (note) {
            note.textContent = 'فاضل ' + n2a(missing) + ' سؤال من غير إجابة. جاوبهم كلهم، أو دوس «تسليم على أي حال» لو عايز تسلّم كده.';
            note.style.display = 'block';
            if (note.scrollIntoView) note.scrollIntoView({ block: 'center' });
          }
          return;
        }
        grade();
      };
      var nmIn = r.querySelector('#p3ex-name');
      if (nmIn) nmIn.oninput = function () { p3setName(nmIn.value); };
      if (!done) {
        r.querySelectorAll('[data-ex]').forEach(function (b) {
          b.onclick = function () {
            if (done || timeUp) return;
            var p = b.getAttribute('data-ex').split('.'), i = +p[0], j = +p[1];
            ans[i] = j;
            var card = r.querySelector('#p3xq-' + i);
            if (!card) { draw(); return; }
            card.querySelectorAll('.p3-opt').forEach(function (o) { o.classList.remove('on'); });
            var mine = card.querySelector('[data-ex="' + i + '.' + j + '"]');
            if (mine) mine.classList.add('on');
            saveEx();
          };
        });
        startTick();
      }
    }
    if (!loadEx()) build(); if (timeUp && !done) { grade(); }
    pullLast();
    draw();
  }

  function lesson(id, o) {
    var l = D().lessons.filter(function (x) { return x.id === id; })[0];
    if (!l) { setHash('#prep3'); return home(); }
    /* بنعرّف الدرس الحالي لباقي الملفات (أسئلة جوه الفيديو) */
    try { window.__p3Lesson = l; } catch (e) { }
    var r = mount(), st = store('a_' + id) || { tf: {}, mcq: {} }, tab = store('tab_' + id) || 'tf', main = store('main_' + id) || 'explain', fin = store('fin_' + id) || null, first = store('first_' + id) || null;
    if (!first && fin && fin.total !== undefined) { first = fin; store('first_' + id, first); }
    if (fin) applyFin();
    if (o && o.main && MAIN_OK[o.main]) main = o.main;
    if (o && o.tab && TAB_OK[o.tab]) tab = o.tab;
    l.essay = l.essay || []; st.tf = st.tf || {}; st.mcq = st.mcq || {}; st.essay = st.essay || {}; if (tab === 'essay' && !l.essay.length) tab = 'tf'; if (tab === 'tf' && !l.tf.length) tab = l.mcq.length ? 'mcq' : 'essay'; if (tab === 'mcq' && !l.mcq.length) tab = l.tf.length ? 'tf' : 'essay';
    function save() { st.tf = st.tf || {}; st.mcq = st.mcq || {}; store('a_' + id, st); var n = Object.keys(st.tf).length + Object.keys(st.mcq).length; store('done_' + id, { n: n }); }
    var firstDraw = true;
    /* التصحيح بيتم في مكان السؤال نفسه: مفيش شاشة تحميل، ومفيش رجوع لأول الدرس */
    /* اختيار الإجابة: بيتنادى من الزر الأصلي ومن الزر اللي بيتبني بعد إعادة الرسم */
    function pickHandler(b) {
      if (!P3K && !SERVER) { try { loadKeys(); } catch (e) { } }
      var p = b.getAttribute('data-pick').split('.'), i = +p[0], v = +p[1];
      if (fin) return;
      st.tf = st.tf || {}; st.mcq = st.mcq || {};
      if (st[tab][i] === v) { delete st[tab][i]; } else { st[tab][i] = v; }
      save();
      paint(i);
      var LST = l[tab] || [], AN = st[tab] || {}, nDone = 0;
      LST.forEach(function (q, k) { if (AN[k] !== undefined) nDone++; });
      var sbox = r.querySelector('.p3-sum');
      if (sbox) sbox.innerHTML = '<b>جاوبت ' + n2a(nDone) + ' من ' + n2a(LST.length) + '</b><div class="p3-bar"><span style="width:' + Math.round(nDone / LST.length * 100) + '%"></span></div>';
      var lbox = r.querySelector('.p3-fadel'); if (lbox) { lbox.textContent = nDone < LST.length ? ('فاضل ' + n2a(LST.length - nDone) + ' سؤال، وبعدها دوس «تسليم الدرس للتصحيح».') : ''; }
      var totQ = ((l.tf || []).length + (l.mcq || []).length);
      var gotQ = Object.keys(st.tf || {}).length + Object.keys(st.mcq || {}).length;
      if (nDone === LST.length || gotQ >= totQ) draw();
    }
    function paint(i) {
      var q = (l[tab] || [])[i];
      if (!q) return;
      var a = (st[tab] || {})[i];
      var node = r.querySelector('#p3q-' + tab + '-' + i);
      if (!node || !node.parentNode) return;
      var tmp = document.createElement('div');
      tmp.innerHTML = qcard(q, i, a, tab);
      var fresh = tmp.firstChild;
      if (fresh) {
        node.parentNode.replaceChild(fresh, node);
        /* البطاقة الجديدة أزرارها جديدة، فلازم تتوصل من تاني وإلا السؤال يتقفل بعد أول اختيار */
        fresh.querySelectorAll('[data-pick]').forEach(function (x) { x.onclick = function () { pickHandler(x); }; });
      }
    }
    function paintAll() {
      (l[tab] || []).forEach(function (q, i) { if ((st[tab] || {})[i] !== undefined) paint(i); });
    }
    /* التصحيح مرة واحدة في آخر الدرس: كل إجابات الدرس في طلب واحد */
    function applyFin() {
      if (!fin) return;
      ['tf', 'mcq'].forEach(function (t) {
        var m = fin[t] || {};
        Object.keys(m).forEach(function (k) { var q = (l[t] || [])[Number(k)]; if (q) q.a = (t === 'tf' ? !!m[k] : m[k]); });
      });
    }
    function finish(b) {
      if (fin) return;
      var needQ = ((l.tf || []).length + (l.mcq || []).length);
      var gotQ = Object.keys(st.tf || {}).length + Object.keys(st.mcq || {}).length;
      if (gotQ < needQ) {
        var mb = r.querySelector('.p3-finmsg');
        if (mb) mb.textContent = 'فاضل ' + n2a(needQ - gotQ) + ' سؤال من غير إجابة — جاوبهم كلهم وبعدها سلّم.';
        return;
      }
      if (!confirm('تسليم الدرس للتصحيح؟\nبعد التسليم الإجابات بتتقفل ويظهر التصحيح والدرجة، ومش هتقدر تغيّرها.')) return;
      if (!SERVER && !P3K) { loadKeys().then(function () { if (P3K) { hydrate(); applyFin(); finish(b); } }); return; }
      if (b) { b.disabled = true; b.textContent = 'بيتصحح…'; }
      var F = { tf: {}, mcq: {}, right: 0, total: 0, at: Date.now() };
      var settle = function (d) {
        if (!d || !d.ok) {
          if (b) { b.disabled = false; b.textContent = 'تسليم وتصحيح'; }
          if (d && d.error === 'rate') rateNote(); else { if (b) { b.disabled = false; b.textContent = '📤 تسليم الدرس للتصحيح'; } var mbc = r.querySelector('.p3-finmsg'); if (mbc) mbc.textContent = 'التصحيح مش متاح دلوقتي — إجاباتك محفوظة زي ما هي. جرّب التسليم تاني بعد شوية.'; }
          return;
        }
        /* السيرفر بيرجّع أحيانًا right بس من غير correct — وقتها بنستنتج الإجابة الصح
           من right + إجابة الطالب (صح/غلط ثنائي)، وإلا كل الأسئلة كانت بتتعرض «الصحيحة: غلط» */
        Object.keys(d.tf || {}).forEach(function (k) {
          var it = d.tf[k] || {}, c = it.correct;
          if (c === undefined || c === null) {
            var mineT = (Number(st.tf && st.tf[k]) === 1) ? 1 : 0;
            c = it.right ? mineT : (1 - mineT);
          }
          F.tf[k] = (typeof c === 'boolean') ? (c ? 1 : 0) : Number(c);
        });
        Object.keys(d.mcq || {}).forEach(function (k) { F.mcq[k] = d.mcq[k].correct; });
        F.right = d.right || 0; F.total = d.total || 0;
        /* الأخطاء بتتسجل من نتيجة السؤال الحقيقية اللي رجعت من التصحيح (right)
           — نفس المصدر اللي الدرجة بتتحسب منه، مش من مقارنة ولا استنتاج */
        var wrong = { tf: {}, mcq: {} };
        Object.keys(d.tf || {}).forEach(function (k) { if (!(d.tf[k] && d.tf[k].right)) wrong.tf[k] = 1; });
        Object.keys(d.mcq || {}).forEach(function (k) { if (!(d.mcq[k] && d.mcq[k].right)) wrong.mcq[k] = 1; });
        try { mstLesson(F, wrong); } catch (eM) { }
        if (!first) { first = F; store('first_' + id, first); }
        fin = F; store('fin_' + id, F); applyFin(); r.scrollTop = 0; draw();
      };
      if (!SERVER) {
        ['tf', 'mcq'].forEach(function (t) {
          Object.keys(st[t] || {}).forEach(function (k) {
            var q = (l[t] || [])[Number(k)]; if (!q || q.a === undefined) return;
            F[t][k] = q.a; F.total++; if (isRight(q, st[t][k])) F.right++;
          });
        });
        /* نفس تسجيل الأخطاء في مسار التصحيح المحلي (من غير سيرفر) */
        var wrongL = { tf: {}, mcq: {} };
        ['tf', 'mcq'].forEach(function (t) {
          Object.keys(F[t] || {}).forEach(function (k) {
            var qq = (l[t] || [])[Number(k)]; if (!qq || qq.a === undefined) return;
            var mv = (t === 'tf') ? (Number(st[t] && st[t][k]) === 1 ? 1 : 0) : Number(st[t] && st[t][k]);
            var cv = (t === 'tf') ? (qq.a ? 1 : 0) : Number(qq.a);
            if (mv !== cv) wrongL[t][k] = 1;
          });
        });
        try { mstLesson(F, wrongL); } catch (eM2) { }
        if (!first) { first = F; store('first_' + id, first); }
        fin = F; store('fin_' + id, F); applyFin(); r.scrollTop = 0; draw(); return;
      }
      var tf = {}, mcq = {};
      (l.tf || []).forEach(function (q, i) { if (st.tf && st.tf[i] !== undefined) tf[i] = st.tf[i] ? 1 : 0; });
      (l.mcq || []).forEach(function (q, i) { if (st.mcq && st.mcq[i] !== undefined) mcq[i] = Number(st.mcq[i]); });
      var send = function () { return srv('lesson', { lesson: id, tf: tf, mcq: mcq }); };
      var calm = function () {
        if (b) { b.disabled = false; b.textContent = '📤 تسليم الدرس للتصحيح'; }
        var mb2 = r.querySelector('.p3-finmsg');
        if (mb2) mb2.textContent = 'التصحيح مش متاح دلوقتي — إجاباتك محفوظة زي ما هي. جرّب التسليم تاني بعد شوية.';
      };
      var attempt = function (n) {
        return send().then(function (d) {
          if (d && d.ok) return settle(d);
          if (d && d.error === 'rate') return settle(d);
          if (n > 1) return attempt(n - 1);
          calm();
        }, function () {
          if (n > 1) return attempt(n - 1);
          calm();
        });
      };
      attempt(2);
    }
    /* تسجيل الأسئلة الغلط في صفحة «أخطائي» (بعد التصحيح بس، ولما الإجابة الصح تكون معروفة) */
    function mstLesson(Fx, wrong) {
      try {
        if (typeof window.ictMistakeP3 !== 'function') return;
        var out = [];
        ['tf', 'mcq'].forEach(function (t) {
          Object.keys((wrong && wrong[t]) || {}).forEach(function (k) {
            var q = (l[t] || [])[Number(k)]; if (!q) return;
            var c = Number(Fx[t] && Fx[t][k]);
            if (isNaN(c)) c = null;
            out.push({
              lesson: l, q: q.q,
              a: (t === 'tf') ? (c === 1 ? 'صح' : (c === 0 ? 'غلط' : '')) : (c === null ? '' : String((q.o || [])[c] || '')),
              n: q.n || '', src: 'lesson'
            });
          });
        });
        window.ictMistakeP3(out);
      } catch (e) { }
    }
    function draw() {
      var list = l[tab] || [], ans = st[tab] || {}, ex = (D().explain || {})[id];
      var h = top('lessons') + '<main class="p3-wrap">';
      h += '<section class="p3-lh"><div><span class="p3-pill">' + (l.unit === 1 ? 'الوحدة الأولى' : 'الوحدة الثانية') + ' • الدرس ' + n2a(l.no) + '</span><h2>' + esc(l.title) + '</h2><small>أسئلة من كتاب الوزارة</small></div>';
      h += '<div class="p3-btns"><button class="p3-btn pri" data-prac="' + l.id + '">🎯 امتحنّي</button><button class="p3-btn lite" data-share="' + l.id + '">انسخ لينك الدرس</button><button class="p3-btn lite" onclick="p3OpenPdf()">📄 المذكرة PDF</button></div></section>';
      var mains = [['explain', '📖 الشرح'], ['video', '🎬 الفيديو'], ['q', '✍️ الأسئلة']];
      h += '<div class="p3-mtabs">' + mains.map(function (k) { return '<button class="p3-mt' + (main === k[0] ? ' on' : '') + '" data-main="' + k[0] + '">' + k[1] + '</button>'; }).join('') + '</div>';
      h += '<div class="p3-lay"><div class="p3-col">';
      if (main === 'explain') {
        h += '<article class="p3-box p3-ex">' + (ex ? ex.html : '<p>الشرح قريبًا.</p>') + '</article>';
        if (ex) h += '<p class="p3-src">من مذكرة م/ وليد محمود</p>';
        h += '<div class="p3-btns" style="margin:12px 0"><button class="p3-btn pri" data-main="q">ابدأ الأسئلة ←</button></div>';
      } else if (main === 'video') {
        h += l.video ? '<div class="p3-vid" data-vsrc="' + esc(l.video) + '"><button class="p3-btn pri" data-play="">▶ تشغيل الفيديو</button><div class="p3-vnote">الفيديو بيتحمل أول ما تدوس تشغيل.</div></div>' : '<div class="p3-vid"><div style="font-size:40px">🎬</div><b>الفيديو قريبًا</b></div>';
      } else {
      var kinds = []; if (l.tf.length) kinds.push(['tf', 'صح وغلط (' + n2a(l.tf.length) + ')']); if (l.mcq.length) kinds.push(['mcq', 'اختياري (' + n2a(l.mcq.length) + ')']); if (l.essay.length) kinds.push(['essay', 'مقالي (' + n2a(l.essay.length) + ')']);
      h += '<div class="p3-tabs"' + (kinds.length > 1 ? '' : ' style="display:none"') + '>' + kinds.map(function (k) { return '<button class="p3-tab' + (tab === k[0] ? ' on' : '') + '" data-tab="' + k[0] + '">' + k[1] + '</button>'; }).join('') + '</div>';
      if (tab === 'essay') { h += essays(); } else {
      var right = 0, answered = 0;
      list.forEach(function (q, i) { if (ans[i] !== undefined) { answered++; if (fin && isRight(q, ans[i])) right++; } });
      /* التسليم بيخص الدرس كله: صح وغلط + اختياري مع بعض، عشان الجزء التاني يفضل قابل للإجابة */
      var allQ = (l.tf || []).length + (l.mcq || []).length;
      var allA = Object.keys(st.tf || {}).length + Object.keys(st.mcq || {}).length;
      var cnt = first || fin;
      h += '<div class="p3-box p3-sum"><b>' + (fin ? ('النتيجة اللي بتتحسب (أول تسليم): ' + n2a(cnt.right) + ' من ' + n2a(cnt.total)) : ('جاوبت ' + n2a(answered) + ' من ' + n2a(list.length))) + '</b><div class="p3-bar"><span style="width:' + Math.round(answered / list.length * 100) + '%"></span></div>' + (fin ? '' : '<button class="p3-btn lite" data-wipe="" style="margin-top:10px">إعادة الأسئلة ومحو الإجابات</button>') + '</div>';
      if (!fin && allA < allQ) { h += '<div class="p3-fadel" style="margin:-2px 0 10px;font-weight:600;color:#475569">فاضل ' + n2a(allQ - allA) + ' سؤال في الدرس، وبعدهم يظهرلك زر «تسليم وتصحيح».</div>'; }
      list.forEach(function (q, i) { h += qcard(q, i, ans[i], tab); });
      if (fin) {
        h += '<div class="p3-box"><div class="p3-h">تم التصحيح ✓</div>' +
          '<p style="margin:0 0 6px">الدرجة اللي بتتحسب هي <b>أول تسليم</b>: ' + n2a((first || fin).right) + ' من ' + n2a((first || fin).total) + '.</p>' +
          (first && fin && fin.at !== first.at ? '<p style="margin:0 0 6px;font-weight:600">المحاولة اللي فوق: ' + n2a(fin.right) + ' من ' + n2a(fin.total) + ' (مش هي اللي بتتحسب).</p>' : '') +
          '<p style="margin:0 0 10px;font-weight:600">تقدر تحل الدرس تاني زي ما تحب، والدرجة اللي بتتحسب هي أول واحدة.</p>' +
          '<div class="p3-btns"><button class="p3-btn pri" data-retry="">حل الدرس تاني</button><button class="p3-btn grn" data-prac="' + l.id + '">🎯 امتحنّي على الدرس</button></div></div>';
      } else if (answered === list.length) {
        var otherT = tab === 'tf' ? 'mcq' : 'tf';
        var otherNm = otherT === 'tf' ? 'صح وغلط' : 'الاختياري';
        var otherLeft = ((l[otherT] || []).length) - Object.keys(st[otherT] || {}).length;
        var otherTot = (l[otherT] || []).length;
        if (otherTot && otherLeft > 0) {
          h += '<div class="p3-box"><div class="p3-h">خلصت ' + (tab === 'tf' ? 'الصح وغلط' : 'الاختياري') + ' ✓</div><p style="margin:0 0 10px">فاضل ' + n2a(otherLeft) + ' سؤال في «' + otherNm + '». التصحيح والدرجة بيظهروا بعد التسليم بس.</p><button class="p3-btn pri" data-tab="' + otherT + '">روح لل' + String(otherNm).replace(/^ال/, '') + ' ←</button></div>';
        } else if ((l.essay || []).length) {
          /* خلّص النوعين: بدل ما نرجّعه لقسم خلصه، بنوديه للمقالي */
          h += '<div class="p3-box"><div class="p3-h">خلصت ' + (tab === 'tf' ? 'الصح وغلط' : 'الاختياري') + ' ✓</div><p style="margin:0 0 10px">فاضل «المقالي» — ' + n2a((l.essay || []).length) + ' سؤال بإجابة مكتوبة.</p><button class="p3-btn pri" data-tab="essay">روح للمقالي ←</button></div>';
        } else {
          h += '<div class="p3-box"><div class="p3-h">جاوبت كل الأسئلة ✓</div><p style="margin:0">دوس «تسليم الدرس للتصحيح» تحت، والدرجة هتظهرلك فورًا.</p></div>';
        }
      } else {
        h += '<div class="p3-box"><div class="p3-h">فاضل ' + n2a(allQ - allA) + ' سؤال</div><p style="margin:0">جاوبهم كلهم، وبعدها يظهرلك زر «تسليم وتصحيح».</p></div>';
      }
      }
      }
      if (!fin) {
        h += '<div style="margin:20px 0 76px"><button class="p3-btn pri" data-finish="" style="width:100%;padding:14px;font-size:15px;font-weight:900;border-radius:16px">📤 تسليم الدرس للتصحيح</button><div class="p3-finmsg" style="text-align:center;font-size:11px;font-weight:700;color:#64748b;margin-top:6px">التصحيح والدرجة بيظهروا بعد التسليم بس، وقبل كده تقدر تغيّر أي إجابة.</div></div>';
      }
      h += '</div><aside class="p3-side"><div class="p3-box"><div class="p3-h" style="font-size:15px">دروس المنهج</div>';
      var lu = 0; D().lessons.forEach(function (x) { if (x.unit !== lu) { lu = x.unit; h += '<div class="p3-su">' + (lu === 1 ? 'الوحدة الأولى' : 'الوحدة الثانية') + '</div>'; } h += '<a class="p3-sl' + (x.id === id ? ' on' : '') + '" href="#prep3/' + x.id + '"><b>الدرس ' + n2a(x.no) + ':</b> ' + esc(x.title) + '</a>'; });
      h += '</div><div class="p3-cta"><div><h3>عايز تعرف الجديد وتتابع الدروس والأسئلة؟</h3><p>سجل اسمك ورقمك وهنبعتلك الجديد.</p></div><button class="p3-btn grn" data-reg="' + l.id + '">سجل بياناتك</button></div></aside></div>' + foot() + '</main>' + waFab();
      var y = firstDraw ? 0 : r.scrollTop; firstDraw = false; r.innerHTML = h; r.scrollTop = y; wire();
      r.querySelectorAll('[data-main]').forEach(function (b) { b.onclick = function () { main = b.getAttribute('data-main'); store('main_' + id, main); setHash(hashFor(id, main, tab)); curKey = hashFor(id, main, tab); r.scrollTop = 0; saveScroll(curKey, 0); draw(); }; });
      r.querySelectorAll('[data-pick]').forEach(function (b) { b.onclick = function () { pickHandler(b); }; });
      r.querySelectorAll('[data-finish]').forEach(function (b) { b.onclick = function () { finish(b); }; });
      r.querySelectorAll('[data-wipe]').forEach(function (b) { b.onclick = function () {
        var nm = tab === 'tf' ? 'صح وغلط' : 'الاختياري';
        if (!confirm('هيتم محو إجاباتك في «' + nm + '» كلها وترجع الأسئلة من الأول. متأكد؟')) return;
        st[tab] = {}; save(); r.scrollTop = 0; draw();
      }; });
      r.querySelectorAll('[data-retry]').forEach(function (b) { b.onclick = function () {
        fin = null; store('fin_' + id, null); st.tf = {}; st.mcq = {}; store('a_' + id, st); r.scrollTop = 0; draw();
      }; });
      r.querySelectorAll('[data-play]').forEach(function (b) { b.onclick = function () {
        var box = b.parentNode, src = box.getAttribute('data-vsrc'); if (!src) return;
        box.classList.add('on');
        box.innerHTML = '<div style="position:relative">' +
          '<div id="p3-vload" class="p3-skel" style="position:absolute;inset:0;z-index:2">' + '<span class="vs-skel-spin" aria-hidden="true"></span>' + '<span>بيحمّل الفيديو…</span></div>' +
          '<video class="p3-video" dir="ltr" controls playsinline webkit-playsinline preload="metadata" controlslist="nodownload noremoteplayback" oncontextmenu="return false" data-p3vfix="1"><source type="video/mp4"></video>' +
          '</div>';
        var v = box.querySelector('video');
        var vload = box.querySelector('#p3-vload');
        var vDone = function () { if (vload) { vload.remove(); vload = null; } };
        v.addEventListener('canplay', vDone);
        v.addEventListener('loadeddata', vDone);
        v.addEventListener('error', function () {
          if (!vload) return;
          vload.innerHTML = '<span>⚠️ مش قادر يحمّل الفيديو. اتأكد من الاتصال بالنت وجرب تاني.</span>';
        });
        setTimeout(function () {
          if (!vload) return;
          vload.innerHTML = '<span>⚠️ التحميل واخد وقت. جرب تقفل وتدوس تشغيل تاني.</span>';
        }, 40000);
        v.addEventListener('contextmenu', function (e) { e.preventDefault(); });
        var so = v.querySelector('source'); if (so) so.src = src; try { v.load(); } catch (e) { } try { var pr = v.play(); if (pr && pr.catch) pr.catch(function () { }); } catch (e) { }
      }; });
      r.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { tab = b.getAttribute('data-tab'); store('tab_' + id, tab); setHash(hashFor(id, 'q', tab)); curKey = hashFor(id, 'q', tab); r.scrollTop = 0; saveScroll(curKey, 0); draw(); }; });
      r.querySelectorAll('[data-es]').forEach(function (t) { t.oninput = function () { var i = t.getAttribute('data-es'); st.essay[i] = st.essay[i] || {}; st.essay[i].t = t.value; store('a_' + id, st); }; });
      r.querySelectorAll('[data-show]').forEach(function (b) { b.onclick = function () {
        var i = b.getAttribute('data-show'), t = r.querySelector('[data-es="' + i + '"]');
        /* نفس قاعدة تانية بكالوريا والسيرفر: ١٠ كلمات حقيقية مختلفة على الأقل */
        var _rw = (typeof window.ictRealWords === 'function') ? window.ictRealWords(t ? t.value : '') : { ok: !!(t && t.value.trim().split(/\s+/).filter(Boolean).length >= 10), count: 0, min: 10 };
        if (!t || !_rw.ok) { alert('اكتب إجابتك الأول: ' + _rw.min + ' كلمات حقيقية على الأقل (مش رموز ولا أرقام ولا كلمة مكررة)، وبعدها اعرض الإجابة النموذجية'); return; }
        if (SERVER) {
          b.disabled = true; b.textContent = 'بيتصحح…';
          srv('essay', { lesson: id, i: +i, text: t.value }).then(function (d) {
            if (d && d.error === 'rate') { b.disabled = false; b.textContent = 'اعرض الإجابة النموذجية'; rateNote(); return; }
            st.essay[i] = st.essay[i] || {}; st.essay[i].t = t.value; st.essay[i].s = 1;
            if (d && d.ok) { if (d.model !== null && d.model !== undefined) st.essay[i].model = d.model; st.essay[i].cv = d.covered; st.essay[i].tt = d.total; }
            /* السؤال مش متسجل في مفاتيح السيرفر (زي الأسئلة الجديدة): نعرض الإجابة النموذجية
               المحفوظة في ملف البيانات بدل ما الزرار يفضل من غير أي نتيجة */
            if (!d || !d.ok) {
              var _q = (l.essay || [])[+i];
              if (_q && _q.a) st.essay[i].model = _q.a;
            }
            store('a_' + id, st); draw();
          }, function () { b.disabled = false; b.textContent = 'اعرض الإجابة النموذجية'; alert('مش قادر أوصل للسيرفر دلوقتي. جرّب تاني.'); });
          return;
        }
        if (!P3K) { loadKeys().then(function () { if (P3K) { hydrate(); draw(); } }); return; }
        st.essay[i] = st.essay[i] || {}; st.essay[i].t = t.value; st.essay[i].s = 1; store('a_' + id, st); draw();
      }; });
      var rs = r.querySelector('[data-reset]'); if (rs) rs.onclick = function () { st[tab] = {}; save(); r.scrollTop = 0; saveScroll(curKey, 0); draw(); };
    }
    function off(k) { return k === 'tf' ? 0 : k === 'mcq' ? l.tf.length : l.tf.length + l.mcq.length; }
    function essays() {
      var h = '<div class="p3-box" style="font-weight:600;line-height:1.9">المقالي للمراجعة ومش مطلوب لإكمال الدرس. اكتب إجابتك في الخانة الأول (١٠ كلمات حقيقية على الأقل)، وبعدها دوس «اعرض الإجابة النموذجية». الإجابة النموذجية من كتاب الوزارة بصفحته.</div>';
      l.essay.forEach(function (q, i) {
        var s1 = st.essay[i] || {}, shown = !!s1.s;
        h += '<div class="p3-q"><div class="p3-qh"><span class="p3-qn">' + n2a(i + 1 + off('essay')) + '</span><div class="p3-qt">' + esc(q.q) + '</div></div>';
        h += '<textarea class="p3-ta" data-es="' + i + '" rows="4" placeholder="اكتب إجابتك هنا" ' + (shown ? 'readonly' : '') + '>' + esc(s1.t || '') + '</textarea>';
        if (!shown) h += '<button class="p3-btn lite" style="margin-top:8px" data-show="' + i + '">اعرض الإجابة النموذجية</button>';
        else {
          h += '<div class="p3-fb ok"><b>الإجابة النموذجية (' + (q.s || 'من كتاب الوزارة') + '):</b><div style="white-space:pre-wrap;font-weight:600;margin-top:6px">' + esc(s1.model !== undefined ? s1.model : (q.a || '')) + '</div>';
          if (q.code) h += '<pre dir="ltr" class="p3-code">' + esc(q.code) + '</pre>'; if (q.out) h += '<div style="margin-top:6px;font-weight:700">الناتج' + (q.inp ? ' (لما تدخل: ' + esc(q.inp.join(' ، ')) + ')' : '') + ':</div><pre dir="ltr" class="p3-code" style="background:#14532d">' + esc(q.out) + '</pre>';
          if (q.n) h += '<div style="margin-top:6px;font-weight:600;color:#475569">' + esc(q.n) + '</div>';
          h += '</div>';
        }
        h += '</div>';
      });
      return h;
    }
    function isRight(q, a) { return tab === 'tf' ? (a === 1) === q.a : a === q.a; }
    function qcard(q, i, a, t) {
      var done = a !== undefined;
      var fin2 = (typeof fin !== 'undefined') ? fin : false;
      var keyed = fin2 && done && q.a !== undefined;
      var judged = fin2 && done && !keyed && q.r !== undefined;
      var unk = done && !keyed && !judged;
      var ok = keyed ? isRight(q, a) : (judged ? !!q.r : false);
      var h = '<div class="p3-q' + ((keyed || judged) ? (ok ? ' ok' : ' bad') : '') + '" id="p3q-' + t + '-' + i + '"><div class="p3-qh"><span class="p3-qn">' + n2a(i + 1 + off(t)) + '</span><div class="p3-qt">' + esc(q.q) + '</div></div>';
      if (t === 'tf') {
        var cls = function (v) {
          if (!done) return '';
          if (unk) return a === v ? ' on' : '';
          if (keyed) { var isAns = (q.a ? 1 : 0) === v; if (isAns) return ' right'; return a === v ? ' wrong' : ''; }
          return a === v ? (ok ? ' right' : ' wrong') : '';
        };
        var dis = done && !unk;
        var onT = function (v) { return (done && unk && a === v) ? ' style="background:#dbeafe;border-color:#2563eb;color:#0f172a;font-weight:900"' : ''; };
        h += '<div class="p3-tfrow"><button class="p3-opt' + cls(1) + '"' + onT(1) + ' ' + (dis ? 'disabled' : 'data-pick="' + i + '.1"') + '>✓ صح</button><button class="p3-opt' + cls(0) + '"' + onT(0) + ' ' + (dis ? 'disabled' : 'data-pick="' + i + '.0"') + '>✗ غلط</button></div>';
      } else {
        q.o.forEach(function (o, j) {
          var c = '';
          if (done && unk) c = j === a ? ' on' : '';
          else if (keyed) c = j === q.a ? ' right' : (j === a ? ' wrong' : '');
          else if (judged) c = (j === a) ? (ok ? ' right' : ' wrong') : '';
          var dis2 = done && !unk;
          var onS = (done && unk && j === a) ? ' style="background:#dbeafe;border-color:#2563eb;color:#0f172a;font-weight:900"' : '';
          h += '<button class="p3-opt' + c + '"' + onS + ' ' + (dis2 ? 'disabled' : 'data-pick="' + i + '.' + j + '"') + '><i>' + LET[j] + '</i><span>' + esc(o) + '</span></button>';
        });
      }
      if (keyed || judged) {
        var msg = ok ? '✓ إجابة صحيحة' : (keyed ? '✗ إجابة غير صحيحة. الصحيحة: ' + (t === 'tf' ? (q.a ? 'صح' : 'غلط') : LET[q.a] + ') ' + esc(q.o[q.a])) : '✗ إجابة غير صحيحة. هتشوف الإجابة الصح بعد ما تسلّم الدرس كله.');
        h += '<div class="p3-fb ' + (ok ? 'ok' : 'bad') + '">' + msg;
        if (q.n) h += '<div style="margin-top:6px;font-weight:600">' + esc(q.n) + '</div>';
        h += '</div>';
      }
      return h + '</div>';
    }
    draw();
    store('last', id);
    curKey = hashFor(id, main, tab);
    if (o && (o.main || o.tab)) setHash(curKey);
    trackScroll(r);
    var sy = getScroll(curKey);
    if (sy !== null) r.scrollTop = sy;
  }

  /* ===== امتحنّي: جولة تدريب قصيرة على درس واحد =====
     كل حاجة هنا عايشة في الذاكرة بس: مش بتتكتب في سجل الدرس (a_) ولا التسليم (fin_) ولا الاختبار الشامل (ex)،
     ودرجة الدرس اللي بتتحسب مش بتتغيّر. الجولة بتروح أول ما الصفحة تتقفل. */
  var PRAC_N = 10;
  function practice(id) {
    var l = null;
    (D().lessons || []).forEach(function (x) { if (x.id === id) l = x; });
    if (!l) { setHash('#prep3'); return home(); }
    l.essay = l.essay || [];
    var r = mount();
    var pq = [], pans = {}, pdone = false, pbusy = false, pkeys = null, pnote = '';

    function shuffleIdx(n) {
      var ord = [];
      for (var i = 0; i < n; i++) ord.push(i);
      for (var k = n - 1; k > 0; k--) { var j = Math.floor(Math.random() * (k + 1)); var t = ord[k]; ord[k] = ord[j]; ord[j] = t; }
      return ord;
    }
    /* ---------- 🔁 أسئلة غلط فيها قبل كده ----------
       كل سؤال بيطلع غلط في جولة «امتحنّي» بيتسجل على جهاز الطالب باسم حسابه،
       وبيفضل مستني لحد ما يحله صح في جولة تانية. الجولة الجديدة بتبدأ بأسئلة
       الغلط الأول (لحد ١٠)، وبعدين تكمّل بأسئلة عشوائية من نفس الدرس.
       التخزين على الجهاز بس — مفيش أي كتابة على حساب الطالب ولا على السيرفر. */
    var RKEY = 'ict_p3_retry_v1';
    function rUser() {
      try {
        /* appState معرّف بـ let جوه app.v7.js — مش موجود على window */
        var s = (typeof appState !== 'undefined' && appState) ? appState : (window.appState || null);
        var u = s && s.currentUser;
        if (!u) return 'guest';
        if (s.isTeacherMode || u.username === 'mr_walid_preview') return '';
        return String(u.uid || u.username || 'guest');
      } catch (e) { return 'guest'; }
    }
    function rAll() { try { return JSON.parse(localStorage.getItem(RKEY) || '{}') || {}; } catch (e) { return {}; } }
    function rList() {
      var u = rUser(); if (!u) return [];
      var a = rAll(), m = a[u] || {};
      return (m[id] || []).slice();
    }
    function rSave(list) {
      var u = rUser(); if (!u) return;
      try {
        var a = rAll(); a[u] = a[u] || {};
        if (list.length) a[u][id] = list; else delete a[u][id];
        localStorage.setItem(RKEY, JSON.stringify(a));
      } catch (e) { }
    }
    function shuffleArr(a) {
      for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
      return a;
    }
    /* جولة جديدة: أسئلة الغلط الأول، وبعدين أسئلة عشوائية من بنك الدرس، من غير تكرار داخل الجولة.
       noQueue = true يعني جولة عشوائية بالكامل (زرار «جولة عشوائية»). */
    function newRound(noQueue) {
      var all = [], picked = [];
      (l.tf || []).forEach(function (q, qi) { all.push({ t: 'tf', q: q, qi: qi }); });
      (l.mcq || []).forEach(function (q, qi) { all.push({ t: 'mcq', q: q, qi: qi }); });
      var N = Math.min(PRAC_N, all.length);
      var queue = noQueue ? [] : shuffleArr(rList());
      queue.forEach(function (rf) {
        if (picked.length >= N) return;
        for (var k = 0; k < all.length; k++) {
          if (all[k].t === rf.t && all[k].qi === rf.i) {
            var it = all.splice(k, 1)[0];
            if (it.t === 'mcq') it.ord = shuffleIdx((it.q.o || []).length);
            it.retry = true;
            picked.push(it);
            break;
          }
        }
      });
      while (picked.length < N && all.length) {
        var k2 = Math.floor(Math.random() * all.length), it2 = all.splice(k2, 1)[0];
        if (it2.t === 'mcq') it2.ord = shuffleIdx((it2.q.o || []).length);
        picked.push(it2);
      }
      pq = picked; pans = {}; pdone = false; pbusy = false; pnote = '';
    }
    function keyOf(it) {
      if (!pkeys) return undefined;
      var m = pkeys[it.t] || {}, v = m[it.qi];
      return v === undefined ? undefined : Number(v);
    }
    /* التصحيح: بنطلب مفاتيح الدرس مرة واحدة في الجولة، وبعدها التصحيح محلي.
       في وضع السيرفر الطلب لازم يغطي كل أسئلة الدرس عشان السيرفر يرجّع الإجابة الصح،
       فباقي الأسئلة بتبعت بإجابة محايدة والرد منها بناخد الإجابة الصح بس ومفيش أي تسجيل. */
    function keysLoad() {
      if (pkeys) return Promise.resolve(pkeys);
      if (!SERVER) {
        return loadKeys().then(function () {
          var o = { tf: {}, mcq: {} };
          (l.tf || []).forEach(function (q, i) { if (q.a !== undefined) o.tf[i] = q.a ? 1 : 0; });
          (l.mcq || []).forEach(function (q, i) { if (q.a !== undefined) o.mcq[i] = Number(q.a); });
          if (Object.keys(o.tf).length || Object.keys(o.mcq).length) pkeys = o;
          return pkeys;
        }, function () { return null; });
      }
      var tf = {}, mcq = {};
      (l.tf || []).forEach(function (q, i) { tf[i] = 0; });
      (l.mcq || []).forEach(function (q, i) { mcq[i] = 0; });
      pq.forEach(function (it, n) {
        if (pans[n] === undefined) return;
        if (it.t === 'tf') tf[it.qi] = pans[n] ? 1 : 0; else mcq[it.qi] = Number(pans[n]);
      });
      return srv('lesson', { lesson: id, tf: tf, mcq: mcq }).then(function (d) {
        if (d && d.error === 'rate') { rateNote(); return null; }
        if (!d || !d.ok) return null;
        var o = { tf: {}, mcq: {} };
        Object.keys(d.tf || {}).forEach(function (k) { if (d.tf[k] && d.tf[k].correct !== undefined) o.tf[k] = Number(d.tf[k].correct); });
        Object.keys(d.mcq || {}).forEach(function (k) { if (d.mcq[k] && d.mcq[k].correct !== undefined) o.mcq[k] = Number(d.mcq[k].correct); });
        if (!Object.keys(o.tf).length && !Object.keys(o.mcq).length) return null;
        pkeys = o; return o;
      }, function () { return null; });
    }
    function submit() {
      if (pdone || pbusy) return;
      var miss = pq.length - Object.keys(pans).length;
      if (miss > 0) { pnote = 'فاضل ' + n2a(miss) + ' سؤال من غير إجابة. جاوبهم كلهم وبعدها دوس «صحّح لي».'; render(); return; }
      pbusy = true; pnote = ''; render();
      keysLoad().then(function (k) {
        pbusy = false;
        if (!k) { pnote = 'التصحيح مش متاح دلوقتي — جرّب تاني بعد شوية، إجاباتك لسه في مكانها.'; render(); return; }
        pdone = true;
        /* تحديث قائمة الغلط: اللي غلط بيتضاف، واللي عدّاه صح بيتشال من القائمة */
        var cur = rList(), map = {};
        cur.forEach(function (x) { map[x.t + ':' + x.i] = x; });
        pq.forEach(function (it, n) {
          var a2 = pans[n], kk = keyOf(it);
          if (a2 === undefined || kk === undefined) return;
          var k2 = it.t + ':' + it.qi;
          if (Number(a2) === Number(kk)) { delete map[k2]; }
          else {
            var old2 = map[k2] || { t: it.t, i: it.qi, miss: 0 };
            old2.miss = (old2.miss || 0) + 1; old2.at = Date.now();
            map[k2] = old2;
          }
        });
        var out = [];
        Object.keys(map).forEach(function (k3) { out.push(map[k3]); });
        rSave(out);
        r.scrollTop = 0; render();
      });
    }
    function qblock(it, n) {
      var a = pans[n], show = pdone, k = keyOf(it);
      var ok = show && a !== undefined && k !== undefined && a === k;
      var h = '<div class="p3-q' + (show ? (ok ? ' ok' : ' bad') : '') + '" id="p3prq-' + n + '">';
      h += '<div class="p3-qh"><span class="p3-qn">' + n2a(n + 1) + '</span><div class="p3-qt">' + esc(it.q.q) + '</div></div>';
      if (it.retry) h += '<div class="p3-prac-note" style="margin:0 0 6px">🔁 سؤال غلطت فيه قبل كده — لازم تعدّيه</div>';
      if (it.t === 'tf') {
        h += '<div class="p3-tfrow">' + [1, 0].map(function (v) {
          var cls = '';
          if (show && k !== undefined) cls = (k === v ? ' right' : (a === v ? ' wrong' : ''));
          return '<button class="p3-opt' + cls + (a === v && !show ? ' on' : '') + '" ' + (show ? 'disabled' : 'data-pr="' + n + '.' + v + '"') + '>' + (v === 1 ? '✓ صح' : '✗ غلط') + '</button>';
        }).join('') + '</div>';
      } else {
        it.ord.forEach(function (j) {
          var cls = '';
          if (show && k !== undefined) cls = (j === k ? ' right' : (a === j ? ' wrong' : ''));
          h += '<button class="p3-opt' + cls + (a === j && !show ? ' on' : '') + '" ' + (show ? 'disabled' : 'data-pr="' + n + '.' + j + '"') + '><i>' + LET[it.ord.indexOf(j)] + '</i><span>' + esc(it.q.o[j]) + '</span></button>';
        });
      }
      if (show) {
        if (k === undefined) {
          h += '<div class="p3-fb ' + (ok ? 'ok' : 'bad') + '">' + (ok ? '✓ إجابة صحيحة' : '✗ إجابة غير صحيحة') + (it.q.n ? '<br><span style="font-weight:600">' + esc(it.q.n) + '</span>' : '') + '</div>';
        } else if (ok) {
          h += '<div class="p3-fb ok">✓ إجابة صحيحة</div>';
        } else {
          h += '<div class="p3-fb bad">✗ الإجابة الصح: ' + (it.t === 'tf' ? (k === 1 ? 'صح' : 'غلط') : LET[it.ord.indexOf(k)] + ') ' + esc(it.q.o[k])) + (it.q.n ? '<br><span style="font-weight:600">' + esc(it.q.n) + '</span>' : '') + '</div>';
        }
      }
      return h + '</div>';
    }
    function render() {
      var got = Object.keys(pans).length;
      var h = top('lessons') + '<main class="p3-wrap">';
      var retryN = 0;
      pq.forEach(function (x) { if (x.retry) retryN++; });
      var headLine = retryN
        ? (n2a(pq.length) + ' أسئلة — منهم ' + n2a(retryN) + ' غلطت فيهم قبل كده، والباقي عشوائي من الدرس ' + n2a(l.no))
        : (n2a(pq.length) + ' أسئلة عشوائية من الدرس ' + n2a(l.no));
      h += '<section class="p3-lh"><div><span class="p3-pill">امتحنّي • تدريب سريع</span><h2>' + esc(l.title) + '</h2><small>' + headLine + ' — التدريب مش بيغيّر درجة الدرس ولا تسليمه</small></div>';
      h += '<div class="p3-btns"><a class="p3-btn lite" href="#prep3/' + l.id + '">‹ رجوع للدرس</a><a class="p3-btn lite" href="#prep3">خريطة المنهج</a></div></section>';
      if (pdone) {
        var right = 0;
        pq.forEach(function (it, n) { if (pans[n] !== undefined && pans[n] === keyOf(it)) right++; });
        var pct = pq.length ? Math.round(right * 100 / pq.length) : 0;
        var msg = pct >= 75 ? 'مستواك في الدرس ده كويس، خلّي الجولة الجاية تأكيد.' : (pct >= 50 ? 'تمام، محتاج تثبيت شوية في اللي غلط تحته.' : 'راجع الدرس وبعدها اعمل جولة تانية — الإجابة الصح تحت كل سؤال.');
        h += '<div class="p3-box p3-pres' + (pct >= 50 ? '' : ' low') + '"><div class="p3-pres-n"><b>' + n2a(right) + '</b><span>من ' + n2a(pq.length) + '</span></div>' +
          '<div class="p3-pres-t"><strong>نتيجة الجولة ' + n2a(pct) + '٪</strong><span>' + msg + '</span><div class="p3-bar"><span style="width:' + pct + '%"></span></div></div></div>';
      } else {
        h += '<div class="p3-box"><b style="font-size:14px">جاوبت ' + n2a(got) + ' من ' + n2a(pq.length) + '</b><div class="p3-bar"><span style="width:' + (pq.length ? Math.round(got / pq.length * 100) : 0) + '%"></span></div><div class="p3-prac-note">الجولة دي للتدريب بس: مش بتتحسب في درجة الدرس، ومش بتغيّر تسليمك، ومش بتلمس الاختبار الشامل.</div></div>';
      }
      h += '<div class="p3-qs">';
      pq.forEach(function (it, n) { h += qblock(it, n); });
      h += '</div>';
      if (pnote) h += '<div class="p3-fb bad" id="p3pr-note" style="margin:0 0 12px">' + esc(pnote) + '</div>';
      if (!pdone) {
        h += '<div class="p3-box" style="text-align:center"><button class="p3-btn pri" id="p3pr-sub" style="width:100%;padding:14px;font-size:15px;font-weight:900;border-radius:16px"' + (pbusy ? ' disabled' : '') + '>' + (pbusy ? 'بيتصحح…' : 'صحّح لي') + '</button></div>';
      } else {
        var leftN = rList().length;
        var nextMsg = leftN
          ? ('فاضل ' + n2a(leftN) + ' سؤال غلطت فيهم في الدرس ده — الجولة الجاية بتبدأ بيهم لحد ما تعدّيهم.')
          : 'مفيش أسئلة غلط متبقية في الدرس ده — جولة عشوائية جديدة؟';
        h += '<div class="p3-box" style="text-align:center"><div class="p3-h" style="font-size:16px">' + (leftN ? '🔁 نكرّر اللي غلطت فيه' : 'جولة جديدة؟') + '</div><p style="margin:0 0 12px;font-weight:600;color:#475569">' + nextMsg + '</p><div class="p3-btns" style="justify-content:center">' +
          (leftN ? '<button class="p3-btn pri" data-newr="">🔁 امتحنّي على اللي غلطت فيه (' + n2a(leftN) + ')</button><button class="p3-btn lite" data-newr="rand">🎲 جولة عشوائية</button>'
                 : '<button class="p3-btn pri" data-newr="">امتحنّي تاني</button>') +
          '<a class="p3-btn lite" href="#prep3/' + l.id + '">روح للدرس</a></div></div>';
      }
      h += foot() + '</main>' + waFab();
      var y = r.scrollTop; r.innerHTML = h; r.scrollTop = y; wire();
      r.querySelectorAll('[data-pr]').forEach(function (b) {
        b.onclick = function () {
          if (pdone) return;
          var p = b.getAttribute('data-pr').split('.'), n = +p[0], v = +p[1];
          pans[n] = v;
          var card = r.querySelector('#p3prq-' + n);
          if (card) {
            card.querySelectorAll('.p3-opt').forEach(function (o) { o.classList.remove('on'); });
            var mine = card.querySelector('[data-pr="' + n + '.' + v + '"]');
            if (mine) mine.classList.add('on');
          }
          if (pnote) { pnote = ''; var ne = r.querySelector('#p3pr-note'); if (ne) ne.style.display = 'none'; }
          var g = Object.keys(pans).length;
          var bar = r.querySelector('.p3-box .p3-bar span');
          var lbl = r.querySelector('.p3-box > b');
          if (lbl) lbl.textContent = 'جاوبت ' + n2a(g) + ' من ' + n2a(pq.length);
          if (bar) bar.style.width = (pq.length ? Math.round(g / pq.length * 100) : 0) + '%';
        };
      });
      r.querySelectorAll('[data-newr]').forEach(function (b) { b.onclick = function () { newRound(b.getAttribute('data-newr') === 'rand'); r.scrollTop = 0; render(); }; });
      var sub = r.querySelector('#p3pr-sub');
      if (sub) sub.onclick = submit;
    }
    newRound();
    curKey = '#prep3/practice/' + id;
    render();
    trackScroll(r);
  }

  function share(id) {
    var url = id ? lessonUrl(id) : SITE + '#prep3', t = 'تالتة إعدادي، تكنولوجيا المعلومات: مذكرة وأسئلة بتتصحح فورًا مجانًا';
    if (navigator.share) { navigator.share({ title: t, url: url }).catch(function () { }); return; }
    try { navigator.clipboard.writeText(url); alert('تم نسخ اللينك'); } catch (e) { prompt('انسخ اللينك', url); }
  }

  function reg(lessonId) {
    var m = $('<div class="p3-modal"><div class="p3-sheet"><div class="p3-sheet-brand"><img src="' + IMG_LOGO + '" alt="" width="30" height="30"><b>م/ وليد محمود</b></div><div class="p3-h">سجل بياناتك</div><div style="color:#475569;font-size:13.5px;font-weight:600;line-height:1.8">هنبعتلك جديد الدروس والأسئلة على الرقم ده.</div>' +
      '<div style="margin-top:10px;padding:10px 12px;border-radius:12px;background:#ecfdf5;border:1px solid #99f6e4;font-size:12.5px;font-weight:800;color:#0f766e;line-height:1.7">محتاج مساعدة أو معاك سؤال؟ كلمني على واتساب: <a href="' + WA + '" target="_blank" rel="noopener" style="color:#0d9488;font-weight:900;text-decoration:underline"><span dir="ltr">' + PHONE + '</span></a></div>' +
      '<label>الاسم بالكامل</label><input id="p3n" autocomplete="name" maxlength="60">' +
      '<label>رقم الموبايل (واتساب)</label><input id="p3p" inputmode="numeric" autocomplete="tel" maxlength="11" placeholder="01XXXXXXXXX" dir="ltr" style="text-align:right">' +
      '<label>المحافظة</label><select id="p3g"><option value="">اختار المحافظة</option>' + GOVS.map(function (g) { return '<option>' + g + '</option>'; }).join('') + '</select>' +
      '<div class="p3-hp"><label>الموقع</label><input id="p3w" tabindex="-1" autocomplete="off"></div>' +
      '<div class="p3-err" id="p3e"></div>' +
      '<div class="p3-btns" style="margin-top:14px"><button class="p3-btn pri" id="p3s" style="flex:1">تسجيل</button><button class="p3-btn lite" id="p3c">إلغاء</button></div>' +
      '<div class="p3-note">بنحفظ الاسم والرقم والمحافظة بس، وبنستخدمهم للتواصل معاك بخصوص المادة. مش بنشاركهم مع حد.</div>' + '<div style="margin-top:8px;font-size:12px;font-weight:700"><a href="privacy.html" target="_blank" rel="noopener" style="color:#0d9488">اقرا سياسة الخصوصية كاملة</a></div>' + '</div></div>');
    root.appendChild(m);
    var $q = function (s) { return m.querySelector(s); }, busy = false;
    $q('#p3c').onclick = function () { m.remove(); };
    m.onclick = function (e) { if (e.target === m) m.remove(); };
    $q('#p3s').onclick = function () {
      if (busy) return;
      var name = $q('#p3n').value.trim().replace(/\s+/g, ' '), ph = $q('#p3p').value.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, function (d) { var c = d.charCodeAt(0); return String(c >= 0x06F0 ? c - 0x06F0 : c - 0x0660); }).replace(/[^0-9]/g, '').replace(/\D/g, ''), g = $q('#p3g').value, e = $q('#p3e');
      if ($q('#p3w').value) { m.remove(); return; }
      if (name.length < 3) return e.textContent = 'اكتب الاسم بالكامل';
      if (!/^01[0125]\d{8}$/.test(ph)) return e.textContent = 'رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 01';
      if (!g) return e.textContent = 'اختار المحافظة';
      busy = true; e.textContent = ''; $q('#p3s').textContent = 'جاري التسجيل...';
      send({ name: name, phone: ph, gov: g, lesson: lessonId || 'home', src: srcTag() }).then(function (res) {
        if (res === 'denied') { busy = false; $q('#p3s').textContent = 'تسجيل'; e.innerHTML = 'مقدرناش نسجل بياناتك دلوقتي. لو كنت سجلت قبل كده فمفيش مشكلة، ولو لأ ابعت اسمك ورقمك على واتساب: <a href="' + WA + '" target="_blank"><span dir="ltr">' + PHONE + '</span></a>'; return; }
        store('registered', true);
        m.querySelector('.p3-sheet').innerHTML = '<div class="p3-h">' + 'تم التسجيل' + '</div><p style="font-weight:600;line-height:1.9">' + ('شكرًا يا ' + esc(name.split(' ')[0]) + '. هنبعتلك جديد الدروس والأسئلة.') + '</p><button class="p3-btn pri" id="p3d">تمام</button>';
        m.querySelector('#p3d').onclick = function () { m.remove(); };
      }).catch(function () {
        busy = false; $q('#p3s').textContent = 'تسجيل';
        e.innerHTML = 'حصلت مشكلة في التسجيل. ابعت اسمك ورقمك على واتساب: <a href="' + WA + '" target="_blank"><span dir="ltr">' + PHONE + '</span></a>';
      });
    };
  }
  function fbMods() {
    var v = '11.6.1', b = 'https://www.gstatic.com/firebasejs/' + v + '/';
    return Promise.all([import(b + 'firebase-app.js'), import(b + 'firebase-firestore.js')]);
  }
  function send(d) {
    return fbMods().then(function (m) {
      var app; try { app = m[0].getApp('prep3'); } catch (e) { app = m[0].initializeApp(FB, 'prep3'); }
      var db = m[1].getFirestore(app);
      var rec = { name: d.name, phone: d.phone, gov: d.gov, lesson: d.lesson, src: d.src, ts: m[1].serverTimestamp() };
      return m[1].setDoc(m[1].doc(db, LEADS, d.phone), rec).then(function () { return 'ok'; }, function (err) {
        if (err && err.code === 'permission-denied') return 'denied';
        throw err;
      });
    });
  }

  /* لوحة المعلم: عدد المسجلين ومن أين */
  function adminGate(box, cs) {
    if (!cs || !cs.db) return;
    if (SERVER) { adminGateSrv(box, cs); return; }
    box.innerHTML = '<div class="p3-h">تالتة إعدادي: الفتح والأكواد</div><div id="p3g-state" style="font-weight:700;margin:8px 0">بنقرأ الحالة…</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px"><button class="p3-btn pri" id="p3g-toggle">فتح/غلق القسم</button>' +
      '<button class="p3-btn ghost" id="p3g-new">توليد أكواد</button></div><div id="p3g-list"></div><div id="p3g-msg" style="margin-top:8px;font-weight:700;color:#b91c1c"></div>';
    var stateEl = box.querySelector('#p3g-state'), listEl = box.querySelector('#p3g-list'), msgEl = box.querySelector('#p3g-msg');
    var P = 'artifacts/ict-mr-walid-app/public/data/p3keys';
    fbMods().then(function (m) {
      var F = m[1];
      var gateRef = F.doc(cs.db, P, 'gate');
      var refresh = function () {
        F.getDoc(gateRef).then(function (d) {
          var open = true;
          if (d.exists() && d.data() && d.data().open !== undefined) open = d.data().open;
          stateEl.innerHTML = open ? 'الحالة: <span style="color:#047857">مفتوح للكل</span>' : 'الحالة: <span style="color:#b91c1c">مغلق — محتاج كود</span>';
          stateEl.setAttribute('data-open', open ? '1' : '0');
        }).catch(function () { stateEl.textContent = 'تعذرت قراءة الحالة.'; });
        F.getDocs(F.collection(cs.db, P)).then(function (snap) {
          var rows = [];
          snap.forEach(function (d) { var v = d.data() || {}; if (d.id.indexOf('c_') === 0) rows.push({ id: d.id, code: d.id.slice(2), name: v.name || '', used: !!v.used, revoked: !!v.revoked }); });
          rows.sort(function (a, b) { return a.code < b.code ? -1 : 1; });
          if (!rows.length) { listEl.innerHTML = '<div style="color:#64748b;font-weight:600">مفيش أكواد لسه.</div>'; return; }
          listEl.innerHTML = '<table><tr><th>الكود</th><th>الطالب</th><th>الحالة</th><th></th></tr>' + rows.map(function (x) {
            return '<tr><td><span dir="ltr">' + esc(x.code) + '</span></td><td>' + esc(x.name || '-') + '</td><td>' + (x.revoked ? 'ملغي' : (x.used ? 'مستخدم' : 'متاح')) + '</td><td>' + (x.revoked ? '' : '<button class="p3-btn ghost" data-rev="' + esc(x.code) + '">إلغاء</button>') + '</td></tr>';
          }).join('') + '</table>';
          listEl.querySelectorAll('[data-rev]').forEach(function (b) {
            b.onclick = function () {
              var c = b.getAttribute('data-rev');
              F.setDoc(F.doc(cs.db, P, 'c_' + c), { revoked: true }, { merge: true }).then(function () { refresh(); }).catch(function () { msgEl.textContent = 'تعذر إلغاء الكود.'; });
            };
          });
        }).catch(function () { listEl.textContent = 'تعذر تحميل الأكواد.'; });
      };
      box.querySelector('#p3g-toggle').onclick = function () {
        var open = stateEl.getAttribute('data-open') === '1';
        F.setDoc(gateRef, { open: !open }, { merge: true }).then(function () { GATE = { open: !open }; refresh(); })
          .catch(function () { msgEl.textContent = 'تعذر تغيير الحالة. تأكد إنك داخل بحساب المعلم.'; });
      };
      box.querySelector('#p3g-new').onclick = function () {
        var n = parseInt(prompt('كام كود تحب تولد؟ (1-50)', '1'), 10);
        if (!n || n < 1 || n > 50) return;
        var CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', made = [];
        var gen = function () { var s2 = ''; for (var i = 0; i < 8; i++) s2 += CH[Math.floor(Math.random() * CH.length)]; return s2; };
        var jobs = [];
        for (var i = 0; i < n; i++) { var c = gen(); made.push(c); jobs.push(F.setDoc(F.doc(cs.db, P, 'c_' + c), { used: false, revoked: false, ts: Date.now() })); }
        Promise.all(jobs).then(function () { msgEl.style.color = '#047857'; msgEl.textContent = 'اتولدت: ' + made.join(' · '); refresh(); })
          .catch(function () { msgEl.textContent = 'تعذر توليد الأكواد. تأكد إنك داخل بحساب المعلم.'; });
      };
      refresh();
    });
  }

  /* لوحة المعلم في وضع السكربت: الفتح والأكواد بتروح للسكربت بتوكن المعلم */
  function adminGateSrv(box, cs) {
    box.innerHTML = '<div class="p3-h">تالتة إعدادي: الفتح والأكواد</div><div id="p3g-state" style="font-weight:700;margin:8px 0">بنقرأ الحالة…</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px"><button class="p3-btn pri" id="p3g-toggle">فتح/غلق القسم</button>' +
      '<button class="p3-btn ghost" id="p3g-new">توليد أكواد</button></div><div id="p3g-list"></div><div id="p3g-msg" style="margin-top:8px;font-weight:700;color:#b91c1c"></div>';
    var stateEl = box.querySelector('#p3g-state'), listEl = box.querySelector('#p3g-list'), msgEl = box.querySelector('#p3g-msg');
    var tk = function () { var u = cs.auth && cs.auth.currentUser; return u ? u.getIdToken() : Promise.reject(new Error('nosess')); };
    var q = function (action, payload) {
      var b = { action: action };
      if (payload) { for (var k in payload) { if (Object.prototype.hasOwnProperty.call(payload, k)) b[k] = payload[k]; } }
      return tk().then(function (t) {
        b.token = t;
        return fetch(SERVER, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(b), redirect: 'follow' });
      }).then(function (r) { return r.json(); });
    };
    var refresh = function () {
      q('teacher.state').then(function (d) {
        if (!d || !d.ok) throw new Error('bad');
        var open = d.gateOpen !== false;
        stateEl.innerHTML = open ? 'الحالة: <span style="color:#047857">مفتوح للكل</span>' : 'الحالة: <span style="color:#b91c1c">مغلق — محتاج كود</span>';
        stateEl.setAttribute('data-open', open ? '1' : '0');
        GATE = { open: open };
        var codes = d.codes || {}, rows = [];
        Object.keys(codes).forEach(function (k) { var v = codes[k] || {}; rows.push({ code: k, name: v.name || '', used: !!v.used, revoked: !!v.revoked, devs: (v.devs || []).length }); });
        rows.sort(function (a, b) { return a.code < b.code ? -1 : 1; });
        if (!rows.length) { listEl.innerHTML = '<div style="color:#64748b;font-weight:600">مفيش أكواد لسه.</div>'; return; }
        listEl.innerHTML = '<table><tr><th>الكود</th><th>الطالب</th><th>الأجهزة</th><th>الحالة</th><th></th></tr>' + rows.map(function (x) {
          return '<tr><td><span dir="ltr">' + esc(x.code) + '</span></td><td>' + esc(x.name || '-') + '</td><td>' + n2a(x.devs) + ' من ' + n2a(2) + '</td><td>' + (x.revoked ? 'ملغي' : (x.used ? 'مستخدم' : 'متاح')) + '</td><td>' + (x.revoked ? '' : '<button class="p3-btn ghost" data-rev="' + esc(x.code) + '">إلغاء</button>') + (x.devs ? ' <button class="p3-btn ghost" data-free="' + esc(x.code) + '">فك الأجهزة</button>' : '') + '</td></tr>';
        }).join('') + '</table>';
        listEl.querySelectorAll('[data-rev]').forEach(function (b) {
          b.onclick = function () { q('teacher.codes.revoke', { code: b.getAttribute('data-rev') }).then(function () { refresh(); }, function () { msgEl.textContent = 'تعذر إلغاء الكود.'; }); };
        });
        listEl.querySelectorAll('[data-free]').forEach(function (b) {
          b.onclick = function () { q('teacher.codes.free', { code: b.getAttribute('data-free') }).then(function () { refresh(); }, function () { msgEl.textContent = 'تعذر فك الأجهزة.'; }); };
        });
      }).catch(function () { stateEl.textContent = 'تعذرت قراءة الحالة.'; listEl.textContent = 'تعذر تحميل الأكواد.'; });
    };
    box.querySelector('#p3g-toggle').onclick = function () {
      var open = stateEl.getAttribute('data-open') === '1';
      q('teacher.gate', { open: !open }).then(function (d) {
        if (d && d.ok) { GATE = { open: d.gateOpen }; gateSave(GATE); gateFastSave(GATE); refresh(); }
        else msgEl.textContent = 'تعذر تغيير الحالة. تأكد إنك داخل بحساب المعلم.';
      }, function () { msgEl.textContent = 'تعذر تغيير الحالة. تأكد إنك داخل بحساب المعلم.'; });
    };
    box.querySelector('#p3g-new').onclick = function () {
      var n = parseInt(prompt('كام كود تحب تولد؟ (1-50)', '1'), 10);
      if (!n || n < 1 || n > 50) return;
      q('teacher.codes.add', { count: n }).then(function (d) {
        if (d && d.ok) { msgEl.style.color = '#047857'; msgEl.textContent = 'اتولدت: ' + (d.made || []).join(' · '); refresh(); }
        else { msgEl.style.color = '#b91c1c'; msgEl.textContent = 'تعذر توليد الأكواد.'; }
      }, function () { msgEl.style.color = '#b91c1c'; msgEl.textContent = 'تعذر توليد الأكواد.'; });
    };
    refresh();
  }

  function admin() {
    var r = mount();
    r.innerHTML = top() + '<main class="p3-wrap"><div class="p3-bar2"><button class="p3-back" data-exit="">‹ رجوع للمنصة</button>' + themeBtn() + '</div><div class="p3-box" id="p3a">جاري التحميل...</div></main>';
    wire();
    var cs = window.cloudStore, box = r.querySelector('#p3a');
    if (!cs || !cs.db) { box.textContent = 'ادخل بحساب المعلم أولًا ثم افتح اللينك ده تاني.'; return; }
    /* wait for the Firebase session restore before judging: currentUser is empty right after load */
    var afterAuth = function (fn) {
      if (!cs.auth || cs.auth.currentUser) return fn();
      var done = false, go = function () { if (done) return; done = true; fn(); };
      try { cs.auth.onAuthStateChanged(function () { go(); }); } catch (e) { go(); }
      setTimeout(go, 5000);
    };
    afterAuth(function () {
    if (cs.auth && !cs.auth.currentUser) { box.innerHTML = '<b>المعلم مش داخل بحساب Firebase على الصفحة دي.</b><br>الأرقام مش معروضة لأن القراءة محتاجة دخول المعلم. ادخل بحساب المعلم ثم افتح اللينك ده تاني.'; return; }
    fbMods().then(function (m) {
      return m[1].getDocs(m[1].collection(cs.db, LEADS));
    }).then(function (snap) {
      var rows = []; snap.forEach(function (d) { rows.push(d.data()); });
      rows.sort(function (a, b) { return (b.ts && b.ts.seconds || 0) - (a.ts && a.ts.seconds || 0); });
      var by = function (k) { var o = {}; rows.forEach(function (x) { var v = x[k] || '-'; o[v] = (o[v] || 0) + 1; }); return Object.keys(o).sort(function (a, b) { return o[b] - o[a]; }).map(function (v) { return [v, o[v]]; }); };
      var day = {}; rows.forEach(function (x) { var d = x.ts && x.ts.seconds ? new Date(x.ts.seconds * 1000).toISOString().slice(0, 10) : '-'; day[d] = (day[d] || 0) + 1; });
      var tb = function (t, a) { return '<div class="p3-h" style="margin-top:16px">' + t + '</div><table>' + a.map(function (x) { return '<tr><td>' + esc(x[0]) + '</td><td>' + n2a(x[1]) + '</td></tr>'; }).join('') + '</table>'; };
      var today = new Date().toISOString().slice(0, 10);
      var h = '<div class="p3-stat"><div><b>' + n2a(rows.length) + '</b>إجمالي المسجلين</div><div><b>' + n2a(day[today] || 0) + '</b>النهاردة</div><div><b>' + n2a(by('gov').length) + '</b>محافظة</div></div>';
      h += tb('حسب المحافظة', by('gov')) + tb('حسب الدرس اللي سجل منه', by('lesson')) + tb('حسب المصدر', by('src')) + tb('حسب اليوم', Object.keys(day).sort().reverse().map(function (k) { return [k, day[k]]; }));
      h += '<div class="p3-h" style="margin-top:16px">كل المسجلين</div><table><tr><th>الاسم</th><th>الرقم</th><th>المحافظة</th></tr>' + rows.map(function (x) { return '<tr><td>' + esc(x.name) + '</td><td dir="ltr">' + esc(x.phone) + '</td><td>' + esc(x.gov) + '</td></tr>'; }).join('') + '</table>';
      h += '<div class="p3-btns" style="margin-top:12px"><button class="p3-btn lite" id="p3csv">نسخ الأرقام CSV</button></div>';
      box.innerHTML = h;
      var gbox = document.createElement('div'); gbox.className = 'p3-box'; gbox.style.marginTop = '16px'; box.parentNode.appendChild(gbox); adminGate(gbox, cs);
      box.querySelector('#p3csv').onclick = function () { var c = 'name,phone,gov,lesson\n' + rows.map(function (x) { return [x.name, x.phone, x.gov, x.lesson].join(','); }).join('\n'); try { navigator.clipboard.writeText(c); alert('تم النسخ'); } catch (e) { prompt('CSV', c); } };
    }).catch(function () { box.innerHTML = '<b>تعذرت قراءة المسجلين.</b><br>ده معناه إن المعلم مش داخل بحساب Firebase أو إن قواعد Firebase الجديدة لسه متنشرتش. مفيش أرقام معروضة عشان ما نوريش أصفار غلط.'; });
    });
  }

  function wire() {
    if (!root) return;
    root.querySelectorAll('[data-theme]').forEach(function (b) { b.onclick = function () { var d = document.documentElement.classList.toggle('dark'); try { localStorage.setItem('ict-theme', d ? 'dark' : 'light'); } catch (e) { } }; });
    root.querySelectorAll('[data-go]').forEach(function (b) { b.onclick = function () { location.hash = '#prep3'; }; });
    root.querySelectorAll('[data-exit]').forEach(function (b) { b.onclick = function (e) { if (e && e.preventDefault) e.preventDefault(); history.pushState('', document.title, location.pathname + location.search); unmount(); }; });
    root.querySelectorAll('[data-share]').forEach(function (b) { b.onclick = function () { share(b.getAttribute('data-share')); }; });
    root.querySelectorAll('[data-prac]').forEach(function (b) { b.onclick = function (e) { if (e && e.preventDefault) e.preventDefault(); location.hash = '#prep3/practice/' + b.getAttribute('data-prac'); }; });
    root.querySelectorAll('[data-reg]').forEach(function (b) { b.onclick = function () { reg(b.getAttribute('data-reg')); }; });
    root.querySelectorAll('[data-mist]').forEach(function (b) { b.onclick = function () { if (typeof window.ictOpenMistakes === 'function') window.ictOpenMistakes(); }; });
    root.querySelectorAll('[data-sch]').forEach(function (b) { b.onclick = function () { if (typeof window.ictOpenSearch === 'function') window.ictOpenSearch(); }; });
  }

  function routeInner() {
    var h = location.hash || '';
    if (window.PREP3 && !P3K && !P3K_P) { loadKeys().then(function () { if (P3K) route(); }); }
    if (/^#prep3/.test(h) && !window.PREP3) {
      loading();
      /* تحميل الداتا مرة واحدة بس: لو أكتر من نداء جاي في نفس الوقت، مفيش سكربتات مكررة */
      if (!DATA_P) {
        DATA_P = new Promise(function (res) {
          var sc = document.createElement('script');
          sc.src = BASE + '../../data/prep3-data.js?v=23';
          sc.onload = function () { res(true); };
          sc.onerror = function () { res(false); };
          document.head.appendChild(sc);
        });
      }
      DATA_P.then(function (okData) {
        DATA_P = null;
        if (window.PREP3) { try { route(); } catch (e) { } return; }
        DATA_FAIL++;
        try { console.error('[prep3] data load failed', { ok: okData, tries: DATA_FAIL }); } catch (e) { }
        var r = document.getElementById('p3');
        if (r) r.innerHTML = '<div class="p3-load">تعذر تحميل محتوى القسم. جرب تحديث الصفحة.</div>';
      });
      return;
    }
    if (h === '#prep3-admin') { curKey = ''; return admin(); }
    /* بنستنى حالة القسم (من الكاش فورًا، أو من السيرفر في أول مرة بس) قبل ما نرسم،
       عشان لو القسم مقفول منروضش محتواه. لو الطلب فشل/اتأخر بنكمّل عادي. */
    if (window.PREP3 && !GATE && !GATE_TRIED) { GATE_TRIED = 1; loadGate().then(function () { route(); }); return; }
    if (window.PREP3 && GATE_FAILED && !GATE) { return gateFailScreen(); }
    var gid = (h.match(/^#prep3\/([^\/?]+)/) || [])[1] || '';
    if (GATE && GATE.open === false && !codeOK() && gid && gid !== 'admin' && gid !== 'lessons' && gid !== 'tools') { curKey = ''; return gateScreen(); }
    if (h !== '#prep3/exam' && examTimer) { clearInterval(examTimer); examTimer = null; }
    if (h === '#prep3/exam') { curKey = ''; return exam(); }
    if (h === '#prep3/lessons') return lessonIndex();
    var tool = h.match(/^#prep3\/tools\/(gloss|lab|cards)$/);
    if (tool) return reviewPage(tool[1]);
    var prac = h.match(/^#prep3\/practice\/([^\/?]+)/);
    if (prac) { curKey = ''; return practice(prac[1]); }
    if (!/^#prep3/.test(h)) { curKey = ''; unmount(); return; }
    var m = h.match(/^#prep3(?:\/([^\/]*))?(?:\/([^\/]*))?(?:\/([^\/]*))?(?:\/.*)?$/);
    if (!m || !m[1]) { curKey = ''; return home(); }
    var o = {};
    if (m[2]) { if (TAB_OK[m[2]]) { o.main = 'q'; o.tab = m[2]; } else if (MAIN_OK[m[2]]) o.main = m[2]; }
    if (m[3] && TAB_OK[m[3]]) o.tab = m[3];
    /* شاشة التحميل جوه القسم بتظهر بس لو مفيش محتوى معروض أصلًا (أول فتح)،
       مش مع كل تنقل بين الدروس */
    if (!p3HasContent()) loading();
    setTimeout(function () { if ((location.hash || '') !== h) return; lesson(m[1], o); }, 40);
  }
  /* ===== شبكة أمان: لو الصفحة فضلت فاضية بعد ثانيتين، بنعيد الرندر ونسجّل الحدث ===== */
  var WD_T = null, WD_N = 0;
  function p3HasContent() {
    var r = document.getElementById('p3');
    if (!r) return false;
    if (r.querySelector('.p3-load')) return false;
    return !!r.innerHTML.replace(/\s+/g, '');
  }
  function watchdogArm() {
    if (WD_T) { clearTimeout(WD_T); WD_T = null; }
    WD_T = setTimeout(function () {
      WD_T = null;
      if (!/^#prep3/.test(location.hash || '')) return;
      if (p3HasContent()) { WD_N = 0; return; }
      /* لو حالة القسم لسه بتيجي، منرسمش بالافتراض إنها مفتوحة — بنسيب شاشة التقدم،
         ومنستسلمش طول ما الطلب لسه شغال (حتى 20 ثانية): النت البطيء كان بيخليها تطلع «مش بيفتح» قبل ما الحالة توصل */
      if (!GATE && GATE_P) {
        var wGate = Date.now() - (GATE_T0 || Date.now());
        if (wGate < 20000) { try { loading(); } catch (e) { } watchdogArm(); return; }
      }
      WD_N++;
      try {
        console.warn('[prep3] empty render after 2s — retrying', {
          attempt: WD_N, hash: location.hash, data: !!window.PREP3,
          gate: GATE ? GATE.open : null, server: !!SERVER, dataFail: DATA_FAIL
        });
      } catch (e) { }
      try { loading(); } catch (e) { }
      if (WD_N <= 4) { try { route(); } catch (e) { } return; }
      var r2 = document.getElementById('p3');
      if (r2) {
        r2.innerHTML = '<div class="p3-load" style="flex-direction:column;text-align:center;line-height:1.9">' +
          '<div style="font-size:15px;color:#0f172a;font-weight:800">القسم مش بيفتح دلوقتي</div>' +
          '<div style="font-size:13px;font-weight:600;color:#64748b">اتأكد إن النت شغال وجرب تاني.</div>' +
          '<div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap;justify-content:center;align-items:center">' +
          '<button class="p3-btn pri" id="p3-retry3" style="padding:10px 18px">إعادة المحاولة</button>' +
          '<a href="./" style="color:#0d9488;font-weight:800;padding:10px 8px">رجوع للمنصة</a></div></div>';
        var rb3 = r2.querySelector('#p3-retry3');
        if (rb3) rb3.onclick = function () { WD_N = 0; GATE_FAILED = false; GATE_P = null; GATE_TRIED = 0; try { loading('بنجهّز القسم…'); } catch (e) { } try { route(); } catch (e) { } };
      }
    }, 2000);
  }
  function route() {
    try { routeInner(); } catch (e) { try { console.error('[prep3] route error', e && e.message, e && e.stack ? String(e.stack).split('\n').slice(0, 3).join(' | ') : ''); } catch (e2) { } }
    watchdogArm();
  }
  /* بنبدأ طلب حالة القسم بدري بالتوازي مع تحميل الداتا، عشان الإقلاع البارد ميبقاش مستني 3 ثواني زيادة */
  if (/^#prep3/.test(location.hash || '')) { try { loadGate(); } catch (e) { } }
  window.addEventListener('hashchange', route);
  window.Prep3 = { route: route };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', route); else route();
})();
