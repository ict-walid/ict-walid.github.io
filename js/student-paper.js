/* =====================================================================
   ورقة طالب معيّن بإجاباته ودرجته — لوحة المعلم
   ---------------------------------------------------------------------
   المعلم بيختار الطالب، ويختار:
     • «ملخص الدرجات» — ورقة فيها درجات الشامل 1–4 والنهائي وعدد الدروس
       اللي خلصها وإجابات المقالي المختصرة.
     • «درس معيّن» — كل أسئلة الدرس: إجابة الطالب، الإجابة الصحيحة أو
       النموذجية، والدرجة.
     • «كل الدروس» — نفس الحاجة لكل درس الطالب جاوب فيه.
   وتطلع Word (قابل للتعديل) أو طباعة/PDF — للاجتماع مع ولي الأمر أو
   للمراجعة.
   البيانات: إجابات الطالب من قاعدة البيانات (نفس المسار اللي بيقرأه كارت
   «إجابات ودرجات الطلاب»)، والإجابات الصحيحة من السيرفر (teacher.answers)،
   والدرجات من السيرفر (teacher.progress.batch).
   ===================================================================== */
(function () {
  'use strict';
  if (window.__studentPaperLoaded) return;
  window.__studentPaperLoaded = true;

  var CARD = 'bg-white dark:bg-slate-800 rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4';
  var LETTERS = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];
  var UNIT_NAME = { 1: 'شامل 1', 2: 'شامل 2', 3: 'شامل 3', 4: 'شامل 4', term: 'شامل الترم' };
  var S = { uid: '', scope: 'summary', lesson: '', busy: false };

  function X() { return window.ictExamExport || null; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function isTeacher() {
    try { return !!(typeof appState !== 'undefined' && appState && appState.isTeacherMode); } catch (e) { return false; }
  }
  function status(msg, kind) {
    var el = document.getElementById('sp-status');
    if (!el) return;
    var cls = kind === 'err' ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 border-rose-300'
      : kind === 'ok' ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 border-emerald-300'
        : 'bg-slate-50 dark:bg-slate-700/40 text-slate-700 dark:text-slate-200 border-slate-300';
    el.className = 'rounded-xl border px-3 py-2 text-xs font-extrabold ' + cls;
    el.textContent = msg;
    el.style.display = msg ? 'block' : 'none';
  }

  /* ---------- الطلاب ---------- */
  function reg() { try { return (typeof studentsRegistry !== 'undefined' && studentsRegistry) ? studentsRegistry : {}; } catch (e) { return {}; } }
  function isTestAccount(s, k) {
    var marks = [String(s.uid || ''), String(k || ''), String(s.email || ''), String(s.username || ''), String(s.fullName || '')];
    for (var i = 0; i < marks.length; i++) {
      var v = marks[i].toLowerCase();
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
      if (!uid) return;
      out.push(Object.assign({}, s, { uid: uid }));
    });
    return out.sort(function (a, b) { return String(a.fullName || a.username).localeCompare(String(b.fullName || b.username), 'ar'); });
  }
  function studentByUid(uid) {
    var list = students();
    for (var i = 0; i < list.length; i++) if (String(list[i].uid) === String(uid)) return list[i];
    return null;
  }

  /* ---------- الدروس ---------- */
  function lessons() {
    var out = [];
    try {
      var cur = (typeof window.ictCurriculum === 'function') ? window.ictCurriculum() : [];
      (cur || []).forEach(function (ch) {
        (ch.lessons || []).forEach(function (l) { out.push({ id: String(l.id), title: l.title || '' }); });
      });
    } catch (e) { }
    return out;
  }

  /* ---------- بيانات الطالب ---------- */
  function loadAnswers(uid) {
    var c = window.cloudStore;
    if (!c || !c.ready || !c.db) return Promise.resolve({});
    function get(name) {
      return c.getDoc(c.doc(c.db, 'artifacts', c.appId, 'public', 'data', 'students', uid, 'assessData', name))
        .then(function (snap) { return snap && snap.exists && snap.exists() ? (snap.data() || {}) : {}; })
        .catch(function () { return {}; });
    }
    return Promise.all([get('picks'), get('drafts')]).then(function (r) {
      return Object.assign({}, (r[0] && r[0].picks) || {}, (r[1] && r[1].drafts) || {});
    });
  }
  function loadGrades(uid) {
    return X().srv('teacher.progress.batch', { uids: [String(uid)] }).then(function (j) {
      var d = (j && j.ok && j.byUid && j.byUid[String(uid)]) || null;
      return d || { units: {}, final: null };
    }, function () { return { units: {}, final: null }; });
  }
  function loadKeys() {
    return X().srv('teacher.answers', {}).then(function (j) { return (j && j.ok && j.keys) || {}; }, function () { return {}; });
  }

  /* إجابة الطالب على سؤال: {kind:'mcq'|'essay', pick, text} */
  function answerOf(picks, lid, i, isMcq) {
    if (isMcq) {
      var v = picks['assess-' + lid + '-' + i];
      if (v === undefined) v = picks['comp-' + lid + '-' + i];
      return { kind: 'mcq', pick: (v === undefined ? null : Number(v)), text: '' };
    }
    var a = picks['essay:assess-' + lid + '-' + i];
    if (a === undefined || a === null || String(a).trim() === '') a = picks['essay:comp-' + lid + '-' + i];
    return { kind: 'essay', pick: null, text: String(a == null ? '' : a) };
  }
  function qItems(lid) {
    try { if (typeof T1_QUESTIONS !== 'undefined' && T1_QUESTIONS[lid]) return T1_QUESTIONS[lid]; } catch (e) { }
    return [];
  }
  function isMcqQ(x) { return !!(x && x.qtype === 'موضوعي' && x.mcq && x.mcq.opts && x.mcq.opts.length); }

  /* ---------- بناء المحتوى ---------- */
  /*
     بتجمع كل حاجة عن الطالب المختار: الدرجات، الدروس المكتملة، وإجابات المقالي —
     عشان تتطبع في ورقة واحدة أو تتحفظ PDF.
   */
  function collect(uid, scope, lessonId) {
    var st = studentByUid(uid) || {};
    return Promise.all([loadAnswers(uid), loadGrades(uid), loadKeys()]).then(function (r) {
      var picks = r[0] || {}, grades = r[1] || { units: {}, final: null }, keys = r[2] || {};
      var name = String(st.fullName || st.username || 'طالب');
      var ls = lessons();
      var wanted = [];
      if (scope === 'lesson') wanted = ls.filter(function (l) { return l.id === String(lessonId); });
      else if (scope === 'all') {
        wanted = ls.filter(function (l) {
          var items = qItems(l.id);
          for (var i = 0; i < items.length; i++) {
            var a = answerOf(picks, l.id, i, isMcqQ(items[i]));
            if (a.kind === 'mcq' ? a.pick !== null : a.text.trim()) return true;
          }
          return false;
        });
      }
      var sections = wanted.map(function (l) {
        var items = qItems(l.id), out = [];
        items.forEach(function (x, i) {
          var a = answerOf(picks, l.id, i, isMcqQ(x));
          var answered = a.kind === 'mcq' ? a.pick !== null : !!a.text.trim();
          var K = keys[l.id] || {};
          var right = a.kind === 'mcq' ? ((K.mcq || [])[i]) : null;
          var model = a.kind === 'mcq' ? '' : String(((K.essay || [])[i]) || '');
          if (scope !== 'all' || answered) {
            out.push({
              n: out.length + 1, text: isMcqQ(x) ? String(x.mcq.stem || x.q || '') : String(x.q || ''),
              opts: isMcqQ(x) ? x.mcq.opts.slice() : null,
              answered: answered, pick: a.pick, essay: a.text,
              right: (right === undefined || right === null) ? null : Number(right),
              model: model
            });
          }
        });
        return { id: l.id, title: l.title || '', items: out };
      }).filter(function (s) { return s.items.length; });

      /* ملخص: عدد الأسئلة المجابة وعدد الصحيح */
      var mcqAll = 0, mcqRight = 0, essAll = 0;
      ls.forEach(function (l) {
        var items = qItems(l.id), K = keys[l.id] || {};
        items.forEach(function (x, i) {
          var a = answerOf(picks, l.id, i, isMcqQ(x));
          if (a.kind === 'mcq') {
            if (a.pick !== null) { mcqAll++; var rr = ((K.mcq || [])[i]); if (rr !== undefined && rr !== null && Number(rr) === a.pick) mcqRight++; }
          } else if (a.text.trim()) essAll++;
        });
      });
      return {
        name: name, grade: String(st.grade || 'تانية بكالوريا'), uid: uid,
        units: grades.units || {}, final: grades.final || null,
        sections: sections, mcqAll: mcqAll, mcqRight: mcqRight, essAll: essAll,
        scope: scope, lessonId: lessonId
      };
    });
  }

  function summaryLines(data) {
    var out = [];
    ['1', '2', '3', '4', 'term'].forEach(function (k) {
      var u = data.units[k];
      if (u && typeof u.s === 'number') out.push((UNIT_NAME[k] || ('شامل ' + k)) + ': ' + (Math.round(u.s * 10) / 10) + ' / ' + (u.n || (k === 'term' ? 80 : 50)));
    });
    if (data.final && typeof data.final.r === 'number') out.push('الاختبار النهائي: ' + data.final.r + ' / ' + (data.final.t || 20) + ' (' + (data.final.pct || Math.round(data.final.r * 100 / (data.final.t || 20))) + '%)');
    if (!out.length) out.push('مفيش درجات امتحانات مسجلة على السيرفر للطالب ده لحد الآن.');
    out.push('أسئلة موضوعية اتجاوبت: ' + data.mcqAll + ' — منها صح: ' + data.mcqRight);
    out.push('أسئلة مقالية اتكتبت: ' + data.essAll);
    return out;
  }

  function docBody(data, logo) {
    var P = X().para, B = X().blank;
    var h = '';
    if (logo && logo.data) h += X().logoXml('rIdImg1', logo.cx, logo.cy);
    h += P('منصة مستر وليد محمود — برمجة وذكاء اصطناعي وتكنولوجيا المعلومات', { b: true, size: 24, align: 'center', after: 60 });
    h += P('ورقة الطالب — الإجابات والدرجات', { b: true, size: 32, align: 'center', color: '1D4ED8', after: 60 });
    h += P('الطالب: ' + data.name, { b: true, size: 26, after: 40 });
    h += P('الصف: ' + data.grade + '    •    التاريخ: ' + new Date().toLocaleDateString('ar-EG-u-nu-latn'), { size: 22, after: 120 });
    h += P('ملخص الدرجات', { b: true, size: 26, shade: 'E2E8F0', after: 100, keep: true, border: true });
    summaryLines(data).forEach(function (t) { h += P(t, { size: 22, after: 40 }); });
    if (data.scope === 'summary') return h;
    if (!data.sections.length) {
      h += B(1);
      h += P('مفيش إجابات محفوظة على الدروس في النطاق المختار.', { b: true, size: 22 });
      return h;
    }
    data.sections.forEach(function (sec) {
      h += X().pageBreak();
      h += P('الدرس ' + sec.id + (sec.title ? ' — ' + sec.title : ''), { b: true, size: 28, shade: 'DBEAFE', after: 120, keep: true, border: true });
      sec.items.forEach(function (it) {
        h += P('(س' + it.n + ') ' + it.text, { b: true, size: 22, keep: true });
        if (it.opts) {
          it.opts.forEach(function (o, oi) {
            var mark = '';
            if (it.pick !== null && oi === it.pick) mark = ' ← إجابة الطالب';
            if (it.right !== null && oi === it.right) mark += ' ← الصحيحة';
            h += P('(' + LETTERS[oi] + ') ' + o + mark, { size: 21, after: 20 });
          });
          h += P('النتيجة: ' + (it.pick === null ? 'لم يجب' : (it.right !== null && it.pick === it.right ? 'صحيحة ✔' : 'غير صحيحة ✘')), { size: 21, b: true, color: (it.pick !== null && it.right !== null && it.pick === it.right) ? '166534' : 'B91C1C', after: 100 });
        } else {
          h += P('إجابة الطالب: ' + (it.essay.trim() ? it.essay : '(لم يكتب إجابة)'), { size: 21, after: 40 });
          if (it.model) h += P('الإجابة النموذجية: ' + it.model, { size: 20, color: '475569', after: 100 });
        }
      });
    });
    return h;
  }

  /*
     نسخة الطباعة (A4) من ورقة الطالب. لو غيّرت شكل الملخص، غيّره هنا كمان
     عشان الطباعة تطلع زي الشاشة.
   */
  function printHtml(data) {
    var h = '<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>ورقة ' + esc(data.name) + '</title>' +
      '<style>@page{size:A4;margin:14mm}body{font-family:"Cairo","Segoe UI",Arial,sans-serif;color:#0f172a;margin:0}' +
      '.lg{text-align:center}.lg img{width:72px}' +
      'h1{font-size:18px;text-align:center;margin:4px 0}h2{font-size:15px;text-align:center;color:#1d4ed8;margin:0 0 10px}' +
      '.meta{display:flex;justify-content:space-between;border:1px solid #cbd5e1;border-radius:6px;padding:6px 10px;font-size:12px;font-weight:700;margin-bottom:10px}' +
      '.sec{background:#dbeafe;border-bottom:2px solid #93c5fd;font-size:14px;font-weight:800;padding:6px 8px;margin:14px 0 8px;border-radius:6px;page-break-after:avoid}' +
      '.q{font-size:13px;font-weight:800;margin:9px 0 3px;line-height:1.8}.o{font-size:12px;margin:2px 16px;line-height:1.7}' +
      '.ok{color:#166534;font-weight:800}.bad{color:#b91c1c;font-weight:800}.ans{font-size:12px;margin:3px 10px;line-height:1.8}' +
      '.sum{font-size:13px;line-height:2;font-weight:700}.no{text-align:center;margin-top:18px}button{padding:10px 22px;border-radius:10px;border:0;background:#1d4ed8;color:#fff;font-weight:800;font-size:14px;cursor:pointer}@media print{.no{display:none}}</style></head><body>';
    h += '<div class="lg"><img src="/img/logo.png" alt=""></div>';
    h += '<h1>منصة مستر وليد محمود — برمجة وذكاء اصطناعي وتكنولوجيا المعلومات</h1>';
    h += '<h2>ورقة الطالب — الإجابات والدرجات</h2>';
    h += '<div class="meta"><span>الطالب: ' + esc(data.name) + '</span><span>الصف: ' + esc(data.grade) + '</span><span>' + esc(new Date().toLocaleDateString('ar-EG-u-nu-latn')) + '</span></div>';
    h += '<div class="sum">' + summaryLines(data).map(function (t) { return esc(t); }).join('<br>') + '</div>';
    if (data.scope !== 'summary') {
      data.sections.forEach(function (sec) {
        h += '<div class="sec">الدرس ' + esc(sec.id) + (sec.title ? ' — ' + esc(sec.title) : '') + '</div>';
        sec.items.forEach(function (it) {
          h += '<div class="q">(س' + it.n + ') ' + esc(it.text) + '</div>';
          if (it.opts) {
            it.opts.forEach(function (o, oi) {
              var mark = '';
              if (it.pick !== null && oi === it.pick) mark = ' ← إجابة الطالب';
              if (it.right !== null && oi === it.right) mark += ' ← الصحيحة';
              h += '<div class="o">(' + LETTERS[oi] + ') ' + esc(o) + esc(mark) + '</div>';
            });
            h += '<div class="ans ' + (it.pick !== null && it.right !== null && it.pick === it.right ? 'ok' : 'bad') + '">' +
              (it.pick === null ? 'لم يجب' : (it.right !== null && it.pick === it.right ? 'صحيحة ✔' : 'غير صحيحة ✘')) + '</div>';
          } else {
            h += '<div class="ans">إجابة الطالب: ' + esc(it.essay.trim() ? it.essay : '(لم يكتب إجابة)') + '</div>';
            if (it.model) h += '<div class="ans" style="color:#475569">الإجابة النموذجية: ' + esc(it.model) + '</div>';
          }
        });
      });
    }
    h += '<div class="no"><button onclick="window.print()">🖨️ اطبع أو احفظ PDF</button></div></body></html>';
    return h;
  }

  function fileName(data) { return ('ورقة ' + data.name).replace(/[\\/:*?"<>|]/g, '-') + '.docx'; }

  function run(kind) {
    if (S.busy) return;
    if (!S.uid) { status('اختار الطالب الأول.', 'err'); return; }
    if (S.scope === 'lesson' && !S.lesson) { status('اختار الدرس.', 'err'); return; }
    S.busy = true;
    status('⏳ بجهّز الورقة…', '');
    collect(S.uid, S.scope, S.lesson).then(function (data) {
      if (kind === 'print') {
        var w = window.open('', '_blank');
        if (!w) { status('المتصفح منع فتح صفحة الطباعة. اسمح بالنوافذ المنبثقة وجرب تاني.', 'err'); S.busy = false; return; }
        w.document.open(); w.document.write(printHtml(data)); w.document.close();
        status('الورقة اتفتحت في تاب جديد — اضغط «اطبع أو احفظ PDF».', 'ok');
        S.busy = false;
        return;
      }
      X().loadLogo().then(function (logo) {
        var blob = X().buildBlobFromBody(docBody(data, logo), logo);
        X().download(blob, fileName(data));
        status('تم تنزيل الورقة: ' + data.name + '.', 'ok');
        S.busy = false;
      });
    }).catch(function () {
      status('مقدرتش أجهّز الورقة دلوقتي. اتأكد من النت وجرب تاني.', 'err');
      S.busy = false;
    });
  }

  /* «بيتحمّل…» بدل «مفيش طلاب» لحد ما سجل الطلاب يوصل — عرض بس، مفيش أي منطق */
  function studentsLoading() {
    try {
      if (Object.keys(studentsRegistry || {}).length) return false;
      return !teacherUnsubscribe;
    } catch (e) { return false; }
  }

  /* ---------- الواجهة ---------- */
  function studentOptions() {
    var list = students();
    if (!list.length) return '<option value="">' + (studentsLoading() ? 'بيتحمّل…' : 'مفيش طلاب مسجلين') + '</option>';
    return '<option value="">— اختار الطالب —</option>' + list.map(function (s) {
      return '<option value="' + esc(s.uid) + '"' + (String(S.uid) === String(s.uid) ? ' selected' : '') + '>' + esc(s.fullName || s.username) + '</option>';
    }).join('');
  }
  /*
     البند 8: القايمة كانت بتترسم قبل ما سجل الطلاب يوصل، فتفضل «مفيش طلاب مسجلين»
     لحد ما الصفحة تتعمل لها reload. بنعيد ملي القايمة أول ما السجل يبقى فيه طلاب.
  */
  function refreshStudentOptions() {
    var sel = document.getElementById('sp-student');
    if (!sel) return;
    var list = students();
    if (!list.length) return;
    var sig = list.map(function (s) { return String(s.uid) + ':' + (s.fullName || s.username || ''); }).join('|');
    if (sel.getAttribute('data-sig') === sig) return;
    sel.setAttribute('data-sig', sig);
    var keep = sel.value || String(S.uid || '');
    sel.innerHTML = studentOptions();
    if (keep) { sel.value = keep; }
    if (sel.value !== keep && keep) sel.value = '';
  }
  setInterval(refreshStudentOptions, 1500);
  document.addEventListener('click', function () { setTimeout(refreshStudentOptions, 60); }, true);

  function lessonOptions() {
    return '<option value="">— اختار الدرس —</option>' + lessons().map(function (l) {
      return '<option value="' + esc(l.id) + '"' + (String(S.lesson) === String(l.id) ? ' selected' : '') + '>' + esc(l.id + (l.title ? ' • ' + l.title : '')) + '</option>';
    }).join('');
  }
  function cardHtml() {
    return '<h3 class="text-lg font-extrabold text-slate-900 dark:text-white">🧾 ورقة طالب بإجاباته ودرجته</h3>' +
      '<div class="text-xs font-bold text-slate-600 dark:text-slate-300 leading-relaxed">اختار الطالب ونطاق الورقة — وتطلعلك ورقة Word أو PDF فيها إجاباته والإجابات الصحيحة ودرجاته (للاجتماع مع ولي الأمر أو للمراجعة).</div>' +
      '<div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">' +
      '<label class="text-xs font-extrabold text-slate-700 dark:text-slate-200">الطالب' +
      '<select id="sp-student" class="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm font-bold">' + studentOptions() + '</select></label>' +
      '<label class="text-xs font-extrabold text-slate-700 dark:text-slate-200">النطاق' +
      '<select id="sp-scope" class="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm font-bold">' +
      '<option value="summary">ملخص الدرجات</option><option value="lesson">درس معيّن</option><option value="all">كل الدروس اللي جاوب فيها</option></select></label>' +
      '<label class="text-xs font-extrabold text-slate-700 dark:text-slate-200">الدرس' +
      '<select id="sp-lesson" class="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm font-bold" disabled>' + lessonOptions() + '</select></label>' +
      '</div>' +
      '<div class="flex flex-wrap gap-2">' +
      '<button type="button" id="sp-word" class="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-extrabold transition">⬇️ تحميل Word</button>' +
      '<button type="button" id="sp-print" class="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-extrabold transition">🖨️ طباعة / PDF</button>' +
      '</div>' +
      '<div id="sp-status" class="rounded-xl border px-3 py-2 text-xs font-extrabold" style="display:none"></div>';
  }
  function wire() {
    var st = document.getElementById('sp-student');
    if (st) st.addEventListener('change', function () { S.uid = this.value; });
    var sc = document.getElementById('sp-scope');
    if (sc) sc.addEventListener('change', function () {
      S.scope = this.value;
      var ls = document.getElementById('sp-lesson');
      if (ls) ls.disabled = (S.scope !== 'lesson');
    });
    var ls = document.getElementById('sp-lesson');
    if (ls) ls.addEventListener('change', function () { S.lesson = this.value; });
    var w = document.getElementById('sp-word');
    if (w) w.addEventListener('click', function () { run('word'); });
    var p = document.getElementById('sp-print');
    if (p) p.addEventListener('click', function () { run('print'); });
  }
  function mount() {
    if (!isTeacher() || !X()) { var old = document.getElementById('sp-card'); if (old) old.remove(); return; }
    if (document.getElementById('sp-card')) return;
    var anchor = document.getElementById('qr-card') || document.getElementById('cxm-card') || document.getElementById('expx-card') || document.getElementById('td-cloud-status-banner');
    if (!anchor) {
      var dash = document.getElementById('section-teacher-dashboard');
      if (dash) anchor = dash.querySelector(':scope > div');
    }
    if (!anchor || !anchor.parentElement) return;
    var host = document.createElement('div');
    host.id = 'sp-card';
    host.className = CARD;
    host.innerHTML = cardHtml();
    anchor.insertAdjacentElement('afterend', host);
    wire();
  }
  setInterval(function () {
    if (document.hidden) return;
    mount();
  }, 1500);
})();
