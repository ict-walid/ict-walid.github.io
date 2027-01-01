/* صفحة «بيانات الطالب» — بتفتح من أيقونة الاسم في الهيدر.
   مفيش أي تعديل على الدرجات أو الامتحانات: بتقرأ بيانات الطالب من جلسته
   وبتكتب رقم التليفون في خانة cx.phone المسموح بها في قواعد Firestore. */
(function () {
  var OID = 'sp-profile-overlay';
  var API = 'https://identitytoolkit.googleapis.com/v1/accounts:';
  var KEY = '';

  function cs() { return window.cloudStore || {}; }
  function st() { return window.appState || {}; }
  function key() {
    if (KEY) return KEY;
    try { KEY = cs().auth.app.options.apiKey || ''; } catch (e) { KEY = ''; }
    return KEY;
  }
  function user() { return st().currentUser || {}; }
  function authUser() { try { return cs().auth.currentUser || null; } catch (e) { return null; } }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function pctFromDoc(d) {
    var arr = Array.isArray(d && d.completedLessons) ? d.completedLessons : [];
    var done = arr.filter(function (k) { return String(k).indexOf('t2l:') !== 0; }).length;
    var pill = document.getElementById('header-progress-text');
    if (pill && /\d/.test(pill.textContent)) return String(pill.textContent).trim();
    return Math.round((done / 14) * 100) + '%';
  }
  function gradeFromDoc(d) {
    try {
      var uid = (authUser() || {}).uid;
      var raw = uid ? localStorage.getItem('ict_grade_v1_' + uid) : null;
      if (raw) {
        var o = JSON.parse(raw) || {};
        var names = { '1': 'شامل 1', '2': 'شامل 2', '3': 'شامل 3', '4': 'شامل 4', 'term': 'شامل الترم', 'final': 'النهائي' };
        var parts = [];
        Object.keys(o).forEach(function (k) {
          var v = o[k];
          if (v && typeof v.s === 'number') parts.push((names[k] || ('امتحان ' + k)) + ': ' + (Math.round(v.s * 10) / 10) + '/' + (v.n || 50));
        });
        if (parts.length) return parts.slice(0, 4).join(' • ');
      }
    } catch (e) { }
    var sc = d ? d.examScore : null;
    if (typeof sc === 'number' && isFinite(sc)) return String(Math.round(sc * 10) / 10) + ' / 50';
    return 'لسه مفيش درجة';
  }
  function phoneFromDoc(d) {
    return (d && d.cx && d.cx.phone) ? String(d.cx.phone) : '';
  }
  function container() {
    return document.body.classList.contains('p3-mode') ? (document.getElementById('p3') || document.body) : document.body;
  }
  function ensureStyle() {
    if (document.getElementById('sp-style')) return;
    var s = document.createElement('style');
    s.id = 'sp-style';
    s.textContent =
      '#' + OID + '{position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,.55);display:flex;align-items:flex-start;justify-content:center;padding:16px;overflow:auto;font-family:inherit}' +
      '#' + OID + ' .sp-card{width:100%;max-width:520px;background:#fff;border-radius:20px;padding:20px;box-shadow:0 20px 50px rgba(2,6,23,.25);margin:auto}' +
      '#' + OID + ' h3{margin:0 0 4px;font-size:18px;font-weight:800;color:#0f172a}' +
      '#' + OID + ' .sp-sub{font-size:12.5px;color:#64748b;margin:0 0 16px}' +
      '#' + OID + ' .sp-row{display:flex;justify-content:space-between;gap:10px;padding:10px 12px;border:1px solid #e2e8f0;border-radius:12px;margin-bottom:8px;font-size:13.5px}' +
      '#' + OID + ' .sp-row b{font-weight:800;color:#0f172a}' +
      '#' + OID + ' .sp-row span{color:#334155;word-break:break-word;text-align:left;direction:ltr}' +
      '#' + OID + ' label{display:block;font-size:13px;font-weight:700;margin:14px 0 6px;color:#0f172a}' +
      '#' + OID + ' input{width:100%;box-sizing:border-box;padding:11px 12px;border:1.5px solid #e2e8f0;border-radius:12px;font-size:14px;font-family:inherit}' +
      '#' + OID + ' input:focus{outline:none;border-color:#0d9488}' +
      '#' + OID + ' button{font-family:inherit;cursor:pointer;border:0;border-radius:12px;font-weight:800;font-size:14px}' +
      '#' + OID + ' .sp-primary{background:#0f766e;color:#fff;padding:12px 16px;width:100%;margin-top:10px}' +
      '#' + OID + ' .sp-primary:disabled{opacity:.6}' +
      '#' + OID + ' .sp-ghost{background:#fff;color:#0f766e;border:1.5px solid #0f766e;padding:10px 14px;width:100%;margin-top:8px}' +
      '#' + OID + ' .sp-x{position:absolute;top:14px;left:14px;background:#f1f5f9;color:#0f172a;padding:8px 12px;border-radius:10px;font-size:13px}' +
      '#' + OID + ' .sp-sec{margin-top:18px;padding-top:14px;border-top:1px dashed #e2e8f0}' +
      '#' + OID + ' .sp-msg{font-size:12.5px;line-height:1.8;border-radius:10px;padding:10px 12px;margin-top:10px;display:none}' +
      '#' + OID + ' .sp-msg.ok{display:block;background:#f0fdf4;color:#15803d;border:1px solid #bbf7d0}' +
      '#' + OID + ' .sp-msg.err{display:block;background:#fef2f2;color:#b91c1c;border:1px solid #fecaca}' +
      '#' + OID + ' .sp-hint{font-size:11.5px;color:#64748b;margin-top:6px;line-height:1.7}'; +
      /* وضع ليلي: نفس ستايل المنصة */
      'html.dark #' + OID + ' .sp-card{background:#0f172a;border:1px solid #1e293b;color:#e2e8f0}' +
      'html.dark #' + OID + ' h3{color:#f8fafc}' +
      'html.dark #' + OID + ' .sp-sub{color:#94a3b8}' +
      'html.dark #' + OID + ' .sp-hint{color:#94a3b8}' +
      'html.dark #' + OID + ' .sp-row{background:#111c33;border-color:#1e293b}' +
      'html.dark #' + OID + ' .sp-row b{color:#f1f5f9}' +
      'html.dark #' + OID + ' .sp-row span{color:#cbd5e1}' +
      'html.dark #' + OID + ' label{color:#e2e8f0}' +
      'html.dark #' + OID + ' input{background:#0b1220;border-color:#243044;color:#e2e8f0}' +
      'html.dark #' + OID + ' input::placeholder{color:#64748b}' +
      'html.dark #' + OID + ' .sp-x{background:#1e293b;color:#e2e8f0}' +
      'html.dark #' + OID + ' .sp-sec{border-color:#1e293b}' +
      'html.dark #' + OID + ' .sp-ghost{background:transparent;color:#5eead4;border-color:#0d9488}'
    document.head.appendChild(s);
  }

  function close() {
    var el = document.getElementById(OID);
    if (el) el.remove();
  }

  async function loadDoc() {
    var c = cs();
    var au = authUser();
    if (!c.getDoc || !c.doc || !c.db || !au) return null;
    try {
      var snap = await c.getDoc(c.doc(c.db, 'artifacts', c.appId, 'public', 'data', 'students', au.uid));
      if (!snap) return null;
      var ok = (typeof snap.exists === 'function') ? snap.exists() : !!snap.exists;
      return ok ? snap.data() : null;
    } catch (e) { return null; }
  }

  async function open() {
    if (document.getElementById(OID)) return;
    var au = authUser();
    if (!au) return;
    ensureStyle();
    var el = document.createElement('div');
    el.id = OID;
    el.innerHTML = '<div class="sp-card" style="position:relative">' +
      '<button type="button" class="sp-x" data-sp="close">إغلاق ✕</button>' +
      '<h3>بيانات الطالب</h3>' +
      '<p class="sp-sub">بنجهّز بياناتك…</p></div>';
    container().appendChild(el);
    el.addEventListener('click', function (ev) {
      if (ev.target === el) { close(); return; }
      var act = ev.target.getAttribute && ev.target.getAttribute('data-sp');
      if (act === 'close') close();
      if (act === 'savephone') savePhone(el);
      if (act === 'savepass') savePass(el);
    });

    var doc = await loadDoc();
    var name = (doc && doc.fullName) || (au.displayName || '');
    if (!name) {
      var chip = document.getElementById('header-account-btn');
      if (chip) name = chip.textContent.replace(/👤/g, '').trim();
    }
    var phone = phoneFromDoc(doc);
    el.innerHTML =
      '<div class="sp-card" style="position:relative">' +
        '<button type="button" class="sp-x" data-sp="close">إغلاق ✕</button>' +
        '<h3>بيانات الطالب</h3>' +
        '<p class="sp-sub">بياناتك المسجلة في المنصة. رقم التليفون انت اللي بتكتبه وبيتحفظ على حسابك.</p>' +
        '<div class="sp-row"><b>الاسم المسجل</b><span dir="rtl">' + esc(name || '—') + '</span></div>' +
        '<div class="sp-row"><b>البريد الإلكتروني</b><span>' + esc(au.email || '—') + '</span></div>' +
        '<div class="sp-row"><b>المستوى (الإنجاز)</b><span dir="rtl">' + esc(pctFromDoc(doc)) + ' من المنهج</span></div>' +
        '<div class="sp-row"><b>الدرجة</b><span dir="rtl">' + esc(gradeFromDoc(doc)) + '</span></div>' +
        '<label for="sp-phone">رقم التليفون</label>' +
        '<input id="sp-phone" type="tel" inputmode="numeric" dir="ltr" placeholder="01xxxxxxxxx" value="' + esc(phone) + '">' +
        '<div class="sp-hint">اكتب الرقم بأرقام إنجليزي (مثال: 01012345678) واضغط حفظ.</div>' +
        '<button type="button" class="sp-primary" data-sp="savephone">حفظ رقم التليفون</button>' +
        '<div class="sp-msg" id="sp-phone-msg"></div>' +
        '<div class="sp-sec">' +
          '<h3 style="font-size:15.5px">تغيير كلمة المرور</h3>' +
          '<p class="sp-sub" style="margin-bottom:6px">من غير إيميل ومن غير انتظار.</p>' +
          '<label for="sp-old">كلمة المرور الحالية</label>' +
          '<input id="sp-old" type="password" autocomplete="current-password" dir="ltr">' +
          '<label for="sp-new">كلمة المرور الجديدة</label>' +
          '<input id="sp-new" type="password" autocomplete="new-password" dir="ltr">' +
          '<div class="sp-hint">8 أحرف على الأقل، وفيها حرف كبير (A-Z) وحرف صغير (a-z) ورقم (0-9) ورمز واحد على الأقل.</div>' +
          '<button type="button" class="sp-primary" data-sp="savepass">حفظ كلمة المرور الجديدة</button>' +
          '<div class="sp-msg" id="sp-pass-msg"></div>' +
        '</div>' +
      '</div>';
    el._spDoc = doc;
  }

  function say(id, kind, text) {
    var m = document.getElementById(id);
    if (!m) return;
    m.className = 'sp-msg ' + kind;
    m.textContent = text;
  }

  function strong(p) {
    return p.length >= 8 && /[A-Z]/.test(p) && /[a-z]/.test(p) && /[0-9]/.test(p) && /[^A-Za-z0-9]/.test(p);
  }

  function savePhone(el) {
    var input = document.getElementById('sp-phone');
    var raw = String(input.value || '').replace(/[^\d+]/g, '');
    if (raw.indexOf('+') > 0) raw = raw.replace(/\+/g, '');
    if (!/^\+?\d{8,15}$/.test(raw)) {
      say('sp-phone-msg', 'err', 'اكتب رقم صحيح (8 إلى 15 رقم) بأرقام إنجليزي.');
      return;
    }
    var c = cs();
    if (!c.setDoc || !c.doc || !c.db) { say('sp-phone-msg', 'err', 'الاتصال بالسيرفر مش جاهز. جرّب بعد ثانية.'); return; }
    var uid = (authUser() || {}).uid;
    var btn = el.querySelector('[data-sp="savephone"]');
    var cx = Object.assign({}, (el._spDoc && el._spDoc.cx) || {}, { phone: raw });
    btn.disabled = true;
    btn.textContent = 'بيتحفظ…';
    /* الحفظ بيبدأ على طول على الجهاز، والتأكيد من السيرفر بييجي بعده */
    var p;
    try {
      p = c.setDoc(c.doc(c.db, 'artifacts', c.appId, 'public', 'data', 'students', uid),
        { cx: cx, updatedAt: Date.now() }, { merge: true });
    } catch (e) {
      say('sp-phone-msg', 'err', 'معرفناش نحفظ الرقم. جرّب تاني.');
      btn.disabled = false; btn.textContent = 'حفظ رقم التليفون';
      return;
    }
    if (el._spDoc) el._spDoc.cx = cx;
    input.value = raw;
    say('sp-phone-msg', 'ok', 'الرقم اتحفظ: ' + raw + ' — بنأكده على السيرفر…');
    btn.textContent = 'اتحفظ ✓';
    btn.disabled = false;
    Promise.resolve(p).then(function () {
      say('sp-phone-msg', 'ok', 'الرقم اتحفظ على حسابك: ' + raw);
    }).catch(function () {
      say('sp-phone-msg', 'err', 'الرقم اتحفظ على جهازك بس السيرفر رفضه. جرّب تاني.');
    });
  }

  async function savePass(el) {
    var oldP = String(document.getElementById('sp-old').value || '');
    var newP = String(document.getElementById('sp-new').value || '');
    var au = authUser();
    if (!au || !au.email) { say('sp-pass-msg', 'err', 'مش قادرين نحدد حسابك. سجّل خروج وادخل تاني.'); return; }
    if (!oldP) { say('sp-pass-msg', 'err', 'اكتب كلمة المرور الحالية.'); return; }
    if (!strong(newP)) { say('sp-pass-msg', 'err', 'كلمة المرور الجديدة لازم تكون 8 أحرف على الأقل وفيها حرف كبير وصغير ورقم ورمز.'); return; }
    if (oldP === newP) { say('sp-pass-msg', 'err', 'كلمة المرور الجديدة لازم تكون مختلفة عن الحالية.'); return; }
    var btn = el.querySelector('[data-sp="savepass"]');
    btn.disabled = true; btn.textContent = 'بنحفظ…';
    try {
      var r1 = await fetch(API + 'signInWithPassword?key=' + key(), {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: au.email, password: oldP, returnSecureToken: true })
      });
      var j1 = await r1.json();
      if (!r1.ok) {
        var e1 = (j1 && j1.error && j1.error.message) || '';
        say('sp-pass-msg', 'err',
          e1 === 'INVALID_PASSWORD' || e1 === 'INVALID_LOGIN_CREDENTIALS'
            ? 'كلمة المرور الحالية غلط.'
            : (e1 === 'TOO_MANY_ATTEMPTS_TRY_LATER' ? 'محاولات كتير. استنى شوية وجرّب تاني.' : 'معرفناش نتحقق من كلمة المرور الحالية.'));
        btn.disabled = false; btn.textContent = 'حفظ كلمة المرور الجديدة';
        return;
      }
      var r2 = await fetch(API + 'update?key=' + key(), {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: j1.idToken, password: newP })
      });
      var j2 = await r2.json();
      if (!r2.ok) {
        var e2 = (j2 && j2.error && j2.error.message) || '';
        say('sp-pass-msg', 'err', e2 === 'WEAK_PASSWORD' ? 'كلمة المرور ضعيفة. جرّب كلمة أقوى.' : 'معرفناش نحفظ كلمة المرور. جرّب تاني.');
        btn.disabled = false; btn.textContent = 'حفظ كلمة المرور الجديدة';
        return;
      }
      document.getElementById('sp-old').value = '';
      document.getElementById('sp-new').value = '';
      say('sp-pass-msg', 'ok', 'اتغيرت كلمة المرور. استخدم الجديدة في الدخول من المرة الجاية.');
      btn.disabled = false; btn.textContent = 'حفظ كلمة المرور الجديدة';
    } catch (e) {
      say('sp-pass-msg', 'err', 'مشكلة في الاتصال. جرّب تاني.');
      btn.disabled = false; btn.textContent = 'حفظ كلمة المرور الجديدة';
    }
  }

  /* بيلفّ دالة الهيدر الأصلية: لو الطالب مسجّل بيفتح صفحة البيانات،
     ولو مش مسجّل بيسيب السلوك القديم زي ما هو. */
  function hook() {
    var orig = window.handleHeaderAccountClick;
    window.handleHeaderAccountClick = function () {
      if (st().isTeacherMode) { if (typeof orig === 'function') return orig.apply(this, arguments); return; }
      if (authUser()) { open(); return; }
      if (typeof orig === 'function') return orig.apply(this, arguments);
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook);
  else hook();
  window.openStudentProfile = open;
})();
