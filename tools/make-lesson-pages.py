#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""يولّد صفحة مستقلة لكل درس (تانية بكالوريا ترم ١ + تالتة إعدادي) تحت /lesson/<id>/
   الصفحة فيها عنوان الدرس ونبذة ومحتوى عام فقط — مفيش أي شرح مدفوع ولا أسئلة/إجابات.
   كمان بيحدّث sitemap.xml بالروابط الجديدة."""
import json, os, re, html, io

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://ict-walid.github.io'

def read(p):
    with io.open(os.path.join(ROOT, p), encoding='utf-8') as f:
        return f.read()

def curriculum():
    s = read('js/app.v7.js')
    i = s.index('let CURRICULUM_DATA = ') + len('let CURRICULUM_DATA = ')
    depth, j, q = 0, i, None
    while j < len(s):
        c = s[j]
        if q:
            if c == '\\':
                j += 2
                continue
            if c == q:
                q = None
        elif c in '"\'':
            q = c
        elif c == '[':
            depth += 1
        elif c == ']':
            depth -= 1
            if depth == 0:
                break
        j += 1
    return json.loads(s[i:j + 1])

def prep3():
    s = read('data/prep3-data.js')
    i = s.index('window.PREP3=')
    return json.loads(s[i + len('window.PREP3='):].strip().rstrip(';'))

PAGE = u'''<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{title} — {grade} | منصة مستر وليد محمود</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="article">
<meta property="og:title" content="{title} — {grade} | منصة مستر وليد محمود">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{site}/img/og-image.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#1E3A8A">
<link rel="icon" href="/favicon.ico">
<link rel="apple-touch-icon" sizes="180x180" href="/img/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="stylesheet" href="/css/fonts.css?v=1">
<style>
  :root{{color-scheme:light dark}}
  *{{box-sizing:border-box}}
  body{{margin:0;font-family:Cairo,system-ui,sans-serif;background:#f8fafc;color:#0f172a;line-height:1.9}}
  .wrap{{max-width:820px;margin:0 auto;padding:18px 16px 48px}}
  header.top{{display:flex;align-items:center;gap:10px;padding:10px 0 18px}}
  header.top img{{width:40px;height:40px;border-radius:12px}}
  header.top a{{color:#0f172a;text-decoration:none;font-weight:800;font-size:15px}}
  .crumb{{font-size:12px;font-weight:700;color:#64748b;margin-bottom:8px}}
  .crumb a{{color:#0d9488;text-decoration:none}}
  h1{{font-size:clamp(20px,5vw,28px);line-height:1.5;margin:6px 0 10px}}
  .lead{{font-size:15px;font-weight:700;color:#334155;margin:0 0 16px}}
  .card{{background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:16px 18px;margin-bottom:14px;box-shadow:0 1px 2px rgba(0,0,0,.04)}}
  .card h2{{font-size:15px;margin:0 0 8px;color:#0f172a}}
  .card p,.card li{{font-size:14px;font-weight:600;color:#334155;margin:0 0 8px}}
  .card ul{{margin:0;padding-inline-start:20px}}
  .cta{{display:flex;gap:10px;flex-wrap:wrap;margin-top:6px}}
  .cta a{{flex:1 1 160px;text-align:center;text-decoration:none;font-weight:800;font-size:14px;padding:13px 18px;border-radius:14px}}
  .cta .go{{background:#1d4ed8;color:#fff}}
  .cta .alt{{background:#fff;color:#0f172a;border:1px solid #cbd5e1}}
  .note{{font-size:12px;font-weight:700;color:#64748b;margin-top:14px;line-height:1.9}}
  footer{{margin-top:22px;font-size:12px;font-weight:700;color:#64748b;text-align:center;line-height:2}}
  footer a{{color:#0d9488;text-decoration:none}}
  @media (prefers-color-scheme:dark){{
    body{{background:#0f172a;color:#e2e8f0}}
    header.top a,h1{{color:#f1f5f9}}
    .lead,.card p,.card li{{color:#cbd5e1}}
    .card{{background:#1e293b;border-color:#334155}}
    .card h2{{color:#f1f5f9}}
    .cta .alt{{background:#1e293b;color:#e2e8f0;border-color:#334155}}
  }}
</style>
</head>
<body>
<div class="wrap">
  <header class="top">
    <img src="/img/logo.png" alt="شعار منصة مستر وليد محمود">
    <a href="{site}/">منصة مستر وليد محمود</a>
  </header>
  <div class="crumb"><a href="{site}/">{grade}</a> › {chapter}</div>
  <h1>{title}</h1>
  <p class="lead">{lead}</p>

  <div class="card">
    <h2>عن الدرس</h2>
    <p>{about}</p>
  </div>

  <div class="card">
    <h2>اللي هتلاقيه جوه المنصة</h2>
    <ul>
      <li>شرح الدرس كامل بالصور والأمثلة (يحتاج الدخول بحساب الطالب).</li>
      <li>فيديو شرح الدرس + فيديو شرح المعلم.</li>
      <li>أسئلة الدرس: اختيار من متعدد ومقالي، بتصحيح فوري وشرح لكل إجابة.</li>
      <li>مصطلحات الدرس في قاموس المنصة، وبطاقات مراجعة ومختبر محاكاة.</li>
    </ul>
  </div>

  <div class="cta">
    <a class="go" href="{platform_link}">ادخل الدرس على المنصة</a>
    <a class="alt" href="{site}/">شوف المنهج كله</a>
  </div>

  <div class="note">دي صفحة تعريفية عامة بالدرس. الشرح الكامل والأسئلة والإجابات موجودة على المنصة بحساب الطالب، ومش بتظهر هنا.</div>

  <footer>
    منصة مستر وليد محمود — برمجة وذكاء اصطناعي وتكنولوجيا المعلومات<br>
    <a href="{site}/">المنصة</a> · <a href="{site}/privacy.html">سياسة الخصوصية</a>
  </footer>
</div>
</body>
</html>
'''

def write_page(rel, text):
    d = os.path.join(ROOT, 'lesson', rel)
    os.makedirs(d, exist_ok=True)
    with io.open(os.path.join(d, 'index.html'), 'w', encoding='utf-8') as f:
        f.write(text)

def main():
    made = []
    # تانية بكالوريا — الترم الأول
    for ch in curriculum():
        for L in ch.get('lessons', []):
            lid = L['id']
            title = L['title']
            chapter = ch['title'].split(':')[0].strip()
            desc = u'%s — %s: %s. شرح وأسئلة الدرس على منصة مستر وليد محمود.' % (title, chapter, ch.get('summary', '')[:110])
            about = ch.get('summary') or u'درس من منهج البرمجة والذكاء الاصطناعي لتانية بكالوريا.'
            page = PAGE.format(
                title=html.escape(title), grade=u'تانية بكالوريا', chapter=html.escape(chapter),
                desc=html.escape(desc), url='%s/lesson/%s/' % (SITE, lid), site=SITE,
                lead=html.escape(u'درس «%s» من %s في منهج تانية بكالوريا (الترم الأول).' % (title, chapter)),
                about=html.escape(about),
                platform_link='%s/#t1/lessons/%s' % (SITE, lid),
            )
            write_page(lid, page)
            made.append('/lesson/%s/' % lid)
    # تالتة إعدادي
    p3 = prep3()
    units = {}
    for L in p3.get('lessons', []):
        lid = L['id']
        uname = u'الوحدة %s' % (u'الأولى' if int(L.get('unit', 1)) == 1 else u'التانية')
        lead = u'درس «%s» من %s في منهج تالتة إعدادي (تكنولوجيا المعلومات).' % (L['title'], uname)
        desc = u'%s — %s: شرح الدرس والأسئلة على منصة مستر وليد محمود.' % (L['title'], uname)
        page = PAGE.format(
            title=html.escape(L['title']), grade=u'تالتة إعدادي', chapter=html.escape(uname),
            desc=html.escape(desc), url='%s/lesson/%s/' % (SITE, lid), site=SITE,
            lead=html.escape(lead),
            about=html.escape(u'الدرس من كتاب الوزارة (صفحة %s) — شرح مبسط وأمثلة عملية وأسئلة على المنصة.' % L.get('bookPage', '')),
            platform_link='%s/#prep3/%s' % (SITE, lid),
        )
        write_page(lid, page)
        made.append('/lesson/%s/' % lid)
    # sitemap
    sm = read('sitemap.xml')
    have = set(re.findall(r'<loc>([^<]+)</loc>', sm))
    add = [SITE + u for u in made if (SITE + u) not in have]
    if add:
        body = u''.join(u'  <url><loc>%s</loc><changefreq>monthly</changefreq><priority>0.6</priority></url>\n' % u for u in add)
        sm = sm.replace('</urlset>', body + '</urlset>')
        with io.open(os.path.join(ROOT, 'sitemap.xml'), 'w', encoding='utf-8') as f:
            f.write(sm)
    print('pages:', len(made), 'sitemap added:', len(add))

if __name__ == '__main__':
    main()
