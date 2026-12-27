#!/usr/bin/env python3
"""Rebuild the AI Career Training section of /index.html from course.json and the newest
ai-training/lessons/YYYY-MM-DD.json, and write a permanent page for every day of job lessons.
Run after changing any of those files or ai-jobs/jobs.json:  python3 ai-training/build.py"""
import datetime, glob, hashlib, html, json, os, re
here = os.path.dirname(os.path.abspath(__file__))
page = os.path.join(here, '..', 'index.html')
data = json.load(open(os.path.join(here, 'course.json'), encoding='utf-8'))
jobs = {x['id']: x for x in json.load(open(os.path.join(here, '..', 'ai-jobs', 'jobs.json'), encoding='utf-8'))['listings']}
days = [json.load(open(f, encoding='utf-8')) for f in sorted(glob.glob(os.path.join(here, 'lessons', '*.json')), reverse=True)]

def text(s):
    """Escape, then allow **bold**, `code` and [words](/path) only."""
    s = html.escape(s, quote=False)
    s = re.sub(r'`([^`]+)`', r'<code>\1</code>', s)
    s = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', s)
    return re.sub(r'\[([^\]]+)\]\((/[\w./#-]*|#[\w-]+)\)',
                  lambda m: f'<a href="{m[2]}"{" download" if m[2].endswith(".csv") else ""}>{m[1]}</a>', s)

def block(b):
    (kind, v), = b.items()
    if kind == 'p': return f'<p>{text(v)}</p>'
    if kind == 'copy': return f'<div class="cp"><pre>{html.escape(v, quote=False)}</pre></div>'
    if kind == 'quote': return f'<blockquote>{html.escape(v, quote=False)}</blockquote>'
    if kind in ('list', 'olist'):
        tag = 'ul' if kind == 'list' else 'ol'
        return f'<{tag}>' + ''.join(f'<li>{text(x)}</li>' for x in v) + f'</{tag}>'
    raise ValueError(kind)

def blocks(bs): return ''.join(map(block, bs))
def answer(bs): return f'<details class="an"><summary><span>Answer</span></summary><div class="in">{blocks(bs)}</div></details>'

def out_link(url, words):
    assert url.startswith('https://'), url
    return f'<a href="{html.escape(url)}" target="_blank" rel="noopener">{html.escape(words)}</a>'

def video(v):
    return (f'<h4>Video</h4><p>{out_link(v["url"], v["title"])}</p>'
            f'<p>{html.escape(v["by"])}. Running time {html.escape(v["length"])}. {html.escape(v["note"])}</p>')

def practice_and_test(s):
    out = []
    for p in s.get('practice', []):
        out += [f'<h4>{html.escape(p["title"])}</h4>', blocks(p['task']), answer(p['answer'])]
    if s.get('test'):
        out.append('<h4>Test</h4><ol class="qs">')
        out += [f'<li><p>{text(t["q"])}</p>{answer(t["a"])}</li>' for t in s['test']]
        out.append('</ol>')
    return out

def requirement(x):
    x = {'text': x} if isinstance(x, str) else x
    more = f' <a class="more" href="/#{x["lesson"]}">Lesson on this</a>' if x.get('lesson') else ''
    return f'<li><b>{html.escape(x["text"])}.</b> {html.escape(x.get("explain", ""))}{more}</li>'

def job_lesson(s):
    """One featured job. Requirements come from ai-jobs/jobs.json; the lesson keeps a copy for when the listing closes."""
    job = jobs.get(s['job'])
    if job:
        s['requirements'] = job.get('requirements', [])
    closed = job.get('closed') if job else None
    sources = []
    for name, url in s['sources']:
        if closed and url == job['url']:
            continue
        sources.append(out_link(url, name))
    status = '<p class="fine">Archived lesson. This job listing has closed.</p>' if closed else ''
    citations = '<p class="fine">Sources: ' + ', '.join(sources) + '.</p>' if sources else ''
    out = [f'<details id="training-job-{s["job"]}"><summary><span>{html.escape(s["title"])}</span></summary><div class="in">',
           '<h4 class="co">The company</h4>', block({'list': s['company']}),
           status, citations,
           '<h4>What the posting asks for</h4><ul>', *map(requirement, s['requirements']), '</ul>',
           '<h4>You must know:</h4>', block({'list': s['know']}), video(s['video']), *practice_and_test(s)]
    return ''.join(out) + '</div></details>'

def long_date(d): return datetime.date.fromisoformat(d).strftime('%B %-d, %Y')

def day(d, newest):
    """One dropdown per day. The newest is on the page and open; earlier days load from their own page when opened."""
    url = f'/ai-training/lessons/{d["date"]}/'
    if newest: return f'<details class="day" open><summary><span>{long_date(d["date"])}</span></summary><div class="in">' + '\n'.join(map(job_lesson, d['lessons'])) + '</div></details>'
    links = ''.join(f'<li><a href="{url}#training-job-{x["job"]}">{html.escape(x["title"])}</a></li>' for x in d['lessons'])
    return f'<details class="day" data-src="{url}"><summary><span>{long_date(d["date"])}</span></summary><div class="in"><ul class="plain">{links}</ul></div></details>'

js = open(os.path.join(here, 'lessons.js'), 'rb').read()
script = f'<script src="/ai-training/lessons.js?v={hashlib.sha256(js).hexdigest()[:8]}" defer></script>'

def lesson(s, label=''):
    out = [f'<details id="training-{s["id"]}"><summary><span>{html.escape(label + s["title"])}</span></summary><div class="in">',
           '<h4>You must know:</h4>', block({'list': s['know']})]
    if s.get('video'): out.append(video(s['video']))
    out += practice_and_test(s)
    if s.get('lessons'):
        out.append('<h4>More lessons in this skill</h4>' + ''.join(lesson(x) for x in s['lessons']))
    return ''.join(out) + '</div></details>'

def ids(ss):
    for s in ss:
        yield s['id']
        yield from ids(s.get('lessons', []))
more = data.get('more', [])
all_ids = list(ids(data['skills'] + [x for g in more for x in g['skills']]))
assert len(all_ids) == len(set(all_ids)), 'two lessons share an id'

out = ['<!-- training:start (generated by ai-training/build.py from ai-training/course.json; do not edit by hand) -->',
       f'<section class="box jb tr" id="ai-training" aria-labelledby="h-training"><details class="whole"><summary><h2 id="h-training">{html.escape(data["title"])}</h2></summary><div class="tr">']
out += [f'<p class="lead">{text(x)}</p>' for x in data['lead']]
if days:
    out.append('<h3>Lessons for Each Day’s Jobs</h3>')
    out += [day(d, n == 0) for n, d in enumerate(days)]
out.append(f'<h3>{html.escape(data["lesson"])}</h3>')
out += [lesson(s, f'Skill {n}: ') for n, s in enumerate(data['skills'], 1)]
n = len(data['skills'])
for g in more:
    out.append(f'<h3>{html.escape(g["title"])}</h3>')
    out += [lesson(s, f'Skill {i}: ') for i, s in enumerate(g['skills'], n + 1)]
    n += len(g['skills'])
out.append(f'<p class="fine">{text(data["fine"])}</p></div></details></section>')
out.append(script)
out.append('<!-- training:end -->')
src = open(page, encoding='utf-8').read()
new, n = re.subn(r'<!-- training:start.*?<!-- training:end -->', lambda m: '\n'.join(out), src, flags=re.S)
assert n == 1, 'training markers not found in index.html'
open(page, 'w', encoding='utf-8').write(new)
print('training section rebuilt:', len(all_ids), 'skills,', len(days), 'days of job lessons')

# Permanent pages: /ai-training/lessons/<date>/ and the list of days. They use the home page's own styles and masthead.
style = re.search(r'<style>.*?</style>', new, re.S)[0]
mast = re.search(r'<div class="mast">.*?<span class="mflags"[^>]*></span>\s*</div>', new, re.S)[0].replace('<h1 class="mname" id="name">DOUG GARCEAU</h1>', '<p class="mname"><a href="/" style="text-decoration:none">DOUG GARCEAU</a></p>')
fonts = re.search(r'<link href="https://fonts.googleapis.com[^>]*>', new)[0]

def page_html(title, url, body):
    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{html.escape(title)}</title><meta name="description" content="{html.escape(title)}: the company, what the posting asks for, a professional video, practice and a test."><link rel="canonical" href="https://douggarceau.com{url}">
{fonts}
{style}</head>
<body><!-- generated by ai-training/build.py; do not edit by hand -->
<header class="wrap" id="portfolio-head">{mast}</header>
<main id="top" class="wrap"><section class="box jb tr" id="ai-training"><h1 class="tt">{html.escape(title)}</h1>
<p class="lead"><a href="/#ai-training">AI Career Training</a> · <a href="/#ai-jobs">Companies Hiring for AI Work</a></p>
{body}</section></main>
<footer><div class="wrap"><span>© 2026 Doug Garceau AI Labs · Site built by Doug Garceau</span></div></footer>
<script>(function(){{function o(){{var t=document.getElementById(location.hash.slice(1));if(t&&t.tagName==="DETAILS"){{t.open=true;t.scrollIntoView()}}}}addEventListener("hashchange",o);o()}})();</script>
{script}</body></html>
'''

def write(folder, text_):
    os.makedirs(folder, exist_ok=True)
    open(os.path.join(folder, 'index.html'), 'w', encoding='utf-8').write(text_)

root = os.path.join(here, 'lessons')
for d in days:
    name = f'Lessons for the Jobs of {long_date(d["date"])}'
    write(os.path.join(root, d['date']), page_html(name, f'/ai-training/lessons/{d["date"]}/', '\n'.join(map(job_lesson, d['lessons']))))
    json.dump(d, open(os.path.join(root, d['date'] + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
rows = ''.join(f'<li><a href="/ai-training/lessons/{d["date"]}/">{long_date(d["date"])}: {html.escape("; ".join(x["title"] for x in d["lessons"]))}</a></li>' for d in days)
write(root, page_html('Lessons by Job Date', '/ai-training/lessons/', f'<ul class="plain">{rows}</ul>'))

# Every lesson page is listed in the site map.
smap = os.path.join(here, '..', 'sitemap.xml')
xml = open(smap, encoding='utf-8').read()
for u in ['/ai-training/lessons/'] + [f'/ai-training/lessons/{d["date"]}/' for d in days]:
    loc = f'<url><loc>https://douggarceau.com{u}</loc></url>'
    if loc not in xml: xml = xml.replace('</urlset>', loc + '\n</urlset>')
open(smap, 'w', encoding='utf-8').write(xml)
