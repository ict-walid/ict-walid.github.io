/* قياس زمن كل سؤال مقالي: كم ثانية كتب فيه الطالب فعليًا، وهل لصق نصًا.
   يُخزَّن داخل نفس مستند picks الذي يكتبه التطبيق أصلًا تحت المفتاح tm:<key>،
   فلا يحتاج أي قاعدة Firebase جديدة ولا أي تعديل على بيانات الطالب الحالية. */
(function () {
  'use strict';
  if (window.__qtimeLoaded) return;
  window.__qtimeLoaded = true;

  var ST = {};
  /*
     لو الطالب ساب السؤال أكتر من 12 ثانية، الوقت ده مش بيتحسب وقت كتابة.
     يعني 12000 = 12 ثانية. لو عايزه أدق (5 ثواني مثلًا) خليه 5000.
   */
  var IDLE = 12000;

  function keyOf(el) {
    var id = (el && el.id) || '';
    if (/-eta$/.test(id)) return id.replace(/-eta$/, '');
    if (/-ta$/.test(id)) return id.replace(/-ta$/, '');
    return '';
  }
  function rec(k) {
    if (!ST[k]) ST[k] = { first: 0, last: 0, active: 0, chars: 0, paste: 0 };
    return ST[k];
  }
  /*
     بنحفظ الزمن جوه نفس مستند picks اللي التطبيق بيكتبه أصلًا، تحت مفتاح tm:<key>.
     الرقم اللي بيتحفظ: ms (ثواني الكتابة الفعلية)، chars (عدد الحروف)، paste (عدد مرات اللصق).
     المصحح في لوحة المعلم بيقرا الأرقام دي عشان يعلّم على الإجابة اللي اتلصقت أو اتكتبت بسرعة.
   */
  function flush(k) {
    var st = ST[k];
    if (!st || !st.first) return;
    try {
      var a = appState.solvedAssess || (appState.solvedAssess = {});
      a['tm:' + k] = { ms: Math.round(st.active), chars: st.chars, paste: st.paste, at: Date.now() };
    } catch (e) {}
  }

  /* للمصحح: قراءة الزمن الحالي لمفتاح معين من غير انتظار الحفظ */
  /*
     دالة للمصحح: ترجّع زمن سؤال معيّن من غير ما تستنى الحفظ.
     بنستخدمها في لوحة المعلم وفي تصدير الدرجات.
   */
  window.__qtimeGet = function (k) {
    var st = ST[k];
    if (!st || !st.first) return null;
    return { ms: Math.round(st.active), chars: st.chars, paste: st.paste, at: Date.now() };
  };

  document.addEventListener('focusin', function (ev) {
    var k = keyOf(ev.target);
    if (!k) return;
    var st = rec(k);
    if (!st.first) st.first = Date.now();
    st.last = Date.now();
  }, true);

  document.addEventListener('paste', function (ev) {
    var k = keyOf(ev.target);
    if (!k) return;
    rec(k).paste += 1;
  }, true);

  document.addEventListener('input', function (ev) {
    var el = ev.target, k = keyOf(el);
    if (!k) return;
    var st = rec(k), now = Date.now();
    if (!st.first) st.first = now;
    var gap = st.last ? now - st.last : 0;
    if (gap > 0 && gap < IDLE) st.active += gap;
    st.last = now;
    st.chars = String(el.value || '').length;
    flush(k);
  }, true);
})();
