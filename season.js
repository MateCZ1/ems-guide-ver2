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

  // ---------- the calendar: winter builds up towards Christmas ----------
  // (sessionStorage 'xm-now' lets a preview pretend another date; nobody else sets it)
  var NOW = (function () { try { var v = sessionStorage.getItem('xm-now'); if (v) return new Date(v); } catch (e) { /* storage blocked */ } return new Date(); })();
  var YEAR = NOW.getMonth() === 0 ? NOW.getFullYear() - 1 : NOW.getFullYear(); // early January still belongs to last year's Christmas
  var day = function (m, d) { return new Date(YEAR, m, d).getTime(); };
  // 0 on 1 November → 1 on Christmas Eve (stays 1 until the decorations are switched off)
  var PROGRESS = Math.max(0, Math.min(1, (NOW.getTime() - day(10, 1)) / (day(11, 24) - day(10, 1))));
  // advent Sundays: the 4th is the Sunday on or before 24 December, the others a week apart
  var ADVENT = (function () {
    var eve = new Date(YEAR, 11, 24), fourth = new Date(YEAR, 11, 24 - eve.getDay());
    var lit = 0;
    for (var k = 3; k >= 0; k--) if (NOW.getTime() >= fourth.getTime() - k * 7 * 86400000) lit++;
    return lit;
  })();
  // Štědrý večer: from 24 December 14:00 to the end of the 26th — warm golden lights, a calmer blink
  var EVE = NOW.getTime() >= new Date(YEAR, 11, 24, 14).getTime() && NOW.getTime() < new Date(YEAR, 11, 27).getTime();
  if (EVE) root.classList.add('xm-eve');
  // 0 by day → 1 by night (Prague: dark from about 16:30 to 7:00 in winter), with a dusk and a dawn
  function nightFactor() {
    var t = new Date();
    try { var v = sessionStorage.getItem('xm-now'); if (v) t = new Date(v); } catch (e) { /* storage blocked */ }
    var parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Prague', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(t);
    var h = Number(parts.find(function (p) { return p.type === 'hour'; }).value) + Number(parts.find(function (p) { return p.type === 'minute'; }).value) / 60;
    var ramp = function (x, a, b) { return Math.max(0, Math.min(1, (x - a) / (b - a))); };
    return h < 12 ? 1 - ramp(h, 6.5, 8) : ramp(h, 15.5, 17);
  }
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
    /* Štědrý večer: the bulbs breathe slowly instead of blinking */
    '.xm-eve .xm-lit{animation-name:xm-lit-eve}',
    '.xm-eve .xm-glow{animation-name:xm-glow-eve}',
    '@keyframes xm-lit-eve{0%,100%{opacity:1}50%{opacity:.62}}',
    '@keyframes xm-glow-eve{0%,100%{opacity:var(--xm-gm,.85)}50%{opacity:calc(var(--xm-gm,.85) * .45)}}',
    '@keyframes xm-glow{0%,38%{opacity:var(--xm-gm,.85)}50%,88%{opacity:0}100%{opacity:var(--xm-gm,.85)}}',
    /* a bulb not switched on yet (more of them light up as Christmas gets closer) */
    '.xm-off .xm-lit,.xm-off .xm-glow{animation:none;opacity:0}',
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
    '.xm-ice::before{background:var(--xm-fern) 0 0/calc(min(250px,55%) * var(--xm-fk,1)) auto no-repeat,var(--xm-fern2) 100% 100%/calc(min(170px,38%) * var(--xm-fk,1)) auto no-repeat;opacity:var(--xm-fern-o,.95)}',
    /* ledové zrno, vidět jen u okrajů */
    '.xm-ice::after{background:var(--xm-grain) 0 0/180px 180px;opacity:var(--xm-grain-o,.5);-webkit-mask:radial-gradient(130% 100% at 0 0,#000 0,transparent 42%),radial-gradient(100% 90% at 100% 100%,#000 0,transparent 32%),linear-gradient(#000,transparent 12%);mask:radial-gradient(130% 100% at 0 0,#000 0,transparent 42%),radial-gradient(100% 90% at 100% 100%,#000 0,transparent 32%),linear-gradient(#000,transparent 12%)}',
    ':root{--xm-ice-rgb:225,240,255}',
    ':root[data-look="a"]{--xm-ice-rgb:90,135,190;--xm-fern-o:1;--xm-grain-o:.8}',
    /* závěj sněhu dole v okně: za obsahem, hned nad tapetou — jako sníh venku za sklem */
    /* the drift grows towards Christmas (--xm-dk: 0.5 in early November → 1 on Christmas Eve) */
    '.xm-drift{position:fixed;left:0;right:0;bottom:0;height:150px;z-index:-1;pointer-events:none;overflow:hidden}',
    '.xm-drift-strip{position:absolute;left:0;right:0;bottom:0;height:calc(55px * var(--xm-dk,1));background:url("/assets/xmas-drift-strip.webp") 0 100%/auto calc(55px * var(--xm-dk,1)) repeat-x}',
    '.xm-drift-c{position:absolute;bottom:0;height:calc(150px * var(--xm-dk,1));width:auto;max-width:none}',
    '.xm-drift .xm-l{left:-4px}',
    '.xm-drift .xm-r{right:-4px;transform:scaleX(-1)}',
    /* the photo is daylight snow: at night (dark looks) a little dimmer and bluer */
    ':root:not([data-look="a"]) .xm-drift{filter:brightness(.8) saturate(.95)}',
    '@media (max-width:640px){.xm-drift{height:96px}.xm-drift-c{height:calc(96px * var(--xm-dk,1))}.xm-drift-strip{height:calc(36px * var(--xm-dk,1));background-size:auto calc(36px * var(--xm-dk,1))}}',
    /* evening: the wallpaper dims a little so the lights glow (dark looks only) */
    '.xm-dusk{position:fixed;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(120% 90% at 50% 0,rgba(4,8,20,.15),rgba(4,8,20,.45));opacity:var(--xm-night,0);transition:opacity 4s}',
    ':root[data-look="a"] .xm-dusk{display:none}',
    /* vánoční stromek v pozadí (za obsahem, stojí v závěji vpravo dole); zdobí se postupně */
    '.xm-tree{position:fixed;right:5vw;bottom:calc(30px * var(--xm-dk,1));height:min(320px,38vh);aspect-ratio:330/576;z-index:-1;pointer-events:none;transition:opacity 2s}',
    '.xm-tree-img{position:absolute;inset:0;width:100%;height:100%}',
    ':root:not([data-look="a"]) .xm-tree-img{filter:brightness(.82) saturate(.9)}',
    '.xm-orn{position:absolute;width:9%;transform:translate(-50%,-20%) rotate(var(--r,0deg));filter:drop-shadow(0 1px 1px rgba(0,0,0,.35))}',
    '.xm-tl{position:absolute;width:1.6%;aspect-ratio:1;border-radius:50%;transform:translate(-50%,-50%);background:#fff3c4;box-shadow:0 0 4px 1px rgba(255,214,120,calc(var(--xm-gm,.85) * .9)),0 0 10px 3px rgba(255,190,90,calc(var(--xm-gm,.85) * .45));animation:xm-twinkle var(--d,2.6s) ease-in-out infinite;animation-delay:var(--o,0s)}',
    '@keyframes xm-twinkle{0%,100%{opacity:1}50%{opacity:.45}}',
    '.xm-star{position:absolute;width:15%;left:50%;top:0;transform:translate(-50%,-55%);filter:drop-shadow(0 0 6px rgba(255,210,110,.9)) drop-shadow(0 0 14px rgba(255,190,80,calc(var(--xm-gm,.85) * .7)))}',
    '.xm-gifts{position:absolute;bottom:-1%;left:60%;width:88%;transform:translateX(-50%)}',
    'html.g-lite .xm-tl{animation:none}',
    '@media (prefers-reduced-motion:reduce){.xm-tl{animation:none}}',
    '@media (max-width:900px){.xm-tree{display:none}}',
    /* Santa se soby: občas proletí v pozadí (za obsahem), sobi běží — nohy v cvalu */
    '.xm-santa{position:fixed;left:0;top:var(--y,14vh);width:min(230px,30vw);z-index:-1;pointer-events:none;animation:xm-santa-x var(--t,13s) linear forwards}',
    '.xm-santa-arc{animation:xm-santa-y var(--t,13s) ease-in-out forwards}',
    '.xm-santa svg{display:block;width:100%;overflow:visible;filter:drop-shadow(0 0 3px rgba(255,214,120,.55)) drop-shadow(0 0 10px rgba(255,190,90,calc(var(--xm-gm,.85) * .4)))}',
    ':root[data-look="a"] .xm-santa svg{filter:drop-shadow(0 1px 2px rgba(40,30,10,.35))}',
    '@keyframes xm-santa-x{from{transform:translateX(-30vw)}to{transform:translateX(115vw)}}',
    '@keyframes xm-santa-y{0%{transform:translateY(40px) rotate(-4deg)}50%{transform:translateY(-18px) rotate(0deg)}100%{transform:translateY(26px) rotate(3deg)}}',
    '.xm-leg-f{animation:xm-leg-f .52s linear infinite}',
    '.xm-leg-b{animation:xm-leg-b .52s linear infinite}',
    '.xm-shin-f{animation:xm-shin-f .52s linear infinite}',
    '.xm-shin-b{animation:xm-shin-b .52s linear infinite}',
    '.xm-deer{animation:xm-deer-bob .52s ease-in-out infinite}',
    '.xm-sleigh{animation:xm-sleigh 1.6s ease-in-out infinite}',
    '@keyframes xm-leg-f{0%{transform:rotate(42deg)}45%{transform:rotate(-38deg)}70%{transform:rotate(-10deg)}100%{transform:rotate(42deg)}}',
    '@keyframes xm-shin-f{0%{transform:rotate(-12deg)}30%{transform:rotate(-8deg)}55%{transform:rotate(-95deg)}80%{transform:rotate(-60deg)}100%{transform:rotate(-12deg)}}',
    '@keyframes xm-leg-b{0%{transform:rotate(-40deg)}50%{transform:rotate(36deg)}75%{transform:rotate(10deg)}100%{transform:rotate(-40deg)}}',
    '@keyframes xm-shin-b{0%{transform:rotate(20deg)}35%{transform:rotate(75deg)}60%{transform:rotate(30deg)}100%{transform:rotate(20deg)}}',
    '@keyframes xm-deer-bob{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-2.4px) rotate(2deg)}}',
    '@keyframes xm-sleigh{0%,100%{transform:translateY(0) rotate(-1.5deg)}50%{transform:translateY(2px) rotate(1.5deg)}}',
    '.xm-spark{position:fixed;width:4px;height:4px;border-radius:50%;z-index:-1;pointer-events:none;background:#fff2c2;box-shadow:0 0 6px 2px rgba(255,205,110,.8);animation:xm-spark 1.6s ease-out forwards}',
    ':root[data-look="a"] .xm-spark{background:#e2a93a;box-shadow:0 0 4px 1px rgba(200,140,30,.6)}',
    '@keyframes xm-spark{from{opacity:1;transform:translate(0,0) scale(1)}to{opacity:0;transform:translate(var(--dx,-10px),22px) scale(.3)}}',
    /* adventní věnec: a candle lights up every advent Sunday */
    '.xm-wreath{position:absolute;right:6px;top:50%;width:46px;height:38px;transform:translateY(-50%);pointer-events:none}',
    '.ph-brand .xm-wreath{position:static;transform:none;margin-left:6px;flex:none}',
    '.xm-flame{transform-box:fill-box;transform-origin:50% 100%;animation:xm-flicker 1.6s ease-in-out infinite alternate}',
    '.xm-flame-glow{animation:xm-flicker-glow 1.6s ease-in-out infinite alternate}',
    '@keyframes xm-flicker{0%{transform:scale(1,1) rotate(-2deg)}35%{transform:scale(.92,1.08) rotate(2deg)}70%{transform:scale(1.05,.94) rotate(-1deg)}100%{transform:scale(.96,1.04) rotate(1.5deg)}}',
    '@keyframes xm-flicker-glow{0%{opacity:.75}50%{opacity:1}100%{opacity:.82}}',
    'html.g-lite .xm-flame,html.g-lite .xm-flame-glow{animation:none}',
    '@media (prefers-reduced-motion:reduce){.xm-flame,.xm-flame-glow{animation:none}}',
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
  // Štědrý večer: warm white and gold only
  if (EVE) COLORS = [['#ffd27a', '#fff6dc', '#8a5a12'], ['#ffe6a6', '#fffaf0', '#7a6630'], ['#ffbf55', '#fff0cc', '#7a4a00']];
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
    // early November: 2 bulbs a swag, by Christmas Eve 6 (on a phone 2 → 4); a share of them
    // only lights up as Christmas gets closer (half in November, all of them from mid-December)
    var sag = small ? 12 : 16, top = -1, perSwag = Math.round(small ? 2 + PROGRESS * 2 : 2 + PROGRESS * 4);
    var litShare = Math.min(1, 0.5 + PROGRESS * 0.65);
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
        var dur = EVE ? '5.6' : '3.2';
        var offset = (-(group * Number(dur) / 3) - Math.random() * 0.2).toFixed(2);
        if (((n * 0.6180339887) % 1) <= litShare) BULBS.push({ x: px, y: py, color: COLORS[c][0], group: group });
        var s1 = small ? 0.82 : 1;
        var off = ((n * 0.6180339887) % 1) > litShare; // spread evenly along the string
        bulbs += '<g' + (off ? ' class="xm-off"' : '') + ' transform="translate(' + px.toFixed(1) + ' ' + py.toFixed(1) + ') rotate(' + angle.toFixed(1) + ') scale(' + s1 + ')" style="--xm-d:' + dur + 's;--xm-o:' + offset + 's">'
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
      return { vx: 0, vy: 0, x: Math.random() * W, y: anywhere ? Math.random() * H : -12, depth: depth, v: [0.25, 0.45, 0.8][depth] * (0.8 + Math.random() * 0.4),
        sway: Math.random() * Math.PI * 2, swaySpeed: 0.004 + Math.random() * 0.008, o: [0.35, 0.55, 0.7][depth] * (LIGHT ? 1.15 : 1) * (0.75 + Math.random() * 0.25) };
    }
    function size() {
      W = innerWidth; H = innerHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var want = Math.round(Math.min(90, W / 18) * (0.35 + PROGRESS * 0.75)); // light in November, heavier by Christmas
      while (flakes.length < want) flakes.push(flake(true));
      flakes.length = want;
    }
    var last = 0, wind = 0;
    // where the pointer is and how fast it moves (it fades out a moment after it stops)
    var pointer = { x: 0, y: 0, vx: 0, vy: 0, speed: 0, on: false, t: 0 };
    addEventListener('pointermove', function (e) {
      var now = performance.now(), dtp = Math.max(8, now - pointer.t);
      pointer.vx = (e.clientX - pointer.x) / dtp * 16; pointer.vy = (e.clientY - pointer.y) / dtp * 16;
      pointer.speed = Math.min(40, Math.hypot(pointer.vx, pointer.vy));
      pointer.x = e.clientX; pointer.y = e.clientY; pointer.t = now; pointer.on = true;
    }, { passive: true });
    addEventListener('pointerleave', function () { pointer.on = false; });
    function frame(t) {
      if (pointer.on && performance.now() - pointer.t > 400) pointer.on = false;
      if (root.classList.contains('g-lite')) { canvas.remove(); return; }
      var dt = Math.min(50, t - (last || t)) / 16; last = t;
      wind = Math.sin(t / 9000) * 0.25;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.sway += f.swaySpeed * dt;
        // the pointer stirs the flakes near it: pushed away, then they settle back into falling
        if (pointer.on) {
          var dx = f.x - pointer.x, dy = f.y - pointer.y, dist2 = dx * dx + dy * dy, R = 110;
          if (dist2 < R * R && dist2 > 1) {
            var dist = Math.sqrt(dist2), push = (1 - dist / R) * (0.9 + pointer.speed * 0.06) * (f.depth + 1) * 0.5;
            f.vx += dx / dist * push + pointer.vx * 0.012 * (1 - dist / R);
            f.vy += dy / dist * push * 0.7 + pointer.vy * 0.012 * (1 - dist / R);
          }
        }
        f.vx *= Math.pow(0.94, dt); f.vy *= Math.pow(0.94, dt);
        f.y += (f.v + f.vy) * dt;
        f.x += (Math.sin(f.sway) * 0.3 + wind * (f.depth + 1) * 0.5 + f.vx) * dt;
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
  // Window frost, grown once on a canvas: a frozen, grainy haze creeping in from the corner
  // with an uneven edge, and from that edge short, dense feather crystals (a stem with many
  // tiny barbs at 60°, like real frost ferns), plus a few glinting crystals.
  function fernImage(w, h, seed) {
    var c = document.createElement('canvas');
    var dpr = 2;
    c.width = w * dpr; c.height = h * dpr;
    var g = c.getContext('2d');
    g.scale(dpr, dpr);
    var rnd = (function (a) { return function () { a = (a * 16807) % 2147483647; return (a - 1) / 2147483646; }; })(seed);
    var col = function (a) { return 'rgba(' + FROST_RGB + ',' + a.toFixed(3) + ')'; };
    // the reach of the haze at each angle (0 = along the top edge, 90° = down the side)
    var reach = [], N = 48;
    for (var i = 0; i <= N; i++) reach.push(w * (0.26 + rnd() * 0.12) * (0.9 + 0.25 * Math.sin(i / N * Math.PI * 3 + seed)));
    for (i = 1; i < N; i++) reach[i] = (reach[i - 1] + reach[i] * 2 + reach[i + 1]) / 4; // smooth
    var reachAt = function (ang) { var f = ang / (Math.PI / 2) * N, k = Math.min(N - 1, Math.floor(f)); return reach[k] + (reach[k + 1] - reach[k]) * (f - k); };
    // 1) the frozen haze: many soft grains, denser towards the corner
    for (i = 0; i < 2600; i++) {
      var ang = rnd() * Math.PI / 2, rmax = reachAt(ang), r = rmax * Math.pow(rnd(), 0.75);
      var x = Math.cos(ang) * r, y = Math.sin(ang) * r * (h / w) * 1.25;
      var near = 1 - r / rmax;
      g.fillStyle = col((0.05 + near * 0.16) * (0.5 + rnd()));
      var s = 0.6 + rnd() * 1.8;
      g.beginPath(); g.ellipse(x, y, s, s * (0.5 + rnd() * 0.6), rnd() * Math.PI, 0, Math.PI * 2); g.fill();
    }
    // 2) feather crystals growing out of the haze edge
    g.lineCap = 'round';
    function feather(x0, y0, dir, len, width) {
      var steps = Math.max(6, Math.round(len / 1.8)), x = x0, y = y0, a = dir, bend = (rnd() - 0.5) * 0.06;
      for (var k = 1; k <= steps; k++) {
        var t = k / steps;
        a += bend + (rnd() - 0.5) * 0.1; // fronds curl a little
        var nx = x + Math.cos(a) * len / steps, ny = y + Math.sin(a) * len / steps;
        g.strokeStyle = col(0.55 * (1 - t * 0.6)); g.lineWidth = width * (1 - t * 0.7);
        g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
        // barbs on both sides at ±60°, longest in the middle of the frond, shortest at the tip
        var barb = len * 0.26 * Math.sin(Math.PI * Math.min(1, t * 1.15)) * (0.75 + rnd() * 0.5);
        [-1, 1].forEach(function (side) {
          if (rnd() < 0.12) return;
          var ba = a + side * (0.9 + rnd() * 0.35), bl = barb * (0.55 + rnd() * 0.7);
          g.strokeStyle = col(0.42 * (1 - t * 0.5)); g.lineWidth = Math.max(0.35, width * 0.45);
          g.beginPath(); g.moveTo(nx, ny); g.lineTo(nx + Math.cos(ba) * bl, ny + Math.sin(ba) * bl); g.stroke();
          // tiny sub-barbs on the longer barbs
          if (bl > 5) for (var q = 0.35; q < 1; q += 0.3) {
            var px = nx + Math.cos(ba) * bl * q, py = ny + Math.sin(ba) * bl * q, sl = bl * 0.28 * (1 - q);
            g.lineWidth = 0.3; g.strokeStyle = col(0.3);
            g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(ba - side * Math.PI / 3) * sl, py + Math.sin(ba - side * Math.PI / 3) * sl); g.stroke();
          }
        });
        x = nx; y = ny;
      }
    }
    var fronds = 16;
    for (i = 0; i < fronds; i++) {
      var fa = (i + 0.3 + rnd() * 0.4) / fronds * (Math.PI / 2), fr = reachAt(fa) * (0.55 + rnd() * 0.3);
      var fx = Math.cos(fa) * fr, fy = Math.sin(fa) * fr * (h / w) * 1.25;
      feather(fx, fy, fa + (rnd() - 0.5) * 0.9, w * (0.07 + rnd() * 0.14), 0.85 + rnd() * 0.4);
      if (rnd() < 0.45) feather(fx, fy, fa + (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.3), w * (0.06 + rnd() * 0.08), 0.7); // a side frond
    }
    // 3) a few glinting crystals
    for (i = 0; i < 26; i++) {
      var ga = rnd() * Math.PI / 2, gr = reachAt(ga) * Math.pow(rnd(), 0.6), gx = Math.cos(ga) * gr, gy = Math.sin(ga) * gr * (h / w) * 1.25, gs = 0.8 + rnd() * 1.4;
      g.strokeStyle = col(0.7); g.lineWidth = 0.45;
      for (var arm = 0; arm < 3; arm++) { var aa = arm * Math.PI / 3; g.beginPath(); g.moveTo(gx - Math.cos(aa) * gs, gy - Math.sin(aa) * gs); g.lineTo(gx + Math.cos(aa) * gs, gy + Math.sin(aa) * gs); g.stroke(); }
    }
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

  // ---------- adventní věnec ----------
  // a fir ring with berries and four candles; one more burns every advent Sunday
  function wreathSvg(lit) {
    var out = '<svg class="xm-wreath" viewBox="0 0 46 38" aria-hidden="true"><defs>'
      + '<radialGradient id="xmFlameG" cx=".5" cy=".7" r=".6"><stop offset="0" stop-color="#fff7d1"/><stop offset=".45" stop-color="#ffc24a"/><stop offset="1" stop-color="#ff7a1a" stop-opacity="0"/></radialGradient>'
      + '<radialGradient id="xmHaloG"><stop offset="0" stop-color="#ffb84d" stop-opacity=".55"/><stop offset="1" stop-color="#ffb84d" stop-opacity="0"/></radialGradient>'
      + '<linearGradient id="xmCandleG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8f1020"/><stop offset=".45" stop-color="#d42a3c"/><stop offset="1" stop-color="#7a0d1b"/></linearGradient></defs>';
    // the fir ring (seen a little from above): needles as short strokes round an ellipse
    var needles = '';
    for (var i = 0; i < 70; i++) {
      var a = i / 70 * Math.PI * 2, rx = 18 + Math.sin(i * 1.7) * 1.2, ry = 6.5 + Math.cos(i * 2.3) * 0.8;
      var x = 23 + Math.cos(a) * rx, y = 29 + Math.sin(a) * ry, d = a + Math.PI / 2 + Math.sin(i) * 0.6;
      needles += '<path d="M' + (x - Math.cos(d) * 3).toFixed(1) + ' ' + (y - Math.sin(d) * 1.6).toFixed(1) + ' L' + (x + Math.cos(d) * 3).toFixed(1) + ' ' + (y + Math.sin(d) * 1.6).toFixed(1) + '" stroke="' + (i % 3 ? '#1f5a3b' : '#2f7a4f') + '" stroke-width="1.6" stroke-linecap="round"/>';
    }
    var ring = '<ellipse cx="23" cy="29" rx="18" ry="6.5" fill="none" stroke="#173f2a" stroke-width="5"/>' + needles
      + [[9, 31], [17, 35], [30, 34.5], [38, 30], [14, 24.5], [33, 24.5]].map(function (b) { return '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="1.3" fill="#d81b2c"/><circle cx="' + (b[0] - 0.4) + '" cy="' + (b[1] - 0.4) + '" r=".4" fill="#ff9aa2"/>'; }).join('');
    // four candles: two at the back (smaller, higher), two at the front; lit in advent order
    var candles = [{ x: 13, y: 24, h: 9 }, { x: 33, y: 24, h: 9 }, { x: 18, y: 31, h: 11 }, { x: 29, y: 31, h: 11 }];
    var order = [2, 0, 1, 3]; // 1st Sunday front-left, 2nd back-left, 3rd back-right, 4th front-right
    var back = '', front = '';
    candles.forEach(function (cd, idx) {
      var on = order.indexOf(idx) < lit;
      var w = cd.h > 10 ? 4.2 : 3.6, top = cd.y - cd.h;
      var g = '<rect x="' + (cd.x - w / 2) + '" y="' + top + '" width="' + w + '" height="' + cd.h + '" rx="1" fill="url(#xmCandleG)"/><ellipse cx="' + cd.x + '" cy="' + top + '" rx="' + (w / 2) + '" ry=".8" fill="#e5485a"/>'
        + '<path d="M' + cd.x + ' ' + top + 'v-1.6" stroke="#2a1a12" stroke-width=".5"/>';
      if (on) g += '<circle class="xm-flame-glow" cx="' + cd.x + '" cy="' + (top - 3.5) + '" r="6" fill="url(#xmHaloG)"/>'
        + '<path class="xm-flame" d="M' + cd.x + ' ' + (top - 7) + ' C' + (cd.x + 1.8) + ' ' + (top - 4.5) + ' ' + (cd.x + 1.6) + ' ' + (top - 1.4) + ' ' + cd.x + ' ' + (top - 1.2) + ' C' + (cd.x - 1.6) + ' ' + (top - 1.4) + ' ' + (cd.x - 1.8) + ' ' + (top - 4.5) + ' ' + cd.x + ' ' + (top - 7) + ' Z" fill="url(#xmFlameG)" style="animation-delay:-' + (idx * 0.37).toFixed(2) + 's"/>';
      if (idx < 2) back += g; else front += g;
    });
    return out + back + ring + front + '</svg>';
  }
  function wreath() {
    var title = 'Adventní věnec' + (ADVENT ? ' — ' + ADVENT + '. adventní neděle' : '');
    document.querySelectorAll('.sidebar .brand, .ph-brand').forEach(function (brand) {
      if (brand.querySelector('.xm-wreath')) return;
      if (!brand.classList.contains('ph-brand') && getComputedStyle(brand).position === 'static') brand.style.position = 'relative';
      brand.insertAdjacentHTML('beforeend', wreathSvg(ADVENT));
      brand.querySelector('.xm-wreath').insertAdjacentHTML('afterbegin', '<title>' + title + '</title>');
    });
  }

  // ---------- vánoční stromek ----------
  // A spruce (Pixabay photo) fades in from mid-November to the 1st advent Sunday; from 1 December
  // one ornament a day (24 by Christmas Eve), from St Nicholas' day a string of lights winds round
  // it, the star goes on top on the 4th advent Sunday, presents appear on Christmas Eve.
  // Points are where things can hang, measured on the photo (% of its width / height).
  var TREE = {"w":659,"h":1150,"orn":[[53.1,55.8],[35.8,50.6],[74.1,45.4],[45.8,62.6],[49.5,82.4],[48.6,72.0],[82.2,65.2],[41.3,31.8],[71.3,59.5],[57.7,41.7],[60.4,19.3],[54.0,30.8],[51.3,14.1],[79.5,80.3],[36.7,80.3],[68.6,70.4],[33.1,67.3],[19.4,72.0],[23.1,80.3],[56.8,68.3],[81.3,73.6],[35.8,43.3],[29.4,56.9],[78.6,53.2]],"lights":[[50.5,12.2,1.0],[52.2,12.8,0.95],[55.9,13.5,0.82],[55.6,14.2,0.6],[55.7,14.8,0.33],[57.0,15.5,0.03],[42.5,22.3,-0.02],[40.7,23.0,0.28],[42.3,23.7,0.56],[42.8,24.3,0.78],[44.1,25.0,0.93],[48.8,25.6,1.0],[53.5,26.3,0.97],[56.6,27.0,0.85],[59.6,27.6,0.65],[65.4,28.3,0.39],[61.1,29.0,0.09],[39.7,35.8,-0.08],[36.3,36.5,0.23],[37.6,37.1,0.51],[41.6,37.8,0.75],[43.2,38.5,0.91],[49.2,39.1,0.99],[55.4,39.8,0.98],[59.2,40.5,0.88],[63.8,41.1,0.69],[64.9,41.8,0.44],[68.0,42.5,0.14],[29.3,49.3,-0.13],[26.8,49.9,0.17],[31.2,50.6,0.46],[35.2,51.3,0.71],[40.9,51.9,0.89],[48.0,52.6,0.99],[54.1,53.3,0.99],[60.1,53.9,0.9],[65.7,54.6,0.73],[76.1,55.3,0.49],[77.7,55.9,0.2],[78.7,56.6,-0.11],[18.5,63.4,0.12],[21.6,64.1,0.41],[25.9,64.7,0.67],[35.3,65.4,0.86],[43.3,66.1,0.98],[53.9,66.7,1.0],[63.7,67.4,0.92],[72.2,68.1,0.77],[79.8,68.7,0.53],[83.3,69.4,0.25],[82.4,70.1,-0.05],[25.3,76.9,0.06],[27.2,77.6,0.36],[27.9,78.2,0.63],[31.1,78.9,0.83],[38.6,79.6,0.96],[52.1,80.2,1.0],[63.6,80.9,0.94],[74.5,81.5,0.8],[82.9,82.2,0.58]],"top":[50.2,0.3]};
  function tree(when) {
    if (document.querySelector('.xm-tree')) return; // (also .xm-tree-front, the presents)
    when = when || NOW;
    var eve = new Date(YEAR, 11, 24), fourth = new Date(YEAR, 11, 24 - eve.getDay()), first = new Date(fourth.getTime() - 21 * 86400000);
    var t = when.getTime(), from = new Date(YEAR, 10, 15).getTime();
    var show = Math.max(0, Math.min(1, (t - from) / (first.getTime() - from)));
    if (show <= 0) return;
    var decDay = when.getMonth() === 11 ? when.getDate() : when.getMonth() === 0 ? 31 : 0;
    var ornaments = Math.min(24, decDay);
    var lights = Math.round(TREE.lights.length * Math.max(0, Math.min(1, (decDay - 5) / 19)));
    var star = t >= fourth.getTime();
    var gifts = decDay >= 24;
    var tints = ['', 'hue-rotate(-38deg) saturate(1.5) brightness(.95)', 'saturate(0) brightness(1.25)', '', 'hue-rotate(-38deg) saturate(1.5) brightness(.95)', 'hue-rotate(175deg) saturate(.9)'];
    var html = '<div class="xm-tree" aria-hidden="true" style="opacity:' + show.toFixed(2) + '"><img class="xm-tree-img" src="/assets/xmas-tree.webp" alt="">';
    // lights come on spread over the whole tree, not from the top down
    TREE.lights.filter(function (l, i) { return ((i * 0.6180339887) % 1) < lights / TREE.lights.length; }).forEach(function (l, i) {
      html += '<span class="xm-tl" style="left:' + l[0] + '%;top:' + l[1] + '%;opacity:' + (0.55 + l[2] * 0.45).toFixed(2) + ';--d:' + (2.2 + (i % 5) * 0.35).toFixed(2) + 's;--o:-' + ((i * 0.53) % 3).toFixed(2) + 's"></span>';
    });
    TREE.orn.slice(0, ornaments).forEach(function (o, i) {
      var tint = tints[i % tints.length];
      html += '<img class="xm-orn" src="/assets/xmas-bauble.webp" alt="" style="left:' + o[0] + '%;top:' + o[1] + '%;--r:' + (((i * 37) % 21) - 10) + 'deg;width:' + (7.5 + (i % 3) * 1.5) + '%' + (tint ? ';filter:' + tint + ' drop-shadow(0 1px 1px rgba(0,0,0,.35))' : '') + '">';
    });
    if (star) html += '<svg class="xm-star" viewBox="-12 -12 24 24"><defs><radialGradient id="xmStarG" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#fff8d6"/><stop offset=".5" stop-color="#ffd257"/><stop offset="1" stop-color="#c98a12"/></radialGradient></defs><path d="M0 -11 L3 -3.6 L10.9 -3.4 L4.7 1.4 L6.8 9 L0 4.6 L-6.8 9 L-4.7 1.4 L-10.9 -3.4 L-3 -3.6 Z" fill="url(#xmStarG)" stroke="#b9780c" stroke-width=".5" stroke-linejoin="round"/></svg>';
    html += '</div>';
    // the tree goes behind the snowdrift (it hides the foot of the trunk), the presents in front of it
    var drift = document.querySelector('.xm-drift');
    if (drift) drift.insertAdjacentHTML('beforebegin', html); else document.body.insertAdjacentHTML('beforeend', html);
    if (gifts) document.body.insertAdjacentHTML('beforeend', '<div class="xm-tree xm-tree-front" aria-hidden="true"><img class="xm-gifts" src="/assets/xmas-gifts.webp" alt=""></div>');
  }

  // ---------- Santa se soby ----------
  // A golden silhouette: the sleigh with Santa and his sack, four reindeer on reins. Each
  // reindeer's legs are jointed (hip/shoulder + knee) and gallop; the deer bob out of step.
  function reindeerSvg(x, y, delay, scale) {
    var d = 'animation-delay:-' + delay.toFixed(2) + 's';
    function leg(cls, sx, sy, ux, uy, lx, ly, back) {
      // upper leg from the joint (sx,sy) to the knee (ux,uy), then the shin to the hoof (lx,ly)
      return '<g class="xm-leg-' + cls + '" style="transform-origin:' + sx + 'px ' + sy + 'px;' + d + (back ? '' : '') + '">'
        + '<path d="M' + sx + ' ' + sy + ' L' + ux + ' ' + uy + '" stroke="url(#xmGold)" stroke-width="2" stroke-linecap="round"/>'
        + '<g class="xm-shin-' + cls + '" style="transform-origin:' + ux + 'px ' + uy + 'px;' + d + '"><path d="M' + ux + ' ' + uy + ' L' + lx + ' ' + ly + '" stroke="url(#xmGold)" stroke-width="1.35" stroke-linecap="round"/></g></g>';
    }
    var farDelay = function (k) { return 'animation-delay:-' + (delay + k).toFixed(2) + 's'; };
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + scale + ')"><g class="xm-deer" style="' + d + '">'
      // far legs (a touch darker, a little out of step)
      + '<g opacity=".7" style="' + farDelay(0.08) + '">' + leg('f', 9, 1, 11, 10, 10, 18).replace(/animation-delay:-[\d.]+s/g, farDelay(0.08)) + leg('b', -9, 1, -13, 9, -10, 17).replace(/animation-delay:-[\d.]+s/g, farDelay(0.08)) + '</g>'
      // tail, body, neck, head, ear, antlers
      + '<path d="M-14 -3 L-18 -7 L-16 -1 Z" fill="url(#xmGold)"/>'
      + '<path d="M-15 -1 C-15 -6 -8 -8 0 -8 C8 -8 12.5 -6.5 14 -3 C15.5 0.5 10 3.5 0 3.5 C-8 3.5 -15 3 -15 -1 Z" fill="url(#xmGold)"/>'
      + '<path d="M8 -6.5 C10 -10 12 -13 14.5 -15.5 L18.5 -14 C16 -10.5 14.5 -6 13 -2 Z" fill="url(#xmGold)"/>'
      + '<path d="M13.5 -16.5 C16.5 -19.5 21 -18.8 24.5 -15.8 L26.5 -13.6 C25 -12.4 22.5 -12.2 20.5 -12.6 L16.5 -12.8 Z" fill="url(#xmGold)"/>'
      + '<path d="M15.5 -17.5 L13 -21 L17.5 -18.5 Z" fill="url(#xmGold)"/>'
      + '<path d="M16.5 -18 L13.5 -25 L10.5 -28 M13.5 -25 L15.5 -29.5 M18.5 -18.5 L20 -26 L23.5 -29.5 M20 -26 L18 -30.5 M14.8 -21.5 L12 -22.5 M19.2 -22.5 L22 -23.8" stroke="url(#xmGold)" stroke-width="1.15" stroke-linecap="round" fill="none"/>'
      // near legs
      + leg('f', 9, 1, 11, 10, 10, 18) + leg('b', -9, 1, -13, 9, -10, 17)
      + '</g></g>';
  }
  function santaSvg() {
    var deer = [[118, 40, 0, 0.92], [158, 36, 0.13, 0.92], [198, 41, 0.26, 0.95], [238, 37, 0.39, 0.95]];
    var reins = '<path d="M72 36 Q95 30 ' + (deer[0][0] - 12) + ' ' + (deer[0][1] - 4) + ' M' + (deer[0][0] + 10) + ' ' + (deer[0][1] - 6) + ' Q' + (deer[1][0] - 20) + ' ' + (deer[1][1] - 12) + ' ' + (deer[1][0] - 12) + ' ' + (deer[1][1] - 4)
      + ' M' + (deer[1][0] + 10) + ' ' + (deer[1][1] - 6) + ' Q' + (deer[2][0] - 20) + ' ' + (deer[2][1] - 10) + ' ' + (deer[2][0] - 12) + ' ' + (deer[2][1] - 4)
      + ' M' + (deer[2][0] + 10) + ' ' + (deer[2][1] - 6) + ' Q' + (deer[3][0] - 20) + ' ' + (deer[3][1] - 12) + ' ' + (deer[3][0] - 12) + ' ' + (deer[3][1] - 4) + '" stroke="url(#xmGold)" stroke-width=".9" fill="none" opacity=".85"/>';
    var sleigh = '<g class="xm-sleigh" style="transform-origin:40px 44px">'
      // the sack, Santa (coat, head, hat with pompom, beard), the sleigh body with a curled front and the runner
      + '<path d="M18 30 C12 22 16 12 26 13 C33 14 36 22 33 30 Z" fill="url(#xmGold)" opacity=".92"/>'
      + '<path d="M34 34 C33 24 38 18 45 18 C51 18 54 24 53 33 Z" fill="url(#xmGold)"/>'
      + '<circle cx="47" cy="14.5" r="4.6" fill="url(#xmGold)"/>'
      + '<path d="M43 12.5 C44 6 50 4.5 55 8.5 L57.5 6.5 L58.5 10 C55 9.6 51 10.5 50.5 12 Z" fill="url(#xmGold)"/><circle cx="58.6" cy="6.4" r="1.6" fill="url(#xmGold)"/>'
      + '<path d="M49 17 C52 18 53.5 21 52 24 C50.5 22 49 20 49 17 Z" fill="url(#xmGold)"/>'
      + '<path d="M54 24 L64 21.5" stroke="url(#xmGold)" stroke-width="1.6" stroke-linecap="round"/>'
      + '<path d="M10 28 L62 28 C66 28 70 25 72 21 C75 16 79 18 77 23 C74 31 68 38 58 38 L20 38 C14 38 10 34 10 28 Z" fill="url(#xmGold)"/>'
      + '<path d="M14 44 L66 44 C72 44 76 41 78 37 C79.5 34.5 82 35.5 81 38 C79 43.5 74 47 66 47 L12 47 C9 47 8 45 9.5 43.5 M24 38 L22 44 M54 38 L56 44" stroke="url(#xmGold)" stroke-width="1.5" fill="none" stroke-linecap="round"/>'
      + '</g>';
    return '<svg viewBox="0 0 270 60" aria-hidden="true"><defs><linearGradient id="xmGold" x1="0" y1="0" x2="0" y2="1">'
      + (LIGHT ? '<stop offset="0" stop-color="#8a6420"/><stop offset="1" stop-color="#4f3610"/>' : '<stop offset="0" stop-color="#ffe7a3"/><stop offset=".55" stop-color="#e2b04e"/><stop offset="1" stop-color="#a5741c"/>')
      + '</linearGradient></defs>' + sleigh + reins + deer.map(function (r) { return reindeerSvg(r[0], r[1], r[2], r[3]); }).join('') + '</svg>';
  }
  var flying = false;
  function flySanta(force) {
    if (flying || (!force && (document.hidden || lite()))) return;
    flying = true;
    var t = 12 + Math.random() * 4;
    var el = document.createElement('div');
    el.className = 'xm-santa';
    el.setAttribute('aria-hidden', 'true');
    el.style.setProperty('--t', t.toFixed(1) + 's');
    el.style.setProperty('--y', (8 + Math.random() * 16).toFixed(1) + 'vh');
    el.innerHTML = '<div class="xm-santa-arc">' + santaSvg() + '</div>';
    document.body.appendChild(el);
    // a trail of golden sparks from the sleigh
    var trail = setInterval(function () {
      var r = el.firstChild.getBoundingClientRect();
      if (!r.width) return;
      var sp = document.createElement('span');
      sp.className = 'xm-spark';
      sp.style.left = (r.left + r.width * 0.06 + Math.random() * 8) + 'px';
      sp.style.top = (r.top + r.height * (0.55 + Math.random() * 0.3)) + 'px';
      sp.style.setProperty('--dx', (-(8 + Math.random() * 18)).toFixed(0) + 'px');
      document.body.appendChild(sp);
      setTimeout(function () { sp.remove(); }, 1700);
    }, 90);
    setTimeout(function () { clearInterval(trail); el.remove(); flying = false; }, t * 1000 + 200);
  }
  function santa() {
    // now and then: the first flight after a minute or two, then every 3–6 minutes
    var next = function (ms) { setTimeout(function () { flySanta(); next((180 + Math.random() * 180) * 1000); }, ms); };
    var soon = false;
    try { soon = sessionStorage.getItem('xm-santa') === 'now'; } catch (e) { /* storage blocked */ }
    next(soon ? 1500 : (60 + Math.random() * 60) * 1000);
  }

  // ---------- local copy only: a panel to try the flight and any day / hour of the season ----------
  // The sliders pretend another date and time (sessionStorage 'xm-now') and reload, so all of
  // it — snow, frost, drift, the string of lights, the wreath, the tree — is worked out for that moment.
  function devPanel() {
    if (!/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;
    var from = new Date(YEAR, 10, 1), days = Math.round((new Date(YEAR, 11, 26) - from) / 86400000);
    var faked = false;
    try { faked = !!sessionStorage.getItem('xm-now'); } catch (e) { /* storage blocked */ }
    var box = document.createElement('div');
    box.className = 'xm-dev';
    box.innerHTML = '<b>Vánoce — jen lokálně</b><button type="button" class="xm-dev-fly">✈ Spustit přelet</button>'
      + '<label>Den<input type="range" class="xm-dev-day" min="0" max="' + days + '" step="1"></label>'
      + '<label>Hodina<input type="range" class="xm-dev-hour" min="0" max="23.5" step="0.5"></label>'
      + '<span class="xm-dev-out"></span>'
      + '<button type="button" class="xm-dev-today"' + (faked ? '' : ' disabled') + '>Zpět na dnešek</button>';
    document.body.appendChild(box);
    var day = box.querySelector('.xm-dev-day'), hour = box.querySelector('.xm-dev-hour'), out = box.querySelector('.xm-dev-out');
    day.value = String(Math.max(0, Math.min(days, Math.floor((NOW - from) / 86400000))));
    hour.value = String(NOW.getHours() + (NOW.getMinutes() >= 30 ? 0.5 : 0));
    var picked = function () {
      var d = new Date(from.getTime() + Number(day.value) * 86400000);
      d.setHours(Math.floor(Number(hour.value)), Number(hour.value) % 1 ? 30 : 0, 0, 0);
      return d;
    };
    var label = function () {
      var d = picked();
      out.textContent = d.toLocaleDateString('cs-CZ', { weekday: 'short', day: 'numeric', month: 'numeric' }) + ' ' + d.toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' })
        + ' · sezóna ' + Math.round(PROGRESS * 100) + ' % · svíčky ' + ADVENT + '/4';
    };
    var go = function () {
      try { sessionStorage.setItem('xm-now', picked().toISOString()); } catch (e) { return; }
      location.reload();
    };
    [day, hour].forEach(function (input) { input.addEventListener('input', label); input.addEventListener('change', go); });
    box.querySelector('.xm-dev-fly').addEventListener('click', function () { flySanta(true); });
    box.querySelector('.xm-dev-today').addEventListener('click', function () { try { sessionStorage.removeItem('xm-now'); } catch (e) { /* storage blocked */ } location.reload(); });
    label();
    var st = document.createElement('style');
    st.textContent = '.xm-dev{position:fixed;left:14px;bottom:14px;z-index:2147483646;display:grid;gap:8px;width:260px;padding:12px 14px;border-radius:14px;background:rgba(15,22,36,.92);color:#e8eef6;font:13px/1.4 system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.4)}'
      + '.xm-dev b{font-size:12px;color:#9db0c6;font-weight:700}.xm-dev button{min-height:32px;border:0;border-radius:10px;background:#d4a23a;color:#1a1204;font-weight:700;cursor:pointer}'
      + '.xm-dev .xm-dev-today{background:rgba(255,255,255,.12);color:#e8eef6}.xm-dev button:disabled{opacity:.4;cursor:default}'
      + '.xm-dev label{display:grid;gap:2px;font-weight:600}.xm-dev input{width:100%}.xm-dev-out{color:#c8d4e3;font-size:12px}';
    document.head.appendChild(st);
  }

  // ---------- atmosphere: how far into the season, and day or night ----------
  function atmosphere() {
    root.style.setProperty('--xm-fk', (0.6 + PROGRESS * 0.6).toFixed(3));  // frost reaches further into the tiles
    root.style.setProperty('--xm-dk', (0.55 + PROGRESS * 0.45).toFixed(3)); // the drift piles higher
    var dusk = document.querySelector('.xm-dusk');
    if (!dusk) { dusk = document.createElement('div'); dusk.className = 'xm-dusk'; dusk.setAttribute('aria-hidden', 'true'); document.body.appendChild(dusk); }
    var apply = function () {
      var night = nightFactor();
      root.style.setProperty('--xm-night', night.toFixed(3));
      root.style.setProperty('--xm-gm', (0.4 + night * 0.6).toFixed(3)); // the bulbs' glow: soft by day, full at night
    };
    apply();
    setInterval(apply, 5 * 60 * 1000);
  }

  function start() {
    var flake = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 -12 24 24"><g fill="none" stroke="#000" stroke-width="1.6" stroke-linecap="round">'
      + [0, 60, 120].map(function (a) { return '<g transform="rotate(' + a + ')"><path d="M0 -10.5V10.5"/><path d="M-3 -7.5 0 -5 3 -7.5M-3 7.5 0 5 3 7.5"/></g>'; }).join('') + '</g></svg>';
    root.style.setProperty('--xm-flake', 'url("data:image/svg+xml,' + encodeURIComponent(flake) + '")');
    wipeSetup();
    frostImages();
    atmosphere();
    lights();
    snow();
    drift();
    tree();
    santa();
    devPanel();
    hats();
    wreath();
    frost();
    if (document.body.classList.contains('ph-site')) { publicSite(); frost(); }
    else {
      sidebarDecor();
      // the intranet draws its pages later — keep the hat and the frost in place
      var queued = false;
      new MutationObserver(function () {
        if (queued) return;
        queued = true;
        setTimeout(function () { queued = false; hats(); wreath(); frost(); }, 60);
      }).observe(document.body, { childList: true, subtree: true });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
