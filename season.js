/* Sezónní výzdoba (Vánoce) — veřejný web i intranet. Všechno vzniká tady v prohlížeči:
   padající sníh, řetěz světýlek nahoře, čepice na logu, zimní tapeta, sváteční pozdrav
   (veřejný web: zimní rady záchranky).
   Sníh a blikání vypíná úsporný režim (html.g-lite) i „omezit pohyb“ v systému.
   Zapíná ji super admin v Nastavení → Provoz; server pak dá <html data-season="xmas">. */
(function () {
  'use strict';
  if (document.documentElement.dataset.season !== 'xmas') return; // the super admin turns it on (Nastavení → Provoz)
  var root = document.documentElement;
  // the light look (A): white snow and frost would vanish on it, so they turn icy blue there
  var LIGHT = root.dataset.look === 'a';
  root.classList.add('season-xmas');

  var css = [
    /* zimní tapeta za sklem (podle vzhledu A světlý / B tmavý / C tmavý) */
    ':root.season-xmas[data-look="a"]{--g-wall:radial-gradient(55% 50% at 8% 4%,#bcd8ff 0%,transparent 70%),radial-gradient(40% 45% at 96% 10%,#ffd9c8 0%,transparent 70%),radial-gradient(55% 55% at 60% 104%,#cfe9e2 0%,transparent 70%),radial-gradient(30% 35% at 35% 40%,#fff1d6 0%,transparent 70%),linear-gradient(165deg,#eef4fc,#f3f2f8)}',
    ':root.season-xmas[data-look="b"],:root.season-xmas[data-look="c"]{--g-wall:radial-gradient(55% 50% at 10% 4%,rgba(60,120,210,.55) 0%,transparent 70%),radial-gradient(38% 42% at 96% 12%,rgba(220,60,60,.34) 0%,transparent 70%),radial-gradient(50% 50% at 45% 105%,rgba(30,150,100,.36) 0%,transparent 70%),radial-gradient(28% 32% at 70% 55%,rgba(255,190,90,.14) 0%,transparent 70%),linear-gradient(165deg,#081120,#0b1424)}',
    /* sníh */
    '.xm-snow{position:fixed;inset:0;z-index:2147483000;pointer-events:none}',
    /* řetěz světýlek: prověšené oblouky mezi háčky, žárovky visí dolů a střídavě blikají */
    /* the string hangs in its own strip along the top edge; the bars move down to make room */
    '.xm-lights{position:fixed;top:0;left:0;right:0;height:48px;z-index:2147483001;pointer-events:none;overflow:hidden}',
    'html.season-xmas[data-look] .sidebar{top:50px}',
    'html.season-xmas[data-look] .topbar{margin-top:50px;top:50px}',
    'html.season-xmas[data-look] .sidebar .brand{margin-top:6px}',
    '.xm-lights svg{display:block;width:100%;height:48px;overflow:visible}',
    '.xm-glow{opacity:.85;animation:xm-glow var(--xm-d,3.2s) ease-in-out infinite;animation-delay:var(--xm-o,0s)}',
    '.xm-lit{animation:xm-lit var(--xm-d,3.2s) ease-in-out infinite;animation-delay:var(--xm-o,0s)}',
    '@keyframes xm-lit{0%,38%{opacity:1}50%,88%{opacity:.18}100%{opacity:1}}',
    '@keyframes xm-glow{0%,38%{opacity:.85}50%,88%{opacity:0}100%{opacity:.85}}',
    'html.g-lite .xm-lit,html.g-lite .xm-glow{animation:none}',
    '@media (prefers-reduced-motion:reduce){.xm-lit,.xm-glow{animation:none}}',
    /* čepice na logu: lem sedí na levém rameni štítu, špička přepadá doprava */
    '.xm-hat-host{position:relative;display:inline-block;line-height:0}',
    '.xm-hat{position:absolute;left:0;top:-24%;width:72%;height:auto;transform:rotate(-20deg);transform-origin:32% 82%;pointer-events:none;filter:drop-shadow(0 1.5px 1.5px rgba(0,0,0,.28));overflow:visible}',
    /* námraza na skleněných dlaždicích: ledové kapradiny lezou z rohů, jemné ledové zrno, zamrzlý okraj */
    '.xm-frost{isolation:isolate}',
    '.xm-frost.xm-pos{position:relative}',
    '.xm-ice{position:absolute;inset:0;z-index:-1;border-radius:inherit;pointer-events:none;overflow:hidden;box-shadow:inset 0 0 14px rgba(var(--xm-ice-rgb),.18),inset 0 1px 0 rgba(var(--xm-ice-rgb),.35)}',
    '.xm-ice::before,.xm-ice::after{content:"";position:absolute;inset:0;pointer-events:none}',
    /* kapradiny: levý horní roh výrazně, pravý dolní slaběji (otočená kopie) */
    '.xm-ice::before{background:var(--xm-fern) 0 0/min(250px,55%) auto no-repeat,var(--xm-fern2) 100% 100%/min(170px,38%) auto no-repeat;opacity:var(--xm-fern-o,.95)}',
    /* ledové zrno, vidět jen u okrajů */
    '.xm-ice::after{background:var(--xm-grain) 0 0/180px 180px;opacity:var(--xm-grain-o,.5);-webkit-mask:radial-gradient(130% 100% at 0 0,#000 0,transparent 42%),radial-gradient(100% 90% at 100% 100%,#000 0,transparent 32%),linear-gradient(#000,transparent 12%);mask:radial-gradient(130% 100% at 0 0,#000 0,transparent 42%),radial-gradient(100% 90% at 100% 100%,#000 0,transparent 32%),linear-gradient(#000,transparent 12%)}',
    ':root{--xm-ice-rgb:225,240,255}',
    ':root[data-look="a"]{--xm-ice-rgb:90,135,190;--xm-fern-o:1;--xm-grain-o:.8}',
    /* závěj sněhu dole v okně: za obsahem, hned nad tapetou — jako sníh venku za sklem */
    '.xm-drift{position:fixed;left:0;right:0;bottom:0;height:150px;z-index:-1;pointer-events:none;overflow:hidden}',
    '.xm-drift-strip{position:absolute;left:0;right:0;bottom:0;height:55px;background:url("/assets/xmas-drift-strip.webp") 0 100%/auto 55px repeat-x}',
    '.xm-drift-c{position:absolute;bottom:0;height:150px;width:auto;max-width:none}',
    '.xm-drift .xm-l{left:-4px}',
    '.xm-drift .xm-r{right:-4px;transform:scaleX(-1)}',
    /* the photo is daylight snow: at night (dark looks) a little dimmer and bluer */
    ':root:not([data-look="a"]) .xm-drift{filter:brightness(.8) saturate(.95)}',
    '@media (max-width:640px){.xm-drift{height:96px}.xm-drift-c{height:96px}.xm-drift-strip{height:36px;background-size:auto 36px}}',
    /* rampouchy pod spodní hranou, občas z nich skane kapka */
    '.xm-icicles{position:absolute;pointer-events:none;z-index:3}',
    '.xm-icicles svg{display:block;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 1px 1.5px rgba(10,30,60,.25))}',
    '.xm-drop{opacity:0;animation:xm-drop var(--xm-dd,11s) ease-in infinite;animation-delay:var(--xm-do,0s)}',
    '@keyframes xm-drop{0%,86%{opacity:0;transform:translateY(0) scale(.4)}90%{opacity:.95;transform:translateY(0) scale(1)}100%{opacity:0;transform:translateY(34px) scale(.9)}}',
    'html.g-lite .xm-drop{animation:none}',
    '@media (prefers-reduced-motion:reduce){.xm-drop{animation:none}}',
    /* odlesky světýlek na horní hraně skla (stejné skupiny a rytmus jako žárovky) */
    '.xm-glint{position:absolute;left:0;right:0;top:0;height:26px;border-radius:inherit;pointer-events:none;z-index:-1;opacity:.55}',
    ':root[data-look="a"] .xm-glint{opacity:.35}',
    /* načítání: točící se vločka místo pruhů */
    'html.season-xmas .skeleton-block{place-items:center;min-height:64px}',
    'html.season-xmas .skeleton-block .skeleton-line{display:none}',
    'html.season-xmas .skeleton-block::before{content:"";width:34px;height:34px;background:var(--g-accent,#3b82f6);-webkit-mask:var(--xm-flake) center/contain no-repeat;mask:var(--xm-flake) center/contain no-repeat;animation:xm-spin 2.4s linear infinite;opacity:.85}',
    '@keyframes xm-spin{to{transform:rotate(360deg)}}',
    /* postranní menu intranetu: obsah se v něm posouvá, takže ozdoby jsou v pozadí (to stojí)
       a sníh s rampouchy v samostatné vrstvě nad ním */
    /* fotka sanitky ve sněhu (dodal provozovatel) — ořez, horní část rozmazaná a rozplynutá do průhlednosti */
    'html.season-xmas .sidebar.xm-side{background-image:url("/assets/xmas-ambulance.webp"),var(--xm-fern),var(--xm-fern3);background-repeat:no-repeat;background-position:50% 100%,0 0,100% 0;background-size:100% auto,min(190px,80%) auto,min(130px,55%) auto;padding-bottom:170px}',
    '.xm-side-deco{position:fixed;z-index:41;pointer-events:none}',
    /* veřejný web: pozdrav v úvodu */
    /* veřejný web: světýlka visí nad lištou s tísňovou linkou a odjedou s ní */
    'body.ph-site .xm-lights{position:absolute}',
    'html.season-xmas body.ph-site{padding-top:46px}',
    /* veřejný web: zimní rady */
    '.xm-tips .ph-section-head{margin-bottom:18px}',
    '.xm-tip-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px}',
    '.xm-tip{display:grid;align-content:start;gap:8px;padding:18px;border-radius:var(--r,20px);background:var(--bg,#fff);border:1px solid var(--line,#e3e9f0);box-shadow:0 1px 2px rgba(11,23,38,.05);-webkit-backdrop-filter:var(--g-blur,none);backdrop-filter:var(--g-blur,none)}',
    '.xm-tip b{font-size:16px;color:var(--ink,#0b1726)}',
    '.xm-tip p{margin:0;color:var(--ink-2,#33475b);font-size:14.5px;line-height:1.55}',
    '.xm-tip-ic{display:grid;place-items:center;width:42px;height:42px;border-radius:12px;font-size:21px;background:var(--soft,#f3f6fa)}',
    '@media (max-width:640px){.xm-lights{height:40px}.xm-lights svg{height:40px}html.season-xmas[data-look] .topbar{margin-top:42px;top:42px}html.season-xmas body.ph-site{padding-top:38px}}'
  ].join('\n');
  var style = document.createElement('style');
  style.id = 'xmStyle';
  style.textContent = css;
  document.head.appendChild(style);

  // a soft felt hat: shaded red cone flopping to the right, a fluffy fur band and a pompom
  var HAT = '<svg class="xm-hat" viewBox="0 0 64 52" aria-hidden="true"><defs>'
    + '<linearGradient id="xmFelt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0444f"/><stop offset=".55" stop-color="#cf1f2e"/><stop offset="1" stop-color="#8e0f1c"/></linearGradient>'
    + '<linearGradient id="xmFold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b3151f"/><stop offset="1" stop-color="#7a0b16"/></linearGradient>'
    + '<radialGradient id="xmFur" cx=".45" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#f1f4f8"/><stop offset="1" stop-color="#cfd7e2"/></radialGradient></defs>'
    + '<path d="M6 40 C8 24 16 10 31 6 C42 3 52 8 56 18 C57.5 22 57.5 27 56 31 C53 25 48 22 43 23 C40 29 41 35 44 40 Z" fill="url(#xmFelt)"/>'
    + '<path d="M43 23 C48 22 53 25 56 31 C55 27 52 22 47 20 C45 20.5 44 21.5 43 23 Z" fill="url(#xmFold)" opacity=".9"/>'
    + '<path d="M14 30 C18 19 25 12 33 9" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="2.2" stroke-linecap="round"/>'
    + '<g fill="url(#xmFur)"><rect x="2" y="36" width="46" height="11" rx="5.5"/><circle cx="6" cy="41" r="5.2"/><circle cx="13" cy="39.6" r="4.6"/><circle cx="21" cy="40.2" r="4.9"/><circle cx="29" cy="39.4" r="4.6"/><circle cx="37" cy="40.2" r="4.9"/><circle cx="44" cy="41" r="5"/></g>'
    + '<circle cx="56" cy="34" r="6.4" fill="url(#xmFur)"/><circle cx="54" cy="32" r="2" fill="#fff" opacity=".8"/></svg>';
  var lite = function () { return root.classList.contains('g-lite') || matchMedia('(prefers-reduced-motion: reduce)').matches; };

  // Draped string lights: the wire sags between hooks (a quadratic curve per swag), each bulb
  // hangs from the wire on a short socket, mostly straight down, a little along the wire.
  // Bulbs blink in three alternating groups with a soft glow, like a real string.
  var COLORS = [['#ff3b3b', '#ffd0c9', '#7a1010'], ['#ffb11f', '#fff1c2', '#7a4a00'], ['#27d17a', '#d2ffe6', '#0c5a33'], ['#3a8dff', '#d6e8ff', '#0d3473'], ['#ffe6a6', '#fffaf0', '#7a6630']];
  var BULBS = [];
  function lights() {
    var box = document.querySelector('.xm-lights') || document.createElement('div');
    box.className = 'xm-lights';
    box.setAttribute('aria-hidden', 'true');
    var W = Math.max(320, document.documentElement.clientWidth);
    var small = W < 640;
    var span = small ? 120 : Math.max(170, Math.min(230, W / 7));
    var swags = Math.max(2, Math.round(W / span));
    span = W / swags;
    var sag = small ? 12 : 16, top = -1, perSwag = small ? 3 : 4;
    var defs = '<defs><filter id="xmBlur" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="3.2"/></filter>'
      + COLORS.map(function (c, i) { return '<radialGradient id="xmGlass' + i + '" cx=".38" cy=".3" r=".75"><stop offset="0" stop-color="' + c[1] + '"/><stop offset=".45" stop-color="' + c[0] + '"/><stop offset="1" stop-color="' + c[2] + '"/></radialGradient>'; }).join('') + '</defs>';
    var wire = '', wire2 = '', hooks = '', bulbs = '', n = 0;
    BULBS = [];
    for (var i = 0; i < swags; i++) {
      var x0 = i * span, x1 = x0 + span, cx = x0 + span / 2, cy = top + sag * 2;
      wire += 'M' + x0.toFixed(1) + ' ' + top + ' Q' + cx.toFixed(1) + ' ' + cy + ' ' + x1.toFixed(1) + ' ' + top + ' ';
      wire2 += 'M' + x0.toFixed(1) + ' ' + (top + 1) + ' Q' + cx.toFixed(1) + ' ' + (cy + 1) + ' ' + x1.toFixed(1) + ' ' + (top + 1) + ' ';
      if (i) hooks += '<circle cx="' + x0.toFixed(1) + '" cy="1.5" r="2.2" fill="#2a3a31"/>';
      for (var k = 1; k <= perSwag; k++) {
        var t = k / (perSwag + 1);
        var u = 1 - t;
        var px = u * u * x0 + 2 * u * t * cx + t * t * x1;
        var py = u * u * top + 2 * u * t * cy + t * t * top;
        var tx = 2 * u * (cx - x0) + 2 * t * (x1 - cx), ty = 2 * u * (cy - top) + 2 * t * (top - cy);
        var angle = Math.atan2(ty, tx) * 180 / Math.PI * 0.35 + (Math.random() - 0.5) * 8; // mostly hanging, a little along the wire
        var c = n % COLORS.length;
        var group = n % 3;
        var dur = '3.2';
        var offset = (-(group * 3.2 / 3) - Math.random() * 0.2).toFixed(2);
        BULBS.push({ x: px, y: py, color: COLORS[c][0], group: group });
        var s1 = small ? 0.82 : 1;
        bulbs += '<g transform="translate(' + px.toFixed(1) + ' ' + py.toFixed(1) + ') rotate(' + angle.toFixed(1) + ') scale(' + s1 + ')" style="--xm-d:' + dur + 's;--xm-o:' + offset + 's">'
          + '<circle class="xm-glow" cx="0" cy="13" r="9" fill="' + COLORS[c][0] + '" filter="url(#xmBlur)"/>'
          + '<path d="M0 4.5 C4.6 4.5 5.4 9 5 12.5 C4.6 16 2.6 19.5 0 19.5 C-2.6 19.5 -4.6 16 -5 12.5 C-5.4 9 -4.6 4.5 0 4.5 Z" fill="' + COLORS[c][2] + '"/>'
          + '<path class="xm-lit" d="M0 4.5 C4.6 4.5 5.4 9 5 12.5 C4.6 16 2.6 19.5 0 19.5 C-2.6 19.5 -4.6 16 -5 12.5 C-5.4 9 -4.6 4.5 0 4.5 Z" fill="url(#xmGlass' + c + ')"/>'
          + '<ellipse cx="-1.7" cy="9.5" rx="1.1" ry="2.6" fill="#fff" opacity=".55"/>'
          + '<rect x="-3" y="-0.5" width="6" height="6.2" rx="1.2" fill="#1f3328"/><rect x="-3" y="1.2" width="6" height=".8" fill="#3c5a49"/>'
          + '</g>';
        n++;
      }
    }
    box.innerHTML = '<svg viewBox="0 0 ' + W + ' 48" preserveAspectRatio="xMinYMin meet">' + defs
      + '<path d="' + wire + '" fill="none" stroke="#1d2e25" stroke-width="2" stroke-linecap="round"/>'
      + '<path d="' + wire2 + '" fill="none" stroke="#3f6150" stroke-width=".8" stroke-dasharray="3 2.4" stroke-linecap="round" opacity=".8"/>'
      + hooks + bulbs + '</svg>';
    if (!box.parentNode) {
      document.body.appendChild(box);
      var resizeTimer = 0;
      addEventListener('resize', function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(function () { lights(); glints(true); }, 200); });
    }
  }

  // Light snowfall in three depths: far flakes small, faint and slow; near ones bigger,
  // softer and faster. Few enough that the page stays readable.
  function snow() {
    if (lite()) return;
    var canvas = document.createElement('canvas');
    canvas.className = 'xm-snow';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    var ctx = canvas.getContext('2d');
    var flakes = [], W = 0, H = 0, dpr = Math.min(2, window.devicePixelRatio || 1);
    var tint = LIGHT ? '92,130,182' : '255,255,255';
    var sprites = [0, 1, 2].map(function (depth) {
      var r = [1.6, 2.6, 4][depth];
      var size = Math.ceil(r * 2 + 6) * dpr;
      var c = document.createElement('canvas');
      c.width = c.height = size;
      var g = c.getContext('2d');
      var grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      grad.addColorStop(0, 'rgba(' + tint + ',1)');
      grad.addColorStop(r * dpr / (size / 2) * (depth === 2 ? 0.45 : 0.7), 'rgba(' + tint + ',.85)');
      if (LIGHT) grad.addColorStop(0.8, 'rgba(70,108,160,.32)'); // a darker rim so the flake reads on white
      grad.addColorStop(1, 'rgba(' + tint + ',0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, size, size);
      return { img: c, size: size / dpr };
    });
    function flake(anywhere) {
      var depth = Math.random() < 0.5 ? 0 : Math.random() < 0.7 ? 1 : 2;
      return { x: Math.random() * W, y: anywhere ? Math.random() * H : -12, depth: depth, v: [0.25, 0.45, 0.8][depth] * (0.8 + Math.random() * 0.4),
        sway: Math.random() * Math.PI * 2, swaySpeed: 0.004 + Math.random() * 0.008, o: [0.35, 0.55, 0.7][depth] * (LIGHT ? 1.15 : 1) * (0.75 + Math.random() * 0.25) };
    }
    function size() {
      W = innerWidth; H = innerHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var want = Math.round(Math.min(90, W / 18));
      while (flakes.length < want) flakes.push(flake(true));
      flakes.length = want;
    }
    var last = 0, wind = 0;
    function frame(t) {
      if (root.classList.contains('g-lite')) { canvas.remove(); return; }
      var dt = Math.min(50, t - (last || t)) / 16; last = t;
      wind = Math.sin(t / 9000) * 0.25;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.sway += f.swaySpeed * dt;
        f.y += f.v * dt;
        f.x += (Math.sin(f.sway) * 0.3 + wind * (f.depth + 1) * 0.5) * dt;
        if (f.y > H + 12 || f.x < -20 || f.x > W + 20) { flakes[i] = flake(false); continue; }
        var sp = sprites[f.depth];
        ctx.globalAlpha = f.o;
        ctx.drawImage(sp.img, f.x - sp.size / 2, f.y - sp.size / 2, sp.size, sp.size);
      }
      ctx.globalAlpha = 1;
      if (!document.hidden) requestAnimationFrame(frame); else document.addEventListener('visibilitychange', function again() { document.removeEventListener('visibilitychange', again); last = 0; requestAnimationFrame(frame); });
    }
    size();
    addEventListener('resize', size);
    requestAnimationFrame(frame);
  }

  function hats() {
    document.querySelectorAll('.ph-brand img, .sidebar .brand img').forEach(function (img) {
      if (img.parentNode.classList.contains('xm-hat-host')) return;
      var host = document.createElement('span');
      host.className = 'xm-hat-host';
      img.parentNode.insertBefore(host, img);
      host.appendChild(img);
      host.insertAdjacentHTML('beforeend', HAT);
    });
  }

  function publicSite() {
    var hero = document.querySelector('.ph-hero-wrap');
    // the winter tips (ice, candles, frost, drink-driving) only from December to February
    var month = new Date().getMonth();
    var winter = month === 11 || month <= 1;
    if (hero && winter && !document.querySelector('.xm-tips')) {
      var tips = [
        ['🧊', 'Náledí', 'Obuv s protiskluzovou podrážkou, kratší kroky. Po pádu na hlavu nebo s bolestí zápěstí přijďte na kontrolu.'],
        ['🕯️', 'Svíčky a stromeček', 'Svíčky nikdy bez dozoru, stromeček dál od topení. Popáleninu chlaďte vlažnou vodou 20 minut.'],
        ['🥶', 'Mráz a omrzliny', 'Prochladlého člověka zahřívejte pomalu, nic netřete sněhem. Bledá, necitlivá kůže = volejte nás.'],
        ['🚗', 'Za volant střízlivě', 'O svátcích přibývá nehod pod vlivem. Po večírku taxi nebo spolujezdec — a vždy připoutaní.']
      ];
      hero.insertAdjacentHTML('afterend', '<section class="ph-section xm-tips"><div class="ph-wrap"><div class="ph-section-head"><div><p class="ph-eyebrow">Zimní rady záchranky</p><h2>Ať svátky skončí doma, ne u nás</h2></div></div><div class="xm-tip-grid">' +
        tips.map(function (t) { return '<article class="xm-tip"><span class="xm-tip-ic" aria-hidden="true">' + t[0] + '</span><b>' + t[1] + '</b><p>' + t[2] + '</p></article>'; }).join('') + '</div></div></section>');
    }
  }



  // ---------- námraza ----------
  // Ice ferns are grown once on a canvas (six-fold branching like real frost), the grain is
  // SVG noise; both become CSS images shared by every tile.
  var FROST_RGB = LIGHT ? '78,120,176' : '255,255,255';
  function fernImage(w, h, seed) {
    var c = document.createElement('canvas');
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = w * dpr; c.height = h * dpr;
    var g = c.getContext('2d');
    g.scale(dpr, dpr);
    var rnd = (function (a) { return function () { a = (a * 16807) % 2147483647; return (a - 1) / 2147483646; }; })(seed);
    g.lineCap = 'round';
    function branch(x, y, angle, len, width, depth) {
      if (depth > 5 || len < 3) return;
      var steps = Math.max(2, Math.round(len / 6));
      var px = x, py = y;
      for (var i = 1; i <= steps; i++) {
        var a = angle + (rnd() - 0.5) * 0.18;
        var nx = px + Math.cos(a) * len / steps, ny = py + Math.sin(a) * len / steps;
        g.strokeStyle = 'rgba(' + FROST_RGB + ',' + (0.85 - depth * 0.14) + ')';
        g.lineWidth = Math.max(0.3, width * (1 - i / steps * 0.6));
        g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke();
        // side shoots at ±60°, like ice crystals
        // feathery: short shoots on both sides, like frost on a window
        if (i < steps && depth < 3) {
          var shoot = len * (0.16 + rnd() * 0.14) * (1 - i / steps * 0.7);
          if (rnd() < 0.8) branch(nx, ny, a - Math.PI / 3, shoot, width * 0.55, depth + 1);
          if (rnd() < 0.8) branch(nx, ny, a + Math.PI / 3, shoot, width * 0.55, depth + 1);
        }
        px = nx; py = ny;
      }
    }
    // a few main stems fan out from the corner
    var stems = 5;
    for (var k = 0; k < stems; k++) {
      var ang = (k / (stems - 1)) * (Math.PI / 2) + (rnd() - 0.5) * 0.15;
      var start = rnd() * 18;
      branch(Math.cos(ang + 1.2) * start, Math.sin(ang - 0.4) * start, ang, w * (0.3 + rnd() * 0.32), 1.1, 0);
    }
    // frost dust near the corner
    for (var d = 0; d < 180; d++) {
      var r = Math.pow(rnd(), 2.2) * w * 0.7, t = rnd() * Math.PI / 2;
      g.fillStyle = 'rgba(' + FROST_RGB + ',' + (0.15 + rnd() * 0.45) + ')';
      g.fillRect(Math.cos(t) * r, Math.sin(t) * r * (h / w), 0.9, 0.9);
    }
    // fade out away from the corner
    g.globalCompositeOperation = 'destination-in';
    var fade = g.createRadialGradient(0, 0, 0, 0, 0, w * 0.95);
    fade.addColorStop(0, 'rgba(0,0,0,1)'); fade.addColorStop(0.55, 'rgba(0,0,0,.75)'); fade.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = fade; g.fillRect(0, 0, w, h);
    return c.toDataURL('image/png');
  }
  function frostImages() {
    var fern = fernImage(340, 240, 1337);
    // the bottom-right patch: another fern, rotated 180°
    var img = new Image();
    var flip = document.createElement('canvas');
    root.style.setProperty('--xm-fern', 'url(' + fern + ')');
    img.onload = function () {
      flip.width = img.width; flip.height = img.height;
      var g = flip.getContext('2d');
      g.translate(img.width, img.height); g.rotate(Math.PI); g.drawImage(img, 0, 0);
      root.style.setProperty('--xm-fern2', 'url(' + flip.toDataURL('image/png') + ')');
    };
    img.src = fernImage(340, 240, 4242);
    // the top-right patch: a fern mirrored left ↔ right
    var img3 = new Image();
    img3.onload = function () {
      var c3 = document.createElement('canvas');
      c3.width = img3.width; c3.height = img3.height;
      var g3 = c3.getContext('2d');
      g3.translate(img3.width, 0); g3.scale(-1, 1); g3.drawImage(img3, 0, 0);
      root.style.setProperty('--xm-fern3', 'url(' + c3.toDataURL('image/png') + ')');
    };
    img3.src = fernImage(340, 240, 777);
    var grain = '<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7"/><feColorMatrix values="' + (LIGHT ? '0 0 0 0 .3  0 0 0 0 .47  0 0 0 0 .69' : '0 0 0 0 1  0 0 0 0 1  0 0 0 0 1') + '  0 0 0 2.4 -1.35"/></filter><rect width="180" height="180" filter="url(#n)"/></svg>';
    root.style.setProperty('--xm-grain', 'url("data:image/svg+xml,' + encodeURIComponent(grain) + '")');
  }
  // tiles = translucent rounded panels (that's what the glass look draws); found by their look,
  // so new pages get frost too without listing every class
  var FROST_PUBLIC = '.ph-card, .ph-stats > div, .ph-header-bar, .xm-tip, .ph-join, .ph-banner, .pf-card';
  function frost() {
    var list = document.body.classList.contains('ph-site')
      ? document.querySelectorAll(FROST_PUBLIC)
      : document.querySelectorAll('#appMain section, #appMain article, #appMain div, #appMain aside');
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (el.classList.contains('xm-frost') || el.classList.contains('xm-ice')) continue;
      if (el.parentElement && el.parentElement.closest('.xm-frost')) continue; // a tile inside a frosted tile
      if (!document.body.classList.contains('ph-site')) {
        if (el.offsetWidth < 140 || el.offsetHeight < 56) continue;
        var cs = getComputedStyle(el);
        if (parseFloat(cs.borderTopLeftRadius) < 12) continue;
        if (/auto|scroll/.test(cs.overflowY + cs.overflowX)) continue; // frost would scroll away with the content
        var m = cs.backgroundColor.match(/rgba?\(([^)]+)\)/);
        var alpha = m ? Number(m[1].split(',')[3] ?? 1) : 0;
        if (!(alpha > 0.05 && alpha < 0.97)) continue;
        if (cs.position === 'static') el.classList.add('xm-pos');
      } else if (getComputedStyle(el).position === 'static') el.classList.add('xm-pos');
      el.classList.add('xm-frost');
      var ice = document.createElement('span');
      ice.className = 'xm-ice';
      ice.setAttribute('aria-hidden', 'true');
      el.appendChild(ice);
      dress(el);
    }
    glints(false);
  }

  // snow on the top edge, icicles under tiles near the top of the page
  var rnd = Math.random;
  function dress(el) {
    var cs = getComputedStyle(el);
    var clipped = cs.overflow !== 'visible' || cs.overflowY !== 'visible';
    var w = el.offsetWidth, h = el.offsetHeight;
    if (!el.offsetParent || w < 60) return; // hidden or tiny
    var radius = function (v) { return Math.min(parseFloat(v) || 0, h / 2, w / 2); };
    var top = el.getBoundingClientRect().top + scrollY;
    var floating = /sticky|fixed/.test(cs.position) || (el.parentElement && el.parentElement.closest('.ph-header, .topbar'));
    if (!clipped && !floating && !document.body.classList.contains('ph-site') && w >= 200 && top < 260) el.insertAdjacentHTML('beforeend', iceEdge(w, radius(cs.borderBottomLeftRadius), radius(cs.borderBottomRightRadius)));
  }

  // The tile's outline along its top (or bottom) edge, rounded corners included, as points
  // with their outward normal. Snow and ice follow it, so they wrap around the corners.
  function outline(w, rl, rr, bottom, E) {
    var pts = [], step = 1.5;
    function arc(cx, cy, r, a0, a1) {
      if (r < 0.5) return;
      var n = Math.max(2, Math.ceil(Math.abs(a1 - a0) * r / step));
      for (var i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, nx: Math.cos(a), ny: Math.sin(a) }); }
    }
    var s = bottom ? 1 : -1; // normal of the straight part: up for the top edge, down for the bottom
    arc(rl, E - s * rl, rl, Math.PI, bottom ? Math.PI / 2 : Math.PI * 1.5);
    for (var x = rl; x <= w - rr; x += step) pts.push({ x: x, y: E, nx: 0, ny: s });
    arc(w - rr, E - s * rr, rr, bottom ? Math.PI / 2 : Math.PI * 1.5, bottom ? 0 : Math.PI * 2);
    return pts;
  }
  // smooth random variation along the edge (a few slow waves with random phases)
  function waves(amp) {
    var a = rnd() * 9, b = rnd() * 9, c = rnd() * 9;
    return function (x) { return 1 + amp * (Math.sin(x / 41 + a) * 0.5 + Math.sin(x / 97 + b) * 0.35 + Math.sin(x / 19 + c) * 0.15); };
  }
  function bumps(w, count, ampMin, ampMax) { // little overhangs at a few places
    var list = [];
    for (var i = 0; i < count; i++) list.push({ x: rnd() * w, a: ampMin + rnd() * (ampMax - ampMin), s: 5 + rnd() * 8 });
    return function (x) { var v = 0; list.forEach(function (b) { v += b.a * Math.exp(-Math.pow((x - b.x) / b.s, 2)); }); return v; };
  }
  function pathOf(outer, inner) {
    var d = 'M' + outer.map(function (p) { return p[0].toFixed(2) + ' ' + p[1].toFixed(2); }).join(' L');
    for (var i = inner.length - 1; i >= 0; i--) d += ' L' + inner[i][0].toFixed(2) + ' ' + inner[i][1].toFixed(2);
    return d + ' Z';
  }

  var PAD = 10;
  // Ice along the bottom edge: a thin frozen lip that follows the edge and thins out round the
  // corners, icicles hanging straight down from it — shorter where the corner curves away.
  function iceEdge(w, rl, rr) {
    var R = Math.max(rl, rr), E = R + 2, H = E + 32;
    var pts = outline(w, rl, rr, true, E);
    var wave = waves(0.25), outer = [], inner = [];
    pts.forEach(function (p) {
      var g = Math.max(0, p.ny), lie = Math.pow(g, 1.4);
      var thick = 2.6 * lie * wave(p.x), under = 1 * Math.min(1, g * 2.5);
      outer.push([p.x + PAD + p.nx * thick, p.y + p.ny * thick]);
      inner.push([p.x + PAD - p.nx * under, p.y - p.ny * under]);
    });
    var defs = '<defs>'
      + (LIGHT
        ? '<linearGradient id="xmIceX" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4f82bd" stop-opacity=".75"/><stop offset=".3" stop-color="#e6f1fc" stop-opacity=".95"/><stop offset=".5" stop-color="#9fc2e6" stop-opacity=".8"/><stop offset=".72" stop-color="#d8e9fa" stop-opacity=".9"/><stop offset="1" stop-color="#3f73b0" stop-opacity=".7"/></linearGradient>'
        : '<linearGradient id="xmIceX" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8db6de" stop-opacity=".4"/><stop offset=".3" stop-color="#ffffff" stop-opacity=".9"/><stop offset=".5" stop-color="#d9ebfb" stop-opacity=".55"/><stop offset=".72" stop-color="#f4f9ff" stop-opacity=".8"/><stop offset="1" stop-color="#7fa8d2" stop-opacity=".35"/></linearGradient>')
      + '<linearGradient id="xmIceY" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#fff" stop-opacity=".8"/><stop offset="1" stop-color="#fff" stop-opacity=".05"/></linearGradient>'
      + '<mask id="xmIceM" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#xmIceY)"/></mask>'
      + '<linearGradient id="xmLip" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + (LIGHT ? '#7ea6d4' : '#cfe2f5') + '" stop-opacity=".8"/><stop offset="1" stop-color="' + (LIGHT ? '#dcebfa' : '#ffffff') + '" stop-opacity=".95"/></linearGradient></defs>';
    // icicles: where along the edge, how far it curves away there
    var spikes = '', shine = '', drops = '';
    var x = 3 + rnd() * 6, big = 0;
    function at(xq) { // the outline point (outer edge of the lip) right above xq
      var best = null;
      for (var i = 0; i < pts.length; i++) if (pts[i].ny > 0 && (!best || Math.abs(pts[i].x - xq) < Math.abs(best.p.x - xq))) best = { p: pts[i], o: outer[i] };
      return best;
    }
    while (x < w - 3) {
      var hit = at(x), f = hit ? Math.max(0, hit.p.ny) : 0;
      var len = big > 0 ? 4 + rnd() * 6 * big : (rnd() < 0.32 ? 14 + rnd() * 13 : 3 + rnd() * 6);
      big = len > 14 ? 1 : Math.max(0, big - 0.5);
      len *= Math.pow(Math.max(0, (f - 0.45) / 0.55), 1.6); // the corner curves away: shorter, then none
      if (len >= 2) {
        var cx0 = hit.o[0], y0 = hit.o[1] - 0.6;
        var half = Math.min(4.4, 1.1 + len * 0.13 + rnd() * 0.9), bend = (rnd() - 0.5) * len * 0.12;
        var steps = Math.max(3, Math.round(len / 2.5)), left = [], right = [];
        for (var i = 0; i <= steps; i++) {
          var t = i / steps, y = y0 + t * len, taper = half * Math.pow(1 - t, 1.25);
          var ripple = Math.sin(t * Math.PI * (2 + len / 5) + x) * 0.55 * (1 - t * 0.8), cx = cx0 + bend * t * t;
          left.push([cx - taper - ripple, y]); right.push([cx + taper + ripple * 0.6, y]);
        }
        spikes += '<path d="' + pathOf(left, right) + '" fill="url(#xmIceX)" mask="url(#xmIceM)" stroke="#ffffff" stroke-opacity=".25" stroke-width=".3" stroke-linejoin="round"/>';
        if (len > 6) shine += '<path d="M' + (cx0 - half * 0.35).toFixed(2) + ' ' + (y0 + 0.8).toFixed(2) + ' Q' + (cx0 - half * 0.25 + bend * 0.2).toFixed(2) + ' ' + (y0 + len * 0.4).toFixed(2) + ' ' + (cx0 + bend * 0.45).toFixed(2) + ' ' + (y0 + len * 0.72).toFixed(2) + '" fill="none" stroke="#ffffff" stroke-opacity=".75" stroke-width=".55" stroke-linecap="round"/>';
        if (len > 14 && rnd() < 0.55) drops += '<circle class="xm-drop" cx="' + (cx0 + bend).toFixed(1) + '" cy="' + (y0 + len + 1.2).toFixed(1) + '" r="1.25" fill="#e4f2ff" style="--xm-dd:' + (9 + rnd() * 7).toFixed(1) + 's;--xm-do:-' + (rnd() * 14).toFixed(1) + 's;transform-box:fill-box;transform-origin:center"/>';
        x += half * 2 + (len > 14 ? 3 : 1) + rnd() * (len > 14 ? 6 : 9);
      } else x += 3 + rnd() * 4;
    }
    return '<span class="xm-icicles" aria-hidden="true" style="left:-' + PAD + 'px;top:calc(100% - ' + E + 'px);width:calc(100% + ' + PAD * 2 + 'px);height:' + H + 'px">'
      + '<svg viewBox="0 0 ' + (w + PAD * 2) + ' ' + H + '" preserveAspectRatio="none">' + defs + spikes + '<path d="' + pathOf(outer, inner) + '" fill="url(#xmLip)"/>' + shine + drops + '</svg></span>';
  }
  // the bulbs' colours caught on the top edge of the glass right under the string
  function glints(force) {
    if (!BULBS.length) return;
    var tiles = document.querySelectorAll('.xm-frost, .topbar .g-glass, .topbar .btn, .ph-header-bar');
    for (var i = 0; i < tiles.length; i++) {
      var el = tiles[i];
      if (el.dataset.xmGlint && !force) continue;
      var rect = el.getBoundingClientRect();
      el.querySelectorAll(':scope > .xm-glint').forEach(function (g) { g.remove(); });
      el.dataset.xmGlint = '1';
      if (rect.top > 130 || rect.width < 40 || rect.bottom < 0) continue;
      if (getComputedStyle(el).position === 'static') el.classList.add('xm-pos');
      el.classList.add('xm-frost');
      var reach = Math.max(10, 70 - rect.top); // the closer to the string, the brighter
      var layers = BULBS.filter(function (b) { return b.x > rect.left - 30 && b.x < rect.right + 30; })
        .map(function (b) { return 'radial-gradient(' + Math.round(reach + 26) + 'px ' + Math.round(reach * 0.5 + 8) + 'px at ' + Math.round(b.x - rect.left) + 'px 0,' + b.color + '55,transparent 70%)'; });
      if (!layers.length) continue;
      var span = document.createElement('span');
      span.className = 'xm-glint';
      span.setAttribute('aria-hidden', 'true');
      span.style.background = layers.join(',');
      el.appendChild(span);
    }
  }

  // wipe the frost with the pointer: every touch leaves a clear spot that freezes over again
  // in ~8 s. The spots are CSS gradients in the mask (nothing to load, so nothing flickers).
  var wiping = new Map();
  var WIPE_MS = 8000, WIPE_R = 30;
  function wipeSetup() {
    document.addEventListener('pointermove', function (event) {
      var tile = event.target.closest && event.target.closest('.xm-frost');
      var ice = tile && tile.querySelector(':scope > .xm-ice');
      if (!ice) return;
      var rect = tile.getBoundingClientRect();
      var spots = wiping.get(ice) || [];
      var x = event.clientX - rect.left, y = event.clientY - rect.top, now = performance.now();
      var last = spots[spots.length - 1];
      if (last && Math.hypot(last.x - x, last.y - y) < 10) { last.t = now; } else spots.push({ x: x, y: y, t: now });
      if (spots.length > 24) spots.shift();
      wiping.set(ice, spots);
      tick();
    }, { passive: true });
  }
  var ticking = false;
  function tick() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function step() {
      var now = performance.now();
      wiping.forEach(function (spots, ice) {
        var live = spots.filter(function (p) { return now - p.t < WIPE_MS; });
        if (!live.length) { ice.style.webkitMaskImage = ice.style.maskImage = ''; ice.style.webkitMaskComposite = ice.style.maskComposite = ''; wiping.delete(ice); return; }
        wiping.set(ice, live);
        var layers = live.map(function (p) {
          var k = (now - p.t) / WIPE_MS; // 0 fresh → 1 frozen again
          var clear = Math.round((1 - k) * 100);
          return 'radial-gradient(circle ' + WIPE_R + 'px at ' + Math.round(p.x) + 'px ' + Math.round(p.y) + 'px,rgba(0,0,0,' + (k * 0.9).toFixed(2) + ') 0,rgba(0,0,0,' + (k * 0.9).toFixed(2) + ') ' + Math.max(0, 55 - clear * 0.3).toFixed(0) + '%,#000 100%)';
        });
        var mask = layers.join(',');
        ice.style.webkitMaskImage = mask; ice.style.maskImage = mask;
        ice.style.webkitMaskComposite = 'source-in'; ice.style.maskComposite = 'intersect';
      });
      if (wiping.size) requestAnimationFrame(step); else ticking = false;
    });
  }

  // the menu scrolls, so its snow and icicles sit in a fixed layer laid over its edges
  function sidebarDecor() {
    var side = document.querySelector('.sidebar');
    if (!side) return;
    side.classList.add('xm-side');
    var deco = document.querySelector('.xm-side-deco');
    if (!deco) {
      deco = document.createElement('div');
      deco.className = 'xm-side-deco';
      deco.setAttribute('aria-hidden', 'true');
      document.body.appendChild(deco);
    }
    var place = function () {
      var r = side.getBoundingClientRect();
      var visible = r.right > 20 && r.width > 120 && getComputedStyle(side).visibility !== 'hidden';
      deco.hidden = !visible;
      if (!visible) return;
      deco.style.left = r.left + 'px'; deco.style.top = r.top + 'px';
      deco.style.width = r.width + 'px'; deco.style.height = r.height + 'px';
      if (deco.dataset.w !== String(Math.round(r.width))) {
        deco.dataset.w = String(Math.round(r.width));
        var sr = Math.min(parseFloat(getComputedStyle(side).borderTopLeftRadius) || 20, r.width / 2);
        deco.innerHTML = iceEdge(r.width, sr, sr);
      }
    };
    place();
    addEventListener('resize', place);
    side.addEventListener('transitionend', place);
    // the mobile menu slides in and out
    new MutationObserver(place).observe(side, { attributes: true, attributeFilter: ['class', 'style'] });
    document.addEventListener('click', function () { setTimeout(place, 350); }, true);
  }

  // A snowdrift along the bottom of the window from a real photo (Pixabay, CreationEffects,
  // Pixabay Content License): a drift piled up in each corner (the right one mirrored) and a
  // low layer of snow with a soft edge between them.
  function drift() {
    if (document.querySelector('.xm-drift')) return;
    document.body.insertAdjacentHTML('beforeend', '<div class="xm-drift" aria-hidden="true"><span class="xm-drift-strip"></span>'
      + '<img class="xm-drift-c xm-l" src="/assets/xmas-drift-corner.webp" alt=""><img class="xm-drift-c xm-r" src="/assets/xmas-drift-corner.webp" alt=""></div>');
  }

  function start() {
    var flake = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 -12 24 24"><g fill="none" stroke="#000" stroke-width="1.6" stroke-linecap="round">'
      + [0, 60, 120].map(function (a) { return '<g transform="rotate(' + a + ')"><path d="M0 -10.5V10.5"/><path d="M-3 -7.5 0 -5 3 -7.5M-3 7.5 0 5 3 7.5"/></g>'; }).join('') + '</g></svg>';
    root.style.setProperty('--xm-flake', 'url("data:image/svg+xml,' + encodeURIComponent(flake) + '")');
    wipeSetup();
    frostImages();
    lights();
    snow();
    drift();
    hats();
    frost();
    if (document.body.classList.contains('ph-site')) { publicSite(); frost(); }
    else {
      sidebarDecor();
      // the intranet draws its pages later — keep the hat and the frost in place
      var queued = false;
      new MutationObserver(function () {
        if (queued) return;
        queued = true;
        setTimeout(function () { queued = false; hats(); frost(); }, 60);
      }).observe(document.body, { childList: true, subtree: true });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
