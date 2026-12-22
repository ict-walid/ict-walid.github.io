/* =====================================================================
   امتحان مخصص من المعلم — لوحة المعلم
   ---------------------------------------------------------------------
   المعلم بيختار: القسم (تانية بكالوريا / تالتة إعدادي)، الوحدة، الدروس،
   عدد الأسئلة، ونوع الأسئلة (كل الأنواع / موضوعي / مقالي)، ويحدد لو عايز
   مفتاح الإجابة معاه، وبعد كده:
     • «تحميل Word» بيطلّع ملف .docx قابل للتعديل بنفس شكل ورقة الامتحان
       (نفس اللوجو والعناوين اللي في كارت «تحميل الامتحان»).
     • «طباعة / PDF» بيفتح ورقة جاهزة للطباعة (A4) فيها زرار الطباعة.
   الأسئلة بتيجي من بنك الأسئلة الحقيقي (T1_QUESTIONS لتانية بكالوريا،
   و PREP3 لتالتة إعدادي) — يعني نفس أسئلة الدروس والامتحانات بالظبط.
   مفتاح الإجابة بييجي من السيرفر (teacher.answers / lesson) — مفيش أي
   إجابة مكتوبة في الملف ده.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__customExamLoaded) return;
  window.__customExamLoaded = true;

  var CARD = 'bg-white dark:bg-slate-800 rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4';
  /*
     حروف الاختيارات في ورقة الامتحان المطبوعة. لو زوّدت اختيارات لأكتر من 6،
     لازم تضيف حروف هنا.
   */
  var LETTERS = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];
  var T1_UNITS = { 1: 'الوحدة الأولى', 2: 'الوحدة الثانية', 3: 'الوحدة الثالثة', 4: 'الوحدة الرابعة' };
  var P3_UNITS = { 1: 'الوحدة الأولى', 2: 'الوحدة الثانية' };

  /*
     حالة الكارت: القسم المختار (t1 = تانية بكالوريا، p3 = تالتة إعدادي)، الوحدة،
     الدروس المختارة، وعدد الأسئلة من كل نوع (counts)، وهل مفتاح الإجابة مطلوب (key).
   */
  var S = { section: 't1', unit: '1', lessons: null, counts: { essay: 0, mcq: 0, tf: 0 }, key: true, busy: false };

  function X() { return window.ictExamExport || null; }
  /* الأرقام العربية (٠١٢…) بترجع NaN لو اتقرت بـ Number، وده كان بيخلي خانة
     العدد ترجع للقيمة الافتراضية ٢٠ مهما كتب المعلم. بنحوّلها لأرقام إنجليزية
     قبل أي حساب. */
  function num(v) {
    var s = String(v == null ? '' : v).replace(/[\u0660-\u0669]/g, function (d) { return String('\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'.indexOf(d)); });
    s = s.replace(/[^0-9]/g, '');
    var n = parseInt(s, 10);
    return isFinite(n) ? n : 0;
  }
  function readCountFromDom() {
    [['mcq', 'cxm-mcq'], ['tf', 'cxm-tf'], ['essay', 'cxm-essay']].forEach(function (pair) {
      var el = document.getElementById(pair[1]);
      if (!el) return;
      S.counts[pair[0]] = Math.max(0, Math.min(200, num(el.value)));
    });
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function isTeacher() {
    try { return !!(typeof appState !== 'undefined' && appState && appState.isTeacherMode); } catch (e) { return false; }
  }
  function status(msg, kind) {
    var el = document.getElementById('cxm-status');
    if (!el) return;
    var cls = kind === 'err' ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 border-rose-300'
      : kind === 'ok' ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 border-emerald-300'
        : 'bg-slate-50 dark:bg-slate-700/40 text-slate-700 dark:text-slate-200 border-slate-300';
    el.className = 'rounded-xl border px-3 py-2 text-xs font-extrabold ' + cls;
    el.textContent = msg;
    el.style.display = msg ? 'block' : 'none';
  }

  /* ---------- قائمة الدروس ---------- */
  function t1Lessons() {
    var out = [];
    try {
      var cur = (typeof window.ictCurriculum === 'function') ? window.ictCurriculum() : [];
      (cur || []).forEach(function (ch) {
        (ch.lessons || []).forEach(function (l) {
          var u = String(l.id || '').split('-')[0];
          out.push({ id: String(l.id), unit: Number(u), title: l.title || '', num: Number(String(l.id).split('-')[1]) || 0 });
        });
      });
    } catch (e) { }
    if (!out.length) {
      try {
        var U = (typeof T1_EXAM_UNITS !== 'undefined') ? T1_EXAM_UNITS : {};
        Object.keys(U).forEach(function (u) {
          U[u].forEach(function (id) { out.push({ id: id, unit: Number(u), title: '', num: Number(String(id).split('-')[1]) || 0 }); });
        });
      } catch (e2) { }
    }
    out.sort(function (a, b) { return a.unit - b.unit || a.num - b.num; });
    return out;
  }
  function p3Lessons() {
    var out = [];
    try {
      (window.PREP3 && window.PREP3.lessons || []).forEach(function (l) {
        out.push({ id: l.id, unit: Number(l.unit) || 1, title: l.title || '', num: Number(l.no) || 0 });
      });
    } catch (e) { }
    return out;
  }
  function allLessons() { return S.section === 'p3' ? p3Lessons() : t1Lessons(); }
  function unitList() {
    var ls = allLessons(), m = {};
    ls.forEach(function (l) { m[l.unit] = 1; });
    var keys = Object.keys(m).map(Number).sort();
    return keys.map(function (u) {
      return { id: String(u), label: (S.section === 'p3' ? P3_UNITS[u] : T1_UNITS[u]) || ('الوحدة ' + u) };
    });
  }
  function lessonsOfUnit(unit) {
    return allLessons().filter(function (l) { return S.unit === 'all' ? true : String(l.unit) === String(unit); });
  }
  function selectedIds() {
    if (!S.lessons) return lessonsOfUnit(S.unit).map(function (l) { return l.id; });
    return Object.keys(S.lessons).filter(function (k) { return S.lessons[k]; });
  }
  function resetLessons() {
    S.lessons = null;
  }

  /* ---------- تجميع الأسئلة ---------- */
  /* بنك الأسئلة معرّف بـ const في ملف البيانات، فمش على window —
     لازم نقراه بالاسم زي باقي الملفات */
  function t1Bank() { try { return (typeof T1_QUESTIONS !== 'undefined') ? T1_QUESTIONS : {}; } catch (e) { return {}; } }
  function t1Pool(ids) {
    var out = [];
    var Q = t1Bank();
    ids.forEach(function (lid) {
      (Q[lid] || []).forEach(function (q, i) {
        var isMcq = q && q.qtype === 'موضوعي' && q.mcq && q.mcq.opts && q.mcq.opts.length;
        out.push({
          kind: isMcq ? 'mcq' : 'essay', lid: lid, idx: i,
          text: isMcq ? String(q.mcq.stem || q.q || '') : String(q.q || ''),
          opts: isMcq ? q.mcq.opts.slice() : null
        });
      });
    });
    return out;
  }
  function p3Pool(ids) {
    var out = [], byId = {};
    (window.PREP3 && window.PREP3.lessons || []).forEach(function (l) { byId[l.id] = l; });
    ids.forEach(function (lid) {
      var l = byId[lid];
      if (!l) return;
      (l.mcq || []).forEach(function (q, i) {
        out.push({ kind: 'mcq', lid: lid, idx: i, text: String(q.q || ''), opts: (q.o || []).slice() });
      });
      (l.tf || []).forEach(function (q, i) {
        out.push({ kind: 'tf', lid: lid, idx: i, text: String(q.q || ''), opts: null });
      });
      /* المقالي: الأسئلة موجودة في بنك تالتة إعدادي من التقييمات الوزارية،
         والإجابة النموذجية بتيجي من السيرفر (أمر essay) وقت بناء المفتاح */
      (l.essay || []).forEach(function (q, i) {
        out.push({ kind: 'essay', lid: lid, idx: i, text: String(q.q || ''), opts: null });
      });
    });
    return out;
  }

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* ---------- مفاتيح الإجابة من السيرفر ---------- */
  function t1Keys() {
    return X().srv('teacher.answers', {}).then(function (j) {
      return (j && j.ok && j.keys) ? j.keys : null;
    }, function () { return null; });
  }
  function p3Keys(ids) {
    var byId = {};
    (window.PREP3 && window.PREP3.lessons || []).forEach(function (l) { byId[l.id] = l; });
    return Promise.all(ids.map(function (lid) {
      var l = byId[lid];
      if (!l) return Promise.resolve({ id: lid, k: { mcq: {}, tf: {} } });
      var tf = {}, mcq = {};
      (l.tf || []).forEach(function (q, i) { tf[i] = 0; });
      (l.mcq || []).forEach(function (q, i) { mcq[i] = 0; });
      return X().srv('lesson', { lesson: lid, tf: tf, mcq: mcq }).then(function (d) {
        var o = { mcq: {}, tf: {}, essay: {} };
        if (d && d.ok) {
          Object.keys(d.mcq || {}).forEach(function (k) { if (d.mcq[k] && d.mcq[k].correct !== undefined) o.mcq[k] = Number(d.mcq[k].correct); });
          Object.keys(d.tf || {}).forEach(function (k) { if (d.tf[k] && d.tf[k].correct !== undefined) o.tf[k] = Number(d.tf[k].correct); });
        }
        return { id: lid, k: o };
      }, function () { return { id: lid, k: { mcq: {}, tf: {}, essay: {} } }; });
    })).then(function (all) {
      var m = {};
      all.forEach(function (x) { m[x.id] = x.k; });
      return m;
    });
  }

  /* الإجابة النموذجية للمقالي (تالتة إعدادي): أمر essay بيرجّع model
     لما يبعتله نص إجابة — بنبعت نص قصير من عندنا عشان ناخد المفتاح بس */
  function p3EssayModel(lid, idx) {
    var dummy = 'اجابة تجريبية قصيرة لاستخراج الاجابة النموذجية من السيرفر للمراجعة فقط';
    return X().srv('essay', { lesson: lid, i: idx, text: dummy }).then(function (d) {
      return (d && d.ok && d.model) ? String(d.model) : '';
    }, function () { return ''; });
  }

  /* ---------- بناء الورقة ---------- */
  /* المعلم بيكتب عدد كل نوع بنفسه: اختيار من متعدد / صح وخطأ / مقالي.
     الخانة الفاضية = صفر، والأرقام العربية مقبولة (١٥ = 15). */
  function pools(ids) {
    var all = (S.section === 'p3') ? p3Pool(ids) : t1Pool(ids);
    var by = { mcq: [], tf: [], essay: [] };
    all.forEach(function (it) { if (by[it.kind]) by[it.kind].push(it); });
    return by;
  }
  function availText(av) {
    return 'المتاح في الدروس دي: ' + av.essay + ' مقالي، ' + av.mcq + ' اختياري، ' + av.tf + ' صح/خطأ.';
  }
  /*
     بتجمع الورقة: بتسحب الأسئلة من البنك الحقيقي حسب اختيار المعلم،
     وبتاخد مفاتيح الإجابة من السيرفر (مفيش إجابات مكتوبة في الملف).
   */
  function build() {
    readCountFromDom();
    var want = {
      mcq: Math.max(0, Math.min(200, num(S.counts.mcq))),
      tf: Math.max(0, Math.min(200, num(S.counts.tf))),
      essay: Math.max(0, Math.min(200, num(S.counts.essay)))
    };
    var withKey = !!S.key;
    /* تالتة إعدادي بياناتها بتتحمّل عند الحاجة، فبنحمّلها قبل ما نعرف الدروس */
    var prep = (S.section === 'p3')
      ? X().loadScriptOnce('data/prep3-data.js?v=22', 'PREP3').then(function (ok) {
        if (!ok || !window.PREP3) throw new Error('p3_data');
        return true;
      })
      : Promise.resolve(true);

    return prep.then(function () {
      var ids = selectedIds();
      if (!ids.length) throw new Error('no_lessons');
      var by = pools(ids);
      var av = { mcq: by.mcq.length, tf: by.tf.length, essay: by.essay.length };
      var total = want.mcq + want.tf + want.essay;
      if (!total) { var e0 = new Error('zero_total'); e0.avail = av; throw e0; }
      if (want.mcq > av.mcq || want.tf > av.tf || want.essay > av.essay) {
        var e1 = new Error('over_available'); e1.avail = av; e1.want = want; throw e1;
      }
      /* الترتيب: اختيار من متعدد ← صح وخطأ ← مقالي */
      var seq = shuffle(by.mcq.slice()).slice(0, want.mcq)
        .concat(shuffle(by.tf.slice()).slice(0, want.tf))
        .concat(shuffle(by.essay.slice()).slice(0, want.essay));
      seq.forEach(function (it, i) { it.n = i + 1; it.type = it.kind; });

      var keyP = withKey
        ? (S.section === 'p3' ? p3Keys(ids) : t1Keys())
        : Promise.resolve(null);

      return keyP.then(function (K) {
        var key = [];
        if (withKey) {
          if (!K) throw new Error('keys_failed');
          seq.forEach(function (it) {
            if (it.kind === 'mcq') {
              var c = (S.section === 'p3') ? ((K[it.lid] || {}).mcq || {})[it.idx] : (((K[it.lid] || {}).mcq) || [])[it.idx];
              key.push({ n: it.n, type: 'mcq', answer: (c === null || c === undefined || c === '') ? '' : ('(' + LETTERS[Number(c)] + ') ' + (it.opts[Number(c)] || '')) });
            } else if (it.kind === 'tf') {
              var t = ((K[it.lid] || {}).tf || {})[it.idx];
              key.push({ n: it.n, type: 'tf', answer: (t === undefined) ? '' : (Number(t) === 1 ? 'صح' : 'غلط') });
            } else {
              var e = (S.section === 'p3') ? '' : ((((K[it.lid] || {}).essay) || [])[it.idx] || '');
              key.push({ n: it.n, type: 'essay', answer: String(e || '') });
            }
          });
        }
        /* تالتة إعدادي: الإجابات النموذجية للمقالي بتيجي من السيرفر */
        var fillP = Promise.resolve();
        if (withKey && S.section === 'p3') {
          var essKey = key.filter(function (k) { return k.type === 'essay'; });
          fillP = Promise.all(essKey.map(function (k) {
            var it = seq.filter(function (x) { return x.n === k.n; })[0];
            if (!it) return Promise.resolve();
            return p3EssayModel(it.lid, it.idx).then(function (m) {
              k.answer = m || 'الإجابة النموذجية بتظهر للطالب بعد ما يكتب إجابته (السيرفر مش بيبعتها لورقة المعلم).';
            });
          }));
        }
        return fillP.then(function () {
        var label = (S.unit === 'all' ? 'كل الوحدات' : (unitList().filter(function (u) { return u.id === S.unit; })[0] || {}).label || '') +
          ' — ' + ids.length + ' دروس';
        return {
          name: 'امتحان مخصص (' + label + ')',
          grade: S.section === 'p3' ? 'تالتة إعدادي' : 'تانية بكالوريا',
          sections: [
            { title: 'أولًا: أسئلة الاختيار من متعدد (' + want.mcq + ')', items: seq.filter(function (x) { return x.kind === 'mcq'; }) },
            { title: 'ثانيًا: أسئلة صح وخطأ (' + want.tf + ')', items: seq.filter(function (x) { return x.kind === 'tf'; }) },
            { title: 'ثالثًا: أسئلة مقالية (' + want.essay + ')', items: seq.filter(function (x) { return x.kind === 'essay'; }) }
          ].filter(function (s) { return s.items.length; }),
          key: key
        };
        });
      });
    });
  }

  /* ---------- تنزيل / طباعة ---------- */
  function fileName(paper) { return ('امتحان مخصص ' + paper.grade).replace(/[\\/:*?"<>|]/g, '-') + '.docx'; }
  function download(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) { } }, 20000);
  }
  /*
     kind = 'docx' بينزّل ملف Word قابل للتعديل، وkind = 'print' بيفتح ورقة A4
     جاهزة للطباعة/PDF. الاتنين بنفس الشكل واللوجو.
   */
  function doExport(kind) {
    if (S.busy) return;
    var ids = selectedIds();
    if (!ids.length) { status('اختار درس واحد على الأقل الأول.', 'err'); return; }
    S.busy = true;
    status('⏳ بجهّز الورقة…', '');
    build().then(function (paper) {
      if (kind === 'print') {
        var w = window.open('', '_blank');
        if (!w) { status('المتصفح منع فتح صفحة الطباعة. اسمح بالنوافذ المنبثقة وجرب تاني.', 'err'); S.busy = false; return; }
        w.document.open(); w.document.write(X().printHtml(paper, paper.key && paper.key.length)); w.document.close();
        status('الورقة اتفتحت في تاب جديد — اضغط «اطبع أو احفظ PDF».', 'ok');
        S.busy = false;
        return;
      }
      X().loadLogo().then(function (logo) {
        var blob = X().buildBlob(paper, logo);
        download(blob, fileName(paper));
        var total = 0; paper.sections.forEach(function (s) { total += s.items.length; });
        status('تم تنزيل الملف: ' + total + ' سؤالًا' + (paper.key && paper.key.length ? ' + مفتاح الإجابة' : ' من غير مفتاح') + '. افتحه في Word وعدّل براحتك.', 'ok');
        S.busy = false;
      });
    }).catch(function (e) {
      var m = String(e && e.message || '');
      var av = (e && e.avail) ? availText(e.avail) : '';
      status(m === 'zero_total' ? 'اكتب عدد الأسئلة الأول (مقالي / اختياري / صح وخطأ) — كلهم صفر دلوقتي.'
        : m === 'over_available' ? ('الأعداد اللي طلبتها أكبر من المتاح. ' + av)
          : m === 'keys_failed' ? 'مقدرتش أجيب مفتاح الإجابة من السيرفر. جرّب من غير مفتاح، أو جرّب تاني بعد شوية.'
            : m === 'no_lessons' ? 'اختار درس واحد على الأقل.'
              : m === 'p3_data' ? 'بيانات تالتة إعدادي مش بتحمّل دلوقتي — اتأكد من النت وجرب تاني.'
                : 'مقدرتش أجهز الامتحان دلوقتي. اتأكد من النت وجرب تاني.', 'err');
      S.busy = false;
    });
  }

  /* ---------- واجهة الكارت ---------- */
  function unitOptions() {
    var u = unitList();
    return u.map(function (x) { return '<option value="' + x.id + '"' + (String(S.unit) === String(x.id) ? ' selected' : '') + '>' + esc(x.label) + '</option>'; }).join('') +
      '<option value="all"' + (S.unit === 'all' ? ' selected' : '') + '>كل الوحدات</option>';
  }
  function lessonChips() {
    var sel = selectedIds();
    var ls = lessonsOfUnit(S.unit);
    if (!ls.length) return '<div class="text-xs font-bold text-slate-500">مفيش دروس في القسم ده.</div>';
    return ls.map(function (l) {
      var on = sel.indexOf(l.id) >= 0;
      return '<button type="button" data-cxm-l="' + esc(l.id) + '" class="px-3 py-2 rounded-xl border text-[11px] font-extrabold transition ' +
        (on ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white dark:bg-slate-700 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200') + '">' +
        esc(l.id) + (l.title ? ' • ' + esc(l.title) : '') + '</button>';
    }).join('');
  }
  function paintLessons() {
    var box = document.getElementById('cxm-lessons');
    if (box) box.innerHTML = lessonChips();
    var hint = document.getElementById('cxm-avail');
    if (!hint) return;
    var ids = selectedIds();
    if (!ids.length) { hint.textContent = 'اختار درس واحد على الأقل.'; return; }
    if (S.section === 'p3' && !window.PREP3) { hint.textContent = 'بنجهّز بيانات تالتة إعدادي…'; return; }
    var by = pools(ids);
    hint.textContent = availText({ mcq: by.mcq.length, tf: by.tf.length, essay: by.essay.length });
  }
  function cardHtml() {
    return '<h3 class="text-lg font-extrabold text-slate-900 dark:text-white">🧩 امتحان مخصص</h3>' +
      '<div class="text-xs font-bold text-slate-600 dark:text-slate-300 leading-relaxed">اختار القسم والوحدة والدروس، واكتب عدد الأسئلة اللي عايزها من كل نوع (مقالي / اختيار من متعدد / صح وخطأ) — وتطلعلك ورقة جاهزة (Word قابل للتعديل أو طباعة/PDF) من بنك الأسئلة الحقيقي، مع اختيار مفتاح الإجابة.</div>' +
      '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">' +
      '<label class="text-xs font-extrabold text-slate-700 dark:text-slate-200">القسم' +
      '<select id="cxm-section" class="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm font-bold">' +
      '<option value="t1">تانية بكالوريا</option><option value="p3">تالتة إعدادي</option></select></label>' +
      '<label class="text-xs font-extrabold text-slate-700 dark:text-slate-200">الوحدة' +
      '<select id="cxm-unit" class="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm font-bold">' + unitOptions() + '</select></label>' +
      '</div>' +
      '<div class="space-y-1.5"><div class="text-xs font-extrabold text-slate-700 dark:text-slate-200">الدروس</div>' +
      '<div id="cxm-lessons" class="flex flex-wrap gap-2">' + lessonChips() + '</div></div>' +
      '<div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">' +
      '<label class="text-xs font-extrabold text-slate-700 dark:text-slate-200">عدد الأسئلة المقالية' +
      '<input id="cxm-essay" type="text" inputmode="numeric" pattern="[0-9\u0660-\u0669]*" autocomplete="off" placeholder="0" value="' + num(S.counts.essay) + '" class="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm font-bold"></label>' +
      '<label class="text-xs font-extrabold text-slate-700 dark:text-slate-200">عدد أسئلة الاختيار من متعدد' +
      '<input id="cxm-mcq" type="text" inputmode="numeric" pattern="[0-9\u0660-\u0669]*" autocomplete="off" placeholder="0" value="' + num(S.counts.mcq) + '" class="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm font-bold"></label>' +
      '<label id="cxm-tf-lab" class="text-xs font-extrabold text-slate-700 dark:text-slate-200"' + (S.section === 't1' ? ' style="display:none"' : '') + '>عدد أسئلة صح وخطأ' +
      '<input id="cxm-tf" type="text" inputmode="numeric" pattern="[0-9\u0660-\u0669]*" autocomplete="off" placeholder="0" value="' + num(S.counts.tf) + '" class="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm font-bold"></label>' +
      '</div>' +
      '<label class="flex items-center gap-2 text-xs font-extrabold text-slate-700 dark:text-slate-200"><input type="checkbox" id="cxm-key" class="w-4 h-4" checked> ضمّن مفتاح الإجابة</label>' +
      '<div id="cxm-avail" class="text-[11px] font-bold text-slate-500 dark:text-slate-400"></div>' +
      '<div class="flex flex-wrap gap-2">' +
      '<button type="button" id="cxm-word" class="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-extrabold transition">⬇️ تحميل Word</button>' +
      '<button type="button" id="cxm-print" class="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-extrabold transition">🖨️ طباعة / PDF</button>' +
      '</div>' +
      '<div id="cxm-status" class="rounded-xl border px-3 py-2 text-xs font-extrabold" style="display:none"></div>';
  }

  function wire() {
    var sec = document.getElementById('cxm-section');
    if (sec) sec.addEventListener('change', function () {
      S.section = this.value; S.unit = '1'; resetLessons();
      /* تانية بكالوريا مافيهاش أسئلة صح/غلط في بنكها — نخفي الخانة ونصفّرها */
      var tfL = document.getElementById('cxm-tf-lab'); if (tfL) tfL.style.display = (this.value === 't1') ? 'none' : '';
      if (this.value === 't1') { S.counts.tf = 0; var tfI = document.getElementById('cxm-tf'); if (tfI) tfI.value = '0'; }
      /* تالتة إعدادي: الافتراضي مواصفة الوزارة 10 مقالي + 10 اختياري (20 سؤال).
         لو المعلم كتب أرقام بنفسه بنسيبها زي ما هي. */
      if (this.value === 'p3' && !S.counts.essay && !S.counts.mcq) {
        S.counts.essay = 10; S.counts.mcq = 10;
        var eI = document.getElementById('cxm-essay'); if (eI) eI.value = num(S.counts.essay);
        var mI = document.getElementById('cxm-mcq'); if (mI) mI.value = num(S.counts.mcq);
      }
      var u = document.getElementById('cxm-unit'); if (u) u.innerHTML = unitOptions();
      paintLessons();
      if (S.section === 'p3' && X()) {
        X().loadScriptOnce('data/prep3-data.js?v=22', 'PREP3').then(function () {
          var u2 = document.getElementById('cxm-unit'); if (u2) u2.innerHTML = unitOptions();
          paintLessons();
        }, function () { });
      }
    });
    var un = document.getElementById('cxm-unit');
    if (un) un.addEventListener('change', function () { S.unit = this.value; resetLessons(); paintLessons(); });
    var ls = document.getElementById('cxm-lessons');
    if (ls) ls.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('[data-cxm-l]') : null;
      if (!b) return;
      var id = b.getAttribute('data-cxm-l');
      if (!S.lessons) { S.lessons = {}; lessonsOfUnit(S.unit).forEach(function (l) { S.lessons[l.id] = true; }); }
      S.lessons[id] = !S.lessons[id];
      paintLessons();
    });
    ['cxm-essay', 'cxm-mcq', 'cxm-tf'].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      var onC = function () { readCountFromDom(); };
      el.addEventListener('input', onC);
      el.addEventListener('change', onC);
    });
    var ky = document.getElementById('cxm-key');
    if (ky) ky.addEventListener('change', function () { S.key = !!this.checked; });
    var w = document.getElementById('cxm-word');
    if (w) w.addEventListener('click', function () { doExport('word'); });
    var p = document.getElementById('cxm-print');
    if (p) p.addEventListener('click', function () { doExport('print'); });
  }

  function mount() {
    if (!isTeacher() || !X()) { var old = document.getElementById('cxm-card'); if (old) old.remove(); return; }
    if (document.getElementById('cxm-card')) { return; }
    var anchor = document.getElementById('expx-card');
    if (!anchor) anchor = document.getElementById('td-cloud-status-banner');
    if (!anchor) {
      var dash = document.getElementById('section-teacher-dashboard');
      if (dash) anchor = dash.querySelector(':scope > div');
    }
    if (!anchor || !anchor.parentElement) return;
    var host = document.createElement('div');
    host.id = 'cxm-card';
    host.className = CARD;
    host.innerHTML = cardHtml();
    anchor.insertAdjacentElement('afterend', host);
    wire();
    paintLessons();
  }

  setInterval(function () {
    if (document.hidden) return;
    mount();
  }, 1500);

  /* للاختبار السريع من برّه (نفس المسار اللي الزرار بيستخدمه) */
  window.ictCustomExam = { build: build, pools: function () { return pools(selectedIds()); }, state: S };
})();
