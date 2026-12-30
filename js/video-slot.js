/* video-slot.js v6 (فيديوهين لكل درس: فيديو الشرح + فيديو تاني تحته بنفس الشكل) - فيديو شرح بعد ملف كل درس، محمي (بعد تسجيل الدخول فقط).
   الفيديو بيتخزن في Firestore قطع قطع (نفس طريقة ملفات PDF) في artifacts/<app>/public/data/lessonFiles.
   الرفع للمعلم فقط (من لوحة المعلم)، والقراءة للطلاب المسجلين والمعلم فقط (حسب القواعد الحالية). */
(function () {
  'use strict';
  /*
     اسم المستند اللي فيه فهرس الفيديوهات (أي درس له فيديو وأي نوع).
     لو غيّرته، الفيديوهات القديمة مش هتظهر.
   */
  var MANIFEST_ID = 'vmanifest';
  var MAX_MB = 40;
  var manifest = null, manifestBusy = false, tick = null;
  /* الكارت اللي فيه فيديو شغال: بنحافظ عليه لو الدرس عمل إعادة رسم */
  var liveCard = null, liveKey = null, liveMiss = 0, livePlaying = false;

  function cs() { return window.cloudStore; }
  function ready() { var c = cs(); return !!(c && c.ready && c.db && c.doc && c.getDoc); }
  function loggedIn() {
    try { return !!(appState.currentUser || appState.isTeacherMode); } catch (e) { return false; }
  }
  function isTeacher() { try { return !!appState.isTeacherMode; } catch (e) { return false; } }
  function isTeacherOrPreview() {
    if (isTeacher()) return true;
    try { return !!(appState.currentUser && appState.currentUser.username === 'mr_walid_preview'); } catch (e) { return false; }
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ref(id) { var c = cs(); return c.doc(c.db, 'artifacts', c.appId, 'public', 'data', 'lessonFiles', id); }
  function fileOf(lid) { return 'vid-' + lid + '.mp4'; }

  function loadManifest() {
    if (manifest || manifestBusy || !ready() || !loggedIn()) return;
    manifestBusy = true;
    cs().getDoc(ref(MANIFEST_ID)).then(function (s) {
      manifest = (s.exists() && s.data().v) || {};
      manifestBusy = false; schedule();
    }).catch(function () { manifestBusy = false; });
  }

  /* ---------- جهة الطالب/المعلم: كارت الفيديو داخل الدرس ---------- */
  function lessonId() { try { return appState.selectedLessonId; } catch (e) { return null; } }
  function playHtml(info) {
    return '<button type="button" id="vs-play" class="w-full sm:w-auto px-5 py-3 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-extrabold transition">▶ تشغيل الفيديو' +
      (info && info.dur ? ' (' + esc(info.dur) + ')' : '') + '</button>' +
      '<div class="text-xs font-bold text-slate-600 dark:text-slate-300">الفيديو بيتحمل أول ما تدوس تشغيل (ممكن ياخد ثواني حسب النت).</div>';
  }
  function bindPlay(card, lid) {
    var b = card.querySelector('#vs-play');
    if (b) b.addEventListener('click', function () { play(card, lid); });
  }
  function closeVideo(card, lid) {
    if (liveCard === card) { liveCard = null; liveKey = null; liveMiss = 0; livePlaying = false; }
    var v = card.querySelector('#vs-video');
    try {
      var fs = document.fullscreenElement || document.webkitFullscreenElement;
      if (fs) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); }
    } catch (e) {}
    if (v) {
      try { v.pause(); if (v.webkitDisplayingFullscreen && v.webkitExitFullscreen) v.webkitExitFullscreen(); } catch (e) {}
      var u = v.src; v.removeAttribute('src'); try { v.load(); } catch (e) {}
      if (u) { try { URL.revokeObjectURL(u); } catch (e) {} }
    }
    var info = (manifest && manifest[lid]) || {};
    card.querySelector('#vs-box').innerHTML = playHtml(info);
    bindPlay(card, lid);
    try { card.scrollIntoView({ block: 'nearest' }); } catch (e) {}
  }
  var SUF = '-t';
  function t2Target() {
    var sec = document.getElementById('section-term2');
    if (!sec || (sec.offsetParent === null && !sec.getClientRects().length)) return null;
    try { if (typeof T2 === 'undefined' || T2.view !== 'explain' || !T2.lesson) return null; } catch (e) { return null; }
    /* الترم التاني بيترسم جوه #t2-content-area (كارت أبيض جواه عنوان الدرس وبعده المحتوى)،
       مش شريط تنقل في آخر القسم — فالكارت بيتحط جوه الكارت الأبيض: بعد ملف الدرس لو موجود،
       وإلا بعد سطر عنوان الدرس. نفس مكانه في الترم الأول. */
    var area = document.getElementById('t2-content-area');
    var host = (area && area.children.length) ? area.children[0] : area;
    var head = null, anchor = null;
    if (host) {
      for (var i = 0; i < host.children.length; i++) {
        if (String(host.children[i].className || '').indexOf('justify-between') >= 0) { head = host.children[i]; break; }
      }
      var lf = host.querySelectorAll('[data-lf]');
      if (lf.length) anchor = lf[0].closest('[class*="bg-sky-50"]') || lf[0].closest('.rounded-2xl');
      if (!anchor) anchor = head;
    }
    return { lid: String(T2.lesson), place: function (card, prev) {
      if (prev && prev.parentElement) { prev.insertAdjacentElement('afterend', card); return; }
      if (anchor && anchor.parentElement) { anchor.insertAdjacentElement('afterend', card); return; }
      if (host) { host.insertBefore(card, host.firstChild); return; }
      sec.appendChild(card);
    } };
  }
  function t1Target() {
    var area = document.getElementById('lesson-content-area');
    if (!area || (area.offsetParent === null && !area.getClientRects().length)) return null;
    var lid = lessonId();
    if (!lid) return null;
    return { lid: lid, place: function (card, prev) {
      if (prev) { prev.insertAdjacentElement('afterend', card); return; }
      var pdfBox = null, nodes = area.querySelectorAll('[data-lf]');
      if (nodes.length) { pdfBox = nodes[0].closest('[class*="bg-sky-50"]') || nodes[0].closest('.rounded-2xl'); }
      if (pdfBox && pdfBox.parentElement) pdfBox.insertAdjacentElement('afterend', card);
      else (area.firstElementChild || area).appendChild(card);
    } };
  }
  function makeCard(key, second) {
    var info = manifest[key];
    var card = document.createElement('div');
    card.className = 'vs-card rounded-2xl p-4 sm:p-5 space-y-3 border bg-violet-50/70 dark:bg-violet-950/30 border-violet-300 dark:border-violet-700';
    card.setAttribute('data-key', key);
    /* عنوان الفيديو: لو المعلم كتب عنوان في خانة الرفع، هو اللي يظهر. وإلا الافتراضي. */
    var ttl = String((info && info.title) || '').replace(/^\s+|\s+$/g, '');
    if (!ttl) ttl = second ? '👨‍🏫 فيديو شرح المعلم' : '🎬 فيديو شرح الدرس';
    card.innerHTML =
      '<div class="vs-title text-sm sm:text-base font-extrabold text-violet-900 dark:text-violet-300">' + esc(ttl) + '</div>' +
      '<div id="vs-box" class="space-y-2"></div>';
    card.querySelector('#vs-box').innerHTML = playHtml(info);
    /* زرار الحذف للمعلم الحقيقي بس — مش للطالب ومش للمعاينة.
       (كان بيظهر للطالب الحقيقي في كارت الفيديو، وده كنترول معلم في صفحة طالب.) */
    if (isTeacher()) {
      var t = card.firstElementChild;
      t.classList.add('flex', 'items-center', 'justify-between', 'gap-2');
      var db = document.createElement('button');
      db.type = 'button';
      db.setAttribute('data-vs-del', key);
      db.className = 'vs-del shrink-0 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold transition';
      db.textContent = '🗑 حذف';
      db.addEventListener('click', function () { del(key); });
      t.appendChild(db);
    }
    bindPlay(card, key);
    return card;
  }
  function renderLessonCard() {
    var tg = t2Target() || t1Target();
    var keys = tg ? [tg.lid, tg.lid + SUF] : [];
    /* الكارت اللي فيه فيديو شغال: لو الدرس اتغيّر نقفله، ولو الهدف مش ظاهر لحظة (إعادة رسم) بنستناه
       ثانيتين قبل ما نقفله — عشان الصفحة متمسحش الفيديو من تحت إيد الطالب. */
    if (liveCard) {
      if (tg && keys.indexOf(liveKey) < 0) { closeVideo(liveCard, liveKey); }
      else if (!tg) { liveMiss++; if (liveMiss > 12) closeVideo(liveCard, liveKey); }
      else { liveMiss = 0; }
    }
    var cards = document.querySelectorAll('.vs-card');
    for (var i = 0; i < cards.length; i++) {
      var k = cards[i].getAttribute('data-key');
      if (cards[i] === liveCard) continue;
      if ((tg && keys.indexOf(k) < 0) || (manifest && !manifest[k])) cards[i].remove();
    }
    if (!tg || !manifest) return;
    /* رجّع الكارت الشغال مكانه لو الصفحة أعادت رسم نفسها وهو بره الشجرة */
    if (liveCard && keys.indexOf(liveKey) >= 0 && !document.body.contains(liveCard)) {
      var lv = liveCard.querySelector('#vs-video');
      var lt = lv ? lv.currentTime : 0;
      try { tg.place(liveCard, null); } catch (e) {}
      if (lv) {
        if (Math.abs(lv.currentTime - lt) > 0.5) { try { lv.currentTime = lt; } catch (e) {} }
        if (livePlaying && lv.paused) { try { lv.play(); } catch (e) {} }
      }
    }
    var prev = null;
    for (var j = 0; j < keys.length; j++) {
      if (!manifest[keys[j]]) continue;
      var ex = null, all = document.querySelectorAll('.vs-card');
      for (var m = 0; m < all.length; m++) if (all[m].getAttribute('data-key') === keys[j]) ex = all[m];
      if (!ex) { ex = makeCard(keys[j], j === 1); tg.place(ex, prev); }
      prev = ex;
    }
  }

  function play(card, lid) {
    var btn = card.querySelector('#vs-play');
    if (!btn || btn.dataset.busy) return;
    btn.dataset.busy = '1';
    var box = card.querySelector('#vs-box');
    /* المشغل بيظهر فورًا، والفيديو بيبدأ يشتغل من أول جزء بيوصل (تشغيل تدريجي)،
       ولو المتصفح مش داعم أو الملف مش بالصيغة التدريجية بنرجع للتحميل الكامل. */
    box.innerHTML = '<div class="flex justify-end"><button type="button" id="vs-close" class="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-900 dark:text-white text-xs sm:text-sm font-extrabold transition">✕ إغلاق الفيديو</button></div>' +
      '<div id="vs-prog" class="text-xs font-bold text-slate-600 dark:text-slate-300">بيجهّز الفيديو…</div>' +
      '<video id="vs-video" dir="ltr" controls playsinline preload="auto" controlsList="nodownload noremoteplayback" disablePictureInPicture ' +
      'class="w-full rounded-2xl bg-black" style="aspect-ratio:16/9;max-height:80vh" oncontextmenu="return false"></video>';
    box.querySelector('#vs-close').addEventListener('click', function () { closeVideo(card, lid); });
    liveCard = card; liveKey = lid; liveMiss = 0;
    var v = box.querySelector('video');
    v.addEventListener('play', function () { livePlaying = true; var p = box.querySelector('#vs-prog'); if (p) p.style.display = 'none'; });
    v.addEventListener('pause', function () { if (document.body.contains(v)) livePlaying = false; });
    v.addEventListener('ended', function () { livePlaying = false; });
    var prog = function (done, total) {
      var p = box.querySelector('#vs-prog');
      if (p && !livePlaying) p.textContent = 'بيحمّل الفيديو… ' + done + ' من ' + total;
    };
    var fail = function () {
      box.innerHTML = '<div id="vs-loading" style="display:flex;align-items:center;justify-content:center;gap:8px;background:rgba(127,29,29,.92);color:#fff;font-weight:800;font-size:13px;border-radius:16px;padding:26px 14px;text-align:center"><span>⚠️ التحميل وقف. اتأكد من الاتصال بالنت وجرب تاني.</span></div>' + playHtml((manifest && manifest[lid]) || {});
      var nb = card.querySelector('#vs-play');
      if (nb) { delete nb.dataset.busy; bindPlay(card, lid); }
    };
    var blobPlay = function () {
      lfGet(fileOf(lid), prog).then(function (blob) {
        var url = URL.createObjectURL(blob);
        v.src = url;
        var p = box.querySelector('#vs-prog'); if (p) p.style.display = 'none';
      }).catch(fail);
    };
    if (typeof window.lfProgressive === 'function') {
      window.lfProgressive(fileOf(lid), v, prog).then(function (ok) { if (!ok) blobPlay(); }, function () { try { v.removeAttribute('src'); } catch (e) {} blobPlay(); });
    } else blobPlay();
  }

  /* ---------- جهة المعلم: كارت رفع الفيديو في لوحة المعلم ---------- */
  var t2Idx = null, t2Busy = false;
  function loadT2Index() {
    if (t2Idx || t2Busy || !isTeacher()) return;
    t2Busy = true;
    try {
      t2Load('index').then(function (d) { t2Idx = d; t2Busy = false; refreshOptions(); }).catch(function () { t2Busy = false; });
    } catch (e) { t2Busy = false; }
  }
  function refreshOptions() {
    var o = document.getElementById('vs-sel');
    if (o) { var keep = o.value; o.innerHTML = lessonOptions(); o.value = keep; updateDelBtn(); }
  }
  function lessonOptions() {
    var out = [];
    function add(id, title) {
      out.push('<option value="' + esc(id) + '">' + esc(id) + ' - ' + esc(title) + ' (فيديو الشرح)' + (manifest && manifest[id] ? ' ✅' : '') + '</option>');
      out.push('<option value="' + esc(id + SUF) + '">' + esc(id) + ' - ' + esc(title) + ' (فيديو المعلم)' + (manifest && manifest[id + SUF] ? ' ✅' : '') + '</option>');
    }
    try { CURRICULUM_DATA.forEach(function (ch) { ch.lessons.forEach(function (l) { add(l.id, l.title); }); }); } catch (e) {}
    try { if (t2Idx) t2Idx.chapters.forEach(function (c) { c.lessons.forEach(function (l) { add(l.id, 'الترم التاني: ' + l.title); }); }); } catch (e) {}
    return out.join('');
  }
  function renderUploadCard() {
    var old = document.getElementById('vs-up');
    if (!isTeacher()) { if (old) old.remove(); return; }
    var sg = document.getElementById('sg-card');
    var rc = document.getElementById('rc-list');
    var anchor = sg || (rc && rc.parentElement);
    if (!anchor || !anchor.parentElement) return;
    if (old) {
      if (!(sg ? old.previousElementSibling === sg : old.nextElementSibling === anchor)) {
        if (sg) sg.insertAdjacentElement('afterend', old); else anchor.parentElement.insertBefore(old, anchor);
      }
      updateDelBtn();
      return;
    }
    var card = document.createElement('div');
    card.id = 'vs-up';
    card.className = 'bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-4 sm:p-5 space-y-3 mb-4';
    card.innerHTML =
      '<h3 class="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">🎬 رفع فيديو شرح لدرس</h3>' +
      '<div class="text-xs font-bold text-slate-600 dark:text-slate-300">اختار الدرس ثم ملف الفيديو (mp4، حتى ' + MAX_MB + ' ميجا). بيظهر للطلاب المسجلين بس بعد ملف الدرس. الرفع مرة تانية لنفس الدرس بيستبدل الفيديو.</div>' +
      '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">' +
      '<select id="vs-sel" class="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm font-bold">' + lessonOptions() + '</select>' +
      '<input id="vs-file" type="file" accept="video/mp4,video/*" class="w-full text-xs sm:text-sm text-slate-700 dark:text-slate-200 file:mr-2 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-slate-200 file:font-bold">' +
      '<input id="vs-title" type="text" placeholder="عنوان الفيديو (اختياري) — بيظهر للطالب فوق الفيديو" class="sm:col-span-2 w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm font-bold">' +
      '</div>' +
      '<div class="flex flex-col sm:flex-row gap-2">' +
      '<button type="button" id="vs-go" class="w-full sm:w-auto px-5 py-3 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-extrabold transition">⬆️ رفع الفيديو</button>' +
      '<button type="button" id="vs-del" style="display:none" class="w-full sm:w-auto px-5 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-extrabold transition">🗑 حذف فيديو الدرس المختار</button>' +
      '</div>' +
      '<div id="vs-msg" class="text-xs sm:text-sm font-extrabold text-slate-700 dark:text-slate-200"></div>';
    if (sg) sg.insertAdjacentElement('afterend', card); else anchor.parentElement.insertBefore(card, anchor);
    card.querySelector('#vs-go').addEventListener('click', upload);
    syncTitle();
    card.querySelector('#vs-del').addEventListener('click', function () { del(card.querySelector('#vs-sel').value); });
    card.querySelector('#vs-sel').addEventListener('change', function () { updateDelBtn(); syncTitle(); });
    updateDelBtn();
  }

  function b64(u8) {
    var s = '', step = 0x8000;
    for (var i = 0; i < u8.length; i += step) s += String.fromCharCode.apply(null, u8.subarray(i, i + step));
    return btoa(s);
  }
  function fmtDur(sec) { sec = Math.round(sec); var m = Math.floor(sec / 60), s = sec % 60; return m + ':' + (s < 10 ? '0' : '') + s; }
  function probeDur(file) {
    return new Promise(function (res) {
      try {
        var v = document.createElement('video'), u = URL.createObjectURL(file);
        v.preload = 'metadata';
        v.onloadedmetadata = function () { var d = v.duration; URL.revokeObjectURL(u); res(isFinite(d) ? fmtDur(d) : ''); };
        v.onerror = function () { URL.revokeObjectURL(u); res(''); };
        v.src = u; setTimeout(function () { res(''); }, 5000);
      } catch (e) { res(''); }
    });
  }

  /*
     رفع الفيديو للمعلم بس: الملف بيتقسم قطع صغيرة (نفس طريقة PDF) وبيتحفظ في قاعدة
     البيانات. الحد الأقصى للحجم محدد بالكود اللي تحت — الفيديوهات بتاخد من مساحة Firebase.
   */
  function upload() {
    var msg = document.getElementById('vs-msg'), btn = document.getElementById('vs-go');
    var sel = document.getElementById('vs-sel'), inp = document.getElementById('vs-file');
    var f = inp.files && inp.files[0];
    function say(t, bad) { msg.textContent = t; msg.style.color = bad ? '#b91c1c' : ''; }
    if (!isTeacher()) return say('الرفع للمعلم فقط.', true);
    if (!f) return say('اختار ملف الفيديو الأول.', true);
    if (f.size > MAX_MB * 1024 * 1024) return say('الملف كبير (أكتر من ' + MAX_MB + ' ميجا). صغّره الأول.', true);
    if (btn.dataset.busy) return;
    var lid = sel.value, file = fileOf(lid);
    var chunk = window.__VS_CHUNK || 510000; /* لازم يقبل القسمة على 3 */
    btn.dataset.busy = '1'; btn.disabled = true;
    var c = cs();
    f.arrayBuffer().then(function (buf) {
      var u8 = new Uint8Array(buf), n = Math.max(1, Math.ceil(u8.length / chunk));
      var mime = f.type && f.type.indexOf('video/') === 0 ? f.type : 'video/mp4';
      var i = 0;
      function next() {
        if (i >= n) return Promise.resolve();
        var part = b64(u8.subarray(i * chunk, Math.min(u8.length, (i + 1) * chunk)));
        var data = i === 0 ? { d: part, n: n, mime: mime } : { d: part };
        return c.setDoc(c.doc(c.db, 'artifacts', c.appId, 'public', 'data', 'lessonFiles', (window.lfDocId || lfDocId)(file, i)), data).then(function () {
          i++; say('... جاري الرفع ' + Math.round(i * 100 / n) + '%'); return next();
        });
      }
      return next().then(function () { return probeDur(f); }).then(function (dur) {
        return c.getDoc(ref(MANIFEST_ID)).then(function (s) {
          var v = (s.exists() && s.data().v) || {};
          var ent = { n: n, size: u8.length, mime: mime, dur: dur, t: Date.now() };
          var tb = document.getElementById('vs-title');
          var ttl = tb ? String(tb.value || '').replace(/^\s+|\s+$/g, '') : '';
          if (ttl) ent.title = ttl;
          v[lid] = ent;
          return c.setDoc(ref(MANIFEST_ID), { v: v }).then(function () { manifest = v; });
        });
      }).then(function () {
        try { delete lfCache[file]; } catch (e) {}
        say('✅ اتم رفع الفيديو للدرس ' + lid + '. افتح الدرس كطالب تتأكد إنه ظهر.');
        var olds = document.querySelectorAll('.vs-card'); for (var oi = 0; oi < olds.length; oi++) olds[oi].remove();
        var o = document.getElementById('vs-sel'); if (o) { var keep = o.value; o.innerHTML = lessonOptions(); o.value = keep; updateDelBtn(); }
        schedule();
      });
    }).catch(function (e) {
      say('❌ فشل الرفع: ' + ((e && e.code) || (e && e.message) || 'خطأ') + ' (جرب تاني، ولو اتكرر ابلغني).', true);
    }).then(function () { delete btn.dataset.busy; btn.disabled = false; });
  }

  /* ---------- حذف فيديو (للمعلم فقط) ---------- */
  /* خانة العنوان بتتملى بعنوان الفيديو الموجود للدرس المختار (لو فيه). */
  function syncTitle() {
    var i = document.getElementById('vs-title'), o = document.getElementById('vs-sel');
    if (!i || !o) return;
    var info = (manifest && manifest[o.value]) || {};
    i.value = info.title || '';
  }
  function updateDelBtn() {
    var b = document.getElementById('vs-del'), o = document.getElementById('vs-sel');
    if (!b || !o) return;
    b.style.display = (manifest && manifest[o.value]) ? '' : 'none';
  }
  /*
     زرار 🗑: بيمسح الفيديو من الفهرس ومن قاعدة البيانات. مفيش رجوع بعد المسح،
     فلو الفيديو مهم، نزّله على جهازك الأول.
   */
  function del(lid) {
    if (!isTeacherOrPreview()) return;
    var info = (manifest && manifest[lid]) || null;
    if (!info) { alert('مفيش فيديو مرفوع للدرس ده.'); return; }
    if (!window.confirm('متأكد إنك عايز تمسح فيديو الدرس ' + lid + '؟ الحذف نهائي ومش بيتراجع.')) return;
    var c = cs();
    var idFn = window.lfDocId || (typeof lfDocId !== 'undefined' ? lfDocId : null);
    if (!idFn || !c.deleteDoc) { alert('تعذر الحذف: أدوات الملفات مش جاهزة. حدّث الصفحة وجرب تاني.'); return; }
    var file = fileOf(lid), n = info.n || 0, i;
    var chain = Promise.resolve();
    for (i = 0; i < n; i++) {
      (function (k) {
        chain = chain.then(function () {
          return c.deleteDoc(c.doc(c.db, 'artifacts', c.appId, 'public', 'data', 'lessonFiles', idFn(file, k))).catch(function () {});
        });
      })(i);
    }
    /* نظّف أي قطع زيادة متبقية من رفع أقدم (وقف بعد 3 قطع فاضية ورا بعض) */
    var miss = 0, k = n;
    chain = chain.then(function probe() {
      if (miss >= 3) return;
      var r = c.doc(c.db, 'artifacts', c.appId, 'public', 'data', 'lessonFiles', idFn(file, k));
      return c.getDoc(r).then(function (s) {
        if (s.exists()) { miss = 0; return c.deleteDoc(r).catch(function () {}); }
        miss++;
      }).then(function () { k++; return probe(); }, function () { miss = 3; });
    });
    chain.then(function () {
      var v = manifest || {};
      delete v[lid];
      return c.setDoc(ref(MANIFEST_ID), { v: v }).then(function () { manifest = v; });
    }).then(function () {
      try { delete lfCache[file]; } catch (e) {}
      var olds = document.querySelectorAll('.vs-card'); for (var oi = 0; oi < olds.length; oi++) olds[oi].remove();
      var o = document.getElementById('vs-sel');
      if (o) { var keep = o.value; o.innerHTML = lessonOptions(); o.value = keep; updateDelBtn(); }
      alert('✅ اتمسح فيديو الدرس ' + lid + '.');
      schedule();
    }).catch(function (e) {
      alert('❌ فشل الحذف: ' + ((e && e.code) || (e && e.message) || 'خطأ') + ' (جرب تاني).');
    });
  }

  function run() {
    tick = null;
    try { loadManifest(); loadT2Index(); renderLessonCard(); renderUploadCard(); } catch (e) {}
  }
  function schedule() { if (!tick) tick = setTimeout(run, 250); }
  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  setInterval(schedule, 3000);
  schedule();
})();
