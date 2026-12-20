/* =====================================================================
   Service Worker — تشغيل المنصة أوفلاين وسرعة على النت الضعيف
   ---------------------------------------------------------------------
   • الصفحة نفسها (HTML): بتيجي من النت الأول (عشان أي تحديث يوصل فورًا)،
     ولو النت قطع أو اتأخر أكتر من ٤ ثواني بتفتح من الكاش.
   • ملفات الموقع (كود/تنسيق/خطوط/صور): بتفتح من الكاش فورًا وبتتحدّث في
     الخلفية. أرقام ?v= بتتغيّر مع كل تحديث، فالملف الجديد ليه لينك جديد
     ومش بيتلخبط مع القديم.
   • طلبات السيرفر (Firebase / سكربت التصحيح) مش بتتخزن خالص — بيانات
     الطلاب لازم تفضل حيّة.
   • رقم الكاش (CACHE) بيتغيّر مع كل نسخة، والقديم بيتشال لوحده عند التنشيط،
     فمفيش ملفات قديمة بتفضل عالقة.
   ===================================================================== */
<<<<<<< Updated upstream
var CACHE = 'ict-wal-281';
=======
<<<<<<< Updated upstream
var CACHE = 'ict-wal-281';
=======
<<<<<<< HEAD
var CACHE = 'ict-wal-281';
=======
var CACHE = 'ict-wal-281';
>>>>>>> 941b662 (Build 269: custom exam includes تالتة إعدادي essay questions with model answers from the server)
>>>>>>> Stashed changes
>>>>>>> Stashed changes
var SHELL = ['/', '/index.html', '/img/logo.webp', '/img/logo.png', '/css/fonts.css?v=1', '/css/tailwind.css?v=1', '/data/t1-questions.js?v=3', '/data/prep3-data.js?v=2', '/site.webmanifest'];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(SHELL.map(function (u) {
        return c.add(new Request(u, { cache: 'reload' })).catch(function () { });
      }));
    }).catch(function () { })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k !== CACHE && k.indexOf('ict-wal-') === 0) return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); }).catch(function () { })
  );
});

self.addEventListener('message', function (e) {
  if (e && e.data === 'skip-waiting') self.skipWaiting();
});

function sameOrigin(u) {
  try { return new URL(u, self.location.origin).origin === self.location.origin; } catch (e) { return false; }
}

/* الصفحة: نت الأول بمهلة قصيرة، وبعدها الكاش */
function pageFromNetwork(req) {
  return new Promise(function (resolve, reject) {
    var done = false;
    var t = setTimeout(function () { if (!done) { done = true; reject('timeout'); } }, 4000);
    fetch(req).then(function (res) {
      if (done) return;
      done = true; clearTimeout(t);
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put('/index.html', copy.clone()).catch(function () { }); });
      }
      resolve(res);
    }).catch(function (err) { if (!done) { done = true; clearTimeout(t); reject(err); } });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (!req || req.method !== 'GET') return;
  if (!sameOrigin(req.url)) return; /* السيرفر وقاعدة البيانات: نت بس */
  var isDoc = req.mode === 'navigate' || (req.headers.get('accept') || '').indexOf('text/html') >= 0;
  if (isDoc) {
    e.respondWith(
      pageFromNetwork(req).catch(function () {
        return caches.match(req).then(function (hit) {
          return hit || caches.match('/index.html') || caches.match('/');
        });
      })
    );
    return;
  }
  /* الملفات: كاش فوري + تحديث في الخلفية */
  e.respondWith(
    caches.match(req).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok && res.type === 'basic') {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy).catch(function () { }); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});
