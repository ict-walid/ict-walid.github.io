/* بيحمّل قسم تالتة إعدادي (سكربت + ستايل + داتا) أول ما حد يفتح لينك #prep3
   عشان الصفحة الرئيسية تفضل خفيفة ومتحمّلش حاجة مش محتاجاها */
(function () {
  'use strict';
  var SRC = 'js/prep3/prep3.js?v=113';
  var loaded = false, loading = false, failed = false;
  /* لو القسم اتفتح بنجاح في نفس الجلسة، منعرضش شريط التحميل تاني عند إعادة التحميل،
     إلا لو التحميل اتأخر أكتر من 700 مللي (ساعتها بيظهر كشبكة أمان) */
  var WARM_KEY = 'p3warm', warmT = null;
  function isWarm() { try { return sessionStorage.getItem(WARM_KEY) === '1'; } catch (e) { return false; } }
  function markWarm() { try { sessionStorage.setItem(WARM_KEY, '1'); } catch (e) { } }
  function clearWarmT() { if (warmT) { clearTimeout(warmT); warmT = null; } }

  function wantP3() { return /^#prep3/.test(location.hash || ''); }

  function dark() {
    return document.documentElement.classList.contains('dark');
  }

  function showLoading() {
    if (document.getElementById('p3-loading')) return;
    try { performance.mark('p3-strip'); } catch (e) {}
    var d = document.createElement('div');
    d.id = 'p3-loading';
    var bg = dark() ? '#0f172a' : '#f8fafc';
    var fg = dark() ? '#cbd5e1' : '#475569';
    d.setAttribute('style', 'position:fixed;inset:0;z-index:10002;display:flex;align-items:center;justify-content:center;gap:10px;' +
      'background:' + bg + ';color:' + fg + ';font-family:Cairo,system-ui,-apple-system,sans-serif;font-weight:700;font-size:15px;padding:24px;text-align:center');
    d.innerHTML = '<style>@keyframes p3lspin{to{transform:rotate(360deg)}}</style>' +
      '<span style="width:20px;height:20px;border-radius:50%;border:3px solid rgba(13,148,136,.25);border-top-color:#0d9488;display:inline-block;animation:p3lspin .7s linear infinite"></span>' +
      '<span>بيفتح قسم تالتة إعدادي…</span>';
    document.body.appendChild(d);
    try { document.documentElement.style.overflow = 'hidden'; } catch (e) {}
  }

  function hideLoading() {
    clearWarmT();
    try { performance.mark('p3-ready'); } catch (e) {}
    var d = document.getElementById('p3-loading');
    if (d && d.parentNode) d.parentNode.removeChild(d);
  }

  /* الشاشة بتفضل ظاهرة لحد ما القسم يرسم محتواه فعلًا (بدل ما تختفي مع تحميل السكربت
     ويسيب الطالب على صفحة فاضية)، وبحد أقصى 20 ثانية */
  function p3Ready() {
    var p3 = document.getElementById('p3');
    if (!p3) return false;
    if (p3.querySelector('.p3-load')) return false;
    return !!(p3.querySelector('.p3-wrap') || p3.querySelector('.p3-cover') || p3.querySelector('.p3-box'));
  }
  function waitReady(n) {
    if (p3Ready()) {
      markWarm();
      hideLoading();
      try { document.documentElement.style.overflow = ''; } catch (e) {}
      return;
    }
    /* بعد 20 ثانية: رسالة واضحة بدل الفراغ، لكن بنفضل نراقب لحد دقيقتين
       عشان لو القسم رسم نفسه بعد كده الشاشة تتشال لوحدها */
    if (n === 200) {
      var p3n = document.getElementById('p3');
      if (p3n && p3n.innerHTML.replace(/\s+/g, '')) { return; }  /* القسم عرض شاشته بنفسه — منغطيهاش */
      try { console.warn('[prep3] still empty after 20s — showing notice'); } catch (e) {}
      showError();
    }
    if (n > 1200) {
      try { document.documentElement.style.overflow = ''; } catch (e) {}
      return;
    }
    setTimeout(function () { waitReady(n + 1); }, 100);
  }

  function showError() {
    clearWarmT();
    var d = document.getElementById('p3-loading');
    if (!d) { showLoading(); d = document.getElementById('p3-loading'); }
    if (!d) return;
    d.innerHTML = '<div style="max-width:420px;line-height:1.9">' +
      '<div style="font-size:17px;margin-bottom:8px">القسم مش بيتحمّل دلوقتي</div>' +
      '<div style="font-size:13.5px;font-weight:600;opacity:.9">اتأكد إن النت شغال وجرب تاني، أو افتح اللينك من جديد.</div>' +
      '<div style="margin-top:14px"><a href="./" style="color:#0d9488;font-weight:800;text-decoration:none">‹ رجوع للمنصة</a></div></div>';
  }

  function load() {
    if (loaded || loading) return;
    loading = true;
    if (isWarm()) { clearWarmT(); warmT = setTimeout(function () { warmT = null; showLoading(); }, 700); }
    else showLoading();
    var s = document.createElement('script');
    s.src = SRC;
    s.async = true;
    s.onload = function () {
      loaded = true; loading = false; failed = false;
      if (retryT) { clearTimeout(retryT); retryT = null; }
      if (window.Prep3 && window.Prep3.route) { try { window.Prep3.route(); } catch (e) {} }
      waitReady(0);
    };
    s.onerror = function () { if (retryT) { clearTimeout(retryT); retryT = null; } loading = false; failed = true; showError(); };
    /* سكربت القسم يبدأ فورًا. صورة الكفر (١٤٠ كيلو) كانت بتتحمّل قبله وبتعطّله تمامًا،
       فلو الشبكة بطيئة القسم كان يقف على «بيفتح قسم تالتة إعدادي…» — بقت بتتحمّل بالتوازي */
    document.head.appendChild(s);
    var retryT = setTimeout(function () {
      if (loaded) return;
      try { console.warn('[prep3] main script slow — retrying once'); } catch (e) { }
      var s2 = document.createElement('script');
      s2.src = SRC + '&r=2';
      s2.async = true;
      s2.onload = s.onload;
      s2.onerror = s.onerror;
      document.head.appendChild(s2);
    }, 12000);
    var cover = document.createElement('script');
    cover.src = 'js/prep3-cover.js?v=2';
    cover.async = true;
    document.head.appendChild(cover);
  }

  function check() {
    if (!wantP3()) { if (!loaded) hideLoading(); return; }
    if (failed) { showError(); return; }
    load();
  }

  window.addEventListener('hashchange', check);
  window.addEventListener('pageshow', check);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', check);
  else check();
})();
