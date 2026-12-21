/* =====================================================================
   حالة الترم التاني في لوحة المعلم — تظهر من أول دخول
   ---------------------------------------------------------------------
   المشكلة: كارت «الترم التاني» في اللوحة كان بيفضل «...» لحد ما المعلم
   يعمل تحديث للصفحة، لأن نص الحالة بيتملي لما مستمع قاعدة البيانات يرد،
   ولو ده اتأخر (أو اشتغل قبل ما الكارت يتزرع) الكارت بيفضل فاضي.
   الحل: الملف ده بيقرا الحالة بنفسه أول ما اللوحة تظهر ويحدّث النص والزرار
   (مفتوح/مقفول) — وبيقف يشتغل أول ما النص يبقى صح.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__term2StateLoaded) return;
  window.__term2StateLoaded = true;

  function dashVisible() {
    var d = document.getElementById('section-teacher-dashboard');
    return !!(d && !d.classList.contains('hidden'));
  }
  function pending() {
    var st = document.getElementById('td-term2-status');
    if (!st) return false;
    var t = String(st.textContent || '').trim();
    return t === '' || t === '...' || t === '…';
  }
  /*
     بتكتب نص الحالة في الكارت: «مفتوح للطلاب 🟢» أو «مقفول 🔒»، وبتغيّر نص الزر ولونه.
     وبتحدّث appState.term2Open عشان باقي الصفحة تعرف الحالة.
   */
  function apply(open) {
    var st = document.getElementById('td-term2-status');
    if (st) st.textContent = open ? 'مفتوح للطلاب 🟢' : 'مقفول 🔒';
    var tb = document.getElementById('td-term2-btn');
    if (tb) {
      tb.textContent = open ? 'قفل الترم التاني' : 'فتح الترم التاني';
      tb.className = 'px-4 py-2.5 rounded-xl text-white font-extrabold text-xs sm:text-sm transition ' + (open ? 'bg-rose-600 hover:bg-rose-700' : 'bg-teal-600 hover:bg-teal-700');
    }
    try { if (window.appState) appState.term2Open = open; } catch (e) { }
  }
  var busy = false, tries = 0;
  /*
     بتقرا settings/terms من Firestore مرة واحدة لحد ما النص يبقى صح (بحد أقصى 40 محاولة).
     لو القاعدة رفضت القراءة، الكارت بيفضل زي ما هو من غير أي رسالة خطأ للطالب.
   */
  function sync() {
    if (busy || tries > 40) return;
    if (!dashVisible() || !pending()) return;
    var cs = window.cloudStore;
    if (!cs || !cs.ready || !cs.db) return;
    busy = true; tries++;
    var ref;
    try { ref = cs.doc(cs.db, 'artifacts', cs.appId, 'public', 'data', 'settings', 'terms'); } catch (e) { busy = false; return; }
    cs.getDoc(ref).then(function (snap) {
      busy = false;
      var open = !!(snap && snap.exists && snap.exists() && (snap.data() || {}).term2Open === true);
      apply(open);
    }, function () { busy = false; });
  }
  /*
     كل 1.2 ثانية بنحاول نتأكد إن الحالة ظاهرة. الفاصل ده مضبوط عشان مايعملش
     طلبات كتير على قاعدة البيانات، وفي نفس الوقت يلحق أول ثانيتين من فتح اللوحة.
   */
  setInterval(sync, 1200);
})();
