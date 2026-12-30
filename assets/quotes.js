/* Live quotes and headlines from Finnhub.
   Companies come from /stocks.json, plus any added on /manage.html in this browser.
   Free Finnhub keys allow 60 calls a minute, so answers are kept for five minutes. */
(function () {
  'use strict';
  var KEY = 'd77h07pr01qp6aflk3r0d77h07pr01qp6aflk3rg';
  var KEEP = 5 * 60 * 1000;
  var CATEGORIES = ['HVAC', 'Mechanical', 'Electrical', 'Plumbing'];

  var table = document.getElementById('quotes');
  if (!table) return;
  var body = table.querySelector('tbody');
  var statusEl = document.getElementById('status');
  var isShort = table.classList.contains('short');
  var stocks = [], data = {}, tab = 'All';

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function web(u) { return /^https?:\/\//i.test(u || '') ? u : ''; }
  function num(n, d) {
    return n == null || isNaN(n) ? '–' : Number(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function cap(m) {
    if (!m) return '–';
    if (m >= 1e6) return '$' + num(m / 1e6, 2) + 'T';
    if (m >= 1e3) return '$' + num(m / 1e3, 1) + 'B';
    return '$' + num(m, 0) + 'M';
  }

  function get(path) {
    var k = 'mep:' + path;
    try {
      var hit = JSON.parse(sessionStorage.getItem(k));
      if (hit && Date.now() - hit.t < KEEP) return Promise.resolve(hit.v);
    } catch (e) {}
    return fetch('https://finnhub.io/api/v1' + path + '&token=' + KEY).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    }).then(function (v) {
      if (v && v.metric) {
        var m = v.metric;
        v = { metric: { marketCapitalization: m.marketCapitalization, peTTM: m.peTTM, peBasicExclExtraTTM: m.peBasicExclExtraTTM,
          dividendIndicatedAnnual: m.dividendIndicatedAnnual, '52WeekHigh': m['52WeekHigh'], '52WeekLow': m['52WeekLow'] } };
      }
      try { sessionStorage.setItem(k, JSON.stringify({ t: Date.now(), v: v })); } catch (e) {}
      return v;
    });
  }

  function shown() {
    return tab === 'All' ? stocks : stocks.filter(function (s) { return (s.category || 'Other') === tab; });
  }

  function draw() {
    body.innerHTML = shown().map(function (s) {
      var d = data[s.symbol] || {}, q = d.q || {}, m = d.m || {};
      var live = !!q.c, pct = q.dp || 0;
      var cls = pct > 0 ? 'up' : pct < 0 ? 'down' : 'dim';
      var mark = pct > 0 ? '▲ ' : pct < 0 ? '▼ ' : '';
      var range = m['52WeekLow'] ? num(m['52WeekLow'], 2) + ' – ' + num(m['52WeekHigh'], 2) : '–';
      var h = '<tr><th scope="row"><span class="sym">' + esc(s.symbol) + '</span> <span class="co">' + esc(s.name) + '</span></th>' +
        '<td class="price">' + (live ? '$' + num(q.c, 2) : '–') + '</td>' +
        '<td class="' + cls + '">' + (live ? mark + num(Math.abs(pct), 2) + '%' : '–') + '</td>';
      if (!isShort) {
        h += '<td>' + cap(m.marketCapitalization) + '</td>' +
          '<td>' + num(m.peTTM == null ? m.peBasicExclExtraTTM : m.peTTM, 1) + '</td>' +
          '<td>' + (live && m.dividendIndicatedAnnual ? num(m.dividendIndicatedAnnual / q.c * 100, 2) + '%' : '–') + '</td>';
      }
      return h + '<td class="dim range">' + range + '</td></tr>';
    }).join('');
  }

  function quotes() {
    return Promise.all(stocks.map(function (s) {
      var sym = encodeURIComponent(s.symbol);
      return Promise.all([
        get('/quote?symbol=' + sym).catch(function () { return null; }),
        get('/stock/metric?symbol=' + sym + '&metric=all').catch(function () { return null; })
      ]).then(function (r) {
        var old = data[s.symbol] || {};
        data[s.symbol] = { q: r[0] || old.q, m: (r[1] && r[1].metric) || old.m, fresh: !!r[0] };
      });
    })).then(function () {
      draw();
      var n = stocks.filter(function (s) { return data[s.symbol].fresh && data[s.symbol].q.c; }).length;
      var time = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      statusEl.textContent = !n ? 'Prices are not loading right now. Try again in a minute.'
        : n < stocks.length ? n + ' of ' + stocks.length + ' prices loaded at ' + time
        : 'Delayed prices, checked at ' + time;
    });
  }

  function news() {
    var box = document.getElementById('news');
    if (!box) return;
    var day = function (d) { return new Date(d).toISOString().slice(0, 10); };
    var span = '&from=' + day(Date.now() - 7 * 864e5) + '&to=' + day(Date.now());
    Promise.all(stocks.map(function (s) {
      return get('/company-news?symbol=' + encodeURIComponent(s.symbol) + span).then(function (list) {
        // Finnhub files some stories under the wrong ticker, so the headline has to name the company.
        var name = (s.news || s.name).toLowerCase();
        return (Array.isArray(list) ? list : []).filter(function (n) {
          return web(n.url) && (n.headline || '').toLowerCase().indexOf(name) !== -1;
        }).slice(0, 2).map(function (n) {
          return { sym: s.symbol, h: n.headline, u: n.url, src: n.source, t: n.datetime };
        });
      }).catch(function () { return []; });
    })).then(function (all) {
      var seen = {};
      var list = [].concat.apply([], all).sort(function (a, b) { return b.t - a.t; }).filter(function (n) {
        if (seen[n.h]) return false;
        return (seen[n.h] = true);
      }).slice(0, 10);
      box.innerHTML = list.length ? list.map(function (n) {
        var when = new Date(n.t * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        return '<li><a href="' + esc(n.u) + '" target="_blank" rel="noopener">' + esc(n.h) + '</a><p class="quiet"><b>' + esc(n.sym) + '</b> ' + esc(n.src) + ', ' + when + '</p></li>';
      }).join('') : '<li class="quiet">No headlines this week.</li>';
    });
  }

  function tabs() {
    var box = document.getElementById('tabs');
    if (!box) return;
    var cats = CATEGORIES.concat('Other').filter(function (c) {
      return stocks.some(function (s) { return (s.category || 'Other') === c; });
    });
    box.innerHTML = ['All'].concat(cats).map(function (c) {
      return '<button type="button" aria-pressed="' + (c === tab) + '" data-tab="' + c + '">' + c + '</button>';
    }).join('');
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      tab = b.getAttribute('data-tab');
      box.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      draw();
    });
  }

  function links() {
    var box = document.getElementById('links');
    if (!box) return;
    box.innerHTML = stocks.map(function (s) {
      var sym = encodeURIComponent(s.symbol), nm = esc(s.name), ir = web(s.ir);
      var a = function (u, t) { return '<a href="' + esc(u) + '" target="_blank" rel="noopener" aria-label="' + nm + ', ' + t + '">' + t + '</a>'; };
      return '<li><span>' + nm + '</span><span>' + (ir ? a(ir, 'Investors') : '') +
        a('https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=' + sym + '&type=10-K&dateb=&owner=include&count=10', 'SEC') +
        a('https://finance.yahoo.com/quote/' + sym, 'Yahoo') + '</span></li>';
    }).join('');
  }

  fetch('/stocks.json').then(function (r) { return r.json(); }).then(function (base) {
    var extra = [];
    try { extra = JSON.parse(localStorage.getItem('mep_extra_stocks') || '[]'); } catch (e) {}
    extra.forEach(function (x) {
      if (!base.some(function (s) { return s.symbol === x.symbol; })) base.push(x);
    });
    if (isShort) {
      var want = table.getAttribute('data-symbols').split(',');
      base = want.map(function (w) { return base.filter(function (s) { return s.symbol === w; })[0]; }).filter(Boolean);
    }
    stocks = base;
    tabs(); links(); draw(); quotes(); news();
    setInterval(quotes, KEEP + 1000);
  }).catch(function () { statusEl.textContent = 'The watchlist did not load. Refresh the page to try again.'; });
})();
