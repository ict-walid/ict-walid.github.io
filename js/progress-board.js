/* لوحة المعلم: متابعة تقدم كل طالب في كل درس (المكتمل + الأسئلة المحلولة) للترمين.
   قراءة فقط: لا تكتب أي بيانات ولا تغيّر محتوى المنهج. */
(function () {
  'use strict';
  if (window.__pbLoaded) return; window.__pbLoaded = true;

  var S = { retried: false, term: 1, picks: {}, state: 'idle', at: 0, loading: false, t2: null, t2state: 'idle', open: {}, n: 0, keys: null, keysState: 'idle' };
  var MIN_WORDS = 10;
  function latn(s) { return String(s == null ? '' : s).replace(/[\u0660-\u0669]/g, function (d) { return '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'.indexOf(d); }); }
  function wc(v) { v = String(v || '').trim(); return v ? v.split(/\s+/).length : 0; }

  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function reg() { try { return (typeof studentsRegistry !== 'undefined' && studentsRegistry) ? studentsRegistry : {}; } catch (e) { return {}; } }
  /* بنكشف صفوف الدروس للقراءة بس (تصدير الدرجات بيستخدمها) */
  window.ictLessonRows = function () {
    var out = [];
    try {
      var reg0 = (typeof window.ictRegistry === 'function') ? (window.ictRegistry() || {}) : reg();
      if (!reg0 || !Object.keys(reg0).length) reg0 = reg();
      var list0 = [];
      Object.keys(reg0).forEach(function (k) {
        var st0 = reg0[k];
        if (!st0 || st0.username === 'mr_walid_preview') return;
        list0.push({ key: String(st0.uid || k), st: st0 });
      });
      list0.sort(function (a, b) { return String(a.st.fullName || a.st.username).localeCompare(String(b.st.fullName || b.st.username), 'ar'); });
      list0.forEach(function (pair) {
        var st = pair.st, uid0 = pair.key;
        var picksOk = S.state === 'ok' && S.picks[uid0] !== undefined;
        var picks = S.picks[uid0] || {};
        var rows = [];
        t1Struct().forEach(function (ch) {
          ch.lessons.forEach(function (L) {
            var r = t1Row(st, L, picks, picksOk);
            rows.push({ lid: L.id, title: L.title, unit: ch.title, done: !!r.done, mS: r.mS, mT: r.mT, eS: r.eS, eT: r.eT, scG: r.scG, scT: r.scT, picksOk: picksOk });
          });
        });
        out.push({ uid: uid0, name: st.fullName || st.username || '', code: st.regCode || st.username || '', lessons: rows });
      });
      return out;
    } catch (e) { try { window.__pbDiag = String((e && e.stack) || e).slice(0, 300); } catch (e2) { } return out; }
  };
  function students() {
    return Object.values(reg()).filter(function (s) { return s && s.uid && s.username !== 'mr_walid_preview'; })
      .sort(function (a, b) { return String(a.fullName || a.username).localeCompare(String(b.fullName || b.username), 'ar'); });
  }
  function timeout(p, ms) { return Promise.race([p, new Promise(function (_, rej) { setTimeout(function () { rej({ code: 'timeout' }); }, ms); })]); }

  /* ---------- بيانات الترم الأول ---------- */
  var T1 = null;
  function t1Struct() {
    if (T1) return T1;
    if (typeof CURRICULUM_DATA === 'undefined') return [];
    var gq = {};
    try { GRADED_QUESTIONS.forEach(function (q) { String(q.lesson).split('/').forEach(function (l) { l = l.trim(); (gq[l] = gq[l] || []).push(q.id); }); }); } catch (e) {}
    T1 = CURRICULUM_DATA.map(function (c) {
      return { id: c.id, title: c.title, lessons: c.lessons.map(function (l) {
        var items = (typeof T1_QUESTIONS !== 'undefined' && T1_QUESTIONS[l.id]) ? T1_QUESTIONS[l.id] : ((typeof T1_ASSESS !== 'undefined' && T1_ASSESS[l.id]) || []);
        var mcq = [], essay = [];
        items.forEach(function (x, i) { if (x.qtype === 'موضوعي' && x.mcq) mcq.push(i); else essay.push(i); });
        return { id: l.id, title: l.title, mcq: mcq, essay: essay, prac: gq[l.id] || [] };
      }) };
    });
    return T1;
  }
  /*
     صف الطالب في متابعة تانية بكالوريا: لكل درس مكتمل ولا لأ، وكام سؤال اتحل.
     بيقرا نفس بيانات الطالب (picks/drafts) — قراءة بس.
   */
  function t1Row(st, L, picks, picksOk) {
    var legacy = (st.completedLessons || []).indexOf(L.id) !== -1;
    var sp = st.solvedPractice || [];
    var pS = L.prac.filter(function (id) { return sp.indexOf(id) !== -1; }).length;
    var mS = 0, eS = 0;
    if (picksOk) {
      L.mcq.forEach(function (i) { if (picks['assess-' + L.id + '-' + i] !== undefined || picks['comp-' + L.id + '-' + i] !== undefined) mS++; });
      L.essay.forEach(function (i) {
        if (wc(picks['essay:assess-' + L.id + '-' + i]) >= MIN_WORDS || wc(picks['essay:comp-' + L.id + '-' + i]) >= MIN_WORDS) eS++;
      });
    }
    var scG = 0, scT = 0;
    var km = (S.keys && S.keys[L.id] && S.keys[L.id].mcq) ? S.keys[L.id].mcq : null;
    if (km) {
      for (var ki = 0; ki < km.length; ki++) {
        if (km[ki] === null || km[ki] === undefined) continue;
        scT++;
        var pv = picks['assess-' + L.id + '-' + ki];
        if (pv === undefined) pv = picks['comp-' + L.id + '-' + ki];
        if (pv !== undefined && pv !== null && pv !== '' && Number(pv) === Number(km[ki])) scG++;
      }
    }
    var aT = L.mcq.length + L.essay.length;
    var auto = picksOk && aT > 0 && mS === L.mcq.length && eS === L.essay.length;
    return { id: L.id, title: L.title, done: picksOk ? auto : legacy, legacy: legacy && !auto, mS: mS, mT: L.mcq.length, eS: eS, eT: L.essay.length, pS: pS, pT: L.prac.length, picksOk: picksOk, scG: scG, scT: scT };
  }

  /* ---------- بيانات الترم التاني ---------- */
  function t2Row(st, L, flash) {
    var done = (st.completedLessons || []).indexOf('t2l:' + L.id) !== -1;
    var mc = st.masteredCards || [], tot = 0, got = 0;
    flash.forEach(function (x, gi) { if (x[0] === L.id) { tot++; if (mc.indexOf('t2c:' + L.id + ':' + gi) !== -1) got++; } });
    return { id: L.id, title: L.title, done: done, cS: got, cT: tot };
  }

  /* ---------- التحميل ---------- */
  function loadPicks(force) {
    var cs = window.cloudStore;
    if (!cs || !cs.ready || !cs.db) return Promise.resolve();
    if (S.loading) return Promise.resolve();
    if (!force && Date.now() - S.at < 45000) return Promise.resolve();
    var list = students(); if (!list.length) return Promise.resolve();
    S.loading = true; paintToolbar();
    var denied = 0, okc = 0, picks = {};
    return Promise.all(list.map(function (st) {
      var dref = function (n) { return cs.doc(cs.db, 'artifacts', cs.appId, 'public', 'data', 'students', st.uid, 'assessData', n); };
      return timeout(cs.getDoc(dref('picks')), 30000).then(function (snap) {
        return timeout(cs.getDoc(dref('drafts')), 30000).catch(function () { return null; }).then(function (ds) { return [snap, ds]; });
      }).then(function (pair) {
        var snap = pair[0], ds = pair[1];
        okc++;
        var a = snap.exists() ? ((snap.data() && snap.data().picks) || {}) : {};
        var b = (ds && ds.exists && ds.exists()) ? ((ds.data() && ds.data().drafts) || {}) : {};
        picks[st.uid] = Object.assign({}, a, b);
      }).catch(function (e) { if (e && (e.code === 'permission-denied' || /permission/i.test(String(e.message || '')))) denied++; });
    })).then(function () {
      S.picks = picks; S.at = Date.now(); S.state = okc > 0 ? 'ok' : (denied > 0 ? 'denied' : 'error');
      if (S.state === 'error' && !S.retried) { S.retried = true; setTimeout(function () { loadPicks(true); }, 4000); }
    }).catch(function () { S.state = 'error'; }).then(function () { S.loading = false; render(); });
  }
  /* مفاتيح الموضوعي من السيرفر (للمعلم بس) — عشان نحسب درجة كل درس من إجابات الطالب المحفوظة */
  function tkn() {
    var cs = window.cloudStore;
    if (!cs || !cs.auth || !cs.auth.currentUser) return Promise.resolve('');
    try { return cs.auth.currentUser.getIdToken(); } catch (e) { return Promise.resolve(''); }
  }
  /*
     مفاتيح التصحيح من السيرفر. من غيرها الأرقام بتظهر «—» بدل نسب غلط.
   */
  function loadKeys() {
    if (S.keys || S.keysState === 'loading') return;
    S.keysState = 'loading';
    tkn().then(function (tk) {
      var url = String(window.SERVER_URL || '').replace(/\/+$/, '');
      if (!url || !tk) { S.keysState = 'error'; return null; }
      return fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ action: 'teacher.answers', lesson: 'all', token: tk }), redirect: 'follow' })
        .then(function (r) { return r.json(); }).then(function (d) {
          if (d && d.ok && d.keys) { S.keys = d.keys; S.keysState = 'ok'; } else { S.keysState = 'error'; }
        });
    }).catch(function () { S.keysState = 'error'; }).then(function () { try { render(); } catch (e) {} });
  }
  function loadT2() {
    if (S.t2 || S.t2state === 'loading') return;
    if (typeof t2Load !== 'function') { S.t2state = 'error'; return; }
    S.t2state = 'loading';
    Promise.all([t2Load('index'), t2Load('flash')]).then(function (r) { S.t2 = { idx: r[0], flash: r[1] }; S.t2state = 'ok'; render(); })
      .catch(function () { S.t2state = 'error'; render(); });
  }

  /* ---------- الرسم ---------- */
  var CARD = 'bg-white dark:bg-slate-800 rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4';
  var ROW = 'rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700/40 p-3 space-y-2';

  function bar(s, t, color) {
    var p = t ? Math.round(s * 100 / t) : 0;
    return '<div class="h-2 rounded-full bg-slate-200 dark:bg-slate-600 overflow-hidden" role="progressbar" aria-valuenow="' + p + '" aria-valuemin="0" aria-valuemax="100">' +
      '<div class="h-2 rounded-full ' + (color || 'bg-emerald-500') + '" style="width:' + p + '%"></div></div>';
  }
  function badge(done, legacy) {
    if (done) return '<span class="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900 text-xs font-extrabold whitespace-nowrap">✅ مكتمل</span>';
    if (legacy) return '<span class="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-extrabold whitespace-nowrap">⚠️ علّمها بنفسه</span>';
    return '<span class="px-2.5 py-1 rounded-full bg-slate-200 text-slate-800 text-xs font-extrabold whitespace-nowrap">⬜ لم يُكمل</span>';
  }
  function chip(txt, cls) { return '<span class="px-2 py-0.5 rounded-lg text-xs font-bold ' + cls + '">' + txt + '</span>'; }

  function t1Block(st) {
    var picksOk = S.state === 'ok' && S.picks[st.uid] !== undefined, picks = S.picks[st.uid] || {};
    var done = 0, solved = 0, total = 0, html = '', gS = 0, gT = 0;
    /* الأرقام الكبيرة بنفس تعريف شاشة الطالب: الموضوعي + التدريب، والمقالي في شيب لوحده.
       التدريب بيتحسب مرة واحدة لكل سؤال، حتى لو السؤال مربوط بأكتر من درس. */
    var pracIds = {}, pracSolved = {}, essS = 0, essT = 0;
    t1Struct().forEach(function (ch) { ch.lessons.forEach(function (L) { (L.prac || []).forEach(function (id) { pracIds[id] = 1; }); }); });
    (st.solvedPractice || []).forEach(function (id) { if (pracIds[id]) pracSolved[id] = 1; });
    t1Struct().forEach(function (ch) {
      html += '<div class="pt-2 text-xs font-extrabold text-slate-700 dark:text-slate-200">' + esc(ch.title) + '</div>';
      ch.lessons.forEach(function (L) {
        var r = t1Row(st, L, picks, picksOk);
        var aT = r.mT + r.eT, aS = r.mS + r.eS;
        if (r.done) done++;
        solved += (picksOk ? r.mS : 0); total += (picksOk ? r.mT : 0);
        if (picksOk) { essS += r.eS; essT += r.eT; }
        if (picksOk && r.scT && r.mT > 0 && r.mS === r.mT) { gS += r.scG; gT += r.scT; }
        var warn = r.legacy && picksOk && aT > 0 && aS < aT;
        var q = picksOk
          ? chip('موضوعي ' + r.mS + '/' + r.mT, r.mS ? 'bg-blue-100 text-blue-900' : 'bg-slate-200 text-slate-700') + ' ' +
            chip('مقالي ' + r.eS + '/' + r.eT, r.eS ? 'bg-blue-100 text-blue-900' : 'bg-slate-200 text-slate-700')
          : chip('أسئلة التقييم غير متاحة', 'bg-slate-200 text-slate-700');
        if (r.pT) q += ' ' + chip('تدريب ' + r.pS + '/' + r.pT, r.pS ? 'bg-teal-100 text-teal-900' : 'bg-slate-200 text-slate-700');
        if (picksOk && r.scT && r.mT > 0 && r.mS === r.mT) q += ' ' + chip('صح ' + r.scG + '/' + r.scT, r.scG ? 'bg-indigo-100 text-indigo-900' : 'bg-slate-200 text-slate-700');
        html += '<div class="' + ROW + '"><div class="flex flex-wrap items-center justify-between gap-2">' +
          '<div class="text-sm font-bold text-slate-900 dark:text-white" style="flex:1 1 10rem">' + esc(r.id) + ' - ' + esc(r.title) + '</div>' + badge(r.done, r.legacy) + '</div>' +
          '<div class="flex flex-wrap items-center gap-1.5">' + q + '</div>' +
          bar(picksOk ? aS : r.pS, picksOk ? aT : r.pT, warn ? 'bg-amber-500' : 'bg-emerald-500') +
          (warn ? '<div class="text-xs font-extrabold text-amber-800 dark:text-amber-300">⚠ علّم الدرس مكتملًا بنفسه من قبل، ولسه حل ' + aS + ' من ' + aT + ' سؤال — مش محسوب مكتمل</div>' : '') + '</div>';
      });
    });
    var pracT = Object.keys(pracIds).length, pracS = Object.keys(pracSolved).length;
    return { html: html, done: done, solved: solved + pracS, total: total + pracT,
      objS: solved, objT: total, essS: essS, essT: essT, pracS: pracS, pracT: pracT, gS: gS, gT: gT,
      nd: t1Struct().reduce(function (n, c) { return n + c.lessons.length; }, 0), picksOk: picksOk };
  }
  function t2Block(st) {
    var idx = S.t2.idx, flash = S.t2.flash, done = 0, c = 0, ct = 0, html = '', nd = 0;
    idx.chapters.forEach(function (ch) {
      html += '<div class="pt-2 text-xs font-extrabold text-slate-700 dark:text-slate-200">' + esc(ch.id) + ' - ' + esc(ch.title) + '</div>';
      ch.lessons.forEach(function (L) {
        var r = t2Row(st, L, flash); nd++;
        if (r.done) done++; c += r.cS; ct += r.cT;
        html += '<div class="' + ROW + '"><div class="flex flex-wrap items-center justify-between gap-2">' +
          '<div class="text-sm font-bold text-slate-900 dark:text-white" style="flex:1 1 10rem">' + esc(r.id) + ' - ' + esc(r.title) + '</div>' + badge(r.done, r.legacy) + '</div>' +
          '<div class="flex flex-wrap items-center gap-1.5">' + chip('بطاقات متقنة ' + r.cS + '/' + r.cT, r.cS ? 'bg-teal-100 text-teal-900' : 'bg-slate-200 text-slate-700') + '</div>' +
          bar(r.cS, r.cT) + '</div>';
      });
    });
    return { html: html, done: done, c: c, ct: ct, nd: nd };
  }


  /* ---------- ملخص لكل درس: مين أكمل ومين لسه ---------- */
  function summaryT1() {
    var list = students(); if (!list.length) return '';
    var rows = '';
    t1Struct().forEach(function (ch) {
      ch.lessons.forEach(function (L) {
        var ok = [], no = [];
        list.forEach(function (st) {
          var picksOk = S.state === 'ok' && S.picks[st.uid] !== undefined;
          var r = t1Row(st, L, S.picks[st.uid] || {}, picksOk);
          (r.done ? ok : no).push(String(st.fullName || st.username));
        });
        rows += '<div class="' + ROW + '"><div class="flex flex-wrap items-center justify-between gap-2">' +
          '<div class="text-sm font-bold text-slate-900 dark:text-white" style="flex:1 1 10rem">' + esc(L.id) + ' - ' + esc(L.title) + '</div>' +
          chip('أكمل ' + ok.length + '/' + list.length, ok.length === list.length ? 'bg-emerald-100 text-emerald-900' : 'bg-blue-100 text-blue-900') + '</div>' +
          (no.length
            ? '<div class="text-xs font-bold text-rose-700 dark:text-rose-300 leading-relaxed">لسه ماكملوش: ' + no.map(esc).join('، ') + '</div>'
            : '<div class="text-xs font-bold text-emerald-700 dark:text-emerald-300">الكل أكمل ✅</div>') +
          '</div>';
      });
    });
    return '<details class="rounded-2xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800">' +
      '<summary class="cursor-pointer list-none p-3.5 font-extrabold text-sm text-slate-900 dark:text-white">📋 مين أكمل كل درس ومين لسه (ملخص سريع) ▾</summary>' +
      '<div class="px-3.5 pb-3.5 space-y-2">' + rows + '</div></details>';
  }

  function studentHtml(st) {
    var isT2 = S.term === 2, sum, body;
    if (isT2) {
      var b2 = t2Block(st); body = b2.html;
      sum = chip('دروس ' + b2.done + '/' + b2.nd, 'bg-blue-100 text-blue-900') + ' ' + chip('بطاقات ' + b2.c + '/' + b2.ct, 'bg-teal-100 text-teal-900');
    } else {
      var b = t1Block(st); body = b.html;
      sum = chip('دروس مكتملة ' + b.done + '/' + b.nd, 'bg-blue-100 text-blue-900') + ' ' +
        chip((b.picksOk ? 'أسئلة محلولة ' : 'تدريب محلول ') + b.solved + '/' + b.total, 'bg-teal-100 text-teal-900') +
        (b.essT ? ' ' + chip('مقالي ' + b.essS + '/' + b.essT, 'bg-amber-100 text-amber-900') : '') +
        (b.gT ? ' ' + chip('صح كلي ' + b.gS + '/' + b.gT, 'bg-indigo-100 text-indigo-900') : '');
    }
    var key = S.term + ':' + st.uid;
    return '<details data-pb-key="' + esc(key) + '"' + (S.open[key] ? ' open' : '') + ' class="rounded-2xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800">' +
      '<summary class="cursor-pointer list-none p-3.5 flex flex-wrap items-center justify-between gap-2">' +
      '<span class="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white">' + esc(st.fullName || st.username) + '</span>' +
      '<span class="flex flex-wrap items-center gap-1.5">' + sum + ' <span class="text-xs text-slate-500">▾</span></span></summary>' +
      '<div class="px-3.5 pb-3.5 space-y-2">' + body + '</div></details>';
  }

  function tabBtn(n, label) {
    var on = S.term === n;
    return '<button type="button" data-pb-term="' + n + '" class="px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition ' +
      (on ? 'bg-blue-700 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-200') + '">' + label + '</button>';
  }
  function toolbarHtml() {
    var t = S.at ? latn(new Date(S.at).toLocaleTimeString('ar-EG-u-nu-latn', { hour: '2-digit', minute: '2-digit' })) : '—';
    return '<div class="flex flex-wrap items-center justify-between gap-2"><div class="flex gap-2">' + tabBtn(1, 'الترم الأول') + tabBtn(2, 'الترم التاني') + '</div>' +
      '<div class="flex items-center gap-2"><span class="text-xs font-bold text-slate-500 dark:text-slate-400">آخر تحديث: ' + t + '</span>' +
      '<button type="button" data-pb-refresh="1" class="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-extrabold hover:bg-slate-200 transition">' + (S.loading ? '⏳ جاري التحميل' : '🔄 تحديث') + '</button></div></div>';
  }
  function paintToolbar() { var h = document.getElementById('pb-toolbar'); if (h) h.innerHTML = toolbarHtml(); }

  function noteHtml() {
    if (S.term === 2) return '<div class="text-xs font-bold text-slate-600 dark:text-slate-300 leading-relaxed">الترم التاني مقفول على الطلاب حاليًا. هنا بتظهر الدروس اللي علّموها مكتملة والبطاقات اللي أتقنوها. أسئلة الترم التاني التدريبية لا يُحفظ لها حل لكل سؤال في حساب الطالب.</div>';
    var n = '<div class="text-xs font-bold text-slate-600 dark:text-slate-300 leading-relaxed">كل درس: الدرس مايتحسبش مكتمل غير لما الطالب يحل كل أسئلته — الموضوعي بعد تسليم الدرس، والمقالي بإجابة مكتوبة ' + MIN_WORDS + ' كلمات فأكثر، وعدد الأسئلة اللي حلها فعلًا بيتحسب جنب كل درس. أي درس عليه «⚠️ علّمها بنفسه» معناه الطالب علّمه مكتمل قبل تشغيل الشرط، ومش محسوب مكتمل حتى يحل باقي الأسئلة.</div>';
    n += '<div class="text-xs font-bold text-slate-600 dark:text-slate-300 leading-relaxed">«صح X/Y» بيظهر لما الطالب يجاوب كل أسئلة الاختياري في الدرس = عدد إجاباته الصح من إجمالي أسئلة الاختياري، محسوبة من إجاباته المحفوظة على حسابه بنفس مفاتيح التصحيح — نفس الدرجة اللي بيشوفها بعد التسليم.</div>';
    if (S.keysState === 'error') n += '<div class="rounded-xl p-3 text-xs font-extrabold bg-amber-50 text-amber-900 border border-amber-300">مفاتيح التصحيح مش محمّلة، فدرجات الدروس مش ظاهرة دلوقتي — اضغط تحديث.</div>';
    if (S.state === 'denied') n += '<div class="rounded-xl p-3 text-xs font-extrabold bg-amber-50 text-amber-900 border border-amber-300 leading-relaxed">⚠ إجابات أسئلة التقييم مش ظاهرة لأن قاعدة القراءة في Firebase لسه مش مفعّلة (خطوة واحدة). الدروس المكتملة وأسئلة التدريب ظاهرين.</div>';
    else if (S.state === 'error') n += '<div class="rounded-xl p-3 text-xs font-extrabold bg-amber-50 text-amber-900 border border-amber-300">تعذر تحميل إجابات الأسئلة، اضغط تحديث.</div>';
    return n;
  }

  /*
     بترسم كارت «متابعة حل الدروس لكل طالب» وبتحدّثه كل دقيقة.
   */
  function render() {
    try {
      var host = ensure(); if (!host) return;
      var list = students();
      var body;
      if (!list.length) body = '<div class="p-4 text-center text-sm font-bold text-slate-500">لا يوجد طلاب مسجلون بعد.</div>';
      else if (S.term === 2 && S.t2state !== 'ok') body = '<div class="p-4 text-center text-sm font-bold text-slate-500">' + (S.t2state === 'error' ? 'تعذر تحميل بيانات الترم التاني.' : 'جاري تحميل الترم التاني...') + '</div>';
      else body = list.map(studentHtml).join('');
      host.innerHTML = '<h3 class="text-lg font-extrabold text-slate-900 dark:text-white">📈 متابعة حل الدروس لكل طالب</h3><div id="pb-toolbar">' + toolbarHtml() + '</div>' + noteHtml() + (S.term === 1 && list.length ? summaryT1() : '') + '<div class="space-y-2.5">' + body + '</div>';
    } catch (e) {}
  }

  function ensure() {
    var list = document.getElementById('td-students-list');
    if (!list) return null;
    var card = list.parentElement;
    var host = document.getElementById('pb-card');
    if (!host) {
      host = document.createElement('div'); host.id = 'pb-card'; host.className = CARD;
      card.parentElement.insertBefore(host, card);
      host.addEventListener('click', function (ev) {
        var t = ev.target.closest && ev.target.closest('button'); if (!t) return;
        if (t.getAttribute('data-pb-term')) { S.term = parseInt(t.getAttribute('data-pb-term'), 10); if (S.term === 2) loadT2(); render(); }
        else if (t.getAttribute('data-pb-refresh')) { loadPicks(true); S.keysState = 'idle'; loadKeys(); S.t2 = null; S.t2state = 'idle'; if (S.term === 2) loadT2(); }
      });
      host.addEventListener('toggle', function (ev) { var d = ev.target; if (d && d.getAttribute && d.getAttribute('data-pb-key')) S.open[d.getAttribute('data-pb-key')] = d.open; }, true);
    }
    return host;
  }

  function onDash() { render(); loadPicks(false); loadKeys(); }
  function wrap() {
    var f = window.renderTeacherDashboard;
    if (typeof f !== 'function' || f.__pb) return;
    var g = function () { var r = f.apply(this, arguments); try { onDash(); } catch (e) {} return r; };
    g.__sg = f.__sg; g.__pb = true;
    window.renderTeacherDashboard = g;
  }
  wrap();
  /* تحديث دوري هادئ طالما لوحة المعلم ظاهرة */
  setInterval(function () {
    var h = document.getElementById('pb-card');
    if (h && h.offsetParent !== null && !document.hidden) loadPicks(false);
  }, 60000);
})();
/* عمود «النهائي» ودرجات الشامل في لوحة المعلم:
   ملف الطالب في Firestore مبقاش بيحمل درجات، فالقراءة من السيرفر (teacher.progress بالـ uid). */
(function () {
  if (window.__tdFinLoaded) return; window.__tdFinLoaded = true;
  var tries = 0, runs = 0;
  function tokenP() {
    var cs = window.cloudStore;
    if (!cs || !cs.auth || !cs.auth.currentUser) return Promise.resolve('');
    try { return cs.auth.currentUser.getIdToken(); } catch (e) { return Promise.resolve(''); }
  }
  function call(uid, tk) {
    var url = String(window.SERVER_URL || '').replace(/\/+$/, '');
    if (!url || !tk) return Promise.resolve(null);
    return fetch(url, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify({ action: 'teacher.progress', uid: uid, token: tk }), redirect: 'follow'
    }).then(function (r) { return r.json(); }).catch(function () { return null; });
  }
  function paint(el, d) {
    var uid = el.getAttribute('data-tdfin');
    var st = typeof studentsRegistry !== 'undefined' && studentsRegistry[uid];
    var f = typeof window.ictActiveServerFinal === 'function' ? window.ictActiveServerFinal(st, d.final) : d.final;
    /*
       الخانة دي بتاعة «الاختبار النهائي» بس. زمان كانت بتتحط فيها درجات الشامل
       كمان، فكانت تطلع «شامل 1: 40.36/50» تحت عنوان «الاختبار النهائي» —
       والطالب اللي ما حلّش النهائي كان بيبان كإنه حلّه. شامل بقت في tooltip بس.
    */
    el.textContent = (f && Number(f.t) > 0) ? (f.r + '/' + f.t + ' (' + f.pct + '%)') : '—';
    var u = d.units || {}, uk = Object.keys(u).sort(), sh = [];
    uk.forEach(function (k) {
      var x = u[k];
      if (x && Number(x.t) > 0) sh.push((k === 'term' ? 'الترم' : k) + ': ' + x.s + '/' + x.t);
    });
    if (sh.length) el.setAttribute('title', 'شامل ' + sh.join(' • '));
    el.setAttribute('data-tdfin-done', '1');
  }
  function pending() {
    return [].slice.call(document.querySelectorAll('[data-tdfin]')).filter(function (el) {
      return el.getAttribute('data-tdfin-done') !== '1' && el.getAttribute('data-tdfin') ;
    });
  }
  function run() {
    runs++;
    var els = pending();
    if (!els.length) return;
    tokenP().then(function (tk) {
      if (!tk) { if (tries++ < 20) setTimeout(run, 1500); return; }
      /* طلب واحد لكل الخلايا الظاهرة بدل طلب لكل طالب */
      var uids = [];
      els.forEach(function (el) {
        var u = el.getAttribute('data-tdfin');
        if (u && uids.indexOf(u) < 0) uids.push(u);
        el.setAttribute('data-tdfin-done', '1');
      });
      var burl = String(window.SERVER_URL || '').replace(/\/+$/, '');
      if (!burl || !uids.length) return;
      fetch(burl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify({ action: 'teacher.progress.batch', token: tk, uids: uids }), redirect: 'follow' })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          var got = (j && j.ok && j.byUid) ? j.byUid : {};
          els.forEach(function (el) {
            var d = got[el.getAttribute('data-tdfin')];
            if (d) { try { paint(el, d); } catch (e) {} }
          });
        })
        .catch(function () { els.forEach(function (el) { el.removeAttribute('data-tdfin-done'); }); });
    });
  }
  var t = null;
  function soon() { if (t) return; t = setTimeout(function () { t = null; run(); }, 600); }
  if (typeof MutationObserver !== 'undefined') new MutationObserver(soon).observe(document.documentElement, { childList: true, subtree: true });
  var iv = setInterval(function () { if (runs > 60) return clearInterval(iv); if (pending().length) run(); }, 3000);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', soon); else soon();
})();
