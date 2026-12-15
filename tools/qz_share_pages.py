#!/usr/bin/env python3
"""Build one small share page per Quartzsite story so Facebook and search engines show the story itself.

Writes quartzsite/s/<slug>/index.html with the story's headline, summary, search words, schema.org
NewsArticle data and the story text. People who open it are sent to /quartzsite/?story=<slug>.
Also writes quartzsite/sitemap.xml, quartzsite/news-sitemap.xml (last two days) and quartzsite/feed.xml.
Every story ever published is kept in quartzsite/data/story-archive.json, so pages and sitemap
entries for stories that leave stories.json keep working.
Run from the repo root. Safe to run repeatedly.
"""
import html, json, os, re, sys
from email.utils import format_datetime
from datetime import datetime, timezone, timedelta
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import seo_links  # links between stories and the All Stories page
LINKS = None  # set in main()
SITE = 'https://douggarceau.com'
NAME = 'Quartzsite, Arizona Community Website'
IMG = SITE + '/og/quartzsite.png?v=mast1'
LABEL = {'events': 'Quartzsite events', 'government': 'Quartzsite town government', 'roads': 'Quartzsite roads', 'news': 'Quartzsite news'}
REGION = ['quartzsite az', 'quartzsite arizona']
QZ = os.path.join(ROOT, 'quartzsite')
e = lambda t: html.escape(str(t or ''), quote=True)


# Search words for stories that have no hand-written seo_desc / keywords (new stories from
# the daily routines). Invisible metadata only: the headline and story text are never changed.
_SKIP = {'the', 'a', 'an', 'and', 'or', 'of', 'at', 'in', 'on', 'for', 'to', 'with', 'by', 'from', 'its', 'his', 'her', 'their',
         'this', 'that', 'these', 'next', 'last', 'more', 'most', 'every', 'several', 'some', 'many', 'each', 'after', 'before', 'still', 'today',
         'tonight', 'tomorrow', 'week', 'weekend', 'free', 'dec', 'nov', 'jan', 'feb', 'mar', 'apr', 'jun', 'jul', 'aug', 'sep', 'sept', 'oct',
         'january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december',
         'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday', 'it', 'he', 'she', 'they', 'we', 'you', 'i',
         'here', 'what', 'where', 'when', 'how', 'why', 'who', 'one', 'two', 'three', 'plus', 'also', 'but', 'so', 'as', 'is', 'are'}
_GENERIC = {'u.s', 'day', 'days', 'year', 'avenue', 'street', 'road', 'north american', 'north america', 'america', 'american', 'tickets', 'doors', 'music', 'show', 'shows'}
_JOIN = {'of', '&', 'de', 'du', 'la', 'le', 'von', 'van', 'the'}


def _names(text, headline=False):
    """Proper names in a headline or summary (runs of capitalized words), lower-cased.
    A headline written in Title Case gives no names, because every word is capitalized."""
    text = str(text or '').replace('’', "'")
    words = re.findall(r"\w[\w'.&+-]*", text)
    if headline and words:
        big = [w for w in words if w[:1].isupper() and w.lower() not in _SKIP and w.lower() not in _JOIN]
        small = [w for w in words if w[:1].islower() and w.lower() not in _JOIN]
        if len(small) < len(big): return []
    res = []
    for sent in re.split(r'(?<=[a-z0-9][.!?])\s+(?=[A-Z])|[,;:()\[\]"!?|/]|\s[-–—]\s|\s\'|\'\s|\'$|^\'', text):
        toks = re.findall(r"\w[\w'.&+-]*", sent or '')
        runs, cur, start = [], [], 0
        def close():
            if cur: runs.append((start, list(cur)))
            cur.clear()
        for i, w in enumerate(toks):
            b = w.rstrip('.')
            low = b.lower()
            poss = low.endswith("'s")
            if poss: b, low = b[:-2], low[:-2]
            if cur and low in _JOIN and i + 1 < len(toks) and toks[i + 1][:1].isupper() and toks[i + 1].lower() not in _SKIP:
                cur.append(b); continue
            if low in _SKIP or low in ('am', 'pm', 'a.m', 'p.m', 'st', 'nd', 'rd', 'th'):
                close(); continue
            if b[:1].isupper() or (b[:1].isdigit() and cur):
                if not cur: start = i
                cur.append(b)
            else:
                close()
            if poss: close()
        close()
        for st, run in runs:
            while run and run[-1].lower() in _JOIN: run = run[:-1]
            if not run or len(run) > 5: continue
            if len(run) == 1 and st == 0: continue  # a capital that only starts the sentence
            p = ' '.join(run).lower().strip()
            if len(p) > 2 and p not in _GENERIC and not re.fullmatch(r'[\d\s.-]+', p): res.append(p)
    return list(dict.fromkeys(res))


def _trim(t, n=160):
    t = re.sub(r'\s+', ' ', str(t or '')).strip()
    if len(t) <= n: return t
    cut = t[:n - 1].rsplit(' ', 1)[0].rstrip(',;:-')
    return cut + '…'


def seo_desc(x):
    """Search description: the story's seo_desc, else its summary (or first paragraph), kept under 160 characters."""
    if x.get('seo_desc'): return str(x['seo_desc']).strip()
    body = x.get('body')
    first = body[0] if isinstance(body, list) and body else (body if isinstance(body, str) else '')
    return _trim(x.get('dek') or re.sub(r'<[^>]+>', '', str(first or '')) or NAME)


def seo_keywords(x):
    """Search words: the story's own keywords, else names from its headline and summary plus the place."""
    k = x.get('keywords') or []
    if isinstance(k, str):
        k = k.split(',')
    k = [str(w).strip() for w in k if str(w).strip()]
    if not k:
        k = list(REGION)
        body = x.get('body')
        first = body[0] if isinstance(body, list) and body else (body if isinstance(body, str) else '')
        k += (_names(x.get('title'), True)[:4] + _names(x.get('dek'))[:5] + _names(re.sub(r'<[^>]+>', '', str(first or '')))[:4])
        lab = (LABEL.get(x.get('topic')) if isinstance(globals().get('LABEL'), dict) else '') or ''
        if lab: k.append(lab.lower())
        k = [w for w in k if not re.search(r'\bfree\b', w)][:9]
    return ', '.join(dict.fromkeys(k))


def article_data(x):
    """schema.org NewsArticle block so search engines can read the story."""
    url = f'{SITE}/quartzsite/s/{x["slug"]}/'
    d = {'@context': 'https://schema.org', '@type': 'NewsArticle', 'headline': (x['title'] or '')[:110],
         'description': seo_desc(x), 'image': [IMG], 'mainEntityOfPage': url,
         'author': {'@type': 'Organization', 'name': NAME, 'url': SITE + '/quartzsite/'},
         'publisher': {'@type': 'Organization', 'name': NAME, 'url': SITE + '/quartzsite/',
                       'logo': {'@type': 'ImageObject', 'url': IMG}}}
    if seo_keywords(x): d['keywords'] = seo_keywords(x)
    if x.get('date'): d['datePublished'] = d['dateModified'] = x['date']
    return json.dumps(d, ensure_ascii=False).replace('</', '<\\/')


def article_html(x):
    """The story's own text, readable without scripts."""
    out = [f'<h1>{e(x["title"])}</h1>']
    if x.get('dek'): out.append(f'<p><em>{e(x["dek"])}</em></p>')
    for p in x.get('body') or []:
        if isinstance(p, str) and p.strip(): out.append(f'<p>{e(p)}</p>')
    links = [f'<li><a href="{e(s.get("url"))}">{e(s.get("outlet") or s.get("title") or s.get("url"))}</a></li>'
             for s in (x.get('sources') or []) if isinstance(s, dict) and str(s.get('url') or '').startswith('http')]
    if links: out.append('<h2>Sources</h2><ul>' + ''.join(links) + '</ul>')
    return ''.join(out)


def page(x):
    slug = x['slug']; url = f'{SITE}/quartzsite/s/{slug}/'; to = f'/quartzsite/?story={slug}'
    t, d, kw = e(x['title']), e(seo_desc(x)), seo_keywords(x)
    kwtag = f'<meta name="keywords" content="{e(kw)}">\n' if kw else ''
    pub = f'<meta property="article:published_time" content="{e(x.get("date"))}">\n' if x.get('date') else ''
    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{t} · {NAME}</title>
<meta name="description" content="{d}">
{kwtag}<link rel="canonical" href="{url}">
<link rel="alternate" type="application/rss+xml" title="{NAME}" href="{SITE}/quartzsite/feed.xml">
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
{pub}<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{t}">
<meta name="twitter:description" content="{d}">
<meta name="twitter:image" content="{IMG}">
<script type="application/ld+json">{article_data(x)}</script>
<script>location.replace({json.dumps(to)})</script>
<link rel="stylesheet" href="/network-type.css?v=20261214a"><link rel="stylesheet" href="/network-reading.css?v=20261214a">
</head><body style="font-family:Georgia,serif;max-width:640px;margin:40px auto;padding:0 16px">
<main>{article_html(x)}{LINKS.more(x['slug']) if LINKS else ''}</main><p><a href="{to}">Read on the {NAME}</a></p><p><a href="/quartzsite/">{NAME}</a></p>
</body></html>
'''


def write_if_changed(p, text):
    if not os.path.exists(p) or open(p, encoding='utf-8').read() != text:
        os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'w', encoding='utf-8').write(text); return 1
    return 0


def listed(L):
    return sorted([x for x in L if re.fullmatch(r'\d{4}-\d{2}-\d{2}', str(x.get('date') or ''))], key=lambda x: x['date'], reverse=True)


def sitemaps(L):
    S = listed(L)
    x_ = lambda v: html.escape(str(v or ''), quote=False)
    top = S[0]['date'] if S else '2026-12-01'
    rows = [f'<url><loc>{SITE}/quartzsite/</loc><lastmod>{top}</lastmod><changefreq>daily</changefreq><priority>1.0</priority></url>',
            f'<url><loc>{SITE}/quartzsite/s/</loc><lastmod>{top}</lastmod><changefreq>daily</changefreq><priority>0.8</priority></url>',
            f'<url><loc>{SITE}/quartzsite/standards/</loc></url>']
    rows += [f'<url><loc>{SITE}/quartzsite/s/{x_(x["slug"])}/</loc><lastmod>{x["date"]}</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>' for x in S]
    write_if_changed(os.path.join(QZ, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + '\n'.join(rows) + '\n</urlset>\n')
    cut = (datetime.now(timezone.utc).date() - timedelta(days=2)).isoformat()
    rows = [f'<url><loc>{SITE}/quartzsite/s/{x_(x["slug"])}/</loc><news:news><news:publication><news:name>{x_(NAME)}</news:name><news:language>en</news:language></news:publication><news:publication_date>{x["date"]}</news:publication_date><news:title>{x_(x["title"])}</news:title></news:news></url>' for x in S if x['date'] >= cut]
    write_if_changed(os.path.join(QZ, 'news-sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n' + '\n'.join(rows) + ('\n' if rows else '') + '</urlset>\n')
    rfc = lambda d: format_datetime(datetime(int(d[:4]), int(d[5:7]), int(d[8:10]), 12, tzinfo=timezone.utc))
    items = [f'<item><title>{x_(x["title"])}</title><link>{SITE}/quartzsite/s/{x_(x["slug"])}/</link><guid isPermaLink="true">{SITE}/quartzsite/s/{x_(x["slug"])}/</guid><pubDate>{rfc(x["date"])}</pubDate><description>{x_(x.get("dek"))}</description></item>' for x in S[:50]]
    built = f'<lastBuildDate>{rfc(S[0]["date"])}</lastBuildDate>' if S else ''
    write_if_changed(os.path.join(QZ, 'feed.xml'), f'<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>{x_(NAME)}</title><link>{SITE}/quartzsite/</link><description>{x_(NAME)}: latest stories</description><language>en-us</language>{built}<atom:link href="{SITE}/quartzsite/feed.xml" rel="self" type="application/rss+xml"/>\n' + '\n'.join(items) + '\n</channel></rss>\n')


def main():
    # Stories live in the STORIES array of quartzsite/index.html (the same template as New York City Scream).
    h = open(os.path.join(QZ, 'index.html'), encoding='utf-8').read()
    i = h.find('const STORIES=')
    d = json.JSONDecoder().raw_decode(h, i + len('const STORIES='))[0] if i > -1 else []
    ok = lambda x: isinstance(x, dict) and x.get('title') and re.fullmatch(r'[a-z0-9-]+', str(x.get('slug') or ''))
    cur = [x for x in d if ok(x)]
    ap = os.path.join(QZ, 'data', 'story-archive.json')
    try: arc = json.load(open(ap, encoding='utf-8'))
    except Exception: arc = []
    try: arc += json.load(open(os.path.join(QZ, 'data', 'archive.json'), encoding='utf-8'))
    except Exception: pass
    have = {x['slug'] for x in cur}
    L = cur + [x for x in arc if ok(x) and x['slug'] not in have]  # current stories win over older copies
    write_if_changed(ap, json.dumps(listed(L) + [x for x in L if x not in listed(L)], ensure_ascii=False, indent=1) + '\n')
    global LINKS
    LINKS = seo_links.Links(QZ, SITE + '/quartzsite', NAME, '/quartzsite/')
    LINKS.arrange(listed(L))
    n = sum(write_if_changed(os.path.join(QZ, 's', x['slug'], 'index.html'), page(x)) for x in L)
    LINKS.index(IMG)
    sitemaps(L)
    print('share pages written:', n, 'stories:', len(L))

if __name__ == '__main__': main()
