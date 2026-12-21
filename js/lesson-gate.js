/* بوابة اكتمال الدرس — الترم الأول
   الدرس مايتحسبش مكتمل غير لما الطالب يحل كل أسئلة التقييم اللي على الدرس:
   - الموضوعي: يختار إجابته ويغيّرها براحته لحد التسليم.
   - المقالي: يكتب إجابة 10 كلمات على الأقل.
   لما آخر سؤال يتحل، الدرس يتعلّم مكتمل تلقائيًا.
   الملف بيقرأ نفس بيانات الحفظ الموجودة (appState.solvedAssess) ومايغيّرش شكلها. */
(function () {
  'use strict';
  if (window.__lgLoaded) return; window.__lgLoaded = true;

  /*
     أقل عدد كلمات لإجابة مقالي تتحسب (10 كلمات حقيقية مختلفة).
     نفس الرقم في js/essay-words.js وعلى السيرفر — لو غيّرته غيّره في التلاتة.
   */
  var MIN_WORDS = 10;
  /* نفس قاعدة السيرفر: كلمات حقيقية مختلفة بس (مش رموز ولا أرقام ولا كلمة مكررة) */
  function words(v) {
    try { if (typeof window.ictRealWords === 'function') return window.ictRealWords(v).count; } catch (e) {}
    v = String(v || '').trim(); return v ? v.split(/\s+/).length : 0;
  }
  var CARD = 'lg-card';

  function allLessons() {
    try { return CURRICULUM_DATA.reduce(function (a, c) { return a.concat(c.lessons || []); }, []); } catch (e) { return []; }
  }
  function itemsOf(lid) {
    try { if (typeof T1_QUESTIONS !== 'undefined' && T1_QUESTIONS[lid]) return T1_QUESTIONS[lid]; } catch (e0) {} try { return (typeof T1_ASSESS !== 'undefined' && T1_ASSESS[lid]) || []; } catch (e) { return []; }
  }
  function picksOf() {
    try { return (appState && appState.solvedAssess) || {}; } catch (e) { return {}; }
  }

  /*
     بتحسب حالة الدرس: كام سؤال اختياري متجاوب، وكام مقالي مكتوب فيه 10 كلمات.
     منها بيتحدد هل الدرس اكتمل ولا لأ.
   */
  function stats(lid) {
    var list = itemsOf(lid), mcq = [], ess = [];
    list.forEach(function (x, i) { if (x.qtype === 'موضوعي' && x.mcq) mcq.push(i); else ess.push(i); });
    var picks = picksOf(), mS = 0, eS = 0, missM = [], missE = [];
    mcq.forEach(function (i) { if (picks['assess-' + lid + '-' + i] !== undefined) mS++; else missM.push(i); });
    ess.forEach(function (i) {
      if (words(picks['essay:assess-' + lid + '-' + i]) >= MIN_WORDS) eS++; else missE.push(i);
    });
    var total = mcq.length + ess.length;
    var first = null;
    if (missM.length) first = 'assess-' + lid + '-' + missM[0] + '-mc';
    else if (missE.length) first = 'assess-' + lid + '-' + missE[0] + '-eta';
    return {
      lid: lid, mS: mS, mT: mcq.length, eS: eS, eT: ess.length,
      total: total, done: mS + eS, left: total - mS - eS,
      complete: total > 0 && mS === mcq.length && eS === ess.length,
      first: first
    };
  }
  window.lessonGateStats = stats;

  function lidFromId(id) {
    var m = String(id || '').replace(/^essay:/, '').match(/^assess-(\d+-\d+)-\d+$/);
    return m ? m[1] : null;
  }

  /* ---------- رسالة سريعة ---------- */
  function toast(msg, ok) {
    var host = document.getElementById('lg-toast');
    if (!host) {
      host = document.createElement('div'); host.id = 'lg-toast';
      host.style.cssText = 'position:fixed;z-index:9999;inset-inline:0;bottom:18px;display:flex;justify-content:center;pointer-events:none;padding:0 12px';
      document.body.appendChild(host);
    }
    host.innerHTML = '<div style="background:' + (ok ? '#047857' : '#1e293b') + ';color:#fff;font-weight:800;font-size:.85rem;line-height:1.6;padding:.7rem 1.1rem;border-radius:.9rem;box-shadow:0 10px 30px rgba(0,0,0,.28);max-width:36rem;text-align:center">' + msg + '</div>';
    clearTimeout(host.__t);
    host.__t = setTimeout(function () { host.innerHTML = ''; }, 4500);
  }

  /* ---------- كارت حالة الدرس ---------- */
  function chip(t, on) {
    return '<span class="px-2.5 py-1 rounded-lg text-xs font-extrabold ' + (on ? 'bg-blue-100 text-blue-900' : 'bg-slate-200 text-slate-700') + '">' + t + '</span>';
  }
  function cardHtml(s) {
    var pct = s.total ? Math.round(s.done * 100 / s.total) : 0;
    var head = s.complete
      ? '<span class="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900 text-xs font-extrabold whitespace-nowrap">✅ الدرس مكتمل</span>'
      : '<span class="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-extrabold whitespace-nowrap">فاضل ' + s.left + ' سؤال</span>';
    return '<div class="rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm p-4 sm:p-5 space-y-3">' +
      '<div class="flex flex-wrap items-center justify-between gap-2">' +
        '<div class="text-sm font-extrabold text-slate-900 dark:text-white">🎯 شرط إكمال الدرس: حل كل أسئلة التقييم اللي عليه</div>' + head +
      '</div>' +
      '<div class="flex flex-wrap items-center gap-1.5">' +
        chip('موضوعي ' + s.mS + '/' + s.mT, s.mT > 0 && s.mS === s.mT) + ' ' +
        chip('مقالي ' + s.eS + '/' + s.eT, s.eT > 0 && s.eS === s.eT) + ' ' +
        '<span class="text-xs font-extrabold text-slate-600 dark:text-slate-300"><span class="cnt">' + s.done + ' / ' + s.total + '</span> سؤال</span>' +
      '</div>' +
      '<div class="h-2 rounded-full bg-slate-200 dark:bg-slate-600 overflow-hidden" role="progressbar" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100">' +
        '<div class="h-2 rounded-full ' + (s.complete ? 'bg-emerald-500' : 'bg-blue-600') + '" style="width:' + pct + '%"></div>' +
      '</div>' +
      (s.complete
        ? '<div class="text-xs font-bold text-emerald-800 dark:text-emerald-300 leading-relaxed">كل أسئلة الدرس محلولة — الدرس اتسجل مكتمل في حسابك.</div>'
        : '<div class="flex flex-wrap items-center justify-between gap-2">' +
            '<div class="text-xs font-bold text-slate-600 dark:text-slate-300 leading-relaxed">المقالي مطلوب لإكمال الدرس: اكتب ' + MIN_WORDS + ' كلمات على الأقل لكل إجابة. التصحيح والدرجة بيظهروا بعد تسليم الدرس بس.</div>' +
            '<button type="button" data-lg-go="1" class="px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs font-extrabold transition">روح لأول سؤال ناقص ↓</button>' +
          '</div>') +
    '</div>';
  }

  function isLessonTab() {
    var lid = null;
    try { lid = String(appState && appState.selectedLessonId || ''); } catch (e) { return false; }
    return /^\d+-\d+$/.test(lid);
  }

  function paintButton(area, lid, s) {
    var btn = area.querySelector('button[onclick*="toggleLessonComplete"]');
    if (!btn) return;
    if (s.complete) {
      btn.textContent = '✓ تم إكمال الدرس';
      btn.className = btn.className.replace(/bg-slate-100|dark:bg-slate-700|text-slate-800|dark:text-slate-200|hover:bg-teal-50/g, ' ').trim();
      if (btn.className.indexOf('bg-teal-600') === -1) btn.className += ' bg-teal-600 text-white shadow-sm';
    } else {
      btn.textContent = 'فاضل ' + s.left + ' سؤال';
      btn.className = btn.className.replace(/bg-teal-600|text-white|shadow-sm/g, ' ').trim();
      if (btn.className.indexOf('bg-slate-100') === -1) btn.className += ' bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200 hover:bg-teal-50';
    }
  }

  function decorate() {
    var area = document.getElementById('lesson-content-area');
    if (!area) return;
    var old = document.getElementById(CARD); if (old) old.remove();
    if (!isLessonTab()) return;
    var lid = String(appState.selectedLessonId);
    var s = stats(lid);
    if (!s.total) return;
    var box = document.createElement('div');
    box.id = CARD;
    box.innerHTML = cardHtml(s);
    box.addEventListener('click', function (ev) {
      var b = ev.target.closest && ev.target.closest('[data-lg-go]');
      if (!b) return;
      var cur = stats(lid);
      var t = cur.first && document.getElementById(cur.first);
      if (t) { t.scrollIntoView({ behavior: 'smooth', block: 'center' }); if (t.focus) t.focus(); }
    });
    area.insertBefore(box, area.firstChild);
    paintButton(area, lid, s);
  }

  var __refreshTimer = null;
  function refresh(lid) {
    clearTimeout(__refreshTimer);
    __refreshTimer = setTimeout(function () {
      if (!isLessonTab() || String(appState.selectedLessonId) !== String(lid)) return;
      var box = document.getElementById(CARD);
      var area = document.getElementById('lesson-content-area');
      if (!box || !area) return;
      var s = stats(lid);
      box.innerHTML = cardHtml(s);
      paintButton(area, lid, s);
    }, 220);
  }

  /*
     بتتنادى بعد أي إجابة: لو آخر سؤال في الدرس اتحل، الدرس بيتعلّم مكتمل تلقائيًا
     وبتظهر رسالة «اتعلم مكتمل». قبل كده مفيش اكتمال يدوي.
   */
  function afterAnswer(id) {
    var lid = lidFromId(id);
    if (!lid) return;
    var s = stats(lid);
    if (s.complete) {
      var arr = appState.completedLessons || (appState.completedLessons = []);
      if (arr.indexOf(lid) === -1) {
        arr.push(lid);
        try { saveState(); } catch (e) {}
        try { renderCurriculumGrid(); } catch (e) {}
        toast('🎉 حلّيت كل أسئلة الدرس — الدرس اتسجل مكتمل', true);
      }
    }
    refresh(lid);
  }

  /* ---------- ربط الأزرار والدوال ---------- */
  var origToggle = window.toggleLessonComplete;
  if (typeof origToggle === 'function') {
    window.toggleLessonComplete = function (lid) {
      var s = stats(lid);
      if (!s.total) return origToggle.apply(this, arguments);
      var marked = (appState.completedLessons || []).indexOf(lid) !== -1;
      if (s.complete) {
        if (!marked) origToggle.apply(this, arguments);
        toast('الدرس مكتمل ✅ — كل أسئلته محلولة', true);
        decorate();
        return;
      }
      var t = s.first && document.getElementById(s.first);
      if (t) { t.scrollIntoView({ behavior: 'smooth', block: 'center' }); if (t.focus) t.focus(); }
      toast('الدرس مايتحسبش مكتمل غير لما تحل كل أسئلته — فاضل ' + s.left + ' سؤال (' + (s.mT - s.mS) + ' موضوعي، ' + (s.eT - s.eS) + ' مقالي)');
    };
  }

  function wrapFn(name, after) {
    var orig = window[name];
    if (typeof orig !== 'function' || orig.__lg) return;
    var w = function () {
      var r = orig.apply(this, arguments);
      try { after.apply(this, arguments); } catch (e) {}
      return r;
    };
    w.__lg = true;
    window[name] = w;
  }
  wrapFn('assessPick', function (id) { afterAnswer(id); });
  wrapFn('saveEssayDraft', function (id) { afterAnswer(id); });

  function wrapRender(name, after) {
    var orig = window[name];
    if (typeof orig !== 'function' || orig.__lg) return;
    var w = function () {
      var r = orig.apply(this, arguments);
      try { after.apply(this, arguments); } catch (e) {}
      return r;
    };
    w.__lg = true;
    window[name] = w;
  }
  wrapRender('renderLessonExplorer', function () { decorate(); });
  wrapRender('applyStudentSession', function () { setTimeout(decorate, 60); });

  function syncPast() {
    try {
      if (!appState.currentUser || appState.isTeacherMode) return;
      var arr = appState.completedLessons || (appState.completedLessons = []), ch = false;
      allLessons().forEach(function (L) {
        var s = stats(L.id), i = arr.indexOf(L.id);
        if (s.complete && i === -1) { arr.push(L.id); ch = true; }
        else if (!s.complete && s.total && i !== -1) { arr.splice(i, 1); ch = true; }
      });
      if (ch) { try { saveState(); } catch (e) {} try { renderCurriculumGrid(); } catch (e) {} }
    } catch (e) {}
  }
  window.lessonGateSync = syncPast;
  setInterval(syncPast, 4000);

  window.addEventListener('DOMContentLoaded', function () { setTimeout(decorate, 120); });
  if (document.readyState !== 'loading') setTimeout(decorate, 200);
})();
