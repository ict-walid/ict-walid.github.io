/* =====================================================================
   أسئلة جوه الفيديو — الفيديو بيقف عند نقطة، الطالب لازم يجاوب، وبعدها يكمّل
   ---------------------------------------------------------------------
   إيه اللي بيعمله الملف ده؟
     • بيراقب فيديو الدرس (تالتة إعدادي: .p3-video، تانية بكالوريا: #vs-video).
     • عند 35% و70% من مدة الفيديو: بيوقف الفيديو وبيعرض سؤال اختيار من متعدد
       (4 اختيارات) من بنك الدرس نفسه.
     • الطالب لازم يجاوب قبل ما يكمّل؛ الإجابة الغلط بتتضاف لـ«مراجعة الأخطاء»
       عشان ترجعله بالتكرار المتباعد.
   من فين السؤال؟
     • من بيانات الدرس نفسها (window.__p3Lesson) — بس للأسئلة اللي إجابتها
       الصحيحة معروفة على الجهاز (بعد ما الدرس يتسلّم). لو الإجابة مش معروفة
       بنسيب النقطة دي ونكمّل الفيديو زي ما هو — مفيش تصحيح بالتخمين.
   الحفظ:
     • على الجهاز: p3_vq_<lesson> = {n, right, at} (عدد اللي اتسأل والصح).
   إمتى بيتغيّر؟
     • النقط (35% و70%) في SPOTS تحت. أي تعديل هنا: زوّد ?v= بتاع js/video-mcq.js في index.html.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__ictVqLoaded) return;
  window.__ictVqLoaded = true;

  var SPOTS = [0.35, 0.70];      /* نقط التوقف كنسبة من مدة الفيديو */
  var OVER = 'ict-vq-over';
  var asked = {};                 /* بصمة كل نقطة اتسألت في الجلسة دي */

  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function lesson() { try { return window.__p3Lesson || null; } catch (e) { return null; } }
  function store(k, v) {
    try {
      if (v === undefined) return JSON.parse(localStorage.getItem('p3_' + k) || 'null');
      localStorage.setItem('p3_' + k, JSON.stringify(v));
    } catch (e) { }
  }
  /* أسئلة اختيار من متعدد اللي إجابتها الصحيحة معروفة */
  /* أسئلة الاختيار من متعدد: اللي إجابته معروفة على الجهاز بيتصحح محليًا،
     والباقي بيتصحح على السيرفر (أكشن vq.answer) من غير ما أي مفتاح ينزل للواجهة. */
  var SERVER = String(window.SERVER_URL || '').replace(/\/+$/, '');
  var srvOk = 0, srvBad = 0;
  function bank() {
    var l = lesson();
    if (!l || !l.mcq) return [];
    var out = [];
    (l.mcq || []).forEach(function (q, i) {
      if (!q || !q.q || !q.o || q.o.length < 2) return;
      if (q.o.length < 4) return;
      var known = (q.a !== undefined && q.a !== null);
      if (!known && !SERVER) return;
      if (!known && srvBad >= 2 && !srvOk) return;   /* السيرفر مش بيعرف يصحح → منوقفش الطالب */
      out.push({ i: i, q: q, known: known });
    });
    return out;
  }
  function post(body) {
    if (!SERVER) return Promise.reject(new Error('no_server'));
    body.sb = 'sync';
    body.action = 'progress';
    try { var pc = localStorage.getItem('p3code'); if (pc) body.code = pc; } catch (e) { }
    try { var d = localStorage.getItem('ict_assess_dev'); if (d) body.dev = String(d).slice(0, 40); } catch (e) { }
    return fetch(SERVER, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(body), redirect: 'follow' }).then(function (r) { return r.json(); });
  }
  function askServer(lessonId, qi, pick) {
    return post({ vq: 'answer', lesson: lessonId, qi: qi, pick: pick }).then(function (j) {
      if (j && j.ok) { srvOk++; return j; }
      srvBad++;
      return null;
    }).catch(function () { srvBad++; return null; });
  }
  function pushMistake(l, q) {
    try {
      var k = 'ict_mistakes_v2';
      var a = JSON.parse(localStorage.getItem(k) || '[]');
      if (!Array.isArray(a)) a = [];
      var key = 'p3|' + l.id + '|' + q.q;
      var exists = a.some(function (e) { return e && (('p3|' + (e.l || '') + '|' + (e.q || '')) === key); });
      if (exists) return;
      a.unshift({ g: 'p3', l: l.id, lt: l.title || '', q: q.q, a: String((q.o || [])[q.a] || ''), n: q.n || '' });
      localStorage.setItem(k, JSON.stringify(a.slice(0, 200)));
    } catch (e) { }
  }
  function bump(l, ok) {
    var r = store('vq_' + l.id) || { n: 0, right: 0 };
    r.n = (r.n || 0) + 1;
    if (ok) r.right = (r.right || 0) + 1;
    r.at = Date.now();
    store('vq_' + l.id, r);
  }

  var CSS = '' +
    '#' + OVER + '{position:fixed;inset:0;background:rgba(15,23,42,.6);z-index:10050;display:flex;align-items:center;justify-content:center;padding:14px}' +
    '#' + OVER + ' .vq-box{background:#fff;border-radius:20px;padding:16px 16px 14px;max-width:520px;width:100%;box-shadow:0 18px 50px rgba(2,6,23,.35)}' +
    '#' + OVER + ' .vq-top{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11px;font-weight:900;color:#0f766e}' +
    '#' + OVER + ' .vq-q{font-size:15px;font-weight:900;color:#0f172a;margin:8px 0 10px;line-height:1.7}' +
    '#' + OVER + ' button.vq-o{display:block;width:100%;text-align:right;font-size:13px;font-weight:800;padding:10px 12px;border-radius:12px;border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;margin:0 0 8px;cursor:pointer;font-family:inherit}' +
    '#' + OVER + ' button.vq-o:hover{background:#ecfeff;border-color:#5eead4}' +
    '#' + OVER + ' button.vq-o.ok{background:#dcfce7;border-color:#4ade80;color:#166534}' +
    '#' + OVER + ' button.vq-o.bad{background:#fee2e2;border-color:#f87171;color:#991b1b}' +
    '#' + OVER + ' .vq-res{font-size:12px;font-weight:900;margin:6px 0 0}' +
    '#' + OVER + ' .vq-go{width:100%;font-size:13px;font-weight:900;padding:10px;border-radius:12px;border:0;background:#0f766e;color:#fff;margin-top:10px;cursor:pointer;font-family:inherit}' +
    'html.dark #' + OVER + ' .vq-box{background:#0f172a}' +
    'html.dark #' + OVER + ' .vq-q{color:#f1f5f9}' +
    'html.dark #' + OVER + ' button.vq-o{background:#1e293b;border-color:#334155;color:#f1f5f9}';

  function style() {
    if (document.getElementById('ict-vq-style')) return;
    var s = document.createElement('style');
    s.id = 'ict-vq-style'; s.textContent = CSS; document.head.appendChild(s);
  }

  var state = null;

  function ask(video, spotIdx) {
    var l = lesson(); if (!l) return false;
    var b = bank(); if (!b.length) return false;
    var pick = b[(spotIdx * 2) % b.length];
    var q = pick.q;
    state = { video: video, q: q, qi: pick.i, answered: false, spot: spotIdx, lesson: l };
    style();
    var el = document.getElementById(OVER);
    if (!el) { el = document.createElement('div'); el.id = OVER; document.body.appendChild(el); }
    el.style.setProperty('display', 'flex', 'important');
    var h = '<div class="vq-box"><div class="vq-top"><span>سؤال سريع قبل ما تكمّل</span><span>' + esc(l.title || '') + '</span></div>' +
      '<div class="vq-q">' + esc(q.q) + '</div>';
    (q.o || []).forEach(function (o, i) {
      h += '<button type="button" class="vq-o" data-vq="' + i + '">' + esc(o) + '</button>';
    });
    h += '<div class="vq-res" id="vq-res"></div><button type="button" class="vq-go" id="vq-go" style="display:none">كمّل الفيديو ▶</button></div>';
    el.innerHTML = h;
    try { video.pause(); } catch (e) { }
    return true;
  }

  function answer(i) {
    if (!state || state.answered) return;
    var q = state.q, ok = (i === Number(q.a));
    if (q.a === undefined || q.a === null) {
      /* مفيش مفتاح على الجهاز: بنسأل السيرفر، والزرار بيتقفل لحد ما يرد */
      state.answered = true;
      var el0 = document.getElementById(OVER);
      if (el0) el0.querySelectorAll('button.vq-o').forEach(function (b) { b.disabled = true; });
      var res0 = document.getElementById('vq-res');
      if (res0) { res0.textContent = 'بنصحح…'; res0.style.color = '#0f766e'; }
      askServer(state.lesson.id, state.qi, i).then(function (j) {
        if (!j) { finishAnswer(i, null); return; }
        q.a = Number(j.correctIndex);
        finishAnswer(i, !!j.correct);
      });
      return;
    }
    state.answered = true;
    finishAnswer(i, ok);
  }
  function finishAnswer(i, ok) {
    var q = state.q;
    if (ok === null || ok === undefined) {
      var el1 = document.getElementById(OVER);
      if (el1) el1.remove();
      var v1 = state.video; state = null;
      if (v1) { try { v1.play(); } catch (e) { } }
      return;
    }
    var el = document.getElementById(OVER);
    if (!el) return;
    el.querySelectorAll('button.vq-o').forEach(function (b) {
      var v = Number(b.getAttribute('data-vq'));
      b.disabled = true;
      if (v === Number(q.a)) b.className = 'vq-o ok';
      else if (v === i) b.className = 'vq-o bad';
    });
    var res = document.getElementById('vq-res');
    if (res) {
      res.textContent = ok ? 'صح ✓' : 'الإجابة الصح: ' + String((q.o || [])[q.a] || '');
      res.style.color = ok ? '#166534' : '#b91c1c';
    }
    var go = document.getElementById('vq-go');
    if (go) go.style.display = '';
    bump(state.lesson, ok);
    if (!ok) pushMistake(state.lesson, q);
  }

  function close() {
    var el = document.getElementById(OVER);
    if (el) el.remove();
    var v = state && state.video;
    state = null;
    if (v) { try { v.play(); } catch (e) { } }
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var o = t.closest('button.vq-o');
    if (o) { e.preventDefault(); answer(Number(o.getAttribute('data-vq'))); return; }
    if (t.closest('#vq-go')) { e.preventDefault(); close(); }
  }, true);

  /* ربط كل فيديو في الصفحة */
  function bind(v) {
    if (!v || v.getAttribute('data-vq-bound') === '1') return;
    v.setAttribute('data-vq-bound', '1');
    v.addEventListener('play', function () { asked[vid(v)] = asked[vid(v)] || {}; });
    v.addEventListener('timeupdate', function () {
      if (state) return;                       /* فيه سؤال مفتوح */
      var d = v.duration;
      if (!d || !isFinite(d) || d < 30) return;
      var key = vid(v);
      asked[key] = asked[key] || {};
      for (var i = 0; i < SPOTS.length; i++) {
        if (asked[key][i]) continue;
        if (v.currentTime >= d * SPOTS[i]) {
          if (ask(v, i)) { asked[key][i] = 1; }
          else { asked[key][i] = 1; }          /* مفيش سؤال بإجابة معروفة → منوقفهاش */
          return;
        }
      }
    });
  }
  function vid(v) {
    var l = lesson();
    return (l ? l.id : 'x') + ':' + Math.round((v.duration || 0));
  }

  function scan() {
    document.querySelectorAll('.p3-video, #vs-video, video').forEach(bind);
  }
  function boot() {
    scan();
    try { new MutationObserver(function () { scan(); }).observe(document.body, { childList: true, subtree: true }); } catch (e) { }
    setInterval(scan, 3000);
    window.addEventListener('hashchange', function () { setTimeout(scan, 600); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.ictVideoQ = { ask: function () { var v = document.querySelector('.p3-video, #vs-video'); return v ? ask(v, 0) : false; }, bank: bank };
})();
