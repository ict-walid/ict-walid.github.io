/* =====================================================================
   تسجيل Service Worker (الأوفلاين والسرعة على النت الضعيف)
   ---------------------------------------------------------------------
   بيسجّل sw.js مرة واحدة، وبيتأكد من التحديث مع كل فتحة للصفحة.
   لما نسخة جديدة تتنشط، الصفحة بتتحدّث مرة واحدة لوحدها — إلا أول مرة
   (لأن مفيش كنترولر قبلها)، فمفيش ريفريش متكرر ولا لوب.
   لو المتصفح مش بيدعم الـ Service Worker أو الصفحة مش على https،
   الملف بيعدّي من غير أي تأثير على المنصة.
   ===================================================================== */
(function () {
  'use strict';
  if (!('serviceWorker' in navigator) || location.protocol !== 'https:') return;
  var hadController = !!navigator.serviceWorker.controller;
  var reloading = false;
  /*
     أول تحميل في العمر مفيش كنترولر، فبنعمل reload مرة واحدة بس بعد أول تفعيل.
     الشرط hadController بيمنع الريفريش المتكرر (كان بيعمل لوب قبل كده).
   */
  navigator.serviceWorker.addEventListener('controllerchange', function () {
    if (!hadController || reloading) return;
    reloading = true;
    try { location.reload(); } catch (e) { }
  });
  window.addEventListener('load', function () {
    setTimeout(function () {
      try {
        /*
           التسجيل بعد 1.2 ثانية من تحميل الصفحة عشان مايزحمش أول رسم.
           updateViaCache:'none' بيجبر المتصفح يسأل عن نسخة جديدة من sw.js كل مرة،
           ولو غيّرت اسم الكاش في sw.js الطلاب هياخدوا النسخة الجديدة في الفتحة اللي بعدها.
         */
        navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).then(function (reg) {
          try { reg.update(); } catch (e) { }
          /* فحص دوري للتحديث: التطبيق المثبت ممكن يفضل مفتوح أيام، ولازم يلقط النسخة الجديدة */
          try {
            if (window.__swUpdTimer) clearInterval(window.__swUpdTimer);
            window.__swUpdTimer = setInterval(function () {
              try { if (!document.hidden) reg.update(); } catch (e) { }
            }, 15 * 60 * 1000);
            document.addEventListener('visibilitychange', function () {
              if (!document.hidden) { try { reg.update(); } catch (e) { } }
            });
          } catch (e) { }
        }).catch(function () { });
      } catch (e) { }
    }, 1200);
  });
})();
