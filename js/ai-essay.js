/* =====================================================================
   تصحيح المقالي بالمعنى (موديل جوجل) — طبقة فوق التصحيح المحلي.
   ---------------------------------------------------------------------
   قبل ما الطالب يسلّم الامتحان، بنجمع إجابات المقالي كلها ونبعتهم في طلب
   واحد للسيرفر (action: essayai)، والسيرفر بيرد بدرجة كل سؤال (من الموديل).
   الدرجات دي بتتحفظ في essayGrade، فكل حسابات الدرجة بعد كده (شاشة الطالب،
   سجل الإجابات، ولوحة المعلم) بتستخدم نفس الرقم.
   لو السيرفر فشل أو اتأخر أو المفتاح مش متظبط، بنكمل بالتصحيح المحلي عادي
   من غير ما الطالب يشوف أي خطأ.
   الملف ده مش بيبعت أي بيانات طالب: السؤال والإجابة بس.
   ===================================================================== */
(function () {
  /*
     أقصى وقت نستنى فيه رد موديل التصحيح: 25000 = 25 ثانية.
     لو عدّى، بنكمل بالتصحيح المحلي من غير ما الطالب يشوف خطأ.
   */
  var TIMEOUT_MS = 25000;
  var busy = {};

  /*
     بيجمع إجابات الطالب المقالية من الصفحة (أو من المحفوظ لو الخانة مش موجودة).
     أي إجابة أقل من 3 حروف بتتجاهل، والنص بيتبعت أول 1500 حرف بس.
   */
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

  /*
     بتبعت الإجابات للسيرفر action='essayai' مع توكن الطالب.
     محتاجة الطالب يكون داخل بحساب (التوكن هو اللي بيحمي الطلب).
   */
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

  /*
     درجات الموديل بتتحفظ في window.__AI_ESSAY وبتستخدمها شاشة النتيجة ولوحة المعلم.
     لو الحساب مش عايز يعتمد على الموديل، سيبها فاضية والتصحيح المحلي هو اللي هيشتغل.
   */
  function merge(scores) {
    if (!scores) return;
    window.__AI_ESSAY = window.__AI_ESSAY || {};
    Object.keys(scores).forEach(function (k) { window.__AI_ESSAY[k] = scores[k]; });
  }

  /* نمسك ضغطة التسليم قبل ما onclick بتاعها يشتغل، نجيب الدرجات، وبعدين نكمل التسليم */
  /*
     بنمسك ضغطة «تسليم» قبل ما تشتغل، بنجيب درجات الموديل، وبعدها بنكمل التسليم.
     لو الطلب فشل أو اتأخر، التسليم بيكمل عادي — الطالب مايتعلقش أبدًا.
   */
  document.addEventListener('click', function (ev) {
    var el = ev.target && ev.target.closest ? ev.target.closest('button[onclick*="examFinish("]') : null;
    if (!el) return;
    var m = /examFinish\('([^']+)'\)/.exec(el.getAttribute('onclick') || '');
    if (!m) return;
    var u = m[1];
    if (busy[u] || el.getAttribute('data-ai-done') === '1') return;
    var items = [];
    try { items = essayItems(u); } catch (e) {}
    if (!items.length) return;
    ev.preventDefault();
    ev.stopPropagation();
    busy[u] = true;
    /* الطالب لازم يشوف إن فيه حاجة بتحصل بدل ما الزرار يبان مش شغال */
    try { if (typeof t1FinishMsg === 'function') t1FinishMsg(u, '⏳ بنجهّز تصحيح المقالي… استنى ثواني والتسليم هيكمل.'); } catch (eM) { }
    askAI(items).then(function (scores) {
      merge(scores);
      busy[u] = false;
      el.setAttribute('data-ai-done', '1');
      el.click();
    }).catch(function () {
      busy[u] = false;
      el.setAttribute('data-ai-done', '1');
      el.click();
    });
  }, true);
})();
