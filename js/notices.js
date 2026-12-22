/* =====================================================================
   إشعارات الطالب — جرس في الهيدر + لوحة تنبيهات بسيطة
   ---------------------------------------------------------------------
   التنبيهات بتتحسب من بيانات الطالب نفسه على المنصة (مفيش سيرفر جديد
   ومفيش إشعارات مدفوعة):
     ١) «فاضلك كام درس» — الدروس اللي لسه ما اتعلمتش كمكتملة.
     ٢) «عندك شامل جاهز» — وحدة خلصت دروسها كلها وامتحانها لسه ما اتعملش.
     ٣) «درجتك ظهرت» — درجة جديدة وصلت من السيرفر بعد آخر مرة فتحت التنبيهات.
   كل تنبيه ليه ✕ بيتشال لحد ما حالته تتغير (مثلًا عدد الدروس يتغيّر).
   الجرس بيظهر للطالب بس، ومش بيظهر للمعلم ولا لغير المسجلين.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__noticesLoaded) return; window.__noticesLoaded = true;

  /*
     SEEN_KEY = آخر تنبيه الطالب شافه، OFF_KEY = لو الطالب قفل الجرس.
     الاتنين على جهازه، فكل جهاز بيفضل فاكر اختياره.
   */
  var SEEN_KEY = 'ict_notice_seen_v1';
  var OFF_KEY = 'ict_notice_off_v1';
  /* المفاتيح بتتقري لكل حساب لوحده، عشان طالبين على نفس المتصفح ميشوفوش حالة بعض */
  function ukey(base) {
    try { var u = me(); return base + (u && u.uid ? '_' + u.uid : ''); } catch (e) { return base; }
  }
  var open = false, panel = null, btn = null, badge = null, timer = null;

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function st() { try { return window.appState || appState; } catch (e) { return null; } }
  function isTeacher() { try { return !!(st() && st().isTeacherMode); } catch (e) { return false; } }
  function me() { try { var s = st(); return s && s.currentUser ? s.currentUser : null; } catch (e) { return null; } }
  function cur() { try { return window.ictCurriculum ? window.ictCurriculum() : []; } catch (e) { return []; } }
  function lsGet(k, d) { try { return JSON.parse(localStorage.getItem(k) || 'null') || d; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  /* جمع عربي سليم: ١ درس، ٢ درسين، ٣–١٠ دروس، ١١+ درس */
  function word(n) { if (n === 1) return 'درس'; if (n === 2) return 'درسين'; if (n >= 3 && n <= 10) return 'دروس'; return 'درس'; }

  /* درجات الشامل من السيرفر (نفس اللي اللوحة والطالب بيقروا منه) */
  function srvUnits(u) {
    try { return (typeof window.ictServerUnitsOf === 'function') ? (window.ictServerUnitsOf(u) || {}) : {}; } catch (e) { return {}; }
  }

  /*
     بتجمّع التنبيهات من بيانات الطالب نفسه: أسئلة ناقصة، درجات جديدة،
     ومهام مفتوحة. مفيش إشعارات جاية من السيرفر.
   */
  function alerts() {
    var u = me(), s = st(), out = [];
    if (!u || !s) return out;
    var done = (s.completedLessons || []);
    var chapters = cur(), total = 0, doneN = 0;
    chapters.forEach(function (ch) {
      (ch.lessons || []).forEach(function (L) {
        total++;
        if (done.indexOf(L.id) !== -1) doneN++;
      });
    });
    var rem = Math.max(0, total - doneN);
    if (rem > 0) {
      out.push({ id: 'lessons', ver: 'v' + rem, icon: '📘', title: 'فاضلك ' + rem + ' ' + word(rem), sub: 'كمّل من المكان اللي وقفت عنده.', act: function () { try { switchTab('lessons'); } catch (e) { } } });
    }
    var su = srvUnits(u);
    var logs = (u.cx && u.cx.examLog) || u.examLog || {};
    chapters.forEach(function (ch) {
      var k = String(ch.id);
      var all = (ch.lessons || []).length > 0;
      (ch.lessons || []).forEach(function (L) { if (done.indexOf(L.id) === -1) all = false; });
      var taken = (logs[k] && !logs[k].reset) || (su[k] && num(su[k].ts));
      if (all && !taken) {
        out.push({ id: 'exam' + k, ver: 'v1', icon: '📝', title: 'شامل ' + k + ' جاهز', sub: 'خلصت دروس الفصل — جرّب الامتحان الشامل.', act: function () { try { switchTab('practice'); } catch (e) { } } });
      }
    });
    var seen = lsGet(ukey(SEEN_KEY), {});
    Object.keys(su).forEach(function (k) {
      var g = su[k]; if (!g) return;
      var ts = num(g.ts);
      if (!ts || ts <= num(seen[k])) return;
      var nm = k === 'term' ? 'شامل الترم الأول' : (k === 'final' ? 'الاختبار النهائي' : ('شامل ' + k));
      out.push({ id: 'grade' + k + ts, ver: 'v' + ts, icon: '🏅', title: 'درجتك في ' + nm + ' ظهرت', sub: (g.s != null && g.n != null) ? (g.s + ' من ' + g.n) : 'افتح نتيجتك.', act: function () { try { switchTab('practice'); } catch (e) { } } });
    });
    return out;
  }
  /* حالة «مقروء» بتتحفظ على سجل الطالب كمان (مش المتصفح بس) عشان تفضل من أي جهاز */
  function cloudOff() {
    try {
      var u = me();
      return (u && u.noticeOff && typeof u.noticeOff === 'object') ? u.noticeOff : {};
    } catch (e) { return {}; }
  }
  function saveCloudOff(off) {
    try {
      var cs = window.cloudStore, u = me();
      if (!cs || !u || !u.uid || typeof cs.doc !== 'function' || typeof cs.updateDoc !== 'function') return;
      var ref = cs.doc(cs.db, 'artifacts', cs.appId, 'public', 'data', 'students', u.uid);
      var pr = cs.updateDoc(ref, { noticeOff: off });
      if (pr && pr.catch) pr.catch(function () { });
      u.noticeOff = off;
    } catch (e) { }
  }
  function visible(list) {
    var off = lsGet(ukey(OFF_KEY), {});
    var co = cloudOff();
    Object.keys(co).forEach(function (k) { if (off[k] === undefined) off[k] = co[k]; });
    return list.filter(function (a) { return off[a.id] !== a.ver; });
  }
  function markSeen(list) {
    var u = me(), su = srvUnits(u), seen = lsGet(ukey(SEEN_KEY), {});
    list.forEach(function (a) {
      if (a.id.indexOf('grade') === 0) {
        var k = a.id.replace(/^grade/, '').replace(/\d{6,}$/, '');
        if (su[k]) seen[k] = num(su[k].ts);
      }
    });
    lsSet(ukey(SEEN_KEY), seen);
  }

  function css() {
    if (document.getElementById('ntc-style')) return;
    var s = document.createElement('style'); s.id = 'ntc-style';
    s.textContent = '#ntc-btn{position:relative;display:flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius:12px;border:1px solid #cbd5e1;background:#f8fafc;cursor:pointer;font-size:16px}' +
      '#ntc-btn:hover{background:#eef2f7}' +
      '#ntc-btn .ntc-b{position:absolute;top:-4px;left:-4px;min-width:17px;height:17px;border-radius:999px;background:#dc2626;color:#fff;font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center;padding:0 4px}' +
      '#ntc-panel{position:fixed;z-index:80;width:min(92vw,340px);max-height:70vh;overflow:auto;background:#fff;border:1px solid #e2e8f0;border-radius:16px;box-shadow:0 10px 30px rgba(15,23,42,.18);padding:10px;font-family:inherit}' +
      '#ntc-panel h4{margin:2px 4px 8px;font-size:14px;font-weight:800;color:#0f172a}' +
      '#ntc-panel .ntc-a{display:flex;gap:8px;align-items:flex-start;padding:9px;border-radius:12px;cursor:pointer}' +
      '#ntc-panel .ntc-a:hover{background:#f1f5f9}' +
      '#ntc-panel .ntc-i{font-size:16px;line-height:1.2}' +
      '#ntc-panel .ntc-t{font-size:13px;font-weight:800;color:#0f172a;line-height:1.5}' +
      '#ntc-panel .ntc-s{font-size:11px;font-weight:700;color:#64748b;line-height:1.5}' +
      '#ntc-panel .ntc-x{margin-inline-start:auto;border:0;background:transparent;color:#94a3b8;font-size:14px;cursor:pointer;padding:2px 4px}' +
      '#ntc-panel .ntc-e{font-size:12px;font-weight:700;color:#475569;padding:10px;text-align:center}' +
      'html.dark #ntc-btn{background:#1e293b;border-color:#334155}' +
      'html.dark #ntc-panel{background:#1e293b;border-color:#334155}' +
      'html.dark #ntc-panel h4,html.dark #ntc-panel .ntc-t{color:#f1f5f9}' +
      'html.dark #ntc-panel .ntc-a:hover{background:#0f172a}';
    document.head.appendChild(s);
  }

  function place() {
    if (!btn || !panel) return;
    var r = btn.getBoundingClientRect();
    var w = Math.min(window.innerWidth * 0.92, 340);
    var left = Math.max(8, Math.min(window.innerWidth - w - 8, r.right - w));
    panel.style.top = Math.round(r.bottom + 8) + 'px';
    panel.style.left = Math.round(left) + 'px';
  }
  function close() { open = false; if (panel) { panel.remove(); panel = null; } }
  function render() {
    var list = visible(alerts());
    if (badge) {
      badge.textContent = list.length ? String(list.length) : '';
      badge.style.display = list.length ? 'flex' : 'none';
    }
    if (!open) return;
    css();
    if (!panel) { panel = document.createElement('div'); panel.id = 'ntc-panel'; document.body.appendChild(panel); }
    var h = '<h4>🔔 التنبيهات</h4>' +
      (list.length ? '<button type="button" id="ntc-all" style="display:block;width:calc(100% - 8px);margin:0 4px 8px;padding:8px 10px;border-radius:10px;border:1px solid #cbd5e1;background:#f1f5f9;color:#0f172a;font-family:inherit;font-size:12px;font-weight:900;cursor:pointer">✅ تعليم الكل كمقروء</button>' : '');
    if (!list.length) h += '<div class="ntc-e">مفيش تنبيهات دلوقتي — كل حاجة تمام ✅</div>';
    list.forEach(function (a, i) {
      h += '<div class="ntc-a" data-i="' + i + '"><span class="ntc-i">' + a.icon + '</span><span><span class="ntc-t">' + esc(a.title) + '</span><br><span class="ntc-s">' + esc(a.sub) + '</span></span><button type="button" class="ntc-x" data-x="' + i + '" aria-label="إخفاء التنبيه">✕</button></div>';
    });
    panel.innerHTML = h;
    var allBtn = document.getElementById('ntc-all');
    if (allBtn) allBtn.onclick = function () {
      var off = lsGet(ukey(OFF_KEY), {});
      list.forEach(function (a) { off[a.id] = a.ver; });
      lsSet(ukey(OFF_KEY), off);
      saveCloudOff(off);
      render();
    };
    Array.prototype.forEach.call(panel.querySelectorAll('.ntc-a'), function (el) {
      el.onclick = function (ev) {
        var i = Number(el.getAttribute('data-i'));
        if (ev && ev.target && ev.target.getAttribute && ev.target.getAttribute('data-x') !== null) {
          var off = lsGet(ukey(OFF_KEY), {}); off[list[i].id] = list[i].ver; lsSet(ukey(OFF_KEY), off); saveCloudOff(off);
          render(); return;
        }
        try { list[i].act(); } catch (e) { }
        close();
      };
    });
    place();
    markSeen(list);
  }
  function toggle() {
    open = !open;
    if (!open) { close(); return; }
    render();
  }
  function mount() {
    if (btn) return true;
    var anchor = document.getElementById('header-account-btn');
    if (!anchor || !anchor.parentElement) return false;
    if (isTeacher() || !me()) return false;
    css();
    btn = document.createElement('button');
    btn.type = 'button'; btn.id = 'ntc-btn'; btn.title = 'التنبيهات'; btn.setAttribute('aria-label', 'التنبيهات');
    btn.innerHTML = '🔔<span class="ntc-b" style="display:none"></span>';
    badge = btn.querySelector('.ntc-b');
    btn.onclick = function (e) { e.stopPropagation(); toggle(); };
    anchor.parentElement.insertBefore(btn, anchor);
    document.addEventListener('click', function (e) {
      if (!open) return;
      if (panel && panel.contains(e.target)) return;
      if (btn && btn.contains(e.target)) return;
      close();
    });
    window.addEventListener('resize', place);
    window.addEventListener('scroll', function () { if (open) place(); }, true);
    return true;
  }
  function tick() {
    try {
      if (isTeacher() || !me()) { if (btn) { btn.remove(); btn = null; badge = null; } close(); return; }
      if (!mount()) return;
      render();
    } catch (e) { }
  }
  function boot() {
    var n = 0;
    var t = setInterval(function () {
      tick();
      if (btn && n > 6) { clearInterval(t); }
      if (++n > 240) clearInterval(t);
    }, 800);
    if (!timer) timer = setInterval(tick, 60000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.ictNoticesRefresh = function () { tick(); };
})();
