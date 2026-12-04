/* Doug Garceau's Ghost Wealth — Phase One visual prototype.
   Everything here runs on SAMPLE data in this browser only. Money is kept in
   whole cents (integers) so sums never drift; crypto amounts are kept in
   millionths of a coin. Nothing is sent anywhere and nothing is saved except
   the reader's edition and motion choice. */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var EDITIONS = window.GW_EDITIONS || [];
  var START = 10000000; // $100,000.00 in cents

  /* ---------- money formatting ---------- */
  function money(c, signed) {
    var neg = c < 0, a = Math.abs(Math.round(c));
    var d = Math.floor(a / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    var s = '$' + d + '.' + String(a % 100).padStart(2, '0');
    if (neg) return '-' + s;
    return signed && c > 0 ? '+' + s : s;
  }
  function pct(num, den, signed) {
    if (!den) return '0.00%';
    var v = Math.round((num / den) * 10000) / 100;
    var s = Math.abs(v).toFixed(2) + '%';
    if (v < 0) return '-' + s;
    return signed && v > 0 ? '+' + s : s;
  }
  function amt(units, scale) {
    if (scale === 1) return units.toLocaleString('en-US');
    var v = units / scale;
    return v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 6 });
  }
  function signClass(c) { return c > 0 ? 'up' : c < 0 ? 'down' : 'flat'; }
  function arrow(c) { return c > 0 ? '▲ ' : c < 0 ? '▼ ' : ''; }

  /* ---------- sample games ---------- */
  function stockSample() {
    var pos = [
      { name: 'Harbor Light Therapeutics', ticker: 'HLTX.SMP', qty: 400, cost: 496000, price: 1485, prev: 1423, date: '2026-11-18' },
      { name: 'Castle Hill Robotics', ticker: 'CHRB.SMP', qty: 150, cost: 721500, price: 4530, prev: 4615, date: '2026-11-05' },
      { name: 'Beavertail Quantum Systems', ticker: 'BVQS.SMP', qty: 600, cost: 477000, price: 912, prev: 894, date: '2026-10-27' },
      { name: 'Fort Wetherill Defense Electronics', ticker: 'FWDE.SMP', qty: 90, cost: 910800, price: 10475, prev: 10585, date: '2026-11-24' }
    ];
    var realized = 41250 - 600; // one earlier winning sale, less six $1.00 trade fees
    return game('stocks', 1, pos, realized, [
      { id: 'ord-1', side: 'buy', ticker: 'BVQS.SMP', qty: 100, est: 920, fee: 100, note: 'Queued before the opening bell. Fills at the first eligible opening quote; if the price gaps above the cash set aside, it is cancelled under the posted rules.' }
    ]);
  }
  function cryptoSample() {
    var M = 1000000;
    var pos = [
      { name: 'Lighthouse Coin', ticker: 'LHC.SMP', id: 'sample-lighthouse-coin', qty: 0.42 * M, cost: 2604000, price: 6410000, prev: 6325000, date: '2026-11-02' },
      { name: 'Mariner Network', ticker: 'MRN.SMP', id: 'sample-mariner-network', qty: 300 * M, cost: 927000, price: 2988, prev: 3077, date: '2026-11-12' },
      { name: 'Ferry Ledger', ticker: 'FRY.SMP', id: 'sample-ferry-ledger', qty: 1250 * M, cost: 225000, price: 196, prev: 188, date: '2026-11-21' }
    ];
    return game('crypto', M, pos, 18800 - 450, []);
  }
  function game(kind, scale, positions, realized, pending) {
    var cost = positions.reduce(function (s, p) { return s + p.cost; }, 0);
    return { kind: kind, scale: scale, start: START, cash: START - cost + realized, realized: realized, positions: positions, pending: pending, passed: [] };
  }
  function freshGame(kind) { return { kind: kind, scale: kind === 'crypto' ? 1000000 : 1, start: START, cash: START, realized: 0, positions: [], pending: [], passed: [] }; }

  var games = { stocks: stockSample(), crypto: cryptoSample() };

  function valueOf(g, p) { return Math.round(p.qty * p.price / g.scale); }
  function dayOf(g, p) { return Math.round(p.qty * (p.price - p.prev) / g.scale); }
  function reservedOf(g) { return g.pending.reduce(function (s, o) { return s + (o.side === 'buy' ? o.qty * o.est + o.fee : 0); }, 0); }
  function totals(g) {
    var t = { cost: 0, value: 0, day: 0 };
    g.positions.forEach(function (p) { t.cost += p.cost; t.value += valueOf(g, p); t.day += dayOf(g, p); });
    t.reserved = reservedOf(g);
    t.available = g.cash - t.reserved;
    t.fortune = g.cash + t.value; // reserved cash is part of cash, never counted twice
    t.unrealized = t.value - t.cost;
    t.realized = g.realized;
    t.ret = t.fortune - g.start;
    return t;
  }

  /* ---------- split-flap scoreboards ---------- */
  var WIDTH = 13;
  var motionOn = !document.documentElement.classList.contains('no-motion') &&
    !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function boardRows(kind, t) {
    var hold = kind === 'crypto' ? 'Crypto holdings' : 'Stock holdings';
    return [
      { label: 'Available cash', v: money(t.available) },
      { label: 'Reserved for orders', v: money(t.reserved) },
      { label: 'Invested capital', v: money(t.cost) },
      { label: hold, v: money(t.value) },
      { label: 'Total fortune', v: money(t.fortune), big: true },
      { label: "Today's change", v: money(t.day, true), sign: t.day },
      { label: 'Realized gain/loss', v: money(t.realized, true), sign: t.realized },
      { label: 'Unrealized gain/loss', v: money(t.unrealized, true), sign: t.unrealized },
      { label: 'Total return', v: pct(t.ret, START, true), sign: t.ret }
    ];
  }

  function makeCell() {
    var c = document.createElement('span');
    c.className = 'flap';
    c.innerHTML = '<span class="f-top"><i></i></span><span class="f-bot"><i></i></span>' +
      '<span class="f-leaf f-leaf-top"><i></i></span><span class="f-leaf f-leaf-bot"><i></i></span>';
    c.dataset.ch = ' ';
    return c;
  }
  function setCell(cell, ch, delay) {
    var old = cell.dataset.ch;
    if (old === ch) return;
    cell.dataset.ch = ch;
    var q = function (s) { return cell.querySelector(s + ' i'); };
    if (!motionOn) {
      q('.f-top').textContent = ch; q('.f-bot').textContent = ch;
      cell.classList.remove('flipping');
      return;
    }
    setTimeout(function () {
      q('.f-leaf-top').textContent = old;
      q('.f-leaf-bot').textContent = ch;
      q('.f-top').textContent = ch;
      q('.f-bot').textContent = old;
      cell.classList.remove('flipping'); void cell.offsetWidth; cell.classList.add('flipping');
      setTimeout(function () { if (cell.dataset.ch === ch) { q('.f-bot').textContent = ch; cell.classList.remove('flipping'); } }, 420);
    }, delay);
  }
  function renderBoard(kind) {
    var board = $('[data-board="' + kind + '"] [data-rows]');
    if (!board) return;
    var rows = boardRows(kind, totals(games[kind]));
    if (!board.children.length) {
      rows.forEach(function (r, i) {
        var row = document.createElement('div');
        row.className = 'sb-row' + (r.big ? ' sb-big' : '');
        row.innerHTML = '<span class="sb-label" id="sb-' + kind + '-' + i + '">' + r.label + '</span>' +
          '<span class="sb-tiles" aria-hidden="true"></span><span class="sb-sign" aria-hidden="true"></span>' +
          '<span class="sr-only" data-sr></span>';
        var tiles = row.querySelector('.sb-tiles');
        for (var k = 0; k < WIDTH; k++) tiles.appendChild(makeCell());
        board.appendChild(row);
      });
    }
    rows.forEach(function (r, i) {
      var row = board.children[i];
      var text = r.v.padStart(WIDTH, ' ').slice(-WIDTH);
      $$('.flap', row).forEach(function (cell, k) { setCell(cell, text[k], k * 35 + i * 25); });
      $('[data-sr]', row).textContent = r.label + ': ' + r.v;
      var sg = $('.sb-sign', row);
      sg.className = 'sb-sign ' + (r.sign === undefined ? 'none' : signClass(r.sign));
      sg.textContent = r.sign === undefined ? '' : r.sign > 0 ? '▲' : r.sign < 0 ? '▼' : '■';
    });
  }

  /* ---------- holdings quotation boards ---------- */
  var sortBy = { stocks: 'company', crypto: 'company' };
  function sorted(g) {
    var key = sortBy[g.kind], list = g.positions.slice();
    var f = {
      company: function (a, b) { return a.name.localeCompare(b.name); },
      ticker: function (a, b) { return a.ticker.localeCompare(b.ticker); },
      value: function (a, b) { return valueOf(g, b) - valueOf(g, a); },
      day: function (a, b) { return dayOf(g, b) - dayOf(g, a); },
      gain: function (a, b) { return (valueOf(g, b) - b.cost) - (valueOf(g, a) - a.cost); },
      loss: function (a, b) { return (valueOf(g, a) - a.cost) - (valueOf(g, b) - b.cost); },
      date: function (a, b) { return b.date.localeCompare(a.date); }
    }[key];
    return list.sort(f);
  }
  function fmtDate(iso) {
    var d = new Date(iso + 'T12:00:00');
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
  function renderHoldings(kind) {
    var g = games[kind], body = $('[data-holdings="' + kind + '"] tbody');
    if (!body) return;
    if (!g.positions.length) {
      body.innerHTML = '<tr><td colspan="12" class="empty">No holdings yet. All $100,000.00 is cash, ready for your first idea.</td></tr>';
    } else {
      body.innerHTML = sorted(g).map(function (p) {
        var v = valueOf(g, p), d = dayOf(g, p), gl = v - p.cost;
        var avg = Math.round(p.cost * g.scale / p.qty);
        var dayPct = pct(p.price - p.prev, p.prev, true);
        return '<tr>' +
          '<th scope="row">' + p.name + (p.id ? '<small>ID: ' + p.id + '</small>' : '') + '</th>' +
          '<td class="tick">' + p.ticker + '</td>' +
          '<td class="num">' + amt(p.qty, g.scale) + '</td>' +
          '<td class="num">' + money(avg) + '</td>' +
          '<td class="num">' + money(p.price) + '</td>' +
          '<td class="num">' + money(p.cost) + '</td>' +
          '<td class="num">' + money(v) + '</td>' +
          '<td class="num ' + signClass(d) + '">' + arrow(d) + money(d, true) + '<small>' + dayPct + '</small></td>' +
          '<td class="num ' + signClass(gl) + '">' + arrow(gl) + money(gl, true) + '</td>' +
          '<td class="num ' + signClass(gl) + '">' + pct(gl, p.cost, true) + '</td>' +
          '<td>' + fmtDate(p.date) + '</td>' +
          '<td class="acts"><button type="button" class="btn btn-buy btn-small" data-trade="buy" data-ticker="' + p.ticker + '">Buy</button>' +
          '<button type="button" class="btn btn-sell btn-small" data-trade="sell" data-ticker="' + p.ticker + '">Sell</button>' +
          '<button type="button" class="btn btn-plain btn-small" data-research="' + p.ticker + '">Research</button></td>' +
          '</tr>';
      }).join('');
    }
    var pend = $('#' + kind + ' [data-pending]');
    if (pend) {
      pend.innerHTML = g.pending.length ? '<h4>Open orders</h4><ul>' + g.pending.map(function (o) {
        return '<li><span><strong>Buy ' + o.qty + ' ' + o.ticker + '</strong> at the opening session, estimated ' + money(o.est) +
          ' a share. Cash set aside: ' + money(o.qty * o.est + o.fee) + '.</span><small>' + o.note + '</small>' +
          '<button type="button" class="btn btn-plain btn-small" data-cancel="' + o.id + '" data-kind="' + kind + '">Cancel order</button></li>';
      }).join('') + '</ul>' : '';
    }
    var passed = $('#' + kind + ' [data-passed]');
    if (passed) {
      passed.hidden = !g.passed.length;
      passed.innerHTML = g.passed.length ? '<h4>Ideas you passed on</h4><ul>' + g.passed.map(function (x) {
        return '<li>' + x.ticker + ' at ' + money(x.price) + ' (sample). The live game shows how each skipped idea turned out.</li>';
      }).join('') + '</ul>' : '';
    }
  }

  function renderAll(kind) { renderBoard(kind); renderHoldings(kind); if (kind === 'stocks') { renderTradeCard(); if (destinyReady) updateDestiny(); } }
  var destinyReady = false;

  /* ---------- the trade card on the dossier ---------- */
  var tcQty = $('[data-tc-qty]');
  function findPos(g, ticker) { return g.positions.filter(function (p) { return p.ticker === ticker; })[0]; }
  function renderTradeCard() {
    var g = games.stocks, t = totals(g), p = findPos(g, 'HLTX.SMP');
    var price = p ? p.price : 1485;
    var facts = $('[data-tc-facts]');
    if (!facts) return;
    var rows = [
      ['Ticker', 'HLTX.SMP'],
      ['Quote', money(price) + ' <span class="sample-tag inline">sample</span>'],
      ['Quote time', 'Sample, not a live quote'],
      ['Shares owned', p ? p.qty.toLocaleString('en-US') : 'None'],
      ['Average price', p ? money(Math.round(p.cost / p.qty)) : '—'],
      ['Position value', p ? money(valueOf(g, p)) : '$0.00'],
      ['Available cash', money(t.available)],
      ['Reserved cash', money(t.reserved)]
    ];
    facts.innerHTML = rows.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }).join('');
    var q = Math.max(0, Math.floor(+tcQty.value || 0));
    $('[data-tc-amount]').textContent = 'Potential transaction: ' + q.toLocaleString('en-US') + ' shares ≈ ' + money(q * price) + ' before costs';
  }
  if (tcQty) tcQty.addEventListener('input', renderTradeCard);

  /* ---------- order ticket ---------- */
  var dlgTrade = $('#dlg-trade'), ticket = null;
  var SLIP = 5; // 0.05% in basis points, applied against the player
  var products = {
    'HLTX.SMP': { kind: 'stocks', name: 'Harbor Light Therapeutics', price: 1485, prev: 1423 }
  };
  function openTicket(side, ticker, presetQty) {
    if (orderBlocks()) return;
    var kind = /^(LHC|MRN|FRY)\./.test(ticker) ? 'crypto' : 'stocks';
    var g = games[kind], p = findPos(g, ticker), base = p || products[ticker];
    if (!base) return;
    ticket = { side: side, ticker: ticker, kind: kind, name: base.name, price: base.price, prev: base.prev, id: base.id };
    $('#dlg-trade-h').textContent = (side === 'buy' ? 'Buy ' : 'Sell ') + ticker;
    var session = kind === 'crypto' ? 'Open around the clock' : 'Sample regular session';
    $('[data-ticket]').innerHTML =
      '<dt>Company</dt><dd>' + base.name + '</dd><dt>Ticker</dt><dd>' + ticker + '</dd>' +
      '<dt>Reference price</dt><dd>' + money(base.price) + ' <span class="sample-tag inline">sample</span></dd>' +
      '<dt>Quote time</dt><dd>Sample, not a live quote</dd><dt>Market session</dt><dd>' + session + '</dd>' +
      (p ? '<dt>You own</dt><dd>' + amt(p.qty, g.scale) + '</dd>' : '');
    var qIn = $('[data-ticket-qty]');
    qIn.step = kind === 'crypto' ? 'any' : '1';
    qIn.value = presetQty || (kind === 'crypto' ? '0.1' : '10');
    qIn.oninput = calcTicket;
    calcTicket();
    if (dlgTrade.showModal) dlgTrade.showModal(); else dlgTrade.setAttribute('open', '');
    qIn.focus();
  }
  function calcTicket() {
    var g = games[ticket.kind], t = totals(g), p = findPos(g, ticket.ticker);
    var raw = parseFloat($('[data-ticket-qty]').value);
    var units = isFinite(raw) && raw > 0 ? Math.round(raw * g.scale) : 0;
    var exec = ticket.side === 'buy' ? Math.ceil(ticket.price * (10000 + SLIP) / 10000) : Math.floor(ticket.price * (10000 - SLIP) / 10000);
    var gross = Math.round(units * exec / g.scale);
    var fee = ticket.kind === 'crypto' ? Math.max(1, Math.round(gross * 0.001)) : 100;
    var total = ticket.side === 'buy' ? gross + fee : gross - fee;
    var after = ticket.side === 'buy' ? t.available - total : t.available + total;
    var err = '';
    if (!units) err = 'Enter a quantity above zero.';
    else if (ticket.kind === 'stocks' && raw % 1 !== 0) err = 'Stocks trade in whole shares in this game.';
    else if (ticket.side === 'buy' && total > t.available) err = 'Not enough available cash. The game never lets cash go below zero.';
    else if (ticket.side === 'sell' && (!p || units > p.qty)) err = 'You can only sell what you own.';
    else if (ticket.side === 'sell' && total <= 0) err = 'This sale is too small to cover the trade cost.';
    ticket.units = units; ticket.exec = exec; ticket.gross = gross; ticket.fee = fee; ticket.total = total; ticket.ok = !err;
    $('[data-ticket-totals]').innerHTML =
      '<dt>Estimated execution price</dt><dd>' + money(exec) + '</dd>' +
      '<dt>Estimated trade cost</dt><dd>' + money(fee) + '</dd>' +
      '<dt>' + (ticket.side === 'buy' ? 'Total purchase' : 'Total sale proceeds') + '</dt><dd><strong>' + money(Math.max(0, total)) + '</strong></dd>' +
      '<dt>Available cash after</dt><dd>' + money(after) + '</dd>';
    $('[data-ticket-error]').textContent = err;
    $('[data-ticket-confirm]').disabled = !ticket.ok;
  }
  function confirmTicket() {
    if (!ticket || !ticket.ok) return;
    var g = games[ticket.kind], p = findPos(g, ticket.ticker);
    if (ticket.side === 'buy') {
      g.cash -= ticket.total;
      g.realized -= ticket.fee;
      if (p) { p.qty += ticket.units; p.cost += ticket.gross; }
      else g.positions.push({ name: ticket.name, ticker: ticket.ticker, id: ticket.id, qty: ticket.units, cost: ticket.gross, price: ticket.price, prev: ticket.prev, date: new Date().toISOString().slice(0, 10) });
    } else {
      var basis = Math.round(p.cost * ticket.units / p.qty);
      g.cash += ticket.total;
      g.realized += ticket.gross - basis - ticket.fee;
      p.qty -= ticket.units; p.cost -= basis;
      if (!p.qty) g.positions.splice(g.positions.indexOf(p), 1);
    }
    dlgTrade.close();
    renderAll(ticket.kind);
    afterTrade();
    status('[data-tc-note]', (ticket.side === 'buy' ? 'Sample purchase' : 'Sample sale') + ' recorded on this page: ' + amt(ticket.units, g.scale) + ' ' + ticket.ticker + '. Watch the balance board.');
    var board = $('[data-board="' + ticket.kind + '"]');
    if (board && board.scrollIntoView) board.scrollIntoView({ behavior: motionOn ? 'smooth' : 'auto', block: 'start' });
  }
  $('[data-ticket-confirm]').addEventListener('click', confirmTicket);

  function status(sel, msg) { var el = $(sel); if (el) el.textContent = msg; }

  /* ---------- dossier inquiries ---------- */
  var inquiries = [
    ['Investigate scientist', 'Earlier trials led by the principal investigator', '"John Q. Example" principal investigator kinase inhibitor trials'],
    ['Open original source', 'Read the trial registration and its endpoints', 'NCT-SAMPLE-0000 primary endpoint HL-207'],
    ['Investigate company', 'Check the cash runway in the latest quarterly filing', 'Harbor Light Therapeutics 10-Q cash runway 2026'],
    ['Investigate company', 'Look for a new share offering or shelf registration', 'Harbor Light Therapeutics S-3 shelf registration offering'],
    ['Investigate product', 'Compare HL-207 with competing treatments', 'HL-207 kinase inhibitor competitors phase 3'],
    ['Investigate executive', 'Background of the CEO and past companies', '"Jane Q. Sample" CEO biotechnology career'],
    ['Investigate technology', 'How the target pathway has fared in other trials', 'kinase pathway inhibitor trial results response rate'],
    ['Investigate company', 'The partner\'s licensing history and milestone terms', 'Sample Pharma Partner licensing milestone payment history']
  ];
  var inqList = $('[data-inquiries]');
  if (inqList) {
    inqList.innerHTML = inquiries.map(function (q, i) {
      return '<li><span class="inq-type">' + q[0] + '</span><span class="inq-why">' + q[1] + '</span>' +
        '<code>' + q[2].replace(/</g, '&lt;') + '</code>' +
        '<button type="button" class="btn btn-plain btn-small" data-copy-inq="' + i + '">Copy research inquiry</button></li>';
    }).join('');
  }

  /* ---------- clipboard ---------- */
  function copy(text, done) {
    var ok = function () { done(true); }, fail = function () {
      var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var r = false; try { r = document.execCommand('copy'); } catch (_) {}
      document.body.removeChild(ta); done(r);
    };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(ok, fail); else fail();
  }

  /* ---------- avatars ---------- */
  function avatar(letter, ed) {
    var e = EDITIONS.filter(function (x) { return x.id === ed; })[0] || EDITIONS[0];
    return '<svg viewBox="0 0 40 46" class="avatar" aria-hidden="true"><path d="M20 1.5 37.5 6v15.5c0 11.2-7.4 19-17.5 23C9.9 40.5 2.5 32.7 2.5 21.5V6Z" fill="' + e.primary + '" stroke="' + e.accent + '" stroke-width="2.5"/>' +
      '<text x="20" y="28" text-anchor="middle" font-family="Playfair Display, Georgia, serif" font-weight="900" font-size="17" fill="' + e.on + '">' + letter + '</text></svg>';
  }
  var pawnEds = { 1: 'nautical', 2: 'princeton', 3: 'uri', 4: 'brown' };
  $$('[data-avatar]').forEach(function (el) { var n = el.dataset.avatar; el.innerHTML = avatar(['', 'I', 'II', 'III', 'IV'][n], pawnEds[n]); });

  /* ---------- club (sample) ---------- */
  var members = [
    { n: 'Sample Player A', l: 'A', ed: 'nautical', joined: '2026-09-08', days: 87, now: 10842130, d7: 1.42, d30: 3.85, same: 2.61 },
    { n: 'Sample Player B', l: 'B', ed: 'princeton', joined: '2026-09-22', days: 73, now: 10391560, d7: -0.88, d30: 2.10, same: 1.94 },
    { n: 'Sample Player C', l: 'C', ed: 'uri', joined: '2026-10-15', days: 50, now: 9684400, d7: -2.31, d30: -3.02, same: -1.77 },
    { n: 'Sample Player D', l: 'D', ed: 'brown', joined: '2026-11-03', days: 31, now: 10218900, d7: 0.64, d30: 2.19, same: 1.12 },
    { n: 'Sample Player E', l: 'E', ed: 'mit', joined: '2026-11-20', days: 14, now: 10066200, d7: 0.31, d30: null, same: 0.66 }
  ];
  var pctTxt = function (v) { return v === null ? '<span class="na">Not yet</span>' : '<span class="' + signClass(v) + '">' + (v > 0 ? '+' : '') + v.toFixed(2) + '%</span>'; };
  var st = $('[data-standings] tbody');
  if (st) st.innerHTML = members.map(function (m) {
    return '<tr><th scope="row"><span class="who">' + avatar(m.l, m.ed) + m.n + '</span></th><td>' + fmtDate(m.joined) + '</td><td class="num">' + m.days + '</td>' +
      '<td class="num">' + money(START) + '</td><td class="num">' + money(m.now) + '</td><td class="num">' + pctTxt(Math.round((m.now - START) / START * 10000) / 100) + '</td>' +
      '<td class="num">' + pctTxt(m.d7) + '</td><td class="num">' + pctTxt(m.d30) + '</td><td class="num">' + pctTxt(m.same) + '</td></tr>';
  }).join('');

  var comments = [
    { who: 'Sample Player A', l: 'A', ed: 'nautical', when: 'Nov 18, 7:41 AM', tag: 'Bullish', text: 'Bought 400 shares before the open. A 38% response rate in a small cancer trial is worth a position this size, not more.', holding: 'Owns 400 HLTX.SMP' },
    { who: 'Sample Player B', l: 'B', ed: 'princeton', when: 'Nov 18, 8:15 AM', tag: 'Bearish', text: 'Look at the cash. About five quarters of runway means a share sale is coming, and that usually knocks the price down.', reply: [
      { who: 'Sample Player C', l: 'C', ed: 'uri', when: 'Nov 18, 9:02 AM', tag: 'Neutral', text: 'I looked into the principal investigator. Two earlier trials, one stopped early for lack of effect. Worth knowing before anyone adds more.' }
    ] },
    { who: 'Sample Player D', l: 'D', ed: 'brown', when: 'Nov 19, 6:50 PM', tag: 'Neutral', text: 'There is a competing drug in Phase 3 that reports next spring. That date matters as much as this one.' },
    { ai: true, when: 'Nov 19, 7:05 PM', text: 'Fact-check asked for by Sample Player B: the release reports 64 patients, and 38% is the response rate, not survival. The company has not said when full data will be presented. Sources would be linked here.' }
  ];
  function commentHTML(c) {
    var head = c.ai
      ? '<span class="who"><span class="ai-badge" aria-hidden="true">AI</span>AI research assistant</span><span class="ai-label">AI-generated, not a club member</span>'
      : '<span class="who">' + avatar(c.l, c.ed) + c.who + '</span>' + (c.tag ? '<span class="tag tag-' + c.tag.toLowerCase() + '">' + c.tag + '</span>' : '');
    return '<li class="comment' + (c.ai ? ' is-ai' : '') + '"><div class="c-head">' + head + '<time>' + c.when + '</time></div>' +
      '<p>' + c.text + '</p>' + (c.holding ? '<p class="c-holding">' + c.holding + ' · shared with the club</p>' : '') +
      (c.reply ? '<ol class="thread">' + c.reply.map(commentHTML).join('') + '</ol>' : '') + '</li>';
  }
  var th = $('[data-thread]');
  if (th) th.innerHTML = comments.map(commentHTML).join('');

  /* ---------- AI record (sample) ---------- */
  var picks = [
    ['Nov 3', 'BVQS.SMP', 'Government research award', '$8.10', 2.4, 6.9, 12.6],
    ['Nov 6', 'Ferry Ledger (FRY.SMP)', 'Exchange listing', '$1.71', 4.1, -3.5, 14.6],
    ['Nov 10', 'Tiverton Grid Storage (TGSX.SMP)', 'Utility supply contract', '$22.40', -1.8, -7.6, -11.2],
    ['Nov 14', 'CHRB.SMP', 'Warehouse robot deployment', '$47.90', -0.6, -4.1, null],
    ['Nov 18', 'HLTX.SMP', 'Phase 2 trial result', '$12.35', 8.7, 15.1, null],
    ['Nov 24', 'Mount Hope Semiconductor (MHSX.SMP)', 'Chip supply agreement', '$31.05', -2.2, null, null]
  ];
  var cell = function (v) { return '<td class="num">' + (v === null ? '<span class="na">Pending</span>' : '<span class="' + signClass(v) + '">' + (v > 0 ? '▲ +' : '▼ ') + v.toFixed(1) + '%</span>') + '</td>'; };
  var pk = $('[data-ai-picks] tbody');
  if (pk) pk.innerHTML = picks.map(function (r) {
    return '<tr><td>' + r[0] + '</td><th scope="row">' + r[1] + '</th><td>' + r[2] + '</td><td class="num">' + r[3] + '</td>' + cell(r[4]) + cell(r[5]) + cell(r[6]) + '<td>Sample v0.1</td></tr>';
  }).join('');
  var cmp = $('[data-ai-compare]');
  if (cmp) cmp.innerHTML = [['AI portfolio', 4.8], ['Club players, average', 3.1], ['S&P 500 total return', 2.2]].map(function (c) {
    return '<div class="cmp"><span class="cmp-label">' + c[0] + '</span><span class="cmp-val ' + signClass(c[1]) + '">' + (c[1] > 0 ? '+' : '') + c[1].toFixed(1) + '%</span><span class="cmp-note">Sample, same 30 days</span></div>';
  }).join('');
  var stats = $('[data-ai-stats]');
  if (stats) stats.innerHTML = [['Picks logged', '24'], ['Win rate', '54%'], ['Average gain', '+7.9%'], ['Average loss', '-6.2%'], ['Largest drop', '-9.4%'], ['Volatility', '18%'], ['Trading costs', '$96.00'], ['Money invested', '71%'], ['Completed trades', '19']]
    .map(function (s) { return '<div><dt>' + s[0] + '</dt><dd>' + s[1] + '</dd></div>'; }).join('') + '<p class="section-note">All figures are samples.</p>';

  /* ---------- crypto search list (sample) ---------- */
  var dl = $('#coin-list');
  if (dl) dl.innerHTML = ['Harbor Token (HBT.SMP)', 'Narragansett Chain (NGC.SMP)', 'Dutch Island Credits (DIC.SMP)', 'Mackerel Cove Protocol (MCP.SMP)']
    .map(function (x) { return '<option value="' + x + '">'; }).join('');

  /* ---------- editions ---------- */
  function applyEdition(id) {
    var e = EDITIONS.filter(function (x) { return x.id === id; })[0] || EDITIONS[0];
    document.documentElement.setAttribute('data-edition', e.id);
    try { localStorage.setItem('gw-edition', e.id); } catch (_) {}
    $$('[data-edition-select]').forEach(function (s) { s.value = e.id; });
    $$('[data-edition-label]').forEach(function (l) { l.textContent = e.name; });
    var meta = $('meta[name="theme-color"]'); if (meta) meta.content = e.bar;
    drawOrnament(e.ornament);
  }
  $$('[data-edition-select], [data-edition-names]').forEach(function (s) {
    s.innerHTML = EDITIONS.map(function (e) { return '<option value="' + e.id + '">' + e.name + '</option>'; }).join('');
  });
  $$('[data-edition-select]').forEach(function (s) { s.addEventListener('change', function () { applyEdition(s.value); }); });

  /* Simple geometric ornaments for the box lid: no pictures, only shapes. */
  function drawOrnament(kind) {
    var o = $('[data-ornament]'); if (!o) return;
    var svg = '';
    if (kind === 'flags') {
      // International code flags G and W, then a rope line
      svg = '<svg viewBox="0 0 240 40" role="presentation">' +
        '<g transform="translate(78 4)">' + [0, 1, 2, 3, 4, 5].map(function (i) { return '<rect x="' + i * 6 + '" y="0" width="6" height="28" fill="' + (i % 2 ? '#1d3f8a' : '#e3b23c') + '"/>'; }).join('') + '</g>' +
        '<g transform="translate(126 4)"><rect width="36" height="28" fill="#1d3f8a"/><rect x="6" y="5" width="24" height="18" fill="#fff"/><rect x="12" y="9" width="12" height="10" fill="#b3202e"/></g>' +
        '<path d="M8 36 H70 M170 36 H232" stroke="var(--accent)" stroke-width="2" stroke-dasharray="6 3"/></svg>';
    } else if (kind === 'arches') {
      svg = '<svg viewBox="0 0 240 40" role="presentation"><g fill="none" stroke="var(--secondary)" stroke-width="2">' +
        [0, 1, 2, 3, 4, 5, 6].map(function (i) { var x = 22 + i * 30; return '<path d="M' + (x - 11) + ' 38 V20 Q' + (x - 11) + ' 8 ' + x + ' 2 Q' + (x + 11) + ' 8 ' + (x + 11) + ' 20 V38"/>'; }).join('') +
        '</g><path d="M4 38 H236" stroke="var(--secondary)" stroke-width="3"/></svg>';
    } else if (kind === 'grid') {
      svg = '<svg viewBox="0 0 240 40" role="presentation"><g fill="var(--primary)">' +
        [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(function (i) { return '<rect x="' + (12 + i * 18.5) + '" y="' + (i % 3 === 1 ? 4 : 14) + '" width="10" height="' + (i % 3 === 1 ? 32 : 22) + '"/>'; }).join('') +
        '</g></svg>';
    } else {
      svg = '<svg viewBox="0 0 240 40" role="presentation">' +
        [0, 1, 2, 3, 4].map(function (i) { var x = 30 + i * 45; return '<path d="M' + (x - 16) + ' 4 H' + (x + 16) + ' L' + x + ' 38 Z" fill="' + (i % 2 ? 'var(--secondary)' : 'var(--primary)') + '" stroke="var(--border)" stroke-width="1"/>'; }).join('') +
        '</svg>';
    }
    o.innerHTML = svg;
  }

  /* ---------- motion toggle ---------- */
  function setMotion(on) {
    motionOn = on;
    document.documentElement.classList.toggle('no-motion', !on);
    try { localStorage.setItem('gw-motion', on ? 'on' : 'off'); } catch (_) {}
    $$('[data-motion-toggle]').forEach(function (b) { b.setAttribute('aria-pressed', String(on)); b.textContent = 'Flip motion: ' + (on ? 'On' : 'Off'); });
  }
  $$('[data-motion-toggle]').forEach(function (b) { b.addEventListener('click', function () { setMotion(!motionOn); }); });

  /* ---------- rooms (tabs) ---------- */
  var tabs = $$('[data-room]');
  function showRoom(id, focus) {
    tabs.forEach(function (t) {
      var on = t.dataset.room === id;
      t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
      $('#' + t.dataset.room).hidden = !on;
      if (on && focus) t.focus();
    });
    renderAll(id === 'real' ? 'stocks' : id);
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { showRoom(t.dataset.room); });
    t.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); showRoom(tabs[(i + d + tabs.length) % tabs.length].dataset.room, true); }
    });
  });
  $$('[data-room-link]').forEach(function (a) {
    a.addEventListener('click', function () { showRoom(a.dataset.roomLink); });
  });

  /* ---------- clubs ---------- */
  function openClub() {
    var room = $('#club-room'); room.hidden = false;
    $$('button[data-compete]').forEach(function (b) { b.setAttribute('aria-expanded', 'true'); });
  }
  $$('[data-compete]').forEach(function (b) {
    b.addEventListener('click', function (e) {
      openClub();
      if (b.tagName === 'BUTTON') $('#club-room').scrollIntoView({ behavior: motionOn ? 'smooth' : 'auto', block: 'start' });
    });
  });
  if (location.hash === '#club') openClub();
  if (location.hash === '#crypto' || location.hash === '#real') showRoom(location.hash.slice(1));

  /* ---------- dialogs ---------- */
  $$('[data-open]').forEach(function (b) {
    b.addEventListener('click', function () {
      var d = document.getElementById(b.dataset.open);
      if (!d) return;
      var sel = $('[data-edition-names]', d);
      if (sel) sel.value = document.documentElement.getAttribute('data-edition');
      if (d.showModal) d.showModal(); else d.setAttribute('open', '');
    });
  });

  /* ---------- page-wide clicks ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    if (t.dataset.trade) { openTicket(t.dataset.trade, t.dataset.ticker, t.closest('[data-trade-card]') ? String(Math.max(1, Math.floor(+tcQty.value || 1))) : null); }
    else if (t.dataset.research) {
      if (t.dataset.research === 'HLTX.SMP') { $('#dossier').scrollIntoView({ behavior: motionOn ? 'smooth' : 'auto' }); }
      else { t.textContent = 'Sample dossier is HLTX'; setTimeout(function () { t.textContent = 'Research'; }, 2200); }
    }
    else if (t.dataset.cancel) {
      var g = games[t.dataset.kind];
      g.pending = g.pending.filter(function (o) { return o.id !== t.dataset.cancel; });
      renderAll(t.dataset.kind);
    }
    else if (t.dataset.pass) {
      var gs = games.stocks;
      if (!gs.passed.some(function (x) { return x.ticker === t.dataset.pass; })) gs.passed.push({ ticker: t.dataset.pass, price: (findPos(gs, t.dataset.pass) || products[t.dataset.pass]).price });
      renderHoldings('stocks');
      status('[data-tc-note]', 'Passed. Recorded so you can compare later how this idea did.');
    }
    else if (t.dataset.hold) { status('[data-tc-note]', 'Holding. No order placed and no cash moved.'); }
    else if (t.dataset.demoReset) { games[t.dataset.demoReset] = freshGame(t.dataset.demoReset); renderAll(t.dataset.demoReset); }
    else if (t.dataset.demoSample) { games[t.dataset.demoSample] = t.dataset.demoSample === 'crypto' ? cryptoSample() : stockSample(); renderAll(t.dataset.demoSample); }
    else if (t.dataset.copyInq) {
      copy(inquiries[+t.dataset.copyInq][2], function (ok) { var old = 'Copy research inquiry'; t.textContent = ok ? 'Copied' : 'Copy failed'; setTimeout(function () { t.textContent = old; }, 1800); });
    }
  });
  $$('[data-sort]').forEach(function (s) { s.addEventListener('change', function () { sortBy[s.dataset.sort] = s.value; renderHoldings(s.dataset.sort); }); });

  /* ---------- the Order of the Ledger: summons, twist cards, destiny ---------- */
  // Story layer for the prototype. Every card is fiction and acts only on the
  // sample Ghost Stock Trader game on this page.
  var order = { pending: true, frozen: false, tradesSinceDraw: 0, last: -1, drawn: [], streak: 0 };
  function cashEvent(cents) { var g = games.stocks; g.cash += cents; g.realized += cents; }
  function priceEvent(factor) { games.stocks.positions.forEach(function (p) { p.price = Math.max(1, Math.round(p.price * factor)); }); }
  var CARDS = [
    { kind: 'fortune', title: 'The Bequest', story: 'Patriarch Elias Thorne\'s car leaves a dry road at two in the morning. The police call it an accident. His will leaves his entire fortune to the Order, and the first member to solve the three clues hidden in his ledger claims it.', effect: 'You hold the first of three clues. Bequest pool: $250,000 (sample).' },
    { kind: 'fortune', title: 'Whispers', story: 'An unsigned note is slipped under your door. It names the Ghost\'s next pick a full day early: Mount Hope Semiconductor.', effect: 'Trade on it and you risk an Inquiry by the Tribunal. One in four whispers is a trap.' },
    { kind: 'fortune', title: 'The Ghost Returns', story: 'A page in the founder\'s cipher turns up inside a library book. Decoded, it points to an account the Ghost left open in 1929.', effect: '+$5,000.00 added to your sample cash.', apply: function () { cashEvent(500000); } },
    { kind: 'fortune', title: 'The Empty Chair', story: 'A Trustee resigns without a word and is never seen in the vault again. The Conclave votes to fill the chair from below.', effect: 'In the live game you would rise one rank. Your vote now counts in the next Conclave.' },
    { kind: 'fortune', title: 'Favor of the Chair', story: 'Pale Hand stops you on the stairs of the Counting House and says your last thesis was the best in the room.', effect: 'Two favor chips are yours (sample).' },
    { kind: 'calamity', title: 'Run on the Bank', story: 'At dawn the line outside the Order\'s bank stretches around the block. By noon the doors are chained.', effect: 'You lose 10% of your available cash.', apply: function () { var t = totals(games.stocks); cashEvent(-Math.round(t.available * 0.10)); } },
    { kind: 'calamity', title: 'The Attempt', story: 'Shots are fired at your car outside the Counting House. You walk away unhurt, but the Order freezes your book while it finds out who knew your route.', effect: 'Trading frozen. In the live game the freeze lasts a week; here, draw again to lift it.', freeze: true },
    { kind: 'calamity', title: 'The Machine Wakes', story: 'The Ghost\'s AI stops serving the members and starts trading against them.', effect: 'Every stock you hold falls 3%.', apply: function () { priceEvent(0.97); } },
    { kind: 'calamity', title: 'The Spook', story: 'Something spooks the market before the opening bell. Nobody will say what.', effect: 'Every holding drops 6%. You have 24 hours to act before the Conclave reviews your book.', apply: function () { priceEvent(0.94); } },
    { kind: 'calamity', title: 'The Arrest', story: 'Federal agents arrest Ninth Chair for insider trading and wire fraud. The Conclave must vote on his bail, and on whether he will keep his silence.', effect: 'If he is convicted he becomes a Ghost and starts leaking Whispers. His trial is decided by whether his book beats the market.' },
    { kind: 'calamity', title: 'The Whistleblower', story: 'Someone inside the Order has been talking to a reporter. The Tribunal opens an Inquiry into every member\'s trades.', effect: 'Your last three trades go under review. Favor chips cannot be spent until it closes.' },
    { kind: 'calamity', title: 'The Missing Page', story: 'Page 41 has been cut from the Ghost\'s ledger with a razor. Whoever took it is still inside the Order.', effect: 'All progress on the Bequest clues is lost.' },
    { kind: 'calamity', title: 'The Purge', story: 'The Chair orders a purge. The member with the smallest fortune is exiled to the Outer Circle by morning.', effect: 'You survive this one. The Cartographer does not.' }
  ];
  var deckCard = $('[data-card]'), deckFront = $('[data-card-front]'), deckStatus = $('[data-deck-status]'), drawnList = $('[data-drawn]'), drawBtn = $('[data-draw]');
  function renderSummons() {
    var need = order.pending || order.frozen;
    $$('[data-summons]').forEach(function (s) {
      s.hidden = !need;
      var p = $('p', s);
      if (p) p.innerHTML = order.frozen ? '<strong>Your book is frozen.</strong> The Attempt froze your trading. Draw again to lift it.' : '<strong>The Order has summoned you.</strong> Draw a card before your next trade.';
    });
    if (deckStatus) deckStatus.textContent = order.frozen ? 'Your trading is frozen. Draw again to lift the freeze.' : order.pending ? 'The Order has summoned you. Draw a card.' : 'You may trade. The Order will summon you again after two trades.';
    if (drawBtn) drawBtn.textContent = order.drawn.length ? 'Draw again' : 'Draw a card';
  }
  function orderBlocks() {
    if (!order.pending && !order.frozen) return false;
    var msg = order.frozen ? 'Your trading is frozen by The Attempt. Draw another card to lift it.' : 'The Order has summoned you. Draw a card before you trade.';
    status('[data-tc-note]', msg);
    if (deckStatus) deckStatus.textContent = msg;
    var d = $('#deck'); if (d && d.scrollIntoView) d.scrollIntoView({ behavior: motionOn ? 'smooth' : 'auto', block: 'center' });
    if (drawBtn) setTimeout(function () { drawBtn.focus({ preventScroll: true }); }, motionOn ? 500 : 0);
    return true;
  }
  function afterTrade() {
    order.tradesSinceDraw++;
    if (order.tradesSinceDraw >= 2) { order.pending = true; order.tradesSinceDraw = 0; }
    renderSummons();
  }
  function pickCard() {
    // a losing streak draws from a darker deck
    var calamityOdds = Math.min(0.8, 0.5 + order.streak * 0.1);
    var wantKind = Math.random() < calamityOdds ? 'calamity' : 'fortune';
    var pool = CARDS.map(function (c, i) { return i; }).filter(function (i) { return CARDS[i].kind === wantKind && i !== order.last; });
    return pool[Math.floor(Math.random() * pool.length)];
  }
  function drawCard() {
    var i = pickCard(), c = CARDS[i];
    order.last = i;
    order.streak = c.kind === 'calamity' ? order.streak + 1 : 0;
    order.pending = false; order.tradesSinceDraw = 0;
    order.frozen = !!c.freeze;
    if (c.apply) { c.apply(); renderAll('stocks'); }
    deckFront.className = 'tw-face tw-front ' + c.kind;
    deckFront.innerHTML = '<span class="tw-kind">' + (c.kind === 'fortune' ? 'Fortune' : 'Calamity') + '</span>' +
      '<h4>' + c.title + '</h4><p class="tw-story">' + c.story + '</p><p class="tw-effect">' + c.effect + '</p><span class="tw-foot">Sample card · fiction</span>';
    deckCard.classList.remove('flipped');
    void deckCard.offsetWidth;
    deckCard.classList.add('flipped');
    order.drawn.unshift(c.title + (c.kind === 'fortune' ? ' (fortune)' : ' (calamity)'));
    drawnList.innerHTML = order.drawn.slice(0, 6).map(function (t) { return '<li>' + t + '</li>'; }).join('');
    renderSummons();
    status('[data-tc-note]', 'You drew ' + c.title + '. ' + (order.frozen ? 'Trading is frozen.' : 'You may trade.'));
  }
  if (drawBtn) drawBtn.addEventListener('click', drawCard);
  var destBtn = $('[data-destiny-open]');
  if (destBtn) destBtn.addEventListener('click', function () {
    $('[data-destiny-letter]').hidden = false;
    destBtn.classList.add('broken'); destBtn.disabled = true;
    $('span', destBtn).textContent = 'Seal broken';
  });
  function updateDestiny() {
    var f = totals(games.stocks).fortune, bar = $('[data-destiny-bar]'), note = $('[data-destiny-note]');
    var next = [25000000, 50000000, 100000000].filter(function (m) { return f < m; })[0] || 100000000;
    var share = Math.max(0, Math.min(1, (f - START) / (100000000 - START)));
    if (bar) bar.style.width = (share * 100).toFixed(1) + '%';
    if (note) note.textContent = 'Sample player\'s fortune: ' + money(f) + '. Next milestone: ' + money(next).replace('.00', '') + '.';
  }
  renderSummons();
  destinyReady = true;
  updateDestiny();

  /* ---------- sharing ---------- */
  var URL_ = 'https://douggarceau.com/ghost-game/';
  var PROMO = "Doug Garceau's Ghost Wealth: The Investing Game. Start with $100,000 in virtual cash, use AI research to trade stocks and cryptocurrency, and play alone or challenge your friends. Play now: " + URL_;
  var shareMsg = function (m) { status('[data-share-status]', m); };
  var nat = $('[data-share-native]');
  if (nat && navigator.share) {
    nat.hidden = false;
    nat.addEventListener('click', function () { navigator.share({ title: "Doug Garceau's Ghost Wealth", text: 'Start with $100,000 in virtual cash. Play alone or challenge your friends.', url: URL_ }).catch(function () {}); });
  }
  var cl = $('[data-copy-link]'); if (cl) cl.addEventListener('click', function () { copy(URL_, function (ok) { shareMsg(ok ? 'Link copied.' : 'Copy did not work here. The link is ' + URL_); }); });
  var cp = $('[data-copy-promo]'); if (cp) cp.addEventListener('click', function () { copy(PROMO, function (ok) { shareMsg(ok ? 'Promotional message copied.' : 'Copy did not work here.'); }); });

  /* ---------- start ---------- */
  applyEdition(document.documentElement.getAttribute('data-edition') || 'nautical');
  setMotion(motionOn);
  renderAll('stocks');
  renderAll('crypto');
})();
