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
  navigator.serviceWorker.addEventListener('controllerchange', function () {
    if (!hadController || reloading) return;
    reloading = true;
    try { location.reload(); } catch (e) { }
  });
  window.addEventListener('load', function () {
    setTimeout(function () {
      try {
        navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).then(function (reg) {
          try { reg.update(); } catch (e) { }
        }).catch(function () { });
      } catch (e) { }
    }, 1200);
  });
})();
