/* Draggable stickers.
   Each sticker in .sticker-layer has defaults:
     data-dx  horizontal offset (px) of the sticker's centre from the page centre line
     data-y   vertical position as a fraction of the page height (0–1)
     data-w   width in px, data-r rotation in degrees
   Positions are stored the same way, so they survive window resizes and
   roughly follow the content on narrow screens. Each visitor's arrangement
   is saved in their own browser (localStorage). */
(function () {
  var layer = document.querySelector('.sticker-layer');
  if (!layer) return;

  var KEY = 'stickers:' + (layer.getAttribute('data-page') || location.pathname);
  var stickers = Array.prototype.slice.call(layer.querySelectorAll('.sticker'));
  var saved = load();
  var zTop = 10;

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
  }
  function store() {
    try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) { /* storage unavailable */ }
  }

  function pageWidth() { return document.documentElement.clientWidth; }
  // measure the page without the stickers, so a sticker near the bottom
  // can never make the page taller (which would push it further down)
  function pageHeight() {
    layer.style.display = 'none';
    var h = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
    layer.style.display = '';
    layer.style.height = h + 'px';
    return h;
  }
  function scale() { return pageWidth() < 700 ? 0.62 : 1; }

  function state(el, i) {
    var s = saved[i];
    return {
      dx: s ? s.dx : parseFloat(el.getAttribute('data-dx')),
      y:  s ? s.y  : parseFloat(el.getAttribute('data-y')),
      r:  parseFloat(el.getAttribute('data-r') || 0)
    };
  }

  function place() {
    var W = pageWidth(), H = pageHeight(), k = scale();
    stickers.forEach(function (el, i) {
      var st = state(el, i);
      var w = parseFloat(el.getAttribute('data-w')) * k;
      // on small screens pull horizontal offsets in so stickers stay on screen
      var dx = st.dx * (W < 1100 ? Math.min(1, W / 1100) : 1);
      var left = Math.min(Math.max(W / 2 + dx - w / 2, 2), W - w - 2);
      el.style.width = w + 'px';
      el.style.left = left + 'px';
      var h = w * (el.naturalHeight / el.naturalWidth || 1);
      el.style.top = Math.min(st.y * H, H - h - 4) + 'px';
      el.style.setProperty('--rot', st.r + 'deg');
    });
    layer.classList.add('is-ready');
  }

  stickers.forEach(function (el, i) {
    var startX, startY, origLeft, origTop;

    el.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      startX = e.pageX; startY = e.pageY;
      origLeft = parseFloat(el.style.left); origTop = parseFloat(el.style.top);
      el.style.zIndex = ++zTop;
      el.classList.add('is-dragging');
    });

    el.addEventListener('pointermove', function (e) {
      if (!el.classList.contains('is-dragging')) return;
      var W = pageWidth(), w = el.offsetWidth;
      var left = Math.min(Math.max(origLeft + e.pageX - startX, 0), W - w);
      var top = Math.min(Math.max(origTop + e.pageY - startY, 0), layer.offsetHeight - el.offsetHeight);
      el.style.left = left + 'px';
      el.style.top = top + 'px';
    });

    function drop() {
      if (!el.classList.contains('is-dragging')) return;
      el.classList.remove('is-dragging');
      var W = pageWidth(), H = layer.offsetHeight, w = el.offsetWidth, k = scale();
      var dxScaled = parseFloat(el.style.left) + w / 2 - W / 2;
      var shrink = W < 1100 ? Math.min(1, W / 1100) : 1;
      saved[i] = { dx: dxScaled / shrink, y: parseFloat(el.style.top) / H };
      store();
      if (reset) reset.hidden = false;
    }
    el.addEventListener('pointerup', drop);
    el.addEventListener('pointercancel', drop);
    el.addEventListener('dragstart', function (e) { e.preventDefault(); });
  });

  var reset = document.querySelector('[data-stickers-reset]');
  if (reset) {
    reset.hidden = Object.keys(saved).length === 0;
    reset.addEventListener('click', function () {
      saved = {};
      try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
      place();
      reset.hidden = true;
    });
  }

  var raf;
  function schedule() { cancelAnimationFrame(raf); raf = requestAnimationFrame(place); }
  window.addEventListener('resize', schedule);
  window.addEventListener('load', schedule);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
  // re-place when content height changes (e.g. switching research tabs)
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(document.querySelector('main') || document.body);
  stickers.forEach(function (el) { if (!el.complete) el.addEventListener('load', schedule); });
  place();
})();
