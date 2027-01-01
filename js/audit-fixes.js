/* إصلاحات الفحص الشامل — يناير 2027
   1) تصفير كاش درجات المعلم (__ictMarks) لما الحساب يتغير: كان الدرس بيفتح مقفول "تم تسليم الدرس"
      لو الطالب خرج ودخل بحساب تاني من غير ريفريش.
   2) مسح كاشات المعلم من المتصفح لما اللي داخل يبقى طالب (بيانات كل الطلاب ما تفضلش على جهاز مشترك).
   قراءة/تنظيف بس — مفيش أي كتابة على درجات أو بيانات طلاب. */
(function () {
  "use strict";
  if (window.__ictAuditFixes) return;
  window.__ictAuditFixes = true;
  var TEACHER_KEYS = ["ict_mr_walid_students_v1", "sg_srv_cache_v1"];
  var stamped = null;
  function isTeacherEmail(email) {
    var e = String(email || "").toLowerCase();
    return e.indexOf("teacher@") === 0 || e.indexOf("mr_walid") > -1 || e.indexOf("walid") === 0;
  }
  function clearTeacherCaches() {
    if (location.pathname.indexOf("teacher") > -1) return;
    for (var i = 0; i < TEACHER_KEYS.length; i++) {
      try { localStorage.removeItem(TEACHER_KEYS[i]); } catch (e) { }
    }
  }
  function onUser(u) {
    var uid = u && u.uid ? String(u.uid) : null;
    if (uid === stamped) return;
    stamped = uid;
    try { window.__ictMarks = { essay: {}, exam: {} }; } catch (e) { }
    if (u && !isTeacherEmail(u.email)) clearTeacherCaches();
  }
  function start() {
    var cs = window.cloudStore;
    if (!cs || !cs.auth) { setTimeout(start, 800); return; }
    try { cs.onAuthStateChanged(cs.auth, onUser); } catch (e) { }
    setInterval(function () {
      try { var c = window.cloudStore; onUser(c && c.auth ? c.auth.currentUser : null); } catch (e2) { }
    }, 1200);
    try { onUser(cs.auth.currentUser); } catch (e3) { }
  }
  start();
})();
