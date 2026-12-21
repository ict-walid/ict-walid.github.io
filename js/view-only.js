/* عرض فقط: الملفات (PDF وصور) بتتعرض جوه الصفحة بدون زر تحميل أو طباعة */
(function () {
  'use strict';
  /*
     إصدار مكتبة عرض PDF (pdf.js) اللي بيتم تحميلها من CDN. لو الموقع اللي بيستضيفها
     وقف، بدّل الرقم أو غيّر BASE لمكان تاني فيه نفس الإصدار.
   */
  var PDFJS_VER = '3.11.174';
  var BASE = window.__VO_BASE || 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/' + PDFJS_VER + '/';
  var st = document.createElement('style');
  st.textContent =
    '[data-lf][data-mode="download"]{display:none!important}' +
    '#vo-ov{position:fixed;inset:0;z-index:99999;background:#0f172a;display:flex;flex-direction:column;direction:rtl;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}' +
    '#vo-ov .vo-bar{display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:#1e293b;color:#fff;font-family:Cairo,sans-serif;font-weight:800;font-size:14px}' +
    '#vo-ov .vo-bar button{background:#dc2626;color:#fff;border:0;border-radius:12px;padding:8px 16px;font-weight:800;font-family:inherit;cursor:pointer}' +
    '#vo-ov .vo-body{flex:1;overflow:auto;padding:12px;text-align:center;-webkit-overflow-scrolling:touch}' +
    '#vo-ov canvas,#vo-ov img{max-width:100%;height:auto;display:block;margin:0 auto 12px;background:#fff;border-radius:6px;pointer-events:none;-webkit-user-drag:none}' +
    '#vo-ov .vo-msg{color:#e2e8f0;font-family:Cairo,sans-serif;padding:30px;font-weight:700}' +
    'img[data-lf-img]{pointer-events:none;-webkit-user-drag:none;-webkit-touch-callout:none}' +
    '@media print{body{display:none!important}}';
  document.head.appendChild(st);

  var blobCache = {};
  function lfGet(file) {
    if (blobCache[file]) return blobCache[file];
    var cs = window.cloudStore;
    var id = function (i) { return file.replace(/[^A-Za-z0-9-]/g, '_') + '__' + i; };
    var ref = function (i) { return cs.doc(cs.db, 'artifacts', cs.appId, 'public', 'data', 'lessonFiles', id(i)); };
    blobCache[file] = cs.getDoc(ref(0)).then(function (first) {
      if (!first.exists()) throw new Error('missing');
      var m = first.data();
      return Promise.all(Array.from({ length: m.n - 1 }, function (_, k) { return cs.getDoc(ref(k + 1)); })).then(function (rest) {
        var b64 = [m.d].concat(rest.map(function (r) { return r.data().d; })).join('');
        var bin = atob(b64), u8 = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        return { u8: u8, mime: m.mime };
      });
    });
    blobCache[file].catch(function () { delete blobCache[file]; });
    return blobCache[file];
  }

  var pdfReady = null;
  function loadPdfJs() {
    if (pdfReady) return pdfReady;
    pdfReady = new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = BASE + 'pdf.min.js';
      s.onload = function () {
        fetch(BASE + 'pdf.worker.min.js').then(function (r) { return r.text(); }).then(function (t) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([t], { type: 'text/javascript' }));
          res(window.pdfjsLib);
        }).catch(rej);
      };
      s.onerror = rej;
      document.head.appendChild(s);
    });
    pdfReady.catch(function () { pdfReady = null; });
    return pdfReady;
  }

  var WM = 'م/وليد محمود';
  /*
     بتحط العلامة المائية (اسم المعلم) على صفحات الـ PDF وقت العرض.
   */
  function stamp(c) {
    var x = c.getContext('2d'), w = c.width, h = c.height, fs = Math.max(18, w / 22);
    x.save();
    x.globalAlpha = 0.09; x.fillStyle = '#000'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '800 ' + fs + 'px Cairo, Tahoma, sans-serif'; x.direction = 'rtl';
    x.rotate(-Math.PI / 6);
    var d = Math.sqrt(w * w + h * h), stepX = fs * 9, stepY = fs * 5;
    for (var yy = -d; yy < d; yy += stepY)
      for (var xx = -d; xx < d; xx += stepX) x.fillText(WM, xx + ((Math.round(yy / stepY) % 2) ? stepX / 2 : 0), yy);
    x.restore();
  }
  var svg = "<svg xmlns='http://www.w3.org/2000/svg' width='600' height='360'><g font-family='Cairo,Tahoma,sans-serif' font-size='22' font-weight='800' fill='white' fill-opacity='0.22' stroke='black' stroke-opacity='0.08' text-anchor='middle'><text x='450' y='90' transform='rotate(-20 450 90)'>" + WM + "</text><text x='150' y='270' transform='rotate(-20 150 270)'>" + WM + "</text></g></svg>";
  var wmUrl = 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
  var wmOverlays = [];
  /* خط مميز للعلامة المائية على الفيديو (Aref Ruqaa): بيترسم على canvas ويتحول لصورة */
  (function () {
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Aref+Ruqaa:wght@700&display=swap';
    document.head.appendChild(l);
    var spec = '700 34px "Aref Ruqaa"';
    var ready = (document.fonts && document.fonts.load) ? Promise.race([document.fonts.load(spec, WM), new Promise(function (r) { setTimeout(r, 6000); })]) : Promise.resolve();
    ready.then(function () {
      if (!document.fonts.check(spec, WM)) return;
      var k = 2, c = document.createElement('canvas');
      c.width = 640 * k; c.height = 400 * k;
      var x = c.getContext('2d');
      x.scale(k, k);
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl';
      x.font = spec;
      [[480, 100], [160, 300]].forEach(function (p) {
        x.save();
        x.translate(p[0], p[1]); x.rotate(-Math.PI / 9);
        x.lineWidth = 3; x.strokeStyle = 'rgba(0,0,0,0.16)'; x.strokeText(WM, 0, 0);
        x.fillStyle = 'rgba(255,255,255,0.30)'; x.fillText(WM, 0, 0);
        x.restore();
      });
      wmUrl = 'url("' + c.toDataURL('image/png') + '")';
      wmOverlays.forEach(function (o) { o.style.backgroundImage = wmUrl; o.style.backgroundSize = '640px 400px'; });
    }).catch(function () {});
  })();
  /*
     بتمنع تحميل الفيديو (بدون زرار تحميل ولا قائمة يمين) وبتضيف العلامة عليه.
   */
  function wrapVideo(v) {
    if (v.dataset.voWrapped) return;
    v.dataset.voWrapped = '1';
    v.setAttribute('controlsList', 'nodownload noremoteplayback nofullscreen');
    var wrap = document.createElement('div');
    wrap.style.cssText = 'position:relative;width:100%;background:#000;border-radius:16px;overflow:hidden';
    v.parentNode.insertBefore(wrap, v);
    wrap.appendChild(v);
    /* العلامة النصية على الفيديو اتشالت: اللوجو محروق في ملفات الفيديو نفسها */
    var fb = document.createElement('button');
    fb.type = 'button'; fb.textContent = '⛶';
    fb.style.cssText = 'position:absolute;top:8px;left:8px;z-index:3;background:rgba(0,0,0,.55);color:#fff;border:0;border-radius:8px;padding:4px 10px;font-size:18px;cursor:pointer';
    fb.addEventListener('click', function () {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (wrap.requestFullscreen) wrap.requestFullscreen();
    });
    wrap.appendChild(fb);
  }
  new MutationObserver(function () {
    var v = document.getElementById('vs-video');
    if (v) wrapVideo(v);
  }).observe(document.documentElement, { childList: true, subtree: true });

  function stampedUrl(url) {
    return new Promise(function (res) {
      var im = new Image();
      im.onload = function () {
        try {
          var c = document.createElement('canvas');
          c.width = im.naturalWidth; c.height = im.naturalHeight;
          c.getContext('2d').drawImage(im, 0, 0);
          stamp(c);
          c.toBlob(function (b) { res(b ? URL.createObjectURL(b) : url); }, 'image/jpeg', 0.92);
        } catch (e) { res(url); }
      };
      im.onerror = function () { res(url); };
      im.src = url;
    });
  }
  function stampInline(img) {
    if (img.dataset.voDone || !img.src || img.src.indexOf('blob:') !== 0) return;
    img.dataset.voDone = '1';
    stampedUrl(img.src).then(function (u) { img.src = u; });
  }
  function scanInline() {
    document.querySelectorAll('img[data-lf-img]').forEach(stampInline);
  }
  new MutationObserver(scanInline).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });

  var token = 0;
  function closeOv() {
    token++;
    var o = document.getElementById('vo-ov');
    if (o) o.remove();
    document.body.style.overflow = '';
  }
  /* زرار الرجوع في المتصفح لازم يقفل العارض بدل ما يفضل مفتوح فوق الصفحة */
  window.addEventListener('popstate', closeOv);
  window.addEventListener('hashchange', closeOv);

  function openOv(title) {
    closeOv();
    var o = document.createElement('div');
    o.id = 'vo-ov';
    /* صفحة ورقية وهمية بلمعان بدل النص الثابت، وبتتشال أول ما الصفحات تترسم (css/site.css) */
    var sk = '<div class="vo-skel" aria-hidden="true"><div class="vo-skel-page">';
    for (var i = 0; i < 9; i++) sk += '<div class="vo-skel-line"></div>';
    sk += '</div></div>';
    o.innerHTML = '<div class="vo-bar"><span></span><button type="button">✕ إغلاق</button></div><div class="vo-body" aria-busy="true">' +
      sk + '<div class="vo-msg" style="padding:4px 0 18px;font-size:13px">... جاري التحميل</div></div>';
    o.querySelector('span').textContent = title || '';
    o.querySelector('button').addEventListener('click', closeOv);
    document.body.appendChild(o);
    document.body.style.overflow = 'hidden';
    return o.querySelector('.vo-body');
  }

  /*
     بتفتح الملف جوه الصفحة في عارض فوق المحتوى، وبتمنع زراير التحميل والطباعة
     (شوف القيود في أول الملف: ده بيمنع التحميل السهل، مش تصوير الشاشة).
   */
  async function show(file, title) {
    var body = openOv(title), my = token, failed = false;
    /* حارس زمني: لو الملف أو مكتبة العرض ما وصلوش في 20 ثانية، بنقول للطالب ونعطيه زرار محاولة تانية
       بدل ما يفضل واقف على «جاري التحميل» للأبد */
    var tmr = setTimeout(function () {
      if (my !== token || failed) return;
      failed = true;
      body.innerHTML = '<div class="vo-msg">تعذر عرض الملف — جرّب تاني</div>' +
        '<div style="text-align:center;padding:0 20px 28px"><button type="button" class="vo-retry" style="padding:.7rem 1.4rem;border-radius:.9rem;background:#0f766e;color:#fff;font-weight:800;font-size:.9rem;border:0">🔄 إعادة المحاولة</button></div>';
      var rb = body.querySelector('.vo-retry');
      if (rb) rb.addEventListener('click', function () { show(file, title); });
    }, 20000);
    try {
      var f = await lfGet(file);
      if (my !== token || failed) return;
      if (/pdf/i.test(f.mime)) {
        var lib = await loadPdfJs();
        var doc = await lib.getDocument({ data: f.u8.slice(), disableFontFace: true }).promise;
        body.innerHTML = '';
        var w = Math.min(body.clientWidth - 24, 1000), dpr = Math.min(window.devicePixelRatio || 1, 2);
        for (var p = 1; p <= doc.numPages; p++) {
          if (my !== token || failed) return;
          var page = await doc.getPage(p);
          var base = page.getViewport({ scale: 1 });
          var vp = page.getViewport({ scale: (w / base.width) * dpr });
          var c = document.createElement('canvas');
          c.width = vp.width; c.height = vp.height; c.style.width = w + 'px';
          body.appendChild(c);
          await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
          stamp(c);
        }
      } else {
        var url = URL.createObjectURL(new Blob([f.u8], { type: f.mime }));
        var src = await stampedUrl(url);
        if (my !== token || failed) return;
        body.innerHTML = '';
        var im = document.createElement('img');
        im.draggable = false; im.src = src;
        body.appendChild(im);
      }
    } catch (e) {
      if (my === token && !failed) body.innerHTML = '<div class="vo-msg">تعذر عرض الملف. تأكد إنك مسجل دخول وجرب تاني.</div>';
    } finally { clearTimeout(tmr); }
  }

  /* التقاط الضغط قبل كود المنصة القديم (اللي كان بيفتح/يحمل الملف) */
  document.addEventListener('click', function (ev) {
    var el = ev.target.closest && ev.target.closest('[data-lf]');
    if (!el) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    if (el.getAttribute('data-mode') === 'view') {
      var t = el.closest('.space-y-2');
      var lab = t && t.querySelector('div');
      show(el.getAttribute('data-lf'), lab ? lab.textContent.trim() : '');
    }
  }, true);

  /* تحميل مسبق: الملف ومكتبة العرض بيتحضروا لما قسم الملفات يبان في الشاشة، فالضغط يبقى فوري */
  var voWarmed = {};
  var voObs = (typeof IntersectionObserver !== 'undefined') ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      var el = en.target;
      voObs.unobserve(el);
      if (el.getAttribute('data-mode') !== 'view') return;
      var f = el.getAttribute('data-lf');
      if (f && !voWarmed[f]) {
        voWarmed[f] = 1;
        lfGet(f).catch(function () { delete voWarmed[f]; });
      }
      loadPdfJs().catch(function () {});
    });
  }, { rootMargin: '300px' }) : null;
  function voWarmScan() {
    if (!voObs) return;
    document.querySelectorAll('[data-lf][data-mode="view"]:not([data-vo-w])').forEach(function (b) {
      b.setAttribute('data-vo-w', '1');
      voObs.observe(b);
    });
  }
  new MutationObserver(voWarmScan).observe(document.documentElement, { childList: true, subtree: true });
  voWarmScan();

  /* منع كليك يمين / حفظ / طباعة / سحب الصور داخل الملفات */
  function inFile(t) { return t && t.closest && (t.closest('#vo-ov') || t.closest('img[data-lf-img]')); }
  document.addEventListener('contextmenu', function (e) { if (inFile(e.target)) e.preventDefault(); }, true);
  document.addEventListener('dragstart', function (e) { if (inFile(e.target)) e.preventDefault(); }, true);
  document.addEventListener('keydown', function (e) {
    if (document.getElementById('vo-ov')) {
      if (e.key === 'Escape') closeOv();
      if ((e.ctrlKey || e.metaKey) && /^[spu]$/i.test(e.key)) e.preventDefault();
    }
  }, true);
})();
