#!/usr/bin/env python3
"""Builds the data for /ri-government/ from the two published government files.

  python3 ri-government/build.py <rhode-island-hurricane checkout> <jamestown-island-news checkout>

Reads only data/gov.json and data/ri-towns.geojson, the PUBLIC copies. Never point it at the
signed-in or members copies: payroll names and direct staff contacts must not land in this repo.
Writes state.json and jamestown/jamestown.json. Any broken join stops the build."""
import json, math, re, sys
from pathlib import Path
HERE = Path(__file__).parent
RI, JT = Path(sys.argv[1]), Path(sys.argv[2])
load = lambda p: json.loads(Path(p).read_text())
d, j = load(RI/'data/gov.json'), load(JT/'data/gov.json')
assert d['tier'] == 'free', 'use the public file only'
curated, probs = load(HERE/'source/jamestown.json'), load(HERE/'source/problems.json')['items']
def dump(p, x): Path(p).write_text(json.dumps(x, ensure_ascii=False, separators=(',', ':')))

# ---- state
ag = {a['id']: a for a in d['agencies']}
svc = {s['name']: s for s in d['judicial']['services']}
def route(s):
    k, _, rest = s.partition(':')
    if k == 't': return {'k': 'town', 'note': rest}
    if k == 's': return {'k': 'reps'}
    if k == 'n':
        n, l = rest.split('|'); return {'k': 'call', 'phone': n, 'name': l}
    key, _, note = rest.partition(':')
    if k == 'a': x = ag[key]
    elif k == 'c': x = svc[rest]; note = ''
    elif k == 'q': x = next(q for q in d['quasi'] if q['name'].startswith(key))
    return {'k': 'office', 'name': x['name'].replace(' general information / pay a ticket', ''), 'phone': x['phone'], 'url': x['url'], 'note': note}
problems = [{'q': q, 'w': w, 'to': [route(r) for r in to]} for q, w, to in probs]
agencies = [{'name': a['name'], 'does': a['does'], 'phone': a['phone'], 'url': a['url'], 'w': ' '.join(v['name'] for v in a.get('divisions', []))} for a in d['agencies'] if a.get('does')]

names = {t['name'] for t in d['towns']}
geo = load(RI/'data/ri-towns.geojson')['features']
assert {f['properties']['name'] for f in geo} == names and len(names) == 39
rings = lambda g: g['coordinates'] if g['type'] == 'Polygon' else [r for p in g['coordinates'] for r in p]
pts = [p for f in geo for r in rings(f['geometry']) for p in r]
x0, y1 = min(p[0] for p in pts), max(p[1] for p in pts)
kx = math.cos(math.radians(41.6)); W = 600; sc = W/((max(p[0] for p in pts)-x0)*kx)
H = round((y1-min(p[1] for p in pts))*sc)
def path(g):
    out = ''
    for r in rings(g):
        last = None; seg = []
        for p in r:
            q = (round((p[0]-x0)*kx*sc, 1), round((y1-p[1])*sc, 1))
            if last is None or math.dist(q, last) > .8: seg.append(q); last = q
        if len(seg) > 3: out += 'M' + 'L'.join(f'{a:g} {b:g}' for a, b in seg) + 'Z'
    return out
shape = {f['properties']['name']: path(f['geometry']) for f in geo}

won = {(c, str(e['district'])): e for c in ('house', 'senate') for e in d['election'][c]}
reps = []
for l in d['legislators']:
    e = won[(l['chamber'].lower(), l['district'])]
    ts = [t.strip() for t in re.split(r'[,.]', l['towns']) if t.strip()]
    assert set(ts) <= names, ts
    r = {'c': l['chamber'], 'd': l['district'], 'name': re.sub(r'^(Senator|Representative) ', '', l['name']).replace("W.O'", "W. O'"), 'party': l['party'], 'email': l['email'], 'phone': l['phone'], 'url': l['url'], 'towns': ts}
    if 'incumbent leading' not in e['incumbent_status']: r['next'] = e['leading'][0]
    reps.append(r)
covered = {t for r in reps for t in r['towns']}; assert covered == names, names-covered
sites = {}
for s in d['sites']:
    t = s['town'].split(' (')[0]
    assert t in names, t
    sites.setdefault(t, []).append({'name': s['name'], 'what': s['what'], 'url': s['url']})
towns = [{'name': t['name'], 'path': shape[t['name']], 'hall': t['hall'], 'address': t['address'], 'phone': t['phone'], 'url': t['url'], 'leader': t['leader'], 'agendas': t['agendas_url'], 'school': t['district']['name'], 'super': t['district']['super'], 'sites': sites.get(t['name'], [])} for t in d['towns']]

B = d['budget']; assert sum(f['general_revenue'] for f in d['functions']) == B['general_revenue']
bs = d['boards_summary']
state = {'checked': d['checked'], 'map': [W, H], 'problems': problems, 'agencies': agencies, 'towns': towns, 'reps': reps,
 'offices': [{'office': e['office'], 'now': e['incumbent'], 'next': e['leading'][0]} for e in d['election']['statewide']],
 'budget': {'fy': B['fy'], 'all': B['total_all_funds'], 'general': B['general_revenue'], 'url': B['source_url'], 'parts': [[f['function'], f['general_revenue'], f['all_funds']] for f in d['functions']]},
 'overtime': {'years': [[y, ot] for y, ot, _ in d['overtime']['by_year'] if y <= d['overtime']['full_year']], 'jobs': d['insights']['ot_vs_hire'], 'load': d['insights']['load'], 'share': d['insights']['ot_top10_share'], 'url': d['payroll']['source_url']},
 'seats': {'boards': bs['boards'], 'listed': bs['members'], 'expired': bs['expired'], 'empty': bs['vacancies']},
 'boards': [{'name': b['name'], 'does': b['purpose'], 'seats': b['seats'], 'by': b['appointed_by'], 'met': b['meetings_12mo'], 'law': b['statute_url']} for b in d['keyboards']['boards'].values()]}
dump(HERE/'state.json', state)

# ---- Jamestown
P = {p['id']: p for p in j['projects_and_decisions']}
assert set(P) == set(curated['projects']), set(P) ^ set(curated['projects'])
projects = []
for i, (stage, topic, line) in curated['projects'].items():
    p = P[i]; news = curated['news'].get(i)
    projects.append({'title': p['title'], 'stage': stage, 'topic': topic, 'line': line, 'who': p['responsible_body'], 'date': p['record_date'], 'detail': '' if news else p['summary'], 'url': news or p['source'], 'where': '' if news else p['source_locator'], 'news': bool(news)})
calls = []
for q, w, dep, pos, label in curated['calls']:
    x = next(c for c in j['contacts'] if any(r['department'] == dep and r['position'] == pos for r in c['roles']))
    assert re.match(r'401-', x['phone']), label
    calls.append({'q': q, 'w': w, 'office': label, 'phone': x['phone'], 'url': x['source']})
amt = {b['name']: b['amount_usd'] for b in j['budgets']}
parts = [['Schools', amt['School total including additional funds and debt']]] + [[n, amt[k]] for n, k in (('Police, fire and safety', 'Public safety'), ('General government', 'General government operating functions'), ('Public works', 'Public works'), ('Town debt', 'Town debt service'), ('Town building projects', 'Town capital improvement'), ('Parks and senior services', 'Parks/recreation and senior services'), ('Library', 'Library including state aid'), ('Finance office', 'Finance'))]
total = amt['Combined town and school']; rest = total - sum(v for _, v in parts)
assert 0 <= rest < 200000; parts.append(['Other town costs, not itemized in our file', rest])
rate = float(re.search(r'real estate \$([\d.]+) per \$1,000', j['rates_and_financial_links'][0]['detail'])[1])
papers = []
for r in j['recent_meeting_record_index']:
    c = r['category_paths'][0]; t = r['title']; m = re.match(r'(\d\d)-(\d\d)-(\d{4})\b', t)
    dt = f'{m[3]}-{m[1]}-{m[2]}' if m else (r['display_date'] or '')[:10]
    if dt < '2015': dt = ''
    blob = (' '.join(c) + ' ' + t).lower(); last = (c[-1] + ' ' + t).lower()
    kind = 'Video' if 'video' in c[-1].lower() else 'Minutes' if 'minutes' in t.lower() or c[-1].lower().endswith('minutes') and 'agenda' not in last else 'Agenda' if 'agenda' in last else 'Packet'
    t = re.sub(r'^\d\d-\d\d-\d{4}\s*', '', t) or t
    t = t.replace('ZBR', 'Zoning Board of Review').replace('TRC', 'Technical Review Committee')
    papers.append({'t': t, 'b': c[0], 'k': kind, 'd': dt, 'u': r['source'] or ''})
papers.sort(key=lambda p: p['d'], reverse=True)
dump(HERE/'jamestown/jamestown.json', {'checked': j['metadata']['as_of'], 'rate': rate, 'rate_url': j['rates_and_financial_links'][0]['source'], 'budget': {'total': total, 'parts': parts, 'url': j['budgets'][0]['source']}, 'projects': projects, 'calls': calls, 'papers': papers})
print(len(problems), 'problems', len(reps), 'legislators', len(projects), 'projects', len(papers), 'papers', 'map', W, H, 'uncategorized', rest)
