/* راوتر واحد للمنصة: اللي معروض على الشاشة لازم يكون نفس اللي في العنوان
   prep3 بيملك الصفحة لوحده لما الهاش يبدأ بـ #prep3، وباقي المنصة بتظهر باقي الوقت */
(function () {
  var lastHash = null, applying = false, slowT = null, bootT = null;

/* بيتأكد إن اللينك الحالي بتاع قسم تالتة إعدادي (بيبدأ بـ #prep3) */
  function isP3(h) { return /^#prep3/.test(h || ''); }

/* بينزل بالصفحة لحد عنصر معيّن بهدوء، ولو المتصفح مش بيدعم النزول الناعم بينزل عادي */
  function scrollTo(id) {
    var t = document.getElementById(id);
    if (!t) return;
    try { t.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { try { t.scrollIntoView(); } catch (e2) { } }
  }

/* بيرجّع مكان لوحة المعلم لو كانت مفتوحة، ولو مقفولة بيرجّع شاشة الدخول */
  function teacherTarget() {
    var sec = document.getElementById('section-teacher-dashboard');
    if (sec && !sec.classList.contains('hidden')) return 'section-teacher-dashboard';
    return 'login';
  }

  /*
     بتقرر مين بيملك الشاشة: لو اللينك #prep3 يبقى قسم تالتة إعدادي هو اللي يظهر،
     وغير كده المنصة العادية. الملف ده بيمنع الاتنين يشتغلوا فوق بعض.
   */
  function apply() {
    if (applying) return;
    applying = true;
    try {
      if ((location.hash || '') === '#prep3-admin') {
        try { history.replaceState(null, '', location.pathname + location.search + '#teacher'); } catch (e) { location.hash = '#teacher'; }
      }
      var h = location.hash || '';
      var p3 = isP3(h);
      var changed = h !== lastHash;

      document.body.classList.toggle('p3-mode', p3);

      if (p3) {
        /* شبكة أمان: لو القسم لسه مش موجود ومفيش شاشة تحميل بعد 700 مللي، منسيبش الصفحة فاضية.
           التأخير ده عشان إعادة التحميل السريعة متطلعش شريط تحميل وميض */
        if (!document.getElementById('p3') && !document.getElementById('p3-loading') && !bootT) {
          bootT = setTimeout(function () {
            bootT = null;
            if (document.getElementById('p3') || document.getElementById('p3-loading')) return;
            try {
            var ov = document.createElement('div');
            ov.id = 'p3-loading';
            ov.setAttribute('style', 'position:fixed;inset:0;z-index:10002;display:flex;align-items:center;justify-content:center;gap:10px;' +
              'background:' + (document.documentElement.classList.contains('dark') ? '#0f172a' : '#f8fafc') + ';' +
              'color:' + (document.documentElement.classList.contains('dark') ? '#cbd5e1' : '#475569') + ';' +
              'font-family:Cairo,system-ui,-apple-system,sans-serif;font-weight:700;font-size:15px;padding:24px;text-align:center');
            ov.innerHTML = '<span style="width:20px;height:20px;border-radius:50%;border:3px solid rgba(13,148,136,.25);border-top-color:#0d9488;display:inline-block"></span><span>بيفتح قسم تالتة إعدادي…</span>';
            document.body.appendChild(ov);
            } catch (e) { }
          }, 700);
        }
        /* لو بعد 20 ثانية لسه مفيش قسم مرسوم، الشاشة بتتحول لرسالة واضحة بدل ما تفضل معلّقة */
        if (!document.getElementById('p3') && !slowT) {
          slowT = setTimeout(function () {
            slowT = null;
            if (document.getElementById('p3')) return;
            var ov2 = document.getElementById('p3-loading');
            if (!ov2) return;
            ov2.innerHTML = '<div style="max-width:420px;line-height:1.9">' +
              '<div style="font-size:17px;margin-bottom:8px">القسم مش بيتحمّل دلوقتي</div>' +
              '<div style="font-size:13.5px;font-weight:600;opacity:.9">اتأكد إن النت شغال وجرب تاني، أو افتح اللينك من جديد.</div>' +
              '<div style="margin-top:14px"><a href="./" style="color:#0d9488;font-weight:800;text-decoration:none">‹ رجوع للمنصة</a></div></div>';
            try { console.warn('[prep3] still no section after 20s — showing notice'); } catch (e) {}
          }, 20000);
        }
        var mounted = !!document.getElementById('p3');
        if (!mounted || changed) {
          if (window.Prep3 && window.Prep3.route) window.Prep3.route();
        }
      } else {
        if (changed || document.getElementById('p3')) {
          if (window.Prep3 && window.Prep3.route) window.Prep3.route();
        }
        if (h === '#teacher') scrollTo(teacherTarget());
        else if (h === '#login') scrollTo('login');
      }
      lastHash = h;
    } finally {
      applying = false;
    }
  }

/* ستايل بيتحط مرة واحدة: في وضع تالتة إعدادي بيخفي كل حاجة في الصفحة ما عدا قسم تالتة إعدادي نفسه،
   عشان القسمين مايظهروش فوق بعض */
  var st = document.createElement('style');
  st.id = 'p3-router-style';
  st.textContent = 'body.p3-mode > *:not(#p3):not(#p3-loading):not(#side-open-btn):not(#ict-wa-fab):not(#p3te-overlay):not(script):not(style):not(link):not(template){display:none !important}'
    /* زرار الواتساب العائم لازم يبان فوق قسم تالتة إعدادي (القسم z-index 9999) */
    + 'body.p3-mode #ict-wa-fab{display:flex !important;z-index:10000 !important}';
  (document.head || document.documentElement).appendChild(st);

/* بنعيد الحساب كل مرة اللينك يتغيّر، أو الصفحة ترجع من الكاش، أو المستخدم يرجع للتاب */
  window.addEventListener('hashchange', apply);
  window.addEventListener('pageshow', apply);
  window.addEventListener('focus', apply);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) apply(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply);
  else apply();

/* بنطلّع الدالة بره (window.P3Router) عشان أي ملف تاني يقدر يناديها */
  window.P3Router = { apply: apply };
})();
