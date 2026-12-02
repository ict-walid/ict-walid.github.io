/* تصحيح المقالي بالعناصر: لكل سؤال عناصر مطلوبة، ولكل عنصر صيغ مقبولة متعددة (عربي فصيح/مصري/إنجليزي).
   الدرجة = نسبة العناصر المغطاة، فتُقبل الإجابة الصحيحة بأي صياغة وتُرفض الإجابة الخارجة عن الموضوع. */
function essayOrdinal(lid, x) {
  var items = (T1_ASSESS[lid] || []).filter(function (v) { return v.qtype !== 'موضوعي'; });
  return items.indexOf(x);
}
function essayWordingHit(wording, stSet) {
  var toks = t1Terms(wording);
  if (!toks.length) return false;
  return toks.every(function (t) {
    if (stSet.has(t)) return true;
    if (t.length < 3) return false;
    var arr = Array.from(stSet);
    return arr.some(function (s) { return s.length >= 3 && (s.startsWith(t) || t.startsWith(s)); });
  });
}
function essayGrade(lid, x, student) {
  var text = String(student || '');
  var stSet = new Set(t1Terms(text));
  var ord = essayOrdinal(lid, x);
  var key = (typeof ESSAY_KEYS !== 'undefined' && ESSAY_KEYS[lid]) ? ESSAY_KEYS[lid][ord] : null;
  if (!key) {
    var g = t1Grade(text, x.a);
    return { score: g.ok ? 1 : Math.min(0.5, g.cover), matched: g.matched, needed: 0, total: 0, fallback: true, ok: g.ok };
  }
  var matched = 0;
  key.e.forEach(function (group) {
    if (group.some(function (w) { return essayWordingHit(w, stSet); })) matched++;
  });
  var score = Math.min(1, matched / key.n);
  return { score: score, matched: matched, needed: key.n, total: key.e.length, ok: score >= 0.6 };
}
