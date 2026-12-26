/* إجابات الأسئلة الاختيارية: الطالب يختار ويغيّر براحته، ولا تُحتسب الإجابة إلا بعد تسليم الدرس */
(function () {
  var st = document.createElement('style'); st.id = 'ict-polish2';
  st.textContent = 'html{scroll-behavior:smooth;-webkit-tap-highlight-color:transparent}' +
    'button:focus-visible,a:focus-visible,summary:focus-visible,[role=button]:focus-visible{outline:3px solid #60a5fa !important;outline-offset:2px}' +
    'button,a,summary{transition:background-color .15s,border-color .15s,box-shadow .15s,transform .1s}' +
    'button:not(:disabled):active{transform:scale(.98)}' +
    'button[data-opt]{min-height:2.75rem}' +
    '@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}button,a,summary{transition:none}}';
  document.head.appendChild(st);
})();

document.addEventListener('click',function(ev){var b=ev.target.closest&&ev.target.closest('button');if(!b)return;var m=(b.getAttribute('onclick')||'').match(/getElementById\('([^']+)'\)\.classList\.toggle\('hidden'\)/);if(!m)return;var t=document.getElementById(m[1]);if(!t)return;var x=b.textContent.trim();if(b.dataset.ictShow===undefined){if(x.indexOf('اعرض الإجابة')!==0)return;b.dataset.ictShow=x}b.textContent=t.classList.contains('hidden')?b.dataset.ictShow:'إخفاء الإجابة'});

/* الترم التاني: زرار واضح «اعرض/إخفاء الإجابة» على بلوكات الإجابة القابلة للفتح */
/* Term 2: visible show/hide label on expandable answer blocks */
(function(){var S='display:inline-block;flex:none;margin-inline-start:.75rem;padding:.375rem .875rem;border-radius:.75rem;background:#f59e0b;color:#020617;font-size:.75rem;font-weight:800;white-space:nowrap';var SHOW='اعرض الإجابة النموذجية',HIDE='إخفاء الإجابة';function lab(d){var l=d.querySelector(':scope>summary>.ict-t2lbl');if(l)l.textContent=d.open?HIDE:SHOW}function dec(r){(r||document).querySelectorAll('details.border-amber-300:not([data-ictl])').forEach(function(d){var s=d.querySelector(':scope>summary');if(!s)return;d.dataset.ictl='1';s.style.cssText+=';display:flex;align-items:center;justify-content:space-between;gap:.5rem';var b=document.createElement('span');b.className='ict-t2lbl';b.style.cssText=S;s.appendChild(b);lab(d)})}document.addEventListener('toggle',function(e){if(e.target&&e.target.matches&&e.target.matches('details[data-ictl]'))lab(e.target)},true);new MutationObserver(function(){dec()}).observe(document.documentElement,{childList:true,subtree:true});dec()})();

/* بوابة "اعرض الإجابة النموذجية" للمقالي: اكتب إجابتك أولًا وإلا تظهر "يرجى كتابة إجابتك" */
document.addEventListener('click', function (ev) {
  var b = ev.target && ev.target.closest && ev.target.closest('button');
  if (!b) return;
  var m = (b.getAttribute('onclick') || '').match(/getElementById\('([^']+)'\)\.classList\.toggle\('hidden'\)/);
  if (!m) return;
  var id = m[1], ta = document.getElementById(id + '-eta');
  if (!ta) return;
  var ans = document.getElementById(id);
  if (!ans || !ans.classList.contains('hidden')) { var w0 = document.getElementById(id + '-need'); if (w0) w0.remove(); return; }
  if (typeof t1Terms === 'function' ? t1Terms(ta.value || '').length < 3 : !(ta.value || '').trim()) {
    ev.stopPropagation(); ev.preventDefault();
    if (!document.getElementById(id + '-need')) {
      var warn = document.createElement('div'); warn.id = id + '-need';
      warn.className = 'p-2.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-300 dark:border-red-700 text-red-900 dark:text-red-200 text-xs font-extrabold';
      warn.textContent = 'يرجى كتابة إجابتك';
      b.parentNode.appendChild(warn);
    }
    ta.focus();
  } else { var w1 = document.getElementById(id + '-need'); if (w1) w1.remove(); }
}, true);

/* ===== بوابة تسليم الاختبار النهائي (بتلفّ gradeFinalExam) =====
   - فيه سؤال مش متجاوب: مفيش تسليم خالص، وبتظهر رسالة بعدد اللي جاوبته.
   - كله متجاوب: بيظهر «متأكد انك عايز تسلم؟» وبعد التأكيد بيتم التسليم. */
/* ===== Final exam submit gate (wraps 3-app.v6.js gradeFinalExam) =====
   - Unanswered questions: hard block, no submit path shown.
   - All answered: show "متأكد انك عايز تسلم؟" confirm; confirm calls gradeFinalExam(true) -> original. */
(function () {
  function wrapFinalExam() {
    if (typeof window.gradeFinalExam !== 'function') return false;
    if (window.gradeFinalExam.__answerLockWrapped) return true;
    var orig = window.gradeFinalExam;
    var wrapped = function (forceSubmit) {
      var answered = (typeof appState !== 'undefined' && appState.examAnswers) ? Object.keys(appState.examAnswers).length : 0;
      var total = (typeof FINAL_EXAM_QUESTIONS !== 'undefined' && FINAL_EXAM_QUESTIONS.length) ? FINAL_EXAM_QUESTIONS.length : 20;
      if (forceSubmit) return orig(true);
      var box = document.getElementById('exam-warning-box');
      var txt = document.getElementById('exam-warning-text');
      var confirmBtn = document.getElementById('exam-warning-confirm');
      if (answered < total) {
        if (txt) txt.textContent = 'لا يمكن تسليم الامتحان قبل الإجابة على جميع الأسئلة — أجبت عن ' + answered + ' من أصل ' + total + ' سؤالًا. راجع الأسئلة المتبقية وأجب عنها أولًا.';
        if (confirmBtn) confirmBtn.classList.add('hidden');
        if (box) box.classList.remove('hidden');
        return;
      }
      if (txt) txt.textContent = 'أجبت عن كل الأسئلة (' + total + ' من ' + total + '). متأكد انك عايز تسلم؟';
      if (confirmBtn) confirmBtn.classList.remove('hidden');
      if (box) box.classList.remove('hidden');
      return;
    };
    wrapped.__answerLockWrapped = true;
    window.gradeFinalExam = wrapped;
    return true;
  }
  if (!wrapFinalExam()) {
    var tries = 0;
    var t = setInterval(function () {
      tries++;
      if (wrapFinalExam() || tries > 40) clearInterval(t);
    }, 250);
  }
})();

/* ===== زرار «تسليم الاختبار للتصحيح» في شامل 1-4 =====
   النص بيقول إن التسليم مش ممكن قبل الإجابة على كل الأسئلة، فالزرار يتقفل فعليًا
   لحد ما الأسئلة تتجاوب. نفس شرط examFinish بالظبط. */
(function () {
  function missing(u) {
    var ex = window.__t1ex && window.__t1ex[u];
    if (!ex || !ex.list || !ex.list.length) return null;
    if (ex.finished) return [];
    var out = [], i;
    for (i = 0; i < ex.list.length; i++) {
      var it = ex.list[i];
      if (it.type === 'mcq') { if (!(ex.picks && ex.picks[i] !== undefined)) out.push(i + 1); }
      else {
        var ta = document.getElementById(it.id + '-ta');
        var v = ta ? String(ta.value || '') : String((ex.ans && ex.ans[i]) || '');
        /* نفس قاعدة السيرفر: ١٠ كلمات حقيقية مختلفة على الأقل (مش رموز ولا أرقام ولا كلمة مكررة) */
        var ok = (typeof window.ictRealWords === 'function') ? window.ictRealWords(v).ok : (String(v || '').trim().split(/\s+/).length >= 10);
        if (!ok) out.push(i + 1);
      }
    }
    return out;
  }
  function sync() {
    var btns = document.querySelectorAll('button[onclick^="examFinish("]');
    for (var k = 0; k < btns.length; k++) {
      var el = btns[k];
      var m = /examFinish\('([^']+)'\)/.exec(el.getAttribute('onclick') || '');
      if (!m) continue;
      var missList = missing(m[1]);
      if (!missList) continue;
      el.disabled = missList.length > 0;
      el.title = missList.length > 0 ? ('فاضل ' + missList.length + ' سؤال — أرقامهم: ' + missList.join('، ')) : '';
      var gm = document.getElementById('ex-finish-msg-' + m[1]);
      if (gm) {
        if (gm.dataset.ictBase === undefined) gm.dataset.ictBase = gm.textContent;
        gm.textContent = missList.length > 0
          ? ('فاضل ' + missList.length + ' سؤال — أرقامهم: ' + missList.join('، ') + '. كل سؤال مقالي لازم ١٠ كلمات حقيقية مختلفة على الأقل — من غير تكرار لنفس الجملة أو كلام حشو.')
          : gm.dataset.ictBase;
      }
    }
  }
  document.addEventListener('click', function () { setTimeout(sync, 60); }, true);
  document.addEventListener('input', function () { setTimeout(sync, 60); }, true);
  document.addEventListener('change', function () { setTimeout(sync, 60); }, true);
  setInterval(sync, 1500);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', sync); else sync();
})();

/* ===== تلميح: الاختبارات الشاملة جوه تبويب «2. الاختبار النهائي التشخيصي» ===== */
(function () {
  var done = false;
  function addHint() {
    if (done) return;
    var pr = document.getElementById('section-practice');
    if (!pr) return;
    var tab = pr.querySelector('button[onclick*="switchPracticeSubTab"]');
    if (!tab) return;
    var host = tab.parentNode && tab.parentNode.parentNode ? tab.parentNode.parentNode : tab.parentNode;
    if (!host || host.querySelector('.p3-practice-hint')) { done = true; return; }
    var d = document.createElement('div');
    d.className = 'p3-practice-hint mb-3 px-3.5 py-2.5 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-300 dark:border-teal-700 text-[11px] sm:text-xs font-extrabold text-teal-900 dark:text-teal-200';
    d.textContent = 'الاختبارات الشاملة (شامل 1-4 واختبار الترم) في التبويب التاني «2. الاختبار النهائي التشخيصي» تحت.';
    host.insertBefore(d, host.firstChild);
    done = true;
  }
  new MutationObserver(addHint).observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addHint); else addHint();
})();

/* ===== الأسئلة المتدرجة (الترم التاني): تتقفل بعد أول إجابة زي الدروس =====
   كانت بتسمح للطالب يضغط على اختيار تاني بعد ما يشوف الصح أو الغلط،
   فكان بيوصل للإجابة الصح بالتجربة. دلوقتي أول اختيار بيتقفل عليه. */
(function () {
  var done = {};
  function optsOf(qId) {
    var out = [], i = 0, b;
    while ((b = document.getElementById('gq-' + qId + '-opt-' + i))) { out.push(b); i++; }
    return out;
  }
  function lock(qId) {
    var list = optsOf(qId);
    if (!list.length) return;
    list.forEach(function (b) {
      b.disabled = true;
      b.style.cursor = 'default';
      b.classList.remove('hover:border-blue-500');
    });
    var fb = document.getElementById('gq-fb-' + qId);
    var card = fb && fb.parentNode;
    if (card && !card.querySelector('.gq-lock-note')) {
      var d = document.createElement('div');
      d.className = 'gq-lock-note text-[11px] font-extrabold text-slate-500 dark:text-slate-400';
      d.textContent = 'الإجابة اتقفلت بعد ما جاوبت — زي الدروس.';
      card.appendChild(d);
    }
  }
  function apply() {
    Object.keys(done).forEach(function (qId) {
      var list = optsOf(qId);
      if (!list.length) return;
      var fb = document.getElementById('gq-fb-' + qId);
      if (fb && fb.classList.contains('hidden') && typeof window.answerGradedQuestion === 'function') {
        window.answerGradedQuestion(qId, done[qId]);
      }
      lock(qId);
    });
  }
  /* القفل بيحصل بعد ما التصحيح ينجح بس. لو السيرفر مارضيش، الإجابة تفضل مفتوحة
     والطالب يقدر يحاول تاني — القفل من غير تصحيح كان بيخسّر الطالب السؤال. */
  function gradedOk(qId) {
    var fb = document.getElementById('gq-fb-' + qId);
    if (!fb || fb.classList.contains('hidden')) return false;
    var t = String(fb.textContent || '');
    if (/مش قادر|تعذر|خطأ داخلي/.test(t)) return false;
    return true;
  }
  function unlock(qId) {
    optsOf(qId).forEach(function (b) { b.disabled = false; b.style.cursor = ''; });
    var fb = document.getElementById('gq-fb-' + qId);
    var card = fb && fb.parentNode;
    var note = card && card.querySelector('.gq-lock-note');
    if (note) note.remove();
  }
  document.addEventListener('click', function (ev) {
    var b = ev.target && ev.target.closest && ev.target.closest('button[id^="gq-"]');
    if (!b) return;
    var m = /^gq-(.+)-opt-(\d+)$/.exec(b.id);
    if (!m) return;
    var qId = m[1], idx = Number(m[2]);
    if (done[qId] !== undefined) { ev.preventDefault(); ev.stopImmediatePropagation(); return; }
    if (b.disabled) return;
    setTimeout(function () {
      done[qId] = idx;
      if (gradedOk(qId)) { lock(qId); return; }
      /* لسه مفيش تصحيح: بنستنى نتيجة السيرفر قبل ما نقفل */
      var tries = 0;
      var iv = setInterval(function () {
        tries++;
        if (gradedOk(qId)) { clearInterval(iv); lock(qId); return; }
        if (tries > 12) { clearInterval(iv); unlock(qId); }
      }, 500);
    }, 0);
  }, true);
  var list = document.getElementById('graded-questions-list');
  if (list && typeof MutationObserver !== 'undefined') {
    new MutationObserver(function () { setTimeout(apply, 30); }).observe(list, { childList: true });
  }
})();
