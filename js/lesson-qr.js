/* =====================================================================
   QR لكل درس — لوحة المعلم
   ---------------------------------------------------------------------
   الكارت ده بيطلع كود QR لكل درس:
     • تانية بكالوريا: https://ict-walid.github.io/#t1/lessons/<رقم الدرس>
     • تالتة إعدادي:   https://ict-walid.github.io/#prep3/<رقم الدرس>
   الصور جاهزة في مجلد img/qr (اتولدت مرة واحدة واتأكدنا إنها بتتقرأ صح).
   المعلم يقدر:
     • يشوف الكود لكل درس في الوحدة اللي يختارها.
     • يطبع ورقة فيها كل دروس الوحدة (كود + اسم الدرس) ويقصّها أو يحطها
       على السبورة، والطالب يصوّرها بكاميرا الموبايل فيفتح الدرس على طول.
     • يحفظ صورة الكود لوحده.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__lessonQrLoaded) return;
  window.__lessonQrLoaded = true;

  var CARD = 'bg-white dark:bg-slate-800 rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4';
  /*
     أساس لينك الـ QR. متغيّرش الدومين — الأكواد المطبوعة عند الطلاب بتستخدمه.
   */
  var BASE = 'https://ict-walid.github.io/';
  var T1_UNITS = { 1: 'الوحدة الأولى', 2: 'الوحدة الثانية', 3: 'الوحدة الثالثة', 4: 'الوحدة الرابعة' };
  var P3_UNITS = { 1: 'الوحدة الأولى', 2: 'الوحدة الثانية' };
  var S = { section: 't1', unit: 'all' };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function isTeacher() {
    try { return !!(typeof appState !== 'undefined' && appState && appState.isTeacherMode); } catch (e) { return false; }
  }
  function t1Lessons() {
    var out = [];
    try {
      var cur = (typeof window.ictCurriculum === 'function') ? window.ictCurriculum() : [];
      (cur || []).forEach(function (ch) {
        (ch.lessons || []).forEach(function (l) {
          out.push({ id: String(l.id), unit: Number(String(l.id).split('-')[0]), num: Number(String(l.id).split('-')[1]) || 0, title: l.title || '', url: BASE + '#t1/lessons/' + l.id });
        });
      });
    } catch (e) { }
    if (!out.length) {
      ['1-1', '1-2', '1-3', '1-4', '2-1', '2-2', '2-3', '3-1', '3-2', '3-3', '4-1', '4-2', '4-3', '4-4'].forEach(function (id) {
        out.push({ id: id, unit: Number(id.split('-')[0]), num: Number(id.split('-')[1]), title: '', url: BASE + '#t1/lessons/' + id });
      });
    }
    out.sort(function (a, b) { return a.unit - b.unit || a.num - b.num; });
    return out;
  }
  function p3Lessons() {
    var out = [];
    try {
      (window.PREP3 && window.PREP3.lessons || []).forEach(function (l) {
        out.push({ id: l.id, unit: Number(l.unit) || 1, num: Number(l.no) || 0, title: l.title || '', url: BASE + '#prep3/' + l.id });
      });
    } catch (e) { }
    return out;
  }
  function allLessons() { return S.section === 'p3' ? p3Lessons() : t1Lessons(); }
  function shown() {
    return allLessons().filter(function (l) { return S.unit === 'all' ? true : String(l.unit) === String(S.unit); });
  }
  function units() {
    var m = {}, names = S.section === 'p3' ? P3_UNITS : T1_UNITS;
    allLessons().forEach(function (l) { m[l.unit] = names[l.unit] || ('الوحدة ' + l.unit); });
    return Object.keys(m).map(Number).sort().map(function (u) { return { id: String(u), label: m[u] }; });
  }
  function imgFor(l) { return '/img/qr/' + l.id + '.png'; }

  function gridHtml() {
    var ls = shown();
    if (!ls.length) return '<div class="text-xs font-bold text-slate-500 dark:text-slate-400">مفيش دروس في القسم ده.</div>';
    return ls.map(function (l) {
      return '<div class="rounded-2xl border border-slate-200 dark:border-slate-700 p-3 space-y-2 text-center bg-slate-50 dark:bg-slate-700/30">' +
        '<img src="' + imgFor(l) + '" alt="QR ' + esc(l.id) + '" loading="lazy" class="w-full max-w-[170px] mx-auto rounded-lg bg-white p-1">' +
        '<div class="text-[11px] font-extrabold text-slate-800 dark:text-slate-100 leading-relaxed">' + esc(l.id) + (l.title ? ' • ' + esc(l.title) : '') + '</div>' +
        '<a href="' + esc(l.url) + '" target="_blank" rel="noopener" class="block text-[10px] font-bold text-blue-700 dark:text-blue-300 break-all" dir="ltr">' + esc(l.url) + '</a>' +
        '<button type="button" data-qr-dl="' + esc(l.id) + '" class="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-600 text-[11px] font-extrabold text-slate-800 dark:text-slate-100">⬇️ حفظ الصورة</button>' +
        '</div>';
    }).join('');
  }
  function unitLabel() {
    if (S.unit === 'all') return S.section === 'p3' ? 'كل الدروس' : 'كل دروس الترم الأول';
    var u = units().filter(function (x) { return x.id === String(S.unit); })[0];
    return u ? u.label : '';
  }

  /* ورقة طباعة: ٢ كود في السطر، اسم الدرس فوق كل كود */
  /*
     بتطبع ورقة فيها كل أكواد الدروس (المعلم بيقصها ويوزّعها).
   */
  function printSheet() {
    var ls = shown();
    if (!ls.length) return;
    var title = 'QR دروس ' + (S.section === 'p3' ? 'تالتة إعدادي' : 'تانية بكالوريا') + ' — ' + unitLabel();
    var h = '<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>' + esc(title) + '</title>' +
      '<style>@page{size:A4;margin:12mm}body{font-family:"Cairo","Segoe UI",Arial,sans-serif;color:#0f172a;margin:0}' +
      'h1{font-size:17px;text-align:center;margin:0 0 4px}h2{font-size:12px;text-align:center;color:#475569;font-weight:700;margin:0 0 14px}' +
      '.grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}' +
      '.c{border:1px solid #cbd5e1;border-radius:10px;padding:10px;text-align:center;page-break-inside:avoid}' +
      '.c img{width:150px;height:150px;display:block;margin:0 auto 6px}' +
      '.t{font-size:12px;font-weight:800;line-height:1.6}.u{font-size:9px;color:#64748b;direction:ltr;word-break:break-all;margin-top:3px}' +
      '.no{text-align:center;margin-top:18px}button{padding:10px 22px;border-radius:10px;border:0;background:#1d4ed8;color:#fff;font-weight:800;font-size:14px;cursor:pointer}' +
      '@media print{.no{display:none}}</style></head><body>';
    h += '<h1>منصة مستر وليد محمود — كود QR لكل درس</h1>';
    h += '<h2>' + esc(title) + ' • صوّر الكود بكاميرا الموبايل وهيفتح الدرس على طول</h2>';
    h += '<div class="grid">' + ls.map(function (l) {
      return '<div class="c"><img src="' + imgFor(l) + '" alt=""><div class="t">' + esc(l.id) + (l.title ? ' — ' + esc(l.title) : '') + '</div><div class="u">' + esc(l.url) + '</div></div>';
    }).join('') + '</div>';
    h += '<div class="no"><button onclick="window.print()">🖨️ اطبع أو احفظ PDF</button></div></body></html>';
    var w = window.open('', '_blank');
    if (!w) { alert('المتصفح منع فتح صفحة الطباعة. اسمح بالنوافذ المنبثقة وجرب تاني.'); return; }
    w.document.open(); w.document.write(h); w.document.close();
  }

  function savePng(id) {
    fetch(imgFor({ id: id })).then(function (r) { return r.blob(); }).then(function (b) {
      var url = URL.createObjectURL(b);
      var a = document.createElement('a');
      a.href = url; a.download = 'QR ' + id + '.png';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) { } }, 15000);
    }).catch(function () { alert('مقدرتش أنزّل الصورة — اتأكد من النت وجرب تاني.'); });
  }

  function paint() {
    var g = document.getElementById('qr-grid');
    if (g) g.innerHTML = gridHtml();
    var u = document.getElementById('qr-unit');
    if (u) {
      u.innerHTML = units().map(function (x) {
        return '<option value="' + x.id + '"' + (String(S.unit) === String(x.id) ? ' selected' : '') + '>' + esc(x.label) + '</option>';
      }).join('') + '<option value="all"' + (S.unit === 'all' ? ' selected' : '') + '>كل الوحدات</option>';
    }
  }
  function cardHtml() {
    return '<h3 class="text-lg font-extrabold text-slate-900 dark:text-white">📱 QR لكل درس</h3>' +
      '<div class="text-xs font-bold text-slate-600 dark:text-slate-300 leading-relaxed">كود لكل درس، تطبعه وتحطه في ورقة أو على السبورة — الطالب يصوّره بكاميرا الموبايل فيفتح الدرس على طول.</div>' +
      '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">' +
      '<label class="text-xs font-extrabold text-slate-700 dark:text-slate-200">القسم' +
      '<select id="qr-section" class="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm font-bold">' +
      '<option value="t1">تانية بكالوريا</option><option value="p3">تالتة إعدادي</option></select></label>' +
      '<label class="text-xs font-extrabold text-slate-700 dark:text-slate-200">الوحدة' +
      '<select id="qr-unit" class="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm font-bold"></select></label>' +
      '</div>' +
      '<div class="flex flex-wrap gap-2">' +
      '<button type="button" id="qr-print" class="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-extrabold transition">🖨️ اطبع ورقة الدروس</button>' +
      '</div>' +
      '<div id="qr-grid" class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5"></div>';
  }
  function wire() {
    var sec = document.getElementById('qr-section');
    if (sec) sec.addEventListener('change', function () { S.section = this.value; S.unit = 'all'; paint(); });
    var un = document.getElementById('qr-unit');
    if (un) un.addEventListener('change', function () { S.unit = this.value; paint(); });
    var pr = document.getElementById('qr-print');
    if (pr) pr.addEventListener('click', printSheet);
    var g = document.getElementById('qr-grid');
    if (g) g.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('[data-qr-dl]') : null;
      if (b) savePng(b.getAttribute('data-qr-dl'));
    });
  }
  function mount() {
    if (!isTeacher()) { var old = document.getElementById('qr-card'); if (old) old.remove(); return; }
    if (document.getElementById('qr-card')) return;
    var anchor = document.getElementById('cxm-card') || document.getElementById('expx-card') || document.getElementById('td-cloud-status-banner');
    if (!anchor) {
      var dash = document.getElementById('section-teacher-dashboard');
      if (dash) anchor = dash.querySelector(':scope > div');
    }
    if (!anchor || !anchor.parentElement) return;
    var host = document.createElement('div');
    host.id = 'qr-card';
    host.className = CARD;
    host.innerHTML = cardHtml();
    anchor.insertAdjacentElement('afterend', host);
    wire();
    paint();
  }
  setInterval(function () {
    if (document.hidden) return;
    mount();
  }, 1500);
})();
