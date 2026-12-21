/* =====================================================================
   المنصة تذاكر بدون نت — للطالب
   ---------------------------------------------------------------------
   إيه اللي بيحصل هنا:
   1) شرح الدروس (اللي جاي من قاعدة البيانات) بيتخزن على جهاز الطالب أول ما
      يفتحه وهو متصل. لو النت قطع بعد كده، الدرس بيفتح ويذاكر عادي.
   2) بانر واضح فوق: «شغال أوفلاين» + إن الإجابات بتتحفظ على الجهاز وهتترفع
      لوحدها أول ما النت يرجع. ولما يرجع: «رجع الاتصال — بنرفع اللي محفوظ».
   3) أي تسليم (درس / شامل / نهائي) بيتحاول يروح للسيرفر، ولو النت مقطوع
      بيتخزن في طابور على الجهاز، ويتعاد إرساله لوحده أول ما الاتصال يرجع —
      فمش محتاج الطالب يفتكر يضغط «تسليم» تاني.
   ملاحظة صريحة: ملفات الـ PDF والفيديوهات مش بتتخزن أوفلاين (حجمها كبير)،
   وده مكتوب في البانر.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__offlineStudyLoaded) return;
  window.__offlineStudyLoaded = true;

  var CURR_KEY = 'ict_offline_curriculum_v1';
  var QUEUE_KEY = 'ict_offline_queue_v1';
  /*
     الأوامر اللي بتتراكم وقت انقطاع النت وتتبعت لما يرجع (حل درس، تسليم امتحان...).
     لو ضفت أمر جديد بيتبعت للسيرفر، ضيفه هنا عشان مايضيعش أوفلاين.
   */
  var QUEUE_ACTIONS = { lesson: 1, exam2: 1, examfinal: 1 };
  var bar = null, barTimer = null, replaying = false;

  function readJSON(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function writeJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }

  /* ---------- ١) تخزين شرح الدروس ---------- */
  function wrapCurriculumDoc() {
    var cs = window.cloudStore;
    if (!cs || !cs.getDoc || cs.__osWrapped) return false;
    var orig = cs.getDoc;
    cs.getDoc = function (ref) {
      var res;
      try { res = orig.apply(cs, arguments); } catch (e) { res = Promise.reject(e); }
      var path = '';
      try { path = String(ref && ref.path ? ref.path : ''); } catch (e2) { path = ''; }
      if (path.indexOf('term2content/curriculum') < 0) return res;
      return res.then(function (snap) {
        try {
          if (snap && snap.exists && snap.exists()) {
            var raw = (snap.data() || {}).json || '';
            if (raw && raw.length > 1000) writeJSON(CURR_KEY, { t: Date.now(), json: raw });
          }
        } catch (e3) { }
        return snap;
      }, function (err) {
        /* النت قطع أو الطلب فشل: بنرجّع النسخة المحفوظة على الجهاز لو موجودة */
        var c = readJSON(CURR_KEY);
        if (c && c.json) {
          return {
            exists: function () { return true; },
            data: function () { return { json: c.json, offline: true }; },
            __offline: true
          };
        }
        throw err;
      });
    };
    try { cs.__osWrapped = true; } catch (e4) { }
    return true;
  }

  /* ---------- ٢) البانر ---------- */
  function bannerEl() {
    if (bar) return bar;
    bar = document.createElement('div');
    bar.id = 'offline-study-bar';
    bar.setAttribute('role', 'status');
    bar.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:2147482500;display:none;' +
      'padding:9px 14px;font-family:Cairo,system-ui,sans-serif;font-size:12.5px;font-weight:800;line-height:1.7;' +
      'text-align:center;direction:rtl;box-shadow:0 4px 14px rgba(15,23,42,.18)';
    document.body.appendChild(bar);
    return bar;
  }
  function show(kind, msg) {
    var b = bannerEl();
    clearTimeout(barTimer);
    if (kind === 'off') {
      b.style.background = '#7c2d12';
      b.style.color = '#fff7ed';
      b.textContent = msg || '📴 شغال أوفلاين — الدروس اللي فتحتها قبل كده متاحة للمذاكرة. إجاباتك بتتحفظ على جهازك وهنرفعها لوحدنا أول ما النت يرجع. (ملفات الـ PDF والفيديوهات محتاجة نت.)';
      b.style.display = 'block';
    } else if (kind === 'back') {
      b.style.background = '#065f46';
      b.style.color = '#ecfdf5';
      b.textContent = msg || '✓ رجع الاتصال — بنرفع اللي محفوظ على جهازك…';
      b.style.display = 'block';
      barTimer = setTimeout(hide, 8000);
    } else hide();
  }
  function hide() { if (bar) bar.style.display = 'none'; }

  /* ---------- ٣) طابور التسليم ---------- */
  function queue() { var q = readJSON(QUEUE_KEY); return Array.isArray(q) ? q : []; }
  function queueSave(q) { writeJSON(QUEUE_KEY, q.slice(-12)); }
  function queuePush(body) {
    var q = queue();
    var key = String(body.action) + '|' + JSON.stringify(body.u || body.lesson || body.picks || body.texts || '');
    for (var i = 0; i < q.length; i++) { if (q[i].key === key) return; }
    q.push({ key: key, body: body, t: Date.now() });
    queueSave(q);
  }
  function wrapFetch() {
    if (window.__osFetchWrapped || typeof window.fetch !== 'function') return;
    window.__osFetchWrapped = true;
    var orig = window.fetch.bind(window);
    window.fetch = function (input, init) {
      var url = (typeof input === 'string') ? input : String((input && input.url) || '');
      var srv = String(window.SERVER_URL || '').replace(/\/+$/, '');
      var isSrv = !!srv && url.indexOf(srv) === 0;
      var p = orig(input, init);
      if (!isSrv || !init || !init.body || typeof init.body !== 'string') return p;
      return p.catch(function (err) {
        try {
          var b = JSON.parse(init.body);
          if (b && QUEUE_ACTIONS[b.action]) {
            queuePush(b);
            if (!navigator.onLine) show('off');
          }
        } catch (e) { }
        throw err;
      });
    };
  }
  /*
     أول ما النت يرجع: بيبعت الطلبات المتراكمة بالترتيب. لو واحد فشل بيفضل في الطابور
     ويحاول تاني بعد كده.
   */
  function replay() {
    if (replaying || !navigator.onLine) return;
    var q = queue();
    if (!q.length) return;
    replaying = true;
    var srv = String(window.SERVER_URL || '').replace(/\/+$/, '');
    if (!srv) { replaying = false; return; }
    var cs = window.cloudStore;
    var cu = cs && cs.auth && cs.auth.currentUser;
    var tokP = (cu && cu.getIdToken) ? cu.getIdToken().catch(function () { return ''; }) : Promise.resolve('');
    tokP.then(function (tk) {
      var left = [];
      var chain = Promise.resolve();
      q.forEach(function (item) {
        chain = chain.then(function () {
          var body = Object.assign({}, item.body);
          if (tk) body.token = tk;
          return fetch(srv, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(body), redirect: 'follow' })
            .then(function (r) { return r.json(); })
            .then(function (j) {
              if (j && (j.ok || j.graded)) return true;
              left.push(item); return false;
            })
            .catch(function () { left.push(item); return false; });
        });
      });
      return chain.then(function () {
        queueSave(left);
        replaying = false;
        if (!left.length) {
          show('back', '✓ رجع الاتصال واترافع اللي كان محفوظ على جهازك. اعمل تحديث للصفحة (أو ارجع للدرس) عشان تشوف التصحيح والدرجة.');
        } else {
          show('off', '⚠ بعض الإجابات لسه محفوظة على جهازك ومستنية النت يرجع. متقفلش الصفحة.');
        }
      });
    }).catch(function () { replaying = false; });
  }

  function boot() {
    if (!document.body) { setTimeout(boot, 300); return; }
    wrapFetch();
    if (!wrapCurriculumDoc()) {
      var tries = 0;
      var t = setInterval(function () {
        if (wrapCurriculumDoc() || ++tries > 120) clearInterval(t);
      }, 500);
    }
    if (!navigator.onLine) show('off');
    window.addEventListener('offline', function () { show('off'); });
    window.addEventListener('online', function () {
      show('back');
      setTimeout(replay, 800);
      setTimeout(function () { if (navigator.onLine) hide(); }, 9000);
    });
    /* لو الصفحة اتفتحت والنت رجع والطابور فيه حاجة، بنحاول على طول */
    setTimeout(replay, 4000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.ictOffline = {
    hasCachedLessons: function () { var c = readJSON(CURR_KEY); return !!(c && c.json); },
    queued: function () { return queue().length; },
    replay: replay
  };
})();
