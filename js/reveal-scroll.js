/* reveal.js — ظهور تدريجي للبطاقات مع السكرول
   IntersectionObserver بس، بدون أي مكتبة خارجية (حوالي ١ كيلوبايت).
   • بيحترم prefers-reduced-motion: لو الجهاز طالب حركة أقل مفيش أي إخفاء ولا حركة.
   • مفيش أي حاجة بتختفي غير اللي تحت الشاشة فعلاً وقت التشغيل، فلو السكربت
     ما اشتغلش لأي سبب المحتوى بيفضل ظاهر عادي.
   • بيشتغل على البطاقات اللي بتترسم بعد كمان (المنهج، القاموس، البطاقات، تالتة إعدادي). */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  if (!('IntersectionObserver' in window) || (mq && mq.matches)) return;

  /*
     قايمة العناصر اللي بتظهر بالتدريج مع السكرول (كروت المنهج، القاموس، البطاقات، تالتة إعدادي).
     لو ضفت كارت جديد وعايزه يظهر بالحركة دي، ضيف الـ id بتاعه هنا.
   */
  var SEL = '#auth-portal-section .rounded-2xl,' +
    '#section-home .rounded-2xl,' +
    '#section-lessons .rounded-2xl,' +
    '#section-glossary .rounded-2xl,' +
    '#section-flashcards .rounded-2xl,' +
    '#section-lab .rounded-2xl,' +
    '#section-practice .rounded-2xl,' +
    '#section-term2 .rounded-2xl,' +
    '.vs-card,' +
    '#p3 .p3-hero,#p3 .p3-ptile,#p3 .p3-map,' +
    '#p3 .p3-card,#p3 .p3-ucard,#p3 .p3-box,#p3 .p3-q';

  var io = new IntersectionObserver(function (list) {
    for (var i = 0; i < list.length; i++) {
      var en = list[i];
      if (!en.isIntersecting) continue;
      en.target.classList.add('rv-in');
      try { io.unobserve(en.target); } catch (e) {}
    }
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.01 });

  function show(el) {
    if (!el.classList.contains('rv')) el.classList.add('rv');
    el.classList.add('rv-in');
  }
  function mark(el) {
    if (el.classList.contains('rv') || el.classList.contains('rv-in')) return;
    el.classList.add('rv');
    io.observe(el);
  }
  /*
     أول رسم: اللي ظاهر في الشاشة بيظهر فورًا من غير وميض، واللي تحت الشاشة بيتسجّل
     عشان يظهر لما الطالب ينزل عليه. العناصر الأصغر من 24 بكسل بتتساب زي ما هي.
   */
  function scan() {
    var list;
    try { list = doc.querySelectorAll(SEL); } catch (e) { return; }
    var h = window.innerHeight || 640;
    root.classList.add('rv-on');
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (el.classList.contains('rv') || el.classList.contains('rv-in')) continue;
      var r = el.getBoundingClientRect();
      if (r.height < 24) continue;             /* عناصر صغيرة أو مخفية: سيبها زي ما هي */
      if (r.top > h * 0.9) mark(el);           /* تحت الشاشة: تتفتح لما تنزل عليها */
      else show(el);                           /* ظاهرة أصلاً: من غير أي وميض */
    }
  }

  var timer = null;
  function later() {
    if (timer) return;
    timer = setTimeout(function () { timer = null; scan(); }, 300);
  }

  function boot() {
    scan();
    if ('MutationObserver' in window) {
      try { new MutationObserver(later).observe(doc.body, { childList: true, subtree: true }); } catch (e) {}
    }
    /* شبكة أمان: أي بطاقة لسه مخفية وبقت في الشاشة تتفتح مهما حصل */
    /*
       شبكة أمان: كل ثانية بنشوف لو فيه كارت لسه مخفي وبقى في الشاشة فنظهره.
       بتقف لوحدها بعد 40 ثانية أو لما ميبقاش فيه حاجة مخفية، عشان ما تسحبش على الجهاز.
     */
    var guard = 0;
    var iv = setInterval(function () {
      guard++;
      var h = window.innerHeight || 640;
      var left = doc.querySelectorAll('.rv:not(.rv-in)');
      for (var i = 0; i < left.length; i++) {
        var r = left[i].getBoundingClientRect();
        if (r.top < h && r.bottom > 0) show(left[i]);
      }
      if (guard > 40 || !left.length) clearInterval(iv);
    }, 1000);
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
