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
  if (lightQuery && lightQuery.addEventListener) {
    lightQuery.addEventListener('change', function () { if (!stored()) apply(null); });
  }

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
