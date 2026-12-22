/* =====================================================================
   حفظ إجابات قسم تالتة إعدادي على السيرفر (Firestore) — ٢٢ ديسمبر ٢٠٢٦
   ---------------------------------------------------------------------
   المشكلة: إجابات تالتة إعدادي (اختيار + صح/غلط + مقالي + امتحان شامل +
   شامل الترم) كانت بتتحفظ في المتصفح بس، فتضيع لما الطالب يفتح من جهاز
   تاني أو يمسح بيانات المتصفح.

   الحل: كل مرة إجابة تتغيّر، بنبعت نسخة للسيرفر (Apps Script) وهو اللي
   بيكتبها في Firestore باسم صاحب المشروع — من غير أي توسيع لقواعد
   Firestore على المتصفح. أول ما القسم يفتح بنقرا اللي محفوظ ونحطه في
   المتصفح (لو أحدث من اللي عنده)، فالطالب يلاقي إجاباته زي ما هي.

   المتصفح فضل طبقة أولى (سريع وبيشتغل أوفلاين)؛ السيرفر هو المرجع.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__p3syncLoaded) return;
  window.__p3syncLoaded = true;

  /* المفاتيح اللي بنزامنها: إجابات الدرس، امتحان شامل، شامل الترم، ونتيجة الدرس */
  var WATCH = ['p3_a_', 'p3_ex', 'p3_term', 'p3_fin_'];
  var SERVER = String(window.SERVER_URL || '').replace(/\/+$/, '');
  var TKEY = 'p3_sync_t';           /* وقت آخر حفظ لكل مفتاح (عشان الأحدث يكسب) */
  var WAIT = 1500;                  /* بنستنى ثانية ونص بعد آخر تغيير قبل الإرسال */

  var timers = {}, queue = {}, busy = false, loadedOnce = false, applying = false;
  var flushTmr = null, failN = 0, loading = false, loadRetryN = 0, readyDone = false;
  var codeAt = '';

  function code() { try { return localStorage.getItem('p3code') || ''; } catch (e) { return ''; } }
  /* نفس هوية الجهاز اللي prep3.js بيستخدمها — عشان السيرفر يشوف نفس الطالب */
  function dev() {
    try {
      var d = localStorage.getItem('p3dev');
      if (d) return d;
      var a = new Uint8Array(12), i;
      if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(a);
      else for (i = 0; i < 12; i++) a[i] = Math.floor(Math.random() * 256);
      d = Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
      localStorage.setItem('p3dev', d);
      return d;
    } catch (e) { return ''; }
  }
  function times() { try { return JSON.parse(localStorage.getItem(TKEY) || '{}') || {}; } catch (e) { return {}; } }
  function setTimes(m) { try { localStorage.setItem(TKEY, JSON.stringify(m)); } catch (e) { } }

  function post(body) {
    if (!SERVER) return Promise.resolve(null);
    var opts = { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(body), redirect: 'follow' };
    var ctrl = null;
    if (window.AbortController) { try { ctrl = new AbortController(); opts.signal = ctrl.signal; } catch (e) { } }
    var tm = setTimeout(function () { if (ctrl) { try { ctrl.abort(); } catch (e) { } } }, 12000);
    return fetch(SERVER, opts).then(function (r) { clearTimeout(tm); return r.json(); }, function (e) { clearTimeout(tm); throw e; });
  }

  /* ---------- الإرسال ---------- */
  /* بيقرا آخر قيمة من المتصفح لكل مفتاح اتغيّر، ويبعتها في طلب واحد */
  function flush() {
    if (busy || applying || loading) return;
    var keys = Object.keys(queue);
    if (!keys.length) return;
    var patch = {}, t = Date.now();
    keys.forEach(function (k) {
      delete queue[k];
      var raw = null;
      try { raw = localStorage.getItem(k); } catch (e) { raw = null; }
      if (raw === null) return;
      var v = null;
      try { v = JSON.parse(raw); } catch (e) { return; }
      if (v === null || v === undefined) return;
      patch[k] = { v: v, t: t };
    });
    if (!Object.keys(patch).length) return;
    busy = true;
    var body = { action: 'ans', op: 'save', dev: dev(), patch: patch };
    var c = code(); if (c) body.code = c;
    post(body).then(function (d) {
      busy = false;
      /* الحفظ ما اتمش غير لما السيرفر يقول ok + saved (زي ما هو مكتوب في السيرفر) */
      var saved = !!(d && d.ok && (d.saved === undefined || Number(d.saved) > 0));
      if (saved) {
        failN = 0;
        var m = times();
        Object.keys(patch).forEach(function (k) { m[k] = patch[k].t; });
        setTimes(m);
        return;
      }
      /* فشل: المفاتيح ترجع للطابور، وإعادة المحاولة بـbackoff (مش رش) */
      Object.keys(patch).forEach(function (k) { queue[k] = 1; });
      var wait = Math.min(30000, 2000 * Math.pow(2, Math.min(failN, 4)));
      failN++;
      setTimeout(flush, wait);
    }, function () {
      busy = false;
      Object.keys(patch).forEach(function (k) { queue[k] = 1; });
      var wait = Math.min(30000, 2000 * Math.pow(2, Math.min(failN, 4)));
      failN++;
      setTimeout(flush, wait);
    });
  }
  /* مؤقّت واحد للكل: كل تغييرات الطالب في نفس اللحظة بتتلم في طلب واحد
     (كان كل مفتاح بيعمل مؤقّته، فطلع ١٦ نداء في ٦ ثواني) */
  function schedule(k) {
    queue[k] = 1;
    if (flushTmr) clearTimeout(flushTmr);
    flushTmr = setTimeout(function () { flushTmr = null; flush(); }, WAIT);
  }

  /* ---------- الاعتراض: أي كتابة على مفاتيح تالتة إعدادي ---------- */
  var rawSet = Storage.prototype.setItem;
  Storage.prototype.setItem = function (key, val) {
    var r = rawSet.apply(this, arguments);
    try {
      if (!applying && this === window.localStorage && typeof key === 'string') {
        if (key.indexOf('p3code') === 0) {
          /* الطالب دخل كود (أو غيّره): بنقرا سجله من جديد بالكود ده */
          if (code() !== codeAt) { codeAt = code(); loadedOnce = false; loadOnce(refresh); }
        } else {
          for (var i = 0; i < WATCH.length; i++) {
            if (key.indexOf(WATCH[i]) === 0) { queue[key] = 1; schedule(key); break; }
          }
        }
      }
    } catch (e) { }
    return r;
  };

  /* ---------- القراءة من السيرفر ---------- */
  /* بيحط اللي على السيرفر في المتصفح لو السيرفر أحدث. بيرجّع true لو حاجة اتغيّرت */
  /* مفتاح من غير بادئة من الـWATCH ممنوع يتكتب: الحماية دي بتضمن إن
     المزامنة عمرها ما تلمس سجل «أخطائي» (ict_mst_v1_*) أو أي مفتاح تاني. */
  function watched(k) {
    k = String(k || '');
    for (var i = 0; i < WATCH.length; i++) { if (k.indexOf(WATCH[i]) === 0) return true; }
    return false;
  }
  function apply(rec) {
    if (!rec || typeof rec !== 'object') return false;
    var t = times(), changed = false;
    applying = true;
    try {
      Object.keys(rec).forEach(function (k) {
        if (k === 'ts' || k.charAt(0) === '_') return;
        var e = rec[k];
        if (!e || typeof e !== 'object' || e.v === undefined) return;
        if (!watched(k)) return;
        var st = Number(e.t) || 0;
        if (st <= (Number(t[k]) || 0)) return;
        try { rawSet.call(window.localStorage, k, JSON.stringify(e.v)); } catch (err) { }
        t[k] = st;
        changed = true;
      });
    } catch (e2) { }
    applying = false;
    if (changed) setTimes(t);
    return changed;
  }
  /* وعد بيتحل أول ما أول قراءة تخلص (نجحت أو فشلت) — امتحان تالتة إعدادي
     بيستناه قبل ما يعمل جلسة جديدة، عشان مايكتبش فوق جلسة السيرفر. */
  var pendingCb = [];
  var readyResolve = null;
  window.p3SyncReady = new Promise(function (res) { readyResolve = res; });
  function markReady() { if (!readyDone) { readyDone = true; try { readyResolve(true); } catch (e) { } } }
  function loadOnce(cb) {
    if (!SERVER) { if (cb) cb(false); markReady(); return; }
    if (loadedOnce) { if (cb) cb(false); markReady(); return; }
    if (loading) { if (cb) pendingCb.push(cb); return; }
    loading = true;
    codeAt = code();
    var body = { action: 'ans', op: 'load', dev: dev() };
    if (codeAt) body.code = codeAt;
    post(body).then(function (d) {
      loading = false;
      if (d && d.ok) {
        loadedOnce = true;          /* بس بعد نجاح فعلي — كانت بتتعلّم قبل النداء */
        loadRetryN = 0;
        var changed = apply(d.rec);
        markReady();
        var cbs = pendingCb; pendingCb = [];
        cbs.forEach(function (f) { try { f(changed); } catch (e) { } });
        if (cb) cb(changed);
        return;
      }
      retryLoad();
      if (cb) cb(false);
    }, function () { loading = false; retryLoad(); if (cb) cb(false); });
  }
  /* إعادة محاولة القراءة بـbackoff: 2s، 4s، 8s، 16s، 30s (بدل ما تفشل مرة وتقف) */
  function retryLoad() {
    loadRetryN = Math.min(loadRetryN + 1, 5);
    var wait = Math.min(30000, 1000 * Math.pow(2, loadRetryN));
    setTimeout(function () { loadOnce(refresh); }, wait);
  }

  /* القسم بيرسم قبل ما الرد يوصل، فبنعيد رسمه مرة واحدة بس لو الإجابات اتغيّرت */
  function refresh() {
    try {
      if (!/^#prep3/.test(location.hash || '')) return;
      if (window.Prep3 && typeof window.Prep3.route === 'function') window.Prep3.route();
    } catch (e) { }
  }

  /* ---------- التشغيل ---------- */
  window.p3SyncFlush = flush;
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', function () { if (document.hidden) flush(); });

  /* بنقرا سجل الطالب على طول عشان يبقى جاهز قبل ما حد يفتح القسم */
  loadOnce(refresh);
  /* ولما القسم يفتح، بنتأكد إن القراءة حصلت (لو النت كان بطيء) */
  window.addEventListener('hashchange', function () {
    if (!/^#prep3/.test(location.hash || '')) return;
    if (!loadedOnce) loadOnce(refresh);
  });
})();
