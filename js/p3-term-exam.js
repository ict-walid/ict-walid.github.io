/* =====================================================================
   شامل الترم الأول — تالتة إعدادي (10 اختياري + 10 مقالي = 20 سؤال، ساعة)
   ---------------------------------------------------------------------
   امتحان إضافي في قسم تالتة إعدادي، بيظهر في صفحة الاختبار زي باقي
   الامتحانات، ومتاح للزوار (القسم مفتوح للجميع).
   • الورقة بتتولّد عشوائيًا من بنك أسئلة تالتة إعدادي (التقييمات الوزارية)
     في كل محاولة: 20 سؤال = 10 اختيار من متعدد + 10 مقالي، والزمن ساعة (60 دقيقة).
   • التصحيح بنفس أوامر السيرفر الموجودة، من غير أي تعديل على Apps Script:
       - الاختياري: أمر lesson بيرجّع الإجابة الصح لكل سؤال.
       - المقالي: أمر essay بيرجّع التغطية (covered / total) والإجابة
         النموذجية بعد محاولة الطالب.
   • الدرجة: 20 درجة (درجة لكل سؤال: 10 اختياري + 10 مقالي).
   ===================================================================== */
(function () {
  'use strict';
  if (window.__p3TermExamLoaded) return;
  window.__p3TermExamLoaded = true;

  /*
     إعدادات الورقة — عدّل من هنا:
     MCQ_N = عدد أسئلة الاختيار (10)، ESSAY_N = عدد المقالي (10) ⇒ 20 سؤال.
     MCQ_MARK وESSAY_MARK = درجة كل سؤال (1 و1) ⇒ الدرجة الكلية 20.
     MINS = زمن الامتحان بالدقايق (60).
     بعد التعديل زوّد ?v= بتاع الملف في index.html و teacher.html.
   */
  var MCQ_N = 10, ESSAY_N = 10, MCQ_MARK = 1, ESSAY_MARK = 1;
  var MINS = 60;   /* زمن الامتحان بالدقايق — مواصفة الوزارة: ساعة واحدة */
  var S = { items: [], picks: {}, texts: {}, busy: false, graded: null, open: false, deadline: 0, expired: false };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  /* أرقام إنجليزية زي باقي المنصة */
  function n2a(v) { return String(v == null ? '' : v); }
  function devId() {
    try {
      var k = 'ict_dev_id';
      var v = localStorage.getItem(k);
      if (!v) { v = 'd' + Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem(k, v); }
      return v;
    } catch (e) { return 'd' + Math.random().toString(36).slice(2); }
  }
  function srv(action, payload) {
    var url = String(window.SERVER_URL || '').replace(/\/+$/, '');
    if (!url) return Promise.resolve(null);
    var body = { action: action, dev: devId() };
    Object.keys(payload || {}).forEach(function (k) { body[k] = payload[k]; });
    try { var pc = localStorage.getItem('p3code'); if (pc) body.code = pc; } catch (e) { }
    return fetch(url, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify(body), redirect: 'follow'
    }).then(function (r) { return r.json(); }).catch(function () { return null; });
  }
  function loadP3() {
    if (window.PREP3 && window.PREP3.lessons) return Promise.resolve(true);
    return new Promise(function (res) {
      var s = document.createElement('script');
      s.src = 'data/prep3-data.js?v=23';
      s.onload = function () { res(!!(window.PREP3 && window.PREP3.lessons)); };
      s.onerror = function () { res(false); };
      document.head.appendChild(s);
    });
  }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  /*
     بتولّد ورقة جديدة عشوائيًا من بنك أسئلة تالتة إعدادي: 10 اختياري + 10 مقالي،
     بترتيب مختلف كل محاولة عشان الطالب مايحفظش الإجابات.
   */
  function buildPaper() {
    var mcq = [], ess = [];
    (window.PREP3.lessons || []).forEach(function (l) {
      (l.mcq || []).forEach(function (q, i) { if ((q.o || []).length >= 2) mcq.push({ kind: 'mcq', lid: l.id, idx: i, q: q }); });
      (l.essay || []).forEach(function (q, i) { ess.push({ kind: 'essay', lid: l.id, idx: i, q: q }); });
    });
    var picked = shuffle(mcq.slice()).slice(0, MCQ_N).concat(shuffle(ess.slice()).slice(0, ESSAY_N));
    picked.forEach(function (it, i) { it.n = i + 1; });
    return picked;
  }

  /* ---------- الواجهة ---------- */
  function css() {
    if (document.getElementById('p3te-style')) return;
    var s = document.createElement('style'); s.id = 'p3te-style';
    s.textContent =
      '#p3te-btn-card{background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:14px 16px;margin:0 0 14px;box-shadow:0 1px 2px rgba(0,0,0,.05)}' +
      '#p3te-btn-card h3{margin:0 0 4px;font-size:16px;font-weight:800;color:#0f172a}' +
      '#p3te-btn-card p{margin:0 0 10px;font-size:12.5px;font-weight:700;color:#475569;line-height:1.8}' +
      '#p3te-start{border:0;background:#0d9488;color:#fff;font-weight:800;font-size:14px;padding:11px 20px;border-radius:12px;cursor:pointer;font-family:Cairo,sans-serif}' +
      '#p3te-overlay{position:fixed;inset:0;z-index:2147483200;background:#f8fafc;overflow:auto;direction:rtl;font-family:Cairo,system-ui,sans-serif}' +
      '#p3te-overlay .wrap{max-width:820px;margin:0 auto;padding:14px 14px 90px}' +
      '#p3te-overlay .hd{position:sticky;top:0;background:#0f172a;color:#fff;padding:10px 14px;display:flex;justify-content:space-between;align-items:center;gap:8px;border-radius:0 0 14px 14px;z-index:5}' +
      '#p3te-overlay .hd b{font-size:14px}' +
      '#p3te-overlay .x{border:0;background:#334155;color:#fff;border-radius:10px;padding:7px 12px;font-weight:800;font-size:12px;font-family:inherit}' +
      '#p3te-overlay .q{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:12px 14px;margin:10px 0}' +
      '#p3te-overlay .qn{font-size:11px;font-weight:800;color:#0d9488;margin-bottom:4px}' +
      '#p3te-overlay .qt{font-size:13.5px;font-weight:800;color:#0f172a;line-height:1.9}' +
      '#p3te-overlay .o{display:block;width:100%;text-align:right;margin-top:6px;padding:9px 12px;border-radius:10px;border:1px solid #cbd5e1;background:#f8fafc;font-size:13px;font-weight:700;color:#0f172a;cursor:pointer;font-family:inherit;line-height:1.7}' +
      '#p3te-overlay .o.sel{background:#dbeafe;border-color:#2563eb;color:#1e3a8a}' +
      '#p3te-overlay .o.ok{background:#dcfce7;border-color:#16a34a;color:#14532d}' +
      '#p3te-overlay .o.bad{background:#fee2e2;border-color:#dc2626;color:#7f1d1d}' +
      '#p3te-overlay textarea{width:100%;min-height:70px;border:1px solid #cbd5e1;border-radius:10px;padding:9px;font-family:inherit;font-size:13px;line-height:1.8}' +
      '#p3te-overlay .fb{margin-top:8px;font-size:12.5px;font-weight:800;line-height:1.8;border-radius:10px;padding:8px 10px}' +
      '#p3te-overlay .fb.ok{background:#dcfce7;color:#14532d}#p3te-overlay .fb.bad{background:#fee2e2;color:#7f1d1d}' +
      '#p3te-overlay .foot{position:fixed;bottom:0;left:0;right:0;background:#fff;border-top:1px solid #e2e8f0;padding:10px 14px;display:flex;gap:8px;justify-content:center}' +
      '#p3te-overlay .foot button{border:0;border-radius:12px;padding:12px 18px;font-weight:800;font-size:14px;font-family:inherit;cursor:pointer}' +
      '#p3te-sub{background:#0d9488;color:#fff}#p3te-sub:disabled{background:#94a3b8}' +
      '#p3te-overlay .res{background:#0f172a;color:#fff;border-radius:16px;padding:16px;text-align:center;margin:10px 0}' +
      '#p3te-overlay .res .big{font-size:34px;font-weight:900;color:#34d399}' +
      '#p3te-overlay .msg{font-size:12.5px;font-weight:800;color:#b91c1c;text-align:center;margin:8px 0}';
    document.head.appendChild(s);
  }
  function close() {
    var o = document.getElementById('p3te-overlay');
    if (o) o.remove();
    S.open = false;
  }
  function render() {
    css();
    var o = document.getElementById('p3te-overlay');
    if (!o) {
      o = document.createElement('div');
      o.id = 'p3te-overlay';
      document.body.appendChild(o);
    }
    var mcq = S.items.filter(function (x) { return x.kind === 'mcq'; });
    var ess = S.items.filter(function (x) { return x.kind === 'essay'; });
    var g = S.graded;
    var h = '<div class="hd"><b>🎓 شامل الترم الأول — تالتة إعدادي</b><span id="p3te-timer" style="font-weight:900;font-size:12px;background:#0f766e;color:#fff;border-radius:999px;padding:4px 10px;margin-inline-start:auto"></span><button class="x" id="p3te-close">✕ إغلاق</button></div><div class="wrap">';
    if (g) {
      h += '<div class="res"><div style="font-weight:800;font-size:14px">نتيجتك</div>' +
        '<div class="big">' + n2a(g.total) + ' / ' + n2a(g.max) + '</div>' +
        '<div style="font-weight:700;font-size:13px">الاختياري: ' + n2a(g.mcqScore) + ' / ' + n2a(MCQ_N * MCQ_MARK) + ' • المقالي: ' + n2a(g.essayScore) + ' / ' + n2a(ESSAY_N * ESSAY_MARK) + '</div>' +
        '<div style="font-size:11.5px;color:#cbd5e1;margin-top:6px">امتحان تدريبي — مفيش درجة بتتحفظ على حسابك.</div></div>';
      h += '<div style="text-align:center;margin:10px 0"><button class="x" id="p3te-again" style="background:#0d9488;padding:10px 18px">🔄 امتحان جديد بأسئلة مختلفة</button></div>';
    }
    if (!g && !S.deadline) {
      h += '<div class="res" style="background:#0f766e"><div style="font-weight:800;font-size:14px">الورقة دي محفوظة — المؤقت لسه ما بدأش</div><div style="font-size:12px;color:#d1fae5;margin-top:4px">ساعة الامتحان بتبدأ لما تدوس الزرار</div><div style="margin-top:10px"><button id="p3te-go" style="border:0;border-radius:12px;padding:12px 20px;font-weight:800;font-family:inherit;font-size:14px;background:#fff;color:#0f766e">▶ ابدأ الامتحان (المؤقت هيبدأ دلوقتي)</button></div></div>';
    }
    S.items.forEach(function (it) {
      h += '<div class="q"><div class="qn">س' + n2a(it.n) + ' • ' + (it.kind === 'mcq' ? 'اختيار من متعدد' : 'مقالي') + '</div>' +
        '<div class="qt">' + esc(it.q.q || '') + '</div>';
      if (it.kind === 'mcq') {
        (it.q.o || []).forEach(function (op, oi) {
          var cls = 'o';
          var pick = S.picks[it.n];
          if (g) {
            if (it.correct !== null && oi === it.correct) cls += ' ok';
            else if (pick === oi) cls += ' bad';
          } else if (pick === oi) cls += ' sel';
          h += '<button class="' + cls + '" data-pick="' + it.n + '" data-oi="' + oi + '"' + (g ? ' disabled' : '') + '>' + esc(op) + '</button>';
        });
        if (g) {
          var ok = !!it.right;
          h += '<div class="fb ' + (ok ? 'ok' : 'bad') + '">' +
            (ok ? '✔ إجابة صحيحة' : ('✘ إجابة غير صحيحة' + (it.correct !== null ? ' — الإجابة الصحيحة: ' + esc((it.q.o || [])[it.correct] || '') : ''))) + '</div>';
        }
      } else {
        h += '<textarea data-txt="' + it.n + '" placeholder="اكتب إجابتك هنا..."' + (g ? ' readonly' : '') + '>' + esc(S.texts[it.n] || '') + '</textarea>';
        if (g) {
          var r = (g.essays || {})[it.n] || {};
          var pct = r.total ? Math.round((r.covered / r.total) * 100) : 0;
          h += '<div class="fb ' + (pct >= 50 ? 'ok' : 'bad') + '">غطّيت ' + n2a(r.covered || 0) + ' من ' + n2a(r.total || 0) + ' عناصر (' + n2a(pct) + '٪) — الدرجة ' + n2a(r.mark || 0) + ' من ' + n2a(ESSAY_MARK) +
            (r.model ? '<div style="margin-top:6px;font-weight:700">الإجابة النموذجية: ' + esc(r.model) + '</div>' : '') + '</div>';
        }
      }
      h += '</div>';
    });
    h += '<div id="p3te-msg" class="msg"></div></div>';
    if (!g) {
      h += '<div class="foot"><button id="p3te-sub">📤 تسليم الامتحان</button></div>';
    }
    o.innerHTML = h;

    var cl = document.getElementById('p3te-close'); if (cl) cl.onclick = close;
    var ag = document.getElementById('p3te-again'); if (ag) ag.onclick = function () { start(true); };
    var sub = document.getElementById('p3te-sub'); if (sub) sub.onclick = submit;
    var goB = document.getElementById('p3te-go');
    if (goB) goB.onclick = function () { S.deadline = Date.now() + MINS * 60000; S.expired = false; saveLocal(); render(); };
    o.querySelectorAll('[data-pick]').forEach(function (b) {
      b.onclick = function () {
        if (S.graded) return;
        var n = Number(b.getAttribute('data-pick'));
        S.picks[n] = Number(b.getAttribute('data-oi'));
        saveLocal();
        render();
      };
    });
    o.querySelectorAll('[data-txt]').forEach(function (t) {
      t.oninput = function () { S.texts[Number(t.getAttribute('data-txt'))] = t.value; saveLocal(); };
    });
    window.scrollTo(0, 0);
  }
  /* ---------- حفظ الورقة على الجهاز (والسيرفر بياخدها من هنا) ----------
     عشان الريفريش ما يضيّعش الورقة، ولما يفتح من جهاز تاني يكمّل من حيث وقف. */
  var LKEY = 'p3_term';
  function refsOf(items) {
    return (items || []).map(function (it) { return { kind: it.kind, lid: it.lid, idx: it.idx, n: it.n }; });
  }
  function saveLocal() {
    try {
      if (!S.open || !S.items || !S.items.length) return;
      localStorage.setItem(LKEY, JSON.stringify({
        refs: refsOf(S.items), picks: S.picks, texts: S.texts, graded: S.graded, dl: S.deadline,
        res: S.items.map(function (it) { return { n: it.n, right: it.right, correct: it.correct }; }),
        at: Date.now()
      }));
    } catch (e) { }
  }
  /* بترجّع الورقة المحفوظة (بنفس الأسئلة بالظبط) — مش بتولّد ورقة جديدة */
  function restoreLocal() {
    var sv = null;
    try { sv = JSON.parse(localStorage.getItem(LKEY) || 'null'); } catch (e) { sv = null; }
    if (!sv || !sv.refs || !sv.refs.length) return false;
    var ls = (window.PREP3 && window.PREP3.lessons) || [], byId = {};
    ls.forEach(function (l) { byId[l.id] = l; });
    var items = [], resBy = {};
    (sv.res || []).forEach(function (r) { if (r && r.n !== undefined) resBy[r.n] = r; });
    for (var i = 0; i < sv.refs.length; i++) {
      var rf = sv.refs[i], l = byId[rf.lid];
      if (!l) return false;
      var q = (rf.kind === 'mcq' ? (l.mcq || []) : (l.essay || []))[rf.idx];
      if (!q) return false;
      var it = { kind: rf.kind, lid: rf.lid, idx: rf.idx, n: rf.n, q: q };
      var r0 = resBy[rf.n];
      if (r0) { if (r0.right !== undefined) it.right = r0.right; if (r0.correct !== undefined) it.correct = r0.correct; }
      items.push(it);
    }
    S.items = items; S.picks = sv.picks || {}; S.texts = sv.texts || {};
    S.graded = sv.graded || null; S.open = true;
    var dl0 = Number(sv.dl) || 0; if (dl0 && dl0 <= Date.now()) dl0 = 0;
    S.deadline = dl0; S.expired = false;
    return true;
  }
  function start(fresh) {
    loadP3().then(function (ok) {
      if (!ok) { alert('بيانات تالتة إعدادي مش بتحمّل دلوقتي — اتأكد من النت وجرب تاني.'); return; }
      /* كمّل الورقة اللي بدأها لو موجودة — إلا لو الطالب طلب ورقة جديدة */
      if (!fresh && restoreLocal()) { render(); return; }
      S.items = buildPaper();
      S.picks = {}; S.texts = {}; S.graded = null; S.open = true;
      S.deadline = Date.now() + MINS * 60000; S.expired = false;
      saveLocal();
      render();
    });
  }
  /*
     التسليم: بتسأل السيرفر عن الإجابة الصح لكل اختياري، وبتصحح المقالي بالتغطية
     (covered/total) وترجّع الإجابة النموذجية بعد المحاولة. الدرجة بتتحسب هنا.
   */
  function submit() {
    if (S.busy || S.graded) return;
    var mcq = S.items.filter(function (x) { return x.kind === 'mcq'; });
    var ess = S.items.filter(function (x) { return x.kind === 'essay'; });
    var missingM = mcq.filter(function (x) { return S.picks[x.n] === undefined; });
    if (missingM.length) {
      var m = document.getElementById('p3te-msg');
      if (m) m.textContent = 'فاضل ' + n2a(missingM.length) + ' سؤال اختياري — أرقامهم: ' + missingM.map(function (x) { return n2a(x.n); }).join('، ');
      return;
    }
    var missingE = ess.filter(function (x) { return !String(S.texts[x.n] || '').trim(); });
    if (missingE.length) {
      var m2 = document.getElementById('p3te-msg');
      if (m2) m2.textContent = 'اكتب إجابة السؤال المقالي: ' + missingE.map(function (x) { return n2a(x.n); }).join('، ');
      return;
    }
    S.busy = true;
    var btn = document.getElementById('p3te-sub');
    if (btn) { btn.disabled = true; btn.textContent = '⏳ جاري التصحيح…'; }
    /* مؤشّر تقدّم: الطالب يشوف التصحيح بيتحرك مش معلّق */
    var essDone = 0;
    function prog() {
      var el = document.getElementById('p3te-msg');
      if (!el) return;
      el.style.color = '#0f766e';
      el.textContent = '⏳ بنصحّح إجاباتك… ' + essDone + ' من ' + ess.length;
    }
    prog();

    /* الاختياري: مجموعة لكل درس */
    var byLesson = {};
    mcq.forEach(function (x) { (byLesson[x.lid] = byLesson[x.lid] || {})[x.idx] = S.picks[x.n]; });
    var keysP = Promise.all(Object.keys(byLesson).map(function (lid) {
      var picks = byLesson[lid], m = {};
      /* لازم نبعت إجابات كل أسئلة الدرس (واللي مش في الامتحان بنبعته 0)
         عشان السيرفر يرجّع الإجابة الصح مع التصحيح — زي امتحان الدرس بالظبط */
      var lesson = null;
      (window.PREP3.lessons || []).forEach(function (l) { if (l.id === lid) lesson = l; });
      var total = (lesson && lesson.mcq) ? lesson.mcq.length : 0;
      for (var i = 0; i < total; i++) m[i] = (picks[i] !== undefined) ? picks[i] : 0;
      Object.keys(picks).forEach(function (k) { m[k] = picks[k]; });
      /* صح/غلط كمان لازم تكون كلها متجاوبة عشان السيرفر يرجّع التصحيح الكامل */
      var tmap = {};
      var tn = (lesson && lesson.tf) ? lesson.tf.length : 0;
      for (var j = 0; j < tn; j++) tmap[j] = 0;
      return srv('lesson', { lesson: lid, tf: tmap, mcq: m }).then(function (d) {
        var out = {};
        if (d && d.ok && d.mcq) Object.keys(d.mcq).forEach(function (k) {
          var r = d.mcq[k] || {};
          out[k] = { right: (r.right === true), correct: (r.correct !== undefined ? Number(r.correct) : null) };
        });
        return out;
      });
    })).then(function (all) {
      /* المفاتيح لكل درس لوحده — فهرسة السؤال جوه الدرس، مش على مستوى الامتحان */
      var per = {};
      Object.keys(byLesson).forEach(function (lid, i) { per[lid] = all[i] || {}; });
      return per;
    });

    Promise.all([keysP, Promise.all(ess.map(function (x) {
      return srv('essay', { lesson: x.lid, i: x.idx, text: String(S.texts[x.n] || '') }).then(function (d) {
        essDone++; try { prog(); } catch (eP) { }
        return { n: x.n, covered: (d && d.covered) || 0, total: (d && d.total) || 0, model: (d && d.model) || '' };
      });
    }))]).then(function (res) {
      var keys = res[0], essays = res[1];
      var mcqScore = 0;
      mcq.forEach(function (x) {
        var lk = (keys[x.lid] || {})[x.idx] || null;
        x.right = !!(lk && lk.right);
        x.correct = (lk && lk.correct !== null && lk.correct !== undefined) ? lk.correct : null;
        if (x.right) mcqScore += MCQ_MARK;
      });
      var essaysMap = {}, essayScore = 0;
      essays.forEach(function (e) {
        var pct = e.total ? (e.covered / e.total) : 0;
        var mark = Math.round(pct * ESSAY_MARK * 10) / 10;
        essaysMap[e.n] = { covered: e.covered, total: e.total, model: e.model, mark: mark };
        essayScore += mark;
      });
      essayScore = Math.round(essayScore * 10) / 10;
      S.graded = { mcqScore: mcqScore, essayScore: essayScore, total: Math.round((mcqScore + essayScore) * 10) / 10, max: MCQ_N * MCQ_MARK + ESSAY_N * ESSAY_MARK, essays: essaysMap };
      try { saveLocal(); } catch (eSL) { }
      S.busy = false;
      try { saveResult(S.graded); } catch (eS) { }
      render();
    }).catch(function () {
      S.busy = false;
      var m3 = document.getElementById('p3te-msg');
      if (m3) m3.textContent = 'مقدرتش أصحح دلوقتي — اتأكد من النت وجرب تسلّم تاني.';
      var b = document.getElementById('p3te-sub'); if (b) { b.disabled = false; b.textContent = '📤 تسليم الامتحان'; }
    });
  }

  /* ---------- تسجيل النتيجة للطالب المسجل ----------
     حقل منفصل تمامًا (p3termExam) — مش بيلمس درجة شامل الترم الرسمية.
     الزائر مش بيتسجل له حاجة (مفيش حساب). */
  function cloudUser() {
    try { var c = window.cloudStore; return (c && c.ready && c.auth && c.auth.currentUser) || null; } catch (e) { return null; }
  }
  function localKey(uid) { return 'ict_p3term_' + uid; }
  /*
     بتحفظ نتيجة المحاولة في حساب الطالب (cx.p3term) عشان تظهر في لوحة المعلم
     في كارت «شامل الترم التدريبي». الزائر من غير حساب بتتحفظ عنده على الجهاز بس.
   */
  function saveResult(g) {
    var u = cloudUser();
    if (!u || !u.uid) return;
    var prev = null;
    try { prev = JSON.parse(localStorage.getItem(localKey(u.uid)) || 'null'); } catch (e) { prev = null; }
    var rec = {
      s: g.total, n: g.max,
      tries: ((prev && prev.tries) || 0) + 1,
      t: Date.now(),
      best: Math.max(g.total, (prev && prev.best) || 0)
    };
    try { localStorage.setItem(localKey(u.uid), JSON.stringify(rec)); } catch (e) { }
    var cs = window.cloudStore;
    if (!cs || !cs.updateDoc || !cs.doc) return;
    try {
      var ref = cs.doc(cs.db, 'artifacts', cs.appId, 'public', 'data', 'students', u.uid);
      /* نفس مسار cx اللي التطبيق بيكتب بيه (cx.mst لأخطائي) — عشان قواعد
         Firestore تسمح للطالب بكتابة بياناته في المسار ده */
      var w = {
        'cx.p3term.s': rec.s, 'cx.p3term.n': rec.n, 'cx.p3term.best': rec.best,
        'cx.p3term.tries': rec.tries, 'cx.p3term.t': rec.t
      };
      var pr = cs.updateDoc(ref, w);
      if (pr && pr.catch) pr.catch(function () { });
    } catch (e2) { }
  }

  /* ---------- الكارت في صفحة الاختبار ---------- */
  function inP3Exam() { return /^#prep3\/exam/.test(location.hash || ''); }
  function hasSaved() {
    try {
      var sv = JSON.parse(localStorage.getItem(LKEY) || 'null');
      return !!(sv && sv.refs && sv.refs.length && !sv.graded);
    } catch (e) { return false; }
  }
  /* الورقة المحفوظة بتظهر في الكارت: الطالب بيكمّل اللي بدأه بدل ما يبدأ من الأول */
  function paintCard(card) {
    var b = card.querySelector('#p3te-start');
    if (b && hasSaved()) b.textContent = 'كمّل الامتحان اللي بدأته';
  }
  function mount() {
    var old = document.getElementById('p3te-btn-card');
    if (!inP3Exam()) { if (old) old.remove(); return; }
    if (old) { paintCard(old); return; }
    var wrap = document.querySelector('#prep3-root .p3-wrap') || document.querySelector('.p3-wrap');
    if (!wrap) return;
    css();
    var card = document.createElement('div');
    card.id = 'p3te-btn-card';
    card.innerHTML = '<h3>🎓 شامل الترم الأول (10 اختياري + 10 مقالي — ساعة)</h3>' +
      '<p>امتحان على كل دروس الترم الأول: 20 سؤال (10 اختيار من متعدد + 10 مقالي) في 60 دقيقة، الدرجة من 20، بيتولّد بأسئلة مختلفة كل مرة، وبيتصحح فورًا وبيوريك الإجابات الصح.</p>' +
      '<button type="button" id="p3te-start">ابدأ الامتحان</button>';
    wrap.insertBefore(card, wrap.firstChild);
    document.getElementById('p3te-start').onclick = function () { start(false); };
    paintCard(card);
  }
  /* المؤقّت: بيعرض الوقت المتبقي (60 دقيقة) وبيسلّم تلقائيًا لما الوقت يخلص */
  function tickTimer() {
    var el = document.getElementById('p3te-timer');
    if (!el) return;
    if (S.graded) { el.textContent = 'انتهى — النتيجة ظاهرة'; return; }
    if (!S.deadline) return;
    var left = Math.max(0, Math.round((S.deadline - Date.now()) / 1000));
    var mm = Math.floor(left / 60), ss = left % 60;
    el.textContent = '⏱ ' + mm + ':' + (ss < 10 ? '0' + ss : ss) + ' من ' + MINS + ' دقيقة';
    if (left <= 0 && !S.expired) {
      S.expired = true;
      el.textContent = '⏱ انتهى الوقت';
      try { submit(); } catch (e) { }
    }
  }
  setInterval(function () { try { tickTimer(); } catch (e) { } }, 1000);
  setInterval(function () { if (!document.hidden) { try { mount(); } catch (e) { } } }, 1200);
  window.addEventListener('hashchange', function () { setTimeout(function () { try { mount(); } catch (e) { } }, 400); });
  window.ictP3TermExam = { start: start, build: buildPaper };
})();
