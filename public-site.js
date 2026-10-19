// Veřejný web nemocnice — bez přihlášení. Stránky se skládají na serveru (žádný
// JavaScript není potřeba), obsah spravují admini v intranetu (Administrace →
// Veřejný web). Formuláře chrání skryté pole, časový podpis, limit na IP a —
// pokud je nastavený — Cloudflare Turnstile.
//
// The worker hands in its helpers (json, escapeHtml, notify, …) so this file
// stays free of the session/login machinery.

const SITE_NAME = 'Pillbox Hill Medical Center';
const MEDIA_PREFIX = 'public/';
const IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
const NEWS_PER_PAGE = 9;
const FORM_MIN_SECONDS = 4; // a person needs at least this long to fill a form
const FORM_MAX_AGE = 6 * 3600;
// set on the first request of a fresh worker (the clock is frozen at load time on
// Cloudflare), so browsers fetch fresh styles after an update
let ASSET_VERSION = '';

const DEFAULT_SETTINGS = {
  hero_title: 'Péče, na kterou se můžete spolehnout. Ve dne i v noci.',
  hero_text: 'Pillbox Hill Medical Center je hlavní nemocnice a traumacentrum v Los Santos. Naše záchranná služba vyjíždí k pacientům po celém San Andreas 24 hodin denně.',
  address: 'Pillbox Hill, Strawberry Ave\nLos Santos, San Andreas',
  phone: '(213) 555-0199',
  email: 'info@pillboxhill.ls',
  emergency: '911',
  visiting_hours: 'Po–Ne 9:00–20:00\nJIP po domluvě s ošetřujícím lékařem',
  about: 'Poskytujeme akutní i plánovanou péči: urgentní příjem, traumacentrum, chirurgii, kardiologii, psychiatrickou krizovou intervenci a přednemocniční neodkladnou péči. Za každým zásahem stojí tým lidí, kteří svou práci dělají s nasazením a respektem k pacientům.',
  careers_text: 'Hledáme lidi, kteří se nebojí odpovědnosti a chtějí pomáhat druhým. Zaškolíme vás od základů — od prvního výjezdu až po specializaci v oddělení.',
  hero_key: '',
  recruit_guild_id: '', // Discord server applicants are added to (Kariéra login)
};
const SETTING_KEYS = Object.keys(DEFAULT_SETTINGS);
const APPLICATION_STATUS = { new: 'Přijata', review: 'Posuzujeme', interview: 'Pozvánka na pohovor', accepted: 'Přijat/a', rejected: 'Zamítnuta' };
const COMPLAINT_STATUS = { new: 'Přijata', investigating: 'Prošetřujeme', resolved: 'Vyřízena', rejected: 'Zamítnuta' };
// department form entries as the applicant sees them
const FORM_STATUS = { new: 'Přijata — čeká na vyřízení', checked: 'Vyřízena', returned: 'Vrácena' };
const FORM_PENDING_MAX = 3; // unhandled requests per person and form

export function createPublicSite(h) {
  const esc = h.escapeHtml;

  // ---------- small helpers ----------
  const nowIso = () => new Date().toISOString();
  const czDate = (iso) => (iso ? new Date(iso).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Prague' }) : '');
  const nl2br = (text) => esc(text || '').replace(/\n/g, '<br>');
  const slugify = (text) => String(text || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70) || 'clanek';
  const randomCode = () => {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const bytes = crypto.getRandomValues(new Uint8Array(8));
    return [...bytes].map((b) => alphabet[b % alphabet.length]).join('').replace(/^(.{4})/, '$1-');
  };
  const media = (key) => (key ? `/media/${key.slice(MEDIA_PREFIX.length)}` : '');
  const initials = (name) => String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

  // Markdown as the intranet editor stores it: headings, bold, italic, __underline__,
  // ~~strike~~, links, lists, quotes, paragraphs.
  function markdown(source) {
    const inline = (text) => esc(text)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/__(.+?)__/g, '<u>$1</u>')
      .replace(/~~(.+?)~~/g, '<s>$1</s>')
      .replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, '$1<em>$2</em>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\)/g, '<a href="$2" rel="noopener">$1</a>');
    const lines = String(source || '').replace(/\r/g, '').split('\n');
    const out = []; let list = null; let para = [];
    const flushPara = () => { if (para.length) { out.push(`<p>${para.map(inline).join('<br>')}</p>`); para = []; } };
    const flushList = () => { if (list) { out.push(`<${list.tag}>${list.items.map((i) => `<li>${inline(i)}</li>`).join('')}</${list.tag}>`); list = null; } };
    for (const raw of lines) {
      const line = raw.trimEnd();
      let m;
      if (!line.trim()) { flushPara(); flushList(); continue; }
      if ((m = line.match(/^(#{1,3})\s+(.*)$/))) { flushPara(); flushList(); const level = Math.min(4, m[1].length + 1); out.push(`<h${level}>${inline(m[2])}</h${level}>`); continue; }
      if ((m = line.match(/^\s*[-*]\s+(.*)$/))) { flushPara(); if (list?.tag !== 'ul') { flushList(); list = { tag: 'ul', items: [] }; } list.items.push(m[1]); continue; }
      if ((m = line.match(/^\s*\d+[.)]\s+(.*)$/))) { flushPara(); if (list?.tag !== 'ol') { flushList(); list = { tag: 'ol', items: [] }; } list.items.push(m[1]); continue; }
      if ((m = line.match(/^>\s?(.*)$/))) { flushPara(); flushList(); out.push(`<blockquote>${inline(m[1])}</blockquote>`); continue; }
      flushList(); para.push(line);
    }
    flushPara(); flushList();
    return out.join('\n');
  }
  const plain = (source, max = 180) => {
    const text = String(source || '').replace(/[#>*_~`\[\]()]/g, '').replace(/\s+/g, ' ').trim();
    return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
  };

  async function loadSettings(env) {
    const settings = { ...DEFAULT_SETTINGS };
    try {
      const { results } = await env.DB.prepare('SELECT key, value FROM public_settings').all();
      for (const row of (results || [])) if (row.value !== null && row.key in settings) settings[row.key] = row.value;
    } catch { /* before the migration: defaults */ }
    return settings;
  }

  // ---------- form protection ----------
  async function hmac(env, value) {
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(env.SESSION_SECRET || 'dev')), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(value)));
    return [...sig.slice(0, 12)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  async function formToken(env, form) {
    const ts = Math.floor(Date.now() / 1000);
    return `${ts}.${await hmac(env, `${form}:${ts}`)}`;
  }
  const turnstileOn = (env) => Boolean(String(env.TURNSTILE_SITE_KEY || '').trim() && String(env.TURNSTILE_SECRET || '').trim());
  async function guardForm(request, env, form, data) {
    if (String(data.get('website') || '').trim()) return 'spam';
    const [tsRaw, sig] = String(data.get('t') || '').split('.');
    const ts = Number(tsRaw);
    const age = Math.floor(Date.now() / 1000) - ts;
    if (!ts || !sig || sig !== await hmac(env, `${form}:${ts}`)) return 'Formulář vypršel. Načtěte stránku znovu a odešlete ho ještě jednou.';
    if (age < FORM_MIN_SECONDS) return 'spam';
    if (age > FORM_MAX_AGE) return 'Formulář vypršel. Načtěte stránku znovu a odešlete ho ještě jednou.';
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (await h.rateLimited(env, 'LOGIN_LIMITER', `public-form:${ip}`)) return 'Odesíláte příliš často. Zkuste to prosím za chvíli.';
    if (turnstileOn(env)) {
      const token = String(data.get('cf-turnstile-response') || '');
      try {
        const body = new FormData();
        body.append('secret', String(env.TURNSTILE_SECRET).trim());
        body.append('response', token);
        body.append('remoteip', ip);
        const result = await (await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body })).json();
        if (!result.success) return 'Ověření, že nejste robot, se nepovedlo. Zkuste to znovu.';
      } catch {
        return 'Ověření, že nejste robot, teď nefunguje. Zkuste to za chvíli.';
      }
    }
    return null;
  }
  const protectFields = async (env, form) => `<input type="hidden" name="t" value="${await formToken(env, form)}">
    <div class="ph-trap" aria-hidden="true"><label>Web <input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
    ${turnstileOn(env) ? `<div class="cf-turnstile" data-sitekey="${esc(String(env.TURNSTILE_SITE_KEY).trim())}" data-language="cs"></div>` : ''}`;

  // ---------- page shell ----------
  const NAV = [['/', 'Domů'], ['/aktuality', 'Aktuality'], ['/oddeleni', 'Oddělení'], ['/vedeni', 'Vedení'], ['/kariera', 'Kariéra'], ['/stiznosti', 'Stížnosti a pochvaly'], ['/kontakt', 'Kontakt']];
  function page(env, settings, { title, path, body, description }) {
    ASSET_VERSION ||= Date.now().toString(36);
    const fullTitle = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} — nemocnice a záchranná služba Los Santos`;
    const active = (href) => (href === '/' ? path === '/' : path === href || path.startsWith(`${href}/`));
    const html = `<!doctype html><html lang="cs"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description || plain(settings.hero_text, 155))}">
<link rel="icon" type="image/png" href="/assets/server-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap">
<link rel="stylesheet" href="/public.css?v=${ASSET_VERSION}">
<script src="/public.js?v=${ASSET_VERSION}" defer></script>
${turnstileOn(env) ? '<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>' : ''}
</head><body>
<a class="ph-skip" href="#obsah">Přeskočit na obsah</a>
<div class="ph-alert"><div class="ph-wrap"><span class="ph-alert-dot" aria-hidden="true"></span><span><b>Ohrožení života?</b> Volejte <a href="tel:${esc(settings.emergency)}">${esc(settings.emergency)}</a><span class="ph-hide-sm"> — urgentní příjem je otevřený nonstop</span></span></div></div>
<header class="ph-header"><div class="ph-wrap ph-header-bar">
  <a class="ph-brand" href="/"><img src="/assets/server-icon.png" alt="" width="40" height="40"><span><b>Pillbox Hill</b><small>Medical Center</small></span></a>
  <input type="checkbox" id="ph-menu" class="ph-menu-toggle" aria-label="Menu"><label for="ph-menu" class="ph-menu-btn" aria-hidden="true"><span></span></label>
  <nav class="ph-nav" aria-label="Hlavní menu">${NAV.filter(([href]) => href !== '/').map(([href, label]) => `<a href="${href}"${active(href) ? ' aria-current="page"' : ''}>${label}</a>`).join('')}<a class="ph-staff" href="/intranet">Pro zaměstnance</a></nav>
</div></header>
<main id="obsah">${body}</main>
<footer class="ph-footer"><div class="ph-wrap ph-foot-cta">
  <div><p class="ph-eyebrow">Jsme tu pro vás</p><h2>Potřebujete pomoc nebo informace?</h2></div>
  <div class="ph-actions"><a class="ph-btn light" href="/kontakt">Kontaktujte nás</a><a class="ph-btn ghost light" href="tel:${esc(settings.emergency)}">Tísňová linka ${esc(settings.emergency)}</a></div>
</div><div class="ph-wrap ph-foot-grid">
  <div class="ph-foot-brand"><img src="/assets/server-icon.png" alt="" width="44" height="44"><div><b>${SITE_NAME}</b><p>${nl2br(settings.address)}</p></div></div>
  <div><h3>Kontakt</h3><p>Tísňová linka <a href="tel:${esc(settings.emergency)}">${esc(settings.emergency)}</a><br>Recepce <a href="tel:${esc(settings.phone.replace(/[^\d+]/g, ''))}">${esc(settings.phone)}</a><br><a href="mailto:${esc(settings.email)}">${esc(settings.email)}</a></p></div>
  <div><h3>Návštěvní hodiny</h3><p>${nl2br(settings.visiting_hours)}</p></div>
  <div><h3>Pro veřejnost</h3><p><a href="/kariera">Volná místa</a><br><a href="/stiznosti">Stížnosti a pochvaly</a><br><a href="/kontakt">Napište vedení</a></p></div>
</div><div class="ph-wrap ph-legal"><span>© ${new Date().getFullYear()} ${SITE_NAME} · Los Santos, San Andreas</span><span>Fiktivní nemocnice herního světa GTA RP.</span></div></footer>
</body></html>`;
    return html;
  }
  const privateRespond = (html, status = 200) => new Response(html, { status, headers: publicHeaders('text/html; charset=utf-8', 'private, no-store') });
  const respond = (html, status = 200) => new Response(html, { status, headers: publicHeaders('text/html; charset=utf-8', status === 200 ? 'public, max-age=60' : 'no-store') });
  function publicHeaders(type, cache = 'no-store') {
    const turnstile = 'https://challenges.cloudflare.com';
    return {
      'Content-Type': type, 'Cache-Control': cache,
      'Content-Security-Policy': `default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'self' ${turnstile}; frame-src ${turnstile}; connect-src 'self' ${turnstile}; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`,
      'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    };
  }
  const notFound = async (env) => respond(page(env, await loadSettings(env), { title: 'Stránka nenalezena', path: '', body: `<section class="ph-section ph-wrap ph-narrow"><h1>Stránka nenalezena</h1><p>Tahle stránka neexistuje nebo byla přesunuta.</p><p><a class="ph-btn" href="/">Zpět na úvod</a></p></section>` }), 404);

  // ---------- data ----------
  async function publishedNews(env, { limit = NEWS_PER_PAGE, offset = 0 } = {}) {
    const { results } = await env.DB.prepare('SELECT * FROM public_news WHERE published = 1 AND published_at <= ?1 ORDER BY published_at DESC LIMIT ?2 OFFSET ?3').bind(nowIso(), limit, offset).all();
    return results || [];
  }
  async function publicDepartments(env) {
    const [{ results: departments }, { results: settings }, { results: chiefs }, { results: counts }] = await Promise.all([
      env.DB.prepare('SELECT id, name, sort_order FROM roster_departments ORDER BY sort_order ASC, name ASC').all(),
      env.DB.prepare('SELECT * FROM public_departments').all(),
      env.DB.prepare('SELECT d.department_id, m.full_name FROM roster_member_departments d JOIN roster_members m ON m.discord_id = d.discord_id AND m.active = 1 WHERE d.is_chief = 1').all(),
      env.DB.prepare('SELECT d.department_id, COUNT(*) AS n FROM roster_member_departments d JOIN roster_members m ON m.discord_id = d.discord_id AND m.active = 1 GROUP BY d.department_id').all(),
    ]);
    const bySetting = new Map((settings || []).map((row) => [row.department_id, row]));
    const chiefOf = new Map(); for (const row of (chiefs || [])) if (!chiefOf.has(row.department_id)) chiefOf.set(row.department_id, row.full_name);
    const countOf = new Map((counts || []).map((row) => [row.department_id, row.n]));
    return (departments || []).map((d) => ({ id: d.id, name: d.name, visible: bySetting.has(d.id) ? Boolean(bySetting.get(d.id).visible) : true, description: bySetting.get(d.id)?.description || '', photoKey: bySetting.get(d.id)?.photo_key || '', chief: chiefOf.get(d.id) || '', members: countOf.get(d.id) || 0 }));
  }
  async function publicForms(env, departmentId = null) {
    const { results } = await env.DB.prepare(`SELECT f.id, f.department_id, f.title, f.description, f.public_intro FROM department_forms f WHERE f.public = 1 ${departmentId ? 'AND f.department_id = ?1' : ''} ORDER BY f.sort_order ASC, f.title ASC`)
      .bind(...(departmentId ? [departmentId] : [])).all();
    return results || [];
  }
  async function leaders(env) {
    const { results } = await env.DB.prepare('SELECT * FROM public_leaders ORDER BY sort_order ASC, created_at ASC').all();
    return results || [];
  }

  // ---------- pieces ----------
  const newsCard = (n) => `<article class="ph-card ph-news">
    <a class="ph-news-img${n.cover_key ? '' : ' empty'}" href="/aktuality/${esc(n.slug)}" tabindex="-1" aria-hidden="true">${n.cover_key ? `<img src="${media(n.cover_key)}" alt="" loading="lazy">` : '<span></span>'}</a>
    <div class="ph-news-body">
      <p class="ph-meta">${n.category ? `<span class="ph-tag">${esc(n.category)}</span>` : ''}<time datetime="${esc(n.published_at)}">${esc(czDate(n.published_at))}</time></p>
      <h3><a href="/aktuality/${esc(n.slug)}">${esc(n.title)}</a></h3>
      <p>${esc(n.perex || plain(n.body))}</p>
    </div>
  </article>`;
  const deptIcon = (name) => {
    const n = String(name).toLowerCase();
    const path = /cardio|kardio|srd/.test(n) ? '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/><path d="M5 12h3l2-3 3 6 2-3h4"/>'
      : /surg|chir/.test(n) ? '<path d="M4 20 15 9"/><path d="m14 4 6 6-3 3-6-6z"/>'
        : /psych/.test(n) ? '<path d="M12 4a6 6 0 0 0-6 6c0 2 1 3 2 4v4h6v-2h2a2 2 0 0 0 2-2v-2l1.5-.5L18 9a6 6 0 0 0-6-5z"/>'
          : /anest|resus|icu|jip/.test(n) ? '<path d="M3 12h4l3-7 4 14 3-7h4"/>'
            : /fire|hasi|rescue|záchr|\bems\b|emergency|ambulance|field|terén/.test(n) ? '<path d="M3 16V8a1 1 0 0 1 1-1h10v9"/><path d="M14 10h4l3 3v3h-7"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/><path d="M8 9.5v3M6.5 11h3"/>'
              : '<path d="M12 5v14M5 12h14"/>';
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  };
  const deptCard = (d, full = false) => `<article class="ph-card ph-dept">
    <span class="ph-dept-ico">${deptIcon(d.name)}</span>
    <h3>${full ? `<a href="/oddeleni/${esc(d.id)}">${esc(d.name)}</a>` : esc(d.name)}</h3>
    ${d.description ? `<p>${esc(full ? d.description : plain(d.description, 150))}</p>` : '<p class="ph-muted">Popis oddělení připravujeme.</p>'}
    ${full && d.chief ? `<p class="ph-dept-chief"><span>Vedoucí oddělení</span>${esc(d.chief)}</p>` : ''}
    ${!full && d.members ? `<p class="ph-dept-meta">${d.members} ${d.members === 1 ? 'člen týmu' : d.members < 5 ? 'členové týmu' : 'členů týmu'}</p>` : ''}
    ${full && d.forms ? `<p class="ph-dept-forms"><a class="ph-btn small" href="/oddeleni/${esc(d.id)}#zadosti">Podat žádost online</a></p>` : ''}
  </article>`;
  const person = (l) => `<article class="ph-card ph-person">
    <div class="ph-avatar">${l.photo_key ? `<img src="${media(l.photo_key)}" alt="" loading="lazy">` : `<span>${esc(initials(l.name))}</span>`}</div>
    <h3>${esc(l.name)}</h3><p class="ph-role">${esc(l.title)}</p>
    ${l.bio ? `<p>${esc(l.bio)}</p>` : ''}
  </article>`;
  const field = (label, control, hint = '') => `<label class="ph-field"><span>${label}</span>${control}${hint ? `<small>${hint}</small>` : ''}</label>`;
  const errorBox = (error) => (error ? `<div class="ph-error" role="alert">${esc(error)}</div>` : '');

  // ---------- pages ----------
  async function home(env) {
    const settings = await loadSettings(env);
    const [news, departments, { n: staff } = { n: 0 }] = await Promise.all([
      publishedNews(env, { limit: 3 }),
      publicDepartments(env),
      env.DB.prepare('SELECT COUNT(*) AS n FROM roster_members WHERE active = 1').first(),
    ]);
    const visible = departments.filter((d) => d.visible);
    const ecg = '<svg class="ph-ecg" viewBox="0 0 1200 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 70 H380 l18 -6 l14 6 H470 l12 -52 l16 96 l14 -66 l10 22 H640 l18 -8 l16 8 H1200"/></svg>';
    const body = `
<section class="ph-hero-wrap"><div class="ph-hero${settings.hero_key ? ' has-photo' : ''}"${settings.hero_key ? ` style="--hero: url('${media(settings.hero_key)}')"` : ''}>
  ${ecg}
  <div class="ph-hero-inner">
    <div class="ph-hero-copy">
      <p class="ph-chip"><span></span>Nemocnice a záchranná služba Los Santos</p>
      <h1>${esc(settings.hero_title)}</h1>
      <p class="ph-lead">${esc(settings.hero_text)}</p>
      <div class="ph-actions"><a class="ph-btn" href="/kariera">Volná místa <span aria-hidden="true">→</span></a><a class="ph-btn ghost light" href="/kontakt">Kontaktujte nás</a></div>
    </div>
    <aside class="ph-er-card" aria-label="Urgentní příjem">
      <div class="ph-er-top"><span class="ph-er-badge">Otevřeno nonstop</span><span class="ph-er-pulse" aria-hidden="true"></span></div>
      <h2>Urgentní příjem</h2>
      <p>Při ohrožení života nečekejte a volejte tísňovou linku.</p>
      <a class="ph-er-call" href="tel:${esc(settings.emergency)}"><small>Volejte</small>${esc(settings.emergency)}</a>
      <p class="ph-er-addr">${nl2br(settings.address)}</p>
    </aside>
  </div>
</div>
<div class="ph-wrap"><div class="ph-stats">
  <div><b>24/7</b><span>urgentní příjem a výjezdy</span></div>
  <div><b>${Number(staff) || 0}</b><span>lékařů, záchranářů a sester</span></div>
  <div><b>${visible.length}</b><span>specializovaných oddělení</span></div>
  <div><b>1</b><span>traumacentrum v Los Santos</span></div>
</div></div></section>
${news.length ? `<section class="ph-section"><div class="ph-wrap">
  <div class="ph-section-head"><div><p class="ph-eyebrow">Aktuality</p><h2>Co je u nás nového</h2></div><a class="ph-link" href="/aktuality">Všechny aktuality <span aria-hidden="true">→</span></a></div>
  <div class="ph-grid ph-news-grid">${news.map(newsCard).join('')}</div>
</div></section>` : ''}
<section class="ph-section ph-soft"><div class="ph-wrap">
  <div class="ph-section-head"><div><p class="ph-eyebrow">Naše péče</p><h2>Oddělení</h2><p class="ph-intro">${esc(settings.about)}</p></div><a class="ph-link" href="/oddeleni">Všechna oddělení <span aria-hidden="true">→</span></a></div>
  <div class="ph-grid four">${visible.slice(0, 8).map((d) => deptCard(d)).join('') || '<p class="ph-muted">Oddělení připravujeme.</p>'}</div>
</div></section>
<section class="ph-section"><div class="ph-wrap">
  <div class="ph-join">
    <div class="ph-join-copy"><p class="ph-eyebrow">Kariéra</p><h2>Přidejte se k našemu týmu</h2><p>${esc(settings.careers_text)}</p><a class="ph-btn" href="/kariera">Podat přihlášku <span aria-hidden="true">→</span></a></div>
    <div class="ph-cta-cards">
      <a class="ph-mini" href="/stiznosti"><b>Stížnosti a pochvaly</b><span>Dejte nám vědět, jak jsme se o vás postarali.</span><i aria-hidden="true">→</i></a>
      <a class="ph-mini" href="/vedeni"><b>Vedení nemocnice</b><span>Kdo nemocnici řídí a jak ho kontaktovat.</span><i aria-hidden="true">→</i></a>
      <a class="ph-mini" href="/kontakt"><b>Návštěvní hodiny</b><span>${esc(String(settings.visiting_hours).split('\n')[0])}</span><i aria-hidden="true">→</i></a>
    </div>
  </div>
</div></section>`;
    return respond(page(env, settings, { title: '', path: '/', body }));
  }

  async function newsList(env, url) {
    const settings = await loadSettings(env);
    const pageNo = Math.max(1, Number(url.searchParams.get('strana')) || 1);
    const items = await publishedNews(env, { limit: NEWS_PER_PAGE + 1, offset: (pageNo - 1) * NEWS_PER_PAGE });
    const more = items.length > NEWS_PER_PAGE;
    const body = `<section class="ph-pagehead"><div class="ph-wrap"><p class="ph-eyebrow">Aktuality</p><h1>Zprávy z nemocnice</h1><p class="ph-lead">Novinky, události a důležitá oznámení pro pacienty i veřejnost.</p></div></section>
<section class="ph-section"><div class="ph-wrap">
  ${items.length ? `<div class="ph-grid three">${items.slice(0, NEWS_PER_PAGE).map(newsCard).join('')}</div>` : '<p class="ph-muted">Zatím tu nejsou žádné aktuality.</p>'}
  <nav class="ph-pager" aria-label="Stránkování">${pageNo > 1 ? `<a class="ph-btn ghost" href="/aktuality?strana=${pageNo - 1}">← Novější</a>` : '<span></span>'}${more ? `<a class="ph-btn ghost" href="/aktuality?strana=${pageNo + 1}">Starší →</a>` : ''}</nav>
</div></section>`;
    return respond(page(env, settings, { title: 'Aktuality', path: '/aktuality', body }));
  }

  async function newsDetail(env, slug) {
    const settings = await loadSettings(env);
    const n = await env.DB.prepare('SELECT * FROM public_news WHERE slug = ?1 AND published = 1 AND published_at <= ?2').bind(slug, nowIso()).first();
    if (!n) return notFound(env);
    const more = (await publishedNews(env, { limit: 4 })).filter((x) => x.id !== n.id).slice(0, 3);
    const body = `<article class="ph-article">
  <header class="ph-wrap ph-narrow"><p class="ph-meta">${n.category ? `<span class="ph-tag">${esc(n.category)}</span>` : ''}<time datetime="${esc(n.published_at)}">${esc(czDate(n.published_at))}</time></p><h1>${esc(n.title)}</h1>${n.perex ? `<p class="ph-lead">${esc(n.perex)}</p>` : ''}</header>
  ${n.cover_key ? `<figure class="ph-wrap ph-cover"><img src="${media(n.cover_key)}" alt=""></figure>` : ''}
  <div class="ph-wrap ph-narrow ph-prose">${markdown(n.body)}<p class="ph-byline">${esc(n.created_by_name || 'Tiskové oddělení')} · ${SITE_NAME}</p></div>
</article>
${more.length ? `<section class="ph-section ph-soft"><div class="ph-wrap"><div class="ph-section-head"><h2>Další aktuality</h2><a class="ph-link" href="/aktuality">Všechny →</a></div><div class="ph-grid three">${more.map(newsCard).join('')}</div></div></section>` : ''}`;
    return respond(page(env, settings, { title: n.title, path: '/aktuality', body, description: n.perex || plain(n.body, 155) }));
  }

  async function departmentsPage(env) {
    const settings = await loadSettings(env);
    const [all, forms] = await Promise.all([publicDepartments(env), publicForms(env)]);
    const formCount = new Map(); for (const f of forms) formCount.set(f.department_id, (formCount.get(f.department_id) || 0) + 1);
    const departments = all.filter((d) => d.visible).map((d) => ({ ...d, forms: formCount.get(d.id) || 0 }));
    const body = `<section class="ph-pagehead"><div class="ph-wrap"><p class="ph-eyebrow">Naše péče</p><h1>Oddělení</h1><p class="ph-lead">${esc(settings.about)}</p></div></section>
<section class="ph-section"><div class="ph-wrap"><div class="ph-grid three">${departments.map((d) => deptCard(d, true)).join('') || '<p class="ph-muted">Oddělení připravujeme.</p>'}</div></div></section>`;
    return respond(page(env, settings, { title: 'Oddělení', path: '/oddeleni', body }));
  }

  // ---------- a department's own page + its public forms ----------
  async function departmentDetail(env, id) {
    const department = (await publicDepartments(env)).find((d) => d.id === id && d.visible);
    if (!department) return notFound(env);
    const settings = await loadSettings(env);
    const forms = await publicForms(env, id);
    const body = `<section class="ph-pagehead"><div class="ph-wrap"><p class="ph-eyebrow"><a href="/oddeleni">Oddělení</a></p><h1>${esc(department.name)}</h1>${department.description ? `<p class="ph-lead">${nl2br(department.description)}</p>` : ''}</div></section>
<section class="ph-section"><div class="ph-wrap ph-split wide-right">
  <div>
    ${department.chief ? `<div class="ph-card ph-dept-side"><p class="ph-dept-chief"><span>Vedoucí oddělení</span>${esc(department.chief)}</p>${department.members ? `<p class="ph-dept-meta">${department.members} ${department.members === 1 ? 'člen týmu' : department.members < 5 ? 'členové týmu' : 'členů týmu'}</p>` : ''}</div>` : ''}
    <p><a class="ph-link" href="/oddeleni">← Všechna oddělení</a></p>
  </div>
  <div id="zadosti">
    <h2>Žádosti online</h2>
    ${forms.length ? `<div class="ph-forms">${forms.map((f) => `<article class="ph-card ph-form-tile"><h3>${esc(f.title)}</h3>${f.public_intro || f.description ? `<p>${esc(plain(f.public_intro || f.description, 220))}</p>` : ''}<a class="ph-btn" href="/formular/${esc(f.id)}">Vyplnit žádost</a></article>`).join('')}</div>`
      : '<p class="ph-muted">Toto oddělení zatím nepřijímá žádosti přes web. Obraťte se prosím na <a href="/kontakt">kontakt nemocnice</a>.</p>'}
  </div>
</div></section>`;
    return respond(page(env, settings, { title: department.name, path: '/oddeleni', body }));
  }

  async function loadPublicForm(env, id) {
    const form = await env.DB.prepare('SELECT f.*, d.name AS department_name, d.discord_role_id FROM department_forms f JOIN roster_departments d ON d.id = f.department_id WHERE f.id = ?1 AND f.public = 1').bind(id).first();
    if (!form) return null;
    let fields = [];
    try { fields = JSON.parse(form.fields || '[]'); } catch { fields = []; }
    return { ...form, fields };
  }
  function formControl(f, value) {
    const name = `f_${f.key}`;
    const req = f.required ? ' required' : '';
    const label = `${esc(f.label)}${f.required ? ' <b class="ph-req" aria-hidden="true">*</b>' : ''}`;
    if (f.type === 'heading') return `<h3 class="ph-form-heading">${esc(f.label)}</h3>`;
    if (f.type === 'checkbox') return `<label class="ph-check"><input type="checkbox" name="${name}"${value === true ? ' checked' : ''}${req}><span>${label}</span></label>`;
    const v = esc(value ?? '');
    const control = f.type === 'textarea' ? `<textarea name="${name}" rows="4" maxlength="6000"${req}>${v}</textarea>`
      : f.type === 'number' ? `<input type="number" name="${name}" step="any" value="${v}"${req}>`
        : f.type === 'date' ? `<input type="date" name="${name}" value="${v}"${req}>`
          : f.type === 'select' ? `<select name="${name}"${req}><option value="">Vyberte…</option>${(f.options || []).map((o) => `<option${o === value ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`
            : `<input name="${name}" maxlength="300" value="${v}"${req}>`;
    return field(label, control);
  }
  const DISCORD_ICON = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="currentColor"><path d="M19.6 5.3A16.5 16.5 0 0 0 15.5 4l-.5 1a15.3 15.3 0 0 0-6 0l-.5-1a16.5 16.5 0 0 0-4.1 1.3C1.8 9.2 1.1 13 1.4 16.7A16.6 16.6 0 0 0 6.5 19.3l1-1.6a10.7 10.7 0 0 1-1.6-.8l.4-.3a11.8 11.8 0 0 0 11.4 0l.4.3-1.6.8 1 1.6a16.5 16.5 0 0 0 5.1-2.6c.4-4.3-.6-8-3-11.4zM8.7 14.5c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2zm6.6 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2z"/></svg>';
  const loginGate = (here, text, title = 'Nejdřív se přihlaste') => `<div class="ph-login-gate"><h2>${esc(title)}</h2><p>${esc(text)}</p><a class="ph-btn discord" href="/prihlaseni?next=${encodeURIComponent(here)}">${DISCORD_ICON}Přihlásit se přes Discord</a></div>`;
  const visitorLine = (visitor, here) => `<p class="ph-visitor"><span class="ph-visitor-dot" aria-hidden="true"></span>Přihlášeni přes Discord jako <b>${esc(visitor.name || visitor.username)}</b>${visitor.username && visitor.name !== visitor.username ? ` <span class="ph-muted">(@${esc(visitor.username)})</span>` : ''}${visitor.employee ? '' : ` · <a href="/odhlaseni?next=${encodeURIComponent(here)}">Odhlásit</a>`}</p>`;
  async function formPage(request, env, id, { error = '', values = {}, sent = false } = {}) {
    const form = await loadPublicForm(env, id);
    if (!form) return notFound(env);
    const settings = await loadSettings(env);
    const visitor = await h.readVisitor(request, env);
    const here = `/formular/${form.id}`;
    const { results: mine } = visitor ? await env.DB.prepare("SELECT status, review_note, created_at, updated_at FROM department_form_entries WHERE form_id = ?1 AND author_id = ?2 AND source = 'public' ORDER BY created_at DESC LIMIT 10").bind(form.id, visitor.id).all() : { results: [] };
    const intro = form.public_intro || form.description || '';
    const history = (mine || []).length ? `<div class="ph-card ph-my-entries"><h3>Vaše žádosti</h3><ul>${mine.map((e) => `<li><p class="ph-status-line"><span class="ph-pill f-${esc(e.status)}">${esc(FORM_STATUS[e.status] || e.status)}</span><span>podáno ${esc(czDate(e.created_at))}</span></p>${e.review_note ? `<p class="ph-reply"><b>Odpověď oddělení:</b> ${nl2br(e.review_note)}</p>` : ''}</li>`).join('')}</ul></div>` : '';
    const signedIn = visitor ? visitorLine(visitor, here) : '';
    const formHtml = sent ? `<div class="ph-success" role="status"><h2>Žádost odeslána</h2><p>Oddělení ${esc(form.department_name)} ji dostalo a ozve se vám na Discordu. Stav žádosti uvidíte tady na stránce, když se znovu přihlásíte.</p><a class="ph-btn ghost" href="${here}">Zobrazit stav</a></div>`
      : !visitor ? loginGate(here, 'Žádost podáváte pod svým Discord účtem — díky tomu se vám oddělení ozve na správnou adresu. Z účtu si bereme jen jméno a ID, nic dalšího.')
        : `<form method="post" action="${here}" class="ph-form">
      ${errorBox(error)}
      ${form.fields.map((f) => formControl(f, values[f.key])).join('')}
      ${await protectFields(env, `dform:${form.id}`)}
      <button class="ph-btn" type="submit">Odeslat žádost</button>
    </form>`;
    const body = `<section class="ph-pagehead"><div class="ph-wrap"><p class="ph-eyebrow"><a href="/oddeleni/${esc(form.department_id)}">${esc(form.department_name)}</a></p><h1>${esc(form.title)}</h1>${intro ? `<p class="ph-lead">${nl2br(intro)}</p>` : ''}</div></section>
<section class="ph-section"><div class="ph-wrap ph-narrow">
  ${signedIn}
  ${history}
  <div class="ph-card ph-form-card">${formHtml}</div>
  <p><a class="ph-link" href="/oddeleni/${esc(form.department_id)}">← ${esc(form.department_name)}</a></p>
</div></section>`;
    return privateRespond(page(env, settings, { title: form.title, path: '/oddeleni', body }), error ? 400 : 200);
  }

  async function postDepartmentForm(request, env, id) {
    const form = await loadPublicForm(env, id);
    if (!form) return notFound(env);
    const visitor = await h.readVisitor(request, env);
    if (!visitor) return formPage(request, env, id);
    const data = await readForm(request);
    const input = {};
    for (const f of form.fields) input[f.key] = f.type === 'checkbox' ? data.get(`f_${f.key}`) === 'on' : String(data.get(`f_${f.key}`) ?? '');
    const guard = await guardForm(request, env, `dform:${form.id}`, data);
    if (guard === 'spam') return formPage(request, env, id, { sent: true });
    if (guard) return formPage(request, env, id, { error: guard, values: input });
    const { answers, missing } = h.cleanFormAnswers(form.fields, input);
    if (missing.length) return formPage(request, env, id, { error: `Vyplňte prosím: ${missing.join(', ')}.`, values: input });
    const pending = await env.DB.prepare("SELECT COUNT(*) AS n FROM department_form_entries WHERE form_id = ?1 AND author_id = ?2 AND status = 'new'").bind(form.id, visitor.id).first();
    if ((pending?.n || 0) >= FORM_PENDING_MAX) return formPage(request, env, id, { error: 'Máte u tohoto formuláře už několik nevyřízených žádostí. Počkejte prosím, až je oddělení vyřídí.', values: input });
    const member = await env.DB.prepare('SELECT full_name, tag, number FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(visitor.id).first();
    const authorName = member ? `${member.tag}-${member.number} ${member.full_name}` : (visitor.name || visitor.username).slice(0, 80);
    const entryId = crypto.randomUUID();
    const at = nowIso();
    await env.DB.prepare(
      `INSERT INTO department_form_entries (id, form_id, department_id, author_id, author_name, form_title, fields, answers, status, created_at, updated_at, source, author_contact)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, 'new', ?9, ?9, 'public', ?10)`
    ).bind(entryId, form.id, form.department_id, visitor.id, authorName, form.title, JSON.stringify(form.fields), JSON.stringify(answers), at, visitor.username || null).run();
    await tellDepartment(env, form, authorName, visitor, entryId);
    return formPage(request, env, id, { sent: true });
  }

  // bell for the department's Chiefs (and deputies with the forms right) +
  // the Discord channel, pinging the department's role (its Chiefs without one)
  async function tellDepartment(env, form, authorName, visitor, entryId) {
    try {
      const link = `department/${form.department_id}/forms/entry-${entryId}`;
      const leaders = await h.departmentLeaders(env, form.department_id, 'forms');
      for (const discordId of leaders) await h.notify(env, discordId, 'department_form', `🌐 Nová žádost z veřejného webu: „${form.title}“ od ${authorName}.`, link);
      const role = /^\d{5,25}$/.test(form.discord_role_id || '') ? String(form.discord_role_id) : null;
      const who = visitor.username ? `${authorName} (Discord @${visitor.username})` : authorName;
      await h.botNotify(env, 'public_form', [], `🌐 **Nová žádost z veřejného webu** — ${form.department_name}\n„${form.title}“ od **${who}**\n${h.siteLink(env, link)}`, null,
        { send: true, roles: role ? [role] : [], users: role ? [] : leaders.slice(0, 20), everyone: null, withDefaultRole: true });
    } catch (error) {
      console.error('public form notify failed:', error?.message || error);
    }
  }

  async function leadershipPage(env) {
    const settings = await loadSettings(env);
    const people = await leaders(env);
    const body = `<section class="ph-pagehead"><div class="ph-wrap"><p class="ph-eyebrow">O nemocnici</p><h1>Vedení nemocnice</h1><p class="ph-lead">Lidé, kteří odpovídají za chod nemocnice, kvalitu péče a za tým, který se o vás stará.</p></div></section>
<section class="ph-section"><div class="ph-wrap">
  ${people.length ? `<div class="ph-grid four">${people.map(person).join('')}</div>` : '<p class="ph-muted">Seznam vedení připravujeme.</p>'}
  <div class="ph-banner"><div><h2>Potřebujete se obrátit na vedení?</h2><p>Napište nám — zprávu dostane přímo vedení nemocnice a odpoví vám na uvedený kontakt.</p></div><a class="ph-btn" href="/kontakt">Napsat vedení</a></div>
</div></section>`;
    return respond(page(env, settings, { title: 'Vedení nemocnice', path: '/vedeni', body }));
  }

  async function contactPage(env, { error = '', sent = false, values = {} } = {}) {
    const settings = await loadSettings(env);
    const v = (k) => esc(values[k] || '');
    const body = `<section class="ph-pagehead"><div class="ph-wrap"><p class="ph-eyebrow">Kontakt</p><h1>Jsme tu pro vás</h1><p class="ph-lead">Ve všech naléhavých případech volejte tísňovou linku ${esc(settings.emergency)}. Pro ostatní dotazy nám napište.</p></div></section>
<section class="ph-section"><div class="ph-wrap ph-split wide-left">
  <div class="ph-card ph-form-card">
    ${sent ? '<div class="ph-success" role="status"><h2>Děkujeme, zpráva odešla</h2><p>Zprávu dostalo vedení nemocnice. Odpovíme vám na uvedený kontakt.</p><a class="ph-btn ghost" href="/kontakt">Napsat další zprávu</a></div>' : `
    <h2>Napište vedení nemocnice</h2>
    <form method="post" action="/kontakt" class="ph-form">
      ${errorBox(error)}
      <div class="ph-row">${field('Jméno a příjmení', `<input name="name" required maxlength="80" value="${v('name')}" autocomplete="name">`)}${field('Kontakt (Discord nebo telefon)', `<input name="contact" required maxlength="100" value="${v('contact')}">`)}</div>
      ${field('Předmět', `<input name="subject" required maxlength="120" value="${v('subject')}">`)}
      ${field('Zpráva', `<textarea name="body" required minlength="10" maxlength="3000" rows="7">${v('body')}</textarea>`)}
      ${await protectFields(env, 'contact')}
      <button class="ph-btn" type="submit">Odeslat zprávu</button>
    </form>`}
  </div>
  <aside class="ph-contact-list">
    <div class="ph-card"><h3>Adresa</h3><p>${nl2br(settings.address)}</p></div>
    <div class="ph-card"><h3>Telefon</h3><p>Tísňová linka <a href="tel:${esc(settings.emergency)}">${esc(settings.emergency)}</a><br>Recepce ${esc(settings.phone)}</p></div>
    <div class="ph-card"><h3>Návštěvní hodiny</h3><p>${nl2br(settings.visiting_hours)}</p></div>
    <div class="ph-card"><h3>E-mail</h3><p><a href="mailto:${esc(settings.email)}">${esc(settings.email)}</a></p></div>
  </aside>
</div></section>`;
    return respond(page(env, settings, { title: 'Kontakt', path: '/kontakt', body }), error ? 400 : 200);
  }

  // 'YYYY-MM-DDTHH:MM' (Prague time, as typed) → "pátek 24. října v 18:00"
  const interviewWhen = (value) => {
    const m = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
    if (!m) return '';
    const day = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 12));
    return `${day.toLocaleDateString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })} v ${+m[4]}:${m[5]}`;
  };
  const OPEN_APPLICATION = "status IN ('new', 'review', 'interview')";
  async function careersPage(request, env, { error = '', sent = null, values = {} } = {}) {
    const settings = await loadSettings(env);
    const visitor = await h.readVisitor(request, env);
    const recruitGuild = /^\d{5,25}$/.test(settings.recruit_guild_id) ? settings.recruit_guild_id : '';
    // with a recruitment server, the applicant must have come through the login that adds them there
    const ready = visitor && (!recruitGuild || visitor.employee || visitor.joined === recruitGuild);
    const { results: positions } = await env.DB.prepare('SELECT * FROM public_positions WHERE open = 1 ORDER BY sort_order ASC, created_at ASC').all();
    const { results: mine } = visitor ? await env.DB.prepare('SELECT * FROM public_applications WHERE discord_id = ?1 ORDER BY created_at DESC LIMIT 5').bind(visitor.id).all() : { results: [] };
    const open = (mine || []).find((a) => ['new', 'review', 'interview'].includes(a.status));
    const v = (k) => esc(values[k] || '');
    const history = (mine || []).length ? `<div class="ph-card ph-my-entries"><h3>Vaše přihlášky</h3><ul>${mine.map((a) => `<li><p class="ph-status-line"><span class="ph-pill s-${esc(a.status)}">${esc(APPLICATION_STATUS[a.status] || a.status)}</span><span>${esc(a.position_title || 'Obecná přihláška')} · podáno ${esc(czDate(a.created_at))}</span></p>
      ${a.status === 'interview' && a.interview_at ? `<p class="ph-reply"><b>Pohovor:</b> ${esc(interviewWhen(a.interview_at))}${a.interview_place ? `, ${esc(a.interview_place)}` : ''}${a.interview_response === 'confirmed' ? ' — potvrzeno' : a.interview_response === 'reschedule' ? ' — požádali jste o jiný termín' : ''}</p>` : ''}
      ${a.reply ? `<p class="ph-reply"><b>Odpověď nemocnice:</b> ${nl2br(a.reply)}</p>` : ''}</li>`).join('')}</ul></div>` : '';
    const loginText = recruitGuild
      ? 'Přihlášku podáváte pod svým Discord účtem. Po přihlášení vás přidáme na náš náborový Discord server — tam vám přijde pozvánka na pohovor. Z účtu si bereme jen jméno a ID.'
      : 'Přihlášku podáváte pod svým Discord účtem — díky tomu se vám ozveme na správnou adresu. Z účtu si bereme jen jméno a ID.';
    const formHtml = sent ? `<div class="ph-success" role="status"><h2>Přihláška odeslána</h2><p>Děkujeme za zájem. Pozvánku na pohovor vám pošleme do soukromé zprávy na Discordu. Váš kód přihlášky je</p><p class="ph-code">${esc(sent)}</p><p>Stav přihlášky uvidíte tady, když se přihlásíte, nebo podle kódu.</p><a class="ph-btn ghost" href="/kariera">Zobrazit stav</a></div>`
      : !visitor ? loginGate('/kariera', loginText)
        : !ready ? loginGate('/kariera', 'Přihlaste se prosím ještě jednou — při přihlášení vás přidáme na náš náborový Discord server, kam vám pošleme pozvánku na pohovor.', 'Ještě jeden krok')
          : open ? `<div class="ph-success" role="status"><h2>Přihlášku už máte podanou</h2><p>Jakmile ji vyřídíme, ozveme se vám na Discordu. Stav vidíte výš.</p></div>`
            : `
    <h2>Přihláška</h2>
    <form method="post" action="/kariera" class="ph-form">
      ${errorBox(error)}
      ${(positions || []).length ? field('Pozice', `<select name="position"><option value="">Obecná přihláška</option>${positions.map((p) => `<option value="${esc(p.id)}"${values.position === p.id ? ' selected' : ''}>${esc(p.title)}</option>`).join('')}</select>`) : ''}
      <div class="ph-row">${field('Jméno a příjmení', `<input name="name" required maxlength="80" value="${v('name')}">`)}${field('Věk', `<input name="age" type="number" min="16" max="99" required value="${v('age')}">`)}</div>
      ${field('Telefon (nepovinné)', `<input name="phone" maxlength="30" value="${v('phone')}">`)}
      ${field('Zkušenosti', `<textarea name="experience" maxlength="2000" rows="4" placeholder="Zdravotnictví, záchranka, jiné služby…">${v('experience')}</textarea>`)}
      ${field('Proč chcete pracovat u nás?', `<textarea name="motivation" required minlength="30" maxlength="3000" rows="5">${v('motivation')}</textarea>`)}
      ${field('Kdy máte čas na službu?', `<input name="availability" maxlength="200" value="${v('availability')}" placeholder="např. všední dny večer, víkendy">`)}
      ${await protectFields(env, 'career')}
      <button class="ph-btn" type="submit">Odeslat přihlášku</button>
    </form>`;
    const body = `<section class="ph-pagehead"><div class="ph-wrap"><p class="ph-eyebrow">Kariéra</p><h1>Pracujte s námi</h1><p class="ph-lead">${esc(settings.careers_text)}</p></div></section>
<section class="ph-section"><div class="ph-wrap ph-split wide-right">
  <div>
    <h2>Volná místa</h2>
    ${(positions || []).length ? `<div class="ph-positions">${positions.map((p) => `<article class="ph-card ph-position"><h3>${esc(p.title)}</h3>${p.description ? `<p>${nl2br(p.description)}</p>` : ''}</article>`).join('')}</div>` : '<p>Momentálně nevypisujeme konkrétní pozice, ale přihlášky přijímáme průběžně.</p>'}
    <div class="ph-card ph-steps"><h3>Jak výběr probíhá</h3><ol><li>Přihlásíte se přes Discord a vyplníte přihlášku.</li><li>Bot vám do soukromé zprávy pošle pozvánku na pohovor — termín potvrdíte jedním kliknutím, nebo navrhnete jiný.</li><li>Po přijetí projdete zaškolením a prvními výjezdy s mentorem.</li></ol></div>
  </div>
  <div>
    ${visitor ? visitorLine(visitor, '/kariera') : ''}
    ${history}
    <div class="ph-card ph-form-card">${formHtml}</div>
    <p class="ph-small"><a href="/kariera/stav">Máte kód přihlášky? Zkontrolujte její stav.</a></p>
  </div>
</div></section>`;
    return privateRespond(page(env, settings, { title: 'Kariéra', path: '/kariera', body }), error ? 400 : 200);
  }

  async function statusPage(env, url, kind) {
    const settings = await loadSettings(env);
    const code = String(url.searchParams.get('kod') || '').trim().toUpperCase().slice(0, 12);
    const table = kind === 'career' ? 'public_applications' : 'public_complaints';
    const row = code ? await env.DB.prepare(`SELECT * FROM ${table} WHERE code = ?1`).bind(code).first() : null;
    const labels = kind === 'career' ? APPLICATION_STATUS : COMPLAINT_STATUS;
    const what = kind === 'career' ? 'přihlášky' : row?.kind === 'praise' ? 'pochvaly' : 'podání';
    const back = kind === 'career' ? '/kariera' : '/stiznosti';
    const body = `<section class="ph-pagehead"><div class="ph-wrap"><p class="ph-eyebrow">${kind === 'career' ? 'Kariéra' : 'Stížnosti a pochvaly'}</p><h1>Stav ${what}</h1></div></section>
<section class="ph-section"><div class="ph-wrap ph-narrow">
  <form method="get" class="ph-card ph-form ph-inline-form">${field('Kód', `<input name="kod" required maxlength="12" value="${esc(code)}" placeholder="ABCD-1234" autocapitalize="characters">`)}<button class="ph-btn" type="submit">Zobrazit</button></form>
  ${code && !row ? '<div class="ph-error" role="alert">Pod tímto kódem nic nemáme. Zkontrolujte, že ho píšete správně.</div>' : ''}
  ${row ? `<div class="ph-card ph-status"><p class="ph-status-line"><span class="ph-pill s-${esc(row.status)}">${esc(labels[row.status] || row.status)}</span><span>podáno ${esc(czDate(row.created_at))}${row.updated_at !== row.created_at ? ` · aktualizováno ${esc(czDate(row.updated_at))}` : ''}</span></p>
    ${kind === 'career' && row.status === 'interview' && row.interview_at ? `<p><b>Pohovor:</b> ${esc(interviewWhen(row.interview_at))}${row.interview_place ? `, ${esc(row.interview_place)}` : ''}</p>` : ''}
    ${row.reply ? `<h3>Odpověď nemocnice</h3><p>${nl2br(row.reply)}</p>` : '<p class="ph-muted">Zatím bez odpovědi. Jakmile ji vedení napíše, objeví se tady.</p>'}</div>` : ''}
  <p><a class="ph-link" href="${back}">← Zpět</a></p>
</div></section>`;
    return respond(page(env, settings, { title: `Stav ${what}`, path: back, body }));
  }

  async function complaintsPage(env, { error = '', sent = null, values = {} } = {}) {
    const settings = await loadSettings(env);
    const { results: staff } = await env.DB.prepare('SELECT full_name FROM roster_members WHERE active = 1 ORDER BY full_name COLLATE NOCASE').all();
    const v = (k) => esc(values[k] || '');
    const kind = values.kind === 'praise' ? 'praise' : 'complaint';
    const body = `<section class="ph-pagehead"><div class="ph-wrap"><p class="ph-eyebrow">Pro pacienty</p><h1>Stížnosti a pochvaly</h1><p class="ph-lead">Každé podání čte vedení nemocnice. Pomáhá nám zlepšovat péči — a těm, kdo si to zaslouží, poděkovat.</p></div></section>
<section class="ph-section"><div class="ph-wrap ph-split wide-right">
  <div>
    <div class="ph-card ph-steps"><h3>Jak podání vyřizujeme</h3><ol><li>Podání přijme vedení nemocnice.</li><li>Stížnost prošetříme — mluvíme se zaměstnanci i svědky.</li><li>Výsledek a odpověď uvidíte pod svým kódem.</li></ol></div>
    <div class="ph-card"><h3>Anonymně, nebo s kontaktem?</h3><p>Jméno a kontakt jsou nepovinné. Když je vyplníte, můžeme se vás doptat na podrobnosti — a stížnost se tím dá prošetřit lépe.</p></div>
  </div>
  <div class="ph-card ph-form-card">
    ${sent ? `<div class="ph-success" role="status"><h2>Děkujeme</h2><p>Podání jsme přijali. Váš kód je</p><p class="ph-code">${esc(sent)}</p><p>Podle něj si ověříte, jak je podání vyřízené.</p><a class="ph-btn ghost" href="/stiznosti/stav?kod=${encodeURIComponent(sent)}">Stav podání</a></div>` : `
    <form method="post" action="/stiznosti" class="ph-form">
      ${errorBox(error)}
      <fieldset class="ph-choice"><legend>Co chcete podat?</legend>
        <label><input type="radio" name="kind" value="complaint"${kind === 'complaint' ? ' checked' : ''}><span><b>Stížnost</b><small>Něco nebylo v pořádku.</small></span></label>
        <label><input type="radio" name="kind" value="praise"${kind === 'praise' ? ' checked' : ''}><span><b>Pochvala</b><small>Chcete někomu poděkovat.</small></span></label>
      </fieldset>
      <div class="ph-row">${field('Kterého zaměstnance se to týká? (nepovinné)', `<input name="about" maxlength="100" list="ph-staff" value="${v('about')}" placeholder="jméno, volačka nebo popis">`)}${field('Kdy se to stalo?', `<input name="happened" type="date" value="${v('happened')}">`)}</div>
      <datalist id="ph-staff">${(staff || []).map((s) => `<option value="${esc(s.full_name)}">`).join('')}</datalist>
      ${field('Popis', `<textarea name="body" required minlength="20" maxlength="4000" rows="7" placeholder="Co se stalo, kde a kdo u toho byl…">${v('body')}</textarea>`)}
      <div class="ph-row">${field('Vaše jméno (nepovinné)', `<input name="author" maxlength="80" value="${v('author')}">`)}${field('Kontakt (nepovinné)', `<input name="contact" maxlength="100" value="${v('contact')}" placeholder="Discord nebo telefon">`)}</div>
      ${await protectFields(env, 'complaint')}
      <button class="ph-btn" type="submit">Odeslat</button>
    </form>`}
    <p class="ph-small"><a href="/stiznosti/stav">Máte kód? Zkontrolujte stav podání.</a></p>
  </div>
</div></section>`;
    return respond(page(env, settings, { title: 'Stížnosti a pochvaly', path: '/stiznosti', body }), error ? 400 : 200);
  }

  // ---------- form posts ----------
  const formValues = (data, keys) => Object.fromEntries(keys.map((k) => [k, String(data.get(k) || '').trim()]));
  async function readForm(request) { try { return await request.formData(); } catch { return new FormData(); } }

  async function postContact(request, env) {
    const data = await readForm(request);
    const values = formValues(data, ['name', 'contact', 'subject', 'body']);
    const guard = await guardForm(request, env, 'contact', data);
    if (guard === 'spam') return contactPage(env, { sent: true });
    if (guard) return contactPage(env, { error: guard, values });
    if (values.name.length < 3 || values.contact.length < 3 || values.subject.length < 3 || values.body.length < 10) return contactPage(env, { error: 'Vyplňte jméno, kontakt, předmět a zprávu (aspoň pár vět).', values });
    const id = crypto.randomUUID();
    await env.DB.prepare('INSERT INTO public_messages (id, name, contact, subject, body, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)')
      .bind(id, values.name.slice(0, 80), values.contact.slice(0, 100), values.subject.slice(0, 120), values.body.slice(0, 3000), nowIso()).run();
    await tellAdmins(env, 'public_message', `Nová zpráva z webu od ${values.name}: „${values.subject.slice(0, 80)}“`, 'admin/web/messages', `📨 Nová zpráva z veřejného webu od **${values.name}**: „${values.subject.slice(0, 80)}“`);
    return contactPage(env, { sent: true });
  }

  async function postCareer(request, env) {
    const visitor = await h.readVisitor(request, env);
    if (!visitor) return careersPage(request, env);
    const data = await readForm(request);
    const values = formValues(data, ['position', 'name', 'age', 'phone', 'experience', 'motivation', 'availability']);
    const guard = await guardForm(request, env, 'career', data);
    if (guard === 'spam') return careersPage(request, env, { sent: randomCode() });
    if (guard) return careersPage(request, env, { error: guard, values });
    const age = Number(values.age);
    if (values.name.length < 3 || values.motivation.length < 30 || !Number.isInteger(age) || age < 16 || age > 99) {
      return careersPage(request, env, { error: 'Vyplňte jméno, věk (16–99) a napište, proč chcete pracovat u nás (aspoň 30 znaků).', values });
    }
    if (await env.DB.prepare(`SELECT 1 FROM public_applications WHERE discord_id = ?1 AND ${OPEN_APPLICATION}`).bind(visitor.id).first()) return careersPage(request, env);
    const position = values.position ? await env.DB.prepare('SELECT id, title FROM public_positions WHERE id = ?1 AND open = 1').bind(values.position).first() : null;
    const code = randomCode();
    const at = nowIso();
    const discord = (visitor.username || visitor.name).slice(0, 60);
    await env.DB.prepare(
      `INSERT INTO public_applications (id, code, position_id, position_title, name, age, discord, phone, experience, motivation, availability, created_at, updated_at, discord_id)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?12, ?13)`
    ).bind(crypto.randomUUID(), code, position?.id || null, position?.title || null, values.name.slice(0, 80), age, discord, values.phone.slice(0, 30) || null,
      values.experience.slice(0, 2000) || null, values.motivation.slice(0, 3000), values.availability.slice(0, 200) || null, at, visitor.id).run();
    await tellAdmins(env, 'public_application', `Nová přihláška z webu: ${values.name}${position ? ` (${position.title})` : ''}`, 'admin/web/applications', `🧑‍⚕️ Nová přihláška z webu: **${values.name}** (Discord @${discord})${position ? ` — ${position.title}` : ''}`);
    return careersPage(request, env, { sent: code });
  }

  async function postComplaint(request, env) {
    const data = await readForm(request);
    const values = formValues(data, ['kind', 'about', 'happened', 'body', 'author', 'contact']);
    const guard = await guardForm(request, env, 'complaint', data);
    if (guard === 'spam') return complaintsPage(env, { sent: randomCode() });
    if (guard) return complaintsPage(env, { error: guard, values });
    const kind = values.kind === 'praise' ? 'praise' : 'complaint';
    if (values.body.length < 20) return complaintsPage(env, { error: 'Popište prosím, co se stalo (aspoň 20 znaků).', values });
    const happened = /^\d{4}-\d{2}-\d{2}$/.test(values.happened) ? values.happened : null;
    // a name that matches someone on the roster links the podání to them
    const match = values.about ? await env.DB.prepare('SELECT discord_id FROM roster_members WHERE active = 1 AND full_name = ?1 COLLATE NOCASE').bind(values.about).first() : null;
    const code = randomCode();
    const at = nowIso();
    await env.DB.prepare(
      `INSERT INTO public_complaints (id, code, kind, about_text, about_discord_id, happened_on, body, author_name, contact, created_at, updated_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?10)`
    ).bind(crypto.randomUUID(), code, kind, values.about.slice(0, 100) || null, match?.discord_id || null, happened, values.body.slice(0, 4000), values.author.slice(0, 80) || null, values.contact.slice(0, 100) || null, at).run();
    const label = kind === 'praise' ? 'pochvala' : 'stížnost';
    await tellAdmins(env, 'public_complaint', `Nová ${label} z webu${values.about ? ` (${values.about})` : ''}`, 'admin/web/complaints', `${kind === 'praise' ? '💐' : '⚠️'} Nová ${label} z veřejného webu${values.about ? ` — týká se: **${values.about}**` : ''}`);
    return complaintsPage(env, { sent: code });
  }

  async function tellAdmins(env, key, bellText, link, discordText) {
    try {
      const admins = await h.adminDiscordIds(env);
      for (const discordId of admins) await h.notify(env, discordId, key, bellText, link);
      await h.botNotify(env, key, [], `${discordText}\n${h.siteLink(env, link)}`);
    } catch (error) {
      console.error('public notify failed:', error?.message || error);
    }
  }

  async function serveMedia(env, path) {
    const key = `${MEDIA_PREFIX}${path}`;
    if (!/^[a-z0-9/-]+$/i.test(path) || !env.DEPT_FILES) return new Response('Not found', { status: 404 });
    const object = await env.DEPT_FILES.get(key);
    if (!object) return new Response('Not found', { status: 404 });
    return new Response(object.body, { headers: { ...publicHeaders(object.httpMetadata?.contentType || 'image/jpeg', 'public, max-age=86400'), 'Content-Security-Policy': "default-src 'none'" } });
  }

  // ---------- public router ----------
  const PUBLIC_PAGES = /^\/(aktuality(\/[a-z0-9-]+)?|oddeleni(\/[a-z0-9-]{1,64})?|formular\/[a-z0-9-]{1,64}|vedeni|kariera(\/stav)?|stiznosti(\/stav)?|kontakt)\/?$/;
  function isPublic(url) {
    return url.pathname === '/' || PUBLIC_PAGES.test(url.pathname) || url.pathname.startsWith('/media/') || url.pathname === '/public.css' || url.pathname === '/public.js';
  }
  async function route(request, env) {
    const url = new URL(request.url);
    if (!isPublic(url)) return null;
    if (url.pathname === '/public.css' || url.pathname === '/public.js') {
      const asset = await env.ASSETS.fetch(request);
      const response = new Response(asset.body, asset);
      response.headers.set('Cache-Control', 'public, max-age=300');
      return response;
    }
    if (!env.DB) return new Response('Web se připravuje.', { status: 503 });
    const path = url.pathname.replace(/\/+$/, '') || '/';
    const method = request.method;
    try {
      if (path.startsWith('/media/') && method === 'GET') return serveMedia(env, path.slice('/media/'.length));
      if (method === 'POST') {
        const origin = request.headers.get('Origin');
        if (origin && origin !== 'null' && origin !== url.origin) return new Response('Forbidden', { status: 403 });
        const posted = path === '/kontakt' ? await postContact(request, env) : path === '/kariera' ? await postCareer(request, env) : path === '/stiznosti' ? await postComplaint(request, env)
          : path.startsWith('/formular/') ? await postDepartmentForm(request, env, path.slice('/formular/'.length)) : null;
        if (!posted) return new Response('Method Not Allowed', { status: 405 });
        posted.headers.set('Cache-Control', 'no-store');
        return posted;
      }
      if (method !== 'GET' && method !== 'HEAD') return new Response('Method Not Allowed', { status: 405 });
      if (path === '/') return home(env);
      if (path === '/aktuality') return newsList(env, url);
      if (path.startsWith('/aktuality/')) return newsDetail(env, path.slice('/aktuality/'.length));
      if (path === '/oddeleni') return departmentsPage(env);
      if (path.startsWith('/oddeleni/')) return departmentDetail(env, path.slice('/oddeleni/'.length));
      if (path.startsWith('/formular/')) return formPage(request, env, path.slice('/formular/'.length));
      if (path === '/vedeni') return leadershipPage(env);
      if (path === '/kontakt') return contactPage(env);
      if (path === '/kariera') return careersPage(request, env);
      if (path === '/kariera/stav') return statusPage(env, url, 'career');
      if (path === '/stiznosti') return complaintsPage(env);
      if (path === '/stiznosti/stav') return statusPage(env, url, 'complaint');
      return notFound(env);
    } catch (error) {
      console.error('public page failed:', error?.message || error);
      return respond('<!doctype html><meta charset="utf-8"><title>Chyba</title><p style="font-family:system-ui;padding:40px">Stránku se teď nepodařilo načíst. Zkuste to prosím za chvíli.</p>', 500);
    }
  }

  // ---------- admin API (intranet → Administrace → Veřejný web) ----------
  const deny = () => h.json({ ok: false, error: 'Jen pro správce.' }, 403);
  const body = async (request) => { try { return await request.json(); } catch { return {}; } };

  async function adminOverview(env) {
    const [settings, { results: news }, { results: leadersRows }, departments, { results: positions }, counts] = await Promise.all([
      loadSettings(env),
      env.DB.prepare('SELECT * FROM public_news ORDER BY COALESCE(published_at, created_at) DESC LIMIT 100').all(),
      env.DB.prepare('SELECT * FROM public_leaders ORDER BY sort_order ASC, created_at ASC').all(),
      publicDepartments(env),
      env.DB.prepare('SELECT * FROM public_positions ORDER BY sort_order ASC, created_at ASC').all(),
      env.DB.prepare(`SELECT
        (SELECT COUNT(*) FROM public_applications WHERE status IN ('new', 'review', 'interview')) AS applications,
        (SELECT COUNT(*) FROM public_complaints WHERE status IN ('new', 'investigating')) AS complaints,
        (SELECT COUNT(*) FROM public_messages WHERE status = 'new') AS messages`).first(),
    ]);
    return h.json({
      ok: true, settings, defaults: DEFAULT_SETTINGS, turnstile: turnstileOn(env),
      heroUrl: media(settings.hero_key),
      news: (news || []).map((n) => ({ id: n.id, slug: n.slug, title: n.title, perex: n.perex || '', body: n.body, category: n.category || '', published: Boolean(n.published), publishedAt: n.published_at, coverUrl: media(n.cover_key), createdByName: n.created_by_name || '', updatedAt: n.updated_at })),
      leaders: (leadersRows || []).map((l) => ({ id: l.id, discordId: l.discord_id || '', name: l.name, title: l.title, bio: l.bio || '', photoUrl: media(l.photo_key) })),
      departments: departments.map((d) => ({ id: d.id, name: d.name, visible: d.visible, description: d.description, chief: d.chief })),
      positions: (positions || []).map((p) => ({ id: p.id, title: p.title, description: p.description || '', open: Boolean(p.open) })),
      waiting: counts || { applications: 0, complaints: 0, messages: 0 },
    });
  }

  async function saveSettings(request, env, session) {
    const input = await body(request);
    const at = nowIso();
    const statements = [];
    for (const key of SETTING_KEYS) {
      if (key === 'hero_key' || input[key] === undefined) continue;
      const value = String(input[key] ?? '').slice(0, 2000).trim();
      if (key === 'recruit_guild_id' && value && !/^\d{5,25}$/.test(value)) continue;
      statements.push(env.DB.prepare(`INSERT INTO public_settings (key, value, updated_at, updated_by_name) VALUES (?1, ?2, ?3, ?4)
        ON CONFLICT(key) DO UPDATE SET value = ?2, updated_at = ?3, updated_by_name = ?4`).bind(key, value || DEFAULT_SETTINGS[key], at, session.displayName || null));
    }
    if (statements.length) await env.DB.batch(statements);
    await h.logActivity(env, session, 'public.settings', 'Texty veřejného webu', null);
    return h.json({ ok: true });
  }

  async function saveNews(request, env, session) {
    const input = await body(request);
    const title = String(input.title || '').slice(0, 160).trim();
    const text = String(input.body || '').slice(0, 30000).trim();
    if (title.length < 3 || text.length < 10) return h.json({ ok: false, error: 'Vyplň nadpis a text článku.' }, 400);
    const at = nowIso();
    const perex = String(input.perex || '').slice(0, 300).trim() || null;
    const category = String(input.category || '').slice(0, 40).trim() || null;
    const published = Boolean(input.published);
    if (input.id) {
      const old = await env.DB.prepare('SELECT * FROM public_news WHERE id = ?1').bind(String(input.id)).first();
      if (!old) return h.json({ ok: false, error: 'Článek nenalezen.' }, 404);
      await env.DB.prepare('UPDATE public_news SET title = ?2, perex = ?3, body = ?4, category = ?5, published = ?6, published_at = ?7, updated_at = ?8 WHERE id = ?1')
        .bind(old.id, title, perex, text, category, published ? 1 : 0, published ? (old.published_at || at) : old.published_at, at).run();
      await h.logActivity(env, session, published && !old.published ? 'public.news.publish' : 'public.news.edit', title, { id: old.id });
      return h.json({ ok: true, id: old.id, slug: old.slug });
    }
    let slug = slugify(title);
    if (await env.DB.prepare('SELECT 1 AS x FROM public_news WHERE slug = ?1').bind(slug).first()) slug = `${slug}-${crypto.randomUUID().slice(0, 4)}`;
    const id = crypto.randomUUID();
    await env.DB.prepare('INSERT INTO public_news (id, slug, title, perex, body, category, published, published_at, created_by_id, created_by_name, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?11)')
      .bind(id, slug, title, perex, text, category, published ? 1 : 0, published ? at : null, session.sub, session.displayName || null, at).run();
    await h.logActivity(env, session, published ? 'public.news.publish' : 'public.news.draft', title, { id });
    return h.json({ ok: true, id, slug });
  }

  async function deleteNews(request, env, session) {
    const input = await body(request);
    const row = await env.DB.prepare('SELECT * FROM public_news WHERE id = ?1').bind(String(input.id || '')).first();
    if (!row) return h.json({ ok: false, error: 'Článek nenalezen.' }, 404);
    await env.DB.prepare('DELETE FROM public_news WHERE id = ?1').bind(row.id).run();
    if (row.cover_key && env.DEPT_FILES) await env.DEPT_FILES.delete(row.cover_key).catch(() => {});
    await h.logActivity(env, session, 'public.news.delete', row.title, null);
    return h.json({ ok: true });
  }

  // one upload endpoint for every picture on the public site
  async function uploadImage(request, env, session) {
    if (!env.DEPT_FILES) return h.json({ ok: false, error: 'Úložiště souborů zatím není na serveru nastavené.' }, 503);
    let form;
    try { form = await request.formData(); } catch { return h.json({ ok: false, error: 'Neplatný požadavek.' }, 400); }
    const target = String(form.get('target') || '');
    const id = String(form.get('id') || '');
    const file = form.get('file');
    if (!(file instanceof File)) return h.json({ ok: false, error: 'Chybí fotka.' }, 400);
    if (!IMAGE_TYPES.has(file.type)) return h.json({ ok: false, error: 'Povolené jsou jen fotky PNG, JPEG nebo WEBP.' }, 400);
    if (file.size > IMAGE_MAX_BYTES) return h.json({ ok: false, error: 'Fotka je moc velká (max 5 MB).' }, 400);
    const where = {
      news: ['SELECT cover_key AS k FROM public_news WHERE id = ?1', 'UPDATE public_news SET cover_key = ?2 WHERE id = ?1'],
      leader: ['SELECT photo_key AS k FROM public_leaders WHERE id = ?1', 'UPDATE public_leaders SET photo_key = ?2 WHERE id = ?1'],
      hero: null,
    };
    if (!(target in where)) return h.json({ ok: false, error: 'Neznámé místo pro fotku.' }, 400);
    const key = `${MEDIA_PREFIX}${target}/${crypto.randomUUID()}`;
    let oldKey = null;
    if (target === 'hero') {
      oldKey = (await loadSettings(env)).hero_key || null;
    } else {
      const row = await env.DB.prepare(where[target][0]).bind(id).first();
      if (!row) return h.json({ ok: false, error: 'Položka nenalezena.' }, 404);
      oldKey = row.k;
    }
    await env.DEPT_FILES.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
    if (target === 'hero') {
      await env.DB.prepare(`INSERT INTO public_settings (key, value, updated_at, updated_by_name) VALUES ('hero_key', ?1, ?2, ?3)
        ON CONFLICT(key) DO UPDATE SET value = ?1, updated_at = ?2, updated_by_name = ?3`).bind(key, nowIso(), session.displayName || null).run();
    } else {
      await env.DB.prepare(where[target][1]).bind(id, key).run();
    }
    if (oldKey) await env.DEPT_FILES.delete(oldKey).catch(() => {});
    await h.logActivity(env, session, 'public.image', target, null);
    return h.json({ ok: true, url: media(key) });
  }

  async function saveLeader(request, env, session, method) {
    const input = await body(request);
    if (method === 'DELETE') {
      const row = await env.DB.prepare('SELECT * FROM public_leaders WHERE id = ?1').bind(String(input.id || '')).first();
      if (!row) return h.json({ ok: false, error: 'Nenalezeno.' }, 404);
      await env.DB.prepare('DELETE FROM public_leaders WHERE id = ?1').bind(row.id).run();
      if (row.photo_key && env.DEPT_FILES) await env.DEPT_FILES.delete(row.photo_key).catch(() => {});
      return h.json({ ok: true });
    }
    if (input.move && input.id) {
      const rows = await leaders(env);
      const i = rows.findIndex((r) => r.id === input.id); const j = i + (Number(input.move) < 0 ? -1 : 1);
      if (i < 0 || j < 0 || j >= rows.length) return h.json({ ok: true });
      [rows[i], rows[j]] = [rows[j], rows[i]];
      await env.DB.batch(rows.map((r, k) => env.DB.prepare('UPDATE public_leaders SET sort_order = ?2 WHERE id = ?1').bind(r.id, k)));
      return h.json({ ok: true });
    }
    const name = String(input.name || '').slice(0, 80).trim();
    const title = String(input.title || '').slice(0, 80).trim();
    if (!name || !title) return h.json({ ok: false, error: 'Vyplň jméno a funkci.' }, 400);
    const bio = String(input.bio || '').slice(0, 600).trim() || null;
    if (input.id) {
      await env.DB.prepare('UPDATE public_leaders SET name = ?2, title = ?3, bio = ?4 WHERE id = ?1').bind(String(input.id), name, title, bio).run();
      return h.json({ ok: true, id: input.id });
    }
    const id = crypto.randomUUID();
    const count = (await env.DB.prepare('SELECT COUNT(*) AS n FROM public_leaders').first())?.n || 0;
    await env.DB.prepare('INSERT INTO public_leaders (id, discord_id, name, title, bio, sort_order, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)')
      .bind(id, String(input.discordId || '') || null, name, title, bio, count, nowIso()).run();
    await h.logActivity(env, session, 'public.leader', `${name} — ${title}`, null);
    return h.json({ ok: true, id });
  }

  async function saveDepartment(request, env) {
    const input = await body(request);
    const id = String(input.id || '');
    if (!(await env.DB.prepare('SELECT 1 AS x FROM roster_departments WHERE id = ?1').bind(id).first())) return h.json({ ok: false, error: 'Oddělení nenalezeno.' }, 404);
    await env.DB.prepare(`INSERT INTO public_departments (department_id, visible, description, updated_at) VALUES (?1, ?2, ?3, ?4)
      ON CONFLICT(department_id) DO UPDATE SET visible = ?2, description = ?3, updated_at = ?4`)
      .bind(id, input.visible === false ? 0 : 1, String(input.description || '').slice(0, 1500).trim() || null, nowIso()).run();
    return h.json({ ok: true });
  }

  async function savePosition(request, env, session, method) {
    const input = await body(request);
    if (method === 'DELETE') {
      await env.DB.prepare('DELETE FROM public_positions WHERE id = ?1').bind(String(input.id || '')).run();
      return h.json({ ok: true });
    }
    const title = String(input.title || '').slice(0, 100).trim();
    if (!title) return h.json({ ok: false, error: 'Vyplň název pozice.' }, 400);
    const description = String(input.description || '').slice(0, 1500).trim() || null;
    if (input.id) {
      await env.DB.prepare('UPDATE public_positions SET title = ?2, description = ?3, open = ?4 WHERE id = ?1').bind(String(input.id), title, description, input.open === false ? 0 : 1).run();
      return h.json({ ok: true });
    }
    const count = (await env.DB.prepare('SELECT COUNT(*) AS n FROM public_positions').first())?.n || 0;
    await env.DB.prepare('INSERT INTO public_positions (id, title, description, open, sort_order, created_at) VALUES (?1, ?2, ?3, 1, ?4, ?5)').bind(crypto.randomUUID(), title, description, count, nowIso()).run();
    await h.logActivity(env, session, 'public.position', title, null);
    return h.json({ ok: true });
  }

  async function listInbox(env, kind) {
    if (kind === 'applications') {
      const [{ results }, settings, guilds] = await Promise.all([
        env.DB.prepare("SELECT * FROM public_applications ORDER BY CASE WHEN status IN ('new', 'review', 'interview') THEN 0 ELSE 1 END, created_at DESC LIMIT 200").all(),
        loadSettings(env),
        h.fetchBotGuilds(env),
      ]);
      return h.json({
        ok: true, statuses: APPLICATION_STATUS, recruitGuildId: settings.recruit_guild_id || '', guilds: guilds || [],
        items: (results || []).map((r) => ({ id: r.id, code: r.code, position: r.position_title || '', name: r.name, age: r.age, discord: r.discord, discordId: r.discord_id || '', phone: r.phone || '', experience: r.experience || '', motivation: r.motivation, availability: r.availability || '', status: r.status, reply: r.reply || '', note: r.internal_note || '', createdAt: r.created_at, updatedAt: r.updated_at, updatedBy: r.updated_by_name || '',
          interviewAt: r.interview_at || '', interviewPlace: r.interview_place || '', interviewResponse: r.interview_response || '', interviewResponseNote: r.interview_response_note || '', interviewResponseAt: r.interview_response_at || '', dmStatus: r.dm_status || '' })),
      });
    }
    if (kind === 'complaints') {
      const { results } = await env.DB.prepare("SELECT c.*, m.full_name AS member_name FROM public_complaints c LEFT JOIN roster_members m ON m.discord_id = c.about_discord_id ORDER BY CASE WHEN c.status IN ('new', 'investigating') THEN 0 ELSE 1 END, c.created_at DESC LIMIT 200").all();
      return h.json({ ok: true, statuses: COMPLAINT_STATUS, items: (results || []).map((r) => ({ id: r.id, code: r.code, kind: r.kind, about: r.about_text || '', aboutDiscordId: r.about_discord_id || '', aboutMember: r.member_name || '', happenedOn: r.happened_on || '', body: r.body, author: r.author_name || '', contact: r.contact || '', status: r.status, reply: r.reply || '', note: r.internal_note || '', disciplineId: r.discipline_id || '', createdAt: r.created_at, updatedAt: r.updated_at, updatedBy: r.updated_by_name || '' })) });
    }
    const { results } = await env.DB.prepare("SELECT * FROM public_messages ORDER BY CASE WHEN status = 'new' THEN 0 ELSE 1 END, created_at DESC LIMIT 200").all();
    return h.json({ ok: true, items: (results || []).map((r) => ({ id: r.id, name: r.name, contact: r.contact, subject: r.subject, body: r.body, status: r.status, createdAt: r.created_at, handledBy: r.handled_by_name || '', handledAt: r.handled_at })) });
  }

  async function updateInbox(request, env, session, kind) {
    const input = await body(request);
    const id = String(input.id || '');
    const at = nowIso();
    const who = session.displayName || null;
    if (kind === 'messages') {
      const done = input.status === 'done';
      await env.DB.prepare('UPDATE public_messages SET status = ?2, handled_by_name = ?3, handled_at = ?4 WHERE id = ?1').bind(id, done ? 'done' : 'new', done ? who : null, done ? at : null).run();
      return h.json({ ok: true });
    }
    const table = kind === 'applications' ? 'public_applications' : 'public_complaints';
    const statuses = kind === 'applications' ? APPLICATION_STATUS : COMPLAINT_STATUS;
    const row = await env.DB.prepare(`SELECT * FROM ${table} WHERE id = ?1`).bind(id).first();
    if (!row) return h.json({ ok: false, error: 'Nenalezeno.' }, 404);
    const status = statuses[input.status] ? input.status : row.status;
    const reply = input.reply !== undefined ? String(input.reply || '').slice(0, 2000).trim() || null : row.reply;
    const note = input.note !== undefined ? String(input.note || '').slice(0, 2000).trim() || null : row.internal_note;
    let disciplineId = row.discipline_id || null;
    // a complaint about someone on the roster can become a disciplinary record in one click
    if (kind === 'complaints' && input.toDiscipline && row.kind === 'complaint' && !disciplineId) {
      const discordId = String(input.discordId || row.about_discord_id || '');
      const member = discordId ? await env.DB.prepare('SELECT full_name FROM roster_members WHERE discord_id = ?1').bind(discordId).first() : null;
      if (!member) return h.json({ ok: false, error: 'Vyber zaměstnance, kterého se stížnost týká.' }, 400);
      const kindOf = ['note', 'reprimand', 'warning'].includes(input.toDiscipline) ? input.toDiscipline : 'note';
      disciplineId = crypto.randomUUID();
      await env.DB.prepare('INSERT INTO discipline_records (id, discord_id, member_name, kind, reason, created_by_id, created_by_name, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)')
        .bind(disciplineId, discordId, member.full_name, kindOf, `Stížnost z veřejného webu (${row.code}): ${String(row.body).slice(0, 1200)}`, session.sub, who, at).run();
      await env.DB.prepare('UPDATE public_complaints SET about_discord_id = ?2 WHERE id = ?1').bind(row.id, discordId).run();
    }
    let dm = null;
    if (kind === 'applications') {
      const interviewAt = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(String(input.interviewAt || '')) ? String(input.interviewAt) : null;
      const interviewPlace = String(input.interviewPlace || '').trim().slice(0, 200) || null;
      if (status === 'interview' && input.sendDm && !interviewAt) return h.json({ ok: false, error: 'Vyplň datum a čas pohovoru.' }, 400);
      const moved = interviewAt !== (row.interview_at || null) || interviewPlace !== (row.interview_place || null);
      await env.DB.prepare(`UPDATE public_applications SET interview_at = ?2, interview_place = ?3${moved ? ', interview_response = NULL, interview_response_note = NULL, interview_response_at = NULL' : ''} WHERE id = ?1`).bind(row.id, interviewAt, interviewPlace).run();
      if (input.sendDm) {
        if (!row.discord_id) return h.json({ ok: false, error: 'Přihláška nemá ověřený Discord účet — ozvi se uchazeči ručně.' }, 400);
        dm = await sendApplicationDm(env, { ...row, status, reply, interview_at: interviewAt, interview_place: interviewPlace });
        await env.DB.prepare('UPDATE public_applications SET dm_status = ?2 WHERE id = ?1').bind(row.id, dm.ok ? 'sent' : String(dm.error || 'nedoručeno').slice(0, 200)).run();
      }
    }
    await env.DB.prepare(`UPDATE ${table} SET status = ?2, reply = ?3, internal_note = ?4, updated_at = ?5, updated_by_name = ?6${kind === 'complaints' ? ', discipline_id = ?7' : ''} WHERE id = ?1`)
      .bind(...[row.id, status, reply, note, at, who, ...(kind === 'complaints' ? [disciplineId] : [])]).run();
    await h.logActivity(env, session, `public.${kind}`, `${row.code}: ${statuses[status]}${dm ? (dm.ok ? ' · zpráva na Discord odeslána' : ' · zpráva na Discord nedoručena') : ''}`, null);
    return h.json({ ok: true, dm: dm ? { ok: dm.ok, error: dm.error || '' } : null });
  }

  // ---------- the bot's DM to an applicant ----------
  const INTERVIEW_OK = 'interview:ok:';
  const INTERVIEW_OTHER = 'interview:other:';
  const INTERVIEW_NOTE = 'interview:note:';
  async function sendApplicationDm(env, app) {
    const greeting = `Dobrý den, ${app.name},`;
    const job = app.position_title ? ` na pozici **${app.position_title}**` : '';
    if (app.status === 'interview') {
      const text = [
        `🏥 **${SITE_NAME} — pozvánka na pohovor**`,
        `${greeting} děkujeme za vaši přihlášku${job}. Rádi bychom vás pozvali na osobní pohovor:`,
        `📅 **${interviewWhen(app.interview_at)}**${app.interview_place ? `\n📍 ${app.interview_place}` : ''}`,
        app.reply ? `\n${app.reply}` : '',
        '\nPotvrďte nám prosím termín tlačítkem níž, nebo si řekněte o jiný.',
      ].filter(Boolean).join('\n');
      const buttons = [{ type: 1, components: [
        { type: 2, style: 3, label: 'Termín mi vyhovuje', emoji: { name: '✅' }, custom_id: `${INTERVIEW_OK}${app.id}` },
        { type: 2, style: 2, label: 'Potřebuji jiný termín', emoji: { name: '🔄' }, custom_id: `${INTERVIEW_OTHER}${app.id}` },
      ] }];
      return h.sendDiscordDm(env, app.discord_id, text, buttons);
    }
    const text = [
      `🏥 **${SITE_NAME} — vaše přihláška${job}**`,
      `${greeting} stav vaší přihlášky: **${APPLICATION_STATUS[app.status] || app.status}**.`,
      app.reply ? `\n${app.reply}` : '',
    ].filter(Boolean).join('\n');
    return h.sendDiscordDm(env, app.discord_id, text);
  }

  // a click in that DM (Discord sends it to /discord/interactions)
  async function interviewInteraction(env, interaction) {
    const customId = String(interaction.data?.custom_id || '');
    const whisper = (content) => ({ type: 4, data: { content, flags: 64 } });
    const id = customId.replace(/^interview:(ok|other|note):/, '');
    const user = interaction.user || interaction.member?.user || {};
    const app = await env.DB.prepare('SELECT * FROM public_applications WHERE id = ?1').bind(id).first();
    if (!app || String(app.discord_id) !== String(user.id || '')) return whisper('Tahle pozvánka už neplatí.');
    if (app.status !== 'interview' || !app.interview_at) return { type: 7, data: { components: [] } };
    const when = interviewWhen(app.interview_at);
    const base = String(interaction.message?.content || '');
    if (customId.startsWith(INTERVIEW_OTHER)) {
      return { type: 9, data: { custom_id: `${INTERVIEW_NOTE}${app.id}`, title: 'Jiný termín pohovoru', components: [{ type: 1, components: [
        { type: 4, custom_id: 'times', style: 2, label: 'Kdy byste mohli?', placeholder: 'např. čtvrtek po 19:00 nebo víkend odpoledne', min_length: 3, max_length: 300, required: true },
      ] }] } };
    }
    const at = nowIso();
    if (customId.startsWith(INTERVIEW_OK)) {
      await env.DB.prepare("UPDATE public_applications SET interview_response = 'confirmed', interview_response_note = NULL, interview_response_at = ?2 WHERE id = ?1").bind(app.id, at).run();
      await tellAdmins(env, 'public_application', `${app.name} potvrdil/a pohovor (${when}).`, 'admin/web/applications', `✅ **${app.name}** potvrdil/a termín pohovoru: ${when}`);
      return { type: 7, data: { content: `${base}\n\n✅ **Termín jste potvrdili.** Těšíme se na vás.`.slice(0, 2000), components: [], allowed_mentions: { parse: [] } } };
    }
    const times = String(interaction.data?.components?.[0]?.components?.[0]?.value || '').trim().slice(0, 300);
    if (!times) return whisper('Napište prosím, kdy byste mohli.');
    await env.DB.prepare("UPDATE public_applications SET interview_response = 'reschedule', interview_response_note = ?2, interview_response_at = ?3 WHERE id = ?1").bind(app.id, times, at).run();
    await tellAdmins(env, 'public_application', `${app.name} žádá o jiný termín pohovoru: ${times}`, 'admin/web/applications', `🔄 **${app.name}** potřebuje jiný termín pohovoru (místo ${when}): „${times}“`);
    return { type: 7, data: { content: `${base}\n\n🔄 **Požádali jste o jiný termín:** ${times}\nOzveme se vám s novým návrhem.`.slice(0, 2000), components: [], allowed_mentions: { parse: [] } } };
  }

  async function adminRoute(request, env, session, url) {
    if (!url.pathname.startsWith('/api/admin/public')) return null;
    if (!h.isAdmin(session)) return deny();
    if (!env.DB) return h.json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
    const p = url.pathname; const m = request.method;
    if (p === '/api/admin/public' && m === 'GET') return adminOverview(env);
    if (p === '/api/admin/public/settings' && m === 'POST') return saveSettings(request, env, session);
    if (p === '/api/admin/public/news' && m === 'POST') return saveNews(request, env, session);
    if (p === '/api/admin/public/news' && m === 'DELETE') return deleteNews(request, env, session);
    if (p === '/api/admin/public/image' && m === 'POST') return uploadImage(request, env, session);
    if (p === '/api/admin/public/leaders' && ['POST', 'DELETE'].includes(m)) return saveLeader(request, env, session, m);
    if (p === '/api/admin/public/departments' && m === 'POST') return saveDepartment(request, env);
    if (p === '/api/admin/public/positions' && ['POST', 'DELETE'].includes(m)) return savePosition(request, env, session, m);
    const inbox = p.match(/^\/api\/admin\/public\/(applications|complaints|messages)$/);
    if (inbox && m === 'GET') return listInbox(env, inbox[1]);
    if (inbox && m === 'POST') return updateInbox(request, env, session, inbox[1]);
    return h.json({ ok: false, error: 'Neznámá akce.' }, 404);
  }

  async function waitingCounts(env) {
    try {
      return await env.DB.prepare(`SELECT
        (SELECT COUNT(*) FROM public_applications WHERE status = 'new') AS applications,
        (SELECT COUNT(*) FROM public_complaints WHERE status = 'new') AS complaints,
        (SELECT COUNT(*) FROM public_messages WHERE status = 'new') AS messages`).first();
    } catch { return null; }
  }

  return { route, isPublic, adminRoute, waitingCounts, markdown, interviewInteraction };
}
