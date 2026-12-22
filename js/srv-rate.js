/* =====================================================================
   حماية من «rate» على نداءات السيرفر
   ---------------------------------------------------------------------
   السيرفر بيرد {ok:false, error:"rate"} لما الطالب يبعت كذا نداء ورا بعض
   بسرعة (مثلًا تصحيح 10 أسئلة مقالية في نفس اللحظة). الكود اللي بيستقبل
   الرد مكانش بيفرّق بين «rate» و«النت فاصل»، فكان بيقول للطالب «اتأكد من
   الاتصال بالنت» وهو متصل تمام.

   الملف ده بيعمل حاجتين على نداءات السيرفر بس (POST على SERVER_URL):
     1) بيمنع الكومة: أقصى نداءين في نفس الوقت، والباقي بيستنى دوره.
     2) لو الرد «rate» بيعيد المحاولة تلقائيًا (0.6ث، 2.4ث، 5.4ث، 9.6ث)
        قبل ما يسلّم الرد للكود الأصلي.

   أي طلب تاني (فايربيز، ملفات، صور...) بيمرّ زي ما هو من غير أي تدخّل.
   لو حصل أي خطأ جوه الملف ده، النداء بيرجع لـfetch الأصلي فورًا.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__ictSrvRate) return;
  window.__ictSrvRate = true;

  var orig = window.fetch;
  if (typeof orig !== 'function') return;

  var MAX_PAR = 4;      /* أقصى نداءات سيرفر في نفس اللحظة (كان 2، رفعناه لتقليل زمن التصحيح) */
  var RETRIES = 4;      /* عدد محاولات إعادة الإرسال لو السيرفر رد rate */
  var cur = 0, queue = [];

  function pump() {
    while (cur < MAX_PAR && queue.length) {
      var job = queue.shift();
      cur++;
      job();
    }
  }
  function isServerUrl(u) {
    var s = String(window.SERVER_URL || '').replace(/\/+$/, '');
    return !!s && String(u || '').indexOf(s) === 0;
  }
  function isPost(input, init) {
    var m = (init && init.method) || (input && input.method) || 'GET';
    return String(m).toUpperCase() === 'POST';
  }

  window.fetch = function (input, init) {
    var url = (typeof input === 'string') ? input : (input && input.url);
    try {
      if (!isServerUrl(url) || !isPost(input, init)) return orig.apply(window, arguments);
    } catch (e) {
      return orig.apply(window, arguments);
    }
    var args = arguments;
    return new Promise(function (resolve, reject) {
      queue.push(function () {
        var tries = 0;
        function attempt() {
          orig.apply(window, args).then(function (res) {
            var done = function (out) { cur--; pump(); resolve(out); };
            var fail = function () { cur--; pump(); resolve(res); };   /* مفيش json؟ نسلّم الرد زي ما هو */
            try {
              res.clone().json().then(function (j) {
                if (j && j.ok === false && String(j.error) === 'rate' && tries < RETRIES) {
                  tries++;
                  setTimeout(attempt, 600 * tries * tries);
                  return;
                }
                done(res);
              }).catch(fail);
            } catch (e) { fail(); }
          }).catch(function (e) { cur--; pump(); reject(e); });
        }
        attempt();
      });
      pump();
    });
  };
})();
