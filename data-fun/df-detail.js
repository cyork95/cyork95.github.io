/* DFD: hand-rolled SVG chart helpers for Data Fun detail pages. No dependencies,
   no network. All rendering is same-page SVG built from same-site JSON. */
(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  var TEAL = '#00D4AA';

  function fmt(n, digits) {
    if (n == null || isNaN(n)) return '—';
    var d = digits == null ? (Math.abs(n) < 10 && n % 1 !== 0 ? 2 : 0) : digits;
    return Number(n).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: 0 });
  }

  function shortMoney(n) {
    if (n == null || isNaN(n)) return '—';
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(1) + 'B';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e3) return '$' + (n / 1e3).toFixed(0) + 'K';
    return '$' + n;
  }

  function money(n) {
    if (n == null || isNaN(n)) return '—';
    return '$' + Number(n).toLocaleString('en-US');
  }

  function el(name, attrs, text) {
    var n = document.createElementNS(NS, name);
    if (attrs) {
      for (var k in attrs) {
        if (k === 'class') n.setAttribute('class', attrs[k]);
        else n.setAttribute(k, attrs[k]);
      }
    }
    if (text != null) n.textContent = text;
    return n;
  }

  function htmlEl(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function clear(mount) {
    while (mount.firstChild) mount.removeChild(mount.firstChild);
  }

  function activate(g, label, onPick) {
    g.setAttribute('tabindex', '0');
    g.setAttribute('role', 'button');
    g.setAttribute('aria-label', label);
    g.addEventListener('click', onPick);
    g.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        onPick();
      }
    });
  }

  function frame(mount, W, H, pad) {
    clear(mount);
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'dfd-svg', role: 'img' });
    mount.appendChild(svg);
    return { svg: svg, iw: W - pad.l - pad.r, ih: H - pad.t - pad.b, pad: pad };
  }

  function gridLines(svg, pad, W, H, ticks, yOf) {
    ticks.forEach(function (t) {
      var y = yOf(t);
      svg.appendChild(el('line', { x1: pad.l, x2: W - pad.r, y1: y, y2: y, class: 'dfd-grid' }));
    });
  }

  /* Vertical bars. items: [{label, value, title, cls}]. opts: {unit, onSelect, selected, secondary} */
  function barV(mount, items, opts) {
    opts = opts || {};
    var W = 640, H = 360, pad = { l: 52, r: opts.secondary ? 44 : 12, t: 12, b: 56 };
    var f = frame(mount, W, H, pad);
    var vals = items.map(function (d) { return d.value; }).concat([0]);
    var lo = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
    if (max <= lo) max = lo + 1;
    var yOf = function (v) { return pad.t + f.ih * (1 - (v - lo) / (max - lo)); };
    var step = f.iw / items.length;
    var bw = Math.min(44, step * 0.66);
    gridLines(f.svg, pad, W, H, [lo, (lo + max) / 2, max], yOf);
    f.svg.appendChild(el('text', { x: pad.l - 6, y: yOf(max) + 4, 'text-anchor': 'end' }, fmt(max)));
    f.svg.appendChild(el('text', { x: pad.l - 6, y: yOf((lo + max) / 2) + 4, 'text-anchor': 'end' }, fmt((lo + max) / 2)));
    var y0 = yOf(0);
    f.svg.appendChild(el('line', { x1: pad.l, x2: W - pad.r, y1: y0, y2: y0, class: 'dfd-axis' }));
    items.forEach(function (d, i) {
      var cx = pad.l + step * (i + 0.5);
      var g = el('g', { class: 'dfd-bar' + (d.cls ? ' dfd-bar--alt' : '') + (opts.selected === i ? ' dfd-bar--sel' : '') });
      var top = Math.min(yOf(d.value), y0), bot = Math.max(yOf(d.value), y0);
      g.appendChild(el('rect', {
        x: cx - bw / 2, y: top, width: bw, height: Math.max(1, bot - top)
      }));
      f.svg.appendChild(g);
      var lab = el('text', { x: cx, y: H - 8, 'text-anchor': 'middle' }, d.label);
      if (items.length > 14) lab.setAttribute('transform', 'rotate(-35 ' + cx + ' ' + (H - 8) + ')');
      f.svg.appendChild(lab);
      var info = d.label + ': ' + fmt(d.value) + (opts.unit ? ' ' + opts.unit : '') + (d.title ? '. ' + d.title : '');
      activate(g, info, function () { opts.onSelect(i); });
    });
    if (opts.secondary) {
      var secondary = opts.secondary;
      var overlay = el('g', { 'pointer-events': 'none' });
      var points = secondary.values.map(function (value, i) {
        return [pad.l + step * (i + 0.5), pad.t + f.ih * (1 - value / secondary.max)];
      });
      var line = points.map(function (p) { return p.join(','); }).join(' ');
      items.forEach(function (item, i) {
        overlay.appendChild(el('text', {
          x: points[i][0], y: yOf(item.value) + 16, 'text-anchor': 'middle',
          style: 'fill: #0D1117; font-weight: 700'
        }, fmt(item.value)));
      });
      overlay.appendChild(el('polyline', { points: line, fill: 'none', stroke: '#E6EDF3', 'stroke-width': 2.5 }));
      points.forEach(function (p, i) {
        overlay.appendChild(el('circle', { cx: p[0], cy: p[1], r: 4, fill: '#E6EDF3' }));
        overlay.appendChild(el('text', {
          x: p[0], y: p[1] - 10, 'text-anchor': 'middle',
          stroke: '#1C2128', 'stroke-width': 3, 'paint-order': 'stroke'
        }, secondary.values[i].toFixed(1)));
      });
      var right = W - pad.r;
      overlay.appendChild(el('line', { x1: right, x2: right, y1: pad.t, y2: y0, class: 'dfd-axis' }));
      [0, secondary.max / 2, secondary.max].forEach(function (value) {
        overlay.appendChild(el('text', { x: right + 6, y: pad.t + f.ih * (1 - value / secondary.max) + 4 }, value));
      });
      f.svg.appendChild(overlay);
    }
    return f.svg;
  }

  /* Horizontal bars. items: [{label, value, title, cls}]. */
  function barH(mount, items, opts) {
    opts = opts || {};
    var rowH = 30;
    var W = 640, H = Math.max(120, items.length * rowH + 70), pad = { l: 150, r: 16, t: 10, b: 34 };
    var f = frame(mount, W, H, pad);
    var vals = items.map(function (d) { return d.value; }).concat([0]);
    var lo = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
    if (max <= lo) max = lo + 1;
    var xOf = function (v) { return pad.l + f.iw * ((v - lo) / (max - lo)); };
    var x0 = xOf(0);
    f.svg.appendChild(el('line', { x1: x0, x2: x0, y1: pad.t - 4, y2: pad.t + items.length * rowH, class: 'dfd-axis' }));
    items.forEach(function (d, i) {
      var y = pad.t + i * rowH;
      var g = el('g', { class: 'dfd-bar' + (d.cls ? ' dfd-bar--alt' : '') + (opts.selected === i ? ' dfd-bar--sel' : '') });
      var l = Math.min(xOf(d.value), x0), r = Math.max(xOf(d.value), x0);
      g.appendChild(el('rect', { x: l, y: y, width: Math.max(1, r - l), height: rowH - 8 }));
      f.svg.appendChild(g);
      f.svg.appendChild(el('text', { x: pad.l - 8, y: y + 15, 'text-anchor': 'end' }, d.label));
      f.svg.appendChild(el('text', { x: xOf(d.value) + 6, y: y + 15 }, fmt(d.value) + (opts.unit ? ' ' + opts.unit : '')));
      activate(g, d.label + ': ' + fmt(d.value) + (opts.unit ? ' ' + opts.unit : ''), function () { opts.onSelect(i); });
    });
    return f.svg;
  }

  /* Line chart. series: [{x (label), y}]. */
  function line(mount, series, opts) {
    opts = opts || {};
    var W = 640, H = 320, pad = { l: 52, r: 16, t: 14, b: 44 };
    var f = frame(mount, W, H, pad);
    var ys = series.map(function (p) { return p.y; });
    var lo = Math.min.apply(null, ys), hi = Math.max.apply(null, ys);
    if (hi === lo) { hi = lo + 1; lo = lo - 1; }
    var span = hi - lo;
    lo -= span * 0.1; hi += span * 0.1;
    var xOf = function (i) { return pad.l + f.iw * (series.length === 1 ? 0.5 : i / (series.length - 1)); };
    var yOf = function (v) { return pad.t + f.ih * (1 - (v - lo) / (hi - lo)); };
    gridLines(f.svg, pad, W, H, [lo, (lo + hi) / 2, hi], yOf);
    var d = series.map(function (p, i) { return (i ? 'L' : 'M') + xOf(i).toFixed(1) + ' ' + yOf(p.y).toFixed(1); }).join(' ');
    f.svg.appendChild(el('path', { d: d, class: 'dfd-line' }));
    series.forEach(function (p, i) {
      var c = el('circle', { cx: xOf(i), cy: yOf(p.y), r: 5, class: 'dfd-dot' });
      f.svg.appendChild(c);
      var t = el('title', {}, p.x + ': ' + fmt(p.y, opts.digits == null ? 2 : opts.digits) + (opts.unit ? ' ' + opts.unit : ''));
      c.appendChild(t);
      f.svg.appendChild(el('text', { x: xOf(i), y: H - 10, 'text-anchor': 'middle' }, String(p.x).slice(2)));
    });
    f.svg.appendChild(el('text', { x: pad.l - 6, y: yOf(hi) + 4, 'text-anchor': 'end' }, fmt(hi, 1)));
    f.svg.appendChild(el('text', { x: pad.l - 6, y: yOf(lo) + 4, 'text-anchor': 'end' }, fmt(lo, 1)));
    return f.svg;
  }

  /* Scatter. pts: [{x, y, label, sub}]. opts: {logX, logY, xFmt, yFmt, onPick, selected, diag} */
  function scatter(mount, pts, opts) {
    opts = opts || {};
    var W = 640, H = 440, pad = { l: 64, r: 16, t: 14, b: 48 };
    var f = frame(mount, W, H, pad);
    var l10 = function (v) { return Math.log(v) / Math.LN10; };
    var xs = pts.map(function (p) { return opts.logX ? l10(p.x) : p.x; });
    var ys = pts.map(function (p) { return opts.logY ? l10(p.y) : p.y; });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs);
    var y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    if (x1 === x0) x1 = x0 + 1;
    if (y1 === y0) y1 = y0 + 1;
    var xOf = function (v) { return pad.l + f.iw * (v - x0) / (x1 - x0); };
    var yOf = function (v) { return pad.t + f.ih * (1 - (v - y0) / (y1 - y0)); };
    var invX = function (px) { var t = (px - pad.l) / f.iw; return opts.logX ? Math.pow(10, x0 + t * (x1 - x0)) : x0 + t * (x1 - x0); };
    var invY = function (py) { var t = 1 - (py - pad.t) / f.ih; return opts.logY ? Math.pow(10, y0 + t * (y1 - y0)) : y0 + t * (y1 - y0); };
    [0, 0.5, 1].forEach(function (t) {
      var xv = x0 + t * (x1 - x0), yv = y0 + t * (y1 - y0);
      var X = pad.l + f.iw * t, Y = pad.t + f.ih * (1 - t);
      f.svg.appendChild(el('line', { x1: X, x2: X, y1: pad.t, y2: pad.t + f.ih, class: 'dfd-grid' }));
      f.svg.appendChild(el('line', { x1: pad.l, x2: pad.l + f.iw, y1: Y, y2: Y, class: 'dfd-grid' }));
      f.svg.appendChild(el('text', { x: X, y: H - 26, 'text-anchor': 'middle' }, (opts.xFmt || fmt)(invX(X))));
      f.svg.appendChild(el('text', { x: pad.l - 6, y: Y + 4, 'text-anchor': 'end' }, (opts.yFmt || fmt)(invY(Y))));
    });
    if (opts.diag) {
      var lo = Math.max(x0, y0), hi2 = Math.min(x1, y1);
      f.svg.appendChild(el('line', { x1: xOf(lo), x2: xOf(hi2), y1: yOf(lo), y2: yOf(hi2), class: 'dfd-diag' }));
    }
    f.svg.appendChild(el('text', { x: pad.l + f.iw / 2, y: H - 6, 'text-anchor': 'middle' }, opts.xLabel || ''));
    pts.forEach(function (p, i) {
      var c = el('circle', {
        cx: xOf(opts.logX ? l10(p.x) : p.x), cy: yOf(opts.logY ? l10(p.y) : p.y),
        r: 4, class: 'dfd-pt' + (opts.selected === i ? ' dfd-pt--sel' : '')
      });
      f.svg.appendChild(c);
      activate(c, p.label + '. ' + (p.sub || ''), function () { opts.onPick(i); });
    });
    return f.svg;
  }

  function panel(mount, title, rows) {
    clear(mount);
    return panelAppend(mount, title, rows);
  }

  function panelAppend(mount, title, rows) {
    var box = htmlEl('div', 'dfd-panel');
    box.appendChild(htmlEl('h3', null, title));
    var dl = document.createElement('dl');
    rows.forEach(function (r) {
      var dt = document.createElement('dt');
      dt.textContent = r[0];
      var dd = document.createElement('dd');
      dd.textContent = r[1];
      dl.appendChild(dt);
      dl.appendChild(dd);
    });
    box.appendChild(dl);
    mount.appendChild(box);
    return box;
  }

  function note(mount, text) {
    var p = htmlEl('p', 'dfd-note', text);
    mount.appendChild(p);
    return p;
  }

  function selectCtl(mount, labelText, options, onChange, id) {
    var wrap = htmlEl('div', null);
    var lab = htmlEl('label', null, labelText + ' ');
    var sel = document.createElement('select');
    sel.className = 'dfd-select';
    if (id) { sel.id = id; lab.setAttribute('for', id); }
    options.forEach(function (o) {
      var op = document.createElement('option');
      op.value = o.value;
      op.textContent = o.text;
      sel.appendChild(op);
    });
    sel.addEventListener('change', function () { onChange(sel.value); });
    lab.appendChild(sel);
    wrap.appendChild(lab);
    mount.appendChild(wrap);
    return { el: sel, set: function (v) { sel.value = v; } };
  }

  function resetBtn(mount, text, onClick) {
    var b = htmlEl('button', 'dfd-btn', text || 'Reset');
    b.type = 'button';
    b.addEventListener('click', onClick);
    mount.appendChild(b);
    return b;
  }

  window.DFD = {
    fmt: fmt, money: money, shortMoney: shortMoney,
    barV: barV, barH: barH, line: line, scatter: scatter,
    panel: panel, panelAppend: panelAppend, note: note, select: selectCtl, reset: resetBtn, clear: clear
  };
})();
