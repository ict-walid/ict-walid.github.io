/* =====================================================================
   تصحيح المقالي بالمعنى (موديل جوجل) — طبقة فوق التصحيح المحلي.
   ---------------------------------------------------------------------
   قبل ما examFinish يحسب النتيجة، بنبعت كل إجابات المقالي في طلب واحد
   للسيرفر (action: essayai)، والسيرفر بيرد بدرجة كل سؤال.
   لو السيرفر رد، الدرجات دي هي اللي بتتحسب؛ ولو فشل أو اتأخر أو المفتاح
   مش متظبط، الكود بيكمل بالتصحيح المحلي عادي من غير ما الطالب يشوف خطأ.
   الملف ده مش بيلمس أي بيانات طالب: بيبعت السؤال والإجابة بس.
   ===================================================================== */
(function () {
  var orig = window.examFinish;
  var TIMEOUT_MS = 25000;

  function essayItems(u) {
    var ex = window.__t1ex && window.__t1ex[u];
    if (!ex || !ex.list) return [];
    var out = [];
    ex.list.forEach(function (it, i) {
      if (!it || it.type !== 'essay') return;
      var ta = document.getElementById(it.id + '-ta');
      var v = ta ? ta.value : ((ex.ans && ex.ans[i]) || '');
      v = String(v || '');
      if (v.trim().length < 3) return;
      var q = (it.x && (it.x.q || it.x.question)) || '';
      out.push({ lid: String(it.lid || ''), i: (typeof it.i === 'number' ? it.i : -1), text: v.slice(0, 1500), q: String(q).slice(0, 300) });
    });
    return out;
  }

  function tokenP() {
    try {
      var cs = window.cloudStore;
      if (cs && cs.auth && cs.auth.currentUser) return cs.auth.currentUser.getIdToken();
    } catch (e) {}
    return Promise.resolve('');
  }

  function askAI(items) {
    var url = String(window.SERVER_URL || '').replace(/\/+$/, '');
    if (!url || !items.length) return Promise.resolve(null);
    return tokenP().then(function (tk) {
      if (!tk) return null;
      var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
      var t = setTimeout(function () { try { if (ctrl) ctrl.abort(); } catch (e) {} }, TIMEOUT_MS);
      return fetch(url, {
        method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify({ action: 'essayai', token: tk, dev: (window.aDevId && window.aDevId()) || 'web', items: items }),
        redirect: 'follow', signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) { clearTimeout(t); return r.json(); })
        .then(function (j) { return (j && j.ok && j.scores) ? j.scores : null; })
        .catch(function () { clearTimeout(t); return null; });
    }).catch(function () { return null; });
  }

  function install(orig) {
  window.examFinish = function (u) {
    var args = arguments, self = this;
    var items = [];
    try { items = essayItems(u); } catch (e) {}
    if (!items.length) return orig.apply(self, args);
    return askAI(items).then(function (scores) {
      if (scores) {
        window.__AI_ESSAY = window.__AI_ESSAY || {};
        Object.keys(scores).forEach(function (k) { window.__AI_ESSAY[k] = scores[k]; });
      }
      return orig.apply(self, args);
    }).catch(function () { return orig.apply(self, args); });
  };
  window.examFinish.__aiWrap = true;
  window.examFinish.__sg = orig.__sg;
  }
  /* examFinish بيتعرّف في data/t1-exams.v3.js اللي بيتحمّل بعدنا، فبنستنى لحد ما يظهر */
  var tries = 0;
  (function wait() {
    var f = window.examFinish;
    if (typeof f === 'function' && !f.__aiWrap) { install(f); return; }
    if (++tries < 60) setTimeout(wait, 300);
  })();
})();
