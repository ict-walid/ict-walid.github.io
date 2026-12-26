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
  /* حشو: كلمات مش إجابة حقيقية لوحدها */
  var FILL = {'لا':1,'مش':1,'مفيش':1,'مافيش':1,'اعرف':1,'عارف':1,'معرفش':1,'عرفش':1,'حاجه':1,'شي':1,'ده':1,'دي':1,'كده':1,'معلش':1,'انا':1,'هو':1,'هي':1,'احنا':1,'في':1,'من':1,'علي':1,'الي':1,'او':1,'ثم':1,'بس':1,'بقي':1,'خلاص':1,'كلام':1,'فاضي':1,'عرف':1,'حل':1,'سؤال':1};

  /* إجابة مشكوك فيها: نفس الجملة متكررة أو كلام حشو. بترجع '' لو الإجابة عادية */
  function flag(text) {
    var raw = String(text == null ? '' : text);
    var n = norm(raw);
    if (!n) return '';
    var all = n.split(' ').filter(function (w) { return !!w; });
    var total = all.length;
    var uniq = words(raw);
    if (total < 10) return '';
    var sents = raw.split(/[.!?\u061F\u060C;\n\r]+/).map(function (s) { return norm(s); }).filter(function (s) { return s && s.split(' ').length >= 2; });
    var seen = {}, rep = 0, i;
    for (i = 0; i < sents.length; i++) {
      if (seen[sents[i]]) rep += sents[i].split(' ').length; else seen[sents[i]] = 1;
    }
    if (rep >= 8 && rep >= total * 0.5) return 'تكرار';
    if (total >= 20 && uniq.length / total < 0.3) return 'تكرار';
    var real = uniq.filter(function (w) { return !FILL[w]; });
    if (real.length < 4) return 'كلام فاضي';
    return '';
  }

  function check(text) {
    var list = words(text);
    var fl = flag(text);
    return { count: list.length, ok: list.length >= MIN && fl === '', min: MIN, words: list, flag: fl };
  }

  window.ICT_MIN_WORDS = MIN;
  window.ictRealWords = check;            /* ictRealWords(text) => {ok, count, min, words} */
  window.ictEssayFlag = flag;          /* ictEssayFlag(text) => '' | 'تكرار' | 'كلام فاضي' */
  window.ictRealWordList = words;
})();
