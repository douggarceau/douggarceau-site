#!/usr/bin/env python3
"""Build one small share page per Quartzsite story so Facebook shows the story itself.

Writes quartzsite/s/<slug>/index.html with the story's headline, summary and the
Quartzsite masthead card. People who open it are sent to /quartzsite/#story/<slug>.
Run from the repo root. Safe to run repeatedly. Pages for stories that leave
stories.json are kept, so links already posted keep working.
"""
import html, json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://douggarceau.com'
NAME = 'Quartzsite, Arizona Community Website'
IMG = SITE + '/og/quartzsite.png?v=2'
e = lambda t: html.escape(str(t or ''), quote=True)

def page(x):
    slug = x['slug']; url = f'{SITE}/quartzsite/s/{slug}/'; to = f'/quartzsite/#story/{slug}'
    t, d = e(x['title']), e(x.get('dek') or x['title'])
    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{t} · {NAME}</title>
<meta name="description" content="{d}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="{NAME}">
<meta property="og:title" content="{t}">
<meta property="og:description" content="{d}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{IMG}">
<meta property="og:image:secure_url" content="{IMG}">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{NAME}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{t}">
<meta name="twitter:description" content="{d}">
<meta name="twitter:image" content="{IMG}">
<script>location.replace({json.dumps(to)})</script>
</head><body style="font-family:Georgia,serif;max-width:640px;margin:40px auto;padding:0 16px">
<p><a href="{to}">{t}</a></p><p>{d}</p><p><a href="/quartzsite/">{NAME}</a></p>
</body></html>
'''

def main():
    d = json.load(open(os.path.join(ROOT, 'quartzsite', 'data', 'stories.json'), encoding='utf-8'))
    if isinstance(d, dict): d = d.get('items') or []
    n = 0
    for x in d:
        if not isinstance(x, dict) or not x.get('title') or not re.fullmatch(r'[a-z0-9-]+', str(x.get('slug') or '')): continue
        p = os.path.join(ROOT, 'quartzsite', 's', x['slug'], 'index.html'); s = page(x)
        if os.path.exists(p) and open(p, encoding='utf-8').read() == s: continue
        os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'w', encoding='utf-8').write(s); n += 1
    print('share pages written:', n)

if __name__ == '__main__': main()
