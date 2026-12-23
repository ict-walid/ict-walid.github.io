/* =====================================================================
   نماذج امتحان الترم الأول (أ-هـ) — تالتة إعدادي
   ---------------------------------------------------------------------
   خمس أوراق ثابتة في صفحة اختبار تالتة إعدادي (منفصلة عن شامل الترم
   وعن نماذج التوقعات): كل نموذج 15 سؤال = 5 اختياري (درجة) + 10 مقالي
   (درجتين) = 25 درجة.
   • الاختياري بيتصحح على answer_index.
   • المقالي بيتصحح بعناصر الإجابة (keys) اللي جاية مع الملف الأصلي،
     بنفس فكرة السيرفر: عدد العناصر المغطاة ÷ إجمالي العناصر × الدرجة.
   • الإجابة النموذجية بتظهر بعد ما الطالب يكتب إجابته.
   • الدرجة بتتحفظ على حساب الطالب (لو داخل بحساب) وبتتسجل للمعلم.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__p3ModelsLoaded) return;
  window.__p3ModelsLoaded = true;

  var MARK_MCQ = 1, MARK_ESSAY = 2, MAX = 25;
  var LKEY = 'p3_models_v1';
  var S = { key: '', graded: null, picks: {}, texts: {}, revealed: {}, busy: false, open: false, saved: {} };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function n2a(v) { return String(v == null ? '' : v); }
  /* النص اللي بين {{ }} كود أو إنجليزي: يتشال القوسين ويتعرض معزول اتجاهيًا */
  function rich(s) {
    var t = esc(s);
    t = t.replace(/\{\{([\s\S]*?)\}\}/g, function (m, inner) {
      return '<span dir="ltr" style="unicode-bidi:isolate;display:inline-block;background:#eef2ff;border:1px solid #c7d2fe;border-radius:6px;padding:0 5px;font-family:ui-monospace,Consolas,monospace;font-size:12.5px">' + inner + '</span>';
    });
    return t.replace(/\n/g, '<br>');
  }
  function codeBlock(code) {
    if (!code) return '';
    return '<pre dir="ltr" style="unicode-bidi:isolate;text-align:left;background:#0f172a;color:#e2e8f0;border-radius:10px;padding:9px 11px;margin:8px 0 0;font-family:ui-monospace,Consolas,monospace;font-size:12.5px;overflow:auto">' + esc(code) + '</pre>';
  }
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
  function loadData() {
    if (window.P3_MODELS) return Promise.resolve(true);
    return new Promise(function (res) {
      var s = document.createElement('script');
      s.src = 'data/p3-models.js?v=1';
      s.onload = function () { res(!!window.P3_MODELS); };
      s.onerror = function () { res(false); };
      document.head.appendChild(s);
    });
  }
  function model(key) {
    var arr = window.P3_MODELS || [];
    for (var i = 0; i < arr.length; i++) if (arr[i].key === key) return arr[i];
    return null;
  }

  /* ---------- تصحيح المقالي بعناصر الإجابة ---------- */
  function norm(s) {
    return String(s || '').toLowerCase()
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function coverGroups(text, groups) {
    var t = ' ' + norm(text) + ' ';
    var covered = 0;
    (groups || []).forEach(function (g) {
      var hit = false;
      (g || []).forEach(function (alt) {
        var a = norm(alt);
        if (!a || a.length < 3) return;
        if (t.indexOf(a) > -1) hit = true;
      });
      if (hit) covered++;
    });
    return covered;
  }

  /* ---------- الحفظ ---------- */
  function loadLocal() { try { return JSON.parse(localStorage.getItem(LKEY) || '{}') || {}; } catch (e) { return {}; } }
  function saveLocal() {
    try {
      var o = loadLocal();
      S.saved[S.key] = { s: S.graded.total, mcq: S.graded.mcqScore, essay: S.graded.essayScore, t: MAX, at: Date.now() };
      o[S.key] = S.saved[S.key];
      localStorage.setItem(LKEY, JSON.stringify(o));
    } catch (e) { }
  }
  /* الدرجة على حساب الطالب + تسجيل للمعلم */
  function saveAccount() {
    var g = S.graded, m = model(S.key);
    if (!g) return Promise.resolve();
    var name = 'نموذج ' + (m ? m.name : S.key);
    var jobs = [];
    try {
      var cs = window.cloudStore, au = cs && cs.auth && cs.auth.currentUser;
      if (cs && cs.db && au && au.uid && cs.ready) {
        var w = {};
        w['cx.p3Models.' + S.key] = { s: g.total, mcq: g.mcqScore, essay: g.essayScore, t: MAX, at: Date.now() };
        var p = cs.updateDoc(cs.doc(cs.db, 'artifacts', cs.appId, 'public', 'data', 'students', au.uid), w);
        if (p && p.catch) p.catch(function () { });
      }
    } catch (e) { }
    /* سجل المعلم: نفس سجل محاولات تالتة إعدادي */
    jobs.push(srv('p3log', { n: name, r: g.total, t: MAX, p: 'p3m-' + S.key }));
    return Promise.all(jobs).catch(function () { });
  }

  /* ---------- الواجهة ---------- */
  function css() {
    if (document.getElementById('p3mx-style')) return;
    var s = document.createElement('style'); s.id = 'p3mx-style';
    s.textContent =
      '#p3mx-card{background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:14px 16px;margin:0 0 14px;box-shadow:0 1px 2px rgba(0,0,0,.05)}' +
      '#p3mx-card h3{margin:0 0 4px;font-size:16px;font-weight:800;color:#0f172a}' +
      '#p3mx-card p{margin:0 0 10px;font-size:12.5px;font-weight:700;color:#475569;line-height:1.8}' +
      '#p3mx-card .row{display:flex;flex-wrap:wrap;gap:8px}' +
      '#p3mx-card .row button{border:1px solid #7c3aed;background:#f5f3ff;color:#5b21b6;font-weight:800;font-size:13px;padding:9px 14px;border-radius:12px;cursor:pointer;font-family:Cairo,sans-serif}' +
      '#p3mx-card .row button.done{background:#ede9fe}' +
      '#p3mx-overlay{position:fixed;inset:0;z-index:2147483300;background:#f8fafc;overflow:auto;direction:rtl;font-family:Cairo,system-ui,sans-serif}' +
      '#p3mx-overlay .wrap{max-width:820px;margin:0 auto;padding:14px 14px 90px}' +
      '#p3mx-overlay .hd{position:sticky;top:0;background:#4c1d95;color:#fff;padding:10px 14px;display:flex;justify-content:space-between;align-items:center;gap:8px;border-radius:0 0 14px 14px;z-index:5}' +
      '#p3mx-overlay .hd b{font-size:14px}' +
      '#p3mx-overlay .x{border:0;background:#5b21b6;color:#fff;border-radius:10px;padding:7px 12px;font-weight:800;font-size:12px;font-family:inherit}' +
      '#p3mx-overlay .q{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:12px 14px;margin:10px 0}' +
      '#p3mx-overlay .qn{font-size:11px;font-weight:800;color:#7c3aed;margin-bottom:4px}' +
      '#p3mx-overlay .qt{font-size:13.5px;font-weight:800;color:#0f172a;line-height:1.9}' +
      '#p3mx-overlay .o{display:block;width:100%;text-align:right;margin-top:6px;padding:9px 12px;border-radius:10px;border:1px solid #cbd5e1;background:#f8fafc;font-size:13px;font-weight:700;color:#0f172a;cursor:pointer;font-family:inherit;line-height:1.7}' +
      '#p3mx-overlay .o.sel{background:#ede9fe;border-color:#7c3aed;color:#4c1d95}' +
      '#p3mx-overlay .o.ok{background:#dcfce7;border-color:#16a34a;color:#14532d}' +
      '#p3mx-overlay .o.bad{background:#fee2e2;border-color:#dc2626;color:#7f1d1d}' +
      '#p3mx-overlay textarea{width:100%;min-height:80px;border:1px solid #cbd5e1;border-radius:10px;padding:9px;font-family:inherit;font-size:13px;line-height:1.8}' +
      '#p3mx-overlay .mini{margin-top:6px;border:1px solid #7c3aed;background:#f5f3ff;color:#5b21b6;border-radius:10px;padding:7px 12px;font-weight:800;font-size:12px;font-family:inherit;cursor:pointer}' +
      '#p3mx-overlay .mini[disabled]{opacity:.45;cursor:not-allowed}' +
      '#p3mx-overlay .model{margin-top:8px;background:#f0fdf4;border:1px solid #86efac;border-radius:10px;padding:9px 11px;font-size:12.5px;font-weight:700;color:#14532d;line-height:1.9}' +
      '#p3mx-overlay .fb{margin-top:8px;font-size:12.5px;font-weight:800;line-height:1.8;border-radius:10px;padding:8px 10px}' +
      '#p3mx-overlay .fb.ok{background:#dcfce7;color:#14532d}#p3mx-overlay .fb.bad{background:#fee2e2;color:#7f1d1d}' +
      '#p3mx-overlay .foot{position:fixed;bottom:0;left:0;right:0;background:#fff;border-top:1px solid #e2e8f0;padding:10px 14px;display:flex;gap:8px;justify-content:center}' +
      '#p3mx-overlay .foot button{border:0;border-radius:12px;padding:12px 18px;font-weight:800;font-size:14px;font-family:inherit;cursor:pointer}' +
      '#p3mx-sub{background:#7c3aed;color:#fff}#p3mx-sub:disabled{background:#94a3b8}' +
      '#p3mx-overlay .res{background:#4c1d95;color:#fff;border-radius:16px;padding:16px;text-align:center;margin:10px 0}' +
      '#p3mx-overlay .res .big{font-size:34px;font-weight:900;color:#a7f3d0}' +
      '#p3mx-overlay .msg{font-size:12.5px;font-weight:800;color:#b91c1c;text-align:center;margin:8px 0}';
    document.head.appendChild(s);
  }
  function close() { var o = document.getElementById('p3mx-overlay'); if (o) o.remove(); S.open = false; }
  function title() { var m = model(S.key); return 'نموذج ' + (m ? m.name : '') + ' — امتحان الترم الأول (تالتة إعدادي)'; }

  function render() {
    css();
    var m = model(S.key);
    if (!m) return;
    var o = document.getElementById('p3mx-overlay');
    if (!o) { o = document.createElement('div'); o.id = 'p3mx-overlay'; document.body.appendChild(o); }
    var g = S.graded;
    var h = '<div class="hd"><b>📄 ' + title() + '</b><button class="x" id="p3mx-close">✕ إغلاق</button></div><div class="wrap">';
    if (g) {
      h += '<div class="res"><div style="font-weight:800;font-size:14px">نتيجتك</div>' +
        '<div class="big">' + n2a(g.total) + ' / ' + MAX + '</div>' +
        '<div style="font-weight:700;font-size:13px">الاختياري: ' + n2a(g.mcqScore) + ' / 5 • المقالي: ' + n2a(g.essayScore) + ' / 20</div>' +
        '<div style="font-size:11.5px;color:#ddd6fe;margin-top:6px">' + (g.saved ? 'الدرجة اتسجلت على حسابك.' : 'الدرجة اتحفظت على الجهاز — سجّل دخول عشان تتسجل على حسابك.') + '</div></div>' +
        '<div style="text-align:center;margin:10px 0"><button class="x" id="p3mx-back" style="background:#7c3aed;padding:10px 18px">↩ رجوع للنماذج</button></div>';
    }
    m.mcq.forEach(function (q, i) {
      var n = i + 1, pick = S.picks[n];
      h += '<div class="q"><div class="qn">س' + n2a(n) + ' • اختيار من متعدد (درجة)</div>' +
        '<div class="qt">' + rich(q.q) + '</div>' + codeBlock(q.code);
      (q.o || []).forEach(function (op, oi) {
        var cls = 'o';
        if (g) { if (oi === q.a) cls += ' ok'; else if (pick === oi) cls += ' bad'; }
        else if (pick === oi) cls += ' sel';
        h += '<button type="button" class="' + cls + '" data-mcq="' + n + '" data-oi="' + oi + '">' + rich(op) + '</button>';
      });
      if (g && q.why) h += '<div class="fb ' + (pick === q.a ? 'ok' : 'bad') + '">' + (pick === q.a ? '✔ صح' : '✘ غلط — الصح: ' + esc((q.o || [])[q.a] || '')) + ' — ' + rich(q.why) + '</div>';
      h += '</div>';
    });
    m.essay.forEach(function (q, i) {
      var n = 5 + i + 1;
      var res = g && g.essays ? g.essays[n] : null;
      h += '<div class="q"><div class="qn">س' + n2a(n) + ' • مقالي (درجتين)</div>' +
        '<div class="qt">' + rich(q.q) + '</div>' + codeBlock(q.code) +
        '<textarea data-txt="' + n + '" placeholder="اكتب إجابتك هنا..."' + (g ? ' disabled' : '') + '>' + esc(S.texts[n] || '') + '</textarea>' +
        '<button type="button" class="mini" data-model="' + n + '"' + (g || (S.texts[n] || '').trim().length < 3 ? ' disabled' : '') + '>✅ تم — شوف الإجابة النموذجية</button>' +
        (S.revealed[n] || g ? '<div class="model"><b>الإجابة النموذجية:</b> ' + rich(q.answer) + '</div>' : '');
      if (res) h += '<div class="fb ' + (res.mark >= MARK_ESSAY * 0.5 ? 'ok' : 'bad') + '">غطّيت ' + n2a(res.covered) + ' من ' + n2a(res.total) + ' عناصر — الدرجة ' + n2a(res.mark) + ' من ' + MARK_ESSAY + '</div>';
      h += '</div>';
    });
    if (!g) {
      h += '</div><div class="foot"><button id="p3mx-sub">📤 تسليم الامتحان</button></div>';
      o.innerHTML = h;
    } else {
      h += '</div>';
      o.innerHTML = h;
    }
    var cb = document.getElementById('p3mx-close'); if (cb) cb.onclick = close;
    var bb = document.getElementById('p3mx-back'); if (bb) bb.onclick = function () { close(); };
    [].slice.call(o.querySelectorAll('[data-mcq]')).forEach(function (b) {
      b.onclick = function () {
        if (S.graded) return;
        S.picks[Number(b.getAttribute('data-mcq'))] = Number(b.getAttribute('data-oi'));
        render();
      };
    });
    [].slice.call(o.querySelectorAll('textarea[data-txt]')).forEach(function (t) {
      t.oninput = function () {
        var n = Number(t.getAttribute('data-txt'));
        S.texts[n] = t.value;
        var mb = o.querySelector('[data-model="' + n + '"]');
        if (mb) mb.disabled = t.value.trim().length < 3;
      };
    });
    [].slice.call(o.querySelectorAll('[data-model]')).forEach(function (b) {
      b.onclick = function () {
        var n = Number(b.getAttribute('data-model'));
        S.revealed[n] = 1;
        render();
      };
    });
    var sb = document.getElementById('p3mx-sub');
    if (sb) sb.onclick = submit;
  }

  function submit() {
    if (S.busy || S.graded) return;
    var m = model(S.key);
    if (!m) return;
    var empty = [];
    m.mcq.forEach(function (q, i) { if (S.picks[i + 1] === undefined) empty.push(i + 1); });
    m.essay.forEach(function (q, i) { if (!String(S.texts[5 + i + 1] || '').trim()) empty.push(5 + i + 1); });
    var msg = document.getElementById('p3mx-msg');
    if (empty.length) {
      if (!msg) {
        msg = document.createElement('div'); msg.id = 'p3mx-msg'; msg.className = 'msg';
        var wrap = document.querySelector('#p3mx-overlay .wrap');
        if (wrap) wrap.appendChild(msg);
      }
      msg.textContent = 'مش هينفع تسلّم: فاضل ' + empty.length + ' سؤال — أرقامهم: ' + empty.join('، ') + '.';
      return;
    }
    S.busy = true;
    var sb = document.getElementById('p3mx-sub'); if (sb) { sb.disabled = true; sb.textContent = '⏳ بنصحّح…'; }
    var mcqScore = 0;
    m.mcq.forEach(function (q, i) { if (S.picks[i + 1] === q.a) mcqScore += MARK_MCQ; });
    var essays = {}, essayScore = 0;
    m.essay.forEach(function (q, i) {
      var n = 5 + i + 1;
      var groups = q.keys || [];
      var covered = coverGroups(S.texts[n] || '', groups);
      var total = groups.length || 1;
      var mark = Math.round((covered / total) * MARK_ESSAY * 10) / 10;
      essays[n] = { covered: covered, total: total, mark: mark };
      essayScore += mark;
    });
    essayScore = Math.round(essayScore * 10) / 10;
    S.graded = {
      mcqScore: mcqScore, essayScore: essayScore,
      total: Math.round((mcqScore + essayScore) * 10) / 10, essays: essays, saved: false
    };
    saveLocal();
    saveAccount().then(function () {
      try {
        var cs = window.cloudStore, au = cs && cs.auth && cs.auth.currentUser;
        S.graded.saved = !!(au && au.uid);
      } catch (e) { }
      S.busy = false;
      render();
    });
  }

  function inP3Exam() { return /^#prep3\/exam/.test(location.hash || ''); }
  function paintCard(card) {
    var saved = loadLocal();
    [].slice.call(card.querySelectorAll('[data-k]')).forEach(function (b) {
      var k = b.getAttribute('data-k');
      var r = saved[k];
      b.className = r ? 'done' : '';
      b.textContent = 'نموذج ' + b.getAttribute('data-n') + (r ? ' — ' + n2a(r.s) + ' / ' + MAX : '');
    });
  }
  function mount() {
    var old = document.getElementById('p3mx-card');
    if (!inP3Exam()) { if (old) old.remove(); return; }
    if (old) { paintCard(old); return; }
    var wrap = document.querySelector('#prep3-root .p3-wrap') || document.querySelector('.p3-wrap');
    if (!wrap) return;
    css();
    var card = document.createElement('div');
    card.id = 'p3mx-card';
    var names = { a: 'أ', b: 'ب', c: 'ج', d: 'د', e: 'هـ' };
    var btns = '';
    Object.keys(names).forEach(function (k) {
      btns += '<button type="button" data-k="' + k + '" data-n="' + names[k] + '">نموذج ' + names[k] + '</button>';
    });
    card.innerHTML = '<h3>📝 نماذج امتحان الترم الأول (أ-هـ)</h3>' +
      '<p>خمس أوراق امتحان كاملة على منهج الترم: كل نموذج 15 سؤال — 5 اختيار من متعدد + 10 مقالي — الدرجة من 25. الاختياري بيتصحح لوحده، والمقالي بيتصحح بعناصر الإجابة، والإجابة النموذجية بتظهر بعد ما تكتب.</p>' +
      '<div class="row">' + btns + '</div>';
    wrap.insertBefore(card, wrap.firstChild);
    [].slice.call(card.querySelectorAll('[data-k]')).forEach(function (b) {
      b.onclick = function () { start(b.getAttribute('data-k')); };
    });
    paintCard(card);
  }
  function start(key) {
    loadData().then(function (ok) {
      if (!ok) { alert('مقدرتش أحمّل النماذج دلوقتي — جرّب تحدّث الصفحة.'); return; }
      S.key = key; S.graded = null; S.picks = {}; S.texts = {}; S.revealed = {}; S.open = true; S.busy = false;
      render();
    });
  }
  window.p3ModelsOpen = start;

  setInterval(mount, 1200);
  window.addEventListener('hashchange', function () { setTimeout(mount, 400); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(mount, 900); });
  else setTimeout(mount, 900);
})();
