/* Vzhled webu (Liquid Glass): A „Světlé sklo“, B „Tmavé sklo“, C „Noční výjezd“.
   Načítá se synchronně v <head> intranetu i veřejného webu, aby se stránka
   vykreslila rovnou ve zvolené variantě (bez probliknutí). Volba se drží
   v prohlížeči; přihlášenému ji intranet navíc ukládá na server (/api/look).
   Bez volby se řídí systémem: světlý systém → A, tmavý → B. */
(function () {
  'use strict';
  var root = document.documentElement;
  var KEY = 'ems-look';
  var LOOKS = { a: 'light', b: 'dark', c: 'dark' };
  var lightQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;

  function stored() {
    try {
      var value = localStorage.getItem(KEY);
      if (value && LOOKS[value]) return value;
      // the old light/dark switch → the closest variant
      var old = localStorage.getItem('ems-theme');
      if (old === 'light' || old === 'dark') {
        value = old === 'light' ? 'a' : 'b';
        localStorage.setItem(KEY, value);
        localStorage.removeItem('ems-theme');
        return value;
      }
    } catch (error) { /* private mode: follow the system */ }
    return null;
  }

  function apply(choice) {
    var look = LOOKS[choice] ? choice : (lightQuery && lightQuery.matches ? 'a' : 'b');
    root.setAttribute('data-look', look);
    root.setAttribute('data-look-choice', LOOKS[choice] ? choice : 'auto');
    // older styles still key light tweaks off data-theme
    root.setAttribute('data-theme', LOOKS[look]);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', look === 'a' ? '#e8f0fb' : look === 'c' ? '#070b14' : '#0a1220');
    return look;
  }

  apply(stored());

  // Efekty: 'full' / 'lite' chosen by hand, otherwise automatic — glass.js measures the frame
  // rate after load and remembers 'lite' when the browser can't keep up (Edge/Opera in battery
  // saver, no GPU acceleration). Lite = no blur behind the glass, no glow, no moving EKG.
  var FX = 'ems-effects';
  var FX_AUTO = 'ems-effects-auto';
  function fxChoice() { try { var v = localStorage.getItem(FX); return v === 'full' || v === 'lite' ? v : 'auto'; } catch (error) { return 'auto'; } }
  function fxAuto() { try { return localStorage.getItem(FX_AUTO) === 'lite'; } catch (error) { return false; } }
  function applyFx() {
    var choice = fxChoice();
    var lite = choice === 'lite' || (choice === 'auto' && fxAuto());
    root.classList.toggle('g-lite', lite);
    root.setAttribute('data-effects-choice', choice);
    return lite;
  }
  applyFx();
  if (lightQuery && lightQuery.addEventListener) {
    lightQuery.addEventListener('change', function () { if (!stored()) apply(null); });
  }

  window.emsEffects = {
    choice: fxChoice,
    lite: function () { return root.classList.contains('g-lite'); },
    set: function (choice) {
      try {
        if (choice === 'full' || choice === 'lite') localStorage.setItem(FX, choice); else localStorage.removeItem(FX);
        // back to automatic: measure again from scratch
        if (choice !== 'full' && choice !== 'lite') localStorage.removeItem(FX_AUTO);
      } catch (error) { /* only this page view */ }
      var lite = applyFx();
      document.dispatchEvent(new CustomEvent('ems-effects', { detail: { choice: fxChoice(), lite: lite } }));
      return lite;
    },
    // the measurement found the browser too slow for the full effects
    autoLite: function () {
      try { localStorage.setItem(FX_AUTO, 'lite'); } catch (error) { /* this view only */ }
      return applyFx();
    },
  };

  window.emsLook = {
    choice: function () { return stored() || 'auto'; },
    current: function () { return root.getAttribute('data-look'); },
    set: function (choice) {
      try {
        if (LOOKS[choice]) localStorage.setItem(KEY, choice);
        else localStorage.removeItem(KEY);
      } catch (error) { /* only this page view */ }
      var look = apply(choice);
      document.dispatchEvent(new CustomEvent('ems-look', { detail: { choice: LOOKS[choice] ? choice : 'auto', look: look } }));
      return look;
    },
  };
})();
