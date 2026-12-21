/* لو المعلم قفل تالتة إعدادي، الرابط بتاعها يختفي من الصفحة.
   في وضع السكربت الحالة بتيجي من السكربت نفسه، فمسار Firestore القديم اتشال. */
(function () {
  var S = (window.SERVER_URL || '').replace(/\/+$/, '');
  if (!S) return;
  function hide() {
    document.querySelectorAll('a[href="#prep3"], a[href^="#prep3/"]').forEach(function (a) { a.style.display = 'none'; });
  }
  /*
     بنسأل السيرفر (Apps Script) عن حالة بوابة تالتة إعدادي: action='state'.
     لو رجّع gateOpen=false يبقى المعلم قافل القسم، فبنخفي كل روابط #prep3.
     لو السيرفر وقع أو الشبكة قطعت، بنسيب الروابط ظاهرة (أحسن من إننا نخفيها بالغلط).
   */
  fetch(S, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ action: 'state' }), redirect: 'follow' })
    .then(function (r) { return r.json(); })
    .then(function (d) { if (d && d.ok && d.gateOpen === false) hide(); })
    .catch(function () {});
})();
