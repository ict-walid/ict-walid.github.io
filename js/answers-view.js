/* لوحة المعلم: عرض إجابات الطلاب المقالية — في الدروس وفي الامتحانات الشاملة.
   قراءة فقط: لا يكتب أي بيانات ولا يغيّر أي شيء في حساب الطالب.
   بيانات الدروس: assessData/picks + assessData/drafts (نفس المسار اللي بتقرأه بطاقة متابعة الدروس).
   بيانات الامتحانات: examLog/examScores المحفوظة في حساب الطالب نفسه. */
(function () {
  'use strict';
  if (window.__avLoaded) return; window.__avLoaded = true;

  function latn(s) { return String(s == null ? '' : s).replace(/[\u0660-\u0669]/g, function (d) { return '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'.indexOf(d); }); }

  /*
     الامتحانات اللي بتظهر في تاب «الامتحانات» في الكارت. لو ضفت امتحان جديد،
     ضيف سطر هنا بالمفتاح اللي بيتحفظ في حساب الطالب (1/2/3/4/term/final).
   */
  var EXAMS = [
    { k: '1', name: 'شامل 1' }, { k: '2', name: 'شامل 2' }, { k: '3', name: 'شامل 3' }, { k: '4', name: 'شامل 4' },
    { k: 'term', name: 'شامل الترم الأول' }, { k: 'final', name: 'الاختبار النهائي (موضوعي)' }
  ];
  var LETTERS = ['أ', 'ب', 'ج', 'د'];
  var S = { tab: 'lessons', uid: '', lesson: '', exam: '1', onlyAnswered: true, cache: {}, docAt: {}, loading: {}, state: 'idle', err: '', open: {}, openAll: false, at: 0 };
  var ALL = { loading: false, done: false };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function wc(v) { v = String(v || '').trim(); return v ? v.split(/\s+/).length : 0; }
  function reg() { try { return (typeof studentsRegistry !== 'undefined' && studentsRegistry) ? studentsRegistry : {}; } catch (e) { return {}; } }
  /* حساب الاختبار الداخلي مش طالب حقيقي: مش بنعرضه في قايمة الطلاب */
  function isTestAccount(s, k) {
    var marks = [String(s.uid || ''), String(k || ''), String(s.email || ''), String(s.username || ''), String(s.fullName || '')];
    for (var i = 0; i < marks.length; i++) {
      var v = marks[i].toLowerCase();
      if (v === 'rbthqdit4bua0gukfqn k0egifpv1'.replace(/ /g, '')) return true;
      if (v.indexOf('instinct.t2test') === 0) return true;
      if (v.indexOf('instinct test') === 0) return true;
      if (v.indexOf('اختبار instinct') === 0) return true;
    }
    return false;
  }
  function uidLike(v) { return /^[A-Za-z0-9]{20,}$/.test(String(v || '')); }
  function students() {
    var r = reg(), out = [];
    Object.keys(r).forEach(function (k) {
      var s = r[k];
      if (!s || s.username === 'mr_walid_preview') return;
      if (isTestAccount(s, k)) return;
      var uid = uidLike(s.uid) ? String(s.uid) : (uidLike(k) ? String(k) : '');
      if (!uid) return;   /* مفتاح السجل مش معرّف حساب Firebase، فمينفعش نقرأ بيه بيانات طالب */
      out.push(Object.assign({}, s, { uid: uid }));
    });
    return out.sort(function (a, b) { return String(a.fullName || a.username).localeCompare(String(b.fullName || b.username), 'ar'); });
  }
  function studentByUid(uid) {
    var r = reg();
    if (!uid) return null;
    if (r[uid]) return r[uid];
    var ks = Object.keys(r);
    for (var j = 0; j < ks.length; j++) { if (String(ks[j]) === String(uid)) return r[ks[j]]; }
    var vals = Object.keys(r).map(function (k) { return r[k]; });
    for (var i = 0; i < vals.length; i++) { if (vals[i] && String(vals[i].uid) === String(uid)) return vals[i]; }
    return null;
  }
  function isTeacher() { try { return !!(appState && appState.isTeacherMode); } catch (e) { return false; } }
  /* درجة النهائي المعتمدة، من نفس قراءة جدول المعلم. */
  function srvFor(st) {
    return typeof window.ictServerFinalOf === 'function' ? window.ictServerFinalOf(st) : null;
  }
  function cs() { var c = window.cloudStore; return (c && c.ready && c.db) ? c : null; }
  function timeout(p, ms) { return Promise.race([p, new Promise(function (_, rej) { setTimeout(function () { rej({ code: 'timeout' }); }, ms); })]); }


  /* ---------- مفاتيح التقييمات من السيرفر (توكن المعلم) بدل ملف البيانات العام ---------- */
  var ASSESS = null, ASSESS_ST = 0;
  function A(lid) { return ASSESS ? (ASSESS[lid] || null) : null; }
  function keysReady() { return !!ASSESS; }
  function tokP() {
    try {
      var c = cs(), cu = c && c.auth && c.auth.currentUser;
      if (!cu) return Promise.resolve('');
      return cu.getIdToken().then(function (t) { return t || ''; }).catch(function () { return ''; });
    } catch (e) { return Promise.resolve(''); }
  }
  function mergeKeys(keys) {
    var out = {};
    Object.keys(keys || {}).forEach(function (lid) {
      var base = (typeof T1_QUESTIONS !== 'undefined' && T1_QUESTIONS[lid]) ? T1_QUESTIONS[lid] : [];
      var k = keys[lid] || {}, mcq = k.mcq || [], ess = k.essay || [];
      out[lid] = base.map(function (x, i) {
        var o = {}, p;
        for (p in x) o[p] = x[p];
        if (typeof mcq[i] === 'number') {
          o.qtype = 'موضوعي';
          o.mcq = {}; for (p in (x.mcq || {})) o.mcq[p] = x.mcq[p];
          o.mcq.correct = mcq[i];
        } else if (ess[i]) {
          o.a = ess[i];
        }
        return o;
      });
    });
    return out;
  }
  /*
     بتجيب مفاتيح التصحيح من السيرفر (teacher.answers). من غيرها الشاشة بتقول
     «مفتاح التصحيح مش محمّل» بدل ما تعرض درجات غلط.
   */
  function loadKeys() {
    if (ASSESS_ST !== 0) return;
    if (!isTeacher()) return;
    ASSESS_ST = 1;
    var url = String(window.SERVER_URL || '').replace(/\/+$/, '');
    tokP().then(function (tk) {
      if (!url || !tk) { ASSESS_ST = 0; return null; }
      return fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify({ action: 'teacher.answers', token: tk }), redirect: 'follow' })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (!j || !j.ok || !j.keys) { ASSESS_ST = 0; return; }
          ASSESS = mergeKeys(j.keys); ASSESS_ST = 2; LS = null;
          try { render(); } catch (e) {}
        });
    }).catch(function () { ASSESS_ST = 0; });
  }
  /* ---------- بنية الدروس: كل درس وأسئلته المقالية ---------- */
  var LS = null;
  function lessonStruct() {
    if (LS) return LS;
    var out = [];
    if (typeof CURRICULUM_DATA === 'undefined') return out;
    CURRICULUM_DATA.forEach(function (ch) {
      ch.lessons.forEach(function (l) {
        var items = A(l.id) || [];
        var essays = [];
        items.forEach(function (x, i) { if (!(x.qtype === 'موضوعي' && x.mcq)) essays.push({ i: i, x: x }); });
        out.push({ ch: ch.title, id: l.id, title: l.title, essays: essays });
      });
    });
    LS = out;
    return LS;
  }
  function lessonById(id) {
    var f = null;
    lessonStruct().forEach(function (L) { if (L.id === id) f = L; });
    return f;
  }
  /*
     بترجّع إجابة الطالب على سؤال معيّن من محفوظه (اختيار أو نص).
   */
  function answerOf(picks, lid, i) {
    var a = picks['essay:assess-' + lid + '-' + i];
    if (a === undefined || a === null || String(a).trim() === '') a = picks['essay:comp-' + lid + '-' + i];
    return String(a == null ? '' : a);
  }
  function gradeEssay(lid, x, text) {
    try { if (typeof essayGrade === 'function' && text) return essayGrade(lid, x, text); } catch (e) {}
    return null;
  }
  function mcqStats(picks, lid) {
    var items = A(lid) || [], right = 0, ans = 0, total = 0;
    items.forEach(function (x, i) {
      if (!(x.qtype === 'موضوعي' && x.mcq)) return;
      total++;
      var v = picks['assess-' + lid + '-' + i];
      if (v === undefined) v = picks['comp-' + lid + '-' + i];
      if (v === undefined) return;
      ans++;
      if (v === x.mcq.correct) right++;
    });
    return { right: right, ans: ans, total: total };
  }
  function localMarks() {
    try { return JSON.parse(localStorage.getItem('ict_av_marks_v1') || '{}') || {}; } catch (e) { return {}; }
  }
  function isLocalMark(key) { var m = localMarks(); return !!m[key]; }
  /*
     درجة المعلم اليدوية لسؤال مقالي معيّن. بتتحفظ في حساب الطالب في حقل منفصل
     عن درجة السيرفر، وبتظهر للطالب في تنبيه (mark-notice).
   */
  function setLocalMark(key, val) {
    try {
      var m = localMarks();
      if (val === null) delete m[key]; else m[key] = val;
      localStorage.setItem('ict_av_marks_v1', JSON.stringify(m));
      return true;
    } catch (e) { return false; }
  }
  function toks(text) {
    try { return (typeof essayTokens === 'function') ? essayTokens(text) : []; } catch (e) { return []; }
  }
  function hitIn(t, arr) {
    try { return (typeof essayTokHit === 'function') ? essayTokHit(t, arr) : arr.indexOf(t) >= 0; } catch (e) { return arr.indexOf(t) >= 0; }
  }
  function modelSim(text, model) {
    var a = toks(text), b = toks(model);
    if (!a.length || !b.length) return 0;
    var hit = 0;
    b.forEach(function (x) { if (hitIn(x, a)) hit++; });
    return hit / b.length;
  }
  function crossSim(text, others) {
    var a = toks(text), best = { v: 0, who: null };
    if (!a.length) return best;
    (others || []).forEach(function (o) {
      var b = toks(o.text || '');
      if (!b.length) return;
      var inter = 0;
      a.forEach(function (x) { if (hitIn(x, b)) inter++; });
      var v = inter / Math.max(a.length, b.length);
      if (v > best.v) best = { v: v, who: o.name };
    });
    return best;
  }
  function dur(ms) {
    var sec = Math.round(ms / 1000);
    if (sec < 60) return sec + 'ث';
    return Math.floor(sec / 60) + 'د ' + (sec % 60) + 'ث';
  }
  /*
     شرايط الوقت: كام ثانية الطالب كتب في السؤال، وهل لصق نص (paste).
     المصدر هو js/qtime.js — أرقامها تقريبية ومؤشر للمعلم مش دليل قاطع.
   */
  function timeChips(picks, tmKey) {
    var t = picks && picks[tmKey];
    if (!t || !t.ms) return '';
    var out = chip('⏱ ' + dur(t.ms), 'bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-100');
    if (t.ms < 8000 && (t.chars || 0) >= 40) out += chip('⚠ سريع جدًا', 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200');
    if (t.paste) out += chip('⚠ لصق', 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200');
    return out;
  }
  function simChips(sim) {
    if (!sim) return '';
    var out = '';
    if (sim.model >= 0.7) out += chip('⚠ قريب من صياغة النموذج ' + pct(sim.model), 'bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200');
    if (sim.cross && sim.cross.v >= 0.8) out += chip('⚠ يشبه إجابة ' + sim.cross.who + ' ' + pct(sim.cross.v), 'bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200');
    return out;
  }
  function lessonMarkOf(st, lid, i) {
    var key = 'L:' + lid + ':' + i;
    var m = st && st.essayMarks && st.essayMarks[key];
    if (m && typeof m.p === 'number') return m.p / 100;
    var l = localMarks()[key];
    return (l && typeof l.p === 'number') ? l.p / 100 : null;
  }
  function examMarkOf(st, k, i) {
    var key = 'E:' + k + ':' + i;
    var m = st && st.examMarks && st.examMarks[k] && st.examMarks[k][i];
    if (m && typeof m.m === 'number') return m.m;
    var l = localMarks()[key];
    return (l && typeof l.m === 'number') ? l.m : null;
  }
  function mcqWrong(picks, lid) {
    var items = A(lid) || [], wrong = [], right = 0, total = 0, blank = 0;
    items.forEach(function (x, i) {
      if (!(x.qtype === 'موضوعي' && x.mcq)) return;
      total++;
      var v = picks['assess-' + lid + '-' + i];
      if (v === undefined) v = picks['comp-' + lid + '-' + i];
      if (v === undefined || v === null) { blank++; wrong.push({ n: total, x: x, picked: null }); return; }
      if (v === x.mcq.correct) { right++; return; }
      wrong.push({ n: total, x: x, picked: v });
    });
    return { wrong: wrong, right: right, total: total, blank: blank };
  }
  function cardKeys() {
    if (S.tab === 'lessons') {
      var L = lessonById(S.lesson);
      return L ? L.essays.map(function (e) { return 'C:L:' + L.id + ':' + e.i; }) : [];
    }
    var rep = examReport(studentByUid(S.uid) || {}, S.exam);
    return (rep && rep.kind === 'unit') ? rep.essay.map(function (q) { return 'C:E:' + S.exam + ':' + q.i; }) : [];
  }
  function anyOpen() { return cardKeys().some(function (k) { return !!S.open[k]; }); }
  function expandBtn() {
    var open = anyOpen();
    return '<button type="button" data-av-expand="1" class="px-3 py-1.5 rounded-full text-[11px] font-extrabold bg-indigo-50 text-indigo-800 border border-indigo-200 dark:bg-indigo-950 dark:text-indigo-200 dark:border-indigo-800">' + (open ? '⬆ إخفاء كل الإجابات' : '⬇ إظهار كل الإجابات') + '</button>';
  }
  function essayStats(picks, lid, st) {
    var L = lessonById(lid);
    if (!L) return { n: 0, t: 0, avg: 0 };
    var n = 0, sum = 0;
    L.essays.forEach(function (e) {
      var t = answerOf(picks, lid, e.i);
      if (wc(t) < 1) return;
      n++;
      var ov = lessonMarkOf(st, lid, e.i);
      if (ov !== null) { sum += ov; return; }
      var g = gradeEssay(lid, e.x, t);
      if (g) sum += g.score;
    });
    return { n: n, t: L.essays.length, avg: n ? sum / n : 0 };
  }

  /* ---------- قراءة إجابات الطالب من Firebase ---------- */
  function loadAssess(uid, force) {
    if (!uid) return Promise.resolve(null);
    if (!force && S.cache[uid]) return Promise.resolve(S.cache[uid]);
    if (S.loading[uid]) return S.loading[uid];
    var c = cs();
    if (!c) { S.state = 'nodb'; return Promise.resolve(null); }
    function get(name) {
      return timeout(c.getDoc(c.doc(c.db, 'artifacts', c.appId, 'public', 'data', 'students', uid, 'assessData', name)), 30000)
        .then(function (snap) { return { ok: true, data: snap.exists() ? (snap.data() || {}) : {} }; })
        .catch(function (e) { return { ok: false, err: String((e && (e.code || e.message)) || 'error') }; });
    }
    S.state = 'loading';
    S.loading[uid] = Promise.all([get('picks'), get('drafts')]).then(function (r) {
      delete S.loading[uid];
      if (!r[0].ok && !r[1].ok) { S.state = 'denied'; S.err = r[0].err || r[1].err || ''; render(); return null; }
      var picks = (r[0].ok && r[0].data && r[0].data.picks) || {};
      var drafts = (r[1].ok && r[1].data && r[1].data.drafts) || {};
      var merged = Object.assign({}, picks, drafts);
      S.cache[uid] = merged; S.state = 'ok'; S.err = '';
      S.at = Date.now();
      S.docAt[String(uid)] = Number((r[0].ok && r[0].data && r[0].data.updatedAt) || (r[1].ok && r[1].data && r[1].data.updatedAt) || 0) || 0;
      if (!ALL.loading) render();
      return merged;
    });
    return S.loading[uid];
  }

  /* ---------- حالة امتحان محفوظة ---------- */
  function examLogOf(st, k) {
    var lg = st && st.examLog && st.examLog[k];
    if (k === 'final') {
      var f = st && st.cx && st.cx.examLog && st.cx.examLog.final;
      if (f && !f.reset && (!lg || Number(f.t) > Number(lg.reset || lg.t || 0))) return f;
      return lg && !lg.reset ? lg : null;
    }
    if (!lg || lg.reset) { var cl = st && st.cx && st.cx.examLog && st.cx.examLog[k]; if (cl && !cl.reset) return cl; var cx = st && st.cx && st.cx.exams && st.cx.exams[k]; if (!cx || !cx.finished) return null; var lst = Array.isArray(cx.list) ? cx.list : []; return { t: cx.t || 0, list: lst.map(function (it) { return typeof it === 'string' ? it.split(':') : it; }), res: cx.res || {}, ans: cx.ans || {}, tm: cx.tm || {}, cx: true }; }
    return lg;
  }
  /* ---------- أرشيف إجابات المقالي (شيت examEssays على السيرفر) ---------- */
  var ARCH = { uid: '', st: 0, rows: null, busy: false };
  function archRows(uid) {
    if (!uid) return null;
    if (String(ARCH.uid) === String(uid) && ARCH.rows && (Date.now() - ARCH.st) < 120000) return ARCH.rows;
    return null;
  }
  function loadArch(uid) {
    if (!uid || ARCH.busy) return;
    if (String(ARCH.uid) === String(uid) && ARCH.rows && (Date.now() - ARCH.st) < 120000) return;
    var url = String(window.SERVER_URL || '').replace(/\/+$/, '');
    if (!url) return;
    ARCH.busy = true; ARCH.uid = String(uid); ARCH.st = Date.now(); ARCH.rows = null;
    tokP().then(function (tk) {
      if (!tk) { ARCH.busy = false; return; }
      return fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify({ action: 'teacher.examessays', token: tk, uid: String(uid) }) })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          ARCH.busy = false;
          if (!j || !j.ok || !j.rows) return;
          ARCH.rows = j.rows; ARCH.st = Date.now();
          try { render(); } catch (e) { }
        });
    }).catch(function () { ARCH.busy = false; });
  }
  function archFor(lid, li, exam) {
    var rows = archRows(S.uid);
    if (!rows || !lid) return null;
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (String(r.exam) !== String(exam)) continue;
      if (String(r.q) === String(lid) + '-' + String(li)) return r;
    }
    return null;
  }

  function normList(log) {
    return (log.list || []).map(function (r) { return typeof r === 'string' ? r.split(':') : r; });
  }
  function examReport(st, k) {
    var log = examLogOf(st, k);
    if (!log) return null;
    if (k === 'final') return finalReport(st, log);
    var list = normList(log), mcq = [], essay = [];
    list.forEach(function (r, i) {
      var x = (A(r[1]) ? A(r[1])[r[2]] : null);
      if (!x) return;
      if (r[0] === 'm') {
        if (!x.mcq || !x.mcq.opts) return;
        var picked = log.res ? log.res[i] : undefined;
        mcq.push({ n: i + 1, x: x, picked: typeof picked === 'number' ? picked : null });
      } else {
        if (!x.q) return;
        var txt = (log.ans && log.ans[i]) ? String(log.ans[i]) : '';
        essay.push({ n: i + 1, i: i, lid: r[1], li: r[2], x: x, text: txt, auto: gradeEssay(r[1], x, txt), ov: examMarkOf(st, k, i), ovLocal: isLocalMark('E:' + k + ':' + i), tm: (log.tm && log.tm[i]) || null });
      }
    });
    var mt = mcq.length, et = essay.length;
    var mcqRight = mcq.filter(function (q) { return q.picked !== null && q.x.mcq && q.picked === q.x.mcq.correct; }).length;
    var each = et ? 25 / et : 0, sum = 0;
    var rnd = function (v) { return Math.round(v * 100) / 100; };
    essay.forEach(function (e) {
      if (e.ov !== null) {
        var sc = each ? Math.max(0, Math.min(each, e.ov)) / each : 0;
        e.g = { score: sc, matched: 0, total: 0, needed: 0, ok: sc >= 0.6, manual: true, marks: e.ov, local: !!e.ovLocal };
      } else { e.g = e.auto; }
      if (e.g) sum += e.g.score;
    });
    var mcqMarks = mt ? mcqRight * 25 / mt : 0, essayMarks = et ? sum * each : 0;
    var stored = (st.examScores && st.examScores[k] && !st.examScores[k].reset) ? st.examScores[k] : ((st.cx && st.cx.examScores && st.cx.examScores[k] && !st.cx.examScores[k].reset) ? st.cx.examScores[k] : null);
    return {
      kind: 'unit', log: log, mcq: mcq, essay: essay, mt: mt, et: et, mcqRight: mcqRight,
      each: rnd(each), mcqMarks: rnd(mcqMarks), essayMarks: rnd(essayMarks), total: rnd(mcqMarks + essayMarks),
      stored: stored ? { s: stored.s, n: stored.n } : null, at: log.t || 0
    };
  }
  function finalReport(st, log) {
    var qs = (typeof FINAL_EXAM_QUESTIONS !== 'undefined') ? FINAL_EXAM_QUESTIONS : [];
    var a = log.a || {}, items = log.items || {}, rows = [];
    qs.forEach(function (q, i) {
      var picked = a[q.id], item = items[q.id];
      var has = Number.isInteger(picked) && picked >= 0 && picked < q.options.length;
      rows.push({ n: i + 1, q: q, picked: has ? picked : null, right: has && item && typeof item.right === 'boolean' ? item.right : null });
    });
    var srv = srvFor(st);
    return {
      kind: 'final', rows: rows, n: qs.length, hasReview: rows.some(function (r) { return r.right !== null; }),
      storedPct: srv ? srv.pct : null, storedCount: srv ? srv.r : null, at: log.t || 0
    };
  }

  /* ---------- واجهة ---------- */
  var CARD = 'bg-white dark:bg-slate-800 rounded-2xl p-4 sm:p-6 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4';
  var ROW = 'rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700/40 p-3 space-y-2';
  var BOX = 'rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 p-2.5';
  var SEL = 'w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-sm font-bold text-slate-900 dark:text-white';

  function chip(txt, cls) { return '<span class="inline-block px-2.5 py-1 rounded-full text-[11px] font-extrabold ' + cls + '">' + txt + '</span>'; }
  function docSavedAt(uid) { return (S.docAt || {})[String(uid || '')] || 0; }
  function fmtTime(t) {
    if (!t) return '—';
    try { return latn(new Date(t).toLocaleString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })); } catch (e) { return '—'; }
  }
  function pct(v) { return Math.round(v * 100) + '٪'; }

  var AUTH = { email: 'teacher@ict-walid.app', err: '', busy: false };
  function authUser() { var c = cs(); try { return (c && c.auth) ? c.auth.currentUser : null; } catch (e) { return null; } }
  function authRow() {
    var u = authUser();
    if (u) {
      return '<div class="flex flex-wrap items-center gap-2 text-[11px] font-extrabold text-emerald-800 dark:text-emerald-300">' +
        '✅ مسجل الدخول بحساب المعلم: ' + esc(u.email || u.uid) +
        '<button type="button" data-av-signout="1" class="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100">خروج</button></div>';
    }
    return '<div class="flex flex-wrap items-center gap-1.5">' +
      '<span class="text-[11px] font-extrabold text-amber-900 dark:text-amber-200">⚠ مش مسجل دخول — إجابات الطلاب مش هتظهر لحد ما تدخل بحساب المعلم.</span>' +
      '<input data-av-email type="email" dir="ltr" value="' + esc(AUTH.email) + '" class="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-[11px] w-[190px]" />' +
      '<input data-av-pw type="password" dir="ltr" placeholder="كلمة المرور" class="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-[11px] w-[120px]" />' +
      '<button type="button" data-av-signin="1" class="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-blue-700 text-white">دخول</button>' +
      (AUTH.err ? '<span class="text-[11px] font-bold text-rose-700 dark:text-rose-300">' + esc(AUTH.err) + '</span>' : '') +
      '</div>';
  }
  function doSignIn() {
    var c = cs(); if (!c || !c.auth) { AUTH.err = 'قاعدة البيانات مش جاهزة'; render(); return; }
    var em = (document.querySelector('[data-av-email]') || {}).value || AUTH.email;
    var pw = (document.querySelector('[data-av-pw]') || {}).value || '';
    if (!pw) { AUTH.err = 'اكتب كلمة المرور'; render(); return; }
    AUTH.busy = true; AUTH.err = '';
    import('https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js').then(function (A) {
      return A.signInWithEmailAndPassword(c.auth, String(em).trim(), pw);
    }).then(function () {
      AUTH.busy = false; AUTH.err = ''; S.cache = {}; render();
      if (S.uid) loadAssess(S.uid, true);
    }).catch(function (e) {
      AUTH.busy = false;
      AUTH.err = String((e && (e.code || e.message)) || 'فشل الدخول');
      render();
    });
  }
  function toolbar() {
    var on = function (n) { return S.tab === n; };
    return '<div class="flex flex-wrap items-center justify-between gap-2">' +
      '<div class="flex gap-2">' +
      '<button type="button" data-av-tab="lessons" class="px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition ' + (on('lessons') ? 'bg-blue-700 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100') + '">إجابات الدروس</button>' +
      '<button type="button" data-av-tab="exams" class="px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition ' + (on('exams') ? 'bg-blue-700 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100') + '">إجابات الامتحانات</button>' +
      '<button type="button" data-av-tab="report" class="px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition ' + (on('report') ? 'bg-blue-700 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100') + '">📉 أصعب الأسئلة</button>' +
      '</div>' +
      '<div class="flex items-center gap-2">' + expandBtn() +
      '<button type="button" data-av-refresh="1" class="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-extrabold">🔄 تحديث</button></div>' +
      '</div>';
  }

  function pickers() {
    var list = students(), html = '';
    if (!list.length) return '<div class="text-xs font-bold text-slate-500">لا يوجد طلاب مسجلون بعد.</div>';
    if (!S.uid) S.uid = String(list[0].uid || '');
    html += '<div><label class="block text-[11px] font-extrabold text-slate-500 dark:text-slate-400 mb-1">الطالب</label>' +
      '<select data-av-student="1" class="' + SEL + '">' + list.map(function (s) {
        var u = String(s.uid || '');
        return '<option value="' + esc(u) + '"' + (u === S.uid ? ' selected' : '') + '>' + esc(s.fullName || s.username) + '</option>';
      }).join('') + '</select></div>';

    if (S.tab === 'lessons') {
      var picks = S.cache[S.uid] || {};
      var rows = lessonStruct().map(function (L) {
        var answered = L.essays.filter(function (e) { return wc(answerOf(picks, L.id, e.i)) >= 1; }).length;
        return { id: L.id, title: L.title, a: answered, t: L.essays.length };
      });
      if (!S.lesson) {
        var first = rows.filter(function (r) { return r.a > 0; })[0] || rows[0];
        S.lesson = first ? first.id : '';
      }
      html += '<div><label class="block text-[11px] font-extrabold text-slate-500 dark:text-slate-400 mb-1">الدرس</label>' +
        '<select data-av-lesson="1" class="' + SEL + '">' + rows.map(function (r) {
          return '<option value="' + esc(r.id) + '"' + (r.id === S.lesson ? ' selected' : '') + '>' + esc(r.id + ' - ' + r.title) + ' — ' + r.a + '/' + r.t + ' إجابة</option>';
        }).join('') + '</select></div>';
    } else {
      var st = studentByUid(S.uid) || {};
      html += '<div><label class="block text-[11px] font-extrabold text-slate-500 dark:text-slate-400 mb-1">الامتحان</label>' +
        '<select data-av-exam="1" class="' + SEL + '">' + EXAMS.map(function (e) {
          var has = !!examLogOf(st, e.k);
          return '<option value="' + esc(e.k) + '"' + (e.k === S.exam ? ' selected' : '') + '>' + esc(e.name) + (has ? ' ✓' : '') + '</option>';
        }).join('') + '</select></div>';
    }
    return '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">' + html + '</div>';
  }

  /* ---------- ترتيب وترقيم أسئلة الدرس في كارت المعلم ---------- */
  var PERIOD_RANK = { 'الفترة الأولى': 1, 'الفترة الثانية': 2, 'التقييم الأسبوعي': 3 };
  var KIND_RANK = { 'المهام الأدائية': 1, 'الأداءات المنزلية': 2 };
  function essayGroup(e) {
    var p = e.x.period || 'أسئلة الدرس';
    return e.x.kind ? p + ' • ' + e.x.kind : p;
  }
  function orderEssays(essays) {
    return essays.slice().sort(function (a, b) {
      var pa = PERIOD_RANK[a.x.period] || 9, pb = PERIOD_RANK[b.x.period] || 9;
      if (pa !== pb) return pa - pb;
      var ka = a.x.kind ? (KIND_RANK[a.x.kind] || 9) : 0, kb = b.x.kind ? (KIND_RANK[b.x.kind] || 9) : 0;
      if (ka !== kb) return ka - kb;
      return a.i - b.i;
    });
  }

  function essayCard(o) {
    var scoreChip;
    if (o.g && o.g.manual) scoreChip = chip('✏️ درجة المعلم: ' + (Math.round(o.g.score * (o.edit ? o.edit.max : 100) * 100) / 100) + (o.edit ? ' / ' + o.edit.max + ' ' + o.edit.unit : '') + (o.g.local ? ' — على هذا الجهاز فقط' : ''), 'bg-indigo-100 text-indigo-900');
    else if (!o.text) scoreChip = chip('لم يجب', 'bg-slate-200 text-slate-700 dark:bg-slate-600 dark:text-slate-200');
    else if (o.g) {
      /* الحالات المشكوك فيها بس: درجة في النص بين ٢٠٪ و٨٠٪ → تحتاج مراجعة المعلم */
      var _uncertain = (!o.g.ok && o.g.score > 0.2 && o.g.score < 0.8);
      var _lbl = (o.g.ok ? '✅ ' : (_uncertain ? '🔎 يحتاج مراجعة — ' : '⚠ ')) + 'غطّى ' + o.g.matched + ' من ' + (o.g.total || o.g.needed) + ' (' + pct(o.g.score) + ')' + (o.markText ? ' — ' + o.markText : '') + (o.g.ai ? ' · بالمعنى' : '');
      scoreChip = chip(_lbl, o.g.ok ? 'bg-emerald-100 text-emerald-900' : (_uncertain ? 'bg-orange-100 text-orange-900' : 'bg-amber-100 text-amber-900'));
    }
    else scoreChip = chip('إجابة مكتوبة', 'bg-blue-100 text-blue-900');
    var ck = o.cardKey || ('C:' + o.key);
    return '<details data-av-key="' + esc(ck) + '"' + (S.open[ck] ? ' open' : '') + ' class="' + ROW + '">' +
      '<summary class="cursor-pointer list-none flex items-start justify-between gap-2">' +
      '<div class="flex items-start gap-1.5 min-w-0"><span class="av-chev">▼</span><div class="text-[11px] font-extrabold text-slate-600 dark:text-slate-300 leading-relaxed">' + esc(o.head) + '</div></div>' +
      '<div class="flex flex-wrap items-center gap-1 justify-end">' + (o.arch ? chip('📄 من الأرشيف', 'bg-slate-200 text-slate-700 dark:bg-slate-600 dark:text-slate-200') : '') + (o.tm ? timeChips({ t: o.tm }, 't') : timeChips(o.picks, o.tmKey)) + simChips(o.sim) + scoreChip + '</div></summary>' +
      '<div class="space-y-2 pt-2">' +
      '<p class="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-relaxed whitespace-pre-line" dir="auto">' + esc(o.q) + '</p>' +
      '<div class="' + BOX + '"><div class="text-[11px] font-extrabold text-blue-700 dark:text-blue-300 mb-1">✍️ إجابة الطالب</div>' +
      (o.text
        ? '<div class="text-xs sm:text-sm leading-7 text-slate-800 dark:text-slate-100 whitespace-pre-line" dir="auto">' + esc(o.text) + '</div>'
        : '<div class="text-xs font-bold text-slate-500 dark:text-slate-400">لم يكتب إجابة على هذا السؤال.</div>') +
      (o.note ? (/مراجعة/.test(String(o.note))
        ? '<div class="text-[11px] font-extrabold text-rose-800 dark:text-rose-300 pt-1 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-lg px-2 py-1" dir="auto">⚠ إجابة مشكوك فيها — راجعها: ' + esc(String(o.note).replace(/⚠ مراجعة:\s*/, '')) + '</div>'
        : '<div class="text-[11px] font-extrabold text-indigo-800 dark:text-indigo-300 pt-1" dir="auto">🤖 ملاحظة التصحيح: ' + esc(o.note) + '</div>') : '') +
      '</div>' +
      '<details data-av-key="' + esc(o.key) + '"' + (S.open[o.key] ? ' open' : '') + ' class="rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40">' +
      '<summary class="cursor-pointer list-none px-2.5 py-2 text-[11px] font-extrabold text-emerald-900 dark:text-emerald-200"><span class="av-chev">▼</span> الإجابة النموذجية</summary>' +
      '<div class="px-2.5 pb-2.5 text-xs leading-7 text-emerald-900 dark:text-emerald-100 whitespace-pre-line" dir="auto">' + esc(o.a) + '</div>' +
      '</details>' +
      (o.edit ? '<div class="flex flex-wrap items-center gap-2 pt-1.5 border-t border-slate-200 dark:border-slate-600">' +
        '<span class="text-[11px] font-extrabold text-slate-600 dark:text-slate-300">✏️ درجة المعلم</span>' +
        /* الاقتراح الآلي (نسبة التغطية) مابيتكتبش جوه الخانة — الخانة فاضية والقيمة اقتراح رمادي،
           عشان المعلم يفرّق بين درجة هو حفظها واقتراح النظام. */
        (o.edit.edited
          ? chip('محفوظ ✓', 'bg-emerald-100 text-emerald-900')
          : chip('اقتراح آلي: ' + o.edit.val + ' ' + o.edit.unit + ' — مش محفوظ', 'bg-slate-200 text-slate-700')) +
        '<input type="number" inputmode="decimal" min="0" max="' + o.edit.max + '" step="' + o.edit.step + '" value="' + (o.edit.edited ? o.edit.val : '') + '" placeholder="' + (o.edit.edited ? '' : o.edit.val) + '" data-av-mark="' + esc(o.edit.key) + '" class="w-20 px-2 py-1 rounded-lg border ' + (o.edit.edited ? 'border-emerald-400' : 'border-dashed border-slate-300') + ' dark:border-slate-600 bg-white dark:bg-slate-800 text-xs font-extrabold text-center text-slate-900 dark:text-white" />' +
        '<span class="text-[11px] font-bold text-slate-500 dark:text-slate-400">من ' + o.edit.max + ' ' + o.edit.unit + '</span>' +
        '<button type="button" data-av-save="' + esc(o.edit.key) + '" class="px-3 py-1 rounded-full text-[11px] font-extrabold bg-indigo-600 text-white">حفظ</button>' +
        (o.edit.edited ? '<button type="button" data-av-clear="' + esc(o.edit.key) + '" class="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100">مسح التعديل</button>' : '') +
        '</div>' : '') +
      '</div></details>';
  }

  /* فتح إعادة التسليم للطالب في الدرس: بيمسح سجل التسليم من السيرفر (teacher.clearsub)
     وبيتحقق الأول إن مفيش درجات مقالي محفوظة — عشان مفيش درجة تتكسر بالغلط. */
  function unlockLesson() {
    try {
      if (!isTeacher()) { alert('إعادة التسليم للمعلم فقط.'); return; }
      var lid = String(S.lesson || ''), uid = String(S.uid || '');
      if (!lid || !uid) { alert('اختار طالب ودرس الأول.'); return; }
      var st = studentByUid(uid);
      var em = (st && st.essayMarks) || {};
      var pre = 'L:' + lid + ':';
      var left = Object.keys(em).filter(function (k) { return k.indexOf(pre) === 0; });
      if (left.length) {
        alert('الدرس ده عليه ' + left.length + ' درجة مقالي محفوظة.\nامسح درجات المقالي بتاعته الأول (زرار «مسح التعديل» جوه كل سؤال)، وبعدها اضغط «إعادة تسليم الدرس» تاني.');
        return;
      }
      if (!confirm('فتح إعادة التسليم للطالب في الدرس ده؟\nهيقدر يسلّم تاني والتصحيح هيحصل من جديد، ودرجات المعلم المحفوظة مش هتتأثر.')) return;
      var url = String(window.SERVER_URL || '').replace(/\/+$/, '');
      tokP().then(function (tk) {
        if (!url || !tk) { alert('مش قادر أوصل للسيرفر دلوقتي — جرّب تاني.'); return; }
        return fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
          body: JSON.stringify({ action: 'teacher.clearsub', token: tk, uid: uid, lesson: lid }), redirect: 'follow' })
          .then(function (r) { return r.json(); })
          .then(function (j) { alert(j && j.ok ? 'تم ✓ الطالب يقدر يسلّم الدرس ده من جديد.' : 'السيرفر رفض الطلب — جرّب تاني.'); })
          .catch(function () { alert('مش قادر أوصل للسيرفر دلوقتي — جرّب تاني.'); });
      }).catch(function () { alert('مش قادر أوصل للسيرفر دلوقتي — جرّب تاني.'); });
    } catch (e) { alert('تعذر فتح إعادة التسليم.'); }
  }

  function bodyLessons() {
    var L = lessonById(S.lesson);
    if (!L) return '<div class="text-xs font-bold text-slate-500">اختار درسًا.</div>';
    if (S.state === 'loading') return '<div class="text-xs font-bold text-slate-500">جاري تحميل إجابات الطالب...</div>';
    if (S.state === 'denied') return '<div class="rounded-xl p-3 text-xs font-extrabold bg-amber-50 text-amber-900 border border-amber-300 leading-relaxed">⚠ تعذر قراءة إجابات هذا الطالب من Firebase (' + esc(S.err) + '). جرّب زر التحديث.</div>';
    var picks = S.cache[S.uid] || {};
    var stL = studentByUid(S.uid) || {};
    var peersL = students().filter(function (x) { return String(x.uid) !== String(S.uid) && S.cache[String(x.uid)]; })
      .map(function (x) { return { name: String(x.fullName || x.username), picks: S.cache[String(x.uid)] }; });
    var answered = 0, sumScore = 0, graded = 0;
    var cards = orderEssays(L.essays).map(function (e, idx) {
      var text = answerOf(picks, L.id, e.i);
      var has = wc(text) >= 1;
      if (has) answered++;
      var ov = lessonMarkOf(stL, L.id, e.i);
      var g = has ? gradeEssay(L.id, e.x, text) : null;
      if (ov !== null) g = { score: ov, matched: 0, total: 0, needed: 0, ok: ov >= 0.6, manual: true, local: isLocalMark('L:' + L.id + ':' + e.i) };
      if (g) { sumScore += g.score; graded++; }
      var others = peersL.map(function (pp) { return { name: pp.name, text: answerOf(pp.picks, L.id, e.i) }; })
        .filter(function (o) { return wc(o.text) >= 3; });
      var sim = { model: modelSim(text, e.x.a), cross: crossSim(text, others) };
      return { has: has, g: essayGroup(e), html: { key: 'L' + L.id + '-' + e.i, cardKey: 'C:L:' + L.id + ':' + e.i, sim: sim, picks: picks, tmKey: 'tm:assess-' + L.id + '-' + e.i, head: 'س' + (idx + 1), q: e.x.q, a: e.x.a, text: text, g: g,
        edit: { key: 'L:' + L.id + ':' + e.i, max: 100, step: 1, unit: '٪', val: ov !== null ? Math.round(ov * 100) : (g ? Math.round(g.score * 100) : 0), edited: ov !== null } } };
    });
    var shown = S.onlyAnswered ? cards.filter(function (c) { return c.has; }) : cards;
    var ms = mcqStats(picks, L.id);
    var mw = mcqWrong(picks, L.id);
    var kr = keysReady();
    var savedAt = docSavedAt(S.uid);
    /* إجمالي المقالي: مجموع الدرجات اللي المعلم حفظها فعلاً (مش الاقتراحات) */
    var mkSum = 0, mkCnt = 0, mkAll = 0;
    cards.forEach(function (c) { if (c.edit) { mkAll++; if (c.edit.edited) { mkSum += (parseFloat(c.edit.val) || 0); mkCnt++; } } });
    var head = '<div class="flex flex-wrap items-center gap-1.5">' +
      chip(!kr ? 'مفتاح التصحيح مش محمّل' : (ms.total ? 'درجة الاختياري: ' + ms.right + ' من ' + ms.total + (ms.ans < ms.total ? ' (حل ' + ms.ans + ')' : '') : 'مفيش بيانات محفوظة'), (!kr || !ms.total) ? 'bg-slate-200 text-slate-700' : (ms.ans && ms.right === ms.total ? 'bg-emerald-100 text-emerald-900' : 'bg-blue-100 text-blue-900')) +
      chip(!kr ? 'مفتاح التصحيح مش محمّل' : (L.essays.length ? 'إجابات مقالية: ' + answered + ' من ' + L.essays.length : 'مفيش بيانات محفوظة'), (!kr || !L.essays.length) ? 'bg-slate-200 text-slate-700' : (answered ? 'bg-blue-100 text-blue-900' : 'bg-slate-200 text-slate-700')) +
      (savedAt ? chip('آخر حفظ: ' + fmtTime(savedAt), 'bg-slate-100 text-slate-700') : '') +
      (graded ? chip('متوسط التغطية: ' + pct(sumScore / graded), 'bg-teal-100 text-teal-900') : '') +
      (mkCnt ? chip('📝 المصحح: ' + mkCnt + ' من ' + mkAll + ' سؤال — ' + (Math.round(mkSum * 100) / 100) + ' من ' + (mkAll * 100), 'bg-indigo-100 text-indigo-900') : '') +
      '<button type="button" data-av-toggle="1" class="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100">' + (S.onlyAnswered ? 'إظهار كل الأسئلة' : 'إظهار المُجابة فقط') + '</button>' +
      '<button type="button" data-av-unlock="1" class="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-emerald-600 text-white">🔓 إعادة تسليم الدرس</button>' +
      expandBtn() +
      (students().length > 1 ? '<button type="button" data-av-loadall="1" class="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100">🔍 قارن مع كل الطلاب</button>' : '') +
      '</div>';
    var note = (Object.keys(localMarks()).length ? '<div class="rounded-xl p-2.5 text-[11px] font-extrabold bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-800 leading-relaxed">⚠ بعض درجات المعلم محفوظة على هذا الجهاز فقط، لأن قواعد Firebase بتمنع المعلم من الكتابة في حساب الطالب.</div>' : '') +
      '<div class="text-[11px] font-bold text-slate-500 dark:text-slate-400 leading-relaxed">الأسئلة المقالية في الدروس اختيارية وغير مصححة في المنصة، فنسبة التغطية هنا حساب تلقائي لعناصر الإجابة النموذجية (نفس طريقة تصحيح الامتحانات) للمقارنة السريعة.</div>';
    var list = shown.length ? (function () {
      var out = '', last = null;
      shown.forEach(function (c) {
        if (c.g && c.g !== last) { last = c.g; out += '<div class="pt-1 pb-0.5 text-[11px] font-extrabold text-blue-800 dark:text-blue-300">' + esc(c.g) + '</div>'; }
        out += essayCard(c.html);
      });
      return out;
    })()
      : '<div class="rounded-xl p-3 text-xs font-bold text-slate-500 bg-slate-50 dark:bg-slate-700/40 border border-slate-200 dark:border-slate-600">' + (answered ? 'لا توجد إجابات لعرضها.' : 'الطالب لم يكتب إجابة على أي سؤال مقالي في هذا الدرس. اضغط «إظهار كل الأسئلة» لو عايز تشوف الأسئلة نفسها.') + '</div>';
    return head + note + wrongMcqBlock(mw, 'wmcqL') + lessonGradesTable(picks, stL) + '<div class="space-y-2.5">' + list + '</div>';
  }
  function wrongMcqBlock(mw, key) {
    if (!mw || !mw.total) return '';
    var hidden = mw.right;
    var items = mw.wrong.map(function (q) {
      var opts = q.x.mcq.opts || [];
      var mine = q.picked === null ? 'لم يجب' : (LETTERS[q.picked] + ') ' + (opts[q.picked] || ''));
      var right = LETTERS[q.x.mcq.correct] + ') ' + (opts[q.x.mcq.correct] || '');
      return '<div class="text-[11px] font-bold leading-6" dir="auto"><span class="text-slate-900 dark:text-slate-100">س' + q.n + ': ' + esc(String(q.x.q || q.x.mcq.stem || '')) + '</span>' +
        '<div class="text-rose-800 dark:text-rose-300">إجابته: ' + esc(mine) + '</div>' +
        '<div class="text-emerald-800 dark:text-emerald-300">الصحيحة: ' + esc(right) + '</div></div>';
    }).join('');
    return '<details data-av-key="' + esc(key) + '"' + (S.open[key] ? ' open' : '') + ' class="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30">' +
      '<summary class="cursor-pointer list-none px-3 py-2 text-[11px] font-extrabold text-rose-900 dark:text-rose-200"><span class="av-chev">▼</span> ❌ الاختياري اللي غلط فيه: ' + mw.wrong.length + ' من ' + mw.total + ' — و' + hidden + ' صحيحة مخفية</summary>' +
      '<div class="px-3 pb-3 space-y-1.5">' + (items || '<div class="text-[11px] font-bold text-slate-600 dark:text-slate-300">مفيش غلطات.</div>') + '</div></details>';
  }

  function examPeers(qi) {
    var out = [];
    students().forEach(function (x) {
      if (String(x.uid) === String(S.uid)) return;
      var lg = x.examLog && x.examLog[S.exam];
      if (!lg || lg.reset || !lg.ans) return;
      var txt = lg.ans[qi];
      if (txt && String(txt).trim().split(/\s+/).length >= 3) out.push({ name: String(x.fullName || x.username), text: String(txt) });
    });
    return out;
  }
  function bodyExams() {
    var st = studentByUid(S.uid) || {};
    var e = EXAMS.filter(function (x) { return x.k === S.exam; })[0] || EXAMS[0];
    var rep = examReport(st, e.k);
    /* درجة السيرفر: بتتعرض لما الإجابات سؤال بسؤال مش محفوظة على حساب الطالب
       (زي ما بيحصل لو الطالب مسح الامتحان أو السجل اتصفّر) — عشان الرقم ما يبقاش ٠ غلط. */
    var srvU0 = null;
    try { if (typeof window.ictServerUnitsOf === 'function') srvU0 = (window.ictServerUnitsOf(st) || {})[e.k] || null; } catch (e0) { srvU0 = null; }
    var srvChip = srvU0 ? chip('درجة السيرفر: ' + (Math.round(Number(srvU0.s) * 10) / 10) + ' / ' + (Number(srvU0.t) || 50), 'bg-blue-100 text-blue-900') : '';
    var noAnsNote = '<div class="rounded-xl p-3 text-[11px] font-bold text-slate-600 dark:text-slate-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">الإجابات سؤال بسؤال مش محفوظة للامتحان ده — الدرجة اللي فوق من تسجيل التسليم على السيرفر.</div>';
    if (!rep) {
      if (srvU0) return '<div class="space-y-2"><div class="flex flex-wrap items-center gap-1.5">' + srvChip + '</div>' + noAnsNote + '</div>';
      return '<div class="rounded-xl p-3 text-xs font-bold text-slate-500 bg-slate-50 dark:bg-slate-700/40 border border-slate-200 dark:border-slate-600">لا توجد إجابات محفوظة لهذا الطالب في «' + esc(e.name) + '».</div>';
    }
    /* الأرشيف الدائم: نص الإجابة وملاحظة التصحيح من شيت examEssays (أدق من سجل الطالب) */
    loadArch(S.uid);
    rep.essay.forEach(function (q) {
      var ar = archFor(q.lid, q.li, e.k);
      if (!ar) return;
      q.arch = ar;
      if (ar.text && String(ar.text).trim()) q.text = String(ar.text);
    });
    var head = '<div class="flex flex-wrap items-center gap-1.5">' +
      chip('آخر حفظ: ' + fmtTime(rep.at), 'bg-slate-200 text-slate-700 dark:bg-slate-600 dark:text-slate-200');
    var noSavedAnswers = (rep.kind === 'unit') && !rep.mt && !rep.et && !!srvU0;
    if (rep.kind === 'unit') {
      if (noSavedAnswers) {
        head += srvChip + chip('الإجابات مش محفوظة', 'bg-slate-200 text-slate-700 dark:bg-slate-600 dark:text-slate-200');
      } else {
      /* الدرجة المعتمدة هي درجة السيرفر (اللي في جدول الدرجات). حساب اللوحة للعرض بس. */
      head += (srvU0
          ? chip('الدرجة المعتمدة (السيرفر): ' + (Math.round(Number(srvU0.s) * 10) / 10) + ' / ' + (Number(srvU0.t) || 50), 'bg-emerald-100 text-emerald-900')
          : chip('الدرجة: ' + rep.total + ' / 50 — حساب اللوحة (للعرض فقط)', 'bg-blue-100 text-blue-900')) +
        chip('درجة الاختياري: ' + rep.mcqRight + ' من ' + rep.mt, 'bg-blue-100 text-blue-900') +
        chip('موضوعي ' + rep.mcqRight + '/' + rep.mt + ' (' + rep.mcqMarks + '/25)', 'bg-teal-100 text-teal-900') +
        chip('مقالي ' + rep.essayMarks + '/25 — حساب اللوحة', 'bg-teal-100 text-teal-900');
      if (srvU0 && Math.abs(Number(srvU0.s) - rep.total) > 0.01) head += chip('⚠ فرق: السيرفر ' + (Math.round(Number(srvU0.s) * 10) / 10) + ' / ' + (Number(srvU0.t) || 50) + ' — حساب اللوحة ' + rep.total + '/50 (للعرض فقط)', 'bg-rose-100 text-rose-900');
      }
    } else {
      head += rep.storedPct !== null ? chip('درجة السيرفر: ' + rep.storedCount + ' / ' + rep.n + ' (' + rep.storedPct + '٪)', 'bg-blue-100 text-blue-900') : chip('درجة السيرفر غير متاحة', 'bg-slate-200 text-slate-700');
    }
    head += '</div>';

    if (rep.kind === 'final') {
      var rows = rep.rows.map(function (r) {
        var ok = r.right === true;
        return '<div class="' + ROW + '">' +
          '<div class="flex flex-wrap items-center justify-between gap-2"><div class="text-[11px] font-extrabold text-slate-600 dark:text-slate-300">س' + r.n + ' • ' + esc(r.q.lessonTitle || '') + '</div>' +
          (r.picked === null ? chip('لم يجب', 'bg-slate-200 text-slate-700') : r.right === null ? chip('التصحيح غير محفوظ', 'bg-slate-200 text-slate-700') : chip(ok ? '✔ صحيحة' : '✘ خاطئة', ok ? 'bg-emerald-100 text-emerald-900' : 'bg-rose-100 text-rose-900')) + '</div>' +
          '<p class="text-xs font-bold text-slate-900 dark:text-white leading-relaxed" dir="auto">' + esc(r.q.q) + '</p>' +
          '<div class="text-[11px] font-extrabold ' + (r.right === null ? 'text-slate-600 dark:text-slate-300' : ok ? 'text-emerald-800 dark:text-emerald-300' : 'text-rose-800 dark:text-rose-300') + '" dir="auto">' +
          'إجابة الطالب: ' + (r.picked === null ? '—' : esc(LETTERS[r.picked] + ') ' + (r.q.options[r.picked] || ''))) +
          '</div>' +
          '</div>';
      }).join('');
      return head + '<div class="text-[11px] font-bold text-slate-500 dark:text-slate-400">الاختبار النهائي موضوعي (20 سؤال). ' + (rep.hasReview ? 'العلامات من نسخة المراجعة على حساب الطالب، والدرجة المعتمدة من السيرفر.' : 'تفاصيل التصحيح مش محفوظة للمحاولة دي.') + '</div><div class="space-y-2.5">' + (rows || '<div class="text-xs font-bold text-slate-500">لا توجد إجابات محفوظة.</div>') + '</div>';
    }

    var essays = rep.essay.filter(function (q) { return S.onlyAnswered ? wc(q.text) >= 1 : true; });
    var essayHtml = essays.length ? essays.map(function (q) {
      return essayCard({
        sim: { model: modelSim(q.text, q.x.a), cross: crossSim(q.text, examPeers(q.i)) },
        key: 'E' + S.exam + '-' + q.n, cardKey: 'C:E:' + S.exam + ':' + q.i, head: 'س' + q.n + ' — ' + (q.lid || ''), q: q.x.q, a: q.x.a, text: q.text, g: q.g, tm: q.tm,
        markText: q.g ? (Math.round(q.g.score * rep.each * 100) / 100) + ' / ' + rep.each : '',
        arch: !!q.arch, note: q.arch ? String(q.arch.note || '') : '',
        edit: { key: 'E:' + S.exam + ':' + q.i, max: rep.each, step: 0.5, unit: 'درجة', val: q.ov !== null ? q.ov : Math.round((q.g ? q.g.score * rep.each : 0) * 100) / 100, edited: q.ov !== null }
      });
    }).join('') : '<div class="rounded-xl p-3 text-xs font-bold text-slate-500 bg-slate-50 dark:bg-slate-700/40 border border-slate-200 dark:border-slate-600">لا توجد إجابات مقالية لعرضها في هذا الامتحان.</div>';

    var mcqWrongList = rep.mcq.filter(function (q) { return !(q.picked !== null && q.x.mcq && q.picked === q.x.mcq.correct); });
    var mcqHtml = rep.mcq.length ? '<details data-av-key="' + esc('wmcq' + S.exam) + '"' + (S.open['wmcq' + S.exam] ? ' open' : '') + ' class="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30">' +
      '<summary class="cursor-pointer list-none px-3 py-2 text-[11px] font-extrabold text-rose-900 dark:text-rose-200"><span class="av-chev">▼</span> ❌ الاختياري اللي غلط فيه: ' + mcqWrongList.length + ' من ' + rep.mt + ' — و' + (rep.mt - mcqWrongList.length) + ' صحيحة مخفية</summary>' +
      '<div class="px-3 pb-3 space-y-1.5">' + (mcqWrongList.length ? mcqWrongList.map(function (q) {
        var opts = (q.x.mcq && q.x.mcq.opts) || [];
        var mine = q.picked === null ? 'لم يجب' : (LETTERS[q.picked] + ') ' + (opts[q.picked] || ''));
        var right = q.x.mcq ? (LETTERS[q.x.mcq.correct] + ') ' + (opts[q.x.mcq.correct] || '')) : '—';
        return '<div class="text-[11px] font-bold leading-6" dir="auto">' +
          '<span class="text-slate-900 dark:text-slate-100">س' + q.n + ': ' + esc(String(q.x.q || (q.x.mcq && q.x.mcq.stem) || '')) + '</span>' +
          '<div class="text-rose-800 dark:text-rose-300">إجابته: ' + esc(mine) + '</div>' +
          '<div class="text-emerald-800 dark:text-emerald-300">الصحيحة: ' + esc(right) + '</div></div>';
      }).join('') : '<div class="text-[11px] font-bold text-slate-600 dark:text-slate-300">مفيش غلطات في الاختياري.</div>') + '</div></details>' : '';

    var toggle = '<button type="button" data-av-toggle="1" class="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100">' + (S.onlyAnswered ? 'إظهار كل الأسئلة' : 'إظهار المُجابة فقط') + '</button>';
    if (noSavedAnswers) return head + noAnsNote;
    return head + '<div class="flex flex-wrap items-center gap-1.5">' + chip('أسئلة مقالية: ' + rep.et + ' — كل سؤال ' + rep.each + ' درجة', 'bg-slate-200 text-slate-700 dark:bg-slate-600 dark:text-slate-200') + toggle + expandBtn() + '</div>' +
      '<div class="space-y-2.5">' + essayHtml + '</div>' + mcqHtml;
  }

  /* ---------- درجات كل الدروس لطالب واحد ---------- */
  function lessonGradesTable(picks, st) {
    var TH = 'p-2 border border-slate-200 dark:border-slate-600 bg-slate-100 dark:bg-slate-700 font-extrabold text-slate-800 dark:text-slate-100 whitespace-nowrap';
    var TD = 'p-2 border border-slate-200 dark:border-slate-600 text-center font-bold';
    var rows = lessonStruct().map(function (L) {
      var ms = mcqStats(picks, L.id), es = essayStats(picks, L.id, st);
      var complete = ms.total && ms.ans === ms.total && es.t && es.n === es.t;
      return '<tr>' +
        '<td class="p-2 border border-slate-200 dark:border-slate-600 font-bold text-slate-900 dark:text-white">' + esc(L.id + ' - ' + L.title) + '</td>' +
        '<td class="' + TD + '">' + (ms.total ? ms.right + ' / ' + ms.total : '—') + '</td>' +
        '<td class="' + TD + '">' + es.n + ' / ' + es.t + '</td>' +
        '<td class="' + TD + '">' + (es.n ? pct(es.avg) : '—') + '</td>' +
        '<td class="' + TD + '">' + (complete ? '✅' : '—') + '</td></tr>';
    }).join('');
    return '<details data-av-key="lessonGrades"' + (S.open['lessonGrades'] ? ' open' : '') + ' class="rounded-2xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800">' +
      '<summary class="cursor-pointer list-none p-3 text-xs font-extrabold text-slate-900 dark:text-white">📊 درجات الطالب في كل الدروس (اختياري / مقالي / تغطية) ▾</summary>' +
      '<div class="px-3 pb-3 overflow-x-auto"><table class="w-full text-[11px] sm:text-xs border-collapse" style="min-width:560px"><thead><tr>' +
      '<th class="' + TH + '">الدرس</th><th class="' + TH + '">درجة الاختياري</th><th class="' + TH + '">إجابات مقالية</th><th class="' + TH + '">متوسط التغطية</th><th class="' + TH + '">مكتمل</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div></details>';
  }

  /* ---------- ملخص درجات كل الطلاب ---------- */
  function allSummaryHtml() {
    if (!students().length) return '';
    return '<details id="av-allsum" data-av-key="allsum"' + (S.openAll ? ' open' : '') + ' class="rounded-2xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800">' +
      '<summary class="cursor-pointer list-none p-3.5 font-extrabold text-sm text-slate-900 dark:text-white">📊 درجات كل الطلاب (الدروس + كل الامتحانات) ▾</summary>' +
      '<div class="px-3.5 pb-3.5" id="av-allsum-body">' + (ALL.done ? allSummaryBody() : '<div class="text-xs font-bold text-slate-500">افتح الملخص لتحميل درجات الطلاب...</div>') + '</div></details>';
  }
  function allSummaryBody() {
    var TH = 'p-2 border border-slate-200 dark:border-slate-600 bg-slate-100 dark:bg-slate-700 font-extrabold whitespace-nowrap text-slate-800 dark:text-slate-100';
    var TD = 'p-2 border border-slate-200 dark:border-slate-600 text-center font-bold';
    var head = '<tr><th class="' + TH + '">الطالب</th><th class="' + TH + '">دروس مكتملة</th><th class="' + TH + '">اختياري الدروس</th><th class="' + TH + '">تغطية المقالي</th>' +
      ['1', '2', '3', '4', 'term'].map(function (k) { return '<th class="' + TH + '">' + esc((EXAMS.filter(function (e) { return e.k === k; })[0] || {}).name || k) + '</th>'; }).join('') +
      '<th class="' + TH + '">النهائي</th></tr>';
    var rows = students().map(function (st) {
      var p = S.cache[String(st.uid || '')] || {};
      var done = 0, r = 0, tot = 0, cov = 0, covN = 0;
      lessonStruct().forEach(function (L) {
        var ms = mcqStats(p, L.id), es = essayStats(p, L.id, st);
        r += ms.right; tot += ms.total;
        if (ms.total && ms.ans === ms.total && es.t && es.n === es.t) done++;
        if (es.n) { cov += es.avg; covN++; }
      });
      /* درجات الشامل من السيرفر (نفس مصدر جدول المعلم)، واللي على الملف درجة قديمة بس */
      var srvU = (typeof window.ictServerUnitsOf === 'function') ? (window.ictServerUnitsOf(st) || {}) : {};
      var cells = ['1', '2', '3', '4', 'term'].map(function (k) {
        var srv = srvU[k] || null;
        var sc = srv || (st.examScores && st.examScores[k]);
        var scMax = (sc && Number(sc.n) > 0) ? Number(sc.n) : ((k === 'term') ? 80 : 50);
        var lab = srv ? ' <span class="text-[10px] font-extrabold text-emerald-700 dark:text-emerald-300">السيرفر</span>' : '';
        return '<td class="' + TD + '">' + (sc && !sc.reset ? (Math.round(Number(sc.s) * 10) / 10) + ' / ' + scMax + lab : '—') + '</td>';
      }).join('');
      var srvF = srvFor(st);
      var fin = srvF ? (Number(srvF.r) + ' / ' + Number(srvF.t) + ' <span class="text-[10px] font-extrabold text-emerald-700 dark:text-emerald-300">السيرفر</span>')
        : '—';
      return '<tr><td class="p-2 border border-slate-200 dark:border-slate-600 font-extrabold text-slate-900 dark:text-white whitespace-nowrap">' + esc(st.fullName || st.username) + '</td>' +
        '<td class="' + TD + '">' + (tot ? done + ' / 14' : '—') + '</td><td class="' + TD + '">' + (tot ? r + ' / ' + tot : 'مفيش بيانات محفوظة') + '</td><td class="' + TD + '">' + (covN ? pct(cov / covN) : '—') + '</td>' + cells + '<td class="' + TD + '">' + fin + '</td></tr>';
    }).join('');
    var note = keysReady() ? '' : '<div class="rounded-xl p-2.5 mb-2 text-[11px] font-extrabold bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-800 leading-relaxed">مفتاح التصحيح مش محمّل على الجلسة دي، عشان كده الأرقام مش بتظهر. لازم تكون داخل بحساب المعلم عشان المفتاح يتقرأ من السيرفر.</div>';
    return note + '<div class="overflow-x-auto"><table class="w-full text-[11px] sm:text-xs border-collapse" style="min-width:760px"><thead><tr>' + head + '</tr></thead><tbody>' + rows + '</tbody></table></div>';
  }
  function loadAll() {
    if (ALL.loading || ALL.done) return;
    ALL.loading = true;
    Promise.all(students().map(function (st) { return loadAssess(String(st.uid || ''), false); })).then(function () {
      ALL.loading = false; ALL.done = true;
      var b = document.getElementById('av-allsum-body');
      if (b) b.innerHTML = allSummaryBody();
    });
  }

  /* ---------- تعديل درجة المعلم ---------- */
  function markInput(key) {
    var el = document.querySelector('[data-av-mark="' + String(key).replace(/"/g, '') + '"]');
    return el ? el.value : '';
  }
  function saveMark(key, clear) {
    try {
      if (!isTeacher()) { alert('تعديل الدرجات للمعلم فقط.'); return; }
      var st = studentByUid(S.uid);
      var c = cs();
      if (!st || !key) return;
      if (!c) { alert('تعذر الاتصال بالسحابة. حاول مرة أخرى.'); return; }
      var parts = String(key).split(':'), kind = parts[0], ts = Date.now(), upd = { updatedAt: ts };
      var val = null;
      if (!clear) {
        val = parseFloat(String(markInput(key)).replace(/[^\d.\-]/g, ''));
        if (isNaN(val)) { alert('اكتب درجة صحيحة الأول.'); return; }
      }
      var apply = function () {};
      if (kind === 'L') {
        if (val !== null && (val < 0 || val > 100)) { alert('الدرجة لازم تكون بين 0 و 100.'); return; }
        var em = Object.assign({}, st.essayMarks || {});
        if (clear) delete em[key]; else em[key] = { p: Math.round(val), t: ts };
        upd.essayMarks = em;
        apply = function () { st.essayMarks = em; };
      } else {
        var k = parts[1], idx = parts[2];
        var rep0 = examReport(st, k);
        if (!rep0 || rep0.kind !== 'unit') { alert('لا توجد إجابات محفوظة لهذا الامتحان.'); return; }
        var eachU = rep0.et ? 25 / rep0.et : 0;
        if (val !== null && (val < 0 || val > eachU + 0.001)) { alert('درجة السؤال لازم تكون بين 0 و ' + (Math.round(eachU * 100) / 100) + '.'); return; }
        var ex = Object.assign({}, st.examMarks || {});
        var map = Object.assign({}, ex[k] || {});
        if (clear) delete map[idx]; else map[idx] = { m: Math.round(val * 100) / 100, t: ts };
        ex[k] = map;
        upd.examMarks = ex;
        var st2 = Object.assign({}, st, { examMarks: ex });
        var rep = examReport(st2, k);
        var essMarks = 0;
        rep.essay.forEach(function (q) {
          var m = examMarkOf(st2, k, q.i);
          essMarks += (m !== null) ? Math.max(0, Math.min(eachU, m)) : (q.auto ? q.auto.score * eachU : 0);
        });
        var total = Math.round(((rep.mt ? rep.mcqRight * 25 / rep.mt : 0) + essMarks) * 100) / 100;
        var sc = { s: total, n: 50, t: ts, ver: 2, edited: ts };
        upd['examScores.' + k] = sc;
        apply = function () {
          st.examMarks = ex;
          st.examScores = Object.assign({}, st.examScores || {});
          st.examScores[k] = sc;
        };
      }
      upd.markNotice = { t: ts, kind: kind, key: key, lesson: (kind === 'L' ? parts[1] : (parts[1] || '')), val: clear ? null : (kind === 'L' ? Math.round(val) : Math.round(val * 100) / 100), cleared: !!clear };
      var ref = c.doc(c.db, 'artifacts', c.appId, 'public', 'data', 'students', String(st.uid || S.uid));
      var localVal = null;
      if (kind === 'L') localVal = clear ? null : { p: Math.round(val) };
      else localVal = clear ? null : { m: Math.round(val * 100) / 100 };
      c.updateDoc(ref, upd).then(function () {
        apply();
        setLocalMark(key, null);
        try { render(); } catch (e) {}
        try { if (typeof renderTeacherDashboard === 'function') renderTeacherDashboard(); } catch (e) {}
      }).catch(function () {
        setLocalMark(key, localVal);
        try { render(); } catch (e) {}
        alert('قواعد Firebase بتمنع المعلم من الكتابة في حساب الطالب، فالدرجة اتحفظت على هذا الجهاز فقط.');
      });
    } catch (e) { alert('تعذر حفظ التعديل. حاول مرة أخرى.'); }
  }

  /* ---------- تقرير أصعب الأسئلة على مستوى كل الطلاب ---------- */
  function hardestData() {
    var list = students(), mcq = {}, ess = {};
    var touchM = function (lid, i, x) {
      var k = lid + '|' + i;
      if (!mcq[k]) mcq[k] = { lid: lid, i: i, x: x, total: 0, wrong: 0, ex: {} };
      return mcq[k];
    };
    var touchE = function (lid, i, x) {
      var k = lid + '|' + i;
      if (!ess[k]) ess[k] = { lid: lid, i: i, x: x, n: 0, cov: 0 };
      return ess[k];
    };
    list.forEach(function (st) {
      var uid = String(st.uid || ''), picks = S.cache[uid] || null;
      if (picks) {
        lessonStruct().forEach(function (L) {
          var items = A(L.id) || [];
          items.forEach(function (x, i) {
            if (x.qtype === 'موضوعي' && x.mcq) {
              var v = picks['assess-' + L.id + '-' + i];
              if (v === undefined) v = picks['comp-' + L.id + '-' + i];
              if (v === undefined || v === null) return;
              var a = touchM(L.id, i, x);
              a.total++;
              if (v !== x.mcq.correct) a.wrong++;
            } else if (x.q) {
              var t = answerOf(picks, L.id, i);
              if (wc(t) < 1) return;
              var g = gradeEssay(L.id, x, t);
              if (!g) return;
              var e = touchE(L.id, i, x);
              e.n++; e.cov += g.score;
            }
          });
        });
      }
      EXAMS.forEach(function (ex) {
        if (ex.k === 'final') return;
        var lg = examLogOf(st, ex.k); if (!lg) return;
        var ls = normList(lg);
        ls.forEach(function (r, i) {
          var x = (A(r[1]) ? A(r[1])[r[2]] : null);
          if (!x || r[0] !== 'm' || !x.mcq) return;
          var picked = lg.res ? lg.res[i] : undefined;
          if (typeof picked !== 'number') return;
          var a = touchM(r[1], r[2], x);
          a.total++;
          a.ex[ex.k] = (a.ex[ex.k] || 0) + 1;
          if (picked !== x.mcq.correct) a.wrong++;
        });
      });
    });
    return { mcq: mcq, ess: ess };
  }

  function weeklySummaryText() {
    var list = students(), week = Date.now() - 7 * 24 * 3600 * 1000;
    var subs = 0, scores = [];
    list.forEach(function (st) {
      EXAMS.forEach(function (ex) {
        var lg = examLogOf(st, ex.k);
        if (lg && (lg.t || 0) >= week) subs++;
        var sc = st.examScores && st.examScores[ex.k];
        if (sc && !sc.reset) scores.push(sc.s / ((Number(sc.n) > 0) ? Number(sc.n) : ((ex.k === 'term') ? 80 : 50)));
      });
    });
    var avg = scores.length ? Math.round(scores.reduce(function (a, b) { return a + b; }, 0) / scores.length * 100) : null;
    var HD = hardestData(), mcq = HD.mcq;
    var rows = Object.keys(mcq).map(function (k) { return mcq[k]; }).filter(function (a) { return a.total >= 2 && a.wrong > 0; });
    rows.sort(function (a, b) { return (b.wrong / b.total) - (a.wrong / a.total) || b.wrong - a.wrong; });
    rows = rows.slice(0, 3);
    var lines = [];
    lines.push('ملخص الأسبوع — منصة م/ وليد محمود');
    lines.push('الطلاب المسجلون: ' + list.length);
    lines.push('امتحانات اتسلّمت آخر 7 أيام: ' + subs);
    if (avg !== null) lines.push('متوسط نسبة الدرجات في الامتحانات: ' + avg + '٪');
    if (rows.length) {
      lines.push('أصعب الأسئلة عند الطلاب:');
      rows.forEach(function (a, i) {
        var L = lessonById(a.lid);
        lines.push((i + 1) + ') ' + (L ? L.title : a.lid) + ' — غلط ' + a.wrong + ' من ' + a.total + ' (' + pct(a.wrong / a.total) + ')');
        lines.push('   ' + String(a.x.mcq.stem || '').slice(0, 90));
      });
    }
    lines.push('المنصة: https://ict-walid.github.io/');
    return lines.join('\n');
  }
  function summaryHtml() {
    var txt = weeklySummaryText();
    var wa = 'https://wa.me/?text=' + encodeURIComponent(txt);
    return '<details data-av-key="weekly" class="rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700/40">' +
      '<summary class="cursor-pointer list-none px-3 py-2 text-[11px] font-extrabold text-slate-800 dark:text-slate-100"><span class="av-chev">▼</span> 📱 ملخص الأسبوع (جاهز للواتساب)</summary>' +
      '<div class="px-3 pb-3 space-y-2">' +
      '<textarea readonly rows="9" dir="auto" class="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-[11px] leading-6 font-bold text-slate-800 dark:text-slate-100">' + esc(txt) + '</textarea>' +
      '<div class="flex flex-wrap items-center gap-1.5">' +
      '<a href="' + wa + '" target="_blank" rel="noopener" class="px-3 py-1.5 rounded-full text-[11px] font-extrabold bg-emerald-600 text-white">افتح واتساب وابعت</a>' +
      '<button type="button" data-av-copyweekly="1" class="px-3 py-1.5 rounded-full text-[11px] font-extrabold bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100">انسخ النص</button>' +
      '<span class="text-[11px] font-bold text-slate-500 dark:text-slate-400">النص بيتبعت من واتسابك انت، مش من المنصة.</span>' +
      '</div></div></details>';
  }

  function bodyReport() {
    var list = students();
    if (!list.length) return '<div class="text-xs font-bold text-slate-500">لا يوجد طلاب مسجلون بعد.</div>';
    var loaded = list.filter(function (st) { return S.cache[String(st.uid || '')]; }).length;
    if (!loaded) {
      return '<div class="rounded-xl p-3 text-xs font-extrabold bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-800 leading-relaxed">' +
        'التقرير بيقرأ إجابات كل الطلاب، فمحتاج تحمّلهم الأول.<br><button type="button" data-av-loadall="1" class="mt-2 px-3 py-1.5 rounded-full text-[11px] font-extrabold bg-blue-700 text-white">حمّل إجابات كل الطلاب</button></div>';
    }
    var TH = 'p-2 border border-slate-200 dark:border-slate-600 bg-slate-100 dark:bg-slate-700 font-extrabold whitespace-nowrap text-slate-800 dark:text-slate-100';
    var TD = 'p-2 border border-slate-200 dark:border-slate-600 font-bold';
    var HD = hardestData(), mcq = HD.mcq, ess = HD.ess;
    var mrows = Object.keys(mcq).map(function (k) { return mcq[k]; }).filter(function (a) { return a.total >= 2 && a.wrong > 0; });
    mrows.sort(function (a, b) { var ra = a.wrong / a.total, rb = b.wrong / b.total; return (b.wrong - a.wrong) || (rb - ra); });
    mrows = mrows.slice(0, 20);
    var lessonTitle = function (lid) { var L = lessonById(lid); return L ? L.title : lid; };
    var mHtml = mrows.length ? '<div class="overflow-x-auto"><table class="w-full text-[11px] sm:text-xs border-collapse" style="min-width:720px"><thead><tr>' +
      '<th class="' + TH + '">#</th><th class="' + TH + '">الدرس</th><th class="' + TH + '">السؤال</th><th class="' + TH + '">غلط</th><th class="' + TH + '">نسبة الغلط</th><th class="' + TH + '">الإجابة الصحيحة</th></tr></thead><tbody>' +
      mrows.map(function (a, n) {
        var m = a.x.mcq, opts = m.opts || [];
        var rate = a.wrong / a.total;
        var cls = rate >= 0.5 ? 'text-rose-700 dark:text-rose-300' : 'text-amber-700 dark:text-amber-300';
        return '<tr><td class="' + TD + ' text-center font-extrabold">' + (n + 1) + '</td>' +
          '<td class="' + TD + '">' + esc(lessonTitle(a.lid)) + '</td>' +
          '<td class="' + TD + ' leading-6" dir="auto">' + esc(String(m.stem || '').slice(0, 120)) + '</td>' +
          '<td class="' + TD + ' text-center">' + a.wrong + ' / ' + a.total + '</td>' +
          '<td class="' + TD + ' text-center font-extrabold ' + cls + '">' + pct(rate) + '</td>' +
          '<td class="' + TD + ' leading-6" dir="auto">' + esc(LETTERS[m.correct] + ') ' + (opts[m.correct] || '')) + '</td></tr>';
      }).join('') + '</tbody></table></div>'
      : '<div class="text-xs font-bold text-slate-500">مفيش سؤال اختياري اتغلط فيه طالبين أو أكتر لحد الآن.</div>';
    var erows = Object.keys(ess).map(function (k) { return ess[k]; }).filter(function (a) { return a.n >= 2; })
      .map(function (a) { a.avg = a.cov / a.n; return a; });
    erows.sort(function (a, b) { return a.avg - b.avg; });
    erows = erows.slice(0, 12);
    var eHtml = erows.length ? '<div class="overflow-x-auto"><table class="w-full text-[11px] sm:text-xs border-collapse" style="min-width:640px"><thead><tr>' +
      '<th class="' + TH + '">#</th><th class="' + TH + '">الدرس</th><th class="' + TH + '">السؤال المقالي</th><th class="' + TH + '">متوسط التغطية</th><th class="' + TH + '">عدد الإجابات</th></tr></thead><tbody>' +
      erows.map(function (a, n) {
        return '<tr><td class="' + TD + ' text-center font-extrabold">' + (n + 1) + '</td>' +
          '<td class="' + TD + '">' + esc(lessonTitle(a.lid)) + '</td>' +
          '<td class="' + TD + ' leading-6" dir="auto">' + esc(String(a.x.q || '').slice(0, 120)) + '</td>' +
          '<td class="' + TD + ' text-center font-extrabold ' + (a.avg < 0.5 ? 'text-rose-700 dark:text-rose-300' : 'text-amber-700 dark:text-amber-300') + '">' + pct(a.avg) + '</td>' +
          '<td class="' + TD + ' text-center">' + a.n + '</td></tr>';
      }).join('') + '</tbody></table></div>'
      : '<div class="text-xs font-bold text-slate-500">محتاج إجابتين على نفس السؤال المقالي على الأقل عشان يظهر هنا.</div>';
    return '<div class="space-y-3">' + summaryHtml() +
      '<div class="flex flex-wrap items-center gap-1.5">' + chip('طلاب محمّلين: ' + loaded + ' من ' + list.length, 'bg-blue-100 text-blue-900') +
      chip('أسئلة اختيارية فيها غلط: ' + mrows.length, 'bg-amber-100 text-amber-900') + '</div>' +
      '<div class="text-xs font-bold text-slate-600 dark:text-slate-300 leading-relaxed">الأسئلة الاختيارية مرتبة بالأكثر غلطًا بين كل الطلاب، وتحتاج سؤالًا أجابه طالبان على الأقل. الأسئلة المقالية مرتبة بالأقل تغطيةً لعناصر الإجابة النموذجية.</div>' +
      '<div class="text-sm font-extrabold text-slate-900 dark:text-white">أصعب الأسئلة الاختيارية</div>' + mHtml +
      '<div class="text-sm font-extrabold text-slate-900 dark:text-white pt-1">أصعب الأسئلة المقالية</div>' + eHtml +
      '</div>';
  }

  function render() {
    try {
      var host = ensure(); if (!host) return;
      if (!isTeacher()) { host.innerHTML = ''; return; }
      var pk = pickers();
      var body = S.tab === 'lessons' ? bodyLessons() : (S.tab === 'report' ? bodyReport() : bodyExams());
      host.innerHTML = '<h3 class="text-lg font-extrabold text-slate-900 dark:text-white">📝 إجابات ودرجات الطلاب</h3>' +
        '<div class="text-xs font-bold text-slate-600 dark:text-slate-300 leading-relaxed">درجات كل طالب في الدروس (الاختياري والمقالي) وفي كل الامتحانات، وإجاباتهم المقالية اللي كتبوها بنفسهم مع الإجابة النموذجية. تقدر تعدّل درجة أي سؤال مقالي بإيدك من الكارت وتضغط حفظ — التعديل بيتسجل على حساب الطالب وبيفضل محفوظ.</div>' +
        authRow() + toolbar() + pk + '<div id="av-body">' + body + '</div>' + allSummaryHtml();
    } catch (e) {}
  }

  function ensure() {
    var list = document.getElementById('td-students-list');
    if (!list) return null;
    var card = list.parentElement;
    var host = document.getElementById('av-card');
    if (!host) {
      host = document.createElement('div'); host.id = 'av-card'; host.className = CARD;
      var pb = document.getElementById('pb-card');
      if (pb && pb.parentElement === card.parentElement) pb.parentElement.insertBefore(host, pb.nextSibling);
      else card.parentElement.insertBefore(host, card);
      if (!document.getElementById('av-style')) {
        var stl = document.createElement('style'); stl.id = 'av-style';
        stl.textContent = '#av-card summary::-webkit-details-marker{display:none}#av-card summary{list-style:none}' +
          '#av-card .av-chev{display:inline-block;font-size:10px;line-height:1;color:#64748b;transition:transform .15s ease;margin-inline-end:4px;transform:translateY(-1px)}' +
          '#av-card details[open]>summary .av-chev{transform:rotate(180deg)}' +
          'html.dark #av-card .av-chev{color:#94a3b8}';
        document.head.appendChild(stl);
      }
      host.addEventListener('click', function (ev) {
        var t = ev.target && ev.target.closest ? ev.target.closest('button') : null;
        if (!t) return;
        if (t.getAttribute('data-av-tab')) { S.tab = t.getAttribute('data-av-tab'); render(); if (S.tab === 'lessons') loadAssess(S.uid, false); }
        else if (t.getAttribute('data-av-refresh')) { S.cache = {}; loadAssess(S.uid, true); render(); }
        else if (t.getAttribute('data-av-toggle')) { S.onlyAnswered = !S.onlyAnswered; render(); }
        else if (t.getAttribute('data-av-signin')) { doSignIn(); }
        else if (t.getAttribute('data-av-signout')) { var c0 = cs(); try { c0.auth.signOut(); } catch (e) {} S.cache = {}; render(); }
        else if (t.getAttribute('data-av-loadall')) { loadAll(); setTimeout(function () { try { render(); } catch (e) {} }, 3500); }
        else if (t.getAttribute('data-av-copyweekly')) { try { var ta = t.closest('details').querySelector('textarea'); ta.select(); document.execCommand('copy'); t.textContent = 'تم النسخ ✓'; } catch (e) { alert('انسخ النص من الصندوق يدويًا.'); } }
        else if (t.getAttribute('data-av-expand')) { var open = anyOpen(); cardKeys().forEach(function (k) { S.open[k] = !open; }); render(); }
        else if (t.getAttribute('data-av-save')) { saveMark(t.getAttribute('data-av-save'), false); }
        else if (t.getAttribute('data-av-clear')) { saveMark(t.getAttribute('data-av-clear'), true); }
        else if (t.getAttribute('data-av-unlock')) { unlockLesson(); }
      });
      host.addEventListener('change', function (ev) {
        var t = ev.target; if (!t) return;
        if (t.getAttribute('data-av-student')) { S.uid = t.value; S.lesson = ''; render(); loadAssess(S.uid, false); }
        else if (t.getAttribute('data-av-lesson')) { S.lesson = t.value; render(); }
        else if (t.getAttribute('data-av-exam')) { S.exam = t.value; render(); }
      });
      host.addEventListener('toggle', function (ev) {
        var d = ev.target; if (!d || !d.getAttribute) return;
        var k = d.getAttribute('data-av-key');
        if (!k) return;
        if (k === 'allsum') { S.openAll = !!d.open; if (d.open) loadAll(); return; }
        S.open[k] = d.open;
      }, true);
    }
    return host;
  }

  function onDash() {
    var list = document.getElementById('td-students-list');
    if (!list) { var h = document.getElementById('av-card'); if (h) h.remove(); return; }
    render();
    if (S.tab === 'lessons' && S.uid && !S.cache[S.uid] && !S.loading[S.uid]) loadAssess(S.uid, false);
  }

  function wrap() {
    var f = window.renderTeacherDashboard;
    if (typeof f !== 'function' || f.__av) return;
    var g = function () { var r = f.apply(this, arguments); try { onDash(); } catch (e) {} return r; };
    g.__sg = f.__sg; g.__pb = f.__pb; g.__av = true;
    window.renderTeacherDashboard = g;
  }
  wrap();
  loadKeys();
  setInterval(function () {
    try {
      if (!isTeacher()) return;
      loadKeys();
      var h = document.getElementById('av-card');
      if (h && h.offsetParent !== null && !document.getElementById('av-body')) render();
    } catch (e) {}
  }, 5000);
})();
