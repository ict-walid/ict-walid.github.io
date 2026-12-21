/* فهرس تنقّل داخل صفحة الدرس الطويلة: قايمة أقسام في أول الدرس بتوديك للقسم بضغطة.
   مفيش أي محتوى بيتخفي: الفهرس زايد فوق المحتوى، ولو الدرس قصير أو ملهوش عناوين مش بيظهر. */
(function () {
  'use strict';
  if (window.__lessonTocLoaded) return;
  window.__lessonTocLoaded = true;

  /*
     AREA = الحاوية اللي فيها محتوى الدرس، CARD = الـ id بتاع كارت الفهرس.
     لو غيّرت اسم الحاوية في صفحة الدرس، لازم يتغيّر هنا كمان.
   */
  var AREA = '#lesson-content-area';
  var CARD = 'lesson-toc';
  var lastSig = '';
  var observer = null;

  function slug(t, i) { return 'ltoc-' + i; }

  /*
     بيلمّ عناوين الدرس (h2 وh3) اللي طولها 4 حروف على الأقل — العناوين الأقصر بتتجاهل
     عشان ماتزحمش الفهرس بعناوين فرعية صغيرة.
   */
  function collect(area) {
    var heads = [];
    Array.prototype.forEach.call(area.querySelectorAll('h2, h3'), function (h) {
      var t = (h.textContent || '').replace(/\s+/g, ' ').trim();
      if (!t || t.length < 4) return;
      heads.push({el: h, tag: h.tagName.toLowerCase(), txt: t});
    });
    return heads;
  }

  function build() {
    var area = document.querySelector(AREA);
    if (!area) return;
    var heads = collect(area);
    var sig = heads.map(function (h) { return h.tag + h.txt; }).join('|');
    var existing = document.getElementById(CARD);
    /*
       لو الدرس فيه أقل من 3 عناوين، مفيش فهرس خالص — الدروس القصيرة ماتحتاجش.
       الشرط ده اللي بيمنع كارت فاضي يظهر فوق الدروس القصيرة.
     */
    if (heads.length < 3) { if (existing) existing.remove(); lastSig = sig; return; }
    if (existing && sig === lastSig) return;
    if (existing) existing.remove();

    var rows = '';
    var n2 = 0, n3 = 0;
    heads.forEach(function (h, i) {
      var id = slug(h.txt, i);
      if (!h.el.id) h.el.id = id;
      var target = h.el.id || id;
      var label;
      if (h.tag === 'h2') { n2++; n3 = 0; label = n2 + '. ' + h.txt; }
      else { n3++; label = (n2 ? n2 + '.' : '') + n3 + ' ' + h.txt; }
      rows += '<li class="' + (h.tag === 'h2' ? 'font-extrabold' : 'font-bold pr-4 text-[13px]') + '">' +
        '<a href="#' + target + '" data-toc="' + target + '" class="block py-1.5 px-2 rounded-lg hover:bg-sky-50 dark:hover:bg-slate-700 text-sky-800 dark:text-sky-300">' +
        label.replace(/</g, '&lt;') + '</a></li>';
    });

    var card = document.createElement('div');
    card.id = CARD;
    card.className = 'rounded-2xl border border-sky-200 dark:border-sky-800 bg-sky-50/70 dark:bg-sky-950/30 p-3 sm:p-4 mb-4';
    card.innerHTML =
      '<div class="flex items-center justify-between gap-2">' +
        '<div class="text-sm sm:text-base font-extrabold text-sky-900 dark:text-sky-200">📑 فهرس الدرس</div>' +
        '<button type="button" id="lesson-toc-toggle" class="px-3 py-1 rounded-lg bg-white dark:bg-slate-800 border border-sky-300 dark:border-sky-700 text-xs font-extrabold text-sky-800 dark:text-sky-200">إظهار</button>' +
      '</div>' +
      '<ul id="lesson-toc-list" class="mt-2 space-y-0.5 list-none hidden">' + rows + '</ul>';

    area.insertBefore(card, area.firstChild);

    var btn = card.querySelector('#lesson-toc-toggle');
    var list = card.querySelector('#lesson-toc-list');
    btn.addEventListener('click', function () {
      var open = !list.classList.contains('hidden');
      list.classList.toggle('hidden', open);
      btn.textContent = open ? 'إظهار' : 'إخفاء';
    });
    list.addEventListener('click', function (ev) {
      var a = ev.target.closest('[data-toc]');
      if (!a) return;
      ev.preventDefault();
      var el = document.getElementById(a.getAttribute('data-toc'));
      if (!el) return;
      el.scrollIntoView({behavior: 'smooth', block: 'start'});
      el.style.transition = 'background-color .4s';
      var old = el.style.backgroundColor;
      el.style.backgroundColor = 'rgba(186,230,253,.55)';
      setTimeout(function () { el.style.backgroundColor = old || ''; }, 1200);
    });

    lastSig = sig;
  }

  function watch() {
    var area = document.querySelector(AREA);
    if (area && observer) { try { observer.disconnect(); } catch (e) {} }
    if (area && window.MutationObserver) {
      observer = new MutationObserver(function () { setTimeout(build, 80); });
      observer.observe(area, {childList: true, subtree: false});
    }
  }

  var tick = null;
  /*
     بتبني الفهرس وتراقب تغيّر محتوى الدرس، وبتعيد البناء كل 1.5 ثانية كشبكة أمان
     (الدرس بيتغيّر من غير ما الصفحة تعمل reload لما الطالب ينقّل بين الدروس).
   */
  function loop() {
    build();
    watch();
    if (!tick) tick = setInterval(function () { build(); }, 1500);
  }

  window.addEventListener('hashchange', function () { setTimeout(loop, 400); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(loop, 900); });
  else setTimeout(loop, 900);
})();
