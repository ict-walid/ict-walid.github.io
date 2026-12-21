/* حالة الشبكة: تنبيه واضح لما النت يقطع، ومحاولة رفع اللي محفوظ أول ما يرجع.
   بيشتغل في كل الأقسام. قسم تالتة إعدادي بيحفظ إجاباته على الجهاز، وبيرفعها لما الطالب
   يضغط «اعرض الإجابة النموذجية»، فالنص هناك بيقول ده بصراحة بدل ما يوعد برفع تلقائي. */
(function () {
  'use strict';
  if (window.__netStatusLoaded) return;
  window.__netStatusLoaded = true;

  var el = null, hideTimer = null;

  function inPrep3() { try { return /^#prep3/.test(location.hash || ''); } catch (e) { return false; } }

  function box() {
    if (el) return el;
    el = document.createElement('div');
    el.id = 'net-status';
    el.setAttribute('role', 'status');
    el.style.cssText = 'position:fixed;left:12px;right:12px;bottom:14px;z-index:2147482000;display:none;' +
      'padding:10px 14px;border-radius:14px;font-family:Cairo,system-ui,sans-serif;font-size:13px;font-weight:800;' +
      'line-height:1.7;box-shadow:0 8px 24px rgba(15,23,42,.18);text-align:right;direction:rtl';
    document.body.appendChild(el);
    return el;
  }

  /* لو بانر «شغال أوفلاين» الجديد ظاهر، مش بنكرر نفس الرسالة في شريط تاني */
  function newBarOn() {
    var e = document.getElementById('offline-study-bar');
    return !!(e && e.style.display === 'block');
  }
  /*
     بيعرض شريط أسفل الشاشة: 'off' النت قطع، 'back' رجع، 'hide' يختفي.
     لو شريط الأوفلاين الجديد (offline-study-bar) ظاهر، مش بنكرر الرسالة في شريطين.
   */
  function show(kind) {
    if (kind !== 'hide' && newBarOn()) return;
    var b = box();
    var p3 = inPrep3();
    if (kind === 'off') {
      clearTimeout(hideTimer);
      b.style.display = 'block';
      b.style.background = p3 ? '#b91c1c' : '#7c2d12';
      b.style.color = '#fff7ed';
      b.textContent = p3
        ? '⚠ النت قطع. إجاباتك محفوظة على جهازك. أول ما الاتصال يرجع، اضغط «اعرض الإجابة النموذجية» عشان إجابتك تتسجل وتتصحح.'
        : '⚠ النت قطع. اللي بتكتبه بيتحفظ على جهازك، وهنرفعه لوحده أول ما الاتصال يرجع. متقفلش الصفحة.';
    } else if (kind === 'back') {
      b.style.display = 'block';
      b.style.background = p3 ? '#0d9488' : '#065f46';
      b.style.color = '#ecfdf5';
      b.textContent = p3
        ? '✓ رجع الاتصال. كمّل عادي، واضغط «اعرض الإجابة النموذجية» على أي إجابة عايز تسجلها.'
        : '✓ رجع الاتصال. بنرفع اللي محفوظ على جهازك...';
      hideTimer = setTimeout(function () { b.style.display = 'none'; }, 6000);
    } else {
      b.style.display = 'none';
    }
  }

  /*
     أول ما النت يرجع: بنرفع اللي محفوظ على الجهاز للسحابة.
     تالتة إعدادي مستثناة عن قصد لأنها بترفع لما الطالب يضغط «اعرض الإجابة النموذجية».
   */
  function resync() {
    /* تالتة إعدادي مالهاش رفع تلقائي: الإجابة بتترفع لما الطالب يضغط «اعرض الإجابة النموذجية» */
    if (inPrep3()) return;
    try { if (typeof persistAssessCloud === 'function') persistAssessCloud(); } catch (e) {}
  }

  window.addEventListener('offline', function () { show('off'); });
  window.addEventListener('online', function () { show('back'); resync(); setTimeout(function () { if (navigator.onLine) show('hide'); }, 6000); });
  window.addEventListener('hashchange', function () { if (!navigator.onLine) show('off'); else show('hide'); });

  function boot() { if (!navigator.onLine) show('off'); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
