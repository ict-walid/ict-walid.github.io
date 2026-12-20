/* =====================================================================
   كارت «إعلانات ومواعيد» في الصفحة الرئيسية + تعديله من لوحة المعلم
   ---------------------------------------------------------------------
   • النص: بيتقري من مستند الإعدادات (settings/terms) في الحقل announce،
     وده نفس المستند اللي فيه حالة فتح الترم التاني — الطلاب بيقروا منه
     والمعلم بس اللي بيكتب فيه.
   • جدول المواعيد: مكتوب هنا بالظبط زي ما المعلم بعته (السناتر والمواعيد)،
     وبيتغيّر من الملف ده لو المواعيد اتغيّرت.
   • كارت المعلم: مربع نص + حفظ، وبيظهر في لوحة المعلم بس.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__annLoaded) return; window.__annLoaded = true;

  /* مواعيد السناتر — التعديل هنا */
  var CENTERS = [
    {
      name: 'سنتر 2A — ميت عزون',
      rows: [
        { grade: 'أولى ثانوي', day: 'الاثنين والخميس', time: '5:00 مساءً' },
        { grade: 'تانية بكالوريا', day: 'الاثنين', time: '4:00 مساءً' },
        { grade: '', day: 'الخميس', time: '3:00 مساءً' }
      ]
    },
    {
      name: 'سنتر طناح (بجوار جامع العراقي - عند مقلة الشرقاوي)',
      rows: [
        { grade: 'أولى ثانوي', day: 'الأحد والثلاثاء', time: '4:00 مساءً' },
        { grade: 'تانية بكالوريا', day: 'الأحد', time: '5:00 مساءً' },
        { grade: '', day: 'الثلاثاء', time: '3:00 مساءً' }
      ]
    },
    {
      name: 'تالتة إعدادي',
      rows: [
        { grade: 'تالتة إعدادي', day: 'الأحد', time: '11:00 صباحًا' },
        { grade: '', day: 'الأربعاء', time: '10:00 صباحًا' }
      ]
    },
    {
      name: 'أونلاين',
      rows: [
        { grade: 'تانية بكالوريا', day: 'الأحد والثلاثاء', time: '8:30 مساءً' }
      ]
    }
  ];

  var text = null, err = '', busy = false, edited = false;

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function cs() { var c = window.cloudStore; return (c && c.ready && c.db) ? c : null; }
  function isTeacher() {
    try {
      if (window.appState && appState.isTeacherMode) return true;
      var el = document.getElementById('td-students-list');
      if (el) { var r = el.getBoundingClientRect ? el.getBoundingClientRect() : null; if (!r || r.width > 0 || r.height > 0) return true; }
      if (document.getElementById('rc-list')) return true;
      return false;
    } catch (e) { return false; }
  }
  function docRef() { var c = cs(); return c.doc(c.db, 'artifacts', c.appId, 'public', 'data', 'settings', 'terms'); }

  function load(force) {
    var c = cs();
    if (!c) { setTimeout(function () { load(force); }, 1200); return; }
    if (text !== null && !force) { render(); return; }
    c.getDoc(docRef()).then(function (snap) {
      var d = (snap && snap.exists()) ? (snap.data() || {}) : {};
      text = typeof d.announce === 'string' ? d.announce : '';
      render();
    }).catch(function () { text = text || ''; render(); });
  }

  function css() {
    if (document.getElementById('ann-style')) return;
    var s = document.createElement('style'); s.id = 'ann-style';
    s.textContent = '.ann-schedule-card{background:#fff;border:1px solid #e2e8f0;border-radius:20px;padding:16px;box-shadow:0 1px 2px rgba(0,0,0,.04)}' +
      '.ann-schedule-card h3{margin:0 0 6px;font-size:17px;font-weight:800;color:#0f172a}' +
      '.ann-schedule-card .ann-txt{font-size:13.5px;font-weight:700;color:#1e293b;line-height:1.95;white-space:pre-wrap;background:#f0f9ff;border:1px solid #bae6fd;border-radius:12px;padding:10px 12px;margin-bottom:12px}' +
      '.ann-schedule-card .ann-c{border:1px solid #e2e8f0;border-radius:12px;padding:10px 12px;margin-bottom:8px}' +
      '.ann-schedule-card .ann-cn{font-size:13px;font-weight:800;color:#0f172a;margin-bottom:6px}' +
      '.ann-schedule-card table{width:100%;border-collapse:collapse;font-size:12.5px}' +
      '.ann-schedule-card td{padding:5px 6px;border-top:1px dashed #e2e8f0;font-weight:700;color:#334155;vertical-align:top}' +
      '.ann-schedule-card td.ann-g{white-space:nowrap;color:#0f766e;font-weight:800}' +
      '.ann-schedule-card td.ann-d{color:#0f172a}' +
      '.ann-schedule-card td.ann-t{white-space:nowrap;color:#b45309;font-weight:800;text-align:left}' +
      '#ann-edit textarea{width:100%;min-height:110px;font-family:inherit;font-size:13px;font-weight:700;padding:10px;border-radius:12px;border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;line-height:1.8}' +
      '#ann-edit .ann-b{display:flex;gap:8px;align-items:center;margin-top:8px;flex-wrap:wrap}' +
      '#ann-edit .ann-save{border:0;background:#0f766e;color:#fff;font-weight:800;font-size:13px;padding:9px 18px;border-radius:12px;cursor:pointer}' +
      '#ann-edit .ann-st{font-size:12px;font-weight:800;color:#64748b}' +
      'html.dark .ann-schedule-card{background:#1e293b;border-color:#334155}html.dark .ann-schedule-card h3{color:#f1f5f9}' +
      'html.dark .ann-schedule-card .ann-txt{background:#0f172a;border-color:#1e3a8a;color:#e2e8f0}' +
      'html.dark .ann-schedule-card .ann-c{border-color:#334155}html.dark .ann-schedule-card .ann-cn{color:#f1f5f9}' +
      'html.dark .ann-schedule-card td{color:#cbd5e1;border-color:#334155}html.dark .ann-schedule-card td.ann-d{color:#e2e8f0}' +
      'html.dark #ann-edit textarea{background:#0f172a;border-color:#334155;color:#e2e8f0}';
    document.head.appendChild(s);
  }

  function tableHtml() {
    var h = '';
    CENTERS.forEach(function (c) {
      h += '<div class="ann-c"><div class="ann-cn">' + esc(c.name) + '</div><table><tbody>';
      c.rows.forEach(function (r) {
        h += '<tr><td class="ann-g">' + esc(r.grade) + '</td><td class="ann-d">' + esc(r.day) + '</td><td class="ann-t">' + esc(r.time) + '</td></tr>';
      });
      h += '</tbody></table></div>';
    });
    return h;
  }

  function renderPublicSchedule() {
    var box = document.getElementById('ann-public-card');
    if (!box) return;
    css();
    box.innerHTML = '<h3>📅 مواعيد الحصص</h3>' + tableHtml();
  }

  function render() {
    css();
    /* كارت الطالب */
    var home = document.getElementById('section-home');
    if (home) {
      var card = document.getElementById('ann-card');
      if (!card) {
        card = document.createElement('div'); card.id = 'ann-card'; card.className = 'ann-schedule-card';
        var hero = home.firstElementChild;
        if (hero && hero.parentElement === home) home.insertBefore(card, hero.nextSibling); else home.insertBefore(card, home.firstChild);
      }
      var t = (text || '').trim();
      card.innerHTML = '<h3>📢 إعلانات ومواعيد</h3>' +
        (t ? '<div class="ann-txt">' + esc(t) + '</div>' : '') +
        tableHtml();
    }
    /* كارت المعلم */
    if (isTeacher()) {
      var host = document.getElementById('rc-list');
      var box = host ? host.parentElement : null;
      if (host && box) {
        var ed = document.getElementById('ann-edit');
        if (!ed) {
          ed = document.createElement('div'); ed.id = 'ann-edit';
          ed.className = 'bg-white dark:bg-slate-800 rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-slate-700 shadow-sm space-y-3';
          box.insertBefore(ed, host);
          ed.innerHTML = '<h3 class="text-lg font-extrabold text-slate-900 dark:text-white">📢 نص الإعلان في الصفحة الرئيسية</h3>' +
            '<div class="text-xs font-bold text-slate-500 dark:text-slate-400">اللي تكتبه هنا بيظهر للطلاب في كارت «إعلانات ومواعيد» في الصفحة الرئيسية. سيب المكان فاضي لو مش عايز إعلان. المواعيد نفسها ثابتة في الكود.</div>' +
            '<textarea id="ann-ta" placeholder="مثال: مراجعة الفصل الثاني يوم الخميس الساعة 6 في سنتر 2A."></textarea>' +
            '<div class="ann-b"><button type="button" class="ann-save" id="ann-save">حفظ الإعلان</button><span class="ann-st" id="ann-st"></span></div>';
          var ta = ed.querySelector('#ann-ta');
          if (text !== null) ta.value = text;
          ed.querySelector('#ann-save').onclick = function () { save(ta.value); };
        } else {
          var ta2 = ed.querySelector('#ann-ta');
          if (ta2 && !edited && document.activeElement !== ta2 && text !== null) ta2.value = text;
        }
      }
    }
  }

  function save(val) {
    var c = cs();
    if (!c || busy) return;
    var st = document.getElementById('ann-st');
    busy = true; if (st) st.textContent = 'بيتحفظ…';
    /* النت الضعيف: بنطمّن المعلم إن الحفظ لسه شغال بدل ما يفتكر إنه اتعلّق */
    var slow = setTimeout(function () { if (busy && st) st.textContent = 'النت بطيء… لسه بيتحفظ'; }, 8000);
    var v = String(val || '').slice(0, 1200);
    c.setDoc(docRef(), { announce: v, announceAt: Date.now() }, { merge: true }).then(function () {
      clearTimeout(slow);
      text = v; edited = false; busy = false;
      if (st) st.textContent = 'اتحفظ ✅';
      render();
    }).catch(function () {
      clearTimeout(slow);
      busy = false;
      if (st) st.textContent = 'مش قادر يحفظ — تأكد إنك داخل بحساب المعلم والنت شغال.';
    });
  }

  /* لو الصفحة أعادت رسم الرئيسية، بنرجّع الكارت مكانه */
  function watch() {
    var home = document.getElementById('section-home');
    if (!home || !window.MutationObserver) return;
    try {
      var mo = new MutationObserver(function () { if (home && !document.getElementById('ann-card') && text !== null) render(); });
      mo.observe(home, { childList: true });
    } catch (e) { }
  }

  var tries = 0;
  function boot() {
    renderPublicSchedule();
    if (document.getElementById('section-home') || document.getElementById('section-teacher-dashboard')) { load(false); watch(); return; }
    if (tries++ < 40) setTimeout(boot, 400);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.ictAnnounceRefresh = function () { load(true); };
})();
