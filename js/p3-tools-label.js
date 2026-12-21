/* اسم الدرس كامل فوق اختيار الدرس في أدوات المراجعة (الليستة بتقطع الاسم الطويل) */
(function () {
  if (window.__p3lblLoaded) return;
  window.__p3lblLoaded = true;

  /*
     ستايل السطر اللي بيعرض اسم الدرس كامل فوق ليستة اختيار الدرس.
     لو عايز تغيّر لون الاسم أو حجمه، ده المكان (والوضع الغامق في السطر اللي بعده).
   */
  function style() {
    if (document.getElementById('p3lbl-style')) return;
    var s = document.createElement('style');
    s.id = 'p3lbl-style';
    s.textContent = '.p3t-lessonname{display:block;text-align:center;font-weight:800;font-size:13px;line-height:1.7;margin:2px 0 4px;color:#0f766e;padding:0 6px}' +
      '.dark .p3t-lessonname{color:#5eead4}';
    document.head.appendChild(s);
  }

  /*
     بيرسم/بيحدّث سطر اسم الدرس من الاختيار الحالي في الليستة.
     الاسم بياخده من data-title لو موجود، وإلا من نص الاختيار نفسه.
   */
  function upd() {
    var t = document.getElementById('p3t-tools');
    if (!t) return;
    var sel = t.querySelector('.p3t-sel');
    if (!sel) return;
    style();
    var host = t.querySelector('.p3t-lessonname');
    if (!host) {
      host = document.createElement('div');
      host.className = 'p3t-lessonname';
      sel.parentNode.insertBefore(host, sel);
      sel.addEventListener('change', upd);
      sel.addEventListener('input', upd);
    }
    var o = sel.options[sel.selectedIndex];
    var txt = o ? (o.getAttribute('data-title') || o.text) : '';
    if (host.textContent !== txt) host.textContent = txt;
  }

  /*
     أي تغيير في الصفحة بيستنى 120 مللي ثانية قبل ما نحدّث، عشان مايتكررش
     مئات المرات مع كل رسمة (ده اللي كان بيبطّأ القسم).
   */
  var tmr = null;
  function poke() { clearTimeout(tmr); tmr = setTimeout(upd, 120); }

  function boot() {
    upd();
    var mo = new MutationObserver(poke);
    mo.observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
