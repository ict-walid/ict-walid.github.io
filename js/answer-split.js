/* فصل إجابات الاختيار من متعدد عن المقالي في حساب الطالب:
   - اختيارات الموضوعي (أرقام) تتحفظ في assessData/picks، وبعد الحفظ ماتتغيّرش ولا تتمسح (القفل بقاعدة Firebase).
   - المقالي وحالة الامتحانات (نصوص) تتحفظ في assessData/drafts وتفضل قابلة للتعديل.
   الملف ده بيغيّر مكان الحفظ في السحابة بس، ومايلمسش شكل الصفحة. */
(function () {
  'use strict';
  if (window.__asLoaded) return; window.__asLoaded = true;

  var cloudPicks = null, cloudUid = null, lastDrafts = '', busy = false, again = false;

  function cs() {
    var c = window.cloudStore;
    return (c && c.ready && c.db && c.auth && c.auth.currentUser) ? c : null;
  }
  function ref(c, uid, name) {
    return c.doc(c.db, 'artifacts', c.appId, 'public', 'data', 'students', uid, 'assessData', name);
  }
  /*
     بنفصل إجابات الطالب لنوعين:
     - أرقام (اختيار من متعدد) ⇒ تتحفظ في picks وممنوع تتغيّر بعد الحفظ.
     - نصوص (مقالي وحالة الامتحانات) ⇒ تتحفظ في drafts ومسموح تتعدّل.
     ده اللي بيخلي الطالب مايقدرش يغيّر اختياره بعد ما يتحفظ.
   */
  function split(all) {
    var nums = {}, strs = {};
    Object.keys(all || {}).forEach(function (k) {
      var v = all[k];
      if (typeof v === 'number') nums[k] = v; else if (v !== undefined && v !== null) strs[k] = v;
    });
    return { nums: nums, strs: strs };
  }

  /*
     بيقرا إجابات الطالب الحالية، ويقسّمها، ويرفع الجزء اللي اتغيّر بس للسحابة.
     بيتخطى حساب المعاينة mr_walid_preview وحساب المعلم عشان مايتكتبش عليهم حاجة.
   */
  function run() {
    var c = cs(), u = (typeof appState !== 'undefined') ? appState.currentUser : null;
    if (!(c && u && u.uid) || u.username === 'mr_walid_preview' || appState.isTeacherMode) return Promise.resolve();
    if (cloudUid !== u.uid) { cloudUid = u.uid; cloudPicks = null; lastDrafts = ''; }
    var p = split(appState.solvedAssess);
    var load = cloudPicks ? Promise.resolve() : c.getDoc(ref(c, u.uid, 'picks')).then(function (snap) {
      cloudPicks = Object.assign({}, snap.exists() ? ((snap.data() && snap.data().picks) || {}) : {});
      cloudPicks.__exists = snap.exists();
    });
    return load.then(function () {
      var exists = cloudPicks.__exists, base = {};
      Object.keys(cloudPicks).forEach(function (k) { if (k !== '__exists') base[k] = cloudPicks[k]; });
      var merged = Object.assign({}, p.nums, base), added = Object.keys(merged).length !== Object.keys(base).length;
      var jobs = [];
      if (added) {
        jobs.push(c.setDoc(ref(c, u.uid, 'picks'), { picks: merged, updatedAt: Date.now() }).then(function () {
          cloudPicks = Object.assign({ __exists: true }, merged);
        }));
      }
      var ds = JSON.stringify(p.strs);
      if (ds !== lastDrafts && Object.keys(p.strs).length) {
        jobs.push(c.setDoc(ref(c, u.uid, 'drafts'), { drafts: p.strs, updatedAt: Date.now() }).then(function () { lastDrafts = ds; }));
      }
      return Promise.all(jobs);
    }).catch(function (e) { window.__asErr = String(e && (e.message || e.code) || e); });
  }

  /*
     دي النسخة اللي التطبيق بينادي عليها بدل الحفظ القديم (window.persistAssessCloud).
     فيها قفل بسيط: لو الحفظ شغال والطلب جاله تاني، بينفّذه مرة كمان بعد ما يخلص.
   */
  function persistSplit() {
    if (busy) { again = true; return; }
    busy = true;
    run().then(function () { busy = false; if (again) { again = false; persistSplit(); } });
  }
  window.persistAssessCloud = persistSplit;

  function jsonT(v) { try { var o = JSON.parse(v); return (o && typeof o === 'object' && o.t) ? o.t : null; } catch (e) { return null; } }
  /*
     بنلفّ دالة الدمج القديمة: نستدعيها زي ما هي، وبعدها نقرا picks و drafts من السحابة
     وندمجهم في ذاكرة الصفحة. الأحدث بس هو اللي بيكسب، فالطالب اللي فتح من جهاز تاني
     مش بيرجع لإجابة أقدم.
   */
  var prevMerge = window.mergeCloudAssess;
  window.mergeCloudAssess = function (uid) {
    var r = typeof prevMerge === 'function' ? prevMerge.apply(this, arguments) : undefined;
    try {
      var c = window.cloudStore;
      if (!(c && c.ready && c.db && uid) || (appState.currentUser && appState.currentUser.username === 'mr_walid_preview')) return r;
      Promise.all([c.getDoc(ref(c, uid, 'picks')), c.getDoc(ref(c, uid, 'drafts'))]).then(function (s) {
        var picks = s[0].exists() ? ((s[0].data() && s[0].data().picks) || {}) : {};
        var drafts = s[1].exists() ? ((s[1].data() && s[1].data().drafts) || {}) : {};
        var a = (appState.solvedAssess = appState.solvedAssess || {}), ch = false;
        Object.keys(picks).forEach(function (k) {
          if (typeof picks[k] === 'number' && a[k] !== picks[k]) { a[k] = picks[k]; ch = true; }
        });
        Object.keys(drafts).forEach(function (k) {
          var cv = drafts[k], lv = a[k];
          if (lv === undefined || lv === '') { a[k] = cv; ch = true; return; }
          var ct = jsonT(cv), lt = jsonT(lv);
          if (ct !== null && (lt === null || lt < ct)) { a[k] = cv; ch = true; }
        });
        if (ch) {
          try { persistAssessLocal(); } catch (e) {}
          try { if (appState.activeTab === 'lessons') renderLessonExplorer(); } catch (e) {}
          try { if (window.lessonGateSync) lessonGateSync(); } catch (e) {}
        }
      }).catch(function () {});
    } catch (e) {}
    return r;
  };
})();
