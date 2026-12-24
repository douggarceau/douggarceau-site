/* The Blizzard of '78 archive: renders every page from data/*.json. No framework, no build step. */
(function () {
  'use strict';
  const BASE = '/blizzard78-desk-ce9164/';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const cache = {};
  const get = n => cache[n] || (cache[n] = fetch(BASE + n + (n.endsWith('.json') ? '' : '.json') + '?v=' + Math.floor(Date.now() / 3.6e6), { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(n); return r.json(); }));
  const body = document.body, PAGE = body.dataset.page, TYPE = body.dataset.type;
  const view = $('#view');
  const ACCESS = {
    digitized_available: ['Fully digitized and available', 'acc'],
    external_source: ['Available at holding institution', ''],
    cataloged_not_digitized: ['Cataloged · not digitized', 'wait'],
    restricted_copyright: ['Restricted by copyright', 'wait'],
    awaiting_verification: ['Awaiting verification', 'wait'],
    awaiting_permission: ['Awaiting institutional permission', 'wait']
  };
  const MT = { photograph: 'Photograph', video: 'Video / film', home_movie: 'Home movie', audio: 'Audio', newspaper: 'Newspaper issue', newspaper_article: 'Newspaper article', document: 'Document', book: 'Book', oral_history: 'Oral history', dataset: 'Dataset', map: 'Map', web_article: 'Web article', ephemera: 'Ephemera', other: 'Other' };
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const fmtDate = d => {
    if (!d) return 'Date unknown';
    const m = String(d).match(/^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/);
    if (!m) return esc(d);
    if (m[3]) return `${MONTHS[+m[2] - 1]} ${+m[3]}, ${m[1]}`;
    if (m[2]) return `${MONTHS[+m[2] - 1]} ${m[1]}`;
    return m[1];
  };
  const itemHref = id => `${BASE}item/?id=${id}`;
  const townSlug = t => t.toLowerCase().replace(/[^a-z]+/g, '-');
  const thumbOf = it => it.thumb ? (/^https?:/.test(it.thumb) ? it.thumb : BASE + it.thumb) : '';
  const fileOf = p => p ? (/^https?:/.test(p) ? p : BASE + p) : '';
  const isPhoto = it => it.media_type === 'photograph';
  const tags = it => `<div class="tags"><span class="tag ${it.scope === 'ri' ? 'ri' : 'reg'}">${it.scope === 'ri' ? 'Rhode Island' : 'Regional context'}</span><span class="tag ${it.contemporary === 'contemporary' ? 'con' : 'ret'}">${it.contemporary === 'contemporary' ? '1978 record' : 'Later account'}</span><span class="tag ${ACCESS[it.access] ? ACCESS[it.access][1] : ''}">${esc((ACCESS[it.access] || [it.access])[0])}</span></div>`;
  const card = it => {
    const th = thumbOf(it);
    return `<a class="card" href="${itemHref(it.id)}"><div class="ph">${th ? `<img loading="lazy" src="${esc(th)}" alt="" onerror="this.remove()">` : esc(MT[it.media_type] || it.media_type)}</div><div class="bd"><p class="t">${esc(it.title)}</p><div class="m">${fmtDate(it.date)} · ${esc(it.institution)}${it.towns && it.towns.length ? ' · ' + esc(it.towns.slice(0, 3).join(', ')) : ''}</div>${tags(it)}</div></a>`;
  };
  const leadBox = l => `<div class="lead-item"><span class="pri">${esc(l.priority)} priority · ${esc(l.id)}</span><div class="t">${esc(l.title)}</div><p><b>Held by:</b> ${esc(l.holder || 'unknown')}${l.url ? ` · <a href="${esc(l.url)}" rel="noopener">description</a>` : ''}</p>${l.what ? `<p>${esc(l.what)}</p>` : ''}${l.how_to_obtain ? `<p><b>How it could be obtained:</b> ${esc(l.how_to_obtain)}</p>` : ''}</div>`;
  const sortRiFirst = (a, b) => (a.scope === 'ri' ? 0 : 1) - (b.scope === 'ri' ? 0 : 1) || (a.date || '9').localeCompare(b.date || '9') || a.id.localeCompare(b.id);
  const textOf = it => [it.title, it.description, it.creator, it.institution, it.catalog_id, it.collection, (it.towns || []).join(' '), it.note, it.id].join(' ').toLowerCase();
  const evTime = e => e.when.length > 10 ? (() => { const h = +e.when.slice(11, 13), m = e.when.slice(14, 16); return `${(h % 12) || 12}:${m} ${h < 12 ? 'a.m.' : 'p.m.'}`; })() : '—';
  const PREC = { exact: 'Exact time', approximate: 'Approximate', day: 'Date only' };
  const evRow = e => `<div class="ev-row" id="ev${e.n}"><div class="ev-time">${evTime(e)}<small>${PREC[e.precision] || e.precision}${e.computed ? ' · computed' : ''}</small></div><div><div>${esc(e.event)}</div><div class="ev-src">Source: ${e.sources.map(s => s.item ? `<a href="${itemHref(s.item)}">${esc(s.title)}</a> (${s.item})` : `<a href="${esc(s.url)}" rel="noopener">${esc(s.title)}</a>`).join('; ')}${e.towns && e.towns.length ? ' · ' + e.towns.map(t => `<a href="${BASE}cities-and-towns/${townSlug(t)}/">${esc(t)}</a>`).join(', ') : ''}${e.sources.some(s => s.kind === 'secondary') ? ' · <i>secondary source</i>' : ''}</div></div></div>`;
  const loadLeaflet = () => new Promise(res => {
    if (window.L) return res(window.L);
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'; document.head.appendChild(l);
    const s = document.createElement('script'); s.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'; s.onload = () => res(window.L); s.onerror = () => res(null); document.head.appendChild(s);
  });
  async function riMap(el, towns, items, opts) {
    const L = await loadLeaflet();
    if (!L) { el.innerHTML = '<p class="note">The map could not load. Use the list of municipalities below.</p>'; return; }
    const map = L.map(el, { scrollWheelZoom: false }).setView(opts && opts.center || [41.68, -71.52], opts && opts.zoom || 9);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 17, attribution: '&copy; OpenStreetMap contributors' }).addTo(map);
    const n = {}; items.forEach(it => (it.towns || []).forEach(t => n[t] = (n[t] || 0) + 1));
    towns.forEach(t => {
      const c = n[t.name] || 0;
      L.circleMarker([t.lat, t.lon], { radius: 5 + Math.sqrt(c) * 3, color: '#0A1428', weight: 1, fillColor: c ? '#B5123A' : '#ffffff', fillOpacity: .85 })
        .addTo(map).bindPopup(`<b><a href="${BASE}cities-and-towns/${t.slug}/">${esc(t.name)}</a></b><br>${c} archive item${c === 1 ? '' : 's'}<br><small>${esc(t.county)}</small>`);
    });
    if (opts && opts.extra) opts.extra(L, map);
    return map;
  }

  /* ------------------------------------------------------------------ pages */
  const R = {};

  R.home = async () => {
    const [cat, stats, tl, towns, files, journal] = await Promise.all([get('data/catalog'), get('data/stats'), get('data/timeline'), get('data/towns'), get('data/files'), get('research/journal').catch(() => ({ sessions: [] }))]);
    const items = cat.items;
    const photos = items.filter(i => isPhoto(i) && thumbOf(i) && !i.parent).sort(sortRiFirst);
    const media = items.filter(i => i.embed).sort(sortRiFirst);
    const stories = items.filter(i => i.section === 'stories').sort(sortRiFirst);
    const recent = items.slice().sort((a, b) => (b.acquired || '').localeCompare(a.acquired || '') || b.id.localeCompare(a.id)).slice(0, 8);
    const storm = tl.events.filter(e => e.when >= '1978-02-06' && e.when < '1978-02-09' && e.when.length > 10);
    const docs = Object.values(files.files);
    const byKey = {}; items.forEach(i => byKey[i.key] = i);
    const hero = items.find(i => i.key === 'manual:https://catalog.archives.gov/id/117700241');
    const docRows = docs.map(f => { const it = byKey[Object.keys(files.files).find(k => files.files[k] === f)]; return it ? docRow(it, f) : ''; }).join('');
    view.innerHTML = `
    <section class="front">
      <div>
        ${hero ? `<figure><a href="${itemHref(hero.id)}"><img src="${BASE}files/nara-117700241-woonsocket-snow-dump.jpg" alt="A front loader fills a dump truck with snow beside a towering snowbank in Woonsocket, February 1978"></a><figcaption><b>Woonsocket, February 1978.</b> Snow loaded for the dump site, from the U.S. Army Corps of Engineers’ blizzard photographs at the National Archives (${hero.id}). <a href="${itemHref(hero.id)}">Full record</a></figcaption></figure>` : ''}
      </div>
      <div class="col">
        <div class="kick">February 6–7, 1978</div>
        <h1 class="hero-h">Thirty hours of snow</h1>
        <p>The National Weather Service measured <b>28.6 inches</b> at T.F. Green Airport. A cooperative observer in Woonsocket measured <b>30 inches in 24 hours</b>, a state record that stood until 2026. The state was closed to all but emergency travel for days.</p>
        <p>This archive gathers the original evidence: the photographs, broadcasts, newspapers, government records and weather observations of 1978, and the recollections recorded since. Every statement links to the record it comes from.</p>
        <p class="btns"><a class="btn" href="${BASE}timeline/">Hour by hour</a> <a class="btn alt" href="${BASE}documents/">Documents</a> <a class="btn alt" href="${BASE}sources-and-credits/">Sources</a></p>
      </div>
    </section>
    <div class="stats" aria-label="Archive statistics">
      <div class="stat"><b>${stats.total_items.toLocaleString()}</b><span>items cataloged</span></div>
      <div class="stat"><b>${stats.rhode_island_items.toLocaleString()}</b><span>documenting Rhode Island</span></div>
      <div class="stat"><b>${Object.keys(stats.by_institution).length}</b><span>holding institutions</span></div>
      <div class="stat"><b>${stats.towns_with_items} / 39</b><span>towns with items</span></div>
      <div class="stat"><b>${(stats.leads_open || 0)}</b><span>records still to obtain</span></div>
    </div>
    <div class="two">
      <section class="panel"><h2>The storm, hour by hour</h2>${storm.slice(0, 8).map(evRow).join('')}<p class="go"><a href="${BASE}timeline/">Complete timeline →</a></p></section>
      <section class="panel"><h2>Primary documents <small>${docs.length} preserved copies</small></h2><div class="doclist">${docRows}</div><p class="go"><a href="${BASE}documents/">All documents →</a> · <a href="${BASE}sources-and-credits/">Sources and credits →</a></p></section>
    </div>
    <h2>Original photographs <small>${photos.length} with images</small></h2>
    <div class="gal">${photos.slice(0, 8).map(galItem).join('')}</div>
    <p class="go"><a href="${BASE}photographs/">All photographs →</a></p>
    <div class="two">
      <section class="panel"><h2>Recordings</h2><div class="media-list">${media.slice(0, 3).map(mediaRow).join('')}</div><p class="go"><a href="${BASE}television/">Television →</a> · <a href="${BASE}radio/">Radio and audio →</a></p></section>
      <section class="panel"><h2>Personal stories</h2><ul class="list">${stories.slice(0, 6).map(i => `<li><a class="t" href="${itemHref(i.id)}">${esc(i.title)}</a><div class="note">${fmtDate(i.date)} · ${esc(i.institution)} · ${i.contemporary === 'contemporary' ? '1978 record' : 'later recollection'}</div></li>`).join('')}</ul><p class="go"><a href="${BASE}personal-stories/">More accounts →</a> · <a href="${BASE}submit/">Share yours</a></p></section>
    </div>
    <div class="two">
      <section class="panel"><h2>Rhode Island, town by town</h2><div id="homemap" class="map small"></div><p class="go"><a href="${BASE}cities-and-towns/">All 39 cities and towns →</a></p></section>
      <section class="panel"><h2>Newly added</h2><ul class="list">${recent.map(i => `<li><a class="t" href="${itemHref(i.id)}">${esc(i.title)}</a><div class="note">${fmtDate(i.date)} · ${esc(i.institution)} · ${i.id}</div></li>`).join('')}</ul><p class="go"><a href="${BASE}archive/">Search everything →</a></p></section>
    </div>
    <p class="note">Counts are computed from the catalog itself (updated ${esc(stats.generated)}). <a href="${BASE}sources-and-credits/#counts">Counts by category, institution and rights status</a>.${journal.sessions && journal.sessions.length ? ` Latest research session: ${esc(journal.sessions[journal.sessions.length - 1].date)}. <a href="${BASE}research-journal/">Research journal →</a>` : ''}</p>`;
    riMap($('#homemap'), towns.towns, items, { zoom: 8 });
    bindPlayers();
  };

  function galItem(it) { return `<a href="${itemHref(it.id)}"><img loading="lazy" src="${esc(thumbOf(it))}" alt="" onerror="this.remove()"><span>${esc(it.title)}</span><small>${fmtDate(it.date)} · ${esc(it.institution)}</small></a>`; }
  function docRow(it, f) {
    const kb = f && f.bytes ? ` · ${f.bytes > 1e6 ? (f.bytes / 1e6).toFixed(1) + ' MB' : Math.round(f.bytes / 1e3) + ' KB'}` : '';
    const open = f ? `<a class="btn sm" href="${BASE + f.path}">Open ${/\.pdf$/i.test(f.path) ? 'PDF' : 'file'}</a>` : '';
    const orig = it.url ? `<a class="btn sm alt" href="${esc(it.url)}" rel="noopener" title="${esc(it.institution)}">Source</a>` : '';
    return `<div class="drow"><div class="dmain"><a class="t" href="${itemHref(it.id)}">${esc(it.title)}</a><div class="note">${fmtDate(it.date)} · ${esc(it.institution)} · ${it.id}${kb}</div></div><div class="dact">${open}${orig}</div></div>`;
  }
  function tabset(el, panels) {
    el.innerHTML = `<div class="subtabs" role="tablist">${panels.map((p, i) => `<button role="tab" aria-selected="${i === 0}" data-i="${i}">${esc(p[0])}</button>`).join('')}</div>${panels.map((p, i) => `<div class="tpanel" role="tabpanel" ${i ? 'hidden' : ''}>${p[1]}</div>`).join('')}`;
    const bs = $$('.subtabs button', el), ps = $$('.tpanel', el);
    const pick = i => { bs.forEach((b, j) => b.setAttribute('aria-selected', i === j)); ps.forEach((p, j) => p.hidden = i !== j); };
    bs.forEach(b => b.onclick = () => { pick(+b.dataset.i); history.replaceState(null, '', '#' + panels[+b.dataset.i][2]); });
    const h = location.hash.slice(1), k = panels.findIndex(p => p[2] === h);
    if (k > 0) pick(k);
  }
  R.book = async () => {
    const b = await get('data/book');
    const pages = b.pages.filter(p => p.n > 2);
    const chapters = []; pages.forEach(p => { if (!chapters.length || chapters[chapters.length - 1].name !== p.section) chapters.push({ name: p.section, id: 'ch-' + p.n, pages: [] }); chapters[chapters.length - 1].pages.push(p); });
    const nice = s => { const m = s.match(/^([IVX]+)\s*\/\s*(.*)$/); const t = (m ? m[2] : s).toLowerCase().replace(/(^|\s)([a-z])/g, (x, a, c) => a + c.toUpperCase()).replace(/\b(To|The|And|Of|On)\b/g, w => w.toLowerCase()).replace(/^./, c => c.toUpperCase()); return m ? m[1] + '. ' + t : t; };
    const SRC = {};
    b.pages.forEach(p => p.refs.forEach(r => { if (r.url && !SRC[r.l]) SRC[r.l] = r.url.split('#')[0]; }));
    const refs = p => p.refs.length ? `<p class="brefs">Sources: ${p.refs.map(r => r.url ? `<a href="${esc(r.url)}" rel="noopener">[${r.l}]</a>` : `[${r.l}]`).join(' ')}</p>` : '';
    const table = t => `<div class="scroll"><table class="data"><thead><tr>${t[0].map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${t.slice(1).map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    const dirLine = x => { const m = x.match(/^\[([A-Z])\]\s*(.*)$/); return m ? `<p class="bdir"><b>${SRC[m[1]] ? `<a href="${esc(SRC[m[1]])}" rel="noopener">[${m[1]}]</a>` : '[' + m[1] + ']'}</b> ${esc(m[2])}</p>` : `<p class="note">${esc(x)}</p>`; };
    const page = p => `<article class="bpage" id="p${p.n}">
      ${p.kicker ? `<div class="kick">${esc(p.kicker)}</div>` : ''}
      <h3>${esc(p.title)}</h3>
      ${/SOURCE DIRECTORY/.test(p.section) ? p.paras.map(dirLine).join('') : p.paras.map(x => `<p>${esc(x)}</p>`).join('')}
      ${p.image ? `<figure><a href="${BASE + p.image}"><img loading="lazy" src="${BASE + p.image}" alt="${esc(p.caption || p.title)}"></a><figcaption>${esc(p.caption || '')}</figcaption></figure>` : ''}
      ${(p.tables || []).map(table).join('')}
      ${(p.after_table || []).map(x => `<p class="note">${esc(x)}</p>`).join('')}
      ${p.corrected ? '<p class="note">This page was corrected against its cited source.</p>' : ''}
      ${refs(p)}<span class="pno">${p.n}</span>
    </article>`;
    view.innerHTML = `
      <div class="bookbar">
        <label class="sr" for="chsel">Go to chapter</label>
        <select id="chsel"><option value="">Go to a chapter…</option>${chapters.map(c => `<option value="${c.id}">${esc(nice(c.name))}</option>`).join('')}</select>
      </div>
      <ol class="toc">${chapters.map(c => `<li><a href="#${c.id}">${esc(nice(c.name))}</a> <span>${c.pages.length} pages</span></li>`).join('')}</ol>
      ${chapters.map(c => `<section class="bch" id="${c.id}"><h2>${esc(nice(c.name))}</h2>${c.pages.map(page).join('')}</section>`).join('')}`;
    $('#chsel').onchange = e => { if (e.target.value) document.getElementById(e.target.value).scrollIntoView(); };
    if (location.hash) { const t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
  };
  R.documents = async () => {
    const [cat, files] = await Promise.all([get('data/catalog'), get('data/files')]);
    const byKey = {}; cat.items.forEach(i => byKey[i.key] = i);
    const kept = Object.entries(files.files).map(([k, f]) => [byKey[k], f]).filter(x => x[0] && !/\.(jpe?g|png)$/i.test(x[1].path));
    const keptIds = new Set(kept.map(x => x[0].id));
    const DT = ['document', 'book', 'dataset', 'map', 'ephemera'];
    const others = cat.items.filter(i => DT.includes(i.media_type) && !keptIds.has(i.id)).sort(sortRiFirst);
    const gov = others.filter(i => /federal|government|governor|congress|senate|white house|president|state archives|noaa|weather service|corps|fema|register|resolution|proclamation/i.test(textOf(i)));
    const rest = others.filter(i => !gov.includes(i));
    const rows = l => l.length ? `<div class="doclist">${l.map(i => docRow(i)).join('')}</div>` : '<p class="note">None yet.</p>';
    tabset(view, [
      [`Preserved copies (${kept.length})`, `<p class="note">Full public-domain copies kept on this site, with checksums. Open them directly.</p><div class="doclist">${kept.map(([i, f]) => docRow(i, f)).join('')}</div>`, 'preserved'],
      [`Government records (${gov.length})`, rows(gov), 'government'],
      [`Other documents (${rest.length})`, rows(rest), 'other'],
      ['Newspapers', `<p>Newspaper issues and articles have their own tab. <a class="btn sm" href="${BASE}newspapers/">Open the Newspaper Archive</a></p>`, 'newspapers']
    ]);
  };

  function mediaRow(it) {
    const th = thumbOf(it);
    return `<div class="mrow"><div>${it.embed ? `<button class="player" data-embed="${esc(it.embed)}" aria-label="Play ${esc(it.title)}">${th ? `<img src="${esc(th)}" alt="" loading="lazy">` : ''}<span>▶ Play here</span></button>` : `<a class="player" href="${esc(it.url)}" rel="noopener">${th ? `<img src="${esc(th)}" alt="" loading="lazy">` : ''}<span>${it.access === 'cataloged_not_digitized' ? 'Not digitized' : 'At the holder'}</span></a>`}</div><div><a class="t" href="${itemHref(it.id)}"><b>${esc(it.title)}</b></a><div class="note">${fmtDate(it.date)} · ${esc(it.creator || it.institution)}${it.duration ? ' · ' + esc(it.duration) : ''}</div>${tags(it)}<p>${esc((it.description || '').slice(0, 260))}${(it.description || '').length > 260 ? '…' : ''}</p><p class="note">Transcript: ${it.transcript ? `<a href="${esc(it.transcript)}">available</a>` : 'not yet transcribed'} · Rights: ${esc(it.rights)}</p></div></div>`;
  }
  function bindPlayers() {
    $$('button.player').forEach(b => b.onclick = () => { const f = document.createElement('iframe'); f.src = b.dataset.embed; f.allow = 'fullscreen'; f.title = b.getAttribute('aria-label'); b.replaceWith(f); });
  }

  /* Generic themed section */
  async function sectionData() {
    const [cat, secs, tl, leads] = await Promise.all([get('data/catalog'), get('data/sections'), get('data/timeline'), get('data/leads')]);
    const sec = secs.sections.find(s => s.key === PAGE);
    const rx = sec && sec.rx && sec.rx !== '.' ? new RegExp(sec.rx, 'i') : null;
    const inSec = it => it.section === PAGE || (rx && rx.test(it.title + ' ' + it.description + ' ' + (it.note || '')));
    const items = cat.items.filter(inSec).sort(sortRiFirst);
    const events = tl.events.filter(e => rx ? rx.test(e.event) : true);
    const L = leads.leads.filter(l => l.section === PAGE || (rx && rx.test(l.title + ' ' + l.what)));
    return { sec, items, events, leads: L, all: cat.items };
  }
  function leadSection(L) {
    return L.length ? `<h2>Known records not yet in the archive <small>${L.length}</small></h2><p class="note">These materials exist but are not online, could not be opened, or need permission. Each says who holds it and how it could be obtained.</p>${L.sort((a, b) => ({ high: 0, medium: 1, low: 2 }[a.priority] - { high: 0, medium: 1, low: 2 }[b.priority])).map(leadBox).join('')}` : '';
  }
  function itemsBlock(items, title) {
    const ri = items.filter(i => i.scope === 'ri'), reg = items.filter(i => i.scope !== 'ri');
    let h = '';
    if (ri.length) h += `<h2>${title || 'Rhode Island records'} <small>${ri.length}</small></h2><div class="cards">${ri.map(card).join('')}</div>`;
    else h += `<h2>${title || 'Rhode Island records'}</h2><p>No Rhode Island item in this category has been verified yet. The research agent is working the leads below; you can also <a href="${BASE}submit/">contribute material</a>.</p>`;
    if (reg.length) h += `<h2>Regional context <small>${reg.length} from elsewhere in New England</small></h2><div class="cards" data-more>${reg.slice(0, 24).map(card).join('')}</div>${reg.length > 24 ? `<p><a href="${BASE}archive/?section=${PAGE}&scope=regional">All ${reg.length} regional items in the archive →</a></p>` : ''}`;
    return h;
  }
  R.collection = async () => {
    const d = await sectionData();
    let h = '';
    if (PAGE === 'blizzard') {
      const st = await get('data/stats');
      const key = d.all.filter(i => ['BLZ-000572', 'BLZ-000573', 'BLZ-000574', 'BLZ-000569', 'BLZ-000570', 'BLZ-000578', 'BLZ-000030', 'BLZ-000583', 'BLZ-000566', 'BLZ-000579'].includes(i.id));
      h += `<h2>The essential records</h2><div class="cards">${key.map(card).join('')}</div><h2>The storm in numbers</h2><div id="wxt"></div><h2>Key moments</h2>${(await get('data/timeline')).events.filter(e => e.precision !== 'day' || e.sources.some(s => s.item)).slice(0, 14).map(evRow).join('')}<p><a href="${BASE}timeline/">The full timeline →</a></p><h2>Everything in the archive, by section</h2><div class="grid-sec">${(await get('data/sections')).sections.map(s => `<a href="${BASE}${s.slug}/"><b>${esc(s.title)}</b><span>${st.by_section[s.key] || 0} items</span></a>`).join('')}</div>`;
      view.innerHTML = h + leadSection(d.leads.filter(l => l.section === 'blizzard'));
      wxTiles($('#wxt'));
      return;
    }
    if (d.events.length && PAGE !== 'stories') h += `<h2>On the timeline <small>${d.events.length}</small></h2>${d.events.map(evRow).join('')}`;
    h = itemsBlock(d.items) + h + leadSection(d.leads);
    view.innerHTML = h;
  };

  R.media = async () => {
    const d = await sectionData();
    const want = PAGE === 'radio' ? i => ['audio'].includes(i.media_type) || i.section === 'radio' : i => ['video', 'home_movie'].includes(i.media_type) || i.section === 'television';
    const items = d.all.filter(want).sort(sortRiFirst);
    const extra = d.items.filter(i => !want(i));
    const ri = items.filter(i => i.scope === 'ri'), reg = items.filter(i => i.scope !== 'ri');
    view.innerHTML = `<div class="filters"><label>Search recordings<input id="mq" type="search" placeholder="title, station, description…"></label></div>
      <h2>Rhode Island recordings <small>${ri.length}</small></h2><div class="media-list" id="ml1">${ri.map(mediaRow).join('') || '<p>No Rhode Island recording is online yet. The 1978 station film identified so far is listed below with how to reach it.</p>'}</div>
      <h2>Regional recordings <small>${reg.length}</small></h2><div class="media-list" id="ml2">${reg.map(mediaRow).join('')}</div>
      ${extra.length ? `<h2>Related documents</h2><div class="cards">${extra.map(card).join('')}</div>` : ''}${leadSection(d.leads)}`;
    bindPlayers();
    $('#mq').oninput = e => { const q = e.target.value.toLowerCase(); $$('.mrow').forEach(r => r.style.display = r.textContent.toLowerCase().includes(q) ? '' : 'none'); };
  };

  R.newspapers = async () => {
    const d = await sectionData();
    const issues = d.all.filter(i => i.media_type === 'newspaper').sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    const kids = {}; d.all.filter(i => i.parent).forEach(i => (kids[i.parent] = kids[i.parent] || []).push(i));
    const other = d.items.filter(i => i.media_type !== 'newspaper' && !i.parent);
    view.innerHTML = `<h2>Issues and articles, February–March 1978</h2>
      ${issues.map(is => `<div class="mrow" style="display:grid;grid-template-columns:150px 1fr;gap:16px;padding:12px 0;border-bottom:1px solid var(--hair)"><a href="${itemHref(is.id)}">${thumbOf(is) ? `<img src="${esc(thumbOf(is))}" alt="Front page thumbnail" loading="lazy" style="width:100%;border:1px solid var(--hair)">` : ''}</a><div><a class="t" href="${itemHref(is.id)}"><b>${esc(is.title)}</b></a> <span class="note">${is.id} · ${esc(is.institution)}</span>${tags(is)}<ul class="list">${(kids[is.id] || []).map(a => `<li><a href="${itemHref(a.id)}">${esc(a.title)}</a> <span class="note">${a.id}</span></li>`).join('')}</ul><p class="note"><a href="${esc(is.url)}" rel="noopener">Read the full digitized issue at ${esc(is.institution)} →</a></p></div></div>`).join('')}
      ${other.length ? `<h2>Other press items and books</h2><div class="cards">${other.map(card).join('')}</div>` : ''}${leadSection(d.leads)}`;
  };

  R.photos = async () => {
    const [cat, towns] = await Promise.all([get('data/catalog'), get('data/towns')]);
    const all = cat.items.filter(isPhoto).sort(sortRiFirst);
    const insts = [...new Set(all.map(i => i.institution))].sort();
    const P = new URLSearchParams(location.search);
    view.innerHTML = `<div class="filters">
      <label>Search captions<input id="pq" type="search" value="${esc(P.get('q') || '')}" placeholder="street, building, subject…"></label>
      <label>Where<select id="ps"><option value="">Everywhere</option><option value="ri">Rhode Island</option></select></label>
      <label>Town<select id="pt"><option value="">Any town</option>${towns.towns.map(t => `<option>${esc(t.name)}</option>`).join('')}</select></label>
      <label>Institution<select id="pi"><option value="">Any institution</option>${insts.map(i => `<option>${esc(i)}</option>`).join('')}</select></label>
      <label>With image<select id="pm"><option value="1">Only photographs with images</option><option value="">Include records without an image</option></select></label></div>
      <div class="count" id="pc"></div><div class="gal" id="pg"></div><button class="btn alt more" id="pmore">Show more</button>`;
    let n = 60;
    const draw = () => {
      const q = $('#pq').value.toLowerCase(), s = $('#ps').value, t = $('#pt').value, inst = $('#pi').value, img = $('#pm').value;
      const r = all.filter(i => (!q || textOf(i).includes(q)) && (!s || (s === 'ri' ? i.scope === 'ri' : i.scope !== 'ri')) && (!t || (i.towns || []).includes(t)) && (!inst || i.institution === inst) && (!img || thumbOf(i)));
      $('#pc').textContent = `${r.length} photograph${r.length === 1 ? '' : 's'} (${r.filter(i => i.scope === 'ri').length} Rhode Island)`;
      $('#pg').innerHTML = r.slice(0, n).map(i => `<a href="${itemHref(i.id)}">${thumbOf(i) ? `<img loading="lazy" src="${esc(thumbOf(i))}" alt="${esc(i.title)}" onerror="this.style.display='none'">` : ''}<span>${esc(i.title)}</span><small>${fmtDate(i.date)} · ${esc(i.institution)} · ${i.scope === 'ri' ? 'Rhode Island' : 'regional context'} · ${i.id}</small></a>`).join('');
      $('#pmore').style.display = r.length > n ? '' : 'none';
    };
    ['#pq', '#ps', '#pt', '#pi', '#pm'].forEach(s => $(s).addEventListener('input', () => { n = 60; draw(); }));
    $('#pmore').onclick = () => { n += 60; draw(); };
    draw();
  };

  R.timeline = async () => {
    const [tl, cat] = await Promise.all([get('data/timeline'), get('data/catalog')]);
    const days = [...new Set(tl.events.map(e => e.date))].sort();
    const dayItems = {}; cat.items.filter(i => /^1978-\d\d-\d\d$/.test(i.date || '') && !i.parent).forEach(i => (dayItems[i.date] = dayItems[i.date] || []).push(i));
    const allDays = [...new Set(days.concat(Object.keys(dayItems).filter(d => d <= '1978-03-31')))].sort();
    const label = d => { const [y, m, dd] = d.split('-'); return dd ? `${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(+y, m - 1, +dd).getDay()]} ${MONTHS[m - 1].slice(0, 3)} ${+dd}` : `${MONTHS[m - 1]} ${y}`; };
    view.innerHTML = `<div class="days">${allDays.map(d => `<a href="#d${d}">${label(d)}</a>`).join('')}</div>` + allDays.map(d => {
      const ev = tl.events.filter(e => e.date === d), its = (dayItems[d] || []).sort(sortRiFirst);
      return `<section class="day" id="d${d}"><h2>${fmtDate(d)}</h2>${ev.map(evRow).join('')}${its.length ? `<details class="evidence-day"${its.some(i => i.scope === 'ri') ? ' open' : ''}><summary>Records created on this day: ${its.length} (${its.filter(i => i.scope === 'ri').length} Rhode Island)</summary><div class="cards" style="margin-top:10px">${its.slice(0, 24).map(card).join('')}</div>${its.length > 24 ? `<p><a href="${BASE}archive/?date=${d}">All ${its.length} records from this day →</a></p>` : ''}</details>` : ''}</section>`;
    }).join('');
  };

  R.archive = async () => {
    const [cat, secs, towns] = await Promise.all([get('data/catalog'), get('data/sections'), get('data/towns')]);
    const items = cat.items;
    const P = new URLSearchParams(location.search);
    const opt = (vals, sel, lab) => vals.map(v => `<option value="${esc(v)}"${v === sel ? ' selected' : ''}>${esc(lab ? lab(v) : v)}</option>`).join('');
    const uniq = f => [...new Set(items.map(f).filter(Boolean))].sort();
    view.innerHTML = `<div class="filters">
      <label>Search<input id="aq" type="search" value="${esc(P.get('q') || '')}" placeholder="words, names, places, IDs"></label>
      <label>Section<select id="as"><option value="">All sections</option>${opt(secs.sections.map(s => s.key).filter(k => items.some(i => i.section === k)), P.get('section'), k => secs.sections.find(s => s.key === k).title)}</select></label>
      <label>Type<select id="at"><option value="">All types</option>${opt(uniq(i => i.media_type), P.get('type'), v => MT[v] || v)}</select></label>
      <label>Town<select id="aw"><option value="">Any town</option>${opt(towns.towns.map(t => t.name), P.get('town'))}</select></label>
      <label>Scope<select id="ac"><option value="">All</option>${opt(['ri'], P.get('scope'), v => v === 'ri' ? 'Rhode Island' : 'Regional context')}</select></label>
      <label>Period<select id="ap"><option value="">All</option>${opt(['contemporary', 'retrospective'], P.get('period'), v => v === 'contemporary' ? '1978 records' : 'Later accounts')}</select></label>
      <label>Access<select id="ax"><option value="">All</option>${opt(Object.keys(ACCESS), P.get('access'), v => ACCESS[v][0])}</select></label>
      <label>Institution<select id="ai"><option value="">All</option>${opt(uniq(i => i.institution), P.get('inst'))}</select></label>
      </div><div class="count" id="acount"></div><div class="cards" id="ares"></div><button class="btn alt more" id="amore">Show more</button>`;
    let n = 48;
    const F = () => ({ q: $('#aq').value.trim().toLowerCase(), section: $('#as').value, type: $('#at').value, town: $('#aw').value, scope: $('#ac').value, period: $('#ap').value, access: $('#ax').value, inst: $('#ai').value, date: P.get('date') || '' });
    const draw = () => {
      const f = F(), words = f.q.split(/\s+/).filter(Boolean);
      const r = items.filter(i => (!words.length || words.every(w => textOf(i).includes(w))) && (!f.section || i.section === f.section) && (!f.type || i.media_type === f.type) && (!f.town || (i.towns || []).includes(f.town)) && (!f.scope || (f.scope === 'ri' ? i.scope === 'ri' : i.scope !== 'ri')) && (!f.period || i.contemporary === f.period) && (!f.access || i.access === f.access) && (!f.inst || i.institution === f.inst) && (!f.date || i.date === f.date)).sort(sortRiFirst);
      $('#acount').textContent = `${r.length.toLocaleString()} of ${items.length.toLocaleString()} items${f.date ? ' dated ' + fmtDate(f.date) : ''}`;
      $('#ares').innerHTML = r.slice(0, n).map(card).join('') || '<p>No items match. Try fewer words or clear a filter.</p>';
      $('#amore').style.display = r.length > n ? '' : 'none';
      const u = new URLSearchParams(); Object.entries(f).forEach(([k, v]) => v && u.set(k, v)); history.replaceState(null, '', '?' + u);
    };
    $$('.filters input,.filters select').forEach(e => e.addEventListener('input', () => { n = 48; draw(); }));
    $('#amore').onclick = () => { n += 48; draw(); };
    draw();
  };

  R.item = async () => {
    const [cat, tl, files] = await Promise.all([get('data/catalog'), get('data/timeline'), get('data/files')]);
    const id = new URLSearchParams(location.search).get('id');
    const it = cat.items.find(i => i.id === id || (i.alternate_sources || []).some(source => source.id === id));
    if (!it) { view.innerHTML = `<h1>Record not found</h1><p>No archive item has the identifier ${esc(id)}. <a href="${BASE}archive/">Search the archive</a>.</p>`; return; }
    document.title = `${it.title} (${it.id}) · The Blizzard of ’78 in Rhode Island`;
    const th = thumbOf(it);
    const parent = it.parent && cat.items.find(i => i.id === it.parent);
    const children = cat.items.filter(i => i.parent === it.id);
    const rel = cat.items.filter(i => i.id !== it.id && !i.parent && ((it.duplicate_group && i.duplicate_group === it.duplicate_group) || (i.section === it.section && (i.towns || []).some(t => (it.towns || []).includes(t))) || (it.collection && i.collection === it.collection))).sort(sortRiFirst).slice(0, 8);
    const evs = tl.events.filter(e => e.sources.some(s => s.item === it.id || (parent && s.item === parent.id)));
    let media = '';
    if (it.embed) media = `<iframe src="${esc(it.embed)}" allowfullscreen title="${esc(it.title)}"></iframe>`;
    else if (it.local_file && /\.(jpe?g|png)$/i.test(it.local_file)) media = `<a href="${fileOf(it.local_file)}"><img src="${fileOf(it.local_file)}" alt="${esc(it.title)}"></a>`;
    else if (th) media = `<a href="${esc(it.local_file ? fileOf(it.local_file) : it.url)}"><img src="${esc(th)}" alt="${esc(it.title)}"></a>`;
    else media = `<p class="note">No image of this item is available here. ${it.access === 'cataloged_not_digitized' ? 'The holding institution has cataloged it but has not digitized it.' : `<a href="${esc(it.url)}" rel="noopener">View it at ${esc(it.institution)}</a>.`}</p>`;
    const row = (k, v) => v ? `<tr><th>${k}</th><td>${v}</td></tr>` : '';
    const cite = `${it.creator ? it.creator + '. ' : ''}“${it.title}.” ${fmtDate(it.date)}. ${it.institution}${it.catalog_id ? ', ' + it.catalog_id : ''}. ${it.url} (archive record ${it.id}, https://douggarceau.com${BASE}item/?id=${it.id}).`;
    view.innerHTML = `<div class="sechead"><div class="kick">${esc(MT[it.media_type] || it.media_type)} · ${it.id}</div><h1>${esc(it.title)}</h1>${tags(it)}</div>
      <div class="item"><div class="media">${media}${it.local_file ? `<p class="note">A public-domain copy is preserved in this archive: <a href="${fileOf(it.local_file)}">download</a> (${esc(it.checksum || '')}).</p>` : ''}
        ${it.description ? `<h3>Description</h3><p>${esc(it.description)}</p>` : ''}${it.note ? `<p class="note"><b>Archivist’s note:</b> ${esc(it.note)}</p>` : ''}${it.evidence ? `<p class="note"><b>Relevance:</b> ${esc(it.evidence)}</p>` : ''}
        ${children.length ? `<h3>Articles and photographs in this issue</h3><ul class="list">${children.map(c => `<li><a href="${itemHref(c.id)}">${esc(c.title)}</a> <span class="note">${c.id}</span></li>`).join('')}</ul>` : ''}
        ${evs.length ? `<h3>Timeline events supported by this record</h3>${evs.map(evRow).join('')}` : ''}</div>
      <div><table class="meta">
        ${row('Persistent ID', it.id)}${row('Date created', fmtDate(it.date))}${row('Creator', esc(it.creator))}${row('Holding institution', esc(it.institution))}${row('Collection', esc(it.collection))}${row('Catalog identifier', esc(it.catalog_id))}
        ${row('Original source', `<a href="${esc(it.url)}" rel="noopener">${esc(it.url)}</a>`)}${row('Alternate copies', (it.alternate_sources || []).map(source => `<a href="${esc(source.url)}" rel="noopener">${esc(source.title)}</a>`).join('<br>'))}${row('Media type', esc(MT[it.media_type] || it.media_type))}${row('Duration', esc(it.duration))}
        ${row('Places', (it.towns || []).map(t => `<a href="${BASE}cities-and-towns/${townSlug(t)}/">${esc(t)}</a>`).join(', ') || (it.scope === 'ri' ? 'Rhode Island (municipality not stated)' : 'Outside Rhode Island or not stated'))}
        ${row('Scope', it.scope === 'ri' ? 'Documents Rhode Island' : 'Regional context (same storm elsewhere in New England)')}${row('Period', it.contemporary === 'contemporary' ? 'Contemporary (1978)' : 'Retrospective (later account or history)')}
        ${row('Access', esc((ACCESS[it.access] || [it.access])[0]))}${row('Rights', esc(it.rights))}${row('License', it.license_url ? `<a href="${esc(it.license_url)}">${esc(it.license_url)}</a>` : '')}${row('Credit', esc(it.credit))}
        ${row('Verification', it.verification === 'awaiting_verification' ? 'Awaiting verification' : 'Catalog record verified at source')}${row('Acquired by archive', esc(it.acquired))}${row('Checksum', esc(it.checksum))}
        ${row('Part of', parent ? `<a href="${itemHref(parent.id)}">${esc(parent.title)}</a> (${parent.id})` : '')}${row('Section', `<a href="${BASE}archive/?section=${it.section}">${esc(it.section)}</a>`)}
      </table><h3>Cite this record</h3><p class="cite">${esc(cite)}</p></div></div>
      ${rel.length ? `<h2>Related items</h2><div class="cards">${rel.map(card).join('')}</div>` : ''}`;
  };

  R.towns = async () => {
    const [cat, towns, tl] = await Promise.all([get('data/catalog'), get('data/towns'), get('data/timeline')]);
    const n = {}; cat.items.forEach(i => (i.towns || []).forEach(t => n[t] = (n[t] || 0) + 1));
    const places = towns.places || {};
    view.innerHTML = `<div class="filters"><label>Find a place<input id="tq" type="search" placeholder="town, village, neighborhood, landmark"></label><span class="note" id="tr"></span></div>
      <div id="map"></div><p class="note">Circle size shows how many archive items mention each municipality; white circles have none yet. ${esc(towns.note)}</p>
      <h2>The 39 cities and towns</h2><div class="townlist">${towns.towns.map(t => `<a class="${n[t.name] ? 'has' : ''}" href="${BASE}cities-and-towns/${t.slug}/">${esc(t.name)}<span>${n[t.name] || 0}</span></a>`).join('')}</div>`;
    riMap($('#map'), towns.towns, cat.items);
    $('#tq').oninput = e => {
      const q = e.target.value.trim().toLowerCase(); if (!q) { $('#tr').innerHTML = ''; return; }
      const hits = towns.towns.filter(t => t.name.toLowerCase().includes(q)).map(t => t.name);
      Object.entries(places).forEach(([p, t]) => { if (p.toLowerCase().includes(q)) hits.push(`${p} → ${t}`); });
      const items = cat.items.filter(i => textOf(i).includes(q)).length;
      $('#tr').innerHTML = (hits.length ? hits.slice(0, 8).map(h => { const t = h.split(' → ').pop(); return `<a href="${BASE}cities-and-towns/${townSlug(t)}/">${esc(h)}</a>`; }).join(' · ') : 'No municipality or village by that name.') + ` · <a href="${BASE}archive/?q=${encodeURIComponent(q)}">${items} archive item${items === 1 ? '' : 's'} mention “${esc(q)}”</a>`;
    };
  };

  R.town = async () => {
    const name = body.dataset.town;
    const [cat, towns, tl, daily, leads] = await Promise.all([get('data/catalog'), get('data/towns'), get('data/timeline'), get('data/weather/daily'), get('data/leads')]);
    const t = towns.towns.find(x => x.name === name);
    const items = cat.items.filter(i => (i.towns || []).includes(name)).sort(sortRiFirst);
    const all33 = items.filter(i => (i.towns || []).length > 20);
    const specific = items.filter(i => (i.towns || []).length <= 20);
    const ev = tl.events.filter(e => (e.towns || []).includes(name));
    const st = Object.values(daily.stations).filter(s => s.town === name);
    const villages = Object.entries(towns.places || {}).filter(([p, tt]) => tt === name).map(([p]) => p);
    const L = leads.leads.filter(l => (l.title + ' ' + l.what + ' ' + l.holder).includes(name));
    view.innerHTML = `<div class="two"><div><div id="tmap" class="map small"></div>${villages.length ? `<p class="note">Villages and landmarks indexed under ${esc(name)}: ${esc(villages.join(', '))}.</p>` : ''}</div>
      <div><table class="meta">${'<tr><th>County</th><td>' + esc(t.county) + '</td></tr>'}<tr><th>Archive items</th><td>${items.length}</td></tr><tr><th>Timeline events</th><td>${ev.length}</td></tr><tr><th>NOAA stations</th><td>${st.length ? st.map(s => `${esc(s.name)}: ${s.storm_snow_in != null ? s.storm_snow_in + ' in of snow Feb 5–8' : 'snowfall not reported'}${s.max_depth_in != null ? ', greatest depth ' + s.max_depth_in + ' in' : ''}`).join('<br>') : 'None in this municipality in 1978'}</td></tr></table>
      <p><a class="btn" href="${BASE}submit/?town=${encodeURIComponent(name)}">Share a memory from ${esc(name)}</a></p></div></div>
      ${ev.length ? `<h2>On the timeline</h2>${ev.map(evRow).join('')}` : ''}
      <h2>Records about ${esc(name)} <small>${specific.length}</small></h2>${specific.length ? `<div class="cards">${specific.map(card).join('')}</div>` : `<p>The archive does not yet hold a verified photograph, account or record that is specifically about ${esc(name)} during the Blizzard of 1978. The research agent searches the town’s library, historical society and newspapers; if you have material, please <a href="${BASE}submit/?town=${encodeURIComponent(name)}">contribute it</a>.</p>`}
      ${all33.length ? `<h2>Statewide records that name ${esc(name)} <small>${all33.length}</small></h2><div class="cards">${all33.map(card).join('')}</div>` : ''}
      ${L.length ? leadSection(L) : ''}`;
    riMap($('#tmap'), towns.towns, cat.items, { center: [t.lat, t.lon], zoom: 11 });
  };

  R.memoriam = async () => {
    const m = await get('data/memoriam');
    const leads = (await get('data/leads')).leads.filter(l => l.section === 'memoriam');
    view.innerHTML = `<p class="lede">This page remembers the people who died because of the Blizzard of 1978 in Rhode Island. It lists a person only when a reliable source names them and attributes the death to the storm, and it gives causes only as the sources state them.</p>
      <h2>How many died</h2><p>The sources do not agree, and the archive shows them side by side rather than choosing one.</p>
      <div class="scroll"><table class="data"><tr><th>Source</th><th>Figure</th><th>Area</th><th>What it says</th><th>Kind</th></tr>${m.counts.map(c => `<tr><td style="text-align:left"><a href="${esc(c.source_url)}" rel="noopener">${esc(c.source_title)}</a>${c.local_file ? ` · <a href="${BASE + c.local_file}">preserved copy</a>` : ''}</td><td><b>${esc(c.figure)}</b></td><td style="text-align:left">${esc(c.scope)}</td><td style="text-align:left">${esc(c.detail)}</td><td style="text-align:left">${esc(c.kind)}</td></tr>`).join('')}</table></div>
      ${m.counts[0].image ? `<figure style="margin:16px 0;max-width:720px"><img src="${BASE + m.counts[0].image}" alt="Rhode Island entry from NOAA Storm Data, February 1978" style="border:1px solid var(--rule)"><figcaption>The Rhode Island entry in NOAA’s <i>Storm Data</i> for February 1978, the official contemporary summary.</figcaption></figure>` : ''}
      <h2>Those we remember</h2>${m.people.length ? `<ul class="list">${m.people.map(p => `<li><b class="t">${esc(p.name)}</b>${p.age ? ', ' + esc(p.age) : ''}${p.town ? ', of ' + esc(p.town) : ''}<div>${esc(p.bio || "")}</div><div>${esc(p.circumstances)}</div><div class="note">${esc(p.status)} · <a href="${esc(p.source_url)}">${esc(p.source_title)}</a>${p.context_source_url ? ` · <a href="${esc(p.context_source_url)}">${esc(p.context_source_title)}</a>` : ""}</div></li>`).join('')}</ul>` : `<p>No individual has yet been verified to this standard. The archive will not publish a name from a single unconfirmed report or a search-result snippet. The sources most likely to name the dead are listed below; the research agent is working through them.</p>`}
      <h2>The standard for this memorial</h2><ul>${m.standard.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
      <h2>Sources being checked</h2><ul>${m.pending_sources.map(s => `<li>${esc(s)}</li>`).join('')}</ul>${leadSection(leads)}
      <p class="note">If a member of your family died in the storm and you would like them remembered here, please <a href="${BASE}submit/">write to the archive</a>. Family submissions are verified against the record before publication.</p>`;
  };

  R.thennow = async () => {
    const cat = await get('data/catalog');
    const located = cat.items.filter(i => isPhoto(i) && i.scope === 'ri' && (i.towns || []).length && thumbOf(i));
    view.innerHTML = `<p class="lede">Then and Now pairs a 1978 photograph with a photograph of the same place today, taken from the same spot. A pair is published only when the 1978 location is verified from the original caption or catalog record and the present-day photograph is original and properly licensed.</p>
      <h2>Pairs published</h2><p>None yet. No present-day photograph has been taken or licensed for this archive so far.</p>
      <h2>1978 photographs with a known location, waiting for a “now” view <small>${located.length}</small></h2><div class="cards">${located.map(card).join('')}</div>
      <p>Do you live near one of these places? <a href="${BASE}submit/">Send a present-day photograph taken from the same spot</a>, with permission to publish it.</p>`;
  };

  R.journal = async () => {
    const [j, st] = await Promise.all([get('research/journal'), get('research/state').catch(() => null)]);
    const S = (j.sessions || []).slice().reverse();
    view.innerHTML = `${st ? `<h2>Current research priorities</h2><ol>${(st.agenda || []).filter(a => a.status !== 'done').slice(0, 12).map(a => `<li><b>${esc(a.title)}</b> <span class="note">(${esc(a.status)})</span><br>${esc(a.why || '')}</li>`).join('')}</ol>` : ''}
      <h2>Sessions <small>${S.length}</small></h2>${S.map(s => `<article style="border-bottom:1px solid var(--hair);padding:10px 0"><h3>Session ${esc(s.n)} · ${esc(s.date)} <span class="note">${esc(s.trigger || '')}</span></h3><p>${esc(s.summary)}</p>${s.added != null ? `<p class="note">Items added: ${esc(s.added)} · Leads logged: ${esc(s.leads_added || 0)} · Sources searched: ${esc((s.sources_searched || []).join(', '))}</p>` : ''}${s.gaps ? `<p class="note"><b>Gaps identified:</b> ${esc(s.gaps)}</p>` : ''}${s.next ? `<p class="note"><b>Next:</b> ${esc(s.next)}</p>` : ''}</article>`).join('')}`;
  };

  R.sources = async () => {
    const [st, src, cat] = await Promise.all([get('data/stats'), get('data/sources'), get('data/catalog')]);
    const tab = (o, lab) => `<div class="scroll"><table class="data"><tr><th>${lab}</th><th>Items</th></tr>${Object.entries(o).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${v.toLocaleString()}</td></tr>`).join('')}<tr><td><b>Total</b></td><td><b>${Object.values(o).reduce((a, b) => a + b, 0).toLocaleString()}</b></td></tr></table></div>`;
    const accl = {}; Object.entries(st.by_access).forEach(([k, v]) => accl[ACCESS[k][0]] = v);
    const scopeInst = {}; cat.items.forEach(i => { const k = i.institution; scopeInst[k] = scopeInst[k] || { ri: 0, reg: 0 }; scopeInst[k][i.scope === 'ri' ? 'ri' : 'reg']++; });
    const parts = `<p class="lede">The archive’s materials belong to the institutions and people who hold them. Every item records its holder, its original link, its catalog identifier and its rights status. Public-domain government documents are preserved here with checksums; everything else is linked or shown as a thumbnail served by its holder.</p>
      @@COUNTS<h2 id="counts">Actual counts <small>computed ${esc(st.generated)}</small></h2>
      <p>${st.total_items.toLocaleString()} items: all documenting Rhode Island. ${st.candidates_reviewed.toLocaleString()} harvested candidates were reviewed; ${st.excluded.toLocaleString()} were excluded as not about Rhode Island or not about the storm, and ${st.duplicates} as duplicates. The initial target of ${st.target.toLocaleString()} items has <b>${st.total_items >= st.target ? 'been reached' : 'not been reached'}</b>.</p>
      <div class="three"><div><h3>By rights and access status</h3>${tab(accl, 'Status')}</div><div><h3>By category</h3>${tab(st.by_section, 'Section')}</div><div><h3>By type</h3>${tab(Object.fromEntries(Object.entries(st.by_media_type).map(([k, v]) => [MT[k] || k, v])), 'Type')}</div></div>
      <h3>By holding institution</h3><div class="scroll"><table class="data"><tr><th>Institution</th><th>Rhode Island</th><th>Regional</th><th>Total</th></tr>${Object.entries(scopeInst).sort((a, b) => (b[1].ri + b[1].reg) - (a[1].ri + a[1].reg)).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${v.ri}</td><td>${v.reg}</td><td>${v.ri + v.reg}</td></tr>`).join('')}</table></div>
      @@INST<h2>Institutions investigated <small>${src.institutions.length}</small></h2><div class="scroll"><table class="data"><tr><th>Institution</th><th style="text-align:left">Status</th><th style="text-align:left">Findings</th></tr>${src.institutions.map(s => `<tr><td>${s.url ? `<a href="${esc(s.url)}" rel="noopener">${esc(s.name)}</a>` : esc(s.name)}</td><td style="text-align:left">${esc(s.status)}</td><td style="text-align:left">${esc(s.findings)}</td></tr>`).join('')}</table></div>
      @@STD<h2>Standards</h2><ul>${src.standards.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
      @@DATA<h2>Open data</h2><ul><li><a href="${BASE}data/catalog.json">Catalog (all items, JSON)</a></li><li><a href="${BASE}data/timeline.json">Timeline</a></li><li><a href="${BASE}data/leads.json">Known records not yet obtained</a></li><li><a href="${BASE}data/excluded.json">Excluded candidates and duplicates, with reasons</a></li><li><a href="${BASE}data/weather/hourly.json">Hourly NOAA observations</a> · <a href="${BASE}data/weather/daily.json">Daily station records</a> · <a href="${BASE}data/weather/tides.json">Tide gauges</a></li><li><a href="${BASE}data/files.json">Preserved files with checksums</a></li></ul>
      @@CRED<h2>Credits</h2><p>${esc(src.credits)}</p>`;
    const seg = parts.split(/@@[A-Z]+/);
    const inst = cat.items.reduce((o, i) => (o[i.institution] = 1, o), {});
    tabset(view, [
      [`Institutions (${src.institutions.length})`, seg[2], 'institutions'],
      ['Counts', seg[0] + seg[1], 'counts'],
      ['Open data', seg[4], 'data'],
      ['Standards', seg[3], 'standards'],
      ['Credits', seg[5], 'credits']
    ]);
    if (location.hash === '#counts') $$('.subtabs button')[1].click();
  };

  R.submit = async () => {
    const P = new URLSearchParams(location.search);
    const towns = (await get('data/towns')).towns;
    view.innerHTML = `<p class="lede">Do you have photographs, home movies, recordings, diaries, letters, clippings or memories of the Blizzard of 1978 in Rhode Island? The archive would like to preserve them, with credit to you, on your terms.</p>
    <p><b>How it works.</b> Nothing you send is published automatically. An editor reviews every submission, checks it against the historical record, and contacts you before anything goes online. Your email address and phone number are never published. Original files stay yours; you choose what the archive may do with copies.</p>
    <form class="form" id="sf" novalidate>
      <fieldset><legend>What you are sharing</legend>
        ${['Family photographs', 'Home movies or video', 'Audio recordings', 'A written memory', 'Diary or letters', 'Newspaper clippings', 'Documents or memorabilia'].map(k => `<label class="chk"><input type="checkbox" name="kind" value="${k}"> ${k}</label>`).join('')}
        <label for="sDesc">Tell the story, or describe the material (what, where, when, who)</label><textarea id="sDesc" maxlength="8000" required></textarea>
        <label for="sTown">Where in Rhode Island</label><select id="sTown"><option value="">Choose a city or town</option>${towns.map(t => `<option${P.get('town') === t.name ? ' selected' : ''}>${esc(t.name)}</option>`).join('')}<option>Outside Rhode Island</option></select>
        <label for="sPlace">Street, neighborhood or landmark (optional)</label><input type="text" id="sPlace" maxlength="200">
        <label for="sWhen">When was it made?</label><select id="sWhen"><option value="contemporary">During or right after the storm, in 1978</option><option value="retrospective">Later: a memory written or recorded afterward</option><option value="unknown">Not sure</option></select>
        <label for="sLink">Link to your files (Google Drive, Dropbox, iCloud, YouTube…), if you have one</label><input type="url" id="sLink" maxlength="500" placeholder="https://">
        <p class="note">This form does not take file uploads yet. If your material is not online, describe it and the editor will arrange a safe way to copy it; originals are never kept.</p>
      </fieldset>
      <fieldset><legend>Rights and permission</legend>
        <label class="chk"><input type="checkbox" id="sOwn"> I made this material, or I own it or have the permission of the person who did.</label>
        <label for="sLic">What may the archive do with copies?</label><select id="sLic"><option value="cc-by">Publish it with credit, and let others reuse it with credit (Creative Commons Attribution 4.0)</option><option value="archive-only">Publish it on this archive only, with credit</option><option value="preserve-only">Preserve it for research, but do not publish it</option></select>
        <label for="sCredit">How should you be credited?</label><input type="text" id="sCredit" maxlength="120" placeholder="Name as it should appear, or leave blank to stay anonymous">
        <label class="chk"><input type="checkbox" id="sMod"> I understand an editor will review my submission before anything is published, may decline it, and will not publish my contact details.</label>
      </fieldset>
      <fieldset><legend>How to reach you (private)</legend>
        <label for="sName">Your name</label><input type="text" id="sName" maxlength="120">
        <label for="sEmail">Email</label><input type="email" id="sEmail" maxlength="160">
        <label for="sPhone">Phone (optional)</label><input type="tel" id="sPhone" maxlength="40">
      </fieldset>
      <button class="btn" type="submit" id="sGo">Send to the archive</button><div id="sMsg" aria-live="polite"></div>
    </form>`;
    const say = (c, t) => { $('#sMsg').innerHTML = `<div class="msg ${c}">${t}</div>`; };
    $('#sf').onsubmit = async ev => {
      ev.preventDefault();
      const d = $('#sDesc').value.trim(), email = $('#sEmail').value.trim();
      if (d.length < 20) return say('err', 'Please describe the material or tell the story (at least a sentence or two).');
      if (!$('#sOwn').checked || !$('#sMod').checked) return say('err', 'Please tick both permission boxes.');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return say('err', 'Please give an email address so the editor can reach you. It is never published.');
      const kinds = $$('input[name=kind]:checked').map(x => x.value);
      const text = ['[Blizzard of 1978 archive submission]', 'Kinds: ' + (kinds.join(', ') || 'not stated'), 'Town: ' + ($('#sTown').value || 'not stated'), 'Place: ' + ($('#sPlace').value.trim() || '-'), 'Made: ' + $('#sWhen').value, 'Link: ' + ($('#sLink').value.trim() || '-'), 'Rights: owner-confirmed; license ' + $('#sLic').value + '; credit as: ' + ($('#sCredit').value.trim() || 'anonymous'), 'Phone: ' + ($('#sPhone').value.trim() || '-'), '', d].join('\n');
      $('#sGo').disabled = true; say('ok', 'Sending…');
      try {
        const K = 'sb_publishable_rve_mz40jFF8Af0DJQZL3g_2u994LyG';
        const r = await fetch('https://zldqymhtmhqyypzolxwq.supabase.co/rest/v1/ideas', { method: 'POST', headers: { apikey: K, Authorization: 'Bearer ' + K, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify({ kind: null, text, hood: 'Blizzard 1978 archive', name: $('#sName').value.trim() || null, email }) });
        if (!r.ok) throw new Error(r.status);
        say('ok', 'Thank you. Your submission reached the archive. An editor will be in touch before anything is published.'); $('#sf').reset();
      } catch (e) {
        const blob = new Blob([text + '\n\nName: ' + $('#sName').value + '\nEmail: ' + email], { type: 'text/plain' });
        say('err', `The submission could not be sent just now. Please try again later, or <a download="blizzard-1978-submission.txt" href="${URL.createObjectURL(blob)}">save a copy of what you wrote</a> so nothing is lost.`);
      } finally { $('#sGo').disabled = false; }
    };
  };

  /* ------------------------------------------------------------------ weather */
  async function wxTiles(el) {
    const [H, D, T] = await Promise.all([get('data/weather/hourly'), get('data/weather/daily'), get('data/weather/tides')]);
    const pvd = H.stations['72507014765'].reports;
    const g = Math.max(...pvd.map(r => r.gust_mph || 0)), p = Math.min(...pvd.filter(r => r.slp_inhg).map(r => r.slp_inhg));
    const ri = Object.values(D.stations).filter(s => s.state === 'RI' && s.storm_snow_in != null).sort((a, b) => b.storm_snow_in - a.storm_snow_in);
    const su = Math.max(...Object.values(T.stations).flatMap(s => s.series.map(x => x.surge_ft || -9)));
    el.innerHTML = `<div class="wx-tiles"><div><b>${D.stations.USW00014765.storm_snow_in} in</b><span>Snow at Providence</span><em>T.F. Green, Feb 5–8 daily records</em></div><div><b>${ri[0].storm_snow_in} in</b><span>Most at an RI station</span><em>${esc(ri[0].name)}</em></div><div><b>${Math.round(g)} mph</b><span>Peak gust, Providence</span><em>hourly airport reports</em></div><div><b>${p.toFixed(2)} in</b><span>Lowest pressure</span><em>sea-level, Providence</em></div><div><b>${su.toFixed(1)} ft</b><span>Highest storm surge</span><em>above predicted tide, RI gauges</em></div></div>`;
  }
  function lineChart(el, cfg) {
    // cfg: {title, sub, unit, series:[{name,color,dash,points:[[Date,val]]}], yMin}
    const W = 560, Hh = 220, m = { l: 40, r: 12, t: 10, b: 26 };
    const pts = cfg.series.flatMap(s => s.points);
    if (!pts.length) { el.innerHTML = `<h3>${esc(cfg.title)}</h3><p class="note">No observations reported.</p>`; return; }
    const x0 = Math.min(...pts.map(p => p[0])), x1 = Math.max(...pts.map(p => p[0]));
    let y0 = cfg.yMin != null ? cfg.yMin : Math.min(...pts.map(p => p[1])), y1 = Math.max(...pts.map(p => p[1]));
    const pad = (y1 - y0) * .08 || 1; if (cfg.yMin == null) y0 -= pad; y1 += pad;
    const X = v => m.l + (v - x0) / (x1 - x0 || 1) * (W - m.l - m.r), Y = v => Hh - m.b - (v - y0) / (y1 - y0 || 1) * (Hh - m.t - m.b);
    const raw = (y1 - y0) / 4, mag = Math.pow(10, Math.floor(Math.log10(raw))), step = [1, 2, 2.5, 5, 10].map(k => k * mag).find(k => k >= raw);
    y0 = Math.floor(y0 / step) * step; y1 = Math.ceil(y1 / step) * step;
    const ticks = []; for (let t = y0; t <= y1 + step / 2; t += step) ticks.push(+t.toFixed(6));
    const days = []; const d0 = new Date(x0); d0.setHours(0, 0, 0, 0); for (let d = d0.getTime() + 864e5; d < x1; d += 864e5) days.push(d);
    const path = s => s.points.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join('');
    el.innerHTML = `<h3>${esc(cfg.title)}</h3><div class="sub">${esc(cfg.sub || '')}</div><svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="${esc(cfg.title)}">
      <g class="grid">${ticks.map(t => `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(t)}" y2="${Y(t)}"/>`).join('')}</g>
      <g class="axis">${ticks.map(t => `<text x="${m.l - 5}" y="${Y(t) + 4}" text-anchor="end">${t.toLocaleString('en-US', { maximumFractionDigits: 2 })}</text>`).join('')}${days.map(d => `<line x1="${X(d)}" x2="${X(d)}" y1="${m.t}" y2="${Hh - m.b}" stroke="#2b4266" stroke-dasharray="2 3"/><text x="${X(d) + 3}" y="${Hh - 8}">${new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</text>`).join('')}</g>
      ${cfg.series.map(s => s.dots ? s.points.map(p => `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="3" fill="${s.color}" stroke="#13294A" stroke-width="1.5"/>`).join('') : `<path d="${path(s)}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round" ${s.dash ? 'stroke-dasharray="5 4"' : ''}/>`).join('')}
      <line class="xh" y1="${m.t}" y2="${Hh - m.b}" stroke="#F4F6F9" stroke-width="1" visibility="hidden"/><rect x="${m.l}" y="${m.t}" width="${W - m.l - m.r}" height="${Hh - m.t - m.b}" fill="transparent"/></svg>
      ${cfg.series.length > 1 ? `<div class="legend">${cfg.series.map(s => `<span><i style="background:${s.color};${s.dash ? 'background:repeating-linear-gradient(90deg,' + s.color + ' 0 5px,transparent 5px 8px)' : ''}${s.dots ? ';width:7px;height:7px;border-radius:50%' : ''}"></i>${esc(s.name)}</span>`).join('')}</div>` : ''}<div class="tip"></div>`;
    const svg = $('svg', el), tip = $('.tip', el), xh = $('.xh', el);
    svg.addEventListener('mousemove', e => {
      const b = svg.getBoundingClientRect(), sx = (e.clientX - b.left) / b.width * W;
      const t = x0 + (sx - m.l) / (W - m.l - m.r) * (x1 - x0);
      const near = cfg.series.map(s => { const p = s.points.reduce((a, c) => Math.abs(c[0] - t) < Math.abs(a[0] - t) ? c : a, s.points[0]); return [s, p]; }).filter(x => x[1]);
      if (!near.length) return;
      const tx = near[0][1][0];
      xh.setAttribute('x1', X(tx)); xh.setAttribute('x2', X(tx)); xh.setAttribute('visibility', 'visible');
      tip.style.display = 'block'; tip.innerHTML = `${new Date(tx).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })} EST<br>` + near.map(([s, p]) => `${esc(s.name)}: <b>${p[1]}${cfg.unit}</b>`).join('<br>');
      const px = (e.clientX - el.getBoundingClientRect().left); tip.style.left = Math.min(px + 12, el.clientWidth - 170) + 'px'; tip.style.top = (e.clientY - el.getBoundingClientRect().top - 10) + 'px';
    });
    svg.addEventListener('mouseleave', () => { tip.style.display = 'none'; xh.setAttribute('visibility', 'hidden'); });
  }
  const tEST = s => { const [d, t] = s.split('T'); const [y, mo, da] = d.split('-').map(Number); const [h, mi] = (t || '0:0').split(':').map(Number); return new Date(y, mo - 1, da, h, mi).getTime(); };

  R.weather = async () => {
    const [H, D, T, files, cat] = await Promise.all([get('data/weather/hourly'), get('data/weather/daily'), get('data/weather/tides'), get('data/files'), get('data/catalog')]);
    const byKey = {}; cat.items.forEach(i => byKey[i.key] = i);
    const docs = Object.entries(files.files).filter(([k, f]) => /noaa/.test(f.file)).map(([k, f]) => ({ f, it: byKey[k] })).filter(x => x.it);
    const stations = Object.entries(H.stations).filter(([k, s]) => s.reports.length);
    view.innerHTML = `<div id="wxt"></div>
      <h2>Hour by hour at the airports <small>NOAA Integrated Surface Database</small></h2>
      <div class="wxsel" role="group" aria-label="Station">${stations.map(([k, s], i) => `<button data-st="${k}" aria-pressed="${i === 0}">${esc(s.name)}</button>`).join('')}</div>
      <div class="charts"><div class="chart" id="c1"></div><div class="chart" id="c2"></div><div class="chart" id="c3"></div><div class="chart" id="c4"></div></div>
      <p class="note">Each point is an original hourly or special observation. Wind and gust share one axis (both mph). Gusts are plotted only when reported. Times are Eastern Standard Time.</p>
      <h2>Coastal water levels <small>NOAA tide gauges</small></h2>
      <div class="charts"><div class="chart" id="t1"></div><div class="chart" id="t2"></div></div>
      <p class="note">Observed water compared with the astronomical tide predicted for the same hours. The gap between the two lines is the storm surge. Feet above mean lower low water.</p>
      <h2>Snowfall across Rhode Island and its borders <small>cooperative observers, GHCN-Daily</small></h2>
      <div class="two"><div id="snowmap" class="map"></div><div class="chart" id="sbar" style="padding-bottom:4px"></div></div>
      <h2>Daily station records</h2><div class="wxsel"><button id="mt" aria-pressed="false">Show original metric values</button></div><div class="scroll" id="dtab"></div>
      <h2>Forecast and what fell</h2>
      <p>NOAA’s own survey of the storm, published in September 1978, records every watch and warning the Weather Service Office at Providence issued (<a href="${BASE}item/?id=BLZ-000632">Natural Disaster Survey Report 78-1, BLZ-000632</a>). A Winter Storm Watch went out at 5 a.m. on Sunday, February 5, and a Heavy Snow Watch for six inches or more at 5 p.m. When snow began around noon on Monday, the Heavy Snow Warning forecast <b>8 to 16 inches</b>. The survey puts the storm’s totals at 25 to 27 inches, up to 33 inches around Burrillville; the cooperative observers’ daily records below add up to as much as 38 inches.</p>
      <div class="chart" id="fvo"></div>
      <h2>Original weather documents</h2><div class="docs">${docs.map(({ f, it }) => `<a href="${itemHref(it.id)}"><img loading="lazy" src="${BASE + f.preview}" alt=""><span>${esc(it.title)}</span></a>`).join('')}</div>
      <h2>Data</h2><p>Download the observations exactly as retrieved, with source units preserved: <a href="${BASE}data/weather/hourly.json">hourly airport reports</a> (${esc(H.units_note)}), <a href="${BASE}data/weather/daily.json">daily station records</a>, <a href="${BASE}data/weather/tides.json">tide gauges</a>.</p>`;
    wxTiles($('#wxt'));
    const drawSt = k => {
      const r = H.stations[k].reports.filter(x => x.est >= '1978-02-05T12' && x.est <= '1978-02-09T00');
      const P = (f) => r.filter(x => x[f] != null).map(x => [tEST(x.est), x[f]]);
      lineChart($('#c1'), { title: 'Temperature', sub: 'Degrees Fahrenheit', unit: '°F', series: [{ name: 'Temperature', color: '#5B9BE0', points: P('temp_f') }], dec: 0 });
      lineChart($('#c2'), { title: 'Wind', sub: 'Miles per hour', unit: ' mph', yMin: 0, series: [{ name: 'Sustained wind', color: '#5B9BE0', points: P('wind_mph') }, { name: 'Gust', color: '#D81E4A', dots: true, points: P('gust_mph') }] });
      lineChart($('#c3'), { title: 'Sea-level pressure', sub: 'Inches of mercury', unit: ' inHg', dec: 2, series: [{ name: 'Pressure', color: '#5B9BE0', points: P('slp_inhg') }] });
      lineChart($('#c4'), { title: 'Visibility', sub: 'Miles (snow and blowing snow drive it toward zero)', unit: ' mi', yMin: 0, dec: 1, series: [{ name: 'Visibility', color: '#5B9BE0', points: P('vis_mi') }] });
      $$('.wxsel [data-st]').forEach(b => b.setAttribute('aria-pressed', b.dataset.st === k));
    };
    $$('.wxsel [data-st]').forEach(b => b.onclick = () => drawSt(b.dataset.st));
    drawSt(stations[0][0]);
    Object.values(T.stations).forEach((s, i) => {
      const pts = f => s.series.filter(x => x[f] != null).map(x => [tEST(x.t.replace(' ', 'T')), +x[f].toFixed(2)]);
      lineChart($('#t' + (i + 1)), { title: s.name + ' tide gauge', sub: 'Feet above mean lower low water', unit: ' ft', dec: 1, series: [{ name: 'Observed', color: '#5B9BE0', points: pts('observed_ft') }, { name: 'Predicted tide', color: '#D81E4A', dash: true, points: pts('predicted_ft') }] });
    });
    const st = Object.values(D.stations).filter(s => s.storm_snow_in != null && s.storm_snow_in > 0).sort((a, b) => b.storm_snow_in - a.storm_snow_in);
    const max = st[0].storm_snow_in;
    $('#sbar').innerHTML = `<h3>Snow, February 5–8 daily totals</h3><div class="sub">Inches; Rhode Island stations in blue, neighboring Massachusetts and Connecticut stations in gray</div>${st.map(s => `<div style="display:grid;grid-template-columns:150px 1fr 44px;gap:6px;align-items:center;font:12px var(--sans);margin:3px 0"><span>${esc(s.name)}, ${s.state}</span><span style="height:12px;background:${s.state === 'RI' ? '#5B9BE0' : '#6b7a90'};width:${(s.storm_snow_in / max * 100).toFixed(1)}%;border-radius:0 4px 4px 0"></span><b style="text-align:right">${s.storm_snow_in}</b></div>`).join('')}<p class="note">Cooperative observers usually read their gauges in the morning, so a day’s total can include the previous afternoon.</p>`;
    const riSt = st.filter(s => s.state === 'RI'), fmax = 40, pct = v => (v / fmax * 100).toFixed(1) + '%';
    $('#fvo').innerHTML = `<h3>Forecast and observed snowfall, Rhode Island</h3><div class="sub">Inches. Rust: the 8–16 inch range in the Heavy Snow Warning issued around noon, February 6. Blue: storm totals measured at Rhode Island stations, February 5–8.</div>
      <div style="display:grid;grid-template-columns:190px 1fr 44px;gap:6px;align-items:center;font:12px var(--sans);margin:6px 0"><span><b>Forecast, noon Feb 6</b></span><span style="position:relative;height:14px"><span style="position:absolute;left:${pct(8)};width:${pct(8)};height:14px;background:#B5123A;border-radius:4px"></span></span><b style="text-align:right">8–16</b></div>
      ${riSt.map(s => `<div style="display:grid;grid-template-columns:190px 1fr 44px;gap:6px;align-items:center;font:12px var(--sans);margin:3px 0"><span>${esc(s.name)}${s.town ? ' (' + esc(s.town) + ')' : ''}</span><span style="height:12px;background:#5B9BE0;width:${pct(s.storm_snow_in)};border-radius:0 4px 4px 0"></span><b style="text-align:right">${s.storm_snow_in}</b></div>`).join('')}
      <p class="note">Forecast: NOAA Natural Disaster Survey Report 78-1. Observed: GHCN-Daily cooperative and airport records.</p>`;
    loadLeaflet().then(L => {
      if (!L) return;
      const map = L.map('snowmap', { scrollWheelZoom: false }).setView([41.7, -71.5], 9);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 15, attribution: '&copy; OpenStreetMap contributors' }).addTo(map);
      Object.values(D.stations).forEach(s => {
        const v = s.storm_snow_in;
        L.circleMarker([s.lat, s.lon], { radius: v ? 4 + v / 3 : 4, color: '#0A1428', weight: 1, fillColor: v ? (s.state === 'RI' ? '#5B9BE0' : '#6b7a90') : '#fff', fillOpacity: .85 }).addTo(map)
          .bindTooltip(`${esc(s.name)}, ${s.state}: ${v != null ? v + ' in (Feb 5–8)' : 'no snowfall reported'}${s.max_depth_in != null ? '; greatest depth ' + s.max_depth_in + ' in' : ''}`);
      });
    });
    let metric = false;
    const tab = () => {
      const days = ['1978-02-05', '1978-02-06', '1978-02-07', '1978-02-08', '1978-02-09'];
      const rows = Object.values(D.stations).filter(s => s.state === 'RI').concat(Object.values(D.stations).filter(s => s.state !== 'RI'));
      const u = metric ? '_metric' : '';
      $('#dtab').innerHTML = `<table class="data"><tr><th>Station</th>${days.map(d => `<th>${d.slice(5)} snow</th><th>${d.slice(5)} depth</th>`).join('')}</tr>${rows.map(s => `<tr><td>${esc(s.name)}, ${s.state}</td>${days.map(d => { const v = s.days[d] || {}; const f = k => v[k + u] != null ? v[k + u] : '–'; return `<td>${f('SNOW')}</td><td>${f('SNWD')}</td>`; }).join('')}</tr>`).join('')}</table><p class="note">${metric ? 'Original values as served by NCEI: millimeters.' : 'Inches.'} Dashes: not reported.</p>`;
      $('#mt').textContent = metric ? 'Show inches' : 'Show original metric values';
    };
    $('#mt').onclick = () => { metric = !metric; tab(); };
    tab();
  };

  const run = R[TYPE] || R[PAGE];
  if (run) run().catch(e => { console.error(e); view.innerHTML = `<p class="msg err">The archive data could not be loaded (${esc(e.message)}). Please reload the page.</p>`; });
})();
