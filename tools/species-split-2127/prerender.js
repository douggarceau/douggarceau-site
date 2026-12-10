#!/usr/bin/env node
/* Validates theory/species-split-2127/evidence.json and bakes a static copy of the rendered
   sections into index.html (between <!--gen:NAME--> markers), so the evidence and its links
   stay readable if JavaScript or the JSON request fails.

   Usage:  node tools/species-split-2127/prerender.js           validate and rewrite index.html
           node tools/species-split-2127/prerender.js --check   validate only; exit 1 if index.html is stale */
'use strict';
var fs = require('fs'), path = require('path');
var dir = path.join(__dirname, '..', '..', 'theory', 'species-split-2127');
var jsonPath = path.join(dir, 'evidence.json'), htmlPath = path.join(dir, 'index.html');
var render = require(path.join(dir, 'render.js'));

var data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
var errors = [];
function err(m) { errors.push(m); }

var DATE = /^\d{4}(-\d{2}(-\d{2})?)?$/;
var V = data.schema && data.schema.vocabularies || {};
var decisions = Object.keys(V.decision || {}), access = Object.keys(V.access_status || {}), stances = Object.keys(V.stance || {}), verdicts = V.verdict || [];
var PREFIX = { attributed_forecast: 'F', adoption_observation: 'O', trust_statement: 'T', deployment_figure: 'D', forecast_outcome: 'R' };

var ids = {};
function reg(id, kind) { if (!id) return err(kind + ' without id'); if (ids[id]) err('duplicate id ' + id); ids[id] = kind; }
(data.hypotheses || []).forEach(function (h) { reg(h.id, 'hypothesis'); if (!/^H-\d+$/.test(h.id)) err('bad hypothesis id ' + h.id); });
(data.advancements || []).forEach(function (a) {
  reg(a.id, 'advancement');
  if (!/^ADV-\d{4}$/.test(a.id)) err('bad advancement id ' + a.id);
  ['name', 'category', 'what_it_does'].forEach(function (f) { if (!a[f]) err(a.id + ' missing ' + f); });
  var lvl = a.ai_design_role && a.ai_design_role.level;
  if (['unknown', 'none', 'assisted', 'primary'].indexOf(lvl) < 0) err(a.id + ' ai_design_role.level must be unknown|none|assisted|primary');
  (a.availability || []).forEach(function (v) { if (!DATE.test(v.date || '')) err(a.id + ' availability date ' + v.date); });
  if (a.development_status && !(V.development_status || {})[a.development_status]) err(a.id + ' bad development_status ' + a.development_status);
  (a.sources || []).forEach(function (s) { if (!/^https?:\/\//.test(s.url || '')) err(a.id + ' source url ' + s.url); });
});
(data.social_movements || []).forEach(function (m) {
  reg(m.id, 'movement');
  if (!/^SM-\d{4}$/.test(m.id)) err('bad movement id ' + m.id);
  if (!m.movement) err(m.id + ' missing movement');
  if (['projected', 'emerging', 'documented'].indexOf(m.status) < 0) err(m.id + ' bad status ' + m.status);
  (m.sources || []).forEach(function (s) { if (!/^https?:\/\//.test(s.url || '')) err(m.id + ' source url ' + s.url); });
});
(data.subjects || []).forEach(function (s) {
  reg(s.id, 'subject');
  if (['individual', 'group', 'planetary'].indexOf(s.scale) < 0) err(s.id + ' bad scale');
  if (s.scale === 'individual' && ['public', 'consented', 'anonymized'].indexOf(s.consent_basis) < 0) err(s.id + ' individual needs consent_basis public|consented|anonymized');
});
var pnums = {};
(data.advancements || []).forEach(function (a) {
  if (a.product_number == null) return;
  if (pnums[a.product_number]) err('duplicate product number ' + a.product_number + ' (' + a.id + ', ' + pnums[a.product_number] + ')');
  pnums[a.product_number] = a.id;
});
((data.scenario_draft || {}).entries || []).forEach(function (e, i, all) {
  reg(e.id, 'scenario');
  if (!/^PS-\d{4}$/.test(e.id)) err('bad scenario id ' + e.id);
  if (!(e.year >= 2027 && e.year <= 2127)) err(e.id + ' year out of range');
  if (i && all[i - 1].year >= e.year) err(e.id + ' years must rise');
  if (['D', 'E', 'S'].indexOf(e.basis) < 0 && !e.truncated) err(e.id + ' basis must be D, E or S');
  (e.sources || []).forEach(function (s) { if (!/^https?:\/\//.test(s.url || '')) err(e.id + ' source url ' + s.url); });
});
(data.legal_milestones || []).forEach(function (l) {
  reg(l.id, 'legal');
  if (!/^LM-\d{4}$/.test(l.id)) err('bad legal id ' + l.id);
  if (['documented', 'projected'].indexOf(l.status) < 0) err(l.id + ' bad status');
  if (l.status === 'documented' && !DATE.test(l.date || '')) err(l.id + ' documented event needs a date');
  (l.sources || []).forEach(function (s) { if (!/^https?:\/\//.test(s.url || '')) err(l.id + ' source url ' + s.url); });
});
(data.records || []).forEach(function (r) {
  reg(r.id, 'record');
  var p = PREFIX[r.record_type];
  if (!p) return err(r.id + ' unknown record_type ' + r.record_type);
  if (!DATE.test(r.date || '')) err(r.id + ' bad date ' + r.date);
  if (!new RegExp('^' + p + '-' + String(r.date).slice(0, 4) + '-\\d{3}$').test(r.id)) err(r.id + ' id should be ' + p + '-<year>-<nnn>');
  if (!(r.sources || []).length) err(r.id + ' has no source');
  (r.sources || []).forEach(function (s) { if (!/^https?:\/\//.test(s.url || '')) err(r.id + ' source url ' + s.url); });
  if (r.record_type === 'attributed_forecast') ['speaker', 'quote', 'forecast_window', 'outcome_to_check'].forEach(function (f) { if (!r[f]) err(r.id + ' missing ' + f); });
  if (r.record_type === 'adoption_observation') {
    if (!r.advancement_id) err(r.id + ' missing advancement_id');
    if (!r.decision && !r.shares) err(r.id + ' needs decision or shares');
    if (r.decision && decisions.indexOf(r.decision) < 0) err(r.id + ' bad decision ' + r.decision);
    if (r.shares) Object.keys(r.shares).forEach(function (k) {
      var x = r.shares[k];
      if (decisions.indexOf(k) < 0) err(r.id + ' bad shares key ' + k);
      if (x != null && !(x >= 0 && x <= 1)) err(r.id + ' share ' + k + ' out of range');
    });
    if (access.indexOf(r.access_status) < 0) err(r.id + ' bad access_status ' + r.access_status);
    var scale = (r.unit && r.unit.scale) || (data.subjects || []).filter(function (s) { return s.id === r.subject_id; }).map(function (s) { return s.scale; })[0];
    if (!scale) err(r.id + ' needs unit.scale or subject_id');
    if (scale === 'individual' && !r.subject_id) err(r.id + ' individual observation needs subject_id (with consent_basis)');
    if (scale !== 'individual' && r.shares && !r.denominator) err(r.id + ' shares need a denominator');
  }
  if (r.record_type === 'trust_statement' && stances.indexOf(r.stance) < 0) err(r.id + ' bad stance ' + r.stance);
  if (r.record_type === 'forecast_outcome' && verdicts.indexOf(r.verdict) < 0) err(r.id + ' bad verdict ' + r.verdict);
});
// References must resolve.
function ref(from, id, kind) { if (id && ids[id] !== kind) err(from + ' refers to missing ' + kind + ' ' + id); }
(data.records || []).forEach(function (r) {
  (r.advancement_ids || []).forEach(function (i) { ref(r.id, i, 'advancement'); });
  ref(r.id, r.advancement_id, 'advancement');
  ref(r.id, r.subject_id, 'subject');
  ref(r.id, r.forecast_id, 'record');
  ['outcome_record_ids', 'related_record_ids', 'related_forecast_ids', 'evidence_record_ids'].forEach(function (f) { (r[f] || []).forEach(function (i) { ref(r.id, i, 'record'); }); });
});
(data.social_movements || []).forEach(function (m) { (m.observed || []).forEach(function (i) { ref(m.id, i, 'record'); }); });
// The two founding records must stay, with their quotes unchanged.
var founding = {
  'F-2026-001': ['2026-12-03', 'a very useful robot, and one that is made at scale, in roughly Q4 of next year', 'https://stockanalysis.com/stocks/tsla/transcripts/775937-agm-2026/'],
  'F-2026-002': ['2026-12-06', 'there will be most likely billions of robots', 'https://elonmuskarchive.org/video/tim-pool-2026-12']
};
Object.keys(founding).forEach(function (id) {
  var r = (data.records || []).filter(function (x) { return x.id === id; })[0], f = founding[id];
  if (!r) return err('founding record ' + id + ' is missing');
  if (r.date !== f[0]) err(id + ' date changed');
  if (r.quote !== f[1]) err(id + ' quote changed');
  if (!(r.sources || []).some(function (s) { return s.url === f[2]; })) err(id + ' original source link missing');
});

if (errors.length) { console.error('evidence.json failed validation:\n  ' + errors.join('\n  ')); process.exit(1); }

var html = fs.readFileSync(htmlPath, 'utf8'), out = html, sections = render.sections(data);
Object.keys(sections).forEach(function (k) {
  var re = new RegExp('(<!--gen:' + k + '-->)[\\s\\S]*?(<!--/gen:' + k + '-->)');
  if (!re.test(out)) { console.error('index.html is missing the <!--gen:' + k + '--> markers'); process.exit(1); }
  out = out.replace(re, function (m, a, b) { return a + sections[k] + b; });
});
var n = (data.records || []).length;
if (process.argv.indexOf('--check') > -1) {
  if (out !== html) { console.error('index.html is out of date with evidence.json. Run: node tools/species-split-2127/prerender.js'); process.exit(1); }
  console.log('OK: evidence.json valid (' + n + ' records); index.html is current.');
} else {
  fs.writeFileSync(htmlPath, out);
  console.log('OK: evidence.json valid (' + n + ' records); index.html ' + (out === html ? 'already current.' : 'updated.'));
}
