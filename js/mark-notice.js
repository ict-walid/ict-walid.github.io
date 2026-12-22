/* تنبيه للطالب لما المعلم يصحح سؤاله المقالي أو يعدّل درجته.
   بيقرأ مستند الطالب نفسه مرة واحدة عند الفتح، وبيظهر شريط صغير يقدر يقفله.
   بيشتغل في القسمين، وبألوان كل قسم: أزرق في المنهج الأساسي، وتركواز في تالتة إعدادي.
   لو مفيش تنبيه أو القراءة اترفضت، مفيش أي حاجة بتظهر. */
(function () {
  'use strict';
  if (window.__markNoticeLoaded) return;
  window.__markNoticeLoaded = true;

  /*
     SEEN = مفتاح localStorage لآخر تنبيه الطالب شافه (عشان مايتكررش)،
     lastCheck = آخر مرة سألنا قاعدة البيانات، el = شريط التنبيه نفسه.
   */
  var SEEN = 'ict_mark_notice_seen', lastCheck = 0, el = null;

  function inPrep3() { try { return /^#prep3/.test(location.hash || ''); } catch (e) { return false; } }
  function me() {
    /* الهوية من جلسة فايربيز نفسها: appState جوّه ملف التطبيق ومش متاح هنا،
       فكان التنبيه مبيظهرش لحد. بنستثني حساب المعلم وحساب المعاينة. */
    try {
      var c = window.cloudStore;
      var u = c && c.auth && c.auth.currentUser;
      if (!u || !u.uid) return null;
      var em = String(u.email || '').toLowerCase();
      if (em === 'teacher@ict-walid.app') return null;
      if (em === 'mr_walid_preview') return null;
      return { uid: u.uid, username: em };
    } catch (e) { return null; }
  }
  function lessonTitle(lid) {
    try {
      if (inPrep3()) {
        var p3 = (window.PREP3 && window.PREP3.lessons) || [];
        for (var i = 0; i < p3.length; i++) {
          if (p3[i] && p3[i].id === lid) return 'الدرس ' + p3[i].no + ': ' + p3[i].title;
        }
        return '';
      }
      var out = lid;
      (CURRICULUM_DATA || []).forEach(function (ch) {
        (ch.lessons || []).forEach(function (l) { if (l.id === lid) out = l.title; });
      });
      return out;
    } catch (e) { return lid; }
  }
  function seenAt() { try { return Number(localStorage.getItem(SEEN) || 0); } catch (e) { return 0; } }

  function hide() { if (el) el.style.display = 'none'; }

  /*
     بتعرض التنبيه من حقل markNotice في وثيقة الطالب: نوعه L (تصحيح سؤال في درس)
     أو حاجة تانية (تعديل درجة في الشامل). التنبيه الأقدم من أسبوع بيتجاهل بصمت.
   */
  function show(n) {
    /* وضع المعلم مش طالب: ممنوع تنبيه درجات طالب يظهر جوه جلسة المعلم */
    try { if (window.appState && appState.isTeacherMode) return; } catch (e) {}
    /* لوحة المعلم مفتوحة = جلسة معلم: ممنوع شريط إشعار طالب فوق اللوحة */
    try { var dsh = document.getElementById('section-teacher-dashboard'); if (dsh && !dsh.classList.contains('hidden') && dsh.offsetParent !== null) return; } catch (e) {}
    if (!n || !n.t || n.t <= seenAt()) return;
    if (Date.now() - Number(n.t) > 7 * 24 * 3600 * 1000) return; /* أقدم من أسبوع: بيتجاهل بصمت */
    var p3 = inPrep3();
    var bg = p3 ? '#0d9488' : '#1d4ed8', fg = p3 ? '#ecfdf5' : '#eff6ff', btnBg = p3 ? '#ecfdf5' : '#eff6ff', btnFg = p3 ? '#115e59' : '#1e3a8a';
    if (!el) {
      el = document.createElement('div');
      el.id = 'mark-notice';
      el.style.cssText = 'position:fixed;left:12px;right:12px;top:12px;z-index:2147482100;display:none;' +
        'padding:11px 14px;border-radius:14px;font-family:Cairo,system-ui,sans-serif;font-size:13px;font-weight:800;' +
        'line-height:1.8;box-shadow:0 10px 26px rgba(15,23,42,.22);text-align:right;direction:rtl';
      document.body.appendChild(el);
    }
    el.style.background = bg;
    el.style.color = fg;
    var txt;
    if (n.kind === 'L') {
      var lt = lessonTitle(n.lesson || '');
      txt = '✍️ المعلم صحح سؤالك المقالي' + (lt ? ' في ' + lt : '') +
        (n.cleared ? ' ومسح الدرجة اللي كان كاتبها.' : (typeof n.val === 'number' ? ' وحط لك ' + n.val + ' من 100.' : '.'));
    } else {
      txt = '✍️ المعلم عدّل درجة سؤال مقالي في الامتحان الشامل' +
        (n.cleared ? ' ومسح التعديل.' : (typeof n.val === 'number' ? '، الدرجة بقت ' + n.val + '.' : '.'));
    }
    el.innerHTML = '<div style="display:flex;align-items:flex-start;gap:10px;justify-content:space-between">' +
      '<div style="flex:1">' + txt + '</div>' +
      '<button type="button" id="mark-notice-ok" style="flex:none;padding:5px 12px;border-radius:999px;border:0;background:' + btnBg + ';color:' + btnFg + ';font-weight:800;font-family:inherit;font-size:12px;cursor:pointer">تمام</button>' +
      '</div>';
    el.style.display = 'block';
    var b = document.getElementById('mark-notice-ok');
    if (b) b.onclick = function () { try { localStorage.setItem(SEEN, String(n.t)); } catch (e) {} hide(); };
  }

  /*
     بتقرا وثيقة الطالب مرة كل دقيقة (أو فورًا لما force) وبتشوف فيه تنبيه جديد ولا لأ.
     حساب المعلم وحساب المعاينة مستثنيين.
   */
  function check(force) {
    try { if (window.appState && appState.isTeacherMode) { hide(); return; } } catch (e) {}
    var u = me(); if (!u) return;
    var now = Date.now();
    if (!force && now - lastCheck < 60000) return;
    lastCheck = now;
    var c = window.cloudStore;
    if (!c || !c.ready || !c.db || !c.getDoc) return;
    try {
      c.getDoc(c.doc(c.db, 'artifacts', c.appId, 'public', 'data', 'students', String(u.uid))).then(function (snap) {
        if (!snap || !snap.exists()) return;
        var d = snap.data() || {};
        show(d.markNotice);
      }).catch(function () {});
    } catch (e) {}
  }

  function boot() { setTimeout(function () { check(true); }, 2500); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) check(false); });
  window.addEventListener('hashchange', function () { hide(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
