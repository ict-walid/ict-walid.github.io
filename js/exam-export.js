/* =====================================================================
   تحميل الامتحان كملف Word (وثيقة .docx قابلة للتعديل) — لوحة المعلم
   ---------------------------------------------------------------------
   الكارت ده بيظهر في لوحة المعلم بس (مش للطالب)، وفيه:
     • اختيار الامتحان: شامل 1 – 4، اختبار الترم الأول الشامل (80 سؤال)،
       وامتحان تالتة إعدادي الشامل (20 سؤال).
     • اختيار: يضمّن مفتاح الإجابة ولا لأ.
     • زرار «تحميل Word» بيطلّع ملف .docx يتفتح في Word / Google Docs
       ويتعدل براحتك، وزرار «طباعة / PDF» بيطلع ورقة جاهزة للطباعة.
   الأسئلة نفسها بتيجي من نفس المكان اللي الامتحان الحقيقي بياخد منه:
     • تانية بكالوريا: أمر السيرفر examstart2 (نفس مولّد ورقة الامتحان).
     • تالتة إعدادي: أمر السيرفر examstart (نفس مولّد ورقة الامتحان).
   ومفتاح الإجابة من السيرفر (teacher.answers لمفاتيح تانية بكالوريا،
   وأمر lesson لمفاتيح تالتة إعدادي) — يعني مفيش أي إجابة مكتوبة هنا.
   الملف بيبني الـ docx بنفسه (من غير أي مكتبة خارجية): بنلفّه zip بسيط.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__examExportLoaded) return;
  window.__examExportLoaded = true;

  var CARD = 'bg-white dark:bg-slate-800 rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4';
  var EXAMS = [
    { id: '1', label: 'شامل 1 — الوحدة الأولى (50 سؤال)' },
    { id: '2', label: 'شامل 2 — الوحدة الثانية (50 سؤال)' },
    { id: '3', label: 'شامل 3 — الوحدة الثالثة (50 سؤال)' },
    { id: '4', label: 'شامل 4 — الوحدة الرابعة (50 سؤال)' },
    { id: 'term', label: 'اختبار الترم الأول الشامل (80 سؤال)' },
    { id: 'p3', label: 'امتحان تالتة إعدادي الشامل (20 سؤال)' }
  ];
  var LETTERS = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  /* الأرقام إنجليزية دايمًا، حتى لو النص الأصلي فيه أرقام عربية */
  function latn(s) {
    return String(s == null ? '' : s).replace(/[\u0660-\u0669]/g, function (d) {
      return String('\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'.indexOf(d));
    });
  }
  function isTeacher() {
    try { return !!(typeof appState !== 'undefined' && appState && appState.isTeacherMode); } catch (e) { return false; }
  }
  function tokenP() {
    try {
      var c = window.cloudStore, u = c && c.auth && c.auth.currentUser;
      if (!u) return Promise.resolve('');
      return u.getIdToken().then(function (t) { return t || ''; }).catch(function () { return ''; });
    } catch (e) { return Promise.resolve(''); }
  }
  function devId() { try { return (typeof window.aDevId === 'function' ? window.aDevId() : 'teacher-export'); } catch (e) { return 'teacher-export'; } }
  /* نداء السيرفر بنفس الطريقة اللي المنصة بتستخدمها */
  function srv(action, extra) {
    var url = String(window.SERVER_URL || '').replace(/\/+$/, '');
    if (!url) return Promise.reject(new Error('no_server'));
    return tokenP().then(function (tk) {
      if (!tk) throw new Error('no_token');
      var body = { action: action, token: tk, dev: devId() };
      if (extra) { Object.keys(extra).forEach(function (k) { body[k] = extra[k]; }); }
      return fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(body), redirect: 'follow' })
        .then(function (r) { return r.json(); });
    });
  }

  /* ------------------------------------------------------------------
     جلب ورقة الامتحان + مفتاح الإجابة
     ------------------------------------------------------------------ */

  /* مفاتيح تانية بكالوريا: أمر واحد بيرجّع كل مفاتيح الدروس للمعلم */
  var T1KEYS = null, T1KEYSBUSY = null;
  function t1Keys() {
    if (T1KEYS) return Promise.resolve(T1KEYS);
    if (T1KEYSBUSY) return T1KEYSBUSY;
    T1KEYSBUSY = srv('teacher.answers', {}).then(function (j) {
      T1KEYSBUSY = null;
      if (!j || !j.ok || !j.keys) return null;
      T1KEYS = j.keys;
      return T1KEYS;
    }, function () { T1KEYSBUSY = null; return null; });
    return T1KEYSBUSY;
  }

  /* مفاتيح تالتة إعدادي: أمر الدرس بيرجّع الإجابة الصح لكل سؤال من غير أي تسجيل */
  function p3LessonKeys(lesson) {
    var tf = {}, mcq = {};
    (lesson.tf || []).forEach(function (q, i) { tf[i] = 0; });
    (lesson.mcq || []).forEach(function (q, i) { mcq[i] = 0; });
    return srv('lesson', { lesson: lesson.id, tf: tf, mcq: mcq }).then(function (d) {
      var o = { tf: {}, mcq: {} };
      if (!d || !d.ok) return o;
      Object.keys(d.tf || {}).forEach(function (k) { if (d.tf[k] && d.tf[k].correct !== undefined) o.tf[k] = Number(d.tf[k].correct); });
      Object.keys(d.mcq || {}).forEach(function (k) { if (d.mcq[k] && d.mcq[k].correct !== undefined) o.mcq[k] = Number(d.mcq[k].correct); });
      return o;
    }, function () { return { tf: {}, mcq: {} }; });
  }

  function loadScriptOnce(src, flag) {
    if (window[flag]) return Promise.resolve(true);
    return new Promise(function (resolve) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = function () { resolve(true); };
      s.onerror = function () { resolve(false); };
      document.head.appendChild(s);
    });
  }

  /* بناء الورقة: { name, sections:[{ title, items:[...] }], key:[{n, type, answer}] } */
  /*
     بتبني ورقة امتحان تانية بكالوريا من بنك الأسئلة، ومفتاح الإجابة من السيرفر.
     عدد الأسئلة ودرجاتها جايين من إعدادات الامتحان نفسه (data/t1-exams.v3.js + السيرفر).
   */
  function buildT1(u, withKey) {
    return srv('examstart2', { u: String(u) }).then(function (paper) {
      if (!paper || !paper.ok || !paper.list || !paper.list.length) throw new Error('paper_failed');
      var Q = (typeof T1_QUESTIONS !== 'undefined') ? T1_QUESTIONS : {};
      var keys = null;
      var keysP = withKey ? t1Keys() : Promise.resolve(null);
      return keysP.then(function (k) {
        keys = k;
        var mcq = [], essay = [];
        paper.list.forEach(function (ref) {
          var lid = String(ref[0]), idx = Number(ref[1]);
          var q = (Q[lid] || [])[idx] || {};
          var isMcq = q.qtype === 'موضوعي' && q.mcq && q.mcq.opts;
          if (isMcq) {
            mcq.push({ type: 'mcq', lid: lid, idx: idx, text: q.mcq.stem || q.q || '', opts: q.mcq.opts.slice() });
          } else {
            essay.push({ type: 'essay', lid: lid, idx: idx, text: q.q || '' });
          }
        });
        var n = 0;
        var key = [];
        mcq.forEach(function (it) { it.n = ++n; });
        essay.forEach(function (it) { it.n = ++n; });
        if (withKey) {
          if (!keys) throw new Error('keys_failed');
          mcq.forEach(function (it) {
            var m = (keys[it.lid] && keys[it.lid].mcq) || [];
            var c = m[it.idx];
            key.push({ n: it.n, type: 'mcq', answer: (c === null || c === undefined || c === '') ? '' : ('(' + LETTERS[Number(c)] + ') ' + it.opts[Number(c)]) });
          });
          essay.forEach(function (it) {
            var e = (keys[it.lid] && keys[it.lid].essay) || [];
            key.push({ n: it.n, type: 'essay', answer: String(e[it.idx] || '') });
          });
        }
        var name = (u === 'term') ? 'اختبار الترم الأول الشامل' : ('شامل ' + u + ' — ' + (u === '1' ? 'الوحدة الأولى' : u === '2' ? 'الوحدة الثانية' : u === '3' ? 'الوحدة الثالثة' : 'الوحدة الرابعة'));
        return {
          name: name, grade: 'تانية بكالوريا',
          sections: [
            { title: 'أسئلة موضوعية (اختيار من متعدد)', items: mcq },
            { title: 'أسئلة مقالية', items: essay }
          ],
          key: key
        };
      });
    });
  }

  /*
     نفس الحكاية لتالتة إعدادي: بتجمع أسئلة الوحدة من بيانات القسم، والمفاتيح من السيرفر.
   */
  function buildP3(withKey) {
    return loadScriptOnce('data/prep3-data.js?v=21', 'PREP3').then(function (ok) {
      if (!ok || !window.PREP3 || !window.PREP3.lessons) throw new Error('p3_data');
      var byId = {};
      window.PREP3.lessons.forEach(function (l) { byId[l.id] = l; });
      return srv('examstart', {}).then(function (d) {
        var refs = (d && d.items) || [];
        if (!refs.length) throw new Error('paper_failed');
        var items = [];
        refs.forEach(function (rf) {
          var l = byId[rf.l];
          if (!l) return;
          var arr = (rf.t === 'mcq') ? (l.mcq || []) : (l.tf || []);
          var q = arr[Number(rf.i)];
          if (!q) return;
          items.push({ type: rf.t, lid: rf.l, idx: Number(rf.i), text: q.q || '', opts: (rf.t === 'mcq' ? (q.o || []).slice() : []), note: q.n || '' });
        });
        var n = 0;
        items.forEach(function (it) { it.n = ++n; });
        var keyP = withKey
          ? Promise.all(Object.keys(byId).map(function (id) { return p3LessonKeys(byId[id]).then(function (k) { return { id: id, k: k }; }); }))
              .then(function (all) { var m = {}; all.forEach(function (x) { m[x.id] = x.k; }); return m; })
          : Promise.resolve(null);
        return keyP.then(function (K) {
          var key = [];
          if (withKey) {
            items.forEach(function (it) {
              var m = (K[it.lid] || {});
              if (it.type === 'mcq') {
                var c = (m.mcq || {})[it.idx];
                key.push({ n: it.n, type: 'mcq', answer: (c === undefined) ? '' : ('(' + LETTERS[Number(c)] + ') ' + it.opts[Number(c)]) });
              } else {
                var t = (m.tf || {})[it.idx];
                key.push({ n: it.n, type: 'tf', answer: (t === undefined) ? '' : (Number(t) === 1 ? 'صح' : 'غلط') });
              }
            });
          }
          return {
            name: 'امتحان تالتة إعدادي الشامل', grade: 'تالتة إعدادي',
            sections: [{ title: 'أسئلة الامتحان', items: items }],
            key: key
          };
        });
      });
    });
  }

  /* ------------------------------------------------------------------
     بناء ملف Word (.docx) من غير أي مكتبة: بنلفّه zip بسيط
     ------------------------------------------------------------------ */
  var CRC_TABLE = (function () {
    var t = new Uint32Array(256);
    for (var i = 0; i < 256; i++) {
      var c = i;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[i] = c >>> 0;
    }
    return t;
  })();
  function crc32(u8) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < u8.length; i++) c = CRC_TABLE[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  /*
     ملف Word (.docx) هو زيب فيه XML — الدالة دي بتجمّع الزيب من غير أي مكتبة خارجية.
     لو الملف طلع «تالف» في Word، العيب هنا غالبًا (ترتيب الملفات أو crc32).
   */
  function makeZip(files) {
    var enc = new TextEncoder();
    var parts = [], central = [], offset = 0;
    var DOS_TIME = 0, DOS_DATE = ((2026 - 1980) << 9) | (12 << 5) | 20;
    files.forEach(function (f) {
      var name = enc.encode(f.name);
      var data = f.data;
      var crc = crc32(data);
      var lh = new Uint8Array(30 + name.length);
      var dv = new DataView(lh.buffer);
      dv.setUint32(0, 0x04034b50, true);
      dv.setUint16(4, 20, true);
      dv.setUint16(6, 0x0800, true);
      dv.setUint16(8, 0, true);
      dv.setUint16(10, DOS_TIME, true);
      dv.setUint16(12, DOS_DATE, true);
      dv.setUint32(14, crc, true);
      dv.setUint32(18, data.length, true);
      dv.setUint32(22, data.length, true);
      dv.setUint16(26, name.length, true);
      dv.setUint16(28, 0, true);
      lh.set(name, 30);
      parts.push(lh, data);
      var ch = new Uint8Array(46 + name.length);
      var cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, DOS_TIME, true);
      cv.setUint16(14, DOS_DATE, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, name.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      ch.set(name, 46);
      central.push(ch);
      offset += lh.length + data.length;
    });
    var cdSize = central.reduce(function (s, c) { return s + c.length; }, 0);
    var eocd = new Uint8Array(22);
    var ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, cdSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);
    return new Blob(parts.concat(central, [eocd]), { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }

  /* XML بتاع الصفحة: كل باراجراف RTL ومحاذي يمين */
  var W_NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';

  function xesc(s) {
    return String(s == null ? '' : s)
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
      .replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }
  function run(text, o) {
    o = o || {};
    var rpr = '<w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>' +
      (o.b ? '<w:b/><w:bCs/>' : '') +
      (o.color ? '<w:color w:val="' + o.color + '"/>' : '') +
      (o.size ? '<w:sz w:val="' + o.size + '"/><w:szCs w:val="' + o.size + '"/>' : '') +
      (o.rtl === false ? '' : '<w:rtl/>') + '</w:rPr>';
    return '<w:r>' + rpr + '<w:t xml:space="preserve">' + xesc(text) + '</w:t></w:r>';
  }
  function para(text, o) {
    o = o || {};
    var ppr = '<w:pPr><w:bidi/><w:jc w:val="' + (o.align || 'right') + '"/>' +
      (o.after !== undefined ? '<w:spacing w:after="' + o.after + '" w:line="300" w:lineRule="auto"/>' : '<w:spacing w:after="80" w:line="300" w:lineRule="auto"/>') +
      (o.shade ? '<w:shd w:val="clear" w:color="auto" w:fill="' + o.shade + '"/>' : '') +
      (o.keep ? '<w:keepNext/>' : '') +
      (o.border ? '<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="94A3B8"/></w:pBdr>' : '') +
      '</w:pPr>';
    return '<w:p>' + ppr + run(text, o) + '</w:p>';
  }
  function blank(lines) {
    var h = '';
    for (var i = 0; i < (lines || 1); i++) h += '<w:p><w:pPr><w:bidi/><w:spacing w:after="0" w:line="300" w:lineRule="auto"/></w:pPr>' + run(' ', {}) + '</w:p>';
    return h;
  }
  function pageBreak() { return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>'; }
  function logoXml(rid, cx, cy) {
    return '<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:after="120"/></w:pPr><w:r><w:drawing>' +
      '<wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/>' +
      '<wp:effectExtent l="0" t="0" r="0" b="0"/><wp:docPr id="1" name="logo"/>' +
      '<wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>' +
      '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">' +
      '<pic:pic><pic:nvPicPr><pic:cNvPr id="1" name="logo.png"/><pic:cNvPicPr/></pic:nvPicPr>' +
      '<pic:blipFill><a:blip r:embed="' + rid + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>' +
      '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm>' +
      '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic>' +
      '</wp:inline></w:drawing></w:r></w:p>';
  }
  function infoTable() {
    var cell = function (txt) {
      return '<w:tc><w:tcPr><w:tcBorders>' +
        '<w:top w:val="single" w:sz="4" w:color="CBD5E1"/><w:bottom w:val="single" w:sz="4" w:color="CBD5E1"/>' +
        '<w:left w:val="single" w:sz="4" w:color="CBD5E1"/><w:right w:val="single" w:sz="4" w:color="CBD5E1"/>' +
        '</w:tcBorders><w:tcMar><w:top w:w="60" w:type="dxa"/><w:bottom w:w="60" w:type="dxa"/></w:tcMar></w:tcPr>' +
        '<w:p><w:pPr><w:bidi/><w:jc w:val="center"/><w:spacing w:after="0"/></w:pPr>' + run(txt, { b: true, size: 20 }) + '</w:p></w:tc>';
    };
    return '<w:tbl><w:tblPr><w:bidiVisual/><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>' +
      '<w:top w:val="single" w:sz="4" w:color="CBD5E1"/><w:bottom w:val="single" w:sz="4" w:color="CBD5E1"/>' +
      '<w:left w:val="single" w:sz="4" w:color="CBD5E1"/><w:right w:val="single" w:sz="4" w:color="CBD5E1"/>' +
      '<w:insideH w:val="single" w:sz="4" w:color="CBD5E1"/><w:insideV w:val="single" w:sz="4" w:color="CBD5E1"/>' +
      '</w:tblBorders></w:tblPr><w:tblGrid><w:gridCol w:w="3333"/><w:gridCol w:w="3333"/><w:gridCol w:w="3334"/></w:tblGrid>' +
      '<w:tr>' + cell('الاسم: ....................................') + cell('الصف: ....................') + cell('الدرجة: ........ / ........') + '</w:tr></w:tbl>';
  }

  /*
     محتوى ورقة الامتحان بصيغة Word (العنوان، بيانات المدرسة، الأسئلة، الترويسة).
     أي تعديل في شكل الورقة المطبوعة بيتعمل هنا وفي printHtml.
   */
  function docXml(paper, opt) {
    var h = '';
    if (opt.logoCx) h += logoXml('rIdImg1', opt.logoCx, opt.logoCy);
    h += para('منصة مستر وليد محمود — برمجة وذكاء اصطناعي وتكنولوجيا المعلومات', { b: true, size: 24, align: 'center', after: 60 });
    h += para(paper.name, { b: true, size: 32, align: 'center', after: 60, color: '1D4ED8' });
    h += para(paper.grade + ' — ' + latn(paper.total) + ' سؤالًا', { b: true, size: 22, align: 'center', after: 120 });
    h += infoTable();
    h += blank(1);
    paper.sections.forEach(function (sec) {
      if (!sec.items.length) return;
      h += para(sec.title, { b: true, size: 26, shade: 'E2E8F0', after: 120, keep: true, border: true });
      sec.items.forEach(function (it) {
        h += para('(س' + latn(it.n) + ') ' + latn(it.text), { b: true, size: 22, keep: true });
        if (it.type === 'mcq') {
          it.opts.forEach(function (o, i) {
            h += para('(' + LETTERS[i] + ') ' + latn(o), { size: 22, after: 20 });
          });
        } else if (it.type === 'tf') {
          h += para('(   ) صح            (   ) غلط', { size: 22, after: 40 });
        } else {
          h += blank(4);
        }
        h += para('', { after: 60 });
      });
    });
    if (paper.key && paper.key.length) {
      h += pageBreak();
      h += para('مفتاح الإجابة — ' + paper.name, { b: true, size: 30, align: 'center', color: 'B91C1C', after: 160 });
      var mcqKey = paper.key.filter(function (k) { return k.type === 'mcq' || k.type === 'tf'; });
      var essKey = paper.key.filter(function (k) { return k.type === 'essay'; });
      if (mcqKey.length) {
        h += para('الأسئلة الموضوعية', { b: true, size: 24, shade: 'FEE2E2', after: 100, keep: true });
        mcqKey.forEach(function (k) {
          h += para('(س' + latn(k.n) + ') ' + latn(k.answer || '—'), { size: 22, after: 20 });
        });
      }
      if (essKey.length) {
        h += para('الإجابات النموذجية للمقالي', { b: true, size: 24, shade: 'FEE2E2', after: 100, keep: true });
        essKey.forEach(function (k) {
          h += para('(س' + latn(k.n) + ') ' + latn(k.answer || '—'), { size: 20, after: 80 });
        });
      }
    }
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<w:document ' + W_NS + '><w:body>' + h +
      '<w:sectPr><w:bidi/><w:pgSz w:w="11906" w:h="16838"/>' +
      '<w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="720" w:footer="720" w:gutter="0"/>' +
      '</w:sectPr></w:body></w:document>';
  }

  var CONTENT_TYPES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Default Extension="png" ContentType="image/png"/>' +
    '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
    '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
    '<Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>' +
    '</Types>';
  var ROOT_RELS = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
    '</Relationships>';
  var DOC_RELS = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
    '<Relationship Id="rIdSettings" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>' +
    '<Relationship Id="rIdImg1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/logo.png"/>' +
    '</Relationships>';
  var STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
    '<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:rtl/></w:rPr></w:rPrDefault>' +
    '<w:pPrDefault><w:pPr><w:bidi/><w:jc w:val="right"/></w:pPr></w:pPrDefault></w:docDefaults>' +
    '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>' +
    '</w:styles>';
  var SETTINGS = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:defaultTabStop w:val="720"/><w:bordersDoNotSurroundHeader/><w:bordersDoNotSurroundFooter/></w:settings>';

  function total(paper) {
    var n = 0;
    paper.sections.forEach(function (s) { n += s.items.length; });
    return n;
  }

  /* اللوجو: بنقراه من ملفات الموقع وبنحسب مقاسه عشان ما يتلخبطش في الوورد */
  function loadLogo() {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () {
        var w = img.naturalWidth || 512, h = img.naturalHeight || 512;
        var cx = 1000000;                       /* حوالي ٢.٧ سم عرض */
        var cy = Math.round(cx * h / w);
        fetch('img/logo.png').then(function (r) { return r.arrayBuffer(); })
          .then(function (buf) { resolve({ data: new Uint8Array(buf), cx: cx, cy: cy }); })
          .catch(function () { resolve({ data: null, cx: cx, cy: cy }); });
      };
      img.onerror = function () { resolve({ data: null, cx: 0, cy: 0 }); };
      img.src = 'img/logo.png';
    });
  }

  function buildBlob(paper, logo) {
    var enc = new TextEncoder();
    paper.total = total(paper);
    var files = [
      { name: '[Content_Types].xml', data: enc.encode(CONTENT_TYPES) },
      { name: '_rels/.rels', data: enc.encode(ROOT_RELS) },
      { name: 'word/document.xml', data: enc.encode(docXml(paper, { logoCx: (logo && logo.data) ? logo.cx : 0, logoCy: (logo && logo.data) ? logo.cy : 0 })) },
      { name: 'word/_rels/document.xml.rels', data: enc.encode(DOC_RELS) },
      { name: 'word/styles.xml', data: enc.encode(STYLES) },
      { name: 'word/settings.xml', data: enc.encode(SETTINGS) }
    ];
    if (logo && logo.data) files.push({ name: 'word/media/logo.png', data: logo.data });
    return makeZip(files);
  }

  /* ------------------------------------------------------------------
     نسخة الطباعة / PDF: صفحة HTML مستقلة بنفس الترتيب
     ------------------------------------------------------------------ */
  function printHtml(paper, withKey) {
    paper.total = total(paper);
    var h = '<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>' + esc(paper.name) + '</title>' +
      '<style>' +
      '@page{size:A4;margin:14mm}' +
      'body{font-family:"Cairo","Segoe UI",Arial,sans-serif;color:#0f172a;margin:0}' +
      '.lg{text-align:center;margin-bottom:6px}.lg img{width:72px;height:auto}' +
      'h1{font-size:19px;margin:6px 0 2px;text-align:center}' +
      'h2{font-size:15px;margin:0 0 10px;text-align:center;color:#1d4ed8}' +
      '.meta{display:flex;justify-content:space-between;border:1px solid #cbd5e1;border-radius:6px;padding:6px 10px;font-size:12px;font-weight:700;margin-bottom:12px}' +
      '.sec{background:#e2e8f0;border-bottom:2px solid #94a3b8;font-size:14px;font-weight:800;padding:6px 8px;margin:14px 0 8px;border-radius:6px}' +
      '.q{font-size:13px;font-weight:800;margin:10px 0 4px;line-height:1.9}' +
      '.o{font-size:12.5px;margin:2px 18px;line-height:1.8}' +
      '.lines{border-bottom:1px dashed #cbd5e1;height:22px;margin:0 8px}' +
      '.key{page-break-before:always}.key h2{color:#b91c1c;font-size:17px}' +
      '.k{font-size:12.5px;line-height:1.9;margin:2px 0}' +
      '@media print{.no{display:none}}' +
      '</style></head><body>';
    h += '<div class="lg"><img src="img/logo.png" alt=""></div>';
    h += '<h1>منصة مستر وليد محمود — برمجة وذكاء اصطناعي وتكنولوجيا المعلومات</h1>';
    h += '<h2>' + esc(paper.name) + '</h2>';
    h += '<div class="meta"><span>الاسم: ................................</span><span>الصف: ....................</span><span>الدرجة: ........ / ........</span></div>';
    paper.sections.forEach(function (sec) {
      if (!sec.items.length) return;
      h += '<div class="sec">' + esc(sec.title) + '</div>';
      sec.items.forEach(function (it) {
        h += '<div class="q">(س' + latn(it.n) + ') ' + esc(latn(it.text)) + '</div>';
        if (it.type === 'mcq') it.opts.forEach(function (o, i) { h += '<div class="o">(' + LETTERS[i] + ') ' + esc(latn(o)) + '</div>'; });
        else if (it.type === 'tf') h += '<div class="o">(   ) صح            (   ) غلط</div>';
        else for (var i = 0; i < 4; i++) h += '<div class="lines"></div>';
      });
    });
    if (withKey && paper.key && paper.key.length) {
      h += '<div class="key"><h2>مفتاح الإجابة — ' + esc(paper.name) + '</h2>';
      paper.key.forEach(function (k) { h += '<div class="k">(س' + latn(k.n) + ') ' + esc(latn(k.answer || '—')) + '</div>'; });
      h += '</div>';
    }
    h += '<div class="no" style="text-align:center;margin-top:24px"><button onclick="window.print()" style="padding:10px 22px;border-radius:10px;border:0;background:#1d4ed8;color:#fff;font-weight:800;font-size:14px;cursor:pointer">🖨️ اطبع أو احفظ PDF</button></div>';
    h += '</body></html>';
    return h;
  }

  /* ------------------------------------------------------------------
     الكارت في لوحة المعلم
     ------------------------------------------------------------------ */
  var BUSY = false;
  function status(msg, kind) {
    var el = document.getElementById('expx-status');
    if (!el) return;
    var cls = kind === 'err' ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 border-rose-300'
      : kind === 'ok' ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 border-emerald-300'
      : 'bg-slate-50 dark:bg-slate-700/40 text-slate-700 dark:text-slate-200 border-slate-300';
    el.className = 'rounded-xl border px-3 py-2 text-xs font-extrabold ' + cls;
    el.textContent = msg;
    el.style.display = msg ? 'block' : 'none';
  }
  function fileName(paper) {
    return ('امتحان ' + paper.name).replace(/[\\/:*?"<>|]/g, '-') + '.docx';
  }
  function download(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 20000);
  }
  function getPaper() {
    var sel = document.getElementById('expx-exam');
    var id = sel ? sel.value : '1';
    var withKey = !!(document.getElementById('expx-key') && document.getElementById('expx-key').checked);
    return (id === 'p3' ? buildP3(withKey) : buildT1(id, withKey));
  }
  function doExport(kind) {
    if (BUSY) return;
    BUSY = true;
    status(kind === 'print' ? '⏳ بجهز الورقة…' : '⏳ بجهز ملف الوورد…', '');
    getPaper().then(function (paper) {
      if (kind === 'print') {
        var w = window.open('', '_blank');
        if (!w) { status('المتصفح منع فتح صفحة الطباعة. اسمح بالنوافذ المنبثقة وجرب تاني.', 'err'); BUSY = false; return; }
        w.document.open(); w.document.write(printHtml(paper, paper.key && paper.key.length)); w.document.close();
        status('الورقة اتفتحت في تاب جديد — اضغط «اطبع أو احفظ PDF».', 'ok');
        BUSY = false;
        return;
      }
      loadLogo().then(function (logo) {
        var blob = buildBlob(paper, logo);
        download(blob, fileName(paper));
        status('تم تنزيل الملف: ' + paper.total + ' سؤالًا' + (paper.key && paper.key.length ? ' + مفتاح الإجابة' : ' من غير مفتاح') + '. افتحه في Word وعدّل براحتك.', 'ok');
        BUSY = false;
      });
    }).catch(function (e) {
      var m = String(e && e.message || '');
      status(m === 'keys_failed' ? 'مقدرتش أجيب مفتاح الإجابة من السيرفر. جرّب من غير مفتاح، أو جرّب تاني بعد شوية.'
        : m === 'no_token' ? 'مش لاقي جلسة المعلم. اعمل تحديث للصفحة وادخل تاني.'
        : 'مقدرتش أجهز الامتحان دلوقتي. اتأكد من النت وجرب تاني.', 'err');
      BUSY = false;
    });
  }

  function cardHtml() {
    return '<h3 class="text-lg font-extrabold text-slate-900 dark:text-white">🖨️ تحميل الامتحان (Word قابل للتعديل)</h3>' +
      '<div class="text-xs font-bold text-slate-600 dark:text-slate-300 leading-relaxed">اختار الامتحان، وحدد لو عايز مفتاح الإجابة معاه. الملف بينزل .docx — يتفتح في Word أو Google Docs ويتعدل براحتك. الأسئلة هي نفس أسئلة الامتحان الحقيقي (نفس مولّد الورقة على السيرفر).</div>' +
      '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">' +
      '<label class="text-xs font-extrabold text-slate-700 dark:text-slate-200">الامتحان' +
      '<select id="expx-exam" class="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm font-bold">' +
      EXAMS.map(function (e) { return '<option value="' + e.id + '">' + esc(e.label) + '</option>'; }).join('') +
      '</select></label>' +
      '<label class="flex items-center gap-2 mt-6 text-xs font-extrabold text-slate-700 dark:text-slate-200"><input type="checkbox" id="expx-key" class="w-4 h-4"> ضمّن مفتاح الإجابة</label>' +
      '</div>' +
      '<div class="flex flex-wrap gap-2">' +
      '<button type="button" id="expx-word" class="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-extrabold transition">⬇️ تحميل Word</button>' +
      '<button type="button" id="expx-print" class="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-extrabold transition">🖨️ طباعة / PDF</button>' +
      '</div>' +
      '<div id="expx-status" class="rounded-xl border px-3 py-2 text-xs font-extrabold" style="display:none"></div>';
  }

  function mount() {
    if (!isTeacher()) { var old = document.getElementById('expx-card'); if (old) old.remove(); return; }
    var host = document.getElementById('expx-card');
    if (host) return;
    /* مكان الكارت: أول حاجة تحت هيدر لوحة المعلم مباشرة (مش تحت خالص)،
       وبعدها بالترتيب لو الهيدر مش موجود */
    var dash = document.getElementById('section-teacher-dashboard');
    var anchor = null;
    if (dash) anchor = dash.querySelector(':scope > div');
    if (!anchor) anchor = document.getElementById('td-cloud-status-banner');
    if (!anchor) anchor = document.getElementById('td-term2-card');
    if (!anchor) anchor = document.getElementById('ti-card');
    if (!anchor) anchor = document.getElementById('td-students-list');
    if (!anchor || !anchor.parentElement) return;
    host = document.createElement('div');
    host.id = 'expx-card';
    host.className = CARD;
    host.innerHTML = cardHtml();
    anchor.insertAdjacentElement('afterend', host);
    document.getElementById('expx-word').addEventListener('click', function () { doExport('word'); });
    document.getElementById('expx-print').addEventListener('click', function () { doExport('print'); });
  }

  /* بنفضل نراقب: لو الصفحة أعادت رسم اللوحة ومسحت الكارت، بيرجع تاني */
  setInterval(function () {
    if (document.hidden) return;
    mount();
  }, 1500);

  /* وثيقة Word من أي جسم XML — بتستخدمها الملفات اللي بتبني أوراق تانية
     (امتحان مخصص، ورقة طالب) عشان كلهم يطلعوا بنفس الشكل واللوجو */
  function xmlDoc(body) {
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<w:document ' + W_NS + '><w:body>' + body +
      '<w:sectPr><w:bidi/><w:pgSz w:w="11906" w:h="16838"/>' +
      '<w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="720" w:footer="720" w:gutter="0"/>' +
      '</w:sectPr></w:body></w:document>';
  }
  function buildBlobFromBody(body, logo) {
    var enc = new TextEncoder();
    var files = [
      { name: '[Content_Types].xml', data: enc.encode(CONTENT_TYPES) },
      { name: '_rels/.rels', data: enc.encode(ROOT_RELS) },
      { name: 'word/document.xml', data: enc.encode(xmlDoc(body)) },
      { name: 'word/_rels/document.xml.rels', data: enc.encode(DOC_RELS) },
      { name: 'word/styles.xml', data: enc.encode(STYLES) },
      { name: 'word/settings.xml', data: enc.encode(SETTINGS) }
    ];
    if (logo && logo.data) files.push({ name: 'word/media/logo.png', data: logo.data });
    return makeZip(files);
  }

  window.ictExamExport = {
    buildBlob: buildBlob, printHtml: printHtml, buildT1: buildT1, buildP3: buildP3,
    makeZip: makeZip, docXml: docXml, xmlDoc: xmlDoc, buildBlobFromBody: buildBlobFromBody,
    /* أدوات مشتركة للملفات التانية */
    srv: srv, loadLogo: loadLogo, loadScriptOnce: loadScriptOnce, download: download,
    para: para, run: run, blank: blank, pageBreak: pageBreak, logoXml: logoXml, infoTable: infoTable,
    esc: esc, latn: latn, LETTERS: LETTERS, isTeacher: isTeacher
  };
})();
