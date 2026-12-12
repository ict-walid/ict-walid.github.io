/* حساب محذوف: الطالب اللي المعلم مسحه ميقدرش يدخل تاني.
   العلامة بتتكتب في مستند الإعدادات (settings/terms) كحقل del_<uid> = true،
   والطلاب يقدروا يقرّوه بس مش يكتبوه (القواعد الحالية بتمنع كتابتهم). */
(function () {
  'use strict';
  function cs() { return window.cloudStore; }
  function termsRef() { var c = cs(); return c.doc(c.db, 'artifacts', c.appId, 'public', 'data', 'settings', 'terms'); }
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
