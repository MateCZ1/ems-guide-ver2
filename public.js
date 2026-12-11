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

// Ceník: search as you type (without JavaScript the whole list is simply shown)
(() => {
  const input = document.querySelector('[data-price-search]');
  if (!input) return;
  const fold = (text) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const items = [...document.querySelectorAll('[data-price-item]')].map((el) => [el, fold(el.dataset.priceItem)]);
  const sections = [...document.querySelectorAll('[data-price-section]')];
  const none = document.querySelector('[data-price-none]');
  input.addEventListener('input', () => {
    const words = fold(input.value).split(/\s+/).filter(Boolean);
    items.forEach(([el, text]) => { el.hidden = !words.every((word) => text.includes(word)); });
    sections.forEach((section) => { section.hidden = !section.querySelector('[data-price-item]:not([hidden])'); });
    if (none) none.hidden = !words.length || sections.some((section) => !section.hidden);
  });
})();

// top menu groups: open on click too (touch screens, keyboard); Esc or a click elsewhere closes
(() => {
  const groups = [...document.querySelectorAll('.ph-dd')];
  if (!groups.length) return;
  const close = (except) => groups.forEach((group) => { if (group !== except) { delete group.dataset.open; group.querySelector('.ph-dd-btn')?.setAttribute('aria-expanded', 'false'); } });
  groups.forEach((group) => {
    const button = group.querySelector('.ph-dd-btn');
    button?.addEventListener('click', () => {
      const open = !group.dataset.open;
      close(group);
      if (open) group.dataset.open = '1'; else delete group.dataset.open;
      button.setAttribute('aria-expanded', String(open));
    });
  });
  document.addEventListener('click', (event) => { if (!event.target.closest('.ph-dd')) close(); });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') close(); });
})();

// Hlavička se po odscrollování zúží; úvodní stránka: obrázek oddělení sleduje
// ukazatel a čísla se jednou napočítají.
(() => {
  const header = document.querySelector('.ph-header');
  if (header) {
    const mark = () => header.classList.toggle('is-scrolled', window.scrollY > 24);
    window.addEventListener('scroll', mark, { passive: true });
    mark();
  }
  const links = [...document.querySelectorAll('[data-stage]')];
  const frames = [...document.querySelectorAll('[data-stage-item]')];
  const show = (index) => {
    frames.forEach((frame) => frame.classList.toggle('is-on', frame.dataset.stageItem === index));
    links.forEach((link) => link.classList.toggle('is-on', link.dataset.stage === index));
  };
  links.forEach((link) => ['pointerenter', 'focus'].forEach((type) => link.addEventListener(type, () => show(link.dataset.stage))));
  if (links.length) show(links[0].dataset.stage);

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const watcher = new IntersectionObserver((entries) => entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    watcher.unobserve(entry.target);
    const el = entry.target;
    const end = Number(el.dataset.count);
    let start = 0;
    const step = (now) => {
      start ||= now;
      const t = Math.min(1, (now - start) / 1100);
      el.textContent = String(Math.round(end * (1 - (1 - t) ** 3)));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }), { threshold: .6 });
  document.querySelectorAll('[data-count]').forEach((el) => watcher.observe(el));
})();
