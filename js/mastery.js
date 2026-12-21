/* =====================================================================
   مستويات الإتقان — كارت صغير على كل درس في خريطة تالتة إعدادي
   ---------------------------------------------------------------------
   إيه اللي بيعمله الملف ده؟
     • لكل درس بيقرا شغل الطالب اللي متسجل على جهازه أصلًا:
         - p3_a_<lesson>  : الأسئلة اللي جاوبها
         - p3_fin_<lesson>: نتيجة آخر مرة خلّص الدرس (right / total)
       ومش بيكتب ولا بيغيّر أي حاجة في التخزين.
     • بيحسب مستوى: لسه / مبتدئ / بيتحسن / متقن، وبيحط شيب صغير على كل صف درس
       في «خريطة المنهج»، وفوق الخريطة سطر ملخص: كام درس متقن وكام بيتحسن.
   المستويات:
     • لسه     : مفيش أي إجابة.
     • مبتدئ   : فيه إجابات، ودقّته أقل من 60٪.
     • بيتحسن  : دقّة 60٪ أو أكتر (أو 6 أسئلة من غير نتيجة درس كاملة).
     • متقن    : دقّة 85٪ أو أكتر و5 أسئلة على الأقل.
   إمتى بيتغيّر؟
     • العتبات في LEVELS تحت. أي تعديل هنا: زوّد ?v= بتاع js/mastery.js في index.html.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__ictMstLoaded) return;
  window.__ictMstLoaded = true;

  var MAP = '.p3-map';
  var LEVELS = [
    { id: 3, name: 'متقن', cls: 'mst-3' },
    { id: 2, name: 'بيتحسن', cls: 'mst-2' },
    { id: 1, name: 'مبتدئ', cls: 'mst-1' },
    { id: 0, name: 'لسه', cls: 'mst-0' }
  ];

  function read(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function answered(id) {
    var a = read('p3_a_' + id) || {};
    return Object.keys(a.tf || {}).length + Object.keys(a.mcq || {}).length;
  }
  function result(id) {
    var f = read('p3_fin_' + id);
    if (!f || typeof f.right !== 'number' || typeof f.total !== 'number' || !f.total) return null;
    return { right: f.right, total: f.total, pct: Math.round((f.right / f.total) * 100) };
  }
  /* مستوى الدرس + النسبة اللي توصله للمستوى اللي بعده */
  function level(id) {
    var n = answered(id), f = result(id);
    if (!n && !f) return { lv: 0, label: 'لسه', pct: 0, need: 'ابدأ الدرس' };
    if (f) {
      if (f.pct >= 85 && Math.max(n, f.total) >= 5) return { lv: 3, label: 'متقن ' + f.pct + '%', pct: 100 };
      if (f.pct >= 60) return { lv: 2, label: 'بيتحسن ' + f.pct + '%', pct: Math.round((f.pct - 60) / 25 * 100) };
      return { lv: 1, label: 'مبتدئ ' + f.pct + '%', pct: Math.round(f.pct / 60 * 100) };
    }
    if (n >= 6) return { lv: 2, label: 'بيتحسن', pct: 60 };
    return { lv: 1, label: 'مبتدئ', pct: Math.round(n / 6 * 100) };
  }

  var CSS = '' +
    '.mst-chip{display:inline-flex;align-items:center;gap:4px;font-size:10px;font-weight:900;padding:3px 8px;border-radius:99px;white-space:nowrap;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}' +
    '.mst-0{background:#f1f5f9;color:#64748b;border:1px solid #cbd5e1}' +
    '.mst-1{background:#dbeafe;color:#1e40af;border:1px solid #93c5fd}' +
    '.mst-2{background:#fef3c7;color:#92400e;border:1px solid #fcd34d}' +
    '.mst-3{background:#dcfce7;color:#166534;border:1px solid #86efac}' +
    '.mst-bar{display:block;height:4px;border-radius:99px;background:#e2e8f0;margin-top:4px;overflow:hidden}' +
    '.mst-bar i{display:block;height:100%;background:#0d9488}' +
    '.mst-sum{margin:0 0 12px;padding:10px 14px;border-radius:14px;background:#f0fdfa;border:1px solid #99f6e4;color:#0f766e;font-size:12px;font-weight:800;display:flex;gap:10px;flex-wrap:wrap;align-items:center}' +
    '.mst-sum b{font-size:13px}' +
    'html.dark .mst-sum{background:#0f172a;border-color:#134e4a;color:#5eead4}' +
    'html.dark .mst-bar{background:#334155}';

  function style() {
    if (document.getElementById('ict-mst-style')) return;
    var s = document.createElement('style');
    s.id = 'ict-mst-style'; s.textContent = CSS; document.head.appendChild(s);
  }

  /* بيركّب الشيب على كل صف درس + سطر الملخص فوق الخريطة */
  function paint() {
    var map = document.querySelector(MAP);
    if (!map) return;
    style();
    var rows = map.querySelectorAll('a[href^="#prep3/"]');
    var counts = { 0: 0, 1: 0, 2: 0, 3: 0 }, total = 0;
    for (var i = 0; i < rows.length; i++) {
      var a = rows[i];
      var id = (a.getAttribute('href') || '').replace('#prep3/', '');
      if (!id) continue;
      var L = level(id);
      counts[L.lv]++; total++;
      var chip = a.querySelector('.mst-chip');
      if (!chip) {
        chip = document.createElement('span');
        chip.className = 'mst-chip';
        a.appendChild(chip);
      }
      var want = 'mst-chip ' + LEVELS.filter(function (x) { return x.id === L.lv; })[0].cls;
      if (chip.className !== want) chip.className = want;
      if (chip.textContent !== L.label) chip.textContent = L.label;
      if (chip.getAttribute('title') !== L.label) chip.setAttribute('title', L.label);
    }
    if (!total) return;
    var sig = counts[0] + '|' + counts[1] + '|' + counts[2] + '|' + counts[3] + '|' + total;
    var sum = document.getElementById('ict-mst-sum');
    if (!sum) {
      sum = document.createElement('div');
      sum.id = 'ict-mst-sum';
      sum.className = 'mst-sum';
      map.parentNode.insertBefore(sum, map);
    }
    if (sum.getAttribute('data-sig') === sig) return;
    sum.setAttribute('data-sig', sig);
    var mastered = counts[3], improving = counts[2];
    sum.innerHTML = '<b>مستوى إتقانك</b>' +
      '<span>متقن: ' + mastered + ' من ' + total + '</span>' +
      '<span>بيتحسن: ' + improving + '</span>' +
      '<span>مبتدئ: ' + counts[1] + '</span>' +
      '<span style="opacity:.75">لسه: ' + counts[0] + '</span>';
  }

  function boot() {
    paint();
    try {
      var mo = new MutationObserver(function () { clearTimeout(window.__ictMstT); window.__ictMstT = setTimeout(paint, 300); });
      mo.observe(document.body, { childList: true, subtree: true });
    } catch (e) { }
    setInterval(paint, 3000);
    window.addEventListener('hashchange', function () { setTimeout(paint, 500); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.ictMastery = { level: level, refresh: paint };
})();
