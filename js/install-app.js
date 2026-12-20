/* =====================================================================
   زر «ثبّت المنصة على الشاشة» (PWA)
   ---------------------------------------------------------------------
   المنصة ليها manifest وأيقونات و service worker من قبل، والملف ده بيحوّل
   ده لزر ظاهر:
   • على أندرويد/كروم: زر بيستخدم نافذة التثبيت الرسمية (beforeinstallprompt).
   • على آيفون/سفاري: مفيش نافذة تثبيت، فبيظهر شرح «مشاركة ← إضافة إلى
     الشاشة الرئيسية».
   • لو المنصة متثبتة أصلًا (بتفتح من الشاشة) الكارت مش بيظهر.
   الكارت بيتشال بزرار ✕ ويفضل مخفي ٣٠ يوم.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__installAppLoaded) return; window.__installAppLoaded = true;

  var HIDE_KEY = 'ict_install_hide_v1';
  var deferred = null, shown = false;

  function standalone() {
    try {
      if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return true;
      if (window.navigator.standalone === true) return true;
    } catch (e) { }
    return false;
  }
  function hidden() {
    try { return Number(localStorage.getItem(HIDE_KEY) || 0) > Date.now(); } catch (e) { return false; }
  }
  function isIOS() {
    var ua = navigator.userAgent || '';
    return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  function isMobile() {
    try { return (window.matchMedia && window.matchMedia('(max-width: 900px)').matches) || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || ''); } catch (e) { return false; }
  }

  function css() {
    if (document.getElementById('inst-style')) return;
    var s = document.createElement('style'); s.id = 'inst-style';
    s.textContent = '#inst-card{background:#fff;border:1px solid #e2e8f0;border-radius:18px;padding:14px 16px;box-shadow:0 1px 2px rgba(0,0,0,.04);display:flex;gap:12px;align-items:center;flex-wrap:wrap}' +
      '#inst-card .inst-ic{font-size:22px}' +
      '#inst-card .inst-tx{flex:1 1 200px;min-width:0}' +
      '#inst-card .inst-t{font-size:14px;font-weight:800;color:#0f172a;line-height:1.6}' +
      '#inst-card .inst-s{font-size:12px;font-weight:700;color:#64748b;line-height:1.7;margin-top:2px}' +
      '#inst-card .inst-go{border:0;background:#1d4ed8;color:#fff;font-weight:800;font-size:13px;padding:10px 18px;border-radius:12px;cursor:pointer}' +
      '#inst-card .inst-x{border:0;background:transparent;color:#94a3b8;font-size:15px;cursor:pointer;padding:4px 6px;margin-inline-start:auto}' +
      'html.dark #inst-card{background:#1e293b;border-color:#334155}html.dark #inst-card .inst-t{color:#f1f5f9}html.dark #inst-card .inst-s{color:#cbd5e1}';
    document.head.appendChild(s);
  }
  function host() {
    var home = document.getElementById('section-home');
    if (!home) return null;
    return home;
  }
  function paint() {
    if (standalone() || hidden()) { var old = document.getElementById('inst-card'); if (old) old.remove(); return; }
    var h = host(); if (!h) return;
    var ios = isIOS();
    if (!deferred && !ios && !isMobile()) return;   /* على الكمبيوتر بنظهر بس لو المتصفح بيسمح بالتثبيت */
    css();
    var c = document.getElementById('inst-card');
    if (!c) {
      c = document.createElement('div'); c.id = 'inst-card';
      var first = h.firstElementChild;
      if (first && first.parentElement === h) h.insertBefore(c, first.nextSibling); else h.insertBefore(c, h.firstChild);
    }
    var sub = ios ? 'من سفاري: اضغط زر المشاركة ⬆️ ← «إضافة إلى الشاشة الرئيسية».' : (deferred ? 'هتفتح من غير شريط المتصفح، وأسرع في الفتح.' : 'من قائمة المتصفح: «إضافة إلى الشاشة الرئيسية».');
    c.innerHTML = '<span class="inst-ic">📲</span><div class="inst-tx"><div class="inst-t">ثبّت المنصة على شاشتك</div><div class="inst-s">' + sub + '</div></div>' +
      (deferred ? '<button type="button" class="inst-go" id="inst-go">ثبّت المنصة</button>' : '') +
      '<button type="button" class="inst-x" id="inst-x" aria-label="إخفاء">✕</button>';
    var go = c.querySelector('#inst-go');
    if (go) go.onclick = function () {
      if (!deferred) return;
      var p = deferred; deferred = null;
      try { p.prompt(); } catch (e) { }
      try { p.userChoice.then(function () { paint(); }); } catch (e) { paint(); }
    };
    var x = c.querySelector('#inst-x');
    if (x) x.onclick = function () {
      try { localStorage.setItem(HIDE_KEY, String(Date.now() + 30 * 24 * 3600 * 1000)); } catch (e) { }
      c.remove();
    };
  }
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    try { paint(); } catch (err) { }
  });
  window.addEventListener('appinstalled', function () {
    deferred = null;
    try { localStorage.setItem(HIDE_KEY, String(Date.now() + 365 * 24 * 3600 * 1000)); } catch (e) { }
    var c = document.getElementById('inst-card'); if (c) c.remove();
  });
  function boot() {
    var n = 0;
    var t = setInterval(function () {
      if (document.getElementById('section-home')) { clearInterval(t); try { paint(); } catch (e) { } return; }
      if (++n > 60) clearInterval(t);
    }, 700);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.ictInstallRefresh = function () { try { paint(); } catch (e) { } };
})();
