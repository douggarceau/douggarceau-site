/* The AI Divide (species-split study): renders evidence.json into HTML.
   Shared by the page (window.SpeciesSplit) and tools/species-split-2127/prerender.js (Node),
   so the static copy baked into index.html matches what the browser draws. */
(function (root) {
  'use strict';

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var SCALES = [['individual', 'Individual'], ['group', 'Group'], ['planetary', 'Planetary']];
  var TYPE_LABELS = {
    attributed_forecast: 'Attributed forecast',
    adoption_observation: 'Adoption observation',
    trust_statement: 'Trust statement',
    deployment_figure: 'Deployment or production figure',
    forecast_outcome: 'Forecast outcome',
    study_hypothesis: 'Study hypothesis'
  };
  var DECISION_LABELS = {
    adopted: 'Adopted',
    declined: 'Deliberate refusal',
    postponed: 'Postponed',
    no_access: 'No access',
    discontinued: 'Stopped using',
    unknown: 'Unknown'
  };
  var ACCESS_LABELS = {
    available_with_choice: 'Available, with a meaningful choice',
    available_constrained: 'Available, with constrained choice',
    mandated: 'Use required',
    not_available: 'Not available',
    unknown: 'Access unknown'
  };
  var STANCE_LABELS = {
    follow_trusted_ai: 'Intends to follow recommendations from a trusted AI system',
    evaluate_individually: 'Evaluates each advancement individually',
    decline_ai_recommendations: 'Will not act on AI recommendations',
    undecided: 'Undecided',
    unknown: 'Unknown'
  };
  var AI_ROLE_LABELS = { unknown: 'Unknown', none: 'None documented by the source', assisted: 'AI-assisted', primary: 'Primarily AI-designed' };
  var NON_ADOPTION = ['declined', 'postponed', 'no_access', 'discontinued'];

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function safeUrl(u) { return /^https?:\/\//i.test(u || '') ? u : '#'; }

  // Dates are ISO strings of YYYY, YYYY-MM or YYYY-MM-DD; formatted without time zones.
  function fmtDate(d) {
    if (!d) return 'Date not recorded';
    var p = String(d).split('-');
    if (p.length === 1) return p[0];
    if (p.length === 2) return MONTHS[+p[1] - 1] + ' ' + p[0];
    return MONTHS[+p[1] - 1] + ' ' + (+p[2]) + ', ' + p[0];
  }
  function year(d) { return parseInt(String(d || '').slice(0, 4), 10) || null; }
  function pct(x) { return x == null ? 'not reported' : (Math.round(x * 1000) / 10) + '%'; }
  function byDate(a, b) { return String(a.date || '').localeCompare(String(b.date || '')) || String(a.id).localeCompare(String(b.id)); }
  function dl(rows) {
    var h = '';
    rows.forEach(function (r) { if (r[1] != null && r[1] !== '') h += '<dt>' + esc(r[0]) + '</dt><dd>' + r[1] + '</dd>'; });
    return h ? '<dl class="facts">' + h + '</dl>' : '';
  }
  var SRC_TYPES = { peer_reviewed: 'peer-reviewed', regulatory: 'regulatory', clinical_trial_registry: 'trial registry', government: 'government', official_company: 'developer', news: 'news', other: 'other' };
  var VERDICTS = { supported: 'Supported by the sources below', partly_supported: 'Partly supported by the sources below', contradicted: 'Contradicted by the sources below', no_source_found: 'No source found yet' };
  function docLine(t) {
    var d = t.documentation; if (!d) return '';
    return '<p class="doc doc-' + esc(d.verdict) + '"><strong>Documentation:</strong> ' + esc(VERDICTS[d.verdict] || d.verdict) + ' <span class="muted">(checked ' + esc(fmtDate(d.checked)) + ')</span>' +
      (d.correction ? '<br><strong>Correction:</strong> ' + esc(d.correction) : '') + (d.notes ? '<br><span class="muted">' + esc(d.notes) + '</span>' : '') + '</p>';
  }
  function leadsHtml(t) {
    var r = t.register; if (!r) return '';
    var h = r.assessment ? '<p class="muted"><strong>Research register ' + esc(r.entry) + ':</strong> ' + esc(r.assessment) + '</p>' : '';
    return h + leadLists(r);
  }
  function leadLists(r) {
    var L = (r && r.leads) || [], open = L.filter(function (l) { return !l.screen; }), out = L.filter(function (l) { return l.screen && l.screen.decision === 'drop'; });
    var li = function (l) { return '<li><a href="' + esc(safeUrl(l.url)) + '" rel="noopener">' + esc(l.label) + '</a>' + (l.screen && l.screen.reason ? ' <span class="muted">· ' + esc(l.screen.reason) + '</span>' : '') + '</li>'; };
    return (open.length ? '<details class="leads"><summary>Leads to screen (' + open.length + '). Not yet evidence.</summary><ul>' + open.map(li).join('') + '</ul></details>' : '') +
      (out.length ? '<details class="leads"><summary>Leads screened and set aside (' + out.length + ')</summary><ul>' + out.map(li).join('') + '</ul></details>' : '');
  }
  function sourceLinks(sources) {
    if (!sources || !sources.length) return '<p class="src muted">No source linked.</p>';
    return '<ul class="src">' + sources.map(function (s) {
      var host = '';
      try { host = new URL(s.url).hostname.replace(/^www\./, ''); } catch (e) { host = s.publisher || ''; }
      return '<li><a href="' + esc(safeUrl(s.url)) + '" rel="noopener">' + esc(s.label || s.url) + '</a> <span class="muted">(' + esc(host) + (s.type ? ' · ' + esc(SRC_TYPES[s.type] || s.type) : '') + (s.date ? ' · ' + esc(s.date) : '') + ')</span>' +
        (s.supports ? '<br><span class="muted">' + esc(s.supports) + '</span>' : '') + '</li>';
    }).join('') + '</ul>';
  }
  function idLinks(ids) {
    return ids.map(function (id) { return '<a href="#' + esc(id) + '">' + esc(id) + '</a>'; }).join(', ');
  }
  function revisions(revs) {
    if (!revs || !revs.length) return '';
    return '<details class="revs"><summary>Record history (' + revs.length + ')</summary><ul>' + revs.map(function (r) {
      return '<li><time datetime="' + esc(r.date) + '">' + esc(fmtDate(r.date)) + '</time>: ' + esc(r.change) + (r.reason ? ' <span class="muted">' + esc(r.reason) + '</span>' : '') + '</li>';
    }).join('') + '</ul></details>';
  }

  function index(data) {
    var all = {};
    (data.records || []).forEach(function (r) { all[r.id] = r; });
    (data.advancements || []).forEach(function (a) { all[a.id] = a; });
    (data.subjects || []).forEach(function (s) { all[s.id] = s; });
    return all;
  }

  /* ---------- Boxes: AI adopters / AI non-adopters at three scales ---------- */

  function scaleOf(r, idx) {
    if (r.unit && r.unit.scale) return r.unit.scale;
    var s = r.subject_id && idx[r.subject_id];
    return s ? s.scale : null;
  }
  function unitName(r, idx) {
    var s = r.subject_id && idx[r.subject_id];
    return (s && s.description) || (r.unit && r.unit.description) || r.subject_id || 'Unit not described';
  }
  function advName(id, idx) { var a = idx[id]; return a ? a.name : (id || 'Advancement not recorded'); }

  // Latest decision per subject and advancement; earlier ones kept as history.
  function decisionHistories(obs) {
    var map = {};
    obs.filter(function (r) { return r.decision; }).sort(byDate).forEach(function (r) {
      var k = (r.subject_id || r.id) + '|' + r.advancement_id;
      (map[k] = map[k] || []).push(r);
    });
    return Object.keys(map).map(function (k) { var h = map[k]; return { latest: h[h.length - 1], history: h }; });
  }

  function decisionItem(entry, idx) {
    var r = entry.latest;
    var earlier = entry.history.slice(0, -1).map(function (e) {
      return esc(DECISION_LABELS[e.decision] || e.decision) + ' (' + esc(fmtDate(e.date)) + ', <a href="#' + esc(e.id) + '">' + esc(e.id) + '</a>)';
    });
    return '<li class="obs"><strong>' + esc(unitName(r, idx)) + '</strong>: ' + esc(DECISION_LABELS[r.decision] || r.decision) +
      ', ' + esc(advName(r.advancement_id, idx)) + dl([
        ['Date', esc(fmtDate(r.date))],
        ['Access', esc(ACCESS_LABELS[r.access_status] || 'Access unknown')],
        ['Denominator', r.denominator ? esc((r.denominator.value != null ? r.denominator.value + ' · ' : '') + (r.denominator.description || '')) : null],
        ['Coverage', r.coverage ? esc(r.coverage) : null],
        ['Uncertainty', r.uncertainty ? esc(r.uncertainty) : null],
        ['Earlier decisions', earlier.length ? earlier.join('; ') : null],
        ['Record', '<a href="#' + esc(r.id) + '">' + esc(r.id) + '</a>']
      ]) + '</li>';
  }

  function sharesItem(r, box, idx) {
    var s = r.shares || {};
    var rows = [];
    if (box === 'adopters') rows.push(['Adopted', esc(pct(s.adopted))]);
    else NON_ADOPTION.forEach(function (k) { rows.push([DECISION_LABELS[k], esc(pct(s[k]))]); });
    rows.push(['Unknown status', esc(pct(s.unknown))]);
    rows.push(['Date', esc(fmtDate(r.date))]);
    rows.push(['Denominator', r.denominator ? esc((r.denominator.value != null ? Number(r.denominator.value).toLocaleString('en-US') + ' · ' : '') + (r.denominator.description || '')) : 'not reported']);
    rows.push(['Coverage', esc(r.coverage || 'not reported')]);
    rows.push(['Definition of adoption', r.adoption_definition ? esc(r.adoption_definition) : null]);
    rows.push(['Access', esc(ACCESS_LABELS[r.access_status] || 'Access unknown')]);
    rows.push(['Uncertainty', r.uncertainty ? esc(r.uncertainty) : null]);
    rows.push(['Record', '<a href="#' + esc(r.id) + '">' + esc(r.id) + '</a>']);
    return '<li class="obs"><strong>' + esc(unitName(r, idx)) + '</strong>: ' + esc(advName(r.advancement_id, idx)) + dl(rows) + '</li>';
  }

  function trustItem(r, idx) {
    return '<li class="obs"><strong>' + esc(unitName(r, idx)) + '</strong>: stated willingness, not observed use' + dl([
      ['Stance', esc(STANCE_LABELS[r.stance] || r.stance)],
      ['Statement', r.quote ? '“' + esc(r.quote) + '”' : esc(r.summary || '')],
      ['Date', esc(fmtDate(r.date))],
      ['Record', '<a href="#' + esc(r.id) + '">' + esc(r.id) + '</a>']
    ]) + '</li>';
  }

  var EMPTY = {
    individual: 'No individual examples are recorded yet. Individuals are added only from public, consented or anonymized information.',
    group: 'No group-level observation is recorded yet.',
    planetary: 'No planetary estimate is recorded yet. This view stays empty until a source with worldwide population coverage reports a share.'
  };

  function boxView(data, idx, box, scale) {
    var recs = data.records || [];
    var obs = recs.filter(function (r) { return r.record_type === 'adoption_observation' && scaleOf(r, idx) === scale; });
    var items = [];
    decisionHistories(obs).forEach(function (e) {
      var d = e.latest.decision;
      if ((box === 'adopters' && d === 'adopted') || (box === 'non' && NON_ADOPTION.indexOf(d) > -1)) items.push([e.latest.date, decisionItem(e, idx)]);
    });
    obs.filter(function (r) { return r.shares; }).forEach(function (r) {
      var s = r.shares, has = box === 'adopters' ? s.adopted != null : NON_ADOPTION.some(function (k) { return s[k] != null; });
      if (has) items.push([r.date, sharesItem(r, box, idx)]);
    });
    if (box === 'adopters') {
      recs.filter(function (r) { return r.record_type === 'trust_statement' && r.stance === 'follow_trusted_ai' && scaleOf(r, idx) === scale; })
        .forEach(function (r) { items.push([r.date, trustItem(r, idx)]); });
    }
    items.sort(function (a, b) { return String(b[0]).localeCompare(String(a[0])); });
    return items.length ? '<ul class="obs-list">' + items.map(function (i) { return i[1]; }).join('') + '</ul>'
      : '<p class="empty">' + esc(EMPTY[scale]) + '</p>';
  }

  function boxes(data) {
    var idx = index(data);
    var spec = [
      ['adopters', 'AI adopters', 'People and groups with documented adoption, including people who accept some advances and decline others, and people who say they are willing to adopt future AI-recommended advances.'],
      ['non', 'AI non-adopters', 'People and groups with documented non-use, kept apart by reason: deliberate refusal, postponement, lack of access, or stopping.']
    ];
    return spec.map(function (b) {
      return '<section class="pbox pbox-' + b[0] + '" aria-labelledby="box-' + b[0] + '"><h2 id="box-' + b[0] + '">' + esc(b[1]) + '</h2><p class="lede">' + esc(b[2]) + '</p>' +
        SCALES.map(function (s) {
          return '<div class="scale" data-scale="' + s[0] + '"><h3>' + s[1] + '</h3>' + boxView(data, idx, b[0], s[0]) + '</div>';
        }).join('') + '</section>';
    }).join('');
  }

  /* ---------- Hypotheses ---------- */

  function hypotheses(data) {
    return (data.hypotheses || []).map(function (h) {
      return '<article class="rec hyp" id="' + esc(h.id) + '"><p class="tag"><span class="type">' + esc(TYPE_LABELS.study_hypothesis) + '</span> <span class="rid">' + esc(h.id) + '</span></p>' +
        '<h3>' + esc(h.title) + '</h3><p>' + esc(h.statement) + '</p>' +
        '<h4>Criteria</h4><ul>' + (h.criteria || []).map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul>' +
        dl([
          ['Possible findings', esc((h.possible_findings || []).join(' · '))],
          ['Status', esc(h.status)],
          ['Likelihood', h.likelihood == null ? esc(h.likelihood_note || 'Undetermined') : esc(h.likelihood)]
        ]) + ((h.sources || []).length ? '<p class="muted">Measurement source:</p>' + sourceLinks(h.sources) : '') + '</article>';
    }).join('');
  }

  /* ---------- Advancements (inventions) and social movements ---------- */

  var DEV_LABELS = { demonstrated: 'Demonstrated', projected: 'Projected', speculative: 'Speculative', available: 'Available', not_public: 'Not for public release', withdrawn: 'Withdrawn from market' };
  var BASIS_LABELS = { baseline: 'Baseline record', target: 'Developer target', estimate: 'Estimate', none: 'No release date' };

  // Keep list order; one heading per section of the source list.
  function groupBy(list, keyFn) {
    var order = [], groups = {};
    list.forEach(function (x) { var k = keyFn(x); if (!groups[k]) { groups[k] = []; order.push(k); } groups[k].push(x); });
    return order.map(function (k) { return [k, groups[k]]; });
  }

  function advItem(a) {
    var avail = (a.availability || []).length
      ? a.availability.map(function (v) {
        return esc(fmtDate(v.date)) + ' · ' + esc(v.places || 'Places not recorded') + ' · ' + esc(v.who_could_access || 'Eligibility not recorded') + (v.conditions ? ' · ' + esc(v.conditions) : '');
      }).join('; ')
      : esc(a.availability_note || 'No public availability recorded.');
    var role = a.ai_design_role || { level: 'unknown' }, per = a.projected_period;
    return '<li class="item" id="' + esc(a.id) + '"><p class="tag"><span class="rid">' + (a.product_number ? 'No. ' + a.product_number + ' · ' : '') + esc(a.id) + '</span>' +
      (a.placement_basis ? ' <span>' + esc(BASIS_LABELS[a.placement_basis] || a.placement_basis) + '</span>' : '') +
      (a.development_status ? ' <span class="dev dev-' + esc(a.development_status) + '">' + esc(DEV_LABELS[a.development_status] || a.development_status) + '</span>' : '') +
      (per && per.label ? ' <span>' + esc(per.label) + '</span>' : '') + '</p>' +
      '<h4>' + esc(a.name) + '</h4><p>' + esc(a.what_it_does) + '</p>' +
      (a.projection_note ? '<p class="muted">' + esc(a.projection_note) + '</p>' : '') +
      '<p class="muted">' + (a.attribution ? esc(a.attribution) + ' · ' : '') + 'Availability: ' + avail + ' · AI role in its design: ' + esc(AI_ROLE_LABELS[role.level] || role.level) + '</p>' +
      docLine(a) +
      ((a.related_advancement_ids || []).length ? '<p class="muted">See also ' + idLinks(a.related_advancement_ids) + '</p>' : '') +
      ((a.sources || []).length ? sourceLinks(a.sources) : '') +
      ((a.reference_domains || []).length ? '<p class="muted">Reference cited in the inventory (no page link saved): ' + esc(a.reference_domains.join(', ')) + '</p>' : '') + leadsHtml(a) + '</li>';
  }

  function advancements(data) {
    var list = data.advancements || [];
    if (!list.length) return '<p class="empty">No advancements recorded yet.</p>';
    var listName = function (a) { return !a.origin ? 'Named in the baseline forecasts' : /^Transhumanism/.test(a.origin.section) ? 'Transhumanism: humans merging with machines' : a.origin.list; };
    return groupBy(list, listName).map(function (L) {
      return '<section class="alist"><h3 class="lh">' + esc(L[0]) + ' <span class="count">' + L[1].length + '</span></h3>' +
        groupBy(L[1], function (a) { return a.origin ? a.origin.section.replace(/^Transhumanism · /, '') : 'Tesla'; }).map(function (g) {
          return '<section class="group"><h4 class="gh">' + esc(g[0]) + ' <span class="count">' + g[1].length + '</span></h4><ul class="items">' + g[1].map(advItem).join('') + '</ul></section>';
        }).join('') + '</section>';
    }).join('');
  }

  function movements(data) {
    var list = data.social_movements || [];
    if (!list.length) return '<p class="empty">No social movements recorded yet.</p>';
    return groupBy(list, function (m) { return m.period && m.period.label || 'Undated'; }).map(function (g) {
      return '<section class="group"><h3>' + esc(g[0]) + ' <span class="count">' + g[1].length + '</span></h3><ul class="mv">' + g[1].map(function (m) {
        var changed = m.status !== 'projected' || (m.observed || []).length;
        return '<li id="' + esc(m.id) + '"><span class="rid">' + esc(m.id) + '</span> ' + esc(m.movement) +
          (changed ? ' <span class="muted">' + esc(m.status.charAt(0).toUpperCase() + m.status.slice(1)) + ((m.observed || []).length ? ' · documented in ' + idLinks(m.observed) : '') + '</span>' : '') +
          ((m.sources || []).length ? ' <span class="muted">· ' + (m.documentation && m.documentation.verdict === 'supported' ? 'Active now' : 'Precursor documented') + ': ' + m.sources.map(function (s, i) {
            return '<a href="' + esc(safeUrl(s.url)) + '" rel="noopener" title="' + esc((s.label || '') + (s.supports ? ': ' + s.supports : '')) + '">' + esc(s.publisher || 'source ' + (i + 1)) + '</a>';
          }).join(', ') + '</span>' : '') +
          leadLists(m.register) + '</li>';
      }).join('') + '</ul></section>';
    }).join('');
  }

  function legal(data) {
    var list = data.legal_milestones || [];
    if (!list.length) return '<p class="empty">No legal milestones recorded yet.</p>';
    return groupBy(list, function (l) { return l.status === 'documented' ? 'Documented events' : 'Projected cases and open dates'; }).map(function (g) {
      return '<section class="group"><h4 class="gh">' + esc(g[0]) + ' <span class="count">' + g[1].length + '</span></h4><ul class="items">' + g[1].map(function (l) {
        return '<li class="item" id="' + esc(l.id) + '"><p class="tag"><span class="rid">' + esc(l.id) + '</span> <span class="dev dev-' + (l.status === 'documented' ? 'demonstrated' : 'projected') + '">' + (l.status === 'documented' ? 'Documented' : 'Projected') + '</span> <span>' +
          esc(l.date ? fmtDate(l.date) : l.period.label) + '</span></p><p>' + esc(l.title) + '</p><p class="muted">' + esc(l.attribution) + '</p>' +
          ((l.sources || []).length ? sourceLinks(l.sources) : '<p class="muted">No source yet.</p>') + leadsHtml(l) + '</li>';
      }).join('') + '</ul></section>';
    }).join('');
  }

  var SC_BASIS = { D: ['D · Development anchor', 'demonstrated'], E: ['E · Engineering extrapolation', 'projected'], S: ['S · Speculative', 'speculative'] };
  function scenario(data) {
    var sd = data.scenario_draft;
    if (!sd || !(sd.entries || []).length) return '<p class="empty">No scenario entries recorded yet.</p>';
    var h = '<p class="muted">' + esc(sd.description) + ' ' + esc(sd.recovery_note || '') + '</p><p class="muted">Basis key: ' +
      Object.keys(sd.basis_key || {}).map(function (k) { return '<strong>' + esc(k) + '</strong> ' + esc(sd.basis_key[k]); }).join(' · ') + '.</p>';
    return h + groupBy(sd.entries, function (e) { return 'Decade ' + e.decade.number + ' · ' + e.decade.label + ' · ' + e.decade.theme; }).map(function (g) {
      return '<section class="group"><h4 class="gh">' + esc(g[0]) + ' <span class="count">' + g[1].length + '</span></h4><ul class="items">' + g[1].map(function (e) {
        var b = SC_BASIS[e.basis];
        return '<li class="item" id="' + esc(e.id) + '"><p class="tag"><span class="rid">' + esc(e.id) + '</span> <span>' + esc(e.year) + '</span>' +
          (b ? ' <span class="dev dev-' + b[1] + '">' + esc(b[0]) + '</span>' : ' <span class="dev dev-projected">Text not recovered</span>') + '</p><h4>' + esc(e.title) + '</h4>' +
          (e.milestone ? '<p>' + esc(e.milestone) + '</p>' : '<p class="muted">The surviving draft stops partway through this entry.</p>') +
          (e.basis_note ? '<p class="muted">Author’s anchor: ' + esc(e.basis_note) + '</p>' : '') + docLine(e) +
          ((e.sources || []).length ? sourceLinks(e.sources) : '') + '</li>';
      }).join('') + '</ul></section>';
    }).join('');
  }

  /* ---------- Evidence register ---------- */

  function recordBody(r, idx) {
    var rows = [];
    if (r.record_type === 'attributed_forecast') {
      var w = r.forecast_window || {};
      rows = [
        ['Forecast', esc(r.forecast)],
        ['Forecast window', esc(fmtDate(w.start) + ' to ' + fmtDate(w.end)) + (w.basis ? '. ' + esc(w.basis) : '')],
        ['Geography', esc(r.geography)],
        ['Outcome to check', esc(r.outcome_to_check)],
        ['Threshold', r.threshold ? esc(r.threshold) : null],
        ['Note on threshold', esc(r.threshold_note)],
        ['Advancements', (r.advancement_ids || []).length ? idLinks(r.advancement_ids) : null],
        ['Outcome', (r.outcome_record_ids || []).length ? idLinks(r.outcome_record_ids) : 'Not yet checked'],
        ['Later observations', (r.related_record_ids || []).length ? idLinks(r.related_record_ids) : 'None recorded yet']
      ];
      return '<p class="who">' + esc(r.speaker) + (r.speaker_role ? ', ' + esc(r.speaker_role) : '') + '</p>' +
        '<blockquote>“' + esc(r.quote) + '”</blockquote>' + dl(rows);
    }
    if (r.record_type === 'adoption_observation') {
      rows = [
        ['Advancement', r.advancement_id ? idLinks([r.advancement_id]) + ' ' + esc(advName(r.advancement_id, idx)) : null],
        ['Unit', esc(unitName(r, idx)) + ' (' + esc(scaleOf(r, idx) || 'scale not recorded') + ')'],
        ['Decision', r.decision ? esc(DECISION_LABELS[r.decision] || r.decision) : null],
        ['Shares', r.shares ? esc(Object.keys(r.shares).map(function (k) { return (DECISION_LABELS[k] || k) + ' ' + pct(r.shares[k]); }).join(' · ')) : null],
        ['Access', esc(ACCESS_LABELS[r.access_status] || 'Access unknown')],
        ['Denominator', r.denominator ? esc((r.denominator.value != null ? r.denominator.value + ' · ' : '') + (r.denominator.description || '')) : null],
        ['Coverage', r.coverage ? esc(r.coverage) : null],
        ['Uncertainty', r.uncertainty ? esc(r.uncertainty) : null],
        ['Related forecasts', (r.related_forecast_ids || []).length ? idLinks(r.related_forecast_ids) : null]
      ];
    } else if (r.record_type === 'trust_statement') {
      rows = [['Unit', esc(unitName(r, idx))], ['Stance', esc(STANCE_LABELS[r.stance] || r.stance)], ['Scope', r.scope ? esc(r.scope) : null]];
      if (r.quote) return '<blockquote>“' + esc(r.quote) + '”</blockquote>' + dl(rows);
    } else if (r.record_type === 'deployment_figure') {
      rows = [
        ['Figure', esc(r.value) + ' ' + esc(r.unit_of_count || '')],
        ['Metric', esc(r.metric)], ['Definition', esc(r.definition)], ['Counting method', esc(r.counting_method)],
        ['Geography', esc(r.geography)], ['Period', esc(r.period)], ['Uncertainty', r.uncertainty ? esc(r.uncertainty) : null],
        ['Related forecasts', (r.related_forecast_ids || []).length ? idLinks(r.related_forecast_ids) : null]
      ];
    } else if (r.record_type === 'forecast_outcome') {
      rows = [
        ['Forecast checked', r.forecast_id ? idLinks([r.forecast_id]) : null],
        ['Verdict', esc(String(r.verdict || 'pending').replace(/_/g, ' '))],
        ['Evidence', (r.evidence_record_ids || []).length ? idLinks(r.evidence_record_ids) : null]
      ];
    }
    return (r.summary ? '<p>' + esc(r.summary) + '</p>' : '') + dl(rows);
  }

  function register(data) {
    var idx = index(data);
    var recs = (data.records || []).slice().sort(byDate);
    if (!recs.length) return '<p class="empty">No records yet.</p>';
    var base = (data.study && data.study.baseline_year) || 2026;
    var groups = {};
    recs.forEach(function (r) {
      var y = year(r.date), key = y && y <= base ? 'baseline' : String(y || 'undated');
      (groups[key] = groups[key] || []).push(r);
    });
    var keys = Object.keys(groups).sort(function (a, b) { return a === 'baseline' ? -1 : b === 'baseline' ? 1 : a.localeCompare(b); });
    return keys.map(function (k) {
      var head = k === 'baseline' ? base + ' baseline · before the study window' : k;
      return '<section class="period"><h3>' + esc(head) + '</h3>' + groups[k].map(function (r) {
        return '<article class="rec" id="' + esc(r.id) + '" data-type="' + esc(r.record_type) + '">' +
          '<p class="tag"><span class="type">' + esc(TYPE_LABELS[r.record_type] || r.record_type) + '</span> <span class="rid">' + esc(r.id) + '</span>' +
          (r.status ? ' <span class="status">' + esc(r.status === 'open' ? 'Open: outcome to be checked' : r.status) + '</span>' : '') + '</p>' +
          '<h4><time datetime="' + esc(r.date) + '">' + esc(fmtDate(r.date)) + '</time> · ' + esc(r.title || '') + '</h4>' +
          recordBody(r, idx) + sourceLinks(r.sources) + revisions(r.revisions) + '</article>';
      }).join('') + '</section>';
    }).join('');
  }

  function changelog(data) {
    var c = (data.changelog || []).slice().sort(byDate).reverse();
    if (!c.length) return '';
    return '<ul>' + c.map(function (e) { return '<li><time datetime="' + esc(e.date) + '">' + esc(fmtDate(e.date)) + '</time>: ' + esc(e.change) + '</li>'; }).join('') + '</ul>';
  }

  function summary(data) {
    var recs = data.records || [], n = function (t) { return recs.filter(function (r) { return r.record_type === t; }).length; };
    return 'Schema ' + esc(data.schema_version) + ' · updated ' + esc(fmtDate(data.study && data.study.last_updated)) + ' · ' +
      n('attributed_forecast') + ' forecasts · ' + n('adoption_observation') + ' adoption observations · ' + n('trust_statement') + ' trust statements · ' +
      n('deployment_figure') + ' figures · ' + n('forecast_outcome') + ' outcomes · ' + (data.advancements || []).length + ' advancements · ' + (data.social_movements || []).length + ' social movements · ' + (data.legal_milestones || []).length + ' legal milestones · ' + ((data.scenario_draft || {}).entries || []).length + ' scenario entries';
  }

  var api = {
    boxes: boxes, hypotheses: hypotheses, advancements: advancements, movements: movements, legal: legal, scenario: scenario, register: register, changelog: changelog, summary: summary,
    sections: function (data) {
      return { boxes: boxes(data), hypotheses: hypotheses(data), advancements: advancements(data), movements: movements(data), legal: legal(data), scenario: scenario(data), register: register(data), changelog: changelog(data), summary: summary(data) };
    },
    labels: { types: TYPE_LABELS, decisions: DECISION_LABELS, access: ACCESS_LABELS, stances: STANCE_LABELS }
  };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.SpeciesSplit = api;
})(typeof window !== 'undefined' ? window : this);
