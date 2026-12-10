#!/usr/bin/env node
/* Builds theory/species-split-2127/book/index.html from book/book.json.
   The book is a speculative scenario, not evidence: it is kept apart from evidence.json.

   Usage:  node tools/species-split-2127/build-book.js           validate and rewrite book/index.html
           node tools/species-split-2127/build-book.js --check   validate only; exit 1 if index.html is stale */
'use strict';
var fs = require('fs'), path = require('path');
var dir = path.join(__dirname, '..', '..', 'theory', 'species-split-2127', 'book');
var jsonPath = path.join(dir, 'book.json'), htmlPath = path.join(dir, 'index.html');
var b = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));

// ---- validation: one entry per year, 2027–2127, in order ----
var errors = [], years = [];
b.parts.forEach(function (p) {
  p.years_list.forEach(function (r) {
    if (r.length !== 4) errors.push(p.id + ' ' + r[0] + ': each year needs [year, adopters, non-adopters, gap]');
    years.push(r[0]);
  });
});
for (var y = 2027; y <= 2127; y++) if (years[y - 2027] !== y) { errors.push('years must run 2027–2127 with one entry each; problem near ' + y); break; }
if (years.length !== 101) errors.push('expected 101 years, found ' + years.length);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }

function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
// Link hypothesis mentions (H-1 … H-4) to the study page.
function hyp(s) { return esc(s).replace(/\bH-([1-4])\b/g, '<a class="h" href="../#H-$1">H-$1</a>'); }
var monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function longDate(d) { var p = d.split('-'); return monthNames[+p[1] - 1] + ' ' + (+p[2]) + ', ' + p[0]; }

// ---- chart: life expectancy, drawn at build time ----
function chart(le) {
  var W = 760, H = 380, L = 56, R = 560, T = 40, B = 320, lo = 70, hi = 110, x0 = 2026, x1 = 2127;
  var x = function (v) { return (L + (v - x0) / (x1 - x0) * (R - L)).toFixed(1); };
  var yy = function (v) { return (B - (v - lo) / (hi - lo) * (B - T)).toFixed(1); };
  var pts = le.points;
  var peak = pts.reduce(function (m, p) { return p[1] - p[2] > m[1] - m[2] ? p : m; }, pts[0]);
  var last = pts[pts.length - 1];
  var line = function (i) { return pts.map(function (p, k) { return (k ? 'L' : 'M') + x(p[0]) + ' ' + yy(p[i]); }).join(' '); };
  var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-labelledby="le-title le-desc">';
  s += '<title id="le-title">Scenario: the life-expectancy gap peaked at ' + (peak[1] - peak[2]) + ' years in ' + peak[0] + ', then closed to ' + (last[1] - last[2]) + ' by ' + last[0] + '</title>';
  s += '<desc id="le-desc">' + esc(pts.map(function (p) { return p[0] + ': adopters ' + p[1] + ', non-adopters ' + p[2]; }).join('; ')) + '</desc>';
  [70, 80, 90, 100, 110].forEach(function (t) {
    s += '<line x1="' + L + '" x2="' + R + '" y1="' + yy(t) + '" y2="' + yy(t) + '" class="grid"/><text x="' + (L - 8) + '" y="' + (+yy(t) + 4) + '" text-anchor="end" class="ax">' + t + '</text>';
  });
  [2026, 2050, 2075, 2100, 2127].forEach(function (t) { s += '<text x="' + x(t) + '" y="' + (B + 22) + '" text-anchor="middle" class="ax">' + t + '</text>'; });
  s += '<line x1="' + x(peak[0]) + '" x2="' + x(peak[0]) + '" y1="' + yy(peak[1]) + '" y2="' + yy(peak[2]) + '" class="ref"/>';
  s += '<text x="' + (+x(peak[0]) - 10) + '" y="' + (+yy(peak[1]) - 10) + '" text-anchor="end" class="ax">' + (peak[1] - peak[2]) + '-year gap, ' + peak[0] + '</text>';
  [[2, 'non', 'Non-adopters (holds)'], [1, 'ad', 'Adopters']].forEach(function (c) {
    s += '<path d="' + line(c[0]) + '" class="ln ' + c[1] + '"/>';
    pts.forEach(function (p) { s += '<circle cx="' + x(p[0]) + '" cy="' + yy(p[c[0]]) + '" r="3.5" class="dot ' + c[1] + '"><title>' + c[2] + ', ' + p[0] + ': ' + p[c[0]] + ' years</title></circle>'; });
    s += '<text x="' + (+x(last[0]) + 10) + '" y="' + (+yy(last[c[0]]) + (c[1] === 'ad' ? -4 : 14)) + '" class="lbl ' + c[1] + '">' + c[2] + ': ' + last[c[0]] + '</text>';
  });
  return s + '</svg>';
}

// ---- page ----
var contents = [['preface', 'Preface', 'Written January 31, 2127'], ['baseline', 'Baseline', '2026']]
  .concat(b.parts.map(function (p) { return [p.id, 'Part ' + p.number + ': ' + p.title, p.years]; }))
  .concat([['findings', 'Findings', 'H-1 to H-4'], ['appendix', 'Appendix', 'Life-expectancy gap']]);

var h = [];
h.push('<!doctype html>\n<html lang="en"><head><meta charset="utf-8">');
h.push('<meta name="viewport" content="width=device-width,initial-scale=1">');
h.push('<title>' + esc(b.title) + ' · The AI Divide</title>');
h.push('<meta name="description" content="A speculative scenario for Doug Garceau’s AI Divide study: AI adopters and non-adopters compared every January 31 from a 2026 baseline to 2127. Fiction, not evidence.">');
h.push('<link rel="canonical" href="https://douggarceau.com/theory/species-split-2127/book/">');
h.push('<meta property="og:type" content="book"><meta property="og:site_name" content="Doug Garceau AI Labs">');
h.push('<meta property="og:title" content="' + esc(b.title) + '">');
h.push('<meta property="og:description" content="AI adopters and non-adopters compared every January 31 for a century. A speculative scenario, not evidence.">');
h.push('<meta property="og:url" content="https://douggarceau.com/theory/species-split-2127/book/">');
h.push('<link rel="alternate" type="application/json" href="book.json" title="Book data (JSON)">');
h.push('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>');
h.push('<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&family=PT+Serif:ital,wght@0,400;0,700;1,400&family=Libre+Franklin:wght@600;800&display=swap" rel="stylesheet">');
h.push('<script src="/nav.js" defer></script>');
h.push('<style>\n' + fs.readFileSync(path.join(__dirname, 'book.css'), 'utf8').trim() + '\n</style></head>');
h.push('<body>\n<main class="wrap">');
h.push('<p class="kick"><a href="../">The AI Divide</a> · The book · Scenario</p>');
h.push('<h1>A Century of January 31sts</h1>');
h.push('<p class="sub">' + esc(b.subtitle) + '</p>');
h.push('<p class="byline">By ' + esc(b.author) + ' · Draft of <time datetime="' + b.drafted + '">' + longDate(b.drafted) + '</time></p>');
h.push('<aside class="fiction" aria-labelledby="fiction-h"><h2 id="fiction-h">Fiction, not evidence</h2>' + b.notice.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '<p><a href="../#h-reg">See the real evidence register →</a></p></aside>');

h.push('<nav class="paths" aria-label="The AI Divide"><a href="../"><strong>Study</strong><span>Hypotheses, method and sourced evidence</span></a><a href="../timeline/"><strong>Century Timeline</strong><span>Inventions and forecasts by year</span></a><a href="./" aria-current="page"><strong>The book</strong><span>A speculative century, year by year</span></a></nav>');

h.push('<section class="toc-box" aria-labelledby="contents-h"><h2 id="contents-h">Contents</h2><ol class="contents">' +
  contents.map(function (c) { return '<li><a href="#' + c[0] + '"><span class="ct">' + esc(c[1]) + '</span><span class="cy">' + esc(c[2]) + '</span></a></li>'; }).join('') + '</ol>');
h.push('<form class="finder" id="finder" action="#" onsubmit="return false"><label for="yr">Go to a January 31</label><select id="yr"><option value="">Choose a year…</option><option value="baseline">2026 (baseline)</option>' +
  years.map(function (y) { return '<option value="y' + y + '">' + y + '</option>'; }).join('') + '</select></form>');
h.push('<p class="decades" aria-label="Jump to a decade">' + [2027, 2030, 2040, 2050, 2060, 2070, 2080, 2090, 2100, 2110, 2120].map(function (y) { return '<a href="#y' + y + '">' + (y === 2027 ? '2027' : y + 's') + '</a>'; }).join('') + '</p></section>');

// Preface
h.push('<section class="ch" id="preface" aria-labelledby="preface-h"><h2 id="preface-h">' + esc(b.preface.heading) + '</h2>' +
  b.preface.paragraphs.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') +
  '<dl class="terms">' + b.preface.terms.map(function (t) { return '<dt>' + esc(t[0]) + '</dt><dd>' + hyp(t[1]) + '</dd>'; }).join('') + '</dl></section>');

// Baseline
var bl = b.baseline;
h.push('<section class="ch" id="baseline" aria-labelledby="baseline-h"><p class="eyebrow">Before the study window</p><h2 id="baseline-h">' + esc(bl.heading) + '</h2><p class="lead">' + esc(bl.lead) + '</p>' +
  '<table class="yt base"><thead><tr><th scope="col">Measure</th><th scope="col" class="ad">Adopters</th><th scope="col" class="non">Non-adopters</th></tr></thead><tbody>' +
  bl.rows.map(function (r) { return '<tr><th scope="row">' + esc(r[0]) + '</th><td class="ad" data-label="Adopters">' + esc(r[1]) + '</td><td class="non" data-label="Non-adopters">' + esc(r[2]) + '</td></tr>'; }).join('') +
  '</tbody></table><p>' + esc(bl.close) + '</p></section>');

// Parts
b.parts.forEach(function (p, i) {
  var prev = i ? b.parts[i - 1] : null, next = b.parts[i + 1];
  h.push('<section class="ch" id="' + p.id + '" aria-labelledby="' + p.id + '-h"><p class="eyebrow">Part ' + p.number + ' · ' + esc(p.years) + '</p><h2 id="' + p.id + '-h">' + esc(p.title) + '</h2><p class="lead">' + hyp(p.lead) + '</p>');
  h.push('<table class="yt"><caption class="vh">Part ' + p.number + ', January 31 of each year, ' + esc(p.years) + '</caption><colgroup><col class="c-yr"><col class="c-ad"><col class="c-non"><col></colgroup><thead><tr><th scope="col">Jan 31</th><th scope="col" class="ad">Adopters</th><th scope="col" class="non">Non-adopters</th><th scope="col">The gap</th></tr></thead><tbody>' +
    p.years_list.map(function (r) {
      return '<tr id="y' + r[0] + '"><th scope="row"><a href="#y' + r[0] + '">' + r[0] + '</a></th><td class="ad" data-label="Adopters">' + hyp(r[1]) + '</td><td class="non" data-label="Non-adopters">' + hyp(r[2]) + '</td><td class="gap" data-label="The gap">' + hyp(r[3]) + '</td></tr>';
    }).join('') + '</tbody></table>');
  h.push('<p class="close">' + hyp(p.close) + '</p>');
  h.push('<p class="pn">' + (prev ? '<a href="#' + prev.id + '">← Part ' + prev.number + '</a>' : '<a href="#baseline">← Baseline</a>') + '<a href="#contents-h">Contents</a>' + (next ? '<a href="#' + next.id + '">Part ' + next.number + ' →</a>' : '<a href="#findings">Findings →</a>') + '</p></section>');
});

// Findings
var f = b.findings;
h.push('<section class="ch" id="findings" aria-labelledby="findings-h"><p class="eyebrow">Scenario outcome</p><h2 id="findings-h">' + esc(f.heading) + '</h2><p class="lead">' + esc(f.lead) + '</p>' +
  '<div class="fgrid">' + f.rows.map(function (r) {
    return '<article class="fcard"><p class="fid"><a href="../#' + r[0] + '">' + r[0] + '</a> · ' + esc(r[1]) + '</p><h3>' + esc(r[2]) + '</h3><dl><dt>When</dt><dd>' + esc(r[3]) + '</dd><dt>Deciding evidence</dt><dd>' + esc(r[4]) + '</dd></dl></article>';
  }).join('') + '</div>' + f.paragraphs.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') +
  '<h3>' + esc(f.lessons_heading) + '</h3><ol class="lessons">' + f.lessons.map(function (l) { return '<li><strong>' + esc(l[0]) + '</strong> ' + esc(l[1]) + '</li>'; }).join('') + '</ol></section>');

// Appendix
var le = b.life_expectancy;
h.push('<section class="ch" id="appendix" aria-labelledby="appendix-h"><h2 id="appendix-h">' + esc(le.heading) + '</h2><p class="lead">' + esc(le.lead) + '</p><figure class="chart">' + chart(le) + '<figcaption>' + esc(le.note) + '</figcaption></figure><p>' + esc(le.close) + '</p></section>');

h.push('<footer class="foot"><p><a href="../">← Back to the study</a> · <a href="../timeline/">Century Timeline</a> · <a href="../evidence.json">Evidence database (JSON)</a> · <a href="book.json">Book data (JSON)</a></p><p class="muted">This book is a scenario draft. It is stored apart from the evidence database and is never counted as evidence for any hypothesis.</p></footer>');
h.push('</main>');
h.push('<script>(function(){var s=document.getElementById("yr");if(!s)return;s.addEventListener("change",function(){if(!s.value)return;var t=document.getElementById(s.value);if(t){location.hash=s.value;t.scrollIntoView({block:"start"});}});})();</script>');
h.push('</body></html>\n');

var out = h.join('\n');
if (process.argv.indexOf('--check') >= 0) {
  var cur = fs.existsSync(htmlPath) ? fs.readFileSync(htmlPath, 'utf8') : '';
  if (cur !== out) { console.error('book/index.html is stale: run node tools/species-split-2127/build-book.js'); process.exit(1); }
  console.log('book OK: 101 years, index.html current');
} else {
  fs.writeFileSync(htmlPath, out);
  console.log('wrote ' + path.relative(process.cwd(), htmlPath) + ' (101 years)');
}
