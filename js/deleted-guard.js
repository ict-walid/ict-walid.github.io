/* حساب محذوف: الطالب اللي المعلم مسحه ميقدرش يدخل تاني.
   العلامة بتتكتب في مستند الإعدادات (settings/terms) كحقل del_<uid> = true،
   والطلاب يقدروا يقرّوه بس مش يكتبوه (القواعد الحالية بتمنع كتابتهم). */
(function () {
  'use strict';
  function cs() { return window.cloudStore; }
  function termsRef() { var c = cs(); return c.doc(c.db, 'artifacts', c.appId, 'public', 'data', 'settings', 'terms'); }
  /*
     بيقرا علامة الحذف من مستند settings/terms: del_<uid> = true أو deleted[uid] = true.
     الطلاب بيقدروا يقرّوا المستند ده بس مش يكتبوه، فمحدش يقدر يشيل علامة الحذف بنفسه.
   */
  async function isDeleted(uid) {
    try {
      var c = cs();
      if (!c || !c.ready || !c.db || !uid) return false;
      var s = await c.getDoc(termsRef());
      if (!s || !s.exists()) return false;
      var d = s.data() || {};
      if (d.deleted && d.deleted[String(uid)] === true) return true;
      if (Object.prototype.hasOwnProperty.call(d, 'del_' + String(uid))) return true;
      return false;
    } catch (e) { return false; }
  }
  /*
     بتتكتب وقت الحذف من لوحة المعلم: بنسجّل العلامة الأول وبعدها الحذف الأصلي بيكمل.
     كده الحساب المحذوف مايقدرش يرجع يدخل لو الطالب لسه معاه الباسورد.
   */
  async function markDeleted(uid) {
    try { await cs().updateDoc(termsRef(), { ['del_' + String(uid)]: true }); return true; }
    catch (e) { return false; }
  }
  function tell() {
    try {
      if (typeof showAuthFeedback === 'function') {
        showAuthFeedback('هذا الحساب تم حذفه. لو حصل خطأ كلم مستر وليد.');
        return;
      }
    } catch (e) {}
    try { alert('هذا الحساب تم حذفه. لو حصل خطأ كلم مستر وليد.'); } catch (e) {}
  }
  async function kick() {
    try { await cs().signOut(cs().auth); } catch (e) {}
    tell();
  }
  function boot() {
    var c = cs();
    if (!c || !c.ready || !c.auth || !c.onAuthStateChanged) { setTimeout(boot, 700); return; }
    try {
      c.onAuthStateChanged(c.auth, async function (user) {
        if (!user) return;
        var email = String(user.email || '').toLowerCase();
        if (email === 'teacher@ict-walid.app') return;
        if (await isDeleted(user.uid)) await kick();
      });
    } catch (e) {}
    /* زر «حذف الحساب» في لوحة المعلم: نسجّل العلامة الأول، وبعدين نكمل الحذف الأصلي */
    try {
      /*
         بنلفّ دالة الحذف الأصلية بدل ما نعدّلها: نسجّل العلامة ثم ننادي الأصلية.
         لو دوّرت على سبب حذف حساب ومفيش أثر، شوف هنا.
       */
      var orig = window.deleteStudentAccount;
      if (typeof orig === 'function' && !orig.__dgWrapped) {
        var wrapped = async function (uid) {
          if (uid) await markDeleted(uid);
          return orig.apply(this, arguments);
        };
        wrapped.__dgWrapped = true;
        window.deleteStudentAccount = wrapped;
      }
    } catch (e) {}
  }
  boot();
})();


/* إيقاف مؤقت لحساب طالب — المعلم يوقف دخول الطالب من غير ما يمسح بياناته أو درجاته.
   العلامة بتتكتب في مستند الإعدادات (settings/terms) باسم susp_<uid> = true،
   و«تفعيل» بيخليها false (قابلة للترجيع في أي وقت).
   الطلاب بيقروا المستند ده بس مش بيكتبوه (نفس قاعدة del_) — فمحدش يشيل الإيقاف بنفسه. */
(function () {
  'use strict';
  if (window.__ictSuspLoaded) return;
  window.__ictSuspLoaded = true;

  var CACHE = {}, READY = false, LAST = 0, FRESH = {};

  function cs() { return window.cloudStore; }
  function ok() { var c = cs(); return !!(c && c.ready && c.db && c.doc); }
  function termsRef() { var c = cs(); return c.doc(c.db, 'artifacts', c.appId, 'public', 'data', 'settings', 'terms'); }

  /* حالة الطلب من الكاش اللي اللوحة بتقراه */
  window.ictSuspIs = function (uid) { return !!CACHE[String(uid || '')]; };

  var P = null;
  function load() {
    if (P) return P;
    if (!ok()) return Promise.resolve();
    P = (async function () {
    try {
      var s = await cs().getDoc(termsRef());
      var d = (s && s.exists()) ? (s.data() || {}) : {};
      var next = {};
      Object.keys(d).forEach(function (k) {
        if (k.indexOf('susp_') === 0 && d[k] === true) next[k.slice(5)] = true;
      });
      try {
        var m = d.susp || {};
        Object.keys(m).forEach(function (k) { if (m[k] === true) next[k] = true; });
      } catch (e2) { }
      CACHE = next; READY = true; LAST = Date.now();
      try { if (typeof renderTeacherDashboard === 'function') renderTeacherDashboard(); } catch (e3) { }
    } catch (e) { }
    })();
    P = P.then(function () { P = null; }, function () { P = null; });
    return P;
  }

  var SMSG = 'حسابك موقوف مؤقتًا. كلم مستر وليد محمود على 01225632200.';
  function showSuspMsg() {
    /* بانر ثابت فوق الصفحة — بيظهر كمان بعد الـreload */
    try {
      var bn0 = document.getElementById('ict-susp-banner');
      if (!bn0) {
        bn0 = document.createElement('div'); bn0.id = 'ict-susp-banner'; bn0.dir = 'rtl';
        bn0.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:99999;background:#b91c1c;color:#fff;padding:14px 16px;font:700 15px/1.6 system-ui,sans-serif;text-align:center;box-shadow:0 2px 10px rgba(0,0,0,.25)';
        bn0.textContent = SMSG; document.body.appendChild(bn0);
      }
    } catch (eB0) { }
    /* __ictHideMain: نخفي محتوى الصفحة فورًا عشان الطالب الموقوف ميشوفش المنصة تحت البانر */
    try { var mn0 = document.querySelector('main'); if (mn0) mn0.style.display = 'none'; } catch (eH0) { }
    try {
      if (typeof showAuthFeedback === 'function') { showAuthFeedback(SMSG); return true; }
    } catch (e) { }
    try {
      var el = document.getElementById('login-feedback');
      if (el) { el.textContent = SMSG; el.classList.remove('hidden'); return true; }
    } catch (e2) { }
    return false;
  }
  function tell(skipReload) {
    try { sessionStorage.setItem('ictSuspMsg', '1'); } catch (e0) { }
    /* بانر واضح للطالب الموقوف */
    try {
      var bn = document.getElementById('ict-susp-banner');
      if (!bn) {
        bn = document.createElement('div'); bn.id = 'ict-susp-banner'; bn.dir = 'rtl';
        bn.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:99999;background:#b91c1c;color:#fff;padding:14px 16px;font:700 15px/1.6 system-ui,sans-serif;text-align:center;box-shadow:0 2px 10px rgba(0,0,0,.25)';
        bn.textContent = SMSG; document.body.appendChild(bn);
      }
    } catch (eB) { }
    showSuspMsg();
    try { alert(SMSG); } catch (e2) { }
    if (!skipReload) { try { setTimeout(function () { location.reload(); }, 600); } catch (e3) { } }
  }
  async function kick() {
    var onLogin = false;
    try { var pw = document.getElementById('login-password'); onLogin = !!(pw && pw.offsetParent !== null); } catch (e0) { }
    try { await cs().signOut(cs().auth); } catch (e) { }
    tell(onLogin);
  }
  async function checkUser(user) {
    if (!user) return;
    var email = String(user.email || '').toLowerCase();
    if (email === 'teacher@ict-walid.app') return;
    /* قراءة مباشرة وطازجة لكل مرة — fail-open لو القراءة فشلت */
    var suspended = false, okRead = false;
    try {
      var s0 = await (cs().getDocFromServer ? cs().getDocFromServer(termsRef()) : cs().getDoc(termsRef()));
      var d0 = (s0 && s0.exists()) ? (s0.data() || {}) : {};
      suspended = (d0['susp_' + user.uid] === true);
      okRead = true;
    } catch (eR) { okRead = false; }
    if (okRead && suspended) await kick();
  }
  /* بيستخدمه زرار «إيقاف مؤقت / تفعيل» في لوحة المعلم */
  window.ictSuspendToggle = async function (uid, name) {
    uid = String(uid || '');
    if (!uid) return;
    if (!ok()) { alert('الاتصال بالسحابة مش جاهز. حدّث الصفحة وجرب تاني.'); return; }
    var on = !window.ictSuspIs(uid);
    /* الإيقاف بيقفل دخول الطالب، فبنأكد بالاسم قبل التنفيذ (التفعيل مش محتاج تأكيد) */
    if (on) {
      var nm = String(name || '').trim();
      if (!nm) { try { var st0 = (window.studentsRegistry || {})[uid]; nm = (st0 && (st0.fullName || st0.username)) || ''; } catch (e0) { } }
      if (!window.confirm('متأكد إنك عايز توقف حساب ' + (nm || 'الطالب ده') + '؟\nالطالب مش هيقدر يدخل لحد ما تفعّله تاني.')) return;
    }
    var payload = {};
    payload['susp_' + uid] = on;
    try { await cs().updateDoc(termsRef(), payload); }
    catch (e) { alert('تعذر تغيير حالة الحساب. تأكد من الاتصال وحاول تاني.'); return; }
    if (on) CACHE[uid] = true; else delete CACHE[uid];
    try { if (typeof renderTeacherDashboard === 'function') renderTeacherDashboard(); } catch (e2) { }
  };

  function boot() {
    var c = cs();
    if (!c || !c.ready || !c.auth || !c.onAuthStateChanged) { setTimeout(boot, 700); return; }
    try {
      if (sessionStorage.getItem('ictSuspMsg') === '1') {
        sessionStorage.removeItem('ictSuspMsg');
        setTimeout(showSuspMsg, 800);
        setTimeout(showSuspMsg, 2000);
      }
    } catch (e0) { }
    load();
    try {
      c.onAuthStateChanged(c.auth, function (u) {
        if (u) { window.__ictSuspSawUser = true; checkUser(u); return; }
        try {
          var pw2 = document.getElementById('login-password');
          var onLogin2 = !!(pw2 && pw2.offsetParent !== null);
          if (window.__ictSuspSawUser && !onLogin2) { location.reload(); }
        } catch (e4) { }
      });
    } catch (e) { }
    /* الطالب اللي جلسه مفتوحة: بنراجع كل 3 دقايق وعند الرجوع للتاب */
    setInterval(function () { try { var cu = cs().auth && cs().auth.currentUser; if (cu) checkUser(cu); } catch (e) { } }, 180000);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) return;
      try { var cu = cs().auth && cs().auth.currentUser; if (cu) checkUser(cu); } catch (e) { }
    });
  }
  boot();
})();
