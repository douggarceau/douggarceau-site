#!/usr/bin/env python3
"""Build seattle-desk/data/band-links.json: verified public band links already
published on The Guitar Doug Report (SEATTLE MUSIC LINKS block and
data/network.json) and story-queue band sites, keyed by normalized band name.
Usage: python3 build_band_links.py <seattlesinner repo dir>"""
import html, json, os, re, sys, unicodedata

def norm(s):
    s = unicodedata.normalize('NFKD', html.unescape(s or '')).encode('ascii', 'ignore').decode().lower()
    s = s.replace('&', ' and ').replace("'", '').replace('\u2019', '')
    s = re.sub(r'[^a-z0-9]+', ' ', s).strip()
    return re.sub(r'^the ', '', s)

def kind(u):
    h = re.sub(r'^https?://(www\.)?', '', u).split('/')[0]
    for k, lab in [('bandcamp', 'Bandcamp'), ('instagram', 'Instagram'), ('facebook', 'Facebook'),
                   ('spotify', 'Spotify'), ('music.apple', 'Apple Music'), ('youtube', 'YouTube'),
                   ('youtu.be', 'YouTube'), ('soundcloud', 'SoundCloud'), ('linktr', 'Linktree'), ('tiktok', 'TikTok')]:
        if k in h:
            return lab
    return 'Official site'

repo = sys.argv[1]
out = {}
def add(name, url, src):
    if not url or not url.startswith('http'):
        return
    k = norm(name)
    if not k:
        return
    lst = out.setdefault(k, {'name': html.unescape(name).strip(), 'links': []})
    if url not in [l['url'] for l in lst['links']]:
        lst['links'].append({'url': url, 'label': kind(url), 'src': src})

h = open(os.path.join(repo, 'index.html'), encoding='utf-8').read()
i, j = h.find('SEATTLE MUSIC LINKS START'), h.find('SEATTLE MUSIC LINKS END')
for url, txt in re.findall(r'<a [^>]*href="([^"]+)"[^>]*>(.*?)</a>', h[i:j], re.S):
    txt = re.sub(r'<[^>]+>', '', txt).strip()
    if txt:
        add(txt, url, 'Seattle music links')
net = json.load(open(os.path.join(repo, 'data', 'network.json')))
for b in net.get('bands', []):
    add(b.get('name', ''), b.get('url') or b.get('link') or b.get('site'), 'Band network')
try:
    q = json.load(open(os.path.join(repo, 'research', 'story-queue.json')))
    for it in q.get('items', []):
        add(it.get('subject', ''), it.get('band_site'), 'Story queue')
except FileNotFoundError:
    pass
dest = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'band-links.json')
json.dump({'note': 'Links already published on The Guitar Doug Report, keyed by normalized band name.', 'bands': out},
          open(dest, 'w'), ensure_ascii=False, indent=0)
print(len(out), 'names with links')
