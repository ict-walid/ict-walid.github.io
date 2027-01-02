/* تالتة إعدادي على صفحة المعلم #teacher: صف فتح/غلق تحت صف الترم التاني، وبلوك الأكواد تحتيه،
   وبيانات المسجلين من صفحة prep3 القديمة في آخر الصفحة.
   بلوك الأكواد نسخة طبق الأصل من بلوك أكواد تانية: اسم لكل كود في صفّه، والاستخدام وجانبه الإيميل،
   وحالة الكود، وأزرار نسخ/تعطيل/حذف، وفوقهم عدّاد الأكواد وأزرار الإنشاء والنسخ الكامل وCSV. */
(function () {
  /*
     مسارات البيانات القديمة لأكواد تالتة إعدادي وبيانات المسجلين.
     ملحوظة: الأكواد نفسها بقت على السيرفر (Apps Script) — المسارات دي للقراءة القديمة بس.
   */
  var P = 'artifacts/ict-mr-walid-app/public/data/p3keys';
  var LEADS = 'artifacts/ict-mr-walid-app/public/data/leads9';
  var STUDENTS = 'artifacts/ict-mr-walid-app/public/data/students';
  var B = '../firebase/';
  var F = null, row = null, card = null, leadsCard = null, open = true;
  /* وضع السكربت: الأكواد وحالة الفتح بقت في السكربت، مش في Firestore */
  var SCRIPT = (window.SERVER_URL || '').replace(/\/+$/, '');
  var lastRows = [], emailsByCode = {};
/* بيجيب توكن جلسة المعلم من Firebase — كل طلب للسيرفر لازم يتبعت معاه */
  function tk() {
    var cs = window.cloudStore, u = cs && cs.auth && cs.auth.currentUser;
    return u ? u.getIdToken() : Promise.reject(new Error('nosess'));
  }
/* بيكلّم سكربت التصحيح (Apps Script): بيبعت اسم العملية وبياناتها وتوكن المعلم، وبيرجّع رد السيرفر */
  function srvq(action, payload) {
    var body = { action: action };
    if (payload) { for (var k in payload) { if (Object.prototype.hasOwnProperty.call(payload, k)) body[k] = payload[k]; } }
    return tk().then(function (t) {
      body.token = t;
      return fetch(SCRIPT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(body), redirect: 'follow' });
    }).then(function (r) { return r.json(); });
  }

/* تأمين النصوص اللي بتتحط في HTML عشان أي اسم فيه رموز ما يكسرش الصفحة */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

/* بيستنى عنصر معيّن يظهر في الصفحة (كل نص ثانية، لحد دقيقتين) وبعدين ينفّذ اللي بعده */
  function waitFor(el, cb) {
    var n = 0, t = setInterval(function () {
      var x = document.getElementById(el);
      if (x) { clearInterval(t); cb(x); } else if (++n > 240) clearInterval(t);
    }, 500);
  }

/* بيعمل كارت فاضي بشكله الموحّد (نفس شكل كروت لوحة المعلم) ويرجّعه */
  function cardShell(id, title, inner) {
    var el = document.createElement('div');
    el.id = id;
    el.className = 'bg-white dark:bg-slate-800 rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4';
    el.innerHTML = '<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">' +
      '<h3 class="text-lg font-extrabold text-slate-900 dark:text-white">' + title + '</h3>' +
      '<div id="' + id + '-state" class="text-xs font-extrabold text-slate-500"></div></div>' + inner;
    return el;
  }

/* صف «فتح/غلق قسم تالتة إعدادي» اللي بيتحط تحت صف الترم التاني في لوحة المعلم */
  function buildRow(anchor) {
    if (row) return;
    row = document.createElement('div');
    row.id = 'td-p3-gate-row';
    row.className = 'rounded-2xl p-4 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3';
    row.innerHTML =
      '<div class="text-xs sm:text-sm text-slate-700 dark:text-slate-200">' +
        '<strong>تالتة إعدادي:</strong> <span id="td-p3-row-status">...</span>' +
        '<div class="text-[11px] text-slate-500 dark:text-slate-400 mt-1">لما تقفله القسم بيفضل ظاهر لكل الطلاب، لكن فتح أي درس بيطلب كود.</div>' +
      '</div>' +
      '<button type="button" id="td-p3-row-btn" class="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-xs sm:text-sm transition">فتح تالتة إعدادي</button>';
    anchor.parentNode.insertBefore(row, anchor.nextSibling);
    row.querySelector('#td-p3-row-btn').onclick = function () {
/* رسالة الفشل الموحّدة لو تغيير الحالة مرحش للسيرفر */
      var fail = function () { var s = document.getElementById('td-p3-row-status'); if (s) s.textContent = 'تعذر التغيير، تأكد إنك داخل بحساب المعلم.'; };
      if (SCRIPT) { srvq('teacher.gate', { open: !open }).then(function (d) { if (d && d.ok) refresh(); else fail(); }, fail); return; }
      F.setDoc(F.doc(window.cloudStore.db, P, 'gate'), { open: !open }, { merge: true })
        .then(refresh)
        .catch(fail);
    };
  }

  var t2row = null, t2open = false;
/* بيحدّث شكل صف الترم التاني (كلمة مفتوح/مقفول ونص الزرار) على حسب الحالة */
  function t2refresh() {
    var s = document.getElementById('td-p3-term2-status'), b = document.getElementById('td-p3-term2-btn');
    if (s) s.innerHTML = t2open ? '<span class="text-emerald-600 dark:text-emerald-400">مفتوح</span>' : '<span class="text-rose-600 dark:text-rose-400">مقفول</span>';
    if (b) {
      b.textContent = t2open ? 'قفل الترم التاني' : 'فتح الترم التاني';
      b.className = 'px-4 py-2.5 rounded-xl text-white font-extrabold text-xs sm:text-sm transition ' + (t2open ? 'bg-rose-600 hover:bg-rose-700' : 'bg-teal-600 hover:bg-teal-700');
    }
  }
  /*
     صف «فتح/غلق تالتة إعدادي» في لوحة المعلم، تحت صف الترم التاني مباشرة.
   */
  function buildTerm2Row() {
    if (t2row || !row) return;
    t2row = document.createElement('div');
    t2row.id = 'td-p3-term2-row';
    t2row.className = 'rounded-2xl p-4 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3';
    t2row.innerHTML = '<div class="text-xs sm:text-sm text-slate-700 dark:text-slate-200">' +
      '<strong>الترم التاني لتالتة إعدادي:</strong> <span id="td-p3-term2-status">...</span>' +
      '<div class="text-[11px] text-slate-500 dark:text-slate-400 mt-1">لما تفتحه بيظهر للطلاب، ولما تقفله يرجع مقفول. المحتوى بيتضاف أول ما المذكرة تيجي.</div></div>' +
      '<button type="button" id="td-p3-term2-btn" class="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-xs sm:text-sm transition">فتح الترم التاني</button>';
    row.parentNode.insertBefore(t2row, row.nextSibling);
/* مكان حالة الترم في قاعدة البيانات (Firestore) — للقراءة اللحظية بس، والتغيير بيتم من السيرفر */
    var ref = function () { return F.doc(window.cloudStore.db, 'artifacts', window.cloudStore.appId, 'public', 'data', 'settings', 'p3terms'); };
/* رسالة الفشل لو تغيير حالة الترم التاني مرحش */
    var t2fail = function () {
      var s = document.getElementById('td-p3-term2-status'); if (s) s.textContent = 'تعذر التغيير، تأكد إنك داخل بحساب المعلم.';
    };
    t2row.querySelector('#td-p3-term2-btn').onclick = function () {
      var b = this, next = !t2open;
      b.disabled = true;
      /* في وضع السكربت: الحالة بتتخزن في السكربت، ودي نفس الحالة اللي الطلاب بيقروا منها */
      if (SCRIPT) {
        srvq('teacher.term2', { open: next }).then(function (d) {
          if (d && d.ok) { t2open = d.term2Open === true; t2refresh(); } else { t2fail(); }
          b.disabled = false;
        }, function () { t2fail(); b.disabled = false; });
        return;
      }
      F.setDoc(ref(), { term2Open: next, updatedAt: Date.now() }).then(function () { t2open = next; t2refresh(); }, t2fail).then(function () { b.disabled = false; });
    };
    if (SCRIPT) {
      srvq('teacher.state').then(function (d) { if (d && d.ok) { t2open = d.term2Open === true; t2refresh(); } }, function () { });
      return;
    }
    F.onSnapshot(ref(), function (snap) {
      t2open = !!(snap && snap.exists && snap.exists() && snap.data() && snap.data().term2Open === true);
      t2refresh();
    }, function () { });
  }

  /* ---------- بلوك الأكواد: نسخة طبق الأصل من بلوك أكواد تانية ---------- */

  function say(t, bad) {
    var m = card && card.querySelector('#td-p3-gate-feedback');
    if (!m) return;
    m.className = (bad ? 'rounded-xl p-3 text-xs font-bold bg-rose-50 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300' : 'rounded-xl p-3 text-xs font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300');
    m.textContent = t;
    m.classList.remove('hidden');
  }

/* بينسخ نص للحافظة، ولو المتصفح رافض بيجرّب طريقة قديمة، وبيقول للمعلم نجح النسخ ولا لأ */
  function copyText(txt) {
/* نتيجة النسخ: رسالة نجاح أو فشل للمعلم */
    var done = function (ok) { say(ok ? 'تم النسخ.' : 'تعذر النسخ، انسخ يدويًا.', !ok); };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () { done(true); }, function () { done(false); });
        return;
      }
    } catch (e) { }
    try {
      var ta = document.createElement('textarea');
      ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      done(ok);
    } catch (e) { done(false); }
  }

/* الأكواد الشغالة بس (اللي مش معطّلة) */
  function activeRows() { return (lastRows || []).filter(function (x) { return !x.revoked; }); }

/* بينسخ كل الأكواد المتاحة في سطور: «اسم الطالب: الكود» — للمعلم عشان يوزّعهم */
  function copyAll() {
    var rows = activeRows().map(function (x) { return (x.name ? x.name + ': ' : '') + x.code; });
    if (!rows.length) return say('مفيش أكواد متاحة للنسخ.', true);
    copyText(rows.join('\n'));
  }

  /*
     تصدير الأكواد لملف CSV (بيفتح في Excel). الأكواد المستخدمة والملغية بتتصدّر كمان
     عشان المعلم يعرف مين استخدم إيه.
   */
  function exportCsv() {
    var rows = lastRows || [];
    if (!rows.length) return say('مفيش أكواد للتصدير.', true);
/* تغليف قيمة بعلامات تنصيص لملف CSV، وعلامة التنصيص اللي جوه النص بتتضاعف */
    var q = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
    var lines = [['الكود', 'اسم الطالب', 'الاستخدام', 'الحالة'].map(q).join(',')];
    rows.forEach(function (x) {
      var st = x.revoked ? 'معطّل' : (x.used ? 'مكتمل' : 'متاح');
      lines.push([x.code, x.name || '', (x.used ? 1 : 0) + ' من 1', st].map(q).join(','));
    });
    var csv = '\ufeff' + lines.join('\r\n');
    try {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      a.download = 'p3-codes.csv';
      document.body.appendChild(a); a.click(); a.remove();
      say('اتصدّر ملف الأكواد.');
    } catch (e) { copyText(lines.join('\n')); }
  }

/* رأس ورقة الطباعة: العنوان والتاريخ */
  function sheetHead(title) {
    var d = new Date();
    var date = d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear();
    return '<div style="font-family:system-ui,Arial,sans-serif;color:#0f172a"><div style="display:flex;justify-content:space-between;align-items:baseline;border-bottom:2px solid #0f172a;padding-bottom:6px;margin-bottom:10px"><div style="font-size:16px;font-weight:800">' + esc(title) + '</div><div style="font-size:11px;font-weight:700">' + date + '</div></div><div style="font-size:11px;font-weight:700;margin-bottom:8px">منصة م/وليد محمود — تالتة إعدادي</div>';
  }
/* جدول ورقة الطباعة: رؤوس الأعمدة وبعدين الصفوف */
  function sheetTable(head, bodyHtml) {
    var th = '';
    head.forEach(function (h) { th += '<th style="border:1px solid #94a3b8;padding:5px;background:#f1f5f9;font-weight:800">' + h + '</th>'; });
    return '<table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr>' + th + '</tr></thead><tbody>' + bodyHtml + '</tbody></table></div>';
  }
/* بيجهّز ورقة الأكواد للطباعة (الأكواد الشغالة بس) وبيفتح نافذة الطباعة */
  function printCodes() {
    if (!card) return;
    var sheet = card.querySelector('#td-p3-print-sheet');
    if (!sheet) return;
    var rows = (lastRows || []).filter(function (x) { return !x.revoked; });
    if (!rows.length) { say('مفيش أكواد متاحة للطباعة دلوقتي.', true); return; }
    var body = '';
    rows.forEach(function (x, i) {
      body += '<tr><td style="border:1px solid #94a3b8;padding:5px;text-align:center">' + (i + 1) + '</td>' +
        '<td style="border:1px solid #94a3b8;padding:5px">' + esc(x.name || '—') + '</td>' +
        '<td dir="ltr" style="border:1px solid #94a3b8;padding:5px;text-align:center;font-family:monospace">' + esc(x.code) + '</td>' +
        '<td style="border:1px solid #94a3b8;padding:5px;text-align:center">' + (x.used ? 'مستخدم' : 'متاح') + '</td></tr>';
    });
    sheet.innerHTML = sheetHead('أكواد تالتة إعدادي بالأسماء') + sheetTable(['م', 'الاسم', 'الكود', 'الحالة'], body);
    sheet.classList.remove('hidden');
    setTimeout(function () { try { window.print(); } catch (e) { } }, 150);
  }

/* صف كود واحد في جدول الكمبيوتر: الاسم والإيميل والحالة وأزرار النسخ والتعطيل والحذف */
  function rowHtml(x) {
    var st = x.revoked
      ? '<span class="text-rose-600 font-extrabold">معطّل</span>'
      : (x.used ? '<span class="text-amber-600 font-extrabold">مكتمل</span>' : '<span class="text-teal-600 font-extrabold">متاح</span>');
    var mail = emailsByCode[x.code] || '';
    var btn = 'px-2.5 py-1 rounded-lg text-[11px] font-extrabold border ';
    return '<tr class="border-b border-slate-100 dark:border-slate-700/60">' +
      '<td class="py-2 px-2 font-mono font-extrabold tracking-widest" dir="ltr">' + esc(x.code) + '</td>' +
      '<td class="py-2 px-2"><input type="text" data-name="' + esc(x.code) + '" value="' + esc(x.name || '') + '" maxlength="80" placeholder="اسم الطالب" class="w-full min-w-[8rem] px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-xs font-bold"></td>' +
      '<td class="py-2 px-2 font-bold whitespace-nowrap">' + (x.used ? 1 : 0) + ' من 1' + (mail ? '<div class="text-[10px] text-slate-500 font-normal" dir="ltr">' + esc(mail) + '</div>' : '') + '</td>' +
      '<td class="py-2 px-2">' + st + '</td>' +
      '<td class="py-2 px-2 whitespace-nowrap space-x-1 space-x-reverse">' +
        '<button type="button" data-copy="' + esc(x.code) + '" class="' + btn + 'border-blue-300 text-blue-700">نسخ</button> ' +
        (x.revoked ? '' : '<button type="button" data-rev="' + esc(x.code) + '" class="' + btn + 'border-amber-300 text-amber-700">تعطيل</button> ') +
        '<button type="button" data-del="' + esc(x.code) + '" class="' + btn + 'border-rose-300 text-rose-700">حذف</button>' +
      '</td></tr>';
  }

/* نفس صف الكود بس بشكل الموبايل (كارت مضغوط) */
  function mobileHtml(x) {
    var st = x.revoked
      ? '<span class="text-rose-600 font-extrabold text-xs">معطّل</span>'
      : (x.used ? '<span class="text-amber-600 font-extrabold text-xs">مكتمل</span>' : '<span class="text-teal-600 font-extrabold text-xs">متاح</span>');
    var mail = emailsByCode[x.code] || '';
    var btn = 'flex-1 px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold border bg-white dark:bg-slate-800 ';
    return '<div class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 p-3 space-y-2.5">' +
      '<div class="flex items-center justify-between gap-2">' +
        '<span class="font-mono font-extrabold tracking-widest text-sm text-slate-900 dark:text-white" dir="ltr">' + esc(x.code) + '</span>' + st +
      '</div>' +
      '<input type="text" data-name="' + esc(x.code) + '" value="' + esc(x.name || '') + '" maxlength="80" placeholder="اسم الطالب" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs font-bold">' +
      '<div class="text-[11px] font-bold text-slate-600 dark:text-slate-300">الاستخدام: ' + (x.used ? 1 : 0) + ' من 1' + (mail ? ' <span class="text-slate-400 font-normal" dir="ltr">' + esc(mail) + '</span>' : '') + '</div>' +
      '<div class="flex gap-1.5">' +
        '<button type="button" data-copy="' + esc(x.code) + '" class="' + btn + 'border-blue-300 text-blue-700">نسخ</button>' +
        (x.revoked ? '' : '<button type="button" data-rev="' + esc(x.code) + '" class="' + btn + 'border-amber-300 text-amber-700">تعطيل</button>') +
        '<button type="button" data-del="' + esc(x.code) + '" class="' + btn + 'border-rose-300 text-rose-700">حذف</button>' +
      '</div></div>';
  }

/* بيربط أزرار الصفوف: تعديل اسم الطالب، تعطيل/تفعيل الكود، وحذف الكود */
  function wire(listEl) {
    listEl.querySelectorAll('input[data-name]').forEach(function (inp) {
      inp.onchange = function () {
        var c = inp.getAttribute('data-name'), v = String(inp.value || '').trim().slice(0, 80);
        for (var i = 0; i < lastRows.length; i++) { if (lastRows[i].code === c) lastRows[i].name = v; }
        srvq('teacher.t2codes.rename', { code: c, name: v }).then(function (d) {
          if (d && d.ok) say('اتحفظ اسم الكود ' + c + (v ? ': ' + v : ' (فاضي)'));
          else say('تعذر حفظ اسم الطالب.', true);
        }, function () { say('تعذر حفظ اسم الطالب.', true); });
      };
    });
    listEl.querySelectorAll('[data-copy]').forEach(function (b) {
      b.onclick = function () { copyText(b.getAttribute('data-copy') || ''); };
    });
    listEl.querySelectorAll('[data-rev]').forEach(function (b) {
      b.onclick = function () {
        var c = b.getAttribute('data-rev');
        b.disabled = true;
        srvq('teacher.t2codes.revoke', { code: c }).then(function (d) {
          if (d && d.ok) { say('اتعطّل الكود ' + c); refresh(); } else { say('تعذر تعطيل الكود.', true); b.disabled = false; }
        }, function () { say('تعذر تعطيل الكود.', true); b.disabled = false; });
      };
    });
    listEl.querySelectorAll('[data-del]').forEach(function (b) {
      b.onclick = function () {
        var c = b.getAttribute('data-del');
        if (!confirm('تحذف الكود ' + c + ' ؟')) return;
        b.disabled = true;
        srvq('teacher.t2codes.delete', { code: c }).then(function (d) {
          if (d && d.ok) { say('اتحذف الكود ' + c); refresh(); } else { say('تعذر حذف الكود.', true); b.disabled = false; }
        }, function () { say('تعذر حذف الكود.', true); b.disabled = false; });
      };
    });
  }

  /*
     بيرسم جدول الأكواد: اسم لكل كود، حالته (متاح/مستخدم/ملغي)، وأزرار نسخ وتعطيل وحذف،
     وفوقهم العدّاد وأزرار الإنشاء والنسخ الكامل والتصدير والطباعة.
   */
  function paintCodes(rows) {
    if (!card) return;
    var listEl = card.querySelector('#td-p3-gate-list');
    if (!listEl) return;
    lastRows = rows || [];
    var total = lastRows.length;
    var avail = lastRows.filter(function (x) { return !x.revoked && !x.used; }).length;
    var sum = card.querySelector('#td-p3-codes-summary');
    if (sum) sum.textContent = total + ' كود: متاح ' + avail;
    if (!total) {
      listEl.innerHTML = '<div class="text-xs text-slate-500 font-bold p-3">لا توجد أكواد بعد. اكتب العدد واضغط «إنشاء أكواد جديدة».</div>';
      return;
    }
    listEl.innerHTML = '<div class="hidden sm:block overflow-x-auto"><table class="w-full text-xs sm:text-sm text-right"><thead><tr class="text-slate-500 border-b border-slate-200 dark:border-slate-700">' +
      '<th class="py-2 px-2">الكود</th><th class="py-2 px-2">اسم الطالب</th><th class="py-2 px-2">الاستخدام</th><th class="py-2 px-2">الحالة</th><th class="py-2 px-2">إجراءات</th></tr></thead><tbody>' +
      lastRows.map(rowHtml).join('') + '</tbody></table></div>' +
      '<div class="sm:hidden space-y-3">' + lastRows.map(mobileHtml).join('') + '</div>';
    wire(listEl);
  }

/* بيجيب إيميلات الطلاب المسجلين عشان يبان إيميل اللي استخدم الكود */
  function loadEmails() {
    if (!F) return Promise.resolve({});
    return F.getDocs(F.collection(window.cloudStore.db, STUDENTS)).then(function (snap) {
      var map = {};
      snap.forEach(function (d) {
        var v = d.data() || {};
        if (v.regCode && v.email) map[v.regCode] = v.email;
      });
      emailsByCode = map;
      return map;
    }, function () { return emailsByCode; });
  }

/* كارت «أكواد تالتة إعدادي» كامل: العدّاد، أزرار الإنشاء والنسخ، والجدول */
  function buildCard() {
    if (card) return;
    card = cardShell('td-p3-gate-card', '🔐 أكواد تالتة إعدادي (كل كود يسمح بتسجيل واحد)',
      '<div class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">كل كود لطالب واحد وبيتستخدم مرة واحدة، وكود تالتة إعدادي مش بيفتح تانية بكالوريا. لو القسم مقفول، فتح أي درس في تالتة إعدادي بيطلب كود.</div>' +
      '<div id="td-p3-codes-summary" class="text-xs font-extrabold text-slate-500"></div>' +
      '<div id="td-p3-gate-feedback" class="hidden rounded-xl p-3 text-xs font-bold"></div>' +
      '<form id="td-p3-gate-form" class="flex flex-wrap items-center gap-2">' +
        '<input type="number" id="td-p3-gate-count" min="1" max="50" value="5" class="w-24 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-sm font-bold">' +
        '<button type="submit" class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-sm transition">إنشاء أكواد جديدة</button>' +
        '<button type="button" id="td-p3-gate-copyall" class="px-4 py-2 rounded-xl border border-blue-300 text-blue-700 font-extrabold text-sm">نسخ كل الأكواد</button>' +
        '<button type="button" id="td-p3-gate-csv" class="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 dark:text-slate-200 font-extrabold text-sm">تصدير ملف CSV</button>' +
        '<button type="button" id="td-p3-gate-print" class="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 dark:text-slate-200 font-extrabold text-sm">🖨 طباعة الأكواد بالأسماء</button>' +
      '</form>' +
      '<div id="td-p3-gate-list"></div>' +
      '<div class="space-y-2"><div class="text-xs font-extrabold text-slate-500">معاينة الطباعة</div><div id="td-p3-print-sheet" class="hidden bg-white p-4 rounded-xl border border-slate-300"></div></div>');
    row.parentNode.insertBefore(card, row.nextSibling);

    var st = document.createElement('style');
    st.id = 'td-p3-print-style';
    st.textContent = '@media print{body *{visibility:hidden !important}#td-p3-print-sheet,#td-p3-print-sheet *{visibility:visible !important}#td-p3-print-sheet{position:absolute !important;left:0;top:0;width:100%;background:#fff}}';
    if (!document.getElementById('td-p3-print-style')) document.head.appendChild(st);

    card.querySelector('#td-p3-gate-form').onsubmit = function (ev) {
      ev.preventDefault();
      var countIn = card.querySelector('#td-p3-gate-count');
      var n = parseInt(countIn && countIn.value, 10);
      if (!n || n < 1 || n > 50) return say('اكتب عدد أكواد من 1 لـ 50.', true);
      var btn = card.querySelector('#td-p3-gate-form button[type="submit"]');
      btn.disabled = true;
      srvq('teacher.t2codes.add', { count: n }).then(function (d) {
        btn.disabled = false;
        if (d && d.ok) { say('اتولدت: ' + (d.made || []).join(' · ')); refresh(); }
        else say('تعذر توليد الأكواد. تأكد إنك داخل بحساب المعلم.', true);
      }, function () { btn.disabled = false; say('تعذر توليد الأكواد. تأكد إنك داخل بحساب المعلم.', true); });
    };
    card.querySelector('#td-p3-gate-copyall').onclick = copyAll;
    card.querySelector('#td-p3-gate-csv').onclick = exportCsv;
    card.querySelector('#td-p3-gate-print').onclick = printCodes;
    refresh();
  }

/* كارت «المسجلين في تالتة إعدادي»: الاسم والموبايل والمحافظة لكل طالب سجّل بياناته */
  function buildLeads(anchor) {
    if (leadsCard) return;
    var host = anchor.closest('div.bg-white') || anchor.parentNode;
    leadsCard = cardShell('td-p3-leads-card', '📋 المسجلين في تالتة إعدادي',
      '<div class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">الأرقام دي جاية من تسجيل الطلاب في قسم تالتة إعدادي (الاسم والموبايل والمحافظة).</div>' +
      '<div id="td-p3-leads-stats" class="grid grid-cols-1 sm:grid-cols-3 gap-3"></div>' +
      '<div class="flex flex-wrap items-center gap-2"><button type="button" id="td-p3-leads-csv" class="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 dark:text-slate-200 font-extrabold text-sm">نسخ الأرقام CSV</button></div>' +
      '<div id="td-p3-leads-list" class="overflow-x-auto"></div>');
    host.parentNode.insertBefore(leadsCard, host.nextSibling);
    leadsCard.querySelector('#td-p3-leads-csv').onclick = function () {
      if (!leadsCard.__rows) return;
      var c = 'name,phone,gov,lesson\n' + leadsCard.__rows.map(function (x) { return [x.name, x.phone, x.gov, x.lesson].join(','); }).join('\n');
      try { navigator.clipboard.writeText(c); } catch (e) { }
    };
    loadLeads();
  }

/* بيقرا بيانات المسجلين من قاعدة البيانات ويعرضها، وبيعيد المحاولة لو الصفحة لسه بتحمّل */
  function loadLeads(tries) {
    tries = tries || 0;
    var cs = window.cloudStore;
/* مكان قائمة المسجلين في الصفحة */
    var listNow = function () { return document.getElementById('td-p3-leads-list'); };
    if (!F || !cs || !cs.db) {
      if (tries < 8) { setTimeout(function () { loadLeads(tries + 1); }, 500); return; }
      var l0 = listNow(); if (l0) l0.textContent = 'تعذر تحميل بيانات المسجلين.';
      return;
    }
    if (cs.auth && !cs.auth.currentUser && tries < 8) {
      setTimeout(function () { loadLeads(tries + 1); }, 500);
      return;
    }
    F.getDocs(F.collection(cs.db, LEADS)).then(function (snap) {
      var rows = [];
      snap.forEach(function (d) { rows.push(d.data() || {}); });
      rows.sort(function (a, b) { return ((b.ts && b.ts.seconds) || 0) - ((a.ts && a.ts.seconds) || 0); });
      leadsCard.__rows = rows;
      var today = new Date().toISOString().slice(0, 10), day = {}, gov = {};
      rows.forEach(function (x) {
        var d = x.ts && x.ts.seconds ? new Date(x.ts.seconds * 1000).toISOString().slice(0, 10) : '-';
        day[d] = (day[d] || 0) + 1;
        var g = x.gov || '-'; gov[g] = (gov[g] || 0) + 1;
      });
/* مربع إحصائية صغير (رقم + وصف) في كارت المسجلين */
      var stat = function (n, label) { return '<div class="rounded-xl border border-slate-200 dark:border-slate-700 p-3"><div class="text-2xl font-extrabold text-blue-700 dark:text-blue-400">' + n + '</div><div class="text-[11px] font-bold text-slate-500 dark:text-slate-400">' + label + '</div></div>'; };
      document.getElementById('td-p3-leads-stats').innerHTML =
        stat(rows.length, 'إجمالي المسجلين') + stat(day[today] || 0, 'النهاردة') + stat(Object.keys(gov).length, 'محافظة');
      var listEl = document.getElementById('td-p3-leads-list');
      if (!rows.length) { listEl.innerHTML = '<div class="text-xs font-extrabold text-slate-500 dark:text-slate-400">مفيش تسجيل لسه.</div>'; return; }
      listEl.innerHTML = '<table class="w-full text-xs sm:text-sm"><thead><tr class="text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">' +
        '<th class="text-right py-2 font-extrabold">الاسم</th><th class="text-right py-2 font-extrabold">الرقم</th><th class="text-right py-2 font-extrabold">المحافظة</th><th class="text-right py-2 font-extrabold">الدرس</th></tr></thead><tbody>' +
        rows.slice(0, 200).map(function (x) {
          return '<tr class="border-b border-slate-100 dark:border-slate-700"><td class="py-1.5">' + esc(x.name) + '</td><td class="py-1.5" dir="ltr">' + esc(x.phone) + '</td><td class="py-1.5">' + esc(x.gov || '-') + '</td><td class="py-1.5 text-slate-500">' + esc(x.lesson || '-') + '</td></tr>';
        }).join('') + '</tbody></table>' +
        (rows.length > 200 ? '<div class="text-[11px] font-bold text-slate-500 mt-2">معروض أول 200 من ' + rows.length + '. استخدم CSV للكل.</div>' : '');
    }).catch(function () {
      if (tries < 3) { setTimeout(function () { loadLeads(tries + 1); }, 1200 * (tries + 1)); return; }
      var l = listNow();
      if (l) l.textContent = 'تعذر تحميل بيانات المسجلين.';
    });
  }

/* بيرسم حالة فتح/غلق قسم تالتة إعدادي على الزرار والكلام اللي جنبه */
  function paintState(openFlag) {
    open = openFlag;
    var st = document.getElementById('td-p3-row-status');
    if (st) st.innerHTML = open ? '<span class="text-emerald-600 dark:text-emerald-400">مفتوح</span>' : '<span class="text-rose-600 dark:text-rose-400">مقفول</span>';
    var btn = document.getElementById('td-p3-row-btn');
    if (btn) btn.textContent = open ? 'قفل تالتة إعدادي' : 'فتح تالتة إعدادي';
    var cs = document.getElementById('td-p3-gate-card-state');
    if (cs) cs.innerHTML = open ? 'القسم: <span class="text-emerald-600 dark:text-emerald-400">مفتوح للكل</span>' : 'القسم: <span class="text-rose-600 dark:text-rose-400">مقفول — محتاج كود</span>';
  }

  /*
     بتقرا الأكواد وحالة البوابة من السيرفر وبتعيد الرسم. لو السيرفر رفض،
     بتظهر رسالة واضحة بدل جدول فاضي.
   */
  function refresh() {
    if (SCRIPT) {
      Promise.all([srvq('teacher.state'), srvq('teacher.t2codes.list')]).then(function (rr) {
        var d = (rr && rr[0]) || {}; var lr = (rr && rr[1]) || {};
        if (!d.ok && !lr.ok) return;
        var __m = {};
        (lr.rows || []).forEach(function (r) { __m[r.code] = { used: !!r.used, revoked: !!r.revoked, name: r.name || '' }; });
        d.codes = __m; d.ok = true;
        /* نسخة من الأكواد الحالية على السيرفر: قفل محاولات التسجيل بيعتمد عليها */
        try {
          var liveCodes = Object.keys(d.codes || {}).filter(function (k) { return !(d.codes[k] || {}).revoked; });
          void 0;
        } catch (e) { }
        paintState(d.gateOpen !== false);
        var codes = d.codes || {}, rows = [];
        Object.keys(codes).forEach(function (k) { var v = codes[k] || {}; rows.push({ code: k, name: v.name || '', used: !!v.used, revoked: !!v.revoked }); });
        rows.sort(function (a, b) { return a.code < b.code ? -1 : 1; });
        loadEmails().then(function () { paintCodes(rows); }, function () { paintCodes(rows); });
      }, function () {
        var st = document.getElementById('td-p3-row-status');
        if (st) st.textContent = 'تعذر قراءة الحالة.';
      });
      return;
    }
    if (!F) return;
    F.getDoc(F.doc(window.cloudStore.db, P, 'gate')).then(function (d) {
      open = true;
      if (d.exists() && d.data() && d.data().open !== undefined) open = !!d.data().open;
      paintState(open);
    }).catch(function () { });

    if (!card) return;
    var listEl = card.querySelector('#td-p3-gate-list');
    F.getDocs(F.collection(window.cloudStore.db, P)).then(function (snap) {
      var rows = [];
      snap.forEach(function (d) {
        var v = d.data() || {};
        if (d.id.indexOf('c_') === 0) rows.push({ code: d.id.slice(2), name: v.name || '', used: !!v.used, revoked: !!v.revoked });
      });
      rows.sort(function (a, b) { return a.code < b.code ? -1 : 1; });
      loadEmails().then(function () { paintCodes(rows); }, function () { paintCodes(rows); });
    }).catch(function () { if (listEl) listEl.textContent = 'تعذر تحميل الأكواد.'; });
  }

  /* الترتيب: صف الترم التاني، صف تالتة إعدادي، أكواد تالتة إعدادي، أكواد تانية بكالوريا، وبعدها باقي الأقسام */
  function reorder() {
    var rc = document.getElementById('rc-list');
    if (rc && card) {
      var b2 = rc.closest('div.bg-white') || rc.parentNode;
      if (b2 && b2.parentNode === card.parentNode && card.nextSibling !== b2) card.parentNode.insertBefore(b2, card.nextSibling);
    }
  }

  /* ---------- تبويبات الأكواد: تالتة إعدادي / تانية بكالوريا ---------- */
  var rcTab = 'p3', rcTabs = null, rcBox = null;
  /*
     بلوك الأكواد بيبقى جوه صندوق واحد: شريط التبويبين وتحته كارتين — كارت تالتة إعدادي
     وكارت تانية بكالوريا — واحد بس ظاهر. قبل كده كان كل كارت بيتحط في مكانه لوحده،
     ولو اللوحة اتعملت من جديد (زي الموبايل) كانوا بيبعدوا عن بعض أو يظهروا مع بعض.
   */
  function ensureTabs() {
    var t2c = document.getElementById('rc-card');
    var p3c = (card && document.body.contains(card)) ? card : null;
    if (!t2c && !p3c) return;
    if (!rcTabs || !document.body.contains(rcTabs)) {
      rcTabs = document.createElement('div');
      rcTabs.id = 'rc-tabs';
      rcTabs.className = 'bg-white dark:bg-slate-800 rounded-2xl p-2 border border-slate-200 dark:border-slate-700 shadow-sm flex flex-wrap gap-2';
      rcTabs.innerHTML =
        '<button type="button" id="rc-tab-p3" data-rc-tab="p3">🔐 أكواد تالتة إعدادي</button>' +
        '<button type="button" id="rc-tab-t2" data-rc-tab="t2">🔑 أكواد تانية بكالوريا</button>';
      Array.prototype.forEach.call(rcTabs.querySelectorAll('[data-rc-tab]'), function (b) {
        b.onclick = function () { rcTab = b.getAttribute('data-rc-tab') || 't2'; applyTab(); };
      });
    }
    if (!rcBox || !document.body.contains(rcBox)) {
      rcBox = document.createElement('div');
      rcBox.id = 'rc-box';
      rcBox.className = 'space-y-4';
      var host = t2c || p3c;
      if (host && host.parentNode) host.parentNode.insertBefore(rcBox, host);
      else return;
    }
    if (rcTabs.parentNode !== rcBox) rcBox.insertBefore(rcTabs, rcBox.firstChild);
    /* قسم «أصعب الأسئلة» متحوّط جوه كارت أكواد تانية في الصفحة، فكان بيختفي لما
       نبدّل لكارت تالتة إعدادي. بنطلعه بره الصندوق عشان يفضل ظاهر مع التبويبين. */
    try {
      var ansH = Array.prototype.filter.call(document.querySelectorAll('h3'), function (h) { return (h.textContent || '').indexOf('أصعب الأسئلة') >= 0; })[0];
      var ansCard = ansH ? ansH.closest('div.bg-white') : null;
      if (ansCard && t2c && t2c.contains(ansCard) && rcBox.parentNode) rcBox.parentNode.insertBefore(ansCard, rcBox.nextSibling);
    } catch (e) { }
    if (t2c && t2c.parentNode !== rcBox) rcBox.appendChild(t2c);
    if (p3c && p3c.parentNode !== rcBox) rcBox.insertBefore(p3c, t2c && t2c.parentNode === rcBox ? t2c : null);
  }
/* بتظهر تبويب وتخفي التاني، وبتلوّن الزرار الشغّال زي تبويبات «أصعب الأسئلة» */
  function applyTab() {
    var t2c = document.getElementById('rc-card');
    var hasP3 = !!card && document.body.contains(card);
    var tab = (rcTab === 'p3' && !hasP3) ? 't2' : rcTab;
    /* لو حصل أي تشابك في الترتيب: الكارتين ما يظهروش مع بعض أبدًا */
    if (hasP3 && t2c) { if (tab === 'p3') t2c.classList.add('hidden'); else card.classList.add('hidden'); }
    if (hasP3) card.classList.toggle('hidden', tab !== 'p3');
    if (t2c) t2c.classList.toggle('hidden', tab !== 't2');
    ['p3', 't2'].forEach(function (k) {
      var b = document.getElementById('rc-tab-' + k);
      if (!b) return;
      b.className = 'px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition ' +
        (tab === k ? 'bg-blue-700 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100');
    });
  }
/* بترتّب بلوك الأكواد كله: كارت تالتة إعدادي وتحته تانية، وفوقهم شريط التبويبين */
  function layout() {
    reorder();
    ensureTabs();
    applyTab();
  }

  /*
     أكواد تالتة إعدادي بتتقرا من السيرفر، والكارت بيتبني قبل ما المعلم يدخل بحسابه،
     فكانت القايمة بتفضل فاضية لحد ما الصفحة تتعمل لها تحديث. هنا بنعيد القراءة
     بعد أي رسم للوحة (يعني أول ما المعلم يدخل) — نفس طريقة كارت المحاولات.
   */
  var hookTries = 0;
  function hookDashboard() {
    if (typeof window.renderTeacherDashboard !== 'function' || window.renderTeacherDashboard.__p3codes) {
      if (hookTries++ < 40) setTimeout(hookDashboard, 250);
      return;
    }
    var f = window.renderTeacherDashboard;
    window.renderTeacherDashboard = function () {
      var r = f.apply(this, arguments);
      try { setTimeout(function () { if (card) refresh(); }, 80); } catch (e) { }
      return r;
    };
    window.renderTeacherDashboard.__p3codes = true;
    if (card) refresh();
  }

/* نقطة البداية: بتستنى لوحة المعلم تفتح، وبعدين بتركّب الكروت وتراقب الحالة */
  function start() {
    var cs = window.cloudStore;
    if (!cs || !cs.db) return;
/* بتحمّل مكتبة Firebase وبعدين بتبني الصفوف والكروت (مرة واحدة بس) */
    var go = function () {
      if (go.done) return;
      if (cs.auth && !cs.auth.currentUser) return;
      go.done = true;
      /* أول ما جلسة المعلم تبقى معروفة، نعيد قراءة الأكواد من السيرفر */
      try {
        if (cs.auth && cs.auth.onAuthStateChanged) {
          cs.auth.onAuthStateChanged(function (u) { if (u && card) refresh(); });
        }
      } catch (e) { }
      hookDashboard();
      import(B + 'firebase-firestore.js').then(function (m) {
        F = m;
        waitFor('td-term2-card', function (el) {
          buildRow(el);
          buildTerm2Row();
          buildCard();
          waitFor('rc-list', function () { layout(); });
          refresh();
        });
        waitFor('td-students-list', function (el) { buildLeads(el); });
        /* لو لوحة المتابعة اتعملت من جديد بعد الدخول، الأقسام بترجع تتبني */
        setInterval(function () {
          var t = document.getElementById('td-term2-card');
          if (t) {
            if (row && !document.body.contains(row)) row = null;
            if (card && !document.body.contains(card)) card = null;
            if (!row) buildRow(t);
            if (t2row && !document.body.contains(t2row)) { t2row = null; buildTerm2Row(); t2refresh(); }
            if (!t2row) buildTerm2Row();
            if (!card) { buildCard(); refresh(); }
            if (document.getElementById('rc-card')) layout();
          }
          var sl = document.getElementById('td-students-list');
          if (sl && leadsCard && !document.body.contains(leadsCard)) { leadsCard = null; buildLeads(sl); }
        }, 2500);
      }).catch(function () { });
    };
    if (cs.auth && !cs.auth.currentUser) {
      cs.auth.onAuthStateChanged(function (u) { if (u) go(); });
      setTimeout(go, 6000);
    } else go();
  }

  if (window.cloudStore && window.cloudStore.ready) start();
  else if (typeof window.onCloudReady === 'function') { var prev = window.onCloudReady; window.onCloudReady = function () { prev(); start(); }; }
  else setTimeout(start, 3000);
})();
