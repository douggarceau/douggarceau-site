(function () {
  'use strict';
  const base = '/theory/species-split-2127/';
  const route = location.pathname.slice(base.length).replace(/index\.html$/, '');
  const pages = [
    ['Study', ''], ['Research paper', 'research/'],
    ['Century timeline', 'timeline/'], ['Scenario archive', 'book/']
  ];
  const sections = {
    '': [
      ['Evidence register', 'h-reg'], ['Hypotheses', 'h-hyp'], ['Data', 'h-data'],
      ['Adoption and non-use', 'box-adopters'], ['Method', 'h-method'],
      ['Inventions', 'h-inv'], ['Social movements', 'h-mov'],
      ['Legal milestones', 'h-legal'], ['Scenarios', 'h-scen']
    ],
    'research/': [
      ['Field study', '31-primary-empirical-paper-does-an-equivalent-service-channel-prevent-an-ai-access-penalty'],
      ['Results', '5-results-to-january-31-2127'], ['Downloads', 'downloads-title'],
      ['Abstract', 'abstract'], ['Observed baseline', '2-what-was-knowable-on-january-31-2026'],
      ['Century model', '4-the-century-model'], ['Sensitivity', '51-identification-and-sensitivity']
    ],
    'timeline/': [
      ['Pick a year', 'year'], ['Filter timeline', 'q'], ['Timeline legend', 'timeline-legend'],
      ['Decade index', 'density'], ['Timeline entries', 'vp']
    ],
    'book/': [
      ['Pick a year', 'yr'], ['Scenario findings', 'findings'], ['Appendix', 'appendix'],
      ['2026 baseline', 'baseline'], ['2027 entry', 'y2027'], ['2127 entry', 'y2127']
    ]
  };
  if (!sections[route]) return;

  function node(tag, label) {
    const el = document.createElement(tag);
    if (label) el.textContent = label;
    return el;
  }

  function link(label, href) {
    const el = node('a', label);
    el.href = href;
    return el;
  }

  function dropdown(label, links) {
    const details = node('details');
    const summary = node('summary', label);
    const list = node('ul');
    for (const item of links) {
      const row = node('li');
      row.append(item);
      list.append(row);
    }
    details.append(summary, list);
    return details;
  }

  function fold(value) {
    return String(value || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  async function get(path, format) {
    const response = await fetch(base + path);
    if (!response.ok) throw new Error('HTTP ' + response.status);
    return format === 'json' ? response.json() : response.text();
  }

  function paperEntries(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return [...doc.querySelectorAll('article section[id]')].flatMap(section => {
      const heading = [...section.children].find(child => /^H[1-6]$/.test(child.tagName));
      if (!heading) return [];
      const content = [...section.children].filter(child =>
        child !== heading && !['SECTION', 'NAV'].includes(child.tagName)
      ).map(child => child.textContent.trim()).join(' ');
      return [{title: heading.textContent, text: content, path: 'research/#' + section.id, group: 'Research paper'}];
    });
  }

  function evidenceEntries(data) {
    const entries = [];
    const add = (item, title, text, group, timeline) => {
      entries.push({title, text: [item.id, text].join(' '), path: (timeline ? 'timeline/' : '') + '#' + item.id, group});
    };
    for (const r of data.records || []) {
      add(r, r.title, [r.summary, r.notes, r.speaker, r.quote].join(' '), 'Evidence register', false);
    }
    for (const h of data.hypotheses || []) add(h, h.title, h.statement, 'Study hypothesis', false);
    for (const a of data.advancements || []) {
      const origin = a.origin || {};
      const timeline = origin.list === 'Named product inventory' || /^Transhumanism/.test(origin.section || '');
      add(a, a.name, [a.what_it_does, a.category].join(' '), timeline ? 'Timeline · advancement' : 'Study inventory', timeline);
    }
    for (const m of data.social_movements || []) add(m, m.movement, m.status, 'Timeline · movement', true);
    for (const m of data.legal_milestones || []) add(m, m.title, m.summary || m.status, 'Timeline · legal milestone', true);
    for (const e of (data.scenario_draft || {}).entries || []) add(e, e.title, [e.year, e.milestone].join(' '), 'Timeline · scenario', true);
    return entries;
  }

  function archiveEntries(book) {
    return (book.parts || []).flatMap(part => (part.years_list || []).map(([year, user, nonUser, finding]) => ({
      title: 'January 31, ' + year,
      text: [part.title, user, nonUser, finding].join(' '),
      path: 'book/#y' + year,
      group: 'Scenario archive · fiction'
    })));
  }

  let indexed;
  function searchIndex() {
    if (!indexed) {
      indexed = Promise.allSettled([
        get('research/', 'html').then(paperEntries),
        get('evidence.json', 'json').then(evidenceEntries),
        get('book/book.json', 'json').then(archiveEntries)
      ]).then(results => {
        const entries = results.flatMap(result => result.status === 'fulfilled' ? result.value : []);
        const partial = results.some(result => result.status === 'rejected');
        return {entries, partial};
      });
    }
    return indexed;
  }

  function setupSearch(panel) {
    const form = node('form');
    form.setAttribute('role', 'search');
    form.setAttribute('aria-label', 'Search The AI Divide');
    const input = node('input');
    input.type = 'search';
    input.required = true;
    input.placeholder = 'Search the project';
    input.setAttribute('aria-label', 'Search the project');
    const button = node('button', 'Search');
    button.type = 'submit';
    const results = node('div');
    results.hidden = true;
    results.className = 'ai-results';
    results.id = 'ai-project-search-results';
    input.setAttribute('aria-controls', results.id);
    const status = node('p');
    status.setAttribute('role', 'status');
    const list = node('ol');
    results.append(status, list);
    form.append(input, button);
    panel.append(form, results);

    let request = 0;
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const phrase = fold(input.value.trim());
      const words = phrase.split(/\s+/).filter(Boolean);
      if (!words.length) return;
      const pending = ++request;
      results.hidden = false;
      list.replaceChildren();
      status.textContent = 'Searching…';
      const {entries, partial} = await searchIndex();
      if (pending !== request) return;
      const matches = [];
      for (const entry of entries) {
        const title = fold(entry.title);
        const searchable = fold([entry.title, entry.group, entry.text].join(' '));
        if (!words.every(word => searchable.includes(word))) continue;
        const score = (title === phrase ? 12 : title.includes(phrase) ? 7 : 0) +
          words.filter(word => title.includes(word)).length * 2 + (searchable.includes(phrase) ? 1 : 0);
        matches.push({entry, score});
      }
      matches.sort((a, b) => b.score - a.score);
      const shown = matches.slice(0, 12);
      status.textContent = !entries.length ? 'Search is temporarily unavailable. Try again.' :
        !matches.length ? 'No matches.' : matches.length > shown.length ?
          'Showing ' + shown.length + ' of ' + matches.length + ' matches. Refine your search for more specific results.' :
          matches.length + (matches.length === 1 ? ' match.' : ' matches.');
      if (partial) {
        indexed = null;
        if (entries.length) status.textContent += ' Some sources were unavailable.';
      }
      for (const {entry} of shown) {
        const row = node('li');
        row.append(link(entry.title, base + entry.path), node('small', entry.group));
        list.append(row);
      }
    });
    input.addEventListener('input', () => {
      if (input.value) return;
      request++;
      results.hidden = true;
      status.textContent = '';
      list.replaceChildren();
    });
    return {input, results};
  }

  function mount() {
    if (document.getElementById('ai-project-tools')) return;
    const stylesheet = node('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = base + 'project-tools.css';
    document.head.append(stylesheet);
    if (route === 'timeline/') {
      const legend = document.querySelector('.legend');
      if (legend) legend.id = 'timeline-legend';
    }
    const panel = node('nav');
    panel.id = 'ai-project-tools';
    panel.setAttribute('aria-label', 'AI Divide navigation and search');
    const project = dropdown('Project pages', pages.map(([label, path]) => {
      const item = link(label, base + path);
      if (path === route) item.setAttribute('aria-current', 'page');
      return item;
    }));
    const localSections = sections[route].filter(([, id]) => document.getElementById(id));
    const jump = dropdown('Jump to section', localSections.map(([label, id]) => link(label, '#' + id)));
    jump.querySelector('summary').setAttribute('aria-keyshortcuts', 'Alt+Shift+J');
    jump.querySelector('summary').title = 'Keyboard shortcut: Alt+Shift+J';
    panel.append(project, jump);
    const {input, results} = setupSearch(panel);
    const shortcuts = node('div');
    shortcuts.className = 'ai-shortcuts';
    shortcuts.append(...localSections.slice(0, 3).map(([label, id]) => link(label, '#' + id)));
    if(route===''){
      // Store only the public section identifier, never queries or document text.
      const key='divide.section.v1';
      try {
        const last=localSections.find(([,id])=>id===localStorage.getItem(key));
        if(last)shortcuts.prepend(link('Resume reading', '#'+last[1]));
      } catch {}
      const saveSection=()=>{
        if(scrollY<300)return;
        const current=localSections.map(([,id])=>document.getElementById(id)).filter(el=>el&&el.getBoundingClientRect().top<=innerHeight*.55).sort((a,b)=>b.getBoundingClientRect().top-a.getBoundingClientRect().top)[0];
        if(current)try{localStorage.setItem(key,current.id)}catch{}
      };
      window.addEventListener('pagehide',saveSection);
      document.addEventListener('visibilitychange',()=>{if(document.hidden)saveSection()});
      jump.querySelector('summary').textContent='Contents';
    }
    panel.append(shortcuts);
    const siteNav = document.getElementById('dgNav');
    if (siteNav) siteNav.after(panel);
    else document.body.prepend(panel);

    const menus = [project, jump];
    for (const details of menus) {
      details.addEventListener('toggle', () => {
        if (details.open) menus.filter(other => other !== details).forEach(other => { other.open = false; });
      });
    }
    panel.addEventListener('click', event => {
      const target = event.target.closest('a');
      if (!target) return;
      menus.forEach(menu => { menu.open = false; });
      const href = target.getAttribute('href');
      if (!href || !href.startsWith('#')) return;
      const destination = document.getElementById(href.slice(1));
      if (destination) {
        if (!destination.matches('a, input, select, button, textarea, [tabindex]')) destination.tabIndex = -1;
        destination.focus({preventScroll: true});
      }
    });
    document.addEventListener('click', event => {
      if (!panel.contains(event.target)) menus.forEach(menu => { menu.open = false; });
    });
    document.addEventListener('keydown', event => {
      if (event.altKey && event.shiftKey && !event.ctrlKey && !event.metaKey && event.code === 'KeyJ') {
        event.preventDefault();
        jump.open = true;
        jump.querySelector('summary').focus();
      } else if (event.key === 'Escape' && panel.contains(document.activeElement)) {
        const menu = menus.find(item => item.open);
        if (menu) {
          menu.open = false;
          menu.querySelector('summary').focus();
        } else if (!results.hidden) {
          results.hidden = true;
          input.focus();
        }
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
