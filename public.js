// Veřejný web: staré odkazy na intranet (např. „…/#staff“ z dob, kdy byl intranet
// na úvodní adrese) přesměruje na /intranet se stejnou cestou.
(() => {
  if (location.pathname === '/' && /^#[a-z]/i.test(location.hash) && location.hash !== '#obsah') {
    location.replace(`/intranet${location.hash}`);
  }
})();

// Před odesláním formuláře: okno s nabídkou oznámení (dobrovolné připojení na
// server s oznámeními), jinak stav podle ID požadavku. Bez JavaScriptu se
// formulář odešle rovnou.
(() => {
  const dialog = () => document.getElementById('ph-notify');
  document.addEventListener('submit', (event) => {
    const form = event.target;
    const box = dialog();
    if (!(form instanceof HTMLFormElement) || !form.hasAttribute('data-notify') || form.dataset.confirmed || !box || typeof box.showModal !== 'function') return;
    event.preventDefault();
    // stížnost / pochvala: the text follows the chosen radio
    const kind = form.querySelector('input[name="kind"]:checked')?.value;
    const variants = [...box.querySelectorAll('[data-variant]')];
    variants.forEach((variant, index) => { variant.hidden = variants.length > 1 ? variant.dataset.variant !== (kind || variants[0].dataset.variant) : index > 0; });
    box.showModal();
    box.querySelector('[data-variant]:not([hidden]) [data-notify-send]')?.focus();
  });
  document.addEventListener('click', (event) => {
    const send = event.target.closest('[data-notify-send]');
    const cancel = event.target.closest('[data-notify-cancel]');
    const box = dialog();
    if (!box) return;
    if (event.target === box) { box.close(); return; } // a click on the backdrop
    if (!send && !cancel) return;
    box.close();
    const form = document.querySelector('form[data-notify]');
    if (!send || !form) return;
    form.dataset.confirmed = '1';
    send.disabled = true;
    if (form.requestSubmit) form.requestSubmit(); else form.submit();
  });
})();
