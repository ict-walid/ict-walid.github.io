/* =====================================================================
   قاعدة الكلمات في الإجابات المقالية — مشتركة بين تانية بكالوريا وتالتة إعدادي
   ---------------------------------------------------------------------
   الإجابة المقالية تتحسب بس لو فيها ١٠ كلمات حقيقية مختلفة على الأقل:
   - الرموز (.. / ؟! / ---) مش كلمات.
   - الأرقام لوحدها مش كلمات، والرقم اللي جوه كلمة بيتشال (HTML5 = html).
   - الحرف الواحد المكرر (ااااا / ....) مش كلمة.
   - الكلمة المتكررة بتتحسب مرة واحدة (test test test = كلمة واحدة).
   نفس القاعدة بالحرف في السيرفر (realWordList_ جوه Apps Script)، فأي تعديل
   هنا لازم يتعمل هناك كمان، وإلا المتصفح والسيرفر هيختلفوا.
   ===================================================================== */
(function () {
  'use strict';
  /*
     أقل عدد كلمات حقيقية مختلفة تتحسب بيه الإجابة المقالية: 10 كلمات.
     لو غيّرت الرقم هنا، لازم يتغيّر في السيرفر (Apps Script) كمان، وإلا المتصفح
     هيسمح والسيرفر هيرفض.
   */
  var MIN = 10;

  /* توحيد الحروف: نشيل التشكيل والتطويل، نوحّد الألف/الياء/الهاء، والأرقام العربي */
  function norm(s) {
    return String(s == null ? '' : s)
      .replace(/[\u064B-\u065F\u0670\u0653-\u0656\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); })
      .toLowerCase()
      .replace(/[^\u0621-\u064Aa-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /* الكلمات الحقيقية المختلفة بس */
  function words(text) {
    var out = [], seen = {};
    var n = norm(text);
    if (!n) return out;
    n.split(' ').forEach(function (w) {
      if (!w) return;
      w = w.replace(/[0-9]/g, '');
      if (w.length < 2) return;
      if (!/[a-z\u0621-\u064a]/.test(w)) return;
      if (/^(.)\1+$/.test(w)) return;
      if (seen[w]) return;
      seen[w] = 1;
      out.push(w);
    });
    return out;
  }

  /*
     الدالة اللي كل حاجة بتنادي عليها: ictRealWords(text) ⇒ {ok, count, min, words}.
     ok=true معناها إن الطالب كتب إجابة كفاية والاختيار بيتحسب.
   */
  function check(text) {
    var list = words(text);
    return { count: list.length, ok: list.length >= MIN, min: MIN, words: list };
  }

  window.ICT_MIN_WORDS = MIN;
  window.ictRealWords = check;            /* ictRealWords(text) => {ok, count, min, words} */
  window.ictRealWordList = words;
})();
