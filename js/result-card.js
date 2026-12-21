/* =====================================================================
   كارت نتيجة للطالب — بعد تسليم أي امتحان شامل
   ---------------------------------------------------------------------
   لما الطالب يسلّم امتحان (شامل 1–4 أو شامل الترم) ويظهر التصحيح، بيظهر
   زرار «🎴 كارت النتيجة» جوه صندوق النتيجة:
     • الكارت صورة جاهزة (1080×1350) فيها اللوجو واسم المنصة واسم الطالب
       ودرجته ونسبة مئوية وتفصيل الموضوعي/المقالي والتاريخ.
     • «تحميل الصورة» بينزّل الكارت PNG.
     • «مشاركة» بيفتح مشاركة الموبايل (واتساب/فيس...) لو المتصفح بيدعمها،
       وإلا بيقول للطالب يحفظ الصورة ويبعتها.
   الدرجة اللي بتتحط على الكارت هي نفس الدرجة اللي عرضها السيرفر — الكارت
   للعرض والمشاركة بس، ومش بيحفظ أي درجة.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__resultCardLoaded) return;
  window.__resultCardLoaded = true;

  /*
     مقاس صورة كارت النتيجة اللي الطالب بيحمّلها (1080×1350 = مقاس ستوري/بوست).
     لو عايز مقاس مربع، خلي H = 1080.
   */
  var W = 1080, H = 1350;
  /*
     أسماء الامتحانات اللي بتتكتب على الكارت. لو غيّرت اسم امتحان في المنصة،
     غيّره هنا كمان عشان الكارت مايقولش اسم قديم.
   */
  var EXAM_NAME = { 1: 'شامل 1 — الوحدة الأولى', 2: 'شامل 2 — الوحدة الثانية', 3: 'شامل 3 — الوحدة الثالثة', 4: 'شامل 4 — الوحدة الرابعة', term: 'اختبار الترم الأول الشامل' };

  /* الأرقام في سطر عربي RTL بتتقلب (50 / 43 بدل 43 / 50)، فبنحط علامة
     اتجاه قبلها عشان تترسم من الشمال لليمين زي ما هي */
  function ltr(s) { return '\u200E' + String(s); }
  function latn(s) {
    return String(s == null ? '' : s).replace(/[\u0660-\u0669]/g, function (d) { return String('\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'.indexOf(d)); });
  }
  function studentName() {
    try {
      if (typeof appState !== 'undefined' && appState && appState.studentName) return String(appState.studentName);
      var cu = window.cloudStore && window.cloudStore.auth && window.cloudStore.auth.currentUser;
      if (cu && cu.displayName) return String(cu.displayName);
    } catch (e) { }
    return 'طالب';
  }

  /* ---------- رسم الكارت ---------- */
  function draw(m, canvas) {
    var c = canvas.getContext('2d');
    canvas.width = W; canvas.height = H;
    var g = c.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#1e3a8a');
    g.addColorStop(0.55, '#172554');
    g.addColorStop(1, '#0f172a');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);

    /* دوائر خفيفة في الخلفية */
    c.globalAlpha = 0.10;
    c.fillStyle = '#60a5fa';
    c.beginPath(); c.arc(120, 200, 240, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(980, 1180, 300, 0, Math.PI * 2); c.fill();
    c.globalAlpha = 1;

    /* إطار */
    c.strokeStyle = 'rgba(147,197,253,.45)';
    c.lineWidth = 6;
    c.strokeRect(34, 34, W - 68, H - 68);

    var cx = W / 2;
    c.textAlign = 'center';
    c.direction = 'rtl';

    /* اللوجو */
    var logo = window.__rcLogo;
    if (logo && logo.complete && logo.naturalWidth) {
      var lw = 190, lh = lw * (logo.naturalHeight / logo.naturalWidth);
      c.drawImage(logo, cx - lw / 2, 96, lw, lh);
    }

    /* اسم المنصة */
    c.fillStyle = '#dbeafe';
    c.font = '700 40px Cairo, "Segoe UI", Arial, sans-serif';
    c.fillText('منصة مستر وليد محمود', cx, 400);
    c.fillStyle = '#93c5fd';
    c.font = '600 26px Cairo, "Segoe UI", Arial, sans-serif';
    c.fillText('برمجة وذكاء اصطناعي وتكنولوجيا المعلومات', cx, 444);

    /* عنوان الكارت */
    c.fillStyle = '#ffffff';
    c.font = '800 54px Cairo, "Segoe UI", Arial, sans-serif';
    c.fillText('كارت النتيجة', cx, 552);

    /* اسم الطالب */
    c.fillStyle = '#fde68a';
    c.font = '800 66px Cairo, "Segoe UI", Arial, sans-serif';
    var nm = latn(m.name);
    if (nm.length > 26) { c.font = '800 48px Cairo, "Segoe UI", Arial, sans-serif'; }
    c.fillText(nm, cx, 660);

    /* اسم الامتحان */
    c.fillStyle = '#cbd5e1';
    c.font = '700 36px Cairo, "Segoe UI", Arial, sans-serif';
    c.fillText(m.exam, cx, 726);

    /* الدرجة */
    var pct = m.max ? Math.round(m.total * 100 / m.max) : 0;
    c.fillStyle = 'rgba(255,255,255,.06)';
    c.strokeStyle = pct >= 50 ? 'rgba(52,211,153,.6)' : 'rgba(248,113,113,.6)';
    c.lineWidth = 5;
    roundRect(c, 150, 780, W - 300, 250, 36);
    c.fill(); c.stroke();

    c.fillStyle = pct >= 50 ? '#34d399' : '#f87171';
    c.font = '800 128px Cairo, "Segoe UI", Arial, sans-serif';
    c.fillText(ltr(latn(m.total) + ' / ' + latn(m.max)), cx, 902);
    c.fillStyle = '#e2e8f0';
    c.font = '700 40px Cairo, "Segoe UI", Arial, sans-serif';
    c.fillText(ltr(latn(pct) + '%'), cx, 976);

    /* التفصيل */
    c.fillStyle = '#cbd5e1';
    c.font = '700 32px Cairo, "Segoe UI", Arial, sans-serif';
    c.fillText('الموضوعي: ' + ltr(latn(m.mcq) + ' / ' + latn(m.mcqMax)) + '     •     المقالي: ' + ltr(latn(m.essay) + ' / ' + latn(m.essayMax)), cx, 1110);

    /* التاريخ */
    var d = new Date();
    var dateStr = latn(d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear());
    c.fillStyle = '#94a3b8';
    c.font = '600 28px Cairo, "Segoe UI", Arial, sans-serif';
    c.fillText(ltr(dateStr), cx, 1180);

    /* التذييل */
    c.fillStyle = '#60a5fa';
    c.font = '700 30px Cairo, "Segoe UI", Arial, sans-serif';
    c.fillText('ict-walid.github.io', cx, 1256);
  }
  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }

  /* ---------- المودال ---------- */
  function modal(m) {
    var old = document.getElementById('rc-modal');
    if (old) old.remove();
    var box = document.createElement('div');
    box.id = 'rc-modal';
    box.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(2,6,23,.85);display:flex;align-items:center;justify-content:center;padding:14px;overflow:auto';
    box.innerHTML =
      '<div style="background:#0f172a;border-radius:20px;padding:12px;max-width:420px;width:100%;margin:auto">' +
      '<canvas id="rc-canvas" style="width:100%;height:auto;border-radius:14px;display:block"></canvas>' +
      '<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap;justify-content:center">' +
      '<button type="button" id="rc-dl" style="flex:1 1 40%;padding:12px 16px;border:0;border-radius:12px;background:#2563eb;color:#fff;font-weight:800;font-size:14px;font-family:Cairo,sans-serif">⬇️ تحميل الصورة</button>' +
      '<button type="button" id="rc-sh" style="flex:1 1 40%;padding:12px 16px;border:0;border-radius:12px;background:#059669;color:#fff;font-weight:800;font-size:14px;font-family:Cairo,sans-serif">📤 مشاركة</button>' +
      '<button type="button" id="rc-x" style="flex:1 1 100%;padding:10px 16px;border:1px solid #334155;border-radius:12px;background:transparent;color:#cbd5e1;font-weight:800;font-size:13px;font-family:Cairo,sans-serif">إغلاق</button>' +
      '</div><div id="rc-msg" style="color:#cbd5e1;font-size:12px;font-weight:700;text-align:center;margin-top:8px;font-family:Cairo,sans-serif"></div></div>';
    document.body.appendChild(box);
    var canvas = box.querySelector('#rc-canvas');
    var logo = new Image();
    logo.onload = function () { window.__rcLogo = logo; draw(m, canvas); };
    logo.onerror = function () { window.__rcLogo = null; draw(m, canvas); };
    logo.src = '/img/logo.png';
    try { if (document.fonts && document.fonts.load) { document.fonts.load('800 54px Cairo').catch(function () { }); } } catch (e) { }
    draw(m, canvas);
    box.querySelector('#rc-x').onclick = function () { box.remove(); };
    box.querySelector('#rc-dl').onclick = function () { download(canvas, m); };
    box.querySelector('#rc-sh').onclick = function () { share(canvas, m, box.querySelector('#rc-msg')); };
  }
  function fileName(m) { return ('كارت نتيجة ' + m.name + ' - ' + m.exam).replace(/[\\/:*?"<>|]/g, '-') + '.png'; }
  function toBlob(canvas) {
    return new Promise(function (res) { if (canvas.toBlob) canvas.toBlob(function (b) { res(b); }, 'image/png'); else res(null); });
  }
  function download(canvas, m) {
    toBlob(canvas).then(function (b) {
      if (!b) return;
      var url = URL.createObjectURL(b);
      var a = document.createElement('a');
      a.href = url; a.download = fileName(m);
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) { } }, 15000);
      var msg = document.getElementById('rc-msg');
      if (msg) msg.textContent = 'الصورة اتحفظت في تنزيلات الموبايل — ابعتاها لأصحابك على واتساب أو فيس.';
    });
  }
  function share(canvas, m, msgEl) {
    toBlob(canvas).then(function (b) {
      if (!b) { if (msgEl) msgEl.textContent = 'مقدرتش أجهّز الصورة — جرّب «تحميل الصورة».'; return; }
      var file = null;
      try { file = new File([b], fileName(m), { type: 'image/png' }); } catch (e) { file = null; }
      var text = 'نتيجتي في ' + m.exam + ': ' + m.total + ' من ' + m.max + ' — منصة مستر وليد محمود';
      if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
        navigator.share({ files: [file], title: 'كارت النتيجة', text: text }).catch(function () { });
        return;
      }
      if (navigator.share) { navigator.share({ title: 'كارت النتيجة', text: text }).catch(function () { }); return; }
      if (msgEl) msgEl.textContent = 'المتصفح ده مش بيدعم المشاركة المباشرة — اضغط «تحميل الصورة» وابعتها من واتساب.';
    });
  }

  /* ---------- إضافة الزرار جوه صندوق النتيجة ---------- */
  function currentMarks() {
    try {
      var all = window.__t1ex || {};
      var best = null;
      Object.keys(all).forEach(function (u) {
        var ex = all[u];
        if (!ex || !ex.finished || !ex.marks) return;
        if (typeof ex.marks.total !== 'number') return;
        best = { u: u, m: ex.marks };
      });
      return best;
    } catch (e) { return null; }
  }
  function addButton() {
    var box = document.getElementById('exam-result');
    if (!box || box.classList.contains('hidden')) return;
    if (!/النتيجة:/.test(box.textContent || '')) return;
    if (box.querySelector('#rc-open')) return;
    var got = currentMarks();
    if (!got) return;
    var wrap = document.createElement('div');
    wrap.style.cssText = 'margin-top:10px';
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'rc-open';
    b.className = 'px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-extrabold transition';
    b.textContent = '🎴 كارت النتيجة (صورة تبعتها لأصحابك)';
    b.onclick = function () {
      var mk = currentMarks();
      if (!mk) return;
      modal({
        name: studentName(),
        exam: EXAM_NAME[mk.u] || ('امتحان ' + mk.u),
        total: mk.m.total, max: mk.m.max || 50,
        mcq: mk.m.mcq, mcqMax: mk.m.mcqMax || 25,
        essay: mk.m.essay, essayMax: mk.m.essayMax || 25
      });
    };
    wrap.appendChild(b);
    box.appendChild(wrap);
  }
  setInterval(function () {
    if (document.hidden) return;
    try { addButton(); } catch (e) { }
  }, 2000);

  window.ictResultCard = { modal: modal, draw: draw, addButton: addButton };
})();
