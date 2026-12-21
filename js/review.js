/* =====================================================================
   مراجعة الأخطاء بالتكرار المتباعد
   ---------------------------------------------------------------------
   الفكرة: كل سؤال غلط الطالب بيلاقيه في «أخطائي» بياخد موعد مراجعة.
   لو الطالب فاكره، الموعد بيبعد (1 يوم ← 3 ← 7 ← 16 ← 35)، ولو نسيه
   بيرجع لأول الصف ويتكرر تاني قريب. كده الأسئلة اللي بيلخبط فيها
   بترجعله أكتر، واللي حفظها بتختفي من طريقه.

   • مفيش أي تعديل على «أخطائي» ولا على التصحيح: الملف ده بيقرا نفس
     قائمة الأخطاء (نفس مفاتيح التخزين) وبيحفظ حالة المراجعة في مفتاح
     لوحده: ict_rev_v1_<الحساب أو guest>.
   • المراجعة بطاقات: السؤال ← «اعرض الإجابة» ← «فاكرها ✓» أو «نسيتها ✗».
     (مش بنعيد الاختيارات لأن «أخطائي» بيحفظ نص الإجابة الصح مش الخيارات.)
   • الكارت بيظهر في الرئيسية بعد كارت الستريك، في القسمين.
   • إمتى بيتغيّر؟  أيام المراجعة في BOX_DAYS تحت، وعدد أسئلة الجلسة في SESSION.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__ictRevLoaded) return;
  window.__ictRevLoaded = true;

  var MKEY = 'ict_mistakes_v2', MAKEY = 'ict_mst_v1_';   /* نفس مفاتيح «أخطائي» */
  var RKEY = 'ict_rev_v1_';                              /* حالة المراجعة */
  var BOX_DAYS = [1, 3, 7, 16, 35];                      /* مسافة كل صف بالأيام */
  var AGAIN_MS = 10 * 60 * 1000;                         /* «نسيتها»: ترجع بعد ١٠ دقايق */
  var SESSION = 10;                                      /* أقصى عدد أسئلة في الجلسة */
  var CARD = 'ict-rev-card', OVER = 'ict-rev-over';

  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function st() { try { if (typeof appState !== 'undefined' && appState) return appState; } catch (e) { } try { return window.appState || null; } catch (e) { return null; } }
  function acct() {
    try {
      var s = st(), u = s && s.currentUser;
      if (!u || !u.uid) return '';
      if (s.isTeacherMode || u.username === 'mr_walid_preview') return '';
      return String(u.uid);
    } catch (e) { return ''; }
  }
  function readMistakes() {
    var k = acct() ? (MAKEY + acct()) : MKEY;
    try { var a = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function mk(e) { return (e.g || '') + '|' + (e.l || '') + '|' + String(e.q || ''); }
  function readState() {
    try { var o = JSON.parse(localStorage.getItem(RKEY + (acct() || 'guest')) || '{}'); return (o && typeof o === 'object') ? o : {}; } catch (e) { return {}; }
  }
  function writeState(o) { try { localStorage.setItem(RKEY + (acct() || 'guest'), JSON.stringify(o)); } catch (e) { } }

  /* كل الأخطاء ومعاها موعد المراجعة (اللي لسه ما اتراجعش = مستحق الآن) */
  function items() {
    var all = readMistakes(), stt = readState(), now = Date.now(), out = [];
    all.forEach(function (e) {
      if (!e || !e.q) return;
      var k = mk(e), s = stt[k] || null;
      out.push({
        e: e, key: k,
        box: s ? Number(s.b) || 0 : 0,
        due: s ? Number(s.d) || 0 : 0,
        seen: !!s
      });
    });
    out.sort(function (a, b) { return (a.due || 0) - (b.due || 0); });
    return out;
  }
  function dueList() {
    var now = Date.now();
    return items().filter(function (x) { return !x.seen || x.due <= now; });
  }
  function nextDue() {
    var all = items(), best = 0;
    all.forEach(function (x) { if (x.seen && x.due > Date.now() && (!best || x.due < best)) best = x.due; });
    return best;
  }
  function when(ts) {
    var d = new Date(Number(ts) || 0);
    if (!d.getTime()) return '';
    try {
      var f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', day: '2-digit', month: '2-digit' });
      var p = {}; f.formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
      return p.day + '/' + p.month;
    } catch (e) { return d.toLocaleDateString('ar-EG-u-nu-latn'); }
  }
  /* بعد الإجابة: نحدد الصف الجديد والموعد الجاي */
  function grade(key, ok) {
    var s = readState(), cur = s[key] || { b: 0, d: 0, ok: 0, bad: 0 };
    var box = Number(cur.b) || 0;
    if (ok) {
      box = Math.min(BOX_DAYS.length, box + 1);
      cur.d = Date.now() + BOX_DAYS[Math.min(BOX_DAYS.length - 1, box - 1)] * 86400000;
      cur.ok = (Number(cur.ok) || 0) + 1;
    } else {
      box = 0;
      cur.d = Date.now() + AGAIN_MS;
      cur.bad = (Number(cur.bad) || 0) + 1;
    }
    cur.b = box; cur.t = Date.now();
    s[key] = cur;
    writeState(s);
    return cur;
  }

  /* ===== التنسيق ===== */
  var CSS = '' +
    '#ict-rev-card{background:#fff;border:1px solid #e2e8f0;border-radius:20px;padding:16px;box-shadow:0 1px 3px rgba(15,23,42,.05);margin:0 0 14px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}' +
    '#ict-rev-card .rv-t{font-size:15px;font-weight:900;color:#0f172a}' +
    '#ict-rev-card .rv-s{font-size:12px;font-weight:700;color:#64748b;margin-top:2px}' +
    '#ict-rev-card button{font-size:12px;font-weight:900;padding:9px 16px;border-radius:12px;border:0;background:#0d9488;color:#fff;cursor:pointer}' +
    '#ict-rev-card button:disabled{background:#cbd5e1;color:#475569;cursor:default}' +
    '#ict-rev-over{position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:9999;display:flex;align-items:center;justify-content:center;padding:12px}' +
    '#ict-rev-over .rv-box{background:#fff;border-radius:20px;width:100%;max-width:560px;max-height:90vh;overflow:auto;padding:18px}' +
    '#ict-rev-over .rv-top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}' +
    '#ict-rev-over .rv-cnt{font-size:12px;font-weight:800;color:#0f766e}' +
    '#ict-rev-over .rv-x{background:#f1f5f9;border:1px solid #cbd5e1;border-radius:10px;font-weight:900;color:#334155;padding:6px 12px;cursor:pointer}' +
    '#ict-rev-over .rv-meta{font-size:11px;font-weight:800;color:#64748b;margin-bottom:6px}' +
    '#ict-rev-over .rv-q{font-size:15px;font-weight:800;color:#0f172a;line-height:1.9;margin-bottom:12px}' +
    '#ict-rev-over .rv-a{background:#ecfdf5;border:1px solid #a7f3d0;border-radius:14px;padding:12px;font-size:13px;font-weight:700;color:#065f46;line-height:1.9;margin-bottom:10px;white-space:pre-wrap}' +
    '#ict-rev-over .rv-n{background:#f8fafc;border:1px solid #e2e8f0;border-radius:14px;padding:12px;font-size:12px;font-weight:700;color:#334155;line-height:1.9;margin-bottom:12px;white-space:pre-wrap}' +
    '#ict-rev-over .rv-acts{display:flex;gap:8px;flex-wrap:wrap}' +
    '#ict-rev-over .rv-acts button{flex:1;min-width:120px;font-size:13px;font-weight:900;padding:11px 14px;border-radius:12px;border:0;cursor:pointer}' +
    '#ict-rev-over .rv-show{background:#0f766e;color:#fff}' +
    '#ict-rev-over .rv-ok{background:#16a34a;color:#fff}' +
    '#ict-rev-over .rv-bad{background:#dc2626;color:#fff}' +
    'html.dark #ict-rev-card{background:#1e293b;border-color:#334155}' +
    'html.dark #ict-rev-card .rv-t{color:#f1f5f9}' +
    'html.dark #ict-rev-over .rv-box{background:#1e293b}' +
    'html.dark #ict-rev-over .rv-q{color:#f1f5f9}' +
    'html.dark #ict-rev-over .rv-a{background:#064e3b;border-color:#065f46;color:#d1fae5}' +
    'html.dark #ict-rev-over .rv-n{background:#0f172a;border-color:#334155;color:#e2e8f0}' +
    '@media(max-width:420px){#ict-rev-card{padding:14px}#ict-rev-card .rv-t{font-size:14px}#ict-rev-over{padding:8px}#ict-rev-over .rv-box{padding:14px;border-radius:16px}#ict-rev-over .rv-q{font-size:14px}}';

  function style() {
    if (document.getElementById('ict-rev-style')) return;
    var s = document.createElement('style');
    s.id = 'ict-rev-style'; s.textContent = CSS; document.head.appendChild(s);
  }

  function paintCard() {
    var el = document.getElementById(CARD);
    if (!el) return;
    style();
    var all = items(), due = dueList(), nd = nextDue();
    if (!all.length) { el.style.display = 'none'; el.innerHTML = ''; return; }
    el.style.display = '';
    var n = due.length;
    var sig = n + '|' + all.length + '|' + (nd || 0);
    if (el.getAttribute('data-sig') === sig) return;   /* نفس الحالة: مفيش إعادة رسم */
    el.setAttribute('data-sig', sig);
    el.innerHTML = '<div><div class="rv-t">🔁 مراجعة الأخطاء</div><div class="rv-s">' +
      (n ? ('عندك ' + n + ' سؤال مستحق للمراجعة النهاردة') : (nd ? ('مفيش مراجعة النهاردة — أقرب موعد ' + when(nd)) : 'مفيش أسئلة مستحقة دلوقتي')) +
      '</div></div>' +
      '<button type="button" id="ict-rev-start"' + (n ? '' : ' disabled') + '>ابدأ المراجعة</button>';
  }

  /* ===== جلسة المراجعة ===== */
  var Q = { list: [], i: 0, shown: false, ok: 0, bad: 0 };

  function openSession() {
    var due = dueList().slice(0, SESSION);
    if (!due.length) return;
    Q = { list: due, i: 0, shown: false, ok: 0, bad: 0 };
    var el = document.getElementById(OVER);
    if (!el) { el = document.createElement('div'); el.id = OVER; document.body.appendChild(el); }
    style();
    /* وضع تالتة إعدادي بيخفي أي عنصر مباشر جوه body غير #p3 بـ !important،
       فالطبقة لازم تتفرض بـ !important عشان تظهر فوق الصفحة */
    el.style.setProperty('display', 'flex', 'important');
    drawQ();
  }
  function closeSession() {
    var el = document.getElementById(OVER);
    if (el) el.remove();
    paintCard();
  }
  function drawQ() {
    var el = document.getElementById(OVER);
    if (!el) return;
    if (Q.i >= Q.list.length) { drawEnd(); return; }
    var it = Q.list[Q.i], e = it.e;
    var g = (e.g === 'p3') ? 'تالتة إعدادي' : 'تانية بكالوريا';
    var meta = [g, e.lt || e.l || ''].filter(Boolean).join(' · ');
    var h = '<div class="rv-box"><div class="rv-top"><span class="rv-cnt">سؤال ' + (Q.i + 1) + ' من ' + Q.list.length + '</span>' +
      '<button type="button" class="rv-x" id="ict-rev-close">✕ إغلاق</button></div>' +
      '<div class="rv-meta">' + esc(meta) + (it.seen ? '' : ' · أول مراجعة') + '</div>' +
      '<div class="rv-q">' + esc(e.q) + '</div>';
    if (Q.shown) {
      if (e.a) h += '<div class="rv-a">الإجابة: ' + esc(e.a) + '</div>';
      if (e.n) h += '<div class="rv-n">' + esc(e.n) + '</div>';
      h += '<div class="rv-acts"><button type="button" class="rv-ok" id="ict-rev-ok">فاكرها ✓</button>' +
        '<button type="button" class="rv-bad" id="ict-rev-bad">نسيتها ✗</button></div>';
    } else {
      h += '<div class="rv-acts"><button type="button" class="rv-show" id="ict-rev-show">اعرض الإجابة</button></div>';
    }
    el.innerHTML = h + '</div>';
  }
  function drawEnd() {
    var el = document.getElementById(OVER);
    if (!el) return;
    el.innerHTML = '<div class="rv-box"><div class="rv-top"><span class="rv-cnt">خلصت المراجعة</span>' +
      '<button type="button" class="rv-x" id="ict-rev-close">✕ إغلاق</button></div>' +
      '<div class="rv-q">ربحت ' + Q.ok + ' ونسيت ' + Q.bad + '. الأسئلة اللي نسيتها هترجعلك تاني بعد شوية.</div>' +
      '<div class="rv-acts"><button type="button" class="rv-show" id="ict-rev-again">راجع كمان مرة</button></div></div>';
  }

  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    if (t.closest('#ict-rev-start')) { ev.preventDefault(); openSession(); return; }
    if (t.closest('#ict-rev-close')) { ev.preventDefault(); closeSession(); return; }
    if (t.closest('#ict-rev-show')) { ev.preventDefault(); Q.shown = true; drawQ(); return; }
    if (t.closest('#ict-rev-ok') || t.closest('#ict-rev-bad')) {
      ev.preventDefault();
      var ok = !!t.closest('#ict-rev-ok');
      grade(Q.list[Q.i].key, ok);
      if (ok) Q.ok++; else Q.bad++;
      Q.i++; Q.shown = false;
      drawQ();
      return;
    }
    if (t.closest('#ict-rev-again')) { ev.preventDefault(); openSession(); return; }
    if (t.id === OVER) { closeSession(); }
  }, true);

  /* مكان الكارت: بعد كارت الستريك لو موجود، وإلا بعد مربعات الإحصائيات / بعد «تقدمي» */
  function mount() {
    style();
    var el = document.getElementById(CARD);
    var stk = document.getElementById('ict-stk-card');
    var p3slot = document.getElementById('p3-prog-slot');
    if (!el) { el = document.createElement('div'); el.id = CARD; }
    if (stk && stk.parentNode) {
      if (el.previousSibling !== stk || el.parentNode !== stk.parentNode) stk.parentNode.insertBefore(el, stk.nextSibling);
      paintCard(); return;
    }
    if (p3slot && p3slot.parentNode) {
      if (el.parentNode !== p3slot.parentNode) p3slot.parentNode.insertBefore(el, p3slot.nextSibling);
      paintCard(); return;
    }
    var anchor = document.getElementById('stat-exam');
    var grid = anchor && anchor.closest ? anchor.closest('.grid') : null;
    if (grid && grid.parentNode) {
      if (el.parentNode !== grid.parentNode) grid.parentNode.insertBefore(el, grid.nextSibling);
      paintCard();
    }
  }

  var tmr = null;
  function poke() { clearTimeout(tmr); tmr = setTimeout(function () { mount(); paintCard(); }, 250); }

  function boot() {
    mount();
    try { var mo = new MutationObserver(poke); mo.observe(document.body, { childList: true, subtree: true }); } catch (e) { }
    /* الجلسة وبيانات «أخطائي» بتوصل بعد التحميل بشوية، فبنعيد الرسم كام مرة في الأول */
    [1200, 3000, 8000, 15000].forEach(function (t) { setTimeout(poke, t); });
    setInterval(poke, 8000);
    window.addEventListener('hashchange', function () { setTimeout(mount, 400); });
    window.addEventListener('storage', poke);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.ictReview = { due: dueList, items: items, open: openSession };
})();
