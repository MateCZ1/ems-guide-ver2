// Veřejný web: staré odkazy na intranet (např. „…/#staff“ z dob, kdy byl intranet
// na úvodní adrese) přesměruje na /intranet se stejnou cestou.
(() => {
  if (location.pathname === '/' && /^#[a-z]/i.test(location.hash) && location.hash !== '#obsah') {
    location.replace(`/intranet${location.hash}`);
  }
})();
