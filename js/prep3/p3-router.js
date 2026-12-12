/* راوتر واحد للمنصة: اللي معروض على الشاشة لازم يكون نفس اللي في العنوان
   prep3 بيملك الصفحة لوحده لما الهاش يبدأ بـ #prep3، وباقي المنصة بتظهر باقي الوقت */
(function () {
  var lastHash = null, applying = false;

  function isP3(h) { return /^#prep3/.test(h || ''); }

  function scrollTo(id) {
    var t = document.getElementById(id);
    if (!t) return;
    try { t.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { try { t.scrollIntoView(); } catch (e2) { } }
  }

  function teacherTarget() {
    var sec = document.getElementById('section-teacher-dashboard');
    if (sec && !sec.classList.contains('hidden')) return 'section-teacher-dashboard';
    return 'login';
  }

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

  var st = document.createElement('style');
  st.id = 'p3-router-style';
  st.textContent = 'body.p3-mode > *:not(#p3):not(#side-open-btn):not(script):not(style):not(link):not(template){display:none !important}';
  (document.head || document.documentElement).appendChild(st);

  window.addEventListener('hashchange', apply);
  window.addEventListener('pageshow', apply);
  window.addEventListener('focus', apply);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) apply(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply);
  else apply();

  window.P3Router = { apply: apply };
})();
