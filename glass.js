/* Liquid Glass — chování sdílené intranetem i veřejným webem:
   • odlesk pod kurzorem: každý prvek .g-lit / .g-glass dostane polohu kurzoru
     ve svých souřadnicích (--mx/--my), takže se rozsvítí i okraje prvků poblíž;
     tlačítka (.g-lean) se lehce nakloní za kurzorem;
   • EKG za sklem: prvek s [data-g-ecg] dostane křivku s přejíždějícím bodem;
   • přepínač vzhledu: tlačítka [data-look-set] přepnou variantu (look.js). */
(function () {
  'use strict';
  // the glass pieces plus the shared intranet components that react to the pointer
  var LIT = '.g-lit, .g-glass, .g-glass-strong, .g-rim, .btn, .admin-subtab';
  var calm = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var px = -9999, py = -9999, frame = 0;

  function paint() {
    frame = 0;
    var items = document.querySelectorAll(LIT);
    var height = window.innerHeight;
    for (var i = 0; i < items.length; i++) {
      var el = items[i];
      var r = el.getBoundingClientRect();
      if (!r.width || r.bottom < -300 || r.top > height + 300) continue;
      el.style.setProperty('--mx', (px - r.left) + 'px');
      el.style.setProperty('--my', (py - r.top) + 'px');
      if (!calm.matches && el.classList.contains('g-lean')) {
        var inside = px >= r.left && px <= r.right && py >= r.top && py <= r.bottom;
        el.style.setProperty('--tx', inside ? (((px - r.left) / r.width - 0.5) * 6) + 'px' : '0px');
        el.style.setProperty('--ty', inside ? (((py - r.top) / r.height - 0.5) * 4) + 'px' : '0px');
      }
    }
  }
  function queue() { if (!frame && !document.documentElement.classList.contains('g-lite')) frame = requestAnimationFrame(paint); }
  // touch screens have no pointer to follow
  if (!window.matchMedia || window.matchMedia('(hover: hover)').matches) {
    window.addEventListener('pointermove', function (e) { px = e.clientX; py = e.clientY; queue(); }, { passive: true });
    window.addEventListener('scroll', queue, { passive: true, capture: true });
    document.addEventListener('pointerleave', function () { px = py = -9999; queue(); });
  }

  // ---------- EKG ----------
  var NS = 'http://www.w3.org/2000/svg';
  function beat(x) { return [[x, 70], [x + 60, 70], [x + 72, 64], [x + 84, 70], [x + 104, 70], [x + 112, 77], [x + 122, 12], [x + 132, 100], [x + 140, 70], [x + 170, 70], [x + 186, 58], [x + 204, 70], [x + 240, 70]]; }
  // one beat every ~240 px, so a phone gets a calm trace instead of a squeezed one
  function drawEcg(host) {
    if (host.querySelector('svg')) return;
    host.classList.add('g-ecg');
    host.setAttribute('aria-hidden', 'true');
    var beats = Math.max(2, Math.min(8, Math.round((host.clientWidth || 1440) / 240)));
    var points = [];
    for (var b = 0; b < beats; b++) points = points.concat(beat(b * 240));
    var text = points.map(function (p) { return p[0] + ',' + p[1]; }).join(' ');
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + (beats * 240) + ' 120');
    svg.setAttribute('preserveAspectRatio', 'none');
    ['g-ecg-base', 'g-ecg-trace'].forEach(function (cls) {
      var line = document.createElementNS(NS, 'polyline');
      line.setAttribute('class', cls);
      line.setAttribute('points', text);
      if (cls === 'g-ecg-trace') line.setAttribute('pathLength', '2600');
      svg.appendChild(line);
    });
    host.appendChild(svg);
  }
  function drawAll(root) {
    var hosts = (root || document).querySelectorAll('[data-g-ecg]');
    for (var i = 0; i < hosts.length; i++) drawEcg(hosts[i]);
  }

  // ---------- úsporný režim: is the browser keeping up? ----------
  // a few seconds after the page loads (while it is visible), count frames that take too long;
  // when a third of them are slow, switch to the lite effects and remember it for next time
  function measure() {
    if (!window.emsEffects || window.emsEffects.choice() !== 'auto' || window.emsEffects.lite()) return;
    if (document.visibilityState !== 'visible') { document.addEventListener('visibilitychange', measure, { once: true }); return; }
    var last = 0; var frames = 0; var slow = 0; var start = 0;
    function tick(t) {
      if (document.visibilityState !== 'visible') return; // hidden mid-way: try again next load
      if (!start) start = t;
      if (last) { frames += 1; if (t - last > 34) slow += 1; }
      last = t;
      if (t - start < 3000) { requestAnimationFrame(tick); return; }
      if (frames >= 20 && slow / frames > 0.33) window.emsEffects.autoLite();
      else if (frames < 20) window.emsEffects.autoLite(); // under ~7 fps on average
    }
    setTimeout(function () { requestAnimationFrame(tick); }, 1500);
  }
  if (document.readyState === 'complete') measure(); else window.addEventListener('load', measure);

  function syncEffects() {
    var choice = window.emsEffects ? window.emsEffects.choice() : 'auto';
    var buttons = document.querySelectorAll('[data-effects-set]');
    for (var i = 0; i < buttons.length; i++) buttons[i].setAttribute('aria-pressed', String(buttons[i].getAttribute('data-effects-set') === choice));
  }
  document.addEventListener('click', function (event) {
    var button = event.target.closest && event.target.closest('[data-effects-set]');
    if (!button || !window.emsEffects) return;
    event.preventDefault();
    window.emsEffects.set(button.getAttribute('data-effects-set'));
  });
  document.addEventListener('ems-effects', syncEffects);

  // ---------- přepínač vzhledu ----------
  function syncPickers() {
    var choice = window.emsLook ? window.emsLook.choice() : 'auto';
    var buttons = document.querySelectorAll('[data-look-set]');
    for (var i = 0; i < buttons.length; i++) buttons[i].setAttribute('aria-pressed', String(buttons[i].getAttribute('data-look-set') === choice));
  }
  document.addEventListener('click', function (event) {
    var button = event.target.closest && event.target.closest('[data-look-set]');
    if (!button || !window.emsLook) return;
    event.preventDefault();
    window.emsLook.set(button.getAttribute('data-look-set'));
  });
  document.addEventListener('ems-look', syncPickers);

  window.emsGlass = { refresh: queue, drawEcg: drawAll, syncPickers: syncPickers };
  function init() { drawAll(); syncPickers(); syncEffects(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
