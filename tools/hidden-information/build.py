"""Writes three pages under hidden-information-tools/: directory/, clandestine-intelligence/ and social-media/.

Edit tools.json (the directory), social-guides.json (the 16 guides) or the three templates here, then run:
    python3 tools/hidden-information/build.py && node tools/hidden-information/check.js
Never edit the finished pages by hand. Colors, fonts and masthead come from hidden-information-tools/index.html.
"""
from html import escape as e
from pathlib import Path
from urllib.parse import urlsplit
import json, re

here = Path(__file__).resolve().parent
site = here.parent.parent / 'hidden-information-tools'
hub = (site / 'index.html').read_text(encoding='utf-8')
fonts = re.search(r'<link rel="preconnect".*?rel="stylesheet">', hub, re.S).group(0)
css = re.search(r'<style>\n(?:/\*.*?\*/\n)?(.*?)</style>', hub, re.S).group(1)
rows = set(re.findall(r'<details id="([^"]+)"', hub))

METHODS = ['Browser', 'Desktop app', 'Extension', 'Technical setup']
ACCESS = ['Public web', 'No-cost option', 'Account or limits', 'License or institution', 'Case access']
# Tools that already have their own row on the Hidden Information Tools page.
SAME_TOOL = {106: 'power-grid-hum', 108: 'shadow-finder', 110: 'invisible-ai-watermarks', 113: 'auto-archiver', 2: 'tineye', 3: 'forensically', 5: 'exiftool', 32: 'suncalc', 41: 'invid-weverify', 42: 'mediainfo', 52: 'sonic-visualiser'}
# The 25 tools on the Clandestine Intelligence page, five to a topic, in id order from 101.
TOPICS_25 = [('digital-forensics', 'Digital forensics'), ('picture-and-sound', 'Picture and sound'), ('media-and-archives', 'Media and archives'),
             ('money-and-shipping', 'Money and shipping'), ('source-protection', 'Source protection')]
PRINT='''
@media print{:root{color-scheme:light}body,.box,details,summary,.out dl,pre,#portfolio-head>.mast{background:none!important;color:#000!important;box-shadow:none!important;text-shadow:none!important}body *,#portfolio-head>.mast .mname,#portfolio-head>.mast .msub span{color:#000!important;text-shadow:none!important}.box,details{border-color:#999!important}.row,.save,.remove,.three,.two,#checks,label,footer,.mflags,.skip,.no-print,summary:after{display:none!important}details::details-content{content-visibility:visible!important;height:auto!important;block-size:auto!important}.rows li{break-inside:avoid;padding-right:0}}
'''
SAME_GUIDE = {3: 'adobe-content-authenticity-inspect', 13: 'mw-metadata'}
assert rows >= set(SAME_TOOL.values()) | set(SAME_GUIDE.values())


def out(url, label):
    u = urlsplit(url)
    if u.scheme != 'https' or not u.hostname or u.username or u.password:
        raise ValueError('Unexpected address: ' + url)
    return f'<a href="{e(url)}" target="_blank" rel="noopener noreferrer">{e(label)}</a>'


def here_link(slug):
    return f'<a href="/hidden-information-tools/#{slug}">Notes on this site</a>'


def options(items):
    return ''.join(f'<option value="{e(i)}">{e(i)}</option>' for i in items)


def group(items, key):
    g = {}
    for i in items:
        g.setdefault(i[key], []).append(i)
    return g


def page(template, **parts):
    t = (here / template).read_text(encoding='utf-8')
    for k, v in dict(parts, FONTS=fonts, CSS=css, PRINT=PRINT.strip()).items():
        t = t.replace(f'<!--{k}-->', v)
    assert not re.search(r'<!--[A-Z_]+-->', t)
    words = re.sub(r'https://\S+|Free Music Archive', '', t)
    assert not re.search(r'\bfree\b', words, re.I), 'The word "free" is never used on this site, except inside a proper name.'
    return t


# Directory
tools = json.loads((here / 'tools.json').read_text(encoding='utf-8'))
# Permanent IDs also appear in bookmarks and shortlists. Keep the second collection at 576–625.
ids = {t['id'] for t in tools}
assert len(ids) == len(tools) and ids >= set(range(1,126)) | set(range(576,626))
for field in ('name', 'url'):
    assert len({t[field].casefold() for t in tools}) == len(tools), field
assert all(t['method'] in METHODS and t['access'] in ACCESS for t in tools)


def tool(t, featured=False):
    host = urlsplit(t['url']).hostname.removeprefix('www.')
    ref_label = 'More about it'
    if 576 <= t['id'] <= 625:
        ref_label = 'Source code' if urlsplit(t['reference']).hostname == 'github.com' else 'Project information'
    more = [out(t['reference'], ref_label)] if t['reference'] != t['url'] else []
    if t['id'] in SAME_TOOL:
        more.append(here_link(SAME_TOOL[t['id']]))
    if featured:
        more.insert(0, f'<a href="/hidden-information-tools/directory/#tool-{t["id"]}" aria-label="View {e(t["name"])} in the full list to save it">View and save</a>')
    more = f'<p class="more">{" ".join(more)}</p>' if more else ''
    if featured:
        return (f'<li data-id="{t["id"]}"><div class="name">{out(t["url"], t["name"])}<span>{e(host)}</span></div>'
                f'<p>{e(t["task"])}</p><p class="how">{e(t["method"])} · {e(t["access"])}</p>{more}</li>')
    return (f'<li id="tool-{t["id"]}" data-id="{t["id"]}"><div class="name">{out(t["url"], t["name"])}<span>{e(host)}</span></div>'
            f'<p>{e(t["task"])}</p><p class="how">{e(t["method"])} · {e(t["access"])}</p>{more}'
            f'<button type="button" class="plain save js" aria-pressed="false" aria-label="Save {e(t["name"])} to your shortlist">Save</button></li>')


groups = group(tools, 'category')
def group_anchor(items):
    return ' id="forensics"' if any(t['id'] == 576 for t in items) else ''


listing = ''.join(
    f'<details class="cat"{group_anchor(ts)} data-cat="{e(c)}"><summary><span><b>{e(c)}</b><small>{e(", ".join(t["name"] for t in ts[:3]))} and others</small></span></summary>'
    f'<ul class="rows">{"".join(map(tool, ts))}</ul></details>\n' for c, ts in groups.items())
data = json.dumps(tools, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
(site / 'directory').mkdir(exist_ok=True)
(site / 'directory/index.html').write_text(
    page('directory.template.html', COUNT=str(len(tools)), GROUPS=str(len(groups)), ROWS=listing, DATA=data, CATEGORIES=options(groups), METHODS=options(METHODS), ACCESS=options(ACCESS)), encoding='utf-8')

# Clandestine Intelligence: the same records, numbers 101 to 125
by_id = {t['id']: t for t in tools}
listing = ''.join(
    f'<details class="cat" id="{slug}"><summary><span><b>{e(label)}</b><small>{e(", ".join(by_id[i]["name"] for i in range(101 + n * 5, 106 + n * 5)))}</small></span></summary>'
    f'<ul class="rows">{"".join(tool(by_id[i], True) for i in range(101 + n * 5, 106 + n * 5))}</ul></details>\n' for n, (slug, label) in enumerate(TOPICS_25))
(site / 'clandestine-intelligence').mkdir(exist_ok=True)
(site / 'clandestine-intelligence/index.html').write_text(page('clandestine.template.html', COUNT=str(len(tools)), ROWS=listing), encoding='utf-8')

# Social Media Inspector
guides = json.loads((here / 'social-guides.json').read_text(encoding='utf-8'))


def guide(g):
    links = [out(g['url'], g['label'])]
    if g.get('guide'):
        links.append(out(g['guide'], 'Guide'))
    if g['id'] in SAME_GUIDE:
        links.append(here_link(SAME_GUIDE[g['id']]))
    return f'<li><h3>{e(g["question"])}</h3><p>{e(g["description"])}</p><p class="more">{" ".join(links)}</p></li>'


topics = group(guides, 'topic')
listing = ''.join(
    f'<details class="cat" data-cat="{e(c)}"><summary><span><b>{e(c)}</b><small>{e(", ".join(g["label"] for g in gs))}</small></span></summary>'
    f'<ul class="rows">{"".join(map(guide, gs))}</ul></details>\n' for c, gs in topics.items())
(site / 'social-media').mkdir(exist_ok=True)
(site / 'social-media/index.html').write_text(page('social-media.template.html', GUIDES=listing, TOPICS=options(topics)), encoding='utf-8')
# One page for each list in lists/index.json, its entries in lists/<slug>.json
COSTS = ['No charge', 'No charge, paid plan available', 'Included with the device or service', 'Buy the device', 'Device plus monthly plan', 'Paid plan', 'Paid', 'See the maker’s site']
KEYS = {'id', 'name', 'category', 'does', 'runs', 'cost', 'url', 'keywords', 'checked', 'note'}
for info in json.loads((here / 'lists/index.json').read_text(encoding='utf-8')):
    items = json.loads((here / 'lists' / (info['slug'] + '.json')).read_text(encoding='utf-8'))
    assert [i['id'] for i in items] == list(range(1, len(items) + 1)), info['slug']
    for field in ('name', 'url'):
        values = [i[field].lower() for i in items]
        assert len(set(values)) == len(values), (info['slug'], field)
    assert all(set(i) <= KEYS and i['cost'] in COSTS for i in items), info['slug']

    def entry(i):
        host = urlsplit(i['url']).hostname.removeprefix('www.')
        note = f'<p class="how">{e(i["note"])}</p>' if i.get('note') else ''
        return (f'<li id="item-{i["id"]}" data-id="{i["id"]}" data-cost="{e(i["cost"])}" data-words="{e(i["keywords"])}"><div class="name">{out(i["url"], i["name"])}<span>{e(host)}</span></div>'
                f'<p>{e(i["does"])}</p>{note}<p class="how">{e(i["runs"])} · {e(i["cost"])}</p>'
                f'<button type="button" class="plain save js" aria-pressed="false" aria-label="Save {e(i["name"])} to your shortlist">Save</button></li>')

    by_category = group(items, 'category')
    listing = ''.join(
        f'<details class="cat" data-cat="{e(c)}"><summary><span><b>{e(c)}</b><small>{e(", ".join(i["name"] for i in xs[:3]))}{" and others" if len(xs) > 3 else ""}</small></span></summary>'
        f'<ul class="rows">{"".join(map(entry, xs))}</ul></details>\n' for c, xs in by_category.items())
    days = sorted({i['checked'] for i in items})
    assert len(days) == 1, 'Say each day in the template before mixing dates.'
    year, month, day = map(int, days[0].split('-'))
    months = 'January February March April May June July August September October November December'.split()
    (site / info['slug']).mkdir(exist_ok=True)
    (site / info['slug'] / 'index.html').write_text(page(
        'list.template.html', ROWS=listing, SLUG=info['slug'], TITLE=e(info['title']), BAND=e(info['band']), NOUN=info['noun'], ABOUT=e(info['about']), INTRO=e(info['intro']),
        RULE=e(info['rule']), ASK=e(info['ask']), TRY=e(info['try']), COUNT=str(len(items)), GROUPS=str(len(by_category)), CHECKED=f'{months[month - 1]} {day}, {year}',
        CATEGORIES=options(by_category), COSTS=options([c for c in COSTS if any(i['cost'] == c for i in items)])), encoding='utf-8')
    print(info['slug'], len(items), 'entries in', len(by_category), 'categories')
print(len(tools), 'tools in', len(groups), 'categories;', len(guides), 'guides in', len(topics), 'topics')
