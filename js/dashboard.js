/* Off the Clock dashboard: stat tiles, a column chart and a line chart,
   drawn as plain SVG from window.OFF_THE_CLOCK (js/metrics-data.js). */
(function () {
  var D = window.OFF_THE_CLOCK;
  if (!D) return;

  var SVGNS = 'http://www.w3.org/2000/svg';
  var C = {                        // chart tokens (validated against the card surface)
    mark: '#b5566b',
    surface: '#f8f1e4',
    grid: '#e4d9c6',
    text: '#574e48',
    textStrong: '#1d1918'
  };

  function $(sel) { return document.querySelector(sel); }
  function fmt(n) { return Number(n).toLocaleString('en-US'); }
  function el(name, attrs, parent) {
    var node = document.createElementNS(SVGNS, name);
    for (var k in attrs) node.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(node);
    return node;
  }
  function niceMax(v) {
    var step = Math.pow(10, Math.floor(Math.log10(v)));
    var m = v / step;
    var nice = m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10;
    return nice * step;
  }

  /* ---------- header bits ---------- */
  var month = $('[data-dash-month]'); if (month) month.textContent = D.month;
  var updated = $('[data-dash-updated]'); if (updated) updated.textContent = 'Last updated ' + D.updated;
  var badge = $('[data-dash-sample]'); if (badge) badge.hidden = !D.sample;

  /* ---------- stat tiles ---------- */
  var tiles = $('[data-tiles]');
  if (tiles) {
    D.tiles.forEach(function (t) {
      var li = document.createElement('li');
      li.className = 'tile';
      var delta = '';
      if (typeof t.previous === 'number') {
        var d = t.value - t.previous;
        var arrow = d > 0 ? '▲' : d < 0 ? '▼' : '—';
        delta = '<p class="tile__delta"><span aria-hidden="true">' + arrow + '</span> ' +
          (d === 0 ? 'Same as' : fmt(Math.abs(d)) + (d > 0 ? ' more than' : ' fewer than')) + ' last month</p>';
      }
      li.innerHTML =
        '<p class="tile__label">' + t.label + '</p>' +
        '<p class="tile__value">' + fmt(t.value) + '</p>' +
        '<p class="tile__period">' + t.period + '</p>' + delta;
      tiles.appendChild(li);
    });
  }

  /* ---------- shared tooltip ---------- */
  function tooltip(box) {
    var tip = document.createElement('div');
    tip.className = 'chart-tip';
    tip.hidden = true;
    box.appendChild(tip);
    return {
      show: function (html, x, y) {
        tip.innerHTML = html;
        tip.hidden = false;
        var w = box.clientWidth, tw = tip.offsetWidth;
        tip.style.left = Math.min(Math.max(x - tw / 2, 0), w - tw) + 'px';
        tip.style.top = (y - tip.offsetHeight - 12) + 'px';
      },
      hide: function () { tip.hidden = true; }
    };
  }

  function axes(svg, P, max, ticks) {
    for (var i = 0; i <= ticks; i++) {
      var v = max * i / ticks;
      var y = P.y(v);
      el('line', { x1: P.left, x2: P.right, y1: y, y2: y, stroke: C.grid, 'stroke-width': 1 }, svg);
      var t = el('text', { x: P.left - 10, y: y + 4, 'text-anchor': 'end', class: 'chart-axis' }, svg);
      t.textContent = fmt(v);
    }
  }

  function table(target, rows, colName, unit) {
    if (!target) return;
    var html = '<table class="dash-table"><thead><tr><th scope="col">' + colName + '</th><th scope="col">' + unit + '</th></tr></thead><tbody>';
    rows.forEach(function (r) { html += '<tr><td>' + r.label + '</td><td>' + fmt(r.value) + '</td></tr>'; });
    target.innerHTML = html + '</tbody></table>';
  }

  var W = 560, H = 280;
  function fit(box) {            // draw at the real width so text stays readable
    box.innerHTML = '';
    W = Math.round(Math.min(640, Math.max(300, box.clientWidth || 560)));
    H = W < 420 ? 240 : 280;
  }

  /* ---------- column chart: miles per month ---------- */
  function columnChart(box, rows, unit) {
    fit(box);
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': box.getAttribute('data-label') });
    box.appendChild(svg);
    var max = niceMax(Math.max.apply(null, rows.map(function (r) { return r.value; })) * 1.1);
    var P = { left: 44, right: W - 12, top: 22, bottom: H - 34 };
    P.y = function (v) { return P.bottom - (v / max) * (P.bottom - P.top); };
    axes(svg, P, max, 4);

    var band = (P.right - P.left) / rows.length;
    var bw = Math.min(24, band * 0.5);
    var peak = rows.reduce(function (a, r, i) { return r.value > rows[a].value ? i : a; }, 0);
    var tip = tooltip(box);

    rows.forEach(function (r, i) {
      var cx = P.left + band * (i + 0.5);
      var x = cx - bw / 2, y = P.y(r.value), h = P.bottom - y, rr = Math.min(4, h);
      // 4px rounded data-end, square at the baseline
      el('path', {
        d: 'M' + x + ',' + P.bottom + 'V' + (y + rr) + 'Q' + x + ',' + y + ' ' + (x + rr) + ',' + y +
           'H' + (x + bw - rr) + 'Q' + (x + bw) + ',' + y + ' ' + (x + bw) + ',' + (y + rr) + 'V' + P.bottom + 'Z',
        fill: C.mark
      }, svg);
      var lab = el('text', { x: cx, y: P.bottom + 22, 'text-anchor': 'middle', class: 'chart-axis' }, svg);
      lab.textContent = r.label;
      if (i === rows.length - 1 || i === peak) {       // label selectively: latest + peak
        var v = el('text', { x: cx, y: y - 8, 'text-anchor': 'middle', class: 'chart-value' }, svg);
        v.textContent = fmt(r.value);
      }
      // hit target: the whole band, focusable
      var hit = el('rect', { x: P.left + band * i, y: P.top, width: band, height: P.bottom - P.top, fill: 'transparent',
        tabindex: 0, 'aria-label': r.label + ': ' + fmt(r.value) + ' ' + unit }, svg);
      function show() {
        var s = box.clientWidth / W;
        tip.show('<strong>' + r.label + '</strong>' + fmt(r.value) + ' ' + unit, cx * s, y * s);
      }
      hit.addEventListener('mouseenter', show);
      hit.addEventListener('focus', show);
      hit.addEventListener('mouseleave', tip.hide);
      hit.addEventListener('blur', tip.hide);
    });
  }

  /* ---------- line chart: coffee per week ---------- */
  function lineChart(box, rows, unit) {
    fit(box);
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': box.getAttribute('data-label') });
    box.appendChild(svg);
    var max = niceMax(Math.max.apply(null, rows.map(function (r) { return r.value; })) * 1.15);
    var P = { left: 44, right: W - 36, top: 22, bottom: H - 34 };
    P.y = function (v) { return P.bottom - (v / max) * (P.bottom - P.top); };
    axes(svg, P, max, 4);
    var step = (P.right - P.left) / (rows.length - 1);
    var pts = rows.map(function (r, i) { return [P.left + step * i, P.y(r.value)]; });
    var line = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0] + ',' + p[1]; }).join('');

    el('path', { d: line + 'L' + P.right + ',' + P.bottom + 'L' + P.left + ',' + P.bottom + 'Z', fill: C.mark, 'fill-opacity': 0.1 }, svg);
    el('path', { d: line, fill: 'none', stroke: C.mark, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);

    rows.forEach(function (r, i) {
      if ((W < 420 ? i % 3 : i % 2) && i !== rows.length - 1) return;   // thin out x labels
      var t = el('text', { x: pts[i][0], y: P.bottom + 22, 'text-anchor': 'middle', class: 'chart-axis' }, svg);
      t.textContent = r.label;
    });
    var last = pts[pts.length - 1];
    el('circle', { cx: last[0], cy: last[1], r: 4, fill: C.mark, stroke: C.surface, 'stroke-width': 2 }, svg);
    var endLab = el('text', { x: last[0], y: last[1] - 12, 'text-anchor': 'middle', class: 'chart-value' }, svg);
    endLab.textContent = fmt(rows[rows.length - 1].value);

    // crosshair + tooltip
    var cross = el('line', { y1: P.top, y2: P.bottom, stroke: C.text, 'stroke-width': 1, visibility: 'hidden' }, svg);
    var dot = el('circle', { r: 5, fill: C.mark, stroke: C.surface, 'stroke-width': 2, visibility: 'hidden' }, svg);
    var hit = el('rect', { x: P.left - step / 2, y: P.top, width: P.right - P.left + step, height: P.bottom - P.top,
      fill: 'transparent', tabindex: 0, 'aria-label': 'Weekly values; use arrow keys to step through weeks' }, svg);
    var tip = tooltip(box), cur = rows.length - 1;
    function show(i) {
      cur = i;
      var p = pts[i], s = box.clientWidth / W;
      cross.setAttribute('x1', p[0]); cross.setAttribute('x2', p[0]); cross.setAttribute('visibility', 'visible');
      dot.setAttribute('cx', p[0]); dot.setAttribute('cy', p[1]); dot.setAttribute('visibility', 'visible');
      tip.show('<strong>Week of ' + rows[i].label + '</strong>' + fmt(rows[i].value) + ' ' + unit, p[0] * s, p[1] * s);
    }
    function hide() { cross.setAttribute('visibility', 'hidden'); dot.setAttribute('visibility', 'hidden'); tip.hide(); }
    hit.addEventListener('mousemove', function (e) {
      var r = svg.getBoundingClientRect();
      var x = (e.clientX - r.left) * W / r.width;
      show(Math.max(0, Math.min(rows.length - 1, Math.round((x - P.left) / step))));
    });
    hit.addEventListener('mouseleave', hide);
    hit.addEventListener('focus', function () { show(cur); });
    hit.addEventListener('blur', hide);
    hit.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { show(Math.min(rows.length - 1, cur + 1)); e.preventDefault(); }
      if (e.key === 'ArrowLeft')  { show(Math.max(0, cur - 1)); e.preventDefault(); }
    });
  }

  var miles = $('[data-chart="miles"]'), coffee = $('[data-chart="coffee"]');
  function drawCharts() {
    if (miles) columnChart(miles, D.milesByMonth, 'miles');
    if (coffee) lineChart(coffee, D.coffeeByWeek, 'cups');
  }
  drawCharts();
  table($('[data-table="miles"]'), D.milesByMonth, 'Month', 'Miles');
  table($('[data-table="coffee"]'), D.coffeeByWeek, 'Week of', 'Cups');
  var lastW = window.innerWidth, timer;
  window.addEventListener('resize', function () {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    clearTimeout(timer);
    timer = setTimeout(drawCharts, 150);
  });

  /* ---------- optional Power BI embed ---------- */
  var pbi = $('[data-powerbi]');
  if (pbi && D.powerBiEmbedUrl) {
    pbi.querySelector('iframe').src = D.powerBiEmbedUrl;
    pbi.hidden = false;
  }
})();
