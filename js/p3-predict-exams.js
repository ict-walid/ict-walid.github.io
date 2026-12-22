/* =====================================================================
   توقعات آخر العام — تكوين النماذج ١-٥ (تالتة إعدادي / الوحدة الأولى)
   ---------------------------------------------------------------------
   خمس نماذج جاهزة (ثابتة، مش عشوائية) في صفحة اختبار تالتة إعدادي:
   كل نموذج 15 سؤال (س١-س٥ اختياري + س٦-س١٥ مقالي) في 45 دقيقة، الدرجة من 15،
   وبنفس ترتيب الورق. الأسئلة مأخوذة حرفيًا من بنك المنصة (lesson + q_no)،
   والتصحيح بنفس أوامر السيرفر بتاعة شامل الترم (lesson / essay).
   ===================================================================== */
(function () {
  'use strict';
  if (window.__p3PredLoaded) return;
  window.__p3PredLoaded = true;

  var MINS = 45, Q_MARK = 1, N_Q = 15;
  /* كل نموذج: ترتيب أسئلة الورق — [نوع, درس, فهرس السؤال جوه الدرس (يبدأ من صفر)] */
  var MODELS = [
    { n: 1, qs: [["mcq","u1l1",1], ["mcq","u1l2",2], ["mcq","u1l3",11], ["mcq","u1l4",5], ["mcq","u1l5",3], ["essay","u1l1",0], ["essay","u1l2",0], ["essay","u1l2",4], ["essay","u1l2",7], ["essay","u1l2",10], ["essay","u1l4",0], ["essay","u1l4",2], ["essay","u1l5",0], ["essay","u1l5",2], ["essay","u1l5",4]] },
    { n: 2, qs: [["mcq","u1l1",2], ["mcq","u1l2",1], ["mcq","u1l3",9], ["mcq","u1l4",2], ["mcq","u1l5",1], ["essay","u1l1",1], ["essay","u1l2",1], ["essay","u1l2",2], ["essay","u1l3",0], ["essay","u1l3",1], ["essay","u1l3",2], ["essay","u1l4",1], ["essay","u1l5",1], ["essay","u1l5",3], ["essay","u1l5",5]] },
    { n: 3, qs: [["mcq","u1l1",0], ["mcq","u1l2",0], ["mcq","u1l3",0], ["mcq","u1l4",0], ["mcq","u1l5",0], ["essay","u1l1",2], ["essay","u1l2",3], ["essay","u1l2",5], ["essay","u1l3",3], ["essay","u1l3",4], ["essay","u1l3",5], ["essay","u1l4",3], ["essay","u1l5",6], ["essay","u1l5",7], ["essay","u1l5",8]] },
    { n: 4, qs: [["mcq","u1l1",4], ["mcq","u1l2",3], ["mcq","u1l3",1], ["mcq","u1l4",1], ["mcq","u1l5",2], ["essay","u1l1",3], ["essay","u1l2",6], ["essay","u1l2",8], ["essay","u1l3",6], ["essay","u1l3",7], ["essay","u1l3",8], ["essay","u1l4",4], ["essay","u1l5",9], ["essay","u1l5",10], ["essay","u1l5",11]] },
    { n: 5, qs: [["mcq","u1l1",9], ["mcq","u1l2",5], ["mcq","u1l3",4], ["mcq","u1l4",3], ["mcq","u1l5",4], ["essay","u1l2",9], ["essay","u1l3",9], ["essay","u1l3",10], ["essay","u1l3",11], ["essay","u1l4",5], ["essay","u1l4",6], ["essay","u1l5",12], ["essay","u1l5",13], ["essay","u1l5",14], ["essay","u1l5",15]] }
  ];

  var S = { model: 0, items: [], picks: {}, texts: {}, busy: false, graded: null, open: false, deadline: 0, expired: false };
  var LKEY = 'p3_pred_v1';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function n2a(v) { return String(v == null ? '' : v); }   /* أرقام إنجليزية زي باقي المنصة */
  function devId() {
    try {
      var k = 'ict_dev_id', v = localStorage.getItem(k);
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
  function byLesson() {
    var m = {};
    (window.PREP3.lessons || []).forEach(function (l) { m[l.id] = l; });
    return m;
  }
  /* بيبني ورق النموذج بالترتيب الثابت اللي في MODELS */
  function buildPaper(mi) {
    var md = MODELS[mi], L = byLesson(), items = [];
    (md.qs || []).forEach(function (ref, i) {
      var l = L[ref[1]]; if (!l) return;
      var q = (ref[0] === 'mcq' ? (l.mcq || []) : (l.essay || []))[ref[2]];
      if (!q) return;
      items.push({ kind: ref[0], lid: ref[1], idx: ref[2], n: i + 1, q: q });
    });
    return items;
  }

  function css() {
    if (document.getElementById('p3pe-style')) return;
    var s = document.createElement('style'); s.id = 'p3pe-style';
    s.textContent =
      '#p3pe-card{background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:14px 16px;margin:0 0 14px;box-shadow:0 1px 2px rgba(0,0,0,.05)}' +
      '#p3pe-card h3{margin:0 0 4px;font-size:16px;font-weight:800;color:#0f172a}' +
      '#p3pe-card p{margin:0 0 10px;font-size:12.5px;font-weight:700;color:#475569;line-height:1.8}' +
      '#p3pe-card .row{display:flex;flex-wrap:wrap;gap:8px}' +
      '#p3pe-card .row button{border:1px solid #0d9488;background:#f0fdfa;color:#0f766e;font-weight:800;font-size:13px;padding:9px 14px;border-radius:12px;cursor:pointer;font-family:Cairo,sans-serif}' +
      '#p3pe-card .row button.busy{background:#0d9488;color:#fff}' +
      '#p3pe-overlay{position:fixed;inset:0;z-index:2147483200;background:#f8fafc;overflow:auto;direction:rtl;font-family:Cairo,system-ui,sans-serif}' +
      '#p3pe-overlay .wrap{max-width:820px;margin:0 auto;padding:14px 14px 90px}' +
      '#p3pe-overlay .hd{position:sticky;top:0;background:#0f172a;color:#fff;padding:10px 14px;display:flex;justify-content:space-between;align-items:center;gap:8px;border-radius:0 0 14px 14px;z-index:5}' +
      '#p3pe-overlay .hd b{font-size:14px}' +
      '#p3pe-overlay .x{border:0;background:#334155;color:#fff;border-radius:10px;padding:7px 12px;font-weight:800;font-size:12px;font-family:inherit}' +
      '#p3pe-overlay .q{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:12px 14px;margin:10px 0}' +
      '#p3pe-overlay .qn{font-size:11px;font-weight:800;color:#0d9488;margin-bottom:4px}' +
      '#p3pe-overlay .qt{font-size:13.5px;font-weight:800;color:#0f172a;line-height:1.9}' +
      '#p3pe-overlay .o{display:block;width:100%;text-align:right;margin-top:6px;padding:9px 12px;border-radius:10px;border:1px solid #cbd5e1;background:#f8fafc;font-size:13px;font-weight:700;color:#0f172a;cursor:pointer;font-family:inherit;line-height:1.7}' +
      '#p3pe-overlay .o.sel{background:#dbeafe;border-color:#2563eb;color:#1e3a8a}' +
      '#p3pe-overlay .o.ok{background:#dcfce7;border-color:#16a34a;color:#14532d}' +
      '#p3pe-overlay .o.bad{background:#fee2e2;border-color:#dc2626;color:#7f1d1d}' +
      '#p3pe-overlay textarea{width:100%;min-height:70px;border:1px solid #cbd5e1;border-radius:10px;padding:9px;font-family:inherit;font-size:13px;line-height:1.8}' +
      '#p3pe-overlay .fb{margin-top:8px;font-size:12.5px;font-weight:800;line-height:1.8;border-radius:10px;padding:8px 10px}' +
      '#p3pe-overlay .fb.ok{background:#dcfce7;color:#14532d}#p3pe-overlay .fb.bad{background:#fee2e2;color:#7f1d1d}' +
      '#p3pe-overlay .foot{position:fixed;bottom:0;left:0;right:0;background:#fff;border-top:1px solid #e2e8f0;padding:10px 14px;display:flex;gap:8px;justify-content:center}' +
      '#p3pe-overlay .foot button{border:0;border-radius:12px;padding:12px 18px;font-weight:800;font-size:14px;font-family:inherit;cursor:pointer}' +
      '#p3pe-sub{background:#0d9488;color:#fff}#p3pe-sub:disabled{background:#94a3b8}' +
      '#p3pe-overlay .res{background:#0f172a;color:#fff;border-radius:16px;padding:16px;text-align:center;margin:10px 0}' +
      '#p3pe-overlay .res .big{font-size:34px;font-weight:900;color:#34d399}' +
      '#p3pe-overlay .msg{font-size:12.5px;font-weight:800;color:#b91c1c;text-align:center;margin:8px 0}';
    document.head.appendChild(s);
  }
  function close() {
    var o = document.getElementById('p3pe-overlay');
    if (o) o.remove();
    S.open = false;
  }
  function title() { return 'توقعات آخر العام — نموذج ' + n2a(S.model + 1); }

  function render() {
    css();
    var o = document.getElementById('p3pe-overlay');
    if (!o) { o = document.createElement('div'); o.id = 'p3pe-overlay'; document.body.appendChild(o); }
    var g = S.graded;
    var h = '<div class="hd"><b>📄 ' + title() + ' — تالتة إعدادي</b><span id="p3pe-timer" style="font-weight:900;font-size:12px;background:#0f766e;color:#fff;border-radius:999px;padding:4px 10px;margin-inline-start:auto"></span><button class="x" id="p3pe-close">✕ إغلاق</button></div><div class="wrap">';
    if (g) {
      h += '<div class="res"><div style="font-weight:800;font-size:14px">نتيجتك</div>' +
        '<div class="big">' + n2a(g.total) + ' / ' + n2a(g.max) + '</div>' +
        '<div style="font-weight:700;font-size:13px">الاختياري: ' + n2a(g.mcqScore) + ' / ' + n2a(g.mcqMax) + ' • المقالي: ' + n2a(g.essayScore) + ' / ' + n2a(g.essayMax) + '</div>' +
        '<div style="font-size:11.5px;color:#cbd5e1;margin-top:6px">امتحان تدريبي — مفيش درجة بتتحفظ على حسابك.</div></div>' +
        '<div style="text-align:center;margin:10px 0"><button class="x" id="p3pe-back" style="background:#0d9488;padding:10px 18px">↩ رجوع للنماذج الخمسة</button></div>';
    }
    S.items.forEach(function (it) {
      h += '<div class="q"><div class="qn">س' + n2a(it.n) + ' • ' + (it.kind === 'mcq' ? 'اختيار من متعدد' : 'مقالي') + '</div>' +
        '<div class="qt">' + esc(it.q.q || '') + '</div>';
      if (it.kind === 'mcq') {
        (it.q.o || []).forEach(function (op, oi) {
          var cls = 'o', pick = S.picks[it.n];
          if (g) {
            if (it.correct !== null && oi === it.correct) cls += ' ok';
            else if (pick === oi) cls += ' bad';
          } else if (pick === oi) cls += ' sel';
          h += '<button class="' + cls + '" data-pick="' + it.n + '" data-oi="' + oi + '"' + (g ? ' disabled' : '') + '>' + esc(op) + '</button>';
        });
        if (g) {
          var ok = !!it.right;
          h += '<div class="fb ' + (ok ? 'ok' : 'bad') + '">' + (ok ? '✔ إجابة صحيحة' :
            ('✘ إجابة غير صحيحة' + (it.correct !== null ? ' — الإجابة الصحيحة: ' + esc((it.q.o || [])[it.correct] || '') : ''))) + '</div>';
        }
      } else {
        h += '<textarea data-txt="' + it.n + '" placeholder="اكتب إجابتك هنا..."' + (g ? ' readonly' : '') + '>' + esc(S.texts[it.n] || '') + '</textarea>';
        if (g) {
          var r = (g.essays || {})[it.n] || {};
          var pct = r.total ? Math.round((r.covered / r.total) * 100) : 0;
          h += '<div class="fb ' + (pct >= 50 ? 'ok' : 'bad') + '">غطّيت ' + n2a(r.covered || 0) + ' من ' + n2a(r.total || 0) + ' عناصر (' + n2a(pct) + '٪) — الدرجة ' + n2a(r.mark || 0) + ' من ' + n2a(Q_MARK) +
            (r.model ? '<div style="margin-top:6px;font-weight:700">الإجابة النموذجية: ' + esc(r.model) + '</div>' : '') + '</div>';
        }
      }
      h += '</div>';
    });
    h += '<div id="p3pe-msg" class="msg"></div></div>';
    if (!g) h += '<div class="foot"><button id="p3pe-sub">📤 تسليم الامتحان</button></div>';
    o.innerHTML = h;

    var cl = document.getElementById('p3pe-close'); if (cl) cl.onclick = close;
    var bk = document.getElementById('p3pe-back'); if (bk) bk.onclick = function () { close(); mount(); };
    var sub = document.getElementById('p3pe-sub'); if (sub) sub.onclick = submit;
    o.querySelectorAll('[data-pick]').forEach(function (b) {
      b.onclick = function () {
        if (S.graded) return;
        S.picks[Number(b.getAttribute('data-pick'))] = Number(b.getAttribute('data-oi'));
        saveLocal(); render();
      };
    });
    o.querySelectorAll('[data-txt]').forEach(function (t) {
      t.oninput = function () { S.texts[Number(t.getAttribute('data-txt'))] = t.value; saveLocal(); };
    });
    try { tickTimer(); } catch (e) { }
    window.scrollTo(0, 0);
  }

  function saveLocal() {
    try {
      if (!S.open || !S.items.length) return;
      localStorage.setItem(LKEY, JSON.stringify({
        mi: S.model, picks: S.picks, texts: S.texts, graded: S.graded, dl: S.deadline,
        res: S.items.map(function (it) { return { n: it.n, right: it.right, correct: it.correct }; }),
        at: Date.now()
      }));
    } catch (e) { }
  }
  function restoreLocal() {
    var sv = null;
    try { sv = JSON.parse(localStorage.getItem(LKEY) || 'null'); } catch (e) { sv = null; }
    if (!sv || sv.mi === undefined || !MODELS[sv.mi]) return false;
    var items = buildPaper(sv.mi);
    if (!items.length || items.length !== (sv.res || items.map(function () { return 1; })).length) { }
    var resBy = {};
    (sv.res || []).forEach(function (r) { if (r && r.n !== undefined) resBy[r.n] = r; });
    items.forEach(function (it) {
      var r0 = resBy[it.n];
      if (r0) { if (r0.right !== undefined) it.right = r0.right; if (r0.correct !== undefined) it.correct = r0.correct; }
    });
    S.model = sv.mi; S.items = items; S.picks = sv.picks || {}; S.texts = sv.texts || {};
    S.graded = sv.graded || null; S.open = true;
    S.deadline = Number(sv.dl) || (Date.now() + MINS * 60000); S.expired = false;
    return true;
  }
  function start(mi, fresh) {
    loadP3().then(function (ok) {
      if (!ok) { alert('بيانات تالتة إعدادي مش بتحمّل دلوقتي — اتأكد من النت وجرب تاني.'); return; }
      if (!fresh && restoreLocal()) { render(); return; }
      S.model = mi;
      S.items = buildPaper(mi);
      S.picks = {}; S.texts = {}; S.graded = null; S.open = true;
      S.deadline = Date.now() + MINS * 60000; S.expired = false;
      saveLocal(); render();
    });
  }

  function submit() {
    if (S.busy || S.graded) return;
    var mcq = S.items.filter(function (x) { return x.kind === 'mcq'; });
    var ess = S.items.filter(function (x) { return x.kind === 'essay'; });
    var missingM = mcq.filter(function (x) { return S.picks[x.n] === undefined; });
    if (missingM.length) {
      var m = document.getElementById('p3pe-msg');
      if (m) m.textContent = 'فاضل ' + n2a(missingM.length) + ' سؤال اختياري — أرقامهم: ' + missingM.map(function (x) { return n2a(x.n); }).join('، ');
      return;
    }
    var missingE = ess.filter(function (x) { return !String(S.texts[x.n] || '').trim(); });
    if (missingE.length) {
      var m2 = document.getElementById('p3pe-msg');
      if (m2) m2.textContent = 'اكتب إجابة السؤال المقالي: ' + missingE.map(function (x) { return n2a(x.n); }).join('، ');
      return;
    }
    S.busy = true;
    var btn = document.getElementById('p3pe-sub');
    if (btn) { btn.disabled = true; btn.textContent = '⏳ جاري التصحيح…'; }
    /* مؤشّر تقدّم: الطالب يشوف التصحيح بيتحرك مش معلّق */
    var essDone = 0;
    function prog() {
      var el = document.getElementById('p3pe-msg');
      if (!el) return;
      el.style.color = '#0f766e';
      el.textContent = '⏳ بنصحّح إجاباتك… ' + essDone + ' من ' + ess.length;
    }
    prog();

    var byL = {};
    mcq.forEach(function (x) { (byL[x.lid] = byL[x.lid] || {})[x.idx] = S.picks[x.n]; });
    var keysP = Promise.all(Object.keys(byL).map(function (lid) {
      var picks = byL[lid], mm = {}, lesson = null;
      (window.PREP3.lessons || []).forEach(function (l) { if (l.id === lid) lesson = l; });
      var total = (lesson && lesson.mcq) ? lesson.mcq.length : 0;
      for (var i = 0; i < total; i++) mm[i] = 0;
      Object.keys(picks).forEach(function (k) { mm[k] = picks[k]; });
      var tmap = {}, tn = (lesson && lesson.tf) ? lesson.tf.length : 0;
      for (var j = 0; j < tn; j++) tmap[j] = 0;
      return srv('lesson', { lesson: lid, tf: tmap, mcq: mm }).then(function (d) {
        var out = {};
        if (d && d.ok && d.mcq) Object.keys(d.mcq).forEach(function (k) {
          var r = d.mcq[k] || {};
          out[k] = { right: (r.right === true), correct: (r.correct !== undefined ? Number(r.correct) : null) };
        });
        return out;
      });
    })).then(function (all) {
      var per = {};
      Object.keys(byL).forEach(function (lid, i) { per[lid] = all[i] || {}; });
      return per;
    });

    Promise.all([keysP, Promise.all(ess.map(function (x) {
      return srv('essay', { lesson: x.lid, i: x.idx, text: String(S.texts[x.n] || '') }).then(function (d) {
        essDone++; try { prog(); } catch (eP) { }
        return { n: x.n, covered: (d && d.covered) || 0, total: (d && d.total) || 0, model: (d && d.model) || '' };
      });
    }))]).then(function (res) {
      var keys = res[0], essays = res[1], mcqScore = 0;
      mcq.forEach(function (x) {
        var lk = (keys[x.lid] || {})[x.idx] || null;
        x.right = !!(lk && lk.right);
        x.correct = (lk && lk.correct !== null && lk.correct !== undefined) ? lk.correct : null;
        if (x.right) mcqScore += Q_MARK;
      });
      var essaysMap = {}, essayScore = 0;
      essays.forEach(function (e) {
        var pct = e.total ? (e.covered / e.total) : 0;
        var mark = Math.round(pct * Q_MARK * 10) / 10;
        essaysMap[e.n] = { covered: e.covered, total: e.total, model: e.model, mark: mark };
        essayScore += mark;
      });
      essayScore = Math.round(essayScore * 10) / 10;
      S.graded = {
        mcqScore: mcqScore, essayScore: essayScore,
        total: Math.round(mcqScore + essayScore),
        max: N_Q * Q_MARK, mcqMax: mcq.length * Q_MARK, essayMax: ess.length * Q_MARK,
        essays: essaysMap
      };
      saveLocal();
      S.busy = false;
      render();
    }).catch(function () {
      S.busy = false;
      var m3 = document.getElementById('p3pe-msg');
      if (m3) m3.textContent = 'مقدرتش أصحح دلوقتي — اتأكد من النت وجرب تسلّم تاني.';
      var b = document.getElementById('p3pe-sub'); if (b) { b.disabled = false; b.textContent = '📤 تسليم الامتحان'; }
    });
  }

  function inP3Exam() { return /^#prep3\/exam/.test(location.hash || ''); }
  function hasSaved() {
    try {
      var sv = JSON.parse(localStorage.getItem(LKEY) || 'null');
      return !!(sv && sv.mi !== undefined && !sv.graded);
    } catch (e) { return false; }
  }
  function paintCard(card) {
    var b = card.querySelector('#p3pe-resume');
    if (!b) return;
    if (hasSaved()) {
      var sv = null;
      try { sv = JSON.parse(localStorage.getItem(LKEY) || 'null'); } catch (e) { }
      var mi = sv && sv.mi !== undefined ? sv.mi : 0;
      b.style.display = '';
      b.textContent = 'كمّل نموذج ' + n2a(mi + 1) + ' اللي بدأته';
      b.onclick = function () { start(mi, false); };
    } else b.style.display = 'none';
  }
  function mount() {
    var old = document.getElementById('p3pe-card');
    if (!inP3Exam()) { if (old) old.remove(); return; }
    if (old) { paintCard(old); return; }
    var wrap = document.querySelector('#prep3-root .p3-wrap') || document.querySelector('.p3-wrap');
    if (!wrap) return;
    css();
    var card = document.createElement('div');
    card.id = 'p3pe-card';
    var btns = '';
    for (var i = 0; i < MODELS.length; i++) btns += '<button type="button" data-m="' + i + '">نموذج ' + n2a(i + 1) + '</button>';
    card.innerHTML = '<h3>📄 توقعات آخر العام — النماذج 1-5 (الوحدة الأولى)</h3>' +
      '<p>خمس نماذج جاهزة (مش عشوائية): كل نموذج 15 سؤال — 5 اختيار من متعدد (س1-س5) + 10 مقالي (س6-س15) — في 45 دقيقة، الدرجة من 15، وبيتصحح فورًا وبيوريك الإجابات الصح والنموذجية.</p>' +
      '<div class="row">' + btns + '</div>' +
      '<div class="row" style="margin-top:8px"><button type="button" id="p3pe-resume" style="display:none"></button></div>';
    wrap.insertBefore(card, wrap.firstChild);
    card.querySelectorAll('[data-m]').forEach(function (b) {
      b.onclick = function () {
        var mi = Number(b.getAttribute('data-m'));
        var sv = null;
        try { sv = JSON.parse(localStorage.getItem(LKEY) || 'null'); } catch (e) { }
        var cont = !!(sv && sv.mi === mi && !sv.graded);
        start(mi, !cont);
      };
    });
    paintCard(card);
  }

  function tickTimer() {
    var el = document.getElementById('p3pe-timer');
    if (!el) return;
    if (S.graded) { el.textContent = 'انتهى — النتيجة ظاهرة'; return; }
    if (!S.deadline) return;
    var left = Math.max(0, Math.round((S.deadline - Date.now()) / 1000));
    var mm = Math.floor(left / 60), ss = left % 60;
    el.textContent = '⏱ ' + n2a(mm) + ':' + n2a(ss < 10 ? '0' + ss : ss) + ' من ' + n2a(MINS) + ' دقيقة';
    if (left <= 0 && !S.expired) {
      S.expired = true;
      el.textContent = '⏱ انتهى الوقت';
      try { submit(); } catch (e) { }
    }
  }
  setInterval(function () { try { tickTimer(); } catch (e) { } }, 1000);
  setInterval(function () { if (!document.hidden) { try { mount(); } catch (e) { } } }, 1200);
  window.addEventListener('hashchange', function () { setTimeout(function () { try { mount(); } catch (e) { } }, 400); });
  window.ictP3Predict = { start: start, build: buildPaper, models: MODELS };
})();
