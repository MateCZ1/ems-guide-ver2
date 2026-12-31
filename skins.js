/* Motivy intranetu: volba v menu avataru (uložená k účtu přes /api/look), panel služby na Domů,
   EKG linka a pohyblivá pozadí. Vzhled je ve skins.css. Loaded in <head> after look.js. */
(function () {
  'use strict';
  var root = document.documentElement;
  var KEY = 'ems-skin'; // copy of the account's choice, so the page paints in it right away
  var picked = false;
  // [name, light/dark base for the older styles, swatch]
  var SKINS = {
    day: ['Den', 'a', 'linear-gradient(135deg,#070b24 45%,#fff 45%,#fff 75%,#1b34d6 75%)'],
    night: ['Noční výjezd', 'c', 'linear-gradient(135deg,#0a84ff,#070b14 50%,#ff3b30)'],
    coast: ['Pobřeží', 'a', 'url(/assets/web/sanitka.jpg) 80% 40%/cover'],
    theatre: ['Operační sál', 'c', 'url(/assets/web/anestezie.jpg) center/cover'],
    plain: ['Čistý', 'a', 'linear-gradient(#111,#111) center/70% 2px no-repeat,#fff'],
    plaindark: ['Čistý tmavý', 'c', 'linear-gradient(#eee,#eee) center/70% 2px no-repeat,#0e0e0f']
  };
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');

  function stored() { try { var v = localStorage.getItem(KEY); return SKINS[v] ? v : null; } catch (e) { return null; } }
  function remember(id) { try { localStorage.setItem(KEY, id); } catch (error) { /* this view only */ } }
  function save(id) { fetch('/api/look', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ look: id }) }).catch(function () {}); }
  function current() { return root.getAttribute('data-skin'); }
  function wear(id) {
    root.setAttribute('data-skin', id);
    var look = SKINS[id][1];
    root.setAttribute('data-look', look);
    root.setAttribute('data-theme', look === 'a' ? 'light' : 'dark');
  }
  // someone who had a light look gets Den, everyone else Noční výjezd
  wear(stored() || (root.getAttribute('data-look') === 'a' ? 'day' : 'night'));
  // look.js (system theme, or the look saved on the server) must not undo the theme's base
  document.addEventListener('ems-look', function () { wear(current()); });

  // ---------- EKG ----------
  var BEAT = [[-46, 8, 7], [-10, 3, -6], [0, 3.5, 44], [10, 3, -16], [56, 14, 13]];
  function wave(x, every, bumps) {
    var at = ((x % every) + every) % every - every / 2;
    return bumps.reduce(function (v, b) {
      return v + b[2] * [-every, 0, every].reduce(function (n, k) { return n + Math.exp(-Math.pow((at - b[0] + k) / b[1], 2) / 2); }, 0);
    }, 0);
  }
  function line(w, base, scale, every, bumps) {
    var d = '';
    for (var x = 0; x <= w + 1; x += 2) d += (x ? 'L' : 'M') + x + ' ' + (base - scale * wave(x, every, bumps)).toFixed(1);
    return d;
  }
  function onDuty() { return root.hasAttribute('data-on'); } // set by app.js
  function heart(force) {
    var box = [].find.call(document.querySelectorAll('#homeTodayBody .ecg, #deptHomeBody .ecg'), function (e) { return e.clientWidth; });
    if (!box) return;
    var skin = current(), on = onDuty();
    var w = Math.round(box.clientWidth);
    if (!w) return;
    var key = [skin, on, w].join();
    if (!force && box.dataset.skinKey === key) return;
    box.dataset.skinKey = key;
    var theatre = skin === 'theatre' && on;
    var h = theatre ? 150 : skin === 'coast' ? 104 : on ? 90 : 46;
    var base = skin === 'coast' ? 40 : on ? h * 0.68 : h / 2, k = on ? 1 : 0;
    var cls = 'sweep', body = '', labels = '';
    var trace = function (d, style) { return '<path class="trace"' + (style ? ' style="' + style + '"' : '') + ' d="' + d + '"/>'; };
    if (theatre) { // three channels, as on the anaesthetist's monitor
      [['#6dff9c', 'EKG', line(w, 36, 0.6, 200, BEAT)], ['#7fe4ff', 'SpO₂', line(w, 90, 1, 200, [[-20, 12, 20], [18, 22, 9]])], ['#ffd76a', 'DECH', line(w, 128, 1, 420, [[0, 70, 14]])]].forEach(function (row, i) {
        body += trace(row[2], 'stroke:' + row[0] + ';stroke-width:2');
        labels += '<span class="label" style="top:' + (10 + i * 52) + 'px;color:' + row[0] + '">' + row[1] + '</span>';
      });
    } else if (skin === 'coast') { // rolls past instead of being redrawn
      cls = 'flow';
      body = '<defs><linearGradient id="sunset" gradientUnits="userSpaceOnUse" x1="0" x2="' + w + '" y1="0" y2="0" spreadMethod="reflect"><stop stop-color="#ffd9a8"/><stop offset=".5" stop-color="#ff8b6b"/><stop offset="1" stop-color="#ffd9a8"/></linearGradient></defs>'
        + trace(line(w + 300, base, k, 300, [[-60, 16, 7], [0, 7, 34], [18, 8, -9], [80, 24, 13]]));
    } else {
      body = trace(line(w, base, k, 240, BEAT));
    }
    box.style.height = h + 'px';
    box.innerHTML = '<svg class="' + cls + '" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none">' + body + '</svg>' + labels;
  }

  // ---------- horní lišta: datum a kde právě jsem ----------
  function where() {
    var box = document.querySelector('.topbar .where');
    if (!box) return;
    var active = document.querySelector('#mainNav .nav-link.active, #mainNav .nav-sublink.active');
    var sec = active && active.closest('.sec');
    var home = !location.hash || location.hash === '#home';
    // the menu item names the page; some pages leave the previous tab title behind
    var own = active && active.getAttribute('href') === location.hash && active.firstChild.textContent.trim();
    var page = home ? 'Přehled' : own || document.title.split(' · ')[0];
    var group = home ? 'Domů' : (sec && sec.dataset.title) || '';
    var path = group && group !== page ? group + ' / ' + page : page;
    var date = new Date().toLocaleDateString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'long' });
    if (box.firstChild.textContent !== date) box.firstChild.textContent = date;
    if (box.lastChild.textContent !== path) box.lastChild.textContent = path;
  }

  // ---------- pozadí: déšť ----------
  var sky, ink, frame = 0;
  var drops = [];
  for (var i = 0; i < 150; i++) drops.push([Math.random(), Math.random(), Math.random()]);
  function weather(t) {
    var skin = current();
    if (sky.width !== window.innerWidth || sky.height !== window.innerHeight) { sky.width = window.innerWidth; sky.height = window.innerHeight; }
    ink.clearRect(0, 0, sky.width, sky.height);
    if (root.classList.contains('g-lite') || skin !== 'night') return;
    drops.forEach(function (p) {
      var x = p[0], y = p[1], z = p[2], px, py;
      py = ((y + t / (900 + 700 * (1 - z))) % 1) * (sky.height + 60) - 30; px = x * sky.width - py * 0.12;
      ink.strokeStyle = 'rgba(190,215,255,' + (0.07 + z * 0.2) + ')'; ink.lineWidth = 0.6 + z; ink.beginPath(); ink.moveTo(px, py); ink.lineTo(px - 2 - z * 2, py + 12 + z * 18); ink.stroke();
    });
    frame = requestAnimationFrame(weather);
  }
  function sky_() {
    cancelAnimationFrame(frame);
    if (sky && !still.matches) frame = requestAnimationFrame(weather);
  }

  // ---------- spuštění ----------
  var queued = false;
  function refresh() {
    if (queued) return;
    queued = true;
    // a timer, not an animation frame: frames stop in a hidden tab and the board would stay stale
    setTimeout(function () { queued = false; where(); heart(); }, 60);
  }
  function enter() {
    var main = document.getElementById('appMain');
    if (!main) return;
    main.classList.remove('skin-enter');
    void main.offsetWidth;
    main.classList.add('skin-enter');
    setTimeout(function () { main.classList.remove('skin-enter'); }, 1100);
  }
  function choose(id) {
    remember(id);
    wear(id);
    document.querySelectorAll('[data-skin-set]').forEach(function (x) { x.setAttribute('aria-pressed', String(x.dataset.skinSet === id)); });
    sky_(); refresh();
  }
  // the account wins over this browser; a choice made before it was saved to the account moves there
  function sync() {
    fetch('/api/look', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (data) {
      if (!data || !data.ok || picked) return;
      if (SKINS[data.look]) choose(data.look);
      else if (stored()) save(stored());
    }).catch(function () {});
  }
  function picker() {
    var user = document.getElementById('userPanel');
    if (!user) return;
    var menu = document.createElement('div');
    menu.className = 'skin-menu';
    menu.innerHTML = '<button type="button" class="chip" aria-expanded="false">Motiv</button><div class="skin-pop" hidden></div>';
    user.parentNode.insertBefore(menu, user);
    var open = menu.firstChild, host = menu.lastChild;
    open.addEventListener('click', function () { host.hidden = !host.hidden; open.setAttribute('aria-expanded', String(!host.hidden)); });
    document.addEventListener('click', function (e) { if (!menu.contains(e.target)) { host.hidden = true; open.setAttribute('aria-expanded', 'false'); } });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { host.hidden = true; open.setAttribute('aria-expanded', 'false'); } });
    host.innerHTML = '<small>Vzhled intranetu</small><div class="g-look-picker skin-picker" role="group" aria-label="Vzhled intranetu"></div>'
      + '<div class="g-effects-picker" role="group" aria-label="Efekty"><small>Efekty</small><button type="button" data-effects-set="auto">Automaticky</button><button type="button" data-effects-set="full">Plné</button><button type="button" data-effects-set="lite">Úsporné</button></div>';
    var grid = host.querySelector('.skin-picker');
    Object.keys(SKINS).forEach(function (id) {
      var b = document.createElement('button');
      b.type = 'button'; b.dataset.skinSet = id;
      b.innerHTML = '<span class="skin-swatch"></span>' + SKINS[id][0];
      b.firstChild.style.background = SKINS[id][2];
      b.setAttribute('aria-pressed', String(id === current()));
      grid.appendChild(b);
    });
    grid.addEventListener('click', function (e) {
      var b = e.target.closest('[data-skin-set]');
      if (!b) return;
      e.preventDefault();
      picked = true;
      choose(b.dataset.skinSet);
      save(b.dataset.skinSet);
    });
    if (window.emsGlass) window.emsGlass.syncPickers();
  }
  function start() {
    var main = document.getElementById('appMain');
    if (!main) return;
    document.body.insertAdjacentHTML('afterbegin', '<canvas id="skinSky" aria-hidden="true"></canvas>');
    sky = document.getElementById('skinSky'); ink = sky.getContext('2d');
    picker();
    var watch = new MutationObserver(refresh);
    watch.observe(main, { childList: true, subtree: true });
    watch.observe(root, { attributes: true, attributeFilter: ['data-on'] });
    watch.observe(document.querySelector('head title'), { childList: true });
    var search = document.getElementById('searchTrigger');
    if (search) search.insertAdjacentHTML('beforebegin', '<span class="where"><small></small><b></b></span>');
    window.addEventListener('hashchange', function () { enter(); refresh(); });
    var wait;
    window.addEventListener('resize', function () { clearTimeout(wait); wait = setTimeout(refresh, 200); });
    var scrolling = false;
    if (!still.matches) window.addEventListener('scroll', function () {
      if (scrolling) return;
      scrolling = true;
      requestAnimationFrame(function () { scrolling = false; root.style.setProperty('--sy', Math.min(520, Math.max(0, window.scrollY))); });
    }, { passive: true });
    document.addEventListener('ems-effects', sky_);
    enter(); sky_(); refresh();
    sync();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
