/* سهم قائمة الدروس: يقفل ويفتح القائمة الجانبية عشان يستغل المساحة.
   شغال على الترم الأول، الترم التاني، وقسم تالتة إعدادي.
   على الموبايل القائمة تبدأ مقفولة، وعلى الكمبيوتر تبدأ مفتوحة،
   والاختيار اللي المستخدم يعمله بيتحفظ على جهازه. */
(function () {
  'use strict';
  if (window.__sideCollapseLoaded) return;
  window.__sideCollapseLoaded = true;

  /*
     KEY = مكان حفظ اختيار الطالب على جهازه، MOBILE = أقل عرض شاشة يعتبر كمبيوتر (1024 بكسل).
     لو غيّرت الرقم ده، الموبايل هيعتبر نفسه كمبيوتر والقائمة هتبقى مزعجة.
   */
  var KEY = 'ict-side-collapsed-v1';
  var MOBILE = 1024;

  function saved() {
    try {
      var v = localStorage.getItem(KEY);
      return v === null ? null : v === '1';
    } catch (e) { return null; }
  }

  /*
     بتقفل/تفتح القائمة، وبتحدّث السهم وaria-expanded للقارئ الصوتي.
     على الموبايل القائمة بتتساب مفتوحة دايمًا لأنها تحت المحتوى مش جانبه.
   */
  function set(collapsed, remember) {
    /* على الموبايل القائمة بتفضل مفتوحة: هي تحت المحتوى مش جانبه، فمفيش حاجة تتقفل */
    if (collapsed && window.innerWidth < MOBILE) collapsed = false;
    document.body.classList.toggle('side-collapsed', !!collapsed);
    if (remember) { try { localStorage.setItem(KEY, collapsed ? '1' : '0'); } catch (e) {} }
    document.querySelectorAll('.side-toggle').forEach(function (b) {
      b.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
      b.textContent = collapsed ? '›' : '‹';
      b.title = collapsed ? 'افتح قائمة الدروس' : 'اقفل قائمة الدروس';
      b.setAttribute('aria-label', b.title);
    });
    refreshOpen();
  }

  function collapsed() {
    return document.body.classList.contains('side-collapsed');
  }

  /* الزر العائم يظهر بس لو في قائمة موجودة في الصفحة الحالية */
  function refreshOpen() {
    var btn = document.getElementById('side-open-btn');
    if (!btn) return;
    var anyVisible = false;
    document.querySelectorAll('[data-side-panel]').forEach(function (p) {
      /* بنشوف الحاوية مش القائمة نفسها، لأن القائمة بتكون مخفية وقت ما تكون مقفولة */
      var host = p.parentElement;
      if (host && host.offsetParent !== null) anyVisible = true;
    });
    document.body.classList.toggle('has-side', anyVisible);
  }

  function tagSidebar(el) {
    if (!el) return;
    if (el.hasAttribute('data-side-panel')) {
      /* القائمة بتترسم من جديد فبنرجّع الزر لو اتمسح */
      if (!el.querySelector(':scope > .side-toggle')) addButton(el);
      return;
    }
    el.setAttribute('data-side-panel', '');
    var grid = el.parentElement;
    if (grid) {
      grid.setAttribute('data-side-grid', '');
      Array.prototype.forEach.call(grid.children, function (c) {
        if (c !== el) c.setAttribute('data-side-content', '');
      });
    }
    addButton(el);
  }

  function addButton(el) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'side-toggle';
    btn.setAttribute('aria-expanded', 'true');
    btn.textContent = '‹';
    btn.title = 'اقفل قائمة الدروس';
    btn.setAttribute('aria-label', 'اقفل قائمة الدروس');
    btn.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      set(!collapsed(), true);
    });
    el.insertBefore(btn, el.firstChild);
    set(document.body.classList.contains('side-collapsed'), false);
  }

  /*
     بتدوّر على القوائم الجانبية في الترم الأول والتاني وتالتة إعدادي وبتضيف لها السهم.
     بتتنادى كل ما الصفحة ترسم حاجة جديدة (MutationObserver تحت).
   */
  function scan() {
    tagSidebar(document.getElementById('lessons-sidebar'));
    var t2 = document.getElementById('section-term2');
    if (t2) {
      var a = t2.querySelector('aside');
      if (a) tagSidebar(a);
    }
    var p3 = document.getElementById('p3');
    if (p3) {
      var s = p3.querySelector('.p3-side');
      if (s) tagSidebar(s);
    }
    refreshOpen();
  }

  function ensureOpenButton() {
    if (document.getElementById('side-open-btn')) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.id = 'side-open-btn';
    b.className = 'side-open';
    b.innerHTML = '‹ قائمة الدروس';
    b.setAttribute('aria-label', 'افتح قائمة الدروس');
    b.addEventListener('click', function () { set(false, true); });
    document.body.appendChild(b);
  }

  /*
     أول تشغيل: بتقرا الاختيار المحفوظ، وبتضيف زر «قائمة الدروس» العائم على الكمبيوتر.
     الافتراضي مفتوحة لو مفيش اختيار محفوظ.
   */
  function boot() {
    if (window.innerWidth >= MOBILE) ensureOpenButton();
    var s = saved();
    set(window.innerWidth < MOBILE ? false : (s === null ? false : s), false);
    window.addEventListener('resize', function () { if (window.innerWidth < MOBILE) set(false, false); });
    scan();
    var t = null;
    var mo = new MutationObserver(function () {
      clearTimeout(t);
      t = setTimeout(scan, 120);
    });
    mo.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
